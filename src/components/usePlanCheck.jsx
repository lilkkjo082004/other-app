import React, { useEffect, useRef, useState } from 'react';
import { C } from '../theme.js';
import { typed, weigh } from '../lib/actiongate.js';
import { lookAtPlan } from '../lib/ai.js';
import StopNote, { AskNote, WaitNote, LookNote } from './StopNote.jsx';

// Everything typed into Plan or Habits passes this before it is saved: first the words, on the
// device, then the second AI (lib/planlook.js). A yes covers those exact words and is checked once
// more.
//
// The check takes a moment, and life goes on meanwhile: another entry, another screen, something
// ticked off or deleted. So each entry is a job of its own, kept here and not in a screen:
//   - `commit(host)` puts it in place later, always into what is there by then, never into the list
//     from before the check. `host` is the open chat's way to change things (setPlanHost).
//   - What wasn't saved waits here with its words, and is shown where it was typed or, if that is
//     closed, at the top of Plan and Habits, with a line in the chat. Nothing is dropped silently.
let jobs = [], n = 0, host = {}; const heard = new Set(), open = new Map(), tell = () => heard.forEach((f) => f({}));
const put = (id, o) => { jobs = jobs.map((j) => (j.id === id ? { ...j, ...o } : j)); tell(); }, drop = (id) => { jobs = jobs.filter((j) => j.id !== id); tell(); };
export const setPlanHost = (h) => { host = h; };
export const clearPlanJobs = () => { jobs = []; tell(); };
async function run(job, confirmed) {
  const { id, text } = job, local = typed(text, job.minor), turn = ++n; if (local === 'no') { put(id, { v: 'no' }); job.back?.(text); return; }
  put(id, { v: 'look', turn }); const look = await lookAtPlan({ type: job.kind, text }, { profile: job.profile, confirmed });
  const now = jobs.find((j) => j.id === id); if (!now || now.turn !== turn) return;             // left out, or replaced by newer words
  const v = weigh(local, look, text); if (v === 'ok' || (v === 'ask' && confirmed)) { drop(id); job.commit(host); } else { put(id, { v }); if (v === 'no') job.back?.(text); }
}
const useJobs = () => { const [, again] = useState({}); useEffect(() => { heard.add(again); return () => heard.delete(again); }, []); };
const Job = ({ j }) => { const close = () => drop(j.id); return j.v === 'look' ? <LookNote text={j.text} /> : j.v === 'no' ? <StopNote onClose={close} /> : j.v === 'wait' ? <WaitNote text={j.text} onAgain={() => run(j, false)} onClose={close} /> : <AskNote text={j.text} onClose={close} onYes={() => run(j, true)} />; };
// What was typed in a place that isn't open now.
export function LeftOver() { useJobs(); return jobs.filter((j) => !open.get(j.scope)).map((j) => <Job key={j.id} j={j} />); }
// In the chat: something typed into Plan is still waiting for an answer.
export function PlanWaiting({ onOpen }) { useJobs(); const l = jobs.filter((j) => j.v !== 'look'); return l.length ? <button type="button" onClick={onOpen} style={{ width: '100%', minHeight: 40, padding: '8px 14px', background: C.surface, border: 'none', borderBottom: `1px solid ${C.border}`, color: C.text, fontSize: 13, textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", overflowWrap: 'anywhere' }}>Not on your Plan yet: “{l.at(-1).text.slice(0, 60)}”. Tap to look.</button> : null; }
// `scope`: where it is typed. `one`: only the latest words count there (a new name for something).
// `back`: gives the words back to an empty box when they can't be saved.
export default function usePlanCheck({ minor = false, profile = null, kind = 'task', scope = kind, one = false, back = null } = {}) {
  useJobs(); const giveBack = useRef(back); giveBack.current = back;
  useEffect(() => { open.set(scope, (open.get(scope) || 0) + 1); tell(); return () => { open.set(scope, open.get(scope) - 1); giveBack.current = null; tell(); }; }, [scope]);
  const send = (text, commit) => {
    if (jobs.some((j) => j.scope === scope && j.text === text && j.v === 'look')) return;       // Enter twice
    jobs = jobs.filter((j) => !(j.scope === scope && (one || j.text === text || j.v === 'no')));
    const job = { id: ++n, scope, text, kind, minor, profile, commit, back: (t) => giveBack.current?.(t), v: 'look' }; jobs = [...jobs, job]; run(job, false);
  };
  const mine = jobs.filter((j) => j.scope === scope); return [send, mine.length ? <>{mine.map((j) => <Job key={j.id} j={j} />)}</> : null, () => { jobs = jobs.filter((j) => j.scope !== scope); tell(); }];
}
