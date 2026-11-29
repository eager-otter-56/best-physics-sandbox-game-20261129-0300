// input.js — mouse and keyboard routing. Clicks on the toolbar, scene
// tabs and control buttons are handled here; everything else in the yard
// is forwarded to the game's pointer handlers with canvas coordinates.

import {
  TOOLS, toolRect, materialRect, sceneTabRect, playButtonRect,
  resetButtonRect, driveButtonRect, gravityButtonRect, slowButtonRect,
  pointInRect,
} from "./hud.js";
import { BUILD_MATERIAL_IDS } from "./materials.js";

const SCENE_IDS = ["tower", "bridge", "smash", "free"];

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

export function attachInput(canvas, game) {
  canvas.addEventListener("pointerdown", (event) => {
    const p = canvasPoint(canvas, event);
    game.audio.unlock();
    if (game.state.mode === "title") { game.startFromTitle(); return; }
    if (routeUiClick(p, game)) return;
    game.pointerDown(p.x, p.y);
  });
  canvas.addEventListener("pointermove", (event) => {
    const p = canvasPoint(canvas, event);
    game.state.mouseX = p.x; game.state.mouseY = p.y;
    game.pointerMove(p.x, p.y);
  });
  window.addEventListener("pointerup", (event) => {
    const p = canvasPoint(canvas, event);
    game.pointerUp(p.x, p.y);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    game.audio.unlock();
    const k = event.key.toLowerCase();
    if (k === " ") { event.preventDefault(); game.togglePlay(); return; }
    const toolIndex = parseInt(k, 10);
    if (toolIndex >= 1 && toolIndex <= TOOLS.length) {
      game.selectTool(TOOLS[toolIndex - 1].id); return;
    }
    if (k === "b") game.bombAtMouse();
    else if (k === "c") game.spawnCarAtMouse();
    else if (k === "g") game.toggleGravity();
    else if (k === "r") game.resetScene();
    else if (k === "d") game.toggleDrive();
    else if (k === "m") game.cycleMaterial();
  });
}

function routeUiClick(p, game) {
  for (let i = 0; i < TOOLS.length; i++) {
    if (pointInRect(p.x, p.y, toolRect(i))) { game.selectTool(TOOLS[i].id); return true; }
  }
  for (let i = 0; i < BUILD_MATERIAL_IDS.length; i++) {
    if (pointInRect(p.x, p.y, materialRect(i))) { game.selectMaterial(BUILD_MATERIAL_IDS[i]); return true; }
  }
  for (let i = 0; i < SCENE_IDS.length; i++) {
    if (pointInRect(p.x, p.y, sceneTabRect(i))) { game.switchScene(SCENE_IDS[i]); return true; }
  }
  if (pointInRect(p.x, p.y, playButtonRect())) { game.togglePlay(); return true; }
  if (pointInRect(p.x, p.y, resetButtonRect())) { game.resetScene(); return true; }
  if (pointInRect(p.x, p.y, driveButtonRect())) { game.toggleDrive(); return true; }
  if (pointInRect(p.x, p.y, gravityButtonRect())) { game.toggleGravity(); return true; }
  if (pointInRect(p.x, p.y, slowButtonRect())) { game.toggleSlowmo(); return true; }
  return false;
}
