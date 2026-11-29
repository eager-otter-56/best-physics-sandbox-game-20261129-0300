// Body factories and geometry helpers. A body is a plain object: boxes carry
// w/h, circles carry r, both carry position, angle, velocities, mass and
// inverse mass/inertia. Static bodies have invMass 0 and never move.
import { materialById } from './materials.js';

let nextId = 1;

function base(x, y, materialId, opts = {}) {
  const mat = materialById(materialId);
  const body = {
    id: nextId++,
    shape: 'box',
    x, y, angle: opts.angle || 0,
    vx: 0, vy: 0, va: 0,
    material: mat.id,
    mat,
    static: !!opts.static,
    sleeping: false,
    sleepTimer: 0,
    flash: 0,
    homeX: x, homeY: y,
    label: opts.label || '',
    star: !!opts.star,
    isCar: !!opts.isCar,
    isWheel: !!opts.isWheel,
    isChassis: !!opts.isChassis,
    ghost: !!opts.ghost,
  };
  return body;
}

function finishMass(body, area) {
  const density = body.mat.density;
  body.mass = area * density * 0.01;
  if (body.static || body.mass <= 0) {
    body.mass = Infinity;
    body.invMass = 0;
    body.inertia = Infinity;
    body.invInertia = 0;
  } else {
    body.invMass = 1 / body.mass;
    if (body.shape === 'circle') {
      body.inertia = 0.5 * body.mass * body.r * body.r;
    } else {
      body.inertia = (body.mass * (body.w * body.w + body.h * body.h)) / 12;
    }
    body.invInertia = 1 / body.inertia;
  }
  return body;
}

export function makeBox(x, y, w, h, materialId, opts = {}) {
  const body = base(x, y, materialId, opts);
  body.shape = 'box';
  body.w = w;
  body.h = h;
  return finishMass(body, w * h);
}

export function makeCircle(x, y, r, materialId, opts = {}) {
  const body = base(x, y, materialId, opts);
  body.shape = 'circle';
  body.r = r;
  return finishMass(body, Math.PI * r * r);
}

// The golden star crate: a gold box that draws a star and pulses. The
// challenges are won by getting this crate into the goal pad.
export function makeStarCrate(x, y, opts = {}) {
  return makeBox(x, y, 44, 44, 'gold', { ...opts, star: true, label: 'star' });
}

// -- geometry ---------------------------------------------------------------

export function boxCorners(body) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  const hw = body.w / 2, hh = body.h / 2;
  const pts = [
    [-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh],
  ];
  return pts.map(([lx, ly]) => ({
    x: body.x + lx * c - ly * s,
    y: body.y + lx * s + ly * c,
  }));
}

export function localToWorld(body, lx, ly) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
}

export function worldToLocal(body, wx, wy) {
  const c = Math.cos(-body.angle), s = Math.sin(-body.angle);
  const dx = wx - body.x, dy = wy - body.y;
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

export function pointInBody(body, px, py) {
  if (body.shape === 'circle') {
    const dx = px - body.x, dy = py - body.y;
    return dx * dx + dy * dy <= body.r * body.r;
  }
  const local = worldToLocal(body, px, py);
  return Math.abs(local.x) <= body.w / 2 && Math.abs(local.y) <= body.h / 2;
}

export function bodySpeed(body) {
  return Math.hypot(body.vx, body.vy);
}
