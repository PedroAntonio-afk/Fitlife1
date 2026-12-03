import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatMemberSinceDate, loginAccount, registerAccount } from '@/services/storage';
import { getSupabaseConfigError } from '@/lib/supabase';
import { FitnessGoal, Gender, MembershipTier, UserProfile } from '@/types/auth';
import { validatePassword, validateUserName } from '@/utils/security';

export default function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Credenciales
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Perfil antropométrico y metas
  const [name, setName] = useState('');
  const [age, setAge] = useState('28');
  const [weight, setWeight] = useState('75');
  const [height, setHeight] = useState('178');
  const [gender, setGender] = useState<Gender>('Hombre');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('Aumentar masa');
  const [membershipTier, setMembershipTier] = useState<MembershipTier>('Básico');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  // Modal de solicitud de permisos
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  const handleOpenPhotoOptions = () => {
    setShowPermissionModal(true);
  };

  const handlePickFromCamera = async () => {
    setShowPermissionModal(false);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage('Se requiere permiso para abrir la cámara.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePickFromGallery = async () => {
    setShowPermissionModal(false);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage('Se requiere permiso para acceder a tus fotos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogin = async () => {
    setErrorMessage(null);
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Por favor ingresa tu correo y contraseña.');
      return;
    }

    try {
      setIsLoading(true);
      await loginAccount(email, password);
      router.replace('/');
    } catch (error: any) {
      setErrorMessage(error?.message || 'Error al iniciar sesión.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProceedToStep2 = () => {
    setErrorMessage(null);
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Por favor completa tu correo y contraseña.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMessage('Por favor introduce un correo electrónico válido.');
      return;
    }

    const passCheck = validatePassword(password);
    if (!passCheck.isValid) {
      setErrorMessage(passCheck.error || 'La contraseña debe tener al menos 8 caracteres con letras y números.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    setRegisterStep(2);
  };

  const handleRegister = async () => {
    setErrorMessage(null);

    const nameCheck = validateUserName(name);
    if (!nameCheck.isValid) {
      setErrorMessage(nameCheck.error || 'Por favor ingresa un nombre respetuoso y válido.');
      return;
    }

    const wNum = parseFloat(weight);
    if (isNaN(wNum) || wNum < 30 || wNum > 350) {
      setErrorMessage('El peso debe estar entre 30 kg y 350 kg para cálculos realistas.');
      return;
    }

    const hNum = parseFloat(height);
    if (isNaN(hNum) || hNum < 100 || hNum > 250) {
      setErrorMessage('La estatura debe estar entre 100 cm y 250 cm.');
      return;
    }

    const profile: UserProfile = {
      name: name.trim(),
      age: age.trim() || '28',
      weight: String(wNum),
      height: String(hNum),
      targetDays: '4',
      targetWeeks: '4',
      membershipTier,
      avatarUri,
      gender,
      fitnessGoal,
      memberSince: formatMemberSinceDate(new Date()),
    };

    try {
      setIsLoading(true);
      await registerAccount(email, password, profile);
      router.replace('/');
    } catch (error: any) {
      setErrorMessage(error?.message || 'Error al registrar tu cuenta.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.responsiveWrapper}>
            {/* Logo y Encabezado */}
            <View style={styles.header}>
              <View style={styles.logoBadge}>
                <MaterialCommunityIcons name="arm-flex" size={36} color="#A3E635" />
              </View>
              <Text style={styles.brandTitle}>FitLife Gym Pro</Text>
              <Text style={styles.brandSubtitle}>
                {mode === 'login'
                  ? 'Bienvenido de vuelta. Tu esfuerzo de hoy construye tu meta.'
                  : registerStep === 1
                  ? 'Crea tu cuenta de socio oficial en segundos.'
                  : 'Configura tus parámetros OMS para adaptar tu plan.'}
              </Text>
            </View>

            {/* Selector Modo: Iniciar Sesión / Registrarme */}
            <View style={styles.modeTabs}>
              <TouchableOpacity
                style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
                onPress={() => {
                  setMode('login');
                  setErrorMessage(null);
                }}>
                <Text style={[styles.modeTabText, mode === 'login' && styles.modeTabTextActive]}>
                  Iniciar Sesión
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
                onPress={() => {
                  setMode('register');
                  setRegisterStep(1);
                  setErrorMessage(null);
                }}>
                <Text style={[styles.modeTabText, mode === 'register' && styles.modeTabTextActive]}>
                  Registrarme
                </Text>
              </TouchableOpacity>
            </View>

            {/* Aviso de configuración de Supabase cuando falta .env */}
            {getSupabaseConfigError() ? (
              <View style={[styles.errorBox, { borderColor: '#F59E0B', backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                <Ionicons name="cloud-offline" size={18} color="#F59E0B" style={{ marginRight: 8 }} />
                <Text style={[styles.errorText, { color: '#FDE68A' }]}>{getSupabaseConfigError()}</Text>
              </View>
            ) : null}

            {/* Mensaje de Error */}
            {errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color="#EF4444" style={{ marginRight: 8 }} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* FORMULARIO LOGIN */}
            {mode === 'login' && (
              <View style={styles.card}>
                <Text style={styles.inputLabel}>Correo electrónico</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="socio@fitlife.com"
                    placeholderTextColor="#64748B"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    textContentType="emailAddress"
                    autoComplete="email"
                  />
                </View>

                <Text style={styles.inputLabel}>Contraseña</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="••••••••"
                    placeholderTextColor="#64748B"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    textContentType="password"
                    autoComplete="password"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeBtn}>
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color="#94A3B8"
                    />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleLogin}
                  disabled={isLoading}>
                  {isLoading ? (
                    <ActivityIndicator color="#0A0E14" />
                  ) : (
                    <>
                      <Text style={styles.submitBtnText}>Entrar al Gimnasio</Text>
                      <Ionicons name="arrow-forward" size={18} color="#0A0E14" style={{ marginLeft: 8 }} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* FORMULARIO REGISTRO PASO 1 */}
            {mode === 'register' && registerStep === 1 && (
              <View style={styles.card}>
                <Text style={styles.stepIndicator}>Paso 1 de 2: Credenciales de acceso</Text>

                <Text style={styles.inputLabel}>Correo electrónico</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="tu@correo.com"
                    placeholderTextColor="#64748B"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    textContentType="emailAddress"
                    autoComplete="email"
                  />
                </View>

                <Text style={styles.inputLabel}>Contraseña segura (mínimo 8 car., letras y números)</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Mín. 8 caracteres"
                    placeholderTextColor="#64748B"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    textContentType="newPassword"
                    autoComplete="password-new"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeBtn}>
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color="#94A3B8"
                    />
                  </TouchableOpacity>
                </View>

                <Text style={styles.inputLabel}>Confirmar contraseña</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="shield-checkmark-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Repite la contraseña"
                    placeholderTextColor="#64748B"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                    textContentType="newPassword"
                    autoComplete="password-new"
                  />
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={handleProceedToStep2}>
                  <Text style={styles.submitBtnText}>Continuar a datos físicos</Text>
                  <Ionicons name="arrow-forward" size={18} color="#0A0E14" style={{ marginLeft: 8 }} />
                </TouchableOpacity>
              </View>
            )}

            {/* FORMULARIO REGISTRO PASO 2 */}
            {mode === 'register' && registerStep === 2 && (
              <View style={styles.card}>
                <View style={styles.stepHeaderRow}>
                  <TouchableOpacity onPress={() => setRegisterStep(1)} style={styles.backStepBtn}>
                    <Ionicons name="arrow-back" size={18} color="#A3E635" />
                    <Text style={styles.backStepText}>Paso 1</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepIndicator}>Paso 2: Perfil & Metas OMS</Text>
                </View>

                {/* Foto de Perfil con Permisos Claros */}
                <TouchableOpacity onPress={handleOpenPhotoOptions} style={styles.avatarPicker}>
                  <View style={styles.avatarPreview}>
                    {avatarUri ? (
                      <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                    ) : (
                      <Ionicons name="camera-outline" size={32} color="#A3E635" />
                    )}
                  </View>
                  <Text style={styles.avatarHint}>
                    {avatarUri ? 'Cambiar foto de perfil' : 'Tomar foto o elegir de galería'}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.inputLabel}>Nombre completo</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Ej. Alex Martínez"
                    placeholderTextColor="#64748B"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                  />
                </View>

                {/* Selector de Género */}
                <Text style={[styles.inputLabel, { marginTop: 10 }]}>Género Biológico (OMS)</Text>
                <View style={styles.genderRow}>
                  {(['Hombre', 'Mujer', 'Otro'] as Gender[]).map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.genderBtn, gender === g && styles.genderBtnActive]}
                      onPress={() => setGender(g)}>
                      <Text style={[styles.genderBtnText, gender === g && styles.genderBtnTextActive]}>
                        {g}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Selector de Objetivo */}
                <Text style={[styles.inputLabel, { marginTop: 10 }]}>Objetivo Principal</Text>
                <View style={styles.genderRow}>
                  {(['Aumentar masa', 'Adelgazar', 'Ganar fuerza'] as FitnessGoal[]).map((goal) => (
                    <TouchableOpacity
                      key={goal}
                      style={[styles.genderBtn, fitnessGoal === goal && styles.genderBtnActive]}
                      onPress={() => setFitnessGoal(goal)}>
                      <Text style={[styles.genderBtnText, fitnessGoal === goal && styles.genderBtnTextActive]}>
                        {goal}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.rowInputs}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Edad</Text>
                    <TextInput
                      style={styles.smallInput}
                      placeholder="28"
                      placeholderTextColor="#64748B"
                      keyboardType="numeric"
                      value={age}
                      onChangeText={setAge}
                      maxLength={2}
                    />
                  </View>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Peso (kg)</Text>
                    <TextInput
                      style={styles.smallInput}
                      placeholder="75"
                      placeholderTextColor="#64748B"
                      keyboardType="numeric"
                      value={weight}
                      onChangeText={setWeight}
                      maxLength={3}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Altura (cm)</Text>
                    <TextInput
                      style={styles.smallInput}
                      placeholder="178"
                      placeholderTextColor="#64748B"
                      keyboardType="numeric"
                      value={height}
                      onChangeText={setHeight}
                      maxLength={3}
                    />
                  </View>
                </View>

                {/* Selector de Membresía */}
                <Text style={[styles.inputLabel, { marginTop: 14 }]}>Membresía Inicial</Text>
                <View style={styles.membershipSelectorRow}>
                  {(['Básico', 'Intermedio', 'Pro'] as const).map((tier) => (
                    <TouchableOpacity
                      key={tier}
                      style={[styles.membershipOptionCard, membershipTier === tier && styles.membershipOptionActive]}
                      onPress={() => setMembershipTier(tier)}>
                      <MaterialCommunityIcons
                        name={tier === 'Pro' ? 'crown' : tier === 'Intermedio' ? 'shield-star' : 'account-check'}
                        size={20}
                        color={membershipTier === tier ? '#0A0E14' : '#A3E635'}
                      />
                      <Text
                        style={[
                          styles.membershipOptionText,
                          membershipTier === tier && styles.membershipOptionTextActive,
                        ]}>
                        {tier}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleRegister}
                  disabled={isLoading}>
                  {isLoading ? (
                    <ActivityIndicator color="#0A0E14" />
                  ) : (
                    <>
                      <Text style={styles.submitBtnText}>Finalizar y Guardar Cuenta</Text>
                      <MaterialCommunityIcons name="check-circle" size={20} color="#0A0E14" style={{ marginLeft: 8 }} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal de Solicitud de Permisos de Cámara y Galería */}
      <Modal visible={showPermissionModal} transparent animationType="slide">
        <View style={styles.backdrop}>
          <View style={styles.permissionBox}>
            <View style={styles.permissionIconBadge}>
              <Ionicons name="camera" size={32} color="#A3E635" />
            </View>
            <Text style={styles.permissionTitle}>Permiso de Cámara y Galería</Text>
            <Text style={styles.permissionDesc}>
              Para que tu credencial QR incluya tu foto y puedas registrar fotos de tus comidas, selecciona cómo deseas agregarla:
            </Text>

            <TouchableOpacity style={styles.permissionActionBtn} onPress={handlePickFromCamera}>
              <Ionicons name="camera-outline" size={20} color="#A3E635" />
              <Text style={styles.permissionActionBtnText}>Tomar foto con la cámara</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.permissionActionBtn} onPress={handlePickFromGallery}>
              <Ionicons name="images-outline" size={20} color="#A3E635" />
              <Text style={styles.permissionActionBtnText}>Elegir desde la galería</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.postponeBtn} onPress={() => setShowPermissionModal(false)}>
              <Text style={styles.postponeBtnText}>Posponer por ahora</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#0A0E14',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  responsiveWrapper: {
    width: '100%',
    maxWidth: 480,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#141A23',
    borderWidth: 2,
    borderColor: '#A3E635',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  brandSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
    lineHeight: 18,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#141A23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 4,
    marginBottom: 16,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  modeTabActive: {
    backgroundColor: '#A3E635',
  },
  modeTabText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  modeTabTextActive: {
    color: '#0A0E14',
    fontWeight: '800',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  card: {
    backgroundColor: '#141A23',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1C2430',
    padding: 18,
  },
  inputLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#263040',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1C2430',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 12,
  },
  eyeBtn: {
    padding: 6,
  },
  submitBtn: {
    flexDirection: 'row',
    backgroundColor: '#A3E635',
    borderRadius: 12,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
  },
  submitBtnText: {
    color: '#0A0E14',
    fontSize: 15,
    fontWeight: '800',
  },
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  stepIndicator: {
    color: '#A3E635',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  backStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backStepText: {
    color: '#A3E635',
    fontSize: 13,
    fontWeight: '700',
  },
  avatarPicker: {
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarPreview: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#263040',
    borderWidth: 2,
    borderColor: '#A3E635',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarHint: {
    color: '#A3E635',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  genderBtn: {
    flex: 1,
    backgroundColor: '#263040',
    borderWidth: 1,
    borderColor: '#1C2430',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  genderBtnActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  genderBtnText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  genderBtnTextActive: {
    color: '#0A0E14',
    fontWeight: '800',
  },
  rowInputs: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  smallInput: {
    backgroundColor: '#263040',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1C2430',
    color: '#FFFFFF',
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: 'center',
  },
  membershipSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  membershipOptionCard: {
    flex: 1,
    backgroundColor: '#263040',
    borderWidth: 1.5,
    borderColor: '#1C2430',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
  },
  membershipOptionActive: {
    backgroundColor: '#A3E635',
    borderColor: '#A3E635',
  },
  membershipOptionText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  membershipOptionTextActive: {
    color: '#0A0E14',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 12, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionBox: {
    backgroundColor: '#141A23',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#1C2430',
    padding: 22,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  permissionIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(163, 230, 53, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  permissionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  permissionDesc: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 16,
  },
  permissionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#263040',
    borderWidth: 1,
    borderColor: '#1C2430',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    width: '100%',
    marginBottom: 10,
    gap: 10,
  },
  permissionActionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  postponeBtn: {
    paddingVertical: 10,
    marginTop: 4,
  },
  postponeBtnText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
});
