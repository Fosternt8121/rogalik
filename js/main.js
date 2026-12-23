// js/main.js

import { VIEW_W, VIEW_H, TILE, now, clamp, dist, norm, rand } from './utils.js';
import { initInput, getMoveVector, getAimVector, consumeDash, input } from './input.js';
import { generateRoom, resolveCircle, ROOM_W, ROOM_H, pickSpawnPoints, pickSpawnPoint } from './rooms.js';
import { createPlayer, updatePlayer, playerCanShoot, resetShootCooldown, damagePlayer } from './player.js';
import { createBullet, updateBullets, drawBullets, pruneBullets } from './bullets.js';
import {
  ENEMY_TYPES, spawnEnemy, updateEnemy, drawEnemy, damageEnemy,
  handleEnemyDeath, checkExplosion
} from './enemies.js';
import { pickCards, applyCard } from './cards.js';
import {
  loadMeta, saveMeta, addDust, buyUpgrade, canUpgrade, upgradeCost,
  getUpgradeDefs, applyMetaToPlayer, recordRun
} from './meta.js';
import {
  drawText, drawPanel, drawButton, drawCardChoice, drawGameOver,
  drawMainMenu, drawUpgradesMenu, hitTestButton, getCardAt
} from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
canvas.width = VIEW_W;
canvas.height = VIEW_H;

initInput(canvas);

const meta = loadMeta();

const state = {
  screen: 'menu', // menu | upgrades | playing | cardChoice | gameover
  room: null,
  player: null,
  enemies: [],
  bullets: [],
  enemyBullets: [],
  particles: [],
  camera: { x: 0, y: 0 },
  time: 0,
  kills: 0,
  roomsCleared: 0,
  cardsOnScreen: [],
  hoverCard: -1,
  hoverButton: null,
  pendingSpawnTimer: 0,
  roomSpawnQueue: [],
  dustThisRun: 0
};

// ============ ЗАПУСК ЗАБЕГА ============

function startRun() {
  state.room = generateRoom();
  state.player = createPlayer(state.room.center.x, state.room.center.y);
  applyMetaToPlayer(state.player, meta);
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.particles = [];
  state.time = 0;
  state.kills = 0;
  state.roomsCleared = 0;
  state.dustThisRun = 0;
  state.roomSpawnQueue = buildSpawnQueue(state.roomsCleared);
  state.room.cleared = state.roomSpawnQueue.length === 0;
  state.camera.x = clamp(state.player.x - VIEW_W / 2, 0, Math.max(0, ROOM_W * TILE - VIEW_W));
  state.camera.y = clamp(state.player.y - VIEW_H / 2, 0, Math.max(0, ROOM_H * TILE - VIEW_H));
  state.screen = 'playing';
}

function buildSpawnQueue(roomIndex) {
  const count = Math.min(4 + roomIndex * 2, 14);
  const types = ['slime', 'shooter', 'kamikaze'];
  if (roomIndex >= 1) types.push('tank', 'flyer');
  if (roomIndex >= 2) types.push('summoner', 'shielded');
  if (roomIndex >= 3) types.push('ghost', 'spider');
  const points = pickSpawnPoints(state.room, count, state.room.center, 40);
  const queue = [];
  for (let i = 0; i < count && i < points.length; i++) {
    queue.push({
      type: types[Math.floor(Math.random() * types.length)],
      x: points[i].x,
      y: points[i].y,
      delay: i * 0.12
    });
  }
  return queue;
}

// ============ СПАВН ============

function spawnFromQueue(dt) {
  for (const s of state.roomSpawnQueue) {
    s.delay -= dt;
    if (s.delay <= 0 && !s.spawned) {
      s.spawned = true;
      state.enemies.push(spawnEnemy(s.type, s.x, s.y));
    }
  }
}

function spawnSummon(type, x, y) {
  const e = spawnEnemy(type, x, y, { isSummon: true });
  state.enemies.push(e);
}

// ============ ОБНОВЛЕНИЕ ============

function updatePlaying(dt) {
  state.time += dt;

  const move = getMoveVector();
  const pScreenX = state.player.x - state.camera.x;
  const pScreenY = state.player.y - state.camera.y;
  const aimRaw = getAimVector(pScreenX, pScreenY);
  const aim = {
    x: aimRaw.x,
    y: aimRaw.y,
    active: aimRaw.active,
    angle: Math.atan2(aimRaw.y, aimRaw.x)
  };

  const wantDash = consumeDash();
  updatePlayer(state.player, dt, state.room, move, aim, wantDash);

  // стрельба
  if (aim.active && playerCanShoot(state.player)) {
    resetShootCooldown(state.player);
    const count = state.player.bulletCount;
    const spread = state.player.bulletSpread;
    const baseAngle = aim.angle;
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
      const ang = baseAngle + offset + rand(-spread * 0.15, spread * 0.15);
      const isCrit = Math.random() < state.player.critChance;
      const dmg = state.player.bulletDamage * (isCrit ? state.player.critMult : 1);
      state.bullets.push(createBullet(
        state.player.x + Math.cos(ang) * 6,
        state.player.y + Math.sin(ang) * 6,
        Math.cos(ang) * state.player.bulletSpeed,
        Math.sin(ang) * state.player.bulletSpeed,
        {
          from: 'player',
          damage: dmg,
          pierce: state.player.bulletPierce,
          bounce: state.player.bulletBounce,
          r: state.player.bulletSize,
          color: isCrit ? '#ffffff' : '#ffd060',
          life: 2.0
        }
      ));
    }
  }

  spawnFromQueue(dt);

  // враги
  for (const e of state.enemies) {
    updateEnemy(e, dt, state.room, state.player, state.enemyBullets, spawnSummon);
    if (e.explodeNow) {
      checkExplosion(e, state.player, state.enemies, damageEnemy, damagePlayer);
      if (e.dead) state.kills++;
    }
    // контактный урон
    if (!e.dead && e.spawnDelay <= 0) {
      if (dist(e.x, e.y, state.player.x, state.player.y) < e.r + state.player.r) {
        if (e.def.contactDamage > 0) {
          damagePlayer(state.player, e.def.contactDamage);
        }
        if (e.def.knockback) {
          const dir = norm(state.player.x - e.x, state.player.y - e.y);
          state.player.x += dir.x * e.def.knockback * dt * 4;
          state.player.y += dir.y * e.def.knockback * dt * 4;
        }
        if (state.player.contactDamage > 0) {
          damageEnemy(e, state.player.contactDamage, Math.atan2(state.player.y - e.y, state.player.x - e.x));
        }
      }
    }
  }

  // медленная аура
  if (state.player.slowAura > 0) {
    for (const e of state.enemies) {
      if (e.dead) continue;
      if (dist(e.x, e.y, state.player.x, state.player.y) < 40) {
        e.slowFactor = 1 - state.player.slowAura;
      } else {
        e.slowFactor = 1;
      }
    }
  }

  // пули
  updateBullets(state.bullets, dt, state.room);
  updateBullets(state.enemyBullets, dt, state.room);

  // столкновения пуль игрока с врагами
  for (const b of state.bullets) {
    if (b.dead) continue;
    for (const e of state.enemies) {
      if (e.dead || e.spawnDelay > 0) continue;
      if (dist(b.x, b.y, e.x, e.y) < b.r + e.r) {
        const ang = Math.atan2(b.vy, b.vx);
        damageEnemy(e, b.damage, ang, { knockback: e.def.knockback ? 4 : 0 });
        if (e.dead) {
          state.kills++;
          state.dustThisRun += e.def.score ?? 1;
          handleEnemyDeath(e, state.enemies, (bullet) => state.bullets.push(bullet));
        }
        if (b.pierce > 0) {
          b.pierce--;
        } else {
          b.dead = true;
        }
        if (b.dead) break;
      }
    }
  }

  // столкновения вражеских пуль с игроком
  for (const b of state.enemyBullets) {
    if (b.dead) continue;
    if (dist(b.x, b.y, state.player.x, state.player.y) < b.r + state.player.r) {
      damagePlayer(state.player, b.damage);
      b.dead = true;
    }
  }

  pruneBullets(state.bullets);
  pruneBullets(state.enemyBullets);

  // чистка мёртвых врагов
  let w = 0;
  for (let i = 0; i < state.enemies.length; i++) {
    if (!state.enemies[i].dead) state.enemies[w++] = state.enemies[i];
  }
  state.enemies.length = w;

  // реген
  if (state.player.regen > 0 && state.player.hp < state.player.maxHp) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.regen * dt);
  }

  // камера
  const targetCamX = state.player.x - VIEW_W / 2;
  const targetCamY = state.player.y - VIEW_H / 2;
  state.camera.x = targetCamX;
  state.camera.y = targetCamY;
  const roomW = ROOM_W * TILE;
  const roomH = ROOM_H * TILE;
  if (roomW <= VIEW_W) state.camera.x = (roomW - VIEW_W) / 2;
  else state.camera.x = clamp(state.camera.x, 0, roomW - VIEW_W);
  if (roomH <= VIEW_H) state.camera.y = (roomH - VIEW_H) / 2;
  else state.camera.y = clamp(state.camera.y, 0, roomH - VIEW_H);

  // проверка зачистки
  if (!state.room.cleared && state.enemies.length === 0 && state.roomSpawnQueue.every((s) => s.spawned)) {
    state.room.cleared = true;
    state.roomsCleared++;
    state.dustThisRun += 2;
    state.cardsOnScreen = pickCards(3, []);
    state.hoverCard = -1;
    state.screen = 'cardChoice';
  }

  // смерть
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    addDust(meta, state.dustThisRun);
    recordRun(meta, state.time, state.kills);
    state.screen = 'gameover';
  }
}

// ============ ОТРИСОВКА ============

function drawRoomBg() {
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

function drawPlayerSprite() {
  const p = state.player;
  const sx = Math.round(p.x - state.camera.x);
  const sy = Math.round(p.y - state.camera.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + p.r - 1, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const flicker = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0;
  ctx.fillStyle = flicker ? '#ffd4a0' : '#ffb060';
  ctx.fillRect(sx - 4, sy - 6, 8, 10);
  ctx.fillStyle = flicker ? '#ffe0c0' : '#ffd090';
  ctx.fillRect(sx - 3, sy - 9, 6, 4);
  const fx = Math.cos(p.facing);
  const fy = Math.sin(p.facing);
  ctx.fillStyle = '#1a1a26';
  ctx.fillRect(sx - 2 + Math.round(fx * 1.5), sy - 8 + Math.round(fy * 1.2), 1, 1);
  ctx.fillRect(sx + 1 + Math.round(fx * 1.5), sy - 8 + Math.round(fy * 1.2), 1, 1);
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
  const hpX = 6;
  const hpY = 6;
  for (let i = 0; i < Math.floor(p.maxHp); i++) {
    ctx.fillStyle = i < Math.floor(p.hp) ? '#e04040' : '#402020';
    ctx.fillRect(hpX + i * 5, hpY, 4, 4);
  }
  if (p.maxShield > 0) {
    for (let i = 0; i < p.maxShield; i++) {
      ctx.fillStyle = i < p.shield ? '#80d0ff' : '#203040';
      ctx.fillRect(hpX + i * 5, hpY + 6, 4, 3);
    }
  }
  ctx.fillStyle = '#a0a0b0';
  ctx.font = '6px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`ВРЕМЯ ${state.time.toFixed(1)}`, VIEW_W - 60, 6);
  ctx.fillText(`КОМНАТА ${state.roomsCleared + 1}`, VIEW_W - 60, 14);
  ctx.fillText(`ВРАГИ ${state.enemies.length}`, VIEW_W - 60, 22);
}

function drawParticles() {
  // заглушка на будущее
}

function render() {
  if (state.screen === 'menu') {
    drawMainMenu(ctx, meta, state.hoverButton);
    return;
  }
  if (state.screen === 'upgrades') {
    drawUpgradesMenu(ctx, meta, getUpgradeDefs(), state.hoverButton, upgradeCost);
    return;
  }

  drawRoomBg();

  for (const e of state.enemies) {
    drawEnemy(ctx, e, Math.round(state.camera.x), Math.round(state.camera.y));
  }
  drawBullets(ctx, state.bullets, Math.round(state.camera.x), Math.round(state.camera.y));
  drawBullets(ctx, state.enemyBullets, Math.round(state.camera.x), Math.round(state.camera.y));
  drawPlayerSprite();
  drawHUD();

  if (state.screen === 'cardChoice') {
    drawCardChoice(ctx, state.cardsOnScreen, state.hoverCard, -1);
  }
  if (state.screen === 'gameover') {
    drawGameOver(ctx, state.time, state.kills, state.dustThisRun);
  }
}

// ============ ВВОД ДЛЯ ЭКРАНОВ ============

function screenToCanvas(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (clientX - r.left) * (canvas.width / r.width),
    y: (clientY - r.top) * (canvas.height / r.height)
  };
}

canvas.addEventListener('mousemove', (e) => {
  const pos = screenToCanvas(e.clientX, e.clientY);
  updateHover(pos.x, pos.y);
});

canvas.addEventListener('touchmove', (e) => {
  const t = e.touches[0];
  if (t) {
    const pos = screenToCanvas(t.clientX, t.clientY);
    updateHover(pos.x, pos.y);
  }
}, { passive: true });

function updateHover(mx, my) {
  if (state.screen === 'menu') {
    const cx = VIEW_W / 2;
    const bw = 100;
    const bx = cx - bw / 2;
    state.hoverButton = null;
    if (hitTestButton(mx, my, bx, 80, bw, 14)) state.hoverButton = 'start';
    else if (hitTestButton(mx, my, bx, 100, bw, 14)) state.hoverButton = 'upgrades';
  } else if (state.screen === 'upgrades') {
    const defs = getUpgradeDefs();
    const keys = Object.keys(defs);
    state.hoverButton = null;
    for (let i = 0; i < keys.length; i++) {
      const y = 40 + i * 22;
      if (hitTestButton(mx, my, VIEW_W - 74, y + 3, 46, 12)) {
        state.hoverButton = keys[i];
        break;
      }
    }
    if (hitTestButton(mx, my, VIEW_W / 2 - 30, VIEW_H - 20, 60, 14)) {
      state.hoverButton = 'back';
    }
  } else if (state.screen === 'cardChoice') {
    state.hoverCard = getCardAt(mx, my, state.cardsOnScreen);
  } else {
    state.hoverButton = null;
    state.hoverCard = -1;
  }
}

function handleClick(mx, my) {
  if (state.screen === 'menu') {
    const cx = VIEW_W / 2;
    const bw = 100;
    const bx = cx - bw / 2;
    if (hitTestButton(mx, my, bx, 80, bw, 14)) {
      startRun();
      return;
    }
    if (hitTestButton(mx, my, bx, 100, bw, 14)) {
      state.screen = 'upgrades';
      state.hoverButton = null;
      return;
    }
  } else if (state.screen === 'upgrades') {
    const defs = getUpgradeDefs();
    const keys = Object.keys(defs);
    for (let i = 0; i < keys.length; i++) {
      const y = 40 + i * 22;
      if (hitTestButton(mx, my, VIEW_W - 74, y + 3, 46, 12)) {
        buyUpgrade(meta, keys[i]);
        return;
      }
    }
    if (hitTestButton(mx, my, VIEW_W / 2 - 30, VIEW_H - 20, 60, 14)) {
      state.screen = 'menu';
      state.hoverButton = null;
      return;
    }
  } else if (state.screen === 'cardChoice') {
    const idx = getCardAt(mx, my, state.cardsOnScreen);
    if (idx >= 0) {
      applyCard(state.player, state.cardsOnScreen[idx]);
      state.cardsOnScreen = [];
      // новая комната
      const clearedCount = state.roomsCleared;
      state.room = generateRoom();
      state.player.x = state.room.center.x;
      state.player.y = state.room.center.y;
      if (state.player.maxShield > 0) state.player.shield = state.player.maxShield;
      state.enemies = [];
      state.bullets = [];
      state.enemyBullets = [];
      state.roomSpawnQueue = buildSpawnQueue(clearedCount);
      state.room.cleared = state.roomSpawnQueue.length === 0;
      state.screen = 'playing';
    }
  } else if (state.screen === 'gameover') {
    state.screen = 'menu';
  }
}

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  const pos = screenToCanvas(e.clientX, e.clientY);
  handleClick(pos.x, pos.y);
});

canvas.addEventListener('touchstart', (e) => {
  if (state.screen === 'playing') return; // там свои тачи
  const t = e.changedTouches[0];
  if (!t) return;
  const pos = screenToCanvas(t.clientX, t.clientY);
  handleClick(pos.x, pos.y);
}, { passive: true });

window.addEventListener('keydown', (e) => {
  if (state.screen === 'cardChoice') {
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
      const idx = parseInt(e.code.slice(-1), 10) - 1;
      if (idx >= 0 && idx < state.cardsOnScreen.length) {
        applyCard(state.player, state.cardsOnScreen[idx]);
        state.cardsOnScreen = [];
        const clearedCount = state.roomsCleared;
        state.room = generateRoom();
        state.player.x = state.room.center.x;
        state.player.y = state.room.center.y;
        if (state.player.maxShield > 0) state.player.shield = state.player.maxShield;
        state.enemies = [];
        state.bullets = [];
        state.enemyBullets = [];
        state.roomSpawnQueue = buildSpawnQueue(clearedCount);
        state.room.cleared = state.roomSpawnQueue.length === 0;
        state.screen = 'playing';
      }
    }
  } else if (state.screen === 'gameover') {
    if (e.code === 'Space' || e.code === 'Enter') {
      state.screen = 'menu';
    }
  } else if (state.screen === 'menu') {
    if (e.code === 'Space' || e.code === 'Enter') {
      startRun();
    }
  }
});

// ============ ЦИКЛ ============

let last = now();
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (state.screen === 'playing') {
    updatePlaying(dt);
  } else if (state.screen === 'cardChoice') {
    // пауза
  } else if (state.screen === 'gameover') {
    // пауза
  }
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// Регистрация service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
