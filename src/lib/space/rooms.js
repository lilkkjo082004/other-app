// More than one room. The first one, the Retreat, stays where it always was
// (`_room.layout`), so older saves open as they are and an older version still finds
// it. Added rooms live in `_room.rooms`. Every room and every name has its own time in
// `_room.at`, so two devices changing two rooms both keep their change (mergeSpace in
// conversations.js). Which room is open (`here`) isn't shared: it has no time.
import { readLayout, starterLayout } from './room.js';

export const HOME = 'retreat', HOME_NAME = 'Celestial Retreat', MAX_ROOMS = 12, NAME_MAX = 48;
export const layoutKey = (id) => (id === HOME ? 'layout' : `room:${id}`), nameKey = (id) => `name:${id}`;
const okId = (id) => typeof id === 'string' && /^[a-z0-9-]{1,40}$/i.test(id);
export const cleanName = (n) => (typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim() : '');

// { here, list: [{ id, name, layout, made }] }, the Retreat first. Never cuts the list:
// two devices may each have added rooms, and what is left out here would be lost at the next save.
export function readRooms(saved) {
  const l = saved?.layout, own = saved?.rooms && typeof saved.rooms === 'object' ? saved.rooms : {}, found = new Map();
  // The first draft of this feature kept the other rooms inside the layout.
  const first = okId(l?.active) ? l.active : HOME, old = [...(l?.active ? [{ id: first, name: l.name, layout: l }] : []), ...(Array.isArray(l?.others) ? l.others : [])];
  for (const [i, r] of old.entries()) if (okId(r?.id) && r.id !== HOME && !found.has(r.id)) found.set(r.id, { id: r.id, name: cleanName(r.name) || 'Room', layout: readLayout(r.layout), made: i });
  const home = old.find((r) => r?.id === HOME);
  for (const id of Object.keys(own)) { const r = own[id]; if (id === HOME || !okId(id) || !r || typeof r !== 'object') continue; found.set(id, { id, name: cleanName(r.name) || 'Room', layout: readLayout(r.layout || starterLayout('botanical-sanctuary')), made: Number.isFinite(r.made) ? r.made : 0 }); }
  const list = [{ id: HOME, name: cleanName(own[HOME]?.name) || cleanName(home?.name) || HOME_NAME, layout: readLayout(old.length ? home?.layout : l), made: -1 }, ...[...found.values()].sort((a, b) => a.made - b.made || (a.id < b.id ? -1 : 1))];
  const here = saved?.here || (l?.active && first); return { here: list.some((r) => r.id === here) ? here : HOME, list };
}
export const writeRooms = ({ here, list }) => ({ layout: list[0].layout, here, rooms: Object.fromEntries(list.map(({ id, name, layout, made }) => [id, id === HOME ? { name } : { name, layout, made }])) });
export const newName = (list, base = 'Sunroom') => { const used = new Set(list.map((r) => r.name.toLowerCase())); let n = base; for (let i = 2; used.has(n.toLowerCase()); i++) n = `${base} ${i}`; return n; };
export const patchRoom = (rooms, id, patch) => ({ ...rooms, list: rooms.list.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
