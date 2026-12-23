// js/meta.js

const STORAGE_KEY = 'dungeon-delver-meta-v1';

const DEFAULT_META = {
  dust: 0,
  upgrades: {
    hp: 0,
    damage: 0,
    fireRate: 0,
    speed: 0
  },
  bestTime: 0,
  runs: 0,
  totalKills: 0
};

const UPGRADE_DEFS = {
  hp: {
    name: 'Стойкость',
    desc: '+1 макс. HP за уровень',
    baseCost: 10,
    costMult: 1.6,
    maxLevel: 5
  },
  damage: {
    name: 'Мощь',
    desc: '+0.5 урон снаряда за уровень',
    baseCost: 15,
    costMult: 1.7,
    maxLevel: 5
  },
  fireRate: {
    name: 'Скорострельность',
    desc: '-5% задержка выстрела за уровень',
    baseCost: 12,
    costMult: 1.6,
    maxLevel: 5
  },
  speed: {
    name: 'Ловкость',
    desc: '+5% скорость движения за уровень',
    baseCost: 10,
    costMult: 1.5,
    maxLevel: 5
  }
};

export function loadMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefault();
    const data = JSON.parse(raw);
    return {
      ...cloneDefault(),
      ...data,
      upgrades: { ...DEFAULT_META.upgrades, ...(data.upgrades || {}) }
    };
  } catch (e) {
    return cloneDefault();
  }
}

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_META));
}

export function saveMeta(meta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch (e) {
    // игнор
  }
}

export function addDust(meta, amount) {
  meta.dust += amount;
  saveMeta(meta);
}

export function upgradeCost(meta, key) {
  const def = UPGRADE_DEFS[key];
  const level = meta.upgrades[key] ?? 0;
  return Math.floor(def.baseCost * Math.pow(def.costMult, level));
}

export function canUpgrade(meta, key) {
  const def = UPGRADE_DEFS[key];
  const level = meta.upgrades[key] ?? 0;
  if (level >= def.maxLevel) return false;
  return meta.dust >= upgradeCost(meta, key);
}

export function buyUpgrade(meta, key) {
  if (!canUpgrade(meta, key)) return false;
  meta.dust -= upgradeCost(meta, key);
  meta.upgrades[key] = (meta.upgrades[key] ?? 0) + 1;
  saveMeta(meta);
  return true;
}

export function getUpgradeDefs() {
  return UPGRADE_DEFS;
}

export function applyMetaToPlayer(player, meta) {
  const u = meta.upgrades;
  player.maxHp += u.hp;
  player.hp = player.maxHp;
  player.bulletDamage += u.damage * 0.5;
  player.shootRate *= Math.pow(0.95, u.fireRate);
  player.moveSpeedMult *= Math.pow(1.05, u.speed);
}

export function recordRun(meta, time, kills) {
  meta.runs += 1;
  meta.totalKills += kills;
  if (time > meta.bestTime) meta.bestTime = time;
  saveMeta(meta);
}
