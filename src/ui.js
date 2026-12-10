import { POWERUP_DURATIONS, REVIVE_COUNTDOWN, SPEED_MODES } from './constants.js';
import {
  SHOP_BOARDS,
  SHOP_CONSUMABLES,
  SHOP_SKINS,
  SHOP_UPGRADES,
} from './shop.js';

const POWERUP_META = [
  { key: 'hoverboard', label: '滑板护盾', icon: '🛹', color: '#00e5ff' },
  { key: 'jetpack', label: '喷射背包', icon: '🚀', color: '#ff3b7f' },
  { key: 'magnet', label: '金币磁铁', icon: '🧲', color: '#ff5252' },
  { key: 'sneakers', label: '超级跑鞋', icon: '👟', color: '#76ff03' },
  { key: 'multiplier', label: '双倍得分', icon: '⭐', color: '#ffd52e' },
];

export class GameUI {
  constructor({
    auth,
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
    onAuthSuccess,
    onLogout,
    onImportSave,
  }) {
    this.auth = auth;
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
      onAuthSuccess,
      onLogout,
      onImportSave,
    };

    this.runCoinsBanked = false;
    this.isNewRecord = false;
    this.shopOpen = false;
    this.transferOpen = false;
    this.authMode = 'login';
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

      authOverlay: document.getElementById('auth-overlay'),
      authTabs: document.getElementById('auth-tabs'),
      authForm: document.getElementById('auth-form'),
      authUsername: document.getElementById('auth-username'),
      authPassword: document.getElementById('auth-password'),
      authConfirmWrap: document.getElementById('auth-confirm-wrap'),
      authConfirmPassword: document.getElementById('auth-confirm-password'),
      authError: document.getElementById('auth-error'),
      authSubmitBtn: document.getElementById('auth-submit-btn'),
      authSavedWrap: document.getElementById('auth-saved-wrap'),
      authSavedUsers: document.getElementById('auth-saved-users'),

      menuOverlay: document.getElementById('menu-overlay'),
      menuAccountName: document.getElementById('menu-account-name'),
      menuAccountStats: document.getElementById('menu-account-stats'),
      openTransferBtn: document.getElementById('open-transfer-btn'),
      logoutBtn: document.getElementById('logout-btn'),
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

      transferOverlay: document.getElementById('transfer-overlay'),
      closeTransferBtn: document.getElementById('close-transfer-btn'),
      transferExportCode: document.getElementById('transfer-export-code'),
      copyTransferBtn: document.getElementById('copy-transfer-btn'),
      transferImportCode: document.getElementById('transfer-import-code'),
      importTransferBtn: document.getElementById('import-transfer-btn'),
      transferMsg: document.getElementById('transfer-msg'),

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
    this.setAuthMode('login');
    this.renderAuthUsers();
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

  setAuthMode(mode) {
    this.authMode = mode === 'register' ? 'register' : 'login';
    const tabs = this.els.authTabs.querySelectorAll('.auth-tab');
    for (const btn of tabs) {
      btn.classList.toggle('active', btn.dataset.authMode === this.authMode);
    }
    this.els.authConfirmWrap.classList.toggle('hidden', this.authMode !== 'register');
    this.els.authSubmitBtn.textContent =
      this.authMode === 'register' ? '注册账号并登录' : '登录并开始游戏';
    this.els.authError.classList.add('hidden');
    this.els.authPassword.setAttribute(
      'autocomplete',
      this.authMode === 'register' ? 'new-password' : 'current-password'
    );
  }

  renderAuthUsers() {
    if (!this.auth) return;
    const users = this.auth.listUsers();
    this.els.authSavedWrap.classList.toggle('hidden', users.length === 0);
    const wrap = this.els.authSavedUsers;
    wrap.innerHTML = '';
    for (const u of users) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'saved-user-chip';
      chip.textContent = `👤 ${u.displayName}`;
      chip.addEventListener('click', () => {
        this.setAuthMode('login');
        this.els.authUsername.value = u.displayName;
        this.els.authPassword.value = '';
        this.els.authError.classList.add('hidden');
        this.els.authPassword.focus();
      });
      wrap.appendChild(chip);
    }
  }

  bindEvents() {
    // Auth events
    const authTabs = this.els.authTabs.querySelectorAll('.auth-tab');
    for (const btn of authTabs) {
      btn.addEventListener('click', () => this.setAuthMode(btn.dataset.authMode));
    }

    this.els.authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.auth) return;
      const username = this.els.authUsername.value;
      const password = this.els.authPassword.value;
      const confirm = this.els.authConfirmPassword.value;
      const res =
        this.authMode === 'register'
          ? this.auth.register(username, password, confirm)
          : this.auth.login(username, password);

      if (!res.ok) {
        this.els.authError.textContent = res.error;
        this.els.authError.classList.remove('hidden');
        return;
      }

      this.els.authError.classList.add('hidden');
      this.els.authPassword.value = '';
      this.els.authConfirmPassword.value = '';
      this.renderAuthUsers();
      this.callbacks.onAuthSuccess?.(res.user);
      this.renderShop();
    });

    this.els.logoutBtn.addEventListener('click', () => {
      this.shopOpen = false;
      this.transferOpen = false;
      this.callbacks.onLogout?.();
      this.renderAuthUsers();
      this.setAuthMode('login');
    });

    // Save Transfer events
    this.els.openTransferBtn.addEventListener('click', () => this.openTransferModal());
    this.els.closeTransferBtn.addEventListener('click', () => this.closeTransferModal());

    this.els.copyTransferBtn.addEventListener('click', async () => {
      const code = this.els.transferExportCode.value;
      if (!code) return;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
        } else {
          this.els.transferExportCode.select();
          document.execCommand('copy');
        }
        this.showTransferMsg('存档码已复制到剪贴板！');
      } catch {
        this.els.transferExportCode.select();
        this.showTransferMsg('请长按或按 Ctrl+C 复制上方存档码');
      }
    });

    this.els.importTransferBtn.addEventListener('click', () => {
      const user = this.auth?.getCurrentUser();
      if (!user) return;
      const raw = this.els.transferImportCode.value;
      const res = this.auth.parseTransferCode(raw);
      if (!res.ok) {
        this.showTransferMsg(res.error, true);
        return;
      }
      this.auth.saveProfile(user.userKey, res.data.profile);
      this.shop.importState(res.data.shop);
      this.renderShop();
      this.els.transferExportCode.value = this.auth.exportTransferCode(
        user.userKey,
        this.shop.exportState()
      );
      this.els.transferImportCode.value = '';
      this.callbacks.onImportSave?.();
      this.showTransferMsg('存档恢复成功！金币、皮肤与最高纪录已同步。');
    });

    // Gameplay / HUD / Modals
    this.els.startBtn.addEventListener('click', () => {
      this.shopOpen = false;
      this.transferOpen = false;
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
      this.transferOpen = false;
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

  openTransferModal() {
    const user = this.auth?.getCurrentUser();
    if (!user) return;
    this.transferOpen = true;
    this.shopOpen = false;
    this.els.transferExportCode.value = this.auth.exportTransferCode(
      user.userKey,
      this.shop.exportState()
    );
    this.els.transferImportCode.value = '';
    this.els.transferMsg.classList.add('hidden');
  }

  closeTransferModal() {
    this.transferOpen = false;
  }

  showTransferMsg(msg, isError = false) {
    this.els.transferMsg.textContent = msg;
    this.els.transferMsg.classList.toggle('error', isError);
    this.els.transferMsg.classList.remove('hidden');
  }

  openShop() {
    this.shopOpen = true;
    this.transferOpen = false;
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

    const currentUser = this.auth?.getCurrentUser();
    const loggedIn = Boolean(currentUser);

    if (!loggedIn) {
      this.els.authOverlay.classList.remove('hidden');
      this.els.menuOverlay.classList.add('hidden');
      this.els.shopOverlay.classList.add('hidden');
      this.els.transferOverlay.classList.add('hidden');
      this.els.pauseOverlay.classList.add('hidden');
      this.els.reviveOverlay.classList.add('hidden');
      this.els.gameoverOverlay.classList.add('hidden');
      this.els.hud.classList.add('hidden');
      return;
    }

    this.els.authOverlay.classList.add('hidden');

    if (sim.status === 'playing' || sim.status === 'intro') {
      this.runCoinsBanked = false;
      this.isNewRecord = false;
      this.shopOpen = false;
      this.transferOpen = false;
    }

    if (sim.status === 'gameover' && !this.runCoinsBanked) {
      this.runCoinsBanked = true;
      this.shop.addCoins(sim.coins);
      const res = this.auth.recordRunResult(currentUser.userKey, {
        score: sim.score,
        distance: sim.distance,
        speedMode: sim.speedMode,
      });
      this.isNewRecord = res.isNewRecord;
      this.renderShop();
    }

    const profile = this.auth.getProfile(currentUser.userKey);

    // Visibility of screens
    this.els.transferOverlay.classList.toggle('hidden', !this.transferOpen);
    this.els.shopOverlay.classList.toggle('hidden', this.transferOpen || !this.shopOpen);
    this.els.menuOverlay.classList.toggle(
      'hidden',
      this.transferOpen || this.shopOpen || sim.status !== 'menu'
    );
    this.els.pauseOverlay.classList.toggle('hidden', sim.status !== 'paused');
    this.els.reviveOverlay.classList.toggle('hidden', sim.status !== 'revive');
    this.els.gameoverOverlay.classList.toggle(
      'hidden',
      this.transferOpen || this.shopOpen || sim.status !== 'gameover'
    );
    this.els.hud.classList.toggle('hidden', sim.status === 'menu');

    // Account bar & menu badges
    this.els.menuAccountName.textContent = `👤 ${currentUser.displayName}`;
    this.els.menuAccountStats.textContent = `已跑 ${profile.totalRuns} 局 · ${profile.totalDistance} m`;
    this.els.menuBest.textContent = String(profile.bestScore).padStart(6, '0');
    this.els.menuTotalCoins.textContent = String(this.shop.coins);
    this.els.shopCoinsValue.textContent = String(this.shop.coins);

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
      this.els.goBest.textContent = String(profile.bestScore).padStart(6, '0');
      this.els.goNewRecord.classList.toggle('hidden', !this.isNewRecord);
    }
  }
}
