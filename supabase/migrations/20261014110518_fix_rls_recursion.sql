/*
# Fix infinite recursion in RLS policies

## Problem
The policies on `profiles`, `salons`, `distributions`, and `consumptions` all check
`EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')`.
When querying `profiles`, the SELECT policy itself queries `profiles`, triggering
the same policy again → infinite recursion → 500 error.

## Fix
1. Create a SECURITY DEFINER function `is_admin()` that checks the user's role
   in `profiles` WITHOUT going through RLS (SECURITY DEFINER runs as the owner).
2. Create a SECURITY DEFINER function `user_salon_id()` that returns the user's
   salon_id without RLS.
3. Replace all policy predicates that reference `profiles` with calls to these
   helper functions.
4. Drop all existing policies and recreate them using the helpers.
*/

-- ─── Helper functions (SECURITY DEFINER to bypass RLS) ───

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.user_salon_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT p.salon_id FROM public.profiles p WHERE p.id = auth.uid();
$$;

-- ─── Profiles policies (rewritten without self-reference) ───

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON profiles;
CREATE POLICY "profiles_select_own_or_admin"
ON profiles FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR public.is_admin()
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
  public.is_admin() OR id = auth.uid()
);

DROP POLICY IF EXISTS "profiles_admin_update_all" ON profiles;
CREATE POLICY "profiles_admin_update_all"
ON profiles FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profiles_admin_delete" ON profiles;
CREATE POLICY "profiles_admin_delete"
ON profiles FOR DELETE
TO authenticated
USING (public.is_admin());

-- ─── Salons policies (rewritten) ───

DROP POLICY IF EXISTS "salons_admin_all" ON salons;
CREATE POLICY "salons_admin_all"
ON salons FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "salons_manager_select_own" ON salons;
CREATE POLICY "salons_manager_select_own"
ON salons FOR SELECT
TO authenticated
USING (public.user_salon_id() = salons.id);

-- ─── Distributions policies (rewritten) ───

DROP POLICY IF EXISTS "distributions_admin_all" ON distributions;
CREATE POLICY "distributions_admin_all"
ON distributions FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "distributions_manager_select_own" ON distributions;
CREATE POLICY "distributions_manager_select_own"
ON distributions FOR SELECT
TO authenticated
USING (public.user_salon_id() = distributions.salon_id);

-- ─── Consumptions policies (rewritten) ───

DROP POLICY IF EXISTS "consumptions_admin_all" ON consumptions;
CREATE POLICY "consumptions_admin_all"
ON consumptions FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "consumptions_manager_select_own" ON consumptions;
CREATE POLICY "consumptions_manager_select_own"
ON consumptions FOR SELECT
TO authenticated
USING (public.user_salon_id() = consumptions.salon_id);

DROP POLICY IF EXISTS "consumptions_manager_insert_own" ON consumptions;
CREATE POLICY "consumptions_manager_insert_own"
ON consumptions FOR INSERT
TO authenticated
WITH CHECK (public.user_salon_id() = consumptions.salon_id);

DROP POLICY IF EXISTS "consumptions_manager_delete_own" ON consumptions;
CREATE POLICY "consumptions_manager_delete_own"
ON consumptions FOR DELETE
TO authenticated
USING (public.user_salon_id() = consumptions.salon_id);
