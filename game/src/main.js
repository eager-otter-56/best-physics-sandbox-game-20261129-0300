// main.js — Topple & Torque: Crashworks Yard. Wires the physics world,
// the build tools, the challenges and the renderer together, and runs
// the game loop. Build with the toolbar, press PLAY, wreck your work.

import { PhysicsWorld, wake } from "./physics.js";
import { makeBox, makeCircle, pointInBody } from "./bodies.js";
import { buildScene, buildCar, GROUND_Y } from "./scenes.js";
import { drawWorld, spawnDust, spawnExplosion, spawnConfetti, updateParticles } from "./render.js";
import { drawInterface } from "./hud.js";
import { attachInput } from "./input.js";
import { SoundKit } from "./audio.js";
import { setupShot } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

class CrashworksGame {
  constructor() {
    this.world = new PhysicsWorld();
    this.audio = new SoundKit();
    this.state = {
      mode: "title",
      running: false,
      tool: "beam",
      material: "wood",
      sceneId: "tower",
      challenge: null,
      score: 0,
      partsCount: 0,
      won: false,
      driveOn: false,
      slowmo: false,
      gravityFlipped: false,
      time: 0,
      particles: [],
      floaters: [],
      drag: null,
      banner: null,
      mouseX: 640, mouseY: 360,
    };
    this.pendingBombs = [];
    this.pendingLink = null; // first body clicked for spring / pin tools
    this.grabbed = null;
    this.countedSmash = new Set();
    this.pitWarned = false;
    this.world.onImpact = (strength, x, y) => {
      this.audio.thud(strength);
      if (strength > 0.5) spawnDust(this.state.particles, x, y, 5, strength);
    };
    this.loadScene("tower");
    attachInput(canvas, this);
  }

  loadScene(sceneId) {
    this.state.sceneId = sceneId;
    this.state.challenge = buildScene(this.world, sceneId);
    this.state.won = false;
    this.state.driveOn = false;
    this.state.running = false;
    this.pendingBombs = [];
    this.pendingLink = null;
    this.grabbed = null;
    this.countedSmash = new Set();
    this.pitWarned = false;
    this.world.gravityScale = this.state.gravityFlipped ? -1 : 1;
    this.updatePartsCount();
  }

  switchScene(sceneId) {
    this.audio.click();
    this.loadScene(sceneId);
    this.showBanner(this.state.challenge.name, this.state.challenge.objective, "#ffd94d", 2.2);
  }

  resetScene() {
    this.audio.click();
    this.loadScene(this.state.sceneId);
    this.showBanner("SCENE RESET", "Fresh parts, fresh mistakes.", "#9fb2c8", 1.2);
  }

  startFromTitle() {
    this.state.mode = "play";
    this.audio.click();
    this.showBanner(this.state.challenge.name, this.state.challenge.objective, "#ffd94d", 2.6);
  }

  togglePlay() {
    this.state.running = !this.state.running;
    this.audio.click();
  }

  toggleDrive() {
    if (this.state.sceneId !== "bridge" || !this.state.challenge.car) return;
    this.state.driveOn = !this.state.driveOn;
    this.audio.click();
    const car = this.state.challenge.car;
    this.world.motors = [];
    if (this.state.driveOn) {
      this.state.running = true;
      for (const wheel of car.wheels) {
        this.world.motors.push({ body: wheel, targetVa: 11, torque: 26 });
        wake(wheel);
      }
      wake(car.chassis);
    }
  }

  toggleGravity() {
    this.state.gravityFlipped = !this.state.gravityFlipped;
    this.world.gravityScale = this.state.gravityFlipped ? -1 : 1;
    for (const b of this.world.bodies) wake(b);
    this.audio.spring();
  }

  toggleSlowmo() {
    this.state.slowmo = !this.state.slowmo;
    this.audio.click();
  }

  selectTool(id) {
    this.state.tool = id;
    this.pendingLink = null;
    this.audio.click();
  }

  selectMaterial(id) {
    this.state.material = id;
    this.audio.click();
  }

  cycleMaterial() {
    const ids = ["wood", "steel", "rubber", "ice"];
    const next = ids[(ids.indexOf(this.state.material) + 1) % ids.length];
    this.selectMaterial(next);
  }

  updatePartsCount() {
    this.state.partsCount = this.world.bodies.filter((b) => !b.isStatic).length;
  }

  showBanner(text, sub, color, seconds) {
    this.state.banner = { text, sub, color, until: this.state.time + seconds, alpha: 1 };
  }

  addFloater(x, y, text, color) {
    this.state.floaters.push({ x, y, text, color, age: 0, life: 1.4 });
  }

  addScore(points, x, y, label) {
    this.state.score += points;
    this.addFloater(x, y, `${label} +${points}`, "#ffd94d");
  }

  // ---------- spawning ----------

  spawnBox(x, y, w, h, angle) {
    const b = makeBox(x, y, Math.max(14, w), Math.max(12, h), this.state.material, { angle: angle || 0 });
    this.world.addBody(b);
    this.audio.place();
    this.updatePartsCount();
    return b;
  }

  spawnCircle(x, y, r) {
    const b = makeCircle(x, y, r, this.state.material);
    this.world.addBody(b);
    this.audio.place();
    this.updatePartsCount();
    return b;
  }

  spawnCarAtMouse() {
    buildCar(this.world, this.state.mouseX, this.state.mouseY - 30);
    this.audio.place();
    this.updatePartsCount();
  }

  bombAtMouse() {
    this.plantBomb(this.state.mouseX, this.state.mouseY);
  }

  plantBomb(x, y) {
    this.pendingBombs.push({ x, y, fuse: 0.85 });
    this.audio.click();
  }

  explodeBomb(bomb) {
    this.world.blast(bomb.x, bomb.y, 240, 620);
    spawnExplosion(this.state.particles, bomb.x, bomb.y);
    this.audio.boom();
    this.addScore(25, bomb.x, bomb.y - 30, "BOOM");
  }

  bodyAt(x, y) {
    // Topmost (last drawn) dynamic body under the point wins.
    for (let i = this.world.bodies.length - 1; i >= 0; i--) {
      const b = this.world.bodies[i];
      if (pointInBody(b, x, y)) return b;
    }
    return null;
  }

  // ---------- pointer handling in the yard ----------

  pointerDown(x, y) {
    const tool = this.state.tool;
    if (tool === "beam" || tool === "block") {
      this.state.drag = { tool, startX: x, startY: y, ghost: null };
    } else if (tool === "ball") {
      this.spawnCircle(x, y, 20);
    } else if (tool === "wheel") {
      const b = this.spawnCircle(x, y, 23);
      b.label = "WHEEL";
    } else if (tool === "bomb") {
      this.plantBomb(x, y);
    } else if (tool === "erase") {
      const b = this.bodyAt(x, y);
      if (b && !b.isStatic) {
        spawnDust(this.state.particles, b.x, b.y, 10, 0.7);
        this.world.removeBody(b);
        this.updatePartsCount();
        this.audio.click();
      }
    } else if (tool === "grab") {
      const b = this.bodyAt(x, y);
      if (b && !b.isStatic) {
        wake(b);
        this.grabbed = { body: b, lastX: x, lastY: y, vx: 0, vy: 0 };
      }
    } else if (tool === "spring" || tool === "pin") {
      const b = this.bodyAt(x, y);
      if (!this.pendingLink) {
        if (b) { this.pendingLink = { body: b, x, y, tool }; this.audio.click(); }
      } else {
        const first = this.pendingLink;
        if (tool === "spring" && b && b !== first.body) {
          const rest = Math.hypot(b.x - first.body.x, b.y - first.body.y);
          this.world.addSpring(first.body, b, rest, 700);
          this.audio.spring();
        } else if (tool === "pin") {
          if (b && b !== first.body) this.world.addPin(first.body, b, x, y);
          else this.world.addPin(first.body, null, first.x, first.y);
          this.audio.place();
        }
        this.pendingLink = null;
      }
    }
  }

  pointerMove(x, y) {
    const drag = this.state.drag;
    if (this.grabbed) {
      this.grabbed.vx = (x - this.grabbed.lastX) * 30;
      this.grabbed.vy = (y - this.grabbed.lastY) * 30;
      this.grabbed.lastX = x; this.grabbed.lastY = y;
      return;
    }
    if (!drag) return;
    const dx = x - drag.startX, dy = y - drag.startY;
    if (drag.tool === "beam") {
      const len = Math.max(24, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      drag.ghost = {
        shape: "box",
        x: drag.startX + Math.cos(angle) * len / 2,
        y: drag.startY + Math.sin(angle) * len / 2,
        w: len, h: 16, angle,
      };
      drag.aimX = x; drag.aimY = y;
    } else {
      drag.ghost = {
        shape: "box",
        x: drag.startX + dx / 2, y: drag.startY + dy / 2,
        w: Math.max(16, Math.abs(dx)), h: Math.max(14, Math.abs(dy)), angle: 0,
      };
    }
  }

  pointerUp(x, y) {
    if (this.grabbed) {
      const b = this.grabbed.body;
      b.vx = Math.max(-900, Math.min(900, this.grabbed.vx));
      b.vy = Math.max(-900, Math.min(900, this.grabbed.vy));
      this.grabbed = null;
      return;
    }
    const drag = this.state.drag;
    if (!drag) return;
    this.state.drag = null;
    if (!drag.ghost) {
      // A plain click with the block tool drops a standard crate.
      if (drag.tool === "block") this.spawnBox(x, y, 46, 46, 0);
      else if (drag.tool === "beam") this.spawnBox(x, y, 150, 16, 0);
      return;
    }
    const g = drag.ghost;
    this.spawnBox(g.x, g.y, g.w, g.h, g.angle || 0);
  }

  // ---------- per-frame update ----------

  update(dt) {
    this.state.time += dt;
    const scale = this.state.slowmo ? 0.35 : 1;
    if (this.state.running) {
      if (this.grabbed) {
        const b = this.grabbed.body;
        wake(b);
        b.vx = (this.state.mouseX - b.x) * 9;
        b.vy = (this.state.mouseY - b.y) * 9 - 200 * dt;
      }
      this.world.step(dt * scale);
      this.checkChallenge();
    }
    for (let i = this.pendingBombs.length - 1; i >= 0; i--) {
      const bomb = this.pendingBombs[i];
      bomb.fuse -= dt;
      if (bomb.fuse <= 0) {
        this.pendingBombs.splice(i, 1);
        this.explodeBomb(bomb);
      }
    }
    updateParticles(this.state.particles, dt);
    for (const f of this.state.floaters) { f.age += dt; f.y -= 34 * dt; }
    this.state.floaters = this.state.floaters.filter((f) => f.age < f.life);
    if (this.state.banner && this.state.time > this.state.banner.until) this.state.banner = null;
    this.updatePartsCount();
  }

  checkChallenge() {
    const ch = this.state.challenge;
    if (!ch) return;
    if (!this.state.won && ch.kind === "star-in-goal" && ch.star && ch.goal) {
      const s = ch.star, g = ch.goal;
      if (s.x > g.x && s.x < g.x + g.w && s.y > g.y - 10 && s.y < g.y + g.h + 26) {
        this.winChallenge("STAR DELIVERED!", "+1000 — the crate is home. The yard goes wild!");
      }
    } else if (!this.state.won && ch.kind === "car-at-goal" && ch.car) {
      const c = ch.car.chassis;
      if (c.x > ch.goalX && c.y < GROUND_Y - 10) {
        this.winChallenge("BRIDGE RUN CLEARED!", "+1000 — your bridge held. Engineering!");
      } else if (c.y > 700 && !this.pitWarned) {
        this.pitWarned = true;
        this.audio.lose();
        this.showBanner("DOWN THE PIT!", "The car is lost. Press R and build a stronger bridge.", "#ff5d5d", 2.4);
      }
    } else if (ch.kind === "smash-count") {
      const n = this.countSmash();
      if (!this.state.won && n >= ch.smashTarget) {
        this.winChallenge("PYRAMID SMASHED!", `+${n * 100} — total demolition. Beautiful work.`);
      }
    }
  }

  countSmash() {
    const ch = this.state.challenge;
    if (!ch || !ch.onShelf) return 0;
    let n = 0;
    for (const b of ch.onShelf) {
      const moved = Math.hypot(b.x - b.homeX, b.y - b.homeY);
      if (moved > 78 || b.y > 500) {
        n++;
        if (!this.countedSmash.has(b.id)) {
          this.countedSmash.add(b.id);
          this.addScore(100, b.x, b.y - 26, "SMASH");
        }
      }
    }
    return n;
  }

  winChallenge(title, sub) {
    this.state.won = true;
    this.state.score += 1000;
    this.audio.win();
    const ch = this.state.challenge;
    const gx = ch.goal ? ch.goal.x + ch.goal.w / 2 : 640;
    spawnConfetti(this.state.particles, gx, 320);
    this.showBanner("★ " + title + " ★", sub, "#57d977", 4);
  }

  draw() {
    drawWorld(ctx, this.world, this.state);
    // Pending bombs blink on top of the world.
    for (const bomb of this.pendingBombs) {
      const blink = Math.sin(this.state.time * 26) > 0;
      ctx.fillStyle = "#232837";
      ctx.beginPath(); ctx.arc(bomb.x, bomb.y, 17, 0, 7); ctx.fill();
      ctx.strokeStyle = blink ? "#ff5d5d" : "#ffd94d";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bomb.x, bomb.y, 20, 0, 7); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(bomb.fuse.toFixed(1), bomb.x, bomb.y + 5);
      ctx.textAlign = "left";
    }
    // A pending spring/pin link trails the mouse.
    if (this.pendingLink) {
      ctx.strokeStyle = "#ffd94d";
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(this.pendingLink.body.x, this.pendingLink.body.y);
      ctx.lineTo(this.state.mouseX, this.state.mouseY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawInterface(ctx, this.state, this.world);
  }
}

const game = new CrashworksGame();
window.__crashworks = game;

// Screenshot staging: ?shot=title|build|collapse|delivered
const shotName = new URLSearchParams(window.location.search).get("shot");
if (shotName) setupShot(game, shotName);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
