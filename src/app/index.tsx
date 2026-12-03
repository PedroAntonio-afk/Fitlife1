import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

// Módulos y componentes divididos por carpetas
import { MuscleFatCalculator } from '@/components/MuscleFatCalculator';
import { QrStatusModal } from '@/components/QrStatusModal';
import { WarmupInteractiveModal } from '@/components/WarmupInteractiveModal';
import { WeeklyCalendarScheduler } from '@/components/WeeklyCalendarScheduler';
import {
  addCustomExercise,
  addCustomMeal,
  formatMemberSinceDate,
  getCurrentUserWithStatus,
  logoutAccount,
  updateCurrentUserProfile,
  updateCurrentUserProgress,
  updateUserPassword,
} from '@/services/storage';
import {
  DataSourceKind,
  deleteCustomExerciseInSupabase,
  deleteCustomMealInSupabase,
  fetchExercisesForUser,
  fetchGymCapacity,
  fetchMealsForUser,
  GymCapacityInfo,
  mapRoutineToCustomExercise,
  RoutineExercise,
  toggleExerciseCompletionInSupabase,
  toggleMealCompletionInSupabase,
} from '@/services/supabaseData';
import {
  BodyComposition,
  CustomExercise,
  FitnessGoal,
  Gender,
  MealRecipe,
  MembershipTier,
  ThemeMode,
  UserAccount,
} from '@/types/auth';
import { calculateOmsNutritionTargets } from '@/utils/healthCalculations';
import { validatePassword, validateUserName } from '@/utils/security';

// Costos oficiales de membresías
const MEMBERSHIP_PRICING: Record<MembershipTier, { cost: string; desc: string }> = {
  Básico: { cost: '$399 MXN / mes', desc: 'Acceso a sala de musculación y vestuarios estándar.' },
  Intermedio: { cost: '$599 MXN / mes', desc: 'Acceso total + clases grupales + hidratación libre.' },
  Pro: { cost: '$899 MXN / mes', desc: 'Acceso VIP + casillero privado + toallas + asesoría nutricional.' },
};

export default function FitLifeApp() {
  // Estado de usuario y sesión
  const [currentAccount, setCurrentAccount] = useState<UserAccount | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initialLoadError, setInitialLoadError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<DataSourceKind>('empty');
  const [syncBannerMessage, setSyncBannerMessage] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<'Inicio' | 'Rutinas' | 'Dieta' | 'Perfil'>('Inicio');

  // Tema Claro / Oscuro dinámico
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const isDark = themeMode === 'dark';

  const colors = useMemo(
    () => ({
      bg: isDark ? '#10151B' : '#F3F6F2',
      card: isDark ? '#1A222A' : '#FBFCF9',
      border: isDark ? '#2A3540' : '#DCE5DA',
      input: isDark ? '#26313B' : '#E9EFE8',
      accent: '#A3E635',
      textMain: isDark ? '#E8EEE9' : '#243128',
      textSec: isDark ? '#AAB8AF' : '#56665A',
      textMuted: isDark ? '#809087' : '#718074',
      danger: '#EF4444',
      chip: isDark ? '#222D36' : '#E3EBE1',
    }),
    [isDark]
  );

  // Datos personales del perfil
  const [userName, setUserName] = useState('');
  const [userAge, setUserAge] = useState('28');
  const [userWeight, setUserWeight] = useState('75');
  const [userHeight, setUserHeight] = useState('178');
  const [userGender, setUserGender] = useState<Gender>('Hombre');
  const [userPronouns, setUserPronouns] = useState('Él');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('Aumentar masa');
  const [membershipTier, setMembershipTier] = useState<MembershipTier>('Básico');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [memberSince, setMemberSince] = useState('');

  // Estado del botón de guardar datos personales
  const [profileSaveStatus, setProfileSaveStatus] = useState<'normal' | 'saved'>('normal');

  // Composición Física real desde Supabase (null si aún no hay mediciones guardadas)
  const [bodyComposition, setBodyComposition] = useState<BodyComposition | null>(null);

  // Progreso físico real desde Supabase
  const [progressDays, setProgressDays] = useState(0);
  const [progressMins, setProgressMins] = useState(0);
  const [waterMilliliters, setWaterMilliliters] = useState(0);
  const [lastWorkoutDate, setLastWorkoutDate] = useState<string | null>(null);

  // Aforo y horario reales desde Supabase (public.gym_capacity_settings)
  const [gymCapacity, setGymCapacity] = useState<GymCapacityInfo | null>(null);
  const [capacityStatus, setCapacityStatus] = useState<DataSourceKind>('empty');
  const [capacityError, setCapacityError] = useState<string | null>(null);

  // Rutinas y ejercicios reales desde Supabase (public.exercises)
  const [activeRoutineTab, setActiveRoutineTab] = useState<'Hoy' | 'Semana' | 'Biblioteca'>('Hoy');
  const [routineExercises, setRoutineExercises] = useState<RoutineExercise[]>([]);
  const [exercisesStatus, setExercisesStatus] = useState<DataSourceKind>('empty');
  const [exercisesError, setExercisesError] = useState<string | null>(null);
  const [customExercisesList, setCustomExercisesList] = useState<CustomExercise[]>([]);

  // Comidas y recetas reales desde Supabase (public.meals)
  const [allMealsList, setAllMealsList] = useState<MealRecipe[]>([]);
  const [mealsStatus, setMealsStatus] = useState<DataSourceKind>('empty');
  const [mealsError, setMealsError] = useState<string | null>(null);
  const [completedMeals, setCompletedMeals] = useState<Record<string, boolean>>({});

  // MODALES
  const [showQrStatusModal, setShowQrStatusModal] = useState(false);
  const [showWarmupModal, setShowWarmupModal] = useState(false);
  const [showCalculatorModal, setShowCalculatorModal] = useState(false);
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  const [selectedTierCandidate, setSelectedTierCandidate] = useState<MembershipTier>('Básico');
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showWaterConfirmModal, setShowWaterConfirmModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showAddMealModal, setShowAddMealModal] = useState(false);
  const [showAddLibraryModal, setShowAddLibraryModal] = useState(false);
  const [showAvatarPickerModal, setShowAvatarPickerModal] = useState(false);
  const [showMealDetailModal, setShowMealDetailModal] = useState<MealRecipe | null>(null);

  // Temporizador de descanso
  const [activeExerciseModal, setActiveExerciseModal] = useState<{ id: string; title: string; code: string; image: string; details: string; instructions: string; restSeconds: number } | null>(null);
  const [exerciseTimer, setExerciseTimer] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Formulario nuevo ejercicio
  const [newExTitle, setNewExTitle] = useState('');
  const newExFocus = 'Fuerza';
  const [newExSets, setNewExSets] = useState('4');
  const [newExReps, setNewExReps] = useState('10 - 12 reps');
  const newExIsSuperset = false;
  const [newExMinutes, setNewExMinutes] = useState('30');
  const [newExDescription, setNewExDescription] = useState('');
  const [newExImageUri, setNewExImageUri] = useState<string | null>(null);

  // Formulario nueva comida con foto (Cámara / Galería)
  const [newMealTitle, setNewMealTitle] = useState('');
  const [newMealSubtitle, setNewMealSubtitle] = useState('');
  const newMealCategory: 'desayuno' | 'almuerzo' | 'cena' | 'snack' = 'desayuno';
  const [newMealCalories, setNewMealCalories] = useState('400');
  const [newMealProtein, setNewMealProtein] = useState('30');
  const [newMealCarbs, setNewMealCarbs] = useState('40');
  const newMealFat = '12';
  const [newMealImage, setNewMealImage] = useState<string | null>(null);
  const [newMealIngredients, setNewMealIngredients] = useState('');
  const newMealSteps: string = '';

  // Formulario cambio de contraseña
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');

  // Alerta genérica
  const [alertModal, setAlertModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    iconColor: string;
    onConfirm: (() => void) | null;
    confirmText: string;
    showCancel: boolean;
  }>({
    visible: false,
    title: '',
    message: '',
    icon: 'information',
    iconColor: '#A3E635',
    onConfirm: null,
    confirmText: 'Confirmar',
    showCancel: false,
  });

  const getTodayDateString = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  const [todayIsoDate, setTodayIsoDate] = useState(getTodayDateString);

  // Fecha actual dinámica y sincronizada con el dispositivo
  const currentDateFormatted = useMemo(() => {
    const days = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
    const months = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ];
    const now = new Date(`${todayIsoDate}T12:00:00`);
    return `${days[now.getDay()]}, ${now.getDate()} DE ${months[now.getMonth()]}`;
  }, [todayIsoDate]);

  // Actualiza el día local aunque la app permanezca abierta al cruzar medianoche.
  useEffect(() => {
    const interval = setInterval(() => setTodayIsoDate(getTodayDateString()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const loadCatalogAndCapacity = useCallback(
    async (
      userId: string,
      gender: Gender,
      goal: FitnessGoal,
      dateStr: string,
      baseAccountStatus: DataSourceKind = 'supabase',
      baseBanner: string | null = null
    ) => {
      const [capRes, exRes, mealsRes] = await Promise.all([
        fetchGymCapacity(),
        fetchExercisesForUser(userId, gender, goal, dateStr),
        fetchMealsForUser(userId, goal, dateStr),
      ]);

      setGymCapacity(capRes.data);
      setCapacityStatus(capRes.source);
      setCapacityError(capRes.errorMessage);

      setRoutineExercises(exRes.data);
      setExercisesStatus(exRes.source);
      setExercisesError(exRes.errorMessage);
      setCustomExercisesList(exRes.data.filter((ex) => ex.isCustom).map(mapRoutineToCustomExercise));

      setAllMealsList(mealsRes.data.meals);
      setMealsStatus(mealsRes.source);
      setMealsError(mealsRes.errorMessage);
      setCompletedMeals(mealsRes.data.consumedByCategory);

      const sources = [baseAccountStatus, capRes.source, exRes.source, mealsRes.source];
      const cacheMsg = [baseBanner, capRes.errorMessage, exRes.errorMessage, mealsRes.errorMessage].find(
        (msg, idx) => msg && sources[idx] === 'cache'
      );
      const errMsg = [baseBanner, capRes.errorMessage, exRes.errorMessage, mealsRes.errorMessage].find(
        (msg, idx) => msg && sources[idx] === 'error'
      );

      if (sources.includes('cache')) {
        setSyncStatus('cache');
        setSyncBannerMessage(
          cacheMsg || 'Modo sin conexión: mostrando copia local sincronizada desde Supabase.'
        );
      } else if (sources.includes('error')) {
        setSyncStatus('error');
        setSyncBannerMessage(errMsg || 'Error de conexión al consultar uno o más módulos en Supabase.');
      } else {
        setSyncStatus('supabase');
        setSyncBannerMessage(null);
      }
    },
    []
  );

  const loadUserData = useCallback(async () => {
    setIsInitializing(true);
    setInitialLoadError(null);
    try {
      const accountRes = await getCurrentUserWithStatus();

      if (accountRes.source === 'empty' && !accountRes.data) {
        setIsInitializing(false);
        router.replace('/auth');
        return;
      }

      if (accountRes.source === 'error' && !accountRes.data) {
        setInitialLoadError(
          accountRes.errorMessage ||
            'No se pudo conectar con Supabase para cargar tu perfil. Verifica tu conexión o .env.'
        );
        setIsInitializing(false);
        return;
      }

      const user = accountRes.data;
      if (!user) {
        setIsInitializing(false);
        router.replace('/auth');
        return;
      }

      const resolvedGender = user.profile.gender || 'Hombre';
      const resolvedGoal = user.profile.fitnessGoal || 'Aumentar masa';

      setCurrentAccount(user);
      setUserName(user.profile.name);
      setUserAge(user.profile.age || '28');
      setUserWeight(user.profile.weight || '75');
      setUserHeight(user.profile.height || '178');
      setUserGender(resolvedGender);
      setUserPronouns(user.profile.pronouns || (resolvedGender === 'Mujer' ? 'Ella' : resolvedGender === 'Otro' ? 'Elle' : 'Él'));
      setFitnessGoal(resolvedGoal);
      setMembershipTier(user.profile.membershipTier || 'Básico');
      setSelectedTierCandidate(user.profile.membershipTier || 'Básico');
      setProfileImage(user.profile.avatarUri || null);
      setMemberSince(user.profile.memberSince || formatMemberSinceDate(user.createdAt));
      if (user.profile.themeMode) setThemeMode(user.profile.themeMode);

      setBodyComposition(user.profile.bodyComposition ?? null);
      setProgressDays(user.progress.daysCompleted ?? 0);
      setProgressMins(user.progress.minutesTrained ?? 0);
      setWaterMilliliters(user.progress.waterMilliliters ?? 0);
      setLastWorkoutDate(user.progress.lastCompletedWorkoutDate ?? null);

      await loadCatalogAndCapacity(
        user.id,
        resolvedGender,
        resolvedGoal,
        todayIsoDate,
        accountRes.source,
        accountRes.errorMessage
      );

      setIsInitializing(false);
    } catch (e: unknown) {
      setInitialLoadError(
        e instanceof Error ? e.message : 'No se pudo cargar la sesión desde Supabase.'
      );
      setIsInitializing(false);
    }
  }, [loadCatalogAndCapacity, todayIsoDate]);

  // Carga inicial desde Supabase
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUserData();
  }, [loadUserData]);

  // Recargar catálogo real desde Supabase si cambia género, objetivo o fecha con sesión activa
  const currentAccountId = currentAccount?.id ?? null;
  useEffect(() => {
    if (!currentAccountId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCatalogAndCapacity(currentAccountId, userGender, fitnessGoal, todayIsoDate);
  }, [currentAccountId, userGender, fitnessGoal, todayIsoDate, loadCatalogAndCapacity]);

  // Temporizador para el ejercicio activo
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isTimerRunning && exerciseTimer > 0) {
      interval = setInterval(() => setExerciseTimer((t) => t - 1), 1000);
    } else if (exerciseTimer === 0) {
      // El temporizador se sincroniza con el estado del control del ejercicio.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsTimerRunning(false);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, exerciseTimer]);

  const showAlert = (
    title: string,
    message: string,
    icon: keyof typeof MaterialCommunityIcons.glyphMap = 'information',
    iconColor = '#A3E635',
    onConfirm: (() => void) | null = null,
    confirmText = 'Confirmar',
    showCancel = false
  ) => {
    setAlertModal({
      visible: true,
      title,
      message,
      icon,
      iconColor,
      onConfirm,
      confirmText,
      showCancel,
    });
  };

  // Requerimientos Nutricionales Dinámicos de la OMS (fórmulas sobre datos reales del perfil)
  const targets = useMemo(() => {
    const w = parseFloat(userWeight) || 75;
    const h = parseFloat(userHeight) || 178;
    const a = parseInt(userAge, 10) || 28;
    return calculateOmsNutritionTargets(
      w,
      h,
      a,
      userGender,
      fitnessGoal,
      bodyComposition?.focus || 'Músculo'
    );
  }, [userWeight, userHeight, userAge, userGender, fitnessGoal, bodyComposition?.focus]);

  // Totales nutricionales dinámicos protegidos contra desbordes
  const nutritionTotals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    allMealsList.forEach((meal) => {
      if (completedMeals[meal.id]) {
        calories += meal.calories;
        protein += meal.protein;
        carbs += meal.carbs;
        fat += meal.fat;
      }
    });

    const caloriesPercent = Math.min(100, Math.max(0, Math.round((calories / targets.dailyKcal) * 100)));

    return {
      calories,
      protein,
      carbs,
      fat,
      caloriesPercent,
    };
  }, [allMealsList, completedMeals, targets]);

  // FOTO DE PERFIL: CÁMARA O GALERÍA
  const handleTakePhoto = async () => {
    setShowAvatarPickerModal(false);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showAlert('Permiso Requerido', 'Se requiere acceso a la cámara.', 'camera-off', '#EF4444');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets[0]?.uri) {
        const uri = res.assets[0].uri;
        setProfileImage(uri);
        if (currentAccount) {
          const updatedAcc = await updateCurrentUserProfile(currentAccount.id, { avatarUri: uri });
          if (updatedAcc?.profile.avatarUri) setProfileImage(updatedAcc.profile.avatarUri);
        }
      }
    } catch (e: unknown) {
      showAlert('Error al guardar foto', e instanceof Error ? e.message : 'No se pudo subir el avatar.', 'alert-circle', '#EF4444');
    }
  };

  const handlePickFromGallery = async () => {
    setShowAvatarPickerModal(false);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showAlert('Permiso Requerido', 'Se requiere acceso a tu galería.', 'image-off', '#EF4444');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets[0]?.uri) {
        const uri = res.assets[0].uri;
        setProfileImage(uri);
        if (currentAccount) {
          const updatedAcc = await updateCurrentUserProfile(currentAccount.id, { avatarUri: uri });
          if (updatedAcc?.profile.avatarUri) setProfileImage(updatedAcc.profile.avatarUri);
        }
      }
    } catch (e: unknown) {
      showAlert('Error al guardar foto', e instanceof Error ? e.message : 'No se pudo subir el avatar.', 'alert-circle', '#EF4444');
    }
  };

  // AGREGAR FOTO A NUEVA COMIDA (CÁMARA O GALERÍA)
  const handlePickMealPhoto = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return;
        const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.7 });
        if (!res.canceled && res.assets[0]?.uri) setNewMealImage(res.assets[0].uri);
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) return;
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.7 });
        if (!res.canceled && res.assets[0]?.uri) setNewMealImage(res.assets[0].uri);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // CONFIRMACIÓN DE AGUA
  const handleConfirmWater = async () => {
    setShowWaterConfirmModal(false);
    if (!currentAccount) return;
    const prev = waterMilliliters;
    const updated = prev + 250;
    setWaterMilliliters(updated);
    try {
      await updateCurrentUserProgress(currentAccount.id, { waterMilliliters: updated });
    } catch (e: unknown) {
      setWaterMilliliters(prev);
      showAlert('Error al guardar agua', e instanceof Error ? e.message : 'No se pudo sincronizar con Supabase.', 'alert-circle', '#EF4444');
    }
  };

  // MARCAR COMIDA YA CONSUMIDA
  const toggleMealCompleted = async (mealId: string) => {
    if (!currentAccount) return;
    const prevMap = completedMeals;
    const nextVal = !prevMap[mealId];
    setCompletedMeals({ ...prevMap, [mealId]: nextVal });
    try {
      await toggleMealCompletionInSupabase(currentAccount.id, mealId, nextVal, todayIsoDate);
    } catch (e: unknown) {
      setCompletedMeals(prevMap);
      showAlert('Error al sincronizar comida', e instanceof Error ? e.message : 'No se pudo actualizar en Supabase.', 'alert-circle', '#EF4444');
    }
  };

  // CONFIRMAR EJERCICIO INDIVIDUAL
  const handleConfirmSingleExercise = async (exerciseId: string) => {
    if (!currentAccount) return;
    const target = routineExercises.find((item) => item.id === exerciseId);
    if (!target) return;
    const nextCompleted = !target.completed;
    setRoutineExercises((prev) =>
      prev.map((e) => (e.id === exerciseId ? { ...e, completed: nextCompleted } : e))
    );
    try {
      await toggleExerciseCompletionInSupabase(currentAccount.id, exerciseId, nextCompleted, todayIsoDate);
    } catch (e: unknown) {
      setRoutineExercises((prev) =>
        prev.map((e) => (e.id === exerciseId ? { ...e, completed: target.completed } : e))
      );
      showAlert('Error de sincronización', e instanceof Error ? e.message : 'No se pudo guardar el progreso en Supabase.', 'alert-circle', '#EF4444');
    }
  };

  // COMPLETAR ENTRENAMIENTO DE HOY
  const handleCompleteTodayWorkout = async () => {
    if (!currentAccount) return;
    if (lastWorkoutDate === todayIsoDate) {
      showAlert('¡Completado!', 'Ya has registrado tu sesión de hoy. Tu descanso y nutrición son la clave.', 'check-decagram');
      return;
    }

    const prevDays = progressDays;
    const prevMins = progressMins;
    const prevDate = lastWorkoutDate;
    const newDays = prevDays + 1;
    const sessionMins = 45;

    try {
      const updatedAccount = await updateCurrentUserProgress(currentAccount.id, {
        daysCompleted: newDays,
        minutesTrained: sessionMins,
        lastCompletedWorkoutDate: todayIsoDate,
      });
      setProgressDays(updatedAccount?.progress.daysCompleted ?? newDays);
      setProgressMins(updatedAccount?.progress.minutesTrained ?? sessionMins);
      setLastWorkoutDate(todayIsoDate);
      showAlert('¡Meta Cumplida!', `Has registrado tu entrenamiento de hoy en Supabase. Llevas ${updatedAccount?.progress.daysCompleted ?? newDays} sesiones.`, 'trophy');
    } catch (e: unknown) {
      setProgressDays(prevDays);
      setProgressMins(prevMins);
      setLastWorkoutDate(prevDate);
      showAlert('Error al registrar entrenamiento', e instanceof Error ? e.message : 'No se pudo conectar con Supabase.', 'alert-circle', '#EF4444');
    }
  };

  // GUARDAR PERFIL
  const handleSaveProfile = async () => {
    const valid = validateUserName(userName);
    if (!valid.isValid) {
      showAlert('Nombre no válido', valid.error || 'Verifica el nombre.', 'alert-circle', '#EF4444');
      return;
    }
    if (!currentAccount) return;

    try {
      await updateCurrentUserProfile(currentAccount.id, {
        name: userName.trim(),
        age: userAge.trim(),
        weight: userWeight.trim(),
        height: userHeight.trim(),
        gender: userGender,
        pronouns: userPronouns.trim(),
        fitnessGoal,
        membershipTier,
        themeMode,
      });

      await loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate);
      setProfileSaveStatus('saved');
      setTimeout(() => setProfileSaveStatus('normal'), 3000);
    } catch (err: unknown) {
      showAlert(
        'Error',
        err instanceof Error ? err.message : 'No se pudieron guardar los datos en Supabase.',
        'alert-circle',
        '#EF4444'
      );
    }
  };

  // GUARDAR NUEVA COMIDA
  const handleSaveCustomMeal = async () => {
    if (!newMealTitle.trim()) {
      showAlert('Campo requerido', 'Por favor ingresa el nombre de la comida.', 'food', '#EF4444');
      return;
    }
    if (!currentAccount) return;

    const newMeal: MealRecipe = {
      id: `meal_${Date.now()}`,
      title: newMealTitle.trim(),
      subtitle: newMealSubtitle.trim() || 'Receta propia balanceada',
      time: 'A tu gusto',
      calories: parseInt(newMealCalories, 10) || 350,
      protein: parseInt(newMealProtein, 10) || 25,
      carbs: parseInt(newMealCarbs, 10) || 30,
      fat: parseInt(newMealFat, 10) || 10,
      image: newMealImage || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop',
      ingredients: newMealIngredients ? newMealIngredients.split(',').map((s) => s.trim()) : ['Ingredientes frescos'],
      steps: newMealSteps.trim()
        ? newMealSteps
            .split('.')
            .map((s) => s.trim())
            .filter(Boolean)
        : ['Preparar y disfrutar caliente.'],
      isCustom: true,
      category: newMealCategory,
    };

    try {
      await addCustomMeal(currentAccount.id, newMeal);
      await loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate);
      setShowAddMealModal(false);
      setNewMealTitle('');
      setNewMealSubtitle('');
      setNewMealImage(null);
      showAlert('¡Receta Guardada!', 'Se guardó en Supabase y aparecerá en tu menú diario.', 'check-circle');
    } catch (e: unknown) {
      showAlert('Error al guardar comida', e instanceof Error ? e.message : 'No se pudo guardar en Supabase.', 'alert-circle', '#EF4444');
    }
  };

  const handleDeleteCustomMeal = async (mealId: string) => {
    if (!currentAccount) return;
    try {
      await deleteCustomMealInSupabase(currentAccount.id, mealId);
      await loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate);
    } catch (e: unknown) {
      showAlert('Error', e instanceof Error ? e.message : 'No se pudo eliminar la comida.', 'alert-circle', '#EF4444');
    }
  };

  // GUARDAR EJERCICIO PERSONALIZADO EN BIBLIOTECA
  const handleSaveCustomExercise = async () => {
    if (!newExTitle.trim()) {
      showAlert('Campo requerido', 'Ingresa el nombre del ejercicio.', 'dumbbell', '#EF4444');
      return;
    }
    if (!currentAccount) return;

    const newEx: CustomExercise = {
      id: `ex_c_${Date.now()}`,
      title: newExTitle.trim(),
      focus: newExFocus,
      minutes: newExMinutes,
      sets: parseInt(newExSets, 10) || 4,
      reps: newExReps,
      isSuperset: newExIsSuperset,
      supersetNote: newExIsSuperset ? 'Superset personalizado' : undefined,
      caloriesBurned: 150,
      description: newExDescription.trim() || 'Ejercicio personalizado enfocado en desarrollo muscular.',
      imageUri: newExImageUri || 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
      createdAt: new Date().toISOString(),
    };

    try {
      await addCustomExercise(currentAccount.id, newEx);
      await loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate);
      setShowAddLibraryModal(false);
      setNewExTitle('');
      setNewExImageUri(null);
      showAlert('Ejercicio Creado', 'Tu ejercicio se guardó en Supabase y está en tu biblioteca.', 'check-circle');
    } catch (e: unknown) {
      showAlert('Error al guardar ejercicio', e instanceof Error ? e.message : 'No se pudo guardar en Supabase.', 'alert-circle', '#EF4444');
    }
  };

  const handleDeleteCustomExercise = async (exerciseId: string) => {
    if (!currentAccount) return;
    try {
      await deleteCustomExerciseInSupabase(currentAccount.id, exerciseId);
      await loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate);
    } catch (e: unknown) {
      showAlert('Error', e instanceof Error ? e.message : 'No se pudo eliminar el ejercicio.', 'alert-circle', '#EF4444');
    }
  };

  // CAMBIO SEGURO DE CONTRASEÑA
  const handleChangePassword = async () => {
    if (!currentAccount) return;
    const check = validatePassword(newPasswordInput);
    if (!check.isValid) {
      showAlert('Contraseña insegura', check.error || 'Verifica los requisitos.', 'lock-alert', '#EF4444');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      showAlert('No coinciden', 'La confirmación no coincide.', 'lock-alert', '#EF4444');
      return;
    }
    const res = await updateUserPassword(currentAccount.id, currentPasswordInput, newPasswordInput);
    if (res.success) {
      setShowChangePasswordModal(false);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      showAlert('Contraseña actualizada', 'Tu nueva contraseña ha sido guardada de forma segura.', 'check-circle');
    } else {
      showAlert('Error', res.message, 'alert-circle', '#EF4444');
    }
  };

  if (isInitializing) {
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.textSec }]}>Cargando tu experiencia FitLife...</Text>
      </View>
    );
  }

  if (initialLoadError && !currentAccount) {
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.bg, paddingHorizontal: 28 }]}>
        <Ionicons name="cloud-offline-outline" size={48} color={colors.danger} />
        <Text style={[styles.headerGreeting, { color: colors.textMain, marginTop: 14, textAlign: 'center' }]}>
          Error de conexión con Supabase
        </Text>
        <Text style={[styles.modalBodyText, { color: colors.textSec, marginTop: 8, textAlign: 'center' }]}>
          {initialLoadError}
        </Text>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.accent, marginTop: 16, width: '100%' }]}
          onPress={loadUserData}>
          <Ionicons name="refresh" size={18} color="#0A0E14" />
          <Text style={[styles.actionButtonText, { color: '#0A0E14' }]}>Reintentar conexión</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.chip, borderColor: colors.border, borderWidth: 1, marginTop: 10, width: '100%' }]}
          onPress={() => router.replace('/auth')}>
          <Text style={[styles.actionButtonText, { color: colors.textMain }]}>Ir a iniciar sesión</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ============================================================================
  // SECCIÓN 1: INICIO
  // ============================================================================
  const renderInicio = () => {
    const isDone = lastWorkoutDate === todayIsoDate;

    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 160 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.responsiveWrapper}>
          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.headerDateLabel, { color: colors.textMuted }]}>{currentDateFormatted}</Text>
              <Text style={[styles.headerGreeting, { color: colors.textMain }]}>
                ¡Vamos, {userName || 'Atleta'}!
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.headerIconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setShowNotificationsModal(true)}>
              <Ionicons name="notifications-outline" size={22} color={colors.accent} />
            </TouchableOpacity>
          </View>

          {/* Banner de Enfoque OMS Adaptado */}
          <View style={[styles.focusBanner, { backgroundColor: colors.chip, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="lightning-bolt" size={18} color={colors.accent} />
            <Text style={[styles.focusBannerText, { color: colors.textSec }]}>
              Plan OMS: <Text style={{ color: colors.accent, fontWeight: '800' }}>{fitnessGoal}</Text> · {userGender} ({userPronouns})
            </Text>
          </View>

          {/* Aforo en vivo desde Supabase */}
          <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {capacityStatus === 'error' && !gymCapacity ? (
              <View>
                <Text style={[styles.cardCategoryText, { color: colors.danger }]}>AFORO DEL GIMNASIO</Text>
                <Text style={[styles.cardTitleText, { color: colors.textMain }]}>Sin conexión con Supabase</Text>
                <Text style={[styles.cardSubtitleText, { color: colors.textSec }]}>
                  {capacityError || 'No se pudo consultar el aforo actual en la base de datos.'}
                </Text>
                <TouchableOpacity
                  style={{ marginTop: 10, alignSelf: 'flex-start' }}
                  onPress={async () => {
                    const res = await fetchGymCapacity();
                    setGymCapacity(res.data);
                    setCapacityStatus(res.source);
                    setCapacityError(res.errorMessage);
                  }}>
                  <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 13 }}>Reintentar aforo</Text>
                </TouchableOpacity>
              </View>
            ) : !gymCapacity ? (
              <View>
                <Text style={[styles.cardCategoryText, { color: colors.textMuted }]}>TU GIMNASIO, AHORA</Text>
                <Text style={[styles.cardTitleText, { color: colors.textMain }]}>Sin datos de aforo</Text>
                <Text style={[styles.cardSubtitleText, { color: colors.textSec }]}>
                  Aún no hay configuración de aforo registrada en Supabase (`gym_capacity_settings`).
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.cardHeaderRow}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.cardCategoryText, { color: colors.textMuted }]}>TU GIMNASIO, AHORA</Text>
                    <Text style={[styles.cardTitleText, { color: colors.textMain }]}>Espacio para ti</Text>
                    <Text style={[styles.cardSubtitleText, { color: colors.textSec }]}>
                      {gymCapacity.openingHours || 'Entrena seguro a tu ritmo.'}
                    </Text>
                    <View style={styles.aforoBadgeRow}>
                      <View
                        style={[
                          styles.aforoDot,
                          { backgroundColor: gymCapacity.occupancyPercent > 70 ? colors.danger : colors.accent },
                        ]}
                      />
                      <Text style={[styles.aforoStatusText, { color: colors.accent }]}>
                        {gymCapacity.occupancyPercent > 70
                          ? 'Aforo alto'
                          : gymCapacity.occupancyPercent > 50
                            ? 'Aforo moderado'
                            : 'Aforo óptimo'}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.occupancyCircle, { borderColor: colors.border }]}>
                    <Text style={[styles.occupancyNumber, { color: colors.accent }]}>
                      {gymCapacity.occupancyPercent}%
                    </Text>
                    <Text style={[styles.occupancyLabel, { color: colors.textMuted }]}>ocupación</Text>
                  </View>
                </View>
                <View style={[styles.cardFooterDivider, { borderTopColor: colors.border }]}>
                  <Text style={[styles.cardFooterText, { color: colors.textMuted }]}>
                    {gymCapacity.currentOccupancy} de {gymCapacity.maxCapacity} personas en sala
                  </Text>
                  <TouchableOpacity
                    onPress={async () => {
                      const res = await fetchGymCapacity();
                      setGymCapacity(res.data);
                      setCapacityStatus(res.source);
                      setCapacityError(res.errorMessage);
                    }}>
                    <Text style={[styles.cardFooterTag, { color: colors.accent }]}>
                      {capacityStatus === 'cache' ? 'Copia offline' : 'Actualizar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>

          {/* BOTÓN PASE QR DE ACCESO REAL */}
          <TouchableOpacity
            style={[styles.qrAccessCard, { backgroundColor: colors.accent }]}
            activeOpacity={0.88}
            onPress={() => setShowQrStatusModal(true)}>
            <View style={styles.qrAccessLeft}>
              <MaterialCommunityIcons name="qrcode-scan" size={24} color="#0A0E14" />
              <Text style={styles.qrAccessTitle}>Mostrar pase y estatus QR</Text>
            </View>
            <Feather name="chevron-right" size={24} color="#0A0E14" />
          </TouchableOpacity>

          {/* Tarjetas secundarias: Calentamiento & Agua con Confirmación */}
          <View style={styles.dualCardRow}>
            <TouchableOpacity
              style={[styles.smallCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setShowWarmupModal(true)}>
              <View style={styles.smallCardTop}>
                <Ionicons name="flame-outline" size={22} color={colors.accent} />
                <View style={[styles.plusIconCircle, { backgroundColor: colors.chip }]}>
                  <Feather name="play" size={14} color={colors.accent} />
                </View>
              </View>
              <Text style={[styles.smallCardTitle, { color: colors.textMain }]}>Calentar</Text>
              <Text style={[styles.smallCardSubtitle, { color: colors.textSec }]}>5 pasos guiados</Text>
            </TouchableOpacity>

            <View style={[styles.smallCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.smallCardTop}>
                <Ionicons name="water-outline" size={22} color="#38BDF8" />
                <TouchableOpacity
                  style={[styles.plusIconCircle, { backgroundColor: colors.chip }]}
                  onPress={() => setShowWaterConfirmModal(true)}>
                  <Feather name="plus" size={16} color="#38BDF8" />
                </TouchableOpacity>
              </View>
              <Text style={[styles.smallCardTitle, { color: colors.textMain }]}>Agua</Text>
              <Text style={[styles.smallCardSubtitle, { color: colors.textSec }]}>
                {(waterMilliliters / 1000).toFixed(1)} / {targets.targetWaterLiters} L
              </Text>
            </View>
          </View>

          {/* Selector de Objetivo Físico (Aumentar masa, Adelgazar, Ganar fuerza) */}
          <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <View>
                <Text style={[styles.cardCategoryText, { color: colors.textMuted }]}>ENFOQUE DEPORTIVO</Text>
                <Text style={[styles.cardTitleText, { color: colors.textMain }]}>Tu Objetivo Actual</Text>
              </View>
              <Ionicons name="barbell-outline" size={20} color={colors.accent} />
            </View>

            <View style={styles.goalSelectorRow}>
              {(['Aumentar masa', 'Adelgazar', 'Ganar fuerza'] as FitnessGoal[]).map((goal) => {
                const isSelected = fitnessGoal === goal;
                return (
                  <TouchableOpacity
                    key={goal}
                    onPress={async () => {
                      setFitnessGoal(goal);
                      if (currentAccount) await updateCurrentUserProfile(currentAccount.id, { fitnessGoal: goal });
                    }}
                    style={[
                      styles.goalOptionPill,
                      { backgroundColor: isSelected ? colors.accent : colors.chip, borderColor: isSelected ? colors.accent : colors.border },
                    ]}>
                    <Text
                      style={[
                        styles.goalOptionPillText,
                        { color: isSelected ? '#0A0E14' : colors.textSec, fontWeight: isSelected ? '800' : '500' },
                      ]}>
                      {goal}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Tarjeta de Sesión Semanal y Completar Entrenamiento */}
          <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardCategoryText, { color: colors.textMuted }]}>CONSTANCIA SEMANAL</Text>
                <Text style={[styles.cardTitleText, { color: colors.textMain }]}>Tu mejor versión cada día</Text>
                <Text style={[styles.cardSubtitleText, { color: colors.textSec }]}>
                  Llevas {progressDays} de 4 sesiones completadas
                </Text>
              </View>
              <MaterialCommunityIcons name="lightning-bolt" size={26} color={colors.accent} />
            </View>

            <View style={[styles.progressBarTrack, { backgroundColor: colors.chip }]}>
              <View style={[styles.progressBarFill, { backgroundColor: colors.accent, width: `${Math.min(100, (progressDays / 4) * 100)}%` }]} />
            </View>

            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: isDone ? colors.chip : colors.accent, borderColor: colors.accent, borderWidth: isDone ? 1 : 0, marginTop: 14 },
              ]}
              onPress={handleCompleteTodayWorkout}>
              <MaterialCommunityIcons name={isDone ? 'check-decagram' : 'check-circle-outline'} size={20} color={isDone ? colors.accent : '#0A0E14'} />
              <Text style={[styles.actionButtonText, { color: isDone ? colors.accent : '#0A0E14' }]}>
                {isDone ? '¡Entrenamiento de hoy completado!' : 'Completar Entrenamiento de Hoy'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  };

  // ============================================================================
  // SECCIÓN 2: RUTINAS (HOY, SEMANA CON CALENDARIO INTERACTIVO, BIBLIOTECA)
  // ============================================================================
  const renderRutinas = () => {
    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 160 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.responsiveWrapper}>
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.headerDateLabel, { color: colors.textMuted }]}>PLAN DE ENTRENAMIENTO OMS</Text>
              <Text style={[styles.headerGreeting, { color: colors.textMain }]}>Tus rutinas</Text>
            </View>
            <View style={[styles.weekBadge, { backgroundColor: colors.chip, borderColor: colors.border }]}>
              <Text style={[styles.weekBadgeText, { color: colors.accent }]}>{fitnessGoal.toUpperCase()}</Text>
            </View>
          </View>

          {/* Pestañas: Hoy | Semana | Biblioteca */}
          <View style={[styles.tabsRow, { backgroundColor: colors.chip, borderColor: colors.border }]}>
            {(['Hoy', 'Semana', 'Biblioteca'] as const).map((tab) => {
              const active = activeRoutineTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tabButton, active && { backgroundColor: colors.accent }]}
                  onPress={() => setActiveRoutineTab(tab)}>
                  <Text style={[styles.tabButtonText, { color: active ? '#0A0E14' : colors.textSec, fontWeight: active ? '800' : '500' }]}>
                    {tab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* PESTAÑA HOY */}
          {activeRoutineTab === 'Hoy' && (
            <View>
              {/* Acceso rápido a Calentamiento */}
              <TouchableOpacity
                style={[styles.warmupBannerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setShowWarmupModal(true)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Ionicons name="flame" size={24} color={colors.accent} />
                  <View>
                    <Text style={[styles.warmupBannerTitle, { color: colors.textMain }]}>Calentamiento previo recomendado</Text>
                    <Text style={[styles.warmupBannerSub, { color: colors.textSec }]}>5 pasos con guía visual e instrucciones</Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.accent} />
              </TouchableOpacity>

              {/* Lista de Ejercicios de Hoy */}
              {exercisesStatus === 'error' && routineExercises.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.danger }]}>
                  <Ionicons name="cloud-offline-outline" size={40} color={colors.danger} />
                  <Text style={[styles.emptyBoxTitle, { color: colors.textMain }]}>Error al cargar rutinas</Text>
                  <Text style={[styles.emptyBoxText, { color: colors.textSec }]}>
                    {exercisesError || 'No se pudo conectar con Supabase para obtener tus ejercicios.'}
                  </Text>
                  {currentAccount ? (
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colors.accent, marginTop: 12, paddingHorizontal: 18 }]}
                      onPress={() => loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate)}>
                      <Text style={[styles.actionButtonText, { color: '#0A0E14' }]}>Reintentar</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : routineExercises.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="barbell-outline" size={40} color={colors.textMuted} />
                  <Text style={[styles.emptyBoxTitle, { color: colors.textMain }]}>Sin ejercicios en la base de datos</Text>
                  <Text style={[styles.emptyBoxText, { color: colors.textSec }]}>
                    No hay ejercicios registrados en Supabase para tu objetivo y género actuales.
                  </Text>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.accent, marginTop: 12, paddingHorizontal: 18 }]}
                    onPress={() => setShowAddLibraryModal(true)}>
                    <Text style={[styles.actionButtonText, { color: '#0A0E14' }]}>+ Agregar ejercicio propio</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                routineExercises.map((exercise) => (
                <View
                  key={exercise.id}
                  style={[
                    styles.exerciseCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    exercise.completed && { borderColor: colors.accent, backgroundColor: colors.chip },
                  ]}>
                        <TouchableOpacity onPress={() => setActiveExerciseModal({ id: exercise.id, title: exercise.title, code: exercise.code, image: exercise.image, details: `${exercise.sets} series × ${exercise.reps} · ${exercise.restSeconds} s de descanso · temporizador disponible`, instructions: exercise.instructions, restSeconds: exercise.restSeconds })}>
                          <Image source={{ uri: exercise.image }} style={styles.exerciseImage} />
                        </TouchableOpacity>
                  <View style={styles.exerciseContent}>
                    <View style={styles.exerciseHeader}>
                      <Text style={[styles.exerciseCode, { color: colors.accent }]}>{exercise.code}</Text>
                      {exercise.isSuperset && (
                        <View style={[styles.supersetTag, { backgroundColor: colors.accent }]}>
                          <Text style={styles.supersetTagText}>SUPERSET</Text>
                        </View>
                      )}
                    </View>
                        <TouchableOpacity onPress={() => setActiveExerciseModal({ id: exercise.id, title: exercise.title, code: exercise.code, image: exercise.image, details: `${exercise.sets} series × ${exercise.reps} · ${exercise.restSeconds} s de descanso · temporizador disponible`, instructions: exercise.instructions, restSeconds: exercise.restSeconds })}>
                          <Text style={[styles.exerciseTitle, { color: colors.textMain }]}>{exercise.title}</Text>
                        </TouchableOpacity>
                    <Text style={[styles.exerciseDetails, { color: colors.textSec }]}>
                      {exercise.sets} series × {exercise.reps} · {exercise.targetMuscle}
                    </Text>

                    <View style={styles.exerciseActionsRow}>
                      <TouchableOpacity
                        style={[styles.startExerciseBtn, { backgroundColor: colors.accent }]}
                        onPress={() => {
                          setActiveExerciseModal({ id: exercise.id, title: exercise.title, code: exercise.code, image: exercise.image, details: `${exercise.sets} series × ${exercise.reps} · ${exercise.restSeconds} s de descanso · temporizador disponible`, instructions: exercise.instructions, restSeconds: exercise.restSeconds });
                          setExerciseTimer(exercise.restSeconds);
                          setIsTimerRunning(false);
                        }}>
                        <Feather name="play" size={14} color="#0A0E14" />
                        <Text style={styles.startExerciseBtnText}>Ver técnica & descanso</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.checkExerciseBtn,
                          { backgroundColor: exercise.completed ? colors.accent : colors.chip, borderColor: colors.accent },
                        ]}
                        onPress={() => handleConfirmSingleExercise(exercise.id)}>
                        <Ionicons
                          name={exercise.completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
                          size={18}
                          color={exercise.completed ? '#0A0E14' : colors.accent}
                        />
                        <Text style={[styles.checkExerciseBtnText, { color: exercise.completed ? '#0A0E14' : colors.accent }]}>
                          {exercise.completed ? '✓ Cargado' : 'Confirmar'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )))}
            </View>
          )}

          {/* PESTAÑA SEMANA: CALENDARIO INTERACTIVO & HORARIO PERSONALIZADO */}
          {activeRoutineTab === 'Semana' && (
            <WeeklyCalendarScheduler
              routineExercises={routineExercises}
              onConfirmExercise={handleConfirmSingleExercise}
              userId={currentAccount?.id}
              exercisesStatus={exercisesStatus}
              exercisesError={exercisesError}
              onRetryExercises={() => {
                if (currentAccount) {
                  loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate);
                }
              }}
              onAddCustomExercisePress={() => setShowAddLibraryModal(true)}
            />
          )}

          {/* PESTAÑA BIBLIOTECA: EJERCICIOS PERSONALIZADOS CON DISEÑO HOMOGÉNEO */}
          {activeRoutineTab === 'Biblioteca' && (
            <View>
              <TouchableOpacity
                style={[styles.addCustomBtn, { backgroundColor: colors.accent }]}
                onPress={() => setShowAddLibraryModal(true)}>
                <Feather name="plus-circle" size={18} color="#0A0E14" />
                <Text style={styles.addCustomBtnText}>+ Crear nuevo ejercicio</Text>
              </TouchableOpacity>

              {customExercisesList.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="barbell-outline" size={40} color={colors.textMuted} />
                  <Text style={[styles.emptyBoxTitle, { color: colors.textMain }]}>Biblioteca vacía</Text>
                  <Text style={[styles.emptyBoxText, { color: colors.textSec }]}>
                    Agrega tus propios ejercicios con fotos, series, repeticiones y descansos personalizados.
                  </Text>
                </View>
              ) : (
                customExercisesList.map((item) => (
                  <View
                    key={item.id}
                    style={[styles.exerciseCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <TouchableOpacity onPress={() => {
                      const restSeconds = 60;
                      setActiveExerciseModal({ id: item.id, title: item.title, code: item.focus, image: item.imageUri, details: `${item.sets || 4} series × ${item.reps || '10 reps'} · ${item.minutes} min de duración · ${restSeconds} s de descanso`, instructions: item.description, restSeconds });
                      setExerciseTimer(restSeconds);
                      setIsTimerRunning(false);
                    }}>
                      <Image source={{ uri: item.imageUri }} style={styles.exerciseImage} />
                    </TouchableOpacity>
                    <View style={styles.exerciseContent}>
                      <View style={styles.exerciseHeader}>
                        <Text style={[styles.exerciseCode, { color: colors.accent }]}>{item.focus.toUpperCase()}</Text>
                        {item.isSuperset && (
                          <View style={[styles.supersetTag, { backgroundColor: colors.accent }]}>
                            <Text style={styles.supersetTagText}>SUPERSET</Text>
                          </View>
                        )}
                      </View>
                      <TouchableOpacity onPress={() => {
                        const restSeconds = 60;
                        setActiveExerciseModal({ id: item.id, title: item.title, code: item.focus, image: item.imageUri, details: `${item.sets || 4} series × ${item.reps || '10 reps'} · ${item.minutes} min de duración · ${restSeconds} s de descanso`, instructions: item.description, restSeconds });
                        setExerciseTimer(restSeconds);
                        setIsTimerRunning(false);
                      }}>
                        <Text style={[styles.exerciseTitle, { color: colors.textMain }]}>{item.title}</Text>
                      </TouchableOpacity>
                      <Text style={[styles.exerciseDetails, { color: colors.textSec }]}>
                        {item.sets || 4} series × {item.reps || '10 reps'} · {item.minutes} min
                      </Text>
                      <Text style={[styles.exerciseInstructionsPreview, { color: colors.textMuted }]}>
                        {item.description}
                      </Text>
                      <View style={[styles.exerciseActionsRow, { marginTop: 10 }]}>
                        <TouchableOpacity
                          style={[styles.startExerciseBtn, { backgroundColor: colors.accent }]}
                          onPress={() => {
                            const restSeconds = 60;
                            setActiveExerciseModal({ id: item.id, title: item.title, code: item.focus, image: item.imageUri, details: `${item.sets || 4} series × ${item.reps || '10 reps'} · ${item.minutes} min de duración · ${restSeconds} s de descanso`, instructions: item.description, restSeconds });
                            setExerciseTimer(restSeconds);
                            setIsTimerRunning(false);
                          }}>
                          <Feather name="info" size={14} color="#0A0E14" />
                          <Text style={styles.startExerciseBtnText}>Ver ejercicio y temporizador</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.checkExerciseBtn, { backgroundColor: colors.chip, borderColor: colors.danger }]}
                          onPress={() => handleDeleteCustomExercise(item.id)}>
                          <Ionicons name="trash-outline" size={16} color={colors.danger} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      </ScrollView>
    );
  };

  // ============================================================================
  // SECCIÓN 3: DIETA Y ALIMENTACIÓN
  // ============================================================================
  const renderDieta = () => {
    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 160 }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.responsiveWrapper}>
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.headerDateLabel, { color: colors.textMuted }]}>NUTRE TU MEJOR VERSIÓN</Text>
              <Text style={[styles.headerGreeting, { color: colors.textMain }]}>Tu alimentación</Text>
            </View>
            <TouchableOpacity
              style={[styles.headerIconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setShowAddMealModal(true)}>
              <Ionicons name="add" size={24} color={colors.accent} />
            </TouchableOpacity>
          </View>

          {/* Resumen Nutricional Calculado */}
          <View style={[styles.nutritionHeroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.nutritionHeroHeader}>
              <Text style={[styles.nutritionHeroLabel, { color: colors.textMuted }]}>CALORÍAS CONSUMIDAS HOY</Text>
              <View style={[styles.nutritionGoalBadge, { backgroundColor: colors.chip }]}>
                <Text style={[styles.nutritionGoalBadgeText, { color: colors.accent }]}>
                  {nutritionTotals.caloriesPercent}%
                </Text>
              </View>
            </View>

            <View style={styles.nutritionCaloriesRow}>
              <Text style={[styles.nutritionCaloriesBig, { color: colors.textMain }]}>{nutritionTotals.calories}</Text>
              <Text style={[styles.nutritionCaloriesTarget, { color: colors.textMuted }]}>/ {targets.dailyKcal} kcal</Text>
            </View>

            <View style={[styles.progressBarTrack, { backgroundColor: colors.chip }]}>
              <View style={[styles.progressBarFill, { backgroundColor: colors.accent, width: `${nutritionTotals.caloriesPercent}%` }]} />
            </View>

            <View style={styles.macroBreakdownRow}>
              <View style={styles.macroCol}>
                <Text style={[styles.macroLabel, { color: colors.textMuted }]}>Proteínas</Text>
                <Text style={[styles.macroValue, { color: colors.textMain }]}>{nutritionTotals.protein} g</Text>
                <Text style={[styles.macroTarget, { color: colors.textSec }]}>/ {targets.proteinGrams} g</Text>
              </View>
              <View style={styles.macroCol}>
                <Text style={[styles.macroLabel, { color: colors.textMuted }]}>Carbos</Text>
                <Text style={[styles.macroValue, { color: colors.textMain }]}>{nutritionTotals.carbs} g</Text>
                <Text style={[styles.macroTarget, { color: colors.textSec }]}>/ {targets.carbsGrams} g</Text>
              </View>
              <View style={styles.macroCol}>
                <Text style={[styles.macroLabel, { color: colors.textMuted }]}>Grasas</Text>
                <Text style={[styles.macroValue, { color: colors.textMain }]}>{nutritionTotals.fat} g</Text>
                <Text style={[styles.macroTarget, { color: colors.textSec }]}>/ {targets.fatGrams} g</Text>
              </View>
            </View>
          </View>

          {/* Botón "+ Agregar comida / receta propia" con Foto */}
          <TouchableOpacity
            style={[styles.addCustomBtn, { backgroundColor: colors.accent, marginVertical: 12 }]}
            onPress={() => setShowAddMealModal(true)}>
            <Feather name="plus-circle" size={18} color="#0A0E14" />
            <Text style={styles.addCustomBtnText}>+ Agregar comida / receta con foto</Text>
          </TouchableOpacity>

          <Text style={[styles.sectionHeading, { color: colors.textMain, marginTop: 8 }]}>En tu menú diario</Text>

          {mealsStatus === 'error' && allMealsList.length === 0 ? (
            <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.danger }]}>
              <Ionicons name="cloud-offline-outline" size={40} color={colors.danger} />
              <Text style={[styles.emptyBoxTitle, { color: colors.textMain }]}>Error al cargar comidas</Text>
              <Text style={[styles.emptyBoxText, { color: colors.textSec }]}>
                {mealsError || 'No se pudo conectar con Supabase para obtener el menú.'}
              </Text>
              {currentAccount ? (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.accent, marginTop: 12, paddingHorizontal: 18 }]}
                  onPress={() => loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate)}>
                  <Text style={[styles.actionButtonText, { color: '#0A0E14' }]}>Reintentar</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : allMealsList.length === 0 ? (
            <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="restaurant-outline" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyBoxTitle, { color: colors.textMain }]}>Sin comidas registradas</Text>
              <Text style={[styles.emptyBoxText, { color: colors.textSec }]}>
                No hay comidas en Supabase para tu objetivo actual. Crea una receta propia o recarga el catálogo.
              </Text>
              {currentAccount ? (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.chip, borderColor: colors.border, borderWidth: 1, marginTop: 12, paddingHorizontal: 18 }]}
                  onPress={() => loadCatalogAndCapacity(currentAccount.id, userGender, fitnessGoal, todayIsoDate)}>
                  <Text style={[styles.actionButtonText, { color: colors.textMain }]}>Recargar menú</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            allMealsList.map((meal) => {
            const isCompleted = !!completedMeals[meal.id];

            return (
              <TouchableOpacity
                key={meal.id}
                style={[
                  styles.mealCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  isCompleted && { borderColor: colors.accent, backgroundColor: colors.chip },
                ]}
                activeOpacity={0.88}
                onPress={() => setShowMealDetailModal(meal)}>
                <Image source={{ uri: meal.image }} style={styles.mealImage} />
                <View style={styles.mealInfo}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[styles.mealTitle, { color: colors.textMain }]}>{meal.title}</Text>
                    {meal.isCustom && (
                      <View style={[styles.customBadge, { backgroundColor: colors.accent }]}>
                        <Text style={styles.customBadgeText}>Propia</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.mealSubtitle, { color: colors.textSec }]} numberOfLines={1}>
                    {meal.subtitle}
                  </Text>
                  <Text style={[styles.mealMacros, { color: colors.textMuted }]}>
                    {meal.calories} kcal · P: {meal.protein}g · C: {meal.carbs}g · G: {meal.fat}g
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {meal.isCustom ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeleteCustomMeal(meal.id);
                      }}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  ) : null}

                  {/* BOTÓN COMIDA YA CONSUMIDA */}
                  <TouchableOpacity
                    style={[
                      styles.mealCheckCircle,
                      { backgroundColor: isCompleted ? colors.accent : colors.chip, borderColor: colors.accent },
                    ]}
                    onPress={(e) => {
                      e.stopPropagation();
                      toggleMealCompleted(meal.id);
                    }}>
                    <Ionicons
                      name={isCompleted ? 'checkmark' : 'checkmark-outline'}
                      size={18}
                      color={isCompleted ? '#0A0E14' : colors.accent}
                    />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }))}
        </View>
      </ScrollView>
    );
  };

  // ============================================================================
  // SECCIÓN 4: PERFIL, COMPOSICIÓN & AJUSTES
  // ============================================================================
  const renderPerfil = () => {
    return (
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 160 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.responsiveWrapper}>
            <View style={styles.headerRow}>
              <View>
                <Text style={[styles.headerDateLabel, { color: colors.textMuted }]}>TU PROGRESO EMPIEZA CONTIGO</Text>
                <Text style={[styles.headerGreeting, { color: colors.textMain }]}>Mi perfil</Text>
              </View>
              <TouchableOpacity
                style={[styles.headerIconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setShowSettingsModal(true)}>
                <Ionicons name="settings-outline" size={22} color={colors.accent} />
              </TouchableOpacity>
            </View>

            {/* Foto de Perfil & Acción de Editar */}
            <View style={styles.profileAvatarSection}>
              <TouchableOpacity
                style={[styles.avatarWrapper, { borderColor: colors.accent }]}
                activeOpacity={0.85}
                onPress={() => setShowAvatarPickerModal(true)}>
                {profileImage ? (
                  <Image source={{ uri: profileImage }} style={styles.avatarImage} />
                ) : (
                  <View style={[styles.avatarPlaceholder, { backgroundColor: colors.card }]}>
                    <Text style={[styles.avatarInitials, { color: colors.accent }]}>
                      {userName ? userName.substring(0, 2).toUpperCase() : 'FL'}
                    </Text>
                  </View>
                )}
                <View style={[styles.avatarEditBadge, { backgroundColor: colors.accent }]}>
                  <Feather name="camera" size={14} color="#0A0E14" />
                </View>
              </TouchableOpacity>

              <Text style={[styles.profileName, { color: colors.textMain }]}>{userName || 'Atleta FitLife'}</Text>
              <Text style={[styles.profileMemberSince, { color: colors.textMuted }]}>Miembro desde {memberSince}</Text>
              <Text style={[styles.profilePronounTag, { color: colors.textSec }]}>
                {userGender} · Pronombres: {userPronouns}
              </Text>
            </View>

            {/* Tarjeta de Membresía con Acceso a Costos y Cambio */}
            <View style={[styles.membershipCompactCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                <View style={[styles.tierIconBadge, { backgroundColor: colors.accent }]}>
                  <MaterialCommunityIcons name="crown" size={22} color="#0A0E14" />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.tierLabel, { color: colors.textMuted }]}>PLAN ACTIVO ({MEMBERSHIP_PRICING[membershipTier].cost})</Text>
                  <Text style={[styles.tierCurrentName, { color: colors.textMain }]}>Plan {membershipTier}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.tierChangeBtn, { backgroundColor: colors.chip, borderColor: colors.border }]}
                onPress={() => setShowMembershipModal(true)}>
                <Text style={[styles.tierChangeBtnText, { color: colors.accent }]}>Cambiar plan</Text>
                <Feather name="chevron-right" size={16} color={colors.accent} />
              </TouchableOpacity>
            </View>

            {/* Módulo Interactivo: Calculadora de Músculo vs Grasa (IMC & % Grasa) */}
            <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={[styles.cardCategoryText, { color: colors.textMuted }]}>EVALUACIÓN CORPORAL</Text>
                  <Text style={[styles.cardTitleText, { color: colors.textMain }]}>Músculo vs. Grasa (OMS)</Text>
                </View>
                <TouchableOpacity
                  style={[styles.editPencilBtn, { backgroundColor: colors.chip }]}
                  onPress={() => setShowCalculatorModal(true)}>
                  <MaterialCommunityIcons name="calculator-variant" size={18} color={colors.accent} />
                </TouchableOpacity>
              </View>

              {bodyComposition ? (
                <>
                  <View style={styles.compositionMetricsRow}>
                    <View style={[styles.compositionMetricCard, { backgroundColor: colors.chip }]}>
                      <Text style={[styles.compositionMetricVal, { color: colors.accent }]}>{bodyComposition.muscleKg} kg</Text>
                      <Text style={[styles.compositionMetricLbl, { color: colors.textMuted }]}>Masa muscular</Text>
                    </View>
                    <View style={[styles.compositionMetricCard, { backgroundColor: colors.chip }]}>
                      <Text style={[styles.compositionMetricVal, { color: '#38BDF8' }]}>{bodyComposition.fatPercentage}%</Text>
                      <Text style={[styles.compositionMetricLbl, { color: colors.textMuted }]}>Grasa corporal</Text>
                    </View>
                  </View>

                  <View style={[styles.compositionBarTrack, { backgroundColor: colors.chip }]}>
                    <View style={[styles.compositionBarMuscle, { flex: bodyComposition.muscleKg }]} />
                    <View style={[styles.compositionBarFat, { flex: bodyComposition.fatPercentage * 1.5 }]} />
                  </View>
                </>
              ) : (
                <View style={{ paddingVertical: 8 }}>
                  <Text style={{ color: colors.textSec, fontSize: 13, lineHeight: 19 }}>
                    Sin mediciones registradas en Supabase aún. Toca el ícono de calculadora para evaluar y guardar tu primera composición corporal.
                  </Text>
                </View>
              )}
            </View>

            {/* Formulario de Datos Personales con Estado Guardado Claro */}
            <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitleText, { color: colors.textMain, marginBottom: 12 }]}>Datos personales</Text>

              <Text style={[styles.inputLabel, { color: colors.textSec }]}>Nombre completo</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                value={userName}
                onChangeText={setUserName}
                placeholder="Tu nombre completo"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.inputLabel, { color: colors.textSec, marginTop: 10 }]}>Género</Text>
              <View style={styles.genderRow}>
                {(['Hombre', 'Mujer', 'Otro'] as Gender[]).map((g) => {
                  const isSelected = userGender === g;
                  return (
                    <TouchableOpacity
                      key={g}
                      style={[
                        styles.genderPill,
                        { backgroundColor: isSelected ? colors.accent : colors.chip, borderColor: isSelected ? colors.accent : colors.border },
                      ]}
                      onPress={() => {
                        setUserGender(g);
                        if (g === 'Hombre') setUserPronouns('Él');
                        else if (g === 'Mujer') setUserPronouns('Ella');
                        else setUserPronouns('Elle');
                      }}>
                      <Text style={[styles.genderPillText, { color: isSelected ? '#0A0E14' : colors.textSec, fontWeight: isSelected ? '800' : '500' }]}>
                        {g}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.inputLabel, { color: colors.textSec, marginTop: 10 }]}>Pronombres</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                value={userPronouns}
                onChangeText={setUserPronouns}
                placeholder="Ej. Él, Ella, Elle"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.tripleInputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.textSec }]}>Edad</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                    value={userAge}
                    onChangeText={setUserAge}
                    keyboardType="numeric"
                    maxLength={3}
                  />
                </View>
                <View style={{ flex: 1, marginHorizontal: 8 }}>
                  <Text style={[styles.inputLabel, { color: colors.textSec }]}>Peso (kg)</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                    value={userWeight}
                    onChangeText={setUserWeight}
                    keyboardType="numeric"
                    maxLength={4}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.textSec }]}>Altura (cm)</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                    value={userHeight}
                    onChangeText={setUserHeight}
                    keyboardType="numeric"
                    maxLength={3}
                  />
                </View>
              </View>

              {/* BOTÓN DE GUARDAR CON ESTADO VISUAL CLARO */}
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: profileSaveStatus === 'saved' ? '#10B981' : colors.accent, marginTop: 18 },
                ]}
                onPress={handleSaveProfile}>
                <Ionicons
                  name={profileSaveStatus === 'saved' ? 'checkmark-done-circle' : 'checkmark'}
                  size={20}
                  color={profileSaveStatus === 'saved' ? '#FFFFFF' : '#0A0E14'}
                />
                <Text style={[styles.actionButtonText, { color: profileSaveStatus === 'saved' ? '#FFFFFF' : '#0A0E14' }]}>
                  {profileSaveStatus === 'saved' ? '✓ Datos guardados con éxito' : 'Guardar cambios'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]} edges={['top', 'left', 'right']}>
        {syncBannerMessage && (syncStatus === 'cache' || syncStatus === 'error') ? (
          <View
            style={{
              backgroundColor: syncStatus === 'cache' ? 'rgba(245, 158, 11, 0.16)' : 'rgba(239, 68, 68, 0.16)',
              borderBottomWidth: 1,
              borderBottomColor: syncStatus === 'cache' ? '#F59E0B' : '#EF4444',
              paddingHorizontal: 14,
              paddingVertical: 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
              <Ionicons
                name={syncStatus === 'cache' ? 'cloud-offline-outline' : 'alert-circle-outline'}
                size={16}
                color={syncStatus === 'cache' ? '#FBBF24' : '#FCA5A5'}
              />
              <Text
                style={{
                  color: syncStatus === 'cache' ? '#FDE68A' : '#FECACA',
                  fontSize: 12,
                  fontWeight: '700',
                  flex: 1,
                }}
                numberOfLines={2}>
                {syncBannerMessage}
              </Text>
            </View>
            <TouchableOpacity onPress={loadUserData}>
              <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '800' }}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* VISTAS PRINCIPALES */}
        {activeNav === 'Inicio' && renderInicio()}
        {activeNav === 'Rutinas' && renderRutinas()}
        {activeNav === 'Dieta' && renderDieta()}
        {activeNav === 'Perfil' && renderPerfil()}

        {/* BARRA DE NAVEGACIÓN INFERIOR ELEGANTE */}
        <View style={[styles.bottomNavBar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          {(['Inicio', 'Rutinas', 'Dieta', 'Perfil'] as const).map((tab) => {
            const isActive = activeNav === tab;
            let iconName: any = 'home-outline';
            if (tab === 'Rutinas') iconName = 'barbell-outline';
            if (tab === 'Dieta') iconName = 'restaurant-outline';
            if (tab === 'Perfil') iconName = 'person-outline';

            return (
              <TouchableOpacity
                key={tab}
                style={styles.navTabBtn}
                onPress={() => setActiveNav(tab)}
                activeOpacity={0.8}>
                <Ionicons
                  name={isActive ? (iconName.replace('-outline', '') as any) : iconName}
                  size={22}
                  color={isActive ? colors.accent : colors.textMuted}
                />
                <Text
                  style={[
                    styles.navTabLabel,
                    { color: isActive ? colors.accent : colors.textMuted, fontWeight: isActive ? '800' : '500' },
                  ]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ==================================================================== */}
        {/* MODAL 1: QR DE ESTATUS REAL DEL USUARIO                             */}
        {/* ==================================================================== */}
        <QrStatusModal
          visible={showQrStatusModal}
          onClose={() => setShowQrStatusModal(false)}
          userName={userName}
          avatarUri={profileImage}
          membershipTier={membershipTier}
          memberSince={memberSince}
          gender={userGender}
          fitnessGoal={fitnessGoal}
          userId={currentAccount?.id}
        />

        {/* ==================================================================== */}
        {/* MODAL 2: CALENTAMIENTO INTERACTIVO GUIADO CON TÉCNICA PASO A PASO    */}
        {/* ==================================================================== */}
        <WarmupInteractiveModal
          visible={showWarmupModal}
          onClose={() => setShowWarmupModal(false)}
          onCompleteWarmup={() => {
            setShowWarmupModal(false);
            showAlert('¡Calentamiento Listo!', 'Articulaciones preparadas y listas para el entrenamiento.', 'check-circle');
          }}
        />

        {/* ==================================================================== */}
        {/* MODAL 3: EVALUACIÓN MÚSCULO VS GRASA (IMC & % GRASA ADULTOS)         */}
        {/* ==================================================================== */}
        <Modal visible={showCalculatorModal} animationType="slide">
          <MuscleFatCalculator
            initialWeight={userWeight}
            initialHeight={userHeight}
            initialAge={userAge}
            initialGender={userGender}
            currentComposition={bodyComposition ?? undefined}
            onSaveComposition={async (newComp) => {
              if (!currentAccount) return;
              try {
                await updateCurrentUserProfile(currentAccount.id, { bodyComposition: newComp });
                setBodyComposition(newComp);
                setShowCalculatorModal(false);
                showAlert('Composición Actualizada', 'Tus métricas de masa muscular y grasa se guardaron en Supabase.', 'check-circle');
              } catch (e: unknown) {
                showAlert('Error', e instanceof Error ? e.message : 'No se pudo guardar en Supabase.', 'alert-circle', '#EF4444');
              }
            }}
            onClose={() => setShowCalculatorModal(false)}
          />
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 4: CAMBIO DE MEMBRESÍA CON COSTOS Y AVISO DE CAJA             */}
        {/* ==================================================================== */}
        <Modal visible={showMembershipModal} transparent animationType="slide" onRequestClose={() => setShowMembershipModal(false)}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '90%' }]}>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>Cambio de Plan de Membresía</Text>
              <Text style={[styles.modalBodyText, { color: colors.textSec }]}>
                Selecciona tu nuevo paquete. Al confirmar, deberás pasar a caja a formalizar tu pago:
              </Text>

              {(['Básico', 'Intermedio', 'Pro'] as MembershipTier[]).map((tier) => {
                const isSelected = selectedTierCandidate === tier;
                const priceInfo = MEMBERSHIP_PRICING[tier];

                return (
                  <TouchableOpacity
                    key={tier}
                    style={[
                      styles.membershipSelectCard,
                      { backgroundColor: isSelected ? colors.chip : colors.card, borderColor: isSelected ? colors.accent : colors.border },
                    ]}
                    onPress={() => setSelectedTierCandidate(tier)}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={[styles.membershipSelectTitle, { color: colors.textMain }]}>Plan {tier}</Text>
                        <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 13 }}>{priceInfo.cost}</Text>
                      </View>
                      <Text style={[styles.membershipSelectDesc, { color: colors.textSec }]}>{priceInfo.desc}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* Aviso de Caja para el usuario */}
              <View style={styles.cajaNoticeBox}>
                <Ionicons name="card-outline" size={20} color="#F59E0B" />
                <Text style={styles.cajaNoticeText}>
                  Nota importante: Para activar tu cambio al {selectedTierCandidate}, pasa a caja / recepción a pagar tu ajuste de membresía.
                </Text>
              </View>

              {/* BOTONES CONFIRMAR Y CANCELAR DE ALTO CONTRASTE */}
              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                  onPress={() => setShowMembershipModal(false)}>
                  <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalBtnPrimary, { backgroundColor: colors.accent }]}
                  onPress={async () => {
                    if (!currentAccount) return;
                    try {
                      await updateCurrentUserProfile(currentAccount.id, { membershipTier: selectedTierCandidate });
                      setMembershipTier(selectedTierCandidate);
                      setShowMembershipModal(false);
                      showAlert(
                        'Solicitud de Plan Registrada',
                        `Has seleccionado el Plan ${selectedTierCandidate} (${MEMBERSHIP_PRICING[selectedTierCandidate].cost}). Por favor pasa a caja a pagar tu ajuste.`,
                        'cash',
                        '#A3E635'
                      );
                    } catch (e: unknown) {
                      showAlert('Error', e instanceof Error ? e.message : 'No se pudo actualizar la membresía en Supabase.', 'alert-circle', '#EF4444');
                    }
                  }}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800', flexShrink: 1, textAlign: 'center' }}>Confirmar cambio de plan</Text>
                </TouchableOpacity>
              </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 5: DETALLE DE RECETA & MARCAR COMIDA YA CONSUMIDA             */}
        {/* ==================================================================== */}
        <Modal visible={!!showMealDetailModal} transparent animationType="slide">
          <View style={styles.modalBackdrop}>
            {showMealDetailModal && (
              <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '85%' }]}>
                <ScrollView showsVerticalScrollIndicator={false}>
                  <Image source={{ uri: showMealDetailModal.image }} style={styles.recipeDetailImage} />
                  <Text style={[styles.modalTitle, { color: colors.textMain, marginTop: 12 }]}>
                    {showMealDetailModal.title}
                  </Text>
                  <Text style={[styles.recipeDetailSubtitle, { color: colors.textSec }]}>
                    {showMealDetailModal.subtitle}
                  </Text>

                  <View style={[styles.recipeMacroBar, { backgroundColor: colors.chip }]}>
                    <Text style={{ color: colors.accent, fontWeight: '800' }}>{showMealDetailModal.calories} kcal</Text>
                    <Text style={{ color: colors.textSec }}>P: {showMealDetailModal.protein}g</Text>
                    <Text style={{ color: colors.textSec }}>C: {showMealDetailModal.carbs}g</Text>
                    <Text style={{ color: colors.textSec }}>G: {showMealDetailModal.fat}g</Text>
                  </View>

                  <Text style={[styles.recipeSectionHeader, { color: colors.textMain }]}>Ingredientes</Text>
                  {showMealDetailModal.ingredients.map((ing, i) => (
                    <Text key={i} style={[styles.recipeBulletText, { color: colors.textSec }]}>
                      • {ing}
                    </Text>
                  ))}

                  <Text style={[styles.recipeSectionHeader, { color: colors.textMain }]}>Preparación</Text>
                  {showMealDetailModal.steps.map((st, i) => (
                    <Text key={i} style={[styles.recipeStepText, { color: colors.textSec }]}>
                      {i + 1}. {st}
                    </Text>
                  ))}

                  {/* BOTÓN: YA CONSUMÍ ESTA COMIDA */}
                  <View style={styles.modalButtonsRow}>
                    <TouchableOpacity
                      style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                      onPress={() => setShowMealDetailModal(null)}>
                      <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cerrar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.modalBtnPrimary,
                        {
                          backgroundColor: completedMeals[showMealDetailModal.id] ? colors.chip : colors.accent,
                          borderWidth: completedMeals[showMealDetailModal.id] ? 1 : 0,
                          borderColor: colors.accent,
                        },
                      ]}
                      onPress={() => {
                        toggleMealCompleted(showMealDetailModal.id);
                        setShowMealDetailModal(null);
                      }}>
                      <Ionicons
                        name={completedMeals[showMealDetailModal.id] ? 'checkmark-circle' : 'checkmark-circle-outline'}
                        size={18}
                        color={completedMeals[showMealDetailModal.id] ? colors.accent : '#0A0E14'}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={{
                          color: completedMeals[showMealDetailModal.id] ? colors.accent : '#0A0E14',
                          fontWeight: '800',
                        }}>
                        {completedMeals[showMealDetailModal.id] ? 'Desmarcar' : '✓ Ya consumí esta comida'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </View>
            )}
          </View>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 6: AGREGAR RECETA PROPIA CON CÁMARA O GALERÍA                  */}
        {/* ==================================================================== */}
        <Modal visible={showAddMealModal} transparent animationType="slide">
          <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '88%' }]}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.modalTitle, { color: colors.textMain }]}>+ Agregar Receta Propia</Text>

                <Text style={[styles.inputLabel, { color: colors.textSec }]}>Nombre de la comida</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                  value={newMealTitle}
                  onChangeText={setNewMealTitle}
                  placeholder="Ej. Tostada francesa con frutos del bosque"
                  placeholderTextColor={colors.textMuted}
                />

                <Text style={[styles.inputLabel, { color: colors.textSec }]}>Descripción breve</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                  value={newMealSubtitle}
                  onChangeText={setNewMealSubtitle}
                  placeholder="Ej. Desayuno alto en proteína y fibra"
                  placeholderTextColor={colors.textMuted}
                />

                {/* Foto con Cámara o Galería */}
                <Text style={[styles.inputLabel, { color: colors.textSec, marginTop: 8 }]}>Foto de la comida</Text>
                <View style={styles.mealPhotoOptionRow}>
                  <TouchableOpacity style={styles.photoChoiceBtn} onPress={() => handlePickMealPhoto(true)}>
                    <Ionicons name="camera" size={18} color="#A3E635" />
                    <Text style={styles.photoChoiceBtnText}>Tomar foto</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoChoiceBtn} onPress={() => handlePickMealPhoto(false)}>
                    <Ionicons name="images" size={18} color="#A3E635" />
                    <Text style={styles.photoChoiceBtnText}>Elegir galería</Text>
                  </TouchableOpacity>
                </View>
                {newMealImage ? (
                  <Image source={{ uri: newMealImage }} style={styles.newMealPreviewImg} />
                ) : null}

                <View style={styles.tripleInputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSec }]}>Kcal</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                      value={newMealCalories}
                      onChangeText={setNewMealCalories}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1, marginHorizontal: 6 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSec }]}>Proteína (g)</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                      value={newMealProtein}
                      onChangeText={setNewMealProtein}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSec }]}>Carbos (g)</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                      value={newMealCarbs}
                      onChangeText={setNewMealCarbs}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSec }]}>Ingredientes (separados por coma)</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain, minHeight: 50 }]}
                  value={newMealIngredients}
                  onChangeText={setNewMealIngredients}
                  placeholder="Pan de masa madre, claras de huevo, canela, fresas"
                  placeholderTextColor={colors.textMuted}
                  multiline
                />

                <View style={styles.modalButtonsRow}>
                  <TouchableOpacity
                    style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                    onPress={() => setShowAddMealModal(false)}>
                    <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalBtnPrimary, { backgroundColor: colors.accent }]}
                    onPress={handleSaveCustomMeal}>
                    <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Confirmar y Guardar</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 7: CONFIRMAR AGUA (+250 ml)                                    */}
        {/* ==================================================================== */}
        <Modal visible={showWaterConfirmModal} transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="water" size={44} color="#38BDF8" style={{ alignSelf: 'center', marginBottom: 12 }} />
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>Registrar hidratación</Text>
              <Text style={[styles.modalBodyText, { color: colors.textSec }]}>
                ¿Deseas registrar un vaso de agua (+250 ml)?
              </Text>
              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                  onPress={() => setShowWaterConfirmModal(false)}>
                  <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtnPrimary, { backgroundColor: '#38BDF8' }]}
                  onPress={handleConfirmWater}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Confirmar (+250 ml)</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 8: CAMBIAR FOTO DE PERFIL (CÁMARA / GALERÍA)                  */}
        {/* ==================================================================== */}
        <Modal visible={showAvatarPickerModal} transparent animationType="slide">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>Cambiar foto de perfil</Text>
              <Text style={[styles.modalBodyText, { color: colors.textSec }]}>
                Elige cómo deseas actualizar tu foto de socio:
              </Text>

              <TouchableOpacity style={[styles.actionOptionBtn, { backgroundColor: colors.chip }]} onPress={handleTakePhoto}>
                <Ionicons name="camera" size={22} color={colors.accent} />
                <Text style={[styles.actionOptionText, { color: colors.textMain }]}>Tomar foto con la cámara</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.actionOptionBtn, { backgroundColor: colors.chip, marginTop: 8 }]} onPress={handlePickFromGallery}>
                <Ionicons name="images" size={22} color={colors.accent} />
                <Text style={[styles.actionOptionText, { color: colors.textMain }]}>Elegir desde la galería</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtnSecondary, { backgroundColor: colors.chip, marginTop: 14 }]}
                onPress={() => setShowAvatarPickerModal(false)}>
                <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 9: CREAR EJERCICIO EN BIBLIOTECA                              */}
        {/* ==================================================================== */}
        <Modal visible={showAddLibraryModal} transparent animationType="slide">
          <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '88%' }]}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.modalTitle, { color: colors.textMain }]}>+ Nuevo Ejercicio en Biblioteca</Text>

                <Text style={[styles.inputLabel, { color: colors.textSec }]}>Título del ejercicio</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                  value={newExTitle}
                  onChangeText={setNewExTitle}
                  placeholder="Ej. Prensa de piernas inclinada"
                  placeholderTextColor={colors.textMuted}
                />

                <View style={styles.tripleInputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSec }]}>Series</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                      value={newExSets}
                      onChangeText={setNewExSets}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1.5, marginHorizontal: 6 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSec }]}>Reps</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                      value={newExReps}
                      onChangeText={setNewExReps}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.inputLabel, { color: colors.textSec }]}>Minutos</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                      value={newExMinutes}
                      onChangeText={setNewExMinutes}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={[styles.inputLabel, { color: colors.textSec, marginTop: 8 }]}>Instrucciones de técnica</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain, minHeight: 60 }]}
                  value={newExDescription}
                  onChangeText={setNewExDescription}
                  placeholder="Describe la ejecución adecuada"
                  placeholderTextColor={colors.textMuted}
                  multiline
                />

                <View style={styles.modalButtonsRow}>
                  <TouchableOpacity
                    style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                    onPress={() => setShowAddLibraryModal(false)}>
                    <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalBtnPrimary, { backgroundColor: colors.accent }]}
                    onPress={handleSaveCustomExercise}>
                    <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Confirmar y Crear</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 10: AJUSTES & TEMA CLARO/OSCURO                                */}
        {/* ==================================================================== */}
        <Modal visible={showSettingsModal} transparent animationType="slide">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>Ajustes & Privacidad</Text>

              <View style={[styles.settingsItemRow, { borderBottomColor: colors.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Ionicons name={isDark ? 'moon-outline' : 'sunny-outline'} size={22} color={colors.accent} />
                  <Text style={[styles.settingsItemTitle, { color: colors.textMain }]}>
                    {isDark ? 'Modo Oscuro' : 'Modo Claro'}
                  </Text>
                </View>
                <Switch
                  value={!isDark}
                  onValueChange={async (val) => {
                    const next: ThemeMode = val ? 'light' : 'dark';
                    setThemeMode(next);
                    if (currentAccount) await updateCurrentUserProfile(currentAccount.id, { themeMode: next });
                  }}
                  trackColor={{ false: colors.chip, true: colors.accent }}
                  thumbColor={isDark ? '#0A0E14' : '#FFFFFF'}
                />
              </View>

              <TouchableOpacity
                style={[styles.settingsItemRow, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setShowSettingsModal(false);
                  setShowChangePasswordModal(true);
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Ionicons name="key-outline" size={22} color={colors.accent} />
                  <Text style={[styles.settingsItemTitle, { color: colors.textMain }]}>Cambiar contraseña</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.textMuted} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.settingsItemRow, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setShowSettingsModal(false);
                  showAlert('Cerrar sesión', '¿Deseas salir de tu cuenta?', 'logout', '#EF4444', async () => {
                    await logoutAccount();
                    router.replace('/auth');
                  }, 'Cerrar sesión', true);
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Ionicons name="log-out-outline" size={22} color={colors.danger} />
                  <Text style={[styles.settingsItemTitle, { color: colors.danger }]}>Cerrar sesión</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.danger} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtnSecondary, { backgroundColor: colors.chip, marginTop: 14 }]}
                onPress={() => setShowSettingsModal(false)}>
                <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 11: CAMBIO SEGURO DE CONTRASEÑA                               */}
        {/* ==================================================================== */}
        <Modal visible={showChangePasswordModal} transparent animationType="slide">
          <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '88%' }]}>
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>Cambiar Contraseña</Text>

              <Text style={[styles.inputLabel, { color: colors.textSec }]}>Contraseña actual</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                value={currentPasswordInput}
                onChangeText={setCurrentPasswordInput}
                secureTextEntry
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.inputLabel, { color: colors.textSec, marginTop: 10 }]}>Nueva contraseña</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                value={newPasswordInput}
                onChangeText={setNewPasswordInput}
                secureTextEntry
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.inputLabel, { color: colors.textSec, marginTop: 10 }]}>Confirmar contraseña</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.textMain }]}
                value={confirmPasswordInput}
                onChangeText={setConfirmPasswordInput}
                secureTextEntry
                placeholder="Repite la nueva contraseña"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                  onPress={() => setShowChangePasswordModal(false)}>
                  <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalBtnPrimary, { backgroundColor: colors.accent }]}
                  onPress={handleChangePassword}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Confirmar Cambio</Text>
                </TouchableOpacity>
              </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 12: AVISOS Y NOTIFICACIONES                                   */}
        {/* ==================================================================== */}
        <Modal visible={showNotificationsModal} transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>Avisos Recientes</Text>

              <View style={[styles.notifItem, { backgroundColor: colors.chip }]}>
                <Ionicons name="water" size={22} color="#38BDF8" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: colors.textMain }]}>Meta de hidratación OMS</Text>
                  <Text style={{ color: colors.textSec, fontSize: 12 }}>
                    Recomendación calculada para ti: {targets.targetWaterLiters} L / día.
                  </Text>
                </View>
              </View>

              <View style={[styles.notifItem, { backgroundColor: colors.chip }]}>
                <Ionicons name="trophy" size={22} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: colors.textMain }]}>Racha activa semanal</Text>
                  <Text style={{ color: colors.textSec, fontSize: 12 }}>
                    Llevas {progressDays} sesiones registradas esta semana.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.modalBtnPrimary, { backgroundColor: colors.accent, marginTop: 14 }]}
                onPress={() => setShowNotificationsModal(false)}>
                <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Confirmar y Entendido</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Detalle común: sirve tanto para la rutina de hoy como para la biblioteca. */}
        <Modal visible={!!activeExerciseModal} transparent animationType="slide" onRequestClose={() => setActiveExerciseModal(null)}>
          <View style={styles.modalBackdrop}>
            {activeExerciseModal && (
              <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border, maxHeight: '90%' }]}>
                <ScrollView contentContainerStyle={{ paddingBottom: 18 }} showsVerticalScrollIndicator={false}>
                  <Image source={{ uri: activeExerciseModal.image }} style={styles.recipeDetailImage} />
                  <Text style={[styles.cardCategoryText, { color: colors.accent, marginTop: 12 }]}>{activeExerciseModal.code}</Text>
                  <Text style={[styles.modalTitle, { color: colors.textMain }]}>{activeExerciseModal.title}</Text>
                  <Text style={[styles.modalBodyText, { color: colors.textSec }]}>{activeExerciseModal.details}</Text>
                  <Text style={[styles.recipeSectionHeader, { color: colors.textMain }]}>Técnica</Text>
                  <Text style={[styles.modalBodyText, { color: colors.textSec }]}>{activeExerciseModal.instructions}</Text>
                  <View style={[styles.notifItem, { backgroundColor: colors.chip, justifyContent: 'center', marginTop: 12 }]}>
                    <Ionicons name="timer-outline" size={22} color={colors.accent} />
                    <Text style={[styles.notifTitle, { color: colors.textMain }]}>Descanso: {exerciseTimer} segundos</Text>
                  </View>
                  <View style={styles.modalButtonsRow}>
                    <TouchableOpacity style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]} onPress={() => { setIsTimerRunning(false); setExerciseTimer(activeExerciseModal.restSeconds); }}>
                      <Text style={{ color: colors.textSec, fontWeight: '700' }}>Reiniciar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.modalBtnPrimary, { backgroundColor: colors.accent }]} onPress={() => setIsTimerRunning((running) => !running)}>
                      <Text style={{ color: '#0A0E14', fontWeight: '800' }}>{isTimerRunning ? 'Pausar temporizador' : 'Iniciar temporizador'}</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity style={[styles.modalBtnPrimary, { backgroundColor: colors.accent, marginTop: 10 }]} onPress={() => {
                    if (routineExercises.some((exercise) => exercise.id === activeExerciseModal.id)) {
                      handleConfirmSingleExercise(activeExerciseModal.id);
                    }
                    setActiveExerciseModal(null);
                    setIsTimerRunning(false);
                  }}>
                    <Text style={{ color: '#0A0E14', fontWeight: '800' }}>
                      {routineExercises.some((exercise) => exercise.id === activeExerciseModal.id) ? 'Confirmar ejercicio' : 'Cerrar detalle'}
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            )}
          </View>
        </Modal>

        {/* ==================================================================== */}
        {/* MODAL 13: ALERTA Y CONFIRMACIÓN GENÉRICA                             */}
        {/* ==================================================================== */}
        <Modal visible={alertModal.visible} transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MaterialCommunityIcons
                name={alertModal.icon}
                size={44}
                color={alertModal.iconColor}
                style={{ alignSelf: 'center', marginBottom: 10 }}
              />
              <Text style={[styles.modalTitle, { color: colors.textMain }]}>{alertModal.title}</Text>
              <Text style={[styles.modalBodyText, { color: colors.textSec }]}>{alertModal.message}</Text>

              <View style={styles.modalButtonsRow}>
                {alertModal.showCancel && (
                  <TouchableOpacity
                    style={[styles.modalBtnSecondary, { backgroundColor: colors.chip }]}
                    onPress={() => setAlertModal((p) => ({ ...p, visible: false }))}>
                    <Text style={{ color: colors.textSec, fontWeight: '700' }}>Cancelar</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.modalBtnPrimary, { backgroundColor: alertModal.iconColor }]}
                  onPress={() => {
                    setAlertModal((p) => ({ ...p, visible: false }));
                    if (alertModal.onConfirm) alertModal.onConfirm();
                  }}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>{alertModal.confirmText}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

// ============================================================================
// HOJA DE ESTILOS MODERNA Y RESPONSIVA
// ============================================================================
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  responsiveWrapper: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerDateLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  headerGreeting: {
    fontSize: 25,
    fontWeight: '900',
    marginTop: 2,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    gap: 8,
  },
  focusBannerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardTitleText: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  cardSubtitleText: {
    fontSize: 13,
    marginTop: 2,
  },
  aforoBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  aforoDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  aforoStatusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  occupancyCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  occupancyNumber: {
    fontSize: 20,
    fontWeight: '900',
  },
  occupancyLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardFooterDivider: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardFooterText: {
    fontSize: 12,
  },
  cardFooterTag: {
    fontSize: 11,
    fontWeight: '800',
  },
  qrAccessCard: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  qrAccessLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qrAccessTitle: {
    color: '#0A0E14',
    fontSize: 15,
    fontWeight: '900',
  },
  dualCardRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  smallCard: {
    flex: 1,
    minWidth: 140,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  smallCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plusIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  smallCardSubtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  goalSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  goalOptionPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  goalOptionPillText: {
    fontSize: 13,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 12,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  actionButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '800',
  },
  weekBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  weekBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  tabsRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabButtonText: {
    fontSize: 13,
  },
  warmupBannerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  warmupBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  warmupBannerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  exerciseCard: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  exerciseImage: {
    width: '100%',
    height: 140,
  },
  exerciseContent: {
    padding: 14,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseCode: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  supersetTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  supersetTagText: {
    color: '#0A0E14',
    fontSize: 10,
    fontWeight: '800',
  },
  exerciseTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 4,
  },
  exerciseDetails: {
    fontSize: 13,
    marginTop: 2,
  },
  exerciseInstructionsPreview: {
    fontSize: 12,
    marginTop: 6,
    lineHeight: 16,
  },
  exerciseActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    gap: 10,
  },
  startExerciseBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  startExerciseBtnText: {
    color: '#0A0E14',
    fontSize: 13,
    fontWeight: '700',
  },
  checkExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  checkExerciseBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  addCustomBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 14,
    gap: 8,
  },
  addCustomBtnText: {
    color: '#0A0E14',
    fontSize: 14,
    fontWeight: '800',
  },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginTop: 10,
  },
  emptyBoxTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
  },
  emptyBoxText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  nutritionHeroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  nutritionHeroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nutritionHeroLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  nutritionGoalBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  nutritionGoalBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  nutritionCaloriesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
    gap: 6,
  },
  nutritionCaloriesBig: {
    fontSize: 34,
    fontWeight: '900',
  },
  nutritionCaloriesTarget: {
    fontSize: 16,
    fontWeight: '600',
  },
  macroBreakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
  },
  macroCol: {
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  macroTarget: {
    fontSize: 11,
    marginTop: 1,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 10,
  },
  mealCard: {
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    marginBottom: 10,
  },
  mealImage: {
    width: 64,
    height: 64,
    borderRadius: 10,
  },
  mealInfo: {
    flex: 1,
    marginLeft: 12,
  },
  mealTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  customBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  customBadgeText: {
    color: '#0A0E14',
    fontSize: 9,
    fontWeight: '800',
  },
  mealSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  mealMacros: {
    fontSize: 11,
    marginTop: 3,
  },
  mealCheckCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  profileAvatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarWrapper: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
  },
  avatarPlaceholder: {
    width: 86,
    height: 86,
    borderRadius: 43,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: '800',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 10,
  },
  profileMemberSince: {
    fontSize: 13,
    marginTop: 2,
  },
  profilePronounTag: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  membershipCompactCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  tierIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tierLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  tierCurrentName: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 1,
  },
  tierChangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    flexShrink: 1,
    maxWidth: '48%',
  },
  tierChangeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
    flexWrap: 'wrap',
    textAlign: 'center',
  },
  editPencilBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compositionMetricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  compositionMetricCard: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  compositionMetricVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  compositionMetricLbl: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  compositionBarTrack: {
    height: 10,
    borderRadius: 5,
    flexDirection: 'row',
    overflow: 'hidden',
    marginTop: 12,
  },
  compositionBarMuscle: {
    backgroundColor: '#A3E635',
  },
  compositionBarFat: {
    backgroundColor: '#38BDF8',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  textInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  genderPillText: {
    fontSize: 13,
  },
  tripleInputRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  bottomNavBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 65,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navTabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    flex: 1,
  },
  navTabLabel: {
    fontSize: 11,
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalBodyText: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 10,
    flexShrink: 1,
  },
  modalBtnSecondary: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 10,
    flexShrink: 1,
  },
  membershipSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    marginTop: 10,
  },
  membershipSelectTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  membershipSelectDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  cajaNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    gap: 8,
  },
  cajaNoticeText: {
    color: '#F59E0B',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
    lineHeight: 16,
  },
  recipeDetailImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
  },
  recipeDetailSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  recipeMacroBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderRadius: 10,
    marginVertical: 12,
  },
  recipeSectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 6,
  },
  recipeBulletText: {
    fontSize: 13,
    marginBottom: 4,
  },
  recipeStepText: {
    fontSize: 13,
    marginBottom: 6,
    lineHeight: 18,
  },
  mealPhotoOptionRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 8,
  },
  photoChoiceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#263040',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  photoChoiceBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  newMealPreviewImg: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    marginBottom: 8,
  },
  actionOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 12,
  },
  actionOptionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingsItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  settingsItemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    gap: 12,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
});
