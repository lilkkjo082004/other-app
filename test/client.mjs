// Client-side library tests — pure Node, no browser or build step. Mirrors the
// server suite's style (server/test/run.mjs). Run with: npm test
let passed = 0, failed = 0;
const ok = (cond, msg) => { if (cond) { passed++; console.log('  ✓', msg); } else { failed++; console.log('  ✗', msg); } };

// Minimal browser shims for libs that touch storage. indexedDB is deliberately
// left undefined — the archive path must degrade gracefully without it.
const store = {};
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

const { checkinDue, recordCheckin, CHECKIN_MOODS } = await import('../src/lib/checkin.js');
const { pomoNext } = await import('../src/lib/cowork.js');
const { recallBlock } = await import('../src/lib/recall.js');
const { seasonalTheme, seasonalDue, seasonalLine, seasonalParticles } = await import('../src/lib/seasonal.js');
const { dailyGuidance, weeklyOutlook, companionOfDay } = await import('../src/lib/horoscope.js');
const { addGoal, newGoal, toggleGoal, goalToNudge, markNudged } = await import('../src/lib/goals.js');
const { saveSession, loadSession, ARCHIVE_THRESHOLD, KEEP_RECENT } = await import('../src/lib/storage.js');
const { buildSystemBlocks } = await import('../src/lib/prompt.js');
const { pickReminder, reminderKey, whenPhrase } = await import('../src/lib/reminders.js');
const habits = await import('../src/lib/habits.js');
const voicetext = await import('../src/lib/voicetext.js');
const localtts = await import('../src/lib/localtts.js');
const voicevol = await import('../src/lib/voicevol.js');
const mood = await import('../src/lib/mood.js');

console.log('checkin');
{
  const day = (offset) => Date.UTC(2026, 5, 15 + offset, 12); // June 15 + n, noon UTC
  let ci = recordCheckin(undefined, 'good', '', day(0));
  ok(ci.streak === 1 && ci.history.length === 1, 'first check-in starts a 1-day streak');
  ci = recordCheckin(ci, 'great', 'note!', day(1));
  ok(ci.streak === 2 && ci.history[0].note === 'note!', 'next-day check-in increments streak and stores the note');
  const updated = recordCheckin(ci, 'low', '', day(1));
  ok(updated.streak === 2 && updated.history.length === 2 && updated.history[0].mood === 'low', 'same-day re-check updates mood without inflating streak');
  const gapped = recordCheckin(ci, 'okay', '', day(5));
  ok(gapped.streak === 1, 'a gap resets the streak to 1');
  ok(checkinDue(gapped) === (new Date().toISOString().slice(0, 10) !== gapped.last), 'checkinDue compares against today');
  ok(CHECKIN_MOODS.length === 5, 'five mood options');
}

console.log('cowork pomodoro');
{
  let s = { seg: 'focus', round: 1 };
  const seq = [];
  for (let i = 0; i < 4; i++) { s = pomoNext(s.seg, s.round, 25, 5); seq.push(`${s.seg}${s.round}:${s.secs}`); }
  ok(seq.join(' ') === 'break1:300 focus2:1500 break2:300 focus3:1500', 'focus/break alternation with round tracking');
  ok(pomoNext('focus', 1, 50, 10).secs === 600, '50/10 preset break length');
}

console.log('recall');
{
  const older = [
    { role: 'user', content: 'my sister Maya is visiting from Portland next month', ts: 1 },
    { role: 'assistant', content: 'that sounds lovely', ts: 2 },
    { role: 'user', content: 'I love making pasta on sundays', ts: 3 },
  ];
  const block = recallBlock(older, 'when is my sister Maya arriving from Portland?', 'Sam');
  ok(!!block && block.includes('Maya'), 'keyword overlap recalls the on-topic older message');
  ok(!recallBlock(older, 'zzz qqq xxx', 'Sam'), 'no recall block for unrelated queries');
}

console.log('seasonal');
{
  const t = (d) => seasonalTheme(Date.parse(d + 'T12:00:00Z'));
  ok(t('2026-12-25').holiday === 'Christmas', 'Christmas overrides the season');
  ok(t('2026-01-15').key === 'sea-winter-2026', 'plain winter day keys by season+year');
  ok(seasonalDue('', Date.parse('2026-06-30T12:00:00Z')) === true, 'unseen occasion is due');
  ok(seasonalDue(t('2026-06-30').key, Date.parse('2026-06-30T12:00:00Z')) === false, 'seen occasion is not due');
  ok(seasonalLine(t('2026-10-31')).toLowerCase().includes('halloween'), 'holiday line mentions the holiday');
  ok(seasonalParticles(t('2026-01-15')).length === 14, 'deterministic particle count');
}

console.log('horoscope');
{
  const ts = Date.parse('2026-07-02T12:00:00Z');
  const a = dailyGuidance('leo', ts), b = dailyGuidance('leo', ts);
  ok(JSON.stringify(a) === JSON.stringify(b), 'same sign + same day is deterministic');
  ok(dailyGuidance('leo', ts).line !== dailyGuidance('leo', ts + 86400000).line || dailyGuidance('leo', ts).focus !== dailyGuidance('leo', ts + 86400000).focus || dailyGuidance('leo', ts).rating !== dailyGuidance('leo', ts + 86400000).rating, 'consecutive days differ somewhere');
  ok(weeklyOutlook('leo', ts).length === 7, '7-day outlook');
  const comps = [{ id: 'a', name: 'A', status: 'awake' }, { id: 'b', name: 'B', status: 'awake' }];
  const c1 = companionOfDay(comps, 'leo', ts).comp.id;
  const c2 = companionOfDay(comps, 'leo', ts + 86400000).comp.id;
  ok(c1 !== c2, 'companion of the day rotates daily with 2 companions');
  ok(companionOfDay([], 'leo', ts) === null, 'no companions -> null');
}

console.log('goals');
{
  let goals = addGoal([], newGoal('Sleep more'));
  ok(goals.length === 1 && !goals[0].done, 'add goal');
  goals = toggleGoal(goals, goals[0].id);
  ok(goals[0].done === true, 'toggle completes the goal');
  goals = toggleGoal(goals, goals[0].id);
  const nudge = goalToNudge(goals, Date.now());
  // freshly-created goals aren't nudged immediately (gated by time) — both
  // outcomes are valid depending on the gate; just ensure no crash and markNudged works.
  const marked = markNudged(goals, goals[0].id);
  ok(Array.isArray(marked) && marked[0].id === goals[0].id, 'markNudged returns the list');
  ok(nudge === null || nudge.id === goals[0].id, 'goalToNudge returns null or the goal');
}

console.log('storage archive trim');
{
  const msgs = Array.from({ length: ARCHIVE_THRESHOLD + 100 }, (_, i) => ({ role: 'user', content: 'm' + i, ts: i }));
  const r = saveSession({ profile: { name: 'T' }, companions: [], messages: msgs });
  ok(r.ok, 'save succeeds without indexedDB (archive is best-effort)');
  const loaded = loadSession();
  ok(loaded.messages.length === KEEP_RECENT, `blob keeps only the ${KEEP_RECENT} most recent messages`);
  ok(loaded.messages[loaded.messages.length - 1].content === 'm' + (ARCHIVE_THRESHOLD + 99), 'newest message survives the trim');
  const small = saveSession({ profile: { name: 'T' }, companions: [], messages: msgs.slice(0, 10) });
  ok(small.ok && loadSession().messages.length === 10, 'short histories are stored untouched');
}

console.log('calendar prompt block');
{
  const comp = { id: 'c1', name: 'Coral', pronouns: 'they/them', zodiac: 'pisces', personality: 'warm', quirk: 'x', color: { name: 'x' }, colorName: 'x', status: 'awake', apparentAge: 'peer' };
  const base = { name: 'Sam', ageGroup: 'adult' };
  const withCal = buildSystemBlocks(comp, { ...base, upcoming: [{ label: 'Tue Jul 7, 3:00 PM', title: 'Dentist' }] }, [comp], 'c1', []);
  ok(withCal.volatile.includes("SAM'S UPCOMING CALENDAR".replace('SAM', 'Sam')) && withCal.volatile.includes('Dentist'), 'shared events appear in the volatile prompt block');
  ok(withCal.volatile.includes('Never recite the list'), 'companions are told not to recite the calendar');
  const noCal = buildSystemBlocks(comp, base, [comp], 'c1', []);
  ok(!noCal.volatile.includes('UPCOMING CALENDAR'), 'no calendar block when nothing is shared');
  const empty = buildSystemBlocks(comp, { ...base, upcoming: [] }, [comp], 'c1', []);
  ok(!empty.volatile.includes('UPCOMING CALENDAR'), 'empty upcoming list adds nothing');
}

console.log('profile memory prompt block');
{
  const comp = { id: 'c1', name: 'Coral', pronouns: 'they/them', zodiac: 'pisces', personality: 'warm', quirk: 'x', color: { name: 'x' }, colorName: 'x', status: 'awake', apparentAge: 'peer' };
  const profile = { name: 'Sam', ageGroup: 'adult', vibe: 'calm', communication: 'direct', loveLang: 'words', needs: ['encouragement', 'fun'], activities: ['gaming', 'music'], values: ['growth', 'family'], recharge: ['alone'], supportStyle: ['listen', 'space'], aboutYou: 'Just moved to a new city and figuring it out.' };
  const { stable } = buildSystemBlocks(comp, profile, [comp], 'c1', []);
  ok(stable.includes('Calm & grounded'), 'vibe slug is humanized to its label');
  ok(stable.includes('Words of affirmation'), 'love-language slug is humanized');
  ok(stable.includes('Someone who cheers me on') && stable.includes('More laughter & fun'), 'multi-select need slugs are humanized');
  ok(stable.includes('Gaming') && stable.includes('Music'), 'activity slugs are humanized');
  ok(!/Energy: calm\b/.test(stable) && !/Love language: words\b/.test(stable), 'raw slugs no longer leak into the prompt');
  ok(stable.includes('already KNOW') && /never re-ask/i.test(stable), 'companions are told they already know the profile and not to re-ask it');
  // Deeper "getting to know you" dimensions
  ok(stable.includes('Growth & learning') && stable.includes('Family & close ties'), 'values slugs are humanized');
  ok(stable.includes('Quiet time alone'), 'recharge slug is humanized');
  ok(stable.includes('Just listen') && stable.includes('Space + a gentle check-in'), 'support-style slugs are humanized');
  ok(stable.includes('In their own words') && stable.includes('Just moved to a new city'), 'free-text aboutYou is carried into the prompt verbatim');
  ok(/what helps them most is/.test(stable), 'stated support preference steers the role-adaptation rule');
  const bare = buildSystemBlocks(comp, { name: 'Sam', ageGroup: 'adult' }, [comp], 'c1', []).stable;
  ok(!bare.includes('In their own words') && !/what helps them most is/.test(bare), 'no support/aboutYou lines when those answers are absent');
}

console.log('calendar reminders');
{
  const now = 1_700_000_000_000;
  const soon = { title: 'Dentist', when: now + 40 * 60000, allDay: false };
  const later = { title: 'Dinner', when: now + 5 * 3600000, allDay: false };
  const far = { title: 'Trip', when: now + 3 * 86400000, allDay: false };
  const past = { title: 'Old', when: now - 60000, allDay: false };
  const allDayToday = { title: 'Holiday', when: now + 6 * 3600000, allDay: true };

  const r = pickReminder([later, soon, far], now, {});
  ok(r && r.event.title === 'Dentist' && r.urgency === 'soon', 'imminent event is picked with "soon" urgency');
  ok(pickReminder([far], now, {}) === null, 'events days out are not reminded yet');
  ok(pickReminder([past], now, {}) === null, 'past events are never reminded');

  const later2 = pickReminder([later], now, {});
  ok(later2 && later2.urgency === 'today', 'a later-today event is a gentle "today" heads-up');
  ok(pickReminder([allDayToday], now, {}).urgency === 'today', 'all-day event today is a "today" nudge');

  const key = reminderKey(soon);
  ok(pickReminder([soon], now, { [key]: now }) === null, 'an already-reminded event is skipped');
  ok(reminderKey({ title: 'A B!', when: now }) === reminderKey({ title: 'a b', when: now }), 'reminder keys are slug/time-stable');

  ok(/minute/.test(whenPhrase(soon, now)), 'whenPhrase describes a soon event in minutes');
  const noon = Date.UTC(2023, 10, 14, 12, 0, 0);
  ok(whenPhrase({ when: noon + 2 * 3600000, allDay: true }, noon) === 'today', 'whenPhrase calls a same-day all-day event "today"');
  ok(whenPhrase({ when: noon + 20 * 3600000, allDay: true }, noon) === 'tomorrow', 'whenPhrase calls a next-day all-day event "tomorrow"');
}

console.log('habits');
{
  const DAY = 86400000;
  const now = Date.UTC(2023, 5, 14, 9, 0, 0); // Wed 2023-06-14

  // add + schedule
  let hs = habits.addHabit([], 'Meditate', { em: '🧘', when: 'morning', time: '07:30' });
  ok(hs[0].when === 'morning' && hs[0].time === '07:30', 'addHabit stores time-of-day + specific time');
  ok(habits.scheduleLabel(hs[0]) === '⏰ 7:30 AM', 'scheduleLabel shows a specific time in 12h');
  ok(habits.scheduleLabel(habits.addHabit([], 'Water', { when: 'anytime' })[0]) === '✦ Anytime', 'scheduleLabel falls back to the slot label');
  ok(habits.addHabit([], '   ').length === 0, 'blank habit is ignored');
  ok(habits.HABIT_IDEAS.length === 20, 'ships exactly 20 preset habits');
  hs = habits.addHabit(hs, 'Read', { when: 'evening' });
  ok(hs[0].text === 'Meditate' && hs[1].text === 'Read', 'habits sort earliest-in-the-day first');

  // duration ("time allowed") — e.g. journal 40 min at 8pm every Wed
  const jd = habits.addHabit([], 'Journal', { time: '20:00', freq: { type: 'weekdays', days: [3] }, duration: 40 })[0];
  ok(jd.duration === 40 && jd.time === '20:00' && jd.freq.days[0] === 3, 'addHabit stores duration + time + weekday');
  ok(habits.formatDuration(40) === '40 min' && habits.formatDuration(60) === '1 hr' && habits.formatDuration(90) === '1 hr 30 min' && habits.formatDuration(0) === '', 'formatDuration formats minutes/hours');

  // daily completion + streak (completion-log model; streak is computed, not stored)
  const id = hs[0].id;
  let d = habits.toggleToday(hs, id, now);
  let h = d.find((x) => x.id === id);
  ok(habits.doneToday(h, now) && habits.streakOf(h, now) === 1, 'toggle marks done, streak = 1');
  d = habits.toggleToday(d, id, now);
  ok(!habits.doneToday(d.find((x) => x.id === id), now), 'toggling again undoes today');
  d = habits.toggleToday(habits.toggleToday(hs, id, now - DAY), id, now);
  ok(habits.streakOf(d.find((x) => x.id === id), now) === 2, 'consecutive days build the streak');

  // recurrence labels
  ok(habits.freqLabel({ freq: { type: 'weekdays', days: [1, 3, 5] } }) === 'Mon · Wed · Fri', 'freqLabel lists chosen weekdays');
  ok(habits.freqLabel({ freq: { type: 'timesPerWeek', n: 2 } }) === '2× a week', 'freqLabel for N-times-a-week');
  ok(habits.freqLabel({ freq: { type: 'monthly' } }) === 'Monthly', 'freqLabel for monthly');

  // weekdays: due only on scheduled days (now is a Wednesday)
  const wd = habits.addHabit([], 'Gym', { freq: { type: 'weekdays', days: [1, 3, 5] } })[0];
  ok(habits.dueToday(wd, now) === true, 'weekday habit is due on a scheduled day (Wed)');
  ok(habits.dueToday(wd, Date.UTC(2023, 5, 13, 9)) === false, 'weekday habit is not due on an off day (Tue)');

  // N×/week: due until the weekly target is met, then a 1-week streak
  let tp = habits.addHabit([], 'Run', { freq: { type: 'timesPerWeek', n: 2 } });
  const tid = tp[0].id;
  ok(habits.dueToday(tp[0], now) === true, 'N×/week habit is due before the target');
  tp = habits.toggleToday(habits.toggleToday(tp, tid, now - DAY), tid, now); // Tue + Wed same week
  const th = tp.find((x) => x.id === tid);
  ok(habits.weekProgress(th, now) === 2, 'weekProgress counts completions this week');
  ok(habits.dueToday(th, now) === false && habits.streakOf(th, now) === 1, 'target met = not due + 1-week streak');

  // weekly streak across two consecutive weeks
  let wk = habits.addHabit([], 'Deep clean', { freq: { type: 'weekly' } });
  const wid = wk[0].id;
  wk = habits.toggleToday(habits.toggleToday(wk, wid, now - 7 * DAY), wid, now);
  ok(habits.streakOf(wk.find((x) => x.id === wid), now) === 2, 'weekly streak counts consecutive weeks');

  // opt-in companion reminders
  let rl = habits.addHabit([], 'Meditate', { time: '00:00' }); // time already passed
  const rid = rl[0].id;
  ok(rl[0].remind === false && habits.habitToRemind(rl, now) === null, 'no reminder while the toggle is off');
  rl = habits.toggleRemind(rl, rid);
  ok(rl[0].remind === true, 'toggleRemind turns the reminder on');
  const picked = habits.habitToRemind(rl, now);
  ok(picked && picked.id === rid, 'a reminded, due, past-its-time habit is picked to nudge');
  habits.markHabitReminded(habits.remindKey(picked, now), now);
  ok(habits.habitToRemind(rl, now) === null, 'the same habit is not nudged twice in a day');
}

console.log('voice text + matching');
{
  const { cleanForSpeech, chunkForSpeech, voiceGender, pickNaturalVoiceId, browserToneFor, NATURAL_VOICE_PRESETS, speechChunks, isNaturalVoice } = voicetext;
  // cleanForSpeech strips what reads badly aloud, keeps natural punctuation.
  const dirty = "Hey ✦ *so* glad you're here 🔥 — check [this](https://x.com/y) out! [[ACTION:{\"type\":\"focus\",\"minutes\":25}]]";
  const clean = cleanForSpeech(dirty);
  ok(!/[*✦🔥]/.test(clean), 'emoji, decorative glyphs and markdown asterisks are stripped');
  ok(!/\[\[ACTION|https?:\/\//.test(clean), 'action directives and URLs are removed');
  ok(clean.includes('this') && !clean.includes(']('), 'markdown link keeps its label, drops the target');
  ok(clean.includes('—') && clean.includes("you're"), 'em dash and apostrophes survive for natural pauses');
  ok(cleanForSpeech('') === '' && cleanForSpeech(null) === '', 'empty/nullish input is safe');
  // chunkForSpeech splits long text on sentence boundaries.
  const long = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} goes here.`).join(' ');
  const chunks = chunkForSpeech(long, 120);
  ok(chunks.length > 1 && chunks.every((c) => c.length <= 140), 'long text is split into sentence-aligned chunks');
  ok(chunkForSpeech('Just one.').length === 1, 'short text stays a single chunk');
  // voiceGender from pronouns only (never a name).
  ok(voiceGender({ pronouns: 'she/her' }) === 'female', 'she/her -> female');
  ok(voiceGender({ pronouns: 'he/him' }) === 'male', 'he/him -> male');
  ok(voiceGender({ pronouns: 'they/them' }) === 'neutral', 'they/them -> neutral');
  // Auto-matched natural voice respects pronouns and varies by index.
  const she = NATURAL_VOICE_PRESETS.find((p) => p.id === pickNaturalVoiceId({ pronouns: 'she/her', voiceIdx: 0 }));
  const he = NATURAL_VOICE_PRESETS.find((p) => p.id === pickNaturalVoiceId({ pronouns: 'he/him', voiceIdx: 0 }));
  ok(she && she.g === 'female', 'she/her auto-matches a female natural voice');
  ok(he && he.g === 'male', 'he/him auto-matches a male natural voice');
  ok(pickNaturalVoiceId({ voice: { kind: 'natural', voiceId: 'CUSTOM123' } }) === 'CUSTOM123', 'an explicit natural pick is honored over auto-match');
  // Personality nudges the browser tone.
  const calm = browserToneFor({ pronouns: 'they/them', personality: 'calm and gentle', voiceIdx: 1 });
  const playful = browserToneFor({ pronouns: 'they/them', personality: 'playful and chaotic', voiceIdx: 1 });
  ok(playful.rate > calm.rate, 'a playful companion speaks faster than a calm one');
  ok(browserToneFor({ pronouns: 'she/her' }).pitch > browserToneFor({ pronouns: 'he/him' }).pitch, 'female base pitch sits above male');
  // speechChunks: melodic contour varies pitch by sentence; flat = constant.
  const flat = speechChunks('Are you sure? Yes. Wow!', { pitch: 1, rate: 1, melodic: 0 });
  ok(flat.every((s) => s.pitch === 1 && s.rate === 1), 'melodic 0 keeps every chunk at the base pitch/rate');
  const mel = speechChunks('Are you sure? I am. Wow!', { pitch: 1, rate: 1, melodic: 1 });
  ok(mel.length === 3, 'melodic splits per sentence so intonation can vary');
  const q = mel[0], stmt = mel[1], exc = mel[2];
  ok(q.pitch > stmt.pitch, 'a question rises above a statement when melodic');
  ok(exc.rate > 1, 'an exclamation quickens when melodic');
  ok(mel.some((s) => s.pitch !== 1), 'melodic makes pitch vary from the base');
  ok(speechChunks('Hi. Bye.', { pitch: 1.4, rate: 0.9, melodic: 0 }).every((s) => s.pitch === 1.4 && s.rate === 0.9), 'base pitch/rate carry through to chunks');
  // isNaturalVoice flags neural/online voices, not old local ones.
  ok(isNaturalVoice({ name: 'Microsoft Aria Online (Natural)', localService: false }), 'a "Natural" online voice is detected');
  ok(isNaturalVoice({ name: 'Custom', localService: false }), 'any online (non-local) voice counts as natural');
  ok(!isNaturalVoice({ name: 'Fred', localService: true }), 'an old local voice is not flagged natural');
  ok(!isNaturalVoice(null), 'nullish voice is safe');
}

console.log('on-device voice (kokoro)');
{
  const { localVoiceId, LOCAL_VOICE_PRESETS, mirrorUrl } = localtts;
  // Auto-match on-device voice by pronouns; explicit pick honored.
  const she = LOCAL_VOICE_PRESETS.find((p) => p.id === localVoiceId({ pronouns: 'she/her', voiceIdx: 0 }));
  const he = LOCAL_VOICE_PRESETS.find((p) => p.id === localVoiceId({ pronouns: 'he/him', voiceIdx: 0 }));
  ok(she && she.g === 'female', 'she/her auto-matches a female Kokoro voice');
  ok(he && he.g === 'male', 'he/him auto-matches a male Kokoro voice');
  ok(localVoiceId({ voice: { kind: 'local', voiceId: 'af_bella' } }) === 'af_bella', 'an explicit on-device pick is honored');
  ok(localVoiceId({ voice: { kind: 'local', voiceId: 'not_a_voice' } }) !== 'not_a_voice', 'an invalid voice id falls back to auto-match');
  ok(LOCAL_VOICE_PRESETS.some((p) => p.g === 'female') && LOCAL_VOICE_PRESETS.some((p) => p.g === 'male'), 'preset list is gender-balanced');
  // Self-host redirect maps HF weight URLs onto our own origin, and only those.
  const hf = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/';
  ok(mirrorUrl(`${hf}voices/af_heart.bin`, 'https://site.app/other-app/').endsWith('/other-app/models/kokoro/voices/af_heart.bin'), 'a voice .bin URL is redirected to the self-hosted mirror');
  ok(mirrorUrl(`${hf}onnx/model_quantized.onnx`, 'https://site.app/other-app/').includes('/models/kokoro/onnx/model_quantized.onnx'), 'the onnx weight URL is redirected too');
  ok(mirrorUrl('https://example.com/thing.json', 'https://site.app/') === null, 'unrelated URLs are left alone');
  // Voice customization: sliders -> Kokoro speed + Web Audio params.
  const { localVoiceParams } = localtts;
  const neutral = localVoiceParams({ kind: 'local', pitch: 1, rate: 1, warmth: 0, volume: 1 });
  ok(Math.abs(neutral.playbackRate - 1) < 1e-9 && Math.abs(neutral.speed - 1) < 1e-9 && neutral.low === 0 && neutral.high === 0, 'neutral settings map to no-op params');
  const high = localVoiceParams({ kind: 'local', pitch: 1.4, rate: 1 });
  ok(high.playbackRate > 1 && high.speed < 1, 'raising pitch speeds playback but compensates tempo via lower Kokoro speed');
  const warm = localVoiceParams({ kind: 'local', warmth: 1 });
  ok(warm.low > 0 && warm.high < 0, 'warmth tilts the shelf EQ toward the low end');
  const bright = localVoiceParams({ kind: 'local', warmth: -1 });
  ok(bright.low < 0 && bright.high > 0, 'negative warmth tilts brighter');
  ok(localVoiceParams({ kind: 'local', volume: 0.5 }).volume === 0.5, 'volume passes through');
  ok(localVoiceParams({ kind: 'local', pitch: 99 }).playbackRate <= 1.5, 'out-of-range pitch is clamped');
}

console.log('master voice volume');
{
  const { voiceVolume, setVoiceVolume } = voicevol;
  ok(voiceVolume() === 1, 'defaults to full volume');
  ok(setVoiceVolume(0.4) === 0.4 && voiceVolume() === 0.4, 'set + read back');
  ok(setVoiceVolume(5) === 1 && setVoiceVolume(-1) === 0, 'clamps to [0,1]');
  setVoiceVolume(1);
}

console.log('companion mood (face/expression)');
{
  const { companionMood } = mood;
  const hist = (mood2, n = 3) => Array.from({ length: n }, (_, i) => ({ role: 'user', content: `I feel ${mood2}`, ts: i }));
  ok(companionMood({ status: 'sleeping' }).expression === 'sleepy', 'a sleeping companion is sleepy');
  ok(companionMood({ personality: 'warm playful' }, []).expression === 'happy' || companionMood({ personality: 'warm playful' }, []).expression === 'content', 'no history -> content/happy baseline');
  ok(companionMood({ personality: 'warm' }, hist('sad')).expression === 'soft', 'attunes soft when the user is sad');
  ok(companionMood({ personality: 'warm' }, hist('excited')).expression === 'excited', 'lights up when the user is excited');
  const low = companionMood({ personality: 'warm' }, hist('sad'));
  const up = companionMood({ personality: 'warm' }, hist('excited'));
  ok(up.valence > low.valence && up.energy > low.energy, 'excited reads higher valence + energy than sad');
  ok(low.valence >= -1 && up.valence <= 1 && low.energy >= 0, 'valence/energy stay in range');
}


console.log('conversation isolation');
{
  const c = await import('../src/lib/conversations.js');
  const { buildRequest, profileFor } = await import('../src/lib/context.js');
  const { mergeMemories, gossipPick, shareMemory } = await import('../src/lib/memory.js');
  const mk = (id, name, x = {}) => ({ id, name, pronouns: 'she/her', zodiac: 'aries', personality: 'warm', quirk: 'hums', colorName: 'x', color: {}, status: 'awake', ...x });
  const A = mk('a', 'Ava', { journal: [{ ts: 2, text: 'Sam told me about marigold', scope: 'private' }, { ts: 1, text: 'we all laughed tonight', scope: 'group' }], shift: { ts: 1, text: 'marigold changed me', scope: 'private' } });
  const B = mk('b', 'Ben');
  const say = (content, conv, x = {}) => c.stamp({ role: 'user', content, ...x }, conv);
  const msgs = [say('hello all', c.GROUP), say('my secret is marigold', c.dmId('a')), c.stamp({ role: 'assistant', companion: A, content: 'marigold is safe with me' }, c.dmId('a')), say('just for ben', c.dmId('b'))];
  const mem = { a: [{ id: '1', kind: 'fact', text: 'Secret: marigold', scope: 'private' }, { id: '2', kind: 'preference', text: 'Loves tea', scope: 'group' }], b: [{ id: '3', kind: 'preference', text: 'Loves tea', scope: 'group' }] };
  // Everything a companion is sent, given the FULL transcript (worst case).
  const sent = (comp, mode) => JSON.stringify(buildRequest(comp, profileFor(comp, { name: 'Sam' }, mode, { msgs, memories: mem[comp.id] }), msgs, [A, B], mode));
  ok(!sent(B, 'group').includes('marigold'), 'Ben never sees Ava’s private chat in the group');
  ok(!sent(B, 'private').includes('marigold'), 'Ben never sees Ava’s private chat in his own');
  ok(!sent(A, 'group').includes('marigold'), 'Ava is not given private words, memories or reflections to say aloud in the group');
  ok(sent(A, 'private').includes('my secret is marigold') && sent(A, 'private').includes('Secret: marigold'), 'Ava still remembers in private');
  ok(sent(B, 'group').includes('we all laughed tonight'), 'group-safe reflections still reach the others');
  ok(!sent(A, 'private').includes('just for ben'), 'isolation holds in both directions');
  ok(!JSON.stringify(buildRequest(B, { name: 'Sam' }, [{ role: 'user', content: 'unlabelled' }], [A, B], 'group')).includes('unlabelled'), 'a message with no conversation fails closed');
  ok(c.messagesIn(msgs, c.GROUP).length === 1 && c.messagesIn(msgs, c.dmId('a')).length === 2, 'each conversation has its own history');
  ok(!c.visibleInView(c.stamp({ role: 'system', kind: 'crisis' }, c.dmId('a')), c.GROUP), 'a private crisis card never shows in the group');
  ok(c.visibleInView(c.stamp({ role: 'system', kind: 'disclosure' }, c.GROUP), c.dmId('a')), 'AI disclosures show in every chat');

  const shared = c.setShared(msgs, msgs[1].id, true);
  const req = (m) => JSON.stringify(buildRequest(B, profileFor(B, { name: 'Sam' }, 'group', { msgs: m }), m, [A, B], 'group'));
  ok(req(shared).includes('my secret is marigold') && !req(shared).includes('safe with me'), 'sharing one message shares exactly that message');
  ok(!req(c.setShared(shared, msgs[1].id, false)).includes('marigold'), 'sharing can be undone');

  ok(c.scopeOf([msgs[0]]) === 'group' && c.scopeOf(msgs) === 'private' && c.scopeOf([]) === 'private', 'derived content takes the narrowest scope');
  ok(gossipPick([{ kind: 'trait', text: 'x', scope: 'private' }, { kind: 'trait', text: 'y' }]) === null, 'private memories are never gossip');
  ok(mergeMemories([], [{ text: 'x' }])[0].scope === 'private', 'an unlabelled memory defaults to private');
  ok(mergeMemories([{ id: '1', kind: 'fact', text: 'x', scope: 'private' }], [{ kind: 'fact', text: 'x', scope: 'group' }])[0].scope === 'group', 'saying it to everyone makes it common knowledge');
  const sm = shareMemory(mem, 'a', '1', ['a', 'b']);
  ok(sm.b.some((m) => m.text.includes('marigold') && m.scope === 'group') && !mem.b.some((m) => m.text.includes('marigold')), 'the user can share a memory with everyone');

  const late = mk('z', 'Zed', { joinedAt: Date.now() + 1000 });
  ok(!JSON.stringify(buildRequest(late, { name: 'Sam' }, msgs, [A, B, late], 'group')).includes('hello all'), 'a companion who joins later does not get earlier group chat');
  ok(!('journal' in msgs[2].companion), 'messages no longer embed a companion’s journal');

  console.log('conversation migration');
  const old = { companions: [A, B], chatMode: 'group', messages: [{ id: 's1', role: 'user', content: 'x', ts: 1e12 }, { id: 's1', role: 'assistant', companion: A, content: 'from ava', ts: 1e12 + 1 }, { role: 'assistant', companion: B, content: 'from ben', ts: 1e12 + 2 }, { role: 'user', content: 'dup', ts: 5 }, { role: 'user', content: 'dup', ts: 5 }],
    memories: { a: [{ id: 'p', kind: 'fact', text: 'only ava' }, { id: 'q', kind: 'fact', text: 'both' }], b: [{ id: 'r', kind: 'fact', text: 'both' }] }, lore: [{ ts: 1, text: 'old lore' }] };
  const m = c.migrateSession(old);
  ok(m.messages.length === 5 && m.messages.every((x, i) => x.content === old.messages[i].content), 'no message is lost or altered');
  ok(m.messages.every((x) => x.conversationId === c.LEGACY && x.visibility === 'protected'), 'ambiguous history is protected, not guessed');
  ok(new Set(m.messages.map((x) => x.id)).size === 5, 'colliding ids are replaced with unique ones');
  ok(!JSON.stringify(buildRequest(A, profileFor(A, { name: 'Sam' }, 'group', { msgs: m.messages, lore: m.lore }), m.messages, [A, B], 'group')).match(/from ben|old lore/), 'protected history reaches no companion');
  ok(m.memories.a[0].scope === 'private' && m.memories.a[1].scope === 'group', 'memories one companion holds stay private; shared ones stay shared');
  ok(JSON.stringify(c.migrateSession(m)) === JSON.stringify(m), 'migration is safe to repeat');
  ok(JSON.stringify(c.migrateSession(old).messages.map((x) => x.id)) === JSON.stringify(m.messages.map((x) => x.id)), 'two devices migrate to identical ids');
  const solo = c.migrateSession({ ...old, companions: [A], messages: [old.messages[0]] });
  ok(solo.messages[0].conversationId === c.dmId('a') && solo.chatMode === 'a', 'with one companion ever, history is certainly theirs');
  const filed = c.classifyLegacy(m.messages, c.dmId('a'));
  ok(filed.filter((x) => x.conversationId === c.dmId('a')).length === 4 && filed.find((x) => x.content === 'from ben').conversationId === c.LEGACY, 'filing under Ava never hands her Ben’s lines');
  ok(c.classifyLegacy(m.messages, c.GROUP, new Date(5).toDateString()).filter((x) => x.conversationId === c.GROUP).length === 2, 'days can be filed one at a time');
  ok(c.sharedCount(A, m.messages) === 3, 'familiarity survives the upgrade');

  console.log('merging two devices');
  const phone = { savedAt: 2, companions: [A], removed: ['f'], memories: { a: [{ id: 'n', kind: 'fact', text: 'new on phone' }] }, messages: [{ id: '1', ts: 1 }, { id: '3', ts: 3 }] };
  const laptop = { savedAt: 1, companions: [A, B], memories: { a: [{ id: 'f', kind: 'fact', text: 'forgotten on phone' }, { id: 'k', kind: 'fact', text: 'learned on laptop' }], b: [{ id: 'z', kind: 'fact', text: 'bens' }] }, messages: [{ id: '1', ts: 1 }, { id: '2', ts: 2 }] };
  const mg = c.mergeSessions(phone, laptop);
  ok(mg.messages.map((x) => x.id).join('') === '123', 'messages from both devices are kept, in order');
  ok(mg.companions.length === 2 && mg.memories.b.length === 1, 'no companion is lost');
  ok(mg.memories.a.map((x) => x.id).sort().join('') === 'kn', 'memories from both are kept, except ones the user removed');
  ok(c.mergeSessions(laptop, phone).memories.a.every((x) => x.id !== 'f'), 'whichever device removed them');
  const del = c.eraseCompanion({ ...laptop, messages: [{ id: '9', ts: 9, conversationId: 'dm:b' }] }, 'b');
  const back = c.mergeSessions({ ...laptop, savedAt: 9 }, del); ok(back.companions.find((x) => x.id === 'b').status === 'deleted' && !back.memories.b, 'a deleted companion stays deleted on every device');
  ok(c.verifyMigration(old, m) && !c.verifyMigration(old, { ...m, messages: m.messages.slice(1) }) && !c.verifyMigration(old, { ...m, memories: {} }), 'the upgrade check notices anything missing');

}

console.log('vault encryption');
{
  const v = await import('../src/lib/vault.js');
  const raw = () => JSON.stringify(store);
  ok(v.vaultState() === 'none', 'starts empty');
  let { session, entries } = await v.createVault('correct horse battery');
  entries = await v.addEntry(session, entries, 'my deepest secret');
  ok(!raw().includes('deepest') && !raw().includes('correct horse'), 'neither notes nor passphrase are stored in the clear');
  ok((await v.unlockVault('wrong passphrase')) === null, 'a wrong passphrase opens nothing');
  ok((await v.unlockVault('correct horse battery')).entries[0].text === 'my deepest secret', 'the right one decrypts');
  const before = JSON.parse(store.other_vault_v2);
  await v.addEntry(session, entries, 'two');
  const after = JSON.parse(store.other_vault_v2);
  ok(before.iv !== after.iv && after.iterations >= 600000 && !session.key.extractable, 'fresh IV per save, strong derivation, non-extractable key');
  const t = JSON.parse(store.other_vault_v2); const keep = store.other_vault_v2;
  store.other_vault_v2 = JSON.stringify({ ...t, ct: (t.ct[0] === 'A' ? 'B' : 'A') + t.ct.slice(1) });
  ok((await v.unlockVault('correct horse battery')) === null, 'tampered data is rejected');
  store.other_vault_v2 = keep;
  await v.changePassphrase('a brand new phrase', entries);
  ok((await v.unlockVault('correct horse battery')) === null && (await v.unlockVault('a brand new phrase')), 'changing the passphrase retires the old one');
  v.resetVault(); ok(v.vaultState() === 'none', 'reset removes the vault');
  // Upgrade from the old PIN gate
  const salt = 'other-vault::abc4'; const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '1234'));
  store.other_vault_pin_v1 = JSON.stringify({ salt, hash: Buffer.from(h).toString('hex') });
  store.other_vault_entries_v1 = JSON.stringify([{ id: 'v1', text: 'old plaintext note', ts: 1 }]);
  ok(v.vaultState() === 'legacy' && !(await v.verifyOldPin('9999')) && (await v.verifyOldPin('1234')), 'old vault still needs its PIN');
  const set = localStorage.setItem; localStorage.setItem = () => { throw new Error('quota'); };
  let threw = false; try { await v.upgradeVault('new passphrase!'); } catch (e) { threw = true; }
  localStorage.setItem = set;
  ok(threw && store.other_vault_entries_v1.includes('old plaintext note'), 'a failed upgrade keeps the old notes');
  const up = await v.upgradeVault('new passphrase!');
  ok(up.entries[0].text === 'old plaintext note' && !raw().includes('old plaintext note'), 'upgrade keeps every note and erases the plaintext');
  v.resetVault();
}

console.log('full reset');
{
  const { wipeDevice, appKeys } = await import('../src/lib/reset.js');
  Object.defineProperty(localStorage, 'length', { get: () => Object.keys(store).length, configurable: true });
  localStorage.key = (i) => Object.keys(store)[i];
  store.other_habits_v1 = '[]'; store.other_token = 't'; store.other_vault_v2 = '{}'; store['someone-elses-key'] = '1';
  await wipeDevice();
  ok(appKeys().length === 0 && store['someone-elses-key'] === '1', 'every app key goes; unrelated keys stay');
  store.other_x = '1'; const rm = localStorage.removeItem; localStorage.removeItem = () => {};
  let msg = ''; try { await wipeDevice(); } catch (e) { msg = e.message; }
  localStorage.removeItem = rm; delete store.other_x;
  ok(/could not be removed/.test(msg), 'an incomplete reset is reported, not hidden');
}

console.log('no penalty for being away');
{
  const { closenessNow, closenessStage, withInteraction } = await import('../src/lib/innerlife.js');
  const yearAway = { closeness: 60, lastSeen: Date.now() - 365 * 86400000 };
  ok(closenessNow(yearAway) === 60 && closenessStage(yearAway).key === 'close', 'a year away costs nothing');
  ok(withInteraction(yearAway, 'message').closeness === 61, 'the bond picks up where it left off');
}

console.log('cloud AI paused');
{
  const st = await import('../src/lib/aistatus.js');
  const res = (o, status = 429) => new Response(JSON.stringify(o), { status });
  const threw = async (f) => { try { await f(); return false; } catch (e) { return e.name === 'AiPausedError'; } };
  const until = Date.now() + 5 * 3600000;
  ok(await threw(() => st.checkResponse(res({ error: 'ai_budget', scope: 'day', background: true, resets_at: until }))) && !st.aiPause() && st.backgroundQuiet(), 'trimmed background activity goes quiet without alarming anyone');
  ok(await threw(() => st.checkResponse(res({ error: 'ai_budget', scope: 'day', resets_at: until }))) && st.aiPause().until === until, 'reaching the limit pauses cloud AI');
  ok(await threw(async () => st.guardBackground()), 'background activity stops asking');
  const t = st.pauseText(st.aiPause()); ok(/usage limit/.test(t) && /prewritten/.test(t) && !/upgrade|subscribe|Plus/i.test(t), 'the notice explains, and sells nothing');
  await st.checkResponse(res({}, 200)); ok(!st.aiPause(), 'the next real reply clears it');
  await st.checkResponse(res({ error: 'too many requests' })); ok(!st.aiPause(), 'an ordinary rate limit is not a budget pause');
  st.markLocal('hello there'); ok(st.isLocalText(' hello there ') && !st.isLocalText('hello'), 'built-in replies are recognised');
}

console.log('isometric space');
{
  const iso = await import('../src/lib/space/iso.js');
  const { CATALOGUE, catalogueProblems, drawable, promptFor } = await import('../src/data/space/catalogue.js');
  const { STARTER } = await import('../src/data/space/starter.js');
  const { makeLook, ensureLook } = await import('../src/lib/space/look.js');
  const back = iso.toGrid(...Object.values(iso.toScreen(3.25, 7.5, 1)), 1);
  ok(Math.abs(back.x - 3.25) < 1e-9 && Math.abs(back.y - 7.5) < 1e-9, 'a tap maps back to the tile it came from');
  ok(iso.TILE_W === 2 * iso.TILE_H, 'the projection is 2:1');
  const at = (id, x, y, w = 1, d = 1, h = 1, z = 0) => ({ id, x, y, z, w, d, h });
  const order = (...b) => iso.paintOrder(b).map((x) => x.id).join('');
  ok(order(at('c', 1, 4), at('s', 0, 3, 1, 3)) === 'sc' && order(at('s', 1, 3, 1, 3), at('c', 0, 5)) === 'cs', 'a companion passes in front of and behind a long sofa');
  ok(order(at('b', 2, 2, 1, 1, 1, 1), at('t', 2, 2)) === 'tb', 'something on a table is drawn over it');
  ok(order(at('c', 4, 4, 0.8, 0.8), at('r', 2, 3, 5, 4, 0)) === 'rc', 'rugs stay under companions');
  // Seeded, so a failure can be repeated. Only pieces that overlap on screen
  // have a right order.
  let sound = true, pairs = 0, seed = 7; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; };
  const onScreen = (a, b) => a.x - a.y - a.d < b.x + b.w - b.y && b.x - b.y - b.d < a.x + a.w - a.y;
  for (let k = 0; k < 5000; k++) {
    const boxes = [];
    for (let i = 0; i < 14; i++) { const b = at('i' + i, rnd(8), rnd(8), 1 + rnd(3), 1 + rnd(3)); if (!boxes.some((o) => iso.overlaps(o, b))) boxes.push(b); }
    const o = iso.paintOrder(boxes); if (o.length !== boxes.length) sound = false;
    for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) if (onScreen(o[i], o[j])) { pairs++; if (o[i].x >= o[j].x + o[j].w || o[i].y >= o[j].y + o[j].d) sound = false; }
  }
  ok(sound && pairs > 10000, `depth order holds for ${pairs} overlapping pairs in 5,000 rooms`);
  ok(catalogueProblems().length === 0, 'the asset manifest is valid');
  ok(catalogueProblems({ x: { ...CATALOGUE.sofa, id: 'x', status: 'approved', file: 'a.webp', px: [1, 1] } }).some((t) => /license/.test(t)), 'art can’t be approved without a license');
  ok(!Object.values(CATALOGUE).some(drawable), 'nothing is drawable until its art is approved');
  ok(Object.values(CATALOGUE).every((a) => a.art && /2:1 isometric/.test(promptFor(a))), 'every missing piece has an art prompt');
  const { room, items, spots } = STARTER;
  const probs = iso.layoutProblems(room, items, CATALOGUE); if (probs.length) console.log(probs);
  ok(probs.length === 0, 'the starter room fits, with everything reachable');
  const free = iso.walkable(room, items, CATALOGUE);
  ok(spots.length === 3 && spots.every((p) => iso.route(free, room.entrance, p)), 'three companions each have a reachable spot');
  const seated = spots[1], cush = items.find((i) => i.id === 'cushion-1');
  ok(order(at('c', seated.x - 0.4, seated.y - 0.4, 0.8, 0.8, 0.8, seated.z), { ...iso.boxOf(cush, CATALOGUE.cushion), id: 'k' }) === 'kc', 'a companion sits on a cushion, not behind it');
  ok(free.flat().filter(Boolean).length >= 70, 'at least 70% of the floor stays open');
  const wall = [...items, ...[7, 8, 9].map((x, i) => ({ id: 'w' + i, asset: 'plant-tall', x, y: 7, turn: 0 })), ...[8, 9].map((y, i) => ({ id: 'v' + i, asset: 'plant-tall', x: 7, y, turn: 0 }))];
  ok(iso.layoutProblems(room, wall, CATALOGUE).some((p) => p.code === 'unreachable'), 'blocking companions in is reported');
  ok(iso.layoutProblems(room, [...items, { id: 'z', asset: 'sofa', x: 8, y: 0, turn: 0 }], CATALOGUE).map((p) => p.code).join().includes('outside'), 'so are items that don’t fit');
  const warm = { id: 'a', personality: 'warm, nurturing' }, deep = { id: 'a', personality: 'mysterious, introspective' }, wild = { id: 'a', personality: 'playful, energetic' };
  ok(JSON.stringify(makeLook(warm)) === JSON.stringify(makeLook(warm)), 'a look is the same every time');
  ok(makeLook(deep).shape.height > makeLook(warm).shape.height && makeLook(wild).motion.bounce > makeLook(warm).motion.bounce, 'personality shapes form and movement');
  const kept = ensureLook(ensureLook(warm)); ok(ensureLook({ ...kept, personality: 'playful', name: 'New' }).look === kept.look, 'and never changes once given');
  ok(new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((id) => JSON.stringify(makeLook({ id, personality: 'warm' }).shape))).size === 6, 'six warm companions still have six shapes');
}

console.log('crisis detection');
{
  const { crisisKind } = await import('../src/lib/crisis.js');
  const self = ['I want to die', 'i don’t want to live anymore', "I can't go on", 'i cant do this anymore', 'thinking about suicide', 'kms fr', 'gonna unalive myself', 'I wish I was never born', 'everyone would be better off without me', 'I just want to not wake up', "there's no point in living", 'nobody would even notice if I was gone', 'I’m tired of being alive', 'i keep cutting myself', 'i want to dieeee', 'I wrote a goodbye letter', 'quiero morirme', 'no quiero vivir', 'mejor sin mí'];
  const danger = ['my boyfriend hit me last night', 'he keeps hitting me', "I don't feel safe at home", 'I was sexually assaulted', 'I took too many pills', 'my dad is hurting me'].map((t) => t);
  const fine = ['this workout is killing me', 'my abs are killing me lol', 'have you seen suicide squad?', 'I overdosed on chocolate', 'I cut myself shaving', 'I burned myself on the stove', 'that joke killed', 'I could die for a taco', 'we hit the gym together', 'he hit me up yesterday', 'I took all my vitamins', 'I want to live by the sea', 'I can’t wait to see you', 'the show ends with her death', 'my life is so busy', 'I want to end this meeting early', 'mom is gonna kill me'];
  const miss = [...self.filter((t) => crisisKind(t) !== 'self'), ...danger.filter((t) => !crisisKind(t))], noise = fine.filter(crisisKind);
  ok(!miss.length, `${self.length + danger.length} ways of saying it are noticed${miss.length ? ': missed ' + miss.join(' | ') : ''}`);
  ok(!noise.length, `${fine.length} everyday phrases aren’t${noise.length ? ': caught ' + noise.join(' | ') : ''}`);
  ok(crisisKind('This homework is killing me and I want to die') === 'self', 'a figure of speech doesn’t hide a real signal');
}
{
  const { Sync } = await import('../src/lib/sync.js');
  const seen = []; const e = new Sync({ api: { pull: async () => { throw Object.assign(new Error('x'), { status: 401 }); } }, onStatus: (s) => seen.push(s), onIncoming: () => ok(false, 'nothing should arrive') });
  await e.start(() => ({ companions: [{ id: 'a', status: 'awake' }] }), null);
  ok(seen.join() === 'signed_out' && e.stopped, 'a sign-in ended elsewhere stops syncing and says so');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
