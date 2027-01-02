import React from 'react';
import { C } from '../theme.js';

export default function DeleteDialog({ confirmDel, setConfirmDel, delErr, doDelete, ageStays }) {
  return (
    <>
      {confirmDel && (
        <div onClick={() => setConfirmDel(null)} style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeIn 0.2s' }}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" style={{ width: '100%', maxWidth: 320, background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, padding: 22, textAlign: 'center' }}>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Delete {confirmDel.name}?</h3>
            <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, marginBottom: 18 }}>This erases {confirmDel.name}, your private chat, everything they said, and what they remember. Your own messages in the group stay. It can’t be undone.</p>
            {ageStays && <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, marginBottom: 18 }}>What you said here about your age is deleted too, but the rules for under 18 stay. Other keeps a small note that says only that: not your words, and not who you told. You can see it in Settings.</p>}
            {delErr && <p role="alert" style={{ fontSize: 12.5, color: C.danger, lineHeight: 1.5, marginBottom: 14 }}>{delErr}</p>}
            <button onClick={doDelete} style={{ width: '100%', padding: '12px', borderRadius: 12, marginBottom: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: "'DM Sans',sans-serif", background: `${C.danger}1f`, color: C.danger, border: `1px solid ${C.danger}88` }}>Delete forever</button>
            <button onClick={() => setConfirmDel(null)} style={{ width: '100%', padding: '12px', borderRadius: 12, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: "'DM Sans',sans-serif", background: 'transparent', color: C.text, border: `1px solid ${C.border}` }}>Keep {confirmDel.name}</button>
          </div>
        </div>
      )}
    </>
  );
}
