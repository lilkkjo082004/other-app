import { useRef, useEffect } from 'react';
import { scanLocation, shouldNudgePlace, markPlaceNudged } from '../lib/location.js';
import { dmId, modeOfConv, dmCompanion, LEGACY, isDm } from '../lib/conversations.js';
import { offLimits } from '../lib/memoryrules.js';
import { knowsAll } from '../lib/work.js';
import { proactiveCompanion } from '../lib/ai.js';
import { mayStart } from '../lib/identity.js';
import { calmEnabled } from '../lib/comfort.js';
import { speakAs } from '../lib/voice.js';
import { actionStart, actionTitle } from '../lib/actions.js';
import { pickReminder, loadReminded, markReminded, whenPhrase } from '../lib/reminders.js';
import { harmful, heldBack } from '../lib/actiongate.js';
import { toldPaused, markPausedTold, habitToRemind, loadHabits, markHabitReminded, remindKey, formatDuration } from '../lib/habits.js';

// Said instead of a reminder that is paused, so it never just stops. Fixed words: nothing is
// asked of the AI, and what the reminder was about isn't repeated.
const PAUSED = 'One of your reminders is paused. Other doesn’t remind you of plans where someone could get hurt, and it may have read yours that way by mistake. Look for it in Plan, Habits or your calendar: with other words, it comes back. If anyone isn’t safe, “Get help now” is in the menu.';

// Reminders a companion raises: a saved place nearby, the calendar, and habits.
export function useNudges({ freshen = async () => {}, loadingRef, focusRef, comps, profile, post, setTyping, setLoading, homeOf, profFor, msgsRef, autoSpeak, upcoming, chatMode, work, may = () => true, rulesNow = () => undefined }) {
  // On-device location nudge: when the user is near a saved favorite spot, a
  // companion points it out and suggests something. Proximity is computed
  // locally (lib/location.js) — precise coordinates never leave the device.
  const placeBusyRef = useRef(false);
  useEffect(() => {
    let alive = true;
    async function check() {
      if (!may('places')) return;
      if (!alive || placeBusyRef.current || loadingRef.current) return;
      if (focusRef.current && Date.now() < focusRef.current) return; // quiet during focus
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const awake = comps.filter((c) => c.status === 'awake' && mayStart(c));
      if (!awake.length) return;
      let res;
      try { res = await scanLocation(); } catch (e) { return; }
      if (!alive || !res) return;
      const hit = res.near;
      // A place the user keeps returning to was auto-saved as a favorite.
      if (res.auto) {
        const c = awake[Math.floor(Math.random() * awake.length)];
        const name = profile?.name || 'you';
        post({ why: 'places', role: 'assistant', companion: c, content: `I've noticed you come around here a lot lately, ${name} — I saved this spot as a favorite ✦ Rename it in Settings whenever you like.`, ts: Date.now() });
      }
      if (!hit || !shouldNudgePlace(hit.place.id)) return;
      placeBusyRef.current = true;
      markPlaceNudged(hit.place.id);
      const c = awake[Math.floor(Math.random() * awake.length)];
      setTyping(c); setLoading(true);
      try {
        const conv = homeOf(c); const mode = modeOfConv(conv);
        await freshen();
        const t = await proactiveCompanion(c, profFor(c, mode), mode, comps, msgsRef.current, 'place', '', hit.place.name);
        if (alive) { const put = post({ why: 'places', role: 'assistant', companion: c, content: t, ts: Date.now() }, conv); if (put !== false && autoSpeak && !calmEnabled()) speakAs(t, c); }
      } catch (e) { /* ignore */ }
      setTyping(null); setLoading(false);
      placeBusyRef.current = false;
    }
    const first = setTimeout(check, 6000);
    const iv = setInterval(check, 5 * 60 * 1000);
    return () => { alive = false; clearTimeout(first); clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Proactive calendar reminders: when something on the user's calendar is
  // coming up soon, a companion brings it up unprompted — like a friend who
  // remembered. Sources are all on-device: shared Google events (`upcoming`)
  // and any plans/reminders a companion made (message actions). Each event is
  // mentioned at most once (lib/reminders.js), and never during a focus session
  // or while the tab is hidden.
  const remindBusyRef = useRef(false);
  const habitBusyRef = useRef(false);
  const calEvents = () => {
    const out = [];
    for (const e of upcoming) { const t = Date.parse(e.when); if (t) out.push({ title: e.title, when: t, allDay: e.allDay }); }
    // Tasks with a reminder. One shared with a single companion is raised by them, in private.
    const alive = comps.filter((c) => c.status !== 'deleted').map((c) => c.id);
    for (const t of (work?.tasks || [])) if (t.at && !t.done) { const all = comps.every((c) => c.status === 'deleted' || knowsAll(work, t, c.id, 'group', alive, c.joinedAt)), one = all ? null : comps.find((c) => c.status === 'awake' && knowsAll(work, t, c.id, 'private', alive, c.joinedAt)); if (all || one) out.push({ title: t.text, from: t.from, edited: (t.edits?.text || 0) > (t.ts || 0), when: t.at, allDay: false, conv: one ? dmId(one.id) : undefined }); }
    for (const m of msgsRef.current || []) {
      const a = m.action;
      if (a && (a.type === 'calendar' || a.type === 'reminder')) {
        const t = Date.parse(actionStart(a)) || +actionStart(a);
        // Private plans whose companion is asleep or gone stay quiet in chat
        // (the calendar entry itself still stands).
        const dm = dmCompanion(m.conversationId);
        if (dm && !comps.some((c) => c.id === dm && c.status === 'awake')) continue;
        if (m.conversationId === LEGACY) continue;
        if (t) out.push({ title: actionTitle(a), all: [actionTitle(a), a.notes].filter(Boolean).join('. '), from: { id: m.id }, when: t, allDay: false, conv: m.conversationId, since: m.ts || 0 });
      }
    }
    return out.map((e) => (heldBack(e.all || e.title, { msgs: msgsRef.current, from: e.from, edited: e.edited, minor: profile?.ageGroup === 'under18' }) ? { ...e, held: true } : e));
  };
  useEffect(() => {
    let alive = true;
    async function check() {
      if (!may('reminders')) return;
      if (!alive || remindBusyRef.current || loadingRef.current) return;
      if (focusRef.current && Date.now() < focusRef.current) return; // quiet during focus
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const awake = comps.filter((c) => c.status === 'awake');
      if (!awake.length) return;
      const now = Date.now();
      const due = pickReminder(calEvents(), now, loadReminded());
      if (!due) return;
      remindBusyRef.current = true;
      // Plans made in a private chat are only ever raised there, by that companion.
      const owner = due.event.conv && isDm(due.event.conv) ? awake.find((x) => x.id === dmCompanion(due.event.conv)) : null;
      const there = awake.filter((x) => !(x.joinedAt && due.event.since !== undefined && due.event.since < x.joinedAt)), c = owner || there[Math.floor(Math.random() * there.length)];      // not someone who joined after it was made
      if (!c) { remindBusyRef.current = false; return; }
      markReminded(due.key, now);
      const conv = owner ? due.event.conv : homeOf(c);
      // A title is old words too: one on a subject that is off limits isn't sent.
      const title = offLimits(rulesNow(), due.event.title, { id: null, mode: 'group' }) ? 'something on your list' : due.event.title;
      const focus = `${title} — ${whenPhrase(due.event, now)}`;
      if (due.event.held) { post({ why: 'reminders', role: 'assistant', companion: c, content: PAUSED, local: true, ts: Date.now() }, conv); remindBusyRef.current = false; return; }
      setTyping(c); setLoading(true);
      try {
        const mode = modeOfConv(conv);
        await freshen();
        const t = await proactiveCompanion(c, profFor(c, mode), mode, comps, msgsRef.current, 'calendar', '', focus);
        if (alive) { const put = post({ why: 'reminders', role: 'assistant', companion: c, content: t, ts: Date.now() }, conv); if (put !== false && autoSpeak && !calmEnabled()) speakAs(t, c); }
      } catch (e) { /* ignore */ }
      setTyping(null); setLoading(false);
      remindBusyRef.current = false;
    }
    const first = setTimeout(check, 8000);
    const iv = setInterval(check, 3 * 60 * 1000);
    return () => { alive = false; clearTimeout(first); clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upcoming, comps, chatMode, work]);

  // Habit reminders (opt-in per habit): when a reminded habit is due and its
  // time has arrived, a companion gives a gentle in-chat nudge — at most once
  // per habit per day. Same posture as the calendar/goal nudges above.
  useEffect(() => {
    let alive = true;
    async function check() {
      if (!may('reminders')) return;
      if (!alive || habitBusyRef.current || loadingRef.current) return;
      if (focusRef.current && Date.now() < focusRef.current) return; // quiet during focus
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const awake = comps.filter((c) => c.status === 'awake');
      if (!awake.length) return;
      const now = Date.now();
      const h = habitToRemind(loadHabits().filter((x) => !(harmful(x.text) && toldPaused(x))), now);
      if (!h) return;
      habitBusyRef.current = true;
      markHabitReminded(remindKey(h, now), now);
      const c = awake[Math.floor(Math.random() * awake.length)];
      if (harmful(h.text)) { markPausedTold(h); post({ why: 'reminders', role: 'assistant', companion: c, content: PAUSED, local: true, ts: Date.now() }, homeOf(c)); habitBusyRef.current = false; return; }
      setTyping(c); setLoading(true);
      try {
        const habitFocus = `${h.em} ${h.text}${h.duration ? ` for ${formatDuration(h.duration)}` : ''}`;
        const conv = homeOf(c); const mode = modeOfConv(conv);
        await freshen();
        const t = await proactiveCompanion(c, profFor(c, mode), mode, comps, msgsRef.current, 'habit', '', habitFocus);
        if (alive) { const put = post({ why: 'reminders', role: 'assistant', companion: c, content: t, ts: Date.now() }, conv); if (put !== false && autoSpeak && !calmEnabled()) speakAs(t, c); }
      } catch (e) { /* ignore */ }
      setTyping(null); setLoading(false);
      habitBusyRef.current = false;
    }
    const first = setTimeout(check, 12000);
    const iv = setInterval(check, 5 * 60 * 1000);
    return () => { alive = false; clearTimeout(first); clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps, chatMode]);
}
