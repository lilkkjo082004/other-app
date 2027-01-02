# Branches and who works where

**One integration branch: `integration/companion-intelligence`.** All companion, memory, chat and sync work starts from it and comes back to it by pull request. It joins pull requests 14, 15, 16, 18 and 19.

## Two sessions (owner, 2026-12-24)

- **Building session:** companion intelligence, memory, chat and sync. The only one that changes the core files below.
- **Review session:** reviews code, tests, and refines visuals. It reports problems in core files as checks in `test/review.mjs` and doesn't edit those files. It may change artwork, `RoomSpace.jsx`, `lib/space/`, `components/space/` and tests.

## Before starting any session

1. `git fetch`, then branch from `origin/integration/companion-intelligence`.
2. Read the open pull requests. If one already touches the files you need, build on it or wait. Don't write a second version.
3. Take in the integration branch again before opening your pull request.

## Core files

Only one open pull request at a time may change these. Say so in its description.

| Area | Files |
|---|---|
| What companions are told | `src/lib/context.js`, `prompt.js`, `turn.js`, `identity.js`, `innerlife.js`, `ai.js` |
| Memory and privacy | `src/lib/memoryrules.js`, `memorycenter.js`, `memory.js`, `memorychange.js`, `replygate.js`, `recall.js`, `conversations.js`, `summaries.js`, `work.js` |
| Safety | `src/lib/crisis.js`, `concern.js`, `care.js`, `carewords.js`, `help.js`, `server/src/safety.js`. Held-out cases in `server/evals/heldout/` belong to the review session |
| Saving and syncing | `src/lib/sync.js`, `storage.js`, `server/src/state.js` |
| The chat screen | `src/screens/Chat.jsx`, `src/chat/` |

Artwork, room scripts and `docs/visual/` can be worked on separately.

**One building session at a time.** On 2026-12-25 two built the same directive at once. Before starting, fetch the branch and say in the Jetpost note "Developer and QA handoffs" what you are taking; if someone has already claimed it, don't build it.

## Pull requests (2026-12-24)

| Pull request | State |
|---|---|
| **17** integration | **The authoritative one.** Contains everything below |
| 14 Memory Center, 15 visual approvals and sync, 16 companion foundations | **Closed as superseded** on 2026-12-25 at the owner's request. Fully contained in 17. Their branches and discussions are kept |
| 18 steady picture test | Merged into 17 |
| 20 review checks | S1 to S9, M1 and M2 are fixed in 17 and run in every pull request (`test/protection.mjs`). Not merged |
| 19 review round 2 | Merged into 17 |
| 1 to 10, 12, 13 | Contained in 17 too. Still useful for reviewing one step at a time |
| 11 | Closed duplicate of 10 |

**2026-12-31: everything is combined on `claude/project-thread-c9z2y6`**, in one draft pull request into `main`: 17 with all the safety work up to 34, the first-run screen (23), and rooms and paint (24). 20 holds checks only and stays out.

**Merging to `main`, when the owner approves:** that one pull request alone. Before it existed: either 1 to 13 in order and then 17, or 17 alone after pointing it at `main`. The result is the same. Nothing merges or deploys without the owner.
