// An app from before added rooms and paint (it doesn't say `knows: ['rooms']`) sends The Space
// without them, because it drops what it doesn't know when it combines two copies. Saved as it is,
// that would erase rooms for everyone (review of PR 24, R1). So what such an app left out is taken
// from the stored copy. It can still change what it does know: the first room and the view.
//
// Nothing here decides between two versions: only missing things are put back. A reset deletes
// the stored copy first, so there is nothing to put back then.
const own = (o, k) => !!o && typeof o === 'object' && Object.hasOwn(o, k), plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const EXTRA = /^(?:room|name):/;

export const knowsRooms = (b) => Array.isArray(b?.knows) && b.knows.includes('rooms');
export function keepRooms(state, stored) {
  const was = stored?.spacePos?._room; if (!plain(state) || !plain(was) || (!plain(was.rooms) && !plain(was.layout?.paint))) return state;
  const now = plain(state.spacePos?._room) ? state.spacePos._room : null, next = now ? { ...now } : { ...was };
  if (now) {
    next.at = { ...(now.at || {}) };
    if (plain(was.rooms)) { next.rooms = { ...was.rooms, ...(plain(now.rooms) ? now.rooms : {}) }; for (const [k, t] of Object.entries(was.at || {})) if (EXTRA.test(k) && !own(now.at, k)) next.at[k] = t; }
    for (const k of ['was', 'other']) if (own(was, k) && !own(now, k)) next[k] = was[k];
    // Paint on the first room: walls and floor stay painted, and every piece that is still there.
    if (plain(was.layout?.paint) && plain(now.layout) && !own(now.layout, 'paint')) {
      const there = new Set((Array.isArray(now.layout.items) ? now.layout.items : []).map((i) => `item:${i?.id}`)), paint = Object.fromEntries(Object.entries(was.layout.paint).filter(([k]) => !k.startsWith('item:') || there.has(k)));
      if (Object.keys(paint).length) next.layout = { ...now.layout, paint };
    }
  }
  return { ...state, spacePos: { ...(plain(state.spacePos) ? state.spacePos : {}), _room: next } };
}
