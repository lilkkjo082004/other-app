-- Other backend schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,
  email      TEXT UNIQUE NOT NULL,
  pw_hash    TEXT NOT NULL,
  pw_salt    TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Full session blob per user (profile, companions, messages, trial, prefs).
CREATE TABLE IF NOT EXISTS states (
  user_id    TEXT PRIMARY KEY,
  blob       TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Structured, long-term mood history (per companion, over time).
CREATE TABLE IF NOT EXISTS mood_events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      TEXT NOT NULL,
  companion_id TEXT,
  mood         TEXT NOT NULL,
  score        REAL,
  created_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mood_user ON mood_events (user_id, created_at);

-- Web Push subscriptions (one row per browser/device).
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint      TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  p256dh        TEXT NOT NULL,
  auth          TEXT NOT NULL,
  last_notified INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_push_user ON push_subscriptions (user_id);

-- Fixed-window rate limiting (per IP / per route). Rows self-heal as windows
-- roll over; an occasional sweep of stale rows is optional.
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,
  count        INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

-- Subscription entitlements (one row per user). tier 'free' | 'plus'. Written
-- by the billing webhook; read on /ai to pick the model server-side.
CREATE TABLE IF NOT EXISTS entitlements (
  user_id    TEXT PRIMARY KEY,
  tier       TEXT NOT NULL DEFAULT 'free',
  status     TEXT,
  provider   TEXT,
  expires_at INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

-- Calendar subscription feed tokens (one per user). The token gates the public
-- /calendar.ics feed URL that Apple/Google/Outlook subscribe to (webcal://).
CREATE TABLE IF NOT EXISTS cal_tokens (
  user_id    TEXT PRIMARY KEY,
  token      TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cal_token ON cal_tokens (token);

-- Push reminder dedup — one row per (device endpoint, reminder key) so the cron
-- never pushes the same calendar event / task reminder to a device twice.
CREATE TABLE IF NOT EXISTS reminder_sends (
  endpoint TEXT NOT NULL,
  rkey     TEXT NOT NULL,
  sent_at  INTEGER NOT NULL,
  PRIMARY KEY (endpoint, rkey)
);
CREATE INDEX IF NOT EXISTS idx_reminder_sent_at ON reminder_sends (sent_at);

-- AI spending (src/budget.js). Money is in micro-dollars.
-- Running totals: 'd:<day>', 'm:<month>', 'u:<caller>:<day>'. Includes amounts
-- reserved by calls still in progress.
CREATE TABLE IF NOT EXISTS ai_budget (
  period TEXT PRIMARY KEY,
  used   INTEGER NOT NULL DEFAULT 0
);

-- One row per paid call. Never holds message content.
CREATE TABLE IF NOT EXISTS ai_usage (
  id            TEXT PRIMARY KEY,
  ts            INTEGER NOT NULL,
  day           TEXT NOT NULL,
  month         TEXT NOT NULL,
  user_id       TEXT,
  companion_id  TEXT,
  model         TEXT NOT NULL,
  feature       TEXT NOT NULL,
  kind          TEXT NOT NULL,
  cost          INTEGER NOT NULL,
  status        TEXT NOT NULL,
  input_tokens  INTEGER NOT NULL DEFAULT 0,
  cached_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_month ON ai_usage (month, day);

-- Budget alerts: each level once per period; undelivered ones are retried.
CREATE TABLE IF NOT EXISTS ai_alerts (
  period    TEXT NOT NULL,
  level     INTEGER NOT NULL,
  ts        INTEGER NOT NULL,
  detail    TEXT,
  delivered TEXT,
  PRIMARY KEY (period, level)
);

-- Owner settings, changed from the owner page without a code change, and a
-- record of every change.
CREATE TABLE IF NOT EXISTS app_config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS app_config_log (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  key   TEXT NOT NULL,
  value TEXT NOT NULL,
  ts    INTEGER NOT NULL
);

-- Sessions from schema 2 on (private conversations kept apart). Deliberately a
-- NEW table: any older version of this server only knows `states`, so it can
-- neither read nor overwrite what is stored here. On an account's first schema 2
-- save, its row in `states` is encrypted into `state_backups` and removed.
CREATE TABLE IF NOT EXISTS states_v2 (
  user_id     TEXT PRIMARY KEY,
  blob        TEXT NOT NULL,
  rev         INTEGER NOT NULL,
  schema      INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  upgraded_at INTEGER NOT NULL,
  legacy_sha  TEXT
);

-- Pre-upgrade backups (src/backups.js): encrypted, recovery only.
CREATE TABLE IF NOT EXISTS state_backups (user_id TEXT PRIMARY KEY, data BLOB NOT NULL, sha TEXT NOT NULL, created_at INTEGER NOT NULL, checked_at INTEGER NOT NULL DEFAULT 0, ok INTEGER);

-- Database exports the owner has made and where each is kept.
CREATE TABLE IF NOT EXISTS backup_inventory (id TEXT PRIMARY KEY, made_at INTEGER NOT NULL, sha TEXT NOT NULL, location TEXT NOT NULL, deleted_at INTEGER);

-- One row per signed-in device. Deleting a row signs that device out.
CREATE TABLE IF NOT EXISTS sign_ins (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);

-- The date each person turns 18, locked (src/age.js). Not the birth date.
CREATE TABLE IF NOT EXISTS ages (user_id TEXT PRIMARY KEY, adult_on TEXT NOT NULL, updated_at INTEGER NOT NULL);

-- That somebody said or showed in a chat that they are under 18 (src/age.js): said or a hint, whether
-- it was put right, and the day. No words, no companion, no age. Outlasts a reset, not the account.
CREATE TABLE IF NOT EXISTS age_notes (user_id TEXT PRIMARY KEY, notes TEXT NOT NULL, updated_at INTEGER NOT NULL);

-- Billing events already handled, so none counts twice.
CREATE TABLE IF NOT EXISTS billing_events (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, event_ts INTEGER NOT NULL, seen_at INTEGER NOT NULL);

-- How the second safety check, and the check of plans before they are saved ('plans 2026-12'), are
-- doing (budget.js secondCheck): sums for a whole month. 'replies 2026-12' is the check of what companions say, and
-- 'replies harm 2026-12' how often that was the reason. No
-- person, chat, day or time in it, so it can't say whose message was ever in doubt.
CREATE TABLE IF NOT EXISTS second_checks (
  month TEXT PRIMARY KEY, calls INTEGER NOT NULL DEFAULT 0, danger INTEGER NOT NULL DEFAULT 0, clear INTEGER NOT NULL DEFAULT 0, unsure INTEGER NOT NULL DEFAULT 0,
  unreadable INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0, stopped INTEGER NOT NULL DEFAULT 0, cost INTEGER NOT NULL DEFAULT 0,
  ms INTEGER NOT NULL DEFAULT 0, under1 INTEGER NOT NULL DEFAULT 0, under3 INTEGER NOT NULL DEFAULT 0, under8 INTEGER NOT NULL DEFAULT 0, slower INTEGER NOT NULL DEFAULT 0
);

-- Messages people chose to report.
CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, user_id TEXT, ts INTEGER NOT NULL, reason TEXT NOT NULL, content TEXT NOT NULL, note TEXT, model TEXT);

CREATE INDEX IF NOT EXISTS idx_sign_ins_user ON sign_ins (user_id);

-- Emailed links (src/account.js). Only a hash of each is kept.
CREATE TABLE IF NOT EXISTS email_tokens (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, expires_at INTEGER NOT NULL);

-- Unfinished sign-ups and address changes (src/address.js), for 1 to 3 days.
CREATE TABLE IF NOT EXISTS email_requests (hash TEXT PRIMARY KEY, kind TEXT NOT NULL, user_id TEXT, email TEXT NOT NULL, pw_hash TEXT, pw_salt TEXT, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_email_requests_email ON email_requests (email);

-- Accounts whose email address is confirmed.
CREATE TABLE IF NOT EXISTS verified_emails (user_id TEXT PRIMARY KEY, at INTEGER NOT NULL);

-- Whether account emails went out. Never who to, or what link.
CREATE TABLE IF NOT EXISTS email_log (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, kind TEXT NOT NULL, result TEXT NOT NULL);

-- Random account ids whose data was erased, so a restored backup can be
-- cleaned again. Kept only as long as a backup could still hold them.
CREATE TABLE IF NOT EXISTS erasures (user_id TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, what));

-- Legal holds (src/holds.js). Off: both tables stay empty.
CREATE TABLE IF NOT EXISTS legal_holds (user_id TEXT PRIMARY KEY, reference TEXT NOT NULL, placed_at INTEGER NOT NULL, review_at INTEGER NOT NULL);

-- Encrypted copies set aside under a hold.
CREATE TABLE IF NOT EXISTS held_records (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, data BLOB NOT NULL, sha TEXT NOT NULL, ts INTEGER NOT NULL);
