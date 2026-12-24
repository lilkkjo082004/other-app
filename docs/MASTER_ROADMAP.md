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

Done: global daily and monthly limits, cost records, owner page, per-person limits, old proxy retired (B3, B8).

1. Require an account or a signed device token for `/ai`, and build safety rules on the server (B2)
2. Revocable sign-in tokens (B5)
3. Stricter billing webhook (B4)
4. Server-side age rules (B6)
5. Companion deletion that really deletes (B10)
6. Revocable calendar links, generic error messages, `/state` size limit (B9)
7. Wider crisis detection and "report this message" (B12)

## Visual work

The Design Bible's stages run alongside M2 to M5 without holding up safety work: Stage 1 (architecture) now, Stage 2 (starter room) once benchmark art is approved, Stages 3 to 5 in M5 and M6, Stage 6 later. See `VISUAL_ARCHITECTURE.md`.

## Branches and releases

One branch per milestone, merged to `main` by pull request. See `RELEASE_CHECKLIST.md` and `OWNER_DECISIONS.md`.

## Owner decisions still open

1. **AI for people without an account.** Keep it, with small limits, or require sign-in? *Recommended: keep it*, so first-time users can meet a companion. The $0.50 per-person limit now applies either way.
2. **AI disclosure in character.** Prompts tell companions never to say "as an AI". *Recommended: they stay in character but always answer honestly if asked.*
3. **Existing trial and $4.99 unlocks.** *Recommended: retire at M8 and honor every existing unlock.*
4. **Companion deletion.** *Recommended: a short, warm acknowledgement without grief.*
5. **Cheaper default model.** Free replies use Claude Haiku 4.5. Haiku 5.5 lists at a tenth of the price, which would stretch the same limit about ten times as far. *Recommended: compare companion voice side by side, then switch.*
