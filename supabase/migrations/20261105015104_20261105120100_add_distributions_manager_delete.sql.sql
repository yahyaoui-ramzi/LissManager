/*
# Add manager delete policy on distributions table

## Purpose
Salon managers requested a delete button on their "Produits reçus" table so
they can remove erroneous distribution records.

## Changes
- `distributions`: new DELETE policy `distributions_manager_delete_own`
  allowing a salon manager to delete distributions for their own salon
  (user_salon_id() = salon_id).
- Drops the policy first to keep the migration idempotent.

## Security
- Only the `authenticated` role whose `user_salon_id()` matches the
  distribution's `salon_id` can delete. Admins already have DELETE via
  `distributions_admin_all`.
*/

DROP POLICY IF EXISTS "distributions_manager_delete_own" ON distributions;

CREATE POLICY "distributions_manager_delete_own"
ON distributions FOR DELETE
TO authenticated
USING (user_salon_id() = salon_id);
