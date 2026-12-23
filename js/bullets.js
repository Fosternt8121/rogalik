// js/bullets.js

import { TILE } from './utils.js';
import { ROOM_W, ROOM_H } from './rooms.js';

export function createBullet(x, y, vx, vy, opts = {}) {
  return {
    x, y,
    vx, vy,
    r: opts.r ?? 2,
    damage: opts.damage ?? 1,
    from: opts.from ?? 'player',
    pierce: opts.pierce ?? 0,
    bounce: opts.bounce ?? 0,
    life: opts.life ?? 2.0,
    color: opts.color ?? (opts.from === 'enemy' ? '#ff5050' : '#ffd060'),
    dead: false
  };
}

export function updateBullets(bullets, dt, room) {
  for (const b of bullets) {
    if (b.dead) continue;
    b.life -= dt;
    if (b.life <= 0) {
      b.dead = true;
      continue;
    }

    let nx = b.x + b.vx * dt;
    let ny = b.y + b.vy * dt;

    const tx = Math.floor(nx / TILE);
    const ty = Math.floor(ny / TILE);
    const hitWall = tx < 0 || ty < 0 || tx >= ROOM_W || ty >= ROOM_H || room.grid[ty][tx] === 1;

    if (hitWall) {
      if (b.bounce > 0) {
        b.bounce--;
        const txOld = Math.floor(b.x / TILE);
        const tyOld = Math.floor(b.y / TILE);
        const hitX = tx !== txOld;
        const hitY = ty !== tyOld;
        if (hitX) b.vx = -b.vx;
        if (hitY) b.vy = -b.vy;
        if (!hitX && !hitY) {
          b.vx = -b.vx;
          b.vy = -b.vy;
        }
        // не двигаем в стену
        continue;
      } else {
        b.dead = true;
        continue;
      }
    }

    b.x = nx;
    b.y = ny;
  }
}

export function drawBullets(ctx, bullets, camX, camY) {
  for (const b of bullets) {
    if (b.dead) continue;
    const sx = Math.round(b.x - camX);
    const sy = Math.round(b.y - camY);
    ctx.fillStyle = b.color;
    ctx.fillRect(sx - b.r, sy - b.r, b.r * 2, b.r * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(sx - 1, sy - 1, 1, 1);
  }
}

export function pruneBullets(bullets) {
  let write = 0;
  for (let i = 0; i < bullets.length; i++) {
    if (!bullets[i].dead) {
      bullets[write++] = bullets[i];
    }
  }
  bullets.length = write;
}
