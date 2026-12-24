# Backup inventory

Every place a copy from before the private-chat upgrade can exist. This page lists the kinds. The live counts, checks, dates and the list of database exports are on the owner page, because this repository is public.

| Copy | Where | Protection | Who can open it | Ends |
|---|---|---|---|---|
| **Each account's original session** | D1 `state_backups` | AES-256-GCM with the `BACKUP_KEY` secret, tied to the account | Server recovery code only | Owner's decision after the 60 days |
| **Full database exports** | Wherever the owner keeps them, recorded on the owner page | AES-256-GCM with the owner's passphrase (`server/scripts/backup.mjs`) | Whoever has both the file and the passphrase | Same decision, then "I deleted it" |
| **Cloudflare Time Travel** | Cloudflare | Cloudflare account access | Account administrators | By itself, after the plan's window |
| **The original on each person's device** | `other_session_v1`, or the browser's larger store | The device's own lock. Not encrypted: any key would sit beside it | Anyone using that browser | Reset, or a later version once the owner approves |

Accounts that haven't opened the new version yet have no backup. Their session is still in `states`, in use.

## Rules

- **Recovery only.** Not used in sync, AI prompts, analytics or notifications. A test fails if any other server file reads the backup table.
- **No key, no upgrade.** Without `BACKUP_KEY`, accounts wait on their old copy instead of leaving a readable one.
- **Checked.** Every backup is opened and put through the full upgrade check when the owner presses **Check backups**, and again about weekly. Damage raises an alert.
- **Never deleted by time.** The owner is notified at 14, 7 and 1 days left and when the 60 days end. There is no bulk delete in the code or on the owner page.
- **Legal review counts as open** until the owner marks it finished. That marks it only; it deletes nothing.

## When someone deletes their data

| Copy | What happens |
|---|---|
| Active systems | Gone at once |
| Their encrypted pre-upgrade original | Gone at once |
| Database exports | Flagged on the owner page as needing cleaning, with a monthly reminder |
| Cloudflare Time Travel | Ages out by itself: 30 days at most, 7 on the free plan |
| Their own devices | Reset clears the one they use. Others clear when they next sync or are reset |

**Cleaning an export:** on the owner page, press **Download erasure list**. Then:

```bash
node scripts/backup.mjs clean ../../other-backup.enc ../../other-backup-2.enc ../../erasures.json
```

It makes a new backup without those people. Delete the old file, press **I deleted it**, and add the new fingerprint. **Always clean an export before restoring it,** or deleted data would come back.

The erasure list holds only random account ids, and is itself forgotten once no kept export needs it, after at least 90 days.

Subject to legal review. If a lawyer establishes a duty to preserve someone's records: `LEGAL_HOLDS.md`.

## Key safety

Keep `BACKUP_KEY` and the export passphrase in a password manager, separate from the files. **If a key is lost, those backups can't be opened by anyone.** Changing `BACKUP_KEY` makes earlier backups unreadable.
