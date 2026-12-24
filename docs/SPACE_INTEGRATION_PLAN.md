# Merging and releasing the visual update

Branch `space/isometric-room`, based on `visual/celestial-retreat` (`4a08c7e`). One rule above all: **it can be merged early, and it can't be released early.**

## 1. Merge order

1. The existing stack first, in order: `phase0-1/isolation-and-trust`, `m2/ai-budget`, `m2/sync-guard-and-guests`, `m2/accounts-backups-safety`, `m2/model-comparison`, `m2/email-and-erasure`, `visual/celestial-retreat`.
2. Then `space/isometric-room`, as its own pull request.
3. Close `visual/stage-1-architecture` without merging it separately. Its commits are already in the stack, and this branch replaces its unused files.

With the switch off, the app people see is the current one, so merging doesn't hold up safety work.

## 2. One of everything

| Stage 1 file | Now |
|---|---|
| `lib/space/iso.js`, `lib/space/look.js` | Replaced by the versions the app uses |
| `data/space/catalogue.js`, `starter.js` | Removed. Manifests in `public/space/` and layouts in `lib/space/room.js` |
| `scripts/space-plan.mjs`, `visual/starter-room-plan.svg` | Removed. The art exists; `visual/ART_NEEDED.md` stays only as a record |
| Its tests | The 5,000-room depth test and the look rules moved to `test/space.mjs` |

Kept from Stage 1: a look is saved once and never changes by itself, and layout problems are explained in plain words.

`visual/CELESTIAL_RETREAT.md` first suggested keeping `src/space` and removing `src/lib/space`. That described an older package. Now there is one copy, in `src/lib/space`, where Stage 1 put it.

The approved artwork stays byte for byte as locked by `test/visual-master.mjs`. Additions live in their own folder.

## 3. Saved data

| Data | Where | Safe because |
|---|---|---|
| Appearance | `comp.look` | Added only when someone chooses it, or a companion is born with the switch on. Older versions ignore it |
| Room | `spacePos._room` | Beside the old positions, never over them |

No server or database change. Both travel through the existing sync. Tests cover merging two devices, deleting a companion, and going back to a build without the visuals.

## 4. Release gate

`docs/release-gate.json` lists nine conditions. `test/space.mjs` fails if `release.yml` mentions `VITE_NEW_VISUALS` while any of them is false.

| Condition | Now |
|---|---|
| Visual master approved | **Yes** |
| All shipped artwork approved | No. Five collections and the newer pieces are in review |
| Backend security, privacy, data migration, safety verified | No |
| Tested on physical Android and iOS | No. `DEVICE_TEST_PLAN.md` |
| Owner approves the release | No |

## 5. Turning it on, and off again

1. Set every condition to true, with evidence, in a pull request.
2. Add `VITE_NEW_VISUALS: '1'` to the web build step in `release.yml`.
3. Release as usual (`RELEASE_CHECKLIST.md`).
4. To undo, remove that line and release again. People keep their choices and rooms for next time.
