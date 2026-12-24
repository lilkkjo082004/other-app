# Celestial Retreat: the approved visual master

Approved by the owner on 2026-12-24. **Don't redesign, simplify, re-export or recompress these files.** `npm test` fails if any of them changes by a single byte.

## What is here

| | State |
|---|---|
| Approved artwork: room, furniture, props, light layers (20 images) | **Here**, in `public/space/celestial-retreat/` |
| Asset manifest: sizes, anchors, footprints, activities, light, license | **Here**, `manifest.json` in the same folder |
| Fingerprints of the approved files | **Here**, `celestial-retreat.sha256` |
| Room code, lighting, companion shapes, materials, expressions, movement | **Not here yet** |
| Blender scripts that produced the artwork (`scripts/space-assets/`) | **Not here yet** |
| Its own tests and full documentation (`docs/SPACE_BENCHMARK.md`) | **Not here yet** |

Nothing in the app uses these files yet, so this branch changes nothing people see.

## Provenance and license

- Modelled and rendered for Other from original Blender scripts, in the owner's chat "Isometric companion art direction". Every manifest entry records: original work, no third-party art.
- These copies come from the owner's review page, "Other visual benchmark" (version `1798126605-c6d3`). Each matched the fingerprint that page publishes.
- The images hold no camera, location, author or other hidden metadata.
- Owner of the work: Extratac LLC. The repository being public doesn't license the artwork to anyone else.

## Adding the code

The other chat packaged it as `other-space-isometric.zip`: a patch made against `visual/stage-1-architecture` (`725dfcc`). Use the newest copy, because it was sent more than once.

1. Work on this branch. It already contains everything from pull requests 1 to 8.
2. Check the patch for secrets and personal data first. The repository is public.
3. `git apply --3way --exclude='public/space/celestial-retreat/*' the-space.patch`
4. If the package holds different artwork from the approved files, stop and ask the owner. Don't overwrite.
5. Settle these, all recorded in `OWNER_DECISIONS.md` and the benchmark document:
   - **One geometry.** Keep `src/space`. Remove the unused `src/lib/space`, `scripts/space-plan.mjs` and their tests.
   - **Existing companions stay round** until their person chooses otherwise, and can switch back.
   - **Save a companion's look once**, so later changes can't alter it.
   - New saved fields must survive `mergeSessions`, `eraseCompanion` and `forUpload` (`src/lib/conversations.js`, `sync.js`).
   - Companion movement makes no AI calls.
6. Run every suite, and the visual checks beside the approved review page.

## Release conditions

Not before the critical backend work is finished and verified, **and** it has been tested on real Android and iOS phones.
