import React from 'react';
import { C } from '../theme.js';
import ChatInput from '../components/ChatInput.jsx';

export default function Composer({ draftsRef, hintSeen, active, msgs, dismissHint, chatMode, directTo, setDirectTo, astray, setAstray, conv, photoInputRef, onPhotoChosen, inputRef, priv, loading, send, askRoom, stopGenerating, pickPhoto, scrollRef, atBottomRef }) {
  return (
    <div style={{ padding: '7px 10px 16px', borderTop: `1px solid ${C.border}`, background: `${C.bg}ee` }}>
      {astray && (
        <div role="alert" style={{ background: C.surface, border: `1px solid ${C.borderLit}`, borderRadius: 12, padding: '10px 12px', marginBottom: 8, fontSize: 13, lineHeight: 1.5, color: C.text }}>
          {astray.name} {astray.name === 'They' ? 'were' : 'was'} deleted on another device, so that private chat has ended. {astray.text ? 'What you were writing wasn’t sent to anyone:' : 'Nothing was sent to anyone else.'}
          {astray.text && <div style={{ margin: '6px 0', padding: '7px 9px', background: C.bg, borderRadius: 8, overflowWrap: 'anywhere', color: C.textSoft }}>{astray.text}</div>}
          <div style={{ display: 'flex', gap: 14 }}>{astray.text && <button onClick={() => { navigator.clipboard?.writeText(astray.text).catch(() => {}); }} style={{ background: 'none', border: 'none', padding: 0, minHeight: 36, color: C.text, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Copy it</button>}<button onClick={() => setAstray(null)} style={{ background: 'none', border: 'none', padding: 0, minHeight: 36, color: C.textSoft, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{astray.text ? 'Discard it' : 'Close'}</button></div>
        </div>
      )}
      {!hintSeen && active.length > 0 && !msgs.some((m) => m.role === 'user') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 2px 8px' }}>
          <span style={{ flex: 1, fontSize: 11, color: C.textSoft, lineHeight: 1.4 }}>💡 Just talk naturally{active.length > 1 ? ' · tap a name above to ask one companion' : ''} · 🎤 to call by voice</span>
          <button onClick={dismissHint} aria-label="Dismiss tip" style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 15, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
      )}
      {chatMode === 'group' && active.length > 1 && (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', padding: '0 2px 7px' }}>
          <span style={{ fontSize: 11.5, color: C.textDim }}>{directTo ? 'Asking' : 'Ask'}</span>
          {active.map((c) => {
            const on = directTo === c.id;
            return (
              <button key={c.id} aria-pressed={on} onClick={() => setDirectTo(on ? null : c.id)} style={{ display: 'flex', alignItems: 'center', gap: 5, background: on ? `${c.color.primary}22` : 'transparent', border: `1px solid ${on ? c.color.primary : C.border}`, borderRadius: 50, padding: '3px 10px 3px 4px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
                <span style={{ width: 13, height: 13, borderRadius: '50%', background: c.color.primary }} />
                <span style={{ fontSize: 11, color: on ? c.color.primary : C.textSoft }}>{c.name}</span>
              </button>
            );
          })}
          {directTo && <button onClick={() => setDirectTo(null)} style={{ fontSize: 11.5, color: C.textDim, background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>· everyone</button>}
        </div>
      )}
      {!active.length ? (
        <p style={{ textAlign: 'center', color: C.textDim, fontSize: 12, padding: 8 }}>All companions resting 💤</p>
      ) : (
        <>
          <input ref={photoInputRef} type="file" accept="image/*" onChange={onPhotoChosen} style={{ display: 'none' }} />
          <ChatInput
            apiRef={inputRef} conv={conv} draftsRef={draftsRef}
            placeholder={priv ? `Message ${priv.name}...` : (directTo ? `Message ${active.find((c) => c.id === directTo)?.name || 'everyone'}...` : 'Message everyone...')}
            loading={loading}
            canAskRoom={chatMode === 'group' && active.length > 1}
            onSend={send}
            onAskRoom={askRoom}
            onStop={stopGenerating}
            onPickPhoto={pickPhoto}
            scrollRef={scrollRef}
            atBottomRef={atBottomRef}
          />
        </>
      )}
    </div>
  );
}
