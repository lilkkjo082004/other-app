# Implementation status

Statuses: Not started, In progress, Implemented, Testing, Verified, Blocked, Deferred. "Verified" here means by automated tests; nothing has been tested on physical phones yet.

Baseline `6ee5216`. Updated 2026-12-26.

| Directive section | Status | Notes |
|---|---|---|
| Phase 0 | Verified | This documentation set |
| 1.1 Conversation isolation | Verified | Unit and browser tests. Not deployed |
| 1.2 Data management | Verified | Also: download what the server holds, and clean erased people out of old exports |
| 1.3 Vault | Verified | |
| 1.4 Sync | Verified | Version checks, conflicts, offline, outdated apps, rollback. Sends whole sessions, not changes |
| 1.5 Backend security | Testing | Audit items B1 to B10 fixed; account email changes and private sign-up built; password recovery and account emails pass automated tests. Waiting for a real delivery test |
| 1.6 AI safety | **Blocked for release** | Word check, plus the companion's AI judging danger in the same call (`SAFETY.md`). Protection lasts beyond one message, whole replies are checked first, and only approved sentences are used in an emergency. All of it passes automated tests with pretend replies; the real model is untested and the wording isn't approved. Release blocker `crisis_detection` |
| Independent review of memory, sharing and sync | Verified | 40 problems found on 2026-12-24, 12 serious; all fixed. The reviewer's checks run in every pull request (`test/review-plan.mjs`). A second look at the fixes is still to come |
| Birthday correction | Blocked | Designed only: `BIRTHDAY_CORRECTION.md`. The way of verifying needs the owner's approval |
| Small phones and accessibility | Testing | 15 screens at 320 and 412 px: size, labels, contrast and touch targets pass automated checks (`test/e2e/phone.mjs`). Zoom is allowed again. No real phone or screen reader yet |
| 1.7 Cost controls | Verified | Limits, records, alerts, owner page. Tested on real SQL. Not deployed; owner setup needed. Model comparison built, waiting for the owner to run it |
| 1.8 Refactoring | Verified | `Chat.jsx` went from 2,028 lines to about 640, `Settings.jsx` from 767 to about 90. The pieces are in `src/chat/` and `src/settings/` |
| 2.3 Relationship evolution | Verified | No decay. Relationship kinds and limits set by the person |
| 2.5 Memory Center | Verified | `MEMORY_CENTER.md`. Forgetting covers every path to the AI, nothing expires. Automated tests only |
| Companion intelligence, stages A and B | Testing | `COMPANION_INTELLIGENCE.md`, `INTELLIGENCE_BENCHMARK.md`. Live replies not judged yet |
| Practical usefulness (stage D) | Testing | Tasks, projects, milestones, notes of long chats, four tabs, chosen abilities, explained check-ins: `PLAN_AND_ABILITIES.md`. Automated and browser tests; no live AI, no phones |
| 3 to 9 | Not started | Partial earlier versions exist: The Space, Cowork, Habits, paywall |

## Visual Design Bible

| Stage | Status | Notes |
|---|---|---|
| 1 and 2 Architecture, starter room | Testing | Built and approved. Off by default until `release-gate.json` is met |
| 3 to 6 | In progress | Decorating, activities and five more collections are built and waiting for the owner's review |

## Technical debt

- Messages older than the latest 600 live only in each device's archive. Clearing a whole chat also clears it on other devices when they next sync.
- The chat's pieces have browser tests but no component tests of their own.
- The main bundle is 6 MB because the on-device AI library loads up front.
- A minor's birthday typed wrongly can't be corrected in the app to an adult one: the stricter date holds until it passes or everything is erased.
- Two tabs share chats, plans and settings, but habits, values and the vault are saved by whichever tab wrote last.
- A tab that has to reload loses a half-typed message: drafts are never saved.
- Clearing a chat on a device whose clock is more than ten minutes fast can also remove messages written elsewhere just after it.
- Archived messages (past 600) don't appear in search or in Earlier chats, only in exports.
