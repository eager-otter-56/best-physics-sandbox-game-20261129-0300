// HUD: top bar (logo, scene tabs, score/parts/status), left build toolbar
// with tool icons and material swatches, right control buttons, bottom
// objective strip, title screen and the win banner. Layout rects are
// exported so input.js can hit-test them.
import { BUILD_MATERIAL_IDS, MATERIALS } from './materials.js';
import { SCENE_ORDER } from './scenes.js';

export const TOOLS = [
  { id: 'beam', key: '1', name: 'Beam', hint: 'Drag to place an angled plank' },
  { id: 'block', key: '2', name: 'Block', hint: 'Drag to size a box' },
  { id: 'ball', key: '3', name: 'Ball', hint: 'Click to drop a ball' },
  { id: 'wheel', key: '4', name: 'Wheel', hint: 'Click to drop a wheel' },
  { id: 'spring', key: '5', name: 'Spring', hint: 'Click two bodies to link' },
  { id: 'pin', key: '6', name: 'Pin', hint: 'Click two bodies to pin' },
  { id: 'bomb', key: '7', name: 'Bomb', hint: 'Click to plant a bomb (B)' },
  { id: 'grab', key: '8', name: 'Grab', hint: 'Drag bodies around' },
  { id: 'erase', key: '9', name: 'Erase', hint: 'Click a body to remove it' },
];

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 52 },
  toolbar: { x: 8, y: 64, w: 92, h: 468 },
  controls: { x: 1180, y: 64, w: 92, h: 300 },
  objective: { x: 108, y: 676, w: 1064, h: 36 },
};

export function toolRect(i) {
  return { x: 14, y: 72 + i * 38, w: 80, h: 32 };
}
export function materialRect(i) {
  return { x: 14, y: 426 + i * 24, w: 80, h: 20 };
}
export function sceneTabRect(i) {
  return { x: 300 + i * 118, y: 8, w: 110, h: 36 };
}
export function playButtonRect() { return { x: 1186, y: 72, w: 80, h: 40 }; }
export function resetButtonRect() { return { x: 1186, y: 120, w: 80, h: 40 }; }
export function driveButtonRect() { return { x: 1186, y: 168, w: 80, h: 40 }; }
export function gravityButtonRect() { return { x: 1186, y: 216, w: 80, h: 40 }; }
export function slowButtonRect() { return { x: 1186, y: 264, w: 80, h: 40 }; }
export function carButtonRect() { return { x: 1186, y: 312, w: 80, h: 40 }; }

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawToolIcon(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#f5f0e6';
  ctx.fillStyle = '#f5f0e6';
  ctx.lineWidth = 2;
  switch (tool.id) {
    case 'beam':
      ctx.rotate(-0.5);
      ctx.fillRect(-12, -3, 24, 6);
      break;
    case 'block':
      ctx.strokeRect(-8, -8, 16, 16);
      break;
    case 'ball':
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'wheel':
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'spring':
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-5, -5); ctx.lineTo(0, 5); ctx.lineTo(5, -5); ctx.lineTo(10, 0);
      ctx.stroke();
      break;
    case 'pin':
      ctx.beginPath(); ctx.arc(-5, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, 0, 4, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'bomb':
      ctx.beginPath(); ctx.arc(0, 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(9, -9); ctx.stroke();
      break;
    case 'grab':
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
      break;
    case 'erase':
      ctx.beginPath();
      ctx.moveTo(-7, -7); ctx.lineTo(7, 7);
      ctx.moveTo(7, -7); ctx.lineTo(-7, 7);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawButton(ctx, rect, label, active, small) {
  ctx.fillStyle = active ? '#e8a34c' : 'rgba(20,28,48,0.85)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd23e' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = active ? '#20160a' : '#f5f0e6';
  ctx.font = `bold ${small ? 12 : 14}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

export function drawHUD(ctx, game) {
  const { scene, score, parts, mode } = game;
  // Top bar.
  ctx.fillStyle = 'rgba(16,22,40,0.92)';
  ctx.fillRect(0, 0, 1280, 52);
  ctx.fillStyle = '#e8a34c';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOPPLE & TORQUE', 16, 34);

  // Scene tabs.
  SCENE_ORDER.forEach((name, i) => {
    const r = sceneTabRect(i);
    const active = scene.name === name;
    drawButton(ctx, r, SCENE_ORDER[i].toUpperCase(), active, true);
  });

  // Score / parts / status.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`SCORE ${score}`, 1264, 24);
  ctx.fillStyle = '#cdd8ee';
  ctx.font = '13px sans-serif';
  ctx.fillText(`parts ${parts}   ${game.running ? '▶ RUNNING' : '❚❚ PAUSED'}`, 1264, 44);

  // Left toolbar.
  ctx.fillStyle = 'rgba(16,22,40,0.85)';
  roundRect(ctx, LAYOUT.toolbar.x, LAYOUT.toolbar.y, LAYOUT.toolbar.w, LAYOUT.toolbar.h, 8);
  ctx.fill();
  ctx.fillStyle = '#9fb2d8';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BUILD', 18, 88 - 8 + 0);
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const active = game.tool === tool.id;
    ctx.fillStyle = active ? '#e8a34c' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 5);
    ctx.fill();
    drawToolIcon(ctx, tool, r.x + 16, r.y + 16);
    ctx.fillStyle = active ? '#20160a' : '#e8e2d4';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tool.name, r.x + 32, r.y + 15);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '10px sans-serif';
    ctx.fillText(tool.key, r.x + r.w - 12, r.y + 15);
  });
  ctx.fillStyle = '#9fb2d8';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('MATERIAL', 18, 422);
  BUILD_MATERIAL_IDS.forEach((id, i) => {
    const r = materialRect(i);
    const mat = MATERIALS[id];
    const active = game.material === id;
    ctx.fillStyle = mat.fill;
    roundRect(ctx, r.x, r.y, r.w, r.h, 4);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(mat.name, r.x + 8, r.y + 14);
  });

  // Right control buttons.
  drawButton(ctx, playButtonRect(), game.running ? '❚❚ PAUSE' : '▶ PLAY', game.running);
  drawButton(ctx, resetButtonRect(), '↺ RESET', false);
  drawButton(ctx, driveButtonRect(), 'DRIVE', game.driveOn);
  drawButton(ctx, gravityButtonRect(), game.gravityFlipped ? 'GRAV ↓↑' : 'GRAVITY', game.gravityFlipped);
  drawButton(ctx, slowButtonRect(), 'SLOW-MO', game.slowmo);
  drawButton(ctx, carButtonRect(), '+ CAR', false);

  // Objective strip.
  ctx.fillStyle = 'rgba(16,22,40,0.85)';
  roundRect(ctx, LAYOUT.objective.x, LAYOUT.objective.y, LAYOUT.objective.w, LAYOUT.objective.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${scene.title} — ${scene.objective}`, LAYOUT.objective.x + 14, LAYOUT.objective.y + 23);

  // Warning banner (car in the pit).
  if (game.warningUntil > game.time) {
    ctx.fillStyle = 'rgba(180,40,30,0.92)';
    roundRect(ctx, 440, 60, 400, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ CAR IN THE PIT — RESET OR REBUILD!', 640, 83);
  }

  if (mode === 'title') drawTitle(ctx, game);
  if (game.won && game.bannerUntil > game.time) drawWinBanner(ctx, game);
}

// Title screen: kept deliberately compact (v2) so the tower, the car, the
// wrecking ball and the goal pad stay visible behind it.
export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10,14,28,0.55)';
  ctx.fillRect(0, 52, 1280, 668);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('TOPPLE & TORQUE', 640, 150);
  ctx.fillStyle = '#f5f0e6';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('— Crashworks Yard —', 640, 182);
  // Compact how-to panel, low on the screen.
  ctx.fillStyle = 'rgba(16,22,40,0.88)';
  roundRect(ctx, 390, 470, 500, 150, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e8e2d4';
  ctx.font = '15px sans-serif';
  const lines = [
    '1–9  pick a tool    •    drag to build beams & blocks',
    'B  bomb    •    C  car    •    D  drive    •    G  gravity',
    'SPACE  play / pause    •    R  reset the yard',
    'Knock the gold star into the GOAL pad to win!',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 640, 502 + i * 26);
  });
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.fillStyle = `rgba(255,210,62,${pulse})`;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('CLICK TO START', 640, 660);
}

// Win banner as a centred TOP STRIP (v2): it spans the middle of the screen
// only, so the toolbar, the control buttons, the star, the confetti and the
// scene stay visible underneath it.
export function drawWinBanner(ctx, game) {
  ctx.fillStyle = 'rgba(20,120,50,0.94)';
  roundRect(ctx, 320, 56, 640, 40, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`★ ${game.winText || 'CHALLENGE COMPLETE!'}  +1000 ★`, 640, 84);
}
