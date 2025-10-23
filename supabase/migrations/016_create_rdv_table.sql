-- Create the rdv table
CREATE TABLE public.rdv (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
    date_rdv date NOT NULL,
    heure_rdv time NOT NULL,
    duree_minutes integer DEFAULT 60 NOT NULL,
    service text NOT NULL,
    adresse text,
    notes text,
    statut text DEFAULT 'en_attente'::text NOT NULL,
    calendar_event_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Add RLS (Row Level Security)
ALTER TABLE public.rdv ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON public.rdv
FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Enable insert for authenticated users" ON public.rdv
FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Enable update for authenticated users" ON public.rdv
FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Enable delete for authenticated users" ON public.rdv
FOR DELETE USING (auth.uid() IS NOT NULL);

-- Add indexes for performance
CREATE INDEX rdv_client_id_idx ON public.rdv (client_id);
CREATE INDEX rdv_date_rdv_idx ON public.rdv (date_rdv);
CREATE INDEX rdv_statut_idx ON public.rdv (statut);

-- Add a trigger to update 'updated_at' timestamp
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.rdv
FOR EACH ROW EXECUTE FUNCTION moddatetime('updated_at');

-- Add comments for documentation
COMMENT ON TABLE public.rdv IS 'Table for managing appointments (rendez-vous)';
COMMENT ON COLUMN public.rdv.client_id IS 'Foreign key to the clients table';
COMMENT ON COLUMN public.rdv.date_rdv IS 'Date of the appointment';
COMMENT ON COLUMN public.rdv.heure_rdv IS 'Time of the appointment';
COMMENT ON COLUMN public.rdv.duree_minutes IS 'Duration of the appointment in minutes';
COMMENT ON COLUMN public.rdv.service IS 'Description of the service for the appointment';
COMMENT ON COLUMN public.rdv.adresse IS 'Address of the appointment';
COMMENT ON COLUMN public.rdv.notes IS 'Additional notes for the appointment';
COMMENT ON COLUMN public.rdv.statut IS 'Status of the appointment (e.g., confirme, en_attente, annule, termine)';
COMMENT ON COLUMN public.rdv.calendar_event_id IS 'ID of the corresponding event in the native calendar';
