-- migration_tote_drip.sql
-- Adds columns for the 2-hour pickup reminder and 3-nudge drip email system.
-- Run once in Supabase SQL Editor (Dashboard → SQL Editor → New query).

-- ── 1. New columns on tote_requests ──────────────────────────────────────────

ALTER TABLE tote_requests
  ADD COLUMN IF NOT EXISTS tote_delivered_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS followup_count       INTEGER     DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_followup_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reminder_2hr_sent    BOOLEAN     DEFAULT FALSE;

-- ── 2. pg_cron jobs ───────────────────────────────────────────────────────────
-- Requires pg_cron extension (enabled by default on Supabase paid plans).
-- If you get "extension not found", enable it in Dashboard → Database → Extensions.

-- 2a. 2-hour pickup reminder — runs every 15 minutes
SELECT cron.schedule(
  'tote-pickup-reminders',
  '*/15 * * * *',
  $$
  SELECT net.http_post(
    url     := 'https://vkfzeojkxfuehgtwysrn.supabase.co/functions/v1/tote-request',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body    := '{"action":"send_pickup_reminders"}'::jsonb
  ) AS request_id;
  $$
);

-- 2b. Daily drip nudge emails — runs every day at 2 PM UTC (10 AM ET)
SELECT cron.schedule(
  'tote-followup-nudges',
  '0 14 * * *',
  $$
  SELECT net.http_post(
    url     := 'https://vkfzeojkxfuehgtwysrn.supabase.co/functions/v1/tote-request',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body    := '{"action":"send_followup_nudges"}'::jsonb
  ) AS request_id;
  $$
);

-- ── Verify cron jobs were created ─────────────────────────────────────────────
-- SELECT jobname, schedule, command FROM cron.job;
