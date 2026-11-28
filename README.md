# turkey-escape-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/sstmade/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sstmade/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving Breakout — The Great Turkey Escape: dinner is at 6, you are the dinner, and the farmer is already lacing his boots. Outrun him across the farmyard, through the kitchen and into the forest, 2,100 metres to the freedom gate.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network: `game/index.html` and its ES modules under `game/src/`, all art drawn on canvas and all sound synthesised live with WebAudio.

## Playing

| Key | What it does |
| --- | --- |
| Space / ↑ / W, or click | Jump — again mid-air for a double jump; hold to rise higher, let go early for a short hop |
| Shift / X | Dash — a burst of speed that smashes rolling pumpkins and pulls away from the farmer |
| ↓ / S | Duck under the farmer's thrown carving knives; duck in a haystack to hide; slam down out of the air |
| P / Esc | Pause |
| M | Mute |
| R | Run again from an end screen |

Three stretches, each meaner than the last: **The Farmyard** (fences, rolling pumpkins, gravy puddles), **The Kitchen** (the oven's flame bursts, knives dropping from above), **Forest Freedom** (the last sprint to the gate). The HUD tracks score, distance left, stage, lives, corn and the farmer-danger meter. Three lives: a hit or a caught-by-the-farmer costs one. Reach 2,100 m and you escape, with a bonus for every life you kept.

## Inside

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files (`index.html`, `src/`).
- `game/src/` — one job per file: `config.js` (tuning and stages), `random.js` (seeded RNG), `audio.js` (synth sound), `input.js` (keyboard and pointer), `turkey.js` (player physics), `farmer.js` (chase AI and danger gauge), `obstacles.js` (hazards, haystacks and food), `world.js` (run state, score, lives), `render.js` (all canvas art, HUD and screens), `shots.js` (deterministic screenshot staging and autopilot), `main.js` (boot and game loop).
- `screenshots/` — four real renders of the game in headless Chromium: title, farmyard run, kitchen run, escaped.
- `shots.json` — the four screenshot scenes (`?shot=start|play|kitchen|escaped&seed=7`).
- `serve.ts` — a tiny static server for local play.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## Screenshots

![Title screen](screenshots/1-start.jpg)
![A run in the farmyard](screenshots/2-play.jpg)
![The kitchen: oven, knives, haystack](screenshots/3-kitchen.jpg)
![Escaped!](screenshots/4-escaped.jpg)

---

<sub>Entered on [make.fun](https://make.fun/?ref=ynms3z5b&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
