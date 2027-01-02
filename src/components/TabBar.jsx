import React from 'react';
import { C } from '../theme.js';

// The four places everything lives. Shown on those four screens, and hidden
// while typing on a phone so the keyboard has room.
export const TABS = [['home', 'Home', 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z'], ['chat', 'Chat', 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'], ['plan', 'Plan', 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'], ['you', 'You', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-6 8-6s7 2 8 6']];
export default function TabBar({ at, onGo }) {
  return (
    <nav aria-label="Main" className="tab-bar" style={{ flexShrink: 0, display: 'flex', borderTop: `1px solid ${C.border}`, background: C.bg, paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      {TABS.map(([k, name, d]) => (
        <button key={k} aria-current={at === k ? 'page' : undefined} onClick={() => onGo(k)} style={{ flex: 1, minHeight: 54, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, background: 'none', border: 'none', cursor: 'pointer', color: at === k ? C.text : C.textSoft, fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: at === k ? 700 : 500 }}>
          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={at === k ? C.glow1 : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{name}
        </button>))}
    </nav>
  );
}
