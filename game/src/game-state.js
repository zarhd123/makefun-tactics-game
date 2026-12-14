// Game state and rules: phases, selection, movement, abilities, combat
// resolution, enemy phase, missions, win/lose. Rendering reads this.
import { MISSIONS, terrainAt, terrainChar } from './grid-map.js';
import { CLASSES, makeUnit, resetUnitIds } from './unit-classes.js';
import { reachableTiles, pathTo, targetsInRange, unitAt } from './pathfinding-range.js';
import { previewAttack, missReason } from './combat-preview.js';
import { planEnemyAction } from './enemy-ai.js';
import { phaseOrder, nextToAct } from './turn-order.js';
import { sfx } from './audio-synth.js';
import { manhattan } from './config-palette.js';

export function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ReefguardGame {
  constructor() {
    this.rng = seededRng(20261214);
    this.screen = 'title'; // title | battle | missionWin | victory | defeat
    this.showHelp = false;
    this.missionIndex = 0;
    this.stats = { turns: 0, kills: 0, damage: 0, lost: 0, heals: 0 };
    this.loadMission(0);
  }
  get mission() { return MISSIONS[this.missionIndex]; }
  loadMission(index) {
    this.missionIndex = index;
    resetUnitIds();
    this.units = [
      ...this.mission.players.map(([k, c, r]) => makeUnit(k, c, r)),
      ...this.mission.enemies.map(([k, c, r]) => makeUnit(k, c, r)),
    ];
    this.turn = 1;
    this.phase = 'player';
    this.selectedId = null;
    this.hover = null;
    this.cursor = { col: 5, row: 6 };
    this.preview = null;       // {attacker, defender, preview, piercing}
    this.abilityArmed = null;  // 'mend' | 'mark' | 'piercing' | 'dash'
    this.dashUnitId = null;
    this.floaters = [];
    this.log = [`${this.mission.name} — ${this.mission.objective}`];
    this.banner = null;
    this.enemyQueue = [];
    this.enemyTimer = 0;
    this.animating = null;     // {unit, path, t}
    this.time = 0;
    this.reinforced = new Set();
  }
  startCampaign() {
    this.stats = { turns: 0, kills: 0, damage: 0, lost: 0, heals: 0 };
    this.rng = seededRng(20261214);
    this.loadMission(0);
    this.screen = 'battle';
    this.showBanner('Mission 1 — Your turn', 'Select a reefguard: teal = move, coral = attack range');
    const first = nextToAct(this.units, 'player');
    if (first) this.selectUnit(first.id);
  }
  showBanner(title, sub) { this.banner = { title, sub, until: this.time + 2.6 }; }
  addLog(text) { this.log.unshift(text); this.log = this.log.slice(0, 6); }
  addFloater(unit, text, colour) {
    this.floaters.push({ col: unit.col, row: unit.row, text, colour, born: this.time });
  }
  get selected() { return this.units.find((u) => u.id === this.selectedId) || null; }
  alive(side) { return this.units.filter((u) => !u.dead && u.side === side); }

  selectUnit(id) {
    const unit = this.units.find((u) => u.id === id);
    if (!unit || unit.dead) return false;
    this.selectedId = id;
    this.preview = null;
    this.abilityArmed = null;
    this.cursor = { col: unit.col, row: unit.row };
    sfx.select();
    return true;
  }
  moveReach(unit) {
    if (!unit || unit.moved || unit.acted) return null;
    return reachableTiles(this.mission, this.units, unit, unit.move);
  }
  attackTargets(unit) {
    if (!unit || unit.acted) return [];
    return targetsInRange(this.units, unit, unit.range, 'enemy');
  }
  abilityTargets(unit) {
    if (!unit || unit.acted) return [];
    if (this.abilityArmed === 'mend')
      return this.units.filter((u) => !u.dead && u.side === 'player' && u.hp < u.maxHp && manhattan(unit, u) <= 3);
    if (this.abilityArmed === 'mark')
      return targetsInRange(this.units, unit, [1, 4], 'enemy');
    if (this.abilityArmed === 'piercing')
      return targetsInRange(this.units, unit, unit.range, 'enemy');
    return [];
  }
  // Returns a short string describing what happened (used by playtests).
  clickTile(col, row) {
    if (this.screen !== 'battle' || this.phase !== 'player' || this.animating) return 'ignored';
    this.cursor = { col, row };
    const clicked = unitAt(this.units, col, row);
    const sel = this.selected;
    if (this.preview) {
      if (clicked && clicked.id === this.preview.defender.id) return this.confirmAttack();
      this.preview = null;
      return 'preview-cancelled';
    }
    if (this.dashUnitId) {
      const dasher = this.units.find((u) => u.id === this.dashUnitId);
      const reach = reachableTiles(this.mission, this.units, dasher, 3);
      const stop = reach.tiles.find((t) => t.col === col && t.row === row && t.stoppable);
      if (stop) { this.animateMove(dasher, pathTo(reach, dasher, col, row)); }
      this.dashUnitId = null;
      this.finishUnit(dasher);
      return 'dashed';
    }
    if (clicked && clicked.side === 'player' && !clicked.acted) {
      if (this.abilityArmed === 'mend' && sel && this.abilityTargets(sel).includes(clicked))
        return this.castMend(sel, clicked);
      this.selectUnit(clicked.id);
      return 'selected';
    }
    if (!sel || sel.acted) return 'no-selection';
    if (clicked && clicked.side === 'enemy') {
      if (this.abilityArmed === 'mark' && this.abilityTargets(sel).includes(clicked))
        return this.castMark(sel, clicked);
      const piercing = this.abilityArmed === 'piercing';
      if (this.attackTargets(sel).includes(clicked) ||
          (piercing && this.abilityTargets(sel).includes(clicked))) {
        this.preview = {
          attacker: sel, defender: clicked, piercing,
          preview: previewAttack(this.mission, sel, clicked, { piercing }),
        };
        sfx.select();
        return 'preview';
      }
      return 'out-of-range';
    }
    const reach = this.moveReach(sel);
    if (reach) {
      const stop = reach.tiles.find((t) => t.col === col && t.row === row && t.stoppable);
      if (stop && !(col === sel.col && row === sel.row)) {
        sel.moved = true;
        this.animateMove(sel, pathTo(reach, sel, col, row));
        sfx.move();
        return 'moved';
      }
    }
    return 'nothing';
  }
  animateMove(unit, path) {
    if (!path || path.length < 2) { unit.px = unit.col; unit.py = unit.row; return; }
    const dest = path[path.length - 1];
    unit.col = dest.col; unit.row = dest.row;
    this.animating = { unit, path, t: 0 };
  }
  confirmAttack() {
    if (!this.preview) return 'no-preview';
    const { attacker, defender, preview, piercing } = this.preview;
    this.preview = null;
    this.abilityArmed = null;
    if (piercing) attacker.cooldown = 2;
    this.resolveAttack(attacker, defender, preview);
    if (this.checkEnd()) return 'attacked-end';
    if (defender.hp > 0 && !defender.dead) {
      const d = manhattan(defender, attacker);
      if (d >= defender.range[0] && d <= defender.range[1] && !attacker.dead) {
        const counterPreview = previewAttack(this.mission, defender, attacker);
        this.resolveAttack(defender, attacker, counterPreview, true);
        if (this.checkEnd()) return 'attacked-end';
      }
    }
    if (attacker.classKey === 'skirmish' && !attacker.dead) {
      this.dashUnitId = attacker.id;
      this.addLog('Skirmisher may Dash up to 3 tiles (click a teal tile, or Wait).');
      return 'attacked-dash';
    }
    this.finishUnit(attacker);
    return 'attacked';
  }
  resolveAttack(attacker, defender, preview, isCounter = false) {
    const roll = this.rng() * 100;
    if (roll < preview.hit) {
      defender.hp -= preview.damage;
      defender.flash = 1;
      if (attacker.side === 'player') this.stats.damage += preview.damage;
      this.addFloater(defender, `−${preview.damage}`, '#c92a4b');
      this.addLog(`${attacker.name} hits ${defender.name} for ${preview.damage}${isCounter ? ' (counter)' : ''}.`);
      sfx.hit();
      if (defender.hp <= 0 && !defender.dead) {
        defender.dead = true; defender.hp = 0;
        this.addFloater(defender, 'DOWN', '#5e1a28');
        this.addLog(`${defender.name} is down!`);
        if (defender.side === 'enemy') this.stats.kills++;
        else this.stats.lost++;
      }
    } else {
      this.addFloater(defender, missReason(preview), '#11707e');
      this.addLog(`${attacker.name} misses ${defender.name} — ${missReason(preview).replace('Miss — ', '')}.`);
      sfx.miss();
    }
  }
  castMend(healer, ally) {
    const healed = Math.min(12, ally.maxHp - ally.hp);
    ally.hp += healed;
    this.stats.heals += healed;
    this.addFloater(ally, `+${healed} HP`, '#1e8e4f');
    this.addLog(`Tidecaller mends ${ally.name} for ${healed} HP.`);
    sfx.heal();
    this.abilityArmed = null;
    this.finishUnit(healer);
    return 'mended';
  }
  castMark(keeper, enemy) {
    enemy.marked = true;
    this.addFloater(enemy, 'MARKED +20%/+3', '#b97a04');
    this.addLog(`Lantern Keeper marks ${enemy.name}: +20% hit, +3 damage taken. Longbow, now!`);
    sfx.mark();
    this.abilityArmed = null;
    this.finishUnit(keeper);
    return 'marked';
  }
  useAbility() {
    const sel = this.selected;
    if (!sel || sel.acted || this.phase !== 'player') return 'unavailable';
    if (sel.classKey === 'shield') {
      sel.guarding = 3;
      for (const ally of this.alive('player'))
        if (manhattan(sel, ally) <= 1) ally.guarding = Math.max(ally.guarding, 3);
      this.addFloater(sel, 'BULWARK −3', '#2a7fbf');
      this.addLog('Shieldbearer raises Bulwark: adjacent allies take −3 damage.');
      sfx.mark();
      this.finishUnit(sel);
      return 'bulwark';
    }
    if (sel.classKey === 'tide') { this.abilityArmed = 'mend'; return 'arm-mend'; }
    if (sel.classKey === 'lantern') { this.abilityArmed = 'mark'; return 'arm-mark'; }
    if (sel.classKey === 'archer') {
      if (sel.cooldown > 0) { this.addLog(`Piercing Shot recharging (${sel.cooldown} turns).`); return 'cooldown'; }
      this.abilityArmed = 'piercing'; return 'arm-piercing';
    }
    if (sel.classKey === 'skirmish') {
      this.addLog('Dash triggers after the Skirmisher attacks.');
      return 'dash-passive';
    }
    return 'none';
  }
  waitUnit() {
    const sel = this.selected;
    if (this.dashUnitId) {
      const dasher = this.units.find((u) => u.id === this.dashUnitId);
      this.dashUnitId = null;
      this.finishUnit(dasher);
      return 'waited';
    }
    if (!sel || sel.acted) return 'unavailable';
    this.finishUnit(sel);
    return 'waited';
  }
  finishUnit(unit) {
    unit.acted = true;
    unit.moved = true;
    this.preview = null;
    this.abilityArmed = null;
    if (this.checkEnd()) return;
    const next = nextToAct(this.units, 'player');
    if (next) this.selectUnit(next.id);
    else this.selectedId = null;
  }
  endTurn() {
    if (this.phase !== 'player' || this.screen !== 'battle') return 'ignored';
    this.phase = 'enemy';
    this.preview = null;
    this.abilityArmed = null;
    this.dashUnitId = null;
    for (const u of this.units) if (u.side === 'enemy') { u.acted = false; u.moved = false; }
    this.enemyQueue = phaseOrder(this.units, 'enemy').map((u) => u.id);
    this.enemyTimer = 0.7;
    this.selectedId = null;
    this.showBanner(`Turn ${this.turn} — Raider phase`, 'Watch their targets: cover and Bulwark blunt the blows');
    sfx.turn();
    return 'enemy-phase';
  }
  runEnemyStep() {
    const id = this.enemyQueue.shift();
    if (id === undefined) return this.startPlayerTurn();
    const enemy = this.units.find((u) => u.id === id);
    if (!enemy || enemy.dead) { this.enemyTimer = 0.15; return 'skipped'; }
    this.selectedId = enemy.id;
    const plan = planEnemyAction(this.mission, this.units, enemy);
    if (plan.stop && (plan.stop.col !== enemy.col || plan.stop.row !== enemy.row)) {
      this.animateMove(enemy, pathTo(plan.reach, enemy, plan.stop.col, plan.stop.row));
    }
    enemy.moved = true;
    if (plan.kind === 'attack' && plan.target && !plan.target.dead) {
      const preview = previewAttack(this.mission, enemy, plan.target);
      this.enemyPreview = { attacker: enemy, defender: plan.target, preview };
      this.resolveAttack(enemy, plan.target, preview);
      if (!plan.target.dead) {
        const d = manhattan(plan.target, enemy);
        if (d >= plan.target.range[0] && d <= plan.target.range[1]) {
          this.resolveAttack(plan.target, enemy, previewAttack(this.mission, plan.target, enemy), true);
        }
      }
    } else {
      this.enemyPreview = null;
      this.addLog(`${enemy.name} advances through the ${terrainAt(this.mission, enemy.col, enemy.row).name.toLowerCase()}.`);
    }
    enemy.acted = true;
    this.enemyTimer = 0.85;
    if (this.checkEnd()) return 'ended';
    return 'enemy-acted';
  }
  startPlayerTurn() {
    this.turn++;
    this.stats.turns++;
    this.phase = 'player';
    this.enemyPreview = null;
    for (const u of this.units) {
      if (u.side === 'player') { u.acted = false; u.moved = false; u.guarding = 0; }
      if (u.cooldown > 0) u.cooldown--;
    }
    // Shrine / village rest: adjacent or standing reefguards recover.
    for (const u of this.alive('player')) {
      const ch = terrainChar(this.mission, u.col, u.row);
      if ((ch === 'S' || ch === 'V') && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + 4);
        this.addFloater(u, '+4 rest', '#1e8e4f');
      }
    }
    for (const wave of this.mission.reinforcements) {
      if (wave.turn === this.turn && !this.reinforced.has(wave.turn)) {
        this.reinforced.add(wave.turn);
        for (const [k, c, r] of wave.units) if (!unitAt(this.units, c, r)) this.units.push(makeUnit(k, c, r));
        this.addLog('Raider reinforcements arrive at the shore!');
        this.showBanner('Reinforcements!', 'New raiders land at the edge of the map');
      }
    }
    this.showBanner(`Turn ${this.turn} — Your turn`, this.mission.objective);
    const first = nextToAct(this.units, 'player');
    if (first) this.selectUnit(first.id);
    sfx.turn();
    return 'player-turn';
  }
  checkEnd() {
    if (this.screen !== 'battle') return true;
    if (this.alive('enemy').length === 0) {
      if (this.missionIndex >= MISSIONS.length - 1) {
        this.screen = 'victory'; sfx.win();
        this.addLog('The lagoon is safe. Reefguard victory!');
      } else {
        this.screen = 'missionWin'; sfx.win();
      }
      return true;
    }
    if (this.alive('player').length === 0) {
      this.screen = 'defeat'; sfx.lose();
      return true;
    }
    return false;
  }
  nextMission() {
    if (this.screen !== 'missionWin') return 'ignored';
    this.loadMission(this.missionIndex + 1);
    this.screen = 'battle';
    this.showBanner(this.mission.name, this.mission.objective);
    const first = nextToAct(this.units, 'player');
    if (first) this.selectUnit(first.id);
    return 'next';
  }
  score() {
    return Math.max(0, this.stats.kills * 100 + this.stats.damage * 2 +
      this.stats.heals * 3 - this.stats.lost * 150 - this.stats.turns * 10 + 500);
  }
  rank() {
    const s = this.score();
    return s >= 2300 ? 'S — Reef Legend' : s >= 1800 ? 'A — Lagoon Guardian' :
      s >= 1300 ? 'B — Steady Reefguard' : 'C — Salted but standing';
  }
  update(dt) {
    this.time += dt;
    this.floaters = this.floaters.filter((f) => this.time - f.born < 1.8);
    for (const u of this.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 2.5);
    if (this.animating) {
      const anim = this.animating;
      anim.t += dt * 5.5;
      const idx = Math.min(anim.path.length - 1, Math.floor(anim.t));
      const frac = Math.min(1, anim.t - idx);
      const a = anim.path[idx], b = anim.path[Math.min(idx + 1, anim.path.length - 1)];
      anim.unit.px = a.col + (b.col - a.col) * frac;
      anim.unit.py = a.row + (b.row - a.row) * frac;
      if (anim.t >= anim.path.length - 1) {
        anim.unit.px = anim.unit.col; anim.unit.py = anim.unit.row;
        this.animating = null;
      }
    } else if (this.screen === 'battle' && this.phase === 'enemy') {
      this.enemyTimer -= dt;
      if (this.enemyTimer <= 0) this.runEnemyStep();
    }
  }
}
export { CLASSES };
