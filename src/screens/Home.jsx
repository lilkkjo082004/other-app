import React, { useState } from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import TabBar from '../components/TabBar.jsx';
import Avatar from '../components/Avatar.jsx';
import { dailyGuidance, companionOfDay } from '../lib/horoscope.js';
import { checkinDue } from '../lib/checkin.js';
import { initHabits, saveHabits, toggleToday, doneToday, dueToday } from '../lib/habits.js';

// Home — the app's landing screen: a warm launcher that surfaces everything
// (chat, cowork, the space, the "for you" tools) instead of burying them in a
// menu. Everything routes back into the Chat screen's panels.
export default function Home({ profile, comps, checkins, lastMsg, onOpenChat, onNav, onTab, plan, onTick, onHabitsChange }) {
  const awake = (comps || []).filter((c) => c.status === 'awake');
  const sign = profile?.astrology?.western;
  const g = sign ? dailyGuidance(sign) : null;
  const cod = companionOfDay(comps, sign);
  const dueCheckin = checkinDue(checkins);

  // Today's habits, glanceable + checkable right from Home (mobile & desktop).
  const [habits, setHabits] = useState(() => initHabits());
  const nowTs = Date.now();
  const todayHabits = habits.filter((h) => dueToday(h, nowTs) || doneToday(h, nowTs));
  const habitsDone = todayHabits.filter((h) => doneToday(h, nowTs)).length;
  const toggleHabit = (id) => { const n = toggleToday(habits, id, nowTs); setHabits(n); saveHabits(n); onHabitsChange?.(); };

  const todo = [...(plan?.earlier || []), ...(plan?.today || [])].filter((t) => !t.step).slice(0, 4), more = (plan?.earlier.length || 0) + (plan?.today.length || 0) - todo.length;
  const tiles = [
    { key: 'chat', em: '💬', title: 'Chat', sub: lastMsg ? `${lastMsg.who}: ${lastMsg.text}` : (awake.length ? `${awake.map((c) => c.name).join(', ')}` : 'Your companions'), accent: C.glow1, onClick: onOpenChat },
    { key: 'cowork', em: '🧑‍💻', title: 'Cowork', sub: 'Focus together', accent: C.glow3 || C.glow1, onClick: () => onNav('cowork') },
    { key: 'space', em: '✦', title: 'The Space', sub: 'Where they hang out', accent: C.glow2, onClick: () => onNav('space') },
    { key: 'breathe', em: '🌬️', title: 'Breathe', sub: 'Calm in a minute', accent: C.glow3 || C.glow1, onClick: () => onNav('breathe') },
  ];

  const hour = (() => { try { return new Date().getHours(); } catch (e) { return 12; } })();
  const greet = hour < 5 ? 'Late night' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good night';

  return (
    <Shell fill>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '26px 18px 40px' }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12.5, color: C.textSoft }}>{greet}{profile?.name ? ',' : ''}</div>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{profile?.name || 'Welcome back'}</div>
          {g && <div style={{ fontSize: 12, color: C.textDim, marginTop: 4 }}>{g.sym} {g.headline} · focus: {g.focus}</div>}
        </div>

        {cod && (
          <button onClick={() => onNav({ profile: cod.comp.id })} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, background: `linear-gradient(120deg, ${cod.accent}22, ${C.surface})`, border: `1px solid ${cod.accent}55`, borderRadius: 16, padding: '13px 14px', marginBottom: 8, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", color: C.text }}>
            <Avatar comp={cod.comp} size={44} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: C.textDim, letterSpacing: 1.5, textTransform: 'uppercase' }}>Companion of the day</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 1 }}><span style={{ color: cod.accent }}>{cod.comp.name}</span> {cod.note}</div>
            </div>
            <span style={{ color: cod.accent }}>›</span>
          </button>
        )}

        {dueCheckin && (
          <button onClick={() => onNav('checkin')} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 10, background: C.surface, border: `1px solid ${C.glow3 || C.glow1}55`, borderRadius: 14, padding: '11px 14px', marginBottom: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", color: C.text }}>
            <span style={{ fontSize: 18 }}>🌤️</span>
            <div style={{ flex: 1, fontSize: 13 }}>How are you feeling today? <span style={{ color: C.textDim }}>Daily check-in</span></div>
            <span style={{ color: C.textDim }}>›</span>
          </button>
        )}

        {/* Today, from the plan */}
        <section aria-label="Today" style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: '12px 14px 13px', marginBottom: 14 }}>
          <button onClick={() => onTab('plan')} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, minHeight: 32, background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif" }}><span style={{ fontSize: 15, fontWeight: 600, flex: 1, textAlign: 'left' }}>Today</span><span style={{ color: C.textSoft, fontSize: 13 }}>Open plan ›</span></button>
          {todo.length ? todo.map((t) => <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 42 }}><button role="checkbox" aria-checked={false} aria-label={`Done: ${t.text}`} onClick={() => onTick(t.id)} style={{ width: 40, height: 40, marginLeft: -9, display: 'grid', placeItems: 'center', background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0 }}><span style={{ width: 21, height: 21, borderRadius: 7, border: `2px solid ${C.borderLit}` }} /></button><span style={{ flex: 1, minWidth: 0, fontSize: 14.5, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{t.text}</span></div>)
            : <div style={{ fontSize: 13, color: C.textSoft, marginTop: 4 }}>Nothing on your list for today.</div>}
          {more > 0 && <div style={{ fontSize: 13, color: C.textSoft, marginTop: 4 }}>and {more} more</div>}
        </section>

        {/* Today's habits */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: '12px 14px 13px', marginBottom: 14 }}>
          <button onClick={() => onNav('habits')} aria-label="Open habits" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif", marginBottom: todayHabits.length ? 10 : 2 }}>
            <span style={{ fontSize: 13, fontWeight: 600, flex: 1, textAlign: 'left' }}>Today's habits{todayHabits.length ? ` · ${habitsDone}/${todayHabits.length}` : ''}</span>
            <span style={{ color: C.textDim, fontSize: 14 }}>›</span>
          </button>
          {todayHabits.length === 0 ? (
            <div style={{ fontSize: 12, color: C.textDim }}>{habits.length ? 'Nothing scheduled today — nice.' : 'Set a habit to build your day.'}</div>
          ) : (
            <div className="habit-mini">
              {todayHabits.slice(0, 6).map((h) => {
                const done = doneToday(h, nowTs);
                return (
                  <button key={h.id} onClick={() => toggleHabit(h.id)} aria-label={`${done ? 'Mark not done' : 'Mark done'}: ${h.text}`} style={{ display: 'flex', alignItems: 'center', gap: 9, background: C.bg, border: `1px solid ${done ? C.glow3 : C.border}`, borderRadius: 11, padding: '8px 10px', cursor: 'pointer', color: C.text, fontFamily: "'DM Sans',sans-serif", minWidth: 0 }}>
                    <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: '50%', border: `2px solid ${done ? C.glow3 : C.border}`, background: done ? C.glow3 : 'transparent', color: '#0b0a12', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{done ? '✓' : ''}</span>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', opacity: done ? 0.6 : 1 }}>{h.em} {h.text}</span>
                  </button>
                );
              })}
            </div>
          )}
          {todayHabits.length > 6 && (
            <button onClick={() => onNav('habits')} style={{ marginTop: 8, background: 'none', border: 'none', color: C.glow1, fontSize: 11.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0 }}>+{todayHabits.length - 6} more</button>
          )}
        </div>

        <div className="tile-grid">
          {tiles.map((t) => (
            <button key={t.key} onClick={t.onClick} style={{ minWidth: 0, textAlign: 'left', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: '15px 14px 16px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", color: C.text }}>
              <div style={{ fontSize: 25, marginBottom: 9, color: t.accent }}>{t.em}</div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.title}</div>
              <div style={{ fontSize: 11, color: C.textDim, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.sub}</div>
            </button>
          ))}
        </div>

        <button onClick={() => onNav('help')} style={{ display: 'block', width: '100%', marginTop: 16, minHeight: 44, background: 'none', border: `1px solid ${C.border}`, borderRadius: 12, color: C.text, fontSize: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Get help now</button>
      </div>
      <TabBar at="home" onGo={onTab} />
    </Shell>
  );
}
