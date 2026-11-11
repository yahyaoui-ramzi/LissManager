/*
# Add product name and distribution date to distributions table

## Changes
1. Add `product_name` column (text) — name of the keratin product (e.g. "Liss and go", "Tanino")
2. Add `distribution_date` column (date) — the date the salon received the products
3. Backfill existing rows with defaults, then set NOT NULL
*/

ALTER TABLE distributions ADD COLUMN IF NOT EXISTS product_name text;
ALTER TABLE distributions ADD COLUMN IF NOT EXISTS distribution_date date;

UPDATE distributions SET product_name = 'Non spécifié' WHERE product_name IS NULL;
UPDATE distributions SET distribution_date = CURRENT_DATE WHERE distribution_date IS NULL;

ALTER TABLE distributions ALTER COLUMN product_name SET NOT NULL;
ALTER TABLE distributions ALTER COLUMN distribution_date SET NOT NULL;
