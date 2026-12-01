import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { getCurrentUser, updateCurrentUserProgress } from '@/services/storage';
import { UserAccount } from '@/types/auth';
import { QrAccessModal } from '@/components/modals/QrAccessModal';
import { WarmupModal } from '@/components/modals/WarmupModal';
import { CustomAlertModal, AlertModalState } from '@/components/common/CustomAlertModal';
import { THEME } from '@/constants/theme';

export default function HomeScreen() {
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [showQr, setShowQr] = useState(false);
  const [showWarmupModal, setShowWarmupModal] = useState(false);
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

  const handleDrinkWater = async () => {
    if (!account) return;
    const currentGlasses = account.progress?.waterGlasses ?? 6;
    const newGlasses = currentGlasses + 1;

    const updatedAccount = {
      ...account,
      progress: {
        ...account.progress,
        waterGlasses: newGlasses,
      },
    };
    setAccount(updatedAccount);
    await updateCurrentUserProgress(account.id, { waterGlasses: newGlasses });

    const liters = (newGlasses * 0.25).toFixed(1);
    showAlert('Hidratación Registrada', `Has consumido ${liters} L de agua acumulados hoy.`, 'water', THEME.colors.primary);
  };

  if (loading || !account) {
    return (
      <View style={[styles.mainContainer, styles.center]}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
      </View>
    );
  }

  const userName = account.profile.name || 'Alex';
  const progressDays = account.progress.daysCompleted ?? 3;
  const maxGoalDays = parseInt(account.profile.targetDays) || 4;
  const waterGlasses = account.progress.waterGlasses ?? 6;
  const progressPercent = Math.min(100, Math.round((progressDays / maxGoalDays) * 100));

  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Eyebrow + Título + Icono Campana */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>LUNES, 9 DE NOVIEMBRE</Text>
            <Text style={styles.headerTitleLarge}>Vamos, {userName.split(' ')[0]}</Text>
          </View>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() =>
              showAlert(
                'Notificaciones',
                'Tienes una sesión programada hoy a las 18:00.\n¡Recuerda mantenerte hidratado!',
                'bell-outline',
                THEME.colors.primary
              )
            }
          >
            <Ionicons name="notifications-outline" size={20} color="#94A3B8" />
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>

        {/* Tarjeta: Espacio para ti / Aforo */}
        <View style={styles.darkCard}>
          <View style={styles.cardTwoColumns}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.cardCategoryText}>TU GIMNASIO, AHORA</Text>
              <Text style={styles.cardMainHeading}>Espacio para ti</Text>
              <Text style={styles.cardSubtitle}>Entrena a tu ritmo.</Text>

              <View style={styles.capacityPill}>
                <View style={styles.pillGreenDot} />
                <Text style={styles.pillGreenText}>Aforo moderado</Text>
              </View>

              <Text style={styles.liveCountText}>
                48 de 80 personas <Text style={styles.mutedDot}>·</Text> En vivo
              </Text>
            </View>

            {/* Anillo de Ocupación circular */}
            <View style={styles.circleProgressWrapper}>
              <View style={styles.circleProgressRing}>
                <Text style={styles.circlePercentNumber}>60%</Text>
                <Text style={styles.circlePercentLabel}>ocupación</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Botón Destacado Verde Neón: Mostrar QR */}
        <TouchableOpacity style={styles.neonQrButton} onPress={() => setShowQr(true)}>
          <View style={styles.neonQrContent}>
            <MaterialCommunityIcons name="qrcode-scan" size={22} color="#0B111E" style={{ marginRight: 10 }} />
            <Text style={styles.neonQrText}>Mostrar QR</Text>
          </View>
          <Feather name="chevron-right" size={22} color="#0B111E" />
        </TouchableOpacity>

        {/* Fila de 2 Tarjetas Cuadradas: Calentar & Agua */}
        <View style={styles.twoCardsRow}>
          {/* Calentar */}
          <TouchableOpacity style={styles.squareCard} onPress={() => setShowWarmupModal(true)}>
            <View style={styles.squareCardHeader}>
              <View style={styles.subtleIconBox}>
                <MaterialCommunityIcons name="lightning-bolt-outline" size={20} color="#2EF07E" />
              </View>
              <Feather name="plus" size={18} color="#64748B" />
            </View>
            <Text style={styles.squareCardTitle}>Calentar</Text>
            <Text style={styles.squareCardSub}>5 min · Actívate</Text>
          </TouchableOpacity>

          {/* Agua */}
          <TouchableOpacity style={styles.squareCard} onPress={handleDrinkWater}>
            <View style={styles.squareCardHeader}>
              <View style={styles.subtleIconBox}>
                <Ionicons name="water-outline" size={20} color="#2EF07E" />
              </View>
              <View style={styles.circlePlusBtn}>
                <Feather name="plus" size={16} color="#0B111E" />
              </View>
            </View>
            <Text style={styles.squareCardTitle}>Agua</Text>
            <Text style={styles.squareCardSub}>{(waterGlasses * 0.25).toFixed(1)} / 2,5 L</Text>
          </TouchableOpacity>
        </View>

        {/* Tarjeta Sigue Sumando / Tu mejor versión */}
        <View style={styles.darkCardMotivation}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.cardCategoryText}>SIGUE SUMANDO</Text>
              <Text style={styles.motivationHeading}>Tu mejor versión,{'\n'}un día a la vez.</Text>
              <Text style={styles.motivationSub}>
                Llevas {progressDays} de {maxGoalDays} sesiones esta semana
              </Text>
            </View>
            <View style={styles.lightningCircle}>
              <MaterialCommunityIcons name="lightning-bolt" size={24} color="#2EF07E" />
            </View>
          </View>

          {/* Barra de progreso verde neón dividida */}
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modales */}
      <QrAccessModal
        visible={showQr}
        onClose={() => setShowQr(false)}
        userName={userName}
      />

      <WarmupModal
        visible={showWarmupModal}
        onClose={() => setShowWarmupModal(false)}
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
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.colors.primary,
  },
  darkCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 16,
  },
  cardTwoColumns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    letterSpacing: 1,
    marginBottom: 6,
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
  capacityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primaryMuted,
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
    backgroundColor: THEME.colors.primary,
    marginRight: 6,
  },
  pillGreenText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
  liveCountText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
  },
  mutedDot: {
    color: THEME.colors.primary,
    fontWeight: 'bold',
  },
  circleProgressWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleProgressRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 5,
    borderColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D1424',
  },
  circlePercentNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  circlePercentLabel: {
    fontSize: 9,
    color: THEME.colors.textMuted,
    marginTop: -2,
  },
  neonQrButton: {
    backgroundColor: THEME.colors.primary,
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
    color: THEME.colors.primaryDark,
  },
  twoCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  squareCard: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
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
    backgroundColor: THEME.colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circlePlusBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.colors.primary,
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
    color: THEME.colors.textMuted,
  },
  darkCardMotivation: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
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
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  lightningCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(46, 240, 126, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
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
});
