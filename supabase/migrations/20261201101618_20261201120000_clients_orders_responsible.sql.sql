/*
# Client loyalty, salon product orders, and consumption responsible name

1. Modified Tables
- `consumptions`: new nullable column `responsible_name` (text) — name of the salon
  manager who handled the client during the session.

2. New Tables
- `clients` — clients registered by each salon to track loyalty.
  - `id` (uuid, primary key)
  - `salon_id` (uuid, not null, references salons)
  - `name` (text, not null) — client full name
  - `phone` (text, nullable) — optional contact number
  - `gifts_given` (integer, not null, default 0) — how many loyalty gifts already offered
  - `created_at` (timestamp)
  - UNIQUE (salon_id, name) to prevent duplicates per salon.
- `product_orders` — orders placed by salons when they run out of keratin or retail products.
  - `id` (uuid, primary key)
  - `salon_id` (uuid, not null, references salons)
  - `product_type` (text: 'keratin' | 'sale')
  - `product_name` (text, not null)
  - `quantity` (integer, not null, > 0)
  - `status` (text: 'pending' | 'delivered' | 'cancelled', default 'pending')
  - `created_at`, `updated_at` (timestamps)

3. Security
- Enable RLS on `clients` and `product_orders`.
- Grant SELECT/INSERT/UPDATE/DELETE to `authenticated` only.
- Managers can read/write rows of their own salon (membership check via profiles.salon_id).
- Admin (public.is_admin()) has full access; DELETE on both tables is admin-only.
- Policies dropped first so the migration is idempotent.

4. Notes
- Loyalty is computed in the app: a client is "fidèle" after LOYALTY_THRESHOLD
  recorded sessions since their last gift.
*/

ALTER TABLE consumptions ADD COLUMN IF NOT EXISTS responsible_name text;

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text,
  gifts_given integer NOT NULL DEFAULT 0 CHECK (gifts_given >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (salon_id, name)
);

CREATE TABLE IF NOT EXISTS product_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  product_type text NOT NULL CHECK (product_type IN ('keratin','sale')),
  product_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','delivered','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clients_salon ON clients(salon_id);
CREATE INDEX IF NOT EXISTS idx_product_orders_salon ON product_orders(salon_id);
CREATE INDEX IF NOT EXISTS idx_product_orders_status ON product_orders(status);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_orders ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON clients TO authenticated;
GRANT SELECT, INSERT ON product_orders TO authenticated;
GRANT DELETE ON clients TO authenticated;
GRANT DELETE ON product_orders TO authenticated;

-- ── clients policies ──
DROP POLICY IF EXISTS "clients_select_own_salon_or_admin" ON clients;
CREATE POLICY "clients_select_own_salon_or_admin"
ON clients FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = clients.salon_id)
);

DROP POLICY IF EXISTS "clients_insert_own_salon_or_admin" ON clients;
CREATE POLICY "clients_insert_own_salon_or_admin"
ON clients FOR INSERT
TO authenticated
WITH CHECK (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = clients.salon_id)
);

DROP POLICY IF EXISTS "clients_update_own_salon_or_admin" ON clients;
CREATE POLICY "clients_update_own_salon_or_admin"
ON clients FOR UPDATE
TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = clients.salon_id)
)
WITH CHECK (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = clients.salon_id)
);

DROP POLICY IF EXISTS "clients_admin_delete" ON clients;
CREATE POLICY "clients_admin_delete"
ON clients FOR DELETE
TO authenticated
USING (public.is_admin());

-- ── product_orders policies ──
DROP POLICY IF EXISTS "product_orders_select_own_salon_or_admin" ON product_orders;
CREATE POLICY "product_orders_select_own_salon_or_admin"
ON product_orders FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = product_orders.salon_id)
);

DROP POLICY IF EXISTS "product_orders_insert_own_salon_or_admin" ON product_orders;
CREATE POLICY "product_orders_insert_own_salon_or_admin"
ON product_orders FOR INSERT
TO authenticated
WITH CHECK (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = product_orders.salon_id)
);

DROP POLICY IF EXISTS "product_orders_update_own_salon_or_admin" ON product_orders;
CREATE POLICY "product_orders_update_own_salon_or_admin"
ON product_orders FOR UPDATE
TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = product_orders.salon_id)
)
WITH CHECK (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.salon_id = product_orders.salon_id)
);

DROP POLICY IF EXISTS "product_orders_admin_delete" ON product_orders;
CREATE POLICY "product_orders_admin_delete"
ON product_orders FOR DELETE
TO authenticated
USING (public.is_admin());
