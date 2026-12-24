// A companion's lasting appearance: who they are, not how they feel. Built once
// from their identity and personality, then saved on the companion, so it never
// changes on reload or when their mood, name, or color does. Mood is applied on
// top at draw time (lib/mood.js) and is never written here.
export const LOOK_VERSION = 1;
export const MATERIALS = ['jelly', 'opal', 'frosted', 'iridescent', 'starlit'];

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Leanings, not types: a companion can match several, and each only nudges.
const LEANINGS = [
  { when: /warm|nurtur|caring|tender|kind|sweet|affection/, height: -0.05, breadth: 0.06, bounce: 0.05, pace: -0.15, glow: 0.12 },
  { when: /energ|playful|bubbly|goofy|silly|lively|wild|excit/, lopsided: 0.35, bounce: 0.35, pace: 0.35, gaze: 0.2 },
  { when: /quiet|thoughtful|shy|gentle|reserved|soft|calm/, height: -0.06, breadth: -0.05, bounce: -0.15, pace: -0.2, tilt: 0.3 },
  { when: /bold|confident|fierce|direct|protective|driven/, breadth: 0.12, base: 0.25, bounce: -0.05, gaze: 0.3 },
  { when: /myster|introspect|deep|dream|intense|aloof|enigma/, height: 0.16, breadth: -0.07, float: 0.5, pace: -0.25, glow: -0.05 },
];

export function makeLook(comp) {
  const seed = hash(String(comp?.id || comp?.name || 'x'));
  const r = (i) => ((Math.imul(seed ^ Math.imul(i + 1, 0x9E3779B1), 0x85EBCA6B) >>> 0) / 4294967296);
  const words = `${comp?.personality || ''} ${comp?.quirk || ''}`.toLowerCase();
  const sum = { height: 0, breadth: 0, base: 0, lopsided: 0, bounce: 0, pace: 0, glow: 0, gaze: 0, tilt: 0, float: 0 };
  for (const l of LEANINGS) if (l.when.test(words)) for (const k of Object.keys(sum)) sum[k] += l[k] || 0;
  const f = (v, lo, hi) => Math.round(clamp(v, lo, hi) * 1000) / 1000;
  return {
    v: LOOK_VERSION, seed,
    shape: {
      height: f(1 + sum.height + (r(1) - 0.5) * 0.16, 0.82, 1.26),
      breadth: f(1 + sum.breadth + (r(2) - 0.5) * 0.16, 0.84, 1.22),
      base: f(0.25 + sum.base + r(3) * 0.35, 0, 1),               // 0 round, 1 settled and wide at the bottom
      lopsided: f(0.15 + sum.lopsided + r(4) * 0.3, 0, 1),
    },
    face: { eyeSize: f(0.9 + r(5) * 0.25, 0.85, 1.2), eyeGap: f(0.9 + r(6) * 0.25, 0.85, 1.2), brows: r(7) > 0.55 },
    material: { kind: MATERIALS[Math.floor(r(8) * MATERIALS.length)], clarity: f(0.45 + r(9) * 0.35, 0.3, 0.85), glow: f(0.5 + sum.glow + (r(10) - 0.5) * 0.2, 0.25, 0.8), sparkle: f(r(11) * 0.5, 0, 0.5) },
    motion: { bounce: f(0.45 + sum.bounce + (r(12) - 0.5) * 0.15, 0.1, 0.95), pace: f(1 + sum.pace + (r(13) - 0.5) * 0.2, 0.55, 1.5), float: f(sum.float, 0, 0.6), gaze: f(0.5 + sum.gaze, 0.2, 1), tilt: f(sum.tilt + r(14) * 0.2, 0, 0.6) },
  };
}
// Give a companion their look if they don't have one; never replace it.
export const ensureLook = (comp) => (comp?.look?.v ? comp : { ...comp, look: makeLook(comp) });
