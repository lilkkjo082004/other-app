# Visual architecture: isometric 2.5D

Stage 1 of the owner's Visual Design Bible. The rules here are binding for all work on The Space.

## 1. Where things stand

| Today | Verdict |
|---|---|
| `SquishyBlob.jsx`: 22 spring-linked points drawn as one SVG path, with one or two finger stretching, blinking, gaze and six expressions | **Keep.** This is Other's signature. Extend it |
| Body shape: a circle with slight irregularity | Too alike. The bible wants distinct silhouettes |
| Expressions: 6 of the 14 required, switched by mood | Extend with the same parameters; blend between them |
| Each blob runs its own animation loop, even at rest | Move to one shared loop that stops offscreen and respects reduced motion |
| `CompanionSpace.jsx`: companions float on a flat dark background, positions saved as screen percentages | Replace the background and positions. Keep petting, dragging and stretching |
| Conversations between companions in The Space come from templates | **Keep.** No AI cost |
| "Profile" is a 9.5 px text button; companions can't be petted or moved by keyboard | Fix in Stage 2 |

## 2. Rendering strategy

**Layered images and SVG in React. No game engine, no WebGL, no new library.**

- Furniture: one image each, positioned with CSS and drawn in depth order.
- Companions: the existing SVG blobs, placed among the furniture in that same order.
- Light: translucent color layers over the room for each time of day, plus separate glow images for lamps. No second set of furniture.
- Window: a changing sky behind a transparent pane.

A room has about a dozen still images and three animated companions, which browsers handle well. If measurements on a mid-range phone fall below a steady 50 frames per second, move the furniture layer to a single canvas before considering WebGL.

**Budgets:** starter room art under 1.5 MB in total, loaded only when The Space opens; nothing animates offscreen; no AI calls for movement or activities.

## 3. Coordinates and depth

`src/lib/space/iso.js`

| Idea | Rule |
|---|---|
| Tile | 64 × 32 px, 2:1 |
| Grid | x runs down-right, y down-left, z up. Walls stand at x = 0 and y = 0 |
| Position | Always in tiles, never pixels, so one layout fits every screen |
| Object | A box: position, width, depth, height |
| Depth | Decided by which box covers which, not by a single number, so long sofas sort correctly |
| Anchor | Bottom centre of the image sits at the box's front corner |

## 4. Starter room

![Placement plan, not artwork](visual/starter-room-plan.svg)

10 × 10 tiles, 12 pieces. The seating group faces the open side, the window takes the right wall, and more than 70% of the floor stays walkable. Three companions each have a reachable place to settle. Data: `src/data/space/starter.js`. Bedrooms and other rooms will be more data, not new code.

## 5. Objects, placement and activities

`src/data/space/catalogue.js` is the asset manifest. Each piece has an id, name, category, theme, size in tiles, directions it can face, whether it blocks the way, activity points, options, entitlement, image, license and status.

- **Nothing is drawn until its status is `approved` and its license is recorded.** There are no stand-in shapes.
- `layoutProblems()` finds items that don't fit, overlap, face the wrong way, block the entrance, or cut something off, and says so in plain words. Decoration mode will show those words.
- Activities belong to objects: the bookshelf offers reading, plants offer gardening, cushions offer rest, sleep and journaling, the window offers stargazing. Companions choose by personality, mood, time and what is free. No AI needed.

## 6. Companion looks

`src/lib/space/look.js` gives each companion a lasting look, saved once and never changed by mood, renaming, recoloring or reloading.

| Part | Varies |
|---|---|
| Shape | Height, breadth, how settled the base is, asymmetry |
| Face | Eye size and spacing, brows |
| Material | Jelly, opal, frosted, iridescent or starlit; clarity, glow, sparkle |
| Movement | Bounce, pace, float, gaze, tilt |

Personality nudges these and companions can match several leanings at once, so there are no fixed types. Two warm companions still look like different individuals.

**Expressions to add:** neutral, curious, amused, thoughtful, confused, embarrassed, surprised, relaxed, focused. None of them may show distress to bring someone back.

## 7. Roadmap and checks

| Stage | Work | Passes when |
|---|---|---|
| 1 | This document, geometry, manifest, looks | Done, automated tests |
| Benchmark | Room shell, sofa, bookshelf, tall plant; three companions; day and night | **Owner approves** |
| 2 | Draw the room, place companions, keyboard access, shared animation loop | Correct depth in every position; 50+ fps on a mid-range phone; text readable day and night |
| 3 | Walking, activities, new expressions | No AI calls; nothing repeats noticeably in ten minutes |
| 4 | Decorating, saved layouts, undo | Bad layouts are explained; layouts survive reload and sync |
| 5 | Time of day, weather, seasons | Same furniture art throughout |
| 6 | More themes and rooms | Matches the benchmark |

## What is needed from the owner

The tools used for this work can't produce artwork at the standard the bible sets. `visual/ART_NEEDED.md` lists every starter piece with a ready-to-use prompt and delivery specification. Start with the shell, sofa, bookshelf and tall plant. Those four show whether the style holds before anything else is made.
