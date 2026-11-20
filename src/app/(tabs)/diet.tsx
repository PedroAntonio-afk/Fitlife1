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
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { getCurrentUser, updateCurrentUserProgress } from '@/services/storage';
import { UserAccount, CompletedMeals } from '@/types/auth';
import { CustomAlertModal, AlertModalState } from '@/components/common/CustomAlertModal';
import { THEME } from '@/constants/theme';

export default function DietScreen() {
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedMeals, setCompletedMeals] = useState<CompletedMeals>({
    desayuno: true,
    almuerzo: true,
    cena: true,
  });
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
      if (user.progress?.completedMeals) {
        setCompletedMeals(user.progress.completedMeals);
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

  const toggleMeal = async (meal: keyof CompletedMeals) => {
    if (!account) return;
    const updatedMeals: CompletedMeals = {
      ...completedMeals,
      [meal]: !completedMeals[meal],
    };
    setCompletedMeals(updatedMeals);

    const updatedAccount = {
      ...account,
      progress: {
        ...account.progress,
        completedMeals: updatedMeals,
      },
    };
    setAccount(updatedAccount);
    await updateCurrentUserProgress(account.id, { completedMeals: updatedMeals });
  };

  if (loading || !account) {
    return (
      <View style={[styles.mainContainer, styles.center]}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
      </View>
    );
  }

  const weightNum = parseFloat(account.profile.weight) || 75;
  const progressKcal = account.progress.kcalBurned ?? 1655;
  const targetKcal = 2200;
  const remainingKcal = Math.max(0, targetKcal - progressKcal);
  const kcalPercent = Math.min(100, Math.round((progressKcal / targetKcal) * 100));

  const proteinGrams = Math.round(weightNum * 1.86);
  const carbsGrams = Math.round(weightNum * 3.0);
  const fatGrams = Math.round(weightNum * 0.8);

  const completedCount = Object.values(completedMeals).filter(Boolean).length;

  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Eyebrow + Título + Icono Calendario */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>NUTRE TU MEJOR VERSIÓN</Text>
            <Text style={styles.headerTitleLarge}>Tu alimentación</Text>
          </View>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() =>
              showAlert(
                'Balance Nutricional',
                'Calorías y macronutrientes adaptados automáticamente a tu peso y entrenamientos.',
                'food-apple-outline',
                THEME.colors.primary
              )
            }
          >
            <Ionicons name="calendar-outline" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* Tarjeta de Calorías y Macronutrientes */}
        <View style={styles.darkCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.cardCategoryText}>CALORÍAS DE HOY</Text>
            <View style={styles.pillGreenMini}>
              <Text style={styles.pillGreenMiniText}>{kcalPercent}%</Text>
            </View>
          </View>

          {/* Número Gigante Kcal */}
          <View style={styles.caloriesNumberRow}>
            <Text style={styles.caloriesGiantNumber}>{progressKcal.toLocaleString()}</Text>
            <Text style={styles.caloriesTotalGoalText}>/ {targetKcal.toLocaleString()} kcal</Text>
          </View>

          {/* Barra de progreso de calorías verde neón */}
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${kcalPercent}%` }]} />
          </View>

          <Text style={styles.caloriesRemainingGoalText}>{remainingKcal} kcal para tu objetivo</Text>

          {/* 3 Barras de Macronutrientes: Proteínas, Carbos, Grasas */}
          <View style={styles.macroBarsContainer}>
            {/* Proteínas (Azul) */}
            <View style={styles.macroCol}>
              <View style={styles.macroColorDotRow}>
                <View style={[styles.macroBarIndicator, { backgroundColor: '#38BDF8' }]} />
                <Text style={styles.macroLabelText}>Proteínas</Text>
              </View>
              <Text style={styles.macroCurrentValue}>110 g</Text>
              <Text style={styles.macroGoalValue}>/ {proteinGrams} g</Text>
            </View>

            {/* Carbos (Verde) */}
            <View style={styles.macroCol}>
              <View style={styles.macroColorDotRow}>
                <View style={[styles.macroBarIndicator, { backgroundColor: '#2EF07E' }]} />
                <Text style={styles.macroLabelText}>Carbos</Text>
              </View>
              <Text style={styles.macroCurrentValue}>180 g</Text>
              <Text style={styles.macroGoalValue}>/ {carbsGrams} g</Text>
            </View>

            {/* Grasas (Naranja/Amarillo) */}
            <View style={styles.macroCol}>
              <View style={styles.macroColorDotRow}>
                <View style={[styles.macroBarIndicator, { backgroundColor: '#F59E0B' }]} />
                <Text style={styles.macroLabelText}>Grasas</Text>
              </View>
              <Text style={styles.macroCurrentValue}>55 g</Text>
              <Text style={styles.macroGoalValue}>/ {fatGrams} g</Text>
            </View>
          </View>
        </View>

        {/* Lista: En tu menú */}
        <View style={styles.listSectionHeader}>
          <Text style={styles.sectionTitleDark}>En tu menú</Text>
          <Text style={styles.sectionCountText}>{completedCount} completadas</Text>
        </View>

        {/* Comida 1: Desayuno */}
        <View style={styles.mealCardItem}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?q=80&w=260&auto=format&fit=crop' }}
            style={styles.mealThumb}
          />
          <View style={styles.mealTextWrapper}>
            <Text style={styles.mealTitleBold}>Desayuno</Text>
            <Text style={styles.mealDescription}>Yogur, avena y frutos rojos</Text>
            <Text style={styles.mealCaloriesMeta}>480 kcal · 08:30</Text>
          </View>
          <TouchableOpacity onPress={() => toggleMeal('desayuno')} style={styles.checkCircleBtn}>
            <Ionicons
              name={completedMeals.desayuno ? 'checkmark-circle' : 'ellipse-outline'}
              size={26}
              color={completedMeals.desayuno ? '#2EF07E' : '#334155'}
            />
          </TouchableOpacity>
        </View>

        {/* Comida 2: Almuerzo */}
        <View style={styles.mealCardItem}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=260&auto=format&fit=crop' }}
            style={styles.mealThumb}
          />
          <View style={styles.mealTextWrapper}>
            <Text style={styles.mealTitleBold}>Almuerzo</Text>
            <Text style={styles.mealDescription}>Pollo con quinoa y verduras</Text>
            <Text style={styles.mealCaloriesMeta}>690 kcal · 14:00</Text>
          </View>
          <TouchableOpacity onPress={() => toggleMeal('almuerzo')} style={styles.checkCircleBtn}>
            <Ionicons
              name={completedMeals.almuerzo ? 'checkmark-circle' : 'ellipse-outline'}
              size={26}
              color={completedMeals.almuerzo ? '#2EF07E' : '#334155'}
            />
          </TouchableOpacity>
        </View>

        {/* Comida 3: Cena */}
        <View style={styles.mealCardItem}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=260&auto=format&fit=crop' }}
            style={styles.mealThumb}
          />
          <View style={styles.mealTextWrapper}>
            <Text style={styles.mealTitleBold}>Cena</Text>
            <Text style={styles.mealDescription}>Salmón con ensalada verde</Text>
            <Text style={styles.mealCaloriesMeta}>485 kcal · 20:30</Text>
          </View>
          <TouchableOpacity onPress={() => toggleMeal('cena')} style={styles.checkCircleBtn}>
            <Ionicons
              name={completedMeals.cena ? 'checkmark-circle' : 'ellipse-outline'}
              size={26}
              color={completedMeals.cena ? '#2EF07E' : '#334155'}
            />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal */}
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
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  darkCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 16,
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    letterSpacing: 1,
    marginBottom: 6,
  },
  pillGreenMini: {
    backgroundColor: 'rgba(46, 240, 126, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pillGreenMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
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
    color: THEME.colors.textMuted,
    marginLeft: 6,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: '#1C273C',
    borderRadius: 3,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
    borderRadius: 3,
  },
  caloriesRemainingGoalText: {
    fontSize: 11,
    color: THEME.colors.primary,
    marginTop: 10,
    fontWeight: '600',
  },
  macroBarsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1A2333',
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
    color: THEME.colors.textMuted,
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
  mealCardItem: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  mealThumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#1A2333',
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
  mealDescription: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  mealCaloriesMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
  checkCircleBtn: {
    padding: 4,
  },
});
