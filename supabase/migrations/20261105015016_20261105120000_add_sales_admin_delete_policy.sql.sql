/*
# Add admin delete policy on sales table

## Purpose
The admin dashboard now includes a delete button on every sales row so admins
can remove erroneous entries. The sales table already had SELECT/INSERT/DELETE
policies scoped to the salon manager, plus a SELECT policy for admins, but
no admin DELETE policy existed. Without it, an admin deleting a sale fails
the RLS check.

## Changes
- `sales`: new DELETE policy `sales_delete_admin` allowing `is_admin()` to
  delete any sale.
- Drops the policy first to keep the migration idempotent.

## Security
- Only the `authenticated` role with `is_admin()` can use this DELETE path.
- Existing `sales_delete_own_salon` manager policy remains unchanged, so salon
  managers can still delete their own sales as before.
*/

DROP POLICY IF EXISTS "sales_delete_admin" ON sales;

CREATE POLICY "sales_delete_admin"
ON sales FOR DELETE
TO authenticated
USING (is_admin());
