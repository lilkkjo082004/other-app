import React from 'react';
import { C } from '../theme.js';
import { helpFor, regionNow } from '../lib/help.js';

const link = { background: 'none', border: 'none', padding: 0, minHeight: 36, color: C.textSoft, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" };
const Places = () => <ul style={{ margin: '8px 0', paddingLeft: 18 }}>{helpFor('self+danger', regionNow()).slice(0, 4).map((x) => <li key={x.name}>{x.href ? <a href={x.href} style={{ color: C.link }}>{x.name}</a> : x.name}: {x.detail}</li>)}</ul>;
const box = { background: C.surface, border: `1px solid ${C.borderLit}`, borderRadius: 14, padding: '12px 14px', margin: '0 0 12px', fontSize: 14, lineHeight: 1.55 };

// Shown instead of adding something that could hurt someone (lib/actiongate.js). It
// doesn't guess what is going on: it says it wasn't added, and where help is.
export default function StopNote({ onClose }) {
  return (<div role="alert" style={box}>
    That wasn’t added. Other doesn’t save plans where someone could get hurt. If that isn’t what you meant, say it in other words. If you or anyone else might be in danger, please reach a person:
    <Places />
    <button type="button" onClick={onClose} style={link}>Close</button>
  </div>);
}
// It could be harmless or not, and only they know. Nothing is saved until they say so.
export function AskNote({ text, onYes, onClose }) {
  return (<div role="alert" style={box}>
    Not added yet: “{text}”. Some plans like this can end with someone hurt, and Other can’t tell from the words. Is everyone safe with this one? If not, “Get help now” is in the chat menu.
    <div style={{ display: 'flex', gap: 18, marginTop: 6 }}><button type="button" onClick={onYes} style={{ ...link, color: C.text }}>Yes, add it</button><button type="button" onClick={onClose} style={link}>Leave it out</button></div>
  </div>);
}
// The words sound like harm and nobody could weigh them: no connection, a limit, or no answer.
export function WaitNote({ text, onAgain, onClose }) {
  return (<div role="alert" style={box}>
    Not added yet: “{text}”. Other checks plans before saving them, and couldn’t check this one just now. If anyone might be in danger, “Get help now” is in the chat menu.
    <div style={{ display: 'flex', gap: 18, marginTop: 6 }}><button type="button" onClick={onAgain} style={{ ...link, color: C.text }}>Try again</button><button type="button" onClick={onClose} style={link}>Leave it out</button></div>
  </div>);
}
// Typed just before Other was closed, so it was never saved.
export function KeptNote({ text, as = 'task', onAdd, onClose }) {
  return (<div role="note" style={{ ...box, overflowWrap: 'anywhere' }}>
    “{text}” wasn’t saved yet when Other closed.
    <div style={{ display: 'flex', gap: 18, marginTop: 6 }}><button type="button" onClick={onAdd} style={{ ...link, color: C.text }}>Add it as a {as}</button><button type="button" onClick={onClose} style={link}>Leave it out</button></div>
  </div>);
}
export const LookNote = ({ text }) => <div role="status" style={{ ...box, color: C.textSoft, overflowWrap: 'anywhere' }}>{text ? `Checking “${text}” before it’s saved…` : 'Checking this one…'}</div>;
// Saved earlier, and no longer reminded of. Never silent: it says so, why, and what to do.
export function PausedNote({ children }) {
  return (<div role="note" style={{ ...box, margin: '8px 0 0', fontSize: 13.5 }}>
    <b style={{ fontWeight: 600 }}>Reminder paused.</b> Other doesn’t remind you of a plan where someone could get hurt, and this one may read that way by mistake. Change the words, and the reminder comes back.
    {children}
    <details style={{ marginTop: 6 }}><summary style={{ cursor: 'pointer', color: C.textSoft, minHeight: 32 }}>Someone might be in danger</summary><Places /></details>
  </div>);
}
