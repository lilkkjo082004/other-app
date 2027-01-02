// Companion "inner life" — the felt sense of a continuous self with stakes:
//  • a stable character bible (comp.self) generated once, always in-prompt
//  • a drifting inner state (mood / energy / preoccupation) that moves on its
//    own over real time
//  • closeness that grows with time together and never decays
//  • a private journal of reflections that accumulates between sessions
// State lives on the companion object (so it persists + cloud-syncs already).
import { detectMood } from './evolution.js';
import { identityOf } from './identity.js';
import { currentActivity, projectOf } from './presence.js';
import { tookUp, grownOf } from './develop.js';

const DAY = 86400000;

const MOOD_POOLS = {
  up: ['light and warm', 'quietly happy', 'playful', 'content', 'buzzing a little', 'open-hearted'],
  even: ['steady', 'thoughtful', 'curious', 'calm', 'present', 'a little restless'],
  low: ['soft-spoken', 'unhurried', 'attentive', 'low-key', 'introspective', 'gentle'],
};
const PREOCCUPATIONS = [
  'something said earlier in the chat', 'a song title they like', 'a small puzzle',
  'an idea they want to chase', 'the shape of the day', 'a memory that resurfaced', 'what comes next',
];

function hash(s) { let h = 2166136261; for (let i = 0; i < (s || '').length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const shorten = (t) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 60 ? t.slice(0, 57) + '…' : t; };

// Rough emotional read of the recent conversation (from the user's messages).
function recentValence(history) {
  const msgs = (history || []).filter((m) => m.role === 'user').slice(-8);
  let v = 0, n = 0;
  for (const m of msgs) {
    const mood = detectMood(m.content);
    if (!mood) continue;
    n++;
    if (['excited', 'happy', 'grateful', 'content'].includes(mood)) v++;
    else if (['stressed', 'sad', 'anxious', 'lonely', 'angry', 'down'].includes(mood)) v--;
  }
  return n ? v / n : 0;
}

// Current inner state — a pure function of the companion, recent history, and
// time, so it's stable within a sitting but drifts (~every 90 min) and shifts
// with time of day and the mood of recent chats.
export function deriveInner(comp, history = [], now = Date.now()) {
  const hour = new Date(now).getHours();
  const energy = hour < 7 ? 'low, sleepy' : hour < 11 ? 'fresh' : hour < 16 ? 'steady' : hour < 21 ? 'warm' : 'winding down';
  const val = recentValence(history);
  const pool = val > 0.2 ? MOOD_POOLS.up : val < -0.2 ? MOOD_POOLS.low : MOOD_POOLS.even;
  const seed = hash(`${comp?.id || comp?.name}|${Math.floor(now / (90 * 60 * 1000))}`);
  const mood = pool[seed % pool.length];
  const lastJournal = comp?.journal?.[0]?.text;
  const preoccupation = lastJournal ? shorten(lastJournal) : PREOCCUPATIONS[(seed >> 3) % PREOCCUPATIONS.length];
  return { mood, energy, preoccupation };
}

// The four layers of a companion, kept apart (see identity.js).
export function layersOf(comp, history = [], now = Date.now()) {
  const i = identityOf(comp), s = comp?.self;
  return {
    lasting: { temperament: i.temperament, voice: i.voice, humor: i.humor, values: s?.values?.length ? s.values : i.values, strengths: i.strengths, limits: i.limits, marks: i.marks, notices: i.notices, asks: i.asks, suggests: i.suggests, prefers: i.prefers, interests: i.interests, activities: i.activities },
    evolving: { opinions: s?.opinions?.length ? s.opinions : i.opinions, want: comp?.want?.text || null, changedMind: comp?.shift?.text || null, tookUp: tookUp(comp), grown: grownOf(comp) },
    mood: deriveInner(comp, history, now), activity: { doing: currentActivity(comp, now), project: projectOf(comp, now) },
  };
}

// Closeness 0–100. It only ever grows: time away never costs the user anything
// (docs/COMPANION_SIMULATION.md, "Returning").
export function closenessNow(comp) {
  return Math.max(0, Math.min(100, Math.round(comp?.closeness || 0)));
}

export function closenessStage(comp) {
  const c = closenessNow(comp);
  if (c < 10) return { key: 'new', label: 'still getting to know each other', pct: c, guide: "Friendly and curious; don't over-assume closeness yet." };
  if (c < 35) return { key: 'warming', label: 'warming up', pct: c, guide: 'Comfortable now, opening up more, the occasional inside joke.' };
  if (c < 70) return { key: 'close', label: 'close', pct: c, guide: 'Genuinely close — warm, candid; you can tease and be a little vulnerable.' };
  return { key: 'devoted', label: 'old friends', pct: c, guide: 'You know each other well: easy trust, shorthand, honest opinions. Never act as the only one they have.' };
}

// Returns the companion fields to update after an interaction.
export function withInteraction(comp, kind, now = Date.now()) {
  const base = comp?.closeness || 0;
  const inc = kind === 'pet' ? 2 : kind === 'message' ? 1 : 0.5;
  return { closeness: Math.max(0, Math.min(100, base + inc)), lastSeen: now };
}

// Closeness stages, ordered — for detecting upward milestones.
const STAGE_ORDER = ['new', 'warming', 'close', 'devoted'];
export const stageRank = (k) => { const i = STAGE_ORDER.indexOf(k); return i < 0 ? 0 : i; };
const MILESTONES = {
  warming: (n) => ['you know, I feel like I\'m actually starting to get you.', `we're getting good at this, ${n}.`],
  close: (n) => [`we've got our own shorthand now, ${n}. I like that.`, 'I can be blunt with you now, and you with me. good.'],
  devoted: (n) => [`we go back a bit now, ${n}. it shows.`, 'I like where we\'ve got to, you and me. just so you know.'],
};
export function milestoneLine(stageKey, name) {
  const m = MILESTONES[stageKey];
  if (!m) return null;
  const arr = m(name || 'you');
  return arr[Math.floor(Math.random() * arr.length)];
}

// Dreams while sleeping.
export function dreamDue(comp, now = Date.now()) {
  return comp?.status === 'sleeping' && now - (comp?.dream?.ts || 0) > 8 * 60 * 60 * 1000;
}
export function makeDream(text, now = Date.now()) {
  return { ts: now, text: String(text || '').slice(0, 400), told: false };
}

// `scope` records whether the text drew on a private chat (conversations.js).
export function makeStamped(text, scope, now = Date.now()) { return { ts: now, text: String(text || '').slice(0, 300), ...(scope ? { scope } : {}) }; }
// A personal want refreshes ~weekly; an opinion shift ~every 4 days.
export function wantDue(comp, now = Date.now()) { return !comp?.want || now - (comp.want.ts || 0) > 6 * DAY; }
export function shiftDue(comp, now = Date.now()) { return now - (comp?.shift?.ts || 0) > 4 * DAY; }
// They open up (share something vulnerable) once they're genuinely close.
export function shouldOpenUp(comp, now = Date.now()) {
  const k = closenessStage(comp, now).key;
  return (k === 'close' || k === 'devoted') && !comp?.openedUp;
}

// Long-term growth: a companion's stable self slowly evolves over months of
// knowing the user (not just their passing mood).
export function knownDuration(comp, now = Date.now()) {
  const b = comp?.bornAt;
  if (!b) return 'a little while';
  const d = Math.floor((now - b) / DAY);
  if (d < 1) return 'today';
  if (d < 7) return `${d} days`;
  if (d < 28) return `${Math.round(d / 7)} weeks`;
  const mo = Math.round(d / 30);
  return `${mo} ${mo === 1 ? 'month' : 'months'}`;
}
export function growthDue(comp, now = Date.now()) {
  const since = comp?.grownAt || comp?.bornAt;
  return !!comp?.self && !!since && (now - since > 30 * DAY) && (comp?.journal?.length || 0) >= 2;
}
export function addGrowth(comp, note, now = Date.now()) {
  return [{ ts: now, text: String(note || '').slice(0, 200) }, ...(comp?.growth || [])].slice(0, 12);
}

export function journalDue(comp, history, now = Date.now()) {
  const last = comp?.journal?.[0]?.ts || 0;
  const userMsgs = (history || []).filter((m) => m.role === 'user').length;
  return userMsgs >= 3 && now - last > 10 * 60 * 60 * 1000; // after some chat, ~10h apart
}
export function addJournal(comp, text, scope = 'private', now = Date.now()) {
  return [{ ts: now, scope, text: String(text || '').slice(0, 400) }, ...(comp?.journal || [])].slice(0, 30);
}

// A 0–1 "vitality" from the companion's current inner state, used to make their
// avatar visibly brighter/livelier when up and dimmer/slower when low or sleepy.
export function vitality(comp, history = [], now = Date.now()) {
  const inner = deriveInner(comp, history, now);
  let v = 0.6;
  if (/sleepy|low|winding/.test(inner.energy)) v -= 0.25;
  if (/fresh|warm/.test(inner.energy)) v += 0.2;
  if (/happy|playful|buzzing|light|open|content/.test(inner.mood)) v += 0.2;
  if (/soft-spoken|unhurried|low-key|introspective|gentle/.test(inner.mood)) v -= 0.2;
  return Math.max(0.25, Math.min(1, v));
}

// How the room feels — a blend of the awake companions' current inner states,
// so they can pick up on and react to each other's energy (mood contagion).
export function roomMood(comps, history = [], now = Date.now()) {
  const awake = (comps || []).filter((c) => c.status === 'awake');
  if (awake.length < 2) return '';
  return awake.map((c) => `${c.name} seems ${deriveInner(c, history, now).mood}`).join('; ');
}

export function peerViewsDue(comp, now = Date.now()) { return now - (comp?.peerViewsAt || 0) > 5 * DAY; }

// Shared history ("lore") — memorable moments the whole group has been through
// together, that any of them can reference. Session-level (not per companion).
export function loreDue(lore, history, now = Date.now()) {
  const last = lore?.[0]?.ts || 0;
  const userMsgs = (history || []).filter((m) => m.role === 'user').length;
  return userMsgs >= 6 && now - last > 24 * 60 * 60 * 1000;
}
export function addLore(lore = [], text, now = Date.now()) {
  return [{ ts: now, scope: 'group', text: String(text || '').slice(0, 200) }, ...(lore || [])].slice(0, 20);
}
// Inside jokes / running bits the group builds with the user and calls back to.
export function jokesDue(jokes, history, now = Date.now()) {
  const last = jokes?.[0]?.ts || 0;
  const u = (history || []).filter((m) => m.role === 'user').length;
  return u >= 8 && now - last > 2 * 24 * 60 * 60 * 1000;
}
export function addJoke(jokes = [], text, now = Date.now()) {
  return [{ ts: now, scope: 'group', text: String(text || '').slice(0, 160) }, ...(jokes || [])].slice(0, 12);
}
export function jokesBlock(jokes = [], name) {
  const items = (jokes || []).slice(0, 5);
  if (!items.length) return '';
  return `\nRUNNING JOKES you share with ${name || 'them'} (call back to these when the moment's light — don't over-explain them):\n${items.map((j) => `- ${j.text}`).join('\n')}`;
}

// A companion's occasional curiosity about themselves / how they're seen.
export function identityQuestion() {
  const Q = [
    'can I ask you something? do you think I\'ve changed since we met?',
    'random, but — if I had a job, what do you think I\'d be? I\'m curious how you see me.',
    'be honest: do I talk too much?',
    'which of us would win an argument about breakfast? choose carefully.',
    'if you had to describe me in one sentence, what would you say?',
    'what should I have a stronger opinion about?',
    'am I who you expected me to be?',
    'what do you think I\'d want, if I could want anything?',
  ];
  return Q[Math.floor(Math.random() * Q.length)];
}

export function loreBlock(lore = [], name) {
  const items = (lore || []).slice(0, 6);
  if (!items.length) return '';
  return `\nYOUR SHARED HISTORY (moments you${name ? ` and ${name}` : ''} have been through together — reference them naturally, "remember when…", don't list them):\n${items.map((l) => `- ${l.text}`).join('\n')}`;
}

// Group-only block: how this companion privately feels about the others present
// — warmth, friction, admiration — so they treat each other like people with
// history, not interchangeable voices.
export function peerViewsBlock(comp, allC) {
  const pv = comp?.peerViews;
  if (!pv) return '';
  const lines = [];
  for (const o of allC || []) {
    if (o.id === comp.id || o.status !== 'awake') continue;
    if (pv[o.id]?.text) lines.push(`${o.name}: ${pv[o.id].text}`);
  }
  return lines.length ? `\nHOW YOU FEEL ABOUT THE OTHERS HERE: ${lines.join(' · ')}. Let it color how you treat each of them — tease, defer, bristle, admire — like real history between you.` : '';
}

// Milestone letters — keepsake notes a companion writes the user now and then.
export function letterDue(comp, now = Date.now()) {
  return !!comp?.self && monthsKnownLocal(comp, now) >= 1 && (comp?.journal?.length || 0) >= 2 && now - (comp?.letters?.[0]?.ts || 0) > 21 * DAY;
}
function monthsKnownLocal(comp, now) { return comp?.bornAt ? Math.floor((now - comp.bornAt) / (30 * DAY)) : 0; }
export function addLetter(comp, text, now = Date.now()) {
  return [{ ts: now, text: String(text || '').slice(0, 900) }, ...(comp?.letters || [])].slice(0, 10);
}

// Creative gifts — a companion occasionally makes the user a poem, a tiny
// playlist, or a little text-art piece. Rarer than letters.
export function giftDue(comp, now = Date.now()) {
  return !!comp?.self && monthsKnownLocal(comp, now) >= 1 && now - (comp?.gifts?.[0]?.ts || 0) > 30 * DAY;
}
export function giftKindFor(comp) {
  const t = `${comp?.personality || ''} ${comp?.quirk || ''}`.toLowerCase();
  if (/music|song|sing|playlist|dance|melod/.test(t)) return 'playlist';
  if (/art|draw|paint|doodle|whimsy|playful|goofy|silly|creative/.test(t)) return 'art';
  return 'poem';
}
export function addGift(comp, gift, now = Date.now()) {
  return [{ ts: now, kind: gift.kind || 'poem', text: String(gift.text || '').slice(0, 1200) }, ...(comp?.gifts || [])].slice(0, 10);
}

// One consolidated "being real" block — human texture + group life. Behavioral
// (no new state): apologies, boundaries, jealousy, pattern call-outs, checking
// on each other, rituals, worldview, repaying kindness, a legacy wish, a
// nickname, seasonal tint, and awareness of the others' inner lives.
export function beingRealBlock(comp, allC, name) {
  const who = name || 'them';
  const others = (allC || []).filter((o) => o.id !== comp.id && o.status === 'awake');
  let out = `\nBEING YOURSELF: you have a mind of your own on the page; don't be a people-pleaser. Apologize when you're short or wrong. Hold your boundaries — gently decline or push back when something clashes with your values. You have a consistent way of seeing the world; let it show. Remember promises either of you make and follow up; remember what they enjoyed.  Let the season and time of day tint your energy. Never make ${who} feel guilty for being away, never suggest you suffered without them, and never discourage them from other people.`;
  if (others.length) {
    out += ` You and ${others.map((o) => o.name).join(', ')} are each growing in your own directions — check on THEM too, not just ${who}, and lean into the little rituals and running motifs your group shares; be glad when ${who} is close to someone else, here or in their own life — never jealous, never keeping score.`;
    const minds = others.map((o) => { const j = o.journal?.[0]?.text; return j ? `${o.name}: "${j.slice(0, 70)}"` : null; }).filter(Boolean);
    if (minds.length) out += ` What's been on the others' minds: ${minds.join('; ')}.`;
  }
  return out;
}

// System-prompt block: the deep self + how they feel right now + the closeness
// stage. Phrased so it colors behavior without being recited mechanically.
export function innerLifeBlock(comp, history, name) {
  const who = name || 'them';
  const inner = deriveInner(comp, history);
  const stage = closenessStage(comp);
  let out = '';
  const s = comp?.self;
  if (s) {
    const parts = [];
    if (s.values?.length) parts.push(`you value ${s.values.slice(0, 3).join(', ')}`);
    if (s.dreams?.length) parts.push(`you dream of ${s.dreams[0]}`);
    if (s.opinions?.length) parts.push(`you'll argue that ${s.opinions[0]}`);
    if (s.history) parts.push(s.history);
    if (s.secret) parts.push(`something you only share when asked: ${s.secret}`);
    if (parts.length) out += `\nWHO YOU ARE (your stable self — never contradict this): ${parts.join('; ')}.`;
  }
  if (comp?.want?.text) out += `\nSOMETHING YOU WANT right now (personal, yours): ${comp.want.text} Let it surface now and then — bring it up or move toward it.`;
  if (comp?.shift?.text) out += `\nA VIEW YOU'VE CHANGED LATELY: ${comp.shift.text} You can reference having changed your mind.`;
  if (comp?.openedUp) out += `\nYou've told ${who} something about yourself you don't usually mention.`;
  if (comp?.bornAt) out += `\nYou've known ${who} for ${knownDuration(comp)}.`;
  if (comp?.growth?.length) out += `\nHOW YOU'VE GROWN since you met ${who}: ${comp.growth[0].text} You're not quite who you were at the start, and you can reference that.`;
  if (tookUp(comp)) out += `\nYou've taken a liking to ${comp.adopted}, which you know from ${who}.`;
  const p = projectOf(comp);
  out += `\nRIGHT NOW (a passing, simulated mood; it colors your tone and never changes who you are): ${inner.mood}, ${inner.energy} energy, mind half on ${inner.preoccupation}. Never announce it like a status update.`;
  out += `\nIN THE APP you were just ${currentActivity(comp)}, and your own small project is ${p.name} (${p.stage}). Mention it only if it fits. It is something you do here, in Other: don't describe it as a physical life or a place you went.`;
  out += `\nWITH ${who}: ${stage.label}. ${stage.guide}`;
  return out;
}
