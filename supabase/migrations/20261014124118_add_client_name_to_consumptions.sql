ALTER TABLE public.consumptions ADD COLUMN client_name text;

UPDATE public.consumptions SET client_name = 'Client inconnu' WHERE client_name IS NULL;

ALTER TABLE public.consumptions ALTER COLUMN client_name SET NOT NULL;