import React from 'react';
import { LEGACY, isDm, dmCompanion, classifyLegacy, GROUP, witnessedBy, addRemoved, customize } from '../lib/conversations.js';
import Home from '../screens/Home.jsx';
import PlacesNearby from '../screens/PlacesNearby.jsx';
import StorySoFar from '../screens/StorySoFar.jsx';
import Recap from '../screens/Recap.jsx';
import Journal from '../screens/Journal.jsx';
import HelpNow from '../components/HelpNow.jsx';
import Plan from '../screens/Plan.jsx';
import { loadHabits, saveHabits, toggleToday, dueToday, doneToday } from '../lib/habits.js';
import { agenda, dayOf } from '../lib/work.js';
import CheckIn from '../screens/CheckIn.jsx';
import ForYou from '../screens/ForYou.jsx';
import Today from '../screens/Today.jsx';
import MoodInsights from '../screens/MoodInsights.jsx';
import Breathe from '../screens/Breathe.jsx';
import Habits from '../screens/Habits.jsx';
import Values from '../screens/Values.jsx';
import Vault from '../screens/Vault.jsx';
import DuoCompat from '../screens/DuoCompat.jsx';
import EarlierChats from '../screens/EarlierChats.jsx';
import Timeline from '../screens/Timeline.jsx';
import Cowork from '../screens/Cowork.jsx';
import CompanionSpace from '../screens/CompanionSpace.jsx';
import Settings from '../screens/Settings.jsx';
import CompanionProfile from '../screens/CompanionProfile.jsx';
import { resetGrown } from '../lib/develop.js';
import { memoryOn, offLimits } from '../lib/memoryrules.js';
import { mayShow } from '../lib/develop.js';
import { listMemories, forgetMemory, setAudience } from '../lib/memorycenter.js';
import MemoryCenter from '../screens/MemoryCenter.jsx';

// The full-screen views that open over the chat, or null when the chat is showing.
export function chatPanel({ onRestoring, panel, msgs, comps, profile, checkins, setPanel, openPanel, onPersist, buildPersistState, goBack, lore, jokes, journal, setJournal, goals, setGoals, logCheckin, shareCosmicCard, setMsgs, setLore, setJokes, startFocus, endFocus, post, bonds, spacePos, setSpacePos, setBonds, bumpCloseness, autoSpeak, trialStart, cloud, authed, email, onEmail, sync, onSignIn, onSignOut, onSignOutAll, onEraseCloud, setAutoSpeak, onUpdateProfile, voiceCall, setVoiceCall, pushFreq, setPushFreq, pushSched, setPushSched, ambientAlerts, setAmbientAlerts, setComps, onReset, memOf, living, setMemStore, setRemoved, setChatMode, togSleep, delComp, setUnlock, markPurchased, memStore, memRules, changeMemories, removeOne, didTogether, work, changeWork, tickTask, forgetIdsOf, setAbility, summaries, setSummaries, upcoming = [], talkAbout }) {
  const asker = { ageGroup: profile?.ageGroup, memoryRules: memRules };                    // for the check of what is typed (usePlanCheck.jsx)
  const goTab = (k) => (k === 'chat' ? setPanel(null) : openPanel(k));
  if (panel === 'home') {
    // A one-line preview of the latest exchange makes the Chat tile feel alive.
    const lm = [...msgs].reverse().find((m) => (m.role === 'user' || m.role === 'assistant') && m.content && !m.kind && m.conversationId !== LEGACY);
    const lastMsg = lm && isDm(lm.conversationId)
      ? { who: 'Private', text: `chat with ${comps.find((c) => c.id === dmCompanion(lm.conversationId))?.name || 'a companion'}` }   // never preview private words on Home
      : lm ? { who: lm.role === 'user' ? 'You' : (lm.companion?.name || 'Them'), text: lm.content.slice(0, 60) } : null;
    return <Home profile={profile} comps={comps} checkins={checkins} lastMsg={lastMsg} onOpenChat={() => setPanel(null)} onNav={(k) => openPanel(k, true)} onTab={goTab} plan={agenda(work, goals)} onTick={tickTask} onHabitsChange={() => onPersist?.(buildPersistState())} />;
  }
  if (panel === 'places') return <PlacesNearby onBack={goBack} />;
  if (panel === 'story') return <StorySoFar lore={lore} jokes={jokes} comps={comps} onBack={goBack} />;
  if (panel === 'recap') return <Recap comps={comps} lore={lore} jokes={jokes} profile={profile} onBack={goBack} />;
  if (panel === 'journal') return <Journal entries={journal} onChange={setJournal} onRemove={(id) => forgetIdsOf([id])} onBack={goBack} />;
  if (panel === 'help') return <HelpNow onBack={goBack} />;
  if (panel === 'plan' || panel === 'goals' || panel?.project) {
    const today = dayOf(), now = Date.now();
    const events = [...upcoming.map((e) => ({ title: e.title, when: Date.parse(e.when), allDay: e.allDay })), ...msgs.filter((m) => m.action?.type === 'calendar').map((m) => ({ title: m.action.title, when: Date.parse(m.action.start) }))].filter((e) => e.when && dayOf(e.when) === today).sort((a, b) => a.when - b.when);
    const habits = loadHabits().filter((h) => dueToday(h, now) || doneToday(h, now)).map((h) => ({ id: h.id, text: h.text, did: doneToday(h, now) }));
    return <Plan msgs={msgs} profile={asker} minor={profile?.ageGroup === 'under18'} key={panel?.project || panel} start={panel === 'goals' ? { view: 'goals' } : panel?.project ? { project: panel.project, view: 'projects' } : null} work={work} goals={goals} comps={comps} events={events} habits={habits}
      onHabit={(id) => { saveHabits(toggleToday(loadHabits(), id)); onPersist?.(buildPersistState()); changeWork((w) => ({ ...w })); }} change={changeWork} setGoals={setGoals} remove={forgetIdsOf} onTab={goTab} onTalk={talkAbout} />;
  }
  if (panel === 'checkin') return <CheckIn checkins={checkins} profile={profile} onCheckIn={logCheckin} onBack={goBack} />;
  // "For you" hub + its user-centric tools. The hub's card tile shares a
  // cosmic-profile image; the rest open their own panel and return to the hub
  // (which itself goes back to wherever it was opened from).
  if (panel === 'you') return <ForYou profile={profile} comps={comps} onNav={(k) => { if (k === 'card') shareCosmicCard(); else openPanel(k, 'you'); }} onTab={goTab} toCheck={(memRules?.pending || []).length} onOpenCompanion={(id) => setPanel({ profile: id })} onBack={goBack} />;
  if (panel === 'today') return <Today profile={profile} onBack={() => setPanel('you')} />;
  if (panel === 'mood') return <MoodInsights checkins={checkins} onBack={() => setPanel('you')} />;
  if (panel === 'breathe') return <Breathe onBack={goBack} />;
  if (panel === 'habits' || panel === 'rituals') return <Habits profile={asker} minor={profile?.ageGroup === 'under18'} onBack={() => setPanel('you')} onChange={() => onPersist?.(buildPersistState())} />;
  if (panel === 'values') return <Values onBack={() => setPanel('you')} />;
  if (panel === 'vault') return <Vault onBack={() => setPanel('you')} />;
  if (panel === 'duo') return <DuoCompat profile={profile} onBack={() => setPanel('you')} />;
  if (panel === 'earlier') return <EarlierChats messages={msgs} comps={comps} onBack={goBack}
    onFile={(target, dayKey) => {
      setMsgs((p) => classifyLegacy(p, target, dayKey));
      // Old lore and jokes came from these chats; release them with the rest.
      if (target === GROUP && !dayKey) { const free = (l) => l.map((x) => (x.scope === LEGACY ? { ...x, scope: 'group' } : x)); setLore(free); setJokes(free); }
    }} />;
  if (panel === 'timeline') return <Timeline comps={comps} lore={lore} jokes={jokes} messages={msgs} onBack={goBack} />;
  if (panel === 'cowork') return <Cowork comps={comps} profile={profile}
    onFocus={(mins, buddy) => startFocus(mins, buddy, { silent: true })}
    onEndFocus={() => endFocus({ silent: true })}
    onTogether={(ids) => ids.forEach((id) => didTogether(id, 'cowork'))}
    onSay={(comp, text) => post({ role: 'assistant', companion: comp, content: text, ts: Date.now() })}
    onBack={goBack} />;
  if (panel === 'space') {
    return (
      <CompanionSpace
        comps={comps} bonds={bonds} positions={spacePos}
        onPositions={(next) => setSpacePos((p) => ({ ...(p._room ? { _room: p._room } : {}), ...next }))   /* a build without rooms never drops one */}
        onBonds={setBonds}
        onInteract={(id, kind) => bumpCloseness([id], kind)}
        lore={lore}
        onOpenProfile={(id) => setPanel({ profile: id })}
        onToday={() => openPanel('plan', true)}
        onCheckIn={() => openPanel('checkin', true)}
        onChat={() => setPanel(null)}
        onBack={goBack}
      />
    );
  }
  if (panel === 'settings') {
    return (
      <Settings
        profile={profile} comps={comps} autoSpeak={autoSpeak} trialStart={trialStart}
        cloud={cloud} authed={authed} email={email} onEmail={onEmail} sync={sync} onSignIn={onSignIn} onSignOut={onSignOut} onSignOutAll={onSignOutAll} onEraseCloud={onEraseCloud}
        onRestoring={onRestoring} onAutoSpeak={setAutoSpeak} onUpdateProfile={onUpdateProfile}
        voiceCall={voiceCall} onVoiceCall={setVoiceCall}
        pushFrequency={pushFreq} onPushFrequency={setPushFreq}
        pushSchedule={pushSched} onPushSchedule={setPushSched}
        ambientAlerts={ambientAlerts} onAmbientAlerts={setAmbientAlerts}
        onSleepAll={() => setComps((p) => p.map((c) => (c.status === 'awake' ? { ...c, status: 'sleeping' } : c)))}
        onWakeAll={() => setComps((p) => p.map((c) => (c.status === 'sleeping' ? { ...c, status: 'awake' } : c)))}
        onReset={onReset} work={work} onAbility={setAbility}
        msgs={msgs} onNotAge={(id, why) => setMsgs((p) => p.map((x) => (x.id === id ? { ...x, notAge: why } : x)))}
        onBack={goBack}
      />
    );
  }
  if (panel === 'memories' || panel?.memories) {
    return <MemoryCenter key={panel.memories || 'all'} start={panel.memories || 'all'} memories={memStore} memoryRules={memRules} comps={comps} msgs={msgs} onDeleteMessage={removeOne} summaries={summaries} onRemoveSummary={(id) => { setSummaries((l) => l.filter((x) => x.id !== id)); forgetIdsOf([id]); }} onChange={changeMemories} onBack={panel.memories ? () => setPanel({ profile: panel.memories }) : goBack} />;
  }
  // From a profile: the same thing in every companion's memory, not one copy.
  const onMemory = (compId, id, fn) => changeMemories((st) => { const g = listMemories(st.memories, comps).find((x) => x.copies.some((c) => c.comp === compId && c.id === id)); return g ? fn(st, g) : st; });
  if (panel && panel.profile) {
    const pc = comps.find((c) => c.id === panel.profile);
    if (pc) {
      const witnessed = new Set(witnessedBy(pc, msgs));
      return (
        <CompanionProfile
          companion={pc} under18={profile?.ageGroup === 'under18'} trialStart={trialStart} history={msgs.filter((m) => witnessed.has(m) || m.conversationId === LEGACY)} comps={comps} bonds={bonds}
          memories={memStore[pc.id] || []} onShareMemory={living.length > 1 ? (id) => onMemory(pc.id, id, (st, g) => setAudience(st, g, 'everyone', living.map((c) => c.id))) : undefined}
          onForgetMemory={(id) => onMemory(pc.id, id, (st, g) => forgetMemory(st, g))}
          onMemories={() => setPanel({ memories: pc.id })}
          remembers={memoryOn(memRules)} hides={(what, grown) => { const who = { id: pc.id, mode: 'private' }; return grown ? !mayShow(memRules, what, who) : offLimits(memRules, what, who); }}
          onResetGrown={() => setComps((p) => p.map((c) => { if (c.id !== pc.id) return c; const r = resetGrown(c); return customize(r, { grow: r.grow }); }))}
          onCustomize={(updates) => setComps((p) => p.map((c) => (c.id === pc.id ? customize(c, updates) : c)))}
          onBack={goBack}
          onPrivate={() => { setChatMode(pc.id); setPanel(null); }}
          onSleepToggle={() => { togSleep(pc.id); setPanel(null); }}
          onDelete={() => { delComp(pc.id); setPanel(null); }}
          onUnlock={() => { setPanel(null); setUnlock({ companion: pc, onResult: (ok) => { if (ok) markPurchased(pc.id); } }); }}
        />
      );
    }
  }
  return null;
}
