// The Space's coordinate system. Everything spatial goes through here.
//
// GRID    gx runs right-and-down on screen, gy left-and-down, z up. One unit is
//         one floor tile. (0,0) is the back corner where the two walls meet.
// SCREEN  native pixels relative to that corner. Rendered assets use the same
//         constants (scripts/space-assets/kit.py), so nothing is scaled by hand.
export const TILE_W = 160;                 // 2:1 tile: 160 wide, 80 tall
export const TILE_H = 80;
export const Z_UNIT = 97.98;               // pixels per unit of elevation

export const toScreen = (gx, gy, z = 0) => ({ x: (gx - gy) * TILE_W / 2, y: (gx + gy) * TILE_H / 2 - z * Z_UNIT });
// Inverse, for a point known to be at elevation z (pointer on the floor: z = 0).
export const toGrid = (x, y, z = 0) => {
  const a = x / (TILE_W / 2), b = (y + z * Z_UNIT) / (TILE_H / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
};

// An axis-aligned volume. `w` spans gx, `d` spans gy, (gx, gy) is the centre.
export const volume = (gx, gy, w, d, h, z = 0) => ({ x0: gx - w / 2, x1: gx + w / 2, y0: gy - d / 2, y1: gy + d / 2, z0: z, z1: z + h });

const EPS = 0.03;
const screenOverlap = (a, b) => a.x0 - a.y1 < b.x1 - b.y0 && b.x0 - b.y1 < a.x1 - a.y0;

// -1 when a must be painted before (behind) b, 1 for the reverse, 0 when the
// order cannot matter. Comparing volumes, not centre points, is what lets a
// companion stand at the end of a long sofa without popping through it.
export function compareDepth(a, b) {
  if (!screenOverlap(a, b)) return 0;
  const ax = a.x1 <= b.x0 + EPS, bx = b.x1 <= a.x0 + EPS, ay = a.y1 <= b.y0 + EPS, by = b.y1 <= a.y0 + EPS;
  if ((ax || ay) && !(bx || by)) return -1;
  if ((bx || by) && !(ax || ay)) return 1;
  if ((ax && by) || (ay && bx)) return 0;              // side by side
  if (a.z1 <= b.z0 + EPS) return -1;
  if (b.z1 <= a.z0 + EPS) return 1;
  if (Math.abs(a.z0 - b.z0) > 0.08) return a.z0 < b.z0 ? -1 : 1;   // resting on it
  const d = (a.x0 + a.x1 + a.y0 + a.y1) - (b.x0 + b.x1 + b.y0 + b.y1);
  return d < 0 ? -1 : d > 0 ? 1 : 0;
}

// Back-to-front order. items: [{ id, vol }] -> [id]. Topological, so chains of
// neighbours resolve correctly; stable for items that do not affect each other.
export function depthOrder(items) {
  const list = [...items].sort((p, q) => (p.vol.x0 + p.vol.x1 + p.vol.y0 + p.vol.y1) - (q.vol.x0 + q.vol.x1 + q.vol.y0 + q.vol.y1));
  const behind = list.map(() => []);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const c = compareDepth(list[i].vol, list[j].vol);
    if (c < 0) behind[j].push(i); else if (c > 0) behind[i].push(j);
  }
  const out = [], state = new Uint8Array(list.length);
  const visit = (i) => { if (state[i]) return; state[i] = 1; behind[i].forEach(visit); out.push(list[i].id); };
  list.forEach((_, i) => visit(i));
  return out;
}
