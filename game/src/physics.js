// physics.js — the Crashworks rigid-body engine, written from scratch.
// Semi-implicit Euler integration with substeps, SAT box collision,
// circle tests, an iterative impulse solver with friction and restitution,
// pin joints, spring links, sleeping bodies and radial blast impulses.
// Stability notes, learned the hard way: penetration is removed inside
// the velocity solve as a Baumgarte bias (a separate positional pass
// walks stacks apart), friction is clamped by the normal impulse the
// contact has accumulated this substep, and a pin moves each body by a
// fraction of the gap vector — never by the gap times the distance.

import { boxCorners, localToWorld } from "./bodies.js";

export const GRAVITY = 1500; // px / s^2

export class PhysicsWorld {
  constructor() {
    this.bodies = [];
    this.pins = [];    // {a, b|null, ax, ay, bx, by, wx, wy} local anchors; b null = world
    this.springs = []; // {a, b, ax, ay, bx, by, rest, stiff}
    this.gravityScale = 1;
    this.time = 0;
    this.h = 1 / 240;
    this.onImpact = null; // (strength, x, y) => void, for sound + dust
    this.motors = [];  // {body, targetVa, torque}
  }

  addBody(body) {
    body.bornAt = this.time;
    this.bodies.push(body);
    return body;
  }

  removeBody(body) {
    this.bodies = this.bodies.filter((b) => b !== body);
    this.pins = this.pins.filter((p) => p.a !== body && p.b !== body);
    this.springs = this.springs.filter((s) => s.a !== body && s.b !== body);
    this.motors = this.motors.filter((m) => m.body !== body);
  }

  clearDynamics() {
    this.bodies = this.bodies.filter((b) => b.isStatic);
    this.pins = [];
    this.springs = [];
    this.motors = [];
  }

  addPin(a, b, worldX, worldY) {
    const la = worldAnchorLocal(a, worldX, worldY);
    const pin = { a, b: b || null, ax: la.x, ay: la.y, bx: 0, by: 0, wx: worldX, wy: worldY };
    if (b) {
      const lb = worldAnchorLocal(b, worldX, worldY);
      pin.bx = lb.x; pin.by = lb.y;
    }
    this.pins.push(pin);
    wake(a); if (b) wake(b);
    return pin;
  }

  addSpring(a, b, rest, stiff) {
    const la = worldAnchorLocal(a, a.x, a.y);
    const lb = worldAnchorLocal(b, b.x, b.y);
    const spring = { a, b, ax: la.x, ay: la.y, bx: lb.x, by: lb.y, rest, stiff };
    this.springs.push(spring);
    wake(a); wake(b);
    return spring;
  }

  blast(x, y, radius, power) {
    for (const b of this.bodies) {
      if (b.isStatic) continue;
      const dx = b.x - x, dy = b.y - y;
      const dist = Math.max(24, Math.hypot(dx, dy));
      if (dist > radius) continue;
      const fall = 1 - dist / radius;
      const imp = power * fall;
      wake(b);
      b.vx += (dx / dist) * imp;
      b.vy += (dy / dist) * imp - imp * 0.35;
      b.va += (Math.random() - 0.5) * 9 * fall;
    }
  }

  step(dt) {
    const sub = 4;
    const h = Math.min(dt, 1 / 30) / sub;
    for (let i = 0; i < sub; i++) this.substep(h);
    this.time += dt;
  }

  substep(h) {
    this.h = h;
    const g = GRAVITY * this.gravityScale;
    // Integrate forces.
    for (const b of this.bodies) {
      if (b.isStatic || b.sleeping) continue;
      b.vy += g * h;
      b.vx *= 0.999; b.vy *= 0.999; b.va *= 0.995;
    }
    // Springs pull as forces on their anchor points.
    for (const s of this.springs) {
      const pa = localToWorld(s.a, s.ax, s.ay);
      const pb = localToWorld(s.b, s.bx, s.by);
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const stretch = dist - s.rest;
      const f = stretch * s.stiff;
      const nx = dx / dist, ny = dy / dist;
      applyForceAtPoint(s.a, nx * f * h, ny * f * h, pa);
      applyForceAtPoint(s.b, -nx * f * h, -ny * f * h, pb);
    }
    // Motors spin their wheels toward a target angular velocity.
    for (const m of this.motors) {
      const b = m.body;
      if (b.isStatic || b.sleeping) continue;
      const diff = m.targetVa - b.va;
      b.va += Math.max(-m.torque * h, Math.min(m.torque * h, diff));
    }
    // Integrate positions, with a speed cap so nothing can tunnel.
    for (const b of this.bodies) {
      if (b.isStatic || b.sleeping) continue;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 1500) { b.vx = (b.vx / sp) * 1500; b.vy = (b.vy / sp) * 1500; }
      b.va = Math.max(-14, Math.min(14, b.va));
      b.x += b.vx * h; b.y += b.vy * h; b.angle += b.va * h;
    }
    // Solve contacts and pins iteratively.
    const contacts = collectContacts(this.bodies);
    // A hard impact wakes a sleeping body; gentle resting contact does not.
    for (const c of contacts) {
      const sleeper = c.a.sleeping ? c.a : (c.b.sleeping ? c.b : null);
      if (sleeper) {
        const other = sleeper === c.a ? c.b : c.a;
        if (Math.hypot(other.vx, other.vy) > 110) wake(sleeper);
      }
    }
    for (let iter = 0; iter < 10; iter++) {
      for (const c of contacts) solveContact(c, this);
      for (const p of this.pins) solvePin(p);
    }
    // Sleep bookkeeping.
    for (const b of this.bodies) {
      if (b.isStatic) continue;
      const slow = Math.abs(b.vx) < 16 && Math.abs(b.vy) < 16 && Math.abs(b.va) < 0.3;
      if (slow) {
        b.sleepTime += h;
        if (b.sleepTime > 0.35) { b.sleeping = true; b.vx = 0; b.vy = 0; b.va = 0; }
      } else {
        b.sleepTime = 0;
      }
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - h * 3);
    }
  }
}

export function wake(b) {
  b.sleeping = false;
  b.sleepTime = 0;
}

function worldAnchorLocal(body, wx, wy) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  const dx = wx - body.x, dy = wy - body.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

function applyForceAtPoint(b, fx, fy, at) {
  if (b.isStatic || b.sleeping) return;
  b.vx += fx * b.invMass;
  b.vy += fy * b.invMass;
  const rx = at.x - b.x, ry = at.y - b.y;
  b.va += (rx * fy - ry * fx) * b.invInertia;
}

function velocityAt(b, px, py) {
  const rx = px - b.x, ry = py - b.y;
  return { x: b.vx - b.va * ry, y: b.vy + b.va * rx };
}

function applyImpulse(b, jx, jy, px, py) {
  if (b.isStatic || b.sleeping) return;
  b.vx += jx * b.invMass;
  b.vy += jy * b.invMass;
  const rx = px - b.x, ry = py - b.y;
  b.va += (rx * jy - ry * jx) * b.invInertia;
}

// ---------- collision detection ----------

function collectContacts(bodies) {
  const out = [];
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      if (a.isStatic && b.isStatic) continue;
      if (a.sleeping && b.sleeping) continue;
      if (a.sleeping && b.isStatic) continue;
      if (b.sleeping && a.isStatic) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const reach = broadRadius(a) + broadRadius(b);
      if (dx * dx + dy * dy > reach * reach) continue;
      const found = collidePair(a, b);
      for (const c of found) out.push(c);
    }
  }
  return out;
}

function broadRadius(b) {
  return b.shape === "circle" ? b.r : Math.hypot(b.w, b.h) / 2;
}

function collidePair(a, b) {
  if (a.shape === "circle" && b.shape === "circle") return circleCircle(a, b);
  if (a.shape === "circle" && b.shape === "box") return circleBox(a, b, true);
  if (a.shape === "box" && b.shape === "circle") return circleBox(b, a, false);
  return boxBox(a, b);
}

function circleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const pen = a.r + b.r - dist;
  if (pen <= 0 || dist === 0) return [];
  const nx = dx / dist, ny = dy / dist;
  return [{ a, b, nx, ny, pen, px: a.x + nx * a.r, py: a.y + ny * a.r }];
}

function circleBox(circle, box, circleIsA) {
  const corners = boxCorners(box);
  let best = null;
  for (let i = 0; i < 4; i++) {
    const p1 = corners[i], p2 = corners[(i + 1) % 4];
    const ex = p2.x - p1.x, ey = p2.y - p1.y;
    const len2 = ex * ex + ey * ey;
    let t = ((circle.x - p1.x) * ex + (circle.y - p1.y) * ey) / len2;
    t = Math.max(0, Math.min(1, t));
    const qx = p1.x + ex * t, qy = p1.y + ey * t;
    const d2 = (circle.x - qx) ** 2 + (circle.y - qy) ** 2;
    if (!best || d2 < best.d2) best = { qx, qy, d2 };
  }
  const inside = pointInBoxWorld(box, circle.x, circle.y);
  const dist = Math.sqrt(best.d2);
  if (!inside && dist >= circle.r) return [];
  let nx, ny, pen, px, py;
  if (inside) {
    const local = worldAnchorLocal(box, circle.x, circle.y);
    const pxOut = box.w / 2 - Math.abs(local.x);
    const pyOut = box.h / 2 - Math.abs(local.y);
    let lnx = 0, lny = 0;
    if (pxOut < pyOut) { lnx = Math.sign(local.x) || 1; pen = pxOut + circle.r; }
    else { lny = Math.sign(local.y) || 1; pen = pyOut + circle.r; }
    const c = Math.cos(box.angle), s = Math.sin(box.angle);
    nx = lnx * c - lny * s; ny = lnx * s + lny * c;
    px = circle.x; py = circle.y;
  } else {
    if (dist === 0) return [];
    nx = (circle.x - best.qx) / dist; ny = (circle.y - best.qy) / dist;
    pen = circle.r - dist;
    px = best.qx; py = best.qy;
  }
  // Normal must point from a to b in the returned contact.
  if (circleIsA) return [{ a: circle, b: box, nx: -nx, ny: -ny, pen, px, py }];
  return [{ a: box, b: circle, nx, ny, pen, px, py }];
}

function pointInBoxWorld(box, wx, wy) {
  const p = worldAnchorLocal(box, wx, wy);
  return Math.abs(p.x) <= box.w / 2 && Math.abs(p.y) <= box.h / 2;
}

function boxBox(a, b) {
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    axes.push({ x: c, y: s });
    axes.push({ x: -s, y: c });
  }
  let minPen = Infinity, minAxis = null;
  const ca = boxCorners(a), cb = boxCorners(b);
  for (const axis of axes) {
    const [aMin, aMax] = project(ca, axis);
    const [bMin, bMax] = project(cb, axis);
    const overlap = Math.min(aMax, bMax) - Math.max(aMin, bMin);
    if (overlap <= 0) return [];
    if (overlap < minPen) { minPen = overlap; minAxis = axis; }
  }
  let nx = minAxis.x, ny = minAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  // Contact points: corners of each box inside the other, deepest first.
  const pts = [];
  for (const p of ca) if (pointInBoxWorld(b, p.x, p.y)) pts.push(p);
  for (const p of cb) if (pointInBoxWorld(a, p.x, p.y)) pts.push(p);
  if (pts.length === 0) {
    pts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
  pts.sort((p, q) => ((q.x - a.x) * nx + (q.y - a.y) * ny) - ((p.x - a.x) * nx + (p.y - a.y) * ny));
  const chosen = pts.slice(0, 2);
  return chosen.map((p) => ({ a, b, nx, ny, pen: minPen, px: p.x, py: p.y }));
}

function project(corners, axis) {
  let min = Infinity, max = -Infinity;
  for (const p of corners) {
    const d = p.x * axis.x + p.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return [min, max];
}

// ---------- collision solving ----------

function solveContact(c, world) {
  const { a, b, nx, ny, px, py } = c;
  const ra = { x: px - a.x, y: py - a.y };
  const rb = { x: px - b.x, y: py - b.y };
  const raCrossN = ra.x * ny - ra.y * nx;
  const rbCrossN = rb.x * ny - rb.y * nx;
  const massSum = a.invMass + b.invMass
    + raCrossN * raCrossN * a.invInertia + rbCrossN * rbCrossN * b.invInertia;
  if (massSum === 0) return;
  const va = velocityAt(a, px, py);
  const vb = velocityAt(b, px, py);
  const velAlongNormal = (vb.x - va.x) * nx + (vb.y - va.y) * ny;
  // Baumgarte bias: penetration becomes a target separation velocity, so
  // stacks push themselves apart inside the velocity solve.
  const biasVel = Math.min(130, Math.max(0, c.pen - 1.0) * 30);
  let target = biasVel;
  const rest = Math.max(a.material.restitution, b.material.restitution);
  if (velAlongNormal < -60) target = Math.max(target, -rest * velAlongNormal);
  if (velAlongNormal < target) {
    const j = (target - velAlongNormal) / massSum;
    applyImpulse(a, -j * nx, -j * ny, px, py);
    applyImpulse(b, j * nx, j * ny, px, py);
    c.accN = (c.accN || 0) + j;
    if (velAlongNormal < -140 && world.onImpact) {
      world.onImpact(Math.min(1, -velAlongNormal / 700), px, py);
      a.hitFlash = 1; b.hitFlash = 1;
    }
  }
  // Friction, clamped by the normal impulse this contact has accumulated
  // during this substep's iterations — the Coulomb clamp that lets stacks
  // actually grip instead of skating apart.
  const va2 = velocityAt(a, px, py);
  const vb2 = velocityAt(b, px, py);
  const tx = -ny, ty = nx;
  const velAlongTangent = (vb2.x - va2.x) * tx + (vb2.y - va2.y) * ty;
  const raCrossT = ra.x * ty - ra.y * tx;
  const rbCrossT = rb.x * ty - rb.y * tx;
  const massSumT = a.invMass + b.invMass
    + raCrossT * raCrossT * a.invInertia + rbCrossT * rbCrossT * b.invInertia;
  if (massSumT === 0) return;
  let jt = -velAlongTangent / massSumT;
  const mu = Math.sqrt(a.material.friction * b.material.friction);
  const clamp = Math.max(2, (c.accN || 0) * mu);
  jt = Math.max(-clamp, Math.min(clamp, jt));
  applyImpulse(a, -jt * tx, -jt * ty, px, py);
  applyImpulse(b, jt * tx, jt * ty, px, py);
}

function solvePin(p) {
  const pa = localToWorld(p.a, p.ax, p.ay);
  const pb = p.b ? localToWorld(p.b, p.bx, p.by) : { x: p.wx, y: p.wy };
  const dx = pb.x - pa.x, dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return;
  // Positional pull keeps the anchors together: each body moves a fraction
  // of the gap, split by inverse mass. A fraction of the delta vector —
  // scaling by the distance again would square it and explode.
  const invA = p.a.isStatic ? 0 : p.a.invMass;
  const invB = p.b && !p.b.isStatic ? p.b.invMass : 0;
  const total = invA + invB;
  if (total === 0) return;
  const corr = 0.55;
  if (!p.a.isStatic) { p.a.x += dx * corr * (invA / total); p.a.y += dy * corr * (invA / total); }
  if (p.b && !p.b.isStatic) { p.b.x -= dx * corr * (invB / total); p.b.y -= dy * corr * (invB / total); }
  // Velocity pull removes drift apart.
  const va = velocityAt(p.a, pa.x, pa.y);
  const vb = p.b ? velocityAt(p.b, pb.x, pb.y) : { x: 0, y: 0 };
  const rvx = vb.x - va.x, rvy = vb.y - va.y;
  const jx = rvx * 0.18, jy = rvy * 0.18;
  if (!p.a.isStatic) { p.a.vx += jx * 0.5; p.a.vy += jy * 0.5; }
  if (p.b && !p.b.isStatic) { p.b.vx -= jx * 0.5; p.b.vy -= jy * 0.5; }
}
