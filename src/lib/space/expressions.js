// Expressions are parameters, so any one can ease into any other.
//   top / bot   how far the upper and lower lids open (bot < 0 smiles the eye,
//               top < 0 closes it)      rx    eye width
//   mouthW, mouthCurve, open            brow, browY   inner-brow tilt and lift
//   droop, tilt, cheek, gx, gy          eye drop, head tilt, blush, resting gaze
const E = (o) => ({ top: 5.2, bot: 5.0, rx: 4.1, mouthW: 4.6, mouthCurve: 2.4, open: 0, brow: 0, browY: 0, browA: 0, droop: 0, tilt: 0, cheek: .28, gx: 0, gy: 0, ...o });
export const EXPRESSIONS = {
  neutral: E({ mouthCurve: .8, cheek: .18 }),
  content: E({}),
  happy: E({ top: 5.2, bot: 1.6, mouthW: 5.6, mouthCurve: 4.2, cheek: .5 }),
  excited: E({ top: 6.4, bot: 5.6, rx: 4.6, mouthW: 5, open: 3.1, brow: .1, browY: 1.6, browA: .5, cheek: .55 }),
  curious: E({ top: 5.9, bot: 5.2, mouthW: 3, mouthCurve: 1.2, brow: .3, browY: 1, browA: .45, tilt: 7, gy: -.8 }),
  amused: E({ top: 4.6, bot: -1.2, mouthW: 5.4, mouthCurve: 4, cheek: .5, tilt: -3 }),
  thoughtful: E({ top: 4.4, bot: 4.6, mouthW: 3, mouthCurve: .5, gy: -1.6, gx: .8, tilt: 3, cheek: .2 }),
  confused: E({ top: 5.4, bot: 4.6, mouthW: 3.6, mouthCurve: -1.2, brow: .8, browY: .6, browA: .55, tilt: -8, cheek: .18 }),
  concerned: E({ top: 5, bot: 4.8, mouthW: 3.8, mouthCurve: -1.3, brow: .9, browA: .6, droop: .4, cheek: .18 }),
  embarrassed: E({ top: 3.6, bot: 3.8, mouthW: 3.4, mouthCurve: 1.2, gy: 1.6, gx: -1, tilt: 4, cheek: .95 }),
  surprised: E({ top: 6.8, bot: 6.2, rx: 4.5, mouthW: 2.4, open: 2.6, browY: 2.4, browA: .55 }),
  sleepy: E({ top: 1.4, bot: 3.8, mouthW: 3.2, mouthCurve: 1.4, droop: 1.4, cheek: .3 }),
  relaxed: E({ top: 2.9, bot: 3.6, mouthW: 4.6, mouthCurve: 2.6, droop: .6, cheek: .4 }),
  focused: E({ top: 3.5, bot: 4.0, mouthW: 2.8, mouthCurve: .5, gy: 1.8, cheek: .22, brow: -.2, browA: .25 }),
  asleep: E({ top: -1.6, bot: 2.6, mouthW: 2.6, mouthCurve: 1.4, droop: 1.8, cheek: .42 }),
  soft: E({ top: 4.0, bot: 4.0, mouthW: 4.2, mouthCurve: 2.0, brow: .4, browA: .3, droop: .8, cheek: .36 }),
  held: E({ top: 5.8, bot: 2.4, rx: 4.4, mouthW: 4.2, open: 2.7, browY: 1.4, browA: .35, cheek: .7 }),
};
const KEYS = Object.keys(EXPRESSIONS.neutral);
export const expression = (k) => EXPRESSIONS[k] || EXPRESSIONS.content;
export function easeExpression(cur, target, dt, rate = 9) { const u = 1 - Math.exp(-dt * rate); for (const k of KEYS) cur[k] += (target[k] - cur[k]) * u; return cur; }

const n = (v) => v.toFixed(2);
export const eyePath = (cx, cy, rx, top, bot) => { const t = top * 1.33, b = bot * 1.33; return `M${n(cx - rx)} ${n(cy)}C${n(cx - rx)} ${n(cy - t)} ${n(cx + rx)} ${n(cy - t)} ${n(cx + rx)} ${n(cy)}C${n(cx + rx)} ${n(cy + b)} ${n(cx - rx)} ${n(cy + b)} ${n(cx - rx)} ${n(cy)}Z`; };
export const mouthPath = (cx, cy, w, curve, open) => open > .35
  ? `M${n(cx - w * .72)} ${n(cy)}Q${n(cx)} ${n(cy - open * .5)} ${n(cx + w * .72)} ${n(cy)}Q${n(cx + w * .6)} ${n(cy + open * 1.7)} ${n(cx)} ${n(cy + open * 1.8)}Q${n(cx - w * .6)} ${n(cy + open * 1.7)} ${n(cx - w * .72)} ${n(cy)}Z`
  : `M${n(cx - w)} ${n(cy)}Q${n(cx)} ${n(cy + curve)} ${n(cx + w)} ${n(cy)}Q${n(cx)} ${n(cy + curve + .1)} ${n(cx - w)} ${n(cy)}Z`;
