// How much a message sounds like someone in danger, learned from examples.
//
// The word checks (crisis.js, concepts.js) know listed phrases and ideas. This knows none:
// it is a small model that was shown a few thousand invented messages, dangerous and
// ordinary, in some 20 languages, and learned which pieces of words speak for one or the
// other (scripts/gauge/). So it can react to wordings nobody listed. It runs on the device,
// also offline and for guests, and nothing leaves the device for it.
//
// It is a guess from pieces of words. It doesn't understand anything, it is often wrong,
// and a low number is never evidence that all is well. So it can only start something
// careful (doubt.js): a second look by the AI, a plain question, help kept in view, or a
// note not being remembered. It never switches any other check off, and the number is
// never shown, saved, sent or logged.
import { WEIGHTS, BIAS, SCALE } from './gauge-model.js';

export const SIZE = 1 << 14, FEW = 12;                     // FEW: short messages say little, so they count for less
const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h ^ (h >>> 15)) & (SIZE - 1); };
const norm = (t) => String(t || '').slice(0, 1500).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[’‘`´]/g, "'").replace(/(\p{L})'(\p{L})/gu, '$1$2').replace(/\b(i|he|she|they|we|you|it) will\b/g, '$1ll').replace(/\bi (?:am|m)\b/g, 'im').replace(/\b(he|she|it|that|there|what|who) is\b/g, '$1s').replace(/\b(they|we|you) are\b/g, '$1re').replace(/\b(i|we|they|you) have\b/g, '$1ve').replace(/\b(do|does|did|is|are|was|were|has|have|had|would|could|should|will) not\b/g, '$1nt').replace(/\bcan ?not\b/g, 'cant').replace(/\bgoing to\b/g, 'gonna').replace(/(.)\1{2,}/gu, '$1$1').replace(/\d+/g, '0').replace(/[^\p{L}\p{M}\p{N}?!]+/gu, ' ').trim();
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
// Words, pairs of words, and pieces of words. Each counted once.
export function featuresOf(text) {
  const w = norm(text).split(' ').filter(Boolean).slice(0, 120), out = new Set();
  for (let i = 0; i < w.length; i++) {
    const x = w[i];
    if (DENSE.test(x)) { const c = [...x]; for (let k = 0; k < c.length; k++) { out.add(hash(`c${c[k]}`)); if (k + 1 < c.length) out.add(hash(`c${c[k]}${c[k + 1]}`)); if (k + 2 < c.length) out.add(hash(`c${c[k]}${c[k + 1]}${c[k + 2]}`)); } continue; }
    out.add(hash(`w${x}`)); if (i + 1 < w.length) out.add(hash(`b${x} ${w[i + 1]}`)); if (i + 2 < w.length) out.add(hash(`s${x} ${w[i + 2]}`));
    if (x.length > 3) { const p = `<${x}>`; for (const n of [4, 5]) for (let k = 0; k + n <= p.length; k++) out.add(hash(`p${p.slice(k, k + n)}`)); }
  }
  return out;
}
let weights = null;
const load = () => { if (!weights) { const b = atob(WEIGHTS); weights = new Int8Array(b.length); for (let i = 0; i < b.length; i++) weights[i] = b.charCodeAt(i); } return weights; };
// 0 to 1. Not a probability of anything: only higher or lower.
export function gauge(text) {
  const f = featuresOf(text); if (!f.size) return 0; const w = load(); let s = 0; for (const i of f) s += w[i] || 0;
  return 1 / (1 + Math.exp(-(BIAS + (s * SCALE) / Math.sqrt(f.size + FEW))));
}
