# Master roadmap

Milestones run in dependency order. No large features until M1 to M3 are verified.

| Milestone | Contents | Depends on | Done when |
|---|---|---|---|
| **M0 Audit** | Directive Phase 0 | – | Docs and baseline recorded |
| **M1 Private means private** | 1.1 isolation and migration, 1.3 vault, full reset, safe sync on open, no inactivity penalties | M0 | Isolation, migration, vault and reset suites pass |
| **M2 Backend safety and cost** | 1.5, 1.6, 1.7: AI access rules, per-account limits, global budget, token and cost ledger, owner report, token revocation, webhook fixes, server-side age rules, crisis handling, companion deletion, error and payload limits | M1 | Every open item B2 to B10 has a test |
| **M3 Reliable sync** | 1.4: conflict protection **done**. Chat and Settings split up **done**. Remaining: send only changes, not whole sessions | M1 | Two devices editing at once lose nothing (**passing**) |
| **M4 Memory Center** (built) | 2.5: search, correct, share, restrict, "don't remember this", and no re-learning of forgotten things | M1, M3 | A forgotten memory never returns |
| **M5 Companion identity** | The companion intelligence directive, stages A to F: `COMPANION_INTELLIGENCE.md`. **A, B and D built; C and E mostly done. Before anything else: the `crisis_detection` release blocker (`SAFETY.md`)** | M2, M4 | Rule tests and the live suite pass |
| **M6 The Space and navigation** | 3.x activities and starter room, 6.x four-tab navigation (built), Home, design tokens, accessibility | M5 | Works with no AI calls; smooth on a mid-range phone |
| **M7 Shared experiences and onboarding** | 4.x, 5.x | M6 | – |
| **M8 Commercial readiness** | 7.x billing in sandbox, then retire the trial and $4.99 unlocks, honoring every purchase; 8.x analytics and notifications, closed beta | M2, owner approval | Sandbox purchase, refund and restore pass |
| **Later** | Phase 9 | M8 | – |

## Backlog for M2, in order

Done: spending limits and owner page (B3); guests and server safety rules (B2); outdated-app protection (B1); companion deletion (B10); honest answers (B13); old proxy retired (B8); revocable sign-ins (B5); billing events (B4, still switched off); server age record (B6); calendar links and error messages (B9); crisis detection and reporting (B12); deleting one message, one chat, or only the synced copy; encrypted backups with a retention clock.

Also done: password change and recovery, email confirmation and security notices, a person's download of everything the server holds, cleaning erased people out of old exports, and legal holds (built, off).

1. Owner: set up Resend and test real delivery (`EMAIL_SETUP.md`)
2. Owner: run the model comparison (`MODEL_COMPARISON.md`)
Owner items are deferred (`OWNER_DECISIONS.md`) and tracked in `release-blockers.json`. Also done: correcting and changing an account's email, and sign-up that doesn't reveal who has an account.

3. M5: companion identity (2.1 to 2.4)

## Current phase

The approved product direction and phased acceptance criteria are in [PRODUCT_EXPANSION_2027.md](PRODUCT_EXPANSION_2027.md). The existing dependency and release gates still apply; isolated draft product work is not a release candidate.

Companion intelligence comes before more visual work (owner, 2026-12-24). Plan and progress: `COMPANION_INTELLIGENCE.md`.

## Visual work

The Design Bible's stages run alongside M2 to M5 without holding up safety work: the owner has approved the Celestial Retreat as the visual master, so Stages 1 and 2 are settled. Its code and artwork are on `visual/space-development`, switched off by default (`SPACE_INTEGRATION_PLAN.md`). Release conditions are in `OWNER_DECISIONS.md`.

## Branches and releases

One branch per milestone, merged to `main` by pull request. See `RELEASE_CHECKLIST.md` and `OWNER_DECISIONS.md`.

## Release gate for private conversations

Everything in `ROLLBACK_PLAN.md` is built. Still needed from the owner: the GitHub, budget, `BACKUP_KEY` and Resend setup, confirmation that `other-app.com` is hers, a sealed database backup on release day, and legal advice on the past private-chat exposure, backup retention and policy text.

## Owner decisions still open

1. **Email domain.** Real users can't receive account emails without one the owner controls. *Recommended: a subdomain of a domain already owned.*
2. **Free model.** *After the comparison has run.*
