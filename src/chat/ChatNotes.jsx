import React from 'react';
import { C } from '../theme.js';

export default function ChatNotes({ protectedCount, visible, openPanel, limited, setUnlock, markPurchased }) {
  return (
    <>
      {protectedCount > 0 && !visible.some(({ m }) => m.role === 'user') && (
        <button onClick={() => openPanel('earlier')} style={{ background: `${C.glow1}14`, border: 'none', borderBottom: `1px solid ${C.border}`, padding: '9px 14px', display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', textAlign: 'left', fontFamily: "'DM Sans',sans-serif" }}>
          <span aria-hidden="true">🔐</span>
          <span style={{ flex: 1, fontSize: 11.5, lineHeight: 1.45, color: C.textSoft }}>Private chats are now truly separate. Your earlier messages are safe, and companions can’t see them until you say which chat they belong to.</span>
          <span style={{ fontSize: 11.5, color: C.glow1, fontWeight: 700 }}>Review</span>
        </button>
      )}

      {limited.length > 0 && (
        <div onClick={() => setUnlock({ companion: limited[0], onResult: (ok) => { if (ok) markPurchased(limited[0].id); } })} style={{ background: `${C.glow2}14`, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <span style={{ fontSize: 12 }}>✦</span>
          <span style={{ flex: 1, fontSize: 11, color: C.textSoft }}>{limited.length === 1 ? `${limited[0].name}'s memory is limited since the trial ended.` : `${limited.length} companions have limited memory since the trial ended.`}</span>
          <span style={{ fontSize: 11, color: C.glow2, fontWeight: 700 }}>Unlock</span>
        </div>
      )}
    </>
  );
}
