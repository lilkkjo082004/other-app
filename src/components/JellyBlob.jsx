import React, { useRef, useEffect, useMemo, useId } from 'react';
import { appearanceOf, outline, mulberry32, MATERIALS, FORMS } from '../lib/space/look.js';
import { expression, easeExpression, eyePath, mouthPath } from '../lib/space/expressions.js';

// A companion rendered as a squishy blob of "goop": a soft gel body you can
// poke, drag and smear with a thumb or an Apple Pencil. The surface is a ring
// of spring-loaded points with neighbour cohesion, so deformation spreads and
// wobbles like jelly instead of spiking. Pointer Events cover touch + pen
// (pressure deepens the pull). Pure SVG + one requestAnimationFrame loop; the
// path is updated imperatively so React never re-renders per frame.
//
// Silhouette and material are identity (lib/space/look.js), expressions
// are mood (lib/space/expressions.js), colour is the companion's own. The three
// never affect each other. Bounciness is personality-derived and overridable.

const VB = 120;          // viewBox units
const CX = 60, CY = 60;  // centre
const R = 38;            // rest radius
const N = 28;            // surface points (more = smoother tendrils when pulled)
const PAD = 20;          // viewBox room for tendrils and glow, the same at every size
const STEP = 1 / 60;     // physics step, so jelly feels the same at 60 and 120 Hz
const EYE_GAP = 9.2, EYE_Y = -5.5, MOUTH_Y = 5.4;
// Body geometry other screens need in order to place a companion on a floor.
export const BLOB_BOX = { view: VB + PAD * 2, pad: PAD, body: R * 2, baseY: CY + 0.80 * R };

const cl = (n) => Math.max(0, Math.min(255, n));
function hexToRgb(h) {
  h = (h || '#7c5bf5').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const toHex = (r, g, b) => '#' + [r, g, b].map((x) => cl(Math.round(x)).toString(16).padStart(2, '0')).join('');
const lighten = (hex, a = 0.5) => { const [r, g, b] = hexToRgb(hex); return toHex(r + (255 - r) * a, g + (255 - g) * a, b + (255 - b) * a); };
const darken = (hex, a = 0.55) => { const [r, g, b] = hexToRgb(hex); return toHex(r * (1 - a), g * (1 - a), b * (1 - a)); };
// Rotate a colour's hue, for materials that carry a second tone.
function shift(hex, deg) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4, f = (n) => { const k = (n + (h * 60 + deg + 720) / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return toHex(f(0), f(8), f(4));
}
const bright = (hex) => { const [r, g, b] = hexToRgb(hex); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
// Three body tones per material: lit side, middle, shaded side.
const TONES = {
  clear: (c) => [lighten(c, 0.46), lighten(c, 0.08), darken(c, 0.30)],
  milky: (c) => [lighten(c, 0.80), lighten(c, 0.52), lighten(c, 0.22)],
  matte: (c) => [lighten(c, 0.34), lighten(c, 0.20), darken(c, 0.10)],
  pearl: (c) => [lighten(c, 0.55), lighten(c, 0.14), darken(c, 0.22)],
  deep: (c) => { const k = Math.min(1, bright(c) + 0.25); return [lighten(c, 0.12), darken(c, 0.30 * k), darken(c, 0.66 * k)]; },
  blend: (c) => [lighten(c, 0.36), lighten(c, 0.05), shift(c, 62)],
};
// A face has to read on any color someone picks. Bodies too dark for their own
// eyes are lifted just until they do; every other color is left alone.
const lum = (hex) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, [r, g, b] = hexToRgb(hex); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const readable = (tones, eye) => { let t = tones; for (let i = 0; i < 24 && (lum(t[1]) + 0.05) / (lum(eye) + 0.05) < 3.1; i++) t = t.map((c) => lighten(c, 0.05)); return t; };
const quiet = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!document.querySelector('.other-calm'); } catch (e) { return false; } };

// How bouncy a companion's goop is, 0 (firm, calm) .. 1 (loose, lively).
function personalityBounce(comp) {
  const t = `${comp?.personality || ''} ${comp?.quirk || ''} ${comp?.builderTraits ? Object.values(comp.builderTraits).flat().join(' ') : ''}`.toLowerCase();
  const has = (...w) => w.some((x) => t.includes(x));
  if (has('energ', 'bold', 'fiery', 'bubbly', 'excit', 'vivac', 'passion', 'wild', 'playful', 'goofy', 'silly')) return 0.92;
  if (has('warm', 'affection', 'nurtur', 'caring', 'loving', 'sweet', 'tender')) return 0.6;
  if (has('shy', 'reserved', 'quiet', 'gentle', 'soft', 'timid')) return 0.45;
  if (has('cool', 'dry', 'sarcas', 'aloof', 'stoic', 'calm', 'grounded', 'deadpan')) return 0.22;
  return 0.55;
}

// Surface detail for each finish, drawn once and clipped to the body. Soft and
// low in contrast, so faces stay easy to read. Fixed shapes, no filters: cheap on phones.
const dots = (n, seed, r0, r1) => { const r = mulberry32(seed); let d = ''; for (let i = 0; i < n; i++) { const x = 12 + r() * 96, y = 14 + r() * 86, q = r0 + r() * (r1 - r0); d += `M${(x - q).toFixed(1)} ${y.toFixed(1)}a${q.toFixed(2)} ${q.toFixed(2)} 0 1 0 ${(q * 2).toFixed(2)} 0a${q.toFixed(2)} ${q.toFixed(2)} 0 1 0 ${(-q * 2).toFixed(2)} 0`; } return d; };
const FROST = [dots(190, 5, .25, .6), dots(60, 9, .5, 1)], DUST = dots(70, 21, .18, .5);
const Texture = React.memo(({ kind, color, id }) => {
  if (kind === 'frost') return <g fill="#fff"><path d={FROST[0]} opacity="0.42" /><path d={FROST[1]} opacity="0.20" /></g>;
  if (kind === 'nebula') return <g><defs><radialGradient id={`${id}n`}><stop offset="0%" stopColor={shift(lighten(color, 0.45), 40)} stopOpacity="0.75" /><stop offset="100%" stopColor={shift(color, 40)} stopOpacity="0" /></radialGradient></defs><ellipse cx="66" cy="80" rx="46" ry="13" transform="rotate(-24 66 80)" fill={`url(#${id}n)`} /><path d={DUST} fill="#fff" opacity="0.7" /></g>;
  if (kind === 'film') return <g fill="none" strokeLinecap="round">{[['M8 84C30 62 40 98 62 80S96 60 114 72', '#fff', 11, .10], ['M8 84C30 62 40 98 62 80S96 60 114 72', '#fff', 5, .13], ['M10 40C34 22 52 38 70 22s28-8 42 0', '#ffd0f2', 10, .16], ['M8 98C34 80 44 108 68 94s30-14 48-8', '#aef6ff', 9, .18]].map(([d, c, w, o], k) => <path key={k} d={d} stroke={c} strokeWidth={w} opacity={o} />)}</g>;
  return <g><path d="M0 74C22 66 36 82 60 74s38-10 60-2v50H0z" fill={shift(color, 40)} opacity="0.34" /><path d="M0 90C24 82 40 98 64 90s36-8 56-2v40H0z" fill={shift(lighten(color, 0.2), 78)} opacity="0.42" /></g>;
});

export default function JellyBlob({ comp, size = 110, interactive = false, poke = null, pokes = null, bump = 0, grabbed = false, softness = null, vitality = 1, mood = null, face = true, glow = true, sigil = true, poseRef = null, awake = false, style }) {
  const color = comp?.color?.primary || '#7c5bf5';
  const glowC = comp?.color?.glow || `${color}66`;
  const look = useMemo(() => appearanceOf(comp), [comp?.look, comp?.id]);
  const seed = look.seed, mat = MATERIALS[look.material];
  const inner = shift(color, look.tint || 0), tones = readable(TONES[mat.base](color), darken(color, 0.78));
  const gid = `b${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // Resting surface (this companion's own silhouette) + the constellation of
  // sparkles suspended inside that marks who they are.
  const rest = useMemo(() => {
    const rnd = mulberry32(seed), pts = outline(look, N);
    const bx = pts.map((p) => p[0] * R), by = pts.map((p) => p[1] * R);
    const stars = [];
    const count = mat.count ? Math.max(2, mat.count + (look.extra || 0)) : 0, phase = rnd() * 6.28, home = [CX + (rnd() < 0.5 ? -1 : 1) * 22, CY + 14 + rnd() * 8];
    // The same few points, laid out as this companion's own little constellation.
    const place = (i) => {
      const u = count > 1 ? i / (count - 1) : 0.5, W = R * FORMS[look.form].w;
      if (look.sparkle === 'arc') { const a = Math.PI * (0.12 + 0.76 * u); return [CX - Math.cos(a) * W * 0.74, CY + 6 + Math.sin(a) * R * 0.52 + rnd() * 3]; }
      if (look.sparkle === 'cluster') { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * 13; return [home[0] + Math.cos(a) * q, home[1] + Math.sin(a) * q * 0.7 - 4]; }
      if (look.sparkle === 'swirl') { const a = phase + u * 5.2, q = 0.46 + 0.36 * u; return [CX + Math.cos(a) * q * W, CY + 5 + Math.sin(a) * q * R * 0.72]; }
      return null;
    };
    for (let i = 0; i < count; i++) {
      // Keep the face clear: sparkles gather around it, not over it.
      const at = place(i); let x = at ? at[0] : CX, y = at ? at[1] : CY;
      for (let k = 0; k < 12 && Math.abs(x - CX) < 19 && Math.abs(y - CY + 1) < 12; k++) { const a = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * 0.82; x = CX + Math.cos(a) * rad * R * FORMS[look.form].w; y = CY + 5 + Math.sin(a) * rad * R * 0.7; }
      stars.push({ x, y, r: 0.5 + rnd() * (mat.count > 8 ? 0.9 : 1.3), o: 0.35 + rnd() * 0.5 });
    }
    return { bx, by, stars, faceX: FORMS[look.form].face[0], faceY: FORMS[look.form].face[1] };
  }, [seed, look, mat]);

  let bounce = softness != null ? Math.max(0, Math.min(1, softness)) : personalityBounce(comp);
  // Mood nudges bounciness: a lit-up companion jiggles a touch more, a low or
  // sleepy one settles calmer — without touching the user's chosen colour.
  if (mood && typeof mood.energy === 'number') bounce = Math.max(0, Math.min(1, bounce + (mood.energy - 0.5) * 0.3));

  const pathRef = useRef(null), clipRef = useRef(null), rimRef = useRef(null), innerRef = useRef(null);
  const simRef = useRef(null);
  const pokesRef = useRef(new Map());  // pointerId -> {x,y,pressure} in viewBox units (multi-touch, own handlers)
  const propPokeRef = useRef(null);    // single external poke (legacy)
  const propPokesRef = useRef(null);   // external multi-touch array (e.g. The Space)
  const bumpRef = useRef(bump);
  const paramsRef = useRef({});
  const svgRef = useRef(null);
  // Face elements (updated imperatively each frame — blink, gaze, expression).
  const faceGRef = useRef(null);
  const eyeLRef = useRef(null), eyeRRef = useRef(null), shineRef = useRef(null);
  const cheekRef = useRef(null), mouthRef = useRef(null), browLRef = useRef(null), browRRef = useRef(null);
  const exprRef = useRef(null);
  const moodRef = useRef(null);
  const blinkRef = useRef({ next: 1.2 + (seed % 100) / 40, closing: 0 });
  useEffect(() => { moodRef.current = mood; }, [mood]);

  // Keep live params/poke for the rAF loop without restarting it.
  useEffect(() => {
    paramsRef.current = {
      k: 0.15 - 0.07 * bounce,          // spring stiffness (looser = bouncier/gooier)
      damp: 0.84 - 0.16 * bounce,       // velocity retention per frame
      coupling: 0.16,                    // neighbour cohesion (goop, not spikes)
      pull: 0.85,                        // adhesion — grabbed patch clings to the finger
      reach: R * 1.15,                   // LOCAL grab radius, so pulling stretches a
                                         // patch into a tendril instead of flattening
                                         // the whole body toward the fingers
      maxStretch: R * 1.9,               // how far the surface can be pulled (tendrils)
      wobble: R * 0.028 * (0.45 + 0.55 * vitality),
      grabbed,
    };
  }, [bounce, vitality, grabbed]);
  useEffect(() => { propPokeRef.current = poke; }, [poke]);
  useEffect(() => { propPokesRef.current = pokes; }, [pokes]);

  // A pet/tap "boing": kick every point outward, then it jiggles back.
  useEffect(() => {
    if (bump === bumpRef.current) return;
    bumpRef.current = bump;
    const s = simRef.current; if (!s) return;
    for (let i = 0; i < N; i++) {
      const len = Math.hypot(rest.bx[i], rest.by[i]) || 1;
      s.vx[i] += (rest.bx[i] / len) * R * 0.5;
      s.vy[i] += (rest.by[i] / len) * R * 0.5;
    }
  }, [bump, rest]);

  useEffect(() => {
    simRef.current = { dx: new Float64Array(N), dy: new Float64Array(N), vx: new Float64Array(N), vy: new Float64Array(N) };
    const s = simRef.current;
    let raf, t = 0, mounted = true, last = 0, acc = 0, skip = false;
    const still = quiet();

    const frame = (now) => {
      if (!mounted) return;
      raf = requestAnimationFrame(frame);
      const held = pokesRef.current.size > 0 || (propPokesRef.current && propPokesRef.current.length > 0) || !!propPokeRef.current;
      // Idle jelly is drawn every other frame; touched jelly gets every frame.
      skip = !held && !skip;
      if (skip) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : STEP); last = now; acc = Math.min(acc + dt, 0.05); t += dt;
      while (acc >= STEP - 1e-4) { step(); acc -= STEP; }
      draw(dt);
    };

    const getActives = () => (interactive
      ? Array.from(pokesRef.current.values())
      : (propPokesRef.current && propPokesRef.current.length ? propPokesRef.current
        : (propPokeRef.current ? [propPokeRef.current] : [])));

    const step = () => {
      const P = paramsRef.current;
      // All fingers currently on this blob (multi-touch): own touches when
      // interactive, else a single external poke (e.g. dragging in The Space).
      const actives = getActives();
      const grabbed = interactive ? actives.length > 0 : (P.grabbed || actives.length > 0);
      // Springs go softer while held, so pulling feels like gooey slime that
      // stretches, then it firms up to recover once you let go.
      const k = grabbed ? P.k * 0.72 : P.k;
      const reach = P.reach || R * 2, maxStretch = P.maxStretch || R * 2;
      const ndx = new Float64Array(N), ndy = new Float64Array(N);
      const restScale = grabbed ? 0.96 : 1;

      for (let i = 0; i < N; i++) {
        const prev = (i - 1 + N) % N, next = (i + 1) % N;
        // target rest = own base point, breathing in/out a touch
        const len = Math.hypot(rest.bx[i], rest.by[i]) || 1;
        const wob = still ? 0 : (P.wobble || 0) * Math.sin(t * 1.6 + i * (Math.PI * 4 / N));
        const tx = rest.bx[i] * restScale + (rest.bx[i] / len) * wob;
        const ty = rest.by[i] * restScale + (rest.by[i] / len) * wob;

        let ax = -k * (s.dx[i] - (tx - rest.bx[i]));
        let ay = -k * (s.dy[i] - (ty - rest.by[i]));
        // neighbour cohesion — spread deformation smoothly
        ax += P.coupling * ((s.dx[prev] + s.dx[next]) / 2 - s.dx[i]);
        ay += P.coupling * ((s.dy[prev] + s.dy[next]) / 2 - s.dy[i]);

        // finger adhesion: nearby surface clings and stretches toward EACH
        // touch point — two fingers can pull the body apart into tendrils.
        const px = CX + rest.bx[i] + s.dx[i], py = CY + rest.by[i] + s.dy[i];
        for (const a of actives) {
          const dxp = a.x - px, dyp = a.y - py;
          const dist = Math.hypot(dxp, dyp);
          const w = Math.max(0, 1 - dist / reach);
          if (w > 0) {
            const f = P.pull * w * w * (0.55 + (a.pressure || 0.5));
            ax += dxp * f; ay += dyp * f;
          }
        }

        s.vx[i] = (s.vx[i] + ax) * P.damp;
        s.vy[i] = (s.vy[i] + ay) * P.damp;
        ndx[i] = s.dx[i] + s.vx[i];
        ndy[i] = s.dy[i] + s.vy[i];
        const m = Math.hypot(ndx[i], ndy[i]);
        if (m > maxStretch) { ndx[i] *= maxStretch / m; ndy[i] *= maxStretch / m; }
      }
      s.dx.set(ndx); s.dy.set(ndy);
    };

    const cur = exprRef.current || (exprRef.current = { ...expression('content') });
    const draw = (dt) => {
      // smooth closed path through the deformed points (midpoint quadratics)
      const X = new Array(N), Y = new Array(N);
      let cdx = 0, cdy = 0;
      for (let i = 0; i < N; i++) { X[i] = CX + rest.bx[i] + s.dx[i]; Y[i] = CY + rest.by[i] + s.dy[i]; cdx += s.dx[i] / N; cdy += s.dy[i] / N; }
      const mx = (a, b) => (X[a] + X[b]) / 2, my = (a, b) => (Y[a] + Y[b]) / 2;
      let d = `M ${mx(N - 1, 0).toFixed(2)} ${my(N - 1, 0).toFixed(2)}`;
      for (let i = 0; i < N; i++) d += ` Q ${X[i].toFixed(2)} ${Y[i].toFixed(2)} ${mx(i, (i + 1) % N).toFixed(2)} ${my(i, (i + 1) % N).toFixed(2)}`;
      d += ' Z';
      pathRef.current?.setAttribute('d', d); clipRef.current?.setAttribute('d', d); rimRef.current?.setAttribute('d', d);
      // Light and sparkles sit inside the gel, so they lag the surface a little.
      innerRef.current?.setAttribute('transform', `translate(${(cdx * 0.6).toFixed(2)} ${(cdy * 0.6).toFixed(2)})`);

      // ---- face: expression, blink, gaze (imperative, no React re-render) ----
      if (!faceGRef.current) return;
      const actives = getActives(), P = paramsRef.current, pose = poseRef?.current || {}, mv = moodRef.current;
      const grabbed = interactive ? actives.length > 0 : (P.grabbed || actives.length > 0);
      const key = grabbed ? 'held' : (pose.expression || (mv && mv.expression) || (vitality < 0.34 ? 'sleepy' : 'content'));
      easeExpression(cur, expression(key), dt);

      const bk = blinkRef.current;
      if (t >= bk.next && !bk.closing) bk.closing = t;
      let shut = 0;
      if (bk.closing) {
        const el = t - bk.closing;
        if (el >= 0.17) { bk.closing = 0; bk.next = t + (look.blink || 1) * 2.4 + (Math.sin(t * 1.7 + seed) + 1) * 1.6; } else shut = 1 - Math.abs(el - 0.085) / 0.085;
      }
      if (cur.top < 1 || awake) shut = 0;

      // Gaze: the nearest finger, else whatever they are attending to, else a wander.
      let gx = cur.gx + (still ? 0 : Math.sin(t * 0.41 + seed) * 0.9), gy = cur.gy + (still ? 0 : Math.cos(t * 0.33 + seed) * 0.6);
      if (actives.length) {
        let best = actives[0], bd = 1e9;
        for (const a of actives) { const dd = Math.hypot(a.x - CX, a.y - CY); if (dd < bd) { bd = dd; best = a; } }
        const ang = Math.atan2(best.y - (CY + EYE_Y), best.x - CX); gx = Math.cos(ang) * 2.4; gy = Math.sin(ang) * 1.9;
      } else if (pose.gaze) { gx = gx * 0.35 + pose.gaze.x * 2.2; gy = gy * 0.35 + pose.gaze.y * 1.8; }
      cur.lx = (cur.lx ?? gx) + (gx - (cur.lx ?? gx)) * Math.min(1, dt * 8); cur.ly = (cur.ly ?? gy) + (gy - (cur.ly ?? gy)) * Math.min(1, dt * 8);
      const turn = pose.turn || 0; cur.turn = (cur.turn ?? turn) + (turn - (cur.turn ?? turn)) * Math.min(1, dt * 7);
      const T = cur.turn, fx = CX + rest.faceX + T * 9 + cur.lx, fy = CY + rest.faceY + cur.ly;
      faceGRef.current.setAttribute('transform', `translate(${cdx.toFixed(2)} ${cdy.toFixed(2)}) rotate(${((look.tiltBias || 0) + cur.tilt * (T < 0 ? -1 : 1)).toFixed(2)} ${CX} ${CY})`);
      const ey = fy + EYE_Y + cur.droop, top = cur.top + (-0.5 - cur.top) * shut, bot = cur.bot + (0.9 - cur.bot) * shut;
      const far = 1 - Math.abs(T) * 0.16, EYE_DX = EYE_GAP * look.eyeGap, xl = fx - EYE_DX * (T < 0 ? far : 1), xr = fx + EYE_DX * (T > 0 ? far : 1), rl = cur.rx * look.eyeSize * (T < 0 ? far : 1), rr = cur.rx * look.eyeSize * (T > 0 ? far : 1);
      eyeLRef.current?.setAttribute('d', eyePath(xl, ey, rl, top, bot)); eyeRRef.current?.setAttribute('d', eyePath(xr, ey, rr, top, bot));
      if (shineRef.current) {
        const ox = cur.lx * 0.25, vis = Math.max(0, Math.min(1, (top + Math.min(bot, 3) - 3.4) / 2.5)), hy = ey - Math.max(0, top) * 0.42, ly = ey + Math.min(bot, 3) * 0.42, q = [[xl - 1.3 + ox, hy, 1.5], [xr - 1.3 + ox, hy, 1.5], [xl + 1.5 + ox, ly, 0.75], [xr + 1.5 + ox, ly, 0.75]];
        const el = shineRef.current.children; for (let i = 0; i < 4; i++) { el[i].setAttribute('cx', q[i][0].toFixed(2)); el[i].setAttribute('cy', q[i][1].toFixed(2)); el[i].setAttribute('r', q[i][2]); }
        shineRef.current.setAttribute('opacity', vis.toFixed(2));
      }
      if (cheekRef.current) { const el = cheekRef.current.children; el[0].setAttribute('cx', (xl - 4.6).toFixed(2)); el[1].setAttribute('cx', (xr + 4.6).toFixed(2)); for (let i = 0; i < 2; i++) el[i].setAttribute('cy', (fy + 2.6).toFixed(2)); cheekRef.current.setAttribute('opacity', Math.min(1, cur.cheek * (look.cheek || 1)).toFixed(2)); }
      mouthRef.current?.setAttribute('d', mouthPath(fx + T, fy + MOUTH_Y, cur.mouthW * (look.mouth || 1), cur.mouthCurve, cur.open));
      const setBrow = (b, x, sign) => {
        if (!b) return;
        const by = ey - Math.max(2, cur.top) - 3.4 - cur.browY, inner = by - cur.brow * 2, outer = by + cur.brow * 1.4;
        b.setAttribute('d', `M ${(x + sign * 3.4).toFixed(2)} ${outer.toFixed(2)} Q ${x.toFixed(2)} ${(by - 1.1).toFixed(2)} ${(x - sign * 3.4).toFixed(2)} ${inner.toFixed(2)}`);
        b.setAttribute('opacity', Math.max(cur.browA, cur.top > 1 ? look.brow || 0 : 0).toFixed(2));
      };
      setBrow(browLRef.current, xl, -1); setBrow(browRRef.current, xr, 1);
    };
    raf = requestAnimationFrame(frame);
    return () => { mounted = false; cancelAnimationFrame(raf); };
  }, [rest, interactive, look]);

  const pad = PAD;

  // --- interactive pointer handling (own deformation, e.g. profile) ---
  // Tracks every active finger/pen by pointerId, so you can poke, drag and
  // stretch the slime with one or two fingers at once.
  const toVB = (e) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return null;
    // Map screen coords into the SVG's ACTUAL viewBox, which is inset by `pad`
    // on every side — otherwise fingers register too close to the centre.
    const vb = VB + pad * 2;
    return {
      x: -pad + (e.clientX - r.left) / r.width * vb,
      y: -pad + (e.clientY - r.top) / r.height * vb,
      pressure: e.pressure > 0 ? e.pressure : 0.5,
    };
  };
  const down = (e) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = toVB(e); if (p) pokesRef.current.set(e.pointerId, p);
  };
  const move = (e) => {
    if (!interactive || !pokesRef.current.has(e.pointerId)) return;
    const p = toVB(e); if (p) pokesRef.current.set(e.pointerId, p);
  };
  const up = (e) => {
    if (!interactive) return;
    if (e && e.pointerId != null) pokesRef.current.delete(e.pointerId);
    else pokesRef.current.clear();
  };

  return (
    <svg
      ref={svgRef}
      width={size} height={size}
      viewBox={`${-pad} ${-pad} ${VB + pad * 2} ${VB + pad * 2}`}
      aria-hidden="true"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      style={{ display: 'block', flexShrink: 0, overflow: 'visible', touchAction: interactive ? 'none' : 'auto', cursor: interactive ? 'grab' : 'inherit', filter: glow ? `drop-shadow(0 0 ${Math.round(size * 0.16 * (0.5 + 0.5 * vitality))}px ${glowC})` : 'none', WebkitTapHighlightColor: 'transparent', ...style }}
    >
      <defs>
        <radialGradient id={`${gid}b`} cx="36%" cy="24%" r="86%">
          <stop offset="0%" stopColor={tones[0]} />
          <stop offset="46%" stopColor={tones[1]} />
          <stop offset="100%" stopColor={tones[2]} />
        </radialGradient>
        {mat.base === 'blend' && <linearGradient id={`${gid}l`} x1="0.2" y1="0" x2="0.5" y2="1"><stop offset="12%" stopColor={tones[0]} /><stop offset="48%" stopColor={tones[1]} /><stop offset="100%" stopColor={tones[2]} /></linearGradient>}
        {mat.veil && <linearGradient id={`${gid}v`} x1="0" y1="0" x2="1" y2="0.9"><stop offset="0%" stopColor={mat.veil[0]} /><stop offset="50%" stopColor={color} stopOpacity="0" /><stop offset="100%" stopColor={mat.veil[1]} /></linearGradient>}
        {mat.base === 'milky' && [['p', '#ff9fc8'], ['q', '#7fe3ea'], ['y', '#ffe08f']].map(([k, c]) => <radialGradient key={k} id={`${gid}${k}`}><stop offset="0%" stopColor={c} stopOpacity="0.85" /><stop offset="100%" stopColor={c} stopOpacity="0" /></radialGradient>)}
        {mat.base === 'pearl' && <linearGradient id={`${gid}i`} x1="0" y1="0.1" x2="1" y2="0.9">{[['2%', '#6ff0ff', 0.85], ['20%', '#8f8bff', 0.1], ['36%', '#ff8fe0', 0.7], ['54%', '#ffffff', 0], ['70%', '#7dffd8', 0.65], ['84%', '#ffe27a', 0.6], ['100%', '#ff86c8', 0.85]].map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>}
        {/* light gathering where it leaves the gel, low and away from the lamp */}
        <radialGradient id={`${gid}g`}><stop offset="0%" stopColor={lighten(inner, 0.72)} /><stop offset="100%" stopColor={lighten(color, 0.5)} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${gid}r`} x1="0.1" y1="0" x2="0.8" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0.95" /><stop offset="45%" stopColor={lighten(color, 0.5)} stopOpacity="0.35" /><stop offset="100%" stopColor={lighten(color, 0.62)} stopOpacity="0.8" /></linearGradient>
        <linearGradient id={`${gid}h`} x1="0" y1="0" x2="0.5" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0.95" /><stop offset="100%" stopColor="#fff" stopOpacity="0.05" /></linearGradient>
        <clipPath id={`${gid}c`}><path ref={clipRef} d="" /></clipPath>
      </defs>
      <path ref={pathRef} d="" fill={`url(#${gid}${mat.base === 'blend' ? 'l' : 'b'})`} opacity={mat.body} />
      <g clipPath={`url(#${gid}c)`}>
        {mat.veil && <rect x="0" y="0" width="120" height="120" fill={`url(#${gid}v)`} opacity={mat.veil[2]} />}
        {mat.base === 'milky' && <g opacity="0.62"><ellipse cx={CX - 24} cy={CY + 8} rx="26" ry="24" fill={`url(#${gid}p)`} /><ellipse cx={CX + 26} cy={CY + 12} rx="28" ry="24" fill={`url(#${gid}q)`} /><ellipse cx={CX + 16} cy={CY - 24} rx="22" ry="16" fill={`url(#${gid}y)`} /></g>}
        {mat.base === 'pearl' && <rect x="10" y="0" width="100" height="100" fill={`url(#${gid}i)`} opacity="0.62" />}
        {mat.base === 'matte' && <ellipse cx={CX - 9} cy={CY - 12} rx="34" ry="26" fill={`url(#${gid}g)`} opacity="0.55" />}
        {mat.texture && <Texture kind={mat.texture} color={color} id={gid} />}
        <g ref={innerRef}>
          <ellipse cx={CX + 6} cy={CY + 23} rx="38" ry="17" fill={`url(#${gid}g)`} opacity={mat.inner} />
          {/* identity constellation (hidden when the companion turns the sigil off) */}
          {sigil && comp?.showSigil !== false && rest.stars.map((s, i) => (mat.inside === 'bubbles'
            ? <g key={i} opacity={s.o}><circle cx={s.x} cy={s.y} r={s.r * 1.5} fill="#fff" fillOpacity="0.22" stroke="#fff" strokeWidth="0.55" /><circle cx={s.x - s.r * 0.5} cy={s.y - s.r * 0.5} r={s.r * 0.35} fill="#fff" /></g>
            : <path key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) scale(${s.r.toFixed(2)})`} d="M0-2.6Q.35-.35 2.6 0 .35.35 0 2.6-.35.35-2.6 0-.35-.35 0-2.6Z" fill="#fff" opacity={s.o} />
          ))}
        </g>
        <path ref={rimRef} d="" fill="none" stroke={`url(#${gid}r)`} strokeWidth={mat.base === 'matte' ? 7.5 : 4.4} opacity={Math.min(1, mat.rim * (look.rim || 1))} />
        <g transform={`translate(${CX - 17} ${CY - 17}) rotate(-34)`} opacity={Math.min(1, mat.gloss * (look.gloss || 1))}>
          <ellipse rx="11.5" ry="4.6" fill={`url(#${gid}h)`} />
          <circle cx="-15.6" cy="2.4" r="1.7" fill="#fff" opacity="0.75" />
        </g>
      </g>
      {/* face: eyes, brows, cheeks and mouth; animated imperatively */}
      {face && (
        <g ref={faceGRef}>
          <g ref={cheekRef} opacity="0"><ellipse rx="4.4" ry="2.5" fill="#ff7d9c" opacity="0.6" /><ellipse rx="4.4" ry="2.5" fill="#ff7d9c" opacity="0.6" /></g>
          <path ref={browLRef} d="" stroke={darken(color, 0.62)} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0" />
          <path ref={browRRef} d="" stroke={darken(color, 0.62)} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0" />
          <path ref={eyeLRef} data-eye="" d="" fill={darken(color, 0.78)} stroke={darken(color, 0.78)} strokeWidth="1.1" strokeLinejoin="round" />
          <path ref={eyeRRef} d="" fill={darken(color, 0.78)} stroke={darken(color, 0.78)} strokeWidth="1.1" strokeLinejoin="round" />
          <g ref={shineRef} fill="#fff"><circle /><circle /><circle opacity="0.7" /><circle opacity="0.7" /></g>
          <path ref={mouthRef} d="" stroke={darken(color, 0.74)} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill={darken(color, 0.70)} />
        </g>
      )}
    </svg>
  );
}
