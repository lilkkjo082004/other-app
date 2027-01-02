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
  'CREATE TABLE IF NOT EXISTS state_backups (user_id TEXT PRIMARY KEY, data BLOB NOT NULL, sha TEXT NOT NULL, created_at INTEGER NOT NULL, checked_at INTEGER NOT NULL DEFAULT 0, ok INTEGER)',
  'CREATE TABLE IF NOT EXISTS backup_inventory (id TEXT PRIMARY KEY, made_at INTEGER NOT NULL, sha TEXT NOT NULL, location TEXT NOT NULL, deleted_at INTEGER)',
  'CREATE TABLE IF NOT EXISTS sign_ins (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ages (user_id TEXT PRIMARY KEY, adult_on TEXT NOT NULL, updated_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS age_notes (user_id TEXT PRIMARY KEY, notes TEXT NOT NULL, updated_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS billing_events (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, event_ts INTEGER NOT NULL, seen_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, user_id TEXT, ts INTEGER NOT NULL, reason TEXT NOT NULL, content TEXT NOT NULL, note TEXT, model TEXT)',
  'CREATE INDEX IF NOT EXISTS idx_sign_ins_user ON sign_ins (user_id)',
  'CREATE TABLE IF NOT EXISTS email_tokens (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, expires_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS email_requests (hash TEXT PRIMARY KEY, kind TEXT NOT NULL, user_id TEXT, email TEXT NOT NULL, pw_hash TEXT, pw_salt TEXT, expires_at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_email_requests_email ON email_requests (email)',
  'CREATE TABLE IF NOT EXISTS verified_emails (user_id TEXT PRIMARY KEY, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS email_log (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, kind TEXT NOT NULL, result TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS erasures (user_id TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, what))',
  'CREATE TABLE IF NOT EXISTS legal_holds (user_id TEXT PRIMARY KEY, reference TEXT NOT NULL, placed_at INTEGER NOT NULL, review_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS held_records (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, data BLOB NOT NULL, sha TEXT NOT NULL, ts INTEGER NOT NULL)',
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
    async getUserById(uid) { return await DB.prepare('SELECT id, email, pw_hash, pw_salt, created_at FROM users WHERE id = ?').bind(uid).first(); },
    // A new password ends every sign-in and every emailed link, all together.
    async setPassword(uid, hash, salt) {
      const now = Date.now();
      await DB.batch([
        DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ? WHERE id = ?').bind(hash, salt, uid),
        DB.prepare('DELETE FROM email_tokens WHERE user_id = ?').bind(uid),
        DB.prepare("DELETE FROM email_requests WHERE user_id = ? AND kind = 'move'").bind(uid),   // an undo link must survive this
        DB.prepare('DELETE FROM sign_ins WHERE user_id = ?').bind(uid),
        DB.prepare("INSERT INTO sign_ins (id, user_id, created_at, expires_at) VALUES ('cut:' || ?, ?, ?, ?)").bind(uid, uid, now, now + 40 * 86400000),
      ]);
    },
    async addEmailToken(hash, uid, kind, expires) { await DB.prepare('INSERT INTO email_tokens (hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)').bind(hash, uid, kind, expires).run(); },
    // Reads and removes in one statement: a link works once.
    async useEmailToken(hash, kind, now) { return (await DB.prepare('DELETE FROM email_tokens WHERE hash = ? AND kind = ? AND expires_at > ? RETURNING user_id').bind(hash, kind, now).first())?.user_id || null; },
    // ── Unfinished sign-ups and address changes (address.js) ──
    async addRequest(r) { await DB.prepare('INSERT INTO email_requests (hash, kind, user_id, email, pw_hash, pw_salt, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(r.hash, r.kind, r.user_id, r.email, r.pw_hash, r.pw_salt, r.expires_at).run(); },
    async getRequest(hash, kind, now) { return await DB.prepare('SELECT * FROM email_requests WHERE hash = ? AND kind = ? AND expires_at > ?').bind(hash, kind, now).first(); },
    async takeRequest(hash, kind, now) { return await DB.prepare('DELETE FROM email_requests WHERE hash = ? AND kind = ? AND expires_at > ? RETURNING *').bind(hash, kind, now).first(); },
    async dropSignups(email) { await DB.prepare("DELETE FROM email_requests WHERE email = ? AND kind = 'finish'").bind(email).run(); },
    async dropMoves(uid) { await DB.prepare("DELETE FROM email_requests WHERE user_id = ? AND kind = 'move'").bind(uid).run(); },
    async dropUndos(uid, from) { await DB.prepare("DELETE FROM email_requests WHERE user_id = ? AND kind = 'undo' AND expires_at >= ?").bind(uid, from).run(); },
    // An address someone may still take back isn't free for anyone else.
    async emailFree(email, uid = '') {
      return !(await DB.prepare("SELECT 1 AS x FROM users WHERE email = ?1 UNION SELECT 1 FROM email_requests WHERE email = ?1 AND kind = 'undo' AND expires_at > ?2 AND user_id <> ?3").bind(email, Date.now(), uid).first());
    },
    // A new address ends every sign-in and every link sent to the old one.
    async moveEmail(uid, email) {
      const now = Date.now(), moved = '(SELECT email FROM users WHERE id = ?) = ?';
      const out = await DB.batch([
        DB.prepare('UPDATE OR IGNORE users SET email = ? WHERE id = ?').bind(email, uid),
        ...['email_tokens', 'sign_ins', 'verified_emails'].map((t) => DB.prepare(`DELETE FROM ${t} WHERE user_id = ? AND ${moved}`).bind(uid, uid, email)),
        DB.prepare(`DELETE FROM email_requests WHERE user_id = ? AND kind = 'move' AND ${moved}`).bind(uid, uid, email),
        DB.prepare(`INSERT INTO sign_ins (id, user_id, created_at, expires_at) SELECT 'cut:' || ?, ?, ?, ? WHERE ${moved}`).bind(uid, uid, now, now + 40 * 86400000, uid, email),
      ]);
      return out[0].meta.changes === 1;
    },
    async setVerified(uid) { await DB.prepare('INSERT OR IGNORE INTO verified_emails (user_id, at) VALUES (?, ?)').bind(uid, Date.now()).run(); },
    async isVerified(uid) { return !!(await DB.prepare('SELECT 1 AS x FROM verified_emails WHERE user_id = ?').bind(uid).first()); },
    async logEmail(id, kind, result) { await DB.prepare('INSERT INTO email_log (id, ts, kind, result) VALUES (?, ?, ?, ?)').bind(id, Date.now(), kind, String(result).slice(0, 80)).run(); },
    async emailReport(since) { return (await DB.prepare("SELECT kind, result, COUNT(*) AS n FROM email_log WHERE ts > ? GROUP BY kind, result ORDER BY n DESC").bind(since).all()).results || []; },
    // ── Erasure and legal holds ──
    async listErasures() { return (await DB.prepare('SELECT user_id, what, at FROM erasures ORDER BY at').all()).results || []; },
    async getHold(uid) { return await DB.prepare('SELECT user_id FROM legal_holds WHERE user_id = ?').bind(uid).first(); },
    async setHold(h) { await DB.prepare('INSERT INTO legal_holds (user_id, reference, placed_at, review_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET reference = excluded.reference, review_at = excluded.review_at').bind(h.user_id, h.reference, h.placed_at, h.review_at).run(); },
    async addHeld(r) { await DB.prepare('INSERT INTO held_records (id, user_id, data, sha, ts) VALUES (?, ?, ?, ?, ?)').bind(r.id, r.user_id, r.data, r.sha, r.ts).run(); },
    async dropHold(uid) { await DB.batch(['held_records', 'legal_holds'].map((t) => DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(uid))); },
    async listHolds() { return (await DB.prepare('SELECT user_id, reference, placed_at, review_at, (SELECT COUNT(*) FROM held_records r WHERE r.user_id = h.user_id) AS copies FROM legal_holds h ORDER BY review_at').all()).results || []; },
    // Everything the server holds about one person, for their own copy.
    async personalData(uid) {
      const all = async (sql) => (await DB.prepare(sql).bind(uid).all()).results || [];
      return {
        moods: await all('SELECT companion_id, mood, score, created_at FROM mood_events WHERE user_id = ? ORDER BY created_at'),
        push_devices: await all('SELECT endpoint, last_notified FROM push_subscriptions WHERE user_id = ?'),
        sign_ins: await all("SELECT created_at, expires_at FROM sign_ins WHERE user_id = ? AND id NOT LIKE 'cut:%'"),
        subscription: (await all('SELECT tier, status, provider, expires_at, updated_at FROM entitlements WHERE user_id = ?'))[0] || null,
        reports: await all('SELECT ts, reason, content, note FROM reports WHERE user_id = ?'),
        email_changes: await all('SELECT kind, email, expires_at FROM email_requests WHERE user_id = ?'),
        ai_use: await all('SELECT ts, model, feature, cost, input_tokens, cached_tokens, output_tokens FROM ai_usage WHERE user_id = ? ORDER BY ts'),
      };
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
    async dropCalToken(uid) { await DB.prepare('DELETE FROM cal_tokens WHERE user_id = ?').bind(uid).run(); },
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
    // Each write is conditional, so a stale writer can't win a race. Returns the
    // new revision, or null if the copy has moved on. The first upgraded save
    // also stores the encrypted original and removes the readable one, all or
    // nothing.
    async writeState(uid, blob, { schema, rev, legacyAt, backup }) {
      const now = Date.now();
      if (rev > 0) {
        const r = await DB.prepare('UPDATE states_v2 SET blob = ?, rev = rev + 1, schema = ?, updated_at = ? WHERE user_id = ? AND rev = ? AND schema <= ?').bind(blob, schema, now, uid, rev, schema).run();
        return r.meta.changes === 1 ? rev + 1 : null;
      }
      const out = await DB.batch([
        DB.prepare('INSERT INTO states_v2 (user_id, blob, rev, schema, updated_at, upgraded_at, legacy_sha) SELECT ?, ?, 1, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM states_v2 WHERE user_id = ?) AND COALESCE((SELECT updated_at FROM states WHERE user_id = ?), 0) = ?')
          .bind(uid, blob, schema, now, now, backup?.sha || null, uid, uid, legacyAt || 0),
        ...(backup ? [
          DB.prepare('INSERT INTO state_backups (user_id, data, sha, created_at) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM states_v2 WHERE user_id = ? AND rev = 1 AND legacy_sha = ?) AND EXISTS (SELECT 1 FROM states WHERE user_id = ? AND updated_at = ?) ON CONFLICT(user_id) DO NOTHING')
            .bind(uid, backup.data, backup.sha, now, uid, backup.sha, uid, legacyAt),
          DB.prepare('DELETE FROM states WHERE user_id = ? AND updated_at = ? AND EXISTS (SELECT 1 FROM state_backups WHERE user_id = ? AND sha = ?)').bind(uid, legacyAt, uid, backup.sha),
        ] : []),
      ]);
      return out[0].meta.changes === 1 ? 1 : null;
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
      await DB.batch([
        DB.prepare('DELETE FROM states WHERE user_id = ? AND EXISTS (SELECT 1 FROM states_v2 WHERE user_id = ?)').bind(uid, uid),
        DB.prepare('DELETE FROM state_backups WHERE user_id = ?').bind(uid),
        DB.prepare("INSERT INTO erasures (user_id, what, at) VALUES (?, 'original', ?) ON CONFLICT(user_id, what) DO UPDATE SET at = excluded.at").bind(uid, Date.now()),
      ]);
    },
    // Erase the session but remember that the account is upgraded, so an
    // outdated device can't quietly put old data back.
    async clearState(uid, schema) {
      const now = Date.now();
      await DB.batch([
        DB.prepare("INSERT INTO states_v2 (user_id, blob, rev, schema, updated_at, upgraded_at) VALUES (?, 'null', 1, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET blob = 'null', rev = states_v2.rev + 1, updated_at = excluded.updated_at, legacy_sha = NULL").bind(uid, schema, now, now),
        DB.prepare("INSERT INTO erasures (user_id, what, at) VALUES (?, 'session', ?) ON CONFLICT(user_id, what) DO UPDATE SET at = excluded.at").bind(uid, Date.now()),
        ...['states', 'state_backups', 'mood_events', 'cal_tokens'].map((t) => DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(uid)),
      ]);
    },
    async stateCounts() {
      const one = async (sql) => (await DB.prepare(sql).first())?.n || 0;
      return {
        upgraded: await one('SELECT COUNT(*) AS n FROM states_v2'),
        waiting: await one('SELECT COUNT(*) AS n FROM states WHERE user_id NOT IN (SELECT user_id FROM states_v2)'),
        // Written by an older version of the server after an account upgraded.
        stray: await one('SELECT COUNT(*) AS n FROM states WHERE user_id IN (SELECT user_id FROM states_v2)'),
      };
    },
    // ── Pre-upgrade backups (backups.js only) ──
    async hasBackup(uid) { return !!(await DB.prepare('SELECT 1 AS x FROM state_backups WHERE user_id = ?').bind(uid).first()); },
    async getBackup(uid) { return await DB.prepare('SELECT user_id, data, sha FROM state_backups WHERE user_id = ?').bind(uid).first(); },
    async backupsToCheck(before, limit) { return (await DB.prepare('SELECT user_id, data, sha FROM state_backups WHERE checked_at < ? ORDER BY checked_at LIMIT ?').bind(before, limit).all()).results || []; },
    async backupChecked(uid, good, ts) { await DB.prepare('UPDATE state_backups SET checked_at = ?, ok = ? WHERE user_id = ?').bind(ts, good ? 1 : 0, uid).run(); },
    async backupCounts() { return await DB.prepare('SELECT COUNT(*) AS count, COALESCE(SUM(ok = 0), 0) AS damaged, COALESCE(SUM(checked_at = 0), 0) AS unchecked, MIN(checked_at) AS oldest_check FROM state_backups').first(); },
    async inventory() { return (await DB.prepare('SELECT id, made_at, sha, location, deleted_at FROM backup_inventory ORDER BY made_at DESC LIMIT 50').all()).results || []; },
    async inventoryAdd(r) { await DB.prepare('INSERT INTO backup_inventory (id, made_at, sha, location) VALUES (?, ?, ?, ?)').bind(r.id, r.made_at, r.sha, r.location).run(); },
    async inventoryDeleted(id, ts) { await DB.prepare('UPDATE backup_inventory SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL').bind(ts, id).run(); },
    // ── Sign-ins ──
    async addSignIn(id, uid, expires) { await DB.prepare('INSERT INTO sign_ins (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(id, uid, Date.now(), expires).run(); },
    // Sign-ins from before these rows existed have no id. They work until they
    // expire or the person signs out everywhere.
    async signInValid(uid, id) {
      return !!(id
        ? await DB.prepare('SELECT 1 AS x FROM sign_ins WHERE id = ? AND user_id = ? AND expires_at > ?').bind(id, uid, Date.now()).first()
        : await DB.prepare("SELECT 1 AS x FROM users WHERE id = ? AND NOT EXISTS (SELECT 1 FROM sign_ins WHERE id = 'cut:' || ?)").bind(uid, uid).first());
    },
    async endSignIn(uid, id) { await DB.prepare('DELETE FROM sign_ins WHERE id = ? AND user_id = ?').bind(id, uid).run(); },
    async endAllSignIns(uid) {
      await DB.batch([
        DB.prepare('DELETE FROM sign_ins WHERE user_id = ?').bind(uid),
        DB.prepare("INSERT INTO sign_ins (id, user_id, created_at, expires_at) VALUES ('cut:' || ?, ?, ?, ?)").bind(uid, uid, Date.now(), Date.now() + 40 * 86400000),
      ]);
    },
    async userExists(uid) { return !!(await DB.prepare('SELECT 1 AS x FROM users WHERE id = ?').bind(uid).first()); },
    // ── Age ──
    async getAdultOn(uid) { return (await DB.prepare('SELECT adult_on FROM ages WHERE user_id = ?').bind(uid).first())?.adult_on || null; },
    async setAdultOn(uid, on) { await DB.prepare('INSERT INTO ages (user_id, adult_on, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET adult_on = excluded.adult_on, updated_at = excluded.updated_at').bind(uid, on, Date.now()).run(); },
    async getAgeNotes(uid) { return (await DB.prepare('SELECT notes FROM age_notes WHERE user_id = ?').bind(uid).first())?.notes || null; },
    async setAgeNotes(uid, notes) { await DB.prepare('INSERT INTO age_notes (user_id, notes, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET notes = excluded.notes, updated_at = excluded.updated_at').bind(uid, notes, Date.now()).run(); },
    async clearAge(uid) { await DB.prepare('DELETE FROM ages WHERE user_id = ?').bind(uid).run(); },
    // ── Reports ──
    // Sums only. The columns are fixed here: nothing a caller sends can name one.
    async addCheck(month, add) {
      const k = ['calls', 'danger', 'clear', 'unsure', 'unreadable', 'failed', 'stopped', 'cost', 'ms', 'under1', 'under3', 'under8', 'slower'];
      await DB.prepare(`INSERT INTO second_checks (month, ${k.join(', ')}) VALUES (?${', ?'.repeat(k.length)}) ON CONFLICT (month) DO UPDATE SET ${k.map((x) => `${x} = ${x} + excluded.${x}`).join(', ')}`).bind(month, ...k.map((x) => add[x] || 0)).run();
    },
    async checksOf(month) { return await DB.prepare('SELECT * FROM second_checks WHERE month = ?').bind(month).first(); },
    async addReport(r) { await DB.prepare('INSERT INTO reports (id, user_id, ts, reason, content, note, model) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(r.id, r.user_id, r.ts, r.reason, r.content, r.note, r.model).run(); },
    async listReports() { return (await DB.prepare('SELECT id, ts, reason, content, note, model FROM reports ORDER BY ts DESC LIMIT 50').all()).results || []; },
    async deleteReport(id) { await DB.prepare('DELETE FROM reports WHERE id = ?').bind(id).run(); },
    async pruneAccounts(now) {
      await DB.batch([
        DB.prepare('DELETE FROM sign_ins WHERE expires_at < ?').bind(now),
        DB.prepare('DELETE FROM email_tokens WHERE expires_at < ?').bind(now),
        DB.prepare('DELETE FROM email_requests WHERE expires_at < ?').bind(now),
        DB.prepare('DELETE FROM email_log WHERE ts < ?').bind(now - 30 * 86400000),
        DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(now - 3 * 86400000),
        // An erasure is remembered while any export made before it still exists,
        // and at least 90 days (longer than Cloudflare can rewind).
        DB.prepare('DELETE FROM erasures WHERE at < ? AND NOT EXISTS (SELECT 1 FROM backup_inventory b WHERE b.deleted_at IS NULL AND b.made_at < erasures.at)').bind(now - 90 * 86400000),
        DB.prepare('DELETE FROM reports WHERE ts < ?').bind(now - 180 * 86400000),
        DB.prepare('DELETE FROM billing_events WHERE seen_at < ?').bind(now - 400 * 86400000),
      ]);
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
        ...['entitlements', 'state_backups', 'sign_ins', 'ages', 'age_notes', 'billing_events', 'reports', 'email_tokens', 'email_requests', 'verified_emails'].map((t) => DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(uid)),
        // Totals must stay right, so costs are kept but no longer tied to anyone.
        DB.prepare('UPDATE ai_usage SET user_id = NULL, companion_id = NULL WHERE user_id = ?').bind(uid),
        DB.prepare('DELETE FROM users WHERE id = ?').bind(uid),
        DB.prepare("INSERT INTO erasures (user_id, what, at) VALUES (?, 'account', ?) ON CONFLICT(user_id, what) DO UPDATE SET at = excluded.at").bind(uid, Date.now()),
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
      return (await DB.prepare("SELECT period, level, detail FROM ai_alerts WHERE delivered IS NULL AND (ts > ? OR period LIKE 'b:%') ORDER BY ts, level").bind(Date.now() - 2 * 86400000).all()).results || [];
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
    // Claiming the event and changing access happen together. False if the event
    // was already handled or a newer one was.
    async applyEntitlement({ id, uid, ts, tier, status, expires_at }) {
      const now = Date.now();
      const out = await DB.batch([
        DB.prepare('INSERT INTO billing_events (id, user_id, event_ts, seen_at) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM billing_events WHERE id = ? OR (user_id = ? AND event_ts > ?))').bind(id, uid, ts, now, id, uid, ts),
        DB.prepare("INSERT INTO entitlements (user_id, tier, status, provider, expires_at, updated_at) SELECT ?, ?, ?, 'revenuecat', ?, ? WHERE (SELECT COUNT(*) FROM billing_events WHERE id = ? AND seen_at = ?) = 1 " +
          'ON CONFLICT(user_id) DO UPDATE SET tier = excluded.tier, status = excluded.status, provider = excluded.provider, expires_at = excluded.expires_at, updated_at = excluded.updated_at').bind(uid, tier, status, expires_at, now, id, now),
      ]);
      return out[0].meta.changes === 1;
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
