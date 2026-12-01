#!/bin/bash
# ============================================================================
# FITLIFE / MI GIMNASIO PRO - CREACIÓN DE USUARIOS DE PRUEBA
# ============================================================================
# Propósito: Guía y comando automatizado para crear usuarios de prueba utilizando
# la CLI local de Supabase o la API de Supabase Auth una vez aprobada la migración.
# ============================================================================

set -e

echo "=== FITLIFE: CREACIÓN DE USUARIOS DE PRUEBA ==="
echo "Verificando estado de Supabase..."

# Verificar si Supabase CLI está disponible
if ! command -v npx &> /dev/null; then
    echo "Error: Node/npx no está instalado."
    exit 1
fi

echo "Para crear los usuarios de prueba en desarrollo local tras la aprobación del profesor:"
echo ""
echo "Opción A: Ejecutar las semillas automáticas con la CLI:"
echo "   npx supabase db reset"
echo ""
echo "Opción B: Insertar usuarios directamente vía Auth API usando curl:"
echo ""
cat << 'EOF'
# 1. Crear Usuario Estudiante 1 (Carlos)
curl -i -X POST 'http://127.0.0.1:54321/auth/v1/signup' \
  -H "apikey: <TU_ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "carlos.mendoza@fitlife.demo",
    "password": "Password123!",
    "data": {
      "full_name": "Carlos Mendoza",
      "gender": "Hombre",
      "fitness_goal": "Aumentar masa muscular"
    }
  }'

# 2. Crear Usuario Estudiante 2 (Valeria)
curl -i -X POST 'http://127.0.0.1:54321/auth/v1/signup' \
  -H "apikey: <TU_ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "valeria.silva@fitlife.demo",
    "password": "Password123!",
    "data": {
      "full_name": "Valeria Silva",
      "gender": "Mujer",
      "fitness_goal": "Adelgazar"
    }
  }'
EOF

echo ""
echo "NOTA: Los scripts no se han ejecutado todavía. Esperando aprobación del profesor."
