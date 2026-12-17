-- Item 3: Reset sequences after go-live testing
-- Run this in Supabase SQL Editor BEFORE real donor operations begin.
-- This resets tote numbers, SKU counters, and tote sequence to start fresh at 1.

-- ── 1. Reset tote number sequence ──────────────────────────────────────────
-- Deletes all tote_number assignments and resets the counter to 0
-- so the next tote gets T-0001.
UPDATE totes SET tote_number = NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.sequences
    WHERE sequence_name = 'tote_number_seq'
  ) THEN
    ALTER SEQUENCE tote_number_seq RESTART WITH 1;
  END IF;
END $$;

-- ── 2. Reset SKU sequences ──────────────────────────────────────────────────
-- Resets all per-category SKU counters so the first real item gets
-- B-0001, C-0001, E-0001, etc.
-- Adjust table/column names below if your SKU counter lives elsewhere.

DO $$
DECLARE
  seq_name text;
BEGIN
  FOR seq_name IN
    SELECT sequence_name FROM information_schema.sequences
    WHERE sequence_name LIKE 'sku_%_seq'
  LOOP
    EXECUTE format('ALTER SEQUENCE %I RESTART WITH 1', seq_name);
  END LOOP;
END $$;

-- ── 3. (Optional) Delete all test donation_items and donations ──────────────
-- Uncomment ONLY if you want to wipe all test inventory data.
-- WARNING: this is irreversible.

-- DELETE FROM item_images;
-- DELETE FROM donation_items;
-- DELETE FROM donations;
-- DELETE FROM totes;
-- DELETE FROM donors WHERE participation_status = 'test'; -- adjust filter as needed
