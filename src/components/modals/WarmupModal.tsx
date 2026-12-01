import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { THEME } from '@/constants/theme';

interface WarmupModalProps {
  visible: boolean;
  onClose: () => void;
}

export const WarmupModal: React.FC<WarmupModalProps> = ({ visible, onClose }) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContentBox}>
          <MaterialCommunityIcons name="lightning-bolt" size={44} color="#2EF07E" />
          <Text style={styles.modalTitleText}>Calentamiento Preventivo</Text>
          <Text style={styles.modalBodyText}>
            5 a 10 minutos de movilidad articular elevan la temperatura de tus músculos y reducen en un 80% el riesgo de contracturas.
          </Text>
          <TouchableOpacity
            style={[styles.modalBtnBase, { backgroundColor: '#2EF07E', width: '100%' }]}
            onPress={onClose}
          >
            <Text style={{ color: '#0B111E', fontWeight: '700' }}>¡Listo para entrenar!</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContentBox: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 24,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  modalTitleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalBodyText: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  modalBtnBase: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
