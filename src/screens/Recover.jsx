import React, { useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import * as api from '../lib/api.js';

const font = "'DM Sans',sans-serif";
export const field = { width: '100%', boxSizing: 'border-box', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: '13px 16px', fontSize: 16, color: C.text, marginBottom: 10, fontFamily: font };
const Note = ({ bad, children }) => <p role={bad ? 'alert' : 'status'} style={{ fontSize: 13, lineHeight: 1.5, margin: '2px 0 12px', color: bad ? C.danger : C.textSoft }}>{children}</p>;

// The page behind an emailed link. Nothing happens until the button is pressed,
// so an email scanner that opens links can't use one up.
export default function Recover({ link, onSignIn, onForgot, onContinue }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [done, setDone] = useState(false);
  const reset = link.kind === 'reset';
  async function go(e) {
    e?.preventDefault(); if (busy) return;
    if (reset && a !== b) { setErr({ text: 'Those passwords don’t match.' }); return; }
    setErr(null); setBusy(true);
    try { if (reset) { await api.resetPassword(link.token, a); api.forgetSignIn(); } else await api.confirmEmail(link.token); setDone(true); }
    catch (x) { setErr({ text: x.message, dead: x.code === 'bad_link' }); }
    setBusy(false);
  }
  const plain = { background: 'none', border: 'none', color: C.textSoft, fontSize: 14, cursor: 'pointer', marginTop: 14, padding: 8, fontFamily: font };
  const title = done ? (reset ? 'Password changed' : 'Email confirmed') : reset ? 'Choose a new password' : 'Confirm your email';
  return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 32 }}>
        <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 700, marginBottom: 8 }}>{title}</h2>
        {done ? (<>
          <Note>{reset ? 'Every device has been signed out. Sign in with your new password.' : 'You can now use this address to get back into your account.'}</Note>
          <button className="bp" onClick={reset ? onSignIn : onContinue} style={{ width: '100%' }}>{reset ? 'Sign in' : 'Open Other'}</button>
        </>) : (
          <form onSubmit={go}>
            {reset && !err?.dead && (<>
              <Note>At least 8 characters. A few unrelated words work well.</Note>
              <input type={show ? 'text' : 'password'} autoComplete="new-password" aria-label="New password" placeholder="New password" value={a} onChange={(e) => setA(e.target.value)} style={field} />
              <input type={show ? 'text' : 'password'} autoComplete="new-password" aria-label="New password again" placeholder="New password again" value={b} onChange={(e) => setB(e.target.value)} style={field} />
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: C.textSoft, marginBottom: 14 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
            </>)}
            {err && <Note bad>{err.text}</Note>}
            {err?.dead ? (reset && <button type="button" className="bp" onClick={onForgot} style={{ width: '100%' }}>Get a new link</button>)
              : <button className="bp" disabled={busy || (reset && (!a || !b))} style={{ width: '100%' }}>{busy ? 'Just a moment…' : reset ? 'Change password' : 'Confirm this email'}</button>}
            <button type="button" onClick={onContinue} style={{ ...plain, width: '100%' }}>{reset ? 'Cancel' : 'Not now'}</button>
          </form>
        )}
      </div>
    </Shell>
  );
}
