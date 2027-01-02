import React, { useState, useEffect } from 'react';
import { C } from '../theme.js';
import { cap } from '../lib/zodiac.js';
import { Shell } from '../components/ui.jsx';

export default function ZodiacReveal({ profile, onContinue }) {
  const [shown, setShown] = useState(false);
  const [explore, setExplore] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShown(true), 200); return () => clearTimeout(t); }, []);
  if (!explore) return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: 28, textAlign: 'center' }}>
        <span aria-hidden="true" style={{ fontSize: 36, color: C.link }}>✦</span>
        <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 32, lineHeight: 1.1, margin: '12px 0' }}>Choose your companion matching</h1>
        <p style={{ color: C.textSoft, fontSize: 14, lineHeight: 1.6, maxWidth: 340, marginBottom: 24 }}>Astrology is an optional, playful way to explore personalities, not a prediction about who you are.</p>
        <button className="bp" style={{ width: '100%', maxWidth: 320, minHeight: 44, marginBottom: 10 }} onClick={() => setExplore(true)}>Explore astrology matching</button>
        <button className="bg2" style={{ width: '100%', maxWidth: 320, minHeight: 44 }} onClick={() => onContinue(false)}>Skip astrology matching</button>
        <p style={{ color: C.textSoft, fontSize: 12, lineHeight: 1.5, maxWidth: 320, marginTop: 14 }}>Skipping chooses companions independently of your birthday. Astrology tools remain available as optional entertainment.</p>
      </div>
    </Shell>
  );
  const a = profile.astrology;
  const items = [
    { l: 'Western Zodiac', v: `${a.westernData.sym} ${cap(a.western)}`, s: `${a.westernData.el} · ${a.westernData.trait}` },
    { l: 'Chinese Zodiac', v: a.chinese, s: `${a.chineseElement} element` },
    { l: 'Life Path', v: `#${a.lifePath}`, s: 'Numerology' },
    ...(a.vedic ? [{ l: 'Vedic (approx.)', v: `${a.vedic.rashiData.sym} ${cap(a.vedic.rashi)}`, s: `${a.vedic.nakshatra} nakshatra` }] : []),
  ];
  return (
    <Shell>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: 32, textAlign: 'center', opacity: shown ? 1 : 0, transform: shown ? 'none' : 'scale(0.95)', transition: 'all 0.8s' }}>
        <div style={{ fontSize: 56, marginBottom: 20, animation: 'pulse 3s ease-in-out infinite' }}>{a.westernData.sym}</div>
        <p style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 12, letterSpacing: 4, textTransform: 'uppercase', color: C.link, marginBottom: 8 }}>Your Stars</p>
        <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 700, marginBottom: 28 }}>{profile.name}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 300, marginBottom: 32 }}>
          {items.map((it, i) => (
            <div key={i} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 18px', textAlign: 'left', animation: `fadeUp 0.5s ${0.2 + i * 0.15}s both` }}>
              <div style={{ fontSize: 11.5, color: C.textDim, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 3 }}>{it.l}</div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{it.v}</div>
              <div style={{ fontSize: 12, color: C.textSoft, marginTop: 2 }}>{it.s}</div>
            </div>
          ))}
        </div>
        <button className="bp" onClick={() => onContinue(true)}>Meet Your Companions ✦</button>
        <button className="bg2" style={{ marginTop: 10, minHeight: 44 }} onClick={() => setExplore(false)}>Back</button>
      </div>
    </Shell>
  );
}
