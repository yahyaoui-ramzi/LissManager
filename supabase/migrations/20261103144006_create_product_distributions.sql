/*
# Distribution des produits de vente aux salons

1. New Tables
- `product_distributions`: une ligne par distribution d'un produit de vente (shampoing, sérum, etc.) à un salon.
  - `id` (uuid, clé primaire)
  - `salon_id` (uuid, salon destinataire)
  - `product_name` (text, doit faire partie de la liste des produits de vente)
  - `quantity` (integer, nombre d'unités, strictement positif)
  - `distribution_date` (date, date de réception prévue)
  - `distributed_at` (timestamptz, moment de l'enregistrement)
  - `distributed_by` (uuid, administrateur ayant fait la distribution)
  - `received` (boolean, le salon a confirmé la réception)
  - `received_by_name` (text, nom de la personne ayant confirmé)
  - `received_at` (timestamptz, date de confirmation)

2. Security
- Row level security enabled on `product_distributions`.
- Administrators can read, add and delete distributions for any salon.
- Salon managers can read distributions for their own salon only.
- Salon managers can only update the reception fields (received, received_by_name, received_at), and only on their own salon's rows.
- Grants are limited to the `authenticated` role; no access for anonymous visitors.

3. Notes
- Keratin bottles stay in the existing `distributions` table; this table is only for retail products.
- Product names are checked by the database against the list of retail products.
*/

CREATE TABLE IF NOT EXISTS product_distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id),
  product_name text NOT NULL CHECK (product_name IN (
    'Liss and Go Shampoing',
    'Liss and Go Conditionneur',
    'Liss and Go Sérum',
    'Liss and Go Primer',
    'Tanino Sérum E',
    'TT Protéine',
    'Shampoing Shot',
    'Masque Shot'
  )),
  quantity integer NOT NULL CHECK (quantity > 0),
  distribution_date date NOT NULL DEFAULT CURRENT_DATE,
  distributed_at timestamptz NOT NULL DEFAULT now(),
  distributed_by uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  received boolean NOT NULL DEFAULT false,
  received_by_name text,
  received_at timestamptz
);

CREATE INDEX IF NOT EXISTS product_distributions_salon_id_idx ON product_distributions (salon_id);

ALTER TABLE product_distributions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON product_distributions TO authenticated;
GRANT UPDATE (received, received_by_name, received_at) ON product_distributions TO authenticated;

DROP POLICY IF EXISTS "product_distributions_select_admin" ON product_distributions;
CREATE POLICY "product_distributions_select_admin" ON product_distributions FOR SELECT
  TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "product_distributions_select_manager" ON product_distributions;
CREATE POLICY "product_distributions_select_manager" ON product_distributions FOR SELECT
  TO authenticated USING (user_salon_id() = salon_id);

DROP POLICY IF EXISTS "product_distributions_insert_admin" ON product_distributions;
CREATE POLICY "product_distributions_insert_admin" ON product_distributions FOR INSERT
  TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "product_distributions_update_manager_receipt" ON product_distributions;
CREATE POLICY "product_distributions_update_manager_receipt" ON product_distributions FOR UPDATE
  TO authenticated USING (user_salon_id() = salon_id) WITH CHECK (user_salon_id() = salon_id);

DROP POLICY IF EXISTS "product_distributions_delete_admin" ON product_distributions;
CREATE POLICY "product_distributions_delete_admin" ON product_distributions FOR DELETE
  TO authenticated USING (is_admin());
