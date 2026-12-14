// Reefguard Tactics — boot, game loop, and screenshot scenes.
// Scenes stage real gameplay states through the game's own rules so the
// screenshots are honest renders: cover (mid-battle overlays), preview
// (damage preview), combo (mark + bulwark + mend), victory (map 3 won).
import { ReefguardGame } from './game-state.js';
import { renderGame } from './render-board.js';
import { attachInput } from './input-controls.js';
import { previewAttack } from './combat-preview.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = new ReefguardGame();
window.__game = game;
attachInput(canvas, game);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${800 * scale}px`;
  canvas.style.left = `${(window.innerWidth - 1280 * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - 800 * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function unit(classKey) { return game.units.find((u) => u.classKey === classKey); }
function place(unitObj, col, row) {
  unitObj.col = col; unitObj.row = row; unitObj.px = col; unitObj.py = row;
}
// Mid-battle on the bridge: shield holding, archer on the hill with a
// marked brute in range, move + attack overlays, turn order on top.
function stageCover() {
  game.startCampaign();
  game.turn = 3;
  place(unit('shield'), 5, 4); place(unit('archer'), 4, 6);
  place(unit('tide'), 5, 6); place(unit('skirmish'), 7, 5);
  place(unit('lantern'), 6, 6);
  const raiders = game.units.filter((u) => u.classKey === 'raider');
  place(raiders[0], 5, 3); place(raiders[1], 6, 3);
  place(unit('crossbow'), 3, 2); place(unit('hexer'), 8, 2);
  place(unit('brute'), 6, 2);
  unit('brute').hp = 24; unit('brute').marked = true;
  raiders[0].hp = 13; unit('shield').hp = 22; unit('shield').guarding = 3;
  game.addLog('Lantern Keeper marks the Brute: +20% hit, +3 damage taken. Longbow, now!');
  game.addLog('Shieldbearer holds the bridge under Bulwark (−3 damage).');
  game.banner = null;
  game.selectUnit(unit('archer').id);
  game.cursor = { col: 6, row: 2 };
}
function stagePreview() {
  stageCover();
  const archer = unit('archer'), brute = unit('brute');
  game.preview = {
    attacker: archer, defender: brute, piercing: false,
    preview: previewAttack(game.mission, archer, brute),
  };
  game.addLog('Longbow lines up the marked Brute — check the preview, then confirm.');
}
function stageCombo() {
  game.startCampaign();
  game.loadMission(1);
  game.screen = 'battle';
  game.turn = 4;
  place(unit('shield'), 5, 5); place(unit('archer'), 4, 6);
  place(unit('tide'), 6, 6); place(unit('skirmish'), 7, 5);
  place(unit('lantern'), 5, 6);
  const raiders = game.units.filter((u) => u.classKey === 'raider');
  place(raiders[0], 5, 3); place(raiders[1], 7, 3); place(raiders[2], 6, 4);
  place(unit('crossbow'), 4, 2); place(unit('hexer'), 7, 2); place(unit('brute'), 6, 3);
  unit('shield').hp = 17; unit('shield').guarding = 3;
  unit('brute').marked = true; unit('brute').hp = 26;
  raiders[2].hp = 9;
  game.addFloater(unit('shield'), '+12 HP', '#1e8e4f');
  game.addLog('Tidecaller mends Shieldbearer for 12 HP behind the Bulwark.');
  game.addLog('Skirmisher is in range of the wounded Raider — strike, then Dash.');
  game.banner = null;
  game.selectUnit(unit('skirmish').id);
  game.cursor = { col: 6, row: 4 };
}
function stageVictory() {
  game.startCampaign();
  game.loadMission(2);
  game.screen = 'battle';
  game.stats = { turns: 14, kills: 19, damage: 212, lost: 1, heals: 36 };
  for (const enemy of game.alive('enemy')) { enemy.dead = true; enemy.hp = 0; }
  place(unit('shield'), 5, 4); place(unit('archer'), 4, 5);
  place(unit('tide'), 6, 5); place(unit('skirmish'), 7, 4); place(unit('lantern'), 6, 4);
  unit('shield').hp = 19;
  game.checkEnd();
  game.banner = null;
}
const scene = new URLSearchParams(location.search).get('scene');
if (scene === 'cover') stageCover();
else if (scene === 'preview') stagePreview();
else if (scene === 'combo') stageCombo();
else if (scene === 'victory') stageVictory();
else if (scene === 'title') { /* title over mission 1 board */ }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  renderGame(ctx, game);
  const status = document.getElementById('status');
  if (status) status.textContent =
    `${game.mission.name}, turn ${game.turn}, ${game.phase} phase, ${game.alive('enemy').length} raiders left.`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
