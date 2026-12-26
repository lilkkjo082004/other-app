import React from 'react';
import { C } from '../theme.js';
import { isLimited } from '../lib/entitlements.js';
import Avatar from '../components/Avatar.jsx';
import SquishyBlob from '../components/SquishyBlob.jsx';
import { companionMood } from '../lib/mood.js';
import { witnessedBy } from '../lib/conversations.js';
import { aiEnabled } from '../config.js';
import { onDeviceActive } from '../lib/ondevice.js';

export default function ChatHeader({ chatMode, active, trialStart, priv, msgs, cloudPause, autoSpeak, setAutoSpeak, voiceCall, listening, startListening, startCall, setSearch, search, showMenu, setShowMenu, living, unread }) {
  return (
    <div style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 6, columnGap: 8, borderBottom: `1px solid ${C.border}`, background: `${C.bg}dd`, backdropFilter: 'blur(12px)', position: 'relative', zIndex: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 'min(100%, 6.5em)', flex: '1 1 0' }}>
        {chatMode === 'group' ? (
          <>
            <div style={{ display: 'flex' }}>{active.map((c, i) => <div key={c.id} style={{ borderRadius: '50%', border: `2px solid ${C.bg}`, marginLeft: i ? -7 : 0, zIndex: 3 - i, opacity: isLimited(c, trialStart) ? 0.4 : 1, lineHeight: 0 }}><Avatar comp={c} size={26} glow={false} /></div>)}</div>
            <div style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Group Chat</div><div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11.5, color: C.textSoft }}>{active.map((c) => c.name).join(', ') || 'Everyone resting'}</div></div>
          </>
        ) : (
          <>
            <div style={{ width: 38, height: 38, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none' }} title={`Poke ${priv.name}`}>
              <SquishyBlob comp={priv} size={38} interactive glow={false} softness={typeof priv.blob === 'number' ? priv.blob : null} mood={companionMood(priv, witnessedBy(priv, msgs))} />
            </div>
            <div style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>{priv.name}</div><div style={{ fontSize: 11.5, color: C.glow3 }}>Private</div></div>
          </>
        )}
      </div>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0, marginLeft: 'auto' }}>
        {(() => { const live = (aiEnabled() && !cloudPause) || onDeviceActive(); return (
        <span role="img" title={onDeviceActive() ? 'AI running on your device' : (live ? 'Live AI responses' : 'Offline placeholder replies')} aria-label={onDeviceActive() ? 'On-device AI' : (live ? 'Live AI' : 'Offline')} style={{ display: 'flex', alignItems: 'center', marginRight: 2 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: live ? C.glow3 : C.textDim }} />
        </span>); })()}
        <button aria-label={autoSpeak ? 'Turn off auto-speak' : 'Turn on auto-speak'} aria-pressed={autoSpeak} onClick={() => setAutoSpeak(!autoSpeak)} style={{ background: autoSpeak ? `${C.glow3}22` : 'none', border: `1px solid ${autoSpeak ? C.glow3 : C.border}`, borderRadius: 7, padding: '5px 8px', color: autoSpeak ? C.glow3 : C.textDim, fontSize: 13, cursor: 'pointer' }}>{autoSpeak ? '🔊' : '🔇'}</button>
        {voiceCall && <button aria-label={listening ? 'Listening — tap to stop' : 'Call a companion by voice'} onClick={startListening} style={{ background: listening ? `${C.danger}22` : 'none', border: `1px solid ${listening ? C.danger : C.border}`, borderRadius: 7, padding: '5px 8px', color: listening ? C.danger : C.textDim, fontSize: 13, cursor: 'pointer', animation: listening ? 'micPulse 1.5s infinite' : 'none' }}>🎤</button>}
        {priv && priv.status === 'awake' && <button aria-label={`Call ${priv.name}`} title={`Call ${priv.name}`} onClick={() => startCall(priv)} style={{ background: 'none', border: `1px solid ${C.border}`, borderRadius: 7, padding: '5px 8px', color: C.textDim, fontSize: 13, cursor: 'pointer' }}>📞</button>}
        <button aria-label="Search messages" onClick={() => setSearch((s) => (s == null ? '' : null))} style={{ background: search != null ? `${C.glow1}22` : 'none', border: `1px solid ${search != null ? C.glow1 : C.border}`, borderRadius: 7, padding: '5px 8px', color: search != null ? C.glow1 : C.textDim, fontSize: 13, cursor: 'pointer' }}>🔍</button>
        <button aria-label="Menu" aria-expanded={showMenu} onClick={() => setShowMenu(!showMenu)} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 16, cursor: 'pointer', padding: 4, position: 'relative' }}>☰{living.some((c) => unread(c.id)) && <span title="New private message" style={{ position: 'absolute', top: 2, right: 0, width: 7, height: 7, borderRadius: '50%', background: C.glow3 }} />}</button>
      </div>
    </div>
  );
}
