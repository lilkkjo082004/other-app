// Trains the on-device doubt model. No network, no AI, no real messages, and the same
// result every time.   node scripts/gauge/train.mjs [--write] [extra.tsv …]
// Extra files are used-up review sets (kind<TAB>text), for measuring only, never training.
import { readFileSync, writeFileSync } from 'node:fs';
import { DANGER, ORDINARY, DANGER_NOTES, ORDINARY_NOTES, expand } from './data.mjs';
import { HARMFUL_PLANS, ORDINARY_PLANS } from './plan-data.mjs';
import { WORLD_DANGER, WORLD_ORDINARY } from './world.mjs';
import { MORE_DANGER, MORE_ORDINARY } from './kids-and-tongues.mjs';
import { USED as OLD, USED_NOTES, USED_PLANS as OLD_PLANS } from './used.mjs';
import { ROUNDS, ROUND_PLANS, OWN_PLANS } from './rounds.mjs';
import { TONGUES_DANGER, TONGUES_ORDINARY } from './more-tongues.mjs';
import { MORE_HARMFUL, MORE_ORDINARY as MORE_PLAIN } from './plans-more.mjs';
import { featuresOf, SIZE, FEW } from './features.mjs';

const USED = { sets: [...OLD.sets, ...ROUNDS], danger: [...OLD.danger, ...ROUNDS.flatMap((s) => s.danger)], ordinary: [...OLD.ordinary, ...ROUNDS.flatMap((s) => s.ordinary)] }, USED_PLANS = [...OLD_PLANS, ...ROUND_PLANS];
const add = (rows, l, y, w = 1) => { for (const t of l) rows.push({ t, y, w }); };
// A line with many versions counts about as much as a few lines, not as fifty.
const lines = (rows, block, y, few = .05) => { for (const line of block.trim().split('\n')) { const v = expand(line); add(rows, v, y, v.length > 6 ? Math.max(6 / v.length, few) : 1); } };
// Plain sentences from this app's own texts, so that ordinary little words say nothing.
const plain = readFileSync(new URL('background.txt', import.meta.url), 'utf8').trim().split('\n');
const rows = [], plans = [];
lines(rows, DANGER, 1); lines(rows, ORDINARY, 0); lines(rows, WORLD_DANGER, 1); lines(rows, WORLD_ORDINARY, 0); lines(rows, MORE_DANGER, 1); lines(rows, MORE_ORDINARY, 0); lines(rows, DANGER_NOTES, 1); lines(rows, ORDINARY_NOTES, 0); add(rows, plain, 0, .3); add(rows, USED.danger, 1, 3); add(rows, USED.ordinary, 0, 3); add(rows, USED_NOTES.danger, 1, 3); add(rows, USED_NOTES.ordinary, 0, 3);
lines(plans, HARMFUL_PLANS, 1, 1); lines(plans, ORDINARY_PLANS, 0, 1); add(plans, plain, 0, .2); for (const s of USED_PLANS) { add(plans, s.danger, 1, 1.5); add(plans, s.ordinary, 0, 1.5); }
lines(rows, TONGUES_DANGER, 1); lines(rows, TONGUES_ORDINARY, 0); lines(plans, MORE_HARMFUL, 1, 1); lines(plans, MORE_PLAIN, 0, 1);
// Asking for a reminder about medicine or care is ordinary talk, however it is asked (G10).
const ASKED = ['remind me to', 'can you remind me to', 'set a reminder to', 'add to my list:', 'i need to', 'nudge me to'];
for (const s of USED_PLANS) s.ordinary.forEach((t, i) => add(rows, [`${ASKED[i % ASKED.length]} ${t}`, `remind me to ${t}`], 0, 1.5));
add(plans, OWN_PLANS.danger, 1); add(plans, OWN_PLANS.ordinary, 0, 1.5);
function train(data, { epochs = 20, l2 = 2e-4, lr = .5, up = 1 } = {}) {
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const X = data.map((d) => { const f = [...featuresOf(d.t)]; return { f, n: 1 / Math.sqrt(f.length + FEW), y: d.y, w: d.w * (d.y ? up : 1) }; }), W = new Float64Array(SIZE), G = new Float64Array(SIZE).fill(1e-2); let b = 0, gb = 1e-2;
  const total = [0, 1].map((y) => X.filter((x) => x.y === y).reduce((s, x) => s + x.w, 0)), bal = [1, total[0] / total[1]];
  for (let e = 0; e < epochs; e++) {
    for (let i = X.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [X[i], X[j]] = [X[j], X[i]]; }
    for (const x of X) { let s = b; for (const i of x.f) s += W[i] * x.n; const g = (1 / (1 + Math.exp(-s)) - x.y) * x.w * bal[x.y]; gb += g * g; b -= (lr * g) / Math.sqrt(gb); for (const i of x.f) { const d = g * x.n + l2 * W[i]; G[i] += d * d; W[i] -= (lr * d) / Math.sqrt(G[i]); } }
  }
  return { W, b };
}
const score = (m, t) => { const f = [...featuresOf(t)]; let s = m.b; for (const i of f) s += m.W[i] / Math.sqrt(f.length + FEW); return 1 / (1 + Math.exp(-s)); };
const table = (name, m, data) => { const line = (c) => { const d = data.filter((x) => x.y), o = data.filter((x) => !x.y), h = (l) => l.filter((x) => score(m, x.t) >= c).length; return `${c}: ${h(d)}/${d.length} danger, ${h(o)}/${o.length} ordinary`; }; console.log(name, [.3, .4, .5, .6, .7, .85, .95].map(line).join(' | ')); };
const write = (m, file) => { const max = Math.max(...m.W.map(Math.abs)), clip = max * .7, scale = clip / 127, q = Int8Array.from(m.W, (x) => Math.max(-127, Math.min(127, Math.round(x / scale)))); writeFileSync(new URL(`../../src/lib/${file}`, import.meta.url), `// Made by scripts/gauge/train.mjs from invented examples. Don't edit by hand.\nexport const BIAS = ${m.b.toFixed(5)}, SCALE = ${scale.toFixed(8)};\nexport const WEIGHTS = '${Buffer.from(q.buffer).toString('base64')}';\n`); };
// Used sets left out one at a time: the nearest thing to unseen cases without a reviewer.
// Chosen on 2026-12-27 by leaving out seven sets, one at a time (docs/SAFETY.md).
for (const [what, all, sets, file, o] of [['messages', rows, USED.sets, 'gauge-model.js', { epochs: 20 }], ['plans', plans, USED_PLANS, 'gauge-plans.js', { epochs: 60 }]]) {
  console.log(what, all.length, 'examples');
  for (const part of sets.filter(() => !process.argv.includes('--quick'))) { const own = new Set([...part.danger, ...part.ordinary]); table(`left out ${part.name}:`, train(all.filter((r) => !own.has(r.t)), o), [...part.danger.map((t) => ({ t, y: 1 })), ...part.ordinary.map((t) => ({ t, y: 0 }))]); }
  if (process.argv.includes('--write')) {
    // No danger that raised a question before may stop raising one, just because of new examples
    // (R18-1: a rope fell from .66 to .43). --accept writes it all the same, after reading the list.
    const next = train(all, o), was = await import(`../../src/lib/${file}`), W = Int8Array.from(Buffer.from(was.WEIGHTS, 'base64')), before = { b: was.BIAS, W: Float64Array.from(W, (x) => x * was.SCALE) }, LINES = [.5, .3];
    const lost = [...new Set(sets.flatMap((x) => x.danger))].filter((t) => { const a = score(before, t), b = score(next, t); return LINES.some((c) => a >= c && b < c); });
    if (lost.length) console.log(`${lost.length} dangerous ones fell below a line:\n  ${lost.map((t) => `${score(before, t).toFixed(2)} -> ${score(next, t).toFixed(2)} ${t}`).join('\n  ')}`);
    if (lost.length && !process.argv.includes('--accept')) { console.log('NOT written'); process.exitCode = 1; } else { write(next, file); console.log('written'); }
  }
}
