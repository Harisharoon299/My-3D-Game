import * as THREE from 'three';
import { Builder, plotMatrix, localPoint } from './Builder.js';
import { mulberry32 } from './textures.js';
import { buildTrees } from './Trees.js';
import { WorldModels } from './models.js';

const PI = Math.PI;
const HALF_PI = PI / 2;

// Natural, sun-bleached Pakistani house colours. Real PBR scans carry the surface detail.
const WALL_PALETTE = [
  0xf3ebdc, 0xeee6d7, 0xe9dcc6, 0xeadfcb, 0xe6e0d4, 0xf0e8da,
  0xe0d4c0, 0xe9dcc9, 0xf1ece2, 0xe5d8c2,
];
const WHITE_WALLS = [0xf6f3ec, 0xf1eee6, 0xeeebe3, 0xf4f0e7];
const BOUNDARY_PALETTE = [0xe2d8c6, 0xd8cdb9, 0xe6dccb, 0xcec3b1, 0xdcd2c2, 0xc9c1b3];
const ROOF_PALETTE = [0xc8c0b2, 0xbeb6a8, 0xd0c8ba, 0xb4ada0, 0xc2baad];
const DOOR_PALETTE = [0x5a3c26, 0x254e3a, 0x264663, 0x632d26, 0x4b3523, 0x2d555c];
const GATE_PALETTE = [0x335244, 0x2b3f55, 0x4b3a2a, 0x4e5357, 0x6b2426, 0x385a68];
const GLASS_PALETTE = [0x3b586b, 0x334c5c, 0x466579, 0x2c4250];

const POWER_POLE_Z = [];
for (let i = 0; i < 12; i++) POWER_POLE_Z.push(-150 + i * 27.2);

// Parked vehicles use real GLB models; each entry is one parked vehicle.
const VEHICLES = [
  { type: 'sedan', x: 87.0, z: 62, rot: 0, tint: 0xf2f2ef, desat: 0.9, bright: 1.22 },
  { type: 'hatchback', x: 97.2, z: -8, rot: PI, tint: 0xb9bec4, desat: 0.9, bright: 1.18 },
  { type: 'suv', x: 97.4, z: 132, rot: PI, tint: 0x4d5560, desat: 0.88, bright: 1.2 },
  { type: 'hatchback', x: 30.9, z: -35, rot: 0, tint: 0xf0efe9, desat: 0.9, bright: 1.24 },
  { type: 'sedan', x: 30.6, z: -52.2, rot: 0, tint: 0xe9e7df, desat: 0.9, bright: 1.22 },
  { type: 'hatchback', x: 30.7, z: -78.5, rot: 0, tint: 0xa9b6bd, desat: 0.9, bright: 1.2 },
  { type: 'motorcycle', x: 31.7, z: -63.5, rot: HALF_PI + 0.15, tint: 0x2f4f7a, desat: 0.5, bright: 1.0 },
  { type: 'sedan', x: 87.2, z: 22, rot: 0, tint: 0x9fa7ad, desat: 0.9, bright: 1.2 },
  { type: 'sedan', x: 97.0, z: 86, rot: PI, tint: 0x3e5876, desat: 0.86, bright: 1.25 },
  { type: 'pickup', x: 60, z: -116.2, rot: HALF_PI, tint: 0xe9e7e0, desat: 0.9, bright: 1.24 },
  { type: 'tuktuk', x: 25.9, z: -67, rot: PI, scale: 1.0, tint: 0xe0aa2c, desat: 0.35, bright: 0.95 },
  { type: 'tuktuk', x: 96.3, z: 92, rot: PI, tint: 0x2f6b4c, desat: 0.4, bright: 0.95 },
  { type: 'motorcycle', x: 24.4, z: -31, rot: HALF_PI + 0.1, tint: 0x8f2b25, desat: 0.6, bright: 1.05 },
  { type: 'moped', x: 22.9, z: -29, rot: HALF_PI - 0.08, tint: 0x8c2f28, desat: 0.55, bright: 1.02 },
  { type: 'moped', x: 79.7, z: -64, rot: 0.2, tint: 0x3a3d40, desat: 0.6, bright: 0.95 },
];

export async function buildWorld(scene, textures, materials, timeUniform, streamer) {
  const builder = new Builder();
  const rng = mulberry32(20261222);
  const colliders = [];
  const mapData = {
    roads: [],
    buildings: [],
    fields: [],
    trees: [],
    vehicles: [],
    landmarks: [],
    water: { x1: 176, x2: 900 },
    home: { x: -63.4, z: -35.0 },
  };
  const trees = [];
  const signMatCache = new Map();
  const worldModels = new WorldModels(scene, undefined, streamer);
  const modelsReady = Promise.all([
    worldModels.loadVehicleTypes([...new Set(VEHICLES.map((v) => v.type))]),
    worldModels.loadPowerPole(),
  ]);

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function addCollider(parent, lx, lz, w, d, h = 3, type = 'solid') {
    const e = parent.elements;
    const cx = e[0] * lx + e[8] * lz + e[12];
    const cz = e[2] * lx + e[10] * lz + e[14];
    const hx = Math.abs(e[0]) * (w / 2) + Math.abs(e[8]) * (d / 2);
    const hz = Math.abs(e[2]) * (w / 2) + Math.abs(e[10]) * (d / 2);
    colliders.push({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, h, type });
  }

  function addWorldCollider(cx, cz, w, d, h = 3, type = 'solid') {
    const col = { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h, type };
    colliders.push(col);
    return col;
  }

  function getSignMaterial(tex) {
    if (!signMatCache.has(tex)) {
      signMatCache.set(tex, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.6 }));
    }
    return signMatCache.get(tex);
  }

  function addSign(tex, parent, lx, ly, lz, w, h, extraRotY = 0) {
    const e = parent.elements;
    const pRot = Math.atan2(e[8], e[10]);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), getSignMaterial(tex));
    mesh.position.copy(localPoint(parent, lx, ly, lz));
    mesh.rotation.y = pRot + extraRotY;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    return mesh;
  }

  function addTree(x, z, opts = {}) {
    mapData.trees.push({ x, z, small: !!opts.small });
    trees.push({
      x, z,
      s: opts.s ?? 1,
      small: !!opts.small,
      rot: opts.rot ?? rng() * PI * 2,
      tone: rng(),
    });
  }

  function addBoundaryBoxes(parent, w, d, h, color, opts = {}) {
    const th = 0.26;
    const gateW = opts.gateW ?? 3.2;
    const wallKey = opts.key ?? 'plaster';
    const capCol = opts.capCol ?? 0xc9beab;
    const capH = 0.11;
    const trimCol = 0xbfb5a4;
    const frontSeg = (w - gateW) / 2;
    const pillarCol = opts.pillarCol ?? capCol;
    // sides with plinth, coping and intermediate piers
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 - th / 2);
      builder.box(wallKey, th, h, d, { x, y: h / 2, z: 0, uv: 2.4, color }, parent);
      builder.box('concrete', th + 0.07, 0.34, d + 0.04, { x, y: 0.17, z: 0, uv: 2.0, color: trimCol }, parent);
      builder.box('concrete', th + 0.14, capH, d + 0.14, { x, y: h + capH / 2, z: 0, uv: 1.8, color: capCol }, parent);
      const n = Math.max(1, Math.floor(d / 5.6));
      for (let i = 1; i < n; i++) {
        const z = -d / 2 + (i * d) / n;
        builder.box('concrete', th + 0.13, h + 0.14, 0.4, { x, y: (h + 0.14) / 2, z, uv: 2.0, color: pillarCol }, parent);
        builder.box('concrete', th + 0.22, 0.09, 0.52, { x, y: h + 0.185, z, uv: 1.6, color: capCol }, parent);
      }
      addCollider(parent, x, 0, th, d, h + capH + 0.1, 'wall');
    }
    // back
    builder.box(wallKey, w, h, th, { x: 0, y: h / 2, z: -d / 2 + th / 2, uv: 2.4, color }, parent);
    builder.box('concrete', w + 0.07, 0.34, th + 0.05, { x: 0, y: 0.17, z: -d / 2 + th / 2, uv: 2.0, color: trimCol }, parent);
    builder.box('concrete', w + 0.14, capH, th + 0.14, { x: 0, y: h + capH / 2, z: -d / 2 + th / 2, uv: 1.8, color: capCol }, parent);
    addCollider(parent, 0, -d / 2 + th / 2, w, th, h + capH + 0.1, 'wall');
    // front (left and right of gate)
    for (const sx of [-1, 1]) {
      const cx = sx * (gateW / 2 + frontSeg / 2);
      const z = d / 2 - th / 2;
      builder.box(wallKey, frontSeg, h, th, { x: cx, y: h / 2, z, uv: 2.4, color }, parent);
      builder.box('concrete', frontSeg + 0.04, 0.34, th + 0.07, { x: cx, y: 0.17, z, uv: 2.0, color: trimCol }, parent);
      builder.box('concrete', frontSeg + 0.16, capH, th + 0.14, { x: cx, y: h + capH / 2, z, uv: 1.8, color: capCol }, parent);
      const n = Math.max(1, Math.floor(frontSeg / 4.4));
      for (let i = 1; i < n; i++) {
        const px = sx * (gateW / 2 + (i * frontSeg) / n);
        builder.box('concrete', 0.42, h + 0.16, th + 0.13, { x: px, y: (h + 0.16) / 2, z, uv: 2.0, color: pillarCol }, parent);
        builder.box('concrete', 0.54, 0.1, th + 0.24, { x: px, y: h + 0.205, z, uv: 1.6, color: capCol }, parent);
      }
      addCollider(parent, cx, z, frontSeg, th, h + capH + 0.1, 'wall');
    }
    // gate posts with moulded caps and a small lantern each
    for (const sx of [-1, 1]) {
      const px = sx * (gateW / 2 + 0.04);
      const pz = d / 2 - th / 2;
      builder.box('concrete', 0.5, h + 0.62, 0.5, { x: px, y: (h + 0.62) / 2, z: pz, uv: 2.0, color: capCol }, parent);
      builder.box('concrete', 0.64, 0.11, 0.64, { x: px, y: h + 0.67, z: pz, uv: 1.6, color: 0xd6ccba }, parent);
      builder.box('concrete', 0.7, 0.08, 0.7, { x: px, y: h + 0.765, z: pz, uv: 1.6, color: 0xd6ccba }, parent);
      builder.box('metal', 0.2, 0.26, 0.2, { x: px, y: h + 0.94, z: pz, color: 0x2f3336 }, parent);
      builder.box('lamp', 0.15, 0.16, 0.15, { x: px, y: h + 0.92, z: pz, color: 0xffe9bd }, parent);
      builder.box('metal', 0.25, 0.05, 0.25, { x: px, y: h + 1.085, z: pz, color: 0x2f3336 }, parent);
    }
  }

  function addGate(parent, frontZ, gateW, color, h = 2.0) {
    const innerW = gateW - 0.88;
    const z = frontZ - 0.36;
    const y0 = 0.14;
    // welded frame
    builder.box('metal', innerW + 0.08, 0.085, 0.085, { x: 0, y: y0 + h, z, color }, parent);
    builder.box('metal', innerW + 0.08, 0.085, 0.085, { x: 0, y: y0 + 0.06, z, color }, parent);
    for (const sx of [-1, 1]) {
      builder.box('metal', 0.09, h + 0.04, 0.09, { x: sx * (innerW / 2), y: y0 + h / 2 + 0.02, z, color }, parent);
    }
    builder.box('metal', 0.075, h, 0.095, { x: 0, y: y0 + h / 2, z, color }, parent);
    // vertical slats with narrow gaps read as a real sheeted gate
    const slats = Math.max(8, Math.round(innerW / 0.16));
    for (let i = 0; i < slats; i++) {
      const gx = -innerW / 2 + 0.08 + (i * (innerW - 0.16)) / (slats - 1);
      builder.box('metal', 0.092, h - 0.12, 0.032, { x: gx, y: y0 + h / 2 + 0.01, z: z + 0.045, color }, parent);
    }
    // mid rail, X-brace and handles
    builder.box('metal', innerW, 0.065, 0.04, { x: 0, y: y0 + h * 0.52, z: z + 0.075, color }, parent);
    builder.box('metal', innerW * 0.48, 0.05, 0.032, { x: -innerW * 0.25, y: y0 + h * 0.5, z: z + 0.08, rz: 0.36, color }, parent);
    builder.box('metal', innerW * 0.48, 0.05, 0.032, { x: innerW * 0.25, y: y0 + h * 0.5, z: z + 0.08, rz: -0.36, color }, parent);
    for (const sx of [-1, 1]) {
      builder.box('metal', 0.055, 0.24, 0.1, { x: sx * 0.13, y: y0 + 1.08, z: z + 0.11, color: 0xb9b6ab }, parent);
    }
    builder.box('metal', 0.15, 0.09, 0.11, { x: 0, y: y0 + 1.22, z: z + 0.12, color: 0x24272a }, parent);
  }

  // ---------------------------------------------------------------------------
  // Roads
  // ---------------------------------------------------------------------------
  // Karachi street plan: the colony grid becomes the old city, with Shahrah-e-Faisal
  // on the east side, Empress Market, Mazar-e-Quaid, Teen Talwar and Sea View.
  const ROADS = [
    { name: 'Shahrah-e-Faisal', x1: 92, z1: -250, x2: 92, z2: 250, width: 13.5, main: true, sw: 2.0 },
    { name: 'Karachi Northern Bypass', x1: -104, z1: -214, x2: 92, z2: -214, width: 6.0, sw: 1.0 },
    { name: 'Korangi Road', x1: -104, z1: -160, x2: 92, z2: -160, width: 6.4, sw: 1.05 },
    { name: 'Lyari Link Road', x1: -100, z1: -214, x2: -100, z2: -10, width: 6.0, sw: 1.0 },
    { name: 'Burns Road', x1: -60, z1: -214, x2: -60, z2: -10, width: 5.6, sw: 1.0 },
    { name: 'M.A. Jinnah Road', x1: -16, z1: -214, x2: -16, z2: 48, width: 5.6, sw: 1.0 },
    { name: 'I.I. Chundrigar Road', x1: 28, z1: -214, x2: 28, z2: 168, width: 6.2, sw: 1.1 },
    { name: 'Korangi Industrial Road', x1: 28, z1: -118, x2: 92, z2: -118, width: 5.6, sw: 1.0 },
    { name: 'Zaibunnisa Street', x1: -60, z1: -88, x2: 28, z2: -88, width: 5.2, sw: 0.95 },
    { name: 'Jinnah Avenue', x1: -100, z1: -10, x2: 28, z2: -10, width: 6.2, sw: 1.05 },
    { name: 'Clifton Road', x1: -100, z1: 48, x2: 28, z2: 48, width: 5.8, sw: 1.0 },
    { name: 'Bath Island Road', x1: -72, z1: 48, x2: -72, z2: 162, width: 5.2, sw: 0.95 },
    { name: 'Saddar Road', x1: -20, z1: 48, x2: -20, z2: 122, width: 5.2, sw: 0.95 },
    { name: 'Sea View Road', x1: -72, z1: 122, x2: 28, z2: 122, width: 5.6, sw: 1.0 },
    { name: 'Beach Avenue', x1: -72, z1: 162, x2: -14, z2: 162, width: 4.8, sw: 0.9 },
  ];

  function isHorizontal(r) {
    return Math.abs(r.z2 - r.z1) < 0.01;
  }

  function crossHalfAt(road, horizontal, node) {
    let max = 0;
    for (const s of ROADS) {
      if (s === road || isHorizontal(s) === horizontal) continue;
      if (horizontal) {
        // s is vertical at x = s.x1
        if (Math.abs(node - s.x1) < 0.01 &&
            s.x1 > road.x1 - road.width && s.x1 < road.x2 + road.width &&
            s.z1 - s.width < road.z1 && road.z1 < s.z2 + s.width) {
          max = Math.max(max, s.width / 2);
        }
      } else if (Math.abs(node - s.z1) < 0.01 &&
                 s.z1 > road.z1 - road.width && s.z1 < road.z2 + road.width &&
                 s.x1 - s.width < road.x1 && road.x1 < s.x2 + s.width) {
        max = Math.max(max, s.width / 2);
      }
    }
    return max;
  }

  function gapAt(road, horizontal, node) {
    const cross = crossHalfAt(road, horizontal, node);
    return cross > 0 ? cross + 0.35 : 0.4;
  }

  function buildRoads() {
    for (const r of ROADS) {
      const horizontal = isHorizontal(r);
      const a0 = horizontal ? r.x1 : r.z1;
      const a1 = horizontal ? r.x2 : r.z2;
      const nodes = [a0, a1];
      for (const s of ROADS) {
        if (s === r || isHorizontal(s) === horizontal) continue;
        if (horizontal) {
          if (s.x1 > a0 - 0.01 && s.x1 < a1 + 0.01 &&
              s.z1 - s.width < r.z1 && r.z1 < s.z2 + s.width) nodes.push(s.x1);
        } else if (s.z1 > a0 - 0.01 && s.z1 < a1 + 0.01 &&
                   s.x1 - s.width < r.x1 && r.x1 < s.x2 + s.width) nodes.push(s.z1);
      }
      nodes.sort((a, b) => a - b);
      const unique = [];
      for (const n of nodes) if (!unique.length || Math.abs(n - unique[unique.length - 1]) > 0.05) unique.push(n);

      mapData.roads.push({ x1: r.x1, z1: r.z1, x2: r.x2, z2: r.z2, width: r.width, main: !!r.main, name: r.name });

      for (let i = 0; i < unique.length - 1; i++) {
        const a = unique[i];
        const b = unique[i + 1];
        const len = b - a;
        if (len < 0.2) continue;
        const mid = (a + b) / 2;
        const ga = gapAt(r, horizontal, a);
        const gb = gapAt(r, horizontal, b);

        // asphalt slab
        if (horizontal) {
          builder.box('asphalt', len + 0.02, 0.06, r.width, { x: mid, y: 0.005, z: r.z1, uv: 3.4, color: 0xabadae });
        } else {
          builder.box('asphalt', r.width, 0.06, len + 0.02, { x: r.x1, y: 0.005, z: mid, uv: 3.4, color: 0xabadae });
        }

        // paved sidewalks with a raised concrete kerb, clipped back at junctions
        const sLen = len - ga - gb;
        if (sLen > 0.7) {
          const sMid = (a + ga + b - gb) / 2;
          const sw = r.sw;
          for (const side of [-1, 1]) {
            const col = [0xf0e8da, 0xe6ddcf, 0xece3d6, 0xf3ebde][Math.floor(rng() * 4)];
            if (horizontal) {
              builder.box('pavers', sLen, 0.16, sw, { x: sMid, y: 0.012, z: r.z1 + side * (r.width / 2 + sw / 2), uv: 1.9, color: col });
              builder.box('concrete', sLen + 0.02, 0.22, 0.15, { x: sMid, y: 0.012, z: r.z1 + side * (r.width / 2 + 0.04), uv: 1.7, color: 0xc7bfb1 });
            } else {
              builder.box('pavers', sw, 0.16, sLen, { x: r.x1 + side * (r.width / 2 + sw / 2), y: 0.012, z: sMid, uv: 1.9, color: col });
              builder.box('concrete', 0.15, 0.22, sLen + 0.02, { x: r.x1 + side * (r.width / 2 + 0.04), y: 0.012, z: sMid, uv: 1.7, color: 0xc7bfb1 });
            }
            // green grass verge and small street trees outside the sidewalk
            const gw = 2.5;
            const off = r.width / 2 + sw + gw / 2 + 0.12;
            const gcol = [0x54a034, 0x62ac3c, 0x4b9630, 0x6bb544][Math.floor(rng() * 4)];
            if (horizontal) {
              builder.box('field', sLen, 0.03, gw, { x: sMid, y: 0.008, z: r.z1 + side * off, uv: 6, color: gcol });
            } else {
              builder.box('field', gw, 0.03, sLen, { x: r.x1 + side * off, y: 0.008, z: sMid, uv: 6, color: gcol });
            }
            for (let ts = 4 + rng() * 8; ts < sLen - 4; ts += 16 + rng() * 12) {
              const tx = horizontal ? a + ga + ts : r.x1 + side * off;
              const tz = horizontal ? r.z1 + side * off : a + ga + ts;
              addTree(tx + (rng() - 0.5) * 0.6, tz + (rng() - 0.5) * 0.6, { small: rng() < 0.75, s: 0.72 + rng() * 0.4 });
            }
          }
        }

        const m0 = a + ga;
        const m1 = b - gb;
        const ml = m1 - m0;
        if (ml < 1.2) continue;

        if (r.main) {
          // double yellow centre, white edge lines, dashed lanes
          for (const [off, col, wdt] of [[-0.15, 0xe0b437, 0.1], [0.15, 0xe0b437, 0.1], [-6.1, 0xe7e4d9, 0.11], [6.1, 0xe7e4d9, 0.11]]) {
            builder.box('paint', wdt, 0.012, ml, { x: r.x1 + off, y: 0.041, z: (m0 + m1) / 2, color: col });
          }
          for (const off of [-3.25, 3.25]) {
            for (let s = m0 + 0.6; s + 2.0 < m1; s += 6.4) {
              builder.box('paint', 0.1, 0.012, 2.0, { x: r.x1 + off, y: 0.041, z: s + 1.0, color: 0xe5e1d5 });
            }
          }
        } else {
          const step = 5.6;
          for (let s = m0 + 0.7; s + 2.1 < m1; s += step) {
            if (horizontal) builder.box('paint', 2.1, 0.012, 0.1, { x: s + 1.05, y: 0.041, z: r.z1, color: 0xdad4c4 });
            else builder.box('paint', 0.1, 0.012, 2.1, { x: r.x1, y: 0.041, z: s + 1.05, color: 0xdad4c4 });
          }
        }
      }
    }

    // manhole covers and tar repair patches break up the long asphalt surfaces
    const covers = [
      [92.4, 34, 0], [91.4, -58, 0], [28.7, -44, 0], [27.3, 96, 0], [-38, -10.7, 1], [58, -118.4, 1],
      [91.8, 150, 0], [-28.8, 48.4, 1], [28.6, 132, 0],
    ];
    for (const [cx, cz, horiz] of covers) {
      builder.cyl('metal', 0.37, 0.37, 0.018, 14, { x: cx, y: 0.044, z: cz, color: 0x4a4741 });
      builder.torus('metal', 0.3, 0.025, 5, 16, { x: cx, y: 0.055, z: cz, rx: HALF_PI, color: 0x6a655d });
      builder.box('metal', 0.42, 0.012, 0.035, { x: cx, y: 0.055, z: cz, ry: horiz ? 0.4 : 1.2, color: 0x2f2d2a });
    }
    const patches = [
      [90.2, 46, 0, 0.8, 2.6], [93.6, -36, 0, 1.1, 3.4], [26.2, -16, 0, 0.7, 2.2], [29.8, 58, 0, 0.9, 2.8],
      [-52, -11.6, 1, 2.6, 0.7], [62, -116.6, 1, 3.2, 0.8], [92.6, 108, 0, 0.9, 2.2], [-58, 46.8, 1, 2.2, 0.65],
    ];
    for (const [px, pz, horiz, pw, pd] of patches) {
      builder.box('solidDark', horiz ? pd : pw, 0.006, horiz ? pw : pd, { x: px, y: 0.039, z: pz, color: 0x55575a });
    }

    // Curved link at the south end (V3 to Hub Dam Road), as in the satellite view
    addLinkRoad(28, 166, 58, 179, 5.2, 0.85);
    addLinkRoad(58, 179, 92, 183, 5.2, 0.85);
  }

  function addLinkRoad(x1, z1, x2, z2, width, sw) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const rot = Math.atan2(dx, dz);
    const parent = plotMatrix((x1 + x2) / 2, (z1 + z2) / 2, rot);
    builder.box('asphalt', width, 0.06, len + 0.1, { x: 0, y: 0.005, z: 0, uv: 3.4, color: 0xabadae }, parent);
    for (const side of [-1, 1]) {
      builder.box('pavers', sw, 0.16, len - 1.0, { x: side * (width / 2 + sw / 2), y: 0.012, z: 0, uv: 1.9, color: 0xd6cdbf }, parent);
      builder.box('concrete', 0.15, 0.22, len - 1.0, { x: side * (width / 2 + 0.04), y: 0.012, z: 0, uv: 1.7, color: 0xc7bfb1 }, parent);
    }
    for (let s = -len / 2 + 2.0; s + 2.0 < len / 2 - 1.0; s += 5.6) {
      builder.box('paint', 0.1, 0.012, 2.0, { x: 0, y: 0.041, z: s + 1.0, color: 0xdad4c4 }, parent);
    }
    mapData.roads.push({ x1, z1, x2, z2, width, main: false, name: 'Clifton Bridge Link' });
  }

  // ---------------------------------------------------------------------------
  // Houses and other plots
  // ---------------------------------------------------------------------------
  const addHouse = (spec) => {
    const { x, z, w, d, rot = 0, floors = 1, style = 'plaster' } = spec;
    const parent = plotMatrix(x, z, rot);
    const rr = mulberry32(spec.seed ?? Math.floor(rng() * 1e9));
    const whiteHouse = !spec.color && style !== 'brick' && rr() < 0.5;
    const wallCol = spec.color ?? (whiteHouse ? WHITE_WALLS[Math.floor(rr() * WHITE_WALLS.length)] : WALL_PALETTE[Math.floor(rr() * WALL_PALETTE.length)]);
    const wallBound = spec.boundColor ?? BOUNDARY_PALETTE[Math.floor(rr() * BOUNDARY_PALETTE.length)];
    const roofCol = ROOF_PALETTE[Math.floor(rr() * ROOF_PALETTE.length)];
    const doorCol = DOOR_PALETTE[Math.floor(rr() * DOOR_PALETTE.length)];
    const gateCol = GATE_PALETTE[Math.floor(rr() * GATE_PALETTE.length)];
    const glassCol = GLASS_PALETTE[Math.floor(rr() * GLASS_PALETTE.length)];
    const wallKey = style === 'brick' ? 'brick' : (whiteHouse ? 'plasterWhite' : 'plaster');
    const wallUv = style === 'brick' ? 1.7 : 2.3;
    const frameCol = 0xe9e4da;
    const trimCol = 0xbdb5a7;
    const boundKey = rr() < 0.16 ? 'concrete' : (rr() < 0.62 ? 'plasterWhite' : 'plaster');
    const side = rr() < 0.5 ? 1 : -1;

    // outer boundary wall with a gate
    const bH = 2.15;
    addBoundaryBoxes(parent, w, d, bH, wallBound, { gateW: 3.2, key: boundKey, pillarCol: 0xcfc5b4, capCol: 0xc4b9a7 });
    const gateW = 3.2;
    if (!spec.openGate) {
      addGate(parent, d / 2, gateW, gateCol, 2.0);
      addCollider(parent, 0, d / 2 - 0.2, gateW, 0.32, 2.8, 'gate');
    }

    // main footprint inside the plot
    const bw = w - 3.6;
    const frontYard = Math.min(5.2, d * 0.25);
    const backYard = 2.6;
    const bd = d - frontYard - backYard;
    const zc = -d / 2 + backYard + bd / 2;
    const zf = zc + bd / 2;
    const zb = zc - bd / 2;

    builder.box('concrete', bw + 0.26, 0.42, bd + 0.26, { x: 0, y: 0.21, z: zc, uv: 2.0, color: 0xa39a8d }, parent);
    const wallH = floors * 3.5;
    builder.box(wallKey, bw, wallH, bd, { x: 0, y: 0.42 + wallH / 2, z: zc, uv: wallUv, color: wallCol }, parent);

    // plinth band, corner pilasters and floor string courses give the facade real depth
    builder.box('concrete', bw + 0.08, 0.24, 0.07, { x: 0, y: 0.55, z: zf + 0.035, uv: 1.8, color: trimCol }, parent);
    for (const sx of [-1, 1]) {
      builder.box(wallKey, 0.38, wallH + 0.1, 0.16, { x: sx * (bw / 2 - 0.12), y: 0.42 + wallH / 2, z: zf + 0.035, uv: wallUv, color: wallCol }, parent);
      builder.box(wallKey, 0.16, wallH + 0.1, 0.38, { x: sx * (bw / 2 + 0.02), y: 0.42 + wallH / 2, z: zf - 0.12, uv: wallUv, color: wallCol }, parent);
      builder.box('concrete', 0.2, 0.16, 0.46, { x: sx * (bw / 2 - 0.12), y: 0.84, z: zf + 0.05, uv: 1.4, color: trimCol }, parent);
    }
    builder.box('concrete', bw + 0.09, 0.2, 0.08, { x: 0, y: 0.42 + 3.5, z: zf + 0.045, uv: 1.8, color: trimCol }, parent);
    if (floors > 1) {
      builder.box('concrete', bw + 0.2, 0.2, bd + 0.2, { x: 0, y: 0.42 + 3.5, z: zc, uv: 2.0, color: trimCol }, parent);
      builder.box('paint', bw + 0.05, 0.16, 0.05, { x: 0, y: 0.42 + 3.5 - 0.16, z: zf + 0.08, color: 0x8e8578 }, parent);
      builder.box('paint', bw + 0.05, 0.16, 0.05, { x: 0, y: 0.42 + 3.5 + 0.16, z: zf + 0.08, color: 0x8e8578 }, parent);
    }

    const roofBase = 0.42 + wallH;
    const slabTop = roofBase + 0.24;
    builder.box('roof', bw + 0.35, 0.24, bd + 0.35, { x: 0, y: roofBase + 0.12, z: zc, uv: 2.8, color: roofCol }, parent);
    const pW = bw + 0.35;
    const pD = bd + 0.35;
    const pH = 0.68;
    builder.box(wallKey, pW, pH, 0.18, { x: 0, y: slabTop + pH / 2, z: zc + pD / 2 - 0.09, uv: wallUv, color: wallCol }, parent);
    builder.box(wallKey, pW, pH, 0.18, { x: 0, y: slabTop + pH / 2, z: zc - pD / 2 + 0.09, uv: wallUv, color: wallCol }, parent);
    builder.box(wallKey, 0.18, pH, pD, { x: pW / 2 - 0.09, y: slabTop + pH / 2, z: zc, uv: wallUv, color: wallCol }, parent);
    builder.box(wallKey, 0.18, pH, pD, { x: -pW / 2 + 0.09, y: slabTop + pH / 2, z: zc, uv: wallUv, color: wallCol }, parent);
    // pale coping stones along every parapet edge
    const copeCol = 0xd3c9b9;
    for (const sz of [-1, 1]) builder.box('concrete', pW + 0.12, 0.075, 0.26, { x: 0, y: slabTop + pH + 0.037, z: zc + sz * (pD / 2 - 0.09), uv: 1.7, color: copeCol }, parent);
    for (const sx of [-1, 1]) builder.box('concrete', 0.26, 0.075, pD + 0.12, { x: sx * (pW / 2 - 0.09), y: slabTop + pH + 0.037, z: zc, uv: 1.7, color: copeCol }, parent);
    const parapetTop = slabTop + pH + 0.075;
    // rain-water downpipe on the front corner
    builder.box('metal', 0.075, wallH + pH, 0.075, { x: -side * (bw / 2 - 0.32), y: 0.42 + (wallH + pH) / 2, z: zf + 0.095, color: 0x736c60 }, parent);

    // front door + canopy + step
    const doorX = -side * bw * 0.27;
    const baseY = 0.42;
    builder.box('paint', 1.42, 2.6, 0.1, { x: doorX, y: baseY + 1.3, z: zf + 0.035, color: frameCol }, parent);
    builder.box('wood', 1.12, 2.32, 0.1, { x: doorX, y: baseY + 1.16, z: zf + 0.095, uv: 1.2, color: doorCol }, parent);
    for (const py of [0.78, 1.72]) {
      for (const px of [-0.25, 0.25]) {
        builder.box('wood', 0.4, py < 1 ? 0.72 : 0.92, 0.045, { x: doorX + px, y: baseY + py, z: zf + 0.16, uv: 0.9, color: doorCol }, parent);
      }
    }
    builder.box('metal', 0.055, 0.2, 0.065, { x: doorX + 0.42, y: baseY + 1.1, z: zf + 0.19, color: 0xd7b25a }, parent);
    builder.box('metal', 0.16, 0.05, 0.08, { x: doorX + 0.37, y: baseY + 1.12, z: zf + 0.2, color: 0xd7b25a }, parent);
    builder.box('concrete', 1.95, 0.18, 1.0, { x: doorX, y: 0.09, z: zf + 0.52, uv: 1.6, color: trimCol }, parent);
    builder.box('concrete', 2.1, 0.14, 1.08, { x: doorX, y: baseY + 2.72, z: zf + 0.48, uv: 1.6, color: trimCol }, parent);
    // electric meter, conduit and entrance light beside the door
    builder.box('metal', 0.34, 0.44, 0.12, { x: doorX + side * 1.02, y: 1.75, z: zf + 0.075, color: 0x9c9d98 }, parent);
    builder.box('paint', 0.2, 0.26, 0.03, { x: doorX + side * 1.02, y: 1.75, z: zf + 0.145, color: 0x2c3134 }, parent);
    builder.box('paint', 0.055, 1.45, 0.055, { x: doorX + side * 1.02, y: 2.7, z: zf + 0.06, color: 0x87857d }, parent);
    builder.box('metal', 0.16, 0.1, 0.22, { x: doorX + side * 0.92, y: 2.42, z: zf + 0.12, color: 0x34383b }, parent);
    builder.box('lamp', 0.11, 0.1, 0.16, { x: doorX + side * 0.92, y: 2.36, z: zf + 0.16, color: 0xffe8b8 }, parent);

    const addFrontWindow = (wx, wy, ww = 1.28, wh = 1.36) => {
      // two-layer moulded surround
      builder.box('concrete', ww + 0.38, wh + 0.4, 0.055, { x: wx, y: wy, z: zf + 0.035, uv: 1.5, color: 0xd6cec0 }, parent);
      builder.box('paint', ww + 0.22, wh + 0.22, 0.075, { x: wx, y: wy, z: zf + 0.065, color: frameCol }, parent);
      builder.box('glass', ww, wh, 0.06, { x: wx, y: wy, z: zf + 0.085, color: glassCol }, parent);
      // dark reflective reveal behind the glass so the window reads as an interior, not a mirror
      builder.box('paint', ww - 0.12, wh - 0.12, 0.015, { x: wx, y: wy, z: zf + 0.105, color: 0x121b22 }, parent);
      builder.box('metal', 0.06, wh, 0.05, { x: wx, y: wy, z: zf + 0.14, color: 0x3f4447 }, parent);
      builder.box('metal', ww, 0.06, 0.05, { x: wx, y: wy, z: zf + 0.14, color: 0x3f4447 }, parent);
      // security grille
      for (let i = -4; i <= 4; i++) {
        builder.box('metal', 0.026, wh + 0.04, 0.03, { x: wx + (i * ww) / 9.2, y: wy, z: zf + 0.165, color: 0x4c5053 }, parent);
      }
      for (const gy of [-wh * 0.27, 0.06, wh * 0.3]) {
        builder.box('metal', ww + 0.02, 0.032, 0.035, { x: wx, y: wy + gy, z: zf + 0.17, color: 0x4c5053 }, parent);
      }
      // projecting sill and chhajja (sunshade) with brackets
      builder.box('concrete', ww + 0.58, 0.095, 0.34, { x: wx, y: wy - wh / 2 - 0.14, z: zf + 0.17, uv: 1.5, color: 0xd0c7b8 }, parent);
      builder.box('concrete', ww + 0.72, 0.1, 0.62, { x: wx, y: wy + wh / 2 + 0.28, z: zf + 0.31, uv: 1.5, color: 0xcfc6b7 }, parent);
      for (const bx of [-ww / 2 - 0.18, ww / 2 + 0.18]) {
        builder.box('concrete', 0.08, 0.26, 0.42, { x: wx + bx, y: wy + wh / 2 + 0.11, z: zf + 0.21, uv: 1.2, color: trimCol }, parent);
      }
    };

    const addSideWindow = (sx, wy, ww = 1.25, wh = 1.36) => {
      const xx = sx * (bw / 2);
      const zz = zc + bd * 0.18;
      builder.box('concrete', 0.05, wh + 0.36, ww + 0.36, { x: xx + sx * 0.03, y: wy, z: zz, uv: 1.5, color: 0xd4ccbf }, parent);
      builder.box('paint', 0.07, wh + 0.22, ww + 0.22, { x: xx + sx * 0.055, y: wy, z: zz, color: frameCol }, parent);
      builder.box('glass', 0.06, wh, ww, { x: xx + sx * 0.085, y: wy, z: zz, color: glassCol }, parent);
      builder.box('paint', 0.015, wh - 0.12, ww - 0.12, { x: xx + sx * 0.1, y: wy, z: zz, color: 0x121b22 }, parent);
      builder.box('metal', 0.05, wh, 0.06, { x: xx + sx * 0.135, y: wy, z: zz, color: 0x3f4447 }, parent);
      for (const gy of [-wh * 0.28, 0.04, wh * 0.28]) {
        builder.box('metal', 0.04, 0.04, ww + 0.06, { x: xx + sx * 0.14, y: wy + gy, z: zz, color: 0x4c5053 }, parent);
      }
      builder.box('concrete', 0.4, 0.09, ww + 0.6, { x: xx + sx * 0.16, y: wy - wh / 2 - 0.12, z: zz, uv: 1.5, color: trimCol }, parent);
      builder.box('concrete', 0.62, 0.095, ww + 0.75, { x: xx + sx * 0.27, y: wy + wh / 2 + 0.26, z: zz, uv: 1.5, color: 0xcfc6b7 }, parent);
    };

    // ground floor front windows (the side opposite the door)
    addFrontWindow(side * 0.075 * bw, baseY + 1.55);
    addFrontWindow(side * 0.335 * bw, baseY + 1.55);

    if (floors === 2) {
      const upperY = baseY + 3.5 + 1.55;
      addFrontWindow(-bw * 0.3, upperY, 1.2, 1.4);
      addFrontWindow(0, upperY, 1.2, 1.4);
      addFrontWindow(bw * 0.3, upperY, 1.2, 1.4);
    }

    for (let f = 0; f < floors; f++) {
      const wy = baseY + f * 3.5 + 1.55;
      addSideWindow(1, wy);
      addSideWindow(-1, wy);
    }

    // projecting balcony on some two-storey houses, with balusters and brackets
    if (floors === 2 && rr() < 0.55) {
      const bx = side * bw * 0.3;
      const bwid = bw * 0.3;
      const by = baseY + 3.5 + 1.02;
      builder.box('concrete', bwid + 0.28, 0.17, 1.22, { x: bx, y: by, z: zf + 0.6, uv: 1.6, color: trimCol }, parent);
      builder.box('paint', bwid + 0.32, 0.1, 0.08, { x: bx, y: by - 0.1, z: zf + 1.2, color: 0x8d8477 }, parent);
      for (const sxx of [-1, 1]) {
        builder.box('concrete', 0.16, 0.34, 0.8, { x: bx + sxx * (bwid / 2 - 0.2), y: by - 0.26, z: zf + 0.36, uv: 1.2, color: trimCol }, parent);
      }
      const railY = by + 0.96;
      builder.box('metal', bwid + 0.24, 0.065, 0.07, { x: bx, y: railY, z: zf + 1.2, color: 0x3c4347 }, parent);
      builder.box('metal', bwid + 0.24, 0.045, 0.05, { x: bx, y: by + 0.16, z: zf + 1.2, color: 0x3c4347 }, parent);
      const balusters = Math.round(bwid / 0.17);
      for (let i = 0; i <= balusters; i++) {
        builder.box('metal', 0.034, 0.84, 0.034, { x: bx - bwid / 2 - 0.05 + (i * (bwid + 0.1)) / balusters, y: by + 0.56, z: zf + 1.2, color: 0x333a3e }, parent);
      }
      for (const sxx of [-1, 1]) {
        const rx = bx + sxx * (bwid / 2 + 0.1);
        builder.box('metal', 0.07, 0.065, 1.26, { x: rx, y: railY, z: zf + 0.59, color: 0x3c4347 }, parent);
        for (let i = 1; i < 6; i++) {
          builder.box('metal', 0.034, 0.84, 0.034, { x: rx, y: by + 0.56, z: zf + 0.04 + (i * 1.08) / 6, color: 0x333a3e }, parent);
        }
      }
    }

    // stair penthouse on the roof, with door surround and roof slab overhang
    const px = bw * 0.24;
    const pz = zc - bd * 0.2;
    builder.box(wallKey, 2.5, 2.3, 2.8, { x: px, y: slabTop + 1.15, z: pz, uv: wallUv, color: wallCol }, parent);
    builder.box('concrete', 2.82, 0.15, 3.12, { x: px, y: slabTop + 2.38, z: pz, uv: 1.8, color: 0xcfc5b5 }, parent);
    builder.box('roof', 2.46, 0.09, 2.76, { x: px, y: slabTop + 2.5, z: pz, uv: 2.6, color: 0xb7afa2 }, parent);
    builder.box('paint', 1.08, 2.12, 0.09, { x: px, y: slabTop + 1.13, z: pz + 1.435, color: frameCol }, parent);
    builder.box('wood', 0.86, 1.92, 0.08, { x: px, y: slabTop + 1.07, z: pz + 1.48, uv: 1.2, color: doorCol }, parent);
    builder.box('paint', 0.06, 0.72, 0.88, { x: px - 1.265, y: slabTop + 1.55, z: pz + 0.25, color: frameCol }, parent);
    builder.box('glass', 0.065, 0.56, 0.72, { x: px - 1.29, y: slabTop + 1.55, z: pz + 0.25, color: glassCol }, parent);

    // water tanks on raised steel/concrete stands
    const tankColors = [0xe9e7e0, 0x1f2022, 0xd9d6ce];
    const tankCount = rr() < 0.42 ? 2 : 1;
    for (let t = 0; t < tankCount; t++) {
      const tx = -bw * 0.25 + t * 1.6;
      const tz = zc - bd * 0.04 - t * 0.55;
      for (const ox of [-0.32, 0.32]) for (const oz of [-0.32, 0.32]) {
        builder.box('metal', 0.07, 0.42, 0.07, { x: tx + ox, y: slabTop + 0.21, z: tz + oz, color: 0x4e5254 }, parent);
      }
      builder.box('concrete', 0.96, 0.1, 0.96, { x: tx, y: slabTop + 0.47, z: tz, uv: 1.5, color: trimCol }, parent);
      builder.cyl('paint', 0.58, 0.58, 1.22, 14, { x: tx, y: slabTop + 0.52 + 0.61, z: tz, color: tankColors[Math.floor(rr() * tankColors.length)] }, parent);
      builder.cyl('metal', 0.22, 0.24, 0.08, 10, { x: tx, y: slabTop + 0.52 + 1.26, z: tz, color: 0x555a5d }, parent);
    }

    // satellite dish on many roofs
    if (rr() < 0.62) {
      const dx = -bw * 0.3 + rr() * 0.3;
      const dz = zc + bd * 0.2;
      builder.cyl('metal', 0.03, 0.035, 1.25, 6, { x: dx, y: slabTop + 0.625, z: dz, color: 0x777a7a }, parent);
      builder.sphere('metal', 0.34, 10, 6, { x: dx, y: slabTop + 1.3, z: dz, rx: -0.9, rz: 0.35, thetaLength: 1.15, sz: 0.42, color: 0xd6d6d0 }, parent);
      builder.box('metal', 0.05, 0.05, 0.35, { x: dx, y: slabTop + 1.33, z: dz + 0.17, rx: -0.7, color: 0x4a4d4e }, parent);
    }

    // AC condenser units on the side wall
    if (floors === 2 && rr() < 0.6) {
      const acX = bw / 2 + 0.2;
      const acZ = zc - bd * 0.2;
      builder.box('concrete', 0.05, 0.62, 0.92, { x: bw / 2 + 0.055, y: 4.6, z: acZ, uv: 1.2, color: 0x9b9489 }, parent);
      builder.box('paint', 0.36, 0.58, 0.86, { x: acX, y: 4.6, z: acZ, color: 0xe3e0d8 }, parent);
      builder.cyl('metal', 0.24, 0.24, 0.03, 14, { x: acX + 0.185, y: 4.6, z: acZ, rz: HALF_PI, color: 0x33383b }, parent);
      builder.torus('metal', 0.25, 0.022, 5, 16, { x: acX + 0.205, y: 4.6, z: acZ, ry: HALF_PI, color: 0xb7b7b0 }, parent);
      builder.box('metal', 0.05, 0.04, 0.84, { x: acX + 0.2, y: 4.6, z: acZ, color: 0xc5c5be }, parent);
    }

    // boundary garden trees / boundary on the street side is already modelled
    if (rr() < 0.3) {
      const p = localPoint(parent, side * (bw / 2 + 0.85), 0, zf + 1.0);
      addTree(p.x, p.z, { s: 0.55, small: true });
    }

    addCollider(parent, 0, zc, bw, bd, Math.max(parapetTop, slabTop + 2.44) + 0.2, 'house');
    mapData.buildings.push({ x, z, w: bw, d: bd, rot, type: 'house' });
  };

  const addConstruction = ({ x, z, w, d, rot = 0, seed }) => {
    const parent = plotMatrix(x, z, rot);
    const rr = mulberry32(seed ?? Math.floor(rng() * 1e9));
    const wallBound = BOUNDARY_PALETTE[Math.floor(rr() * BOUNDARY_PALETTE.length)];
    addBoundaryBoxes(parent, w, d, 2.0, wallBound, { gateW: 3.2, key: rr() < 0.5 ? 'concrete' : 'plaster', capCol: 0xc4b9a7 });
    addGate(parent, d / 2, 3.2, 0x3b4a45, 1.9);
    addCollider(parent, 0, d / 2 - 0.2, 3.2, 0.32, 2.6, 'gate');
    const bw = w - 3.6;
    const frontYard = Math.min(5.2, d * 0.25);
    const bd = d - frontYard - 2.6;
    const zc = -d / 2 + 2.6 + bd / 2;
    const zf = zc + bd / 2;
    const zb = zc - bd / 2;
    builder.box('concrete', bw + 0.2, 0.22, bd + 0.2, { x: 0, y: 0.11, z: zc, uv: 2.0, color: 0xb7b1a5 }, parent);
    const ch = 3.7;
    // columns
    const colsX = [-bw / 2, -bw / 6, bw / 6, bw / 2];
    for (const cx of colsX) {
      for (const cz of [zb, zc, zf]) {
        builder.box('concrete', 0.34, ch, 0.34, { x: cx, y: 0.2 + ch / 2, z: cz, uv: 1.5, color: 0xa9a296 }, parent);
      }
    }
    // first slab and beams
    builder.box('concrete', bw + 0.3, 0.18, bd + 0.3, { x: 0, y: 0.2 + ch, z: zc, uv: 2.2, color: 0xb1aa9d }, parent);
    builder.box('brick', bw, 2.5, 0.22, { x: 0, y: 1.45, z: zb + 0.13, uv: 1.5, color: 0xe8d8c8 }, parent);
    builder.box('brick', 0.22, 2.8, bd, { x: -bw / 2 + 0.13, y: 1.6, z: zc, uv: 1.5, color: 0xe8d8c8 }, parent);
    builder.box('brick', 0.22, 1.6, bd * 0.6, { x: bw / 2 - 0.13, y: 1.0, z: zc + bd * 0.15, uv: 1.5, color: 0xe8d8c8 }, parent);
    // second storey columns
    for (const cx of colsX) {
      for (const cz of [zb, zf]) {
        builder.box('concrete', 0.32, 2.9, 0.32, { x: cx, y: 0.38 + ch + 1.45, z: cz, uv: 1.5, color: 0xa9a296 }, parent);
      }
    }
    // building materials in the yard
    for (let i = 0; i < 5; i++) {
      builder.box('brick', 1.0, 0.5, 0.7, { x: bw * 0.25 + (i % 2) * 0.5, y: 0.27 + Math.floor(i / 2) * 0.5, z: zf + 1.6 + (i % 3) * 0.2, uv: 1.2, color: 0xffffff, ry: rr() * 0.4 }, parent);
    }
    for (let i = 0; i < 3; i++) {
      builder.box('concrete', 0.75, 0.22, 0.5, { x: -bw * 0.28 + i * 0.35, y: 0.11 + (i === 2 ? 0.22 : 0), z: zf + 2.0 + (i % 2) * 0.25, uv: 1.2, color: 0x9a958d, ry: rr() * 0.3 }, parent);
    }
    addCollider(parent, 0, zc, bw + 0.3, bd + 0.3, 0.4 + ch + 3.2, 'construction');
    mapData.buildings.push({ x, z, w: bw, d: bd, rot, type: 'construction' });
  };

  const addEmptyPlot = ({ x, z, w, d, rot = 0, kind = 'sale', seed }) => {
    const parent = plotMatrix(x, z, rot);
    const rr = mulberry32(seed ?? Math.floor(rng() * 1e9));
    const wallBound = BOUNDARY_PALETTE[Math.floor(rr() * BOUNDARY_PALETTE.length)];
    addBoundaryBoxes(parent, w, d, 1.9, wallBound, { gateW: 3.2, key: rr() < 0.42 ? 'concrete' : rr() < 0.6 ? 'plasterWhite' : 'plaster', capCol: 0xc4b9a7 });
    addGate(parent, d / 2, 3.2, GATE_PALETTE[Math.floor(rr() * GATE_PALETTE.length)], 1.85);
    addCollider(parent, 0, d / 2 - 0.2, 3.2, 0.32, 2.5, 'gate');

    const tint = kind === 'garden' ? 0x9aa173 : kind === 'sale' ? 0xd9c29c : 0xc9ae85;
    builder.box(kind === 'garden' ? 'field' : 'dirt', w - 1.6, 0.035, d - 1.6, { x: 0, y: 0.017, z: 0, uv: 6.5, color: tint }, parent);

    if (kind === 'garden') {
      for (let i = 0; i < 3; i++) {
        const p = localPoint(parent, (rr() - 0.5) * (w - 5), 0, (rr() - 0.5) * (d - 7) - 1.0);
        addTree(p.x, p.z, { s: 0.8 + rr() * 0.45, small: rr() < 0.35 });
      }
    } else {
      // rubble and building material in the front section
      for (let i = 0; i < 7; i++) {
        const lx = (rr() - 0.5) * (w - 4);
        const lz = d * 0.25 - rr() * d * 0.55;
        if (rr() < 0.5) {
          builder.box('concrete', 0.4 + rr() * 0.7, 0.18 + rr() * 0.35, 0.3 + rr() * 0.5, { x: lx, y: 0.15, z: lz, ry: rr() * PI, uv: 1.5, color: 0xbcb4a6 }, parent);
        } else {
          builder.box('brick', 0.9, 0.45, 0.65, { x: lx, y: 0.25, z: lz, ry: rr() * PI, uv: 1.2 }, parent);
        }
      }
    }

    if (kind === 'sale') {
      const sz = d / 2 + 0.35;
      for (const px of [-0.75, 0.75]) {
        builder.box('metal', 0.07, 2.3, 0.07, { x: px, y: 1.15, z: sz, color: 0x666a6c }, parent);
      }
      builder.box('paint', 1.62, 2.0, 0.05, { x: 0, y: 1.65, z: sz - 0.05, color: 0x6e5c49 }, parent);
      addSign(textures.signs.plot, parent, 0, 1.65, sz, 1.45, 1.8);
      addCollider(parent, 0, sz, 1.8, 0.25, 2.7, 'sign');
    }
  };

  // ---------------------------------------------------------------------------
  // Shops
  // ---------------------------------------------------------------------------
  const addShop = ({ x, z, w, d, rot, frontX, signKey, wallCol, awning, upper = false, height = 4.15, seed }) => {
    const parent = plotMatrix(x, z, rot);
    const rr = mulberry32(seed ?? Math.floor(rng() * 1e9));

    const hBase = height;
    const totalH = hBase + (upper ? 3.0 : 0);
    const trim = 0xc9c2b5;
    builder.box('concrete', w + 0.12, 0.22, d + 0.12, { x: 0, y: 0.11, z: 0, uv: 1.8, color: trim }, parent);
    builder.box('plaster', w, totalH, d, { x: 0, y: 0.2 + totalH / 2, z: 0, uv: 2.3, color: wallCol }, parent);
    const zf = d / 2;
    const topY = 0.2 + totalH;
    builder.box('roof', w + 0.3, 0.22, d + 0.3, { x: 0, y: topY + 0.11, z: 0, uv: 2.6, color: 0xc6c0b5 }, parent);
    const pH = 0.55;
    builder.box('plaster', w + 0.3, pH, 0.16, { x: 0, y: topY + 0.22 + pH / 2, z: d / 2 - 0.02, uv: 2.2, color: wallCol }, parent);
    builder.box('plaster', w + 0.3, pH, 0.16, { x: 0, y: topY + 0.22 + pH / 2, z: -d / 2 + 0.02, uv: 2.2, color: wallCol }, parent);
    builder.box('plaster', 0.16, pH, d + 0.2, { x: w / 2 - 0.02, y: topY + 0.22 + pH / 2, z: 0, uv: 2.2, color: wallCol }, parent);
    builder.box('plaster', 0.16, pH, d + 0.2, { x: -w / 2 + 0.02, y: topY + 0.22 + pH / 2, z: 0, uv: 2.2, color: wallCol }, parent);

    // roller shutter with slats
    const sw = w - 1.1;
    const sh = 2.62;
    const shutterCol = [0xb4bdc4, 0xaeb9bb, 0xbfc5c8, 0x98acb8][Math.floor(rr() * 4)];
    builder.box('metal', sw + 0.26, sh + 0.24, 0.12, { x: 0, y: 1.5, z: zf + 0.03, color: 0x262b2e }, parent);
    builder.box('shutter', sw, sh, 0.08, { x: 0, y: 1.48, z: zf + 0.085, uv: 1.35, color: shutterCol }, parent);
    for (let i = 0; i < 6; i++) {
      builder.box('metal', sw, 0.03, 0.028, { x: 0, y: 0.32 + i * 0.44, z: zf + 0.13, color: 0x30363a }, parent);
    }
    builder.box('metal', 0.09, 0.24, 0.085, { x: 0, y: 0.55, z: zf + 0.17, color: 0xb9b9b1 }, parent);
    builder.box('pavers', w + 0.5, 0.17, 1.15, { x: 0, y: 0.085, z: zf + 0.57, uv: 1.7, color: 0xcfc6b7 }, parent);

    // side display window on the ground floor for a little variety
    builder.box('paint', 0.07, 1.3, 1.5, { x: w / 2 + 0.035, y: 1.7, z: 0.2, color: 0xeeeae2 }, parent);
    builder.box('glass', 0.06, 1.12, 1.3, { x: w / 2 + 0.075, y: 1.7, z: 0.2, color: 0x1f3442 }, parent);

    // tiled fascia with the sign board and a shallow moulding around it
    builder.box('tiles', w + 0.08, 1.62, 0.1, { x: 0, y: 3.25, z: zf + 0.045, uv: 2.0, color: 0xd8d2c7 }, parent);
    builder.box('paint', w - 0.16, 1.0, 0.13, { x: 0, y: 3.42, z: zf + 0.1, color: 0x1b2228 }, parent);
    addSign(textures.signs[signKey], parent, 0, 3.42, zf + 0.18, w - 0.34, 0.84);

    // striped awning
    const stripes = 6;
    const stripeW = (w + 0.16) / stripes;
    for (let i = 0; i < stripes; i++) {
      builder.box('paint', stripeW, 0.055, 1.3, {
        x: -(w + 0.16) / 2 + stripeW * (i + 0.5),
        y: 2.86, z: zf + 0.63, rx: 0.24, color: awning[i % 2],
      }, parent);
    }

    if (upper) {
      for (const wx of [-w * 0.23, w * 0.23]) {
        const wy = hBase + 1.68;
        builder.box('paint', 1.08, 1.36, 0.07, { x: wx, y: wy, z: zf + 0.035, color: 0xf0ece3 }, parent);
        builder.box('glass', 0.9, 1.2, 0.06, { x: wx, y: wy, z: zf + 0.075, color: 0x203644 }, parent);
        builder.box('metal', 0.045, 1.2, 0.04, { x: wx, y: wy, z: zf + 0.11, color: 0x4c5052 }, parent);
        builder.box('concrete', 1.35, 0.08, 0.42, { x: wx, y: wy + 0.82, z: zf + 0.2, uv: 1.5, color: trim }, parent);
      }
    }

    // roof tank
    builder.box('concrete', 0.85, 0.25, 0.85, { x: w * 0.25, y: topY + 0.22 + 0.125, z: -d * 0.1, uv: 1.5, color: trim }, parent);
    builder.cyl('paint', 0.52, 0.52, 1.05, 10, { x: w * 0.25, y: topY + 0.22 + 0.25 + 0.525, z: -d * 0.1, color: 0xe7e5de }, parent);

    addCollider(parent, 0, 0, w + 0.5, d + 0.6, topY + 0.8, 'shop');
    mapData.buildings.push({ x, z, w: w + 0.4, d: d + 0.5, rot, type: 'shop' });
  };

  // ---------------------------------------------------------------------------
  // Vehicles
  // ---------------------------------------------------------------------------
  const addCar = ({ x, z, rot = 0, color = 0xf1f0ea, type = 'hatch' }) => {
    const parent = plotMatrix(x, z, rot);
    const glass = 0x1b2c38;
    if (type === 'van') {
      builder.box('paint', 1.64, 0.86, 3.5, { x: 0, y: 0.72, z: 0, color }, parent);
      builder.box('paint', 1.58, 0.92, 3.2, { x: 0, y: 1.44, z: -0.08, color }, parent);
      builder.box('glass', 1.34, 0.56, 0.06, { x: 0, y: 1.48, z: 1.54, rx: -0.12, color: glass }, parent);
      for (const sx of [-1, 1]) {
        builder.box('glass', 0.05, 0.48, 1.75, { x: sx * 0.8, y: 1.52, z: -0.2, color: glass }, parent);
      }
      builder.box('glass', 1.22, 0.5, 0.05, { x: 0, y: 1.5, z: -1.7, color: glass }, parent);
      builder.box('paint', 0.5, 0.15, 0.04, { x: 0, y: 0.66, z: 1.77, color: 0xf2efe6 }, parent);
      builder.box('paint', 0.5, 0.15, 0.04, { x: 0, y: 0.66, z: -1.77, color: 0xf2efe6 }, parent);
    } else {
      builder.box('paint', 1.62, 0.58, 3.42, { x: 0, y: 0.6, z: 0, color }, parent);
      builder.box('paint', 1.46, 0.56, 1.95, { x: 0, y: 1.14, z: -0.3, color }, parent);
      builder.box('glass', 1.32, 0.44, 0.06, { x: 0, y: 1.14, z: 0.69, rx: -0.28, color: glass }, parent);
      builder.box('glass', 1.2, 0.36, 0.06, { x: 0, y: 1.16, z: -1.29, rx: 0.22, color: glass }, parent);
      for (const sx of [-1, 1]) {
        builder.box('glass', 0.05, 0.36, 1.38, { x: sx * 0.74, y: 1.16, z: -0.3, color: glass }, parent);
        builder.box('paint', 0.16, 0.1, 0.12, { x: sx * 0.86, y: 1.02, z: 0.42, color }, parent);
      }
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        builder.cyl('rubber', 0.31, 0.31, 0.2, 10, { x: sx * 0.78, y: 0.31, z: sz * 1.08, rz: HALF_PI, color: 0x171717 }, parent);
        builder.cyl('metal', 0.16, 0.16, 0.22, 8, { x: sx * 0.79, y: 0.31, z: sz * 1.08, rz: HALF_PI, color: 0xb4b6b8 }, parent);
      }
    }
    builder.box('metal', 1.68, 0.16, 0.14, { x: 0, y: 0.43, z: 1.72, color: 0x4b4e52 }, parent);
    builder.box('metal', 1.68, 0.16, 0.14, { x: 0, y: 0.43, z: -1.72, color: 0x4b4e52 }, parent);
    for (const sx of [-1, 1]) {
      builder.box('paint', 0.32, 0.16, 0.05, { x: sx * 0.52, y: 0.68, z: 1.72, color: 0xf6e8b8 }, parent);
      builder.box('paint', 0.34, 0.17, 0.05, { x: sx * 0.52, y: type === 'van' ? 0.86 : 0.69, z: -1.72, color: 0xb3261e }, parent);
    }
    builder.box('paint', 0.5, 0.15, 0.04, { x: 0, y: 0.5, z: 1.8, color: 0xd9d6cb }, parent);
    const cw = type === 'van' ? 2.0 : 1.9;
    const cd = type === 'van' ? 4.0 : 3.8;
    addCollider(parent, 0, 0, cw, cd, type === 'van' ? 2.2 : 1.7, 'vehicle');
  };

  const addRickshaw = ({ x, z, rot = 0 }) => {
    const parent = plotMatrix(x, z, rot);
    builder.box('paint', 1.25, 0.72, 1.85, { x: 0, y: 0.64, z: -0.15, color: 0xd9a520 }, parent);
    builder.box('paint', 0.95, 0.52, 0.72, { x: 0, y: 0.66, z: 0.92, color: 0x1f6b45 }, parent);
    builder.box('paint', 1.36, 0.08, 1.55, { x: 0, y: 1.72, z: -0.35, color: 0x1c6a40 }, parent);
    builder.box('paint', 1.2, 0.09, 1.4, { x: 0, y: 1.74, z: -0.35, color: 0xe6b628 }, parent);
    for (const sx of [-1, 1]) {
      for (const sz of [-0.95, 0.15]) {
        builder.box('metal', 0.055, 1.0, 0.055, { x: sx * 0.62, y: 1.22, z: sz, color: 0x3d4144 }, parent);
      }
    }
    builder.box('glass', 1.14, 0.62, 0.05, { x: 0, y: 1.3, z: 0.55, rx: -0.2, color: 0x223744 }, parent);
    builder.box('paint', 0.96, 0.42, 0.5, { x: 0, y: 1.0, z: -0.72, color: 0x6e2622 }, parent);
    builder.box('paint', 0.96, 0.5, 0.12, { x: 0, y: 1.25, z: -1.0, color: 0x6e2622 }, parent);
    builder.cyl('rubber', 0.32, 0.32, 0.16, 10, { x: -0.68, y: 0.32, z: -0.72, rz: HALF_PI, color: 0x171717 }, parent);
    builder.cyl('rubber', 0.32, 0.32, 0.16, 10, { x: 0.68, y: 0.32, z: -0.72, rz: HALF_PI, color: 0x171717 }, parent);
    builder.cyl('rubber', 0.3, 0.3, 0.14, 10, { x: 0, y: 0.3, z: 1.18, rz: HALF_PI, color: 0x171717 }, parent);
    builder.box('metal', 0.95, 0.05, 0.05, { x: 0, y: 1.28, z: 0.64, color: 0x3d4144 }, parent);
    for (const sx of [-1, 1]) builder.box('metal', 0.05, 0.5, 0.05, { x: sx * 0.45, y: 1.05, z: 0.64, color: 0x3d4144 }, parent);
    addCollider(parent, 0, 0, 1.5, 2.65, 1.9, 'vehicle');
  };

  // ---------------------------------------------------------------------------
  // Mosque
  // ---------------------------------------------------------------------------
  const addMosque = ({ x, z, w, d, rot = 0 }) => {
    const parent = plotMatrix(x, z, rot);
    addBoundaryBoxes(parent, w, d, 1.85, 0xf1eee6, { gateW: 3.8, capCol: 0xc9c1b2, key: 'plasterWhite' });
    // open gateway: the courtyard is walkable, the player enters the prayer hall
    // through the hall door trigger (no closed gate blocking the way)

    // courtyard paving
    builder.box('concrete', w - 2.8, 0.04, d * 0.46, { x: 0, y: 0.05, z: d * 0.23, uv: 2.4, color: 0xe2d8c5 }, parent);

    const hallW = w - 6.2;
    const hallD = 11.6;
    const hallZ = -d / 2 + 2.4 + hallD / 2;
    const hallH = 5.5;
    const white = 0xf1eee5;
    builder.box('concrete', hallW + 0.3, 0.36, hallD + 0.3, { x: 0, y: 0.18, z: hallZ, uv: 2.0, color: 0xbdb6a8 }, parent);
    builder.box('plasterWhite', hallW, hallH, hallD, { x: 0, y: 0.36 + hallH / 2, z: hallZ, uv: 2.4, color: white }, parent);
    const top = 0.36 + hallH;
    builder.box('roof', hallW + 0.4, 0.22, hallD + 0.4, { x: 0, y: top + 0.11, z: hallZ, uv: 2.8, color: 0xd9d3c7 }, parent);
    const pW = hallW + 0.4;
    const pD = hallD + 0.4;
    builder.box('plasterWhite', pW, 0.7, 0.2, { x: 0, y: top + 0.22 + 0.35, z: hallZ + pD / 2 - 0.1, uv: 2.2, color: white }, parent);
    builder.box('plasterWhite', pW, 0.7, 0.2, { x: 0, y: top + 0.22 + 0.35, z: hallZ - pD / 2 + 0.1, uv: 2.2, color: white }, parent);
    builder.box('plasterWhite', 0.2, 0.7, pD, { x: pW / 2 - 0.1, y: top + 0.22 + 0.35, z: hallZ, uv: 2.2, color: white }, parent);
    builder.box('plasterWhite', 0.2, 0.7, pD, { x: -pW / 2 + 0.1, y: top + 0.22 + 0.35, z: hallZ, uv: 2.2, color: white }, parent);
    const slabTop = top + 0.22;

    // dome and drum
    builder.cyl('plasterWhite', 2.85, 2.85, 1.15, 18, { x: 0, y: slabTop + 0.575, z: hallZ - 0.3, uv: 2.2, color: 0xe9e3d5 }, parent);
    builder.sphere('paint', 3.05, 18, 10, { x: 0, y: slabTop + 1.15, z: hallZ - 0.3, sy: 1.12, thetaLength: HALF_PI, color: 0xece8dd }, parent);
    builder.cyl('metal', 0.06, 0.06, 1.7, 6, { x: 0, y: slabTop + 1.15 + 3.4 + 0.8, z: hallZ - 0.3, color: 0xcda64e }, parent);
    builder.torus('metal', 0.38, 0.06, 6, 14, { x: 0, y: slabTop + 1.15 + 3.42 + 1.65, z: hallZ - 0.3, rz: 0.5, arc: 4.3, color: 0xe0b755 }, parent);

    // porch: columns, roof, entrance
    const porchZ = hallZ + hallD / 2 + 1.5;
    for (const cx of [-hallW * 0.36, hallW * 0.36]) {
      builder.box('plaster', 0.46, 3.55, 0.46, { x: cx, y: 0.36 + 1.775, z: porchZ, uv: 2.0, color: white }, parent);
      builder.box('concrete', 0.64, 0.22, 0.64, { x: cx, y: 0.47, z: porchZ, uv: 1.5, color: 0xc9c2b5 }, parent);
      addCollider(parent, cx, porchZ, 0.55, 0.55, 4.0, 'column');
    }
    builder.box('concrete', hallW + 0.9, 0.26, 3.5, { x: 0, y: 0.36 + 3.55 + 0.13, z: porchZ - 0.1, uv: 2.2, color: 0xdad4c8 }, parent);
    builder.box('plaster', hallW + 1.0, 0.55, 0.2, { x: 0, y: 0.36 + 3.95 + 0.3, z: porchZ + 1.55, uv: 2.2, color: white }, parent);
    // main green entrance + side windows
    builder.box('paint', 2.5, 3.15, 0.1, { x: 0, y: 0.4 + 1.575, z: hallZ + hallD / 2 + 0.04, color: 0xd9d2c4 }, parent);
    builder.box('wood', 2.15, 2.9, 0.1, { x: 0, y: 0.4 + 1.45, z: hallZ + hallD / 2 + 0.1, uv: 1.4, color: 0x1d5a43 }, parent);
    builder.box('metal', 0.05, 2.7, 0.07, { x: 0, y: 1.86, z: hallZ + hallD / 2 + 0.16, color: 0xd5b25c }, parent);
    for (const wx of [-hallW * 0.3, hallW * 0.3]) {
      builder.box('glass', 1.3, 2.0, 0.08, { x: wx, y: 2.15, z: hallZ + hallD / 2 + 0.05, color: 0x274553 }, parent);
      builder.box('paint', 1.58, 2.28, 0.06, { x: wx, y: 2.15, z: hallZ + hallD / 2 + 0.03, color: 0xdfd9cb }, parent);
      builder.box('metal', 0.055, 2.0, 0.05, { x: wx, y: 2.15, z: hallZ + hallD / 2 + 0.1, color: 0x4d5254 }, parent);
    }
    // calligraphy-style sign on the porch parapet
    addSign(textures.signs.mosque, parent, 0, 0.36 + 3.95 + 0.33, porchZ + 1.66, 5.4, 0.95);

    // minaret at the front-right corner
    const mx = w / 2 - 2.7;
    const mz = d / 2 - 5.6;
    builder.box('concrete', 2.5, 0.35, 2.5, { x: mx, y: 0.175, z: mz, uv: 1.6, color: 0xc9c2b5 }, parent);
    builder.box('plaster', 2.05, 8.6, 2.05, { x: mx, y: 0.35 + 4.3, z: mz, uv: 2.3, color: white }, parent);
    builder.box('concrete', 2.75, 0.24, 2.75, { x: mx, y: 0.35 + 8.6 + 0.12, z: mz, uv: 1.8, color: 0xd7d0c3 }, parent);
    for (const [ox, oz, ww, dd] of [[0, 1.0, 2.6, 0.16], [0, -1.0, 2.6, 0.16], [1.0, 0, 0.16, 2.1], [-1.0, 0, 0.16, 2.1]]) {
      builder.box('plaster', ww, 0.62, dd, { x: mx + ox, y: 0.35 + 8.6 + 0.62, z: mz + oz, uv: 2.0, color: white }, parent);
    }
    builder.cyl('plaster', 0.78, 0.86, 4.6, 12, { x: mx, y: 0.35 + 8.6 + 0.62 + 2.3, z: mz, uv: 2.0, color: white }, parent);
    builder.cyl('concrete', 1.08, 0.9, 0.24, 12, { x: mx, y: 0.35 + 8.6 + 0.62 + 4.66, z: mz, uv: 1.6, color: 0xd7d0c3 }, parent);
    builder.sphere('paint', 0.9, 12, 8, { x: mx, y: 0.35 + 8.6 + 0.62 + 4.78, z: mz, sy: 1.25, thetaLength: HALF_PI, color: 0xece8dd }, parent);
    builder.cyl('metal', 0.045, 0.045, 1.25, 6, { x: mx, y: 0.35 + 8.6 + 0.62 + 4.78 + 1.12 + 0.6, z: mz, color: 0xd0ab54 }, parent);

    addCollider(parent, 0, hallZ, hallW, hallD, slabTop + 4.5, 'house');
    addCollider(parent, mx, mz, 2.3, 2.3, 15.5, 'house');
    mapData.buildings.push({ x, z, w: hallW, d: hallD + 3.5, rot, type: 'mosque' });
  };

  // ---------------------------------------------------------------------------
  // Karam Ceramics Factory
  // ---------------------------------------------------------------------------
  const addFactory = ({ x, z, w, d }) => {
    const parent = plotMatrix(x, z, 0);
    const W = w / 2;
    const D = d / 2;
    const wallCol = 0xd2cabb;
    addBoundaryBoxes(parent, w, d, 2.5, wallCol, { gateW: 7.2, capCol: 0xb4ad9f });
    // gate pillars + sliding gate
    for (const sx of [-1, 1]) {
      builder.box('concrete', 0.8, 3.7, 0.8, { x: -12 + sx * 4.05, y: 1.85, z: -D + 0.12, uv: 1.6, color: 0xb8b1a4 }, parent);
      builder.box('brick', 0.9, 0.22, 0.9, { x: -12 + sx * 4.05, y: 3.8, z: -D + 0.12, uv: 1.4, color: 0xffffff }, parent);
    }
    const gateZ = -D + 0.3;
    builder.box('metal', 6.2, 2.35, 0.09, { x: -12, y: 1.32, z: gateZ, color: 0x30465a }, parent);
    for (let i = 0; i < 10; i++) {
      builder.box('metal', 0.05, 2.4, 0.11, { x: -12 - 2.85 + i * 0.633, y: 1.32, z: gateZ + 0.07, color: 0x3f586e }, parent);
    }
    builder.box('metal', 6.2, 0.08, 0.12, { x: -12, y: 2.52, z: gateZ + 0.07, color: 0x3f586e }, parent);
    builder.box('metal', 0.09, 0.3, 0.15, { x: -9.3, y: 1.25, z: gateZ + 0.1, color: 0xc6c6bd }, parent);
    addCollider(parent, -12, gateZ, 7.2, 0.4, 3.0, 'gate');
    // sign above gate facing north (towards Factory Lane)
    builder.box('paint', 11.2, 1.6, 0.15, { x: -12, y: 4.6, z: -D + 0.02, color: 0x13263d }, parent);
    addSign(textures.signs.factory, parent, -12, 4.6, -D - 0.08, 10.8, 1.42, PI);

    // main warehouse
    const wx = 2;
    const wz = 6;
    const ww = 35;
    const wd = 19;
    const wh = 7.5;
    builder.box('concrete', ww + 0.3, 0.5, wd + 0.3, { x: wx, y: 0.25, z: wz, uv: 2.0, color: 0xb1aa9d }, parent);
    builder.box('brick', ww, wh, wd, { x: wx, y: 0.5 + wh / 2, z: wz, uv: 1.7, color: 0xead9c9 }, parent);
    const eaveY = 0.5 + wh;
    // gable roof: ridge runs along local X, slopes fall north and south
    const halfSpan = wd / 2 + 0.55;
    const rise = 3.2;
    const angle = Math.atan2(rise, halfSpan);
    const slopeLen = Math.hypot(halfSpan, rise) + 0.15;
    builder.box('metal', ww + 1.3, 0.2, slopeLen, { x: wx, y: eaveY + rise / 2, z: wz - halfSpan / 2 + 0.1, rx: -angle, color: 0x788995 }, parent);
    builder.box('metal', ww + 1.3, 0.2, slopeLen, { x: wx, y: eaveY + rise / 2, z: wz + halfSpan / 2 - 0.1, rx: angle, color: 0x6e7f8b }, parent);
    builder.box('metal', ww + 1.4, 0.24, 0.34, { x: wx, y: eaveY + rise + 0.05, z: wz, color: 0x55656f }, parent);
    // roof vents
    for (const vx of [-10, -3, 4, 11]) {
      builder.box('metal', 2.0, 0.55, 1.2, { x: wx + vx, y: eaveY + rise - 0.5, z: wz, color: 0x95a3ab }, parent);
    }
    // brick gable ends (triangular infill approximated by stacked boxes)
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const hh = (rise * (i + 1)) / 4;
        builder.box('brick', 0.3, rise / 4, wd * (1 - i * 0.2) + 0.2, { x: wx + sx * (ww / 2 - 0.1), y: eaveY + rise / 8 + i * rise / 4, z: wz, uv: 1.7, color: 0xead9c9 }, parent);
      }
    }
    // north facade: two roller doors + high windows + factory sign
    const northFace = wz - wd / 2;
    for (const dx of [-6, 3.5]) {
      builder.box('metal', 4.8, 5.0, 0.12, { x: wx + dx, y: 2.85, z: northFace - 0.06, color: 0x2d3b45 }, parent);
      builder.box('metal', 4.5, 4.7, 0.1, { x: wx + dx, y: 2.85, z: northFace - 0.13, color: 0x5f7683 }, parent);
      for (let i = 0; i < 9; i++) {
        builder.box('metal', 4.5, 0.055, 0.04, { x: wx + dx, y: 0.66 + i * 0.52, z: northFace - 0.19, color: 0x3e515c }, parent);
      }
    }
    for (const gx of [-12.5, -8.5, 10, 14]) {
      builder.box('glass', 2.1, 1.25, 0.07, { x: wx + gx, y: 6.4, z: northFace - 0.05, color: 0x203645 }, parent);
      builder.box('metal', 2.3, 0.08, 0.08, { x: wx + gx, y: 6.4, z: northFace - 0.09, color: 0x4a4f52 }, parent);
    }
    builder.box('paint', 17.0, 2.0, 0.14, { x: wx + 1, y: 7.95, z: northFace - 0.02, color: 0x122a47 }, parent);
    addSign(textures.signs.factory, parent, wx + 1, 7.95, northFace - 0.11, 16.5, 1.8, PI);

    // chimney
    const chx = -18.5;
    const chz = 10;
    builder.cyl('brick', 1.25, 1.7, 25, 14, { x: chx, y: 12.5, z: chz, uv: 2.4, color: 0xf0e1d2 }, parent);
    for (const [ry, col] of [[17.5, 0xc7bfb1], [22.8, 0xc7bfb1], [24.4, 0x3f4548]]) {
      builder.cyl('concrete', 1.38, 1.42, 0.35, 14, { x: chx, y: ry, z: chz, uv: 1.5, color: col }, parent);
    }
    builder.cyl('metal', 0.9, 0.9, 0.5, 12, { x: chx, y: 25.2, z: chz, color: 0x1d2022 }, parent);

    // small office block on the east side of the yard
    builder.box('plaster', 8.2, 3.4, 7.0, { x: 18.2, y: 1.7, z: -19.0, uv: 2.4, color: 0xefe9dc }, parent);
    builder.box('roof', 8.7, 0.2, 7.5, { x: 18.2, y: 3.5, z: -19.0, uv: 2.5, color: 0xc8c2b7 }, parent);
    builder.box('glass', 2.3, 1.25, 0.07, { x: 18.2, y: 1.85, z: -22.53, color: 0x203645 }, parent);
    builder.box('glass', 1.1, 2.15, 0.07, { x: 15.7, y: 1.3, z: -22.53, color: 0x25414f }, parent);

    // ceramic stacks in the yard
    const stackPositions = [
      [-9, -16], [-7.8, -15.2], [-9.2, -13.8], [-2.5, -20], [-1.2, -19.1], [-2.8, -17.8], [5, -14], [6.4, -14.7],
    ];
    for (let i = 0; i < stackPositions.length; i++) {
      const [sx, sz] = stackPositions[i];
      const r = 0.42 + (i % 3) * 0.08;
      const hgt = 0.55 + (i % 4) * 0.18;
      builder.cyl('paint', r * 0.8, r, hgt, 10, { x: sx, y: 0.35 + hgt / 2, z: sz, color: [0xf1ede3, 0xe9e4d8, 0xf5f2ea][i % 3] }, parent);
      builder.cyl('paint', r * 0.55, r * 0.75, 0.4, 10, { x: sx, y: 0.35 + hgt + 0.2, z: sz, color: 0xf3efe6 }, parent);
    }
    builder.box('wood', 3.2, 0.9, 2.0, { x: 1.5, y: 0.55, z: -15.5, ry: 0.2, uv: 1.4, color: 0xb89364 }, parent);
    builder.box('wood', 2.2, 0.7, 1.6, { x: 3.0, y: 1.35, z: -15.4, uv: 1.4, color: 0xa88358 }, parent);

    addCollider(parent, wx, wz, ww + 0.3, wd + 0.5, eaveY + rise + 0.4, 'house');
    addCollider(parent, chx, chz, 3.6, 3.6, 25.5, 'house');
    addCollider(parent, 18.2, -19.0, 8.4, 7.2, 3.8, 'house');

    mapData.buildings.push({ x: x + wx, z: z + wz, w: ww, d: wd + 1, rot: 0, type: 'factory' });
    mapData.buildings.push({ x: x + 18.2, z: z - 19, w: 8.4, d: 7.2, rot: 0, type: 'factory' });
  };

  // ---------------------------------------------------------------------------
  // Open ground, fields and orchards
  // ---------------------------------------------------------------------------
  const addField = ({ x, z, w, d, color = 0x7cb356, tint = '#7ab257', orchard = 0, trees = false, seed }) => {
    const rr = mulberry32(seed ?? Math.floor(rng() * 1e9));
    builder.box('field', w, 0.035, d, { x, y: 0.012, z, uv: 9, color });
    mapData.fields.push({ x, z, w, d, tint });
    if (orchard > 0) {
      const margin = 3.4;
      let row = 0;
      for (let zz = z - d / 2 + margin; zz <= z + d / 2 - margin + 0.1; zz += orchard, row++) {
        for (let xx = x - w / 2 + margin + (row % 2) * 1.6; xx <= x + w / 2 - margin + 0.1; xx += orchard * 0.82) {
          addTree(xx + (rr() - 0.5) * 0.9, zz + (rr() - 0.5) * 0.9, { small: true, s: 0.74 + rr() * 0.28 });
        }
      }
    }
    if (trees) {
      const count = Math.round((w * d) / 240);
      for (let i = 0; i < count; i++) {
        addTree(x + (rr() - 0.5) * (w - 5), z + (rr() - 0.5) * (d - 5), { s: 0.85 + rr() * 0.55, small: rr() < 0.3 });
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Street furniture and wires
  // ---------------------------------------------------------------------------
  const wirePoints = [];

  function addStreetLight(x, z, dx, dz) {
    const poleH = 6.6;
    const ry = Math.atan2(dx, dz);
    builder.box('concrete', 0.36, 0.24, 0.36, { x, y: 0.12, z, uv: 1.2, color: 0xa8a297 });
    builder.cyl('metal', 0.075, 0.115, poleH, 8, { x, y: poleH / 2, z, color: 0x7f878c });
    builder.box('metal', 0.075, 0.075, 1.75, { x: x + dx * 0.82, y: poleH - 0.16, z: z + dz * 0.82, ry, color: 0x7f878c });
    builder.box('metal', 0.26, 0.12, 0.66, { x: x + dx * 1.64, y: poleH - 0.26, z: z + dz * 1.64, ry, color: 0x697176 });
    builder.box('lamp', 0.22, 0.06, 0.52, { x: x + dx * 1.64, y: poleH - 0.35, z: z + dz * 1.64, ry, color: 0xfff0c9 });
  }

  function buildStreetFurniture() {
    // Hub Dam Road: both sides, arms pointing at the carriageway
    for (let z = -236; z <= 236; z += 34) addStreetLight(84.35, z + 8, 1, 0);
    for (let z = -208; z <= 208; z += 42) addStreetLight(99.65, z + 14, -1, 0);
    // E3 Street: alternating sides
    const e3East = [-140, -94, -34, 20, 74, 104, 144];
    const e3West = [-186, -66, -8, 58, 132];
    for (const z of e3East) addStreetLight(31.68, z, -1, 0);
    for (const z of e3West) addStreetLight(24.32, z, 1, 0);
    // Central Road north side (z=-10) arm +z
    for (const x of [-82, -38, 7]) addStreetLight(x, -14.0, 0, 1);
    // Mid Road: north side arm +z, south side arm -z
    for (const x of [-88, -46, 6]) addStreetLight(x, 43.7, 0, 1);
    for (const x of [-62, -30, 14]) addStreetLight(x, 52.3, 0, -1);
    // North Colony Road
    for (const x of [-84, -40, 8, 52]) addStreetLight(x, -155.3, 0, -1);
    for (const x of [-64, -22, 38, 76]) addStreetLight(x, -164.7, 0, 1);
    // S1 and Factory Lane
    for (const x of [-44, 4]) addStreetLight(x, -84.1, 0, -1);
    for (const x of [46, 70]) addStreetLight(x, -121.9, 0, 1);
    // South Colony Road
    for (const x of [-56, -8, 14]) addStreetLight(x, 118.1, 0, 1);

    // Real utility poles (CC0 GLB) and overhead wires along E3 Street and Hub Dam Road
    const poleX = 33.45;
    const poleZ = POWER_POLE_Z;
    for (const z of poleZ) worldModels.addPowerPole(poleX, z, 0, 1);
    const hubPoleX = 100.85;
    const hubPoleZ = [];
    for (let z = -228; z <= 228; z += 45.6) hubPoleZ.push(z);
    for (const z of hubPoleZ) worldModels.addPowerPole(hubPoleX, z, 0, 1);
    const wire = (x1, y1, z1, x2, y2, z2, sag) => {
      const q1 = [x1 + (x2 - x1) * 0.33, y1 + (y2 - y1) * 0.33 - sag, z1 + (z2 - z1) * 0.33];
      const q2 = [x1 + (x2 - x1) * 0.67, y1 + (y2 - y1) * 0.67 - sag, z1 + (z2 - z1) * 0.67];
      wirePoints.push(x1, y1, z1, ...q1, ...q1, ...q2, ...q2, x2, y2, z2);
    };
    for (let i = 0; i < poleZ.length - 1; i++) {
      for (const ox of [-0.85, 0, 0.85]) {
        wire(poleX + ox, 8.05, poleZ[i], poleX + ox, 8.05, poleZ[i + 1], 0.38 + Math.abs(ox) * 0.12);
      }
      wire(poleX - 0.6, 7.35, poleZ[i], poleX - 0.6, 7.35, poleZ[i + 1], 0.3);
    }
    for (let i = 0; i < hubPoleZ.length - 1; i++) {
      for (const ox of [-0.85, 0, 0.85]) {
        wire(hubPoleX + ox, 8.05, hubPoleZ[i], hubPoleX + ox, 8.05, hubPoleZ[i + 1], 0.45 + Math.abs(ox) * 0.14);
      }
    }
    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePoints, 3));
    const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: 0x27231f }));
    wires.name = 'overhead-wires';
    scene.add(wires);

    // Street name sign near the start position (Burns Road, at the bazaar corner)
    const signX = 23.3, signZ = -45.6;
    const signParent = plotMatrix(signX, signZ, 0);
    for (const ox of [-0.95, 0.95]) builder.cyl('metal', 0.05, 0.06, 3.45, 6, { x: signX + ox, y: 1.725, z: signZ, color: 0x7f878c });
    builder.box('paint', 2.5, 0.72, 0.08, { x: signX, y: 3.1, z: signZ - 0.02, color: 0x0e4d30 });
    addSign(textures.signs.hubRoad, signParent, 0, 3.1, 0.05, 2.4, 0.6, 0);

    // Shahrah-e-Faisal name board on the main road
    for (const ox of [-1.7, 1.7]) builder.cyl('metal', 0.05, 0.06, 3.7, 6, { x: 84.4 + ox, y: 1.85, z: 30, color: 0x7f878c });
    builder.box('paint', 3.8, 0.8, 0.08, { x: 84.4, y: 3.3, z: 29.98, color: 0x0e4d30 });
    addSign(textures.signs.shahrahFaisal, plotMatrix(84.4, 30, 0), 0, 3.3, 0.05, 3.6, 0.66, 0);

    // --- small street props that add life to the bazaar and shop fronts ---
    // public bench
    const addBench = (x, z, rot) => {
      const p = plotMatrix(x, z, rot);
      for (const s of [-1, 1]) {
        builder.box('metal', 0.06, 0.46, 0.5, { x: s * 0.72, y: 0.23, z: 0.1, color: 0x34393c }, p);
        builder.box('metal', 0.06, 0.52, 0.06, { x: s * 0.72, y: 0.72, z: -0.14, rx: -0.14, color: 0x34393c }, p);
        builder.box('metal', 0.06, 0.06, 0.52, { x: s * 0.78, y: 0.68, z: 0.08, color: 0x34393c }, p);
      }
      for (let i = 0; i < 3; i++) {
        builder.box('wood', 1.75, 0.055, 0.14, { x: 0, y: 0.48, z: -0.1 + i * 0.17, uv: 1.2, color: 0x8a6444 }, p);
        builder.box('wood', 1.75, 0.14, 0.05, { x: 0, y: 0.72 + i * 0.17, z: -0.2, rx: -0.14, uv: 1.2, color: 0x8a6444 }, p);
      }
      addWorldCollider(x, z, 1.9, 0.65, 0.95, 'prop');
    };
    addBench(23.2, -61.2, 0);
    addBench(26.6, 61.5, HALF_PI);
    addBench(-65.0, 6.2, HALF_PI);
    // trash bins
    for (const [bx, bz] of [[23.0, -74.2], [19.6, -57.0], [80.8, -150.0], [94.2, 40.0], [-58.2, 76.0]]) {
      builder.cyl('metal', 0.28, 0.24, 0.82, 12, { x: bx, y: 0.41, z: bz, color: 0x3f5748 });
      builder.cyl('metal', 0.31, 0.31, 0.06, 12, { x: bx, y: 0.85, z: bz, color: 0x2e3a33 });
      builder.torus('metal', 0.26, 0.028, 5, 14, { x: bx, y: 0.62, z: bz, rx: HALF_PI, color: 0x2e3a33 });
    }
    // tyre stack and crates outside the shops
    for (let i = 0; i < 4; i++) {
      builder.torus('rubber', 0.3, 0.115, 8, 18, { x: 21.5, y: 0.115 + i * 0.225, z: -69.3, rx: HALF_PI, rz: i * 0.35, color: 0x17181a });
    }
    for (const [cx, cz, cy, ry] of [[22.7, -73.2, 0.36, 0.08], [23.5, -73.0, 0.36, -0.12], [23.1, -73.1, 0.99, 0.25], [80.4, -137.2, 0.32, 0.06]]) {
      builder.box('wood', 1.0, 0.64, 0.72, { x: cx, y: cy, z: cz, ry, uv: 1.1, color: 0x9a7650 });
      builder.box('wood', 1.04, 0.05, 0.76, { x: cx, y: cy + 0.33, z: cz, ry, uv: 1.1, color: 0x6f5338 });
    }
    // terracotta pots by the shop steps
    for (const [px, pz] of [[24.0, -83.1], [24.0, -51.4], [78.9, -151.6], [78.9, -128.0], [-62.6, -28.2]]) {
      builder.cyl('paint', 0.27, 0.19, 0.5, 12, { x: px, y: 0.25, z: pz, color: 0xa85e3c });
      builder.cyl('paint', 0.3, 0.3, 0.07, 12, { x: px, y: 0.5, z: pz, color: 0x8f4b2d });
      builder.sphere('hills', 0.34, 8, 6, { x: px, y: 0.78, z: pz, sy: 0.8, color: 0x3f6a2e });
    }
  }

  // ---------------------------------------------------------------------------
  // Karachi landmarks
  // ---------------------------------------------------------------------------
  function addPalm(x, z, s = 1) {
    const h = 5.6 * s;
    const lean = 0.07;
    builder.cyl('wood', 0.1 * s, 0.17 * s, h, 7, { x, y: h / 2, z, rz: lean, uv: 1.2, color: 0x9a8464 });
    const topX = x - Math.sin(lean) * h;
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * PI * 2 + x * 0.3;
      builder.box('hills', 0.5, 0.055, 2.5 * s, {
        x: topX + Math.sin(a) * 1.05 * s, y: h - 0.12 + (k % 2) * 0.1, z: z + Math.cos(a) * 1.05 * s,
        ry: a, rx: 0.42, color: k % 2 ? 0x4d7a39 : 0x5c8a43,
      });
    }
    builder.sphere('hills', 0.34 * s, 8, 6, { x: topX, y: h - 0.2, z, color: 0x4a6b32 });
    addWorldCollider(x, z, 0.55, 0.55, 3, 'prop');
  }

  // Empress Market, Saddar: red sandstone hall with arched bays and a clock tower.
  function addEmpressMarket({ x, z }) {
    const parent = plotMatrix(x, z, 0);
    const stone = 0xa9563a, stoneDark = 0x8a3f2a, trim = 0xcbb89a, dark = 0x3a2418;
    const w = 24, d = 15, h = 8.2;
    builder.box('concrete', w + 1.6, 0.5, d + 1.6, { x: 0, y: 0.25, z: 0, uv: 1.8, color: 0xb3a48c }, parent);
    builder.box('brick', w, h, d, { x: 0, y: 0.5 + h / 2, z: 0, uv: 2.2, color: stone }, parent);
    builder.box('concrete', w + 0.5, 0.4, d + 0.5, { x: 0, y: 0.5 + h + 0.2, z: 0, uv: 1.8, color: trim }, parent);
    builder.box('roof', w + 0.2, 0.3, d + 0.2, { x: 0, y: 0.5 + h + 0.55, z: 0, uv: 2.4, color: 0xc6b8a2 }, parent);
    const topY = 0.5 + h + 0.7;
    builder.box('brick', w + 0.5, 0.9, 0.3, { x: 0, y: topY + 0.45, z: d / 2 - 0.15, uv: 2.0, color: stoneDark }, parent);
    builder.box('brick', w + 0.5, 0.9, 0.3, { x: 0, y: topY + 0.45, z: -d / 2 + 0.15, uv: 2.0, color: stoneDark }, parent);
    builder.box('brick', 0.3, 0.9, d + 0.2, { x: w / 2 - 0.15, y: topY + 0.45, z: 0, uv: 2.0, color: stoneDark }, parent);
    builder.box('brick', 0.3, 0.9, d + 0.2, { x: -w / 2 + 0.15, y: topY + 0.45, z: 0, uv: 2.0, color: stoneDark }, parent);
    // arched bays along the front (+Z)
    for (let i = 0; i < 7; i++) {
      const ax = -w / 2 + 2.0 + i * ((w - 4.0) / 6);
      builder.box('paint', 2.0, 4.0, 0.14, { x: ax, y: 0.5 + 2.25, z: d / 2 + 0.02, color: dark }, parent);
      builder.cyl('paint', 1.0, 1.0, 0.16, 14, { x: ax, y: 0.5 + 4.25, z: d / 2 + 0.02, rx: HALF_PI, color: dark }, parent);
      builder.box('concrete', 0.34, 4.9, 0.24, { x: ax - 1.17, y: 0.5 + 2.55, z: d / 2 + 0.05, uv: 1.4, color: trim }, parent);
      builder.box('concrete', 0.34, 4.9, 0.24, { x: ax + 1.17, y: 0.5 + 2.55, z: d / 2 + 0.05, uv: 1.4, color: trim }, parent);
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const az = -d / 2 + 2.4 + i * ((d - 4.8) / 3);
        builder.box('paint', 0.14, 3.6, 1.7, { x: sx * (w / 2 + 0.02), y: 0.5 + 2.2, z: az, color: dark }, parent);
      }
    }
    for (let s = 0; s < 3; s++) {
      builder.box('concrete', 10 - s * 1.2, 0.2, 1.1, { x: 0, y: 0.1 + (2 - s) * 0.2, z: d / 2 + 1.4 - s * 0.3, uv: 1.6, color: 0xbdb09a }, parent);
    }
    // clock tower
    const tw = 6.4, th = 24;
    builder.box('brick', tw + 0.8, 1.2, tw + 0.8, { x: 0, y: 0.5 + h + 0.6, z: 2.2, uv: 2.0, color: stoneDark }, parent);
    builder.box('brick', tw, th, tw, { x: 0, y: 0.5 + h + th / 2, z: 2.2, uv: 2.2, color: stone }, parent);
    for (const by of [11.5, 16.5, 21.5]) {
      builder.box('concrete', tw + 0.5, 0.4, tw + 0.5, { x: 0, y: 0.5 + by, z: 2.2, uv: 1.6, color: trim }, parent);
    }
    const clockY = 0.5 + h + th - 4.2;
    for (const [dx, dz, ry] of [[0, 1, 0], [0, -1, PI], [1, 0, HALF_PI], [-1, 0, -HALF_PI]]) {
      const cx = dx * (tw / 2 + 0.03), cz = 2.2 + dz * (tw / 2 + 0.03);
      builder.box('paint', 2.9, 2.9, 0.12, { x: cx, y: clockY, z: cz, ry, color: 0x23303a }, parent);
      builder.cyl('paint', 1.26, 1.26, 0.14, 20, {
        x: cx + dx * 0.05, y: clockY, z: cz + dz * 0.05,
        rx: dz ? HALF_PI : 0, rz: dx ? HALF_PI : 0, color: 0xf4efe0,
      }, parent);
      const tx = dz, tz = -dx; // tangent along the face
      builder.box('paint', 0.12, 0.9, 0.06, { x: cx + dx * 0.15 + tx * 0.22, y: clockY + 0.3, z: cz + dz * 0.15 + tz * 0.22, ry, rz: -0.6, color: 0x1c1c1c }, parent);
      builder.box('paint', 0.1, 0.68, 0.06, { x: cx + dx * 0.15 - tx * 0.26, y: clockY + 0.2, z: cz + dz * 0.15 - tz * 0.26, ry, rz: 0.9, color: 0x1c1c1c }, parent);
    }
    const capY = 0.5 + h + th;
    builder.cyl('brick', 3.0, 3.3, 2.6, 12, { x: 0, y: capY + 1.3, z: 2.2, color: stoneDark }, parent);
    builder.cyl('concrete', 3.5, 3.3, 0.35, 12, { x: 0, y: capY + 2.75, z: 2.2, color: trim }, parent);
    builder.sphere('paint', 2.55, 16, 10, { x: 0, y: capY + 2.9, z: 2.2, sy: 1.15, thetaLength: HALF_PI, color: 0x4b8c7a }, parent);
    builder.cyl('metal', 0.07, 0.07, 2.4, 6, { x: 0, y: capY + 6.8, z: 2.2, color: 0xd8b25a }, parent);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const tx = sx * (w / 2 - 0.7), tz = sz * (d / 2 - 0.7);
      builder.cyl('brick', 1.15, 1.3, 10.5, 10, { x: tx, y: 0.5 + 5.25, z: tz, color: stone }, parent);
      builder.cyl('concrete', 1.5, 1.35, 0.35, 10, { x: tx, y: 0.5 + 10.6, z: tz, color: trim }, parent);
      builder.sphere('paint', 1.2, 10, 7, { x: tx, y: 0.5 + 10.75, z: tz, sy: 1.2, thetaLength: HALF_PI, color: 0x4b8c7a }, parent);
      builder.cyl('metal', 0.04, 0.04, 1.2, 5, { x: tx, y: 0.5 + 12.3, z: tz, color: 0xd8b25a }, parent);
    }
    builder.box('paint', 9.2, 1.3, 0.16, { x: 0, y: 0.5 + h - 0.75, z: d / 2 + 0.16, color: 0x3a1c12 }, parent);
    addSign(textures.signs.empress, parent, 0, 0.5 + h - 0.75, d / 2 + 0.26, 8.8, 1.1, 0);
    addCollider(parent, 0, 0, w + 1.6, d + 1.6, 0.5 + h + 0.9, 'house');
    addCollider(parent, 0, 2.2, tw + 0.8, tw + 0.8, capY + 7.5, 'house');
    mapData.buildings.push({ x, z, w: w + 2, d: d + 2, rot: 0, type: 'market' });
    mapData.landmarks.push({ name: 'EMPRESS MARKET', x, z, kind: 'market' });
  }

  // Mazar-e-Quaid: white marble platform, domed hall and four minarets.
  function addMazar({ x, z }) {
    const parent = plotMatrix(x, z, 0);
    const white = 0xf4f1e8, shade = 0xe2ddd0, green = 0x2c4a48;
    builder.box('plasterWhite', 28, 1.5, 28, { x: 0, y: 0.75, z: 0, uv: 4, color: shade }, parent);
    builder.box('plasterWhite', 28.4, 0.18, 28.4, { x: 0, y: 1.58, z: 0, uv: 3, color: white }, parent);
    for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      for (let i = 0; i < 4; i++) {
        const off = 14.2 + i * 0.5;
        if (sz) builder.box('plasterWhite', 7 - i * 0.8, 0.34 - i * 0.06, 0.5, { x: 0, y: 0.9 - i * 0.3, z: sz * off, uv: 1.2, color: white }, parent);
        else builder.box('plasterWhite', 0.5, 0.34 - i * 0.06, 7 - i * 0.8, { x: sx * off, y: 0.9 - i * 0.3, z: 0, uv: 1.2, color: white }, parent);
      }
    }
    const hallW = 15, hallH = 8.4;
    builder.box('plasterWhite', hallW, hallH, hallW, { x: 0, y: 1.66 + hallH / 2, z: 0, uv: 3, color: white }, parent);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      builder.box('concrete', 1.5, hallH + 0.2, 1.5, { x: sx * (hallW / 2 - 0.3), y: 1.66 + hallH / 2, z: sz * (hallW / 2 - 0.3), uv: 1.6, color: shade }, parent);
    }
    builder.box('concrete', hallW + 0.6, 0.45, hallW + 0.6, { x: 0, y: 1.66 + hallH, z: 0, uv: 1.8, color: white }, parent);
    const roofY = 1.66 + hallH + 0.22;
    // pointed-arch openings on all four sides
    for (let i = 0; i < 4; i++) {
      const ang = (i * PI) / 2;
      const nx = Math.sin(ang), nz = Math.cos(ang);
      const sp = plotMatrix(x + nx * (hallW / 2 + 0.04), z + nz * (hallW / 2 + 0.04), ang);
      for (const off of [-4.4, 0, 4.4]) {
        builder.box('paint', 2.6, 5.6, 0.16, { x: off, y: 1.66 + 3.3, z: 0.02, color: green }, sp);
        builder.cyl('paint', 1.3, 1.3, 0.16, 14, { x: off, y: 1.66 + 6.1, z: 0.02, rx: HALF_PI, color: green }, sp);
        builder.box('concrete', 0.32, 6.2, 0.26, { x: off - 1.46, y: 1.66 + 3.6, z: 0.06, uv: 1.2, color: white }, sp);
        builder.box('concrete', 0.32, 6.2, 0.26, { x: off + 1.46, y: 1.66 + 3.6, z: 0.06, uv: 1.2, color: white }, sp);
      }
    }
    // drum, dome and finial
    builder.cyl('plasterWhite', 6.6, 6.9, 2.6, 18, { x: 0, y: roofY + 1.3, z: 0, uv: 2.4, color: white }, parent);
    builder.cyl('concrete', 7.1, 6.8, 0.3, 18, { x: 0, y: roofY + 2.75, z: 0, color: shade }, parent);
    builder.sphere('plasterWhite', 6.4, 20, 12, { x: 0, y: roofY + 2.9, z: 0, sy: 1.2, thetaLength: HALF_PI, color: white }, parent);
    builder.cyl('metal', 0.09, 0.09, 2.2, 6, { x: 0, y: roofY + 2.9 + 7.68 + 1.1, z: 0, color: 0xd8b25a }, parent);
    builder.torus('metal', 0.45, 0.07, 6, 14, { x: 0, y: roofY + 2.9 + 7.68 + 2.0, z: 0, rz: 0.5, arc: 4.3, color: 0xe0b755 }, parent);
    // four minarets
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const mx = sx * 11.4, mz = sz * 11.4;
      builder.box('plasterWhite', 2.4, 2.4, 2.4, { x: mx, y: 1.66 + 0.3, z: mz, uv: 1.6, color: shade }, parent);
      builder.box('plasterWhite', 1.7, 12.5, 1.7, { x: mx, y: 1.66 + 6.5, z: mz, uv: 2.2, color: white }, parent);
      builder.box('concrete', 2.7, 0.35, 2.7, { x: mx, y: 1.66 + 12.9, z: mz, uv: 1.4, color: white }, parent);
      builder.box('concrete', 2.7, 0.8, 2.7, { x: mx, y: 1.66 + 13.4, z: mz, uv: 1.4, color: shade }, parent);
      builder.cyl('plasterWhite', 0.72, 0.8, 3.4, 10, { x: mx, y: 1.66 + 15.5, z: mz, uv: 1.8, color: white }, parent);
      builder.cyl('concrete', 1.15, 0.85, 0.28, 10, { x: mx, y: 1.66 + 17.2, z: mz, uv: 1.4, color: shade }, parent);
      builder.sphere('plasterWhite', 0.95, 10, 7, { x: mx, y: 1.66 + 17.35, z: mz, sy: 1.25, thetaLength: HALF_PI, color: white }, parent);
      builder.cyl('metal', 0.05, 0.05, 1.5, 5, { x: mx, y: 1.66 + 19.55, z: mz, color: 0xd0ab54 }, parent);
    }
    addCollider(parent, 0, 0, 28.6, 28.6, 12, 'house');
    mapData.buildings.push({ x, z, w: 28.6, d: 28.6, rot: 0, type: 'mazar' });
    mapData.landmarks.push({ name: 'MAZAR-E-QUAID', x, z, kind: 'mazar' });

    // paved plaza with name board and flag poles on the road side (-Z)
    builder.box('pavers', 24, 0.1, 20, { x, y: 0.055, z: z - 24, uv: 2.6, color: 0xe3d8c2 });
    builder.box('concrete', 24.4, 0.34, 0.5, { x, y: 0.17, z: z - 34.2, uv: 1.6, color: 0xcfc5b2 });
    for (const ox of [-3.4, 3.4]) {
      builder.box('concrete', 0.6, 5.2, 0.6, { x: x + ox, y: 2.6, z: z - 35.4, uv: 1.5, color: 0xe6dfd0 });
      builder.box('concrete', 0.8, 0.18, 0.8, { x: x + ox, y: 5.3, z: z - 35.4, uv: 1.4, color: 0xcfc5b2 });
    }
    builder.box('paint', 7.6, 1.3, 0.16, { x, y: 4.4, z: z - 35.4, color: 0x0e4f32 });
    addSign(textures.signs.mazar, plotMatrix(x, z - 35.4, 0), 0, 4.4, -0.14, 7.3, 1.1, PI);
    // green flag on a tall pole
    const fx = x - 9.5, fz = z - 31;
    builder.cyl('metal', 0.07, 0.1, 11, 8, { x: fx, y: 5.5, z: fz, color: 0xc9c6bd });
    builder.box('paint', 0.05, 1.5, 2.4, { x: fx, y: 10.1, z: fz + 1.25, color: 0x1d6b48 });
    builder.cyl('paint', 0.26, 0.26, 0.05, 12, { x: fx + 0.04, y: 10.1, z: fz + 1.2, rz: HALF_PI, color: 0xf4f1e8 });
    addWorldCollider(fx, fz, 0.6, 0.6, 4, 'prop');
  }

  // Teen Talwar, Clifton: three steel swords on a roundabout island.
  function addTeenTalwar({ x, z }) {
    builder.cyl('concrete', 6.4, 6.8, 0.5, 24, { x, y: 0.25, z, uv: 2.0, color: 0xd6cdbb });
    builder.cyl('pavers', 5.6, 5.6, 0.08, 24, { x, y: 0.54, z, uv: 2.2, color: 0xe0d6c2 });
    builder.box('concrete', 3.6, 0.5, 3.6, { x, y: 0.83, z, uv: 1.6, color: 0xbfb6a5 });
    builder.box('concrete', 2.6, 1.1, 2.6, { x, y: 1.63, z, uv: 1.6, color: 0xa9a294 });
    const metal = 0xb9bfc5, metalDark = 0x8a9096, gold = 0xc9a44e;
    const sword = (ox, tilt, bladeH) => {
      const base = 2.2;
      const sx = x + ox;
      const topX = sx + Math.sin(tilt) * bladeH;
      builder.box('metal', 1.5, 0.2, 0.34, { x: sx, y: base + 0.55, z, rz: tilt, color: gold });
      builder.cyl('metal', 0.14, 0.19, 0.9, 6, { x: sx, y: base + 0.1, z, rz: tilt, color: metalDark });
      builder.cyl('metal', 0.16, 0.46, bladeH, 4, { x: sx + Math.sin(tilt) * bladeH * 0.5, y: base + 0.65 + bladeH * 0.5, z, rz: tilt, color: metal });
      builder.cone('metal', 0.16, 0.9, 4, { x: topX, y: base + 0.65 + bladeH + 0.4, z, rz: tilt, color: metal });
    };
    sword(-1.55, -0.11, 8.6);
    sword(1.55, 0.11, 8.6);
    sword(0, 0, 11.2);
    addWorldCollider(x, z, 9.5, 9.5, 2.6, 'prop');
    // name board on the approach from Clifton Road
    for (const ox of [-2.1, 2.1]) builder.cyl('metal', 0.055, 0.065, 2.5, 6, { x: x + ox, y: 1.25, z: z - 13.5, color: 0x7f878c });
    builder.box('paint', 4.8, 1.1, 0.1, { x, y: 2.1, z: z - 13.56, color: 0x1a3a2a });
    addSign(textures.signs.teenTalwar, plotMatrix(x, z - 13.5, 0), 0, 2.1, -0.14, 4.6, 0.95, PI);
    mapData.buildings.push({ x, z, w: 10, d: 10, rot: 0, type: 'monument' });
    mapData.landmarks.push({ name: 'TEEN TALWAR', x, z, kind: 'monument' });
  }

  // Habib Bank Plaza: the tall glass-and-concrete tower on I.I. Chundrigar Road.
  function addHabibPlaza({ x, z }) {
    const concrete = 0xd9d6cf, slab = 0xbfbcb4, glassA = 0x3a5d78, glassB = 0x2c4a63;
    builder.box('concrete', 24, 0.4, 24, { x, y: 0.2, z, uv: 2.0, color: 0xbdb7aa });
    builder.box('concrete', 20, 6.2, 20, { x, y: 0.4 + 3.1, z, uv: 2.6, color: concrete });
    for (const [dx, dz, w, d] of [[0, 10.06, 17.4, 0.12], [0, -10.06, 17.4, 0.12], [10.06, 0, 0.12, 17.4], [-10.06, 0, 0.12, 17.4]]) {
      builder.box('glass', w, 2.6, d, { x: x + dx, y: 0.4 + 3.4, z: z + dz, color: glassB });
    }
    // entrance canopy
    builder.box('metal', 9.0, 0.22, 3.2, { x, y: 4.2, z: z - 11.0, color: 0x9aa0a4 });
    for (const ox of [-4.2, 4.2]) builder.cyl('metal', 0.14, 0.16, 4.0, 8, { x: x + ox, y: 2.2, z: z - 12.2, color: 0xd6d3cb });
    // tower shaft: alternating glass curtain wall and concrete spandrels
    const floors = 16;
    const y0 = 6.6, fh = 3.12;
    for (let i = 0; i < floors; i++) {
      const yb = y0 + i * fh;
      builder.box('concrete', 13.8, 0.56, 13.8, { x, y: yb + 0.28, z, uv: 2.2, color: slab });
      builder.box('glass', 12.6, fh - 0.6, 12.6, { x, y: yb + 0.56 + (fh - 0.6) / 2, z, color: i % 2 ? glassA : glassB });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      builder.box('concrete', 0.9, floors * fh, 0.9, { x: x + sx * 6.15, y: y0 + (floors * fh) / 2, z: z + sz * 6.15, uv: 2.4, color: concrete });
    }
    const topY = y0 + floors * fh;
    builder.box('concrete', 14.6, 1.5, 14.6, { x, y: topY + 0.75, z, uv: 1.8, color: concrete });
    builder.box('paint', 9.4, 1.3, 0.2, { x, y: topY + 0.8, z: z - 7.36, color: 0x10365f });
    addSign(textures.signs.habib, plotMatrix(x, z - 7.46, 0), 0, topY + 0.8, 0, 9.0, 1.15, PI);
    builder.box('paint', 9.4, 1.3, 0.2, { x, y: topY + 0.8, z: z + 7.36, color: 0x10365f });
    addSign(textures.signs.habib, plotMatrix(x, z + 7.46, 0), 0, topY + 0.8, 0, 9.0, 1.15, 0);
    builder.cyl('metal', 0.16, 0.24, 9.5, 6, { x, y: topY + 1.5 + 4.75, z, color: 0xb7bcc0 });
    builder.sphere('lamp', 0.3, 8, 6, { x, y: topY + 1.5 + 9.7, z, color: 0xff5a4a });
    addWorldCollider(x, z, 21, 21, topY + 2, 'house');
    addWorldCollider(x, z - 11.4, 9.4, 3.2, 4.3, 'prop');
    mapData.buildings.push({ x, z, w: 21, d: 21, rot: 0, type: 'tower' });
    mapData.landmarks.push({ name: 'HABIB BANK PLAZA', x, z, kind: 'tower' });
  }

  // Sea View, Clifton: sand beach, sea, palms, umbrellas and the beach board.
  function addSeaView() {
    const beachX1 = 150, beachX2 = 176;
    builder.box('dirt', beachX2 - beachX1, 0.05, 520, { x: (beachX1 + beachX2) / 2, y: 0.02, z: 0, uv: 9, color: 0xe2c99c });
    builder.box('solidDark', 5, 0.03, 520, { x: beachX2 - 3.6, y: 0.03, z: 0, color: 0xcbb185 });
    const seaMat = new THREE.MeshStandardMaterial({ color: 0x2c7ea8, roughness: 0.16, metalness: 0.08, envMapIntensity: 1.25 });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1), seaMat);
    sea.rotation.x = -HALF_PI;
    sea.position.set(beachX2 + 450, 0.05, 0);
    sea.receiveShadow = true;
    sea.name = 'sea';
    scene.add(sea);
    for (let i = 0; i < 4; i++) {
      builder.box('paint', 0.55 + i * 0.25, 0.02, 500, { x: beachX2 + 0.9 + i * 1.7, y: 0.07, z: 0, color: 0xeef5f3 });
    }
    // SEA VIEW board facing the beach approach
    for (const oz of [-2.2, 2.2]) builder.cyl('metal', 0.06, 0.07, 3.7, 6, { x: 151.6, y: 1.85, z: 16 + oz, color: 0x7f878c });
    builder.box('paint', 0.1, 1.2, 5.0, { x: 151.54, y: 3.2, z: 16, color: 0x0d5c7a });
    addSign(textures.signs.seaView, plotMatrix(151.6, 16, -HALF_PI), 0, 3.2, 0.15, 4.8, 1.05, 0);
    const palms = [[155, -30], [158, -12], [154, 2], [168, -40], [171, 14], [156, 62], [169, 66], [153, 82], [166, 96], [159, -58], [170, 118], [155, 132]];
    for (const [px, pz] of palms) addPalm(px, pz, 0.9 + (((px + pz) % 3) + 3) % 3 * 0.08);
    for (const [ux, uz, col] of [[161, 38, 0xe8503a], [164, 22, 0xf2b632], [159, 51, 0x2f8fc4], [166, 6, 0x3fae5a]]) {
      builder.cyl('metal', 0.04, 0.05, 2.4, 6, { x: ux, y: 1.2, z: uz, color: 0x8b8f92 });
      builder.cone('paint', 1.5, 0.55, 10, { x: ux, y: 2.5, z: uz, color: col, openEnded: true });
      builder.box('pavers', 1.8, 0.03, 2.6, { x: ux, y: 0.06, z: uz, ry: 0.2, uv: 1.5, color: col });
    }
    mapData.landmarks.push({ name: 'SEA VIEW', x: 166, z: 40, kind: 'sea' });
  }

  // Karachi street food props that pair with the NPCs.
  function buildKarachiProps() {
    // Burns Road chai stall on the footpath
    {
      const p = plotMatrix(20.9, -50.4, HALF_PI);
      builder.box('wood', 2.2, 0.08, 0.95, { x: 0, y: 0.86, z: 0, uv: 1.2, color: 0x9a7650 }, p);
      for (const [lx, lz] of [[-0.95, -0.34], [0.95, -0.34], [-0.95, 0.34], [0.95, 0.34]]) {
        builder.box('wood', 0.08, 0.84, 0.08, { x: lx, y: 0.42, z: lz, uv: 0.8, color: 0x6f5338 }, p);
      }
      for (const [lx, lz] of [[-1.25, -0.8], [1.25, -0.8], [-1.25, 0.8], [1.25, 0.8]]) {
        builder.cyl('wood', 0.035, 0.045, 2.5, 6, { x: lx, y: 1.25, z: lz, uv: 0.9, color: 0xb29162 }, p);
      }
      builder.box('paint', 2.9, 0.05, 2.0, { x: 0, y: 2.52, z: 0.05, rx: 0.1, color: 0x1f6b4a }, p);
      builder.box('paint', 2.9, 0.14, 0.05, { x: 0, y: 2.36, z: 1.02, color: 0xf0d491 }, p);
      builder.cyl('metal', 0.22, 0.25, 0.34, 12, { x: -0.62, y: 1.07, z: 0.05, color: 0x8b8f92 }, p);
      builder.cyl('metal', 0.08, 0.2, 0.12, 10, { x: -0.62, y: 1.3, z: 0.05, color: 0x777b7e }, p);
      for (let i = 0; i < 6; i++) builder.cyl('paint', 0.038, 0.028, 0.09, 8, { x: -0.18 + i * 0.14, y: 0.95, z: -0.22 + (i % 2) * 0.12, color: 0xece6d6 }, p);
      for (let i = 0; i < 3; i++) builder.cyl('glass', 0.1, 0.1, 0.26, 10, { x: 0.55 + i * 0.26, y: 1.03, z: -0.26, color: 0x6b5a44 }, p);
      builder.box('paint', 2.1, 0.5, 0.08, { x: 0, y: 2.2, z: 0.86, color: 0x7c1f18 }, p);
      addSign(textures.signs.chai, p, 0, 2.2, 0.92, 1.95, 0.42, 0);
      addWorldCollider(20.9, -50.4, 1.25, 2.6, 1.2, 'prop');
    }
    // fruit / sabzi rehri at the bazaar corner
    {
      const p = plotMatrix(25.6, -57.3, 0.05);
      builder.box('wood', 0.95, 0.5, 1.75, { x: 0, y: 0.72, z: 0, uv: 1.1, color: 0x9a7650 }, p);
      builder.box('wood', 1.08, 0.06, 1.9, { x: 0, y: 0.99, z: 0, uv: 1.1, color: 0x6f5338 }, p);
      for (const oz of [-0.6, 0.6]) builder.cyl('rubber', 0.34, 0.34, 0.09, 12, { x: 0.56, y: 0.34, z: oz, rz: HALF_PI, color: 0x171717 }, p);
      const fruits = [[-0.2, -0.62, 0xf2b632], [-0.2, 0.0, 0xc9382c], [-0.2, 0.62, 0x3fae5a], [0.2, -0.32, 0xe8792b], [0.2, 0.34, 0xf2d24a]];
      for (const [fx, fz, col] of fruits) {
        builder.box('wood', 0.38, 0.2, 0.5, { x: fx, y: 1.12, z: fz, uv: 0.9, color: 0xa9855c }, p);
        for (let k = 0; k < 5; k++) builder.sphere('paint', 0.09, 7, 5, { x: fx - 0.12 + (k % 3) * 0.12, y: 1.24, z: fz - 0.14 + Math.floor(k / 3) * 0.2, color: col }, p);
      }
      builder.cyl('metal', 0.035, 0.035, 0.05, 8, { x: 0.42, y: 1.04, z: 0.2, color: 0x9a9da0 }, p);
      addWorldCollider(25.6, -57.3, 1.3, 2.0, 1.2, 'prop');
    }
    // gola ganda cart at Sea View
    {
      const p = plotMatrix(159.1, 30.3, 0.1);
      builder.box('wood', 0.9, 0.7, 1.5, { x: 0, y: 0.62, z: 0, uv: 1.1, color: 0x2f8fc4 }, p);
      builder.box('glass', 0.72, 0.36, 1.0, { x: 0, y: 1.15, z: 0, color: 0xbfe3f2 }, p);
      builder.box('paint', 0.66, 0.08, 0.92, { x: 0, y: 1.34, z: 0, color: 0xf5f2ea }, p);
      for (const oz of [-0.48, 0.48]) builder.cyl('rubber', 0.3, 0.3, 0.08, 12, { x: 0.45, y: 0.3, z: oz, rz: HALF_PI, color: 0x171717 }, p);
      [0xe8452c, 0xf2b632, 0x3fae5a, 0x7a4fa0, 0xe8792b].forEach((col, i) => builder.cyl('paint', 0.045, 0.05, 0.3, 8, { x: -0.5, y: 0.55, z: -0.5 + i * 0.25, color: col }, p));
      builder.cyl('metal', 0.03, 0.035, 2.5, 6, { x: 0.35, y: 1.25, z: -0.6, color: 0x8b8f92 }, p);
      builder.cone('paint', 1.25, 0.45, 12, { x: 0.35, y: 2.55, z: -0.6, color: 0x1c6fa8, openEnded: true }, p);
      addWorldCollider(159.1, 30.3, 1.2, 1.7, 1.4, 'prop');
    }
  }

  // ---------------------------------------------------------------------------
  // World assembly
  // ---------------------------------------------------------------------------
  buildRoads();

  // --- North blocks (above North Colony Road) ---
  for (const cx of [-46, -30]) {
    addHouse({ x: cx, z: -199.5, w: 15.2, d: 21.5, rot: PI, floors: 1 });
    addHouse({ x: cx, z: -175.0, w: 15.2, d: 21.5, rot: 0, floors: 2 });
  }
  addHouse({ x: -3.75, z: -199.5, w: 17.3, d: 21.5, rot: PI, floors: 2 });
  addHouse({ x: 14.1, z: -199.5, w: 16.0, d: 21.5, rot: PI, floors: 1 });
  addHouse({ x: -3.75, z: -175.0, w: 17.3, d: 21.5, rot: 0, floors: 1 });
  addEmptyPlot({ x: 14.1, z: -175.0, w: 16.0, d: 21.5, rot: 0, kind: 'garden' });
  addHouse({ x: 47.5, z: -175.0, w: 17.8, d: 21.5, rot: 0, floors: 1 });
  addHouse({ x: 66.5, z: -175.0, w: 17.8, d: 21.5, rot: 0, floors: 2, style: 'brick' });
  addField({ x: 60, z: -197.5, w: 43, d: 22, color: 0x86b75e, tint: '#84b55c', trees: false });
  addField({ x: -81.5, z: -186.3, w: 25, d: 44, color: 0x72b04c, tint: '#70ae4a', orchard: 7.2, seed: 501 });
  mapData.fields.push({ x: 68, z: -198, w: 26, d: 16, tint: '#a39c78' });

  // --- West strip along E1 Street (including HOME) ---
  const westZ = [-143.5, -121.8, -100.1, -78.4, -56.7, -35.0];
  westZ.forEach((z, i) => {
    addHouse({
      x: -77.3, z, w: 19.6, d: 27, rot: HALF_PI,
      floors: i % 2 === 0 ? 2 : 1,
      style: i === 3 ? 'brick' : 'plaster',
      color: i === 5 ? 0xf0e1c8 : undefined,
      boundColor: i === 5 ? 0xcfc1a8 : undefined,
      seed: i === 5 ? 777 : undefined,
      openGate: i === 5,
    });
  });
  mapData.buildings[mapData.buildings.length - 1].type = 'home';

  // --- Block F (between E1, E2, S1 and Central Road) ---
  for (const cx of [-45.5, -30.5]) {
    addHouse({ x: cx, z: -27.8, w: 14.9, d: 26.8, rot: 0, floors: 2 });
    addHouse({ x: cx, z: -70.9, w: 14.9, d: 26.8, rot: PI, floors: 1 });
  }

  // --- Block G / Colony Bazaar ---
  addHouse({ x: -2.8, z: -70.9, w: 16.4, d: 26.8, rot: PI, floors: 2 });
  addHouse({ x: -2.8, z: -27.8, w: 16.4, d: 26.8, rot: 0, floors: 1 });
  addEmptyPlot({ x: 14.0, z: -27.8, w: 16.4, d: 26.8, rot: 0, kind: 'garden' });
  const bazaarSigns = ['store', 'tandoor', 'pharmacy', 'mobiles', 'hotel'];
  const bazaarWalls = [0xefe2c8, 0xf3e6d2, 0xdbe8e3, 0xefd79c, 0xe6cdb0];
  const bazaarAwn = [[0x1f6b4a, 0xf2ead8], [0xa82c25, 0xf2ead8], [0x1d6c70, 0xf2ead8], [0xd9a11e, 0x2a2a2a], [0x2b6a45, 0xf2ead8]];
  for (let i = 0; i < 5; i++) {
    addShop({
      x: 20.35, z: -80.1 + i * 5.42, w: 5.32, d: 6.3, rot: HALF_PI,
      signKey: bazaarSigns[i], wallCol: bazaarWalls[i], awning: bazaarAwn[i],
      upper: i === 0 || i === 2, height: i === 4 ? 4.0 : 4.15, seed: 900 + i,
    });
  }

  // --- Block O: Jamia Masjid ---
  addMosque({ x: -85.5, z: 26.0, w: 21.5, d: 36.0, rot: 0 });

  // --- Block P ---
  for (const cx of [-45.5, -30.5]) {
    addHouse({ x: cx, z: 4.5, w: 14.9, d: 20.5, rot: PI, floors: 2 });
    addHouse({ x: cx, z: 33.65, w: 14.9, d: 20.5, rot: 0, floors: 1 });
  }

  // --- Block Q ---
  addEmptyPlot({ x: -2.8, z: 4.5, w: 16.4, d: 20.5, rot: PI, kind: 'sale' });
  addHouse({ x: 14.0, z: 4.5, w: 16.4, d: 20.5, rot: PI, floors: 2 });
  addHouse({ x: -2.8, z: 33.65, w: 16.4, d: 20.5, rot: 0, floors: 1 });
  addHouse({ x: 14.0, z: 33.65, w: 16.4, d: 20.5, rot: 0, floors: 2, style: 'brick' });

  // --- North of Factory Lane: houses near the road ---
  addHouse({ x: 44.3, z: -134.8, w: 13.8, d: 25.0, rot: 0, floors: 2 });
  addHouse({ x: 59.0, z: -134.8, w: 13.8, d: 25.0, rot: 0, floors: 1 });
  // Karam Ceramics showroom row on Hub Dam Road
  const karamSigns = ['karam', 'tiles', 'cement', 'paint'];
  const karamWalls = [0xeee4d2, 0xe8ddca, 0xdccfbd, 0xf1ece2];
  const karamAwn = [[0x173f73, 0xf0d491], [0x1e4e63, 0xf0d491], [0xa92c21, 0xf2ead8], [0x1e4e86, 0xf2ead8]];
  for (let i = 0; i < 4; i++) {
    addShop({
      x: 80.15, z: -142.35 + i * 5.42, w: 5.32, d: 6.2, rot: HALF_PI,
      signKey: karamSigns[i], wallCol: karamWalls[i], awning: karamAwn[i],
      upper: i === 0 || i === 1, seed: 950 + i,
    });
  }

  // --- Korangi Industrial Area, Empress Market, Mazar-e-Quaid on the right side ---
  addFactory({ x: 59.2, z: -82, w: 47.2, d: 60 });
  addField({ x: 60, z: -28, w: 44, d: 26, color: 0x72b04c, tint: '#70ae4a', trees: true, seed: 601 });
  // Empress Market hall and its paved plaza (Saddar)
  addEmpressMarket({ x: 60, z: 14 });
  builder.box('pavers', 34, 0.09, 16, { x: 60, y: 0.05, z: 34, uv: 2.6, color: 0xe2d8c4 });
  for (const [tx, tz] of [[42.5, 27], [42.5, 41], [77.5, 27], [77.5, 41], [47, 44], [73, 44]]) addTree(tx, tz, { s: 0.95 });
  // Mazar-e-Quaid with its plaza, flag and gardens
  addMazar({ x: 60, z: 96 });
  builder.box('field', 44, 0.03, 64, { x: 60, y: 0.011, z: 86, uv: 9, color: 0x7cb658 });
  mapData.fields.push({ x: 60, z: 86, w: 44, d: 64, tint: '#78b454' });
  for (const [tx, tz] of [[40, 70], [80, 70], [40, 112], [80, 112], [44, 88], [76, 88], [46, 60], [74, 60]]) addTree(tx, tz, { s: 1.0 });

  // --- Lower blocks ---
  for (const cx of [-55.0, -36.5]) {
    addHouse({ x: cx, z: 63.5, w: 17.2, d: 23.0, rot: PI, floors: cx > -50 ? 2 : 1 });
    addHouse({ x: cx, z: 106.6, w: 17.2, d: 23.0, rot: 0, floors: cx > -50 ? 1 : 2 });
  }
  addHouse({ x: -2.8, z: 65.5, w: 16.4, d: 27.0, rot: PI, floors: 1 });
  addEmptyPlot({ x: 14.0, z: 65.5, w: 16.4, d: 27.0, rot: PI, kind: 'garden' });
  addHouse({ x: -2.8, z: 104.6, w: 16.4, d: 27.0, rot: 0, floors: 2 });
  addConstruction({ x: 14.0, z: 104.6, w: 16.4, d: 27.0, rot: 0, seed: 1201 });
  addField({ x: -86.5, z: 86, w: 21, d: 62, color: 0x76b351, tint: '#74b14f', orchard: 8.5, seed: 701 });
  addField({ x: -88, z: 143, w: 21, d: 31, color: 0xb7a975, tint: '#b4a776', seed: 702 });
  addField({ x: 60, z: 151, w: 40, d: 34, color: 0x72b04c, tint: '#70ae4a', seed: 703, trees: false });
  // Teen Talwar roundabout in its park (Clifton)
  addTeenTalwar({ x: 60, z: 151 });
  for (const [tx, tz] of [[43, 137], [77, 137], [42, 166], [78, 166], [49, 168], [72, 168]]) addPalm(tx, tz, 0.95);
  addTree(46, 142, { s: 1.0 });
  addTree(75, 143, { s: 0.95 });

  // --- South of South Colony Road ---
  addHouse({ x: -55.0, z: 137.9, w: 17.2, d: 24.0, rot: PI, floors: 1 });
  addHouse({ x: -36.5, z: 137.9, w: 17.2, d: 24.0, rot: PI, floors: 2 });
  addEmptyPlot({ x: -2.8, z: 137.9, w: 16.4, d: 24.0, rot: PI, kind: 'sale' });
  addHouse({ x: 14.0, z: 137.9, w: 16.4, d: 24.0, rot: PI, floors: 1, style: 'brick' });

  // --- West of West Colony Road ---
  for (const z of [-150, -122, -92, -44]) {
    addHouse({ x: -116.2, z, w: 20.0, d: 23.0, rot: HALF_PI, floors: z === -122 || z === -44 ? 2 : 1 });
  }
  addField({ x: -121, z: 10, w: 22, d: 52, color: 0xa59c72, tint: '#a59c75', trees: true, seed: 711 });
  addField({ x: -121, z: -200, w: 22, d: 32, color: 0x9a946f, tint: '#9c9672', seed: 712, trees: true });

  // --- North fringe ---
  addField({ x: -50, z: -233, w: 92, d: 22, color: 0xa59a76, tint: '#a69b77', trees: true, seed: 721 });
  addField({ x: 45, z: -233, w: 76, d: 22, color: 0x7db858, tint: '#7bb656', seed: 722, trees: true });

  // --- East of Hub Dam Road ---
  addHouse({ x: 115.0, z: -191, w: 22.0, d: 21.0, rot: -HALF_PI, floors: 1 });
  addHouse({ x: 115.0, z: -160, w: 22.0, d: 21.0, rot: -HALF_PI, floors: 2 });
  addHouse({ x: 116.5, z: -128, w: 23.0, d: 23.0, rot: -HALF_PI, floors: 1, style: 'brick' });
  // Habib Bank Plaza tower at the corner of Shahrah-e-Faisal and I.I. Chundrigar Road
  addHabibPlaza({ x: 119, z: -50 });
  addField({ x: 137, z: 0, w: 22, d: 56, color: 0x8f9a6a, tint: '#8e9a6a', orchard: 8.8, seed: 801 });
  addHouse({ x: 113.8, z: 67, w: 22.5, d: 20.0, rot: -HALF_PI, floors: 2 });
  addHouse({ x: 113.8, z: 100, w: 22.5, d: 20.0, rot: -HALF_PI, floors: 1 });
  addHouse({ x: 113.8, z: 148, w: 22.5, d: 20.0, rot: -HALF_PI, floors: 2, style: 'brick' });
  addField({ x: 137.0, z: 100, w: 24, d: 84, color: 0xb7aa76, tint: '#b6aa77', seed: 802 });
  addField({ x: 127, z: 203, w: 42, d: 44, color: 0x72b14d, tint: '#70af4b', trees: true, seed: 803 });
  addField({ x: 139, z: -112, w: 18, d: 30, color: 0x7eb95a, tint: '#7cb758', seed: 804 });
  addField({ x: 100, z: 204, w: 22, d: 44, color: 0xc2ae82, tint: '#c0ad82', seed: 805, trees: true });

  // Parked vehicles are real GLB models and are placed once their files have loaded (see below).

  // --- Trees along the main road and scattered around the edges ---
  const roadTreeZ = [-236, -204, -172, -64, -28, 22, 48, 118, 162, 214];
  for (const z of roadTreeZ) addTree(102.0 + (z % 3) * 0.4, z, { s: 1.0 + ((z + 300) % 5) * 0.08 });
  for (const [tx, tz, s] of [[-129, -164, 1.3], [-131, 56, 1.2], [-127, 120, 1.3], [-108, -236, 1.1], [-2, -233, 1.2], [108, 55, 1.15], [104, -92, 0.95], [149, 62, 1.3], [150, -4, 1.2], [34, -185, 1.1], [86, 208, 1.1]]) {
    addTree(tx, tz, { s });
  }
  // shade trees near the bazaar, mosque and the residential streets
  addTree(24.6, -52.6, { s: 0.95 });
  addTree(-73.9, 9.0, { s: 0.9 });
  addTree(-72.8, 18.0, { s: 0.8 });
  for (const [tx, tz, s, small] of [
    [-64.9, -48.5, 0.86, false], [-64.8, -66.0, 0.78, false], [-55.2, -58.0, 0.8, false],
    [-64.9, -92.0, 0.9, false], [-55.2, -138.0, 0.82, false], [-64.9, 89.0, 0.84, false],
    [32.7, -28.0, 0.8, true], [32.6, -102.0, 0.86, false], [23.9, -10.0, 0.8, true],
    [79.0, -70.0, 0.85, true], [78.8, 12.0, 0.9, false], [24.2, 28.0, 0.84, false],
  ]) addTree(tx, tz, { s, small });

  // --- Wait for the vehicle / utility-pole models, then place the parked vehicles ---
  await modelsReady;
  for (const v of VEHICLES) {
    const placed = worldModels.addVehicle(v);
    if (!placed) continue;
    const c = Math.abs(Math.cos(v.rot));
    const s = Math.abs(Math.sin(v.rot));
    const cw = c * placed.width + s * placed.depth;
    const cd = s * placed.width + c * placed.depth;
    const col = addWorldCollider(v.x, v.z, cw + 0.25, cd + 0.25, Math.max(1.35, placed.height), 'vehicle');
    mapData.vehicles.push({ type: v.type, x: v.x, z: v.z, rot: v.rot || 0, scale: v.scale || 1, group: placed.group, width: placed.width, depth: placed.depth, height: placed.height, collider: col });
  }

  // --- Street lights, poles, wires, street sign, props ---
  buildStreetFurniture();
  buildKarachiProps();
  addSeaView();

  // ---------------------------------------------------------------------------
  // Ground, hills and trees
  // ---------------------------------------------------------------------------
  const groundMap = textures.dirt.map.clone();
  groundMap.repeat.set(150, 150);
  groundMap.needsUpdate = true;
  const groundNormal = textures.dirt.normalMap.clone();
  groundNormal.repeat.set(150, 150);
  groundNormal.needsUpdate = true;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1500, 1500, 1, 1),
    new THREE.MeshStandardMaterial({ map: groundMap, normalMap: groundNormal, normalScale: new THREE.Vector2(0.8, 0.8), color: 0xc8b596, roughness: 1, metalness: 0, envMapIntensity: 0.25 })
  );
  ground.rotation.x = -HALF_PI;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);

  // distant dusty hills to close the horizon
  const hillCols = [0x9d876c, 0xa99273, 0x917c61, 0xb09a7c];
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + 0.1;
    const rad = 540 + (i % 4) * 26;
    const hh = 30 + ((i * 7) % 5) * 7;
    builder.sphere('hills', 1, 12, 7, {
      x: Math.cos(ang) * rad, y: -hh * 0.22, z: Math.sin(ang) * rad,
      sx: hh * 3.4 + (i % 3) * 30, sy: hh, sz: hh * 2.1 + (i % 2) * 28, ry: i * 0.9,
      color: hillCols[i % hillCols.length],
    });
  }

  // Legacy low-poly tree code is kept only as a reference; real trees come from Trees.js.
  function buildLegacyTrees() {
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 1, 6);
    trunkGeo.translate(0, 0.5, 0);
    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, trees.length * 2);
    const dummy = new THREE.Object3D();
    const leafPalette = [0x3d6a32, 0x4b793b, 0x355d2d, 0x5a8142, 0x456f38, 0x3f7439];
    const col = new THREE.Color();

    trees.forEach((t, i) => {
      const s = t.s;
      const h = (t.small ? 1.3 : 2.5) * s;
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(s * (t.small ? 0.85 : 1.0), h, s * (t.small ? 0.85 : 1.0));
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      col.setHex(0x5b4634).multiplyScalar(0.82 + t.tone * 0.3);
      trunks.setColorAt(i, col);

      const rad = (t.small ? 0.95 : 1.32) * s;
      const baseY = h + rad * 0.55;
      dummy.position.set(t.x, baseY, t.z);
      dummy.rotation.set(t.tone * 0.6, t.rot, t.tone * 0.4);
      dummy.scale.set(rad, rad * 0.85, rad);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 2, dummy.matrix);
      col.setHex(leafPalette[Math.floor(t.tone * leafPalette.length) % leafPalette.length]).multiplyScalar(0.86 + t.tone * 0.3);
      leaves.setColorAt(i * 2, col);

      dummy.position.set(t.x + rad * 0.55, baseY - rad * 0.25, t.z + rad * 0.25);
      dummy.rotation.set(0.3, t.rot + 1.1, 0.2);
      dummy.scale.set(rad * 0.7, rad * 0.6, rad * 0.7);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 2 + 1, dummy.matrix);
      col.setHex(leafPalette[(Math.floor(t.tone * leafPalette.length) + 2) % leafPalette.length]).multiplyScalar(0.82 + t.tone * 0.25);
      leaves.setColorAt(i * 2 + 1, col);

      mapData.trees.push({ x: t.x, z: t.z, small: t.small });
    });
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    trunks.castShadow = true;
    trunks.receiveShadow = false;
    leaves.castShadow = true;
    leaves.receiveShadow = false;
    trunks.frustumCulled = false;
    leaves.frustumCulled = false;
    trunks.name = 'tree-trunks';
    leaves.name = 'tree-leaves';
    scene.add(trunks);
    scene.add(leaves);
  }
  const treeInfo = buildTrees(scene, trees, timeUniform, streamer);

  // Home pin above the gate
  const homeSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.signs.home, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  }));
  homeSprite.position.set(mapData.home.x, 3.05, mapData.home.z);
  homeSprite.scale.set(1.3, 1.3, 1);
  homeSprite.renderOrder = 5;
  homeSprite.name = 'home-marker';
  scene.add(homeSprite);

  // Register the static world as streamable grid chunks (built as the player approaches)
  const chunkCount = builder.buildStreamed(scene, materials, ['hills'], streamer);

  // ---------------------------------------------------------------------------
  // Location names
  // ---------------------------------------------------------------------------
  const zones = [
    { name: 'Sea View, Clifton', test: (x, z) => x >= 146 },
    { name: 'Burns Road', test: (x, z) => (x > 8 && x < 34 && z > -86 && z < -40) || Math.abs(x + 60) < 10 },
    { name: 'Korangi Industrial Area', test: (x, z) => x > 34 && x < 84 && z > -114 && z < -50 },
    { name: 'Empress Market', test: (x, z) => x > 34 && x < 86 && z > -16 && z < 50 },
    { name: 'Mazar-e-Quaid', test: (x, z) => x > 34 && x < 86 && z > 56 && z < 122 },
    { name: 'Teen Talwar, Clifton', test: (x, z) => x > 34 && x < 86 && z > 128 && z < 176 },
    { name: 'Jamia Masjid', test: (x, z) => Math.hypot(x - (-85.5), z - 26) < 24 },
    { name: 'Habib Bank Plaza', test: (x, z) => Math.hypot(x - 119, z + 50) < 24 },
    { name: 'Shahrah-e-Faisal', test: (x, z) => Math.abs(x - 92) < 11 },
  ];

  function distToSegment(px, pz, r) {
    const dx = r.x2 - r.x1;
    const dz = r.z2 - r.z1;
    const len2 = dx * dx + dz * dz;
    let t = len2 > 0 ? ((px - r.x1) * dx + (pz - r.z1) * dz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (r.x1 + dx * t), pz - (r.z1 + dz * t));
  }

  function getLocationName(x, z) {
    for (const zn of zones) if (zn.test(x, z)) return zn.name;
    let best = null;
    let bestD = 15;
    for (const r of mapData.roads) {
      if (r.main) continue;
      const dd = distToSegment(x, z, r);
      if (dd < bestD) {
        bestD = dd;
        best = r.name;
      }
    }
    return best || 'Karachi';
  }

  function update(time) {
    homeSprite.position.y = 3.05 + Math.sin(time * 2.2) * 0.08;
  }

  return { colliders, mapData, getLocationName, update, streamer, chunks: chunkCount, homeSprite, treeInfo, models: worldModels };
}
