// Karachi roadside Anda Burger shop: procedural Three.js world, no external models or textures.
import * as THREE from 'three';

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const STATIONS = {
  bun: { pos: V3(-1.95, 1.04, 0.62), size: [0.8, 0.32, 0.42] },
  egg: { pos: V3(-1.15, 1.0, 0.62), size: [0.62, 0.26, 0.38] },
  tawa: { pos: V3(-0.15, 0.98, 0.6), size: [0.96, 0.26, 0.82] },
  prep: { pos: V3(1.48, 1.04, 0.6), size: [1.7, 0.28, 0.5] },
};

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
  W.name = 'anda-burger-world';
  scene.add(W);

  // ------------------------------------------------------------------ textures
  const floorTex = tex(512, 512, (g, w, h) => {
    const r = rnd(11);
    g.fillStyle = '#9d8b72'; g.fillRect(0, 0, w, h);
    const chips = ['#a84a3d', '#3d7461', '#c79a3e', '#5e5954', '#ece2cf', '#7a3f38'];
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? '#e6d6b7' : '#dfcdae';
      g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      for (let k = 0; k < 26; k++) {
        g.fillStyle = chips[Math.floor(r() * chips.length)];
        g.globalAlpha = 0.75;
        const x = i * s + 8 + r() * (s - 16), y = j * s + 8 + r() * (s - 16), a = r() * 6;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + r() * 8, y + r() * 6 - 3); g.lineTo(x + r() * 8 - 4, y + 5 + r() * 6); g.closePath(); g.fill();
        g.globalAlpha = 1;
      }
    }
  }, [3.6, 2.3]);

  const paverTex = tex(256, 256, (g, w, h) => {
    const r = rnd(5);
    g.fillStyle = '#5d4a43'; g.fillRect(0, 0, w, h);
    const cols = 4, rows = 6, cw = w / cols, rh = h / rows;
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
      const off = j % 2 ? cw / 2 : 0;
      const t = r();
      g.fillStyle = t < 0.45 ? '#9f5448' : t < 0.8 ? '#8f4a42' : '#b16051';
      g.fillRect(i * cw + off + 2, j * rh + 2, cw - 4, rh - 4);
      g.fillStyle = 'rgba(0,0,0,.08)';
      g.fillRect(i * cw + off + 2, j * rh + rh - 7, cw - 4, 5);
    }
  }, [12, 2.3]);

  const asphaltTex = tex(256, 256, (g, w, h) => {
    const r = rnd(8);
    g.fillStyle = '#24272d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const v = Math.floor(28 + r() * 42);
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    g.strokeStyle = 'rgba(10,10,12,.5)'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += r() * 40 - 20; y += r() * 40 - 20; g.lineTo(x, y); }
      g.stroke();
    }
  }, [9, 2]);

  const plasterTex = tex(256, 256, (g, w, h) => {
    const r = rnd(21);
    g.fillStyle = '#d3bd99'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(94,74,52,.08)' : 'rgba(255,244,220,.1)';
      g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 42, 6 + r() * 26, r() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(80,62,44,.08)'; g.fillRect(r() * w, 0, 4 + r() * 10, h); }
  }, [2, 1.4]);

  const brickTex = tex(256, 256, (g, w, h) => {
    const r = rnd(31);
    g.fillStyle = '#6f6153'; g.fillRect(0, 0, w, h);
    const rows = 8, bh = h / rows, bw = w / 4;
    for (let j = 0; j < rows; j++) for (let i = -1; i < 5; i++) {
      const off = j % 2 ? bw / 2 : 0, t = r();
      g.fillStyle = t < 0.4 ? '#954735' : t < 0.75 ? '#84402f' : '#a1553f';
      g.fillRect(i * bw + off + 2, j * bh + 2, bw - 4, bh - 4);
    }
  }, [2, 2]);

  const shutterTex = tex(128, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#8e8478'); gr.addColorStop(1, '#6e665c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 14) {
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 3);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + 3, w, 2);
    }
    const r = rnd(3);
    for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(60,40,25,.16)'; g.fillRect(r() * w, r() * h, 6 + r() * 20, 10 + r() * 40); }
  }, [1, 1.6]);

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
    g.fillStyle = '#f6eddc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b72a20'; g.fillRect(0, 34, w, 20); g.fillRect(0, h - 52, w, 20);
    g.fillStyle = '#e2a02d'; g.fillRect(0, 58, w, 6); g.fillRect(0, h - 62, w, 6);
    g.fillStyle = '#f6eddc'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
    g.fillStyle = '#b72a20'; g.beginPath(); g.arc(w / 2, h / 2, 40, 0, 7); g.fill();
    g.fillStyle = '#fff3d6'; g.font = '900 34px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('AB', w / 2, h / 2 + 2);
    g.font = '700 12px "Trebuchet MS", sans-serif'; g.fillStyle = '#b72a20';
    g.fillText('KARACHI', w / 2, h / 2 + 58); g.fillText('KARACHI', w / 2, h / 2 - 58);
  }, [2, 1]);

  const signMainTex = tex(1024, 180, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ad2b20'); gr.addColorStop(1, '#741713');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f6d489'; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
    g.strokeStyle = 'rgba(255,225,160,.35)'; g.lineWidth = 2; g.strokeRect(17, 17, w - 34, h - 34);
    // egg logo
    g.fillStyle = '#fff3d9'; g.beginPath(); g.ellipse(92, 90, 60, 52, 0.25, 0, 7); g.fill();
    g.fillStyle = '#f3a51f'; g.beginPath(); g.arc(93, 89, 27, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(84, 79, 8, 0, 7); g.fill();
    g.fillStyle = '#ffe6a8'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = '900 64px "Arial Black", Impact, sans-serif'; g.fillText('ANDA BURGER', 172, 92);
    g.fillStyle = '#ffcf6b'; g.font = '700 24px "Trebuchet MS", sans-serif';
    g.fillText('P O I N T   •   K A R A C H I   K A   A S L I   Z A I Q A', 176, 138);
    g.fillStyle = '#fff1cf'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 50px "Noto Nastaliq Urdu", serif'; g.fillText('انڈا برگر پوائنٹ', 862, 92);
  });

  const posterTex = tex(256, 384, (g, w, h) => {
    g.fillStyle = '#f4e5c6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a3231a'; g.fillRect(0, 0, w, 74);
    g.fillStyle = '#ffe6a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 30px "Arial Black", Impact, sans-serif'; g.fillText('AJ KA MENU', w / 2, 38);
    // little burger drawing
    g.fillStyle = '#d99a45'; g.beginPath(); g.ellipse(w / 2, 108, 52, 24, 0, PI, 0); g.fill();
    g.fillStyle = '#8b3a1e'; g.fillRect(w / 2 - 54, 110, 108, 10);
    g.fillStyle = '#fff7e8'; g.beginPath(); g.ellipse(w / 2, 126, 52, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#f2a51c'; g.beginPath(); g.arc(w / 2, 125, 15, 0, 7); g.fill();
    g.fillStyle = '#4d7d31'; g.fillRect(w / 2 - 50, 133, 100, 6);
    g.fillStyle = '#d99a45'; g.beginPath(); g.ellipse(w / 2, 138, 52, 16, 0, 0, PI); g.fill();
    const rows = [['ANDA BURGER', 'Rs 120'], ['DOUBLE ANDA', 'Rs 180'], ['CHEESE ANDA', 'Rs 220']];
    rows.forEach((r, i) => {
      const y = 204 + i * 46;
      g.fillStyle = '#2a1a0e'; g.textAlign = 'left'; g.font = '900 21px "Trebuchet MS", sans-serif'; g.fillText(r[0], 22, y);
      g.fillStyle = '#a3231a'; g.textAlign = 'right'; g.font = '900 24px "Trebuchet MS", sans-serif'; g.fillText(r[1], w - 20, y);
      g.strokeStyle = 'rgba(70,45,20,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, y + 21); g.lineTo(w - 20, y + 21); g.stroke();
    });
    g.fillStyle = '#2c5a43'; g.textAlign = 'center'; g.font = '700 26px "Noto Nastaliq Urdu", serif';
    g.fillText('گرم • تازہ • حلال', w / 2, 356);
  });

  const menuTex = tex(512, 640, (g, w, h) => {
    g.fillStyle = '#14382d'; g.fillRect(0, 0, w, h);
    const r = rnd(44);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.025})`; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 40, 3 + r() * 10, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = '#f1d9a6'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeStyle = 'rgba(241,217,166,.4)'; g.lineWidth = 2; g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = '#ffd77e'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '900 46px "Arial Black", Impact, sans-serif';
    g.fillText('AAJ KA MENU', 44, 78);
    g.textAlign = 'right'; g.font = '700 42px "Noto Nastaliq Urdu", serif'; g.fillStyle = '#fff0ca';
    g.fillText('آج کا مینو', w - 44, 80);
    g.strokeStyle = '#f1d9a6'; g.lineWidth = 3; g.beginPath(); g.moveTo(44, 122); g.lineTo(w - 44, 122); g.stroke();
    const rows = [['ANDA BURGER', 'Rs 120', 'انڈا برگر', 'Anda + bun + pyaz + sauces'], ['DOUBLE ANDA', 'Rs 180', 'ڈبل انڈا برگر', 'Do anday, double maza'], ['CHEESE ANDA', 'Rs 220', 'چیز انڈا برگر', 'Anda + cheese slice']];
    rows.forEach((row, i) => {
      const y = 196 + i * 124;
      g.fillStyle = '#fff7e6'; g.textAlign = 'left'; g.font = '900 33px "Trebuchet MS", sans-serif'; g.fillText(row[0], 44, y);
      g.fillStyle = '#ffc85c'; g.textAlign = 'right'; g.font = '900 36px "Trebuchet MS", sans-serif'; g.fillText(row[1], w - 44, y);
      g.fillStyle = '#e9c98f'; g.textAlign = 'left'; g.font = '600 22px "Trebuchet MS", sans-serif'; g.fillText(row[3], 46, y + 32);
      g.fillStyle = '#ffe8b8'; g.textAlign = 'right'; g.font = '700 27px "Noto Nastaliq Urdu", serif'; g.fillText(row[2], w - 46, y + 34);
      if (i < 2) { g.strokeStyle = 'rgba(241,217,166,.35)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(44, y + 68); g.lineTo(w - 44, y + 68); g.stroke(); g.setLineDash([]); }
    });
    g.fillStyle = '#7fe0ac'; g.textAlign = 'center'; g.font = '800 28px "Trebuchet MS", sans-serif';
    g.fillText('GARAM  •  TAAZA  •  100% HALAL', w / 2, h - 70);
    g.fillStyle = '#f1d9a6'; g.font = '600 22px "Trebuchet MS", sans-serif';
    g.fillText('Anda Burger Point  •  Karachi', w / 2, h - 36);
  });

  const awningTex = tex(512, 128, (g, w, h) => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? '#e9dcc2' : '#a62a22';
      g.fillRect(i * (w / 16), 0, w / 16 + 1, h);
    }
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.3)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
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
    // ground floor shops
    g.fillStyle = '#1b1d24'; g.fillRect(0, h - 128, w, 128);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i % 2 ? '#4a4138' : '#3c3a3f';
      g.fillRect(8 + i * 84, h - 110, 72, 94);
      g.fillStyle = 'rgba(0,0,0,.35)';
      for (let y = h - 108; y < h - 18; y += 10) g.fillRect(8 + i * 84, y, 72, 2);
    }
    g.fillStyle = '#171a20'; g.fillRect(0, h - 132, w, 8);
    // upper floors
    const floors = 5, fh = (h - 132) / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(0, y0 + fh - 5, w, 5);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y0 + fh - 9, w, 4);
      for (let c = 0; c < 4; c++) {
        const x = 16 + c * 60, y = y0 + 22, ww = 42, wh = fh - 52;
        const lit = r() < 0.42;
        g.fillStyle = '#10131b'; g.fillRect(x - 4, y - 4, ww + 8, wh + 8);
        g.fillStyle = lit ? (r() < 0.7 ? '#ffcf7d' : '#bfe3ff') : '#1c2636';
        g.fillRect(x, y, ww, wh);
        if (lit) {
          g.fillStyle = 'rgba(120,60,20,.35)';
          if (r() < 0.5) g.fillRect(x + 4, y + wh * 0.55, ww * 0.4, wh * 0.45);
          if (r() < 0.35) g.fillRect(x + ww * 0.5, y, 4, wh);
        } else {
          g.fillStyle = 'rgba(120,150,190,.12)'; g.beginPath(); g.moveTo(x, y + wh); g.lineTo(x + ww * 0.5, y); g.lineTo(x + ww * 0.75, y); g.lineTo(x + ww * 0.25, y + wh); g.fill();
        }
        g.fillStyle = '#0e1117'; g.fillRect(x + ww / 2 - 1, y, 2, wh);
        // AC box
        if (r() < 0.3) { g.fillStyle = '#9a9b9c'; g.fillRect(x + 8, y + wh + 6, 26, 14); }
      }
    }
  }));

  const fridgeTex = tex(256, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(1, '#2f8bb8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let s = 0; s < 3; s++) {
      const y = 34 + s * 118;
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(10, y + 86, w - 20, 6);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = ['#e33d2e', '#f5b82e', '#2f9a4d', '#f5f5f5', '#7a3db8', '#ef7f24'][(i + s * 2) % 6];
        g.fillRect(18 + i * 38, y + 22, 22, 64);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(18 + i * 38, y + 44, 22, 12);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(110, 0); g.lineTo(30, h); g.lineTo(0, h); g.fill();
  });

  // ------------------------------------------------------------------ materials
  const matFloor = std(0xffffff, { map: floorTex, roughness: 0.5 });
  const matPaver = std(0xffffff, { map: paverTex, roughness: 0.92 });
  const matAsphalt = std(0xffffff, { map: asphaltTex, roughness: 0.95 });
  const matPlaster = std(0xffffff, { map: plasterTex, roughness: 0.95 });
  const matBrick = std(0xffffff, { map: brickTex, roughness: 0.95 });
  const matShutter = std(0xffffff, { map: shutterTex, roughness: 0.7, metalness: 0.25 });
  const matWood = std(0xffffff, { map: woodTex, roughness: 0.8 });
  const matWoodDark = std(0x6d4528, { roughness: 0.8 });
  const matSteel = std(0xb4bbc2, { roughness: 0.35, metalness: 0.75 });
  const matSteelDark = std(0x4a4f56, { roughness: 0.45, metalness: 0.65 });
  const matIron = std(0x1b1d20, { roughness: 0.5, metalness: 0.55 });
  const matTawa = std(0x232427, { roughness: 0.42, metalness: 0.7 });
  const matGreen = std(0x1d5340, { roughness: 0.85 });
  const matCream = std(0xe9dcc2, { roughness: 0.9 });
  const matConcrete = std(0x8c867d, { roughness: 0.95 });
  const matDark = std(0x101217, { roughness: 0.95 });
  const matWoodLight = std(0xe0b780, { map: woodTex, roughness: 0.72 });
  const matBun = std(0xdf9d4d, { roughness: 0.78 });
  const matBunSesame = std(0xd9963f, { roughness: 0.82 });
  const matBunBase = std(0xe7b46a, { roughness: 0.85 });
  const matOnion = std(0xf2e8dc, { roughness: 0.75 });
  const matKetchup = std(0xc2241a, { roughness: 0.25 });
  const matChutney = std(0x4e7d2c, { roughness: 0.35 });
  const matMasala = std(0x9a5a22, { roughness: 0.95 });
  const matCheese = std(0xf5b52c, { roughness: 0.55 });
  const matEggWhite = std(0xfffaf0, { roughness: 0.4 });
  const matYolk = std(0xf5a81c, { roughness: 0.35 });
  const matPaper = std(0xffffff, { map: paperTex, roughness: 0.75 });

  // ------------------------------------------------------------------ sky + lights
  const sky = new THREE.Mesh(new THREE.SphereGeometry(82, 32, 18), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);

  const starR = rnd(77);
  const starPos = [];
  for (let i = 0; i < 320; i++) {
    const a = starR() * PI * 2, e = 0.12 + starR() * 1.3, R = 76;
    starPos.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff2d0, size: 0.3, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const moon = addSphere(scene, 2.1, new THREE.MeshBasicMaterial({ color: 0xfff0cd, fog: false }), -27, 27, -52, { receive: false });
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffe6b0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  moonHalo.position.copy(moon.position); moonHalo.scale.set(16, 16, 1); scene.add(moonHalo);

  const hemi = new THREE.HemisphereLight(0x94a8ff, 0x4a2e22, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffa463, 1.55);
  sun.position.set(-9, 11, -10);
  sun.target.position.set(0, 0.5, -0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9; sun.shadow.camera.right = 9; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -6;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);

  const pShop = new THREE.PointLight(0xffb45c, 36, 9, 2); pShop.position.set(-0.35, 2.5, 0.55); W.add(pShop);
  const pShop2 = new THREE.PointLight(0xffb45c, 16, 7, 2); pShop2.position.set(1.5, 2.45, 0.65); W.add(pShop2);
  const pChai = new THREE.PointLight(0xffa54d, 20, 7.5, 2); pChai.position.set(-6.5, 2.15, -0.4); W.add(pChai);
  const pStreet = new THREE.PointLight(0xff9f48, 62, 20, 2); pStreet.position.set(4.7, 4.98, -6.2); W.add(pStreet);
  const pTawa = new THREE.PointLight(0xff7b2a, 2.4, 1.8, 2); pTawa.position.set(-0.15, 1.16, 0.6); W.add(pTawa);
  const extraLights = [pShop2, pChai];

  function halo(parent, x, y, z, scale, color = 0xffc87a, op = 0.55) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.set(x, y, z); s.scale.set(scale, scale, 1); parent.add(s);
    return s;
  }

  // ------------------------------------------------------------------ shop shell
  const shop = new THREE.Group(); W.add(shop);
  addPlane(shop, 6.6, 4.2, matFloor, 0, 0.004, 1.72, { rx: -PI / 2, receive: true });
  // walls
  addBox(shop, 6.6, 3.35, 0.16, matPlaster, 0, 1.675, 3.43);
  addBox(shop, 0.16, 3.35, 3.75, matPlaster, -3.27, 1.675, 1.58);
  addBox(shop, 0.16, 3.35, 3.75, matPlaster, 3.27, 1.675, 1.58);
  // green wainscot + cream stripe
  addBox(shop, 6.34, 0.96, 0.03, matGreen, 0, 0.5, 3.335, { receive: false });
  addBox(shop, 6.34, 0.05, 0.04, matCream, 0, 1.0, 3.33, { receive: false });
  addBox(shop, 0.03, 0.96, 3.5, matGreen, -3.175, 0.5, 1.6, { receive: false });
  addBox(shop, 0.03, 0.96, 3.5, matGreen, 3.175, 0.5, 1.6, { receive: false });
  // roof
  addBox(shop, 6.95, 0.16, 4.35, std(0x241f1c, { roughness: 0.9 }), 0, 3.33, 1.68);
  addBox(shop, 6.6, 0.1, 0.14, matSteelDark, 0, 3.18, 1.7);
  for (const x of [-1.7, 0.2, 2.0]) addBox(shop, 0.1, 0.14, 3.7, matSteelDark, x, 3.16, 1.65, { receive: false });
  // front columns + beam
  for (const s of [-1, 1]) {
    addBox(shop, 0.28, 3.25, 0.28, matBrick, s * 3.06, 1.625, 0.0, { cast: true });
    addBox(shop, 0.38, 0.32, 0.38, matConcrete, s * 3.06, 0.16, 0.0);
    addBox(shop, 0.34, 0.12, 0.34, matSteelDark, s * 3.06, 2.98, 0.0);
    // side wall pilasters
    addBox(shop, 0.22, 3.3, 0.26, matBrick, s * 3.12, 1.65, 3.36, { cast: true });
  }
  addBox(shop, 6.65, 0.34, 0.32, matPlaster, 0, 3.06, 0.0, { cast: true });
  // sign board
  addBox(shop, 6.7, 1.16, 0.1, std(0x5e1411, { roughness: 0.7 }), 0, 3.76, -0.2);
  addPlane(shop, 6.5, 1.1, new THREE.MeshStandardMaterial({ map: signMainTex, emissive: 0xffffff, emissiveMap: signMainTex, emissiveIntensity: 0.72, roughness: 0.55 }), 0, 3.76, -0.26, { ry: PI });
  // small spotlights on sign
  for (const x of [-2.2, 0, 2.2]) addBox(shop, 0.28, 0.07, 0.16, matIron, x, 4.34, -0.34);
  // awning (sloped striped sheet)
  const awGeo = new THREE.BufferGeometry();
  awGeo.setAttribute('position', new THREE.Float32BufferAttribute([-3.32, 3.02, -0.1, 3.32, 3.02, -0.1, 3.32, 2.56, -2.18, -3.32, 2.56, -2.18], 3));
  awGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  awGeo.setIndex([0, 1, 2, 0, 2, 3]); awGeo.computeVertexNormals();
  const awMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.92, side: THREE.DoubleSide });
  const awning = new THREE.Mesh(awGeo, awMat); awning.castShadow = true; shop.add(awning);
  const valance = addBox(shop, 6.64, 0.22, 0.035, awMat, 0, 2.47, -2.16, { cast: true });
  valance.material = awMat;
  for (const s of [-1, 1]) {
    const rod = addCyl(shop, 0.022, 0.022, 2.2, matSteelDark, s * 3.14, 2.72, -1.05, { seg: 8, cast: true });
    rod.rotation.x = PI / 2 - 0.22;
  }
  // hanging bulbs inside + halos
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd18a });
  for (const [x, z] of [[-1.05, 0.52], [1.25, 0.62]]) {
    addCyl(shop, 0.006, 0.006, 0.62, matDark, x, 2.94, z, { seg: 6, receive: false });
    addCyl(shop, 0.04, 0.2, 0.13, matGreen, x, 2.66, z, { seg: 18, open: true, receive: false, cast: true });
    addSphere(shop, 0.055, bulbMat, x, 2.59, z, { receive: false, seg: 10, rings: 8 });
    halo(shop, x, 2.57, z, 0.85, 0xffc16e, 0.6);
  }

  // ------------------------------------------------------------------ front counter
  addBox(shop, 5.86, 1.0, 0.5, matWoodDark, 0, 0.5, 0.02, { cast: true });
  addBox(shop, 5.95, 0.07, 0.6, matSteel, 0, 1.055, 0.0, { cast: true });
  addBox(shop, 5.9, 0.08, 0.03, matSteelDark, 0, 1.0, -0.245, { receive: false });
  // counter front posters (face the street)
  const posterMat = new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.7 });
  addPlane(shop, 0.62, 0.84, posterMat, -1.55, 0.56, -0.236, { ry: PI });
  addPlane(shop, 0.62, 0.84, posterMat, -0.2, 0.56, -0.236, { ry: PI });
  const orderHereTex = signTex('ORDER HERE', '#1c3d31', '#ffe3a3', 'YAHAN BATAO', 512, 150, 'آرڈر یہاں');
  addPlane(shop, 1.15, 0.35, new THREE.MeshStandardMaterial({ map: orderHereTex, emissive: 0xffffff, emissiveMap: orderHereTex, emissiveIntensity: 0.35, roughness: 0.6 }), 1.2, 0.66, -0.238, { ry: PI });
  // small steel number/steam table on left: glass guard
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe8ee, transparent: true, opacity: 0.17, roughness: 0.08, metalness: 0.2, depthWrite: false });
  addBox(shop, 1.35, 0.4, 0.02, glassMat, -2.1, 1.29, -0.2, { receive: false });
  addBox(shop, 0.03, 0.5, 0.03, matSteel, -2.78, 1.28, -0.2); addBox(shop, 0.03, 0.5, 0.03, matSteel, -1.43, 1.28, -0.2);
  // counter props: bell, tissue box, bottles, tip jar
  addCyl(shop, 0.05, 0.065, 0.05, std(0xd6a83a, { roughness: 0.3, metalness: 0.8 }), 1.75, 1.115, -0.12);
  addSphere(shop, 0.036, std(0xe8bd4c, { roughness: 0.25, metalness: 0.85 }), 1.75, 1.15, -0.12);
  addBox(shop, 0.25, 0.13, 0.12, matCream, 2.35, 1.155, 0.04, { cast: true });
  addBox(shop, 0.1, 0.035, 0.06, matDark, 2.35, 1.235, 0.04, { receive: false });
  for (const [x, c, cap] of [[-2.42, 0xc2241a, 0xf2e4c8], [-2.28, 0x4e7d2c, 0xf2e4c8]]) {
    addCyl(shop, 0.034, 0.038, 0.2, std(c, { roughness: 0.35 }), x, 1.19, 0.06, { cast: true });
    addCyl(shop, 0.018, 0.024, 0.05, std(cap, { roughness: 0.6 }), x, 1.315, 0.06, { seg: 10 });
  }
  addCyl(shop, 0.075, 0.075, 0.16, new THREE.MeshStandardMaterial({ color: 0xe8dcc0, transparent: true, opacity: 0.42, roughness: 0.08 }), 2.58, 1.17, -0.05, { seg: 16 });

  // ------------------------------------------------------------------ prep counter
  addBox(shop, 4.95, 0.86, 0.56, matSteelDark, 0, 0.43, 0.62, { cast: true });
  addBox(shop, 5.0, 0.05, 0.62, matSteel, 0, 0.885, 0.62, { cast: true });
  addBox(shop, 4.95, 0.05, 0.02, matSteel, 0, 0.83, 0.335, { receive: false });
  const TOP = 0.91;

  // ------------------------------------------------------------------ bun station
  const BUN_X = -1.95, EGG_X = -1.15, TAWA_X = -0.15, PREP_X = 1.48, TZ = 0.62;
  addBox(shop, 0.76, 0.035, 0.5, matSteel, BUN_X, TOP + 0.018, TZ, { cast: true });
  addBox(shop, 0.8, 0.02, 0.54, matSteelDark, BUN_X, TOP + 0.004, TZ);
  for (const sx of [-0.17, 0.17]) {
    for (let i = 0; i < 4; i++) {
      const y = TOP + 0.036 + i * 0.076;
      addCyl(shop, 0.1, 0.09, 0.036, matBunBase, BUN_X + sx, y + 0.018, TZ, { seg: 18, cast: true });
      addSphere(shop, 0.104, matBunSesame, BUN_X + sx, y + 0.022, TZ, { sy: 0.62, seg: 18, rings: 10, cast: true });
    }
  }
  addBox(shop, 0.18, 0.025, 0.12, matCream, BUN_X + 0.3, TOP + 0.03, TZ - 0.16);

  // ------------------------------------------------------------------ egg crate
  addBox(shop, 0.54, 0.13, 0.38, matWoodDark, EGG_X, TOP + 0.066, TZ, { cast: true });
  addBox(shop, 0.5, 0.02, 0.34, std(0xcaa37a, { roughness: 0.95 }), EGG_X, TOP + 0.13, TZ);
  addBox(shop, 0.02, 0.035, 0.34, matWoodDark, EGG_X, TOP + 0.14, TZ);
  addBox(shop, 0.5, 0.035, 0.02, matWoodDark, EGG_X, TOP + 0.14, TZ);
  const eggDecoMat = std(0xf1dfc6, { roughness: 0.5 });
  for (const dx of [-0.17, 0, 0.17]) for (const dz of [-0.085, 0.085]) {
    addSphere(shop, 0.052, eggDecoMat, EGG_X + dx, TOP + 0.168, TZ + dz, { sy: 1.28, seg: 12, rings: 9, cast: true });
  }

  // ------------------------------------------------------------------ tawa station
  const TAWA_Y = 1.03;
  addBox(shop, 0.82, 0.075, 0.7, matBrick, TAWA_X, TOP + 0.04, TZ, { cast: true });
  addBox(shop, 0.72, 0.03, 0.6, matIron, TAWA_X, TOP + 0.092, TZ);
  // gas burner ring + flame glow
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7b1e });
  const flame = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 6, 40), flameMat);
  flame.rotation.x = PI / 2; flame.position.set(TAWA_X, TOP + 0.112, TZ); shop.add(flame);
  const tawaDisc = addCyl(shop, 0.47, 0.45, 0.065, matTawa, TAWA_X, TAWA_Y - 0.032, TZ, { seg: 44, cast: true });
  const tawaTopTex = tex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#37383c'); gr.addColorStop(0.7, '#25262a'); gr.addColorStop(1, '#18191c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,180,90,.06)';
    for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(40 + Math.random() * 176, 40 + Math.random() * 176, 2 + Math.random() * 16, 0, 7); g.fill(); }
  });
  const tawaFace = new THREE.Mesh(new THREE.CircleGeometry(0.445, 44), std(0xffffff, { map: tawaTopTex, roughness: 0.38, metalness: 0.65 }));
  tawaFace.rotation.x = -PI / 2; tawaFace.position.set(TAWA_X, TAWA_Y + 0.002, TZ); tawaFace.receiveShadow = true; shop.add(tawaFace);
  const tawaRim = new THREE.Mesh(new THREE.TorusGeometry(0.462, 0.019, 8, 48), matSteelDark);
  tawaRim.rotation.x = PI / 2; tawaRim.position.set(TAWA_X, TAWA_Y, TZ); tawaRim.castShadow = true; shop.add(tawaRim);
  for (const s of [-1, 1]) addBox(shop, 0.13, 0.035, 0.07, matIron, TAWA_X + s * 0.525, TAWA_Y - 0.02, TZ, { cast: true });

  // bun halves on the tawa (hidden until step 1 is done)
  const bunGeo = new THREE.SphereGeometry(0.108, 22, 12, 0, PI * 2, 0, PI / 2);
  bunGeo.scale(1, 0.68, 1);
  const bunRawColor = new THREE.Color(0xf2d9ae);
  const bunToastColor = new THREE.Color(0xc0772c);
  const bunBurntColor = new THREE.Color(0x34200f);
  const tawaBuns = [-1, 1].map((s) => {
    const m = new THREE.Mesh(bunGeo, std(0xf2d9ae, { roughness: 0.82 }));
    m.position.set(TAWA_X + s * 0.175, TAWA_Y + 0.004, TZ + 0.15);
    m.castShadow = true; m.visible = false; shop.add(m); return m;
  });

  // eggs on the tawa (hidden until taken from the crate)
  const tawaEggs = [0, 1].map((i) => {
    const grp = new THREE.Group();
    grp.position.set(TAWA_X - 0.02 + (i === 0 ? -0.17 : 0.15), TAWA_Y + 0.012, TZ - 0.15 + (i === 0 ? 0.01 : -0.03));
    const whiteMat = std(0xfffaf0, { roughness: 0.35, transparent: true, opacity: 0.62 });
    const white = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.108, 0.014, 24), whiteMat);
    white.castShadow = true; grp.add(white);
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), std(0xf5a81c, { roughness: 0.32 }).clone());
    yolk.scale.set(1, 0.48, 1); yolk.position.set(0.006, 0.012, -0.004); grp.add(yolk);
    grp.visible = false; shop.add(grp);
    return { grp, white, yolk, whiteMat, yolkMat: yolk.material };
  });

  // steam puffs over the tawa
  const steam = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: 0xfff5e4, transparent: true, opacity: 0, depthWrite: false }));
    s.position.set(TAWA_X + (i - 2) * 0.14, TAWA_Y + 0.15, TZ - 0.05);
    s.scale.set(0.3, 0.3, 1); s.userData = { life: Math.random(), speed: 0.45 + Math.random() * 0.3, ox: (i - 2) * 0.13, oz: (Math.random() - 0.5) * 0.3 };
    shop.add(s); steam.push(s);
  }

  // ------------------------------------------------------------------ prep + assembly board
  const BOARD_X = 1.5, BOARD_Z = 0.6, BOARD_Y = 0.958;
  addBox(shop, 1.66, 0.035, 0.52, matWoodLight, PREP_X, TOP + 0.018, 0.61, { cast: true });
  addCyl(shop, 0.205, 0.205, 0.012, matSteel, BOARD_X, BOARD_Y - 0.006, BOARD_Z, { seg: 28, cast: true });
  const stack = new THREE.Group(); stack.position.set(BOARD_X, BOARD_Y, BOARD_Z); shop.add(stack);
  const layer = {};
  layer.bottom = addCyl(stack, 0.112, 0.102, 0.045, matBunBase, 0, 0.0225, 0, { seg: 20, cast: true });
  // onion bits (instanced)
  {
    const geo = new THREE.BoxGeometry(0.032, 0.013, 0.022);
    const inst = new THREE.InstancedMesh(geo, matOnion, 18);
    const rr = rnd(92), d = new THREE.Object3D();
    for (let i = 0; i < 18; i++) {
      const a = rr() * PI * 2, rad = rr() * 0.082;
      d.position.set(Math.cos(a) * rad, 0.052 + rr() * 0.008, Math.sin(a) * rad);
      d.rotation.set(rr() * 0.5, rr() * 3, rr() * 0.5); d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
    }
    inst.castShadow = true; inst.visible = false; stack.add(inst); layer.onion = inst;
  }
  layer.ketchup = addCyl(stack, 0.097, 0.1, 0.01, matKetchup, 0, 0.057, 0, { seg: 22 });
  layer.ketchup.visible = false;
  {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 7, 22), matChutney);
    m.rotation.x = PI / 2; m.scale.y = 0.4; m.position.set(0, 0.065, 0); m.visible = false; m.castShadow = true; stack.add(m); layer.chutney = m;
  }
  {
    const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 6, 5), matMasala, 22);
    const rr = rnd(63), d = new THREE.Object3D();
    for (let i = 0; i < 22; i++) {
      const a = rr() * PI * 2, rad = rr() * 0.085;
      d.position.set(Math.cos(a) * rad, 0.068 + rr() * 0.004, Math.sin(a) * rad); d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
    }
    inst.visible = false; stack.add(inst); layer.masala = inst;
  }
  layer.cheese = addBox(stack, 0.218, 0.012, 0.218, matCheese, 0, 0.076, 0, { ry: PI / 4, cast: true });
  layer.cheese.visible = false;
  // eggs on stack (single + double variants)
  layer.eggSingle = new THREE.Group(); stack.add(layer.eggSingle);
  addCyl(layer.eggSingle, 0.104, 0.108, 0.038, matEggWhite, 0, 0.101, 0, { seg: 22, cast: true });
  addSphere(layer.eggSingle, 0.043, matYolk, 0.01, 0.123, 0.005, { sy: 0.5, seg: 14, rings: 9, cast: true });
  layer.eggSingle.visible = false;
  layer.eggDouble = new THREE.Group(); stack.add(layer.eggDouble);
  for (const s of [-1, 1]) {
    addCyl(layer.eggDouble, 0.072, 0.076, 0.038, matEggWhite, s * 0.054, 0.101, s * 0.01, { seg: 18, cast: true });
    addSphere(layer.eggDouble, 0.03, matYolk, s * 0.054 + 0.006, 0.124, s * 0.01 + 0.004, { sy: 0.5, seg: 12, rings: 8, cast: true });
  }
  layer.eggDouble.visible = false;
  const topBunGeo = new THREE.SphereGeometry(0.117, 24, 12, 0, PI * 2, 0, PI / 2); topBunGeo.scale(1, 0.72, 1);
  layer.top = new THREE.Mesh(topBunGeo, matBunSesame); layer.top.position.set(0, 0.122, 0); layer.top.castShadow = true; layer.top.visible = false; stack.add(layer.top);
  layer.stack = stack;

  // wrapped parcel waiting on the board
  const parcelGeo = new THREE.CylinderGeometry(0.1, 0.152, 0.225, 20, 1);
  const boardParcel = new THREE.Group();
  const bp = new THREE.Mesh(parcelGeo, matPaper); bp.position.y = 0.113; bp.castShadow = true; boardParcel.add(bp);
  const twist = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.085, 0.06, 14), matPaper); twist.position.y = 0.255; twist.castShadow = true; boardParcel.add(twist);
  boardParcel.position.set(BOARD_X, BOARD_Y, BOARD_Z); boardParcel.visible = false; shop.add(boardParcel);

  // decorative ingredients on the board
  addSphere(shop, 0.05, matOnion, 0.82, TOP + 0.06, 0.72, { sy: 0.8, seg: 12, rings: 8, cast: true });
  addSphere(shop, 0.042, std(0x8a4a78, { roughness: 0.7 }), 0.9, TOP + 0.052, 0.76, { sy: 0.8, seg: 12, rings: 8, cast: true });
  addSphere(shop, 0.045, matOnion, 0.86, TOP + 0.052, 0.78, { sy: 0.8, seg: 12, rings: 8, cast: true });
  for (const [x, z, c, cap] of [[0.82, 0.5, 0xc2241a, 0xf3e6cc], [0.92, 0.5, 0x4e7d2c, 0xf3e6cc], [0.78, 0.63, 0x8a5a2b, 0x2b2119]]) {
    addCyl(shop, 0.031, 0.036, 0.17, std(c, { roughness: 0.38 }), x, TOP + 0.105, z, { cast: true });
    addCyl(shop, 0.016, 0.022, 0.055, std(cap, { roughness: 0.6 }), x, TOP + 0.215, z, { seg: 10, cast: true });
  }
  addBox(shop, 0.15, 0.012, 0.15, matCheese, 1.0, TOP + 0.03, 0.63);
  addBox(shop, 0.15, 0.012, 0.15, matCheese, 1.0, TOP + 0.044, 0.63, { ry: 0.18 });
  addBox(shop, 0.17, 0.04, 0.17, matPaper, 2.12, TOP + 0.025, 0.62, { cast: true });
  addBox(shop, 0.17, 0.04, 0.17, matPaper, 2.12, TOP + 0.068, 0.62, { ry: 0.2, cast: true });

  // ------------------------------------------------------------------ back wall storage + fridge
  for (const y of [1.52, 2.02, 2.5]) addBox(shop, 2.7, 0.05, 0.34, matWoodDark, -1.05, y, 3.2, { cast: true });
  for (const x of [-2.38, 0.3]) addBox(shop, 0.06, 1.6, 0.34, matSteelDark, x, 1.98, 3.2);
  const rrS = rnd(52);
  for (const y of [1.52, 2.02, 2.5]) {
    for (let i = 0; i < 7; i++) {
      const x = -2.22 + i * 0.36 + rrS() * 0.08;
      const t = rrS();
      if (t < 0.45) {
        const c = [0x9a3a2a, 0x2e6b4a, 0xc9973a, 0x5e4a3a, 0xd8cfc0][Math.floor(rrS() * 5)];
        addCyl(shop, 0.07, 0.075, 0.19 + rrS() * 0.08, std(c, { roughness: 0.65 }), x, y + 0.14, 3.19, { seg: 12, cast: true });
        addCyl(shop, 0.072, 0.072, 0.02, matSteel, x, y + 0.25, 3.19, { seg: 12 });
      } else {
        addBox(shop, 0.2 + rrS() * 0.1, 0.22 + rrS() * 0.12, 0.22, std([0xb88a4e, 0x7d6a58, 0x3e6b5b, 0xb04a3a][Math.floor(rrS() * 4)], { roughness: 0.85 }), x, y + 0.14, 3.19, { cast: true });
      }
    }
  }
  // fridge
  addBox(shop, 0.96, 1.86, 0.72, std(0xcfd3d6, { roughness: 0.45, metalness: 0.35 }), 2.3, 0.94, 3.02, { cast: true });
  addPlane(shop, 0.74, 1.28, new THREE.MeshBasicMaterial({ map: fridgeTex, toneMapped: false }), 2.3, 1.16, 2.655, { ry: PI });
  addBox(shop, 0.86, 0.1, 0.03, matSteelDark, 2.3, 0.16, 2.655);
  addBox(shop, 0.04, 0.42, 0.05, matSteel, 2.0, 1.22, 2.64);
  addBox(shop, 0.72, 0.22, 0.03, std(0xb2241c, { roughness: 0.6 }), 2.3, 1.86, 2.655);
  // wall menu (faces inside), clock, framed poster, calendar
  addPlane(shop, 1.02, 1.275, new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.85 }), -2.38, 2.2, 3.325, { ry: PI });
  addCyl(shop, 0.2, 0.2, 0.035, matSteelDark, -0.65, 2.72, 3.31, { rx: PI / 2, seg: 28, receive: false });
  const clockFace = addCyl(shop, 0.175, 0.175, 0.01, std(0xf6ecd8, { roughness: 0.6 }), -0.65, 2.72, 3.288, { rx: PI / 2, seg: 28, receive: false });
  clockFace.material.side = THREE.DoubleSide;
  addBox(shop, 0.018, 0.13, 0.012, matDark, -0.66, 2.77, 3.278, { rz: 0.25, receive: false });
  addBox(shop, 0.014, 0.1, 0.012, matDark, -0.61, 2.71, 3.276, { rz: -1.1, receive: false });
  addPlane(shop, 0.56, 0.82, posterMat, 0.75, 2.3, 3.328, { ry: PI });
  addBox(shop, 0.2, 0.26, 0.015, matCream, -1.35, 2.76, 3.325, { receive: false });
  addBox(shop, 0.2, 0.07, 0.02, std(0xb2241c, { roughness: 0.6 }), -1.35, 2.85, 3.32, { receive: false });
  for (let i = 0; i < 3; i++) addBox(shop, 0.14, 0.01, 0.018, matDark, -1.35, 2.77 - i * 0.035, 3.318, { receive: false });
  // step mat + bin
  addBox(shop, 1.6, 0.015, 0.7, std(0x3a3f39, { roughness: 0.95 }), 0, 0.012, 1.62);
  addCyl(shop, 0.2, 0.17, 0.48, std(0x3c5a52, { roughness: 0.7 }), 2.72, 0.25, 0.55, { seg: 16, cast: true });

  // ------------------------------------------------------------------ pedestrians' sidewalk, road, buildings
  addPlane(W, 30, 5.3, matPaver, 0, 0.0, -2.85, { rx: -PI / 2, receive: true });
  addBox(W, 32, 0.16, 0.24, matConcrete, 0, -0.065, -5.45, { receive: true });
  addPlane(W, 34, 6.0, matAsphalt, 0, -0.135, -8.5, { rx: -PI / 2, receive: true });
  addBox(W, 32, 0.16, 0.2, matConcrete, 0, -0.06, -11.55);
  addPlane(W, 34, 2.2, matPaver, 0, 0.0, -12.65, { rx: -PI / 2, receive: true });
  const dashMat = std(0xc9b47a, { roughness: 0.9 });
  for (let i = 0; i < 10; i++) addBox(W, 1.7, 0.014, 0.13, dashMat, -15.3 + i * 3.4, -0.126, -8.45, { receive: false });
  // tiny pothole / patch
  addPlane(W, 1.4, 0.9, std(0x181a1f, { roughness: 0.9 }), 2.4, -0.128, -7.5, { rx: -PI / 2, receive: false });

  // opposite buildings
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
  // glowing shop signs across the road
  const farSigns = [
    ['AL-MADINA STORE', '#1f6f4a', '#fff0c0', -12.6, 2.95, 3.0],
    ['SADAR BOOK DEPOT', '#7a1f1a', '#ffe0a0', -8.4, 2.95, 3.0],
    ['KARACHI TAILORS', '#1c3c6b', '#ffe7b0', -4.2, 2.95, 3.0],
    ['PCO & EASYLOAD', '#5a2c6b', '#ffe7b0', 0, 2.95, 2.9],
    ['AL-KARAM MEDICAL', '#1c6b62', '#fff0c0', 4.2, 2.95, 3.0],
    ['PESHAWARI CHAI', '#8a4a18', '#ffe8b0', 8.4, 2.95, 3.0],
    ['SHAHZAD MOBILE MALL', '#6b1c3a', '#ffe0a0', 12.6, 2.95, 3.2],
  ];
  farSigns.forEach(([t, bg, fg, x, y, w]) => {
    const st = signTex(t, bg, fg, '', 512, 84);
    addPlane(W, w, w * 0.164, new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.62, roughness: 0.6 }), x, y, -13.54);
  });

  // ------------------------------------------------------------------ neighbouring shops (same side)
  // left: Karachi Chai House (open stall in front of the facade)
  addBox(W, 7.2, 5.0, 3.3, matPlaster, -7.02, 2.5, 1.9, { receive: true });
  addBox(W, 7.3, 0.2, 3.45, matConcrete, -7.02, 5.05, 1.9);
  // right: Saddar Cloth House (closed shutter)
  addBox(W, 7.2, 4.8, 3.3, matPlaster, 7.02, 2.4, 1.9, { receive: true });
  addBox(W, 7.3, 0.2, 3.45, matConcrete, 7.02, 4.85, 1.9);
  // brick band + green dado on neighbours
  addBox(W, 14.5, 1.1, 0.06, std(0x255243, { roughness: 0.9 }), -7.0, 0.56, 0.23, { receive: false });
  addBox(W, 7.1, 1.1, 0.06, std(0x255243, { roughness: 0.9 }), 7.02, 0.56, 0.23, { receive: false });

  // chai stall elements (protruding slightly from facade at z=0.25)
  const stallZ = 0.22;
  addBox(W, 3.7, 2.3, 0.06, std(0x13231f, { roughness: 0.95 }), -6.6, 1.42, stallZ, { receive: false });
  addBox(W, 3.72, 0.08, 0.5, matWoodDark, -6.6, 0.97, -0.02, { cast: true });
  addBox(W, 3.6, 0.92, 0.42, matWoodDark, -6.6, 0.47, -0.08, { cast: true });
  const chaiTop = 1.01;
  // big kettle
  addCyl(W, 0.17, 0.21, 0.27, matSteel, -7.65, chaiTop + 0.15, -0.08, { seg: 16, cast: true });
  addCyl(W, 0.05, 0.15, 0.08, matSteel, -7.65, chaiTop + 0.32, -0.08, { seg: 16 });
  addSphere(W, 0.032, matDark, -7.65, chaiTop + 0.38, -0.08, { seg: 8, rings: 6 });
  addCyl(W, 0.028, 0.045, 0.24, matSteel, -7.38, chaiTop + 0.2, -0.08, { seg: 10, rz: -0.95, cast: true });
  addCyl(W, 0.012, 0.012, 0.22, matSteel, -7.84, chaiTop + 0.33, -0.08, { seg: 8, rz: 0.9 });
  // tea pot on a small stove
  addCyl(W, 0.17, 0.19, 0.11, matIron, -5.85, chaiTop + 0.06, -0.08, { seg: 16 });
  addCyl(W, 0.15, 0.19, 0.2, matSteel, -5.85, chaiTop + 0.2, -0.08, { seg: 16, cast: true });
  addCyl(W, 0.1, 0.15, 0.05, matSteel, -5.85, chaiTop + 0.325, -0.08, { seg: 16 });
  // glasses
  for (let i = 0; i < 3; i++) addCyl(W, 0.036, 0.03, 0.095, new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.3, transparent: true, opacity: 0.7 }), -6.75 + i * 0.11, chaiTop + 0.055, -0.05, { seg: 12 });
  addBox(W, 0.36, 0.035, 0.24, matSteel, -6.65, chaiTop + 0.02, -0.05, { cast: true });
  // chai sign + warm tube light
  const chaiSign = signTex('KARACHI CHAI HOUSE', '#3a1c10', '#ffd88a', 'Doodh Patti • Paratha • Garam Chai', 512, 112, 'چائے');
  addBox(W, 4.2, 0.78, 0.12, std(0x24110c, { roughness: 0.8 }), -6.6, 2.86, 0.16);
  addPlane(W, 4.08, 0.69, new THREE.MeshStandardMaterial({ map: chaiSign, emissive: 0xffffff, emissiveMap: chaiSign, emissiveIntensity: 0.68, roughness: 0.6 }), -6.6, 2.86, 0.095, { ry: PI });
  addBox(W, 2.3, 0.035, 0.06, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), -6.6, 2.36, 0.02, { receive: false });
  addCyl(W, 0.18, 0.14, 0.3, std(0x9a6a3f, { roughness: 0.9 }), -4.7, 0.15, 0.0, { cast: true });
  // chai wala is added by main.js as a static character near (-6.35, 0, 0.04)

  // upper windows left neighbour
  for (const x of [-9.1, -6.3, -4.4]) {
    addBox(W, 0.95, 1.15, 0.05, matDark, x, 3.9, 0.22, { receive: false });
    addPlane(W, 0.8, 1.0, new THREE.MeshBasicMaterial({ color: x === -6.3 ? 0xffd18a : 0x24324a }), x, 3.9, 0.19, { ry: PI });
    addBox(W, 0.04, 1.0, 0.04, matDark, x, 3.9, 0.18, { receive: false });
  }
  // right neighbour shutter, sign, AC, windows
  addPlane(W, 3.6, 2.32, matShutter.clone(), 7.0, 1.3, 0.215, { ry: PI });
  addBox(W, 3.8, 0.22, 0.16, matSteelDark, 7.0, 2.58, 0.19);
  addBox(W, 3.8, 0.16, 0.16, matSteelDark, 7.0, 0.12, 0.19);
  const clothSign = signTex('SADDAR CLOTH HOUSE', '#2a1b4a', '#ffe6a8', 'Kapre • Kurte • Shaadi Collection', 512, 112, 'کپڑے');
  addBox(W, 4.2, 0.78, 0.12, std(0x17102b, { roughness: 0.8 }), 7.0, 2.98, 0.16);
  addPlane(W, 4.08, 0.69, new THREE.MeshStandardMaterial({ map: clothSign, emissive: 0xffffff, emissiveMap: clothSign, emissiveIntensity: 0.58, roughness: 0.6 }), 7.0, 2.98, 0.095, { ry: PI });
  addBox(W, 0.86, 0.54, 0.32, std(0xd2d0ca, { roughness: 0.6 }), 4.7, 3.72, 0.08, { cast: true });
  addCyl(W, 0.25, 0.25, 0.04, matDark, 4.7, 3.72, -0.085, { rx: PI / 2, seg: 18, receive: false });
  for (const x of [5.3, 7.2, 9.3]) {
    addBox(W, 0.95, 1.1, 0.05, matDark, x, 4.0, 0.22, { receive: false });
    addPlane(W, 0.8, 0.95, new THREE.MeshBasicMaterial({ color: x === 7.2 ? 0x2a3a55 : 0xffcf85 }), x, 4.0, 0.19, { ry: PI });
  }
  // drain pipes + wires boxes for detail
  for (const x of [-3.55, 3.55]) addCyl(W, 0.035, 0.035, 4.6, matSteelDark, x, 2.35, 0.19, { seg: 8 });
  addBox(W, 0.28, 0.4, 0.14, std(0x9a9b95, { roughness: 0.7 }), -3.85, 2.1, 0.16, { cast: true });

  // ------------------------------------------------------------------ street props
  const detail = new THREE.Group(); W.add(detail);
  // A-frame menu board on the sidewalk
  {
    const g = new THREE.Group(); g.position.set(2.72, 0, -1.05); g.rotation.y = -0.24;
    const menuMat = new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.72 });
    addBox(g, 0.84, 1.03, 0.05, matWoodDark, 0, 0.58, 0, { rx: -0.1, cast: true });
    addPlane(g, 0.76, 0.95, menuMat, 0, 0.58, -0.032, { rx: 0.1, ry: PI, cast: true });
    addPlane(g, 0.76, 0.95, menuMat, 0, 0.58, 0.034, { rx: -0.1 });
    addBox(g, 0.9, 0.06, 0.5, matWoodDark, 0, 0.03, 0, { cast: true });
    W.add(g);
  }
  // plastic crates near the shop
  addBox(detail, 0.54, 0.32, 0.38, std(0xb33a2e, { roughness: 0.7 }), 3.55, 0.16, -0.55, { ry: 0.14, cast: true });
  addBox(detail, 0.5, 0.04, 0.34, matDark, 3.55, 0.305, -0.55, { ry: 0.14, receive: false });
  addBox(detail, 0.54, 0.32, 0.38, std(0x2f6a54, { roughness: 0.7 }), 3.52, 0.48, -0.57, { ry: -0.1, cast: true });
  addBox(detail, 0.5, 0.04, 0.34, matDark, 3.52, 0.625, -0.57, { ry: -0.1, receive: false });

  // parked delivery motorcycle
  {
    const g = new THREE.Group(); g.position.set(4.4, 0, -4.2); g.rotation.y = 0.12;
    detail.add(g);
    const red = std(0xa82b22, { roughness: 0.45, metalness: 0.3 });
    const tyre = std(0x16171a, { roughness: 0.9 });
    for (const x of [-0.62, 0.62]) {
      addCyl(g, 0.3, 0.3, 0.09, tyre, x, 0.3, 0, { rx: PI / 2, seg: 20, cast: true });
      addCyl(g, 0.15, 0.15, 0.1, matSteel, x, 0.3, 0, { rx: PI / 2, seg: 14 });
    }
    addBox(g, 0.98, 0.26, 0.26, red, 0.03, 0.64, 0, { cast: true });
    addBox(g, 0.58, 0.1, 0.28, std(0x1d1c1c, { roughness: 0.85 }), -0.18, 0.82, 0, { cast: true });
    addBox(g, 0.38, 0.24, 0.32, red, 0.18, 0.84, 0, { rz: 0.14, cast: true });
    addBox(g, 0.09, 0.58, 0.09, matSteelDark, 0.57, 0.64, 0, { rz: -0.33 });
    addBox(g, 0.05, 0.05, 0.62, matSteelDark, 0.47, 1.0, 0);
    addSphere(g, 0.09, std(0xfff2c0, { roughness: 0.2, emissive: 0xffe2a0, emissiveIntensity: 0.4 }), 0.67, 0.9, 0, { seg: 12, rings: 8 });
    addBox(g, 0.06, 0.52, 0.06, matSteelDark, -0.36, 0.42, 0.12, { rz: 0.35 });
    addBox(g, 0.4, 0.3, 0.36, std(0x2f5d8f, { roughness: 0.7 }), -0.62, 1.03, 0, { cast: true });
  }

  // street lamp
  addCyl(detail, 0.065, 0.09, 5.2, matSteelDark, 4.7, 2.6, -5.15, { seg: 12, cast: true });
  addBox(detail, 0.09, 0.09, 1.15, matSteelDark, 4.7, 5.16, -5.65);
  addBox(detail, 0.34, 0.14, 0.56, matIron, 4.7, 5.06, -6.2, { cast: true });
  addPlane(detail, 0.26, 0.42, new THREE.MeshBasicMaterial({ color: 0xffdca0 }), 4.7, 4.98, -6.2, { rx: PI / 2 });
  halo(detail, 4.7, 4.95, -6.2, 2.8, 0xffb668, 0.62);
  addCyl(detail, 0.2, 0.26, 0.2, matConcrete, 4.7, 0.1, -5.15, { seg: 12 });

  // utility poles + tangled wires
  for (const x of [-4.1, 10.9]) {
    addCyl(detail, 0.085, 0.12, 7.2, std(0x4c4239, { roughness: 0.95 }), x, 3.6, -5.02, { seg: 10, cast: true });
    addBox(detail, 1.7, 0.09, 0.09, matWoodDark, x, 6.35, -5.02);
    addBox(detail, 1.3, 0.08, 0.08, matWoodDark, x, 6.75, -5.02);
    for (const dx of [-0.7, -0.25, 0.25, 0.7]) addCyl(detail, 0.035, 0.045, 0.14, std(0xd8d2c2, { roughness: 0.6 }), x + dx, 6.46, -5.02, { seg: 8 });
    addBox(detail, 0.42, 0.55, 0.36, std(0x5b6068, { roughness: 0.6, metalness: 0.3 }), x + 0.08, 5.4, -4.9, { cast: true });
  }
  const wireMat = new THREE.LineBasicMaterial({ color: 0x0e0f14 });
  function wire(a, b, sag, n = 16) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push(V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat);
    detail.add(line);
    return pts;
  }
  wire(V3(-4.1, 6.35, -5.02), V3(10.9, 6.35, -5.02), 0.75);
  wire(V3(-4.1, 6.75, -5.02), V3(10.9, 6.75, -5.02), 0.95);
  wire(V3(-4.1, 6.4, -5.02), V3(-8.4, 5.6, -5.1), 0.4);
  wire(V3(10.9, 6.4, -5.02), V3(14, 5.4, -5.1), 0.3);
  wire(V3(-4.1, 6.3, -5.02), V3(-3.1, 3.35, -0.2), 0.35);
  wire(V3(10.9, 6.2, -5.02), V3(3.1, 3.35, -0.2), 0.55);
  wire(V3(-4.1, 6.6, -5.02), V3(-12.8, 5.0, -13.5), 0.5);
  wire(V3(10.9, 6.6, -5.02), V3(4.2, 8.8, -13.5), 0.45);

  // string lights: shop corners to the two poles
  const stringBulbGeo = new THREE.SphereGeometry(0.052, 9, 7);
  const stringBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  function stringLights(a, b, sag, count) {
    const pts = wire(a, b, sag, count * 2);
    for (let i = 1; i < count; i++) {
      const idx = Math.min(pts.length - 1, Math.round((i / count) * (pts.length - 1)));
      const p = pts[idx];
      const bulb = new THREE.Mesh(stringBulbGeo, i % 4 === 0 ? new THREE.MeshBasicMaterial({ color: 0xff9b5a }) : stringBulbMat);
      bulb.position.set(p.x, p.y - 0.07, p.z); detail.add(bulb);
      if (i % 5 === 0) halo(detail, p.x, p.y - 0.07, p.z, 0.65, 0xffbb6e, 0.45);
    }
  }
  stringLights(V3(-3.06, 2.96, -0.1), V3(-4.1, 4.75, -5.0), 0.55, 14);
  stringLights(V3(3.06, 2.96, -0.1), V3(4.7, 4.35, -5.12), 0.5, 14);
  stringLights(V3(-4.1, 5.7, -5.0), V3(4.7, 5.0, -5.12), 0.55, 12);

  // palm trees
  function palm(x, z, h = 5.6, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); detail.add(g);
    const trunkMat = std(0x6d543b, { roughness: 0.95 });
    const segs = 5;
    for (let i = 0; i < segs; i++) {
      const r = 0.2 - i * 0.02;
      addCyl(g, r * 0.86, r, h / segs + 0.03, trunkMat, Math.sin(i * 0.4 + ry) * 0.12, (i + 0.5) * (h / segs), 0, { seg: 9, cast: true });
    }
    const leafMat = std(0x235a39, { roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.5, 5), leafMat);
      leaf.scale.set(1, 1, 0.22);
      const pivot = new THREE.Group(); pivot.position.set(0, h - 0.15, 0); pivot.rotation.y = i * (PI / 4) + ry;
      leaf.rotation.z = -PI / 2 - 0.35 - (i % 2) * 0.2;
      leaf.position.set(1.2, 0, 0); leaf.castShadow = true; pivot.add(leaf); g.add(pivot);
    }
    addSphere(g, 0.16, std(0x5b3b1e, { roughness: 0.9 }), 0.14, h - 0.28, 0.1, { seg: 9, rings: 7 });
    addSphere(g, 0.14, std(0x5b3b1e, { roughness: 0.9 }), -0.15, h - 0.32, -0.08, { seg: 9, rings: 7 });
  }
  palm(-11.2, -4.35, 6.2, 0.3);
  palm(11.6, -4.3, 5.6, 1.1);
  palm(-6.8, -12.7, 6.6, 0.6);
  palm(7.2, -12.7, 5.9, 0.2);

  // a parked auto rickshaw by the far curb (static, adds Karachi flavour)
  const staticRickshaw = makeRickshaw();
  staticRickshaw.position.set(-9.6, -0.14, -10.4); staticRickshaw.rotation.y = PI; staticRickshaw.scale.setScalar(0.95);
  W.add(staticRickshaw);

  // small traffic cone + fire extinguisher by the shop (detail)
  addCyl(detail, 0.02, 0.14, 0.42, std(0xe2652a, { roughness: 0.6 }), -2.75, 0.21, -0.85, { cast: true });
  addBox(detail, 0.26, 0.04, 0.26, std(0xe2652a, { roughness: 0.6 }), -2.75, 0.02, -0.85);

  // ------------------------------------------------------------------ moving traffic
  const movingRickshaw = makeRickshaw();
  movingRickshaw.position.set(16, -0.14, -7.05); movingRickshaw.rotation.y = PI;
  W.add(movingRickshaw);
  const movingCar = makeCar();
  movingCar.position.set(-17, -0.14, -9.75);
  W.add(movingCar);

  function makeRickshaw() {
    const g = new THREE.Group();
    const black = std(0x17181a, { roughness: 0.6, metalness: 0.25 });
    const yellow = std(0xd9a01f, { roughness: 0.55, metalness: 0.2 });
    const green = std(0x2e6b4a, { roughness: 0.55, metalness: 0.2 });
    const tyre = std(0x111214, { roughness: 0.9 });
    // body: faces +X
    addBox(g, 1.5, 0.62, 1.04, black, -0.12, 0.66, 0, { cast: true });
    addBox(g, 1.42, 0.09, 1.12, yellow, -0.12, 1.34, 0, { cast: true });
    addBox(g, 0.09, 0.62, 1.04, black, -0.86, 0.92, 0, { cast: true });
    for (const s of [-1, 1]) {
      addBox(g, 1.42, 0.34, 0.06, black, -0.12, 1.0, s * 0.5, { cast: true });
      addBox(g, 0.52, 0.5, 0.06, std(0x242629, { roughness: 0.4 }), 0.35, 1.08, s * 0.52, { receive: false });
    }
    addBox(g, 0.58, 0.5, 0.82, green, 0.63, 0.7, 0, { cast: true });
    addBox(g, 0.3, 0.2, 0.7, green, 0.9, 0.86, 0, { rz: -0.2, cast: true });
    addBox(g, 0.3, 0.34, 0.8, yellow, 0.98, 0.52, 0, { rz: 0.25, cast: true });
    addCyl(g, 0.28, 0.28, 0.11, tyre, 0.82, 0.28, 0, { rx: PI / 2, seg: 16, cast: true });
    addCyl(g, 0.25, 0.25, 0.12, tyre, -0.62, 0.26, 0.52, { rx: PI / 2, seg: 16 });
    addCyl(g, 0.25, 0.25, 0.12, tyre, -0.62, 0.26, -0.52, { rx: PI / 2, seg: 16 });
    addBox(g, 0.06, 0.52, 0.06, matSteelDark, 0.62, 0.98, 0, { rz: -0.3 });
    addBox(g, 0.05, 0.05, 0.82, matSteelDark, 0.54, 1.22, 0);
    addSphere(g, 0.09, std(0xfff0c0, { roughness: 0.2, emissive: 0xffdd90, emissiveIntensity: 0.5 }), 1.1, 0.74, 0, { seg: 10, rings: 7 });
    addBox(g, 0.04, 0.1, 0.16, std(0xff3b2a, { roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -0.89, 0.72, 0.36, { receive: false });
    addBox(g, 0.04, 0.1, 0.16, std(0xff3b2a, { roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -0.89, 0.72, -0.36, { receive: false });
    addSphere(g, 0.14, std(0x231d19, { roughness: 0.9 }), 0.16, 1.34, 0, { sy: 0.9, seg: 10, rings: 7 });
    addBox(g, 0.07, 0.38, 0.38, std(0x3b4d6d, { roughness: 0.8 }), 0.15, 1.12, 0);
    return g;
  }

  function makeCar() {
    const g = new THREE.Group();
    const white = std(0xdfe1e2, { roughness: 0.35, metalness: 0.35 });
    const glass = std(0x1b2a38, { roughness: 0.15, metalness: 0.5 });
    const tyre = std(0x111214, { roughness: 0.9 });
    addBox(g, 3.5, 0.56, 1.52, white, 0, 0.56, 0, { cast: true });
    addBox(g, 1.9, 0.5, 1.38, white, -0.15, 1.02, 0, { cast: true });
    addBox(g, 1.55, 0.34, 1.4, glass, -0.15, 1.06, 0, { receive: false });
    addBox(g, 0.04, 0.32, 1.2, glass, 0.78, 1.04, 0, { rz: 0.45, receive: false });
    addBox(g, 0.04, 0.32, 1.2, glass, -1.08, 1.04, 0, { rz: -0.45, receive: false });
    for (const sx of [-1.1, 1.1]) for (const sz of [-0.7, 0.7]) addCyl(g, 0.3, 0.3, 0.18, tyre, sx, 0.3, sz, { rx: PI / 2, seg: 16, cast: true });
    addBox(g, 0.06, 0.12, 0.3, std(0xfff0c0, { emissive: 0xffdd90, emissiveIntensity: 0.6 }), 1.76, 0.64, 0.5, { receive: false });
    addBox(g, 0.06, 0.12, 0.3, std(0xfff0c0, { emissive: 0xffdd90, emissiveIntensity: 0.6 }), 1.76, 0.64, -0.5, { receive: false });
    addBox(g, 0.05, 0.11, 0.3, std(0xff3b2a, { emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -1.76, 0.64, 0.5, { receive: false });
    addBox(g, 0.05, 0.11, 0.3, std(0xff3b2a, { emissive: 0xff2a1a, emissiveIntensity: 0.6 }), -1.76, 0.64, -0.5, { receive: false });
    return g;
  }

  // ------------------------------------------------------------------ station hit boxes
  const raycastTargets = [];
  for (const [id, s] of Object.entries(STATIONS)) {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(...s.size), new THREE.MeshBasicMaterial());
    hit.position.copy(s.pos); hit.visible = false; hit.userData.interact = id;
    W.add(hit); raycastTargets.push(hit);
  }

  // ------------------------------------------------------------------ first-person hands + held items
  const held = (() => {
    const group = new THREE.Group();
    const state = { name: null, hold: 0 };
    const sleeveMat = std(0xeee3cf, { roughness: 0.9 });
    const skinMat = std(0xa96f48, { roughness: 0.8 });
    function arm(side) {
      const g = new THREE.Group();
      g.position.set(side * 0.37, -0.365, -0.49);
      g.rotation.set(-0.25, 0, side * 0.86);
      addCyl(g, 0.045, 0.04, 0.07, sleeveMat, 0, 0.12, 0, { seg: 10, receive: false });
      addCyl(g, 0.038, 0.042, 0.26, sleeveMat, 0, 0.0, 0, { seg: 10, receive: false });
      const hand = addSphere(g, 0.05, skinMat, 0, 0.19, 0, { seg: 12, rings: 9, receive: false });
      hand.scale.set(0.9, 1.05, 0.85);
      return { g, hand };
    }
    const aL = arm(-1), aR = arm(1);
    group.add(aL.g, aR.g);
    // held parcel
    const parcelG = new THREE.Group();
    const par = new THREE.Mesh(parcelGeo, matPaper); par.position.y = 0; par.castShadow = false; par.rotation.z = -0.15; parcelG.add(par);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.055, 12), matPaper); tw.position.set(0.016, 0.135, 0); tw.rotation.z = -0.15; parcelG.add(tw);
    parcelG.scale.setScalar(0.62); parcelG.position.set(0.305, -0.265, -0.585); parcelG.visible = false; group.add(parcelG);
    // held eggs
    const eggsG = new THREE.Group();
    for (const [dx, dy] of [[-0.045, 0.0], [0.04, 0.03]]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 9), eggDecoMat); e.scale.set(1, 1.28, 1); e.position.set(dx, dy, 0); eggsG.add(e);
    }
    eggsG.scale.setScalar(0.8); eggsG.position.set(0.28, -0.24, -0.55); eggsG.visible = false; group.add(eggsG);
    // held bun
    const bunsG = new THREE.Group();
    for (const dx of [-0.055, 0.055]) {
      const b = new THREE.Mesh(bunGeo, std(0xe2a858, { roughness: 0.8 })); b.scale.setScalar(0.78); b.position.set(dx, 0, 0); b.rotation.z = dx > 0 ? 0.4 : -0.4; bunsG.add(b);
    }
    bunsG.scale.setScalar(0.8); bunsG.position.set(0.28, -0.24, -0.55); bunsG.visible = false; group.add(bunsG);
    const items = { parcel: parcelG, eggs: eggsG, bun: bunsG };
    const bases = { parcel: parcelG.position.clone(), eggs: eggsG.position.clone(), bun: bunsG.position.clone() };
    const baseArm = { l: aL.g.position.clone(), r: aR.g.position.clone() };
    return {
      group,
      show(name) {
        state.name = name || null;
        for (const k of Object.keys(items)) items[k].visible = state.name === k;
      },
      update(dt, time, holding) {
        state.hold += ((holding ? 1 : 0) - state.hold) * Math.min(1, dt * 10);
        const bob = Math.sin(time * 1.8) * 0.004;
        aL.g.position.y = baseArm.l.y + bob - state.hold * 0.025;
        aR.g.position.y = baseArm.r.y - bob - state.hold * 0.02;
        aL.g.position.z = baseArm.l.z - state.hold * 0.03;
        aR.g.position.z = baseArm.r.z - state.hold * 0.06;
        for (const k of Object.keys(items)) {
          if (!items[k].visible) continue;
          items[k].position.y = bases[k].y + bob * 1.5 - state.hold * 0.03;
          items[k].position.z = bases[k].z - state.hold * 0.025;
        }
      },
    };
  })();

  // ------------------------------------------------------------------ state + API
  let cooking = false;
  const api = {
    raycastTargets,
    held,
    sun,
    setShadowSize(res) {
      if (sun.shadow.mapSize.x !== res) {
        sun.shadow.mapSize.set(res, res);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      }
    },
    intro: { pos: V3(-2.6, 1.75, -6.4), look: V3(-1.3, 2.25, 0.3) },
    setCooking(v) { cooking = !!v; },
    setBunOnTawa(v) { for (const m of tawaBuns) m.visible = !!v; },
    setBunVisual(p, mode) {
      const u = Math.max(0, Math.min(1, (p - 0.08) / 0.68));
      for (const m of tawaBuns) {
        if (mode === 'burnt') m.material.color.copy(bunBurntColor);
        else if (mode === 'raw') m.material.color.copy(bunRawColor);
        else m.material.color.copy(bunRawColor).lerp(bunToastColor, u);
      }
    },
    hideTawaBuns() { for (const m of tawaBuns) m.visible = false; },
    setEggsOnTawa(n) { tawaEggs.forEach((e, i) => { e.grp.visible = i < n; }); },
    setEggVisual(p, n, mode) {
      tawaEggs.forEach((e, i) => {
        if (i >= n) return;
        const u = Math.max(0, Math.min(1, (p - 0.12) / 0.6));
        if (mode === 'burnt') {
          e.whiteMat.color.set(0x3a2412); e.yolkMat.color.set(0x2a1a0c); e.whiteMat.opacity = 0.95;
        } else {
          e.whiteMat.color.set(0xf0eef2).lerp(new THREE.Color(0xfffbf2), u);
          e.whiteMat.opacity = 0.58 + u * 0.4;
          e.yolkMat.color.set(0xf7b52a).lerp(new THREE.Color(0xf29b16), u);
        }
        const sc = 0.86 + u * 0.15;
        e.white.scale.set(sc, 1, sc);
        e.yolk.scale.set(1 + u * 0.08, 0.48, 1 + u * 0.08);
      });
    },
    hideTawaEggs() { for (const e of tawaEggs) e.grp.visible = false; },
    setLayer(name, v) { if (layer[name]) layer[name].visible = !!v; },
    setEggsOnStack(v, n) { layer.eggSingle.visible = !!v && n === 1; layer.eggDouble.visible = !!v && n > 1; },
    setTopBun(v) { layer.top.visible = !!v; },
    setWrapped(v, wrapped) {
      stack.visible = !wrapped;
      boardParcel.visible = !!wrapped;
    },
    setParcelOnBoard(v) { boardParcel.visible = !!v; },
    clearBoard() {
      for (const k of ['onion', 'ketchup', 'chutney', 'masala', 'cheese', 'eggSingle', 'eggDouble', 'top']) layer[k].visible = false;
      layer.stack.visible = true; boardParcel.visible = false;
    },
    resetAll() {
      for (const m of tawaBuns) m.visible = false;
      for (const e of tawaEggs) e.grp.visible = false;
      this.clearBoard();
      cooking = false;
    },
    applyQuality(tier) {
      extraLights.forEach((l) => { l.visible = !!tier.extraLights; });
      detail.visible = tier.detail !== false;
      starMat.opacity = (tier.stars ?? 1) * 0.85;
      stars.visible = starMat.opacity > 0.01;
      sun.castShadow = tier.shadow > 0;
    },
    update(dt, time) {
      // traffic loops
      movingRickshaw.position.x -= dt * 5.6;
      if (movingRickshaw.position.x < -19) movingRickshaw.position.x = 19;
      const wob = Math.sin(time * 18 + movingRickshaw.position.x * 0.5) * 0.006;
      movingRickshaw.position.y = -0.14 + wob;
      movingCar.position.x += dt * 7.2;
      if (movingCar.position.x > 20) movingCar.position.x = -20;
      movingCar.position.y = -0.14 + Math.sin(time * 13 + movingCar.position.x) * 0.004;
      // steam
      for (const s of steam) {
        const u = s.userData;
        if (cooking) {
          u.life += dt * u.speed;
          if (u.life > 1) { u.life -= 1; u.ox = (Math.random() - 0.5) * 0.42; u.oz = (Math.random() - 0.5) * 0.34; }
          s.position.set(TAWA_X + u.ox + Math.sin(time * 2 + u.life * 5) * 0.05, TAWA_Y + 0.1 + u.life * 0.72, TZ - 0.05 + u.oz);
          const k = Math.sin(Math.min(1, u.life) * PI);
          s.material.opacity = k * 0.5; s.scale.setScalar(0.22 + u.life * 0.5);
        } else {
          s.material.opacity += (0 - s.material.opacity) * Math.min(1, dt * 5);
        }
      }
      // warm flicker of bulbs
      const fl = 0.96 + Math.sin(time * 12.3) * 0.025 + Math.sin(time * 31.7) * 0.015;
      pShop.intensity = 36 * fl;
      pShop2.intensity = 16 * (0.9 + Math.sin(time * 9.1) * 0.1);
      pTawa.intensity = 2.4 + Math.sin(time * 19) * 0.35;
      flame.scale.setScalar(0.96 + Math.sin(time * 16) * 0.04);
    },
  };
  return api;
}
