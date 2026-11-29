// bodies.js — rigid body factories. A body is a plain object the physics
// engine steps: a box or a circle with position, velocity, angle, mass and
// inertia derived from its shape and its material density.

import { materialById } from "./materials.js";

let nextBodyId = 1;

export function resetBodyIds() {
  nextBodyId = 1;
}

function baseBody(shape, x, y, materialId, opts) {
  const mat = materialById(materialId);
  const body = {
    id: nextBodyId++,
    shape, // "box" | "circle"
    x, y,
    vx: 0, vy: 0,
    angle: opts.angle || 0,
    va: 0,
    w: opts.w || 0, h: opts.h || 0, r: opts.r || 0,
    material: mat,
    isStatic: !!opts.isStatic,
    isStar: !!opts.isStar,
    isCarPart: !!opts.isCarPart,
    label: opts.label || "",
    sleepTime: 0,
    sleeping: false,
    bornAt: 0,
    hitFlash: 0,
  };
  finishMass(body);
  return body;
}

export function finishMass(body) {
  if (body.isStatic) {
    body.mass = Infinity; body.invMass = 0;
    body.inertia = Infinity; body.invInertia = 0;
    return;
  }
  const d = body.material.density;
  if (body.shape === "circle") {
    body.mass = Math.PI * body.r * body.r * d * 0.01;
    body.inertia = 0.5 * body.mass * body.r * body.r;
  } else {
    body.mass = body.w * body.h * d * 0.01;
    body.inertia = (body.mass * (body.w * body.w + body.h * body.h)) / 12;
  }
  body.invMass = 1 / body.mass;
  body.invInertia = 1 / body.inertia;
}

export function makeBox(x, y, w, h, materialId, opts = {}) {
  return baseBody("box", x, y, materialId, { ...opts, w, h });
}

export function makeCircle(x, y, r, materialId, opts = {}) {
  return baseBody("circle", x, y, materialId, { ...opts, r });
}

export function makeStarCrate(x, y) {
  return makeBox(x, y, 44, 44, "gold", { isStar: true, label: "STAR" });
}

// World-space corners of a box body, clockwise from top-left.
export function boxCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  const pts = [];
  for (const [lx, ly] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) {
    pts.push({ x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c });
  }
  return pts;
}

export function localToWorld(b, lx, ly) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return { x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c };
}

export function worldToLocal(b, wx, wy) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const dx = wx - b.x, dy = wy - b.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

export function pointInBody(b, wx, wy) {
  const p = worldToLocal(b, wx, wy);
  if (b.shape === "circle") return p.x * p.x + p.y * p.y <= b.r * b.r;
  return Math.abs(p.x) <= b.w / 2 && Math.abs(p.y) <= b.h / 2;
}
