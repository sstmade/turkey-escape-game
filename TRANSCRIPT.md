# TRANSCRIPT — Thanksgiving Breakout (turkey-run-game-01)

## What this is

A fresh rebuild of the make.fun "Make the best turkey escape game" bounty
entry, written in the recorded Muse-app session of 2026-11-28 (side chat
"make.fun 火鸡游戏重做", agent 53bcbc18-ee73-49e9-ac44-87f54db879d3).

The game design follows the earlier prototype built the same morning, but
that prototype was set aside untouched
(`../turkey-escape-game-20261128-prototype/`) and nothing was copied from
it: every line in this repo was typed in this session. `vendor/` holds the
kit's `makefun-game.ts` unchanged (56,282 bytes); it is not counted as
authored code.

## The game

Thanksgiving Breakout — The Great Turkey Escape. A side-scrolling runner
in plain HTML/CSS/JS (no build step, no dependencies):

- 3 stages over 2,100 m: The Farmyard → The Kitchen → Forest Freedom.
- Jump (variable height, double jump), Shift dash (smashes pumpkins), duck
  under thrown knives (or slam down mid-air), hide in haystacks while the
  farmer searches.
- Hazards: fences, rolling pumpkins, gravy puddles, ovens with flame
  bursts, falling knives, thrown knives. Pickups: corn, pie, golden
  feather. A farmer danger meter (catch at 100 costs a life); 3 lives.
- Title / HUD / pause / caught / escaped screens, WebAudio synth sound
  (M mute), best score in localStorage.
- Deterministic screenshot staging: `?shot=start|play|kitchen|escaped`
  with `&seed=N` plays a scripted autopilot at fixed 1/60 s steps.

Run it: `node serve.ts --port 8931` then open
`http://localhost:8931/game/`. Hand it in:
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Files

1,675 lines total: `game/src/` (config, random, audio, input, turkey,
farmer, obstacles, world, render, shots, main), `game/index.html`,
`main.ts`, `serve.ts`, plus `README.md`, `LICENSE` (MIT), `shots.json`,
`TRANSCRIPT.md` (this file). The hand-in game is 12 files, 51,169 bytes.

## Testing (real numbers, 2026-11-28)

Harness `../turkey-retest.mjs` (Playwright, outside the repo): serves the
game, drives it in Chromium, asserts live play, captures the 4 screenshots
from the `?shot=` URLs, then sweeps the autopilot over seeds 1–7.

Final run (after fixes), all green, 0 console/page errors:

- Live play: title → Space starts a run → distance grows → P pauses →
  P resumes → M mutes → blind (no-input) play ends caught at 104.8 m →
  R restarts. All pass.
- Shots: 1-start title (score 0), 2-play mid-run Farmyard (179.7 m,
  score 1,915, 2 lives), 3-kitchen mid-run (783.2 m, score 7,830,
  2 lives), 4-escaped win screen (2,100 m, score 21,000, best 22,000).
  All 1280×720 JPEG, 36–53 KB, under the 256 KB cap.
- Autopilot seed sweep (14 s staging): 7 of 7 seeds still playing
  (179.7–209.7 m; seeds 3 and 5 down to 1 life).

Bugs found by the harness and fixed in this session:

1. Title screen crashed the live loop on frame 1: `drawTitle` spread the
   turkey object into a plain object, dropping its methods (`isDashing`
   is not a function), so Space never started a run. Fixed by drawing
   the real turkey object.
2. Autopilot died on fences: jump gaps were computed against the wrong
   airtime window. Re-derived from the real physics (0.63 s airtime at
   300 px/s): fence 210 → 110, puddle 180 → 90, oven keeps 130 but now
   always double-jumps (a single jump cannot clear its 120 px crossing),
   and a jump now takes priority over ducking a thrown knife (a high
   jump clears the blade too). Seed survival went from 2/7 to 7/7.
3. Favicon 404s in the console: added an empty data-URI icon link.
4. HUD: the "Xm to freedom" label overlapped the hearts; hearts moved
   right 40 px.

Determinism: `main.ts` run twice into two directories
(`/tmp/turkey-dossier-a`, `/tmp/turkey-dossier-b`) — `diff -r` identical,
byte for byte. Dossier: schema `makefun/dossier/v1`, 12 source files
(51,169 bytes), 4 screenshots, `dossier.json` 286,461 bytes.

## First submit (rejected) and the fix

Submitted 2026-11-28 ~12:36 ET, commit 3a3f0c4 (later caf5a41 with
`.makefun/owner.json`): receipt 01a2233a-e92b-7219-932f-06e5d0634eef,
signed by the agent wallet. The intake check passed 14/14 locally
(thinking_reproduces 99.5% authored, 0 copied; 48 usage records priced).
But the grader rejected it: `run_completes` failed, "the program exited
with code 1" running `node /bot/main.ts`.

Cause: `main.ts` emptied the output directory with
`rmSync(out, {recursive: true})`. In the grader `/output` is a Docker
volume mount, and removing a mount point fails — so the run died before
doing anything. The kit starter never removes the output directory.
Fix (commit ccfde4a): create the directory, then remove its *children*
one by one (`readdirSync` + `rmSync` per child) — the stale-file
protection stays, and the directory itself is never removed. Verified:
as uid 65534 with the output directory under a read-only parent, the old
`rmSync(out)` throws and the fixed program exits 0 with the dossier
written; determinism re-verified after the fix.

## Known limits

- The autopilot is deliberately simple; it still loses a life on some
  seeds (seeds 3 and 5 finish the 14 s staging with 1 life). A human
  player, who can time jumps and use haystacks, does better.
- Blind play with no input ends caught at ~105 m, as it should: the
  turkey never jumps.
