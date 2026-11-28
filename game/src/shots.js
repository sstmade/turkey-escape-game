// Deterministic screenshot staging and the scripted autopilot.
// A ?shot= URL plays the game with a fixed 1/60 s step and a seeded RNG,
// so the frame it freezes on is the same on every machine. The autopilot
// is deliberately simple — it reacts only to what is on screen, never
// dashes cleverly and never hides unless the farmer is close — so a
// screenshot it survives is one a human clears easily.

import { TURKEY_X, GROUND_Y } from './config.js';

// The autopilot drives the game through a shim with the same methods the
// real Input class has, so the world never knows it is not a human.
class ShimInput {
  constructor() {
    this.jumpEdge = false;
    this.dashEdge = false;
    this.duckHeld = false;
    this.jumpHeld = false;
  }

  jumpPressed() { const v = this.jumpEdge; this.jumpEdge = false; return v; }
  dashPressed() { const v = this.dashEdge; this.dashEdge = false; return v; }
  heldJump() { return this.jumpHeld; }
  heldDuck() { return this.duckHeld; }
  pausePressed() { return false; }
  mutePressed() { return false; }
  restartPressed() { return false; }
  anyPressed() { return false; }
  endFrame() { this.jumpEdge = false; this.dashEdge = false; }
}

function nearestHazard(world, maxGap) {
  let best = null;
  let bestGap = Infinity;
  for (const o of world.obstacles) {
    if (o.kind === 'pickup' || o.kind === 'knifeThrow') continue;
    const gap = o.x - TURKEY_X;
    if (gap > -40 && gap < maxGap && gap < bestGap) {
      best = o;
      bestGap = gap;
    }
  }
  return best ? { o: best, gap: bestGap } : null;
}

function autopilot(world, shim, step) {
  const t = world.turkey;
  shim.duckHeld = false;
  if (step > (shim.jumpHoldUntil ?? -1)) shim.jumpHeld = false;

  const found = nearestHazard(world, 460);

  const jump = (holdSteps = 18) => {
    if (t.onGround || t.jumps < 2) {
      shim.jumpEdge = true;
      shim.jumpHeld = true;
      shim.jumpHoldUntil = step + holdSteps;
    }
  };

  // Jump gaps are tuned to the 0.63 s jump airtime at 300 px/s: jumping
  // too early lands the turkey on the obstacle it meant to clear. A fence
  // needs the crossing inside the above-64 px window (gap 77..143), a
  // puddle just needs the turkey airborne across its 76 px (gap 50..116).
  // A single jump cannot clear an oven — its 120 px crossing is longer
  // than the above-92 px window — so ovens always get the double jump.
  let jumped = false;
  if (found && !t.hidden) {
    const { o, gap } = found;
    switch (o.kind) {
      case 'fence':
        if (gap < 110) { jump(); jumped = true; }
        break;
      case 'pumpkin':
        if (gap < 260 && t.dashCd <= 0) shim.dashEdge = true;
        else if (gap < 140) { jump(); jumped = true; }
        break;
      case 'puddle':
        if (gap < 90) { jump(); jumped = true; }
        break;
      case 'oven':
        if (gap < 130) { jump(); jumped = true; }
        // Second jump while crossing: the oven is too wide for one leap.
        if (!t.onGround && t.jumps < 2 && gap < 60) jump();
        break;
      case 'knifeFall':
        if (o.state === 'fall' && gap < 240 && t.dashCd <= 0) shim.dashEdge = true;
        else if (gap < 190) { jump(); jumped = true; }
        break;
      case 'haystack':
        // Only hide when the farmer is breathing down the turkey's neck.
        if (world.farmer.danger > 55 && gap < 120) shim.duckHeld = true;
        break;
      default:
        break;
    }
  }

  // A thrown knife comes from behind at head height: duck under it (or
  // slam down from a jump) — unless the turkey just jumped, because a
  // high jump clears the blade too, the knife passing under its feet.
  if (!jumped) {
    for (const o of world.obstacles) {
      if (o.kind === 'knifeThrow' && o.x > TURKEY_X - 320 && o.x < TURKEY_X + 50) {
        shim.duckHeld = true;
        break;
      }
    }
  }
}

function simulate(world, steps, hooks = {}) {
  const shim = new ShimInput();
  const dt = 1 / 60;
  for (let i = 0; i < steps; i++) {
    if (world.state !== 'playing') break;
    if (hooks.at) hooks.at(world, i);
    autopilot(world, shim, i);
    world.update(dt, shim);
    shim.endFrame();
  }
}

// Runs the staging for ?shot=...&seed=... . Returns true when a shot was
// staged (the caller then renders one frame and stops); false for normal
// play, where the game runs live instead.
export function stageShot(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '7');
  world.shotMode = true;
  world.seed = seed;

  if (shot === 'start') {
    return true; // title screen, nothing to play
  }
  if (shot === 'play') {
    world.stageRunAt(0);
    simulate(world, 14 * 60);
    return true;
  }
  if (shot === 'kitchen') {
    world.stageRunAt(720);
    simulate(world, 4.2 * 60, {
      at(w, i) {
        if (i !== 230) return;
        // Oven bursting and a knife mid-fall, right where the frame is.
        w.obstacles.push({ kind: 'oven', x: TURKEY_X + 520, w: 74, h: 92, flameT: 0.15 });
        w.obstacles.push({ kind: 'knifeFall', x: TURKEY_X + 330, y: -160, vy: 200, state: 'fall', t: 0 });
      },
    });
    return true;
  }
  if (shot === 'escaped') {
    world.stageRunAt(2050);
    simulate(world, 10 * 60);
    return true;
  }
  return false;
}
