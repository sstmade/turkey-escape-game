// The turkey: a fixed screen x, a y that physics owns. Jump is variable
// height (release early to cut the rise), a second press mid-air spends
// the double jump, Shift dashes, holding down ducks — or slams the bird
// out of the sky when airborne, which is the only way to dodge a knife
// thrown at head height after you already jumped.

import {
  GRAVITY, JUMP_VEL, DOUBLE_JUMP_VEL, JUMP_CUT, SLAM_VEL,
  DASH_TIME, DASH_COOLDOWN, TURKEY_X, GROUND_Y,
} from './config.js';

export const TURKEY_W = 54;
export const TURKEY_H = 46;
export const TURKEY_DUCK_H = 30;

export class Turkey {
  constructor() {
    this.x = TURKEY_X;
    this.reset();
  }

  reset() {
    this.y = GROUND_Y - TURKEY_H; // top edge
    this.vy = 0;
    this.onGround = true;
    this.jumps = 0;
    this.ducking = false;
    this.dashTime = 0;
    this.dashCd = 0;
    this.invuln = 0;
    this.hidden = false;
    this.slipTime = 0;
    this.runPhase = 0; // leg animation clock
    this.wasAirborne = false;
  }

  get w() { return TURKEY_W; }
  get h() { return this.ducking ? TURKEY_DUCK_H : TURKEY_H; }

  // Top-left box used for collisions; ducking shortens it from the top.
  bounds() {
    const h = this.h;
    return { x: this.x + 4, y: this.y + (TURKEY_H - h), w: TURKEY_W - 8, h };
  }

  feetY() {
    return this.y + TURKEY_H;
  }

  isDashing() {
    return this.dashTime > 0;
  }

  update(dt, input, sfx) {
    if (this.hidden) return; // tucked in a haystack: the world is paused
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.slipTime > 0) this.slipTime -= dt;

    // Jump: first from the ground, second from the air. A fresh press is
    // the only thing that spends a jump, so holding Space floats instead.
    if (input.jumpPressed()) {
      if (this.onGround) {
        this.vy = JUMP_VEL;
        this.onGround = false;
        this.jumps = 1;
        sfx.jump();
      } else if (this.jumps < 2) {
        this.vy = DOUBLE_JUMP_VEL;
        this.jumps = 2;
        sfx.jump();
      }
    }
    // Letting go early trims the rise: short hop vs full leap.
    if (!input.heldJump() && this.vy < 0 && this.wasAirborne) {
      this.vy *= (1 - (1 - JUMP_CUT) * dt * 8);
    }

    if (input.dashPressed() && this.dashCd <= 0 && !this.ducking) {
      this.dashTime = DASH_TIME;
      this.dashCd = DASH_COOLDOWN;
      sfx.dash();
    }
    if (this.dashTime > 0) this.dashTime -= dt;

    // Duck: on the ground it shrinks the bird under thrown knives; in the
    // air it slams the bird down, which is how you get under a knife fast.
    this.ducking = input.heldDuck() && this.onGround;
    if (input.heldDuck() && !this.onGround && this.vy < SLAM_VEL) {
      this.vy = SLAM_VEL;
    }

    this.vy += GRAVITY * dt;
    if (this.vy > 1400) this.vy = 1400;
    this.y += this.vy * dt;
    this.wasAirborne = !this.onGround;

    if (this.feetY() >= GROUND_Y) {
      this.y = GROUND_Y - TURKEY_H;
      this.vy = 0;
      this.onGround = true;
      this.jumps = 0;
    } else {
      this.onGround = false;
    }
    this.runPhase += dt * (this.onGround ? 14 : 4);
  }
}
