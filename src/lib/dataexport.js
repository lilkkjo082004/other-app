// Data export & portability — assembles a human-readable copy of the user's
// data (profile, companions, full chat transcript, journals, goals, mood
// history, habits, values) as Markdown. The PRIVATE VAULT is deliberately
// excluded. Complements the JSON backup (which is for restore); this is for the
// user to read/keep/take with them (GDPR/CCPA portability spirit).
import { loadHabits, streakOf, freqLabel, scheduleLabel } from './habits.js';
import { loadValues } from './values.js';
import { GROUP, dmCompanion, isDm } from './conversations.js';

const fmtDate = (ts) => { try { return new Date(ts).toLocaleString(); } catch (e) { return ''; } };
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function buildReadableExport(session = {}) {
  const p = session.profile || {};
  const a = p.astrology || {};
  const L = [];
  L.push('# My Other data export');
  L.push(`_Exported ${new Date().toLocaleString()}_`, '');

  L.push('## Profile');
  L.push(`- Name: ${p.name || '—'}`);
  if (p.dob) L.push(`- Birthday: ${p.dob}`);
  if (p.occupation) L.push(`- Occupation: ${p.occupation}`);
  if (a.western) L.push(`- Sun sign: ${cap(a.western)}${a.westernData ? ` (${a.westernData.el})` : ''}`);
  if (a.chinese) L.push(`- Chinese zodiac: ${a.chinese}${a.chineseElement ? ` · ${a.chineseElement}` : ''}`);
  if (a.lifePath) L.push(`- Life path: ${a.lifePath}`);
  if (a.vedic?.rashi) L.push(`- Vedic moon: ${cap(a.vedic.rashi)} · ${a.vedic.nakshatra}`);
  L.push('');

  const comps = (session.companions || []).filter((c) => c && c.status !== 'deleted');
  if (comps.length) {
    L.push('## Companions');
    for (const c of comps) L.push(`- **${c.name}** (${c.pronouns || 'they/them'})${c.zodiac ? ` · ${cap(c.zodiac)}` : ''}${c.personality ? ` — ${c.personality}` : ''}`);
    L.push('');
  }

  const values = loadValues();
  if ((values.chosen || []).length || values.intention) {
    L.push('## Values & intention');
    if (values.chosen?.length) L.push(`- Values: ${values.chosen.join(', ')}`);
    if (values.intention) L.push(`- North star: ${values.intention}`);
    L.push('');
  }

  const habits = loadHabits();
  if (habits.length) {
    L.push('## Habits');
    for (const h of habits) { const s = streakOf(h); L.push(`- ${h.em || '•'} ${h.text} — ${scheduleLabel(h)} · ${freqLabel(h)}${s ? ` · 🔥 ${s}` : ''}`); }
    L.push('');
  }

  const goals = session.goals || [];
  if (goals.length) {
    L.push('## Goals');
    for (const g of goals) L.push(`- [${g.done ? 'x' : ' '}] ${g.text}`);
    L.push('');
  }

  const ci = session.checkins;
  if (ci?.history?.length) {
    L.push('## Mood history');
    L.push(`Current streak: ${ci.streak || 0} day(s).`, '');
    for (const h of [...ci.history].sort((x, y) => (x.d < y.d ? -1 : 1))) L.push(`- ${h.d}: ${h.mood}`);
    L.push('');
  }

  const journal = session.journal || [];
  if (journal.length) {
    L.push('## Journal');
    for (const e of journal) { L.push(`### ${fmtDate(e.ts)}`); if (e.prompt) L.push(`_${e.prompt}_`); L.push(e.text || '', ''); }
  }

  const msgs = (session.messages || []).filter((m) => m.role === 'user' || (m.role === 'assistant' && m.content));
  if (msgs.length) {
    // One section per conversation, so private chats stay identifiable.
    const names = new Map((session.companions || []).map((c) => [c.id, c.name]));
    const convs = [...new Set(msgs.map((m) => m.conversationId))];
    for (const conv of convs) {
      L.push(conv === GROUP ? '## Group chat' : isDm(conv) ? `## Private chat with ${names.get(dmCompanion(conv)) || 'a companion'}` : '## Earlier chats (from before private and group were separated)', '');
      for (const m of msgs.filter((x) => x.conversationId === conv)) {
        const who = m.role === 'user' ? (p.name || 'You') : (m.companion?.name || 'Companion');
        const when = m.ts ? ` _(${fmtDate(m.ts)})_` : '';
        const body = m.kind === 'photo' ? '[shared a photo]' : (m.content || '');
        if (body) L.push(`**${who}**${when}: ${body}`, '');
      }
    }
  }

  L.push('---', 'Your private vault is intentionally NOT included in this export.', 'Other · Extratac LLC');
  return L.join('\n');
}

export function downloadReadableExport(session) {
  const md = buildReadableExport(session);
  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `other-my-data-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
