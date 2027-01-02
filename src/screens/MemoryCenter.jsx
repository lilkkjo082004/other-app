import React, { useMemo, useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { Toggle } from '../settings/ui.jsx';
import { GROUP, dmId, dmCompanion, isDm } from '../lib/conversations.js';
import { rulesOf, learningOn, setLearning, memoryOn, reviewOn, setReview } from '../lib/memoryrules.js';
import { mayBeOld } from '../lib/memorychange.js';
import { downloadMemories } from '../lib/dataexport.js';
import { neverKeep } from '../lib/subjects.js';
import { listMemories, filterMemories, categoryOf, CATEGORIES, confirmMemory, correctMemory, forgetMemory, setAudience, addMemory, matchingTopic, blockTopic, unblockTopic, answerPending, answerConflict, clearHistory, mentions } from '../lib/memorycenter.js';

// Everything companions remember, and what they may do with it. The rules are in
// lib/memorycenter.js; this is only the screen.
const font = "'DM Sans',sans-serif";
const box = { background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: '12px 14px', marginBottom: 9 };
const input = { width: '100%', boxSizing: 'border-box', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px 12px', color: C.text, fontSize: 16, fontFamily: font };
const btn = (color = C.textSoft, on = false) => ({ background: on ? `${color}22` : 'transparent', border: `1px solid ${on || color !== C.textSoft ? color : C.border}`, borderRadius: 9, color: color === C.glow1 ? C.link : color, fontSize: 13, fontWeight: 600, padding: '9px 13px', minHeight: 40, cursor: 'pointer', fontFamily: font });
const chip = (on) => ({ flexShrink: 0, background: on ? `${C.glow1}26` : 'transparent', border: `1px solid ${on ? C.glow1 : C.border}`, borderRadius: 50, color: on ? C.text : C.textSoft, fontSize: 13, padding: '8px 13px', minHeight: 38, cursor: 'pointer', fontFamily: font, whiteSpace: 'nowrap' });
const KINDS = [['fact', 'About you'], ['relationship', 'A person'], ['preference', 'Something you like or don’t'], ['goal', 'A goal'], ['event', 'An event']];
const day = (t) => { try { return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } };
const isoDay = (t) => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fromIso = (s) => (s ? new Date(`${s}T12:00:00`).getTime() : null);
const names = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

function Chips({ label, options, value, onPick }) {
  return <div role="group" aria-label={label} style={{ display: 'flex', gap: 7, overflowX: 'auto', padding: '2px 0 8px' }}>{options.map(([k, t]) => <button key={k} aria-pressed={value === k} onClick={() => onPick(k)} style={chip(value === k)}>{t}</button>)}</div>;
}

// Everyone (and fine to bring up in the group), or only in private with some.
function Audience({ comps, value, onChange }) {
  if (comps.length < 2) return null;
  const all = value === 'everyone', ids = all ? [] : value;
  return (
    <div role="group" aria-label="Who can know this" style={{ margin: '10px 0' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        <button type="button" aria-pressed={all} onClick={() => onChange('everyone')} style={chip(all)}>Everyone</button>
        {comps.map((c) => { const on = ids.includes(c.id); return <button type="button" key={c.id} aria-pressed={on} onClick={() => onChange(on ? (ids.length > 1 ? ids.filter((x) => x !== c.id) : ids) : [...ids, c.id])} style={chip(on)}>{on ? '🔒 ' : ''}{c.name}</button>; })}
      </div>
      <div style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, marginTop: 7 }}>{all ? 'It can come up in the group chat too.' : `Only in private chats with ${names(comps.filter((c) => ids.includes(c.id)).map((c) => c.name))}. Nobody else will know.`}</div>
    </div>
  );
}

function Editor({ start, comps, onSave, onCancel, withAudience, askWhy }) {
  const [why, setWhy] = useState('corrected');
  const [text, setText] = useState(start.text), [kind, setKind] = useState(start.kind), [at, setAt] = useState(isoDay(start.at)), [who, setWho] = useState('everyone');
  const kinds = KINDS.some(([k]) => k === kind) ? KINDS : [...KINDS, [kind, 'How you come across']];
  const secret = neverKeep(text);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim() && !secret) onSave({ text, kind, at: fromIso(at), why }, who); }}>
      <textarea aria-label="Memory" rows={2} maxLength={200} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Has a dog named Biscuit" style={{ ...input, resize: 'vertical' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        <select aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value)} style={{ ...input, width: 'auto', flex: '1 1 160px' }}>{kinds.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        {kind === 'event' && <input type="date" aria-label="Date" value={at} onChange={(e) => setAt(e.target.value)} style={{ ...input, width: 'auto', flex: '1 1 150px', colorScheme: 'dark' }} />}
      </div>
      {secret && <p role="alert" style={{ fontSize: 13, color: C.danger, margin: '8px 0 0' }}>This looks like a card, account or ID number, or a password. Companions never keep those.</p>}
      {askWhy && text.trim().toLowerCase() !== start.text.toLowerCase() && <div role="group" aria-label="Why" style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 10 }}><button type="button" aria-pressed={why === 'corrected'} onClick={() => setWhy('corrected')} style={chip(why === 'corrected')}>It was wrong</button><button type="button" aria-pressed={why === 'changed'} onClick={() => setWhy('changed')} style={chip(why === 'changed')}>It changed since</button></div>}
      {withAudience && <Audience comps={comps} value={who} onChange={setWho} />}
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button disabled={!text.trim() || secret} style={btn(C.glow1, true)}>Save</button><button type="button" onClick={onCancel} style={btn()}>Cancel</button></div>
    </form>
  );
}

function Card({ g, comps, open, onOpen, act, msgs, onDeleteMessage }) {
  const [mode, setMode] = useState(null), [topic, setTopic] = useState('');
  const nameOf = (id) => comps.find((c) => c.id === id)?.name;
  const holders = g.holders.map(nameOf).filter(Boolean);
  const where = g.sources.map((s) => (s === GROUP ? 'the group chat' : isDm(s) && nameOf(dmCompanion(s)) ? `your private chat with ${nameOf(dmCompanion(s))}` : null)).filter(Boolean);
  const done = (fn, said) => { setMode(null); act(fn, said); };
  const from = g.from && msgs.find((m) => m.id === g.from.id), old = mayBeOld({ ...g, ts: g.ts });
  const soon = categoryOf(g) === 'coming', still = mode === 'forget' ? mentions(g.text, msgs) : [];
  return (
    <li style={{ ...box, listStyle: 'none', borderColor: open ? C.borderLit : C.border }}>
      <button aria-expanded={open} onClick={() => { setMode(null); onOpen(); }} style={{ width: '100%', background: 'none', border: 'none', padding: 0, textAlign: 'left', color: C.text, cursor: 'pointer', fontFamily: font }}>
        <span style={{ display: 'block', fontSize: 15, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{g.text}</span>
        <span style={{ display: 'block', fontSize: 12.5, color: C.textSoft, marginTop: 4, lineHeight: 1.45 }}>
          {g.scope === 'group' ? (comps.length > 1 && holders.length === comps.length ? 'Everyone knows' : `${names(holders)} ${holders.length === 1 ? 'knows' : 'know'}`) : `🔒 Only ${names(holders)}`}
          {g.at && ` · ${soon ? '' : 'was '}${day(g.at)}`}{g.count > 1 && ` · ${g.count} times`}{g.done ? ' · done' : ''}{old && !g.verified ? ' · may be out of date' : ''}{g.verified ? ' · confirmed by you' : g.confidence === 'guess' ? ' · a guess' : ''}
        </span>
      </button>
      {open && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
          {mode !== 'edit' && <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, margin: '0 0 10px' }}>
            {g.kind === 'activity' ? 'Counted by the app when it happened' : g.heardFrom ? `Heard from ${g.heardFrom}` : g.verified ? 'You wrote or confirmed this' : g.confidence === 'guess' ? 'Picked up from how you talk' : 'You mentioned this'}{where.length ? `, in ${names(where)}` : ''}{g.createdAt ? `. Since ${day(g.createdAt)}` : ''}{g.editedAt ? `, changed ${day(g.editedAt)}` : ''}.
          </p>}
          {mode !== 'edit' && g.from && <p style={{ fontSize: 13, lineHeight: 1.5, margin: '0 0 10px', paddingLeft: 10, borderLeft: `2px solid ${C.border}`, color: C.textSoft, overflowWrap: 'anywhere' }}>{from ? <>From your message on {day(from.ts)}: “{String(from.content).slice(0, 160)}”</> : `From a message on ${day(g.from.ts)} that isn’t on this device any more.`}</p>}
          {mode !== 'edit' && g.history.length > 0 && <details style={{ margin: '0 0 12px', fontSize: 13 }}><summary style={{ cursor: 'pointer', color: C.textSoft, padding: '6px 0' }}>{g.history.length === 1 ? '1 earlier version' : `${g.history.length} earlier versions`}</summary>
            {g.history.map((h, i) => <div key={i} style={{ padding: '6px 0', borderTop: `1px solid ${C.border}`, lineHeight: 1.45 }}>{h.text}<span style={{ display: 'block', fontSize: 12, color: C.textSoft }}>{h.why === 'changed' ? 'Changed' : 'Corrected'} {day(h.until)}{h.why === 'changed' ? '. Companions may mention it as the past.' : '. Companions never see this.'}</span></div>)}
            <button onClick={() => act((s) => clearHistory(s, g), 'Earlier versions removed.')} style={{ ...btn(), marginTop: 6 }}>Remove earlier versions</button></details>}
          {!mode && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {!g.verified && g.kind !== 'activity' && <button onClick={() => done((s) => confirmMemory(s, g), 'Confirmed.')} style={btn(C.glow3)}>That’s right</button>}
            {g.kind !== 'activity' && <button onClick={() => setMode('edit')} style={btn()}>Correct it</button>}
            {g.kind !== 'activity' && comps.length > 1 && <button onClick={() => setMode('who')} style={btn()}>Who knows</button>}
            <button onClick={() => setMode('forget')} style={btn(C.danger)}>Forget</button>
          </div>}
          {mode === 'edit' && <Editor askWhy start={g} comps={comps} onCancel={() => setMode(null)} onSave={(v) => done((s) => correctMemory(s, g, v), 'Corrected. The old version won’t be learned again.')} />}
          {mode === 'who' && <Audience comps={comps} value={g.scope === 'group' ? 'everyone' : g.holders} onChange={(who) => act((s) => setAudience(s, g, who, comps.map((c) => c.id)), who === 'everyone' ? 'Everyone knows now.' : `Only ${names(comps.filter((c) => who.includes(c.id)).map((c) => c.name))} from now on.`)} />}
          {mode === 'forget' && <div>
            <p style={{ fontSize: 13.5, lineHeight: 1.5, margin: '0 0 8px' }}>Companions stop using this and won’t learn it again from old chats. What they wrote about it goes too. If you bring it up again, they’ll see that message.</p>
            {still.length > 0 && <details style={{ margin: '0 0 12px', fontSize: 13 }}><summary style={{ cursor: 'pointer', color: C.textSoft, padding: '6px 0' }}>{still.length === 1 ? '1 message mentions it' : `${still.length} messages mention it`}. Forgetting doesn’t delete messages.</summary>
              {still.slice(-20).reverse().map((m) => <div key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0', borderTop: `1px solid ${C.border}` }}><span style={{ flex: 1, overflowWrap: 'anywhere', lineHeight: 1.45 }}><span style={{ color: C.textSoft }}>{m.role === 'user' ? 'You' : m.companion?.name}, {day(m.ts)}:</span> {String(m.content).slice(0, 140)}</span><button onClick={() => onDeleteMessage(m)} style={btn(C.danger)}>Delete</button></div>)}</details>}
            <label style={{ display: 'block', fontSize: 12.5, color: C.textSoft, marginBottom: 5 }} htmlFor="never">Never remember anything about (optional)</label>
            <input id="never" value={topic} maxLength={60} onChange={(e) => setTopic(e.target.value)} placeholder="a name, or a subject" style={input} />
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button onClick={() => done((s) => forgetMemory(s, g, { topic }), 'Forgotten.')} style={btn(C.danger, true)}>Forget it</button><button onClick={() => setMode(null)} style={btn()}>Keep it</button></div>
          </div>}
        </div>
      )}
    </li>
  );
}

// Sensitive things wait here instead of being remembered straight away.
function ToCheck({ pending: all, comps, act }) {
  const pending = all.filter((p) => !p.vs), two = all.filter((p) => p.vs);
  if (!all.length) return null;
  return (<>
    {two.length > 0 && <section aria-label="Which is right?" style={{ ...box, borderColor: C.glow2, marginBottom: 16 }}>
      <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 4px' }}>Which is right?</h2>
      <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, margin: '0 0 6px' }}>Something new doesn’t fit what they remember. Nothing changes until you say.</p>
      {two.map((p) => <div key={p.id} style={{ borderTop: `1px solid ${C.border}`, padding: '10px 0' }}>
        <div style={{ fontSize: 14, lineHeight: 1.5, overflowWrap: 'anywhere' }}><span style={{ color: C.textSoft }}>Remembered{p.vs.sure ? ', confirmed by you' : ''}:</span> {p.vs.text}</div>
        <div style={{ fontSize: 14, lineHeight: 1.5, margin: '2px 0 9px', overflowWrap: 'anywhere' }}><span style={{ color: C.textSoft }}>New:</span> {p.text}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{[['changed', 'It changed'], ['wrong', 'The old one was wrong'], ['old', 'Keep the old one'], ['both', 'Both are true']].map(([k, t]) => <button key={k} onClick={() => act((s) => answerConflict(s, p.id, k), 'Thanks. That’s settled.')} style={btn(k === 'changed' ? C.glow3 : undefined)}>{t}</button>)}</div>
      </div>)}
    </section>}
    {pending.length > 0 &&
    <section aria-label="Waiting for your answer" style={{ ...box, borderColor: C.glow2, marginBottom: 16 }}>
      <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 4px' }}>Should companions remember this?</h2>
      <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, margin: '0 0 6px' }}>Nobody keeps these unless you say so. Until then they stay on this device.</p>
      {pending.map((p) => { const who = names(p.for.map((id) => comps.find((c) => c.id === id)?.name).filter(Boolean)); return (
        <div key={p.id} style={{ borderTop: `1px solid ${C.border}`, padding: '10px 0' }}>
          <div style={{ fontSize: 15, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{p.text}</div>
          <div style={{ fontSize: 12.5, color: C.textSoft, margin: '3px 0 9px' }}>{p.about === 'forgotten' ? 'You wrote this on another device after asking them to forget it. ' : ''}{p.scope === 'group' ? `${who} would know` : `Only ${who} would know, in private`}</div>
          <div style={{ display: 'flex', gap: 8 }}><button onClick={() => act((s) => answerPending(s, p.id, true), 'Remembered.')} style={btn(C.glow3)}>Remember</button><button onClick={() => act((s) => answerPending(s, p.id, false), 'Not remembered, and won’t be asked again.')} style={btn()}>Don’t remember</button></div>
        </div>); })}
    </section>}
  </>);
}

function Limits({ rules, comps, groups, act, onChange }) {
  const [topic, setTopic] = useState('');
  const chats = [...(comps.length > 1 ? [[GROUP, 'The group chat']] : []), ...comps.map((c) => [dmId(c.id), `Private chat with ${c.name}`])];
  function add() {
    const t = topic.trim(); if (!t) return;
    const also = matchingTopic(groups, t);
    const drop = also.length > 0 && window.confirm(`Companions already remember ${also.length === 1 ? 'something' : `${also.length} things`} about this:\n\n${also.slice(0, 5).map((g) => `• ${g.text}`).join('\n')}\n\nForget ${also.length === 1 ? 'it' : 'them'} too?`);
    // Declining keeps those, as something the person confirmed.
    const now = Date.now();
    act((s) => blockTopic(drop ? s : also.reduce((x, g) => confirmMemory(x, g, now + 1), s), t, drop ? also : [], now), 'Companions won’t remember anything about that.'); setTopic('');
  }
  return (
    <section aria-label="What not to remember" style={{ marginTop: 26 }}>
      <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>What not to remember</h2>
      <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, margin: '0 0 10px' }}>Name a person or subject, and companions won’t keep anything about it. They can still talk about it when you bring it up. The name is only used on your devices and your synced copy, and isn’t given to the AI as a rule. A broad subject such as “my health” covers common words for it, not every possible one.</p>
      <form onSubmit={(e) => { e.preventDefault(); add(); }} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input aria-label="Never remember" value={topic} maxLength={60} onChange={(e) => setTopic(e.target.value)} placeholder="a name, or a subject" style={input} /><button disabled={!topic.trim()} style={btn(C.glow1, true)}>Add</button>
      </form>
      {rules.topics.length > 0 && <ul style={{ margin: '0 0 12px', padding: 0, display: 'flex', flexWrap: 'wrap', gap: 7 }}>{rules.topics.map((t) => <li key={t.id} style={{ listStyle: 'none' }}><button aria-label={`Allow again: ${t.text}`} onClick={() => act((s) => unblockTopic(s, t.id), 'Companions may remember that again.')} style={chip(true)}>{t.text} ×</button></li>)}</ul>}
      <div style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 18 }}><span style={{ fontSize: 14, lineHeight: 1.45 }}>Ask me first about sensitive things<span style={{ display: 'block', fontSize: 12.5, color: C.textSoft }}>Health, money, faith and similar. It goes by common words, so it can miss some.</span></span><Toggle label="Ask me first about sensitive things" on={reviewOn(rules)} onClick={() => onChange((s) => ({ ...s, memoryRules: setReview(s.memoryRules, !reviewOn(rules)) }))} /></div>
      <h3 style={{ fontSize: 14, fontWeight: 600, margin: '18px 0 8px' }}>Learn new things from</h3>
      {!memoryOn(rules) ? <p style={{ fontSize: 13.5, color: C.textSoft, margin: 0 }}>Memory is off, so nothing is learned from any chat.</p> : chats.map(([id, label]) => <div key={id} style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}><span style={{ fontSize: 14 }}>{label}</span><Toggle label={`Learn from: ${label}`} on={learningOn(rules, id)} onClick={() => onChange((s) => ({ ...s, memoryRules: setLearning(s.memoryRules, id, !learningOn(rules, id)) }))} /></div>)}
      <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.55, margin: '10px 0 0' }}>Turning one off stops new memories from that chat. For a single message, use “don’t remember” under it. Your profile, goals, habits and companions’ own journals aren’t memories, and have their own screens.</p>
    </section>
  );
}

// `hereOnly`: no account, so what companions remember is on this device and nowhere else.
export default function MemoryCenter({ hereOnly = false, canSignIn = false, memories, memoryRules, comps: all, msgs = [], onDeleteMessage, summaries = [], onRemoveSummary, start = 'all', onChange, onBack }) {
  const comps = all.filter((c) => c.status !== 'deleted'), rules = rulesOf(memoryRules);
  const [who, setWho] = useState(start), [what, setWhat] = useState('all'), [query, setQuery] = useState(''), [open, setOpen] = useState(null), [adding, setAdding] = useState(false), [note, setNote] = useState('');
  const groups = useMemo(() => listMemories(memories, all), [memories, all]);
  const shown = filterMemories(groups, { who, what, query });
  const on = memoryOn(rules);
  const act = (fn, said) => { onChange(fn); setNote(said); };
  return (
    <Shell fill>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}>
        <button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer', minWidth: 40, minHeight: 40 }}>←</button>
        <h1 style={{ flex: 1, fontSize: 16, fontWeight: 600, margin: 0 }}>Memories</h1>
        <button onClick={() => { setAdding(!adding); setNote(''); }} aria-expanded={adding} style={btn(C.glow1, true)}>Add</button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 16px 44px' }}>
        <div style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14, borderColor: on ? C.border : C.glow2 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Memory<span style={{ display: 'block', fontSize: 12.5, fontWeight: 400, color: C.textSoft, lineHeight: 1.5, marginTop: 2 }}>{on ? 'Companions learn from your chats and use what they know.' : 'Off. Companions learn nothing and don’t use anything below. They still see recent messages in the chat you’re in. Nothing was deleted.'}</span></span>
          <Toggle label="Use memory" on={on} onClick={() => { onChange((s) => ({ ...s, memoryRules: setLearning(s.memoryRules, '*', !on) })); setNote(on ? 'Memory is off.' : 'Memory is on. Nothing said while it was off will be learned.'); }} />
        </div>
        {hereOnly && <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.55, margin: '0 2px 14px' }}><b style={{ color: C.text }}>Kept on this device only.</b> You aren’t signed in, so what companions learn from now on is noted here and not uploaded to an account. Clearing this browser’s data erases it. When a memory fits what you’re talking about, it goes along with your message so a companion can answer.{canSignIn ? ' If you make an account, these memories become part of its synced copy.' : ''}</p>}
        <ToCheck pending={rules.pending} comps={comps} act={act} />
        {adding && <div style={box}><Editor withAudience start={{ text: '', kind: 'fact', at: null }} comps={comps} onCancel={() => setAdding(false)} onSave={(v, w) => { act((s) => addMemory(s, v, w, comps.map((c) => c.id)), 'Added.'); setAdding(false); }} /></div>}
        <input type="search" aria-label="Search memories" placeholder="Search what they remember" value={query} onChange={(e) => setQuery(e.target.value)} style={{ ...input, marginBottom: 10 }} />
        {comps.length > 1 && <Chips label="Who knows" value={who} onPick={setWho} options={[['all', 'Everyone’s'], ['group', 'Shared'], ...comps.map((c) => [c.id, c.name])]} />}
        <Chips label="Kind" value={what} onPick={setWhat} options={CATEGORIES} />
        <div role="status" style={{ fontSize: 13, color: note ? C.glow3 : C.textSoft, margin: '2px 0 10px', minHeight: 18 }}>{note || `${shown.length} ${shown.length === 1 ? 'memory' : 'memories'}`}</div>
        {shown.length > 0 ? <ul style={{ margin: 0, padding: 0 }}>{shown.map((g) => <Card key={g.key} g={g} comps={comps} open={open === g.key} onOpen={() => { setOpen(open === g.key ? null : g.key); setNote(''); }} act={act} msgs={msgs} onDeleteMessage={onDeleteMessage} />)}</ul>
          : <p style={{ fontSize: 14, color: C.textSoft, lineHeight: 1.6, padding: '14px 2px' }}>{groups.length ? 'Nothing matches. Try another word or filter.' : 'Nothing yet. Companions pick things up as you talk, or you can add something yourself.'}</p>}
        {(summaries || []).some((s) => s.points.length) && <section aria-label="Notes of long chats" style={{ marginTop: 26 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>Notes of long chats</h2>
          <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, margin: '0 0 10px' }}>Short notes of older parts, used only in that chat. Those from the group can also come up in private with someone who was there. They go when you delete a message they came from, or forget what was in it.</p>
          {summaries.filter((s) => s.points.length).slice().reverse().map((s) => <details key={s.id} style={{ ...box, padding: '4px 14px' }}><summary style={{ cursor: 'pointer', fontSize: 14, padding: '9px 0' }}>{s.conv === GROUP ? 'Group chat' : `With ${comps.find((c) => dmId(c.id) === s.conv)?.name || 'a companion'}`}, {day(s.from)}</summary><ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: 14, lineHeight: 1.55 }}>{s.points.map((p, i) => <li key={i}>{p}</li>)}</ul><button onClick={() => onRemoveSummary(s.id)} style={{ ...btn(C.danger), marginBottom: 10 }}>Remove these notes</button></details>)}
        </section>}
        <section aria-label="Your copy" style={{ marginTop: 26 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>Your copy</h2>
          <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, margin: '0 0 10px' }}>Only what companions remember, with where it came from and earlier versions. No chats.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}><button onClick={() => downloadMemories({ memories, memoryRules, companions: all, messages: msgs })} style={btn()}>Download to read</button><button onClick={() => downloadMemories({ memories, memoryRules, companions: all, messages: msgs }, 'json')} style={btn()}>Download as data</button></div>
          <details style={{ marginTop: 14, fontSize: 13, color: C.textSoft, lineHeight: 1.6 }}><summary style={{ cursor: 'pointer', padding: '6px 0', fontSize: 14, color: C.text }}>What is kept where</summary>
            <p style={{ margin: '4px 0 8px' }}><b style={{ color: C.text }}>While you talk:</b> your message and recent ones are sent to the AI so it can answer. That includes sensitive things you type.</p>
            <p style={{ margin: '0 0 8px' }}><b style={{ color: C.text }}>Chat history:</b> messages stay on your devices, and in your synced copy if you signed in, until you delete them.</p>
            <p style={{ margin: 0 }}><b style={{ color: C.text }}>Memories:</b> the short notes on this page. Sensitive ones are kept only after you say yes, unless you turned that off.{hereOnly ? ' While you’re signed out, new ones stay on this device.' : ' They’re part of your synced copy. Those waiting for your yes stay on this device.'}</p></details>
        </section>
        <Limits rules={rules} comps={comps} groups={groups} act={act} onChange={onChange} />
      </div>
    </Shell>
  );
}
