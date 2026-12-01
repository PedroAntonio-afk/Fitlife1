import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { buildDefaultUserProfile, loginAccount, registerAccount } from '@/services/storage';
import { validateEmail, validatePassword, sanitizeText, validateUserName } from '@/utils/security';

interface AlertState {
  visible: boolean;
  title: string;
  message: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  iconColor: string;
}

export default function AuthScreen() {
  // 1. SIN DATOS FALSOS: Los campos inician completamente limpios
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Modal para avisos y alertas estilizadas
  const [alertModal, setAlertModal] = useState<AlertState>({
    visible: false,
    title: '',
    message: '',
    icon: 'alert-circle',
    iconColor: '#EF4444',
  });

  const showAlert = (
    title: string,
    message: string,
    icon: keyof typeof MaterialCommunityIcons.glyphMap = 'alert-circle',
    iconColor: string = '#EF4444'
  ) => {
    setAlertModal({
      visible: true,
      title,
      message,
      icon,
      iconColor,
    });
  };

  // Manejo de envío (Iniciar Sesión o Crear Cuenta)
  const handleSubmit = async () => {
    // Si estamos en modo registro, validamos nombre
    if (isRegisterMode) {
      const cleanName = sanitizeText(name);
      const nameCheck = validateUserName(cleanName);
      if (!nameCheck.isValid) {
        showAlert('Nombre no válido', nameCheck.error || 'Ingresa tu nombre.');
        return;
      }
    }

    // Validación de correo
    const emailError = validateEmail(email);
    if (emailError) {
      showAlert('Correo Inválido', emailError);
      return;
    }

    // Validación de contraseña
    const passwordError = validatePassword(password);
    if (passwordError) {
      showAlert('Contraseña Inválida', passwordError);
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = sanitizeText(email).toLowerCase();

      if (isRegisterMode) {
        // Registro de nueva cuenta real enviando los datos base iniciales de index.tsx
        const cleanName = sanitizeText(name);
        const initialProfile = buildDefaultUserProfile(cleanName);
        await registerAccount(cleanEmail, password, initialProfile);
      } else {
        // Inicio de sesión con correo y contraseña reales
        await loginAccount(cleanEmail, password);
      }

      // Redirigir a las pestañas principales de la app
      router.replace('/(tabs)');
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'No se pudo completar la operación en este momento. Intenta nuevamente.';
      showAlert('Error de Autenticación', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    // 2. ADAPTACIÓN A PANTALLA Y TECLADO: KeyboardAvoidingView evita que el teclado tape los botones
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentWrapper}>
          {/* Logo FitLife */}
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons name="lightning-bolt" size={38} color="#2EF07E" />
          </View>

          <Text style={styles.brandTitle}>FitLife</Text>
          <Text style={styles.subtitle}>Tu mejor versión, un día a la vez.</Text>

          {/* Tarjeta de Formulario Principal */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isRegisterMode ? 'Crear Cuenta' : 'Iniciar Sesión'}
            </Text>
            <Text style={styles.cardDesc}>
              {isRegisterMode
                ? 'Regístrate con tus datos reales para comenzar tu plan de entrenamiento hoy.'
                : 'Ingresa tus credenciales para acceder a tu centro de entrenamiento.'}
            </Text>

            {/* Campo de Nombre (solo en registro) */}
            {isRegisterMode && (
              <>
                <Text style={styles.inputLabel}>Tu Nombre</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={19} color="#64748B" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. Alex Rivera"
                    placeholderTextColor="#64748B"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    maxLength={40}
                  />
                </View>
              </>
            )}

            {/* Campo de Correo Electrónico */}
            <Text style={styles.inputLabel}>Correo electrónico</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={19} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="tu@correo.com"
                placeholderTextColor="#64748B"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={80}
              />
            </View>

            {/* Campo de Contraseña */}
            <Text style={styles.inputLabel}>Contraseña</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={19} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor="#64748B"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                maxLength={64}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            {/* Botón Principal de Acción */}
            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#0B111E" />
              ) : (
                <Text style={styles.loginBtnText}>
                  {isRegisterMode ? 'Registrarme y Entrenar' : 'Entrar a entrenar'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Alternar entre Iniciar Sesión y Registrarse */}
            <TouchableOpacity
              style={styles.switchModeBtn}
              onPress={() => {
                setIsRegisterMode(!isRegisterMode);
                setName('');
                setPassword('');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.switchModeText}>
                {isRegisterMode
                  ? '¿Ya tienes una cuenta? '
                  : '¿No tienes cuenta aún? '}
                <Text style={styles.switchModeLink}>
                  {isRegisterMode ? 'Inicia sesión' : 'Regístrate aquí'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Nota de seguridad en el pie */}
          <View style={styles.footerNote}>
            <Ionicons name="shield-checkmark-outline" size={14} color="#64748B" style={{ marginRight: 6 }} />
            <Text style={styles.footerNoteText}>Acceso protegido mediante almacenamiento seguro en hardware</Text>
          </View>
        </View>
      </ScrollView>

      {/* Modal de Alerta */}
      <Modal visible={alertModal.visible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentBox}>
            <MaterialCommunityIcons name={alertModal.icon} size={44} color={alertModal.iconColor} />
            <Text style={styles.modalTitleText}>{alertModal.title}</Text>
            <Text style={styles.modalBodyText}>{alertModal.message}</Text>
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => setAlertModal((prev: AlertState) => ({ ...prev, visible: false }))}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B111E',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 36,
  },
  contentWrapper: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(46, 240, 126, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(46, 240, 126, 0.3)',
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#7E8B9F',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#121A2C',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#1D273C',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: '#7E8B9F',
    marginBottom: 18,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7E8B9F',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1424',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1D273C',
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  eyeBtn: {
    padding: 6,
  },
  loginBtn: {
    backgroundColor: '#2EF07E',
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  loginBtnDisabled: {
    opacity: 0.6,
  },
  loginBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0B111E',
  },
  switchModeBtn: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchModeText: {
    fontSize: 13,
    color: '#7E8B9F',
  },
  switchModeLink: {
    color: '#2EF07E',
    fontWeight: '800',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  footerNoteText: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContentBox: {
    backgroundColor: '#121A2C',
    borderRadius: 22,
    padding: 22,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1D273C',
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
    color: '#7E8B9F',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  modalBtn: {
    backgroundColor: '#2EF07E',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#0B111E',
    fontWeight: '800',
    fontSize: 14,
  },
});
