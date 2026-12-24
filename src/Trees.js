import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './textures.js';
import { CELL_SIZE } from './Streamer.js';

const UP = new THREE.Vector3(0, 1, 0);

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Dense clusters of painted leaves on a transparent background, used as cut-out foliage cards. */
function makeLeafTexture() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(9917);
  // Lush Karachi greens: deep shade leaves under bright sunlit ones.
  const palette = ['#1e5a1a', '#267022', '#2f8428', '#3a9630', '#48a838', '#57b643', '#69c34e', '#7ccf58', '#93dc68'];
  const leaf = (x, y, len, wid, ang, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = '#c9e88c';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(len * 0.42, 0);
    ctx.stroke();
    ctx.restore();
  };

  // clumps spread across a soft circle so the silhouette is leafy, not square
  const clumps = [];
  for (let i = 0; i < 15; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 148;
    clumps.push({ x: size / 2 + Math.cos(a) * r, y: size / 2 + Math.sin(a) * r * 0.92, rad: 42 + rng() * 50 });
  }
  // dark leaves first for depth, then mid and light leaves near the top
  for (let pass = 0; pass < 3; pass++) {
    const count = pass === 0 ? 190 : 170;
    for (let i = 0; i < count; i++) {
      const cl = clumps[Math.floor(rng() * clumps.length)];
      const a = rng() * Math.PI * 2;
      const rr = Math.sqrt(rng()) * cl.rad;
      const x = cl.x + Math.cos(a) * rr;
      const y = cl.y + Math.sin(a) * rr;
      const edge = Math.hypot(x - size / 2, y - size / 2) / (size * 0.47);
      if (edge > 1.02) continue;
      const pIdx = pass === 0 ? Math.floor(rng() * 3) : pass === 1 ? 3 + Math.floor(rng() * 3) : 5 + Math.floor(rng() * 4);
      leaf(x + (pass === 0 ? 5 : 0), y + (pass === 0 ? 6 : 0), 17 + rng() * 15, 5 + rng() * 6, rng() * Math.PI * 2, palette[pIdx], 0.9 + rng() * 0.1);
    }
  }
  // a few isolated outer leaves to break the outline
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const r = (0.37 + rng() * 0.08) * size;
    leaf(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r * 0.94, 14 + rng() * 10, 4 + rng() * 4, rng() * 6.3, palette[2 + Math.floor(rng() * 5)], 0.95);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function makeBarkTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(412);
  ctx.fillStyle = '#6b5946';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 170; i++) {
    const x = rng() * size;
    const w = 1 + rng() * 5;
    const light = rng() > 0.55;
    ctx.strokeStyle = light ? `rgba(176,152,120,${0.12 + rng() * 0.22})` : `rgba(42,31,22,${0.18 + rng() * 0.3})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rng() - 0.5) * 14, 80, x + (rng() - 0.5) * 16, 170, x + (rng() - 0.5) * 10, size);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(30,22,15,${0.1 + rng() * 0.18})`;
    ctx.fillRect(rng() * size, rng() * size, 5 + rng() * 22, 1 + rng() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

function limb(a, b, r0, r1, radial = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, radial, 1, true);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

/** One tree skeleton: merged limbs plus foliage-card anchors around the branch tips. */
function makeTreeKit(seed, small) {
  const rng = mulberry32(seed);
  const limbs = [];
  const crowns = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  if (small) {
    const top = V((rng() - 0.5) * 0.16, 1.75 + rng() * 0.25, (rng() - 0.5) * 0.16);
    limbs.push(limb(V(0, 0, 0), V(top.x * 0.4, 0.8, top.z * 0.4), 0.14, 0.105, 6));
    limbs.push(limb(V(top.x * 0.4, 0.8, top.z * 0.4), top, 0.105, 0.07, 6));
    const branches = 4;
    for (let i = 0; i < branches; i++) {
      const ang = (i / branches) * Math.PI * 2 + rng() * 0.8;
      const len = 1.15 + rng() * 0.5;
      const start = V(top.x * 0.5, 1.25 + i * 0.12, top.z * 0.5);
      const mid = V(Math.cos(ang) * len * 0.55, start.y + 0.62 + rng() * 0.25, Math.sin(ang) * len * 0.55);
      const end = V(Math.cos(ang + (rng() - 0.5) * 0.5) * len, mid.y + 0.7 + rng() * 0.45, Math.sin(ang + (rng() - 0.5) * 0.5) * len);
      limbs.push(limb(start, mid, 0.065, 0.045, 5));
      limbs.push(limb(mid, end, 0.045, 0.022, 5));
      crowns.push(end.clone().add(V(0, 0.25, 0)), mid.clone().add(V(Math.cos(ang) * 0.25, 0.45, Math.sin(ang) * 0.25)));
    }
    crowns.push(V(0, top.y + 1.35, 0));
    // anchor direction for each card, so cards hang off the crown volume
    return { geo: mergeGeometries(limbs, false), crowns, small: true, height: 3.9 };
  }

  // large shade tree with a forked trunk and layered branches
  const t1 = V((rng() - 0.5) * 0.12, 1.55, (rng() - 0.5) * 0.12);
  const t2 = V((rng() - 0.5) * 0.3, 3.1, (rng() - 0.5) * 0.3);
  limbs.push(limb(V(0, 0, 0), t1, 0.32, 0.24, 8));
  limbs.push(limb(t1, t2, 0.24, 0.16, 7));
  const branches = 6;
  for (let i = 0; i < branches; i++) {
    const ang = (i / branches) * Math.PI * 2 + rng() * 0.55;
    const len = 1.75 + rng() * 1.05;
    const start = V(t2.x * 0.8, 2.45 + rng() * 1.0, t2.z * 0.8);
    const mid = V(t2.x * 0.5 + Math.cos(ang) * len * 0.55, start.y + 0.9 + rng() * 0.45, t2.z * 0.5 + Math.sin(ang) * len * 0.55);
    const end = V(Math.cos(ang + (rng() - 0.5) * 0.45) * len, mid.y + 1.05 + rng() * 0.6, Math.sin(ang + (rng() - 0.5) * 0.45) * len);
    limbs.push(limb(start, mid, 0.13, 0.085, 6));
    limbs.push(limb(mid, end, 0.085, 0.035, 6));
    crowns.push(end.clone().add(V(0, 0.35, 0)));
    crowns.push(mid.clone().add(V(Math.cos(ang) * 0.5, 0.65, Math.sin(ang) * 0.5)));
    // two side twigs off the main limb
    for (const s of [-1, 1]) {
      const ta = ang + s * (0.55 + rng() * 0.3);
      const tl = 0.8 + rng() * 0.55;
      const tip = V(mid.x + Math.cos(ta) * tl, mid.y + 0.4 + rng() * 0.4, mid.z + Math.sin(ta) * tl);
      limbs.push(limb(mid, tip, 0.05, 0.022, 5));
      crowns.push(tip.clone().add(V(0, 0.22, 0)));
    }
  }
  crowns.push(V(0, t2.y + 2.7, 0));
  return { geo: mergeGeometries(limbs, false), crowns, small: false, height: 7.0 };
}

/**
 * Builds realistic instanced trees: merged branch skeletons and thousands of
 * alpha-cutout leaf cards. A light vertex sway animates the foliage.
 */
export function buildTrees(scene, trees, timeUniform, streamer) {
  const leafTex = makeLeafTexture();
  const barkTex = makeBarkTexture();
  const kits = [
    [makeTreeKit(101, false), makeTreeKit(202, false), makeTreeKit(303, false)],
    [makeTreeKit(404, true), makeTreeKit(505, true), makeTreeKit(606, true)],
  ];
  const leafGeoA = new THREE.PlaneGeometry(1, 1);
  const leafGeoB = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2);
  const cardGeo = mergeGeometries([leafGeoA, leafGeoB], false);

  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0xffffff, roughness: 0.96, metalness: 0 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex, color: 0xffffff, roughness: 0.86, metalness: 0, alphaTest: 0.32, side: THREE.DoubleSide,
  });
  leafMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         vec3 anchor = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
         float sway = sin(uTime * 1.35 + anchor.x * 0.23 + anchor.z * 0.17 + position.y * 2.2);
         transformed.x += sway * 0.035 * (uv.y + 0.25);
         transformed.z += cos(uTime * 1.05 + anchor.x * 0.19 + anchor.z * 0.21) * 0.028 * (uv.y + 0.25);
       #endif`
    );
  };
  leafMat.customProgramCacheKey = () => 'leaf-sway-v1';

  // group trees by grid cell and kit, so each cell is one streamed chunk
  const cells = new Map();
  for (const t of trees) {
    const idx = (t.small ? 3 : 0) + Math.floor((t.tone ?? 0.3) * 3) % 3;
    const cx = Math.floor(t.x / CELL_SIZE);
    const cz = Math.floor(t.z / CELL_SIZE);
    const ck = `${cx}|${cz}`;
    let cell = cells.get(ck);
    if (!cell) {
      cell = { x: (cx + 0.5) * CELL_SIZE, z: (cz + 0.5) * CELL_SIZE, kits: new Map() };
      cells.set(ck, cell);
    }
    let list = cell.kits.get(idx);
    if (!list) {
      list = [];
      cell.kits.set(idx, list);
    }
    list.push(t);
  }
  const leafPalette = [0xd8f5b8, 0xc4ee9e, 0xe2f7c2, 0xb6e890, 0xd0f2ac, 0xa8e284];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let cardCount = 0;
  const M = new THREE.Matrix4();
  const L = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  for (const cell of cells.values()) {
    const parts = [];
    for (const [idx, list] of cell.kits) {
      const kit = kits[idx < 3 ? 0 : 1][idx % 3];
      const part = { kit, trunks: [], leaves: [] };
      list.forEach((t, i) => {
        const s = t.s;
        dummy.position.set(t.x, 0, t.z);
        dummy.rotation.set(0, t.rot, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        part.trunks.push({
          matrix: dummy.matrix.clone(),
          color: 0.82 + ((t.tone ?? 0.3) * 0.3),
        });
        M.copy(dummy.matrix);
        const baseSize = kit.small ? 1.45 : 2.15;
        for (const c of kit.crowns) {
          // one big card per crown plus a second, smaller one tilted the other way
          for (let k = 0; k < 2; k++) {
            const off = baseSize * 0.22;
            e.set((Math.sin(t.rot + c.x * 3.1 + k * 2.1)) * 0.38, t.rot + c.z * 2.3 + k * 1.15, (Math.cos(c.z * 2.7 + k * 1.9)) * 0.34);
            q.setFromEuler(e);
            const size = baseSize * (k === 0 ? 1.0 : 0.72) * (0.86 + ((t.tone ?? 0.3) * 0.25));
            L.compose(
              new THREE.Vector3(c.x + Math.cos(k * 2.4 + c.z) * off, c.y + (k === 0 ? 0.1 : 0.28), c.z + Math.sin(k * 2.4 + c.y) * off),
              q,
              new THREE.Vector3(size, size * 0.9, size)
            );
            part.leaves.push({
              matrix: new THREE.Matrix4().multiplyMatrices(M, L),
              color: leafPalette[Math.floor((t.tone ?? 0.3) * 13 + k * 2 + c.x * 3) % leafPalette.length],
            });
            cardCount++;
          }
        }
      });
      parts.push(part);
    }

    let meshes = null;
    streamer.add({
      x: cell.x,
      z: cell.z,
      r: Math.SQRT1_2 * CELL_SIZE,
      load() {
        if (!meshes) {
          meshes = [];
          for (const part of parts) {
            const trunks = new THREE.InstancedMesh(part.kit.geo, barkMat, part.trunks.length);
            part.trunks.forEach((it, i) => {
              trunks.setMatrixAt(i, it.matrix);
              col.setScalar(it.color);
              trunks.setColorAt(i, col);
            });
            trunks.instanceMatrix.needsUpdate = true;
            if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true;
            trunks.castShadow = true;
            trunks.receiveShadow = true;
            trunks.name = 'tree-trunks';
            meshes.push(trunks);

            if (part.leaves.length) {
              const leaves = new THREE.InstancedMesh(cardGeo, leafMat, part.leaves.length);
              part.leaves.forEach((it, i) => {
                leaves.setMatrixAt(i, it.matrix);
                col.setHex(it.color);
                leaves.setColorAt(i, col);
              });
              leaves.instanceMatrix.needsUpdate = true;
              if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
              leaves.castShadow = true;
              leaves.receiveShadow = false;
              leaves.name = 'tree-leaves';
              meshes.push(leaves);
            }
          }
        }
        for (const m of meshes) scene.add(m);
      },
      unload() {
        if (!meshes) return;
        for (const m of meshes) {
          if (m.parent) m.parent.remove(m);
          m.dispose();
        }
      },
    });
  }

  return { trunks: cells.size, cards: cardCount, treeCells: cells.size };
}
