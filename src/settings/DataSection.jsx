import React, { useState, useRef } from 'react';
import { loadFullSession } from '../lib/storage.js';
import { makeBackup, readBackup, plan, question, apply } from '../lib/backup.js';
import { dayOf } from '../lib/work.js';
import { section, card } from './ui.jsx';
import { C } from '../theme.js';
import { downloadReadableExport } from '../lib/dataexport.js';

export default function DataSection({ onReset, authed, onRestoring }) {
  const [resetAsk, setResetAsk] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetErr, setResetErr] = useState(null);
  async function doReset() {
    setResetErr(null); setResetBusy(true);
    try { await onReset?.(); } catch (e) { setResetErr(String(e.message || e)); setResetBusy(false); }
  }

  const fileRef = useRef(null);
  const [impErr, setImpErr] = useState(null);
  const [busy, setBusy] = useState(false);
  async function exportData() {
    setImpErr(null);
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(await makeBackup(), null, 2)], { type: 'application/json' })), a = document.createElement('a');
      a.href = url; a.download = `other-backup-${dayOf()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setImpErr(e?.said ? e.message :          // backup.js says what is wrong in words meant for them
      'The backup couldn’t be made, because some of your older messages couldn’t be read. Close other tabs with Other open and try again.'); }
  }
  // Nothing is touched until the file has been read, checked and agreed to, and then it
  // is put in place as a whole or not at all (lib/backup.js, lib/storage.js).
  async function importData(input) {
    const file = input.files?.[0]; input.value = '';
    if (!file || busy) return;
    setImpErr(null); setBusy(true); let let_go = null;
    try {
      const backup = readBackup(await file.text()), current = (await loadFullSession({ strict: true })), p = plan(backup, current, authed);
      if (!window.confirm(question(p, backup))) { setBusy(false); return; }
      let_go = await onRestoring?.(p.kind);
      await apply(p, backup);
      window.location.reload();
    } catch (e) { let_go?.(); setBusy(false); setImpErr(e?.kept ? e.message : 'The backup couldn’t be restored, so nothing was changed. Close other tabs with Other open and try again.'); }
  }

  return (
    <>
      <div style={{ height: 10 }} />
      {section('Data')}
      <div style={{ ...card, display: 'flex', gap: 8 }}>
        <button onClick={exportData} style={{ flex: 1, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px', color: C.text, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>⬇ Export backup</button>
        <button onClick={() => fileRef.current?.click()} style={{ flex: 1, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px', color: C.text, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>⬆ Import backup</button>
        <input ref={fileRef} type="file" accept="application/json" onChange={(e) => importData(e.target)} style={{ display: 'none' }} />
      </div>
      {busy && <div role="status" style={{ fontSize: 12, color: C.textSoft, margin: '0 2px 8px' }}>Restoring. Keep this open…</div>}
      {impErr && <div role="alert" style={{ fontSize: 11, color: C.danger, margin: '0 2px 8px' }}>{impErr}</div>}
      <p style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, margin: '0 2px 8px' }}>A backup holds your companions, chats, memories, plans, habits and values. It doesn’t hold your private vault, saved places, sounds or sign-in. Restoring never brings back something you deleted or asked to be forgotten, unless you erased everything in between.</p>
      <button onClick={async () => { try { downloadReadableExport(await loadFullSession()); } catch (e) { setImpErr('Export failed'); } }} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><div style={{ fontSize: 13, fontWeight: 500, color: C.text }}>📄 Download my data (readable)</div><div style={{ fontSize: 11, color: C.textDim }}>Profile, chats, memories, journals, plans, moods & more as a document (vault excluded)</div></div>
        <span style={{ color: C.textSoft }}>›</span>
      </button>

      {!resetAsk ? (
        <button onClick={() => setResetAsk(true)} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', border: `1px solid ${C.danger}44`, fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><div style={{ fontSize: 13, color: C.danger, fontWeight: 500 }}>Reset everything</div><div style={{ fontSize: 11, color: C.textDim }}>Erase all of Other’s data and start over</div></div>
          <span style={{ color: C.danger }}>›</span>
        </button>
      ) : (
        <div role="group" aria-label="Confirm reset" style={{ ...card, border: `1px solid ${C.danger}77` }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>Erase everything?</div>
          <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.55, margin: '0 0 6px' }}>This permanently deletes your profile, companions, chats, memories, journals, goals, habits, saved places, sounds, settings, and private vault from this device{authed ? ', plus your synced copy' : ''}. It can’t be undone.</p>
          <p style={{ fontSize: 12, color: C.textDim, lineHeight: 1.5, margin: '0 0 12px' }}>{authed ? 'Your account and its mood log stay until you use Delete account above. One thing outlasts a reset: if you ever told a companion that you’re under 18, or sounded like it, your account keeps a small note of that, without your words or who you told, and the rules for under 18 go on. Only deleting the account erases it. Another signed-in device still holds its own copy, but it won’t sync back unless you ask it to. ' : ''}Want a copy first? Export a backup. It doesn’t include the private vault, saved places or sounds.</p>
          {resetErr && <div role="alert" style={{ fontSize: 12, color: C.danger, lineHeight: 1.5, marginBottom: 10 }}>{resetErr}</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button disabled={resetBusy} onClick={() => { setResetAsk(false); setResetErr(null); }} style={{ flex: 1, minHeight: 42, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, fontSize: 12.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Keep my data</button>
            <button disabled={resetBusy} onClick={doReset} style={{ flex: 1, minHeight: 42, background: 'transparent', border: `1px solid ${C.danger}`, borderRadius: 10, color: C.danger, fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{resetBusy ? 'Erasing…' : 'Erase everything'}</button>
          </div>
        </div>
      )}
      <p style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, marginTop: 12 }}>{authed ? 'Your data is stored on this device, with a copy on our server so it can sync. Your private vault never leaves this device.' : 'Your data is stored on this device. Messages you send are processed by our AI provider to generate replies.'}</p>
      <p style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, marginTop: 12 }}>Before a task, reminder, habit, goal or note is saved, our AI provider checks its words, and a few lines of the chat if a companion suggested it, for whether someone could get hurt. The answer isn’t kept.</p>
      <p style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, marginTop: 12 }}>If you tell a companion that you’re under 18, the rules for under 18 apply everywhere. They stay if you delete the message, the chat or the companion, so that nobody loses that protection by clearing up. Other then keeps a small note: that it was said or only sounded like it, and the day. Not your words, your age or who you told. Companions never see it. With an account it’s kept until you delete the account, also after a reset. Without one it’s only on this device, and a reset erases it.</p>
      <p style={{ fontSize: 11, color: C.textDim, marginTop: 12 }}>Other · Extratac LLC</p>
    </>
  );
}
