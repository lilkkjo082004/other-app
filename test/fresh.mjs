// A device that shows the app the whole time hears of a change made elsewhere before a companion is told
// anything (T1), without making anyone wait long (sync.js fresh).   node test/fresh.mjs
import { Sync } from '../src/lib/sync.js';
let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${x}`}`); };
const nap = (t) => new Promise((r) => setTimeout(r, t)), base = (mem = ['Has a dog named Pickle']) => ({ schema: 2, savedAt: 5, profile: { name: 'Sam' }, companions: [{ id: 'a', name: 'Ava', status: 'awake', createdAt: 1 }], messages: [], memories: { a: mem.map((text, i) => ({ id: `m${i}`, text, ts: 1 })) }, removed: [] });
function world({ slow = 0, down = false } = {}) { let rev = 1, cloud = base(); const w = { slow, down, pulls: 0, change(s) { cloud = s; rev++; }, api: { pull: async (since) => { w.pulls++; await nap(w.slow); if (w.down) throw Object.assign(new Error('x'), { status: 0 }); return since === rev ? { unchanged: true, rev } : { rev, state: cloud }; }, push: async (b) => { await nap(w.slow); if (w.down) throw new Error('x'); if (b.base.rev !== rev) throw Object.assign(new Error('c'), { code: 'conflict' }); cloud = b.state; return { rev: ++rev }; } } }; return w; }
async function device(w) { let l = base(), got = 0; const e = new Sync({ api: w.api, onIncoming: (s) => { l = s; got++; }, retryMs: 1e9 }); await e.start(() => l, l); await nap(20 + w.slow * 3); return { e, get l() { return l; }, get got() { return got; } }; }
const gone = () => ({ ...base([]), savedAt: 9, removed: ['m0'] });
{ const w = world(), d = await device(w); w.change(gone()); const r = await d.e.fresh(); ok('forgotten on the phone: gone here before the next reply', r && !d.l.memories.a.length, JSON.stringify(d.l.memories)); }
{ const w = world(), d = await device(w), before = d.got, t = Date.now(); await d.e.fresh(); ok('nothing changed: one short look, and nothing is replaced', d.got === before && Date.now() - t < 200); }
{ const w = world(), d = await device(w); w.change(gone()); d.e.push({ ...d.l, messages: [] }); await d.e.fresh(); ok('also while this device is saving something itself', !d.l.memories.a.length); }
{ const w = world(), d = await device(w); w.slow = 5000; const t = Date.now(), r = await d.e.fresh(300); ok('a slow connection is not waited for', r === false && Date.now() - t < 600, `${Date.now() - t} ms`); d.e.stop(); }
{ const w = world(), d = await device(w); w.down = true; d.e.push(d.l); await nap(50); const t = Date.now(); await d.e.fresh(); ok('nor an account that can’t be reached', Date.now() - t < 100, `${Date.now() - t} ms, ${d.e.status}`); d.e.stop(); }
{ const e = new Sync({ api: {}, onIncoming() {} }); ok('nor when nothing is synced at all', await e.fresh() === false); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
