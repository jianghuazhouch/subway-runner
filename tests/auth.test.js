import assert from 'node:assert/strict';
import {
  AccountManager,
  STORAGE_ACCOUNTS_KEY,
  sha256Hex,
} from '../src/auth.js';
import { ShopStore } from '../src/shop.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function testSha256AndPasswordProtection() {
  // Known SHA-256 test vector
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );

  const storage = createMemoryStorage();
  const auth = new AccountManager(storage);

  // Validation checks
  assert.equal(auth.register('A', '1234', '1234').ok, false);
  assert.equal(auth.register('Alice', '123', '123').ok, false);
  assert.equal(auth.register('Alice', '123456', '654321').ok, false);

  const reg = auth.register('Alice', 'MySecret99', 'MySecret99');
  assert.equal(reg.ok, true);
  assert.equal(auth.getCurrentUser().displayName, 'Alice');

  // Raw password must never appear in stored accounts JSON
  const rawAccounts = storage.getItem(STORAGE_ACCOUNTS_KEY);
  assert.ok(!rawAccounts.includes('MySecret99'));

  // Duplicate username (case-insensitive) rejected
  assert.equal(auth.register('alice', 'abcd', 'abcd').ok, false);

  // Wrong password rejected
  auth.logout();
  assert.equal(auth.getCurrentUser(), null);
  assert.equal(auth.login('Alice', 'WrongPass').ok, false);
  assert.equal(auth.login('alice', 'MySecret99').ok, true);
}

function testMultiUserMemoryIsolation() {
  const storage = createMemoryStorage();
  const auth = new AccountManager(storage);
  const shop = new ShopStore(storage);

  // User A registers, earns coins, buys skin & upgrade, sets relaxed speed & high score
  const resA = auth.register('PlayerA', 'passA', 'passA');
  assert.equal(resA.ok, true);
  shop.setActiveUser(resA.user.userKey);
  shop.addCoins(500);
  assert.equal(shop.buyOrEquipSkin('street_dark').ok, true);
  assert.equal(shop.buyUpgrade('jetpack').ok, true);
  auth.recordRunResult(resA.user.userKey, { score: 2400, distance: 350, speedMode: 'relaxed' });
  const userACoins = shop.coins;

  // Switch to User B -> completely isolated clean memory
  auth.logout();
  const resB = auth.register('PlayerB', 'passB', 'passB');
  assert.equal(resB.ok, true);
  shop.setActiveUser(resB.user.userKey);
  assert.equal(shop.coins, 0);
  assert.equal(shop.getEquippedSkin().id, 'classic_jake');
  assert.equal(shop.state.upgrades.jetpack, 0);
  assert.equal(auth.getProfile(resB.user.userKey).bestScore, 0);
  assert.equal(auth.getProfile(resB.user.userKey).preferredSpeedMode, 'comfort');

  shop.addCoins(80);
  auth.recordRunResult(resB.user.userKey, { score: 900, distance: 120, speedMode: 'classic' });

  // Log back into User A -> previous memory intact!
  auth.logout();
  const loginA = auth.login('PlayerA', 'passA');
  assert.equal(loginA.ok, true);
  shop.setActiveUser(loginA.user.userKey);
  const profA = auth.getProfile(loginA.user.userKey);
  assert.equal(shop.coins, userACoins);
  assert.equal(shop.getEquippedSkin().id, 'street_dark');
  assert.equal(shop.state.upgrades.jetpack, 1);
  assert.equal(profA.bestScore, 2400);
  assert.equal(profA.preferredSpeedMode, 'relaxed');
}

function testLegacyMigrationAndSaveTransferCode() {
  const storage = createMemoryStorage();
  // Pre-seed legacy un-scoped coins & best score
  storage.setItem('subway_dash_total_coins_v1', '340');
  storage.setItem('subway_dash_best_score_v1', '1850');

  const auth = new AccountManager(storage);
  const reg = auth.register('LegacyHero', 'hero123', 'hero123');
  assert.equal(reg.ok, true);

  const shop = new ShopStore(storage, reg.user.userKey);
  assert.equal(shop.coins, 340);
  assert.equal(auth.getProfile(reg.user.userKey).bestScore, 1850);

  // Second user does NOT receive legacy migration again
  auth.logout();
  const reg2 = auth.register('SecondUser', 'sec123', 'sec123');
  shop.setActiveUser(reg2.user.userKey);
  assert.equal(shop.coins, 0);
  assert.equal(auth.getProfile(reg2.user.userKey).bestScore, 0);

  // Export save code from LegacyHero and import into SecondUser
  const shopHero = new ShopStore(storage, reg.user.userKey);
  shopHero.buyOrEquipSkin('fresh_mint');
  const code = auth.exportTransferCode(reg.user.userKey, shopHero.exportState());
  assert.ok(code.startsWith('SD1:'));

  // Corrupted code rejected
  assert.equal(auth.parseTransferCode(`${code}x`).ok, false);

  const parsed = auth.parseTransferCode(code);
  assert.equal(parsed.ok, true);
  auth.saveProfile(reg2.user.userKey, parsed.data.profile);
  shop.importState(parsed.data.shop);
  assert.equal(shop.coins, 160); // 340 - 180
  assert.equal(shop.getEquippedSkin().id, 'fresh_mint');
  assert.equal(auth.getProfile(reg2.user.userKey).bestScore, 1850);
}

testSha256AndPasswordProtection();
testMultiUserMemoryIsolation();
testLegacyMigrationAndSaveTransferCode();

console.log('All auth & multi-user persistence tests passed (3/3 suites).');
