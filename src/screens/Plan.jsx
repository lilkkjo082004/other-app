import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import TabBar from '../components/TabBar.jsx';
import { workOf, agenda, newTask, newProject, newStep, newNote, put, changed, tick, readWhen, progress, whereWeAre, dayOf } from '../lib/work.js';
import { newGoal, addGoal } from '../lib/goals.js';
import { taskHeld } from '../lib/actiongate.js';
import { PausedNote } from '../components/StopNote.jsx';
import usePlanCheck, { LeftOver } from '../components/usePlanCheck.jsx';

// Tasks, projects and goals in one place. Everything here works without AI;
// companions add to it only when asked (lib/work.js).
const font = "'DM Sans',sans-serif";
const box = { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: '12px 14px', marginBottom: 9 };
const input = { width: '100%', boxSizing: 'border-box', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: '11px 12px', color: C.text, fontSize: 16, fontFamily: font };
const btn = (color = C.textSoft, on = false) => ({ background: on ? `${color}22` : 'transparent', border: `1px solid ${on || color !== C.textSoft ? color : C.border}`, borderRadius: 9, color: color === C.glow1 ? C.link : color, fontSize: 13, fontWeight: 600, padding: '9px 13px', minHeight: 42, cursor: 'pointer', fontFamily: font });
const chip = (on) => ({ background: on ? `${C.glow1}26` : 'transparent', border: `1px solid ${on ? C.glow1 : C.border}`, borderRadius: 50, color: on ? C.text : C.textSoft, fontSize: 13, padding: '8px 13px', minHeight: 40, cursor: 'pointer', fontFamily: font });
const h2 = { fontSize: 15, fontWeight: 700, margin: '20px 0 8px' };
const names = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
// The chats a task came from, and whether the person is known to be under 18.
const Known = createContext({ msgs: null, minor: false, profile: null });
// Everything written in here passes the same check first, whichever box it came from.
// What it saves goes into the list as it is by then (usePlanCheck.jsx).
const useStop = (scope, o = {}) => { const { minor, profile } = useContext(Known); return usePlanCheck({ minor, profile, scope, ...o }); };
const edit = (list, id, fn) => { const x = list.find((y) => y.id === id); return x ? put(list, { ...x, ...fn(x) }) : list; };      // deleted meanwhile: it stays deleted
const day = (d) => { const t = dayOf(); if (d === t) return 'today'; try { return new Date(`${d}T12:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); } catch (e) { return d; } };
const time = (at) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const localIso = (at) => { if (!at) return ''; const d = new Date(at); return `${dayOf(at)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const whoKnows = (w, comps) => (w === 'all' ? (comps.length > 1 ? 'Everyone knows' : `${comps[0]?.name || 'Your companion'} knows`) : w.length ? `🔒 Only ${names(comps.filter((c) => w.includes(c.id)).map((c) => c.name)) || 'you'}` : '🔒 Only you');

function Check({ on, label, onClick }) {
  return <button role="checkbox" aria-checked={!!on} aria-label={label} onClick={onClick} style={{ flexShrink: 0, width: 40, height: 40, margin: '-8px 0 -8px -9px', background: 'none', border: 'none', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><span style={{ width: 22, height: 22, borderRadius: 7, border: `2px solid ${on ? C.glow3 : C.borderLit}`, background: on ? C.glow3 : 'transparent', color: '#0b0a12', fontSize: 14, fontWeight: 700, lineHeight: '18px', textAlign: 'center' }}>{on ? '✓' : ''}</span></button>;
}
function Who({ comps, value, onChange, label = 'Who knows about this' }) {
  const all = value === 'all', ids = all ? [] : value;
  return (<div role="group" aria-label={label} style={{ margin: '10px 0' }}><div style={{ fontSize: 13, color: C.textSoft, marginBottom: 7 }}>{label}</div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
      <button type="button" aria-pressed={all} onClick={() => onChange('all')} style={chip(all)}>{comps.length > 1 ? 'Everyone' : comps[0]?.name || 'Everyone'}</button>
      {comps.length > 1 && comps.map((c) => <button type="button" key={c.id} aria-pressed={ids.includes(c.id)} onClick={() => onChange(ids.includes(c.id) ? ids.filter((x) => x !== c.id) : [...ids, c.id])} style={chip(ids.includes(c.id))}>{c.name}</button>)}
      <button type="button" aria-pressed={!all && !ids.length} onClick={() => onChange([])} style={chip(!all && !ids.length)}>Only me</button>
    </div>
    {!all && ids.length > 0 && ids.length < comps.length && <div style={{ fontSize: 12.5, color: C.textSoft, marginTop: 7, lineHeight: 1.5 }}>It comes up only in private with {names(comps.filter((c) => ids.includes(c.id)).map((c) => c.name))}, never in the group.</div>}
    {!all && !ids.length && <div style={{ fontSize: 12.5, color: C.textSoft, marginTop: 7, lineHeight: 1.5 }}>No companion sees it. An AI still checks its words once before they’re saved, and keeps nothing.</div>}
  </div>);
}

function Task({ t, w, comps, open, onOpen, change, remove, onProject }) {
  const p = t.projectId ? w.projects.find((x) => x.id === t.projectId) : null, save = (o, to = change) => to((x) => ({ ...x, tasks: edit(x.tasks, t.id, () => o) })), late = !t.done && t.due && t.due < dayOf();
  const [text, setText] = useState(t.text), [send, note, stop] = useStop(`task:${t.id}`, { one: true }), rename = () => { const next = text.trim(); if (next === t.text) stop(); else if (next) send(next, (h) => save({ text: next }, h.change)); }, known = useContext(Known), held = !!t.at && !t.done && taskHeld(t, known.msgs, known.minor);
  return (
    <li style={{ ...box, listStyle: 'none', borderColor: open ? C.borderLit : C.border }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Check on={t.done} label={`${t.done ? 'Not done' : 'Done'}: ${t.text}`} onClick={() => change((x) => ({ ...x, tasks: put(x.tasks, tick(x.tasks.find((y) => y.id === t.id))) }))} />
        <button aria-expanded={open} onClick={onOpen} style={{ flex: 1, minWidth: 0, minHeight: 40, background: 'none', border: 'none', padding: 0, textAlign: 'left', color: C.text, cursor: 'pointer', fontFamily: font }}>
          <span style={{ display: 'block', fontSize: 15, lineHeight: 1.4, overflowWrap: 'anywhere', textDecoration: t.done ? 'line-through' : 'none', color: t.done ? C.textSoft : C.text }}>{t.text}</span>
          {(t.due || p || t.at || t.from) && <span style={{ display: 'block', fontSize: 12.5, color: C.textSoft, marginTop: 2 }}>{[t.due && (late ? `from ${day(t.due)}` : day(t.due)), t.at && (held ? 'reminder paused' : `🔔 ${time(t.at)}`), p?.name, t.from && comps.find((c) => c.id === t.from.by) && `added by ${comps.find((c) => c.id === t.from.by).name}`].filter(Boolean).join(' · ')}</span>}
        </button>
      </div>
      {held && <PausedNote>{!open && <button type="button" onClick={onOpen} style={{ ...btn(), marginTop: 8 }}>Change the words</button>}</PausedNote>}
      {open && <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
        <input aria-label="Task" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} onBlur={rename} style={input} />{note}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          <label style={{ flex: '1 1 140px', fontSize: 12.5, color: C.textSoft }}>Day<input type="date" value={t.due || ''} onChange={(e) => save({ due: e.target.value || null, ...(t.at ? { at: e.target.value ? new Date(`${e.target.value}T${localIso(t.at).slice(11)}`).getTime() : null } : {}) })} style={{ ...input, marginTop: 4, colorScheme: 'dark' }} /></label>
          <label style={{ flex: '1 1 190px', fontSize: 12.5, color: C.textSoft }}>Remind me<input type="datetime-local" value={localIso(t.at)} onChange={(e) => { const at = e.target.value ? new Date(e.target.value).getTime() : null; save({ at, ...(at ? { due: dayOf(at) } : {}) }); }} style={{ ...input, marginTop: 4, colorScheme: 'dark' }} /></label>
        </div>
        {w.projects.length > 0 && <label style={{ display: 'block', fontSize: 12.5, color: C.textSoft, marginTop: 10 }}>Project<select value={t.projectId || ''} onChange={(e) => save({ projectId: e.target.value || null })} style={{ ...input, marginTop: 4 }}><option value="">None</option>{w.projects.filter((x) => x.status !== 'done' || x.id === t.projectId).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
        {(!p || t.with !== 'all') && <Who comps={comps} value={t.projectId && !p ? [] : t.with} onChange={(v) => save({ with: v, ...(t.projectId && !p ? { projectId: null } : {}) })} />}
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>{p && onProject && <button onClick={() => onProject(p.id)} style={btn()}>Open project</button>}<button onClick={() => { change((x) => ({ ...x, tasks: x.tasks.filter((y) => y.id !== t.id) })); remove([t.id]); }} style={btn(C.danger)}>Delete</button></div>
      </div>}
    </li>
  );
}

// One line to add something: understands "friday at 3pm", "tomorrow", "in 2 days".
function QuickAdd({ onAdd, scope = 'task', placeholder = 'Call the vet friday at 3pm' }) {
  const [text, setText] = useState(''), read = text.trim() ? readWhen(text) : null, [send, note] = useStop(scope, { back: (x) => setText((t) => t || x) }), add = () => { if (read?.text) { send(text.trim(), (h) => onAdd(read, h.change)); setText(''); } };
  return (<form onSubmit={(e) => { e.preventDefault(); add(); }} style={{ marginBottom: 12 }}>{note}
    <div style={{ display: 'flex', gap: 8 }}><input aria-label="Add a task" value={text} maxLength={220} onChange={(e) => setText(e.target.value)} placeholder={placeholder} style={input} /><button disabled={!read?.text} style={btn(C.glow1, true)}>Add</button></div>
    <div role="status" style={{ minHeight: 19, fontSize: 12.5, color: C.textSoft, marginTop: 5 }}>{read?.due ? `${read.text || 'Task'}: ${day(read.due)}${read.at ? `, reminder at ${time(read.at)}` : ''}` : ''}</div>
  </form>);
}

// `onChange(fn, host)`: fn gets the item as it is now.
function Steps({ item, onChange, label = 'Milestones' }) {
  const [text, setText] = useState(''), [due, setDue] = useState(''), steps = item.steps || [], [send, note] = useStop(`steps:${item.id}`, { back: (x) => setText((t) => t || x) }), set = (fn, h) => onChange((q) => ({ ...q, steps: fn(q.steps || []) }), h), add = () => { if (!text.trim()) return; const s = newStep(text, due); send(text.trim(), (h) => set((l) => [...l, s], h)); setText(''); setDue(''); };
  return (<section aria-label={label}><h2 style={h2}>{label}</h2>{note}
    {steps.map((s) => <div key={s.id} style={{ ...box, display: 'flex', alignItems: 'center', gap: 6 }}><Check on={s.done} label={`${s.done ? 'Not reached' : 'Reached'}: ${s.text}`} onClick={() => set((l) => l.map((x) => (x.id === s.id ? tick(x) : x)))} /><span style={{ flex: 1, minWidth: 0, fontSize: 15, lineHeight: 1.4, overflowWrap: 'anywhere', color: s.done ? C.textSoft : C.text }}>{s.text}{s.with && s.with !== 'all' && <button onClick={() => set((l) => l.map((x) => (x.id === s.id ? { ...x, with: 'all' } : x)))} style={{ display: 'block', background: 'none', border: 'none', padding: 0, minHeight: 32, color: C.textSoft, fontSize: 12.5, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>🔒 Private. Share with the project</button>}{(s.due || s.done) && <span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>{s.done ? `reached ${day(dayOf(s.doneAt))}` : `by ${day(s.due)}`}</span>}</span><button aria-label={`Remove: ${s.text}`} onClick={() => set((l) => l.filter((x) => x.id !== s.id))} style={{ width: 40, height: 40, background: 'none', border: 'none', color: C.textSoft, fontSize: 17, cursor: 'pointer' }}>×</button></div>)}
    <form onSubmit={(e) => { e.preventDefault(); add(); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}><input aria-label="New milestone" value={text} maxLength={160} onChange={(e) => setText(e.target.value)} placeholder="A point you want to reach" style={{ ...input, flex: '2 1 170px', width: 'auto' }} /><input type="date" aria-label="Milestone day (optional)" value={due} onChange={(e) => setDue(e.target.value)} style={{ ...input, flex: '1 1 130px', width: 'auto', colorScheme: 'dark' }} /><button disabled={!text.trim()} style={btn(C.glow1, true)}>Add</button></form>
  </section>);
}
function Bar({ p }) { return p.of ? <div role="img" aria-label={`${p.done} of ${p.of} done`} style={{ height: 6, borderRadius: 4, background: C.surfaceUp, overflow: 'hidden', marginTop: 9 }}><div style={{ width: `${(100 * p.done) / p.of}%`, height: '100%', background: C.glow3 }} /></div> : null; }

function Project({ p, w, comps, change, remove, onBack, onTalk }) {
  const save = (o, to = change) => to((x) => ({ ...x, projects: edit(x.projects, p.id, typeof o === 'function' ? o : () => o) })), [open, setOpen] = useState(null), [note, setNote] = useState(''), [name, setName] = useState(p.name), [about, setAbout] = useState(p.about), [msg, setMsg] = useState(''), [send, stopped] = useStop(`notes:${p.id}`, { back: (x) => setNote((t) => t || x) }), [sendName, nameNote, stopName] = useStop(`name:${p.id}`, { one: true }), [sendAbout, aboutNote, stopAbout] = useStop(`about:${p.id}`, { one: true });
  const addNote = () => { if (!note.trim()) return; const x = newNote(note); send(note.trim(), (h) => save((q) => ({ notes: [x, ...(q.notes || [])] }), h.change)); setNote(''); };
  const rename = () => { const next = name.trim(); if (next === p.name) stopName(); else if (next) sendName(next, (h) => save({ name: next }, h.change)); }, describe = () => { const next = about.trim(); if (!next || next === p.about) { stopAbout(); if (next !== p.about) save({ about: next }); } else sendAbout(next, (h) => save({ about: next }, h.change)); };
  const mine = w.tasks.filter((t) => t.projectId === p.id), at = whereWeAre(p, w.tasks), g = progress(p, w.tasks), by = (id) => comps.find((c) => c.id === id)?.name;
  return (
    <Shell fill>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}><button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer', minWidth: 40, minHeight: 40 }}>←</button><h1 style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600, margin: 0, overflowWrap: 'anywhere' }}>{p.name}</h1></div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 16px 44px' }}>
        {(at.last || at.next || at.task || at.note) && <section aria-label="Where you left off" style={{ ...box, borderColor: C.borderLit }}><h2 style={{ ...h2, margin: '0 0 6px' }}>Where you left off</h2>
          {[['Finished last', at.last], ['Next', at.next], ['Open task', at.task], ['Latest note', at.note]].filter((x) => x[1]).map(([k, v]) => <div key={k} style={{ fontSize: 14, lineHeight: 1.5, overflowWrap: 'anywhere' }}><span style={{ color: C.textSoft }}>{k}:</span> {v}</div>)}<Bar p={g} /></section>}
        <button onClick={() => { if (!onTalk(p)) setMsg(p.with !== 'all' && !p.with.length ? 'Only you know about this project. Share it with someone first.' : 'Whoever knows about it is asleep.'); }} className="bp" style={{ width: '100%', margin: '4px 0 4px' }}>Work on it together</button>
        {msg && <p role="status" style={{ fontSize: 13, color: C.textSoft, margin: '6px 0' }}>{msg}</p>}
        <Steps item={p} onChange={(fn, h) => save((q) => ({ steps: fn(q).steps }), h?.change)} />
        <section aria-label="Tasks"><h2 style={h2}>Tasks</h2><QuickAdd scope={`task:in:${p.id}`} placeholder="Add a task to this project" onAdd={(r, to) => to((x) => ({ ...x, tasks: [newTask(r.text, { ...r, projectId: p.id }), ...x.tasks] }))} />
          <ul style={{ margin: 0, padding: 0 }}>{[...mine].sort((a, b) => a.done - b.done).map((t) => <Task key={t.id} t={t} w={w} comps={comps} open={open === t.id} onOpen={() => setOpen(open === t.id ? null : t.id)} change={change} remove={remove} />)}</ul></section>
        <section aria-label="Notes and decisions"><h2 style={h2}>Notes and decisions</h2>{stopped}
          <form onSubmit={(e) => { e.preventDefault(); addNote(); }} style={{ display: 'flex', gap: 8, marginBottom: 9 }}><input aria-label="New note" value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} placeholder="We decided to…" style={input} /><button disabled={!note.trim()} style={btn(C.glow1, true)}>Save</button></form>
          {(p.notes || []).map((n) => <div key={n.id} style={{ ...box, display: 'flex', gap: 6 }}><span style={{ flex: 1, minWidth: 0, fontSize: 14.5, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{n.text}<span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>{day(dayOf(n.ts))}{by(n.by) ? `, saved by ${by(n.by)}` : ''}{n.with && n.with !== 'all' ? (n.with.length ? ` · 🔒 only ${names(comps.filter((c) => n.with.includes(c.id)).map((c) => c.name)) || 'you'}` : ' · 🔒 only you') : ''}</span>{n.with && n.with !== 'all' && <button onClick={() => save((q) => ({ notes: q.notes.map((x) => (x.id === n.id ? { ...x, with: 'all' } : x)) }))} style={{ ...btn(), marginTop: 7 }}>Share with the project</button>}</span><button aria-label={`Remove note: ${n.text.slice(0, 40)}`} onClick={() => save((q) => ({ notes: q.notes.filter((x) => x.id !== n.id) }))} style={{ width: 40, height: 40, background: 'none', border: 'none', color: C.textSoft, fontSize: 17, cursor: 'pointer' }}>×</button></div>)}</section>
        <section aria-label="About this project"><h2 style={h2}>About this project</h2><div style={box}>
          <input aria-label="Project name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} onBlur={rename} style={input} />{nameNote}
          <textarea aria-label="What it is about" rows={3} value={about} maxLength={400} onChange={(e) => setAbout(e.target.value)} onBlur={describe} placeholder="What it is, and what done looks like" style={{ ...input, marginTop: 8, resize: 'vertical' }} />{aboutNote}
          <Who comps={comps} value={p.with} onChange={(v) => save({ with: v })} label="Shared with" />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}><button onClick={() => save({ status: p.status === 'paused' ? 'active' : 'paused' })} style={btn()}>{p.status === 'paused' ? 'Resume' : 'Pause'}</button><button onClick={() => save({ status: p.status === 'done' ? 'active' : 'done' })} style={btn(C.glow3)}>{p.status === 'done' ? 'Reopen' : 'Finished'}</button><button onClick={() => { if (!window.confirm(`Delete “${p.name}”, its milestones and notes? Its ${mine.length ? `${mine.length} ${mine.length === 1 ? 'task' : 'tasks'} will be deleted too` : 'tasks list is empty'}.`)) return; onBack(); change((x) => ({ ...x, projects: x.projects.filter((y) => y.id !== p.id), tasks: x.tasks.filter((t) => t.projectId !== p.id) })); remove([p.id, ...mine.map((t) => t.id)]); }} style={btn(C.danger)}>Delete</button></div>
        </div></section>
      </div>
    </Shell>
  );
}

function Goal({ g, onChange, onRemove }) {
  const [open, setOpen] = useState(false), p = progress(g);
  return (<li style={{ ...box, listStyle: 'none' }}><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Check on={g.done} label={`${g.done ? 'Not done' : 'Done'}: ${g.text}`} onClick={() => onChange((q) => tick(q))} /><button aria-expanded={open} onClick={() => setOpen(!open)} style={{ flex: 1, minWidth: 0, minHeight: 40, background: 'none', border: 'none', padding: 0, textAlign: 'left', color: g.done ? C.textSoft : C.text, cursor: 'pointer', fontSize: 15, lineHeight: 1.4, fontFamily: font, overflowWrap: 'anywhere' }}>{g.text}{p.of > 0 && <span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>{p.done} of {p.of} milestones</span>}</button></div><Bar p={p} />{open && <><Steps item={g} onChange={onChange} /><button onClick={onRemove} style={{ ...btn(C.danger), marginTop: 12 }}>Delete goal</button></>}</li>);
}

export default function Plan({ msgs = null, minor = false, profile = null, ...rest }) {
  const known = useMemo(() => ({ msgs, minor, profile }), [msgs, minor, profile]); return <Known.Provider value={known}><PlanView {...rest} /></Known.Provider>;
}
function PlanView({ work, goals = [], comps: all, events = [], habits = [], onHabit, change, setGoals, remove, start, onTab, onTalk }) {
  const known = useContext(Known), w = workOf(work), comps = all.filter((c) => c.status !== 'deleted'), [view, setView] = useState(start?.view || 'today'), [project, setProject] = useState(start?.project || null), [open, setOpen] = useState(null), [name, setName] = useState(''), [who, setWho] = useState('all'), [goal, setGoal] = useState(''), [showDone, setShowDone] = useState(false), [sendProject, projectNote] = useStop('project', { back: (x) => setName((t) => t || x) }), [sendGoal, goalNote] = useStop('goal', { back: (x) => setGoal((t) => t || x) }), here = useRef(null); here.current = { view, project, open }; useEffect(() => () => { here.current = null; }, []);
  // It opens by itself only if they are still waiting for it.
  const addProject = () => { if (!name.trim()) return; const q = newProject(name, { with: who }); sendProject(name.trim(), (h) => { h.change((x) => ({ ...x, projects: [q, ...x.projects] })); if (here.current?.view === 'projects' && !here.current.project) setProject(q.id); }); setName(''); }, addOne = () => { if (!goal.trim()) return; const g = newGoal(goal); sendGoal(goal.trim(), (h) => h.setGoals((l) => addGoal(l, g))); setGoal(''); };
  const p = w.projects.find((x) => x.id === project), a = agenda(w, goals), tick2 = (t) => (t.kind === 'project' ? change((x) => { const q = x.projects.find((y) => y.id === t.parent); return { ...x, projects: put(x.projects, { ...q, steps: q.steps.map((s) => (s.id === t.id ? tick(s) : s)) }) }; }) : setGoals((l) => l.map((q) => (q.id === t.parent ? changed(q, { ...q, steps: q.steps.map((s) => (s.id === t.id ? tick(s) : s)) }) : q))));
  if (p) return <Project key={p.id} p={p} w={w} comps={comps} change={change} remove={remove} onBack={() => setProject(null)} onTalk={onTalk} />;
  const row = (t) => (t.step ? <li key={t.id} style={{ ...box, listStyle: 'none', display: 'flex', alignItems: 'center', gap: 6 }}><Check on={false} label={`Reached: ${t.text}`} onClick={() => tick2(t)} /><span style={{ flex: 1, fontSize: 15, lineHeight: 1.4 }}>{t.text}<span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>Milestone of {t.of} · {day(t.due)}</span></span></li> : <Task key={t.id} t={t} w={w} comps={comps} open={open === t.id} onOpen={() => setOpen(open === t.id ? null : t.id)} change={change} remove={remove} onProject={setProject} />);
  const list = (title, l) => l.length > 0 && <section aria-label={title}><h2 style={h2}>{title}</h2><ul style={{ margin: 0, padding: 0 }}>{l.map(row)}</ul></section>;
  const saveGoal = (id) => (fn, h) => (h?.setGoals || setGoals)((l) => l.map((x) => (x.id === id ? changed(x, fn(x)) : x)));
  return (
    <Shell fill>
      <div style={{ padding: '16px 16px 0' }}><h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 700, margin: '0 0 10px' }}>Plan</h1>
        <div role="tablist" aria-label="Plan" style={{ display: 'flex', gap: 7, paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>{[['today', 'Tasks'], ['projects', 'Projects'], ['goals', 'Goals']].map(([k, t]) => <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} style={{ ...chip(view === k), flex: 1 }}>{t}</button>)}</div></div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 16px 40px' }}>
        <LeftOver minor={known.minor} profile={known.profile} />{view === 'projects' && projectNote}{view === 'goals' && goalNote}
        {view === 'today' && <>
          <QuickAdd onAdd={(r, to) => to((x) => ({ ...x, tasks: [newTask(r.text, r), ...x.tasks] }))} />
          {list('From earlier', a.earlier)}
          <section aria-label="Today"><h2 style={h2}>Today</h2>
            {events.map((e, i) => <div key={i} style={{ ...box, fontSize: 15 }}>{e.title}<span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>Calendar · {e.allDay ? 'all day' : time(e.when)}</span></div>)}
            <ul style={{ margin: 0, padding: 0 }}>{a.today.map(row)}</ul>
            {habits.map((h) => <div key={h.id} style={{ ...box, display: 'flex', alignItems: 'center', gap: 6 }}><Check on={h.did} label={`${h.did ? 'Not done' : 'Done'}: ${h.text}`} onClick={() => onHabit(h.id)} /><span style={{ flex: 1, fontSize: 15, color: h.did ? C.textSoft : C.text }}>{h.text}<span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>Habit</span></span></div>)}
            {!a.today.length && !events.length && !habits.length && <p style={{ fontSize: 14, color: C.textSoft, lineHeight: 1.6, margin: '2px 0 0' }}>Nothing for today. Add something above, or ask a companion to.</p>}</section>
          {list('Next 7 days', a.soon)}{list('Later, or no day set', a.later)}
          {a.done.length > 0 && <><button aria-expanded={showDone} onClick={() => setShowDone(!showDone)} style={{ ...btn(), marginTop: 18 }}>{showDone ? 'Hide' : 'Show'} finished ({a.done.length})</button>{showDone && <ul style={{ margin: '10px 0 0', padding: 0 }}>{a.done.slice(0, 50).map(row)}</ul>}</>}
        </>}
        {view === 'projects' && <>
          <form onSubmit={(e) => { e.preventDefault(); addProject(); }} style={box}><input aria-label="New project" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Something you’re making or working out" style={input} />{name.trim() && <Who comps={comps} value={who} onChange={setWho} label="Share it with" />}<button disabled={!name.trim()} style={{ ...btn(C.glow1, true), marginTop: 8 }}>Start project</button></form>
          {!w.projects.length && <p style={{ fontSize: 14, color: C.textSoft, lineHeight: 1.6 }}>A project keeps its milestones, tasks and decisions together, so you and your companions can pick it up again weeks later.</p>}
          {[...w.projects].sort((x, y) => (x.status === 'done') - (y.status === 'done') || y.updatedAt - x.updatedAt).map((q) => { const g = progress(q, w.tasks), n = whereWeAre(q, w.tasks); return <button key={q.id} onClick={() => setProject(q.id)} style={{ ...box, width: '100%', textAlign: 'left', color: q.status === 'done' ? C.textSoft : C.text, cursor: 'pointer', fontFamily: font }}><span style={{ display: 'block', fontSize: 16, fontWeight: 600, overflowWrap: 'anywhere' }}>{q.name}</span><span style={{ display: 'block', fontSize: 12.5, color: C.textSoft, marginTop: 3, lineHeight: 1.5 }}>{[q.status === 'done' ? 'Finished' : q.status === 'paused' ? 'Paused' : null, g.of ? `${g.done} of ${g.of} done` : null, whoKnows(q.with, comps)].filter(Boolean).join(' · ')}{q.status === 'active' && (n.next || n.task) ? <><br />Next: {n.next || n.task}</> : ''}</span><Bar p={g} /></button>; })}
        </>}
        {view === 'goals' && <>
          <form onSubmit={(e) => { e.preventDefault(); addOne(); }} style={{ display: 'flex', gap: 8, marginBottom: 14 }}><input aria-label="New goal" value={goal} maxLength={160} onChange={(e) => setGoal(e.target.value)} placeholder="Something you’re working toward" style={input} /><button disabled={!goal.trim()} style={btn(C.glow1, true)}>Add</button></form>
          <p style={{ fontSize: 12.5, color: C.textSoft, margin: '-6px 0 12px' }}>Your companions know the goals you set while they were here.</p>
          {!goals.length && <p style={{ fontSize: 14, color: C.textSoft, lineHeight: 1.6 }}>A goal is where you want to get to. Break it into milestones when that helps.</p>}
          <ul style={{ margin: 0, padding: 0 }}>{[...goals].sort((x, y) => x.done - y.done).map((g) => <Goal key={g.id} g={g} onChange={saveGoal(g.id)} onRemove={() => { setGoals((l) => l.filter((x) => x.id !== g.id)); remove([g.id]); }} />)}</ul>
        </>}
      </div>
      <TabBar at="plan" onGo={onTab} />
    </Shell>
  );
}
