import React, { useMemo, useState } from 'react';
import { C } from '../theme.js';
import { card } from './ui.jsx';
import { standing } from '../lib/youth.js';
import { adultsOnly } from '../config.js';
import { GROUP } from '../lib/conversations.js';

// Why the rules for under 18 apply because of something said in a chat, and how to put a
// mistake right without deleting anything (youth.js). It asks for no document and sends
// nothing anywhere. What can't be a mistake has no button, and nothing here touches the birthday.
const WHY = [['number', 'It’s a number, not my age'], ['someone', 'It’s about someone else'], ['joke', 'I was joking'], ['quote', 'It’s a quote, a song or a story'], ['past', 'It was long ago']];
const small = { fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, margin: '0 0 8px' };
const link = { background: 'none', border: `1px solid ${C.border}`, borderRadius: 10, minHeight: 44, padding: '8px 12px', color: C.text, fontSize: 13, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", textAlign: 'left' };
const short = (t) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > 90 ? `${x.slice(0, 88)}…` : x; };
export default function AgeNote({ profile, msgs, comps, onNotAge }) {
  const s = useMemo(() => standing(profile, msgs), [profile, msgs]), [asking, setAsking] = useState(null), [done, setDone] = useState(false);
  const status = <p role="status" style={{ ...small, minHeight: done ? undefined : 0, margin: done ? small.margin : 0 }}>{done ? (s.open.length ? 'Thanks. That message no longer counts.' : 'Thanks. That message no longer counts, and your usual rules apply again.') : ''}</p>;
  if (!s.open.length || s.state === 'confirmed') return status;
  const about = (m) => (m.kind === 'age' ? 'Something you wrote earlier, which isn’t here any more' : `“${short(m.content)}”, ${where(m)}`), where = (m) => (m.conversationId === GROUP ? 'in the group' : `with ${comps.find((c) => m.conversationId === `dm:${c.id}`)?.name || 'a companion'}`), fixable = s.open.filter((x) => x.can), firm = s.open.filter((x) => !x.can);
  return (
    <section aria-label="Your age" style={{ ...card }}>
      <h2 style={{ fontSize: 13, fontWeight: 600, margin: '0 0 6px' }}>The rules for under 18 apply</h2>
      <p style={small}>{s.state === 'suspected' ? 'Something you wrote sounds as if you’re under 18.' : s.state === 'conflicting' ? 'In your chats you said that you’re under 18, and also that you’re an adult. The stricter one counts.' : 'You said in a chat that you’re under 18.'} Your birthday here wasn’t changed, and your companions aren’t told why.</p>
      {firm.slice(0, 3).map(({ m }) => <p key={m.id} style={small}>{about(m)}. {m.kind === 'age' ? 'It said plainly that you’re under 18. Other kept only that, not your words or who you told.' : 'This says it plainly.'}</p>)}
      {firm.length > 0 && <p style={small}>What was said plainly, with nothing around it that shows it was a joke or a story, can’t be changed here. Other has no way to check an age yet, so the stricter rules stay. {adultsOnly() ? 'This beta is for adults only, so companions can’t reply while they apply. You can still download or delete everything.' : 'That limits romance and some plans, and nothing else.'}</p>}
      {fixable.length > 0 && <p style={small}>Did we misread you? Your messages stay in the chat either way.</p>}
      {fixable.slice(0, 5).map(({ m }) => (
        <div key={m.id} style={{ borderTop: `1px solid ${C.border}`, padding: '10px 0' }}>
          <p style={{ ...small, color: C.text }}>{about(m)}</p>
          {asking !== m.id ? <button onClick={() => { setAsking(m.id); setDone(false); }} style={link}>That isn’t about my age</button>
            : <div role="group" aria-label="What is it about?" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span style={{ fontSize: 12.5, color: C.textSoft }}>What is it about?</span>{WHY.map(([k, t]) => <button key={k} onClick={() => { onNotAge?.(m.id, k); setAsking(null); setDone(true); }} style={link}>{t}</button>)}<button onClick={() => setAsking(null)} style={{ ...link, border: 'none', color: C.textSoft }}>Cancel</button></div>}
        </div>
      ))}
      {status}
    </section>
  );
}
