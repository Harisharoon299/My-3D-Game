// Karachi Anda Wala Burger shop: procedural Three.js world, no external models or textures.
// Layout follows the reference: open kitchen and front counter on the left, glass entrance and
// dining hall with steel tables, red stools, Coca-Cola fridge and wall murals on the right.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createFpArm } from './Characters.js';

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const STATIONS = {
  bun: { pos: V3(-2.25, 1.04, 0.62), size: [0.72, 0.32, 0.42] },
  egg: { pos: V3(-1.50, 1.00, 0.62), size: [0.60, 0.26, 0.40] },
  tawa: { pos: V3(-0.55, 0.98, 0.62), size: [0.86, 0.26, 0.82] },
  prep: { pos: V3(0.62, 1.04, 0.62), size: [1.20, 0.30, 0.50] },
};

const TABLE_ROWS = [3.6, 5.5, 7.4];
const TABLE_COLS = [1.95, 4.2];
const SEAT_OFFSET = 0.82;
const STOOL_TOP = 0.60;

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

function rnd(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, ...o });
}

function addBox(parent, w, h, d, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast ?? false;
  m.receiveShadow = o.receive ?? true;
  parent.add(m);
  return m;
}

function addPlane(parent, w, h, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast ?? false;
  m.receiveShadow = o.receive ?? false;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16, 1, o.open || false), material);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast ?? false;
  m.receiveShadow = o.receive ?? true;
  parent.add(m);
  return m;
}

function addSphere(parent, r, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 14, o.rings || 10), material);
  m.position.set(x, y, z);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast ?? false;
  m.receiveShadow = o.receive ?? true;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------- food illustrations (2D canvas)
function drawEgg(g, x, y, s, rot = -0.25) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(3, 5, 1.02 * s, 0.82 * s, 0, 0, 7); g.fill();
  g.fillStyle = '#fbf3e2'; g.beginPath();
  g.moveTo(-0.95 * s, 0.05 * s); g.bezierCurveTo(-1.05 * s, -0.62 * s, -0.35 * s, -0.82 * s, 0.15 * s, -0.62 * s);
  g.bezierCurveTo(0.62 * s, -0.86 * s, 1.08 * s, -0.42 * s, 0.96 * s, 0.12 * s);
  g.bezierCurveTo(1.05 * s, 0.72 * s, 0.42 * s, 0.86 * s, -0.05 * s, 0.66 * s);
  g.bezierCurveTo(-0.55 * s, 0.9 * s, -1.02 * s, 0.56 * s, -0.95 * s, 0.05 * s); g.fill();
  g.fillStyle = '#f2a51f'; g.beginPath(); g.arc(0.02 * s, 0.02 * s, 0.37 * s, 0, 7); g.fill();
  g.fillStyle = '#ffd15c'; g.beginPath(); g.arc(-0.07 * s, -0.08 * s, 0.14 * s, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(-0.13 * s, -0.15 * s, 0.055 * s, 0, 7); g.fill();
  g.restore();
}

function drawBurger(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // shadow
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 0.92, 0.95, 0.16, 0, 0, 7); g.fill();
  // bottom bun
  let gr = g.createLinearGradient(0, 0.42, 0, 0.92); gr.addColorStop(0, '#e2a24c'); gr.addColorStop(1, '#a96124');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-0.9, 0.48); g.quadraticCurveTo(-0.86, 0.92, 0, 0.92); g.quadraticCurveTo(0.86, 0.92, 0.9, 0.48); g.closePath(); g.fill();
  // patty
  gr = g.createLinearGradient(0, 0.26, 0, 0.58); gr.addColorStop(0, '#8a4a26'); gr.addColorStop(1, '#4d2613');
  g.fillStyle = gr; g.beginPath(); g.roundRect(-1.0, 0.28, 2.0, 0.3, 0.14); g.fill();
  // cheese
  g.fillStyle = '#f4b52b'; g.beginPath(); g.moveTo(-1.02, 0.22); g.lineTo(0.7, 0.22); g.lineTo(0.42, 0.52); g.lineTo(0.2, 0.34); g.lineTo(-0.25, 0.56); g.lineTo(-0.52, 0.36); g.lineTo(-0.95, 0.55); g.closePath(); g.fill();
  // fried egg
  g.fillStyle = '#fcf4e3'; g.beginPath(); g.ellipse(-0.18, 0.12, 0.92, 0.2, 0, 0, 7); g.fill();
  g.fillStyle = '#f5a81c'; g.beginPath(); g.arc(0.1, 0.1, 0.2, 0, 7); g.fill();
  g.fillStyle = '#ffd465'; g.beginPath(); g.arc(0.05, 0.04, 0.075, 0, 7); g.fill();
  // lettuce + onion
  g.fillStyle = '#5d8a34'; g.beginPath();
  for (let i = 0; i <= 10; i++) { const px = -1.05 + i * 0.21; g.quadraticCurveTo(px + 0.05, i % 2 ? -0.06 : 0.04, px + 0.21, 0.0); }
  g.lineTo(1.05, 0.1); g.lineTo(-1.05, 0.12); g.closePath(); g.fill();
  // top bun
  gr = g.createLinearGradient(0, -0.95, 0, 0.05); gr.addColorStop(0, '#f0b55b'); gr.addColorStop(0.6, '#d98e34'); gr.addColorStop(1, '#b26a22');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-0.98, -0.02); g.bezierCurveTo(-1.0, -0.95, 1.0, -0.95, 0.98, -0.02); g.quadraticCurveTo(0, 0.1, -0.98, -0.02); g.closePath(); g.fill();
  // sesame seeds
  g.fillStyle = '#fff0c8';
  const seeds = [[-0.62, -0.42, 0.3], [-0.3, -0.62, -0.2], [0.05, -0.72, 0.1], [0.42, -0.58, -0.35], [0.68, -0.33, 0.25], [-0.2, -0.3, 0.5], [0.2, -0.38, -0.15], [-0.5, -0.18, -0.3], [0.5, -0.12, 0.4]];
  for (const [sx, sy, r] of seeds) { g.beginPath(); g.ellipse(sx, sy, 0.075, 0.032, r, 0, 7); g.fill(); }
  // top gloss
  g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(-0.3, -0.62, 0.3, 0.1, -0.35, 0, 7); g.fill();
  g.restore();
}

function drawMausoleum(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // base terrace
  g.fillStyle = '#d9c8ae'; g.fillRect(-1.0, 0.52, 2.0, 0.16);
  g.fillStyle = '#c2ad91'; g.fillRect(-0.92, 0.62, 2.0, 0.1);
  // building block
  g.fillStyle = '#f3ead9'; g.fillRect(-0.72, -0.05, 1.5, 0.58);
  g.fillStyle = '#e2d4bd'; g.fillRect(0.55, -0.05, 0.23, 0.58);
  // dome
  const gr = g.createLinearGradient(0, -0.72, 0, -0.02); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#d6c8b0');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-0.56, -0.04); g.bezierCurveTo(-0.62, -0.62, -0.24, -0.78, 0.0, -0.82); g.bezierCurveTo(0.24, -0.78, 0.62, -0.62, 0.56, -0.04); g.closePath(); g.fill();
  g.fillStyle = '#b8a88e'; g.fillRect(-0.58, -0.08, 1.16, 0.07);
  // finial
  g.fillStyle = '#e9dfcc'; g.fillRect(-0.015, -0.96, 0.03, 0.16); g.beginPath(); g.arc(0, -0.84, 0.045, 0, 7); g.fill();
  // arches
  g.fillStyle = '#4b4338';
  for (const ax of [-0.42, 0.0, 0.42]) { g.beginPath(); g.moveTo(ax - 0.13, 0.52); g.lineTo(ax - 0.13, 0.2); g.quadraticCurveTo(ax, 0.02, ax + 0.13, 0.2); g.lineTo(ax + 0.13, 0.52); g.closePath(); g.fill(); }
  g.fillStyle = '#2d2b2a'; g.fillRect(-0.93, 0.6, 2.0, 0.34);
  g.restore();
}

function signTex(text, bg, fg, sub, w = 512, h = 110, urdu = '') {
  return tex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,235,190,.55)'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.floor(h * 0.44)}px "Arial Black", Impact, sans-serif`;
    g.fillText(text, urdu ? w * 0.4 : w / 2, sub ? h * 0.42 : h / 2);
    if (sub) {
      g.font = `700 ${Math.floor(h * 0.16)}px "Trebuchet MS", sans-serif`;
      g.fillStyle = 'rgba(255,244,220,.82)';
      g.fillText(sub, urdu ? w * 0.4 : w / 2, h * 0.78);
    }
    if (urdu) {
      g.font = `700 ${Math.floor(h * 0.36)}px "Noto Nastaliq Urdu", serif`;
      g.fillStyle = fg; g.textAlign = 'center';
      g.fillText(urdu, w * 0.84, h * 0.5);
    }
  });
}

export function createWorld(scene) {
  const W = new THREE.Group();
  W.name = 'karachi-anda-wala-burger-world';
  scene.add(W);
  const shop = new THREE.Group(); shop.name = 'shop'; W.add(shop);
  const detail = new THREE.Group(); detail.name = 'street-detail'; W.add(detail);

  // ================================================================ textures
  const floorTex = tex(512, 512, (g, w, h) => {
    const r = rnd(11);
    g.fillStyle = '#8b8478'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const t = r();
      g.fillStyle = t < 0.5 ? '#c9c2b4' : t < 0.82 ? '#bdb6a8' : '#d2cbbd';
      g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(i * s + 6, j * s + 6, s - 12, 3);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = r() < 0.5 ? 'rgba(80,72,62,.07)' : 'rgba(255,255,255,.10)';
        g.beginPath(); g.ellipse(i * s + 10 + r() * (s - 20), j * s + 10 + r() * (s - 20), 3 + r() * 14, 2 + r() * 6, r() * 3, 0, 7); g.fill();
      }
    }
  }, [6, 5.2]);

  const tileTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#6f6658'; g.fillRect(0, 0, w, h);
    const cw = w / 4, ch = h / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const off = j % 2 ? cw / 2 : 0;
      g.fillStyle = j % 2 ? '#e6dfd0' : '#ded6c5';
      g.fillRect(i * cw + off + 2, j * ch + 2, cw - 4, ch - 4);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(i * cw + off + 4, j * ch + 4, cw - 8, 2);
    }
  }, [4, 2]);

  const plasterTex = tex(256, 256, (g, w, h) => {
    const r = rnd(21);
    g.fillStyle = '#d8c6a6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(94,74,52,.08)' : 'rgba(255,244,220,.1)';
      g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 42, 6 + r() * 26, r() * 3, 0, 7); g.fill();
    }
  }, [2, 1.4]);

  const paverTex = tex(256, 256, (g, w, h) => {
    const r = rnd(5);
    g.fillStyle = '#4a4846'; g.fillRect(0, 0, w, h);
    const cols = 4, rows = 6, cw = w / cols, rh = h / rows;
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const off = j % 2 ? cw / 2 : 0, t = r();
      g.fillStyle = t < 0.45 ? '#7b7570' : t < 0.8 ? '#6d6863' : '#89827b';
      g.fillRect(i * cw + off + 2, j * rh + 2, cw - 4, rh - 4);
    }
  }, [12, 2.3]);

  const asphaltTex = tex(256, 256, (g, w, h) => {
    const r = rnd(8);
    g.fillStyle = '#24272d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const v = Math.floor(28 + r() * 42);
      g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  }, [9, 2]);

  const woodTex = tex(256, 256, (g, w, h) => {
    const r = rnd(17);
    g.fillStyle = '#a97645'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) {
      g.fillStyle = `rgba(${90 + j * 10},${55 + j * 7},30,.25)`; g.fillRect(0, j * 64, w, 2);
      for (let i = 0; i < 15; i++) {
        g.strokeStyle = 'rgba(70,40,18,.16)'; g.lineWidth = 1;
        g.beginPath(); const y = j * 64 + 8 + r() * 50; g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + r() * 8 - 4, w * 0.7, y + r() * 8 - 4, w, y + r() * 6 - 3); g.stroke();
      }
    }
  }, [1, 1]);

  const paperTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#f3ead7'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b72a20'; g.fillRect(0, 34, w, 20); g.fillRect(0, h - 54, w, 20);
    g.fillStyle = '#e2a02d'; g.fillRect(0, 58, w, 6); g.fillRect(0, h - 64, w, 6);
    g.fillStyle = '#b72a20'; g.beginPath(); g.arc(w / 2, h / 2, 42, 0, 7); g.fill();
    g.fillStyle = '#fff3d6'; g.font = '900 26px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('AWB', w / 2, h / 2 + 2);
    g.font = '700 12px "Trebuchet MS", sans-serif'; g.fillStyle = '#b72a20';
    g.fillText('KARACHI', w / 2, h / 2 + 62); g.fillText('KARACHI', w / 2, h / 2 - 62);
  }, [2, 1]);

  // Big front signboard: "Karachi Anda Wala Burger - Fresh Tasty Best in Karachi"
  const signMainTex = tex(1280, 200, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#c2281d'); gr.addColorStop(1, '#7d1511');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f7d58a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = 'rgba(255,225,160,.35)'; g.lineWidth = 2; g.strokeRect(16, 16, w - 32, h - 32);
    drawEgg(g, 82, 112, 56, -0.2);
    // yellow "Karachi" badge
    g.fillStyle = '#f6c348'; g.beginPath(); g.roundRect(156, 24, 172, 42, 21); g.fill();
    g.fillStyle = '#6b1712'; g.font = 'italic 900 31px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Karachi', 242, 47);
    // main title
    g.fillStyle = '#ffe9a8'; g.textAlign = 'left'; g.font = '900 86px "Arial Black", Impact, sans-serif';
    g.strokeStyle = '#52100c'; g.lineWidth = 8; g.lineJoin = 'round';
    g.strokeText('Anda Wala', 164, 124); g.fillText('Anda Wala', 164, 124);
    g.fillStyle = '#ffffff'; g.font = '900 60px "Arial Black", Impact, sans-serif';
    g.strokeText('Burger', 680, 122); g.fillText('Burger', 680, 122);
    g.fillStyle = '#ffd9a0'; g.font = 'italic 700 26px "Trebuchet MS", sans-serif';
    g.fillText('Fresh  •  Tasty  •  Best in Karachi', 170, 174);
    drawBurger(g, 1060, 104, 78);
  });

  // Counter front banner
  const counterTex = tex(1280, 200, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#bf261c'); gr.addColorStop(1, '#7f1712');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f4ce7e'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    drawEgg(g, 112, 102, 62, 0.2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffd45f'; g.font = '900 76px "Arial Black", Impact, sans-serif';
    g.strokeStyle = '#4e0f0b'; g.lineWidth = 7; g.strokeText('Anda Wala', 420, 88); g.fillText('Anda Wala', 420, 88);
    g.fillStyle = '#ffffff'; g.font = '900 64px "Arial Black", Impact, sans-serif';
    g.strokeText('Burger', 800, 94); g.fillText('Burger', 800, 94);
    g.fillStyle = '#ffd9a0'; g.font = 'italic 700 22px "Trebuchet MS", sans-serif';
    g.fillText('KARACHI KA ASLI ZAIQA', 640, 164);
    drawBurger(g, 1140, 100, 72);
  });

  // Right-wall mural: dark wall, yellow title, burger, egg and Quaid-e-Azam mausoleum.
  const muralTex = tex(1280, 560, (g, w, h) => {
    g.fillStyle = '#221f1c'; g.fillRect(0, 0, w, h);
    const r = rnd(71);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.14)';
      g.beginPath(); g.ellipse(r() * w, r() * h, 14 + r() * 70, 5 + r() * 22, r() * 3, 0, 7); g.fill();
    }
    // warm spotlight from the top
    const gl = g.createRadialGradient(780, 40, 20, 780, 40, 620);
    gl.addColorStop(0, 'rgba(255,190,110,.20)'); gl.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gl; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2c230'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = 'italic 900 104px "Arial Black", Impact, sans-serif';
    g.strokeStyle = '#120d09'; g.lineWidth = 9; g.strokeText('Anda Wala', 58, 150); g.fillText('Anda Wala', 58, 150);
    g.fillText('Burger', 58, 262);
    g.fillStyle = '#f0b02e'; g.font = 'italic 700 46px "Trebuchet MS", sans-serif';
    g.fillText('Karachi Style', 170, 350);
    drawBurger(g, 760, 168, 152);
    drawMausoleum(g, 1010, 438, 190);
    drawEgg(g, 520, 430, 72, -0.15);
    g.strokeStyle = 'rgba(242,194,48,.35)'; g.lineWidth = 4; g.strokeRect(22, 22, w - 44, h - 44);
  });

  // Back-wall red panel: "Eat Good Feel Good"
  const eatGoodTex = tex(640, 300, (g, w, h) => {
    g.fillStyle = '#ab2119'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f0c777'; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#ffe27a'; g.font = 'italic 900 70px "Arial Black", Impact, sans-serif';
    g.fillText('Eat Good', 38, 76); g.fillText('Feel Good', 38, 152);
    g.fillStyle = '#fff3dc'; g.font = 'italic 900 48px "Arial Black", Impact, sans-serif'; g.fillText('Feel Good', 38, 224);
    drawBurger(g, 500, 102, 74); drawEgg(g, 498, 224, 46, 0.2);
  });

  // Counter-side poster: "Karachi Ka Mashoor Anda Burger"
  const karachiPosterTex = tex(512, 700, (g, w, h) => {
    g.fillStyle = '#1f1c19'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e7b637'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f4c235'; g.font = 'italic 900 58px "Arial Black", Impact, sans-serif';
    g.fillText('Karachi Ka', w / 2, 76); g.fillText('Mashoor', w / 2, 140);
    g.fillStyle = '#fff0c8'; g.font = 'italic 900 66px "Arial Black", Impact, sans-serif';
    g.fillText('Anda Burger', w / 2, 214);
    drawBurger(g, 256, 404, 142);
    drawEgg(g, 108, 596, 48, -0.2);
    g.fillStyle = '#f4c235'; g.font = 'italic 700 30px "Trebuchet MS", sans-serif';
    g.fillText('Fresh • Tasty • Best in Karachi', 300, 610);
  });

  const menuTex = tex(512, 640, (g, w, h) => {
    g.fillStyle = '#14382d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f1d9a6'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#ffd77e'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '900 46px "Arial Black", Impact, sans-serif';
    g.fillText('AAJ KA MENU', 44, 78);
    g.textAlign = 'right'; g.font = '700 42px "Noto Nastaliq Urdu", serif'; g.fillStyle = '#fff0ca';
    g.fillText('آج کا مینو', w - 44, 80);
    g.strokeStyle = '#f1d9a6'; g.lineWidth = 3; g.beginPath(); g.moveTo(44, 122); g.lineTo(w - 44, 122); g.stroke();
    const rows = [['ANDA BURGER', 'Rs 120', 'انڈا برگر', 'Anda + bun + pyaz + sauces'], ['DOUBLE ANDA', 'Rs 180', 'ڈبل انڈا برگر', 'Do anday, double maza'], ['CHEESE ANDA', 'Rs 220', 'چیز انڈا برگر', 'Anda + cheese slice']];
    rows.forEach((row, i) => {
      const y = 200 + i * 124;
      g.fillStyle = '#fff7e6'; g.textAlign = 'left'; g.font = '900 33px "Trebuchet MS", sans-serif'; g.fillText(row[0], 44, y);
      g.fillStyle = '#ffc85c'; g.textAlign = 'right'; g.font = '900 36px "Trebuchet MS", sans-serif'; g.fillText(row[1], w - 44, y);
      g.fillStyle = '#e9c98f'; g.textAlign = 'left'; g.font = '600 22px "Trebuchet MS", sans-serif'; g.fillText(row[3], 46, y + 32);
      g.fillStyle = '#ffe8b8'; g.textAlign = 'right'; g.font = '700 27px "Noto Nastaliq Urdu", serif'; g.fillText(row[2], w - 46, y + 34);
    });
    g.fillStyle = '#7fe0ac'; g.textAlign = 'center'; g.font = '800 26px "Trebuchet MS", sans-serif';
    g.fillText('GARAM  •  TAAZA  •  100% HALAL', w / 2, h - 64);
    g.fillStyle = '#f1d9a6'; g.font = '600 22px "Trebuchet MS", sans-serif'; g.fillText('Karachi Anda Wala Burger', w / 2, h - 30);
  });

  // Coca-Cola fridge front
  const cokeTex = tex(320, 640, (g, w, h) => {
    g.fillStyle = '#b3171a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8f1013'; g.fillRect(0, 0, w, 118);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 900 54px Georgia, "Times New Roman", serif'; g.fillText('Coca-Cola', w / 2, 62);
    // glass door with shelves of cold drinks
    g.fillStyle = '#16242c'; g.fillRect(20, 132, w - 40, 470);
    for (let s = 0; s < 5; s++) {
      const y = 148 + s * 90;
      g.fillStyle = '#cfd6d8'; g.fillRect(26, y + 72, w - 52, 7);
      for (let i = 0; i < 6; i++) {
        const c = ['#d3261f', '#f0b62c', '#2c9a4c', '#f4f4f4', '#7a3db8', '#ef7f24'][(i + s * 2) % 6];
        g.fillStyle = c; g.beginPath(); g.roundRect(34 + i * 42, y + 12, 26, 60, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(34 + i * 42, y + 34, 26, 14);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(38 + i * 42, y + 16, 4, 52);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(20, 132); g.lineTo(110, 132); g.lineTo(50, 602); g.lineTo(20, 602); g.fill();
    g.fillStyle = '#e9edf0'; g.fillRect(w - 30, 300, 8, 150);
    g.fillStyle = '#7e0d10'; g.fillRect(0, h - 34, w, 34);
    g.fillStyle = '#fff'; g.font = '700 16px "Trebuchet MS", sans-serif'; g.fillText('ICE COLD', w / 2, h - 17);
  });

  const awningTex = tex(512, 128, (g, w, h) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e9dcc2' : '#a62a22'; g.fillRect(i * (w / 16), 0, w / 16 + 1, h); }
  });

  const skyTex = tex(64, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#050a1c'); gr.addColorStop(0.22, '#142150'); gr.addColorStop(0.4, '#52376c');
    gr.addColorStop(0.485, '#d9744d'); gr.addColorStop(0.51, '#f0a05d'); gr.addColorStop(0.57, '#5a3a3c');
    gr.addColorStop(1, '#15131a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  const haloTex = tex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,200,110,.55)');
    gr.addColorStop(0.6, 'rgba(255,150,60,.16)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  const steamTex = tex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,245,230,.7)'); gr.addColorStop(0.5, 'rgba(255,240,220,.25)'); gr.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  const buildingTex = [1, 2, 3].map((v) => tex(256, 512, (g, w, h) => {
    const r = rnd(100 + v * 37);
    const bases = ['#34384c', '#443a3d', '#2b3742'];
    g.fillStyle = bases[v - 1]; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1d24'; g.fillRect(0, h - 128, w, 128);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i % 2 ? '#4a4138' : '#3c3a3f'; g.fillRect(8 + i * 84, h - 110, 72, 94);
      g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = h - 108; y < h - 18; y += 10) g.fillRect(8 + i * 84, y, 72, 2);
    }
    const floors = 5, fh = (h - 132) / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(0, y0 + fh - 5, w, 5);
      for (let c = 0; c < 4; c++) {
        const x = 16 + c * 60, y = y0 + 22, ww = 42, wh = fh - 52, lit = r() < 0.42;
        g.fillStyle = '#10131b'; g.fillRect(x - 4, y - 4, ww + 8, wh + 8);
        g.fillStyle = lit ? (r() < 0.7 ? '#ffcf7d' : '#bfe3ff') : '#1c2636'; g.fillRect(x, y, ww, wh);
        g.fillStyle = '#0e1117'; g.fillRect(x + ww / 2 - 1, y, 2, wh);
        if (r() < 0.3) { g.fillStyle = '#9a9b9c'; g.fillRect(x + 8, y + wh + 6, 26, 14); }
      }
    }
  }));

  // ================================================================ materials
  const matFloor = std(0xffffff, { map: floorTex, roughness: 0.32, metalness: 0.05 });
  const matWallTile = std(0xffffff, { map: tileTex, roughness: 0.45 });
  const matPlaster = std(0xffffff, { map: plasterTex, roughness: 0.95 });
  const matPaver = std(0xffffff, { map: paverTex, roughness: 0.92 });
  const matAsphalt = std(0xffffff, { map: asphaltTex, roughness: 0.95 });
  const matWood = std(0xffffff, { map: woodTex, roughness: 0.8 });
  const matWoodDark = std(0x5e3b22, { roughness: 0.8 });
  const matSteel = std(0xd2d6da, { roughness: 0.3, metalness: 0.55 });
  const matSteelDark = std(0x4a4f56, { roughness: 0.42, metalness: 0.65 });
  const matIron = std(0x1b1d20, { roughness: 0.5, metalness: 0.55 });
  const matTawa = std(0x232427, { roughness: 0.42, metalness: 0.7 });
  const matCream = std(0xe6dcc8, { roughness: 0.9 });
  const matConcrete = std(0x8c867d, { roughness: 0.95 });
  const matDark = std(0x101217, { roughness: 0.95 });
  const matRed = std(0xb2241c, { roughness: 0.55 });
  const matRedGloss = std(0xc4231b, { roughness: 0.3, metalness: 0.15 });
  const matWoodLight = std(0xd8b27c, { map: woodTex, roughness: 0.72 });
  const matCeiling = std(0xe9e2d4, { roughness: 0.92 });
  const matBunBase = std(0xe0aa60, { roughness: 0.85 });
  const matBunSesame = std(0xd3933f, { roughness: 0.82 });
  const matOnion = std(0xf2e8dc, { roughness: 0.75 });
  const matKetchup = std(0xc2241a, { roughness: 0.25 });
  const matChutney = std(0x4e7d2c, { roughness: 0.35 });
  const matMasala = std(0x9a5a22, { roughness: 0.95 });
  const matCheese = std(0xf5b52c, { roughness: 0.55 });
  const matEggWhite = std(0xfffaf0, { roughness: 0.4 });
  const matYolk = std(0xf5a81c, { roughness: 0.35 });
  const matPaper = std(0xffffff, { map: paperTex, roughness: 0.75 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0xcfe8ee, transparent: true, opacity: 0.18, roughness: 0.06, metalness: 0.2, depthWrite: false });
  const matFridgeBody = std(0xb81719, { roughness: 0.38, metalness: 0.2 });

  // ================================================================ sky + lights
  const sky = new THREE.Mesh(new THREE.SphereGeometry(86, 32, 18), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; scene.add(sky);
  const starR = rnd(77), starPos = [];
  for (let i = 0; i < 300; i++) { const a = starR() * PI * 2, e = 0.12 + starR() * 1.3, R = 80; starPos.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff2d0, size: 0.3, sizeAttenuation: true, transparent: true, opacity: 0.8, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
  const moon = addSphere(scene, 2.1, new THREE.MeshBasicMaterial({ color: 0xfff0cd, fog: false }), -28, 27, -52, { receive: false });
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffe6b0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  moonHalo.position.copy(moon.position); moonHalo.scale.set(16, 16, 1); scene.add(moonHalo);

  const hemi = new THREE.HemisphereLight(0x9daee8, 0x4a3328, 0.72); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb06e, 1.35);
  sun.position.set(-7, 12, -11); sun.target.position.set(0.5, 0.5, 2.0);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -11; sun.shadow.camera.right = 11; sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -7;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 44; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);

  const pKitchen = new THREE.PointLight(0xfff0d6, 34, 9, 2); pKitchen.position.set(-1.2, 3.0, 1.9); shop.add(pKitchen);
  const pWork = new THREE.PointLight(0xffe8c8, 18, 6.5, 2); pWork.position.set(-4.0, 2.7, 1.6); shop.add(pWork);
  const pDinA = new THREE.PointLight(0xfff1dc, 30, 9, 2); pDinA.position.set(2.9, 3.05, 3.2); shop.add(pDinA);
  const pDinB = new THREE.PointLight(0xfff1dc, 30, 9.5, 2); pDinB.position.set(3.0, 3.05, 6.6); shop.add(pDinB);
  const pSign = new THREE.PointLight(0xff9a52, 20, 10, 2); pSign.position.set(0, 3.6, -2.2); W.add(pSign);
  const pStreet = new THREE.PointLight(0xffa04a, 55, 20, 2); pStreet.position.set(6.4, 4.9, -6.2); W.add(pStreet);
  const pTawa = new THREE.PointLight(0xff7b2a, 2.4, 1.8, 2); pTawa.position.set(STATIONS.tawa.pos.x, 1.16, 0.6); shop.add(pTawa);
  const extraLights = [pDinB, pWork];

  function halo(parent, x, y, z, scale, color = 0xffc87a, op = 0.55) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.set(x, y, z); s.scale.set(scale, scale, 1); parent.add(s);
    return s;
  }

  // ================================================================ shop shell
  // Interior: x -5.4..5.4, z 0..9.15. Kitchen (left, x < 0.72) is open to the street at the counter.
  addPlane(shop, 10.8, 9.3, matFloor, 0, 0.006, 4.58, { rx: -PI / 2, receive: true });
  addBox(shop, 10.8, 3.5, 0.18, matWallTile, 0, 1.75, 9.16);
  addBox(shop, 0.18, 3.5, 9.3, matWallTile, -5.44, 1.75, 4.58);
  addBox(shop, 0.18, 3.5, 9.3, matWallTile, 5.44, 1.75, 4.58);
  // warm painted upper walls on the right and back
  addBox(shop, 0.02, 1.7, 8.9, matPlaster, 5.345, 2.65, 4.55, { receive: false });
  addBox(shop, 10.7, 1.7, 0.02, matPlaster, 0, 2.65, 9.065, { receive: false });
  // partition between kitchen and dining (with an opening at x 0.72..1.18)
  addBox(shop, 6.15, 3.5, 0.16, matWallTile, -2.38, 1.75, 3.15, { cast: true });
  addBox(shop, 0.16, 3.5, 6.0, matWallTile, 0.72, 1.75, 6.15, { cast: true });
  addBox(shop, 6.15, 0.9, 0.02, matPlaster, -2.38, 2.95, 3.065, { receive: false });
  // ceiling + roof
  addPlane(shop, 10.8, 9.3, matCeiling, 0, 3.48, 4.55, { rx: PI / 2, receive: false });
  addBox(shop, 11.0, 0.18, 9.55, std(0x2a2521, { roughness: 0.9 }), 0, 3.62, 4.55);
  // ceiling beams
  for (const x of [-2.6, 0.9, 4.0]) addBox(shop, 0.16, 0.16, 9.1, std(0xcfc6b6, { roughness: 0.9 }), x, 3.4, 4.55, { receive: false });
  // back wall trim above tiles
  addBox(shop, 10.75, 0.06, 0.06, std(0x7a6a52, { roughness: 0.6 }), 0, 1.55, 9.04, { receive: false });
  addBox(shop, 0.05, 0.06, 8.95, std(0x7a6a52, { roughness: 0.6 }), 5.33, 1.55, 4.55, { receive: false });

  // front facade columns + beam
  for (const s of [-1, 1]) {
    addBox(shop, 0.36, 3.6, 0.36, matWallTile, s * 5.26, 1.8, 0.0, { cast: true });
    addBox(shop, 0.46, 0.34, 0.46, matConcrete, s * 5.26, 0.17, 0.0);
  }
  addBox(shop, 10.7, 0.36, 0.3, matPlaster, 0, 3.24, 0.0, { cast: true });
  // front wall segments (x 1.15..2.58 and 3.58..5.08), tiled lower + plaster upper
  for (const [x0, x1] of [[1.15, 2.58], [3.58, 5.08]]) {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    addBox(shop, w, 1.5, 0.2, matWallTile, cx, 0.75, 0.0, { cast: true });
    addBox(shop, w, 1.72, 0.2, matPlaster, cx, 2.36, 0.0, { cast: true });
  }
  // glass entrance doorway x 2.58..3.58 with an open glass door
  let entranceDoor = null;
  for (const x of [2.58, 3.58]) addBox(shop, 0.07, 2.8, 0.12, matSteelDark, x, 1.4, -0.02, { cast: true });
  addBox(shop, 1.07, 0.08, 0.12, matSteelDark, 3.08, 2.78, -0.02);
  addBox(shop, 0.07, 2.72, 0.5, matGlass, 2.84, 1.4, 0.24, { ry: -0.2, receive: false });
  {
    const door = new THREE.Group(); door.position.set(2.62, 0, 0.06); door.rotation.y = -1.18; shop.add(door); entranceDoor = door;
    addBox(door, 0.46, 2.5, 0.035, matGlass, 0.23, 1.3, 0, { receive: false });
    addBox(door, 0.5, 0.07, 0.05, matSteelDark, 0.25, 2.57, 0); addBox(door, 0.5, 0.07, 0.05, matSteelDark, 0.25, 0.06, 0);
    addBox(door, 0.05, 2.5, 0.05, matSteelDark, 0.48, 1.3, 0); addBox(door, 0.05, 2.5, 0.05, matSteelDark, 0.02, 1.3, 0);
    addBox(door, 0.03, 0.36, 0.05, matSteel, 0.41, 1.22, 0.05);
    const openT = signTex('OPEN', '#1d5a3c', '#fff0c4', 'Roz 5 baje se 2 baje tak', 256, 96);
    addPlane(door, 0.36, 0.14, new THREE.MeshStandardMaterial({ map: openT, emissive: 0xffffff, emissiveMap: openT, emissiveIntensity: 0.5 }), 0.25, 1.75, 0.022);
  }
  // big signboard above the shop
  addBox(shop, 10.9, 1.42, 0.16, std(0x64130f, { roughness: 0.7 }), 0, 4.32, -0.16);
  const signMat = new THREE.MeshStandardMaterial({ map: signMainTex, emissive: 0xffffff, emissiveMap: signMainTex, emissiveIntensity: 0.62, roughness: 0.5 });
  addPlane(shop, 10.7, 1.3, signMat, 0, 4.32, -0.245, { ry: PI });
  for (const x of [-4.4, -1.5, 1.5, 4.4]) addBox(shop, 0.34, 0.08, 0.22, matIron, x, 5.07, -0.3);
  // wall decorations by the entrance (street side)
  const karachiMat = new THREE.MeshStandardMaterial({ map: karachiPosterTex, roughness: 0.72, emissive: 0xffffff, emissiveMap: karachiPosterTex, emissiveIntensity: 0.16 });
  addPlane(shop, 0.92, 1.26, karachiMat, 1.86, 1.72, -0.108, { ry: PI });
  addPlane(shop, 0.96, 1.2, new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.8 }), 4.35, 1.78, -0.108, { ry: PI });
  addBox(shop, 3.1, 0.34, 0.2, std(0x5c110e, { roughness: 0.7 }), 3.16, 2.62, -0.12);
  addPlane(shop, 3.0, 0.28, new THREE.MeshStandardMaterial({ map: signTex('Welcome to Karachi Anda Wala Burger', '#5c110e', '#ffe2a0', '', 768, 72), emissive: 0xffffff, emissiveMap: signTex('Welcome to Karachi Anda Wala Burger', '#5c110e', '#ffe2a0', '', 768, 72), emissiveIntensity: 0.35 }), 3.16, 2.62, -0.226, { ry: PI });

  // ================================================================ front counter + kitchen line
  const COUNTER_TOP = 1.04, TOP = 0.91, TZ = 0.62;
  // red counter front facing the street
  addBox(shop, 6.5, 0.99, 0.14, matRedGloss, -2.02, 0.545, -0.07, { cast: true });
  addBox(shop, 6.56, 0.07, 0.2, matWoodDark, -2.02, 0.06, -0.07);
  const counterMat = new THREE.MeshStandardMaterial({ map: counterTex, emissive: 0xffffff, emissiveMap: counterTex, emissiveIntensity: 0.28, roughness: 0.55 });
  addPlane(shop, 6.3, 0.92, counterMat, -2.02, 0.56, -0.146, { ry: PI });
  // stainless counter top
  addBox(shop, 6.62, 0.07, 0.66, matSteel, -2.02, COUNTER_TOP, 0.12, { cast: true, receive: true });
  addBox(shop, 6.64, 0.07, 0.05, matSteelDark, -2.02, COUNTER_TOP - 0.045, -0.2, { receive: false });
  // customer-side counter props: bell, tissue box, tip jar, sauce bottles
  addCyl(shop, 0.05, 0.065, 0.05, std(0xd6a83a, { roughness: 0.3, metalness: 0.8 }), -0.35, COUNTER_TOP + 0.06, -0.1);
  addSphere(shop, 0.036, std(0xe8bd4c, { roughness: 0.25, metalness: 0.85 }), -0.35, COUNTER_TOP + 0.1, -0.1);
  addBox(shop, 0.25, 0.13, 0.12, matCream, 0.45, COUNTER_TOP + 0.1, 0.0, { cast: true });
  addBox(shop, 0.1, 0.035, 0.06, matDark, 0.45, COUNTER_TOP + 0.18, 0.0, { receive: false });
  addCyl(shop, 0.075, 0.075, 0.16, new THREE.MeshStandardMaterial({ color: 0xe8dcc0, transparent: true, opacity: 0.42, roughness: 0.08 }), 0.82, COUNTER_TOP + 0.11, 0.02, { seg: 16 });
  // kitchen stainless line behind counter
  addBox(shop, 4.5, 0.86, 0.56, matSteelDark, -0.97, 0.43, TZ, { cast: true });
  addBox(shop, 4.56, 0.05, 0.62, matSteel, -0.97, 0.885, TZ, { cast: true, receive: true });

  // worker station on the far left: second tawa, plates, egg trays and bun trays
  addBox(shop, 2.05, 0.86, 0.7, matSteelDark, -4.18, 0.43, TZ, { cast: true });
  addBox(shop, 2.1, 0.05, 0.76, matSteel, -4.18, 0.885, TZ, { cast: true });
  addBox(shop, 2.1, 1.0, 0.14, matRedGloss, -4.18, 0.55, -0.07, { cast: true });
  {
    const wx = -4.35, wz = 0.66;
    addBox(shop, 0.86, 0.07, 0.72, matSteelDark, wx, 0.96, wz, { cast: true });
    addCyl(shop, 0.36, 0.34, 0.05, matTawa, wx, 1.0, wz, { seg: 36, cast: true });
    addCyl(shop, 0.33, 0.33, 0.006, std(0x323337, { roughness: 0.4, metalness: 0.6 }), wx, 1.03, wz, { seg: 36 });
    // buns toasting on the worker tawa
    for (const [dx, dz] of [[-0.14, 0.08], [0.14, 0.08], [-0.14, -0.13], [0.13, -0.13]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 8, 0, PI * 2, 0, PI / 2), std(0xc98a3e, { roughness: 0.8 }));
      b.scale.y = 0.6; b.position.set(wx + dx, 1.04, wz + dz); b.castShadow = true; shop.add(b);
    }
    for (const dz of [-0.05, 0.05]) {
      addCyl(shop, 0.065, 0.07, 0.012, matEggWhite, -4.86, 0.92, 0.5 + dz, { seg: 18 });
      addSphere(shop, 0.03, matYolk, -4.86, 0.935, 0.5 + dz, { sy: 0.45, seg: 10, rings: 6 });
    }
    // stack of plates + bun bags on the worker counter
    for (let i = 0; i < 5; i++) addCyl(shop, 0.11, 0.09, 0.018, matCream, -3.42, 0.925 + i * 0.02, 0.78, { seg: 18, cast: i === 4 });
    for (let i = 0; i < 3; i++) addBox(shop, 0.34, 0.07, 0.26, std(0xd8b98a, { roughness: 0.9 }), -3.45, 1.0 + i * 0.072, 0.48, { ry: 0.12 * i, cast: true });
    // tongs + oil can
    addCyl(shop, 0.055, 0.06, 0.16, matSteel, -3.82, 1.01, 0.42, { seg: 12, cast: true });
    addCyl(shop, 0.014, 0.014, 0.03, matIron, -3.82, 1.1, 0.42, { seg: 8 });
  }
  // shelf with stacked bun bags on the back of the worker station
  addBox(shop, 2.2, 0.05, 0.4, matSteel, -4.15, 2.2, 0.32, { cast: true, receive: false });
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      addSphere(shop, 0.16, std(0xd4ae78, { roughness: 0.9 }), -4.95 + i * 0.5, 2.34 + j * 0.17, 0.32, { sx: 1.2, sy: 0.62, sz: 0.85, seg: 12, rings: 8, cast: j === 1 });
    }
  }
  addBox(shop, 2.2, 0.04, 0.42, matSteel, -4.15, 1.72, 0.3, { receive: false });
  for (let i = 0; i < 3; i++) {
    addBox(shop, 0.62, 0.16, 0.34, std(0xb99c74, { roughness: 0.95 }), -4.85 + i * 0.68, 1.82, 0.3, { cast: true });
    for (let k = 0; k < 5; k++) addSphere(shop, 0.055, std(0xf0e2ca, { roughness: 0.5 }), -5.08 + i * 0.68 + k * 0.115, 1.93, 0.3, { sy: 1.2, seg: 8, rings: 6 });
  }

  // ---------------------------------------------------------------- bun station
  const BUN_X = STATIONS.bun.pos.x, EGG_X = STATIONS.egg.pos.x, TAWA_X = STATIONS.tawa.pos.x, PREP_X = STATIONS.prep.pos.x;
  addBox(shop, 0.78, 0.035, 0.5, matSteel, BUN_X, TOP + 0.018, TZ, { cast: true });
  for (const sx of [-0.17, 0.17]) {
    for (let i = 0; i < 4; i++) {
      const y = TOP + 0.036 + i * 0.076;
      addCyl(shop, 0.1, 0.09, 0.036, matBunBase, BUN_X + sx, y + 0.018, TZ, { seg: 18, cast: true });
      addSphere(shop, 0.104, matBunSesame, BUN_X + sx, y + 0.022, TZ, { sy: 0.62, seg: 18, rings: 10, cast: true });
    }
  }
  addBox(shop, 0.18, 0.025, 0.12, matCream, BUN_X + 0.3, TOP + 0.03, TZ - 0.16);

  // ---------------------------------------------------------------- egg crate
  addBox(shop, 0.54, 0.13, 0.38, matWoodDark, EGG_X, TOP + 0.066, TZ, { cast: true });
  addBox(shop, 0.5, 0.02, 0.34, std(0xcaa37a, { roughness: 0.95 }), EGG_X, TOP + 0.13, TZ);
  addBox(shop, 0.02, 0.035, 0.34, matWoodDark, EGG_X, TOP + 0.14, TZ);
  const eggDecoMat = std(0xf1dfc6, { roughness: 0.5 });
  for (const dx of [-0.17, 0, 0.17]) for (const dz of [-0.085, 0.085]) {
    addSphere(shop, 0.052, eggDecoMat, EGG_X + dx, TOP + 0.168, TZ + dz, { sy: 1.28, seg: 12, rings: 9, cast: true });
  }

  // ---------------------------------------------------------------- tawa station
  const TAWA_Y = 1.03;
  addBox(shop, 0.8, 0.075, 0.7, std(0x7d6a58, { roughness: 0.9 }), TAWA_X, TOP + 0.04, TZ, { cast: true });
  addBox(shop, 0.72, 0.03, 0.6, matIron, TAWA_X, TOP + 0.092, TZ);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7b1e });
  const flame = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.014, 6, 40), flameMat);
  flame.rotation.x = PI / 2; flame.position.set(TAWA_X, TOP + 0.112, TZ); shop.add(flame);
  addCyl(shop, 0.47, 0.45, 0.065, matTawa, TAWA_X, TAWA_Y - 0.032, TZ, { seg: 44, cast: true });
  const tawaTopTex = tex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#3a3b40'); gr.addColorStop(0.7, '#27282c'); gr.addColorStop(1, '#18191c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rnd(19);
    g.fillStyle = 'rgba(255,180,90,.06)';
    for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(40 + r() * 176, 40 + r() * 176, 2 + r() * 16, 0, 7); g.fill(); }
  });
  const tawaFace = new THREE.Mesh(new THREE.CircleGeometry(0.445, 44), std(0xffffff, { map: tawaTopTex, roughness: 0.38, metalness: 0.65 }));
  tawaFace.rotation.x = -PI / 2; tawaFace.position.set(TAWA_X, TAWA_Y + 0.002, TZ); tawaFace.receiveShadow = true; shop.add(tawaFace);
  const tawaRim = new THREE.Mesh(new THREE.TorusGeometry(0.462, 0.022, 8, 48), matSteelDark);
  tawaRim.rotation.x = PI / 2; tawaRim.position.set(TAWA_X, TAWA_Y, TZ); tawaRim.castShadow = true; shop.add(tawaRim);
  for (const s of [-1, 1]) {
    addBox(shop, 0.16, 0.04, 0.08, matIron, TAWA_X + s * 0.53, TAWA_Y - 0.02, TZ, { cast: true });
    addCyl(shop, 0.016, 0.016, 0.25, matIron, TAWA_X + s * 0.62, TAWA_Y, TZ, { rx: PI / 2, seg: 8, cast: true });
  }

  // bun halves on the tawa
  const bunGeo = new THREE.SphereGeometry(0.104, 22, 12, 0, PI * 2, 0, PI / 2); bunGeo.scale(1, 0.68, 1, 1);
  const bunRawColor = new THREE.Color(0xf2d9ae), bunToastColor = new THREE.Color(0xc0772c), bunBurntColor = new THREE.Color(0x34200f);
  const tawaBuns = [-1, 1].map((s) => {
    const m = new THREE.Mesh(bunGeo, std(0xf2d9ae, { roughness: 0.82 }));
    m.position.set(TAWA_X + s * 0.175, TAWA_Y + 0.004, TZ + 0.15); m.castShadow = true; m.visible = false; shop.add(m); return m;
  });
  // eggs on the tawa
  const tawaEggs = [0, 1].map((i) => {
    const grp = new THREE.Group(); grp.position.set(TAWA_X - 0.02 + (i === 0 ? -0.17 : 0.15), TAWA_Y + 0.012, TZ - 0.15 + (i === 0 ? 0.01 : -0.03));
    const whiteMat = std(0xfffaf0, { roughness: 0.35, transparent: true, opacity: 0.62 });
    const white = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.108, 0.014, 24), whiteMat); white.castShadow = true; grp.add(white);
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), std(0xf5a81c, { roughness: 0.32 }).clone());
    yolk.scale.set(1, 0.48, 1); yolk.position.set(0.006, 0.012, -0.004); grp.add(yolk);
    grp.visible = false; shop.add(grp); return { grp, white, yolk, whiteMat, yolkMat: yolk.material };
  });
  // steam puffs over the tawa
  const steam = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: 0xfff5e4, transparent: true, opacity: 0, depthWrite: false }));
    s.position.set(TAWA_X + (i - 2) * 0.14, TAWA_Y + 0.15, TZ - 0.05); s.scale.set(0.3, 0.3, 1);
    s.userData = { life: Math.random(), speed: 0.45 + Math.random() * 0.3, ox: (i - 2) * 0.13, oz: (Math.random() - 0.5) * 0.3 };
    shop.add(s); steam.push(s);
  }
  // sauce squeeze bottles by the tawa
  for (const [x, z, c, cap] of [[-0.97, 0.45, 0xc2241a, 0xf3e6cc], [-0.87, 0.42, 0xe0b12e, 0xf3e6cc], [-0.77, 0.46, 0x4e7d2c, 0xf3e6cc]]) {
    addCyl(shop, 0.028, 0.034, 0.16, std(c, { roughness: 0.38 }), x, TOP + 0.105, z, { cast: true });
    addCyl(shop, 0.014, 0.02, 0.055, std(cap, { roughness: 0.6 }), x, TOP + 0.21, z, { seg: 10 });
  }

  // ---------------------------------------------------------------- prep + assembly board
  const BOARD_X = PREP_X, BOARD_Z = 0.6, BOARD_Y = 0.958;
  addBox(shop, 1.18, 0.035, 0.52, matWoodLight, PREP_X, TOP + 0.018, 0.61, { cast: true });
  addBox(shop, 1.22, 0.04, 0.54, matSteel, PREP_X, TOP - 0.002, 0.61);
  addCyl(shop, 0.2, 0.2, 0.012, matSteel, BOARD_X, BOARD_Y - 0.006, BOARD_Z, { seg: 28, cast: true });
  const stack = new THREE.Group(); stack.position.set(BOARD_X, BOARD_Y, BOARD_Z); shop.add(stack);
  const layer = {};
  layer.bottom = addCyl(stack, 0.112, 0.102, 0.045, matBunBase, 0, 0.0225, 0, { seg: 20, cast: true });
  {
    const geo = new THREE.BoxGeometry(0.032, 0.013, 0.022); const inst = new THREE.InstancedMesh(geo, matOnion, 18);
    const rr = rnd(92), d = new THREE.Object3D();
    for (let i = 0; i < 18; i++) { const a = rr() * PI * 2, rad = rr() * 0.082; d.position.set(Math.cos(a) * rad, 0.052 + rr() * 0.008, Math.sin(a) * rad); d.rotation.set(rr() * 0.5, rr() * 3, rr() * 0.5); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }
    inst.castShadow = true; inst.visible = false; stack.add(inst); layer.onion = inst;
  }
  layer.ketchup = addCyl(stack, 0.097, 0.1, 0.01, matKetchup, 0, 0.057, 0, { seg: 22 }); layer.ketchup.visible = false;
  {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 7, 22), matChutney);
    m.rotation.x = PI / 2; m.scale.y = 0.4; m.position.set(0, 0.065, 0); m.visible = false; m.castShadow = true; stack.add(m); layer.chutney = m;
  }
  {
    const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 6, 5), matMasala, 22); const rr = rnd(63), d = new THREE.Object3D();
    for (let i = 0; i < 22; i++) { const a = rr() * PI * 2, rad = rr() * 0.085; d.position.set(Math.cos(a) * rad, 0.068 + rr() * 0.004, Math.sin(a) * rad); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }
    inst.visible = false; stack.add(inst); layer.masala = inst;
  }
  layer.cheese = addBox(stack, 0.218, 0.012, 0.218, matCheese, 0, 0.076, 0, { ry: PI / 4, cast: true }); layer.cheese.visible = false;
  layer.eggSingle = new THREE.Group(); stack.add(layer.eggSingle);
  addCyl(layer.eggSingle, 0.104, 0.108, 0.038, matEggWhite, 0, 0.101, 0, { seg: 22, cast: true });
  addSphere(layer.eggSingle, 0.043, matYolk, 0.01, 0.123, 0.005, { sy: 0.5, seg: 14, rings: 9, cast: true }); layer.eggSingle.visible = false;
  layer.eggDouble = new THREE.Group(); stack.add(layer.eggDouble);
  for (const s of [-1, 1]) {
    addCyl(layer.eggDouble, 0.072, 0.076, 0.038, matEggWhite, s * 0.054, 0.101, s * 0.01, { seg: 18, cast: true });
    addSphere(layer.eggDouble, 0.03, matYolk, s * 0.054 + 0.006, 0.124, s * 0.01 + 0.004, { sy: 0.5, seg: 12, rings: 8, cast: true });
  }
  layer.eggDouble.visible = false;
  const topBunGeo = new THREE.SphereGeometry(0.117, 24, 12, 0, PI * 2, 0, PI / 2); topBunGeo.scale(1, 0.72, 1);
  layer.top = new THREE.Mesh(topBunGeo, matBunSesame); layer.top.position.set(0, 0.122, 0); layer.top.castShadow = true; layer.top.visible = false; stack.add(layer.top);
  layer.stack = stack;
  const parcelGeo = new THREE.CylinderGeometry(0.1, 0.152, 0.225, 20, 1);
  const boardParcel = new THREE.Group();
  const bp = new THREE.Mesh(parcelGeo, matPaper); bp.position.y = 0.113; bp.castShadow = true; boardParcel.add(bp);
  const twist = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.085, 0.06, 14), matPaper); twist.position.y = 0.255; twist.castShadow = true; boardParcel.add(twist);
  boardParcel.position.set(BOARD_X, BOARD_Y, BOARD_Z); boardParcel.visible = false; shop.add(boardParcel);
  // decorative ingredients on the board
  addSphere(shop, 0.05, matOnion, -0.15, TOP + 0.06, 0.74, { sy: 0.8, seg: 12, rings: 8, cast: true });
  addSphere(shop, 0.042, std(0x8a4a78, { roughness: 0.7 }), -0.07, TOP + 0.052, 0.78, { sy: 0.8, seg: 12, rings: 8, cast: true });
  addSphere(shop, 0.045, matOnion, -0.11, TOP + 0.052, 0.8, { sy: 0.8, seg: 12, rings: 8, cast: true });
  for (const [x, z, c, cap] of [[0.02, 0.84, 0xc2241a, 0xf3e6cc], [0.11, 0.84, 0x4e7d2c, 0xf3e6cc], [-0.04, 0.86, 0x8a5a2b, 0x2b2119]]) {
    addCyl(shop, 0.028, 0.033, 0.16, std(c, { roughness: 0.38 }), x, TOP + 0.1, z, { cast: true });
    addCyl(shop, 0.014, 0.02, 0.05, std(cap, { roughness: 0.6 }), x, TOP + 0.2, z, { seg: 10 });
  }
  addBox(shop, 0.13, 0.012, 0.13, matCheese, 0.03, TOP + 0.03, 0.5); addBox(shop, 0.13, 0.012, 0.13, matCheese, 0.03, TOP + 0.044, 0.5, { ry: 0.18 });
  addBox(shop, 0.17, 0.04, 0.17, matPaper, 1.05, TOP + 0.025, 0.74, { cast: true }); addBox(shop, 0.17, 0.04, 0.17, matPaper, 1.05, TOP + 0.068, 0.74, { ry: 0.2, cast: true });

  // ================================================================ kitchen back wall + shelves (left of dining)
  for (const y of [1.6, 2.15, 2.68]) addBox(shop, 5.9, 0.05, 0.34, matSteel, -2.36, y, 2.93, { cast: true, receive: false });
  for (const x of [-5.1, -3.1, -1.0, 0.52]) addBox(shop, 0.06, 1.65, 0.34, matSteelDark, x, 2.1, 2.93);
  {
    const rrS = rnd(52);
    for (const y of [1.6, 2.15, 2.68]) {
      for (let i = 0; i < 13; i++) {
        const x = -4.9 + i * 0.43 + rrS() * 0.08, t = rrS();
        if (t < 0.32) {
          const c = [0x9a3a2a, 0x2e6b4a, 0xc9973a, 0x5e4a3a, 0xd8cfc0][Math.floor(rrS() * 5)];
          addCyl(shop, 0.075, 0.08, 0.2 + rrS() * 0.08, std(c, { roughness: 0.65 }), x, y + 0.15, 2.92, { seg: 12, cast: true });
          addCyl(shop, 0.078, 0.078, 0.02, matSteel, x, y + 0.27, 2.92, { seg: 12 });
        } else if (t < 0.68) {
          addBox(shop, 0.24 + rrS() * 0.1, 0.24 + rrS() * 0.12, 0.24, std([0xb88a4e, 0x7d6a58, 0x3e6b5b, 0xb04a3a][Math.floor(rrS() * 4)], { roughness: 0.85 }), x, y + 0.15, 2.92, { cast: true });
        } else {
          addSphere(shop, 0.15, std(0xd4ae78, { roughness: 0.9 }), x, y + 0.12, 2.92, { sx: 1.25, sy: 0.55, sz: 0.85, seg: 12, rings: 8, cast: true });
        }
      }
    }
  }
  // clock on the kitchen partition
  addCyl(shop, 0.19, 0.19, 0.035, matSteelDark, 0.31, 2.78, 3.045, { rx: PI / 2, seg: 28, receive: false });
  const clockFace = addCyl(shop, 0.165, 0.165, 0.01, std(0xf6ecd8, { roughness: 0.6 }), 0.31, 2.78, 3.023, { rx: PI / 2, seg: 28, receive: false });
  clockFace.material.side = THREE.DoubleSide;
  addBox(shop, 0.016, 0.12, 0.012, matDark, 0.30, 2.82, 3.013, { rz: 0.25, receive: false });
  addBox(shop, 0.012, 0.09, 0.012, matDark, 0.345, 2.77, 3.011, { rz: -1.1, receive: false });
  addPlane(shop, 1.05, 1.32, new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.85 }), -1.2, 2.45, 3.055, { ry: PI });

  // ================================================================ dining hall: mural, panels, fridge, tables
  // right wall mural (9.8 m x 4.1 m, slightly rotated to the viewer)
  addBox(shop, 0.04, 2.5, 9.0, std(0x161310, { roughness: 0.8 }), 5.29, 2.2, 4.65, { receive: false });
  const muralMat = new THREE.MeshStandardMaterial({ map: muralTex, emissive: 0xffffff, emissiveMap: muralTex, emissiveIntensity: 0.12, roughness: 0.72 });
  addPlane(shop, 8.9, 3.9, muralMat, 5.262, 2.2, 4.65, { ry: -PI / 2 });
  // back wall: Eat Good Feel Good panel + TV
  const eatMat = new THREE.MeshStandardMaterial({ map: eatGoodTex, emissive: 0xffffff, emissiveMap: eatGoodTex, emissiveIntensity: 0.3, roughness: 0.6 });
  addBox(shop, 2.72, 1.3, 0.08, std(0x4a0e0b, { roughness: 0.7 }), 2.15, 2.42, 9.04);
  addPlane(shop, 2.64, 1.24, eatMat, 2.15, 2.42, 8.995, { ry: PI });
  addBox(shop, 1.05, 0.62, 0.08, matDark, 4.55, 2.72, 9.05);
  addPlane(shop, 0.95, 0.52, new THREE.MeshStandardMaterial({ color: 0x1c2c44, emissive: 0x2a4c7a, emissiveIntensity: 0.5, roughness: 0.2 }), 4.55, 2.72, 9.0, { ry: PI });
  addSphere(shop, 0.05, matRedGloss, 4.55, 2.39, 9.02, { sy: 0.5, seg: 8, rings: 6 });
  // framed Karachi poster on the partition wall (dining side, facing +x)
  addBox(shop, 0.06, 1.45, 1.05, matWoodDark, 0.82, 2.15, 4.35);
  addPlane(shop, 0.96, 1.36, karachiMat, 0.858, 2.15, 4.35, { ry: PI / 2 });

  // Coca-Cola fridge inside the dining hall, against the left partition between two table rows
  {
    const fx = 1.12, fz = 6.5;
    addBox(shop, 0.76, 1.92, 0.74, matFridgeBody, fx, 0.96, fz, { cast: true });
    addBox(shop, 0.8, 0.1, 0.78, matSteelDark, fx, 1.95, fz);
    const cokeMat = new THREE.MeshStandardMaterial({ map: cokeTex, emissive: 0xffffff, emissiveMap: cokeTex, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.1 });
    addPlane(shop, 0.68, 1.62, cokeMat, fx + 0.385, 1.06, fz, { ry: PI / 2 });
    addBox(shop, 0.04, 0.55, 0.05, matSteel, fx + 0.4, 1.15, fz - 0.27);
    addBox(shop, 0.02, 1.62, 0.03, matSteelDark, fx + 0.392, 1.06, fz);
    addBox(shop, 0.78, 0.34, 0.06, std(0xa31416, { roughness: 0.5 }), fx + 0.02, 2.18, fz - 0.02);
    addBottleCrate(shop, fx + 0.02, 0.09, fz + 0.58);
  }
  function addBottleCrate(parent, x, y, z) {
    const red = std(0xb2241c, { roughness: 0.6 }); const dark = std(0x8a5a1c, { roughness: 0.6 });
    addBox(parent, 0.5, 0.28, 0.36, red, x, y + 0.14, z, { cast: true });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      addCyl(parent, 0.035, 0.04, 0.13, dark, x - 0.18 + i * 0.12, y + 0.33, z - 0.08 + j * 0.16, { seg: 8 });
      addCyl(parent, 0.014, 0.014, 0.05, dark, x - 0.18 + i * 0.12, y + 0.42, z - 0.08 + j * 0.16, { seg: 6 });
    }
  }

  // ceiling fans (rotating) + LED panel lights
  const fans = [];
  for (const [fx, fz, sc] of [[2.6, 3.4, 1], [3.5, 6.2, 1], [1.7, 7.8, 0.9]]) {
    const g = new THREE.Group(); g.position.set(fx, 3.34, fz); shop.add(g);
    addCyl(g, 0.03, 0.03, 0.34, matSteelDark, 0, 0.17, 0, { seg: 8 });
    addCyl(g, 0.13, 0.11, 0.12, matSteelDark, 0, -0.04, 0, { seg: 16 });
    const blades = new THREE.Group(); blades.position.y = -0.02; g.add(blades);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.y = i * PI / 2; blades.add(arm);
      addBox(arm, 0.72, 0.022, 0.15, std(0x2a2521, { roughness: 0.6, metalness: 0.2 }), 0.45, 0, 0, { rz: 0.12, cast: true, receive: false });
      addBox(arm, 0.34, 0.03, 0.050, matSteelDark, 0.16, 0, 0, { receive: false });
    }
    blades.scale.setScalar(sc);
    g.userData.blades = blades; g.userData.speed = 2.6 + Math.random() * 0.5; fans.push(g);
  }
  const lightPanelMat = new THREE.MeshBasicMaterial({ color: 0xfff6e2 });
  const panelPos = [[-2.4, 1.7], [-0.2, 2.2], [2.2, 2.0], [4.2, 3.6], [2.0, 5.2], [4.0, 6.8], [1.2, 8.2], [-3.8, 2.0]];
  for (const [lx, lz] of panelPos) {
    addBox(shop, 0.82, 0.035, 0.6, matSteelDark, lx, 3.46, lz, { receive: false });
    addPlane(shop, 0.76, 0.54, lightPanelMat, lx, 3.44, lz, { rx: PI / 2, receive: false });
  }

  // steel dining tables, red round stools, condiments and per-seat food props
  const seats = [];
  const tables = [];
  const foodProps = [];
  const redSeatMat = std(0xb3201a, { roughness: 0.42, metalness: 0.08 });
  const redSeatTop = std(0xc2271e, { roughness: 0.32, metalness: 0.12 });
  function addStool(x, z) {
    addCyl(shop, 0.25, 0.27, 0.035, matSteelDark, x, 0.018, z, { seg: 20, cast: true });
    addCyl(shop, 0.035, 0.045, 0.54, matSteel, x, 0.3, z, { seg: 14, cast: true });
    addCyl(shop, 0.205, 0.185, 0.11, redSeatMat, x, 0.545, z, { seg: 24, cast: true });
    addCyl(shop, 0.21, 0.21, 0.022, redSeatTop, x, 0.604, z, { seg: 24, cast: true });
  }
  for (const tz of TABLE_ROWS) {
    for (const tx of TABLE_COLS) {
      const table = { x: tx, z: tz };
      tables.push(table);
      // stainless top with a raised lip and pedestal legs
      addBox(shop, 1.18, 0.055, 0.84, matSteel, tx, 0.875, tz, { cast: true });
      addBox(shop, 1.2, 0.035, 0.86, matSteelDark, tx, 0.845, tz);
      for (const sx of [-0.5, 0.5]) for (const sz of [-0.34, 0.34]) {
        addCyl(shop, 0.028, 0.03, 0.84, matSteel, tx + sx, 0.42, tz + sz, { seg: 10, cast: true });
        addCyl(shop, 0.045, 0.05, 0.025, matSteelDark, tx + sx, 0.012, tz + sz, { seg: 10 });
      }
      // cross bars
      for (const sz of [-0.34, 0.34]) addCyl(shop, 0.016, 0.016, 1.0, matSteel, tx, 0.22, tz + sz, { rz: PI / 2, seg: 8 });
      addBox(shop, 1.2, 0.018, 0.03, matSteel, tx, 0.62, tz - 0.42, { receive: false });
      addBox(shop, 1.2, 0.018, 0.03, matSteel, tx, 0.62, tz + 0.42, { receive: false });
      // condiments: ketchup, mustard, tissue box, salt shaker
      addCyl(shop, 0.028, 0.032, 0.15, matKetchup, tx - 0.06, 0.975, tz + 0.24, { seg: 12, cast: true });
      addCyl(shop, 0.012, 0.018, 0.045, std(0xf3e6cc, { roughness: 0.5 }), tx - 0.06, 1.07, tz + 0.24, { seg: 8 });
      addCyl(shop, 0.028, 0.032, 0.15, std(0xe0b12e, { roughness: 0.4 }), tx + 0.0, 0.975, tz + 0.26, { seg: 12, cast: true });
      addCyl(shop, 0.012, 0.018, 0.045, std(0xf3e6cc, { roughness: 0.5 }), tx + 0.0, 1.07, tz + 0.26, { seg: 8 });
      addBox(shop, 0.2, 0.1, 0.11, matCream, tx + 0.08, 0.955, tz - 0.26, { ry: 0.15, cast: true });
      addBox(shop, 0.09, 0.03, 0.04, matDark, tx + 0.08, 1.02, tz - 0.26, { receive: false });
      addCyl(shop, 0.022, 0.026, 0.07, std(0xdcd6c8, { roughness: 0.3 }), tx + 0.2, 0.94, tz + 0.15, { seg: 8 });
      // two red stools, one on each side of the table
      for (const side of [-1, 1]) {
        const sx = tx + side * SEAT_OFFSET;
        addStool(sx, tz);
        const seat = { index: seats.length, x: sx, z: tz, rot: side < 0 ? PI / 2 : -PI / 2, table, side, sideOffset: side, occupied: false };
        seats.push(seat);
        // tray + burger on the table edge nearest this seat (shown while the customer eats)
        const fg = new THREE.Group(); fg.position.set(tx + side * 0.29, 0.91, tz); fg.visible = false; shop.add(fg);
        addBox(fg, 0.36, 0.016, 0.26, std(0x2e2f33, { roughness: 0.5, metalness: 0.3 }), 0, 0.008, 0, { cast: false });
        addBox(fg, 0.3, 0.006, 0.2, matPaper, 0, 0.02, 0, { receive: false });
        addCyl(fg, 0.065, 0.055, 0.028, matBunBase, 0.0, 0.04, 0.02, { seg: 18, cast: true });
        addCyl(fg, 0.068, 0.068, 0.018, std(0x4d2613, { roughness: 0.85 }), 0.0, 0.063, 0.02, { seg: 18 });
        addCyl(fg, 0.058, 0.062, 0.014, matEggWhite, 0.0, 0.079, 0.02, { seg: 16 });
        addSphere(fg, 0.024, matYolk, 0.004, 0.09, 0.024, { sy: 0.5, seg: 10, rings: 6 });
        addBox(fg, 0.075, 0.007, 0.075, matCheese, 0, 0.091, 0.02, { ry: PI / 4 });
        addSphere(fg, 0.066, matBunSesame, 0.0, 0.096, 0.02, { sy: 0.58, seg: 16, rings: 8, cast: true });
        foodProps.push(fg);
      }
    }
  }

  // hanging tube light over the dining corridor + entry mat
  addBox(shop, 0.1, 0.05, 1.2, lightPanelMat, 3.08, 3.1, 1.8, { receive: false });
  addBox(shop, 1.1, 0.015, 0.85, std(0x3a3632, { roughness: 0.95 }), 3.08, 0.018, 0.55);

  // ================================================================ street + neighbouring shops
  addPlane(W, 34, 5.3, matPaver, 0, 0.0, -2.85, { rx: -PI / 2, receive: true });
  addBox(W, 36, 0.16, 0.24, matConcrete, 0, -0.065, -5.45, { receive: true });
  addPlane(W, 38, 6.0, matAsphalt, 0, -0.135, -8.5, { rx: -PI / 2, receive: true });
  addBox(W, 36, 0.16, 0.2, matConcrete, 0, -0.06, -11.55);
  addPlane(W, 38, 2.2, matPaver, 0, 0.0, -12.65, { rx: -PI / 2, receive: true });
  const dashMat = std(0xc9b47a, { roughness: 0.9 });
  for (let i = 0; i < 11; i++) addBox(W, 1.7, 0.014, 0.13, dashMat, -17 + i * 3.4, -0.126, -8.45, { receive: false });

  const bSpecs = [[-12.6, 4.2, 8.2], [-8.4, 4.2, 6.4], [-4.2, 4.2, 9.4], [0, 4.2, 7.2], [4.2, 4.2, 8.8], [8.4, 4.2, 6.8], [12.6, 4.2, 9.8]];
  const towerMat = std(0x1b1d27, { roughness: 0.95 });
  bSpecs.forEach(([x, w, h], i) => {
    addBox(W, w - 0.12, h, 3.2, towerMat, x, h / 2, -15.2, { receive: false });
    const t = buildingTex[i % 3];
    addPlane(W, w - 0.12, h, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.9 }), x, h / 2, -13.585);
    if (i % 2 === 0) {
      addCyl(W, 0.55, 0.55, 1.0, std(0x24262b, { roughness: 0.7 }), x - 0.9, h + 0.5, -14.6, { seg: 14, receive: false });
      addCyl(W, 0.58, 0.58, 0.08, matSteelDark, x - 0.9, h + 1.02, -14.6, { seg: 14 });
      addBox(W, 0.06, 0.9, 0.06, matSteelDark, x - 0.6, h + 0.45, -14.6);
    }
  });
  const farSigns = [
    ['AL-MADINA STORE', '#1f6f4a', '#fff0c0', -12.6, 2.95, 3.0], ['SADAR BOOK DEPOT', '#7a1f1a', '#ffe0a0', -8.4, 2.95, 3.0],
    ['KARACHI TAILORS', '#1c3c6b', '#ffe7b0', -4.2, 2.95, 3.0], ['PCO & EASYLOAD', '#5a2c6b', '#ffe7b0', 0, 2.95, 2.9],
    ['AL-KARAM MEDICAL', '#1c6b62', '#fff0c0', 4.2, 2.95, 3.0], ['PESHAWARI CHAI', '#8a4a18', '#ffe8b0', 8.4, 2.95, 3.0],
    ['SHAHZAD MOBILE MALL', '#6b1c3a', '#ffe0a0', 12.6, 2.95, 3.2],
  ];
  farSigns.forEach(([t, bg, fg, x, y, w]) => {
    const st = signTex(t, bg, fg, '', 512, 84);
    addPlane(W, w, w * 0.164, new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.62, roughness: 0.6 }), x, y, -13.54);
  });

  // left neighbour: Karachi Chai House; right neighbour: Saddar Cloth House
  addBox(W, 7.4, 5.2, 3.6, matPlaster, -9.5, 2.6, 1.95, { receive: true });
  addBox(W, 7.5, 0.2, 3.75, matConcrete, -9.5, 5.25, 1.95);
  addBox(W, 7.4, 5.0, 3.6, matPlaster, 9.5, 2.5, 1.95, { receive: true });
  addBox(W, 7.5, 0.2, 3.75, matConcrete, 9.5, 5.05, 1.95);
  const stallZ = 0.2;
  addBox(W, 4.0, 2.5, 0.06, std(0x13231f, { roughness: 0.95 }), -8.9, 1.42, stallZ, { receive: false });
  addBox(W, 4.04, 0.08, 0.54, matWoodDark, -8.9, 0.97, -0.04, { cast: true });
  addBox(W, 3.9, 0.92, 0.44, matWoodDark, -8.9, 0.47, -0.1, { cast: true });
  const chaiTop = 1.01;
  addCyl(W, 0.17, 0.21, 0.27, matSteel, -10.15, chaiTop + 0.15, -0.1, { seg: 16, cast: true });
  addCyl(W, 0.05, 0.15, 0.08, matSteel, -10.15, chaiTop + 0.32, -0.1, { seg: 16 });
  addCyl(W, 0.028, 0.045, 0.24, matSteel, -9.88, chaiTop + 0.2, -0.1, { seg: 10, rz: -0.95, cast: true });
  addCyl(W, 0.17, 0.19, 0.11, matIron, -8.1, chaiTop + 0.06, -0.1, { seg: 16 });
  addCyl(W, 0.15, 0.19, 0.2, matSteel, -8.1, chaiTop + 0.2, -0.1, { seg: 16, cast: true });
  for (let i = 0; i < 3; i++) addCyl(W, 0.036, 0.03, 0.095, new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.3, transparent: true, opacity: 0.7 }), -8.95 + i * 0.11, chaiTop + 0.055, -0.06, { seg: 12 });
  const chaiSign = signTex('KARACHI CHAI HOUSE', '#3a1c10', '#ffd88a', 'Doodh Patti • Paratha • Garam Chai', 512, 112, 'چائے');
  addBox(W, 4.5, 0.82, 0.12, std(0x24110c, { roughness: 0.8 }), -8.9, 3.0, 0.14);
  addPlane(W, 4.38, 0.72, new THREE.MeshStandardMaterial({ map: chaiSign, emissive: 0xffffff, emissiveMap: chaiSign, emissiveIntensity: 0.68, roughness: 0.6 }), -8.9, 3.0, 0.073, { ry: PI });
  addBox(W, 2.4, 0.035, 0.06, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), -8.9, 2.5, 0.0, { receive: false });
  for (const x of [-11.7, -8.8, -6.9]) {
    addBox(W, 0.95, 1.15, 0.05, matDark, x, 4.1, 0.2, { receive: false });
    addPlane(W, 0.8, 1.0, new THREE.MeshBasicMaterial({ color: x === -8.8 ? 0xffd18a : 0x24324a }), x, 4.1, 0.17, { ry: PI });
  }
  addPlane(W, 3.7, 2.36, std(0x6e665c, { roughness: 0.7, metalness: 0.25 }), 9.3, 1.3, 0.195, { ry: PI });
  for (let y = 0.3; y < 2.5; y += 0.16) addBox(W, 3.68, 0.02, 0.02, std(0x4a443c, { roughness: 0.6 }), 9.3, y, 0.18, { receive: false });
  addBox(W, 3.9, 0.22, 0.16, matSteelDark, 9.3, 2.6, 0.18);
  const clothSign = signTex('SADDAR CLOTH HOUSE', '#2a1b4a', '#ffe6a8', 'Kapre • Kurte • Shaadi Collection', 512, 112, 'کپڑے');
  addBox(W, 4.5, 0.82, 0.12, std(0x17102b, { roughness: 0.8 }), 9.3, 3.05, 0.14);
  addPlane(W, 4.38, 0.72, new THREE.MeshStandardMaterial({ map: clothSign, emissive: 0xffffff, emissiveMap: clothSign, emissiveIntensity: 0.58, roughness: 0.6 }), 9.3, 3.05, 0.073, { ry: PI });
  addBox(W, 0.86, 0.54, 0.32, std(0xd2d0ca, { roughness: 0.6 }), 7.2, 3.85, 0.05, { cast: true });
  addCyl(W, 0.25, 0.25, 0.04, matDark, 7.2, 3.85, -0.115, { rx: PI / 2, seg: 18, receive: false });
  for (const x of [7.5, 9.5, 11.6]) {
    addBox(W, 0.95, 1.1, 0.05, matDark, x, 4.2, 0.2, { receive: false });
    addPlane(W, 0.8, 0.95, new THREE.MeshBasicMaterial({ color: x === 9.5 ? 0x2a3a55 : 0xffcf85 }), x, 4.2, 0.17, { ry: PI });
  }
  for (const x of [-5.68, 5.68]) addCyl(W, 0.035, 0.035, 5.6, matSteelDark, x, 2.8, 0.1, { seg: 8 });

  // ================================================================ street props
  // A-frame menu board on the sidewalk (left of the counter, as in the reference)
  {
    const g = new THREE.Group(); g.position.set(-4.5, 0, -1.18); g.rotation.y = 0.2; detail.add(g);
    const menuMat = new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.72 });
    addBox(g, 0.78, 1.06, 0.05, matWoodDark, 0, 0.6, 0, { rx: -0.1, cast: true });
    addPlane(g, 0.7, 0.98, menuMat, 0, 0.6, -0.033, { rx: 0.1, ry: PI });
    addPlane(g, 0.7, 0.98, menuMat, 0, 0.6, 0.035, { rx: -0.1 });
    addBox(g, 0.84, 0.06, 0.5, matWoodDark, 0, 0.03, 0, { cast: true });
  }
  // plastic crates by the right column
  addBox(detail, 0.54, 0.32, 0.38, std(0xb33a2e, { roughness: 0.7 }), 5.82, 0.16, -0.55, { ry: 0.14, cast: true });
  addBox(detail, 0.54, 0.32, 0.38, std(0x2f6a54, { roughness: 0.7 }), 5.79, 0.48, -0.57, { ry: -0.1, cast: true });
  // parked delivery motorcycle
  {
    const g = new THREE.Group(); g.position.set(6.7, 0, -4.2); g.rotation.y = 0.12; detail.add(g);
    const red = std(0xa82b22, { roughness: 0.45, metalness: 0.3 }); const tyre = std(0x16171a, { roughness: 0.9 });
    for (const x of [-0.62, 0.62]) { addCyl(g, 0.3, 0.3, 0.09, tyre, x, 0.3, 0, { rx: PI / 2, seg: 20, cast: true }); addCyl(g, 0.15, 0.15, 0.1, matSteel, x, 0.3, 0, { rx: PI / 2, seg: 14 }); }
    addBox(g, 0.98, 0.26, 0.26, red, 0.03, 0.64, 0, { cast: true });
    addBox(g, 0.58, 0.1, 0.28, std(0x1d1c1c, { roughness: 0.85 }), -0.18, 0.82, 0, { cast: true });
    addBox(g, 0.38, 0.24, 0.32, red, 0.18, 0.84, 0, { rz: 0.14, cast: true });
    addBox(g, 0.09, 0.58, 0.09, matSteelDark, 0.57, 0.64, 0, { rz: -0.33 });
    addBox(g, 0.05, 0.05, 0.62, matSteelDark, 0.47, 1.0, 0);
    addSphere(g, 0.09, std(0xfff2c0, { roughness: 0.2, emissive: 0xffe2a0, emissiveIntensity: 0.4 }), 0.67, 0.9, 0, { seg: 12, rings: 8 });
    addBox(g, 0.4, 0.3, 0.36, std(0x2f5d8f, { roughness: 0.7 }), -0.62, 1.03, 0, { cast: true });
  }
  // street lamp
  addCyl(detail, 0.065, 0.09, 5.2, matSteelDark, 6.4, 2.6, -5.15, { seg: 12, cast: true });
  addBox(detail, 0.09, 0.09, 1.15, matSteelDark, 6.4, 5.16, -5.65);
  addBox(detail, 0.34, 0.14, 0.56, matIron, 6.4, 5.06, -6.2, { cast: true });
  addPlane(detail, 0.26, 0.42, new THREE.MeshBasicMaterial({ color: 0xffdca0 }), 6.4, 4.98, -6.2, { rx: PI / 2 });
  halo(detail, 6.4, 4.95, -6.2, 2.8, 0xffb668, 0.62);
  addCyl(detail, 0.2, 0.26, 0.2, matConcrete, 6.4, 0.1, -5.15, { seg: 12 });
  // utility poles + tangled wires
  for (const x of [-6.3, 12.4]) {
    addCyl(detail, 0.085, 0.12, 7.2, std(0x4c4239, { roughness: 0.95 }), x, 3.6, -5.02, { seg: 10, cast: true });
    addBox(detail, 1.7, 0.09, 0.09, matWoodDark, x, 6.35, -5.02);
    addBox(detail, 1.3, 0.08, 0.08, matWoodDark, x, 6.75, -5.02);
    for (const dx of [-0.7, -0.25, 0.25, 0.7]) addCyl(detail, 0.035, 0.045, 0.14, std(0xd8d2c2, { roughness: 0.6 }), x + dx, 6.46, -5.02, { seg: 8 });
    addBox(detail, 0.42, 0.55, 0.36, std(0x5b6068, { roughness: 0.6, metalness: 0.3 }), x + 0.08, 5.4, -4.9, { cast: true });
  }
  const wireMat = new THREE.LineBasicMaterial({ color: 0x0e0f14 });
  function wire(a, b, sag, n = 16) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t)); }
    detail.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    return pts;
  }
  wire(V3(-6.3, 6.35, -5.02), V3(12.4, 6.35, -5.02), 0.75);
  wire(V3(-6.3, 6.75, -5.02), V3(12.4, 6.75, -5.02), 0.95);
  wire(V3(-6.3, 6.4, -5.02), V3(-10.8, 5.8, -5.1), 0.4);
  wire(V3(12.4, 6.4, -5.02), V3(15.5, 5.4, -5.1), 0.3);
  wire(V3(-6.3, 6.3, -5.02), V3(-5.3, 3.6, -0.2), 0.35);
  wire(V3(12.4, 6.2, -5.02), V3(5.3, 3.9, -0.2), 0.6);
  wire(V3(-6.3, 6.6, -5.02), V3(-12.8, 5.0, -13.5), 0.5);
  wire(V3(12.4, 6.6, -5.02), V3(4.2, 8.8, -13.5), 0.45);
  // string lights
  const stringBulbGeo = new THREE.SphereGeometry(0.052, 9, 7), stringBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  function stringLights(a, b, sag, count) {
    const pts = wire(a, b, sag, count * 2);
    for (let i = 1; i < count; i++) {
      const p = pts[Math.min(pts.length - 1, Math.round((i / count) * (pts.length - 1)))];
      const bulb = new THREE.Mesh(stringBulbGeo, i % 4 === 0 ? new THREE.MeshBasicMaterial({ color: 0xff9b5a }) : stringBulbMat);
      bulb.position.set(p.x, p.y - 0.07, p.z); detail.add(bulb);
      if (i % 5 === 0) halo(detail, p.x, p.y - 0.07, p.z, 0.65, 0xffbb6e, 0.45);
    }
  }
  stringLights(V3(5.26, 3.3, -0.1), V3(6.4, 4.8, -5.0), 0.5, 14);
  stringLights(V3(-5.26, 3.3, -0.1), V3(-6.3, 4.8, -5.0), 0.5, 14);
  stringLights(V3(-6.3, 5.7, -5.0), V3(6.4, 5.0, -5.12), 0.6, 16);
  // palm trees
  function palm(x, z, h = 5.6, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); detail.add(g);
    const trunkMat = std(0x6d543b, { roughness: 0.95 });
    for (let i = 0; i < 5; i++) addCyl(g, (0.2 - i * 0.02) * 0.86, 0.2 - i * 0.02, h / 5 + 0.03, trunkMat, Math.sin(i * 0.4 + ry) * 0.12, (i + 0.5) * (h / 5), 0, { seg: 9, cast: true });
    const leafMat = std(0x235a39, { roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.5, 5), leafMat); leaf.scale.set(1, 1, 0.22);
      const pivot = new THREE.Group(); pivot.position.set(0, h - 0.15, 0); pivot.rotation.y = i * (PI / 4) + ry;
      leaf.rotation.z = -PI / 2 - 0.35 - (i % 2) * 0.2; leaf.position.set(1.2, 0, 0); leaf.castShadow = true; pivot.add(leaf); g.add(pivot);
    }
  }
  palm(-13.0, -4.35, 6.2, 0.3); palm(13.4, -4.3, 5.6, 1.1); palm(-6.8, -12.7, 6.6, 0.6); palm(7.2, -12.7, 5.9, 0.2);
  const staticRickshaw = makeRickshaw(); staticRickshaw.position.set(-9.6, -0.14, -10.4); staticRickshaw.rotation.y = PI; staticRickshaw.scale.setScalar(0.95); W.add(staticRickshaw);
  addCyl(detail, 0.02, 0.14, 0.42, std(0xe2652a, { roughness: 0.6 }), -5.0, 0.21, -0.85, { cast: true });
  addBox(detail, 0.26, 0.04, 0.26, std(0xe2652a, { roughness: 0.6 }), -5.0, 0.02, -0.85);

  // moving traffic
  const movingRickshaw = makeRickshaw(); movingRickshaw.position.set(16, -0.14, -7.05); movingRickshaw.rotation.y = PI; W.add(movingRickshaw);
  const movingCar = makeCar(); movingCar.position.set(-17, -0.14, -9.75); W.add(movingCar);
  function makeRickshaw() {
    const g = new THREE.Group(); const black = std(0x17181a, { roughness: 0.6, metalness: 0.25 }), yellow = std(0xd9a01f, { roughness: 0.55, metalness: 0.2 }), green = std(0x2e6b4a, { roughness: 0.55, metalness: 0.2 }), tyre = std(0x111214, { roughness: 0.9 });
    addBox(g, 1.5, 0.62, 1.04, black, -0.12, 0.66, 0, { cast: true });
    addBox(g, 1.42, 0.09, 1.12, yellow, -0.12, 1.34, 0, { cast: true });
    addBox(g, 0.09, 0.62, 1.04, black, -0.86, 0.92, 0, { cast: true });
    for (const s of [-1, 1]) { addBox(g, 1.42, 0.34, 0.06, black, -0.12, 1.0, s * 0.5, { cast: true }); addBox(g, 0.52, 0.5, 0.06, std(0x242629, { roughness: 0.4 }), 0.35, 1.08, s * 0.52, { receive: false }); }
    addBox(g, 0.58, 0.5, 0.82, green, 0.63, 0.7, 0, { cast: true }); addBox(g, 0.3, 0.2, 0.7, green, 0.9, 0.86, 0, { rz: -0.2, cast: true }); addBox(g, 0.3, 0.34, 0.8, yellow, 0.98, 0.52, 0, { rz: 0.25, cast: true });
    addCyl(g, 0.28, 0.28, 0.11, tyre, 0.82, 0.28, 0, { rx: PI / 2, seg: 16, cast: true });
    addCyl(g, 0.25, 0.25, 0.12, tyre, -0.62, 0.26, 0.52, { rx: PI / 2, seg: 16 }); addCyl(g, 0.25, 0.25, 0.12, tyre, -0.62, 0.26, -0.52, { rx: PI / 2, seg: 16 });
    addBox(g, 0.05, 0.05, 0.82, matSteelDark, 0.54, 1.22, 0);
    addSphere(g, 0.09, std(0xfff0c0, { roughness: 0.2, emissive: 0xffdd90, emissiveIntensity: 0.5 }), 1.1, 0.74, 0, { seg: 10, rings: 7 });
    addBox(g, 0.04, 0.1, 0.16, std(0xff3b2a, { roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -0.89, 0.72, 0.36, { receive: false });
    addBox(g, 0.04, 0.1, 0.16, std(0xff3b2a, { roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -0.89, 0.72, -0.36, { receive: false });
    return g;
  }
  function makeCar() {
    const g = new THREE.Group(); const white = std(0xdfe1e2, { roughness: 0.35, metalness: 0.35 }), glass = std(0x1b2a38, { roughness: 0.15, metalness: 0.5 }), tyre = std(0x111214, { roughness: 0.9 });
    addBox(g, 3.5, 0.56, 1.52, white, 0, 0.56, 0, { cast: true }); addBox(g, 1.9, 0.5, 1.38, white, -0.15, 1.02, 0, { cast: true }); addBox(g, 1.55, 0.34, 1.4, glass, -0.15, 1.06, 0, { receive: false });
    addBox(g, 0.04, 0.32, 1.2, glass, 0.78, 1.04, 0, { rz: 0.45, receive: false }); addBox(g, 0.04, 0.32, 1.2, glass, -1.08, 1.04, 0, { rz: -0.45, receive: false });
    for (const sx of [-1.1, 1.1]) for (const sz of [-0.7, 0.7]) addCyl(g, 0.3, 0.3, 0.18, tyre, sx, 0.3, sz, { rx: PI / 2, seg: 16, cast: true });
    addBox(g, 0.06, 0.12, 0.3, std(0xfff0c0, { emissive: 0xffdd90, emissiveIntensity: 0.6 }), 1.76, 0.64, 0.5, { receive: false });
    addBox(g, 0.06, 0.12, 0.3, std(0xfff0c0, { emissive: 0xffdd90, emissiveIntensity: 0.6 }), 1.76, 0.64, -0.5, { receive: false });
    addBox(g, 0.05, 0.11, 0.3, std(0xff3b2a, { emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -1.76, 0.64, 0.5, { receive: false });
    addBox(g, 0.05, 0.11, 0.3, std(0xff3b2a, { emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -1.76, 0.64, -0.5, { receive: false });
    return g;
  }

  // ================================================================ static batching
  // Everything that never moves is merged per material, so the detailed shop and street
  // use far fewer draw calls on a phone. Dynamic props (food, fans, vehicles, door) stay separate.
  [stack, boardParcel, flame, ...tawaBuns, ...tawaEggs.map((e) => e.grp), ...steam, ...fans, ...foodProps, movingRickshaw, movingCar, entranceDoor]
    .forEach((o) => { if (o) o.traverse((c) => { c.userData.dynamic = true; }); });
  function mergeStatic(root) {
    root.updateMatrixWorld(true);
    const buckets = new Map(), remove = [];
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      if (o.userData.dynamic || o.userData.interact || !o.visible || Array.isArray(o.material)) return;
      let p = o.parent, skip = false; while (p && p !== root) { if (p.userData.dynamic) { skip = true; break; } p = p.parent; }
      if (skip) return;
      const m = o.material;
      const key = [m.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder].join('|');
      let b = buckets.get(key);
      if (!b) { b = { mat: m, geos: [], cast: o.castShadow, recv: o.receiveShadow, order: o.renderOrder }; buckets.set(key, b); }
      const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); b.geos.push(g); remove.push(o);
    });
    for (const o of remove) if (o.parent) o.parent.remove(o);
    for (const b of buckets.values()) {
      let merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.renderOrder = b.order; mesh.frustumCulled = false;
      root.add(mesh);
      if (b.geos.length > 1) for (const g of b.geos) g.dispose();
    }
  }
  mergeStatic(W);

  // ================================================================ station hit boxes
  const raycastTargets = [];
  for (const [id, s] of Object.entries(STATIONS)) {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(...s.size), new THREE.MeshBasicMaterial());
    hit.position.copy(s.pos); hit.visible = false; hit.userData.interact = id;
    W.add(hit); raycastTargets.push(hit);
  }

  // ================================================================ first-person hands + held items
  const held = (() => {
    const group = new THREE.Group(); const state = { name: null, hold: 0 };
    function arm(side) {
      const g = createFpArm(side, { sleeve: 0xe9dfcc, skin: 0xa96f48 });
      g.position.set(side * 0.355, -0.47, -0.15); g.rotation.set(-1.02, 0, side * 0.22);
      return { g, hand: g };
    }
    const aL = arm(-1), aR = arm(1); group.add(aL.g, aR.g);
    const parcelG = new THREE.Group();
    const par = new THREE.Mesh(parcelGeo, matPaper); par.rotation.z = -0.15; parcelG.add(par);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.055, 12), matPaper); tw.position.set(0.016, 0.135, 0); tw.rotation.z = -0.15; parcelG.add(tw);
    parcelG.scale.setScalar(0.62); parcelG.position.set(0.252, -0.238, -0.548); parcelG.visible = false; group.add(parcelG);
    const eggsG = new THREE.Group();
    for (const [dx, dy] of [[-0.045, 0.0], [0.04, 0.03]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 9), eggDecoMat); e.scale.set(1, 1.28, 1); e.position.set(dx, dy, 0); eggsG.add(e); }
    eggsG.scale.setScalar(0.8); eggsG.position.set(0.245, -0.226, -0.532); eggsG.visible = false; group.add(eggsG);
    const bunsG = new THREE.Group();
    for (const dx of [-0.055, 0.055]) { const b = new THREE.Mesh(bunGeo, std(0xe2a858, { roughness: 0.8 })); b.scale.setScalar(0.78); b.position.set(dx, 0, 0); b.rotation.z = dx > 0 ? 0.4 : -0.4; bunsG.add(b); }
    bunsG.scale.setScalar(0.8); bunsG.position.set(0.245, -0.226, -0.532); bunsG.visible = false; group.add(bunsG);
    const items = { parcel: parcelG, eggs: eggsG, bun: bunsG };
    const bases = { parcel: parcelG.position.clone(), eggs: eggsG.position.clone(), bun: bunsG.position.clone() };
    const baseArm = { l: aL.g.position.clone(), r: aR.g.position.clone() };
    return {
      group,
      show(name) { state.name = name || null; for (const k of Object.keys(items)) items[k].visible = state.name === k; },
      update(dt, time, holding) {
        state.hold += ((holding ? 1 : 0) - state.hold) * Math.min(1, dt * 10);
        const bob = Math.sin(time * 1.8) * 0.004;
        aL.g.position.y = baseArm.l.y + bob - state.hold * 0.025; aR.g.position.y = baseArm.r.y - bob - state.hold * 0.02;
        aL.g.position.z = baseArm.l.z - state.hold * 0.03; aR.g.position.z = baseArm.r.z - state.hold * 0.06;
        for (const k of Object.keys(items)) {
          if (!items[k].visible) continue;
          items[k].position.y = bases[k].y + bob * 1.5 - state.hold * 0.03; items[k].position.z = bases[k].z - state.hold * 0.025;
        }
      },
    };
  })();

  // ================================================================ walkable space + state + API
  const blockBoxes = tables.map((t) => ({ x0: t.x - 0.77, x1: t.x + 0.77, z0: t.z - 0.47, z1: t.z + 0.47 }));
  blockBoxes.push({ x0: 0.65, x1: 1.6, z0: 6.0, z1: 7.15 }); // Coca-Cola fridge + crate
  function canStand(x, z) {
    const kitchen = x >= -3.15 && x <= 0.98 && z >= 1.08 && z <= 2.92;
    const dining = x >= 0.92 && x <= 5.06 && z >= 1.08 && z <= 8.85;
    if (!kitchen && !dining) return false;
    for (const b of blockBoxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false;
    return true;
  }

  let cooking = false;
  const api = {
    raycastTargets, held, sun, seats, tables, STOOL_TOP,
    canStand, blockBoxes,
    setShadowSize(res) {
      if (sun.shadow.mapSize.x !== res) { sun.shadow.mapSize.set(res, res); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    },
    intro: { pos: V3(2.4, 2.15, -8.9), look: V3(-0.7, 2.85, 0.0) },
    setCooking(v) { cooking = !!v; },
    setTableFood(i, v) { if (foodProps[i]) foodProps[i].visible = !!v; },
    setBunOnTawa(v) { for (const m of tawaBuns) m.visible = !!v; },
    setBunVisual(p, mode) {
      const u = Math.max(0, Math.min(1, (p - 0.08) / 0.68));
      for (const m of tawaBuns) { if (mode === 'burnt') m.material.color.copy(bunBurntColor); else if (mode === 'raw') m.material.color.copy(bunRawColor); else m.material.color.copy(bunRawColor).lerp(bunToastColor, u); }
    },
    hideTawaBuns() { for (const m of tawaBuns) m.visible = false; },
    setEggsOnTawa(n) { tawaEggs.forEach((e, i) => { e.grp.visible = i < n; }); },
    setEggVisual(p, n, mode) {
      tawaEggs.forEach((e, i) => {
        if (i >= n) return;
        const u = Math.max(0, Math.min(1, (p - 0.12) / 0.6));
        if (mode === 'burnt') { e.whiteMat.color.set(0x3a2412); e.yolkMat.color.set(0x2a1a0c); e.whiteMat.opacity = 0.95; }
        else { e.whiteMat.color.set(0xf0eef2).lerp(new THREE.Color(0xfffbf2), u); e.whiteMat.opacity = 0.58 + u * 0.4; e.yolkMat.color.set(0xf7b52a).lerp(new THREE.Color(0xf29b16), u); }
        const sc = 0.86 + u * 0.15; e.white.scale.set(sc, 1, sc); e.yolk.scale.set(1 + u * 0.08, 0.48, 1 + u * 0.08);
      });
    },
    hideTawaEggs() { for (const e of tawaEggs) e.grp.visible = false; },
    setLayer(name, v) { if (layer[name]) layer[name].visible = !!v; },
    setEggsOnStack(v, n) { layer.eggSingle.visible = !!v && n === 1; layer.eggDouble.visible = !!v && n > 1; },
    setTopBun(v) { layer.top.visible = !!v; },
    setWrapped(v, wrapped) { stack.visible = !wrapped; boardParcel.visible = !!wrapped; },
    setParcelOnBoard(v) { boardParcel.visible = !!v; },
    clearBoard() { for (const k of ['onion', 'ketchup', 'chutney', 'masala', 'cheese', 'eggSingle', 'eggDouble', 'top']) layer[k].visible = false; layer.stack.visible = true; boardParcel.visible = false; },
    resetAll() { for (const m of tawaBuns) m.visible = false; for (const e of tawaEggs) e.grp.visible = false; this.clearBoard(); cooking = false; },
    applyQuality(tier) {
      extraLights.forEach((l) => { l.visible = !!tier.extraLights; });
      detail.visible = tier.detail !== false;
      starMat.opacity = (tier.stars ?? 1) * 0.85; stars.visible = starMat.opacity > 0.01;
      sun.castShadow = tier.shadow > 0;
    },
    update(dt, time) {
      movingRickshaw.position.x -= dt * 5.6; if (movingRickshaw.position.x < -21) movingRickshaw.position.x = 21;
      movingRickshaw.position.y = -0.14 + Math.sin(time * 18 + movingRickshaw.position.x * 0.5) * 0.006;
      movingCar.position.x += dt * 7.2; if (movingCar.position.x > 22) movingCar.position.x = -22;
      movingCar.position.y = -0.14 + Math.sin(time * 13 + movingCar.position.x) * 0.004;
      for (const f of fans) f.userData.blades.rotation.y += dt * f.userData.speed;
      for (const s of steam) {
        const u = s.userData;
        if (cooking) {
          u.life += dt * u.speed; if (u.life > 1) { u.life -= 1; u.ox = (Math.random() - 0.5) * 0.42; u.oz = (Math.random() - 0.5) * 0.34; }
          s.position.set(TAWA_X + u.ox + Math.sin(time * 2 + u.life * 5) * 0.05, TAWA_Y + 0.1 + u.life * 0.72, TZ - 0.05 + u.oz);
          const k = Math.sin(Math.min(1, u.life) * PI); s.material.opacity = k * 0.5; s.scale.setScalar(0.22 + u.life * 0.5);
        } else s.material.opacity += (0 - s.material.opacity) * Math.min(1, dt * 5);
      }
      const fl = 0.96 + Math.sin(time * 12.3) * 0.025 + Math.sin(time * 31.7) * 0.015;
      pKitchen.intensity = 34 * fl; pDinA.intensity = 30 * (0.97 + Math.sin(time * 3.1) * 0.03); pDinB.intensity = 30 * (0.97 + Math.sin(time * 2.7 + 1) * 0.03);
      pTawa.intensity = 2.4 + Math.sin(time * 19) * 0.35; flame.scale.setScalar(0.96 + Math.sin(time * 16) * 0.04);
    },
  };
  return api;
}
