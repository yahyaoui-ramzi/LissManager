/*
# Lock admin creation and prevent self-promotion

1. What changes
- A manager can no longer change their own profile. Before, the profile update rule let any signed-in user
  set their own role to "admin". That rule is removed. The app never updates profiles from the browser.
- Creating a profile row is now allowed only for admins (the self-insert option is removed).
- A new helper `admin_exists()` tells the login screen whether an administrator already exists.

2. Admin account creation
- The first sign-up on an empty database becomes the administrator (existing trigger, unchanged).
- Once any administrator exists, the admin sign-up form is hidden in the app and no sign-up can ever
  produce an administrator again. Admin accounts can only be created by an existing admin with the
  admin-only tools in the dashboard.

3. Security
- profiles: UPDATE policy "profiles_update_own" dropped; INSERT policy restricted to admins.
- New function public.admin_exists(): returns only a boolean, executable by anon and authenticated.
*/

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;

DROP POLICY IF EXISTS "profiles_admin_insert" ON public.profiles;
CREATE POLICY "profiles_admin_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

CREATE OR REPLACE FUNCTION public.admin_exists()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin');
$$;

REVOKE EXECUTE ON FUNCTION public.admin_exists() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_exists() TO anon, authenticated;
