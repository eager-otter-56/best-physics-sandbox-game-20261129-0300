// Renderer: draws the whole yard on a 2D canvas — sky, sun and drifting
// clouds, yard silhouettes, dirt ground, crane gantry, goal pad, springs and
// pins, every body with its material texture, then particles and floaters.
import { boxCorners } from './bodies.js';
import { GROUND_Y } from './scenes.js';

const SKY_TOP = '#1b2a52';
const SKY_MID = '#33507e';
const SKY_LOW = '#e8a34c';

export function drawBackground(ctx, time, scene) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(0.55, SKY_MID);
  grad.addColorStop(0.82, SKY_LOW);
  grad.addColorStop(1, '#c97e33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Sun with a warm halo.
  const sunX = 1080, sunY = 110;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
  halo.addColorStop(0, 'rgba(255,214,130,0.9)');
  halo.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#ffdf8e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + time * 12) % 1400) - 60;
    const cy = 60 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Yard silhouettes: far sheds, containers and a crane gantry.
  ctx.fillStyle = '#232c44';
  ctx.fillRect(60, 470, 180, 178);
  ctx.fillRect(90, 430, 120, 40);
  ctx.fillStyle = '#1d2438';
  ctx.fillRect(1000, 500, 220, 148);
  ctx.fillRect(1040, 460, 140, 40);
  // Container stacks.
  ctx.fillStyle = '#2c3a5c';
  ctx.fillRect(760, 560, 150, 88);
  ctx.fillStyle = '#31436b';
  ctx.fillRect(780, 520, 110, 40);
  // Crane gantry legs and beam.
  ctx.strokeStyle = '#20263a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(150, GROUND_Y); ctx.lineTo(150, 150);
  ctx.moveTo(1130, GROUND_Y); ctx.lineTo(1130, 150);
  ctx.moveTo(130, 150); ctx.lineTo(1150, 150);
  ctx.stroke();
  ctx.fillStyle = '#20263a';
  ctx.fillRect(560, 132, 160, 22);
  // Hanging hook block on the gantry.
  ctx.fillStyle = '#3a4560';
  ctx.fillRect(636, 154, 10, 26);
}

export function drawGround(ctx, scene) {
  if (scene.name === 'bridge') {
    // Cliffs and pit floor are stone bodies; draw the dirt between them.
    ctx.fillStyle = '#4a3823';
    ctx.fillRect(0, GROUND_Y, 1280, 72);
    ctx.fillStyle = '#5d4a2e';
    ctx.fillRect(0, GROUND_Y, 1280, 6);
    drawGrid(ctx, 0, GROUND_Y + 10, 1280, 62, 40);
    return;
  }
  ctx.fillStyle = '#4a3823';
  ctx.fillRect(0, GROUND_Y, 1280, 72);
  ctx.fillStyle = '#5d4a2e';
  ctx.fillRect(0, GROUND_Y, 1280, 8);
  drawGrid(ctx, 0, GROUND_Y + 12, 1280, 60, 40);
  // Scattered pebbles.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 24; i++) {
    const px = (i * 173) % 1280 + 20;
    const py = GROUND_Y + 22 + ((i * 47) % 40);
    ctx.beginPath();
    ctx.ellipse(px, py, 5 + (i % 3), 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrid(ctx, x, y, w, h, step) {
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = x; gx <= x + w; gx += step) {
    ctx.moveTo(gx, y); ctx.lineTo(gx, y + h);
  }
  for (let gy = y; gy <= y + h; gy += step) {
    ctx.moveTo(x, gy); ctx.lineTo(x + w, gy);
  }
  ctx.stroke();
}

export function drawGoalPad(ctx, goal, time) {
  const { x, y, w } = goal;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.save();
  // Pad.
  ctx.fillStyle = 'rgba(46,160,67,0.25)';
  ctx.fillRect(x, y - 26, w, 26);
  ctx.strokeStyle = `rgba(120,255,140,${0.55 + 0.45 * pulse})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(x, y - 26, w, 26);
  ctx.setLineDash([]);
  // Chequered flag on a pole.
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w - 8, y - 26); ctx.lineTo(x + w - 8, y - 86);
  ctx.stroke();
  const fy = y - 86, fx = x + w - 8;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(fx + c * 11, fy + r * 11, 11, 11);
    }
  }
  ctx.fillStyle = '#eaffea';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(goal.label, x + w / 2, y - 34);
  ctx.restore();
}

function drawSpringCoil(ctx, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len, ny = dy / len;
  const px = -ny, py = nx;
  const coils = 7;
  ctx.strokeStyle = '#d7dee8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  for (let i = 1; i < coils; i++) {
    const t = i / coils;
    const off = (i % 2 === 0 ? 1 : -1) * 9;
    ctx.lineTo(ax + dx * t + px * off, ay + dy * t + py * off);
  }
  ctx.lineTo(bx, by);
  ctx.stroke();
}

function drawPinDot(ctx, x, y) {
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff7cc';
  ctx.beginPath();
  ctx.arc(x - 2, y - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStar(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const sx = x + Math.cos(ang) * rad;
    const sy = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBody(ctx, body, time) {
  const mat = body.mat;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  if (body.shape === 'circle') {
    ctx.fillStyle = mat.fill;
    ctx.beginPath();
    ctx.arc(0, 0, body.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mat.edge;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Hub + spokes so spin is visible.
    ctx.fillStyle = mat.dark;
    ctx.beginPath();
    ctx.arc(0, 0, body.r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mat.light;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * body.r * 0.85, Math.sin(a) * body.r * 0.85);
      ctx.stroke();
    }
    if (body.material === 'steel') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-body.r * 0.35, -body.r * 0.35, body.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const hw = body.w / 2, hh = body.h / 2;
    ctx.fillStyle = mat.fill;
    ctx.fillRect(-hw, -hh, body.w, body.h);
    ctx.strokeStyle = mat.edge;
    ctx.lineWidth = 3;
    ctx.strokeRect(-hw, -hh, body.w, body.h);
    // Top highlight.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-hw + 2, -hh + 2, body.w - 4, 5);
    if (body.material === 'wood') {
      ctx.strokeStyle = 'rgba(90,55,20,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-hw + 4, 0);
      ctx.bezierCurveTo(-hw / 2, -4, hw / 2, 4, hw - 4, -2);
      ctx.moveTo(-hw + 4, hh * 0.45);
      ctx.bezierCurveTo(0, hh * 0.2, hw / 3, hh * 0.6, hw - 6, hh * 0.35);
      ctx.stroke();
    } else if (body.material === 'steel') {
      ctx.fillStyle = mat.light;
      for (const [rx, ry] of [[-hw + 7, -hh + 7], [hw - 7, -hh + 7], [-hw + 7, hh - 7], [hw - 7, hh - 7]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (body.material === 'rubber') {
      ctx.strokeStyle = mat.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        const lx = (i * body.w) / 6;
        ctx.moveTo(lx - 4, -hh + 5);
        ctx.lineTo(lx + 4, hh - 5);
      }
      ctx.stroke();
    } else if (body.material === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hw + 6, -hh + 8);
      ctx.lineTo(hw - 10, -hh + 4);
      ctx.moveTo(-hw + 6, -hh + 16);
      ctx.lineTo(-hw + 22, -hh + 4);
      ctx.stroke();
    }
    if (body.star) {
      const glow = 0.6 + 0.4 * Math.sin(time * 4);
      ctx.save();
      ctx.shadowColor = '#ffd23e';
      ctx.shadowBlur = 18 * glow;
      drawStar(ctx, 0, 0, Math.min(body.w, body.h) * 0.34, '#fff3b0');
      ctx.restore();
      ctx.strokeStyle = '#a67c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      drawStar(ctx, 0, 0, Math.min(body.w, body.h) * 0.34, 'rgba(0,0,0,0)');
      ctx.stroke();
    }
    if (body.isChassis) {
      // Little cab window.
      ctx.fillStyle = '#9fd8ff';
      ctx.fillRect(-14, -hh + 4, 28, 10);
    }
  }
  // Hit flash: a white veil that fades.
  if (body.flash > 0) {
    ctx.globalAlpha = Math.min(0.7, body.flash);
    ctx.fillStyle = '#fff';
    if (body.shape === 'circle') {
      ctx.beginPath(); ctx.arc(0, 0, body.r, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const t = p.life / p.maxLife;
    if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,190,80,${t})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.color;
    if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    } else if (p.kind === 'smoke') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // dust / spark
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  for (const f of floaters) {
    const t = f.life / f.maxLife;
    ctx.globalAlpha = Math.max(0, Math.min(1, t * 2));
    ctx.font = `bold ${f.size || 26}px sans-serif`;
    ctx.fillStyle = f.color || '#ffd23e';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// Draw the drag ghost: a translucent beam where the player's drag would land.
export function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  const mat = ghost.mat;
  ctx.fillStyle = mat.fill;
  ctx.fillRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
  ctx.strokeStyle = '#fff';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
  ctx.setLineDash([]);
  ctx.restore();
}

export function renderGame(ctx, game) {
  const { scene, world, time } = game;
  drawBackground(ctx, time, scene);
  drawGoalPad(ctx, scene.goal, time);
  drawGround(ctx, scene);
  // Springs first (behind bodies), then pins, then bodies.
  for (const spring of world.springs) {
    const pa = spring.a ? { x: spring.a.x, y: spring.a.y } : { x: spring.ax, y: spring.ay };
    const pb = spring.b ? { x: spring.b.x, y: spring.b.y } : { x: spring.bx, y: spring.by };
    // Anchor points are the body centres here (springs anchor at 0,0 local).
    const aWorld = spring.a ? { x: spring.a.x, y: spring.a.y } : { x: spring.ax, y: spring.ay };
    const bWorld = spring.b ? { x: spring.b.x, y: spring.b.y } : { x: spring.bx, y: spring.by };
    drawSpringCoil(ctx, aWorld.x, aWorld.y, bWorld.x, bWorld.y);
    // Anchor dot at the static end.
    if (!spring.a) drawPinDot(ctx, spring.ax, spring.ay);
    void pa; void pb;
  }
  for (const body of world.bodies) {
    if (body.static && body.material === 'stone') {
      // Stone statics (ground, cliffs, shelf) get a flat shaded look.
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.rotate(body.angle);
      ctx.fillStyle = body.mat.fill;
      ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(-body.w / 2, -body.h / 2, body.w, 6);
      ctx.strokeStyle = body.mat.edge;
      ctx.lineWidth = 2;
      ctx.strokeRect(-body.w / 2, -body.h / 2, body.w, body.h);
      ctx.restore();
      continue;
    }
    drawBody(ctx, body, time);
  }
  for (const pin of world.pins) {
    const pa = pin.a ? { x: pin.a.x, y: pin.a.y } : { x: pin.ax, y: pin.ay };
    const pb = pin.b ? { x: pin.b.x, y: pin.b.y } : { x: pin.bx, y: pin.by };
    drawPinDot(ctx, (pa.x + pb.x) / 2, (pa.y + pb.y) / 2);
  }
  drawGhost(ctx, game.dragGhost);
  drawParticles(ctx, game.particles);
  drawFloaters(ctx, game.floaters);
}
