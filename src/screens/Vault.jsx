import React, { useState, useEffect, useRef } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { vaultState, createVault, unlockVault, verifyOldPin, upgradeVault, changePassphrase, addEntry, removeEntry, resetVault, MIN_PASSPHRASE, AUTO_LOCK_MS } from '../lib/vault.js';

// Private vault — encrypted notes. The key exists only while this screen is
// open; leaving it, hiding the app, or two idle minutes locks it again.
const START = { none: 'create', legacy: 'oldpin', encrypted: 'unlock' };
const COPY = {
  create: ['Create your vault', 'Your notes are encrypted on this device with a passphrase only you know. They never sync and your companions never see them.', 'Create vault'],
  unlock: ['Unlock your vault', 'Enter your passphrase to decrypt your notes.', 'Unlock'],
  oldpin: ['Your vault is getting stronger', 'Your notes will now be encrypted, not just hidden behind a PIN. Enter your current PIN to begin.', 'Continue'],
  upgrade: ['Choose a passphrase', 'This will encrypt your existing notes. A few unrelated words work well.', 'Encrypt my notes'],
  change: ['New passphrase', 'Your notes will be re-encrypted with it.', 'Change passphrase'],
};

export default function Vault({ onBack }) {
  const [mode, setMode] = useState(START[vaultState()]);
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState([]);
  const [text, setText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const session = useRef(null);
  const choosing = mode === 'create' || mode === 'upgrade' || mode === 'change';

  const clear = () => { setPass(''); setPass2(''); setErr(''); };
  const open = (r) => { session.current = r.session; setEntries(r.entries); setMode('open'); clear(); };
  const lock = () => { session.current = null; setEntries([]); setText(''); clear(); setConfirmReset(false); setMode(START[vaultState()]); };

  useEffect(() => {
    if (mode !== 'open' && mode !== 'change') return;
    let t;
    const touch = () => { clearTimeout(t); t = setTimeout(lock, AUTO_LOCK_MS); };
    const hidden = () => { if (document.visibilityState === 'hidden') lock(); };
    touch();
    for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, touch);
    document.addEventListener('visibilitychange', hidden);
    return () => { clearTimeout(t); for (const e of ['pointerdown', 'keydown']) window.removeEventListener(e, touch); document.removeEventListener('visibilitychange', hidden); };
  }, [mode]);

  async function submit(ev) {
    ev.preventDefault();
    if (busy) return;
    if (choosing && pass.length < MIN_PASSPHRASE) { setErr(`Use at least ${MIN_PASSPHRASE} characters.`); return; }
    if (choosing && pass !== pass2) { setErr('Those don’t match.'); return; }
    setBusy(true); setErr('');
    try {
      if (mode === 'create') open(await createVault(pass));
      else if (mode === 'upgrade') open(await upgradeVault(pass));
      else if (mode === 'change') { const r = await changePassphrase(pass, entries); if (session.current) open(r); }
      else if (mode === 'oldpin') { if (await verifyOldPin(pass)) { setMode('upgrade'); clear(); } else setErr('That PIN doesn’t match.'); }
      else { const r = await unlockVault(pass); if (r) open(r); else setErr('That passphrase doesn’t match.'); }
    } catch (e) { setErr('That didn’t work, and nothing was changed. This device may be out of storage.'); }
    setBusy(false);
  }
  async function save(fn, after) {
    setErr('');
    try { const next = await fn(); if (session.current) { setEntries(next); after?.(); } }
    catch (e) { setErr('Couldn’t save that change. This device may be out of storage.'); }
  }

  const btn = { background: 'none', border: 'none', color: C.textSoft, fontSize: 12.5, cursor: 'pointer', padding: '10px 6px', fontFamily: "'DM Sans',sans-serif" };
  const header = (
    <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}>
      <button aria-label="Back" onClick={mode === 'change' ? () => { setMode('open'); clear(); } : onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer' }}>←</button>
      <span style={{ fontSize: 15, fontWeight: 600, flex: 1 }}>🔒 Private vault</span>
      {mode === 'open' && <button onClick={lock} style={btn}>Lock now</button>}
    </div>
  );
  const input = (val, set, label, auto) => (
    <input type="password" aria-label={label} placeholder={label} value={val} autoComplete={auto} onChange={(e) => { set(e.target.value); setErr(''); }}
      style={{ width: '100%', boxSizing: 'border-box', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: '13px 15px', fontSize: 16, color: C.text, textAlign: 'center', marginBottom: 10 }} />
  );
  const error = err && <div role="alert" style={{ color: C.danger, fontSize: 12.5, margin: '0 0 10px', lineHeight: 1.5 }}>{err}</div>;

  if (mode !== 'open') {
    const [title, blurb, cta] = COPY[mode];
    return (
      <Shell fill>
        {header}
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '30px 22px 44px', textAlign: 'center' }}>
          <div aria-hidden="true" style={{ fontSize: 42, marginBottom: 10 }}>🔒</div>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 23, fontWeight: 700 }}>{title}</div>
          <p style={{ fontSize: 13, color: C.textSoft, margin: '8px auto 20px', lineHeight: 1.55, maxWidth: 320 }}>{blurb}</p>
          <form onSubmit={submit} style={{ maxWidth: 280, margin: '0 auto' }}>
            {input(pass, setPass, mode === 'oldpin' ? 'Current PIN' : choosing ? 'New passphrase' : 'Passphrase', choosing ? 'new-password' : 'current-password')}
            {choosing && input(pass2, setPass2, 'Repeat passphrase', 'new-password')}
            {choosing && <p style={{ fontSize: 12, color: C.textSoft, lineHeight: 1.5, margin: '0 0 12px' }}>If you forget it, your notes can’t be recovered. Not by you, and not by us.</p>}
            {error}
            <button type="submit" disabled={busy || !pass} className="bp" style={{ width: '100%' }}>{busy ? 'One moment…' : cta}</button>
          </form>
          {(mode === 'unlock' || mode === 'oldpin') && (confirmReset ? (
            <div style={{ marginTop: 18, border: `1px solid ${C.danger}55`, borderRadius: 12, padding: 14, maxWidth: 300, marginInline: 'auto' }}>
              <p style={{ fontSize: 12.5, color: C.text, lineHeight: 1.5, margin: '0 0 8px' }}>This permanently deletes every note in your vault. There’s no undo.</p>
              <button onClick={() => { try { resetVault(); lock(); } catch (e) { setErr('Couldn’t delete the vault. Nothing was changed.'); } }} style={{ ...btn, color: C.danger, fontWeight: 700 }}>Delete my notes</button>
              <button onClick={() => setConfirmReset(false)} style={btn}>Keep them</button>
            </div>
          ) : <button onClick={() => setConfirmReset(true)} style={{ ...btn, marginTop: 12 }}>Forgot it? Reset the vault</button>)}
        </div>
      </Shell>
    );
  }

  return (
    <Shell fill>
      {header}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 16px 44px' }}>
        <div style={{ display: 'flex', gap: 7, marginBottom: 12 }}>
          <textarea aria-label="New private note" value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Write something private…" style={{ flex: 1, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: '11px 13px', fontSize: 16, color: C.text, resize: 'none', lineHeight: 1.5, fontFamily: "'DM Sans',sans-serif" }} />
          <button onClick={() => save(() => addEntry(session.current, entries, text), () => setText(''))} disabled={!text.trim()} style={{ background: text.trim() ? C.glow1 : C.border, border: 'none', borderRadius: 12, color: '#fff', padding: '0 16px', fontSize: 13, fontWeight: 600, cursor: text.trim() ? 'pointer' : 'default', fontFamily: "'DM Sans',sans-serif" }}>Save</button>
        </div>
        {error}
        {entries.length === 0 && <p style={{ fontSize: 13, color: C.textSoft, textAlign: 'center', lineHeight: 1.6 }}>Your private notes will live here, encrypted on this device.</p>}
        {entries.map((e) => (
          <div key={e.id} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 13, padding: '12px 13px', marginBottom: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, color: C.textSoft }}>{e.ts ? new Date(e.ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</span>
              <button aria-label="Delete note" onClick={() => { if (window.confirm('Delete this note? This can’t be undone.')) save(() => removeEntry(session.current, entries, e.id)); }} style={{ ...btn, fontSize: 16, padding: '4px 8px' }}>×</button>
            </div>
            <div style={{ fontSize: 14, color: C.text, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 2 }}>{e.text}</div>
          </div>
        ))}
        <button onClick={() => { setMode('change'); clear(); }} style={{ ...btn, display: 'block', margin: '14px auto 0' }}>Change passphrase</button>
      </div>
    </Shell>
  );
}
