// Scenes: the four yards the game ships with. Every scene builds its bodies
// into the world and returns its goal pad, challenge description and the
// parts the HUD and the challenge checks need.
import { makeBox, makeCircle, makeStarCrate } from './bodies.js';
import { PhysicsWorld } from './physics.js';

export const GROUND_Y = 648;
export const WORLD_W = 1280;
export const WORLD_H = 720;

function staticBox(world, x, y, w, h, material) {
  return world.addBody(makeBox(x, y, w, h, material || 'stone', { static: true }));
}

// A little car: steel chassis, rubber cabin pinned on top, two rubber
// wheels pinned at the corners. DRIVE spins the wheels with motors.
export function buildCar(world, x, y) {
  const chassis = world.addBody(makeBox(x, y, 118, 24, 'steel', { isCar: true, isChassis: true }));
  const cabin = world.addBody(makeBox(x, y - 24, 56, 24, 'rubber', { isCar: true }));
  const wheelL = world.addBody(makeCircle(x - 40, y + 22, 18, 'rubber', { isCar: true, isWheel: true }));
  const wheelR = world.addBody(makeCircle(x + 40, y + 22, 18, 'rubber', { isCar: true, isWheel: true }));
  world.addPin(chassis, 0, -12, cabin, 0, 12);
  world.addPin(chassis, -40, 22, wheelL, 0, 0);
  world.addPin(chassis, 40, 22, wheelR, 0, 0);
  world.addMotor(wheelL, 0);
  world.addMotor(wheelR, 0);
  return { chassis, cabin, wheelL, wheelR };
}

function goalPad(x, y, w, label) {
  return { x, y, w, h: 26, label: label || 'GOAL' };
}

// Tower: five storeys of paired blocks under planks, a star crate on the
// crown, a wrecking ball on a spring, and the goal pad waiting at the right.
function buildTower(world) {
  staticBox(world, 640, GROUND_Y + 36, 1280, 72, 'stone');
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const by = GROUND_Y - 21 - i * 62;
    parts.push(world.addBody(makeBox(330 - 52, by, 40, 42, 'wood')));
    parts.push(world.addBody(makeBox(330 + 52, by, 40, 42, 'wood')));
    parts.push(world.addBody(makeBox(330, GROUND_Y - 52 - i * 62, 168, 20, 'wood')));
  }
  const star = world.addBody(makeStarCrate(330, GROUND_Y - 52 - 4 * 62 - 32));
  const anchor = { x: 620, y: 96 };
  const ball = world.addBody(makeCircle(620, 320, 30, 'steel'));
  world.addSpring(null, anchor.x, anchor.y, ball, 0, 0, 210, 10000, 800);
  return {
    name: 'tower',
    title: 'Topple the Tower',
    objective: 'Knock the gold star crate into the GOAL pad — bombs, balls and gravity are all fair game.',
    goal: goalPad(1010, GROUND_Y, 190),
    star,
    ball,
    anchor,
    car: null,
    extra: parts,
  };
}

// Bridge: two stone cliffs over a pit, a pile of beams, and a car that has
// to cross. The gap is 400 wide; the player bridges it.
function buildBridge(world) {
  staticBox(world, 270, 672, 540, 96, 'stone');       // left cliff, top y=624
  staticBox(world, 1110, 672, 340, 96, 'stone');      // right cliff, top y=624
  staticBox(world, 740, 712, 400, 16, 'stone');       // pit floor, top y=704
  const pile = [];
  for (let i = 0; i < 4; i++) {
    pile.push(world.addBody(makeBox(235, GROUND_Y - 24 - i * 21, 190, 20, 'wood')));
  }
  const block = world.addBody(makeBox(505, 602, 44, 44, 'wood'));
  const car = buildCar(world, 400, 584);
  return {
    name: 'bridge',
    title: 'Bridge Run',
    objective: 'Build a bridge across the pit and DRIVE the car into the GOAL pad on the far cliff.',
    goal: goalPad(1010, 624, 190),
    goalX: 1010,
    star: null,
    ball: null,
    car,
    block,
    extra: pile,
  };
}

// Smash: a pyramid of crates on a steel shelf, a star on top, a crane ball
// on a spring. Knock crates 78px or more from home to score.
function buildSmash(world) {
  staticBox(world, 640, GROUND_Y + 36, 1280, 72, 'stone');
  staticBox(world, 640, 470, 560, 26, 'steel');       // shelf
  const crates = [];
  for (let row = 0; row < 4; row++) {
    const count = 6 - row;
    const y = 435 - row * 46;
    for (let j = 0; j < count; j++) {
      const x = 640 + (j - (count - 1) / 2) * 46;
      crates.push(world.addBody(makeBox(x, y, 44, 44, 'wood')));
    }
  }
  const star = world.addBody(makeStarCrate(640, 253));
  const anchor = { x: 300, y: 92 };
  const ball = world.addBody(makeCircle(300, 300, 32, 'steel'));
  world.addSpring(null, anchor.x, anchor.y, ball, 0, 0, 195, 10000, 800);
  return {
    name: 'smash',
    title: 'Pyramid Smash',
    objective: 'Smash the pyramid! Knock 10 crates 78px+ from home — each one is +100.',
    goal: goalPad(1010, GROUND_Y, 190),
    goalX: 1010,
    star,
    ball,
    anchor,
    car: null,
    extra: crates,
    crates,
    smashTarget: 10,
  };
}

// Free Yard: a starter stack, a star and a goal, no rules at all.
function buildFree(world) {
  staticBox(world, 640, GROUND_Y + 36, 1280, 72, 'stone');
  world.addBody(makeBox(300, GROUND_Y - 22, 60, 44, 'wood'));
  world.addBody(makeBox(300, GROUND_Y - 66, 60, 44, 'wood'));
  world.addBody(makeBox(330, GROUND_Y - 22, 44, 44, 'rubber'));
  const star = world.addBody(makeStarCrate(520, GROUND_Y - 22));
  return {
    name: 'free',
    title: 'Free Yard',
    objective: 'No rules. Build, break, launch — the yard is yours.',
    goal: goalPad(1010, GROUND_Y, 190),
    star,
    ball: null,
    car: null,
    extra: [],
  };
}

export const SCENE_BUILDERS = {
  tower: buildTower,
  bridge: buildBridge,
  smash: buildSmash,
  free: buildFree,
};

export const SCENE_ORDER = ['tower', 'bridge', 'smash', 'free'];

export function createScene(name) {
  const world = new PhysicsWorld();
  const scene = SCENE_BUILDERS[name](world);
  scene.world = world;
  return scene;
}
