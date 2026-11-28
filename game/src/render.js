// Every pixel the game shows, drawn on one canvas with plain paths: the
// stage scenery, the turkey, the farmer, the hazards, the food, the HUD
// and the title/pause/end screens. No images, no fonts fetched, nothing
// but the canvas — so the game renders the same offline anywhere.

import {
  VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, ESCAPE_M, PX_PER_M, STAGES,
} from './config.js';
import { flameUp } from './obstacles.js';

function ell(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function circ(ctx, x, y, r, fill) {
  ell(ctx, x, y, r, r, fill);
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(ctx, s, x, y, size, fill, align = 'left', bold = true) {
  ctx.font = `${bold ? 'bold' : ''} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Deterministic scenery: everything is a pure function of distance, so a
// staged screenshot is the same on every run.
function drawScenery(ctx, world) {
  const stage = STAGES[world.stage];
  const d = world.distance * PX_PER_M; // scrolled pixels

  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  rect(ctx, 0, 0, VIEW_W, GROUND_Y, sky);

  // Sun and clouds drift slowly with the run.
  circ(ctx, 820 - (d * 0.02) % 120, 74, 34, '#fff3b0');
  circ(ctx, 820 - (d * 0.02) % 120, 74, 26, '#ffdf6b');
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 317 - d * 0.12) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
    const cy = 56 + (i % 3) * 34;
    ell(ctx, cx, cy, 44, 16, 'rgba(255,255,255,0.85)');
    ell(ctx, cx + 26, cy + 5, 30, 12, 'rgba(255,255,255,0.85)');
  }

  // Far hills.
  ctx.fillStyle = stage.far;
  for (let i = 0; i < 5; i++) {
    const hx = ((i * 260 - d * 0.3) % (VIEW_W + 300) + VIEW_W + 300) % (VIEW_W + 300) - 150;
    ctx.beginPath();
    ctx.arc(hx, GROUND_Y, 150, Math.PI, 0);
    ctx.fill();
  }

  if (world.stage === 0) {
    // Barn on the horizon.
    const bx = ((900 - d * 0.45) % (VIEW_W + 400) + VIEW_W + 400) % (VIEW_W + 400) - 200;
    rect(ctx, bx, GROUND_Y - 92, 130, 92, '#a33b2e');
    ctx.beginPath();
    ctx.moveTo(bx - 10, GROUND_Y - 92);
    ctx.lineTo(bx + 65, GROUND_Y - 138);
    ctx.lineTo(bx + 140, GROUND_Y - 92);
    ctx.closePath();
    ctx.fillStyle = '#7e2a20';
    ctx.fill();
    rect(ctx, bx + 48, GROUND_Y - 52, 34, 52, '#e8dcc8');
  } else if (world.stage === 1) {
    // Kitchen wall: tiles and a hanging pot.
    rect(ctx, 0, GROUND_Y - 150, VIEW_W, 150, 'rgba(255,255,255,0.16)');
    ctx.strokeStyle = 'rgba(120,70,40,0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < VIEW_W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 150); ctx.lineTo(x, GROUND_Y); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y - 75); ctx.lineTo(VIEW_W, GROUND_Y - 75); ctx.stroke();
  } else {
    // Forest: pine silhouettes.
    for (let i = 0; i < 7; i++) {
      const tx = ((i * 173 - d * 0.55) % (VIEW_W + 200) + VIEW_W + 200) % (VIEW_W + 200) - 100;
      ctx.fillStyle = '#2f6b2f';
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y - 150);
      ctx.lineTo(tx - 34, GROUND_Y - 60);
      ctx.lineTo(tx + 34, GROUND_Y - 60);
      ctx.closePath();
      ctx.fill();
      rect(ctx, tx - 6, GROUND_Y - 62, 12, 24, '#5a3a22');
    }
  }

  // Ground: dirt with a grass lip and scrolling tufts.
  rect(ctx, 0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y, stage.ground);
  rect(ctx, 0, GROUND_Y, VIEW_W, 10, stage.grass);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 97 - d) % (VIEW_W + 120) + VIEW_W + 120) % (VIEW_W + 120) - 60;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 26 + (i % 3) * 12);
    ctx.lineTo(gx + 12, GROUND_Y + 22 + (i % 3) * 12);
    ctx.stroke();
  }
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  if (t.hidden) {
    // Tucked in a haystack: only a tail feather pokes out.
    ell(ctx, t.x + 27, GROUND_Y - 66, 26, 30, '#e8c33c');
    ctx.strokeStyle = '#8a6d1f';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(t.x + 27, GROUND_Y - 60);
      ctx.lineTo(t.x + 27 + i * 16, GROUND_Y - 78);
      ctx.stroke();
    }
    ell(ctx, t.x + 27, GROUND_Y - 84, 7, 12, '#8a5a2b');
    return;
  }
  if (t.invuln > 0 && Math.floor(t.invuln * 12) % 2 === 0) return; // blink

  const squash = t.ducking ? 0.62 : 1;
  const lean = t.isDashing() ? 0.22 : 0;
  const cx = t.x + 27;
  const feet = GROUND_Y;
  const bodyY = feet - 24 * squash;

  ctx.save();
  ctx.translate(cx, bodyY);
  ctx.rotate(lean);
  ctx.scale(1, squash);

  // Tail feathers.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-30, -22 - Math.abs(i) * -6 + i * i * 4);
    ctx.stroke();
  }
  // Body, wing, head.
  ell(ctx, 0, 0, 26, 20, '#a4713a');
  ell(ctx, -4, 2, 15, 10, '#8a5a2b');
  circ(ctx, 20, -20, 13, '#a4713a');
  // Beak, wattle, eye.
  ctx.beginPath();
  ctx.moveTo(30, -22);
  ctx.lineTo(42, -18);
  ctx.lineTo(30, -14);
  ctx.closePath();
  ctx.fillStyle = '#f08c1e';
  ctx.fill();
  ell(ctx, 27, -10, 4, 7, '#d9382b');
  circ(ctx, 24, -24, 2.5, '#1c1c1c');
  ctx.restore();

  // Legs, animated while running.
  if (t.onGround && !t.ducking) {
    const s = Math.sin(t.runPhase) * 7;
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 6, feet - 4); ctx.lineTo(cx - 6 + s, feet); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 8, feet - 4); ctx.lineTo(cx + 8 - s, feet); ctx.stroke();
  }
  // Dash streaks.
  if (t.isDashing()) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(t.x - 10 - i * 18, bodyY - 14 + i * 12);
      ctx.lineTo(t.x - 34 - i * 18, bodyY - 14 + i * 12);
      ctx.stroke();
    }
  }
}

function drawFarmer(ctx, world) {
  const f = world.farmer;
  if (f.state === 'search') {
    // Bent over the haystack, hunting.
    const x = TURKEY_X - 60;
    ell(ctx, x, GROUND_Y - 34, 20, 26, '#3a5a8c');
    circ(ctx, x + 16, GROUND_Y - 62, 12, '#f2c79b');
    ell(ctx, x + 16, GROUND_Y - 72, 20, 6, '#d9b23c');
    return;
  }
  const x = f.x;
  const y = GROUND_Y;
  // Legs mid-stride, overalls, shirt, head, straw hat.
  const s = Math.sin(f.walkPhase) * 6;
  ctx.strokeStyle = '#2c2c34';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x - 8 + s, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, y - 34); ctx.lineTo(x + 18 - s, y); ctx.stroke();
  rr(ctx, x - 12, y - 66, 34, 36, 6, '#3a5a8c');
  rect(ctx, x - 12, y - 66, 34, 10, '#3a5a8c');
  ell(ctx, x + 5, y - 76, 13, 13, '#f2c79b');
  ell(ctx, x + 5, y - 86, 22, 6, '#d9b23c');
  rect(ctx, x - 8, y - 92, 26, 8, '#d9b23c');
  // Pointing arm, and redder when raging.
  ctx.strokeStyle = f.raging ? '#c22e2e' : '#f2c79b';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 12, y - 58); ctx.lineTo(x + 34, y - 66); ctx.stroke();
  if (f.raging) text(ctx, '!', x + 40, y - 84, 26, '#c22e2e', 'center');
}

function drawObstacle(ctx, o) {
  switch (o.kind) {
    case 'fence': {
      rect(ctx, o.x, GROUND_Y - o.h, 5, o.h, '#7a4a22');
      rect(ctx, o.x + o.w - 5, GROUND_Y - o.h, 5, o.h, '#7a4a22');
      rect(ctx, o.x - 2, GROUND_Y - o.h + 10, o.w + 4, 7, '#9c6b35');
      rect(ctx, o.x - 2, GROUND_Y - o.h + 32, o.w + 4, 7, '#9c6b35');
      break;
    }
    case 'pumpkin': {
      const cx = o.x;
      const cy = GROUND_Y - o.r;
      circ(ctx, cx, cy, o.r, '#e8721c');
      ctx.strokeStyle = '#c85a10';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy, o.r * 0.55, o.r * 0.9, 0, 0, Math.PI * 2); ctx.stroke();
      rect(ctx, cx - 3, cy - o.r - 6, 6, 8, '#4e7a2e');
      circ(ctx, cx - 6, cy - 6, 3, '#ffd27a');
      break;
    }
    case 'puddle': {
      ell(ctx, o.x + o.w / 2, GROUND_Y - 4, o.w / 2, 7, '#6b4226');
      ell(ctx, o.x + o.w / 2 - 10, GROUND_Y - 5, 16, 3, 'rgba(255,255,255,0.35)');
      break;
    }
    case 'haystack': {
      ctx.fillStyle = '#e8c33c';
      ctx.beginPath();
      ctx.moveTo(o.x, GROUND_Y);
      ctx.lineTo(o.x + o.w / 2, GROUND_Y - o.h);
      ctx.lineTo(o.x + o.w, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b8931f';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(o.x + 10 + i * 13, GROUND_Y - 12);
        ctx.lineTo(o.x + 14 + i * 13, GROUND_Y - 34 - (i % 2) * 12);
        ctx.stroke();
      }
      break;
    }
    case 'oven': {
      const up = flameUp(o);
      rr(ctx, o.x, GROUND_Y - o.h, o.w, o.h, 6, '#8f9aa3');
      rr(ctx, o.x + 8, GROUND_Y - o.h + 26, o.w - 16, 48, 4, '#5d6b76');
      circ(ctx, o.x + o.w - 14, GROUND_Y - o.h + 12, 5, up ? '#ff5a2a' : '#39424a');
      rect(ctx, o.x, GROUND_Y - 6, o.w, 6, '#39424a');
      if (up) {
        ctx.fillStyle = '#ff7a1e';
        ctx.beginPath();
        ctx.moveTo(o.x + 8, GROUND_Y - o.h);
        ctx.quadraticCurveTo(o.x + o.w / 2, GROUND_Y - o.h - 66, o.x + o.w - 8, GROUND_Y - o.h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.moveTo(o.x + 18, GROUND_Y - o.h);
        ctx.quadraticCurveTo(o.x + o.w / 2, GROUND_Y - o.h - 40, o.x + o.w - 18, GROUND_Y - o.h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'knifeFall': {
      if (o.state === 'warn') {
        ell(ctx, o.x, GROUND_Y - 3, 16, 4, 'rgba(0,0,0,0.35)');
        text(ctx, '!', o.x, GROUND_Y - 44, 24, '#c22e2e', 'center');
        break;
      }
      ctx.save();
      ctx.translate(o.x, o.y + 20);
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath();
      ctx.moveTo(-4, -20); ctx.lineTo(4, -20); ctx.lineTo(2, 8); ctx.lineTo(-2, 8);
      ctx.closePath(); ctx.fill();
      rect(ctx, -4, 8, 8, 12, '#5a3a22');
      ctx.restore();
      break;
    }
    case 'knifeThrow': {
      ctx.save();
      ctx.translate(o.x + 17, o.y + 4);
      ctx.rotate(-0.15);
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath();
      ctx.moveTo(-17, -3); ctx.lineTo(8, -3); ctx.lineTo(17, 0); ctx.lineTo(8, 3); ctx.lineTo(-17, 3);
      ctx.closePath(); ctx.fill();
      rect(ctx, -17, -3, 10, 6, '#5a3a22');
      ctx.restore();
      break;
    }
    case 'pickup': {
      const bobY = o.y + Math.sin((o.bob * 1.3 + o.x * 0.02)) * 3;
      if (o.sub === 'corn') {
        ell(ctx, o.x, bobY, 9, 14, '#ffd23e');
        ctx.strokeStyle = '#c89b1e';
        ctx.lineWidth = 1.5;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(o.x + i * 5, bobY - 12); ctx.lineTo(o.x + i * 5, bobY + 12); ctx.stroke();
        }
        ell(ctx, o.x, bobY + 15, 6, 5, '#7fae4c');
      } else if (o.sub === 'pie') {
        circ(ctx, o.x, bobY, 14, '#b06a2e');
        ctx.strokeStyle = '#7a4517';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(o.x - 10, bobY - 8); ctx.lineTo(o.x + 10, bobY + 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(o.x + 10, bobY - 8); ctx.lineTo(o.x - 10, bobY + 8); ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(o.x, bobY);
        ctx.rotate(0.5);
        ell(ctx, 0, 0, 6, 16, '#ffd700');
        ctx.strokeStyle = '#b8931f';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();
        ctx.restore();
      }
      break;
    }
    default:
      break;
  }
}

function drawGate(ctx, world) {
  const left = world.distanceLeft;
  if (left > 220) return;
  const x = TURKEY_X + left * PX_PER_M + 60;
  if (x > VIEW_W + 40) return;
  rect(ctx, x, GROUND_Y - 150, 12, 150, '#6b4a2a');
  rect(ctx, x + 120, GROUND_Y - 150, 12, 150, '#6b4a2a');
  rect(ctx, x, GROUND_Y - 150, 132, 12, '#6b4a2a');
  text(ctx, 'FREEDOM', x + 66, GROUND_Y - 162, 20, '#2f6b2f', 'center');
  ctx.strokeStyle = '#2f6b2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 6, GROUND_Y - 138);
  ctx.lineTo(x + 126, GROUND_Y - 138);
  ctx.stroke();
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, 52);
  text(ctx, `SCORE ${world.score}`, 16, 32, 20, '#fff');
  text(ctx, `BEST ${world.best}`, 190, 32, 16, '#ffe9a8');
  // Distance bar with stage ticks.
  const barX = 330, barW = 300;
  rr(ctx, barX, 18, barW, 16, 8, 'rgba(255,255,255,0.25)');
  rr(ctx, barX, 18, barW * Math.min(1, world.distance / ESCAPE_M), 16, 8, '#7fae4c');
  text(ctx, STAGES[world.stage].name, barX + barW / 2, 46, 13, '#fff', 'center', false);
  text(ctx, `${Math.ceil(world.distanceLeft)}m to freedom`, barX + barW + 10, 32, 14, '#fff');
  // Hearts, corn, danger meter. Hearts sit right of the "Xm to freedom"
  // label, which runs to about x=745, so start them at 760.
  let hx = VIEW_W - 200;
  for (let i = 0; i < 3; i++) {
    text(ctx, i < world.lives ? '♥' : '♡', hx + i * 24, 32, 20, i < world.lives ? '#ff5a6e' : 'rgba(255,255,255,0.5)');
  }
  text(ctx, `🌽 ${world.corn}`, hx + 84, 32, 16, '#fff');
  const d = world.farmer.danger;
  rr(ctx, VIEW_W - 150, 40, 134, 8, 4, 'rgba(255,255,255,0.25)');
  rr(ctx, VIEW_W - 150, 40, 134 * (d / 100), 8, 4, d >= 75 ? '#ff3b30' : '#ffb340');
  text(ctx, 'FARMER', VIEW_W - 16, 32, 11, '#fff', 'right', false);
  if (world.sfx.muted) text(ctx, 'MUTED', VIEW_W - 16, 66, 11, '#fff', 'right', false);
}

function dim(ctx) {
  rect(ctx, 0, 0, VIEW_W, VIEW_H, 'rgba(20,14,8,0.55)');
}

function drawTitle(ctx, world) {
  drawScenery(ctx, world);
  // Draw the real turkey object, not a copy: spreading it into a plain
  // object drops its methods (isDashing) and the live loop crashes.
  const t = world.turkey;
  t.hidden = false; t.invuln = 0; t.ducking = false; t.runPhase = 0.4;
  drawTurkey(ctx, world);
  dim(ctx);
  text(ctx, 'THANKSGIVING BREAKOUT', VIEW_W / 2, 150, 44, '#fff', 'center');
  text(ctx, 'The Great Turkey Escape', VIEW_W / 2, 196, 24, '#ffe9a8', 'center', false);
  text(ctx, 'Dinner is at 6. You are the dinner. Run.', VIEW_W / 2, 232, 17, '#fff', 'center', false);
  text(ctx, 'SPACE / ↑ jump (twice for double)      SHIFT dash — smashes pumpkins', VIEW_W / 2, 292, 16, '#fff', 'center', false);
  text(ctx, '↓ duck under knives · hide in haystacks      P pause      M mute', VIEW_W / 2, 320, 16, '#fff', 'center', false);
  text(ctx, 'Reach the forest gate — 2,100 m — before the farmer catches you.', VIEW_W / 2, 348, 16, '#fff', 'center', false);
  if (world.best > 0) text(ctx, `Best score: ${world.best}`, VIEW_W / 2, 388, 16, '#ffe9a8', 'center', false);
  text(ctx, 'Press SPACE or click to start', VIEW_W / 2, 436, 20, '#fff', 'center');
}

function drawEnd(ctx, world) {
  const escaped = world.state === 'escaped';
  dim(ctx);
  text(ctx, escaped ? 'YOU ESCAPED!' : 'DINNER TIME!', VIEW_W / 2, 180, 46, escaped ? '#b8f09a' : '#ffb3a0', 'center');
  text(ctx, escaped
    ? 'The forest gate slams shut behind you. The farmer is still looking in the haystack.'
    : 'The farmer caught up. The table is set — better luck next Thanksgiving.',
  VIEW_W / 2, 226, 17, '#fff', 'center', false);
  text(ctx, `Score: ${world.score}`, VIEW_W / 2, 286, 24, '#fff', 'center');
  text(ctx, `Best: ${world.best}`, VIEW_W / 2, 320, 17, '#ffe9a8', 'center', false);
  if (escaped) text(ctx, `Lives kept bonus included (${world.lives} × 500)`, VIEW_W / 2, 348, 14, '#fff', 'center', false);
  text(ctx, 'Press R or SPACE to run again', VIEW_W / 2, 404, 19, '#fff', 'center');
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (world.state === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawScenery(ctx, world);
  drawGate(ctx, world);
  for (const o of world.obstacles) drawObstacle(ctx, o);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawHud(ctx, world);
  if (world.state === 'paused') {
    dim(ctx);
    text(ctx, 'PAUSED', VIEW_W / 2, 250, 40, '#fff', 'center');
    text(ctx, 'Press P or SPACE to keep running', VIEW_W / 2, 292, 17, '#fff', 'center', false);
  } else if (world.state === 'caught' || world.state === 'escaped') {
    drawEnd(ctx, world);
  }
}
