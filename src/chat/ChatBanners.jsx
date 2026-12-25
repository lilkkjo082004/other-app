import React from 'react';
import { C } from '../theme.js';
import { pauseText } from '../lib/aistatus.js';
import { onDeviceSupported, onDeviceActive } from '../lib/ondevice.js';

// Things worth knowing right now: focus, offline, AI paused, sync, storage.
export default function ChatBanners({ focusUntil, focusBuddy, endFocus, online, cloudPause, pauseSeen, cloud, authed, onSignIn, setPauseSeen, sync, onSyncAgain, storageWarn, openPanel, onDismissStorageWarn, listening, blind, watch, sos, onNotEmergency }) {
  return (
    <>
      {focusUntil && Date.now() < focusUntil && (() => {
        const s = Math.max(0, Math.round((focusUntil - Date.now()) / 1000));
        const mm = Math.floor(s / 60), ss = s % 60;
        return (
          <div style={{ background: `${C.glow3}14`, borderBottom: `1px solid ${C.glow3}44`, padding: '7px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 12, color: C.glow3 }}>
            <span>🎯 {focusBuddy ? `${focusBuddy.name} is here with you` : 'Focus time'} — {mm}:{String(ss).padStart(2, '0')} left · keeping it quiet</span>
            <button onClick={endFocus} style={{ background: 'none', border: `1px solid ${C.glow3}66`, borderRadius: 7, padding: '2px 10px', color: C.glow3, fontSize: 11, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>End</button>
          </div>
        );
      })()}

      {!online && <div style={{ background: `${C.danger}15`, borderBottom: `1px solid ${C.danger}33`, padding: '6px 14px', textAlign: 'center', fontSize: 11, color: C.danger }}>You’re offline. What you write is saved on this device.</div>}

      {/* Without the AI only the word check is left, and it misses most emergencies
          (docs/SAFETY.md). Say so, and keep help in reach. Can't be dismissed. */}
      {/* While something serious may be going on, and for hours after, help stays here. It
          doesn't wait for a companion to notice, and can't be dismissed. */}
      {watch && !(blind && watch.tone === 'quiet') && <div role="group" aria-label="Help" style={{ borderBottom: `1px solid ${C.border}`, padding: '4px 14px', display: 'flex', flexWrap: 'wrap', gap: '0 14px', alignItems: 'center', fontSize: 13.5, lineHeight: 1.45, color: C.textSoft }}>
        <span style={{ flex: watch.tone === 'close' ? '1 1 100%' : '1 1 150px', padding: '6px 0 0' }}>{watch.tone === 'close' ? `If anyone isn’t safe, don’t wait for a reply.${blind ? ' Built-in replies only right now. They’ll probably miss it if something is wrong.' : ''}` : 'Real people are here any time.'}</span>
        {watch.tone === 'close' && sos && <a href={`tel:${sos}`} style={{ minHeight: 40, display: 'inline-flex', alignItems: 'center', color: C.text, fontWeight: 700 }}>Call {sos}</a>}
        <button onClick={() => openPanel('help')} style={{ minHeight: 40, background: 'none', border: 'none', padding: 0, color: C.text, fontSize: 13.5, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Get help now</button>
        {watch.canEnd && onNotEmergency && <button onClick={onNotEmergency} style={{ minHeight: 40, background: 'none', border: 'none', padding: 0, color: C.textSoft, fontSize: 13.5, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>This isn’t an emergency</button>}
      </div>}
      {blind && watch?.tone !== 'close' && <div role="status" style={{ borderBottom: `1px solid ${C.border}`, padding: '6px 14px', display: 'flex', gap: 10, alignItems: 'center', fontSize: 13, lineHeight: 1.45, color: C.textSoft }}>
        <span style={{ flex: 1 }}>Built-in replies only right now. They’ll probably miss it if something is wrong.</span>
        <button onClick={() => openPanel('help')} style={{ flexShrink: 0, minHeight: 40, background: 'none', border: 'none', color: C.text, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Get help now</button>
      </div>}

      {cloudPause && pauseSeen !== cloudPause.until && (
        <div role="status" style={{ background: `${C.glow1}14`, borderBottom: `1px solid ${C.border}`, padding: '9px 14px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start', fontSize: 12, lineHeight: 1.5, color: C.textSoft }}>
          <span style={{ flex: '1 1 300px' }}>{pauseText(cloudPause)}{onDeviceSupported() && !onDeviceActive() ? ' You can also run AI on this device in Settings.' : ''}</span>
          {cloudPause.scope === 'guest' && cloud && !authed && <button onClick={onSignIn} style={{ flexShrink: 0, background: 'transparent', border: `1px solid ${C.glow1}`, color: C.link, borderRadius: 8, padding: '7px 11px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Sign in or sign up</button>}
          <button aria-label="Dismiss" onClick={() => setPauseSeen(cloudPause.until)} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 18, cursor: 'pointer', lineHeight: 1, padding: '2px 6px' }}>×</button>
        </div>
      )}

      {(sync === 'outdated' || sync === 'cleared' || (sync === 'signed_out' && !authed)) && (
        <div role="status" style={{ background: `${C.glow2}14`, borderBottom: `1px solid ${C.border}`, padding: '9px 14px', display: 'flex', gap: 10, alignItems: 'center', fontSize: 12, lineHeight: 1.5, color: C.textSoft }}>
          <span style={{ flex: 1 }}>{sync === 'outdated' ? 'There’s a newer version of Other. Your chats are saved on this device and will sync after you reload.' : sync === 'signed_out' ? 'You’ve been signed out. Your chats are saved on this device. Sign in to sync again.' : 'Your synced copy was erased on another device. This device still has its own.'}</span>
          <button onClick={() => (sync === 'outdated' ? window.location.reload() : sync === 'signed_out' ? onSignIn?.() : onSyncAgain?.())} style={{ flexShrink: 0, background: 'transparent', border: `1px solid ${C.glow1}`, color: C.link, borderRadius: 8, padding: '7px 11px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{sync === 'outdated' ? 'Reload' : sync === 'signed_out' ? 'Sign in' : 'Sync this copy'}</button>
        </div>
      )}

      {storageWarn && (
        <div style={{ background: storageWarn === 'full' ? `${C.danger}1a` : `${C.glow2}14`, borderBottom: `1px solid ${storageWarn === 'full' ? `${C.danger}44` : `${C.glow2}44`}`, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 11.5, color: storageWarn === 'full' ? C.danger : C.textSoft }}>
          <span style={{ flex: 1, lineHeight: 1.4 }}>
            {storageWarn === 'full'
              ? "This device's storage is full — new messages may not be saved. Export a backup so nothing is lost."
              : 'Your history is getting large for this device. Export a backup to keep it safe.'}
          </span>
          <button onClick={() => { openPanel('settings'); onDismissStorageWarn?.(); }} style={{ flexShrink: 0, background: 'transparent', border: `1px solid ${storageWarn === 'full' ? C.danger : C.glow2}`, color: storageWarn === 'full' ? C.danger : C.glow2, borderRadius: 7, padding: '4px 10px', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Export</button>
          <button aria-label="Dismiss" onClick={() => onDismissStorageWarn?.()} style={{ flexShrink: 0, background: 'none', border: 'none', color: C.textDim, fontSize: 15, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
      )}

      {listening && <div style={{ background: `${C.danger}15`, borderBottom: `1px solid ${C.danger}33`, padding: '6px 14px', textAlign: 'center', fontSize: 11, color: C.danger }}>🎤 Say a companion's name or speak your message</div>}
    </>
  );
}
