# Master roadmap

Milestones run in dependency order. No large features until M1 to M3 are verified.

| Milestone | Contents | Depends on | Done when |
|---|---|---|---|
| **M0 Audit** | Directive Phase 0 | – | Docs and baseline recorded |
| **M1 Private means private** | 1.1 isolation and migration, 1.3 vault, full reset, safe sync on open, no inactivity penalties | M0 | Isolation, migration, vault and reset suites pass |
| **M2 Backend safety and cost** | 1.5, 1.6, 1.7: AI access rules, per-account limits, global budget, token and cost ledger, owner report, token revocation, webhook fixes, server-side age rules, crisis handling, companion deletion, error and payload limits | M1 | Every open item B2 to B10 has a test |
| **M3 Reliable sync** | 1.4: conflict protection **done**. Remaining: split up `Chat.jsx` and `Settings.jsx`; send only changes, not whole sessions | M1 | Two devices editing at once lose nothing (**passing**) |
| **M4 Memory Center** | 2.5: search, correct, share, restrict, "don't remember this", and no re-learning of forgotten things | M1, M3 | A forgotten memory never returns |
| **M5 Companion identity** | 2.1 to 2.4: structured profile, turn-taking, inner lives | M2, M4 | Personality-consistency suite |
| **M6 The Space and navigation** | 3.x activities and starter room, 6.x four-tab navigation, Home, design tokens, accessibility | M5 | Works with no AI calls; smooth on a mid-range phone |
| **M7 Shared experiences and onboarding** | 4.x, 5.x | M6 | – |
| **M8 Commercial readiness** | 7.x billing in sandbox, then retire the trial and $4.99 unlocks, honoring every purchase; 8.x analytics and notifications, closed beta | M2, owner approval | Sandbox purchase, refund and restore pass |
| **Later** | Phase 9 | M8 | – |

## Backlog for M2, in order

Done: spending limits and owner page (B3); guests and server safety rules (B2); outdated-app protection (B1); companion deletion (B10); honest answers (B13); old proxy retired (B8); revocable sign-ins (B5); billing events (B4, still switched off); server age record (B6); calendar links and error messages (B9); crisis detection and reporting (B12); deleting one message, one chat, or only the synced copy; encrypted backups with a retention clock.

1. Run the model comparison, then decide (`MODEL_COMPARISON.md`)
2. Change password, and reset a forgotten one. The reset needs an email service, which is an owner decision
3. A person's own export of everything the server holds about them

## Visual work

The Design Bible's stages run alongside M2 to M5 without holding up safety work: Stage 1 (architecture) now, Stage 2 (starter room) once benchmark art is approved, Stages 3 to 5 in M5 and M6, Stage 6 later. See `VISUAL_ARCHITECTURE.md`.

## Branches and releases

One branch per milestone, merged to `main` by pull request. See `RELEASE_CHECKLIST.md` and `OWNER_DECISIONS.md`.

## Release gate for private conversations

Everything in `ROLLBACK_PLAN.md` is built. Still needed from the owner: the GitHub, budget and `BACKUP_KEY` setup, a sealed database backup on release day, and legal advice on the past private-chat exposure, backup retention and policy text.

## Owner decisions still open

1. **Free model.** *After the comparison has run.*
2. **Password reset emails.** Without them, someone who forgets their password can't get back in. *Recommended: choose an email service before the closed beta.*
