// Unit silhouettes: each class reads at a glance when shrunk — big
// shield, tall bow, wave staff, twin blades, lantern pole; raiders in
// dark red with axe, crossbow, hex staff, club and the chief's crest.
import { BOARD } from './config-palette.js';

export function drawUnit(ctx, unit, time) {
  const cx = BOARD.x + (unit.px + 0.5) * BOARD.tile;
  const cy = BOARD.y + (unit.py + 0.5) * BOARD.tile;
  const bob = Math.sin(time * 2.4 + unit.id * 1.7) * 1.6;
  const dim = unit.acted && unit.side === 'player';
  ctx.save();
  ctx.translate(cx, cy + bob);
  if (dim) ctx.globalAlpha = 0.55;
  // Ground shadow + team ring
  ctx.fillStyle = 'rgba(13,43,51,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 24, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#11707e' : '#c92a4b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 23, 20, 7, 0, 0, Math.PI * 2); ctx.stroke();
  const flash = unit.flash > 0;
  const body = flash ? '#ffffff' : unit.colour;
  const accent = unit.accent;
  drawSilhouette(ctx, unit.silhouette, body, accent, time);
  // Head
  ctx.fillStyle = flash ? '#fff' : '#f2c79b';
  ctx.beginPath(); ctx.arc(0, -17, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(23,50,59,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  drawHeadgear(ctx, unit.silhouette, body, accent);
  ctx.restore();
  drawHealthBar(ctx, unit, cx, cy - 34 + bob);
  if (unit.marked) {
    ctx.save();
    ctx.fillStyle = '#b97a04';
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('◎ MARKED', cx, cy - 42 + bob);
    ctx.restore();
  }
  if (unit.guarding > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(42,127,191,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy + bob, 25, Math.PI * 0.15, Math.PI * 0.85, true); ctx.stroke();
    ctx.restore();
  }
}
function drawHealthBar(ctx, unit, cx, y) {
  const w = 42, frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.save();
  ctx.fillStyle = 'rgba(13,43,51,0.75)';
  roundRect(ctx, cx - w / 2 - 1, y - 1, w + 2, 8, 3); ctx.fill();
  ctx.fillStyle = unit.side === 'player' ? '#2ecc71' : '#ef476f';
  if (frac > 0) { roundRect(ctx, cx - w / 2, y, w * frac, 6, 3); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = '800 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}`, cx, y + 5.5);
  ctx.restore();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function cloak(ctx, body, accent, width = 15) {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-width, 23); ctx.quadraticCurveTo(-width - 2, -8, 0, -11);
  ctx.quadraticCurveTo(width + 2, -8, width, 23); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(23,50,59,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(-width + 3, 12, (width - 3) * 2, 4);
}
function drawSilhouette(ctx, kind, body, accent, time) {
  ctx.lineCap = 'round';
  if (kind === 'shield') {
    cloak(ctx, body, accent, 13);
    // Huge tower shield in front
    ctx.fillStyle = '#8a5a2b';
    roundRect(ctx, -17, -12, 30, 38, 7); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(-2, 7, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(15, 22); ctx.lineTo(19, -24); ctx.stroke();
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath(); ctx.moveTo(19, -30); ctx.lineTo(15, -20); ctx.lineTo(23, -20); ctx.closePath(); ctx.fill();
  } else if (kind === 'bow') {
    cloak(ctx, body, accent, 12);
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(13, 0, 24, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
    ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 1.5;
    const top = { x: 13 + 24 * Math.cos(-Math.PI * 0.62), y: 24 * Math.sin(-Math.PI * 0.62) };
    const bot = { x: 13 + 24 * Math.cos(Math.PI * 0.62), y: 24 * Math.sin(Math.PI * 0.62) };
    ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(8, 0); ctx.lineTo(bot.x, bot.y); ctx.stroke();
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(30, 0); ctx.stroke();
  } else if (kind === 'staff' || kind === 'hexstaff') {
    cloak(ctx, body, accent, 14);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(19, -26); ctx.stroke();
    const glow = 0.75 + Math.sin(time * 3.5) * 0.25;
    ctx.fillStyle = accent; ctx.globalAlpha = glow;
    ctx.beginPath(); ctx.arc(19, -31, 8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(19, -31, 12, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'blades') {
    cloak(ctx, body, accent, 11);
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-27, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 6); ctx.lineTo(27, -14); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(12, -8); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  } else if (kind === 'lantern') {
    cloak(ctx, body, accent, 13);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(15, 24); ctx.lineTo(15, -28); ctx.lineTo(27, -28); ctx.stroke();
    const flicker = 0.8 + Math.sin(time * 6) * 0.2;
    ctx.fillStyle = `rgba(255,214,102,${flicker})`;
    roundRect(ctx, 19, -28, 15, 19, 4); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff3dc';
    ctx.beginPath(); ctx.arc(26.5, -18.5, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'axe') {
    cloak(ctx, body, accent, 14);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, 18); ctx.lineTo(22, -18); ctx.stroke();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.moveTo(22, -24); ctx.quadraticCurveTo(36, -16, 30, -2);
    ctx.quadraticCurveTo(24, -8, 20, -10); ctx.closePath(); ctx.fill();
  } else if (kind === 'crossbow') {
    cloak(ctx, body, accent, 13);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(30, 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(30, 2, 15, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(30, -13); ctx.lineTo(30, 17); ctx.stroke();
  } else if (kind === 'club' || kind === 'chief') {
    cloak(ctx, body, accent, kind === 'chief' ? 17 : 18);
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(16, 14); ctx.lineTo(27, -20); ctx.stroke();
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(28, -23, 8, 0, Math.PI * 2); ctx.fill();
    if (kind === 'chief') {
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(13, -8); ctx.lineTo(8, 6); ctx.lineTo(-8, 6); ctx.closePath(); ctx.fill();
    }
  }
}
function drawHeadgear(ctx, kind, body, accent) {
  ctx.fillStyle = body;
  if (kind === 'shield' || kind === 'axe' || kind === 'club' || kind === 'chief') {
    ctx.beginPath(); ctx.arc(0, -19, 9, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent; ctx.fillRect(-9, -20, 18, 3);
    if (kind === 'chief') {
      ctx.fillStyle = accent;
      for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(dx - 3, -26); ctx.lineTo(dx, -36); ctx.lineTo(dx + 3, -26); ctx.closePath(); ctx.fill(); }
    }
  } else if (kind === 'bow' || kind === 'blades' || kind === 'crossbow') {
    ctx.beginPath(); ctx.moveTo(-10, -20); ctx.quadraticCurveTo(0, -34, 12, -22);
    ctx.quadraticCurveTo(0, -25, -10, -20); ctx.closePath(); ctx.fill();
  } else {
    // Wide woven hat for tidecaller / lantern keeper / hexer
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.ellipse(0, -23, 14, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(0, -24, 7, Math.PI, 0); ctx.closePath(); ctx.fill();
  }
}
