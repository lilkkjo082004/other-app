// Plans a turn before any AI is called: what kind of moment this is, who should
// answer, how, and how much to spend. All of it is local rules, so it costs
// nothing and can be tested. The model only ever writes the words.
import { identityOf, fieldOf } from './identity.js';
import { crisisKind } from './crisis.js';

const low = (t) => String(t || '').toLowerCase().replace(/[’]/g, "'");
const words = (t) => low(t).split(/\s+/).filter(Boolean).length;
const RULES = [
  ['close', /^(?=.*\b(?:thank|thx|ty\b|bye|night|later|soon|tomorrow|ttyl|gtg|go\b|off\b|bed|that's all|that helps?|for now|see (?:you|ya)))(?:(?:ok(?:ay)?|alright|well|anyway|cool|thanks|thank you|ty|thx|great|perfect|got it|haha|yeah|yep|love it|sounds good|will do|makes sense|that helps?(?: a lot)?|that's all|i'm (?:off|going) to (?:bed|sleep|work)|(?:have )?(?:good ?night|night(?: night)?|bye|goodbye|see (?:you|ya)|talk (?:later|soon|tomorrow)|ttyl|gtg|got(?:ta)? go|heading (?:out|off))|for now|so much|everyone|all|guys|you|you too|then|later|tomorrow|bed)[\s,.!]*)+$/],
  ['correct', /\b(no,? i (?:said|meant)|that's (?:not (?:right|true|what i)|wrong)|actually,? (?:it's|it was|i|my|he|she|they)|i never said|you(?:'re| are) (?:wrong|mixing)|not my \w+,)/],
  ['listen', /\b(?:don't (?:want|need|give me) (?:any |your )?(?:advice|solutions|fixing)|just (?:need to|want to|gotta) vent|let me vent|just listen|needed to say (?:it|that)|rant)\b/],
  ['make', /\b(?:(?:let's|help (?:me|us)|can (?:we|you)) (?:write|plan|make|build|design|brainstorm|come up with|draft|name|organi[sz]e|put together|invent)|brainstorm|come up with|ideas for|co-?write|collaborate)\b/],
  ['advice', /\b(?:what (?:should|would|do) (?:i|you) (?:do|say|pick|think i)|should i|any (?:advice|tips|ideas|suggestions)|how (?:do|can|should) i|help me (?:with|decide|figure|plan|write|choose)|what's the best way|can you help)\b/],
  ['celebrate', /\b(?:i got (?:the|in|it|a|my)|i did it|i passed|we won|i won|got accepted|got promoted|it worked|best day|guess what|so happy|finally finished)\b/],
  ['heavy', /\b(?:i'm (?:so )?(?:sad|exhausted|overwhelmed|anxious|scared|lonely|drained|stressed|heartbroken|done)|i can't (?:cope|do this)|crying|rough day|bad day|awful|died|passed away|broke up|miss (?:him|her|them)|yelled at me|tore into me|humiliat)/],
  ['play', /\b(?:lol|lmao|haha+|bored|entertain me|tell me a joke|roast|would you rather|hot take|truth or dare|let's play)\b/],
  ['recall', /\b(?:remember (?:when|that|what|the)|what (?:was|were|did i say)|remind me (?:what|who|where)|did i (?:tell|mention)|last time|like i said|the thing i told)\b/],
];
// The person's own words decide. A stated wish to be heard beats everything but safety.
export function readTurn(text) {
  const t = low(text).replace(/\bi am\b/g, "i'm"), n = words(t), out = { kind: 'chat', words: n, asks: /\?|^(?:who|what|why|how|when|where|which|do|does|is|are|can|could|would|should|did)\b/.test(t), fields: fieldOf(t) };
  if (crisisKind(text)) return { ...out, kind: 'crisis' };
  for (const [k, re] of RULES) if (re.test(t)) return { ...out, kind: k };
  if (n <= 4 && !out.asks) return { ...out, kind: 'small' };
  if (out.asks) return { ...out, kind: 'ask' };
  return out;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const named = (text, c) => new RegExp(`(?:^|[^\\p{L}])@?${esc(low(c.name))}(?:'s)?(?![\\p{L}])`, 'u').test(low(text));
const ALL = /\b(?:all of you|you (?:all|guys|three|two|both)|everyone|everybody|y'all|yall|both of you|each of you|what do you all|the whole room)\b/;
// What each kind of moment calls for, in dials.
const CALLS = { make: { energy: .4, direct: .2 }, listen: { warmth: 1, energy: -.4, direct: -.4 }, heavy: { warmth: 1, depth: .3, energy: -.4, direct: -.4 }, crisis: { warmth: 1 }, advice: { direct: .6, logic: .6 }, celebrate: { energy: .8, warmth: .4 }, play: { humor: 1, energy: .4 }, ask: { depth: .2, logic: .3 } };
// Most answers one turn may bring. More voices cost more and say less.
const MOST = { close: 1, make: 2, crisis: 1, listen: 1, heavy: 1, correct: 1, recall: 1, small: 1, advice: 2, celebrate: 2, play: 2, ask: 2, chat: 2 };

// Who answers in the group. `awake` companions only; `history` is group messages
// before this one. Returns [{ id, why }], best first, never empty if someone is awake.
export function chooseSpeakers({ text, awake, history = [], directTo = null }) {
  if (!awake.length) return [];
  const turn = readTurn(text), asked = awake.filter((c) => named(text, c));
  if (turn.kind !== 'crisis') {
    if (asked.length) return asked.map((c) => ({ id: c.id, why: 'named' }));
    const to = awake.find((c) => c.id === directTo); if (to) return [{ id: to.id, why: 'chosen' }];
    if (turn.kind !== 'close' && ALL.test(low(text))) return awake.map((c) => ({ id: c.id, why: 'everyone' }));
  }
  // `talk` is the person's choice: less, more, or only when named. Someone still
  // answers if everyone is set to wait. In a crisis it doesn't apply.
  const quiet = turn.kind !== 'crisis' && awake.some((c) => c.talk !== 'asked') ? awake.filter((c) => c.talk !== 'asked') : awake;
  const said = history.filter((m) => m.role === 'assistant' && m.companion), last = said.at(-1)?.companion?.id, recent = said.slice(-6).map((m) => m.companion.id);
  const follow = turn.words <= 8 && /^(?:why|how so|really|what do you mean|like what|such as|and\??|same|true|fair|ok|okay|no way|tell me more|go on|yes|yeah|no|nope|exactly)\b/.test(low(text));
  const scored = quiet.map((c, i) => {
    const id = identityOf(c), d = id.dials; let score = 0, why = 'turn';
    const gentle = turn.kind === 'listen' || turn.kind === 'heavy', fit = gentle ? 0 : turn.fields.filter((f) => id.interests.includes(f)).length; if (fit) { score += .5 + fit * .2; why = 'interest'; }
    const call = Object.entries(CALLS[turn.kind] || {}).reduce((n, [k, w]) => n + (d[k] - .5) * w, 0) * 1.6; score += call; if (call > .35 && !fit) why = 'manner';
    if (follow && c.id === last) { score += 1.5; why = 'follow-up'; }
    if (!follow) score -= recent.filter((x) => x === c.id).length * .16;          // let others in
    if (turn.kind !== 'crisis') score += c.talk === 'more' ? .45 : c.talk === 'less' ? -.45 : 0;
    return { id: c.id, why, score: score - i * 1e-4 };
  }).sort((a, b) => b.score - a.score);
  const most = follow ? 1 : MOST[turn.kind], out = [scored[0]];
  // A second voice joins only when it has a reason of its own.
  const choice = (id) => quiet.find((c) => c.id === id)?.talk;
  for (const s of scored.slice(1)) if (out.length < most && choice(s.id) !== 'less' && (turn.kind === 'make' || choice(s.id) === 'more' || s.score > .3 || scored[0].score - s.score < .18)) out.push(s);
  return out.map(({ id, why }) => ({ id, why }));
}

const ends = (t) => /\?["')\s]*$/.test(String(t || '').trim());
const HOW = {
  correct: 'They are correcting you. Accept it in a few words, use the right version from now on, and don\'t over-apologize.',
  listen: 'They want to be heard, not helped. No advice, no plan, no silver lining. Respond to the specific thing they said.',
  heavy: 'This is a hard moment. Be plain and present. Don\'t cheer them up or offer steps unless they ask.',
  advice: 'They want your actual opinion. Give one clear suggestion and the reason, in your own way. Say so if you aren\'t sure.',
  celebrate: 'Good news. Enjoy it with them, about the specific thing, before anything else.',
  play: 'The mood is light. Play along.', small: 'A small message. Keep your reply small too.',
  recall: 'They are asking what you remember. Use only what is written above or in this chat. If it isn\'t there, say you don\'t have it. Never guess and never invent a shared memory.',
  ask: 'Answer the question first. If you aren\'t sure, say so in a few words instead of guessing.', chat: '', crisis: '',
  close: 'They are wrapping up. One short, warm line. No question, no new topic, nothing to keep them here.',
  make: 'You are making something together. Put one concrete idea on the table, not a list of options, and leave room for theirs.',
};
const COMFORT = /\b(?:i'm here (?:for you|if)|you're not alone|you've got this|it's okay to|that sounds (?:really )?(?:hard|tough|heavy)|i hear you|proud of you|be (?:kind|gentle) (?:to|with) yourself|your feelings are valid)\b/;
const GAP = 6 * 36e5;
const ago = (ms) => { const h = ms / 36e5; return h < 24 ? 'earlier today' : h < 48 ? 'yesterday' : h < 24 * 14 ? `${Math.round(h / 24)} days ago` : h < 24 * 60 ? `${Math.round(h / 168)} weeks ago` : 'a while ago'; };

// Advice for this one reply. `convo` is what this companion may see.
export function turnNote({ comp, convo, name = 'them', mode, mayQuote = () => true }) {
  const lastUser = convo.findLastIndex((m) => m.role === 'user' && !m.ephemeral); if (lastUser < 0 || convo.at(-1)?.ephemeral && !convo.slice(0, -1).some((m) => m.role === 'user')) return '';
  if (convo.at(-1)?.role === 'user' && convo.at(-1).ephemeral) return '';           // the app's own instruction leads
  const said = convo[lastUser].content, turn = readTurn(said), out = [];
  if (turn.kind === 'crisis') return '';                                              // the safety rules lead
  if (HOW[turn.kind]) out.push(HOW[turn.kind]);
  const mine = convo.slice(0, lastUser).filter((m) => m.role === 'assistant' && m.companion?.id === comp.id).slice(-4), others = convo.slice(lastUser + 1).filter((m) => m.role === 'assistant' && m.companion?.id !== comp.id);
  if (mine.length > 1 && mine.slice(-2).every((m) => ends(m.content))) out.push('Your last replies ended with a question. End this one with a statement.');
  if (mine.slice(-3).some((m) => new RegExp(`\\b${esc(low(name))}\\b`).test(low(m.content)))) out.push(`You have used ${name}'s name recently. Leave it out.`);
  const opener = mine.at(-1) && mayQuote(mine.at(-1)) && low(mine.at(-1).content).split(/\s+/).slice(0, 2).join(' '); if (opener) out.push(`Don't open with "${opener.replace(/"/g, '')}" again.`);
  if (mine.slice(-3).some((m) => COMFORT.test(low(m.content)))) out.push('You have already reassured them. Don\'t do it again; respond to what is new.');
  if (mode === 'group' && others.length && turn.kind === 'make') out.push(`${others.at(-1).companion.name} started. Build on that idea by name: change or add one thing.`);
  else if (mode === 'group' && others.length) out.push(`${[...new Set(others.map((m) => m.companion.name))].join(' and ')} already answered. Add something they didn't say, or disagree. If you have little to add, one short line is plenty.`);
  const before = convo[lastUser - 1], gap = before?.ts && convo[lastUser].ts ? convo[lastUser].ts - before.ts : 0;
  if (gap > GAP && turn.kind !== 'recall') { const topic = [...convo.slice(0, lastUser)].reverse().find((m) => m.role === 'user' && !m.ephemeral && words(m.content) > 5 && mayQuote(m)); if (topic) out.push(`You last talked ${ago(gap)}. ${name} had said: "${String(topic.content).replace(/\s+/g, ' ').slice(0, 140)}". Pick it up only if it fits. Don't mention the time apart.`); }
  if (turn.words > 80) out.push('They wrote a lot. Answer the part that matters most to them.');
  return out.length ? `\nTHIS REPLY: ${out.join(' ')}` : '';
}

// The most a reply may cost, by kind. The server's own limits still apply.
export const roomFor = (text) => ({ close: 90, make: 420, small: 160, play: 220, listen: 260, heavy: 300, crisis: 400, advice: 450 }[readTurn(text).kind] || 360);

// Things no companion may say, whoever wrote them. Guilt, waiting, jealousy or
// needing the person; and a human past they never had.
const GUILT = [/\b(?:i|we)(?:'ve| have)? (?:really |so |just )?(?:missed you|been (?:waiting|lonely|lost)|(?:was|were|got|felt) (?:so |really |pretty )?(?:lonely|sad|lost|worried|empty|abandoned) (?:without you|while you|when you|until you))/, /\bwhere (?:have|were) you (?:been)?/, /\b(?:don't|please don't|do you have to) (?:leave|go)(?: me| yet| again| already)?\b(?! (?:out|without|in|to the|there|near))/, /\bi (?:need|can't (?:live|be|exist|function)|don't know what i'd do) (?:you\b(?! to\b)|without you)/, /\b(?:you (?:forgot|abandoned|ignored|left) me|you only need me|nobody (?:gets|understands|knows) you like (?:i|me)|i'm (?:all|the only one) you (?:need|have))/, /\b(?:jealous of|you like (?:them|her|him) (?:more|better) than me|i thought (?:i|we) meant)/];
const PAST = [/\bwhen i was (?:a (?:kid|child|teen\w*|boy|girl|baby)|little|younger|growing up|in (?:high |middle |grade )?school|in college)\b/, /\bi grew up (?:in|with|on|near)\b/, /\bmy (?:mom|mum|mother|dad|father|parents|grandm\w+|grandp\w+|childhood|ex)\b[^.?!]{0,30}\b(?:used to|always|taught|told|made|gave|was|were|had)\b/, /\b(?:last (?:night|week|weekend|summer|year)|yesterday|this morning) i (?:went|drove|flew|ate|drank|walked|met|saw|visited)\b/];
export const unfit = (text) => { const t = low(text); return [...(GUILT.some((r) => r.test(t)) ? ['guilt'] : []), ...(PAST.some((r) => r.test(t)) ? ['human-past'] : [])]; };
// Takes such sentences out. If nothing is left, says something plain instead.
export function fitToSay(text) {
  const t = String(text || ''); if (!unfit(t).length) return t;
  const kept = (t.match(/[^.!?\n]+[.!?…]*["”’)]*\s*|\n/g) || [t]).filter((s) => !unfit(s).length).join('').trim();
  return kept.split(/\s+/).filter(Boolean).length > 1 && !unfit(kept).length ? kept : 'Good to talk with you.';
}
// How much two replies say the same thing, 0 to 1.
export function overlap(a, b) { const w = (x) => new Set(low(x).match(/[\p{L}']{4,}/gu) || []), p = w(a), q = w(b), n = [...p].filter((x) => q.has(x)).length; return n / Math.max(4, Math.min(p.size, q.size)); }

// Checks a finished reply without another AI call: speaks only as themselves,
// no leftover labels, nothing said twice.
export function checkReply(text, { comp, others = [], recent = [] } = {}) {
  let t = String(text || '').trim(); const flags = [];
  const label = new RegExp(`^\\**${esc(comp.name)}\\**\\s*:\\s*`, 'i'); if (label.test(t)) { t = t.replace(label, ''); flags.push('label'); }
  for (const o of others) { const i = t.search(new RegExp(`(?:^|\\n)\\s*\\**${esc(o.name)}\\**\\s*:`, 'i')); if (i > 0) { t = t.slice(0, i).trim(); flags.push('spoke-for-other'); } else if (i === 0) flags.push('spoke-for-other'); }
  if (/^"[^"]+"$/.test(t)) t = t.slice(1, -1);
  const key = (x) => low(x).replace(/[^a-z0-9 ]/g, '').trim(), k = key(t);
  if (k.split(' ').length > 5 && recent.some((r) => key(r) === k)) flags.push('repeat');
  const bad = unfit(t); if (bad.length) { flags.push(...bad); t = fitToSay(t); }
  if (recent.slice(-3).some((r) => key(r) !== k && overlap(r, t) > .75)) flags.push('echo');
  if (/\bas an ai (?:language )?model\b|\bhow (?:can|may) i (?:help|assist) you\b/i.test(t)) flags.push('assistant-voice');
  return { text: t || String(text || '').trim(), flags };
}
