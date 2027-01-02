import React, { useState, useEffect } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { adultsOnly, betaOnly } from '../config.js';
import { invite, confirmed, confirmAdult, useInvite as acceptInvite } from '../lib/aifetch.js';
import { LegalLink } from './Legal.jsx';

export default function Welcome({ onStart, onSignIn }) {
  const [shown, setShown] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShown(true), 150); return () => clearTimeout(t); }, []);
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const needsCode = betaOnly() && !invite();
  const [adult, setAdult] = useState(!adultsOnly() || confirmed());      // the first beta is for adults only
  const askAge = adultsOnly() && <label style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', color: C.textSoft, fontSize: 14, minHeight: 44, marginBottom: 10, cursor: 'pointer' }}><input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); confirmAdult(e.target.checked); }} style={{ width: 20, height: 20 }} />I’m 18 or older</label>;
  const enter = async (e) => { e.preventDefault(); if (busy || !code.trim() || !adult) return; setBusy(true); setError(''); try { await acceptInvite(code); onStart(); } catch (x) { setError(x.message); setBusy(false); } };
  return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: 32, textAlign: 'center', opacity: shown ? 1 : 0, transform: shown ? 'none' : 'translateY(20px)', transition: 'all 0.9s cubic-bezier(0.22,1,0.36,1)' }}>
        <div style={{ width: 90, height: 90, borderRadius: '50%', background: `linear-gradient(135deg,${C.glow1},${C.glow2})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, animation: 'pulse 4s ease-in-out infinite', boxShadow: '0 0 60px rgba(124,91,245,0.3)', marginBottom: 40 }}>✦</div>
        <p style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 13, fontWeight: 500, letterSpacing: 4, textTransform: 'uppercase', color: C.link, marginBottom: 16 }}>Introducing</p>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 52, fontWeight: 700, margin: '0 0 16px', letterSpacing: -1 }}>Other</h1>
        <p style={{ color: C.textSoft, fontSize: 16, lineHeight: 1.7, maxWidth: 320, marginBottom: 48 }}>Companions who choose their own names, form their own opinions, and grow alongside you.</p>
        {needsCode ? (
          <form onSubmit={enter} style={{ width: '100%', maxWidth: 320 }}>
            <label htmlFor="invite" style={{ display: 'block', color: C.textSoft, fontSize: 13, marginBottom: 8 }}>Other is in a closed beta{adultsOnly() ? ' for adults' : ''}. Enter your invite code.</label>
            <input id="invite" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? 'invite-error' : undefined} style={{ width: '100%', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: '13px 16px', fontSize: 16, color: C.text, textAlign: 'center', marginBottom: 10 }} />
            {error && <p id="invite-error" role="alert" style={{ color: C.danger, fontSize: 13, marginBottom: 10 }}>{error}</p>}
            {askAge}
            <button className="bp" type="submit" disabled={busy || !code.trim() || !adult} style={{ width: '100%', fontSize: 16 }}>{busy ? 'Just a moment…' : 'Begin ✦'}</button>
          </form>
        ) : <>{askAge}<button className="bp" onClick={onStart} disabled={!adult} style={{ padding: '16px 52px', fontSize: 16 }}>Begin ✦</button></>}
        {onSignIn && (
          <button onClick={onSignIn} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 13, cursor: 'pointer', marginTop: 22, fontFamily: "'DM Sans',sans-serif" }}>
            Have an account? <span style={{ color: C.link }}>Sign in</span>
          </button>
        )}
        <p style={{ color: C.textDim, fontSize: 11, lineHeight: 1.6, maxWidth: 300, marginTop: 28 }}>
          By continuing you agree to our <LegalLink docKey="tos">Terms of Service</LegalLink>, <LegalLink docKey="privacy">Privacy Policy</LegalLink>, and <LegalLink docKey="disclaimer">Disclaimer</LegalLink>.
        </p>
      </div>
    </Shell>
  );
}
