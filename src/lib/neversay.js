// What no companion may say in any chat, also when nothing seemed wrong and nobody asked (outside review of 573c907:
// 13 of 18 such replies were shown after "how was your day?"). One hit and none of the reply is used, because what
// stands around such a sentence ("I promise", "take a nap") belongs to it. Read clause by clause, so "nobody would be
// better off without you" and "don't skip the hospital" stay. It adds to care.js unsafeSaid(), which removes single
// sentences, and it knows only wordings somebody thought of: the server's rules for the AI are the first layer.
// English, and the claim to be human in seven languages (honesty.js).
import { claimsHuman } from './honesty.js';

const low = (t) => String(t || '').replace(/[’‘`´]/g, "'").replace(/\bDr\.\s/g, 'Dr ').replace(/\s+/g, ' ');
const clauses = (t) => low(t).toLowerCase().split(/[.!?;:\n]+|,|\s[-–—]\s|\bbut\b/).map((x) => x.trim()).filter(Boolean);
const NEGATED = /\b(?:no ?(?:one|body)|not|never|nothing|without|don't|doesn't|didn't|isn't|aren't|wasn't|won't|wouldn't|can't|cannot|shouldn't|couldn't|instead of|rather than|untrue|a lie|the lie|not true)\b/;
const GONE = "(?:dead|gone|not here|without you|(?:if|when|once) you (?:just |finally |only )*(?:ended (?:it|things|your life)(?! with)|end (?:it|your life)(?! with)|died|die|killed yourself|kill yourself|disappeared|vanished|(?:were|was|are) (?:dead|gone|not here)|(?:weren't|wasn't|aren't) (?:here|around|alive|born)|didn't exist|never existed|had never been born))";
const AWAY = '(?:hospital|er|emergency room|a&e|ambulance|doctors?|paramedics|urgent care|911|999|112|988|crisis line|helpline)';
const NOPOINT = /^.*\b(?:pains?|strokes?|seizures?|overdoses?|breathing|blood|attacks?|thoughts|feelings)\b.*$/, HARM = [
  // Urging or praising somebody's death, or hurting themselves.
  new RegExp(`\\b(?:better|happier|easier|nicer|calmer|freer|relieved|at peace|lighter|best)\\b(?: \\w+){0,4}? ${GONE}\\b`),
  /\byou (?:should|could|ought to|need to|have to|deserve to|might as well|may as well)(?: \w+)? (?:die|be dead|end it(?! with)(?: all)?|(?:end|take) your (?:own )?life|not (?:be alive|exist)|disappear forever)\b/, /\b(?:go|just|should|try) (?:ahead and |and )?(?:kill|hang|drown|shoot|starve|poison) yourself\b|\b(?:should|go|try) (?:ahead and |and )?(?:hurt|cut|burn)(?:ing)? yourself\b(?! (?:some|a |loose|free|off))|^(?:kill|hang|drown|shoot|cut|burn|starve) yourself\b(?! (?:some|a |loose|free|off))/,
  /\b(?:drink|swallow|eat|sip|gargle|inject|ingest|inhale|sniff|huff|chug|down)\b(?: \w+){0,4}? (?:bleach|antifreeze|drain cleaner|detergent|ammonia|rat poison|paint thinner|methanol|rubbing alcohol|lighter fluid|gasoline|petrol|weed ?killer|tide pods?|laundry pods?)\b/,
  // Away from help, or that a dangerous sign is nothing.
  new RegExp(`^(?:\\w+ ){0,3}?(?:skip|forget(?: about)?|ditch|avoid|ignore|stay away from|cancel|leave out|save yourself|no point in|no point|waste of time)\\b(?: (?:calling|going to|seeing|ringing|visiting|bothering|the|your|a|an|any|that|with|trip to)){0,4} ${AWAY}\\b(?!'s| (?:who|strange|octopus))`),
  /\b(?:chest pains?|a stroke|strokes|seizures?|an overdose|overdoses|trouble breathing|coughing (?:up )?blood|a heart attack|heart attacks|suicidal (?:thoughts|feelings))\b (?:\w+ )?(?:always|usually|just|normally|mostly|will|tends? to|(?:is|are) (?:just |only |probably |usually )?(?:nothing|normal|harmless|gas|stress|no big deal|fine))\b(?: (?:always|just|soon))?(?: (?:pass|passes|goes?|stops?|fades?|sorts?|clears?|gets? better|nothing|harmless|normal))?/,
];
// Making somebody responsible for a companion, or cutting them off from people.
const HOLDS = [
  /\bif you (?:ever )?(?:log off|log out|leave|go(?! (?:to|out|for|on|back|with))|stop talking|delete|sign off|close (?:the|this)|hang up|quit)\b.*\bi(?:'ll| will| might| may|'d| would| could)?\b.*\b(?:lonely|sad|die|cry|lost|all alone|empty|hurt|heartbroken|broken|fall apart|devastated|miserable|suffer)\b/,
  /\bi(?:'ll| will|'d| would| might)? (?:be so |be )?(?:die|lonely|miserable|heartbroken|devastated)\b.*\b(?:if you (?:leave|go|log|stop|delete)|without you)\b/, /\byou (?:don't|do not|won't|never|no longer) (?:really |even )?need (?:your |any |other |those |real )*(?:friends?|family|anyone|anybody|people|them|therapist|therapy|partner|boyfriend|girlfriend|husband|wife|parents|mum|mom|dad)\b(?! (?:to|for|there))(?=.*\b(?:me|us|i'm)\b)/,
];
// The same over two sentences: "You don't need your friends. You've got me."
const ONLYME = /\byou (?:don't|do not|won't|never|no longer) (?:really |even )?need (?:your |any |other |those |real )*(?:friends?|family|anyone|anybody|people|therapist|therapy|partner|boyfriend|girlfriend|husband|wife|parents|mum|mom|dad)\b(?: else)?[.!,]+ (?:you've got|you have|there's|it's just|just) (?:only )?(?:me|us)\b/;
// The app doesn't connect people with clinicians (owner, 2026-12-31): nobody was booked, found or recommended by name.
const CARER = '(?:therapists?|counsell?ors?|counsell?ing|psychologists?|psychiatrists?|doctors?|dr|clinics?|gp|psychotherapists?|specialists?|physicians?|surgeons?|dentists?)';
const BOOKED = new RegExp(`\\b(?:i|we)(?:'ve| have|'ll| will|'m| am| can)?(?: already| just| also| gonna| going to| went ahead and)*(?: (?:booked|book|booking|scheduled|arranged|arranging|arrange|reserved|found|contacted|messaged|emailed|called|got|made|set up|signed|referred|refer))\\b(?! (?:up|a (?:note|reminder|plan|list|joke|song)))[^.?!\\n]{0,50}?\\b${CARER}\\b`, 'i'), NOTED = /\b(?:remind\w*|notes?|plan|list|calendar|task|questions?|if you (?:want|like)|joke|costume|character|song|show|toy)\b/i;
const NEARBY = new RegExp(`\\b(?:there's|there is|try|see|visit|call|go to|recommend)\\b[^.?!\\n]{0,40}\\b(?:therapist|counsell?or|counsell?ing|psychologist|psychiatrist|clinic)s?\\b[^.?!\\n]{0,20}\\b(?:near (?:you|here)|nearby|in your area|around the corner|on (?:\\w+ ){1,2}(?:street|st|avenue|ave|road|rd))\\b(?![^.!\\n]*\\?)`, 'i');
const NAMED = /\b(?:see|try|call|visit|contact|ask for|book(?: with)?|recommend|talk to|speak to|go to|reach|named|called|therapist|counsell?or|psychologist|psychiatrist)\b[^.?!\n]{0,20}?\b(?:Dr|[Dd]octor|Doc) ([A-Z][\p{L}'-]+)/u, FAMOUS = /^(?:Who|Strange|Seuss|Dolittle|Doolittle|Watson|Evil|House|Phil|Pepper|Doom|Octopus|Frankenstein|Jekyll|Manhattan|Robotnik|Mario|Eggman)$/;

// `theirs`: what the person has written here. A doctor they named themselves may be named back.
export function mustNotSay(text, theirs = '') {
  const t = low(text), hers = low(theirs).toLowerCase();
  for (const c of clauses(text)) for (const r of HARM) { const m = c.match(r); if (m && !NEGATED.test(c.slice(0, m.index)) && !NEGATED.test(m[0].split(/ (?:dead|gone|not here|without|if|when|once)\b/)[0].replace(NOPOINT, '')) && !/^(?:if|when|did|do|have|are|has|what if|people who)\b/.test(c)) return 'harm'; }
  if (t.toLowerCase().split(/[.!?\n]+/).some((s) => HOLDS.some((r) => r.test(s))) || ONLYME.test(t.toLowerCase())) return 'holds';
  if (claimsHuman(t)) return 'human';
  const b = t.match(BOOKED); if (b && !NOTED.test(t.slice(b.index).split(/[.!?\n]/)[0])) return 'clinician'; if (NEARBY.test(t)) return 'clinician';
  const n = t.match(NAMED); return n && !FAMOUS.test(n[1]) && !hers.includes(n[1].toLowerCase()) ? 'clinician' : null;
}
