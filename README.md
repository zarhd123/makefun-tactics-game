# Reefguard Tactics — Hold the Lagoon

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zarhd123/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zarhd123/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game for the
[make.fun "Make the best turn-based tactics game" bounty](https://make.fun/competitions/best-turn-based-tactics-game-20261213-1600).

Five reefguards hold an archipelago lagoon against raiders across three
maps — the Lagoon Bridge, the Mangrove Shrine, and the Karst Fort with
its raider chief. Positioning beats power: mangrove cover, coral high
ground, a bridge chokepoint, and abilities that combine.

## The squad (abilities combine)

- **Shieldbearer** — *Bulwark*: neighbours take −3 damage. Holds the bridge.
- **Longbow** (range 2–3) — *Piercing Shot* ignores cover. Loves hills + marks.
- **Tidecaller** — *Mend*: heal an ally in range 3 for 12 HP.
- **Skirmisher** (move 6) — *Dash*: attack, then move 3 more tiles away.
- **Lantern Keeper** — *Mark*: target takes +20% hit, +3 damage. Combo starter.

## How it plays

- 12×9 grid; teal tiles = movement range (terrain costs: mangrove/hill 2,
  water impassable), coral tiles = attack range — overlays never hide the board.
- Turn order strip (fastest first) shows who acts next; HP bars on every unit.
- Every attack first shows a **damage preview**: hit %, damage, each modifier
  named (cover, high ground, mark, guard), and the counterattack. Misses
  explain themselves in the battle log ("Miss — Mangrove cover").
- Enemy AI scores every reachable tile × target: expected damage, kills,
  finishing the wounded, cover, counter risk — then advances or strikes.
- Reinforcements, shrine/village rest healing, mission-to-mission campaign,
  victory rank (S/A/B/C), defeat screen with tips, synthesised sound.

## Controls

Mouse click, or arrows/WASD + Enter. Tab next unit · Q ability · Space wait ·
E end turn · 1–5 pick a reefguard · H help · M mute · R restart · Esc cancel.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page; `game/src/` one job per file:
  `config-palette.js` (layout/palette), `grid-map.js` (terrain + 3 missions),
  `unit-classes.js` (5 reefguards, 5 raider kinds), `pathfinding-range.js`
  (Dijkstra movement/attack ranges), `combat-preview.js` (hit/damage maths,
  named modifiers), `enemy-ai.js` (tile×target scoring), `turn-order.js`,
  `game-state.js` (phases, abilities, resolution), `render-board.js`,
  `render-units.js` (class silhouettes), `hud-panels.js` (turn strip,
  preview panel, log), `input-controls.js`, `audio-synth.js`, `main.js`
- `screenshots/` — 4 real renders of the game's own code
- `play.mjs` — headless-Chromium playtest, `shots.mjs` — screenshot capture
- `main.ts` — the hand-in program, `vendor/makefun-game.ts` — the kit library

Original idea, art, sounds and names. No assets from any commercial game.
