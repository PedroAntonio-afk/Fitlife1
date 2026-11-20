import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import {
  getCurrentUser,
  updateCurrentUserProfile,
  logoutAccount,
} from '@/services/storage';
import { UserAccount } from '@/types/auth';
import { CustomAlertModal, AlertModalState } from '@/components/common/CustomAlertModal';
import { THEME } from '@/constants/theme';

export default function ProfileScreen() {
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);

  // Campos de formulario
  const [name, setName] = useState('Alex');
  const [age, setAge] = useState('28');
  const [weight, setWeight] = useState('75');
  const [height, setHeight] = useState('178');
  const [profileImage, setProfileImage] = useState<string | null>(null);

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
      setName(user.profile.name || 'Alex');
      setAge(user.profile.age || '28');
      setWeight(user.profile.weight || '75');
      setHeight(user.profile.height || '178');
      setProfileImage(user.profile.avatarUri || null);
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
    iconColor: string = THEME.colors.primary,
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

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      setProfileImage(uri);
      if (account) {
        await updateCurrentUserProfile(account.id, { avatarUri: uri });
      }
    }
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      showAlert('Nombre requerido', 'Por favor ingresa tu nombre.', 'alert-circle', THEME.colors.error);
      return;
    }
    if (account) {
      await updateCurrentUserProfile(account.id, {
        name: name.trim(),
        age,
        weight,
        height,
      });
      setAccount({
        ...account,
        profile: {
          ...account.profile,
          name: name.trim(),
          age,
          weight,
          height,
        },
      });
    }
    showAlert('Cambios Guardados', 'Tus datos personales han sido actualizados con éxito.', 'check-circle', THEME.colors.primary);
  };

  const handleLogout = () => {
    showAlert(
      'Cerrar Sesión',
      '¿Deseas salir de tu cuenta en este dispositivo?',
      'logout',
      THEME.colors.error,
      async () => {
        await logoutAccount();
        router.replace('/auth');
      },
      'Cerrar Sesión',
      true
    );
  };

  if (loading || !account) {
    return (
      <View style={[styles.mainContainer, styles.center]}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
      </View>
    );
  }

  const totalWeeks = account.profile.targetWeeks || '4';
  const memberSince = account.profile.memberSince || 'septiembre de 2026';

  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Eyebrow + Título + Icono Opciones */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrowText}>TU PROGRESO EMPIEZA CONTIGO</Text>
            <Text style={styles.headerTitleLarge}>Mi perfil</Text>
          </View>
          <TouchableOpacity style={styles.headerIconBtn} onPress={handleLogout}>
            <Feather name="more-horizontal" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* Avatar Central con Anillo Verde y Lápiz */}
        <View style={styles.profileAvatarHero}>
          <TouchableOpacity onPress={pickImage} style={styles.avatarGlowCircle}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.avatarImgReal} />
            ) : (
              <View style={styles.avatarDefaultPlaceholder}>
                <Ionicons name="person" size={48} color="#94A3B8" />
              </View>
            )}
            <View style={styles.pencilEditBadge}>
              <MaterialCommunityIcons name="pencil" size={14} color="#0B111E" />
            </View>
          </TouchableOpacity>
          <Text style={styles.profileHeroName}>{name}</Text>
          <Text style={styles.profileHeroSub}>Miembro desde {memberSince}</Text>
        </View>

        {/* Fila de 3 Métricas: PRO, Sesiones, Semanas */}
        <View style={styles.profileStatsRow}>
          <View style={styles.profileStatBox}>
            <Text style={[styles.profileStatNumber, { color: '#2EF07E' }]}>PRO</Text>
            <Text style={styles.profileStatSubLabel}>Plan activo</Text>
          </View>
          <View style={styles.profileStatBox}>
            <Text style={styles.profileStatNumber}>12</Text>
            <Text style={styles.profileStatSubLabel}>Sesiones</Text>
          </View>
          <View style={styles.profileStatBox}>
            <Text style={styles.profileStatNumber}>0{totalWeeks}</Text>
            <Text style={styles.profileStatSubLabel}>Semanas</Text>
          </View>
        </View>

        {/* Sección: Datos personales */}
        <View style={styles.personalDataContainer}>
          <Text style={styles.personalDataTitle}>Datos personales</Text>
          <Text style={styles.personalDataSub}>Un plan que se adapta a ti.</Text>

          <Text style={styles.darkInputLabel}>Nombre</Text>
          <View style={styles.darkInputRowWrapper}>
            <TextInput
              style={styles.darkTextInput}
              value={name}
              onChangeText={setName}
              placeholderTextColor="#64748B"
            />
            <MaterialCommunityIcons name="pencil-outline" size={18} color="#64748B" />
          </View>

          {/* Fila de 3 Cajitas Oscuras: Edad, Peso, Altura */}
          <View style={styles.threeInputsRow}>
            <View style={styles.statInputBox}>
              <Text style={styles.statInputTopLabel}>Edad</Text>
              <View style={styles.statInputValueRow}>
                <TextInput
                  style={styles.statInnerInput}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                />
                <Text style={styles.statUnitText}>años</Text>
              </View>
            </View>

            <View style={styles.statInputBox}>
              <Text style={styles.statInputTopLabel}>Peso</Text>
              <View style={styles.statInputValueRow}>
                <TextInput
                  style={styles.statInnerInput}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="numeric"
                />
                <Text style={styles.statUnitText}>kg</Text>
              </View>
            </View>

            <View style={styles.statInputBox}>
              <Text style={styles.statInputTopLabel}>Altura</Text>
              <View style={styles.statInputValueRow}>
                <TextInput
                  style={styles.statInnerInput}
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="numeric"
                />
                <Text style={styles.statUnitText}>cm</Text>
              </View>
            </View>
          </View>

          {/* Botón Verde Neón Ancho: Guardar cambios */}
          <TouchableOpacity style={styles.neonSaveButton} onPress={handleSaveProfile}>
            <Ionicons name="checkmark" size={20} color="#0B111E" style={{ marginRight: 6 }} />
            <Text style={styles.neonSaveButtonText}>Guardar cambios</Text>
          </TouchableOpacity>

          {/* Leyenda de Seguridad */}
          <View style={styles.securityLegendRow}>
            <Ionicons name="lock-closed-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
            <Text style={styles.securityLegendText}>Tus datos, siempre protegidos.</Text>
          </View>
        </View>

        {/* Botón de Cerrar Sesión */}
        <TouchableOpacity style={styles.darkLogoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" style={{ marginRight: 8 }} />
          <Text style={styles.darkLogoutBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal Alertas */}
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
  profileAvatarHero: {
    alignItems: 'center',
    marginVertical: 16,
  },
  avatarGlowCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    borderColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 12,
  },
  avatarImgReal: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  avatarDefaultPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: THEME.colors.surface,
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
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: THEME.colors.primaryDark,
  },
  profileHeroName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileHeroSub: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  profileStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  profileStatBox: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginHorizontal: 4,
  },
  profileStatNumber: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  profileStatSubLabel: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 4,
  },
  personalDataContainer: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 16,
  },
  personalDataTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  personalDataSub: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginBottom: 16,
    marginTop: 2,
  },
  darkInputLabel: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginBottom: 6,
  },
  darkInputRowWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1424',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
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
    marginBottom: 20,
  },
  statInputBox: {
    flex: 1,
    backgroundColor: '#0D1424',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    padding: 10,
    marginHorizontal: 3,
  },
  statInputTopLabel: {
    fontSize: 10,
    color: THEME.colors.textMuted,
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
  },
  statUnitText: {
    color: THEME.colors.textMuted,
    fontSize: 11,
    marginLeft: 3,
  },
  neonSaveButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonSaveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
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
    backgroundColor: THEME.colors.errorMuted,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  darkLogoutBtnText: {
    color: THEME.colors.error,
    fontSize: 14,
    fontWeight: '700',
  },
});
