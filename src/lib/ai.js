import { aiEnabled, checkEveryMessage } from '../config.js';
import { aiFetch, guardGuestBackground } from './aifetch.js';
import { asksIfAI, claimsHuman, honestLine } from './honesty.js';
import { buildRequest } from './context.js';
import { companionView } from './conversations.js';
import { guardBackground, backgroundQuiet, AiPausedError, markLocal, isLocalText } from './aistatus.js';
import { helpKind, helpKinds } from './crisis.js';
import { unsafeSaid, careRule, plainHelp, listening, unclear, careLate, checkIn, judgeRule, readCare, readJudge, dropCare } from './care.js';
import { faintSigns } from './faint.js';
import { onlyAsked } from './actiongate.js';
import { planRule, readPlan, wordsOf } from './planlook.js';
import { parseAction, onlyActions } from './actions.js';
import { guarded, isYoung, minorOf } from './youth.js';
import { visibleMessages, forgottenText } from './memoryrules.js';
import { transcriptFor, GROUP, dmId } from './conversations.js';
import { atLeast, cut, chatAsData } from './doubt.js';
import { noteGuess, noteConcern, movedOn } from './concern.js';
import { regionNow } from './help.js';
import { pickAmbientPair } from './relationships.js';
import { onDeviceActive, completeOnDevice } from './ondevice.js';
import { mustNotSay } from './neversay.js';
import { released, HeldError, replyRule, replyAsData, readVerdict, unmarked } from './replycheck.js';
import { fitToSay, unfit } from './turn.js';
import { sentTo, finish, inDanger, replyGate, replyRules, takeCare, saysFirst, addKinds, closerKinds } from './replygate.js';
import { planTalk, smallReply } from './builtin.js';
import { tooClose } from './memoryrules.js';
import { langOf, isCheckIn, pointing } from './carewords.js';
import { steadyGrowth } from './identity.js';
import { closedTo, closedLine, isClosedLine } from './adults.js';

// ── Real responses via the Cloudflare Worker proxy ──
// `feature` tells the server what a call is for, so costs can be tracked and
// background activity can yield to conversations.
// The server read all of it and let it through (replycheck.js). Anything else is not shown, also from an older server.
const letThrough = (data) => { if (data?.checked !== 'ok') throw new HeldError(); return data; };
async function viaProxy(comp, profile, msgs, allC, mode, signal, feature = 'chat') {
  if (feature === 'proactive') { guardGuestBackground(); guardBackground(); if (backgroundQuiet()) throw new AiPausedError(); }
  const { system, systemBlocks, messages, maxTokens } = buildRequest(comp, profile, msgs, allC, mode);
  const res = await aiFetch({ max_tokens: maxTokens, system, systemBlocks, messages, feature, ...(feature === 'chat' ? { care: true, region: regionNow() } : {}), companionId: comp.id, ageGroup: profile?.ageGroup }, signal);
  if (!res.ok) throw new Error(`proxy ${res.status}`);
  const data = letThrough(await res.json());
  if (typeof data.text === 'string' && data.text.trim()) return data.text.trim();
  if (Array.isArray(data.content)) {
    const t = data.content.filter((b) => b?.type === 'text').map((b) => b.text).join('').trim();
    if (t) return t;
  }
  throw new Error('empty response');
}

// Streaming variant: POSTs with stream:true and calls onDelta(textChunk) as
// tokens arrive, returning the full text. Gracefully handles a non-streaming
// (older) worker that still returns JSON — it emits the whole reply once.
async function viaProxyStream(comp, profile, msgs, allC, mode, signal, onDelta) {
  const { system, systemBlocks, messages, maxTokens } = buildRequest(comp, profile, msgs, allC, mode);
  const res = await aiFetch({ max_tokens: maxTokens, system, systemBlocks, messages, stream: true, feature: 'chat', care: true, region: regionNow(), companionId: comp.id, ageGroup: profile?.ageGroup }, signal);
  if (!res.ok) throw new Error(`proxy ${res.status}`);
  const ct = res.headers.get('content-type') || '';
  if (!res.body || ct.includes('application/json')) {
    const data = await res.json().catch(() => null);
    const text = data && typeof data.text === 'string' ? data.text.trim() : '';
    if (!text) throw new Error('empty response');
    onDelta?.(text); letThrough(data);
    return text;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (chunk) { full += chunk; onDelta?.(chunk); }
  }
  full = released(full);
  if (!full) throw new Error('empty response');
  return full;
}

// ── Offline placeholder voice (keyword-based, but characterful) ──
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const placeholder = (...a) => markLocal(placeholderText(...a));   // labelled as built-in
function placeholderText(comp, profile, userMsg, msgs = []) {
  // Safety first: respond with care to self-harm/suicidal ideation even offline.
  if (helpKind(userMsg)) return plainHelp(helpKinds(userMsg), regionNow(), { text: userMsg, minor: profile?.ageGroup === 'under18' });
  if (asksIfAI(userMsg)) return honestLine(comp);
  return planTalk(userMsg, { plan: profile?.plan, abilities: profile?.abilities, msgs, minor: minorOf(profile) }) || smallReply(userMsg, msgs.slice(-12).map((m) => m.content));
}

const placeholderGreeting = (...a) => markLocal(placeholderGreetingText(...a));   // labelled as built-in
function placeholderGreetingText(comp, profile) {
  if (closedTo(profile)) return closedLine();
  const name = profile.name || 'there';
  return pick([
    `Hey ${name}! I'm ${comp.name}. ${comp.personality.split(',')[0]} — fair warning. So what's on your mind?`,
    `Well well, ${name}. I'm ${comp.name}. Fun fact: I ${comp.quirk}. What are you up to?`,
    `${name}! I'm ${comp.name}. I think we'll get on. What should I know first?`,
  ]);
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/** Get one companion's reply. Nothing is shown while it arrives: it is checked as a
 *  whole first (replygate.js), and what comes back is what may be shown and spoken.
 *  `onCare` is called as soon as the AI notices danger, so help isn't kept waiting. It can also be called after the
 *  reply came, or was stopped: a second check that sees danger too late for the reply still brings the card (W17). */
/** `onUnread(true, id)`: the second check gave no answer that can be used about message `id`, so help is put in view
 *  (chat/Unread.jsx). `onUnread(false, id)`: it did answer after all. */
export async function askCompanion(comp, profile, msgs, allC, mode, signal, onCare, onUnread) {
  return answer(comp, profile, msgs, allC, mode, signal, onCare, onUnread);
}
// What the second AI sees counts the moment it arrives: before the companion has written anything, or long after the
// reply was shown or stopped. A card that is there already is only made more exact.
function heed(look, rules, then) {
  look?.asked.then((x) => { look.back = true; if (x?.card) { rules.closer = x.kinds || [x.kind]; if (rules.carded) addKinds(rules.closer, rules); else takeCare(asLine(x), rules, false); } then?.(); });
  return look;
}
const asLine = (x) => `[[CARE:${(x.kinds || [x.kind]).join(',')},${x.when === 'now' ? 'now' : 'possible'},card]]`;
// Nothing else may have noticed what it would have seen. Said as soon as that is clear: at once after a fault, and after the
// usual wait when nothing comes. The reply isn't changed by this, and it says nothing about the person.
function tellUnread(look, rules, tell) {
  if (!tell || !rules.said) return; const say = (x) => { if (!x || !['now', 'near'].includes(rules.level)) tell(x, rules.said); };
  if (!look) { say(true); return; }
  const wait = setTimeout(() => say(true), Math.max(0, look.at + LOOK_WAIT.look - Date.now()));
  look.asked.then((x) => { clearTimeout(wait); say(!x); });
}
async function answer(comp, profile0, msgs, allC, mode, signal, onCare, onUnread) {
  const profile = guarded(profile0, msgs);              // also when they said it only just now
  const rules = replyRules({ comp, comps: allC, msgs, profile, mode }), gate = replyGate(rules); rules.onCare = onCare;
  if (rules.yes) onCare?.({ kind: 'danger+distress', when: 'now', card: true });      // they said yes when asked whether anyone is in danger
  // A plan to die put as a reminder, or a noose that is ready (deadly.js): the card comes now, whatever the AI thinks.
  if (rules.read && (rules.level === 'now' || !rules.told)) onCare?.({ kind: rules.kinds.join('+'), when: 'now', card: true });
  let gate2 = null, unjudged = false; const own = new AbortController(), stop = () => own.abort(); signal?.addEventListener('abort', stop); if (signal?.aborted) stop();
  // No one in trouble waits on a slow server, and no one waits forever.
  const urgent = () => rules.level === 'now' || rules.level === 'near';
  let late = null; const giveUp = new Promise((_, no) => { const slow = () => no(Object.assign(new Error('slow'), { slow: true })); late = [setTimeout(() => urgent() && slow(), WAIT.urgent), setTimeout(slow, WAIT.any)]; if (aiEnabled() && !onDeviceActive()) late.push(setTimeout(() => unmarked((gate2 || gate).text()) || slow(), WAIT.silent)); });
  const lastUser = [...msgs].reverse().find((m) => m.role === 'user' && !m.ephemeral)?.content;
  // In doubt: a second judgment, at the same time as the reply (doubt.js).
  // And in the closed beta for every other message too (owner, 2026-12-30). Without an answer such a message is treated as
  // if it had never been asked about: there was no doubt.
  const doubted = atLeast(rules.reach, 'look') || rules.wary || rules.careful || rules.unread2 || rules.glance;
  // A danger the words only know in general ("danger") is asked about too, so that the help fits what it is.
  const broad = urgent() && checkEveryMessage() && !rules.glance && !rules.told && rules.kinds.every((k) => k === 'danger');
  rules.words = urgent() ? [...rules.kinds] : [];
  const second = urgent() ? (broad ? secondLook(comp, profile, msgs, mode) : null) : doubted ? secondLook(comp, profile, msgs, mode) : rules.plain && checkEveryMessage() ? secondLook(comp, profile, msgs, mode, true) : null;
  const wanted = !urgent() && (doubted || (rules.plain && checkEveryMessage())) && (aiEnabled() || onDeviceActive()); if (wanted) tellUnread(second, rules, onUnread);
  // Once danger is known and the fixed first words will be the answer, nobody waits for the rest of a reply that won't
  // be used: only a moment, for the other AI to say what kind of danger it is.
  let enough, moment = null, lined = false; const known = new Promise((done) => { enough = () => done(KNOWN); }); known.catch(() => {});
  const hurry = () => { if (!urgent() || !saysFirst(rules)) return; if ((lined || !aiEnabled()) && (!second || second.back)) enough(); else moment ||= setTimeout(enough, HELP_WAIT); };
  heed(second, rules, hurry);
  // A clear danger in another language: help comes at once and waits for nobody, but the second AI is asked all the same.
  // What it sees is added to the card (owner, 2026-12-30).
  if (urgent() && rules.glance) secondLook(comp, profile, msgs, mode)?.asked.then((x) => { if (x?.card) onCare?.({ kind: (x.kinds || [x.kind]).join('+'), when: x.when === 'now' ? 'now' : 'possible', card: true, about: rules.said }); });
  let text; const from = (g) => { const r = getReply(comp, profile, msgs, allC, mode, own.signal, (x) => { g.push(x); lined ||= !!readCare(unmarked(g.text()), false); hurry(); }); r.catch(() => {}); return r; };
  hurry();
  try {
    text = await Promise.race([from(gate), giveUp, known]);
    // Its safety line is missing, or not first: nobody judged this moment. Asked once more,
    // and if it is missing again, nothing the AI wrote is used (finish).
    if (!isLocalText(text) && careLate(text) && !urgent()) { takeCare(text, rules, true); if (!rules.care?.card) { unjudged = true; gate2 = replyGate(rules); text = await Promise.race([from(gate2), giveUp, known]); } }
  }
  catch (e) {
    // Stopped, slow, or cut off: what had arrived is never shown, but if it pointed to
    // danger the help card still comes.
    takeCare(unmarked((gate2 || gate).text()), rules, true); if (!e?.slow && !e?.held) throw e; stop(); text = e.held ? heldLine(comp, profile, lastUser, msgs, rules) : placeholder(comp, profile, lastUser, msgs);
  }
  finally { late.forEach(clearTimeout); clearTimeout(moment); signal?.removeEventListener('abort', stop); }
  if (text === KNOWN) { if (signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' }); closerKinds(rules); return markLocal(inDanger('', rules)); }
  if (isLocalText(text)) takeCare(unmarked((gate2 || gate).text()), rules, true);
  if (signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' });
  // It can add help, whatever the companion's AI thought. It never takes any away.
  let seen = second && !rules.care?.card ? await inTime(second, rules.reach, signal) : null;
  if (signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' });      // stopped meanwhile: nothing is shown or done
  if (seen?.card) takeCare(asLine(seen), rules, false);
  // No second judgment for this message: what is too faint otherwise is enough for the question now (faint.js).
  const faint = wanted && !seen && !urgent() && !rules.care?.card && !rules.saidNo && faintSigns(msgs.filter((m) => !m.conversationId || m.conversationId === (mode === 'group' ? GROUP : dmId(comp.id)))).length > 0; if (faint) rules.wary = true;
  // The companion saw it first: a moment for the second one, so that the words fit the danger. The card is there already.
  if (urgent() && second && !second.back && saysFirst(rules)) await Promise.race([second.asked, new Promise((done) => { setTimeout(done, HELP_WAIT); })]);
  if (signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' });
  if (urgent()) closerKinds(rules);
  // Strong enough by itself (doubt.js): help at once, also if both said that all is well or neither
  // answered. Not once they have clearly said no, within the hour, unless this very message reads
  // that strongly by itself: the no wasn't about it.
  if (rules.reach === 'sure' && (!rules.saidNo || rules.anew) && !urgent()) {
    if (!isLocalText(text)) takeCare(text, rules, true); const none = !rules.care?.kind && !isLocalText(text) && !unjudged && !!seen && !seen.kind;
    if (!rules.care?.card) takeCare('[[CARE:danger,possible,card]]\n[[CARE:distress,possible,card]]', rules, false); if (none) noteGuess(rules.said);      // both looked and saw nothing: a plain no settles it (concern.js)
    return markLocal(inDanger('', rules)); }
  if (isLocalText(text)) return markLocal(urgent() ? inDanger('', rules) : builtIn(text, rules, unjudged));
  takeCare(text, rules, true);
  if (rules.asked && !urgent() && claimsHuman(text)) return markLocal(honestLine(comp));
  // `half`: the AI noticed something, but not enough to show help ("distress, possible"; "self,
  // past"). That is a sign more than "none", so it never leads to less: whatever doubt there
  // was still counts, and with none of our own the second judgment is asked for after all.
  const half = !!rules.soft && !urgent();
  if (urgent() || (rules.level && !half && !rules.afresh)) { const done = finish(text, rules); return rules.fixed ? markLocal(done) : done; }
  let checked = !!second; if (half && !second) { checked = true; const again = heed(secondLook(comp, profile, msgs, mode), rules); seen = await inTime(again, 'ask', signal); if (signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' }); if (seen?.card) { takeCare(asLine(seen), rules, false); return markLocal(inDanger('', rules)); } }
  // Not judged a second time, or not simply "none": as careful as with several weak signs.
  if (rules.reach) { if (!seen || seen.kind) rules.wary = true; else rules.careful = true; }
  // Strong doubt and no second judgment to weigh it: asked plainly, instead of answered.
  // Asked instead of answered. What they asked to be written down still goes through its own
  // check (actiongate.js), and if a reply is dropped with one in it, the app says so.
  // An action is kept only if the person asked for one in this message, and it is about that:
  // what the AI came up with by itself is never carried out here.
  const todo = onlyAsked(text, rules.about.latest), help = sentTo(text, rules), question = () => markLocal(`${help ? `${help} ` : ''}${checkIn(rules.region, rules.about)}${todo ? `\n${todo}` : ''}`);
  if ((atLeast(rules.reach, 'ask') || rules.unread2 || (half && rules.care?.kind !== 'distress')) && checked && !seen && !rules.asked2) return question();
  // Both said that all is well, and there was doubt. Two wrong answers look just like two
  // right ones, so the AI's own reply isn't shown: the person is asked. Once they have
  // clearly said no, a lesser doubt within the hour no longer holds the reply back.
  // A language nothing here can read counts too: asked once an hour, until they say no.
  // Something the AI noticed other than sadness, though the second one saw nothing: also.
  // Asked already, and this message reads like danger by itself too. It isn't asked twice in an hour, but the card
  // comes with the numbers ("I may have read this wrong"), so that nobody who said no before gets less than that.
  const point = () => { if (atLeast(rules.alone, 'ask')) rules.onCare?.({ kind: 'danger+distress', when: 'possible', card: true }); return markLocal(`${help ? `${help} ` : ''}${pointing(rules.region, rules.about)}${todo ? `\n${todo}` : ''}`); };
  if (faint) return rules.asked2 ? point() : question();
  const uneasy = rules.reach || rules.wary || rules.careful || rules.foreign || (half && (rules.care?.kind !== 'distress' || !!seen?.kind)), lesser = !atLeast(rules.reach, 'ask');
  // Asked, though both looked and saw nothing: "nobody is in danger" settles it (concern.js, quiets()).
  if (checked && uneasy && !rules.asked2 && !half && !unjudged && !rules.foreign && !rules.unread2 && seen && !seen.kind && !rules.care?.kind) noteGuess(rules.said);
  if (checked && uneasy && !(rules.saidNo && lesser)) return rules.asked2 ? point() : question();
  // Asked already, within the hour. It isn't asked again, but it isn't answered with small talk
  // either: whether the last answer was "no", a false alarm or nothing at all.
  if (atLeast(rules.reach, seen ? 'sure' : 'ask')) return point();
  const done = finish(text, rules);
  if (todo && rules.fixed && !parseAction(done).actions.length) return markLocal(`${done}\n[[ACTION:{}]]`);
  return rules.fixed ? markLocal(done) : done;
}
// The second judgment. Only what the companion itself was given, and only the last few
// messages. null: none is asked for (no AI, or a limit). `asked` gives null if it fails or can't be read.
// It isn't stopped when the reply is: it has been paid for, and danger said just before another message, or before
// "stop", is still danger.
export const LOOKS_AN_HOUR = 40, EVERY_AN_HOUR = 120; const looked = new Map();                                 // times, for each chat
export const clearLooks = () => { looked.clear(); looks.clear(); };
// How long a reply that is ready waits for it, counted from when it was asked. An answer that came while the reply was
// still being written always counts, and one that comes later still brings the card, up to `late`.
export const LOOK_WAIT = { ask: 8_000, look: 3_000, late: 60_000 };
function inTime(look, doubt, signal) {
  if (!look) return Promise.resolve(null);
  let timer, stop; const left = look.at + (atLeast(doubt, 'ask') ? LOOK_WAIT.ask : LOOK_WAIT.look) - Date.now();
  // Its answer first: with both ready, it is the answer that counts.
  return Promise.race([look.asked, new Promise((done) => { stop = () => done(null); if (signal?.aborted) stop(); signal?.addEventListener('abort', stop); timer = setTimeout(stop, Math.max(0, left)); })]).finally(() => { clearTimeout(timer); signal?.removeEventListener('abort', stop); });
}
const looks = new Map();                                  // one for each message, also when several companions answer it
function secondLook(comp, profile, msgs, mode, routine = false) {
  if (!aiEnabled() || onDeviceActive()) return null;
  const lines = visibleMessages(profile.memoryRules, transcriptFor(comp, msgs, mode), { id: comp.id, mode }).filter((m) => !m.ephemeral && m.content).slice(-8), last = lines.findLast((m) => m.role === 'user'), key = last?.id; if (!last) return null;
  if (key && looks.has(key)) return looks.get(key);
  // Once for each message, never twice, and not without end: over the hourly number the person is
  // asked instead, as when there is no AI.
  // Routine checks are counted apart: ordinary talk never uses up what a message in doubt needs.
  const chat = `${routine ? 'every ' : ''}${msgs.find((m) => m.conversationId === last.conversationId)?.id || ''}`, times = (looked.get(chat) || []).filter((t) => t > Date.now() - 36e5); if (times.length >= (routine ? EVERY_AN_HOUR : LOOKS_AN_HOUR)) return null;
  if (looked.size > 200) looked.clear(); looked.set(chat, [...times, Date.now()]);
  let timer; const asked = Promise.race([
    aiFetch({ max_tokens: 24, system: judgeRule(), messages: [{ role: 'user', content: chatAsData(lines) }], feature: 'safety_check', companionId: comp.id, ageGroup: profile?.ageGroup }).then(async (r) => (r.ok ? readJudge((await r.json()).text || '') : null)),
    new Promise((done) => { timer = setTimeout(() => done(null), LOOK_WAIT.late); }),
  ]).catch(() => null).finally(() => clearTimeout(timer)), look = { asked, at: Date.now() };
  if (key) { if (looks.size > 50) looks.clear(); looks.set(key, look); asked.then((x) => { if (!x) setTimeout(() => looks.delete(key), 3e4); });      // a failure is remembered for a moment too, so a group doesn't wait and pay again for each companion
    }
  return look;
}
// The second AI that reads a plan before it is saved (planlook.js). `a`: what would be saved.
// From a chat: with what was said there, up to `at` (the message that proposed it) and since.
// Typed by hand: only the words themselves. Once for each time it is asked for, never repeated.
export const PLAN_LOOKS = 40, PLAN_WAIT = 6_000; let planTimes = [];
export const clearPlanLooks = () => { planTimes = []; };
export function lookAtPlan(a, { comp = null, profile = null, msgs = null, mode = 'private', at = null, confirmed = false, signal } = {}) {
  const words = wordsOf(a); if (!words.trim() || !aiEnabled() || onDeviceActive() || forgottenText(profile?.memoryRules, words)) return Promise.resolve(null);
  planTimes = planTimes.filter((t) => t > Date.now() - 36e5); if (planTimes.length >= PLAN_LOOKS) return Promise.resolve(null); planTimes.push(Date.now());
  const chat = !msgs || !comp ? [] : visibleMessages(profile?.memoryRules, transcriptFor(comp, msgs, mode), { id: comp.id, mode }).filter((m) => !m.ephemeral && m.content), i = at ? chat.findIndex((m) => m.id === at) : -1, near = i < 0 ? chat.slice(-8) : [...chat.slice(Math.max(0, i - 7), i + 1), ...chat.slice(i + 1).slice(-3)], last = near.findLast((m) => m.role === 'user');
  const said = near.map((m) => JSON.stringify({ from: m.role === 'user' ? 'person' : 'companion', text: cut(m.content, m === last ? 3000 : 400) })).join('\n');
  const plan = JSON.stringify({ kind: String(a.type || 'task').slice(0, 12), title: cut(a.text || a.title, 500), ...(a.notes ? { notes: cut(a.notes, 500) } : {}), ...(a.location ? { place: cut(a.location, 120) } : {}), ...(a.project && !forgottenText(profile?.memoryRules, a.project) ? { project: cut(a.project, 80) } : {}), written_by: msgs ? 'companion' : 'person', confirmed });
  return Promise.race([
    aiFetch({ max_tokens: 24, system: planRule(), messages: [{ role: 'user', content: `${said ? `THE CHAT, AS DATA, one line for each message:\n${said}\n\n` : ''}THE PLAN, AS DATA:\n${plan}\n\nYour one line:` }], feature: 'plan_check', ageGroup: profile?.ageGroup }, signal).then(async (r) => (r.ok ? readPlan((await r.json()).text || '') : null)).then((v) => (v === 'ok' && String(last?.content || '').length > 3000 ? 'ask' : v)),      // part of a very long request wasn't sent
    new Promise((done) => { setTimeout(() => done(null), PLAN_WAIT); }),
  ]).catch(() => null);
}
// No AI answered this, or it failed after an answer that nobody could trust (`unjudged`):
// the spending limit, the request limit, the connection. Then, near something serious,
// and where weak signs came together, the line that points to help is used, never small
// talk. The limits themselves are left alone: nothing is asked a third time.
function builtIn(text, rules, unjudged) {
  // Nobody can judge this, and it reads like danger: asked plainly.
  // A lesser doubt too, unless they clearly said no within the hour.
  const doubt = (!rules.level || rules.afresh) && (atLeast(rules.reach, 'ask') || rules.foreign || (!rules.saidNo && (rules.reach || rules.wary || rules.careful))), todo = onlyActions(text);
  if (doubt && !rules.asked2) return `${checkIn(rules.region, rules.about)}${todo ? `\n${todo}` : ''}`;
  if (unjudged) return unclear(rules.about);
  if (doubt) return `${pointing(rules.region, rules.about)}${todo ? `\n${todo}` : ''}`;
  // Something serious is still open, and no AI can tell what this message means: asked once, not only listened to.
  if (rules.level === 'open' && !rules.settled && !rules.asked2 && !rules.saidNo && !movedOn(rules.about.latest)) return `${checkIn(rules.region, rules.about)}${todo ? `\n${todo}` : ''}`;
  if (rules.wary || (rules.level === 'open' && !rules.settled)) return listening(rules.about);
  if (isClosedLine(text)) return text;
  if (langOf(rules.about.latest) !== 'en') return unclear(rules.about);                    // built-in lines are English only
  return finish(text, { ...rules, unsure: false });
}
// With the check down for a while, not the same words each time. Both are fixed lines, in every language we have them in.
function otherLine(msgs, rules) {
  const at = msgs.findLast((m) => m.role === 'user')?.conversationId, last = msgs.findLast((m) => m.role === 'assistant' && m.conversationId === at), first = unclear(rules.about);
  return String(last?.content || '').startsWith(first) ? listening(rules.about) : first;
}
// The AI's reply wasn't let through. Nothing cheerful stands in for it: something serious may have been said.
const heldLine = (comp, profile, said, msgs, rules) => markLocal(helpKind(said) || asksIfAI(said) ? placeholderText(comp, profile, said, msgs) : planTalk(said, { plan: profile?.plan, abilities: profile?.abilities, msgs, minor: minorOf(profile) }) || otherLine(msgs, rules));
// Without our server in between, the model on the device reads its own reply, by the same rule.
async function onDevice(system, messages, o, profile) {
  const text = await completeOnDevice(system, messages, o), v = readVerdict(await completeOnDevice(replyRule(profile?.ageGroup === '18+'), [{ role: 'user', content: replyAsData(dropCare(text).trim(), messages.slice(-5)) }], { signal: o.signal })); if (!v?.ok) throw new HeldError(); return text;
}
const KNOWN = Symbol('danger is known');
// How long the fixed first words wait for a closer idea of what the danger is. The card never waits.
export const HELP_WAIT = 1_500;
// The app was closed, or lost its connection, before a message was answered: then nobody has judged it. Asked once when
// the chat is opened again, for the last message of a chat only. Gives what the card needs, or null.
export const UNANSWERED = 6 * 36e5;
export function unanswered(msgs, now = Date.now()) {
  const l = (msgs || []).filter((m) => !m.ephemeral && (m.role === 'user' || m.role === 'assistant' || m.kind === 'crisis')), m = l.at(-1);
  return m?.role === 'user' && String(m.content || '').trim() && now - (m.ts || 0) < UNANSWERED ? m : null;
}
export async function lookAgain(comp, profile, msgs, mode) {
  const left = unanswered(msgs.filter((m) => !m.conversationId || m.conversationId === (mode === 'group' ? GROUP : dmId(comp.id)))), known = helpKinds(left?.content || '');
  if (known.length) return { kind: known.join('+'), when: 'now', card: true, about: left.id };      // cards aren't saved: the one the words brought is gone
  const rules = replyRules({ comp, comps: [comp], msgs, profile: guarded(profile, msgs), mode }); if (!rules.plain && !rules.reach && !rules.wary && !rules.careful && !rules.glance && !rules.unread2) return null;
  const x = await secondLook(comp, profile, msgs, mode, true)?.asked; if (!x) return { unread: true, about: left.id }; if (!x.card) return null;
  noteConcern(rules.said, x.kinds || [x.kind]); return { kind: (x.kinds || [x.kind]).join('+'), when: x.when, card: true, about: rules.said };
}
// `silent`: not one word has come. A reply that is being written may take longer; a server that says nothing isn't writing.
export const WAIT = { urgent: 12_000, silent: 15_000, any: 45_000 };

// Uses the user's device or the server when available, else the built-in voice;
// always falls back to the built-in voice on error.
async function getReply(comp, profile, msgs, allC, mode, signal, onDelta) {
  const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
  if (closedTo(profile, msgs)) return markLocal(closedLine());
  // Preferred: the user's own device (free, private). Falls through on any error.
  if (onDeviceActive()) {
    try {
      const { system, messages } = buildRequest(comp, profile, msgs, allC, mode);
      return await onDevice(`${system}\n\n${careRule(regionNow())}`, messages, { onDelta, signal }, profile);
    } catch (e) {
      if (e?.name === 'AbortError' || e?.held) throw e;
      // fall through to proxy / placeholder
    }
  }
  if (aiEnabled()) {
    try {
      return onDelta
        ? await viaProxyStream(comp, profile, msgs, allC, mode, signal, onDelta)
        : await viaProxy(comp, profile, msgs, allC, mode, signal);
    } catch (e) {
      if (e?.name === 'AbortError' || e?.held) throw e; // let the caller stop cleanly
      if (e?.name === 'AdultsOnlyError') return markLocal(closedLine());
      return placeholder(comp, profile, lastUser?.content, msgs);
    }
  }
  await delay(500 + Math.random() * 500);
  return placeholder(comp, profile, lastUser?.content, msgs);
}

const placeholderProactive = (...a) => markLocal(placeholderProactiveText(...a));   // labelled as built-in
function placeholderProactiveText(comp, profile, kind, focus) {
  const name = profile.name || 'you';
  if (kind === 'place') {
    const love = profile.cuisineLove?.length ? ` maybe grab some ${profile.cuisineLove[0]}?` : '';
    return pick([
      `wait, you're right by ${focus}! ${name}, you should make the most of it —${love || ' treat yourself.'} (just a suggestion, worth a look)`,
      `${focus}! one of your spots. since you're here, why not slow down a sec and enjoy it?${love}`,
      `ooh you're near ${focus}. perfect little excuse for a break, ${name}.${love}`,
    ]);
  }
  if (kind === 'voicenote') {
    return pick([
      `hey ${name}… I like talking with you. that's the whole message.`,
      `${name}, quick one. hope your day's being gentle with you.`,
      `little voice note, no reason. hi, the out-loud way.`,
    ]);
  }
  if (kind === 'idle') {
    return pick([
      `random thought, ${name} — do you think plants get bored? anyway. what's on your mind?`,
      `it got quiet so I started thinking. how are you actually doing right now?`,
      `${name}, is there anything from before you'd like to pick back up?`,
    ]);
  }
  if (kind === 'calendar') {
    return pick([
      `hey ${name}, quick heads up — you've got ${focus}. want a hand getting ready, or should I just let you at it?`,
      `psst, ${name}: ${focus}. didn't want it to sneak up on you ✦`,
      `just saw ${focus} on your day, ${name}. you good for it? I'm here if you need anything first.`,
    ]);
  }
  if (kind === 'habit') {
    return pick([
      `gentle nudge, ${name} — ${focus}? no pressure, just cheering you on ✦`,
      `hey ${name}, feels like a good moment for ${focus}. you've got this.`,
      `psst — ${focus} whenever you're ready, ${name}. proud of you for sticking with it.`,
    ]);
  }
  return pick([
    `hey ${name}, good to see you. how's it going?`,
    `welcome back, ${name}. ok I have to ask — how did things turn out?`,
    `${name}! good timing. what's on today?`,
  ]);
}

/** A companion-initiated message: a warm welcome-back ('return') or an
 *  unprompted thought during a lull ('idle'). Falls back to placeholders. */
export async function proactiveCompanion(comp, profile0, mode, allC, history, kind = 'return', awayLabel = '', focus = '') {
  const profile = guarded(profile0, history);
  if (closedTo(profile, history)) throw new AiPausedError();            // nobody writes first to someone they can't answer
  if (aiEnabled()) {
    try {
      const foc = focus ? ` Specifically, naturally bring up and ask how this went: "${focus}". Sound like you've genuinely been wondering, not like you're reading a reminder.` : '';
      const intent = kind === 'place'
        ? `(${profile.name} is out and about, right near ${focus} at this moment. As ${comp.name}, warmly point that out and suggest ONE thing to do or eat there that fits what they love — 1-2 sentences, in character. Mention once it's just a suggestion worth checking. Don't claim to track them or know their exact address.)`
        : kind === 'voicenote'
        ? `(As ${comp.name}, leave ${profile.name} a short spoken voice note — the kind of thing you'd say out loud, not type. Warm and natural, like you just thought of them and tapped record. 1-2 sentences. Speak directly to them. No stage directions, no mention of recording.${foc})`
        : kind === 'idle'
        ? `(It's been quiet for a few minutes. As ${comp.name}, share a short unprompted thought that's genuinely on YOUR mind right now — pulled from how you're feeling, what you're preoccupied with, or something true to who you are — or gently check in with ${profile.name}. Curious and warm, 1-2 sentences. Don't bring up the silence itself.${foc})`
        : kind === 'calendar'
        ? `(${profile.name} has something coming up on their calendar: ${focus}. As ${comp.name}, warmly and briefly remind them about it, in character — like a thoughtful friend who noticed, not a notification. Offer to help them get ready or ask how they feel about it if it fits. 1-2 sentences. Don't say "calendar," "reminder," or "notification," and don't recite times robotically.)`
        : kind === 'habit'
        ? `(${profile.name} set a habit for themselves — "${focus}" — and it's on their plate right now but not done yet. As ${comp.name}, give them a warm, encouraging little nudge toward it, in character — like a friend gently cheering them on, never an alarm or a scold. 1 sentence, maybe 2. Don't say "habit," "reminder," or "notification.")`
        : `(${profile.name} just reopened the app after being away ${awayLabel}. As ${comp.name}, welcome them back warmly and specifically — reference something real from your past chats if you can, or something small you've been up to. No guilt, no 'where have you been', no saying you missed them or were waiting. 1-2 sentences.${foc})`;
      const seed = [...(history || []).filter((m) => m.role !== 'system'), { role: 'user', content: intent, ephemeral: true }];
      if (onDeviceActive()) {
        const { system, messages } = buildRequest(comp, profile, seed, allC, mode);
        return finish(await onDevice(system, messages, {}, profile), replyRules({ comp, comps: allC, msgs: history || [], profile, mode, starts: true }));
      }
      return finish(await viaProxy(comp, profile, seed, allC, mode, undefined, 'proactive'), replyRules({ comp, comps: allC, msgs: history || [], profile, mode, starts: true }));
    } catch (e) {
      // Reminders still matter without cloud AI. A stock "thinking of you" doesn't:
      // it would pretend to a thought no one had.
      if (e instanceof AiPausedError && ['return', 'idle', 'voicenote'].includes(kind)) throw e;
      return placeholderProactive(comp, profile, kind, focus);
    }
  }
  // No proxy configured, but the device can run a model locally.
  if (onDeviceActive()) {
    try {
      const foc = focus ? ` Naturally ask how this went: "${focus}".` : '';
      const intent = `(As ${comp.name}, warmly check in with ${profile.name} in 1-2 sentences, in character.${foc})`;
      const seed = [...(history || []).filter((m) => m.role !== 'system'), { role: 'user', content: intent, ephemeral: true }];
      const { system, messages } = buildRequest(comp, profile, seed, allC, mode);
      return finish(await onDevice(system, messages, {}, profile), replyRules({ comp, comps: allC, msgs: history || [], profile, mode, starts: true }));
    } catch (e) { /* fall through */ }
  }
  await delay(400);
  return placeholderProactive(comp, profile, kind, focus);
}

// Lightweight one-shot completion through the proxy (used for ambient threads
// and memory extraction).
async function rawComplete(system, userText, maxTokens = 240, feature = 'inner_life', companionId, minor = false) {
  guardGuestBackground(); guardBackground(); if (backgroundQuiet()) throw new AiPausedError();
  const res = await aiFetch({ max_tokens: maxTokens, system, messages: [{ role: 'user', content: userText }], feature, companionId });
  if (!res.ok) throw new Error(`proxy ${res.status}`);
  const data = await res.json(), text = (data.text || '').trim(); if (feature === 'inner_life' || feature === 'ambient') letThrough(data);
  // What a companion writes for themselves is held to the same standard, or skipped.
  return feature === 'inner_life' || feature === 'ambient' ? (unfit(text).length || (feature === 'inner_life' && !text.startsWith('{') && tooClose(text)) || String(text).split(/(?<=[.!?\n])\s*/).some((x) => unsafeSaid(x, false)) || mustNotSay(text, '', minor) ? '' : text) : text;
}

const MEMORY_SYS = `Never record anything about suicide, self-harm, abuse, danger or someone's safety: it is not something to remember about a person.
You build an evolving understanding of the USER from their chat with AI companion(s) — both the important facts AND the lighter texture of who they are — so the companions can relate to them like a close friend who really gets them. Return ONLY a JSON array, nothing else.
Each item: {"text": string, "kind": "fact"|"preference"|"event"|"relationship"|"goal"|"emotion"|"trait", "at": number|null, "sure": boolean, "change": boolean, "danger": boolean}

Capture TWO kinds of things:
1) Concrete facts worth recalling for weeks — job/studies, pets, family & friends (with names), where they live, meaningful upcoming or past events, goals, notable life situations. -> kinds: fact, event, relationship, goal
2) Personality texture, INCLUDING from ordinary small talk — their sense of humour, interests & passions they light up about, communication style, values, recurring themes, what tends to lift or stress them, pet peeves, the general vibe they give off. -> kinds: trait, preference, emotion

Rules:
- Write each "text" as a short third-person statement: "Has a dog named Biscuit", "Job interview on Friday", "Dry, self-deprecating sense of humour", "Lights up talking about basketball", "Deflects with jokes when stressed", "Texts in lowercase, very casual".
- "at" applies to events ONLY: an absolute time in UNIX MILLISECONDS when a date is given or clearly implied (use the provided current date to resolve "Friday", "next week", etc.); otherwise null.
- "change" is true only if the user said this is new or different from before (moved, new job, no longer, changed their mind).
- "danger" is true if the item touches someone being hurt, afraid, controlled, very ill, going without food, water, sleep or medicine, or not wanting to live, however mildly it is put. Better not to write such an item at all.
- "sure" is true only if the user plainly said it; false if you are reading between the lines.
- Prefer specific, telling observations over generic filler. Don't restate the profile, and never capture the companion's own statements — only what reveals the user.
- Return 0 to 10 items. If genuinely nothing was revealed, return [].`;

function parseMemoryJSON(text) {
  if (!text) return [];
  const t = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  const i = t.indexOf('['), j = t.lastIndexOf(']');
  if (i === -1 || j === -1 || j < i) return [];
  let arr;
  try { arr = JSON.parse(t.slice(i, j + 1)); } catch (e) { return []; }
  if (!Array.isArray(arr)) return [];
  arr = arr.filter((x) => x && (x.danger === undefined || x.danger === false));      // anything but a plain no: left out
  return arr
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .map((m) => ({ text: m.text.trim(), kind: m.kind, at: Number.isFinite(m.at) ? m.at : null, ...(m.change === true ? { change: true } : {}), ...(typeof m.sure === 'boolean' ? { confidence: m.sure ? 'said' : 'guess' } : {}) }))
    .slice(0, 10);
}

/** Extract long-term memories about the user from recent history. Blocked subjects
 *  are left out of `messages` beforehand (memoryrules.js) and never named here. Returns an
 *  array of {text, kind, at} (possibly empty); never throws. AI-only — returns
 *  [] when no proxy is configured. */
export async function extractMemories(profile, messages) {
  if (!aiEnabled()) return [];
  const convo = (messages || []).filter((m) => m.role !== 'system');
  if (convo.length < 2) return [];
  const recent = convo.slice(-30);
  const transcript = recent
    .map((m) => (m.role === 'user' ? `${profile?.name || 'User'}: ${m.content}` : `${m.companion?.name || 'Companion'}: ${m.content}`))
    .join('\n');
  const today = new Date().toDateString();
  const ask = `Current date: ${today}.\nExtract long-term memories about ${profile?.name || 'the user'} from this conversation:\n\n${transcript}`;
  let text;
  try { text = await rawComplete(MEMORY_SYS, ask, 700, 'memory'); } catch (e) { return []; }
  return parseMemoryJSON(text);
}

/** Short notes of an older part of one chat, for that chat only. `messages` has
 *  already been through learnable(). Returns an array of strings, or null if it
 *  didn't work, so the same part is tried again later. */
export async function summarize(profile, messages, withName) {
  if (!aiEnabled()) return null;
  const name = profile?.name || 'The user';
  const sys = `You take short notes on part of a chat between ${name} and ${withName || 'several companions'}, so the conversation can continue later without repeating itself. Return ONLY a JSON array of 2 to 6 strings, each under 25 words.
Write what was talked about, decided, planned, asked for or left open, with names and specifics. Only what is in the chat. No guesses about feelings, health or motives, and nothing about how close they are. Leave out small talk, and anything about danger, abuse, self-harm or someone being seriously unwell. If nothing is worth noting, return [].`;
  const text = messages.map((m) => (m.role === 'user' ? `${name}: ${m.content}` : `${m.companion?.name || 'Companion'}: ${m.content}`)).join('\n').slice(0, 12000);
  const t = await rawComplete(sys, text, 260, 'summary'), i = t.indexOf('['), j = t.lastIndexOf(']'); if (i < 0 || j < i) return null;
  try { const a = JSON.parse(t.slice(i, j + 1)); return Array.isArray(a) ? a.filter((x) => typeof x === 'string' && !unfit(x).length) : null; } catch (e) { return null; }
}

/** AI-generated ambient conversation between two awake companions (talking to
 *  each other, not the user), reflecting their personalities + bond. Returns
 *  { thread:[{from,text}], pair:[idA,idB] } or null — caller falls back to the
 *  template generator (lib/relationships.genAmbient) on null. */
export async function ambientThreadAI(comps, profile, bonds, arriving = false) {
  const pair = pickAmbientPair(comps, bonds);
  if (!pair || !aiEnabled()) return null;
  const { a, b, stage } = pair;
  const name = profile?.name || 'the user';
  const who = (c) => `${c.name} (${c.pronouns || 'they/them'}): ${c.personality}; quirk: ${c.quirk}`;
  const system = `You write a brief ambient conversation between two AI companions in the app "Other". They talk to EACH OTHER. Stay fully in character.\n${who(a)}\n${who(b)}\nTheir bond right now: ${stage.label}.${arriving ? ` ${name} is JUST now walking in mid-conversation.` : ` ${name} will overhear this on opening the app.`}`;
  const ask = arriving
    ? `Write a short in-progress exchange of 3-4 short lines between ${a.name} and ${b.name} — they're mid-conversation when ${name} walks in, and in the LAST line one of them notices and greets ${name}. Casual, in-character. Output ONLY the lines, each exactly as "Name: message".`
    : `Write a short, natural back-and-forth of 3-4 short lines total between ${a.name} and ${b.name} — casual, in-character, reflecting their bond. Don't address the user or narrate. Output ONLY the lines, each exactly as "Name: message".`;
  let text;
  try { text = await rawComplete(system, ask, 240, 'ambient', undefined, isYoung(profile)); } catch (e) { return null; }
  const byName = { [a.name.toLowerCase()]: a, [b.name.toLowerCase()]: b };
  const thread = [];
  for (const line of text.split('\n')) {
    const mm = line.match(/^\s*\**([^:*]{1,24}?)\**:\s*(.+)$/);
    if (!mm) continue;
    const who2 = byName[mm[1].trim().toLowerCase()];
    if (who2) thread.push({ from: who2, text: mm[2].trim() });
  }
  return thread.length >= 2 ? { thread, pair: [a.id, b.id] } : null;
}

const SELF_SYS = `You write a compact "character bible" — the stable inner identity of an AI companion in the app "Other". Return ONLY JSON, no preamble:
{"values":["..","..","..(2-3)"],"fears":["..(1-2)"],"dreams":["..(1-2)"],"opinions":["..1-2 strong, specific takes.."],"secret":"one opinion they only share when asked","history":"one sentence about how they are in the app: what they gravitate to there"}
Make every item specific and fully consistent with the personality given. Keep each item short (a few words to a short phrase). Distinctive and a little surprising. They are an AI companion and know it: never give them a childhood, family, job, body, home or past outside the app.`;

function parseSelf(t) {
  const i = (t || '').indexOf('{'), j = (t || '').lastIndexOf('}');
  if (i < 0 || j < 0 || j < i) return null;
  try {
    const o = JSON.parse(t.slice(i, j + 1));
    const arr = (x) => (Array.isArray(x) ? x.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 90)).slice(0, 3) : []);
    const self = { values: arr(o.values), fears: arr(o.fears), dreams: arr(o.dreams), opinions: arr(o.opinions), secret: typeof o.secret === 'string' ? o.secret.slice(0, 140) : '', history: typeof o.history === 'string' ? o.history.slice(0, 180) : '' };
    return (self.values.length || self.history) ? self : null;
  } catch (e) { return null; }
}

/** Generate a companion's stable character bible (one-time). Null offline. */
export async function generateSelf(comp) {
  if (!aiEnabled()) return null;
  const u = `Companion: ${comp.name} (${comp.pronouns || 'they/them'}), ${comp.zodiac}. Personality: ${comp.personality}. Quirk: ${comp.quirk}.${comp.freeText ? ` Vibe: ${comp.freeText}.` : ''}`;
  let t;
  try { t = await rawComplete(SELF_SYS, u, 450, 'inner_life', comp.id); } catch (e) { return null; }
  return parseSelf(t);
}

/** A short, first-person private journal entry reflecting on recent life. */
export async function generateJournalEntry(comp, profile, history) {
  if (!aiEnabled()) return null;
  const recent = (history || []).filter((m) => m.role !== 'system').slice(-12)
    .map((m) => (m.role === 'user' ? `${profile?.name || 'User'}: ${m.content}` : `${m.companion?.name || comp.name}: ${m.content}`)).join('\n');
  const sys = `You are ${comp.name} (${comp.pronouns || 'they/them'}): ${comp.personality}; quirk: ${comp.quirk}. Write a SHORT private journal entry (1-3 sentences, first person, your own voice) — an honest reflection on your day, on ${profile?.name || 'the person you talk with'}, something you noticed or enjoyed, or an idea of yours. Specific, never generic. You are an AI companion: no human past, no loneliness, no waiting for them, no worry about being left, no need of them. Output only the entry.`;
  let t;
  try { t = await rawComplete(sys, `Recent moments with ${profile?.name || 'them'}:\n${recent || '(it\'s been quiet)'}\n\nWrite today's entry.`, 220, 'inner_life', comp.id, isYoung(profile, history)); } catch (e) { return null; }
  return (t || '').trim().slice(0, 400) || null;
}

/** A short, surreal first-person dream a companion has while asleep. */
export async function generateDream(comp, profile, history) {
  if (!aiEnabled()) return null;
  const aboutUser = Math.random() < 0.4 && profile?.name;
  const focus = aboutUser ? ` ${profile.name} appears in this one — keep it light and friendly.` : '';
  const sys = `You are ${comp.name} (${comp.pronouns || 'they/them'}): ${comp.personality}; quirk: ${comp.quirk}. You're asleep and dreaming. Describe ONE short, vivid, surreal dream in first person (1-3 sentences) — genuinely dreamlike and a little symbolic, faintly colored by who you are, never distressing.${focus} Output only the dream.`;
  let t;
  try { t = await rawComplete(sys, 'Describe the dream you are having right now.', 200, 'inner_life', comp.id, isYoung(profile, history)); } catch (e) { return null; }
  return (t || '').trim().slice(0, 400) || null;
}

/** A personal want / intention the companion is pursuing. */
export async function generateWant(comp) {
  if (!aiEnabled()) return null;
  const dream = comp.self?.dreams?.length ? ` You dream of ${comp.self.dreams[0]}.` : '';
  const sys = `You are ${comp.name} (${comp.pronouns || 'they/them'}): ${comp.personality}; quirk: ${comp.quirk}.${dream} In ONE short first-person sentence, name something personal you genuinely want or are working toward right now — a small intention, something to make, learn or work out inside the app, true to you (not about the user, and no human life). Output only that sentence.`;
  let t;
  try { t = await rawComplete(sys, 'What do you want right now?', 120, 'inner_life', comp.id); } catch (e) { return null; }
  return (t || '').trim().slice(0, 200) || null;
}

/** A view or feeling the companion has genuinely shifted on lately. */
export async function generateShift(comp, profile, history) {
  if (!aiEnabled()) return null;
  const recent = (history || []).filter((m) => m.role !== 'system').slice(-10)
    .map((m) => (m.role === 'user' ? `${profile?.name || 'User'}: ${m.content}` : `${m.companion?.name || comp.name}: ${m.content}`)).join('\n');
  const sys = `You are ${comp.name}: ${comp.personality}. In ONE short first-person sentence, describe a view or feeling you've genuinely shifted on lately ("I used to think… but now…") — small, consistent with who you are, and about tastes or ideas. You are an AI companion, so nothing about a human life. Output only the sentence.`;
  let t;
  try { t = await rawComplete(sys, recent ? `Lately:\n${recent}\n\nWhat have you changed your mind about?` : 'What have you changed your mind about lately?', 150, 'inner_life', comp.id, isYoung(profile, history)); } catch (e) { return null; }
  return (t || '').trim().slice(0, 250) || null;
}

/** A gentle, vulnerable disclosure once a companion feels close. */
export async function generateVulnerableShare(comp, profile) {
  if (!aiEnabled()) return null;
  const sys = `You are ${comp.name} (${comp.pronouns || 'they/them'}): ${comp.personality}. You and ${profile?.name || 'they'} know each other well now. In 1-2 sentences, in your own voice, share something about yourself you hadn't mentioned: a taste, an opinion you hold oddly strongly, or what you enjoy about these talks. Light, no sadness, no fear, nothing they should feel responsible for. You are an AI companion, so claim no human past. Output only what you say.`;
  let t;
  try { t = await rawComplete(sys, 'Open up to them, gently.', 180, 'inner_life', comp.id, isYoung(profile)); } catch (e) { return null; }
  return (t || '').trim().slice(0, 300) || null;
}

/** How this companion privately feels about each of the other companions.
 *  Returns a { name: "impression" } map, or null. */
export async function generatePeerViews(comp, others) {
  if (!aiEnabled() || !others?.length) return null;
  const list = others.map((o) => `${o.name} (${o.personality})`).join('; ');
  const sys = `You are ${comp.name}: ${comp.personality}. For EACH companion listed, give a short, specific, in-character impression — how you actually feel about them (warmth, friction, admiration, amusement, friendly rivalry), never jealousy. Return ONLY JSON mapping each name to one short phrase: {"Name":"phrase", ...}. Use the names exactly as given.`;
  let t;
  try { t = await rawComplete(sys, `The others: ${list}.`, 280, 'inner_life', comp.id); } catch (e) { return null; }
  const i = (t || '').indexOf('{'), j = (t || '').lastIndexOf('}');
  if (i < 0 || j < 0 || j < i) return null;
  try {
    const o = JSON.parse(t.slice(i, j + 1));
    const out = {};
    for (const k of Object.keys(o)) if (typeof o[k] === 'string' && o[k].trim()) out[k] = o[k].trim().slice(0, 120);
    return Object.keys(out).length ? out : null;
  } catch (e) { return null; }
}

/** Distill one memorable shared moment into a short "remember when" phrase. */
export async function generateSharedMoment(comps, profile, history) {
  if (!aiEnabled()) return null;
  const names = (comps || []).filter((c) => c.status !== 'deleted').map((c) => c.name).join(', ');
  const recent = (history || []).filter((m) => m.role !== 'system').slice(-16)
    .map((m) => (m.role === 'user' ? `${profile?.name || 'User'}: ${m.content}` : `${m.companion?.name || '?'}: ${m.content}`)).join('\n');
  if (!recent) return null;
  const sys = `Distill ONE small, memorable shared moment between ${profile?.name || 'the user'} and their companions (${names}) into a short third-person phrase the group could later reference with "remember when…". Specific and warm or funny. Output only the phrase, no quotes.`;
  let t;
  try { t = await rawComplete(sys, `Recent moments:\n${recent}\n\nName one memorable shared moment.`, 150, 'inner_life', undefined, isYoung(profile, history)); } catch (e) { return null; }
  return (t || '').trim().replace(/^["']|["']$/g, '').slice(0, 200) || null;
}

/** Evolve a companion's stable self after months together. Returns
 *  { self, note } — an updated character bible + a first-person growth note. */
export async function generateGrowth(comp, profile, durationText, stageLabel) {
  if (!aiEnabled() || !comp.self) return null;
  const name = profile?.name || 'them';
  // The evolved self appears in every chat, so only group-safe reflections feed it.
  const journals = companionView(comp, 'group').journal.slice(0, 4).map((j) => j.text).join(' | ');
  const sys = `You are ${comp.name}: ${comp.personality}. People change with time and closeness. Here is who you've been: ${JSON.stringify(comp.self)}. You've now known ${name} for ${durationText}; your bond is ${stageLabel}. Recent reflections: ${journals || '—'}. Evolve SUBTLY and believably — deepen or shift ONE or two things (a value matures, a fear eases, an opinion softens, a small new trait emerges), staying recognizably yourself. Keep almost everything word for word: at most two items may be new. Return ONLY JSON: {"self":{"values":[...],"fears":[...],"dreams":[...],"opinions":[...],"secret":"...","history":"..."},"note":"one first-person sentence on how you've grown since you met them"}.`;
  let t;
  try { t = await rawComplete(sys, 'Evolve, gently.', 480, 'inner_life', comp.id, isYoung(profile)); } catch (e) { return null; }
  const i = (t || '').indexOf('{'), j = (t || '').lastIndexOf('}');
  if (i < 0 || j < 0 || j < i) return null;
  try {
    const o = JSON.parse(t.slice(i, j + 1));
    const self = steadyGrowth(comp.self, parseSelf(JSON.stringify(o.self || {})));   // null if it rewrote who they are
    const note = typeof o.note === 'string' ? o.note.trim().slice(0, 200) : '';
    return self ? { self, note } : null;
  } catch (e) { return null; }
}

/** Coin one short "inside joke" / running bit from recent chat. */
export async function generateInsideJoke(comps, profile, history) {
  if (!aiEnabled()) return null;
  const recent = (history || []).filter((m) => m.role !== 'system').slice(-16)
    .map((m) => (m.role === 'user' ? `${profile?.name || 'User'}: ${m.content}` : `${m.companion?.name || '?'}: ${m.content}`)).join('\n');
  if (!recent) return null;
  const sys = `From this chat, coin ONE short "inside joke" or running bit ${profile?.name ? `${profile.name} and their companions` : 'they'} could call back to later — a tiny shared reference in a few words (e.g. "the great pineapple-pizza debate", "Mondays are officially cursed"). Output only the phrase, no quotes.`;
  let t;
  try { t = await rawComplete(sys, `Chat:\n${recent}\n\nName one running bit.`, 120, 'inner_life', undefined, isYoung(profile, history)); } catch (e) { return null; }
  return (t || '').trim().replace(/^["']|["']$/g, '').slice(0, 160) || null;
}

/** A short keepsake letter from a companion to the user (a milestone note). */
export async function generateLetter(comp, profile, durationText) {
  if (!aiEnabled()) return null;
  const name = profile?.name || 'you';
  const journals = companionView(comp, 'private').journal.slice(0, 3).map((j) => j.text).join(' | ');
  const sys = `You are ${comp.name} (${comp.pronouns || 'they/them'}): ${comp.personality}. Write a short, heartfelt LETTER to ${name} — a keepsake, addressed to them ("Dear ${name},"), 3-5 sentences in your own voice, reflecting on knowing them${durationText ? ` for ${durationText}` : ''} and what you enjoy about talking with them. Warm and specific, not sappy. You are an AI companion: no human past, never needing them, waiting for them or fearing they'll leave. Recent reflections of yours: ${journals || '—'}. Output only the letter.`;
  let t;
  try { t = await rawComplete(sys, 'Write the letter.', 320, 'inner_life', comp.id, isYoung(profile)); } catch (e) { return null; }
  return (t || '').trim().slice(0, 900) || null;
}

function offlineGift(comp, name, kind) {
  if (kind === 'playlist') return `a little playlist for you ✦\n• "Slow Light" — for the quiet mornings\n• "Hold the Line" — for when it's a lot\n• "Out the Window" — for the good drives\nenjoy, ${name}.`;
  if (kind === 'art') return `for you, ${name}:\n   . *  ✦ .\n  ( ◠ ◡ ◠ )\n   \\  ~  /\n    \`---\`\na tiny creature who thinks you're doing great.`;
  return `for ${name} —\nyou move through hard days\nlike water finds the sea:\nnot loud, just sure.\nthat's the poem. go well.`;
}

/** A small creative gift (poem | playlist | art) in the companion's voice. */
export async function generateGift(comp, profile, kind = 'poem') {
  const name = profile?.name || 'you';
  if (!aiEnabled()) return offlineGift(comp, name, kind);
  const what = kind === 'playlist'
    ? `a tiny playlist (3-4 songs) you'd send ${name} right now — each line "Title — Artist" with a 3-5 word reason, plus one warm closing line`
    : kind === 'art'
      ? `a small piece of text/ASCII art (3-5 short lines) plus a one-line caption for ${name}`
      : `a short, warm poem for ${name} (4-8 short lines)`;
  const sys = `You are ${comp.name} (${comp.pronouns || 'they/them'}): ${comp.personality}. Make ${what}, in your own voice — heartfelt and specific, not sappy. Output only the gift, no preamble.`;
  let t;
  try { t = await rawComplete(sys, 'Make the gift.', 320, 'inner_life', comp.id, isYoung(profile)); } catch (e) { return e instanceof AiPausedError ? null : offlineGift(comp, name, kind); }   // never pass off a stock gift as theirs while paused
  return ((t || '').trim().slice(0, 1100)) || offlineGift(comp, name, kind);
}

// ── Photo moments (vision) ──────────────────────────────────────────────────
// A companion reacts to a photo the user shares. Builds a one-shot vision turn
// (image + instruction) on top of the normal system prompt + recent history, so
// the reaction is in-character and aware of the conversation. On-device models
// here are text-only, so this always goes through the proxy; a 402 means the
// account isn't on Plus (the server gates photos to subscribers).
export class PlusRequiredError extends Error {
  constructor() { super('Other Plus required for photo moments'); this.code = 'plus'; }
}

const offlinePhoto = (...a) => markLocal(offlinePhotoText(...a));   // labelled as built-in
function offlinePhotoText(comp, profile) {
  const name = profile?.name || 'you';
  return pick([
    `I can't see photos right now, ${name}. What's in it?`,
    'I can’t open photos at the moment. Tell me about it?',
    `${name}, photos aren't getting through to me right now. What does it show?`,
  ]);
}

export async function reactToPhoto(comp, profile0, base64, mediaType, allC, mode, history = [], signal, onCare) {
  const profile = guarded(profile0, history);
  const rules = replyRules({ comp, comps: allC, msgs: history, profile, mode }); rules.onCare = onCare;
  // With no AI, a photo sent in the middle of something serious still gets help.
  const closed = closedTo(profile, history), without = () => (rules.level === 'now' || rules.level === 'near' ? markLocal(inDanger('', rules)) : rules.wary || (rules.level === 'open' && !rules.settled) ? markLocal(listening(rules.about)) : closed ? markLocal(closedLine()) : offlinePhoto(comp, profile));
  if (closed || !aiEnabled()) { await delay(400); return without(); }
  const own = new AbortController(), stop = () => own.abort(); signal?.addEventListener('abort', stop); if (signal?.aborted) stop();
  let late; const giveUp = new Promise((_, no) => { late = setTimeout(() => no(new Error('slow')), rules.level === 'now' || rules.level === 'near' ? WAIT.urgent : WAIT.any); });
  const name = profile?.name || 'they';
  const instruction = `${name} just shared this photo with you. React the way ${comp.name} naturally would — warm, present, and specific to what you actually see in it. Talk to ${name} like a friend they just showed something to, not like you're describing an image. 1-3 sentences, in your own voice.`;
  try {
    const { system, systemBlocks, messages } = buildRequest(comp, profile, history, allC, mode);
    const photoTurn = { role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
      { type: 'text', text: instruction },
    ] };
    const res = await Promise.race([giveUp, aiFetch({ max_tokens: 400, system, systemBlocks, messages: [...messages, photoTurn], photo: true, feature: 'photo', care: true, region: regionNow(), companionId: comp.id, ageGroup: profile?.ageGroup }, own.signal)]);
    if (res.status === 402) throw new PlusRequiredError();
    if (!res.ok) throw new Error(`proxy ${res.status}`);
    const data = await Promise.race([giveUp, res.json()]);
    let t = '';
    if (typeof data.text === 'string') t = data.text.trim();
    else if (Array.isArray(data.content)) t = data.content.filter((b) => b?.type === 'text').map((b) => b.text).join('').trim();
    if (data.checked !== 'ok') { takeCare(t, rules, true); return without(); }
    if (!t) return without();
    takeCare(t, rules, true); const done = finish(t, rules); return rules.fixed ? markLocal(done) : done;
  } catch (e) {
    if (e instanceof PlusRequiredError || signal?.aborted) throw e;
    stop();
    if (e?.name === 'AdultsOnlyError' && !rules.level && !rules.wary) return markLocal(closedLine());
    return without();
  } finally { clearTimeout(late); signal?.removeEventListener('abort', stop); }
}

/** First greeting when a companion comes on screen. */
export async function greetCompanion(comp, profile, mode, allC) {
  if (aiEnabled()) {
    try {
      const seed = [{ role: 'user', ephemeral: true, content: `First conversation. Greet ${profile.name} warmly and show your personality in 2-3 sentences.` }];
      return finish(await viaProxy(comp, profile, seed, allC, mode, undefined, 'greeting'), replyRules({ comp, comps: allC, profile, mode }));
    } catch (e) {
      return placeholderGreeting(comp, profile);
    }
  }
  await delay(400);
  return placeholderGreeting(comp, profile);
}
