// Visual regression: the approved rooms and materials, compared with the pictures
// saved in docs/visual/baseline. node test/e2e/baseline.mjs dist-bench [--update]
//
// Update only after the owner approves a visual change. A new theme or material
// needs its own approved picture; without one, this fails.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { launch } from './harness.mjs';
const dist = process.argv[2] || 'dist-bench', update = process.argv.includes('--update'), dir = new URL('../../docs/visual/baseline/', import.meta.url);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
const srv = createServer((q, r) => { const f = join(dist, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(readFileSync(f)); }).listen(8131);
let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 }, reducedMotion: 'reduce' }), page = await ctx.newPage();
await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort()); await page.goto('http://localhost:8131/'); mkdirSync(dir, { recursive: true });
// Captions depend on the machine's fonts. The artwork doesn't.
await page.addStyleTag({ content: '.row b,.row small,.grid small{display:none!important}.grid{grid-template-columns:repeat(6,minmax(0,1fr))!important}' });
await page.waitForFunction(() => document.querySelectorAll('#themes canvas').length >= 6 && [...document.querySelectorAll('#themes canvas')].every((c) => c.width > 400), null, { timeout: 60000 });
const shots = {};
for (const h of ['morning', 'afternoon', 'evening', 'night']) {
  await page.click(`#h-${h}`); await page.waitForTimeout(3500);
  for (const [id, url] of await page.evaluate(() => [...document.querySelectorAll('#themes .rooms>div')].map((d) => { const s = d.querySelector('canvas'), c = document.createElement('canvas'); c.width = 300; c.height = Math.round(300 * s.height / s.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); return [d.id.slice(5), c.toDataURL('image/webp', .92)]; }))) shots[`room-${id}-${h}`] = url;
}
// Each set is lifted out of the page to the same exact spot, so text above it
// (whose height depends on fonts) can't shift it by part of a pixel.
for (const id of ['materials', 'shapes', 'faces', 'colors']) {
  await page.evaluate((name) => {
    const e = document.querySelector(`#${name} .row, #${name} .grid`); const h = document.createElement('div');
    h.id = 'lifted'; h.className = 'bn'; h.style.cssText = 'position:absolute;left:0;top:0;width:1200px;max-width:none;padding:0;margin:0;z-index:999;background:#0d0a1a';
    e.style.margin = '0'; h.home = e.parentNode; h.next = e.nextSibling; h.append(e); document.body.append(h); window.scrollTo(0, 0);
  }, id);
  await page.waitForTimeout(150);
  shots[id] = `data:image/png;base64,${(await page.locator('#lifted').screenshot({ animations: 'disabled' })).toString('base64')}`;
  await page.evaluate(() => { const h = document.getElementById('lifted'); h.home.insertBefore(h.firstChild, h.next); h.remove(); });
}
if (update) { for (const [k, u] of Object.entries(shots)) writeFileSync(new URL(`${k}.${u.slice(11, 15).replace(';', '')}`, dir), Buffer.from(u.split(',')[1], 'base64')); console.log(`saved ${Object.keys(shots).length} pictures`); } else {
  console.log('visual baseline'); const have = readdirSync(dir).filter((f) => /\.(png|webp)$/.test(f));
  for (const f of have) if (!shots[f.replace(/\.\w+$/, '')]) ok(false, `${f} is no longer drawn`);
  const bad = [];
  for (const [k, u] of Object.entries(shots)) {
    const f = have.find((x) => x.replace(/\.\w+$/, '') === k); if (!f) { bad.push(`${k}: no approved picture`); continue; }
    const d = await page.evaluate(async ([a, b]) => {
      const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; }), [x, y] = await Promise.all([load(a), load(b)]); if (x.width !== y.width || Math.abs(x.height - y.height) > 2) return { size: `${x.width}x${x.height} and ${y.width}x${y.height}` };
      const w = Math.ceil(x.width / 4), h = Math.ceil(x.height / 4), px = (i) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }, p = px(x), q = px(y); let sum = 0, off = 0;
      for (let i = 0; i < p.length; i += 4) { const e = (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3; sum += e; if (e > 14) off++; } return { mean: sum / (w * h), off: off / (w * h) };
    }, [`data:image/${f.split('.').pop()};base64,${readFileSync(new URL(f, dir)).toString('base64')}`, u]);
    if (d.size || d.mean > 1.6 || d.off > .012) bad.push(`${k}: ${JSON.stringify(d)}`);
  }
  ok(!bad.length, `${Object.keys(shots).length} approved pictures still look the same (rooms by day and night, materials, shapes, faces, every color)`, bad.join('\n      '));
  // The eyes must stand out from every body, whatever color someone picks.
  const faint = await page.evaluate(() => { const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); }, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return [...document.querySelectorAll('.cell')].map((c) => { const eye = c.querySelector('[data-eye]')?.getAttribute('fill'), mid = c.querySelector('stop[offset="46%"],stop[offset="48%"]')?.getAttribute('stop-color'); const a = lum(...rgb(eye)), b = lum(...rgb(mid)); return [c.dataset.c, c.dataset.m, +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2)]; }).filter((x) => x[2] < 3); });
  ok(!faint.length, 'faces are readable in all six materials and every color', JSON.stringify(faint));
  console.log(`\n${passed} passed, ${failed} failed`);
}
await browser.close(); srv.close(); process.exit(failed ? 1 : 0);
