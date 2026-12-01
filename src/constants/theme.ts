export const THEME = {
  colors: {
    // Fondo general claro de las pantallas
    background: '#F7F8FA',
    // Tarjetas blancas ("Tu constancia", comidas, lista de ejercicios)
    surface: '#FFFFFF',
    // Fondo oscuro de las tarjetas destacadas ("En vivo" y banner de rutina)
    surfaceInput: '#1C211D',
    // Bordes sutiles de tarjetas y círculos pendientes
    border: '#E5E7EB',
    // Verde lima vibrante (logo "F", "32%", checkmarks, botón "Mi acceso")
    primary: '#C5F028',
    // Texto oscuro sobre los botones y badges verde lima
    primaryDark: '#111613',
    // Fondo suave derivado del verde lima
    primaryMuted: 'rgba(197, 240, 40, 0.16)',
    // Textos principales ("Buenas tardes, Alex", "Rutina de hoy")
    text: '#111613',
    // Subtítulos y descripciones ("Hoy toca superar tu mejor versión")
    textMuted: '#6E7572',
    // Etiquetas superiores en mayúsculas ("MARTES, 24 DE JUNIO")
    textSecondary: '#949A97',
    // Estados de error
    error: '#EF4444',
    errorMuted: 'rgba(239, 68, 68, 0.1)',
    // Barra de navegación inferior blanca
    tabBar: '#FFFFFF',
    tabBarBorder: '#ECEEF0',
    blue: '#5B5CE6',
    orange: '#F06529',
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    pill: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
} as const;