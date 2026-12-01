import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { getCurrentUser } from '@/services/storage';
import { UserAccount } from '@/types/auth';

export default function QrAccessScreen() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);

  async function loadUser() {
    const user = await getCurrentUser();
    if (user) setCurrentUser(user);
  }

  useEffect(() => {
    // La pantalla obtiene la sesión actual de forma asíncrona.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();
  }, []);

  const userName = currentUser?.profile.name || 'Socio FitLife';
  const membershipTier = currentUser?.profile.membershipTier || 'Básico';
  const avatarUri = currentUser?.profile.avatarUri;

  // Texto directo y legible al escanear desde la cámara de otro dispositivo.
  const qrDataPayload = `¡Bienvenido a FitLife! Tu acceso de socio está activo. Nombre: ${userName}. Plan: ${membershipTier}.`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrDataPayload)}&color=0B111E&bgcolor=FFFFFF`;

  return (
    <View style={styles.container}>
      {/* Header interno */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mi Credencial QR</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tarjeta del Código QR con Foto Integrada */}
      <View style={styles.qrCard}>
        <View style={styles.userInfoRow}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={26} color="#94A3B8" />
            </View>
          )}
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={styles.userName}>{userName}</Text>
            <Text style={styles.userRole}>Plan {membershipTier} Activo</Text>
          </View>
          <View style={styles.membershipBadge}>
            <MaterialCommunityIcons name="shield-check" size={14} color="#2EF07E" />
            <Text style={styles.badgeText}>{membershipTier}</Text>
          </View>
        </View>

        {/* Imagen del Código QR Real Codificado */}
        <View style={styles.qrContainerBox}>
          <Image source={{ uri: qrCodeUrl }} style={styles.qrImage} />
        </View>

        <Text style={styles.instructionsText}>
          Al escanearlo con otro teléfono se mostrará este mensaje de bienvenida de FitLife.
        </Text>

        <View style={styles.validBox}>
          <MaterialCommunityIcons name="clock-outline" size={16} color="#2EF07E" />
          <Text style={styles.validText}>Acceso válido • Hoy, 10:00 a 22:00</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B111E', padding: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#121A2C',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1D273C',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  qrCard: {
    backgroundColor: '#121A2C',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#1D273C',
  },
  userInfoRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 20 },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0D1424',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#2EF07E',
  },
  avatarImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#2EF07E',
  },
  userName: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  userRole: { color: '#7E8B9F', fontSize: 12, marginTop: 2 },
  membershipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(46, 240, 126, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(46, 240, 126, 0.3)',
  },
  badgeText: { color: '#2EF07E', fontSize: 11, fontWeight: '700', marginLeft: 4 },
  qrContainerBox: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    marginVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImage: {
    width: 210,
    height: 210,
  },
  instructionsText: { color: '#7E8B9F', fontSize: 12, textAlign: 'center', marginVertical: 14, lineHeight: 17 },
  validBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1424',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1D273C',
  },
  validText: { color: '#2EF07E', fontSize: 12, marginLeft: 6, fontWeight: '600' },
});
