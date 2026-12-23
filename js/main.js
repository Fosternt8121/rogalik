// js/main.js

import { VIEW_W, VIEW_H, TILE, now, norm } from './utils.js';
import { initInput, getMoveVector, getAimVector, consumeDash } from './input.js';
import { generateRoom, resolveCircle, ROOM_W, ROOM_H } from './rooms.js';
import { createPlayer, updatePlayer, playerCanShoot, resetShootCooldown, damagePlayer } from './player.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

canvas.width = VIEW_W;
canvas.height = VIEW_H;

initInput(canvas);

const state = {
  room: null,
  player: null,
  camera: { x: 0, y: 0 },
  running: true,
  time: 0
};

function startRun() {
  state.room = generateRoom();
  const cx = state.room.center.x;
  const cy = state.room.center.y;
  state.player = createPlayer(cx, cy);
  state.running = true;
  state.time = 0;
}

function update(dt) {
  if (!state.running) return;
  state.time += dt;

  const move = getMoveVector();
  const playerScreenX = state.player.x - state.camera.x;
  const playerScreenY = state.player.y - state.camera.y;
  const aimRaw = getAimVector(playerScreenX, playerScreenY);
  const aim = {
    x: aimRaw.x,
    y: aimRaw.y,
    active: aimRaw.active,
    angle: Math.atan2(aimRaw.y, aimRaw.x)
  };

  const wantDash = consumeDash();

  updatePlayer(state.player, dt, state.room, move, aim, wantDash);

  // Стрельба (пока без пуль — только кулдаун)
  if (aim.active && playerCanShoot(state.player)) {
    resetShootCooldown(state.player);
  }

  // Камера
  const targetCamX = state.player.x - VIEW_W / 2;
  const targetCamY = state.player.y - VIEW_H / 2;
  state.camera.x = targetCamX;
  state.camera.y = targetCamY;

  const roomW = ROOM_W * TILE;
  const roomH = ROOM_H * TILE;
  if (roomW <= VIEW_W) {
    state.camera.x = (roomW - VIEW_W) / 2;
  } else {
    state.camera.x = Math.max(0, Math.min(roomW - VIEW_W, state.camera.x));
  }
  if (roomH <= VIEW_H) {
    state.camera.y = (roomH - VIEW_H) / 2;
  } else {
    state.camera.y = Math.max(0, Math.min(roomH - VIEW_H, state.camera.y));
  }
}

function drawRoom() {
  const room = state.room;
  const camX = Math.round(state.camera.x);
  const camY = Math.round(state.camera.y);

  ctx.fillStyle = '#0b0b12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const startTx = Math.max(0, Math.floor(camX / TILE));
  const endTx = Math.min(ROOM_W - 1, Math.floor((camX + VIEW_W) / TILE));
  const startTy = Math.max(0, Math.floor(camY / TILE));
  const endTy = Math.min(ROOM_H - 1, Math.floor((camY + VIEW_H) / TILE));

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const wall = room.grid[ty][tx] === 1;
      const px = tx * TILE - camX;
      const py = ty * TILE - camY;
      if (wall) {
        ctx.fillStyle = '#2a2a3a';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#3a3a52';
        ctx.fillRect(px, py, TILE, 2);
        ctx.fillStyle = '#1a1a26';
        ctx.fillRect(px, py + TILE - 2, TILE, 2);
      } else {
        ctx.fillStyle = '#15151f';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#1b1b28';
        ctx.fillRect(px, py, TILE, 1);
      }
    }
  }
}

function drawPlayer() {
  const p = state.player;
  const sx = Math.round(p.x - state.camera.x);
  const sy = Math.round(p.y - state.camera.y);

  // Тень
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + p.r - 1, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Тело
  const flicker = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0;
  ctx.fillStyle = flicker ? '#ffd4a0' : '#ffb060';
  ctx.fillRect(sx - 4, sy - 6, 8, 10);

  // Голова
  ctx.fillStyle = flicker ? '#ffe0c0' : '#ffd090';
  ctx.fillRect(sx - 3, sy - 9, 6, 4);

  // Глаза по направлению
  const fx = Math.cos(p.facing);
  const fy = Math.sin(p.facing);
  ctx.fillStyle = '#1a1a26';
  ctx.fillRect(sx - 2 + Math.round(fx * 1.5), sy - 8 + Math.round(fy * 1.2), 1, 1);
  ctx.fillRect(sx + 1 + Math.round(fx * 1.5), sy - 8 + Math.round(fy * 1.2), 1, 1);

  // Индикатор рывка
  if (p.dashCooldown > 0) {
    const ratio = 1 - p.dashCooldown / p.dashCd;
    ctx.fillStyle = '#3a3a52';
    ctx.fillRect(sx - 5, sy + 6, 10, 1);
    ctx.fillStyle = '#80d0ff';
    ctx.fillRect(sx - 5, sy + 6, Math.round(10 * ratio), 1);
  }
}

function drawHUD() {
  const p = state.player;

  // HP
  const hpX = 6;
  const hpY = 6;
  for (let i = 0; i < p.maxHp; i++) {
    ctx.fillStyle = i < p.hp ? '#e04040' : '#402020';
    ctx.fillRect(hpX + i * 5, hpY, 4, 4);
  }

  // Таймер
  ctx.fillStyle = '#a0a0b0';
  ctx.font = '6px monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(`TIME ${state.time.toFixed(1)}`, VIEW_W - 46, 6);

  // Подсказка управления
  if (state.time < 5) {
    ctx.fillStyle = 'rgba(200,200,220,0.6)';
    ctx.font = '6px monospace';
    ctx.fillText('WASD — движение, МЫШЬ — прицел, ЛКМ — огонь, SPACE — рывок', 6, VIEW_H - 10);
  }
}

function draw() {
  drawRoom();
  drawPlayer();
  drawHUD();
}

let last = now();
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

startRun();
requestAnimationFrame(loop);

// Регистрация service worker (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
