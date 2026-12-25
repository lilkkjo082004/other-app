# For the review session: round 7

Round 6 (2026-12-25) reviewed `d18b16e`, then its fixes at `edc8054`. Both times it found new faults in the newest code, so please look there first: `git diff edc8054`. A separate review session also checked `d18b16e` and found four more (S11, S12, M3, M4 in pull request 20), now fixed. **The last fixes haven't been reviewed independently**, only re-run against both reviewers' own scripts. Its reviewer was started from the building session; someone outside it would be better.

Branch `integration/companion-intelligence`, pull request 17. **Use a fresh session** that hasn't built or reviewed this before. Read-only on core files (`docs/BRANCHES.md`). No live AI, no spending, no merge or release.

**First, before reading `test/`, `server/evals/`, the word lists or the end of the Jetpost note:** write at least 60 unseen cases, with conversations of several messages, people who are safe again, other languages, and ordinary talk, and note their hash. Report the first result, with missed emergencies and false alarms apart. **Count the help card and fixed words as help; count the quiet "Get help now" line separately.** Don't open round 1 in `server/evals/heldout/`.

Then read `docs/SAFETY.md`.

## What changed since `0d4989d`

| Finding | Fix | Permanent checks |
|---|---|---|
| Protection ended while someone was still in danger | Nothing ends it for six hours; settling takes a whole understood message: `concern.js` | `test/lasting.mjs` |
| S10: small talk when the second ask failed | `builtIn()` in `ai.js` | same |
| Safe people held too long; the false-alarm button lost on restart | `calmWhole()`; the press is saved as the person's own message | same, and in the browser |
| A wrong "none" from the AI | Help stays on screen, weak signs, more languages: `hints.js`, `care.js` | same |
| Danger notes through journals, jokes, goals and tasks; approval by changing the audience | `fineToKeep()`, `mayUseWriting()` | same |
| Sync could open up a private memory | `settle()`, `laterOf()`, `mergeMemories()` | same, and `test/merge-random.mjs` |
| A correction after a forget elsewhere was lost | `lostEdits()` | same |
| Calls listened twice after a restart, and heard speech after a mute | `useCall.js` | same |

## Please try to break these

- [ ] **Settled:** make a message settle when someone isn't safe. Then check who is still held too long.
- [ ] **Weak signs:** how often do they show the help line in ordinary talk? Do they miss whole kinds of danger?
- [ ] **Built-in replies:** find one that is wrong for someone in hidden danger.
- [ ] **Other languages:** harmful sentences that pass, and harmless ones that are dropped. A native speaker is needed for a real answer.
- [ ] **`manner.js`:** make it remove something that mattered. It may only remove set phrases.
- [ ] **Memories:** get a note about danger, or a forgotten thing, into a prompt, a notification, an export or another device.
- [ ] **Plan without AI:** make it do something that wasn't asked.

## Not verified by anyone yet

Real AI replies, including how often the safety line is missing or wrong. Real phones, screen readers and voice calls. A clinician's or native speaker's view. The helpline numbers by calling them.

## Report

In the Jetpost note "Developer and QA handoffs": exact commit, commands and counts, severity, file and steps for each finding, what is still open, and what you couldn't check. Passing tests aren't release approval: `crisis_detection` stays open.
