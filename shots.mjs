// Reefguard Tactics — screenshots. Real renders of the game's own code
// in headless Chromium at 1280x800: cover mid-battle with overlays and
// turn order, damage preview, ability combo on the shrine map, victory.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { statSync } from 'node:fs';
import { chromium } from '/home/hatch/workspace/n8n/node_modules/playwright-core/index.mjs';

const SHELL = resolve(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const PORT = 8157;
const BASE = `http://localhost:${PORT}`;
const HERE = new URL('.', import.meta.url).pathname;
const SHOTS = [
  { scene: 'cover', file: '1-bridge-battle.jpg', wait: 900 },
  { scene: 'preview', file: '2-damage-preview.jpg', wait: 900 },
  { scene: 'combo', file: '3-shrine-combo.jpg', wait: 900 },
  { scene: 'victory', file: '4-lagoon-holds.jpg', wait: 900 },
];
const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], { cwd: HERE, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));
const browser = await chromium.launch({ executablePath: SHELL });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
try {
  for (const shot of SHOTS) {
    await page.goto(`${BASE}/index.html?scene=${shot.scene}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(shot.wait);
    await page.screenshot({ path: `${HERE}screenshots/${shot.file}`, type: 'jpeg', quality: 84 });
    const bytes = statSync(`${HERE}screenshots/${shot.file}`).size;
    console.log(`${shot.file}: ${bytes} bytes ${bytes <= 262144 ? 'OK' : 'OVER 256 KiB!'}`);
  }
} finally {
  await browser.close();
  server.kill();
}
if (errors.length) { console.error('page errors:', errors.join(' | ')); process.exit(1); }
console.log('screenshots done');
