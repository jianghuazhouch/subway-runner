import assert from 'node:assert/strict';
import { GameSimulation } from '../src/simulation.js';
import {
  DEFAULT_SPEED_MODE,
  JETPACK_Y,
  LANE_WIDTH,
  RAMP_LENGTH,
  SPEED_MODES,
  TRAIN_HEIGHT,
  TRAIN_LENGTH,
} from '../src/constants.js';

function createDeterministicRng(seed = 12345) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function advanceSim(sim, seconds, dt = 1 / 60) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    sim.step(dt);
  }
}

function testSpeedPresets() {
  const sim = new GameSimulation({ rng: createDeterministicRng(1) });
  assert.equal(sim.speedMode, DEFAULT_SPEED_MODE);
  assert.equal(sim.speedMode, 'comfort');

  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  assert.equal(sim.speed, SPEED_MODES.comfort.baseSpeed);
  advanceSim(sim, 300);
  assert.ok(sim.speed >= SPEED_MODES.comfort.baseSpeed);
  assert.ok(sim.speed <= SPEED_MODES.comfort.maxSpeed + 0.001);

  sim.startRun('relaxed');
  sim.status = 'playing';
  sim.obstacles = [];
  assert.equal(sim.speed, SPEED_MODES.relaxed.baseSpeed);
  advanceSim(sim, 300);
  assert.ok(sim.speed >= SPEED_MODES.relaxed.baseSpeed);
  assert.ok(sim.speed <= SPEED_MODES.relaxed.maxSpeed + 0.001);
}

function testLaneSwitchingJumpAndFastDropRoll() {
  const sim = new GameSimulation({ rng: createDeterministicRng(2) });
  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  sim.coinsList = [];
  sim.itemsList = [];

  assert.equal(sim.player.lane, 0);
  assert.ok(sim.moveLeft());
  assert.equal(sim.player.lane, -1);
  advanceSim(sim, 0.4);
  assert.ok(Math.abs(sim.player.x - -LANE_WIDTH) < 0.01);

  assert.ok(sim.moveRight());
  assert.ok(sim.moveRight());
  assert.equal(sim.player.lane, 1);
  advanceSim(sim, 0.6);
  assert.ok(Math.abs(sim.player.x - LANE_WIDTH) < 0.01);

  // Regular jump
  assert.ok(sim.jump());
  advanceSim(sim, 0.35);
  assert.ok(sim.player.y > 2.2);
  // Fast drop + buffered roll
  assert.ok(sim.roll());
  advanceSim(sim, 0.3);
  assert.equal(sim.player.grounded, true);
  assert.equal(sim.player.isRolling, true);
  advanceSim(sim, 0.8);
  assert.equal(sim.player.isRolling, false);

  // Super Sneakers jump reaches train roof height
  sim.applyPowerup('sneakers');
  assert.ok(sim.jump());
  let maxY = 0;
  for (let i = 0; i < 60; i++) {
    sim.step(1 / 60);
    if (sim.player.y > maxY) maxY = sim.player.y;
  }
  assert.ok(maxY > TRAIN_HEIGHT + 0.5, `Expected super jump > ${TRAIN_HEIGHT}, got ${maxY}`);
}

function testRampClimbingAndRoofStanding() {
  const sim = new GameSimulation({ rng: createDeterministicRng(3) });
  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  sim.coinsList = [];

  // Place ramp train in lane 0 whose ramp tip starts just ahead of player at z = -2
  const rampTipZ = -2;
  const frontZ = rampTipZ - RAMP_LENGTH;
  const trainCenterZ = frontZ - TRAIN_LENGTH * 0.5;
  sim.addObstacle({
    type: 'train',
    lane: 0,
    z: trainCenterZ,
    length: TRAIN_LENGTH,
    hasRamp: true,
  });

  // Prevent pattern generator from interfering
  sim.nextPatternZ = -9999;

  // Run up the ramp onto the train roof
  let reachedRoof = false;
  for (let i = 0; i < 120; i++) {
    sim.step(1 / 60);
    assert.equal(sim.status, 'playing', 'Player should smoothly climb ramp without crashing');
    if (sim.player.onTrain && Math.abs(sim.player.y - TRAIN_HEIGHT) < 0.1) {
      reachedRoof = true;
      break;
    }
  }
  assert.ok(reachedRoof, 'Player should reach train roof via ramp');
}

function testBarrierCollisions() {
  // Low barrier: crash if standing, clear if jumping
  const sim1 = new GameSimulation({ rng: createDeterministicRng(4) });
  sim1.startRun('comfort');
  sim1.status = 'playing';
  sim1.obstacles = [];
  sim1.nextPatternZ = -9999;
  sim1.addObstacle({ type: 'low_barrier', lane: 0, z: -2.0, length: 0.85 });
  advanceSim(sim1, 0.3);
  assert.equal(sim1.status, 'revive');
  sim1.finishToGameOver();
  assert.equal(sim1.status, 'gameover');

  const sim2 = new GameSimulation({ rng: createDeterministicRng(4) });
  sim2.startRun('comfort');
  sim2.status = 'playing';
  sim2.obstacles = [];
  sim2.nextPatternZ = -9999;
  sim2.addObstacle({ type: 'low_barrier', lane: 0, z: -3.5, length: 0.85 });
  sim2.jump();
  advanceSim(sim2, 0.5);
  assert.equal(sim2.status, 'playing');

  // High barrier: crash if standing, clear if rolling
  const sim3 = new GameSimulation({ rng: createDeterministicRng(5) });
  sim3.startRun('comfort');
  sim3.status = 'playing';
  sim3.obstacles = [];
  sim3.nextPatternZ = -9999;
  sim3.addObstacle({ type: 'high_barrier', lane: 0, z: -2.0, length: 0.85 });
  advanceSim(sim3, 0.3);
  assert.equal(sim3.status, 'revive');

  const sim4 = new GameSimulation({ rng: createDeterministicRng(5) });
  sim4.startRun('comfort');
  sim4.status = 'playing';
  sim4.obstacles = [];
  sim4.nextPatternZ = -9999;
  sim4.addObstacle({ type: 'high_barrier', lane: 0, z: -3.0, length: 0.85 });
  sim4.roll();
  advanceSim(sim4, 0.4);
  assert.equal(sim4.status, 'playing');

  // Tall barrier: crash even when jumping normally
  const sim5 = new GameSimulation({ rng: createDeterministicRng(6) });
  sim5.startRun('comfort');
  sim5.status = 'playing';
  sim5.obstacles = [];
  sim5.nextPatternZ = -9999;
  sim5.addObstacle({ type: 'tall_barrier', lane: 0, z: -2.0, length: 0.85 });
  advanceSim(sim5, 0.3);
  assert.equal(sim5.status, 'revive');
}

function testStumbleAndGuardCatch() {
  const sim = new GameSimulation({ rng: createDeterministicRng(7) });
  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  sim.nextPatternZ = -9999;
  sim.guard.closeness = 0.1; // guard far behind initially

  // Place train in lane 1 overlapping z = 0 with frontZ > 0.75
  sim.addObstacle({ type: 'train', lane: 1, z: -4.0, length: TRAIN_LENGTH });
  sim.moveRight();
  advanceSim(sim, 0.16);
  assert.equal(sim.status, 'playing');
  assert.equal(sim.player.lane, 0, 'Side stumble pushes player back to prevLane');
  assert.ok(sim.guard.closeness > 0.85, 'Guard closes in after stumble');

  // Let stumbleTimer & graceTimer expire, while guard is still close (> 0.45)
  advanceSim(sim, 0.8);
  assert.ok(sim.guard.closeness > 0.45);

  // Second side stumble while guard is close -> caught (enters revive prompt)!
  sim.addObstacle({ type: 'train', lane: 1, z: -4.0, length: TRAIN_LENGTH });
  sim.moveRight();
  advanceSim(sim, 0.16);
  assert.equal(sim.status, 'revive');
}

function testReviveFlowAndEscalatingCost() {
  const sim = new GameSimulation({ rng: createDeterministicRng(11) });
  sim.startRun('comfort', { reviveCardStock: 1 });
  sim.status = 'playing';
  sim.obstacles = [];
  sim.nextPatternZ = -9999;

  assert.equal(sim.getReviveCost(), 30);
  sim.addObstacle({ type: 'tall_barrier', lane: 0, z: -2.0, length: 0.85 });
  advanceSim(sim, 0.3);
  assert.equal(sim.status, 'revive');

  // Revive using revive card
  assert.equal(sim.revive({ useCard: true }), true);
  assert.equal(sim.status, 'playing');
  assert.equal(sim.reviveCardStock, 0);
  assert.equal(sim.reviveCount, 1);
  assert.equal(sim.getReviveCost(), 60);
  assert.ok(sim.player.graceTimer >= 2.0);
  assert.equal(sim.obstacles.length, 0);

  // Grace expires, crash again -> revive cost doubles
  advanceSim(sim, 2.3);
  sim.addObstacle({ type: 'tall_barrier', lane: 0, z: -2.0, length: 0.85 });
  advanceSim(sim, 0.3);
  assert.equal(sim.status, 'revive');
  assert.equal(sim.revive({ useCard: false }), true);
  assert.equal(sim.getReviveCost(), 120);

  // Let 5s revive countdown expire automatically -> gameover
  advanceSim(sim, 2.3);
  sim.addObstacle({ type: 'tall_barrier', lane: 0, z: -2.0, length: 0.85 });
  advanceSim(sim, 0.3);
  assert.equal(sim.status, 'revive');
  advanceSim(sim, 5.2);
  assert.equal(sim.status, 'gameover');
}

function testHoverboardProtection() {
  const sim = new GameSimulation({ rng: createDeterministicRng(8) });
  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  sim.nextPatternZ = -9999;

  assert.ok(sim.activateHoverboard());
  assert.ok(sim.powerups.hoverboard > 0);
  assert.equal(sim.hoverboardStock, 2);

  sim.addObstacle({ type: 'tall_barrier', lane: 0, z: -1.5, length: 0.85 });
  advanceSim(sim, 0.25);

  assert.equal(sim.status, 'playing', 'Hoverboard saves player from crash');
  assert.equal(sim.powerups.hoverboard, 0, 'Hoverboard consumed on impact');
  assert.equal(sim.obstacles.length, 0, 'Nearby obstacles cleared on hoverboard break');
  assert.ok(sim.player.graceTimer > 0.5);
}

function testCoinsMagnetMultiplierAndJetpack() {
  const sim = new GameSimulation({ rng: createDeterministicRng(9) });
  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  sim.coinsList = [];
  sim.nextPatternZ = -9999;

  // 2x Multiplier doubles coin score
  sim.applyPowerup('multiplier');
  sim.applyPowerup('magnet');
  sim.addCoin(-LANE_WIDTH, 0.85, -6);
  sim.addCoin(LANE_WIDTH, 0.85, -8);

  const beforeScore = sim.score;
  advanceSim(sim, 0.8);
  assert.equal(sim.coins, 2, 'Magnet pulls coins from adjacent lanes');
  assert.ok(sim.score - beforeScore >= 40, '2x multiplier doubles coin score');

  // Jetpack flies to JETPACK_Y, spawns sky coins, and clears landing hazards on end
  sim.applyPowerup('jetpack');
  assert.ok(sim.coinsList.some((c) => Math.abs(c.y - (JETPACK_Y + 0.7)) < 0.2));
  advanceSim(sim, 1.0);
  assert.ok(sim.player.y > 8.5, 'Player flies high during jetpack');

  // Put hazard right ahead before jetpack expires
  sim.addObstacle({ type: 'tall_barrier', lane: 0, z: -10, length: 0.85 });
  advanceSim(sim, 8.2);
  assert.equal(sim.powerups.jetpack, 0);
  assert.equal(sim.obstacles.length, 0, 'Landing zone cleared when jetpack ends');
  assert.equal(sim.status, 'playing');
}

function testProceduralGeneratorAlwaysPassable() {
  const sim = new GameSimulation({ rng: createDeterministicRng(42) });
  sim.startRun('comfort');
  sim.status = 'playing';
  sim.obstacles = [];
  sim.nextPatternZ = -40;

  for (let i = 0; i < 200; i++) {
    sim.spawnNextPattern(sim.nextPatternZ);
  }

  // Verify every 1.0m Z-slice across the generated static obstacles has at least 1 passable lane
  // (either empty, or a low_barrier you can jump, or a high_barrier you can roll, or a ramp train)
  const minZ = Math.min(...sim.obstacles.map((o) => o.z));
  for (let z = -40; z >= minZ; z -= 1.0) {
    let blockedLanes = 0;
    for (const lane of [-1, 0, 1]) {
      const blocking = sim.obstacles.some((o) => {
        if (o.lane !== lane) return false;
        const backZ = o.z - o.length * 0.5;
        const frontZ = o.z + o.length * 0.5;
        if (z < backZ || z > frontZ) return false;
        // A tall barrier or non-ramp stationary train without roof entry blocks ground lane
        return o.type === 'tall_barrier' || (o.type === 'train' && !o.hasRamp && !o.moving);
      });
      if (blocking) blockedLanes += 1;
    }
    assert.ok(blockedLanes < 3, `All 3 lanes fully blocked at z=${z}`);
  }
}

testSpeedPresets();
testLaneSwitchingJumpAndFastDropRoll();
testRampClimbingAndRoofStanding();
testBarrierCollisions();
testStumbleAndGuardCatch();
testHoverboardProtection();
testCoinsMagnetMultiplierAndJetpack();
testProceduralGeneratorAlwaysPassable();
testReviveFlowAndEscalatingCost();

console.log('All simulation tests passed (9/9 suites).');
