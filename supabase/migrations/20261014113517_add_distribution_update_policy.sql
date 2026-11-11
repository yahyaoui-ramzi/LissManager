/*
# Add UPDATE policy for salon managers on distributions

Allows salon managers to update their own distributions (to confirm receipt).
*/
DROP POLICY IF EXISTS "distributions_manager_update_own" ON distributions;
CREATE POLICY "distributions_manager_update_own"
ON distributions FOR UPDATE
TO authenticated
USING (public.user_salon_id() = distributions.salon_id)
WITH CHECK (public.user_salon_id() = distributions.salon_id);
