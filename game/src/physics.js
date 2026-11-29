// PhysicsWorld: a small custom rigid-body engine. Boxes and circles only,
// sequential-impulse solver with Baumgarte bias, Coulomb friction clamped
// by the accumulated normal impulse, and sleep. No positional-correction
// passes: they walk stacks apart, so penetration is fought with velocity
// bias alone (see the bias rule in solveContacts).
import { boxCorners, localToWorld, bodySpeed } from './bodies.js';

const SUBSTEPS = 4;
const ITERATIONS = 10;
const GRAVITY = 1500;
const MAX_SPEED = 1500;
const MAX_SPIN = 14;
const SLEEP_SPEED = 16;
const SLEEP_SPIN = 0.3;
const SLEEP_TIME = 0.35;
const WAKE_SPEED = 110;

function cross2(ax, ay, bx, by) { return ax * by - ay * bx; }

export class PhysicsWorld {
  constructor() {
    this.bodies = [];
    this.pins = [];     // {a, b, ax, ay, bx, by} — anchors local to a/b, or world coords when the body is null
    this.springs = [];  // {a, b, ax, ay, bx, by, rest, k, damping}
    this.motors = [];   // {body, target}
    this.gravity = GRAVITY;
    this.time = 0;
    this.contacts = [];
  }

  addBody(body) { this.bodies.push(body); return body; }
  removeBody(body) {
    this.bodies = this.bodies.filter((b) => b !== body);
    this.pins = this.pins.filter((p) => p.a !== body && p.b !== body);
    this.springs = this.springs.filter((s) => s.a !== body && s.b !== body);
    this.motors = this.motors.filter((m) => m.body !== body);
  }

  addPin(a, ax, ay, b, bx, by) {
    const pin = { a, ax, ay, b, bx, by };
    this.pins.push(pin);
    return pin;
  }
  addSpring(a, ax, ay, b, bx, by, rest, k, damping) {
    const spring = { a, ax, ay, b, bx, by, rest, k, damping: damping || 0 };
    this.springs.push(spring);
    return spring;
  }
  addMotor(body, target) {
    const motor = { body, target };
    this.motors.push(motor);
    return motor;
  }

  wake(body) {
    if (!body || body.static) return;
    body.sleeping = false;
    body.sleepTimer = 0;
  }

  // Radial explosion: impulse falls off with distance, biased upward, with a
  // random spin. Wakes everything it touches. rng defaults to Math.random;
  // pass a seeded function for deterministic staged shots.
  blast(x, y, radius, power, rng) {
    const rand = rng || Math.random;
    for (const body of this.bodies) {
      if (body.static) continue;
      const dx = body.x - x, dy = body.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + 40) continue;
      const falloff = Math.max(0, 1 - dist / radius);
      const inv = dist > 0.001 ? 1 / dist : 0;
      const nx = dx * inv, ny = dy * inv;
      const mag = power * (0.35 + 0.65 * falloff);
      this.wake(body);
      body.vx += nx * mag * body.invMass * 10;
      body.vy += (ny * mag - 0.45 * mag) * body.invMass * 10;
      body.va += (rand() - 0.5) * 9 * falloff;
    }
  }

  step(dt) {
    const h = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      this.substep(h);
    }
    this.time += dt;
  }

  substep(h) {
    // Forces: gravity, springs, motors.
    for (const body of this.bodies) {
      if (body.static || body.sleeping) continue;
      body.vy += this.gravity * h;
    }
    for (const spring of this.springs) this.applySpring(spring, h);
    for (const motor of this.motors) this.applyMotor(motor, h);

    // Integrate.
    for (const body of this.bodies) {
      if (body.static || body.sleeping) continue;
      const sp = bodySpeed(body);
      if (sp > MAX_SPEED) {
        body.vx *= MAX_SPEED / sp;
        body.vy *= MAX_SPEED / sp;
      }
      if (body.va > MAX_SPIN) body.va = MAX_SPIN;
      if (body.va < -MAX_SPIN) body.va = -MAX_SPIN;
      body.x += body.vx * h;
      body.y += body.vy * h;
      body.angle += body.va * h;
    }

    // Contacts, then the impulse solver, then pins.
    this.contacts = this.findContacts();
    this.solveContacts();
    this.solvePins();

    // Sleep: slow and still for a while, and nothing is shoving it.
    for (const body of this.bodies) {
      if (body.static || body.sleeping) continue;
      if (bodySpeed(body) < SLEEP_SPEED && Math.abs(body.va) < SLEEP_SPIN) {
        body.sleepTimer += h;
        if (body.sleepTimer >= SLEEP_TIME) {
          body.sleeping = true;
          body.vx = 0; body.vy = 0; body.va = 0;
        }
      } else {
        body.sleepTimer = 0;
      }
    }
  }

  applySpring(spring, h) {
    const pa = spring.a ? localToWorld(spring.a, spring.ax, spring.ay) : { x: spring.ax, y: spring.ay };
    const pb = spring.b ? localToWorld(spring.b, spring.bx, spring.by) : { x: spring.bx, y: spring.by };
    const dx = pb.x - pa.x, dy = pb.y - pa.y;
    const len = Math.hypot(dx, dy) || 0.0001;
    const nx = dx / len, ny = dy / len;
    const stretch = len - spring.rest;
    let f = -spring.k * stretch;
    // Damping along the line: relative velocity of the two anchor points.
    const va = spring.a ? { x: spring.a.vx - spring.a.va * (pa.y - spring.a.y), y: spring.a.vy + spring.a.va * (pa.x - spring.a.x) } : { x: 0, y: 0 };
    const vb = spring.b ? { x: spring.b.vx - spring.b.va * (pb.y - spring.b.y), y: spring.b.vy + spring.b.va * (pb.x - spring.b.x) } : { x: 0, y: 0 };
    const rel = (vb.x - va.x) * nx + (vb.y - va.y) * ny;
    f -= spring.damping * rel;
    const ix = nx * f * h, iy = ny * f * h;
    if (spring.a && !spring.a.static && !spring.a.sleeping) {
      spring.a.vx -= ix * spring.a.invMass;
      spring.a.vy -= iy * spring.a.invMass;
    }
    if (spring.b && !spring.b.static && !spring.b.sleeping) {
      spring.b.vx += ix * spring.b.invMass;
      spring.b.vy += iy * spring.b.invMass;
    }
  }

  applyMotor(motor, h) {
    const body = motor.body;
    if (!body || body.static || body.sleeping) return;
    const diff = motor.target - body.va;
    const step = Math.max(-6 * h * 60, Math.min(6 * h * 60, diff));
    body.va += step;
  }

  // Pins pull the two anchor points together: a fraction (0.55) of the delta,
  // split by inverse mass. Never scale the correction by the distance itself:
  // that squares the gap and explodes to NaN.
  solvePins() {
    for (const pin of this.pins) {
      const pa = pin.a ? localToWorld(pin.a, pin.ax, pin.ay) : { x: pin.ax, y: pin.ay };
      const pb = pin.b ? localToWorld(pin.b, pin.bx, pin.by) : { x: pin.bx, y: pin.by };
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      const invA = pin.a ? pin.a.invMass : 0;
      const invB = pin.b ? pin.b.invMass : 0;
      const sum = invA + invB;
      if (sum <= 0) continue;
      const f = 0.55;
      if (pin.a && !pin.a.static) {
        pin.a.x += dx * f * (invA / sum);
        pin.a.y += dy * f * (invA / sum);
      }
      if (pin.b && !pin.b.static) {
        pin.b.x -= dx * f * (invB / sum);
        pin.b.y -= dy * f * (invB / sum);
      }
    }
  }

  // -- collision detection ---------------------------------------------------

  findContacts() {
    const contacts = [];
    const list = this.bodies;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.static && b.static) continue;
        const found = this.collide(a, b);
        for (const c of found) {
          // A fast awake body wakes a sleeper it touches.
          if (a.sleeping && !b.sleeping && bodySpeed(b) > WAKE_SPEED) this.wake(a);
          if (b.sleeping && !a.sleeping && bodySpeed(a) > WAKE_SPEED) this.wake(b);
          contacts.push(c);
        }
      }
    }
    return contacts;
  }

  collide(a, b) {
    if (a.shape === 'circle' && b.shape === 'circle') return this.circleCircle(a, b);
    if (a.shape === 'circle' && b.shape === 'box') return this.circleBox(b, a, true);
    if (a.shape === 'box' && b.shape === 'circle') return this.circleBox(a, b, false);
    return this.boxBox(a, b);
  }

  circleCircle(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const min = a.r + b.r;
    if (dist >= min || dist === 0) return [];
    const nx = dx / dist, ny = dy / dist;
    return [{
      a, b,
      px: a.x + nx * a.r, py: a.y + ny * a.r,
      nx, ny, pen: min - dist, accN: 0, accT: 0,
    }];
  }

  // Box `box` vs circle `circ`. When swapped is true the caller passed the
  // circle as `a`, so the returned contact keeps a/b in caller order.
  circleBox(box, circ, swapped) {
    const local = { x: 0, y: 0 };
    const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
    const dx = circ.x - box.x, dy = circ.y - box.y;
    local.x = dx * c - dy * s;
    local.y = dx * s + dy * c;
    const hw = box.w / 2, hh = box.h / 2;
    const cx = Math.max(-hw, Math.min(hw, local.x));
    const cy = Math.max(-hh, Math.min(hh, local.y));
    let nx, ny, pen, px, py;
    if (cx === local.x && cy === local.y) {
      // Circle centre is inside the box: push out along the shallowest axis.
      const ox = hw - Math.abs(local.x), oy = hh - Math.abs(local.y);
      if (ox < oy) {
        nx = local.x >= 0 ? 1 : -1; ny = 0; pen = ox + circ.r;
      } else {
        nx = 0; ny = local.y >= 0 ? 1 : -1; pen = oy + circ.r;
      }
      px = circ.x; py = circ.y;
    } else {
      const ddx = local.x - cx, ddy = local.y - cy;
      const dist = Math.hypot(ddx, ddy);
      if (dist >= circ.r) return [];
      nx = ddx / dist; ny = ddy / dist; pen = circ.r - dist;
      const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
      px = box.x + cx * wc - cy * ws;
      py = box.y + cx * ws + cy * wc;
    }
    // Rotate the normal into world space and orient it from a to b.
    const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
    let wnx = nx * wc - ny * ws, wny = nx * ws + ny * wc;
    if (swapped) { wnx = -wnx; wny = -wny; }
    const first = swapped ? circ : box;
    const second = swapped ? box : circ;
    return [{
      a: first, b: second, px, py,
      nx: wnx, ny: wny, pen, accN: 0, accT: 0,
    }];
  }

  boxBox(a, b) {
    const axes = [];
    for (const body of [a, b]) {
      const c = Math.cos(body.angle), s = Math.sin(body.angle);
      axes.push({ x: c, y: s });
      axes.push({ x: -s, y: c });
    }
    let minPen = Infinity;
    let minAxis = null;
    for (const axis of axes) {
      const pa = this.project(a, axis);
      const pb = this.project(b, axis);
      const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
      if (overlap <= 0) return [];
      if (overlap < minPen) { minPen = overlap; minAxis = axis; }
    }
    // Normal points from a toward b.
    let nx = minAxis.x, ny = minAxis.y;
    if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
    // Contact points: corners of one box inside the other, deepest two.
    const pts = [];
    for (const corner of boxCorners(a)) {
      if (this.pointInBox(b, corner)) pts.push({ ...corner, depth: this.cornerDepth(b, corner, nx, ny) });
    }
    for (const corner of boxCorners(b)) {
      if (this.pointInBox(a, corner)) pts.push({ ...corner, depth: this.cornerDepth(a, corner, nx, ny) });
    }
    if (pts.length === 0) {
      // Fallback: midpoint of the two centres, pushed along the normal.
      pts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, depth: minPen });
    }
    pts.sort((p, q) => q.depth - p.depth);
    return pts.slice(0, 2).map((p) => ({
      a, b, px: p.x, py: p.y, nx, ny, pen: minPen, accN: 0, accT: 0,
    }));
  }

  project(body, axis) {
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    const ex = Math.abs(axis.x * c + axis.y * s) * (body.w / 2)
      + Math.abs(-axis.x * s + axis.y * c) * (body.h / 2);
    const centre = body.x * axis.x + body.y * axis.y;
    return { min: centre - ex, max: centre + ex };
  }

  pointInBox(box, p) {
    const local = { x: 0, y: 0 };
    const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
    const dx = p.x - box.x, dy = p.y - box.y;
    local.x = dx * c - dy * s;
    local.y = dx * s + dy * c;
    return Math.abs(local.x) <= box.w / 2 + 0.5 && Math.abs(local.y) <= box.h / 2 + 0.5;
  }

  cornerDepth(box, p, nx, ny) {
    // How far the corner has sunk into the box along the contact normal.
    const local = { x: 0, y: 0 };
    const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
    const dx = p.x - box.x, dy = p.y - box.y;
    local.x = dx * c - dy * s;
    local.y = dx * s + dy * c;
    const ox = box.w / 2 - Math.abs(local.x);
    const oy = box.h / 2 - Math.abs(local.y);
    const depth = Math.min(ox, oy);
    return depth;
  }

  // -- impulse solver --------------------------------------------------------

  applyImpulse(body, jx, jy, px, py) {
    if (!body || body.static || body.sleeping) return;
    body.vx += jx * body.invMass;
    body.vy += jy * body.invMass;
    const rx = px - body.x, ry = py - body.y;
    body.va += body.invInertia * cross2(rx, ry, jx, jy);
  }

  solveContacts() {
    for (let iter = 0; iter < ITERATIONS; iter++) {
      for (const c of this.contacts) {
        const { a, b } = c;
        const mu = Math.sqrt(a.mat.friction * b.mat.friction);
        const rest = Math.min(a.mat.restitution, b.mat.restitution);
        const rax = c.px - a.x, ray = c.py - a.y;
        const rbx = c.px - b.x, rby = c.py - b.y;

        // Relative velocity at the contact point.
        const vax = a.vx - a.va * ray, vay = a.vy + a.va * rax;
        const vbx = b.vx - b.va * rby, vby = b.vy + b.va * rbx;
        const rvx = vbx - vax, rvy = vby - vay;
        const vn = rvx * c.nx + rvy * c.ny;

        // Normal impulse with Baumgarte bias: fight penetration with a
        // target separation velocity, capped so stacks stay calm.
        const kn = a.invMass + b.invMass
          + a.invInertia * cross2(rax, ray, c.nx, c.ny) ** 2
          + b.invInertia * cross2(rbx, rby, c.nx, c.ny) ** 2;
        if (kn <= 0) continue;
        const bias = Math.max(0, Math.min(130, (c.pen - 1) * 30));
        let lambda = -(vn - bias) / kn;
        // A little bounce only when the impact is fast enough to notice.
        if (vn < -120) lambda += (-vn * rest) / kn;
        const oldAcc = c.accN;
        c.accN = Math.max(0, oldAcc + lambda);
        lambda = c.accN - oldAcc;
        this.applyImpulse(a, -lambda * c.nx, -lambda * c.ny, c.px, c.py);
        this.applyImpulse(b, lambda * c.nx, lambda * c.ny, c.px, c.py);

        // Friction, clamped by the normal impulse accumulated so far.
        const tx = -c.ny, ty = c.nx;
        const vax2 = a.vx - a.va * ray, vay2 = a.vy + a.va * rax;
        const vbx2 = b.vx - b.va * rby, vby2 = b.vy + b.va * rbx;
        const vt = (vbx2 - vax2) * tx + (vby2 - vay2) * ty;
        const kt = a.invMass + b.invMass
          + a.invInertia * cross2(rax, ray, tx, ty) ** 2
          + b.invInertia * cross2(rbx, rby, tx, ty) ** 2;
        if (kt <= 0) continue;
        let lambdaT = -vt / kt;
        const maxF = mu * c.accN;
        const oldAccT = c.accT;
        c.accT = Math.max(-maxF, Math.min(maxF, oldAccT + lambdaT));
        lambdaT = c.accT - oldAccT;
        this.applyImpulse(a, -lambdaT * tx, -lambdaT * ty, c.px, c.py);
        this.applyImpulse(b, lambdaT * tx, lambdaT * ty, c.px, c.py);
      }
    }
  }
}

export { GRAVITY };
