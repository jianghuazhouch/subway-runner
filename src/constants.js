export const LANE_WIDTH = 3.0;
export const LANES = [-1, 0, 1];

export const DEFAULT_SPEED_MODE = 'comfort';

export const SPEED_MODES = {
  relaxed: {
    id: 'relaxed',
    label: '悠闲慢速',
    description: '轻松观景节奏',
    baseSpeed: 13.5,
    maxSpeed: 20.5,
    rampPerSec: 0.04,
    oncomingBonus: 7.0,
  },
  comfort: {
    id: 'comfort',
    label: '舒适默认',
    description: '流畅好操控',
    baseSpeed: 16.0,
    maxSpeed: 24.5,
    rampPerSec: 0.05,
    oncomingBonus: 9.0,
  },
  classic: {
    id: 'classic',
    label: '经典速度',
    description: '原版挑战节奏',
    baseSpeed: 20.5,
    maxSpeed: 32.0,
    rampPerSec: 0.075,
    oncomingBonus: 12.0,
  },
};

// Physics
export const GRAVITY = -42.0;
export const JUMP_VELOCITY = 14.8;
export const SUPER_JUMP_VELOCITY = 19.8;
export const FAST_DROP_VELOCITY = -34.0;
export const ROLL_DURATION = 0.68;
export const LANE_SWITCH_SPEED = 14.0;

// Player dimensions
export const PLAYER_HEIGHT = 1.75;
export const PLAYER_ROLL_HEIGHT = 0.85;
export const PLAYER_HIT_RADIUS = 0.45;
export const JETPACK_Y = 10.0;

// Obstacle dimensions
export const TRAIN_WIDTH = 2.55;
export const TRAIN_HEIGHT = 3.15;
export const TRAIN_LENGTH = 14.0;
export const RAMP_LENGTH = 6.2;

export const LOW_BARRIER_HEIGHT = 1.05;
export const HIGH_BARRIER_BOTTOM = 1.25;
export const HIGH_BARRIER_TOP = 2.65;
export const TALL_BARRIER_HEIGHT = 2.4;

export const BARRIER_DEPTH = 0.85;

// Power-up durations (seconds)
export const POWERUP_DURATIONS = {
  magnet: 14,
  jetpack: 9,
  sneakers: 14,
  multiplier: 15,
  hoverboard: 25,
};

export const INITIAL_HOVERBOARD_STOCK = 3;
export const INTRO_DURATION = 0.85;
export const REVIVE_COUNTDOWN = 5.0;
export const REVIVE_BASE_COST = 30;

// Spawning & recycling
export const SPAWN_AHEAD_Z = -165;
export const DESPAWN_BEHIND_Z = 24;
export const CHUNK_LENGTH = 30.0;

// Visual palette
export const COLORS = {
  skyTop: '#1e90ff',
  skyMid: '#5ec8ff',
  skyHorizon: '#c8f0ff',
  fog: '#b6e7ff',
  gravel: '#cbb28c',
  railSteel: '#cfd8dc',
  sleeperWood: '#7a5230',
  trainLiveries: ['red', 'teal', 'green', 'orange'],
  coinGold: '#ffd52e',
};
