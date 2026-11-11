/*
# Create product sales tracking

1. New table
- `sales`: one row per retail product sale recorded by a salon.
  - `id` (uuid, primary key)
  - `salon_id` (uuid, required) - salon where the sale happened
  - `product_name` (text, required) - retail product sold (e.g. "Liss and Go Shampoing")
  - `quantity` (integer, required, must be greater than 0) - number of units sold
  - `sold_at` (timestamptz, defaults to now) - when the sale happened
  - `recorded_by` (uuid, defaults to the signed-in user) - who recorded the sale

2. Security
- Row level security is enabled on `sales`.
- Admins can read all sales.
- Salon managers can read, add and delete sales for their own salon only.
- No update access is granted: a wrong entry is corrected by deleting and re-adding it.

3. Notes
- Existing tables are not modified.
- Product names are free text so the product list can change without a migration.
*/

CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  sold_at timestamptz NOT NULL DEFAULT now(),
  recorded_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_sales_salon_id ON sales(salon_id);
CREATE INDEX IF NOT EXISTS idx_sales_sold_at ON sales(sold_at);

ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON sales TO authenticated;

DROP POLICY IF EXISTS "sales_select_admin_or_own_salon" ON sales;
CREATE POLICY "sales_select_admin_or_own_salon" ON sales FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = sales.salon_id)
);

DROP POLICY IF EXISTS "sales_insert_own_salon" ON sales;
CREATE POLICY "sales_insert_own_salon" ON sales FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = sales.salon_id)
);

DROP POLICY IF EXISTS "sales_delete_own_salon" ON sales;
CREATE POLICY "sales_delete_own_salon" ON sales FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = sales.salon_id)
);
