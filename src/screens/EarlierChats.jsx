import React, { useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { GROUP, dmId, legacyDays } from '../lib/conversations.js';

// Earlier chats — messages from before private and group conversations were
// stored separately. The app can't tell which were private, so it asks: nothing
// here reaches a companion until the user files it.
export default function EarlierChats({ messages, comps, onFile, onBack }) {
  const [open, setOpen] = useState(null);
  const [confirming, setConfirming] = useState(null);   // { target, dayKey, label }
  const days = legacyDays(messages);
  const living = comps.filter((c) => c.status !== 'deleted');
  const font = "'DM Sans',sans-serif";
  const chip = (color) => ({ background: 'transparent', border: `1px solid ${color}`, color, borderRadius: 50, padding: '9px 13px', minHeight: 38, fontSize: 12, cursor: 'pointer', fontFamily: font });
  const dayLabel = (d) => (d.ts ? new Date(d.ts).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'Undated');
  const choices = (dayKey) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 10 }}>
      <button style={chip(C.glow1)} onClick={() => setConfirming({ target: GROUP, dayKey, label: 'the group' })}>👥 Group chat</button>
      {living.map((c) => <button key={c.id} style={chip(c.color?.primary || C.glow3)} onClick={() => onFile(dmId(c.id), dayKey)}>🔒 Private with {c.name}</button>)}
    </div>
  );
  return (
    <Shell fill>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}>
        <button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer' }}>←</button>
        <span style={{ fontSize: 15, fontWeight: 600 }}>🔐 Earlier chats</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 16px 44px' }}>
        {days.length === 0 ? (
          <p style={{ fontSize: 13.5, color: C.textSoft, lineHeight: 1.6, textAlign: 'center', marginTop: 40 }}>All sorted. Every message now lives in the chat it belongs to.</p>
        ) : (
          <>
            <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.6, margin: '0 0 6px' }}>These messages are from before private and group chats were kept apart, so we can’t tell which were private. Only you can see them. Choose where each day belongs, or leave them here.</p>
            <p style={{ fontSize: 12, color: C.textDim, lineHeight: 1.5, margin: '0 0 14px' }}>Filing a day as private moves your messages and that companion’s replies. Anything another companion said stays here.</p>
            <div style={{ background: C.surface, border: `1px solid ${C.borderLit || C.border}`, borderRadius: 13, padding: '12px 13px', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>File everything at once</div>
              {choices(null)}
            </div>
            {days.map((d) => (
              <div key={d.key} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 13, padding: '12px 13px', marginBottom: 10 }}>
                <button aria-expanded={open === d.key} onClick={() => setOpen(open === d.key ? null : d.key)} style={{ width: '100%', background: 'none', border: 'none', padding: 0, display: 'flex', justifyContent: 'space-between', cursor: 'pointer', color: C.text, fontFamily: font }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{dayLabel(d)}</span>
                  <span style={{ fontSize: 11.5, color: C.textSoft }}>{d.messages.length} message{d.messages.length === 1 ? '' : 's'} {open === d.key ? '▴' : '▾'}</span>
                </button>
                {open === d.key && (
                  <div style={{ marginTop: 10, maxHeight: 280, overflowY: 'auto', borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
                    {d.messages.map((m) => (
                      <div key={m.id} style={{ fontSize: 12.5, lineHeight: 1.5, marginBottom: 6, overflowWrap: 'anywhere' }}>
                        <strong style={{ color: m.role === 'user' ? C.textSoft : m.companion?.color?.primary }}>{m.role === 'user' ? 'You' : m.companion?.name || 'Companion'}:</strong> {m.kind === 'photo' ? '📷 photo' : m.content}
                      </div>
                    ))}
                  </div>
                )}
                {choices(d.key)}
              </div>
            ))}
          </>
        )}
      </div>
      {confirming && (
        <div role="dialog" aria-modal="true" aria-label="Share with the group" style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 50 }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, maxWidth: 340 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Let every companion see this?</div>
            <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.55, margin: '0 0 16px' }}>{confirming.dayKey ? 'That day’s messages' : 'All of your earlier messages'} will become group history. If anything here was private, file that day privately first.</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={{ ...chip(C.textSoft), flex: 1 }} onClick={() => setConfirming(null)}>Cancel</button>
              <button style={{ ...chip(C.glow1), flex: 1, fontWeight: 700 }} onClick={() => { onFile(confirming.target, confirming.dayKey); setConfirming(null); }}>Move to group</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
