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

**What an AI writes for a companion is held on the server** until another AI has read it (`held()` in `server/src/handlers.js`), and the app shows it only with the server's mark (`released()`, `letThrough()`). See `SAFETY.md`.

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

## Choices on two devices

`src/lib/choices.js`. Each setting, companion status and profile field carries the moment it was chosen (`setAt`), and a later choice wins whichever device saved last. The open chat is compared with what it last reported and with what is stored, so a screen that is behind doesn't write old settings back. The chat always reopens from what is stored now. Age protection only gets stricter: the later 18th birthday of any copy counts (`minorUntil`), as on the server. A cleared chat is kept as "cleared up to" (`wiped`), so a device with more of it can't bring it back.

**Two tabs** on one device are treated like two devices. Each save leaves a mark (`other_saved_by`); a tab that finds another tab's mark combines before it saves, and one that finds the data erased, restored or replaced saves nothing and reloads. While a backup is being put in place, other tabs save nothing. If there is no room for the mark, the tabs aren't coordinated, but the app works.

A copy that arrives from another device or tab is used once, by the screen that was open when it came. A screen that opens later already starts from it.

Two sets of companions that share nobody are never combined: sync stops and says so (`different`).

Drafts belong to one conversation, live in memory only, and are sent with the name of the chat they were typed in. If that chat has ended, they are shown back and go nowhere.

## Backups

`src/lib/backup.js` reads, checks and plans; `restoreSession()` in `src/lib/storage.js` puts one in place as a whole or not at all, and finishes or undoes it if the app was closed halfway. Signed in with the same companions, a backup is added to the account. With other companions, it opens only after signing out here. What was forgotten, deleted or restricted since stays that way, as long as this device or the account still knows about it: after "Erase everything" it doesn't.

Messages past the latest 400 leave the main copy only after the archive has confirmed them.

## Days

Habits, check-ins and Plan use the person's own calendar day (`dayOf()`), counted on the calendar so clock changes don't matter. Ticks saved in UTC by older versions are corrected only when they lie in the future, the one case that is certain.
