// render.js — draws the yard: sky, crane, textured bodies, joints,
// goal pad, dust, explosions and confetti. Materials get grain, rivets,
// tread and shine so weight reads at a glance, even in a thumbnail.

import { boxCorners } from "./bodies.js";
import { GROUND_Y } from "./scenes.js";

// ---------- particles ----------

export function spawnDust(particles, x, y, n, strength) {
  for (let i = 0; i < n; i++) {
    particles.push({
      kind: "dust", x, y,
      vx: (Math.random() - 0.5) * 160 * strength,
      vy: -Math.random() * 120 * strength,
      life: 0.5 + Math.random() * 0.5, age: 0,
      size: 3 + Math.random() * 7 * strength,
    });
  }
}

export function spawnExplosion(particles, x, y) {
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 480;
    particles.push({
      kind: Math.random() < 0.4 ? "spark" : "smoke", x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
      life: 0.4 + Math.random() * 0.7, age: 0,
      size: 4 + Math.random() * 10,
    });
  }
  particles.push({ kind: "ring", x, y, vx: 0, vy: 0, life: 0.35, age: 0, size: 12 });
}

export function spawnConfetti(particles, x, y) {
  const colors = ["#ffd94d", "#ff5d5d", "#57d977", "#4da3ff", "#ff9ff3"];
  for (let i = 0; i < 60; i++) {
    particles.push({
      kind: "confetti", x: x + (Math.random() - 0.5) * 120, y,
      vx: (Math.random() - 0.5) * 220, vy: -120 - Math.random() * 260,
      life: 1.2 + Math.random() * 0.8, age: 0,
      size: 5 + Math.random() * 5, color: colors[i % colors.length],
      spin: Math.random() * 6,
    });
  }
}

export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.age += dt;
    if (p.kind === "dust" || p.kind === "smoke") { p.vy -= 30 * dt; p.vx *= 0.98; }
    if (p.kind === "confetti") { p.vy += 500 * dt; p.vx *= 0.99; p.spin += dt * 9; }
    if (p.kind === "spark") { p.vy += 300 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].age >= particles[i].life) particles.splice(i, 1);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const t = 1 - p.age / p.life;
    if (p.kind === "dust") {
      ctx.fillStyle = `rgba(214, 198, 170, ${0.35 * t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, 7); ctx.fill();
    } else if (p.kind === "smoke") {
      ctx.fillStyle = `rgba(70, 66, 74, ${0.4 * t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (2 - t), 0, 7); ctx.fill();
    } else if (p.kind === "spark") {
      ctx.fillStyle = `rgba(255, ${150 + Math.floor(80 * t)}, 40, ${t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.4 * t + 1, 0, 7); ctx.fill();
    } else if (p.kind === "ring") {
      ctx.strokeStyle = `rgba(255, 190, 80, ${t})`;
      ctx.lineWidth = 5 * t + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size + (1 - t) * 130, 0, 7); ctx.stroke();
    } else if (p.kind === "confetti") {
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.spin);
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.min(1, t * 2);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }
}

// ---------- the world ----------

export function drawWorld(ctx, world, state) {
  drawSky(ctx, state.time);
  drawCrane(ctx);
  if (state.challenge && state.challenge.goal) drawGoalPad(ctx, state.challenge.goal, state.time);
  drawSprings(ctx, world);
  for (const b of world.bodies) drawBody(ctx, b, state.time);
  drawPins(ctx, world);
  drawParticles(ctx, state.particles);
  drawFloaters(ctx, state);
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, "#2b4a73");
  grad.addColorStop(0.55, "#7fb0d9");
  grad.addColorStop(0.78, "#f7c873");
  grad.addColorStop(1, "#f2a65a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Sun and slow clouds.
  ctx.fillStyle = "rgba(255, 236, 170, 0.95)";
  ctx.beginPath(); ctx.arc(1130, 110, 42, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 6 * (i + 1)) % 1500) - 120;
    const cy = 60 + i * 34;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 7); ctx.arc(cx + 26, cy + 4, 17, 0, 7); ctx.arc(cx - 26, cy + 5, 15, 0, 7);
    ctx.fill();
  }
  // Distant yard silhouettes.
  ctx.fillStyle = "rgba(43, 62, 92, 0.35)";
  ctx.fillRect(0, 560, 1280, 90);
  ctx.fillRect(150, 470, 26, 100); ctx.fillRect(163, 470, 130, 12);
  ctx.fillRect(980, 500, 90, 60); ctx.fillRect(1180, 480, 60, 80);
  // Ground: packed dirt with a work grid.
  ctx.fillStyle = "#7a5c38";
  ctx.fillRect(0, GROUND_Y, 1280, 72);
  ctx.fillStyle = "#8a6a42";
  ctx.fillRect(0, GROUND_Y, 1280, 10);
  ctx.strokeStyle = "rgba(0,0,0,0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1280; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 10); ctx.lineTo(x, 720); ctx.stroke();
  }
  for (let y = GROUND_Y + 26; y < 720; y += 18) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }
}

function drawCrane(ctx) {
  ctx.strokeStyle = "#37455e";
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(60, 648); ctx.lineTo(60, 120); ctx.lineTo(700, 120); ctx.stroke();
  ctx.lineWidth = 4;
  for (let x = 90; x < 690; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x + 22, 100); ctx.stroke();
  }
  ctx.fillStyle = "#f2a65a";
  ctx.fillRect(44, 96, 34, 26);
  ctx.fillStyle = "#37455e";
  ctx.fillRect(52, 102, 18, 12);
}

function drawGoalPad(ctx, goal, time) {
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(46, 204, 113, ${0.35 + 0.2 * pulse})`;
  ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
  ctx.strokeStyle = "#2ecc71";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
  ctx.setLineDash([]);
  ctx.fillStyle = "#14532d";
  ctx.font = "bold 17px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("★ GOAL ★", goal.x + goal.w / 2, goal.y - 10);
  // Little chequered flag.
  const fx = goal.x + goal.w - 14;
  ctx.strokeStyle = "#37455e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(fx, goal.y); ctx.lineTo(fx, goal.y - 40); ctx.stroke();
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#111" : "#fff";
    ctx.fillRect(fx + 2 + c * 7, goal.y - 40 + r * 7, 7, 7);
  }
}

function drawSprings(ctx, world) {
  for (const s of world.springs) {
    const a = s.a, b = s.b;
    const ca = Math.cos(a.angle), sa = Math.sin(a.angle);
    const pa = { x: a.x + s.ax * ca - s.ay * sa, y: a.y + s.ax * sa + s.ay * ca };
    const cb = Math.cos(b.angle), sb = Math.sin(b.angle);
    const pb = { x: b.x + s.bx * cb - s.by * sb, y: b.y + s.bx * sb + s.by * cb };
    const dx = pb.x - pa.x, dy = pb.y - pa.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist, ny = dy / dist;
    const coils = 9;
    ctx.strokeStyle = "#e8eef7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const off = (i % 2 === 0 ? -1 : 1) * 9;
      ctx.lineTo(pa.x + dx * t - ny * off, pa.y + dy * t + nx * off);
    }
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
    ctx.fillStyle = "#37455e";
    ctx.beginPath(); ctx.arc(pa.x, pa.y, 5, 0, 7); ctx.arc(pb.x, pb.y, 5, 0, 7); ctx.fill();
  }
}

function drawPins(ctx, world) {
  ctx.fillStyle = "#ffd94d";
  ctx.strokeStyle = "#8a6d1a";
  ctx.lineWidth = 2;
  for (const p of world.pins) {
    const a = p.a;
    const c = Math.cos(a.angle), s = Math.sin(a.angle);
    const wx = a.x + p.ax * c - p.ay * s;
    const wy = a.y + p.ax * s + p.ay * c;
    ctx.beginPath(); ctx.arc(wx, wy, 6, 0, 7); ctx.fill(); ctx.stroke();
  }
}

export function drawBody(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const m = b.material;
  if (b.shape === "circle") drawCircleBody(ctx, b, m);
  else drawBoxBody(ctx, b, m);
  if (b.hitFlash > 0.3 && !b.isStatic) {
    ctx.globalAlpha = (b.hitFlash - 0.3) * 0.5;
    ctx.fillStyle = "#ffffff";
    if (b.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill(); }
    else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (b.isStar) drawStarGlow(ctx, b, time);
}

function drawBoxBody(ctx, b, m) {
  const hw = b.w / 2, hh = b.h / 2;
  ctx.fillStyle = m.fill;
  ctx.fillRect(-hw, -hh, b.w, b.h);
  if (m.id === "wood") {
    ctx.strokeStyle = m.dark; ctx.lineWidth = 2;
    const lines = Math.max(1, Math.floor(b.h / 13));
    for (let i = 1; i <= lines; i++) {
      const y = -hh + (b.h * i) / (lines + 1);
      ctx.beginPath(); ctx.moveTo(-hw + 4, y);
      ctx.bezierCurveTo(-hw + b.w * 0.3, y + 2, -hw + b.w * 0.6, y - 2, hw - 4, y);
      ctx.stroke();
    }
    ctx.strokeStyle = m.edge; ctx.lineWidth = 3; ctx.strokeRect(-hw + 1, -hh + 1, b.w - 2, b.h - 2);
  } else if (m.id === "steel") {
    ctx.fillStyle = m.light; ctx.fillRect(-hw, -hh, b.w, 5);
    ctx.fillStyle = m.edge;
    for (const [cx, cy] of [[-hw + 8, -hh + 8], [hw - 8, -hh + 8], [-hw + 8, hh - 8], [hw - 8, hh - 8]]) {
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = m.edge; ctx.lineWidth = 3; ctx.strokeRect(-hw + 1, -hh + 1, b.w - 2, b.h - 2);
  } else if (m.id === "rubber") {
    ctx.strokeStyle = m.light; ctx.lineWidth = 3;
    for (let x = -hw + 8; x < hw; x += 14) {
      ctx.beginPath(); ctx.moveTo(x, hh - 3); ctx.lineTo(x + 6, -hh + 3); ctx.stroke();
    }
    ctx.strokeStyle = m.edge; ctx.lineWidth = 3; ctx.strokeRect(-hw + 1, -hh + 1, b.w - 2, b.h - 2);
  } else if (m.id === "ice") {
    ctx.globalAlpha = 0.88; ctx.fillStyle = m.fill; ctx.fillRect(-hw, -hh, b.w, b.h); ctx.globalAlpha = 1;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-hw + 5, hh - 5); ctx.lineTo(0, -hh + 6); ctx.lineTo(hw - 8, hh - 12); ctx.stroke();
    ctx.strokeStyle = m.edge; ctx.lineWidth = 3; ctx.strokeRect(-hw + 1, -hh + 1, b.w - 2, b.h - 2);
  } else if (m.id === "gold") {
    ctx.strokeStyle = m.edge; ctx.lineWidth = 4; ctx.strokeRect(-hw + 2, -hh + 2, b.w - 4, b.h - 4);
    drawStar(ctx, 0, 0, 15, "#fff3b0", "#c9930a");
  } else {
    ctx.strokeStyle = m.edge; ctx.lineWidth = 3; ctx.strokeRect(-hw + 1, -hh + 1, b.w - 2, b.h - 2);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(-hw, hh - 6, b.w, 6);
  }
  if (b.label === "CAR") {
    ctx.fillStyle = "#ffd94d";
    ctx.fillRect(-hw + 6, -6, 16, 10);
    ctx.fillRect(hw - 22, -6, 16, 10);
  }
}

function drawCircleBody(ctx, b, m) {
  ctx.fillStyle = m.fill;
  ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 7); ctx.fill();
  ctx.strokeStyle = m.edge; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, b.r - 1, 0, 7); ctx.stroke();
  if (b.label === "WHEEL" || m.id === "rubber") {
    // Spokes / tread so rotation reads.
    ctx.strokeStyle = m.light; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (b.r - 3), Math.sin(a) * (b.r - 3)); ctx.stroke();
    }
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
  } else if (m.id === "steel") {
    ctx.fillStyle = m.light;
    ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.3, b.r * 0.28, 0, 7); ctx.fill();
    ctx.fillStyle = m.dark;
    ctx.font = `bold ${Math.floor(b.r * 0.8)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("16t", 0, b.r * 0.42);
  } else if (m.id === "ice") {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-b.r * 0.5, b.r * 0.4); ctx.lineTo(b.r * 0.2, -b.r * 0.5); ctx.stroke();
  }
}

function drawStar(ctx, x, y, r, fill, edge) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
}

function drawStarGlow(ctx, b, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 5);
  ctx.save();
  ctx.globalAlpha = 0.18 + 0.12 * pulse;
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath(); ctx.arc(b.x, b.y, 44 + pulse * 8, 0, 7); ctx.fill();
  ctx.restore();
}

function drawFloaters(ctx, state) {
  ctx.textAlign = "center";
  for (const f of state.floaters) {
    const t = 1 - f.age / f.life;
    ctx.globalAlpha = Math.min(1, t * 2);
    ctx.font = "bold 22px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color || "#ffd94d";
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export { boxCorners };
