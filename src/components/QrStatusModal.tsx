import React from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { FitnessGoal, Gender, MembershipTier } from '@/types/auth';

interface QrStatusModalProps {
  visible: boolean;
  onClose: () => void;
  userName: string;
  avatarUri: string | null;
  membershipTier: MembershipTier;
  memberSince?: string;
  gender: Gender;
  fitnessGoal: FitnessGoal;
  userId?: string;
}

export const QrStatusModal: React.FC<QrStatusModalProps> = ({
  visible,
  onClose,
  userName,
  avatarUri,
  membershipTier,
  memberSince,
  gender,
  fitnessGoal,
  userId,
}) => {
  // Vigencia dinámica calculada para el fin de mes actual
  const getExpirationDate = () => {
    const now = new Date();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${lastDayOfMonth.getDate()}/${lastDayOfMonth.getMonth() + 1}/${lastDayOfMonth.getFullYear()}`;
  };
  // El QR lleva texto directo para que cualquier cámara muestre una bienvenida, sin enlaces.
  const welcomeMessage = `¡Bienvenido a FitLife! Tu acceso de socio está activo. Nombre: ${userName || 'Socio FitLife'}. Plan: ${membershipTier}.`;
  const qrImageUrl = `https://quickchart.io/qr?size=240&margin=2&text=${encodeURIComponent(welcomeMessage)}`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.cardContainer}>
          <ScrollView contentContainerStyle={styles.cardScrollContent} showsVerticalScrollIndicator={false}>
          {/* Cabecera del Pase */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.avatarBorder}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitials}>
                      {userName ? userName.substring(0, 2).toUpperCase() : 'FL'}
                    </Text>
                  </View>
                )}
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.socioName}>{userName || 'Socio FitLife'}</Text>
                <Text style={styles.socioId}>ID: {userId ? userId.substring(0, 10) : 'FIT-2026-09'}</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeIconBtn} onPress={onClose}>
              <Ionicons name="close" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Estatus Real del Usuario */}
          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>MEMBRESÍA</Text>
              <View style={styles.tierPill}>
                <MaterialCommunityIcons name="crown" size={14} color="#0A0E14" />
                <Text style={styles.tierPillText}>PLAN {membershipTier.toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>ESTADO</Text>
              <View style={styles.activePill}>
                <View style={styles.activeDot} />
                <Text style={styles.activePillText}>ACTIVO</Text>
              </View>
            </View>

            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>VIGENCIA</Text>
              <Text style={styles.statusValue}>{getExpirationDate()}</Text>
            </View>

            <View style={styles.statusItem}>
              <Text style={styles.statusLabel}>OBJETIVO</Text>
              <Text style={styles.statusValue} numberOfLines={1}>
                {fitnessGoal}
              </Text>
            </View>
          </View>

          {/* Código QR Dinámico de Acceso */}
          <View style={styles.qrDisplayBox}>
            <Image source={{ uri: qrImageUrl }} style={styles.qrImage} accessibilityLabel="Código QR de bienvenida FitLife" />
            <Text style={styles.qrCodeSub}>{welcomeMessage}</Text>
          </View>

          <Text style={styles.scanNotice}>
            Escanea el código con la cámara de otro dispositivo para ver el mensaje de bienvenida de FitLife.
          </Text>

          {/* BOTONES DE CONFIRMAR / CANCELAR VISIBLES DE ALTO CONTRASTE */}
          <View style={styles.buttonsRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.cancelBtnText}>Cerrar</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.confirmBtn} onPress={onClose} activeOpacity={0.8}>
              <Ionicons name="checkmark-circle" size={18} color="#0A0E14" style={{ marginRight: 6 }} />
              <Text style={styles.confirmBtnText}>Confirmar Estatus</Text>
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 12, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#141A23',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#1C2430',
    padding: 20,
    alignItems: 'center',
    maxHeight: '100%',
  },
  cardScrollContent: {
    alignItems: 'center',
    paddingBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1C2430',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBorder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#A3E635',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#263040',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    color: '#A3E635',
    fontWeight: '800',
    fontSize: 16,
  },
  socioName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  socioId: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 1,
    fontWeight: '600',
  },
  closeIconBtn: {
    padding: 6,
  },
  statusGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
    backgroundColor: '#1A2332',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  statusItem: {
    width: '47%',
  },
  statusLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#A3E635',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 3,
    alignSelf: 'flex-start',
    gap: 4,
  },
  tierPillText: {
    color: '#0A0E14',
    fontSize: 11,
    fontWeight: '800',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(163, 230, 53, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 3,
    alignSelf: 'flex-start',
    gap: 6,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#A3E635',
  },
  activePillText: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '800',
  },
  statusValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
  },
  qrDisplayBox: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 18,
    marginVertical: 18,
    alignItems: 'center',
  },
  qrImage: { width: 220, height: 220 },
  qrCodeSub: {
    color: '#0A0E14',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 14,
    textAlign: 'center',
    marginTop: 6,
  },
  scanNotice: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  buttonsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#263040',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  confirmBtn: {
    flex: 1.4,
    backgroundColor: '#A3E635',
    paddingVertical: 13,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    color: '#0A0E14',
    fontWeight: '800',
    fontSize: 14,
  },
});
