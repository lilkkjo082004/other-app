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

**Writing.** In `src/screens/Chat.jsx`, every message goes through `post()` or `stamp()`, which assign the conversation. Never append to the transcript directly.

**Prompting.** `src/lib/context.js` builds what a companion receives. `buildRequest` filters again, so a caller that passes too much history still can't leak it. Unlabelled messages are dropped.

**Derived content** (memories, journal entries, opinion shifts) carries a `scope`. It is `group` only if everything it came from was group-visible, otherwise `private`. Lore and jokes are made from the group only.

**Sharing** is always the user's choice: one message (`sharedWith`) or one memory (`setAudience`, `MEMORY_CENTER.md`).

## Session format

One JSON document per user, `schema: 2`. `migrateSession` upgrades any older copy and runs wherever a session enters: local load, cloud pull, sign-in, and imported backups. It can be run repeatedly.

- Messages with no recorded conversation become `legacy`. They are not guessed at.
- If the user has only ever had one companion, history is filed as that private chat, because no one else could have been in it.
- A memory held by one companion becomes private to them; one held by several is group knowledge.
- Ids are derived from content, so two devices migrating the same history agree.

Every upgrade is checked by `verifyMigration` before it is trusted. Rolling back safely: `ROLLBACK_PLAN.md`.

## Sync

Client: `src/lib/sync.js`. Server: `server/src/state.js`.

1. Nothing uploads until the cloud copy has been read.
2. A client says which schema it understands. The server neither shows data to, nor accepts it from, a client that is too old.
3. Every save names the revision it was built on. If another device saved first, the copies are combined and sent again.
4. Combining keeps messages, companions and memories from both sides, except anything removed on either (`removed` ids, deleted companions). Other settings come from the newer copy.
5. Returning to the app checks for newer data and adds it without interrupting the open chat.

When the format changes again: raise `SCHEMA_VERSION` and `SCHEMA`, extend `migrateSession` and `verifyMigration`, and move the rollback floor.

## Guests and safety rules

`src/lib/aifetch.js` is the only way the app calls paid AI. It uses the account, or a guest pass from `POST /guest`. The server puts its own safety rules ahead of whatever the app sends (`server/src/safety.js`). Honesty checks live in `src/lib/honesty.js`.

## Storage

See the data inventory in `SECURITY_AND_PRIVACY.md`.

## Paid AI

Every paid call goes through `reserve()` and `settle()` in `server/src/budget.js`. Never call a paid service any other way. See `AI_BUDGET.md`.

## Deployment

Only the `Release to production` workflow deploys, only from `main`. See `RELEASE_CHECKLIST.md`.

## Where the chat lives

`src/screens/Chat.jsx` holds the state and passes each piece what it needs. Nothing in `src/chat/` keeps its own copy of messages or companions.

| Piece | Does |
|---|---|
| `useReplies`, `useCall`, `usePhotos` | Sending, asking the room, calls, photos |
| `useNudges`, `useMoments`, `useInnerLife` | What companions start themselves |
| `useFocus`, `useStickToBottom` | Focus sessions, scrolling |
| `arrange.js` | What the transcript or search shows. Pure, and tested |
| `chatPanel.jsx` | Which full-screen view is open |
| `ChatHeader`, `ChatBanners`, `ChatNotes`, `SearchBar`, `ChatMenu`, `HistoryHits`, `MessageRow`, `Composer`, `DeleteDialog` | The screen itself |

The order of the `use…` calls matters: some of them compete for the one unprompted message allowed at a time.
