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

function loadPlaywright() {
  const req = createRequire(import.meta.url);
  for (const id of ['playwright', 'playwright-core']) { try { return req(id); } catch (e) { /* try next */ } }
  const root = execSync('npm root -g').toString().trim();
  return req(join(root, 'playwright'));
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
export const PORT = 8123;

export async function startServer(dist) {
  const mock = { ai: [], puts: [], state: null, stateDelayMs: 0, failState: false, reply: 'mm, I hear you.' };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    let raw = ''; for await (const c of req) raw += c;
    const send = (obj, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
    if (url.pathname === '/api/ai') {
      const body = JSON.parse(raw); mock.ai.push(body);
      if (mock.budgetUntil) return send({ error: 'ai_budget', scope: 'day', resets_at: mock.budgetUntil }, 429);
      return send({ text: typeof mock.reply === 'function' ? mock.reply(body) : mock.reply });
    }
    if (url.pathname === '/api/state') {
      if (mock.failState) return send({ error: 'down' }, 500);
      if (req.method === 'PUT') { mock.state = JSON.parse(raw).state; mock.puts.push(mock.state); return send({ ok: true }); }
      const snapshot = mock.state;
      await new Promise((r) => setTimeout(r, mock.stateDelayMs));
      return send({ state: snapshot, updated_at: Date.now() });
    }
    if (url.pathname.startsWith('/api/')) return send({ ok: true, tier: 'free', active: false });
    let f = join(dist, decodeURIComponent(url.pathname));
    if (!existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(PORT, r));
  return { mock, close: () => server.close() };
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
    if (s) localStorage.setItem('other_session_v1', JSON.stringify(s));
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
export const session2 = (over = {}) => ({ profile, companions: [ava, ben], messages: [], chatMode: 'group', memories: {}, checkins: { streak: 1, last: new Date().toISOString().slice(0, 10), history: [] }, ...over });
