import { chooseSpeakers } from '../lib/turn.js';
import { stamp, GROUP, isDm, dmCompanion, convOfMode, addRemoved, messagesIn } from '../lib/conversations.js';
import { isCheckIn } from '../lib/carewords.js';
import { helpKind, helpKinds } from '../lib/crisis.js';
import { concernIn } from '../lib/concern.js';
import { detectMood } from '../lib/evolution.js';
import { isAuthed as apiAuthed, logMood } from '../lib/api.js';
import { calmEnabled } from '../lib/comfort.js';
import { speakAs, stopSpeaking } from '../lib/voice.js';

// Sending, asking the whole room, stopping, and trying a reply again.
export function useReplies({ loading, active, setAtBottom, msgs, setMsgs, setLoading, post, bumpCloseness, stopRef, streamingRef, profile, abortRef, streamReply, autoSpeak, setTyping, inputRef, armIdle, maybeExtractMemories, chatMode, priv, directTo, comps, setRemoved, undoAct, careRef, liking, onTalk = () => {}, hasChat = () => true, onAstray = () => {} }) {
  // Danger now, or just before: one voice, not a chorus.
  const serious = (list, conv) => ['now', 'near'].includes(concernIn(messagesIn(list, conv))?.level);
  // Ask the room: pose a question and have EVERY awake companion weigh in with
  // their own take (they already disagree per personality). A group-only action.
  async function askRoom(u) {
    if (!u || loading) return;
    const room = active, mine = stopRef.turn = (stopRef.turn || 0) + 1, over = () => stopRef.turn !== mine;
    if (room.length < 2 || serious([...msgs, { role: 'user', content: u, ts: Date.now(), conversationId: GROUP }], GROUP)) { send(u); return; }          // in an emergency one companion answers
    setAtBottom(true);
    const nm = [...msgs, stamp({ role: 'user', content: u }, GROUP)];
    setMsgs(nm);
    setLoading(true);
    const mood = detectMood(u);
    if (mood && apiAuthed() && !serious(nm, GROUP)) logMood(mood);
    bumpCloseness(room.map((c) => c.id), 'message');
    stopRef.current = false; careRef.current.now = false;
    streamingRef.current = true;
    // Ephemeral framing (used for generation, not persisted) nudging distinct takes.
    let run = [...nm, { role: 'user', ephemeral: true, content: `(${profile?.name || 'They'} is asking the whole room. As each of you, give your own honest take in 1-2 sentences — it's good to build on or disagree with what the others just said, in your own voice.)` }];
    const answered = [];
    for (const c of room) {
      if (stopRef.current) break;
      const controller = new AbortController();
      abortRef.current = controller;
      let finalText;
      try { finalText = await streamReply(c, run, GROUP, controller.signal, { after: nm.length }); }
      catch (e) { break; }
      if (!finalText) continue;                          // word for word what someone just said: not said twice
      answered.push(c.id);
      run = [...run, stamp({ role: 'assistant', companion: c, content: finalText }, GROUP)];
      if (autoSpeak && !calmEnabled() && !over()) speakAs(finalText, c);
      if (over() || stopRef.current || careRef.current.now || isCheckIn(finalText)) break;   // danger seen, or a question about it asked: no chorus
    }
    if (over()) return;                                  // interrupted: the newer turn carries on
    streamingRef.current = false; setMsgs((p) => [...p]);   /* saves, also after a stop */
    abortRef.current = null;
    setTyping(null);
    setLoading(false);
    inputRef.current?.focus();
    armIdle();
    if (!serious(run, GROUP) && !careRef.current.now) onTalk(answered, u, GROUP);
    maybeExtractMemories(run, GROUP);
  }

  // `to`: the chat it was typed in. If that chat is gone, it is shown back, not redirected.
  async function send(u, to = convOfMode(chatMode)) {
    if (!u) return;
    if (!hasChat(to)) { onAstray(u); return; }
    if (loading) stopGenerating();                      // a new message comes first: it may matter more than what was being written
    const mine = stopRef.turn = (stopRef.turn || 0) + 1, over = () => stopRef.turn !== mine;
    setAtBottom(true);
    // Pinned now, so switching chats mid-reply can't redirect the answer.
    const conv = to, priv = isDm(to) ? comps.find((c) => c.id === dmCompanion(to)) : null;
    const nm = [...msgs, stamp({ role: 'user', content: u }, conv)];
    setMsgs(nm);
    setLoading(true);
    // Safety: surface crisis resources when self-harm/suicidal ideation appears.
    if (helpKind(u)) post({ role: 'system', kind: 'crisis', topic: helpKinds(u).join('+') }, conv);
    // Long-term mood tracking (best-effort; only when signed in to the backend).
    const mood = detectMood(u);
    if (mood && apiAuthed() && !serious(nm, conv)) logMood(mood, { companionId: priv ? priv.id : undefined });      // never from a message about danger
    // Who answers: private → that companion; group → an @mentioned or targeted
    // companion if any, otherwise whoever fits the moment (lib/turn.js).
    let act;
    if (priv) {
      act = [priv];
    } else {
      act = chooseSpeakers({ text: u, awake: active, history: messagesIn(msgs, GROUP), directTo, liking }).map((x) => active.find((c) => c.id === x.id));
    }
    if (act.length > 1 && serious(nm, conv)) act = act.slice(0, 1);
    // Reply in turn so each companion can see and react to what the others just
    // said this turn. A per-companion typing indicator keeps it feeling live.
    if (act.length) bumpCloseness(act.map((c) => c.id), 'message');
    stopRef.current = false; careRef.current.now = false;
    streamingRef.current = true;
    let run = [...nm]; const answered = [];
    for (const c of act) {
      if (stopRef.current) break;
      const controller = new AbortController();
      abortRef.current = controller;
      let finalText;
      try {
        finalText = await streamReply(c, run, conv, controller.signal, { after: nm.length });
      } catch (e) { break; } // generation stopped
      if (!finalText) continue;                          // word for word what someone just said: not said twice
      answered.push(c.id);
      run = [...run, stamp({ role: 'assistant', companion: c, content: finalText }, conv)];
      if (autoSpeak && !calmEnabled() && !over()) speakAs(finalText, c);
      if (over() || stopRef.current || careRef.current.now || isCheckIn(finalText)) break;   // danger seen, or a question about it asked: no chorus
    }
    if (over()) return;                                  // interrupted: the newer turn carries on
    streamingRef.current = false; setMsgs((p) => [...p]);   /* saves, also after a stop */
    abortRef.current = null;
    setTyping(null);
    setLoading(false);
    inputRef.current?.focus();
    armIdle();
    if (!serious(run, conv) && !careRef.current.now) onTalk(answered, u, conv);      // how they slowly develop (lib/develop.js)
    maybeExtractMemories(run, conv);
  }

  function stopGenerating() {
    stopRef.current = true; stopSpeaking();
    try { abortRef.current?.abort(); } catch (e) { /* ignore */ }
    setTyping(null);
    setLoading(false);
  }

  // Try the newest reply again. If the newest message has none, because it was stopped
  // or cut off, that message is answered instead; nothing older is touched.
  async function regenerateLast() {
    if (loading) return;
    const conv = convOfMode(chatMode), idx = msgs.findLastIndex((m) => (m.role === 'assistant' || (m.role === 'user' && !m.ephemeral)) && m.conversationId === conv);
    if (idx < 0) return;
    const old = msgs[idx].role === 'assistant' ? msgs[idx] : null;
    const comp = old ? comps.find((x) => x.id === old.companion?.id) || old.companion : priv || active.find((c) => c.id === chooseSpeakers({ text: msgs[idx].content, awake: active, history: messagesIn(msgs.slice(0, idx), GROUP), directTo, liking })[0]?.id);
    if (!comp) return;
    if (old) {
      if (old.did) undoAct?.(old);      // what the old reply did goes with it
      setRemoved((r) => addRemoved(r, [old.id]));
      setMsgs((p) => p.filter((m) => m.id !== old.id));
    }
    const history = old ? msgs.slice(0, idx) : msgs, mine = stopRef.turn = (stopRef.turn || 0) + 1;
    stopRef.current = false; careRef.current.now = false; setLoading(true); streamingRef.current = true;
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const t = await streamReply(comp, history, conv, controller.signal);
      if (autoSpeak && !calmEnabled() && stopRef.turn === mine) speakAs(t, comp);
    } catch (e) { /* stopped */ }
    if (stopRef.turn !== mine) return;
    streamingRef.current = false; setMsgs((p) => [...p]);   /* saves, also after a stop */ abortRef.current = null; setTyping(null); setLoading(false);
  }
  return { regenerateLast, send, askRoom, stopGenerating };
}
