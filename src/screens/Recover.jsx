import React, { useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import * as api from '../lib/api.js';

const font = "'DM Sans',sans-serif";
export const field = { width: '100%', boxSizing: 'border-box', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: '13px 16px', fontSize: 16, color: C.text, marginBottom: 10, fontFamily: font };
const Note = ({ bad, children }) => <p role={bad ? 'alert' : 'status'} style={{ fontSize: 13, lineHeight: 1.5, margin: '2px 0 12px', color: bad ? C.danger : C.textSoft }}>{children}</p>;

// Each kind of link. `needs` is the password that proves it's really them.
const KINDS = {
  reset: { title: 'Choose a new password', intro: 'At least 8 characters. A few unrelated words work well.', button: 'Change password', done: ['Password changed', 'Every device has been signed out. Sign in with your new password.'], next: 'signin' },
  verify: { title: 'Confirm your email', button: 'Confirm this email', done: ['Email confirmed', 'You can now use this address to get back into your account.'], next: 'open' },
  finish: { title: 'Finish signing up', intro: 'Enter the password you chose when you signed up.', needs: true, button: 'Create my account' },
  move: { title: 'Use this email for Other?', intro: 'Enter your Other password to finish. Every device will be signed out.', needs: true, button: 'Use this email', done: ['Email changed', 'Sign in with your new address. Your password is the same.'], next: 'signin' },
  undo: { title: 'Bring your old email back?', intro: 'This account will use the address this link was sent to again. Every device is signed out, and we’ll email you a link to choose a new password.', button: 'Undo the change', done: ['Your old email is back', 'Check your inbox for a link to choose a new password.'], next: 'open' },
};

// The page behind an emailed link. Nothing happens until the button is pressed,
// so an email scanner that opens links can't use one up.
export default function Recover({ link, onSignIn, onForgot, onAuthed, onContinue }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [done, setDone] = useState(false);
  const k = KINDS[link.kind], reset = link.kind === 'reset';
  async function go(e) {
    e?.preventDefault(); if (busy) return;
    if (reset && a !== b) { setErr({ text: 'Those passwords don’t match.' }); return; }
    setErr(null); setBusy(true);
    try {
      if (reset) await api.resetPassword(link.token, a);
      else if (link.kind === 'finish') { await api.finishSignup(link.token, a); onAuthed(await api.pullState()); return; }
      else if (link.kind === 'move') await api.confirmNewEmail(link.token, a);
      else if (link.kind === 'undo') await api.undoNewEmail(link.token);
      else await api.confirmEmail(link.token);
      if (link.kind !== 'verify') api.forgetSignIn();
      setDone(true);
    } catch (x) { setErr({ text: x.message, dead: x.code === 'bad_link' }); }
    setBusy(false);
  }
  const plain = { background: 'none', border: 'none', color: C.textSoft, fontSize: 14, cursor: 'pointer', marginTop: 14, padding: 8, fontFamily: font };
  const pw = (label, value, set, ac) => <input type={show ? 'text' : 'password'} autoComplete={ac} aria-label={label} placeholder={label} value={value} onChange={(e) => set(e.target.value)} style={field} />;
  return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 32 }}>
        <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 700, marginBottom: 8 }}>{done ? k.done[0] : k.title}</h2>
        {done ? (<>
          <Note>{k.done[1]}</Note>
          <button className="bp" onClick={k.next === 'signin' ? onSignIn : onContinue} style={{ width: '100%' }}>{k.next === 'signin' ? 'Sign in' : 'Open Other'}</button>
        </>) : (
          <form onSubmit={go}>
            {k.intro && !err?.dead && <Note>{k.intro}</Note>}
            {reset && !err?.dead && (<>{pw('New password', a, setA, 'new-password')}{pw('New password again', b, setB, 'new-password')}</>)}
            {k.needs && !err?.dead && pw('Your password', a, setA, 'current-password')}
            {(reset || k.needs) && !err?.dead && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: C.textSoft, marginBottom: 14 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>}
            {err && <Note bad>{err.text}</Note>}
            {err?.dead ? (reset && <button type="button" className="bp" onClick={onForgot} style={{ width: '100%' }}>Get a new link</button>)
              : <button className="bp" disabled={busy || (reset && (!a || !b)) || (k.needs && !a)} style={{ width: '100%' }}>{busy ? 'Just a moment…' : k.button}</button>}
            <button type="button" onClick={onContinue} style={{ ...plain, width: '100%' }}>{link.kind === 'verify' ? 'Not now' : 'Cancel'}</button>
          </form>
        )}
      </div>
    </Shell>
  );
}
