import React, { useEffect, useRef, useState } from 'react';
import { C } from '../theme.js';
import { typed, weigh } from '../lib/actiongate.js';
import { lookAtPlan } from '../lib/ai.js';
import { newTask, newProject, readWhen } from '../lib/work.js';
import { newGoal, addGoal } from '../lib/goals.js';
import { loadHabits, saveHabits, addHabit } from '../lib/habits.js';
import StopNote, { AskNote, WaitNote, LookNote, KeptNote } from './StopNote.jsx';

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
//   - What is still being checked or waiting is also kept on this device, so that closing Other loses
//     nothing: the words, where they were typed and when, never what the check thought. What was
//     refused is not kept. Signing out, a reset and another account's copy remove it.
const KEPT = 'other_plan_waiting', TAB = `other-plan-${Math.random().toString(36).slice(2)}`, PLACES = { goal: 'goal', project: 'project' };
const stored = () => { try { const l = JSON.parse(localStorage.getItem(KEPT) || '[]'); return Array.isArray(l) ? l.filter((x) => x && typeof x.text === 'string' && x.text && x.key) : []; } catch (e) { return []; } };
const store = (l) => { try { if (l.length) localStorage.setItem(KEPT, JSON.stringify(l.slice(-50))); else localStorage.removeItem(KEPT); } catch (e) { /* no room: it still waits on the screen */ } };
const keep = () => { const was = stored(), mine = jobs.filter((j) => j.v !== 'no').map((j) => ({ key: j.key, tab: TAB, text: j.text, as: j.as, at: j.at })); if (was.length || mine.length) store([...was.filter((x) => x.tab !== TAB), ...mine]); };
// Where it goes when the screen it was typed in is gone: a list of its own, or the tasks.
const PUT = {
  goal: (j) => (h) => h.setGoals((l) => addGoal(l, newGoal(j.text))),
  project: (j) => (h) => { const q = newProject(j.text, { with: 'all' }); h.change((x) => ({ ...x, projects: [q, ...x.projects] })); },
  habit: (j) => () => { saveHabits(addHabit(loadHabits(), j.text, { em: '✦', when: 'anytime', time: '', freq: { type: 'daily' }, duration: null })); window.dispatchEvent(new Event('other-habits')); },
  task: (j) => (h) => { const r = readWhen(j.text, j.at) || { text: j.text }; h.change((x) => ({ ...x, tasks: [newTask(r.text || j.text, r), ...x.tasks] })); },
};
let jobs = [], n = 0, host = {}; const heard = new Set(), open = new Map(), tell = () => { keep(); heard.forEach((f) => f({})); };
const put = (id, o) => { jobs = jobs.map((j) => (j.id === id ? { ...j, ...o } : j)); tell(); }, drop = (id) => { jobs = jobs.filter((j) => j.id !== id); tell(); };
export const setPlanHost = (h) => { host = h; };
export const clearPlanJobs = () => { jobs = []; store([]); tell(); };
// Left by a tab that is gone. Another one that is still open keeps its own.
async function pickUp() {
  if (!stored().length) return; let alive = [];
  try { alive = (await navigator.locks.query()).held.map((l) => l.name); } catch (e) { /* an older browser: all of it is taken over */ }
  const left = stored().filter((x) => x.tab !== TAB && !alive.includes(x.tab)); if (!left.length) return;
  store(stored().filter((x) => !left.some((y) => y.key === x.key)));
  jobs = [...left.map((x) => { const j = { id: ++n, key: x.key, scope: 'kept', text: x.text, as: PUT[x.as] ? x.as : 'task', at: Number(x.at) || Date.now(), v: 'kept' }; return { ...j, kind: j.as === 'habit' ? 'habit' : 'task', commit: PUT[j.as](j) }; }), ...jobs]; tell();
}
if (typeof window !== 'undefined') { try { navigator.locks.request(TAB, () => new Promise(() => {})).catch(() => {}); } catch (e) { /* no locks here */ } pickUp(); setTimeout(pickUp, 3000); }
async function run(job, confirmed) {
  const { id, text } = job, local = typed(text, job.minor), turn = ++n; if (local === 'no') { put(id, { v: 'no' }); job.back?.(text); return; }
  put(id, { v: 'look', turn }); const look = await lookAtPlan({ type: job.kind, text }, { profile: job.profile, confirmed });
  const now = jobs.find((j) => j.id === id); if (!now || now.turn !== turn) return;             // left out, or replaced by newer words
  const v = weigh(local, look, text); if (v === 'ok' || (v === 'ask' && confirmed)) { drop(id); job.commit(host); } else { put(id, { v }); if (v === 'no') job.back?.(text); }
}
const useJobs = () => { const [, again] = useState({}); useEffect(() => { heard.add(again); return () => heard.delete(again); }, []); };
const Job = ({ j, known = {} }) => { const close = () => drop(j.id); return j.v === 'kept' ? <KeptNote text={j.text} as={j.as} onAdd={() => { put(j.id, known); run({ ...j, ...known }, false); }} onClose={close} /> : j.v === 'look' ? <LookNote text={j.text} /> : j.v === 'no' ? <StopNote onClose={close} /> : j.v === 'wait' ? <WaitNote text={j.text} onAgain={() => run(j, false)} onClose={close} /> : <AskNote text={j.text} onClose={close} onYes={() => run(j, true)} />; };
// What was typed in a place that isn't open now.
export function LeftOver({ minor = false, profile = null }) { useJobs(); return jobs.filter((j) => !open.get(j.scope)).map((j) => <Job key={j.id} j={j} known={j.scope === 'kept' ? { minor, profile } : {}} />); }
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
    const job = { id: ++n, key: `${TAB}-${n}`, at: Date.now(), as: kind === 'habit' && !one ? 'habit' : PLACES[scope] || 'task', scope, text, kind, minor, profile, commit, back: (t) => giveBack.current?.(t), v: 'look' }; jobs = [...jobs, job]; run(job, false);
  };
  const mine = jobs.filter((j) => j.scope === scope); return [send, mine.length ? <>{mine.map((j) => <Job key={j.id} j={j} />)}</> : null, () => { jobs = jobs.filter((j) => j.scope !== scope); tell(); }];
}
