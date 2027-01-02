import React from 'react';
import { C } from '../theme.js';

// Small formatting helpers shared by the chat's pieces.
export const menuBtn = { background: 'none', border: `1px solid ${C.border}`, borderRadius: 5, padding: '6px 9px', color: C.textSoft, cursor: 'pointer', fontSize: 12, fontFamily: "'DM Sans',sans-serif" };

export function highlight(text, q) {
  if (!q) return text;
  const parts = String(text).split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'));
  return parts.map((p, i) => (p.toLowerCase() === q.toLowerCase()
    ? <mark key={i} style={{ background: `${C.glow1}66`, color: C.text, borderRadius: 3, padding: '0 1px' }}>{p}</mark>
    : <React.Fragment key={i}>{p}</React.Fragment>));
}

export function humanizeAway(ms) {
  const h = ms / 3600000;
  if (h < 2) return 'a little while';
  if (h < 24) return `${Math.round(h)} hours`;
  const d = h / 24;
  return d < 2 ? 'a day' : `${Math.round(d)} days`;
}

export function fmtTime(ts) {
  try { return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
}
export function fmtDay(ts) {
  const d = new Date(ts); const now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return d.toLocaleDateString([], { weekday: 'long' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: now.getFullYear() === d.getFullYear() ? undefined : 'numeric' });
}
