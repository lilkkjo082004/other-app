// Rooms are data: whose walls, whose floor, and what stands where. Rendering, the
// floor map, companion behaviour and decorating all read this one description.
// Assets are named 'theme:piece', so collections can be mixed freely.
import { buildFloor, connected, findPath, isFree, nearestFree, sizeOf, solidOf } from './floor.js';
import { turnXY } from './light.js';
import { readPaint } from './paint.js';

export const MASTER = 'celestial-retreat';
export const SIZE = { w: 7, d: 7, wallH: 3.35 };
const GATHER = { gx: 3.9, gy: 4.4 };                     // where conversations drift to
export const MAX_ITEMS = 26;
export const SNAP = 0.25;

// id, piece, gx, gy, turn. The first room is the approved visual master.
const MASTER_ROOM = [
  ['rug', 'rug-star', 3.95, 3.8], ['sofa', 'sofa', 3.95, .78], ['coffee', 'coffee-table', 4.05, 2.6], ['shelf', 'bookshelf', 1.32, .38], ['plant', 'plant-large', .62, 1.42], ['potting', 'garden-table', .6, 6.02],
  ['telescope', 'telescope', .85, 3.55], ['moonlamp', 'lamp-floor', 6.5, .5], ['sidelamp', 'lamp-side', 5.85, .72], ['rose', 'cushion-round', 2.35, 4.75], ['honey', 'cushion-square', 3.9, 6.0], ['nest', 'nest', 6.1, 4.7],
];
const change = (rows) => { const m = new Map(MASTER_ROOM.map((r) => [r[0], r])); for (const [id, ...r] of rows) if (r[0]) m.set(id, [id, ...r]); else m.delete(id); return [...m.values()]; };
const LAYOUTS = {
  [MASTER]: MASTER_ROOM,
  'botanical-sanctuary': change([['telescope', 'terrarium', .7, 3.7], ['fern', 'fern-stand', .5, 2.45], ['easel', 'easel', 6.35, 2.6, 90]]),
  'kawaii-dreamland': change([['rose', 'cushion-heart', 2.35, 4.75], ['bear', 'plush', 6.5, 2.0], ['nest', 'nest', 6.1, 5.0]]),
  'midnight-library': change([['sofa', 'fireplace', 4.05, .48], ['shelf', 'tall-shelf', 1.95, .59], ['plant', 'plant-large', .5, .75], ['potting', 'desk', .5, 5.95, 90], ['chair', 'armchair', 5.95, .95], ['sidelamp'], ['moonlamp', 'lamp-floor', 6.6, 2.0], ['coffee', 'coffee-table', 3.9, 2.95], ['nest', 'nest', 6.1, 5.0]]),
  'cottage-hideaway': change([['sofa', 'sofa', .72, 3.55, 90], ['fire', 'fireplace', 3.95, .48], ['telescope'], ['chair', 'armchair', 5.95, .95], ['sidelamp'], ['moonlamp', 'lamp-floor', 6.6, 2.0], ['coffee', 'coffee-table', 3.9, 2.95], ['nest', 'nest', 6.1, 5.0], ['churn', 'flower-churn', 6.45, 6.45]]),
  'cosmic-observatory': change([['coffee', 'orrery', 4.05, 2.65], ['sidelamp', 'star-globe', 5.85, .72], ['potting', 'desk', .5, 5.95, 90]]),
};
export const starterLayout = (theme = MASTER) => ({ walls: theme, floor: theme, items: (LAYOUTS[theme] || MASTER_ROOM).map(([id, piece, gx, gy, turn = 0]) => ({ id, asset: `${theme}:${piece}`, gx, gy, turn })) });

// `patches` add facts (turned views, sway, candlelight) to approved pieces, whose
// own files are locked and never edited: see docs/visual/CELESTIAL_RETREAT.md.
export const EXTRAS = `${MASTER}-extras`;
export function catalog(...manifests) {
  const out = {}; for (const m of manifests) for (const a of m.assets) out[`${m.theme}:${a.id}`] = { ...a, key: `${m.theme}:${a.id}` };
  for (const m of manifests) for (const p of m.patches || []) if (out[`${m.theme}:${p.id}`]) Object.assign(out[`${m.theme}:${p.id}`], p); return out;
}
export const themesIn = (layout) => [...new Set([MASTER, layout.walls, layout.floor, ...layout.items.map((i) => i.asset.split(':')[0])])];

// The room to draw. Pieces this version doesn't know are left out, never guessed.
export function makeRoom(layout, cat) {
  const walls = cat[`${layout.walls}:shell`] ? layout.walls : MASTER, floor = cat[`${layout.floor}:floor`] || layout.floor === walls ? layout.floor : walls;
  return { ...SIZE, gather: GATHER, walls, floor, window: cat[`${walls}:shell`].window, paint: layout.paint || {}, items: layout.items.filter((i) => cat[i.asset]) };
}

// A saved layout, checked field by field: it may come from another device.
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);
export function readLayout(saved) {
  if (!saved || !Array.isArray(saved.items)) return starterLayout();
  const ok = (t) => typeof t === 'string' && /^[a-z-]{1,40}$/.test(t), seen = new Set(), items = [];
  for (const i of saved.items.slice(0, MAX_ITEMS)) {
    const gx = num(i?.gx, 0, SIZE.w), gy = num(i?.gy, 0, SIZE.d);
    if (gx === null || gy === null || typeof i.asset !== 'string' || !/^[a-z-]+:[a-z-]+$/.test(i.asset) || seen.has(i.id)) continue;
    seen.add(i.id); items.push({ id: String(i.id), asset: i.asset, gx, gy, turn: i.turn === 90 ? 90 : 0 });
  }
  const paint = readPaint(saved.paint, items);
  return { walls: ok(saved.walls) ? saved.walls : MASTER, floor: ok(saved.floor) ? saved.floor : MASTER, items, ...(Object.keys(paint).length ? { paint } : {}) };
}

// Everything a companion can go and do in this room.
export function interactionPoints(room, cat) {
  const out = [];
  for (const it of room.items) for (const p of cat[it.asset]?.points || []) {
    const [sx, sy] = turnXY(it, p.stand), seat = p.seat && turnXY(it, p.seat);
    out.push({ key: `${it.id}:${p.id}`, item: it.id, asset: it.asset, activity: p.activity, face: it.turn === 90 ? -(p.face || 0) : p.face || 0, prop: p.prop || null, stand: { gx: it.gx + sx, gy: it.gy + sy }, seat: seat ? { gx: it.gx + seat[0], gy: it.gy + seat[1], z: p.seat[2] } : null });
  }
  return out;
}

export const solidsOf = (room, cat) => room.items.filter((it) => cat[it.asset] && !cat[it.asset].flat).map((it) => ({ id: it.id, label: (cat[it.asset].name || it.id).toLowerCase(), ...solidOf(it, cat[it.asset]) }));
export const floorOf = (room, cat) => connected(buildFloor(room, solidsOf(room, cat)));

const hits = (a, b) => a.x0 < b.x1 - .01 && b.x0 < a.x1 - .01 && a.y0 < b.y1 - .01 && b.y0 < a.y1 - .01;
const outside = (s) => s.x0 < -.001 || s.y0 < -.001 || s.x1 > SIZE.w + .001 || s.y1 > SIZE.d + .001;

// Why a piece can't go here, in plain words, or null when it can.
export function blocked(room, cat, it) {
  const a = cat[it.asset], s = solidOf({ ...it }, { ...a, tall: a.tall || .05 }), name = a.name.toLowerCase();
  if (outside(s)) return `The ${name} doesn’t fit inside the room here.`;
  if (a.flat) return null;
  const other = solidsOf(room, cat).find((o) => o.id !== it.id && hits(s, o)); return other ? `The ${name} and the ${other.label} are in the same place.` : null;
}
// Snap to the quarter-tile grid; tall furniture sits flush against its wall.
export function snap(it, a) {
  const [w, d] = sizeOf(it, a), g = (v, half, max) => Math.max(half, Math.min(max - half, Math.round(v / SNAP) * SNAP)); let gx = g(it.gx, w / 2, SIZE.w), gy = g(it.gy, d / 2, SIZE.d);
  if (a.against === 'wall') { if (it.turn === 90) gx = w / 2 + .13; else gy = d / 2 + .13; }
  return { ...it, gx: +gx.toFixed(3), gy: +gy.toFixed(3) };
}
// The nearest free place for a new piece, or null when the room is full.
export function findSpot(room, cat, it) {
  const a = cat[it.asset], from = { gx: it.gx ?? GATHER.gx, gy: it.gy ?? GATHER.gy }; let best = null, bd = 1e9;
  for (let x = .25; x < SIZE.w; x += SNAP) for (let y = .25; y < SIZE.d; y += SNAP) { const t = snap({ ...it, gx: x, gy: y }, a), d = Math.hypot(t.gx - from.gx, t.gy - from.gy); if (d < bd && !blocked(room, cat, t)) { bd = d; best = t; } }
  return best;
}

// Everything wrong with a layout, explained.
export function checkLayout(room, cat) {
  const issues = [], solids = solidsOf(room, cat);
  for (const s of solids) if (outside(s)) issues.push({ kind: 'outside', item: s.id, text: `The ${s.label} doesn’t fit inside the room here.` });
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) if (hits(solids[i], solids[j])) issues.push({ kind: 'overlap', item: solids[i].id, with: solids[j].id, text: `The ${solids[i].label} and the ${solids[j].label} are in the same place.` });
  const floor = connected(buildFloor(room, solids)), home = nearestFree(floor, GATHER.gx, GATHER.gy), said = new Set();
  for (const p of interactionPoints(room, cat)) {
    const n = nearestFree(floor, p.stand.gx, p.stand.gy);
    if (home && n && Math.hypot(n.gx - p.stand.gx, n.gy - p.stand.gy) <= .5 && findPath(floor, home, n)) continue;
    if (!said.has(p.item)) issues.push({ kind: 'unreachable', item: p.item, point: p.key, text: `Companions can’t reach the ${solids.find((s) => s.id === p.item)?.label || p.item} here.` }); said.add(p.item);
  }
  if (floor.free.reduce((n, v) => n + v, 0) < 40) issues.push({ kind: 'crowded', item: null, text: 'There isn’t much floor left for companions to walk on.' });
  return issues;
}

// Saved companion positions are tiles. The old Space stored fractions of the
// screen, which are carried over to the nearest free tile.
export function readPositions(saved, comps, room, floor) {
  const out = {}, taken = [];
  comps.forEach((c, i) => {
    const p = saved?.[c.id]; let g;
    if (p && Number.isFinite(p.gx) && Number.isFinite(p.gy)) g = { gx: p.gx, gy: p.gy };
    else if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) g = { gx: 1 + ((p.x - .5) + p.y) * 4.6, gy: 1 + (p.y - (p.x - .5)) * 4.6 };
    else { const a = (i / Math.max(1, comps.length)) * Math.PI * 2; g = { gx: room.gather.gx + Math.cos(a) * 1.6, gy: room.gather.gy + Math.sin(a) * 1.6 }; }
    const f = nearestFree(floor, g.gx, g.gy, taken, 1.2) || nearestFree(floor, g.gx, g.gy) || room.gather; out[c.id] = { ...f }; taken.push(f);
  });
  return out;
}
export { isFree };
