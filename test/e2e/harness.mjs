// Shared end-to-end harness: serves a production build and a mock backend on
// one origin, and records every AI request so tests can assert on exactly what
// each companion was told. No real network, API key, or account is involved.
//
// Playwright is not a project dependency (it is large); the harness finds a
// local or global install. Set CHROME_PATH to use a specific browser binary.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { memoryStore } from '../../server/src/store-memory.js';
import { handle } from '../../server/src/handlers.js';
import { readState, saveState } from '../../server/src/state.js';
import { keepNotes } from '../../server/src/age.js';

function loadPlaywright() {
  const req = createRequire(import.meta.url);
  for (const id of ['playwright', 'playwright-core']) { try { return req(id); } catch (e) { /* try next */ } }
  const root = execSync('npm root -g').toString().trim();
  return req(join(root, 'playwright'));
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
export const PORT = 8123;

export async function startServer(dist) {
  const mock = { plans: [], plan: '[[PLAN:ok]]', ai: [], auth: [], reports: [], passes: 0, puts: [], store: memoryStore(), async cloud() { const r = await this.store.getState('u'); return r ? JSON.parse(r.blob) : null; }, async seed(state) { this.store = memoryStore(); if (state) await (state.schema ? this.store.writeState('u', JSON.stringify(state), { schema: 2, rev: 0 }) : this.store.writeLegacyState('u', JSON.stringify(state))); }, stateDelayMs: 0, failState: false, reply: 'mm, I hear you.' };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    let raw = ''; for await (const c of req) raw += c;
    const send = (obj, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
    if (url.pathname === '/api/ai') {
      const body = JSON.parse(raw);
      // The second AI that reads a plan before it is saved. Pretend, like all of them.
      if (body.feature === 'plan_check') { mock.plans.push(body); if (mock.budgetUntil) return send({ error: 'ai_budget', scope: mock.budgetScope || 'day', resets_at: mock.budgetUntil }, 429); const say = typeof mock.plan === 'function' ? mock.plan(body) : mock.plan; await new Promise((r) => setTimeout(r, mock.planDelayMs || 0)); return say === null ? send({ error: 'down' }, 502) : send({ text: say }); }
      mock.ai.push(body); mock.auth.push(req.headers.authorization || '');
      if (mock.budgetUntil) return send({ error: 'ai_budget', scope: mock.budgetScope || 'day', resets_at: mock.budgetUntil }, 429);
      // A real stream: pieces with pauses, and a dropped line if `cut` is set.
      // A working model always writes its safety line first; `mock.bare` leaves it out.
      const line = (t) => (body.care && !mock.bare && !/CARE/.test(t) ? '[[CARE:none]]\n' : '');
      if (body.stream && mock.stream) { const made = mock.stream(body), { wait = 120, cut } = made, pre = line(made.pieces.join('')), pieces = pre ? [pre, ...made.pieces] : made.pieces; res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); for (const x of pieces) { if (res.destroyed) return; res.write(x); await new Promise((r) => setTimeout(r, wait)); } if (!cut) res.write('\n[[REPLY:ok]]'); return cut ? res.destroy() : res.end(); }
      const text = typeof mock.reply === 'function' ? await mock.reply(body) : mock.reply; // The server's check of what companions say: `mock.held` keeps a reply back, as the real one would (handlers.js, held()).
      const back = typeof mock.held === 'function' ? mock.held(body, text) : mock.held, note = ['memory', 'summary', 'safety_check'].includes(body.feature);
      return send(back && !note ? { text: '[[CARE:none]]', checked: 'held' } : { text: line(text) + text, ...(note ? {} : { checked: 'ok' }) });
    }
    // The real backend's sync rules, on an in-memory store.
    if (url.pathname === '/api/report') { mock.reports.push(JSON.parse(raw)); return send({ ok: true }); }
    if (url.pathname === '/api/state') {
      if (mock.signedOut) return send({ error: 'unauthorized' }, 401);
      if (mock.failState) return send({ error: 'down' }, 500);
      if (mock.oldServer) return send(req.method === 'PUT' ? (mock.puts.push(JSON.parse(raw)), { ok: true }) : { state: null, updated_at: null });
      let r;
      if (req.method === 'PUT') { r = await saveState({ store: mock.store, BACKUP_KEY: 'b'.repeat(40) }, 'u', JSON.parse(raw)); mock.puts.push({ status: r.status, body: JSON.parse(raw) }); }
      else if (req.method === 'DELETE') { await keepNotes(mock.store, 'u', null); await mock.store.clearState('u', 2); r = { status: 200, body: { ok: true } }; }
      else { r = await readState(mock.store, 'u', Number(url.searchParams.get('schema')) || 1, url.searchParams.get('since')); await new Promise((x) => setTimeout(x, mock.stateDelayMs)); }
      return send(r.body, r.status);
    }
    // Accounts run on the real server code, with outgoing email captured.
    if (mock.accounts && /^\/api\/(auth\/|account)/.test(url.pathname)) {
      const r = await handle(new Request('http://x' + url.pathname.slice(4) + url.search, { method: req.method, headers: { 'cf-connecting-ip': '1.1.1.1', authorization: req.headers.authorization || '' }, body: raw || undefined }), mock.accounts);
      res.writeHead(r.status, { 'content-type': 'application/json' }); return res.end(await r.text());
    }
    if (url.pathname === '/api/guest') { if (mock.invite && (raw ? JSON.parse(raw).invite : '') !== mock.invite) return send({ error: 'Other is in a closed beta. That invite code doesn’t work.', code: 'invite' }, 403); mock.passes++; return send({ token: 'guest-pass' }); }
    if (url.pathname.startsWith('/api/')) return send({ ok: true, tier: 'free', active: false });
    let f = join(dist, decodeURIComponent(url.pathname));
    if (!existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(PORT, r));
  return { mock, close: () => server.close() };
}

export function useAccounts(mock) {
  mock.mail = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => (String(u).startsWith('https://api.resend.com/') ? (mock.mail.push(JSON.parse(o.body)), new Response('{"id":"1"}')) : real(u, o));
  mock.accounts = { store: memoryStore(), SECRET: 's', RESEND_API_KEY: 'k', EMAIL_FROM: 'Other <hi@mail.example.com>', APP_URL: `http://localhost:${PORT}/`, waitUntil: () => {} };
}

export async function launch() {
  const { chromium } = loadPlaywright();
  const executablePath = process.env.CHROME_PATH || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  return chromium.launch({ executablePath, args: ['--no-sandbox'] });
}

const astro = { western: 'leo', westernData: { sym: '♌', el: 'Fire', trait: 'x' }, chinese: 'Pig', chineseElement: 'Wood', lifePath: '7', compatible: ['aries'], vedic: { rashi: 'cancer', rashiData: { sym: '♋', el: 'Water', trait: 'x' }, nakshatra: 'Pushya', approximate: true } };
export const profile = { name: 'Sam', dob: '1995-08-05', ageGroup: '18+', ageVerified: true, astrology: astro };
export const companion = (id, name, hex) => ({
  id, name, pronouns: 'she/her', zodiac: 'aries', personality: 'warm, direct', quirk: 'hums', color: { primary: hex, glow: hex + '59', name: 'c' }, colorName: 'c',
  status: 'awake', apparentAge: 'peer', voiceIdx: 0, purchased: true, bornAt: Date.now() - 86400000, adopted: 'jazz', renameAsked: true, openedUp: true, stageSeen: 'devoted',
  self: { values: ['honesty'], fears: [], dreams: [], opinions: [], secret: '', history: 'grew up by the sea' },
  want: { ts: Date.now(), text: 'learn to paint' }, shift: { ts: Date.now(), text: 'likes mornings' }, peerViewsAt: Date.now(),
});
export const ava = companion('c_ava', 'Ava', '#7c5bf5');
export const ben = companion('c_ben', 'Ben', '#5bb8f5');

// Quiet every unrelated once-a-day beat so tests only see what they cause.
export async function newPage(browser, { session, extra = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`http://localhost:${PORT}/manifest.webmanifest`);
  await page.evaluate(([s, x]) => {
    localStorage.setItem('other_voicenote_at', '9999999999999');
    if (s) localStorage.setItem(s.schema ? 'other_session_v2' : 'other_session_v1', JSON.stringify(s));
    for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v);
  }, [session, extra]);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForTimeout(700);
  return page;
}
export async function dismissGate(page) {
  const b = page.locator('div[role=dialog] button').first();
  if (await b.count()) await b.click().catch(() => {});
}
export async function openChat(page) {
  const chat = page.getByRole('button', { name: /chat/i }).first();
  if (await chat.count()) await chat.click();
  await page.waitForTimeout(300);
  await dismissGate(page);
}
export async function goPrivate(page, name) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const row = page.locator('div', { has: page.locator(`span:text-is("${name}")`) }).filter({ has: page.locator('button:has-text("Private")') }).last();
  await row.locator('button', { hasText: 'Private' }).first().click();
  await page.waitForTimeout(200);
}
export async function goGroup(page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.locator('button:has-text("👥 Group")').click();
  await page.waitForTimeout(200);
}
export async function say(page, text) {
  const box = page.locator('textarea').first();
  await box.fill(text); await box.press('Enter');
  await page.waitForTimeout(900);
}
export const log = (page) => page.getByRole('log').innerText();
export const msg = (id, content, ts, conv = 'group') => ({ id, role: 'user', content, ts, conversationId: conv, conversationType: conv === 'group' ? 'group' : 'private', visibility: conv === 'group' ? 'group' : 'private', author: 'user', companionId: null, sharedWith: [] });
export const session2 = (over = {}) => ({ schema: 2, profile, companions: [ava, ben], messages: [], chatMode: 'group', memories: {}, checkins: { streak: 1, last: new Date().toISOString().slice(0, 10), history: [] }, ...over });
