// Who a group message is spoken to. "Nova, do you agree with Sage?" is for Nova: Sage is
// only mentioned. And many companions are called after ordinary things, so "it might
// rain" isn't for Rain. Only reads how the sentence is built; no AI.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const flat = (t) => String(t || '').slice(0, 4000).replace(/[’‘]/g, "'").trim();
// Names from companions.js that are also everyday words. Others count wherever they stand.
const COMMON = new Set('blaze kindle ash flare ember cinder scarlet sunny sol brand sage terra clay fern moss hazel slate olive reed cobalt juniper flint bay garnet dune ivy bramble heath cedar vale aspen echo sky mist iris lark gale storm aura wisp breeze cyan zenith tide coral rain brook pearl drift river delta cove marina meridian shore wade lake'.split(' '));
const HI = "(?:(?:hey|hi|hello|yo|ok|okay|so|and|well|but|no|yes|thanks|thank you|good (?:morning|evening|night)|morning|night)[,\\s]+)*";
const TURNS = "(?:what|who|why|how|when|where|which|can|could|would|will|do|does|did|are|were|have|should|you|you're|your|tell|help|please|give|look|pick|remind|thanks|any|i|i'm|we|let's)\\b";
const SAYS = "(?:'s (?:idea|turn|take|right|point|answer|joke|suggestion)|(?: also)? (?:said|says|told|thinks|thought|asked|mentioned|suggested|was right|is right|wants|knows|likes))\\b";

// { to: spoken to, about: only mentioned }, both as ids in the order they come up.
export function addressed(text, comps) {
  const t = flat(text), to = new Set(), about = [], list = (comps || []).filter((c) => String(c?.name || '').trim()); if (!t || !list.length) return { to: [], about };
  const plain = (c) => COMMON.has(c.name.toLowerCase()), any = `(?<![\\p{L}\\p{N}])@?(?:${list.map((c) => esc(c.name)).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}\\p{N}])`, row = `${any}(?:(?:\\s*,\\s*(?:and\\s+)?|\\s+(?:and|&|or)\\s+)${any})*`;
  const each = (s) => list.filter((c) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(c.name)}(?![\\p{L}\\p{N}])`, 'iu').test(s)), mark = (s) => each(s).forEach((c) => to.add(c.id));
  for (const c of list) if (new RegExp(`(?<![\\p{L}\\p{N}])@${esc(c.name)}(?![\\p{L}\\p{N}])`, 'iu').test(t)) to.add(c.id);
  const first = t.match(new RegExp(`^[^\\p{L}@]*${HI}(${row})(?=\\s*[,:;!?]|\\s*$|\\s+[-–—]|\\s*[.…]|\\s+${TURNS})`, 'iu'));
  // "Rain. Again." is the weather; "Rain, what do you think?" isn't.
  if (first && !(/^\s*[.…]/.test(t.slice(first[0].length)) && each(first[1]).every(plain))) mark(first[1]);
  const last = t.match(new RegExp(`(?:(,)\\s*|\\b(?:thanks|thank you|hey|hi|night|goodnight|morning|(?:what|how) about|you(?: (?:think|say|feel|reckon|mean|doing|up to))?)\\s+)(${row})[\\s?.!…]*$`, 'iu'));
  if (last && (!last[1] || /\byou(?:r|'re|'ve|'d|'ll)?\b|\?/i.test(t) || each(last[2]).some((c) => !plain(c) || last[2].includes(c.name)))) mark(last[2]);
  const at = (c) => t.search(new RegExp(`(?<![\\p{L}\\p{N}])${esc(c.name)}(?![\\p{L}\\p{N}])`, 'iu'));
  for (const c of list) {
    const n = esc(c.name), word = `(?<![\\p{L}\\p{N}])${n}(?![\\p{L}\\p{N}])`; if (to.has(c.id) || at(c) < 0) continue;
    if (!plain(c)
      || new RegExp(`(?<=[\\p{L}\\p{N},;:"'(-]\\s+)${word}`, 'u').test(t)                                          // a capital in the middle of a sentence
      || new RegExp(`(?<![\\p{L}\\p{N}])${n}${SAYS}`, 'iu').test(t)
      || new RegExp(`\\b(?:ask|tell|is|does|did|would)\\s+${word}(?=\\s+(?:awake|asleep|there|here|ok|okay|think|say|feel|like|know|want|mad|up|what|if|to|that|about)\\b|\\W*$)`, 'iu').test(t)) about.push(c);
  }
  const order = (ids) => ids.map((id) => list.find((c) => c.id === id)).sort((a, b) => at(a) - at(b)).map((c) => c.id);
  return { to: order([...to]), about: order(about.map((c) => c.id)) };
}
