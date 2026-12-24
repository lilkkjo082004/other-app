// What the person has said about their memories, and making it stick.
//
// memoryRules, saved with the session:
//   blocks: [{ id, at, fp, allow }]   Something forgotten (allow: []) or kept to
//           certain companions (allow: [ids]). `fp` is a scrambled fingerprint of
//           its main words, because keeping the words would defeat forgetting.
//           It isn't readable, but someone holding the session could test
//           guesses against it.
//   topics: [{ id, at, text }]        "Never remember anything about…"
//   learn:  { [conversation]: { on, at } }
//   since:  time                      Learning never reads anything said before
//           this. It moves up each time something is forgotten or corrected, so
//           the same old chat can't teach it again.
//
// Pure, and imports nothing, so storage, sync and prompts can all use it.

export const EMPTY_RULES = { blocks: [], topics: [], learn: {}, since: 0 };
export const rulesOf = (r) => ({ ...EMPTY_RULES, ...(r || {}) });
const MAX_BLOCKS = 400, MAX_TOPICS = 60;
export const ruleId = () => 'r_' + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36));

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
const print = (id, text) => words(text).map((w) => mix(`${id}|${w}`));
// Mostly the same words, and not merely one word in common with something longer.
const alike = (have, want) => { if (!have.length || !want.length) return false; const n = have.filter((x) => want.includes(x)).length; return n / want.length >= 0.6 && n / have.length >= 0.4; };
export const sameThing = (a, b) => alike(words(a), words(b)) && alike(words(b), words(a));
const hits = (block, text) => alike(print(block.id, text), block.fp);

export const aboutTopic = (topic, text) => { const t = words(topic), w = new Set(words(text)); return t.length > 0 && t.every((x) => w.has(x)); };

// May this companion hold this memory? Something the person wrote, confirmed or
// corrected after the rule was made wins over the rule.
export function allowed(rules, m, compId) {
  const r = rulesOf(rules);
  if (!m?.text) return false;
  const newer = (at) => (m.editedAt || 0) > (at || 0);
  if (r.topics.some((t) => !newer(t.at) && aboutTopic(t.text, m.text))) return false;
  return !r.blocks.some((b) => !newer(b.at) && !(b.allow || []).includes(compId) && hits(b, m.text));
}
const restricted = (rules, m) => rulesOf(rules).blocks.some((b) => (b.allow || []).length && hits(b, m.text));

// Newly learned things, as one companion may keep them.
export const admit = (rules, found, compId) => (found || []).filter((m) => allowed(rules, m, compId)).map((m) => (restricted(rules, m) ? { ...m, scope: 'private' } : m));

export const learningOn = (rules, conv) => rulesOf(rules).learn[conv]?.on !== false;
// What learning may read from one conversation.
export const readable = (rules, conv, msgs) => (learningOn(rules, conv) ? (msgs || []).filter((m) => !m.noMemory && (m.ts || 0) > rulesOf(rules).since) : []);

export function addBlock(rules, text, allow = [], now = Date.now()) {
  const r = rulesOf(rules), id = ruleId();
  return { ...r, since: Math.max(r.since, now), blocks: [...r.blocks, { id, at: now, fp: print(id, text), allow }].slice(-MAX_BLOCKS) };
}
export const blocksFor = (rules, text) => rulesOf(rules).blocks.filter((b) => hits(b, text)).map((b) => b.id);
export const dropBlocks = (rules, ids) => ({ ...rulesOf(rules), blocks: rulesOf(rules).blocks.filter((b) => !ids.includes(b.id)) });
export function addTopic(rules, text, now = Date.now()) {
  const r = rulesOf(rules), t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!t || !words(t).length || r.topics.some((x) => x.text.toLowerCase() === t.toLowerCase())) return r;
  return { ...r, topics: [...r.topics, { id: ruleId(), at: now, text: t }].slice(-MAX_TOPICS) };
}
export const setLearning = (rules, conv, on, now = Date.now()) => ({ ...rulesOf(rules), learn: { ...rulesOf(rules).learn, [conv]: { on, at: now } } });

// Two devices: keep every rule from both, minus any taken back on either.
export function mergeRules(a, b, removed = []) {
  const x = rulesOf(a), y = rulesOf(b), gone = new Set(removed);
  const both = (k) => [...new Map([...y[k], ...x[k]].map((r) => [r.id, r])).values()].filter((r) => !gone.has(r.id)).sort((p, q) => (p.at || 0) - (q.at || 0));
  const learn = { ...y.learn };
  for (const [k, v] of Object.entries(x.learn)) if (!learn[k] || (v.at || 0) >= (learn[k].at || 0)) learn[k] = v;
  return { blocks: both('blocks').slice(-MAX_BLOCKS), topics: both('topics').slice(-MAX_TOPICS), learn, since: Math.max(x.since || 0, y.since || 0) };
}
export function forgetCompanion(rules, id) {
  if (!rules) return rules;
  const r = rulesOf(rules), learn = { ...r.learn }; delete learn[`dm:${id}`];
  return { ...r, learn, blocks: r.blocks.map((b) => ((b.allow || []).includes(id) ? { ...b, allow: b.allow.filter((x) => x !== id) } : b)) };
}

// One companion's memories from two devices. The latest edit of a memory wins;
// a memory both learned separately is kept once.
export function mergeLists(newer, older, { gone = new Set(), rules, compId } = {}) {
  const byId = new Map();
  for (const m of [...(newer || []), ...(older || [])]) {
    if (!m || gone.has(m.id)) continue;
    const had = byId.get(m.id);
    if (!had) byId.set(m.id, m);
    else { const pick = (m.editedAt || 0) > (had.editedAt || 0) ? m : had; byId.set(m.id, had.followed || m.followed ? { ...pick, followed: true } : pick); }
  }
  const seen = new Map();
  for (const m of byId.values()) {
    if (!allowed(rules, m, compId)) continue;
    const k = `${m.kind}:${(m.text || '').toLowerCase().trim()}`, first = seen.get(k);
    if (!first) seen.set(k, m);
    else if (first.editedAt || m.editedAt) seen.set(k, (m.editedAt || 0) > (first.editedAt || 0) ? m : first);
    else if (m.scope === 'group' && first.scope !== 'group') seen.set(k, { ...first, scope: 'group' });
  }
  return [...seen.values()].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}
