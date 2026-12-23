// js/cards.js

import { shuffle } from './utils.js';

export const CARDS = [
  {
    id: 'damage_up',
    name: 'Острый клинок',
    desc: '+1 урон снаряда',
    rarity: 'common',
    apply: (p) => { p.bulletDamage += 1; }
  },
  {
    id: 'fire_rate',
    name: 'Быстрый затвор',
    desc: '-15% задержка выстрела',
    rarity: 'common',
    apply: (p) => { p.shootRate *= 0.85; }
  },
  {
    id: 'speed_up',
    name: 'Лёгкие сапоги',
    desc: '+10% скорость движения',
    rarity: 'common',
    apply: (p) => { p.moveSpeedMult *= 1.1; }
  },
  {
    id: 'hp_up',
    name: 'Каменное сердце',
    desc: '+2 макс. HP и +2 HP',
    rarity: 'common',
    apply: (p) => { p.maxHp += 2; p.hp += 2; }
  },
  {
    id: 'bullet_speed',
    name: 'Тугая тетива',
    desc: '+20% скорость снаряда',
    rarity: 'common',
    apply: (p) => { p.bulletSpeed *= 1.2; }
  },
  {
    id: 'pierce',
    name: 'Пробивной наконечник',
    desc: 'Снаряды пробивают +1 врага',
    rarity: 'uncommon',
    apply: (p) => { p.bulletPierce += 1; }
  },
  {
    id: 'bounce',
    name: 'Рикошет',
    desc: 'Снаряды отражаются от стен +1 раз',
    rarity: 'uncommon',
    apply: (p) => { p.bulletBounce += 1; }
  },
  {
    id: 'double_shot',
    name: 'Двойной выстрел',
    desc: '+1 снаряд веером',
    rarity: 'uncommon',
    apply: (p) => { p.bulletCount += 1; }
  },
  {
    id: 'crit',
    name: 'Точный глаз',
    desc: '+15% шанс крита',
    rarity: 'uncommon',
    apply: (p) => { p.critChance += 0.15; }
  },
  {
    id: 'crit_mult',
    name: 'Смертельный удар',
    desc: '+50% крит-урон',
    rarity: 'rare',
    apply: (p) => { p.critMult += 0.5; }
  },
  {
    id: 'dash_cd',
    name: 'Второе дыхание',
    desc: '-25% перезарядка рывка',
    rarity: 'common',
    apply: (p) => { p.dashCd *= 0.75; }
  },
  {
    id: 'dash_invuln',
    name: 'Тень ветра',
    desc: 'Рывок даёт неуязвимость',
    rarity: 'rare',
    apply: (p) => { p.dashInvuln = true; }
  },
  {
    id: 'dash_through',
    name: 'Призрачный шаг',
    desc: 'Рывок проходит сквозь врагов',
    rarity: 'uncommon',
    apply: (p) => { p.dashThroughEnemies = true; }
  },
  {
    id: 'shield',
    name: 'Эгида',
    desc: '+2 щит (восстанавливается между комнатами)',
    rarity: 'uncommon',
    apply: (p) => { p.maxShield += 2; p.shield = p.maxShield; }
  },
  {
    id: 'regen',
    name: 'Живительная мазь',
    desc: '+0.5 HP/сек вне боя',
    rarity: 'rare',
    apply: (p) => { p.regen += 0.5; }
  },
  {
    id: 'pickup',
    name: 'Магнит',
    desc: '+50% радиус подбора',
    rarity: 'common',
    apply: (p) => { p.pickupRadius *= 1.5; }
  },
  {
    id: 'contact',
    name: 'Шипастая броня',
    desc: 'Враги получают 1 урон при контакте',
    rarity: 'uncommon',
    apply: (p) => { p.contactDamage += 1; }
  },
  {
    id: 'slow_aura',
    name: 'Морозная аура',
    desc: 'Враги рядом замедляются на 20%',
    rarity: 'rare',
    apply: (p) => { p.slowAura += 0.2; }
  },
  {
    id: 'triple_shot',
    name: 'Тройной залп',
    desc: '+1 снаряд, но +25% разброс',
    rarity: 'uncommon',
    apply: (p) => { p.bulletCount += 1; p.bulletSpread *= 1.25; }
  },
  {
    id: 'bullet_size',
    name: 'Тяжёлый снаряд',
    desc: '+1 размер снаряда',
    rarity: 'uncommon',
    apply: (p) => { p.bulletSize += 1; }
  }
];

const RARITY_WEIGHTS = {
  common: 60,
  uncommon: 30,
  rare: 10
};

export function pickCards(count = 3, taken = []) {
  const pool = CARDS.filter((c) => {
    // можно стакать всё кроме уникальных
    const uniqueIds = ['dash_invuln'];
    if (uniqueIds.includes(c.id) && taken.includes(c.id)) return false;
    return true;
  });

  const weighted = [];
  for (const c of pool) {
    const w = RARITY_WEIGHTS[c.rarity] ?? 10;
    for (let i = 0; i < w; i++) weighted.push(c);
  }
  const sh = shuffle(weighted);
  const result = [];
  const seen = new Set();
  for (const c of sh) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    result.push(c);
    if (result.length >= count) break;
  }
  return result;
}

export function applyCard(player, card) {
  card.apply(player);
}
