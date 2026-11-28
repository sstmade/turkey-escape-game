// The run itself: screens, distance, score, lives, stages, the farmer's
// knife throws, hiding, and what a hit costs. The turkey, the farmer and
// the obstacles all live here; this file is the only one that changes
// lives, score or the screen, so a bug in the rules has one place to hide.

import {
  VIEW_W, GROUND_Y, PX_PER_M, ESCAPE_M, BASE_SPEED, STAGE_SPEED_BONUS,
  STAGES, stageAt, DANGER, SCORE, SLIP_TIME, SLIP_FACTOR, INVULN_TIME,
  HIDE_SEARCH_TIME, TURKEY_X,
} from './config.js';
import { mulberry32, range } from './random.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { spawnPattern, updateObstacles } from './obstacles.js';
import { Sfx } from './audio.js';

export const BEST_KEY = 'thanksgiving-breakout-best';

export class World {
  constructor(seed = 7) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.turkey = new Turkey();
    this.farmer = new Farmer(this.rng);
    this.sfx = new Sfx();
    this.obstacles = [];
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.distance = 0;
    this.score = 0;
    this.bonus = 0; // pickups and smashes, added to the distance score
    this.lives = 3;
    this.corn = 0;
    this.time = 0;
    this.stage = 0;
    this.speed = BASE_SPEED;
    this.spawnTimer = 1.4;
    this.hideTimer = 0;
    this.best = this.loadBest();
    this.endReason = '';
    this.shotMode = false;
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // private mode or no storage: the run still counts
    }
  }

  get distanceLeft() {
    return Math.max(0, ESCAPE_M - this.distance);
  }

  get totalScore() {
    return Math.floor(this.distance) * SCORE.perMetre + this.bonus;
  }

  startRun() {
    this.rng = mulberry32(this.seed);
    this.turkey = new Turkey();
    this.farmer = new Farmer(this.rng);
    this.obstacles = [];
    this.state = 'playing';
    this.distance = 0;
    this.score = 0;
    this.bonus = 0;
    this.lives = 3;
    this.corn = 0;
    this.time = 0;
    this.stage = 0;
    this.speed = BASE_SPEED;
    this.spawnTimer = 1.4;
    this.hideTimer = 0;
    this.endReason = '';
  }

  // Staging for a screenshot: jump the run to a distance and let the
  // autopilot take it from there.
  stageRunAt(distanceM) {
    this.startRun();
    this.distance = distanceM;
    this.stage = stageAt(distanceM);
    this.score = Math.floor(distanceM) * SCORE.perMetre;
    this.spawnTimer = 0.6;
  }

  throwKnife() {
    if (this.state !== 'playing' || this.turkey.hidden) return;
    // Always at least 200 px out, so the turkey gets a fair dodge window
    // even when the farmer is right behind.
    const x = Math.min(this.farmer.x + 40, TURKEY_X - 200);
    this.obstacles.push({
      kind: 'knifeThrow',
      x,
      y: GROUND_Y - 40,
    });
    this.sfx.alarm();
  }

  onPickup(sub) {
    if (sub === 'corn') { this.bonus += SCORE.corn; this.corn += 1; }
    if (sub === 'pie') this.bonus += SCORE.pie;
    if (sub === 'feather') this.bonus += SCORE.feather;
    this.farmer.addDanger(DANGER.onPickup);
    this.sfx.pickup();
  }

  onSmash() {
    this.bonus += SCORE.pumpkinSmash;
    this.farmer.addDanger(DANGER.onDash);
    this.sfx.smash();
  }

  onSlip() {
    this.turkey.slipTime = SLIP_TIME;
    this.farmer.addDanger(DANGER.onSlip);
  }

  startHide() {
    if (this.turkey.hidden) return;
    this.turkey.hidden = true;
    this.hideTimer = HIDE_SEARCH_TIME;
    this.farmer.startSearch();
    this.farmer.addDanger(DANGER.onHide);
    this.sfx.gobble();
  }

  endHide() {
    this.turkey.hidden = false;
    this.turkey.y = GROUND_Y - this.turkey.h;
    this.turkey.vy = 0;
    this.turkey.onGround = true;
  }

  // One mistake: a life, a blink of invulnerability, the farmer pushed
  // back. A second hit in the same step is impossible — the obstacle is
  // already spent and the bird is blinking.
  onHit(kind) {
    if (this.turkey.invuln > 0 || this.turkey.hidden || this.state !== 'playing') return;
    this.lives -= 1;
    this.turkey.invuln = INVULN_TIME;
    this.farmer.addDanger(DANGER.onHit);
    this.sfx.hurt();
    // Clear the road right around the turkey so the same wreck cannot
    // bite twice while the bird gets back on its feet.
    this.obstacles = this.obstacles.filter((o) => o.x < TURKEY_X - 60 || o.x > TURKEY_X + 340);
    if (this.lives <= 0) this.gameOver('caught');
  }

  gameOver(reason) {
    this.state = reason === 'escaped' ? 'escaped' : 'caught';
    this.endReason = reason;
    this.score = this.totalScore;
    if (this.state === 'escaped') {
      this.score += this.lives * SCORE.lifeBonus;
      this.sfx.fanfare();
    }
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
  }

  update(dt, input) {
    if (this.state === 'title') {
      if (input.jumpPressed() || input.anyPressed()) {
        this.sfx.ensure();
        this.sfx.click();
        this.startRun();
      }
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (input.restartPressed() || input.jumpPressed()) {
        this.sfx.click();
        this.startRun();
      }
      return;
    }
    if (this.state === 'paused') {
      if (input.pausePressed() || input.jumpPressed()) this.state = 'playing';
      return;
    }

    // --- playing ---
    if (input.pausePressed()) { this.state = 'paused'; return; }
    if (input.mutePressed()) {
      this.sfx.muted = !this.sfx.muted;
      if (!this.sfx.muted) this.sfx.ensure();
    }

    this.time += dt;

    if (this.turkey.hidden) {
      this.hideTimer -= dt;
      this.farmer.update(dt, this.stage, this);
      if (this.hideTimer <= 0) this.endHide();
      input.endFrame();
      return;
    }

    const stageSpeed = BASE_SPEED + STAGE_SPEED_BONUS * this.stage;
    let speed = stageSpeed;
    if (this.turkey.isDashing()) speed = 640;
    if (this.turkey.slipTime > 0) speed *= SLIP_FACTOR;
    this.speed = speed;

    this.turkey.update(dt, input, this.sfx);
    this.farmer.update(dt, this.stage, this);

    this.distance += (speed * dt) / PX_PER_M;
    this.stage = stageAt(this.distance);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      spawnPattern(this);
      const gap = STAGES[this.stage].spawnGap;
      this.spawnTimer = range(this.rng, gap[0], gap[1]);
    }

    updateObstacles(this, dt);

    if (this.farmer.danger >= DANGER.catchAt) {
      this.farmer.danger = 35;
      this.onHit('farmer');
    }
    if (this.distance >= ESCAPE_M) {
      this.distance = ESCAPE_M;
      this.gameOver('escaped');
    }
    this.score = this.totalScore;
    input.endFrame();
  }
}
