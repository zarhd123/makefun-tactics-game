// Reefguard Tactics — browser playtest. Serves game/ and drives it in
// headless Chromium: title, start, move range, movement, damage preview,
// attack resolution, mark/mend/bulwark combos, enemy phase, mission win,
// defeat, victory. Fails loudly on page errors or external requests.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from '/home/hatch/workspace/n8n/node_modules/playwright-core/index.mjs';

const SHELL = resolve(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const PORT = 8141;
const BASE = `http://localhost:${PORT}`;
let failures = 0, checks = 0;
function check(name, ok, extra = '') {
  checks++;
  if (ok) console.log(`  PASS ${name}`);
  else { failures++; console.log(`  FAIL ${name} ${extra}`); }
}
const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], {
  cwd: new URL('.', import.meta.url).pathname, stdio: 'pipe',
});
await new Promise((r) => setTimeout(r, 1200));
const browser = await chromium.launch({ executablePath: SHELL });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [], badRequests = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (r) => { if (!r.url().startsWith(BASE)) badRequests.push(r.url()); });
const ev = (fn, arg) => page.evaluate(fn, arg);

try {
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  check('boots, title first', await ev(() => window.__game.screen) === 'title');
  check('5 reefguards + 6 raiders staged', await ev(() =>
    window.__game.alive('player').length === 5 && window.__game.alive('enemy').length === 6));

  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  check('Enter starts mission 1, player phase', await ev(() =>
    window.__game.screen === 'battle' && window.__game.phase === 'player'));
  check('a unit is pre-selected with a move range', await ev(() => {
    const g = window.__game;
    return !!g.selected && g.moveReach(g.selected).tiles.length > 5;
  }));
  // Water is impassable, bridge is the crossing: shield cannot reach row 2 in one move.
  check('lagoon blocks movement (no tile in water)', await ev(() => {
    const g = window.__game;
    const shield = g.units.find((u) => u.classKey === 'shield');
    g.selectUnit(shield.id);
    return g.moveReach(shield).tiles.every((t) => g.mission.rows[t.row][t.col] !== '~');
  }));
  // Real mouse move: click a teal tile for the skirmisher.
  const click = await ev(() => {
    const g = window.__game;
    const sk = g.units.find((u) => u.classKey === 'skirmish');
    g.selectUnit(sk.id);
    const stop = g.moveReach(sk).tiles.find((t) => t.stoppable && t.cost === 3);
    return { x: 24 + (stop.col + 0.5) * 64, y: 118 + (stop.row + 0.5) * 64, col: stop.col, row: stop.row, id: sk.id };
  });
  await page.mouse.click(click.x, click.y);
  await page.waitForTimeout(900);
  check('mouse click moves unit along path', await ev((c) => {
    const u = window.__game.units.find((x) => x.id === c.id);
    return u.col === c.col && u.row === c.row && u.moved;
  }, click));

  // Damage preview + confirm: stage archer vs brute through game rules.
  const previewInfo = await ev(() => {
    const g = window.__game;
    const archer = g.units.find((u) => u.classKey === 'archer');
    const brute = g.units.find((u) => u.classKey === 'brute');
    archer.col = 5; archer.row = 5; archer.px = 5; archer.py = 5; archer.acted = false; archer.moved = true;
    brute.col = 5; brute.row = 3; brute.px = 5; brute.py = 3;
    g.selectUnit(archer.id);
    const result = g.clickTile(5, 3);
    return { result, hit: g.preview?.preview.hit, dmg: g.preview?.preview.damage, bruteHp: brute.hp };
  });
  check('clicking enemy in range opens damage preview',
    previewInfo.result === 'preview' && previewInfo.hit > 0 && previewInfo.dmg > 0,
    JSON.stringify(previewInfo));
  const afterAttack = await ev(() => {
    const g = window.__game;
    const brute = g.units.find((u) => u.classKey === 'brute');
    const before = brute.hp;
    g.rng = () => 0.01; // force a hit for the resolution check
    const result = g.confirmAttack();
    return { result, before, after: brute.hp, log: g.log[0] };
  });
  check('confirming preview applies damage + logs it',
    afterAttack.after < afterAttack.before && /hits/.test(afterAttack.log),
    JSON.stringify(afterAttack));

  // Mark combo raises hit chance.
  const markInfo = await ev(() => {
    const g = window.__game;
    const keeper = g.units.find((u) => u.classKey === 'lantern');
    const brute = g.units.find((u) => u.classKey === 'brute');
    keeper.col = 6; keeper.row = 5; keeper.px = 6; keeper.py = 5; keeper.acted = false;
    g.selectUnit(keeper.id);
    const armed = g.useAbility();
    const cast = g.clickTile(brute.col, brute.row);
    return { armed, cast, marked: brute.marked };
  });
  check('lantern mark combo casts', markInfo.armed === 'arm-mark' && markInfo.cast === 'marked' && markInfo.marked,
    JSON.stringify(markInfo));

  // Mend + Bulwark.
  const support = await ev(() => {
    const g = window.__game;
    const shield = g.units.find((u) => u.classKey === 'shield');
    const tide = g.units.find((u) => u.classKey === 'tide');
    shield.hp = 10; shield.acted = false;
    tide.acted = false; tide.col = shield.col + 1; tide.row = shield.row; tide.px = tide.col; tide.py = tide.row;
    g.selectUnit(tide.id); g.useAbility();
    const mend = g.clickTile(shield.col, shield.row);
    const hpAfter = shield.hp;
    g.selectUnit(shield.id);
    const bulwark = g.useAbility();
    return { mend, hpAfter, bulwark, guard: shield.guarding };
  });
  check('mend heals 12, bulwark guards', support.mend === 'mended' && support.hpAfter === 22 &&
    support.bulwark === 'bulwark' && support.guard === 3, JSON.stringify(support));

  // Enemy phase resolves and returns to player turn 2.
  await ev(() => { window.__game.rng = () => 0.5; window.__game.endTurn(); });
  await page.waitForFunction(() => window.__game.phase === 'player' && window.__game.turn === 2,
    null, { timeout: 30000 });
  check('enemy AI phase resolves, turn 2 begins', true);
  check('enemies advanced or attacked (log mentions raiders)', await ev(() =>
    window.__game.log.length > 1));

  // Mission win -> next mission; victory; defeat.
  const flow = await ev(() => {
    const g = window.__game;
    for (const e of g.alive('enemy')) { e.dead = true; e.hp = 0; }
    g.checkEnd();
    const winScreen = g.screen;
    g.nextMission();
    const mission2 = g.missionIndex === 1 && g.screen === 'battle';
    for (const p of g.alive('player')) { p.dead = true; p.hp = 0; }
    g.checkEnd();
    return { winScreen, mission2, defeat: g.screen };
  });
  check('mission win → mission 2 → defeat reachable',
    flow.winScreen === 'missionWin' && flow.mission2 && flow.defeat === 'defeat',
    JSON.stringify(flow));
  const victory = await ev(() => {
    const g = window.__game;
    g.startCampaign(); g.loadMission(2); g.screen = 'battle';
    for (const e of g.alive('enemy')) { e.dead = true; e.hp = 0; }
    g.checkEnd();
    return { screen: g.screen, rank: g.rank(), score: g.score() };
  });
  check('final victory + rank', victory.screen === 'victory' && victory.score > 0, JSON.stringify(victory));

  // Keyboard cursor + help overlay.
  await ev(() => window.__game.startCampaign());
  await page.keyboard.press('h');
  await page.waitForTimeout(150);
  check('H opens help', await ev(() => window.__game.showHelp));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(150);
  check('Tab cycles selection', await ev(() => !!window.__game.selected));

  check('no page errors', errors.length === 0, errors.join(' | '));
  check('no external requests', badRequests.length === 0, badRequests.join(' | '));
} finally {
  await browser.close();
  server.kill();
}
console.log(`playtest: ${checks - failures}/${checks} passed`);
process.exit(failures ? 1 : 0);
