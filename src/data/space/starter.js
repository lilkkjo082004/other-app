// The starter living room, "Celestial Retreat". Data only: the room is described
// here and drawn by the renderer, so more rooms are more data, not more code.
export const STARTER = {
  id: 'living-room', name: 'Living room', theme: 'celestial', version: 1,
  room: { width: 10, depth: 10, wall: 4, entrance: { x: 8.5, y: 8.5 } },
  items: [
    { id: 'window', asset: 'window-cosmic', x: 3, y: 0, z: 1.2, turn: 0 },
    { id: 'moons', asset: 'wall-moon', x: 0, y: 6, z: 2.4, turn: 0 },
    { id: 'rug', asset: 'rug', x: 2, y: 3, turn: 0 },
    { id: 'shelf', asset: 'bookshelf', x: 0, y: 0, turn: 0 },
    { id: 'plant-tall', asset: 'plant-tall', x: 8, y: 0, turn: 0 },
    { id: 'lamp', asset: 'lamp-floor', x: 0, y: 2, turn: 0 },
    { id: 'sofa', asset: 'sofa', x: 0, y: 3, turn: 270 },
    { id: 'side-table', asset: 'side-table-lamp', x: 0, y: 6, turn: 0 },
    { id: 'table', asset: 'coffee-table', x: 3, y: 4, turn: 90 },
    { id: 'cushion-1', asset: 'cushion', x: 6, y: 4, turn: 0 },
    { id: 'cushion-2', asset: 'cushion', x: 4, y: 7, turn: 0 },
    { id: 'plant-small', asset: 'plant-small', x: 0, y: 8, turn: 0 },
  ],
  // Where three companions first settle.
  spots: [{ x: 1.5, y: 4.5 }, { x: 6.5, y: 4.5, z: 0.3 }, { x: 4.5, y: 7.5, z: 0.3 }],
};
