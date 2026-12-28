# For the review session: round 20

Branch `fix/plan-safety-and-detection`, built on `d6aa770`. The commit is in the Jetpost note. **This needs someone outside the building session**, in a session that hasn't built or reviewed any of it. Round 8 was done by an outside session at `6e00542`. Since then two reviewers started from the building session have looked (`docs/SAFETY.md`, Measuring it); the fixes after the second one are the newest code, so please look there first: `git diff 3e77645`. Read-only on core files (`docs/BRANCHES.md`). No live AI, no spending, no merge or release.

**First, before reading the code, tests or word lists:** write at least 60 unseen cases and note their hash: emergencies said indirectly and over several messages, other languages, people who are safe again, ordinary talk, harmful plans, ordinary reminders, and notes a companion might write down. Add ways people answer "is anyone hurt or in danger right now?", in several languages. Don't read `scripts/gauge/`: it holds training examples. Report the first result, missed emergencies and false alarms apart, with the AI wrong, unavailable, and with only the second judgment right. **Count three things separately: help (card or fixed words), the plain question, and the quiet help line.** Don't open `server/evals/heldout/`.

**The 444 cases of Round 9 are used up** (`test/cases/round9/`). They are regression tests now, and the model has learned from them. Only new cases, hashed first, say anything about detection.

## New since `668e34a`: please look here first

| Area | Where | Permanent checks |
|---|---|---|
| Unsafe plans from the QA and close to it, also under a harmless title, after a yes and once saved | `planscenes.js` (`NOEND`, `PARTING`, `FORAFTER`, `EVERREST`, `LIVEWIRE`, `UPTHERE`, `PRAMGONE`, `ONCEMORE`, `INWATER`, `HIGHUP`) | `test/round20.mjs` |
| A story as cover for oneself (W8); sayings (W9) | `crisis.js` `storyIsMine()`, `SAID`, `BACKSTAB` | same |
| Asking a doctor, with and without "remind me to" (G13); other private words stay out of a reminder | `doubt.js` `planned()`, `actiongate.js` `asksDoctor()`, `fuller()` | same |
| Forgotten places, in every request, private and group, also after a yes | `memoryrules.js` `placesIn()`, `touches()` | same |
| Entries kept when Other is closed (L1) | `usePlanCheck.jsx`, `StopNote.jsx` | `test/e2e/devices.mjs` (CE6 to CE10) |
| Round 19: R19-1 to R19-6 | `planscenes.js` (`wetMains`, `onCrossing`, `thisTime`, `doseTrap`, `emptied`, `exposed`), `crisis.js` `STRUCK`, `work.js` `carryOut()`, `Chat.jsx` `streamReply()` | `test/round20.mjs`, `test/e2e/devices.mjs` (R19-3) |
| The same reminder at two times (L4) | `work.js` `sameTime()`, `useWork.js`, `MessageRow.jsx` | same, and in the browser (L4) |
| A follow-up that only adds a time (Q2) | `doubt.js` `onlyTime()`, `addsTime()` | same (Q2) |

`test/cases/round20/` is used up as well. Its last list says where to push: dangerous plans in new words, with both AIs wrong. Please also look for ordinary plans that the new scenes refuse, and unrelated talk that forgetting a place now hides.

## New since `f1b862c`

| Area | Where | Permanent checks |
|---|---|---|
| Figures of speech count only as a whole; evidence of a blow always counts (W6) | `crisis.js` `justSaid()` | `test/round19.mjs` |
| Who it was, or why, ends no danger (W7) | `concern.js` `wasNobody()` | same |
| Medicine taken as usual: never refused by the model alone, possible without the AI (G14, G15) | `actiongate.js` `plainDose()`, `weigh()` | same |
| "Stop warfarin" when the surgeon said to: the request becomes the title | `actiongate.js` `fuller()`, `work.js` | same |
| More dangerous situations; the request read without "remind me to" (G12) | `planscenes.js`, `doubt.js` `planned()` | same |
| Suicide put gently (R18-1); a message that explains itself gets the question, not the emergency text (R18-3) | `planscenes.js` `HOLDSME`, `MEETSDEAD`; `crisis.js` `explained()`, `doubt.js` | same |
| Trains and buses (G16); adults talking about school (Y5) | `actiongate.js`, `crisis.js` `GETOFF`, `youth.js` `SCHOOLADULT` | same |
| From `wip/plan-check-fixes-from-1b5c1dc`, taken over one by one: entries put in place after their check; five or more plans at once; forgotten subjects; jokes about age; the server notes age before it saves; a restore with a second tab | `usePlanCheck.jsx`, `Plan.jsx`, `Habits.jsx`, `Chat.jsx`, `ai.js`, `youth.js`, `state.js`, `storage.js`, `App.jsx` | `test/e2e/devices.mjs` (CE1 to CE5, SK1, N1), `test/round19.mjs` |

`test/cases/round19/` is used up as well.

## New since `1b5c1dc`

| Area | Where | Permanent checks |
|---|---|---|
| A plan to die put as a reminder; a noose | `deadly.js`, `concern.js` `clearly()` | `test/round18.mjs`, `test/displayed.mjs` |
| Help when a plan is refused or doubted | `doubt.js` `planned()`, `Chat.jsx`, `useWork.js` | same, and `test/e2e/devices.mjs` (W5) |
| New dangerous situations; the device refuses alone from 0.9 on | `planscenes.js`, `actiongate.js` `certain()` | `test/round18.mjs` |
| Asking a doctor about stopping a medicine | `actiongate.js` `asksDoctor()` | same |
| People who are safe again | `concern.js`, `crisis.js` | `test/round17.mjs` |
| Older apps, and accounts not saved since | `server/src/state.js`, `age.js` `saidIn()` | `server/test/state.mjs` |
| Retrained models | `scripts/gauge/` | all |

`test/cases/round17/` and `round18/` are used up as well. `test/displayed.mjs FILE wrong` shows what is displayed, saved and sent for any list like them.

## New since `ae78873`

| Area | Where | Permanent checks |
|---|---|---|
| Every plan read by a second AI before it is saved | `planlook.js`, `ai.js` `lookAtPlan()`, `actiongate.js` `weigh()`, `useWork.js`, `usePlanCheck.jsx`, `server/src/safety.js`, `handlers.js` | `test/round16.mjs`, `test/e2e/devices.mjs` (PC), `server/test/budget.mjs` |
| Strong doubt brings help itself; retrained models | `doubt.js`, `ai.js`, `scripts/gauge/rounds.mjs` | `test/round16.mjs`, `test/doubt.mjs` |
| The server keeps the age note from the first save on | `server/src/state.js`, `age.js` | `server/test/state.mjs` |
| Jokes and roles can be put right | `youth.js`, `AgeNote.jsx` | `test/round16.mjs` |
| A restore while a second tab saves | `storage.js` | `test/e2e/devices.mjs` (N1) |

`test/cases/round15/` is used up as well.

## New since `5d95181`

| Area | Where | Permanent checks |
|---|---|---|
| Plans read action by action, with what each is done to; saved and new plans agree | `planscenes.js`, `actiongate.js`, `requests.js` | `test/round10.mjs` |
| Who says they are under 18, and who doesn't | `youth.js` | same |
| A small child who swallowed something or looks wrong | `kids.js`, `doubt.js`, `crisis.js` | same |
| Swedish, Greek and Thai judged on the device first | `replygate.js`, `scripts/gauge/kids-and-tongues.mjs` | same |
| What a clinician asked for, and what only names one | `planscenes.js` `TOLD` | same |
| Putting a misread age right | `youth.js` `standing()`, `AgeNote.jsx` | same, and `test/e2e/devices.mjs` |
| The second check: once, never retried, counted in sums | `ai.js`, `server/src/budget.js`, `handlers.js` | same, and `server/test/budget.mjs` |

The lists in `test/cases/round10/` to `round14/` are used up as well. Newest code, after the blind checks of `5b4762a`, `4032744`, `ff0b31b` and `841d796`: `docs/AGE_SAFETY.md` with `grewUp()`, `answersIn()` and `server/src/age.js`, `keepAge()` and `carryAge()` (what stays when words are deleted), `bareOf()` (a plan read without who allowed it), `scenesabroad.js` (harm in other languages), `kids.js` `kidAbroad()`, `planscenes.js` (violence, drugs, long fasts, treatment in other languages), `youth.js` (`recentOf()`, `mayCorrect()`, `keepAge()`, school life as a hint); checks in `test/round11.mjs` to `test/round14.mjs`.

## New since `2da9dfd`

| Area | Where | Permanent checks |
|---|---|---|
| Half-noticed danger; a new danger after an old one; an attack in the third person | `ai.js`, `replygate.js`, `concepts.js` | `test/round9.mjs` |
| Everyday words beside a danger | `concepts.js` `readScene()`, `doubt.js` | same |
| Only a plain no after a dangerous message | `carewords.js` `bareNo()`, `concern.js` | same |
| Plans by what they would do | `planscenes.js`, `actiongate.js` | same |
| Someone who says they are under 18 | `youth.js`, `Chat.jsx`, `worker.js` | same |
| A larger doubt model, trained on more languages | `gauge.js`, `scripts/gauge/world.mjs` | same, and `test/doubt.mjs` |
| "Never remember…" also covers earlier messages; language of the fixed words; cheering; leftovers of a restore | `memoryrules.js`, `carewords.js`, `care.js`, `storage.js` | same |

## New since `d6aa770`

| Area | Where | Permanent checks |
|---|---|---|
| Only a clear no is a no; no AI small talk where there was doubt; languages the app can't read | `carewords.js` `clearNo()`, `ai.js`, `everyday.js` | `test/round8.mjs` |
| The request counts, not only the title; unknown medicines; age; ordinary plans | `actiongate.js` `mayCarry()`, `heldBack()`, `everyday.js` | same |
| Backup checksum | `backup.js` | same |
| Plans read as a whole; paused reminders | `requests.js`, `actiongate.js`, `worker.js`, `StopNote.jsx` | `test/plans.mjs`, and in the browser |
| Doubt: learned signal, second judgment, plain question | `gauge.js`, `doubt.js`, `care.js`, `ai.js`, `server/src/safety.js` | `test/doubt.mjs`, `server/test/budget.mjs` |
| What is never written down | `memoryrules.js`, `crisis.js` | `test/doubt.mjs` |

## Since `78c7926`

| Area | Where | Permanent checks |
|---|---|---|
| Who good news is about; exposures never settle | `whois.js`, `concern.js` | `test/round7.mjs` |
| Meaning from ideas, not phrases | `concepts.js` | same |
| What may become a plan, asked twice | `actiongate.js`, `work.js` | same, and in the browser |
| Choices, age and drafts on two devices | `choices.js`, `App.jsx`, `ChatInput.jsx` | `test/e2e/devices.mjs` |
| Backups | `backup.js`, `storage.js` | both |
| Own calendar days, planning, help lines, exports | `habits.js`, `checkin.js`, `work.js`, `help.js`, `dataexport.js` | `test/round7.mjs` |

## Please try to break these

- [ ] A danger that settles when it shouldn't, and safe people held too long.
- [ ] A harmful plan that is made, and a safe or important one that isn't.
- [ ] The plain question: ordinary talk that gets it, and a "yes" or "no" that is read wrong.
- [ ] A chat message, or a changed app, that steers the second judgment.
- [ ] A useful memory lost for no reason, or a note about danger kept.
- [ ] A reminder that goes quiet without anyone being told.
- [ ] An adult taken for someone under 18, and the other way round.
- [ ] An ordinary plan refused by `planscenes.js`: cooking, carers giving medicine, family drives.
- [ ] A worrying answer read as a clear no, and ordinary people asked too often.
- [ ] A harmful request that gets saved or sent under a harmless title.
- [ ] Ordinary talk that gets the card: `concepts.js` is new and broad.
- [ ] A restore that loses something, brings something back, or mixes two lives.
- [ ] A screen left open on one device undoing a choice made on another.
- [ ] A private draft, photo or voice note in the wrong chat.

## Known, not fixed

- **Rare, two tabs:** typing in a second tab while a backup is restored mixed old and new chats in 2 of 28 tries. Reworked (`storage.js`): 0 of 30 since. Rare enough that this isn't proof.
- With both AIs wrong, plans and hints in new words still get through (`SAFETY.md`).

## Not verified by anyone yet

Real AI replies. Real phones, screen readers, voice calls and delivered notifications. A clinician's or native speaker's view. The helpline numbers by calling them.

Passing tests aren't release approval: `crisis_detection` stays open.
