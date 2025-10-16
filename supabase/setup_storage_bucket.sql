-- =====================================
-- CONFIGURATION BUCKET STORAGE 'calls'
-- Pour les enregistrements audio
-- =====================================

-- Créer le bucket 'calls' (si pas déjà créé manuellement)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'calls',
  'calls',
  false,
  52428800, -- 50MB max par fichier
  ARRAY['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/webm', 'audio/ogg']
)
ON CONFLICT (id) DO NOTHING;

-- =====================================
-- POLICIES RLS
-- =====================================

-- Policy: Lecture des enregistrements (authentifié)
DROP POLICY IF EXISTS "calls_select_policy" ON storage.objects;
CREATE POLICY "calls_select_policy" ON storage.objects
FOR SELECT
USING (
  bucket_id = 'calls'
  AND auth.role() = 'authenticated'
);

-- Policy: Upload des enregistrements (authentifié)
DROP POLICY IF EXISTS "calls_insert_policy" ON storage.objects;
CREATE POLICY "calls_insert_policy" ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'calls'
  AND auth.role() = 'authenticated'
);

-- Policy: Mise à jour des enregistrements (authentifié)
DROP POLICY IF EXISTS "calls_update_policy" ON storage.objects;
CREATE POLICY "calls_update_policy" ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'calls'
  AND auth.role() = 'authenticated'
);

-- Policy: Suppression des enregistrements (authentifié)
DROP POLICY IF EXISTS "calls_delete_policy" ON storage.objects;
CREATE POLICY "calls_delete_policy" ON storage.objects
FOR DELETE
USING (
  bucket_id = 'calls'
  AND auth.role() = 'authenticated'
);

-- =====================================
-- VÉRIFICATIONS
-- =====================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ Bucket Storage "calls" configuré';
  RAISE NOTICE '📁 Taille max fichier: 50MB';
  RAISE NOTICE '🎵 Formats audio: MP3, WAV, WebM, OGG';
  RAISE NOTICE '🔒 Accès: Authentifié uniquement';
  RAISE NOTICE '';
END $$;
