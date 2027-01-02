import { clearHeard } from './lib/memoryrules.js';
import React, { useState, useEffect, useRef } from 'react';
import { getUserAstro, pickCompanionSigns } from './lib/zodiac.js';
import { genComp } from './lib/companions.js';
import { wasMissed, restoring, whoSaved, isMark, seen, newEra, finishRestore, loadSession, saveSession, backupSession, STORAGE_SOFT_LIMIT } from './lib/storage.js';
import { clearPlanJobs } from './components/usePlanCheck.jsx';
import { cloudEnabled } from './config.js';
import { withAgeVerification, adultDate } from './lib/age.js';
import { keepAge, isMark as isAgeMark } from './lib/youth.js';
import { fromScreen, editProfile, mergeProfile } from './lib/choices.js';
import { habitPushSpec } from './lib/habits.js';
import { Sync } from './lib/sync.js';
import { migrateSession, verifyMigration, mergeSessions, lastSaved, sameLife } from './lib/conversations.js';
import { wipeDevice } from './lib/reset.js';
import { disablePush } from './lib/push.js';
import * as api from './lib/api.js';
import Welcome from './screens/Welcome.jsx';
import Onboarding from './screens/Onboarding.jsx';
import ZodiacReveal from './screens/ZodiacReveal.jsx';
import CompanionPreference from './screens/CompanionPreference.jsx';
import WakingUp from './screens/WakingUp.jsx';
import CompanionSelect from './screens/CompanionSelect.jsx';
import Chat from './screens/Chat.jsx';
import Auth from './screens/Auth.jsx';
import Recover from './screens/Recover.jsx';

const hasLiving = (s) => s && Array.isArray(s.companions) && s.companions.some((c) => c.status !== 'deleted');

// Resume from local storage if there's a session with at least one living companion.
const saved = loadSession();
const resumable = hasLiving(saved);
// What the chat starts from. It reads this once, each time it opens.
const forChat = (s) => ({ messages: s.messages || [], chatMode: s.chatMode || 'group', autoSpeak: !!s.autoSpeak, bonds: s.bonds || {}, voiceCall: s.voiceCall, pushFrequency: s.pushFrequency, pushSchedule: s.pushSchedule, memories: s.memories || [], spacePos: s.spacePos || {}, ambientAlerts: s.ambientAlerts, lore: s.lore || [], jokes: s.jokes || [], journal: s.journal || [], goals: s.goals || [], checkins: s.checkins, reads: s.reads || {}, removed: s.removed || [], memoryRules: s.memoryRules, work: s.work, summaries: s.summaries, wiped: s.wiped });
const opened = cloudEnabled() ? api.takeEmailLink() : null;   // arrived from an account email

export default function App() {
  const [screen, setScreen] = useState(resumable ? 'chat' : 'welcome');
  const [link, setLink] = useState(opened), [authStart, setAuthStart] = useState('login');
  // A link tapped while the app is already open.
  useEffect(() => {
    const on = () => { const l = cloudEnabled() && api.takeEmailLink(); if (l) setLink(l); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);
  const [profile, setProfile] = useState(resumable ? withAgeVerification(saved.profile) : null);
  const [allC, setAllC] = useState([]);
  const [wI, setWI] = useState(0);
  const [selC, setSelC] = useState(resumable ? saved.companions : []);
  const [trialStart, setTrialStart] = useState(resumable ? (saved.trialStart || null) : null);
  const [restored, setRestored] = useState(resumable ? forChat(saved) : null);
  const [authed, setAuthed] = useState(api.isAuthed());
  const [email, setEmailState] = useState(api.getEmail());
  const [storageWarn, setStorageWarn] = useState(null);   // 'full' | 'near' | null

  const [epoch, setEpoch] = useState(0);
  // Closed in the middle of restoring a backup: finish it, then start fresh.
  // Looked at again some seconds later: another tab may still have been saving (storage.js).
  useEffect(() => {
    const look = (sure) => finishRestore(sure).then((r) => { if (r === true) { wiping.current = true; window.location.reload(); } else if (r === 'full') setStorageWarn('full'); if (r !== true && wasMissed() && kept.current && !wiping.current) saveSession(kept.current); });
    look(false); const t = setTimeout(() => look(true), 5000); return () => clearTimeout(t);
  }, []);
  // Cloud sync. Nothing is uploaded until this device has read the cloud copy
  // and combined the two — otherwise a device that has been closed for a week
  // would overwrite everything newer the moment it opened.
  const [sync, setSync] = useState(cloudEnabled() && api.isAuthed() ? 'waiting' : 'off'); // off|waiting|synced|error
  const wiping = useRef(false);

  const engine = useRef(null);
  // What is really stored, and what the open chat last reported. Another device may
  // change the first while the second is behind (lib/choices.js).
  const kept = useRef(resumable ? saved : null), reported = useRef(null), prof = useRef(profile); prof.current = profile;
  const [incoming, setIncoming] = useState(null);   // newer content for an open chat

  function startSync(openedWith) {
    engine.current?.stop();
    const known = () => { try { return Number(localStorage.getItem('other_sync_rev')) || 0; } catch (e) { return 0; } };
    engine.current = new Sync({
      api: { pull: api.pullState, push: api.pushState },
      onStatus: (st) => { if (st === 'signed_out') { api.logout(); setAuthed(false); setEmailState(''); engine.current = null; } setSync(st); },
      known: known(),
      remember: (rev) => { try { localStorage.setItem('other_sync_rev', String(rev)); } catch (e) { /* only used to notice a reset elsewhere */ } },
      onIncoming: (session, { replace, cloudNewer, previous } = {}) => {
        if (wiping.current) return;
        if (cloudNewer && previous) backupSession(previous);
        // Anything chosen on this screen while the copies were being combined still counts.
        if (whoSaved() === 'other' && !replace) { const theirs = loadSession(); if (sameLife(theirs, session)) session = mergeSessions(session, theirs); }
        const next = !replace && kept.current ? mergeSessions(session, { ...kept.current, messages: [], removed: [], companions: kept.current.companions.filter((c) => (session.companions || []).some((x) => x.id === c.id)) }) : session;
        next.profile = mergeProfile(withAgeVerification(session.profile), prof.current && !replace ? prof.current : null);
        if (replace) newEra(); saveSession(next); kept.current = next;
        // The birthday, and with it the age rules, before anything else is saved or asked.
        prof.current = next.profile; setProfile(next.profile);
        if (replace) applyState(next); else setIncoming(next);
      },
    });
    setSync('waiting');
    engine.current.start(loadSession, openedWith);
  }
  useEffect(() => {
    if (!cloudEnabled() || !authed) return;
    if (!engine.current) startSync(saved);
    const back = () => { if (document.visibilityState === 'visible') engine.current?.refresh(); };
    const online = () => { const e = engine.current; if (e && !e.base && !e.stopped && !['cleared', 'different'].includes(e.status)) e.start(loadSession, saved); else e?.pump(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', online);
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('online', online); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);
  // Another tab of this app, on this device. Its changes are combined like another
  // device's, before anything here is written over them.
  function withOtherTab(session) {
    const who = whoSaved(); if (who === 'mine' || restoring()) return session;
    // Start again, but never in a circle.
    if (who === 'gone') { let last = 0; try { last = Number(sessionStorage.getItem('other_again')) || 0; sessionStorage.setItem('other_again', String(Date.now())); } catch (e) { last = Date.now(); } if (Date.now() - last > 8000) { wiping.current = true; engine.current?.stop(); window.location.reload(); return null; } wiping.current = true; engine.current?.stop(); setTimeout(() => window.location.reload(), 8200 - (Date.now() - last)); return null; }      // never saved over the newer life: this tab waits, then starts again
    const theirs = loadSession(); if (!sameLife(theirs, session)) return session;      // also when their last companion was deleted
    const next = mergeSessions(session, theirs); prof.current = next.profile; setProfile(next.profile); setIncoming(next); return next;
  }
  useEffect(() => {
    const on = (e) => {
      if (!isMark(e.key) || wiping.current || !kept.current) return;
      const next = withOtherTab(kept.current); if (next && next !== kept.current) { kept.current = next; seen(); }
    };
    window.addEventListener('storage', on); return () => window.removeEventListener('storage', on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Before a companion is told anything (Chat.jsx): this device hears first what another one changed.
  const fresh = async () => { const was = kept.current; await engine.current?.fresh(); return kept.current !== was; };
  const upload = (session) => { if (cloudEnabled() && api.isAuthed()) engine.current?.push(session); };

  function applyState(s) {
    setIncoming(null);
    clearHeard(); clearPlanJobs();                                  // what was judged about the previous chats doesn't carry over
    kept.current = s; reported.current = null; prof.current = withAgeVerification(s.profile);
    setProfile(withAgeVerification(s.profile));
    setSelC(s.companions || []);
    setTrialStart(s.trialStart || null);
    setRestored(forChat(s));
    setEpoch((n) => n + 1);   // Chat reads its props once, so give it a fresh start
    setScreen('chat');
  }

  const handleOB = (a) => {
    const astro = getUserAstro(a.dob);
    setProfile(withAgeVerification({ ...a, astrology: astro, setAt: { ...(a.setAt || {}), dob: Date.now() } }));      // since when this birthday stands (youth.js grewUp)
    setScreen('zodiac');
  };

  const handlePref = (r) => {
    const signs = pickCompanionSigns(profile);
    const used = [];
    const allowOlder = profile.ageGroup !== 'under18';
    const cs = signs.map((s, i) => {
      const c = genComp(s, i, used, { allowOlder });
      used.push(c.name);
      if (r.mode === 'builder') c.builderTraits = r.builderTraits;
      if (r.freeText) c.freeText = r.freeText;
      return c;
    });
    setAllC(cs);
    setWI(0);
    setScreen('waking');
  };

  const persist = (chatState) => {
    if (!prof.current || wiping.current) return;
    // Carry a snapshot of reminder-enabled habits so the backend cron can send
    // closed-app habit pushes (habits are otherwise device-local).
    const hr = habitPushSpec();
    const session = withOtherTab({ profile: prof.current, savedAt: Date.now(), ...fromScreen(reported.current, chatState, kept.current), ...(hr.length ? { habitReminders: hr } : {}) }); if (!session) return;
    reported.current = chatState; kept.current = session;
    const r = saveSession(session);
    setStorageWarn(!r.ok ? 'full' : (r.bytes > STORAGE_SOFT_LIMIT ? 'near' : null));
    upload(session);
  };

  // Edit the profile after onboarding. Re-derives astrology when the birthday
  // changes, re-locks the age gate, and persists immediately (local + cloud).
  function updateProfile(updates) {
    const old = prof.current;
    let np = editProfile(old, updates);
    if (updates.dob && updates.dob !== old?.dob) { np.minorUntil = [old?.minorUntil, adultDate(old?.dob)].filter(Boolean).sort().at(-1); if (!(np.minorUntil > new Date().toISOString().slice(0, 10))) delete np.minorUntil; }      // stays the later of the two: age protection is never edited away
    if (updates.dob && updates.dob !== old?.dob) np.astrology = getUserAstro(updates.dob);
    np = withAgeVerification(np);
    prof.current = np; setProfile(np);
    const session = withOtherTab({ ...(kept.current || loadSession() || {}), profile: np, savedAt: Date.now() }); if (!session) return; kept.current = session;
    saveSession(session);
    upload(session);
  }

  // The account keeps that somebody said they are under 18, and nothing else, through a reset.
  const ageNotes = () => keepAge((kept.current || loadSession())?.messages || [], []).concat(((kept.current || loadSession())?.messages || []).filter(isAgeMark));
  // Erase everything. With an account, the cloud copy goes first: if that fails
  // we stop and say so, because otherwise it would all come back at next sign-in.
  async function reset({ accountDeleted = false } = {}) {
    clearHeard(); clearPlanJobs();
    engine.current?.stop();
    wiping.current = true;                       // no save may recreate the data
    try {
      const signedIn = cloudEnabled() && api.isAuthed() && !accountDeleted;
      if (signedIn) {
        try { await api.clearState(ageNotes()); }
        catch (e) { throw new Error('Couldn’t reach the server to erase your synced copy, so nothing was deleted. Check your connection and try again.'); }
        try { await disablePush(); } catch (e) { /* no subscription on this device */ }
        api.logout();
      }
      await wipeDevice();
    } catch (e) { wiping.current = false; engine.current = null; if (authed && !accountDeleted) startSync(loadSession()); throw e; }
    window.location.reload();                    // start from a truly empty state
  }

  // After signing in: open the account's companions if it has any, otherwise
  // keep the ones on this device and sync them.
  function onAuthed(pulled) {
    const cloud = pulled?.state && hasLiving(pulled.state) ? pulled.state : null;
    const local = loadSession();
    // The same companions on both: two copies of one life, so they are combined.
    const same = (a, b) => { const ids = new Set(a.companions.map((c) => c.id)); return b.companions.some((c) => ids.has(c.id)); };
    if (cloud && hasLiving(local)) {
      const names = (x) => x.companions.filter((c) => c.status !== 'deleted').map((c) => c.name).join(', ');
      if (!same(cloud, local) && !window.confirm(`This account already has companions: ${names(cloud)}.\n\nOpen them here? They’ll replace the ones on this device (${names(local)}). To keep those, choose Cancel, then export a backup in Settings first.`)) {
        api.logout(); setScreen('chat'); return;
      }
    }
    setAuthed(true);
    setEmailState(api.getEmail());
    if (cloud) {
      const up = migrateSession(cloud);
      if (!verifyMigration(cloud, up)) { setSync('error'); setScreen(hasLiving(local) ? 'chat' : 'welcome'); return; }
      const join = hasLiving(local) && same(up, local), next = !join ? up : lastSaved(local) >= lastSaved(up) ? mergeSessions(local, up) : mergeSessions(up, local);
      if (hasLiving(local)) backupSession(local);
      if (!join) newEra(); saveSession(next);
      applyState(next);
    } else if (hasLiving(local)) applyState(local);
    else setScreen(profile ? 'chat' : 'welcome');
    startSync(cloud ? loadSession() : local);
  }

  function signOut() {
    clearHeard(); clearPlanJobs();
    engine.current?.stop(); engine.current = null;
    try { localStorage.removeItem('other_sync_rev'); } catch (e) { /* no-op */ }
    api.logout();
    setAuthed(false);
    setEmailState('');
    setSync('off');
  }

  // Remove the synced copy and stop syncing. Everything stays on this device.
  async function eraseCloud() {
    engine.current?.stop();
    try { await api.clearState(ageNotes()); } catch (e) { startSync(loadSession()); throw new Error('Couldn’t reach the server, so nothing was erased. Try again.'); }
    try { await disablePush(); } catch (e) { /* none on this device */ }
    signOut();
  }

  const accountProps = {
    onSignOutAll: api.logoutEverywhere,
    onEraseCloud: eraseCloud,
    cloud: cloudEnabled(),
    authed,
    email,
    onEmail: () => setEmailState(api.getEmail()),
    sync,
    onSyncAgain: () => engine.current?.resume(),
    // A backup is about to be put in place: nothing else may save or upload meanwhile.
    // Someone else's companions are never in reach of this account, so signing out comes
    // first. Returns how to go on if it doesn't work out.
    onRestoring: (kind) => {
      engine.current?.stop(); engine.current = null; wiping.current = true;
      if (kind === 'apart') { try { localStorage.removeItem('other_sync_rev'); } catch (e) { /* no-op */ } api.logout(); setAuthed(false); setEmailState(''); setSync('off'); }
      return () => { wiping.current = false; if (api.isAuthed()) startSync(loadSession()); };
    },
    onEraseCopies: () => { if (engine.current) engine.current.dropBackup = true; },
    incoming,
    onSignIn: () => { setAuthStart('login'); setScreen('auth'); },
    onSignOut: signOut,
  };

  if (link) {
    const toAuth = (start) => { if (!api.isAuthed() && authed) { engine.current?.stop(); engine.current = null; setAuthed(false); setEmailState(''); setSync('off'); } setLink(null); setAuthStart(start); setScreen('auth'); };
    // A link can end this device's sign-in; notice that on the way out.
    const leave = () => { if (!api.isAuthed() && authed) signOut(); setLink(null); };
    return <Recover key={link.token} link={link} onSignIn={() => toAuth('login')} onForgot={() => toAuth('forgot')} onAuthed={(st) => { setLink(null); onAuthed(st); }} onContinue={leave} />;
  }
  if (screen === 'auth') return <Auth start={authStart} onAuthed={onAuthed} onBack={() => setScreen(profile ? 'chat' : 'welcome')} />;
  // The chat closes for the sign-in screen or an email link and opens again after it.
  // Then it starts from what is stored now, never from what the app was opened with:
  // that would put back deleted things and drop everything said since.
  const live = reported.current && kept.current ? kept.current : null;
  if (screen === 'chat') return <Chat key={epoch} companions={live ? live.companions : selC} profile={profile} trialStart={live ? live.trialStart || null : trialStart} restored={live ? forChat(live) : restored} onPersist={persist} onFresh={fresh} onReset={reset} onUpdateProfile={updateProfile} storageWarn={storageWarn} onDismissStorageWarn={() => setStorageWarn(null)} {...accountProps} />;
  if (screen === 'welcome') return <Welcome onStart={() => setScreen('onboarding')} onSignIn={cloudEnabled() ? () => setScreen('auth') : undefined} />;
  if (screen === 'onboarding') return <Onboarding onComplete={handleOB} />;
  if (screen === 'zodiac') return <ZodiacReveal profile={profile} onContinue={(matching) => { setProfile(editProfile(profile, { astrologyMatching: matching })); setScreen('preference'); }} />;
  if (screen === 'preference') return <CompanionPreference onChoice={handlePref} ageGroup={profile?.ageGroup} astrologyMatching={profile?.astrologyMatching !== false} />;
  if (screen === 'waking') return <WakingUp comp={allC[wI]} key={wI} onDone={() => (wI < allC.length - 1 ? setWI(wI + 1) : setScreen('select'))} />;
  if (screen === 'select') return <CompanionSelect comps={allC} onSelect={(s) => {
    // First chosen companion is free forever; any extras start a 14-day trial.
    s.forEach((c, i) => { c.purchased = i === 0; });
    setTrialStart(s.length > 1 ? Date.now() : null);
    setSelC(s);
    setRestored(null);
    setScreen('chat');
  }} />;
  return null;
}
