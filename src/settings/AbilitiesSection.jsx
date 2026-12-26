import React from 'react';
import { C } from '../theme.js';
import { section, card, Toggle } from './ui.jsx';
import { ABILITIES, STARTS, can } from '../lib/abilities.js';

// What companions may help with, and what they may bring up on their own.
export default function AbilitiesSection({ work, onAbility }) {
  const rows = (list, key, what) => list.map(([k, t, d]) => (
    <div key={k} style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ flex: 1 }}><div style={{ fontSize: 14 }}>{t}</div><div style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, marginTop: 2 }}>{d}</div></div>
      <Toggle label={`${what}: ${t}`} on={can(work, key(k))} onClick={() => onAbility(key(k), !can(work, key(k)))} />
    </div>));
  return (
    <>
      <div style={{ height: 10 }} />{section('What companions can help with')}{rows(ABILITIES, (k) => k, 'Help with')}
      <div style={{ height: 10 }} />{section('What they may bring up')}
      <p style={{ fontSize: 12.5, color: C.textSoft, lineHeight: 1.5, margin: '0 2px 8px' }}>In the app. Each such message says why it’s there. To stop just one companion from writing first, use their profile.</p>
      {rows(STARTS, (k) => `start:${k}`, 'Bring up')}
    </>
  );
}
