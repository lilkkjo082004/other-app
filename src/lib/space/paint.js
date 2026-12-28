// Paint: a person's own colour on the left wall, the right wall, the floor or one
// piece. It recolours the neutral render before the room is lit, so grain, folds and
// shadow stay and every time of day still works. The art files are never changed.
//
// A wall is only its wallpaper. The window, curtains, skirting, beams, lights and
// pictures are part of the same render, so they are told apart: by where they are,
// by colour, and by not being joined to the rest of the wall.
import { TILE_H, TILE_W, Z_UNIT, toScreen } from './iso.js';

export const SURFACES = [['leftWall', 'Left wall'], ['rightWall', 'Right wall'], ['floor', 'Floor']];
export const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c);
// What someone types: "#A4B8AA", "a4b8aa" and "#abc" are all fine. Null if it isn't a colour.
export function readHex(text) {
  const m = String(text ?? '').trim().toLowerCase().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/); if (!m) return null;
  return `#${m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]}`;
}
// Saved paint, checked: known surfaces and pieces that are in the room, and real colours.
export function readPaint(saved, items) {
  const keys = [...SURFACES.map(([k]) => k), ...items.map((i) => `item:${i.id}`)];
  return Object.fromEntries(keys.filter((k) => saved && Object.hasOwn(saved, k)).map((k) => [k, String(saved[k]).toLowerCase()]).filter(([, c]) => isHex(c)));
}
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
const soft = (v) => (v > 225 ? 255 - 30 * Math.exp(-(v - 225) / 30) : v);
const terms = (u, z) => [1, u, z, u * u, z * z, u * z];

function solve(A, B) {      // small least squares, by elimination: A is 6x6, B is 6x3
  const n = A.length, M = A.map((r, i) => [...r, ...B[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i] || 1e-9;
    for (let c = i; c < n + 3; c++) M[i][c] /= d;
    for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i]; if (f) for (let c = i; c < n + 3; c++) M[r][c] -= f * M[i][c]; }
  }
  return M.map((r) => r.slice(n));
}
const inside = (poly, x, y) => { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
// Where the curtains hang, a little wider than the moving part (RoomSpace.jsx, drape()).
const curtain = (win, s) => { const e = win.cy + s * (win.w / 2 + .62), i = e - s * .9, at = (y, z) => { const p = toScreen(.15, y, z); return [p.x, p.y]; }; return [at(e, 3.3), at(i, 3.3), at(i, 1.62), at(e - s * .66, 1.3), at(e - s * .78, 0), at(e, 0)]; };

export const WALL = { z0: .70, z1: 3.3, u0: 0, u1: 6.93 };      // between the skirting's rail and the cornice
const SMALLEST = 4200;                                             // a picture's inside is smaller than any stretch of wall

// For each wall: how much each pixel is wallpaper (0-255), and the wallpaper's own
// colour there, as a smooth surface. `data`: the neutral render, `win`: its window.
export function wallsOf(data, w, h, anchor, win, curtains) {
  const drapes = curtains ? [-1, 1].map((s) => curtain(win, s)) : [], r = win.w / 2;
  const glass = (u, z) => { const d = Math.abs(u - win.cy), R = r + .24; return d < R && z > win.z0 - .3 && z < win.spring + (win.rise ?? .92) * Math.sqrt(Math.max(0, r * r - d * d)) + .2; };
  return [0, 1].map((side) => {
    const mask = new Uint8Array(w * h), cand = [], spot = (x, y) => { const px = x - anchor[0], py = y - anchor[1]; if (side ? px < 0 : px >= 0) return null; const u = Math.abs(px) / (TILE_W / 2), z = (u * TILE_H / 2 - py) / Z_UNIT; if (u < WALL.u0 || u > WALL.u1 || z < WALL.z0 || z > WALL.z1 || data[(y * w + x) * 4 + 3] < 200) return null; if (!side && (glass(u, z) || drapes.some((p) => inside(p, px, py)))) return null; return [u, z]; };
    for (let y = 0; y < h; y += 7) for (let x = 0; x < w; x += 7) { const s = spot(x, y); if (s) { const k = (y * w + x) * 4; cand.push([terms(...s), data[k], data[k + 1], data[k + 2]]); } }
    if (cand.length < 60) return { mask, base: null };
    // The commonest colour first, then a smooth surface through what is close to it.
    const mid = [1, 2, 3].map((c) => cand.map((p) => p[c]).sort((a, b) => a - b)[cand.length >> 1]); let base = null;
    for (let round = 0; round < 8; round++) {
      const A = Array.from({ length: 6 }, () => Array(6).fill(0)), B = Array.from({ length: 6 }, () => [0, 0, 0]);
      for (const [t, ...c] of cand) { let d = 0; for (let k = 0; k < 3; k++) d += (c[k] - (base ? t.reduce((a, v, i) => a + v * base[i][k], 0) : mid[k])) ** 2; const q = Math.exp(-d / (base ? 162 : 968)); if (q < 1e-4) continue; for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) A[i][j] += q * t[i] * t[j]; for (let k = 0; k < 3; k++) B[i][k] += q * t[i] * c[k]; } }
      base = solve(A, B);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = spot(x, y); if (!s) continue; const k = (y * w + x) * 4, t = terms(...s), b = [0, 1, 2].map((c) => t.reduce((a, v, i) => a + v * base[i][c], 0));
      const f = (data[k] * b[0] + data[k + 1] * b[1] + data[k + 2] * b[2]) / Math.max(1, b[0] * b[0] + b[1] * b[1] + b[2] * b[2]), off = Math.hypot(data[k] - f * b[0], data[k + 1] - f * b[1], data[k + 2] - f * b[2]) / Math.max(.5, f);
      mask[y * w + x] = 255 * Math.max(0, Math.min(1, (17 - off) / 7)) * Math.max(0, Math.min(1, (f - .55) / .1)) * Math.max(0, Math.min(1, (1.13 - f) / .05));
    }
    // Something the colour of the wall inside a frame isn't the wall.
    const seen = new Uint8Array(w * h), stack = [];
    for (let i = 0; i < mask.length; i++) if (mask[i] > 100 && !seen[i]) { const part = []; stack.push(i); seen[i] = 1; while (stack.length) { const p = stack.pop(); part.push(p); for (const q of [p - 1, p + 1, p - w, p + w]) if (q >= 0 && q < mask.length && !seen[q] && mask[q] > 100) { seen[q] = 1; stack.push(q); } } if (part.length < SMALLEST) for (const p of part) mask[p] = 0; }
    for (let i = 0; i < mask.length; i++) if (mask[i] && !seen[i] && !(seen[i - 1] && mask[i - 1]) && !(seen[i + 1] && mask[i + 1]) && !(seen[i - w] && mask[i - w]) && !(seen[i + w] && mask[i + w])) mask[i] = 0;
    return { mask, base };
  });
}

// Paints in place. `walls` from wallsOf(), `floorMask`: RGBA of the floor's own mask.
export function paintShell(data, w, h, anchor, walls, floorMask, paint) {
  ['leftWall', 'rightWall'].forEach((key, side) => {
    const { mask, base } = walls?.[side] || {}; if (!paint[key] || !base) return; const c = rgbOf(paint[key]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const m = mask[y * w + x] / 255; if (!m) continue; const px = Math.abs(x - anchor[0]), u = px / (TILE_W / 2), z = (u * TILE_H / 2 - (y - anchor[1])) / Z_UNIT, t = terms(u, z), k = (y * w + x) * 4; let own = 0;
      for (let q = 0; q < 3; q++) { let b = 0; for (let i = 0; i < 6; i++) b += t[i] * base[i][q]; own += b * [.2126, .7152, .0722][q]; }
      const f = lum(data[k], data[k + 1], data[k + 2]) / Math.max(12, own); for (let q = 0; q < 3; q++) data[k + q] = data[k + q] * (1 - m) + soft(c[q] * f) * m;
    }
  });
  if (paint.floor && floorMask) {
    const c = rgbOf(paint.floor), ref = middle(data, (k) => floorMask[k + 3] > 200, .5);
    for (let k = 0; k < data.length; k += 4) { const m = floorMask[k + 3] / 255; if (m < .02) continue; const f = lum(data[k], data[k + 1], data[k + 2]) / ref; for (let q = 0; q < 3; q++) data[k + q] = data[k + q] * (1 - m) + soft(c[q] * f) * m; }
  }
}
function middle(data, use, at) { const l = []; for (let k = 0; k < data.length; k += 44) if (use(k)) l.push(lum(data[k], data[k + 1], data[k + 2])); l.sort((a, b) => a - b); return Math.max(24, l[Math.floor(l.length * at)] || 128); }

// A whole piece. A little of its own colour stays, so wood, cloth and leaves are still
// told apart. Its baked shadow is black, and stays black.
export function paintPiece(data, hex) {
  const c = rgbOf(hex), ref = middle(data, (k) => data[k + 3] > 200, .6);
  for (let k = 0; k < data.length; k += 4) { if (!data[k + 3]) continue; const l = lum(data[k], data[k + 1], data[k + 2]), f = Math.min(1.5, l / ref); for (let q = 0; q < 3; q++) data[k + q] = soft(c[q] * f) * .84 + data[k + q] * .16; }
}
