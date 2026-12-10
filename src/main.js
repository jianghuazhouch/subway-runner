import { GameSimulation } from './simulation.js';
import { SubwayRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';
import { attachInputHandlers } from './input.js';
import { GameUI } from './ui.js';
import { SHOP_BOARDS, SHOP_SKINS, ShopStore } from './shop.js';
import { AccountManager } from './auth.js';
import { DEFAULT_SPEED_MODE } from './constants.js';

const canvas = document.getElementById('game-canvas');
const auth = new AccountManager();
const initialUser = auth.getCurrentUser();
const shop = new ShopStore(globalThis.localStorage, initialUser?.userKey || null);
const sim = new GameSimulation();
const renderer = new SubwayRenderer(canvas);
const sound = new SoundEngine();

function applyActiveUserState(user) {
  if (user) {
    shop.setActiveUser(user.userKey);
    const profile = auth.getProfile(user.userKey);
    sim.setSpeedMode(profile.preferredSpeedMode || DEFAULT_SPEED_MODE);
    renderer.applyCosmetics(shop.getEquippedSkin(), shop.getEquippedBoard());
  } else {
    shop.setActiveUser(null);
    sim.setSpeedMode(DEFAULT_SPEED_MODE);
    renderer.applyCosmetics(SHOP_SKINS[0], SHOP_BOARDS[0]);
  }
}

applyActiveUserState(initialUser);

function handleReviveWithCoins() {
  sound.unlock();
  if (sim.status !== 'revive') return false;
  const cost = sim.getReviveCost();
  if (shop.coins + sim.coins < cost) return false;

  const fromWallet = Math.min(shop.coins, cost);
  const fromRun = cost - fromWallet;
  if (fromWallet > 0) shop.spendCoins(fromWallet);
  if (fromRun > 0) sim.coins = Math.max(0, sim.coins - fromRun);
  return sim.revive({ useCard: false });
}

function handleReviveWithCard() {
  sound.unlock();
  if (sim.status !== 'revive') return false;
  if (sim.revive({ useCard: true })) {
    shop.consumeItem('reviveCards');
    return true;
  }
  return false;
}

const ui = new GameUI({
  auth,
  shop,
  onStart: () => {
    sound.unlock();
    if (!auth.getCurrentUser()) return;
    sim.startRun(sim.speedMode, shop.buildRunLoadout());
  },
  onRestart: () => {
    sound.unlock();
    if (!auth.getCurrentUser()) return;
    sim.startRun(sim.speedMode, shop.buildRunLoadout());
  },
  onPauseToggle: () => {
    sound.unlock();
    sim.togglePause();
  },
  onMenu: () => {
    sim.resetToMenu();
  },
  onSpeedChange: (mode) => {
    sim.setSpeedMode(mode);
    const user = auth.getCurrentUser();
    if (user) {
      auth.saveProfile(user.userKey, { preferredSpeedMode: mode });
    }
  },
  onMuteToggle: () => {
    sound.setMuted(!sound.muted);
    ui.setMutedState(sound.muted);
  },
  onHoverboard: () => {
    sound.unlock();
    sim.activateHoverboard();
  },
  onHeadstart: () => {
    sound.unlock();
    sim.activateHeadstart();
  },
  onBooster: () => {
    sound.unlock();
    sim.activateScoreBooster();
  },
  onShopChange: (isPurchase) => {
    sound.unlock();
    if (isPurchase) sound.playPurchase();
    renderer.applyCosmetics(shop.getEquippedSkin(), shop.getEquippedBoard());
  },
  onReviveCoins: handleReviveWithCoins,
  onReviveCard: handleReviveWithCard,
  onReviveSkip: () => {
    sound.unlock();
    sim.finishToGameOver();
  },
  onAuthSuccess: (user) => {
    sound.unlock();
    sound.playPurchase();
    sim.resetToMenu();
    applyActiveUserState(user);
  },
  onLogout: () => {
    sim.resetToMenu();
    auth.logout();
    applyActiveUserState(null);
  },
  onImportSave: () => {
    sound.unlock();
    sound.playPurchase();
    const user = auth.getCurrentUser();
    if (user) applyActiveUserState(user);
  },
});

attachInputHandlers({
  canvas,
  onAction: (action) => {
    sound.unlock();
    if (!auth.getCurrentUser()) return;

    if (sim.status === 'revive') {
      if (action === 'hoverboard' || action === 'confirm') {
        if (!handleReviveWithCard()) {
          handleReviveWithCoins();
        }
      } else if (action === 'pause') {
        sim.finishToGameOver();
      }
      return;
    }

    if (action === 'left') sim.moveLeft();
    else if (action === 'right') sim.moveRight();
    else if (action === 'jump') sim.jump();
    else if (action === 'roll') sim.roll();
    else if (action === 'hoverboard') sim.activateHoverboard();
    else if (action === 'headstart') sim.activateHeadstart();
    else if (action === 'booster') sim.activateScoreBooster();
    else if (action === 'pause') {
      if (ui.transferOpen) {
        ui.closeTransferModal();
      } else if (ui.shopOpen) {
        ui.closeShop();
      } else {
        sim.togglePause();
      }
    } else if (action === 'confirm') {
      if (ui.shopOpen || ui.transferOpen) return;
      if (sim.status === 'menu' || sim.status === 'gameover') {
        sim.startRun(sim.speedMode, shop.buildRunLoadout());
      } else if (sim.status === 'paused') {
        sim.togglePause();
      }
    }
  },
});

window.addEventListener('resize', () => renderer.resize());

// Expose read-only debug/test hooks without affecting gameplay
window.__SUBWAY_SIM__ = sim;
window.__SUBWAY_SHOP__ = shop;
window.__SUBWAY_AUTH__ = auth;

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  sim.step(dt);
  const events = sim.consumeEvents();
  if (events.length > 0) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'hoverboard_on') {
        shop.consumeItem('hoverboards');
      } else if (ev.type === 'headstart') {
        shop.consumeItem('headstarts');
      } else if (ev.type === 'booster') {
        shop.consumeItem('boosters');
      }
    }
    renderer.handleEvents(events, sim);
    sound.handleEvents(events);
  }

  renderer.render(sim, dt);
  ui.update(sim);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
