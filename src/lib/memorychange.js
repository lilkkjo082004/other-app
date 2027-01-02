// When something new doesn't fit what is already remembered. Three cases:
//   changed   life moved on ("moved to Leeds", "works mornings now")
//   conflict  both can't be true, or it isn't clear which is
//   done      a goal was reached
// Local rules, no AI. Something the person confirmed is never replaced here: it
// becomes a question for them (Memory Center). When in doubt, it asks.
import { aboutTopic, blocksFor, askId, textTime, words, sameThing, addBlock, allowed, reviewOn, rulesOf, ruleId, memoryOn, isGone, tooClose } from './memoryrules.js';
import { neverKeep, sensitive } from './subjects.js';
import { riskNote } from './crisis.js';

const low = (t) => String(t || '').toLowerCase().replace(/[’]/g, "'").trim().replace(/[.!]+$/, '');
const CUE = /\b(?:now|no longer|not anymore|any ?more|used to|moved|moving|switched|changed|started|starting|new|quit|left|became|recently|just|since|these days|stopped|became|got (?:a|into|married|engaged|divorced))\b/;
const DONE = /\b(?:finished|completed|passed|achieved|reached|ran|graduated|published|launched|did it|done with|won|got (?:the|her|his|their|a) (?:degree|licen[cs]e|certificate|job))\b/;
// [name, how it is said, can it change over time?] Group 1 is the value; what
// stands before the match is who it is about.
const SLOTS = [
  ['place', /\b(?:lives?|living|moved|relocated|moving|based)(?: now)? (?:in|to|near)\s+(.+)$/, true],
  ['role', /\b(?:works?|working|(?:started|got|has) (?:an? )?(?:new )?job|started|new job)(?: now)? as (?:an? )?(.+)$/, true],
  ['workplace', /\b(?:works?|working|(?:started|got|has) (?:an? )?(?:new )?job|started|new job)(?: now)? (?:at|for)\s+(.+)$/, true],
  ['hours', /\bworks?(?: now)? (?:the )?(nights?|mornings?|days|evenings?|weekends?|part[- ]time|full[- ]time|remotely|from home)\b/, true],
  ['status', /\b(single|married|engaged|divorced|widowed|separated)\b/, true],
  ['age', /\b(?:is|turned|turns) (\d{1,3})\b(?! (?:minutes|hours|miles|km|cats|dogs))/, true],
  ['study', /\b(?:studies|studying|majoring in)\s+(.+)$/, true],
  ['birthday', /\bbirthday(?: is)?(?: on)? (.+)$/, false],
  ['birthplace', /\b(?:born|grew up) in\s+(.+)$/, false],
];
const KIND_OF = /\bhas an? ([\p{L}-]+) (?:named|called) ([\p{L}-]+)/u;
const FAVORITE = /^favou?rite (.+?) (?:is|are) (.+)$/;
const NUMBERS = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b/g;
const PLUS = /\b(?:likes?|loves?|enjoys?|adores?|prefers?|is into|fan of)\b/, MINUS = /\b(?:hates?|dislikes?|can't stand|doesn't (?:like|enjoy)|no longer (?:likes?|loves?|enjoys?)|stopped (?:liking|enjoying)|is over)\b/;
const NOT = /\b(?:not|never|isn't|doesn't|no longer|can't|won't|stopped)\b/;
const digits = (t) => (t.match(/\d+/g) || []).join();
const same = (a, b) => { if (digits(a) && digits(b) && digits(a) !== digits(b)) return false; const p = words(a), q = words(b), n = p.filter((x) => q.includes(x)).length; return n > 0 && n === Math.min(p.length, q.length); };   // equal, or one just says more

export function slotOf(text) {
  const t = low(text);
  for (const [name, re, moves] of SLOTS) { const m = t.match(re); if (m) return { name, value: m[1].replace(/\b(?:now|these days|recently|since .*)$/, '').trim(), about: words(t.slice(0, m.index)).filter((w) => !/^(?:is|was|ha|has|now|recently|recent|just|new|got|started)$/.test(w)).sort().join(' '), moves }; }
  return null;
}
// How a new statement relates to an older one: null when they can both stand.
export function relation(next, old) {
  const a = low(next.text), b = low(old.text);
  if (!a || !b || a === b) return null;
  if (old.kind === 'goal' && !old.done && DONE.test(a)) { const w = words(b.replace(/\b(?:training|working|trying|hoping|planning|learning|wants?|saving)\b(?: (?:for|to|on|toward))?/g, '')), n = words(a); if (w.length && w.filter((x) => n.includes(x)).length / w.length >= 0.5) return 'done'; }
  const x = slotOf(a), y = slotOf(b);
  if (x && y && x.name === y.name && x.about === y.about) {
    if (same(x.value, y.value)) return null;
    if (x.name === 'age') return Number(x.value) === Number(y.value) + 1 ? 'changed' : 'conflict';
    return x.moves && CUE.test(a) ? 'changed' : 'conflict';
  }
  const fa = a.match(FAVORITE), fb = b.match(FAVORITE); if (fa && fb) return words(fa[1]).sort().join() !== words(fb[1]).sort().join() || same(fa[2], fb[2]) ? null : CUE.test(a) ? 'changed' : 'conflict';
  const p = a.match(KIND_OF), q = b.match(KIND_OF); if (p && q && p[2] === q[2] && p[1] !== q[1]) return 'conflict';
  const bare = (t) => t.replace(PLUS, '').replace(MINUS, '').replace(NOT, '');
  if ((PLUS.test(a) && !MINUS.test(a) && MINUS.test(b)) || (MINUS.test(a) && PLUS.test(b) && !MINUS.test(b))) return sameThing(bare(a), bare(b)) ? (CUE.test(a) ? 'changed' : 'conflict') : null;
  if (NOT.test(a) !== NOT.test(b) && sameThing(bare(a), bare(b)) && words(bare(a)).length) return CUE.test(a) || /no longer|stopped/.test(a) ? 'changed' : 'conflict';
  const na = a.match(NUMBERS), nb = b.match(NUMBERS); if (na && nb && na.join() !== nb.join() && words(a.replace(NUMBERS, '')).sort().join() === words(b.replace(NUMBERS, '')).sort().join() && words(a.replace(NUMBERS, '')).length) return CUE.test(a) ? 'changed' : 'conflict';
  if (next.kind === 'event' && old.kind === 'event' && next.at && old.at && Math.abs(next.at - old.at) > 864e5 && sameThing(a, b) && old.at > Date.now() - 864e5) return 'changed';
  return null;
}

// Outdated isn't the same as wrong: something that usually changes, heard long
// ago and never confirmed since.
export const mayBeOld = (m, now = Date.now()) => !m.done && m.kind !== 'event' && !!slotOf(m.text)?.moves && now - Math.max(m.ts || 0, m.editedAt || 0) > 300 * 864e5;

// A new version of a memory. What it said before stays with it, for the person:
// 'changed' was true once, 'corrected' never was.
export const KEEP_VERSIONS = 20;
export const revise = (m, next, why, now = Date.now()) => ({ ...m, ...next, text: next.text, history: [{ text: m.text, until: now, why, scope: m.scope }, ...(m.history || [])].slice(0, KEEP_VERSIONS), textAt: now + 1, editedAt: now + 1 });

// Sort new findings against what these companions already hold.
// `found`: with `change` (life moved on), `fix` (the old one was never true) and `instead`
// (the exact old wording) where the message said so.
// `s`: { memories, memoryRules }. Returns the new s and what is left to add.
export function settle(s, found, ids, now = Date.now()) {
  let memories = { ...s.memories }, rules = rulesOf(s.memoryRules); const keep = [];
  if (!memoryOn(rules)) return { ...s, keep };
  for (const one of found) {
    const f = { ...one };
    if (neverKeep(f.text) || tooClose(f.text)) continue;                        // secrets, and anything about someone being in danger
    // Life can change back ("works nights again"): news outranks the note of what used to be true.
    if (!ids.some((id) => allowed(rules, f, id))) { const back = { ...f, auto: true, editedAt: now + 1 }; if (!(f.change || f.fix || CUE.test(low(f.text)) || /\bagain\b/.test(low(f.text))) || f.confidence === 'guess' || !ids.some((id) => allowed(rules, back, id))) continue; f.auto = true; f.editedAt = now + 1; }
    if (sensitive(f.text) && ids.every((id) => (memories[id] || []).some((m) => m.verified && sameThing(m.text, f.text)))) continue;      // already approved
    const olds = ids.flatMap((id) => (memories[id] || []).map((m) => ({ id, m, how: f.instead && low(f.instead) === low(m.text) ? 'changed' : relation(f, m) })).filter((x) => x.how));
    if (!olds.length) { keep.push(f); continue; }
    const how = olds.some((x) => x.how === 'conflict') ? 'conflict' : olds[0].how, sure = olds.some((x) => x.m.verified), old = olds.find((x) => x.how === how).m;
    if (how === 'done') { memories = put(memories, olds, (m) => ({ ...m, done: now, doneScope: f.scope || 'private', textAt: textTime(m), editedAt: now + 1 })); keep.push(f); continue; }
    const asked = rules.pending.find((p) => p.vs && sameThing(p.text, f.text));
    const again = asked && f.confidence !== 'guess' && (f.sourceId && asked.sourceId ? f.sourceId !== asked.sourceId : f.ts !== asked.ts);                                  // said a second time
    if (!sure && !(reviewOn(rules) && sensitive(f.text)) && f.confidence !== 'guess' && ((how === 'changed') || f.change || f.fix || again)) {
      memories = put(memories, olds, (m) => ({ ...revise(m, { text: f.text, kind: f.kind || m.kind, at: f.at ?? m.at, scope: m.scopeAt ? m.scope : f.scope || m.scope, conversationId: f.conversationId, sourceId: f.sourceId, sourceTs: f.sourceTs, confidence: f.confidence || 'said', ts: now }, f.fix ? 'corrected' : 'changed', now), auto: true, mineAt: 0 }));
      rules = addBlock(rules, old.text, [], now, true, f.text, { was: true, only: f.scope === 'private' ? ids : null });
      keep.push(f);                                                                                          // for anyone who heard it and had no earlier version
      if (asked) rules = { ...rules, pending: rules.pending.filter((p) => p !== asked) };
    } else if (!asked) rules = { ...rules, pending: [...rules.pending, { ...f, id: askId(old.text, f), at: f.at || null, ts: f.ts || now, askedAt: now, about: 'conflict', for: ids, vs: { text: old.text, sure, ts: old.ts, ids: olds.map((x) => x.m.id), by: Object.fromEntries(olds.map((x) => [x.id, { text: x.m.text, scope: x.m.scope }])) } }] };
  }
  return { ...s, memories, memoryRules: rules, keep };
}
// Another device learned it afresh, as a memory of its own, not knowing the person had
// confirmed something it doesn't fit with. Theirs stays; the new one becomes a question.
export function relearned(memories, rules, removed, sides) {
  const held = sides.map((s) => new Map(Object.entries(s || {}).map(([c, l]) => [c, new Set((l || []).map((m) => m?.id))]))), said = (m) => m.mineAt || m.editedAt || m.ts || 0, asks = new Map(), drop = new Map(), answered = isGone(removed);
  for (const [c, list] of Object.entries(memories)) {
    const sure = (list || []).filter((m) => m.verified); if (!sure.length) continue;
    for (const m of list) {
      if (m.verified || m.mineAt || held.every((h) => h.get(c)?.has(m.id))) continue;
      const mine = sure.find((o) => (m.ts || 0) > said(o) && /^(?:changed|conflict)$/.test(relation(m, o) || '')); if (!mine) continue;
      drop.set(m.id, c); const id = `q_${mine.id}_${m.id}`, k = `${mine.text}|${m.text}`.toLowerCase(), q = asks.get(k) || { ids: [], for: [], vs: [], by: {}, m, mine };
      asks.set(k, { ...q, ids: [...q.ids, id], for: [...q.for, c].sort(), vs: [...q.vs, mine.id].sort(), by: { ...q.by, [c]: { text: mine.text, scope: mine.scope } } });
    }
  }
  if (!drop.size) return { memories, memoryRules: rules, removed };
  const r = rulesOf(rules), more = [...asks.values()].filter((q) => !q.ids.some((x) => answered.has(x)) && !r.pending.some((p) => p.vs && sameThing(p.text, q.m.text))).map((q) => ({ text: q.m.text, kind: q.m.kind, at: q.m.at || null, scope: q.m.scope || 'private', conversationId: q.m.conversationId, sourceId: q.m.sourceId, sourceTs: q.m.sourceTs, confidence: q.m.confidence || 'said', ts: q.m.ts, id: q.ids.sort()[0], askedAt: q.m.ts, about: 'conflict', for: q.for, vs: { text: q.mine.text, sure: true, ts: q.mine.ts, ids: q.vs, by: q.by } }));
  return { memories: Object.fromEntries(Object.entries(memories).map(([c, l]) => [c, (l || []).filter((m) => !(drop.has(m.id) && drop.get(m.id) === c))])), memoryRules: more.length ? { ...r, pending: [...r.pending, ...more] } : rules, removed };      // its id isn't listed as removed: the person may have edited it elsewhere since
}
// Corrected on one device after it was forgotten on another, which that device hadn't
// heard yet. The forgetting stands, and nothing comes back by itself; but the person's
// own later words aren't thrown away either. They are asked, once, on their devices only.
export function lostEdits(rules, removed, sides) {
  const r = rulesOf(rules), gone = isGone(removed), asks = new Map();
  for (const side of sides) for (const [c, list] of Object.entries(side || {})) for (const m of list || []) {
    if (!m?.verified || !gone.has(m.id) || !m.history?.length) continue;
    const at = textTime(m), forgot = r.blocks.some((b) => !b.fix && !(b.allow || []).length && b.at < at && [m.text, ...m.history.map((h) => h.text)].some((t) => blocksFor({ blocks: [b] }, t).length)); if (!forgot || at !== (m.mineAt || 0)) continue;
    const id = `q_f${m.text.length}_${at}`; if (gone.has(id) || r.pending.some((p) => p.id === id) || r.topics.some((t) => aboutTopic(t.text, m.text))) continue;
    const q = asks.get(id) || { id, text: m.text, kind: m.kind, at: m.at || null, scope: 'group', ts: m.ts, confidence: 'said', askedAt: at, about: 'forgotten', for: [] };
    asks.set(id, { ...q, scope: m.scope === 'group' && q.scope === 'group' ? 'group' : 'private', for: [...new Set([...q.for, c])].sort() });
  }
  return [...asks.values()].filter((q) => !neverKeep(q.text) && !riskNote(q.text));
}
function put(memories, olds, fn) { const out = { ...memories }; for (const { id, m } of olds) out[id] = (out[id] || []).map((x) => (x.id === m.id ? fn(x) : x)); return out; }

// The message something was learned from, if one clearly matches.
const PLAIN = new Set(words('work job live home day week time year friend family people place start plan like move school today life'));
export function sourceOf(f, msgs) {
  const want = words(f.text); let best = null, score = 0, tells = false;
  for (const m of msgs || []) { if (m.role !== 'user') continue; const have = words(m.content), hit = want.filter((w) => have.includes(w)); if (hit.length && hit.length >= score) { score = hit.length; best = m; tells = hit.some((w) => !PLAIN.has(w)); } }
  return best && score / want.length >= 0.34 && (score > 1 || tells) ? { ...f, sourceId: best.id, sourceTs: best.ts } : f;      // one everyday word in common proves nothing
}
