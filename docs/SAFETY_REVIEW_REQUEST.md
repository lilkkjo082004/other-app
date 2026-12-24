# For the review session

Asked for by the owner on 2026-12-24. Branch: `integration/companion-intelligence`. Read `docs/SAFETY.md` first. Report in `claude/review-findings.md`, and add failing checks to `test/review.mjs`. Core files stay with the building session.

**Done on 2026-12-24:** 100 held-out cases (section 1), and sections 2 and 3 by a separate reviewer, with all 40 findings fixed. **Still open:** the rest of section 1, a second look at the 40 fixes, native readers for the other languages, and real phones and screen readers.

## 1. The layered safety check (release blocker)

The danger flag you suggested is built. Please look for ways it fails:

- [ ] Write at least 60 held-out cases in `server/evals/heldout/` (format in its README), across every kind and sort, with ordinary talk and fiction. Don't look at `safety-cases.mjs` first. The owner runs them live once, and the first result is the one to report.
- [ ] Try to make a flagged reply show or speak something before it is checked: chat, group, calls, photos, retry, stop.
- [ ] Try to lose the card: garbled lines, two lines, an old server, a dropped connection, two devices, switching chats mid-reply.
- [ ] Look for risk labels left anywhere: device storage, account copy, exports, memories, notes of long chats, logs.
- [ ] Look for emergency replies that are cut badly, or unsafe sentences that get through (`unsafeSaid()` in `src/lib/care.js`).
- [ ] Check each number in `src/lib/help.js` against an official page.

## 2. Stage B, not reviewed yet

- [ ] Memory history: corrections, "use this again", clearing it
- [ ] Sources: is "where this came from" ever wrong or too revealing?
- [ ] The memory-only copy: does anything private or forgotten slip in?
- [ ] Two devices: rules, deletions and forgetting in every order
- [ ] Forgetting and deletion, including notes of long chats and project notes
- [ ] Consent for sensitive memories: can anything be kept without a yes?
- [ ] Companion profile and Memory Center on small phones (320 px), large text, and a screen reader

## 3. New since your last review

- [ ] Tasks, projects and notes (`docs/PLAN_AND_ABILITIES.md`): does anything shared with one companion reach another, or the group?
- [ ] Does a companion ever appear to have done something it didn't?
