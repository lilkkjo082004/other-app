# Implementation status

Statuses: Not started, In progress, Implemented, Testing, Verified, Blocked, Deferred. "Verified" here means by automated tests; nothing has been tested on physical phones yet.

Baseline `6ee5216`. Updated 2026-12-24.

| Directive section | Status | Notes |
|---|---|---|
| Phase 0 | Verified | This documentation set |
| 1.1 Conversation isolation | Verified | Unit and browser tests. Not deployed |
| 1.2 Data management | In progress | Done: inventory, full reset, complete export, versioned migration. Remaining: delete a message, a conversation, or a companion's data; disconnect cloud sync and erase only the cloud copy |
| 1.3 Vault | Verified | |
| 1.4 Sync | In progress | Stale and offline devices are safe. Simultaneous editing is not |
| 1.5 Backend security | In progress | Budget, size limits and content restrictions done. See the M2 backlog |
| 1.6 AI safety | In progress | Done: inactivity penalties and guilt wording removed. Remaining: the rest |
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
- Regenerating a reply on one device can bring the old version back when merged with another.
- Archived messages (past 600) don't appear in search or in Earlier chats, only in exports.
