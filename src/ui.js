import { POWERUP_DURATIONS, REVIVE_COUNTDOWN, SPEED_MODES } from './constants.js';
import {
  SHOP_BOARDS,
  SHOP_CONSUMABLES,
  SHOP_SKINS,
  SHOP_UPGRADES,
} from './shop.js';

const STORAGE_BEST_KEY = 'subway_dash_best_score_v1';

const POWERUP_META = [
  { key: 'hoverboard', label: '滑板护盾', icon: '🛹', color: '#00e5ff' },
  { key: 'jetpack', label: '喷射背包', icon: '🚀', color: '#ff3b7f' },
  { key: 'magnet', label: '金币磁铁', icon: '🧲', color: '#ff5252' },
  { key: 'sneakers', label: '超级跑鞋', icon: '👟', color: '#76ff03' },
  { key: 'multiplier', label: '双倍得分', icon: '⭐', color: '#ffd52e' },
];

export class GameUI {
  constructor({
    shop,
    onStart,
    onRestart,
    onPauseToggle,
    onMenu,
    onSpeedChange,
    onMuteToggle,
    onHoverboard,
    onHeadstart,
    onBooster,
    onShopChange,
    onReviveCoins,
    onReviveCard,
    onReviveSkip,
  }) {
    this.shop = shop;
    this.callbacks = {
      onStart,
      onRestart,
      onPauseToggle,
      onMenu,
      onSpeedChange,
      onMuteToggle,
      onHoverboard,
      onHeadstart,
      onBooster,
      onShopChange,
      onReviveCoins,
      onReviveCard,
      onReviveSkip,
    };

    this.bestScore = Number(localStorage.getItem(STORAGE_BEST_KEY) || 0);
    this.runCoinsBanked = false;
    this.isNewRecord = false;
    this.shopOpen = false;
    this.activeShopTab = 'consumables';
    this.toastTimer = null;

    this.els = {
      hud: document.getElementById('hud'),
      scoreValue: document.getElementById('score-value'),
      multiplierBadge: document.getElementById('multiplier-badge'),
      coinsValue: document.getElementById('coins-value'),
      speedBadge: document.getElementById('speed-badge'),
      pauseBtn: document.getElementById('pause-btn'),
      muteBtn: document.getElementById('mute-btn'),
      hoverboardBtn: document.getElementById('hoverboard-btn'),
      hoverboardCount: document.getElementById('hoverboard-count'),
      headstartBtn: document.getElementById('headstart-btn'),
      headstartCount: document.getElementById('headstart-count'),
      boosterBtn: document.getElementById('booster-btn'),
      boosterCount: document.getElementById('booster-count'),
      powerupList: document.getElementById('powerup-list'),

      menuOverlay: document.getElementById('menu-overlay'),
      menuBest: document.getElementById('menu-best'),
      menuTotalCoins: document.getElementById('menu-total-coins'),
      menuSpeedOptions: document.getElementById('menu-speed-options'),
      startBtn: document.getElementById('start-btn'),
      openShopBtn: document.getElementById('open-shop-btn'),

      pauseOverlay: document.getElementById('pause-overlay'),
      pauseSpeedOptions: document.getElementById('pause-speed-options'),
      resumeBtn: document.getElementById('resume-btn'),
      pauseRestartBtn: document.getElementById('pause-restart-btn'),
      pauseMenuBtn: document.getElementById('pause-menu-btn'),

      gameoverOverlay: document.getElementById('gameover-overlay'),
      goScore: document.getElementById('go-score'),
      goDistance: document.getElementById('go-distance'),
      goCoins: document.getElementById('go-coins'),
      goBest: document.getElementById('go-best'),
      goNewRecord: document.getElementById('go-new-record'),
      restartBtn: document.getElementById('restart-btn'),
      goShopBtn: document.getElementById('go-shop-btn'),
      goMenuBtn: document.getElementById('go-menu-btn'),

      shopOverlay: document.getElementById('shop-overlay'),
      shopCoinsValue: document.getElementById('shop-coins-value'),
      closeShopBtn: document.getElementById('close-shop-btn'),
      shopTabs: document.getElementById('shop-tabs'),
      shopToast: document.getElementById('shop-toast'),
      shopGrid: document.getElementById('shop-grid'),

      reviveOverlay: document.getElementById('revive-overlay'),
      reviveTimerBar: document.getElementById('revive-timer-bar'),
      reviveTimerText: document.getElementById('revive-timer-text'),
      reviveWalletText: document.getElementById('revive-wallet-text'),
      reviveCardBtn: document.getElementById('revive-card-btn'),
      reviveCoinBtn: document.getElementById('revive-coin-btn'),
      reviveSkipBtn: document.getElementById('revive-skip-btn'),
    };

    this.renderSpeedButtons(this.els.menuSpeedOptions);
    this.renderSpeedButtons(this.els.pauseSpeedOptions);
    this.bindEvents();
    this.renderShop();
  }

  renderSpeedButtons(container) {
    container.innerHTML = '';
    for (const mode of Object.values(SPEED_MODES)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'speed-pill';
      btn.dataset.mode = mode.id;
      btn.innerHTML = `<span class="speed-pill-title">${mode.label}</span><span class="speed-pill-sub">${mode.description}</span>`;
      btn.addEventListener('click', () => this.callbacks.onSpeedChange(mode.id));
      container.appendChild(btn);
    }
  }

  bindEvents() {
    this.els.startBtn.addEventListener('click', () => {
      this.shopOpen = false;
      this.callbacks.onStart();
    });
    this.els.pauseBtn.addEventListener('click', () => this.callbacks.onPauseToggle());
    this.els.muteBtn.addEventListener('click', () => this.callbacks.onMuteToggle());
    this.els.hoverboardBtn.addEventListener('click', () => this.callbacks.onHoverboard());
    this.els.headstartBtn.addEventListener('click', () => this.callbacks.onHeadstart());
    this.els.boosterBtn.addEventListener('click', () => this.callbacks.onBooster());

    this.els.resumeBtn.addEventListener('click', () => this.callbacks.onPauseToggle());
    this.els.pauseRestartBtn.addEventListener('click', () => this.callbacks.onRestart());
    this.els.pauseMenuBtn.addEventListener('click', () => this.callbacks.onMenu());
    this.els.restartBtn.addEventListener('click', () => {
      this.shopOpen = false;
      this.callbacks.onRestart();
    });
    this.els.goMenuBtn.addEventListener('click', () => this.callbacks.onMenu());

    this.els.openShopBtn.addEventListener('click', () => this.openShop());
    this.els.goShopBtn.addEventListener('click', () => this.openShop());
    this.els.closeShopBtn.addEventListener('click', () => this.closeShop());
    this.els.reviveCardBtn.addEventListener('click', () => this.callbacks.onReviveCard?.());
    this.els.reviveCoinBtn.addEventListener('click', () => this.callbacks.onReviveCoins?.());
    this.els.reviveSkipBtn.addEventListener('click', () => this.callbacks.onReviveSkip?.());

    const tabBtns = this.els.shopTabs.querySelectorAll('.shop-tab');
    for (const btn of tabBtns) {
      btn.addEventListener('click', () => {
        this.activeShopTab = btn.dataset.tab;
        this.renderShop();
      });
    }
  }

  openShop() {
    this.shopOpen = true;
    this.renderShop();
  }

  closeShop() {
    this.shopOpen = false;
  }

  showShopToast(msg) {
    this.els.shopToast.textContent = msg;
    this.els.shopToast.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.els.shopToast.classList.add('hidden');
    }, 1800);
  }

  renderShop() {
    if (!this.shop) return;
    this.els.shopCoinsValue.textContent = String(this.shop.coins);

    const tabBtns = this.els.shopTabs.querySelectorAll('.shop-tab');
    for (const btn of tabBtns) {
      btn.classList.toggle('active', btn.dataset.tab === this.activeShopTab);
    }

    const grid = this.els.shopGrid;
    grid.innerHTML = '';

    if (this.activeShopTab === 'consumables') {
      for (const item of SHOP_CONSUMABLES) {
        const ownedCount = this.shop.state.inventory[item.itemKey] || 0;
        const canBuy = this.shop.coins >= item.price;
        const card = document.createElement('div');
        card.className = 'shop-item-card';
        card.innerHTML = `
          <div class="shop-item-top">
            <div class="shop-item-badge">${item.icon}</div>
            <div class="shop-item-info">
              <div class="shop-item-name">${item.name}</div>
              <div class="shop-item-desc">${item.desc}</div>
              <div class="shop-item-meta">当前库存：${ownedCount}</div>
            </div>
          </div>
          <button type="button" class="shop-action-btn" ${canBuy ? '' : 'disabled'}>
            🪙 ${item.price} 金币购买
          </button>`;
        card.querySelector('button').addEventListener('click', () => {
          const res = this.shop.buyConsumable(item.id);
          if (res.ok) {
            this.showShopToast(`已购买 ${item.name}！`);
            this.renderShop();
            this.callbacks.onShopChange?.(true);
          }
        });
        grid.appendChild(card);
      }
      return;
    }

    if (this.activeShopTab === 'upgrades') {
      for (const cfg of SHOP_UPGRADES) {
        const lvl = this.shop.state.upgrades[cfg.key] || 0;
        const maxLvl = cfg.costs.length;
        const isMax = lvl >= maxLvl;
        const nextCost = isMax ? 0 : cfg.costs[lvl];
        const canBuy = !isMax && this.shop.coins >= nextCost;
        const curVal = cfg.base + lvl * cfg.step;
        const statText =
          cfg.unit === '倍'
            ? `当前基础倍率：x${curVal}`
            : `当前持续：${curVal.toFixed(1)} 秒`;

        let pips = '<div class="upgrade-pips">';
        for (let i = 0; i < maxLvl; i++) {
          pips += `<span class="upgrade-pip ${i < lvl ? 'filled' : ''}"></span>`;
        }
        pips += '</div>';

        const card = document.createElement('div');
        card.className = 'shop-item-card';
        card.innerHTML = `
          <div class="shop-item-top">
            <div class="shop-item-badge">${cfg.icon}</div>
            <div class="shop-item-info">
              <div class="shop-item-name">${cfg.name} Lv.${lvl}/${maxLvl}</div>
              <div class="shop-item-desc">${cfg.desc}</div>
              <div class="shop-item-meta">${statText}</div>
              ${pips}
            </div>
          </div>
          <button type="button" class="shop-action-btn ${isMax ? 'equipped' : ''}" ${
            isMax || !canBuy ? 'disabled' : ''
          }>
            ${isMax ? '已满级' : `🪙 ${nextCost} 金币升级`}
          </button>`;
        card.querySelector('button').addEventListener('click', () => {
          const res = this.shop.buyUpgrade(cfg.key);
          if (res.ok) {
            this.showShopToast(`${cfg.name} 已升至 Lv.${res.level}！`);
            this.renderShop();
            this.callbacks.onShopChange?.(true);
          }
        });
        grid.appendChild(card);
      }
      return;
    }

    if (this.activeShopTab === 'skins') {
      for (const skin of SHOP_SKINS) {
        const owned = this.shop.state.ownedSkins.includes(skin.id);
        const equipped = this.shop.state.equippedSkin === skin.id;
        const canBuy = this.shop.coins >= skin.price;
        const card = document.createElement('div');
        card.className = `shop-item-card ${equipped ? 'equipped' : ''}`;
        card.innerHTML = `
          <div class="shop-item-top">
            <div class="shop-swatch" style="background:${skin.colors.capMain}">
              <div class="shop-swatch-accent" style="background:${skin.colors.vest}"></div>
            </div>
            <div class="shop-item-info">
              <div class="shop-item-name">${skin.name}</div>
              <div class="shop-item-desc">${skin.desc}</div>
            </div>
          </div>
          <button type="button" class="shop-action-btn ${
            equipped ? 'equipped' : owned ? 'equip' : ''
          }" ${equipped || (!owned && !canBuy) ? 'disabled' : ''}>
            ${equipped ? '使用中' : owned ? '装备皮肤' : `🪙 ${skin.price} 金币解锁`}
          </button>`;
        card.querySelector('button').addEventListener('click', () => {
          const res = this.shop.buyOrEquipSkin(skin.id);
          if (res.ok) {
            this.showShopToast(
              res.action === 'bought' ? `已解锁并换上「${skin.name}」！` : `已换上「${skin.name}」！`
            );
            this.renderShop();
            this.callbacks.onShopChange?.(res.action === 'bought');
          }
        });
        grid.appendChild(card);
      }
      return;
    }

    // boards tab
    for (const board of SHOP_BOARDS) {
      const owned = this.shop.state.ownedBoards.includes(board.id);
      const equipped = this.shop.state.equippedBoard === board.id;
      const canBuy = this.shop.coins >= board.price;
      const card = document.createElement('div');
      card.className = `shop-item-card ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-item-top">
          <div class="shop-swatch" style="background:${board.colors.deck}">
            <div class="shop-swatch-accent" style="background:${board.colors.stripe}"></div>
          </div>
          <div class="shop-item-info">
            <div class="shop-item-name">${board.name}</div>
            <div class="shop-item-desc">${board.desc}</div>
          </div>
        </div>
        <button type="button" class="shop-action-btn ${
          equipped ? 'equipped' : owned ? 'equip' : ''
        }" ${equipped || (!owned && !canBuy) ? 'disabled' : ''}>
          ${equipped ? '使用中' : owned ? '装备滑板' : `🪙 ${board.price} 金币解锁`}
        </button>`;
      card.querySelector('button').addEventListener('click', () => {
        const res = this.shop.buyOrEquipBoard(board.id);
        if (res.ok) {
          this.showShopToast(
            res.action === 'bought' ? `已解锁并装备「${board.name}」！` : `已装备「${board.name}」！`
          );
          this.renderShop();
          this.callbacks.onShopChange?.(res.action === 'bought');
        }
      });
      grid.appendChild(card);
    }
  }

  setMutedState(muted) {
    this.els.muteBtn.textContent = muted ? '🔇' : '🔊';
    this.els.muteBtn.setAttribute('aria-label', muted ? '取消静音' : '静音');
  }

  syncSpeedSelection(modeId) {
    for (const container of [this.els.menuSpeedOptions, this.els.pauseSpeedOptions]) {
      const btns = container.querySelectorAll('.speed-pill');
      for (const btn of btns) {
        btn.classList.toggle('active', btn.dataset.mode === modeId);
      }
    }
  }

  update(sim) {
    this.syncSpeedSelection(sim.speedMode);

    if (sim.status === 'playing' || sim.status === 'intro') {
      this.runCoinsBanked = false;
      this.isNewRecord = false;
      this.shopOpen = false;
    }

    if (sim.status === 'gameover' && !this.runCoinsBanked) {
      this.runCoinsBanked = true;
      const finalScore = Math.floor(sim.score);
      if (finalScore > this.bestScore) {
        this.bestScore = finalScore;
        this.isNewRecord = true;
        localStorage.setItem(STORAGE_BEST_KEY, String(this.bestScore));
      }
      this.shop.addCoins(sim.coins);
      this.renderShop();
    }

    // Visibility of screens
    this.els.shopOverlay.classList.toggle('hidden', !this.shopOpen);
    this.els.menuOverlay.classList.toggle('hidden', this.shopOpen || sim.status !== 'menu');
    this.els.pauseOverlay.classList.toggle('hidden', sim.status !== 'paused');
    this.els.reviveOverlay.classList.toggle('hidden', sim.status !== 'revive');
    this.els.gameoverOverlay.classList.toggle('hidden', this.shopOpen || sim.status !== 'gameover');
    this.els.hud.classList.toggle('hidden', sim.status === 'menu');

    if (sim.status === 'revive') {
      const pct = Math.min(100, Math.max(0, (sim.reviveTimer / REVIVE_COUNTDOWN) * 100));
      const cost = sim.getReviveCost();
      const totalAvail = this.shop.coins + sim.coins;
      const canAfford = totalAvail >= cost;

      this.els.reviveTimerBar.style.width = `${pct}%`;
      this.els.reviveTimerText.textContent = `${sim.reviveTimer.toFixed(1)}s 后自动结算`;
      this.els.reviveWalletText.textContent = `可用金币：${totalAvail}（钱包 ${this.shop.coins} + 本局 ${sim.coins}）`;

      const hasCard = sim.reviveCardStock > 0;
      this.els.reviveCardBtn.classList.toggle('hidden', !hasCard);
      if (hasCard) {
        this.els.reviveCardBtn.textContent = `❤️ 使用复活卡免费复活 (剩 ${sim.reviveCardStock} 张)`;
      }

      this.els.reviveCoinBtn.disabled = !canAfford;
      this.els.reviveCoinBtn.textContent = canAfford
        ? `🪙 消耗 ${cost} 金币立即复活`
        : `🪙 金币不足 (需 ${cost} 金币)`;
    }

    // Menu & shop coin badges
    this.els.menuBest.textContent = String(this.bestScore).padStart(6, '0');
    this.els.menuTotalCoins.textContent = String(this.shop.coins);
    this.els.shopCoinsValue.textContent = String(this.shop.coins);

    // HUD values
    this.els.scoreValue.textContent = String(Math.floor(sim.score)).padStart(6, '0');
    this.els.multiplierBadge.textContent = `x${sim.runMultiplier}`;
    this.els.multiplierBadge.classList.toggle('boosted', sim.runMultiplier > 1);
    this.els.coinsValue.textContent = String(sim.coins);

    const kmh = Math.round(sim.speed * 3.1);
    const modeLabel = SPEED_MODES[sim.speedMode]?.label || '';
    this.els.speedBadge.textContent = `${modeLabel} · ${kmh} km/h`;

    // Hoverboard button
    this.els.hoverboardCount.textContent = String(sim.hoverboardStock);
    this.els.hoverboardBtn.classList.toggle('active', sim.powerups.hoverboard > 0);
    this.els.hoverboardBtn.disabled =
      sim.hoverboardStock <= 0 || sim.powerups.hoverboard > 0 || sim.powerups.jetpack > 0;

    // Early-run Headstart & Score Booster quick buttons (first 6s)
    const earlyWindow = sim.status === 'playing' && sim.runElapsed <= 6.0;
    const showHeadstart =
      earlyWindow && sim.headstartStock > 0 && !sim.headstartUsed && sim.powerups.jetpack <= 0;
    const showBooster = earlyWindow && sim.boosterStock > 0 && !sim.boosterUsed;

    this.els.headstartBtn.classList.toggle('hidden', !showHeadstart);
    this.els.headstartCount.textContent = String(sim.headstartStock);
    this.els.boosterBtn.classList.toggle('hidden', !showBooster);
    this.els.boosterCount.textContent = String(sim.boosterStock);

    // Active power-up bars
    let powerHtml = '';
    for (const meta of POWERUP_META) {
      const rem = sim.powerups[meta.key];
      if (rem > 0) {
        const shieldBonus =
          meta.key === 'hoverboard'
            ? sim.boardAbility === 'long_shield' || sim.boardAbility === 'all_star'
              ? 5
              : sim.boardAbility === 'shield_plus_3'
                ? 3
                : 0
            : 0;
        const baseDur =
          (sim.powerupDurations?.[meta.key] || POWERUP_DURATIONS[meta.key]) + shieldBonus;
        const pct = Math.min(100, Math.max(0, (rem / baseDur) * 100));
        powerHtml += `
          <div class="powerup-bar-item">
            <span class="powerup-icon">${meta.icon}</span>
            <div class="powerup-bar-info">
              <div class="powerup-bar-label">${meta.label} ${rem.toFixed(1)}s</div>
              <div class="powerup-bar-track">
                <div class="powerup-bar-fill" style="width:${pct}%;background:${meta.color}"></div>
              </div>
            </div>
          </div>`;
      }
    }
    this.els.powerupList.innerHTML = powerHtml;

    // Game Over values
    if (sim.status === 'gameover') {
      this.els.goScore.textContent = String(Math.floor(sim.score)).padStart(6, '0');
      this.els.goDistance.textContent = `${Math.floor(sim.distance)} m`;
      this.els.goCoins.textContent = String(sim.coins);
      this.els.goBest.textContent = String(this.bestScore).padStart(6, '0');
      this.els.goNewRecord.classList.toggle('hidden', !this.isNewRecord);
    }
  }
}
