-- Migration: Créer table pour rapports de test automatique
-- Date: 2025-01-21
-- Description: Table pour stocker les résultats des tests automatiques de l'app

-- Créer la table test_reports
CREATE TABLE IF NOT EXISTS public.test_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    run_id TEXT NOT NULL UNIQUE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    total_pages INTEGER NOT NULL DEFAULT 0,
    total_errors INTEGER NOT NULL DEFAULT 0,
    total_warnings INTEGER NOT NULL DEFAULT 0,
    total_buttons_without_action INTEGER NOT NULL DEFAULT 0,
    results JSONB NOT NULL DEFAULT '[]'::jsonb,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_test_reports_created_by ON public.test_reports(created_by);
CREATE INDEX IF NOT EXISTS idx_test_reports_run_id ON public.test_reports(run_id);
CREATE INDEX IF NOT EXISTS idx_test_reports_start_time ON public.test_reports(start_time DESC);
CREATE INDEX IF NOT EXISTS idx_test_reports_created_at ON public.test_reports(created_at DESC);

-- RLS: Activer Row Level Security
ALTER TABLE public.test_reports ENABLE ROW LEVEL SECURITY;

-- Policy: Lecture - L'utilisateur peut lire ses propres rapports
CREATE POLICY "Users can read their own test reports"
    ON public.test_reports
    FOR SELECT
    USING (auth.uid() = created_by);

-- Policy: Insertion - L'utilisateur peut créer ses propres rapports
CREATE POLICY "Users can create their own test reports"
    ON public.test_reports
    FOR INSERT
    WITH CHECK (auth.uid() = created_by);

-- Policy: Mise à jour - L'utilisateur peut mettre à jour ses propres rapports
CREATE POLICY "Users can update their own test reports"
    ON public.test_reports
    FOR UPDATE
    USING (auth.uid() = created_by)
    WITH CHECK (auth.uid() = created_by);

-- Policy: Suppression - L'utilisateur peut supprimer ses propres rapports
CREATE POLICY "Users can delete their own test reports"
    ON public.test_reports
    FOR DELETE
    USING (auth.uid() = created_by);

-- Trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION public.update_test_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_test_reports_updated_at
    BEFORE UPDATE ON public.test_reports
    FOR EACH ROW
    EXECUTE FUNCTION public.update_test_reports_updated_at();

-- Commenter la table
COMMENT ON TABLE public.test_reports IS 'Rapports de test automatique de l''application';
COMMENT ON COLUMN public.test_reports.run_id IS 'Identifiant unique de l''exécution du test';
COMMENT ON COLUMN public.test_reports.start_time IS 'Heure de démarrage des tests';
COMMENT ON COLUMN public.test_reports.end_time IS 'Heure de fin des tests';
COMMENT ON COLUMN public.test_reports.total_pages IS 'Nombre total de pages testées';
COMMENT ON COLUMN public.test_reports.total_errors IS 'Nombre total d''erreurs détectées';
COMMENT ON COLUMN public.test_reports.total_warnings IS 'Nombre total de warnings détectés';
COMMENT ON COLUMN public.test_reports.total_buttons_without_action IS 'Nombre de boutons sans action détectés';
COMMENT ON COLUMN public.test_reports.results IS 'Résultats détaillés des tests (JSON)';
COMMENT ON COLUMN public.test_reports.summary IS 'Résumé des tests (JSON)';
