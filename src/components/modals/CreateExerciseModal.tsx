import React, { useState } from 'react';
import { View, Text, Modal, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { THEME } from '@/constants/theme';

interface CreateExerciseModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, focus: string, minutes: string) => void;
}

export const CreateExerciseModal: React.FC<CreateExerciseModalProps> = ({
  visible,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [focus, setFocus] = useState('Fuerza');
  const [minutes, setMinutes] = useState('30');

  const handleSave = () => {
    if (!title.trim()) return;
    onSave(title.trim(), focus.trim(), minutes.trim());
    setTitle('');
    setFocus('Fuerza');
    setMinutes('30');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContentBox}>
          <Text style={styles.modalTitleText}>Crear Ejercicio</Text>
          <Text style={styles.modalBodyText}>Añade un ejercicio personalizado a tu plan de entrenamiento.</Text>

          <TextInput
            style={styles.modalInput}
            placeholder="Nombre del ejercicio"
            placeholderTextColor="#64748B"
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={styles.modalInput}
            placeholder="Grupo muscular (ej. Hombros)"
            placeholderTextColor="#64748B"
            value={focus}
            onChangeText={setFocus}
          />
          <TextInput
            style={styles.modalInput}
            placeholder="Minutos estimados (ej. 30)"
            placeholderTextColor="#64748B"
            keyboardType="numeric"
            value={minutes}
            onChangeText={setMinutes}
          />

          <View style={{ flexDirection: 'row', width: '100%', marginTop: 8 }}>
            <TouchableOpacity
              style={[styles.modalBtnBase, { backgroundColor: '#1A2333', marginRight: 8 }]}
              onPress={onClose}
            >
              <Text style={{ color: '#94A3B8', fontWeight: '600' }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalBtnBase, { backgroundColor: '#2EF07E' }]}
              onPress={handleSave}
            >
              <Text style={{ color: '#0B111E', fontWeight: '700' }}>Guardar</Text>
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
  modalBtnBase: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInput: {
    width: '100%',
    backgroundColor: '#0D1424',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    color: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
});
