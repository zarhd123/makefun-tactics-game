// Movement and attack ranges: Dijkstra over terrain costs, so mangroves
// and hills slow you, water blocks you, and the bridge is a chokepoint.
import { BOARD, manhattan } from './config-palette.js';
import { terrainAt } from './grid-map.js';

export function unitAt(units, col, row) {
  return units.find((u) => !u.dead && u.col === col && u.row === row) || null;
}
export function reachableTiles(mission, units, unit, movePoints) {
  const key = (c, r) => r * BOARD.cols + c;
  const cost = new Map([[key(unit.col, unit.row), 0]]);
  const parent = new Map();
  const queue = [{ col: unit.col, row: unit.row, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > cost.get(key(cur.col, cur.row))) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const col = cur.col + dc, row = cur.row + dr;
      if (col < 0 || row < 0 || col >= BOARD.cols || row >= BOARD.rows) continue;
      const step = terrainAt(mission, col, row).moveCost;
      if (!Number.isFinite(step)) continue;
      const occupant = unitAt(units, col, row);
      if (occupant && occupant.side !== unit.side) continue; // cannot pass enemies
      const next = cur.cost + step;
      if (next > movePoints) continue;
      if (next < (cost.get(key(col, row)) ?? Infinity)) {
        cost.set(key(col, row), next);
        parent.set(key(col, row), { col: cur.col, row: cur.row });
        queue.push({ col, row, cost: next });
      }
    }
  }
  const tiles = [];
  for (const [k, c] of cost) {
    const col = k % BOARD.cols, row = Math.floor(k / BOARD.cols);
    const occupant = unitAt(units, col, row);
    tiles.push({ col, row, cost: c, stoppable: !occupant || occupant === unit });
  }
  return { tiles, cost, parent };
}
export function pathTo(reach, unit, col, row) {
  const key = (c, r) => r * BOARD.cols + c;
  if (!reach.cost.has(key(col, row))) return null;
  const path = [{ col, row }];
  let cur = { col, row };
  while (!(cur.col === unit.col && cur.row === unit.row)) {
    cur = reach.parent.get(key(cur.col, cur.row));
    if (!cur) return null;
    path.unshift({ ...cur });
  }
  return path;
}
export function tilesInRange(col, row, range) {
  const tiles = [];
  for (let r = 0; r < BOARD.rows; r++) for (let c = 0; c < BOARD.cols; c++) {
    const d = manhattan({ col, row }, { col: c, row: r });
    if (d >= range[0] && d <= range[1]) tiles.push({ col: c, row: r });
  }
  return tiles;
}
export function targetsInRange(units, unit, range, side) {
  return units.filter((u) => !u.dead && u.side === side && u !== unit &&
    manhattan(unit, u) >= range[0] && manhattan(unit, u) <= range[1]);
}
