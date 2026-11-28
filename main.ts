// Thanksgiving Breakout — the hand-in program for make.fun bounty
// turkey-run-game-01.
//
// Node 22, standard library only. It gathers the game and its screenshots
// from beside this file into the grader's output directory and writes the
// dossier the judge reads, using the vendored make.fun library.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts   # local check; the grader uses /output
//
// The hand-in is byte-for-byte repeatable: files are copied verbatim and
// the dossier carries no timestamps or random values, so running this
// twice into two directories must produce identical trees.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function handIn() {
  // Empty the destination first: a stale file from an earlier run must
  // never ride along into the graded hand-in. Remove the destination's
  // children, not the directory itself: in the grader /output is a mount
  // point, and removing it fails (rmSync on it threw and the run exited 1).
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out)) {
    rmSync(join(out, name), { recursive: true, force: true });
  }

  // The game itself, every static file under game/.
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

  // The screenshots, real renders of the game; the first by name is the cover.
  const shots = join(here, 'screenshots');
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(shots)) cpSync(shots, join(out, 'screenshots'), { recursive: true });

  // The dossier: the judge's summary of the game. The caps are the
  // scorer's own, so this fails here exactly where the scorer would
  // refuse the entry, instead of handing in something invalid.
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
}

handIn();
console.log(`Thanksgiving Breakout handed in to ${out}`);
