// Combat maths and the damage preview: every modifier is named, so a
// miss always explains itself (cover, high ground, mark, guard).
import { clamp, manhattan } from './config-palette.js';
import { terrainAt } from './grid-map.js';

export function previewAttack(mission, attacker, defender, options = {}) {
  const notes = [];
  let hit = 85;
  const defTerrain = terrainAt(mission, defender.col, defender.row);
  const atkTerrain = terrainAt(mission, attacker.col, attacker.row);
  if (options.piercing) notes.push('Piercing: cover ignored');
  else if (defTerrain.cover > 0) {
    hit -= defTerrain.cover;
    notes.push(`${defTerrain.name} cover −${defTerrain.cover}%`);
  }
  if (atkTerrain.high && !defTerrain.high) { hit += 15; notes.push('High ground +15%'); }
  if (defTerrain.high && !atkTerrain.high) { hit -= 10; notes.push('Target uphill −10%'); }
  if (defender.marked) { hit += 20; notes.push('Lantern mark +20%'); }
  hit = clamp(hit, 20, 98);
  let damage = Math.max(1, attacker.atk - defender.def +
    (atkTerrain.high && !defTerrain.high ? 2 : 0) + (defender.marked ? 3 : 0));
  if (defender.guarding > 0) { damage = Math.max(1, damage - defender.guarding); notes.push(`Bulwark guard −${defender.guarding}`); }
  const counter = previewCounter(mission, defender, attacker);
  return { hit, damage, notes, counter, kills: damage >= defender.hp };
}
function previewCounter(mission, defender, attacker) {
  const d = manhattan(defender, attacker);
  if (d < defender.range[0] || d > defender.range[1]) return null;
  const back = previewAttackShallow(mission, defender, attacker);
  return back;
}
function previewAttackShallow(mission, attacker, defender) {
  let hit = 85 - terrainAt(mission, defender.col, defender.row).cover;
  if (terrainAt(mission, attacker.col, attacker.row).high) hit += 15;
  const damage = Math.max(1, attacker.atk - defender.def - (defender.guarding || 0));
  return { hit: clamp(hit, 20, 98), damage };
}
export function missReason(preview) {
  const cover = preview.notes.find((n) => n.includes('cover') || n.includes('uphill'));
  return cover ? `Miss — ${cover.replace(/ −\d+%/, '')}` : 'Miss — the shot went wide';
}
