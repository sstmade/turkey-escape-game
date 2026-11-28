// Hazards, hiding places and food. Everything the turkey meets on the
// road is a plain object in world.obstacles; this file spawns them in
// time-spaced patterns (never so tight the jump cycle cannot clear them),
// moves them, and resolves what happens when the turkey touches one.

import { VIEW_W, GROUND_Y, STAGES, DANGER, SCORE } from './config.js';
import { range, intRange, pick, chance } from './random.js';

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function ahead(world, dx = 60) {
  return VIEW_W + dx;
}

// One spawn event: a pattern of 1–2 hazards, sometimes with food above
// it as a reward for jumping. Gaps are seconds of running, so the spacing
// scales with speed and always leaves a full jump cycle between patterns.
export function spawnPattern(world) {
  const rng = world.rng;
  const stage = world.stage;
  const x = ahead(world);
  const roll = rng();

  if (stage === 0) {
    if (roll < 0.3) addFence(world, x);
    else if (roll < 0.52) addPumpkin(world, x);
    else if (roll < 0.68) addPuddle(world, x);
    else if (roll < 0.8) { addFence(world, x); addCornArc(world, x + 30); }
    else if (roll < 0.9) { addPumpkin(world, x); addPumpkin(world, x + 120); }
    else addHaystack(world, x);
  } else if (stage === 1) {
    if (roll < 0.28) addOven(world, x);
    else if (roll < 0.48) addFallingKnife(world, x);
    else if (roll < 0.62) addFence(world, x);
    else if (roll < 0.76) { addPumpkin(world, x); addCornArc(world, x + 30); }
    else if (roll < 0.88) addHaystack(world, x);
    else { addOven(world, x); addPie(world, x + 150); }
  } else {
    if (roll < 0.26) { addFence(world, x); addPumpkin(world, x + 130); }
    else if (roll < 0.46) addOven(world, x);
    else if (roll < 0.64) addFallingKnife(world, x);
    else if (roll < 0.78) { addPumpkin(world, x); addPumpkin(world, x + 110); }
    else if (roll < 0.9) addHaystack(world, x);
    else { addFence(world, x); addFeather(world, x + 170); }
  }

  // Food drifts in on its own sometimes, low enough to grab mid-stride.
  if (chance(rng, 0.3)) addCornArc(world, x + range(rng, 260, 420));
  if (stage === 2 && chance(rng, 0.12)) addFeather(world, x + 320);
  if (stage === 1 && chance(rng, 0.14)) addPie(world, x + 300);
}

function addFence(world, x) {
  world.obstacles.push({ kind: 'fence', x, w: 26, h: 64 });
}
function addPumpkin(world, x) {
  world.obstacles.push({ kind: 'pumpkin', x, r: 20 });
}
function addPuddle(world, x) {
  world.obstacles.push({ kind: 'puddle', x, w: 76, h: 12, slipped: false });
}
function addHaystack(world, x) {
  world.obstacles.push({ kind: 'haystack', x, w: 66, h: 72 });
}
function addOven(world, x) {
  world.obstacles.push({ kind: 'oven', x, w: 74, h: 92, flameT: range(world.rng, 0, 2.2) });
}
function addFallingKnife(world, x) {
  // Drops ahead of the turkey, telegraphed by a shadow, then falls.
  world.obstacles.push({
    kind: 'knifeFall', x: x + range(world.rng, 120, 260),
    y: -40, vy: 0, state: 'warn', t: 0.5,
  });
}
function addCornArc(world, x0) {
  const ys = [70, 112, 70];
  ys.forEach((dy, i) => {
    world.obstacles.push({ kind: 'pickup', sub: 'corn', x: x0 + i * 46, y: GROUND_Y - dy, bob: i });
  });
}
function addPie(world, x) {
  world.obstacles.push({ kind: 'pickup', sub: 'pie', x, y: GROUND_Y - 122, bob: 0 });
}
function addFeather(world, x) {
  world.obstacles.push({ kind: 'pickup', sub: 'feather', x, y: GROUND_Y - 152, bob: 0 });
}

function flameUp(oven) {
  return (oven.flameT % 2.2) < 0.9;
}

function obstacleBox(o) {
  switch (o.kind) {
    case 'fence': return { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
    case 'pumpkin': return { x: o.x - o.r, y: GROUND_Y - o.r * 2, w: o.r * 2, h: o.r * 2 };
    case 'puddle': return { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
    case 'haystack': return { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
    case 'oven': {
      const h = o.h + (flameUp(o) ? 64 : 0);
      return { x: o.x, y: GROUND_Y - h, w: o.w, h };
    }
    case 'knifeFall': {
      if (o.state === 'warn') return null;
      const h = o.state === 'stuck' ? 34 : 46;
      return { x: o.x - 3, y: o.y, w: 8, h };
    }
    case 'knifeThrow': return { x: o.x, y: o.y, w: 34, h: 8 };
    case 'pickup': return { x: o.x - 12, y: o.y - 12, w: 24, h: 24 };
    default: return null;
  }
}

// Move everything left at the world's speed, age the timers, and resolve
// touches. Returns nothing; outcomes go through world methods so the
// score, lives and danger stay in one place.
export function updateObstacles(world, dt) {
  const speed = world.speed;
  const tb = world.turkey.bounds();
  const turkey = world.turkey;

  for (const o of world.obstacles) {
    if (o.kind === 'pumpkin') o.x -= (speed + 60) * dt;
    else if (o.kind === 'knifeThrow') {
      // Thrown forward by the farmer, faster than the scroll: it gains on
      // the turkey from behind, at a fixed screen speed so the dodge
      // window is fair whatever the farmer's distance.
      o.x += 420 * dt;
      if (o.x > VIEW_W + 80) o.gone = true;
    }
    else if (o.kind === 'knifeFall') {
      o.x -= speed * dt;
      if (o.state === 'warn') {
        o.t -= dt;
        if (o.t <= 0) { o.state = 'fall'; o.vy = 0; }
      } else if (o.state === 'fall') {
        o.vy += 2600 * dt;
        o.y += o.vy * dt;
        if (o.y >= GROUND_Y - 34) { o.y = GROUND_Y - 34; o.state = 'stuck'; o.t = 1.2; }
      } else {
        o.t -= dt;
        if (o.t <= 0) o.gone = true;
      }
    } else if (o.kind === 'oven') {
      o.x -= speed * dt;
      o.flameT += dt;
    } else {
      o.x -= speed * dt;
    }
    if (o.x < -160) o.gone = true;
  }

  for (const o of world.obstacles) {
    if (o.gone) continue;
    const box = obstacleBox(o);
    if (!box) continue;

    if (o.kind === 'pickup') {
      if (rectsOverlap(tb, box)) {
        o.gone = true;
        world.onPickup(o.sub);
      }
      continue;
    }
    if (o.kind === 'puddle') {
      if (!o.slipped && turkey.onGround && rectsOverlap(tb, box)) {
        o.slipped = true;
        world.onSlip();
      }
      continue;
    }
    if (o.kind === 'haystack') {
      if (turkey.onGround && turkey.ducking && rectsOverlap(tb, box)) {
        o.gone = true;
        world.startHide();
      }
      continue;
    }
    if (o.kind === 'pumpkin' && turkey.isDashing()) {
      if (rectsOverlap(tb, box)) {
        o.gone = true;
        world.onSmash();
        continue;
      }
    }
    if (rectsOverlap(tb, box)) {
      // A hit costs a life (unless blinking from the last one) and the
      // obstacle is spent so one mistake can never cost two lives.
      o.gone = true;
      world.onHit(o.kind);
    }
  }

  world.obstacles = world.obstacles.filter((o) => !o.gone);
}

export { flameUp };
