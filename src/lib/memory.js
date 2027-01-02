// Long-term memory: durable, salient facts about the user, extracted from
// conversation, persisted with the session (local + cloud), and injected into
// every companion's system prompt so they remember and follow up naturally —
// like a friend who actually remembers your life, not a chatbot with amnesia.

import { sameThing, words, namesIn, reveals } from './memoryrules.js';
import { mayBeOld } from './memorychange.js';
import { sensitive } from './subjects.js';
import { fieldOf } from './identity.js';
import { limitFor } from './limits.js';

export const MEMORY_KINDS = ['fact', 'preference', 'event', 'relationship', 'goal', 'emotion', 'trait', 'activity'];

// Two tracks. CORE = concrete things to recall ("has a dog named Biscuit").
// PERSONA = the lighter texture of who they are, built up from everyday small
// talk ("dry sense of humour", "lights up about basketball") so companions can
// relate like a friend who gets them. Capped separately so casual observations
// never crowd out important facts.
const CORE_KINDS = new Set(['fact', 'event', 'relationship', 'goal']);
const PERSONA_KINDS = new Set(['preference', 'emotion', 'trait']);
const CORE_CAP = 45;
const PERSONA_CAP = 45;
const ACTIVITY_CAP = 20;                          // things done together in the app
export const isPersonaKind = (k) => PERSONA_KINDS.has(k);
export const splitMemories = (memories = []) => ({
  core: (memories || []).filter((m) => m && !PERSONA_KINDS.has(m.kind) && m.kind !== 'activity'),
  together: (memories || []).filter((m) => m && m.kind === 'activity'),
  persona: (memories || []).filter((m) => m && PERSONA_KINDS.has(m.kind)),
});

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const keyOf = (m) => `${m.kind}:${norm(m.text)}`;
const rid = () => 'm_' + Math.random().toString(36).slice(2, 10);

// scope: 'private' = only usable in a private chat with the companion holding it
// (the default, so an unlabelled memory can't leak); 'group' = common knowledge.
export function makeMemory({ text, kind = 'fact', at = null, ts, source, from, scope = 'private', conversationId, confidence, sourceId, sourceTs } = {}) {
  const m = {
    id: rid(),
    text: String(text || '').slice(0, 200),
    kind: MEMORY_KINDS.includes(kind) ? kind : 'fact',
    at: Number.isFinite(at) ? at : null,
    ts: ts || nowMs(),
    scope,
    confidence: confidence || (PERSONA_KINDS.has(kind) ? 'guess' : 'said'),
  };
  m.createdAt = m.ts;
  if (conversationId) m.conversationId = conversationId;
  if (sourceId) { m.sourceId = sourceId; m.sourceTs = sourceTs || null; }   // the message it was learned from
  if (source) m.source = source;   // e.g. 'overheard'
  if (from) m.from = from;          // which companion shared it
  return m;
}

// Relative "when" for a memory, so companions can reference timing naturally.
export function relativeTime(ts, now = nowMs()) {
  if (!ts) return '';
  const d = Math.floor((now - ts) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d} days ago`;
  if (d < 14) return 'last week';
  if (d < 35) return `${Math.floor(d / 7)} weeks ago`;
  return 'a while back';
}

// Impressions a companion will share socially — never private facts/events.
const SHAREABLE = new Set(['preference', 'trait']);
export function gossipPick(memories = []) {
  const c = (memories || []).filter((m) => m && m.text && m.scope === 'group' && SHAREABLE.has(m.kind) && m.source !== 'overheard');
  return c.length ? c[Math.floor(Math.random() * c.length)] : null;
}
export function absorbOverheard(toMemories = [], item, fromName) {
  if (!item) return toMemories;
  const exists = (toMemories || []).some((m) => m.text && m.text.toLowerCase() === item.text.toLowerCase());
  if (exists) return toMemories;
  return mergeMemories(toMemories, [{ text: item.text, kind: item.kind, source: 'overheard', from: fromName, scope: 'group' }]);
}

// Date.now() is fine in the browser; guarded so this module is also unit-testable.
function nowMs() { try { return Date.now(); } catch (e) { return 0; } }

// Merge freshly extracted memories into the stored set: dedupe by kind+text,
// refresh the timestamp (and any newly-known date) on repeats, newest-first, cap.
export function mergeMemories(existing = [], incoming = []) {
  const byKey = new Map();
  // Held twice: the one the person confirmed stays.
  for (const m of existing) if (m && m.text && !(byKey.get(keyOf(m))?.verified && !m.verified)) byKey.set(keyOf(m), { ...m });
  for (const raw of incoming) {
    if (!raw || !raw.text) continue;
    const m = makeMemory(raw);
    if (raw.auto && raw.editedAt) { m.auto = true; m.mineAt = 0; m.editedAt = raw.editedAt; }      // life changed back: newer than the note of what used to be true, and never dated as the person's
    const k = keyOf(m);
    // What the person confirmed or corrected isn't reworded behind their back.
    const settled = !byKey.has(k) && [...byKey.values()].find((x) => x.verified && sameThing(x.text, m.text));
    if (settled) { settled.ts = m.ts; continue; }
    if (byKey.has(k)) {
      const prev = byKey.get(k);
      prev.ts = m.ts;
      if (m.at && !prev.at) prev.at = m.at;
      if (m.scope === 'group' && !prev.scopeAt) prev.scope = 'group';   // since said in front of everyone, unless they chose who may know
    } else {
      byKey.set(k, m);
    }
  }
  // Cap each track independently (newest-first) so a chatty stretch of small
  // talk can't evict hard facts, and vice versa.
  const all = [...byKey.values()].sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const cap = (list, n) => [...list.filter((m) => m.verified), ...list.filter((m) => !m.verified).slice(0, n)];   // never drop what they confirmed
  const core = cap(all.filter((m) => !PERSONA_KINDS.has(m.kind) && m.kind !== 'activity'), CORE_CAP);
  const together = cap(all.filter((m) => m.kind === 'activity'), ACTIVITY_CAP);
  const persona = cap(all.filter((m) => PERSONA_KINDS.has(m.kind)), PERSONA_CAP);
  return [...core, ...persona, ...together].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

// Event memories whose date has passed and that a companion hasn't followed up
// on yet — used to drive proactive "how did it go?" check-ins.
export function pendingFollowups(memories = [], now = nowMs()) {
  return (memories || []).filter((m) => m && m.kind === 'event' && m.at && m.at < now && !m.followed);
}

// Mark memories as followed up so companions don't raise the same event twice.
export function markFollowed(list = [], ids) {
  const set = new Set(Array.isArray(ids) ? ids : [ids]);
  return (list || []).map((m) => (set.has(m.id) ? { ...m, followed: true } : m));
}

// Something this companion and the person really did in the app. Counted, not
// repeated, and only ever known to the companion who was there.
export const DID = { focus: 'Did focus sessions together', call: 'Talked on voice calls', cowork: 'Worked side by side at the cowork station', gift: 'Made them a small gift' };
export function rememberDoing(list = [], what, now = nowMs()) {
  const text = DID[what]; if (!text) return list;
  const had = (list || []).find((m) => m.kind === 'activity' && m.text === text);
  if (had) return list.map((m) => (m === had ? { ...m, count: (m.count || 1) + 1, ts: now, auto: true, editedAt: now } : m));
  return [{ ...makeMemory({ text, kind: 'activity', ts: now, source: 'app', scope: 'private' }), count: 1 }, ...(list || [])];
}

const KIND_LABEL = { activity: 'Together', fact: 'About you', preference: 'Likes/dislikes', event: 'Events', relationship: 'People', goal: 'Goals', emotion: 'How you\'ve felt', trait: 'Who you are' };
export const memoryKindLabel = (k) => KIND_LABEL[k] || 'About you';

// The memories worth giving a companion for this moment, not all of them: what
// the talk is about, what's coming up, what was just learned, what matters most.
// An event long over is left out unless it comes up.
const DAY = 86400000, WEIGHT = { relationship: 2, goal: 1.5, event: 1, fact: 1 };
export function pickMemories(memories = [], about = '', now = nowMs(), max = { core: 14, persona: 9 }) {
  const topic = new Set(words(about)), fields = new Set(fieldOf(about)), names = new Set(namesIn(`so ${about}`).flatMap(words));
  const scored = (memories || []).filter((m) => m && m.text).map((m, i) => {
    const w = words(m.text), hit = w.filter((x) => topic.has(x)).length;
    const age = Math.max(0, now - (m.ts || 0)) / DAY, away = m.at ? (m.at - now) / DAY : null;
    const close = !hit && fields.size && fieldOf(m.text).some((f) => fields.has(f)) ? 2.5 : 0;      // the same subject in other words
    let s = hit * 4 + close + w.filter((x) => names.has(x)).length * 3 + (WEIGHT[m.kind] || 0.5) + (m.verified ? 1 : 0) + 2 / (1 + age / 14);
    if (away !== null) s += away >= 0 && away < 14 ? 4 : away < 0 && away > -14 && !m.followed ? 3 : 0;
    const over = m.kind === 'event' && (away !== null ? away < -30 : age > 90);
    // Something sensitive waits until it is the subject. Allergies always count, and what
    // they can't have does when it matters for the talk (limits.js).
    const limit = limitFor(m.text, about); if (limit) s += 6;
    const hold = !hit && !close && !!sensitive(m.text) && !/allerg|intoleran/i.test(m.text) && !limit;
    return { m, i, s, out: (over && !hit) || hold };
  }).filter((x) => !x.out);
  const top = (list, n) => list.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.m);
  return [...top(scored.filter((x) => !PERSONA_KINDS.has(x.m.kind) && x.m.kind !== 'activity'), max.core), ...top(scored.filter((x) => x.m.kind === 'activity'), 3), ...top(scored.filter((x) => PERSONA_KINDS.has(x.m.kind)), max.persona)];
}

// Which of them belong in this moment at all. Something unrelated isn't sent along just
// because there is room: it costs, and it gets brought up at the wrong time. How someone is
// (their humour, how they talk) always counts, and so does what is coming up or just was.
// `all`: they asked what is remembered. Nothing to go by yet, as in "hey": a few of the latest.
const NEAR = [
  /\b(?:eat|eats|food|hungry|dinner|lunch|breakfast|brunch|snack\w*|cook\w*|bak(?:e|es|ing)|recipe\w*|restaurant\w*|takeout|takeaway|meal\w*|grocer\w+|cuisine|sushi|ramen|pizza|pasta|tacos?|curry|noodles?|burgers?|salad|soup|cheese|chocolate|dessert|cake|spicy|seafood|meat|pork|beef|chicken|fish|cilantro|mushrooms?|olives|vegetarian|vegan|pescatarian|gluten|dairy|lactose|allerg\w+|thai|italian|mexican|indian food|korean food|chinese food|japanese food)\b/i,
  /\b(?:drink\w*|coffee|caf[eé]|latte\w*|espresso|tea|matcha|juice|wine|beer|cocktails?|bar|pub|barista)\b/i,
  /\b(?:pets?|dogs?|pupp(?:y|ies)|cats?|kittens?|rabbit|hamster|horse|parrot|vet|walkies|leash|aquarium)\b/i,
  /\b(?:works?|working|job|boss|shifts?|office|career|coworkers?|colleagues?|clients?|interview|resume|salary|promotion)\b/i,
  /\b(?:stud(?:y|ies|ying)|school|college|university|exams?|classes|homework|professor|degree|thesis|student)\b/i,
  /\b(?:music|songs?|albums?|bands?|guitar|piano|violin|drums|concerts?|playlists?|sing\w*)\b/i,
  /\b(?:movies?|films?|shows?|series|netflix|watch\w*|cinema|anime|documentar\w+)\b/i,
  /\b(?:books?|read(?:s|ing)?|novels?|author|library|poetry|writing)\b/i,
  /\b(?:games?|gaming|chess|board games|minecraft|playstation|xbox|nintendo)\b/i,
  /\b(?:run(?:s|ning)?|gym|workout|exercise|yoga|hik(?:e|es|ing)|swim\w*|marathon|training|cycling|football|soccer|basketball|tennis|sports?)\b/i,
  /\b(?:lives?|living|moved|moving|town|city|neighbou?rhood|apartment|house|weekend|nearby|local|visit\w*|trip|travel\w*|flight|vacation|holiday)\b/i,
  /\b(?:sister|brother|mom|mum|mother|dad|father|parents?|family|son|daughter|kids?|wife|husband|partner|boyfriend|girlfriend|married|engaged|wedding|friends?|cousin|aunt|uncle)\b/i,
  /\b(?:birthday|present|gift|celebrat\w+)\b/i,
];
const subjects = (t) => new Set([...fieldOf(t), ...NEAR.flatMap((r, i) => (r.test(String(t || '')) ? [i] : []))]);
export function relevant(memories = [], about = '', { all = false, now = nowMs(), few = 5 } = {}) {
  const list = (memories || []).filter((m) => m?.text); if (all) return list;
  const topic = new Set(words(about)), near = subjects(about), fits = (m) => words(m.text).some((w) => topic.has(w)) || [...subjects(m.text)].some((x) => near.has(x));
  const always = (m) => m.kind === 'trait' || m.kind === 'emotion' || m.kind === 'activity' || /allerg|intoleran/i.test(m.text) || (!!m.at && m.at > now - 14 * DAY && m.at < now + 14 * DAY && !(m.at < now && m.followed));
  const keep = new Set(list.filter((m) => always(m) || fits(m) || limitFor(m.text, about)));
  if (!near.size && topic.size < 2) for (const m of list.filter((x) => !keep.has(x)).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, few)) keep.add(m);
  return list.filter((m) => keep.has(m));
}

// System-prompt block, in two sections: concrete recall + a personality read.
// Concise; flags past-dated events for follow-up. Never tells the model to
// recite it — companions should just *know* these and relate accordingly.
export function memoryBlock(memories = [], name = 'them', now = nowMs(), about = '', lately = []) {
  const { core, persona, together } = splitMemories(pickMemories(memories, about, now));
  if (!core.length && !persona.length && !together.length) return '';
  const fmtDate = (t) => { try { return new Date(t).toLocaleDateString(); } catch (e) { return ''; } };
  // `lately`: this companion's own last replies. Knowing something shouldn't turn into
  // repeating it. They still have it, for when they are asked.
  const again = (m) => (lately.some((t) => reveals(m.text, t)) ? ' (you brought this up a moment ago; not again unless they do)' : '');
  const coreLine = (m) => {
    let line = `- ${m.text}`;
    if (m.kind === 'event' && m.at) {
      line += m.at < now
        ? ` (this was around ${fmtDate(m.at)} — if it fits, naturally ask how it went)`
        : ` (coming up around ${fmtDate(m.at)} — you're a little excited for them, count it down if it fits)`;
    } else {
      const rel = relativeTime(m.ts, now);
      if (rel) line += ` (you learned this ${rel})`;
    }
    const was = m.history?.find((h) => h.why === 'changed'); if (was) line += ` (this changed; before: "${was.text}")`;
    if (m.done) line += ' (they did it)';
    else if (mayBeOld(m, now)) line += ' (heard long ago, it may have changed; don\'t state it as current)';
    if (m.confidence === 'guess' && !m.verified) line += ' (you\'re not certain of this)';
    if (m.source === 'overheard' && m.from) line += ` (you actually heard this from ${m.from}, not ${name} directly)`;
    if (limitFor(m.text, about)) line += ' (keep to this in anything you suggest, without making a point of it)';
    return line + again(m);
  };
  const personaLine = (m) => `- ${m.text}${m.source === 'overheard' && m.from ? ` (${m.from} mentioned this about ${name})` : ''}${again(m)}`;
  let out = '';
  if (core.length) {
    out += `\nWHAT YOU REMEMBER ABOUT ${name}: things they've shared before. Weave them in naturally when relevant, like a close friend would — never recite this list or say "my notes say"; just know it.\n${core.map(coreLine).join('\n')}`;
  }
  if (together.length) out += `\nWHAT YOU TWO HAVE DONE IN THE APP (these really happened): ${together.map((m) => `${m.text}${m.count > 1 ? `, ${m.count} times` : ''}, last ${relativeTime(m.ts, now) || 'recently'}`).join('; ')}.`;
  if (persona.length) {
    out += `\nYOUR SENSE OF WHO ${name} IS: the texture of their personality — humour, interests, communication style, values, moods — picked up from how they talk (or overheard from another companion). Use it to genuinely get them: match their energy, share their references, read between the lines. Don't state these observations back to them.\n${persona.map(personaLine).join('\n')}`;
  }
  return out;
}
