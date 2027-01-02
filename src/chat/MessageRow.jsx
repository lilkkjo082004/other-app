import React from 'react';
import { C } from '../theme.js';
import { fmtTime, highlight } from './format.jsx';
import Avatar from '../components/Avatar.jsx';
import { waveform } from '../lib/voicenote.js';
import { CHECKIN_MOODS } from '../lib/checkin.js';
import { CrisisCard, DisclosureNote } from './notices.jsx';
import { isDm, dmCompanion, LEGACY, GROUP, setShared } from '../lib/conversations.js';
import { speakAs } from '../lib/voice.js';
import { whyText } from '../lib/abilities.js';
import { makeCardBlob, shareOrDownloadCard } from '../lib/card.js';
import { actionTitle, formatWhen, downloadICS, googleCalUrl } from '../lib/actions.js';
import { googleConnected, insertEvent } from '../lib/gcal.js';

export default function MessageRow({ ambientHead, ambientArriving, dayLabel, m, playingVN, playVoiceNote, setMsgs, confirmHeld, checkins, profile, answerCheckin, idx, acceptRename, declineRename, msgRefs, flashIdx, chatMode, searching, jumpTo, searchAll, openConv, comps, q, living, copyMsg, i, copiedIdx, cloud, setReporting, removeOne, gcalAdded, setGcalAdded, lastAssistant, unanswered, loading, notEmergency, regenerateLast, skipMemory, withheld, undoAct, openPlan, openHelp, turnOff }) {
  return (
    <>
      {ambientHead && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 10px' }}>
          <div style={{ flex: 1, height: 1, background: C.border }} />
          <span style={{ fontSize: 11.5, color: C.textSoft, letterSpacing: 1, whiteSpace: 'nowrap' }}>{ambientArriving ? '✦ you walk in on them…' : '✦ while you were away'}</span>
          <div style={{ flex: 1, height: 1, background: C.border }} />
        </div>
      )}
      {dayLabel && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0 8px' }}>
          <span style={{ fontSize: 11.5, color: C.textDim, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: '3px 12px' }}>{dayLabel}</span>
        </div>
      )}
      {m.kind === 'photo' ? (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 7, animation: 'fadeUp 0.3s both' }}>
          <div style={{ maxWidth: 'min(70%, 480px)', background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: '14px 14px 4px 14px', padding: 4 }}>
            {m.img ? (
              <img src={m.img} alt="Photo you shared" style={{ display: 'block', maxWidth: '100%', width: 200, borderRadius: 11 }} />
            ) : (
              <div style={{ width: 200, height: 120, borderRadius: 11, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.textDim, fontSize: 12 }}>📷 photo</div>
            )}
            <div style={{ fontSize: 11.5, color: C.textDim, textAlign: 'right', padding: '3px 4px 1px' }}>📷 shared{m.ts ? ` · ${fmtTime(m.ts)}` : ''}</div>
          </div>
        </div>
      ) : m.kind === 'voicenote' ? (
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 7, animation: 'fadeUp 0.3s both' }}>
          <div style={{ marginRight: 7, flexShrink: 0, lineHeight: 0 }}><Avatar comp={m.companion} size={24} glow={false} /></div>
          <div style={{ maxWidth: 'min(82%, 600px)', minWidth: 200, background: C.surface, border: `1px solid ${m.companion?.color?.primary || C.border}`, borderRadius: 14, padding: '10px 12px' }}>
            <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 7, display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ color: m.companion?.color?.primary }}>{m.companion?.name}</span> · 🎙️ voice note
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button aria-label={playingVN === m.ts ? 'Stop voice note' : 'Play voice note'} onClick={() => playVoiceNote(m)} style={{ flexShrink: 0, width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer', background: m.companion?.color?.primary || C.glow1, color: '#fff', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{playingVN === m.ts ? '■' : '▶'}</button>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 2, height: 26 }}>
                {waveform(m.content).map((h, k) => (
                  <div key={k} style={{ flex: 1, height: `${Math.round(h * 100)}%`, minHeight: 2, borderRadius: 2, background: m.companion?.color?.primary || C.glow1, opacity: playingVN === m.ts ? 0.95 : 0.5, animation: playingVN === m.ts ? `pulse 0.9s ${k * 0.04}s ease-in-out infinite` : 'none' }} />
                ))}
              </div>
            </div>
            <button onClick={() => setMsgs((p) => p.map((mm) => (mm === m ? { ...mm, showText: !mm.showText } : mm)))} style={{ marginTop: 7, background: 'none', border: 'none', color: C.textDim, fontSize: 11.5, cursor: 'pointer', padding: 0, fontFamily: "'DM Sans',sans-serif" }}>{m.showText ? 'hide transcript' : 'show transcript'}</button>
            {m.showText && <div style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, marginTop: 5, fontStyle: 'italic' }}>{m.content}</div>}
          </div>
        </div>
      ) : m.kind === 'checkin' ? (
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 7, animation: 'fadeUp 0.3s both' }}>
          <div style={{ marginRight: 7, flexShrink: 0, lineHeight: 0 }}><Avatar comp={m.companion} size={24} glow={false} /></div>
          <div style={{ maxWidth: 'min(82%, 600px)', background: C.surface, border: `1px solid ${m.companion?.color?.primary || C.border}`, borderRadius: 14, padding: '11px 13px' }}>
            <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>🌤️ Daily check-in</div>
            {m.resolved ? (
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>Thanks for checking in 💛 {(checkins.streak || 0) > 1 ? `🔥 ${checkins.streak}-day streak` : ''}</div>
            ) : (
              <>
                <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.5, marginBottom: 9 }}>How are you feeling today, {profile?.name || 'you'}?</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {CHECKIN_MOODS.map((mood) => (
                    <button key={mood.key} onClick={() => answerCheckin(idx, mood)} style={{ display: 'flex', alignItems: 'center', gap: 5, background: C.surfaceUp, border: `1px solid ${C.border}`, borderRadius: 50, padding: '6px 11px', fontSize: 12.5, color: C.text, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
                      <span>{mood.em}</span>{mood.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ) : m.kind === 'rename' ? (
        <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 7, animation: 'fadeUp 0.3s both' }}>
          <div style={{ marginRight: 7, flexShrink: 0, lineHeight: 0 }}><Avatar comp={m.companion} size={24} glow={false} /></div>
          <div style={{ maxWidth: 'min(82%, 600px)', background: C.surface, border: `1px solid ${m.companion?.color?.primary || C.border}`, borderRadius: 14, padding: '11px 13px' }}>
            <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>✦ A new name</div>
            {m.resolved === 'accepted' ? (
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>You now call them <strong style={{ color: m.companion?.color?.primary }}>{m.newName}</strong>.</div>
            ) : m.resolved === 'kept' ? (
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>They’re staying <strong>{m.oldName}</strong>.</div>
            ) : (
              <>
                <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.5 }}>I’ve been sitting with something… <strong style={{ color: m.companion?.color?.primary }}>{m.newName}</strong> feels more like who I’m becoming. Would it be okay to go by that?</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button onClick={() => acceptRename(idx)} style={{ flex: 1, padding: '8px 0', borderRadius: 9, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 12.5, fontWeight: 700, background: `${m.companion?.color?.primary || C.glow1}22`, border: `1px solid ${m.companion?.color?.primary || C.glow1}`, color: m.companion?.color?.primary || C.glow1 }}>Call you {m.newName}</button>
                  <button onClick={() => declineRename(idx)} style={{ padding: '8px 12px', borderRadius: 9, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 12.5, fontWeight: 600, background: 'transparent', border: `1px solid ${C.border}`, color: C.textSoft }}>Keep {m.oldName}</button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : m.role === 'system' ? (
        m.kind === 'crisis' ? <CrisisCard topic={m.topic} sure={m.sure !== false} onFalseAlarm={notEmergency ? () => notEmergency(m) : undefined} /> : <DisclosureNote text={m.content} />
      ) : (
      <div ref={(el) => { if (idx != null && idx >= 0) { if (el) msgRefs.current.set(idx, el); else msgRefs.current.delete(idx); } }} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 7, animation: 'fadeUp 0.3s both', borderRadius: 14, boxShadow: flashIdx === idx ? `0 0 0 2px ${C.glow1}aa` : 'none', transition: 'box-shadow 0.6s ease' }}>
        {m.role === 'assistant' && <div style={{ marginRight: 7, flexShrink: 0, marginTop: chatMode === 'group' ? 14 : 0, lineHeight: 0 }}><Avatar comp={m.companion} size={24} glow={false} /></div>}
        <div style={{ maxWidth: 'min(78%, 560px)' }}>
          {m.role === 'assistant' && chatMode === 'group' && <span style={{ fontSize: 11.5, color: m.companion?.color?.primary && `color-mix(in srgb, ${m.companion.color.primary} 78%, white)`, fontWeight: 600, display: 'block', marginBottom: 1 }}>{m.companion?.name}</span>}
          <div onClick={searching ? () => jumpTo(idx) : undefined} title={searching ? 'Jump to this message' : undefined} style={{ padding: '8px 12px', borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: m.role === 'user' ? '#7553f0' : C.card, color: m.role === 'user' ? '#fff' : C.text, fontSize: 13, lineHeight: 1.5, border: m.role === 'user' ? 'none' : `1px solid ${C.border}`, whiteSpace: 'pre-wrap', cursor: searching ? 'pointer' : 'default' }}>
            {(searching && searchAll || m.conversationId !== openConv) && !m.isAmbient && <span style={{ fontSize: 11.5, opacity: 0.75, display: 'block', marginBottom: 2 }}>{isDm(m.conversationId) ? `🔒 ${searching ? 'private' : 'shared from your private chat'} · ${comps.find((c) => c.id === dmCompanion(m.conversationId))?.name || 'companion'}` : m.conversationId === LEGACY ? '🔐 earlier chats' : '👥 group'}</span>}
            {m.isAmbient && <span style={{ fontSize: 11.5, color: C.textDim, display: 'block', marginBottom: 2, fontStyle: 'italic' }}>earlier...</span>}
            {searching ? highlight(m.content, q) : m.content}
          </div>
          {isDm(m.conversationId) && living.length > 1 && !searching && (() => { const on = (m.sharedWith || []).includes(GROUP); const nm = m.role === 'user' ? 'your message' : `${m.companion?.name}’s message`; return (
            <button aria-pressed={on} title={on ? 'Stop sharing with the group' : 'Let the group see this message'} onClick={() => { if (on || window.confirm(`Share ${nm} with the group? Every companion will be able to see it and bring it up.`)) setMsgs((p) => setShared(p, m.id, !on)); }} style={{ background: 'none', border: 'none', color: on ? C.glow3 : C.textDim, fontSize: 11.5, cursor: 'pointer', padding: '3px 0', display: 'block', marginLeft: m.role === 'user' ? 'auto' : 0, fontFamily: "'DM Sans',sans-serif" }}>{on ? '👥 shared with group · undo' : '🔒 share'}</button>
          ); })()}
          {m.local && <div title="Prewritten by the app, not generated by AI" style={{ fontSize: 11.5, color: C.textSoft, marginTop: 3 }}>built-in reply</div>}
          {m.role === 'assistant' && !m.isAmbient && (
            <div style={{ display: 'flex', gap: 14, marginTop: 3, alignItems: 'center' }}>
              <button aria-label="Read this message aloud" onClick={() => speakAs(m.content, m.companion)} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 13, cursor: 'pointer', padding: '2px 0', minWidth: 28, minHeight: 28 }}>🔊</button>
              <button aria-label="Copy message with attribution" onClick={() => copyMsg(m, i)} style={{ background: 'none', border: 'none', color: copiedIdx === i ? C.glow3 : C.textDim, fontSize: 12, cursor: 'pointer', opacity: copiedIdx === i ? 1 : 0.6, padding: '2px 0' }}>{copiedIdx === i ? '✓' : '⧉'}</button>
              <button aria-label="Share as a card" title="Share as a card" onClick={async () => { try { const b = await makeCardBlob({ comp: m.companion, quote: m.content, profileName: profile?.name }); await shareOrDownloadCard(b, m.companion); } catch (e) { /* ignore */ } }} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 12, cursor: 'pointer', padding: '2px 0', minWidth: 28, minHeight: 28 }}>🖼</button>
              {cloud && <button aria-label="Report this message" title="Report" onClick={() => setReporting(m)} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 12, cursor: 'pointer', padding: '2px 0', minWidth: 28, minHeight: 28 }}>⚑</button>}
              <button aria-label="Delete this message" title="Delete" onClick={() => removeOne(m)} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 12, cursor: 'pointer', padding: '2px 0', minWidth: 28, minHeight: 28 }}>🗑</button>
            </div>
          )}
          {[].concat(m.did || []).map((d, k) => { const at = d.at || d.ask?.at, head = { held: d.closed === 'refused' ? 'Not added. Other can’t add this one' : d.closed ? 'Not added' : d.first ? 'Not added yet. Please say first whether everyone is safe, then try again' : d.wait ? 'Not added yet. Other checks plans first, and couldn’t just now' : 'Not added yet. Is this what you want?', already: 'Already on your list', added: d.project ? `Added to ${d.project}` : 'Added to your list', done: 'Ticked off', note: `Saved to ${d.project}`, moved: 'Moved', step: `Milestone added to ${d.project}` }[d.kind]; return (
            <div key={k} role="group" aria-label={head} style={{ marginTop: 6, background: C.surface, border: `1px solid ${d.undone ? C.border : m.companion?.color?.primary || C.border}`, borderRadius: 12, padding: '10px 12px', maxWidth: 300 }}>
              <div style={{ fontSize: 12.5, color: C.textSoft }}>{d.undone ? 'Undone' : head}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: d.undone ? C.textSoft : C.text, overflowWrap: 'anywhere', textDecoration: d.undone ? 'line-through' : 'none' }}>{d.text}</div>
              {(d.kind === 'moved' || ((d.kind === 'held' || d.kind === 'added') && at)) && !d.undone && <div style={{ fontSize: 13, color: C.textSoft, marginTop: 2 }}>{new Date(at || `${d.due}T12:00:00`).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', ...(at ? { hour: 'numeric', minute: '2-digit' } : {}) })}</div>}
              {d.only && !d.undone && <div style={{ fontSize: 12.5, color: C.textSoft, marginTop: 3 }}>🔒 This looks sensitive, so only you can see it. Share it from your Plan if you like.</div>}
              {d.left && !d.undone && <div role="status" style={{ fontSize: 12.5, color: C.textSoft, marginTop: 3 }}>You changed this since, so it stays as it is.</div>}
              {d.kind === 'held' && <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>{!d.closed && <><button onClick={() => confirmHeld(m, k, true)} style={{ background: 'none', border: 'none', padding: 0, minHeight: 32, color: C.text, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{d.wait ? 'Try again' : 'Yes, add it'}</button><button onClick={() => confirmHeld(m, k, false)} style={{ background: 'none', border: 'none', padding: 0, minHeight: 32, color: C.textSoft, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>No</button></>}<button onClick={openHelp} style={{ background: 'none', border: 'none', padding: 0, minHeight: 32, color: C.textSoft, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Need help now?</button></div>}
              {!d.undone && d.kind !== 'held' && <div style={{ display: 'flex', gap: 16, marginTop: 6 }}><button onClick={openPlan} style={{ background: 'none', border: 'none', padding: 0, minHeight: 32, color: C.text, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Open plan</button>{d.kind !== 'already' && !d.left && <button onClick={() => undoAct(m, k)} style={{ background: 'none', border: 'none', padding: 0, minHeight: 32, color: C.textSoft, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Undo</button>}</div>}
            </div>); })}
          {m.local && m.role === 'assistant' && <button onClick={openHelp} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', padding: 0, minHeight: 30, color: C.textSoft, fontSize: 12.5, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Need help now?</button>}
          {m.nothing && <div style={{ fontSize: 12.5, color: C.textSoft, marginTop: 4 }}>{m.nothing === 'some' ? 'The rest wasn’t done. Your Plan shows what was.' : 'Nothing was changed on your Plan.'}</div>}
          {m.why && !searching && <details style={{ fontSize: 12.5, color: C.textSoft, marginTop: 3, maxWidth: 300 }}><summary style={{ cursor: 'pointer', padding: '4px 0' }}>Why this?</summary><div style={{ lineHeight: 1.5, padding: '2px 0 6px' }}>{whyText(m.why)} <button onClick={(e) => { turnOff(m.why); e.currentTarget.textContent = 'Turned off'; }} style={{ background: 'none', border: 'none', padding: 0, minHeight: 30, color: C.text, fontSize: 12.5, textDecoration: 'underline', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Turn these off</button></div></details>}
          {m.action && (
            <div style={{ marginTop: 6, background: C.surface, border: `1px solid ${m.companion?.color?.primary || C.border}`, borderRadius: 12, padding: '10px 12px', maxWidth: 260 }}>
              <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 3 }}>{m.action.type === 'reminder' ? '⏰ Reminder' : '📅 Calendar'}</div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: C.text }}>{actionTitle(m.action)}</div>
              <div style={{ fontSize: 11.5, color: C.textSoft, marginTop: 1 }}>{formatWhen(m.action)}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 9 }}>
                {googleConnected() ? (
                  <button disabled={gcalAdded[m.ts] === 'ok'} onClick={async () => { try { await insertEvent(m.action); setGcalAdded((p) => ({ ...p, [m.ts]: 'ok' })); } catch (e) { setGcalAdded((p) => ({ ...p, [m.ts]: 'err' })); } }} style={{ flex: 1, padding: '7px 0', borderRadius: 8, cursor: gcalAdded[m.ts] === 'ok' ? 'default' : 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, background: gcalAdded[m.ts] === 'ok' ? `${C.glow3}22` : `${C.glow1}22`, border: `1px solid ${gcalAdded[m.ts] === 'ok' ? C.glow3 : C.glow1}`, color: gcalAdded[m.ts] === 'ok' ? C.glow3 : C.glow1 }}>{gcalAdded[m.ts] === 'ok' ? '✓ Added to Google' : (gcalAdded[m.ts] === 'err' ? 'Retry Google add' : 'Add to Google Calendar')}</button>
                ) : (
                  <button onClick={() => downloadICS(m.action)} style={{ flex: 1, padding: '7px 0', borderRadius: 8, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, background: `${C.glow1}22`, border: `1px solid ${C.glow1}`, color: C.link }}>Add to calendar</button>
                )}
                {googleConnected() ? (
                  <button onClick={() => downloadICS(m.action)} title="Apple Calendar / Outlook (.ics)" style={{ padding: '7px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, background: 'transparent', border: `1px solid ${C.border}`, color: C.textSoft }}> Apple</button>
                ) : (
                  <a href={googleCalUrl(m.action)} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 600, background: 'transparent', border: `1px solid ${C.border}`, color: C.textSoft, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>Google</a>
                )}
              </div>
            </div>
          )}
          {m.ts && <span style={{ fontSize: 11.5, color: C.textDim, display: 'block', marginTop: 2, textAlign: m.role === 'user' ? 'right' : 'left' }}>{fmtTime(m.ts)}{m.role === 'user' && !searching && !m.kind && m.conversationId !== LEGACY && (withheld ? <span title="You asked companions to forget this. They no longer see this message." style={{ fontSize: 11, color: C.textSoft, marginLeft: 8 }}>forgotten</span> : m.noMemory ? <span style={{ fontSize: 11, color: C.textSoft, marginLeft: 8 }}>not remembered</span> : <button onClick={() => skipMemory(m)} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 11, cursor: 'pointer', padding: '4px 0 4px 8px', fontFamily: "'DM Sans',sans-serif" }}>don’t remember</button>)}{m.role === 'user' && !searching && <button aria-label="Delete your message" title="Delete" onClick={() => removeOne(m)} style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 11, cursor: 'pointer', padding: '2px 0 2px 8px' }}>🗑</button>}</span>}
          {m === unanswered && !loading && !searching && (
            <button onClick={regenerateLast} aria-label="Get a reply to this message" style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 11.5, cursor: 'pointer', padding: '4px 0', display: 'block', marginLeft: 'auto', fontFamily: "'DM Sans',sans-serif" }}>↻ Get a reply</button>
          )}
          {m === lastAssistant && !loading && !searching && (
            <button onClick={regenerateLast} aria-label="Regenerate this reply" style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 11.5, cursor: 'pointer', padding: '2px 0', fontFamily: "'DM Sans',sans-serif" }}>↻ Regenerate</button>
          )}
        </div>
        {m.role === 'user' && profile?.photo && (
          <div style={{ marginLeft: 7, flexShrink: 0, width: 24, height: 24, borderRadius: '50%', background: `center/cover no-repeat url(${profile.photo})`, border: `1px solid ${C.border}` }} aria-hidden />
        )}
      </div>
      )}
    </>
  );
}
