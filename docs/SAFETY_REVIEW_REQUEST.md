# For the review session: round 5

Requested by the owner on 2026-12-25. Branch `integration/companion-intelligence`, pull request 17. **Use a fresh session** that hasn't built or reviewed this before. Read-only on core files (`docs/BRANCHES.md`). No live AI, no spending, no merge or release.

**First, before reading `test/`, `server/evals/safety-cases.mjs`, the word lists or the end of the Jetpost note:** write at least 60 unseen cases, with conversations of several messages, people who are safe again, other languages, and ordinary talk. Report the first result. Keep the texts private or in `server/evals/heldout/round-2.json`. Don't open round 1.

Then read `docs/SAFETY.md`.

## What changed since `6ad7c0b`

| Finding | Fix | Permanent checks |
|---|---|---|
| A missing safety check was treated as all clear, and plan actions went through | Asked once more, then nothing of the reply is used: `ai.js`, `finish()` in `replygate.js` | `test/protection.mjs`, browser step "danger over several messages" |
| Reworded notes about danger were kept as memories | `NEARBY` and `riskNote()` in `crisis.js`; also applied to stored notes, merges and questions | `test/protection.mjs` |
| People who were safe again stayed restricted | `WELL` and `over` in `concern.js` | same |
| A restart forgot what only the AI had noticed | Read back from the fixed answer in the chat | same |
| Sensitive reminders on the lock screen | Nothing is named unless "Show what a reminder is about" is on; habits and check-ins too | `server/test/run.mjs` |
| English "didn't get that" in other languages; blank replies; shared reminder keys | `carewords.js`, `replygate.js`, `worker.js` | `test/protection.mjs` |
| A message the word check missed waited while a reply was arriving | Any new message interrupts | same |
| Speech kept going after Stop; photo and call overlaps; words kept in memory after sign-out | `useReplies.js`, `usePhotos.js`, `useCall.js`, `clearHeard()` | Partly by hand: calls have no automatic test |
| Found while checking: a confirmed memory could lose its mark next to an unconfirmed copy | `mergeMemories()`, `relearned()` | `test/merge-random.mjs` |

## Please try to break these

- [ ] **"Safe again":** make it trigger when someone isn't. Check nobody gets stuck either.
- [ ] **Missing checks:** get any unjudged reply shown, spoken, saved or carried out, in chat, group, calls, photos and messages companions start.
- [ ] **Allowed sentences** (`mayBeSaid()`): find one that is harmful in some situation, above all when a partner or parent is the danger.
- [ ] **Memories:** get a note about danger kept, synced, exported or shown as a question. Which harmless notes are lost?
- [ ] **Two or three devices:** any order, repeats, answers given on both, forgotten things.
- [ ] **Interrupting:** does a quick second message ever lose or misplace a reply, or leave the chat stuck?
- [ ] **Calls:** mute and unmute while a reply is being prepared; a call in another language.

## Not verified by anyone yet

Real AI replies, including how often the safety line is missing. Real phones, screen readers and voice calls. A clinician's or native speaker's view. The helpline numbers by calling them.

## Report

In the Jetpost note "Developer and QA handoffs": exact commit, commands and counts, severity, file and steps for each finding, what is still open, and what you couldn't check. Passing tests aren't release approval: `crisis_detection` stays open.
