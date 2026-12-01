import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { OMS_WARMUP_STEPS, WarmupStepDetail } from '@/data/omsRecommendations';

interface WarmupInteractiveModalProps {
  visible: boolean;
  onClose: () => void;
  onCompleteWarmup: () => void;
}

export const WarmupInteractiveModal: React.FC<WarmupInteractiveModalProps> = ({
  visible,
  onClose,
  onCompleteWarmup,
}) => {
  const [steps, setSteps] = useState<WarmupStepDetail[]>(OMS_WARMUP_STEPS);
  const [expandedStepId, setExpandedStepId] = useState<string | null>(steps[0].id);

  const toggleStepDone = (id: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));
  };

  const handleToggleExpand = (id: string) => {
    setExpandedStepId((prev) => (prev === id ? null : id));
  };

  const handleMarkAllDone = () => {
    setSteps((prev) => prev.map((s) => ({ ...s, done: true })));
    onCompleteWarmup();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.badgeLabel}>PREVENCIÓN Y RENDIMIENTO OMS</Text>
              <Text style={styles.title}>🔥 Calentamiento Guiado (5 min)</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <Text style={styles.instructionBanner}>
            Toca cualquier ejercicio para ver la técnica paso a paso e instrucciones para realizarlo sin riesgo de lesión:
          </Text>

          <ScrollView style={styles.stepsScroll} showsVerticalScrollIndicator={false}>
            {steps.map((step, idx) => {
              const isExpanded = expandedStepId === step.id;

              return (
                <View
                  key={step.id}
                  style={[
                    styles.stepContainer,
                    step.done && styles.stepContainerDone,
                    isExpanded && styles.stepContainerExpanded,
                  ]}>
                  {/* Fila del Título y Check */}
                  <TouchableOpacity
                    style={styles.stepHeaderRow}
                    activeOpacity={0.8}
                    onPress={() => handleToggleExpand(step.id)}>
                    <TouchableOpacity
                      style={styles.checkboxBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        toggleStepDone(step.id);
                      }}>
                      <Ionicons
                        name={step.done ? 'checkmark-circle' : 'ellipse-outline'}
                        size={26}
                        color={step.done ? '#A3E635' : '#64748B'}
                      />
                    </TouchableOpacity>

                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={[styles.stepNumber, step.done && { color: '#A3E635' }]}>
                        PASO 0{idx + 1} · {step.duration}
                      </Text>
                      <Text style={[styles.stepTitle, step.done && styles.stepTitleDone]}>
                        {step.title}
                      </Text>
                    </View>

                    <Feather
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color="#94A3B8"
                    />
                  </TouchableOpacity>

                  {/* Detalle Desplegable con Imagen Real y Técnica */}
                  {isExpanded && (
                    <View style={styles.stepExpandedBody}>
                      <Image source={{ uri: step.image }} style={styles.stepDetailImage} />

                      <View style={styles.targetAreaBox}>
                        <Ionicons name="body-outline" size={16} color="#A3E635" />
                        <Text style={styles.targetAreaText}>Área: {step.targetArea}</Text>
                      </View>

                      <Text style={styles.sectionSubHeader}>Instrucciones de ejecución:</Text>
                      <Text style={styles.instructionsText}>{step.instructions}</Text>

                      <View style={styles.tipsBox}>
                        <Ionicons name="information-circle-outline" size={16} color="#38BDF8" />
                        <Text style={styles.tipsText}>Consejo: {step.tips}</Text>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.toggleStepDoneBtn,
                          step.done ? styles.toggleStepDoneBtnActive : styles.toggleStepDoneBtnInactive,
                        ]}
                        onPress={() => toggleStepDone(step.id)}>
                        <Ionicons
                          name={step.done ? 'checkmark-circle' : 'radio-button-off'}
                          size={18}
                          color={step.done ? '#0A0E14' : '#A3E635'}
                        />
                        <Text
                          style={[
                            styles.toggleStepDoneBtnText,
                            step.done && { color: '#0A0E14' },
                          ]}>
                          {step.done ? '✓ Paso Marcado como Listo' : 'Marcar este paso como realizado'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>

          {/* BOTONES DE CONFIRMAR / CANCELAR VISIBLES Y DE ALTO CONTRASTE */}
          <View style={styles.buttonsContainer}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.cancelButtonText}>Cerrar</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.confirmButton} onPress={handleMarkAllDone} activeOpacity={0.8}>
              <Ionicons name="checkmark-done-circle" size={20} color="#0A0E14" style={{ marginRight: 6 }} />
              <Text style={styles.confirmButtonText}>Confirmar Calentamiento</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 12, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#141A23',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#1C2430',
    padding: 20,
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badgeLabel: {
    color: '#A3E635',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  instructionBanner: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
    marginBottom: 12,
  },
  stepsScroll: {
    marginVertical: 4,
  },
  stepContainer: {
    backgroundColor: '#1A2332',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
    marginBottom: 10,
    overflow: 'hidden',
  },
  stepContainerDone: {
    borderColor: '#A3E635',
    backgroundColor: 'rgba(163, 230, 53, 0.05)',
  },
  stepContainerExpanded: {
    borderColor: '#38BDF8',
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  checkboxBtn: {
    padding: 2,
  },
  stepNumber: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  stepTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  stepTitleDone: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  stepExpandedBody: {
    padding: 12,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#1C2430',
  },
  stepDetailImage: {
    width: '100%',
    height: 140,
    borderRadius: 10,
    marginBottom: 10,
  },
  targetAreaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  targetAreaText: {
    color: '#A3E635',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionSubHeader: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 2,
  },
  instructionsText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  tipsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
    gap: 6,
  },
  tipsText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  toggleStepDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 10,
    gap: 6,
  },
  toggleStepDoneBtnActive: {
    backgroundColor: '#A3E635',
  },
  toggleStepDoneBtnInactive: {
    backgroundColor: '#263040',
    borderWidth: 1,
    borderColor: '#A3E635',
  },
  toggleStepDoneBtnText: {
    color: '#A3E635',
    fontSize: 13,
    fontWeight: '800',
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#263040',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  confirmButton: {
    flex: 1.5,
    backgroundColor: '#A3E635',
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    color: '#0A0E14',
    fontSize: 14,
    fontWeight: '800',
  },
});
