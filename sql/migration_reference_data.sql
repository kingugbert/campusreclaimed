-- Reference retail prices + reference templates (weight). Run in dev, then prod.

-- Templates: weight and reference flag
ALTER TABLE item_templates ADD COLUMN IF NOT EXISTS weight_lbs NUMERIC;
ALTER TABLE item_templates ADD COLUMN IF NOT EXISTS is_reference BOOLEAN NOT NULL DEFAULT false;

-- Admins may edit templates (size/weight). Created only if missing; an existing policy is left untouched.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'item_templates' AND policyname = 'Admins can update templates') THEN
    CREATE POLICY "Admins can update templates" ON item_templates FOR UPDATE TO authenticated
      USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  END IF;
END $$;

-- Imported retail price list
CREATE TABLE IF NOT EXISTS reference_prices (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  subcategory TEXT,
  brand       TEXT,
  price       NUMERIC NOT NULL CHECK (price > 0),
  source      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reference_prices_category_idx ON reference_prices (lower(category));

ALTER TABLE reference_prices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff can read reference prices" ON reference_prices;
DROP POLICY IF EXISTS "Admins can add reference prices" ON reference_prices;
DROP POLICY IF EXISTS "Admins can delete reference prices" ON reference_prices;
CREATE POLICY "Staff can read reference prices" ON reference_prices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can add reference prices" ON reference_prices FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
CREATE POLICY "Admins can delete reference prices" ON reference_prices FOR DELETE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
