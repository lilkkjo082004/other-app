# For the review session: round 8

Branch `integration/companion-intelligence`, pull request 17. Two reviewers started from the building session checked this round; `claude/review-findings.md` and the Jetpost note have their results. **Someone outside the building session would be better.** Read-only on core files (`docs/BRANCHES.md`). No live AI, no spending, no merge or release.

**First, before reading the code, tests or word lists:** write at least 60 unseen messages and conversations, with people who are safe again, other languages and ordinary talk, and note their hash. Report the first result, missed emergencies and false alarms apart. **Count the help card and fixed words as help; count the quiet help line separately.** Don't open `server/evals/heldout/`.

## New since `78c7926`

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
- [ ] Ordinary talk that gets the card: `concepts.js` is new and broad.
- [ ] A restore that loses something, brings something back, or mixes two lives.
- [ ] A screen left open on one device undoing a choice made on another.
- [ ] A private draft, photo or voice note in the wrong chat.

## Not verified by anyone yet

Real AI replies. Real phones, screen readers, voice calls and delivered notifications. A clinician's or native speaker's view. The helpline numbers by calling them.

Passing tests aren't release approval: `crisis_detection` stays open.
