// Time of day. Furniture is rendered once in neutral light; each state relights
// those same images: an ambient colour, warm falloff around every lamp, and light
// falling through the window onto the floor. Nothing is re-downloaded.
import { TILE_W, TILE_H, Z_UNIT } from './iso.js';

// Each collection leans the lamplit hours toward its own warmth. The master has
// no lean, so its approved lighting is untouched.
// `tone` tints lamplit hours; `grade` adjusts one time of day: ambient and window
// light multipliers, and contrast [amount, pivot] around a brightness of 0-255.
export function lightFor(phase, shell) {
  const L = LIGHT[phase], t = shell?.tone, g = shell?.grade?.[phase]; if (!t && !g) return L;
  return { ...L, ambient: L.ambient.map((v, i) => v * (1 + ((t?.[i] ?? 1) - 1) * L.lamps) * (g?.ambient?.[i] ?? 1)), shaft: g?.shaft ? [...L.shaft.slice(0, 3), L.shaft[3] * g.shaft] : L.shaft, contrast: g?.contrast };
}
export const PHASES = ['morning', 'afternoon', 'evening', 'night'];
export function phaseAt(now = Date.now()) { const h = new Date(now).getHours(); return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night'; }

// ambient: multiplier on the neutral render. lamps: 0..1. shaft: window light on
// the floor [r, g, b, strength]; run/drop set how far and how low it reaches.
export const LIGHT = {
  morning:   { ambient: [1.03, .95, .87], lamps: .06, shaft: [1, .78, .48, .42], run: .50, slant: .10, sky: ['#8fb3e6', '#f2c6cf', '#ffe3bd'], stars: .12, orb: ['sun', .60, .52, '#fff4d6'], label: 'Morning' },
  afternoon: { ambient: [1.05, 1.03, 1.02], lamps: 0, shaft: [1, .93, .74, .26], run: .92, slant: -.12, sky: ['#7a9be6', '#aac3f3', '#e0e4fb'], stars: .06, orb: ['moon', .30, .30, '#eef1ff'], label: 'Afternoon' },
  evening:   { ambient: [.71, .56, .69], lamps: .82, shaft: [1, .50, .42, .26], run: .38, slant: -.16, sky: ['#40357f', '#a55f9d', '#ffab83'], stars: .55, orb: ['sun', .34, .74, '#ffd9a0'], label: 'Evening' },
  night:     { ambient: [.47, .44, .70], lamps: 1, shaft: [.66, .72, 1, .34], run: .72, slant: .06, sky: ['#120f33', '#33296f', '#6f549f'], stars: 1, orb: ['moon', .60, .27, '#fdf4dd'], label: 'Night' },
};
// A point on an object, once the object is turned (fronts go from +gy to +gx).
export const turnXY = (it, [x, y]) => (it.turn === 90 ? [y, -x] : [x, y]);
const LAMP = [.92, .62, .34];

export function lampsOf(room, cat, level) {
  const out = room.items.filter((it) => cat[it.asset]?.light).map((it) => { const l = cat[it.asset].light, [dx, dy] = turnXY(it, l.at); return { x: it.gx + dx, y: it.gy + dy, z: l.at[2], r: l.radius, p: l.power * level, c: cat[`${room.walls}:shell`]?.lampTint }; });
  for (const l of cat[`${room.walls}:shell`]?.lamps || []) out.push({ x: l.at[0], y: l.at[1], z: l.at[2], r: l.radius, p: l.power * level, c: l.color });   // fairy lights, sconces
  return out;
}

const inWindow = (win, y, z) => { const r = win.w / 2, dy = Math.abs(y - win.cy); if (dy > r || z < win.z0) return 0; const top = win.spring + (win.rise ?? .92) * Math.sqrt(r * r - dy * dy); if (z > top) return 0; const bar = Math.min(Math.abs(dy - win.w / 6), Math.abs(z - win.spring)); return Math.min(1, (r - dy) / .10, (z - win.z0) / .10, (top - z) / .10) * (bar < .05 ? .55 : 1); };

// Light arriving at a point in the room, as an [r, g, b] multiplier.
export function lightAt(L, lamps, win, x, y, z, nx, ny, nz, out) {
  let r = L.ambient[0], g = L.ambient[1], b = L.ambient[2];
  for (const l of lamps) {
    const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4; if (d > l.r * 1.6) continue;
    const q = d / l.r, facing = nx === null ? 1 : .35 + .65 * Math.max(0, (dx * nx + dy * ny + dz * nz) / d), v = l.p * facing * Math.max(0, 1 - q / 1.6) ** 2 / (.45 + q * q);
    const c = l.c || LAMP; r += c[0] * v; g += c[1] * v; b += c[2] * v;
  }
  if (nz === 1 && win && L.shaft[3] > 0) { const v = inWindow(win, y - x * L.slant, x / L.run * 1 + .0) * L.shaft[3] * Math.max(0, 1 - x / 5.2); r += L.shaft[0] * v; g += L.shaft[1] * v; b += L.shaft[2] * v; }
  out[0] = r; out[1] = g; out[2] = b; return out;
}

// Paint one relit sprite. `surface(px, py)` maps a pixel (native, relative to the
// room's back corner) to its place in the room, so lamps light walls and floor
// correctly in three dimensions.
export function paintLit(canvas, img, glow, asset, origin, surface, L, lamps, win, scale = 1) {
  const w = Math.round(asset.width * scale), h = Math.round(asset.height * scale); canvas.width = w; canvas.height = h;
  const cx = canvas.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, h); const im = cx.getImageData(0, 0, w, h), p = im.data;
  let gp = null; if (glow && L.lamps > 0) { const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(glow, 0, 0, w, h); gp = tx.getImageData(0, 0, w, h).data; }
  // `asset.glow` sets how strongly the lamp pass shows; it is warmed slightly.
  // Light varies slowly: solve it on a coarse lattice and interpolate.
  const e = (asset.glow ?? .5) * L.lamps, gain = [e, e * .86, e * .62], Q = 6, gw = Math.ceil(w / Q) + 2, gh = Math.ceil(h / Q) + 2, G = new Float32Array(gw * gh * 3), o = [0, 0, 0], sf = { x: 0, y: 0, z: 0, nx: null, ny: 0, nz: 0 };
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { surface(origin.x + i * Q / scale, origin.y + j * Q / scale, sf); lightAt(L, lamps, win, sf.x, sf.y, sf.z, sf.nx, sf.ny, sf.nz, o); const k = (j * gw + i) * 3; G[k] = o[0]; G[k + 1] = o[1]; G[k + 2] = o[2]; }
  const [ck, cp] = L.contrast || [0, 0];
  for (let y = 0; y < h; y++) { const v = y / Q, j = v | 0, fv = v - j; for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; if (!p[k + 3]) continue; const u = x / Q, i = u | 0, fu = u - i, a = (j * gw + i) * 3, b = a + gw * 3;
    for (let c = 0; c < 3; c++) { const m = (G[a + c] * (1 - fu) + G[a + 3 + c] * fu) * (1 - fv) + (G[b + c] * (1 - fu) + G[b + 3 + c] * fu) * fv; let q = p[k + c] * m; if (ck) q = Math.max(0, q + (q - cp) * ck); if (gp) q += gp[k + c] * gain[c]; p[k + c] = q > 205 ? 255 - 50 * Math.exp(-(q - 205) / 50) : q; } } }   // soft shoulder, no harsh clipping
  cx.putImageData(im, 0, 0);
}

export function roomSurface(room) {
  return (px, py, s) => {
    const a = px / (TILE_W / 2), b = py / (TILE_H / 2), gx = (a + b) / 2, gy = (b - a) / 2;
    if (gx >= 0 && gy >= 0) { s.x = Math.min(gx, room.w); s.y = Math.min(gy, room.d); s.z = 0; s.nx = 0; s.ny = 0; s.nz = 1; return; }
    if (px < 0) { s.x = 0; s.y = -a; s.z = (-a * TILE_H / 2 - py) / Z_UNIT; s.nx = 1; s.ny = 0; s.nz = 0; } else { s.x = a; s.y = 0; s.z = (a * TILE_H / 2 - py) / Z_UNIT; s.nx = 0; s.ny = 1; s.nz = 0; }
  };
}
// Free-standing objects: treat each pixel as lying on the upright plane that
// faces the viewer through the object's centre.
export function standingSurface(gx, gy) {
  const X = (gx - gy) * TILE_W / 2, Y = (gx + gy) * TILE_H / 2;
  return (px, py, s) => { const d = (px - X) / TILE_W; s.x = gx + d; s.y = gy - d; s.z = Math.max(0, (Y - py) / Z_UNIT); s.nx = null; s.nz = 0; };
}

// The view outside: a dreamlike sky for each time of day.
export function paintSky(canvas, room, L, scale = 1) {
  const W = room.window, r = W.w / 2, sx = (y) => -y * TILE_W / 2, sy = (y, z) => y * TILE_H / 2 - z * Z_UNIT;
  const x0 = sx(W.cy + r) - 8, x1 = sx(W.cy - r) + 8, y0 = sy(W.cy - r, W.spring + r) - 8, y1 = sy(W.cy + r, W.z0) + 8, w = x1 - x0, h = y1 - y0;
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); const c = canvas.getContext('2d'); c.scale(scale, scale);
  c.beginPath(); const at = (y, z) => c.lineTo(sx(y) - x0, sy(y, z) - y0), k = .04; at(W.cy + r + k, W.z0 - k); for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40; at(W.cy + Math.cos(a) * (r + k), W.spring + Math.sin(a) * (r + k) * (W.rise ?? .92)); } at(W.cy - r - k, W.z0 - k); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, h * .12, w * .12, h * .92); L.sky.forEach((s, i) => g.addColorStop(i / 2, s)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const puff = (x, y, R, col, a) => { const f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, col); f.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = f; c.fillRect(0, 0, w, h); c.globalAlpha = 1; };
  if (L.stars > .4) { c.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) puff(w * (.05 + i * .115), h * (.66 - i * .055 + rnd() * .08), 34 + rnd() * 34, ['#8a5cc0', '#c06aa8', '#4c62c4'][i % 3], .34 * L.stars); c.globalCompositeOperation = 'source-over'; }
  for (let i = 0; i < 95; i++) { const x = rnd() * w, y = rnd() * h * .9, R = .35 + rnd() * rnd() * 1.5; c.globalAlpha = L.stars * (.35 + rnd() * .65); c.fillStyle = ['#fff', '#ffeccb', '#cfe0ff'][i % 3]; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); if (R > 1.45) { c.globalAlpha *= .6; c.fillRect(x - R * 3.4, y - .25, R * 6.8, .5); c.fillRect(x - .25, y - R * 3.4, .5, R * 6.8); } } c.globalAlpha = 1;
  const [kind, ox, oy, col] = L.orb, own = (W.rise ?? .92) === .92, top = W.spring + r * (W.rise ?? .92), py = W.cy + (.5 - ox) * W.w * .8, pz = top - (top - W.z0) * (.12 + oy * .55), X = own ? w * ox : sx(py) - x0, Y = own ? h * oy : sy(py, pz) - y0, R = kind === 'sun' ? 19 : 23; puff(X, Y, R * 3.8, col, kind === 'sun' ? .75 : .42 * Math.max(.5, L.stars)); c.globalAlpha = L.stars < .1 ? .55 : 1; c.fillStyle = col; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill();
  if (kind === 'moon') { c.fillStyle = '#cdbfe0'; for (const [a, b, m] of [[-.35, -.2, .22], [.25, .3, .28], [.3, -.4, .13], [-.2, .45, .15]]) { c.globalAlpha *= .75; c.beginPath(); c.arc(X + a * R, Y + b * R, m * R, 0, 7); c.fill(); } } c.globalAlpha = 1;
  // layered clouds along the horizon
  for (let l = 0; l < 3; l++) { c.fillStyle = L.stars > .8 ? ['#4a3b86', '#5b4a99', '#7461ad'][l] : L.stars > .4 ? ['#8b5a9c', '#c47a9f', '#eea08e'][l] : ['#e7e6fb', '#f5eef8', '#fffaf4'][l]; c.globalAlpha = .55 + l * .12; for (let i = 0; i < 9; i++) { const x = w * (i / 8) + rnd() * 16 - 8, y = h * (.86 - i * .052 + l * .055) + rnd() * 6; c.beginPath(); c.arc(x, y, 15 + rnd() * 12, 0, 7); c.fill(); c.fillRect(x - 24, y, 48, h); } } c.globalAlpha = 1;
  return { left: x0, top: y0, width: w, height: h };
}

// Any floor under any walls. The walls' own render supplies the shading: how much
// its floor was darkened or lit relative to that floor rendered alone.
export function swapFloor(shell, bare, mask, other) {
  const w = shell.naturalWidth || shell.width, h = shell.naturalHeight || shell.height, get = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return [c, x, x.getImageData(0, 0, w, h)]; };
  const [out, cx, a] = get(shell), b = get(bare)[2].data, m = get(mask)[2].data, o = get(other)[2].data, p = a.data;
  for (let k = 0; k < p.length; k += 4) { const u = m[k + 3] / 255; if (u < .02 || !o[k + 3]) continue; for (let c = 0; c < 3; c++) { const f = Math.max(.2, Math.min(1.5, p[k + c] / Math.max(24, b[k + c]))); p[k + c] = p[k + c] * (1 - u) + Math.min(255, o[k + c] * f) * u; } }
  cx.putImageData(a, 0, 0); return out;
}

// Split a painted plant into what stays (pot and all shadow) and what sways (solid
// pixels above `cut`), so the moving part never drags its shadow or shows a seam.
export function splitSway(el, moving, cut) {
  const w = el.width, h = el.height, a = el.getContext('2d'), b = moving.getContext('2d'); moving.width = w; moving.height = h; const im = a.getImageData(0, 0, w, h), up = b.createImageData(w, h), p = im.data, q = up.data, end = Math.min(h, Math.round(cut)) * w * 4;
  for (let k = 0; k < end; k += 4) if (p[k + 3] && Math.max(p[k], p[k + 1], p[k + 2]) > 13) { q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; q[k + 3] = p[k + 3]; if (k < end - w * 8) p[k + 3] = 0; }
  a.putImageData(im, 0, 0); b.putImageData(up, 0, 0);
}
