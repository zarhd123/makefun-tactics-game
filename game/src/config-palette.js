// Reefguard Tactics — canvas layout, palette and tuning constants.
export const VIEW = { width: 1280, height: 800 };
export const BOARD = { x: 24, y: 118, tile: 64, cols: 12, rows: 9 };
export const PANEL = { x: 812, y: 118, width: 444, height: 576 };
export const COLOURS = {
  deepSea: '#0d2b33', ink: '#17323b', parchment: '#fff3dc', panel: '#fdf6e3',
  teal: '#1b9aaa', tealDark: '#11707e', coral: '#ef476f', coralDark: '#c92a4b',
  gold: '#f4b942', sand: '#f2d492', grass: '#8ec97f', grassDark: '#74b368',
  forest: '#2e7d5b', hill: '#d9a05b', water: '#2a9dcc', waterDeep: '#1b7fb8',
  bridge: '#a9744f', shrine: '#e76f51', enemy: '#8e2a3c', enemyDark: '#5e1a28',
  moveTile: 'rgba(27,154,170,0.34)', attackTile: 'rgba(239,71,111,0.30)',
  healTile: 'rgba(80,200,120,0.34)', markTile: 'rgba(244,185,66,0.38)',
};
export const FONT = {
  title: '800 30px "Trebuchet MS", Verdana, sans-serif',
  head: '800 19px "Trebuchet MS", Verdana, sans-serif',
  body: '600 15px "Trebuchet MS", Verdana, sans-serif',
  small: '600 12.5px "Trebuchet MS", Verdana, sans-serif',
  tiny: '700 11px "Trebuchet MS", Verdana, sans-serif',
  big: '800 34px "Trebuchet MS", Verdana, sans-serif',
};
export function tileCentre(col, row) {
  return { x: BOARD.x + (col + 0.5) * BOARD.tile, y: BOARD.y + (row + 0.5) * BOARD.tile };
}
export function tileAtPixel(px, py) {
  const col = Math.floor((px - BOARD.x) / BOARD.tile);
  const row = Math.floor((py - BOARD.y) / BOARD.tile);
  return (col >= 0 && row >= 0 && col < BOARD.cols && row < BOARD.rows) ? { col, row } : null;
}
export function manhattan(a, b) { return Math.abs(a.col - b.col) + Math.abs(a.row - b.row); }
export function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
