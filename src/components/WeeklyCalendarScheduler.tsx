import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  DataSourceKind,
  deleteGymScheduleInSupabase,
  fetchGymSchedules,
  getLocalDateISO,
  RoutineExercise,
  upsertGymScheduleInSupabase,
} from '@/services/supabaseData';

export interface CustomScheduledDay {
  dateStr: string; // 'YYYY-MM-DD'
  time: string; // ej: '07:30 AM'
  focus: string; // ej: 'Pecho y Tríceps'
  note?: string;
}

interface WeeklyCalendarSchedulerProps {
  routineExercises: RoutineExercise[];
  onConfirmExercise: (exerciseId: string) => void;
  userId?: string;
  exercisesStatus?: DataSourceKind;
  exercisesError?: string | null;
  onRetryExercises?: () => void;
  onAddCustomExercisePress?: () => void;
}

export const WeeklyCalendarScheduler: React.FC<WeeklyCalendarSchedulerProps> = ({
  routineExercises,
  onConfirmExercise,
  userId,
  exercisesStatus = 'supabase',
  exercisesError = null,
  onRetryExercises,
  onAddCustomExercisePress,
}) => {
  // Fecha seleccionada en el calendario
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [customSchedules, setCustomSchedules] = useState<Record<string, CustomScheduledDay>>({});
  const [scheduleStatus, setScheduleStatus] = useState<DataSourceKind>('empty');
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedExerciseDetail, setSelectedExerciseDetail] = useState<RoutineExercise | null>(null);

  // Formulario nuevo horario
  const [scheduleTime, setScheduleTime] = useState('08:00 AM');
  const [scheduleFocus, setScheduleFocus] = useState('Empuje / Pecho & Tríceps');
  const [scheduleNote, setScheduleNote] = useState('');

  // Generador de días de la semana actual
  const currentWeekDays = React.useMemo(() => {
    const now = new Date();
    const currentDayOfWeek = now.getDay(); // 0 es Domingo
    const startOfWeek = new Date(now);
    const distanceToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    startOfWeek.setDate(now.getDate() + distanceToMonday);

    const days = [];
    const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateKey = getLocalDateISO(d);

      days.push({
        dateObj: d,
        dateKey,
        dayName: dayNames[i],
        dayNumber: d.getDate(),
        isToday: d.toDateString() === now.toDateString(),
      });
    }
    return days;
  }, []);

  // Recupera los horarios guardados en Supabase (con respaldo de caché sin conexión).
  const loadSchedules = useCallback(async () => {
    if (!userId) {
      setCustomSchedules({});
      setScheduleStatus('empty');
      setScheduleError(null);
      return;
    }

    const res = await fetchGymSchedules(userId);
    setScheduleStatus(res.source);
    setScheduleError(res.errorMessage);
    const map: Record<string, CustomScheduledDay> = {};
    for (const item of res.data) {
      map[item.scheduleDate] = {
        dateStr: item.scheduleDate,
        time: item.time,
        focus: item.focus,
        note: item.note,
      };
    }
    setCustomSchedules(map);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSchedules();
  }, [loadSchedules]);

  const handleSaveSchedule = async () => {
    if (!userId) {
      Alert.alert('Sesión requerida', 'Inicia sesión para apartar un horario en Supabase.');
      return;
    }

    const dateKey = getLocalDateISO(selectedDate);
    setSavingSchedule(true);
    try {
      const saved = await upsertGymScheduleInSupabase(userId, {
        scheduleDate: dateKey,
        time: scheduleTime.trim() || '08:00 AM',
        focus: scheduleFocus.trim() || 'Entrenamiento FitLife',
        note: scheduleNote.trim() || undefined,
      });

      setCustomSchedules((prev) => ({
        ...prev,
        [dateKey]: {
          dateStr: saved.scheduleDate,
          time: saved.time,
          focus: saved.focus,
          note: saved.note,
        },
      }));
      setScheduleStatus('supabase');
      setScheduleError(null);
      setShowScheduleModal(false);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar el horario en Supabase.';
      Alert.alert('Error de sincronización', msg);
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleDeleteSchedule = async (dateKey: string) => {
    if (!userId) return;
    try {
      await deleteGymScheduleInSupabase(userId, dateKey);
      setCustomSchedules((prev) => {
        const next = { ...prev };
        delete next[dateKey];
        return next;
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'No se pudo cancelar el horario.';
      Alert.alert('Error al cancelar', msg);
    }
  };

  const selectedDateKey = getLocalDateISO(selectedDate);
  const activeScheduledSession = customSchedules[selectedDateKey];

  return (
    <View style={styles.container}>
      {/* Cabecera del Calendario */}
      <View style={styles.calendarHeaderRow}>
        <View>
          <Text style={styles.subHeader}>CALENDARIO DE SEMANA</Text>
          <Text style={styles.mainHeader}>Aparta y Consulta tus Días</Text>
        </View>

        <TouchableOpacity
          style={styles.addScheduleBtn}
          onPress={() => setShowScheduleModal(true)}>
          <Ionicons name="calendar-outline" size={16} color="#0A0E14" />
          <Text style={styles.addScheduleBtnText}>+ Apartar Horario</Text>
        </TouchableOpacity>
      </View>

      {/* Carrusel / Barra Horizontal de Días de la Semana */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.calendarStrip}>
        {currentWeekDays.map((item) => {
          const isSelected = item.dateKey === selectedDateKey;
          const hasBooking = !!customSchedules[item.dateKey];

          return (
            <TouchableOpacity
              key={item.dateKey}
              style={[
                styles.dayPill,
                isSelected && styles.dayPillSelected,
                item.isToday && !isSelected && styles.dayPillToday,
              ]}
              onPress={() => setSelectedDate(item.dateObj)}>
              <Text style={[styles.dayPillName, isSelected && styles.dayPillTextActive]}>
                {item.dayName}
              </Text>
              <Text style={[styles.dayPillNumber, isSelected && styles.dayPillTextActive]}>
                {item.dayNumber}
              </Text>
              {hasBooking && (
                <View
                  style={[
                    styles.bookingDot,
                    isSelected ? { backgroundColor: '#0A0E14' } : { backgroundColor: '#A3E635' },
                  ]}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Aviso de estado de horarios en Supabase */}
      {scheduleStatus === 'cache' && scheduleError ? (
        <View style={[styles.noScheduleCard, { borderColor: '#F59E0B', backgroundColor: 'rgba(245, 158, 11, 0.12)', marginBottom: 10 }]}>
          <Text style={[styles.noScheduleText, { color: '#FDE68A' }]}>{scheduleError}</Text>
        </View>
      ) : null}
      {scheduleStatus === 'error' && scheduleError ? (
        <View style={[styles.noScheduleCard, { borderColor: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.12)', marginBottom: 10 }]}>
          <Text style={[styles.noScheduleText, { color: '#FCA5A5' }]}>{scheduleError}</Text>
          <TouchableOpacity onPress={loadSchedules} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
            <Text style={{ color: '#A3E635', fontWeight: '700', fontSize: 12 }}>Reintentar agenda</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Tarjeta de Sesión Reservada para la Fecha Seleccionada */}
      {activeScheduledSession ? (
        <View style={styles.scheduledCard}>
          <View style={styles.scheduledHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="time" size={18} color="#A3E635" />
              <Text style={styles.scheduledTime}>{activeScheduledSession.time}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.scheduledBadge}>
                <Text style={styles.scheduledBadgeText}>HORARIO RESERVADO</Text>
              </View>
              <TouchableOpacity onPress={() => handleDeleteSchedule(selectedDateKey)}>
                <Ionicons name="trash-outline" size={17} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.scheduledFocus}>{activeScheduledSession.focus}</Text>
          {activeScheduledSession.note ? (
            <Text style={styles.scheduledNote}>{activeScheduledSession.note}</Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.noScheduleCard}>
          <Text style={styles.noScheduleText}>
            No tienes un horario apartado para este día. Toca &quot;+ Apartar Horario&quot; para planificar tu hora de llegada.
          </Text>
        </View>
      )}

      {/* Lista Limpia de Ejercicios del Día (Se despliega al tocar) */}
      <Text style={styles.exerciseSectionTitle}>
        Ejercicios Programados para la Sesión
      </Text>
      <Text style={styles.exerciseSectionSub}>
        Toca cualquier ejercicio para consultar su técnica completa, series, descanso y confirmar realización:
      </Text>

      <View style={styles.exercisesList}>
        {exercisesStatus === 'error' && routineExercises.length === 0 ? (
          <View style={[styles.noScheduleCard, { borderColor: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}>
            <Text style={[styles.noScheduleText, { color: '#FCA5A5' }]}>
              {exercisesError || 'No se pudo cargar tu rutina desde Supabase.'}
            </Text>
            {onRetryExercises ? (
              <TouchableOpacity onPress={onRetryExercises} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
                <Text style={{ color: '#A3E635', fontWeight: '800', fontSize: 12 }}>Reintentar conexión</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : routineExercises.length === 0 ? (
          <View style={styles.noScheduleCard}>
            <Text style={styles.noScheduleText}>
              No hay ejercicios registrados en Supabase para tu perfil y objetivo actuales.
            </Text>
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}>
              {onRetryExercises ? (
                <TouchableOpacity onPress={onRetryExercises}>
                  <Text style={{ color: '#A3E635', fontWeight: '800', fontSize: 12 }}>Recargar catálogo</Text>
                </TouchableOpacity>
              ) : null}
              {onAddCustomExercisePress ? (
                <TouchableOpacity onPress={onAddCustomExercisePress}>
                  <Text style={{ color: '#38BDF8', fontWeight: '800', fontSize: 12 }}>+ Crear ejercicio</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ) : null}
        {routineExercises.map((exercise, index) => {
          return (
            <TouchableOpacity
              key={exercise.id}
              style={[
                styles.cleanExerciseRow,
                exercise.completed && styles.cleanExerciseRowCompleted,
              ]}
              activeOpacity={0.85}
              onPress={() => setSelectedExerciseDetail(exercise)}>
              <View style={styles.cleanExerciseLeft}>
                <View style={[styles.cleanIndexBox, exercise.completed && styles.cleanIndexBoxCompleted]}>
                  <Text style={[styles.cleanIndexText, exercise.completed && { color: '#0A0E14' }]}>
                    0{index + 1}
                  </Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.cleanExerciseTitle} numberOfLines={1}>
                    {exercise.title}
                  </Text>
                  <Text style={styles.cleanExerciseMeta}>
                    {exercise.sets} series × {exercise.reps} · {exercise.targetMuscle}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.quickConfirmBtn,
                  exercise.completed && styles.quickConfirmBtnActive,
                ]}
                onPress={(e) => {
                  e.stopPropagation();
                  onConfirmExercise(exercise.id);
                }}>
                <Ionicons
                  name={exercise.completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
                  size={20}
                  color={exercise.completed ? '#0A0E14' : '#A3E635'}
                />
                <Text
                  style={[
                    styles.quickConfirmText,
                    exercise.completed && { color: '#0A0E14' },
                  ]}>
                  {exercise.completed ? '✓ Cargado' : 'Confirmar'}
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* MODAL 1: DETALLE COMPLETO DEL EJERCICIO AL TOCAR */}
      <Modal visible={!!selectedExerciseDetail} transparent animationType="slide">
        <View style={styles.backdrop}>
          {selectedExerciseDetail && (
            <View style={styles.modalCard}>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Image source={{ uri: selectedExerciseDetail.image }} style={styles.modalExerciseImg} />
                <View style={styles.modalHeaderRow}>
                  <Text style={styles.modalCodeText}>{selectedExerciseDetail.code}</Text>
                  {selectedExerciseDetail.isSuperset && (
                    <View style={styles.supersetTag}>
                      <Text style={styles.supersetTagText}>SUPERSET</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.modalExerciseTitle}>{selectedExerciseDetail.title}</Text>
                <Text style={styles.modalTargetMuscle}>
                  Músculo objetivo: {selectedExerciseDetail.targetMuscle}
                </Text>

                <View style={styles.modalMetricsBar}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricVal}>{selectedExerciseDetail.sets}</Text>
                    <Text style={styles.metricLbl}>Series</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricVal}>{selectedExerciseDetail.reps}</Text>
                    <Text style={styles.metricLbl}>Reps</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricVal}>{selectedExerciseDetail.restSeconds}s</Text>
                    <Text style={styles.metricLbl}>Descanso</Text>
                  </View>
                </View>

                <Text style={styles.modalSectionSubHeader}>Técnica e Instrucciones:</Text>
                <Text style={styles.modalInstructionsText}>{selectedExerciseDetail.instructions}</Text>

                {selectedExerciseDetail.supersetNote && (
                  <View style={styles.supersetNoteBox}>
                    <Ionicons name="flash" size={16} color="#A3E635" />
                    <Text style={styles.supersetNoteText}>{selectedExerciseDetail.supersetNote}</Text>
                  </View>
                )}

                {/* BOTONES DE CONFIRMAR / CANCELAR VISIBLES Y DE ALTO CONTRASTE */}
                <View style={styles.buttonsContainer}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setSelectedExerciseDetail(null)}>
                    <Text style={styles.cancelBtnText}>Cerrar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.confirmBtn,
                      selectedExerciseDetail.completed && styles.confirmBtnDone,
                    ]}
                    onPress={() => {
                      onConfirmExercise(selectedExerciseDetail.id);
                      setSelectedExerciseDetail(null);
                    }}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={selectedExerciseDetail.completed ? '#A3E635' : '#0A0E14'}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.confirmBtnText,
                        selectedExerciseDetail.completed && { color: '#A3E635' },
                      ]}>
                      {selectedExerciseDetail.completed ? '✓ Ejercicio ya cargado' : 'Confirmar Ejercicio'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>

      {/* MODAL 2: CREAR HORARIO PERSONALIZADO */}
      <Modal visible={showScheduleModal} transparent animationType="slide">
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalCard, { maxHeight: '88%' }]}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 18 }}>
            <Text style={styles.modalTitle}>Apartar Horario de Entrenamiento</Text>
            <Text style={styles.modalSubtitle}>
              Fecha seleccionada: {selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>

            <Text style={styles.formInputLabel}>Hora planeada</Text>
            <TextInput
              style={styles.formTextInput}
              value={scheduleTime}
              onChangeText={setScheduleTime}
              placeholder="Ej: 07:30 AM"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.formInputLabel}>Enfoque o Rutina</Text>
            <TextInput
              style={styles.formTextInput}
              value={scheduleFocus}
              onChangeText={setScheduleFocus}
              placeholder="Ej: Pecho y Tríceps"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.formInputLabel}>Notas o Recordatorio (Opcional)</Text>
            <TextInput
              style={[styles.formTextInput, { minHeight: 60 }]}
              value={scheduleNote}
              onChangeText={setScheduleNote}
              placeholder="Ej: Llevar toalla y termo con electrolitos"
              placeholderTextColor="#64748B"
              multiline
            />

            {/* BOTONES DE CONFIRMAR / CANCELAR VISIBLES Y DE ALTO CONTRASTE */}
            <View style={styles.buttonsContainer}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowScheduleModal(false)}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmBtn, savingSchedule && { opacity: 0.6 }]}
                onPress={handleSaveSchedule}
                disabled={savingSchedule}>
                <Ionicons name="calendar" size={18} color="#0A0E14" style={{ marginRight: 6 }} />
                <Text style={styles.confirmBtnText}>
                  {savingSchedule ? 'Guardando...' : 'Confirmar y Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  calendarHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  subHeader: {
    color: '#A3E635',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  mainHeader: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  addScheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#A3E635',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  addScheduleBtnText: {
    color: '#0A0E14',
    fontSize: 12,
    fontWeight: '800',
  },
  calendarStrip: {
    gap: 8,
    paddingBottom: 10,
  },
  dayPill: {
    backgroundColor: '#141A23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1C2430',
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    minWidth: 54,
  },
  dayPillSelected: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  dayPillToday: {
    borderColor: '#38BDF8',
  },
  dayPillName: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  dayPillNumber: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  dayPillTextActive: {
    color: '#0A0E14',
  },
  bookingDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 4,
  },
  scheduledCard: {
    backgroundColor: '#1A2332',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 14,
    marginVertical: 10,
  },
  scheduledHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scheduledTime: {
    color: '#A3E635',
    fontSize: 14,
    fontWeight: '800',
  },
  scheduledBadge: {
    backgroundColor: 'rgba(163, 230, 53, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  scheduledBadgeText: {
    color: '#A3E635',
    fontSize: 10,
    fontWeight: '800',
  },
  scheduledFocus: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  scheduledNote: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  noScheduleCard: {
    backgroundColor: '#141A23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 12,
    marginVertical: 10,
  },
  noScheduleText: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 16,
  },
  exerciseSectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
  },
  exerciseSectionSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
    marginBottom: 10,
  },
  exercisesList: {
    gap: 8,
  },
  cleanExerciseRow: {
    backgroundColor: '#141A23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cleanExerciseRowCompleted: {
    borderColor: '#A3E635',
    backgroundColor: 'rgba(163, 230, 53, 0.05)',
  },
  cleanExerciseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  cleanIndexBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#1A2332',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cleanIndexBoxCompleted: {
    backgroundColor: '#A3E635',
  },
  cleanIndexText: {
    color: '#A3E635',
    fontWeight: '800',
    fontSize: 12,
  },
  cleanExerciseTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  cleanExerciseMeta: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 1,
  },
  quickConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2332',
    borderWidth: 1,
    borderColor: '#A3E635',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  quickConfirmBtnActive: {
    backgroundColor: '#A3E635',
  },
  quickConfirmText: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 12, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#141A23',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#1C2430',
    padding: 20,
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
  },
  modalExerciseImg: {
    width: '100%',
    height: 160,
    borderRadius: 12,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  modalCodeText: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '800',
  },
  supersetTag: {
    backgroundColor: '#A3E635',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  supersetTagText: {
    color: '#0A0E14',
    fontSize: 10,
    fontWeight: '800',
  },
  modalExerciseTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  modalTargetMuscle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  modalMetricsBar: {
    flexDirection: 'row',
    backgroundColor: '#1A2332',
    borderRadius: 10,
    paddingVertical: 10,
    marginVertical: 12,
    justifyContent: 'space-around',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricVal: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  metricLbl: {
    color: '#64748B',
    fontSize: 11,
  },
  modalSectionSubHeader: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalInstructionsText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  supersetNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(163, 230, 53, 0.1)',
    borderRadius: 8,
    padding: 8,
    marginTop: 10,
    gap: 6,
  },
  supersetNoteText: {
    color: '#A3E635',
    fontSize: 11,
    fontWeight: '700',
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#263040',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 1.4,
    backgroundColor: '#A3E635',
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDone: {
    backgroundColor: '#1A2332',
    borderWidth: 1,
    borderColor: '#A3E635',
  },
  confirmBtnText: {
    color: '#0A0E14',
    fontSize: 13,
    fontWeight: '800',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  formInputLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 4,
  },
  formTextInput: {
    backgroundColor: '#263040',
    borderWidth: 1,
    borderColor: '#1C2430',
    borderRadius: 10,
    color: '#FFFFFF',
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
