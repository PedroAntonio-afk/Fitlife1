import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

// Servicios de almacenamiento local y tipos
import {
  addCustomExercise,
  addCustomMeal,
  formatMemberSinceDate,
  getCurrentUser,
  getCustomExercises,
  getCustomMeals,
  logoutAccount,
  updateCurrentUserProfile,
  updateCurrentUserProgress,
} from '@/services/storage';
import {
  BodyComposition,
  CustomExercise,
  FitnessGoal,
  Gender,
  MealRecipe,
  MembershipTier,
  UserAccount,
} from '@/types/auth';
import { validateUserName } from '@/utils/security';

// ============================================================================
// BLOQUE 1: CONSTANTES & DATOS PREDEFINIDOS
// ============================================================================

// 1. Exactamente 5 ejercicios estructurados para la rutina de "Hoy"
const INITIAL_TODAY_EXERCISES = [
  {
    id: 'ex-1',
    code: '01 / PECHO · FUERZA',
    title: 'Press de banca plano',
    details: '4 series | 10 reps | 90s descanso',
    targetMuscle: 'Pectoral mayor y tríceps',
    instructions:
      'Acuéstate sobre el banco con los pies firmes en el suelo. Baja la barra de forma controlada hacia la parte media del pecho y empuja con fuerza hacia arriba sin bloquear bruscamente los codos.',
    restSeconds: 60,
    image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=350&auto=format&fit=crop',
    completed: false,
  },
  {
    id: 'ex-2',
    code: '02 / ESPALDA · CONTROL',
    title: 'Remo con mancuerna a una mano',
    details: '4 series | 12 reps | 60s descanso',
    targetMuscle: 'Dorsal ancho y romboides',
    instructions:
      'Apoya una rodilla y mano en el banco plano. Mantén la espalda recta y tira de la mancuerna hacia tu cadera apretando la escápula. Baja suavemente sintiendo la extensión.',
    restSeconds: 60,
    image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=350&auto=format&fit=crop',
    completed: false,
  },
  {
    id: 'ex-3',
    code: '03 / PIERNAS · POTENCIA',
    title: 'Prensa inclinada a 45°',
    details: '4 series | 12 reps | 75s descanso',
    targetMuscle: 'Cuádriceps, glúteos y femoral',
    instructions:
      'Coloca los pies al ancho de los hombros en la plataforma. Destraba los seguros y desciende flexionando las rodillas a 90°. Empuja con los talones sin despegar la espalda baja del respaldo.',
    restSeconds: 75,
    image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=350&auto=format&fit=crop',
    completed: false,
  },
  {
    id: 'ex-4',
    code: '04 / HOMBROS · ESTABILIDAD',
    title: 'Press militar sentado con mancuernas',
    details: '3 series | 10 reps | 60s descanso',
    targetMuscle: 'Deltoides anterior y lateral',
    instructions:
      'Siéntate en un banco con respaldo a 90°. Eleva las mancuernas a la altura de los hombros con las palmas al frente y empuja verticalmente hasta casi extender los brazos.',
    restSeconds: 60,
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=350&auto=format&fit=crop',
    completed: false,
  },
  {
    id: 'ex-5',
    code: '05 / BRAZOS · DEFINICIÓN',
    title: 'Curl de bíceps alterno con supinación',
    details: '3 series | 12 reps | 45s descanso',
    targetMuscle: 'Bíceps braquial',
    instructions:
      'De pie con una mancuerna en cada mano. Sube una mancuerna girando la muñeca hacia afuera en la parte superior para maximizar la contracción del bíceps.',
    restSeconds: 45,
    image: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=350&auto=format&fit=crop',
    completed: false,
  },
];

type TodayExerciseItem = (typeof INITIAL_TODAY_EXERCISES)[0];

// 2. Recetas con comida real detallada y sus macros (Foto real de desayuno saludable)
const INITIAL_MEAL_RECIPES: Record<string, MealRecipe> = {
  desayuno: {
    id: 'desayuno',
    title: 'Desayuno Saludable & Energético',
    subtitle: 'Tostadas integrales con aguacate, huevo pochado y fruta',
    time: '08:30',
    calories: 490,
    protein: 26,
    carbs: 52,
    fat: 16,
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=600&auto=format&fit=crop',
    ingredients: [
      '2 rebanadas de pan 100% integral de masa madre',
      '1/2 aguacate maduro machacado con limón',
      '2 huevos de campo pochados o a la plancha',
      'Puñado de tomates cherry y semillas de sésamo',
      '1 taza de frutos rojos frescos de temporada',
    ],
    steps: [
      'Tuesta las rebanadas de pan integral hasta que queden crujientes.',
      'Unta el aguacate sazonado con unas gotas de limón, sal marina y pimienta.',
      'Coloca los huevos pochados encima y decora con semillas y tomates cherry.',
      'Acompaña con el tazón de frutos rojos frescos.',
    ],
    category: 'desayuno',
  },
  almuerzo: {
    id: 'almuerzo',
    title: 'Almuerzo Proteico Completo',
    subtitle: 'Pechuga a la plancha con quinoa y vegetales al vapor',
    time: '14:00',
    calories: 680,
    protein: 50,
    carbs: 68,
    fat: 16,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop',
    ingredients: [
      '180 g de pechuga de pollo marinada con finas hierbas',
      '1 taza de quinoa cocida al vapor',
      '1 taza de brócoli, calabacín y zanahoria baby al vapor',
      '1 cucharadita de aceite de oliva extra virgen',
    ],
    steps: [
      'Cocina la pechuga a la plancha con unas gotas de aceite de oliva durante 4 minutos por lado.',
      'Calienta la quinoa cocida y sirve como cama en el plato.',
      'Acompaña con los vegetales al vapor y baña con un toque de limón.',
    ],
    category: 'almuerzo',
  },
  cena: {
    id: 'cena',
    title: 'Cena Ligera y Reparadora',
    subtitle: 'Filete de salmón fresco con espárragos grillados y ensalada',
    time: '20:30',
    calories: 470,
    protein: 38,
    carbs: 20,
    fat: 22,
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop',
    ingredients: [
      '160 g de filete de salmón fresco',
      '8 espárragos verdes frescos al grill',
      '1 taza de espinacas baby y arúgula fresca',
      'Jugo de 1/2 limón y sal rosada al gusto',
      '1 cucharadita de semillas de ajonjolí',
    ],
    steps: [
      'Sazona el salmón con limón y sal rosada. Cocina a la plancha 3 minutos por lado.',
      'Saltea los espárragos con un toque de aceite de oliva hasta que estén tiernos.',
      'Sirve sobre la cama de hojas verdes y espolvorea ajonjolí por encima.',
    ],
    category: 'cena',
  },
};

// 3. Plan semanal de 5 días claramente estructurado
const WEEKLY_5_DAYS_PLAN = [
  { day: 'Lunes', focus: 'Pecho & Tríceps', icon: 'dumbbell' as const, detail: 'Press de banca | Fondos | 45 min' },
  { day: 'Martes', focus: 'Espalda & Bíceps', icon: 'weight-lifter' as const, detail: 'Remo | Dominadas | 50 min' },
  { day: 'Miércoles', focus: 'Piernas & Glúteos', icon: 'run-fast' as const, detail: 'Prensa | Sentadilla | 55 min' },
  { day: 'Jueves', focus: 'Hombros & Core', icon: 'shield-account' as const, detail: 'Press militar | Planchas | 40 min' },
  { day: 'Viernes', focus: 'Full Body & Funcional', icon: 'fire' as const, detail: 'Circuito metabólico | 45 min' },
];

// Función para fecha dinámica del encabezado en español
function getFormattedTodayHeader(): string {
  const days = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
  const months = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
  ];
  const now = new Date();
  return `${days[now.getDay()]}, ${now.getDate()} DE ${months[now.getMonth()]}`;
}

// Función para fecha del día actual en formato YYYY-MM-DD
function getTodayDateString(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

// ============================================================================
// BLOQUE 2: COMPONENTE PRINCIPAL Y ESTADOS
// ============================================================================
export default function FitLifeApp() {
  // Estado de usuario y sesión
  const [currentAccount, setCurrentAccount] = useState<UserAccount | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [activeNav, setActiveNav] = useState<'Inicio' | 'Rutinas' | 'Dieta' | 'Perfil'>('Inicio');

  // Datos personales del perfil
  const [userName, setUserName] = useState('');
  const [userAge, setUserAge] = useState('28');
  const [userWeight, setUserWeight] = useState('75');
  const [userHeight, setUserHeight] = useState('178');
  const [targetDays, setTargetDays] = useState('5');
  const [targetWeeks, setTargetWeeks] = useState('4');
  const [membershipTier, setMembershipTier] = useState<MembershipTier>('Básico');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [memberSince, setMemberSince] = useState('noviembre de 2026');

  // PETICIÓN 2: Género del usuario (Hombre, Mujer, Otro)
  const [userGender, setUserGender] = useState<Gender>('Hombre');

  // PETICIÓN 4: Objetivo del usuario ('Aumentar masa' | 'Adelgazar' | 'Ganar fuerza')
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('Aumentar masa');

  // PETICIÓN 3: Composición Física (Crecimiento de Músculo vs Grasa)
  const [bodyComposition, setBodyComposition] = useState<BodyComposition>({
    muscleKg: 35.0,
    fatPercentage: 17.5,
    focus: 'Músculo',
    lastLoggedDate: new Date().toISOString().split('T')[0],
  });

  // Progreso físico
  const [progressDays, setProgressDays] = useState(3);
  const [progressMins, setProgressMins] = useState(45);
  const [waterMilliliters, setWaterMilliliters] = useState(1500);
  const [lastWorkoutDate, setLastWorkoutDate] = useState<string | null>(null);

  // Simulación de aforo en tiempo real (45% a 75%)
  const [occupancyPercent, setOccupancyPercent] = useState(58);
  const TOTAL_GYM_CAPACITY = 80;

  // Rutinas y ejercicios
  const [activeRoutineTab, setActiveRoutineTab] = useState<'Hoy' | 'Semana' | 'Biblioteca'>('Hoy');
  const [todayExercises, setTodayExercises] = useState(INITIAL_TODAY_EXERCISES);
  const [customExercisesList, setCustomExercisesList] = useState<CustomExercise[]>([]);

  // Comidas y recetas
  const [customMealsList, setCustomMealsList] = useState<MealRecipe[]>([]);
  const [completedMeals, setCompletedMeals] = useState<{ [mealId: string]: boolean }>({
    desayuno: true,
    almuerzo: false,
    cena: false,
  });

  // Modales
  const [showQrModal, setShowQrModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showWarmupModal, setShowWarmupModal] = useState(false);
  const [showMealModal, setShowMealModal] = useState<MealRecipe | null>(null);
  const [showAddMealModal, setShowAddMealModal] = useState(false);
  const [showAddLibraryModal, setShowAddLibraryModal] = useState(false);
  const [showAvatarPickerModal, setShowAvatarPickerModal] = useState(false);
  const [showCompositionModal, setShowCompositionModal] = useState(false);
  const [activeExerciseModal, setActiveExerciseModal] = useState<TodayExerciseItem | null>(null);
  const [exerciseTimer, setExerciseTimer] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Formulario nuevo ejercicio personalizado
  const [newExTitle, setNewExTitle] = useState('');
  const [newExFocus, setNewExFocus] = useState('Fuerza');
  const [newExMinutes, setNewExMinutes] = useState('30');
  const [newExDescription, setNewExDescription] = useState('');
  const [newExImageUri, setNewExImageUri] = useState<string | null>(null);

  // Formulario nueva comida personalizada
  const [newMealTitle, setNewMealTitle] = useState('');
  const [newMealSubtitle, setNewMealSubtitle] = useState('');
  const [newMealCategory, setNewMealCategory] = useState<'desayuno' | 'almuerzo' | 'cena' | 'snack'>('desayuno');
  const [newMealCalories, setNewMealCalories] = useState('350');
  const [newMealProtein, setNewMealProtein] = useState('25');
  const [newMealCarbs, setNewMealCarbs] = useState('30');
  const [newMealFat, setNewMealFat] = useState('10');
  const [newMealIngredients, setNewMealIngredients] = useState('');
  const [newMealSteps, setNewMealSteps] = useState('');

  // Formulario composición física
  const [inputMuscleKg, setInputMuscleKg] = useState('35.0');
  const [inputFatPercentage, setInputFatPercentage] = useState('17.5');
  const [inputCompFocus, setInputCompFocus] = useState<'Músculo' | 'Grasa' | 'Recomposición'>('Músculo');

  // Modal de confirmación genérica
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
    confirmText: 'Aceptar',
    showCancel: false,
  });

  // ============================================================================
  // BLOQUE 3: HOOKS REACT & CICLO DE VIDA
  // ============================================================================
  useEffect(() => {
    let isMounted = true;

    const loadUserData = async () => {
      try {
        const user = await getCurrentUser();
        if (!isMounted) return;

        if (!user) {
          setIsInitializing(false);
          router.replace('/auth');
          return;
        }

        setCurrentAccount(user);
        if (user.profile.name) setUserName(user.profile.name);
        if (user.profile.age) setUserAge(user.profile.age);
        if (user.profile.weight) setUserWeight(user.profile.weight);
        if (user.profile.height) setUserHeight(user.profile.height);
        if (user.profile.targetDays) setTargetDays(user.profile.targetDays);
        if (user.profile.targetWeeks) setTargetWeeks(user.profile.targetWeeks);
        if (user.profile.membershipTier) setMembershipTier(user.profile.membershipTier);
        if (user.profile.avatarUri) setProfileImage(user.profile.avatarUri);
        if (user.profile.gender) setUserGender(user.profile.gender);
        if (user.profile.fitnessGoal) setFitnessGoal(user.profile.fitnessGoal);

        if (user.profile.bodyComposition) {
          setBodyComposition(user.profile.bodyComposition);
          setInputMuscleKg(String(user.profile.bodyComposition.muscleKg));
          setInputFatPercentage(String(user.profile.bodyComposition.fatPercentage));
          setInputCompFocus(user.profile.bodyComposition.focus);
        }

        if (user.profile.memberSince) {
          setMemberSince(user.profile.memberSince);
        } else if (user.createdAt) {
          setMemberSince(formatMemberSinceDate(user.createdAt));
        }

        if (user.progress) {
          setProgressDays(user.progress.daysCompleted ?? 3);
          setProgressMins(user.progress.minutesTrained ?? 45);
          setWaterMilliliters(user.progress.waterMilliliters ?? 1500);

          const todayStr = getTodayDateString();
          const savedDate = user.progress.lastCompletedWorkoutDate ?? null;
          setLastWorkoutDate(savedDate);

          if (savedDate === todayStr) {
            setTodayExercises((prev) => prev.map((e) => ({ ...e, completed: true })));
          } else {
            setTodayExercises((prev) => prev.map((e) => ({ ...e, completed: false })));
          }

          if (user.progress.completedMeals) {
            setCompletedMeals(user.progress.completedMeals);
          }
        }

        const savedCustomExercises = await getCustomExercises(user.id);
        if (!isMounted) return;
        setCustomExercisesList(savedCustomExercises);

        const savedCustomMeals = await getCustomMeals(user.id);
        if (!isMounted) return;
        setCustomMealsList(savedCustomMeals);
      } catch {
        // Manejo seguro silencioso
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    };

    loadUserData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Simulación de aforo en tiempo real (cada 6s)
  useEffect(() => {
    const aforoInterval = setInterval(() => {
      setOccupancyPercent((prev) => {
        const delta = Math.floor(Math.random() * 8) - 3;
        const next = prev + delta;
        if (next < 45) return 47;
        if (next > 75) return 73;
        return next;
      });
    }, 6000);

    return () => clearInterval(aforoInterval);
  }, []);

  // Temporizador para el ejercicio activo (se detiene dentro del callback al llegar a 0)
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setExerciseTimer((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const showAlert = (
    title: string,
    message: string,
    icon: keyof typeof MaterialCommunityIcons.glyphMap = 'information',
    iconColor: string = '#A3E635',
    onConfirm: (() => void) | null = null,
    confirmText: string = 'Aceptar',
    showCancel: boolean = false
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

  // ============================================================================
  // BLOQUE 4: LÓGICA DE NEGOCIO, CÁLCULOS DINÁMICOS & CONTROLADORES
  // ============================================================================

  // PETICIÓN 2: Cálculos dinámicos adaptados según Género, Peso, Altura y Objetivo
  const userW = parseFloat(userWeight) || 75;
  const userH = parseFloat(userHeight) || 178;
  const userA = parseInt(userAge, 10) || 28;

  // Tasa metabólica basal estimada (Mifflin-St Jeor)
  let baseBmr = 10 * userW + 6.25 * userH - 5 * userA;
  if (userGender === 'Hombre') {
    baseBmr += 5;
  } else if (userGender === 'Mujer') {
    baseBmr -= 161;
  } else {
    baseBmr -= 78;
  }

  // TDEE con factor de actividad física
  let calculatedTdee = Math.round(baseBmr * 1.35);

  // Ajuste según objetivo (Aumentar masa, Adelgazar, Ganar fuerza)
  if (fitnessGoal === 'Aumentar masa') {
    calculatedTdee += 350;
  } else if (fitnessGoal === 'Adelgazar') {
    calculatedTdee -= 450;
  } else if (fitnessGoal === 'Ganar fuerza') {
    calculatedTdee += 100;
  }

  const targetKcal = Math.max(1400, calculatedTdee);

  // Meta de agua según género y peso
  const targetWaterLitersNumber =
    userGender === 'Hombre'
      ? Math.max(2.5, Math.round(((userW * 35) / 1000) * 10) / 10)
      : userGender === 'Mujer'
      ? Math.max(2.0, Math.round(((userW * 31) / 1000) * 10) / 10)
      : Math.max(2.2, Math.round(((userW * 33) / 1000) * 10) / 10);

  // Metas de macros dinámicos
  const proteinFactor = fitnessGoal === 'Adelgazar' ? 2.2 : fitnessGoal === 'Aumentar masa' ? 2.0 : 1.8;
  const targetProteinGrams = Math.round(userW * proteinFactor);
  const targetFatGrams = Math.round((targetKcal * 0.25) / 9);
  const targetCarbsGrams = Math.max(80, Math.round((targetKcal - (targetProteinGrams * 4 + targetFatGrams * 9)) / 4));

  // Todas las comidas (Predefinidas + Personalizadas por el usuario)
  const allMealsList: MealRecipe[] = [
    ...Object.values(INITIAL_MEAL_RECIPES),
    ...customMealsList,
  ];

  // Cálculo de calorías y macros activos según comidas marcadas
  const activeCalories = allMealsList.reduce((acc, m) => (completedMeals[m.id] ? acc + m.calories : acc), 0);
  const activeProtein = allMealsList.reduce((acc, m) => (completedMeals[m.id] ? acc + m.protein : acc), 0);
  const activeCarbs = allMealsList.reduce((acc, m) => (completedMeals[m.id] ? acc + m.carbs : acc), 0);
  const activeFat = allMealsList.reduce((acc, m) => (completedMeals[m.id] ? acc + m.fat : acc), 0);

  const toggleMealCompleted = async (mealId: string) => {
    const updated = { ...completedMeals, [mealId]: !completedMeals[mealId] };
    setCompletedMeals(updated);
    if (currentAccount) {
      await updateCurrentUserProgress(currentAccount.id, { completedMeals: updated });
    }
  };

  // PETICIÓN 1: Manejo de permisos y selección de fotos (Cámara / Galería)
  const handleTakePhotoWithCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        setShowAvatarPickerModal(false);
        showAlert(
          'Permiso de Cámara',
          'Se requiere permiso de acceso a la cámara para tomar tu foto de perfil.',
          'camera-off',
          '#EF4444'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setProfileImage(uri);
        if (currentAccount) {
          await updateCurrentUserProfile(currentAccount.id, { avatarUri: uri });
        }
        setShowAvatarPickerModal(false);
        showAlert('Foto Actualizada', 'Tu foto de perfil se ha guardado correctamente.', 'check-circle', '#A3E635');
      }
    } catch {
      showAlert('Error', 'No se pudo abrir la cámara.', 'alert-circle', '#EF4444');
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setShowAvatarPickerModal(false);
        showAlert(
          'Permiso de Galería',
          'Se requiere permiso de acceso a la galería para seleccionar tu foto de perfil.',
          'image-off',
          '#EF4444'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setProfileImage(uri);
        if (currentAccount) {
          await updateCurrentUserProfile(currentAccount.id, { avatarUri: uri });
        }
        setShowAvatarPickerModal(false);
        showAlert('Foto Actualizada', 'Tu foto de perfil se ha guardado correctamente.', 'check-circle', '#A3E635');
      }
    } catch {
      showAlert('Error', 'No se pudo abrir la galería.', 'alert-circle', '#EF4444');
    }
  };

  const pickExerciseImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Permiso Requerido', 'Permite acceso a tu galería para adjuntar fotos de ejercicios.', 'image-off', '#EF4444');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setNewExImageUri(result.assets[0].uri);
    }
  };

  // PETICIÓN 4: Cambiar Objetivo Principal y persistir en AsyncStorage
  const handleSelectFitnessGoal = async (goal: FitnessGoal) => {
    setFitnessGoal(goal);
    if (currentAccount) {
      await updateCurrentUserProfile(currentAccount.id, { fitnessGoal: goal });
    }
    showAlert(
      'Objetivo Actualizado',
      `Tu plan y calorías se han adaptado al enfoque: ${goal.toUpperCase()}.`,
      'trophy',
      '#A3E635'
    );
  };

  // PETICIÓN 2: Cambiar Género y persistir en AsyncStorage
  const handleSelectGender = async (gender: Gender) => {
    setUserGender(gender);
    if (currentAccount) {
      await updateCurrentUserProfile(currentAccount.id, { gender });
    }
    showAlert(
      'Género Actualizado',
      `Tus metas metabólicas de calorías, agua y macros se han ajustado para: ${gender}.`,
      'human-male-female',
      '#A3E635'
    );
  };

  // PETICIÓN 3: Guardar composición física (Músculo vs Grasa)
  const handleSaveComposition = async () => {
    const muscle = parseFloat(inputMuscleKg) || 35.0;
    const fat = parseFloat(inputFatPercentage) || 17.5;

    const newComp: BodyComposition = {
      muscleKg: muscle,
      fatPercentage: fat,
      focus: inputCompFocus,
      lastLoggedDate: new Date().toISOString().split('T')[0],
    };

    setBodyComposition(newComp);
    if (currentAccount) {
      await updateCurrentUserProfile(currentAccount.id, { bodyComposition: newComp });
    }

    setShowCompositionModal(false);
    showAlert('Composición Guardada', 'Tus métricas de masa muscular y grasa han sido guardadas.', 'check-circle', '#A3E635');
  };

  // PETICIÓN 5: Guardar comida/receta personalizada persistente
  const handleSaveCustomMeal = async () => {
    const title = newMealTitle.trim().slice(0, 45);
    if (!title) {
      showAlert('Campo Requerido', 'Ingresa el nombre del platillo o receta.', 'alert-circle', '#EF4444');
      return;
    }

    const kcal = parseInt(newMealCalories, 10) || 350;
    const prot = parseInt(newMealProtein, 10) || 25;
    const carbs = parseInt(newMealCarbs, 10) || 30;
    const fat = parseInt(newMealFat, 10) || 10;

    const ings = newMealIngredients
      .split('\n')
      .map((i) => i.trim())
      .filter((i) => i.length > 0);

    const steps = newMealSteps
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const newMeal: MealRecipe = {
      id: `cust_meal_${Date.now()}`,
      title,
      subtitle: newMealSubtitle.trim() || `${kcal} kcal con balance proteico`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      calories: kcal,
      protein: prot,
      carbs: carbs,
      fat: fat,
      image:
        newMealCategory === 'desayuno'
          ? 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=600&auto=format&fit=crop'
          : newMealCategory === 'almuerzo'
          ? 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop'
          : 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop',
      ingredients: ings.length > 0 ? ings : ['Ingredientes frescos según porciones deseadas.'],
      steps: steps.length > 0 ? steps : ['Preparar controlando las porciones y sazonar al gusto.'],
      isCustom: true,
      category: newMealCategory,
    };

    if (currentAccount) {
      const updated = await addCustomMeal(currentAccount.id, newMeal);
      setCustomMealsList(updated);
    } else {
      setCustomMealsList((prev) => [newMeal, ...prev]);
    }

    setNewMealTitle('');
    setNewMealSubtitle('');
    setNewMealIngredients('');
    setNewMealSteps('');
    setShowAddMealModal(false);

    showAlert('Receta Agregada', `"${newMeal.title}" se ha guardado permanentemente en tu menú.`, 'check-circle', '#A3E635');
  };

  // Selector de paquetes de membresía con aviso para asesor/recepción
  const handleSelectMembershipTier = async (tier: MembershipTier) => {
    if (membershipTier === tier) {
      showAlert('Plan Activo', `Actualmente ya cuentas con el paquete ${tier}.`, 'check-decagram', '#A3E635');
      return;
    }

    setMembershipTier(tier);
    if (currentAccount) {
      await updateCurrentUserProfile(currentAccount.id, { membershipTier: tier });
    }

    showAlert(
      'Cambio de Membresía',
      `Has seleccionado el paquete ${tier}.\n\nPor favor pasa con tu entrenador o asesor para actualizar tu membresía y luego pasa a caja a realizar tu pago.`,
      'account-cash-outline',
      '#A3E635'
    );
  };

  const handleAddWater = async () => {
    const newMl = waterMilliliters + 250;
    setWaterMilliliters(newMl);
    if (currentAccount) {
      await updateCurrentUserProgress(currentAccount.id, { waterMilliliters: newMl });
    }
    const litersStr = (newMl / 1000).toFixed(2).replace(/\.00$/, '.0');
    showAlert('Hidratación Registrada', `+250 ml agregados. Total acumulado: ${litersStr} L.`, 'water', '#A3E635');
  };

  const formatLiters = (ml: number) => {
    const l = ml / 1000;
    return l % 1 === 0 ? `${l}.0 L` : `${l.toFixed(2).replace(/0$/, '')} L`;
  };

  const isTodayWorkoutAlreadyDone = lastWorkoutDate === getTodayDateString();

  const handleFinishTodayRoutine = async () => {
    const todayStr = getTodayDateString();

    if (lastWorkoutDate === todayStr) {
      showAlert('Entrenamiento ya completado', '¡Ya registraste tu entrenamiento de hoy! Recuerda descansar.', 'check-circle', '#A3E635');
      return;
    }

    const newDays = progressDays + 1;
    const newMins = progressMins + 45;
    setProgressDays(newDays);
    setProgressMins(newMins);
    setLastWorkoutDate(todayStr);

    setTodayExercises((prev) => prev.map((e) => ({ ...e, completed: true })));

    if (currentAccount) {
      await updateCurrentUserProgress(currentAccount.id, {
        daysCompleted: newDays,
        minutesTrained: newMins,
        lastCompletedWorkoutDate: todayStr,
      });
    }

    showAlert(
      '¡Entrenamiento completado!',
      `Has sumado tu sesión del día (${newDays} de ${targetDays} sesiones esta semana). Tu progreso semanal fue guardado.`,
      'trophy',
      '#A3E635'
    );
  };

  const handleSaveCustomExercise = async () => {
    const cleanTitle = newExTitle.trim().slice(0, 40);
    const cleanFocus = newExFocus.trim().slice(0, 30);
    const cleanDescription = newExDescription.trim().slice(0, 200);

    if (!cleanTitle) {
      showAlert('Campo requerido', 'Ingresa el nombre del ejercicio.', 'alert-circle', '#EF4444');
      return;
    }

    const mins = parseFloat(newExMinutes.trim());
    if (isNaN(mins) || mins < 5 || mins > 240) {
      showAlert('Tiempo no válido', 'La duración debe ser entre 5 y 240 minutos.', 'alert-circle', '#EF4444');
      return;
    }

    const estKcal = Math.round(mins * (userW * 0.1));

    const newEx: CustomExercise = {
      id: `cust_${Date.now()}`,
      title: cleanTitle,
      focus: cleanFocus || 'Fuerza',
      minutes: String(mins),
      caloriesBurned: estKcal,
      description: cleanDescription || 'Realiza el ejercicio controlando la respiración y manteniendo la postura adecuada.',
      imageUri:
        newExImageUri ||
        'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=350&auto=format&fit=crop',
      createdAt: new Date().toISOString(),
    };

    if (currentAccount) {
      const updatedList = await addCustomExercise(currentAccount.id, newEx);
      setCustomExercisesList(updatedList);
    } else {
      setCustomExercisesList((prev) => [newEx, ...prev]);
    }

    setNewExTitle('');
    setNewExDescription('');
    setNewExImageUri(null);
    setShowAddLibraryModal(false);
    showAlert('Ejercicio Guardado', `"${newEx.title}" fue agregado permanentemente a tu biblioteca.`, 'check-circle', '#A3E635');
  };

  const handleSaveProfile = async () => {
    const cleanName = userName.trim().slice(0, 35);
    const nameCheck = validateUserName(cleanName);
    if (!nameCheck.isValid) {
      showAlert('Nombre no válido', nameCheck.error || 'Ingresa un nombre respetuoso.', 'alert-circle', '#EF4444');
      return;
    }

    const ageNum = parseInt(userAge.trim(), 10);
    if (isNaN(ageNum) || ageNum < 14 || ageNum > 100) {
      showAlert('Edad fuera de rango', 'Ingresa una edad válida entre 14 y 100 años.', 'alert-circle', '#EF4444');
      return;
    }

    const weightNum = parseFloat(userWeight.trim());
    if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
      showAlert('Peso fuera de rango', 'Ingresa un peso válido entre 30 y 300 kg.', 'alert-circle', '#EF4444');
      return;
    }

    const heightNum = parseFloat(userHeight.trim());
    if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
      showAlert('Altura fuera de rango', 'Ingresa una estatura válida entre 100 y 250 cm.', 'alert-circle', '#EF4444');
      return;
    }

    if (currentAccount) {
      await updateCurrentUserProfile(currentAccount.id, {
        name: cleanName,
        age: String(ageNum),
        weight: String(weightNum),
        height: String(heightNum),
        targetDays: targetDays.trim(),
        targetWeeks: targetWeeks.trim(),
        membershipTier: membershipTier,
        memberSince: memberSince,
        gender: userGender,
        fitnessGoal: fitnessGoal,
        bodyComposition: bodyComposition,
      });
    }

    showAlert('Perfil Actualizado', 'Tus datos, género y metas se han guardado correctamente.', 'check-circle', '#A3E635');
  };

  const handleLogout = () => {
    showAlert(
      'Cerrar Sesión',
      '¿Deseas salir de tu cuenta en este dispositivo?',
      'logout',
      '#EF4444',
      async () => {
        await logoutAccount();
        router.replace('/auth');
      },
      'Cerrar Sesión',
      true
    );
  };

  if (isInitializing) {
    return (
      <View style={[styles.mainContainer, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#A3E635" />
      </View>
    );
  }

  const qrCredentialText = `FitLife Acceso | Socio: ${userName.trim() || 'Socio'} | ID: ${currentAccount?.id || 'FIT-9021'} | Plan: ${membershipTier}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrCredentialText)}&color=0A0E14&bgcolor=FFFFFF`;

  // ============================================================================
  // BLOQUE 5: LAS 4 VISTAS PRINCIPALES
  // ============================================================================

  // VISTA 1: INICIO (HOME)
  const renderInicio = () => {
    const currentPeopleCount = Math.round((occupancyPercent / 100) * TOTAL_GYM_CAPACITY);
    const greetingName = userName.trim().split(' ')[0] || 'Atleta';

    let aforoStatusText = 'Aforo moderado';
    let aforoColor = '#A3E635';

    if (occupancyPercent >= 70) {
      aforoStatusText = 'Aforo alto';
      aforoColor = '#F59E0B';
    } else if (occupancyPercent < 50) {
      aforoStatusText = 'Poco concurrido';
      aforoColor = '#A3E635';
    }

    return (
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.responsiveContentWrapper}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>{getFormattedTodayHeader()}</Text>
            <Text style={styles.headerTitleLarge}>Vamos, {greetingName}</Text>
          </View>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => setShowNotificationsModal(true)}>
            <Ionicons name="notifications-outline" size={20} color="#94A3B8" />
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>

        {/* Tarjeta Hero de Entrenamiento Destacado */}
        <TouchableOpacity
          style={styles.heroWorkoutCard}
          activeOpacity={0.9}
          onPress={() => setActiveNav('Rutinas')}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=800&auto=format&fit=crop' }}
            style={styles.heroWorkoutBgImage}
          />
          <View style={styles.heroWorkoutOverlay} />
          <View style={styles.heroWorkoutContent}>
            <View style={styles.heroBadgeRow}>
              <View style={styles.heroCategoryPill}>
                <Text style={styles.heroCategoryPillText}>ENFOQUE: {fitnessGoal.toUpperCase()}</Text>
              </View>
              <View style={styles.heroTimeBadge}>
                <Ionicons name="time-outline" size={13} color="#A3E635" style={{ marginRight: 4 }} />
                <Text style={styles.heroTimeBadgeText}>45 MIN</Text>
              </View>
            </View>

            <View style={{ marginVertical: 8 }}>
              <Text style={styles.heroWorkoutTitle}>
                {fitnessGoal === 'Aumentar masa'
                  ? 'Fuerza & Hipertrofia Muscular'
                  : fitnessGoal === 'Adelgazar'
                  ? 'Circuito Quema Grasa & Definición'
                  : 'Potencia & Cargas Pesadas'}
              </Text>
              <Text style={styles.heroWorkoutMeta}>5 EJERCICIOS  |  4 SERIES  |  90s DESCANSO</Text>
            </View>

            <View style={styles.heroWorkoutBtnRow}>
              <View style={styles.heroActionBtn}>
                <Text style={styles.heroActionBtnText}>Ver Rutina Completa</Text>
                <Feather name="arrow-right" size={15} color="#0A0E14" style={{ marginLeft: 6 }} />
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* PETICIÓN 4: Selector de Objetivo Principal (Aumentar masa, Adelgazar, Ganar fuerza) */}
        <View style={styles.darkCard}>
          <Text style={styles.cardCategoryText}>TU OBJETIVO PRINCIPAL</Text>
          <Text style={styles.cardMainHeading}>Selecciona tu enfoque actual</Text>
          <Text style={styles.cardSubtitle}>Ajusta automáticamente tus calorías ({targetKcal} kcal) y entrenamientos.</Text>

          <View style={styles.goalButtonsContainer}>
            {(['Aumentar masa', 'Adelgazar', 'Ganar fuerza'] as const).map((goal) => {
              const isActive = fitnessGoal === goal;
              return (
                <TouchableOpacity
                  key={goal}
                  style={[styles.goalButtonCard, isActive && styles.goalButtonCardActive]}
                  onPress={() => handleSelectFitnessGoal(goal)}>
                  <MaterialCommunityIcons
                    name={goal === 'Aumentar masa' ? 'arm-flex' : goal === 'Adelgazar' ? 'fire' : 'weight-lifter'}
                    size={22}
                    color={isActive ? '#0A0E14' : '#A3E635'}
                  />
                  <Text style={[styles.goalButtonTitle, isActive && styles.goalButtonTitleActive]}>
                    {goal}
                  </Text>
                  <Text style={[styles.goalButtonDesc, isActive && { color: '#0A0E14', opacity: 0.9 }]}>
                    {goal === 'Aumentar masa' ? 'Hipertrofia' : goal === 'Adelgazar' ? 'Déficit' : 'Potencia'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Tarjeta: Espacio para ti / Aforo en vivo dinámico */}
        <View style={styles.darkCard}>
          <View style={styles.cardTwoColumns}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.cardCategoryText}>TU GIMNASIO, AHORA</Text>
              <Text style={styles.cardMainHeading}>Espacio para ti</Text>
              <Text style={styles.cardSubtitle}>Entrena a tu ritmo con plan {membershipTier}.</Text>

              <View
                style={[
                  styles.capacityPill,
                  { backgroundColor: aforoColor === '#A3E635' ? 'rgba(163, 230, 53, 0.12)' : 'rgba(245, 158, 11, 0.12)' },
                ]}>
                <View style={[styles.pillGreenDot, { backgroundColor: aforoColor }]} />
                <Text style={[styles.pillGreenText, { color: aforoColor }]}>{aforoStatusText}</Text>
              </View>

              <Text style={styles.liveCountText}>
                {currentPeopleCount} de {TOTAL_GYM_CAPACITY} personas <Text style={[styles.mutedDot, { color: aforoColor }]}>·</Text> En vivo
              </Text>
            </View>

            <View style={[styles.circleProgressRing, { borderColor: aforoColor }]}>
              <Text style={styles.circlePercentNumber}>{occupancyPercent}%</Text>
              <Text style={styles.circlePercentLabel}>ocupación</Text>
            </View>
          </View>
        </View>

        {/* Botón Neón: Mostrar QR Real */}
        <TouchableOpacity style={styles.neonQrButton} onPress={() => setShowQrModal(true)}>
          <View style={styles.neonQrContent}>
            <MaterialCommunityIcons name="qrcode-scan" size={22} color="#0A0E14" style={{ marginRight: 10 }} />
            <Text style={styles.neonQrText}>Mostrar QR de Acceso</Text>
          </View>
          <Feather name="chevron-right" size={22} color="#0A0E14" />
        </TouchableOpacity>

        {/* Fila: Calentar & Agua */}
        <View style={styles.twoCardsRow}>
          <TouchableOpacity style={styles.squareCard} onPress={() => setShowWarmupModal(true)}>
            <View style={styles.squareCardHeader}>
              <View style={styles.subtleIconBox}>
                <MaterialCommunityIcons name="lightning-bolt-outline" size={20} color="#A3E635" />
              </View>
              <Feather name="arrow-up-right" size={18} color="#94A3B8" />
            </View>
            <Text style={styles.squareCardTitle}>Calentar</Text>
            <Text style={styles.squareCardSub}>5 min · Movilidad activa</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.squareCard} onPress={handleAddWater}>
            <View style={styles.squareCardHeader}>
              <View style={styles.subtleIconBox}>
                <Ionicons name="water-outline" size={20} color="#A3E635" />
              </View>
              <View style={styles.circlePlusBtn}>
                <Feather name="plus" size={16} color="#0A0E14" />
              </View>
            </View>
            <Text style={styles.squareCardTitle}>Agua</Text>
            <Text style={styles.squareCardSub}>
              {formatLiters(waterMilliliters)} / {targetWaterLitersNumber} L
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tarjeta Sigue Sumando */}
        <View style={styles.darkCardMotivation}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.cardCategoryText}>SIGUE SUMANDO</Text>
              <Text style={styles.motivationHeading}>Tu mejor versión,{'\n'}un día a la vez.</Text>
              <Text style={styles.motivationSub}>
                Llevas {progressDays} de {targetDays} sesiones esta semana ({Math.min(100, Math.round((progressDays / (parseInt(targetDays, 10) || 5)) * 100))}%)
              </Text>
              {isTodayWorkoutAlreadyDone && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                  <Ionicons name="checkmark-circle" size={14} color="#A3E635" style={{ marginRight: 4 }} />
                  <Text style={{ color: '#A3E635', fontSize: 11, fontWeight: '700' }}>Sesión de hoy finalizada</Text>
                </View>
              )}
            </View>
            <View style={styles.lightningCircle}>
              <MaterialCommunityIcons name="lightning-bolt" size={24} color="#A3E635" />
            </View>
          </View>

          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(100, Math.round((progressDays / (parseInt(targetDays, 10) || 5)) * 100))}%` },
              ]}
            />
          </View>
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>
    );
  };

  // VISTA 2: RUTINAS
  const renderRutinas = () => {
    return (
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.responsiveContentWrapper}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>TU ENTRENAMIENTO</Text>
            <Text style={styles.headerTitleLarge}>Tus rutinas</Text>
          </View>
          <View style={styles.weekBadge}>
            <Text style={styles.weekBadgeText}>SEMANA 0{targetWeeks}</Text>
          </View>
        </View>

        <View style={styles.capsuleTabsContainer}>
          {(['Hoy', 'Semana', 'Biblioteca'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.capsuleTab, activeRoutineTab === tab && styles.capsuleTabActive]}
              onPress={() => setActiveRoutineTab(tab)}>
              <Text style={[styles.capsuleTabText, activeRoutineTab === tab && styles.capsuleTabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeRoutineTab === 'Hoy' && (
          <>
            <View style={styles.sessionHeroCard}>
              <Image
                source={{ uri: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop' }}
                style={styles.sessionHeroBgImage}
              />
              <View style={styles.sessionHeroOverlay} />
              <View style={styles.sessionHeroContent}>
                <View style={styles.heroCategoryPill}>
                  <Text style={styles.heroCategoryPillText}>RUTINA ADAPTADA: {fitnessGoal.toUpperCase()}</Text>
                </View>
                <Text style={styles.sessionHeroTitle}>Fuerza · Tren Superior</Text>
                <Text style={styles.sessionHeroMeta}>
                  45 MIN  |  5 EJERCICIOS  |  NIVEL PRO
                </Text>
              </View>
            </View>

            <View style={styles.listSectionHeader}>
              <Text style={styles.sectionTitleDark}>Tu sesión de hoy</Text>
              <Text style={styles.sectionCountText}>
                {todayExercises.filter((e) => e.completed).length} de {todayExercises.length} completados
              </Text>
            </View>

            {todayExercises.map((exercise) => (
              <View key={exercise.id} style={styles.exerciseCardItem}>
                <Image source={{ uri: exercise.image }} style={styles.exerciseImageThumb} />
                <View style={styles.exerciseInfoContainer}>
                  <Text style={styles.exerciseCategoryCode}>{exercise.code}</Text>
                  <Text style={styles.exerciseMainName}>{exercise.title}</Text>
                  <Text style={styles.exerciseSeriesReps}>{exercise.details}</Text>

                  <View style={styles.exerciseActionRow}>
                    <TouchableOpacity
                      style={[
                        styles.exerciseStartBtn,
                        exercise.completed && { backgroundColor: '#1A2E1A', borderWidth: 1, borderColor: '#A3E635' },
                      ]}
                      onPress={() => {
                        setActiveExerciseModal(exercise);
                        setExerciseTimer(exercise.restSeconds || 60);
                        setIsTimerRunning(false);
                      }}>
                      <Ionicons
                        name={exercise.completed ? 'checkmark-circle' : 'play'}
                        size={14}
                        color={exercise.completed ? '#A3E635' : '#0A0E14'}
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={[
                          styles.exerciseStartBtnText,
                          exercise.completed && { color: '#A3E635' },
                        ]}>
                        {exercise.completed ? 'Hecho (Ver)' : 'Empezar'}
                      </Text>
                    </TouchableOpacity>
                    <Text style={styles.exerciseRestTime}>
                      {exercise.details.includes('|') ? exercise.details.split('|').pop()?.trim() : '60s descanso'}
                    </Text>
                  </View>
                </View>
              </View>
            ))}

            <TouchableOpacity
              style={[
                styles.finishWorkoutNeonBtn,
                isTodayWorkoutAlreadyDone && styles.finishWorkoutCompletedBtn,
              ]}
              onPress={handleFinishTodayRoutine}
              disabled={isTodayWorkoutAlreadyDone}
              activeOpacity={isTodayWorkoutAlreadyDone ? 1 : 0.8}>
              <MaterialCommunityIcons
                name={isTodayWorkoutAlreadyDone ? 'check-decagram' : 'check-all'}
                size={22}
                color={isTodayWorkoutAlreadyDone ? '#A3E635' : '#0A0E14'}
                style={{ marginRight: 8 }}
              />
              <Text
                style={[
                  styles.finishWorkoutNeonBtnText,
                  isTodayWorkoutAlreadyDone && styles.finishWorkoutCompletedBtnText,
                ]}>
                {isTodayWorkoutAlreadyDone ? '¡Entrenamiento completado!' : 'Completar Entrenamiento de Hoy'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {activeRoutineTab === 'Semana' && (
          <View style={styles.darkCard}>
            <Text style={styles.cardMainHeading}>Plan Semanal de 5 Días</Text>
            <Text style={styles.cardSubtitle}>Distribución óptima de grupos musculares de Lunes a Viernes.</Text>

            <View style={{ marginTop: 14 }}>
              {WEEKLY_5_DAYS_PLAN.map((item, index) => (
                <View key={index} style={styles.weeklyPlanCard}>
                  <View style={styles.weeklyDayCircle}>
                    <MaterialCommunityIcons name={item.icon} size={20} color="#A3E635" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.weeklyDayTitle}>{item.day}: <Text style={{ color: '#A3E635' }}>{item.focus}</Text></Text>
                    <Text style={styles.weeklyDaySub}>{item.detail}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {activeRoutineTab === 'Biblioteca' && (
          <View>
            <TouchableOpacity style={styles.neonSecondaryBtn} onPress={() => setShowAddLibraryModal(true)}>
              <Feather name="plus-circle" size={18} color="#A3E635" style={{ marginRight: 8 }} />
              <Text style={styles.neonSecondaryBtnText}>Crear ejercicio personalizado con foto</Text>
            </TouchableOpacity>

            <Text style={[styles.sectionTitleDark, { marginBottom: 12 }]}>Ejercicios Creados por Ti ({customExercisesList.length})</Text>

            {customExercisesList.length === 0 ? (
              <View style={[styles.darkCard, { alignItems: 'center', paddingVertical: 24 }]}>
                <MaterialCommunityIcons name="dumbbell" size={36} color="#64748B" />
                <Text style={{ color: '#94A3B8', marginTop: 8, fontSize: 13, textAlign: 'center' }}>
                  Aún no tienes ejercicios personalizados guardados.{'\n'}¡Pulsa el botón superior para crear el primero!
                </Text>
              </View>
            ) : (
              customExercisesList.map((item) => (
                <View key={item.id} style={styles.exerciseCardItem}>
                  <Image source={{ uri: item.imageUri }} style={styles.exerciseImageThumb} />
                  <View style={styles.exerciseInfoContainer}>
                    <Text style={styles.exerciseCategoryCode}>{item.focus.toUpperCase()}</Text>
                    <Text style={styles.exerciseMainName}>{item.title}</Text>
                    <Text style={styles.exerciseSeriesReps}>{item.minutes} MIN  |  {item.caloriesBurned} KCAL  |  {item.focus.toUpperCase()}</Text>
                    <Text style={[styles.exerciseRestTime, { marginTop: 4 }]} numberOfLines={2}>{item.description}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>
    );
  };

  // VISTA 3: ALIMENTACIÓN (PETICIÓN 5: Comida real + Agregar receta persistente)
  const renderDieta = () => {
    return (
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.responsiveContentWrapper}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>PLAN NUTRICIONAL ({fitnessGoal.toUpperCase()})</Text>
            <Text style={styles.headerTitleLarge}>Tu alimentación</Text>
          </View>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() =>
              showAlert(
                'Guía Nutricional FitLife',
                `Tu meta diaria está ajustada a ${targetKcal} kcal según tu género (${userGender}) y objetivo (${fitnessGoal}).`,
                'food-apple-outline',
                '#A3E635'
              )
            }>
            <Ionicons name="restaurant-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* Tarjeta de Contador Nutricional Dinámico */}
        <View style={styles.darkCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.cardCategoryText}>CALORÍAS HOY · META {targetKcal} KCAL</Text>
            <View style={styles.pillGreenMini}>
              <Text style={styles.pillGreenMiniText}>{Math.min(100, Math.round((activeCalories / targetKcal) * 100))}%</Text>
            </View>
          </View>

          <View style={styles.caloriesNumberRow}>
            <Text style={styles.caloriesGiantNumber}>{activeCalories.toLocaleString()}</Text>
            <Text style={styles.caloriesTotalGoalText}>/ {targetKcal.toLocaleString()} kcal</Text>
          </View>

          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(100, Math.round((activeCalories / targetKcal) * 100))}%` },
              ]}
            />
          </View>

          <Text style={styles.caloriesRemainingGoalText}>
            {Math.max(0, targetKcal - activeCalories)} kcal restantes para tu meta de {fitnessGoal.toLowerCase()}
          </Text>

          <View style={styles.macroBarsContainer}>
            <View style={styles.macroCol}>
              <View style={styles.macroColorDotRow}>
                <View style={[styles.macroBarIndicator, { backgroundColor: '#38BDF8' }]} />
                <Text style={styles.macroLabelText}>Proteínas</Text>
              </View>
              <Text style={styles.macroCurrentValue}>{activeProtein} g</Text>
              <Text style={styles.macroGoalValue}>/ {targetProteinGrams} g</Text>
            </View>

            <View style={styles.macroCol}>
              <View style={styles.macroColorDotRow}>
                <View style={[styles.macroBarIndicator, { backgroundColor: '#A3E635' }]} />
                <Text style={styles.macroLabelText}>Carbos</Text>
              </View>
              <Text style={styles.macroCurrentValue}>{activeCarbs} g</Text>
              <Text style={styles.macroGoalValue}>/ {targetCarbsGrams} g</Text>
            </View>

            <View style={styles.macroCol}>
              <View style={styles.macroColorDotRow}>
                <View style={[styles.macroBarIndicator, { backgroundColor: '#F59E0B' }]} />
                <Text style={styles.macroLabelText}>Grasas</Text>
              </View>
              <Text style={styles.macroCurrentValue}>{activeFat} g</Text>
              <Text style={styles.macroGoalValue}>/ {targetFatGrams} g</Text>
            </View>
          </View>
        </View>

        {/* PETICIÓN 5: Botón para Agregar Comida/Receta Persistente */}
        <TouchableOpacity style={styles.neonSecondaryBtn} onPress={() => setShowAddMealModal(true)}>
          <Feather name="plus-circle" size={18} color="#A3E635" style={{ marginRight: 8 }} />
          <Text style={styles.neonSecondaryBtnText}>+ Agregar comida / receta propia</Text>
        </TouchableOpacity>

        <View style={styles.listSectionHeader}>
          <Text style={styles.sectionTitleDark}>En tu menú ({allMealsList.length} recetas)</Text>
          <Text style={styles.sectionCountText}>
            {allMealsList.filter((m) => completedMeals[m.id]).length} consumidas
          </Text>
        </View>

        {allMealsList.map((meal) => {
          const isDone = !!completedMeals[meal.id];

          return (
            <TouchableOpacity
              key={meal.id}
              style={[styles.mealCardItem, isDone && styles.mealCardItemDone]}
              activeOpacity={0.8}
              onPress={() => setShowMealModal(meal)}>
              <Image source={{ uri: meal.image }} style={styles.mealThumb} />
              <View style={styles.mealTextWrapper}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.mealTitleBold}>{meal.title}</Text>
                  {meal.isCustom && (
                    <View style={styles.customMealBadge}>
                      <Text style={styles.customMealBadgeText}>Propia</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.mealDescription} numberOfLines={1}>{meal.subtitle}</Text>
                <Text style={styles.mealCaloriesMeta}>
                  {meal.calories} KCAL  |  {meal.time}  |  {meal.protein}G PROT  |  {meal.carbs}G CARBS
                </Text>
              </View>
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  toggleMealCompleted(meal.id);
                }}
                style={styles.checkCircleBtn}>
                <Ionicons
                  name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
                  size={26}
                  color={isDone ? '#A3E635' : '#64748B'}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 110 }} />
      </ScrollView>
    );
  };

  // VISTA 4: PERFIL (PETICIONES 1, 2, 3: Avatar modal, Género, Composición física)
  const renderPerfil = () => {
    return (
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.responsiveContentWrapper}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>MI CUENTA FITLIFE</Text>
            <Text style={styles.headerTitleLarge}>Mi perfil</Text>
          </View>
          <TouchableOpacity style={styles.headerIconBtn} onPress={handleLogout}>
            <Feather name="log-out" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>

        {/* PETICIÓN 1: Avatar con toque directo para editar foto (Cámara / Galería) */}
        <View style={styles.profileAvatarHero}>
          <TouchableOpacity
            onPress={() => setShowAvatarPickerModal(true)}
            style={styles.avatarGlowCircle}
            activeOpacity={0.8}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.avatarImgReal} />
            ) : (
              <View style={styles.avatarDefaultPlaceholder}>
                <Ionicons name="person" size={48} color="#94A3B8" />
              </View>
            )}
            <View style={styles.pencilEditBadge}>
              <MaterialCommunityIcons name="camera" size={14} color="#0A0E14" />
            </View>
          </TouchableOpacity>
          <Text style={styles.profileHeroName}>{userName || 'Mi Perfil'}</Text>
          <Text style={styles.profileHeroSub}>Miembro desde {memberSince}</Text>
          <TouchableOpacity onPress={() => setShowAvatarPickerModal(true)} style={styles.changePhotoPill}>
            <Ionicons name="camera-outline" size={14} color="#A3E635" style={{ marginRight: 4 }} />
            <Text style={styles.changePhotoPillText}>Cambiar foto de perfil</Text>
          </TouchableOpacity>
        </View>

        {/* PETICIÓN 2: Selector de Género (Hombre, Mujer, Otro) */}
        <View style={styles.darkCard}>
          <Text style={styles.cardCategoryText}>GÉNERO & METABOLISMO</Text>
          <Text style={styles.cardMainHeading}>Selecciona tu género</Text>
          <Text style={styles.cardSubtitle}>
            Ajusta automáticamente el gasto calórico basal y la hidratación recomendada.
          </Text>

          <View style={styles.genderSelectorContainer}>
            {(['Hombre', 'Mujer', 'Otro'] as const).map((gender) => {
              const isActive = userGender === gender;
              return (
                <TouchableOpacity
                  key={gender}
                  style={[styles.genderButton, isActive && styles.genderButtonActive]}
                  onPress={() => handleSelectGender(gender)}>
                  <MaterialCommunityIcons
                    name={gender === 'Hombre' ? 'gender-male' : gender === 'Mujer' ? 'gender-female' : 'gender-non-binary'}
                    size={20}
                    color={isActive ? '#0A0E14' : '#A3E635'}
                  />
                  <Text style={[styles.genderButtonText, isActive && styles.genderButtonTextActive]}>
                    {gender}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* PETICIÓN 3: Sección de Composición Física (Crecimiento de Músculo vs Grasa) */}
        <View style={styles.darkCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardCategoryText}>COMPOSICIÓN FÍSICA</Text>
              <Text style={styles.cardMainHeading}>Músculo vs. Grasa</Text>
            </View>
            <TouchableOpacity
              style={styles.updateCompBtn}
              onPress={() => setShowCompositionModal(true)}>
              <Feather name="edit-2" size={14} color="#0A0E14" style={{ marginRight: 4 }} />
              <Text style={styles.updateCompBtnText}>Registrar</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.cardSubtitle}>
            Enfoque activo: <Text style={{ color: '#A3E635', fontWeight: '800' }}>{bodyComposition.focus}</Text>
          </Text>

          <View style={styles.compositionBarsRow}>
            <View style={styles.compBarCol}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={styles.compBarLabel}>Masa Muscular</Text>
                <Text style={styles.compBarValue}>{bodyComposition.muscleKg} kg</Text>
              </View>
              <View style={styles.compBarTrack}>
                <View
                  style={[
                    styles.compBarFill,
                    { width: `${Math.min(100, Math.round((bodyComposition.muscleKg / userW) * 100))}%`, backgroundColor: '#A3E635' },
                  ]}
                />
              </View>
              <Text style={styles.compBarSub}>~{Math.round((bodyComposition.muscleKg / userW) * 100)}% de tu peso corporal</Text>
            </View>

            <View style={styles.compBarCol}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={styles.compBarLabel}>Grasa Corporal</Text>
                <Text style={[styles.compBarValue, { color: '#F59E0B' }]}>{bodyComposition.fatPercentage}%</Text>
              </View>
              <View style={styles.compBarTrack}>
                <View
                  style={[
                    styles.compBarFill,
                    { width: `${Math.min(100, bodyComposition.fatPercentage * 2.5)}%`, backgroundColor: '#F59E0B' },
                  ]}
                />
              </View>
              <Text style={styles.compBarSub}>
                {bodyComposition.fatPercentage < 15 ? 'Definido' : bodyComposition.fatPercentage < 22 ? 'Saludable' : 'Elevado'}
              </Text>
            </View>
          </View>
        </View>

        {/* Selector de Membresía Funcional */}
        <View style={styles.darkCard}>
          <Text style={styles.cardCategoryText}>PLAN DE MEMBRESÍA</Text>
          <Text style={[styles.cardMainHeading, { fontSize: 17 }]}>Elige tu paquete FitLife</Text>

          <View style={styles.membershipOptionsContainer}>
            {(['Básico', 'Intermedio', 'Pro'] as const).map((tier) => (
              <TouchableOpacity
                key={tier}
                style={[
                  styles.tierButtonCard,
                  membershipTier === tier && styles.tierButtonCardActive,
                ]}
                onPress={() => handleSelectMembershipTier(tier)}>
                <MaterialCommunityIcons
                  name={tier === 'Pro' ? 'crown' : tier === 'Intermedio' ? 'shield-star' : 'account-check'}
                  size={22}
                  color={membershipTier === tier ? '#0A0E14' : '#A3E635'}
                />
                <Text
                  style={[
                    styles.tierButtonTitle,
                    membershipTier === tier && styles.tierButtonTitleActive,
                  ]}>
                  {tier}
                </Text>
                <Text
                  style={[
                    styles.tierButtonDesc,
                    membershipTier === tier && { color: '#0A0E14', opacity: 0.8 },
                  ]}>
                  {tier === 'Pro' ? 'Acceso 24/7' : tier === 'Intermedio' ? 'Total' : 'Estándar'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 3 Métricas: Plan, Sesiones, Semanas */}
        <View style={styles.profileStatsRow}>
          <View style={styles.profileStatBox}>
            <Text style={[styles.profileStatNumber, { color: '#A3E635' }]}>{membershipTier}</Text>
            <Text style={styles.profileStatSubLabel}>Membresía</Text>
          </View>
          <View style={styles.profileStatBox}>
            <Text style={styles.profileStatNumber}>{progressDays}</Text>
            <Text style={styles.profileStatSubLabel}>Sesiones</Text>
          </View>
          <View style={styles.profileStatBox}>
            <Text style={styles.profileStatNumber}>0{targetWeeks}</Text>
            <Text style={styles.profileStatSubLabel}>Semanas</Text>
          </View>
        </View>

        {/* Datos Personales con Validación */}
        <View style={styles.personalDataContainer}>
          <Text style={styles.personalDataTitle}>Datos personales</Text>
          <Text style={styles.personalDataSub}>Valores protegidos con límites numéricos biológicos.</Text>

          <Text style={styles.darkInputLabel}>Nombre completo</Text>
          <View style={styles.darkInputRowWrapper}>
            <TextInput
              style={styles.darkTextInput}
              value={userName}
              onChangeText={setUserName}
              maxLength={35}
              placeholderTextColor="#64748B"
            />
            <MaterialCommunityIcons name="shield-check" size={18} color="#A3E635" />
          </View>

          <View style={styles.threeInputsRow}>
            <View style={styles.statInputBox}>
              <Text style={styles.statInputTopLabel}>Edad</Text>
              <View style={styles.statInputValueRow}>
                <TextInput
                  style={styles.statInnerInput}
                  value={userAge}
                  onChangeText={setUserAge}
                  keyboardType="numeric"
                  maxLength={3}
                />
                <Text style={styles.statUnitText}>años</Text>
              </View>
            </View>

            <View style={styles.statInputBox}>
              <Text style={styles.statInputTopLabel}>Peso</Text>
              <View style={styles.statInputValueRow}>
                <TextInput
                  style={styles.statInnerInput}
                  value={userWeight}
                  onChangeText={setUserWeight}
                  keyboardType="numeric"
                  maxLength={4}
                />
                <Text style={styles.statUnitText}>kg</Text>
              </View>
            </View>

            <View style={styles.statInputBox}>
              <Text style={styles.statInputTopLabel}>Altura</Text>
              <View style={styles.statInputValueRow}>
                <TextInput
                  style={styles.statInnerInput}
                  value={userHeight}
                  onChangeText={setUserHeight}
                  keyboardType="numeric"
                  maxLength={4}
                />
                <Text style={styles.statUnitText}>cm</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.neonSaveButton} onPress={handleSaveProfile}>
            <Ionicons name="checkmark" size={20} color="#0A0E14" style={{ marginRight: 6 }} />
            <Text style={styles.neonSaveButtonText}>Guardar cambios</Text>
          </TouchableOpacity>

          <View style={styles.securityLegendRow}>
            <Ionicons name="lock-closed-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
            <Text style={styles.securityLegendText}>Filtro de seguridad y datos protegidos en tu dispositivo.</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.darkLogoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" style={{ marginRight: 8 }} />
          <Text style={styles.darkLogoutBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>

        <View style={{ height: 110 }} />
      </ScrollView>
    );
  };

  // ============================================================================
  // BLOQUE 6: RENDER PRINCIPAL Y MODALES INTERACTIVOS
  // ============================================================================
  return (
    <KeyboardAvoidingView
      style={styles.mainContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.contentArea}>
        {activeNav === 'Inicio' && renderInicio()}
        {activeNav === 'Rutinas' && renderRutinas()}
        {activeNav === 'Dieta' && renderDieta()}
        {activeNav === 'Perfil' && renderPerfil()}
      </View>

      {/* 1. MODAL QR REAL */}
      <Modal visible={showQrModal} animationType="slide" transparent={false} onRequestClose={() => setShowQrModal(false)}>
        <View style={[styles.mainContainer, { paddingHorizontal: 24, paddingTop: 60 }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => setShowQrModal(false)} style={styles.headerIconBtn}>
              <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitleLarge}>Mi Acceso QR</Text>
            <View style={{ width: 42 }} />
          </View>

          <View style={[styles.darkCard, { alignItems: 'center', marginTop: 16 }]}>
            <View style={styles.qrUserHeader}>
              {profileImage ? (
                <Image source={{ uri: profileImage }} style={styles.qrAvatarImg} />
              ) : (
                <View style={styles.qrAvatarPlaceholder}>
                  <Ionicons name="person" size={24} color="#94A3B8" />
                </View>
              )}
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800' }}>{userName || 'Socio FitLife'}</Text>
                <Text style={{ color: '#94A3B8', fontSize: 12 }}>Plan {membershipTier} Activo</Text>
              </View>
              <View style={styles.pillGreenMini}>
                <Text style={styles.pillGreenMiniText}>Válido</Text>
              </View>
            </View>

            <View style={styles.qrCodeContainerBox}>
              <Image source={{ uri: qrCodeUrl }} style={styles.qrRealImage} />
            </View>

            <Text style={{ color: '#94A3B8', fontSize: 12, textAlign: 'center', marginVertical: 14 }}>
              Código dinámico codificado con tu ID ({currentAccount?.id || 'FIT-9021'}) y membresía {membershipTier}.
            </Text>

            <View style={styles.validAccessPill}>
              <MaterialCommunityIcons name="shield-check" size={16} color="#A3E635" style={{ marginRight: 6 }} />
              <Text style={{ color: '#A3E635', fontSize: 12, fontWeight: '700' }}>
                Acceso válido • Hoy, 06:00 a 23:00
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* 2. MODAL DE NOTIFICACIONES */}
      <Modal visible={showNotificationsModal} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Notificaciones Recientes</Text>
              <TouchableOpacity onPress={() => setShowNotificationsModal(false)}>
                <Feather name="x" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.notificationItem}>
              <MaterialCommunityIcons name="water" size={22} color="#38BDF8" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>Meta de Hidratación</Text>
                <Text style={styles.notifSub}>
                  Llevas {formatLiters(waterMilliliters)} de tu meta diaria ({targetWaterLitersNumber} L).
                </Text>
              </View>
            </View>

            <View style={styles.notificationItem}>
              <MaterialCommunityIcons name="trophy" size={22} color="#A3E635" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>Objetivo Activo</Text>
                <Text style={styles.notifSub}>Enfocado en {fitnessGoal.toUpperCase()} con meta de {targetKcal} kcal.</Text>
              </View>
            </View>

            <View style={styles.notificationItem}>
              <MaterialCommunityIcons name="crown" size={22} color="#F59E0B" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>Plan de Membresía</Text>
                <Text style={styles.notifSub}>Tu paquete {membershipTier} te otorga acceso completo al gimnasio.</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.modalBtnBase, { backgroundColor: '#A3E635', width: '100%', marginTop: 12 }]}
              onPress={() => setShowNotificationsModal(false)}>
              <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 3. MODAL DE CALENTAMIENTO */}
      <Modal visible={showWarmupModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Calentamiento Dinámico</Text>
              <TouchableOpacity onPress={() => setShowWarmupModal(false)}>
                <Feather name="x" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalBodyText}>5 minutos de activación articular para prevenir lesiones y mejorar tu rendimiento:</Text>

            <View style={{ marginVertical: 10 }}>
              <Text style={styles.warmupStepItem}>1. Rotación articular de hombros y cuello (60 seg)</Text>
              <Text style={styles.warmupStepItem}>2. Círculos de cadera y movilidad pélvica (60 seg)</Text>
              <Text style={styles.warmupStepItem}>3. Balanceos controlados de piernas (60 seg)</Text>
              <Text style={styles.warmupStepItem}>4. Jumping jacks a ritmo suave (60 seg)</Text>
              <Text style={styles.warmupStepItem}>5. Sentadillas con peso corporal y respiración (60 seg)</Text>
            </View>

            <TouchableOpacity
              style={[styles.modalBtnBase, { backgroundColor: '#A3E635', width: '100%', marginTop: 10 }]}
              onPress={() => {
                setShowWarmupModal(false);
                showAlert('¡Cuerpo Activado!', 'Has completado tus 5 minutos de calentamiento articular.', 'lightning-bolt', '#A3E635');
              }}>
              <Text style={{ color: '#0A0E14', fontWeight: '800' }}>✓ ¡Listo para entrenar!</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 4. MODAL DETALLE DE RECETA COMPLETA */}
      <Modal visible={!!showMealModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentBox, { maxHeight: '90%' }]}>
            {showMealModal && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Image source={{ uri: showMealModal.image }} style={styles.recipeModalImage} />

                <Text style={[styles.cardCategoryText, { marginTop: 12 }]}>{showMealModal.time} · {showMealModal.title.toUpperCase()}</Text>
                <Text style={styles.recipeModalTitle}>{showMealModal.subtitle}</Text>
                <Text style={{ color: '#A3E635', fontSize: 16, fontWeight: '800', marginBottom: 12 }}>
                  {showMealModal.calories} kcal · {showMealModal.protein}g proteína · {showMealModal.carbs}g carbos · {showMealModal.fat}g grasa
                </Text>

                <Text style={styles.recipeSubheader}>Ingredientes requeridos:</Text>
                {showMealModal.ingredients.map((ing, i) => (
                  <View key={i} style={styles.ingredientRow}>
                    <Ionicons name="checkmark-circle-outline" size={16} color="#A3E635" style={{ marginRight: 8 }} />
                    <Text style={styles.ingredientText}>{ing}</Text>
                  </View>
                ))}

                <Text style={[styles.recipeSubheader, { marginTop: 14 }]}>Preparación paso a paso:</Text>
                {showMealModal.steps.map((step, s) => (
                  <View key={s} style={{ marginBottom: 8 }}>
                    <Text style={{ color: '#A3E635', fontSize: 12, fontWeight: '700' }}>Paso {s + 1}:</Text>
                    <Text style={styles.stepInstructionText}>{step}</Text>
                  </View>
                ))}

                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#A3E635', width: '100%', marginTop: 16 }]}
                  onPress={() => {
                    toggleMealCompleted(showMealModal.id);
                    setShowMealModal(null);
                  }}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>
                    {completedMeals[showMealModal.id] ? 'Desmarcar como consumida' : '✓ Marcar como consumida'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#1C2430', width: '100%', marginTop: 8 }]}
                  onPress={() => setShowMealModal(null)}>
                  <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cerrar</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* 5. MODAL EJERCICIO ACTIVO CON TEMPORIZADOR */}
      <Modal visible={!!activeExerciseModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentBox, { maxHeight: '90%' }]}>
            {activeExerciseModal && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Image source={{ uri: activeExerciseModal.image }} style={styles.recipeModalImage} />

                <Text style={[styles.cardCategoryText, { marginTop: 12 }]}>{activeExerciseModal.code}</Text>
                <Text style={styles.recipeModalTitle}>{activeExerciseModal.title}</Text>
                <Text style={styles.modalBodyText}>{activeExerciseModal.details}</Text>

                <View style={styles.timerCardBox}>
                  <Text style={styles.timerTitleLabel}>TEMPORIZADOR DE DESCANSO</Text>
                  <Text style={styles.timerCountdownNumber}>
                    00:{exerciseTimer < 10 ? `0${exerciseTimer}` : exerciseTimer}
                  </Text>

                  <View style={styles.timerControlsRow}>
                    <TouchableOpacity
                      style={[styles.timerControlBtn, { backgroundColor: '#A3E635' }]}
                      onPress={() => setIsTimerRunning(!isTimerRunning)}>
                      <Text style={{ color: '#0A0E14', fontWeight: '800' }}>
                        {isTimerRunning ? 'Pausar' : 'Iniciar'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.timerControlBtn, { backgroundColor: '#1C2430' }]}
                      onPress={() => {
                        setIsTimerRunning(false);
                        setExerciseTimer(activeExerciseModal.restSeconds || 60);
                      }}>
                      <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Reiniciar</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.recipeSubheader}>Instrucciones de Técnica:</Text>
                <Text style={styles.stepInstructionText}>
                  {activeExerciseModal.instructions || 'Mantén el movimiento controlado, la espalda recta y no apures el tiempo de descanso.'}
                </Text>

                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#A3E635', width: '100%', marginTop: 16 }]}
                  onPress={() => {
                    setTodayExercises((prev) =>
                      prev.map((e) => (e.id === activeExerciseModal.id ? { ...e, completed: true } : e))
                    );
                    setActiveExerciseModal(null);
                    showAlert('Ejercicio Completado', `¡Buen trabajo con "${activeExerciseModal.title}"!`, 'check-circle', '#A3E635');
                  }}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>✓ Marcar Ejercicio Completado</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#1C2430', width: '100%', marginTop: 8 }]}
                  onPress={() => setActiveExerciseModal(null)}>
                  <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cerrar</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* 6. MODAL CREAR EJERCICIO PERSONALIZADO */}
      <Modal visible={showAddLibraryModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentBox, { maxHeight: '90%' }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitleText}>Crear Ejercicio Personalizado</Text>
              <Text style={styles.modalBodyText}>Se guardará permanentemente en tu biblioteca con AsyncStorage.</Text>

              <Text style={styles.darkInputLabel}>Nombre del ejercicio</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Ej. Dominadas supinas"
                placeholderTextColor="#64748B"
                value={newExTitle}
                onChangeText={setNewExTitle}
              />

              <Text style={styles.darkInputLabel}>Enfoque / Grupo muscular</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Ej. Espalda y Bíceps"
                placeholderTextColor="#64748B"
                value={newExFocus}
                onChangeText={setNewExFocus}
              />

              <Text style={styles.darkInputLabel}>Tiempo estimado (minutos)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="30"
                placeholderTextColor="#64748B"
                value={newExMinutes}
                onChangeText={setNewExMinutes}
                keyboardType="numeric"
              />

              <Text style={styles.darkInputLabel}>¿Cómo se hace el ejercicio? (Técnica)</Text>
              <TextInput
                style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Describe la postura, respiración y precauciones..."
                placeholderTextColor="#64748B"
                value={newExDescription}
                onChangeText={setNewExDescription}
                multiline
              />

              <TouchableOpacity style={styles.pickImageBtn} onPress={pickExerciseImage}>
                <Ionicons name="camera-outline" size={20} color="#A3E635" style={{ marginRight: 8 }} />
                <Text style={{ color: '#A3E635', fontWeight: '700', fontSize: 13 }}>
                  {newExImageUri ? '✓ Imagen seleccionada (cambiar)' : 'Adjuntar imagen de referencia'}
                </Text>
              </TouchableOpacity>

              {newExImageUri && (
                <Image source={{ uri: newExImageUri }} style={styles.previewAttachedImage} />
              )}

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#1C2430', flex: 1 }]}
                  onPress={() => setShowAddLibraryModal(false)}>
                  <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#A3E635', flex: 1 }]}
                  onPress={handleSaveCustomExercise}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* PETICIÓN 1: MODAL ACCIÓN FOTO DE PERFIL (CÁMARA / GALERÍA LIMPIO) */}
      <Modal visible={showAvatarPickerModal} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitleText}>Actualizar Foto de Perfil</Text>
              <TouchableOpacity onPress={() => setShowAvatarPickerModal(false)}>
                <Feather name="x" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalBodyText}>Elige cómo deseas capturar o seleccionar tu nueva foto:</Text>

            <TouchableOpacity style={styles.avatarActionOption} onPress={handleTakePhotoWithCamera}>
              <View style={styles.avatarActionIconCircle}>
                <MaterialCommunityIcons name="camera" size={22} color="#A3E635" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.avatarActionTitle}>Tomar foto con la cámara</Text>
                <Text style={styles.avatarActionSub}>Abre la cámara y tómate una foto ahora</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.avatarActionOption} onPress={handlePickFromGallery}>
              <View style={styles.avatarActionIconCircle}>
                <MaterialCommunityIcons name="image-multiple" size={22} color="#A3E635" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.avatarActionTitle}>Elegir de la galería</Text>
                <Text style={styles.avatarActionSub}>Selecciona una imagen de tu dispositivo</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalBtnBase, { backgroundColor: '#1C2430', width: '100%', marginTop: 8 }]}
              onPress={() => setShowAvatarPickerModal(false)}>
              <Text style={{ color: '#94A3B8', fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PETICIÓN 3: MODAL REGISTRAR COMPOSICIÓN FÍSICA (MÚSCULO VS GRASA) */}
      <Modal visible={showCompositionModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentBox, { maxHeight: '90%' }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitleText}>Composición Corporal</Text>
                <TouchableOpacity onPress={() => setShowCompositionModal(false)}>
                  <Feather name="x" size={22} color="#94A3B8" />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalBodyText}>Registra tu avance de masa muscular y grasa para calibrar tus metas:</Text>

              <Text style={styles.darkInputLabel}>Masa Muscular Estimada (kg)</Text>
              <TextInput
                style={styles.modalInput}
                value={inputMuscleKg}
                onChangeText={setInputMuscleKg}
                keyboardType="numeric"
                placeholder="Ej. 35.0"
                placeholderTextColor="#64748B"
              />

              <Text style={styles.darkInputLabel}>Porcentaje de Grasa Corporal (%)</Text>
              <TextInput
                style={styles.modalInput}
                value={inputFatPercentage}
                onChangeText={setInputFatPercentage}
                keyboardType="numeric"
                placeholder="Ej. 17.5"
                placeholderTextColor="#64748B"
              />

              <Text style={styles.darkInputLabel}>Enfoque de Composición</Text>
              <View style={styles.genderSelectorContainer}>
                {(['Músculo', 'Grasa', 'Recomposición'] as const).map((f) => (
                  <TouchableOpacity
                    key={f}
                    style={[styles.genderButton, inputCompFocus === f && styles.genderButtonActive]}
                    onPress={() => setInputCompFocus(f)}>
                    <Text style={[styles.genderButtonText, inputCompFocus === f && styles.genderButtonTextActive]}>
                      {f}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#1C2430', flex: 1 }]}
                  onPress={() => setShowCompositionModal(false)}>
                  <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#A3E635', flex: 1 }]}
                  onPress={handleSaveComposition}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Guardar Medición</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* PETICIÓN 5: MODAL AGREGAR COMIDA / RECETA PROPIA */}
      <Modal visible={showAddMealModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContentBox, { maxHeight: '90%' }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitleText}>Agregar Comida o Receta</Text>
                <TouchableOpacity onPress={() => setShowAddMealModal(false)}>
                  <Feather name="x" size={22} color="#94A3B8" />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalBodyText}>Guarda tus recetas favoritas en AsyncStorage para que se conserven siempre:</Text>

              <Text style={styles.darkInputLabel}>Nombre del platillo</Text>
              <TextInput
                style={styles.modalInput}
                value={newMealTitle}
                onChangeText={setNewMealTitle}
                placeholder="Ej. Omelette con claras y pavo"
                placeholderTextColor="#64748B"
              />

              <Text style={styles.darkInputLabel}>Breve descripción</Text>
              <TextInput
                style={styles.modalInput}
                value={newMealSubtitle}
                onChangeText={setNewMealSubtitle}
                placeholder="Ej. Alto en proteína y bajo en sodio"
                placeholderTextColor="#64748B"
              />

              <Text style={styles.darkInputLabel}>Tiempo de comida</Text>
              <View style={styles.genderSelectorContainer}>
                {(['desayuno', 'almuerzo', 'cena', 'snack'] as const).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.genderButton, newMealCategory === cat && styles.genderButtonActive]}
                    onPress={() => setNewMealCategory(cat)}>
                    <Text style={[styles.genderButtonText, newMealCategory === cat && styles.genderButtonTextActive]}>
                      {cat.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.threeInputsRow}>
                <View style={styles.statInputBox}>
                  <Text style={styles.statInputTopLabel}>Calorías</Text>
                  <TextInput
                    style={styles.statInnerInput}
                    value={newMealCalories}
                    onChangeText={setNewMealCalories}
                    keyboardType="numeric"
                  />
                  <Text style={styles.statUnitText}>kcal</Text>
                </View>

                <View style={styles.statInputBox}>
                  <Text style={styles.statInputTopLabel}>Proteína</Text>
                  <TextInput
                    style={styles.statInnerInput}
                    value={newMealProtein}
                    onChangeText={setNewMealProtein}
                    keyboardType="numeric"
                  />
                  <Text style={styles.statUnitText}>g</Text>
                </View>

                <View style={styles.statInputBox}>
                  <Text style={styles.statInputTopLabel}>Carbos</Text>
                  <TextInput
                    style={styles.statInnerInput}
                    value={newMealCarbs}
                    onChangeText={setNewMealCarbs}
                    keyboardType="numeric"
                  />
                  <Text style={styles.statUnitText}>g</Text>
                </View>

                <View style={styles.statInputBox}>
                  <Text style={styles.statInputTopLabel}>Grasas</Text>
                  <TextInput
                    style={styles.statInnerInput}
                    value={newMealFat}
                    onChangeText={setNewMealFat}
                    keyboardType="numeric"
                  />
                  <Text style={styles.statUnitText}>g</Text>
                </View>
              </View>

              <Text style={styles.darkInputLabel}>Ingredientes (uno por renglón)</Text>
              <TextInput
                style={[styles.modalInput, { height: 70, textAlignVertical: 'top' }]}
                value={newMealIngredients}
                onChangeText={setNewMealIngredients}
                placeholder="4 claras de huevo&#10;50g de pechuga de pavo&#10;1 puñado de espinacas"
                placeholderTextColor="#64748B"
                multiline
              />

              <Text style={styles.darkInputLabel}>Pasos de preparación (uno por renglón)</Text>
              <TextInput
                style={[styles.modalInput, { height: 70, textAlignVertical: 'top' }]}
                value={newMealSteps}
                onChangeText={setNewMealSteps}
                placeholder="Batir las claras.&#10;Cocinar en sartén antiadherente por 3 minutos."
                placeholderTextColor="#64748B"
                multiline
              />

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#1C2430', flex: 1 }]}
                  onPress={() => setShowAddMealModal(false)}>
                  <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#A3E635', flex: 1 }]}
                  onPress={handleSaveCustomMeal}>
                  <Text style={{ color: '#0A0E14', fontWeight: '800' }}>Guardar Comida</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 7. MODAL ALERTAS GENÉRICAS */}
      <Modal visible={alertModal.visible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentBox}>
            <MaterialCommunityIcons name={alertModal.icon} size={44} color={alertModal.iconColor} />
            <Text style={styles.modalTitleText}>{alertModal.title}</Text>
            <Text style={styles.modalBodyText}>{alertModal.message}</Text>

            <View style={styles.modalButtonsRow}>
              {alertModal.showCancel && (
                <TouchableOpacity
                  style={[styles.modalBtnBase, { backgroundColor: '#1C2430', flex: 1 }]}
                  onPress={() => setAlertModal((prev) => ({ ...prev, visible: false }))}>
                  <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cancelar</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalBtnBase, { backgroundColor: '#A3E635', flex: 1 }]}
                onPress={() => {
                  const action = alertModal.onConfirm;
                  setAlertModal((prev) => ({ ...prev, visible: false }));
                  if (action && typeof action === 'function') action();
                }}>
                <Text style={{ color: '#0A0E14', fontWeight: '800' }}>{alertModal.confirmText}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* BARRA INFERIOR DE NAVEGACIÓN */}
      <View style={styles.bottomTabBar}>
        <TouchableOpacity style={styles.tabBarItem} onPress={() => setActiveNav('Inicio')}>
          <Ionicons
            name={activeNav === 'Inicio' ? 'home' : 'home-outline'}
            size={22}
            color={activeNav === 'Inicio' ? '#A3E635' : '#64748B'}
          />
          <Text style={[styles.tabBarLabel, activeNav === 'Inicio' && styles.tabBarLabelActive]}>
            Inicio
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabBarItem} onPress={() => setActiveNav('Rutinas')}>
          <MaterialCommunityIcons
            name={activeNav === 'Rutinas' ? 'dumbbell' : 'dumbbell'}
            size={22}
            color={activeNav === 'Rutinas' ? '#A3E635' : '#64748B'}
          />
          <Text style={[styles.tabBarLabel, activeNav === 'Rutinas' && styles.tabBarLabelActive]}>
            Rutinas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabBarItem} onPress={() => setActiveNav('Dieta')}>
          <Ionicons
            name={activeNav === 'Dieta' ? 'restaurant' : 'restaurant-outline'}
            size={22}
            color={activeNav === 'Dieta' ? '#A3E635' : '#64748B'}
          />
          <Text style={[styles.tabBarLabel, activeNav === 'Dieta' && styles.tabBarLabelActive]}>
            Dieta
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabBarItem} onPress={() => setActiveNav('Perfil')}>
          <Ionicons
            name={activeNav === 'Perfil' ? 'person' : 'person-outline'}
            size={22}
            color={activeNav === 'Perfil' ? '#A3E635' : '#64748B'}
          />
          <Text style={[styles.tabBarLabel, activeNav === 'Perfil' && styles.tabBarLabelActive]}>
            Perfil
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ============================================================================
// BLOQUE 7: HOJA DE ESTILOS COHESIVA (Paleta Exclusiva: #0A0E14, #141A23, #A3E635)
// ============================================================================
const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#0A0E14',
  },
  contentArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 54,
  },
  responsiveContentWrapper: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },

  // Encabezados
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  eyebrowText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#A3E635',
    letterSpacing: 1.2,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  headerTitleLarge: {
    fontSize: 27,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#141A23',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1C2430',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#A3E635',
  },

  // Tarjetas principales oscuras
  darkCard: {
    backgroundColor: '#141A23',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1C2430',
    marginBottom: 16,
  },
  cardTwoColumns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardCategoryText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#A3E635',
    letterSpacing: 1.1,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  cardMainHeading: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 14,
  },
  capacityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 10,
  },
  pillGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#A3E635',
    marginRight: 6,
  },
  pillGreenText: {
    fontSize: 11,
    fontWeight: '700',
  },
  liveCountText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  mutedDot: {
    fontWeight: 'bold',
  },

  // HERO WORKOUT CARD
  heroWorkoutCard: {
    height: 185,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1C2430',
    backgroundColor: '#141A23',
  },
  heroWorkoutBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#0A0E14',
  },
  heroWorkoutOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 14, 20, 0.85)',
  },
  heroWorkoutContent: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroCategoryPill: {
    backgroundColor: 'rgba(163, 230, 53, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(163, 230, 53, 0.35)',
  },
  heroCategoryPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A3E635',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  heroTimeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  heroWorkoutTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  heroWorkoutMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A3E635',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  heroWorkoutBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#A3E635',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  heroActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0A0E14',
  },

  // Selector de Objetivos
  goalButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  goalButtonCard: {
    flex: 1,
    backgroundColor: '#0A0E14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1C2430',
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  goalButtonCardActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  goalButtonTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 6,
    textAlign: 'center',
  },
  goalButtonTitleActive: {
    color: '#0A0E14',
  },
  goalButtonDesc: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
    textAlign: 'center',
  },

  // Anillo de ocupación
  circleProgressRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 5,
    borderColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A0E14',
  },
  circlePercentNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  circlePercentLabel: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: -2,
  },

  // Botón QR Neón
  neonQrButton: {
    backgroundColor: '#A3E635',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  neonQrContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  neonQrText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0A0E14',
  },

  // 2 Tarjetas (Calentar & Agua)
  twoCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  squareCard: {
    flex: 1,
    backgroundColor: '#141A23',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1C2430',
    marginRight: 8,
  },
  squareCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  subtleIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(163, 230, 53, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circlePlusBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
  },
  squareCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  squareCardSub: {
    fontSize: 12,
    color: '#94A3B8',
  },

  // Motivación Sigue Sumando
  darkCardMotivation: {
    backgroundColor: '#141A23',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1C2430',
    marginBottom: 20,
  },
  motivationHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginVertical: 4,
    lineHeight: 22,
  },
  motivationSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  lightningCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(163, 230, 53, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: '#1C2430',
    borderRadius: 3,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#A3E635',
    borderRadius: 3,
  },

  // RUTINAS: Tabs Cápsula
  capsuleTabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#141A23',
    borderRadius: 25,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  capsuleTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 20,
  },
  capsuleTabActive: {
    backgroundColor: '#A3E635',
  },
  capsuleTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  capsuleTabTextActive: {
    color: '#0A0E14',
    fontWeight: '800',
  },
  weekBadge: {
    backgroundColor: '#141A23',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  weekBadgeText: {
    fontSize: 11,
    color: '#A3E635',
    fontWeight: '700',
  },
  sessionHeroCard: {
    height: 170,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#1C2430',
    backgroundColor: '#141A23',
  },
  sessionHeroBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#0A0E14',
  },
  sessionHeroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 14, 20, 0.85)',
  },
  sessionHeroContent: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  sessionHeroTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  sessionHeroMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A3E635',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  listSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitleDark: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sectionCountText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  exerciseCardItem: {
    backgroundColor: '#141A23',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseImageThumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#1C2430',
  },
  exerciseInfoContainer: {
    flex: 1,
    marginLeft: 14,
  },
  exerciseCategoryCode: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  exerciseMainName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 2,
  },
  exerciseSeriesReps: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  exerciseActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  exerciseStartBtn: {
    backgroundColor: '#A3E635',
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseStartBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0A0E14',
  },
  exerciseRestTime: {
    fontSize: 11,
    color: '#64748B',
  },
  finishWorkoutNeonBtn: {
    backgroundColor: '#A3E635',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  finishWorkoutNeonBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0A0E14',
  },
  finishWorkoutCompletedBtn: {
    backgroundColor: '#141A23',
    borderWidth: 1.5,
    borderColor: '#A3E635',
  },
  finishWorkoutCompletedBtnText: {
    color: '#A3E635',
  },
  neonSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#A3E635',
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 16,
    backgroundColor: 'rgba(163, 230, 53, 0.08)',
  },
  neonSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#A3E635',
  },
  weeklyPlanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E14',
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  weeklyDayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(163, 230, 53, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weeklyDayTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  weeklyDaySub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },

  // NUTRICIÓN
  pillGreenMini: {
    backgroundColor: 'rgba(163, 230, 53, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pillGreenMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A3E635',
  },
  caloriesNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 10,
  },
  caloriesGiantNumber: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  caloriesTotalGoalText: {
    fontSize: 14,
    color: '#94A3B8',
    marginLeft: 6,
  },
  caloriesRemainingGoalText: {
    fontSize: 11,
    color: '#A3E635',
    marginTop: 10,
    fontWeight: '600',
  },
  macroBarsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1C2430',
  },
  macroCol: {
    flex: 1,
  },
  macroColorDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  macroBarIndicator: {
    width: 14,
    height: 4,
    borderRadius: 2,
    marginRight: 6,
  },
  macroLabelText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  macroCurrentValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  macroGoalValue: {
    fontSize: 11,
    color: '#64748B',
  },
  mealCardItem: {
    backgroundColor: '#141A23',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  mealCardItemDone: {
    borderColor: 'rgba(163, 230, 53, 0.4)',
  },
  mealThumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#1C2430',
  },
  mealTextWrapper: {
    flex: 1,
    marginLeft: 14,
  },
  mealTitleBold: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  customMealBadge: {
    backgroundColor: 'rgba(163, 230, 53, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  customMealBadgeText: {
    color: '#A3E635',
    fontSize: 10,
    fontWeight: '800',
  },
  mealDescription: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  mealCaloriesMeta: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },
  checkCircleBtn: {
    padding: 4,
  },

  // PERFIL & GÉNERO
  profileAvatarHero: {
    alignItems: 'center',
    marginVertical: 16,
  },
  avatarGlowCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    borderColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 8,
  },
  avatarImgReal: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1C2430',
  },
  avatarDefaultPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#141A23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pencilEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#A3E635',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0A0E14',
  },
  profileHeroName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileHeroSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  changePhotoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(163, 230, 53, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 8,
  },
  changePhotoPillText: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '700',
  },
  genderSelectorContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  genderButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A0E14',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  genderButtonActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  genderButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    marginLeft: 6,
  },
  genderButtonTextActive: {
    color: '#0A0E14',
  },

  // COMPOSICIÓN FÍSICA (MÚSCULO VS GRASA)
  updateCompBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#A3E635',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  updateCompBtnText: {
    color: '#0A0E14',
    fontSize: 12,
    fontWeight: '800',
  },
  compositionBarsRow: {
    marginTop: 6,
    gap: 12,
  },
  compBarCol: {
    backgroundColor: '#0A0E14',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  compBarLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  compBarValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#A3E635',
  },
  compBarTrack: {
    height: 6,
    backgroundColor: '#1C2430',
    borderRadius: 3,
    marginVertical: 6,
    overflow: 'hidden',
  },
  compBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  compBarSub: {
    fontSize: 10,
    color: '#64748B',
  },

  // MEMBRESÍA
  membershipOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  tierButtonCard: {
    flex: 1,
    backgroundColor: '#0A0E14',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 3,
  },
  tierButtonCardActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  tierButtonTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  tierButtonTitleActive: {
    color: '#0A0E14',
  },
  tierButtonDesc: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  profileStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  profileStatBox: {
    flex: 1,
    backgroundColor: '#141A23',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1C2430',
    marginHorizontal: 4,
  },
  profileStatNumber: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  profileStatSubLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  personalDataContainer: {
    backgroundColor: '#141A23',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1C2430',
    marginBottom: 16,
  },
  personalDataTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  personalDataSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 16,
    marginTop: 2,
  },
  darkInputLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 6,
  },
  darkInputRowWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E14',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#263040',
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 16,
  },
  darkTextInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  threeInputsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 6,
  },
  statInputBox: {
    flex: 1,
    backgroundColor: '#0A0E14',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#263040',
    padding: 10,
    alignItems: 'center',
  },
  statInputTopLabel: {
    fontSize: 10,
    color: '#94A3B8',
    marginBottom: 4,
  },
  statInputValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  statInnerInput: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    minWidth: 28,
    textAlign: 'center',
  },
  statUnitText: {
    color: '#94A3B8',
    fontSize: 11,
    marginLeft: 3,
  },
  neonSaveButton: {
    backgroundColor: '#A3E635',
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonSaveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0A0E14',
  },
  securityLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  securityLegendText: {
    fontSize: 11,
    color: '#64748B',
  },
  darkLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  darkLogoutBtnText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '700',
  },

  // QR Modal
  qrUserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 18,
  },
  qrAvatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#A3E635',
    backgroundColor: '#1C2430',
  },
  qrAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0A0E14',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#A3E635',
  },
  qrCodeContainerBox: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrRealImage: {
    width: 220,
    height: 220,
    backgroundColor: '#FFFFFF',
  },
  validAccessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(163, 230, 53, 0.12)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(163, 230, 53, 0.25)',
  },

  // Modales generales
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E14',
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
    width: '100%',
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  notifTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  notifSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  warmupStepItem: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 6,
  },
  recipeModalImage: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    backgroundColor: '#1C2430',
  },
  recipeModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  recipeSubheader: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  ingredientText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  stepInstructionText: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 18,
  },
  timerCardBox: {
    backgroundColor: '#0A0E14',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  timerTitleLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  timerCountdownNumber: {
    color: '#A3E635',
    fontSize: 44,
    fontWeight: '900',
    marginVertical: 4,
  },
  timerControlsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  timerControlBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginHorizontal: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContentBox: {
    backgroundColor: '#141A23',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxWidth: 500,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  modalTitleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  modalBodyText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    marginVertical: 10,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 14,
  },
  modalBtnBase: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInput: {
    backgroundColor: '#0A0E14',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#263040',
    color: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 10,
  },
  pickImageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(163, 230, 53, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(163, 230, 53, 0.3)',
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  previewAttachedImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: '#1C2430',
  },

  // Modal selector de Avatar
  avatarActionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E14',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1C2430',
    marginBottom: 10,
  },
  avatarActionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(163, 230, 53, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarActionTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  avatarActionSub: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },

  // BARRA INFERIOR
  bottomTabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#0A0E14',
    borderTopWidth: 1,
    borderTopColor: '#1C2430',
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingBottom: 22,
    paddingTop: 10,
  },
  tabBarItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    minWidth: 64,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 4,
  },
  tabBarLabelActive: {
    color: '#A3E635',
    fontWeight: '800',
  },
});