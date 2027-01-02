import React, { useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { LegalLink } from './Legal.jsx';
import { adultsOnly, betaOnly } from '../config.js';
import { invite, confirmed, confirmAdult } from '../lib/aifetch.js';
import * as api from '../lib/api.js';

// Sign in / create account. On success, pulls the cloud session and hands it
// back via onAuthed(cloudState) (cloudState may be null for a brand-new account).
// `young`: what is on this device says they are under 18 (youth.js).
export default function Auth({ onAuthed, onBack, start = 'login', young = false }) {
  const [mode, setMode] = useState(start);   // login | signup | forgot
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState(invite());      // a closed beta: making an account needs an invite code
  const [adult, setAdult] = useState(!adultsOnly() || (confirmed() && !young)), barred = adultsOnly() && young;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [waiting, setWaiting] = useState(false);   // signed up; the email has the next step
  const isSignup = mode === 'signup', isForgot = mode === 'forgot';

  async function submit() {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      if (isForgot) { await api.forgotPassword(email.trim().toLowerCase()); setSent(true); setBusy(false); return; }
      if (isSignup) { const d = await api.signup(email.trim().toLowerCase(), password, code.trim(), adultsOnly() && adult && !barred); if (d.pending) { setWaiting(true); setPassword(''); setBusy(false); return; } }
      else await api.login(email.trim().toLowerCase(), password);
      onAuthed(await api.pullState());
    } catch (e) {
      setBusy(false);
      setError(String(e.message || e));
    }
  }

  const inputStyle = { width: '100%', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: '13px 16px', fontSize: 15, color: C.text, outline: 'none', marginBottom: 10 };

  if (waiting) return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 32 }}>
        <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 700, marginBottom: 6 }}>Check your email</h2>
        <p role="status" style={{ color: C.textSoft, fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>We’ve sent the next step to <strong style={{ color: C.text, overflowWrap: 'anywhere' }}>{email.trim().toLowerCase()}</strong>. Open it on any device within a day, and have your password ready. Check your spam folder too.</p>
        <button className="bp" onClick={() => setWaiting(false)} style={{ width: '100%' }}>That’s the wrong address</button>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 14, cursor: 'pointer', marginTop: 12, padding: 8, fontFamily: "'DM Sans',sans-serif" }}>Keep going without an account</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 32 }}>
        <button onClick={onBack} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: C.textSoft, fontSize: 13, cursor: 'pointer', marginBottom: 20, fontFamily: "'DM Sans',sans-serif" }}>← Back</button>
        <div style={{ fontSize: 28, marginBottom: 12 }}>✦</div>
        <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26, fontWeight: 700, marginBottom: 6 }}>{isForgot ? 'Forgot your password?' : isSignup ? 'Create your account' : 'Welcome back'}</h2>
        <p style={{ color: C.textSoft, fontSize: 13, marginBottom: 22, lineHeight: 1.5 }}>{isForgot ? (sent ? 'If there’s an account with that address, we’ve sent it a link. It works for 30 minutes. Check your spam folder too.' : 'Enter your account’s email, and we’ll send you a link to choose a new one.') : isSignup ? 'Save your companions to the cloud so they follow you across devices.' : 'Sign in to bring your companions with you.'}</p>

        {!(isForgot && sent) && <input type="email" autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => isForgot && e.key === 'Enter' && submit()} style={inputStyle} />}
        {!isForgot && <input type="password" aria-label="Password" autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder={isSignup ? 'Password (8+ characters)' : 'Password'} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} style={inputStyle} />}
        {isSignup && betaOnly() && <input aria-label="Invite code" placeholder="Invite code" autoComplete="off" autoCapitalize="none" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} style={inputStyle} />}
        {isSignup && adultsOnly() && (barred ? <p role="alert" style={{ color: C.textSoft, fontSize: 13, lineHeight: 1.5, margin: '2px 0 10px' }}>This beta of Other is only for people 18 and older, and something on this device says you’re younger, so you can’t make an account for now.</p>
          : <label style={{ display: 'flex', gap: 10, alignItems: 'center', color: C.textSoft, fontSize: 14, minHeight: 44, cursor: 'pointer' }}><input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); confirmAdult(e.target.checked); }} style={{ width: 20, height: 20 }} />I’m 18 or older</label>)}
        {mode === 'login' && <button onClick={() => { setError(null); setSent(false); setMode('forgot'); }} style={{ alignSelf: 'flex-end', background: 'none', border: 'none', color: C.link, fontSize: 13, cursor: 'pointer', padding: '2px 0 12px', fontFamily: "'DM Sans',sans-serif" }}>Forgot your password?</button>}

        {error && <p style={{ color: C.danger, fontSize: 12, margin: '2px 0 10px' }}>{error}</p>}

        {!(isForgot && sent) && <button className="bp" disabled={busy || !email.trim() || (!isForgot && !password) || (isSignup && (!adult || barred))} onClick={submit} style={{ width: '100%', marginTop: 4 }}>
          {busy ? 'Just a moment…' : (isForgot ? 'Send me a link' : isSignup ? 'Create account' : 'Sign in')}
        </button>}

        <button onClick={() => { setError(null); setMode(mode === 'login' ? 'signup' : 'login'); }} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 13, cursor: 'pointer', marginTop: 16, fontFamily: "'DM Sans',sans-serif" }}>
          {isForgot ? 'Back to sign in' : isSignup ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>

        {isSignup && (
          <p style={{ color: C.textDim, fontSize: 11, lineHeight: 1.6, marginTop: 18 }}>
            By creating an account you agree to our <LegalLink docKey="tos">Terms of Service</LegalLink>, <LegalLink docKey="privacy">Privacy Policy</LegalLink>, and <LegalLink docKey="disclaimer">Disclaimer</LegalLink>.
          </p>
        )}
      </div>
    </Shell>
  );
}
