// Thanksgiving Breakout — tuning and stage data.
// Every number the game balances on lives here, so a tweak never means
// hunting through the physics, the spawner and the renderer at once.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 470; // top edge of the ground strip
export const TURKEY_X = 180; // the turkey's fixed screen position
export const PX_PER_M = 22; // world pixels per metre of escape
export const ESCAPE_M = 2100; // distance that wins the game

export const GRAVITY = 2500;
export const JUMP_VEL = -820;
export const DOUBLE_JUMP_VEL = -720;
export const JUMP_CUT = 0.45; // releasing jump early trims upward speed
export const SLAM_VEL = 950; // ducking mid-air slams the turkey down

export const BASE_SPEED = 300; // px/s at the start of a run
export const STAGE_SPEED_BONUS = 26; // extra px/s per stage
export const DASH_SPEED = 640;
export const DASH_TIME = 0.35;
export const DASH_COOLDOWN = 1.2;
export const SLIP_TIME = 0.7; // gravy puddle slow-down
export const SLIP_FACTOR = 0.55;
export const INVULN_TIME = 2.0; // blinking after losing a life
export const HIDE_SEARCH_TIME = 1.6; // farmer searching a haystack

// Danger 0..100 is how close the farmer is to catching the turkey.
// It climbs on its own, faster in later stages, jumps on every mistake
// and falls when the turkey dashes, grabs food or hides.
export const DANGER = {
  drift: [2.2, 2.8, 3.4], // per second, by stage
  onHit: 14,
  onSlip: 8,
  onDash: -6,
  onPickup: -3,
  onHide: -30,
  rageAt: 75, // above this the farmer closes in and throws faster
  catchAt: 100,
};

export const SCORE = {
  perMetre: 10,
  corn: 50,
  pie: 150,
  feather: 300,
  pumpkinSmash: 25,
  lifeBonus: 500, // per life kept, added on escape
};

export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 700,
    sky: ['#ffd98e', '#ffeec2'],
    ground: '#8a5a2b',
    grass: '#7fae4c',
    far: '#c98f4e',
    spawnGap: [1.15, 1.9], // seconds of running between patterns
  },
  {
    name: 'The Kitchen',
    from: 700,
    to: 1400,
    sky: ['#f7c9a0', '#fbe3c8'],
    ground: '#9c6b4f',
    grass: '#b98a5e',
    far: '#d8a06a',
    spawnGap: [0.95, 1.6],
  },
  {
    name: 'Forest Freedom',
    from: 1400,
    to: 2100,
    sky: ['#a8d8a0', '#d8f0c8'],
    ground: '#6b4a2a',
    grass: '#4e8a3c',
    far: '#7fb069',
    spawnGap: [0.85, 1.45],
  },
];

export function stageAt(distanceM) {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (distanceM >= STAGES[i].from) return i;
  }
  return 0;
}
