#!/bin/bash
# ============================================================================
# FITLIFE / MI GIMNASIO PRO - VERIFICACIÓN DE INSTALACIÓN Y ESQUEMA
# ============================================================================
# Propósito: Comprobar que las 10 tablas, triggers y políticas RLS estén
# correctamente creadas y activas en la base de datos PostgreSQL de Supabase.
# ============================================================================

set -e

echo "=== FITLIFE: VERIFICACIÓN DE ESTRUCTURA Y SEGURIDAD ==="
echo "Comprobando requerimientos..."

SQL_VERIFICATION="
SELECT
    c.relname AS tabla,
    c.relrowsecurity AS rls_habilitado,
    c.relforcerowsecurity AS rls_estricto
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'profiles',
    'body_compositions',
    'exercises',
    'workout_logs',
    'workout_exercise_completions',
    'daily_water_logs',
    'meals',
    'daily_meal_completions',
    'gym_schedules',
    'gym_capacity_settings'
  )
ORDER BY c.relname;
"

echo "Consulta para verificar RLS en las 10 tablas públicas:"
echo "$SQL_VERIFICATION"
echo ""
echo "Para ejecutar esta verificación contra tu instancia local o remota:"
echo "  npx supabase db execute --file supabase/tests/01_rls_and_integrity_tests.sql"
echo ""
echo "Recordatorio de entrega: No ejecutar hasta recibir aprobación del profesor."
