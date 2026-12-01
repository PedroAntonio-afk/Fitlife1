import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { THEME } from '@/constants/theme';

interface QrAccessModalProps {
  visible: boolean;
  onClose: () => void;
  userName: string;
}

export const QrAccessModal: React.FC<QrAccessModalProps> = ({ visible, onClose, userName }) => {
  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.mainContainer, { paddingHorizontal: 24, paddingTop: 60 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={onClose} style={styles.headerIconBtn}>
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitleLarge}>Mi Acceso</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={[styles.darkCard, { alignItems: 'center', marginTop: 24 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 20 }}>
            <View style={styles.avatarDefaultPlaceholder}>
              <Ionicons name="person" size={26} color="#94A3B8" />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>{userName || 'Alex'}</Text>
              <Text style={{ color: '#7E8B9F', fontSize: 12 }}>Socio activo</Text>
            </View>
            <View style={styles.pillGreenMini}>
              <Text style={styles.pillGreenMiniText}>Membresía activa</Text>
            </View>
          </View>

          <View style={styles.qrCodeDarkWrapper}>
            <MaterialCommunityIcons name="qrcode" size={200} color="#0B111E" />
          </View>

          <Text style={{ color: '#7E8B9F', fontSize: 12, textAlign: 'center', marginVertical: 16 }}>
            Presenta este código en el lector de acceso del gimnasio.
          </Text>

          <View style={styles.validAccessPill}>
            <MaterialCommunityIcons name="shield-check" size={16} color="#2EF07E" style={{ marginRight: 6 }} />
            <Text style={{ color: '#2EF07E', fontSize: 12, fontWeight: '600' }}>
              Acceso válido • Hoy, 10:00 a 22:00
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitleLarge: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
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
    width: '100%',
  },
  avatarDefaultPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0D1424',
    alignItems: 'center',
    justifyContent: 'center',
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
    color: '#2EF07E',
  },
  qrCodeDarkWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 20,
    marginVertical: 12,
  },
  validAccessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(46, 240, 126, 0.1)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(46, 240, 126, 0.2)',
  },
});
