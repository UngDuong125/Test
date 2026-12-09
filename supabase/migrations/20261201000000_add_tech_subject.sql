-- Add subject "Công nghệ" (tech)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS tech_exp integer NOT NULL DEFAULT 0 CHECK (tech_exp >= 0);

INSERT INTO public.subjects (id, label) VALUES ('tech', 'Công nghệ')
ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label;
