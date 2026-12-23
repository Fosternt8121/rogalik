// js/rooms.js

import { TILE, randInt, choice } from './utils.js';

export const ROOM_W = 20;
export const ROOM_H = 12;

const PRESETS = [
  // 0 — пустая арена
  [
    "####################",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "####################"
  ],
  // 1 — две колонны
  [
    "####################",
    "#..................#",
    "#..................#",
    "#....##......##....#",
    "#....##......##....#",
    "#..................#",
    "#..................#",
    "#....##......##....#",
    "#....##......##....#",
    "#..................#",
    "#..................#",
    "####################"
  ],
  // 2 — крест
  [
    "####################",
    "#..................#",
    "#........##........#",
    "#........##........#",
    "#..................#",
    "#..##..........##..#",
    "#..##..........##..#",
    "#..................#",
    "#........##........#",
    "#........##........#",
    "#..................#",
    "####################"
  ],
  // 3 — коридор с нишами
  [
    "####################",
    "#..................#",
    "#.##............##.#",
    "#.##............##.#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#.##............##.#",
    "#.##............##.#",
    "#..................#",
    "####################"
  ],
  // 4 — углы
  [
    "####################",
    "#..................#",
    "#.##............##.#",
    "#.##............##.#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#.##............##.#",
    "#.##............##.#",
    "####################"
  ],
  // 5 — змейка
  [
    "####################",
    "#..................#",
    "#..####............#",
    "#..................#",
    "#............####..#",
    "#..................#",
    "#..####............#",
    "#..................#",
    "#............####..#",
    "#..................#",
    "#..................#",
    "####################"
  ],
  // 6 — остров
  [
    "####################",
    "#..................#",
    "#..................#",
    "#....##########....#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#..................#",
    "#....##########....#",
    "#..................#",
    "#..................#",
    "####################"
  ],
  // 7 — случайные блоки
  [
    "####################",
    "#..................#",
    "#....#......#......#",
    "#..................#",
    "#.........#........#",
    "#..#...............#",
    "#..............#...#",
    "#..................#",
    "#......#...........#",
    "#..................#",
    "#..................#",
    "####################"
  ]
];

export function generateRoom() {
  const preset = choice(PRESETS);
  const grid = preset.map((row) => row.split('').map((c) => (c === '#' ? 1 : 0)));

  const spawnPoints = [];
  for (let y = 2; y < ROOM_H - 2; y++) {
    for (let x = 2; x < ROOM_W - 2; x++) {
      if (grid[y][x] === 0) {
        spawnPoints.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 });
      }
    }
  }

  const centerX = Math.floor(ROOM_W / 2) * TILE + TILE / 2;
  const centerY = Math.floor(ROOM_H / 2) * TILE + TILE / 2;

  return {
    grid,
    spawnPoints,
    center: { x: centerX, y: centerY },
    doors: {
      north: false,
      south: false,
      east: false,
      west: false
    },
    cleared: false
  };
}

export function isWall(room, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= ROOM_W || ty >= ROOM_H) return true;
  return room.grid[ty][tx] === 1;
}

export function resolveCircle(room, x, y, r) {
  // Разрешает пересечение круга со стенами. Возвращает скорректированные координаты.
  let cx = x;
  let cy = y;
  const minTx = Math.floor((cx - r) / TILE);
  const maxTx = Math.floor((cx + r) / TILE);
  const minTy = Math.floor((cy - r) / TILE);
  const maxTy = Math.floor((cy + r) / TILE);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx < 0 || ty < 0 || tx >= ROOM_W || ty >= ROOM_H) {
        // за границей — выталкиваем внутрь
        const bx = tx * TILE;
        const by = ty * TILE;
        const nx = Math.max(bx, Math.min(cx, bx + TILE));
        const ny = Math.max(by, Math.min(cy, by + TILE));
        const dx = cx - nx;
        const dy = cy - ny;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < r && d > 0) {
          const push = (r - d);
          cx += (dx / d) * push;
          cy += (dy / d) * push;
        }
        continue;
      }
      if (room.grid[ty][tx] === 1) {
        const bx = tx * TILE;
        const by = ty * TILE;
        const nx = Math.max(bx, Math.min(cx, bx + TILE));
        const ny = Math.max(by, Math.min(cy, by + TILE));
        const dx = cx - nx;
        const dy = cy - ny;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < r) {
          if (d === 0) {
            // центр внутри стены — выталкиваем по кратчайшей стороне
            const left = cx - bx;
            const right = bx + TILE - cx;
            const top = cy - by;
            const bottom = by + TILE - cy;
            const m = Math.min(left, right, top, bottom);
            if (m === left) cx = bx - r;
            else if (m === right) cx = bx + TILE + r;
            else if (m === top) cy = by - r;
            else cy = by + TILE + r;
          } else {
            const push = r - d;
            cx += (dx / d) * push;
            cy += (dy / d) * push;
          }
        }
      }
    }
  }

  return { x: cx, y: cy };
}

export function roomPixelSize() {
  return { w: ROOM_W * TILE, h: ROOM_H * TILE };
}

export function pickSpawnPoint(room, awayFrom, minDist) {
  const candidates = room.spawnPoints.filter((p) => {
    const dx = p.x - awayFrom.x;
    const dy = p.y - awayFrom.y;
    return dx * dx + dy * dy >= minDist * minDist;
  });
  if (candidates.length === 0) return choice(room.spawnPoints);
  return choice(candidates);
}

export function pickSpawnPoints(room, count, awayFrom, minDist) {
  const result = [];
  const used = new Set();
  const pool = room.spawnPoints.filter((p) => {
    const dx = p.x - awayFrom.x;
    const dy = p.y - awayFrom.y;
    return dx * dx + dy * dy >= minDist * minDist;
  });
  if (pool.length === 0) return result;
  for (let i = 0; i < count; i++) {
    let tries = 0;
    while (tries < 20) {
      const p = choice(pool);
      const key = `${p.x},${p.y}`;
      if (!used.has(key)) {
        used.add(key);
        result.push(p);
        break;
      }
      tries++;
    }
  }
  return result;
}

export function roomIndexFromCount(count) {
  return count;
}
