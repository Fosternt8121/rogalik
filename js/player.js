// js/player.js

import { TILE, clamp, norm } from './utils.js';
import { resolveCircle } from './rooms.js';

export function createPlayer(x, y) {
  return {
    x, y,
    r: 5,
    speed: 70,
    hp: 6,
    maxHp: 6,
    invuln: 0,
    facing: 0,
    dashCooldown: 0,
    dashTime: 0,
    dashDirX: 0,
    dashDirY: 0,
    dashSpeed: 220,
    dashDuration: 0.14,
    dashCd: 0.6,
    shootCooldown: 0,
    shootRate: 0.22,
    bulletSpeed: 160,
    bulletDamage: 1,
    bulletCount: 1,
    bulletSpread: 0.12,
    bulletPierce: 0,
    bulletBounce: 0,
    bulletSize: 2,
    critChance: 0,
    critMult: 2,
    // мета-статы
    pickupRadius: 14,
    regen: 0,
    shield: 0,
    maxShield: 0,
    contactDamage: 0,
    slowAura: 0,
    moveSpeedMult: 1,
    dashInvuln: false,
    dashThroughEnemies: false
  };
}

export function updatePlayer(player, dt, room, input, aim, wantDash) {
  // Таймеры
  if (player.invuln > 0) player.invuln -= dt;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.shootCooldown > 0) player.shootCooldown -= dt;
  if (player.dashTime > 0) player.dashTime -= dt;

  // Рывок
  if (wantDash && player.dashCooldown <= 0) {
    let dx = input.x;
    let dy = input.y;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(aim.angle);
      dy = Math.sin(aim.angle);
    }
    const n = norm(dx, dy);
    player.dashDirX = n.x;
    player.dashDirY = n.y;
    player.dashTime = player.dashDuration;
    player.dashCooldown = player.dashCd;
    if (player.dashInvuln) player.invuln = Math.max(player.invuln, player.dashDuration);
  }

  let vx = 0;
  let vy = 0;
  if (player.dashTime > 0) {
    vx = player.dashDirX * player.dashSpeed;
    vy = player.dashDirY * player.dashSpeed;
  } else {
    const n = norm(input.x, input.y);
    vx = n.x * player.speed * player.moveSpeedMult;
    vy = n.y * player.speed * player.moveSpeedMult;
  }

  let nx = player.x + vx * dt;
  let ny = player.y + vy * dt;

  const resolved = resolveCircle(room, nx, ny, player.r);
  player.x = clamp(resolved.x, player.r, room.grid[0].length * TILE - player.r);
  player.y = clamp(resolved.y, player.r, room.grid.length * TILE - player.r);

  if (aim.active) {
    player.facing = aim.angle;
  }

  return player;
}

export function playerCanShoot(player) {
  return player.shootCooldown <= 0;
}

export function resetShootCooldown(player) {
  player.shootCooldown = player.shootRate;
}

export function damagePlayer(player, amount) {
  if (player.invuln > 0) return false;
  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, amount);
    player.shield -= absorbed;
    amount -= absorbed;
    if (amount <= 0) {
      player.invuln = 0.5;
      return true;
    }
  }
  player.hp -= amount;
  player.invuln = 0.8;
  return true;
}

export function healPlayer(player, amount) {
  player.hp = Math.min(player.maxHp, player.hp + amount);
}
