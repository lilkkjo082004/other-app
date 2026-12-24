// Loads collections for The Space: manifests for the themes in use, then only
// the images a room needs. Everything is kept for the visit.
import { catalog, EXTRAS, MASTER } from '../../lib/space/room.js';
import { swapFloor } from '../../lib/space/light.js';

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
export async function loadPiece(a, turn) { const v = viewOf(a, turn), [img, glow] = await Promise.all([image(urlOf(v, v.files.base)), v.files.glow ? image(urlOf(v, v.files.glow)) : null]); return { img, glow }; }
export async function loadShell(cat, walls, floor) {
  const a = cat[`${walls}:shell`], base = await loadPiece(a, 0); if (floor === walls || !cat[`${floor}:floor`] || !cat[`${walls}:floor`]) return base;
  const img = await once(floors, `${walls}|${floor}`, async () => { const own = cat[`${walls}:floor`], other = cat[`${floor}:floor`], [bare, mask, next] = await Promise.all([image(urlOf(own, own.files.base)), image(urlOf(own, own.files.mask)), image(urlOf(other, other.files.base))]); return swapFloor(base.img, bare, mask, next); });
  return { img, glow: base.glow };
}
