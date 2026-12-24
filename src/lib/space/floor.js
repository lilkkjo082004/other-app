// Walkable floor: occupancy, reachability and paths, on a quarter-tile grid.
import { volume } from './iso.js';

export const CELL = 0.25;
export const BODY = 0.34;                  // companion clearance radius, in tiles

export function buildFloor(room, solids) {
  const n = Math.round(room.w / CELL), m = Math.round(room.d / CELL), free = new Uint8Array(n * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5) * CELL, y = (j + .5) * CELL;
    let ok = x > BODY + .08 && y > BODY + .08 && x < room.w - BODY && y < room.d - BODY;
    for (const s of solids) if (ok && x > s.x0 - BODY * .72 && x < s.x1 + BODY * .72 && y > s.y0 - BODY * .72 && y < s.y1 + BODY * .72) ok = false;
    free[j * n + i] = ok ? 1 : 0;
  }
  return { n, m, free };
}
// Keep only the largest connected stretch of floor, so nobody is sent to, or
// dropped in, a pocket they could not walk out of.
export function connected(f) {
  const seen = new Uint8Array(f.free.length); let best = [];
  for (let k0 = 0; k0 < f.free.length; k0++) {
    if (!f.free[k0] || seen[k0]) continue; const q = [k0]; seen[k0] = 1;
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % f.n; for (const [d, okay] of [[-1, i > 0], [1, i < f.n - 1], [-f.n, k >= f.n], [f.n, k < f.n * (f.m - 1)]]) if (okay && f.free[k + d] && !seen[k + d]) { seen[k + d] = 1; q.push(k + d); } }
    if (q.length > best.length) best = q;
  }
  const keep = new Uint8Array(f.free.length); for (const k of best) keep[k] = 1; return { ...f, free: keep };
}
const clampI = (v, hi) => Math.max(0, Math.min(hi - 1, v));
const cellOf = (f, gx, gy) => ({ i: clampI(Math.floor(gx / CELL), f.n), j: clampI(Math.floor(gy / CELL), f.m) });
export const isFree = (f, gx, gy) => { if (gx < 0 || gy < 0 || gx >= f.n * CELL || gy >= f.m * CELL) return false; const c = cellOf(f, gx, gy); return !!f.free[c.j * f.n + c.i]; };

export function nearestFree(f, gx, gy, avoid = [], gap = 0) {
  if (isFree(f, gx, gy) && avoid.every((a) => Math.hypot(a.gx - gx, a.gy - gy) >= gap)) return { gx, gy };
  let best = null, bd = 1e9;
  for (let j = 0; j < f.m; j++) for (let i = 0; i < f.n; i++) {
    if (!f.free[j * f.n + i]) continue;
    const x = (i + .5) * CELL, y = (j + .5) * CELL, d = Math.hypot(x - gx, y - gy);
    if (d < bd && avoid.every((a) => Math.hypot(a.gx - x, a.gy - y) >= gap)) { bd = d; best = { gx: x, gy: y }; }
  }
  return best;
}

const sight = (f, a, b) => { const L = Math.hypot(b.gx - a.gx, b.gy - a.gy), k = Math.ceil(L / .02); for (let i = 1; i < k; i++) if (!isFree(f, a.gx + (b.gx - a.gx) * i / k, a.gy + (b.gy - a.gy) * i / k)) return false; return true; };

// A* with line-of-sight smoothing. Returns waypoints after the start, or null.
export function findPath(f, from, to) {
  const s0 = nearestFree(f, from.gx, from.gy), t0 = nearestFree(f, to.gx, to.gy);
  if (!s0 || !t0) return null;
  const s = cellOf(f, s0.gx, s0.gy), t = cellOf(f, t0.gx, t0.gy), id = (i, j) => j * f.n + i;
  const g = new Float32Array(f.n * f.m).fill(Infinity), prev = new Int32Array(f.n * f.m).fill(-1), done = new Uint8Array(f.n * f.m);
  const h = (i, j) => Math.hypot(i - t.i, j - t.j), open = [{ i: s.i, j: s.j, f: h(s.i, s.j) }];
  g[id(s.i, s.j)] = 0;
  while (open.length) {
    let b = 0; for (let k = 1; k < open.length; k++) if (open[k].f < open[b].f) b = k;
    const c = open.splice(b, 1)[0], ci = id(c.i, c.j);
    if (done[ci]) continue; done[ci] = 1;
    if (c.i === t.i && c.j === t.j) {
      const cells = []; let k = ci; while (k !== -1) { cells.push({ gx: (k % f.n + .5) * CELL, gy: (Math.floor(k / f.n) + .5) * CELL }); k = prev[k]; }
      cells.reverse(); cells[0] = { gx: from.gx, gy: from.gy }; cells[cells.length - 1] = t0;
      const out = []; let a = 0;
      while (a < cells.length - 1) { let q = cells.length - 1; while (q > a + 1 && !sight(f, cells[a], cells[q])) q--; out.push(cells[q]); a = q; }
      return out;
    }
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const i = c.i + di, j = c.j + dj;
      if (i < 0 || j < 0 || i >= f.n || j >= f.m || !f.free[id(i, j)]) continue;
      if (di && dj && (!f.free[id(c.i + di, c.j)] || !f.free[id(c.i, c.j + dj)])) continue;
      const ng = g[ci] + Math.hypot(di, dj); if (ng < g[id(i, j)]) { g[id(i, j)] = ng; prev[id(i, j)] = ci; open.push({ i, j, f: ng + h(i, j) }); }
    }
  }
  return null;
}
export const sizeOf = (it, a) => (it.turn === 90 ? [a.footprint[1], a.footprint[0]] : a.footprint);
export const solidOf = (it, a) => { const [w, d] = sizeOf(it, a); return volume(it.gx, it.gy, w, d, a.tall); };
