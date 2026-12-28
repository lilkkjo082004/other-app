import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import SquishyBlob from '../components/SquishyBlob.jsx';
import { BLOB_BOX } from '../components/JellyBlob.jsx';
import ViewSheet from '../components/space/ViewSheet.jsx';
import DecorPanel from '../components/space/DecorPanel.jsx';
import { loadCatalog, loadPiece, loadShell, urlOf, viewOf } from '../components/space/assets.js';
import { appearanceOf, wearsNew, temperOf, FORMS } from '../lib/space/look.js';
import { companionMood } from '../lib/mood.js';
import { genAmbient, bumpBond } from '../lib/relationships.js';
import { ROOM_CHOICES, later as nextStamp } from '../lib/conversations.js';
import { currentActivity } from '../lib/presence.js';
import { vitality } from '../lib/innerlife.js';
import { seasonalTheme, seasonalParticles } from '../lib/seasonal.js';
import { resumeAmbiance, stopAmbiance } from '../lib/ambiance.js';
import { toScreen, toGrid, volume, depthOrder } from '../lib/space/iso.js';
import { sizeOf } from '../lib/space/floor.js';
import { MASTER, blocked, checkLayout, findSpot, floorOf, makeRoom, readLayout, readPositions, snap, solidsOf, starterLayout, themesIn, SNAP } from '../lib/space/room.js';
import { createWorld, ACTIVITIES } from '../lib/space/world.js';
import { PHASES, lightFor, phaseAt, lampsOf, paintLit, paintSky, roomSurface, splitSway, standingSurface, turnXY } from '../lib/space/light.js';

// The Space: the companions' shared home. An isometric room where they read,
// garden, nap, work, paint, watch the sky and talk to each other, with the same
// pet, drag and two-finger stretch as before, and which people can decorate. All
// of it runs on the device with no AI calls.

const BODY_W = 128;                                         // companion width, native px
const SIZE = Math.round(BODY_W / BLOB_BOX.body * BLOB_BOX.view);
const FOOT = (BLOB_BOX.baseY + BLOB_BOX.pad) / BLOB_BOX.view * SIZE;
const MAX_ZOOM = 3.2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// The original round body reaches a little lower than the new, flat-based ones.
const dip = (c) => (wearsNew(c) ? 0 : 7.6 / BLOB_BOX.view * SIZE);
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!document.querySelector('.other-calm'); } catch (e) { return false; } };

// Pet reactions follow temperament.
const PET = {
  playful: { glyphs: ['✦', '✧', '♡'], words: ['hehe~', 'again!', 'that tickles', 'eee'], burst: 5, look: 'excited' },
  quiet: { glyphs: ['✧', '·'], words: ['oh…', 'hm', 'okay, that’s nice', 'hi'], burst: 2, look: 'embarrassed' },
  warm: { glyphs: ['♡', '✦'], words: ['mmm ♡', 'cozy', 'hi, you', '♡'], burst: 4, look: 'happy' },
  bold: { glyphs: ['✦', '✧'], words: ['yes!', 'more!', 'hey, you', 'ha!'], burst: 5, look: 'amused' },
  mystic: { glyphs: ['✧', '·', '✦'], words: ['…oh', 'soft', 'I felt that', 'mm'], burst: 3, look: 'surprised' },
  dreamy: { glyphs: ['✧', '♡'], words: ['floaty', 'ooh', 'like a cloud', '♡'], burst: 3, look: 'happy' },
};
const rimClip = (a) => { const pts = ['0px ' + a.height + 'px', `0px ${a.anchor[1] - a.rim.z * 98}px`]; for (let i = 0; i <= 24; i++) { const t = Math.PI * (1 - i / 24); pts.push(`${(a.anchor[0] + Math.cos(t) * a.rim.w * 113).toFixed(1)}px ${(a.anchor[1] - a.rim.z * 98 + Math.sin(t) * a.rim.r * 56.6).toFixed(1)}px`); } pts.push(`${a.width}px ${a.anchor[1] - a.rim.z * 98}px`, `${a.width}px ${a.height}px`); return `polygon(${pts.join(',')})`; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export default function RoomSpace({ comps, bonds, positions, onPositions, onBonds, onInteract, lore, onBack, onOpenProfile, onToday, onCheckIn, onChat }) {
  const living = useMemo(() => (comps || []).filter((c) => c.status !== 'deleted'), [comps]);
  const theme = seasonalTheme(), particles = useMemo(() => seasonalParticles({ ...theme, glyphs: theme.glyphs.filter((g) => g.length === 1) }, 10), [theme.key]);
  const still = useMemo(reduced, []), kept = positions?._room || {};

  const [suite, setSuite] = useState(() => readSuite(kept.layout));
  const [layout, setLayout] = useState(() => readPaintedLayout(kept.layout));
  const [cat, setCat] = useState(null), [room, setRoom] = useState(null), [art, setArt] = useState(null);   // art: images for exactly `room`
  const [failed, setFailed] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [zoomBy, setZoomBy] = useState(null);               // times the whole-room size; null = framed for this screen
  const [focus, setFocus] = useState(null);
  const [lightPref, setLightPref] = useState(PHASES.includes(kept.light) ? kept.light : 'auto');
  const [names, setNames] = useState(['always', 'selected', 'hidden'].includes(kept.names) ? kept.names : (typeof window !== 'undefined' && window.innerWidth < 600 ? 'selected' : 'always'));
  const [motionPref, setMotionPref] = useState(kept.motion !== false);
  const [clockPhase, setClockPhase] = useState(phaseAt());
  const [viewOpen, setViewOpen] = useState(false), [immersive, setImmersive] = useState(false);
  const [decor, setDecor] = useState(null);                 // { past, future, before, sel, message }
  const [, redraw] = useState(0);
  const [fx, setFx] = useState([]);                         // floating glyphs
  const [say, setSay] = useState(null);                     // { id, text } conversation line
  const [word, setWord] = useState(null);                   // { id, text } pet reaction
  const phase = lightPref === 'auto' ? clockPhase : lightPref, lively = motionPref && !still, decorating = !!decor;

  const stageRef = useRef(null), sceneRef = useRef(null), worldRef = useRef(null), els = useRef({}), itemEls = useRef({}), poses = useRef({}), pops = useRef({}), painted = useRef({});
  const pointers = useRef(new Map()), touches = useRef(new Map()), centre = useRef({ x: 0, y: 130 }), camRef = useRef({}), timers = useRef([]), dragItem = useRef(null);
  const bondsRef = useRef(bonds); bondsRef.current = bonds;
  const prefs = useRef({}); prefs.current = { light: lightPref, names, motion: motionPref, layout: packSuite(suite, decorating ? decor.before : layout) };
  const saved = useRef(positions), at = useRef({ ...kept.at });
  // Another device changed the room or the view while this one was open: take the
  // later choice, so saving here can't put the old one back.
  useEffect(() => {
    const p = positions?._room, fresh = ROOM_CHOICES.filter((k) => (p?.at?.[k] || 0) > (at.current[k] || 0)); if (!fresh.length) return;
    for (const k of fresh) {
      at.current = { ...at.current, [k]: p.at[k] };
      if (k === 'layout') { const l = readPaintedLayout(p.layout); const incoming = readSuite(p.layout); setSuite(incoming); prefs.current = { ...prefs.current, layout: p.layout }; if (decorating && incoming.id === suite.id) setDecor((d) => ({ ...d, before: l, message: 'This room was just changed on another device. Saving here will replace that version.' })); else { setDecor(null); setLayout(l); } }
      if (k === 'light') { const v = PHASES.includes(p.light) ? p.light : 'auto'; prefs.current = { ...prefs.current, light: v }; setLightPref(v); }
      if (k === 'names') { const v = ['always', 'selected', 'hidden'].includes(p.names) ? p.names : names; prefs.current = { ...prefs.current, names: v }; setNames(v); }
      if (k === 'motion') { const v = p.motion !== false; prefs.current = { ...prefs.current, motion: v }; setMotionPref(v); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(positions?._room?.at)]);
  const part = (id, k) => (el) => { (els.current[id] || (els.current[id] = {}))[k] = el; };
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.current.push(t); return t; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // The soundscape belongs to The Space: resume on entry (or first tap, since
  // browsers need a gesture) and stop on leaving.
  useEffect(() => {
    resumeAmbiance(); const first = () => resumeAmbiance(); window.addEventListener('pointerdown', first, { once: true });
    return () => { window.removeEventListener('pointerdown', first); stopAmbiance(); };
  }, []);
  useEffect(() => { const t = setInterval(() => setClockPhase(phaseAt()), 60000); return () => clearInterval(t); }, []);
  useEffect(() => { const el = stageRef.current; if (!el) return undefined; const read = () => setBox({ w: el.clientWidth, h: el.clientHeight }), ro = new ResizeObserver(read); ro.observe(el); read(); return () => ro.disconnect(); }, []);

  // Art loads only when The Space opens, and only what this room uses. The old
  // room stays on screen until everything for the new one has arrived.
  const themeKey = themesIn(layout).sort().join();
  useEffect(() => { let live = true; loadCatalog(themeKey.split(',')).then((c) => live && setCat((old) => ({ ...old, ...c }))).catch(() => live && setFailed(true)); return () => { live = false; }; }, [themeKey]);
  useEffect(() => {
    if (!cat || themesIn(layout).some((t) => !cat[`${t}:shell`])) return undefined; let live = true; const next = makeRoom(layout, cat);
    (async () => {
      const images = { _shell: await loadShell(cat, next.walls, next.floor) }; await Promise.all([...new Set(next.items.map((i) => `${i.asset}|${i.turn}`))].map(async (k) => { const [a, t] = k.split('|'); images[k] = await loadPiece(cat[a], +t); }));
      if (live) { setArt(images); setRoom(next); setFailed(false); }
    })().catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [cat, layout]);

  const shell = room && cat[`${room.walls}:shell`], ready = !!(room && art && shell);
  const fit = shell && box.w ? Math.min((box.w - 12) / shell.width, (box.h - 12) / shell.height, 1) : 0;
  // The whole room shows first, on every screen (owner decision). The immersive
  // view and zoom come closer.
  const framed = fit ? immersive ? clamp((box.h * .72) / (shell.height * fit), 1, 1.75) : 1 : 1, factor = zoomBy ?? (decorating ? 1 : framed), zoom = fit * factor;
  const energyOf = useCallback((c) => (c.status === 'awake' ? companionMood(c, []).energy : 0.1), []);
  const zoomRef = useRef(1); zoomRef.current = factor;
  const zoomTo = (v) => setZoomBy(clamp(v, 1, MAX_ZOOM));

  const save = useCallback(() => { const w = worldRef.current; if (!w) return;
    // Room state lives beside the classic screen positions, never over them, so
    // turning the new room off again loses nothing. Deleted companions are dropped.
    const pos = w.positions(), old = Object.fromEntries(Object.entries(saved.current || {}).filter(([id, p]) => pos[id] && Number.isFinite(p?.x)));
    onPositions?.(saved.current = { ...old, _room: { v: 2, ...prefs.current, at: at.current, pos } }); }, [onPositions]);
  const keep = (patch) => { for (const k of Object.keys(patch)) at.current = { ...at.current, [k]: nextStamp(at.current[k]) }; prefs.current = { ...prefs.current, ...patch }; save(); };

  function chooseRoom(id) {
    if (suite.id === id) return;
    const next = suite.others.find((entry) => entry.id === id);
    if (next) enterRoom(next);
  }

  function enterRoom(next) {
    const following = {
      id: next.id,
      name: next.name,
      others: [...suite.others.filter((entry) => entry.id !== next.id), { id: suite.id, name: suite.name, layout }],
    };
    setSuite(following);
    setLayout(next.layout);
    setFocus(null);
    setSay(null);
    setZoomBy(null);
    keep({ layout: packSuite(following, next.layout) });
  }

  function addRoom() {
    if (suite.others.length >= MAX_ROOMS - 1) return;
    enterRoom({ id: self.crypto.randomUUID(), name: 'Sunroom', layout: starterLayout('botanical-sanctuary') });
  }

  function renameRoom(name) {
    const clean = name.trim();
    if (!clean || clean === suite.name) return;
    const next = { ...suite, name: clean };
    setSuite(next);
    keep({ layout: packSuite(next, layout) });
  }

  // The simulation outlives re-renders. A new layout starts a fresh one, with
  // everyone where they stood; while decorating, companions wait.
  useEffect(() => {
    if (!ready) return undefined;
    const from = worldRef.current ? worldRef.current.positions() : positions?._room?.pos || positions;
    worldRef.current = createWorld({ room, cat, comps: living, positions: readPositions(from, living, room, floorOf(room, cat)), phase, energy: energyOf, seed: Date.now() & 0xffff, still, onChange: () => redraw((n) => n + 1) });
    redraw((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);
  useEffect(() => { worldRef.current?.sync(living); redraw((n) => n + 1); }, [living]);
  useEffect(() => { worldRef.current?.setPhase(phase); }, [phase]);

  // Relight what changed: everything when the light, lamps or drawing size do,
  // otherwise only the piece that moved.
  const paintScale = fit ? Math.min(1, Math.ceil(fit * Math.max(factor, framed) * Math.min(3, window.devicePixelRatio || 1) * 4) / 4) : 0;
  useEffect(() => {
    if (!ready || !paintScale) return;
    const L = lightFor(phase, shell), lamps = lampsOf(room, cat, L.lamps), all = JSON.stringify([phase, paintScale, room.walls, lamps]), was = painted.current, now = {};
    const surfacePaint = ['leftWall', 'rightWall', 'floor'].map((k) => layout.paint?.[k] || '');
    const shellSig = JSON.stringify([all, room.floor, surfacePaint]);
    if (was._shell !== shellSig) {
      const sky = itemEls.current._sky, q = paintSky(sky, room, L, paintScale); Object.assign(sky.style, { left: `${q.left}px`, top: `${q.top}px`, width: `${q.width}px`, height: `${q.height}px` });
      paintLit(itemEls.current._shell, art._shell.img, art._shell.glow, shell, { x: -shell.anchor[0], y: -shell.anchor[1] }, roomSurface(room), L, lamps, room.window, paintScale);
      if (surfacePaint.some(Boolean)) {
        const where = roomSurface(room), point = {};
        tintCanvas(itemEls.current._shell, surfacePaint, (x, y) => {
          where(x / paintScale - shell.anchor[0], y / paintScale - shell.anchor[1], point);
          return point.nz ? 2 : point.nx ? 0 : 1;
        });
      }
      for (const s of [-1, 1]) { const el = itemEls.current[`_curtain${s}`]; if (el) { el.width = itemEls.current._shell.width; el.height = itemEls.current._shell.height; el.getContext('2d').drawImage(itemEls.current._shell, 0, 0); } }
    }
    now._shell = shellSig;
    for (const it of room.items) {
      const tint = layout.paint?.[`item:${it.id}`], el = itemEls.current[it.id], sig = JSON.stringify([all, it.asset, it.turn, it.gx, it.gy, tint]); now[it.id] = sig; if (was[it.id] === sig || !el) continue;
      const a = viewOf(cat[it.asset], it.turn), p = toScreen(it.gx, it.gy), im = art[`${it.asset}|${it.turn}`]; if (!im) continue;
      paintLit(el, im.img, im.glow, a, { x: p.x - a.anchor[0], y: p.y - a.anchor[1] }, a.flat ? roomSurface(room) : standingSurface(it.gx, it.gy), L, lamps, room.window, paintScale);
      if (tint) tintCanvas(el, [tint]);
      const rim = itemEls.current[`${it.id}-rim`], sway = itemEls.current[`${it.id}-sway`]; if (rim) { rim.width = el.width; rim.height = el.height; rim.getContext('2d').drawImage(el, 0, 0); } if (sway) splitSway(el, sway, (a.anchor[1] - a.sway * 98) * paintScale);
    }
    painted.current = now;
  }, [ready, art, room, phase, paintScale, lively, cat, shell, layout.paint]);

  // One frame loop: advance the simulation, place companions, resolve depth.
  useEffect(() => {
    if (!ready || !zoom) return undefined;
    const solids = solidsOf(room, cat).map((s) => ({ id: s.id, vol: s })); let raf, last = 0, order = '', t = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame); const w = worldRef.current; if (!w) return;
      const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; t += dt; if (!decorating) { w.tick(dt); w.faceOff(); }
      const bodies = [];
      for (const a of w.agents.values()) {
        const el = els.current[a.id]; if (!el?.root || !el.body) continue;
        const look = appearanceOf(a.comp), bob = wearsNew(a.comp) ? look.bob || 1 : 1, walking = a.mode === 'walk' && !a.held && !decorating, hop = walking ? Math.abs(Math.sin(a.moving * 7.2 * bob)) : 0, p = toScreen(a.gx, a.gy, a.z);
        const asleep = a.activity === 'sleep' || a.activity === 'rest', hover = still || asleep ? 0 : (wearsNew(a.comp) ? FORMS[look.form].hover : 0) * (1 + .35 * Math.sin(t * 1.5 + look.seed % 7));
        const lift = (hop * .13 / Math.sqrt(bob) + (a.arc || 0) + hover + (a.held ? .22 : 0)) * 98;
        const pop = pops.current[a.id] || 0; if (pop) pops.current[a.id] = Math.max(0, pop - dt * 2.2);
        const breathe = still ? 0 : Math.sin(t * (asleep ? 1.3 : 1.9 * bob) + look.seed % 9) * (asleep ? .022 : .012), sq = (walking ? (hop - .5) * .10 : 0) + breathe + Math.sin(pop * 9) * pop * .10 - (asleep ? .13 : a.activity === 'relax' && a.mode === 'perform' ? .05 : 0);
        el.root.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
        if (el.over) el.over.style.transform = el.root.style.transform;
        el.body.style.transform = `translateY(${(-lift).toFixed(1)}px) scale(${(1 - sq * .8).toFixed(3)},${(1 + sq).toFixed(3)})`;
        if (el.shadow) { const k = 1 - Math.min(.45, lift / 130); el.shadow.style.transform = `scale(${k.toFixed(3)})`; el.shadow.style.opacity = (.35 + .65 * k).toFixed(2); }
        const pose = poses.current[a.id] || (poses.current[a.id] = { current: {} }), act = ACTIVITIES[a.activity], busy = a.mode === 'perform' && !a.held;
        const other = w.talking?.includes(a.id) ? w.agents.get(w.talking.find((i) => i !== a.id)) : null, down = a.activity === 'read' || a.activity === 'work';
        pose.current = { expression: pop > .15 ? PET[temperOf(a.comp)].look : other && busy ? (say?.id === a.id ? 'happy' : 'curious') : busy ? act.expression : null, turn: other && busy ? a.face * .62 : a.face * .8, gaze: busy && a.activity === 'watch' ? { x: a.face || -1, y: -1 } : busy && down ? { x: 0, y: 1 } : busy && (a.activity === 'garden' || a.activity === 'create') ? { x: a.face || -1, y: .3 } : other ? { x: a.face, y: 0 } : null };
        bodies.push({ id: `@${a.id}`, vol: volume(a.gx, a.gy, .62, .62, .95, a.held ? 3 : a.z) });
      }
      const next = depthOrder([...solids, ...bodies]), key = next.join();
      if (key !== order) { order = key; next.forEach((id, i) => { const el = id[0] === '@' ? els.current[id.slice(1)]?.root : itemEls.current[id], z = 10 + i * 2; if (el) el.style.zIndex = z; const sway = itemEls.current[`${id}-sway`]; if (sway) sway.style.zIndex = z; const glow = itemEls.current[`${id}-flame`]; if (glow) glow.style.zIndex = z; }); }
      for (const it of room.items) { const rim = itemEls.current[`${it.id}-rim`]; if (!rim) continue; const guest = [...w.agents.values()].find((a) => a.point?.item === it.id && a.z > .02 && !a.held); rim.style.display = guest ? 'block' : 'none'; if (guest) rim.style.zIndex = +(els.current[guest.id]?.root?.style.zIndex || 10) + 1; }
      // camera: follows whoever is selected until the person pans
      const cam = camRef.current, f = !decorating && focus && zoomBy !== null && factor > 1.05 && w.agents.get(focus), s = shell, x0 = -s.anchor[0], y0 = -s.anchor[1];
      if (f) { const p = toScreen(f.gx, f.gy, .4); centre.current = { x: p.x, y: p.y }; }
      const side = (c, lo, len, view) => (len * zoom <= view ? lo + len / 2 : clamp(c, lo + view / 2 / zoom - 40 / zoom, lo + len - view / 2 / zoom + 40 / zoom));
      centre.current = { x: side(centre.current.x, x0, s.width, box.w), y: side(centre.current.y, y0, s.height, box.h) };
      const c = centre.current, live = touches.current.size > 0, e = cam.z === undefined || still || live ? 1 : 1 - Math.exp(-dt * 7); cam.cx = (cam.cx ?? c.x) + (c.x - (cam.cx ?? c.x)) * e; cam.cy = (cam.cy ?? c.y) + (c.y - (cam.cy ?? c.y)) * e; cam.z = (cam.z ?? zoom) + (zoom - (cam.z ?? zoom)) * e; cam.x = box.w / 2 - cam.cx * cam.z; cam.y = box.h / 2 - cam.cy * cam.z;
      if (sceneRef.current) { sceneRef.current.style.transform = `translate3d(${cam.x.toFixed(2)}px,${cam.y.toFixed(2)}px,0) scale(${cam.z.toFixed(4)})`; sceneRef.current.style.setProperty('--inv', (1 / cam.z).toFixed(3)); }
      // keep speech inside the frame
      for (const a of w.agents.values()) { const b = els.current[a.id]?.bubble; if (!b) continue; const x = cam.x + toScreen(a.gx, a.gy).x * cam.z, half = b.offsetWidth / 2 + 8; b.style.setProperty('--shift', `${(Math.max(half - x, 0) - Math.max(x + half - box.w, 0)).toFixed(0)}px`); }
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, [ready, room, cat, zoom, zoomBy, factor, focus, box, say, shell, still, decorating]);

  // Two companions wander over to each other and trade a few lines. Template
  // text, no API cost; it nudges their bond as it always has.
  useEffect(() => {
    if (!ready || decorating) return undefined; let alive = true, busy = false;
    const start = () => {
      const w = worldRef.current; if (!w || busy || document.hidden) return;
      const free = living.filter((c) => { const a = w.agents.get(c.id); return c.status === 'awake' && a && !a.held && a.activity !== 'sleep'; }); if (free.length < 2) return;
      const res = genAmbient(free, bondsRef.current); if (!res?.thread?.length || !w.talk(res.pair[0], res.pair[1])) return;
      busy = true; const lines = res.thread.slice(0, 4); let tries = 0;
      const done = (ok) => { if (!alive) return; busy = false; setSay(null); w.endTalk(); if (ok) onBonds?.((b) => bumpBond(b, res.pair[0], res.pair[1])); };
      const line = (i) => { if (!alive) return; if (!w.talking) { busy = false; setSay(null); return; } if (i >= lines.length) { done(true); return; } if (lines[i]?.from) setSay({ id: lines[i].from.id, text: lines[i].text }); later(() => line(i + 1), Math.max(2300, 900 + lines[i].text.length * 45)); };
      const wait = () => { if (!alive) return; if (!w.talking) { busy = false; return; } if (w.ready()) line(0); else if (++tries > 40) done(false); else later(wait, 300); };
      wait();
    };
    const first = later(start, 5000), iv = setInterval(start, 26000);
    return () => { alive = false; clearTimeout(first); clearInterval(iv); setSay(null); worldRef.current?.endTalk(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, decorating, living.map((c) => c.id + c.status).join()]);

  function pet(c) {
    if (c.status === 'awake') onInteract?.(c.id, 'pet');
    pops.current[c.id] = 1; const st = PET[temperOf(c)], asleep = c.status !== 'awake', key = Date.now();
    if (!asleep) { const text = pick(st.words); setWord({ id: c.id, text, key }); later(() => setWord((r) => (r?.key === key ? null : r)), 1200); }
    const made = Array.from({ length: asleep ? 1 : st.burst }, (_, k) => ({ key: `${key}-${k}`, id: c.id, dx: Math.round((Math.random() - .5) * 64), g: pick(st.glyphs), d: k * 60 }));
    setFx((h) => [...h, ...made]); later(() => setFx((h) => h.filter((x) => !made.includes(x))), 1500);
    redraw((n) => n + 1); pops.current[`${c.id}#`] = (pops.current[`${c.id}#`] || 0) + 1;
  }

  // One finger drags across the floor, two fingers stretch, a tap pets.
  const toScene = (e) => { const r = stageRef.current.getBoundingClientRect(), cam = camRef.current; return { x: (e.clientX - r.left - cam.x) / cam.z, y: (e.clientY - r.top - cam.y) / cam.z }; };
  function localPoke(e, id) {
    const a = worldRef.current?.agents.get(id); if (!a) return null; const p = toScreen(a.gx, a.gy, a.z + (a.held ? .22 : 0)), q = toScene(e), k = BLOB_BOX.view / SIZE;
    return { x: (q.x - (p.x - SIZE / 2)) * k - BLOB_BOX.pad, y: (q.y - (p.y - FOOT - dip(a.comp))) * k - BLOB_BOX.pad, pressure: e.pressure > 0 ? e.pressure : .5 };
  }
  const pokesOf = (id) => [...pointers.current.values()].filter((v) => v.id === id).map((v) => v.poke);
  function down(e, c) {
    if (decorating) return; e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId);
    const a = worldRef.current?.agents.get(c.id), q = toScene(e), g = toScreen(a.gx, a.gy, a.z);
    pointers.current.set(e.pointerId, { id: c.id, sx: e.clientX, sy: e.clientY, moved: false, ox: g.x - q.x, oy: g.y - q.y, poke: localPoke(e, c.id) }); redraw((n) => n + 1);
  }
  function move(e) {
    const v = pointers.current.get(e.pointerId); if (!v) return; v.poke = localPoke(e, v.id);
    if (!v.moved && Math.hypot(e.clientX - v.sx, e.clientY - v.sy) > 6) v.moved = true;
    if (v.moved && pokesOf(v.id).length === 1 && !v.stretch) { const w = worldRef.current; if (!w.agents.get(v.id).held) { if (w.talking?.includes(v.id)) setSay(null); w.hold(v.id); } const q = toScene(e), g = toGrid(q.x + v.ox, q.y + v.oy); w.move(v.id, g.gx, g.gy); }
    if (pokesOf(v.id).length > 1) for (const o of pointers.current.values()) if (o.id === v.id) o.stretch = true;
    redraw((n) => n + 1);
  }
  function up(e, c) {
    const v = pointers.current.get(e.pointerId); if (!v) return; pointers.current.delete(e.pointerId); redraw((n) => n + 1);
    if (pokesOf(v.id).length) return; const w = worldRef.current;
    if (w?.agents.get(v.id)?.held) { w.drop(v.id); save(); } else if (!v.moved && e.type !== 'pointercancel') { if (focus !== c.id) setFocus(c.id); pet(c); }
  }
  // Keyboard: arrows walk, Enter or Space pets, P opens the profile.
  function keys(e, c) {
    const d = { ArrowUp: [-.35, -.35], ArrowDown: [.35, .35], ArrowLeft: [-.35, .35], ArrowRight: [.35, -.35] }[e.key], w = worldRef.current;
    if (d && w) { e.preventDefault(); const a = w.agents.get(c.id), g = { x: a.gx + d[0], y: a.gy + d[1] }; w.hold(c.id); w.move(c.id, g.x, g.y); w.drop(c.id); save(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pet(c); setFocus(c.id); } else if (e.key.toLowerCase() === 'p') onOpenProfile?.(c.id);
  }
  // The stage itself: drag to pan, pinch or scroll to zoom, arrows and + - 0 on a
  // keyboard. While decorating, a finger on a piece picks that piece up instead.
  const local = (e) => { const r = stageRef.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function zoomAt(v, p) { const z1 = clamp(v, 1, MAX_ZOOM) * fit, z0 = zoomRef.current * fit, c = centre.current; if (p) centre.current = { x: c.x + (p.x - box.w / 2) * (1 / z0 - 1 / z1), y: c.y + (p.y - box.h / 2) * (1 / z0 - 1 / z1) }; zoomRef.current = z1 / fit; setZoomBy(z1 / fit); }
  function pieceAt(e) {
    const q = toScene(e), front = [...room.items].sort((a, b) => (cat[b.asset].flat ? 0 : 1) - (cat[a.asset].flat ? 0 : 1) || (+itemEls.current[b.id]?.style.zIndex || 0) - (+itemEls.current[a.id]?.style.zIndex || 0));
    for (const it of front) { const el = itemEls.current[it.id]; if (!el?.width) continue; const a = viewOf(cat[it.asset], it.turn), p = toScreen(it.gx, it.gy), x = Math.floor((q.x - p.x + a.anchor[0]) * paintScale), y = Math.floor((q.y - p.y + a.anchor[1]) * paintScale); if (x < 0 || y < 0 || x >= el.width || y >= el.height) continue; const px = el.getContext('2d', { willReadFrequently: true }).getImageData(x, y, 1, 1).data; if (px[3] > 215) return it; }
    return null;
  }
  function stageDown(e) {
    if (e.button > 0) return; e.currentTarget.setPointerCapture?.(e.pointerId); touches.current.set(e.pointerId, { ...local(e), moved: false });
    if (decorating && touches.current.size === 1) { const it = pieceAt(e); setDecor((d) => ({ ...d, sel: it?.id || null, message: null })); if (it) { const q = toScene(e), p = toScreen(it.gx, it.gy); dragItem.current = { id: it.id, ox: p.x - q.x, oy: p.y - q.y, from: it, to: it, moved: false }; } } else if (dragItem.current) { placeEl(dragItem.current.from); dragItem.current = null; }
  }
  function stageMove(e) {
    const v = touches.current.get(e.pointerId); if (!v) return; const n = local(e), dx = n.x - v.x, dy = n.y - v.y, g = dragItem.current;
    if (g) { const q = toScene(e); if (!g.moved && Math.hypot(dx, dy) < 5) return; g.moved = true; const a = cat[g.from.asset], to = toGrid(q.x + g.ox, q.y + g.oy); g.to = snap({ ...g.from, ...to }, a); g.why = blocked(room, cat, g.to); placeEl(g.to); redraw((k) => k + 1); return; }
    const pts = [...touches.current.values()];
    if (pts.length === 2) { const o = pts.find((p) => p !== v), d0 = Math.hypot(v.x - o.x, v.y - o.y), d1 = Math.hypot(n.x - o.x, n.y - o.y), m = { x: (n.x + o.x) / 2, y: (n.y + o.y) / 2 }; if (d0 > 8) zoomAt(zoomRef.current * d1 / d0, m); centre.current = { x: centre.current.x - dx / 2 / (zoomRef.current * fit), y: centre.current.y - dy / 2 / (zoomRef.current * fit) }; } else { centre.current = { x: centre.current.x - dx / (zoomRef.current * fit), y: centre.current.y - dy / (zoomRef.current * fit) }; if (!v.moved && Math.hypot(dx, dy) > 3) { v.moved = true; if (focus) setFocus(null); } }
    Object.assign(v, n);
  }
  function stageUp(e) {
    touches.current.delete(e.pointerId); const g = dragItem.current; if (!g) return; dragItem.current = null; if (!g.moved) return;
    if (g.why) { placeEl(g.from); setDecor((d) => ({ ...d, message: `${g.why} It’s back where it was.` })); } else change((l) => ({ ...l, items: l.items.map((i) => (i.id === g.id ? g.to : i)) }));
  }
  function stageKeys(e) {
    if (e.target !== e.currentTarget) return; const d = { ArrowUp: [0, -60], ArrowDown: [0, 60], ArrowLeft: [-60, 0], ArrowRight: [60, 0] }[e.key];
    if (d) { e.preventDefault(); setFocus(null); centre.current = { x: centre.current.x + d[0], y: centre.current.y + d[1] }; } else if (e.key === '+' || e.key === '=') zoomTo(factor * 1.25); else if (e.key === '-') zoomTo(factor / 1.25); else if (e.key === '0') zoomTo(1);
  }
  useEffect(() => { const el = stageRef.current; if (!el) return undefined; const wheel = (e) => { e.preventDefault(); zoomAtRef.current(zoomRef.current * Math.exp(-e.deltaY * .0016), local(e)); }; el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel); }, []);
  const zoomAtRef = useRef(); zoomAtRef.current = zoomAt;
  useEffect(() => { if (!immersive) return undefined; const esc = (e) => { if (e.key === 'Escape') setImmersive(false); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [immersive]);

  // ---- decorating ----
  const placeEl = (it) => { const a = viewOf(cat[it.asset], it.turn), p = toScreen(it.gx, it.gy); for (const k of ['', '-rim', '-sway']) { const el = itemEls.current[it.id + k]; if (el) Object.assign(el.style, { left: `${p.x - a.anchor[0]}px`, top: `${p.y - a.anchor[1]}px` }); } };
  function change(fn, message = null, sel) { const next = fn(layout); setDecor((d) => ({ ...d, past: [...d.past.slice(-49), layout], future: [], message, sel: sel === undefined ? d.sel : sel })); setLayout(next); }
  function openDecor() { setImmersive(false); setFocus(null); setSay(null); worldRef.current?.endTalk(); setZoomBy(null); setDecor({ past: [], future: [], before: layout, sel: null, message: null }); }
  function closeDecor(ok) { const l = ok ? layout : decor.before; if (!ok) setLayout(l); setDecor(null); setZoomBy(null); if (ok) keep({ layout: packSuite(suite, l) }); }
  const step = (back) => { const from = back ? decor.past : decor.future; if (!from.length) return; const l = back ? from[from.length - 1] : from[0]; setDecor((d) => ({ ...d, past: back ? d.past.slice(0, -1) : [...d.past, layout], future: back ? [layout, ...d.future] : d.future.slice(1), message: null, sel: l.items.some((i) => i.id === d.sel) ? d.sel : null })); setLayout(l); };
  function addPiece(asset) { const id = `p${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, spot = findSpot(makeRoom(layout, cat), cat, { id, asset, turn: 0 }); if (!spot) { setDecor((d) => ({ ...d, message: `There’s no room for the ${cat[asset].name.toLowerCase()}. Move or remove something first.` })); return; } change((l) => ({ ...l, items: [...l.items, spot] }), null, id); }
  const selItem = decorating && layout.items.find((i) => i.id === decor.sel), selAsset = selItem && cat?.[selItem.asset];
  function tryPlace(it) { const why = blocked(room, cat, it); if (why) setDecor((d) => ({ ...d, message: why })); else change((l) => ({ ...l, items: l.items.map((i) => (i.id === it.id ? it : i)) })); }
  function turnPiece() { const t = snap({ ...selItem, turn: selItem.turn ? 0 : 90 }, selAsset), spot = blocked(room, cat, t) ? findSpot({ ...room, items: room.items.filter((i) => i.id !== t.id) }, cat, t) : t; if (!spot) setDecor((d) => ({ ...d, message: `There isn’t space to turn the ${selAsset.name.toLowerCase()}.` })); else change((l) => ({ ...l, items: l.items.map((i) => (i.id === t.id ? spot : i)) }), spot === t ? null : 'Turned, and moved to where it fits.'); }
  const removePiece = () => change((l) => ({ ...l, items: l.items.filter((i) => i.id !== decor.sel) }), `Removed the ${selAsset.name.toLowerCase()}.`, null);
  function pieceKeys(e, it) { const d = { ArrowUp: [-1, -1], ArrowDown: [1, 1], ArrowLeft: [-1, 1], ArrowRight: [1, -1] }[e.key]; if (d) { e.preventDefault(); const a = cat[it.asset], wall = a.against === 'wall'; tryPlace(snap({ ...it, gx: it.gx + (wall && it.turn === 90 ? 0 : d[0]) * SNAP, gy: it.gy + (wall && it.turn !== 90 ? 0 : d[1]) * SNAP }, a)); } else if (e.key.toLowerCase() === 'r' && cat[it.asset].turned) { e.preventDefault(); turnPiece(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removePiece(); } }
  const notes = useMemo(() => (decorating && ready ? checkLayout(room, cat) : []), [decorating, ready, room, cat]);
  const ghost = dragItem.current?.moved ? dragItem.current.to : selItem, bad = dragItem.current?.moved ? !!dragItem.current.why : false;
  const outline = (it) => { const a = cat[it.asset], [w, d] = sizeOf(it, a); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => { const p = toScreen(it.gx + x / 2, it.gy + y / 2); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' '); };

  function goImmersive() { setViewOpen(false); setImmersive(true); setZoomBy(null); }
  const w = worldRef.current, L = lightFor(phase, shell), dimBody = { morning: 1, afternoon: 1.02, evening: .96, night: .90 }[phase], picked = living.find((x) => x.id === focus), night = L.lamps > 0;
  return (
    <Shell fill>
      <style>{`.sp-stage{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;outline:none}.sp-stage:focus-visible{box-shadow:inset 0 0 0 2px #fff}
.sp-scene{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}.sp-scene canvas{position:absolute;pointer-events:none;display:block}
.sp-comp{position:absolute;left:0;top:0;width:0;height:0}.sp-body{position:absolute;transform-origin:50% ${(FOOT / SIZE * 100).toFixed(1)}%;touch-action:none;cursor:grab;outline:none}.sp-only-phone{display:none}@media(max-width:560px){.sp-only-phone{display:inline-flex}}
.sp-tag{position:absolute;left:0;top:26px;transform:translateX(-50%) scale(var(--inv));transform-origin:50% 0;font-size:11px;font-weight:600;color:#fff;background:rgba(16,12,34,.62);border-radius:20px;padding:2px 9px;white-space:nowrap;pointer-events:none}
.sp-say{position:absolute;left:0;bottom:${Math.round(FOOT * .86)}px;transform:translateX(calc(-50% + var(--shift,0px) * var(--inv))) scale(var(--inv));transform-origin:50% 100%;width:max-content;max-width:min(200px,52vw);background:#fbf6ff;color:#2b2246;font-size:12.5px;line-height:1.35;padding:7px 11px;border-radius:16px;box-shadow:0 8px 26px rgba(8,4,26,.45);pointer-events:none;text-align:center;z-index:3}
.sp-fx{position:absolute;pointer-events:none;font-size:calc(17px * var(--inv));animation:heartRise 1.3s ease-out both}
.sp-z{position:absolute;pointer-events:none;color:#e9e0ff;font:600 30px 'Cormorant Garamond',serif;animation:spz 3.6s ease-in-out infinite;opacity:0}@keyframes spz{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:.9}100%{opacity:0;transform:translate(26px,-64px) scale(1.15)}}
.sp-prop{position:absolute;pointer-events:none}@keyframes sppour{0%,55%,100%{transform:rotate(0)}70%,88%{transform:rotate(-24deg)}}
.sp-body:focus-visible{outline:3px solid #fff;outline-offset:-54px;border-radius:50%}
.sp-roster{display:flex;gap:8px;overflow-x:auto;padding:10px 12px 12px;scrollbar-width:none}.sp-card{flex:1 0 148px;min-width:0;display:flex;align-items:center;gap:9px;background:${C.card};border:1px solid ${C.border};border-radius:16px;padding:9px 10px;text-align:left;color:${C.text};font-family:'DM Sans',sans-serif}
.sp-card button{background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-align:left}
.sp-chip{background:${C.surface};border:1px solid ${C.border};color:${C.text};border-radius:50px;font:500 13px 'DM Sans',sans-serif;cursor:pointer;min-height:40px;padding:0 14px;flex:none;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}.sp-chip[data-on]{background:#efe6ff;border-color:#efe6ff;color:#21183d;font-weight:600}.sp-chip[data-main]{background:${C.glow1};border-color:${C.glow1};color:#fff;font-weight:600}.sp-chip:disabled{opacity:.4;cursor:default}
.sp-tools{position:absolute;right:10px;bottom:10px;z-index:6;display:flex;flex-direction:column;gap:8px}.sp-tools button{width:44px;height:44px;border-radius:50%;border:1px solid ${C.borderLit};background:rgba(17,12,34,.78);color:#fff;font:500 21px/1 'DM Sans',sans-serif;cursor:pointer}.sp-tools button:disabled{opacity:.38}.sp-tools{align-items:flex-end;pointer-events:none}.sp-tools button{pointer-events:auto}.sp-tools .sp-fit:disabled{opacity:0;pointer-events:none}.sp-tools .sp-fit{width:auto;padding:0 14px;border-radius:50px;font-size:13px;display:inline-flex;align-items:center;gap:7px}.sp-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:6px;padding:8px 10px 0;max-width:720px;width:100%;margin:0 auto}.sp-acts button{min-height:52px;border-radius:14px;border:1px solid ${C.border};background:${C.surface};color:${C.text};font:500 12px/1.15 'DM Sans',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;padding:4px}.sp-acts button[data-on]{background:#efe6ff;border-color:#efe6ff;color:#21183d;font-weight:600}.sp-acts svg{width:18px;height:18px}@media(max-width:560px){.sp-acts{grid-template-columns:repeat(4,minmax(0,1fr))}}
.sp-row{display:flex;flex-wrap:wrap;gap:7px}.sp-scroll{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px}
.sp-veil{position:fixed;inset:0;z-index:40;background:rgba(6,4,16,.55);display:flex;align-items:flex-end;justify-content:center}.sp-sheet{width:min(460px,100%);background:${C.card};border:1px solid ${C.border};border-radius:24px 24px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));outline:none;animation:fadeUp .25s both}@media(min-width:700px){.sp-veil{align-items:center}.sp-sheet{border-radius:24px}}
.sp-decor{background:${C.card};border-top:1px solid ${C.border};padding:12px 14px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:9px;max-height:52%;min-height:0}.sp-tray{display:flex;flex-direction:column;gap:9px;overflow-y:auto;min-height:0;margin:0 -14px;padding:0 14px}.sp-bar{display:flex;flex-direction:column;gap:9px;flex:none}.sp-note{background:#3a2a16;color:#ffe2b0;border-radius:12px;padding:9px 12px;font-size:13px;line-height:1.4}
.sp-piece,.sp-room{flex:none;background:#d9cfe6;color:#2a2045;border:0;border-radius:16px;padding:8px;cursor:pointer;font:600 12px/1.25 'DM Sans',sans-serif;text-align:center}.sp-piece{width:104px}.sp-piece img{width:88px;height:66px;object-fit:contain;display:block;margin:0 auto 5px}.sp-piece:disabled{opacity:.45}.sp-room{width:168px;background:#1b1531;color:#f4eefc}.sp-room img{width:100%;display:block;margin-bottom:6px}.sp-room span{display:block;font-weight:400;color:${C.textSoft};font-size:11.5px;margin-top:2px}.sp-room b{font-size:13px}
.sp-pick{position:absolute;background:none;border:0;padding:0;pointer-events:none}.sp-pick:focus-visible{outline:3px solid #fff;outline-offset:2px;border-radius:12px}
@keyframes sptwinkle{0%,100%{opacity:.15;transform:scale(.7)}50%{opacity:1;transform:scale(1)}}@keyframes spsway{0%,100%{transform:skewX(-.55deg)}50%{transform:skewX(.75deg)}}@keyframes spdrape{0%,100%{transform:skewX(0)}50%{transform:skewX(.8deg)}}@keyframes spflame{0%,100%{opacity:.55;transform:scale(1)}23%{opacity:.85;transform:scale(1.07)}41%{opacity:.6;transform:scale(.96)}67%{opacity:.95;transform:scale(1.05)}84%{opacity:.68}}@keyframes spbrush{0%,100%{rotate:-6deg;translate:0 0}50%{rotate:8deg;translate:4px -8px}}
@media(max-width:560px){.sp-roster{gap:6px;padding:8px 10px 10px}.sp-card{flex:1 1 0;padding:6px 9px;border-radius:14px;gap:6px}.sp-card .sp-prof{display:none}.sp-act{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
@media(max-height:460px){.sp-roster{display:none}}
@media(min-width:900px){.sp-roster{justify-content:center}.sp-card{flex:0 1 280px}.sp-decor{max-height:46%}}`}</style>
      {!immersive && (
        <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8, position: 'relative', zIndex: 5 }}>
          {onBack && !decorating && <button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer', minWidth: 40, minHeight: 40 }}>←</button>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 600, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{decorating ? 'Decorating' : 'The Space'}</h1>
            {!decorating && <div style={{ fontSize: 12, color: C.textSoft, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{L.label}, {theme.label}</div>}
          </div>
          <button className="sp-chip" onClick={() => setViewOpen(true)} aria-haspopup="dialog">View</button>
          {!decorating && <button className="sp-chip" onClick={openDecor} disabled={!ready}>Decorate</button>}
        </div>)}

      {!immersive && !decorating && <div style={ROOM_CONTROLS}>
        <label>Room <select aria-label="Room" value={suite.id} disabled={!ready} onChange={(e) => chooseRoom(e.target.value)}>
          {[suite, ...suite.others].map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        <form key={suite.id + suite.name} onSubmit={(e) => { e.preventDefault(); renameRoom(new FormData(e.currentTarget).get('name')); }} style={ROOM_ROW}>
          <input name="name" aria-label="Room name" defaultValue={suite.name} required maxLength={48} size={16} />
          <button className="sp-chip" disabled={!ready}>Rename</button>
        </form>
        <button className="sp-chip" disabled={!ready || suite.others.length >= MAX_ROOMS - 1} onClick={addRoom}>Add Sunroom</button>
        {suite.id !== 'retreat' && <div style={ROOM_ROW} aria-label="Room shortcuts">
          {onToday && <button className="sp-chip" onClick={onToday}>Today’s tasks</button>}
          {onCheckIn && <button className="sp-chip" onClick={onCheckIn}>Check in</button>}
          {onChat && <button className="sp-chip" onClick={onChat}>Open Chat</button>}
        </div>}
      </div>}

      <div className="sp-stage" ref={stageRef} tabIndex={0} role="group" aria-label="The room. Arrow keys look around, plus and minus zoom, zero shows the whole room." onKeyDown={stageKeys} onPointerDown={stageDown} onPointerMove={stageMove} onPointerUp={stageUp} onPointerCancel={stageUp}>
        {/* Season drifts past outside the room, behind the diorama. */}
        <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: BACKDROP[phase], ...(immersive ? {} : { maskImage: FADE, WebkitMaskImage: FADE }) }}>
          <Backdrop />
          {lively && particles.map((p, i) => <span key={i} style={{ position: 'absolute', top: 0, left: `${p.left}%`, fontSize: p.size * .8, color: theme.accent, '--sop': p.op, '--sdrift': `${p.drift}px`, animation: `seasonalDrift ${p.dur}s linear ${p.delay}s infinite`, opacity: 0 }}>{p.glyph}{'\uFE0E'}</span>)}
        </div>
        {!ready && !failed && <div role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: C.textSoft, fontSize: 13 }}>Turning on the lamps…</div>}
        {failed && !ready && <div role="alert" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: C.textSoft, fontSize: 13, padding: 30, textAlign: 'center' }}>The room couldn’t load. Check your connection, then open The Space again.</div>}
        {ready && (
          <div className="sp-scene" ref={sceneRef}>
              <canvas ref={(el) => { itemEls.current._sky = el; }} style={{ zIndex: 0 }} />
              {lively && L.stars > .4 && <Stars win={room.window} />}
              <canvas ref={(el) => { itemEls.current._shell = el; }} style={{ zIndex: 1, left: -shell.anchor[0], top: -shell.anchor[1], width: shell.width, height: shell.height }} />
              {lively && shell.curtains && [-1, 1].map((s) => <canvas key={s} ref={(el) => { itemEls.current[`_curtain${s}`] = el; if (el && !el.dataset.k) { el.dataset.k = 1; painted.current = {}; } }} style={{ zIndex: 1, left: -shell.anchor[0], top: -shell.anchor[1], width: shell.width, height: shell.height, ...drape(shell, room.window, s), animation: `spdrape ${s < 0 ? 7.5 : 8.6}s ease-in-out infinite` }} />)}
              {room.items.map((it, i) => { const a = viewOf(cat[it.asset], it.turn), p = toScreen(it.gx, it.gy), at = { left: p.x - a.anchor[0], top: p.y - a.anchor[1], width: a.width, height: a.height }, cutY = a.sway && a.anchor[1] - a.sway * 98; return (
                <React.Fragment key={it.id}>
                  <canvas ref={(el) => { itemEls.current[it.id] = el; if (!el) delete painted.current[it.id]; }} style={{ ...at, zIndex: a.flat ? 2 + Math.min(i, 6) : 10 }} />
                  {lively && a.sway && <canvas ref={(el) => { itemEls.current[`${it.id}-sway`] = el; if (el && !el.dataset.k) { el.dataset.k = 1; delete painted.current[it.id]; } }} style={{ ...at, zIndex: 10, transformOrigin: `${a.anchor[0]}px ${cutY}px`, animation: `spsway ${5.2 + i % 5 * .7}s ease-in-out ${-i}s infinite` }} />}
                  {a.rim && <canvas ref={(el) => { itemEls.current[`${it.id}-rim`] = el; }} style={{ ...at, clipPath: rimClip(a), display: 'none' }} />}
                  {lively && night && a.flicker && (() => { const [dx, dy] = turnXY(it, a.flicker), q = toScreen(it.gx + dx, it.gy + dy, a.flicker[2]), r = a.id === 'fireplace' ? 74 : 26; return <span aria-hidden ref={(el) => { itemEls.current[`${it.id}-flame`] = el; }} style={{ position: 'absolute', left: q.x - r, top: q.y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,190,96,.62), rgba(255,140,50,.20) 52%, transparent)', mixBlendMode: 'screen', pointerEvents: 'none', animation: `spflame ${r > 40 ? 2.7 : 3.4}s ease-in-out infinite` }} />; })()}
                </React.Fragment>); })}
              {decorating && ghost && cat[ghost.asset] && (
                <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', zIndex: 190, pointerEvents: 'none' }} width="1" height="1" aria-hidden>
                  {dragItem.current?.moved && Array.from({ length: 8 }, (_, k) => [[k, 0, k, 7], [0, k, 7, k]]).flat().map((g, k) => { const a = toScreen(g[0], g[1]), b = toScreen(g[2], g[3]); return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fff" strokeOpacity=".28" strokeWidth="1.5" />; })}
                  <polygon points={outline(ghost)} fill={bad ? '#ff5f6d' : '#7dffc0'} fillOpacity=".26" stroke={bad ? '#ff8a94' : '#b9ffe0'} strokeWidth="4" strokeDasharray={bad ? '12 8' : 'none'} strokeLinejoin="round" />
                </svg>)}
              {decorating && room.items.map((it) => { const a = viewOf(cat[it.asset], it.turn), p = toScreen(it.gx, it.gy); return <button key={`k${it.id}`} className="sp-pick" style={{ left: p.x - a.anchor[0] + 30, top: p.y - a.anchor[1] + 10, width: Math.max(44, a.width - 90), height: Math.max(44, a.height - 50), zIndex: 191 }} aria-label={`${a.name}. Arrow keys move it${a.turned ? ', R turns it' : ''}, Delete removes it.`} onFocus={() => setDecor((d) => d && { ...d, sel: it.id, message: null })} onKeyDown={(e) => pieceKeys(e, it)} />; })}
              {living.map((c) => {
                const a = w?.agents.get(c.id); if (!a) return null; const col = c.color?.primary || C.glow1, touching = pokesOf(c.id), busy = a.mode === 'perform' && !a.held, sleeping = busy && (a.activity === 'sleep' || a.activity === 'rest'), prop = busy && a.prop ? cat[`${MASTER}:${a.prop}`] : null;
                const pose = poses.current[c.id] || (poses.current[c.id] = { current: {} });
                return (
                  <div key={c.id} className="sp-comp" ref={part(c.id, 'root')} style={decorating ? { opacity: .3, pointerEvents: 'none', visibility: dragItem.current?.moved ? 'hidden' : 'visible' } : { opacity: 1 }}>
                    <div ref={part(c.id, 'shadow')} aria-hidden style={{ position: 'absolute', left: -100, top: -50, width: 200, height: 100, background: `radial-gradient(closest-side, rgba(22,10,40,.62) 0%, rgba(22,10,40,.44) 46%, ${col}38 70%, transparent)`, pointerEvents: 'none' }} />
                    <div className="sp-body" role="button" tabIndex={decorating ? -1 : 0} aria-label={`${c.name}, ${w.label(c.id)}. Press Enter to pet, arrow keys to move, P for profile.`}
                      ref={part(c.id, 'body')}
                      onPointerDown={(e) => down(e, c)} onPointerMove={move} onPointerUp={(e) => up(e, c)} onPointerCancel={(e) => up(e, c)} onKeyDown={(e) => keys(e, c)}
                      style={{ left: -SIZE / 2, top: -FOOT + 6, width: SIZE, height: SIZE, filter: `brightness(${dimBody})` }}>
                      <SquishyBlob comp={c} size={SIZE} glow={false} vitality={c.status === 'awake' ? vitality(c) : .3} softness={typeof c.blob === 'number' ? c.blob : null} bump={pops.current[`${c.id}#`] || 0} grabbed={a.held} pokes={touching} mood={companionMood(c, [])} poseRef={pose} />
                      {prop && <img src={urlOf(prop, prop.files.base)} alt="" className="sp-prop" style={a.prop === 'prop-brush' ? { left: SIZE * .5 + (a.face || 1) * 34 - 20, top: FOOT - 104, width: prop.width, transform: a.face < 0 ? 'scaleX(-1)' : 'none', animation: still ? 'none' : 'spbrush 2.6s ease-in-out infinite' } : a.prop === 'prop-can' ? { left: SIZE * .5 - 118, top: FOOT - 104, width: prop.width, transformOrigin: '70% 60%', animation: still ? 'none' : 'sppour 5s ease-in-out infinite' } : { left: SIZE / 2 - prop.anchor[0] + (a.face || 0) * 14, top: FOOT - prop.anchor[1] - 12, width: prop.width }} />}
                    </div>
                    {sleeping && !still && [0, 1, 2].map((i) => <span key={i} className="sp-z" style={{ left: 34, top: -118, animationDelay: `${i * 1.2}s` }}>z</span>)}
                  </div>
                );
              })}
              {/* Names, speech and reactions stay readable above the furniture. */}
              {living.map((c) => { const col = c.color?.primary || C.glow1; return w?.agents.get(c.id) ? (
                  <div key={c.id} className="sp-comp" style={{ zIndex: say?.id === c.id ? 201 : 200, pointerEvents: 'none' }} ref={part(c.id, 'over')}>
                    {!decorating && !(say && say.id === c.id) && (names === 'always' || (names === 'selected' && focus === c.id)) && <span className="sp-tag" style={{ boxShadow: focus === c.id ? `0 0 0 1.5px ${col}` : 'none' }}>{c.name}</span>}
                    {say && say.id === c.id && <div className="sp-say" role="status" ref={part(c.id, 'bubble')}>{say.text}</div>}
                    {word && word.id === c.id && <div key={word.key} style={{ position: 'absolute', left: 0, bottom: FOOT * .74, transform: 'translateX(-50%)' }}><div style={{ fontSize: 'calc(14px * var(--inv))', fontWeight: 700, color: '#fff', textShadow: '0 1px 8px #120a2c', whiteSpace: 'nowrap', animation: 'heartRise 1.3s ease-out both' }}>{word.text}</div></div>}
                    {fx.filter((h) => h.id === c.id).map((h) => <span key={h.key} className="sp-fx" style={{ left: h.dx, top: -120, color: col, animationDelay: `${h.d}ms`, textShadow: '0 0 6px #fff' }}>{h.g}</span>)}
                  </div>) : null; })}
          </div>
        )}
        {living.length === 0 && ready && !decorating && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 20, textAlign: 'center', color: C.textSoft, fontSize: 13, pointerEvents: 'none' }}>No companions live here yet.</div>}
        {ready && (
          <div className="sp-tools" onPointerDown={(e) => e.stopPropagation()}>
            <button className="sp-fit" aria-label="Fit room" aria-pressed={factor <= 1.01} disabled={factor <= 1.01} onClick={() => { setFocus(null); zoomTo(1); }}><svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2 6.5V2h4.5M11.500 2H16v4.500M16 11.500V16h-4.500M6.500 16H2v-4.500" /></svg>Fit room</button>
            <button aria-label="Zoom in" disabled={factor >= MAX_ZOOM - .01} onClick={() => zoomTo(factor * 1.3)}>+</button>
            <button aria-label="Zoom out" disabled={factor <= 1.01} onClick={() => zoomTo(factor / 1.3)}>−</button>
            {immersive && <button aria-label="Leave the immersive view" onClick={() => setImmersive(false)}>✕</button>}
          </div>)}
      </div>

      {viewOpen && <ViewSheet light={lightPref} names={names} motion={motionPref} reduced={still} onLight={(v) => { setLightPref(v); keep({ light: v }); }} onNames={(v) => { setNames(v); keep({ names: v }); }} onMotion={(v) => { setMotionPref(v); keep({ motion: v }); }} onImmersive={goImmersive} onClose={() => setViewOpen(false)} />}
      {decorating && <PaintPanel paint={layout.paint} selected={selAsset && { id: selItem.id, name: selAsset.name }}
        onPaint={(keys, color) => change((current) => {
          const paint = { ...current.paint };
          for (const key of keys) {
            if (color) paint[key] = color;
            else delete paint[key];
          }
          return { ...current, paint };
        })} />}
      {decorating && <DecorPanel layout={layout} count={layout.items.length} selected={selAsset} canUndo={decor.past.length > 0} canRedo={decor.future.length > 0} notes={notes} message={decor.message} onCatalog={(c) => setCat((o) => ({ ...o, ...c }))}
        onAdd={addPiece} onTurn={turnPiece} onRemove={removePiece} onUndo={() => step(true)} onRedo={() => step(false)} onWalls={(t) => change((l) => ({ ...l, walls: t }))} onFloor={(t) => change((l) => ({ ...l, floor: t }))} onRoom={(t) => change(() => starterLayout(t), null, null)} onSave={() => closeDecor(true)} onCancel={() => closeDecor(false)} />}
      {/* Invitations: a gentle suggestion for whoever is selected. */}
      {!immersive && !decorating && picked && w && (picked.status !== 'awake'
        ? <div style={{ padding: '8px 14px 0', textAlign: 'center', fontSize: 13, color: C.textSoft }}>{picked.name} is asleep. You can wake them from the chat menu.</div>
        : <div className="sp-acts" role="group" aria-label={`Things ${picked.name} can do`}>
          {INVITES.filter(([k]) => w.points.some((p) => p.activity === k)).map(([k, t, d]) => { const who = w.agents.get(picked.id), now = who?.activity === k || (!!who && who.mode !== 'perform' && who.next === k); return <button key={k} data-on={now || undefined} aria-pressed={now} onClick={() => w.ask(picked.id, k)} aria-label={`Invite ${picked.name}: ${t}`}><Icon d={d} />{t}</button>; })}
          {onOpenProfile && <button className="sp-only-phone" aria-label={`Open ${picked.name}'s profile`} onClick={() => { save(); onOpenProfile(picked.id); }}><Icon d="M9 9.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400M2.800 15.800c.8-2.700 3.200-4.200 6.200-4.200s5.400 1.500 6.200 4.200" />Profile</button>}
        </div>)}
      {!immersive && !decorating && living.length > 0 && (
        <div className="sp-roster" aria-label="Who is here">
          {living.map((c) => { const a = w?.agents.get(c.id), idle = a && a.mode === 'perform' && a.activity === 'wander' && !a.held; return (
            <div key={c.id} className="sp-card" style={{ borderColor: focus === c.id ? c.color?.primary : C.border }}>
              <span aria-hidden style={{ width: 10, height: 10, borderRadius: '50%', background: c.color?.primary, flexShrink: 0 }} />
              <button onClick={() => setFocus(focus === c.id ? null : c.id)} aria-pressed={focus === c.id} style={{ flex: 1, minWidth: 0, minHeight: 40 }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>{c.name}</span>
                <span className="sp-act" style={{ display: 'block', fontSize: 12, color: C.textSoft, lineHeight: 1.3 }}>{!a ? '' : idle ? currentActivity(c) : w.label(c.id)}</span>
              </button>
              {onOpenProfile && <button className="sp-prof" onClick={() => { save(); onOpenProfile(c.id); }} aria-label={`Open ${c.name}'s profile`} style={{ color: C.textSoft, fontSize: 12, minHeight: 40 }}>Profile</button>}
            </div>); })}
        </div>
      )}
      {!immersive && !decorating && Array.isArray(lore) && lore.length > 0 && box.h > 420 && <div style={{ padding: '0 16px 10px', fontSize: 12.5, color: C.textSoft, fontStyle: 'italic', lineHeight: 1.4, textAlign: 'center' }}>Remember when {lore[0].text}</div>}
    </Shell>
  );
}

// The sky the diorama floats in: quiet, dark enough for the interface, and
// coloured by the time of day.
const Icon = ({ d }) => <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const INVITES = [
  ['read', 'Read', 'M9 4.500C7.500 3.300 5 3 2.500 3.300v10.400c2.500-.3 5 0 6.500 1.200 1.500-1.200 4-1.500 6.500-1.200V3.300C13 3 10.500 3.300 9 4.500zM9 4.500v10.400'],
  ['garden', 'Garden', 'M9 16V8.500M9 10C9 6.500 6.500 4.500 2.800 4.500 2.800 8 5.300 10 9 10zM9 8.500c0-3.200 2.300-5.500 6.200-5.500 0 3.700-2.500 5.500-6.200 5.500'],
  ['watch', 'Sky', 'M14.800 10.800A6.300 6.300 0 1 1 7.200 3.200a5 5 0 0 0 7.600 7.600zM13 2.500v3M11.500 4h3'],
  ['relax', 'Get cozy', 'M3.500 8V5.800C3.500 4.300 4.500 3.500 6 3.500h6c1.500 0 2.500.8 2.500 2.300V8M2 9.500a1.500 1.500 0 0 1 3 0V11h8V9.500a1.500 1.500 0 0 1 3 0v4H2zM4 13.500v1.500M14 13.500v1.500'],
  ['work', 'Work', 'M3.500 4h11v7.500h-11zM1.800 14.500h14.400'], ['create', 'Paint', 'M15 3 8 10M6.500 9.500c-2 0-2.700 1.500-2.700 3 0 1-.8 1.700-1.600 2 2.800 1 6.300.2 6.300-3 0-1-.9-2-2-2'],
  ['sleep', 'Nap', 'M3 5h5l-5 6h5M10.500 9H15l-4.500 5.500H15'],
];
const BACKDROP = {
  morning: 'linear-gradient(180deg, #2b2450 0%, #5a4676 46%, #7d5a7c 72%, #3a2a50 100%)', afternoon: 'linear-gradient(180deg, #262650 0%, #454a86 48%, #5d5a96 74%, #2c2a55 100%)',
  evening: 'linear-gradient(180deg, #15102f 0%, #3b2558 46%, #5d3560 72%, #201539 100%)', night: 'linear-gradient(180deg, #080718 0%, #17133a 46%, #2a1f55 74%, #0f0c24 100%)',
};
const FADE = 'linear-gradient(180deg, transparent, #000 13%, #000 88%, transparent)';
const DOTS = (() => { let q = 41; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; return Array.from({ length: 70 }, () => [r() * 100, r() * 100, .5 + r() * r() * 1.4, .25 + r() * .6]); })();
const Backdrop = React.memo(() => <svg aria-hidden width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>{DOTS.map(([x, y, s, o], i) => <circle key={i} cx={`${x}%`} cy={`${y}%`} r={s} fill="#fff" opacity={o} />)}</svg>);
// Twinkling points in the window, on the wall's own plane. The shell drawn over
// them hides anything outside the glass.
function Stars({ win }) {
  const dots = useMemo(() => { let q = 91; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; return Array.from({ length: 16 }, () => { const y = win.cy + (r() - .5) * win.w * .92, z = win.z0 + .55 + r() * (win.spring + win.w / 2 * (win.rise ?? .92) - win.z0 - .6); return { ...toScreen(0, y, z), s: 2.5 + r() * 3.5, d: 2.6 + r() * 3.4, o: -r() * 6 }; }); }, [win]);
  return <div aria-hidden style={{ position: 'absolute', zIndex: 0, pointerEvents: 'none' }}>{dots.map((p, i) => <i key={i} style={{ position: 'absolute', left: p.x, top: p.y, width: p.s, height: p.s, borderRadius: '50%', background: '#fff', boxShadow: '0 0 6px 1px #dcd4ff', animation: `sptwinkle ${p.d}s ease-in-out ${p.o}s infinite` }} />)}</div>;
}
// Where a curtain hangs (scripts/space-assets/celestial.py), as a clip on the shell.
function drape(shell, win, s) {
  const edge = win.cy + s * (win.w / 2 + .52), inner = edge - s * .74, top = 3.2, pt = (y, z) => { const p = toScreen(.15, y, z); return `${(p.x + shell.anchor[0]).toFixed(1)}px ${(p.y + shell.anchor[1]).toFixed(1)}px`; }, o = toScreen(.15, edge, top);
  return { clipPath: `polygon(${pt(edge, top)},${pt(inner, top)},${pt(inner, 1.55)},${pt(edge - s * .5, 1.3)},${pt(edge - s * .6, .06)},${pt(edge, .06)})`, transformOrigin: `${o.x + shell.anchor[0]}px ${o.y + shell.anchor[1]}px` };
}

const MAX_ROOMS = 12;
const SURFACES = [['leftWall', 'Left wall'], ['rightWall', 'Right wall'], ['floor', 'Floor']];
const ROOM_ROW = { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' };
const ROOM_CONTROLS = { ...ROOM_ROW, padding: '6px 14px' };
const validPaint = (color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);

function readPaintedLayout(saved) {
  const layout = readLayout(saved);
  const keys = [...SURFACES.map(([key]) => key), ...layout.items.map(({ id }) => `item:${id}`)];
  return { ...layout, paint: Object.fromEntries(keys.filter((key) => validPaint(saved?.paint?.[key])).map((key) => [key, saved.paint[key]])) };
}

function readSuite(saved) {
  const validId = (id) => typeof id === 'string' && /^[a-z0-9-]{1,40}$/i.test(id);
  const nameOf = (name, fallback) => typeof name === 'string' && name.trim() ? name.trim().slice(0, 48) : fallback;
  const id = validId(saved?.active) ? saved.active : 'retreat';
  const seen = new Set([id]);
  const others = [];
  for (const entry of Array.isArray(saved?.others) ? saved.others.slice(0, MAX_ROOMS - 1) : []) {
    if (!validId(entry?.id) || seen.has(entry.id)) continue;
    seen.add(entry.id);
    others.push({ id: entry.id, name: nameOf(entry.name, 'Room'), layout: readPaintedLayout(entry.layout) });
  }
  return { id, name: nameOf(saved?.name, 'Celestial Retreat'), others };
}

function packSuite(suite, layout) {
  return { ...layout, active: suite.id, name: suite.name, others: suite.others };
}

function tintCanvas(canvas, colors, surfaceAt = () => 0) {
  const rgb = colors.map((hex) => validPaint(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null);
  const ctx = canvas.getContext('2d');
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const at = (y * canvas.width + x) * 4;
      if (!data[at + 3]) continue;
      const tint = rgb[surfaceAt(x, y)];
      if (!tint) continue;
      const shade = (0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2]) / 255;
      for (let c = 0; c < 3; c++) data[at + c] = tint[c] * shade * 0.8 + data[at + c] * 0.15 + shade * 35;
    }
  }
  ctx.putImageData(pixels, 0, 0);
}

function PaintPanel({ paint, selected, onPaint }) {
  const [target, setTarget] = useState('leftWall');
  const itemKey = selected ? `item:${selected.id}` : '';
  const chosen = target === 'furniture' && !itemKey ? 'leftWall' : target;
  const keys = chosen === 'room' ? SURFACES.map(([key]) => key) : [chosen === 'furniture' ? itemKey : chosen];
  return <form aria-label="Paint room" style={ROOM_CONTROLS} onSubmit={(event) => {
    event.preventDefault();
    const color = new FormData(event.currentTarget).get('paint').trim();
    if (validPaint(color)) onPaint(keys, color.toLowerCase());
  }}>
    <label>Paint <select value={chosen} onChange={(e) => setTarget(e.target.value)}>
      {SURFACES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      <option value="room">Walls and floor</option>
      {selected && <option value="furniture">{selected.name}</option>}
    </select></label>
    <label>Color <input type="color" aria-label="Pick paint color" value={paint?.[keys[0]] || '#a4b8aa'} onChange={(e) => onPaint(keys, e.target.value)} /></label>
    <input key={keys[0] + (paint?.[keys[0]] || '')} name="paint" aria-label="Custom hex color" placeholder="#a4b8aa" defaultValue={paint?.[keys[0]] || ''} size={8} required pattern="#[0-9a-fA-F]{6}" />
    <button className="sp-chip" type="submit">Apply hex</button>
    <button className="sp-chip" type="button" onClick={() => onPaint(keys, null)}>Reset paint</button>
  </form>;
}
