/*
# Ajouter le produit kératine à chaque consommation

1. Modified Tables
- `consumptions`: nouvelle colonne `product_name` (text, facultative).
  - Indique quelle bouteille de kératine a été utilisée pour la consommation.
  - Les consommations existantes restent sans produit (valeur vide).

2. Security
- Aucun changement de politique ni de droit d'accès : la colonne hérite des règles existantes de la table.

3. Important notes
- La base refuse toute valeur hors de la liste des produits kératine.
- Les anciennes consommations sont conservées telles quelles.
*/

ALTER TABLE consumptions ADD COLUMN IF NOT EXISTS product_name text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'consumptions_product_name_check'
  ) THEN
    ALTER TABLE consumptions ADD CONSTRAINT consumptions_product_name_check CHECK (product_name IS NULL OR product_name IN (
      'Liss and Go Kératin',
      'Liss and Go Caviar',
      'Protéine Tanino',
      'THERMOPLASTIA',
      'LUMIÈRE',
      'NANOLIFTING'
    ));
  END IF;
END $$;
