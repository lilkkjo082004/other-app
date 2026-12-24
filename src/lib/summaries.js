// Notes of the older parts of a chat, so a long conversation doesn't start from
// nothing. A companion is sent the last 30 messages; before that, these notes.
//
//   segment { id, conv, ids, from, to, points: [text], ts }
//
// They follow the same rules as everything else that is made from messages:
//  - Written only from what may be learned (memoryrules.js): not with memory off,
//    not from "don't remember" messages, blocked subjects, or, while "ask me
//    first" is on, sensitive talk.
//  - Used only in the chat they came from. A group one may also be used in private
//    with someone who was there.
//  - Every point is checked again each time it is used.
//  - Deleting a message, or forgetting what was in it, removes the whole segment.
import { learnable, visibleText, forgottenText, isWithheld, isGone, memoryOn, learningOn, reviewOn, words } from './memoryrules.js';
import { crisisKind } from './crisis.js';
import { sensitive, neverKeep } from './subjects.js';
import { GROUP, dmId, messagesIn } from './conversations.js';

export const RECENT = 30, BATCH = 40, MOST = 12;
// The next stretch worth noting, or null. Never the part still being sent whole.
export function nextStretch(msgs, conv, segments = [], rules) {
  if (!learningOn(rules, conv)) return null;
  const all = messagesIn(msgs, conv).filter((m) => (m.role === 'user' || m.role === 'assistant') && !m.kind && m.content), old = all.slice(0, Math.max(0, all.length - RECENT)), covered = new Set(segments.filter((s) => s.conv === conv).flatMap((s) => s.ids));
  const last = Math.max(0, ...segments.filter((s) => s.conv === conv).map((s) => s.to)), fresh = old.filter((m) => !covered.has(m.id) && (m.ts || 0) > last); if (fresh.length < BATCH) return null;
  const part = fresh.slice(0, BATCH), use = learnable(rules, part, { writing: true }).filter((m) => !crisisKind(m.content));
  return { conv, ids: part.map((m) => m.id), from: part[0].ts, to: part.at(-1).ts, use };
}
export function makeSegment(st, points, rules, now = Date.now()) {
  const who = { id: null, mode: 'group' }, keep = (points || []).map((p) => String(p || '').replace(/\s+/g, ' ').trim().slice(0, 180)).filter((p) => p && !neverKeep(p) && !crisisKind(p) && !(reviewOn(rules) && sensitive(p)) && (st.conv === GROUP ? visibleText(rules, p, who) : !forgottenText(rules, p))).slice(0, 6);
  return { id: `sum_${st.ids[0]}`, conv: st.conv, ids: st.ids, from: st.from, to: st.to, points: keep, ts: now };   // an empty one still marks the stretch as read
}
// Drop every segment that touched something since deleted or forgotten.
export function cleanSegments(segments, { removed, rules, msgs = [] }) {
  const gone = isGone(removed), withheld = new Set(msgs.filter((m) => m.noMemory || isWithheld(rules, m)).map((m) => m.id));
  const next = (segments || []).filter((s) => !gone.has(s.id) && !s.ids.some((id) => gone.has(id) || withheld.has(id)) && !s.points.some((p) => forgottenText(rules, p)));
  return next.length === (segments || []).length ? segments : next;
}
export function mergeSegments(a, b, gone) {
  const out = []; for (const s of [...(a || []), ...(b || [])].sort((x, y) => y.ids.length - x.ids.length || y.ts - x.ts)) if (!gone.has(s.id) && !s.ids.some((i) => gone.has(i)) && !out.some((o) => o.conv === s.conv && o.from <= s.to && s.from <= o.to)) out.push(s);
  return out.sort((x, y) => x.from - y.from);
}
// What one companion may use in one chat, as [{ text, to }], oldest first.
export function notesFor(segments, comp, mode, rules) {
  if (!memoryOn(rules)) return []; const own = dmId(comp.id), who = { id: comp.id, mode };
  return (segments || []).filter((s) => (s.conv === GROUP || (mode !== 'group' && s.conv === own)) && !(s.conv === GROUP && comp.joinedAt && s.from < comp.joinedAt)).flatMap((s) => s.points.map((text) => ({ text, to: s.to, own: s.conv === (mode === 'group' ? GROUP : own) }))).filter((p) => visibleText(rules, p.text, who));
}
export function notesBlock(notes, about = '', name = 'them') {
  if (!notes?.length) return ''; const topic = words(about), n = notes.length;
  const pick = notes.map((p, i) => [words(p.text).filter((w) => topic.includes(w)).length * 3 + i / n + (p.own ? 1 : 0), i]).sort((a, b) => b[0] - a[0]).slice(0, MOST).map((x) => x[1]).sort((a, b) => a - b).map((i) => notes[i]);
  return `\nEARLIER, before the messages below (short notes; they may leave things out, so if ${name} remembers it differently, go with ${name}):\n${pick.map((p) => `- ${p.text}`).join('\n')}`;
}
