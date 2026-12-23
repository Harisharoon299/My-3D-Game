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
  t.anisotropy = 8;
  return t;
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

const PBR_SETS = {
  asphalt: 'asphalt',
  plaster: 'plaster_beige',
  plasterWhite: 'plaster_white',
  brick: 'brick',
  pavers: 'pavers',
  concrete: 'concrete_wall',
  roof: 'roof',
  dirt: 'dirt',
  field: 'field',
  wood: 'wood',
  shutter: 'shutter',
  corrugated: 'corrugated',
  tiles: 'tiles',
};

async function loadPbr(loader, file, anisotropy) {
  const base = `${import.meta.env.BASE_URL}textures/${file}`;
  const [map, normalMap, arm] = await Promise.all([
    loader.loadAsync(`${base}_color.jpg`),
    loader.loadAsync(`${base}_normal.jpg`),
    loader.loadAsync(`${base}_arm.jpg`),
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap, arm]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    t.needsUpdate = true;
  }
  return { map, normalMap, arm };
}

/**
 * Loads the real PBR surface scans from /textures (Poly Haven, CC0) and builds
 * the painted sign textures on the device.
 */
export async function createTextures(maxAnisotropy = 4, anisotropyCap = 8) {
  const loader = new THREE.TextureLoader();
  const anisotropy = Math.max(1, Math.min(anisotropyCap, maxAnisotropy || 1));
  const entries = await Promise.all(
    Object.entries(PBR_SETS).map(async ([key, file]) => [key, await loadPbr(loader, file, anisotropy)])
  );
  const pbr = Object.fromEntries(entries);

  const signs = {
    store: makeSignTexture({ title: 'SADDAR GENERAL STORE', sub: 'GROCERY  •  DAILY NEEDS', bg: '#0b6350', fg: '#ffffff', accent: '#f4c430' }),
    tandoor: makeSignTexture({ title: 'BURNS ROAD TANDOOR', sub: 'NAAN  •  CHAI  •  PARATHA', bg: '#8d1f1b', fg: '#fff7e3', accent: '#ffcf4d' }),
    pharmacy: makeSignTexture({ title: 'KARACHI PHARMACY', sub: 'MEDICINES  •  FIRST AID', bg: '#0d5c63', fg: '#ffffff', accent: '#b9ecec' }),
    mobiles: makeSignTexture({ title: 'MOBILES & EASYLOAD', sub: 'SIM  •  CARDS  •  REPAIR', bg: '#e8b10b', fg: '#171717', accent: '#171717' }),
    hotel: makeSignTexture({ title: 'KARACHI NIHARI HOUSE', sub: 'NIHARI  •  BIRYANI  •  KARAHI', bg: '#f2e3c0', fg: '#8d1c1c', accent: '#245a3a' }),
    karam: makeSignTexture({ title: 'KORANGI CERAMICS', sub: 'FLOOR TILES  •  BATH FITTINGS', bg: '#103b70', fg: '#ffffff', accent: '#f1c55b' }),
    tiles: makeSignTexture({ title: 'TILES & SANITARY', sub: 'WHOLESALE & RETAIL', bg: '#1f4a5c', fg: '#ffffff', accent: '#f0d08a' }),
    cement: makeSignTexture({ title: 'CEMENT STORE', sub: 'ALL BRANDS AVAILABLE', bg: '#a92c21', fg: '#fff8ec', accent: '#f3d9a4' }),
    paint: makeSignTexture({ title: 'PAINT HOUSE', sub: 'COLOURS  •  HARDWARE', bg: '#f3efe6', fg: '#1c4a86', accent: '#c9322a' }),
    factory: makeSignTexture({ title: 'KORANGI CERAMICS FACTORY', sub: 'QUALITY TILES SINCE 1988', bg: '#0d3160', fg: '#ffffff', accent: '#f1c55b' }),
    mosque: makeSignTexture({ title: 'JAMIA MASJID', sub: 'BURNS ROAD, KARACHI', bg: '#0e4f32', fg: '#fff9e8', accent: '#f3dc9d' }),
    hubRoad: makeSignTexture({ title: 'BURNS ROAD', sub: 'KARACHI', bg: '#0f5a37', fg: '#ffffff', accent: '#ffffff' }),
    e3Street: makeSignTexture({ title: 'I.I. CHUNDRIGAR ROAD', bg: '#164e86', fg: '#ffffff', accent: '#ffffff' }),
    shahrahFaisal: makeSignTexture({ title: 'SHAHRAH-E-FAISAL', sub: 'KARACHI', bg: '#0f5a37', fg: '#ffffff', accent: '#ffffff' }),
    seaView: makeSignTexture({ title: 'SEA VIEW', sub: 'CLIFTON  •  KARACHI', bg: '#0d5c7a', fg: '#ffffff', accent: '#ffe9a8' }),
    mazar: makeSignTexture({ title: 'MAZAR-E-QUAID', sub: 'KARACHI', bg: '#0e4f32', fg: '#fff9e8', accent: '#f3dc9d' }),
    empress: makeSignTexture({ title: 'EMPRESS MARKET', sub: 'SADDAR  •  EST. 1889', bg: '#7a2e1d', fg: '#fff4dc', accent: '#f3cf8a' }),
    teenTalwar: makeSignTexture({ title: 'TEEN TALWAR', sub: 'CLIFTON, KARACHI', bg: '#1a3a2a', fg: '#ffffff', accent: '#f0c96a' }),
    habib: makeSignTexture({ title: 'HABIB BANK PLAZA', sub: 'I.I. CHUNDRIGAR ROAD', bg: '#10365f', fg: '#ffffff', accent: '#f1c55b' }),
    chai: makeSignTexture({ title: 'BURNS ROAD CHAI', sub: 'GARAM CHAI  •  PARATHA', bg: '#7c1f18', fg: '#fff4dd', accent: '#ffd35a' }),
    gola: makeSignTexture({ title: 'GOLA GANDA', sub: 'KHATTA MEETHA  •  ICE GOLA', bg: '#1c6fa8', fg: '#ffffff', accent: '#ffe37a' }),
    sabzi: makeSignTexture({ title: 'SABZI MANDI', sub: 'TAZA PHAL  •  SABZI', bg: '#1e6b35', fg: '#ffffff', accent: '#ffe37a' }),
    plot: makePlotSignTexture(),
    home: makeHomeSprite(),
  };
  return { ...pbr, signs };
}
