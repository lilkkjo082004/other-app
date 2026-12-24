# Implementation status

Statuses: Not started, In progress, Implemented, Testing, Verified, Blocked, Deferred. "Verified" here means by automated tests; nothing has been tested on physical phones yet.

Baseline `6ee5216`. Updated 2026-12-24.

| Directive section | Status | Notes |
|---|---|---|
| Phase 0 | Verified | This documentation set |
| 1.1 Conversation isolation | Verified | Unit and browser tests. Not deployed |
| 1.2 Data management | In progress | Done: inventory, reset, export, migration, companion deletion. Remaining: delete one message or conversation; erase only the cloud copy |
| 1.3 Vault | Verified | |
| 1.4 Sync | Verified | Version checks, conflicts, offline, outdated apps, rollback. Sends whole sessions, not changes |
| 1.5 Backend security | In progress | Budget, guests, input limits, state protection done. See the M2 backlog |
| 1.6 AI safety | In progress | Server safety rules, honesty, friendship-only default, no guilt or grief. Remaining: server age checks, wider crisis detection, reporting |
| 1.7 Cost controls | Verified | Limits, records, alerts, owner page. Tested on real SQL. Not deployed; owner setup needed. Smarter model routing not started |
| 1.8 Refactoring | In progress | Conversation rules and prompt assembly extracted from `Chat.jsx` and `ai.js` |
| 2.3 Relationship evolution | In progress | Decay and "rupture" removed |
| 2.5 Memory Center | Not started | Sharing a private memory from a profile exists |
| 3 to 9 | Not started | Partial earlier versions exist: The Space, Cowork, Habits, paywall |

## Visual Design Bible

| Stage | Status | Notes |
|---|---|---|
| 1 Architecture | Verified | Foundation and plan. Benchmark art is not started |
| 2 Starter room | Blocked | Waiting for approved art |
| 3 to 6 | Not started | |

## Technical debt

- `Chat.jsx` is still too large and has no component tests.
- The main bundle is 6 MB because the on-device AI library loads up front.
- Archived messages (past 600) don't appear in search or in Earlier chats, only in exports.
