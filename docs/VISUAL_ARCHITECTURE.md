# Visual architecture: isometric 2.5D

How The Space and the companions are drawn, and the rules for adding to them. **Celestial Retreat is the approved visual master** (`OWNER_DECISIONS.md`): match it, never redesign it.

Everything here is behind `VITE_NEW_VISUALS`, off by default. Releasing it is covered in `SPACE_INTEGRATION_PLAN.md`.

## 1. Rendering

**Pre-rendered furniture, live SVG companions, plain React.** No game engine, no WebGL, no new app dependency.

- **One camera.** Blender scripts in `scripts/space-assets/` render every object with the same 2:1 camera, scale and neutral light, so consistency is built in.
- **Light.** `src/lib/space/light.js` relights those images for morning, afternoon, evening and night. It runs when light or a piece changes, never every frame. Lamps have one extra glow image. Other collections may adjust light and contrast (`tone`, `grade` in `scripts/space-assets/themes.json`); the master never does.
- **Window.** The sky is painted behind a transparent pane.
- **Companions** stay SVG, so stretching works.
- **Budgets.** A furnished room stays under 400 KB, checked by a test. Art loads only when The Space opens, and only what the room uses. No AI calls for movement or activities.

## 2. Coordinates and depth

| Idea | Rule | Code |
|---|---|---|
| Tile | 160 × 80 px, 2:1. `gx` runs down-right, `gy` down-left, `z` up. Walls at `gx = 0` and `gy = 0` | `lib/space/iso.js` |
| Position | Always tiles, never pixels | |
| Depth | Compares object volumes, not centres, so companions pass around long furniture correctly | |
| Floor | Quarter-tile grid. Only the largest connected area counts as walkable | `lib/space/floor.js` |

## 3. Rooms

A room is data (`lib/space/room.js`): whose walls, whose floor, and up to 26 pieces with a position and a turn of 0 or 90 degrees. Pieces are named `theme:piece`, so collections mix freely.

- **More than one room** (`lib/space/rooms.js`). The Retreat stays in `_room.layout`; added ones are in `_room.rooms` (`{ name, layout, made }`), at most 12. Every room and every name has its own time in `_room.at` (`room:<id>`, `name:<id>`), so two devices changing different rooms both keep their change (`mergeSpace()`). Which room is open (`here`) is each device's own.
- **Paint** (`lib/space/paint.js`): `layout.paint` holds a hex color for `leftWall`, `rightWall`, `floor` or `item:<id>`. It recolors the neutral render before the room is lit, so grain, shadow and time of day stay. The art files are never changed. On a wall only the wallpaper takes paint.
- **What counts as wallpaper** (`wallsOf()`): the curtains and window frame are traced by the shapes they were made with, the rest is told by color. A small enclosed area, such as inside the star chart, is painted only if it is almost exactly the wall's color, so prints and plates are not. The inside edge of the window opening stays as it is.
- **Older versions of the app don't know added rooms or paint.** A device says what it knows (`knows: ['rooms']`). When one that doesn't say so saves, the server puts back what it left out (`server/src/space.js`). Such a device still can't remove paint or rooms, only leave them.
- **The same room changed on two devices at once:** the later version shows, the other is kept in `_room.other`, and the person looks at both and chooses. Which room is open is never synced.
- **What can't be painted yet:** trim (skirting, rail, cornice, floor edge), window frame, curtains, beams, wall lights, pictures and garlands. There are no doors. A piece takes one color as a whole, not its cushions or legs apart. Added rooms start as a Sunroom (the Botanical Sanctuary collection); other collections are under Decorate, Whole rooms. A room can't be deleted yet.
- `readLayout()` checks a saved room field by field. Unknown or damaged pieces are left out.
- `blocked()` and `checkLayout()` explain problems in plain words. Bad spots are refused; warnings about reach are shown but don't stop anyone.
- Saved under `spacePos._room`: `{ v, light, names, motion, layout, rooms, here, at, pos }`. The old screen positions beside it are never changed, so turning the visuals off loses nothing.

## 4. Behaviour

`lib/space/world.js`. Companions choose by personality, energy and time of day, avoid repeats, and never share a seat. Activities belong to objects: reading, gardening, sky-watching, relaxing, napping, working at a desk, painting at an easel, and talking to each other. All of it runs on the device.

## 5. Companion looks

`lib/space/look.js`. Three things that never affect each other: **identity** (the look), **mood** (expression), **activity** (pose and prop).

- `comp.look` is the only place appearance is stored. No look, or `style: 'original'`, means the original round body.
- New companions get a look at birth. Existing ones only when their person chooses it, and `switchLook()` goes both ways without losing either.
- Temperament picks one of six silhouettes and suggests a material. Proportions, eyes, mouth, cheeks, brows, finish, rim, tint, sparkle pattern, hop, breathing and blink vary per companion.
- `MATERIALS` is the owner-approved set. Bodies too dark for their own eyes are lifted just until the face reads.
- Fourteen expressions ease between each other. None may show distress to bring someone back.

## 6. Adding art

1. Model it in `scripts/space-assets/` with the shared kit.
2. `python3 render.py /tmp/out THEME [piece]`, then `python3 pack.py /tmp/out public/space`.
3. Compare it beside the master: perspective, scale, light direction, materials, clean edges, anchor, depth, readability on a phone.
4. It stays `in-review` in its manifest until the owner has seen and approved it. Approvals are recorded in `scripts/space-assets/approved.json`. Never mark it approved yourself.
5. After approval, add its fingerprints (`node test/visual-master.mjs --update`) and, for a new room or material, its picture (`node test/e2e/baseline.mjs dist-bench --update`).

The approved files in `public/space/celestial-retreat/` are locked by fingerprint (`test/visual-master.mjs`). Never edit, re-export or recompress them. Additions go to `celestial-retreat-extras/`, and the app merges them.

## 7. Screens

| File | Role |
|---|---|
| `screens/CompanionSpace.jsx` | Chooses the classic or new Space from the switch |
| `screens/RoomSpace.jsx` | The room: camera, touch, keyboard, decorating |
| `components/space/` | Asset loading, View options, decorating tray |
| `components/SquishyBlob.jsx` | Chooses the original or new body per companion |

Animations (stars, candlelight, plants, curtains) stop with reduced motion, Calm Mode, or the Room animations setting.
