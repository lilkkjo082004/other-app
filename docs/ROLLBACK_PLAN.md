# Upgrade and rollback plan: private conversations

The release that separates private chats changes how sessions are stored. This plan makes sure no one loses data, and that **private messages can't leak even if the release goes wrong**.

## Why old versions can't do damage

| Situation | What protects the data |
|---|---|
| An outdated app is still open somewhere | The server refuses its saves and reads (426) and asks it to update |
| It saved just before the upgrade | The upgrade notices, re-reads, and combines |
| Two devices save at once | Each save names the revision it was built on. The loser re-reads, combines, and tries again |
| The website is rolled back | New data is under a new key on the device (`other_session_v2`). Older versions only know the old key |
| The backend is rolled back | New data is in a new table (`states_v2`). Older versions only know `states` |
| The new app meets an old backend | It uploads nothing |
| Someone resets, and an old device wakes up | The account stays marked as upgraded, so old data can't return |

The browser tests run the actual previous version against upgraded data to prove this.

## Backups

1. **Whole database, before release.** Export it, then prove the file restores and encrypt it:

   ```bash
   cd server
   npx wrangler d1 export other --remote --output=../../other-export.sql
   node scripts/backup.mjs seal ../../other-export.sql ../../other-backup.enc
   ```

   It must end with "OK: this backup restores." It removes the readable export and prints a fingerprint: add that to the inventory on the owner page. **Never put either file in this repository, which is public.**
2. **Each account.** On its first upgraded save, the original is encrypted into `state_backups` and the readable copy removed, in one step. This needs the `BACKUP_KEY` secret; without it, accounts wait and nothing upgrades.
3. **Each device.** The original stays under the old key, or in the browser's larger store if space is short.
4. **Cloudflare Time Travel** can also return the whole database to an earlier minute, within the window of your Cloudflare plan. It rewinds everyone, so it is a last resort.

The upgrade itself is checked before it is trusted: every message, companion and memory must still be there. If not, nothing is uploaded and the original is kept.

## If something goes wrong

**Do these in order. Stop when the problem is contained.**

1. **Pause sync** on the owner page. Everyone keeps working on their own device and nothing in the cloud changes. This is instant.
2. **Fix forward.** Release a corrected version from `main`. This is the normal answer.
3. **Roll back to an earlier safe version.** Run the release workflow with an earlier commit. It refuses anything from before private chats were protected, because those versions mix private messages into the group.
4. **Resume sync.** Devices catch up on their own.

**Never** redeploy a version from before this one by other means, such as the Cloudflare or GitHub dashboards. Stored private data would stay hidden from it, but any *new* chat held in it would mix private and group again.

**Restoring one account:** with the person's agreement, enter their email under **Help one person** on the owner page. It adds back anything the upgrade lost, keeps everything newer, and leaves deleted things deleted.

## Release order

1. Merge the pull requests in order.
2. Set the `BACKUP_KEY` secret, and seal a database backup the same day.
3. Run the release with **web and backend**. The backend goes first.
4. With your own account, on two devices: send one private and one group message, and check that both arrive and Settings shows Synced.
5. On the owner page, press **Check backups**, and watch the upgraded count rise.
6. When you're satisfied it worked, press **Upgrade succeeded: start the 60 days**.

## Afterwards

Retention, checks and the inventory: `BACKUP_INVENTORY.md`.
