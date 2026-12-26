// Data export & portability — assembles a human-readable copy of the user's
// data (profile, companions, full chat transcript, journals, goals, mood
// history, habits, values) as Markdown. The PRIVATE VAULT is deliberately
// excluded. Complements the JSON backup (which is for restore); this is for the
// user to read/keep/take with them (GDPR/CCPA portability spirit).
import { loadHabits, streakOf, freqLabel, scheduleLabel } from './habits.js';
import { loadValues } from './values.js';
import { GROUP, dmCompanion, isDm } from './conversations.js';
import { dayOf } from './work.js';
import { listMemories } from './memorycenter.js';
import { memoryKindLabel } from './memory.js';
import { rulesOf, forgottenText, fineToKeep } from './memoryrules.js';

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
    for (const g of goals) { L.push(`- [${g.done ? 'x' : ' '}] ${g.text}${g.due ? ` (${g.due})` : ''}`); for (const s of g.steps || []) L.push(`  - [${s.done ? 'x' : ' '}] ${s.text}${s.due ? ` (${s.due})` : ''}`); }
    L.push('');
  }

  const w = session.work;
  if (w?.projects?.length) {
    L.push('## Projects');
    for (const p of w.projects) { L.push(`- **${p.name}** (${p.status})${p.about ? `: ${p.about}` : ''}`); for (const s of p.steps || []) L.push(`  - [${s.done ? 'x' : ' '}] ${s.text}${s.due ? ` (${s.due})` : ''}`); for (const n of p.notes || []) if (!n.by || (fineToKeep(n.text) && !forgottenText(session.memoryRules, n.text))) L.push(`  - Note: ${n.text}`); }
    L.push('');
  }
  if (w?.tasks?.length) { L.push('## Tasks'); for (const t of w.tasks) L.push(`- [${t.done ? 'x' : ' '}] ${t.text}${t.due ? ` (${t.due})` : ''}`); L.push(''); }
  if (session.summaries?.some((s) => s.points.length)) { L.push('## Notes of long chats'); for (const s of session.summaries) for (const p of s.points) if (fineToKeep(p) && !forgottenText(session.memoryRules, p)) L.push(`- ${p}`); L.push(''); }

  const known = memoryExport(session);
  if (known.memories.length || known.never_remember.length) {
    L.push('## What companions remember', '_The memory page has a fuller download, with where each one came from._', '');
    for (const m of known.memories) L.push(`- ${m.text}${m.date ? ` (${m.date})` : ''} — known by ${m.known_by.join(', ') || 'no one now'}${m.may_come_up_in_group ? '' : ', in private only'}`);
    if (known.never_remember.length) L.push('', `Never remember: ${known.never_remember.join(', ')}`);
    L.push('', known.forgotten, '');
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
  a.href = url; a.download = `other-my-data-${dayOf()}.md`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Only the memories: what companions know, where it came from, and what it said
// before. No chats, no journals, nothing about companions.
export function memoryExport({ memories = {}, memoryRules, companions = [], messages = [] }, now = Date.now()) {
  const comps = companions.filter((c) => c.status !== 'deleted'), name = (id) => comps.find((c) => c.id === id)?.name, r = rulesOf(memoryRules), day = (t) => (t ? dayOf(t) : null);      // the person's own day, not the one in Greenwich
  const list = listMemories(memories, comps).map((g) => ({
    text: g.text, kind: memoryKindLabel(g.kind), known_by: g.holders.map(name).filter(Boolean), may_come_up_in_group: g.scope === 'group', confirmed_by_you: g.verified, a_guess: !g.verified && g.confidence === 'guess',
    learned: day(g.createdAt), changed: day(g.editedAt), date: day(g.at), done: day(g.done), ...(g.count > 1 ? { times: g.count } : {}),
    came_from: g.from ? { said_on: day(g.from.ts), message: messages.find((m) => m.id === g.from.id)?.content || null } : null,
    earlier_versions: g.history.filter((h) => !forgottenText(memoryRules, h.text)).map((h) => ({ text: h.text, until: day(h.until), because: h.why === 'changed' ? 'it changed' : 'it was wrong' })),
  }));
  return { exported: new Date(now).toISOString(), memories: list, waiting_for_your_answer: r.pending.filter((p) => !forgottenText(memoryRules, p.text) && !(p.vs && forgottenText(memoryRules, p.vs.text))).map((p) => ({ text: p.text, ...(p.vs ? { instead_of: p.vs.text } : {}) })), never_remember: r.topics.map((t) => t.text), forgotten: `${r.blocks.filter((b) => !b.fix && !(b.allow || []).length).length} things are kept from coming back. Their wording isn't stored, so it can't be listed.` };
}
export function memoryExportText(session, now) {
  const x = memoryExport(session, now), L = ['# What my companions remember', '', `Exported ${dayOf(now)}. ${x.memories.length} memories.`, ''];
  for (const kind of [...new Set(x.memories.map((m) => m.kind))]) {
    L.push(`## ${kind}`, '');
    for (const m of x.memories.filter((y) => y.kind === kind)) {
      L.push(`- ${m.text}${m.date ? ` (${m.date})` : ''}${m.done ? `, done ${m.done}` : ''}${m.times ? `, ${m.times} times` : ''}`, `  - Known by ${m.known_by.join(', ')}${m.may_come_up_in_group ? '' : ', in private only'}. ${m.confirmed_by_you ? 'Confirmed by you' : m.a_guess ? 'A guess' : 'Said by you'}${m.learned ? `, ${m.learned}` : ''}.`);
      if (m.came_from?.message) L.push(`  - From: "${m.came_from.message.replace(/\s+/g, ' ').slice(0, 200)}"`);
      for (const h of m.earlier_versions) L.push(`  - Before ${h.until}: "${h.text}" (${h.because})`);
    }
    L.push('');
  }
  if (x.waiting_for_your_answer.length) L.push('## Waiting for your answer', '', ...x.waiting_for_your_answer.map((p) => `- ${p.text}${p.instead_of ? ` (instead of: ${p.instead_of})` : ''}`), '');
  if (x.never_remember.length) L.push('## Never remember', '', ...x.never_remember.map((t) => `- ${t}`), '');
  return [...L, x.forgotten, ''].join('\n');
}
export function downloadMemories(session, format = 'text') {
  const json = format === 'json', blob = new Blob([json ? JSON.stringify(memoryExport(session), null, 2) : memoryExportText(session)], { type: json ? 'application/json' : 'text/markdown' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `other-memories-${dayOf()}.${json ? 'json' : 'md'}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
