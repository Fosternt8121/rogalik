// js/ui.js

import { VIEW_W, VIEW_H } from './utils.js';

export function drawText(ctx, text, x, y, opts = {}) {
  ctx.fillStyle = opts.color ?? '#ffffff';
  ctx.font = opts.font ?? '6px monospace';
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'top';
  ctx.fillText(text, x, y);
}

export function drawPanel(ctx, x, y, w, h, opts = {}) {
  ctx.fillStyle = opts.bg ?? 'rgba(11,11,18,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = opts.border ?? '#3a3a52';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawButton(ctx, x, y, w, h, label, hovered, active) {
  ctx.fillStyle = active ? '#3a5a8a' : hovered ? '#2a3a5a' : '#1a1a2a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = active ? '#80b0ff' : hovered ? '#5a7aaa' : '#3a3a52';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = active ? '#ffffff' : hovered ? '#e0e0ff' : '#c0c0d0';
  ctx.font = '6px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2);
}

export function drawCardChoice(ctx, cards, hoverIndex, selectedIndex) {
  const cardW = 88;
  const cardH = 110;
  const gap = 8;
  const totalW = cards.length * cardW + (cards.length - 1) * gap;
  const startX = Math.floor((VIEW_W - totalW) / 2);
  const startY = Math.floor((VIEW_H - cardH) / 2);

  // затемнение
  ctx.fillStyle = 'rgba(5,5,10,0.75)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawText(ctx, 'ВЫБЕРИ НАГРАДУ', VIEW_W / 2, startY - 14, {
    align: 'center',
    color: '#e0e0ff',
    font: '8px monospace'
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

    const lift = selected ? -3 : hovered ? -2 : 0;
    const yy = y + lift;

    ctx.fillStyle = selected ? '#2a2a4a' : hovered ? '#20203a' : '#15152a';
    ctx.fillRect(x, yy, cardW, cardH);

    ctx.strokeStyle = selected ? '#ffffff' : hovered ? rarityColor : '#3a3a52';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, yy + 0.5, cardW - 1, cardH - 1);

    // полоса редкости
    ctx.fillStyle = rarityColor;
    ctx.fillRect(x + 4, yy + 4, cardW - 8, 2);

    // название
    ctx.fillStyle = '#ffffff';
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(c.name, x + cardW / 2, yy + 12);

    // иконка-заглушка
    ctx.fillStyle = rarityColor;
    ctx.fillRect(x + cardW / 2 - 12, yy + 28, 24, 24);
    ctx.fillStyle = '#15152a';
    ctx.fillRect(x + cardW / 2 - 8, yy + 32, 16, 16);

    // описание
    ctx.fillStyle = '#a0a0c0';
    ctx.font = '5px monospace';
    wrapText(ctx, c.desc, x + cardW / 2, yy + 60, cardW - 12, 7);

    // номер
    ctx.fillStyle = rarityColor;
    ctx.font = '6px monospace';
    ctx.fillText(`[${i + 1}]`, x + cardW / 2, yy + cardH - 12);
  }
}

export function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lines = [];
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    const width = ctx.measureText(test).width;
    if (width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], cx, y + i * lineHeight);
  }
}

export function drawGameOver(ctx, time, kills, dust) {
  ctx.fillStyle = 'rgba(5,5,10,0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cx = VIEW_W / 2;
  drawText(ctx, 'ТЫ ПАЛ', cx, 40, { align: 'center', color: '#e04040', font: '12px monospace' });
  drawText(ctx, `Время: ${time.toFixed(1)}с`, cx, 64, { align: 'center', color: '#c0c0d0' });
  drawText(ctx, `Убито: ${kills}`, cx, 76, { align: 'center', color: '#c0c0d0' });
  drawText(ctx, `Пыль: +${dust}`, cx, 88, { align: 'center', color: '#ffd060' });
  drawText(ctx, 'Нажми SPACE / тапни', cx, 120, { align: 'center', color: '#80d0ff' });
}

export function drawMainMenu(ctx, meta, hoverButton) {
  ctx.fillStyle = '#0b0b12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cx = VIEW_W / 2;
  drawText(ctx, 'DUNGEON DELVER', cx, 24, { align: 'center', color: '#ffb060', font: '12px monospace' });
  drawText(ctx, `Пыль: ${meta.dust}`, cx, 44, { align: 'center', color: '#ffd060' });
  drawText(ctx, `Забегов: ${meta.runs}  Убито: ${meta.totalKills}`, cx, 54, { align: 'center', color: '#a0a0c0' });

  const bw = 100;
  const bh = 14;
  const bx = cx - bw / 2;
  drawButton(ctx, bx, 80, bw, bh, 'НАЧАТЬ ЗАБЕГ', hoverButton === 'start', false);
  drawButton(ctx, bx, 100, bw, bh, 'УЛУЧШЕНИЯ', hoverButton === 'upgrades', false);

  drawText(ctx, 'WASD + мышь, SPACE — рывок', cx, VIEW_H - 12, {
    align: 'center',
    color: 'rgba(160,160,192,0.6)',
    font: '5px monospace'
  });
}

export function drawUpgradesMenu(ctx, meta, defs, hoverButton, upgradeCostFn) {
  ctx.fillStyle = '#0b0b12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const cx = VIEW_W / 2;
  drawText(ctx, 'УЛУЧШЕНИЯ', cx, 12, { align: 'center', color: '#ffb060', font: '10px monospace' });
  drawText(ctx, `Пыль: ${meta.dust}`, cx, 26, { align: 'center', color: '#ffd060' });

  const keys = Object.keys(defs);
  const startY = 40;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const def = defs[key];
    const level = meta.upgrades[key] ?? 0;
    const y = startY + i * 22;
    const maxed = level >= def.maxLevel;
    const cost = upgradeCostFn(meta, key);
    const canBuy = !maxed && meta.dust >= cost;

    ctx.fillStyle = '#15152a';
    ctx.fillRect(20, y, VIEW_W - 40, 18);
    ctx.strokeStyle = '#3a3a52';
    ctx.strokeRect(20.5, y + 0.5, VIEW_W - 41, 17);

    ctx.fillStyle = '#ffffff';
    ctx.font = '6px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${def.name}  [${level}/${def.maxLevel}]`, 26, y + 3);

    ctx.fillStyle = '#a0a0c0';
    ctx.font = '5px monospace';
    ctx.fillText(def.desc, 26, y + 11);

    if (maxed) {
      ctx.fillStyle = '#60d060';
      ctx.textAlign = 'right';
      ctx.font = '6px monospace';
      ctx.fillText('MAX', VIEW_W - 28, y + 6);
    } else {
      const hovered = hoverButton === key;
      drawButton(ctx, VIEW_W - 74, y + 3, 46, 12,
        canBuy ? `${cost} пыли` : `${cost} пыли`,
        hovered && canBuy, false);
      if (!canBuy) {
        ctx.fillStyle = 'rgba(11,11,18,0.6)';
        ctx.fillRect(VIEW_W - 74, y + 3, 46, 12);
        ctx.fillStyle = '#a04040';
        ctx.textAlign = 'center';
        ctx.font = '6px monospace';
        ctx.fillText(`${cost}`, VIEW_W - 51, y + 6);
      }
    }
  }

  drawButton(ctx, cx - 30, VIEW_H - 20, 60, 14, 'НАЗАД', hoverButton === 'back', false);
}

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
