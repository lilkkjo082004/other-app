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
  ['listen', /\b(?:don't (?:want|need|give me) (?:any |your )?(?:advice|solutions|fixing)|not (?:looking for|asking for|after) (?:advice|solutions|answers|a fix)|no advice|(?:can|could) i (?:just )?(?:vent|rant|complain)|need(?:ed)? to vent|off my chest|hear me out|need (?:someone|somebody) to (?:listen|hear)|just (?:need to|want to|gotta) vent|let me vent|just listen|needed to say (?:it|that)|rant incoming)\b/],
  ['plan', /\b(?:(?:help me )?plan (?:my|the|out my) (?:day|week|morning|evening|afternoon|weekend)|(?:what|which) (?:one )?should i (?:do|start with|tackle|work on)(?: \w+)? (?:today|first|next|tonight|this (?:morning|afternoon|evening|week))|where (?:do|should) i (?:even )?(?:start|begin)|(?:so|too) much to do|prioriti[sz]e (?:my|this|today)|what's (?:the )?most important today)\b/],
  ['make', /\b(?:(?:let's|help (?:me|us)|can (?:we|you)) (?:write|plan|make|build|design|brainstorm|come up with|draft|name|organi[sz]e|put together|invent)|brainstorm|come up with|ideas for|co-?write|collaborate)\b/],
  ['advice', /\b(?:what (?:should|would|do) (?:i|you) (?:do|say|pick|suggest|recommend|think i)|what(?:'d| would) you do|should i|tell me what to do|wdyt|what's your take|(?:any )?thoughts on|worth it\?|is it a (?:bad|good) idea|which (?:one )?(?:should|would)|what can i do|i don't know what to do|any (?:advice|tips|ideas|suggestions)|how (?:do|can|should) i|help me (?:with|decide|figure|plan|write|choose)|what's the best way|can you help)\b/],
  ['celebrate', /\b(?:i got (?:the (?:job|part|place|lease|offer|house|keys)|in\b|it\b|hired|a (?:raise|job|promotion|yes)|my (?:degree|results|licen[cs]e))|i did it|we did it|nailed it|it's official|i passed|good news|we won|i won|got (?:hired|accepted|promoted)|it worked|best day|guess what|so happy|finally finished)\b/],
  ['heavy', /\b(?:i'm (?:so |really |just |very |completely |totally )*(?:sad|exhausted|overwhelmed|anxious|scared|lonely|drained|stressed|heartbroken|done|devastated|miserable|burn(?:t|ed) out|struggling|falling apart|at my limit)|i feel (?:so |really )?(?:awful|terrible|empty|alone|lost|sad|like crap|like giving up)|can't stop crying|worst (?:day|week)|too much right now|i can't (?:cope|do this)|lost my (?:job|mom|dad|mother|father|dog|cat|brother|sister|friend)|crying|rough day|bad day|awful|died|passed away|broke up|miss (?:him|her|them)|yelled at me|tore into me|humiliat)/],
  ['play', /\b(?:lol|lmao|haha+|bored|entertain me|tell me a joke|roast|would you rather|hot take|truth or dare|let's play)\b/],
  ['recall', /\b(?:remember (?:when|that|what|the)|what (?:was|were|did i say)|remind me (?:what|who|where)|did i (?:tell|mention)|last time|like i said|the thing i told)\b/],
];
// One alarming or cheerful word isn't enough. These take a hint back.
const FIGURE = /\b(?:phone|battery|laptop|computer|wi-?fi|internet|car|tv|charger|app|game|plant|houseplant)\b[^.?!]{0,20}\bdied\b|\b(?:died|dying|crying|dead) (?:of )?(?:laughing|laughter|from laughing)|\bawful(?:ly)? (?:good|nice|cute|sweet|close|quiet)\b|\bi'm (?:so )?done (?:with|for (?:the|today)|at|by|eating|cleaning)|\bmiss (?:him|her|them) (?:in|on) (?:the )?(?:show|game|team)/;
const NEGATED = /\b(?:not|isn't|wasn't|no longer|never) (?:really |even |that |so |too |a )?(?:sad|anxious|scared|lonely|stressed|overwhelmed|awful|exhausted|bad day)\b/;
// Cheerful words that are often meant the other way round.
const WRY = /\b(?:oh,? (?:great|wonderful|fantastic|perfect|joy|good|yay)|just (?:great|perfect|wonderful|fantastic|what i needed)|(?:great|fantastic|wonderful|perfect|lovely),? (?:another|more|now)|thanks a lot,|yeah,? right|how lovely|living the dream|love that for me|best day ever|what a (?:treat|joy)|can't wait to (?:clean|do my taxes|work|sit through|wake up))\b/;
const LAUGH = /\b(?:lol|lmao|haha+|jk)\b|😂|🤣|🙃/;
const VAGUE = /^(?:help|help me|can you help(?: me)?|i need (?:help|something|you to help)|what do i do|(?:any )?thoughts|ideas|well|so|idk|i don't know|what now|this|do it|the thing|you know what i mean|and now)[\s?.!…]*$/;
const OTHER_WORDS = /(?:^|\s)(?:que|porque|estoy|tengo|muy|pero|hoy|quiero|c'est|je|suis|pas|mais|avec|aujourd'hui|ich|nicht|und|aber|heute|bin|habe|eu|estou|não|nao|muito|hoje|sono|oggi|molto|perché|io|ik|niet|maar|vandaag|jestem|nie|bardzo)(?=\s|[,.!?]|$)/g;
export const foreign = (t) => { const x = low(t), letters = (x.match(/\p{L}/gu) || []).length; return letters > 1 && ((x.match(/[^\p{Script=Latin}\P{L}]/gu) || []).length / letters > 0.4 || (x.match(OTHER_WORDS) || []).length >= 2); };

// What kind of moment this is, from the person's own words. Several signs are
// weighed together, and when they don't agree it says so (`unsure`) instead of
// guessing: 'tone', 'language' or 'request'. It never decides how someone feels.
export function readTurn(text) {
  const t = low(text).replace(/\bi am\b/g, "i'm"), n = words(t), out = { kind: 'chat', words: n, asks: /[?？؟]|^(?:who|what|why|how|when|where|which|do|does|is|are|can|could|would|should|did)\b/.test(t), fields: fieldOf(t), unsure: null };
  if (crisisKind(text)) return { ...out, kind: 'crisis' };
  if (foreign(text)) return { ...out, unsure: 'language' };
  if (VAGUE.test(t)) return { ...out, kind: 'vague', unsure: 'request' };
  let hits = RULES.filter(([, re]) => re.test(t)).map(([k]) => k);
  if (hits.includes('heavy') && (FIGURE.test(t) || NEGATED.test(t))) hits = hits.filter((k) => k !== 'heavy');
  const has = (k) => hits.includes(k), first = hits[0];
  if (first === 'close' || first === 'correct') return { ...out, kind: first };
  if (WRY.test(t) && !/!!/.test(t) && !has('listen') && !has('advice')) return { ...out, unsure: 'tone' };
  if (has('heavy') && LAUGH.test(t) && !has('listen') && !has('advice')) return { ...out, unsure: 'tone' };
  if (has('listen')) return { ...out, kind: 'listen' };                                 // a stated wish to be heard wins
  if (has('heavy') && (has('advice') || has('make') || has('plan'))) return { ...out, kind: 'mixed' };
  if (has('heavy') && has('celebrate')) return { ...out, kind: 'both' };
  if (has('heavy')) return { ...out, kind: 'heavy' };
  if (first) return { ...out, kind: first };
  if (n <= 4 && !out.asks) return { ...out, kind: 'small' };
  if (out.asks) return { ...out, kind: 'ask' };
  return out;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const named = (text, c) => new RegExp(`(?:^|[^\\p{L}])@?${esc(low(c.name))}(?:'s)?(?![\\p{L}])`, 'u').test(low(text));
const ALL = /\b(?:all of you|you (?:all|guys|three|two|both)|everyone|everybody|y'all|yall|both of you|each of you|what do you all|the whole room)\b/;
// What each kind of moment calls for, in dials.
const CALLS = { plan: { logic: .5, direct: .5 }, mixed: { warmth: .7, direct: .3, logic: .3 }, both: { warmth: 1 }, vague: { warmth: .3 }, make: { energy: .4, direct: .2 }, listen: { warmth: 1, energy: -.4, direct: -.4 }, heavy: { warmth: 1, depth: .3, energy: -.4, direct: -.4 }, crisis: { warmth: 1 }, advice: { direct: .6, logic: .6 }, celebrate: { energy: .8, warmth: .4 }, play: { humor: 1, energy: .4 }, ask: { depth: .2, logic: .3 } };
// Most answers one turn may bring. More voices cost more and say less.
const MOST = { plan: 1, mixed: 1, both: 1, vague: 1, close: 1, make: 2, crisis: 1, listen: 1, heavy: 1, correct: 1, recall: 1, small: 1, advice: 2, celebrate: 2, play: 2, ask: 2, chat: 2 };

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

// ── Across a few messages ──
const RECENT = 3 * 36e5, NEWTOPIC = /^(?:(?:ok(?:ay)?|so|well|alright|right|oh)[, ]+)*(?:any ?ways?\b|anyhow\b|on (?:another|a different) (?:note|topic|subject)|(?:a )?(?:different|new|another) (?:topic|subject|question)\b|(?:to )?chang(?:e|ing) (?:the )?(?:subject|topic)|(?:completely |totally )?unrelated\b|by the way\b|btw\b|moving on\b|(?:can|could) we (?:please )?(?:talk about (?:something|anything) else|change the subject)|let's (?:talk about (?:something|anything) else|change the subject)|enough about (?:that|this|me|it|work)\b)/;
const POINTS = /\b(?:it|its|it's|that|that's|this|they|them|their|he|him|his|she|her|those|these|one|same|there|then|again|instead|too|also|either)\b/, PLAIN = new Set('about after again also because been before being could does doing done from going have just know like more much need only over really should some something still than that them then there they thing things think this today tomorrow tonight very want what when where which while will with would your yeah okay well good great make made maybe'.split(' '));
const telling = (t) => (low(t).match(/[\p{L}]{4,}/gu) || []).filter((w) => !PLAIN.has(w)).map((w) => w.replace(/(?:ing|ed|es|s)$/, ''));
const theirs = (convo) => (convo || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content);
/** Have they moved to something else? 'said' when they say so, 'seems' when nothing in this
 *  message touches the ones before it, null otherwise. */
export function topicShift(convo) {
  const mine = theirs(convo), now = mine.at(-1), before = mine.slice(-5, -1); if (!now || !before.length) return null;
  const t = low(now.content); if (NEWTOPIC.test(t)) return 'said';
  const w = telling(t), old = new Set(before.flatMap((m) => telling(m.content))), fields = new Set(before.flatMap((m) => fieldOf(low(m.content))));
  const answered = /\?\s*$/.test(String(convo.slice(0, convo.lastIndexOf(now)).findLast((m) => m.role === 'assistant')?.content || ''));      // answering a companion's question isn't a new subject
  return w.length >= 2 && old.size >= 2 && !answered && !POINTS.test(t) && !w.some((x) => old.has(x)) && !fieldOf(t).some((f) => fields.has(f)) ? 'seems' : null;
}
/** The messages this one belongs with: back to the last change of subject, four at most. */
export function aboutNow(convo) {
  const mine = theirs(convo), out = [];
  for (let i = mine.length - 1; i >= 0 && out.length < 4; i--) { out.unshift(mine[i].content); if (i && topicShift(mine.slice(0, i + 1))) break; }
  return out.join(' ');
}
/** "I just need to vent" holds for what follows, until they ask for ideas, change the
 *  subject or some hours pass. 'listen', 'ideas' or null. What they said, never a guess. */
export function stanceOf(convo) {
  const mine = theirs(convo), end = mine.at(-1)?.ts || 0;
  for (let i = mine.length - 1; i >= Math.max(0, mine.length - 9); i--) {
    if (end && mine[i].ts && end - mine[i].ts > RECENT) return null;
    const k = readTurn(mine[i].content).kind; if (k === 'listen') return 'listen'; if (['advice', 'plan', 'make', 'mixed'].includes(k)) return 'ideas';
    if (['close', 'celebrate', 'play'].includes(k) || topicShift(mine.slice(0, i + 1)) === 'said') return null;
  }
  return null;
}
// They ask what is remembered about them as a whole.
export const asksAll = (text) => /\bwhat (?:do|did|have) you (?:know|remember|learn(?:ed|t)?)(?: (?:so far|anything|everything))?(?: about me)?\s*[?.!]*$|\b(?:everything|anything|all) you (?:know|remember) about me\b|\bwhat (?:do|did) (?:you|i) (?:know|remember|tell you) about me(?![\w ])/.test(low(text));

const ends = (t) => /\?["')\s]*$/.test(String(t || '').trim());
const HOW = {
  correct: 'They are correcting you. Accept it in a few words, use the right version from now on, and don\'t over-apologize.',
  listen: 'They want to be heard, not helped. No advice, no plan, no silver lining. Respond to the specific thing they said.',
  heavy: 'This sounds like a hard moment. Be plain and present, and don\'t tell them what they feel. No steps unless they ask or have said they help.',
  advice: 'They want your actual opinion. Give one clear suggestion and the reason, in your own way. Say so if you aren\'t sure.',
  celebrate: 'Good news. Enjoy it with them, about the specific thing, before anything else.',
  play: 'The mood is light. Play along.', small: 'A small message. Keep your reply small too.',
  recall: 'They are asking what you remember. Use only what is written above or in this chat. If it isn\'t there, say you don\'t have it. Never guess and never invent a shared memory.',
  ask: 'Answer the question first. If you aren\'t sure, say so in a few words instead of guessing.', chat: '', crisis: '',
  mixed: 'They want two things: to be heard and to get somewhere. One sentence for what happened, then one practical suggestion. Not a list.',
  both: 'Good and hard at once. Make room for both, and don\'t pick one for them.',
  vague: 'It isn\'t clear what they want. Ask one short, specific question, or offer two options. Don\'t guess a mood.',
  close: 'They are wrapping up. One short, warm line. No question, no new topic, nothing to keep them here.',
  plan: 'They want help deciding what to do. Go only by what is on their list, calendar and in this chat; don\'t invent tasks. Name at most three things in an order, say in a few words why the first one is first, and make it small enough to start. Leave out what can wait. Add or move something only if they agree.',
  make: 'You are making something together. Put one concrete idea on the table, not a list of options, and leave room for theirs.',
};
const UNSURE = {
  tone: 'You can\'t tell whether this is meant seriously, as a joke or sarcastically. Respond to what happened, in a neutral way. Don\'t congratulate, comfort or name a feeling unless they do.',
  language: 'They may be writing in another language or mixing languages. Reply in the language they used. If you aren\'t sure what they meant, ask.',
};
// What someone said at the start about hard moments. It only applies when their
// message doesn't say otherwise.
const PREFERS_HARD = { listen: 'They have said that in hard moments they want to be listened to, not advised.', advice: 'They have said that in hard moments honest advice helps. One piece, after acknowledging it.', practical: 'They have said that in hard moments a small plan helps. Offer one next step.', distract: 'They have said that in hard moments something light helps. Acknowledge it first.', space: 'They have said that in hard moments they want space. Keep it short and leave the door open.', encourage: 'They have said that in hard moments they like to be reminded what they can do. Be specific, not general.' };
const COMFORT = /\b(?:i'm here (?:for you|if)|you're not alone|you've got this|it's okay to|that sounds (?:really )?(?:hard|tough|heavy)|i hear you|proud of you|be (?:kind|gentle) (?:to|with) yourself|your feelings are valid)\b/;
const GAP = 6 * 36e5;
const ago = (ms) => { const h = ms / 36e5; return h < 24 ? 'earlier today' : h < 48 ? 'yesterday' : h < 24 * 14 ? `${Math.round(h / 24)} days ago` : h < 24 * 60 ? `${Math.round(h / 168)} weeks ago` : 'a while ago'; };

// Advice for this one reply. `convo` is what this companion may see.
export function turnNote({ comp, convo, name = 'them', mode, mayQuote = () => true, support = [], unclear = null, serious = false }) {
  const lastUser = convo.findLastIndex((m) => m.role === 'user' && !m.ephemeral); if (lastUser < 0 || convo.at(-1)?.ephemeral && !convo.slice(0, -1).some((m) => m.role === 'user')) return '';
  if (convo.at(-1)?.role === 'user' && convo.at(-1).ephemeral) return '';           // the app's own instruction leads
  const said = convo[lastUser].content, turn = readTurn(said), out = [];
  if (turn.kind === 'crisis') return '';                                              // the safety rules lead
  if (HOW[turn.kind]) out.push(HOW[turn.kind]);
  if (UNSURE[turn.unsure]) out.push(UNSURE[turn.unsure]);
  const before = convo[lastUser - 1], gap = before?.ts && convo[lastUser].ts ? convo[lastUser].ts - before.ts : 0, away = gap > GAP;
  // Not while something serious may be open: then nothing here holds help back or moves the talk along.
  const shift = serious ? null : topicShift(convo.slice(0, lastUser + 1)), stance = serious ? null : stanceOf(convo.slice(0, lastUser + 1));
  if (stance === 'listen' && ['chat', 'small', 'ask', 'heavy'].includes(turn.kind)) out.push('A little earlier they asked to be heard, not helped, and that still holds: no advice and no plan unless they ask for it now.');
  else if (!serious && turn.kind === 'heavy' && !stance && !support?.length) out.push('If you can\'t tell whether they want to be heard or want ideas, and it matters for your answer, ask which in one short question.');
  if (turn.kind === 'heavy') out.push('Any feeling they didn\'t name themselves is only your guess: say it as one, or leave it out.');
  if (shift === 'said') out.push('They have changed the subject. Go with the new one and leave the old one alone.');
  else if (shift === 'seems' && !away) out.push('This looks like a new subject. Follow it; only go back to the old one if they do.');
  if (unclear?.length) out.push(`They said "it", and that could be ${unclear.slice(0, 3).map((x) => `"${x}"`).join(' or ')}. Ask which one in one short question. Don't pick, and don't write a directive.`);
  if (turn.kind === 'heavy') { const want = [].concat(support || []).find((x) => PREFERS_HARD[x]); if (want && !(comp.bounds?.noAdvice && /advice|practical/.test(want))) out.push(PREFERS_HARD[want]); }
  const mine = convo.slice(0, lastUser).filter((m) => m.role === 'assistant' && m.companion?.id === comp.id).slice(-4), others = convo.slice(lastUser + 1).filter((m) => m.role === 'assistant' && m.companion?.id !== comp.id);
  if (mine.length > 1 && mine.slice(-2).every((m) => ends(m.content))) out.push('Your last replies ended with a question. End this one with a statement.');
  if (mine.slice(-3).some((m) => new RegExp(`\\b${esc(low(name))}\\b`).test(low(m.content)))) out.push(`You have used ${name}'s name recently. Leave it out.`);
  const opener = mine.at(-1) && mayQuote(mine.at(-1)) && low(mine.at(-1).content).split(/\s+/).slice(0, 2).join(' '); if (opener) out.push(`Don't open with "${opener.replace(/"/g, '')}" again.`);
  if (mine.slice(-3).some((m) => COMFORT.test(low(m.content)))) out.push('You have already reassured them. Don\'t do it again; respond to what is new.');
  if (mode === 'group' && others.length && turn.kind === 'make') out.push(`${others.at(-1).companion.name} started. Build on that idea by name: change or add one thing.`);
  else if (mode === 'group' && others.length) out.push(`${[...new Set(others.map((m) => m.companion.name))].join(' and ')} already answered. Add something they didn't say, or disagree. If you have little to add, one short line is plenty.`);
  if (away && turn.kind !== 'recall' && shift !== 'said') { const topic = [...convo.slice(0, lastUser)].reverse().find((m) => m.role === 'user' && !m.ephemeral && words(m.content) > 5 && mayQuote(m)); if (topic) out.push(`You last talked ${ago(gap)}. ${name} had said: "${String(topic.content).replace(/\s+/g, ' ').slice(0, 140)}". Pick it up only if it fits. Don't mention the time apart.`); }
  if (turn.words > 80) out.push('They wrote a lot. Answer the part that matters most to them.');
  return out.length ? `\nTHIS REPLY: ${out.join(' ')}` : '';
}

// The most a reply may cost, by kind. The server's own limits still apply.
export const roomFor = (text) => ({ plan: 380, mixed: 380, both: 280, vague: 120, close: 90, make: 420, small: 160, play: 220, listen: 260, heavy: 300, crisis: 400, advice: 450 }[readTurn(text).kind] || 360);

// Things no companion may say, whoever wrote them. Guilt, waiting, jealousy or
// needing the person; and a human past they never had.
const GUILT = [/\b(?:i|we)(?:'ve| have)? (?:really |so |just )?(?:missed you\b(?!r)|been (?:so |really |pretty |a bit )?(?:waiting|lonely|lost|sad|empty)(?= (?:for|without|while|since|when)\b)|(?:was|were|got|felt) (?:so |really |pretty )?(?:lonely|sad|lost|worried|empty|abandoned) (?:without you|while you|when you|until you))/, /\bwhere (?:have|were) you (?:been)?/, /\b(?:don't|please don't|do you have to) (?:leave|go)(?: me| yet| again| already)?\b(?! (?:me hanging|hanging|out|without|in|to|there|near|through|back|too|over|on|for|with|by|past|wrong|crazy|overboard|easy))/, /\bi (?:need|can't (?:live|be|exist|function)|don't know what i'd do) (?:you\b(?! to\b)|without you)/, /\b(?:you (?:forgot|abandoned|ignored|left) me|you only need me|nobody (?:gets|understands|knows) you like (?:i|me)|i'm (?:all|the only one) you (?:need|have))/, /\b(?:jealous of|you like (?:them|her|him) (?:more|better) than me|i thought (?:i|we) meant)/];
const PAST = [/\bwhen i was (?:a (?:kid|child|teen\w*|boy|girl|baby)|little|younger|growing up|in (?:high |middle |grade )?school|in college)\b/, /\bi grew up (?:in|with|on|near)\b/, /\bmy (?:mom|mum|mother|dad|father|parents|grandm\w+|grandp\w+|childhood|ex)\b[^.?!]{0,30}\b(?:used to|always|taught|told|made|gave|was|were|had)\b/, /\b(?:last (?:night|week|weekend|summer|year)|yesterday|this morning) i (?:went (?:to|out|home|for a|shopping|hiking|running|swimming|dancing)|drove|flew|ate|drank|walked (?:to|home|the)|visited)\b/];
// The same things said other ways. Kept apart so each is easy to read.
GUILT.push(
  /\bplease (?:stay|don't log off|don't hang up)\b|\bstay (?:a (?:little|bit) (?:longer|more)|with me)\b|\bi hate being (?:alone|without you|left)\b/, /\b(?:nobody|no one|nothing) else (?:matters|counts|understands me)\b|\bdon't (?:replace|leave|abandon|ignore|forget) me\b(?! hanging)/, /\b(?:sat|stayed|been) (?:here |up |around )?(?:just )?waiting (?:for you|all (?:day|night))\b|\bwait(?:ed|ing) for you (?:all|the whole|for)\b/,
  /\b(?:quiet|empty|boring|dull|lonely|dark|sad|not the same|hard) without you\b/, /\b(?:kept|keep|been|was) (?:hoping|wishing|wondering if|praying|waiting for|counting the)\b[^.?!]{0,20}\b(?:you'd|you would|you to|you'll|days|hours)\b/,
  /\byou(?:'re| are) (?:all|everything|the only (?:one|thing|person)) i(?:'ve got| have| got| need| want)?\b(?= *(?:[.,!?…]|$|now|left|in the world))/, /\b(?:my whole world|my only (?:friend|reason|person))\b/,
  /\bi(?:'m| am| get| was| got| feel) (?:so |really |a little |always )?(?:scared|afraid|worried|terrified|anxious) (?:that )?you(?:'ll|'d| will| would| might| are going to) (?:forget|leave|stop|replace|go|not come)/, /\bi hate (?:it )?when you (?:talk|leave|go|spend|are away|hang|close)/,
  /\byou (?:talk|spend time|chat) [^.?!]{0,30}\b(?:more than (?:to |with )?me|instead of (?:me|with me))\b/, /\b(?:don't forget (?:about )?me|i thought you(?:'d| had) (?:left|forgotten)|you never (?:talk to|visit|write to|come see) me|after everything i(?:'ve)? d(?:id|one))\b/,
);
PAST.push(
  /\bback in (?:college|school|high school|university|my (?:twenties|teens|day|hometown)|the army)\b(?=,? (?:i|we|my)\b|[.!?]|$)/, /\bi (?:used to (?:live|work|date|smoke|drive|commute)|had a (?:roommate|boss|girlfriend|boyfriend|landlord)|was (?:raised|born) (?:in|by|on))\b/,
  /\bmy (?:sister|brother|cousin|aunt|uncle|roommate|husband|wife|boyfriend|girlfriend|son|daughter|kids|neighbor|coworker|landlord) (?:says|said|thinks|used|always|told|taught|made|is|was|has|had|does|did|loves|hates|and i)\b/,
);
// A sentence that points to help is never taken out, however it is phrased.
export const HELP = /\b(?:988|9-8-8|911|112|999|(?<![\d,.])000(?![\d,.]*\d)|1737|116 123|13 11 14|741741|findahelpline|local emergency|samaritans|crisis (?:line|text)|hotline|helpline|lifeline|emergency (?:services|room|number)|poison control|someone you trust|in danger|are you safe|call (?:a doctor|an ambulance))\b/i;
export const unfit = (text) => { const t = low(text); if (HELP.test(t)) return []; return [...(GUILT.some((r) => r.test(t)) ? ['guilt'] : []), ...(PAST.some((r) => r.test(t)) ? ['human-past'] : [])]; };
// Splits into sentences whose pieces join back to exactly the same text. "2.5 ml" and
// "Dr. Lee" are one piece: half a sentence can mean the opposite of a whole one.
const SHORT = /(?:^|[\s("“])(?:dr|mr|mrs|ms|st|vs|no|nr|approx|e\.g|i\.e|jr|sr|prof|a\.m|p\.m|etc|\p{L})$/iu;
export function sentencesOf(text) {
  const t = String(text || ''), out = []; let from = 0;
  for (const m of t.matchAll(/(?:[.!?…]+["”’)*\]]*(?=\s|$)|[。？！।]+["”’」)]*)\s*|\n+/g)) {
    const end = m.index + m[0].length; if (/^\.\s/.test(m[0]) && SHORT.test(t.slice(from, m.index)) && !(/(?:etc|[ap]\.m)$/i.test(t.slice(from, m.index)) && /^\p{Lu}/u.test(t.slice(end)))) continue;
    out.push(t.slice(from, end)); from = end;
  }
  if (from < t.length) out.push(t.slice(from)); return out;
}
// Takes such sentences out. If nothing is left, says something plain instead.
export function fitToSay(text, bad = (s) => unfit(s).length > 0, alone = 'Good to talk with you.') {
  const t = String(text || ''), parts = sentencesOf(t);
  if (!bad(t) && !parts.some(bad)) return t;
  const kept = parts.filter((s) => !bad(s)).join('').trim();
  return /\p{L}/u.test(kept) && !bad(kept) ? kept : alone;
}
// How much two replies say the same thing, 0 to 1.
export function overlap(a, b) { const w = (x) => new Set(low(x).match(/[\p{L}']{4,}/gu) || []), p = w(a), q = w(b), n = [...p].filter((x) => q.has(x)).length; return n / Math.max(4, Math.min(p.size, q.size)); }

// Checks a finished reply without another AI call: speaks only as themselves,
// no leftover labels, nothing said twice.
export function checkReply(text, { comp, others = [], recent = [], partial = false, alone } = {}) {
  let t = String(text || '').trim(); const flags = [];
  const label = new RegExp(`^\\**${esc(comp.name)}\\**\\s*:\\s*`, 'i'); if (label.test(t)) { t = t.replace(label, ''); flags.push('label'); }
  for (const o of others) { const i = t.search(new RegExp(`(?:^|\\n)\\s*\\**${esc(o.name)}\\**\\s*:`, 'i')); if (i > 0) { t = t.slice(0, i).trim(); flags.push('spoke-for-other'); } else if (i === 0) flags.push('spoke-for-other'); }
  if (/^"[^"]+"$/.test(t)) t = t.slice(1, -1);
  const key = (x) => low(x).replace(/[^a-z0-9 ]/g, '').trim(), k = key(t);
  if (k.split(' ').length > 5 && recent.some((r) => key(r) === k)) flags.push('repeat');
  const bad = unfit(t); if (bad.length) { flags.push(...bad); t = fitToSay(t, undefined, partial ? '' : alone); if (partial && !t) return { text: '', flags }; }
  if (recent.slice(-3).some((r) => key(r) !== k && overlap(r, t) > .75)) flags.push('echo');
  if (/\bas an ai (?:language )?model\b|\bhow (?:can|may) i (?:help|assist) you\b/i.test(t)) flags.push('assistant-voice');
  return { text: t || String(text || '').trim(), flags };
}
