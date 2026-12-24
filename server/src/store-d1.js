// Cloudflare D1-backed Store. Same async surface as the in-memory store.

// Tables added AFTER the original deploy. CI ships worker code but its token
// can't run D1 migrations, so these can be missing in prod until a migration
// runs. Creating them through the D1 *binding* (below) needs no API-token
// permission, so the features that use them self-heal. Idempotent; the module
// flag makes it run at most once per isolate. Must exactly match schema.sql.
let schemaReady = false;
const LATE_TABLES = [
  "CREATE TABLE IF NOT EXISTS entitlements (user_id TEXT PRIMARY KEY, tier TEXT NOT NULL DEFAULT 'free', status TEXT, provider TEXT, expires_at INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)",
  'CREATE TABLE IF NOT EXISTS cal_tokens (user_id TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS reminder_sends (endpoint TEXT NOT NULL, rkey TEXT NOT NULL, sent_at INTEGER NOT NULL, PRIMARY KEY (endpoint, rkey))',
  'CREATE TABLE IF NOT EXISTS ai_budget (period TEXT PRIMARY KEY, used INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS ai_usage (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, day TEXT NOT NULL, month TEXT NOT NULL, user_id TEXT, companion_id TEXT, model TEXT NOT NULL, feature TEXT NOT NULL, kind TEXT NOT NULL, cost INTEGER NOT NULL, status TEXT NOT NULL, input_tokens INTEGER NOT NULL DEFAULT 0, cached_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS idx_ai_usage_month ON ai_usage (month, day)',
  'CREATE TABLE IF NOT EXISTS ai_alerts (period TEXT NOT NULL, level INTEGER NOT NULL, ts INTEGER NOT NULL, detail TEXT, delivered TEXT, PRIMARY KEY (period, level))',
  'CREATE TABLE IF NOT EXISTS app_config (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS app_config_log (id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL, value TEXT NOT NULL, ts INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS states_v2 (user_id TEXT PRIMARY KEY, blob TEXT NOT NULL, rev INTEGER NOT NULL, schema INTEGER NOT NULL, updated_at INTEGER NOT NULL, upgraded_at INTEGER NOT NULL, legacy_sha TEXT)',
];

export function d1Store(DB) {
  return {
    // Create the late-added tables if they're missing. Called once per isolate
    // on the request path (handle) and the cron path (scheduled) so a not-yet-
    // migrated table can never silently break entitlements / calendar / reminders.
    async ensureSchema() {
      if (schemaReady || !DB) return;
      for (const ddl of LATE_TABLES) await DB.prepare(ddl).run();
      schemaReady = true;
    },
    async getUserByEmail(email) {
      return await DB.prepare('SELECT id, email, pw_hash, pw_salt FROM users WHERE email = ?').bind(email).first();
    },
    async setCalToken(uid, token) {
      await DB.prepare(
        'INSERT INTO cal_tokens (user_id, token, created_at) VALUES (?, ?, ?) ' +
        'ON CONFLICT(user_id) DO UPDATE SET token = excluded.token'
      ).bind(uid, token, Date.now()).run();
    },
    async getCalToken(uid) {
      const r = await DB.prepare('SELECT token FROM cal_tokens WHERE user_id = ?').bind(uid).first();
      return r ? r.token : null;
    },
    async getUserIdByCalToken(token) {
      const r = await DB.prepare('SELECT user_id FROM cal_tokens WHERE token = ?').bind(token).first();
      return r ? r.user_id : null;
    },
    async createUser(email, hash, salt) {
      const id = 'u_' + crypto.randomUUID();
      await DB.prepare('INSERT INTO users (id, email, pw_hash, pw_salt, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(id, email, hash, salt, Date.now()).run();
      return { id, email };
    },
    // The current session: schema 2+ if the account has been upgraded, else the
    // original row (rev 0). See state.js for the rules.
    async getState(uid) {
      const r = await DB.prepare('SELECT blob, rev, schema, updated_at FROM states_v2 WHERE user_id = ?').bind(uid).first();
      return r || await this.getLegacyState(uid);
    },
    async getLegacyState(uid) {
      const r = await DB.prepare('SELECT blob, updated_at FROM states WHERE user_id = ?').bind(uid).first();
      return r ? { blob: r.blob, rev: 0, schema: 1, updated_at: r.updated_at } : null;
    },
    // Each write is a single conditional statement, so a stale writer can't win a
    // race. Returns the new revision, or null if the copy has moved on.
    async writeState(uid, blob, { schema, rev, legacyAt, legacySha }) {
      const now = Date.now();
      const r = rev > 0
        ? await DB.prepare('UPDATE states_v2 SET blob = ?, rev = rev + 1, schema = ?, updated_at = ? WHERE user_id = ? AND rev = ? AND schema <= ?').bind(blob, schema, now, uid, rev, schema).run()
        : await DB.prepare('INSERT INTO states_v2 (user_id, blob, rev, schema, updated_at, upgraded_at, legacy_sha) SELECT ?, ?, 1, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM states_v2 WHERE user_id = ?) AND COALESCE((SELECT updated_at FROM states WHERE user_id = ?), 0) = ?')
          .bind(uid, blob, schema, now, now, legacySha || null, uid, uid, legacyAt || 0).run();
      return r.meta.changes === 1 ? rev + 1 : null;
    },
    // Outdated apps may keep saving only until the account is upgraded.
    async writeLegacyState(uid, blob) {
      const r = await DB.prepare(
        'INSERT INTO states (user_id, blob, updated_at) SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM states_v2 WHERE user_id = ?) ' +
        'ON CONFLICT(user_id) DO UPDATE SET blob = excluded.blob, updated_at = MAX(excluded.updated_at, states.updated_at + 1)'
      ).bind(uid, blob, Date.now(), uid).run();
      return r.meta.changes === 1;
    },
    async dropLegacyState(uid) {
      await DB.prepare('DELETE FROM states WHERE user_id = ? AND EXISTS (SELECT 1 FROM states_v2 WHERE user_id = ?)').bind(uid, uid).run();
    },
    // Erase the session but remember that the account is upgraded, so an
    // outdated device can't quietly put old data back.
    async clearState(uid, schema) {
      const now = Date.now();
      await DB.batch([
        DB.prepare("INSERT INTO states_v2 (user_id, blob, rev, schema, updated_at, upgraded_at) VALUES (?, 'null', 1, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET blob = 'null', rev = states_v2.rev + 1, updated_at = excluded.updated_at, legacy_sha = NULL").bind(uid, schema, now, now),
        DB.prepare('DELETE FROM states WHERE user_id = ?').bind(uid),
      ]);
    },
    async stateCounts() {
      const one = async (sql) => (await DB.prepare(sql).first())?.n || 0;
      return {
        upgraded: await one('SELECT COUNT(*) AS n FROM states_v2'),
        waiting: await one('SELECT COUNT(*) AS n FROM states WHERE user_id NOT IN (SELECT user_id FROM states_v2)'),
        backups: await one('SELECT COUNT(*) AS n FROM states WHERE user_id IN (SELECT user_id FROM states_v2)'),
      };
    },
    async legacyBackups(after, limit) {
      return (await DB.prepare('SELECT s.user_id, s.blob, v.legacy_sha FROM states s JOIN states_v2 v ON v.user_id = s.user_id WHERE s.user_id > ? ORDER BY s.user_id LIMIT ?').bind(after, limit).all()).results || [];
    },
    async addMood(uid, companionId, mood, score) {
      await DB.prepare('INSERT INTO mood_events (user_id, companion_id, mood, score, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(uid, companionId || null, mood, score ?? null, Date.now()).run();
    },
    async moodSummary(uid) {
      const counts = (await DB.prepare('SELECT mood, COUNT(*) AS n FROM mood_events WHERE user_id = ? GROUP BY mood').bind(uid).all()).results || [];
      const recent = (await DB.prepare('SELECT mood, created_at FROM mood_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').bind(uid).all()).results || [];
      return { counts, recent };
    },
    async savePushSub(uid, sub) {
      await DB.prepare(
        'INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth, last_notified) VALUES (?, ?, ?, ?, 0) ' +
        'ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth'
      ).bind(sub.endpoint, uid, sub.keys.p256dh, sub.keys.auth).run();
    },
    async deletePushSub(uid, endpoint) {
      await DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?').bind(endpoint, uid).run();
    },
    async listPushSubs() {
      return (await DB.prepare('SELECT user_id, endpoint, p256dh, auth, last_notified FROM push_subscriptions').all()).results || [];
    },
    async listPushSubsForUser(uid) {
      return (await DB.prepare('SELECT user_id, endpoint, p256dh, auth, last_notified FROM push_subscriptions WHERE user_id = ?').bind(uid).all()).results || [];
    },
    async setNotified(endpoint, ts) {
      await DB.prepare('UPDATE push_subscriptions SET last_notified = ? WHERE endpoint = ?').bind(ts, endpoint).run();
    },
    async reminderSent(endpoint, key) {
      const r = await DB.prepare('SELECT 1 FROM reminder_sends WHERE endpoint = ? AND rkey = ?').bind(endpoint, key).first();
      return !!r;
    },
    async markReminderSent(endpoint, key, ts) {
      await DB.prepare(
        'INSERT INTO reminder_sends (endpoint, rkey, sent_at) VALUES (?, ?, ?) ' +
        'ON CONFLICT(endpoint, rkey) DO UPDATE SET sent_at = excluded.sent_at',
      ).bind(endpoint, key, ts).run();
    },
    async deleteAccount(uid) {
      await DB.batch([
        DB.prepare('DELETE FROM reminder_sends WHERE endpoint IN (SELECT endpoint FROM push_subscriptions WHERE user_id = ?)').bind(uid),
        DB.prepare('DELETE FROM cal_tokens WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM push_subscriptions WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM mood_events WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM states WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM states_v2 WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM entitlements WHERE user_id = ?').bind(uid),
        // Totals must stay right, so costs are kept but no longer tied to anyone.
        DB.prepare('UPDATE ai_usage SET user_id = NULL, companion_id = NULL WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM users WHERE id = ?').bind(uid),
      ]);
    },
    // ── AI budget (see budget.js) ──
    async getConfig() {
      const rows = (await DB.prepare('SELECT key, value FROM app_config').all()).results || [];
      return Object.fromEntries(rows.map((r) => [r.key, r.value]));
    },
    async setConfig(values) {
      const ts = Date.now();
      await DB.batch(Object.entries(values).flatMap(([k, v]) => [
        DB.prepare('INSERT INTO app_config (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at').bind(k, String(v), ts),
        DB.prepare('INSERT INTO app_config_log (key, value, ts) VALUES (?, ?, ?)').bind(k, String(v), ts),
      ]));
    },
    // All or nothing: one UPDATE raises every total, and only if every one of
    // them stays within its limit. D1 runs statements one at a time, so two
    // requests can never both claim the last of the budget.
    async budgetReserve(checks, row) {
      const keys = checks.map((c) => c.period);
      const marks = keys.map(() => '?').join(', ');
      const conds = checks.map(() => '(SELECT used FROM ai_budget WHERE period = ?) + ? <= ?').join(' AND ');
      const out = await DB.batch([
        ...keys.map((k) => DB.prepare('INSERT OR IGNORE INTO ai_budget (period, used) VALUES (?, 0)').bind(k)),
        DB.prepare(`UPDATE ai_budget SET used = used + ? WHERE period IN (${marks}) AND ${conds}`)
          .bind(row.cost, ...keys, ...checks.flatMap((c) => [c.period, row.cost, c.limit])),
      ]);
      if (out[out.length - 1].meta.changes !== keys.length) return false;
      await DB.prepare("INSERT INTO ai_usage (id, ts, day, month, user_id, companion_id, model, feature, kind, cost, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'reserved')")
        .bind(row.id, row.ts, row.day, row.month, row.user_id, row.companion_id, row.model, row.feature, row.kind, row.cost).run();
      return true;
    },
    // Safe to call twice: only a row still marked 'reserved' changes anything.
    async budgetSettle(res, cost, u, status) {
      const marks = res.periods.map(() => '?').join(', ');
      await DB.batch([
        DB.prepare(`UPDATE ai_budget SET used = used + ? WHERE period IN (${marks}) AND EXISTS (SELECT 1 FROM ai_usage WHERE id = ? AND status = 'reserved')`).bind(cost - res.cost, ...res.periods, res.id),
        DB.prepare("UPDATE ai_usage SET cost = ?, status = ?, input_tokens = ?, cached_tokens = ?, output_tokens = ? WHERE id = ? AND status = 'reserved'")
          .bind(cost, status, (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0), u.cache_read_input_tokens || 0, u.output_tokens || 0, res.id),
      ]);
    },
    async budgetUsed(periods) {
      const rows = (await DB.prepare(`SELECT period, used FROM ai_budget WHERE period IN (${periods.map(() => '?').join(', ')})`).bind(...periods).all()).results || [];
      return Object.fromEntries(rows.map((r) => [r.period, r.used]));
    },
    async budgetPrune(beforeDay, beforeTs) {
      await DB.batch([
        DB.prepare("DELETE FROM ai_budget WHERE period LIKE 'u:%' AND substr(period, -10) < ?").bind(beforeDay),
        DB.prepare('DELETE FROM ai_usage WHERE ts < ?').bind(beforeTs),
      ]);
    },
    async alertClaim(period, level, ts, detail) {
      const r = await DB.prepare('INSERT OR IGNORE INTO ai_alerts (period, level, ts, detail) VALUES (?, ?, ?, ?)').bind(period, level, ts, detail).run();
      return r.meta.changes === 1;
    },
    async alertsPending() {
      return (await DB.prepare('SELECT period, level, detail FROM ai_alerts WHERE delivered IS NULL AND ts > ? ORDER BY ts, level').bind(Date.now() - 2 * 86400000).all()).results || [];
    },
    async alertDelivered(period, level, via) {
      await DB.prepare('UPDATE ai_alerts SET delivered = ? WHERE period = ? AND level = ?').bind(via, period, level).run();
    },
    async alertsClear(periods) {
      await DB.batch(periods.map((p) => DB.prepare('DELETE FROM ai_alerts WHERE period = ?').bind(p)));
    },
    async usageReport(day, month) {
      const all = async (sql, ...args) => (await DB.prepare(sql).bind(...args).all()).results || [];
      const by = (col, extra = '') => all(`SELECT ${col} AS name, COUNT(*) AS calls, SUM(cost) AS cost, SUM(input_tokens) AS input_tokens, SUM(cached_tokens) AS cached_tokens, SUM(output_tokens) AS output_tokens FROM ai_usage WHERE month = ? ${extra} GROUP BY ${col} ORDER BY cost DESC LIMIT 20`, month);
      return {
        by_model: await by('model'), by_feature: await by('feature'), by_kind: await by('kind'),
        by_account: await by('user_id'), by_companion: await by('companion_id', 'AND companion_id IS NOT NULL'),
        by_day: await all('SELECT day AS name, COUNT(*) AS calls, SUM(cost) AS cost FROM ai_usage WHERE ts > ? GROUP BY day ORDER BY day DESC LIMIT 31', Date.now() - 32 * 86400000),
        by_month: await all('SELECT month AS name, COUNT(*) AS calls, SUM(cost) AS cost FROM ai_usage GROUP BY month ORDER BY month DESC LIMIT 13'),
        alerts: await all('SELECT period, level, ts, detail, delivered FROM ai_alerts ORDER BY ts DESC LIMIT 20'),
        changes: await all('SELECT key, value, ts FROM app_config_log ORDER BY id DESC LIMIT 20'),
      };
    },
    async getEntitlement(uid) {
      return await DB.prepare('SELECT user_id, tier, status, provider, expires_at FROM entitlements WHERE user_id = ?').bind(uid).first();
    },
    async setEntitlement(uid, e) {
      await DB.prepare(
        'INSERT INTO entitlements (user_id, tier, status, provider, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ' +
        'ON CONFLICT(user_id) DO UPDATE SET tier = excluded.tier, status = excluded.status, provider = excluded.provider, expires_at = excluded.expires_at, updated_at = excluded.updated_at'
      ).bind(uid, e.tier || 'free', e.status || null, e.provider || null, e.expires_at || 0, Date.now()).run();
    },
    // Atomic fixed-window counter (upsert resets the window when it has elapsed).
    async rateLimit(key, limit, windowMs) {
      const now = Date.now();
      const row = await DB.prepare(
        `INSERT INTO rate_limits (key, count, window_start) VALUES (?1, 1, ?2)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN rate_limits.window_start <= ?2 - ?3 THEN 1 ELSE rate_limits.count + 1 END,
           window_start = CASE WHEN rate_limits.window_start <= ?2 - ?3 THEN ?2 ELSE rate_limits.window_start END
         RETURNING count, window_start`
      ).bind(key, now, windowMs).first();
      const count = row?.count ?? 1;
      const windowStart = row?.window_start ?? now;
      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
        retryAfter: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)),
      };
    },
  };
}
