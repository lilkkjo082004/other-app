// Loads collections for The Space: manifests for the themes in use, then only
// the images a room needs. Everything is kept for the visit.
import { catalog, EXTRAS, MASTER } from '../../lib/space/room.js';
import { swapFloor } from '../../lib/space/light.js';
import { paintPiece, paintShell, wallsOf } from '../../lib/space/paint.js';

export const BASE = `${(import.meta.env && import.meta.env.BASE_URL) || './'}space/`;
const manifests = new Map(), images = new Map(), floors = new Map(); let index = null;
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
const once = (map, key, make) => { if (!map.has(key)) map.set(key, make().catch((e) => { map.delete(key); throw e; })); return map.get(key); };
const image = (src) => once(images, src, () => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; }));

export const loadThemes = async () => (index = index || await json(`${BASE}themes.json`));
export async function loadCatalog(themes) { return catalog(...await Promise.all([...new Set([MASTER, EXTRAS, ...themes])].map((t) => once(manifests, t, () => json(`${BASE}${t}/manifest.json`))))); }
export const urlOf = (a, file) => `${BASE}${a.dir || a.theme}/${file}`;
export const viewOf = (a, turn) => (turn === 90 && a.turned ? { ...a, ...a.turned } : a);

// Images for one placed piece: { img, glow }.
export async function loadPiece(a, turn, color = null) { const v = viewOf(a, turn), [img, glow] = await Promise.all([image(urlOf(v, v.files.base)), v.files.glow ? image(urlOf(v, v.files.glow)) : null]); return { img: color ? recent(`${a.key}|${turn}|${color}`, () => redo(img, (d) => paintPiece(d, color))) : img, glow }; }
// Recoloured copies (lib/space/paint.js). Someone trying colours makes many, so only the latest are kept.
const painted = new Map(), KEPT = 30, walls = new Map();
const recent = (key, make) => { const v = painted.get(key) || make(); painted.delete(key); painted.set(key, v); if (painted.size > KEPT) painted.delete(painted.keys().next().value); return v; };
const pixels = (img) => { const c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return { c, x, im: x.getImageData(0, 0, c.width, c.height) }; };
const redo = (img, fn) => { const { c, x, im } = pixels(img); fn(im.data, c.width, c.height); x.putImageData(im, 0, 0); return c; };
let lastShell = { key: null, img: null };
async function paintedShell(cat, room, base) {
  const p = room.paint || {}, key = [room.walls, room.floor, p.leftWall, p.rightWall, p.floor].join('|'); if (!p.leftWall && !p.rightWall && !p.floor) return base; if (lastShell.key === key) return { img: lastShell.img, glow: base.glow };
  const a = cat[`${room.walls}:shell`], own = cat[`${room.walls}:floor`], mask = p.floor && own ? pixels(await image(urlOf(own, own.files.mask))).im.data : null, plain = p.leftWall || p.rightWall ? await once(walls, room.walls, async () => { const { im } = pixels(await image(urlOf(a, a.files.base))); return wallsOf(im.data, im.width, im.height, a.anchor, a.window, a.curtains); }) : null;
  const img = redo(base.img, (d, w, h) => paintShell(d, w, h, a.anchor, plain, mask, p)); lastShell = { key, img }; return { img, glow: base.glow };
}
export const loadRoomShell = async (cat, room) => paintedShell(cat, room, await loadShell(cat, room.walls, room.floor));
export async function loadShell(cat, walls, floor) {
  const a = cat[`${walls}:shell`], base = await loadPiece(a, 0); if (floor === walls || !cat[`${floor}:floor`] || !cat[`${walls}:floor`]) return base;
  const img = await once(floors, `${walls}|${floor}`, async () => { const own = cat[`${walls}:floor`], other = cat[`${floor}:floor`], [bare, mask, next] = await Promise.all([image(urlOf(own, own.files.base)), image(urlOf(own, own.files.mask)), image(urlOf(other, other.files.base))]); return swapFloor(base.img, bare, mask, next); });
  return { img, glow: base.glow };
}
