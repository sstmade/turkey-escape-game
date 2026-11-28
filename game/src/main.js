// Boot and the game loop. Live play runs on a fixed 1/60 s step fed by
// requestAnimationFrame; a ?shot= URL instead stages one deterministic
// frame and stops, for the screenshots.

import { VIEW_W, VIEW_H } from './config.js';
import { World } from './world.js';
import { Input } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');

const world = new World(seed);
const input = new Input(canvas);
input.onFirstGesture = () => world.sfx.ensure();

// A handle for automated play-tests: state, score, lives, distance.
window.__game = world;

function announce() {
  if (!statusLine) return;
  const s = world.state;
  statusLine.textContent =
    s === 'playing'
      ? `Running: stage ${world.stage + 1}, ${Math.ceil(world.distanceLeft)} metres to freedom, score ${world.score}, ${world.lives} lives.`
      : s === 'title'
        ? 'Thanksgiving Breakout. Press Space to start.'
        : s === 'paused'
          ? 'Paused.'
          : s === 'escaped'
            ? `Escaped! Score ${world.score}.`
            : `Caught. Score ${world.score}. Press R to run again.`;
}

if (stageShot(world)) {
  render(ctx, world);
  announce();
} else {
  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    let n = 0;
    while (acc >= STEP && n < 4) {
      world.update(STEP, input);
      acc -= STEP;
      n++;
    }
    render(ctx, world);
    announce();
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
