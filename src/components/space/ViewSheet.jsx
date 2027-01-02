import React, { useEffect, useRef } from 'react';
import { C } from '../../theme.js';
import { LIGHT, PHASES } from '../../lib/space/light.js';

// How the room looks to you: light, names, motion, and the immersive view.
function Choice({ label, value, options, onPick }) {
  return (
    <div role="radiogroup" aria-label={label} style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 7 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {options.map(([v, t]) => <button key={String(v)} role="radio" aria-checked={value === v} onClick={() => onPick(v)} className="sp-chip" data-on={value === v || undefined}>{t}</button>)}
      </div>
    </div>
  );
}
export default function ViewSheet({ light, names, motion, reduced, onLight, onNames, onMotion, onImmersive, onClose }) {
  const ref = useRef(null);
  useEffect(() => { const was = document.activeElement; ref.current?.focus(); return () => was?.focus?.(); }, []);
  return (
    <div className="sp-veil" onClick={onClose}>
      <div className="sp-sheet" role="dialog" aria-modal="true" aria-label="View options" ref={ref} tabIndex={-1} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
        <Choice label="Time of day" value={light} options={[['auto', 'Real time'], ...PHASES.map((p) => [p, LIGHT[p].label])]} onPick={onLight} />
        <Choice label="Companion names" value={names} options={[['always', 'Always'], ['selected', 'When selected'], ['hidden', 'Hidden']]} onPick={onNames} />
        <Choice label="Room animations" value={motion} options={[[true, 'On'], [false, 'Off']]} onPick={onMotion} />
        {reduced && <p style={{ fontSize: 12.5, color: C.textSoft, margin: '-8px 0 16px', lineHeight: 1.4 }}>Your device or Calm Mode asks for less motion, so animations stay off.</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="sp-chip" data-main style={{ flex: 1 }} onClick={onImmersive}>Immersive view</button>
          <button className="sp-chip" style={{ flex: 1 }} onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
