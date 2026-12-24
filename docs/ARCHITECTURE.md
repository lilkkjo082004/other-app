# Architecture

React 18 + Vite PWA on GitHub Pages; Cloudflare Worker + D1 backend in `server/`. The app works without an account; signing in adds sync, push and long-term mood.

## Conversations

`src/lib/conversations.js` is the only place that decides who may see what. Nothing else should filter messages by companion.

| Conversation | Id | Who can use it |
|---|---|---|
| Group | `group` | Every companion, from when they joined |
| Private | `dm:<companionId>` | That companion only |
| Earlier chats | `legacy` | The user only, until they file it |

Each message carries: `id`, `conversationId`, `conversationType`, `author`, `companionId`, `ts`, `visibility`, `sharedWith`, plus its content and attachments.

**Writing.** In `Chat.jsx`, every message goes through `post()` or `stamp()`, which assign the conversation. Never append to the transcript directly.

**Prompting.** `src/lib/context.js` builds what a companion receives. `buildRequest` filters again, so a caller that passes too much history still can't leak it. Unlabelled messages are dropped.

**Derived content** (memories, journal entries, opinion shifts) carries a `scope`. It is `group` only if everything it came from was group-visible, otherwise `private`. Lore and jokes are made from the group only.

**Sharing** is always the user's choice: one message (`sharedWith`) or one memory (`shareMemory`).

## Session format

One JSON document per user, `schema: 2`. `migrateSession` upgrades any older copy and runs wherever a session enters: local load, cloud pull, sign-in, and imported backups. It can be run repeatedly.

- Messages with no recorded conversation become `legacy`. They are not guessed at.
- If the user has only ever had one companion, history is filed as that private chat, because no one else could have been in it.
- A memory held by one companion becomes private to them; one held by several is group knowledge.
- Ids are derived from content, so two devices migrating the same history agree.

**Rolling back:** an older app version can read a schema 2 session, because fields were only added. It would ignore the separation, so rolling back also brings back the leak.

## Sync

1. On open, nothing uploads until the cloud copy has been read.
2. The newer copy wins for companions, settings and memories. Messages from both are kept.
3. If the cloud copy can't be read, the app works locally and retries on reconnect and every minute.
4. A replaced local copy is kept in `other_session_backup_v1`.

**Known limit:** two devices in use at the same moment can still overwrite each other. That needs a version check on the server (M3).

## Storage

See the data inventory in `SECURITY_AND_PRIVACY.md`.

## Paid AI

Every paid call goes through `reserve()` and `settle()` in `server/src/budget.js`. Never call a paid service any other way. See `AI_BUDGET.md`.

## Deployment

Only the `Release to production` workflow deploys, only from `main`. See `RELEASE_CHECKLIST.md`.
