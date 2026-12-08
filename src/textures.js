import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createGravelTexture() {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');

  // Warm sandy gravel base
  ctx.fillStyle = '#c8af88';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle darker ballast strips under the 3 tracks
  const trackCenters = [512 * 0.2, 512 * 0.5, 512 * 0.8];
  for (const cx of trackCenters) {
    const grad = ctx.createLinearGradient(cx - 75, 0, cx + 75, 0);
    grad.addColorStop(0, 'rgba(92, 72, 48, 0)');
    grad.addColorStop(0.2, 'rgba(92, 72, 48, 0.35)');
    grad.addColorStop(0.5, 'rgba(72, 54, 34, 0.45)');
    grad.addColorStop(0.8, 'rgba(92, 72, 48, 0.35)');
    grad.addColorStop(1, 'rgba(92, 72, 48, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 75, 0, 150, 512);
  }

  // Pebble speckles
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pebbleColors = ['#e4d2b3', '#b3956b', '#8d714e', '#dbc49f', '#6b5338'];
  for (let i = 0; i < 4800; i++) {
    ctx.fillStyle = pebbleColors[Math.floor(rand() * pebbleColors.length)];
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.5 + rand() * 3.5;
    ctx.fillRect(x, y, r, r);
  }

  return finalizeTexture(canvas, { repeatX: 1, repeatY: 4 });
}

export function createWoodTieTexture() {
  const canvas = makeCanvas(256, 64);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#734a28';
  ctx.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(40,22,10,0.3)' : 'rgba(160,110,65,0.2)';
    ctx.fillRect(0, y, 256, 3);
  }
  ctx.fillStyle = '#3d2817';
  ctx.fillRect(0, 0, 256, 4);
  ctx.fillRect(0, 60, 256, 4);
  return finalizeTexture(canvas);
}

export function createGraffitiWallTexture(variant = 0) {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');

  // Brick/concrete urban wall base
  const wallBases = ['#d5cfc4', '#e3d5c3', '#c8d1d9', '#dcd0c0'];
  ctx.fillStyle = wallBases[variant % wallBases.length];
  ctx.fillRect(0, 0, 512, 256);

  // Subtle brick lines
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = (y / 24) % 2 === 0 ? 0 : 28;
    for (let x = offset; x < 512; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
    }
  }

  // Dark concrete lower curb & top coping
  ctx.fillStyle = '#7e868d';
  ctx.fillRect(0, 224, 512, 32);
  ctx.fillStyle = '#9aa3aa';
  ctx.fillRect(0, 0, 512, 18);

  // Vibrant cartoon graffiti splashes
  const palettes = [
    ['#ff3b7f', '#ffd52e', '#00d2ff', '#7cff3b'],
    ['#00e5ff', '#ff7b00', '#ff2e93', '#fff033'],
    ['#9d4edd', '#ffbe0b', '#06d6a0', '#ff006e'],
    ['#ff5400', '#00bbf9', '#fee440', '#9b5de5'],
  ];
  const pal = palettes[variant % palettes.length];

  // Spray paint clouds behind tag
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = pal[i % pal.length];
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(70 + i * 74, 128 + Math.sin(i * 1.7 + variant) * 26, 42 + (i % 3) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Cartoon stars & lightning drips
  ctx.fillStyle = pal[1];
  ctx.strokeStyle = '#1b1d26';
  ctx.lineWidth = 5;
  const words = ['SURF!', 'DASH', 'METRO', 'FRESH'];
  const word = words[variant % words.length];
  ctx.save();
  ctx.translate(256, 145);
  ctx.rotate((variant % 2 === 0 ? -1 : 1) * 0.06);
  ctx.font = '900 84px Impact, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeText(word, 0, 0);
  const txtGrad = ctx.createLinearGradient(0, -45, 0, 45);
  txtGrad.addColorStop(0, pal[1]);
  txtGrad.addColorStop(0.55, pal[0]);
  txtGrad.addColorStop(1, pal[2]);
  ctx.fillStyle = txtGrad;
  ctx.fillText(word, 0, 0);
  ctx.restore();

  // Paint drips
  ctx.fillStyle = pal[0];
  for (let i = 0; i < 8; i++) {
    const dx = 60 + i * 56;
    const dh = 14 + ((i * 19 + variant * 13) % 34);
    ctx.fillRect(dx, 178, 7, dh);
    ctx.beginPath();
    ctx.arc(dx + 3.5, 178 + dh, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

const LIVERY_COLORS = {
  red: { body: '#e53935', roof: '#cfd8dc', stripe: '#ffd52e', accent: '#b71c1c' },
  teal: { body: '#00acc1', roof: '#d7e3e8', stripe: '#ffca28', accent: '#006064' },
  green: { body: '#43a047', roof: '#d8e2dc', stripe: '#ffeb3b', accent: '#1b5e20' },
  orange: { body: '#fb8c00', roof: '#e0e0e0', stripe: '#29b6f6', accent: '#e65100' },
};

export function createTrainSideTexture(livery = 'red') {
  const c = LIVERY_COLORS[livery] || LIVERY_COLORS.red;
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');

  // Main painted body
  ctx.fillStyle = c.body;
  ctx.fillRect(0, 0, 512, 256);

  // Lower metallic skirt
  ctx.fillStyle = '#37474f';
  ctx.fillRect(0, 212, 512, 44);

  // Bold racing stripe
  ctx.fillStyle = c.stripe;
  ctx.fillRect(0, 146, 512, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 140, 512, 6);

  // Doors & dark rounded windows
  const doorPositions = [88, 256, 424];
  for (const dx of doorPositions) {
    ctx.fillStyle = c.accent;
    ctx.fillRect(dx - 30, 32, 60, 180);
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.strokeRect(dx - 30, 32, 60, 180);
    ctx.beginPath();
    ctx.moveTo(dx, 32);
    ctx.lineTo(dx, 212);
    ctx.stroke();

    // Door windows
    ctx.fillStyle = '#1b2b38';
    ctx.fillRect(dx - 23, 46, 18, 62);
    ctx.fillRect(dx + 5, 46, 18, 62);
    ctx.fillStyle = 'rgba(130, 215, 255, 0.35)';
    ctx.fillRect(dx - 21, 50, 7, 45);
    ctx.fillRect(dx + 7, 50, 7, 45);
  }

  // Side passenger windows between doors
  const winPositions = [26, 152, 196, 320, 364, 484];
  for (const wx of winPositions) {
    ctx.fillStyle = '#162430';
    ctx.fillRect(wx - 18, 46, 36, 58);
    ctx.strokeStyle = '#eceff1';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx - 18, 46, 36, 58);
    // Glossy reflection slash
    ctx.fillStyle = 'rgba(155, 225, 255, 0.4)';
    ctx.beginPath();
    ctx.moveTo(wx - 14, 50);
    ctx.lineTo(wx + 2, 50);
    ctx.lineTo(wx - 8, 98);
    ctx.lineTo(wx - 14, 98);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle street graffiti tag on side panel
  ctx.save();
  ctx.translate(185, 190);
  ctx.rotate(-0.04);
  ctx.font = '900 28px Arial Black, sans-serif';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 5;
  ctx.strokeText('SUBWAY', 0, 0);
  ctx.fillStyle = '#00e5ff';
  ctx.fillText('SUBWAY', 0, 0);
  ctx.restore();

  return finalizeTexture(canvas);
}

export function createTrainFrontTexture(livery = 'red') {
  const c = LIVERY_COLORS[livery] || LIVERY_COLORS.red;
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = c.body;
  ctx.fillRect(0, 0, 256, 256);

  // Upper destination LED sign
  ctx.fillStyle = '#141a20';
  ctx.fillRect(48, 18, 160, 28);
  ctx.fillStyle = '#ffca28';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('METRO 01', 128, 38);

  // Twin front windshields
  ctx.fillStyle = '#13202b';
  ctx.fillRect(28, 56, 90, 74);
  ctx.fillRect(138, 56, 90, 74);
  ctx.strokeStyle = '#cfd8dc';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 56, 90, 74);
  ctx.strokeRect(138, 56, 90, 74);

  // Sky reflections on windshield
  ctx.fillStyle = 'rgba(135, 215, 255, 0.35)';
  ctx.fillRect(34, 62, 26, 56);
  ctx.fillRect(144, 62, 26, 56);

  // Racing stripe
  ctx.fillStyle = c.stripe;
  ctx.fillRect(0, 146, 256, 22);

  // Lower bumper & grille
  ctx.fillStyle = '#263238';
  ctx.fillRect(0, 206, 256, 50);
  ctx.fillStyle = '#455a64';
  ctx.fillRect(72, 216, 112, 24);

  return finalizeTexture(canvas);
}

export function createHazardStripeTexture() {
  const canvas = makeCanvas(256, 128);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#e53935';
  for (let x = -128; x < 384; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x - 40, 128);
    ctx.lineTo(x - 64, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Crisp border
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 256, 128);
  return finalizeTexture(canvas);
}

export function createRampChevronTexture() {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffb300';
  ctx.fillRect(0, 0, 256, 256);

  // Edge rails
  ctx.fillStyle = '#e65100';
  ctx.fillRect(0, 0, 24, 256);
  ctx.fillRect(232, 0, 24, 256);

  // Bold chevron arrows pointing up (-Z in world)
  ctx.fillStyle = '#263238';
  for (let y = 20; y < 240; y += 64) {
    ctx.beginPath();
    ctx.moveTo(42, y + 36);
    ctx.lineTo(128, y);
    ctx.lineTo(214, y + 36);
    ctx.lineTo(214, y + 54);
    ctx.lineTo(128, y + 18);
    ctx.lineTo(42, y + 54);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(canvas);
}

export function createBuildingTexture(paletteIdx = 0) {
  const canvas = makeCanvas(256, 512);
  const ctx = canvas.getContext('2d');
  const wallColors = ['#f6b97a', '#8fd3e8', '#f28b82', '#b9e28c', '#f7d774'];
  ctx.fillStyle = wallColors[paletteIdx % wallColors.length];
  ctx.fillRect(0, 0, 256, 512);

  // Subtle floor bands
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 6);
  }

  // Stylized cartoon windows
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 24 + col * 76;
      const y = 26 + row * 68;
      ctx.fillStyle = '#27445c';
      ctx.fillRect(x, y, 48, 42);
      ctx.fillStyle = 'rgba(170, 232, 255, 0.55)';
      ctx.fillRect(x + 5, y + 5, 16, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 3, y + 42, 54, 5);
    }
  }
  return finalizeTexture(canvas);
}

export function createSkyTexture() {
  const canvas = makeCanvas(64, 512);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1378e6');
  grad.addColorStop(0.35, '#3aaeff');
  grad.addColorStop(0.68, '#8be0ff');
  grad.addColorStop(1.0, '#d8f4ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  return finalizeTexture(canvas, { repeatX: 1, repeatY: 1 });
}
