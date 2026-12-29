import { useEffect } from 'react';
import { fetchEntitlement } from '../lib/api.js';
import { billingEnabled } from '../config.js';
import { readPhoto, thumbnail } from '../lib/photo.js';
import { convOfMode, modeOfConv, stamp, isDm, dmCompanion } from '../lib/conversations.js';
import { reactToPhoto, PlusRequiredError } from '../lib/ai.js';
import { calmEnabled } from '../lib/comfort.js';
import { speakAs } from '../lib/voice.js';

export function usePhotos({ freshen = async () => {}, setEnt, ent, loading, cloud, authed, onSignIn, setShowPaywall, photoInputRef, setAtBottom, chatMode, msgs, setMsgs, setLoading, priv, directTo, active, bumpCloseness, setTyping, abortRef, profFor, comps, post, autoSpeak, armIdle, showHelp, stopRef, photoFor = { current: null }, hasChat = () => true, onAstray = () => {} }) {
  // Subscription entitlement — gates Photo moments (a Plus perk). Best-effort.
  const loadEnt = async () => { try { setEnt(await fetchEntitlement()); } catch (e) { /* stay free */ } };
  useEffect(() => { loadEnt(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  // Photos require Plus once billing is live; when billing isn't configured
  // (keyless/dev) the feature is open so it stays testable. Server enforces too.
  const photosAllowed = () => !billingEnabled() || ent?.tier === 'plus';

  // Photo moments: the user shares a picture and a companion reacts to it (vision).
  function pickPhoto() {
    if (loading) return;
    if (cloud && !authed) { if (window.confirm('Photos need a free account. Sign in or sign up now?')) onSignIn?.(); return; }
    if (!photosAllowed()) { setShowPaywall(true); return; }
    photoFor.current = convOfMode(chatMode);        // this photo is for this chat, whatever is open when it is chosen
    photoInputRef.current?.click();
  }
  async function onPhotoChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = '';            // allow re-picking the same file
    if (!file) return;
    if (!photosAllowed()) { setShowPaywall(true); return; }
    const to = photoFor.current; photoFor.current = null;
    if (!to || !hasChat(to)) { onAstray(); return; }
    let photo; const before = stopRef.turn;
    try { photo = await readPhoto(file); } catch (err) { return; }
    setAtBottom(true);
    const thumb = await thumbnail(photo.dataUrl);
    if (!hasChat(to)) { onAstray(); return; }
    const conv = to; const mode = modeOfConv(conv);
    const photoMsg = stamp({ role: 'user', kind: 'photo', img: photo.dataUrl, thumb, content: '(shared a photo)' }, conv);
    const base = [...msgs, photoMsg];
    setMsgs((p) => [...p, photoMsg]);              // whatever was said while it was being read stays
    if (stopRef.turn !== before) return;           // something newer is being answered
    setLoading(true);
    // One companion reacts — private partner, the directed one, or someone awake.
    const c = (isDm(conv) ? comps.find((x) => x.id === dmCompanion(conv) && x.status === 'awake') : null) || (isDm(conv) ? null : directTo ? active.find((x) => x.id === directTo) : null) || (isDm(conv) ? null : active[0]);
    if (!c) { setLoading(false); return; }
    bumpCloseness([c.id], 'message');
    setTyping(c);
    const mine = stopRef.turn = (stopRef.turn || 0) + 1, over = () => stopRef.turn !== mine;      // interrupted by something newer
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await freshen(base, conv);
      const t = await reactToPhoto(c, profFor(c, mode), photo.base64, photo.mediaType, comps, mode, base, controller.signal, (care) => showHelp(care, conv));
      if (over()) return;
      post({ role: 'assistant', companion: c, content: t, ts: Date.now() }, conv);
      if (autoSpeak && !calmEnabled()) speakAs(t, c);
    } catch (err) {
      if (err instanceof PlusRequiredError) { loadEnt(); setShowPaywall(true); }
    }
    if (over()) return;
    setTyping(null);
    abortRef.current = null;
    setLoading(false);
    armIdle();
  }
  return { onPhotoChosen, pickPhoto, loadEnt };
}
