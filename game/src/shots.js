// setupShot: stages one of the four screenshots. Each shot builds its scene
// fresh, settles the physics, then freezes the frame — the screenshot is a
// single render of that frozen state, so what you see is what was staged.
//
// V2 staging (the v1 shots read as sparse and static):
//   - collapse: ~44 steps after the blast, so the tower is genuinely
//     mid-topple — planks tilted, blocks airborne, debris scattered.
//   - build: a COMPLETED deck (beams resting on cliffs + pier, pinned ends)
//     with the car ON the deck mid-crossing, plus an active drag ghost.
//   - title: a compact title overlay so the yard stays visible behind it.
//   - delivered: the win banner is a top strip, not a centre panel.
import { makeBox, makeCircle } from './bodies.js';
import { buildCar, GROUND_Y } from './scenes.js';
import { materialById } from './materials.js';

const STEP = 1 / 60;

function settle(game, steps) {
  for (let i = 0; i < steps; i++) game.world.step(STEP);
}

function shotTitle(game) {
  game.loadScene('tower');
  // Dressing at the right: a car parked by the goal, a ramp beam and a ball.
  buildCar(game.world, 920, 608);
  game.world.addBody(makeBox(800, 614, 150, 20, 'wood', { angle: -0.32 }));
  game.world.addBody(makeCircle(1080, 624, 24, 'rubber'));
  game.mode = 'title';
  game.running = false;
}

function shotBuild(game) {
  game.loadScene('bridge');
  const world = game.world;
  // The loose block sits where the deck goes: slide it left along the
  // cliff so the deck beams rest cleanly.
  if (game.scene.block) {
    game.scene.block.x = 430;
    game.scene.block.y = 602;
    game.scene.block.homeX = 430;
    game.scene.block.homeY = 602;
  }
  // Pier under the gap, top flush with the cliff tops (y=624) so the deck
  // beams rest on it exactly, with no overlap to shove them around.
  world.addBody(makeBox(640, 668, 64, 88, 'stone', { static: true }));
  // Completed deck, two layers: a long beam spanning the whole gap on both
  // cliff edges plus the pier, and a shorter beam layered on top of it.
  // (Two beams at the same height with overlapping spans interpenetrate and
  // shove each other apart — a layered deck rests cleanly instead.)
  const beam1 = world.addBody(makeBox(740, 614, 440, 20, 'wood'));
  const beam2 = world.addBody(makeBox(740, 594, 280, 20, 'wood'));
  // Pinned ends, visible as gold dots.
  world.addPin(beam1, -180, 0, null, 560, 614);
  world.addPin(beam2, 120, 0, null, 860, 594);
  // The car ON the deck, mid-crossing.
  buildCar(world, 740, 544);
  settle(game, 40);
  // Active placement: a beam drag-ghost above the deck.
  game.dragGhost = {
    x: 760, y: 470, angle: -0.18, w: 280, h: 20,
    mat: materialById('wood'),
  };
  game.score = 350;
  game.mode = 'play';
  game.running = true;
}

function shotCollapse(game) {
  game.loadScene('tower');
  settle(game, 45);
  game.world.blast(395, 622, 260, 640, game.rng);
  game.spawnExplosion(395, 622, 260);
  game.addFloater(330, 300, 'TIMBER!', '#ffd23e', 34);
  game.addFloater(430, 560, 'BOOM +25', '#ff9d5d', 26);
  game.score = 1275;
  // Let the blast play out: the tower must read as mid-collapse, not intact.
  settle(game, 44);
  game.mode = 'play';
  game.running = true;
}

function shotDelivered(game) {
  game.loadScene('tower');
  settle(game, 45);
  // Teleport the star crate into the goal pad and let it settle there.
  const star = game.scene.star;
  star.x = 1105;
  star.y = GROUND_Y - 22;
  star.vx = 0; star.vy = 0; star.va = 0; star.angle = 0;
  game.world.wake(star);
  settle(game, 30);
  game.won = true;
  game.winText = 'STAR DELIVERED!';
  game.score = 2475;
  game.bannerUntil = game.time + 9999;
  game.spawnConfetti();
  // The shot freezes the frame, so let the confetti fall into view first:
  // advance each piece 1.2–2.2s down the screen while it is still alive.
  for (const p of game.particles) {
    const t = 1.2 + game.rng() * 1.0;
    p.x += p.vx * t;
    p.y += p.vy * t;
    p.rot += 6 * t;
    p.life -= t;
  }
  game.mode = 'play';
  game.running = true;
}

export function setupShot(game, name) {
  if (name === 'title') return shotTitle(game);
  if (name === 'build') return shotBuild(game);
  if (name === 'collapse') return shotCollapse(game);
  if (name === 'delivered') return shotDelivered(game);
  return shotTitle(game);
}
