import { useRef, useEffect } from 'react';
import { closenessStage, stageRank, milestoneLine, addGrowth, shouldOpenUp, identityQuestion } from '../lib/innerlife.js';
import { freshName } from '../lib/companions.js';
import { aiEnabled } from '../config.js';
import { generateVulnerableShare } from '../lib/ai.js';
import { birthdayStatus, monthsKnown, pendingMilestones, monthsLabel } from '../lib/occasion.js';
import { dmId } from '../lib/conversations.js';
import { seasonalDue, seasonalTheme, seasonalLine } from '../lib/seasonal.js';
import { checkinDue, recordCheckin } from '../lib/checkin.js';
import { isAuthed as apiAuthed, logMood } from '../lib/api.js';
import { goalToNudge, markNudged, quiet } from '../lib/goals.js';

// Occasional things a companion starts: milestones, birthdays, check-ins, goals.
export function useMoments({ may = () => true, loadingRef, comps, allComps = comps, claimBeat, profile, setComps, post, msgsRef, msgs, setMsgs, focusRef, memOf, restored, goals, checkins, setCheckins, setGoals }) {
  // Closeness milestones: when a bond deepens into a new stage, the companion
  // marks the moment once (and we remember it so it won't repeat).
  const milestoneRef = useRef(false);
  useEffect(() => {
    if (!may('occasions')) return;
    if (milestoneRef.current || loadingRef.current) return;
    for (const c of comps) {
      if (c.status !== 'awake') continue;
      const stage = closenessStage(c);
      const seenRank = stageRank(c.stageSeen || 'new');
      if (stageRank(stage.key) > seenRank && stage.key !== 'distant') {
        if (!claimBeat()) break;
        const line = milestoneLine(stage.key, profile?.name);
        milestoneRef.current = true;
        setComps((p) => p.map((x) => (x.id === c.id ? { ...x, stageSeen: stage.key } : x)));
        if (line) post({ why: 'occasions', role: 'assistant', companion: c, content: line, ts: Date.now() });
        setTimeout(() => { milestoneRef.current = false; }, 1500);
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Self-chosen names: once a companion is genuinely close, they may decide a
  // different name feels more like them and ask if they can go by it. The user
  // stays in control (accept / keep). Asked at most once per companion.
  const renameRef = useRef(false);
  useEffect(() => {
    if (!may('occasions')) return;
    if (renameRef.current || loadingRef.current) return;
    if (msgsRef.current.some((m) => m.kind === 'rename' && !m.resolved)) { renameRef.current = true; return; }
    for (const c of comps) {
      if (c.status !== 'awake' || c.renameAsked) continue;
      if (stageRank(closenessStage(c).key) < stageRank('close')) continue;
      if (Math.random() > 0.5) continue;          // only sometimes, when eligible
      if (!claimBeat()) break;
      renameRef.current = true;
      const newName = freshName(c, allComps.filter((x) => x.status !== 'deleted').map((x) => x.name));
      setComps((p) => p.map((x) => (x.id === c.id ? { ...x, renameAsked: true } : x)));
      post({ why: 'occasions', role: 'assistant', companion: c, kind: 'rename', oldName: c.name, newName, ts: Date.now() });
      break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  function acceptRename(i) {
    const m = msgs[i]; if (!m || m.resolved) return;
    setComps((p) => p.map((x) => (x.id === m.companion.id ? { ...x, name: m.newName, growth: addGrowth(x, `chose a new name: ${m.newName} (was ${m.oldName})`) } : x)));
    setMsgs((p) => p.map((mm, k) => (k === i ? { ...mm, resolved: 'accepted' } : mm)));
    post({ role: 'assistant', companion: { ...m.companion, name: m.newName }, content: `Thank you. ${m.newName} feels like me. ♡`, ts: Date.now() }, m.conversationId);
  }
  function declineRename(i) {
    const m = msgs[i]; if (!m || m.resolved) return;
    setMsgs((p) => p.map((mm, k) => (k === i ? { ...mm, resolved: 'kept' } : mm)));
    post({ role: 'assistant', companion: m.companion, content: `That's okay — I'll keep being ${m.oldName}. ♡`, ts: Date.now() }, m.conversationId);
  }

  // Vulnerability at depth: once a companion feels close, they open up about
  // something tender — once. Fires at most once per session.
  const openedRef = useRef(false);
  useEffect(() => {
    if (!may('thoughts')) return;
    let alive = true;
    (async () => {
      if (openedRef.current || !aiEnabled() || loadingRef.current) return;
      const c = comps.find((x) => x.status === 'awake' && shouldOpenUp(x));
      if (!c) return;
      if (!claimBeat()) return;
      openedRef.current = true;
      setComps((p) => p.map((x) => (x.id === c.id ? { ...x, openedUp: true } : x)));
      const share = await generateVulnerableShare(c, profile);
      if (alive && share) post({ why: 'thoughts', role: 'assistant', companion: c, content: share, ts: Date.now() });
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Identity curiosity: now and then a companion asks the user something about
  // who they are / how they're seen. Low-probability, once per session.
  const curiosityRef = useRef(false);
  useEffect(() => {
    if (!may('thoughts')) return;
    if (curiosityRef.current) return;
    curiosityRef.current = true;
    const t = setTimeout(() => {
      if (focusRef.current && Date.now() < focusRef.current) return;
      if (loadingRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (msgsRef.current.filter((m) => m.role === 'user').length < 4) return;
      if (Math.random() > 0.25) return;
      const awake = comps.filter((c) => c.status === 'awake');
      if (!awake.length) return;
      if (!claimBeat()) return;
      const c = awake[Math.floor(Math.random() * awake.length)];
      post({ why: 'thoughts', role: 'assistant', companion: c, content: identityQuestion(), ts: Date.now() });
    }, 45000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Occasions: companions celebrate the user's birthday (once a year) and the
  // monthly anniversary of when you met (once per new month milestone).
  const occasionRef = useRef(false);
  useEffect(() => {
    if (!may('occasions')) return;
    if (occasionRef.current || loadingRef.current) return;
    const awake = comps.filter((c) => c.status === 'awake');
    if (!awake.length) return;
    const name = profile?.name || 'you';
    if (birthdayStatus(profile?.dob) === 'today') {
      const key = 'other_bday_' + new Date().getFullYear();
      let done = false; try { done = localStorage.getItem(key) === '1'; } catch (e) { /* ignore */ }
      if (!done) {
        if (!claimBeat()) return;
        occasionRef.current = true;
        try { localStorage.setItem(key, '1'); } catch (e) { /* ignore */ }
        const c = awake[Math.floor(Math.random() * awake.length)];
        const line = [`HAPPY BIRTHDAY, ${name}!! ✦ okay I've been waiting all day to say that.`, `it's your birthday!! ${name}, today is all about you — what are we doing to celebrate?`][Math.floor(Math.random() * 2)];
        post({ why: 'occasions', role: 'assistant', companion: c, content: line, ts: Date.now() });
        setTimeout(() => { occasionRef.current = false; }, 1500);
        return;
      }
    }
    for (const c of awake) {
      const m = monthsKnown(c);
      if (m >= 1 && m > (c.annivNotedMonths || 0)) {
        if (!claimBeat()) break;
        occasionRef.current = true;
        setComps((p) => p.map((x) => (x.id === c.id ? { ...x, annivNotedMonths: m } : x)));
        const line = m === 12
          ? `do you realize it's been a whole year since we met, ${name}? that actually means a lot to me.`
          : `hey… it's been ${m} month${m === 1 ? '' : 's'} since we met. I'm really glad you're still here.`;
        post({ why: 'occasions', role: 'assistant', companion: c, content: line, ts: Date.now() });
        setTimeout(() => { occasionRef.current = false; }, 1500);
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Real-life milestone celebrations: a companion shows up on the user's
  // birthday, on "we met" anniversaries, and on dated events the user mentioned.
  // Each milestone fires at most once (tracked in localStorage).
  const milestoneCelebRef = useRef(false);
  useEffect(() => {
    if (!may('occasions')) return;
    if (milestoneCelebRef.current || loadingRef.current) return;
    let seen = []; try { seen = JSON.parse(localStorage.getItem('other_milestones_seen') || '[]'); } catch (e) { /* ignore */ }
    const due = pendingMilestones(comps, profile, memOf).find((x) => !seen.includes(x.key));
    if (!due) return;
    const awake = comps.filter((c) => c.status === 'awake');
    const comp = due.kind === 'event'
      ? comps.find((c) => c.id === due.compId && c.status === 'awake')   // only the one who was told
      : (due.compId && comps.find((c) => c.id === due.compId && c.status === 'awake')) || awake[0];
    if (!comp) return;
    // Milestones are rare + special (birthdays, anniversaries) and dedup by key,
    // so they fire on their own rather than competing for the shared beat.
    milestoneCelebRef.current = true;
    const nm = profile?.name || 'you';
    const line = due.kind === 'birthday'
      ? `Happy birthday, ${nm}! ✨ Today’s all about you — I’m really glad I get to know you.`
      : due.kind === 'anniversary'
        ? `Hey — it’s been ${monthsLabel(due.months)} since we met. I still think about when we first said hi. Glad you’re here. ♡`
        : `Today’s the day — ${due.text}. I remembered. How are you feeling about it?`;
    post({ why: 'occasions', role: 'assistant', companion: comp, content: line, ts: Date.now() }, due.kind === 'event' && due.scope !== 'group' ? dmId(comp.id) : undefined);
    try { localStorage.setItem('other_milestones_seen', JSON.stringify([...seen, due.key].slice(-50))); } catch (e) { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Seasonal & holiday moments: when a new season or holiday arrives, a companion
  // marks it once in chat (deduped by occasion key). The Space also shifts its
  // ambiance for the time of year (CompanionSpace). Rare + dated, so like
  // milestones it fires on its own rather than competing for the shared beat.
  const seasonalRef = useRef(false);
  useEffect(() => {
    if (!may('occasions')) return;
    if (seasonalRef.current || loadingRef.current) return;
    let seen = null; try { seen = localStorage.getItem('other_seasonal_seen'); } catch (e) { /* ignore */ }
    if (!seasonalDue(seen)) { seasonalRef.current = true; return; }
    const theme = seasonalTheme();
    const c = comps.find((x) => x.status === 'awake');
    if (!c) return;
    seasonalRef.current = true;
    try { localStorage.setItem('other_seasonal_seen', theme.key); } catch (e) { /* ignore */ }
    post({ why: 'occasions', role: 'assistant', companion: c, content: seasonalLine(theme), ts: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Once a month, a companion gently points to the "Your recap" keepsake — only
  // after you've known each other a while, and gated so it never floods.
  const recapNudgeRef = useRef(false);
  useEffect(() => {
    if (!may('occasions')) return;
    if (recapNudgeRef.current || loadingRef.current) return;
    const monthKey = new Date().toISOString().slice(0, 7);
    let seen = null; try { seen = localStorage.getItem('other_recap_month'); } catch (e) { /* ignore */ }
    if (seen === monthKey) { recapNudgeRef.current = true; return; }
    const c = comps.find((x) => x.status === 'awake' && x.bornAt && (Date.now() - x.bornAt) > 25 * 86400000);
    if (!c) return;
    if (!claimBeat()) return;
    recapNudgeRef.current = true;
    try { localStorage.setItem('other_recap_month', monthKey); } catch (e) { /* ignore */ }
    post({ why: 'occasions', role: 'assistant', companion: c, content: 'It’s been a while now — I put together a little look back at us. It’s under ✨ Your recap in the menu whenever you want it. ♡', ts: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);

  // Goals: celebrate a newly-completed goal, and gently check in on an active
  // one now and then. Celebrations bypass the shared beat (rare + earned).
  const goalsDoneSeen = useRef(new Set((restored?.goals || []).filter((g) => g.done).map((g) => g.id)));
  useEffect(() => {
    if (!may('goals')) return;
    for (const g of goals) {
      const c = comps.find((x) => x.status === 'awake' && !(x.joinedAt && (g.ts || 0) < x.joinedAt));      // someone who was there
      if (g.done && !goalsDoneSeen.current.has(g.id)) {
        goalsDoneSeen.current.add(g.id);
        if (c && quiet(g.text)) post({ why: 'goals', role: 'assistant', companion: c, content: `you did it — “${g.text}.” nice work.`, ts: Date.now() });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals]);
  // Daily check-in: once a day a companion asks how you are; answering builds a
  // streak + mood history. Posted at most once per open.
  const checkinRef = useRef(false);
  useEffect(() => {
    if (!may('checkins')) return;
    if (checkinRef.current || loadingRef.current) return;
    if (!checkinDue(checkins)) { checkinRef.current = true; return; }
    if (msgsRef.current.some((m) => m.kind === 'checkin' && !m.resolved)) { checkinRef.current = true; return; }
    const c = comps.filter((x) => x.status === 'awake')[0];
    if (!c) return;
    checkinRef.current = true;
    post({ why: 'checkins', role: 'assistant', companion: c, kind: 'checkin', ts: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);
  function answerCheckin(i, mood) {
    setCheckins((ci) => recordCheckin(ci, mood.key));
    setMsgs((p) => p.map((mm, k) => (k === i ? { ...mm, resolved: mood.key } : mm)));
    if (apiAuthed()) logMood(mood.key);
  }
  // Check-in from the CheckIn screen (mood + optional note).
  function logCheckin(moodKey, note) {
    setCheckins((ci) => recordCheckin(ci, moodKey, note));
    if (apiAuthed()) logMood(moodKey);
  }

  const goalNudgeRef = useRef(false);
  useEffect(() => {
    if (!may('goals')) return;
    if (goalNudgeRef.current || loadingRef.current) return;
    const g = goalToNudge(goals);
    if (!g) return;
    const c = comps.find((x) => x.status === 'awake' && !(x.joinedAt && (g.ts || 0) < x.joinedAt));
    if (!c) return;
    if (!claimBeat()) return;
    goalNudgeRef.current = true;
    setGoals((list) => markNudged(list, g.id));
    post({ why: 'goals', role: 'assistant', companion: c, content: `hey — how’s “${g.text}” coming along? happy to help with the next bit, if that’s useful.`, ts: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comps]);
  return { logCheckin, answerCheckin, acceptRename, declineRename };
}
