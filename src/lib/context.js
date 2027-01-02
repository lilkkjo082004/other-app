// Builds the exact {system, messages} a companion receives. Kept free of
// network/config imports so the isolation guarantees are testable in Node.
// It re-applies the conversation filter itself, so a caller that passes too
// much history still can't leak one companion's private chat to another.
import { buildSystemBlocks } from './prompt.js';
import { humanPast } from './identity.js';
import { turnNote, roomFor, aboutNow, asksAll } from './turn.js';
import { relevant } from './memory.js';
import { recallBlock } from './recall.js';
import { transcriptFor, witnessedBy, sharedCount, memoriesFor, loreFor } from './conversations.js';
import { visibleWork, workBlock, unclearWhich } from './work.js';
import { notesFor, notesBlock } from './summaries.js';
import { can } from './abilities.js';
import { concernIn } from './concern.js';
import { hintsIn } from './hints.js';
import { sensitive } from './subjects.js';
import { riskNote } from './crisis.js';
import { allowed, mayMentionPast, memoryOn, rulesOf, words, offLimits, visibleMessages, visibleOlder, visibleText, mayUseWriting } from './memoryrules.js';

export const MAX_HISTORY = 30;
export const MAX_CHARS = 14000;            // recent chat sent with one reply; older talk is recalled by topic

// A companion as these rules allow them to appear in a prompt. What they wrote
// about something forgotten is gone; who they are stays.
export function withRules(comp, rules, who) {
  const ok = (x) => mayUseWriting(rules, x?.text, who), fine = (l) => (l || []).filter((x) => !offLimits(rules, x, who));
  const own = (x) => !offLimits(rules, x, who) && !humanPast(x);
  const self = comp.self && { ...comp.self, values: fine(comp.self.values), dreams: fine(comp.self.dreams), opinions: fine(comp.self.opinions), secret: own(comp.self.secret) ? comp.self.secret : '', history: own(comp.self.history) ? comp.self.history : '' };
  return { ...comp, ...(self ? { self } : {}), journal: (comp.journal || []).filter(ok), growth: (comp.growth || []).filter(ok), shift: ok(comp.shift) ? comp.shift : undefined, want: comp.want && !offLimits(rules, comp.want.text, who) ? comp.want : undefined, adopted: memoryOn(rules) && !offLimits(rules, comp.adopted || '', who) ? comp.adopted : undefined };
}

// The user's profile as one companion may know it in one kind of chat.
export function profileFor(comp, profile, mode, { msgs = [], memories = [], lore = [], jokes = [], rules, work, goals, summaries, living = [], focusProject = null, ...rest } = {}) {
  const who = { id: comp.id, mode }, ok = (x) => mayUseWriting(rules, x.text, who);
  return {
    ...profile, ...rest, memoryRules: rules, abilities: { can: work?.can || {} }, focusProject,
    ...(can(work, 'local') ? {} : { weather: undefined }), ...(can(work, 'calendar') ? {} : { upcoming: undefined }),
    plan: work || goals?.length ? visibleWork(work, goals, { compId: comp.id, mode, living, rules, joinedAt: comp.joinedAt }) : null,
    chatNotes: can(work, 'summaries') ? notesFor(summaries, comp, mode, rules) : [],
    memories: memoryOn(rules) ? memoriesFor(memories, mode).filter((m) => allowed(rules, m, comp.id)).map((m) => (m.history ? { ...m, history: m.history.filter((h) => h.why === 'changed' && !riskNote(h.text) && (mode !== 'group' || h.scope === 'group') && mayMentionPast(rules, h.text, who)) } : m)).map((m) => (m.done && mode === 'group' && m.doneScope && m.doneScope !== 'group' ? { ...m, done: undefined } : m)) : [],
    // Each companion is asked about the version they themselves were told.
    unsettled: memoryOn(rules) ? rulesOf(rules).pending.filter((p) => { const mine = p.vs?.by?.[comp.id]; return mine && p.for.includes(comp.id) && (mode !== 'group' || (p.scope === 'group' && mine.scope === 'group')) && !sensitive(p.text) && !sensitive(mine.text) && !riskNote(mine.text) && allowed(rules, p, comp.id); }).map((p) => ({ old: p.vs.by[comp.id].text, next: p.text })) : [],
    lore: loreFor(lore, comp, mode).filter(ok),
    jokes: loreFor(jokes, comp, mode).filter(ok),
    relCount: sharedCount(comp, msgs),
    ...(mode === 'group' ? {} : { relHistory: visibleMessages(rules, witnessedBy(comp, msgs), who) }),
  };
}

export function buildRequest(rawComp, profile0, msgs, rawAll, mode) {
  const rules = profile0.memoryRules, who = { id: rawComp.id, mode };
  const comp = withRules(rawComp, rules, who), allC = rawAll.map((c) => (c.id === rawComp.id ? comp : withRules(c, rules, who)));
  const convo = visibleMessages(rules, transcriptFor(comp, msgs, mode), who);
  // Only what belongs to what is being talked about now. A cue of the app's own counts too:
  // that is where it says what to ask about.
  const cue = convo.at(-1)?.ephemeral ? convo.at(-1).content : '', asking = convo.findLast((m) => m.role === 'user' && !m.ephemeral)?.content || '';
  const fitting = relevant(profile0.memories, `${aboutNow(convo)} ${cue}`, { all: asksAll(asking) }), profile = { ...profile0, memories: fitting };
  // Stable prefix is cached by the proxy (Anthropic prompt caching); volatile
  // tail carries live state and recall, which change turn to turn.
  const { stable, volatile } = buildSystemBlocks(comp, profile, allC, mode, convo);
  let volatileText = volatile;
  let from = Math.max(0, convo.length - MAX_HISTORY), size = 0;
  for (let i = convo.length - 1; i >= from; i--) { size += String(convo[i].content || '').length; if (size > MAX_CHARS && i < convo.length - 2) { from = i + 1; break; } }
  const recent = convo.slice(from), older = convo.slice(0, from);
  // Pull a few relevant messages from before the recent window, keyed off the
  // user's latest line, and add them to the volatile tail as long-term recall.
  if (older.length) {
    const lastUser = [...recent].reverse().find((m) => m.role === 'user');
    const block = recallBlock(visibleOlder(rules, older, who), lastUser?.content, profile.name);
    if (block) volatileText += `\n\n${block}`;
  }
  if (fitting.length) volatileText += `\nIf something they said in this chat differs from what you remember, what they said last is what counts.`;
  // Two versions of something, waiting for the person. Worth one light question if
  // it is the subject anyway.
  const about = words([...convo].reverse().find((m) => m.role === 'user' && !m.ephemeral)?.content || '');
  const open = (profile.unsettled || []).find((u) => words(`${u.old} ${u.next}`).filter((w) => about.includes(w)).length >= 1);
  if (open) volatileText += `\nYOU HAVE TWO VERSIONS and don't know which is right: "${open.old}" and "${open.next}". Don't pick one. If it fits, ask lightly, once.`;
  const lately = convo.filter((m) => m.role === 'user' && !m.ephemeral).slice(-3).map((m) => m.content).join(' ');
  if (older.length || convo.length < 4) volatileText += notesBlock(profile.chatNotes, lately, profile.name);      // nothing older, nothing to add
  volatileText += workBlock(profile.plan, { name: profile.name, about: lately, focusId: profile.focusProject });
  // Said earlier in this chat, so a quieter message now isn't taken as all clear.
  const concern = concernIn(convo); if (concern && concern.level !== 'now') volatileText += `\nEARLIER IN THIS CHAT they said something that may mean real danger. A calmer message since doesn't mean it is over. ${concern.level === 'near' ? 'Take this message as possibly about that, and check gently.' : 'The talk has moved on: follow them, don\'t bring it up again, but take any sign of it seriously.'}`;
  // Weak signs that came together. The same request, a closer look: no second call.
  if (!concern && hintsIn(convo).length) volatileText += `\nLOOK CLOSER: a few small things in their last messages could mean something is wrong, or nothing at all. Read them together before you write the safety line. If you can't rule it out, use possible and ask one plain question about it. Don't assume, don't play it down, and don't cheer them on.`;
  volatileText += turnNote({ comp, convo, name: profile.name, mode, support: profile.supportStyle, serious: !!concern || hintsIn(convo).length > 0, unclear: unclearWhich(profile.plan?.tasks, convo), mayQuote: (m) => !m.noMemory && visibleText(rules, m.content, who) });
  // systemBlocks enables prompt caching on the new worker; `system` (plain
  // string) is the backward-compatible fallback an older worker still handles,
  // so a client deploy can never outrun a worker deploy.
  const systemBlocks = [
    { type: 'text', text: stable, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: volatileText },
  ];
  const system = stable + volatileText;
  const apiMsgs = recent.map((m) => {
    if (m.role === 'user') return { role: 'user', content: `${profile.name || 'User'}: ${m.content}` };
    if (m.companion && m.companion.id === comp.id) return { role: 'assistant', content: m.content };
    const tag = m.isAmbient ? `${m.companion?.name} (earlier)` : (m.companion?.name || 'Someone');
    return { role: 'user', content: `${tag}: ${m.content}` };
  });
  while (apiMsgs.length && apiMsgs[0].role !== 'user') apiMsgs.shift();
  if (!apiMsgs.length) {
    apiMsgs.push({ role: 'user', content: `${profile.name || 'User'} just opened the chat. Say hello in your own voice.` });
  }
  const last = [...convo].reverse().find((m) => m.role === 'user');
  return { system, systemBlocks, messages: apiMsgs, maxTokens: last && !last.ephemeral ? roomFor(last.content) : 400 };
}
