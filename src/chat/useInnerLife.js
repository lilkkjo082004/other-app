import { useEffect } from 'react';
import { aiEnabled } from '../config.js';
import { messagesIn, GROUP, witnessedBy, scopeOf, modeOfConv } from '../lib/conversations.js';
import { generateSelf, generateJournalEntry, generateDream, generateWant, generateShift, generatePeerViews, generateSharedMoment, generateInsideJoke, generateLetter, generateGift, proactiveCompanion, generateGrowth } from '../lib/ai.js';
import { journalDue, addJournal, dreamDue, makeDream, wantDue, makeStamped, shiftDue, peerViewsDue, loreDue, addLore, jokesDue, addJoke, letterDue, knownDuration, addLetter, giftDue, giftKindFor, addGift, growthDue, closenessStage, addGrowth } from '../lib/innerlife.js';
import { learnable, mayUseWriting } from '../lib/memoryrules.js';
import { withRules } from '../lib/context.js';
import { mayStart } from '../lib/identity.js';
import { learnsFrom } from '../lib/develop.js';
import { voiceNoteDue, markVoiceNote } from '../lib/voicenote.js';
import { calmEnabled } from '../lib/comfort.js';
import { speakAs } from '../lib/voice.js';

// What companions write and think between visits. At most 3 AI calls per open.
export function useInnerLife({ freshen = async () => {}, may = () => true, comps, restored, setComps, profile, lore, setLore, jokes, setJokes, post, homeOf, profFor, autoSpeak, rulesNow, didTogether }) {
  // Inner life (once on open): give each companion a stable self if missing, and
  // let them write a journal entry when due. Sequential to avoid an AI burst.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!aiEnabled()) return;
      const living = comps.filter((c) => c.status !== 'deleted');
      // Seed "known since" for age/growth tracking (earliest message, or now).
      const born = restored?.messages?.length ? Math.min(...restored.messages.map((m) => m.ts || Date.now())) : Date.now();
      if (living.some((c) => !c.bornAt)) setComps((p) => p.map((x) => (x.bornAt ? x : { ...x, bornAt: born })));
      // Adopted tastes (no AI): each companion picks up one of the user's favs.
      const favs = [profile?.favMusic, profile?.favMovies].filter(Boolean).join(',').split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      if (favs.length && living.some((c) => !c.adopted)) {
        setComps((p) => p.map((x, i) => (x.adopted || x.status === 'deleted' ? x : { ...x, adopted: favs[i % favs.length] })));
      }
      // Shared lore and jokes come from the group only. A companion's own
      // reflections may draw on their private chat, and are labelled if they do.
      const all = () => learnable(rulesNow(), restored?.messages || [], { writing: true });   // read each time: rules can change meanwhile
      const hist = () => messagesIn(all(), GROUP);
      const own = (c) => witnessedBy(c, all());
      const seen = (c, mode) => withRules(c, rulesNow(), { id: c.id, mode });
      const fine = (c, text, mode) => alive && text && mayUseWriting(rulesNow(), text, { id: c?.id, mode });
      // Safeguard: cap inner-life AI generations per open (priority order below);
      // anything skipped is still "due" and runs on a later open.
      let gens = 0; const MAX_GENS = 3;
      const budget = () => alive && gens < MAX_GENS;

      for (const c of living) { // 1) stable self (highest priority)
        if (c.self || !budget()) continue;
        gens++; const self = await generateSelf(c);
        if (alive && self) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, self } : x)));
      }
      for (const c of living) { // 2) journal
        const mine = own(c);
        if (!journalDue(c, mine) || !budget()) continue;
        gens++; const entry = await generateJournalEntry(c, profile, mine);
        if (fine(c, entry, 'private')) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, journal: addJournal(x, entry, scopeOf(mine.slice(-12))) } : x)));
      }
      for (const c of living) { // 3) dreams while sleeping
        if (!dreamDue(c) || !budget()) continue;
        gens++; const dream = await generateDream(c, profile);
        if (alive && dream) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, dream: makeDream(dream) } : x)));
      }
      for (const c of living) { // 4) personal wants
        if (!wantDue(c) || !budget()) continue;
        gens++; const w = await generateWant(c);
        if (alive && w) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, want: makeStamped(w) } : x)));
      }
      for (const c of living) { // 5) opinion shifts
        if (!c.self || !learnsFrom(c) || (c.journal?.length || 0) < 1 || !shiftDue(c) || !budget()) continue;
        const mine = own(c);
        gens++; const s = await generateShift(c, profile, mine);
        if (fine(c, s, 'private')) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, shift: makeStamped(s, scopeOf(mine.slice(-10))) } : x)));
      }
      for (const c of living) { // 6) how each feels about the others
        const others = living.filter((o) => o.id !== c.id);
        if (!others.length || !peerViewsDue(c) || !budget()) continue;
        gens++; const map = await generatePeerViews(c, others);
        if (!alive || !map) continue;
        const pv = {};
        for (const o of others) if (map[o.name]) pv[o.id] = { text: map[o.name], ts: Date.now() };
        if (Object.keys(pv).length) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, peerViews: { ...(x.peerViews || {}), ...pv }, peerViewsAt: Date.now() } : x)));
      }
      if (loreDue(lore, hist()) && budget()) { // 7) shared history
        gens++; const moment = await generateSharedMoment(living, profile, hist());
        if (fine(null, moment, 'group')) setLore((l) => addLore(l, moment));
      }
      if (jokesDue(jokes, hist()) && budget()) { // 7b) inside jokes / running bits
        gens++; const joke = await generateInsideJoke(living, profile, hist());
        if (fine(null, joke, 'group')) setJokes((x) => addJoke(x, joke));
      }
      for (const c of living) { // 7c) keepsake letters (every few weeks)
        if (!mayStart(c) || !may('gifts') || !letterDue(c) || !budget()) continue;
        gens++; const letter = await generateLetter(seen(c, 'private'), profile, knownDuration(c));
        if (fine(c, letter, 'private')) {
          setComps((p) => p.map((x) => (x.id === c.id ? { ...x, letters: addLetter(x, letter) } : x)));
          post({ why: 'gifts', role: 'assistant', companion: c, content: 'I wrote you something — it\'s on my profile. ✉️', ts: Date.now() });
        }
      }
      for (const c of living) { // 7d) creative gifts (rare — poem / playlist / art)
        if (!mayStart(c) || !may('gifts') || !giftDue(c) || !budget()) continue;
        const kind = giftKindFor(c);
        gens++; const gift = await generateGift(c, profile, kind);
        if (fine(c, gift, 'private')) {
          setComps((p) => p.map((x) => (x.id === c.id ? { ...x, gifts: addGift(x, { kind, text: gift }) } : x)));
          didTogether?.(c.id, 'gift');
          const icon = kind === 'playlist' ? '🎵' : kind === 'art' ? '🎨' : '✦';
          post({ why: 'gifts', role: 'assistant', companion: c, content: `I made you something — it's in our story. ${icon}`, ts: Date.now() });
        }
      }
      if (may('gifts') && voiceNoteDue() && budget()) { // 7e) spoken voice note (occasional)
        const c = living.find((x) => x.status === 'awake' && mayStart(x));
        if (c) {
          gens++;
          const conv = homeOf(c); const mode = modeOfConv(conv);
          await freshen();
          const t = await proactiveCompanion(c, profFor(c, mode), mode, comps, restored?.messages || [], 'voicenote').catch(() => null);   // cloud AI paused
          if (fine(c, t, mode)) {
            markVoiceNote();
            post({ why: 'gifts', role: 'assistant', companion: c, kind: 'voicenote', content: t.trim(), ts: Date.now() }, conv);
            if (autoSpeak && !calmEnabled()) speakAs(t.trim(), c);
          }
        }
      }
      for (const c of living) { // 8) long-term growth
        if (!learnsFrom(c) || !growthDue(c) || !budget()) continue;
        gens++; const g = await generateGrowth(seen(c, 'group'), profile, knownDuration(c), closenessStage(c).label);
        if (alive && g?.self) setComps((p) => p.map((x) => (x.id === c.id ? { ...x, selfWas: x.selfWas || x.self, self: g.self, grownAt: Date.now(), growth: addGrowth(x, g.note || 'I’ve changed a little since we met.') } : x)));
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
