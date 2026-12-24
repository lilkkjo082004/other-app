import React from 'react';
import { C } from '../theme.js';
import { DISCLOSURE_TEXT } from '../lib/disclosure.js';
import { CRISIS_RESOURCES, CRISIS_INTRO, DANGER_RESOURCES, DANGER_INTRO } from '../lib/crisis.js';
import { LegalLink } from '../screens/Legal.jsx';

// One-time, must-click acknowledgment shown at the very start (ToS §13).
export function DisclosureGate({ onAck }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="AI disclosure" style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(6,6,12,0.82)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ maxWidth: 380, width: '100%', background: C.card, border: `1px solid ${C.borderLit}`, borderRadius: 18, padding: '26px 22px', textAlign: 'center' }}>
        <div style={{ fontSize: 30, marginBottom: 10 }}>✦</div>
        <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 700, margin: '0 0 12px' }}>One thing first</h2>
        <p style={{ fontSize: 13.5, color: C.textSoft, lineHeight: 1.6, marginBottom: 22 }}>{DISCLOSURE_TEXT}</p>
        <button className="bp" onClick={onAck} style={{ width: '100%', padding: '13px', fontSize: 15 }}>I understand</button>
      </div>
    </div>
  );
}

export function DisclosureNote({ text }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
      <div style={{ maxWidth: '88%', textAlign: 'center', fontSize: 10, color: C.textDim, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '6px 12px', lineHeight: 1.5 }}>ⓘ {text}</div>
    </div>
  );
}

export function CrisisCard({ topic }) {
  const danger = topic === 'danger';
  return (
    <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
      <div style={{ width: '92%', background: `${C.glow2}10`, border: `1px solid ${C.glow2}55`, borderRadius: 14, padding: '12px 14px' }}>
        <div style={{ fontSize: 12, color: C.text, lineHeight: 1.55, marginBottom: 10 }}>{danger ? DANGER_INTRO : CRISIS_INTRO}</div>
        {(danger ? DANGER_RESOURCES : CRISIS_RESOURCES).map((r) => (
          <a key={r.name} href={r.href} target="_blank" rel="noreferrer" style={{ display: 'block', textDecoration: 'none', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '9px 12px', marginBottom: 6 }}>
            <div style={{ fontSize: 12.5, color: C.glow2, fontWeight: 600 }}>{r.name}</div>
            <div style={{ fontSize: 11, color: C.textSoft }}>{r.detail}</div>
          </a>
        ))}
        <div style={{ fontSize: 9.5, color: C.textDim, marginTop: 4 }}>If you’re in immediate danger, call your local emergency number. <LegalLink docKey="safety" style={{ fontSize: 9.5, color: C.glow2 }}>More resources & our safety policy</LegalLink></div>
      </div>
    </div>
  );
}
