#!/bin/bash
# Script pour corriger les CREATE POLICY IF NOT EXISTS

FILE="/home/superia/appsia/superia-v01/supabase/EXECUTE_ALL_MIGRATIONS_FIXED.sql"

# Fonction pour remplacer CREATE POLICY IF NOT EXISTS par DROP + CREATE
fix_policies() {
  # Sauvegarde
  cp "$FILE" "$FILE.backup"

  # Remplacer toutes les occurrences
  # Pattern: CREATE POLICY IF NOT EXISTS "nom" ON table
  # Devient: DROP POLICY IF EXISTS "nom" ON table; CREATE POLICY "nom" ON table

  sed -i -E 's/CREATE POLICY IF NOT EXISTS "([^"]+)" ON ([^ ]+)/DROP POLICY IF EXISTS "\1" ON \2;\nCREATE POLICY "\1" ON \2/g' "$FILE"

  echo "✅ Policies corrigées"
}

fix_policies
