// The Memory Center: everything the person can do to what companions remember.
// Each action takes { memories, memoryRules, removed } and returns a new one, so
// nothing here touches the screen or storage. Rules: memoryrules.js.
import { makeMemory, isPersonaKind } from './memory.js';
import { addBlock, addTopic, addRemoved as forgetIds, blocksFor, dropBlocks, textTime, aboutTopic, admit, isWithheld, rulesOf, sameThing, words } from './memoryrules.js';
import { neverKeep } from './subjects.js';
import { revise } from './memorychange.js';

const DAY = 86_400_000;

// Several companions can hold the same thing. Show it once, with who knows it.
export function listMemories(memories = {}, comps = []) {
  const groups = new Map();
  for (const c of comps.filter((x) => x.status !== 'deleted')) {
    for (const m of memories[c.id] || []) {
      if (!m?.text) continue;
      const key = `${m.kind}:${m.text.toLowerCase().trim()}`;
      const g = groups.get(key) || { key, text: m.text, kind: m.kind, at: m.at || null, ts: 0, createdAt: Infinity, editedAt: 0, scope: 'private', verified: false, confidence: 'guess', copies: [], sources: [], heardFrom: null, history: [], from: null, done: null, count: 0 };
      g.copies.push({ comp: c.id, id: m.id });
      g.ts = Math.max(g.ts, m.ts || 0); g.createdAt = Math.min(g.createdAt, m.createdAt || m.ts || Infinity); g.editedAt = Math.max(g.editedAt, m.editedAt || 0);
      g.at = g.at || m.at || null; g.done = g.done || m.done || null; g.count = Math.max(g.count, m.count || 0);
      if ((m.history || []).length > g.history.length) g.history = m.history;
      if (m.sourceId && !(g.from?.ts > m.sourceTs)) g.from = { id: m.sourceId, ts: m.sourceTs };
      if (m.scope === 'group') g.scope = 'group';
      if (m.verified) g.verified = true;
      if ((m.confidence || (isPersonaKind(m.kind) ? 'guess' : 'said')) === 'said') g.confidence = 'said';
      if (m.conversationId && !g.sources.includes(m.conversationId)) g.sources.push(m.conversationId);
      if (m.source === 'overheard') g.heardFrom = g.heardFrom || m.from; else g.direct = true;
      groups.set(key, g);
    }
  }
  return [...groups.values()].map((g) => ({ ...g, createdAt: Number.isFinite(g.createdAt) ? g.createdAt : null, heardFrom: g.direct ? null : g.heardFrom, holders: g.copies.map((c) => c.comp) }))
    .sort((a, b) => Math.max(b.ts, b.editedAt) - Math.max(a.ts, a.editedAt));
}

export const CATEGORIES = [
  ['all', 'All'], ['people', 'People'], ['likes', 'Likes and style'], ['facts', 'About you'], ['coming', 'Coming up'], ['past', 'Experiences'], ['goals', 'Goals'], ['together', 'Together'],
];
export function categoryOf(g, now = Date.now()) {
  if (g.kind === 'event') return g.at && g.at >= now - DAY ? 'coming' : 'past';
  return { activity: 'together', relationship: 'people', goal: 'goals', fact: 'facts' }[g.kind] || 'likes';
}
export function filterMemories(groups, { who = 'all', what = 'all', query = '' } = {}, now = Date.now()) {
  const q = query.trim().toLowerCase();
  return groups.filter((g) => (who === 'all' || (who === 'group' ? g.scope === 'group' : g.holders.includes(who))) && (what === 'all' || categoryOf(g, now) === what) && (!q || g.text.toLowerCase().includes(q)));
}

const editCopies = (s, g, fn, chose = false) => {
  const memories = { ...s.memories };
  for (const { comp, id } of g.copies) memories[comp] = (memories[comp] || []).map((m) => { if (m.id !== id) return m; const x = fn(m); return { ...x, textAt: textTime(m), mineAt: x.editedAt || Date.now(), auto: undefined, ...(x.text !== m.text || (x.verified && !m.verified) ? { textAt: Math.max(x.editedAt || Date.now(), textTime(m) + 1) } : {}), ...(chose ? { scopeAt: Math.max(x.editedAt || Date.now(), (m.scopeAt || 0) + 1) } : {}) }; });      // the person did this
  return { ...s, memories };
};
const without = (s, copies) => {
  const memories = { ...s.memories };
  for (const { comp, id } of copies) memories[comp] = (memories[comp] || []).filter((m) => m.id !== id);
  return { ...s, memories, removed: forgetIds(s.removed, copies.map((c) => c.id)) };
};
// Taking a rule back is itself remembered, so another device can't restore it.
const lift = (s, text) => { const ids = blocksFor(s.memoryRules, text); return ids.length ? { ...s, memoryRules: dropBlocks(s.memoryRules, ids), removed: forgetIds(s.removed, ids) } : { ...s, memoryRules: rulesOf(s.memoryRules) }; };

export const confirmMemory = (s, g, now = Date.now()) => editCopies(s, g, (m) => ({ ...m, verified: true, confidence: 'said', editedAt: now }));

export function correctMemory(s, g, { text, kind = g.kind, at = g.at, why = 'corrected' }, now = Date.now()) {
  const next = String(text || '').trim().slice(0, 200);
  if (!next || neverKeep(next)) return s;
  const changed = next.toLowerCase() !== g.text.toLowerCase();
  let out = lift(s, next);                                            // what they write is allowed, whatever was said before
  if (changed) out = { ...out, memoryRules: addBlock(out.memoryRules, g.text, [], now, true, next) };
  const when = kind === 'event' ? at || null : null;
  return editCopies(out, g, (m) => ({ ...(changed ? revise(m, { text: next, sourceId: undefined, sourceTs: undefined }, why, now) : m), kind, at: when, ...(when !== m.at ? { followed: undefined } : {}), verified: true, confidence: 'said', editedAt: now + 1 }));
}

export function forgetMemory(s, g, { topic = '' } = {}, now = Date.now()) {
  // Anything worded nearly the same goes too, whoever holds it.
  const twins = Object.entries(s.memories || {}).flatMap(([comp, l]) => (l || []).filter((m) => m && sameThing(m.text, g.text)).map((m) => ({ comp, id: m.id })));
  let out = without(s, [...g.copies, ...twins]);
  for (const t of [g.text, ...(g.history || []).map((h) => h.text)]) out = { ...out, memoryRules: addBlock(out.memoryRules, t, [], now) };   // earlier versions too
  // Nor as an earlier version elsewhere, or inside an open question.
  const old = (t) => sameThing(t, g.text) || (g.history || []).some((h) => sameThing(t, h.text));
  out = { ...out, memories: Object.fromEntries(Object.entries(out.memories).map(([c, l]) => [c, (l || []).map((m) => (m.history?.some((h) => old(h.text)) ? { ...m, history: m.history.filter((h) => !old(h.text)), histAt: Math.max(now, (m.histAt || 0) + 1) } : m))])) };
  const asked = rulesOf(out.memoryRules).pending.filter((p) => old(p.text) || (p.vs && old(p.vs.text))).map((p) => p.id); if (asked.length) out = { ...out, removed: forgetIds(out.removed, asked), memoryRules: { ...out.memoryRules, pending: out.memoryRules.pending.filter((p) => !asked.includes(p.id)) } };
  return topic.trim() ? { ...out, memoryRules: addTopic(out.memoryRules, topic, now) } : out;
}

// who: 'everyone', or the ids who may use it, only in private with each of them.
export function setAudience(s, g, who, living, now = Date.now()) {
  const ids = who === 'everyone' ? living : living.filter((x) => who.includes(x));
  if (!ids.length) return s;
  let out = lift(s, g.text);
  const scope = who === 'everyone' ? 'group' : 'private';
  const src = (s.memories[g.copies[0].comp] || []).find((m) => m.id === g.copies[0].id);
  out = without(out, g.copies.filter((c) => !ids.includes(c.comp)));
  out = editCopies(out, { copies: g.copies.filter((c) => ids.includes(c.comp)) }, (m) => ({ ...m, scope, ...(m.done && scope === 'group' ? { doneScope: 'group' } : {}), editedAt: now + 1 }), true);
  for (const id of ids) if (!g.holders.includes(id)) out.memories = { ...out.memories, [id]: [{ ...src, id: makeMemory({ text: 'x' }).id, scope, scopeAt: now + 1, source: undefined, from: undefined, history: undefined, doneScope: undefined, editedAt: now + 1, mineAt: now + 1, auto: undefined }, ...(out.memories[id] || [])] };
  return who === 'everyone' ? out : { ...out, memoryRules: addBlock(out.memoryRules, g.text, ids, now) };
}

export function addMemory(s, { text, kind = 'fact', at = null }, who, living, now = Date.now()) {
  const t = String(text || '').trim(); if (!t || neverKeep(t)) return s;
  let out = lift(s, t); const ids = who === 'everyone' ? living : living.filter((x) => who.includes(x));
  const memories = { ...out.memories };
  for (const id of ids) memories[id] = [{ ...makeMemory({ text: t, kind, at: kind === 'event' ? at : null, ts: now, scope: who === 'everyone' ? 'group' : 'private' }), verified: true, confidence: 'said', editedAt: now + 1 }, ...(memories[id] || [])];
  out = { ...out, memories };
  return who === 'everyone' ? out : { ...out, memoryRules: addBlock(out.memoryRules, t, ids, now) };
}

// "Never remember anything about…". Says what it would also remove.
export const matchingTopic = (groups, topic) => groups.filter((g) => [g.text, ...(g.history || []).map((h) => h.text)].some((t) => aboutTopic(topic, t)));
export function blockTopic(s, topic, also = [], now = Date.now()) {
  const out = also.length ? without(s, also.flatMap((g) => g.copies)) : s;
  return { ...out, memoryRules: { ...addTopic(out.memoryRules, topic, now), pending: rulesOf(out.memoryRules).pending.filter((p) => !aboutTopic(topic, p.text)), since: Math.max(rulesOf(out.memoryRules).since, now) } };
}
export const unblockTopic = (s, id) => ({ ...s, memoryRules: { ...rulesOf(s.memoryRules), topics: rulesOf(s.memoryRules).topics.filter((t) => t.id !== id) }, removed: forgetIds(s.removed, [id]) });

// "Don't remember this" on one message: nothing is learned from it, and what
// was already learned from it is found and forgotten.
export function learnedFrom(memories, comps, msg, now = Date.now()) {
  return listMemories(memories, comps).filter((g) => !g.verified && (g.from?.id === msg.id || ( (g.sources.length ? g.sources.includes(msg.conversationId) : true) && g.ts >= (msg.ts || now) && said(msg.content, g.text))));
}
const said = (message, memory) => { const have = new Set(words(message)), want = words(memory); return want.length > 0 && want.filter((w) => have.has(w)).length / want.length >= 0.6; };

// Something sensitive that waited for an answer. `keep` files it as confirmed;
// otherwise it is treated like anything else the person asked to forget.
export function answerPending(s, id, keep, now = Date.now()) {
  const r = rulesOf(s.memoryRules), p = r.pending.find((x) => x.id === id && !x.vs); if (!p) return s;
  const out = { ...s, removed: forgetIds(s.removed, [id]), memoryRules: { ...r, pending: r.pending.filter((x) => x.id !== id) } };
  if (!keep) return { ...out, memoryRules: addBlock(out.memoryRules, p.text, [], now) };
  if (p.about === 'forgotten') return addMemory(out, p, p.scope === 'group' ? 'everyone' : p.for, p.for, now);      // their own words: the rule they made is taken back for them
  const { for: ids, about, askedAt, id: _, ...m } = p, memories = { ...out.memories };
  for (const c of ids) { const [mine] = admit(r, [m], c); if (mine) memories[c] = [{ ...makeMemory({ ...mine, ts: now }), verified: true, confidence: 'said', editedAt: now + 1 }, ...(memories[c] || [])]; }
  return { ...out, memories };
}

// Messages that still mention something, so the person can delete those as well.
// Forgetting never deletes messages, and deleting messages never forgets.
export function mentions(text, msgs) {
  const probe = { blocks: addBlock({}, text, [], Infinity).blocks };
  return (msgs || []).filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content && isWithheld(probe, m));
}

// Two versions of the same thing. The person says which:
//   changed  the new one is true now      wrong  the old one never was
//   old      the old one still holds      both   they don't exclude each other
export function answerConflict(s, id, choice, now = Date.now()) {
  const r = rulesOf(s.memoryRules), p = r.pending.find((x) => x.id === id && x.vs); if (!p) return s;
  const same = r.pending.filter((x) => x.vs && x.vs.text === p.vs.text && x.text === p.text).map((x) => x.id);      // one answer settles every copy of the question
  let out = { ...s, removed: forgetIds(s.removed, same), memoryRules: { ...r, pending: r.pending.filter((x) => !same.includes(x.id)) } };
  const mine = (m) => p.vs.ids.includes(m.id), each = (fn) => ({ ...out, memories: Object.fromEntries(Object.entries(out.memories).map(([c, l]) => [c, (l || []).map((m) => (mine(m) ? fn(m) : m))])) });
  if (choice === 'old') { out = each((m) => ({ ...m, verified: true, confidence: 'said', editedAt: now + 1, mineAt: now + 1 })); return { ...out, memoryRules: addBlock(out.memoryRules, p.text, [], now, true, p.vs.text) }; }
  if (choice === 'both') {
    out = each((m) => ({ ...m, verified: true, confidence: 'said', editedAt: now + 1, mineAt: now + 1 }));
    const { vs, for: ids, about, askedAt, id: _, change, ...m } = p, memories = { ...out.memories };
    for (const c of ids) memories[c] = [{ ...makeMemory({ ...m, ts: now }), verified: true, confidence: 'said', editedAt: now + 1 }, ...(memories[c] || [])];
    return { ...out, memories };
  }
  out = each((m) => ({ ...revise(m, { text: p.text, kind: p.kind || m.kind, at: p.at ?? m.at, sourceId: p.sourceId, sourceTs: p.sourceTs, scope: m.scopeAt ? m.scope : p.scope || m.scope }, choice === 'wrong' ? 'corrected' : 'changed', now), verified: true, confidence: 'said', mineAt: now + 1, auto: undefined }));
  const memories = { ...out.memories };                                    // whoever else heard it learns it too
  for (const c of p.for) if (!(memories[c] || []).some((m) => m.text === p.text)) memories[c] = [{ ...makeMemory({ ...p, ts: now }), verified: true, confidence: 'said', editedAt: now + 1 }, ...(memories[c] || [])];
  return { ...out, memories, memoryRules: addBlock(out.memoryRules, p.vs.text, [], now, true, p.text) };
}
export const clearHistory = (s, g, now = Date.now()) => editCopies(s, g, (m) => ({ ...m, history: undefined, histAt: now + 1, editedAt: now + 1 }));
