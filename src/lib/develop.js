// How a companion slowly develops with one person. Local rules, no AI.
//
// Who they are (identity.js) is never rewritten by this. Development only adds to it:
//   - a subject that keeps coming up, or something done together, on at least three different days
//   - a way of talking the person has asked for, on at least two different days
// One long talk, a mood or a reload therefore changes nothing, and there is a fixed most
// of each. What is stored is which subject or wish and on which days, never any words.
//
//   comp.dev   what was seen: { from, days: { key: { g: [day], p: [day] } } }   g group, p private
//   comp.grow  what the person decided: { off, from, drop: { key: day }, skip: [key|day] }   (customize())
//
// Something that only came up in private never shows in the group.
import { fieldOf, bornAs } from './identity.js';
import { sensitive } from './subjects.js';
import { dmId, GROUP } from './conversations.js';
import { readTurn } from './turn.js';
import { grim } from './grim.js';
import { mayMentionPast, offLimits, rulesOf, tooClose } from './memoryrules.js';

export const PICK_DAYS = 3, ASK_DAYS = 2, MOST_PICKED = 2, KEEP_DAYS = 8;
// Hard feelings are never something to take a liking to.
const NEVER = new Set(['feelings and rest']);
// Nor is a subject that comes up with a loss, a hurt, tears or a dislike: "the tree where we buried
// the dog", "I hate gardening". It may say no too often ("I'd kill for that soup"), which only makes
// a liking slower. It decides nothing else and says nothing about danger.
const ONE = '(?:me|us|him|her|them|my \\w+|our \\w+|(?:the|a) (?:baby|dog|cat|puppy|kitten|kids?))';
const HARD = new RegExp(`\\b(?:${[
  'ashes', 'grave(?:s|yard|side)?', 'cemetery', 'funeral', 'buried', 'mourn\\w*', 'grie(?:f|ve|ving)', 'in memory of', 'passed away', 'late (?:mum|mom|dad|father|mother|husband|wife|brother|sister)', `(?:lost|losing|lose|miss|missing) ${ONE}`, `(?:left|leaving|dumped|cheated on|broke up with|walked out on) ${ONE}`, 'broke up', 'break ?up', 'divorc\\w*',
  'attack(?:ed|er|s)?', 'mugged', 'robbed', 'scream(?:s|ed|ing)? at', 'yell(?:s|ed|ing)? at', 'shout(?:s|ed|ing)? at', 'bull(?:y|ied|ying|ies)', 'scared', 'afraid', 'terrified', 'nightmares?', 'crash(?:ed)?', 'accident', 'collapsed', 'injur\\w+', 'ambulance',
  'cr(?:y|ied|ies|ying)', 'in tears', 'sobb\\w+', 'heartbr\\w+', 'miserable', 'awful', 'horrible', 'worst', 'ruined',
  'hat(?:e|es|ed|ing)', "can't stand", 'cannot stand', 'dislike\\w*', 'despise\\w*', "(?:don't|do not|doesn't|didn't|never) (?:really |even |much )?(?:like|liked|enjoy|enjoyed|care for|care about)", '(?:sick|tired) of', 'fed up with',
].join('|')})\\b`);
// Things done together in the app (memory.js, DID).
const DONE = { focus: 'focus sessions', cowork: 'working side by side', call: 'voice calls' };
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Wishes about how this companion talks. [key, its opposite, how it is asked, what it leads to, how the profile says it]
const YOURS = '(?:replies|answers|messages|texts|responses)';
const WISHES = [
  ['length:shorter', 'length:longer', new RegExp(`\\bshorter (?:${YOURS}|please)|\\bkeep (?:it|your ${YOURS}|them) (?:short|brief)|\\bbe (?:brief|concise|briefer)\\b|\\byour ${YOURS} are (?:too|so|really) long|\\byou (?:write|talk|say) too much`), 'a little shorter than you usually would', 'Shorter replies'],
  ['length:longer', 'length:shorter', new RegExp(`\\b(?:longer|more detailed|fuller) ${YOURS}|\\bgo into more detail|\\byou can (?:say|write) more\\b|\\byour ${YOURS} are (?:too|so|really) short`), 'a little more fully than you usually would', 'Fuller replies'],
  ['direct:blunter', 'direct:softer', /\b(?:be|more) (?:more )?(?:direct|blunt|straight)(?: with me)?\b|\bdon't sugar ?coat|\bstop beating around the bush/, 'a little more directly than you usually would', 'More direct'],
  ['direct:softer', 'direct:blunter', /\bbe (?:a (?:bit|little) )?(?:more gentle|gentler|softer|nicer|kinder)\b|\byou(?:'re| are) (?:too|so|being (?:too |so )?)(?:harsh|blunt|mean)\b|\bgo easy on me\b/, 'a little more gently than you usually would', 'Gentler'],
  ['humor:more', 'humor:less', /\bi (?:like|love) (?:it when you joke|your (?:jokes|humou?r))|\bkeep (?:up )?the jokes|\bmore jokes\b/, 'with a little more humor than you usually would', 'More jokes'],
  ['humor:less', 'humor:more', /\b(?:fewer|less|enough|stop)(?: with)?(?: the)? (?:jokes|joking)\b|\byou joke too much/, 'with a little less joking than you usually would', 'Fewer jokes'],
  ['ask:fewer', null, /\b(?:stop asking|fewer|enough|too many|so many)(?: me)?(?: with)?(?: the| so many| all (?:the|these))? questions\b/, 'with fewer questions than you usually would', 'Fewer questions'],
];
const NOT = /\b(?:don't|do not|not|never|no need to)(?: \w+){0,2} $/;
export const wishesIn = (text) => { const t = String(text || '').toLowerCase().replace(/[’]/g, "'"); return WISHES.filter(([, , re]) => { const m = re.exec(t); return m && !NOT.test(t.slice(0, m.index)); }).map((w) => w[0]); };

// What one message says about subjects and wishes. Nothing from a hard, unclear or
// sensitive moment, or from one that reads like danger.
export function signsIn(text) {
  const t = String(text || ''), turn = readTurn(t);
  if (!t.trim() || ['crisis', 'heavy', 'mixed', 'both', 'listen'].includes(turn.kind) || turn.unsure === 'tone' || sensitive(t) || tooClose(t)) return [];
  const low = t.toLowerCase().replace(/[’‘`´]/g, "'"), hard = HARD.test(low) || grim(t);
  return [...(hard ? [] : turn.fields).filter((f) => !NEVER.has(f)).map((f) => `i:${f}`), ...wishesIn(t).map((w) => `w:${w}`)];
}

const from = (c) => c?.grow?.from || 0, seen = (c) => ((c?.dev?.from || 0) === from(c) ? c?.dev?.days || {} : {});
const keep = (k, l) => { const s = [...new Set(l)].sort(); return k.startsWith('w:') ? s.slice(-KEEP_DAYS) : s.slice(0, KEEP_DAYS); };      // a subject settles; for a wish the latest counts
export const learnsFrom = (comp) => !!comp && comp.status !== 'deleted' && !comp.grow?.off;
// The companion after one more day on which these came up. The same object if nothing is new.
export function observe(comp, keys, scope = 'private', now = Date.now()) {
  if (!learnsFrom(comp) || !keys?.length) return comp;
  const s = scope === 'group' ? 'g' : 'p', day = dayKey(now), days = { ...seen(comp) }; let fresh = false;
  for (const k of keys) { const had = days[k]?.[s] || [], next = keep(k, [...had, day]); if (next.length === had.length && next.every((x, i) => x === had[i])) continue; days[k] = { ...days[k], [s]: next }; fresh = true; }
  return fresh ? { ...comp, dev: { from: from(comp), days: Object.fromEntries(Object.keys(days).sort().map((k) => [k, days[k]])) } } : comp;
}
// A message in a chat this companion answered. 'talk' counts the days they spoke at all.
export const observeTalk = (comp, text, scope, now = Date.now()) => observe(comp, ['talk', ...signsIn(text)], scope, now);

export const observeDoing = (comp, what, now = Date.now()) => (DONE[what] ? observe(comp, [`a:${what}`], 'private', now) : comp);
// "Don't remember this message": that day no longer counts for what was in it.
export function skipSigns(comp, text, ts = Date.now()) {
  const day = dayKey(ts), had = comp?.grow?.skip || [], more = signsIn(text).map((k) => `${k}|${day}`).filter((x) => { const k = x.slice(0, x.lastIndexOf('|')), e = seen(comp)[k]; return e && [...(e.g || []), ...(e.p || [])].includes(day) && !had.includes(x); });
  return more.length ? { grow: { ...comp.grow, skip: [...had, ...more].slice(-60) } } : null;
}

// What counts now. `mode` 'group' leaves out whatever came up only in private.
export function grownOf(comp, mode = 'private') {
  if (!comp || comp.grow?.off) return { picked: [], shared: [], wishes: [] };
  const all = seen(comp), drop = comp.grow?.drop || {}, skip = new Set(comp.grow?.skip || []), daysOf = (k) => { const e = all[k] || {}; return keep(k, [...(e.g || []), ...(mode === 'group' ? [] : e.p || [])]).filter((d) => (!drop[k] || d > drop[k]) && !skip.has(`${k}|${d}`)); };
  const born = bornAs(comp).interests, chosen = comp.tune?.interests?.length ? comp.tune.interests : born;
  const subjects = Object.keys(all).filter((k) => k.startsWith('i:')).map((k) => ({ key: k, what: k.slice(2), days: daysOf(k) })).filter((x) => x.days.length >= PICK_DAYS && !NEVER.has(x.what)).sort((a, b) => b.days.length - a.days.length || (a.days[PICK_DAYS - 1] < b.days[PICK_DAYS - 1] ? -1 : a.days[PICK_DAYS - 1] > b.days[PICK_DAYS - 1] ? 1 : a.key < b.key ? -1 : 1));
  const doing = Object.keys(DONE).map((k) => ({ key: `a:${k}`, what: DONE[k], days: daysOf(`a:${k}`) })).filter((x) => x.days.length >= PICK_DAYS).sort((a, b) => b.days.length - a.days.length);
  const wishes = WISHES.map(([w, other, , how, label]) => ({ key: `w:${w}`, what: w, how, label, days: daysOf(`w:${w}`), other: other ? daysOf(`w:${other}`) : [] }))
    .filter((w) => w.days.length >= ASK_DAYS && !(w.other.length && w.other.at(-1) >= w.days.at(-1)))                       // asked the other way since: neither
    .filter((w) => { const [dim, v] = w.what.split(':'); return !comp.tune?.[dim] && !(w.what === 'humor:more' && comp.bounds?.noTeasing) && !(v === 'fewer' && comp.bounds?.fewQuestions); })      // what they set by hand comes first
    .map(({ other, ...w }) => w);
  return { picked: subjects.filter((x) => !chosen.includes(x.what)).slice(0, MOST_PICKED), shared: [...subjects.filter((x) => chosen.includes(x.what)).slice(0, 1), ...doing.slice(0, 1)], wishes };
}
// A taste picked up from the person (comp.adopted) shows only once they have some history.
export const tookUp = (comp) => (!comp?.adopted || comp.grow?.off ? null : new Set([...(seen(comp).talk?.g || []), ...(seen(comp).talk?.p || [])]).size >= PICK_DAYS || (!from(comp) && (comp.closeness || 0) >= 10) ? comp.adopted : null);

export function developBlock(comp, name = 'them', mode = 'private') {
  const g = grownOf(comp, mode), out = [];
  if (g.picked.length) out.push(`from talking with ${name} you've picked up a liking for ${g.picked.map((x) => x.what).join(' and ')}`);
  if (g.shared.length) out.push(`you two keep coming back to ${g.shared.map((x) => x.what).join(' and ')}`);
  if (g.wishes.length) out.push(`${name} has asked you more than once to talk ${g.wishes.map((w) => w.how).join(', and ')}`);
  return out.length ? `\nWHAT HAS GROWN OVER TIME (it adds to who you are and never replaces it; don't announce it): ${out.join('; ')}.` : '';
}

// ── What the person can do about it ──
export const dropGrown = (comp, key, now = Date.now()) => ({ grow: { ...comp.grow, drop: { ...(comp.grow?.drop || {}), [key]: dayKey(now) } } });
export const setGrowing = (comp, on) => ({ grow: { ...comp.grow, off: !on } });
// Back to who they were at the start. Chats, memories, closeness, identity, name, looks
// and everything set by hand stay.
export function resetGrown(comp, now = Date.now()) {
  const { growth, shift, selfWas, ...rest } = comp, at = Math.max(now, from(comp) + 1);
  return { ...rest, ...(selfWas ? { self: selfWas } : {}), grownAt: now, grow: { ...(comp.grow?.off ? { off: true } : {}), from: at }, dev: { from: at, days: {} } };
}
export const hasGrown = (comp) => { const g = grownOf(comp); return !!(g.picked.length || g.shared.length || g.wishes.length || comp?.growth?.length || comp?.shift || tookUp(comp)); };

// ── Two devices ──
// A later reset wins as a whole. Otherwise the days of both are put together, in any order.
const PARTS = ['dev', 'self', 'selfWas', 'growth', 'grownAt', 'shift'];
export function mergeGrown(out, a, b) {
  if (!a || !b) return out; const x = from(a), y = from(b);
  if (x !== y) { const w = x > y ? a : b, next = { ...out }; for (const k of PARTS) if (w[k] === undefined) delete next[k]; else next[k] = w[k]; return next; }
  const p = seen(a), q = seen(b), keys = [...new Set([...Object.keys(p), ...Object.keys(q)])].sort(); if (!keys.length) return out;
  return { ...out, dev: { from: x, days: Object.fromEntries(keys.map((k) => [k, Object.fromEntries(['g', 'p'].map((s) => [s, keep(k, [...(p[k]?.[s] || []), ...(q[k]?.[s] || [])])]).filter(([, l]) => l.length))])) } };
}

// ── What the person wants forgotten or never remembered (memoryrules.js) ──
// "Never remember gardening" also covers the broad subject it belongs to, because that is all
// that was kept of it. A plain forgotten memory holds no readable words: forgetGrown() does that.
export const mayShow = (rules, subject, who) => !offLimits(rules, subject, who) && !rulesOf(rules).topics.some((t) => fieldOf(t.text).includes(subject));
export const devWithout = (dev, rules, who) => (dev ? { ...dev, days: Object.fromEntries(Object.entries(dev.days || {}).filter(([k]) => !k.startsWith('i:') || mayShow(rules, k.slice(2), who))) } : dev);
// Whatever was picked up from messages that are to be forgotten starts again after the last of
// them, whatever they were called ("tomatoes"). Returns the change, or null. The messages alone
// decide it, so every device comes to the same answer, and asking again changes nothing.
export function forgetGrown(comp, rules, msgs) {
  const r = rulesOf(rules), all = seen(comp), who = { id: comp?.id, mode: 'private' }; if (!r.topics.length && !r.blocks.length) return null;
  const on = new Map(); for (const [k, e] of Object.entries(all)) if (k.startsWith('i:')) for (const d of [...(e.g || []), ...(e.p || [])]) if (!(comp.grow?.drop?.[k] >= d)) on.set(d, [...(on.get(d) || []), k]);
  if (!on.size) return null; const drop = {};
  for (const m of msgs || []) {
    if (m?.role !== 'user' || !m.content || !(m.conversationId === GROUP || m.conversationId === dmId(comp.id))) continue;
    const day = dayKey(m.ts), keys = on.get(day); if (!keys) continue;
    const f = fieldOf(m.content), mine = keys.filter((k) => f.includes(k.slice(2)) && !(drop[k] >= day)); if (mine.length && !mayMentionPast(rules, m.content, who)) for (const k of mine) drop[k] = day;
  }
  return Object.keys(drop).length ? { grow: { ...comp.grow, drop: { ...comp.grow?.drop, ...drop } } } : null;
}
