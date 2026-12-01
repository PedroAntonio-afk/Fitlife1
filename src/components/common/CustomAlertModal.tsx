import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { THEME } from '@/constants/theme';

export interface AlertModalState {
  visible: boolean;
  title: string;
  message: string;
  icon?: any;
  iconColor?: string;
  onConfirm?: (() => void) | null;
  confirmText?: string;
  showCancel?: boolean;
}

interface CustomAlertModalProps {
  modal: AlertModalState;
  onClose: () => void;
}

export const CustomAlertModal: React.FC<CustomAlertModalProps> = ({ modal, onClose }) => {
  return (
    <Modal visible={modal.visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContentBox}>
          <MaterialCommunityIcons
            name={modal.icon || 'information'}
            size={44}
            color={modal.iconColor || THEME.colors.primary}
          />
          <Text style={styles.modalTitleText}>{modal.title}</Text>
          <Text style={styles.modalBodyText}>{modal.message}</Text>

          <View style={styles.actionsRow}>
            {modal.showCancel && (
              <TouchableOpacity
                style={[styles.modalBtnBase, styles.cancelBtn]}
                onPress={onClose}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.modalBtnBase,
                { backgroundColor: modal.iconColor || THEME.colors.primary },
              ]}
              onPress={() => {
                const action = modal.onConfirm;
                onClose();
                if (action && typeof action === 'function') action();
              }}
            >
              <Text style={styles.confirmBtnText}>{modal.confirmText || 'Aceptar'}</Text>
            </TouchableOpacity>
          </View>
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
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },
  modalBtnBase: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: '#1A2333',
    marginRight: 8,
  },
  cancelBtnText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  confirmBtnText: {
    color: THEME.colors.primaryDark,
    fontWeight: '700',
  },
});
