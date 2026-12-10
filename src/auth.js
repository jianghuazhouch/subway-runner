import { DEFAULT_SPEED_MODE } from './constants.js';

export const STORAGE_ACCOUNTS_KEY = 'subway_dash_accounts_v1';
export const STORAGE_SESSION_KEY = 'subway_dash_session_v1';
export const STORAGE_MIGRATED_KEY = 'subway_dash_legacy_migrated_v1';
const LEGACY_BEST_KEY = 'subway_dash_best_score_v1';
const LEGACY_COINS_KEY = 'subway_dash_total_coins_v1';
const LEGACY_SHOP_KEY = 'subway_dash_shop_v1';

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(str) {
  const bytes = new TextEncoder().encode(String(str));
  const bitLen = bytes.length * 8;
  const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(totalLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  let hex = '';
  for (let i = 0; i < 8; i++) {
    hex += H[i].toString(16).padStart(8, '0');
  }
  return hex;
}

function hashPassword(salt, password) {
  let acc = `${salt}:${password}`;
  for (let i = 0; i < 12; i++) {
    acc = sha256Hex(`${salt}:${acc}:${i}`);
  }
  return acc;
}

function generateSalt() {
  const bytes = new Uint8Array(8);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function encodeUtf8Base64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function decodeUtf8Base64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function normalizeUserKey(username) {
  return String(username || '').trim().toLowerCase();
}

export function getProfileKey(userKey) {
  return `subway_dash_user_${userKey}_profile_v1`;
}

export class AccountManager {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
  }

  loadAccounts() {
    try {
      const raw = this.storage?.getItem(STORAGE_ACCOUNTS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  saveAccounts(accounts) {
    if (!this.storage) return;
    this.storage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  listUsers() {
    const accounts = this.loadAccounts();
    return Object.values(accounts)
      .map((acc) => ({
        userKey: acc.userKey,
        displayName: acc.displayName,
        lastLoginAt: acc.lastLoginAt || acc.createdAt || 0,
      }))
      .sort((a, b) => b.lastLoginAt - a.lastLoginAt);
  }

  getCurrentUser() {
    const key = this.storage?.getItem(STORAGE_SESSION_KEY);
    if (!key) return null;
    const accounts = this.loadAccounts();
    return accounts[key] || null;
  }

  getProfile(userKey) {
    const defaults = {
      bestScore: 0,
      totalRuns: 0,
      totalDistance: 0,
      preferredSpeedMode: DEFAULT_SPEED_MODE,
    };
    if (!userKey) return defaults;
    try {
      const raw = this.storage?.getItem(getProfileKey(userKey));
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        bestScore: Math.max(0, Number(parsed.bestScore || 0)),
        totalRuns: Math.max(0, Number(parsed.totalRuns || 0)),
        totalDistance: Math.max(0, Number(parsed.totalDistance || 0)),
        preferredSpeedMode: parsed.preferredSpeedMode || DEFAULT_SPEED_MODE,
      };
    } catch {
      return defaults;
    }
  }

  saveProfile(userKey, patch) {
    if (!userKey || !this.storage) return this.getProfile(userKey);
    const current = this.getProfile(userKey);
    const next = { ...current, ...patch };
    this.storage.setItem(getProfileKey(userKey), JSON.stringify(next));
    return next;
  }

  recordRunResult(userKey, { score = 0, distance = 0, speedMode } = {}) {
    const profile = this.getProfile(userKey);
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanDist = Math.max(0, Math.floor(distance));
    const isNewRecord = cleanScore > profile.bestScore;
    const updated = this.saveProfile(userKey, {
      bestScore: isNewRecord ? cleanScore : profile.bestScore,
      totalRuns: profile.totalRuns + 1,
      totalDistance: profile.totalDistance + cleanDist,
      preferredSpeedMode: speedMode || profile.preferredSpeedMode,
    });
    return { isNewRecord, profile: updated };
  }

  migrateLegacyDataToUser(userKey) {
    if (!this.storage) return 0;
    if (this.storage.getItem(STORAGE_MIGRATED_KEY)) return 0;

    const legacyCoins = Math.max(0, Number(this.storage.getItem(LEGACY_COINS_KEY) || 0));
    const legacyBest = Math.max(0, Number(this.storage.getItem(LEGACY_BEST_KEY) || 0));
    const legacyShopRaw = this.storage.getItem(LEGACY_SHOP_KEY);

    if (legacyCoins > 0) {
      this.storage.setItem(`subway_dash_user_${userKey}_coins_v1`, String(legacyCoins));
    }
    if (legacyShopRaw) {
      this.storage.setItem(`subway_dash_user_${userKey}_shop_v1`, legacyShopRaw);
    }
    if (legacyBest > 0) {
      this.saveProfile(userKey, { bestScore: legacyBest });
    }
    this.storage.setItem(STORAGE_MIGRATED_KEY, '1');
    return legacyBest;
  }

  register(username, password, confirmPassword) {
    const displayName = String(username || '').trim();
    const userKey = normalizeUserKey(displayName);
    const pass = String(password || '');
    const confirm = String(confirmPassword || '');

    if (displayName.length < 2 || displayName.length > 16) {
      return { ok: false, error: '用户名长度需在 2 到 16 个字符之间' };
    }
    if (pass.length < 4 || pass.length > 24) {
      return { ok: false, error: '密码长度需在 4 到 24 个字符之间' };
    }
    if (pass !== confirm) {
      return { ok: false, error: '两次输入的密码不一致' };
    }

    const accounts = this.loadAccounts();
    if (accounts[userKey]) {
      return { ok: false, error: '该用户名已存在，请直接登录或更换用户名' };
    }

    const isFirstAccount = Object.keys(accounts).length === 0;
    const salt = generateSalt();
    const now = Date.now();
    const user = {
      userKey,
      displayName,
      salt,
      passwordHash: hashPassword(salt, pass),
      createdAt: now,
      lastLoginAt: now,
    };

    accounts[userKey] = user;
    this.saveAccounts(accounts);
    this.saveProfile(userKey, this.getProfile(userKey));
    if (isFirstAccount) {
      this.migrateLegacyDataToUser(userKey);
    }
    this.storage?.setItem(STORAGE_SESSION_KEY, userKey);
    return { ok: true, user };
  }

  login(username, password) {
    const userKey = normalizeUserKey(username);
    const pass = String(password || '');
    if (!userKey) {
      return { ok: false, error: '请输入用户名' };
    }
    if (!pass) {
      return { ok: false, error: '请输入密码' };
    }

    const accounts = this.loadAccounts();
    const user = accounts[userKey];
    if (!user) {
      return { ok: false, error: '账号不存在，请检查用户名或先注册新账号' };
    }

    const expectedHash = hashPassword(user.salt, pass);
    if (expectedHash !== user.passwordHash) {
      return { ok: false, error: '密码错误，请重试' };
    }

    user.lastLoginAt = Date.now();
    accounts[userKey] = user;
    this.saveAccounts(accounts);
    this.storage?.setItem(STORAGE_SESSION_KEY, userKey);
    return { ok: true, user };
  }

  logout() {
    this.storage?.removeItem(STORAGE_SESSION_KEY);
  }

  exportTransferCode(userKey, shopState) {
    const profile = this.getProfile(userKey);
    const payload = JSON.stringify({
      v: 1,
      profile,
      shop: shopState,
    });
    const b64 = encodeUtf8Base64(payload);
    const checksum = sha256Hex(b64).slice(0, 8);
    return `SD1:${checksum}:${b64}`;
  }

  parseTransferCode(code) {
    const raw = String(code || '').trim();
    const parts = raw.split(':');
    if (parts.length !== 3 || parts[0] !== 'SD1') {
      return { ok: false, error: '存档码格式无效（应以 SD1: 开头）' };
    }
    const [, checksum, b64] = parts;
    if (sha256Hex(b64).slice(0, 8) !== checksum) {
      return { ok: false, error: '存档码校验失败，请确认是否完整复制' };
    }
    try {
      const json = decodeUtf8Base64(b64);
      const data = JSON.parse(json);
      if (!data || data.v !== 1 || !data.profile || !data.shop) {
        return { ok: false, error: '存档码内容损坏' };
      }
      return { ok: true, data };
    } catch {
      return { ok: false, error: '无法解析存档码内容' };
    }
  }
}
