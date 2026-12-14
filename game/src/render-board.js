// Board rendering: terrain, range overlays that never hide the board
// (translucent fill + bright rim), cursor, floaters, and overlays.
import { BOARD, COLOURS, FONT, tileCentre } from './config-palette.js';
import { terrainChar } from './grid-map.js';
import { tilesInRange } from './pathfinding-range.js';
import { drawUnit, roundRect } from './render-units.js';
import { drawHeader, drawTurnOrderStrip, drawSidePanel, drawLogBar, drawBanner, wrapText } from './hud-panels.js';
import { CLASSES } from './unit-classes.js';

export function renderGame(ctx, game) {
  ctx.fillStyle = '#dff0ec';
  ctx.fillRect(0, 0, 1280, 800);
  drawHeader(ctx, game);
  drawTurnOrderStrip(ctx, game);
  drawBoard(ctx, game);
  drawSidePanel(ctx, game);
  drawLogBar(ctx, game);
  drawBanner(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.showHelp) drawHelp(ctx, game);
  if (game.screen === 'missionWin') drawMissionWin(ctx, game);
  if (game.screen === 'victory') drawVictory(ctx, game);
  if (game.screen === 'defeat') drawDefeat(ctx, game);
}
function drawBoard(ctx, game) {
  const { tile } = BOARD;
  ctx.save();
  ctx.fillStyle = '#0d2b33';
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.cols * tile + 12, BOARD.rows * tile + 12, 14);
  ctx.fill();
  for (let row = 0; row < BOARD.rows; row++)
    for (let col = 0; col < BOARD.cols; col++)
      drawTerrainTile(ctx, game, col, row);
  drawOverlays(ctx, game);
  // Units sorted by row so southern units overlap northern ones
  const units = game.units.filter((u) => !u.dead).slice().sort((a, b) => a.py - b.py);
  for (const unit of units) drawUnit(ctx, unit, game.time);
  drawSelectionRing(ctx, game);
  drawFloaters(ctx, game);
  ctx.restore();
}
function drawTerrainTile(ctx, game, col, row) {
  const { tile } = BOARD;
  const x = BOARD.x + col * tile, y = BOARD.y + row * tile;
  const ch = terrainChar(game.mission, col, row);
  const checker = (col + row) % 2 === 0;
  if (ch === '~') {
    ctx.fillStyle = checker ? COLOURS.water : COLOURS.waterDeep;
    ctx.fillRect(x, y, tile, tile);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    const wave = Math.sin(game.time * 1.6 + col * 1.3 + row) * 3;
    ctx.beginPath();
    ctx.arc(x + 18 + wave, y + 24, 9, Math.PI * 0.1, Math.PI * 0.9);
    ctx.arc(x + 44 - wave, y + 44, 9, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  } else if (ch === '=') {
    ctx.fillStyle = COLOURS.waterDeep; ctx.fillRect(x, y, tile, tile);
    ctx.fillStyle = COLOURS.bridge;
    ctx.fillRect(x + 4, y, tile - 8, tile);
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + 4, y + i * 16); ctx.lineTo(x + tile - 4, y + i * 16); ctx.stroke();
    }
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x + 4, y, 5, tile); ctx.fillRect(x + tile - 9, y, 5, tile);
  } else {
    ctx.fillStyle = checker ? COLOURS.grass : COLOURS.grassDark;
    if (ch === 'H') ctx.fillStyle = checker ? '#e3b06a' : COLOURS.hill;
    ctx.fillRect(x, y, tile, tile);
    if (ch === 'F') drawMangrove(ctx, x, y, col, row);
    if (ch === 'H') {
      ctx.strokeStyle = 'rgba(122,74,33,0.65)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x + 32, y + 40, 20, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 32, y + 40, 11, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#7a4a21'; ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.fillText('▲ HIGH', x + 12, y + 14);
    }
    if (ch === 'S') drawShrine(ctx, x, y);
    if (ch === 'V') drawVillage(ctx, x, y);
    if (ch === '.') {
      ctx.fillStyle = 'rgba(255,243,220,0.5)';
      ctx.beginPath(); ctx.arc(x + 14 + ((col * 7 + row * 13) % 34), y + 16 + ((col * 11 + row * 5) % 34), 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(23,50,59,0.20)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
}
function drawMangrove(ctx, x, y, col, row) {
  const sway = Math.sin(col * 2.1 + row * 1.3) * 2;
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + 32, y + 56); ctx.lineTo(x + 32 + sway, y + 34); ctx.stroke();
  ctx.fillStyle = COLOURS.forest;
  for (const [dx, dy, r] of [[32, 24, 19], [17, 34, 13], [47, 34, 13]]) {
    ctx.beginPath(); ctx.arc(x + dx + sway, y + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#3f9e73';
  ctx.beginPath(); ctx.arc(x + 26 + sway, y + 18, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,243,220,0.9)'; ctx.font = '800 10px "Trebuchet MS", sans-serif';
  ctx.fillText('COVER', x + 13, y + 61);
}
function drawShrine(ctx, x, y) {
  ctx.fillStyle = '#fff3dc';
  ctx.fillRect(x + 10, y + 26, 7, 30); ctx.fillRect(x + 47, y + 26, 7, 30);
  ctx.fillStyle = COLOURS.shrine;
  ctx.fillRect(x + 4, y + 16, 56, 9);
  ctx.fillRect(x + 12, y + 30, 40, 6);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x + 32, y + 46, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8e2a3c'; ctx.font = '800 10px "Trebuchet MS", sans-serif';
  ctx.fillText('SHRINE +4', x + 9, y + 63);
}
function drawVillage(ctx, x, y) {
  ctx.fillStyle = '#fff3dc'; ctx.fillRect(x + 16, y + 30, 32, 24);
  ctx.fillStyle = '#b5542d';
  ctx.beginPath(); ctx.moveTo(x + 11, y + 32); ctx.lineTo(x + 32, y + 14); ctx.lineTo(x + 53, y + 32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(x + 27, y + 40, 10, 14);
  ctx.fillStyle = 'rgba(23,50,59,0.75)'; ctx.font = '800 10px "Trebuchet MS", sans-serif';
  ctx.fillText('VILLAGE', x + 12, y + 63);
}
function tileOverlay(ctx, col, row, fill, rim) {
  const x = BOARD.x + col * BOARD.tile, y = BOARD.y + row * BOARD.tile;
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, BOARD.tile - 4, BOARD.tile - 4);
  ctx.strokeStyle = rim; ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 2.5, y + 2.5, BOARD.tile - 5, BOARD.tile - 5);
}
function drawOverlays(ctx, game) {
  if (game.screen !== 'battle') return;
  const sel = game.selected;
  // Hover / keyboard cursor
  if (game.cursor) {
    const { col, row } = game.cursor;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD.x + col * BOARD.tile + 1.5, BOARD.y + row * BOARD.tile + 1.5, BOARD.tile - 3, BOARD.tile - 3);
    ctx.strokeStyle = 'rgba(23,50,59,0.8)'; ctx.lineWidth = 1.2;
    ctx.strokeRect(BOARD.x + col * BOARD.tile + 4, BOARD.y + row * BOARD.tile + 4, BOARD.tile - 8, BOARD.tile - 8);
  }
  if (!sel || game.phase !== 'player') return;
  if (game.dashUnitId === sel.id) {
    const reach = game.moveReach({ ...sel, moved: false, acted: false, move: 3 });
    // dash reach computed directly to avoid mutating the unit
    importDashTiles(ctx, game, sel);
    return;
  }
  if (sel.side !== 'player' || sel.acted) return;
  // Attack range ring first (under move tiles): coral rim, board visible
  for (const t of tilesInRange(sel.col, sel.row, sel.range))
    if (terrainChar(game.mission, t.col, t.row) !== '~') tileOverlay(ctx, t.col, t.row, COLOURS.attackTile, 'rgba(201,42,75,0.75)');
  // Movement range: teal
  const reach = game.moveReach(sel);
  if (reach) for (const t of reach.tiles)
    if (t.stoppable && !(t.col === sel.col && t.row === sel.row))
      tileOverlay(ctx, t.col, t.row, COLOURS.moveTile, 'rgba(17,112,126,0.85)');
  // Ability targets glow gold / green
  if (game.abilityArmed) {
    const fill = game.abilityArmed === 'mend' ? COLOURS.healTile : COLOURS.markTile;
    for (const target of game.abilityTargets(sel))
      tileOverlay(ctx, target.col, target.row, fill, '#b97a04');
  }
  // Enemies you can hit right now get a pulsing target reticle
  const pulse = 3 + Math.sin(game.time * 5) * 1.5;
  for (const enemy of game.attackTargets(sel)) {
    const c = tileCentre(enemy.col, enemy.row);
    ctx.strokeStyle = COLOURS.coral; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.x, c.y, 26 + pulse, 0, Math.PI * 2); ctx.stroke();
  }
  if (game.preview) {
    const c = tileCentre(game.preview.defender.col, game.preview.defender.row);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c.x, c.y, 30, 0, Math.PI * 2); ctx.stroke();
    const a = tileCentre(game.preview.attacker.col, game.preview.attacker.row);
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 10); ctx.lineTo(c.x, c.y - 10); ctx.stroke();
    ctx.setLineDash([]);
  }
}
function importDashTiles(ctx, game, sel) {
  // Recompute a 3-tile reach without touching unit flags.
  const reach = dashReach(game, sel);
  for (const t of reach)
    if (!(t.col === sel.col && t.row === sel.row))
      tileOverlay(ctx, t.col, t.row, COLOURS.moveTile, 'rgba(17,112,126,0.9)');
}
function dashReach(game, sel) {
  const savedMoved = sel.moved, savedActed = sel.acted, savedMove = sel.move;
  sel.moved = false; sel.acted = false; sel.move = 3;
  const reach = game.moveReach(sel);
  sel.moved = savedMoved; sel.acted = savedActed; sel.move = savedMove;
  return reach ? reach.tiles.filter((t) => t.stoppable) : [];
}
function drawSelectionRing(ctx, game) {
  const sel = game.selected;
  if (!sel || sel.dead) return;
  const cx = BOARD.x + (sel.px + 0.5) * BOARD.tile;
  const cy = BOARD.y + (sel.py + 0.5) * BOARD.tile;
  ctx.strokeStyle = COLOURS.gold; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 23, 26, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  const bounce = Math.sin(game.time * 4) * 3;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 52 + bounce); ctx.lineTo(cx + 8, cy - 52 + bounce); ctx.lineTo(cx, cy - 40 + bounce);
  ctx.closePath(); ctx.fill();
}
function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    const age = game.time - f.born;
    const c = tileCentre(f.col, f.row);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 1.8);
    ctx.font = '800 19px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,243,220,0.95)';
    const y = c.y - 44 - age * 26;
    ctx.strokeText(f.text, c.x, y);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, c.x, y);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}
function overlayPanel(ctx, w, h) {
  ctx.fillStyle = 'rgba(13,43,51,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  const x = (1280 - w) / 2, y = (800 - h) / 2;
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = COLOURS.gold; ctx.lineWidth = 3; ctx.stroke();
  return { x, y };
}
function drawTitle(ctx, game) {
  const { x, y } = overlayPanel(ctx, 860, 560);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.tealDark; ctx.font = '800 52px "Trebuchet MS", sans-serif';
  ctx.fillText('⚓ REEFGUARD TACTICS', 640, y + 78);
  ctx.fillStyle = COLOURS.coralDark; ctx.font = '800 24px "Trebuchet MS", sans-serif';
  ctx.fillText('Hold the Lagoon — a turn-based tactics game', 640, y + 114);
  ctx.fillStyle = '#40565e'; ctx.font = FONT.body;
  wrapTextCentred(ctx, 'Five reefguards. Three maps. Raiders on the bridge, in the mangroves, on the karst. Position beats power: mangrove cover, high ground, a lantern mark for the longbow, a shield wall for the wounded.',
    640, y + 150, 760, 22);
  const classes = ['shield', 'archer', 'tide', 'skirmish', 'lantern'];
  classes.forEach((key, i) => {
    const cls = CLASSES[key];
    const cx = x + 96 + i * 168;
    ctx.fillStyle = cls.colour;
    roundRect(ctx, cx - 76, y + 228, 152, 128, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 16px "Trebuchet MS", sans-serif';
    ctx.fillText(cls.name, cx, y + 256);
    ctx.font = FONT.tiny;
    ctx.fillText(`HP ${cls.hp} · ATK ${cls.atk} · MOVE ${cls.move}`, cx, y + 278);
    ctx.fillText(`RANGE ${cls.range[0]}–${cls.range[1]}`, cx, y + 294);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.fillText(`★ ${cls.ability}`, cx, y + 320);
  });
  ctx.fillStyle = COLOURS.coral;
  roundRect(ctx, 490, y + 392, 300, 58, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 24px "Trebuchet MS", sans-serif';
  ctx.fillText('▶  START — Mission 1', 640, y + 429);
  game.buttons.push({ id: 'start', x: 490, y: y + 392, w: 300, h: 58 });
  ctx.fillStyle = '#40565e'; ctx.font = FONT.small;
  ctx.fillText('Mouse + keyboard · Enter/Space to start · H for help · teal = move, coral = attack range', 640, y + 492);
  ctx.fillText('Every attack previews hit %, damage and counter first. Misses explain themselves.', 640, y + 514);
  ctx.textAlign = 'left';
}
function wrapTextCentred(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, yy); line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
}
function drawHelp(ctx, game) {
  const { x, y } = overlayPanel(ctx, 820, 580);
  ctx.fillStyle = COLOURS.ink; ctx.font = '800 30px "Trebuchet MS", sans-serif';
  ctx.fillText('How to play', x + 40, y + 52);
  ctx.font = FONT.body; ctx.fillStyle = '#33484f';
  const lines = [
    '• Your phase first, then the raiders. Turn order (top strip) is fastest-first.',
    '• Click a reefguard → teal tiles are its move (mangrove/hill cost 2, water blocks,',
    '   the bridge is the chokepoint), coral tiles its attack range from where it stands.',
    '• Click a teal tile to move, then click a raider in range: the damage preview shows',
    '   hit %, damage, modifiers and the counter. Confirm or cancel — no surprises.',
    '• Terrain: mangrove cover −25% to be hit · coral hill +15% hit, +2 damage,',
    '   shrine/village heal +4 when you start a turn standing there.',
    '• Combos: Lantern Keeper marks (+20% hit, +3 dmg) → Longbow cashes it in.',
    '   Shieldbearer Bulwark (−3 dmg to neighbours) → Tidecaller mends behind it.',
    '   Skirmisher attacks, then Dashes 3 tiles away. Piercing Shot ignores cover.',
    '• Win each map by routing every raider. Lose if all five reefguards fall.',
    '• Keys: arrows/WASD cursor · Enter select/confirm · Tab next unit · Q ability ·',
    '   Space wait · E end turn · H help · M mute · R restart · 1–5 pick a reefguard.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 40, y + 96 + i * 27));
  ctx.fillStyle = COLOURS.tealDark;
  roundRect(ctx, 540, y + 500, 200, 46, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 18px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Close (H / Esc)', 640, y + 529);
  ctx.textAlign = 'left';
  game.buttons.push({ id: 'closehelp', x: 540, y: y + 500, w: 200, h: 46 });
}
function drawMissionWin(ctx, game) {
  const { x, y } = overlayPanel(ctx, 700, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e8e4f'; ctx.font = '800 44px "Trebuchet MS", sans-serif';
  ctx.fillText('🏆 MAP CLEARED!', 640, y + 84);
  ctx.fillStyle = '#40565e'; ctx.font = FONT.body;
  ctx.fillText(`${game.mission.name} — raiders routed in ${game.turn} turns.`, 640, y + 126);
  ctx.fillText(`Kills ${game.stats.kills} · damage ${game.stats.damage} · healed ${game.stats.heals} · lost ${game.stats.lost}`, 640, y + 156);
  ctx.fillText(`Score ${game.score()}`, 640, y + 186);
  ctx.fillStyle = COLOURS.coral;
  roundRect(ctx, 470, y + 224, 340, 58, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 23px "Trebuchet MS", sans-serif';
  ctx.fillText(`▶ Next: Mission ${game.missionIndex + 2}`, 640, y + 261);
  game.buttons.push({ id: 'next', x: 470, y: y + 224, w: 340, h: 58 });
  ctx.textAlign = 'left';
}
function drawVictory(ctx, game) {
  const { x, y } = overlayPanel(ctx, 760, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e8e4f'; ctx.font = '800 48px "Trebuchet MS", sans-serif';
  ctx.fillText('🏆 THE LAGOON HOLDS!', 640, y + 88);
  ctx.fillStyle = COLOURS.coralDark; ctx.font = '800 28px "Trebuchet MS", sans-serif';
  ctx.fillText(`Rank ${game.rank()}`, 640, y + 138);
  ctx.fillStyle = '#40565e'; ctx.font = FONT.head;
  const rows = [
    `Final score: ${game.score()}`,
    `Raiders routed: ${game.stats.kills} · damage dealt: ${game.stats.damage}`,
    `Healing: ${game.stats.heals} HP · reefguards lost: ${game.stats.lost} · turns: ${game.stats.turns}`,
    `Survivors: ${game.alive('player').map((u) => u.name).join(', ') || 'none'}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, 640, y + 188 + i * 34));
  ctx.fillStyle = COLOURS.coral;
  roundRect(ctx, 490, y + 344, 300, 56, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 22px "Trebuchet MS", sans-serif';
  ctx.fillText('↻ Play again (R)', 640, y + 380);
  game.buttons.push({ id: 'again', x: 490, y: y + 344, w: 300, h: 56 });
  ctx.textAlign = 'left';
}
function drawDefeat(ctx, game) {
  const { x, y } = overlayPanel(ctx, 700, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.coralDark; ctx.font = '800 44px "Trebuchet MS", sans-serif';
  ctx.fillText('🌊 THE REEF FALLS', 640, y + 88);
  ctx.fillStyle = '#40565e'; ctx.font = FONT.body;
  ctx.fillText('All five reefguards are down. The tide will try again.', 640, y + 132);
  ctx.fillText('Tip: hold the bridge with Bulwark, mark before you shoot,', 640, y + 166);
  ctx.fillText('and never end a turn in the open within crossbow range.', 640, y + 192);
  ctx.fillStyle = COLOURS.coral;
  roundRect(ctx, 490, y + 228, 300, 56, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 22px "Trebuchet MS", sans-serif';
  ctx.fillText('↻ Try again (R)', 640, y + 264);
  game.buttons.push({ id: 'again', x: 490, y: y + 228, w: 300, h: 56 });
  ctx.textAlign = 'left';
}
export { wrapText };
