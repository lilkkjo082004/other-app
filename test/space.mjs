// The Space: coordinates, depth, floor, behaviour, lighting and identity.
// Pure Node, like client.mjs. Run with: npm test
import { readFileSync, existsSync, statSync } from 'node:fs';
import { toScreen, toGrid, volume, compareDepth, depthOrder } from '../src/lib/space/iso.js';
import { EXTRAS, MASTER, MAX_ITEMS, blocked, catalog, checkLayout, findSpot, floorOf, interactionPoints, makeRoom, readLayout, readPositions, snap, solidsOf, starterLayout } from '../src/lib/space/room.js';
import { findPath, isFree } from '../src/lib/space/floor.js';
import { createWorld, activityWeights } from '../src/lib/space/world.js';
import { LIGHT, PHASES, lightFor, phaseAt, lampsOf, lightAt } from '../src/lib/space/light.js';
import { appearanceOf, makeLook, switchLook, wearsNew, temperOf, outline, FORMS, MATERIALS, BASE_Y } from '../src/lib/space/look.js';
import { customize, later, mergeSessions, eraseCompanion, slimCompanion } from '../src/lib/conversations.js';
import { genComp } from '../src/lib/companions.js';
import { NEW_VISUALS } from '../src/lib/visuals.js';
import { EXPRESSIONS, easeExpression } from '../src/lib/space/expressions.js';

let passed = 0, failed = 0;
const ok = (c, m) => { if (c) { passed++; console.log('  ✓', m); } else { failed++; console.log('  ✗', m); } };
const base = new URL('../public/space/', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, base)));
const themes = json('themes.json').map((t) => t.id), sets = [...themes, EXTRAS].map((t) => json(`${t}/manifest.json`)), cat = catalog(...sets), manifest = sets[0], room = makeRoom(starterLayout(), cat);
const bytes = (a, v = a) => Object.values(v.files).reduce((m, f) => m + statSync(new URL(`${v.dir || a.theme}/${f}`, base)).size, 0) / 1024;
const mk = (id, personality, status = 'awake') => ({ id, name: id, personality, status });
const three = [mk('a', 'warm, steady'), mk('b', 'introspective, old soul'), mk('c', 'chaotically enthusiastic')];

console.log('space: assets');
{
  const all = Object.values(cat);
  ok(all.every((a) => [a, a.turned].filter(Boolean).every((v) => Object.values(v.files).every((f) => existsSync(new URL(`${v.dir || a.theme}/${f}`, base))))), `every file of all ${all.length} assets exists`);
  ok(all.every((a) => a.license && a.anchor.length === 2 && a.width > 0 && a.theme && a.orientation && a.category), 'every asset has licence, anchor, size, theme and category');
  ok(themes.every((t) => cat[`${t}:shell`].window?.w > 0 && cat[`${t}:shell`].lamps?.length), 'every room knows its window and its built-in lights');
  ok(themes[0] === MASTER && themes.every((t) => cat[`${t}:shell`]), 'the approved master leads, and every collection has walls');
  for (const t of themes) { const r = makeRoom(starterLayout(t), cat), kb = bytes(cat[`${t}:shell`]) + [...new Set(r.items.map((i) => `${i.asset}|${i.turn}`))].reduce((n, k) => { const [a, turn] = k.split('|'); return n + bytes(cat[a], +turn ? cat[a].turned : cat[a]); }, 0); ok(kb < 400, `${t}: the furnished room downloads in under 400 KB (${kb.toFixed(0)} KB)`); }
}
console.log('space: coordinates and depth');
{
  const p = toScreen(3.2, 1.7, .5), g = toGrid(p.x, p.y, .5); ok(Math.abs(g.gx - 3.2) < 1e-9 && Math.abs(g.gy - 1.7) < 1e-9, 'grid to screen and back is exact');
  ok(toScreen(1, 0).x === 80 && toScreen(1, 0).y === 40, 'tiles are 2:1');
  const sofa = volume(3.95, .78, 2.9, 1.16, 1.2);
  ok(compareDepth(sofa, volume(5.3, 1.9, .62, .62, .95)) === -1, 'a companion in front of the sofa end is drawn over it');
  ok(compareDepth(sofa, volume(2.0, .6, .62, .62, .95)) === 1, 'a companion past the far end is drawn behind it');
  ok(compareDepth(sofa, volume(4.2, .9, .62, .62, .95, .62)) === -1, 'a companion sitting on the sofa is drawn over it');
  const o = depthOrder([{ id: 'front', vol: volume(5, 5, 1, 1, 1) }, { id: 'mid', vol: volume(3, 3, 1, 1, 1) }, { id: 'back', vol: volume(1, 1, 1, 1, 1) }]); ok(o.join() === 'back,mid,front', 'order runs back to front');
  let bad = 0; const solids = solidsOf(room, cat); for (let x = .6; x < 6.6; x += .4) for (let y = .6; y < 6.6; y += .4) { const items = [...solids.map((s) => ({ id: s.id, vol: s })), { id: '@', vol: volume(x, y, .62, .62, .95) }], ord = depthOrder(items); for (let i = 0; i < items.length; i++) for (let j = 0; j < items.length; j++) if (compareDepth(items[i].vol, items[j].vol) < 0 && ord.indexOf(items[i].id) > ord.indexOf(items[j].id)) bad++; }
  ok(bad === 0, 'no ordering conflicts with a companion anywhere in the room');
}
{
  // Seeded, so a failure can be repeated: random rooms of up to 14 pieces.
  let seed = 7, pairs = 0, sound = true; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; };
  for (let k = 0; k < 5000; k++) { const items = []; for (let i = 0; i < 14; i++) { const w = 1 + rnd(3), d = 1 + rnd(3), v = volume(rnd(8) + w / 2, rnd(8) + d / 2, w, d, 1); if (!items.some(({ vol: o }) => o.x0 < v.x1 && v.x0 < o.x1 && o.y0 < v.y1 && v.y0 < o.y1)) items.push({ id: i, vol: v }); }
    const at = new Map(depthOrder(items).map((id, i) => [id, i])); if (at.size !== items.length) sound = false; for (const a of items) for (const b of items) if (compareDepth(a.vol, b.vol) < 0) { pairs++; if (at.get(a.id) > at.get(b.id)) sound = false; } }
  ok(sound && pairs > 10000, `depth order holds for ${pairs} overlapping pairs in 5,000 rooms`);
}
console.log('space: starter room');
{
  ok(checkLayout(room, cat).length === 0, 'nothing overlaps, leaves the room or blocks an activity');
  const blocked = { ...room, items: [...room.items, { id: 'x', asset: `${MASTER}:sofa`, gx: 3.95, gy: 3.9 }] }; ok(checkLayout(blocked, cat).some((i) => i.kind === 'overlap' && /same place/.test(i.text)), 'an overlapping placement is explained in plain words');
  const kinds = new Set(interactionPoints(room, cat).map((p) => p.activity)); ok(['read', 'sleep', 'garden', 'watch', 'relax'].every((k) => kinds.has(k)), 'the room offers reading, sleeping, gardening, sky-watching and relaxing');
  const f = floorOf(room, cat), path = findPath(f, { gx: 1.5, gy: 5.6 }, { gx: 5, gy: 1.9 }); let clear = !!path, a = { gx: 1.5, gy: 5.6 };
  for (const b of path || []) { for (let t = .1; t < 1; t += .1) if (!isFree(f, a.gx + (b.gx - a.gx) * t, a.gy + (b.gy - a.gy) * t)) clear = false; a = b; } ok(clear, 'paths go around furniture');
  const old = readPositions({ a: { x: .3, y: .4 }, b: { x: .3, y: .4 } }, three, room, f); ok(three.every((c) => isFree(f, old[c.id].gx, old[c.id].gy)), 'positions saved by the old Space land on free floor'); ok(Math.hypot(old.a.gx - old.b.gx, old.a.gy - old.b.gy) >= 1, 'and nobody is stacked');
}
console.log('space: collections');
for (const t of themes) {
  const r = makeRoom(starterLayout(t), cat), points = interactionPoints(r, cat); ok(r.items.length === starterLayout(t).items.length && checkLayout(r, cat).length === 0, `${t}: every piece exists and the room works`);
  const w = createWorld({ room: r, cat, comps: three, positions: {}, phase: 'evening', seed: 11 }), did = new Set(); let stuck = 0; for (let i = 0; i < 12000; i++) { w.tick(.05); for (const a of w.agents.values()) { did.add(a.activity); a._w = a.mode === 'walk' ? (a._w || 0) + 1 : 0; if (a._w > 800) stuck++; } }
  ok(!stuck && did.size >= 4 && points.length >= 5, `${t}: companions live in it (${[...did].join(', ')})`);
}
console.log('space: decorating');
{
  const put = (o) => ({ id: 'n', turn: 0, ...o }), sofa = `${MASTER}:sofa`;
  ok(/same place/.test(blocked(room, cat, put({ asset: sofa, gx: 3.95, gy: 1 }))) && /inside the room/.test(blocked(room, cat, put({ asset: sofa, gx: .3, gy: 5 }))), 'a bad spot is refused, with the reason');
  ok(blocked(room, cat, room.items.find((i) => i.id === 'sofa')) === null, 'a piece never blocks itself'); ok(blocked(room, cat, put({ asset: `${MASTER}:rug-star`, gx: 3.5, gy: 3.5 })) === null, 'rugs go under furniture');
  const s1 = snap(put({ asset: `${MASTER}:coffee-table`, gx: 3.41, gy: 4.63 }), cat[`${MASTER}:coffee-table`]); ok((s1.gx * 4) % 1 === 0 && (s1.gy * 4) % 1 === 0, 'pieces snap to quarter tiles');
  const shelf = cat[`${MASTER}:bookshelf`], a0 = snap(put({ asset: shelf.key, gx: 4, gy: 4 }), shelf), a90 = snap(put({ asset: shelf.key, gx: 4, gy: 4, turn: 90 }), shelf); ok(a0.gy < .6 && a90.gx < .6 && a90.gy === 4, 'tall furniture stands against a wall, either wall');
  let r = room, n = 0; for (;;) { const at = findSpot(r, cat, { id: `x${n}`, asset: `${MASTER}:cushion-square`, turn: 0 }); if (!at || n > 200) break; n++; r = { ...r, items: [...r.items, at] }; } ok(n > 3 && n < 200 && !checkLayout(r, cat).some((i) => i.kind === 'overlap' || i.kind === 'outside'), `new pieces find free spots until the room is full (${n} more)`); ok(checkLayout(r, cat).some((i) => i.kind === 'crowded' || i.kind === 'unreachable'), 'an overfull room says so');
  const w = createWorld({ room: r, cat, comps: three, positions: {}, seed: 2 }); let fine = true; for (let i = 0; i < 4000; i++) { w.tick(.05); for (const a of w.agents.values()) if (!Number.isFinite(a.gx + a.gy)) fine = false; } ok(fine, 'and companions still cope in it');
  const empty = makeRoom({ walls: MASTER, floor: MASTER, items: [] }, cat), e = createWorld({ room: empty, cat, comps: three, positions: {}, seed: 2 }); for (let i = 0; i < 4000; i++) e.tick(.05); ok([...e.agents.values()].every((a) => Number.isFinite(a.gx)), 'an empty room works too');
  const l = starterLayout(), again = readLayout(JSON.parse(JSON.stringify(l))); ok(JSON.stringify(again) === JSON.stringify(l), 'a saved room comes back exactly');
  const junk = readLayout({ walls: '../x', floor: 7, items: [{ id: 'a', asset: 'x:<b>', gx: 1, gy: 1 }, { id: 'b', asset: sofa, gx: 'no', gy: 1 }, { id: 'c', asset: sofa, gx: 99, gy: 1, turn: 45 }, { id: 'c', asset: sofa, gx: 1, gy: 1 }, null] }); ok(junk.walls === MASTER && junk.items.length === 1 && junk.items[0].gx === 7 && junk.items[0].turn === 0, 'a damaged saved room is cleaned up, never trusted');
  ok(readLayout({ items: Array.from({ length: 90 }, (_, i) => ({ id: `${i}`, asset: sofa, gx: 1, gy: 1 })) }).items.length === MAX_ITEMS, 'the number of pieces is capped'); ok(readLayout(undefined).items.length === starterLayout().items.length, 'without a saved room, everyone starts in Celestial Retreat');
  const future = makeRoom({ walls: 'ice-palace', floor: 'ice-palace', items: [...l.items, { id: 'q', asset: 'ice-palace:throne', gx: 2, gy: 2 }] }, cat); ok(future.walls === MASTER && future.items.length === l.items.length, 'a room from a newer version still opens');
}
console.log('space: behaviour');
{
  const w = createWorld({ room, cat, comps: three, positions: {}, phase: 'evening', seed: 7 }); const seen = new Set(); let clash = 0, stuck = 0, out = 0;
  for (let i = 0; i < 20 * 60 * 20; i++) { w.tick(.05); const used = []; for (const a of w.agents.values()) { seen.add(a.activity); if (!Number.isFinite(a.gx) || a.gx < 0 || a.gx > 7 || a.gy < 0 || a.gy > 7) out++; if (a.mode === 'perform' && a.point) used.push(a.point.key); a._w = a.mode === 'walk' ? (a._w || 0) + 1 : 0; if (a._w > 800) stuck++; } if (new Set(used).size !== used.length) clash++; }
  ok(seen.size >= 5, `twenty simulated minutes stay varied (${[...seen].join(', ')})`); ok(!clash, 'two companions never share one seat'); ok(!stuck && !out, 'nobody gets stuck or leaves the room');
  const t = createWorld({ room, cat, comps: three, positions: {}, seed: 3 }); ok(t.talk('a', 'b'), 'two companions agree to talk'); for (let i = 0; i < 400 && !t.ready(); i++) t.tick(.05); t.faceOff(); const A = t.agents.get('a'), B = t.agents.get('b'); ok(t.ready() && A.face === -B.face && Math.hypot(A.gx - B.gx, A.gy - B.gy) < 3, 'they walk over and face each other'); t.endTalk(); ok(!t.talking, 'and carry on afterwards');
  const s = createWorld({ room, cat, comps: [mk('z', 'warm', 'sleeping'), three[1]], positions: {}, seed: 5 }); for (let i = 0; i < 2400; i++) s.tick(.05); ok(['sleep', 'rest'].includes(s.agents.get('z').activity), 'a sleeping companion stays asleep'); ok(!s.talk('z', 'b'), 'and is not pulled into conversations');
  const h = createWorld({ room, cat, comps: three, positions: {}, seed: 5 }); h.hold('a'); h.move('a', 6.1, 4.7); h.drop('a'); for (let i = 0; i < 300; i++) h.tick(.05); ok(h.agents.get('a').activity === 'sleep', 'dropping a companion on the nest tucks them in');
  const q = createWorld({ room, cat, comps: three, positions: {}, seed: 5, still: true }); q.ask('a', 'read'); ok(q.agents.get('a').mode === 'perform', 'with reduced motion, companions arrive without walking');
  ok(activityWeights(three[1], 'night').watch > activityWeights(three[2], 'afternoon').watch, 'choices follow personality and time of day'); ok(activityWeights(three[0], 'evening', .5, 'read').read < activityWeights(three[0], 'evening').read, 'the last activity is less likely to repeat');
}
console.log('space: light');
{
  ok([6, 13, 18, 23].map((h) => phaseAt(new Date(2026, 5, 1, h))).join() === PHASES.join(), 'the clock picks morning, afternoon, evening, night');
  ok(lightFor('night', cat[`${MASTER}:shell`]) === LIGHT.night, 'the approved room keeps its approved light exactly'); for (const t of themes.slice(1)) { const sh = cat[`${t}:shell`]; if (sh.tone) ok(lightFor('night', sh).ambient.every((v, k) => Math.abs(v / LIGHT.night.ambient[k] - 1) <= .26) && lightFor('night', sh).lamps === LIGHT.night.lamps, `${t}: only a gentle lean away from the approved light`); }
  const lamp = (ph, x, y) => lightAt(LIGHT[ph], lampsOf(room, cat, LIGHT[ph].lamps), room.window, x, y, 0, 0, 0, 1, [0, 0, 0]); const near = lamp('night', 6.2, 1.5), far = lamp('night', 5, 6.6); ok(near[0] > far[0] * 1.4 && near[0] / near[2] > far[0] / far[2], 'at night the lamp corner is brighter and warmer');
}
console.log('companions: identity');
{
  const born = three.map((c) => ({ ...c, look: makeLook(c) }));
  ok(JSON.stringify(makeLook(three[0])) === JSON.stringify(makeLook({ ...three[0], status: 'sleeping', color: { primary: '#000' } })), 'a look does not depend on mood, status or colour'); ok(new Set(born.map((c) => c.look.form)).size === 3, 'different temperaments get different silhouettes');
  ok(appearanceOf({ ...born[0], personality: 'bold and fiery', name: 'New' }) === born[0].look, 'a saved look never changes, even if personality or name does');
  ok(new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((id) => { const l = makeLook({ id, personality: 'warm' }); return [l.width, l.height, l.eyeSize].join(); })).size === 6, 'six warm companions still look like six individuals');
  ok(Object.keys(FORMS).every((form) => { const p = outline({ form, material: 'jelly', width: 1, height: 1, lean: 0 }, 28); return p.length === 28 && p.every((q) => q.every(Number.isFinite)) && Math.abs(Math.max(...p.map((q) => q[1])) - BASE_Y) < .03; }), 'every silhouette is closed and rests on the same floor line'); ok(Object.keys(MATERIALS).length === 6, 'six materials');
  const traits = ['mouth', 'cheek', 'brow', 'gloss', 'rim', 'tint', 'bob', 'blink', 'tiltBias'], many = Array.from({ length: 40 }, (_, i) => makeLook({ id: `m${i}`, personality: 'warm' })); ok(traits.every((k) => new Set(many.map((l) => l[k])).size > 10) && new Set(many.map((l) => l.sparkle)).size === 4, 'faces, finish, sparkle and movement vary between companions'); ok(many.every((l) => l.form === 'bun' && l.bob > .7 && l.bob < 1.4), 'while the silhouette stays the approved one');
  const want = ['neutral', 'content', 'happy', 'excited', 'curious', 'amused', 'thoughtful', 'confused', 'concerned', 'embarrassed', 'surprised', 'sleepy', 'relaxed', 'focused']; ok(want.every((k) => EXPRESSIONS[k]), 'all fourteen expressions exist');
  const cur = { ...EXPRESSIONS.neutral }; easeExpression(cur, EXPRESSIONS.surprised, .016); ok(cur.top > EXPRESSIONS.neutral.top && cur.top < EXPRESSIONS.surprised.top, 'expressions ease instead of snapping');
}
console.log('companions: choosing a look');
{
  const old = { id: 'a1', name: 'Ava', pronouns: 'she/her', personality: 'warm, steady', quirk: 'tea', color: { primary: '#7c5bf5' }, voice: { kind: 'browser', tone: 'warm' }, voiceIdx: 2, blob: .3, status: 'awake', journal: [{ text: 'x', scope: 'group' }], purchased: true };
  ok(!wearsNew(old), 'an existing companion keeps the original round body'); ok(!('look' in old), 'and nothing is written to them until someone chooses');
  const there = { ...old, ...switchLook(old, 'new') }, back = { ...there, ...switchLook(there, 'original') }, again = { ...back, ...switchLook(back, 'new') };
  ok(wearsNew(there) && !wearsNew(back) && wearsNew(again), 'they can switch, go back, and switch again'); ok(JSON.stringify(again.look) === JSON.stringify(there.look), 'and the same new shape is waiting');
  const rest = ({ look, ...c }) => JSON.stringify(c); ok([there, back, again].every((c) => rest(c) === JSON.stringify(old)), 'nothing but the shape changes: name, personality, colour, voice, journal and purchase are identical');
  const s = (c, savedAt) => ({ companions: [c], messages: [{ id: 'm1', role: 'user', content: 'hi', ts: 1, conversationId: 'group' }], memories: { a1: [{ id: 'k', kind: 'fact', text: 'likes tea', scope: 'group' }] }, bonds: { 'a1|b2': { n: 4 } }, savedAt });
  const m = mergeSessions(s(there, 2), s(old, 1)); ok(wearsNew(m.companions[0]) && m.memories.a1.length === 1 && m.bonds['a1|b2'].n === 4, 'the choice syncs between devices, with memories and bonds intact');
  ok(!('look' in eraseCompanion(s(there, 1), 'a1').companions[0]), 'deleting a companion deletes their look'); ok(!('look' in slimCompanion(there)), 'looks are not copied into every message');
}
console.log('two devices');
{
  const ava = { id: 'a', name: 'Ava', status: 'awake', personality: 'warm', color: { primary: '#111111' } }, ben = { id: 'b', name: 'Ben', status: 'awake', personality: 'shy', color: { primary: '#222222' } };
  const view = { light: 'auto', names: 'always', motion: true }, s = (comps, room, savedAt) => ({ companions: comps, messages: [], memories: {}, savedAt, spacePos: { a: { x: .1, y: .2 }, _room: { v: 2, ...view, layout: starterLayout(), ...room } } });
  const L1 = { ...starterLayout('midnight-library') }, L2 = { ...starterLayout('cottage-hideaway') };
  const laptop = s([customize(ava, switchLook(ava, 'new'), 100), ben], { layout: L1, at: { layout: 100 } }, 100), phone = s([ava, customize(ben, { color: { primary: '#ff0000' } }, 150)], { light: 'night', at: { light: 150 }, pos: { a: { gx: 1, gy: 1 } } }, 200);
  for (const [m, n] of [[mergeSessions(phone, laptop), 'phone saved last'], [mergeSessions(laptop, phone), 'laptop saved last']]) {
    ok(wearsNew(m.companions[0]) && m.companions[1].color.primary === '#ff0000', `${n}: a shape chosen on one and a color chosen on the other both survive`);
    ok(m.spacePos._room.layout.walls === 'midnight-library' && m.spacePos._room.light === 'night', `${n}: the decorated room and the other device\u2019s view both survive`);
  }
  const back = s([customize(laptop.companions[0], switchLook(laptop.companions[0], 'original'), 300), ben], { layout: L2, at: { layout: 300 } }, 300);
  ok([mergeSessions(back, laptop), mergeSessions(laptop, back)].every((m) => !wearsNew(m.companions[0]) && m.spacePos._room.layout.walls === 'cottage-hideaway'), 'when both changed the same thing, the later choice wins from either side');
  const slow = customize(laptop.companions[0], switchLook(laptop.companions[0], 'original'), 5); ok(slow.customized.look > 100, 'a device with a slow clock can still change its mind');
  const oldApp = { ...phone, spacePos: { a: { x: .5, y: .5 } } }; ok(mergeSessions(oldApp, laptop).spacePos._room.at.layout === 100, 'a version without the rooms can\u2019t erase one');
  const gone = eraseCompanion({ ...phone, bonds: {} }, 'a'); ok(!gone.spacePos.a && !gone.spacePos._room.pos.a && gone.spacePos._room.layout, 'deleting a companion clears where they stood, and keeps the room');
  ok(!('customized' in slimCompanion(slow)), 'none of this is copied into messages');
}
console.log('clocks, offline and older apps');
{
  // Two devices and a cloud, each with its own clock, using the app's own sync.
  const real = Date.now, base = real(); let skew = 0; Date.now = () => base + skew;
  const { Sync } = await import('../src/lib/sync.js'), copy = (x) => JSON.parse(JSON.stringify(x));
  const world = (skews, first) => {
    const cloud = { rev: 1, state: copy(first), up: true };
    const make = (name) => { const d = { s: copy(first), as: (fn) => { skew = skews[name]; try { return fn(); } finally { skew = 0; } } };
      const api = { pull: async (since) => { if (!cloud.up || d.offline) throw new Error('offline'); return since === cloud.rev ? { rev: cloud.rev, unchanged: true } : { rev: cloud.rev, state: copy(cloud.state) }; }, push: async (b) => { if (!cloud.up || d.offline) throw new Error('offline'); if (b.base.rev !== cloud.rev) throw Object.assign(new Error('x'), { code: 'conflict' }); cloud.rev++; cloud.state = copy(b.state); return { rev: cloud.rev }; } };
      d.sync = new Sync({ api, onIncoming: (n) => { d.s = mergeSessions(d.s, n); }, retryMs: 1e9 });
      d.set = async (part, value) => { d.as(() => { const r = d.s.spacePos._room; d.s = { ...d.s, savedAt: Date.now(), spacePos: { ...d.s.spacePos, _room: { ...r, [part]: value, at: { ...r.at, [part]: later(r.at?.[part]) } } } }; }); await go(d); };
      d.style = async (style) => { d.as(() => { d.s = { ...d.s, savedAt: Date.now(), companions: d.s.companions.map((c, i) => (i ? c : customize(c, switchLook(c, style)))) }; }); await go(d); };
      return d; };
    const go = async (d) => { d.sync.push(d.s); await new Promise((r) => setTimeout(r, 5)); }, see = async (d) => { await d.sync.refresh(); await new Promise((r) => setTimeout(r, 5)); };
    return { cloud, phone: make('phone'), laptop: make('laptop'), see, go };
  };
  const start = { schema: 2, savedAt: 1, companions: three.map((c) => ({ ...c })), messages: [], memories: {}, bonds: {}, spacePos: { _room: { v: 2, light: 'auto', names: 'always', motion: true, layout: starterLayout(), at: {} } } };
  const open = async (w) => { await w.phone.sync.start(() => w.phone.s, start); await w.laptop.sync.start(() => w.laptop.s, start); await new Promise((r) => setTimeout(r, 5)); };
  const settle = async (w) => { for (let i = 0; i < 3; i++) { await w.see(w.phone); await w.see(w.laptop); } }, all = (w, f) => [w.phone.s, w.laptop.s, w.cloud.state].map(f), same = (l, v) => l.every((x) => x === v);
  const DAY = 864e5, wall = (s) => s.spacePos._room.layout.walls;
  for (const [name, sk] of [['a phone two days behind', { phone: -2 * DAY, laptop: 0 }], ['a phone a year ahead', { phone: 365 * DAY, laptop: 0 }], ['time zones apart', { phone: 9 * 36e5, laptop: -7 * 36e5 }]]) {
    const w = world(sk, start); await open(w); await w.laptop.set('layout', starterLayout('midnight-library')); await settle(w); await w.phone.set('layout', starterLayout('cottage-hideaway')); await settle(w); const a = all(w, wall); await w.laptop.set('layout', starterLayout('cosmic-observatory')); await settle(w); await w.phone.style('new'); await settle(w); await w.laptop.style('original'); await settle(w);
    ok(same(a, 'cottage-hideaway') && same(all(w, wall), 'cosmic-observatory') && same(all(w, (s) => wearsNew(s.companions[0])), false), `${name}: each change made after seeing the last one wins, both ways`);
  }
  {
    const w = world({ phone: 0, laptop: 0 }, start); await open(w); await Promise.all([w.phone.set('light', 'night'), w.laptop.set('names', 'hidden')]); await w.phone.set('motion', false); await settle(w);
    ok(all(w, (s) => { const r = s.spacePos._room; return `${r.light} ${r.names} ${r.motion}`; }).every((x) => x === 'night hidden false'), 'view choices changed at the same time on two devices are all kept');
    await Promise.all([w.phone.set('light', 'morning'), w.laptop.set('light', 'evening')]); await settle(w); ok(new Set(all(w, (s) => s.spacePos._room.light)).size === 1, 'the same choice changed at the same moment settles on one answer everywhere');
  }
  {
    const w = world({ phone: 0, laptop: 0 }, start); await open(w); w.phone.offline = true; await w.phone.set('layout', starterLayout('kawaii-dreamland')); await w.phone.set('names', 'hidden'); skew = 0; await new Promise((r) => setTimeout(r, 5)); const t = base + 5000; Date.now = () => t; await w.laptop.set('layout', starterLayout('botanical-sanctuary')); await w.laptop.style('new');
    w.phone.offline = false; await w.phone.sync.pump(); await settle(w); ok(same(all(w, wall), 'botanical-sanctuary') && same(all(w, (s) => s.spacePos._room.names), 'hidden') && same(all(w, (s) => wearsNew(s.companions[0])), true), 'back online: the later room wins, and everything else done offline is kept'); Date.now = () => base + skew;
  }
  {
    const w = world({ phone: 0, laptop: 0 }, start); await open(w); await w.laptop.set('layout', starterLayout('midnight-library')); await w.laptop.style('new'); await settle(w);
    // A build without the rooms saves only screen positions; the app keeps the room beside them.
    w.phone.s = { ...w.phone.s, spacePos: { _room: w.phone.s.spacePos._room, a: { x: .2, y: .3 } } }; await w.go(w.phone); await settle(w); ok(same(all(w, wall), 'midnight-library') && w.cloud.state.spacePos.a?.x === .2, 'a device with the new look switched off keeps the room, and its own positions sync');
    // An app from before these times were recorded: no `at`, no `customized`.
    const old = copy(start); old.savedAt = base + 1e6; const m = mergeSessions(old, w.cloud.state); ok(wall(m) === 'midnight-library' && wearsNew(m.companions[0]), 'an older app saving last can\u2019t undo a room or a shape');
  }
  Date.now = real;
}
console.log('release switch');
{
  ok(!NEW_VISUALS && !('look' in genComp('leo', 0, [])), 'without the build switch, companions are created as before');
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), yml = read('.github/workflows/release.yml'), gate = JSON.parse(read('docs/release-gate.json')).gate, on = /VITE_NEW_VISUALS/.test(yml);
  const need = ['visual_master_approved', 'all_shipped_artwork_approved', 'backend_security_verified', 'privacy_verified', 'data_migration_verified', 'safety_verified', 'tested_on_physical_android', 'tested_on_physical_ios', 'owner_approved_release'];
  ok(need.every((k) => typeof gate[k]?.done === 'boolean') && need.every((k) => !gate[k].done || gate[k].note), 'the release gate lists every condition, with evidence for the ones that are met');
  ok(!on || need.every((k) => gate[k].done), 'the release can\u2019t turn the new visuals on until every condition is met'); ok(!gate.all_shipped_artwork_approved.done || Object.values(cat).every((a) => a.status === 'approved' && (!a.turned || a.turned.status === 'approved')), 'artwork counts as approved only when every piece is');
}
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);   // sync retry timers would keep it open
