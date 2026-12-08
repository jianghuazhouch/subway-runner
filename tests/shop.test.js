import assert from 'node:assert/strict';
import { ShopStore } from '../src/shop.js';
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

function testShopStorePersistenceAndPurchases() {
  const storage = createMemoryStorage();
  const shop = new ShopStore(storage);

  assert.equal(shop.coins, 0);
  assert.equal(shop.state.inventory.hoverboards, 3);
  assert.equal(shop.getEquippedSkin().id, 'classic_jake');
  assert.equal(shop.getEquippedBoard().id, 'neon_cyan');

  // Cannot buy without coins
  assert.equal(shop.buyConsumable('hoverboard_1').ok, false);

  // Add coins and test consumable purchase + consumption
  shop.addCoins(1200);
  assert.equal(shop.coins, 1200);
  assert.equal(shop.buyConsumable('hoverboard_3').ok, true);
  assert.equal(shop.state.inventory.hoverboards, 6);
  assert.equal(shop.coins, 1080);

  assert.equal(shop.buyConsumable('headstart_1').ok, true);
  assert.equal(shop.buyConsumable('booster_1').ok, true);
  assert.equal(shop.state.inventory.headstarts, 1);
  assert.equal(shop.state.inventory.boosters, 1);

  assert.equal(shop.consumeItem('hoverboards'), true);
  assert.equal(shop.state.inventory.hoverboards, 5);

  // Test upgrades up to Lv.5
  assert.equal(shop.buyUpgrade('jetpack').ok, true);
  assert.equal(shop.state.upgrades.jetpack, 1);
  const durs = shop.getPowerupDurations();
  assert.equal(durs.jetpack, POWERUP_DURATIONS.jetpack + 2.0);

  // Buy & equip skin and board
  assert.equal(shop.buyOrEquipSkin('street_dark').ok, true);
  assert.equal(shop.getEquippedSkin().id, 'street_dark');
  assert.equal(shop.buyOrEquipBoard('flame_red').ok, true);
  assert.equal(shop.getEquippedBoard().id, 'flame_red');

  // Verify persistence across new instance
  const shop2 = new ShopStore(storage);
  assert.equal(shop2.state.inventory.hoverboards, 5);
  assert.equal(shop2.state.upgrades.jetpack, 1);
  assert.equal(shop2.getEquippedSkin().id, 'street_dark');
  assert.equal(shop2.getEquippedBoard().id, 'flame_red');
}

function testSimulationLoadoutUpgradesAndBoosters() {
  const storage = createMemoryStorage();
  const shop = new ShopStore(storage);
  shop.addCoins(2000);
  shop.buyUpgrade('magnet');
  shop.buyUpgrade('magnet');
  shop.buyConsumable('headstart_1');
  shop.buyConsumable('booster_1');
  shop.buyOrEquipBoard('aurora_violet'); // long_shield (+5s)

  const sim = new GameSimulation();
  sim.startRun('comfort', shop.buildRunLoadout());
  sim.status = 'playing';
  sim.obstacles = [];
  sim.nextPatternZ = -9999;

  // Upgraded magnet duration
  sim.applyPowerup('magnet');
  assert.equal(sim.powerups.magnet, POWERUP_DURATIONS.magnet + 5.0);

  // Long shield hoverboard adds +5s
  assert.equal(sim.activateHoverboard(), true);
  assert.equal(sim.powerups.hoverboard, POWERUP_DURATIONS.hoverboard + 5);

  // Score booster adds +2 baseMultiplier
  assert.equal(sim.activateScoreBooster(), true);
  assert.equal(sim.baseMultiplier, 3);
  assert.equal(sim.activateScoreBooster(), false); // only once per run

  // Headstart activates jetpack flight
  assert.equal(sim.activateHeadstart(), true);
  assert.ok(sim.powerups.jetpack > 0);
  for (let i = 0; i < 60; i++) sim.step(1 / 60);
  assert.ok(sim.player.y > JETPACK_Y - 1.5);
}

function testSpecialBoardPassives() {
  // flame_red: super_jump (+18% jump height)
  const simJump = new GameSimulation();
  simJump.startRun('comfort', { boardAbility: 'super_jump', hoverboardStock: 1 });
  simJump.status = 'playing';
  simJump.obstacles = [];
  simJump.nextPatternZ = -9999;
  simJump.activateHoverboard();
  simJump.jump();
  let maxBoardY = 0;
  for (let i = 0; i < 60; i++) {
    simJump.step(1 / 60);
    if (simJump.player.y > maxBoardY) maxBoardY = simJump.player.y;
  }

  const simNormal = new GameSimulation();
  simNormal.startRun('comfort', { boardAbility: 'none', hoverboardStock: 1 });
  simNormal.status = 'playing';
  simNormal.obstacles = [];
  simNormal.nextPatternZ = -9999;
  simNormal.jump();
  let maxNormalY = 0;
  for (let i = 0; i < 60; i++) {
    simNormal.step(1 / 60);
    if (simNormal.player.y > maxNormalY) maxNormalY = simNormal.player.y;
  }
  assert.ok(maxBoardY > maxNormalY + 0.6, `Expected flame_red jump (${maxBoardY}) > normal (${maxNormalY})`);

  // golden_bolt: mini_magnet pulls adjacent lane coin within 12m
  const simMag = new GameSimulation();
  simMag.startRun('comfort', { boardAbility: 'mini_magnet', hoverboardStock: 1 });
  simMag.status = 'playing';
  simMag.obstacles = [];
  simMag.coinsList = [];
  simMag.nextPatternZ = -9999;
  simMag.activateHoverboard();
  simMag.addCoin(LANE_WIDTH, 0.85, -6);
  for (let i = 0; i < 45; i++) simMag.step(1 / 60);
  assert.equal(simMag.coins, 1, 'golden_bolt mini_magnet should pull adjacent coin');
}

testShopStorePersistenceAndPurchases();
testSimulationLoadoutUpgradesAndBoosters();
testSpecialBoardPassives();

console.log('All shop & integration tests passed (3/3 suites).');
