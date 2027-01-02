// Conversation model — the single source of truth for who may see what.
//
// Every message belongs to exactly one conversation:
//   'group'          everyone who is in the room
//   'dm:<compId>'    a private chat with one companion
//   'legacy'         history from before conversations were tracked. We cannot
//                    know whether those messages were private, so they are
//                    PROTECTED: visible to the user, never given to a companion
//                    until the user says where they belong.
//
// Rules live here (not in the UI) so prompts, memory, search, and rendering
// can't drift apart. Everything fails closed: a message with no conversation is
// treated as protected. Pure module — no storage, no React.

import { forgottenText } from './memoryrules.js';
import { mergeGrown } from './develop.js';
import { mergeChoices, mergeCompanionChoices, mergeProfile, mergeMoments } from './choices.js';
import { mergeRules, mergeLists, forgetCompanion, addRemoved, isGone, overruled, staleNotes, dropBlocks, liveAsks } from './memoryrules.js';
import { relearned, lostEdits } from './memorychange.js';
import { mergeItems, mergeWork, workWithout } from './work.js';
import { mergeSegments } from './summaries.js';
import { keepAge, withMarks } from './youth.js';
export { addRemoved };

export const SCHEMA_VERSION = 2;
export const GROUP = 'group';
export const LEGACY = 'legacy';
export const dmId = (compId) => `dm:${compId}`;
export const isDm = (convId) => typeof convId === 'string' && convId.startsWith('dm:');
export const dmCompanion = (convId) => (isDm(convId) ? convId.slice(3) : null);
// Chat.jsx stores the open chat as 'group' or a companion id.
export const convOfMode = (chatMode) => (!chatMode || chatMode === GROUP ? GROUP : dmId(chatMode));
export const modeOfConv = (convId) => (isDm(convId) ? 'private' : 'group');

const typeOf = (convId) => (isDm(convId) ? 'private' : convId === GROUP ? 'group' : 'legacy');
const VISIBILITY = { private: 'private', group: 'group', legacy: 'protected' };

export function newId() {
  try { return 'm_' + crypto.randomUUID(); } catch (e) { return 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
}

// Messages used to embed the whole companion object — including their journal
// and letters — in every single message. Keep only what rendering, speech, and
// attribution need.
const HEAVY = ['self', 'journal', 'letters', 'gifts', 'growth', 'dream', 'want', 'shift', 'peerViews', 'peerViewsAt', 'look', 'customized', 'identity', 'dev', 'grow', 'selfWas'];
export function slimCompanion(c) {
  if (!c) return c;
  const out = { ...c };
  for (const k of HEAVY) delete out[k];
  return out;
}

// Give a message its identity and place. An existing conversation is kept
// unless `convId` says otherwise.
export function stamp(msg, convId) {
  const conv = convId || msg.conversationId || LEGACY;
  const type = typeOf(conv);
  return {
    ...msg,
    id: msg.id || newId(),
    ts: msg.ts ?? Date.now(),
    conversationId: conv,
    conversationType: type,
    visibility: VISIBILITY[type],
    author: msg.author || (msg.role === 'user' ? 'user' : msg.role === 'system' ? 'system' : 'companion'),
    companionId: msg.companion?.id || msg.companionId || null,
    sharedWith: Array.isArray(msg.sharedWith) ? msg.sharedWith : [],
    ...(msg.companion ? { companion: slimCompanion(msg.companion) } : {}),
  };
}

// Does this message belong in (or has the user shared it into) a conversation?
export function inConversation(m, convId) {
  if (!m || !m.conversationId) return false;
  return m.conversationId === convId || (Array.isArray(m.sharedWith) && m.sharedWith.includes(convId));
}
export const messagesIn = (msgs, convId) => (msgs || []).filter((m) => inConversation(m, convId));

// What the USER sees in an open conversation: its messages, plus app notices
// (AI disclosure, break reminders), which hold no conversation content. Crisis
// cards stay where they were triggered — their presence is itself private.
export function visibleInView(m, convId) {
  if (m?.role === 'system' && m.kind !== 'crisis') return m.kind !== 'age' && m.conversationId !== LEGACY;      // 'age': youth.js keepAge()
  return inConversation(m, convId);
}

// The transcript a companion may be given for one turn. `ephemeral` messages are
// one-off stage directions the app adds for a single generation.
export function transcriptFor(comp, msgs, mode) {
  const conv = mode === 'group' ? GROUP : dmId(comp.id);
  return (msgs || []).filter((m) => {
    if (m.role === 'system') return false;
    if (m.ephemeral) return true;
    if (!inConversation(m, conv)) return false;
    // Someone who joined later wasn't there for what came before.
    if (conv === GROUP && comp.joinedAt && (m.conversationId === GROUP ? m.ts || 0 : m.sharedAt || m.ts || 0) < comp.joinedAt) return false;
    return true;
  });
}

// Everything a companion has personally witnessed: the group (since they
// joined) plus their own private chat. Only for use in private with them.
export const witnessedBy = (comp, msgs) => {
  const own = new Set([...transcriptFor(comp, msgs, 'group'), ...transcriptFor(comp, msgs, 'private')]);
  return (msgs || []).filter((m) => own.has(m));
};

// How long they've known each other, as a bare count. Includes protected
// history on purpose: a number reveals nothing, and without it an old friend
// would act like a stranger after the upgrade.
export function sharedCount(comp, msgs) {
  const own = new Set(witnessedBy(comp, msgs));
  return (msgs || []).filter((m) => m.role === 'user' && (own.has(m) || m.conversationId === LEGACY)).length;
}

// Anything derived from messages inherits the narrowest scope among them.
export const scopeOf = (msgs) => ((msgs || []).length && msgs.every((m) => m.conversationId === GROUP || (m.sharedWith || []).includes(GROUP)) ? 'group' : 'private');

// Memories: in private a companion can use all of their own; in the group only
// what was learned (or shared) there, so nothing private gets said aloud.
export const memoriesFor = (list, mode) => (list || []).filter((m) => m && (mode !== 'group' || m.scope === 'group'));

// A companion as they may appear in a prompt. Journal entries and opinion
// shifts are written from conversations, so they carry a scope; entries from
// before scopes existed may quote anyone and are left out entirely.
export function companionView(comp, mode) {
  const allowed = (x) => x && (x.scope === 'group' || (mode !== 'group' && x.scope === 'private'));
  return { ...comp, journal: (comp.journal || []).filter(allowed), shift: allowed(comp.shift) ? comp.shift : undefined };
}

// Shared lore / running jokes a companion may reference.
export const loreFor = (list, comp, mode) => (list || []).filter((x) => x && (x.scope === 'group' || (mode !== 'group' && x.scope === dmId(comp?.id))) && !(comp?.joinedAt && (x.ts || 0) < comp.joinedAt));

// The user explicitly shares (or un-shares) one private message with the group.
export const setShared = (msgs, id, on) => (msgs || []).map((m) => (m.id !== id ? m : { ...m, sharedAt: Math.max(Date.now(), (m.sharedAt || 0) + 1), sharedWith: on ? [...new Set([...(m.sharedWith || []), GROUP])] : (m.sharedWith || []).filter((x) => x !== GROUP) }));

// ── Migration ───────────────────────────────────────────────────────────────

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

// Stamp pre-conversation messages. Ids are derived from content so migrating
// the same history on two devices yields the same ids (and merges cleanly).
// Old streaming ids ('s1', 's2'…) restarted every session and collide.
export function stampLegacy(msgs, convId = LEGACY) {
  const seen = new Map();
  return (msgs || []).filter(Boolean).map((m) => {
    if (m.conversationId) return m;
    const base = `l_${(m.ts || 0).toString(36)}_${hash(`${m.role}|${m.kind || ''}|${m.companion?.id || ''}|${m.content || ''}`)}`;
    const n = seen.get(base) || 0; seen.set(base, n + 1);
    const out = stamp({ ...m, id: n ? `${base}_${n}` : base }, convId);
    if (!m.ts) out.ts = 0;           // never invent a date for old history
    return out;
  });
}

// Upgrade a saved/synced/imported session. Safe to run repeatedly, and on
// sessions an older app version has since added unstamped messages to.
export function migrateSession(s) {
  if (!s || typeof s !== 'object') return s;
  const comps = s.companions || [];
  // With only one companion ever, nobody else could have been on the other end,
  // so filing it as their private chat is certain — not a guess.
  const sole = comps.length === 1 ? comps[0] : null;
  const had = (s.messages || []).some((m) => m && !m.conversationId);
  const messages = stampLegacy(s.messages, sole ? dmId(sole.id) : LEGACY);

  let memories = s.memories || {};
  if (Array.isArray(memories)) { const flat = memories; memories = {}; for (const c of comps) memories[c.id] = flat; }
  // A memory several companions hold was already common knowledge. One held by
  // a single companion might be a confidence, so it stays theirs.
  const holders = new Map();
  const key = (m) => `${m.kind}:${(m.text || '').toLowerCase().trim()}`;
  for (const list of Object.values(memories)) for (const k of new Set((list || []).filter(Boolean).map(key))) holders.set(k, (holders.get(k) || 0) + 1);
  const scoped = {};
  for (const [id, list] of Object.entries(memories)) scoped[id] = (list || []).filter(Boolean).map((m) => (m.scope ? m : { ...m, scope: holders.get(key(m)) > 1 ? 'group' : 'private' }));

  // Lore and jokes were distilled from every chat mixed together.
  const guard = (list) => (list || []).map((x) => (x.scope ? x : { ...x, scope: sole ? dmId(sole.id) : LEGACY }));
  const out = { ...s, schema: SCHEMA_VERSION, messages, memories: scoped, lore: guard(s.lore), jokes: guard(s.jokes) };
  if (had && sole && sole.status === 'awake' && (!s.chatMode || s.chatMode === GROUP)) out.chatMode = sole.id;
  return out;
}

export const legacyCount = (msgs) => (msgs || []).filter((m) => m.conversationId === LEGACY && m.role !== 'system').length;

// Protected history grouped by calendar day, for the review screen.
export function legacyDays(msgs) {
  const days = new Map();
  for (const m of msgs || []) {
    if (m.conversationId !== LEGACY || m.role === 'system') continue;
    const key = m.ts ? new Date(m.ts).toDateString() : 'Undated';
    if (!days.has(key)) days.set(key, { key, ts: m.ts || 0, messages: [] });
    days.get(key).messages.push(m);
  }
  return [...days.values()].sort((a, b) => b.ts - a.ts);
}

// File protected messages where the user says they belong. Filing under one
// companion moves the user's lines and that companion's own — never lines a
// different companion wrote, which stay protected.
export function classifyLegacy(msgs, target, dayKey = null) {
  const only = dmCompanion(target);
  return (msgs || []).map((m) => {
    if (m.conversationId !== LEGACY || m.role === 'system') return m;
    if (dayKey && (m.ts ? new Date(m.ts).toDateString() : 'Undated') !== dayKey) return m;
    if (only && m.role !== 'user' && m.companionId !== only) return m;
    return stamp({ ...m, conversationId: undefined }, target);
  });
}

// ── Merge (two devices) ─────────────────────────────────────────────────────

// When a copy was last saved. Copies from before this was recorded fall back to
// their latest message.
export const lastSaved = (s) => s?.savedAt || (s?.messages || []).reduce((t, m) => Math.max(t, m.ts || 0), 0);

// Things the user removed (messages, memories) are remembered by id, so a copy
// from another device can't bring them back.

// Combine two copies of a session. Settings come from the newer copy. Messages,
// companions, and memories are the union of both, minus anything removed on
// either side, because losing them is worse than seeing one twice.
// What a person sets by hand (shape, color, voice, softness...) remembers when it
// was set, field by field, so a device that merely saved last can't undo a choice
// made on another one. The later choice wins, whichever side it is on.
export const customize = (c, updates, now = Date.now()) => ({ ...c, ...updates, customized: { ...c.customized, ...Object.fromEntries(Object.keys(updates).map((k) => [k, Math.max(now, (c.customized?.[k] || 0) + 1)])) } });
export function mergeCustom(c, other) {
  let out = c; for (const [k, at] of Object.entries(other?.customized || {})) if (at > (out.customized?.[k] || 0) || (at === out.customized?.[k] && JSON.stringify(other[k] ?? null) > JSON.stringify(out[k] ?? null))) { out = { ...out, customized: { ...out.customized, [k]: at } }; if (k in other) out[k] = other[k]; else delete out[k]; }
  return out;
}
// Stamps only ever move forward: a change made after seeing another one always
// counts as later, even on a device whose clock is behind.
export const later = (...seen) => Math.max(Date.now(), ...seen.map((t) => (t || 0) + 1));
// The Space: where companions stand follows the newer copy. The furniture and
// each view choice follow whichever was changed last (`at` holds one time each).
export const ROOM_CHOICES = ['layout', 'light', 'names', 'motion'];
export function mergeSpace(newer, older) {
  const a = newer?._room, b = older?._room; if (!b) return newer || older; if (!a) return { ...newer, _room: b };
  const room = { ...a, at: { ...a.at } }, lost = {};
  if (a.here === undefined && b.here !== undefined) room.here = b.here;      // each device's own, never synced
  for (const k of ROOM_CHOICES) {
    const ta = a.at?.[k] || 0, tb = b.at?.[k] || 0; if (k === 'layout') lost.layout = [a.layout, ta, b.layout, tb];
    // Same moment on both: pick the same one on every device, so they settle.
    if (tb > ta || (tb === ta && tb && JSON.stringify(b[k] ?? null) > JSON.stringify(a[k] ?? null))) { room.at[k] = tb; if (k in b) room[k] = b[k]; else delete room[k]; }
  }
  // Each added room, and each name, by its own time. A room only one side knows is kept.
  if (a.rooms || b.rooms) {
    room.rooms = {};
    for (const id of new Set([...Object.keys(a.rooms || {}), ...Object.keys(b.rooms || {})])) {
      const has = (r) => !!r.rooms && Object.hasOwn(r.rooms, id), x = has(a) ? a.rooms[id] : null, y = has(b) ? b.rooms[id] : null, out = { ...(x || y) };
      for (const [k, f] of [[`room:${id}`, 'layout'], [`name:${id}`, 'name']]) {
        const ta = a.at?.[k] || 0, tb = b.at?.[k] || 0, vb = y?.[f]; if (f === 'layout') lost[k] = [x?.layout, ta, vb, tb];
        if (vb !== undefined && (!x || x[f] === undefined || tb > ta || (tb === ta && tb && JSON.stringify(vb) > JSON.stringify(x[f])))) out[f] = vb;
        if (Math.max(ta, tb)) room.at[k] = Math.max(ta, tb);
      }
      room.rooms[id] = out;
    }
  }
  // The same room changed on two devices that didn't know of each other: the later version counts, and
  // the other one is kept beside it until the person has chosen (R2). `was`: the versions that a version
  // was made from or that were already chosen against.
  const was = {}, other = {};
  for (const [k, [la, ta, lb, tb]] of Object.entries(lost)) {
    const seen = [...new Set([...(a.was?.[k] || []), ...(b.was?.[k] || [])])].sort((p, q) => q - p).slice(0, 24); if (seen.length) was[k] = seen;
    const [win, tw, lose, tl] = tb > ta ? [lb, tb, la, ta] : [la, ta, lb, tb], made = (tb > ta ? b : a).was?.[k], one = [a.other?.[k], b.other?.[k], ...(made && (tb > ta ? a : b).was?.[k] && tl && tl !== tw && lose && JSON.stringify(lose) !== JSON.stringify(win) ? [{ layout: lose, at: tl }] : [])].filter((o) => o?.layout && o.at !== tw && !seen.includes(o.at)).sort((p, q) => q.at - p.at)[0]; if (one) other[k] = one;
  }
  if (Object.keys(was).length) room.was = was; else delete room.was; if (Object.keys(other).length) room.other = other; else delete room.other;
  return { ...newer, _room: room };
}
// Help cards are shown, never kept: whether someone was in danger is not saved.
// A whole chat that was cleared: everything in it up to a moment, on every device and in
// every older copy, also messages the clearing device had long put in its archive.
// Clocks differ between devices, so the last ten minutes go by the ids of the messages
// that were there, and something new from a slower clock isn't taken for an old one.
export const CLOCKS = 6e5;
// Two copies of one life share at least one companion, living or deleted.
export const sameLife = (a, b) => { const ids = new Set((a?.companions || []).map((c) => c.id)); return (b?.companions || []).some((c) => ids.has(c.id)); };
export const wipedOf = (...sets) => { const out = {}; for (const w of sets) for (const [k, t] of Object.entries(w || {})) out[k] = Math.max(out[k] || 0, t || 0); return out; };
export const isWiped = (wiped, m) => m?.kind !== 'age' && !!wiped?.[m?.conversationId] && (m.ts || 0) <= wiped[m.conversationId];
export const withoutCards = (msgs) => (msgs || []).filter((m) => m.kind !== 'crisis');
export function mergeSessions(newer, older) {
  if (!older) return newer;
  if (!newer) return older;
  let removed = addRemoved(older.removed, newer.removed || []);
  const gone = isGone(removed);
  const had = new Map((older.companions || []).map((c) => [c.id, c])), { out: settings, setAt } = mergeChoices(newer, older);
  const companions = (newer.companions || []).map((c) => { const o = had.get(c.id); return o?.status === 'deleted' && c.status !== 'deleted' ? o : c.status === 'deleted' ? c : mergeCompanionChoices(mergeGrown(mergeCustom(c, o), c, o), o, newer, older, setAt); });
  const have = new Set(companions.map((c) => c.id));
  companions.push(...(older.companions || []).filter((c) => !have.has(c.id)));

  const wiped = wipedOf(newer.wiped, older.wiped);
  const byId = new Map();
  for (const m of older.messages || []) byId.set(m.id, m);
  for (const m of newer.messages || []) {
    const o = byId.get(m.id); if (!o) { byId.set(m.id, m); continue; }
    // Who it is shared with: the later choice. The same moment, or none recorded: only what both have.
    const a = m.sharedAt || 0, b = o.sharedAt || 0, x = m.sharedWith || [], y = o.sharedWith || [];
    const undone = Array.isArray(m.did) && Array.isArray(o.did) && m.did.length === o.did.length ? { did: m.did.map((d, i) => (o.did[i]?.undone && !d.undone ? o.did[i] : d)) } : {};     // undone on either is undone
    byId.set(m.id, { ...m, ...(m.kind === 'age' && [m.kept, o.kept].includes('said') ? { kept: 'said' } : {}), ...undone, ...(o.noMemory ? { noMemory: true } : {}), ...(o.notAge && !m.notAge ? { notAge: o.notAge } : {}), ...(m.sharedWith || o.sharedWith ? { sharedWith: a > b ? x : b > a ? y : x.filter((k) => y.includes(k)) } : {}), ...(a || b ? { sharedAt: Math.max(a, b) } : {}) });
  }
  // Deleted or cleared on one device before the other knew: the rules for under 18 stay (youth.js).
  const inOrder = (l) => l.map((m, i) => [m, i]).sort((a, b) => (a[0].ts || 0) - (b[0].ts || 0) || a[1] - b[1]).map(([m]) => m), every = inOrder([...byId.values()]);
  // Put right on one device, deleted on the other: it stays put right.
  const fixedMarks = every.filter((m) => m.notAge && m.kind !== 'age' && byId.get(`age-${m.id}`)?.kept && byId.get(`age-${m.id}`).kept !== 'said').map((m) => ({ ...byId.get(`age-${m.id}`), notAge: m.notAge }));
  const messages = inOrder(withMarks(keepAge(every, every.filter((m) => (m.kind === 'age' || !gone.has(m.id)) && !isWiped(wiped, m) && m.kind !== 'crisis')), fixedMarks));

  let memoryRules = newer.memoryRules || older.memoryRules ? mergeRules(newer.memoryRules, older.memoryRules, removed) : undefined;
  let memories = {};
  for (const id of new Set([...Object.keys(newer.memories || {}), ...Object.keys(older.memories || {})])) {
    memories[id] = mergeLists(newer.memories?.[id], older.memories?.[id], { gone, rules: memoryRules, compId: id });
  }
  // An automatic change never replaces what the person confirmed. It is asked about.
  const stale = staleNotes(memoryRules, memories), asks = overruled(newer.memories, older.memories, { gone, rules: stale.length ? dropBlocks(memoryRules, stale) : memoryRules });
  if (stale.length) { memoryRules = dropBlocks(memoryRules, stale); removed = addRemoved(removed, stale); }
  if (asks.length) { const had = new Set((memoryRules?.pending || []).map((p) => p.id)), more = asks.filter((p) => !had.has(p.id)); if (more.length) memoryRules = { ...mergeRules(memoryRules), pending: [...(memoryRules?.pending || []), ...more].sort((p, q) => (p.askedAt || 0) - (q.askedAt || 0) || (p.id < q.id ? -1 : 1)) }; }
  ({ memories, memoryRules } = relearned(memories, memoryRules, removed, [newer.memories, older.memories]));
  const lost = lostEdits(memoryRules, removed, [newer.memories, older.memories]); if (lost.length) memoryRules = { ...mergeRules(memoryRules), pending: [...(memoryRules?.pending || []), ...lost] };
  if (memoryRules?.pending?.length) memoryRules = { ...memoryRules, pending: liveAsks(memoryRules, memories) };
  // The plan: item by item, the later change to each wins. Nothing added on one
  // device is lost because the other saved last.
  // What the person wrote or logged is never settled by who saved last.
  const byKey = (k, id) => { if (!newer[k] && !older[k]) return undefined; const m = new Map(); for (const x of [...(older[k] || []), ...(newer[k] || [])]) if (x && !gone.has(id(x))) { const had = m.get(id(x)); m.set(id(x), had && JSON.stringify(had) > JSON.stringify(x) ? had : x); } return [...m.values()].sort((x, y) => (y.ts || 0) - (x.ts || 0) || (id(x) < id(y) ? 1 : -1)); };
  const journal = byKey('journal', (x) => x.id || `${x.ts}`), days = [...new Map([...(older.checkins?.history || []), ...(newer.checkins?.history || [])].map((h) => [h.d, h])).values()].sort((x, y) => (x.d < y.d ? 1 : -1)).slice(0, 60), lead = (older.checkins?.last || '') > (newer.checkins?.last || '') ? older.checkins : newer.checkins || older.checkins, checkins = lead ? { ...lead, streak: Math.max(lead.streak || 0, (older.checkins?.last === newer.checkins?.last && Math.max(older.checkins?.streak || 0, newer.checkins?.streak || 0)) || 0), history: days } : undefined;
  const mine = (x) => !forgottenText(memoryRules, x.text), lore = mergeMoments(newer.lore, older.lore, gone, mine, 20), jokes = mergeMoments(newer.jokes, older.jokes, gone, mine, 12), reads = newer.reads || older.reads ? Object.fromEntries([...new Set([...Object.keys(newer.reads || {}), ...Object.keys(older.reads || {})])].map((k) => [k, Math.max(newer.reads?.[k] || 0, older.reads?.[k] || 0)])) : undefined, bonds = newer.bonds || older.bonds ? Object.fromEntries([...new Set([...Object.keys(older.bonds || {}), ...Object.keys(newer.bonds || {})])].sort().map((k) => [k, (newer.bonds?.[k]?.n || 0) >= (older.bonds?.[k]?.n || 0) ? newer.bonds?.[k] || older.bonds[k] : older.bonds[k]])) : undefined, profile = mergeProfile(newer.profile, older.profile);
  const work = mergeWork(newer.work, older.work, gone), goals = newer.goals || older.goals ? mergeItems(newer.goals, older.goals, gone) : undefined, summaries = newer.summaries || older.summaries ? mergeSegments(newer.summaries, older.summaries, gone).filter((x) => !(wiped[x.conv] && x.from <= wiped[x.conv])) : undefined;
  return companions.filter((c) => c.status === 'deleted').reduce((s, c) => eraseCompanion(s, c.id), { ...newer, ...settings, ...(Object.keys(wiped).length ? { wiped } : {}), ...(Object.keys(setAt).length ? { setAt } : {}), ...(profile ? { profile } : {}), ...(lore ? { lore } : {}), ...(jokes ? { jokes } : {}), ...(reads ? { reads } : {}), ...(bonds ? { bonds } : {}), removed, companions, messages, memories, ...(journal ? { journal } : {}), ...(checkins ? { checkins } : {}), ...(work ? { work } : {}), ...(goals ? { goals } : {}), ...(summaries ? { summaries } : {}), ...(memoryRules ? { memoryRules } : {}), ...(newer.spacePos || older.spacePos ? { spacePos: mergeSpace(newer.spacePos, older.spacePos) } : {}) });
}

// Delete a companion for good: their private chat, everything they said, their
// memories and inner life. What remains is a bare marker, so other devices
// delete them too. The user's own words in the group are the user's and stay.
export function eraseCompanion(s, id) {
  const memories = { ...(s.memories || {}) }; delete memories[id];
  const spot = s.spacePos && { ...s.spacePos }; if (spot) { delete spot[id]; if (spot._room?.pos) { spot._room = { ...spot._room, pos: { ...spot._room.pos } }; delete spot._room.pos[id]; } }
  return {
    ...s, memories, ...(s.work ? { work: workWithout(s.work, id) } : {}), ...(s.summaries ? { summaries: s.summaries.filter((x) => x.conv !== dmId(id)) } : {}), ...(spot ? { spacePos: spot } : {}), ...(s.memoryRules ? { memoryRules: forgetCompanion(s.memoryRules, id) } : {}),
    companions: (s.companions || []).map((c) => (c.id === id ? { id: c.id, name: c.name, status: 'deleted', purchased: !!c.purchased, color: c.color, personality: '', quirk: '' } : c)),
    messages: keepAge(s.messages || [], (s.messages || []).filter((m) => m.conversationId !== dmId(id) && m.companionId !== id && m.companion?.id !== id)),
    bonds: Object.fromEntries(Object.entries(s.bonds || {}).filter(([k]) => !k.includes(id))),
  };
}

// Did the upgrade keep everything? Compared field by field before the upgraded
// copy is trusted or uploaded.
export function verifyMigration(before, after) {
  if (!before || !after) return before === after;
  const sig = (m) => `${m.role}|${m.kind || ''}|${m.companion?.id || m.companionId || ''}|${m.ts || 0}|${m.content || ''}`;
  const a = (before.messages || []).filter(Boolean), b = after.messages || [];
  if (a.length !== b.length || a.some((m, i) => sig(m) !== sig(b[i]))) return false;
  if (new Set(b.map((m) => m.id)).size !== b.length || b.some((m) => !m.conversationId)) return false;
  const ids = (s) => (s.companions || []).map((c) => c.id).join();
  if (ids(before) !== ids(after)) return false;
  const count = (m, comps) => (Array.isArray(m) ? m.length * comps.length : Object.values(m || {}).reduce((n, l) => n + (l || []).filter(Boolean).length, 0));
  return count(before.memories, before.companions || []) === count(after.memories, []);
}
