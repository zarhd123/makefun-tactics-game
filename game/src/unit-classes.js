// Unit classes: five reefguards whose abilities combine, six raider kinds.
// Silhouette keys drive the vector drawing in render-units.js.
export const CLASSES = {
  shield: {
    name: 'Shieldbearer', short: 'SH', side: 'player', hp: 30, atk: 9, def: 5,
    move: 4, range: [1, 1], speed: 3, colour: '#2a7fbf', accent: '#f4b942',
    silhouette: 'shield', ability: 'Bulwark',
    abilityText: 'Bulwark: you + adjacent allies take −3 damage until next turn.',
    blurb: 'Wall of the reef. Holds the bridge.',
  },
  archer: {
    name: 'Longbow', short: 'LB', side: 'player', hp: 20, atk: 10, def: 2,
    move: 4, range: [2, 3], speed: 6, colour: '#2e9e6b', accent: '#fff3dc',
    silhouette: 'bow', ability: 'Piercing Shot',
    abilityText: 'Piercing Shot: ignores cover (cooldown 2).',
    blurb: 'Shoots over the mangroves. Loves high ground + a mark.',
  },
  tide: {
    name: 'Tidecaller', short: 'TC', side: 'player', hp: 19, atk: 7, def: 2,
    move: 4, range: [1, 2], speed: 5, colour: '#7b5ea7', accent: '#8be9e2',
    silhouette: 'staff', ability: 'Mend',
    abilityText: 'Mend: heal an ally in range 3 for 12 HP.',
    blurb: 'Mends wounds with lagoon water.',
  },
  skirmish: {
    name: 'Skirmisher', short: 'SK', side: 'player', hp: 22, atk: 10, def: 3,
    move: 6, range: [1, 1], speed: 9, colour: '#e76f51', accent: '#264653',
    silhouette: 'blades', ability: 'Dash',
    abilityText: 'Dash: after attacking, move up to 3 more tiles.',
    blurb: 'Fast twin blades. Strikes, then slips away.',
  },
  lantern: {
    name: 'Lantern Keeper', short: 'LK', side: 'player', hp: 20, atk: 6, def: 3,
    move: 5, range: [1, 2], speed: 7, colour: '#d98e04', accent: '#ffe9a8',
    silhouette: 'lantern', ability: 'Mark',
    abilityText: 'Mark: target in range 4 takes +20% hit, +3 damage.',
    blurb: 'Marks targets for the Longbow. The combo starter.',
  },
  raider: {
    name: 'Raider', short: 'RA', side: 'enemy', hp: 22, atk: 9, def: 3,
    move: 4, range: [1, 1], speed: 5, colour: '#8e2a3c', accent: '#e8b4b8',
    silhouette: 'axe', blurb: 'Cutlass raider.',
  },
  crossbow: {
    name: 'Crossbow', short: 'CB', side: 'enemy', hp: 18, atk: 9, def: 2,
    move: 4, range: [2, 3], speed: 4, colour: '#6d3b8e', accent: '#d9c2f0',
    silhouette: 'crossbow', blurb: 'Shoots from the trees.',
  },
  hexer: {
    name: 'Hexer', short: 'HX', side: 'enemy', hp: 17, atk: 10, def: 1,
    move: 4, range: [1, 2], speed: 6, colour: '#3d348b', accent: '#b8f1cc',
    silhouette: 'hexstaff', blurb: 'Curses from range 2.',
  },
  brute: {
    name: 'Brute', short: 'BR', side: 'enemy', hp: 34, atk: 12, def: 4,
    move: 3, range: [1, 1], speed: 2, colour: '#5e1a28', accent: '#f4b942',
    silhouette: 'club', blurb: 'Slow, huge, hits like a wave.',
  },
  chief: {
    name: 'Raider Chief', short: 'CH', side: 'enemy', hp: 40, atk: 13, def: 5,
    move: 4, range: [1, 1], speed: 8, colour: '#3b0d18', accent: '#ffd166',
    silhouette: 'chief', blurb: 'The boss of the karst fort.',
  },
};
let nextId = 1;
export function makeUnit(classKey, col, row) {
  const c = CLASSES[classKey];
  return {
    id: nextId++, classKey, name: c.name, side: c.side, col, row,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    range: c.range, speed: c.speed, colour: c.colour, accent: c.accent,
    silhouette: c.silhouette, short: c.short,
    acted: false, moved: false, marked: false, guarding: 0, cooldown: 0,
    px: col, py: row, flash: 0, dead: false,
  };
}
export function resetUnitIds() { nextId = 1; }
