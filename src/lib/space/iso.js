// Isometric geometry for The Space. Pure math: no DOM, no React.
//
// Grid: x runs down-right on screen, y down-left, z up. The two visible walls
// stand along x = 0 and y = 0; the open side faces the viewer. One tile is
// 64 x 32 px (2:1) at scale 1. Everything in the room is a box:
//   { x, y, z, w, d, h }   position of its back corner, and its size in tiles
export const TILE_W = 64, TILE_H = 32, TILE_Z = 32;

export const toScreen = (x, y, z = 0) => ({ x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) - z * TILE_Z });
// Where a screen point lands on the floor (or at a given height).
export function toGrid(sx, sy, z = 0) {
  const a = sx / (TILE_W / 2), b = (sy + z * TILE_Z) / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

// Screen rectangle for a room, for fitting it to a phone or a desktop.
export function roomBounds(room) {
  const left = toScreen(0, room.depth).x, right = toScreen(room.width, 0).x;
  const top = toScreen(0, 0, room.wall).y, bottom = toScreen(room.width, room.depth).y;
  return { left, top, width: right - left, height: bottom - top };
}

const EPS = 1e-6;
// True when a must be painted before b. Boxes that don't overlap are always
// separated along at least one axis, and that axis decides.
function behind(a, b) {
  if (a.z + a.h <= b.z + EPS) return true;
  if (b.z + b.h <= a.z + EPS) return false;
  if (a.x + a.w <= b.x + EPS) return true;
  if (b.x + b.w <= a.x + EPS) return false;
  if (a.y + a.d <= b.y + EPS) return true;
  if (b.y + b.d <= a.y + EPS) return false;
  return null;                                            // overlapping: no fixed order
}
const span = (b) => { const l = toScreen(b.x, b.y + b.d).x, r = toScreen(b.x + b.w, b.y).x; return [l, r]; };

// Back-to-front paint order. Sorting by one number fails for long furniture
// (a sofa can be both behind and in front of a companion's centre), so this
// orders by who actually covers whom. Ties keep a stable order, so nothing
// flickers. Overlapping boxes (a companion mid-drag) fall back to their centres.
export function paintOrder(boxes) {
  const n = boxes.length;
  const centre = (b) => b.x + b.w / 2 + b.y + b.d / 2 + b.z * 0.01;
  const idx = boxes.map((_, i) => i).sort((i, j) => centre(boxes[i]) - centre(boxes[j]) || String(boxes[i].id).localeCompare(String(boxes[j].id)));
  const before = new Map(idx.map((i) => [i, []]));
  for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
    const i = idx[p], j = idx[q], [l1, r1] = span(boxes[i]), [l2, r2] = span(boxes[j]);
    if (r1 <= l2 + EPS || r2 <= l1 + EPS) continue;       // never overlap on screen
    const o = behind(boxes[i], boxes[j]);
    if (o === false) before.get(i).push(j); else before.get(j).push(i);
  }
  const out = [], state = new Map();
  const visit = (i) => { if (state.get(i)) return; state.set(i, 1); for (const k of before.get(i)) visit(k); out.push(boxes[i]); };
  for (const i of idx) visit(i);
  return out;
}

// ── Placement ───────────────────────────────────────────────────────────────

// An asset's footprint once turned. Orientations: 0, 90, 180, 270.
export function boxOf(item, asset) {
  const [w, d] = item.turn % 180 ? [asset.footprint.d, asset.footprint.w] : [asset.footprint.w, asset.footprint.d];
  return { id: item.id, x: item.x, y: item.y, z: item.z || 0, w, d, h: asset.footprint.h };
}
export const overlaps = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.d - EPS && b.y < a.y + a.d - EPS && a.z < b.z + b.h - EPS && b.z < a.z + a.h - EPS;

// Turn a point given relative to an unturned asset into a floor position.
export function pointOf(item, asset, p) {
  const { w, d } = asset.footprint; const t = ((item.turn || 0) % 360 + 360) % 360;
  const [x, y] = t === 90 ? [d - p.y, p.x] : t === 180 ? [w - p.x, d - p.y] : t === 270 ? [p.y, w - p.x] : [p.x, p.y];
  return { x: item.x + x, y: item.y + y, z: (item.z || 0) * (p.z ? 1 : 0) + (p.z || 0) };   // p.z: sitting on top
}

// Which floor tiles can companions stand on? Rugs and wall pieces don't block.
export function walkable(room, items, assets) {
  const free = Array.from({ length: room.depth }, () => new Array(room.width).fill(true));
  for (const it of items) {
    const a = assets[it.asset]; if (!a || !a.blocks) continue;
    const b = boxOf(it, a);
    for (let y = Math.floor(b.y + EPS); y < Math.ceil(b.y + b.d - EPS); y++) for (let x = Math.floor(b.x + EPS); x < Math.ceil(b.x + b.w - EPS); x++) if (free[y]?.[x] !== undefined) free[y][x] = false;
  }
  return free;
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const tile = (p) => [Math.floor(p.x), Math.floor(p.y)];
// Shortest route between two floor points, as tile centres; null if blocked.
export function route(free, from, to) {
  const [sx, sy] = tile(from), [tx, ty] = tile(to);
  if (!free[sy]?.[sx] || !free[ty]?.[tx]) return null;
  const prev = new Map([[`${sx},${sy}`, null]]), queue = [[sx, sy]];
  for (const [x, y] of queue) {
    if (x === tx && y === ty) {
      const path = []; for (let k = `${x},${y}`; k; k = prev.get(k)) { const [a, b] = k.split(',').map(Number); path.unshift({ x: a + 0.5, y: b + 0.5 }); }
      return path;
    }
    for (const [dx, dy] of STEPS) { const k = `${x + dx},${y + dy}`; if (free[y + dy]?.[x + dx] && !prev.has(k)) { prev.set(k, `${x},${y}`); queue.push([x + dx, y + dy]); } }
  }
  return null;
}

// Everything wrong with a layout, in words the decorating screen can show.
export function layoutProblems(room, items, assets) {
  const out = [], boxes = [];
  for (const it of items) {
    const a = assets[it.asset];
    if (!a) { out.push({ id: it.id, code: 'unknown', text: 'This item isn’t in the catalogue.' }); continue; }
    if (!a.turns.includes(it.turn || 0)) out.push({ id: it.id, code: 'turn', text: `${a.name} can’t face that way.` });
    const b = boxOf(it, a);
    if (b.x < 0 || b.y < 0 || b.x + b.w > room.width + EPS || b.y + b.d > room.depth + EPS || b.z + b.h > room.wall + EPS) out.push({ id: it.id, code: 'outside', text: `${a.name} doesn’t fit there.` });
    if (a.solid) { for (const o of boxes) if (overlaps(b, o.b)) out.push({ id: it.id, code: 'overlap', text: `${a.name} overlaps the ${o.name.toLowerCase()}.` }); boxes.push({ b, name: a.name }); }
  }
  const free = walkable(room, items, assets);
  if (!free[Math.floor(room.entrance.y)]?.[Math.floor(room.entrance.x)]) out.push({ id: null, code: 'entrance', text: 'The way in is blocked.' });
  else {
    for (const it of items) {
      const a = assets[it.asset]; if (!a?.interactions?.length) continue;
      if (!a.interactions.some((p) => route(free, room.entrance, pointOf(it, a, p)))) out.push({ id: it.id, code: 'unreachable', text: `Companions can’t reach the ${a.name.toLowerCase()}.` });
    }
  }
  return out;
}
