import React, { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from 'react';
import { C, COMP_COLORS } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { speakAs, speakAsAsync, stopSpeaking, useSpeechRec } from '../lib/voice.js';
import CallScreen from '../components/CallScreen.jsx';
import { genAmbient, bumpBond } from '../lib/relationships.js';
import { askCompanion, lookAgain, unanswered as notAnswered, lookAtPlan, greetCompanion, proactiveCompanion, ambientThreadAI, extractMemories } from '../lib/ai.js';
import Paywall from '../components/Paywall.jsx';
import { PlanWaiting, setPlanHost } from '../components/usePlanCheck.jsx';
import { useWork } from '../chat/useWork.js';
import { claimsDone, beforeJoining } from '../lib/work.js';
import { can, mayBring } from '../lib/abilities.js';
import { concernIn, notAnEmergency, NOT_EMERGENCY } from '../lib/concern.js';
import { isCheckIn, isFixed, isStill } from '../lib/carewords.js';
import { helpInView } from '../lib/hints.js';
import { placeOf, regionNow } from '../lib/help.js';
import { cleanSegments } from '../lib/summaries.js';
import { settle, sourceOf } from '../lib/memorychange.js';
import { SCHEMA_VERSION, GROUP, LEGACY, dmId, isDm, dmCompanion, convOfMode, modeOfConv, stamp, messagesIn, scopeOf, newId, addRemoved, eraseCompanion, customize, mergeCustom, mergeSessions, mergeSpace, withoutCards, wipedOf, isWiped, sameLife, CLOCKS } from '../lib/conversations.js';
import { SERIOUS, lately } from '../lib/crisis.js';
import { profileFor } from '../lib/context.js';
import { subscribe as onAiStatus, aiPause, isLocalText } from '../lib/aistatus.js';
import { withInteraction } from '../lib/innerlife.js';
import { guarded, keepAge, leavesMark, minorOf } from '../lib/youth.js';
import { atLeast, doubtIn } from '../lib/doubt.js';
import { admit, reveals, offLimits, allowed, learningOn, readable, rulesOf, memoryOn, holdSensitive, forgottenText, fineToKeep, isWithheld, mayMentionPast, isGone } from '../lib/memoryrules.js';
import { forgetMemory, learnedFrom } from '../lib/memorycenter.js';
import { mergeMemories, pendingFollowups, markFollowed, gossipPick, absorbOverheard, rememberDoing } from '../lib/memory.js';
import { isLimited } from '../lib/entitlements.js';
import { ensureIdentity, mayStart } from '../lib/identity.js';
import { genComp } from '../lib/companions.js';
import { forgetGrown, grownOf, mayShow, mergeGrown, observeDoing, observeTalk, skipSigns } from '../lib/develop.js';
import { saidAlready } from '../lib/turn.js';
import { pickSigns } from '../lib/zodiac.js';
import { DISCLOSURE_TEXT, BREAK_TEXT, isAcknowledged, acknowledgeDisclosure, consumeDailyReminder, breakReminderDue } from '../lib/disclosure.js';
import ReportSheet from '../components/ReportSheet.jsx';
import { aiEnabled } from '../config.js';
import { calmEnabled } from '../lib/comfort.js';
import { weatherNow } from '../lib/location.js';
import { parseAction } from '../lib/actions.js';
import { ownDays } from '../lib/checkin.js';
import { mayCarry, weigh } from '../lib/actiongate.js';
import { NEEDS_LOOK } from '../lib/planlook.js';
import { PER_COMPANION } from '../lib/choices.js';
import Avatar from '../components/Avatar.jsx';
import UnlockSheet from '../components/UnlockSheet.jsx';
import { dropOldCopies } from '../lib/storage.js';
import { shareOrDownloadCard, makeProfileCardBlob } from '../lib/card.js';
import { googleConnected, listUpcoming, upcomingLabel } from '../lib/gcal.js';
import WakingUp from './WakingUp.jsx';
import { humanizeAway } from '../chat/format.jsx';
import { DisclosureGate, UnreadNote } from '../chat/notices.jsx';
import ChatHeader from '../chat/ChatHeader.jsx';
import ChatBanners from '../chat/ChatBanners.jsx';
import SearchBar from '../chat/SearchBar.jsx';
import ChatNotes from '../chat/ChatNotes.jsx';
import ChatMenu from '../chat/ChatMenu.jsx';
import HistoryHits from '../chat/HistoryHits.jsx';
import MessageRow from '../chat/MessageRow.jsx';
import TabBar from '../components/TabBar.jsx';
import Composer from '../chat/Composer.jsx';
import DeleteDialog from '../chat/DeleteDialog.jsx';
import { useFocus } from '../chat/useFocus.js';
import { useCall } from '../chat/useCall.js';
import { useNudges } from '../chat/useNudges.js';
import { useInnerLife } from '../chat/useInnerLife.js';
import { useMoments } from '../chat/useMoments.js';
import { usePhotos } from '../chat/usePhotos.js';
import { useStickToBottom } from '../chat/useStickToBottom.js';
import { useReplies } from '../chat/useReplies.js';
import { chatPanel } from '../chat/chatPanel.jsx';
import { arrangeMessages } from '../chat/arrange.js';

// The fixed words in an emergency are built in too, but the AI may be working fine.
const onlyBuiltIn = (m) => !!m?.local && !isFixed(m.content) && !isStill(m.content);

// A safety check can answer after the chat screen was left (W17). Then the screen that is open shows the card, or the
// next one to open. Kept in memory only, never saved, and only shown where that very message is.
let helpHere = null, unseen = null;
export default function Chat({ onRestoring, companions: init, profile: own, trialStart, restored, onPersist, onFresh, onReset, onUpdateProfile, storageWarn, onDismissStorageWarn, cloud, authed, email, onEmail, sync, onSyncAgain, onEraseCopies, incoming, onSignIn, onSignOut, onSignOutAll, onEraseCloud }) {
  const [comps, setComps] = useState(init.map((c) => ensureIdentity({ ...c, status: c.status || 'awake' })));
  // Anyone new, or brought in from another device, gets a lasting identity too.
  useEffect(() => { if (comps.some((c) => ensureIdentity(c) !== c)) setComps((p) => p.map(ensureIdentity)); }, [comps]);
  const [msgs, setMsgs] = useState(restored ? restored.messages || [] : []);
  // What they said about their age, in any chat, counts everywhere (youth.js). `own` is what is
  // saved; this copy is never saved.
  const profile = useMemo(() => guarded(own, msgs), [own, msgs]);
  const liveMsgs = useRef(msgs); liveMsgs.current = msgs;
  // Every message enters the transcript through here, so each one always has a
  // conversation. A companion speaking up on their own talks in their private
  // chat if that's what is open, otherwise in the group. Pass `conv` whenever
  // the destination was decided earlier (replies, calls) or is sensitive.
  const chatModeRef = useRef(null);
  const homeOf = (c) => (c && chatModeRef.current === c.id ? dmId(c.id) : GROUP);
  const post = (msg, conv) => {
    if (msg.why && !bring(msg.why)) return false;
    const to = conv || (msg.role === 'user' && msg.conversationId) || (msg.companion ? homeOf(msg.companion) : convOfMode(chatModeRef.current));
    if (!hasChat(to)) return false;             // deleted meanwhile: it isn't moved somewhere else
    return setMsgs((p) => [...p, stamp(isLocalText(msg.content) ? { ...msg, local: true } : msg, to)]);
  };      // `why`: a companion starting by themselves, which waits while something is serious
  const [loading, setLoading] = useState(false);
  const cloudPause = useSyncExternalStore(onAiStatus, aiPause);   // a spending limit was reached
  const [pauseSeen, setPauseSeen] = useState(null);
  const [typing, setTyping] = useState(null);   // companion currently composing a reply
  const [chatMode, setChatMode] = useState(restored?.chatMode || 'group');
  chatModeRef.current = chatMode;               // always current, even inside timers
  // A private chat ends when its companion is deleted, here or on another device.
  const compsRef = useRef(null); compsRef.current = comps;
  const hasChat = (conv) => !isDm(conv) || compsRef.current.some((c) => c.id === dmCompanion(conv) && c.status !== 'deleted');
  // Something written for a chat that is gone. Kept on screen only, for the person to
  // copy or drop. It is never sent, saved, synced or moved to another chat.
  const [astray, setAstray] = useState(null);
  function leaveChat(id, name) {
    const left = inputRef.current?.take?.(dmId(id)) || draftsRef.current[dmId(id)] || ''; delete draftsRef.current[dmId(id)]; abortRef.current?.abort?.(); photoFor.current = null;
    setAstray({ name: name || comps.find((c) => c.id === id)?.name || 'They', text: left }); setChatMode('group');
  }
  const photoFor = useRef(null), draftsRef = useRef({});     // half-typed words, by chat, while the app is open
  const [wiped, setWiped] = useState(restored?.wiped);                  // chats cleared as a whole: conversation -> up to when
  const [removed, setRemoved] = useState(restored?.removed || []);   // ids another device must not bring back
  const [memRules, setMemRules] = useState(restored?.memoryRules);    // what not to remember (lib/memoryrules.js)
  const [reads, setReads] = useState(restored?.reads || {});   // conversation -> last read ts
  const [searchAll, setSearchAll] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(restored?.autoSpeak || false);
  const [panel, setPanel] = useState(restored ? 'home' : 'first-run');
  // Where the current panel was opened from, so Back returns there ('home' hub
  // vs. the chat) instead of always dropping into the conversation.
  const panelFromHomeRef = useRef(false);
  const openPanel = (k, fromHome = false) => { panelFromHomeRef.current = fromHome; setPanel(k); };
  const goBack = () => setPanel(panelFromHomeRef.current === 'you' ? 'you' : panelFromHomeRef.current ? 'home' : null);
  const [ambient, setAmbient] = useState([]);          // ephemeral "while you were away" thread
  const [bonds, setBonds] = useState(restored?.bonds || {});
  const [voiceCall, setVoiceCall] = useState(restored?.voiceCall !== false);   // call-by-name on by default
  const [pushFreq, setPushFreq] = useState(restored?.pushFrequency || 'daily');
  const [pushSched, setPushSched] = useState(restored?.pushSchedule || null);
  // Per-companion memory: each companion remembers what *they* experienced.
  // Stored as { [companionId]: Memory[] }. Legacy flat arrays migrate to a copy
  // per companion (old memories were effectively shared by everyone).
  const [memStore, setMemStore] = useState(() => {
    const r = restored?.memories;
    if (!r) return {};
    if (Array.isArray(r)) { const o = {}; for (const c of init) o[c.id] = r; return o; }
    return r;
  });
  const memNow = useRef(null);
  const { work, workRef, change: changeWork, actAll, undo: undoAct, confirmHeld, tickTask, remove: forgetIdsOf, summaries, setSummaries, noteOlder, focusProject, setFocusProject, setAbility, setWork } = useWork({ onHelp: (conv) => showHelp({ kind: 'danger+distress' }, conv),  restored, setMsgs, setRemoved, comps, rulesNow: () => memNow.current.memoryRules, msgsRef: liveMsgs, profile });
  memNow.current = { memories: memStore, memoryRules: memRules, removed };
  // Read from what counts now, not from when a reply was started: another device may have changed it since.
  const memOf = (id) => { const { memories, memoryRules: r } = memNow.current; return memoryOn(r) ? (memories[id] || []).filter((m) => allowed(r, m, id)) : []; };   // nothing is used while memory is off
  const starters = useMemo(() => comps.filter(mayStart), [comps]);     // who may speak up on their own
  const active = comps.filter((c) => c.status === 'awake');
  const priv = chatMode !== 'group' ? comps.find((c) => c.id === chatMode) : null;
  const living = comps.filter((c) => c.status !== 'deleted');
  const limited = living.filter((c) => isLimited(c, trialStart));
  const [spacePos, setSpacePos] = useState(restored?.spacePos || {});
  const [ambientAlerts, setAmbientAlerts] = useState(restored?.ambientAlerts !== false);
  const [lore, setLore] = useState(restored?.lore || []);
  const [jokes, setJokes] = useState(restored?.jokes || []);
  const [journal, setJournal] = useState(restored?.journal || []);
  const [goals, setGoals] = useState(restored?.goals || []);
  const [checkins, setCheckins] = useState(ownDays(restored?.checkins) || { streak: 0, last: '', history: [] });
  const [playingVN, setPlayingVN] = useState(null);   // ts of the voice note currently playing
  const [ent, setEnt] = useState(null);               // subscription entitlement (photo gate)
  const [showPaywall, setShowPaywall] = useState(false);
  const photoInputRef = useRef(null);
  const [weather, setWeather] = useState('');
  const [upcoming, setUpcoming] = useState([]);      // Google Calendar events (consented)
  const [gcalAdded, setGcalAdded] = useState({});    // msg ts -> 'ok' | 'err' (action-card one-tap add)
  const [ambientArriving, setAmbientArriving] = useState(false);
  // Coordinator: at most one companion-initiated "emotional beat" (milestone,
  // vulnerability, rupture/repair, birthday/anniversary, curiosity) per open,
  // with a few-minute cooldown — so opening the app never floods with unprompted
  // messages. Call right before posting; if it returns false, skip and retry later.
  const lastBeatRef = useRef(0);
  const claimBeat = () => { if (Date.now() - lastBeatRef.current < 180000) return false; lastBeatRef.current = Date.now(); return true; };

  const didRef = useRef(null);                          // set below, once memories exist
  const { startFocus, focusRef, endFocus, focusUntil, focusBuddy } = useFocus({ init, post, onDone: (id) => didRef.current?.(id, 'focus') });
  const [delErr, setDelErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);  // companion pending delete confirmation
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [atBottom, setAtBottom] = useState(true);
  const [online, setOnline] = useState(typeof navigator === 'undefined' || navigator.onLine !== false);
  const [directTo, setDirectTo] = useState(null);   // in group: aim at one companion
  const [search, setSearch] = useState(null);       // null = closed; string = query
  const [flashIdx, setFlashIdx] = useState(null);   // message briefly highlighted after a jump
  const [unlock, setUnlock] = useState(null);          // { companion, onResult(ok) }
  const [summonCandidate, setSummonCandidate] = useState(null);
  const scrollRef = useRef(null);
  const msgRefs = useRef(new Map());                // msgs index -> rendered row, for jump-to
  const inputRef = useRef(null);   // ChatInput api: { setText, focus, clear }
  const msgsRef = useRef(msgs);
  const idleRef = useRef(null);
  const stopRef = useRef(false);
  const abortRef = useRef(null);
  const memBusyRef = useRef(false);
  const lastMemLenRef = useRef(null);               // per conversation: length at last extraction
  if (!lastMemLenRef.current) { lastMemLenRef.current = {}; for (const m of restored?.messages || []) lastMemLenRef.current[m.conversationId] = (lastMemLenRef.current[m.conversationId] || 0) + 1; }
  const streamingRef = useRef(false);

  // What one companion may know in one kind of chat ('group' | 'private'):
  // their own memories, minus anything private when others can hear.
  const profFor = (c, mode) => profileFor(c, profile, mode, { msgs: msgsRef.current, memories: memOf(c.id), lore, jokes, weather, upcoming, rules: memNow.current.memoryRules, guardOnly: hiddenFrom(c, mode), work: workRef.current, goals, summaries, living: living.map((x) => x.id), focusProject });
  // Private memories that must not come out here. For checking replies on this
  // device only: never part of what the AI is sent.
  const hiddenFrom = (c, mode) => { const may = new Set((memNow.current.memories[c.id] || []).filter((m) => mode !== 'group' || m.scope === 'group').map((m) => m.text)); return [...new Set(Object.values(memNow.current.memories).flat().filter((m) => m?.scope !== 'group' && m?.kind !== 'activity' && !may.has(m?.text)).map((m) => m.text))]; };

  // Find a companion sitting on a past event they haven't followed up on yet,
  // so they can proactively ask how it went. Picks the most recent such event.
  function nextFollowup(candidates) {
    let best = null;
    for (const c of candidates) {
      for (const e of pendingFollowups(memOf(c.id))) {
        if (!best || (e.at || 0) > (best.e.at || 0)) best = { c, e };
      }
    }
    return best ? { comp: best.c, focus: best.e.text, id: best.e.id, isPrivate: best.e.scope !== 'group' } : null;
  }
  const stillKnows = (c, fu) => (fu && memOf(c.id).some((m) => m.id === fu.id) ? fu.focus : '');      // forgotten on another device since: not asked about
  const consumeFollowup = (compId, id) =>
    setMemStore((s) => ({ ...s, [compId]: markFollowed(s[compId] || [], id) }));

  // Closeness grows with time together and never decays (lib/innerlife.js).
  const bumpCloseness = (ids, kind) =>
    setComps((p) => p.map((c) => (ids.includes(c.id) ? { ...c, ...withInteraction(c, kind) } : c)));

  // The companion's AI saw possible danger (lib/care.js). Show where to get help,
  // once for this moment, and let only one companion answer it. Nothing is saved.
  const careRef = useRef({ now: false, at: 0 }), gone = useRef(false);
  useEffect(() => { gone.current = false; const look = () => { const u = unseen; unseen = null; if (u && msgsRef.current.some((m) => m.id === u.care.about)) showHelp(u.care, u.conv); }; helpHere = look; look(); return () => { gone.current = true; if (helpHere === look) helpHere = null; }; }, []);
  // Messages the second safety check gave no answer about: { chat: message }. Only for this moment, never saved.
  const [unread2, setUnread2] = useState({});
  const markUnread = (missing, id, conv) => { if (!gone.current) setUnread2((p) => { if (missing) return { ...p, [conv]: id }; if (!p[conv]) return p; const { [conv]: _, ...rest } = p; return rest; }); };
  // Not beside a card, the danger question or the emergency words: those already say where to turn, and more.
  const notRead = (conv) => { const l = messagesIn(msgs, conv), i = l.findIndex((m) => m.id === unread2[conv]); return i < 0 || l.slice(i).some((m) => m.kind === 'crisis' || (m.role === 'assistant' && (isCheckIn(m.content) || isFixed(m.content)))) ? null : l.findLast((m) => m.role === 'user')?.content || null; };
  function showHelp(care, conv) {
    // A check can answer after this screen was closed, or after the chat was deleted (W17).
    if (gone.current) { if (care.about) { unseen = { care, conv }; helpHere?.(); } return; }
    if (!hasChat(conv)) return;
    careRef.current = { now: true, at: Date.now() };
    setMsgs((p) => {
      if (care.about && !p.some((m) => m.id === care.about)) return p;      // another account or another copy of the chats is open by now
      // Not again for something a recent card already covers; a different danger gets its own.
      const near = messagesIn(p, conv), last = near.map((m) => m.role).lastIndexOf('user'), shown = new Set(near.slice(Math.max(0, Math.min(last, near.length - 8))).filter((m) => m.kind === 'crisis').flatMap((m) => String(m.topic).split('+')));
      const covered = shown.size && care.kind.split('+').every((k) => shown.has(k) || k === 'danger' || k === 'distress');
      // The device already guessed about this very message: one card, with what the AI adds to it.
      const guess = !covered && near.slice(last + 1).findLast((m) => m.kind === 'crisis' && m.sure === false); if (guess) return p.map((m) => (m.id === guess.id ? { ...m, topic: [...new Set([...care.kind.split('+'), ...String(m.topic).split('+')])].join('+') } : m));
      return covered ? p : [...p, stamp({ role: 'system', kind: 'crisis', topic: care.kind, sure: false, ts: Date.now() }, conv)];
    });
  }
  // Written just before the app was closed or lost its connection, and never answered: nobody has judged it. Looked at
  // once when the chats are opened again, and only the card can come of it. What is kept is which message that was, for
  // every unanswered one alike: it says nothing about what was in it.
  useEffect(() => {
    let old = []; try { old = JSON.parse(localStorage.getItem('other_looked_again') || '[]'); } catch (e) { /* none */ }
    const open = [GROUP, ...comps.map((c) => dmId(c.id))].map((conv) => [conv, notAnswered(messagesIn(msgsRef.current, conv))]).filter(([, m]) => m && !old.includes(m.id)).slice(0, 3); if (!open.length) return;
    try { localStorage.setItem('other_looked_again', JSON.stringify([...old, ...open.map(([, m]) => m.id)].slice(-20))); } catch (e) { return; }
    for (const [conv] of open) { const c = isDm(conv) ? comps.find((x) => x.id === dmCompanion(conv)) : active[0]; if (c) lookAgain(c, profFor(c, modeOfConv(conv)), msgsRef.current, modeOfConv(conv)).then((care) => { if (!care) return; if (care.unread) { markUnread(true, care.about, conv); return; } setPanel((k) => { if (k !== 'home') return k; setChatMode(isDm(conv) ? c.id : 'group'); return null; }); showHelp(care, conv); }, () => {}); }      // Home is open first: the card must not wait behind it
  }, []);
  // Their own words go into the chat, so it still counts after the app was closed.
  function notEmergency(card) {
    const newest = notAnEmergency(messagesIn(msgsRef.current, card.conversationId), card.ts);
    if (newest) post({ role: 'user', content: NOT_EMERGENCY }, card.conversationId); else setMsgs((p) => [...p]);
  }
  // After something serious, nobody opens with small talk for six hours.
  const heavy = () => Date.now() - careRef.current.at < SERIOUS || lately(msgsRef.current);
  // Reminders the person set still come, but not in the middle of an emergency.
  const tense = () => [GROUP, ...comps.map((c) => dmId(c.id))].some((x) => ['now', 'near'].includes(concernIn(messagesIn(msgsRef.current, x))?.level));
  const bring = (k) => mayBring(workRef.current, k) && (k === 'reminders' ? !tense() : !heavy());
  // A companion starting by themselves never unlocks a reply that is being written.
  const bg = { setLoading: (v) => { if (!streamingRef.current) setLoading(v); }, setTyping: (v) => { if (!streamingRef.current) setTyping(v); } };

  // Hear first what was changed on another device, such as a memory forgotten there (T1). A moment at
  // most, and never while someone may be in danger: then the answer comes first.
  const usedCopy = useRef(incoming);
  async function freshen(history, conv) {
    if (!onFresh || !cloud || !authed) return;
    if (history) { const l = messagesIn(history, conv); if (['now', 'near'].includes(concernIn(l)?.level) || atLeast(doubtIn(l), 'ask')) return; }
    const before = usedCopy.current; if (!(await onFresh())) return;
    for (let i = 0; i < 20 && usedCopy.current === before; i++) await new Promise((r) => setTimeout(r, 15));      // until this screen has taken it over
    await new Promise((r) => setTimeout(r, 15));
  }
  // Get one companion's reply and put it in the chat. The typing indicator stays
  // until the whole reply has been checked (lib/replygate.js). Returns the final text.
  // `after`: where this turn's answers start in `history`. In the group, one that only repeats them isn't shown.
  async function streamReply(c, history, conv, signal, { after = null } = {}) {
    const mode = modeOfConv(conv), sid = newId();
    setTyping(c);
    let raw;
    try {
      await freshen(history, conv); if (signal?.aborted) throw Object.assign(new Error('stopped'), { name: 'AbortError' });
      for (let once = 0; ; once++) {
        const view = profFor(c, mode), who = { id: c.id, mode }; raw = await askCompanion(c, view, history, comps, mode, signal, (care) => showHelp(care, conv), (missing, id) => markUnread(missing, id, conv));
        // Forgotten or limited elsewhere while this was being written, and the reply says it: asked again, once.
        const now = memOf(c.id), lost = (view.memories || []).filter((m) => m?.text && !now.some((x) => x.text === m.text)), rules = memNow.current.memoryRules;
        if (once || !lost.length || isFixed(raw) || isCheckIn(raw) || !(lost.some((m) => reveals(m.text, raw)) || offLimits(rules, raw, who))) break;
      }
    }
    catch (e) { setTyping(null); throw e; }            // stopped: nothing was shown, nothing was done
    if (!hasChat(conv)) { setTyping(null); throw new Error('that chat has ended'); }      // deleted while they were writing
    const asked = parseAction(raw);
    // Whatever it wants to write down is read by a second AI first, with what was really asked for
    // (lib/planlook.js). Four at most; more than that are asked about like one that couldn't be read.
    const fresh = asked.actions.filter((a) => NEEDS_LOOK.has(a.type)), news = fresh.slice(0, 4), looks = new Map(fresh.slice(4).map((a) => [a, 'ask'])); if (news.length) { const view = profFor(c, mode); await Promise.all(news.map(async (a) => looks.set(a, await lookAtPlan(a, { comp: c, profile: view, msgs: history, mode, signal })))); if (signal?.aborted) { setTyping(null); throw Object.assign(new Error('stopped'), { name: 'AbortError' }); } if (!hasChat(conv)) { setTyping(null); throw new Error('that chat has ended'); } }
    // While it asks whether anyone is in danger, nothing is written down without a yes (R19-3).
    if (isCheckIn(asked.clean || raw) || isFixed(asked.clean || raw)) for (const a of fresh) if (looks.get(a) !== 'no') looks.set(a, 'ask');
    if (after !== null && conv === GROUP && !asked.actions.length && !isFixed(raw) && !isCheckIn(raw) && saidAlready(asked.clean || raw, history.slice(after).filter((m) => m.role === 'assistant').map((m) => m.content))) { setTyping(null); return ''; }
    const finalText = asked.clean || raw, w = workRef.current, minor = minorOf(profile), clear = (a, words, here) => weigh(mayCarry(words, here, { risk: a.risk ?? null, minor }), looks.get(a) ?? null, words, here);
    const focus = asked.actions.find((a) => a.type === 'focus'), cal = asked.actions.find((a) => a.type === 'calendar'), here = messagesIn(msgsRef.current, conv), mayFocus = focus && can(w, 'focus') && clear(focus, focus.text || 'focus', here) === 'ok', calSays = cal && [cal.title, cal.notes, cal.location].filter(Boolean).join('. '), mayCal = cal && can(w, 'calendar') && fineToKeep(calSays) && ['ok', 'ask'].includes(clear(cal, calSays, here));      // the entry itself is only made when they press the button on its card
    if (mayFocus) startFocus(focus.minutes, c, { about: focus.text, conv });
    const { did, short } = actAll(asked, c, conv, sid, looks);                        // only what really changed
    // A plan the second AI refuses could hurt someone: where to turn, not only a plan that isn't made.
    if ([...looks.values()].includes('no')) showHelp({ kind: 'danger+distress' }, conv);
    const nothing = short || (focus && !mayFocus) || (cal && !mayCal) || (!asked.actions.length && claimsDone(finalText));
    const extra = { ...(did.length ? { did } : {}), ...(nothing ? { nothing: did.length ? 'some' : true } : {}), ...(mayCal ? { action: cal } : {}) };
    setTyping(null);
    post({ id: sid, role: 'assistant', companion: c, content: finalText, ts: Date.now(), ...extra, ...(isLocalText(raw) ? { local: true } : {}) }, conv);
    return finalText;
  }
  const { startCall, startGroupCall, callParty, callState, callTranscript, callMuted, callSpeakingId, toggleCallMute, endCall } = useCall({ onDone: (id) => didRef.current?.(id, 'call'), active, post, bumpCloseness, streamReply, msgsRef, careRef, hasChat });

  // After enough new turns, extract long-term memories from recent history and
  // file them under the companion(s) who were present: the one companion in a
  // private chat, or every awake companion in a group chat (they all heard it).
  // Throttled + best-effort + non-blocking.
  // Reads one conversation only, and labels what it learns with that scope.
  // What the person said not to remember is left out before anything is sent,
  // and checked again on what comes back.
  async function maybeExtractMemories(all, conv) {
    if (!aiEnabled() || memBusyRef.current) return;
    const total = messagesIn(all, conv).length;
    if (total - (lastMemLenRef.current[conv] || 0) < 6) return;
    const before = rulesOf(memNow.current.memoryRules), history = readable(before, conv, messagesIn(all, conv));
    if (history.filter((m) => m.role === 'user').length < 2) return;
    const targets = isDm(conv) ? [dmCompanion(conv)] : active.map((c) => c.id);
    const scope = scopeOf(history.slice(-30));
    if (!targets.length) return;
    memBusyRef.current = true;
    lastMemLenRef.current[conv] = total;
    try {
      const found = (await extractMemories(profile, history)).map((m) => sourceOf({ ...m, scope, conversationId: conv, ts: Date.now() }, history.slice(-30)));
      const rules = rulesOf(memNow.current.memoryRules);
      if (rules.since !== before.since || !learningOn(rules, conv)) found.length = 0;   // something was forgotten meanwhile
      if (found.length) changeMemories((s) => {
        const known = settle(s, found, targets), held = holdSensitive(known.memoryRules, known.keep, targets), memories = { ...known.memories };   // changes, contradictions, then sensitive things
        
        for (const id of targets) memories[id] = mergeMemories(memories[id] || [], admit(held.rules, held.keep, id));
        return { ...s, memories, memoryRules: s.memoryRules || held.rules.pending.length || held.rules.blocks.length ? held.rules : s.memoryRules };
      });
    } catch (e) { /* best-effort */ }
    memBusyRef.current = false;
  }
  // Every change to memories goes through here, so the rules, the memories and
  // the list of removed ids always move together.
  const changeMemories = (fn) => {
    const n = fn(memNow.current); memNow.current = n;
    setMemStore(n.memories); setMemRules(n.memoryRules); setRemoved(n.removed || []);
  };
  // What companions wrote about something forgotten, or about danger, goes too, here
  // and whenever another device brings a copy back. The person's own words never do.
  useEffect(() => {
    const r = memRules, ok = (x) => !forgottenText(r, x?.text) && fineToKeep(x?.text), bad = (l) => (l || []).some((x) => !ok(x));
    if (comps.some((c) => bad(c.journal) || bad(c.growth) || (c.shift && !ok(c.shift)))) setComps((p) => p.map((c) => (bad(c.journal) || bad(c.growth) || (c.shift && !ok(c.shift)) ? { ...c, journal: (c.journal || []).filter(ok), growth: (c.growth || []).filter(ok), shift: c.shift && ok(c.shift) ? c.shift : undefined } : c)));
    if (bad(lore)) setLore((l) => l.filter(ok));
    if (bad(jokes)) setJokes((l) => l.filter(ok));
  }, [memRules, comps, lore, jokes]);
  // So does a liking that came from what is to be forgotten.
  useEffect(() => { const up = comps.map((c) => forgetGrown(c, memRules, msgs)); if (up.some(Boolean)) setComps((p) => p.map((c) => { const u = forgetGrown(c, memRules, msgs); return u ? customize(c, u) : c; })); }, [memRules, comps]);
  // Notes of a chat go with the messages they were made from.
  useEffect(() => { if (!summaries?.length) return; const next = cleanSegments(summaries, { removed, rules: memRules, msgs }); if (next !== summaries) setSummaries(next); }, [memRules, removed, summaries, msgs]);
  const didTogether = (id, what) => changeMemories((s) => (memoryOn(s.memoryRules) ? { ...s, memories: { ...s.memories, [id]: rememberDoing(s.memories[id], what) } } : s));
  didRef.current = (id, what) => { didTogether(id, what); if (memoryOn(memNow.current.memoryRules)) setComps((p) => p.map((c) => (c.id === id ? observeDoing(c, what) : c))); };
  // "Don't remember this", on one message.
  function skipMemory(m) {
    const found = learnedFrom(memStore, comps, m);
    if (!window.confirm(`Don’t remember this message? Companions still see it in the chat, but won’t learn from it.${found.length ? `\n\nThey’ll also forget:\n${found.map((g) => `• ${g.text}`).join('\n')}` : ''}`)) return;
    setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, noMemory: true } : x)));
    setComps((p) => p.map((c) => { const up = m.role === 'user' && skipSigns(c, m.content, m.ts); return up ? customize(c, up) : c; }));
    if (found.length) changeMemories((s) => found.reduce((acc, g) => forgetMemory(acc, g), s));
  }
  // Companions develop slowly with what comes up again and again (lib/develop.js). Only which
  // subject and which day is kept, and nothing while remembering is off.
  const onTalk = (ids, text, conv) => { if (learningOn(memNow.current.memoryRules, conv)) setComps((p) => p.map((c) => (ids.includes(c.id) ? observeTalk(c, mayMentionPast(memNow.current.memoryRules, text, { id: c.id, mode: 'private' }) ? text : '', conv === GROUP ? 'group' : 'private') : c))); };
  const liking = (c) => (memoryOn(memNow.current.memoryRules) ? grownOf(c, 'group').picked.map((x) => x.what).filter((x) => mayShow(memNow.current.memoryRules, x, { id: c.id, mode: 'group' })) : []);
  const [hintSeen, setHintSeen] = useState(() => { try { return localStorage.getItem('other_hint_seen') === '1'; } catch (e) { return false; } });
  const dismissHint = () => { setHintSeen(true); try { localStorage.setItem('other_hint_seen', '1'); } catch (e) { /* ignore */ } };

  const handleVoice = useCallback((t, from) => {
    if (from && !hasChat(from)) { setAstray((a) => a || { name: 'They', text: t }); return; }
    const lo = t.toLowerCase();
    const f = active.find((c) => lo.includes(c.name.toLowerCase()));
    if (f) { setChatMode(f.id); setShowMenu(false); }
    else if (t.trim()) { inputRef.current?.setText(t, from); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [active]);
  const { listening, startListening } = useSpeechRec(handleVoice, () => convOfMode(chatModeRef.current));

  useEffect(() => {
    (async () => {
      // Companions catching up with each other while you were away — generated
      // by Claude when AI is on (falls back to templates), ephemeral, and nudges
      // their bond. Runs without blocking the greeting/disclosure below.
      (async () => {
        const arriving = Math.random() < 0.5;
        let res = null;
        try { res = await ambientThreadAI(comps, profile, bonds, arriving); } catch (e) { /* fall back */ }
        if (!res) res = genAmbient(comps, bonds);
        else setAmbientArriving(arriving);
        if (res) {
          setAmbient(res.thread.map((m) => ({ role: 'assistant', companion: m.from, content: m.text, isAmbient: true })));
          setBonds((b) => bumpBond(b, res.pair[0], res.pair[1]));
        }
        // Gossip: while catching up, companions trade an impression of you, so
        // one can come to know something you only told another. Impressions
        // only (personality/preferences) — never private facts.
        const awakeG = comps.filter((c) => c.status === 'awake');
        if (awakeG.length >= 2 && memoryOn(memNow.current.memoryRules) && Math.random() < 0.5) {
          const a = awakeG[Math.floor(Math.random() * awakeG.length)];
          let b = awakeG[Math.floor(Math.random() * awakeG.length)];
          if (b.id === a.id) b = awakeG[(awakeG.indexOf(a) + 1) % awakeG.length];
          setMemStore((s) => {
            const next = { ...s };
            const ga = gossipPick(s[a.id] || []); if (ga && allowed(memNow.current.memoryRules, { text: ga.text }, b.id)) next[b.id] = absorbOverheard(s[b.id] || [], ga, a.name);
            const gb = gossipPick(s[b.id] || []); if (gb && allowed(memNow.current.memoryRules, { text: gb.text }, a.id)) next[a.id] = absorbOverheard(s[a.id] || [], gb, b.name);
            return next;
          });
        }
      })();
      // In-chat AI reminder: shown at most once per calendar day (the one-time
      // acknowledgment gate covers the very first day).
      const disc = { role: 'system', kind: 'disclosure', content: DISCLOSURE_TEXT };
      const showDaily = isAcknowledged() && consumeDailyReminder();
      if (restored) {
        if (showDaily) post(disc);
        // Returning after a while? A companion welcomes you back, unprompted.
        const lastTs = Math.max(0, ...((restored.messages || []).map((m) => m.ts || 0)));
        const awayMs = lastTs ? Date.now() - lastTs : 0;
        const awake = comps.filter((c) => c.status === 'awake' && mayStart(c) && bring('welcome'));
        if (awake.length && awayMs > 2 * 60 * 60 * 1000) {
          // Prefer a companion who has something to follow up on (a past event).
          const fu = nextFollowup(awake);
          const c = fu ? fu.comp : awake[Math.floor(Math.random() * awake.length)];
          bg.setTyping(c); bg.setLoading(true);
          try {
            // A follow-up on something told in confidence happens in private.
            const conv = fu?.isPrivate ? dmId(c.id) : homeOf(c); const mode = modeOfConv(conv); await freshen();
            const t = await proactiveCompanion(c, profFor(c, mode), mode, comps, restored.messages || [], 'return', humanizeAway(awayMs), stillKnows(c, fu));
            const put = post({ role: 'assistant', companion: c, content: t, why: 'welcome', ts: Date.now() }, conv);
            if (put !== false && fu) consumeFollowup(c.id, fu.id);
            if (put !== false && autoSpeak && !calmEnabled()) speakAs(t, c);
          } catch (e) { /* ignore */ }
          bg.setTyping(null); bg.setLoading(false);
        }
        armIdle();
        return;
      }
      setMsgs(showDaily ? [disc] : []);
      await greet();
      armIdle();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  const loadingRef = useRef(false);
  useEffect(() => { msgsRef.current = msgs; }, [msgs]);
  useEffect(() => { loadingRef.current = loading; }, [loading]);
  useEffect(() => () => clearTimeout(idleRef.current), []);

  useNudges({ freshen, loadingRef, focusRef, comps, profile, post, setTyping: bg.setTyping, setLoading: bg.setLoading, homeOf, profFor, msgsRef, autoSpeak, upcoming, chatMode, work, may: bring, rulesNow: () => memNow.current.memoryRules });

  // Best-effort local weather (on-device coords -> Open-Meteo) for grounding.
  useEffect(() => {
    let alive = true;
    (async () => { try { const w = await weatherNow(); if (alive && w) setWeather(w); } catch (e) { /* ignore */ } })();
    // Upcoming Google Calendar events (only if connected + sharing enabled).
    (async () => {
      try {
        if (!googleConnected()) return;
        const ev = await listUpcoming();
        if (alive && ev.length) setUpcoming(ev.map((e) => ({ ...e, label: upcomingLabel(e) })));
      } catch (e) { /* ignore */ }
    })();
    return () => { alive = false; };
  }, []);

  useInnerLife({ freshen, may: bring, comps, restored, setComps, profile, lore, setLore, jokes, setJokes, post, homeOf, profFor, autoSpeak, didTogether: (id, what) => didRef.current?.(id, what), rulesNow: () => memNow.current.memoryRules });

  const { logCheckin, answerCheckin, acceptRename, declineRename } = useMoments({ may: bring, loadingRef, comps: starters, allComps: comps, claimBeat, profile, setComps, post, msgsRef, msgs, setMsgs, focusRef, memOf, restored, goals, checkins, setCheckins, setGoals });

  const { onPhotoChosen, pickPhoto, loadEnt } = usePhotos({ freshen, photoFor, hasChat, onAstray: () => setAstray((a) => a || { name: 'They', text: '' }), setEnt, ent, loading, cloud, authed, onSignIn, setShowPaywall, photoInputRef, setAtBottom, chatMode, msgs, setMsgs, setLoading, priv, directTo, active, bumpCloseness, setTyping, abortRef, profFor, comps, post, autoSpeak, armIdle, showHelp, stopRef });

  // Play (or stop) a companion voice note aloud. Only one plays at a time.
  async function playVoiceNote(m) {
    if (playingVN === m.ts) { stopSpeaking(); setPlayingVN(null); return; }
    stopSpeaking();
    setPlayingVN(m.ts);
    try { await speakAsAsync(m.content, m.companion); } catch (e) { /* ignore */ }
    setPlayingVN((cur) => (cur === m.ts ? null : cur));
  }

  // Companion-initiated "unprompted thought" after a few minutes of quiet.
  // Re-armed on each send; fires once per idle stretch.
  function armIdle() {
    clearTimeout(idleRef.current);
    idleRef.current = setTimeout(async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (loadingRef.current) return;
      if (focusRef.current && Date.now() < focusRef.current) return; // quiet during focus
      const awake = comps.filter((c) => c.status === 'awake' && mayStart(c) && bring('thoughts'));
      if (!awake.length) return;
      const fu = nextFollowup(awake);
      const c = fu ? fu.comp : awake[Math.floor(Math.random() * awake.length)];
      bg.setTyping(c); bg.setLoading(true);
      try {
        const conv = fu?.isPrivate ? dmId(c.id) : homeOf(c); const mode = modeOfConv(conv); await freshen();
        const t = await proactiveCompanion(c, profFor(c, mode), mode, comps, msgsRef.current, 'idle', '', stillKnows(c, fu));
        const put = post({ role: 'assistant', companion: c, content: t, why: 'thoughts', ts: Date.now() }, conv);
        if (put !== false && fu) consumeFollowup(c.id, fu.id);
        if (put !== false && autoSpeak && !calmEnabled()) speakAs(t, c);
      } catch (e) { /* ignore */ }
      bg.setTyping(null); bg.setLoading(false);
    }, 4 * 60 * 1000);
  }

  // One-time AI-disclosure acknowledgment (ToS §13). Shown as a blocking gate
  // the very first time, after the user accepted the Terms + Privacy on Welcome.
  const [needsAck, setNeedsAck] = useState(() => !isAcknowledged());
  const ackDisclosure = () => { acknowledgeDisclosure(); setNeedsAck(false); };

  // Minors only: a "take a break" reminder every 3 hours of continuous use, and
  // that companions are AI (California SB 243). First check starts the clock.
  useEffect(() => {
    if (profile?.ageGroup !== 'under18') return;
    const fire = () => { if (breakReminderDue()) post({ role: 'system', kind: 'break', content: BREAK_TEXT }); };
    fire();
    const iv = setInterval(fire, 5 * 60 * 1000);
    return () => clearInterval(iv);
  }, [profile?.ageGroup]);

  const { onScroll, scrollToBottom, atBottomRef } = useStickToBottom({ atBottom, scrollRef, msgs, loading, note: unread2, setAtBottom, panel });

  function copyMsg(m, i) {
    const text = `"${m.content}" — ${m.companion?.name || 'a companion'}, an AI companion in Other by Extratac LLC`;
    try { navigator.clipboard?.writeText(text); } catch (e) { /* no clipboard */ }
    setCopiedIdx(i);
    setTimeout(() => setCopiedIdx((x) => (x === i ? null : x)), 1500);
  }

  // Photos: keep only the tiny thumbnail in the saved session (the full-res
  // data URL would blow the localStorage budget after a few shares).
  const buildPersistState = () => ({
    companions: comps, messages: withoutCards(msgs).map((m) => (m.kind === 'photo' ? { ...m, img: m.thumb || undefined } : m)),
    chatMode, autoSpeak, trialStart, bonds, voiceCall, pushFrequency: pushFreq, pushSchedule: pushSched,
    memories: memStore, spacePos, ambientAlerts, lore, jokes, journal, goals, checkins, reads, removed, ...(wiped ? { wiped } : {}), memoryRules: memRules, ...(work ? { work } : {}), ...(summaries?.length ? { summaries } : {}), schema: SCHEMA_VERSION,
  });
  useEffect(() => {
    // Also while a reply is on its way: what was just said mustn't be lost if the app closes.
    onPersist?.(buildPersistState());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps, msgs, chatMode, autoSpeak, bonds, voiceCall, pushFreq, pushSched, memStore, spacePos, ambientAlerts, lore, jokes, journal, goals, checkins, reads, removed, wiped, memRules, work, summaries]);

  // Mark the open conversation read, and find private chats with something new —
  // needed now that a companion can write to you where you aren't looking.
  useEffect(() => {
    if (panel) return;
    const conv = convOfMode(chatMode);
    const last = msgs.reduce((t, m) => (m.conversationId === conv ? Math.max(t, m.ts || 0) : t), 0);
    setReads((r) => ((r[conv] || 0) >= last ? r : { ...r, [conv]: last }));
  }, [msgs, chatMode, panel]);
  const unread = (id) => msgs.some((m) => m.conversationId === dmId(id) && m.role === 'assistant' && (m.ts || 0) > (reads[dmId(id)] || 0));

  // Another device saved something: fold it into the open chat. Only what this
  // screen lacks is added, so nothing being typed or streamed is disturbed.
  // One that came before this screen opened is already in what the screen started from.
  // Used again it would undo later choices, or put one account's chats into another's.
  useEffect(() => {
    if (!incoming || incoming === usedCopy.current) return;
    usedCopy.current = incoming; if (!sameLife(incoming, { companions: comps })) return;
    const m = mergeSessions({ ...buildPersistState(), messages: withoutCards(msgsRef.current) }, incoming);
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const known = new Set(msgsRef.current.map((x) => x.id)), keep = new Set(m.messages.map((x) => x.id));
    if (m.messages.some((x) => !known.has(x.id)) || withoutCards(msgsRef.current).some((x) => !keep.has(x.id)) || m.messages.some((x) => { const y = msgsRef.current.find((k) => k.id === x.id); return y && (x.sharedAt || 0) !== (y.sharedAt || 0); }) || m.messages.some((x) => x.noMemory && msgsRef.current.some((y) => y.id === x.id && !y.noMemory))) {
      setMsgs((p) => [...mergeSessions({ messages: p, removed: m.removed, wiped: m.wiped, companions: m.companions }, { messages: m.messages }).messages, ...p.filter((x) => x.kind === 'crisis')].sort((a, b) => (a.ts || 0) - (b.ts || 0)));   // cards stay on this screen
    }
    if (!same(m.companions.map((c) => [c.id, c.status === 'deleted']), comps.map((c) => [c.id, c.status === 'deleted']))) {
      setComps((p) => m.companions.map((c) => (c.status !== 'deleted' && p.find((x) => x.id === c.id)) || c));
      // Open on someone who was deleted elsewhere: the group is shown, but nothing that was
      // being written, said or sent to them goes along (see `astray`).
      if (chatMode !== 'group' && !m.companions.some((c) => c.id === chatMode && c.status !== 'deleted')) leaveChat(chatMode, m.companions.find((c) => c.id === chatMode)?.name);
    }
    if (callParty?.comps?.some((c) => m.companions.find((x) => x.id === c.id)?.status === 'deleted')) endCall();
    // Choices made on another device. App already settled whose counts (lib/choices.js).
    setComps((p) => { let diff = false; const next = p.map((c) => { const o = incoming.companions?.find((x) => x.id === c.id); if (!o || o.status === 'deleted' || c.status === 'deleted') return c; const up = {}; for (const k of [...PER_COMPANION, 'adopted']) if (o[k] !== undefined && !same(o[k], c[k])) up[k] = o[k]; const g = mergeGrown(c, c, o), grew = g !== c && ['dev', 'self', 'selfWas', 'growth', 'shift'].some((k) => !same(g[k], c[k])); if (!Object.keys(up).length && !grew) return c; diff = true; return { ...(grew ? g : c), ...up }; }); return diff ? next : p; });
    for (const [k, v, set] of [['autoSpeak', autoSpeak, setAutoSpeak], ['voiceCall', voiceCall, setVoiceCall], ['pushFrequency', pushFreq, setPushFreq], ['pushSchedule', pushSched, setPushSched], ['ambientAlerts', ambientAlerts, setAmbientAlerts], ['lore', lore, setLore], ['jokes', jokes, setJokes], ['bonds', bonds, setBonds], ['reads', reads, setReads]]) if (incoming[k] !== undefined && !same(incoming[k], v)) set(k === 'reads' ? (r) => ({ ...incoming.reads, ...Object.fromEntries(Object.entries(r).map(([c, t]) => [c, Math.max(t, incoming.reads[c] || 0)])) }) : incoming[k]);
    // Looks, colors and the room, when the other device's choice is the later one.
    if (m.companions.some((c) => c.status !== 'deleted' && !same(c.customized, comps.find((x) => x.id === c.id)?.customized))) setComps((p) => p.map((c) => { const o = m.companions.find((x) => x.id === c.id); return c.status === 'deleted' || !o || o.status === 'deleted' ? c : mergeCustom(c, o); }));
    if (m.spacePos && !same(m.spacePos, spacePos)) setSpacePos((p) => mergeSpace(p, m.spacePos));
    if (!same(m.memories, memStore)) setMemStore(m.memories);
    if (!same(m.memoryRules, memRules)) setMemRules(m.memoryRules);
    if (!same(m.removed, removed)) setRemoved(m.removed);
    if (!same(m.wiped, wiped)) { setWiped(m.wiped); dropOldCopies((x) => isWiped(m.wiped, x), { keepOriginal: true }).catch(() => {}); }
    if (m.journal && !same(m.journal, journal)) setJournal(m.journal);
    if (m.checkins && !same(m.checkins, checkins)) setCheckins(m.checkins);
    // Deleted on another device: gone from this one's older store as well.
    const fresh = m.removed.filter((x) => !removed.includes(x)); if (fresh.length) { const g = isGone(fresh); dropOldCopies((x) => g.has(x.id), { keepOriginal: true }).catch(() => {}); }
    if (m.work && !same(m.work, work)) setWork(m.work);
    if (m.goals && !same(m.goals, goals)) setGoals(m.goals);
    if (m.summaries && !same(m.summaries, summaries)) setSummaries(m.summaries);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  async function greet() {
    bg.setLoading(true);
    const cc = priv ? [priv] : active;
    for (const c of cc) {
      const t = await greetCompanion(c, profFor(c, priv ? 'private' : 'group'), priv ? 'private' : 'group', comps);
      post({ role: 'assistant', companion: c, content: t, ts: Date.now() });
      if (autoSpeak && !calmEnabled()) speakAs(t, c);
    }
    bg.setLoading(false);
  }

  const { regenerateLast, send, askRoom, stopGenerating } = useReplies({ hasChat, onAstray: (text) => setAstray({ name: 'They', text }), loading, active, setAtBottom, msgs, setMsgs, setLoading, post, bumpCloseness, stopRef, streamingRef, profile, abortRef, streamReply, autoSpeak, setTyping, inputRef, armIdle, maybeExtractMemories: (all, conv) => { maybeExtractMemories(all, conv).finally(() => noteOlder(conv)); }, chatMode, priv, directTo, comps, setRemoved, undoAct, careRef, liking, onTalk });

  // "Talk about it", from a project: to everyone if they all know it, otherwise in
  // private with someone who does.
  function talkAbout(p) {
    const awake = living.filter((c) => c.status === 'awake'), all = p.with === 'all' || living.every((c) => p.with.includes(c.id)), one = awake.find((c) => p.with !== 'all' && p.with.includes(c.id));
    if (!all && !one) return false;
    setChatMode(all ? 'group' : one.id); setFocusProject(p.id); setPanel(null); return true;
  }

  function togSleep(id) {
    const c = comps.find((x) => x.id === id);
    const waking = c && c.status === 'sleeping';
    setComps((p) => p.map((x) => (x.id === id ? { ...x, status: x.status === 'awake' ? 'sleeping' : 'awake', ...(waking && x.dream ? { dream: { ...x.dream, told: true } } : {}) } : x)));
    // On waking, a companion may recount the dream they were just having.
    if (waking && c.dream && !c.dream.told && Date.now() - c.dream.ts < 24 * 60 * 60 * 1000 && Math.random() < 0.7) {
      const intro = ['mmm… I just had the strangest dream.', 'oh — I was dreaming. weird one.', '*blinks awake* ...I dreamt something just now.'][Math.floor(Math.random() * 3)];
      post({ role: 'assistant', companion: c, content: `${intro} ${c.dream.text}`, ts: Date.now() });
    }
    if (chatMode === id) setChatMode('group');
    setShowMenu(false);
  }

  function delComp(id) {
    setShowMenu(false);
    setConfirmDel(comps.find((c) => c.id === id) || null);
  }

  async function doDelete() {
    const dl = confirmDel;
    if (!dl) return;
    setDelErr('');
    // Older copies on this device go first; if they can't, say so and stop.
    try { await dropOldCopies((m) => m.conversationId === dmId(dl.id) || m.companionId === dl.id || m.companion?.id === dl.id); }
    catch (e) { setDelErr('Some stored messages couldn’t be erased, so nothing was deleted. Close other tabs with Other open and try again.'); return; }
    onEraseCopies?.();
    const next = eraseCompanion({ ...buildPersistState(), messages: msgsRef.current }, dl.id);
    if (next.memoryRules) setMemRules(next.memoryRules);
    if (next.work) setWork(next.work);
    if (next.summaries) setSummaries(next.summaries);
    setComps(next.companions); setMemStore(next.memories); setBonds(next.bonds);
    setMsgs((p) => eraseCompanion({ messages: p }, dl.id).messages);
    setAmbient([]);
    inputRef.current?.take?.(dmId(dl.id)); delete draftsRef.current[dmId(dl.id)];               // a draft to them goes too
    if (chatMode === dl.id) setChatMode('group');
    setConfirmDel(null);
    // A plain acknowledgment. No grief, no guilt (docs/OWNER_DECISIONS.md).
    const c = next.companions.find((x) => x.status === 'awake');
    if (c) post({ role: 'assistant', companion: c, content: `Okay, ${dl.name} is no longer in the group.` }, GROUP);
  }

  // Delete chosen messages here and, through `removed`, on every synced device.
  // The device archive goes first: if that fails, nothing is deleted.
  const [reporting, setReporting] = useState(null);
  const AGE_STAYS = '\n\nWhat was said here about your age is deleted too, but the rules for under 18 stay. Other keeps a small note that says only that: not your words, and not who you told. You can see it in Settings.';
  async function removeMessages(gone, question, done) {
    const ids = msgsRef.current.filter(gone).map((m) => m.id);
    const old = msgsRef.current.some((m) => gone(m) && String(m.id).startsWith('l_'));
    if (!window.confirm(`${question}${leavesMark(msgsRef.current.filter(gone), msgsRef.current) ? AGE_STAYS : ''}${old ? '\n\nThe locked backup from before the last big update may keep a copy until that backup is removed. Companions never see it.' : ''}`)) return;
    try { await dropOldCopies(gone, { keepOriginal: true }); }
    catch (e) { window.alert('Some stored messages couldn’t be erased, so nothing was deleted. Close other tabs with Other open and try again.'); return; }
    setRemoved((r) => addRemoved(r, ids));
    done?.(); setMsgs((p) => keepAge(p, p.filter((m) => !gone(m))));      // the rules for under 18 stay (youth.js)
  }
  const removeOne = (m) => removeMessages((x) => x.id === m.id, 'Delete this message? It goes from this chat and your synced copy. Deleting a message isn’t the same as forgetting: what companions already remember stays until you remove it in Memories.');
  function clearChat() {
    setShowMenu(false);
    const conv = convOfMode(chatMode);
    removeMessages((m) => m.conversationId === conv, `Delete every message in ${priv ? `your private chat with ${priv.name}` : 'the group chat'}? It can’t be undone. On your other devices it is deleted too, also what they hadn’t synced yet. What companions already remember stays until you remove it in Memories.`, () => { const upTo = msgsRef.current.reduce((t, m) => (m.conversationId === conv ? Math.max(t, m.ts || 0) : t), 1); setWiped((w) => wipedOf(w, { [conv]: upTo - CLOCKS })); setSummaries((s) => s?.filter((x) => x.conv !== conv)); });
  }

  function markPurchased(id) {
    setComps((p) => p.map((c) => (c.id === id ? { ...c, purchased: true } : c)));
    const c = comps.find((x) => x.id === id);
    const others = comps.filter((o) => o.id !== id && o.status === 'awake');
    if (c && others.length) post({ role: 'assistant', companion: others[0], content: `${c.name} is staying for good. honestly? wouldn't be the same without ${c.pronouns.split('/')[1] || 'them'}.` });
  }

  async function addCompanion(fresh) {
    // They only know the group from here on — not what was said before them.
    const c = { ...fresh, joinedAt: Date.now() };
    // What "everyone" knew stays with the ones who were here (lib/work.js).
    if (workRef.current) setWork(beforeJoining(workRef.current, living.map((x) => x.id)));
    setComps((p) => [...p, c]);
    const t = await greetCompanion(c, profFor(c, 'group'), 'group', [...comps, c]);
    post({ role: 'assistant', companion: c, content: t }, GROUP);
  }

  function summon() {
    setShowMenu(false);
    if (living.length >= 3) return;
    const usedNames = comps.map((c) => c.name);
    const usedSigns = new Set(living.map((c) => c.zodiac));
    const pool = pickSigns(profile.astrology.western);
    const sign = pool.find((s) => !usedSigns.has(s)) || pool[0];
    const usedColors = new Set(living.map((c) => c.color?.name));
    let ci = living.length % COMP_COLORS.length;
    for (let i = 0; i < COMP_COLORS.length; i++) { if (!usedColors.has(COMP_COLORS[i].name)) { ci = i; break; } }
    const cand = genComp(sign, ci, usedNames, { allowOlder: profile.ageGroup !== 'under18', taken: living.map((c) => c.personality) });
    cand.purchased = false; // decided after the waking-up sequence
    setSummonCandidate(cand);
  }

  function onSummonDone() {
    const cand = summonCandidate;
    setSummonCandidate(null);
    if (!cand) return;
    const freeAvailable = !living.some((c) => c.purchased);
    if (freeAvailable) { cand.purchased = true; addCompanion(cand); }
    else setUnlock({ companion: cand, onResult: (ok) => { if (ok) { cand.purchased = true; addCompanion(cand); } } });
  }

  function openProfile(c) { setShowMenu(false); openPanel({ profile: c.id }); }

  async function shareCosmicCard() {
    try {
      const blob = await makeProfileCardBlob({ profile, comps });
      await shareOrDownloadCard(blob, { name: 'cosmic-profile' });
    } catch (e) { /* ignore */ }
  }

  // Where Plan puts what has passed its check, also when another screen is open by then.
  setPlanHost({ change: changeWork, setGoals });

  // ── Panels (full-screen views) ──
  if (panel === 'first-run') {
    if (needsAck) return <Shell fill><DisclosureGate onAck={ackDisclosure} /></Shell>;
    return <Shell fill><FirstRun onChat={() => openPanel(null)} onPlan={() => openPanel('plan', true)}
      onCheckIn={() => openPanel('checkin', true)} onHome={() => openPanel('home')} /></Shell>;
  }
  const panelView = panel ? chatPanel({ onRestoring, panel, msgs, comps, profile, checkins, setPanel, openPanel, onPersist, buildPersistState, goBack, lore, jokes, journal, setJournal, goals, setGoals, logCheckin, shareCosmicCard, setMsgs, setLore, setJokes, startFocus, endFocus, post, bonds, spacePos, setSpacePos, setBonds, bumpCloseness, autoSpeak, trialStart, cloud, authed, email, onEmail, sync, onSignIn, onSignOut, onSignOutAll, onEraseCloud, setAutoSpeak, onUpdateProfile, voiceCall, setVoiceCall, pushFreq, setPushFreq, pushSched, setPushSched, ambientAlerts, setAmbientAlerts, setComps, onReset, memOf, living, setMemStore, setRemoved, setChatMode, togSleep, delComp, setUnlock, markPurchased, memStore, memRules, changeMemories, removeOne, didTogether: (id, what) => didRef.current(id, what), work, changeWork, tickTask, forgetIdsOf, setAbility, summaries, setSummaries, upcoming, talkAbout }) : null;
  if (panelView) return panelView;

  const { inConv, searching, totalResults, dayJump, protectedCount, visible, histHits, q, decorated, openConv, lastAssistant, unanswered } = arrangeMessages({ chatMode, msgs, ambient, searchAll, search, comps, priv, memOf, lore, jokes });

  // Jump to a message by its index in `msgs`: close search, open the chat it
  // belongs to, scroll it into view, and flash it briefly.
  const jumpTo = (idx) => {
    if (idx == null || idx < 0) return;
    setSearch(null);
    const conv = msgs[idx]?.conversationId;
    if (conv === LEGACY) { openPanel('earlier'); return; }
    if (!inConv(msgs[idx])) setChatMode(dmCompanion(conv) || 'group');
    setFlashIdx(idx);
    let tries = 0;
    const tick = () => {
      const el = msgRefs.current.get(idx);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else if (tries++ < 12) setTimeout(tick, 40);
    };
    setTimeout(tick, 40);
    setTimeout(() => setFlashIdx((f) => (f === idx ? null : f)), 2400);
  };

  return (
    <Shell fill>
      {needsAck && <DisclosureGate onAck={ackDisclosure} />}
      <ChatHeader {...{ chatMode, active, trialStart, priv, msgs, cloudPause, autoSpeak, setAutoSpeak, voiceCall, listening, startListening, startCall, setPanel, setSearch, search, showMenu, setShowMenu, living, unread }} />

      <ChatBanners {...{ focusUntil, focusBuddy, endFocus, online, cloudPause, pauseSeen, cloud, authed, onSignIn, setPauseSeen, sync, onSyncAgain, storageWarn, openPanel, onDismissStorageWarn, listening, blind: !online || !!cloudPause || onlyBuiltIn(messagesIn(msgs, convOfMode(chatMode)).filter((m) => m.role === 'assistant').at(-1)), watch: helpInView(messagesIn(msgs, convOfMode(chatMode))), sos: placeOf(regionNow()).sos?.split(' or ')[0], onNotEmergency: messagesIn(msgs, convOfMode(chatMode)).some((m) => m.kind === 'crisis') ? null : () => notEmergency({ conversationId: convOfMode(chatMode) }) }} />

      {focusProject && work?.projects.some((p) => p.id === focusProject) && <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', fontSize: 13, background: `${C.glow1}18`, borderBottom: `1px solid ${C.glow1}44` }}><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Working on: {work.projects.find((p) => p.id === focusProject).name}</span><button onClick={() => openPanel({ project: focusProject })} style={{ background: 'none', border: 'none', color: C.text, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', minHeight: 32 }}>Open</button><button aria-label="Stop working on this" onClick={() => setFocusProject(null)} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 17, cursor: 'pointer', minWidth: 32, minHeight: 32 }}>×</button></div>}

      <PlanWaiting onOpen={() => openPanel('plan')} />

      <SearchBar {...{ search, setSearch, searchAll, setSearchAll, searching, totalResults, dayJump, jumpTo }} />

      <ChatNotes {...{ protectedCount, visible, openPanel, limited, setUnlock, markPurchased }} />

      <ChatMenu {...{ showMenu, setChatMode, setShowMenu, chatMode, comps, trialStart, openProfile, setUnlock, markPurchased, unread, startCall, togSleep, delComp, openPanel, living, summon, protectedCount, active, focusUntil, priv, startFocus, startGroupCall, clearChat, toCheck: (memRules?.pending || []).length }} />

      <div ref={scrollRef} onScroll={onScroll} role="log" aria-live="polite" aria-label="Conversation" style={{ flex: 1, overflowY: 'auto', padding: '10px 10px 4px', position: 'relative' }}>
        {searching && totalResults > 0 && (
          <div style={{ fontSize: 11.5, color: C.textDim, textAlign: 'center', padding: '2px 0 8px' }}>Tap a message to open it in the conversation</div>
        )}
        <HistoryHits {...{ searching, histHits, q, decorated }} />
        {decorated.map(({ m, idx, dayLabel, ambientHead }, i) => (
          <React.Fragment key={i}>
            <MessageRow {...{ confirmHeld, ambientHead, ambientArriving, dayLabel, m, playingVN, playVoiceNote, setMsgs, checkins, profile, answerCheckin, idx, acceptRename, declineRename, msgRefs, flashIdx, chatMode, searching, jumpTo, searchAll, openConv, comps, q, living, copyMsg, i, copiedIdx, cloud, setReporting, removeOne, gcalAdded, setGcalAdded, lastAssistant, unanswered, loading, notEmergency, regenerateLast, skipMemory, undoAct, openPlan: () => openPanel('plan'), openHelp: () => openPanel('help'), turnOff: (k) => setAbility(`start:${k}`, false), withheld: isWithheld(memRules, m) }} />
          </React.Fragment>
        ))}
        {searching && totalResults === 0 && (
          <p style={{ textAlign: 'center', color: C.textDim, fontSize: 12, padding: '24px 8px' }}>Nothing matches "{search}" yet — try a name, a place, or a feeling.</p>
        )}
        {loading && !searching && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 7 }}>
            <Avatar comp={typing} size={24} glow={false} />
            <div style={{ padding: '8px 12px', borderRadius: '14px 14px 14px 4px', background: C.card, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 6 }}>
              {typing && chatMode === 'group' && <span style={{ fontSize: 11.5, color: typing.color?.primary, fontWeight: 600 }}>{typing.name}</span>}
              <div style={{ display: 'flex', gap: 3 }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: C.textDim, animation: `typewriter 1.4s ${i * 0.15}s infinite` }} />)}</div>
            </div>
          </div>
        )}
        {!searching && notRead(convOfMode(chatMode)) && <UnreadNote said={notRead(convOfMode(chatMode))} onHelp={() => openPanel('help')} />}
        {!atBottom && (
          <div style={{ position: 'sticky', bottom: 6, display: 'flex', justifyContent: 'flex-end', pointerEvents: 'none' }}>
            <button aria-label="Scroll to latest" onClick={scrollToBottom} style={{ pointerEvents: 'auto', width: 32, height: 32, borderRadius: '50%', background: C.surfaceUp, border: `1px solid ${C.border}`, color: C.text, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 14px rgba(0,0,0,0.4)' }}>⌄</button>
          </div>
        )}
      </div>

      <Composer {...{ draftsRef, astray, setAstray, conv: convOfMode(chatMode), hintSeen, active, msgs, dismissHint, chatMode, directTo, setDirectTo, photoInputRef, onPhotoChosen, inputRef, priv, loading, send, askRoom, stopGenerating, pickPhoto, scrollRef, atBottomRef }} />

      <TabBar at="chat" onGo={(k) => (k === 'chat' ? null : openPanel(k))} />

      {showPaywall && <Paywall premium={ent?.tier === 'plus'} uid={ent?.uid} email={email} onRefresh={loadEnt} onClose={() => setShowPaywall(false)} />}

      {reporting && <ReportSheet message={reporting} onClose={() => setReporting(null)} />}

      <DeleteDialog {...{ ageStays: !!confirmDel && leavesMark(msgs.filter((m) => m.conversationId === dmId(confirmDel.id)), msgs), confirmDel, setConfirmDel, delErr, doDelete }} />
      {summonCandidate && <div style={{ position: 'fixed', inset: 0, zIndex: 40 }}><WakingUp comp={summonCandidate} onDone={onSummonDone} /></div>}
      {unlock && <UnlockSheet companion={unlock.companion} onClose={(ok) => { const f = unlock.onResult; setUnlock(null); f?.(ok); }} />}
      {callParty && <CallScreen comps={callParty.comps} group={callParty.group} state={callState} transcript={callTranscript} muted={callMuted} speakingId={callSpeakingId} onToggleMute={toggleCallMute} onEnd={endCall} care={[...msgs].reverse().find((m) => m.kind === 'crisis' && m.ts >= callParty.since)} notRead={notRead(callParty.group ? GROUP : dmId(callParty.comps[0].id))} />}
    </Shell>
  );
}

function FirstRun({ onChat, onPlan, onCheckIn, onHome }) {
  const choices = [
    { label: 'Start a chat', detail: 'Meet your AI companion.', action: onChat },
    { label: 'Open your plan', detail: 'Make room for something you want to do.', action: onPlan },
    { label: 'Check in', detail: 'Take a moment to record how you feel.', action: onCheckIn },
  ];

  return (
    <main className="first-run" aria-labelledby="first-run-title">
      <style>{`
        .first-run {
          box-sizing: border-box; width: 100%; height: 100%; min-height: 0;
          overflow-y: auto; color: ${C.text};
          padding: clamp(24px, 6vw, 64px); font-family: 'DM Sans', sans-serif;
        }
        .first-run section { max-width: 560px; margin: 0 auto; }
        .first-run h1 { font: 500 clamp(40px, 9vw, 68px)/1.05 'Cormorant Garamond', serif; margin: 0 0 12px; }
        .first-run p { margin: 0 0 30px; line-height: 1.5; }
        .first-run ul { list-style: none; padding: 0; margin: 0; border-top: 1px solid ${C.border}; }
        .first-run li { border-bottom: 1px solid ${C.border}; }
        .first-run button { cursor: pointer; color: inherit; font: inherit; }
        .first-run button:focus-visible { outline: 3px solid ${C.glow1}; outline-offset: 3px; }
        .first-run .first-run-choice {
          display: flex; justify-content: space-between; align-items: center; gap: 16px;
          width: 100%; min-height: 68px; padding: 12px; border: 0;
          background: transparent; text-align: left;
        }
        .first-run-choice:hover { background: ${C.surfaceUp}; }
        .first-run-choice strong { display: block; font-size: 1.125rem; }
        .first-run-choice small { display: block; margin-top: 4px; font-size: .875rem; color: ${C.textSoft}; }
        .first-run .first-run-home {
          margin-top: 20px; padding: 10px 0; border: 0; background: transparent;
          text-decoration: underline; min-height: 44px;
        }
      `}</style>
      <section>
        <h1 id="first-run-title">Where would you like to start?</h1>
        <p>You can switch between these anytime from Home.</p>
        <ul>
          {choices.map(({ label, detail, action }) => (
            <li key={label}>
              <button className="first-run-choice" type="button" onClick={action}>
                <span><strong>{label}</strong><small>{detail}</small></span>
                <span aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="first-run-home" type="button" onClick={onHome}>Go to Home</button>
      </section>
    </main>
  );
}
