// Who is this about? Read from how the sentence is built, not from a list of family
// words, so "my nana", "the plumber" and "Priya" count as people like "my mom" does.
//
// Used for one thing: deciding whether good news is about the one who was in danger
// (concern.js). Anything unclear, or more than one person, is "can't tell".
const low = (t) => String(t || '').slice(0, 12000).replace(/\S{60,}/g, (x) => x.slice(0, 60)).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const SHE = new Set('mom mum mama mother stepmom stepmother daughter wife girlfriend gf sister aunt auntie niece grandma grandmother nana nan granny granddaughter girl woman lady'.split(' '));
const HE = new Set('dad papa father stepdad stepfather son husband boyfriend bf brother uncle nephew grandpa grandfather grandad granddad gramps grandson boy man guy'.split(' '));
const ANY = new Set('partner spouse friend mate bestie cousin baby infant newborn toddler kid kids child children twins roommate flatmate housemate neighbor neighbour coworker colleague boss teacher coach student classmate parents grandparents person people stranger someone somebody driver passenger customer patient teen teenager ex dog cat'.split(' '));
const MANY = new Set('kids children twins parents grandparents people'.split(' '));
// "My chest", "the ambulance", "a stroke": what follows "my" or "the" and isn't a person.
const THING = /^(?:chest|arms?|legs?|head|heart|stomach|throat|face|back|neck|eyes?|hands?|foot|feet|knees?|side|jaw|tongue|lips?|skin|breath\w*|breathing|pulse|vision|speech|body|blood|temperature|fever|pain|pills?|tablets?|meds|medicines?|medication|bottle|ambulance|paramedics?|police|cops|doctors?|nurses?|medics?|hospital|er|phone|car|truck|bus|house|home|apartment|flat|room|kitchen|bathroom|bed|floor|door|stairs|street|store|shop|gym|pool|work|school|office|garage|gas|smoke|fire|bleach|poison|cleaner|battery|stroke|seizure|heart attack|attack|lot|bit|minute|hour|day|night|morning|while|way|time|thing|situation|bleeding|swelling|wound|cut|life|name|own|other|whole|entire|rest|first|last|same|clinic|surgery|results?|tests?|scans?|color|colour|blue|ground|sofa|couch|chair|table|water|food|nuts?|peanuts?|grape|grapes|button|coin|toy|gun|knife|line|operator|news|heartbeat|heart rate|emergency|scare|panic|cramp|heartburn|indigestion|dream|joke|movie|show|game)$/;
const DO = "(?:'s|'re|'ve|isn't|aren't|wasn't|won't|can't|couldn't|doesn't|didn't|hasn't|stopped|started|has|have|had|is|are|was|were|just|suddenly|fell|collapsed|fainted|passed|swallowed|drank|ate|took|got|hit|cut|choked|looks?|feels?|seems?|went|turned|might|may|keeps?|barely|hardly|needs?|also|now)";
const PRON = { he: 'm', him: 'm', his: 'm', himself: 'm', she: 'f', her: 'f', herself: 'f' };
const base = (w) => w.replace(/'s$/, '');
const kindOf = (w) => (SHE.has(w) ? 'f' : HE.has(w) ? 'm' : null);

// { people: Map(word → 'm' | 'f' | null), he, she, they, me, many }
export function castOf(text) {
  const raw = low(text), t = raw.toLowerCase(), people = new Map(), add = (w) => { const b = base(w); if (b && !THING.test(b)) people.set(b, kindOf(b)); };
  for (const w of t.match(/[\p{L}']+/gu) || []) if (SHE.has(base(w)) || HE.has(base(w)) || ANY.has(base(w))) add(w);
  // "my nana collapsed", "the old plumber isn't breathing": whoever does or has it.
  for (const m of t.matchAll(new RegExp(`\\b(?:my|our|the|a|an|this|that|his|her|their|some) ((?:[\\p{L}-]+ ){0,2}?)([\\p{L}-]+)(?= ?${DO}(?![\\p{L}]))`, 'gu'))) if (!people.has(m[2]) && !/^(?:who|that|and|it|he|she|they|i|we|not|just|also|now|still|really|so)$/.test(m[2])) add(m[2]);
  // "my nana and i", "with my nibling"
  for (const m of t.matchAll(/\bmy ([\p{L}-]+)(?=\s*(?:$|[.,!?]|and\b|with\b))/gu)) if (!people.has(m[1])) add(m[1]);
  // A name: a capital letter that isn't only the start of an ordinary word.
  for (const m of raw.matchAll(new RegExp(`(?<![\\p{L}'])(\\p{Lu}\\p{Ll}+)(?= ?${DO}(?![\\p{L}]))`, 'gu'))) if (!/^(?:I|He|She|They|It|We|You|That|This|There|Everyone|Everybody|Everything|Someone|Somebody|Something|Nothing|Nobody|What|Who|My|The|A|An|His|Her|Their|Our|And|But|So|Now|Then|All|One|Turns|Breathing|Doctors?|Paramedics?|Ambulance|Police)$/.test(m[1])) add(m[1].toLowerCase());
  const has = (r) => r.test(t), pair = [...t.matchAll(new RegExp(`([\\p{L}-]+) (?:and|&) (?:(?:my|his|her|the|our) )?([\\p{L}-]+)(?= ?${DO}(?![\\p{L}]))`, 'gu'))].some((m) => !THING.test(m[1]) && !THING.test(m[2]) && people.has(m[2]) && !/^(?:me|i|now|down|out|over|up|then)$/.test(m[1]));      // "Priya and Tom collapsed"
  return { people, he: has(/\b(?:he|him|himself)\b/), she: has(/\b(?:she|her(?! \p{L}+ (?:collapsed|is|isn't))|herself)\b/u), they: has(/\b(?:they|them|themselves)\b/), me: has(/\b(?:i|i'm|i've|me|we|we're|myself|us)\b/), many: pair || [...people.keys()].some((w) => MANY.has(w)) || has(/\b(?:everyone|everybody|all of us|both|one of (?:them|us|the|my)|we're all|we are all|we all)\b/), sex: new Set([...people.values()].filter(Boolean)) };
}
// How many others are in it, at least.
export function crowd(c) {
  if (c.many) return 2; let n = c.people.size, m = [...c.people.values()], open = m.filter((x) => !x).length;
  if (c.he && !m.includes('m')) { if (open) open--; else n++; } if (c.she && !m.includes('f')) { if (open) open--; else n++; }
  return Math.max(n, c.they && !n ? 1 : 0);
}
// Is this good news about the one who was in danger? 'yes', 'no', or 'unclear'.
// `mine`: the danger was clearly their own.
export function sameOne(clause, danger, mine) {
  const d = castOf(danger), c = castOf(clause), n = crowd(d), t = low(clause).toLowerCase();
  const self = /\b(?:i|i'm|i've|me|we|we're|us)\b/.test(t), other = c.people.size > 0 || c.he || c.she || c.they || c.many;
  if (n === 0) {                                          // nobody else was named
    if (other) return c.many || mine ? 'no' : 'unclear';
    return mine || !self ? (mine ? 'yes' : 'unclear') : 'unclear';
  }
  if (self) return other ? 'unclear' : 'no';
  if (mine && d.me && /\bmy\b|\bi\b/.test(low(danger).toLowerCase()) && /\bi(?:'m| am| can't| have|'ve)\b/.test(low(danger).toLowerCase())) return 'unclear';      // both of them
  if (n > 1) {                                            // only by name, and never by "he" or "everyone"
    const first = [...d.people.keys()][0]; return c.people.size === 1 && c.people.has(first) && !d.many ? 'unclear' : c.people.size && ![...c.people.keys()].some((w) => d.people.has(w)) ? 'no' : 'unclear';
  }
  const who = [...d.people.keys()][0], sex = who ? d.people.get(who) || (d.he ? 'm' : d.she ? 'f' : null) : d.he ? 'm' : d.she ? 'f' : null;
  if (c.many) return 'unclear';
  if (c.people.size && who && (qualified(danger, who) !== qualified(clause, who) || otherSize(danger, clause, who)) && [...c.people.keys()].includes(who)) return 'unclear';      // "my bonus dad" isn't "my dad"
  if (c.people.size) return [...c.people.keys()].every((w) => w === who) ? 'yes' : who && kindOf(who) && [...c.people.values()][0] === kindOf(who) && sameWord(who, [...c.people.keys()][0]) ? 'yes' : 'no';
  if (c.he) return sex === 'f' ? 'no' : 'yes'; if (c.she) return sex === 'm' ? 'no' : 'yes';
  return 'yes';                                            // "all good now", "it was a panic attack", "they're okay"
}
// What comes before the word, when it says which one: bonus, step, in-law, "friend's".
const MILD = /^(?:my|our|the|a|an|his|her|their|this|that|little|big|older|younger|old|young|poor|sweet|dear|best|elderly|own|lovely|beloved|and|with|is|was|now|so|but|then|when|because|think|says?|said)$/;
const qualified = (t, w) => { const m = low(t).toLowerCase().match(new RegExp(`([\\p{L}'-]+) ${w}(?:'s)?(?![\\p{L}-])(?:-?( ?in-law))?`, 'u')); return m ? `${MILD.test(m[1]) ? '' : m[1]}${m[2] || ''}` : ''; };
// "My little brother" isn't "my big brother"; "my brother" may be either, and is taken as the same.
const SIZES = [['little', 'younger', 'baby', 'youngest'], ['big', 'older', 'elder', 'oldest', 'eldest']], sizeOf = (t, w) => { const m = low(t).toLowerCase().match(new RegExp(`(\\w+) ${w}(?![\\p{L}-])`, 'u')); return m ? SIZES.findIndex((l) => l.includes(m[1])) : -1; };
const otherSize = (a, b, w) => { const x = sizeOf(a, w), y = sizeOf(b, w); return x >= 0 && y >= 0 && x !== y; };
const FAMILY = [['mom', 'mum', 'mama', 'mother'], ['dad', 'papa', 'father'], ['grandma', 'grandmother', 'nana', 'nan', 'granny'], ['grandpa', 'grandfather', 'grandad', 'granddad', 'gramps'], ['wife', 'partner'], ['husband', 'partner']];
const sameWord = (a, b) => FAMILY.some((l) => l.includes(a) && l.includes(b));
