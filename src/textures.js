import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function speckle(ctx, w, h, rng, count, colors, minR, maxR, minA, maxA) {
  for (let i = 0; i < count; i++) {
    const color = colors[Math.floor(rng() * colors.length)];
    const x = rng() * w;
    const y = rng() * h;
    const r = minR + rng() * (maxR - minR);
    ctx.globalAlpha = minA + rng() * (maxA - minA);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + rng() * 0.9), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function blotches(ctx, w, h, rng, count, colors, minR, maxR, minA, maxA) {
  for (let i = 0; i < count; i++) {
    const color = colors[Math.floor(rng() * colors.length)];
    const x = rng() * w;
    const y = rng() * h;
    const r = minR + rng() * (maxR - minR);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const alpha = minA + rng() * (maxA - minA);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    // draw wrapped copies so the tile stays seamless
    for (const ox of [-w, 0, w]) {
      for (const oy of [-h, 0, h]) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function scratches(ctx, w, h, rng, count, color, alpha, maxLen) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i < count; i++) {
    let x = rng() * w;
    let y = rng() * h;
    ctx.globalAlpha = alpha * (0.4 + rng() * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 2 + Math.floor(rng() * 3);
    for (let s = 0; s < segs; s++) {
      x += (rng() - 0.5) * maxLen;
      y += (rng() - 0.5) * maxLen;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function textureAsphalt() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(11);
  ctx.fillStyle = '#44464a';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, size, rng, 26, ['#3b3d41', '#505257', '#35373a', '#585a5d'], 40, 130, 0.12, 0.28);
  speckle(ctx, size, size, rng, 9000, ['#6d7074', '#2e3033', '#8b8d8f', '#55575a', '#9b968c'], 0.5, 1.7, 0.15, 0.5);
  scratches(ctx, size, size, rng, 16, '#26282a', 0.35, 70);
  // faded tar repair patches
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#25272a';
  ctx.beginPath();
  ctx.ellipse(360, 150, 70, 26, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  return toTexture(c);
}

function texturePlaster() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(23);
  ctx.fillStyle = '#e8e2d6';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, size, rng, 30, ['#d8d0c1', '#f2ede3', '#cfc6b5', '#ded7ca'], 30, 120, 0.15, 0.32);
  speckle(ctx, size, size, rng, 5500, ['#fbf8f1', '#c9c0b0', '#b8ae9d'], 0.4, 1.5, 0.12, 0.4);
  // rain streaks
  for (let i = 0; i < 26; i++) {
    const x = rng() * size;
    const wd = 2 + rng() * 8;
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, 'rgba(95,85,68,0.32)');
    g.addColorStop(0.45, 'rgba(110,98,80,0.10)');
    g.addColorStop(1, 'rgba(110,98,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, wd, size * (0.35 + rng() * 0.65));
  }
  scratches(ctx, size, size, rng, 18, '#8d8372', 0.3, 46);
  return toTexture(c);
}

function textureBrick() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(37);
  ctx.fillStyle = '#cfc4b2';
  ctx.fillRect(0, 0, size, size);
  const bw = 64;
  const bh = 32;
  const colors = ['#a85e45', '#b56c4f', '#96523d', '#bd785b', '#8e4c38', '#ad664b'];
  for (let row = 0; row < size / bh; row++) {
    const offset = row % 2 === 0 ? 0 : -bw / 2;
    for (let col = -1; col < size / bw + 1; col++) {
      const x = col * bw + offset;
      const y = row * bh;
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = rng() > 0.5 ? '#f0c9a4' : '#4b271c';
      ctx.fillRect(x + 2, y + 2, bw - 4, 5 + rng() * 8);
      ctx.globalAlpha = 1;
    }
  }
  speckle(ctx, size, size, rng, 2400, ['#d9b79b', '#6b3a2b', '#e7d4c0'], 0.4, 1.2, 0.12, 0.35);
  return toTexture(c);
}

function textureConcrete() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(41);
  ctx.fillStyle = '#b3ab9c';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, size, rng, 34, ['#c4bcad', '#9c9486', '#a8a092', '#cec7b9'], 30, 120, 0.15, 0.34);
  speckle(ctx, size, size, rng, 6500, ['#d4cdc0', '#8a8377', '#726b60', '#e0d9cc'], 0.4, 1.6, 0.12, 0.4);
  // expansion joints
  ctx.strokeStyle = 'rgba(84,78,68,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0.5); ctx.lineTo(size, 0.5);
  ctx.moveTo(0, 255.5); ctx.lineTo(size, 255.5);
  ctx.moveTo(0.5, 0); ctx.lineTo(0.5, size);
  ctx.moveTo(255.5, 0); ctx.lineTo(255.5, size);
  ctx.stroke();
  scratches(ctx, size, size, rng, 14, '#6f685d', 0.35, 80);
  return toTexture(c);
}

function textureRoof() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(53);
  ctx.fillStyle = '#a69f93';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, size, rng, 24, ['#8e877c', '#b8b1a4', '#7e786e', '#c2bbae'], 20, 80, 0.18, 0.38);
  speckle(ctx, size, size, rng, 2600, ['#c9c2b5', '#7a746a', '#5e594f'], 0.4, 1.5, 0.15, 0.4);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = `rgba(70,64,56,${0.08 + rng() * 0.1})`;
    ctx.fillRect(rng() * size, 0, 3 + rng() * 8, size * (0.4 + rng() * 0.6));
  }
  return toTexture(c);
}

function textureDirt() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(67);
  ctx.fillStyle = '#b18d63';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, size, rng, 34, ['#c4a279', '#9d7b54', '#bf9c6e', '#8f714d', '#cdaa7e'], 30, 130, 0.18, 0.4);
  speckle(ctx, size, size, rng, 9000, ['#d9bb92', '#8d6d49', '#6f5539', '#e2c8a2', '#a58762'], 0.5, 2.2, 0.12, 0.42);
  // small stones
  speckle(ctx, size, size, rng, 130, ['#8a8478', '#c8c0b0', '#6b655b'], 1.5, 4.0, 0.45, 0.8);
  return toTexture(c);
}

function textureField() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(79);
  ctx.fillStyle = '#9d9667';
  ctx.fillRect(0, 0, size, size);
  blotches(ctx, size, size, rng, 28, ['#898553', '#b2a877', '#7d7e4d', '#c0b488', '#8e8358'], 30, 110, 0.18, 0.38);
  // faint planting rows
  for (let y = 16; y < size; y += 48) {
    ctx.fillStyle = 'rgba(67,64,38,0.16)';
    ctx.fillRect(0, y, size, 10);
    ctx.fillStyle = 'rgba(214,204,150,0.10)';
    ctx.fillRect(0, y + 18, size, 6);
  }
  speckle(ctx, size, size, rng, 5200, ['#b8ae7a', '#6f7040', '#d0c294', '#585a33'], 0.5, 2.0, 0.12, 0.36);
  return toTexture(c);
}

function textureWood() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(83);
  ctx.fillStyle = '#7d5a3a';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(50,32,18,0.25)' : 'rgba(190,150,100,0.2)';
    ctx.lineWidth = 0.6 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rng() - 0.5) * 14, 80, x + (rng() - 0.5) * 14, 170, x + (rng() - 0.5) * 8, size);
    ctx.stroke();
  }
  blotches(ctx, size, size, rng, 8, ['#4d3320', '#a37a50'], 8, 26, 0.2, 0.4);
  return toTexture(c);
}

function fitText(ctx, text, maxWidth, startSize, weight = 900) {
  let size = startSize;
  while (size > 14) {
    ctx.font = `${weight} ${size}px "Arial Narrow", "DejaVu Sans", Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

export function makeSignTexture({ title, sub, bg = '#0d5c3a', fg = '#ffffff', accent = '#f1c55b' }) {
  const w = 512;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, bg);
  g.addColorStop(1, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // bring the background back up after the darkening gradient
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(15, 15, w - 30, h - 30);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxW = w - 64;
  const titleY = sub ? 52 : 66;
  const size = fitText(ctx, title, maxW, sub ? 44 : 50);
  ctx.font = `900 ${size}px "Arial Narrow", "DejaVu Sans", Arial, sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillText(title, w / 2, titleY);
  ctx.shadowColor = 'transparent';
  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = '700 18px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText(sub, w / 2, 99);
  }

  // slight wear
  const rng = mulberry32(title.length * 131 + 7);
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#000';
  for (let i = 0; i < 20; i++) ctx.fillRect(rng() * w, rng() * h, 8 + rng() * 40, 2 + rng() * 5);
  ctx.globalAlpha = 1;

  const t = toTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function makePlotSignTexture() {
  const w = 256;
  const h = 320;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f2e7';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#b0281f';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = '#b0281f';
  ctx.fillRect(6, 6, w - 12, 86);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 34px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('PLOT FOR SALE', w / 2, 34);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText('RESIDENTIAL PLOT', w / 2, 68);
  ctx.fillStyle = '#1c1a16';
  ctx.font = '900 46px Arial, sans-serif';
  ctx.fillText('120 SQ. YD.', w / 2, 142);
  ctx.font = '700 24px Arial, sans-serif';
  ctx.fillText('Prime Location', w / 2, 188);
  ctx.fillStyle = '#3d3a33';
  ctx.font = '600 19px Arial, sans-serif';
  ctx.fillText('Near E3 Street', w / 2, 220);
  ctx.fillStyle = '#b0281f';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText('0300-1234567', w / 2, 268);
  const t = toTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function makeHomeSprite() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  // pin
  const g = ctx.createLinearGradient(0, 20, 0, 210);
  g.addColorStop(0, '#54a0ff');
  g.addColorStop(1, '#1450c4');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(128, 96, 72, Math.PI * 0.86, Math.PI * 0.14, false);
  ctx.lineTo(128, 224);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // house icon
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(128, 58);
  ctx.lineTo(178, 102);
  ctx.lineTo(164, 102);
  ctx.lineTo(164, 138);
  ctx.lineTo(92, 138);
  ctx.lineTo(92, 102);
  ctx.lineTo(78, 102);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a58c9';
  ctx.fillRect(118, 110, 20, 28);
  // label
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(12,24,52,0.85)';
  ctx.strokeText('HOME', 128, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('HOME', 128, 28);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createTextures() {
  const signs = {
    store: makeSignTexture({ title: 'AL-MADINA GENERAL STORE', sub: 'GROCERY  •  DAILY NEEDS', bg: '#0c6b3d', fg: '#ffffff', accent: '#f4c430' }),
    tandoor: makeSignTexture({ title: 'SHAHEEN TANDOOR & CHAI', sub: 'FRESH NAAN  •  TEA  •  PARATHA', bg: '#8d1f1b', fg: '#fff7e3', accent: '#ffcf4d' }),
    pharmacy: makeSignTexture({ title: 'CITY PHARMACY', sub: 'MEDICINES  •  FIRST AID', bg: '#0d5c63', fg: '#ffffff', accent: '#b9ecec' }),
    mobiles: makeSignTexture({ title: 'MOBILES & EASYLOAD', sub: 'SIM  •  CARDS  •  REPAIR', bg: '#e8b10b', fg: '#171717', accent: '#171717' }),
    hotel: makeSignTexture({ title: 'QUETTA HOTEL', sub: 'DAL FRY  •  KARAHI  •  BIRYANI', bg: '#f2e3c0', fg: '#8d1c1c', accent: '#245a3a' }),
    karam: makeSignTexture({ title: 'KARAM CERAMICS', sub: 'FLOOR TILES  •  BATH FITTINGS', bg: '#103b70', fg: '#ffffff', accent: '#f1c55b' }),
    tiles: makeSignTexture({ title: 'TILES & SANITARY', sub: 'WHOLESALE & RETAIL', bg: '#1f4a5c', fg: '#ffffff', accent: '#f0d08a' }),
    cement: makeSignTexture({ title: 'CEMENT STORE', sub: 'ALL BRANDS AVAILABLE', bg: '#a92c21', fg: '#fff8ec', accent: '#f3d9a4' }),
    paint: makeSignTexture({ title: 'PAINT HOUSE', sub: 'COLOURS  •  HARDWARE', bg: '#f3efe6', fg: '#1c4a86', accent: '#c9322a' }),
    factory: makeSignTexture({ title: 'KARAM CERAMICS FACTORY', sub: 'QUALITY TILES SINCE 1988', bg: '#0d3160', fg: '#ffffff', accent: '#f1c55b' }),
    mosque: makeSignTexture({ title: 'JAMIA MASJID', sub: 'HUB DAM COLONY', bg: '#0e4f32', fg: '#fff9e8', accent: '#f3dc9d' }),
    hubRoad: makeSignTexture({ title: 'HUB DAM ROAD', bg: '#0f5a37', fg: '#ffffff', accent: '#ffffff' }),
    e3Street: makeSignTexture({ title: 'E3 STREET', bg: '#164e86', fg: '#ffffff', accent: '#ffffff' }),
    plot: makePlotSignTexture(),
    home: makeHomeSprite(),
  };
  return {
    asphalt: textureAsphalt(),
    plaster: texturePlaster(),
    brick: textureBrick(),
    concrete: textureConcrete(),
    roof: textureRoof(),
    dirt: textureDirt(),
    field: textureField(),
    wood: textureWood(),
    signs,
  };
}
