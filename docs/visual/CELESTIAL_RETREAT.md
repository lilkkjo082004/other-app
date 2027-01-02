# Celestial Retreat: the approved visual master

Approved by the owner on 2026-12-24. **Don't redesign, simplify, re-export or recompress these files.** `npm test` fails if any of them changes by a single byte.

## What is here

| | State |
|---|---|
| Approved artwork: room, furniture, props, light layers (20 images) | **Here**, in `public/space/celestial-retreat/` |
| Asset manifest: sizes, anchors, footprints, activities, light, license | **Here**, `manifest.json` in the same folder |
| Fingerprints of the approved files | **Here**, `celestial-retreat.sha256` |
| Room code, lighting, companion shapes, materials, expressions, movement | **Here**: `docs/VISUAL_ARCHITECTURE.md` |
| Blender scripts that produced the artwork | **Here**, `scripts/space-assets/`. `pack.py` never writes to the approved folder |
| Additions: a desk, armchair and easel, and turned views of approved pieces | **Approved** 2026-12-24, in `public/space/celestial-retreat-extras/` |

The app uses these files only in builds made with `VITE_NEW_VISUALS=1`, which no release does yet.

## Provenance and license

- Modelled and rendered for Other from original Blender scripts, in the owner's chat "Isometric companion art direction". Every manifest entry records: original work, no third-party art.
- These copies come from the owner's review page, "Other visual benchmark" (version `1798126605-c6d3`). Each matched the fingerprint that page publishes.
- The images hold no camera, location, author or other hidden metadata.
- Owner of the work: Extratac LLC. The repository being public doesn't license the artwork to anyone else.

## Release conditions

Not before the critical backend work is finished and verified, **and** it has been tested on real Android and iOS phones.
