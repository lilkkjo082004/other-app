import React, { useState, useRef, useEffect } from 'react';
import { calmEnabled, setCalm } from '../lib/comfort.js';
import { currentAmbiance, ambianceVolume, listCustom, stopAmbiance, setAmbiance, playAmbiance, addCustom, removeCustom, AMBIANCES, setAmbianceVolume } from '../lib/ambiance.js';
import { section, card, Toggle } from './ui.jsx';
import { C } from '../theme.js';

export default function ComfortSection() {
  const [calm, setCalmState] = useState(calmEnabled());
  const toggleCalm = () => { const v = !calm; setCalm(v); setCalmState(v); };
  const [amb, setAmb] = useState(currentAmbiance());
  const [ambVol, setAmbVol] = useState(ambianceVolume());
  const [customSounds, setCustomSounds] = useState([]);
  const [ambErr, setAmbErr] = useState(null);
  const ambFileRef = useRef(null);
  useEffect(() => { listCustom().then(setCustomSounds).catch(() => {}); }, []);
  // Ambiance previews here play as you pick; stop them when you leave Settings so
  // the sound only lingers where it belongs — in The Space.
  useEffect(() => () => stopAmbiance(), []);
  const chooseAmb = (k) => { setAmb(k); setAmbiance(k); if (k === 'off') stopAmbiance(); else playAmbiance(k); };
  async function uploadAmb(file) {
    setAmbErr(null);
    try { const c = await addCustom(file); const list = await listCustom(); setCustomSounds(list); chooseAmb(`custom:${c.id}`); }
    catch (e) { setAmbErr(String(e.message || e)); }
  }
  async function deleteAmb(id) {
    await removeCustom(id);
    const list = await listCustom(); setCustomSounds(list);
    if (amb === `custom:${id}`) chooseAmb('off');
  }

  return (
    <>
      <div style={{ height: 10 }} />
      {section('Comfort')}
      <div style={{ ...card }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 13, color: C.text }}>Calm Mode</div>
            <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.4 }}>Low stimulation — stops background motion, dims the visuals, and mutes auto-speak.</div>
          </div>
          <Toggle on={calm} onClick={toggleCalm} label="Calm Mode" />
        </div>
      </div>
      <div style={{ ...card }}>
        <div style={{ fontSize: 13, marginBottom: 2 }}>Ambiance</div>
        <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12 }}>A soft ambient soundscape for The Space — ours, or upload your own.</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {AMBIANCES.map((a) => {
            const on = amb === a.key;
            return <button key={a.key} onClick={() => chooseAmb(a.key)} style={{ background: on ? `${C.glow1}22` : C.surfaceUp, border: `1px solid ${on ? C.glow1 : C.border}`, color: on ? C.glow1 : C.textSoft, borderRadius: 50, padding: '7px 13px', fontSize: 12.5, fontWeight: on ? 600 : 400, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{a.em} {a.label}</button>;
          })}
          {customSounds.map((s) => {
            const k = `custom:${s.id}`; const on = amb === k;
            return (
              <span key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: on ? `${C.glow1}22` : C.surfaceUp, border: `1px solid ${on ? C.glow1 : C.border}`, borderRadius: 50, padding: '5px 8px 5px 13px' }}>
                <button onClick={() => chooseAmb(k)} style={{ background: 'none', border: 'none', color: on ? C.glow1 : C.textSoft, fontSize: 12.5, fontWeight: on ? 600 : 400, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>🎵 {s.name}</button>
                <button aria-label={`Remove ${s.name}`} onClick={() => deleteAmb(s.id)} style={{ background: 'none', border: 'none', color: on ? C.glow1 : C.textDim, fontSize: 15, lineHeight: 1, cursor: 'pointer', padding: '0 2px' }}>×</button>
              </span>
            );
          })}
          <button onClick={() => ambFileRef.current?.click()} style={{ background: 'transparent', border: `1px dashed ${C.border}`, color: C.textSoft, borderRadius: 50, padding: '7px 13px', fontSize: 12.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>＋ Upload your own</button>
        </div>
        <input ref={ambFileRef} type="file" accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadAmb(f); }} style={{ display: 'none' }} />
        {ambErr && <div style={{ fontSize: 11, color: C.danger, marginTop: 8 }}>{ambErr}</div>}
        {amb !== 'off' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <span style={{ fontSize: 13 }} aria-hidden>🔈</span>
            <input type="range" min="0" max="1" step="0.05" value={ambVol} aria-label="Ambiance volume"
              onChange={(e) => { const v = parseFloat(e.target.value); setAmbVol(v); setAmbianceVolume(v); }}
              style={{ flex: 1, accentColor: C.glow1, cursor: 'pointer' }} />
            <span style={{ fontSize: 13 }} aria-hidden>🔊</span>
          </div>
        )}
        <div style={{ fontSize: 11.5, color: C.textDim, marginTop: 8 }}>Plays in The Space. Your uploads stay on this device (up to 20 MB each) and loop softly.</div>
      </div>
    </>
  );
}
