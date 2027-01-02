import React from 'react';
import { C } from '../theme.js';
import { Shell } from '../components/ui.jsx';
import TabBar from '../components/TabBar.jsx';
import Avatar from '../components/Avatar.jsx';
import { dailyGuidance, companionOfDay } from '../lib/horoscope.js';
import { currentActivity } from '../lib/presence.js';

// "For you" — a hub for the user-centric tools (their own wellbeing, reflection,
// keepsakes and settings). The You tab. Each tile opens a full panel.
const TILES = [
  { key: 'memories', em: '💭', title: 'Memories', sub: 'What they know about you' },
  { key: 'today', em: '🔮', title: 'Today', sub: 'Your cosmic weather' },
  { key: 'mood', em: '📈', title: 'Mood insights', sub: 'Your check-in trends' },
  { key: 'breathe', em: '🌬️', title: 'Breathe', sub: 'Calm in a minute' },
  { key: 'habits', em: '✅', title: 'Habits', sub: 'Track your daily habits' },
  { key: 'values', em: '🧭', title: 'Values', sub: 'Your north star' },
  { key: 'vault', em: '🔒', title: 'Private vault', sub: 'Just for you' },
  { key: 'duo', em: '💫', title: 'Compatibility', sub: 'You & a friend' },
  { key: 'journal', em: '📓', title: 'Journal', sub: 'Your own pages' },
  { key: 'timeline', em: '🕰️', title: 'Timeline', sub: 'Your story together' },
  { key: 'settings', em: '⚙️', title: 'Settings', sub: 'Voice, help, privacy' },
  { key: 'card', em: '🖼️', title: 'Cosmic card', sub: 'Share your chart' },
];

export default function ForYou({ profile, comps = [], onNav, onTab, toCheck = 0, onOpenCompanion }) {
  const sign = profile?.astrologyMatching === false ? null : profile?.astrology?.western;
  const g = sign ? dailyGuidance(sign) : null;
  const cod = sign ? companionOfDay(comps, sign) : null;
  return (
    <Shell fill>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 16px 44px' }}>
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 700 }}>{profile?.name || 'You'}</div>
          <div style={{ fontSize: 12.5, color: C.textSoft, marginTop: 2 }}>{g ? `${g.sym} ${g.headline} · focus: ${g.focus}` : 'A little space that’s just about you.'}</div>
        </div>
        {cod && (
          <button onClick={() => onOpenCompanion?.(cod.comp.id)} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, background: `linear-gradient(120deg, ${cod.accent}22, ${C.surface})`, border: `1px solid ${cod.accent}55`, borderRadius: 16, padding: '13px 14px', marginBottom: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", color: C.text }}>
            <Avatar comp={cod.comp} size={44} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11.5, color: C.textDim, letterSpacing: 1.5, textTransform: 'uppercase' }}>Simulated companion activity</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 1 }}><span style={{ color: cod.accent }}>{cod.comp.name}</span> · {currentActivity(cod.comp)}</div>
            </div>
            <span style={{ color: cod.accent }}>›</span>
          </button>
        )}
        <div className="tile-grid">
          {TILES.map((t) => (
            <button key={t.key} onClick={() => onNav(t.key)} style={{ textAlign: 'left', background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: '14px 14px 16px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", color: C.text }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{t.em}</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{t.title}</div>
              <div style={{ fontSize: 12, color: C.textSoft, marginTop: 1 }}>{t.key === 'memories' && toCheck ? `${toCheck} to check` : t.sub}</div>
            </button>
          ))}
        </div>
        <button onClick={() => onNav('help')} style={{ display: 'block', width: '100%', marginTop: 16, minHeight: 44, background: 'none', border: `1px solid ${C.border}`, borderRadius: 12, color: C.text, fontSize: 14, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Get help now</button>
      </div>
      <TabBar at="you" onGo={onTab} />
    </Shell>
  );
}
