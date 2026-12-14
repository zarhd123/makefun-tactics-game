// Enemy AI: each raider scores every tile it can reach against every
// reefguard it could hit from there — expected damage, kills, finishing
// the wounded, cover and high ground — then takes the best plan. With
// no shot available it advances on the nearest reefguard (or the shrine).
import { manhattan } from './config-palette.js';
import { terrainAt, terrainChar } from './grid-map.js';
import { reachableTiles, unitAt } from './pathfinding-range.js';
import { previewAttack } from './combat-preview.js';

export function planEnemyAction(mission, units, enemy) {
  const reach = reachableTiles(mission, units, enemy, enemy.move);
  const stops = reach.tiles.filter((t) => t.stoppable);
  const players = units.filter((u) => !u.dead && u.side === 'player');
  let best = null;
  for (const stop of stops) {
    const ghost = { ...enemy, col: stop.col, row: stop.row };
    const terrain = terrainAt(mission, stop.col, stop.row);
    for (const target of players) {
      const d = manhattan(ghost, target);
      if (d < enemy.range[0] || d > enemy.range[1]) continue;
      const preview = previewAttack(mission, ghost, target);
      let score = preview.hit / 100 * preview.damage * 10;
      if (preview.kills) score += 120;
      score += (1 - target.hp / target.maxHp) * 25;      // finish the wounded
      if (target.classKey === 'tide' || target.classKey === 'lantern') score += 12;
      score += terrain.cover * 0.35 + (terrain.high ? 8 : 0);
      if (preview.counter) score -= preview.counter.hit / 100 * preview.counter.damage * 4;
      if (!best || score > best.score) best = { score, stop, target, preview };
    }
  }
  if (best) return { kind: 'attack', ...best, reach };
  // No shot: advance toward the nearest player, preferring cover.
  const shrine = findShrine(mission);
  let advance = null;
  for (const stop of stops) {
    const nearest = Math.min(...players.map((p) => manhattan(stop, p)));
    const terrain = terrainAt(mission, stop.col, stop.row);
    let score = -nearest * 10 + terrain.cover * 0.3 + (terrain.high ? 5 : 0);
    if (shrine && enemy.classKey === 'raider') score -= manhattan(stop, shrine) * 2;
    if (!advance || score > advance.score) advance = { score, stop };
  }
  return { kind: 'advance', stop: advance.stop, reach };
}
function findShrine(mission) {
  for (let r = 0; r < mission.rows.length; r++)
    for (let c = 0; c < mission.rows[r].length; c++)
      if (terrainChar(mission, c, r) === 'S') return { col: c, row: r };
  return null;
}
export function shrineThreatened(mission, units) {
  const shrine = findShrine(mission);
  if (!shrine) return false;
  return units.some((u) => !u.dead && u.side === 'enemy' && manhattan(u, shrine) <= 1);
}
export { unitAt };
