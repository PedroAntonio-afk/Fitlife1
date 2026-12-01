import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import {
  getCurrentUser,
  updateCurrentUserProgress,
  getCustomExercises,
  addCustomExercise,
} from '@/services/storage';
import { UserAccount, CustomExercise } from '@/types/auth';
import { CreateExerciseModal } from '@/components/modals/CreateExerciseModal';
import { CustomAlertModal, AlertModalState } from '@/components/common/CustomAlertModal';
import { THEME } from '@/constants/theme';

const INITIAL_TODAY_EXERCISES = [
  {
    id: 'ex-1',
    code: '01 / PECHO · FUERZA',
    title: 'Press de banca',
    details: '4 series × 12 rep.',
    rest: '60 s descanso',
    image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=260&auto=format&fit=crop',
    completed: false,
  },
  {
    id: 'ex-2',
    code: '02 / ESPALDA · CONTROL',
    title: 'Remo con mancuerna',
    details: '3 series × 12 rep.',
    rest: '60 s descanso',
    image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=260&auto=format&fit=crop',
    completed: false,
  },
  {
    id: 'ex-3',
    code: '03 / HOMBROS · POTENCIA',
    title: 'Press de hombros',
    details: '3 series × 10 rep.',
    rest: '60 s descanso',
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=260&auto=format&fit=crop',
    completed: false,
  },
];

const DEFAULT_LIBRARY_EXERCISES: CustomExercise[] = [
  {
    id: 'lib-1',
    title: 'Sentadillas con barra libre',
    details: '4 series · 10 reps · 400 kcal est.',
    focus: 'Piernas y Glúteos',
    image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=260&auto=format&fit=crop',
  },
  {
    id: 'lib-2',
    title: 'Dominadas con peso corporal',
    details: '4 series · 8 reps · 280 kcal est.',
    focus: 'Espalda y Dorsales',
    image: 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?q=80&w=260&auto=format&fit=crop',
  },
];

export default function RoutinesScreen() {
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Hoy' | 'Semana' | 'Biblioteca'>('Hoy');
  const [todayExercises, setTodayExercises] = useState(INITIAL_TODAY_EXERCISES);
  const [libraryExercises, setLibraryExercises] = useState<CustomExercise[]>(DEFAULT_LIBRARY_EXERCISES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [alertModal, setAlertModal] = useState<AlertModalState>({
    visible: false,
    title: '',
    message: '',
  });

  const loadData = async () => {
    try {
      const user = await getCurrentUser();
      if (!user) {
        router.replace('/auth');
        return;
      }
      setAccount(user);

      const custom = await getCustomExercises();
      if (custom && custom.length > 0) {
        setLibraryExercises([...custom, ...DEFAULT_LIBRARY_EXERCISES]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const showAlert = (
    title: string,
    message: string,
    icon: any = 'information',
    iconColor: string = THEME.colors.primary
  ) => {
    setAlertModal({
      visible: true,
      title,
      message,
      icon,
      iconColor,
    });
  };

  const handleToggleExercise = (id: string) => {
    setTodayExercises((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, completed: !ex.completed } : ex))
    );
  };

  const handleFinishRoutine = async () => {
    if (!account) return;
    const newDays = (account.progress.daysCompleted ?? 3) + 1;
    const newMins = (account.progress.minutesTrained ?? 45) + 45;
    const newKcal = (account.progress.kcalBurned ?? 1655) + 420;

    const updatedAccount = {
      ...account,
      progress: {
        ...account.progress,
        daysCompleted: newDays,
        minutesTrained: newMins,
        kcalBurned: newKcal,
      },
    };
    setAccount(updatedAccount);
    await updateCurrentUserProgress(account.id, {
      daysCompleted: newDays,
      minutesTrained: newMins,
      kcalBurned: newKcal,
    });

    showAlert(
      '¡Entrenamiento Completado!',
      `Has sumado una sesión más a tu semana.\n+45 min de entrenamiento\n+420 kcal quemadas.`,
      'trophy-award',
      THEME.colors.primary
    );
  };

  const handleAddCustomExercise = async (title: string, focus: string, minutes: string) => {
    const mins = parseFloat(minutes) || 30;
    const weightNum = parseFloat(account?.profile.weight || '75') || 75;
    const burn = Math.round(mins * (weightNum * 0.1));

    const newEx: CustomExercise = {
      id: `lib-${Date.now()}`,
      title,
      details: `${mins} min · ${burn} kcal est.`,
      focus,
      image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=260&auto=format&fit=crop',
    };

    await addCustomExercise(newEx);
    setLibraryExercises((prev) => [newEx, ...prev]);
    showAlert('Ejercicio Creado', `Se agregó "${newEx.title}" a tu biblioteca.`, 'check-circle', THEME.colors.primary);
  };

  if (loading || !account) {
    return (
      <View style={[styles.mainContainer, styles.center]}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
      </View>
    );
  }

  const totalWeeks = account.profile.targetWeeks || '4';
  const maxGoalDays = parseInt(account.profile.targetDays) || 4;

  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Eyebrow + Título + Badge Semana */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>CONSTANCIA QUE TRANSFORMA</Text>
            <Text style={styles.headerTitleLarge}>Tus rutinas</Text>
          </View>
          <View style={styles.weekBadge}>
            <Text style={styles.weekBadgeText}>Semana 0{totalWeeks}</Text>
          </View>
        </View>

        {/* Selector de Tabs Cápsula (Hoy, Semana, Biblioteca) */}
        <View style={styles.capsuleTabsContainer}>
          {(['Hoy', 'Semana', 'Biblioteca'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.capsuleTab, activeTab === tab && styles.capsuleTabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.capsuleTabText, activeTab === tab && styles.capsuleTabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'Hoy' && (
          <>
            {/* Banner Resumen de Sesión */}
            <View style={styles.sessionBannerCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardCategoryText}>FUERZA · TREN SUPERIOR</Text>
                <Text style={styles.sessionBannerTitle}>Un poco más fuerte.</Text>
                <Text style={styles.sessionBannerSub}>45 min / {todayExercises.length} ejercicios</Text>
              </View>
              <View style={styles.clockIconBox}>
                <Ionicons name="time-outline" size={24} color="#2EF07E" />
              </View>
            </View>

            {/* Encabezado Lista de Ejercicios */}
            <View style={styles.listSectionHeader}>
              <Text style={styles.sectionTitleDark}>Tu sesión de hoy</Text>
              <Text style={styles.sectionCountText}>
                {todayExercises.filter((e) => e.completed).length} de {todayExercises.length}
              </Text>
            </View>

            {/* Tarjetas de Ejercicios de la Sesión */}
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
                        exercise.completed && styles.exerciseStartBtnDone,
                      ]}
                      onPress={() => handleToggleExercise(exercise.id)}
                    >
                      <Ionicons
                        name={exercise.completed ? 'checkmark-circle' : 'play'}
                        size={14}
                        color={exercise.completed ? '#2EF07E' : '#0B111E'}
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={[
                          styles.exerciseStartBtnText,
                          exercise.completed && { color: '#2EF07E' },
                        ]}
                      >
                        {exercise.completed ? 'Hecho' : 'Empezar'}
                      </Text>
                    </TouchableOpacity>
                    <Text style={styles.exerciseRestTime}>{exercise.rest}</Text>
                  </View>
                </View>
              </View>
            ))}

            {/* Botón Finalizar Sesión */}
            <TouchableOpacity style={styles.finishWorkoutNeonBtn} onPress={handleFinishRoutine}>
              <MaterialCommunityIcons name="check-all" size={22} color="#0B111E" style={{ marginRight: 8 }} />
              <Text style={styles.finishWorkoutNeonBtnText}>Completar Entrenamiento de Hoy</Text>
            </TouchableOpacity>
          </>
        )}

        {activeTab === 'Semana' && (
          <View style={styles.darkCard}>
            <Text style={styles.cardMainHeading}>Plan Semanal</Text>
            <Text style={styles.cardSubtitle}>Meta: {maxGoalDays} días por semana</Text>
            <View style={{ marginTop: 16 }}>
              {['Lunes: Pecho y Tríceps', 'Miércoles: Espalda y Bíceps', 'Viernes: Piernas y Core'].map((ses, idx) => (
                <View key={idx} style={styles.weekPlanRow}>
                  <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600' }}>Sesión {idx + 1}</Text>
                  <Text style={{ color: '#2EF07E', fontSize: 13 }}>{ses}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {activeTab === 'Biblioteca' && (
          <View>
            <TouchableOpacity style={styles.neonSecondaryBtn} onPress={() => setShowAddModal(true)}>
              <Feather name="plus-circle" size={18} color="#2EF07E" style={{ marginRight: 8 }} />
              <Text style={styles.neonSecondaryBtnText}>Crear ejercicio personalizado</Text>
            </TouchableOpacity>

            {libraryExercises.map((item) => (
              <View key={item.id} style={styles.exerciseCardItem}>
                <Image source={{ uri: item.image }} style={styles.exerciseImageThumb} />
                <View style={styles.exerciseInfoContainer}>
                  <Text style={styles.exerciseCategoryCode}>{item.focus.toUpperCase()}</Text>
                  <Text style={styles.exerciseMainName}>{item.title}</Text>
                  <Text style={styles.exerciseSeriesReps}>{item.details}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modales */}
      <CreateExerciseModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleAddCustomExercise}
      />

      <CustomAlertModal
        modal={alertModal}
        onClose={() => setAlertModal((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 54,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  eyebrowText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  headerTitleLarge: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  weekBadge: {
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  weekBadgeText: {
    fontSize: 11,
    color: THEME.colors.primary,
    fontWeight: '700',
  },
  capsuleTabsContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surface,
    borderRadius: 25,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  capsuleTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 20,
  },
  capsuleTabActive: {
    backgroundColor: THEME.colors.primary,
  },
  capsuleTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textMuted,
  },
  capsuleTabTextActive: {
    color: THEME.colors.primaryDark,
    fontWeight: '800',
  },
  sessionBannerCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    letterSpacing: 1,
    marginBottom: 6,
  },
  sessionBannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  sessionBannerSub: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 4,
  },
  clockIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: THEME.colors.textMuted,
  },
  exerciseCardItem: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseImageThumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#1A2333',
  },
  exerciseInfoContainer: {
    flex: 1,
    marginLeft: 14,
  },
  exerciseCategoryCode: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.textMuted,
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
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  exerciseActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  exerciseStartBtn: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseStartBtnDone: {
    backgroundColor: '#132A20',
    borderWidth: 1,
    borderColor: THEME.colors.primary,
  },
  exerciseStartBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  exerciseRestTime: {
    fontSize: 11,
    color: '#64748B',
  },
  finishWorkoutNeonBtn: {
    backgroundColor: THEME.colors.primary,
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
    color: THEME.colors.primaryDark,
  },
  neonSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 16,
    backgroundColor: 'rgba(46, 240, 126, 0.05)',
  },
  neonSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  darkCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 16,
  },
  cardMainHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginBottom: 14,
  },
  weekPlanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A2333',
  },
});
