// What companions do in the room. A small deterministic simulation: no React, no
// DOM, no network, no AI calls. The screen reads agent positions every frame and
// re-renders only when an activity changes (onChange).
import { findPath, nearestFree } from './floor.js';
import { interactionPoints, floorOf } from './room.js';
import { temperOf } from './look.js';

export const ACTIVITIES = {
  read: { label: 'reading', expression: 'focused', secs: [22, 44] },
  sleep: { label: 'asleep in the nest', expression: 'asleep', secs: [40, 80] },
  garden: { label: 'tending the plants', expression: 'content', secs: [14, 26] },
  watch: { label: 'watching the sky', expression: 'thoughtful', secs: [18, 34] },
  relax: { label: 'relaxing', expression: 'relaxed', secs: [18, 36] },
  work: { label: 'working at the desk', notes: ['making a gentle to-do list', 'writing something down', 'planning a small project', 'filling a notebook page'], expression: 'focused', secs: [24, 44] },
  create: { label: 'painting', notes: ['painting a small moon', 'mixing a new color', 'sketching the window', 'adding one more star'], expression: 'thoughtful', secs: [22, 40] },
  wander: { label: 'wandering about', expression: null, secs: [3, 8] },
  talk: { label: 'chatting', expression: 'amused', secs: [12, 12] },
  rest: { label: 'resting', expression: 'asleep', secs: [40, 80] },
};
const LABELS = { 'bookshelf:read': 'browsing the shelves', 'tall-shelf:read': 'up among the tall shelves', 'armchair:read': 'reading in the armchair', 'cushion-round:read': 'reading on a cushion', 'sofa:relax': 'sunk into the sofa', 'cushion-square:relax': 'lounging on a cushion', 'cushion-heart:relax': 'lounging on the heart cushion', 'garden-table:garden': 'potting something new', 'plant-large:garden': 'watering the big plant', 'terrarium:garden': 'peering into the terrarium', 'fern-stand:garden': 'misting the fern', 'flower-churn:garden': 'arranging flowers', 'telescope:watch': 'watching the sky', 'orrery:watch': 'following the little planets', 'fireplace:relax': 'warming up by the fire', 'plush:relax': 'leaning on the bear' };

// Leanings, not rules: every companion can do everything.
const TASTE = {
  warm: { create: 1.1, garden: 1.7, relax: 1.4, talk: 1.3 }, playful: { create: 1.7, work: .5, wander: 2.2, relax: .7, read: .6 }, quiet: { work: 1.3, read: 1.9, garden: 1.3, wander: .6 },
  bold: { work: 1.5, wander: 1.5, watch: 1.3, relax: 1.1 }, mystic: { create: 1.2, watch: 2.2, read: 1.4, wander: .7 }, dreamy: { create: 2.1, work: .6, watch: 1.7, relax: 1.4, garden: 1.2 },
};
const HOURS = {
  morning: { work: 1.3, garden: 1.7, sleep: .15, read: 1, watch: .8 }, afternoon: { work: 1.6, create: 1.5, sleep: .05, garden: 1.2, wander: 1.4 },
  evening: { work: .5, create: 1.2, relax: 1.7, read: 1.4, sleep: .15, watch: 1.1 }, night: { work: .25, create: .5, sleep: 1.5, watch: 1.8, read: 1.2, garden: .3, wander: .5 },
};

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function activityWeights(comp, phase, energy = .5, last = null) {
  const t = TASTE[temperOf(comp)] || {}, h = HOURS[phase] || {}, w = {};
  for (const k of ['read', 'sleep', 'garden', 'watch', 'relax', 'work', 'create', 'wander']) {
    let v = (k === 'wander' ? .7 : 1) * (t[k] ?? 1) * (h[k] ?? 1);
    if (k === 'wander' || k === 'garden') v *= .6 + energy * .8;
    if (k === 'sleep' || k === 'relax') v *= 1.4 - energy * .8;
    w[k] = k === last ? v * .12 : v;                    // avoid repeats
  }
  return w;
}

export function createWorld({ room, cat, comps, positions, phase = 'evening', energy = () => .5, seed = 1, still = false, onChange = () => {} }) {
  const rand = rng(seed), points = interactionPoints(room, cat), floor = floorOf(room, cat), claims = new Map(), agents = new Map();
  let clock = 0, talking = null;
  const span = ([a, b]) => a + rand() * (b - a);
  const sync = (list) => {
    for (const id of [...agents.keys()]) if (!list.some((c) => c.id === id)) { release(id); agents.delete(id); }
    for (const c of list) {
      const a = agents.get(c.id);
      if (a) { const was = a.comp.status; a.comp = c; if (was !== c.status) begin(a, c.status === 'sleeping' ? 'sleep' : 'wander'); continue; }
      const p = positions[c.id] || room.gather;
      agents.set(c.id, { id: c.id, comp: c, gx: p.gx, gy: p.gy, z: 0, mode: 'perform', activity: 'wander', point: null, path: [], face: 0, until: 1 + rand() * 4, moving: 0, hop: null, held: false, last: null });
      if (c.status === 'sleeping') begin(agents.get(c.id), 'sleep');
    }
  };
  function release(id) { for (const [k, v] of claims) if (v === id) claims.delete(k); }
  const others = (a) => [...agents.values()].filter((o) => o !== a).map((o) => (o.dest || o));

  function setActivity(a, activity) { a.activity = activity; onChange(a); }
  function begin(a, activity, forced = null) {
    release(a.id); a.last = a.activity; a.prop = null; a.note = null;
    const asleep = a.comp.status === 'sleeping'; if (asleep) activity = 'sleep';
    let point = forced;
    if (!point && activity !== 'wander') { const open = points.filter((p) => p.activity === activity && !claims.has(p.key)); point = open.length ? open[Math.floor(rand() * open.length)] : null; }
    if (!point && activity !== 'wander' && !asleep) activity = 'wander';
    if (!point && asleep) activity = 'rest';
    a.point = point; if (point) claims.set(point.key, a.id);
    let to;
    if (point) to = nearestFree(floor, point.stand.gx, point.stand.gy);
    else if (activity === 'rest') to = nearestFree(floor, a.gx, a.gy, others(a), .9);
    else to = nearestFree(floor, 1 + rand() * (room.w - 1.6), 1.8 + rand() * (room.d - 2.4), others(a), 1);
    travel(a, to || { gx: a.gx, gy: a.gy }, activity);
  }
  function travel(a, to, activity) {
    a.next = activity; a.dest = to;
    // Step down off furniture before walking.
    if (a.z > 0 && a.off) { a.hop = { from: { gx: a.gx, gy: a.gy, z: a.z }, to: { ...a.off, z: 0 }, t: 0 }; a.then = () => route(a, to); a.mode = 'hop'; } else route(a, to);
    if (still) settle(a);
    onChange(a);
  }
  function route(a, to) { a.path = findPath(floor, a, to) || [to]; a.mode = 'walk'; }
  function settle(a) {                                    // instant arrival (reduced motion)
    a.gx = a.dest.gx; a.gy = a.dest.gy; a.z = 0; a.hop = null; a.path = []; arrive(a, true);
  }
  function arrive(a, instant = false) {
    const p = a.point;
    if (p?.seat) {
      a.off = { gx: a.gx, gy: a.gy };
      if (instant) { a.gx = p.seat.gx; a.gy = p.seat.gy; a.z = p.seat.z; perform(a); return; }
      a.hop = { from: { gx: a.gx, gy: a.gy, z: 0 }, to: p.seat, t: 0 }; a.then = () => perform(a); a.mode = 'hop'; return;
    }
    perform(a);
  }
  function perform(a) {
    a.mode = 'perform'; a.moving = 0; a.dest = null; a.face = a.point ? a.point.face : a.next === 'talk' ? a.face : 0; a.prop = a.point?.prop || null;
    a.until = clock + (a.next === 'talk' ? 60 : span(ACTIVITIES[a.next].secs)); const notes = ACTIVITIES[a.next].notes; a.note = notes ? notes[Math.floor(rand() * notes.length)] : null; setActivity(a, a.next);
  }
  function choose(a) {
    if (a.comp.status === 'sleeping') { a.until = clock + 60; if (a.activity !== 'sleep' && a.activity !== 'rest') begin(a, 'sleep'); return; }
    const w = activityWeights(a.comp, api.phase, energy(a.comp), a.activity), sum = Object.values(w).reduce((x, y) => x + y, 0); let r = rand() * sum;
    for (const k of Object.keys(w)) { r -= w[k]; if (r <= 0) { begin(a, k); return; } }
    begin(a, 'wander');
  }
  function tick(dt) {
    dt = Math.min(dt, .1); clock += dt;
    for (const a of agents.values()) {
      if (a.held) continue;
      if (a.mode === 'walk') {
        const n = a.path[0]; if (!n) { arrive(a); continue; }
        const dx = n.gx - a.gx, dy = n.gy - a.gy, L = Math.hypot(dx, dy), sp = (.75 + .75 * energy(a.comp)) * dt;
        a.moving += dt; const sx = dx - dy; if (Math.abs(sx) > .05) a.face = Math.sign(sx);
        if (L <= sp) { a.gx = n.gx; a.gy = n.gy; a.path.shift(); if (!a.path.length) arrive(a); } else { a.gx += dx / L * sp; a.gy += dy / L * sp; }
      } else if (a.mode === 'hop') {
        const h = a.hop; h.t = Math.min(1, h.t + dt / .5); const e = h.t * h.t * (3 - 2 * h.t);
        a.gx = h.from.gx + (h.to.gx - h.from.gx) * e; a.gy = h.from.gy + (h.to.gy - h.from.gy) * e; a.z = h.from.z + ((h.to.z || 0) - h.from.z) * e; a.arc = Math.sin(Math.PI * h.t) * .32;
        if (h.t >= 1) { a.arc = 0; a.hop = null; const f = a.then; a.then = null; f && f(); }
      } else if (clock > a.until && a.activity !== 'talk') choose(a);
    }
  }
  const api = {
    agents, floor, points, phase, tick, sync,
    get clock() { return clock; },
    setPhase(p) { api.phase = p; },
    // Bring two companions face to face; returns false when either is busy sleeping.
    talk(idA, idB) {
      const a = agents.get(idA), b = agents.get(idB);
      if (!a || !b || a.held || b.held || [a, b].some((x) => x.comp.status !== 'awake' || x.activity === 'sleep')) return false;
      let mx = (a.gx + b.gx) / 2, my = (a.gy + b.gy) / 2; mx = mx * .5 + room.gather.gx * .5; my = my * .5 + room.gather.gy * .5;
      const [l, r] = (a.gx - a.gy) <= (b.gx - b.gy) ? [a, b] : [b, a], rest = [...agents.values()].filter((o) => o !== a && o !== b);
      const pl = nearestFree(floor, mx - .55, my + .55, rest, 1.2), pr = pl && nearestFree(floor, mx + .52, my - .52, [...rest, pl], 1.1); if (!pl || !pr) return false;
      for (const x of [l, r]) { release(x.id); x.point = null; x.prop = null; }
      talking = [l.id, r.id]; travel(l, pl, 'talk'); travel(r, pr, 'talk'); return true;
    },
    ready() { return !!talking && talking.every((id) => { const a = agents.get(id); return a && a.activity === 'talk' && a.mode === 'perform'; }); },
    faceOff() { if (!talking) return; const [l, r] = talking.map((id) => agents.get(id)); if (l && r) { l.face = 1; r.face = -1; } },
    endTalk() { if (!talking) return; for (const id of talking) { const a = agents.get(id); if (a && (a.activity === 'talk' || a.next === 'talk')) { a.activity = 'wander'; a.next = 'wander'; a.path = []; a.mode = 'perform'; a.until = clock + 1 + rand() * 3; onChange(a); } } talking = null; },
    get talking() { return talking; },
    hold(id) { const a = agents.get(id); if (!a) return; if (talking?.includes(id)) api.endTalk(); release(id); a.held = true; a.point = null; a.prop = null; a.path = []; a.hop = null; a.then = null; a.arc = 0; a.z = 0; a.activity = 'wander'; a.next = 'wander'; onChange(a); },
    move(id, gx, gy) { const a = agents.get(id); if (!a) return; a.gx = Math.max(.4, Math.min(room.w - .4, gx)); a.gy = Math.max(.4, Math.min(room.d - .4, gy)); },
    // Let go: near something useful they start using it, otherwise they stay put.
    drop(id) {
      const a = agents.get(id); if (!a) return; a.held = false;
      const near = points.filter((p) => !claims.has(p.key)).map((p) => { const q = p.seat || p.stand; return { p, d: Math.hypot(q.gx - a.gx, q.gy - a.gy) }; }).sort((x, y) => x.d - y.d)[0];
      const f = nearestFree(floor, a.gx, a.gy, others(a), .85); if (f) { a.gx = f.gx; a.gy = f.gy; }
      if (near && near.d < .75) begin(a, near.p.activity, near.p); else { a.mode = 'perform'; a.dest = null; a.until = clock + 8; onChange(a); }
    },
    ask(id, activity) { const a = agents.get(id); if (a && !a.held) begin(a, activity); },
    label(id) { const a = agents.get(id); if (!a) return ''; if (a.held) return 'in your hands'; if (a.mode !== 'perform') return a.next === 'talk' ? 'coming over to chat' : 'on the move'; return a.note || (a.point && LABELS[`${cat[a.point.asset]?.id}:${a.activity}`]) || ACTIVITIES[a.activity].label; },
    // Where to save them: the floor spot, never a perch.
    positions() { const o = {}; for (const a of agents.values()) { const p = a.z > 0 && a.off ? a.off : a; o[a.id] = { gx: +p.gx.toFixed(2), gy: +p.gy.toFixed(2) }; } return o; },
  };
  sync(comps);
  return api;
}
