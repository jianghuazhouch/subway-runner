import { INITIAL_HOVERBOARD_STOCK, POWERUP_DURATIONS } from './constants.js';

export const STORAGE_COINS_KEY = 'subway_dash_total_coins_v1';
export const STORAGE_SHOP_KEY = 'subway_dash_shop_v1';

export const SHOP_CONSUMABLES = [
  {
    id: 'hoverboard_1',
    itemKey: 'hoverboards',
    amount: 1,
    price: 50,
    icon: '🛹',
    name: '滑板护盾 x1',
    desc: '碰撞时抵挡一次失误并清障保命',
  },
  {
    id: 'hoverboard_3',
    itemKey: 'hoverboards',
    amount: 3,
    price: 120,
    icon: '🛹',
    name: '滑板特惠包 x3',
    desc: '一次囤 3 块滑板，省 30 金币',
  },
  {
    id: 'headstart_1',
    itemKey: 'headstarts',
    amount: 1,
    price: 120,
    icon: '🚀',
    name: '超级起跑 x1',
    desc: '开局 6 秒内按 E 或点击按钮直接高空喷射起飞',
  },
  {
    id: 'booster_1',
    itemKey: 'boosters',
    amount: 1,
    price: 100,
    icon: '⚡',
    name: '得分倍增卡 x1',
    desc: '开局 6 秒内按 Q 或点击按钮让本局基础倍率 +2',
  },
];

export const SHOP_UPGRADES = [
  {
    key: 'jetpack',
    icon: '🚀',
    name: '喷射背包时长',
    desc: '每级延长高空飞行时间 +2.0 秒',
    base: POWERUP_DURATIONS.jetpack,
    step: 2.0,
    costs: [60, 120, 220, 360, 550],
  },
  {
    key: 'sneakers',
    icon: '👟',
    name: '超级跑鞋时长',
    desc: '每级延长跳上车顶能力 +2.5 秒',
    base: POWERUP_DURATIONS.sneakers,
    step: 2.5,
    costs: [50, 100, 180, 300, 480],
  },
  {
    key: 'magnet',
    icon: '🧲',
    name: '金币磁铁时长',
    desc: '每级延长全轨吸金时间 +2.5 秒',
    base: POWERUP_DURATIONS.magnet,
    step: 2.5,
    costs: [60, 120, 220, 360, 550],
  },
  {
    key: 'multiplier',
    icon: '⭐',
    name: '双倍得分时长',
    desc: '每级延长 x2 得分加成 +2.5 秒',
    base: POWERUP_DURATIONS.multiplier,
    step: 2.5,
    costs: [50, 100, 180, 300, 480],
  },
];

export const SHOP_SKINS = [
  {
    id: 'classic_jake',
    name: '经典杰克',
    desc: '红白棒球帽 · 白卫衣 · 蓝牛仔马甲',
    price: 0,
    colors: {
      capMain: '#e53935',
      capPanel: '#ffffff',
      hoodie: '#f5f7fa',
      hoodieShade: '#dce3ec',
      vest: '#2f6fb3',
      vestDark: '#21528a',
      jeans: '#255899',
      jeansCuff: '#5c8ec9',
      shoes: '#e53935',
    },
  },
  {
    id: 'street_dark',
    name: '暗夜街头',
    desc: '黑金潮帽 · 炭黑卫衣 · 绯红马甲',
    price: 150,
    colors: {
      capMain: '#1f242d',
      capPanel: '#ffd54f',
      hoodie: '#2d333f',
      hoodieShade: '#1c2028',
      vest: '#c62828',
      vestDark: '#8e1b1b',
      jeans: '#1a1d24',
      jeansCuff: '#3d4554',
      shoes: '#263238',
    },
  },
  {
    id: 'cyber_neon',
    name: '霓虹赛博',
    desc: '电光青帽 · 紫罗兰马甲 · 荧光粉鞋',
    price: 280,
    colors: {
      capMain: '#00e5ff',
      capPanel: '#e0f7fa',
      hoodie: '#f0f8ff',
      hoodieShade: '#cbe4ff',
      vest: '#7c4dff',
      vestDark: '#512da8',
      jeans: '#1a237e',
      jeansCuff: '#536dfe',
      shoes: '#ff3b7f',
    },
  },
  {
    id: 'gold_star',
    name: '黄金冠军',
    desc: '耀金冠军帽 · 皇室金马甲 · 冠军金鞋',
    price: 450,
    metallic: true,
    colors: {
      capMain: '#ffb300',
      capPanel: '#fff8e1',
      hoodie: '#ffffff',
      hoodieShade: '#f5e7b2',
      vest: '#f9a825',
      vestDark: '#c67c00',
      jeans: '#1e3a8a',
      jeansCuff: '#60a5fa',
      shoes: '#ffca28',
    },
  },
];

export const SHOP_BOARDS = [
  {
    id: 'neon_cyan',
    name: '经典霓虹',
    desc: '标准护盾：撞击障碍时抵挡 1 次伤害',
    price: 0,
    ability: 'none',
    colors: { deck: '#00e5ff', stripe: '#ff3b7f' },
  },
  {
    id: 'flame_red',
    name: '烈焰风暴',
    desc: '踩板跳跃高度 +18%，轻松飞跃低矮路障',
    price: 160,
    ability: 'super_jump',
    colors: { deck: '#ff3d00', stripe: '#ffd52e' },
  },
  {
    id: 'aurora_violet',
    name: '星际极光',
    desc: '滑板护盾持续时间额外 +5 秒',
    price: 260,
    ability: 'long_shield',
    colors: { deck: '#9c27b0', stripe: '#00e676' },
  },
  {
    id: 'golden_bolt',
    name: '黄金闪电',
    desc: '踩板滑行时自带近距离自动吸金效果',
    price: 420,
    ability: 'mini_magnet',
    colors: { deck: '#ffd52e', stripe: '#00b0ff' },
  },
];

export class ShopStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.state = this.load();
  }

  load() {
    const savedCoins = Number(this.storage?.getItem(STORAGE_COINS_KEY) || 0);
    let parsed = null;
    try {
      const raw = this.storage?.getItem(STORAGE_SHOP_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }

    const upgrades = parsed?.upgrades || {};
    const inventory = parsed?.inventory || {};
    const ownedSkins = Array.isArray(parsed?.ownedSkins) && parsed.ownedSkins.length > 0
      ? parsed.ownedSkins
      : ['classic_jake'];
    if (!ownedSkins.includes('classic_jake')) ownedSkins.unshift('classic_jake');

    const ownedBoards = Array.isArray(parsed?.ownedBoards) && parsed.ownedBoards.length > 0
      ? parsed.ownedBoards
      : ['neon_cyan'];
    if (!ownedBoards.includes('neon_cyan')) ownedBoards.unshift('neon_cyan');

    const equippedSkin = ownedSkins.includes(parsed?.equippedSkin) ? parsed.equippedSkin : 'classic_jake';
    const equippedBoard = ownedBoards.includes(parsed?.equippedBoard) ? parsed.equippedBoard : 'neon_cyan';

    return {
      coins: Math.max(0, Number.isFinite(savedCoins) ? savedCoins : 0),
      inventory: {
        hoverboards: Math.max(0, Number(inventory.hoverboards ?? INITIAL_HOVERBOARD_STOCK)),
        headstarts: Math.max(0, Number(inventory.headstarts ?? 0)),
        boosters: Math.max(0, Number(inventory.boosters ?? 0)),
      },
      upgrades: {
        jetpack: Math.min(5, Math.max(0, Number(upgrades.jetpack ?? 0))),
        sneakers: Math.min(5, Math.max(0, Number(upgrades.sneakers ?? 0))),
        magnet: Math.min(5, Math.max(0, Number(upgrades.magnet ?? 0))),
        multiplier: Math.min(5, Math.max(0, Number(upgrades.multiplier ?? 0))),
      },
      ownedSkins,
      equippedSkin,
      ownedBoards,
      equippedBoard,
    };
  }

  save() {
    if (!this.storage) return;
    this.storage.setItem(STORAGE_COINS_KEY, String(this.state.coins));
    this.storage.setItem(
      STORAGE_SHOP_KEY,
      JSON.stringify({
        inventory: this.state.inventory,
        upgrades: this.state.upgrades,
        ownedSkins: this.state.ownedSkins,
        equippedSkin: this.state.equippedSkin,
        ownedBoards: this.state.ownedBoards,
        equippedBoard: this.state.equippedBoard,
      })
    );
  }

  get coins() {
    return this.state.coins;
  }

  addCoins(amount) {
    const val = Math.max(0, Math.floor(amount || 0));
    if (val === 0) return this.state.coins;
    this.state.coins += val;
    this.save();
    return this.state.coins;
  }

  buyConsumable(id) {
    const item = SHOP_CONSUMABLES.find((c) => c.id === id);
    if (!item || this.state.coins < item.price) {
      return { ok: false, reason: 'insufficient_coins' };
    }
    this.state.coins -= item.price;
    this.state.inventory[item.itemKey] = (this.state.inventory[item.itemKey] || 0) + item.amount;
    this.save();
    return { ok: true, item };
  }

  consumeItem(key) {
    const cur = this.state.inventory[key] || 0;
    if (cur <= 0) return false;
    this.state.inventory[key] = cur - 1;
    this.save();
    return true;
  }

  buyUpgrade(key) {
    const cfg = SHOP_UPGRADES.find((u) => u.key === key);
    if (!cfg) return { ok: false, reason: 'invalid_key' };
    const lvl = this.state.upgrades[key] || 0;
    if (lvl >= cfg.costs.length) return { ok: false, reason: 'max_level' };
    const cost = cfg.costs[lvl];
    if (this.state.coins < cost) return { ok: false, reason: 'insufficient_coins' };

    this.state.coins -= cost;
    this.state.upgrades[key] = lvl + 1;
    this.save();
    return { ok: true, level: lvl + 1, cost };
  }

  buyOrEquipSkin(id) {
    const skin = SHOP_SKINS.find((s) => s.id === id);
    if (!skin) return { ok: false, reason: 'invalid_skin' };
    if (this.state.ownedSkins.includes(id)) {
      this.state.equippedSkin = id;
      this.save();
      return { ok: true, action: 'equipped', skin };
    }
    if (this.state.coins < skin.price) {
      return { ok: false, reason: 'insufficient_coins' };
    }
    this.state.coins -= skin.price;
    this.state.ownedSkins.push(id);
    this.state.equippedSkin = id;
    this.save();
    return { ok: true, action: 'bought', skin };
  }

  buyOrEquipBoard(id) {
    const board = SHOP_BOARDS.find((b) => b.id === id);
    if (!board) return { ok: false, reason: 'invalid_board' };
    if (this.state.ownedBoards.includes(id)) {
      this.state.equippedBoard = id;
      this.save();
      return { ok: true, action: 'equipped', board };
    }
    if (this.state.coins < board.price) {
      return { ok: false, reason: 'insufficient_coins' };
    }
    this.state.coins -= board.price;
    this.state.ownedBoards.push(id);
    this.state.equippedBoard = id;
    this.save();
    return { ok: true, action: 'bought', board };
  }

  getPowerupDurations() {
    const out = { ...POWERUP_DURATIONS };
    for (const cfg of SHOP_UPGRADES) {
      const lvl = this.state.upgrades[cfg.key] || 0;
      out[cfg.key] = cfg.base + lvl * cfg.step;
    }
    return out;
  }

  getEquippedSkin() {
    return SHOP_SKINS.find((s) => s.id === this.state.equippedSkin) || SHOP_SKINS[0];
  }

  getEquippedBoard() {
    return SHOP_BOARDS.find((b) => b.id === this.state.equippedBoard) || SHOP_BOARDS[0];
  }

  buildRunLoadout() {
    const board = this.getEquippedBoard();
    return {
      hoverboardStock: this.state.inventory.hoverboards,
      headstartStock: this.state.inventory.headstarts,
      boosterStock: this.state.inventory.boosters,
      powerupDurations: this.getPowerupDurations(),
      boardAbility: board.ability || 'none',
    };
  }
}
