import * as THREE from 'three';
import { Builder, plotMatrix, localPoint } from './Builder.js';
import { mulberry32 } from './textures.js';

const PI = Math.PI;
const HALF_PI = PI / 2;

const WALL_PALETTE = [
  0xf0e3cc, 0xf3eee2, 0xecc7a6, 0xdec49a, 0xd3dfd0, 0xcbdbe2,
  0xe4c4b9, 0xecd486, 0xd2cec6, 0xf8f4ec, 0xd9a88b, 0xd6d0df,
];
const BOUNDARY_PALETTE = [0xcfc3ad, 0xbdb5a6, 0xd6c8af, 0xc4b39a, 0xc9c3ba, 0xbab2a3];
const ROOF_PALETTE = [0xcfc9be, 0xbdb7ad, 0xdad2c4, 0xb0aba4, 0xc7c1b6];
const DOOR_PALETTE = [0x5c3b25, 0x24563f, 0x1f486a, 0x6e2a2a, 0x4b3523, 0x2d5a63];
const GATE_PALETTE = [0x2e4d42, 0x273c57, 0x4b3a2a, 0x555a5f, 0x7a1f24, 0x365a6b];
const GLASS_PALETTE = [0x203746, 0x1c2e3b, 0x274553, 0x182b35];

export function buildWorld(scene, textures, materials) {
  const builder = new Builder();
  const rng = mulberry32(20261222);
  const colliders = [];
  const mapData = {
    roads: [],
    buildings: [],
    fields: [],
    trees: [],
    home: { x: -63.4, z: -35.0 },
  };
  const trees = [];
  const signMatCache = new Map();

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
    colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h, type });
  }

  function getSignMaterial(tex) {
    if (!signMatCache.has(tex)) {
      signMatCache.set(tex, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 }));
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
    trees.push({
      x, z,
      s: opts.s ?? 1,
      small: !!opts.small,
      rot: opts.rot ?? rng() * PI * 2,
      tone: rng(),
    });
  }

  function addBoundaryBoxes(parent, w, d, h, color, opts = {}) {
    const th = 0.24;
    const gateW = opts.gateW ?? 3.2;
    const wallKey = opts.key ?? 'plaster';
    const capCol = opts.capCol ?? 0xb9b2a5;
    const capH = 0.09;
    const frontSeg = (w - gateW) / 2;
    // sides
    for (const sx of [-1, 1]) {
      builder.box(wallKey, th, h, d, { x: sx * (w / 2 - th / 2), y: h / 2, z: 0, uv: 2.2, color }, parent);
      builder.box('concrete', th + 0.1, capH, d + 0.1, { x: sx * (w / 2 - th / 2), y: h + capH / 2, z: 0, uv: 1.8, color: capCol }, parent);
      addCollider(parent, sx * (w / 2 - th / 2), 0, th, d, h + capH + 0.1, 'wall');
    }
    // back
    builder.box(wallKey, w, h, th, { x: 0, y: h / 2, z: -d / 2 + th / 2, uv: 2.2, color }, parent);
    builder.box('concrete', w + 0.1, capH, th + 0.1, { x: 0, y: h + capH / 2, z: -d / 2 + th / 2, uv: 1.8, color: capCol }, parent);
    addCollider(parent, 0, -d / 2 + th / 2, w, th, h + capH + 0.1, 'wall');
    // front (left and right of gate)
    for (const sx of [-1, 1]) {
      const cx = sx * (gateW / 2 + frontSeg / 2);
      builder.box(wallKey, frontSeg, h, th, { x: cx, y: h / 2, z: d / 2 - th / 2, uv: 2.2, color }, parent);
      builder.box('concrete', frontSeg + 0.1, capH, th + 0.1, { x: cx, y: h + capH / 2, z: d / 2 - th / 2, uv: 1.8, color: capCol }, parent);
      addCollider(parent, cx, d / 2 - th / 2, frontSeg, th, h + capH + 0.1, 'wall');
    }
    // gate posts
    for (const sx of [-1, 1]) {
      builder.box('concrete', 0.44, h + 0.45, 0.44, { x: sx * (gateW / 2 + 0.02), y: (h + 0.45) / 2, z: d / 2 - th / 2, uv: 1.6, color: capCol }, parent);
      builder.box('concrete', 0.56, 0.1, 0.56, { x: sx * (gateW / 2 + 0.02), y: h + 0.5, z: d / 2 - th / 2, uv: 1.6, color: capCol }, parent);
    }
  }

  function addGate(parent, frontZ, gateW, color, h = 2.0) {
    const innerW = gateW - 0.86;
    const z = frontZ - 0.32;
    builder.box('metal', innerW, h, 0.07, { x: 0, y: 0.12 + h / 2, z, color }, parent);
    for (let i = 0; i < 7; i++) {
      const gx = -innerW / 2 + 0.18 + (i * (innerW - 0.36)) / 6;
      builder.box('metal', 0.045, h + 0.06, 0.09, { x: gx, y: 0.12 + h / 2, z: z + 0.06, color }, parent);
    }
    builder.box('metal', innerW + 0.04, 0.07, 0.11, { x: 0, y: 0.12 + h, z: z + 0.05, color }, parent);
    builder.box('metal', innerW + 0.04, 0.07, 0.11, { x: 0, y: 0.22, z: z + 0.05, color }, parent);
    // handle + lock
    builder.box('metal', 0.06, 0.22, 0.12, { x: innerW * 0.22, y: 1.1, z: z + 0.1, color: 0xb8b8b0 }, parent);
  }

  // ---------------------------------------------------------------------------
  // Roads
  // ---------------------------------------------------------------------------
  const ROADS = [
    { name: 'Hub Dam Road', x1: 92, z1: -250, x2: 92, z2: 250, width: 13.5, main: true, sw: 2.0 },
    { name: 'North Outer Road', x1: -104, z1: -214, x2: 92, z2: -214, width: 6.0, sw: 1.0 },
    { name: 'North Colony Road', x1: -104, z1: -160, x2: 92, z2: -160, width: 6.4, sw: 1.05 },
    { name: 'West Colony Road', x1: -100, z1: -214, x2: -100, z2: -10, width: 6.0, sw: 1.0 },
    { name: 'E1 Street', x1: -60, z1: -214, x2: -60, z2: -10, width: 5.6, sw: 1.0 },
    { name: 'E2 Street', x1: -16, z1: -214, x2: -16, z2: 48, width: 5.6, sw: 1.0 },
    { name: 'E3 Street', x1: 28, z1: -214, x2: 28, z2: 168, width: 6.2, sw: 1.1 },
    { name: 'Factory Lane', x1: 28, z1: -118, x2: 92, z2: -118, width: 5.6, sw: 1.0 },
    { name: 'S1 Street', x1: -60, z1: -88, x2: 28, z2: -88, width: 5.2, sw: 0.95 },
    { name: 'Central Road', x1: -100, z1: -10, x2: 28, z2: -10, width: 6.2, sw: 1.05 },
    { name: 'Mid Road', x1: -100, z1: 48, x2: 28, z2: 48, width: 5.8, sw: 1.0 },
    { name: 'Lower West Street', x1: -72, z1: 48, x2: -72, z2: 162, width: 5.2, sw: 0.95 },
    { name: 'Lower East Street', x1: -20, z1: 48, x2: -20, z2: 122, width: 5.2, sw: 0.95 },
    { name: 'South Colony Road', x1: -72, z1: 122, x2: 28, z2: 122, width: 5.6, sw: 1.0 },
    { name: 'South Lane', x1: -72, z1: 162, x2: -14, z2: 162, width: 4.8, sw: 0.9 },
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
          builder.box('asphalt', len + 0.02, 0.06, r.width, { x: mid, y: 0.005, z: r.z1, uv: 3.6, color: 0xffffff });
        } else {
          builder.box('asphalt', r.width, 0.06, len + 0.02, { x: r.x1, y: 0.005, z: mid, uv: 3.6, color: 0xffffff });
        }

        // raised sidewalks on both sides, clipped back at junctions
        const sLen = len - ga - gb;
        if (sLen > 0.7) {
          const sMid = (a + ga + b - gb) / 2;
          const sw = r.sw;
          for (const side of [-1, 1]) {
            const col = [0xeee7d9, 0xdfd7c8, 0xd5cdbf, 0xe8dfd0][Math.floor(rng() * 4)];
            if (horizontal) {
              builder.box('concrete', sLen, 0.16, sw, { x: sMid, y: 0.01, z: r.z1 + side * (r.width / 2 + sw / 2), uv: 2.2, color: col });
            } else {
              builder.box('concrete', sw, 0.16, sLen, { x: r.x1 + side * (r.width / 2 + sw / 2), y: 0.01, z: sMid, uv: 2.2, color: col });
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
    builder.box('asphalt', width, 0.06, len + 0.1, { x: 0, y: 0.005, z: 0, uv: 3.6 }, parent);
    for (const side of [-1, 1]) {
      builder.box('concrete', sw, 0.16, len - 1.0, { x: side * (width / 2 + sw / 2), y: 0.01, z: 0, uv: 2.2, color: 0xdcd4c6 }, parent);
    }
    for (let s = -len / 2 + 2.0; s + 2.0 < len / 2 - 1.0; s += 5.6) {
      builder.box('paint', 0.1, 0.012, 2.0, { x: 0, y: 0.041, z: s + 1.0, color: 0xdad4c4 }, parent);
    }
    mapData.roads.push({ x1, z1, x2, z2, width, main: false, name: 'Old Mill Link' });
  }

  // ---------------------------------------------------------------------------
  // Houses and other plots
  // ---------------------------------------------------------------------------
  const addHouse = (spec) => {
    const { x, z, w, d, rot = 0, floors = 1, style = 'plaster' } = spec;
    const parent = plotMatrix(x, z, rot);
    const rr = mulberry32(spec.seed ?? Math.floor(rng() * 1e9));
    const wallCol = spec.color ?? WALL_PALETTE[Math.floor(rr() * WALL_PALETTE.length)];
    const wallBound = spec.boundColor ?? BOUNDARY_PALETTE[Math.floor(rr() * BOUNDARY_PALETTE.length)];
    const roofCol = ROOF_PALETTE[Math.floor(rr() * ROOF_PALETTE.length)];
    const doorCol = DOOR_PALETTE[Math.floor(rr() * DOOR_PALETTE.length)];
    const gateCol = GATE_PALETTE[Math.floor(rr() * GATE_PALETTE.length)];
    const glassCol = GLASS_PALETTE[Math.floor(rr() * GLASS_PALETTE.length)];
    const wallKey = style === 'brick' ? 'brick' : 'plaster';
    const wallUv = style === 'brick' ? 1.5 : 2.5;
    const frameCol = 0xf1ede4;
    const trimCol = 0xc4bcae;

    // outer boundary wall with a gate
    const bH = 2.15;
    addBoundaryBoxes(parent, w, d, bH, wallBound, { gateW: 3.2 });
    const gateW = 3.2;
    addGate(parent, d / 2, gateW, gateCol, 2.0);
    addCollider(parent, 0, d / 2 - 0.2, gateW, 0.32, 2.8, 'gate');

    // main footprint inside the plot
    const bw = w - 3.6;
    const frontYard = Math.min(5.2, d * 0.25);
    const backYard = 2.6;
    const bd = d - frontYard - backYard;
    const zc = -d / 2 + backYard + bd / 2;
    const zf = zc + bd / 2;
    const zb = zc - bd / 2;

    builder.box('concrete', bw + 0.26, 0.4, bd + 0.26, { x: 0, y: 0.2, z: zc, uv: 2.0, color: 0xb5aea1 }, parent);
    const wallH = floors * 3.15;
    builder.box(wallKey, bw, wallH, bd, { x: 0, y: 0.4 + wallH / 2, z: zc, uv: wallUv, color: wallCol }, parent);

    if (floors > 1) {
      builder.box('concrete', bw + 0.16, 0.16, bd + 0.16, { x: 0, y: 0.4 + 3.15, z: zc, uv: 2.0, color: trimCol }, parent);
    }

    const roofBase = 0.4 + wallH;
    const slabTop = roofBase + 0.24;
    builder.box('roof', bw + 0.35, 0.24, bd + 0.35, { x: 0, y: roofBase + 0.12, z: zc, uv: 2.8, color: roofCol }, parent);
    const pW = bw + 0.35;
    const pD = bd + 0.35;
    const pH = 0.65;
    builder.box(wallKey, pW, pH, 0.18, { x: 0, y: slabTop + pH / 2, z: zc + pD / 2 - 0.09, uv: wallUv, color: wallCol }, parent);
    builder.box(wallKey, pW, pH, 0.18, { x: 0, y: slabTop + pH / 2, z: zc - pD / 2 + 0.09, uv: wallUv, color: wallCol }, parent);
    builder.box(wallKey, 0.18, pH, pD, { x: pW / 2 - 0.09, y: slabTop + pH / 2, z: zc, uv: wallUv, color: wallCol }, parent);
    builder.box(wallKey, 0.18, pH, pD, { x: -pW / 2 + 0.09, y: slabTop + pH / 2, z: zc, uv: wallUv, color: wallCol }, parent);
    const parapetTop = slabTop + pH;

    // front door + canopy + step
    const side = rr() < 0.5 ? 1 : -1;
    const doorX = -side * bw * 0.27;
    builder.box('paint', 1.38, 2.55, 0.1, { x: doorX, y: 0.4 + 1.275, z: zf + 0.035, color: frameCol }, parent);
    builder.box('wood', 1.1, 2.28, 0.1, { x: doorX, y: 0.4 + 1.14, z: zf + 0.09, uv: 1.2, color: doorCol }, parent);
    builder.box('metal', 0.06, 0.18, 0.06, { x: doorX + 0.36, y: 1.5, z: zf + 0.16, color: 0xd7b25a }, parent);
    builder.box('concrete', 1.9, 0.17, 0.95, { x: doorX, y: 0.085, z: zf + 0.5, uv: 1.6, color: trimCol }, parent);
    builder.box('concrete', 2.05, 0.13, 0.95, { x: doorX, y: 3.02, z: zf + 0.42, uv: 1.6, color: trimCol }, parent);

    const addFrontWindow = (wx, wy, ww = 1.28, wh = 1.36) => {
      builder.box('paint', ww + 0.24, wh + 0.24, 0.07, { x: wx, y: wy, z: zf + 0.035, color: frameCol }, parent);
      builder.box('glass', ww, wh, 0.06, { x: wx, y: wy, z: zf + 0.075, color: glassCol }, parent);
      builder.box('metal', 0.055, wh, 0.045, { x: wx, y: wy, z: zf + 0.11, color: 0x4a4f52 }, parent);
      builder.box('metal', ww, 0.055, 0.045, { x: wx, y: wy, z: zf + 0.11, color: 0x4a4f52 }, parent);
      for (const gx of [-ww * 0.28, 0, ww * 0.28]) {
        builder.box('metal', 0.04, wh + 0.08, 0.04, { x: wx + gx, y: wy, z: zf + 0.14, color: 0x585c5e }, parent);
      }
      builder.box('concrete', ww + 0.45, 0.08, 0.25, { x: wx, y: wy - wh / 2 - 0.1, z: zf + 0.12, uv: 1.5, color: trimCol }, parent);
      builder.box('concrete', ww + 0.6, 0.09, 0.52, { x: wx, y: wy + wh / 2 + 0.24, z: zf + 0.25, uv: 1.5, color: trimCol }, parent);
    };

    const addSideWindow = (sx, wy, ww = 1.25, wh = 1.36) => {
      const xx = sx * (bw / 2);
      const zz = zc + bd * 0.18;
      builder.box('paint', 0.07, wh + 0.24, ww + 0.24, { x: xx + sx * 0.035, y: wy, z: zz, color: frameCol }, parent);
      builder.box('glass', 0.06, wh, ww, { x: xx + sx * 0.075, y: wy, z: zz, color: glassCol }, parent);
      builder.box('metal', 0.045, wh, 0.055, { x: xx + sx * 0.11, y: wy, z: zz, color: 0x4a4f52 }, parent);
      for (const gy of [-wh * 0.28, wh * 0.28]) {
        builder.box('metal', 0.045, 0.04, ww + 0.06, { x: xx + sx * 0.14, y: wy + gy, z: zz, color: 0x585c5e }, parent);
      }
      builder.box('concrete', 0.42, 0.09, ww + 0.55, { x: xx + sx * 0.2, y: wy + wh / 2 + 0.24, z: zz, uv: 1.5, color: trimCol }, parent);
    };

    // ground floor front windows (the side opposite the door)
    addFrontWindow(side * 0.075 * bw, 1.92);
    addFrontWindow(side * 0.335 * bw, 1.92);

    if (floors === 2) {
      const upperY = 0.4 + 3.15 + 1.75;
      addFrontWindow(-bw * 0.3, upperY, 1.2, 1.4);
      addFrontWindow(0, upperY, 1.2, 1.4);
      addFrontWindow(bw * 0.3, upperY, 1.2, 1.4);
    }

    for (let f = 0; f < floors; f++) {
      const wy = 0.4 + f * 3.15 + 1.8;
      addSideWindow(1, wy);
      addSideWindow(-1, wy);
    }

    // small balcony on some two-storey houses
    if (floors === 2 && rr() < 0.45) {
      const bx = side * bw * 0.3;
      const bwid = bw * 0.27;
      builder.box('concrete', bwid + 0.25, 0.16, 1.12, { x: bx, y: 0.4 + 3.15 + 1.2, z: zf + 0.56, uv: 1.6, color: trimCol }, parent);
      const railY = 0.4 + 3.15 + 1.74;
      builder.box('metal', bwid + 0.2, 0.06, 0.06, { x: bx, y: railY, z: zf + 1.1, color: 0x4b4e50 }, parent);
      for (const px of [-bwid / 2, 0, bwid / 2]) {
        builder.box('metal', 0.055, 0.95, 0.055, { x: bx + px, y: railY - 0.38, z: zf + 1.1, color: 0x4b4e50 }, parent);
      }
      for (const sxx of [-1, 1]) {
        builder.box('metal', 0.055, 0.95, 0.055, { x: bx + sxx * (bwid / 2 + 0.06), y: railY - 0.38, z: zf + 0.56, color: 0x4b4e50 }, parent);
        builder.box('metal', 0.06, 0.06, 1.1, { x: bx + sxx * (bwid / 2 + 0.06), y: railY, z: zf + 0.56, color: 0x4b4e50 }, parent);
      }
    }

    // stair penthouse on the roof
    const px = bw * 0.24;
    const pz = zc - bd * 0.2;
    builder.box(wallKey, 2.5, 2.3, 2.8, { x: px, y: slabTop + 1.15, z: pz, uv: wallUv, color: wallCol }, parent);
    builder.box('concrete', 2.78, 0.14, 3.08, { x: px, y: slabTop + 2.37, z: pz, uv: 1.8, color: trimCol }, parent);
    builder.box('wood', 0.85, 1.9, 0.07, { x: px, y: slabTop + 1.05, z: pz + 1.44, uv: 1.2, color: doorCol }, parent);

    // water tank(s)
    const tankColors = [0xecebe5, 0x1e1e1e, 0xdedbd2];
    const tankCount = rr() < 0.28 ? 2 : 1;
    for (let t = 0; t < tankCount; t++) {
      const tx = -bw * 0.24 + t * 1.55;
      const tz = zc - bd * 0.05 - t * 0.5;
      builder.box('concrete', 0.9, 0.28, 0.9, { x: tx, y: slabTop + 0.14, z: tz, uv: 1.5, color: trimCol }, parent);
      builder.cyl('paint', 0.6, 0.6, 1.25, 10, { x: tx, y: slabTop + 0.28 + 0.625, z: tz, color: tankColors[Math.floor(rr() * tankColors.length)] }, parent);
      builder.cyl('metal', 0.22, 0.24, 0.08, 8, { x: tx, y: slabTop + 0.28 + 1.29, z: tz, color: 0x555a5d }, parent);
    }

    // AC unit on the back-facing side wall of some two-storey homes
    if (floors === 2 && rr() < 0.5) {
      const acX = bw / 2 + 0.2;
      const acZ = zc - bd * 0.2;
      builder.box('paint', 0.34, 0.55, 0.82, { x: acX, y: 4.3, z: acZ, color: 0xe9e6df }, parent);
      builder.box('metal', 0.04, 0.42, 0.6, { x: acX + 0.18, y: 4.3, z: acZ, color: 0x3a3f42 }, parent);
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
    addBoundaryBoxes(parent, w, d, 2.0, wallBound, { gateW: 3.2 });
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
    addBoundaryBoxes(parent, w, d, 1.9, wallBound, { gateW: 3.2 });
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
    builder.box('plaster', w, totalH, d, { x: 0, y: 0.2 + totalH / 2, z: 0, uv: 2.5, color: wallCol }, parent);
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
    const shutterCol = [0x6b7780, 0x5c6a64, 0x777f86, 0x4c8a9c][Math.floor(rr() * 4)];
    builder.box('metal', sw + 0.24, sh + 0.22, 0.12, { x: 0, y: 1.5, z: zf + 0.03, color: 0x2e3336 }, parent);
    builder.box('metal', sw, sh, 0.08, { x: 0, y: 1.48, z: zf + 0.08, color: shutterCol }, parent);
    for (let i = 0; i < 7; i++) {
      builder.box('metal', sw, 0.045, 0.035, { x: 0, y: 0.33 + i * 0.36, z: zf + 0.13, color: 0x33393d }, parent);
    }
    builder.box('metal', 0.09, 0.22, 0.08, { x: 0, y: 0.55, z: zf + 0.17, color: 0xc2c2ba }, parent);
    builder.box('concrete', w + 0.5, 0.16, 1.1, { x: 0, y: 0.08, z: zf + 0.55, uv: 1.6, color: trim }, parent);

    // side display window on the ground floor for a little variety
    builder.box('paint', 0.07, 1.3, 1.5, { x: w / 2 + 0.035, y: 1.7, z: 0.2, color: 0xeeeae2 }, parent);
    builder.box('glass', 0.06, 1.12, 1.3, { x: w / 2 + 0.075, y: 1.7, z: 0.2, color: 0x1f3442 }, parent);

    // sign board + plane
    builder.box('paint', w - 0.16, 1.0, 0.13, { x: 0, y: 3.42, z: zf + 0.07, color: 0x1b2228 }, parent);
    addSign(textures.signs[signKey], parent, 0, 3.42, zf + 0.15, w - 0.34, 0.84);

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
    addBoundaryBoxes(parent, w, d, 1.7, 0xe8e2d5, { gateW: 3.8, capCol: 0xc9c1b2 });
    // leave an open gateway: remove nothing, the gate is a metal grille that reads as an entrance
    addGate(parent, d / 2, 3.8, 0x1e5a45, 1.8);
    addCollider(parent, 0, d / 2 - 0.2, 3.8, 0.32, 2.4, 'gate');

    // courtyard paving
    builder.box('concrete', w - 2.8, 0.04, d * 0.46, { x: 0, y: 0.05, z: d * 0.23, uv: 2.4, color: 0xe2d8c5 }, parent);

    const hallW = w - 6.2;
    const hallD = 11.6;
    const hallZ = -d / 2 + 2.4 + hallD / 2;
    const hallH = 5.5;
    const white = 0xf1eee5;
    builder.box('concrete', hallW + 0.3, 0.36, hallD + 0.3, { x: 0, y: 0.18, z: hallZ, uv: 2.0, color: 0xbdb6a8 }, parent);
    builder.box('plaster', hallW, hallH, hallD, { x: 0, y: 0.36 + hallH / 2, z: hallZ, uv: 2.5, color: white }, parent);
    const top = 0.36 + hallH;
    builder.box('roof', hallW + 0.4, 0.22, hallD + 0.4, { x: 0, y: top + 0.11, z: hallZ, uv: 2.8, color: 0xd9d3c7 }, parent);
    const pW = hallW + 0.4;
    const pD = hallD + 0.4;
    builder.box('plaster', pW, 0.7, 0.2, { x: 0, y: top + 0.22 + 0.35, z: hallZ + pD / 2 - 0.1, uv: 2.2, color: white }, parent);
    builder.box('plaster', pW, 0.7, 0.2, { x: 0, y: top + 0.22 + 0.35, z: hallZ - pD / 2 + 0.1, uv: 2.2, color: white }, parent);
    builder.box('plaster', 0.2, 0.7, pD, { x: pW / 2 - 0.1, y: top + 0.22 + 0.35, z: hallZ, uv: 2.2, color: white }, parent);
    builder.box('plaster', 0.2, 0.7, pD, { x: -pW / 2 + 0.1, y: top + 0.22 + 0.35, z: hallZ, uv: 2.2, color: white }, parent);
    const slabTop = top + 0.22;

    // dome and drum
    builder.cyl('plaster', 2.85, 2.85, 1.15, 18, { x: 0, y: slabTop + 0.575, z: hallZ - 0.3, uv: 2.2, color: 0xe9e3d5 }, parent);
    builder.sphere('paint', 3.05, 18, 10, { x: 0, y: slabTop + 1.15, z: hallZ - 0.3, sy: 1.12, thetaLength: HALF_PI, color: 0xece8dd }, parent);
    builder.cyl('metal', 0.06, 0.06, 1.7, 6, { x: 0, y: slabTop + 1.15 + 3.4 + 0.8, z: hallZ - 0.3, color: 0xcda64e }, parent);
    builder.torus('metal', 0.38, 0.06, 6, 14, { x: 0, y: slabTop + 1.15 + 3.42 + 1.65, z: hallZ - 0.3, rz: 0.5, arc: 4.3, color: 0xe0b755 }, parent);

    // porch: columns, roof, entrance
    const porchZ = hallZ + hallD / 2 + 1.5;
    for (const cx of [-hallW * 0.36, 0, hallW * 0.36]) {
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
  const addField = ({ x, z, w, d, color = 0xa8a66f, tint = '#98a06d', orchard = 0, trees = false, seed }) => {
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

    // Utility poles and overhead wires along the east side of E3 Street
    const poleX = 33.25;
    const poleZ = [];
    for (let i = 0; i < 12; i++) poleZ.push(-150 + i * 27.2);
    for (const z of poleZ) {
      builder.cyl('wood', 0.1, 0.16, 8.4, 7, { x: poleX, y: 4.2, z, uv: 1.6, color: 0x8a7e6d });
      builder.box('wood', 2.1, 0.11, 0.11, { x: poleX, y: 7.75, z, uv: 1.4, color: 0x7d7263 });
      builder.box('wood', 1.4, 0.09, 0.09, { x: poleX, y: 7.2, z, uv: 1.4, color: 0x7d7263 });
      for (const ox of [-0.85, 0, 0.85]) builder.cyl('paint', 0.055, 0.07, 0.16, 6, { x: poleX + ox, y: 7.88, z, color: 0xd8d5ca });
    }
    const wire = (x1, y1, z1, x2, y2, z2, sag) => {
      const q1 = [x1 + (x2 - x1) * 0.33, y1 + (y2 - y1) * 0.33 - sag, z1 + (z2 - z1) * 0.33];
      const q2 = [x1 + (x2 - x1) * 0.67, y1 + (y2 - y1) * 0.67 - sag, z1 + (z2 - z1) * 0.67];
      wirePoints.push(x1, y1, z1, ...q1, ...q1, ...q2, ...q2, x2, y2, z2);
    };
    for (let i = 0; i < poleZ.length - 1; i++) {
      for (const ox of [-0.85, 0, 0.85]) {
        wire(poleX + ox, 7.9, poleZ[i], poleX + ox, 7.9, poleZ[i + 1], 0.38 + Math.abs(ox) * 0.12);
      }
      wire(poleX - 0.6, 7.25, poleZ[i], poleX - 0.6, 7.25, poleZ[i + 1], 0.3);
    }
    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePoints, 3));
    const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: 0x27231f }));
    wires.name = 'overhead-wires';
    scene.add(wires);

    // Street name sign near the start position
    const signParent = plotMatrix(83.15, -52, 0);
    for (const ox of [-1.35, 1.35]) builder.cyl('metal', 0.05, 0.06, 3.45, 6, { x: 83.15 + ox, y: 1.725, z: -52, color: 0x7f878c });
    builder.box('paint', 3.5, 0.86, 0.08, { x: 83.15, y: 3.1, z: -52.02, color: 0x0e4d30 });
    addSign(textures.signs.hubRoad, signParent, 0, 3.1, 0.05, 3.34, 0.72, 0);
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
  addField({ x: 60, z: -197.5, w: 43, d: 22, color: 0x9d9a76, tint: '#9c9a73', trees: false });
  addField({ x: -81.5, z: -186.3, w: 25, d: 44, color: 0x8f9a68, tint: '#8e9d6d', orchard: 7.2, seed: 501 });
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

  // --- Factory, orchard, fields on the right side ---
  addFactory({ x: 59.2, z: -82, w: 47.2, d: 60 });
  addField({ x: 59.5, z: 0, w: 46, d: 88, color: 0x8d9164, tint: '#8b9368', orchard: 7.2, seed: 601 });
  addField({ x: 60, z: 86, w: 44, d: 64, color: 0xbdb07a, tint: '#b8ab78', seed: 602, trees: false });
  // a tiny tube-well hut in the orchard corner
  const hutP = plotMatrix(76, 35, 0);
  builder.box('plaster', 3.4, 2.6, 3.0, { x: 76, y: 1.3, z: 35, uv: 2.2, color: 0xe3d6be });
  builder.box('roof', 3.9, 0.2, 3.5, { x: 76, y: 2.7, z: 35, uv: 2.2, color: 0xbdb7ac });
  addWorldCollider(76, 35, 3.5, 3.1, 2.8, 'house');

  // --- Lower blocks ---
  for (const cx of [-55.0, -36.5]) {
    addHouse({ x: cx, z: 63.5, w: 17.2, d: 23.0, rot: PI, floors: cx > -50 ? 2 : 1 });
    addHouse({ x: cx, z: 106.6, w: 17.2, d: 23.0, rot: 0, floors: cx > -50 ? 1 : 2 });
  }
  addHouse({ x: -2.8, z: 65.5, w: 16.4, d: 27.0, rot: PI, floors: 1 });
  addEmptyPlot({ x: 14.0, z: 65.5, w: 16.4, d: 27.0, rot: PI, kind: 'garden' });
  addHouse({ x: -2.8, z: 104.6, w: 16.4, d: 27.0, rot: 0, floors: 2 });
  addConstruction({ x: 14.0, z: 104.6, w: 16.4, d: 27.0, rot: 0, seed: 1201 });
  addField({ x: -86.5, z: 86, w: 21, d: 62, color: 0x989a67, tint: '#9a9b69', orchard: 8.5, seed: 701 });
  addField({ x: -88, z: 143, w: 21, d: 31, color: 0xb7a975, tint: '#b4a776', seed: 702 });
  addField({ x: 60, z: 151, w: 40, d: 34, color: 0x9a9c6c, tint: '#989c6c', seed: 703, trees: true });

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
  addField({ x: 45, z: -233, w: 76, d: 22, color: 0x97936e, tint: '#999570', seed: 722, trees: true });

  // --- East of Hub Dam Road ---
  addHouse({ x: 115.0, z: -191, w: 22.0, d: 21.0, rot: -HALF_PI, floors: 1 });
  addHouse({ x: 115.0, z: -160, w: 22.0, d: 21.0, rot: -HALF_PI, floors: 2 });
  addHouse({ x: 116.5, z: -128, w: 23.0, d: 23.0, rot: -HALF_PI, floors: 1, style: 'brick' });
  addField({ x: 126.5, z: -18, w: 44, d: 96, color: 0x8f9a6a, tint: '#8e9a6a', orchard: 8.8, seed: 801 });
  addHouse({ x: 113.8, z: 67, w: 22.5, d: 20.0, rot: -HALF_PI, floors: 2 });
  addHouse({ x: 113.8, z: 100, w: 22.5, d: 20.0, rot: -HALF_PI, floors: 1 });
  addHouse({ x: 113.8, z: 148, w: 22.5, d: 20.0, rot: -HALF_PI, floors: 2, style: 'brick' });
  addField({ x: 137.0, z: 100, w: 24, d: 84, color: 0xb7aa76, tint: '#b6aa77', seed: 802 });
  addField({ x: 128, z: 203, w: 48, d: 44, color: 0x989a6b, tint: '#979a6c', trees: true, seed: 803 });
  addField({ x: 112, z: -65, w: 14, d: 22, color: 0x9fa071, tint: '#9fa071', seed: 804 });
  addField({ x: 100, z: 204, w: 22, d: 44, color: 0xc2ae82, tint: '#c0ad82', seed: 805, trees: true });

  // --- Parked vehicles ---
  addCar({ x: 87.4, z: 62, rot: 0, color: 0xeeeeea });
  addCar({ x: 96.6, z: -8, rot: PI, color: 0xb9bcc0 });
  addCar({ x: 96.6, z: 132, rot: PI, color: 0x8b2d26 });
  addRickshaw({ x: 26.2, z: -67, rot: PI });
  addRickshaw({ x: 96.3, z: 90, rot: PI });
  addCar({ x: 29.9, z: -35, rot: 0, color: 0x2c4d78 });
  addCar({ x: 60, z: -116.0, rot: HALF_PI, color: 0xf0efe9, type: 'van' });
  addCar({ x: 87.3, z: -212, rot: HALF_PI, color: 0xe6e3dc, type: 'van' });

  // --- Trees along the main road and scattered around the edges ---
  const roadTreeZ = [-236, -204, -172, -64, -28, 22, 48, 118, 162, 214];
  for (const z of roadTreeZ) addTree(102.0 + (z % 3) * 0.4, z, { s: 1.0 + ((z + 300) % 5) * 0.08 });
  for (const [tx, tz, s] of [[-129, -164, 1.3], [-131, 56, 1.2], [-127, 120, 1.3], [-108, -236, 1.1], [-2, -233, 1.2], [108, 55, 1.15], [104, -92, 0.95], [149, 62, 1.3], [150, -4, 1.2], [34, -185, 1.1], [86, 208, 1.1]]) {
    addTree(tx, tz, { s });
  }
  // a couple of shade trees near the bazaar and mosque
  addTree(24.6, -52.6, { s: 0.95 });
  addTree(-73.9, 9.0, { s: 0.9 });
  addTree(-72.8, 18.0, { s: 0.8 });

  // --- Street lights, poles, wires, street sign ---
  buildStreetFurniture();

  // ---------------------------------------------------------------------------
  // Ground, hills and instanced trees
  // ---------------------------------------------------------------------------
  const groundTex = textures.dirt.clone();
  groundTex.needsUpdate = true;
  groundTex.repeat.set(115, 115);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1500, 1500, 1, 1),
    new THREE.MeshStandardMaterial({ map: groundTex, color: 0xc9b593, roughness: 1, metalness: 0 })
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

  // Instanced trees: one trunk + two foliage blobs per tree
  function buildTrees() {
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
  buildTrees();

  // Home pin above the gate
  const homeSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.signs.home, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  }));
  homeSprite.position.set(mapData.home.x, 3.05, mapData.home.z);
  homeSprite.scale.set(1.3, 1.3, 1);
  homeSprite.renderOrder = 5;
  homeSprite.name = 'home-marker';
  scene.add(homeSprite);

  // Build merged static world geometry
  const meshes = builder.build(scene, materials, ['hills']);

  // ---------------------------------------------------------------------------
  // Location names
  // ---------------------------------------------------------------------------
  const zones = [
    { name: 'Near Home', test: (x, z) => Math.hypot(x - (-66), z - (-35)) < 15 },
    { name: 'Karam Ceramics Factory', test: (x, z) => x > 34 && x < 84 && z > -114 && z < -50 },
    { name: 'Colony Bazaar', test: (x, z) => x > 12 && x < 34 && z > -84 && z < -50 },
    { name: 'Hub Dam Road', test: (x, z) => Math.abs(x - 92) < 11 },
    { name: 'Jamia Masjid', test: (x, z) => Math.hypot(x - (-85.5), z - 28) < 24 },
    { name: 'The Orchard', test: (x, z) => x > 34 && x < 85 && z > -47 && z < 46 },
    { name: 'Open Fields', test: (x, z) => x > 34 && x < 86 && z > 50 && z < 121 },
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
    return best || 'Hub Dam Colony';
  }

  function update(time) {
    homeSprite.position.y = 3.05 + Math.sin(time * 2.2) * 0.08;
  }

  return { colliders, mapData, getLocationName, update, meshes, homeSprite };
}
