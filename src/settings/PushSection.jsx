import React, { useState, useEffect } from 'react';
import { pushConfigured, pushSupported, isSubscribed, disablePush, enablePush, localNotify, testPush } from '../lib/push.js';
import { section, card, Toggle } from './ui.jsx';
import { C } from '../theme.js';

export default function PushSection({ authed, pushSchedule, onPushSchedule, onAmbientAlerts, ambientAlerts }) {
  const showPush = pushConfigured() && pushSupported() && authed;
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushErr, setPushErr] = useState(null);
  useEffect(() => {
    if (showPush) isSubscribed().then(setPushOn).catch(() => {});
  }, [showPush]);
  async function togglePush() {
    if (pushBusy) return;
    setPushErr(null); setPushBusy(true);
    try {
      if (pushOn) { await disablePush(); setPushOn(false); }
      else { await enablePush(); setPushOn(true); if (!pushSchedule) saveTimes(['09:00']); }
    } catch (e) { setPushErr(String(e.message || e)); }
    setPushBusy(false);
  }
  // Check-in schedule: user-chosen wall-clock times in their own timezone.
  const localTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };
  const times = pushSchedule?.times || [];
  const [newTime, setNewTime] = useState('09:00');
  // Merge-preserve the rest of the schedule (quiet hours, tone) when saving.
  const savePush = (patch) => onPushSchedule?.({
    times: [...new Set(times)].sort(), tz: localTz(),
    quietStart: pushSchedule?.quietStart || '', quietEnd: pushSchedule?.quietEnd || '',
    tone: pushSchedule?.tone || 'standard',
    types: pushSchedule?.types || {},
    titles: pushSchedule?.titles === true,
    ...patch,
  });
  // Notification-type switches (default on). Event/task reminders and check-ins
  // are independently toggleable; the cron honors these on the synced schedule.
  const pushTypes = pushSchedule?.types || {};
  const typeOn = (k) => pushTypes[k] !== false;
  const saveType = (k, v) => savePush({ types: { ...pushTypes, [k]: v } });
  const saveTimes = (next) => savePush({ times: [...new Set(next)].sort() });
  const addTime = () => { if (/^\d{2}:\d{2}$/.test(newTime) && !times.includes(newTime)) saveTimes([...times, newTime]); };
  const removeTime = (t) => saveTimes(times.filter((x) => x !== t));
  const fmtTime = (t) => { const [h, m] = t.split(':').map(Number); const ap = h < 12 ? 'AM' : 'PM'; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`; };

  const [pushTest, setPushTest] = useState(null);
  const [testBusy, setTestBusy] = useState(false);
  async function runPushTest() {
    if (testBusy) return;
    setPushTest(null); setTestBusy(true);
    let local = false;
    try { local = await localNotify(); } catch (e) { /* ignore */ }
    let result;
    try { result = await testPush(); }
    catch (e) { result = { ok: false, message: String(e.message || e) }; }
    setPushTest({ ...result, local });
    setTestBusy(false);
  }

  return (
    <>
      {showPush && (
        <>
          <div style={{ height: 10 }} />
          {section('Notifications')}
          <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: 1, paddingRight: 10 }}>
              <div style={{ fontSize: 13 }}>Push notifications</div>
              <div style={{ fontSize: 11, color: C.textDim }}>Let your companions reach you when the app is closed</div>
              {pushErr && <div style={{ fontSize: 11, color: C.danger, marginTop: 4 }}>{pushErr}</div>}
            </div>
            <Toggle on={pushOn} onClick={togglePush} label="Push notifications" />
          </div>
          {pushOn && (
            <div style={{ ...card }}>
              <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>What to send</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1 }}><div style={{ fontSize: 13 }}>Event & task reminders</div><div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5 }}>Tasks and calendar events with a time, shortly before</div></div>
                <Toggle on={typeOn('events')} onClick={() => saveType('events', !typeOn('events'))} label="Event & task reminders" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                <div style={{ flex: 1 }}><div style={{ fontSize: 13 }}>Companion check-ins</div><div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5 }}>A hello, or how something you mentioned went, at the times you choose</div></div>
                <Toggle on={typeOn('checkins')} onClick={() => saveType('checkins', !typeOn('checkins'))} label="Companion check-ins" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                <div style={{ flex: 1 }}><div style={{ fontSize: 13 }}>Habit reminders</div><div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5 }}>For habits with the 🔔 turned on, a companion nudges you at the habit's time — even when the app is closed. (Daily &amp; specific-weekday habits.)</div></div>
                <Toggle on={typeOn('habits')} onClick={() => saveType('habits', !typeOn('habits'))} label="Habit reminders" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                <div style={{ flex: 1 }}><div style={{ fontSize: 13 }}>Show what a reminder is about</div><div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.5 }}>Off: notifications only say you have a reminder. On: they show its title, so anyone who sees your lock screen can read it. Private and personal ones stay hidden as far as the app can tell.</div></div>
                <Toggle on={pushSchedule?.titles === true} onClick={() => savePush({ titles: pushSchedule?.titles !== true })} label="Show what a reminder is about" />
              </div>
            </div>
          )}
          {pushOn && (
            <div style={{ ...card }}>
              <button onClick={runPushTest} disabled={testBusy} aria-label="Send a test notification" style={{ width: '100%', padding: '10px 0', borderRadius: 9, cursor: testBusy ? 'default' : 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 13, background: 'transparent', border: `1px solid ${C.glow1}`, color: C.link, fontWeight: 600, opacity: testBusy ? 0.6 : 1 }}>
                {testBusy ? 'Sending…' : 'Send a test notification'}
              </button>
              {pushTest && (
                <div style={{ fontSize: 12, lineHeight: 1.5, marginTop: 10 }}>
                  <div style={{ color: pushTest.ok ? C.glow1 : C.danger }}>
                    {pushTest.ok ? '✓ ' : '⚠ '}{pushTest.message}
                  </div>
                  {pushTest.ok && pushTest.local && (
                    <div style={{ color: C.textDim, marginTop: 6 }}>
                      Two test notifications were sent — one shown directly by this browser, one through the server. How many actually appeared on your screen?
                    </div>
                  )}
                  {pushTest.ok && !pushTest.local && (
                    <div style={{ color: C.textDim, marginTop: 6 }}>
                      (Couldn’t show a direct browser test — notification permission may be off for this site.)
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {pushOn && (
            <div style={{ ...card }}>
              <div style={{ fontSize: 13, marginBottom: 2 }}>Check-in times</div>
              <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12 }}>When your companions reach out, in your local time. Add as many as you like.</div>
              {times.length === 0 ? (
                <div style={{ fontSize: 12, color: C.textDim, marginBottom: 12 }}>No times set — your companions will stay quiet until you add one.</div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                  {times.map((t) => (
                    <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 8px 6px 12px', borderRadius: 999, background: `${C.glow1}1e`, border: `1px solid ${C.glow1}`, color: C.link, fontSize: 12.5, fontWeight: 600 }}>
                      {fmtTime(t)}
                      <button aria-label={`Remove ${fmtTime(t)}`} onClick={() => removeTime(t)} style={{ background: 'none', border: 'none', color: C.link, cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 2px' }}>×</button>
                    </span>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} aria-label="New check-in time"
                  style={{ flex: 1, padding: '9px 10px', borderRadius: 9, background: C.surface, border: `1px solid ${C.border}`, color: C.text, fontFamily: "'DM Sans',sans-serif", fontSize: 13, colorScheme: 'dark' }} />
                <button onClick={addTime} aria-label="Add check-in time" style={{ padding: '9px 18px', borderRadius: 9, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, background: `${C.glow1}22`, border: `1px solid ${C.glow1}`, color: C.link }}>Add</button>
              </div>
              <div style={{ fontSize: 11, color: C.textDim, marginTop: 10 }}>Times are checked about every 15 minutes, so a check-in may arrive a few minutes after the time you set.</div>
            </div>
          )}
          {pushOn && onAmbientAlerts && (
            <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ flex: 1, paddingRight: 10 }}>
                <div style={{ fontSize: 13 }}>Conversation alerts</div>
                <div style={{ fontSize: 11, color: C.textDim }}>Sometimes ping you when your companions are chatting with each other</div>
              </div>
              <Toggle label="Conversations between companions" on={ambientAlerts !== false} onClick={() => onAmbientAlerts(!(ambientAlerts !== false))} />
            </div>
          )}
          {pushOn && (
            <div style={{ ...card }}>
              <div style={{ fontSize: 13, marginBottom: 2 }}>Quiet hours</div>
              <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12 }}>No check-ins during this window (your local time). Great for sleep.</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="time" aria-label="Quiet hours start" value={pushSchedule?.quietStart || ''} onChange={(e) => savePush({ quietStart: e.target.value })} style={{ flex: 1, padding: '9px 10px', borderRadius: 9, background: C.surface, border: `1px solid ${C.border}`, color: C.text, fontFamily: "'DM Sans',sans-serif", fontSize: 13, colorScheme: 'dark' }} />
                <span style={{ fontSize: 12, color: C.textDim }}>to</span>
                <input type="time" aria-label="Quiet hours end" value={pushSchedule?.quietEnd || ''} onChange={(e) => savePush({ quietEnd: e.target.value })} style={{ flex: 1, padding: '9px 10px', borderRadius: 9, background: C.surface, border: `1px solid ${C.border}`, color: C.text, fontFamily: "'DM Sans',sans-serif", fontSize: 13, colorScheme: 'dark' }} />
                {(pushSchedule?.quietStart || pushSchedule?.quietEnd) && <button onClick={() => savePush({ quietStart: '', quietEnd: '' })} aria-label="Clear quiet hours" style={{ background: 'none', border: 'none', color: C.textDim, fontSize: 16, cursor: 'pointer' }}>×</button>}
              </div>
            </div>
          )}
          {pushOn && (
            <div style={{ ...card }}>
              <div style={{ fontSize: 13, marginBottom: 10 }}>Tone</div>
              <div style={{ display: 'flex', gap: 7 }}>
                {[['gentle', 'Gentle'], ['standard', 'Standard'], ['chatty', 'Chatty']].map(([k, lbl]) => {
                  const on = (pushSchedule?.tone || 'standard') === k;
                  return <button key={k} onClick={() => savePush({ tone: k })} style={{ flex: 1, padding: '9px 0', borderRadius: 9, border: `1px solid ${on ? C.glow1 : C.border}`, background: on ? `${C.glow1}1f` : 'transparent', color: on ? C.glow1 : C.textSoft, fontSize: 12.5, fontWeight: on ? 700 : 500, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{lbl}</button>;
                })}
              </div>
              <div style={{ fontSize: 11, color: C.textDim, marginTop: 8 }}>How often and how warmly your companions reach out.</div>
            </div>
          )}
        </>
      )}
    </>
  );
}
