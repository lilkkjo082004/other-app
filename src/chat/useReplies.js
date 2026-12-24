import { chooseSpeakers } from '../lib/turn.js';
import { stamp, GROUP, convOfMode, addRemoved, messagesIn } from '../lib/conversations.js';
import { helpKind } from '../lib/crisis.js';
import { detectMood } from '../lib/evolution.js';
import { isAuthed as apiAuthed, logMood } from '../lib/api.js';
import { calmEnabled } from '../lib/comfort.js';
import { speakAs } from '../lib/voice.js';

// Sending, asking the whole room, stopping, and trying a reply again.
export function useReplies({ loading, active, setAtBottom, msgs, setMsgs, setLoading, post, bumpCloseness, stopRef, streamingRef, profile, abortRef, streamReply, autoSpeak, setTyping, inputRef, armIdle, maybeExtractMemories, chatMode, priv, directTo, comps, setRemoved, undoAct, careRef }) {
  // Ask the room: pose a question and have EVERY awake companion weigh in with
  // their own take (they already disagree per personality). A group-only action.
  async function askRoom(u) {
    if (!u || loading) return;
    const room = active;
    if (room.length < 2 || helpKind(u)) { send(u); return; }          // in an emergency one companion answers
    setAtBottom(true);
    const nm = [...msgs, stamp({ role: 'user', content: u }, GROUP)];
    setMsgs(nm);
    setLoading(true);
    const mood = detectMood(u);
    if (mood && apiAuthed()) logMood(mood);
    bumpCloseness(room.map((c) => c.id), 'message');
    stopRef.current = false; careRef.current.now = false;
    streamingRef.current = true;
    // Ephemeral framing (used for generation, not persisted) nudging distinct takes.
    let run = [...nm, { role: 'user', ephemeral: true, content: `(${profile?.name || 'They'} is asking the whole room. As each of you, give your own honest take in 1-2 sentences — it's good to build on or disagree with what the others just said, in your own voice.)` }];
    for (const c of room) {
      if (stopRef.current) break;
      const controller = new AbortController();
      abortRef.current = controller;
      let finalText;
      try { finalText = await streamReply(c, run, GROUP, controller.signal); }
      catch (e) { break; }
      run = [...run, stamp({ role: 'assistant', companion: c, content: finalText }, GROUP)];
      if (autoSpeak && !calmEnabled()) speakAs(finalText, c);
      if (stopRef.current || careRef.current.now) break;   // danger seen: no chorus
    }
    streamingRef.current = false; setMsgs((p) => [...p]);   /* saves, also after a stop */
    abortRef.current = null;
    setTyping(null);
    setLoading(false);
    inputRef.current?.focus();
    armIdle();
    maybeExtractMemories(run, GROUP);
  }

  async function send(u) {
    if (!u || loading) return;
    setAtBottom(true);
    // Pinned now, so switching chats mid-reply can't redirect the answer.
    const conv = convOfMode(chatMode);
    const nm = [...msgs, stamp({ role: 'user', content: u }, conv)];
    setMsgs(nm);
    setLoading(true);
    // Safety: surface crisis resources when self-harm/suicidal ideation appears.
    if (helpKind(u)) post({ role: 'system', kind: 'crisis', topic: helpKind(u) }, conv);
    // Long-term mood tracking (best-effort; only when signed in to the backend).
    const mood = detectMood(u);
    if (mood && apiAuthed()) logMood(mood, { companionId: priv ? priv.id : undefined });
    // Who answers: private → that companion; group → an @mentioned or targeted
    // companion if any, otherwise whoever fits the moment (lib/turn.js).
    let act;
    if (priv) {
      act = [priv];
    } else {
      act = chooseSpeakers({ text: u, awake: active, history: messagesIn(msgs, GROUP), directTo }).map((x) => active.find((c) => c.id === x.id));
    }
    // Reply in turn so each companion can see and react to what the others just
    // said this turn. A per-companion typing indicator keeps it feeling live.
    if (act.length) bumpCloseness(act.map((c) => c.id), 'message');
    stopRef.current = false; careRef.current.now = false;
    streamingRef.current = true;
    let run = [...nm];
    for (const c of act) {
      if (stopRef.current) break;
      const controller = new AbortController();
      abortRef.current = controller;
      let finalText;
      try {
        finalText = await streamReply(c, run, conv, controller.signal);
      } catch (e) { break; } // generation stopped
      run = [...run, stamp({ role: 'assistant', companion: c, content: finalText }, conv)];
      if (autoSpeak && !calmEnabled()) speakAs(finalText, c);
      if (stopRef.current || careRef.current.now) break;   // danger seen: no chorus
    }
    streamingRef.current = false; setMsgs((p) => [...p]);   /* saves, also after a stop */
    abortRef.current = null;
    setTyping(null);
    setLoading(false);
    inputRef.current?.focus();
    armIdle();
    maybeExtractMemories(run, conv);
  }

  function stopGenerating() {
    stopRef.current = true;
    try { abortRef.current?.abort(); } catch (e) { /* ignore */ }
    setTyping(null);
    setLoading(false);
  }

  // Re-roll the most recent companion reply.
  async function regenerateLast() {
    if (loading) return;
    let idx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) { if (msgs[i].role === 'assistant' && msgs[i].conversationId === convOfMode(chatMode)) { idx = i; break; } }
    if (idx < 0) return;
    const comp = comps.find((x) => x.id === msgs[idx].companion?.id) || msgs[idx].companion;
    const history = msgs.slice(0, idx);
    const conv = msgs[idx].conversationId;
    if (msgs[idx].did && !msgs[idx].did.undone) undoAct?.(msgs[idx]);      // what the old reply did goes with it
    setRemoved((r) => addRemoved(r, [msgs[idx].id]));
    setMsgs((p) => p.filter((_, i) => i !== idx));
    stopRef.current = false; setLoading(true); streamingRef.current = true;
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const t = await streamReply(comp, history, conv, controller.signal);
      if (autoSpeak && !calmEnabled()) speakAs(t, comp);
    } catch (e) { /* stopped */ }
    streamingRef.current = false; setMsgs((p) => [...p]);   /* saves, also after a stop */ abortRef.current = null; setTyping(null); setLoading(false);
  }
  return { regenerateLast, send, askRoom, stopGenerating };
}
