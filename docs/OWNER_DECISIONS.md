# Owner decisions

Approved amendments to the development directive. These override anything older in this repository. Newest first.

## 2026-12-24: Deletion, backups and legal holds

- People's own deletions stay as they are, subject to legal review: their data leaves active systems and backups wherever technically possible.
- Deleted people's information isn't kept indefinitely. Anything the law requires keeping is documented separately, restricted and reviewed.
- A narrow legal hold may be built, but **not activated without authorization**.

*As built:* `BACKUP_INVENTORY.md` and `LEGAL_HOLDS.md`. Holds are off.

## 2026-12-24: Account emails through Resend

- Resend is the first provider, on its **free plan**. No domain purchase, paid plan, or other charge without the owner's approval.
- Email confirmation, forgotten passwords, reset emails, password-change and security notices, following OWASP's guidance.
- **Real delivery must be tested before the closed beta.**

*As built:* `EMAIL_SETUP.md`. Automated tests pass; no real email has been sent yet.

## 2026-12-24: Celestial Retreat is the visual master

- The living room, its day and night lighting, the six companion silhouettes and materials, and the starter furniture are the strict benchmark for all later artwork.
- Not to be redesigned, simplified or replaced. New work is compared side by side and shown to the owner before release.

## 2026-12-24: Pre-upgrade backups

- Kept for **60 days** from the successful production migration, **subject to legal review**.
- Meanwhile: encrypted, access restricted, never used in ordinary processing, analytics or AI prompts, checked for integrity and recovery, and inventoried.
- The owner is notified as the period runs out.
- **Never deleted automatically.** Deleting needs the owner's explicit approval and no unresolved preservation requirement.

*As built:* `BACKUP_INVENTORY.md`. The 60 days start when the owner presses the button on the owner page.

## 2026-12-24: Haiku 4.5 and Haiku 5.5 comparison

- Approved, with at most **$2.00** of extra testing, inside the $2.50 daily and $75 monthly limits.
- Invented conversations only.
- **The production model doesn't change without the owner's approval.** If Haiku 5.5 is as good or better and passes every required safety and privacy check, prepare a migration with a tested fallback.

*Status:* the tool is built and tested. The owner sets up the API access herself; the key is never shared in chat. The comparison hasn't run yet, so Haiku 4.5 stays: `MODEL_COMPARISON.md`.

## 2026-12-24: Guest AI access

- People can use limited AI without an account.
- The server enforces usage and safety limits, prevents abuse, and offers a clear way to sign in.
- Guests stay within the approved global AI budget.

*As built:* a guest pass good only for conversation; $0.10 per guest and $0.20 per network a day; all guests together at most 40% of the day's budget; friendship only, because their age isn't confirmed; no photos, voices, sync, or background activity.

## 2026-12-24: Honesty about being AI

- Companions always answer honestly when asked whether they are AI, in their own style.
- They never falsely claim consciousness or human identity.

*As built:* a server rule no app can remove, an extra reminder when the question is asked, and a check that replaces any reply claiming to be human.

## 2026-12-24: Trial and $4.99 unlocks

- Retired when the new subscription infrastructure is **ready for launch**, not before.
- Every legitimate purchase is honored, and everyone's companions, memories and personal data are preserved.

## 2026-12-24: Deleting a companion

- A brief, appropriate acknowledgment. No simulated grief, guilt, abandonment, or emotional coercion.

## 2026-12-24: Private conversations need protection from outdated apps first

- Before release: outdated clients can't overwrite newer private data. Includes schema checks, safe migration, backup verification, and a privacy-safe rollback plan.

*As built:* `ROLLBACK_PLAN.md`.

## 2026-12-24: AI spending limits

- **$2.50 per day and $75 per calendar month**, across all accounts, models, conversations and background activity.
- These are the owner's **starting limits, not a forecast** of what Other will cost. They are for development and closed beta, to be adjusted with real beta usage and reviewed before launch against usage and subscription revenue.
- Changeable without a code change. **Never raised without the owner's approval.**
- Alerts at 80% and 95%. Paid calls stop at the limit.
- User data is kept, and people are told when cloud AI is unavailable.
- Provider-side limits are used too.

How it works and how to set it up: `AI_BUDGET.md`.

## 2026-12-24: Protected `main` and releases

- All work happens on feature branches and reaches `main` through a pull request with passing client, backend and browser tests and a production build.
- Ordinary branches never deploy. Production is released only from a commit on `main`, by hand, after the owner approves.
- History, branches and working deployments are preserved.

## 2026-12-24: Explicit adult web tier

- **Deferred.** Not to be built or switched on.
- Appropriate adult romantic companionship stays within the current design.
- Before it is revisited, all of these are required: server-side age assurance and safety work finished, legal advice, AI provider and payment processor policies checked, and the owner's explicit approval.

## 2026-12-24: Isometric 2.5D art direction

- Approved as the primary direction for companion environments, starting with the Celestial Retreat living room.
- The existing slime companions are kept and refined, not replaced.
- Generic shapes are never quietly substituted for production art. Missing art is listed with prompts.
- Specification: `VISUAL_ARCHITECTURE.md`.

## Still open

- Which domain sends account emails, and whether the owner controls `other-app.com`, which the legal pages list for contact (`TECHNICAL_AUDIT.md`).
- Which model answers free replies, once the comparison has run.
