// Input: mouse clicks (board + buttons), hover cursor, and full
// keyboard play — arrows/WASD cursor, Enter, Tab, Q, Space, E, H, M, R.
import { tileAtPixel, BOARD } from './config-palette.js';
import { toggleMute } from './audio-synth.js';
import { nextToAct } from './turn-order.js';

export function attachInput(canvas, game) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (1280 / rect.width),
      y: (event.clientY - rect.top) * (800 / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGameCoords(event);
    const tile = tileAtPixel(x, y);
    if (tile) { game.hover = tile; game.cursor = tile; }
  });
  canvas.addEventListener('click', (event) => {
    const { x, y } = toGameCoords(event);
    const button = (game.buttons || []).slice().reverse()
      .find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) { pressButton(game, button.id); return; }
    const tile = tileAtPixel(x, y);
    if (tile) game.clickTile(tile.col, tile.row);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'h') { game.showHelp = !game.showHelp; return; }
    if (key === 'm') { game.addLog(toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
    if (key === 'escape') {
      if (game.showHelp) game.showHelp = false;
      else if (game.preview) game.preview = null;
      else game.abilityArmed = null;
      return;
    }
    if (game.screen === 'title') {
      if (key === 'enter' || key === ' ') game.startCampaign();
      return;
    }
    if (game.screen === 'missionWin') {
      if (key === 'enter' || key === ' ') game.nextMission();
      return;
    }
    if (game.screen === 'victory' || game.screen === 'defeat') {
      if (key === 'r' || key === 'enter') game.startCampaign();
      return;
    }
    if (key === 'r') { game.startCampaign(); return; }
    const cursor = game.cursor || { col: 5, row: 6 };
    if (key === 'arrowup' || key === 'w') cursor.row = Math.max(0, cursor.row - 1);
    else if (key === 'arrowdown' || key === 's') cursor.row = Math.min(BOARD.rows - 1, cursor.row + 1);
    else if (key === 'arrowleft' || key === 'a') cursor.col = Math.max(0, cursor.col - 1);
    else if (key === 'arrowright' || key === 'd') cursor.col = Math.min(BOARD.cols - 1, cursor.col + 1);
    else if (key === 'enter') {
      if (game.preview) game.confirmAttack();
      else game.clickTile(cursor.col, cursor.row);
    }
    else if (key === 'tab') {
      event.preventDefault();
      const ready = game.units.filter((u) => !u.dead && u.side === 'player' && !u.acted);
      if (ready.length) {
        const idx = ready.findIndex((u) => u.id === game.selectedId);
        game.selectUnit(ready[(idx + 1) % ready.length].id);
      }
    }
    else if (key === 'q') game.useAbility();
    else if (key === ' ') game.waitUnit();
    else if (key === 'e') game.endTurn();
    else if (['1', '2', '3', '4', '5'].includes(key)) {
      const players = game.units.filter((u) => u.side === 'player');
      const unit = players[Number(key) - 1];
      if (unit && !unit.dead) game.selectUnit(unit.id);
    }
    game.cursor = cursor;
  });
}
export function pressButton(game, id) {
  if (id === 'start' || id === 'again') game.startCampaign();
  else if (id === 'next') game.nextMission();
  else if (id === 'confirm') game.confirmAttack();
  else if (id === 'cancel') game.preview = null;
  else if (id === 'ability') game.useAbility();
  else if (id === 'wait') game.waitUnit();
  else if (id === 'endturn') game.endTurn();
  else if (id === 'help') game.showHelp = true;
  else if (id === 'closehelp') game.showHelp = false;
  else if (id === 'restart') game.startCampaign();
  return id;
}
export { nextToAct };
