import { useRef, useState } from 'react';
import { isDm, dmCompanion, messagesIn, GROUP } from '../lib/conversations.js';
import { minorOf } from '../lib/youth.js';
import { workOf, carryOut, takeBack, tick, put } from '../lib/work.js';
import { can, setCan } from '../lib/abilities.js';
import { nextStretch, makeSegment } from '../lib/summaries.js';
import { addRemoved } from '../lib/memoryrules.js';
import { summarize, lookAtPlan } from '../lib/ai.js';

const PLAN = new Set(['task', 'reminder', 'done', 'note', 'move', 'step']);
// The person's plan, what companions may do, and notes of long chats.
export function useWork({ onHelp,  restored, setMsgs, setRemoved, comps, rulesNow, msgsRef, profile }) {
  const [work, setWork] = useState(() => (restored?.work ? workOf(restored.work) : undefined));
  const [summaries, setSummaries] = useState(restored?.summaries);
  const [focusProject, setFocusProject] = useState(null);
  const ref = useRef(work); ref.current = work;
  const segs = useRef(summaries); segs.current = summaries;
  const busy = useRef(false), asking = useRef({});
  const change = (fn) => { const next = fn(workOf(ref.current)); ref.current = next; setWork(next); };
  const remove = (ids) => setRemoved((r) => addRemoved(r, ids));

  // Do what a companion's reply asks for. The card on the message shows what
  // really happened; if nothing did, there is no card.
  // `look`: what the second AI said about it (lib/planlook.js), null if it couldn't.
  function act(action, comp, conv, msgId, sure = false, look = null, again = false) {
    if (!PLAN.has(action?.type)) return null;
    const r = carryOut(ref.current, action, { comp, conv, msgId, sure, look, msgs: messagesIn(msgsRef.current, conv), rules: rulesNow(), minor: minorOf(profile), mode: isDm(conv) ? 'private' : 'group', living: comps.filter((c) => c.status !== 'deleted').map((c) => c.id) });
    if (!r) return null;
    // Two companions asking about the same thing is one question.
    if (r.did.kind === 'held' && !again) { const k = `${conv}|${r.did.text.toLowerCase()}|${r.did.ask?.at ? Math.floor(new Date(r.did.ask.at).getTime() / 6e4) : r.did.ask?.due || ''}`; if (asking.current.k === k && Date.now() - asking.current.at < 6e5) return { same: true }; asking.current = { k, at: Date.now() }; }
    ref.current = r.work; setWork(r.work); return r.did;
  }
  // Everything one reply asked for. `short` is true if any of it didn't happen.
  function actAll({ actions, failed }, comp, conv, msgId, looks = new Map()) { const plan = actions.filter((a) => PLAN.has(a.type)), did = plan.map((a) => act(a, comp, conv, msgId, false, looks.get(a) ?? null)).filter(Boolean); return { did: did.filter((d) => !d.same), short: failed > 0 || did.length < plan.length }; }
  function undo(m, k = null) {
    const list = [].concat(m.did || []), which = list.map((_, i) => i).filter((i) => (k === null || i === k) && !list[i].undone); let gone = [];
    const kept = new Set();                              // newest first, so two moves of one task go back to the first day
    for (const i of [...which].reverse()) { const r = takeBack(ref.current, list[i]); if (r.none) { kept.add(i); continue; } ref.current = r.work; gone = [...gone, ...r.gone]; }
    setWork(ref.current); if (gone.length) remove(gone);
    setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, did: list.map((d, i) => (!which.includes(i) ? d : kept.has(i) ? (d.kind === 'held' || d.kind === 'already' ? d : { ...d, left: true }) : { ...d, undone: true })) } : x)));
  }
  // The person said yes on the card, or "Try again" where it couldn't be checked. Everything is
  // asked again, words and AI: what was said since may change the answer, and a yes never makes
  // something harmful fine.
  const checking = useRef(new Set());
  async function confirmHeld(m, k, yes) {
    const list = [].concat(m.did || []), d = list[k], key = `${m.id}|${k}`; if (d?.kind !== 'held' || d.closed || checking.current.has(key)) return;
    const put_ = (y) => setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, did: [].concat(x.did || []).map((z, i) => (i === k && z.kind === 'held' && !z.closed ? y : z)) } : x)));
    if (!yes) { put_({ ...d, closed: 'no' }); return; }
    checking.current.add(key);
    try {
      const comp = comps.find((c) => c.id === m.companion?.id) || m.companion, conv = m.conversationId, look = await lookAtPlan(d.ask, { comp, profile: { ...profile, memoryRules: rulesNow() }, msgs: msgsRef.current, mode: isDm(conv) ? 'private' : 'group', at: m.id, confirmed: !d.wait || !!d.first });
      const now = [].concat(msgsRef.current.find((x) => x.id === m.id)?.did || [])[k]; if (now?.kind !== 'held' || now.closed) return;      // answered or deleted meanwhile
      if (look === 'no') onHelp?.(conv);      // refused because someone could be hurt: where to turn
      // Its time has passed while it waited: it goes on the list, without a reminder.
      const ask = d.ask.type === 'reminder' && !(new Date(d.ask.at).getTime() > Date.now()) ? { ...d.ask, type: 'task', at: undefined } : d.ask, done = act(ask, comp, conv, m.id, !d.wait || !!d.first, look, true); put_(done?.kind ? done : { ...d, closed: 'refused' });
    } finally { checking.current.delete(key); }
  }
  const tickTask = (id) => change((w) => ({ ...w, tasks: put(w.tasks, tick(w.tasks.find((t) => t.id === id))) }));

  // Note an older stretch of this chat, at most one per turn, after a reply.
  async function noteOlder(conv) {
    if (busy.current || !can(ref.current, 'summaries')) return;
    const st = nextStretch(msgsRef.current, conv, segs.current || [], rulesNow()); if (!st) return;
    busy.current = true;
    try {
      const names = conv === GROUP ? null : comps.find((c) => c.id === dmCompanion(conv))?.name, points = st.use.filter((m) => m.role === 'user').length >= 3 ? await summarize(profile, st.use, names) : [];
      // Rules or messages may have changed while waiting.
      const still = new Set(messagesIn(msgsRef.current, conv).map((m) => m.id));
      if (points && st.ids.every((id) => still.has(id))) { const again = nextStretch(msgsRef.current, conv, segs.current || [], rulesNow()); if (again && again.use.length === st.use.length) setSummaries((s) => [...(s || []), makeSegment(st, points, rulesNow())]); }
    } catch (e) { /* tried again after a later message */ }
    busy.current = false;
  }
  return { work, workRef: ref, setWork, change, actAll, undo, confirmHeld, tickTask, remove, summaries, setSummaries, noteOlder, focusProject, setFocusProject, setAbility: (k, on) => change((w) => setCan(w, k, on)) };
}
