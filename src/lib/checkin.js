// Daily check-in: a warm once-a-day "how are you?" that records a mood and
// builds a (no-pressure) streak + a little mood history. Lives in the session.
// Once a day means the person's own day, not the one in Greenwich.
import { dayOf } from './work.js';
export const dayStr = (ts = Date.now()) => dayOf(ts);
const before = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };
// Days used to be counted in UTC, so an evening check-in could be saved under tomorrow.
// One that lies ahead can only be that, and was made today. The rest stay as they are.
export function ownDays(ci, now = Date.now()) {
  const today = dayStr(now); if (!ci || !((ci.last || '') > today || (ci.history || []).some((h) => h.d > today))) return ci;
  const seen = new Set(), history = (ci.history || []).map((h) => (h.d > today ? { ...h, d: today } : h)).filter((h) => !seen.has(h.d) && seen.add(h.d)); return { ...ci, last: ci.last > today ? today : ci.last, history };
}

// The mood options offered in the check-in card.
export const CHECKIN_MOODS = [
  { key: 'great', em: '😄', label: 'Great', color: '#5fd39a' },
  { key: 'good', em: '🙂', label: 'Good', color: '#7bc47f' },
  { key: 'okay', em: '😐', label: 'Okay', color: '#c9c267' },
  { key: 'low', em: '😔', label: 'Low', color: '#e0935f' },
  { key: 'anxious', em: '😰', label: 'Anxious', color: '#e0686f' },
];
export const moodColor = (k) => (CHECKIN_MOODS.find((m) => m.key === k)?.color || '#6b6880');

export function checkinDue(ci) { return (ci?.last || '') !== dayStr(); }

export function recordCheckin(ci, mood, note = '', now = Date.now()) {
  const today = dayStr(now);
  const yesterday = before(today);
  const prev = ci?.last || '';
  // Re-checking the same day updates today's entry without inflating the streak.
  const streak = prev === today ? (ci?.streak || 1) : prev === yesterday ? (ci?.streak || 0) + 1 : 1;
  const entry = { d: today, mood };
  if (note && note.trim()) entry.note = note.trim().slice(0, 300);
  const history = [entry, ...((ci?.history) || []).filter((h) => h.d !== today)].slice(0, 60);
  return { last: today, streak, history };
}
