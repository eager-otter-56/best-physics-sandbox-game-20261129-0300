// shots.js — staged scenes for the maker's screenshots (?shot=<name>).
// Each shot loads a real scene, steps the real physics a fixed number of
// frames and poses the game exactly as a player could: a title over a
// built yard, a bridge mid-build, a tower mid-collapse, a star delivered.

import { makeBox } from "./bodies.js";
import { buildCar, GROUND_Y } from "./scenes.js";
import { spawnExplosion, spawnConfetti, spawnDust, updateParticles } from "./render.js";

function settle(world, frames) {
  for (let i = 0; i < frames; i++) world.step(1 / 60);
}

export function setupShot(game, name) {
  const state = game.state;
  const world = game.world;
  state.mode = "play";
  state.banner = null;

  if (name === "title") {
    game.loadScene("tower");
    state.mode = "title";
    // Dress the yard behind the title: a car and a ramp on the right.
    buildCar(world, 905, GROUND_Y - 40);
    world.addBody(makeBox(760, GROUND_Y - 60, 170, 16, "wood", { angle: -0.32 }));
    world.addBody(makeBox(716, GROUND_Y - 21, 44, 42, "steel"));
    settle(world, 40);
    state.score = 0;
  } else if (name === "build") {
    game.loadScene("bridge");
    state.tool = "beam";
    state.material = "wood";
    // A bridge a player built: two long beams resting on the cliffs and
    // on a wooden pier standing in the pit, one end pinned down.
    // (Resting contact holds a bridge — a chain of hinges only sags.)
    world.addBody(makeBox(640, 660, 64, 88, "wood"));
    const beam1 = world.addBody(makeBox(610, 614, 280, 18, "wood"));
    world.addBody(makeBox(815, 612, 310, 18, "wood", { angle: -0.01 }));
    world.addPin(beam1, null, 500, 614);
    // The beam the player is dragging right now, ghost and all.
    state.drag = {
      tool: "beam", startX: 640, startY: 556,
      ghost: { shape: "box", x: 735, y: 548, w: 200, h: 16, angle: -0.06 },
      aimX: 838, aimY: 536,
    };
    state.mouseX = 838; state.mouseY = 536;
    settle(world, 75);
    state.drag.ghost = { shape: "box", x: 735, y: 548, w: 200, h: 16, angle: -0.06 };
    state.score = 350;
  } else if (name === "collapse") {
    game.loadScene("tower");
    settle(world, 45);
    // A bomb has just gone off at the tower's feet.
    world.blast(395, 622, 260, 640);
    spawnExplosion(state.particles, 395, 610);
    settle(world, 16);
    spawnDust(state.particles, 330, 640, 16, 1.4);
    updateParticles(state.particles, 0.03);
    state.running = true;
    state.score = 1275;
    game.addFloater(430, 420, "BOOM +25", "#ffd94d");
    game.addFloater(300, 300, "TIMBER!", "#ffffff");
  } else if (name === "delivered") {
    game.loadScene("tower");
    settle(world, 40);
    // The star crate, delivered: resting in the goal pad after the fall.
    const star = state.challenge.star;
    star.x = 1104; star.y = GROUND_Y - 24; star.vx = 0; star.vy = 0; star.angle = 0.06;
    settle(world, 30);
    star.x = 1104; star.y = GROUND_Y - 23;
    state.won = true;
    state.score = 2475;
    state.running = true;
    spawnConfetti(state.particles, 1105, 430);
    updateParticles(state.particles, 0.25);
    game.showBanner("★ STAR DELIVERED! ★", "+1000 — the crate is home. The yard goes wild!", "#57d977", 9999);
  }
}
