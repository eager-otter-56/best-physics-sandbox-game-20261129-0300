// scenes.js — the Crashworks Yard scenes: three challenges plus a free
// yard. Each scene builds a scene the player can wreck, rebuild and beat:
// a tower to topple, a gap to bridge, a pyramid to smash.

import { makeBox, makeCircle, makeStarCrate } from "./bodies.js";

export const GROUND_Y = 648;

export const SCENE_LIST = [
  { id: "tower", name: "TOPPLE THE TOWER" },
  { id: "bridge", name: "BRIDGE RUN" },
  { id: "smash", name: "PYRAMID SMASH" },
  { id: "free", name: "FREE YARD" },
];

function addGround(world) {
  const ground = makeBox(640, GROUND_Y + 24, 1280, 48, "stone", { isStatic: true, label: "GROUND" });
  world.addBody(ground);
  const leftWall = makeBox(108, 360, 16, 720, "steel", { isStatic: true, label: "WALL" });
  world.addBody(leftWall);
  const rightWall = makeBox(1272, 360, 16, 720, "steel", { isStatic: true, label: "WALL" });
  world.addBody(rightWall);
  return ground;
}

export function buildCar(world, x, y) {
  const chassis = makeBox(x, y, 118, 24, "steel", { isCarPart: true, label: "CAR" });
  const cabin = makeBox(x, y - 24, 56, 24, "rubber", { isCarPart: true, label: "CAB" });
  world.addBody(chassis);
  world.addBody(cabin);
  world.addPin(chassis, cabin, x, y - 12);
  const wheelL = makeCircle(x - 40, y + 22, 18, "rubber", { isCarPart: true, label: "WHEEL" });
  const wheelR = makeCircle(x + 40, y + 22, 18, "rubber", { isCarPart: true, label: "WHEEL" });
  world.addBody(wheelL);
  world.addBody(wheelR);
  world.addPin(chassis, wheelL, x - 40, y + 22);
  world.addPin(chassis, wheelR, x + 40, y + 22);
  return { chassis, cabin, wheels: [wheelL, wheelR] };
}

function buildTowerScene(world) {
  addGround(world);
  // A proud tower of wood and steel on the left, star crate on its crown.
  const baseX = 330;
  for (let row = 0; row < 5; row++) {
    const y = GROUND_Y - 21 - row * 62;
    const mat = row % 2 === 0 ? "wood" : "steel";
    world.addBody(makeBox(baseX - 52, y, 40, 42, mat));
    world.addBody(makeBox(baseX + 52, y, 40, 42, mat));
    world.addBody(makeBox(baseX, y - 31, 168, 20, "wood"));
  }
  const crownY = GROUND_Y - 21 - 4 * 62 - 41;
  const star = makeStarCrate(baseX, crownY - 32);
  world.addBody(star);
  // The player's wrecking kit: a steel wrecking ball on a spring, and balls.
  const ball = makeCircle(620, 300, 30, "steel", { label: "WRECKER" });
  world.addBody(ball);
  const anchor = makeBox(620, 96, 26, 26, "steel", { isStatic: true, label: "CRANE" });
  world.addBody(anchor);
  world.addSpring(anchor, ball, 150, 900);
  world.addBody(makeCircle(700, GROUND_Y - 18, 18, "rubber"));
  world.addBody(makeCircle(742, GROUND_Y - 18, 18, "rubber"));
  const goal = { x: 1010, y: GROUND_Y - 46, w: 190, h: 46 };
  return {
    id: "tower",
    name: "CHALLENGE 1 · TOPPLE THE TOWER",
    objective: "Get the golden STAR CRATE into the green GOAL pad!",
    hint: "Swing the wrecking ball, drop bombs (B), or build a ram. Star in the pad = +1000.",
    goal, star, kind: "star-in-goal",
  };
}

function buildBridgeScene(world) {
  // Two cliffs with a 300px gap; the car waits on the left cliff.
  const cliffL = makeBox(330, GROUND_Y + 60, 420, 168, "stone", { isStatic: true, label: "CLIFF" });
  const cliffR = makeBox(1090, GROUND_Y + 60, 300, 168, "stone", { isStatic: true, label: "CLIFF" });
  world.addBody(cliffL);
  world.addBody(cliffR);
  const pit = makeBox(710, 712, 460, 16, "steel", { isStatic: true, label: "PIT" });
  world.addBody(pit);
  const car = buildCar(world, 430, GROUND_Y - 64);
  // A starter pile of beams on the left cliff for bridge building.
  for (let i = 0; i < 4; i++) {
    world.addBody(makeBox(235, GROUND_Y - 34 - i * 21, 190, 20, "wood"));
  }
  world.addBody(makeBox(505, GROUND_Y - 46, 44, 44, "wood"));
  const goal = { x: 1000, y: GROUND_Y - 64, w: 200, h: 40 };
  return {
    id: "bridge",
    name: "CHALLENGE 2 · BRIDGE RUN",
    objective: "Build a bridge, press DRIVE — the car must reach the GOAL flag!",
    hint: "Pin the beam ends so the deck holds, then PLAY + DRIVE.",
    goal, car, kind: "car-at-goal", goalX: 1010,
  };
}

function buildSmashScene(world) {
  addGround(world);
  // A stone shelf holding a bright pyramid of crates.
  const shelf = makeBox(640, 470, 560, 26, "steel", { isStatic: true, label: "SHELF" });
  world.addBody(shelf);
  const onShelf = [];
  const rows = [6, 5, 4, 3];
  rows.forEach((count, row) => {
    const y = 470 - 13 - 22 - row * 46;
    for (let i = 0; i < count; i++) {
      const x = 640 + (i - (count - 1) / 2) * 48;
      const mat = row % 2 ? "steel" : "wood";
      const b = makeBox(x, y, 44, 44, mat);
      b.homeX = x; b.homeY = y;
      world.addBody(b);
      onShelf.push(b);
    }
  });
  const star = makeStarCrate(640, 470 - 13 - 22 - 4 * 46 - 24);
  world.addBody(star);
  // Crane with a hanging wrecking ball on a spring, ready to swing.
  const anchor = makeBox(300, 92, 26, 26, "steel", { isStatic: true, label: "CRANE" });
  world.addBody(anchor);
  const ball = makeCircle(430, 260, 32, "steel", { label: "WRECKER" });
  world.addBody(ball);
  world.addSpring(anchor, ball, 210, 1100);
  return {
    id: "smash",
    name: "CHALLENGE 3 · PYRAMID SMASH",
    objective: "Knock 10 or more crates off the shelf! Every crate down scores +100.",
    hint: "Drag the wrecking ball back and let go — or bomb the shelf legs of your own tower.",
    goal: null, onShelf, star, kind: "smash-count", smashTarget: 10,
  };
}

function buildFreeScene(world) {
  addGround(world);
  // A friendly starter kit scattered in the yard.
  world.addBody(makeBox(360, GROUND_Y - 21, 44, 42, "wood"));
  world.addBody(makeBox(410, GROUND_Y - 21, 44, 42, "wood"));
  world.addBody(makeBox(385, GROUND_Y - 63, 44, 42, "steel"));
  world.addBody(makeBox(385, GROUND_Y - 104, 150, 18, "wood"));
  world.addBody(makeCircle(560, GROUND_Y - 20, 20, "rubber"));
  world.addBody(makeCircle(610, GROUND_Y - 26, 26, "ice"));
  const star = makeStarCrate(900, GROUND_Y - 22);
  world.addBody(star);
  const goal = { x: 1010, y: GROUND_Y - 46, w: 190, h: 46 };
  return {
    id: "free",
    name: "FREE YARD · SANDBOX",
    objective: "No rules. Build it tall, build it weird — then knock it down.",
    hint: "Tallest tower and biggest collapse both score. Press C for a car, B for a bomb.",
    goal, star, kind: "star-in-goal",
  };
}

export function buildScene(world, sceneId) {
  world.clearDynamics();
  world.bodies = [];
  world.pins = [];
  world.springs = [];
  world.motors = [];
  if (sceneId === "bridge") return buildBridgeScene(world);
  if (sceneId === "smash") return buildSmashScene(world);
  if (sceneId === "free") return buildFreeScene(world);
  return buildTowerScene(world);
}
