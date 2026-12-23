// js/sprites.js

import { TILE } from './utils.js';

// Палитра
export const PAL = {
  '.': null,
  'k': '#0b0b12',
  'w': '#ffffff',
  'g': '#c0c0d0',
  'G': '#8080a0',
  'd': '#3a3a52',
  'D': '#1a1a26',
  'b': '#5a8ad0',
  'B': '#3a5a8a',
  'r': '#e04040',
  'R': '#802020',
  'o': '#ffb060',
  'O': '#ff8020',
  'y': '#ffd060',
  'Y': '#c09030',
  'n': '#8b5a2b',
  'N': '#5a3a1b',
  's': '#ffd090',
  'S': '#c09060',
  'p': '#d060d0',
  'P': '#803080',
  'c': '#40c0c0',
  'C': '#208080',
  'l': '#60d060',
  'L': '#308030',
  'v': '#a060ff',
  'V': '#6020a0',
  'e': '#ff5050',
  'E': '#a02020',
  'm': '#a04040',
  'M': '#602020',
  'h': '#c0c0ff',
  'H': '#8080c0',
  't': '#c0a040',
  'T': '#806020',
  'f': '#ffb060',
  'F': '#c07030',
  'i': '#80d0ff',
  'I': '#4080c0'
};

// Рисует спрайт-матрицу по пикселям
export function drawSprite(ctx, sprite, x, y, opts = {}) {
  const flipX = opts.flipX ?? false;
  const scale = opts.scale ?? 1;
  const alpha = opts.alpha ?? 1;
  const tint = opts.tint ?? null;
  const h = sprite.length;
  const w = sprite[0].length;

  if (alpha < 1) ctx.globalAlpha = alpha;
  for (let row = 0; row < h; row++) {
    const line = sprite[row];
    for (let col = 0; col < w; col++) {
      const ch = line[flipX ? w - 1 - col : col];
      if (ch === '.' || ch === ' ') continue;
      const color = tint ?? PAL[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(x - (w * scale) / 2 + col * scale),
        Math.round(y - (h * scale) / 2 + row * scale),
        scale, scale
      );
    }
  }
  if (alpha < 1) ctx.globalAlpha = 1;
}

export function spriteSize(sprite) {
  return { w: sprite[0].length, h: sprite.length };
}

// ============ ИГРОК ============
// 12x14, центр (6, 7)
export const PLAYER_IDLE = [
  "....kkkk....",
  "...kssssk...",
  "..kssssssk..",
  "..kssssssk..",
  "..kskskssk..",
  "..kssssssk..",
  "...kssssk...",
  "..koooooook.",
  ".koooooooook",
  ".koooyyooook",
  ".kkoooooookk",
  "..kkoooookk.",
  "..ksskkssk..",
  "..kkk..kkk.."
];

export const PLAYER_WALK1 = [
  "....kkkk....",
  "...kssssk...",
  "..kssssssk..",
  "..kssssssk..",
  "..kskskssk..",
  "..kssssssk..",
  "...kssssk...",
  "..koooooook.",
  ".koooooooook",
  ".koooyyooook",
  ".kkoooooookk",
  "..kkoooookk.",
  ".kssk..kssk.",
  ".kkk....kkk."
];

export const PLAYER_WALK2 = [
  "....kkkk....",
  "...kssssk...",
  "..kssssssk..",
  "..kssssssk..",
  "..kskskssk..",
  "..kssssssk..",
  "...kssssk...",
  "..koooooook.",
  ".koooooooook",
  ".koooyyooook",
  ".kkoooooookk",
  "..kkoooookk.",
  "..ksskkssk..",
  "...kkkkkk..."
];

// ============ ВРАГИ ============

export const SLIME = [
  "..kkkkkk..",
  ".kllllllk.",
  "kllwllwllk",
  "kllllllllk",
  "kllllllllk",
  ".kllllllk.",
  "..kkkkkk.."
];

export const SHOOTER = [
  "..kkkkkk..",
  ".kppppppk.",
  "kppwppwppk",
  "kppppppppk",
  "kppkkkkppk",
  ".kppppppk.",
  "..kkkkkk.."
];

export const KAMIKAZE = [
  "..kkkkkk..",
  ".koooooOk.",
  "koowOwoook",
  "kooOOOOook",
  "kooOOOOook",
  ".koooooOk.",
  "..kkkkkk.."
];

export const TANK = [
  "...kkkkkkkk...",
  "..kGGGGGGGGk..",
  ".kGGGGGGGGGGk.",
  "kGGwwGGGGwwGGk",
  "kGGGGGGGGGGGGk",
  "kGGGGGGGGGGGGk",
  "kGGkkkkkkkkGGk",
  "kGGGGGGGGGGGGk",
  ".kGGGGGGGGGGk.",
  "..kGGGGGGGGk..",
  "...kkkkkkkk..."
];

export const FLYER = [
  "..kkkkkk..",
  ".kvvvvvvk.",
  "kvvwvvwvvk",
  "kvvvvvvvvk",
  ".kvvvvvvk.",
  "..kkkkkk..",
  ".k.k..k.k."
];

export const SUMMONER = [
  "...kkkkkk...",
  "..kcccccck..",
  ".kcccccccck.",
  "kccwccccwcck",
  "kcccccccccck",
  "kccckkkkccck",
  ".kcccccccck.",
  "..kcccccck..",
  "...kkkkkk..."
];

export const SHIELDED = [
  "..kkkkkk..",
  ".ktwwwwtk.",
  "ktwwwwwwtk",
  "ktwttttwtk",
  "ktwttttwtk",
  "ktwwwwwwtk",
  ".ktwwwwtk.",
  "..kkkkkk.."
];

export const GHOST = [
  "..kkkkkk..",
  ".khhhhhhk.",
  "khhwhhwhhk",
  "khhhhhhhhk",
  "khhkhhkhhk",
  ".khhhhhhk.",
  "..khhhhk..",
  ".k.k..k.k."
];

export const SPIDER = [
  "k..kkkk..k",
  ".kkmmmmkk.",
  "kmmwmmwmmk",
  "kmmmmmmmmk",
  ".kmmmmmmk.",
  "k..kkkk..k"
];

// ============ БОСС ============
export const BOSS_GOLEM = [
  "....kkkkkkkkkkkk....",
  "...kttttttttttttk...",
  "..kttttttttttttttk..",
  ".kttttttttttttttttk.",
  ".ktttwwttttttwwtttk.",
  ".ktttwwttttttwwtttk.",
  ".kttttttttttttttttk.",
  ".ktttkkkkkkkkkktttk.",
  ".kttttttttttttttttk.",
  "..kttttttttttttttk..",
  "..kttttttttttttttk..",
  ".kttttkkkkkkkkttttk.",
  ".kttttk......kttttk.",
  ".kttttk......kttttk.",
  "..kkkk........kkkk.."
];

// ============ ТАЙЛЫ ============
export const WALL_TILE = [
  "dddddddddddddddd",
  "dGGGGGGGGGGGGGGd",
  "dGddddddddddddGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGdDDDDDDDDDDdGd",
  "dGddddddddddddGd",
  "dGGGGGGGGGGGGGGd",
  "dddddddddddddddd"
];

export const FLOOR_TILES = [
  [
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD"
  ],
  [
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDdDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD"
  ],
  [
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDdDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD",
    "DDDDDDDDDDDDDDDD"
  ]
];

// Кэш отрисованных спрайтов (для скорости)
const tileCache = new Map();

export function drawTileSprite(ctx, sprite, x, y) {
  const key = sprite;
  let canvas = tileCache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = sprite[0].length;
    canvas.height = sprite.length;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    for (let row = 0; row < sprite.length; row++) {
      for (let col = 0; col < sprite[row].length; col++) {
        const ch = sprite[row][col];
        if (ch === '.' || ch === ' ') continue;
        const color = PAL[ch];
        if (!color) continue;
        c.fillStyle = color;
        c.fillRect(col, row, 1, 1);
      }
    }
    tileCache.set(key, canvas);
  }
  ctx.drawImage(canvas, Math.round(x), Math.round(y));
}
