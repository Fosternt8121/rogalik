// js/enemies.js

import { TILE, dist, norm, clamp, rand } from './utils.js';
import { resolveCircle, ROOM_W, ROOM_H } from './rooms.js';
import { createBullet } from './bullets.js';

export const ENEMY_TYPES = {
  slime: {
    name: 'slime',
    hp: 3,
    r: 5,
    speed: 28,
    color: '#60d060',
    contactDamage: 1,
    ai: 'chase',
    splits: true,
    score: 1
  },
  shooter: {
    name: 'shooter',
    hp: 4,
    r: 5,
    speed: 30,
    color: '#d060d0',
    contactDamage: 1,
    ai: 'ranged',
    shootRate: 1.6,
    bulletSpeed: 90,
    keepDist: 70,
    score: 2
  },
  kamikaze: {
    name: 'kamikaze',
    hp: 2,
    r: 4,
    speed: 75,
    color: '#ff8020',
    contactDamage: 0,
    ai: 'kamikaze',
    explodeRadius: 22,
    explodeDamage: 2,
    score: 2
  },
  tank: {
    name: 'tank',
    hp: 14,
    r: 8,
    speed: 20,
    color: '#8080a0',
    contactDamage: 2,
    ai: 'chase',
    knockback: 90,
    score: 4
  },
  flyer: {
    name: 'flyer',
    hp: 3,
    r: 4,
    speed: 55,
    color: '#a060ff',
    contactDamage: 1,
    ai: 'flyer',
    ignoreWalls: true,
    shootRate: 2.2,
    bulletSpeed: 80,
    score: 2
  },
  summoner: {
    name: 'summoner',
    hp: 6,
    r: 6,
    speed: 18,
    color: '#40c0c0',
    contactDamage: 1,
    ai: 'summoner',
    summonRate: 3.0,
    summonType: 'slime',
    score: 3
  },
  shielded: {
    name: 'shielded',
    hp: 6,
    r: 6,
    speed: 26,
    color: '#c0a040',
    contactDamage: 1,
    ai: 'chase',
    shieldFront: true,
    score: 3
  },
  ghost: {
    name: 'ghost',
    hp: 3,
    r: 5,
    speed: 40,
    color: '#c0c0ff',
    contactDamage: 1,
    ai: 'ghost',
    ignoreWalls: true,
    score: 2
  },
  spider: {
    name: 'spider',
    hp: 3,
    r: 4,
    speed: 30,
    color: '#a04040',
    contactDamage: 1,
    ai: 'spider',
    leapCooldown: 1.5,
    leapSpeed: 130,
    score: 2
  }
};

export function spawnEnemy(type, x, y, opts = {}) {
  const def = ENEMY_TYPES[type];
  return {
    type,
    def,
    x, y,
    hp: opts.hp ?? def.hp,
    maxHp: opts.hp ?? def.hp,
    r: def.r,
    vx: 0, vy: 0,
    facing: 0,
    shootTimer: rand(0, def.shootRate ?? 2),
    summonTimer: rand(0, def.summonRate ?? 3),
    leapTimer: 0,
    leapTime: 0,
    leapDirX: 0,
    leapDirY: 0,
    hitFlash: 0,
    dead: false,
    spawnDelay: 0.25,
    isSummon: opts.isSummon ?? false
  };
}

function moveEnemy(e, dt, room) {
  const nx = e.x + e.vx * dt;
  const ny = e.y + e.vy * dt;
  if (e.def.ignoreWalls) {
    e.x = clamp(nx, e.r, ROOM_W * TILE - e.r);
    e.y = clamp(ny, e.r, ROOM_H * TILE - e.r);
  } else {
    const res = resolveCircle(room, nx, ny, e.r);
    e.x = res.x;
    e.y = res.y;
  }
}

export function updateEnemy(e, dt, room, player, bullets, spawnSummon) {
  if (e.dead) return;

  if (e.spawnDelay > 0) {
    e.spawnDelay -= dt;
    return;
  }

  if (e.hitFlash > 0) e.hitFlash -= dt;

  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const dir = norm(dx, dy);

  e.facing = Math.atan2(dy, dx);

  const ai = e.def.ai;
  e.vx = 0;
  e.vy = 0;

  if (ai === 'chase') {
    e.vx = dir.x * e.def.speed;
    e.vy = dir.y * e.def.speed;
  } else if (ai === 'ranged') {
    if (d > e.def.keepDist + 10) {
      e.vx = dir.x * e.def.speed;
      e.vy = dir.y * e.def.speed;
    } else if (d < e.def.keepDist - 10) {
      e.vx = -dir.x * e.def.speed;
      e.vy = -dir.y * e.def.speed;
    } else {
      e.vx = -dir.y * e.def.speed * 0.6;
      e.vy = dir.x * e.def.speed * 0.6;
    }
    e.shootTimer -= dt;
    if (e.shootTimer <= 0 && d < 140) {
      e.shootTimer = e.def.shootRate;
      const sp = e.def.bulletSpeed;
      bullets.push(createBullet(e.x, e.y, dir.x * sp, dir.y * sp, {
        from: 'enemy',
        damage: 1,
        color: '#ff60ff',
        life: 2.5
      }));
    }
  } else if (ai === 'kamikaze') {
    e.vx = dir.x * e.def.speed;
    e.vy = dir.y * e.def.speed;
    if (d < e.r + player.r + 4) {
      // взрыв
      e.explodeNow = true;
    }
  } else if (ai === 'flyer') {
    const t = performance.now() / 1000;
    const perpX = -dir.y;
    const perpY = dir.x;
    const wobble = Math.sin(t * 4 + e.x * 0.1) * 0.8;
    e.vx = (dir.x + perpX * wobble) * e.def.speed;
    e.vy = (dir.y + perpY * wobble) * e.def.speed;
    e.shootTimer -= dt;
    if (e.shootTimer <= 0 && d < 120) {
      e.shootTimer = e.def.shootRate;
      const sp = e.def.bulletSpeed;
      bullets.push(createBullet(e.x, e.y, dir.x * sp, dir.y * sp, {
        from: 'enemy',
        damage: 1,
        color: '#a060ff',
        life: 2.5
      }));
    }
  } else if (ai === 'summoner') {
    if (d < 100) {
      e.vx = -dir.x * e.def.speed;
      e.vy = -dir.y * e.def.speed;
    } else if (d > 160) {
      e.vx = dir.x * e.def.speed;
      e.vy = dir.y * e.def.speed;
    }
    e.summonTimer -= dt;
    if (e.summonTimer <= 0) {
      e.summonTimer = e.def.summonRate;
      if (spawnSummon) {
        const offsetAngle = rand(0, Math.PI * 2);
        const ox = e.x + Math.cos(offsetAngle) * 14;
        const oy = e.y + Math.sin(offsetAngle) * 14;
        spawnSummon(e.def.summonType, ox, oy);
      }
    }
  } else if (ai === 'ghost') {
    e.vx = dir.x * e.def.speed;
    e.vy = dir.y * e.def.speed;
    // телепорт при большом расстоянии
    if (d > 150) {
      e.teleportTimer = (e.teleportTimer ?? 2) - dt;
      if (e.teleportTimer <= 0) {
        e.teleportTimer = 2;
        const ang = rand(0, Math.PI * 2);
        const tx = clamp(player.x + Math.cos(ang) * 50, e.r + 4, ROOM_W * TILE - e.r - 4);
        const ty = clamp(player.y + Math.sin(ang) * 50, e.r + 4, ROOM_H * TILE - e.r - 4);
        e.x = tx;
        e.y = ty;
      }
    }
  } else if (ai === 'spider') {
    e.leapTimer -= dt;
    if (e.leapTime > 0) {
      e.leapTime -= dt;
      e.vx = e.leapDirX * e.def.leapSpeed;
      e.vy = e.leapDirY * e.def.leapSpeed;
    } else {
      e.vx = dir.x * e.def.speed;
      e.vy = dir.y * e.def.speed;
      if (e.leapTimer <= 0 && d < 60 && d > 15) {
        e.leapTimer = e.def.leapCooldown;
        e.leapTime = 0.35;
        e.leapDirX = dir.x;
        e.leapDirY = dir.y;
      }
    }
  }

  moveEnemy(e, dt, room);
}

export function damageEnemy(e, amount, fromAngle, opts = {}) {
  if (e.dead) return;
  if (e.def.shieldFront && fromAngle !== undefined) {
    const dir = norm(Math.cos(e.facing), Math.sin(e.facing));
    const hitDir = { x: Math.cos(fromAngle), y: Math.sin(fromAngle) };
    // удар спереди — блок
    const dot = dir.x * hitDir.x + dir.y * hitDir.y;
    // front: враг "смотрит" на игрока, значит удар идёт в его лицо если dot > 0
    if (dot > 0.3) {
      e.hitFlash = 0.08;
      return;
    }
  }
  e.hp -= amount;
  e.hitFlash = 0.12;
  if (opts.knockback) {
    e.x += Math.cos(fromAngle) * opts.knockback;
    e.y += Math.sin(fromAngle) * opts.knockback;
  }
  if (e.hp <= 0) {
    e.dead = true;
  }
}

export function drawEnemy(ctx, e, camX, camY) {
  if (e.dead) return;
  const sx = Math.round(e.x - camX);
  const sy = Math.round(e.y - camY);

  if (e.spawnDelay > 0) {
    const ratio = 1 - e.spawnDelay / 0.25;
    ctx.fillStyle = `rgba(255,255,255,${0.3 * (1 - ratio)})`;
    ctx.fillRect(sx - e.r, sy - e.r, e.r * 2, e.r * 2);
    return;
  }

  // тень
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + e.r - 1, e.r, e.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // тело
  let color = e.def.color;
  if (e.hitFlash > 0) color = '#ffffff';
  ctx.fillStyle = color;
  ctx.fillRect(sx - e.r, sy - e.r, e.r * 2, e.r * 2);

  // глаза
  const fx = Math.cos(e.facing);
  const fy = Math.sin(e.facing);
  ctx.fillStyle = '#0b0b12';
  const eyeOff = Math.max(1, e.r - 3);
  ctx.fillRect(sx - eyeOff + Math.round(fx * 2), sy - eyeOff + Math.round(fy * 2), 1, 1);
  ctx.fillRect(sx + eyeOff - 1 + Math.round(fx * 2), sy - eyeOff + Math.round(fy * 2), 1, 1);

  // HP бар для крупных
  if (e.maxHp >= 6 && e.hp < e.maxHp) {
    const w = e.r * 2;
    const bx = sx - e.r;
    const by = sy - e.r - 4;
    ctx.fillStyle = '#402020';
    ctx.fillRect(bx, by, w, 1);
    ctx.fillStyle = '#e04040';
    ctx.fillRect(bx, by, Math.round(w * (e.hp / e.maxHp)), 1);
  }
}

export function handleEnemyDeath(e, enemies, spawnBullet) {
  if (e.def.splits && !e.isSummon) {
    for (let i = 0; i < 2; i++) {
      const ang = (Math.PI * 2 * i) / 2 + rand(-0.3, 0.3);
      const child = spawnEnemy('slime', e.x + Math.cos(ang) * 6, e.y + Math.sin(ang) * 6, {
        hp: Math.max(1, Math.floor(e.maxHp / 2)),
        isSummon: true
      });
      child.spawnDelay = 0.1;
      enemies.push(child);
    }
  }
}

export function checkExplosion(e, player, enemies, damageEnemy, damagePlayer) {
  // для kamikaze
  if (e.def.ai !== 'kamikaze' || e.dead) return;
  if (e.explodeNow) {
    e.dead = true;
    const R = e.def.explodeRadius;
    // урон игроку
    const d = dist(e.x, e.y, player.x, player.y);
    if (d < R + player.r) {
      damagePlayer(player, e.def.explodeDamage);
    }
    // урон своим
    for (const other of enemies) {
      if (other === e || other.dead) continue;
      if (dist(e.x, e.y, other.x, other.y) < R + other.r) {
        damageEnemy(other, 2, Math.atan2(other.y - e.y, other.x - e.x));
      }
    }
    // эффект взрыва
    e.explosionVisual = { x: e.x, y: e.y, r: R, t: 0.2 };
  }
}
