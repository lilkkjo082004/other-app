import React, { useState, useRef } from 'react';
import { loadFullSession, saveSession } from '../lib/storage.js';
import { section, card } from './ui.jsx';
import { C } from '../theme.js';
import { downloadReadableExport } from '../lib/dataexport.js';

export default function DataSection({ onReset, authed }) {
  const [resetAsk, setResetAsk] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetErr, setResetErr] = useState(null);
  async function doReset() {
    setResetErr(null); setResetBusy(true);
    try { await onReset?.(); } catch (e) { setResetErr(String(e.message || e)); setResetBusy(false); }
  }

  const fileRef = useRef(null);
  const [impErr, setImpErr] = useState(null);
  async function exportData() {
    setImpErr(null);
    try {
      const data = await loadFullSession();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `other-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setImpErr('Export failed'); }
  }
  function importData(file) {
    if (!file) return;
    setImpErr(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const s = JSON.parse(reader.result);
        if (!s || !Array.isArray(s.companions)) throw new Error('That doesn’t look like an Other backup.');
        if (!window.confirm('Restore this backup? It replaces the data on this device.')) return;
        saveSession(s);
        window.location.reload();
      } catch (e) { setImpErr(String(e.message || e)); }
    };
    reader.readAsText(file);
  }

  return (
    <>
      <div style={{ height: 10 }} />
      {section('Data')}
      <div style={{ ...card, display: 'flex', gap: 8 }}>
        <button onClick={exportData} style={{ flex: 1, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px', color: C.text, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>⬇ Export backup</button>
        <button onClick={() => fileRef.current?.click()} style={{ flex: 1, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px', color: C.text, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>⬆ Import backup</button>
        <input ref={fileRef} type="file" accept="application/json" onChange={(e) => importData(e.target.files?.[0])} style={{ display: 'none' }} />
      </div>
      {impErr && <div style={{ fontSize: 11, color: C.danger, margin: '0 2px 8px' }}>{impErr}</div>}
      <p style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, margin: '0 2px 8px' }}>Download your companions & history as a file, or restore from one. Works without an account.</p>
      <button onClick={async () => { try { downloadReadableExport(await loadFullSession()); } catch (e) { setImpErr('Export failed'); } }} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><div style={{ fontSize: 13, fontWeight: 500, color: C.text }}>📄 Download my data (readable)</div><div style={{ fontSize: 11, color: C.textDim }}>Profile, chats, journals, moods & more as a document (vault excluded)</div></div>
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
          <p style={{ fontSize: 12, color: C.textDim, lineHeight: 1.5, margin: '0 0 12px' }}>{authed ? 'Your account and its mood log stay until you use Delete account above. Another signed-in device still holds its own copy, but it won’t sync back unless you ask it to. ' : ''}Want a copy first? Export a backup.</p>
          {resetErr && <div role="alert" style={{ fontSize: 12, color: C.danger, lineHeight: 1.5, marginBottom: 10 }}>{resetErr}</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button disabled={resetBusy} onClick={() => { setResetAsk(false); setResetErr(null); }} style={{ flex: 1, minHeight: 42, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, fontSize: 12.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Keep my data</button>
            <button disabled={resetBusy} onClick={doReset} style={{ flex: 1, minHeight: 42, background: 'transparent', border: `1px solid ${C.danger}`, borderRadius: 10, color: C.danger, fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{resetBusy ? 'Erasing…' : 'Erase everything'}</button>
          </div>
        </div>
      )}
      <p style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5, marginTop: 12 }}>{authed ? 'Your data is stored on this device, with a copy on our server so it can sync. Your private vault never leaves this device.' : 'Your data is stored on this device. Messages you send are processed by our AI provider to generate replies.'}</p>
      <p style={{ fontSize: 11, color: C.textDim, marginTop: 12 }}>Other · Extratac LLC</p>
    </>
  );
}
