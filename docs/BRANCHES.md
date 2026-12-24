# Branches and who works where

**One integration branch: `integration/companion-intelligence`.** All companion, memory, chat and sync work starts from it and comes back to it by pull request. It joins pull requests 14 (Memory Center), 15 (visual approvals and sync) and 16 (companion foundations).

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
| Memory and privacy | `src/lib/memoryrules.js`, `memorycenter.js`, `memory.js`, `recall.js`, `conversations.js` |
| Saving and syncing | `src/lib/sync.js`, `storage.js`, `server/src/state.js` |
| The chat screen | `src/screens/Chat.jsx`, `src/chat/` |

Artwork, room scripts and `docs/visual/` can be worked on separately.

## Order for merging to `main`

1, 2, 3, 4 (closed into the stack), 5, 6, 7, 8, 9, 10, 12, 13, then the integration pull request. 14, 15 and 16 are contained in it and can be closed once it is reviewed. Nothing merges to `main` or deploys without the owner.
