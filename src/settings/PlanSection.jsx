import React from 'react';
import { trialDaysLeft } from '../lib/entitlements.js';
import { section, card } from './ui.jsx';
import { C } from '../theme.js';
import { MANAGE_URL } from '../config.js';

export default function PlanSection({ trialStart, premium, setShowPaywall }) {
  const trialLabel = () => {
    if (!trialStart) return 'Free plan · one companion is yours forever';
    const left = trialDaysLeft(trialStart);
    if (left > 0) return `Trial active · ${left} ${left === 1 ? 'day' : 'days'} left`;
    return 'Trial ended · unpurchased companions have limited memory';
  };

  return (
    <>
      <div style={{ height: 10 }} />
      {section('Plan')}
      <div style={{ ...card, display: 'flex', gap: 10, alignItems: 'center' }}><span style={{ fontSize: 16 }}>✦</span><span style={{ fontSize: 12, color: C.textSoft, lineHeight: 1.4 }}>{trialLabel()}</span></div>

      <div style={{ height: 10 }} />
      {section('Other Plus')}
      {premium ? (
        <div style={{ ...card }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: MANAGE_URL ? 10 : 0 }}>
            <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, background: `${C.glow2}1f`, border: `1px solid ${C.glow2}66`, fontSize: 11, color: C.glow2, fontWeight: 700 }}>✦ Plus</span>
            <span style={{ fontSize: 12.5, color: C.textSoft }}>Active — premium model unlocked</span>
          </div>
          {MANAGE_URL && <a href={MANAGE_URL} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: C.glow1, textDecoration: 'none' }}>Manage subscription ›</a>}
        </div>
      ) : (
        <button onClick={() => setShowPaywall(true)} style={{ ...card, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: `1px solid ${C.glow2}55` }}>
          <div><div style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>Upgrade to Other Plus</div><div style={{ fontSize: 11, color: C.textDim }}>Smarter companions, unlimited messages, natural voice</div></div>
          <span style={{ color: C.glow2, fontWeight: 700 }}>›</span>
        </button>
      )}
    </>
  );
}
