-- Add subject "Tin học" (info)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS info_exp integer NOT NULL DEFAULT 0 CHECK (info_exp >= 0);

INSERT INTO public.subjects (id, label) VALUES ('info', 'Tin học')
ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label;
