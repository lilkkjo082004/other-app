import React, { useState, useEffect } from 'react';
import { C } from '../theme.js';
import { Shell, Prog, Pills, Checks } from '../components/ui.jsx';
import { STEPS, ACTIVITIES, CUISINES, DIETARY, VIBES, COMMUNICATION, RELATIONSHIP, LOVE_LANG, NEEDS, SOCIAL_ID, VALUES, RECHARGE, SUPPORT_STYLE } from '../data/onboarding.js';
import { ageTier } from '../lib/age.js';
import { adultsOnly } from '../config.js';
import { confirmAdult } from '../lib/aifetch.js';

const DRAFT_KEY = 'other_onboarding_v1';
const loadDraft = () => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'); } catch (e) { return {}; } };

export default function Onboarding({ onComplete }) {
  const draft0 = loadDraft();
  const [step, setStep] = useState(Math.min(draft0._step || 0, STEPS.length - 1));
  const [d, setD] = useState(draft0.data || {});
  const [txt, setTxt] = useState('');
  const [sel, setSel] = useState([]);
  const [anim, setAnim] = useState(false);
  const [dir, setDir] = useState('f');
  const [subs, setSubs] = useState({});
  const [fillSubs, setFillSubs] = useState(null);
  const sid = STEPS[step];

  useEffect(() => {
    const ex = d[sid];
    if (sid === 'activitySubs') { setSubs(ex || {}); setFillSubs(null); return; }
    if (Array.isArray(ex)) setSel(ex);
    else if (typeof ex === 'string') setTxt(ex);
    else { setSel([]); setTxt(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Persist a resumable draft so a refresh mid-onboarding doesn't lose progress.
  useEffect(() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ data: d, _step: step })); } catch (e) { /* ignore */ } }, [d, step]);

  const go = (n, dr) => { setDir(dr); setAnim(true); setTimeout(() => { setStep(n); setAnim(false); }, 200); };
  const save = (val) => {
    const u = { ...d, [sid]: val };
    if (step < STEPS.length - 1) { setD(u); go(step + 1, 'f'); }
    else { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } onComplete(u); }
  };
  const back = () => step > 0 && go(step - 1, 'b');
  const tog = (v) => setSel((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));
  const togSub = (a, v) => setSubs((p) => ({ ...p, [a]: (p[a] || []).includes(v) ? (p[a] || []).filter((x) => x !== v) : [...(p[a] || []), v] }));

  const sx = dir === 'f' ? '-14px' : '14px';
  const Back = () => (step > 0 ? <button onClick={back} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: C.textSoft, fontSize: 13, cursor: 'pointer', padding: '4px 0', marginBottom: 8, fontFamily: "'DM Sans',sans-serif" }}>← Back</button> : null);
  const Q = ({ icon, q, sub }) => (
    <>
      <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
      <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 600, marginBottom: sub ? 4 : 10, lineHeight: 1.3 }}>{q}</h2>
      {sub && <p style={{ color: C.textSoft, fontSize: 12, marginBottom: 12, lineHeight: 1.5 }}>{sub}</p>}
    </>
  );
  const inputStyle = { width: '100%', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: '13px 16px', fontSize: 15, color: C.text, outline: 'none' };
  const taStyle = { width: '100%', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 12, fontSize: 13, color: C.text, outline: 'none', resize: 'none', lineHeight: 1.5 };

  const W = (ch) => (
    <Shell fill>
      <Prog s={step} t={STEPS.length} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 22px 22px', opacity: anim ? 0 : 1, transform: anim ? `translateX(${sx})` : 'none', transition: 'all 0.2s', overflowY: 'auto' }}>{ch}</div>
    </Shell>
  );

  if (sid === 'name') return W(<><Back /><Q icon="✦" q="What should we call you?" /><input autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && txt.trim() && save(txt.trim())} placeholder="Your name..." style={inputStyle} /><button className="bp" disabled={!txt.trim()} onClick={() => save(txt.trim())} style={{ marginTop: 10, width: '100%' }}>Continue</button></>);

  if (sid === 'dob') return W(<><Back /><Q icon="☽" q="When were you born?" sub="We use this to match you with compatible companions." /><input type="date" value={txt} onChange={(e) => setTxt(e.target.value)} style={{ ...inputStyle, colorScheme: 'dark' }} /><button className="bp" disabled={!txt} onClick={() => save(txt)} style={{ marginTop: 10, width: '100%' }}>Reveal My Stars</button></>);

  if (sid === 'ageGroup') {
    const tier = ageTier(d.dob);
    // The first beta is for adults only (owner, 2027-01-02). Nothing has been sent anywhere yet.
    if (adultsOnly() && (tier === 'under13' || tier === 'minor')) return W(<><Back /><Q icon="🔒" q="This beta is for adults" sub="For now, Other is only for people 18 and older. Nothing you entered has left this device. If you typed the wrong birthday, go back and fix it." /><button className="bp" onClick={() => { confirmAdult(false); try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } window.location.reload(); }} style={{ width: '100%', marginBottom: 10 }}>Erase what I entered</button><button className="bg2" onClick={back} style={{ width: '100%' }}>← Change my birthday</button></>);
    if (tier === 'under13') return W(<><Back /><Q icon="🔒" q="You need to be at least 13" sub="Other isn't available to anyone under 13. If you entered the wrong birthday, go back and fix it — otherwise, please come back when you're older." /><button className="bg2" onClick={back} style={{ width: '100%' }}>← Change my birthday</button></>);
    if (tier === 'minor') return W(<><Back /><Q icon="🛡️" q="You're in friendship mode" sub="Because you're under 18, your companions stay strictly platonic and age-appropriate, with extra safety on at all times. This can't be changed while you're a minor." /><button className="bp" onClick={() => save('under18')} style={{ width: '100%' }}>Got it — continue</button></>);
    if (tier === 'adult') return W(<><Back /><Q icon="🔞" q="Confirm you're 18 or older" sub="Your birthday says you're an adult. Confirming unlocks companions with romantic and mature themes. Misrepresenting your age is a violation of our Terms." /><button className="bp" onClick={() => save('18+')} style={{ width: '100%', marginBottom: 10 }}>I confirm I'm 18 or older</button><p style={{ fontSize: 11, color: C.textDim, textAlign: 'center' }}>Not 18 yet? <button onClick={back} style={{ background: 'none', border: 'none', color: C.link, cursor: 'pointer', fontSize: 11, fontFamily: "'DM Sans',sans-serif", padding: 0 }}>Go back</button></p></>);
    // No usable birth date — fall back to a self-declared check.
    return W(<><Back /><Q icon="🔒" q="One quick check —" sub="Please confirm your age." /><Checks opts={[{ v: '18+', label: "I'm 18 or older", em: '✓' }, ...(adultsOnly() ? [] : [{ v: 'under18', label: "I'm under 18", em: '✓' }])]} sel={sel} onTog={(v) => save(v)} /></>);
  }

  // Everything after the age gate is optional personalization — offer a quick
  // start here (name + birthday + age check are done) for people in a hurry.
  // All of it can be filled in later via Settings → Edit profile.
  const finishNow = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
    onComplete(d);
  };

  if (sid === 'vibe') return W(<><Back /><Q icon="◈" q="What energy do you gravitate toward?" sub="Pick all that resonate." /><Checks opts={VIBES} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button>
    <button onClick={finishNow} style={{ marginTop: 12, width: '100%', background: 'none', border: `1px dashed ${C.border}`, borderRadius: 12, padding: '11px', color: C.textSoft, fontSize: 12.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>⚡ Quick start — skip the rest, meet your companions now</button>
    <p style={{ fontSize: 11.5, color: C.textDim, textAlign: 'center', marginTop: 6 }}>You can fill everything in later under Settings → Edit profile.</p></>);

  if (sid === 'communication') return W(<><Back /><Q icon="◆" q="How do you like to communicate?" sub="Select all that fit." /><Checks opts={COMMUNICATION} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'occupation') return W(<><Back /><Q icon="💼" q="What do you do?" sub="Helps your companions understand your world." /><input autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save(txt.trim())} placeholder="Designer, student, nurse..." style={inputStyle} /><button className="bp" onClick={() => save(txt.trim())} style={{ marginTop: 10, width: '100%' }}>{txt.trim() ? 'Continue' : 'Skip'}</button></>);

  if (sid === 'relationship') return W(<><Back /><Q icon="♡" q="Relationship situation?" sub="Pick all that apply." /><Checks opts={RELATIONSHIP} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'loveLang') return W(<><Back /><Q icon="❤️" q="What's your love language?" sub="Pick all that speak to you." /><Checks opts={LOVE_LANG} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'needs') return W(<><Back /><Q icon="✧" q="What do you wish you had more of?" sub="Select all that resonate." /><Checks opts={NEEDS} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'socialId') return W(<><Back /><Q icon="❖" q="How would your closest friend describe you?" sub="Pick all that fit." /><Checks opts={SOCIAL_ID} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'values') return W(<><Back /><Q icon="✦" q="What matters most to you?" sub="The things you'd want a close friend to just… get. Pick all that ring true." /><div style={{ maxHeight: 360, overflowY: 'auto', marginBottom: 12 }}><Checks opts={VALUES} sel={sel} onTog={tog} /></div><button className="bp" onClick={() => save(sel)} style={{ width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'recharge') return W(<><Back /><Q icon="🔋" q="How do you recharge?" sub="When you're drained, what fills you back up?" /><Checks opts={RECHARGE} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'aboutYou') return W(<><Back /><Q icon="💬" q="In your own words — what's going on in your life?" sub="Anything you'd want a new friend to know: what you're navigating, chasing, or carrying right now. No pressure to be polished." /><textarea autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} rows={5} placeholder="I just moved to a new city and I'm figuring things out. Working toward…" style={taStyle} /><button className="bp" onClick={() => save(txt.trim() || 'not specified')} style={{ marginTop: 10, width: '100%' }}>{txt.trim() ? 'Continue' : 'Skip'}</button></>);

  if (sid === 'supportStyle') return W(<><Back /><Q icon="🫶" q="When you're going through it, what helps most?" sub="So your companions know how to show up for you. Pick all that fit." /><Checks opts={SUPPORT_STYLE} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'activities') return W(<><Back /><Q icon="🎯" q="What do you like to do?" sub="Pick all your activities and hobbies." /><div style={{ maxHeight: 360, overflowY: 'auto', marginBottom: 12 }}><Checks opts={ACTIVITIES.map((a) => ({ v: a.id, label: a.label, em: a.em }))} sel={sel} onTog={tog} /></div><button className="bp" onClick={() => save(sel)} style={{ width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'activitySubs') {
    const picked = (d.activities || []).map((id) => ACTIVITIES.find((a) => a.id === id)).filter(Boolean);
    if (fillSubs === null) return W(<><Back /><Q icon="🎯" q="Want to get specific?" sub="Drill down into your interests, or let your companions learn later." /><button className="bp" onClick={() => setFillSubs(true)} style={{ width: '100%', marginBottom: 8 }}>Fill out now</button><button className="bg2" onClick={() => save({})} style={{ width: '100%' }}>I'll tell my companions later</button></>);
    return W(<><Back /><Q icon="🎯" q="Drill down into your interests" sub="Check off what you're into within each category." /><div style={{ maxHeight: 380, overflowY: 'auto', paddingRight: 4 }}>{picked.map((act) => <div key={act.id} style={{ marginBottom: 14 }}><div style={{ fontSize: 11, fontWeight: 600, color: C.link, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}><span>{act.em}</span>{act.label}</div><Pills opts={act.subs} sel={subs[act.id] || []} onTog={(v) => togSub(act.id, v)} /></div>)}</div><button className="bp" onClick={() => save(subs)} style={{ marginTop: 10, width: '100%' }}>Continue</button></>);
  }

  if (sid === 'cuisineLove') return W(<><Back /><Q icon="🍽️" q="Cuisines you love?" sub="Pick all your favorites." /><div style={{ maxHeight: 340, overflowY: 'auto', marginBottom: 12 }}><Pills opts={CUISINES} sel={sel} onTog={tog} /></div><button className="bp" onClick={() => save(sel)} style={{ width: '100%' }}>{sel.length ? `Continue (${sel.length})` : 'Skip'}</button></>);

  if (sid === 'cuisineDislike') return W(<><Back /><Q icon="🚫" q="Cuisines you don't like?" sub="So companions know what NOT to suggest." /><div style={{ maxHeight: 340, overflowY: 'auto', marginBottom: 12 }}><Pills opts={CUISINES} sel={sel} onTog={tog} /></div><div style={{ display: 'flex', gap: 8 }}><button className="bg2" onClick={() => save([])} style={{ flex: 1 }}>None</button><button className="bp" onClick={() => save(sel)} style={{ flex: 1 }}>Continue{sel.length ? ` (${sel.length})` : ''}</button></div></>);

  if (sid === 'dietary') return W(<><Back /><Q icon="🥗" q="Dietary preferences?" sub="Select all that apply." /><Checks opts={DIETARY.map((x) => ({ v: x, label: x }))} sel={sel} onTog={tog} /><button className="bp" onClick={() => save(sel)} style={{ marginTop: 12, width: '100%' }}>{sel.length ? 'Continue' : 'Skip'}</button></>);

  if (sid === 'favMovies') return W(<><Back /><Q icon="🎬" q="Favorite movies or shows?" sub="Name a few." /><textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={3} placeholder="The Office, Spirited Away, Breaking Bad..." style={taStyle} /><button className="bp" onClick={() => save(txt.trim() || 'not specified')} style={{ marginTop: 10, width: '100%' }}>{txt.trim() ? 'Continue' : 'Skip'}</button></>);

  if (sid === 'favMusic') return W(<><Back /><Q icon="🎵" q="Favorite music artists?" sub="Who's on repeat?" /><textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={3} placeholder="SZA, Tyler the Creator, BTS..." style={taStyle} /><button className="bp" onClick={() => save(txt.trim() || 'not specified')} style={{ marginTop: 10, width: '100%' }}>{txt.trim() ? 'Continue' : 'Skip'}</button></>);

  return W(<div />);
}
