// hud.js — everything bolted around the yard: the build toolbar with its
// spawn tools and material swatches, the top bar with scene tabs and the
// score, the objective strip, the title screen and the win banner.
// Layout rectangles are exported so input.js can hit-test the same boxes.

export const TOOLS = [
  { id: "beam", label: "BEAM", key: "1" },
  { id: "block", label: "BLOCK", key: "2" },
  { id: "ball", label: "BALL", key: "3" },
  { id: "wheel", label: "WHEEL", key: "4" },
  { id: "spring", label: "SPRING", key: "5" },
  { id: "pin", label: "PIN", key: "6" },
  { id: "bomb", label: "BOMB", key: "7" },
  { id: "grab", label: "GRAB", key: "8" },
  { id: "erase", label: "ERASE", key: "9" },
];

export const TOOLBAR_X = 8;
export const TOOLBAR_W = 100;
export const TOOL_Y0 = 118;
export const TOOL_H = 40;
export const TOOL_GAP = 5;

export function toolRect(i) {
  return { x: TOOLBAR_X, y: TOOL_Y0 + i * (TOOL_H + TOOL_GAP), w: TOOLBAR_W, h: TOOL_H };
}
export function materialRect(i) {
  const y = TOOL_Y0 + TOOLS.length * (TOOL_H + TOOL_GAP) + 16;
  return { x: TOOLBAR_X + (i % 2) * 51, y: y + Math.floor(i / 2) * 30, w: 49, h: 27 };
}
export function materialLabelY() {
  return TOOL_Y0 + TOOLS.length * (TOOL_H + TOOL_GAP) + 8;
}
export function sceneTabRect(i) {
  return { x: 356 + i * 118, y: 10, w: 112, h: 32 };
}
export function playButtonRect() { return { x: 1096, y: 58, w: 176, h: 44 }; }
export function resetButtonRect() { return { x: 1096, y: 108, w: 84, h: 34 }; }
export function driveButtonRect() { return { x: 1188, y: 108, w: 84, h: 34 }; }
export function gravityButtonRect() { return { x: 1096, y: 148, w: 84, h: 34 }; }
export function slowButtonRect() { return { x: 1188, y: 148, w: 84, h: 34 }; }

export function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function drawInterface(ctx, state, world) {
  drawTopBar(ctx, state);
  drawToolbar(ctx, state);
  drawControlButtons(ctx, state);
  drawObjectiveStrip(ctx, state);
  if (state.drag && state.drag.ghost) drawGhost(ctx, state);
  if (state.mode === "title") drawTitleScreen(ctx, state);
  if (state.banner) drawBanner(ctx, state);
}

function panel(ctx, x, y, w, h, fill, edge) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill(); ctx.stroke();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(16, 22, 38, 0.92)";
  ctx.fillRect(0, 0, 1280, 52);
  ctx.fillStyle = "#f2a65a";
  ctx.font = "bold 21px Trebuchet MS, sans-serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("⚙ TOPPLE & TORQUE", 14, 27);
  ctx.fillStyle = "#9fb2c8";
  ctx.font = "12px Trebuchet MS, sans-serif";
  ctx.fillText("CRASHWORKS YARD", 16, 44);
  // Scene tabs.
  const names = ["⚑ TOWER", "⚑ BRIDGE", "⚑ SMASH", "FREE YARD"];
  const ids = ["tower", "bridge", "smash", "free"];
  for (let i = 0; i < 4; i++) {
    const r = sceneTabRect(i);
    const active = state.sceneId === ids[i];
    ctx.fillStyle = active ? "#f2a65a" : "#2b3a5c";
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = active ? "#ffe1a8" : "#4a5f8a"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = active ? "#1d2740" : "#dbe6f5";
    ctx.font = "bold 13px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(names[i], r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
  // Score block.
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 24px Trebuchet MS, sans-serif";
  ctx.fillText(String(state.score).padStart(6, "0"), 1266, 22);
  ctx.fillStyle = "#9fb2c8";
  ctx.font = "12px Trebuchet MS, sans-serif";
  ctx.fillText(`SCORE · PARTS ${state.partsCount} · ${state.running ? "● RUNNING" : "❚❚ PAUSED"}`, 1266, 41);
  ctx.textAlign = "left";
}

function drawToolbar(ctx, state) {
  panel(ctx, 4, 58, 108, 618, "rgba(16, 22, 38, 0.88)", "#46587a");
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("— BUILD —", 58, 76);
  ctx.fillStyle = "#9fb2c8";
  ctx.font = "11px Trebuchet MS, sans-serif";
  ctx.fillText("spawn tools", 58, 94);
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    const active = state.tool === TOOLS[i].id;
    ctx.fillStyle = active ? "#f2a65a" : "#2b3a5c";
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = active ? "#ffe1a8" : "#4a5f8a"; ctx.lineWidth = 2; ctx.stroke();
    drawToolIcon(ctx, TOOLS[i].id, r.x + 22, r.y + r.h / 2);
    ctx.fillStyle = active ? "#1d2740" : "#dbe6f5";
    ctx.font = "bold 12px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(TOOLS[i].label, r.x + 40, r.y + r.h / 2 + 1);
    ctx.fillStyle = active ? "#7a4d12" : "#7186ab";
    ctx.font = "10px Trebuchet MS, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(TOOLS[i].key, r.x + r.w - 5, r.y + 11);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 12px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MATERIAL", 58, materialLabelY());
  const mats = [
    { id: "wood", fill: "#c98d4b" }, { id: "steel", fill: "#9fb2c8" },
    { id: "rubber", fill: "#3d4457" }, { id: "ice", fill: "#bfe8f7" },
  ];
  for (let i = 0; i < 4; i++) {
    const r = materialRect(i);
    const active = state.material === mats[i].id;
    ctx.fillStyle = mats[i].fill;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 5); ctx.fill();
    ctx.strokeStyle = active ? "#ffd94d" : "#46587a";
    ctx.lineWidth = active ? 3 : 1; ctx.stroke();
    ctx.fillStyle = mats[i].id === "rubber" ? "#dbe6f5" : "#26314d";
    ctx.font = "bold 10px Trebuchet MS, sans-serif";
    ctx.fillText(mats[i].id.toUpperCase(), r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
  ctx.textAlign = "left";
}

function drawToolIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#ffd94d";
  ctx.fillStyle = "#ffd94d";
  ctx.lineWidth = 2.5;
  if (id === "beam") {
    ctx.fillStyle = "#c98d4b"; ctx.fillRect(-13, -4, 26, 8);
    ctx.strokeStyle = "#8a5a24"; ctx.strokeRect(-13, -4, 26, 8);
  } else if (id === "block") {
    ctx.fillStyle = "#c98d4b"; ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = "#8a5a24"; ctx.strokeRect(-9, -9, 18, 18);
  } else if (id === "ball") {
    ctx.fillStyle = "#3d4457"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = "#dbe6f5"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.stroke();
  } else if (id === "wheel") {
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 9, -Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.stroke();
    }
  } else if (id === "spring") {
    ctx.strokeStyle = "#e8eef7"; ctx.beginPath(); ctx.moveTo(-13, 0);
    for (let i = 1; i < 8; i++) ctx.lineTo(-13 + i * 3.4, i % 2 ? -6 : 6);
    ctx.lineTo(13, 0); ctx.stroke();
  } else if (id === "pin") {
    ctx.beginPath(); ctx.arc(0, -3, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 12); ctx.stroke();
  } else if (id === "bomb") {
    ctx.fillStyle = "#232837"; ctx.beginPath(); ctx.arc(-2, 2, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ffd94d"; ctx.beginPath(); ctx.moveTo(3, -5); ctx.quadraticCurveTo(10, -12, 13, -8); ctx.stroke();
    ctx.fillStyle = "#ff5d5d"; ctx.beginPath(); ctx.arc(13, -8, 3, 0, 7); ctx.fill();
  } else if (id === "grab") {
    ctx.strokeStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(0, 0, 7, 0.4, 5.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -4); ctx.lineTo(12, -9); ctx.stroke();
  } else if (id === "erase") {
    ctx.fillStyle = "#ff8fa3"; ctx.fillRect(-11, -5, 20, 11);
    ctx.strokeStyle = "#dbe6f5"; ctx.strokeRect(-11, -5, 20, 11);
  }
  ctx.restore();
}

function drawControlButtons(ctx, state) {
  const play = playButtonRect();
  ctx.fillStyle = state.running ? "#c0392b" : "#27ae60";
  ctx.beginPath(); ctx.roundRect(play.x, play.y, play.w, play.h, 9); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(state.running ? "❚❚ PAUSE" : "▶ PLAY", play.x + play.w / 2, play.y + play.h / 2 + 1);
  const small = [
    [resetButtonRect(), "↺ RESET", "#2b3a5c"],
    [driveButtonRect(), state.driveOn ? "■ STOP" : "🚗 DRIVE", state.sceneId === "bridge" ? "#7d3ff2" : "#2b3a5c"],
    [gravityButtonRect(), "⇅ GRAVITY", state.gravityFlipped ? "#f2a65a" : "#2b3a5c"],
    [slowButtonRect(), "🐌 SLOW-MO", state.slowmo ? "#f2a65a" : "#2b3a5c"],
  ];
  ctx.font = "bold 12px Trebuchet MS, sans-serif";
  for (const [r, label, fill] of small) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = "#4a5f8a"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#dbe6f5";
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
  ctx.textAlign = "left";
}

function drawObjectiveStrip(ctx, state) {
  ctx.fillStyle = "rgba(16, 22, 38, 0.92)";
  ctx.fillRect(0, 684, 1280, 36);
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 14px Trebuchet MS, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(state.challenge ? state.challenge.name : "", 124, 702);
  ctx.fillStyle = "#dbe6f5";
  ctx.font = "14px Trebuchet MS, sans-serif";
  const obj = state.challenge ? state.challenge.objective : "";
  ctx.fillText(obj, 124 + ctx.measureText(state.challenge ? state.challenge.name : "").width + 34, 702);
  ctx.fillStyle = "#9fb2c8";
  ctx.font = "12px Trebuchet MS, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(state.won ? "★ CLEARED — press R for the next run!" : (state.challenge ? state.challenge.hint : ""), 1266, 702);
  ctx.textAlign = "left";
}

function drawGhost(ctx, state) {
  const g = state.drag.ghost;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#ffd94d";
  ctx.strokeStyle = "#ffffff";
  if (g.shape === "box") {
    ctx.translate(g.x, g.y); ctx.rotate(g.angle || 0);
    ctx.fillRect(-g.w / 2, -g.h / 2, g.w, g.h);
    ctx.strokeRect(-g.w / 2, -g.h / 2, g.w, g.h);
  } else {
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (state.drag.aimX !== undefined) {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(state.drag.aimX, state.drag.aimY); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = "rgba(10, 14, 26, 0.55)";
  ctx.fillRect(112, 52, 1168, 632);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f2a65a";
  ctx.font = "bold 74px Trebuchet MS, sans-serif";
  ctx.fillText("TOPPLE & TORQUE", 696, 208);
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 30px Trebuchet MS, sans-serif";
  ctx.fillText("★ CRASHWORKS YARD ★", 696, 256);
  ctx.fillStyle = "#dbe6f5";
  ctx.font = "19px Trebuchet MS, sans-serif";
  ctx.fillText("A physics sandbox of beams, bombs and bad engineering.", 696, 306);
  ctx.fillText("Build it. Pin it. Spring it. Then knock it all down.", 696, 336);
  panel(ctx, 396, 366, 600, 118, "rgba(27, 38, 64, 0.95)", "#f2a65a");
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px Trebuchet MS, sans-serif";
  ctx.fillText("HOW TO PLAY", 696, 392);
  ctx.font = "15px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#dbe6f5";
  ctx.fillText("Pick a tool, drag in the yard to build · SPACE = play / pause", 696, 420);
  ctx.fillText("B = bomb · C = car · G = gravity flip · R = reset scene", 696, 446);
  ctx.fillText("Deliver the STAR CRATE to the GOAL to clear each challenge!", 696, 472);
  const pulse = 0.7 + 0.3 * Math.sin(state.time * 5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#57d977";
  ctx.font = "bold 26px Trebuchet MS, sans-serif";
  ctx.fillText("▶ CLICK TO START BUILDING", 696, 540);
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function drawBanner(ctx, state) {
  const b = state.banner;
  ctx.save();
  ctx.globalAlpha = Math.min(1, b.alpha !== undefined ? b.alpha : 1);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(16, 22, 38, 0.82)";
  ctx.beginPath(); ctx.roundRect(346, 250, 700, 130, 14); ctx.fill();
  ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = b.color || "#ffd94d";
  ctx.font = "bold 44px Trebuchet MS, sans-serif";
  ctx.fillText(b.text, 696, 302);
  ctx.fillStyle = "#dbe6f5";
  ctx.font = "18px Trebuchet MS, sans-serif";
  ctx.fillText(b.sub || "", 696, 344);
  ctx.restore();
  ctx.textAlign = "left";
}
