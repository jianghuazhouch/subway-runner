import {
  BARRIER_DEPTH,
  DEFAULT_SPEED_MODE,
  DESPAWN_BEHIND_Z,
  FAST_DROP_VELOCITY,
  GRAVITY,
  HIGH_BARRIER_BOTTOM,
  HIGH_BARRIER_TOP,
  INITIAL_HOVERBOARD_STOCK,
  INTRO_DURATION,
  JETPACK_Y,
  JUMP_VELOCITY,
  LANES,
  LANE_SWITCH_SPEED,
  LANE_WIDTH,
  LOW_BARRIER_HEIGHT,
  PLAYER_HEIGHT,
  PLAYER_HIT_RADIUS,
  PLAYER_ROLL_HEIGHT,
  POWERUP_DURATIONS,
  RAMP_LENGTH,
  REVIVE_BASE_COST,
  REVIVE_COUNTDOWN,
  ROLL_DURATION,
  SPAWN_AHEAD_Z,
  SPEED_MODES,
  SUPER_JUMP_VELOCITY,
  TALL_BARRIER_HEIGHT,
  TRAIN_HEIGHT,
  TRAIN_LENGTH,
  COLORS,
} from './constants.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export class GameSimulation {
  constructor({ rng = Math.random } = {}) {
    this.rng = rng;
    this.nextEntityId = 1;
    this.speedMode = DEFAULT_SPEED_MODE;
    this.status = 'menu';
    this.introTimer = 0;
    this.events = [];
    this.resetState();
  }

  resetState(loadout = null) {
    const modeCfg = SPEED_MODES[this.speedMode] || SPEED_MODES[DEFAULT_SPEED_MODE];
    this.speed = modeCfg.baseSpeed;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.baseMultiplier = loadout?.baseMultiplier ?? 1;
    this.runMultiplier = this.baseMultiplier;
    this.powerupDurations = {
      ...POWERUP_DURATIONS,
      ...(loadout?.powerupDurations || {}),
    };
    this.hoverboardStock = loadout?.hoverboardStock ?? INITIAL_HOVERBOARD_STOCK;
    this.reviveCardStock = loadout?.reviveCardStock ?? 0;
    this.headstartStock = loadout?.headstartStock ?? 0;
    this.boosterStock = loadout?.boosterStock ?? 0;
    this.boardAbility = loadout?.boardAbility ?? 'none';
    this.runElapsed = 0;
    this.headstartUsed = false;
    this.boosterUsed = false;
    this.reviveCount = 0;
    this.reviveTimer = 0;

    this.player = {
      lane: 0,
      prevLane: 0,
      x: 0,
      y: 0,
      vy: 0,
      grounded: true,
      onTrain: false,
      isRolling: false,
      rollTimer: 0,
      stumbleTimer: 0,
      graceTimer: 0,
      airTime: 0,
      runCycle: 0,
      bufferedAction: null,
      bufferTimer: 0,
    };

    this.guard = {
      z: 2.2,
      closeness: 0.75,
      catching: false,
    };

    this.powerups = {
      magnet: 0,
      jetpack: 0,
      sneakers: 0,
      multiplier: 0,
      hoverboard: 0,
    };

    this.obstacles = [];
    this.coinsList = [];
    this.itemsList = [];
    this.nextPatternZ = -58;
    this.patternIndex = 0;
    this.lastMovingLane = null;
    this.events = [];
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  consumeEvents() {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  setSpeedMode(mode) {
    if (!SPEED_MODES[mode]) return;
    this.speedMode = mode;
    const cfg = SPEED_MODES[mode];
    if (this.status === 'menu') {
      this.speed = cfg.baseSpeed;
    } else {
      this.speed = clamp(this.speed, cfg.baseSpeed, cfg.maxSpeed);
    }
  }

  startRun(speedMode = this.speedMode, loadout = null) {
    if (speedMode && SPEED_MODES[speedMode]) {
      this.speedMode = speedMode;
    }
    this.resetState(loadout);
    this.status = 'intro';
    this.introTimer = INTRO_DURATION;
    this.guard.closeness = 1.0;
    this.guard.z = 1.8;
    this.emit('whistle');
    // Pre-populate upcoming track so the world is immediately rich
    while (this.nextPatternZ > SPAWN_AHEAD_Z) {
      this.spawnNextPattern(this.nextPatternZ);
    }
  }

  resetToMenu() {
    this.resetState();
    this.status = 'menu';
  }

  togglePause() {
    if (this.status === 'playing') {
      this.status = 'paused';
      return true;
    }
    if (this.status === 'paused') {
      this.status = 'playing';
      return true;
    }
    return false;
  }

  setBufferedAction(action) {
    this.player.bufferedAction = action;
    this.player.bufferTimer = 0.22;
  }

  moveLeft() {
    if (this.status !== 'playing') return false;
    if (this.player.lane > -1) {
      this.player.prevLane = this.player.lane;
      this.player.lane -= 1;
      this.emit('lane', { dir: -1, lane: this.player.lane });
      return true;
    }
    this.setBufferedAction('left');
    return false;
  }

  moveRight() {
    if (this.status !== 'playing') return false;
    if (this.player.lane < 1) {
      this.player.prevLane = this.player.lane;
      this.player.lane += 1;
      this.emit('lane', { dir: 1, lane: this.player.lane });
      return true;
    }
    this.setBufferedAction('right');
    return false;
  }

  jump() {
    if (this.status !== 'playing') return false;
    if (this.powerups.jetpack > 0) return false;

    if (this.player.grounded || this.player.airTime < 0.08) {
      const hasSneakers = this.powerups.sneakers > 0;
      const hasBoardJump =
        !hasSneakers &&
        this.powerups.hoverboard > 0 &&
        (this.boardAbility === 'super_jump' || this.boardAbility === 'all_star');
      this.player.vy = hasSneakers
        ? SUPER_JUMP_VELOCITY
        : hasBoardJump
          ? JUMP_VELOCITY * 1.18
          : JUMP_VELOCITY;
      this.player.grounded = false;
      this.player.onTrain = false;
      this.player.isRolling = false;
      this.player.rollTimer = 0;
      this.player.airTime = 0.09;
      this.emit('jump', { superJump: hasSneakers || hasBoardJump });
      return true;
    }

    this.setBufferedAction('jump');
    return false;
  }

  roll() {
    if (this.status !== 'playing') return false;
    if (this.powerups.jetpack > 0) return false;

    if (!this.player.grounded) {
      this.player.vy = Math.min(this.player.vy, FAST_DROP_VELOCITY);
      this.setBufferedAction('roll');
      return true;
    }

    if (!this.player.isRolling) {
      this.player.isRolling = true;
      this.player.rollTimer = ROLL_DURATION;
      this.emit('roll');
      return true;
    }
    return false;
  }

  activateHoverboard() {
    if (this.status !== 'playing') return false;
    if (this.powerups.hoverboard > 0 || this.hoverboardStock <= 0) return false;
    if (this.powerups.jetpack > 0) return false;
    this.hoverboardStock -= 1;
    const bonus =
      this.boardAbility === 'long_shield' || this.boardAbility === 'all_star'
        ? 5
        : this.boardAbility === 'shield_plus_3'
          ? 3
          : 0;
    this.powerups.hoverboard = (this.powerupDurations.hoverboard || POWERUP_DURATIONS.hoverboard) + bonus;
    this.emit('hoverboard_on', { stock: this.hoverboardStock });
    return true;
  }

  getReviveCost() {
    return REVIVE_BASE_COST * Math.pow(2, Math.min(this.reviveCount, 4));
  }

  revive({ useCard = false } = {}) {
    if (this.status !== 'revive') return false;
    if (useCard) {
      if (this.reviveCardStock <= 0) return false;
      this.reviveCardStock -= 1;
    }

    this.status = 'playing';
    this.reviveCount += 1;
    this.reviveTimer = 0;

    // Clear nearby hazards so revive landing is 100% safe
    this.obstacles = this.obstacles.filter((obs) => obs.z < -42 || obs.z > 12);
    this.player.lane = 0;
    this.player.prevLane = 0;
    this.player.x = 0;
    this.player.y = 0;
    this.player.vy = 0;
    this.player.grounded = true;
    this.player.onTrain = false;
    this.player.isRolling = false;
    this.player.rollTimer = 0;
    this.player.stumbleTimer = 0;
    this.player.graceTimer = 2.2;
    this.player.bufferedAction = null;
    this.player.bufferTimer = 0;

    this.guard.catching = false;
    this.guard.closeness = 0.25;
    this.guard.z = 5.2;

    this.emit('revive', { useCard, reviveCount: this.reviveCount });
    return true;
  }

  finishToGameOver() {
    if (this.status !== 'revive') return false;
    this.status = 'gameover';
    this.reviveTimer = 0;
    this.emit('gameover');
    return true;
  }

  activateHeadstart() {
    if (this.status !== 'playing') return false;
    if (this.runElapsed > 6.0 || this.headstartStock <= 0 || this.headstartUsed) return false;
    if (this.powerups.jetpack > 0) return false;
    this.headstartStock -= 1;
    this.headstartUsed = true;
    this.powerups.jetpack = this.powerupDurations.jetpack || POWERUP_DURATIONS.jetpack;
    this.player.isRolling = false;
    this.player.rollTimer = 0;
    this.spawnJetpackCoins();
    this.emit('headstart');
    return true;
  }

  activateScoreBooster() {
    if (this.status !== 'playing') return false;
    if (this.runElapsed > 6.0 || this.boosterStock <= 0 || this.boosterUsed) return false;
    this.boosterStock -= 1;
    this.boosterUsed = true;
    this.baseMultiplier += 2;
    this.emit('booster', { baseMultiplier: this.baseMultiplier });
    return true;
  }

  getPlayerHeight() {
    return this.player.isRolling ? PLAYER_ROLL_HEIGHT : PLAYER_HEIGHT;
  }

  getFloorHeightAt(lane, yRef, zPos = 0) {
    let floorY = 0;
    let onTrain = false;

    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.type !== 'train' || obs.lane !== lane) continue;

      const backZ = obs.z - obs.length * 0.5;
      const frontZ = obs.z + obs.length * 0.5;

      // Ramp ascends from rampTipZ (frontZ + RAMP_LENGTH, y=0) up to frontZ (y=TRAIN_HEIGHT)
      if (obs.hasRamp) {
        const rampTipZ = frontZ + RAMP_LENGTH;
        if (zPos >= frontZ && zPos <= rampTipZ) {
          const t = clamp((rampTipZ - zPos) / RAMP_LENGTH, 0, 1);
          const rampY = TRAIN_HEIGHT * t;
          if (yRef >= rampY - 0.85 && rampY >= floorY) {
            floorY = rampY;
            onTrain = t > 0.85;
          }
        }
      }

      if (zPos >= backZ && zPos <= frontZ) {
        if (yRef >= TRAIN_HEIGHT - 0.55 && TRAIN_HEIGHT >= floorY) {
          floorY = TRAIN_HEIGHT;
          onTrain = true;
        }
      }
    }

    return { floorY, onTrain };
  }

  triggerStumble(pushBackLane = true) {
    if (this.player.graceTimer > 0) return;

    if (pushBackLane && this.player.prevLane !== this.player.lane) {
      this.player.lane = this.player.prevLane;
    }

    if (this.guard.closeness > 0.45 && this.player.stumbleTimer <= 0) {
      // Second mistake while guard is right behind -> caught!
      this.handleFatalHit('caught');
      return;
    }

    this.player.stumbleTimer = 0.45;
    this.player.graceTimer = 0.65;
    this.guard.closeness = 1.0;
    this.emit('stumble');
  }

  handleFatalHit(reason = 'crash') {
    if (this.powerups.hoverboard > 0) {
      this.powerups.hoverboard = 0;
      this.player.graceTimer = 1.4;
      this.player.stumbleTimer = 0;
      this.guard.closeness = Math.max(0.25, this.guard.closeness - 0.4);
      // Clear nearby obstacles on hoverboard explosion
      this.obstacles = this.obstacles.filter((obs) => obs.z < -30 || obs.z > 8);
      this.emit('hoverboard_break');
      return;
    }

    this.status = 'revive';
    this.reviveTimer = REVIVE_COUNTDOWN;
    this.guard.catching = true;
    this.guard.closeness = 1.0;
    this.guard.z = 0.9;
    this.emit('crash', { reason });
  }

  step(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), 0.05);
    if (dt === 0) return;

    if (this.status === 'revive') {
      this.reviveTimer = Math.max(0, this.reviveTimer - dt);
      if (this.reviveTimer === 0) {
        this.finishToGameOver();
      }
      return;
    }

    if (this.status === 'menu' || this.status === 'paused' || this.status === 'gameover') {
      if (this.status === 'menu') {
        this.player.runCycle += dt * 3.0;
      }
      return;
    }

    if (this.status === 'intro') {
      this.introTimer -= dt;
      this.player.runCycle += dt * 11.0;
      this.guard.closeness = 0.95;
      this.guard.z = 2.0;
      if (this.introTimer <= 0) {
        this.introTimer = 0;
        this.status = 'playing';
      }
      return;
    }

    const modeCfg = SPEED_MODES[this.speedMode] || SPEED_MODES[DEFAULT_SPEED_MODE];
    this.runElapsed += dt;
    this.speed = Math.min(modeCfg.maxSpeed, this.speed + modeCfg.rampPerSec * dt);

    const effectiveSpeed = this.powerups.jetpack > 0 ? this.speed * 1.45 : this.speed;
    const dz = effectiveSpeed * dt;

    this.distance += dz;
    this.runMultiplier = this.baseMultiplier * (this.powerups.multiplier > 0 ? 2 : 1);
    this.score += dz * 1.25 * this.runMultiplier;

    // Power-up timers
    const wasJetpack = this.powerups.jetpack > 0;
    for (const key of Object.keys(this.powerups)) {
      if (this.powerups[key] > 0) {
        this.powerups[key] = Math.max(0, this.powerups[key] - dt);
      }
    }
    if (wasJetpack && this.powerups.jetpack === 0) {
      // Clear ground hazards underneath landing zone so jetpack descent is always fair
      this.obstacles = this.obstacles.filter((obs) => obs.z < -34 || obs.z > 8);
      this.player.graceTimer = Math.max(this.player.graceTimer, 1.2);
      this.emit('jetpack_end');
    }

    // Timers
    if (this.player.stumbleTimer > 0) {
      this.player.stumbleTimer = Math.max(0, this.player.stumbleTimer - dt);
    }
    if (this.player.graceTimer > 0) {
      this.player.graceTimer = Math.max(0, this.player.graceTimer - dt);
    }
    if (this.player.rollTimer > 0) {
      this.player.rollTimer = Math.max(0, this.player.rollTimer - dt);
      if (this.player.rollTimer === 0) {
        this.player.isRolling = false;
      }
    }
    if (this.player.bufferTimer > 0) {
      this.player.bufferTimer = Math.max(0, this.player.bufferTimer - dt);
      if (this.player.bufferTimer === 0) {
        this.player.bufferedAction = null;
      }
    }

    // Guard gradually falls back while running cleanly
    this.guard.closeness = Math.max(0.0, this.guard.closeness - dt * 0.085);
    this.guard.z = 1.6 + (1 - this.guard.closeness) * 5.0;

    // Lane movement (X)
    const targetX = this.player.lane * LANE_WIDTH;
    const dx = targetX - this.player.x;
    const maxStepX = LANE_SWITCH_SPEED * dt;
    if (Math.abs(dx) <= maxStepX) {
      this.player.x = targetX;
    } else {
      this.player.x += Math.sign(dx) * maxStepX;
    }

    // Vertical physics (Y)
    if (this.powerups.jetpack > 0) {
      this.player.y += (JETPACK_Y - this.player.y) * Math.min(1, dt * 6.5);
      this.player.vy = 0;
      this.player.grounded = false;
      this.player.onTrain = false;
      this.player.isRolling = false;
      this.player.rollTimer = 0;
    } else {
      const prevY = this.player.y;
      this.player.vy += GRAVITY * dt;
      this.player.y += this.player.vy * dt;

      const { floorY, onTrain } = this.getFloorHeightAt(this.player.lane, prevY, 0);
      if (this.player.y <= floorY) {
        const landedFromAir = !this.player.grounded && this.player.vy < -6;
        this.player.y = floorY;
        this.player.vy = 0;
        this.player.grounded = true;
        this.player.onTrain = onTrain;
        this.player.airTime = 0;
        if (landedFromAir) {
          this.emit('land', { onTrain });
        }
        if (this.player.bufferedAction) {
          const act = this.player.bufferedAction;
          this.player.bufferedAction = null;
          this.player.bufferTimer = 0;
          if (act === 'jump') this.jump();
          else if (act === 'roll') this.roll();
          else if (act === 'left') this.moveLeft();
          else if (act === 'right') this.moveRight();
        }
      } else {
        this.player.grounded = false;
        this.player.onTrain = false;
        this.player.airTime += dt;
      }
    }

    this.player.runCycle += dt * (effectiveSpeed * 0.72);

    // Move obstacles, coins, powerups toward +Z
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const extra = obs.moving ? modeCfg.oncomingBonus : 0;
      obs.z += (effectiveSpeed + extra) * dt;
    }

    for (let i = 0; i < this.coinsList.length; i++) {
      const coin = this.coinsList[i];
      coin.z += dz;
      coin.spin += dt * 4.5;

      // Magnet attraction (or mini-magnet passive from Golden Bolt / Phantom King board)
      const hasFullMagnet = this.powerups.magnet > 0;
      const hasBoardMagnet =
        !hasFullMagnet &&
        this.powerups.hoverboard > 0 &&
        (this.boardAbility === 'mini_magnet' || this.boardAbility === 'all_star');
      if ((hasFullMagnet || hasBoardMagnet) && !coin.collected) {
        const distZ = coin.z;
        const range = hasFullMagnet ? -24 : -12;
        if (distZ > range && distZ < 2.5) {
          const pull = Math.min(1, dt * (hasFullMagnet ? 11.0 : 8.5));
          coin.x += (this.player.x - coin.x) * pull;
          coin.y += (this.player.y + 1.0 - coin.y) * pull;
          coin.z += (0 - coin.z) * pull * 0.7;
        }
      }
    }

    for (let i = 0; i < this.itemsList.length; i++) {
      const item = this.itemsList[i];
      item.z += dz;
      item.spin += dt * 2.8;
    }

    // Spawn upcoming patterns
    this.nextPatternZ += dz;
    while (this.nextPatternZ > SPAWN_AHEAD_Z) {
      this.spawnNextPattern(this.nextPatternZ);
    }

    // Check collisions (skip ground collisions during jetpack flight)
    if (this.powerups.jetpack <= 0) {
      this.checkObstacleCollisions();
    }
    this.checkPickups();

    // Despawn behind camera
    this.obstacles = this.obstacles.filter((obs) => obs.z - obs.length * 0.5 < DESPAWN_BEHIND_Z);
    this.coinsList = this.coinsList.filter((c) => !c.collected && c.z < DESPAWN_BEHIND_Z);
    this.itemsList = this.itemsList.filter((it) => !it.collected && it.z < DESPAWN_BEHIND_Z);
  }

  checkObstacleCollisions() {
    if (this.status !== 'playing') return;

    const pBottom = this.player.y;
    const pTop = this.player.y + this.getPlayerHeight();
    const targetX = this.player.lane * LANE_WIDTH;
    const switchingLane = Math.abs(this.player.x - targetX) > 0.35;

    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const obsX = obs.lane * LANE_WIDTH;
      const halfW = obs.type === 'train' ? 1.15 : 1.05;

      if (Math.abs(this.player.x - obsX) > halfW + PLAYER_HIT_RADIUS * 0.55) {
        continue;
      }

      const backZ = obs.z - obs.length * 0.5;
      const frontZ = obs.z + obs.length * 0.5;

      // Check Z overlap with player at z = 0
      if (frontZ < -0.45 || backZ > 0.45) {
        continue;
      }

      if (obs.type === 'train') {
        if (pBottom >= TRAIN_HEIGHT - 0.55) {
          // Safely riding on top of train
          continue;
        }
        // If walking up a ramp, allow entering top smoothly
        if (obs.hasRamp && frontZ >= -0.45 && pBottom >= TRAIN_HEIGHT - 0.9) {
          continue;
        }
        // Side clip while switching lanes into a train -> stumble
        if (switchingLane && frontZ > 0.75) {
          this.triggerStumble(true);
          return;
        }
        // Front or solid collision
        if (this.player.graceTimer <= 0) {
          this.handleFatalHit(obs.moving ? 'oncoming_train' : 'train');
        }
        return;
      }

      if (obs.type === 'low_barrier') {
        if (pBottom < LOW_BARRIER_HEIGHT - 0.15 && this.player.graceTimer <= 0) {
          this.handleFatalHit('low_barrier');
          return;
        }
      } else if (obs.type === 'high_barrier') {
        const hitsOverhead =
          !this.player.isRolling &&
          pBottom < HIGH_BARRIER_TOP - 0.2 &&
          pTop > HIGH_BARRIER_BOTTOM + 0.15;
        if (hitsOverhead && this.player.graceTimer <= 0) {
          this.handleFatalHit('high_barrier');
          return;
        }
      } else if (obs.type === 'tall_barrier') {
        if (pBottom < TALL_BARRIER_HEIGHT - 0.2 && this.player.graceTimer <= 0) {
          this.handleFatalHit('tall_barrier');
          return;
        }
      }
    }
  }

  checkPickups() {
    const px = this.player.x;
    const py = this.player.y + this.getPlayerHeight() * 0.5;

    for (let i = 0; i < this.coinsList.length; i++) {
      const coin = this.coinsList[i];
      if (coin.collected) continue;
      const dx = coin.x - px;
      const dy = coin.y - py;
      const dz = coin.z;
      if (dx * dx + dy * dy + dz * dz < 1.55 * 1.55) {
        coin.collected = true;
        const coinGain =
          this.powerups.hoverboard > 0 && this.boardAbility === 'double_coins' ? 2 : 1;
        this.coins += coinGain;
        this.score += 10 * coinGain * this.runMultiplier;
        this.emit('coin', { x: coin.x, y: coin.y, z: coin.z });
      }
    }

    for (let i = 0; i < this.itemsList.length; i++) {
      const item = this.itemsList[i];
      if (item.collected) continue;
      const dx = item.lane * LANE_WIDTH - px;
      const dy = item.y - py;
      const dz = item.z;
      if (dx * dx + dy * dy + dz * dz < 1.7 * 1.7) {
        item.collected = true;
        this.applyPowerup(item.kind);
      }
    }
  }

  applyPowerup(kind) {
    if (kind === 'jetpack') {
      this.powerups.jetpack = this.powerupDurations.jetpack || POWERUP_DURATIONS.jetpack;
      this.player.isRolling = false;
      this.player.rollTimer = 0;
      this.spawnJetpackCoins();
    } else if (kind === 'magnet') {
      this.powerups.magnet = this.powerupDurations.magnet || POWERUP_DURATIONS.magnet;
    } else if (kind === 'sneakers') {
      this.powerups.sneakers = this.powerupDurations.sneakers || POWERUP_DURATIONS.sneakers;
    } else if (kind === 'multiplier') {
      this.powerups.multiplier = this.powerupDurations.multiplier || POWERUP_DURATIONS.multiplier;
    }
    this.emit('powerup', { kind });
  }

  spawnJetpackCoins() {
    const modeCfg = SPEED_MODES[this.speedMode] || SPEED_MODES[DEFAULT_SPEED_MODE];
    const dur = this.powerupDurations.jetpack || POWERUP_DURATIONS.jetpack;
    const flightDist = Math.min(340, modeCfg.baseSpeed * 1.45 * dur);
    let lane = 0;
    for (let d = 14; d < flightDist; d += 3.2) {
      if (Math.floor(d / 18) % 2 === 1 && Math.abs(d % 18) < 3.2) {
        lane = LANES[Math.floor(this.rng() * 3)];
      }
      this.addCoin(lane * LANE_WIDTH, JETPACK_Y + 0.7, -d);
    }
  }

  addObstacle(opts) {
    this.obstacles.push({
      id: this.nextEntityId++,
      type: opts.type,
      lane: opts.lane,
      z: opts.z,
      length: opts.length,
      livery: opts.livery || COLORS.trainLiveries[Math.floor(this.rng() * COLORS.trainLiveries.length)],
      hasRamp: Boolean(opts.hasRamp),
      moving: Boolean(opts.moving),
    });
  }

  addCoin(x, y, z) {
    this.coinsList.push({
      id: this.nextEntityId++,
      x,
      y,
      z,
      spin: (Math.abs(z) * 0.2) % (Math.PI * 2),
      collected: false,
    });
  }

  addCoinLine(lane, startZ, count, stepZ = 2.6, y = 0.85) {
    const x = lane * LANE_WIDTH;
    for (let i = 0; i < count; i++) {
      this.addCoin(x, y, startZ - i * stepZ);
    }
  }

  addCoinArc(lane, centerZ, count = 5, spanZ = 8.5, peakY = 2.6) {
    const x = lane * LANE_WIDTH;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const u = t * 2 - 1; // -1 to 1
      const y = 0.85 + (1 - u * u) * (peakY - 0.85);
      const z = centerZ + spanZ * 0.5 - t * spanZ;
      this.addCoin(x, y, z);
    }
  }

  addPowerup(kind, lane, z, y = 1.1) {
    this.itemsList.push({
      id: this.nextEntityId++,
      kind,
      lane,
      z,
      y,
      spin: 0,
      collected: false,
    });
  }

  pickShuffledLanes() {
    const arr = [-1, 0, 1];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  spawnNextPattern(baseZ) {
    this.patternIndex += 1;
    const lanes = this.pickShuffledLanes();
    const openLane = lanes[0];
    const laneB = lanes[1];
    const laneC = lanes[2];

    // Weight pattern variety while keeping early patterns friendly
    const patternType =
      this.patternIndex <= 2
        ? this.patternIndex === 1
          ? 2
          : 0
        : Math.floor(this.rng() * 7);

    let advance = 30;

    if (patternType === 0) {
      // 1. Stationary train(s) in 1 or 2 lanes with coin line on open lane
      const twoTrains = this.rng() > 0.42;
      this.addObstacle({ type: 'train', lane: laneB, z: baseZ - 7, length: TRAIN_LENGTH });
      if (twoTrains) {
        this.addObstacle({ type: 'train', lane: laneC, z: baseZ - 7, length: TRAIN_LENGTH });
      } else {
        this.addCoinLine(laneC, baseZ - 2, 5, 2.8, 0.85);
      }
      this.addCoinLine(openLane, baseZ - 1, 6, 2.7, 0.85);
      advance = 28;
    } else if (patternType === 1) {
      // 2. Ramp train leading onto a 2-car roof chain with roof coins
      const trainLane = laneB;
      const car1Z = baseZ - RAMP_LENGTH - TRAIN_LENGTH * 0.5;
      const car2Z = car1Z - TRAIN_LENGTH - 3.6;
      this.addObstacle({
        type: 'train',
        lane: trainLane,
        z: car1Z,
        length: TRAIN_LENGTH,
        hasRamp: true,
      });
      this.addObstacle({
        type: 'train',
        lane: trainLane,
        z: car2Z,
        length: TRAIN_LENGTH,
        hasRamp: false,
      });
      // Adjacent stationary train in laneC, openLane completely clear
      this.addObstacle({
        type: 'train',
        lane: laneC,
        z: car1Z - 2,
        length: TRAIN_LENGTH,
      });
      // Coins up the ramp and across both roofs
      this.addCoinLine(trainLane, baseZ - 1.5, 4, 2.2, TRAIN_HEIGHT * 0.65);
      this.addCoinLine(trainLane, car1Z + 4, 4, 2.8, TRAIN_HEIGHT + 0.85);
      this.addCoinLine(trainLane, car2Z + 4, 4, 2.8, TRAIN_HEIGHT + 0.85);
      this.addCoinLine(openLane, baseZ - 4, 6, 3.0, 0.85);
      advance = 44;
    } else if (patternType === 2) {
      // 3. Low barriers with 5-coin parabolic jump arcs
      this.addObstacle({ type: 'low_barrier', lane: laneB, z: baseZ - 4, length: BARRIER_DEPTH });
      this.addCoinArc(laneB, baseZ - 4, 5, 8.0, 2.55);
      if (this.rng() > 0.4) {
        this.addObstacle({ type: 'low_barrier', lane: laneC, z: baseZ - 4, length: BARRIER_DEPTH });
        this.addCoinArc(laneC, baseZ - 4, 5, 8.0, 2.55);
      } else {
        this.addCoinLine(laneC, baseZ, 5, 2.6, 0.85);
      }
      this.addCoinLine(openLane, baseZ, 5, 2.6, 0.85);
      advance = 24;
    } else if (patternType === 3) {
      // 4. High overhead barriers with low ground coin trails underneath
      this.addObstacle({ type: 'high_barrier', lane: laneB, z: baseZ - 4, length: BARRIER_DEPTH });
      this.addCoinLine(laneB, baseZ + 1, 5, 2.4, 0.55);
      if (this.rng() > 0.45) {
        this.addObstacle({ type: 'high_barrier', lane: laneC, z: baseZ - 4, length: BARRIER_DEPTH });
      } else {
        this.addObstacle({ type: 'tall_barrier', lane: laneC, z: baseZ - 4, length: BARRIER_DEPTH });
      }
      this.addCoinLine(openLane, baseZ, 5, 2.6, 0.85);
      advance = 24;
    } else if (patternType === 4) {
      // 5. Alternating low/high/tall obstacles with diagonal guiding coins
      this.addObstacle({ type: 'tall_barrier', lane: laneB, z: baseZ - 3, length: BARRIER_DEPTH });
      this.addObstacle({ type: 'low_barrier', lane: laneC, z: baseZ - 3, length: BARRIER_DEPTH });
      this.addObstacle({ type: 'high_barrier', lane: openLane, z: baseZ - 15, length: BARRIER_DEPTH });
      this.addObstacle({ type: 'tall_barrier', lane: laneC, z: baseZ - 15, length: BARRIER_DEPTH });
      // Diagonal coin guide: openLane -> laneB
      this.addCoin(openLane * LANE_WIDTH, 0.85, baseZ + 1);
      this.addCoin(openLane * LANE_WIDTH, 0.85, baseZ - 3);
      this.addCoin(((openLane + laneB) * 0.5) * LANE_WIDTH, 0.85, baseZ - 8);
      this.addCoinLine(laneB, baseZ - 11, 4, 2.4, 0.85);
      advance = 30;
    } else if (patternType === 5) {
      // 6. Oncoming moving train in 1 lane; other 2 lanes stay cleanly passable
      const movingLane = laneB === this.lastMovingLane ? laneC : laneB;
      this.lastMovingLane = movingLane;
      this.addObstacle({
        type: 'train',
        lane: movingLane,
        z: baseZ - 24,
        length: TRAIN_LENGTH,
        moving: true,
      });
      if (this.rng() > 0.5) {
        const otherLane = movingLane === laneB ? laneC : laneB;
        this.addObstacle({ type: 'low_barrier', lane: otherLane, z: baseZ - 5, length: BARRIER_DEPTH });
      }
      this.addCoinLine(openLane, baseZ - 1, 6, 2.8, 0.85);
      advance = 34;
    } else {
      // 7. Power-up section on a safe lane or train roof
      const kinds = ['magnet', 'jetpack', 'sneakers', 'multiplier'];
      const kind = kinds[Math.floor(this.rng() * kinds.length)];
      if (this.rng() > 0.45) {
        const carZ = baseZ - RAMP_LENGTH - TRAIN_LENGTH * 0.5;
        this.addObstacle({
          type: 'train',
          lane: laneB,
          z: carZ,
          length: TRAIN_LENGTH,
          hasRamp: true,
        });
        this.addPowerup(kind, laneB, carZ, TRAIN_HEIGHT + 1.0);
        this.addCoinLine(openLane, baseZ - 2, 5, 2.8, 0.85);
        advance = 32;
      } else {
        this.addObstacle({ type: 'low_barrier', lane: laneC, z: baseZ - 5, length: BARRIER_DEPTH });
        this.addPowerup(kind, openLane, baseZ - 7, 1.0);
        this.addCoinLine(openLane, baseZ, 3, 2.5, 0.85);
        advance = 26;
      }
    }

    this.nextPatternZ -= advance;
  }
}
