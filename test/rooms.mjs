// More than one room, and paint: what is saved, what two devices make of it, and which
// pixels change.  node test/rooms.mjs     In a browser: test/e2e/rooms.mjs
import { mergeSpace } from '../src/lib/conversations.js';
import { readLayout, starterLayout } from '../src/lib/space/room.js';
import { HOME, MAX_ROOMS, cleanName, newName, readRooms, writeRooms } from '../src/lib/space/rooms.js';
import { paintPiece, paintShell, readHex, readPaint, wallsOf } from '../src/lib/space/paint.js';

let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c ? '' : `  ${JSON.stringify(x).slice(0, 400)}`}`); };
const copy = (x) => JSON.parse(JSON.stringify(x)), sun = () => starterLayout('botanical-sanctuary');

console.log('saved rooms');
const lib = { ...starterLayout('midnight-library'), walls: 'midnight-library' }, older = { v: 2, light: 'auto', layout: lib, at: { layout: 5 } }, r0 = readRooms(older);
ok('an older save opens as one room, with its furniture', r0.here === HOME && r0.list.length === 1 && r0.list[0].name === 'Celestial Retreat' && JSON.stringify(r0.list[0].layout) === JSON.stringify(readLayout(lib)), r0);
ok('nothing saved yet: the Retreat', readRooms({}).list.length === 1 && readRooms(undefined).list[0].layout.walls === 'celestial-retreat');
const two = { here: 'a1', list: [r0.list[0], { id: 'a1', name: 'Sunroom', layout: { ...sun(), paint: { leftWall: '#112233', 'item:sofa': '#445566' } }, made: 9 }] }, back = readRooms(copy({ v: 2, ...writeRooms(two) }));
ok('two rooms come back as they were, colors too', JSON.stringify(back) === JSON.stringify(readRooms(copy(writeRooms(back)))) && back.here === 'a1' && back.list[1].layout.paint['item:sofa'] === '#445566' && !back.list[0].layout.paint, back);
ok('a version without added rooms still finds the Retreat', JSON.stringify(readLayout(writeRooms(two).layout)) === JSON.stringify(r0.list[0].layout));
const draft = { layout: { ...sun(), active: 'x-1', name: 'My sunroom', paint: { floor: '#aabbcc' }, others: [{ id: 'retreat', name: 'Home', layout: lib }, { id: 'x-2', name: 'Den', layout: sun() }] } }, d = readRooms(draft);
ok('what the first draft of this feature saved is read', d.here === 'x-1' && d.list.map((r) => r.name).join() === 'Home,My sunroom,Den' && d.list[0].layout.walls === 'midnight-library' && d.list[1].layout.paint.floor === '#aabbcc', d);
const bad = readRooms({ here: 'nope', rooms: { constructor: { name: 5 }, '../x': { name: 'x' }, ok1: { name: '   ', layout: 'junk' }, n: null } });
ok('damaged data gives usable rooms, never a crash', bad.here === HOME && bad.list.every((r) => r.name && Array.isArray(r.layout.items)) && !bad.list.some((r) => r.id === '../x'), bad);
const many = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`r${i}`, { name: `R${i}`, layout: sun(), made: i }])); ok('more rooms than one may add are never cut off', MAX_ROOMS < 20 && readRooms({ rooms: many }).list.length === 21);
ok('names', cleanName('  A   b ') === 'A b' && cleanName('x'.repeat(90)).length === 48 && newName([{ name: 'Sunroom' }, { name: 'sunroom 2' }]) === 'Sunroom 3');

console.log('two devices');
const base = { light: 'auto', ...writeRooms({ here: HOME, list: [r0.list[0]] }), at: { layout: 5 } }, wrap = (r) => ({ _room: copy(r) }), both = (a, b) => [mergeSpace(wrap(a), wrap(b))._room, mergeSpace(wrap(b), wrap(a))._room];
const A = { ...base, rooms: { ...base.rooms, a: { name: 'A', layout: sun(), made: 1 } }, at: { layout: 5, 'room:a': 10, 'name:a': 10 } }, B = { ...base, rooms: { ...base.rooms, b: { name: 'B', layout: sun(), made: 2 } }, at: { layout: 5, 'room:b': 11, 'name:b': 11 } };
ok('each added a room: both are kept', both(A, B).every((r) => readRooms(r).list.map((x) => x.name).join() === 'Celestial Retreat,A,B'));
const A1 = copy(A), A2 = copy(A); A1.rooms.a.layout = { ...sun(), paint: { leftWall: '#111111' } }; A1.at['room:a'] = 20; A2.rooms.a.name = 'Den'; A2.at['name:a'] = 21; A2.layout = { ...lib, paint: { floor: '#222222' } }; A2.at.layout = 22;
ok('one painted a room, the other renamed it and painted the Retreat: all three are kept', both(A1, A2).every((r) => r.rooms.a.name === 'Den' && r.rooms.a.layout.paint?.leftWall === '#111111' && r.layout.paint?.floor === '#222222'));
const A3 = copy(A); A3.rooms.a.layout = { ...sun(), paint: { leftWall: '#333333' } }; A3.at['room:a'] = 25; ok('both painted the same room: the later one, on both sides', both(A1, A3).every((r) => r.rooms.a.layout.paint.leftWall === '#333333' && r.at['room:a'] === 25));
const same = copy(A3); same.rooms.a.layout.paint.leftWall = '#444444'; const [m1, m2] = both(A3, same); ok('at the same moment: the same answer everywhere', JSON.stringify(m1.rooms) === JSON.stringify(m2.rooms));
const oldApp = { light: 'night', layout: lib, at: { ...A.at, light: 30 } }; ok('a version that knows no added rooms can’t erase one', both(oldApp, A).every((r) => r.rooms.a?.name === 'A' && r.light === 'night'));
ok('opening another room isn’t a change', JSON.stringify(mergeSpace(wrap({ ...A, here: 'a' }), wrap(A))._room.at) === JSON.stringify(A.at));

console.log('colors');
ok('typed colors', ['#A4B8AA', 'a4b8aa', ' #a4b8aa '].every((c) => readHex(c) === '#a4b8aa') && readHex('#abc') === '#aabbcc' && ['', 'red', '#12345', '#gggggg', 'url(x)', null].every((c) => readHex(c) === null));
ok('saved colors are checked, and those of pieces that are gone are dropped', JSON.stringify(readPaint({ leftWall: '#ABCDEF', floor: 'red', roof: '#111111', 'item:sofa': '#123456', 'item:gone': '#123456' }, [{ id: 'sofa' }])) === '{"leftWall":"#abcdef","item:sofa":"#123456"}');

// A small room drawn here: plain walls with a frame around a picture almost the color of the wall, a ring with wallpaper inside it (R4), a rail and a skirting.
{ const W = 1173, H = 953, an = [584, 355], win = { cy: 3.55, w: 2.7, z0: .9, spring: 1.75, rise: .92 }, px = new Uint8ClampedArray(W * H * 4), fl = new Uint8ClampedArray(W * H * 4), kind = new Uint8Array(W * H), set = (k, c) => { px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - an[0], Y = y - an[1], a = X / 80, b = Y / 40, gx = (a + b) / 2, gy = (b - a) / 2, i = y * W + x, k = i * 4, grain = 1 + ((x * 7 + y * 13) % 11 - 5) / 100;
    if (gx >= 0 && gy >= 0 && gx <= 7 && gy <= 7) { set(k, [200 * grain, 150 * grain, 110 * grain]); fl[k + 3] = 255; kind[i] = 1; continue; }
    const u = Math.abs(a), z = (u * 40 - Y) / 97.98; if (u > 7 || z < 0 || z > 3.5) continue; const lit = (1 - u * .02) * grain;
    if (z < .65 || z > 3.35) { set(k, [250, 240, 225]); kind[i] = 2; } else if (X >= 0 && u > 4 && u < 5 && z > 1.5 && z < 2.3) { const rim = u < 4.1 || u > 4.9 || z < 1.6 || z > 2.2; set(k, rim ? [150, 90, 40] : [178 * lit, 150 * lit, 192 * lit]); kind[i] = rim ? 3 : 4; } else if (X >= 0 && Math.abs(Math.hypot(u - 2.8, z - 1.6) - .4) < .04) { set(k, [240, 230, 180]); kind[i] = 3; } else { set(k, [170 * lit, 150 * lit, 200 * lit]); kind[i] = X < 0 ? 5 : 6; } }
  const walls = wallsOf(px, W, H, an, win, true), was = px.slice(), go = (paint) => { const p = was.slice(); paintShell(p, W, H, an, walls, fl, paint); return p; }, changed = (p, n) => { let c = 0, t = 0; for (let i = 0; i < kind.length; i++) if (kind[i] === n) { t++; if (Math.abs(p[i * 4] - was[i * 4]) + Math.abs(p[i * 4 + 1] - was[i * 4 + 1]) + Math.abs(p[i * 4 + 2] - was[i * 4 + 2]) > 6) c++; } return c / t; };
  const L = go({ leftWall: '#c0392b' }), R = go({ rightWall: '#2e86c1' }), F = go({ floor: '#27ae60' }), only = (p, on) => [1, 2, 3, 4, 5, 6].every((n) => (n === on ? changed(p, n) > (on === 5 ? .4 : .94) : changed(p, n) < .002));
  ok('the left wall changes alone: not the trim, the picture, the floor or the other wall', only(L, 5), [1, 2, 3, 4, 5, 6].map((n) => changed(L, n)));
  ok('so does the right wall, around a picture almost its color and inside a thin ring', only(R, 6), [1, 2, 3, 4, 5, 6].map((n) => changed(R, n))); ok('and the floor', only(F, 1), [1, 2, 3, 4, 5, 6].map((n) => changed(F, n)));
  const at = (p, u, z) => { const k = (Math.round(an[1] + u * 40 - z * 97.98) * W + Math.round(an[0] + u * 80)) * 4; return [p[k], p[k + 1], p[k + 2]]; }, c = at(R, 2, 2.7); ok('wallpaper inside a thin ring is painted (R4)', [46, 134, 193].every((v, i) => Math.abs(v - at(R, 2.8, 1.6)[i]) < 22), at(R, 2.8, 1.6)); ok('the wall looks like the color that was picked', [46, 134, 193].every((v, i) => Math.abs(v - c[i]) < 22), c);
  const spread = (p) => { const l = []; for (let x = 0; x < 40; x++) { const k = ((an[1] + 80 - 200) * W + an[0] + 160 + x) * 4; l.push(p[k + 2]); } return (Math.max(...l) - Math.min(...l)) / Math.max(...l); }; const flat = ['#000000', '#ff00ff', '#ffffff', '#00ff00'].map((c) => [c, spread(go({ rightWall: c })), new Set((() => { const p = go({ rightWall: c }), l = []; for (let x = 0; x < 40; x++) { const k = ((an[1] + 80 - 200) * W + an[0] + 160 + x) * 4; l.push(`${p[k]},${p[k + 1]},${p[k + 2]}`); } return l; })()).size]); ok('also pure black, white and full colors (R5)', flat.every((x) => x[2] >= 4), flat); ok('and keeps its grain', Math.abs(spread(R) - spread(was)) < .03 && spread(R) > .05, [spread(R), spread(was)]); }
{ const p = new Uint8ClampedArray(400 * 4); for (let i = 0; i < 400; i++) { const v = i < 40 ? 0 : 90 + (i % 80); p.set([v, v * .8, v * .6, i < 20 ? 0 : i < 40 ? 90 : 255], i * 4); } const was = p.slice(); paintPiece(p, '#3060c0'); ok('a piece takes the color, keeps light and dark, and its shadow stays black', p[60 * 4 + 2] > p[60 * 4] && p[119 * 4 + 2] > p[80 * 4 + 2] && p[30 * 4 + 2] === 0 && was.every((v, k) => k % 4 !== 3 || p[k] === v)); }
console.log('one room changed on two devices that didn’t know of each other (R2)');
{ const start = { _room: { v: 2, layout: starterLayout(), rooms: { sun: { name: 'Sunroom', layout: sun(), made: 1 } }, at: { layout: 1, 'room:sun': 1, 'name:sun': 1 } } };
  // What the screen does when a room is saved.
  const saved = (s, color, t) => { const n = copy(s), r = n._room; r.rooms.sun.layout.paint = { floor: color }; r.was = { ...r.was, 'room:sun': [r.at['room:sun'], ...(r.was?.['room:sun'] || [])] }; r.at['room:sun'] = t; return n; }, floor = (s) => s._room.rooms.sun.layout.paint?.floor, there = (s) => s._room.other?.['room:sun'];
  const a = saved(saved(start, '#000011', 10), '#000022', 12), b = saved(start, '#ff0000', 11), m1 = mergeSpace(a, b), m2 = mergeSpace(b, a);
  ok('the later version counts, the other one is kept, whichever device syncs first', [m1, m2].every((m) => floor(m) === '#000022' && there(m)?.layout.paint.floor === '#ff0000' && there(m).at === 11), [m1._room.other, m2._room.other]);
  ok('one after the other is no conflict', !there(mergeSpace(saved(b, '#00ff00', 20), b)) && !there(mergeSpace(b, saved(b, '#00ff00', 20))));
  ok('nor are two different rooms', !Object.keys(mergeSpace(a, start)._room.other || {}).length);
  ok('it stays until somebody chooses, also after more syncs', there(mergeSpace(m1, m2)) && there(mergeSpace(copy(m1), b)) && there(mergeSpace(a, m1)));
  const kept = copy(m1); kept._room.was['room:sun'].push(11); delete kept._room.other; ok('once chosen, no other device brings it back', !there(mergeSpace(kept, m1)) && !there(mergeSpace(m1, kept)) && !there(mergeSpace(kept, b)) && floor(mergeSpace(m1, kept)) === '#000022');
  const swap = saved(m1, '#ff0000', 30); swap._room.was['room:sun'].push(11); delete swap._room.other; ok('nor when the other one was chosen', floor(mergeSpace(m1, swap)) === '#ff0000' && !there(mergeSpace(m1, swap)) && !there(mergeSpace(swap, a)));
  ok('a save from before this has no history, so nothing is claimed', !there(mergeSpace({ _room: { ...copy(start)._room, at: { ...start._room.at, 'room:sun': 9 } } }, start)));
  const { forUpload } = await import('../src/lib/sync.js'); const up = forUpload({ messages: [], spacePos: { _room: { ...m1._room, here: 'sun' } } }); ok('which room is open is never uploaded, and stays on its device (R6)', !('here' in up.spacePos._room) && mergeSpace(up.spacePos, { _room: { ...m1._room, here: 'sun' } })._room.here === 'sun' && mergeSpace({ _room: { ...m1._room, here: 'sun' } }, up.spacePos)._room.here === 'sun'); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
