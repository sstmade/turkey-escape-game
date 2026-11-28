// The farmer: not a sprite that chases, a pressure gauge with a face.
// Danger climbs on its own and jumps on every mistake; the farmer's
// screen position is just the gauge made visible. At 100 he catches the
// turkey. Above 75 he rages: closer, faster throws. When the turkey hides
// in a haystack he stops, walks up and searches it, and the gauge falls.

import { DANGER, TURKEY_X } from './config.js';
import { range } from './random.js';

export class Farmer {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.danger = 30;
    this.state = 'chase'; // chase | search | rage (rage is a chase flag)
    this.searchTime = 0;
    this.throwTimer = range(this.rng, 2.2, 3.4);
    this.walkPhase = 0;
  }

  get raging() {
    return this.danger >= DANGER.rageAt;
  }

  // Screen x of the farmer, from the gauge: calm is far behind, 100 is
  // on top of the turkey.
  get x() {
    return TURKEY_X - 250 + this.danger * 2.1;
  }

  get y() {
    return 470 - 78;
  }

  addDanger(n) {
    this.danger = Math.max(0, Math.min(100, this.danger + n));
  }

  // Called when the turkey ducks into a haystack: the farmer comes over
  // and roots through it while the run holds its breath.
  startSearch() {
    this.state = 'search';
    this.searchTime = 1.6;
  }

  update(dt, stage, world) {
    this.walkPhase += dt * 10;
    if (this.state === 'search') {
      this.searchTime -= dt;
      if (this.searchTime <= 0) {
        this.state = 'chase';
        this.throwTimer = range(this.rng, 2.0, 3.0);
      }
      return;
    }
    this.addDanger(DANGER.drift[stage] * dt);
    this.throwTimer -= dt * (this.raging ? 1.7 : 1);
    if (this.throwTimer <= 0) {
      this.throwTimer = range(this.rng, 2.4, 3.8);
      world.throwKnife();
    }
  }
}
