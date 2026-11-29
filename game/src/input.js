// Input: pointer routing (toolbar, tabs, buttons, then the yard), keyboard
// shortcuts, and the drag state machine for building (beam = angled plank
// from the drag vector, block = drag-sized box, click without drag drops a
// standard part). Spring/pin link with two clicks; grab drags bodies;
// bombs are fused and blink before they blow.
import { makeBox, makeCircle, pointInBody } from './bodies.js';
import { materialById, BUILD_MATERIAL_IDS } from './materials.js';
import {
  TOOLS, LAYOUT, toolRect, materialRect, sceneTabRect,
  playButtonRect, resetButtonRect, driveButtonRect, gravityButtonRect,
  slowButtonRect, carButtonRect, pointInRect,
} from './hud.js';
import { buildCar } from './scenes.js';

export class Input {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.drag = null;       // {tool, x0, y0, x, y}
    this.linkFirst = null;  // first body for spring/pin linking
    this.grabbed = null;
    this.attach(canvas);
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (e) => this.onKey(e));
    }
  }

  canvasPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (1280 / rect.width),
      y: (e.clientY - rect.top) * (720 / rect.height),
    };
  }

  attach(canvas) {
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  onKey(e) {
    const game = this.game;
    if (e.key === ' ') { game.togglePlay(); e.preventDefault(); return; }
    if (e.key === 'r' || e.key === 'R') { game.resetScene(); return; }
    if (e.key === 'd' || e.key === 'D') { game.toggleDrive(); return; }
    if (e.key === 'g' || e.key === 'G') { game.toggleGravity(); return; }
    if (e.key === 'c' || e.key === 'C') { game.spawnCar(640, 560); return; }
    if (e.key === 'b' || e.key === 'B') { game.setTool('bomb'); return; }
    if (e.key === 'm' || e.key === 'M') { game.cycleMaterial(); return; }
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) game.setTool(tool.id);
  }

  // Returns true when the click landed on chrome, not the yard.
  routeUI(p) {
    const game = this.game;
    if (pointInRect(p.x, p.y, LAYOUT.topBar)) {
      for (let i = 0; i < 4; i++) {
        if (pointInRect(p.x, p.y, sceneTabRect(i))) {
          game.switchScene(['tower', 'bridge', 'smash', 'free'][i]);
          return true;
        }
      }
      return true;
    }
    if (pointInRect(p.x, p.y, LAYOUT.toolbar)) {
      for (let i = 0; i < TOOLS.length; i++) {
        if (pointInRect(p.x, p.y, toolRect(i))) { game.setTool(TOOLS[i].id); return true; }
      }
      for (let i = 0; i < BUILD_MATERIAL_IDS.length; i++) {
        if (pointInRect(p.x, p.y, materialRect(i))) { game.setMaterial(BUILD_MATERIAL_IDS[i]); return true; }
      }
      return true;
    }
    if (pointInRect(p.x, p.y, playButtonRect())) { game.togglePlay(); return true; }
    if (pointInRect(p.x, p.y, resetButtonRect())) { game.resetScene(); return true; }
    if (pointInRect(p.x, p.y, driveButtonRect())) { game.toggleDrive(); return true; }
    if (pointInRect(p.x, p.y, gravityButtonRect())) { game.toggleGravity(); return true; }
    if (pointInRect(p.x, p.y, slowButtonRect())) { game.toggleSlowmo(); return true; }
    if (pointInRect(p.x, p.y, carButtonRect())) { game.spawnCar(640, 560); return true; }
    return false;
  }

  bodyAt(p) {
    const bodies = this.game.world.bodies;
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (!b.static && pointInBody(b, p.x, p.y)) return b;
    }
    return null;
  }

  onDown(e) {
    const game = this.game;
    const p = this.canvasPos(e);
    if (game.mode === 'title') { game.startGame(); return; }
    if (this.routeUI(p)) return;
    const tool = game.tool;
    if (tool === 'grab') {
      this.grabbed = this.bodyAt(p);
      if (this.grabbed) this.game.world.wake(this.grabbed);
      return;
    }
    if (tool === 'erase') {
      const b = this.bodyAt(p);
      if (b && !b.star) { game.removeBody(b); game.sfx.erase(); }
      return;
    }
    if (tool === 'bomb') {
      game.plantBomb(p.x, p.y);
      return;
    }
    if (tool === 'spring' || tool === 'pin') {
      const b = this.bodyAt(p);
      if (!b) { this.linkFirst = null; return; }
      if (!this.linkFirst) { this.linkFirst = b; game.sfx.click(); return; }
      if (this.linkFirst === b) { this.linkFirst = null; return; }
      if (tool === 'spring') {
        game.world.addSpring(this.linkFirst, 0, 0, b, 0, 0, 120, 500, 4);
        game.sfx.spring();
      } else {
        game.world.addPin(this.linkFirst, 0, 0, b, 0, 0);
        game.sfx.place();
      }
      game.parts++;
      this.linkFirst = null;
      return;
    }
    // beam / block start a drag; ball / wheel drop on click.
    this.drag = { tool, x0: p.x, y0: p.y, x: p.x, y: p.y };
  }

  onMove(e) {
    const game = this.game;
    const p = this.canvasPos(e);
    if (this.grabbed) {
      game.dragBody(this.grabbed, p.x, p.y);
      return;
    }
    if (this.drag) {
      this.drag.x = p.x;
      this.drag.y = p.y;
      game.updateGhost(this.drag);
    }
  }

  onUp(e) {
    const game = this.game;
    const p = this.canvasPos(e);
    if (this.grabbed) { this.grabbed = null; return; }
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    game.clearGhost();
    const dx = p.x - d.x0, dy = p.y - d.y0;
    const dist = Math.hypot(dx, dy);
    const mat = materialById(game.material);
    if (d.tool === 'beam') {
      const len = Math.max(40, Math.min(420, dist < 12 ? 190 : dist));
      const angle = dist < 12 ? 0 : Math.atan2(dy, dx);
      const cx = (d.x0 + p.x) / 2, cy = (d.y0 + p.y) / 2;
      const beam = makeBox(cx, cy, len, 20, game.material, { angle });
      game.addBody(beam);
      game.sfx.place();
    } else if (d.tool === 'block') {
      const w = Math.max(24, Math.min(320, Math.abs(dx) < 12 ? 60 : Math.abs(dx)));
      const h = Math.max(24, Math.min(320, Math.abs(dy) < 12 ? 60 : Math.abs(dy)));
      const box = makeBox((d.x0 + p.x) / 2, (d.y0 + p.y) / 2, w, h, game.material);
      game.addBody(box);
      game.sfx.place();
    } else if (d.tool === 'ball') {
      const ball = makeCircle(p.x, p.y, 24, game.material);
      game.addBody(ball);
      game.sfx.place();
    } else if (d.tool === 'wheel') {
      const wheel = makeCircle(p.x, p.y, 26, 'rubber', { isWheel: true });
      game.addBody(wheel);
      game.sfx.place();
    }
    void mat;
  }
}
