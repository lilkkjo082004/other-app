# Merging and releasing the visual update

Branch `visual/space-development`. One rule above all: **it can be merged early, and it can't be released early.**

## 1. Merge order

Every open pull request builds on the one before it. Merge them in number order, each into its own base, and retarget the next one if GitHub doesn't do it by itself.

| # | Branch | What this work needs from it |
|---|---|---|
| 1 | `ci/release-workflow` | The checks and the approval-gated release |
| 2 | `phase0-1/isolation-and-trust` | Private conversations, `mergeSessions`, `eraseCompanion` |
| 3 | `m2/ai-budget` | Nothing. The Space makes no AI calls |
| 4 | `visual/stage-1-architecture` | Replaced here, see below. Still merged in order, because 5 to 9 build on it |
| 5 to 8 | `m2/...` | Sync protection for the saved look and room |
| 9 | `visual/celestial-retreat` | The approved artwork and its lock |
| Next | `visual/space-development` | This work |

If an earlier branch changes, rebase this one and run every suite again. The files both sides touch are `src/lib/companions.js`, `src/lib/conversations.js`, `src/theme.js`, `src/screens/CompanionProfile.jsx`, `test/client.mjs` and `package.json`.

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

**Several devices.** The app used to keep one side's whole room and whole companion when two devices disagreed, so a phone that only had The Space open could undo a room decorated on a laptop. Now each choice remembers when it was made, and the later one wins, whichever device saved last:

- Companion choices (shape, color, voice, softness): `comp.customized`, one time per field.
- Room: `_room.at` holds one time each for furniture, light, names and animations. Where companions stand simply follows the newer copy.
- An open screen takes in a later change straight away. While someone is decorating, it warns them instead.

A change made after seeing another always counts as later, even on a device with a wrong clock. If two devices decorate without having seen each other (one was offline, say), the later clock time wins and the whole room replaces the other, which the owner has accepted. A wrong clock can only matter in that case.

This fix also applies with the visual switch off, because colors had the same problem.

No server or database change. Both travel through the existing sync. Tests cover two real browsers on one account, merging in both directions, deleting a companion, and going back to a build without the visuals.

## 4. Release gate

`docs/release-gate.json` lists nine conditions. `test/space.mjs` fails if `release.yml` mentions `VITE_NEW_VISUALS` while any of them is false.

| Condition | Now |
|---|---|
| Visual master approved | **Yes** |
| All shipped artwork approved | **Yes** |
| Backend security, privacy, data migration, safety verified | No |
| Tested on physical Android and iOS | No. `DEVICE_TEST_PLAN.md` |
| Owner approves the release | No |

## 5. Turning it on, and off again

1. Set every condition to true, with evidence, in a pull request.
2. Add `VITE_NEW_VISUALS: '1'` to the web build step in `release.yml`.
3. Release as usual (`RELEASE_CHECKLIST.md`).
4. To undo, remove that line and release again. People keep their choices and rooms for next time.
