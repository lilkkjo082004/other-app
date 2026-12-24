// What a companion looks like. Appearance is identity: it is separate from mood,
// saved on the companion, and the same on every reload and device.

export function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// First match wins, reading the companion's own description.
const TEMPERS = [
  ['dreamy', ['creativ', 'dreamy', 'poet', 'imaginat', 'artist', 'whims']],
  ['mystic', ['introspect', 'myster', 'old soul', 'philosoph', 'enigma']],
  ['playful', ['playful', 'chaotic', 'energ', 'bubbly', 'excit', 'goofy', 'silly', 'mischie', 'wild', 'enthusias']],
  ['bold', ['bold', 'fierce', 'fiery', 'confiden', 'opinionat', 'passion']],
  ['quiet', ['gentle', 'quiet', 'shy', 'reserved', 'observ', 'dry', 'stoic', 'calm', 'deadpan']],
  ['warm', ['warm', 'nurtur', 'caring', 'steady', 'sweet', 'tender', 'affection', 'loving']],
];
export function temperOf(comp) {
  const t = `${comp?.personality || ''} ${comp?.builderTraits ? Object.values(comp.builderTraits).flat().join(' ') : ''}`.toLowerCase();
  for (const [k, words] of TEMPERS) if (words.some((w) => t.includes(w))) return k;
  return TEMPERS[hashStr(comp?.id || comp?.name || 'x') % TEMPERS.length][0];
}

// Resting silhouettes. Units of the body radius, y up, all sitting on a flat
// base. `tips` are soft peaks: [x, height, width, sweep].
export const FORMS = {
  bun:    { name: 'Bun', w: 1.12, top: .84, taper: .10, eTop: .92, base: .58, tips: [], face: [0, 1], hover: 0 },
  curl:   { name: 'Curl', w: .98, top: .86, taper: .20, eTop: 1.0, base: .66, tips: [[.06, .46, .17, .20]], face: [0, 2], hover: 0 },
  pebble: { name: 'Pebble', w: 1.06, top: .68, taper: .04, eTop: .88, base: .52, tips: [[-.42, .10, .42, 0]], face: [0, 2], hover: 0 },
  crest:  { name: 'Crest', w: 1.05, top: .82, taper: .02, eTop: .80, base: .56, tips: [[-.60, .30, .21, -.06], [.60, .30, .21, .06]], face: [0, 0], hover: 0 },
  wisp:   { name: 'Wisp', w: .82, top: 1.16, taper: .30, eTop: 1.08, base: .74, tips: [[-.05, .30, .20, -.24]], face: [0, 0], hover: .10 },
  cloud:  { name: 'Cloud', w: 1.10, top: .72, taper: .02, eTop: .95, base: .60, tips: [[-.58, .13, .24, -.03], [.02, .27, .30, 0], [.62, .15, .24, .03]], face: [0, 2], hover: .03 },
};
// `base` picks how the body is coloured, `inside` what is suspended in it, and
// `veil` lays two soft tints across it.
//
// APPROVED is the owner-approved set (2026-12-24) and is what the app draws.
// STRONGER is a proposal that tells the six apart more clearly. It changes
// approved artwork, so it stays unused until the owner chooses it.
const M = (name, o) => ({ name, base: 'clear', inside: 'sparkles', veil: null, ...o });
export const APPROVED = {
  jelly:    M('Translucent jelly', { body: .93, gloss: .85, rim: .50, inner: .60, count: 5 }),
  opal:     M('Opalescent gel', { body: .95, gloss: .70, rim: .60, inner: .50, count: 4, veil: ['#ffd9ec', '#c9f0ff', .42] }),
  frosted:  M('Frosted gel', { body: .96, gloss: .28, rim: .72, inner: .42, count: 3, veil: ['#ffffff', '#ffffff', .16] }),
  iris:     M('Iridescent jelly', { body: .93, gloss: .80, rim: .55, inner: .55, count: 4, veil: ['#8fe9ff', '#ffb3f1', .46] }),
  starlit:  M('Starlit jelly', { body: .95, gloss: .75, rim: .46, inner: .62, count: 13 }),
  gradient: M('Gradient jelly', { body: .94, gloss: .78, rim: .50, inner: .50, count: 5, veil: ['#ffe7c4', '#8f7bff', .38] }),
};
export const STRONGER = {
  jelly:    M('Translucent jelly', { body: .95, gloss: .95, rim: .62, inner: .85, inside: 'bubbles', count: 6 }),
  opal:     M('Opalescent gel', { body: .97, gloss: .62, rim: .70, inner: .35, base: 'milky', count: 2 }),
  frosted:  M('Frosted gel', { body: 1, gloss: .12, rim: .85, inner: .30, base: 'matte', texture: 'frost', inside: 'none', count: 0 }),
  iris:     M('Iridescent jelly', { body: .95, gloss: .90, rim: .60, inner: .40, base: 'pearl', texture: 'film', count: 2 }),
  starlit:  M('Starlit jelly', { body: .98, gloss: .70, rim: .50, inner: .40, base: 'deep', texture: 'nebula', count: 12 }),
  gradient: M('Gradient jelly', { body: .95, gloss: .80, rim: .50, inner: .20, base: 'blend', texture: 'layers', count: 3 }),
};
export const MATERIALS = APPROVED;
const LOOKS = {
  warm: [['bun'], ['jelly', 'gradient', 'opal']], playful: [['curl'], ['jelly', 'iris', 'gradient']], quiet: [['pebble'], ['frosted', 'opal', 'jelly']],
  bold: [['crest'], ['gradient', 'jelly', 'iris']], mystic: [['wisp'], ['starlit', 'iris', 'frosted']], dreamy: [['cloud'], ['opal', 'starlit', 'frosted']],
};

// Secondary leanings blend in, so companions aren't boxed into one type.
const LEANINGS = [
  [/warm|nurtur|caring|tender|kind|sweet|affection/, { height: -.03, width: .04, eyeSize: .03 }],
  [/energ|playful|bubbly|goofy|silly|lively|wild|enthusias/, { height: .03, eyeSize: .06, lean: .03 }],
  [/quiet|thoughtful|shy|gentle|reserved|soft|calm|observ/, { height: -.03, width: -.03, eyeGap: .04 }],
  [/bold|confident|fierce|direct|protective|driven|opinion/, { width: .04, eyeGap: .04 }],
  [/myster|introspect|deep|dream|intense|aloof|old soul/, { height: .05, width: -.03, eyeGap: -.03 }],
];

// `comp.look` is the only saved appearance state:
//   absent            original round body (everyone from before the update)
//   { style: 'new' }  the frozen shape and material below
//   { style: 'original' }  went back; the new shape is kept for next time
// Colour, name, voice, memories and bonds are separate fields and never touched.
export const LOOK_VERSION = 2;
export const SPARKLES = ['scatter', 'arc', 'cluster', 'swirl'];   // how the points inside are arranged
export function makeLook(comp, style = 'new') {
  const seed = hashStr(String(comp?.id || comp?.name || 'x')), [forms, mats] = LOOKS[temperOf(comp)], r = mulberry32(seed ^ 0x51ed), t = `${comp?.personality || ''} ${comp?.quirk || ''}`.toLowerCase();
  const v = { width: .95 + r() * .10, height: .94 + r() * .12, lean: (r() - .5) * .08, eyeSize: .93 + r() * .14, eyeGap: .94 + r() * .12,
    // finer traits, all within the approved silhouette and material
    mouth: .90 + r() * .20, cheek: .70 + r() * .55, brow: r() < .45 ? .22 + r() * .16 : 0, gloss: .82 + r() * .30, rim: .85 + r() * .30, tint: (r() - .5) * 16,
    bob: .82 + r() * .40, blink: .75 + r() * .60, tiltBias: (r() - .5) * 5 };
  const sparkle = SPARKLES[Math.floor(r() * SPARKLES.length)], extra = Math.floor(r() * 4) - 1;
  for (const [re, add] of LEANINGS) if (re.test(t)) for (const k of Object.keys(add)) v[k] += add[k];
  for (const k of Object.keys(v)) v[k] = Math.round(v[k] * 1000) / 1000;
  return { v: LOOK_VERSION, style, form: forms[seed % forms.length], material: mats[(seed >>> 5) % mats.length], seed, sparkle, extra, ...v };
}
const valid = (l) => l?.v === LOOK_VERSION && FORMS[l.form] && MATERIALS[l.material];
export const wearsNew = (comp) => comp?.look?.style === 'new' && !!valid(comp.look);
export const appearanceOf = (comp) => (valid(comp?.look) ? comp.look : makeLook(comp));
// The one change a switch makes. The new shape is worked out once, then kept.
export const switchLook = (comp, style) => ({ look: { ...appearanceOf(comp), style: style === 'new' ? 'new' : 'original' } });

// Closed outline as N points evenly spaced along its length, y down, centred on
// (0,0), with the base always at BASE_Y so every form sits on the same floor line.
export const BASE_Y = .80;
export function outline(look, N) {
  const f = FORMS[look.form], D = 720, raw = [];
  for (let i = 0; i < D; i++) {
    const a = (i / D) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    let x, y;
    if (s >= 0) { y = f.top * p(s, f.eTop); x = f.w * p(c, .94) * (1 - f.taper * p(s, 1.4)); } else { y = BASE_Y * -1 * Math.abs(s) ** f.base * 1; x = f.w * p(c, .80); }
    if (s > 0) for (const [tx, h, w, sweep] of f.tips) { const g = Math.exp(-(((x - tx) / w) ** 2)) * Math.min(1, s * 1.6); y += h * g; x += sweep * g * g; }
    raw.push([(x + (y + BASE_Y) * look.lean) * look.width, s >= 0 ? y * look.height : y]);
  }
  const L = [0]; for (let i = 1; i <= D; i++) { const a = raw[i - 1], b = raw[i % D]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const out = []; let k = 0;
  for (let i = 0; i < N; i++) { const t = L[D] * i / N; while (L[k + 1] < t) k++; const u = (t - L[k]) / (L[k + 1] - L[k] || 1), a = raw[k % D], b = raw[(k + 1) % D]; out.push([a[0] + (b[0] - a[0]) * u, -(a[1] + (b[1] - a[1]) * u)]); }
  return out;
}
