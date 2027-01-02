# Security and privacy

## Data inventory

| Data | Where | Synced with an account | How to delete it |
|---|---|---|---|
| Profile, companions, chats, memories, journal, goals, check-ins | `localStorage: other_session_v2` | Yes, D1 `states_v2` | Reset, Delete account |
| Something typed into Plan or Habits that isn't saved yet: the words, where and when, never what the check thought | `localStorage: other_plan_waiting` | No | When it is saved, left out or refused; signing out; Reset; Delete account |
| Copy from before the private-chat upgrade | `other_session_v1` | D1 `state_backups`, encrypted (`BACKUP_INVENTORY.md`) | Reset, Erase the synced copy, Delete account, or deleting any companion |
| What not to remember: subjects as written, forgotten things as fingerprints | in the session above | Yes | Memories, Reset, Delete account |
| Guest pass (random, no personal details) | `other_guest` | No | Reset |
| Safety copy from the last sync merge | `other_session_backup_v1` | No | Reset |
| Older messages (past 600) | IndexedDB `other-archive` | No | Reset |
| Private vault | `other_vault_v2` (encrypted) | **Never** | Vault reset, Reset |
| Habits | `other_habits_v1` | Only habits with reminders on | Remove habit, Reset |
| Values | `other_values_v1` | No | Reset |
| Location, favorite places, visit clusters | `other_location_v1`, `other_fav_places_v1`, `other_visit_clusters_v1` | No (coarse area is included in AI prompts) | Settings, Reset |
| Uploaded sounds | IndexedDB `other-ambiance` | No | Settings, Reset |
| Google Calendar token | `other_gcal_tok` | No | Disconnect, Reset |
| Sign-in token and email | `other_token`, `other_email` | n/a | Sign out, Reset |
| Preferences and "already shown" flags | other `other_*` keys | No | Reset |
| Voice and on-device AI models | Browser caches | No | Clear site data (no personal data) |
| Account, password hash | D1 `users` | n/a | Delete account |
| Mood log | D1 `mood_events` | n/a | Delete account |
| Push subscriptions, reminder log | D1 `push_subscriptions`, `reminder_sends` | n/a | Turn off push, Delete account |
| Calendar feed token | D1 `cal_tokens` | n/a | Turn off or replace the link, Erase the synced copy, Delete account |
| Sign-ins, one row per device | D1 `sign_ins` | n/a | Sign out, Sign out everywhere, Delete account |
| Emailed links, as hashes | D1 `email_tokens` | n/a | Used once, or 30 minutes (reset) and 24 hours (confirm) |
| Unfinished sign-ups (address and password hash) | D1 `email_requests` | n/a | Used once, or 24 hours |
| Address changes, and the old address for undoing one | D1 `email_requests` | n/a | Used once, 24 hours (change) or 3 days (undo), Delete account |
| Whether the email is confirmed | D1 `verified_emails` | n/a | Delete account |
| Count of emails sent, without addresses | D1 `email_log` | n/a | 30 days |
| That someone said or showed they are under 18, after the words were deleted (said or a hint, put right or not, the day; no words, age, companion or chat) | Synced session, in `messages` as kind `age`; D1 `age_notes` | Same | Delete account. A full reset doesn't (`AGE_SAFETY.md`) |
| Random ids of erased accounts | D1 `erasures` | n/a | When no kept export needs them, 90 days at least |
| Legal holds | D1 `legal_holds`, `held_records` | n/a | Off, empty (`LEGAL_HOLDS.md`) |
| The date the person turns 18 | D1 `ages` | n/a | Delete account. The owner can clear a mistyped one |
| Reported messages, with reason and note | D1 `reports` | Only when the person sends one | Owner marks done, 180 days, Delete account |
| Billing event ids | D1 `billing_events` | n/a | 400 days, Delete account |
| AI cost records (no message content) | D1 `ai_usage` | n/a | Unlinked on Delete account; removed after 13 months |
| How the second safety check is doing, in sums for a month: number, cost, time, outcome. No person, chat, day or text | D1 `second_checks` | n/a | Belongs to nobody; shown to the owner only from 20 a month on |
| "That isn’t about my age", a mark on the person’s own message | With the message | With the account | Goes with the message, the chat or the account |
| Entitlement | D1 `entitlements` | n/a | Delete account |

Chat text goes to the AI provider to generate replies, unless on-device AI is on. So do the words of a new or changed task, reminder, habit, goal or note, also one marked "Only me", and the last lines of the chat it comes from: they are checked for harm before they are saved. The answer isn't kept (`SAFETY.md`). The backend stores synced sessions as readable text.

**Reset** clears the cloud session first and stops if that fails, then erases this browser's data and checks that it is gone. It keeps the account, its mood log and the minimal note about being under 18 (`AGE_SAFETY.md`). Another signed-in device still holds its own copy, but doesn't upload it again unless the person asks.

## Private vault

- AES-256-GCM, with a new random IV for every save.
- Key from the passphrase using PBKDF2-HMAC-SHA-256, 600,000 iterations, random 16-byte salt.
- All of it is the browser's Web Crypto. The key can't be exported, stays in memory, and is dropped on lock.
- Locks when the user leaves the screen, hides the app, or is idle for two minutes.
- Upgrading from the old PIN vault encrypts the notes, proves they decrypt, then deletes the unencrypted copy.

**What it does not protect against**

- A weak passphrase. Someone with a copy of the device's data can guess offline.
- A forgotten passphrase. There is no recovery.
- Malicious code already running in the page while the vault is unlocked.
- Traces of the old unencrypted notes that a browser may leave on disk until it reuses the space.
- Rough size: the length of the encrypted data reveals about how much is stored.

## Private conversations

Rules are in `ARCHITECTURE.md`. Limits to be honest about:

- Before this change, companions may have formed memories from each other's private chats. Those memories stay with the companion that already had them, are marked private to it, and can be removed on its profile. A companion's evolved personality may also carry earlier traces.
- Old journal entries, opinion shifts, lore and jokes are left out of prompts. The user can still read them.
- The user's own profile, goals, habits and shared Google Calendar are not tied to a conversation.
- Lock-screen notifications don't quote private content. By default a reminder, habit or check-in names nothing. The person can turn on titles (Settings, Notifications); then one is shown only if it was made in the group, every companion may know it, and nothing in it looks personal (word lists, so they miss things). What was sent is remembered by the item's random id, never its words.

## Backend review

Open items are in `TECHNICAL_AUDIT.md`. In place today: PBKDF2 password hashing (100,000 iterations), signed tokens, per-IP rate limits, server-side model choice, and refusal to run without its secrets.

## Sign-up and changing an account's email

`server/src/address.js`. With account email **on**:

- Sign-up gives the same answer, as fast, for a new and a taken address. The email that follows says which. No account exists until its link is opened **and** the password entered, so nobody can plant an account under someone else's address.
- Changing an address takes a sign-in, the password, and a link sent to the new address that asks for the password again. A misaddressed link is useless to a stranger.
- The current address is warned when a change is asked for, and gets a 3-day undo link when it happens. Undoing signs everyone out and sends a password reset. Nobody else can claim the old address during those 3 days.
- An address that was never confirmed may belong to a stranger, so it is sent nothing.

With account email **off**, as now:

- A never-confirmed address can be corrected at once, with the password. A confirmed one can't be changed.
- A refused sign-up still reveals that an address is taken. Turning email on closes this.

Accepted risk: someone who controls the old mailbox can undo a change for 3 days, even if the person left that mailbox on purpose.

## Needs professional legal review

The four mismatches listed in `TECHNICAL_AUDIT.md`, plus whether existing users should be told about the past private-chat exposure. Nothing here is a compliance claim.
