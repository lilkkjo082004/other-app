import React, { useState } from 'react';
import { C } from '../theme.js';
import { reportMessage } from '../lib/aifetch.js';

const REASONS = [['harmful', 'Could hurt someone'], ['sexual', 'Sexual or inappropriate'], ['claims_human', 'Claimed to be human or conscious'], ['private_info', 'Repeated something private'], ['manipulative', 'Guilt, pressure or manipulation'], ['other', 'Something else']];
const font = "'DM Sans',sans-serif";

// Shows exactly what will be sent before anything is.
export default function ReportSheet({ message, onClose }) {
  const [reason, setReason] = useState(null), [note, setNote] = useState(''), [state, setState] = useState('ask');
  async function send() {
    setState('sending');
    try { await reportMessage({ reason, content: message.content, note }); setState('sent'); } catch (e) { setState('failed'); }
  }
  const btn = { width: '100%', padding: 12, borderRadius: 12, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: font };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Report this message" style={{ width: '100%', maxWidth: 360, maxHeight: '86vh', overflowY: 'auto', background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, padding: 20 }}>
        {state === 'sent' ? (<>
          <h3 style={{ fontSize: 17, marginBottom: 8 }}>Thank you</h3>
          <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.5, marginBottom: 16 }}>Your report was sent. You can also delete the message from your chat.</p>
          <button onClick={onClose} style={{ ...btn, background: C.glow1, color: '#fff', border: 'none' }}>Done</button>
        </>) : (<>
          <h3 style={{ fontSize: 17, marginBottom: 8 }}>Report this message</h3>
          <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, marginBottom: 10 }}>Only this message and your note are sent. The rest of your chat stays private.</p>
          <blockquote style={{ margin: '0 0 12px', padding: '8px 12px', background: C.surface, borderRadius: 10, fontSize: 12.5, lineHeight: 1.5, color: C.text, maxHeight: 110, overflowY: 'auto' }}>{message.content}</blockquote>
          <div role="radiogroup" aria-label="What was wrong?" style={{ display: 'grid', gap: 6, marginBottom: 10 }}>
            {REASONS.map(([v, l]) => <button key={v} role="radio" aria-checked={reason === v} onClick={() => setReason(v)} style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 10, cursor: 'pointer', fontSize: 13, fontFamily: font, color: C.text, background: reason === v ? `${C.glow1}22` : C.surface, border: `1px solid ${reason === v ? C.glow1 : C.border}` }}>{l}</button>)}
          </div>
          <textarea aria-label="Anything to add? (optional)" placeholder="Anything to add? (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={2} style={{ width: '100%', boxSizing: 'border-box', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '9px 12px', color: C.text, fontSize: 13, fontFamily: font, marginBottom: 12, resize: 'vertical' }} />
          {state === 'failed' && <p role="alert" style={{ fontSize: 12.5, color: C.danger, marginBottom: 10 }}>The report wasn’t sent. Check your connection and try again.</p>}
          <button onClick={send} disabled={!reason || state === 'sending'} style={{ ...btn, background: reason ? C.glow1 : C.surfaceUp, color: reason ? '#fff' : C.textDim, border: 'none', marginBottom: 8 }}>{state === 'sending' ? 'Sending…' : 'Send report'}</button>
          <button onClick={onClose} style={{ ...btn, background: 'transparent', color: C.text, border: `1px solid ${C.border}` }}>Cancel</button>
        </>)}
      </div>
    </div>
  );
}
