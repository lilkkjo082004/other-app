# Master roadmap

Milestones run in dependency order. No large features until M1 to M3 are verified.

| Milestone | Contents | Depends on | Done when |
|---|---|---|---|
| **M0 Audit** | Directive Phase 0 | – | Docs and baseline recorded |
| **M1 Private means private** | 1.1 isolation and migration, 1.3 vault, full reset, safe sync on open, no inactivity penalties | M0 | Isolation, migration, vault and reset suites pass |
| **M2 Backend safety and cost** | 1.5, 1.6, 1.7: AI access rules, per-account limits, global budget, token and cost ledger, owner report, token revocation, webhook fixes, server-side age rules, crisis handling, companion deletion, error and payload limits | M1 | Every open item B2 to B10 has a test |
| **M3 Reliable sync** | 1.4: record versions, conflict detection, change queue; split up `Chat.jsx` and `Settings.jsx` | M1 | Two devices editing at once lose nothing |
| **M4 Memory Center** | 2.5: search, correct, share, restrict, "don't remember this", and no re-learning of forgotten things | M1, M3 | A forgotten memory never returns |
| **M5 Companion identity** | 2.1 to 2.4: structured profile, turn-taking, inner lives | M2, M4 | Personality-consistency suite |
| **M6 The Space and navigation** | 3.x activities and starter room, 6.x four-tab navigation, Home, design tokens, accessibility | M5 | Works with no AI calls; smooth on a mid-range phone |
| **M7 Shared experiences and onboarding** | 4.x, 5.x | M6 | – |
| **M8 Commercial readiness** | 7.x billing in sandbox, 8.x analytics and notifications, closed beta | M2, owner approval | Sandbox purchase, refund and restore pass |
| **Later** | Phase 9 | M8 | – |

## Backlog for M2, in order

1. Global daily AI cap, on by default (B3)
2. Require an account or a signed anonymous device token for `/ai`; cap input size; build the safety rules on the server so clients can't replace them (B2)
3. Record tokens and cost per request, account, model and feature; owner-only report (B3)
4. Limits per account and device, with a clear message when reached
5. Revocable tokens; reject deleted accounts (B5)
6. Webhook: known events only, replay protection, constant-time check (B4)
7. Server-side age rules (B6)
8. Companion deletion that really deletes (B10)
9. Revocable calendar links; generic error messages; `/state` size limit (B9)
10. Wider crisis detection; "report this message" (B12)
11. Retire or lock down `worker/` (B8)

## Branches

- One branch per milestone, merged by pull request after tests pass.
- Recommended: create `main` as the protected production branch and stop deploying from `claude/continue-other-app-ewuf2q`.
- Recommended: make tests a required step before deploy.

## Owner decisions

1. **Production branch.** Move deploys to a protected `main` with required tests? *Recommended.* Without it, any push to the working branch goes live untested.
2. **Daily AI spending cap.** What amount? A cap can pause cloud replies on a busy day; no cap means no ceiling on the bill. *Recommended: set one now.*
3. **AI for people without an account.** Keep it, with small limits per device, or require sign-in? *Recommended: keep it with small limits*, so first-time users can still meet a companion.
4. **Explicit content.** The older spec plans an explicit adult web tier; the directive doesn't mention it. *Recommended: stay with today's non-explicit limit* until age checks are enforced on the server and counsel has advised.
5. **AI disclosure in character.** Prompts tell companions never to say "as an AI". *Recommended: they stay in character but always answer honestly if asked.*
6. **Existing trial and $4.99 unlocks.** Keep until the subscription launches, or retire now? The unlock is simulated and takes no money. *Recommended: retire at M8 and honor every existing unlock.*
7. **Companion deletion.** The older spec has the others mourn. The directive forbids implying suffering. *Recommended: a short, warm acknowledgement without grief.*
