import assert from 'node:assert/strict';
import {
  SHOP_BOARDS,
  SHOP_CONSUMABLES,
  SHOP_SKINS,
  SHOP_UPGRADES,
  ShopStore,
} from '../src/shop.js';
import { GameSimulation } from '../src/simulation.js';
import { JETPACK_Y, LANE_WIDTH, POWERUP_DURATIONS } from '../src/constants.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function testExpandedCatalogCounts() {
  assert.equal(SHOP_CONSUMABLES.length, 6);
  assert.equal(SHOP_UPGRADES.length, 6);
  assert.equal(SHOP_SKINS.length, 8);
  assert.equal(SHOP_BOARDS.length, 7);
}

function testShopStorePersistenceAndPurchases() {
  const storage = createMemoryStorage();
  const shop = new ShopStore(storage);

  assert.equal(shop.coins, 0);
  assert.equal(shop.state.inventory.hoverboards, 3);
  assert.equal(shop.state.inventory.reviveCards, 0);
  assert.equal(shop.getEquippedSkin().id, 'classic_jake');
  assert.equal(shop.getEquippedBoard().id, 'neon_cyan');

  // Cannot buy without coins
  assert.equal(shop.buyConsumable('hoverboard_1').ok, false);
  assert.equal(shop.spendCoins(30), false);

  // Add coins and test consumable purchase + consumption + spendCoins
  shop.addCoins(2000);
  assert.equal(shop.coins, 2000);
  assert.equal(shop.buyConsumable('hoverboard_3').ok, true);
  assert.equal(shop.buyConsumable('revive_card_3').ok, true);
  assert.equal(shop.buyConsumable('headstart_1').ok, true);
  assert.equal(shop.buyConsumable('booster_1').ok, true);
  assert.equal(shop.state.inventory.hoverboards, 6);
  assert.equal(shop.state.inventory.reviveCards, 3);
  assert.equal(shop.state.inventory.headstarts, 1);
  assert.equal(shop.state.inventory.boosters, 1);

  assert.equal(shop.spendCoins(30), true);
  assert.equal(shop.consumeItem('hoverboards'), true);
  assert.equal(shop.consumeItem('reviveCards'), true);
  assert.equal(shop.state.inventory.hoverboards, 5);
  assert.equal(shop.state.inventory.reviveCards, 2);

  // Test upgrades including hoverboard duration and permanent score_mult
  assert.equal(shop.buyUpgrade('jetpack').ok, true);
  assert.equal(shop.buyUpgrade('hoverboard').ok, true);
  assert.equal(shop.buyUpgrade('score_mult').ok, true);
  const durs = shop.getPowerupDurations();
  assert.equal(durs.jetpack, POWERUP_DURATIONS.jetpack + 2.0);
  assert.equal(durs.hoverboard, POWERUP_DURATIONS.hoverboard + 3.0);
  assert.equal(shop.buildRunLoadout().baseMultiplier, 2);

  // Buy & equip new skin and board
  assert.equal(shop.buyOrEquipSkin('fresh_mint').ok, true);
  assert.equal(shop.getEquippedSkin().id, 'fresh_mint');
  assert.equal(shop.buyOrEquipBoard('phantom_king').ok, true);
  assert.equal(shop.getEquippedBoard().id, 'phantom_king');

  // Verify persistence across new instance
  const shop2 = new ShopStore(storage);
  assert.equal(shop2.state.inventory.hoverboards, 5);
  assert.equal(shop2.state.inventory.reviveCards, 2);
  assert.equal(shop2.state.upgrades.hoverboard, 1);
  assert.equal(shop2.state.upgrades.score_mult, 1);
  assert.equal(shop2.getEquippedSkin().id, 'fresh_mint');
  assert.equal(shop2.getEquippedBoard().id, 'phantom_king');
}

function testSimulationLoadoutUpgradesAndBoosters() {
  const storage = createMemoryStorage();
  const shop = new ShopStore(storage);
  shop.addCoins(2500);
  shop.buyUpgrade('magnet');
  shop.buyUpgrade('magnet');
  shop.buyUpgrade('score_mult');
  shop.buyConsumable('headstart_1');
  shop.buyConsumable('booster_1');
  shop.buyOrEquipBoard('aurora_violet'); // long_shield (+5s)

  const sim = new GameSimulation();
  sim.startRun('comfort', shop.buildRunLoadout());
  sim.status = 'playing';
  sim.obstacles = [];
  sim.nextPatternZ = -9999;

  assert.equal(sim.baseMultiplier, 2);

  // Upgraded magnet duration
  sim.applyPowerup('magnet');
  assert.equal(sim.powerups.magnet, POWERUP_DURATIONS.magnet + 5.0);

  // Long shield hoverboard adds +5s
  assert.equal(sim.activateHoverboard(), true);
  assert.equal(sim.powerups.hoverboard, POWERUP_DURATIONS.hoverboard + 5);

  // Score booster adds +2 baseMultiplier
  assert.equal(sim.activateScoreBooster(), true);
  assert.equal(sim.baseMultiplier, 4);
  assert.equal(sim.activateScoreBooster(), false);

  // Headstart activates jetpack flight
  assert.equal(sim.activateHeadstart(), true);
  assert.ok(sim.powerups.jetpack > 0);
  for (let i = 0; i < 60; i++) sim.step(1 / 60);
  assert.ok(sim.player.y > JETPACK_Y - 1.5);
}

function testSpecialBoardPassives() {
  // sakura_drift: shield_plus_3 (+3s)
  const simSakura = new GameSimulation();
  simSakura.startRun('comfort', { boardAbility: 'shield_plus_3', hoverboardStock: 1 });
  simSakura.status = 'playing';
  simSakura.activateHoverboard();
  assert.equal(simSakura.powerups.hoverboard, POWERUP_DURATIONS.hoverboard + 3);

  // emerald_dash: double_coins while on hoverboard
  const simEmerald = new GameSimulation();
  simEmerald.startRun('comfort', { boardAbility: 'double_coins', hoverboardStock: 1 });
  simEmerald.status = 'playing';
  simEmerald.obstacles = [];
  simEmerald.coinsList = [];
  simEmerald.nextPatternZ = -9999;
  simEmerald.activateHoverboard();
  simEmerald.addCoin(0, 0.85, -3);
  for (let i = 0; i < 30; i++) simEmerald.step(1 / 60);
  assert.equal(simEmerald.coins, 2, 'emerald_dash should double coin pickups while on board');

  // phantom_king: all_star (shield +5s, super jump, mini_magnet)
  const simPhantom = new GameSimulation();
  simPhantom.startRun('comfort', { boardAbility: 'all_star', hoverboardStock: 1 });
  simPhantom.status = 'playing';
  simPhantom.obstacles = [];
  simPhantom.coinsList = [];
  simPhantom.nextPatternZ = -9999;
  simPhantom.activateHoverboard();
  assert.equal(simPhantom.powerups.hoverboard, POWERUP_DURATIONS.hoverboard + 5);
  simPhantom.addCoin(LANE_WIDTH, 0.85, -6);
  for (let i = 0; i < 45; i++) simPhantom.step(1 / 60);
  assert.equal(simPhantom.coins, 1, 'phantom_king all_star should pull adjacent coin');
}

testExpandedCatalogCounts();
testShopStorePersistenceAndPurchases();
testSimulationLoadoutUpgradesAndBoosters();
testSpecialBoardPassives();

console.log('All shop & integration tests passed (4/4 suites).');
