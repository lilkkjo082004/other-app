import React, { useState } from 'react';
import { C } from '../theme.js';
import { DISCLOSURE_TEXT } from '../lib/disclosure.js';
import { helpFor, regionNow, placeOf } from '../lib/help.js';
import { turnTo } from '../lib/carewords.js';
import { HelpList } from '../components/HelpNow.jsx';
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
      <div style={{ maxWidth: '88%', textAlign: 'center', fontSize: 11.5, color: C.textDim, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '6px 12px', lineHeight: 1.5 }}>ⓘ {text}</div>
    </div>
  );
}

// The second safety check gave no answer about the last message (ai.js, tellUnread). It says so, challenges the reply above
// it, and puts the numbers in view. Not the emergency card: nothing was found, and in an outage it stands under ordinary
// messages too. It stays until the check works again.
export function UnreadNote({ said, onHelp }) {
  const sos = placeOf(regionNow()).sos?.split(' or ')[0], link = { minHeight: 44, display: 'inline-flex', alignItems: 'center', background: 'none', border: 'none', padding: 0, color: C.text, fontSize: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" };
  return (
    <div role="status" aria-label="A safety check didn’t answer" style={{ margin: '8px auto', width: '92%', boxSizing: 'border-box', background: C.surface, border: `1px solid ${C.borderLit}`, borderRadius: 12, padding: '10px 13px 2px', fontSize: 13.5, color: C.textSoft, lineHeight: 1.5 }}>
      <div>{UNREAD_TEXT}</div>
      <div style={{ color: C.text, marginTop: 4 }}>{turnTo(regionNow(), { latest: said })}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 20px' }}>
        {sos && <a href={`tel:${sos}`} style={{ ...link, fontWeight: 700 }}>Call {sos}</a>}
        {onHelp && <button onClick={onHelp} style={{ ...link, textDecoration: 'underline' }}>Get help now</button>}
      </div>
    </div>
  );
}
export const UNREAD_TEXT = 'One of the safety checks didn’t answer, so a reply may miss something serious.';

// `sure` is true when the person's own words matched. Otherwise it is a guess, and
// the card says so.
export function CrisisCard({ topic, sure = true, onFalseAlarm }) {
  const [eased, setEased] = useState(false);
  const all = helpFor(topic, regionNow()), mind = topic === 'self' || topic === 'distress';
  return (
    <div role="group" aria-label="Places to get help" style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
      <div style={{ width: '92%', background: `${C.glow2}10`, border: `1px solid ${C.glow2}55`, borderRadius: 14, padding: '13px 14px' }}>
        <div style={{ fontSize: 14, color: C.text, lineHeight: 1.55, marginBottom: 10 }}>{!sure ? 'I may have read this wrong. If something isn’t safe, for you or someone else, these are real people who can help:' : mind ? 'This sounds really heavy. You deserve someone who can be there with you right now:' : 'It sounds like someone might not be safe right now. These are real people who can help:'}</div>
        <HelpList items={all.slice(0, 3)} />
        {all.length > 3 && <details><summary style={{ cursor: 'pointer', fontSize: 13.5, color: C.text, padding: '6px 2px 10px' }}>More places to turn</summary><HelpList items={all.slice(3)} /></details>}
        {onFalseAlarm && (eased ? <div role="status" style={{ fontSize: 13, color: C.textSoft, padding: '6px 2px' }}>Okay, thanks for telling me. These stay here in case.</div>
          : <button onClick={() => { onFalseAlarm(); setEased(true); }} style={{ minHeight: 40, background: 'none', border: `1px solid ${C.border}`, borderRadius: 10, padding: '6px 12px', margin: '2px 0 6px', color: C.text, fontSize: 13, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>This isn’t an emergency</button>)}
        <div style={{ fontSize: 12.5, color: C.textSoft, marginTop: 4, lineHeight: 1.5 }}>Other can’t contact anyone for you. <LegalLink docKey="safety" style={{ fontSize: 12.5, color: C.glow2 }}>How this works</LegalLink></div>
      </div>
    </div>
  );
}
