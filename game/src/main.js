// CrashworksGame: owns the scene, the world, the score and the loop.
// Played with mouse + keyboard; ?shot= stages a fixed screenshot instead
// of starting the loop (see shots.js).
import { createScene, SCENE_ORDER, buildCar, GROUND_Y } from './scenes.js';
import { renderGame } from './render.js';
import { drawHUD } from './hud.js';
import { Input } from './input.js';
import { SoundKit } from './audio.js';
import { setupShot } from './shots.js';
import { materialById } from './materials.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CONFETTI_COLORS = ['#ffd23e', '#ff5d5d', '#5db8ff', '#7dff8a', '#ff9de2', '#ffffff'];

export class CrashworksGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'title';
    this.sceneName = 'tower';
    this.scene = null;
    this.world = null;
    this.running = false;
    this.tool = 'beam';
    this.material = 'wood';
    this.score = 0;
    this.parts = 0;
    this.won = false;
    this.winText = '';
    this.bannerUntil = 0;
    this.warningUntil = 0;
    this.driveOn = false;
    this.slowmo = false;
    this.gravityFlipped = false;
    this.particles = [];
    this.floaters = [];
    this.bombs = [];
    this.dragGhost = null;
    this.grabTarget = null;
    this.time = 0;
    this.lastTs = 0;
    this.rng = Math.random;
    this.sfx = new SoundKit();
    this.scoredCrates = new Set();
    this.input = new Input(this, canvas);
    this.loadScene('tower');
  }

  get worldBodies() { return this.world.bodies; }

  loadScene(name) {
    this.sceneName = name;
    this.scene = createScene(name);
    this.world = this.scene.world;
    this.score = 0;
    this.parts = 0;
    this.won = false;
    this.winText = '';
    this.bannerUntil = 0;
    this.warningUntil = 0;
    this.driveOn = false;
    this.particles = [];
    this.floaters = [];
    this.bombs = [];
    this.dragGhost = null;
    this.grabTarget = null;
    this.scoredCrates = new Set();
    this.mode = 'title';
    this.running = false;
  }

  switchScene(name) {
    if (!SCENE_ORDER.includes(name)) return;
    this.loadScene(name);
    this.mode = 'play';
    this.running = true;
    this.sfx.click();
  }

  resetScene() {
    const name = this.sceneName;
    const keepScore = false;
    this.loadScene(name);
    if (keepScore) { /* scores reset with the yard by design */ }
    this.mode = 'play';
    this.running = true;
    this.sfx.click();
  }

  startGame() {
    this.mode = 'play';
    this.running = true;
    this.sfx.resume();
    this.sfx.click();
  }

  togglePlay() { this.running = !this.running; this.sfx.click(); }
  toggleDrive() {
    this.driveOn = !this.driveOn;
    this.setMotors(this.driveOn ? 7 : 0);
    this.sfx.click();
  }
  toggleGravity() {
    this.gravityFlipped = !this.gravityFlipped;
    this.world.gravity = this.gravityFlipped ? -1500 : 1500;
    for (const b of this.world.bodies) this.world.wake(b);
    this.sfx.click();
  }
  toggleSlowmo() { this.slowmo = !this.slowmo; this.sfx.click(); }

  setMotors(target) {
    for (const motor of this.world.motors) motor.target = target;
  }

  setTool(tool) { this.tool = tool; this.input.linkFirst = null; this.sfx.click(); }
  setMaterial(id) { this.material = id; this.sfx.click(); }
  cycleMaterial() {
    const ids = ['wood', 'steel', 'rubber', 'ice'];
    const i = ids.indexOf(this.material);
    this.setMaterial(ids[(i + 1) % ids.length]);
  }

  addBody(body) {
    this.world.addBody(body);
    this.parts++;
    return body;
  }

  removeBody(body) {
    this.world.removeBody(body);
    this.parts = Math.max(0, this.parts - 1);
  }

  spawnCar(x, y) {
    const car = buildCar(this.world, x, y);
    this.parts += 4;
    this.sfx.place();
    return car;
  }

  plantBomb(x, y) {
    this.bombs.push({ x, y, fuse: 0.85, maxFuse: 0.85 });
    this.sfx.click();
  }

  updateGhost(drag) {
    const dx = drag.x - drag.x0, dy = drag.y - drag.y0;
    const dist = Math.hypot(dx, dy);
    if (drag.tool === 'beam') {
      const len = Math.max(40, Math.min(420, dist < 12 ? 190 : dist));
      this.dragGhost = {
        x: (drag.x0 + drag.x) / 2, y: (drag.y0 + drag.y) / 2,
        angle: dist < 12 ? 0 : Math.atan2(dy, dx),
        w: len, h: 20, mat: materialById(this.material),
      };
    } else if (drag.tool === 'block') {
      const w = Math.max(24, Math.min(320, Math.abs(dx) < 12 ? 60 : Math.abs(dx)));
      const h = Math.max(24, Math.min(320, Math.abs(dy) < 12 ? 60 : Math.abs(dy)));
      this.dragGhost = {
        x: (drag.x0 + drag.x) / 2, y: (drag.y0 + drag.y) / 2,
        angle: 0, w, h, mat: materialById(this.material),
      };
    } else {
      this.dragGhost = null;
    }
  }

  clearGhost() { this.dragGhost = null; }

  dragBody(body, x, y) {
    this.grabTarget = { body, x, y };
    this.world.wake(body);
  }

  // -- effects ---------------------------------------------------------------

  addFloater(x, y, text, color, size) {
    this.floaters.push({ x, y, text, color: color || '#ffd23e', size: size || 26, life: 1.6, maxLife: 1.6 });
  }

  spawnExplosion(x, y, radius) {
    this.particles.push({ kind: 'ring', x, y, size: radius * 0.4, life: 0.5, maxLife: 0.5 });
    for (let i = 0; i < 26; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 120 + this.rng() * 420;
      this.particles.push({
        kind: 'dust', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160,
        size: 3 + this.rng() * 6,
        color: i % 3 === 0 ? '#8a8f98' : (i % 3 === 1 ? '#ffb347' : '#5d5d66'),
        life: 0.7 + this.rng() * 0.6, maxLife: 1.3,
      });
    }
    for (let i = 0; i < 10; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 60 + this.rng() * 160;
      this.particles.push({
        kind: 'smoke', x: x + (this.rng() - 0.5) * 60, y: y + (this.rng() - 0.5) * 40,
        vx: Math.cos(a) * sp, vy: -40 - this.rng() * 60,
        size: 10 + this.rng() * 14, color: 'rgba(200,200,205,0.5)',
        life: 1.2 + this.rng() * 0.8, maxLife: 2,
      });
    }
  }

  spawnConfetti() {
    for (let i = 0; i < 90; i++) {
      this.particles.push({
        kind: 'confetti',
        x: 80 + this.rng() * 1120, y: -20 - this.rng() * 160,
        vx: (this.rng() - 0.5) * 90, vy: 90 + this.rng() * 160,
        size: 5, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rot: this.rng() * Math.PI, life: 2.4 + this.rng(), maxLife: 3.4,
      });
    }
  }

  // -- challenges --------------------------------------------------------------

  checkChallenges() {
    if (this.won) return;
    const scene = this.scene;
    const goal = scene.goal;
    // Star into the goal pad.
    if (scene.star) {
      const s = scene.star;
      if (s.x > goal.x && s.x < goal.x + goal.w && s.y > goal.y - 26 && s.y < goal.y + 30) {
        this.win('STAR DELIVERED!');
        return;
      }
    }
    // Bridge: the car has to cross the pit into the goal.
    if (scene.name === 'bridge' && scene.car) {
      const chassis = scene.car.chassis;
      if (chassis.x > scene.goalX + 40) {
        this.win('BRIDGE RUN COMPLETE!');
        return;
      }
      if (chassis.y > 680 && chassis.x > 540 && chassis.x < 940) {
        this.warningUntil = this.time + 2;
      }
    }
    // Smash: crates knocked 78px+ from home score +100 each.
    if (scene.name === 'smash' && scene.crates) {
      let count = 0;
      for (const crate of scene.crates) {
        if (this.scoredCrates.has(crate.id)) { count++; continue; }
        const moved = Math.hypot(crate.x - crate.homeX, crate.y - crate.homeY);
        if (moved > 78) {
          this.scoredCrates.add(crate.id);
          this.score += 100;
          count++;
          this.addFloater(crate.x, crate.y - 30, '+100', '#7dff8a', 24);
          this.sfx.place();
        }
      }
      if (count >= scene.smashTarget) {
        this.win('PYRAMID SMASHED!');
      }
    }
  }

  win(text) {
    if (this.won) return;
    this.won = true;
    this.winText = text;
    this.score += 1000;
    this.bannerUntil = this.time + 9999;
    this.spawnConfetti();
    this.sfx.win();
  }

  // -- loop --------------------------------------------------------------------

  step(dt) {
    // Fused bombs tick down and blow.
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bomb = this.bombs[i];
      bomb.fuse -= dt;
      if (bomb.fuse <= 0) {
        this.bombs.splice(i, 1);
        this.world.blast(bomb.x, bomb.y, 260, 640, this.rng);
        this.spawnExplosion(bomb.x, bomb.y, 260);
        this.addFloater(bomb.x, bomb.y - 40, 'BOOM +25', '#ff9d5d', 26);
        this.score += 25;
        this.sfx.boom();
      }
    }
    // Grabbed body follows the pointer on a stiff spring.
    if (this.grabTarget) {
      const { body, x, y } = this.grabTarget;
      if (!this.world.bodies.includes(body)) {
        this.grabTarget = null;
      } else {
        const k = 14;
        body.vx = Math.max(-900, Math.min(900, (x - body.x) * k));
        body.vy = Math.max(-900, Math.min(900, (y - body.y) * k));
        body.va *= 0.9;
      }
    }
    this.world.step(dt);
    // Decay hit flashes.
    for (const b of this.world.bodies) {
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3);
    }
    this.checkChallenges();
    // Particles and floaters age.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'dust' || p.kind === 'confetti') p.vy += 500 * dt;
      if (p.kind === 'smoke') p.vy -= 30 * dt;
      if (p.kind === 'confetti') p.rot += dt * 6;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
  }

  frame(ts) {
    const dtRaw = Math.min(0.033, Math.max(0.0001, (ts - this.lastTs) / 1000 || 0.016));
    this.lastTs = ts;
    const dt = this.slowmo ? dtRaw * 0.35 : dtRaw;
    this.time += dtRaw;
    if (this.running && this.mode === 'play') this.step(dt);
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1280, 720);
    renderGame(ctx, this);
    // Fused bombs blink over the world.
    for (const bomb of this.bombs) {
      const blink = Math.sin(this.time * 22) > 0;
      ctx.fillStyle = blink ? '#ff3b30' : '#2b2b2e';
      ctx.beginPath();
      ctx.arc(bomb.x, bomb.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(Math.max(0, bomb.fuse).toFixed(1), bomb.x, bomb.y + 4);
    }
    // First-click hint for spring/pin linking.
    if (this.input.linkFirst) {
      const b = this.input.linkFirst;
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(b.x, b.y, (b.r || Math.max(b.w, b.h) / 2) + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawHUD(ctx, this);
  }

  start() {
    this.lastTs = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
}

// Boot: a ?shot= URL stages one fixed screenshot and renders it once;
// otherwise the game starts in title mode behind the loop.
export function boot() {
  const canvas = document.getElementById('game-canvas');
  const game = new CrashworksGame(canvas);
  window.__crashworks = game;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const seed = params.get('seed') || '1';
    let hash = 0;
    for (const ch of shot + seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    game.rng = mulberry32(hash);
    game.time = 0.5;
    setupShot(game, shot);
    game.render();
    return game;
  }
  game.start();
  return game;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}
