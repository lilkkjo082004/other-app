# Implementation status

Statuses: Not started, In progress, Implemented, Testing, Verified, Blocked, Deferred. "Verified" here means by automated tests; nothing has been tested on physical phones yet.

Baseline `6ee5216`. Updated 2026-12-24.

| Directive section | Status | Notes |
|---|---|---|
| Phase 0 | Verified | This documentation set |
| 1.1 Conversation isolation | Verified | Unit and browser tests. Not deployed |
| 1.2 Data management | Verified | Also: download what the server holds, and clean erased people out of old exports |
| 1.3 Vault | Verified | |
| 1.4 Sync | Verified | Version checks, conflicts, offline, outdated apps, rollback. Sends whole sessions, not changes |
| 1.5 Backend security | Testing | Audit items B1 to B10 fixed; password recovery and account emails pass automated tests. Waiting for a real delivery test |
| 1.6 AI safety | Testing | Server rules, age record, crisis detection and reporting pass automated tests. Live model behavior is unchecked until the comparison runs |
| 1.7 Cost controls | Verified | Limits, records, alerts, owner page. Tested on real SQL. Not deployed; owner setup needed. Model comparison built, waiting for the owner to run it |
| 1.8 Refactoring | Verified | `Chat.jsx` went from 2,028 lines to about 640, `Settings.jsx` from 767 to about 90. The pieces are in `src/chat/` and `src/settings/` |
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

- Messages older than the latest 600 live only in each device's archive. Deleting a whole chat clears the archive on that device, not on others.
- The chat's pieces have browser tests but no component tests of their own.
- The main bundle is 6 MB because the on-device AI library loads up front.
- Archived messages (past 600) don't appear in search or in Earlier chats, only in exports.
