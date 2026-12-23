// js/ui.js

import { VIEW_W, VIEW_H, clamp } from './utils.js';
import { drawSprite, PAL } from './sprites.js';

// ============ ПИКСЕЛЬНЫЙ ШРИФТ 5x7 ============
// Каждый символ — 7 строк по 5 символов
const FONT = {
  ' ': ["     ","     ","     ","     ","     ","     ","     "],
  'A': [".###.","#...#","#...#","#####","#...#","#...#","#...#"],
  'B': ["####.","#...#","#...#","####.","#...#","#...#","####."],
  'C': [".####","#....","#....","#....","#....","#....",".####"],
  'D': ["####.","#...#","#...#","#...#","#...#","#...#","####."],
  'E': ["#####","#....","#....","####.","#....","#....","#####"],
  'F': ["#####","#....","#....","####.","#....","#....","#...."],
  'G': [".####","#....","#....","#.###","#...#","#...#",".####"],
  'H': ["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
  'I': ["#####","..#..","..#..","..#..","..#..","..#..","#####"],
  'J': ["####.","...#.","...#.","...#.","...#.","#..#.",".##.."],
  'K': ["#...#","#..#.","#.#..","##...","#.#..","#..#.","#...#"],
  'L': ["#....","#....","#....","#....","#....","#....","#####"],
  'M': ["#...#","##.##","#.#.#","#...#","#...#","#...#","#...#"],
  'N': ["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],
  'O': [".###.","#...#","#...#","#...#","#...#","#...#",".###."],
  'P': ["####.","#...#","#...#","####.","#....","#....","#...."],
  'Q': [".###.","#...#","#...#","#...#","#.#.#","#..#.",".##.#"],
  'R': ["####.","#...#","#...#","####.","#.#..","#..#.","#...#"],
  'S': [".####","#....","#....",".###.","....#","....#","####."],
  'T': ["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
  'U': ["#...#","#...#","#...#","#...#","#...#","#...#",".###."],
  'V': ["#...#","#...#","#...#","#...#","#...#",".#.#.","..#.."],
  'W': ["#...#","#...#","#...#","#...#","#.#.#","##.##","#...#"],
  'X': ["#...#","#...#",".#.#.","..#..",".#.#.","#...#","#...#"],
  'Y': ["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],
  'Z': ["#####","....#","...#.","..#..",".#...","#....","#####"],
  '0': [".###.","#...#","#..##","#.#.#","##..#","#...#",".###."],
  '1': ["..#..",".##..","..#..","..#..","..#..","..#..",".###."],
  '2': [".###.","#...#","....#","...#.","..#..",".#...","#####"],
  '3': ["####.","....#","....#",".###.","....#","....#","####."],
  '4': ["#..#.","#..#.","#..#.","#####","...#.","...#.","...#."],
  '5': ["#####","#....","####.","....#","....#","#...#",".###."],
  '6': [".###.","#....","#....","####.","#...#","#...#",".###."],
  '7': ["#####","....#","...#.","..#..","..#..","..#..","..#.."],
  '8': [".###.","#...#","#...#",".###.","#...#","#...#",".###."],
  '9': [".###.","#...#","#...#",".####","....#","....#",".###."],
  '.': ["     ","     ","     ","     ","     ","..#..","..#.."],
  ',': ["     ","     ","     ","     ","..#..","..#..",".#..."],
  '!': ["..#..","..#..","..#..","..#..","..#..",".....","..#.."],
  '?': [".###.","#...#","....#","...#.","..#..",".....","..#.."],
  ':': ["     ","..#..","..#..","     ","..#..","..#..","     "],
  '-': ["     ","     ","     ","#####","     ","     ","     "],
  '+': ["     ","..#..","..#..","#####","..#..","..#..","     "],
  '/': ["....#","....#","...#.","..#..",".#...","#....","#...."],
  '(': ["...#.","..#..",".#...",".#...",".#...","..#..","...#."],
  ')': [".#...","..#..","...#.","...#.","...#.","..#..",".#..."],
  '%': ["#...#","#..#.","..#..",".#...","#..#.","#...#","     "],
  '[': ["..#..","..#..","..#..","..#..","..#..","..#..","..#.."], // заглушка
  '>': ["#....",".#...","..#..","...#.","..#..",".#...","#...."],
  '<': ["....#","...#.","..#..",".#...","..#..","...#.","....#"]
};

const textCache = new Map();

export function drawPixelText(ctx, text, x, y, opts = {}) {
  const scale = opts.scale ?? 1;
  const color = opts.color ?? '#ffffff';
  const align = opts.align ?? 'left';
  const shadow = opts.shadow ?? null;
  const upper = String(text).toUpperCase();
  const charW = 6 * scale;
  const totalW = upper.length * charW - scale;

  let startX = x;
  if (align === 'center') startX = x - totalW / 2;
  else if (align === 'right') startX = x - totalW;

  if (shadow) {
    drawPixelText(ctx, text, startX + scale, y + scale, { ...opts, color: shadow, shadow: null, align: 'left' });
  }

  let cx = startX;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const glyph = FONT[ch] ?? FONT['?'];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '#') {
          ctx.fillStyle = color;
          ctx.fillRect(Math.round(cx + col * scale), Math.round(y + row * scale), scale, scale);
        }
      }
    }
    cx += charW;
  }
}

export function measurePixelText(text, scale = 1) {
  return String(text).length * 6 * scale - scale;
}

// ============ РАМКИ ============

export function drawPanel(ctx, x, y, w, h, opts = {}) {
  const bg = opts.bg ?? '#15152a';
  const border = opts.border ?? '#3a3a52';
  const borderLight = opts.borderLight ?? '#5a5a7a';
  const borderDark = opts.borderDark ?? '#0b0b12';

  // фон
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // внешняя тёмная рамка
  ctx.fillStyle = borderDark;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);

  // внутренняя светлая
  ctx.fillStyle = borderLight;
  ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillRect(x + 1, y + 1, 1, h - 2);
  ctx.fillStyle = border;
  ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
}

export function drawButton(ctx, x, y, w, h, label, hovered, active) {
  const bgTop = active ? '#4a6a9a' : hovered ? '#3a4a7a' : '#252540';
  const bgBot = active ? '#2a3a5a' : hovered ? '#1a2a4a' : '#15152a';
  ctx.fillStyle = bgBot;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = bgTop;
  ctx.fillRect(x, y, w, h / 2);
  // рамка
  ctx.fillStyle = active ? '#a0c0ff' : hovered ? '#7090d0' : '#3a3a52';
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = active ? '#3a5a8a' : '#0b0b12';
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x + w - 1, y, 1, h);
  // блик
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 1, y + 1, w - 2, 1);

  const scale = opts_scale(w, label);
  const tw = measurePixelText(label, scale);
  drawPixelText(ctx, label, x + w / 2, y + (h - 7 * scale) / 2, {
    align: 'center',
    color: active ? '#ffffff' : hovered ? '#e0e0ff' : '#c0c0d0',
    scale,
    shadow: '#0b0b12'
  });
}

function opts_scale(w, label) {
  const tw = measurePixelText(label, 1);
  if (tw + 6 > w) return 1;
  return 1;
}

// ============ КАРТЫ ============

export const CARD_ICONS = {
  damage_up: [
    "........",
    "......w.",
    ".....ww.",
    "....ww..",
    "...ww...",
    "..ww....",
    ".ww.....",
    "........"
  ],
  fire_rate: [
    "..y.....",
    "..y.....",
    ".yyy....",
    "yyyyy...",
    ".yyy....",
    "..y.....",
    "..y.....",
    "........"
  ],
  speed_up: [
    "........",
    ".bb.....",
    "..bb....",
    "...bbb..",
    "..bb....",
    ".bb.....",
    "........",
    "........"
  ],
  hp_up: [
    ".rr.rr.",
    "rrrrrrr",
    "rrrrrrr",
    ".rrrrr.",
    "..rrr..",
    "...r...",
    ".......",
    "......."
  ]
};

const DEFAULT_ICON = [
  "..wwww..",
  ".w....w.",
  "w..ww..w",
  "w..ww..w",
  "w......w",
  ".w....w.",
  "..wwww..",
  "........"
];

export function drawCardChoice(ctx, cards, hoverIndex, selectedIndex) {
  const cardW = 88;
  const cardH = 110;
  const gap = 8;
  const totalW = cards.length * cardW + (cards.length - 1) * gap;
  const startX = Math.floor((VIEW_W - totalW) / 2);
  const startY = Math.floor((VIEW_H - cardH) / 2);

  ctx.fillStyle = 'rgba(5,5,10,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawPixelText(ctx, 'ВЫБЕРИ НАГРАДУ', VIEW_W / 2, startY - 18, {
    align: 'center',
    color: '#e0e0ff',
    scale: 1,
    shadow: '#0b0b12'
  });

  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const x = startX + i * (cardW + gap);
    const y = startY;
    const hovered = hoverIndex === i;
    const selected = selectedIndex === i;
    const rarityColor = c.rarity === 'rare' ? '#ffd060'
      : c.rarity === 'uncommon' ? '#80d0ff'
      : '#c0c0d0';

    const lift = selected ? -4 : hovered ? -3 : 0;
    const yy = y + lift;

    // тень
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 2, yy + 2, cardW, cardH);

    // фон карты
    drawPanel(ctx, x, yy, cardW, cardH, {
      bg: selected ? '#2a2a4a' : hovered ? '#20203a' : '#15152a',
      border: hovered ? rarityColor : '#3a3a52',
      borderLight: hovered ? rarityColor : '#5a5a7a'
    });

    // верхняя полоса редкости
    ctx.fillStyle = rarityColor;
    ctx.fillRect(x + 3, yy + 3, cardW - 6, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(x + 3, yy + 3, cardW - 6, 1);

    // название
    drawPixelText(ctx, c.name, x + cardW / 2, yy + 10, {
      align: 'center',
      color: '#ffffff',
      scale: 1,
      shadow: '#0b0b12'
    });

    // иконка
    const icon = CARD_ICONS[c.id] ?? DEFAULT_ICON;
    const iconX = x + cardW / 2 - icon[0].length / 2;
    const iconY = yy + 26;
    // рамка иконки
    ctx.fillStyle = '#0b0b12';
    ctx.fillRect(x + cardW / 2 - 14, yy + 22, 28, 28);
    ctx.fillStyle = rarityColor;
    ctx.fillRect(x + cardW / 2 - 13, yy + 23, 26, 1);
    ctx.fillRect(x + cardW / 2 - 13, yy + 23, 1, 26);
    ctx.fillRect(x + cardW / 2 - 13, yy + 48, 26, 1);
    ctx.fillRect(x + cardW / 2 + 12, yy + 23, 1, 26);
    drawSprite(ctx, icon, x + cardW / 2, yy + 36, { scale: 2 });

    // описание
    ctx.save();
    drawWrappedText(ctx, c.desc, x + cardW / 2, yy + 60, cardW - 12, 8, rarityColor);
    ctx.restore();

    // номер
    drawPixelText(ctx, `[${i + 1}]`, x + cardW / 2, yy + cardH - 12, {
      align: 'center',
      color: rarityColor,
      scale: 1,
      shadow: '#0b0b12'
    });
  }
}

function drawWrappedText(ctx, text, cx, y, maxW, lineH, color) {
  // Разбиваем по словам, но наш шрифт 5px, поэтому просто режем по символам
  const upper = String(text).toUpperCase();
  const charW = 6;
  const charsPerLine = Math.max(1, Math.floor(maxW / charW));
  const words = upper.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (w.length > charsPerLine) {
      if (line) { lines.push(line); line = ''; }
      for (let i = 0; i < w.length; i += charsPerLine) {
        lines.push(w.slice(i, i + charsPerLine));
      }
      continue;
    }
    const test = line ? line + ' ' + w : w;
    if (test.length > charsPerLine) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  for (let i = 0; i < lines.length; i++) {
    drawPixelText(ctx, lines[i], cx, y + i * lineH, {
      align: 'center',
      color,
      scale: 1,
      shadow: '#0b0b12'
    });
  }
}

// ============ ЭКРАНЫ ============

export function drawMainMenu(ctx, meta, hoverButton) {
  // фон — градиент из пикселей
  ctx.fillStyle = '#0b0b12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // декоративные пиксели — звёзды
  for (let i = 0; i < 60; i++) {
    const sx = (i * 73) % VIEW_W;
    const sy = (i * 41) % VIEW_H;
    const bright = (i % 3) === 0;
    ctx.fillStyle = bright ? '#3a3a52' : '#1a1a26';
    ctx.fillRect(sx, sy, 1, 1);
  }

  // заголовок — крупный
  const cx = VIEW_W / 2;
  drawPixelText(ctx, 'DUNGEON', cx, 20, {
    align: 'center',
    color: '#ffb060',
    scale: 3,
    shadow: '#5a3a1b'
  });
  drawPixelText(ctx, 'DELVER', cx, 46, {
    align: 'center',
    color: '#ffb060',
    scale: 3,
    shadow: '#5a3a1b'
  });

  // декоративная линия
  ctx.fillStyle = '#3a3a52';
  ctx.fillRect(cx - 60, 74, 120, 1);
  ctx.fillStyle = '#ffb060';
  ctx.fillRect(cx - 6, 73, 12, 3);

  // статы
  drawPixelText(ctx, `ДУША: ${meta.dust}`, cx, 82, {
    align: 'center',
    color: '#ffd060',
    scale: 1,
    shadow: '#0b0b12'
  });
  drawPixelText(ctx, `ЗАБЕГОВ: ${meta.runs}  УБИТО: ${meta.totalKills}`, cx, 92, {
    align: 'center',
    color: '#a0a0c0',
    scale: 1,
    shadow: '#0b0b12'
  });

  // кнопки
  const bw = 110;
  const bh = 18;
  const bx = cx - bw / 2;
  drawButton(ctx, bx, 110, bw, bh, 'НАЧАТЬ ЗАБЕГ', hoverButton === 'start', false);
  drawButton(ctx, bx, 132, bw, bh, 'УЛУЧШЕНИЯ', hoverButton === 'upgrades', false);

  drawPixelText(ctx, 'WASD + МЫШЬ  SPACE - РЫВОК', cx, VIEW_H - 10, {
    align: 'center',
    color: '#5a5a7a',
    scale: 1
  });
}

export function drawUpgradesMenu(ctx, meta, defs, hoverButton, upgradeCostFn) {
  ctx.fillStyle = '#0b0b12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cx = VIEW_W / 2;
  drawPixelText(ctx, 'УЛУЧШЕНИЯ', cx, 8, {
    align: 'center',
    color: '#ffb060',
    scale: 2,
    shadow: '#5a3a1b'
  });
  drawPixelText(ctx, `ДУША: ${meta.dust}`, cx, 26, {
    align: 'center',
    color: '#ffd060',
    scale: 1,
    shadow: '#0b0b12'
  });

  const keys = Object.keys(defs);
  const startY = 38;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const def = defs[key];
    const level = meta.upgrades[key] ?? 0;
    const y = startY + i * 24;
    const maxed = level >= def.maxLevel;
    const cost = upgradeCostFn(meta, key);
    const canBuy = !maxed && meta.dust >= cost;

    drawPanel(ctx, 14, y, VIEW_W - 28, 20, {
      bg: hoverButton === key && canBuy ? '#252545' : '#15152a'
    });

    // название и уровень
    drawPixelText(ctx, `${def.name} ${level}/${def.maxLevel}`, 20, y + 3, {
      color: '#ffffff',
      scale: 1,
      shadow: '#0b0b12'
    });
    drawPixelText(ctx, def.desc, 20, y + 11, {
      color: '#8080a0',
      scale: 1
    });

    if (maxed) {
      drawPixelText(ctx, 'MAX', VIEW_W - 22, y + 6, {
        align: 'right',
        color: '#60d060',
        scale: 1,
        shadow: '#0b0b12'
      });
    } else {
      drawButton(ctx, VIEW_W - 70, y + 3, 52, 14, `${cost}`, hoverButton === key && canBuy, false);
      if (!canBuy) {
        ctx.fillStyle = 'rgba(11,11,18,0.55)';
        ctx.fillRect(VIEW_W - 70, y + 3, 52, 14);
      }
    }
  }

  drawButton(ctx, cx - 34, VIEW_H - 20, 68, 16, 'НАЗАД', hoverButton === 'back', false);
}

export function drawGameOver(ctx, time, kills, dust) {
  ctx.fillStyle = 'rgba(5,5,10,0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cx = VIEW_W / 2;
  drawPixelText(ctx, 'ТЫ ПАЛ', cx, 36, {
    align: 'center',
    color: '#e04040',
    scale: 3,
    shadow: '#5a1010'
  });

  drawPanel(ctx, cx - 60, 70, 120, 44);

  drawPixelText(ctx, `ВРЕМЯ: ${time.toFixed(1)}`, cx, 76, {
    align: 'center',
    color: '#c0c0d0',
    scale: 1
  });
  drawPixelText(ctx, `УБИТО: ${kills}`, cx, 86, {
    align: 'center',
    color: '#c0c0d0',
    scale: 1
  });
  drawPixelText(ctx, `ДУША: +${dust}`, cx, 96, {
    align: 'center',
    color: '#ffd060',
    scale: 1,
    shadow: '#0b0b12'
  });

  drawPixelText(ctx, 'SPACE / ТАП - В МЕНЮ', cx, 128, {
    align: 'center',
    color: '#80d0ff',
    scale: 1
  });
}

// ============ ХИТ-ТЕСТЫ ============

export function hitTestButton(mx, my, x, y, w, h) {
  return mx >= x && mx <= x + w && my >= y && my <= y + h;
}

export function getCardAt(mx, my, cards) {
  const cardW = 88;
  const cardH = 110;
  const gap = 8;
  const totalW = cards.length * cardW + (cards.length - 1) * gap;
  const startX = Math.floor((VIEW_W - totalW) / 2);
  const startY = Math.floor((VIEW_H - cardH) / 2);
  for (let i = 0; i < cards.length; i++) {
    const x = startX + i * (cardW + gap);
    if (mx >= x && mx <= x + cardW && my >= startY && my <= startY + cardH) {
      return i;
    }
  }
  return -1;
}
