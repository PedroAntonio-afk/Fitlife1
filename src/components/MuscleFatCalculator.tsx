import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { BodyComposition, Gender } from '@/types/auth';
import { calculateBMI, calculateBodyFatPercentage } from '@/utils/healthCalculations';

interface MuscleFatCalculatorProps {
  initialWeight: string;
  initialHeight: string;
  initialAge: string;
  initialGender: Gender;
  currentComposition?: BodyComposition | null;
  onSaveComposition: (updatedComp: BodyComposition) => void;
  onClose: () => void;
}

export const MuscleFatCalculator: React.FC<MuscleFatCalculatorProps> = ({
  initialWeight,
  initialHeight,
  initialAge,
  initialGender,
  currentComposition,
  onSaveComposition,
  onClose,
}) => {
  const [weightInput, setWeightInput] = useState(initialWeight || '75');
  const [heightInput, setHeightInput] = useState(initialHeight || '178');
  const [ageInput, setAgeInput] = useState(initialAge || '28');
  const [genderInput, setGenderInput] = useState<Gender>(initialGender || 'Hombre');
  const [focusInput, setFocusInput] = useState<'Músculo' | 'Grasa' | 'Recomposición'>(
    currentComposition?.focus || 'Músculo'
  );

  // Cálculos reactivos en tiempo real
  const calculations = useMemo(() => {
    const w = parseFloat(weightInput) || 75;
    const h = parseFloat(heightInput) || 178;
    const a = parseInt(ageInput, 10) || 28;

    const bmiResult = calculateBMI(w, h);
    const fatResult = calculateBodyFatPercentage(w, h, a, genderInput);

    // Estimación de masa muscular magra en kg
    const fatKg = (w * fatResult.fatPercentage) / 100;
    const muscleEstimateKg = Number(Math.max(15, w - fatKg - w * 0.15).toFixed(1));

    return {
      bmiResult,
      fatResult,
      muscleEstimateKg,
    };
  }, [weightInput, heightInput, ageInput, genderInput]);

  const handleConfirmSave = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const newComposition: BodyComposition = {
      muscleKg: calculations.muscleEstimateKg,
      fatPercentage: calculations.fatResult.fatPercentage,
      focus: focusInput,
      lastLoggedDate: todayStr,
    };
    onSaveComposition(newComposition);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Cabecera */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.badgeLabel}>EVALUACIÓN FÍSICA OMS</Text>
            <Text style={styles.title}>Calculadora Músculo vs. Grasa</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={24} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        <Text style={styles.subtitle}>
          Calcula tu Índice de Masa Corporal (IMC) y porcentaje de grasa corporal real según fórmulas antropométricas para adultos.
        </Text>

        {/* Formulario de Parámetros */}
        <View style={styles.formCard}>
          {/* Selector de Género */}
          <Text style={styles.inputTitle}>Género Biológico</Text>
          <View style={styles.genderRow}>
            {(['Hombre', 'Mujer', 'Otro'] as Gender[]).map((g) => {
              const active = genderInput === g;
              return (
                <TouchableOpacity
                  key={g}
                  style={[styles.genderBtn, active && styles.genderBtnActive]}
                  onPress={() => setGenderInput(g)}>
                  <Text style={[styles.genderBtnText, active && styles.genderBtnTextActive]}>{g}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Peso, Altura y Edad */}
          <View style={styles.metricsRow}>
            <View style={styles.metricInputBox}>
              <Text style={styles.inputTitle}>Peso (kg)</Text>
              <TextInput
                style={styles.textInput}
                value={weightInput}
                onChangeText={setWeightInput}
                keyboardType="numeric"
                maxLength={4}
                placeholder="30-350"
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.metricInputBox}>
              <Text style={styles.inputTitle}>Estatura (cm)</Text>
              <TextInput
                style={styles.textInput}
                value={heightInput}
                onChangeText={setHeightInput}
                keyboardType="numeric"
                maxLength={3}
                placeholder="100-250"
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.metricInputBox}>
              <Text style={styles.inputTitle}>Edad</Text>
              <TextInput
                style={styles.textInput}
                value={ageInput}
                onChangeText={setAgeInput}
                keyboardType="numeric"
                maxLength={2}
                placeholder="14-99"
                placeholderTextColor="#64748B"
              />
            </View>
          </View>

          {/* Enfoque Prioritario */}
          <Text style={[styles.inputTitle, { marginTop: 12 }]}>Enfoque de Composición</Text>
          <View style={styles.genderRow}>
            {(['Músculo', 'Grasa', 'Recomposición'] as const).map((f) => {
              const active = focusInput === f;
              return (
                <TouchableOpacity
                  key={f}
                  style={[styles.genderBtn, active && styles.genderBtnActive]}
                  onPress={() => setFocusInput(f)}>
                  <Text style={[styles.genderBtnText, active && styles.genderBtnTextActive]}>{f}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Tarjetas de Resultados */}
        <View style={styles.resultsGrid}>
          {/* Tarjeta IMC */}
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultTitle}>ÍNDICE IMC</Text>
              <View style={[styles.categoryBadge, { backgroundColor: calculations.bmiResult.color + '25' }]}>
                <Text style={[styles.categoryBadgeText, { color: calculations.bmiResult.color }]}>
                  {calculations.bmiResult.category}
                </Text>
              </View>
            </View>
            <Text style={styles.resultValue}>{calculations.bmiResult.bmi}</Text>
            <Text style={styles.resultFormula}>Fórmula: kg / m²</Text>
            <Text style={styles.resultDesc}>{calculations.bmiResult.description}</Text>
          </View>

          {/* Tarjeta % Grasa Corporal */}
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultTitle}>% GRASA CORPORAL</Text>
              <View style={[styles.categoryBadge, { backgroundColor: calculations.fatResult.color + '25' }]}>
                <Text style={[styles.categoryBadgeText, { color: calculations.fatResult.color }]}>
                  {calculations.fatResult.category}
                </Text>
              </View>
            </View>
            <Text style={[styles.resultValue, { color: calculations.fatResult.color }]}>
              {calculations.fatResult.fatPercentage}%
            </Text>
            <Text style={styles.resultFormula}>Fórmula Deurenberg Adultos</Text>
            <Text style={styles.resultDesc}>
              Masa muscular estimada: <Text style={{ color: '#A3E635', fontWeight: '800' }}>{calculations.muscleEstimateKg} kg</Text>
            </Text>
          </View>
        </View>

        {/* Explicación Pedagógica del Módulo */}
        <View style={styles.educationCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <MaterialCommunityIcons name="lightbulb-on" size={20} color="#A3E635" />
            <Text style={styles.educationHeader}>¿Por qué son diferentes el IMC y el % de Grasa?</Text>
          </View>
          <Text style={styles.educationText}>
            • <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>El IMC</Text> es un indicador rápido que relaciona tu peso total con tu estatura, pero no diferencia si el peso proviene de masa muscular densa o de tejido graso.
          </Text>
          <Text style={[styles.educationText, { marginTop: 6 }]}>
            • <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>El % de Grasa</Text> pondera tu edad y sexo biológico para estimar el tejido adiposo real, siendo la métrica clave para atletas y practicantes de fitness.
          </Text>
        </View>

        {/* BOTONES DE CONFIRMAR / CANCELAR VISIBLES Y DE ALTO CONTRASTE */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.confirmButton} onPress={handleConfirmSave} activeOpacity={0.8}>
            <Ionicons name="checkmark-done" size={20} color="#0A0E14" style={{ marginRight: 6 }} />
            <Text style={styles.confirmButtonText}>Confirmar y Guardar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E14',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badgeLabel: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: '#141A23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1C2430',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
    marginBottom: 16,
  },
  formCard: {
    backgroundColor: '#141A23',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 16,
    marginBottom: 16,
  },
  inputTitle: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderBtn: {
    flex: 1,
    backgroundColor: '#1A2332',
    borderWidth: 1,
    borderColor: '#1C2430',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  genderBtnActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  genderBtnText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  genderBtnTextActive: {
    color: '#0A0E14',
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  metricInputBox: {
    flex: 1,
  },
  textInput: {
    backgroundColor: '#263040',
    borderWidth: 1,
    borderColor: '#1C2430',
    borderRadius: 10,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: 'center',
  },
  resultsGrid: {
    gap: 12,
    marginBottom: 16,
  },
  resultCard: {
    backgroundColor: '#141A23',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#1C2430',
    padding: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  resultValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    marginTop: 4,
  },
  resultFormula: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  resultDesc: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  educationCard: {
    backgroundColor: '#1A2332',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 14,
    marginBottom: 20,
  },
  educationHeader: {
    color: '#A3E635',
    fontSize: 13,
    fontWeight: '800',
  },
  educationText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#263040',
    borderRadius: 12,
    paddingVertical: 14,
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
    paddingVertical: 14,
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
