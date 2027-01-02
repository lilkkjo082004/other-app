// What the person has said about their memories, and making it stick.
//
// memoryRules, saved with the session:
//   blocks: [{ id, at, s, fp, names, allow }]
//           Something forgotten (allow: []) or kept to certain companions
//           (allow: [ids]). `fp` is a scrambled fingerprint of its main words,
//           because keeping the words would defeat forgetting. It isn't readable,
//           but someone holding the session could test guesses against it.
//   topics: [{ id, at, text }]        "Never remember anything about…"
//   learn:  { [conversation]: { on, at } }, and '*' for memory as a whole
//   review: { on, at }                Ask before keeping something sensitive
//   pending: [memory]                 Waiting for that answer. Never uploaded
//   since:  time                      Learning never reads anything said before
//
// Rules never expire and are never dropped to save space. Every one of them
// protects something the person asked for.
//
// THE GATE. Everything a companion is told about the person, or from old talk,
// passes visibleMessages() or visibleText() (context.js), and everything learned
// or written from chats starts from learnable(). Nothing else may read old words.
//
// Pure, and imports only the word lists, so storage, sync and prompts can all use it.
import { SUBJECTS, subjectOf, sensitive, neverKeep } from './subjects.js';
import { gauge } from './gauge.js';
import { namedIn, everyday } from './naming.js';
import { grim } from './grimnote.js';
import { crisisKind, riskNote, forgetJudged, SERIOUS } from './crisis.js';
import { isFixed, isCheckIn } from './carewords.js';
import { wasFlagged, clearConcerns } from './concern.js';

export const EMPTY_RULES = { blocks: [], topics: [], learn: {}, pending: [], since: 0 };
// A note about danger never waits here as a question either.
export const rulesOf = (r) => { const x = { ...EMPTY_RULES, ...(r || {}) }; const bad = (p) => riskNote(p.text) || (p.vs && riskNote(p.vs.text)); return x.pending.some(bad) ? { ...x, pending: x.pending.filter((p) => !bad(p)) } : x; };
export const ruleId = () => 'r_' + (globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 16) || Math.random().toString(36).slice(2, 12) + Date.now().toString(36));

// ── Comparing what two sentences are about ──
const FILLER = new Set(('a an the and or but of to in on at for from with by as is are was were be been being am do does did has have had having he she they them their his her him it its this that these those who whom which what when where why how not no yes so very really just quite about into over under out up down off then than also too some any all more most much many i me my mine you your yours we us our user person someone something anything thing things lot lots bit kind sort type'
  + ' name named called like likes liked love loves loved enjoy enjoys enjoyed hate hates hated dislike dislikes prefer prefers feel feels feeling felt think thinks seem seems want wants wanted get gets got getting go goes going went make makes made say says said talk talks talking tell tells told know knows known remember remembers mention mentions mentioned often always never sometimes usually currently recently still new old good bad').split(' '));
const stem = (w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1').replace(/(ing|ed)$/, (x, _, i) => (i > 3 ? '' : x)) : w);
export function words(text) {
  const all = String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’']s\b/g, '').replace(/[’']/g, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const keep = all.filter((w) => !FILLER.has(w) && (w.length > 1 || !/[a-z0-9]/.test(w))).map(stem);
  return [...new Set(keep.length ? keep : all)];
}
function mix(s) { let a = 0x811c9dc5, b = 0x1000193; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
// Scrambled words of a text, remembered so a long chat isn't scrambled twice.
const seen = new Map();
function print(salt, text) {
  const k = `${salt}|${text}`; let v = seen.get(k);
  if (!v) { v = words(text).map((w) => mix(`${salt}|${w}`)); if (seen.size > 6000) seen.clear(); seen.set(k, v); }
  return v;
}
// Mostly the same words, and not merely one word in common with something longer.
const alike = (have, want) => { if (!have.length || !want.length) return false; const n = have.filter((x) => want.includes(x)).length; return n / want.length >= 0.6 && n / have.length >= 0.4; };
export const sameThing = (a, b) => alike(words(a), words(b)) && alike(words(b), words(a));
const saltOf = (b) => b.s || b.id;
const share = (list, have) => list.filter((x) => have.includes(x)).length / Math.max(1, list.length);
// A correction rules out the old statement only: most of its words, including
// what was wrong about it (`gone`). News about the same person is untouched.
const oldClaim = (block, have) => (block.gone || []).length > 0 && share(block.gone, have) >= 0.5 && share(block.fp, have) >= 0.6;
const hits = (block, text) => { const have = print(saltOf(block), text); return block.fix && block.gone?.length ? oldClaim(block, have) : alike(have, block.fp); };
// Does a longer text bring it up? Every name in it, or half of its words.
const some = (block, have) => { if (block.fix) return oldClaim(block, have); const n = block.fp.filter((x) => have.includes(x)).length; return n / block.fp.length >= 0.5 && n >= Math.min(2, block.fp.length); };
// The telling words of something sensitive, by their first letters, so that
// "pregnant" also covers "pregnancy".
const roots = (salt, text, only = () => true) => words(text).filter((w) => w.length > 3 && only(w)).map((w) => mix(`${salt}|^${w.slice(0, 5)}`));
// Is this about what was forgotten? With a name in it, only if the text clearly names that person, pet
// or place (naming.js): a shared word or a related subject isn't enough (owner, 2026-12-29). Rules made
// before that hold the same scrambled words, so they are read the same way. Without a name: most of its words.
const touches = (block, text, loose = false) => {
  const salt = saltOf(block); if (block.key?.length && roots(salt, text).some((x) => block.key.includes(x))) return true; if (block.fix) return oldClaim(block, print(salt, text));
  const names = [...(block.places || []), ...(block.names || [])], scrambled = (w) => mix(`${salt}|${stem(w)}`);
  // A name that isn't where they live, work or go is somebody's.
  if (names.length) return namedIn(text, (w) => names.includes(scrambled(w)), loose, (w) => !block.places?.includes(scrambled(w)));
  return some(block, print(salt, text));
};
const DATES = /^(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$|^(?:January|February|March|April|May|June|July|August|September|October|November|December|I|I'm|AI|English|Spanish|French|German)$/;
const FIRST = /^(?!(?:Sister|Brother|Mother|Father|Mom|Mum|Dad|Partner|Wife|Husband|Friend|Boss|Son|Daughter|Family|Work|School|They|It|Their|The|This|That|He|She|We|You)\b)(\p{Lu}[\p{L}-]+)(?=['’]s |,? (?:is|has|was|and|will|got|lives|works|moved) )/u;
export const namesIn = (text) => [String(text || '').match(FIRST)?.[1] || '', ...(String(text || '').match(/(?<=[\p{L}\p{N},;:'’"] )\p{Lu}[\p{L}'’-]+/gu) || [])].map((w) => w.replace(/[’']s$/, '')).filter((w) => w && !DATES.test(w));

// Where they work, live or go is what such a memory was about: "Works at Tamsworth Bakery" is
// forgotten only if "Tamsworth is hiring" goes too. The telling word alone, not "bakery" (QA, 2026-12-28).
const PLACE = /\b(?:nurse|teacher|doctor|manager|cook|chef|cashier|driver|student|therapist|counsell?or|dentist|patient|client|tutor|coach|assistant|sees|visits|attends|works?|worked|working|employed|volunteers?|volunteered|stud(?:y|ies|ied|ying)|go(?:es)?|went|enrolled|teaches|taught|interns?|interned|job|shifts?|lives?|lived|living|born|raised|grew up|based|moved|moving|stays?|stayed|from|member)\b(?: \p{Ll}+){0,4}? (?:at|for|to|in|from|near|of) (?:the )?((?:\p{Lu}[\p{L}'’&-]*(?: |$|[.,]))+)/gu, GENERIC = /^(?:Bakery|Bank|School|High|College|University|Hospital|Clinic|Church|Street|Road|Avenue|Park|Hotel|Cafe|Café|Restaurant|Bar|Pub|Store|Shop|Market|Library|Office|Center|Centre|City|Town|County|North|South|East|West|New|Old|Upper|Lower|Saint|St|Mount|Lake|Company|Group|Inc|Ltd|LLC|Services|General|Memorial|Royal|National|International|First|United|Primary|Elementary|Middle|Academy|Institute|Department|Gym|Club|Care|Home|House|Farm|Garden|Gardens|The|And|Of)$/;
// Someone else's town is no secret of its own: forgetting that Priya moved to Oslo doesn't hide Oslo.
const THEIRTOWN = /^(?:(?:[Tt]heir |[Hh]er |[Hh]is |[Mm]y )?(?:[Ss]ister|[Bb]rother|[Mm]other|[Ff]ather|[Mm]om|[Mm]um|[Dd]ad|[Pp]artner|[Ww]ife|[Hh]usband|[Ff]riend|[Bb]oss|[Ss]on|[Dd]aughter|[Aa]unt|[Uu]ncle|[Cc]ousin|[Nn]an|[Gg]ran\w*|\p{Lu}[\p{L}-]+(?:'s \w+)?)\b,? ?(?:\p{Lu}[\p{L}-]+ )?)(?:is |has |was )?(?:liv|mov|stay|born|raised|grew|based|from|relocat|visit)/u;
const placesIn = (text) => THEIRTOWN.test(String(text || '')) && !/^(?:i|lives?|lived|living|moved|moving|born|raised|grew|based|stay\w*|from)\b/i.test(String(text || '')) ? [] : [...String(text || '').replace(/^\s*\p{Lu}/u, (c) => c.toLowerCase()).matchAll(PLACE)].flatMap((m) => { const l = m[1].split(/[\s.,]+/).map((w) => w.replace(/[’']s$/, '')).filter((w) => w.length > 2 && !DATES.test(w)), own = l.filter((w) => !GENERIC.test(w)); return own.length && own.every(everyday) ? l : own; });      // "Orange County": both words, because neither says it alone
// A name counts on its own only when the memory was about the name: "has a dog
// named Pickle". Forgetting one thing about Linda doesn't hide Linda.
// It is about them when it says who they are and nothing else: "Joaquín is her cousin", "Landlady Mme Tavernier".
const KIN = "(?:(?:step|half|grand|great|ex|best|old|older|younger|elder|little|big|new|pet)[- ]?)*(?:sister|brother|mother|father|mom|mum|dad|son|daughter|partner|wife|husband|boyfriend|girlfriend|fianc[eé]e?|friend|boss|aunt|uncle|cousin|niece|nephew|neighbou?r|landlord|landlady|teacher|colleague|coworker|roommate|flatmate|therapist|doctor|dog|puppy|cat|kitten|rabbit|hamster|horse|pony|parrot|bird|goldfish|child|ma|pa)";
const WHOIS = new RegExp(`^(?:(?:has|have|had) (?:a|an|one|two) (?:\\p{Ll}+ )?${KIN}|(?:(?:the|her|his|their|my|\\p{Lu}[\\p{L}]+['’]s) )?${KIN})(?:,| is| named| called)*(?: (?:M(?:me|rs?|s|iss)\\.? )?\\p{Lu}[\\p{L}'’-]+)+[.!]?$|^(?:M(?:me|rs?|s|iss)\\.? )?(?:\\p{Lu}[\\p{L}'’-]+ ?)+ ?(?:is|was) (?:the |her |his |their |my |a |an |\\p{Lu}[\\p{L}]+['’]s )?(?:\\p{Ll}+ )?${KIN}[.!]?$`, 'u');
const TITLE = /^(?:M(?:me|rs?|s|iss)|Dr|Sir|Madame|Monsieur|The|Her|His|Their|My|Has|Have|Sister|Brother|Mother|Father|Mom|Mum|Dad|Son|Daughter|Partner|Wife|Husband|Boyfriend|Girlfriend|Friend|Boss|Aunt|Uncle|Cousin|Niece|Nephew|Neighbou?r|Landlord|Landlady|Teacher|Colleague|Coworker|Roommate|Flatmate|Therapist|Doctor|Dog|Puppy|Cat|Kitten|Rabbit|Hamster|Horse|Pony|Parrot|Bird|Goldfish|Child|Best|Old|Older|Younger|Little|Big|Pet|Step\p{L}*|Grand\p{L}*)$/u;
const whoIs = (text) => { const t = String(text || '').trim(); return WHOIS.test(t.replace(/^\p{Lu}(?=\p{Ll}+ )/u, (c) => (TITLE.test(t.split(' ')[0]) && !/^M(?:me|rs?|s|iss)\b/.test(t) ? c.toLowerCase() : c))) ? (t.match(/\p{Lu}[\p{L}'’-]+/gu) || []).filter((w) => !TITLE.test(w) && !/['’]s$/.test(w)) : []; };
const givenName = (text) => [...new Set([...(/\b(?:named|called|name is)\b/i.test(text) ? namesIn(text) : []), ...whoIs(text)])];

// A blocked subject: the words themselves, or anything that belongs to it when
// it is a broad one, such as "my health".
export function aboutTopic(topic, text) {
  const t = words(topic), w = new Set(words(text)), broad = subjectOf(topic);
  return (t.length > 0 && t.every((x) => w.has(x))) || (!!broad && SUBJECTS[broad].test(text));
}

// May this companion hold this memory? Something the person wrote, confirmed or
// corrected after the rule was made wins over the rule.
export function allowed(rules, m, compId, { kept = false } = {}) {
  const r = rulesOf(rules);
  if (!m?.text) return false;
  // A note about danger isn't used, unless the person wrote or confirmed it. Changing who
  // may know something isn't confirming it. One already stored isn't
  // deleted for its wording either (`kept`): it stays in the Memory Center for them.
  if (!kept && !m.verified && riskNote(m.text)) return false;
  // Only the person's own edits outrank a rule. What the app picked up by itself
  // (`auto`) outranks nothing but the note of what used to be true (`was`).
  const own = m.mineAt || (m.auto || m.mineAt === 0 ? 0 : m.editedAt || 0), newer = (at) => own > (at || 0), past = (b) => b.was && (m.verified || (m.editedAt || 0) > (b.at || 0));      // an automatic note never outranks what they confirmed
  if (r.topics.some((t) => !newer(t.at) && aboutTopic(t.text, m.text))) return false;
  return !r.blocks.some((b) => !newer(b.at) && !past(b) && (!b.only || b.only.includes(compId)) && !(b.allow || []).includes(compId) && hits(b, m.text));
}
const restricted = (rules, m) => rulesOf(rules).blocks.some((b) => (b.allow || []).length && hits(b, m.text));

// Newly learned things, as one companion may keep them.
export const admit = (rules, found, compId) => (memoryOn(rules) ? found || [] : []).filter((m) => !neverKeep(m.text) && allowed(rules, m, compId)).map((m) => (restricted(rules, m) ? { ...m, scope: 'private' } : m));

// ── Switches ──
export const memoryOn = (rules) => rulesOf(rules).learn['*']?.on !== false;
export const learningOn = (rules, conv) => memoryOn(rules) && rulesOf(rules).learn[conv]?.on !== false;
export const reviewOn = (rules) => rulesOf(rules).review?.on !== false;
// Words looked at while the app is open. Dropped when someone signs out or starts over.
export const clearHeard = () => { heard.clear(); seen.clear(); forgetJudged(); clearConcerns(); };
export const setReview = (rules, on, now = Date.now()) => ({ ...rulesOf(rules), review: { on, at: now } });
export const setLearning = (rules, conv, on, now = Date.now()) => ({ ...rulesOf(rules), learn: { ...rulesOf(rules).learn, [conv]: { on, at: now } } });
// Turning a switch back on doesn't reach back to what was said while it was off.
const from = (r, conv) => Math.max(r.since, r.learn['*']?.at || 0, r.learn[conv]?.at || 0);

// ── The gate ──
// `who`: { id, mode: 'group' | 'private' }. In the group everyone listens, so
// something kept to one companion can't be used there, even by them.
const barred = (b, who) => (!b.only || b.only.includes(who.id)) && (!(b.allow || []).length || who.mode === 'group' || !b.allow.includes(who.id));

// For a few minutes after something was forgotten or limited, a companion may still name it: it answered
// on a device that hadn't heard yet. One telling word of it is enough then, because nothing else would
// have brought it up, unless the person said that word themselves since. The rest of the time the usual,
// narrower rule counts (touches), so ordinary words don't stay forbidden.
const JUST = 6e5, PLAIN = 'work job day week weekend month year morning night evening time home house live life place people person family friend mum mom dad mother father sister brother partner wife husband child kid son daughter baby dog cat pet school book food music game help care need use play eat sleep start stop look come take give today tomorrow nice great fun happy sad favorite favourite first last long little big'.split(' ').map(stem);
export function slips(rules, text, who, msgs = [], at = Date.now()) {
  return rulesOf(rules).blocks.some((b) => {
    if (b.fix || !barred(b, who) || at <= b.at || at - b.at > JUST) return false;
    const salt = saltOf(b), dull = new Set(PLAIN.map((w) => mix(`${salt}|${w}`))), have = print(salt, text), told = b.fp.filter((x) => !dull.has(x) && have.includes(x));
    return told.length > 0 && !msgs.some((m) => m.role === 'user' && !m.ephemeral && (m.ts || 0) > b.at && print(salt, m.content).some((x) => told.includes(x)));
  });
}
// Old messages a companion may still be given. What is said after a rule was made
// stays in the live chat: the person chose to say it again.
// The message being answered always counts as live. When a companion starts by
// themselves (the last line is the app's own cue, after a reply), nothing is.
export function visibleMessages(rules, msgs, who) {
  const r = rulesOf(rules), blocks = r.blocks.filter((b) => barred(b, who)), list = msgs || [], i = list.findLastIndex((m) => m.role === 'user' && !m.ephemeral), end = list.at(-1), now = end?.starts || (end?.ephemeral && list.slice(i + 1).some((m) => m.role === 'assistant')) ? null : list[i];
  // A companion can still say it after the rule was made: it answered on another device that hadn't
  // heard yet (T2). That goes no further either, unless the person brought it up again themselves.
  const again = new Map(), renewed = (b) => { if (!again.has(b)) again.set(b, list.some((m) => m.role === 'user' && !m.ephemeral && (m.ts || 0) > b.at && touches(b, m.content))); return again.get(b); }, late = (b, m) => (m.ts || 0) <= b.at || (m.role === 'assistant' && !renewed(b));
  // "Never remember anything about X" covers what was already said about X too.
  return blocks.length || r.topics.length ? (msgs || []).filter((m) => m === now || m.role === 'system' || m.ephemeral || !(blocks.some((b) => late(b, m) && touches(b, m.content, m.role === 'assistant')) || (m.role === 'assistant' && slips(r, m.content, who, list, m.ts || 0)) || r.topics.some((t) => (m.ts || 0) <= t.at && aboutTopic(t.text, m.content)))) : msgs || [];
}
// For searching far back, and for anything a companion wrote or kept: journals,
// changed views, shared history, jokes. No date makes these safe.
export function offLimits(rules, text, who) {
  const r = rulesOf(rules);
  return r.topics.some((t) => aboutTopic(t.text, text)) || r.blocks.some((b) => barred(b, who) && touches(b, text, true));
}
export const visibleText = (rules, text, who) => !!text && memoryOn(rules) && !offLimits(rules, text, who);
// Anything a companion wrote about their time with the person: journals, letters, shared
// history, jokes, notes. Checked when it is written, when it comes back from another
// device, and before it is used. Danger isn't kept there either, under any name.
// For anything written down without the person doing it: found by a companion, a note of a
// chat, a journal. Stricter than what is used of things already kept, because what a
// person would never want kept is worse than a lost note. Whatever reads like danger goes,
// also if no listed word is in it, and it is never asked about. People can write their own.
const NOTE_DOUBT = .5, seemed = new Map();
const reads = (text, at) => { const k = String(text || ''); let g = seemed.get(k); if (g === undefined) { if (seemed.size > 4000) seemed.clear(); seemed.set(k, g = gauge(k)); } return g >= at; };
export const tooClose = (text) => grim(text) || riskNote(text) || crisisKind(text) !== null || reads(text, sensitive(text) ? .75 : NOTE_DOUBT);      // an illness or a therapist isn't danger: those are asked about, as before
export const fineToKeep = (text) => !!text && !neverKeep(text) && !riskNote(text) && crisisKind(text) === null;
export const mayUseWriting = (rules, text, who) => visibleText(rules, text, who) && fineToKeep(text);
// What used to be true may be mentioned as the past, unless it was forgotten.
export const mayMentionPast = (rules, text, who) => { const r = rulesOf(rules); return !offLimits({ ...r, blocks: r.blocks.filter((b) => !b.fix) }, text, who); };
// Does this sentence give away that memory? Stricter than forgetting, because a
// false alarm here would cut an ordinary sentence out of a reply.
export function reveals(memory, sentence) {
  const want = words(memory), have = words(sentence), n = want.filter((w) => have.includes(w)).length, names = namesIn(memory).flatMap(words);
  return want.length > 0 && ((n >= 3 && n / want.length >= 0.75) || (names.length > 0 && names.every((x) => have.includes(x)) && n / want.length >= 0.5 && n >= 2));
}
// Forgotten for everyone, so what companions wrote about it is deleted too.
export const forgottenText = (rules, text) => { const r = rulesOf(rules); return r.topics.some((t) => aboutTopic(t.text, text)) || r.blocks.some((b) => !b.fix && !(b.allow || []).length && touches(b, text, true)); };
export const visibleOlder = (rules, msgs, who) => (memoryOn(rules) ? (msgs || []).filter((m) => !m.noMemory && visibleText(rules, m.content, who)) : []);

// What may be learned from, or written about. A message on a blocked subject is
// left out together with the replies to it, so its name never reaches the AI.
// `writing` is for journals and the like: with review on, sensitive talk stays out.
// Someone in danger is helped, not studied: nothing said in that chat is learned from
// for six hours, whether the words, the AI or the fixed reply showed it.
const heard = new Map();
const danger = (() => { const seen = heard; return (m) => { if (m.role === 'assistant') return isFixed(m.content); if (m.role !== 'user') return false; if (wasFlagged(m.id)) return true; const t = String(m.content || ''); let v = seen.get(t); if (v === undefined) { v = crisisKind(t) !== null; if (seen.size > 4000) seen.clear(); seen.set(t, v); } return v; }; })();
const tense = (msgs) => { const at = new Map(); for (const m of msgs || []) if (danger(m)) at.set(m.conversationId, [...(at.get(m.conversationId) || []), m.ts || 0]); return (m) => (at.get(m.conversationId) || []).some((t) => (m.ts || 0) >= t - 6e5 && (m.ts || 0) - t < SERIOUS); };
export function learnable(rules, msgs, { writing = false } = {}) {
  const r = rulesOf(rules); if (!memoryOn(r)) return [];
  const hush = tense(msgs), skip = new Set();              // per chat: chats overlap in time
  return (msgs || []).filter((m) => {
    const c = m.conversationId;
    if (m.role === 'user') skip.delete(c);
    const no = m.noMemory || hush(m) || (m.role === 'user' && reads(m.content, .75)) || (m.role === 'assistant' && isCheckIn(m.content)) || !learningOn(r, c) || (m.ts || 0) <= from(r, c) || (writing && reviewOn(r) && !!sensitive(m.content)) || r.topics.some((t) => aboutTopic(t.text, m.content)) || r.blocks.some((b) => !(b.allow || []).length && !b.only && touches(b, m.content));
    if (no && m.role === 'user') skip.add(c);
    return !no && !(skip.has(c) && m.role !== 'user');
  });
}
export const readable = (rules, conv, msgs) => (learningOn(rules, conv) ? learnable(rules, msgs) : []);
// Is a companion no longer given this message? For the label in the chat.
export const isWithheld = (rules, m) => rulesOf(rules).blocks.some((b) => !(b.allow || []).length && !b.only && (m.ts || 0) <= b.at && touches(b, m.content, m.role === 'assistant')) || rulesOf(rules).topics.some((t) => (m.ts || 0) <= t.at && aboutTopic(t.text, m.content));

// A correction (`fix`) only rules out the old statement, not the names in it.
// `next` is what it was corrected to.
export function addBlock(rules, text, allow = [], now = Date.now(), fix = false, next = '', { was = false, only = null } = {}) {
  const r = rulesOf(rules), salt = r.salt || ruleId();
  const telling = fix || allow.length ? [] : roots(salt, text, (w) => !!sensitive(w));
  // A short one, such as "pregnant with twins", is covered by any of its words.
  const key = telling.length && words(text).length <= 2 ? roots(salt, text) : telling;
  const block = { ...(key.length ? { key } : {}), id: ruleId(), at: now, s: salt, fp: print(salt, text), names: fix ? [] : givenName(text).flatMap((n) => print(salt, n)), allow, ...(!fix && placesIn(text).length ? { places: placesIn(text).flatMap((n) => print(salt, n)) } : {}), ...(was ? { was: true } : {}), ...(only ? { only } : {}), ...(fix ? { fix: true, gone: print(salt, text).filter((x) => !print(salt, next).includes(x)) } : {}) };
  // The same thing again: keep one rule, with the later time.
  const twin = (b) => saltOf(b) === salt && b.fp.join() === block.fp.join() && (b.allow || []).join() === allow.join() && (b.only || []).join() === (only || []).join();
  return { ...r, salt, since: Math.max(r.since, now), blocks: [...r.blocks.filter((b) => !twin(b)), block] };
}
export const blocksFor = (rules, text) => rulesOf(rules).blocks.filter((b) => hits(b, text)).map((b) => b.id);
export const dropBlocks = (rules, ids) => ({ ...rulesOf(rules), blocks: rulesOf(rules).blocks.filter((b) => !ids.includes(b.id)) });
export function addTopic(rules, text, now = Date.now()) {
  const r = rulesOf(rules), t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!t || !words(t).length || r.topics.some((x) => x.text.toLowerCase() === t.toLowerCase())) return r;
  return { ...r, topics: [...r.topics, { id: ruleId(), at: now, text: t }] };
}

// ── Remembering what was removed ──
// Ids the person removed, so another device can't bring them back. Never cut
// short. Past 1,500, older ones are kept in a short form that still matches.
const tiny = (id) => `~${mix(String(id))}`;
export const isGone = (removed) => { const set = new Set(removed || []); return { has: (id) => set.has(id) || set.has(tiny(id)) }; };
export function addRemoved(list, ids) {
  const all = [...new Set([...(list || []), ...ids])], cut = all.length - 1500;
  return cut <= 0 ? all : [...new Set(all.map((x, i) => (i < cut && !x.startsWith('~') ? tiny(x) : x)))];
}

// Two devices: keep every rule from both, minus any taken back on either.
export function mergeRules(a, b, removed = []) {
  const x = rulesOf(a), y = rulesOf(b), gone = isGone(removed);
  const both = (k) => [...new Map([...(y[k] || []), ...(x[k] || [])].map((r) => [r.id, r])).values()].filter((r) => !gone.has(r.id)).sort((p, q) => (p.at || 0) - (q.at || 0) || (p.id < q.id ? -1 : 1));
  const later = (p, q) => ((p?.at || 0) === (q?.at || 0) ? (p?.on === false ? p : q?.on === false ? q : p || q) : (p?.at || 0) > (q?.at || 0) ? p : q);   // same moment: off wins
  const learn = { ...y.learn };
  for (const [k, v] of Object.entries(x.learn)) learn[k] = later(v, learn[k]);
  const salts = [x.salt, y.salt].filter(Boolean).sort(), review = later(x.review, y.review);
  return { ...(salts.length ? { salt: salts[0] } : {}), blocks: both('blocks'), topics: both('topics'), learn, ...(review ? { review } : {}), pending: both('pending'), since: Math.max(x.since || 0, y.since || 0) };
}
// What goes to the server. Things waiting for an answer stay on this device.
export const rulesForUpload = (r) => (r?.pending?.length ? { ...r, pending: [] } : r);
export function forgetCompanion(rules, id) {
  if (!rules) return rules;
  const r = rulesOf(rules), learn = { ...r.learn }; delete learn[`dm:${id}`];
  const waits = (p) => (p.for ? { ...p, for: p.for.filter((x) => x !== id) } : p);
  return { ...r, learn, pending: r.pending.map(waits).filter((p) => !p.for || p.for.length), blocks: r.blocks.map((b) => ((b.allow || []).includes(id) ? { ...b, allow: b.allow.filter((x) => x !== id) } : b)) };
}

// Two versions of one memory. What it says, who may hear it, its earlier versions and
// whether it was reached are settled apart, each by its own time, so narrowing who
// knows something never brings back wording the person corrected on another device.
//  - What the person confirmed or wrote beats what the app picked up, whenever that was.
//  - An audience the person chose beats one that came with an automatic change.
// Each part is the highest of a fixed order, so any number of copies, in any order,
// settle the same way.
const SAYS = ['text', 'kind', 'at', 'ts', 'verified', 'confidence', 'auto', 'sourceId', 'sourceTs', 'conversationId', 'source', 'from', 'textAt'];
const only = (m, keys) => Object.fromEntries(keys.filter((k) => m[k] !== undefined).map((k) => [k, m[k]]));
const higher = (p, q) => { for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] > q[i]; return true; };
// When its wording was set. Older copies don't say, so it is worked out from what only
// a change of wording leaves behind, never from an edit to something else.
export const textTime = (m) => m.textAt ?? (m.history?.[0]?.until ? m.history[0].until + 1 : m.scopeAt || m.histAt || m.done || m.mineAt !== undefined ? m.createdAt ?? m.ts ?? 0 : m.editedAt ?? m.createdAt ?? 0);
const says = (m) => [m.verified ? 1 : 0, textTime(m), m.ts || 0, JSON.stringify(only(m, SAYS.slice(0, -1)))], hears = (m) => [m.scopeAt || 0, m.scope === 'private' ? 1 : 0], past = (m) => [m.histAt || 0, ...says(m)];
// An automatic change can't open up what the person kept to someone. Older versions of the
// app let it, so copies saved by them are read as they were chosen.
const asChosen = (m) => (m.auto && m.scopeAt && m.scope === 'group' && m.history?.some((h) => h.scope === 'private' && h.until >= m.scopeAt) ? { ...m, scope: 'private' } : m);
export function laterOf(m0, o0) {
  const m = asChosen(m0), o = asChosen(o0);
  const t = higher(says(m), says(o)) ? m : o, w = m.scopeAt || o.scopeAt ? (higher(hears(m), hears(o)) ? m : o) : t, h = higher(past(m), past(o)) ? m : o, out = { ...t, scope: w.scope, textAt: textTime(t) };
  for (const [k, from] of [['scopeAt', w], ['history', h], ['histAt', h]]) if (from[k] !== undefined) out[k] = from[k]; else delete out[k];
  const done = [m, o].filter((x) => x.done).sort((p, q) => q.done - p.done || (JSON.stringify(p.doneScope) > JSON.stringify(q.doneScope) ? -1 : 1))[0]; if (done) { out.done = done.done; if (done.doneScope !== undefined) out.doneScope = done.doneScope; }
  const most = (k) => Math.max(m[k] || 0, o[k] || 0); if (most('editedAt')) out.editedAt = most('editedAt'); if (m.mineAt !== undefined || o.mineAt !== undefined) out.mineAt = most('mineAt'); if (m.followed || o.followed) out.followed = true;
  return out;
}
const byApp = (m) => !!m.auto && !m.verified;
// Automatic changes that lost to something the person confirmed. They become a
// question, the same one on every device, instead of disappearing or taking over.
// The same contradiction, from the same message, is the same question everywhere.
export const askId = (old, f) => `r_c${mix(`${old}|${f.text}|${f.sourceId || ''}`.toLowerCase())}`;
// A question is dropped once it no longer fits: answered elsewhere, or off limits now.
export const liveAsks = (rules, memories) => { const r = rulesOf(rules), all = Object.values(memories || {}).flat(); return r.pending.filter((p) => !r.topics.some((t) => aboutTopic(t.text, p.text)) && !riskNote(p.text) && !(p.vs && (p.for.every((c) => (memories?.[c] || []).some((m) => m?.text === p.text) || !(memories?.[c] || []).some((m) => m && p.vs.ids.includes(m.id))) || r.blocks.some((b) => (b.fix && b.at > (p.askedAt || 0) && hits(b, p.text)) || (!b.fix && !(b.allow || []).length && b.at > (p.askedAt || 0) && (hits(b, p.vs.text) || hits(b, p.text)))))) && (!p.vs || all.some((m) => p.vs.ids.includes(m?.id) && Object.values(p.vs.by || {}).concat(p.vs).some((v) => v.text === m.text)))).filter((p, i, l) => !p.vs || l.findIndex((q) => q.vs && q.vs.text === p.vs.text && q.text === p.text) === i); };      // the same pair is asked about once
export function overruled(x = {}, y = {}, { gone = isGone(), rules } = {}) {
  const asks = new Map();
  for (const c of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const mine = new Map((x[c] || []).filter(Boolean).map((m) => [m.id, m]));
    for (const o of y[c] || []) {
      const m = o && mine.get(o.id); if (!m || gone.has(o.id) || byApp(m) === byApp(o) || !(m.verified || o.verified)) continue;
      const kept = m.verified ? m : o, app = kept === m ? o : m; if (app.text === kept.text || (kept.history || []).some((h) => h.text === app.text) || riskNote(app.text) || !allowed(rules, app, c)) continue;
      const id = askId(kept.text, app); if (gone.has(id)) continue;
      const q = asks.get(id) || { text: app.text, kind: app.kind, scope: app.scope, conversationId: app.conversationId, sourceId: app.sourceId, sourceTs: app.sourceTs, confidence: app.confidence || 'said', id, at: app.at || null, ts: app.ts, askedAt: app.editedAt || app.ts, about: 'conflict', for: [], vs: { text: kept.text, sure: true, ts: kept.ts, ids: [], by: {} } };
      if (app.scope !== 'group') q.scope = 'private';
      q.for = [...new Set([...q.for, c])].sort(); q.vs.ids = [...new Set([...q.vs.ids, kept.id])].sort(); q.vs.by[c] = { text: kept.text, scope: kept.scope }; asks.set(id, q);
    }
  }
  return [...asks.values()];
}
// The note "this used to be true" that such a change left behind goes too, so what
// the person confirmed isn't hidden by it.
export const staleNotes = (rules, memories) => { const sure = Object.values(memories || {}).flat().filter((m) => m?.verified); return rulesOf(rules).blocks.filter((b) => b.was && sure.some((m) => hits(b, m.text))).map((b) => b.id); };

// One companion's memories from two devices. The latest edit of a memory wins;
// a memory both learned separately is kept once.
export function mergeLists(newer, older, { gone = isGone(), rules, compId } = {}) {
  const byId = new Map();
  for (const m of [...(newer || []), ...(older || [])]) {
    if (!m || gone.has(m.id)) continue;
    const had = byId.get(m.id);
    if (!had) byId.set(m.id, m);
    else byId.set(m.id, laterOf(m, had));
  }
  const seen = new Map();
  for (const m of byId.values()) {
    if (!allowed(rules, m, compId, { kept: true })) continue;
    const k = `${m.kind}:${(m.text || '').toLowerCase().trim()}`, first = seen.get(k);
    if (!first) seen.set(k, m);
    // The same words learned twice: one memory, confirmed if either was, and as private
    // as the person made it.
    else { const one = laterOf(m, first), chosen = m.scopeAt || first.scopeAt; seen.set(k, { ...one, id: m.id < first.id ? m.id : first.id, scope: chosen ? one.scope : m.scope === 'group' || first.scope === 'group' ? 'group' : one.scope }); }
  }
  return [...seen.values()].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

// ── Asking first ──
// Sensitive things a companion picked up wait here until the person decides.
export function holdSensitive(rules, found, ids) {
  const r = rulesOf(rules); found = found.filter((m) => !tooClose(m.text)); if (!reviewOn(r)) return { keep: found, rules: r };      // never kept, and never asked about
  const keep = [], hold = [];
  for (const m of found) (sensitive(m.text) && !r.pending.some((p) => sameThing(p.text, m.text)) ? hold : sensitive(m.text) ? [] : keep).push(m);
  const ok = hold.filter((m) => !neverKeep(m.text) && ids.some((id) => allowed(r, m, id)));
  return { keep, rules: ok.length ? { ...r, pending: [...r.pending, ...ok.map((m) => ({ ...m, id: ruleId(), at: m.at || null, askedAt: Date.now(), about: sensitive(m.text), for: ids }))] } : r };
}
