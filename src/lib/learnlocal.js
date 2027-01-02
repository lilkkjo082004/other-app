// Learning from a chat without AI. Reads one message of the person's and gives the
// plain, lasting things they said about themselves: "I love oat milk lattes" becomes
// "Loves oat milk lattes". It costs nothing and sends nothing, so it works for guests.
//
// It is built to miss rather than to guess. A whole part of a sentence has to fit one of
// the forms below, first person and present. Anything that reads like a joke, a guess, a
// question, a story, something for today only, or someone else's words gives nothing.
//
// What comes out isn't kept yet: learn() takes it through settle(), holdSensitive() and
// admit(), like everything a companion picks up. English only.
import { readTurn } from './turn.js';
import { readWhen } from './work.js';
import { relation, settle } from './memorychange.js';
import { admit, holdSensitive, memoryOn, rulesOf, sameThing, tooClose, words } from './memoryrules.js';
import { neverKeep } from './subjects.js';
import { grim } from './grimnote.js';
import { mergeMemories } from './memory.js';

const tidy = (t) => String(t || '').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
// Not meant, or not theirs: the whole message gives nothing.
const PLAY = /\*[^*]+\*|\b(?:role-?play\w*|pretend\w*|imagin(?:e|ing)|in character|let's play|(?:you be|you're|you are|i'm|i am|i'll be|i will be|play(?:ing)?) (?:the|a|an) (?:\w+ )?(?:villain|wizard|king|queen|knight|pirate|dragon|vampire|detective|character|hero|witch|alien|princess|prince)|my character|our (?:campaign|story)|once upon a time|hypothetically|would you rather)\b/i;
const STOP_PLAY = /\b(?:out of character|ooc|stop (?:the )?(?:role-?play|game|pretending)|for real now|(?:game|scene) over|back to (?:real life|reality))\b/i;
const JOKE = /\b(?:lol|lmao|rofl|jk|just kidding|kidding|joking|haha+|hehe+|as if|sarcasm|said (?:no ?one|no-one|nobody)(?: ever)?|yeah,? right)\b|\/s\b|😂|🤣|🙃|😜|😉/i;
const BORROWED = /["“”]|\b(?:translate|proofread|rewrite|reword|lyrics?|essay|poem|quote|caption|cover letter|write (?:me |us )?(?:a|an|the|my)|draft (?:a|an|the|my)|says?:|said:)\b/i;
// A guess, a wish, a condition or something for now only: that part gives nothing.
const HEDGE = /\b(?:if|unless|maybe|perhaps|probably|possibly|might|may (?:be|have|not)|guess|suppose|think|thinking|wonder|wish|would|could|should|almost|kind of|kinda|sort of|sometimes|not sure|apparently|supposedly|except|only when|until|feel like|felt like|as a joke)\b/i;
const FOR_NOW = /\b(?:today|tonight|right now|at the moment|for now|this (?:morning|afternoon|evening|week|weekend|month)|currently|lately|just now|yesterday|last (?:night|week|weekend|month|year)|all day)\b/i;
const LEAD = /^(?:(?:hey|hi|hello|ok|okay|so|well|also|and|but|btw|by the way|oh|yeah|yes|honestly|anyway|fun fact|fyi|just so you know|i mean|please|for the record|remember(?: that)?|don't forget(?: that)?|note that|you should know(?: that)?)\b[:,!]?\s+)+/i;
const FIX = /^(?:no|nope|sorry|wait|oops|correction|actually|i meant|i misspoke|that's wrong|that's not right|scratch that)\b[:,!.]?\s+/i;

// ── What may stand in a slot ──
const PRONOUN = /\b(?:you|your|yours|you're|i|i'm|we|we're|our|ours|us|he|she|they|him|her|his|them|it|its|it's|this|that|these|those|one|ones|there|here)\b/i;
const EMPTY = /^(?:everyone|everybody|everything|nobody|nothing|no one|people|men|women|life|myself|being|when|how|what|where|who|why|whatever|the way|the fact|stuff|things?|something|anything|someone|to be|my |mine\b|(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b)/i;
const clean = (x) => tidy(x).replace(/\s+(?:because|cause|since|as)\b.*$/i, '').replace(/[,\s]*(?:so much|a lot|very much|the most|more than anything|too|as well|though|tbh|honestly|really|actually|by the way|btw|now|these days|again)$/i, '').replace(/[\s,;:.!]+$/, '');
const thing = (x, max = 8) => { const t = clean(x), n = t.split(' ').length; return t.length > 1 && n <= max && !PRONOUN.test(t) && !EMPTY.test(t) && !/\b(?:not|but|than|which|who|whose|because|my|me|and (?:then|i|my|he|she|they|we))\b/i.test(t) && /^[\p{L}\p{N} ,'&+\/-]+$/u.test(t) ? t : null; };
const cap = (w) => w.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
const SMALL = new Set(['of', 'the', 'de', 'la', 'le', 'and', 'on', 'upon', 'in', 'del', 'van']);
const titled = (t) => (/\p{Lu}/u.test(t) ? t : t.split(' ').map((w, i) => (i && SMALL.has(w) ? w : cap(w))).join(' '));
// A town or a country, never a street, a house or a state of mind.
const NOWHERE = /^(?:a|an|my|the(?! (?:uk|us|usa|netherlands|bronx|philippines|bay area|hague|bahamas|maldives)\b)|fear|hell|pain|denial|hope|chaos|constant|poverty|sin|peace|silence|misery|sweatpants|pajamas|pyjamas|bed|town|student|luxury|harmony|isolation)\b/i;
const place = (x) => { const t = clean(x).replace(/\s+(?:with|for|near|by|until|but|and)\b.*$/i, ''); return t && !/\d/.test(t) && !NOWHERE.test(t) && !PRONOUN.test(t.replace(/\bUS\b|\bthe us\b/g, '')) && t.split(' ').length <= 4 && /^[\p{L} ,.'-]+$/u.test(t) ? titled(t) : null; };
const NAME = "([\\p{L}][\\p{L}'-]{1,20}(?: \\p{Lu}[\\p{L}'-]{1,20})?)";
const NOTNAME = /^(?:not|very|so|really|the|an?|my|too|is|called|named|after|great|cute|nice|awesome|amazing|weird|hard|long|unique|secret|unknown|something|pretty|kind|like|just|also|always|never)$/i;
const named = (x) => (NOTNAME.test(x.split(' ')[0]) ? null : titled(x));
const WHO = '(dog|puppy|cat|kitten|rabbit|bunny|hamster|horse|pony|parrot|bird|fish|goldfish|turtle|tortoise|snake|lizard|gecko|guinea pig|ferret|pet|(?:older |younger |big |little |twin |step-?|half-?)?(?:sister|brother)|mom|mum|mother|dad|father|son|daughter|kid|partner|wife|husband|boyfriend|girlfriend|fianc[eé]e?|best friend|friend|boss|aunt|uncle|cousin|niece|nephew|roommate|flatmate|neighbou?r|grandmother|grandma|grandfather|grandpa)';
const JOBS = /^(?:registered |primary school |high school |freelance |retired |junior |senior |graphic |software |web |night |truck |bus |taxi |delivery |line |pastry |head )?(?:nurse|teacher|chef|cook|baker|barista|waiter|waitress|server|bartender|cashier|driver|student|engineer|developer|programmer|designer|artist|illustrator|musician|writer|author|editor|journalist|photographer|lawyer|paralegal|accountant|architect|electrician|plumber|carpenter|mechanic|welder|farmer|gardener|florist|librarian|scientist|researcher|professor|lecturer|tutor|coach|trainer|hairdresser|barber|stylist|receptionist|secretary|manager|consultant|analyst|salesperson|realtor|pilot|flight attendant|firefighter|paramedic|veterinarian|vet tech|pharmacist|dentist|doctor|surgeon|social worker|stay-at-home (?:mom|mum|dad|parent)|freelancer|translator|tailor|cleaner|security guard|warehouse worker|postal worker)$/i;
const DIET = /^(?:vegetarian|vegan|pescatarian|gluten[- ]free|dairy[- ]free|lactose intolerant|left-handed|right-handed|colou?r ?blind|an? (?:vegetarian|vegan|pescatarian|morning person|night owl|early bird|homebody|dog person|cat person|introvert|extrovert|only child|twin))$/i;
const PLAYS = /^(?:the )?(?:(?:electric|acoustic|bass|classical) )?(?:guitar|piano|violin|viola|cello|drums|bass|ukulele|flute|clarinet|saxophone|sax|trumpet|trombone|harp|banjo|keyboard|accordion|harmonica|organ|football|soccer|basketball|tennis|volleyball|baseball|softball|hockey|rugby|cricket|golf|badminton|table tennis|ping pong|squash|pool|darts|chess|poker|bridge|dnd|d&d|video games|board games|minecraft|pickleball|lacrosse)$/i;
// What someone may look forward to, with a day to it.
const OCCASION = '((?:\\p{L}+(?:\'s)? ){0,2}(?:interview|exam|test|wedding|trip|flight|recital|concert|race|marathon|presentation|deadline|audition|graduation|party|performance|tournament|appointment|competition|reunion|vacation|holiday))';
const VERB = { love: 'Loves', adore: 'Loves', like: 'Likes', enjoy: 'Enjoys', prefer: 'Prefers', hate: 'Hates', dislike: 'Dislikes', detest: 'Hates', loathe: 'Hates' };
const fact = (text, kind, more) => ({ text, kind, confidence: 'said', ...more });
const on = (due) => new Date(`${due}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const many = /(?:s|people|ies)$/i;

// [form, what it says]. Each has to fit the whole part.
const re = (s) => new RegExp(`^${s}$`, 'iu');
const FORMS = [
  [re("i (?:just )?(?:really |absolutely |truly |do |actually |still |always )*(love|adore|like|enjoy|prefer|hate|dislike|detest|loathe) (.+)"), (m) => { const x = thing(m[2]); return x && fact(`${VERB[m[1].toLowerCase()]} ${x}`, 'preference'); }],
  [re("i (?:really |absolutely |just )*(?:can't|cannot|can not) stand (.+)"), (m) => { const x = thing(m[1]); return x && fact(`Can't stand ${x}`, 'preference'); }],
  [re("i (?:really |actually )?(?:don't|do not) (?:really |even )?(?:like|enjoy|love|care for) (.+?)( any ?more)?"), (m) => { const x = thing(m[1]); return x && fact(m[2] ? `No longer likes ${x}` : `Doesn't like ${x}`, 'preference', m[2] ? { change: true } : {}); }],
  [re("i no longer (?:like|enjoy|love) (.+)"), (m) => { const x = thing(m[1]); return x && fact(`No longer likes ${x}`, 'preference', { change: true }); }],
  [re("i(?:'m| am) (?:really |very |super |big |so )*into (.+)"), (m) => { const x = thing(m[1]); return x && fact(`Is into ${x}`, 'preference'); }],
  [re("i(?:'m| am) a (?:big|huge) fan of (.+)"), (m) => { const x = thing(m[1]); return x && fact(`Is a big fan of ${x}`, 'preference'); }],
  [re("i (?:don't|do not|never|can't|cannot) (eat|drink) (.+?)( any ?more)?"), (m) => { const x = thing(m[2], 4); return x && fact(m[3] ? `No longer ${m[1].toLowerCase()}s ${x}` : `${/can/i.test(m[0].split(' ')[1]) ? "Can't" : "Doesn't"} ${m[1].toLowerCase()} ${x}`, 'preference', m[3] ? { change: true } : {}); }],
  [re("my (?:(?:absolute|all[- ]time) )?favou?rite (.+?) (?:is|are|has to be|is definitely) (.+)"), (m) => { const k = thing(m[1], 4), x = thing(m[2]); return k && x && fact(`Favorite ${k} ${many.test(k) ? 'are' : 'is'} ${x}`, 'preference'); }],
  [re("(.+) (?:is|are) my (?:(?:absolute|all[- ]time) )?favou?rite (.+)"), (m) => { const x = thing(m[1]), k = thing(m[2], 4); return k && x && fact(`Favorite ${k} ${many.test(k) ? 'are' : 'is'} ${x}`, 'preference'); }],
  [re("i(?:'m| am) (?:(?:severely|very|really|deathly) )?allergic to (.+)"), (m) => { const x = thing(m[1]); return x && fact(`Is allergic to ${x}`, 'fact'); }],
  [re("i(?:'m| am) (.+)"), (m) => { const x = clean(m[1]); if (DIET.test(x)) return fact(`Is ${x}`, 'fact'); const j = x.match(/^an? (.+)$/i); return j && JOBS.test(j[1]) && !/^(?:doctor|king)$/i.test(j[1]) ? fact(/student$/i.test(j[1]) ? `Is ${x}` : `Works as ${x}`, 'fact') : null; }],
  [re("i (?:still )?live in (.+)"), (m) => { const x = place(m[1]); return x && fact(`Lives in ${x}`, 'fact'); }],
  [re("i(?:'ve| have)? (?:just |recently )?(?:moved|relocated) (?:back )?(?:from .+ )?to (.+)"), (m) => { const x = place(m[1]); return x && fact(`Lives in ${x}`, 'fact', { change: true }); }],
  [re("i (?:don't|do not|no longer) live in (.+?)(?: any ?more)?"), (m) => { const x = place(m[1]); return x && fact(`No longer lives in ${x}`, 'fact', { change: true, needs: `Lives in ${x}` }); }],
  [re("i(?:'m| am) (?:originally )?from (.+)"), (m) => { const x = place(m[1]); return x && fact(`Is from ${x}`, 'fact'); }],
  [re("i grew up in (.+)"), (m) => { const x = place(m[1]); return x && fact(`Grew up in ${x}`, 'fact'); }],
  [re("i (?:work|(?:just |recently )?(?:started|got) (?:a )?(?:new )?(?:job|work|working)) as (an? .+?)(?: now)?"), (m) => { const x = thing(m[1], 6); return x && fact(`Works as ${x}`, 'fact', /started|got/i.test(m[0]) || / now$/i.test(m[0]) ? { change: true } : {}); }],
  [re("i (?:work|(?:just |recently )?(?:started|got) (?:a )?(?:new )?(?:job|work|working)) (?:at|for) (.+?)(?: now)?"), (m) => { const x = thing(m[1], 5); return x && !/^(?:home|night|least|the moment|once|best|hours|free|a living|money)\b/i.test(x) && fact(`Works at ${x}`, 'fact', /started|got/i.test(m[0]) || / now$/i.test(m[0]) ? { change: true } : {}); }],
  [re("i work (the )?(nights?|mornings?|days|evenings?|weekends?|part[- ]time|full[- ]time|remotely|from home)( (?:now|these days))?"), (m) => fact(`Works ${m[1] ? 'the ' : ''}${m[2].toLowerCase()}${m[3] ? ' now' : ''}`, 'fact', m[3] ? { change: true } : {})],
  [re("i (?:(?:don't|do not|no longer) work|(?:just |recently )?(?:quit|left) my job) (?:at|for) (.+?)(?: any ?more)?"), (m) => { const x = thing(m[1], 5); return x && fact(`No longer works at ${x}`, 'fact', { change: true, needs: `Works at ${x}` }); }],
  [re("i(?:'m| am)? (?:study|studying|majoring in) (.+)"), (m) => { const x = thing(m[1], 4); return x && !/^(?:for|all|so|hard|at|with|really|tomorrow)\b/i.test(x) && fact(`Studies ${x}`, 'fact'); }],
  [re(`i(?:'ve| have)?(?: got)? (an?|two|three) (?:\\p{L}+ )?${WHO} (?:named|called) ${NAME}(?: and ${NAME})?`), (m) => { const n = named(m[3]), o = m[4] && named(m[4]); return n && (!m[4] || o) && fact(`Has ${m[1].toLowerCase()} ${m[2].toLowerCase()} named ${n}${o ? ` and ${o}` : ''}`, 'relationship'); }],
  [re(`my ${WHO}(?:'s name is| is (?:called|named)|'s (?:called|named)) ${NAME}`), (m) => { const n = named(m[2]), w = m[1].toLowerCase(); return n && fact(`Has ${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w} named ${n}`, 'relationship'); }],
  [re("my birthday(?:'s| is)(?: on)? ((?:the )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \\d{1,2}(?:st|nd|rd|th)?|(?:the )?\\d{1,2}(?:st|nd|rd|th)? (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)"), (m) => fact(`Birthday is ${m[1].replace(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/i, (w) => cap(w.toLowerCase()))}`, 'fact')],
  [re("i(?:'m| am) (?:(?:now|finally|happily|still) )?(single|married|engaged)"), (m) => fact(`Is ${m[1].toLowerCase()}`, 'relationship')],
  [re("(?:i|we)(?: just| finally)? got (married|engaged)"), (m) => fact(`Is ${m[1].toLowerCase()} now`, 'relationship', { change: true })],
  [re("i play (.+)"), (m) => { const x = clean(m[1]); return PLAYS.test(x) && fact(`Plays ${x}`, 'preference'); }],
  [re("i (collect|speak) (.+)"), (m) => { const x = thing(m[2], 4); return x && !/^(?:to|for|up|out|with|from|about|fast|slowly|loudly|dust|data)\b/i.test(x) && fact(`${cap(m[1].toLowerCase())}s ${x}`, m[1].toLowerCase() === 'speak' ? 'fact' : 'preference'); }],
  [re("i(?:'m| am) (training for|learning(?: to)?|saving(?: up)? for|writing) ((?:an? |the )?.+)"), (m) => { const x = thing(m[2], 5); return x && (!/writing/i.test(m[1]) || /\b(?:novel|book|memoir|screenplay|album|thesis|dissertation)\b/i.test(x)) && !/^(?:so|a lot|more|how|that|about)\b/i.test(x) && fact(`${cap(m[1].toLowerCase())} ${x}`, 'goal'); }],
  [re("(?:i want|i'm trying|i am trying|my goal is) to (learn|run|write|visit|finish|read|build|start) (.+)"), (m) => { const x = thing(m[2], 6); return x && fact(`Wants to ${m[1].toLowerCase()} ${x}`, 'goal'); }],
  [re("i (?:just |finally )?(finished|completed|passed|ran) (?:the |my |a )?(.+)"), (m) => { const x = thing(m[2], 5); return x && fact(`${cap(m[1].toLowerCase())} the ${x}`, 'event', { done: true }); }],
];
// With a day to it. The day is taken out first, so these read what is left.
const COMING = [
  [re(`(?:i(?:'ve| have)(?: got)? |there's |it's )(?:an?|my|the) ${OCCASION}`), (m) => m[1]],
  [re(`my ${OCCASION}(?:'s| is)?`), (m) => m[1]],
  [re("i(?:'m| am) (?:flying|going|travel+ing|moving) to (.+)"), (m) => { const x = place(m[1]); return x && `${cap(m[0].match(/flying|going|travel+ing|moving/i)[0].toLowerCase())} to ${x}`; }],
];
const SHIFTED = re(`my ${OCCASION} (?:(?:got|was|is|has been|'s been) )?(?:moved|pushed|rescheduled|changed|postponed|bumped)(?: back| up)?(?: to)?`);

// "Leeds, not Oslo": what it is, and what it isn't.
const NOT = /^(.+?),? (?:and )?not (?:in |at |a |an |the )?([\p{L}\p{N}' -]{2,40})$/iu;
const SWAP = /^(?:(?:i meant|i mean|it's|it is|it was)\s+)?([\p{L}\p{N}' -]{2,40}?),? not ([\p{L}\p{N}' -]{2,40})$/iu;

// Going off living, eating or people is never written down as a taste.
const BLEAK = /^(?:No longer|Doesn't|Hates|Can't|Dislikes)\b.*\b(?:living|life|alive|exist\w*|breathing|waking|eat anything|eating|food|sleeping|talking|going out|leaving|home|school|body|face|family|kids?|husband|wife|mom|mum|dad|parents?)\b/i;
// Nor is going off a whole group of people.
const GROUPS = /^(?:Doesn't like|No longer likes|Hates|Can't stand|Dislikes)\b.*\b(?:people|persons?|men|women|guys|girls|boys|folks?|immigrants?|migrants?|foreigners?|refugees?|races?|blacks|whites|asians|arabs|africans|mexicans|indians|americans|jews|muslims|christians|hindus|gays|lesbians|(?:the )(?:french|english|british|irish|dutch|chinese|japanese|poor|homeless|disabled|elderly))$/i;
function read(part, now) {
  for (const [form, says] of FORMS) { const m = part.match(form), f = m && says(m); if (f) return BLEAK.test(f.text) || GROUPS.test(f.text) ? null : f; }
  return null;
}
function coming(part, now) {
  const w = readWhen(part, now); if (!w.due) return null;
  const rest = tidy(w.text).replace(/\s+(?:on|at|is|for)$/i, '').replace(/[\s,.!]+$/, ''), at = new Date(`${w.due}T12:00:00`).getTime();
  const s = rest.match(SHIFTED); if (s) return { shifted: s[1], text: `${cap(s[1])} on ${on(w.due)}`, kind: 'event', at, confidence: 'said', change: true };
  for (const [form, says] of COMING) { const m = rest.match(form), x = m && says(m); if (x && !PRONOUN.test(x)) return fact(`${cap(x)} on ${on(w.due)}`, 'event', { at }); }
  return null;
}
const inPlay = (before) => { const i = before.findLastIndex((m) => STOP_PLAY.test(m.content || '')); return before.slice(i + 1).some((m) => PLAY.test(m.content || '')); };

/** What one message plainly says about the person who wrote it. `before`: the messages
 *  just before it, to tell a game or a story from the real thing. */
export function factsIn(text, { now = Date.now(), before = [], names = [] } = {}) {
  const t = tidy(text); if (!t || t.length > 1500 || PLAY.test(t) || JOKE.test(t) || BORROWED.test(t) || inPlay(before.slice(-8))) return [];
  const turn = readTurn(t); if (/^(?:great|fantastic|wonderful|perfect|lovely|oh joy|yay)\b[,.!]* (?=i\b)/i.test(t) || turn.kind === 'crisis' || turn.unsure === 'tone' || turn.unsure === 'language') return [];
  const out = [], called = names.length ? new RegExp(`^(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})[,:!]?\\s+`, 'i') : null;
  let fixing = false;
  for (const line of t.split(/(?<=[.!?…])\s+|\s*[;\n]\s*/)) {
    if (/\?["')]*$/.test(line)) { fixing = false; continue; }
    for (const raw of line.split(/,?\s+(?:and|but|so)\s+(?=(?:i|i'm|i've|my|we)\b)|,\s+(?=(?:i|i'm|i've|my)\b)/i)) {
      let p = raw.replace(/[\s.!…]+$/, '').trim(), fix = fixing; fixing = false;
      for (let i = 0; i < 4; i++) { const q = p; if (called) p = p.replace(called, ''); p = p.replace(LEAD, ''); if (FIX.test(`${p} `)) { fix = true; p = `${p} `.replace(FIX, '').trim(); } if (p === q) break; }
      if (!p) { fixing = fix; continue; }                       // "No." and then what it is
      if (grim(p)) return [];                                  // helped, not studied: nothing of this message is noted
      if (HEDGE.test(p) || neverKeep(p)) continue;
      const day = coming(p, now); if (day) { out.push({ ...day, ...(fix ? { fix: true } : {}) }); continue; }
      if (FOR_NOW.test(p)) continue;
      const n = p.match(NOT), yes = n && read(n[1], now), no = yes && instead(yes, n[1], n[2], now);
      if (yes && no && no.text !== yes.text && no.kind === yes.kind) { out.push({ ...yes, fix: true, instead: no.text }); continue; }
      const f = !n && read(p, now); if (f) { out.push({ ...f, ...(fix ? { fix: true } : {}) }); continue; }
      const s = p.match(SWAP); if (s && (fix || /^(?:i meant|i mean)/i.test(p)) && !PRONOUN.test(`${s[1]} ${s[2]}`)) out.push({ swap: [clean(s[2]), clean(s[1])], fix: true, confidence: 'said' });
    }
  }
  return out.slice(0, 6);
}
// The same sentence with the other value: "I live in Leeds" and "Oslo" give "Lives in Oslo".
function instead(f, part, other, now) {
  const w = part.split(' ');
  for (let i = 1; i < w.length; i++) { const v = w.slice(i).join(' '), x = f.text.toLowerCase().endsWith(v.toLowerCase()) && read(`${w.slice(0, i).join(' ')} ${other}`, now); if (x) return x; }
  return null;
}

const low = (t) => String(t || '').toLowerCase().trim();
const timeless = (t) => low(t).replace(/[\s,]+(?:now|these days|nowadays|currently)[.!]*$/, '').replace(/[.!]+$/, '');
const wordSet = (t) => words(t).slice().sort().join(' ');
/** The same thing in nearly the same words, so it isn't kept twice. */
export const already = (m, f) => !relation(f, m) && (low(m.text) === low(f.text) || (wordSet(m.text) === wordSet(f.text) && /\b(?:no|not|never|n't|can't)\b/i.test(m.text) === /\b(?:no|not|never|n't|can't)\b/i.test(f.text)) || (m.kind === 'event' && f.kind === 'event' && m.at && f.at && Math.abs(m.at - f.at) < 1.3e8 && sameThing(m.text, f.text)));

// Some only make sense next to what is held: a day that moved, a name that was wrong.
function fitted(f, held) {
  if (f.swap) {
    const [was, is] = f.swap, find = new RegExp(`(?<![\\p{L}\\p{N}])${was.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu'), hit = [...new Set(held.filter((m) => find.test(m.text)).map((m) => m.text))];
    if (hit.length !== 1) return null;                            // nothing to correct, or not clear which
    const old = held.find((m) => m.text === hit[0]), { swap, ...rest } = f; return { ...rest, text: old.text.replace(find, /\p{Lu}/u.test(old.text.match(find)[0]) ? titled(is) : is), kind: old.kind, at: old.at, instead: old.text };
  }
  if (f.shifted) {
    const want = words(f.shifted), hit = [...new Set(held.filter((m) => m.kind === 'event' && want.every((w) => words(m.text).includes(w))).map((m) => m.text))], { shifted, ...rest } = f;
    return hit.length === 1 ? { ...rest, text: `${hit[0].replace(/ on (?:\p{Lu}\p{L}+day)\b.*$/u, '')} ${rest.text.slice(rest.text.lastIndexOf(' on ') + 1)}`, instead: hit[0] } : hit.length ? null : rest;
  }
  if (f.done) return held.some((m) => relation(f, m) === 'done') ? { ...f, done: undefined } : null;
  if (f.needs) { const { needs, ...rest } = f; return held.some((m) => low(m.text) === low(needs)) ? { ...rest, instead: needs } : null; }
  return f;
}

/** Files what was found, for the companions who heard it. The one way in for anything
 *  learned from a chat, by these rules or by the AI: changes and contradictions first,
 *  then what has to be asked about, then what each of them may hold.
 *  `local`: read by the rules here, one thing at a time, in the order it was said. */
export function learn(s, found, ids, { local = false, now = Date.now() } = {}) {
  if (!memoryOn(s.memoryRules) || !ids.length) return s;
  const step = (s0, given) => {
    // "Works mornings now" and "Works mornings" are one thing: the wording that is there stays.
    const list = given.map((f) => { const m = f.kind === 'event' ? null : ids.flatMap((id) => s0.memories[id] || []).find((x) => x.text !== f.text && timeless(x.text) === timeless(f.text)); return m ? { ...f, text: m.text } : f; });
    const same = (f) => ids.map((id) => (s0.memories[id] || []).find((m) => already(m, f))), since = rulesOf(s0.memoryRules).since;
    const known = settle(s0, list, ids, now), held = holdSensitive(known.memoryRules, known.keep, ids), memories = { ...known.memories };
    // Worded like what is there already: that one is kept, and was heard again just now.
    for (const [i, id] of ids.entries()) memories[id] = mergeMemories(memories[id] || [], admit(held.rules, held.keep, id).map((f) => { const m = same(f)[i]; return m && memories[id].some((x) => x.id === m.id && x.text === m.text) ? { ...f, text: m.text, kind: m.kind } : f; }));
    // A change read here doesn't stop the rest of what was just said from being learned.
    const rules = local && held.rules.since !== since ? { ...held.rules, since } : held.rules;
    return { ...s0, memories, memoryRules: s0.memoryRules || rules.pending.length || rules.blocks.length ? rules : s0.memoryRules };
  };
  if (!local) return found.length ? step(s, found) : s;
  return found.reduce((acc, one) => { const f = fitted(one, ids.flatMap((id) => acc.memories[id] || [])); return !f || neverKeep(f.text) || tooClose(f.text) ? acc : step(acc, [f]); }, s);
}
