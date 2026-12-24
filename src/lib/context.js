// Builds the exact {system, messages} a companion receives. Kept free of
// network/config imports so the isolation guarantees are testable in Node.
// It re-applies the conversation filter itself, so a caller that passes too
// much history still can't leak one companion's private chat to another.
import { buildSystemBlocks } from './prompt.js';
import { recallBlock } from './recall.js';
import { transcriptFor, witnessedBy, sharedCount, memoriesFor, loreFor } from './conversations.js';

export const MAX_HISTORY = 30;

// The user's profile as one companion may know it in one kind of chat.
export function profileFor(comp, profile, mode, { msgs = [], memories = [], lore = [], jokes = [], ...rest } = {}) {
  return {
    ...profile, ...rest,
    memories: memoriesFor(memories, mode),
    lore: loreFor(lore, comp, mode),
    jokes: loreFor(jokes, comp, mode),
    relCount: sharedCount(comp, msgs),
    ...(mode === 'group' ? {} : { relHistory: witnessedBy(comp, msgs) }),
  };
}

export function buildRequest(comp, profile, msgs, allC, mode) {
  const convo = transcriptFor(comp, msgs, mode);
  // Stable prefix is cached by the proxy (Anthropic prompt caching); volatile
  // tail carries live state and recall, which change turn to turn.
  const { stable, volatile } = buildSystemBlocks(comp, profile, allC, mode, convo);
  let volatileText = volatile;
  const recent = convo.length > MAX_HISTORY ? convo.slice(convo.length - MAX_HISTORY) : convo;
  // Pull a few relevant messages from before the recent window, keyed off the
  // user's latest line, and add them to the volatile tail as long-term recall.
  if (convo.length > MAX_HISTORY) {
    const lastUser = [...recent].reverse().find((m) => m.role === 'user');
    const block = recallBlock(convo.slice(0, convo.length - MAX_HISTORY), lastUser?.content, profile.name);
    if (block) volatileText += `\n\n${block}`;
  }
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
  return { system, systemBlocks, messages: apiMsgs };
}
