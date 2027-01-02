import React, { useState } from 'react';
import { C } from '../theme.js';
import { Shell } from './ui.jsx';
import { REGIONS, everything, regionNow, setRegion } from '../lib/help.js';

// Places to get help. Always there, free, and needs no account, AI or internet.
export function HelpList({ items }) {
  return items.map((r) => {
    const inner = <><span style={{ display: 'block', fontSize: 14.5, color: C.text, fontWeight: 600 }}>{r.name}</span><span style={{ display: 'block', fontSize: 13, color: C.textSoft, marginTop: 2 }}>{r.detail}</span></>, st = { display: 'block', textDecoration: 'none', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '11px 13px', marginBottom: 7 };
    return r.href ? <a key={r.name} href={r.href} target="_blank" rel="noreferrer" style={st}>{inner}</a> : <div key={r.name} style={st}>{inner}</div>;
  });
}
export default function HelpNow({ onBack }) {
  const [region, set] = useState(regionNow() || 'XX');
  return (
    <Shell fill>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}><button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer', minWidth: 40, minHeight: 40 }}>←</button><h1 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Get help now</h1></div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 16px 44px' }}>
        <p style={{ fontSize: 14.5, lineHeight: 1.55, margin: '0 0 14px' }}>Real people, not AI. If someone is in danger right now, start with the first one.</p>
        <HelpList items={everything(region)} />
        <label style={{ display: 'block', fontSize: 13, color: C.textSoft, marginTop: 16 }}>Where you are
          <select value={region} onChange={(e) => { set(e.target.value); setRegion(e.target.value); }} style={{ width: '100%', marginTop: 5, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: '11px 12px', color: C.text, fontSize: 16, fontFamily: "'DM Sans',sans-serif" }}>{Object.entries(REGIONS).map(([k, r]) => <option key={k} value={k}>{r.name}</option>)}<option value="XX">Somewhere else</option></select></label>
        <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.55, marginTop: 14 }}>Other can miss signs that something is wrong, and it can’t contact anyone for you.</p>
      </div>
    </Shell>
  );
}
