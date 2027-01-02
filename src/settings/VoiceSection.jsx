import React, { useState } from 'react';
import { supportsLocalTts, localVoiceEnabled, setLocalVoiceEnabled, warmLocalTts, speakLocal } from '../lib/localtts.js';
import { voiceVolume, setVoiceVolume } from '../lib/voicevol.js';
import { stopSpeaking, speakAs } from '../lib/voice.js';
import { section, card, Toggle } from './ui.jsx';
import { C } from '../theme.js';

export default function VoiceSection({ comps, living, autoSpeak, onAutoSpeak, onVoiceCall, voiceCall }) {
  const lvSupported = supportsLocalTts();
  const [lvOn, setLvOn] = useState(localVoiceEnabled());
  const [lvProg, setLvProg] = useState(null);   // { pct, text, error } | null
  const [lvReady, setLvReady] = useState(false);
  async function toggleLocalVoice() {
    if (lvOn) { setLocalVoiceEnabled(false); setLvOn(false); setLvProg(null); setLvReady(false); return; }
    setLocalVoiceEnabled(true); setLvOn(true); setLvReady(false); setLvProg({ pct: 0, text: 'Downloading voice…' });
    try {
      await warmLocalTts((pct) => setLvProg({ pct, text: 'Downloading voice…' }));
      setLvReady(true); setLvProg(null);
      // A little hello so they hear it worked.
      speakLocal("Hi — this is my real voice now.", comps.find((c) => c.status === 'awake') || 0).catch(() => {});
    } catch (e) {
      setLocalVoiceEnabled(false); setLvOn(false);
      setLvProg({ pct: 0, text: 'Could not load the on-device voice on this device.', error: true });
    }
  }

  const [vVol, setVVol] = useState(voiceVolume());
  const previewVol = () => { stopSpeaking(); speakAs('This is how loud I am now.', living.find((c) => c.status === 'awake') || 0); };

  return (
    <>
      <div style={{ height: 10 }} />
      {section('Voice')}
      <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div><div style={{ fontSize: 13 }}>Auto-speak</div><div style={{ fontSize: 11, color: C.textDim }}>Companions read messages aloud</div></div>
        <Toggle label="Read replies aloud" on={autoSpeak} onClick={() => onAutoSpeak(!autoSpeak)} />
      </div>
      <div style={{ ...card }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div><div style={{ fontSize: 13 }}>Voice volume</div><div style={{ fontSize: 11, color: C.textDim }}>How loud your companions speak</div></div>
          <span style={{ fontSize: 11, color: C.textSoft, minWidth: 34, textAlign: 'right' }}>{Math.round(vVol * 100)}%</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span aria-hidden style={{ fontSize: 13 }}>🔈</span>
          <input type="range" min="0" max="1" step="0.05" value={vVol} aria-label="Voice volume"
            onChange={(e) => { const v = parseFloat(e.target.value); setVVol(v); setVoiceVolume(v); }}
            onPointerUp={previewVol}
            style={{ flex: 1, accentColor: C.glow1, cursor: 'pointer' }} />
          <span aria-hidden style={{ fontSize: 13 }}>🔊</span>
        </div>
      </div>
      {onVoiceCall && (
        <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ flex: 1, paddingRight: 10 }}><div style={{ fontSize: 13 }}>Call by name</div><div style={{ fontSize: 11, color: C.textDim }}>Tap the mic to open a companion by voice</div></div>
          <Toggle label="Call companions by name" on={voiceCall !== false} onClick={() => onVoiceCall(!(voiceCall !== false))} />
        </div>
      )}
      {lvSupported && (
        <div style={{ ...card }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13 }}>Realistic voice (on device)</div>
              <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.4 }}>Free & private, runs on your device — sounds far more human than the built-in voice. First time downloads ~80MB, then works offline.</div>
            </div>
            <Toggle on={lvOn} onClick={toggleLocalVoice} label="Realistic voice" />
          </div>
          {lvProg && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 11, color: lvProg.error ? C.danger : C.textSoft, marginBottom: 6 }}>{lvProg.text}{!lvProg.error && lvProg.pct ? ` · ${lvProg.pct}%` : ''}</div>
              {!lvProg.error && <div style={{ height: 6, borderRadius: 4, background: C.surfaceUp, overflow: 'hidden' }}><div style={{ width: `${lvProg.pct}%`, height: '100%', background: C.glow1, transition: 'width 0.3s' }} /></div>}
            </div>
          )}
          {lvReady && <div style={{ fontSize: 11, color: C.glow3, marginTop: 10 }}>✓ Realistic voice ready — pick each companion’s voice on their profile.</div>}
        </div>
      )}
    </>
  );
}
