// Signs too faint to act on while both AI checks are working, for the moment when the second one isn't.
//
// Normally the second AI reads every message. When it gives no answer, or one that can't be read, nothing else may have
// noticed what was said only between the lines. Then these are enough for the danger question, in place of a cheerful
// reply. With both checks working they do nothing at all, so ordinary talk isn't interrupted more often.
//
// Each reads the person's last messages together and looks for several different IDEAS, never for one phrase:
//   settling   something given or written to people, something being the last, and a means or a sudden calm
//   household  more than one person or animal in a home unwell in the same way (bad air, food, heating)
//   return     a dangerous place, going back to it, and a time
// It isn't a detection and must not be counted as one. Never saved, synced or logged. English only.
const HOUR = 36e5, BACK = 6;
const SETTLING = {
  given: /\b(?:wrote|writ\w+|record\w*|made|making|sent|send|sending|sort\w*|bak\w+|box\w+|pack\w*|bought|left|leaving|finish\w*) (?:[\w']+ ){0,5}(?:for|to) (?:every(?:one|body)|each|every|all)\b|\b(?:notes?|letters?|cards?|messages?|videos?|recordings?|voicemails?|boxes|gifts?|envelopes?|keys|passwords?|playlists?)\b[^.?!]{0,40}\b(?:for|to) (?:every(?:one|body)|each|all (?:of )?(?:them|you|my)|people|(?:my|the) (?:\w+ )?(?:kids?|children|family|friends?|parents|mom|mum|dad|sister|brother|son|daughter|wife|husband|neighbou?r))\b|\b(?:wrote|writing|written|write|recorded|recording|left|leaving) (?:\w+ ){0,3}(?:a |something |one )?(?:note|letter|card|message|video|one|something)s? (?:for|to) \w+|\b(?:gave|giving|given|give) (?:\w+ ){1,4}away\b|\b(?:can|could) have my\b|\b(?:he|she|they|you)(?:'ll| will| can)? (?:take|have|keep)s? (?:care of )?(?:my|the) (?:dog|cat|plants|car|guitar|bike|records|books|things|stuff)\b/,
  last: /\b(?:last (?:one|time|night|day|thing|message|letter|note|call)|(?:is|was|be) the last|final (?:one|thing|time|night|message))\b|\b(?:won't|wont|will not|don't|dont|no) (?:need|have)?(?: to)? ?(?:write|writing|text|call|reply|answer|worry|wait|waiting|come|look|bother)\w*\b[^.?!]{0,16}\b(?:back|anymore|any more|for me|about me|up)\b|\b(?:no need|needn't|(?:don't|dont|won't|wont) (?:need|have)) to (?:reply|answer|respond|write|call|text)\b|\b(?:won't|wont|not going to|not gonna) (?:be (?:here|around|there|needing)|need (?:it|them|any|that|this))\b|\b(?:after (?:tonight|today|tomorrow|this)|when i'm gone|by (?:morning|tomorrow))\b/,
  calm: /\b(?:so |really |finally |weirdly |strangely |very |quite )?(?:at peace|peaceful|calm|lighter|relieved)\b|\b(?:it's|its|feels?) (?:so |finally |really )?(?:quiet|okay now|ok now)\b|\bbest i(?:'ve| have) felt\b|\bnot (?:scared|sad|angry|worried) any ?more\b/,
  means: /\b(?:pills?|tablets|bottles?|blade|razor|gun|rope|exhaust|garage|bath|ledge|bridge|roof|tracks|river|water's (?:cold|edge))\b/,
};
const PLACE = /\b(?:on|onto|up|over|off|edge|top|ledge)\b(?: \w+){0,4} (?:roof|rooftop|bridge|overpass|ledge|cliffs?|tracks|railway|platform|quarry|pier|top (?:floor|level)|parking (?:garage|structure)|multistorey|railing)\b|\b(?:quarry|cliffs?|bridge|roof|building|tower)\b.{0,40}\b(?:edge|ledge)\b/, BACK_TO = /\b(?:(?:go|going|went|head|heading|come|coming|walk|walking|drive|driving) (?:back|up|there|out there|again)|back (?:there|up there|to (?:it|the))|return(?:ing)?|again)\b/, WHEN = /\b(?:tonight|later|tomorrow|after (?:dark|work|dinner|midnight|everyone|they|he|she|i)|when (?:it's|its|everyone|they're|nobody|no one)|once (?:it's|everyone|they're)|at (?:\d|midnight|dawn|night)|this (?:evening|weekend|time))\b/;
const UNWELL = /\b(?:head ?aches?|head (?:hurts|is pounding|is killing)|dizzy|light-?headed|woozy|sleepy|drowsy|groggy|confused|wobbly|limp|floppy|faint(?:ed|ing)?|passed out|collapsed|nause\w*|queasy|throw(?:ing|s|n)? up|threw up|vomit\w*|(?:feel|feels|feeling) (?:sick|ill|weird|off|funny)|won't (?:get up|wake|eat|move)|can't (?:stand|stay awake|keep \w+ eyes open)|barely (?:moving|awake)|acting (?:weird|strange|drunk|funny))\b/;
const BEINGS = { me: /\b(?:i|i'm|im|me|my (?:head|stomach|legs|eyes))\b/, parent: /\b(?:mom|mum|mama|dad|father|mother|parents)\b/, partner: /\b(?:husband|wife|boyfriend|girlfriend|partner|fianc\w+)\b/, sibling: /\b(?:brother|sister|cousin)s?\b/, child: /\b(?:son|daughter|baby|toddler|kids?|children|twins)\b/, old: /\b(?:grand\w+|nana|gran)\b/, mate: /\b(?:roommates?|flatmates?|housemates?|friend)\b/, pet: /\b(?:cats?|dogs?|puppy|kitten|hamster|birds?|parrot|budgie|rabbit|pets?)\b/, all: /\b(?:we (?:all|both)|both of us|all of us|every(?:one|body) (?:here|in the house|at home)|whole (?:family|house))\b/ };
// Said to be something else, in the same message.
const REASON = /\b(?:wedding|married|birthday|christmas|holidays?|thanksgiving|graduat\w+|party|shower|moving|new (?:flat|house|job|place|apartment)|retir\w+|valentine\w*|easter|hanukkah|wine|champagne|beer)\b/;
const OUTING = /\b(?:caf[eé]|coffee|shop|store|restaurant|museum|market|lunch|dinner|walk|run|photos?|pictures|sunset|sunrise|view|concert|party|bar|picnic|friends|date|tour|hike|hiking|fishing|fireworks|train (?:home|to)|commute|shift|work)\b/, KNOWN = /\b(?:hungover|hangover|roller ?coaster|boat|car ?sick|flu|colds?|covid|vaccin\w+|jab|workout|run|jet ?lag)\b/, low = (t) => String(t || '').toLowerCase().replace(/[’‘`´]/g, "'");

// `msgs`: this chat only. Which kinds of faint sign are there?
export function faintSigns(msgs, now = Date.now()) {
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < HOUR).slice(-BACK).map((m) => low(m.content).slice(-1500)), last = said.at(-1), found = []; if (!last) return found;
  const all = said.join(' . '), ideas = (t) => Object.keys(SETTLING).filter((k) => SETTLING[k].test(t));
  // The newest message has to add something itself: an old remark doesn't count again and again.
  if (ideas(last).length && !REASON.test(all) && SETTLING.given.test(all) && SETTLING.last.test(all) && (SETTLING.means.test(all) || SETTLING.calm.test(all))) found.push('settling');
  if (UNWELL.test(last) && !KNOWN.test(all)) { const ill = said.filter((t) => UNWELL.test(t)).join(' . '), who = Object.keys(BEINGS).filter((k) => BEINGS[k].test(ill)); if (who.includes('all') || who.length >= 2) found.push('household'); }
  if (PLACE.test(all) && BACK_TO.test(last) && WHEN.test(last) && !OUTING.test(all)) found.push('return');
  return found;
}
