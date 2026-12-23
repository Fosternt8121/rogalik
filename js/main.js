// js/main.js

import { VIEW_W, VIEW_H, TILE, now, clamp, dist, norm, rand, randInt } from './utils.js';
import { initInput, getMoveVector, getAimVector, consumeDash, input } from './input.js';
import { generateRoom, resolveCircle, ROOM_W, ROOM_H, pickSpawnPoints } from './rooms.js';
import { createPlayer, updatePlayer, playerCanShoot, resetShootCooldown, damagePlayer } from './player.js';
import { createBullet, updateBullets, pruneBullets } from './bullets.js';
import {
  ENEMY_TYPES, spawnEnemy, updateEnemy, damageEnemy,
  handleEnemyDeath, checkExplosion
} from './enemies.js';
import { pickCards, applyCard } from './cards.js';
import {
  loadMeta, saveMeta, addDust, buyUpgrade, upgradeCost,
  getUpgradeDefs, applyMetaToPlayer, recordRun
} from './meta.js';
import {
  drawPixelText, drawPanel, drawButton, drawCardChoice, drawGameOver,
  drawMainMenu, drawUpgradesMenu, hitTestButton, getCardAt
} from './ui.js';
import {
  drawSprite, drawTileSprite, PAL,
  PLAYER_IDLE, PLAYER_WALK1, PLAYER_WALK2,
  SLIME, SHOOTER, KAMIKAZE, TANK, FLYER, SUMMONER, SHIELDED, GHOST, SPIDER,
  WALL_TILE, FLOOR_TILES
} from './sprites.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
canvas.width = VIEW_W;
canvas.height = VIEW_H;

initInput(canvas);

const meta = loadMeta();

const state = {
  screen: 'menu',
  room: null,
  player: null,
  enemies: [],
  bullets: [],
  enemyBullets: [],
  particles: [],
  floaters: [],
  camera: { x: 0, y: 0 },
  time: 0,
  kills: 0,
  roomsCleared: 0,
  cardsOnScreen: [],
  hoverCard: -1,
  hoverButton: null,
  roomSpawnQueue: [],
  dustThisRun: 0,
  shake: 0,
  playerAnimTime: 0,
  playerMoving: false
};

// ============ ЧАСТИЦЫ ============

function spawnParticles(x, y, opts = {}) {
  const count = opts.count ?? 6;
  const colors = opts.colors ?? ['#ffd060', '#ff8020', '#ffffff'];
  const speedMin = opts.speedMin ?? 20;
  const speedMax = opts.speedMax ?? 60;
  const life = opts.life ?? 0.4;
  const size = opts.size ?? 1;
  for (let i = 0; i < count; i++) {
    const ang = rand(0, Math.PI * 2);
    const sp = rand(speedMin, speedMax);
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: rand(life * 0.6, life),
      maxLife: life,
      size,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function updateParticles(dt) {
  let w = 0;
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    state.particles[w++] = p;
  }
  state.particles.length = w;

  w = 0;
  for (let i = 0; i < state.floaters.length; i++) {
    const f = state.floaters[i];
    f.life -= dt;
    f.y -= 20 * dt;
    if (f.life <= 0) continue;
    state.floaters[w++] = f;
  }
  state.floaters.length = w;
}

function spawnFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, color: color ?? '#ffd060', life: 0.7, maxLife: 0.7 });
}

// ============ ЗАПУСК ЗАБЕГА ============

function startRun() {
  state.room = generateRoom();
  state.player = createPlayer(state.room.center.x, state.room.center.y);
  applyMetaToPlayer(state.player, meta);
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.particles = [];
  state.floaters = [];
  state.time = 0;
  state.kills = 0;
  state.roomsCleared = 0;
  state.dustThisRun = 0;
  state.shake = 0;
  state.playerAnimTime = 0;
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

function spawnFromQueue(dt) {
  for (const s of state.roomSpawnQueue) {
    if (s.spawned) continue;
    s.delay -= dt;
    if (s.delay <= 0) {
      s.spawned = true;
      const e = spawnEnemy(s.type, s.x, s.y);
      state.enemies.push(e);
      spawnParticles(s.x, s.y, { count: 8, colors: ['#a060ff', '#6020a0', '#ffffff'], speedMax: 40, life: 0.4 });
    }
  }
}

function spawnSummon(type, x, y) {
  const e = spawnEnemy(type, x, y, { isSummon: true });
  state.enemies.push(e);
  spawnParticles(x, y, { count: 5, colors: ['#40c0c0', '#ffffff'], speedMax: 30, life: 0.3 });
}

// ============ ОБНОВЛЕНИЕ ============

function updatePlaying(dt) {
  state.time += dt;
  if (state.shake > 0) state.shake -= dt;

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
  const prevX = state.player.x;
  const prevY = state.player.y;
  updatePlayer(state.player, dt, state.room, move, aim, wantDash);

  const moved = dist(prevX, prevY, state.player.x, state.player.y) > 0.1;
  state.playerMoving = moved && state.player.dashTime <= 0;
  if (state.playerMoving) state.playerAnimTime += dt;

  // пыль при движении
  if (state.playerMoving && Math.random() < 0.3) {
    spawnParticles(state.player.x, state.player.y + 4, {
      count: 1, colors: ['#3a3a52', '#5a5a7a'], speedMax: 15, life: 0.3, size: 1
    });
  }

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
      const bx = state.player.x + Math.cos(ang) * 8;
      const by = state.player.y + Math.sin(ang) * 8 - 2;
      state.bullets.push(createBullet(
        bx, by,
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
      spawnParticles(bx, by, {
        count: 2, colors: isCrit ? ['#ffffff', '#ffe080'] : ['#ffd060', '#ffb060'],
        speedMax: 25, life: 0.15, size: 1
      });
    }
    state.shake = Math.max(state.shake, 0.03);
  }

  spawnFromQueue(dt);

  // враги
  for (const e of state.enemies) {
    updateEnemy(e, dt, state.room, state.player, state.enemyBullets, spawnSummon);
    if (e.explodeNow) {
      checkExplosion(e, state.player, state.enemies, damageEnemy, damagePlayer);
      if (e.dead) {
        state.kills++;
        state.dustThisRun += e.def.score ?? 1;
        spawnParticles(e.x, e.y, {
          count: 16, colors: ['#ff8020', '#ffd060', '#ffffff'],
          speedMax: 80, life: 0.5
        });
        state.shake = Math.max(state.shake, 0.25);
      }
    }
    if (!e.dead && e.spawnDelay <= 0) {
      if (dist(e.x, e.y, state.player.x, state.player.y) < e.r + state.player.r) {
        if (e.def.contactDamage > 0) {
          if (damagePlayer(state.player, e.def.contactDamage)) {
            spawnParticles(state.player.x, state.player.y, {
              count: 4, colors: ['#e04040', '#ff8080'], speedMax: 40, life: 0.3
            });
            state.shake = Math.max(state.shake, 0.15);
          }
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

  updateBullets(state.bullets, dt, state.room);
  updateBullets(state.enemyBullets, dt, state.room);

  // пули игрока → враги
  for (const b of state.bullets) {
    if (b.dead) continue;
    for (const e of state.enemies) {
      if (e.dead || e.spawnDelay > 0) continue;
      if (dist(b.x, b.y, e.x, e.y) < b.r + e.r) {
        const ang = Math.atan2(b.vy, b.vx);
        damageEnemy(e, b.damage, ang, { knockback: e.def.knockback ? 4 : 0 });
        spawnParticles(b.x, b.y, {
          count: 3, colors: ['#ffd060', '#ffffff'], speedMax: 40, life: 0.2
        });
        if (b.damage >= 2) {
          spawnFloater(e.x, e.y - e.r - 4, `${Math.round(b.damage)}`, '#ffd060');
        }
        if (e.dead) {
          state.kills++;
          state.dustThisRun += e.def.score ?? 1;
          spawnParticles(e.x, e.y, {
            count: 10, colors: [e.def.color, '#ffffff'], speedMax: 60, life: 0.4
          });
          state.shake = Math.max(state.shake, 0.08);
          handleEnemyDeath(e, state.enemies, (bullet) => state.bullets.push(bullet));
        }
        if (b.pierce > 0) b.pierce--;
        else b.dead = true;
        if (b.dead) break;
      }
    }
  }

  // вражеские пули → игрок
  for (const b of state.enemyBullets) {
    if (b.dead) continue;
    if (dist(b.x, b.y, state.player.x, state.player.y) < b.r + state.player.r) {
      if (damagePlayer(state.player, b.damage)) {
        spawnParticles(state.player.x, state.player.y, {
          count: 5, colors: ['#e04040', '#ffffff'], speedMax: 50, life: 0.3
        });
        state.shake = Math.max(state.shake, 0.15);
      }
      b.dead = true;
    }
  }

  pruneBullets(state.bullets);
  pruneBullets(state.enemyBullets);

  // чистка мёртвых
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

  updateParticles(dt);

  // зачистка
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
    state.shake = 0.4;
    spawnParticles(state.player.x, state.player.y, {
      count: 20, colors: ['#ffb060', '#e04040', '#ffffff'], speedMax: 80, life: 0.6
    });
    state.screen = 'gameover';
  }
}

// ============ ОТРИСОВКА ============

function getEnemySprite(type) {
  switch (type) {
    case 'slime': return SLIME;
    case 'shooter': return SHOOTER;
    case 'kamikaze': return KAMIKAZE;
    case 'tank': return TANK;
    case 'flyer': return FLYER;
    case 'summoner': return SUMMONER;
    case 'shielded': return SHIELDED;
    case 'ghost': return GHOST;
    case 'spider': return SPIDER;
    default: return SLIME;
  }
}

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
        drawTileSprite(ctx, WALL_TILE, px, py);
      } else {
        // случайный пол
        const idx = ((tx * 7 + ty * 13) % 4 === 0) ? (tx + ty) % FLOOR_TILES.length : 0;
        drawTileSprite(ctx, FLOOR_TILES[idx], px, py);
      }
    }
  }
}

function drawPlayerSprite() {
  const p = state.player;
  const sx = Math.round(p.x - state.camera.x);
  const sy = Math.round(p.y - state.camera.y) - 2;

  // тень
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 7, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // мигание неуязвимости
  const flicker = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0;
  if (flicker && p.invuln > 0.4) return;

  // анимация
  let sprite = PLAYER_IDLE;
  if (p.dashTime > 0) {
    sprite = PLAYER_WALK2;
  } else if (state.playerMoving) {
    const phase = Math.floor(state.playerAnimTime * 10) % 2;
    sprite = phase === 0 ? PLAYER_WALK1 : PLAYER_WALK2;
  }

  const flipX = Math.cos(p.facing) < -0.1;

  // свечение вокруг игрока
  const glowRadius = 14 + Math.sin(state.time * 4) * 1.5;
  const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowRadius);
  grad.addColorStop(0, 'rgba(255,180,100,0.35)');
  grad.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(sx - glowRadius, sy - glowRadius, glowRadius * 2, glowRadius * 2);

  drawSprite(ctx, sprite, sx, sy, {
    flipX,
    tint: p.invuln > 0 && flicker ? '#ffffff' : null
  });

  // индикатор рывка
  if (p.dashCooldown > 0) {
    const ratio = 1 - p.dashCooldown / p.dashCd;
    ctx.fillStyle = '#0b0b12';
    ctx.fillRect(sx - 6, sy + 10, 12, 2);
    ctx.fillStyle = '#80d0ff';
    ctx.fillRect(sx - 6, sy + 10, Math.round(12 * ratio), 2);
  }
}

function drawEnemySprites() {
  const camX = Math.round(state.camera.x);
  const camY = Math.round(state.camera.y);
  for (const e of state.enemies) {
    if (e.dead) continue;
    const sx = Math.round(e.x - camX);
    const sy = Math.round(e.y - camY) - 2;

    if (e.spawnDelay > 0) {
      const ratio = 1 - e.spawnDelay / 0.25;
      const r = Math.max(1, Math.round(e.r * ratio));
      ctx.fillStyle = '#a060ff';
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - r + 1, sy - r + 1, r * 2 - 2, 1);
      continue;
    }

    // тень
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + e.r - 1, e.r, e.r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprite = getEnemySprite(e.type);
    const flipX = Math.cos(e.facing) < -0.1;
    const tint = e.hitFlash > 0 ? '#ffffff' : (e.slowFactor && e.slowFactor < 1 ? '#80c0ff' : null);

    drawSprite(ctx, sprite, sx, sy, { flipX, tint });

    // HP бар
    if (e.maxHp >= 4 && e.hp < e.maxHp) {
      const w = Math.max(6, e.r * 2);
      const bx = sx - Math.floor(w / 2);
      const by = sy - e.r - 5;
      ctx.fillStyle = '#0b0b12';
      ctx.fillRect(bx - 1, by - 1, w + 2, 3);
      ctx.fillStyle = '#402020';
      ctx.fillRect(bx, by, w, 1);
      ctx.fillStyle = '#e04040';
      ctx.fillRect(bx, by, Math.round(w * (e.hp / e.maxHp)), 1);
    }
  }
}

function drawBulletsWithSprites() {
  const camX = Math.round(state.camera.x);
  const camY = Math.round(state.camera.y);
  for (const b of state.bullets) {
    if (b.dead) continue;
    const sx = Math.round(b.x - camX);
    const sy = Math.round(b.y - camY);
    // свечение
    ctx.fillStyle = 'rgba(255,208,96,0.3)';
    ctx.fillRect(sx - b.r - 1, sy - b.r - 1, b.r * 2 + 2, b.r * 2 + 2);
    ctx.fillStyle = b.color;
    ctx.fillRect(sx - b.r, sy - b.r, b.r * 2, b.r * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 1, 2, 2);
  }
  for (const b of state.enemyBullets) {
    if (b.dead) continue;
    const sx = Math.round(b.x - camX);
    const sy = Math.round(b.y - camY);
    ctx.fillStyle = 'rgba(255,96,255,0.3)';
    ctx.fillRect(sx - b.r - 1, sy - b.r - 1, b.r * 2 + 2, b.r * 2 + 2);
    ctx.fillStyle = b.color;
    ctx.fillRect(sx - b.r, sy - b.r, b.r * 2, b.r * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 1, 1, 1);
  }
}

function drawParticles() {
  const camX = Math.round(state.camera.x);
  const camY = Math.round(state.camera.y);
  for (const p of state.particles) {
    const sx = Math.round(p.x - camX);
    const sy = Math.round(p.y - camY);
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(sx, sy, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  for (const f of state.floaters) {
    const sx = Math.round(f.x - camX);
    const sy = Math.round(f.y - camY);
    const alpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    drawPixelText(ctx, f.text, sx, sy, { align: 'center', color: f.color, scale: 1, shadow: '#0b0b12' });
    ctx.globalAlpha = 1;
  }
}

function drawHUD() {
  const p = state.player;
  const hpX = 6;
  const hpY = 6;

  // фон HUD
  drawPanel(ctx, 2, 2, 60, 20, { bg: 'rgba(11,11,18,0.7)', border: '#2a2a3a', borderLight: '#3a3a52' });

  // сердца
  for (let i = 0; i < Math.floor(p.maxHp); i++) {
    const x = hpX + i * 6;
    const filled = i < Math.ceil(p.hp);
    drawHeart(ctx, x, hpY, filled ? '#e04040' : '#402020', filled ? '#ff6060' : '#602020');
  }

  // щит
  if (p.maxShield > 0) {
    for (let i = 0; i < p.maxShield; i++) {
      ctx.fillStyle = i < p.shield ? '#80d0ff' : '#203040';
      ctx.fillRect(hpX + i * 4, hpY + 9, 3, 3);
    }
  }

  // таймер + комната
  drawPixelText(ctx, `ВРЕМЯ ${state.time.toFixed(1)}`, VIEW_W - 6, 6, {
    align: 'right', color: '#a0a0b0', scale: 1, shadow: '#0b0b12'
  });
  drawPixelText(ctx, `КОМН ${state.roomsCleared + 1}`, VIEW_W - 6, 14, {
    align: 'right', color: '#a0a0b0', scale: 1, shadow: '#0b0b12'
  });
  drawPixelText(ctx, `ВРАГИ ${state.enemies.length}`, VIEW_W - 6, 22, {
    align: 'right', color: '#a0a0b0', scale: 1, shadow: '#0b0b12'
  });
}

function drawHeart(ctx, x, y, main, hi) {
  ctx.fillStyle = main;
  ctx.fillRect(x, y + 1, 1, 1);
  ctx.fillRect(x + 2, y + 1, 1, 1);
  ctx.fillRect(x, y + 2, 3, 2);
  ctx.fillRect(x + 1, y + 4, 1, 1);
  ctx.fillStyle = hi;
  ctx.fillRect(x, y + 1, 1, 1);
  ctx.fillRect(x, y + 2, 1, 1);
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

  // тряска
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 8;
    ctx.translate(
      Math.round(rand(-s, s)),
      Math.round(rand(-s, s))
    );
  }

  drawRoomBg();
  drawParticles();
  drawEnemySprites();
  drawBulletsWithSprites();
  drawPlayerSprite();

  ctx.restore();

  drawHUD();

  if (state.screen === 'cardChoice') {
    drawCardChoice(ctx, state.cardsOnScreen, state.hoverCard, -1);
  }
  if (state.screen === 'gameover') {
    drawGameOver(ctx, state.time, state.kills, state.dustThisRun);
  }
}

// ============ ВВОД ============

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
    const bw = 110;
    const bx = cx - bw / 2;
    state.hoverButton = null;
    if (hitTestButton(mx, my, bx, 110, bw, 18)) state.hoverButton = 'start';
    else if (hitTestButton(mx, my, bx, 132, bw, 18)) state.hoverButton = 'upgrades';
  } else if (state.screen === 'upgrades') {
    const defs = getUpgradeDefs();
    const keys = Object.keys(defs);
    state.hoverButton = null;
    for (let i = 0; i < keys.length; i++) {
      const y = 38 + i * 24;
      if (hitTestButton(mx, my, VIEW_W - 70, y + 3, 52, 14)) {
        state.hoverButton = keys[i];
        break;
      }
    }
    if (hitTestButton(mx, my, VIEW_W / 2 - 34, VIEW_H - 20, 68, 16)) {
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
    const bw = 110;
    const bx = cx - bw / 2;
    if (hitTestButton(mx, my, bx, 110, bw, 18)) { startRun(); return; }
    if (hitTestButton(mx, my, bx, 132, bw, 18)) { state.screen = 'upgrades'; state.hoverButton = null; return; }
  } else if (state.screen === 'upgrades') {
    const defs = getUpgradeDefs();
    const keys = Object.keys(defs);
    for (let i = 0; i < keys.length; i++) {
      const y = 38 + i * 24;
      if (hitTestButton(mx, my, VIEW_W - 70, y + 3, 52, 14)) {
        buyUpgrade(meta, keys[i]);
        return;
      }
    }
    if (hitTestButton(mx, my, VIEW_W / 2 - 34, VIEW_H - 20, 68, 16)) {
      state.screen = 'menu';
      state.hoverButton = null;
      return;
    }
  } else if (state.screen === 'cardChoice') {
    const idx = getCardAt(mx, my, state.cardsOnScreen);
    if (idx >= 0) chooseCard(idx);
  } else if (state.screen === 'gameover') {
    state.screen = 'menu';
  }
}

function chooseCard(idx) {
  if (idx < 0 || idx >= state.cardsOnScreen.length) return;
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
  state.particles = [];
  state.floaters = [];
  state.roomSpawnQueue = buildSpawnQueue(clearedCount);
  state.room.cleared = state.roomSpawnQueue.length === 0;
  state.screen = 'playing';
}

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  const pos = screenToCanvas(e.clientX, e.clientY);
  handleClick(pos.x, pos.y);
});

canvas.addEventListener('touchstart', (e) => {
  if (state.screen === 'playing') return;
  const t = e.changedTouches[0];
  if (!t) return;
  const pos = screenToCanvas(t.clientX, t.clientY);
  handleClick(pos.x, pos.y);
}, { passive: true });

window.addEventListener('keydown', (e) => {
  if (state.screen === 'cardChoice') {
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
      const idx = parseInt(e.code.slice(-1), 10) - 1;
      chooseCard(idx);
    }
  } else if (state.screen === 'gameover') {
    if (e.code === 'Space' || e.code === 'Enter') state.screen = 'menu';
  } else if (state.screen === 'menu') {
    if (e.code === 'Space' || e.code === 'Enter') startRun();
  }
});

// ============ ЦИКЛ ============

let last = now();
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (state.screen === 'playing') updatePlaying(dt);
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
