/*
# LissApp - Keratin consumption tracking for 5 salons

## Overview
Creates the full schema for LissApp: salons, user profiles (linking auth users to salons),
keratin distributions (admin gives bottles to salons), and consumption records (salons log ml used per service).

## New Tables

### `salons`
- `id` (uuid, PK) — salon identifier
- `name` (text, not null) — salon name
- `address` (text) — optional address
- `created_at` (timestamptz) — creation timestamp

### `profiles`
- `id` (uuid, PK, references auth.users) — links to Supabase auth user
- `role` (text, not null, default 'salon_manager') — 'admin' or 'salon_manager'
- `salon_id` (uuid, references salons, nullable) — which salon this manager belongs to (null for admin)
- `first_name` (text) — manager first name
- `last_name` (text) — manager last name
- `created_at` (timestamptz)

### `distributions`
- `id` (uuid, PK)
- `salon_id` (uuid, FK → salons) — which salon received the bottles
- `bottles` (integer, not null) — number of 1-litre bottles distributed
- `distributed_at` (timestamptz, default now()) — when distribution happened
- `distributed_by` (uuid, FK → auth.users) — admin who distributed

### `consumptions`
- `id` (uuid, PK)
- `salon_id` (uuid, FK → salons) — which salon consumed the keratin
- `amount_ml` (integer, not null) — ml consumed
- `consumed_at` (timestamptz, default now()) — when consumption happened
- `recorded_by` (uuid, FK → auth.users) — manager who recorded it

## Security (RLS)
- `salons`: admin can do everything; salon managers can read their own salon only.
- `profiles`: users can read/update their own profile; admin can read all profiles.
- `distributions`: admin can do everything; salon managers can read distributions to their salon.
- `consumptions`: admin can read/delete all; salon managers can insert/read/delete consumptions for their own salon.

## Notes
1. A trigger auto-creates a profile row when a new auth user signs up (via raw_app_meta_data role).
2. All policies use auth.uid() for ownership checks.
3. Salon managers are scoped to their salon_id via the profiles table.
*/

-- ─── Tables (create all first, then policies) ───

CREATE TABLE IF NOT EXISTS salons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'salon_manager' CHECK (role IN ('admin', 'salon_manager')),
  salon_id uuid REFERENCES salons(id) ON DELETE SET NULL,
  first_name text,
  last_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  bottles integer NOT NULL CHECK (bottles > 0),
  distributed_at timestamptz NOT NULL DEFAULT now(),
  distributed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS consumptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  amount_ml integer NOT NULL CHECK (amount_ml > 0),
  consumed_at timestamptz NOT NULL DEFAULT now(),
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

-- ─── Enable RLS ───

ALTER TABLE salons ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE consumptions ENABLE ROW LEVEL SECURITY;

-- ─── Salons policies ───

DROP POLICY IF EXISTS "salons_admin_all" ON salons;
CREATE POLICY "salons_admin_all"
ON salons FOR ALL
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

DROP POLICY IF EXISTS "salons_manager_select_own" ON salons;
CREATE POLICY "salons_manager_select_own"
ON salons FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = salons.id)
);

-- ─── Profiles policies ───

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON profiles;
CREATE POLICY "profiles_select_own_or_admin"
ON profiles FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
ON profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profiles_admin_insert" ON profiles;
CREATE POLICY "profiles_admin_insert"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR id = auth.uid()
);

DROP POLICY IF EXISTS "profiles_admin_update_all" ON profiles;
CREATE POLICY "profiles_admin_update_all"
ON profiles FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

DROP POLICY IF EXISTS "profiles_admin_delete" ON profiles;
CREATE POLICY "profiles_admin_delete"
ON profiles FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

-- ─── Distributions policies ───

DROP POLICY IF EXISTS "distributions_admin_all" ON distributions;
CREATE POLICY "distributions_admin_all"
ON distributions FOR ALL
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

DROP POLICY IF EXISTS "distributions_manager_select_own" ON distributions;
CREATE POLICY "distributions_manager_select_own"
ON distributions FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = distributions.salon_id)
);

-- ─── Consumptions policies ───

DROP POLICY IF EXISTS "consumptions_admin_all" ON consumptions;
CREATE POLICY "consumptions_admin_all"
ON consumptions FOR ALL
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

DROP POLICY IF EXISTS "consumptions_manager_select_own" ON consumptions;
CREATE POLICY "consumptions_manager_select_own"
ON consumptions FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = consumptions.salon_id)
);

DROP POLICY IF EXISTS "consumptions_manager_insert_own" ON consumptions;
CREATE POLICY "consumptions_manager_insert_own"
ON consumptions FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = consumptions.salon_id)
);

DROP POLICY IF EXISTS "consumptions_manager_delete_own" ON consumptions;
CREATE POLICY "consumptions_manager_delete_own"
ON consumptions FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = consumptions.salon_id)
);

-- ─── Indexes ───

CREATE INDEX IF NOT EXISTS idx_consumptions_salon_id ON consumptions(salon_id);
CREATE INDEX IF NOT EXISTS idx_consumptions_consumed_at ON consumptions(consumed_at);
CREATE INDEX IF NOT EXISTS idx_distributions_salon_id ON distributions(salon_id);
CREATE INDEX IF NOT EXISTS idx_profiles_salon_id ON profiles(salon_id);

-- ─── Auto-create profile on signup ───

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, first_name, last_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_app_meta_data->>'role', 'salon_manager'),
    NEW.raw_app_meta_data->>'first_name',
    NEW.raw_app_meta_data->>'last_name'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Grants ───

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON salons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON distributions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON consumptions TO authenticated;
