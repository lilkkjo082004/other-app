import { NOT_EMERGENCY } from '../lib/concern.js';
import { convOfMode, visibleInView, legacyCount } from '../lib/conversations.js';
import { fmtDay } from './format.jsx';

// What the transcript shows: this conversation, or search results, by day.
export function arrangeMessages({ chatMode, msgs, ambient, searchAll, search, comps, priv, memOf, lore, jokes }) {
  // Carry each message's index in `msgs` so search results can jump back to it.
  const inConv = (m) => m.conversationId === convOfMode(chatMode) || (m.sharedWith || []).includes(convOfMode(chatMode));
  const indexed = msgs.map((m, idx) => ({ m, idx }));
  const openConv = convOfMode(chatMode);
  const visible = indexed.filter(({ m }) => visibleInView(m, openConv));
  const protectedCount = legacyCount(msgs);
  // Ambient catch-up is companion-to-companion, so it only shows in group view.
  const stream = chatMode === 'group' ? [...ambient.map((m) => ({ m, idx: -1 })), ...visible] : visible;
  // The newest line decides: a reply may be tried again only if nothing was said since.
  // A message left without a reply (stopped, or cut off) can be answered instead.
  const newest = [...msgs].reverse().find((m) => (m.role === 'assistant' || m.role === 'user') && m.conversationId === openConv);
  const lastAssistant = newest?.role === 'assistant' ? newest : undefined, unanswered = newest?.role === 'user' && !newest.kind && newest.content !== NOT_EMERGENCY ? newest : undefined;
  // Search covers the open conversation; "All chats" widens it to everything.
  const inSearch = (m) => searchAll || inConv(m);
  const q = (search || '').trim().toLowerCase();
  const searching = search != null && q.length > 0;
  const base = searching
    ? indexed.filter(({ m }) => (m.role === 'user' || m.role === 'assistant') && !m.isAmbient && inSearch(m) && (m.content || '').toLowerCase().includes(q))
    : stream;
  // "& history": search also reaches what companions remember, the letters they
  // wrote, your shared lore, and inside jokes — things that never scroll by in
  // the chat. These can't be jumped to, so they render as their own cards.
  const histHits = [];
  if (searching) {
    for (const c of comps) {
      if (c.status === 'deleted') continue;
      if (!searchAll && priv && c.id !== priv.id) continue;
      for (const mem of memOf(c.id)) if ((searchAll || priv || mem.scope === 'group') && (mem.text || '').toLowerCase().includes(q)) histHits.push({ kind: 'memory', text: mem.text, who: c.name, color: c.color?.primary, ts: mem.ts });
      for (const l of (c.letters || [])) if ((l.text || '').toLowerCase().includes(q)) histHits.push({ kind: 'letter', text: l.text, who: c.name, color: c.color?.primary, ts: l.ts });
    }
    for (const l of lore) if ((l.text || '').toLowerCase().includes(q)) histHits.push({ kind: 'lore', text: 'remember when ' + l.text, ts: l.ts });
    for (const j of jokes) if ((j.text || '').toLowerCase().includes(q)) histHits.push({ kind: 'joke', text: j.text, ts: j.ts });
    histHits.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }
  // Day-jump: when the search box is open but empty, offer chips that scroll
  // straight to the start of any day in your history (most recent first).
  const dayJump = [];
  if (search != null && !searching) {
    const firstOf = new Map();
    for (let k = 0; k < msgs.length; k++) {
      const m = msgs[k];
      if (!m.ts || !inConv(m)) continue;
      const key = new Date(m.ts).toDateString();
      if (!firstOf.has(key)) firstOf.set(key, { label: fmtDay(m.ts), idx: k });
    }
    dayJump.push(...[...firstOf.values()].reverse());
  }
  // Tag each message with a day-separator label when the calendar day changes.
  let prevDay = null;
  let ambientHeaderDone = false;
  const decorated = base.map(({ m, idx }) => {
    let dayLabel = null;
    if (m.ts) { const d = new Date(m.ts).toDateString(); if (d !== prevDay) { dayLabel = fmtDay(m.ts); prevDay = d; } }
    let ambientHead = false;
    if (!searching && m.isAmbient && !ambientHeaderDone) { ambientHead = true; ambientHeaderDone = true; }
    return { m, idx, dayLabel, ambientHead };
  });
  const totalResults = decorated.length + histHits.length;
  return { inConv, searching, totalResults, dayJump, protectedCount, visible, histHits, q, decorated, openConv, lastAssistant, unanswered };
}
