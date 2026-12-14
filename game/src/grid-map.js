// Grid maps: terrain that changes the plan, and the three missions.
// Legend: . sand/grass  F mangrove forest (cover)  H hill (high ground)
//         ~ lagoon water (impassable)  = bridge  S shrine  V village
export const TERRAIN = {
  '.': { name: 'Shore grass', moveCost: 1, cover: 0, high: false },
  F: { name: 'Mangrove', moveCost: 2, cover: 25, high: false },
  H: { name: 'Coral hill', moveCost: 2, cover: 10, high: true },
  '~': { name: 'Lagoon', moveCost: Infinity, cover: 0, high: false },
  '=': { name: 'Bridge', moveCost: 1, cover: 0, high: false },
  S: { name: 'Tide shrine', moveCost: 1, cover: 15, high: false },
  V: { name: 'Village', moveCost: 1, cover: 15, high: false },
};
export const MISSIONS = [
  {
    name: 'Mission 1 — The Lagoon Bridge',
    objective: 'Rout the raiders. Hold the bridge, use the mangroves.',
    rows: [
      '..FF....FF..',
      '.F..HH....F.',
      '....HH..FF..',
      '~~~~~==~~~~~',
      '~~~~~==~~~~~',
      '..FF....FF..',
      '.V...HH...F.',
      '....FHH..V..',
      '..FF....FF..',
    ],
    players: [
      ['shield', 4, 6], ['archer', 3, 7], ['tide', 5, 7],
      ['skirmish', 7, 6], ['lantern', 6, 7],
    ],
    enemies: [
      ['raider', 5, 2], ['raider', 6, 2], ['crossbow', 4, 1],
      ['raider', 7, 1], ['hexer', 6, 0], ['brute', 5, 0],
    ],
    reinforcements: [],
  },
  {
    name: 'Mission 2 — Mangrove Shrine',
    objective: 'Hold the tide shrine (S): it heals who stands on it. Rout the raiders.',
    rows: [
      '.FF......FF.',
      'F..HH..HH..F',
      '..F....F....',
      '.~~..FF..~~.',
      '.~~..SS..~~.',
      '....F..F....',
      '..HH....HH..',
      '.F..V..V..F.',
      '..FF....FF..',
    ],
    players: [
      ['shield', 5, 6], ['archer', 4, 7], ['tide', 6, 7],
      ['skirmish', 7, 6], ['lantern', 5, 7],
    ],
    enemies: [
      ['raider', 2, 2], ['raider', 9, 2], ['crossbow', 5, 1],
      ['hexer', 6, 1], ['raider', 5, 3], ['brute', 6, 0],
    ],
    reinforcements: [{ turn: 3, units: [['raider', 0, 4], ['crossbow', 11, 4]] }],
  },
  {
    name: 'Mission 3 — Karst Fort',
    objective: 'Break the raider chief on the karst. Rout the fort garrison.',
    rows: [
      '..HH....HH..',
      '.F.HHFFHH.F.',
      '....F..F....',
      '~~~..==..~~~',
      '~~~..==..~~~',
      '..FF....FF..',
      '.V..HH..V...',
      '....FHH..F..',
      '..FF....FF..',
    ],
    players: [
      ['shield', 5, 6], ['archer', 4, 7], ['tide', 6, 7],
      ['skirmish', 7, 6], ['lantern', 6, 6],
    ],
    enemies: [
      ['raider', 4, 2], ['raider', 7, 2], ['crossbow', 3, 1],
      ['crossbow', 8, 1], ['hexer', 6, 1], ['chief', 5, 0], ['brute', 6, 2],
    ],
    reinforcements: [{ turn: 4, units: [['raider', 0, 0], ['raider', 11, 0]] }],
  },
];
export function terrainAt(mission, col, row) {
  return TERRAIN[mission.rows[row][col]] || TERRAIN['.'];
}
export function terrainChar(mission, col, row) { return mission.rows[row][col]; }
