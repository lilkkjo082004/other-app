import React, { useState, useEffect, useRef } from 'react';
import { getUserAstro, pickSigns } from './lib/zodiac.js';
import { genComp } from './lib/companions.js';
import { loadSession, saveSession, backupSession, STORAGE_SOFT_LIMIT } from './lib/storage.js';
import { cloudEnabled } from './config.js';
import { withAgeVerification } from './lib/age.js';
import { habitPushSpec } from './lib/habits.js';
import { migrateSession, mergeSessions, lastSaved } from './lib/conversations.js';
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

const hasLiving = (s) => s && Array.isArray(s.companions) && s.companions.some((c) => c.status !== 'deleted');

// Resume from local storage if there's a session with at least one living companion.
const saved = loadSession();
const resumable = hasLiving(saved);

export default function App() {
  const [screen, setScreen] = useState(resumable ? 'chat' : 'welcome');
  const [profile, setProfile] = useState(resumable ? withAgeVerification(saved.profile) : null);
  const [allC, setAllC] = useState([]);
  const [wI, setWI] = useState(0);
  const [selC, setSelC] = useState(resumable ? saved.companions : []);
  const [trialStart, setTrialStart] = useState(resumable ? (saved.trialStart || null) : null);
  const [restored, setRestored] = useState(
    resumable ? { messages: saved.messages, chatMode: saved.chatMode, autoSpeak: saved.autoSpeak, bonds: saved.bonds, voiceCall: saved.voiceCall, pushFrequency: saved.pushFrequency, pushSchedule: saved.pushSchedule, memories: saved.memories, spacePos: saved.spacePos, ambientAlerts: saved.ambientAlerts, lore: saved.lore, jokes: saved.jokes, journal: saved.journal, goals: saved.goals, checkins: saved.checkins, reads: saved.reads } : null
  );
  const [authed, setAuthed] = useState(api.isAuthed());
  const [email, setEmailState] = useState(api.getEmail());
  const [storageWarn, setStorageWarn] = useState(null);   // 'full' | 'near' | null

  const [epoch, setEpoch] = useState(0);
  // Cloud sync. Nothing is uploaded until this device has read the cloud copy
  // and combined the two — otherwise a device that has been closed for a week
  // would overwrite everything newer the moment it opened.
  const [sync, setSync] = useState(cloudEnabled() && api.isAuthed() ? 'waiting' : 'off'); // off|waiting|synced|error
  const syncReady = useRef(sync === 'off');
  const wiping = useRef(false);

  async function upload(session) {
    try { await api.pushState(session); setSync('synced'); } catch (e) { setSync('error'); }
  }
  async function reconcile(openedWith) {
    let cloud;
    try { cloud = migrateSession(await api.pullState()); } catch (e) { setSync('error'); return; }   // offline: keep working locally, try again later
    if (syncReady.current || wiping.current) return;
    const local = loadSession();
    if (hasLiving(cloud)) {
      if (!hasLiving(local)) applyState(cloud);
      else {
        // Compare with when this device last saved BEFORE opening; opening the
        // app saves too, and that must not make stale data look new.
        const cloudNewer = lastSaved(cloud) > lastSaved(openedWith);
        const merged = cloudNewer ? mergeSessions(cloud, local) : mergeSessions(local, cloud);
        const gained = merged.messages.length > (local.messages || []).length || merged.companions.length > local.companions.length;
        if (cloudNewer || gained) {              // otherwise leave the open chat undisturbed
          if (cloudNewer) backupSession(local);
          saveSession(merged);
          applyState(merged);
        }
      }
    }
    syncReady.current = true;
    setSync('synced');
    const now = loadSession();
    if (hasLiving(now)) upload(now);
  }
  useEffect(() => {
    if (!cloudEnabled() || !authed || syncReady.current) return;
    const run = () => { if (!syncReady.current) reconcile(saved); };
    run();
    const iv = setInterval(run, 60000);
    window.addEventListener('online', run);
    return () => { clearInterval(iv); window.removeEventListener('online', run); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  function applyState(s) {
    setProfile(withAgeVerification(s.profile));
    setSelC(s.companions || []);
    setTrialStart(s.trialStart || null);
    setRestored({ messages: s.messages || [], chatMode: s.chatMode || 'group', autoSpeak: !!s.autoSpeak, bonds: s.bonds || {}, voiceCall: s.voiceCall, pushFrequency: s.pushFrequency, pushSchedule: s.pushSchedule, memories: s.memories || [], spacePos: s.spacePos || {}, ambientAlerts: s.ambientAlerts, lore: s.lore || [], jokes: s.jokes || [], journal: s.journal || [], goals: s.goals || [], checkins: s.checkins, reads: s.reads || {} });
    setEpoch((n) => n + 1);   // Chat reads its props once, so give it a fresh start
    setScreen('chat');
  }

  const handleOB = (a) => {
    const astro = getUserAstro(a.dob);
    setProfile(withAgeVerification({ ...a, astrology: astro }));
    setScreen('zodiac');
  };

  const handlePref = (r) => {
    const signs = pickSigns(profile.astrology.western);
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
    if (!profile || wiping.current) return;
    // Carry a snapshot of reminder-enabled habits so the backend cron can send
    // closed-app habit pushes (habits are otherwise device-local).
    const hr = habitPushSpec();
    const session = { profile, savedAt: Date.now(), ...chatState, ...(hr.length ? { habitReminders: hr } : {}) };
    const r = saveSession(session);
    setStorageWarn(!r.ok ? 'full' : (r.bytes > STORAGE_SOFT_LIMIT ? 'near' : null));
    if (cloudEnabled() && api.isAuthed() && syncReady.current) upload(session);
  };

  // Edit the profile after onboarding. Re-derives astrology when the birthday
  // changes, re-locks the age gate, and persists immediately (local + cloud).
  function updateProfile(updates) {
    let np = { ...profile, ...updates };
    if (updates.dob && updates.dob !== profile?.dob) np.astrology = getUserAstro(updates.dob);
    np = withAgeVerification(np);
    setProfile(np);
    const session = { ...(loadSession() || {}), profile: np, savedAt: Date.now() };
    saveSession(session);
    if (cloudEnabled() && api.isAuthed() && syncReady.current) upload(session);
  }

  // Erase everything. With an account, the cloud copy goes first: if that fails
  // we stop and say so, because otherwise it would all come back at next sign-in.
  async function reset({ accountDeleted = false } = {}) {
    wiping.current = true;                       // no save may recreate the data
    try {
      const signedIn = cloudEnabled() && api.isAuthed() && !accountDeleted;
      if (signedIn) {
        try { await api.pushState(null); }
        catch (e) { throw new Error('Couldn’t reach the server to erase your synced copy, so nothing was deleted. Check your connection and try again.'); }
        try { await disablePush(); } catch (e) { /* no subscription on this device */ }
      }
      await wipeDevice();
    } catch (e) { wiping.current = false; throw e; }
    window.location.reload();                    // start from a truly empty state
  }

  // After a successful sign-in/up: prefer cloud state; else push up the local
  // session if there is one; else start fresh.
  function onAuthed(raw) {
    const cloudState = migrateSession(raw);
    syncReady.current = true; setSync('synced');
    setAuthed(true);
    setEmailState(api.getEmail());
    const local = loadSession();
    if (hasLiving(cloudState)) { if (hasLiving(local)) backupSession(local); applyState(cloudState); return; }
    if (hasLiving(local)) { upload(local); applyState(local); return; }
    setScreen(profile ? 'chat' : 'welcome');
  }

  function signOut() {
    api.logout();
    setAuthed(false);
    setEmailState('');
    setSync('off');
  }

  const accountProps = {
    cloud: cloudEnabled(),
    authed,
    email,
    sync,
    onSignIn: () => setScreen('auth'),
    onSignOut: signOut,
  };

  if (screen === 'auth') return <Auth onAuthed={onAuthed} onBack={() => setScreen(profile ? 'chat' : 'welcome')} />;
  if (screen === 'chat') return <Chat key={epoch} companions={selC} profile={profile} trialStart={trialStart} restored={restored} onPersist={persist} onReset={reset} onUpdateProfile={updateProfile} storageWarn={storageWarn} onDismissStorageWarn={() => setStorageWarn(null)} {...accountProps} />;
  if (screen === 'welcome') return <Welcome onStart={() => setScreen('onboarding')} onSignIn={cloudEnabled() ? () => setScreen('auth') : undefined} />;
  if (screen === 'onboarding') return <Onboarding onComplete={handleOB} />;
  if (screen === 'zodiac') return <ZodiacReveal profile={profile} onContinue={() => setScreen('preference')} />;
  if (screen === 'preference') return <CompanionPreference onChoice={handlePref} ageGroup={profile?.ageGroup} />;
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
