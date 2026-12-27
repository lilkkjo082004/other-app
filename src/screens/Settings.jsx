import React, { useState, useEffect } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import { cap } from '../lib/zodiac.js';
import { fetchEntitlement } from '../lib/api.js';
import { LegalLink } from './Legal.jsx';
import Paywall from '../components/Paywall.jsx';
import ProfileEdit from './ProfileEdit.jsx';
import { section, card } from '../settings/ui.jsx';
import AccountSection from '../settings/AccountSection.jsx';
import PushSection from '../settings/PushSection.jsx';
import VoiceSection from '../settings/VoiceSection.jsx';
import LocationSection from '../settings/LocationSection.jsx';
import CalendarSection from '../settings/CalendarSection.jsx';
import AbilitiesSection from '../settings/AbilitiesSection.jsx';
import PlanSection from '../settings/PlanSection.jsx';
import ComfortSection from '../settings/ComfortSection.jsx';
import OnDeviceSection from '../settings/OnDeviceSection.jsx';
import DataSection from '../settings/DataSection.jsx';

export default function Settings({ onRestoring, work, onAbility, profile, comps, autoSpeak, trialStart, cloud, authed, email, onEmail, sync, onSignIn, onSignOut, onSignOutAll, onEraseCloud, onAutoSpeak, onUpdateProfile, voiceCall, onVoiceCall, pushFrequency, onPushFrequency, pushSchedule, onPushSchedule, ambientAlerts, onAmbientAlerts, onSleepAll, onWakeAll, onReset, onBack }) {
  const [editing, setEditing] = useState(false);
  const [ent, setEnt] = useState(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const premium = !!ent?.active;
  const loadEnt = () => fetchEntitlement().then(setEnt).catch(() => {});
  useEffect(() => { loadEnt(); }, [authed]);

  const living = comps.filter((c) => c.status !== 'deleted');
  const allAwake = living.length > 0 && living.every((c) => c.status === 'awake');

  if (editing) return <ProfileEdit profile={profile} onSave={(u) => { onUpdateProfile?.(u); setEditing(false); }} onBack={() => setEditing(false)} />;

  return (
    <Shell fill>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${C.border}` }}>
        <button aria-label="Back" onClick={onBack} style={{ background: 'none', border: 'none', color: C.textSoft, fontSize: 20, cursor: 'pointer' }}>←</button>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Settings</span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 40px' }}>
        {section('You')}
        <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flexShrink: 0, width: 48, height: 48, borderRadius: '50%', border: `1px solid ${C.border}`, background: profile.photo ? `center/cover no-repeat url(${profile.photo})` : C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.textSoft, fontSize: 18, fontWeight: 600, overflow: 'hidden' }}>
            {!profile.photo && (profile.name || '?').trim().charAt(0).toUpperCase()}
          </div>
          <div><div style={{ fontSize: 14, fontWeight: 600 }}>{profile.name}</div>{profile.occupation && <div style={{ fontSize: 11.5, color: C.textDim }}>{profile.occupation}</div>}</div>
        </div>
        {profile.astrology && <div style={{ ...card, display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.textSoft, fontSize: 13 }}>Stars</span><span style={{ fontSize: 13, fontWeight: 500 }}>{profile.astrology.westernData.sym} {cap(profile.astrology.western)}</span></div>}
        <div style={{ ...card, display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.textSoft, fontSize: 13 }}>Mode</span><span style={{ fontSize: 13, fontWeight: 500 }}>{profile.ageGroup === 'under18' ? 'Under 18 (friendship only)' : (profile.ageVerified ? '18+ · verified' : '18+')}</span></div>
        {profile.heardYoung && <p style={{ fontSize: 12, color: C.textSoft, lineHeight: 1.5, margin: '-4px 2px 12px' }}>You said in a chat that you’re under 18, so the rules for under 18 apply. Your birthday here wasn’t changed.</p>}
        {onUpdateProfile && (
          <button onClick={() => setEditing(true)} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", border: `1px solid ${C.glow1}55`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><div style={{ fontSize: 13, color: C.link, fontWeight: 500 }}>Edit profile</div><div style={{ fontSize: 11, color: C.textDim }}>Update your details & preferences anytime</div></div>
            <span style={{ color: C.link }}>›</span>
          </button>
        )}

        <AccountSection {...{ onSignOutAll, onEraseCloud, onReset, cloud, authed, email, sync, onEmail, onSignOut, onSignIn }} />

        <AbilitiesSection {...{ work, onAbility }} />

        <PushSection {...{ authed, pushSchedule, onPushSchedule, onAmbientAlerts, ambientAlerts }} />

        <VoiceSection {...{ comps, living, autoSpeak, onAutoSpeak, onVoiceCall, voiceCall }} />

        <LocationSection />

        <CalendarSection {...{ cloud, authed }} />

        <div style={{ height: 10 }} />
        {section('Companions')}
        <button onClick={allAwake ? onSleepAll : onWakeAll} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><div style={{ fontSize: 13 }}>{allAwake ? 'Put everyone to sleep' : 'Wake everyone'}</div><div style={{ fontSize: 11, color: C.textDim }}>{allAwake ? 'Quiet the whole room' : 'Bring everyone back'}</div></div>
          <span style={{ color: C.textDim }}>›</span>
        </button>

        <PlanSection {...{ trialStart, premium, setShowPaywall }} />

        <ComfortSection />

        <OnDeviceSection />

        <div style={{ height: 10 }} />
        {section('Legal')}
        <div style={{ ...card }}>
          <div style={{ fontSize: 13, marginBottom: 4 }}><LegalLink docKey="tos" style={{ textDecoration: 'none', color: C.text }}>Terms of Service ›</LegalLink></div>
          <div style={{ fontSize: 13, marginBottom: 4 }}><LegalLink docKey="privacy" style={{ textDecoration: 'none', color: C.text }}>Privacy Policy ›</LegalLink></div>
          <div style={{ fontSize: 13, marginBottom: 4 }}><LegalLink docKey="disclaimer" style={{ textDecoration: 'none', color: C.text }}>Disclaimer & Terms of Use ›</LegalLink></div>
          <div style={{ fontSize: 13 }}><LegalLink docKey="safety" style={{ textDecoration: 'none', color: C.text }}>Crisis Resources & Safety ›</LegalLink></div>
        </div>

        <DataSection {...{ onReset, authed, onRestoring }} />
      </div>
      {showPaywall && <Paywall premium={premium} uid={ent?.uid} email={email} onRefresh={loadEnt} onClose={() => setShowPaywall(false)} />}
    </Shell>
  );
}
