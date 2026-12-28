// In-memory Store — used by the test suite and as a stand-in for local dev.
// Mirrors the async surface of the D1-backed store exactly.
export function memoryStore() {
  const usersByEmail = new Map();
  const states = new Map(), v2 = new Map();
  const moods = [];
  const pushSubs = new Map(); // endpoint -> sub
  const rl = new Map(); // rate-limit key -> { count, windowStart }
  const entitlements = new Map(); // uid -> entitlement
  const calTokens = new Map(); // uid -> token
  const reminderSends = new Map(); // `${endpoint}\n${key}` -> sent_at
  const config = {}, configLog = [], budget = new Map(), usage = new Map(), alerts = new Map();
  const backups = new Map(), exportsMade = [], signIns = new Map(), ages = new Map(), ageNotes = new Map(), events = new Map(), reports = [], checks = new Map();
  const requests = new Map(), dropWhere = (fn) => { for (const [k, r] of requests) if (fn(r)) requests.delete(k); };
  const tokens = new Map(), verified = new Set(), mailLog = [], erased = new Map(), holds = new Map(), held = [];
  const erase = (uid, what) => erased.set(`${uid}|${what}`, { user_id: uid, what, at: Date.now() });
  let seq = 1;

  return {
    // No-op: the in-memory store always has every "table". Mirrors d1Store.
    async ensureSchema() {},
    async getUserByEmail(email) {
      return usersByEmail.get(email) || null;
    },
    async getUserById(uid) { return [...usersByEmail.values()].find((u) => u.id === uid) || null; },
    async setPassword(uid, hash, salt) { const u = await this.getUserById(uid); if (u) Object.assign(u, { pw_hash: hash, pw_salt: salt }); for (const [k, v] of tokens) if (v.uid === uid) tokens.delete(k); dropWhere((r) => r.user_id === uid && r.kind === 'move'); await this.endAllSignIns(uid); },
    async addEmailToken(hash, uid, kind, expires) { tokens.set(hash, { uid, kind, expires }); },
    async useEmailToken(hash, kind, now) { const t = tokens.get(hash); if (!t || t.kind !== kind || t.expires <= now) return null; tokens.delete(hash); return t.uid; },
    async addRequest(r) { requests.set(r.hash, { ...r }); },
    async getRequest(hash, kind, now) { const r = requests.get(hash); return r && r.kind === kind && r.expires_at > now ? r : null; },
    async takeRequest(hash, kind, now) { const r = requests.get(hash); if (!r || r.kind !== kind || r.expires_at <= now) return null; requests.delete(hash); return r; },
    async dropSignups(email) { dropWhere((r) => r.email === email && r.kind === 'finish'); },
    async dropMoves(uid) { dropWhere((r) => r.user_id === uid && r.kind === 'move'); },
    async dropUndos(uid, from) { dropWhere((r) => r.user_id === uid && r.kind === 'undo' && r.expires_at >= from); },
    async emailFree(email, uid = '') { return !usersByEmail.has(email) && ![...requests.values()].some((r) => r.email === email && r.kind === 'undo' && r.expires_at > Date.now() && r.user_id !== uid); },
    async moveEmail(uid, email) {
      const u = await this.getUserById(uid); if (!u || usersByEmail.has(email)) return false;
      usersByEmail.delete(u.email); u.email = email; usersByEmail.set(email, u); verified.delete(uid);
      for (const [k, v] of tokens) if (v.uid === uid) tokens.delete(k);
      await this.dropMoves(uid); await this.endAllSignIns(uid); return true;
    },
    async setVerified(uid) { verified.add(uid); },
    async isVerified(uid) { return verified.has(uid); },
    async logEmail(id, kind, result) { mailLog.push({ ts: Date.now(), kind, result: String(result) }); },
    async emailReport(since) { const m = new Map(); for (const x of mailLog) if (x.ts > since) { const k = x.kind + '|' + x.result; m.set(k, { kind: x.kind, result: x.result, n: (m.get(k)?.n || 0) + 1 }); } return [...m.values()]; },
    async listErasures() { return [...erased.values()]; },
    async getHold(uid) { return holds.get(uid) || null; },
    async setHold(h) { holds.set(h.user_id, { ...h, placed_at: holds.get(h.user_id)?.placed_at || h.placed_at }); },
    async addHeld(r) { held.push(r); },
    async dropHold(uid) { holds.delete(uid); for (let i = held.length - 1; i >= 0; i--) if (held[i].user_id === uid) held.splice(i, 1); },
    async listHolds() { return [...holds.values()].map((h) => ({ ...h, copies: held.filter((r) => r.user_id === h.user_id).length })); },
    async personalData(uid) {
      return { moods: moods.filter((m) => m.user_id === uid).map(({ user_id, ...m }) => m), push_devices: [...pushSubs.values()].filter((x) => x.user_id === uid).map((x) => ({ endpoint: x.endpoint, last_notified: x.last_notified })), sign_ins: [...signIns].filter(([k, v]) => v.user_id === uid && !k.startsWith('cut:')).map(([, v]) => ({ expires_at: v.expires_at })), subscription: entitlements.get(uid) || null, reports: reports.filter((r) => r.user_id === uid).map(({ user_id, ...r }) => r), email_changes: [...requests.values()].filter((r) => r.user_id === uid).map(({ kind, email, expires_at }) => ({ kind, email, expires_at })), ai_use: [...usage.values()].filter((u) => u.user_id === uid).map(({ user_id, ...u }) => u) };
    },
    async setCalToken(uid, token) {
      calTokens.set(uid, token);
    },
    async getCalToken(uid) {
      return calTokens.get(uid) || null;
    },
    async dropCalToken(uid) { calTokens.delete(uid); },
    async getUserIdByCalToken(token) {
      for (const [uid, t] of calTokens) if (t === token) return uid;
      return null;
    },
    async createUser(email, hash, salt) {
      const user = { id: 'u_' + seq++, email, pw_hash: hash, pw_salt: salt, created_at: Date.now() };
      usersByEmail.set(email, user);
      return user;
    },
    async getState(uid) { return v2.get(uid) || this.getLegacyState(uid); },
    async getLegacyState(uid) { const r = states.get(uid); return r ? { ...r, rev: 0, schema: 1 } : null; },
    async writeState(uid, blob, { schema, rev, legacyAt, backup }) {
      const cur = v2.get(uid), now = Date.now();
      if (rev > 0) { if (!cur || cur.rev !== rev || cur.schema > schema) return null; v2.set(uid, { ...cur, blob, rev: rev + 1, schema, updated_at: now }); return rev + 1; }
      if (cur || (states.get(uid)?.updated_at || 0) !== (legacyAt || 0)) return null;
      v2.set(uid, { blob, rev: 1, schema, updated_at: now, upgraded_at: now, legacy_sha: backup?.sha || null });
      if (backup) { backups.set(uid, { user_id: uid, data: backup.data, sha: backup.sha, checked_at: 0, ok: null }); states.delete(uid); }
      return 1;
    },
    async writeLegacyState(uid, blob) { if (v2.has(uid)) return false; states.set(uid, { blob, updated_at: Math.max(Date.now(), (states.get(uid)?.updated_at || 0) + 1) }); return true; },
    async dropLegacyState(uid) { if (v2.has(uid)) states.delete(uid); backups.delete(uid); erase(uid, 'original'); },
    async clearState(uid, schema) { const c = v2.get(uid); v2.set(uid, { blob: 'null', rev: (c?.rev || 0) + 1, schema: c?.schema || schema, updated_at: Date.now(), upgraded_at: c?.upgraded_at || Date.now(), legacy_sha: null }); states.delete(uid); backups.delete(uid); calTokens.delete(uid); erase(uid, 'session'); for (let i = moods.length - 1; i >= 0; i--) if (moods[i].user_id === uid) moods.splice(i, 1); },
    async stateCounts() { const old = [...states.keys()]; return { upgraded: v2.size, waiting: old.filter((u) => !v2.has(u)).length, stray: old.filter((u) => v2.has(u)).length }; },
    async hasBackup(uid) { return backups.has(uid); },
    async getBackup(uid) { return backups.get(uid) || null; },
    async backupsToCheck(before, limit) { return [...backups.values()].filter((b) => b.checked_at < before).sort((a, b) => a.checked_at - b.checked_at).slice(0, limit); },
    async backupChecked(uid, good, ts) { Object.assign(backups.get(uid), { checked_at: ts, ok: good ? 1 : 0 }); },
    async backupCounts() { const a = [...backups.values()]; return { count: a.length, damaged: a.filter((b) => b.ok === 0).length, unchecked: a.filter((b) => !b.checked_at).length, oldest_check: a.length ? Math.min(...a.map((b) => b.checked_at)) : null }; },
    async inventory() { return exportsMade.map((x) => ({ ...x })); },
    async inventoryAdd(r) { exportsMade.unshift({ ...r, deleted_at: null }); },
    async inventoryDeleted(id, ts) { const r = exportsMade.find((x) => x.id === id && !x.deleted_at); if (r) r.deleted_at = ts; },
    async addSignIn(id, uid, expires) { signIns.set(id, { user_id: uid, expires_at: expires }); },
    async signInValid(uid, id) { return id ? signIns.get(id)?.user_id === uid && signIns.get(id).expires_at > Date.now() : await this.userExists(uid) && !signIns.has('cut:' + uid); },
    async endSignIn(uid, id) { if (signIns.get(id)?.user_id === uid) signIns.delete(id); },
    async endAllSignIns(uid) { for (const [k, v] of signIns) if (v.user_id === uid) signIns.delete(k); signIns.set('cut:' + uid, { user_id: uid, expires_at: Date.now() + 40 * 86400000 }); },
    async userExists(uid) { return [...usersByEmail.values()].some((u) => u.id === uid); },
    async getAdultOn(uid) { return ages.get(uid) || null; },
    async setAdultOn(uid, on) { ages.set(uid, on); },
    async getAgeNotes(uid) { return ageNotes.get(uid) || null; },
    async setAgeNotes(uid, notes) { ageNotes.set(uid, notes); },
    async clearAge(uid) { ages.delete(uid); },
    async addCheck(month, add) { const r = checks.get(month) || {}; for (const [k, n] of Object.entries(add)) r[k] = (r[k] || 0) + n; checks.set(month, r); },
    async checksOf(month) { return checks.get(month) || null; },
    async addReport(r) { reports.unshift(r); },
    async listReports() { return reports.map(({ user_id, ...r }) => r); },
    async deleteReport(id) { const i = reports.findIndex((r) => r.id === id); if (i >= 0) reports.splice(i, 1); },
    async pruneAccounts() {},
    async addMood(uid, companionId, mood, score) {
      moods.push({ user_id: uid, companion_id: companionId || null, mood, score: score ?? null, created_at: Date.now() });
    },
    async moodSummary(uid) {
      const mine = moods.filter((m) => m.user_id === uid);
      const counts = {};
      for (const m of mine) counts[m.mood] = (counts[m.mood] || 0) + 1;
      return {
        counts: Object.entries(counts).map(([mood, n]) => ({ mood, n })),
        recent: mine.slice(-30).reverse().map((m) => ({ mood: m.mood, created_at: m.created_at })),
      };
    },
    async savePushSub(uid, sub) {
      pushSubs.set(sub.endpoint, { user_id: uid, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, last_notified: 0 });
    },
    async deletePushSub(uid, endpoint) {
      pushSubs.delete(endpoint);
    },
    async listPushSubs() {
      return [...pushSubs.values()];
    },
    async listPushSubsForUser(uid) {
      return [...pushSubs.values()].filter((s) => s.user_id === uid);
    },
    async setNotified(endpoint, ts) {
      const s = pushSubs.get(endpoint);
      if (s) s.last_notified = ts;
    },
    async reminderSent(endpoint, key) {
      return reminderSends.has(`${endpoint}\n${key}`);
    },
    async markReminderSent(endpoint, key, ts) {
      reminderSends.set(`${endpoint}\n${key}`, ts);
    },
    async deleteAccount(uid) {
      for (const [email, u] of usersByEmail) if (u.id === uid) usersByEmail.delete(email);
      states.delete(uid); v2.delete(uid); backups.delete(uid); ages.delete(uid); ageNotes.delete(uid); verified.delete(uid); erase(uid, 'account');
      for (const [k, v] of tokens) if (v.uid === uid) tokens.delete(k);
      dropWhere((r) => r.user_id === uid);
      for (const [k, v] of signIns) if (v.user_id === uid) signIns.delete(k);
      for (const [k, v] of events) if (v.uid === uid) events.delete(k);
      for (let i = reports.length - 1; i >= 0; i--) if (reports[i].user_id === uid) reports.splice(i, 1);
      for (let i = moods.length - 1; i >= 0; i--) if (moods[i].user_id === uid) moods.splice(i, 1);
      for (const [ep, s] of pushSubs) if (s.user_id === uid) { pushSubs.delete(ep); for (const k of reminderSends.keys()) if (k.startsWith(ep + '\n')) reminderSends.delete(k); }
      calTokens.delete(uid);
      entitlements.delete(uid);
      for (const r of usage.values()) if (r.user_id === uid) { r.user_id = null; r.companion_id = null; }
    },
    async getConfig() { return { ...config }; },
    async setConfig(values) { for (const [k, v] of Object.entries(values)) { config[k] = String(v); configLog.unshift({ key: k, value: String(v), ts: Date.now() }); } },
    async budgetReserve(checks, row) {
      if (checks.some((c) => (budget.get(c.period) || 0) + row.cost > c.limit)) return false;
      for (const c of checks) budget.set(c.period, (budget.get(c.period) || 0) + row.cost);
      usage.set(row.id, { ...row, status: 'reserved', input_tokens: 0, cached_tokens: 0, output_tokens: 0 });
      return true;
    },
    async budgetSettle(res, cost, u, status) {
      const r = usage.get(res.id);
      if (!r || r.status !== 'reserved') return;
      for (const p of res.periods) budget.set(p, (budget.get(p) || 0) + cost - res.cost);
      Object.assign(r, { cost, status, input_tokens: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0), cached_tokens: u.cache_read_input_tokens || 0, output_tokens: u.output_tokens || 0 });
    },
    async budgetUsed(periods) { return Object.fromEntries(periods.filter((p) => budget.has(p)).map((p) => [p, budget.get(p)])); },
    async budgetPrune(beforeDay, beforeTs) {
      for (const k of budget.keys()) if (k.startsWith('u:') && k.slice(-10) < beforeDay) budget.delete(k);
      for (const [id, r] of usage) if (r.ts < beforeTs) usage.delete(id);
    },
    async alertClaim(period, level, ts, detail) { const k = `${period}|${level}`; if (alerts.has(k)) return false; alerts.set(k, { period, level, ts, detail, delivered: null }); return true; },
    async alertsPending() { return [...alerts.values()].filter((a) => !a.delivered); },
    async alertDelivered(period, level, via) { const a = alerts.get(`${period}|${level}`); if (a) a.delivered = via; },
    async alertsClear(periods) { for (const [k, a] of alerts) if (periods.includes(a.period)) alerts.delete(k); },
    async usageReport(day, month) {
      const by = (col, rows = [...usage.values()].filter((r) => r.month === month)) => {
        const m = new Map();
        for (const r of rows) { const x = m.get(r[col]) || { name: r[col], calls: 0, cost: 0, input_tokens: 0, cached_tokens: 0, output_tokens: 0 }; x.calls++; for (const k of ['cost', 'input_tokens', 'cached_tokens', 'output_tokens']) x[k] += r[k]; m.set(r[col], x); }
        return [...m.values()].sort((a, b) => b.cost - a.cost);
      };
      return { by_model: by('model'), by_feature: by('feature'), by_kind: by('kind'), by_account: by('user_id'), by_companion: by('companion_id').filter((x) => x.name), by_day: by('day', [...usage.values()]), by_month: by('month', [...usage.values()]), alerts: [...alerts.values()], changes: configLog };
    },
    async getEntitlement(uid) {
      return entitlements.get(uid) || null;
    },
    async applyEntitlement({ id, uid, ts, tier, status, expires_at }) {
      if (events.has(id) || [...events.values()].some((e) => e.uid === uid && e.ts > ts)) return false;
      events.set(id, { uid, ts });
      entitlements.set(uid, { user_id: uid, tier, status, provider: 'revenuecat', expires_at, updated_at: Date.now() });
      return true;
    },
    // Fixed-window counter. Returns { allowed, remaining, retryAfter(seconds) }.
    async rateLimit(key, limit, windowMs) {
      const now = Date.now();
      let e = rl.get(key);
      if (!e || now - e.windowStart >= windowMs) { e = { count: 0, windowStart: now }; rl.set(key, e); }
      e.count++;
      return {
        allowed: e.count <= limit,
        remaining: Math.max(0, limit - e.count),
        retryAfter: Math.max(1, Math.ceil((e.windowStart + windowMs - now) / 1000)),
      };
    },
  };
}
