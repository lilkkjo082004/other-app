import { isCheckIn } from '../lib/carewords.js';
import { useState, useRef } from 'react';
import { stopSpeaking, speakAsAsync } from '../lib/voice.js';
import { chooseSpeakers } from '../lib/turn.js';
import { GROUP, dmId, stamp, messagesIn } from '../lib/conversations.js';
import { helpKinds } from '../lib/crisis.js';
import { concernIn } from '../lib/concern.js';

export function useCall({ onDone, active, post, bumpCloseness, streamReply, msgsRef, careRef, hasChat = () => true }) {

  // ── Voice call mode: a hands-free, continuous conversation with one
  // companion OR all of them (group call). The loop is listen → reply(ies)
  // streamed into the transcript → speak in turn → listen again. Everything is
  // saved to the chat for continuity. Participants live in a ref so the loop
  // isn't tripped by re-renders / stale closures.
  const [callParty, setCallParty] = useState(null);   // null | { group, comps:[...] }
  const [callState, setCallState] = useState('listening'); // listening|thinking|speaking|error
  const [callTranscript, setCallTranscript] = useState('');
  const [callMuted, setCallMuted] = useState(false);
  const [callSpeakingId, setCallSpeakingId] = useState(null);
  const callRef = useRef({ active: false, muted: false, group: false, comps: [], rec: null, abort: null });

  function beginCall(comps, group) {
    const party = (comps || []).filter((c) => c && c.status === 'awake');
    if (!party.length) return;
    callRef.current = { active: true, muted: false, group, comps: party, rec: null, abort: null };
    setCallParty({ group, comps: party, since: Date.now() }); setCallMuted(false); setCallTranscript(''); setCallSpeakingId(null);
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setCallState('error'); return; }
    setCallState('listening');
    listenTurn();
  }
  function startCall(comp) { beginCall([comp], false); }
  function startGroupCall() { beginCall(active, true); }
  function endCall() {
    for (const id of callRef.current.spoke || []) onDone?.(id);      // they really did talk
    callRef.current.spoke = null;
    callRef.current.active = false;
    try { callRef.current.rec && callRef.current.rec.stop(); } catch (e) { /* ignore */ }
    try { callRef.current.abort && callRef.current.abort.abort(); } catch (e) { /* ignore */ }
    stopSpeaking();
    setCallParty(null); setCallState('listening'); setCallTranscript(''); setCallSpeakingId(null);
  }
  function toggleCallMute() {
    const next = !callRef.current.muted;
    callRef.current.muted = next; setCallMuted(next);
    if (next) { try { callRef.current.rec && callRef.current.rec.stop(); } catch (e) { /* ignore */ } }
    else if (callRef.current.active && !callRef.current.busy) listenTurn();      // a reply is on its way: listening starts after it
  }
  // `me` is the call this belongs to. Anything late from a call that ended, or from
  // before a mute, is ignored: a timer, a last bit of speech, a reply.
  const live = (me) => callRef.current === me && me.active;
  function listenTurn(me = callRef.current) {
    if (!live(me)) return;
    me.busy = false; if (me.muted) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setCallState('error'); return; }
    let r;
    try { r = new SR(); } catch (e) { setCallState('error'); return; }
    r.continuous = false; r.interimResults = false; r.lang = navigator.language || 'en-US';
    setCallState('listening'); setCallSpeakingId(null);
    r.onresult = (e) => { if (!live(me) || me.muted || me.rec !== r) return; const t = e.results[0]?.[0]?.transcript || ''; if (t.trim()) handleCallUtterance(t.trim()); };
    r.onerror = () => { if (live(me) && !me.muted && me.rec === r) setTimeout(() => { if (me.rec === r && !me.busy) listenTurn(me); }, 700); };
    r.onend = () => { /* next turn is started explicitly after replies */ };
    me.rec = r;
    try { r.start(); } catch (e) { /* already running */ }
  }
  async function handleCallUtterance(text) {
    const me = callRef.current; if (!me.active) return;
    const { comps, group } = me;
    if (!comps.length || me.busy) return;
    me.busy = true;
    setCallTranscript(text);
    setCallState('thinking');
    const conv = group ? GROUP : dmId(comps[0].id);
    if (!hasChat(conv)) { endCall(); return; }
    const um = stamp({ role: 'user', content: text }, conv);
    post(um);
    if (helpKinds(text).length) post({ role: 'system', kind: 'crisis', topic: helpKinds(text).join('+') }, conv);
    careRef.current.now = false;
    // Who answers a group call is decided like any other group message (lib/turn.js).
    const serious = ['now', 'near'].includes(concernIn([...messagesIn(msgsRef.current, conv).filter((m) => m.id !== um.id), um])?.level), chosen = group && comps.length > 1 ? chooseSpeakers({ text, awake: comps, history: messagesIn(msgsRef.current, GROUP).filter((m) => m.id !== um.id) }).map((x) => comps.find((c) => c.id === x.id)) : comps, responders = serious ? chosen.slice(0, 1) : chosen;
    bumpCloseness(responders.map((c) => c.id), 'message');
    const controller = new AbortController();
    me.abort = controller;
    for (const c of responders) {
      if (!live(me)) return;
      setCallSpeakingId(c.id); setCallState('thinking');
      let reply = '';
      try {
        reply = await streamReply(c, msgsRef.current.some((m) => m.id === um.id) ? [...msgsRef.current] : [...msgsRef.current, um], conv, controller.signal);
      } catch (e) {
        if (live(me)) setTimeout(() => listenTurn(me), 500);
        return;
      }
      if (!live(me)) return;
      (me.spoke ||= new Set()).add(c.id);
      setCallState('speaking');
      try { await speakAsAsync(reply, c); } catch (e) { /* ignore */ }
      if (careRef.current.now || isCheckIn(reply)) break;
    }
    if (live(me)) listenTurn(me);
  }
  return { startCall, startGroupCall, callParty, callState, callTranscript, callMuted, callSpeakingId, toggleCallMute, endCall };
}
