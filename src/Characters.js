// Human customers and the player's first-person arms, built procedurally with Three.js.
// Characters face +Z by default. Geometry is merged by material inside every rigid body
// part, so detailed bodies (fingers, face, dupatta, etc.) still use few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _d = new THREE.Vector3();

// ---------------------------------------------------------------- shared base geometry
const geoCache = new Map();
function sphereGeo(seg = 14, rings = 10) {
  const k = `s${seg}_${rings}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(1, seg, rings));
  return geoCache.get(k);
}
function capsuleGeo(r, len, seg = 4, rings = 7) {
  const k = `c${r.toFixed(4)}_${len.toFixed(4)}_${seg}_${rings}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.CapsuleGeometry(Math.max(0.001, r), Math.max(0.001, len), seg, rings));
  return geoCache.get(k);
}
function cylinderGeo(rTop, rBot, h, seg = 12) {
  return new THREE.CylinderGeometry(rTop, rBot, h, seg);
}
function latheGeo(profile, seg = 16) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}
function torusGeo(radius, tube, radial = 6, tubular = 14) {
  return new THREE.TorusGeometry(radius, tube, radial, tubular);
}
function torusArcGeo(radius, tube, arc, radial = 6, tubular = 12) {
  return new THREE.TorusGeometry(radius, tube, radial, tubular, arc);
}

// Merge helper: add raw geometry with a transform to one material batch.
class Builder {
  constructor() { this.batches = new Map(); }

  add(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, world = null) {
    const g = geo.clone();
    _e.set(rx, ry, rz); _q.setFromEuler(_e);
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    if (world) _m.premultiply(world);
    g.applyMatrix4(_m);
    this._push(g, material);
    return g;
  }

  // Ellipsoid from the shared unit sphere.
  ell(material, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, seg = 14, rings = 10) {
    return this.add(sphereGeo(seg, rings), material, x, y, z, rx, ry, rz, sx, sy, sz);
  }

  // Capsule between two points (local space).
  bone(material, a, b, r, seg = 4, rings = 7) {
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]);
    _d.subVectors(_b, _a);
    const L = Math.max(0.002, _d.length());
    _d.normalize();
    const g = capsuleGeo(r, Math.max(0.002, L - r * 1.8), seg, rings).clone();
    _q.setFromUnitVectors(UP, _d);
    _m.compose(_p.addVectors(_a, _b).multiplyScalar(0.5), _q, _s.set(1, 1, 1));
    g.applyMatrix4(_m);
    this._push(g, material);
    return g;
  }

  _push(g, material) {
    let list = this.batches.get(material);
    if (!list) { list = []; this.batches.set(material, list); }
    list.push(g);
  }

  build(parent, { cast = true, receive = false, name = '' } = {}) {
    for (const [material, list] of this.batches) {
      if (!list.length) continue;
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!merged) {
        // Fallback: keep individual meshes if merging ever fails.
        for (const g of list) {
          const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = receive; parent.add(m);
        }
        continue;
      }
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      if (name) mesh.name = name;
      parent.add(mesh);
      if (merged !== list[0]) for (const g of list) g.dispose();
    }
    this.batches.clear();
  }
}

// ---------------------------------------------------------------- materials + scissors
const hitMat = new THREE.MeshBasicMaterial();
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });

function stdMat(color, rough = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0, ...extra });
}

export const LOOK_PRESETS = [
  { name: 'Aslam Bhai', kind: 'kurta', skin: 0x9c6a49, kameez: 0xd9d4c8, shalwar: 0xcfc8ba, hair: 0x17120f, mustache: true, height: 1.0 },
  { name: 'Bilal', kind: 'shirt', skin: 0xa87553, kameez: 0x30485c, shalwar: 0x2b3546, hair: 0x15100d, mustache: true, height: 1.02 },
  { name: 'Danish', kind: 'kurta', skin: 0xb27f5a, kameez: 0x6c8a84, shalwar: 0xc9c2b2, hair: 0x1a1410, height: 0.98 },
  { name: 'Usman', kind: 'shirt', skin: 0x9a6242, kameez: 0x8c2f2a, shalwar: 0x2c3a52, hair: 0x16110d, mustache: true, height: 1.04 },
  { name: 'Salman', kind: 'kurta', skin: 0xb98867, kameez: 0x2b3852, shalwar: 0xbdb5a6, hair: 0x14110e, height: 1.0 },
  { name: 'Chacha Rafiq', kind: 'elder', skin: 0x8f6040, kameez: 0xd8d5ca, shalwar: 0xc7c2b6, hair: 0xbcb8b0, beard: 0xcac6be, cap: true, height: 0.95 },
  { name: 'Faizan', kind: 'kurta', skin: 0xab7753, kameez: 0x9a7a3c, shalwar: 0xcfc9bb, hair: 0x17120e, height: 1.03 },
  { name: 'Imran', kind: 'shirt', skin: 0x996544, kameez: 0x516b4a, shalwar: 0x2c3540, hair: 0x1a1410, height: 0.99 },
  { name: 'Sana', kind: 'woman', skin: 0xb17d59, kameez: 0x9e3349, dupatta: 0xc99a36, shalwar: 0xd6cdbd, height: 0.94 },
  { name: 'Ayesha', kind: 'woman', skin: 0xa67451, kameez: 0x355d73, dupatta: 0xd8cfbd, shalwar: 0xd3ccc0, height: 0.92 },
  { name: 'Rukhsana Aunty', kind: 'woman', skin: 0x956443, kameez: 0x54427a, dupatta: 0xcbb06c, shalwar: 0xd2c8b8, hair: 0x2a2422, height: 0.9 },
  { name: 'Faiza', kind: 'woman', skin: 0xb48563, kameez: 0x2f6f63, dupatta: 0xc26a3a, shalwar: 0xd8d0c3, hair: 0x2a1c16, height: 0.93 },
  { name: 'Chhotu', kind: 'kid', skin: 0xac7953, kameez: 0x3a648c, shalwar: 0xcac4b8, hair: 0x18120e, height: 0.74 },
  { name: 'Babu', kind: 'kid', skin: 0xa4704b, kameez: 0xb85a30, shalwar: 0x2f3b55, hair: 0x15100d, height: 0.7 },
];

// Shop workers behind the counter (red uniform shirt, dark trousers).
export const WORKER_LOOKS = [
  { name: 'Rashid', kind: 'shirt', skin: 0xa06a47, kameez: 0xa8221c, shalwar: 0x23262d, hair: 0x15100d, mustache: true, height: 1.03 },
  { name: 'Kamran', kind: 'shirt', skin: 0xb17a51, kameez: 0xb62820, shalwar: 0x1e2128, hair: 0x16110d, height: 1.0, cap: true },
];

// ---------------------------------------------------------------- hands
// Hand local space: wrist at y=0, fingers point down (-Y), palm faces the body.
// side = +1 for a right hand (at +X), -1 for a left hand.
function addHand(b, side, x = 0, y = 0, z = 0) {
  const X = side;
  // wrist
  b.ell(x, y + 0.004, z, 0.030, 0.026, 0.036);
  // palm: thickness along X, width along Z
  b.ell(x, y - 0.046, z + 0.003, 0.018, 0.050, 0.041);
  // thenar pad (thumb base)
  b.ell(x - X * 0.007, y - 0.036, z + 0.032, 0.019, 0.026, 0.020);
  // knuckle ridge
  b.ell(x, y - 0.084, z + 0.002, 0.016, 0.017, 0.040);
  // fingers: index (thumb side, +Z), middle, ring, pinky (-Z)
  const fingers = [
    { z: 0.030, len: 0.044, r: 0.0100 },
    { z: 0.010, len: 0.049, r: 0.0104 },
    { z: -0.011, len: 0.046, r: 0.0098 },
    { z: -0.030, len: 0.036, r: 0.0088 },
  ];
  for (const f of fingers) {
    const p0 = [x - X * 0.002, y - 0.088, z + f.z];
    const p1 = [x - X * (0.010 + f.len * 0.10), y - 0.088 - f.len * 0.46, z + f.z * 1.04];
    const p2 = [x - X * (0.016 + f.len * 0.28), y - 0.088 - f.len * 0.80, z + f.z * 1.06];
    const p3 = [x - X * (0.022 + f.len * 0.48), y - 0.088 - f.len * 0.96, z + f.z * 1.07];
    b.ell(x, y - 0.092, z + f.z, f.r * 1.25, f.r * 1.25, f.r * 1.25, 0, 0, 0, 10, 8);
    b.bone(x, p0, p1, f.r, 3, 6);
    b.bone(x, p1, p2, f.r * 0.94, 3, 6);
    b.bone(x, p2, p3, f.r * 0.86, 3, 6);
    b.ell(x, p3[0], p3[1], p3[2], f.r * 0.86, f.r * 0.86, f.r * 0.86, 0, 0, 0, 8, 6);
  }
  // thumb: from the heel of the palm, toward +Z and slightly inward
  const t0 = [x - X * 0.010, y - 0.034, z + 0.038];
  const t1 = [x - X * 0.030, y - 0.056, z + 0.070];
  const t2 = [x - X * 0.038, y - 0.082, z + 0.088];
  const t3 = [x - X * 0.046, y - 0.104, z + 0.098];
  b.bone(x, t0, t1, 0.0135, 3, 6);
  b.bone(x, t1, t2, 0.0115, 3, 6);
  b.bone(x, t2, t3, 0.0100, 3, 6);
  b.ell(x, t3[0], t3[1], t3[2], 0.0100, 0.0100, 0.0100, 0, 0, 0, 8, 6);
}

function makeParcelProp(paperMat, darkMat) {
  const g = new THREE.Group();
  const b = new Builder();
  // wrapped burger (rounded paper parcel)
  b.ell(paperMat, 0, -0.075, 0, 0.056, 0.050, 0.050, 0, 0, 0.12, 12, 9);
  // paper fold lines
  b.add(torusGeo(0.050, 0.0045, 5, 12), darkMat, 0, -0.055, 0, PI / 2, 0, 0.12, 1, 1, 1);
  // twist at the top
  b.add(cylinderGeo(0.010, 0.030, 0.040, 10), paperMat, 0.012, -0.018, 0, 0, 0, -0.22);
  b.ell(paperMat, 0.018, 0.004, 0, 0.022, 0.012, 0.018, 0, 0, 0, 8, 6);
  b.build(g, { cast: true });
  return g;
}

// Unwrapped Anda Burger held while the customer eats at a table.
function makeBurgerProp() {
  const g = new THREE.Group();
  const b = new Builder();
  const bun = stdMat(0xc98a45, 0.8);
  const patty = stdMat(0x5b2f1c, 0.9);
  const egg = stdMat(0xf4e9d2, 0.55);
  const yolk = stdMat(0xe6a01e, 0.45);
  const cheese = stdMat(0xe9ad2f, 0.6);
  const leaf = stdMat(0x4c6f35, 0.85);
  b.add(cylinderGeo(0.048, 0.042, 0.022, 14), bun, 0, -0.128, 0);
  b.add(cylinderGeo(0.050, 0.050, 0.014, 14), patty, 0, -0.112, 0);
  b.add(cylinderGeo(0.044, 0.048, 0.012, 14), egg, 0, -0.098, 0);
  b.ell(yolk, 0.004, -0.090, 0.004, 0.018, 0.007, 0.018, 0, 0, 0, 10, 6);
  b.add(new THREE.BoxGeometry(0.074, 0.006, 0.074), cheese, 0, -0.087, 0, 0, PI / 4, 0);
  b.add(cylinderGeo(0.047, 0.050, 0.010, 12), leaf, 0, -0.080, 0);
  b.ell(bun, 0, -0.070, 0, 0.048, 0.030, 0.048, 0, 0, 0, 14, 8);
  b.build(g, { cast: true });
  return g;
}

// ---------------------------------------------------------------- customer factory
export function createCustomer(look) {
  const root = new THREE.Group();
  root.name = 'customer-' + look.name;
  const woman = look.kind === 'woman';
  const elder = look.kind === 'elder';
  const kid = look.kind === 'kid';
  const shortSleeve = look.kind === 'shirt' || kid;
  const longHem = look.kind === 'kurta' || woman || elder;

  // materials
  const skin = stdMat(look.skin, 0.6);
  const cloth = stdMat(look.kameez, 0.88);
  const lower = stdMat(look.shalwar, 0.9);
  const hair = stdMat(look.hair ?? 0x17120f, 0.95);
  const extraColor = look.dupatta ?? (elder ? 0xeee9dd : look.kameez);
  const extra = stdMat(extraColor, 0.9);
  const extraDark = stdMat(new THREE.Color(extraColor).multiplyScalar(0.72), 0.9);
  const shoe = stdMat(kid ? 0xd8d4ca : woman ? 0x3a2624 : 0x2a211a, 0.7);
  const sole = stdMat(0x1a1411, 0.9);
  const button = stdMat(0x3a2e25, 0.6);
  const eyeWhite = stdMat(0xf2ede4, 0.3);
  const iris = new THREE.MeshBasicMaterial({ color: look.iris ?? 0x3a2416 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x120c0a });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lipsColor = new THREE.Color(look.skin).lerp(new THREE.Color(woman ? 0x9a3a41 : 0x8a3c35), woman ? 0.55 : 0.4);
  const lips = stdMat(lipsColor.getHex(), 0.55);
  const mouthDark = new THREE.MeshBasicMaterial({ color: 0x2a1310 });
  const beardMat = look.beard ? stdMat(look.beard, 0.95) : hair;
  const paperMat = stdMat(0xe9dfc8, 0.9);
  const paperDark = stdMat(0xb9ad92, 0.9);

  // ============================================================ legs (attached to root)
  const legX = 0.096;
  const legs = {};
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * legX, 0.92, 0);
    root.add(leg);
    const tb = new Builder();
    // thigh in shalwar / trouser
    const loose = !shortSleeve;
    tb.bone(lower, [0, -0.02, 0], [0, -0.31, 0.005], loose ? 0.084 : 0.074, 6, 10);
    tb.build(leg, { cast: true, name: 'thigh' });

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    leg.add(knee);

    const sb = new Builder();
    // knee cap + shin (loose shalwar or tapered trouser)
    if (loose) {
      sb.ell(lower, 0, 0.0, 0.002, 0.080, 0.078, 0.080);
      sb.add(latheGeo([[0.070, -0.405], [0.074, -0.30], [0.072, -0.16], [0.078, 0.0]], 12), lower, 0, 0, 0.004, 0, 0, 0, 1, 1, 0.96);
      sb.add(torusGeo(0.060, 0.012, 5, 12), lower, 0, -0.395, 0.004, PI / 2, 0, 0, 1, 1, 0.96);
    } else {
      sb.ell(lower, 0, 0.0, 0.0, 0.072, 0.070, 0.074);
      sb.add(latheGeo([[0.055, -0.415], [0.056, -0.28], [0.064, -0.10], [0.070, 0.0]], 12), lower, 0, 0, 0, 0, 0, 0, 1, 1, 0.96);
      // trouser crease / cuff
      sb.add(torusGeo(0.050, 0.008, 5, 12), lower, 0, -0.405, 0, PI / 2, 0, 0, 1, 1, 0.96);
    }
    // foot: local y ~ -0.50 equals world y 0.02
    if (elder) {
      // chappal: bare foot on a flat sole with a strap
      sb.ell(skin, 0, -0.455, 0.070, 0.050, 0.033, 0.118, 0, 0, 0, 12, 8);
      sb.ell(skin, 0, -0.44, -0.020, 0.046, 0.044, 0.050, 0, 0, 0, 10, 8);
      sb.add(new THREE.BoxGeometry(0.112, 0.028, 0.255), sole, 0, -0.495, 0.060, 0, 0, 0, 1, 1, 1);
      sb.bone(sole, [-0.052, -0.452, 0.055], [0.052, -0.452, 0.055], 0.010, 3, 6);
      sb.bone(sole, [-0.050, -0.452, 0.100], [0.050, -0.452, 0.100], 0.010, 3, 6);
    } else {
      sb.ell(shoe, 0, -0.452, 0.068, 0.058, 0.043, 0.125, 0, 0, 0, 14, 9);
      sb.ell(shoe, 0, -0.436, -0.034, 0.052, 0.056, 0.055, 0, 0, 0, 12, 8);
      sb.ell(shoe, 0, -0.468, 0.135, 0.054, 0.030, 0.060, 0, 0, 0, 12, 8);
      // laces / top detail in a darker tone
      sb.bone(sole, [-0.036, -0.415, 0.075], [0.036, -0.415, 0.075], 0.006, 3, 5);
      sb.bone(sole, [-0.034, -0.418, 0.100], [0.034, -0.418, 0.100], 0.006, 3, 5);
      // sole
      sb.add(new THREE.BoxGeometry(0.122, 0.034, 0.275), sole, 0, -0.501, 0.060, 0, 0, 0, 1, 1, 1);
    }
    sb.build(knee, { cast: true, name: 'shin-foot' });
    legs[s] = { leg, knee };
  }
  const legL = legs[-1].leg, legR = legs[1].leg;
  const kneeL = legs[-1].knee, kneeR = legs[1].knee;

  // ============================================================ body (bobs with walk)
  const body = new THREE.Group();
  root.add(body);

  // ---- torso / kameez
  const tb = new Builder();
  if (longHem) {
    const hemY = woman ? 0.63 : elder ? 0.64 : 0.68;
    const profile = [
      [0.200, hemY], [0.207, hemY + 0.08], [0.195, 0.86], [0.172, 1.00], [0.166, 1.10],
      [0.178, 1.24], [0.186, 1.36], [0.174, 1.425], [0.126, 1.465], [0.070, 1.478],
    ];
    tb.add(latheGeo(profile, 22), cloth, 0, 0, 0, 0, 0, 0, 1.03, 1, 0.64);
    // front hem split detail
    tb.add(new THREE.BoxGeometry(0.014, 0.16, 0.006), extraDark, 0, hemY + 0.10, 0.132, 0, 0, 0, 1, 1, 1);
  } else {
    const profile = [
      [0.180, 0.88], [0.178, 0.95], [0.166, 1.05], [0.164, 1.12], [0.176, 1.25],
      [0.186, 1.36], [0.174, 1.425], [0.126, 1.465], [0.070, 1.478],
    ];
    tb.add(latheGeo(profile, 22), cloth, 0, 0, 0, 0, 0, 0, 1.03, 1, 0.64);
    // shirt hem ring
    tb.add(torusGeo(0.178, 0.011, 5, 16), cloth, 0, 0.885, 0, PI / 2, 0, 0, 1.03, 0.64, 1);
  }
  // shoulders and upper back fill
  tb.ell(cloth, -0.164, 1.404, 0, 0.062, 0.060, 0.070, 0, 0, 0, 14, 10);
  tb.ell(cloth, 0.164, 1.404, 0, 0.062, 0.060, 0.070, 0, 0, 0, 14, 10);
  // neck (skin) and collar
  tb.ell(skin, 0, 1.475, 0.004, 0.047, 0.070, 0.050, 0, 0, 0, 14, 10);
  if (look.kind === 'shirt') {
    // open collar with a V of skin
    tb.ell(skin, 0, 1.432, 0.098, 0.030, 0.048, 0.018);
    tb.add(new THREE.BoxGeometry(0.054, 0.038, 0.012), cloth, -0.033, 1.462, 0.086, 0.32, -0.42, 0.22);
    tb.add(new THREE.BoxGeometry(0.054, 0.038, 0.012), cloth, 0.033, 1.462, 0.086, 0.32, 0.42, -0.22);
    // placket + buttons
    tb.add(new THREE.BoxGeometry(0.016, 0.30, 0.008), cloth, 0, 1.28, 0.120, 0, 0, 0, 1, 1, 1);
    for (const y of [1.395, 1.33, 1.265, 1.20, 1.135]) tb.ell(button, 0, y, 0.127, 0.0075, 0.0075, 0.004, 0, 0, 0, 8, 6);
  } else if (look.kind === 'kid') {
    tb.add(torusGeo(0.056, 0.014, 6, 14), cloth, 0, 1.487, 0.002, PI / 2, 0, 0, 1, 1, 0.86);
    for (const y of [1.39, 1.30, 1.21]) tb.ell(button, 0, y, 0.126, 0.0075, 0.0075, 0.004, 0, 0, 0, 8, 6);
  } else {
    // kurta / kameez collar band
    tb.add(new THREE.CylinderGeometry(0.052, 0.062, 0.044, 16), cloth, 0, 1.487, 0.001);
    // placket + buttons
    tb.add(new THREE.BoxGeometry(0.016, 0.27, 0.008), cloth, 0, 1.325, 0.121, 0, 0, 0, 1, 1, 1);
    for (const y of [1.445, 1.38, 1.32, 1.26, 1.20]) tb.ell(button, 0, y, 0.127, 0.0075, 0.0075, 0.004, 0, 0, 0, 8, 6);
  }
  // pelvi / waist under the hem
  tb.ell(lower, 0, 0.94, 0, 0.182, 0.135, 0.116, 0, 0, 0, 16, 10);
  // women: dupatta draped across the chest and over the shoulder, hanging at the side
  if (woman) {
    const drape = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.188, 1.435, 0.015), new THREE.Vector3(-0.160, 1.375, 0.090),
      new THREE.Vector3(-0.070, 1.300, 0.128), new THREE.Vector3(0.045, 1.215, 0.126),
      new THREE.Vector3(0.130, 1.115, 0.105), new THREE.Vector3(0.158, 1.000, 0.092),
      new THREE.Vector3(0.160, 0.880, 0.085),
    ]);
    tb.add(new THREE.TubeGeometry(drape, 22, 0.034, 7, false), extra, 0, 0, 0, 0, 0, 0, 1, 1, 0.62);
    // hanging end at the left side (slightly wavy)
    const tail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.158, 0.94, 0.088), new THREE.Vector3(0.186, 0.83, 0.082),
      new THREE.Vector3(0.190, 0.72, 0.060), new THREE.Vector3(0.172, 0.62, 0.050),
      new THREE.Vector3(0.178, 0.56, 0.042),
    ]);
    tb.add(new THREE.TubeGeometry(tail, 14, 0.036, 7, false), extra, 0, 0, 0, 0, 0, 0, 1, 1, 0.36);
    tb.ell(extra, 0.176, 0.565, 0.044, 0.046, 0.026, 0.022);
    // shoulder drape at the back
    const back = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.17, 1.44, -0.010), new THREE.Vector3(-0.05, 1.42, -0.108),
      new THREE.Vector3(0.08, 1.38, -0.105), new THREE.Vector3(0.16, 1.30, -0.075),
    ]);
    tb.add(new THREE.TubeGeometry(back, 12, 0.032, 6, false), extra, 0, 0, 0, 0, 0, 0, 1, 1, 0.6);
  }
  tb.build(body, { cast: true, name: 'torso' });

  // ---- arms: shoulder -> elbow -> hand, each joint articulated
  const armObjs = {};
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.208, 1.405, 0);
    body.add(arm);

    const ub = new Builder();
    ub.ell(cloth, 0, -0.004, 0, 0.060, 0.058, 0.062); // shoulder cap
    if (shortSleeve) {
      ub.bone(cloth, [0, -0.020, 0], [0, -0.140, 0], 0.054, 5, 9);
      ub.add(torusGeo(0.049, 0.009, 5, 12), cloth, 0, -0.135, 0, PI / 2, 0, 0, 1, 1, 0.94);
      ub.bone(skin, [0, -0.125, 0], [0, -0.280, 0], 0.043, 5, 9);
    } else {
      ub.bone(cloth, [0, -0.020, 0], [0, -0.280, 0], 0.052, 5, 9);
      // loose sleeve fold
      ub.add(torusGeo(0.047, 0.008, 5, 12), cloth, 0, -0.150, 0, 0.10, 0, 0.08, 1, 1, 1);
    }
    ub.build(arm, { cast: true, name: 'upper-arm' });

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.278, 0);
    arm.add(elbow);

    const fb = new Builder();
    fb.ell(shortSleeve ? skin : cloth, 0, -0.002, 0, 0.048, 0.046, 0.048);
    if (shortSleeve) {
      // bare forearm: tapered, slightly flattened
      fb.add(latheGeo([[0.031, -0.262], [0.039, -0.16], [0.043, -0.04], [0.045, 0.01]], 14), skin, 0, 0, 0, 0, 0, 0, 1, 1, 0.88);
    } else {
      fb.bone(cloth, [0, -0.020, 0], [0, -0.238, 0], 0.047, 5, 9);
      // cuff at the wrist
      fb.add(torusGeo(0.037, 0.010, 5, 14), cloth, 0, -0.243, 0, PI / 2, 0, 0, 1, 1, 0.9);
      fb.ell(skin, 0, -0.246, 0, 0.028, 0.021, 0.033, 0, 0, 0, 12, 8);
    }
    fb.build(elbow, { cast: true, name: 'forearm' });

    const hand = new THREE.Group();
    hand.position.set(0, -0.252, 0);
    elbow.add(hand);
    const hb = new Builder();
    addHand(hb, s);
    hb.build(hand, { cast: true, name: 'hand' });

    armObjs[s] = { arm, elbow, hand };
  }
  const armL = armObjs[-1].arm, armR = armObjs[1].arm;
  const elbowL = armObjs[-1].elbow, elbowR = armObjs[1].elbow;
  const handL = armObjs[-1].hand, handR = armObjs[1].hand;

  // parcel prop held in the right hand after the order is served, and the unwrapped burger while eating
  const prop = makeParcelProp(paperMat, paperDark);
  prop.position.set(-0.082, -0.064, 0.016);
  prop.rotation.set(-0.25, 0.25, 0.18);
  prop.scale.setScalar(1.14);
  prop.visible = false;
  handR.add(prop);
  const burgerProp = makeBurgerProp();
  burgerProp.position.set(-0.078, -0.078, 0.030);
  burgerProp.rotation.set(-0.35, 0.2, 0.12);
  burgerProp.visible = false;
  handR.add(burgerProp);

  // ============================================================ head
  const head = new THREE.Group();
  head.position.set(0, 1.495, 0.006);
  body.add(head);

  const baseHead = new Builder(); // skin: skull, jaw, ears, nose, eyelids, neck top
  // skull + jaw
  baseHead.ell(skin, 0, 0.155, 0.000, 0.101, 0.127, 0.108, 0, 0, 0, 22, 16);
  baseHead.ell(skin, 0, 0.094, 0.022, 0.082, 0.075, 0.086, 0, 0, 0, 20, 14);
  baseHead.ell(skin, 0, 0.030, 0.012, 0.058, 0.042, 0.062, 0, 0, 0, 16, 10); // chin/neck blend
  // ears + lobes
  for (const s of [-1, 1]) {
    baseHead.ell(skin, s * 0.103, 0.146, 0.002, 0.014, 0.031, 0.022, 0, 0, s * -0.08, 12, 9);
    baseHead.ell(skin, s * 0.101, 0.124, 0.006, 0.010, 0.012, 0.014, 0, 0, 0, 8, 6);
    baseHead.add(sphereGeo(10, 8), stdMat(new THREE.Color(look.skin).multiplyScalar(0.72).getHex(), 0.7), s * 0.106, 0.147, 0.008, 0, 0, 0, 0.005, 0.017, 0.010);
  }
  // nose bridge, tip and wings
  baseHead.bone(skin, [0, 0.192, 0.090], [0, 0.132, 0.117], 0.0105, 4, 8);
  baseHead.ell(skin, 0, 0.117, 0.127, 0.018, 0.016, 0.019, 0, 0, 0, 14, 10);
  baseHead.ell(skin, -0.016, 0.107, 0.116, 0.012, 0.010, 0.012, 0, 0, 0, 10, 8);
  baseHead.ell(skin, 0.016, 0.107, 0.116, 0.012, 0.010, 0.012, 0, 0, 0, 10, 8);
  // hollow under the nose / philtrum shadow
  baseHead.ell(skin, 0, 0.090, 0.112, 0.010, 0.010, 0.008, 0, 0, 0, 8, 6);
  // upper eyelids (skin) sit over the eyes
  for (const s of [-1, 1]) {
    baseHead.ell(skin, s * 0.041, 0.170, 0.093, 0.026, 0.0105, 0.015, 0.25, s * 0.2, s * 0.10, 12, 8);
    // cheekbone
    baseHead.ell(skin, s * 0.055, 0.112, 0.078, 0.030, 0.030, 0.024, 0, s * 0.35, 0, 12, 8);
  }
  baseHead.build(head, { cast: true, name: 'head-skin' });

  // eye whites, irises, pupils, glints
  const eb = new Builder();
  const ib = new Builder();
  const pb = new Builder();
  const gb = new Builder();
  for (const s of [-1, 1]) {
    eb.ell(eyeWhite, s * 0.041, 0.157, 0.091, 0.024, 0.0135, 0.0145, 0, 0, 0, 16, 10);
    ib.ell(iris, s * 0.041 - s * 0.002, 0.157, 0.1025, 0.0092, 0.0092, 0.0042, 0, 0, 0, 14, 10);
    pb.ell(dark, s * 0.041 - s * 0.002, 0.157, 0.1058, 0.0046, 0.0046, 0.0022, 0, 0, 0, 10, 8);
    gb.ell(glint, s * 0.041 - s * 0.002 + 0.0032, 0.1605, 0.1075, 0.0022, 0.0022, 0.0012, 0, 0, 0, 8, 6);
    // lower lash line (thin shadow under the eye)
    gb.bone(dark, [s * 0.021, 0.147, 0.099], [s * 0.059, 0.146, 0.096], 0.0013, 3, 5);
  }
  const eyeG = new THREE.Group(); head.add(eyeG);
  eb.build(eyeG, { cast: false, name: 'eye-whites' });
  ib.build(eyeG, { cast: false, name: 'irises' });
  pb.build(eyeG, { cast: false, name: 'pupils' });
  gb.build(eyeG, { cast: false, name: 'eye-details' });

  // brows, hair, moustache, beard, cap or dupatta
  const hb = new Builder();
  for (const s of [-1, 1]) {
    hb.bone(hair, [s * 0.017, 0.184, 0.104], [s * 0.040, 0.193, 0.101], 0.0058, 4, 7);
    hb.bone(hair, [s * 0.040, 0.193, 0.101], [s * 0.065, 0.186, 0.091], 0.0052, 4, 7);
  }
  if (look.mustache && !woman) {
    for (const s of [-1, 1]) {
      hb.bone(hair, [0, 0.083, 0.110], [s * 0.022, 0.081, 0.106], 0.0070, 4, 7);
      hb.bone(hair, [s * 0.022, 0.081, 0.106], [s * 0.034, 0.072, 0.099], 0.0048, 4, 7);
    }
  }

  if (woman) {
    // Head dupatta: shell with a face opening, plus a rolled border around it.
    const hood = new THREE.SphereGeometry(1, 26, 18, PI / 2 + 0.78, PI * 2 - 1.56, 0.02, 2.25);
    hb.add(hood, extra, 0, 0.158, -0.002, -0.09, 0, 0, 0.128, 0.158, 0.138);
    // rolled border around the face opening (top)
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.098, 0.105, 0.070), new THREE.Vector3(-0.086, 0.190, 0.098),
      new THREE.Vector3(-0.052, 0.245, 0.113), new THREE.Vector3(0, 0.262, 0.120),
      new THREE.Vector3(0.052, 0.245, 0.113), new THREE.Vector3(0.086, 0.190, 0.098),
      new THREE.Vector3(0.098, 0.105, 0.070),
    ]);
    hb.add(new THREE.TubeGeometry(arc, 22, 0.012, 7, false), extraDark, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    // side folds falling on the shoulders
    for (const s of [-1, 1]) {
      const fold = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.098, 0.105, 0.064), new THREE.Vector3(s * 0.112, 0.030, 0.038),
        new THREE.Vector3(s * 0.118, -0.020, 0.006),
      ]);
      hb.add(new THREE.TubeGeometry(fold, 8, 0.015, 6, false), extra, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    }
    if (look.hair) {
      const fr = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.040, 0.224, 0.098), new THREE.Vector3(-0.012, 0.232, 0.117),
        new THREE.Vector3(0.018, 0.231, 0.117), new THREE.Vector3(0.044, 0.220, 0.100),
      ]);
      hb.add(new THREE.TubeGeometry(fr, 10, 0.011, 6, false), hair, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    }
  } else {
    // men's hair: shell covering top, back and sides
    const shell = new THREE.SphereGeometry(1, 22, 14, 0, PI * 2, 0, 1.64);
    hb.add(shell, hair, 0, 0.158, -0.004, -0.24, 0, 0, 0.108, 0.135, 0.116);
    // back volume + sideburns
    hb.ell(hair, 0, 0.108, -0.070, 0.090, 0.088, 0.050, 0, 0, 0, 16, 10);
    for (const s of [-1, 1]) {
      hb.ell(hair, s * 0.097, 0.165, 0.022, 0.016, 0.046, 0.034, 0, 0, 0, 10, 8);
      hb.ell(hair, s * 0.096, 0.126, 0.026, 0.009, 0.026, 0.018, 0, 0, 0, 8, 6);
    }
    if (look.cap) {
      // prayer cap (kufi)
      const capMat = extra;
      const capG = new THREE.SphereGeometry(1, 22, 12, 0, PI * 2, 0, 1.28);
      hb.add(capG, capMat, 0, 0.243, -0.002, 0, 0, 0, 0.110, 0.085, 0.112);
      hb.add(new THREE.CylinderGeometry(0.109, 0.111, 0.030, 22), capMat, 0, 0.246, -0.002, 0, 0, 0, 1, 1, 1);
      hb.add(torusGeo(0.104, 0.006, 5, 18), extraDark, 0, 0.232, -0.002, PI / 2, 0, 0, 1, 0.98, 1);
    }
  }
  // beard (elder): wraps chin and jaw
  if (look.beard) {
    const bm = beardMat;
    for (const s of [-1, 1]) {
      hb.ell(bm, s * 0.052, 0.070, 0.058, 0.032, 0.055, 0.046, 0, s * 0.35, 0, 14, 9);
      hb.bone(bm, [s * 0.036, 0.090, 0.088], [s * 0.036, 0.074, 0.099], 0.0075, 3, 6);
    }
    hb.ell(bm, 0, 0.038, 0.070, 0.058, 0.050, 0.048, 0, 0, 0, 16, 10);
    hb.ell(bm, 0, 0.012, 0.052, 0.066, 0.040, 0.052, 0, 0, 0, 14, 9);
    // white moustache blending into the beard
    for (const s of [-1, 1]) {
      hb.bone(bm, [0, 0.086, 0.112], [s * 0.026, 0.082, 0.108], 0.0072, 4, 7);
      hb.bone(bm, [s * 0.026, 0.082, 0.108], [s * 0.042, 0.066, 0.099], 0.0055, 4, 7);
    }
  }
  hb.build(head, { cast: true, name: 'hair-accessories' });

  // mouth: separate group so it can open while talking
  const mouth = new THREE.Group();
  mouth.position.set(0, 0.062, 0.104);
  head.add(mouth);
  const mb = new Builder();
  mb.ell(lips, 0, 0.004, 0.002, 0.024, 0.0055, 0.009, 0.12, 0, 0, 14, 8);
  mb.ell(lips, 0, -0.006, 0.003, 0.022, 0.0065, 0.010, 0, 0, 0, 14, 8);
  for (const s of [-1, 1]) mb.ell(lips, s * 0.026, 0.001, -0.001, 0.007, 0.005, 0.007, 0, 0, 0, 8, 6);
  mb.build(mouth, { cast: false, name: 'lips' });
  const gap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0034, 0.006), mouthDark);
  gap.position.set(0, -0.001, 0.0105);
  mouth.add(gap);

  // ============================================================ shadow + hit box
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), blobMat);
  blob.rotation.x = -PI / 2;
  blob.position.y = 0.012;
  blob.renderOrder = 2;
  root.add(blob);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.6, 0.62), hitMat);
  hit.position.y = 1.05;
  hit.visible = false;
  hit.userData.customerHit = true;
  root.add(hit);

  const scale = look.height ?? 1;
  root.scale.setScalar(scale);
  if (kid) head.scale.setScalar(1.10); else head.scale.setScalar(0.95);
  head.position.y = 1.50;

  // ============================================================ animation
  const anim = {
    phase: Math.random() * 6,
    move: 0, talk: 0, cheer: 0, angry: 0, sit: 0, eat: 0, work: 0,
    legL: 0, legR: 0, kneeL: 0, kneeR: 0,
    armLx: 0, armRx: 0, armLz: -0.075, armRz: 0.075,
    elbowL: -0.14, elbowR: -0.14,
    twistL: 0, twistR: 0, headYaw: 0, headPitch: 0,
    hasParcel: false, sitting: false, eating: false,
  };

  function animate(dt, p = {}) {
    const moving = !!p.moving && !p.sit;
    const speed = p.speed ?? 1;
    const talkT = p.talk ? 1 : 0;
    const cheerT = Math.max(0, Math.min(1, p.cheer || 0));
    const angryT = p.angry ? 1 : 0;
    const sitT = Math.max(0, Math.min(1, p.sit || 0));
    const eatT = p.eat ? 1 : 0;
    const workT = p.work ? 1 : 0;
    const k = Math.min(1, dt * 10);
    anim.move += ((moving ? 1 : 0) - anim.move) * k;
    anim.talk += (talkT - anim.talk) * Math.min(1, dt * 9);
    anim.cheer = cheerT;
    anim.angry += (angryT - anim.angry) * Math.min(1, dt * 8);
    anim.sit += (sitT - anim.sit) * Math.min(1, dt * 7);
    anim.eat += (eatT - anim.eat) * Math.min(1, dt * 5);
    anim.work += (workT - anim.work) * Math.min(1, dt * 5);
    anim.sitting = sitT > 0.5; anim.eating = eatT > 0.5;
    if (moving) anim.phase += dt * 7.2 * speed;
    const t = p.time ?? (performance.now() * 0.001);
    const sw = Math.sin(anim.phase);
    const move = anim.move;
    const sit = anim.sit;

    // ---- legs: hip swing + knee bend on the trailing leg; bent while sitting on a stool
    const swing = sw * 0.50 * move;
    let tLegL = -swing, tLegR = swing;
    let tKneeL = 0.04 + Math.max(0, -sw) * 0.85 * move;
    let tKneeR = 0.04 + Math.max(0, sw) * 0.85 * move;
    if (sit > 0.001) {
      const wig = Math.sin(t * 0.8 + anim.phase) * 0.025;
      tLegL = tLegL + ((-1.47 + wig) - tLegL) * sit;
      tLegR = tLegR + ((-1.43 - wig) - tLegR) * sit;
      tKneeL = tKneeL + ((1.50 + wig * 0.6) - tKneeL) * sit;
      tKneeR = tKneeR + ((1.46 - wig * 0.6) - tKneeR) * sit;
    }
    root.position.y = sit * ((p.seatY ?? 0.60) - 0.92 * scale);
    const lk = Math.min(1, dt * 14);
    anim.legL += (tLegL - anim.legL) * lk; anim.legR += (tLegR - anim.legR) * lk;
    anim.kneeL += (tKneeL - anim.kneeL) * lk; anim.kneeR += (tKneeR - anim.kneeR) * lk;
    legL.rotation.x = anim.legL; legR.rotation.x = anim.legR;
    kneeL.rotation.x = anim.kneeL; kneeR.rotation.x = anim.kneeR;

    // ---- arms: walking swing, then talking, angry and cheer poses
    const walkL = sw * 0.34 * move, walkR = -sw * 0.34 * move;
    let sxL = walkL, sxR = walkR;
    let exL = -0.16 - 0.18 * Math.max(0, -sw) * move;
    let exR = -0.16 - 0.18 * Math.max(0, sw) * move;
    let szL = -0.075, szR = 0.075;
    let twL = 0, twR = 0;
    let tPitchAdd = 0;

    // sitting: arms rest forward toward the steel table
    if (sit > 0.001) {
      sxL = sxL + ((-0.70 - sxL) * sit); exL = exL + ((-0.98 - exL) * sit); szL = szL + ((-0.12 - szL) * sit); twL += PI * 0.20 * sit;
      sxR = sxR + ((-0.70 - sxR) * sit); exR = exR + ((-0.98 - exR) * sit); szR = szR + ((0.12 - szR) * sit); twR += -PI * 0.20 * sit;
    }

    // eating: right hand lifts the unwrapped burger to the mouth in slow bites
    const eat = anim.eat;
    if (eat > 0.01) {
      const lift = Math.pow(Math.max(0, Math.sin(t * 3.3 + anim.phase)), 1.3);
      sxR = sxR + ((-1.00 - lift * 0.55) - sxR) * eat;
      exR = exR + ((-1.62 - lift * 0.42) - exR) * eat;
      szR = szR + (0.11 - szR) * eat;
      twR = twR + (-PI * 0.46 - twR) * eat;
      tPitchAdd += eat * (0.10 + lift * 0.12);
    }

    // workers: one hand works the tawa / plate while the other steadies it
    const work = anim.work;
    if (work > 0.01) {
      const stir = Math.sin(t * 5.4 + anim.phase);
      sxR = sxR + ((-0.96 - stir * 0.10) - sxR) * work;
      exR = exR + ((-1.36 + stir * 0.20) - exR) * work;
      szR = szR + (0.15 - szR) * work;
      twR = twR + (-PI * 0.32 - twR) * work;
      sxL = sxL + (-0.78 - sxL) * work;
      exL = exL + ((-1.28 + Math.sin(t * 4.1) * 0.07) - exL) * work;
      szL = szL + (-0.14 - szL) * work;
      twL = twL + (PI * 0.32 - twL) * work;
      tPitchAdd += work * 0.22;
    }

    // talking: raise the right hand in front of the chest and gesture toward the shop
    const tw = anim.talk;
    if (tw > 0.02) {
      const g = Math.sin(t * 2.3 + anim.phase) * 0.09;
      sxR = sxR + ((-0.62 + g * 0.4) - sxR) * tw;
      exR = exR + ((-1.28 + g) - exR) * tw;
      szR = szR + (0.12 - szR) * tw;
      twR = twR + (-PI * 0.46 - twR) * tw;
      sxL = sxL + (-0.10 - sxL) * tw * 0.5;
      exL = exL + (-0.38 - exL) * tw * 0.5;
    }
    // angry: shaking fist / pointing hand
    const an = anim.angry;
    if (an > 0.02) {
      const g = Math.sin(t * 11) * 0.18;
      sxR = sxR + ((-0.80 + g) - sxR) * an;
      exR = exR + ((-1.30 + g * 1.4) - exR) * an;
      szR = szR + (0.22 - szR) * an;
      twR = twR + (-PI * 0.38 - twR) * an;
    }
    // cheer: both arms up; the right hand lifts the parcel if it has one
    const ch = anim.cheer;
    if (ch > 0.02) {
      const bounce = Math.abs(Math.sin(ch * PI * 3)) * 0.12;
      sxL = sxL + ((-2.30 - bounce) - sxL) * ch;
      exL = exL + (-0.30 - exL) * ch;
      szL = szL + (-0.32 - szL) * ch;
      if (anim.hasParcel) {
        sxR = sxR + ((-0.92 - bounce * 0.5) - sxR) * ch;
        exR = exR + ((-1.42) - exR) * ch;
        szR = szR + (0.26 - szR) * ch;
        twR = twR + (-PI * 0.30 - twR) * ch;
      } else {
        sxR = sxR + ((-2.30 - bounce) - sxR) * ch;
        exR = exR + (-0.30 - exR) * ch;
        szR = szR + (0.32 - szR) * ch;
        twR = twR + (PI * 0.30 - twR) * ch;
      }
    }

    const ak = Math.min(1, dt * 11);
    anim.armLx += (sxL - anim.armLx) * ak; anim.armRx += (sxR - anim.armRx) * ak;
    anim.elbowL += (exL - anim.elbowL) * ak; anim.elbowR += (exR - anim.elbowR) * ak;
    anim.armLz += (szL - anim.armLz) * ak; anim.armRz += (szR - anim.armRz) * ak;
    anim.twistL += (twL - anim.twistL) * ak; anim.twistR += (twR - anim.twistR) * ak;
    armL.rotation.set(anim.armLx, 0, anim.armLz);
    armR.rotation.set(anim.armRx, 0, anim.armRz);
    elbowL.rotation.x = anim.elbowL; elbowR.rotation.x = anim.elbowR;
    handL.rotation.y = anim.twistL; handR.rotation.y = anim.twistR;

    // ---- body bob, breathing, weight shift
    const bob = moving ? Math.abs(Math.sin(anim.phase * 2)) * 0.026 * move : Math.sin(t * 0.9 + anim.phase) * 0.004;
    const hop = ch > 0.02 ? Math.abs(Math.sin(ch * PI * 3)) * 0.06 * ch : 0;
    body.position.y = bob + hop;
    body.rotation.z = moving ? Math.sin(anim.phase) * 0.018 * move : Math.sin(t * 0.5 + anim.phase) * 0.008;
    body.rotation.x = (moving ? 0.035 * move : 0) + sit * 0.05;
    body.rotation.y = moving ? Math.sin(anim.phase) * 0.05 * move : 0;

    // ---- head: talking nods, angry shakes, gentle idle look
    const tYaw = (an > 0.05 ? Math.sin(t * 12) * 0.16 * an : 0) + (tw > 0.02 ? Math.sin(t * 3.1) * 0.045 * tw : 0) + Math.sin(t * 0.45 + anim.phase) * 0.03;
    const tPitch = (an > 0.05 ? 0.08 * an : 0) + (tw > 0.02 ? Math.sin(t * 8) * 0.035 * tw : 0) + (ch > 0.02 ? -0.10 * ch : 0) + tPitchAdd;
    anim.headYaw += (tYaw - anim.headYaw) * Math.min(1, dt * 8);
    anim.headPitch += (tPitch - anim.headPitch) * Math.min(1, dt * 8);
    head.rotation.set(anim.headPitch, anim.headYaw, 0);

    // ---- mouth opens while talking / cheering, smiles otherwise
    const chew = anim.eat * Math.pow(Math.max(0, Math.sin(t * 3.3 + anim.phase + 0.7)), 3);
    const talkOpen = anim.talk * (0.45 + 0.55 * Math.max(0, Math.sin(t * 14 + anim.phase))) + chew * 0.75;
    mouth.scale.y = 1 + talkOpen * 1.25;
    mouth.scale.x = 1 + talkOpen * 0.10 + ch * 0.22;
    gap.scale.y = 1 + talkOpen * 2.2;
    gap.scale.x = 1 + talkOpen * 0.25;
    blob.scale.setScalar(1);
  }

  animate(0.016, {});
  return {
    group: root,
    parts: { body, head, armL, armR, elbowL, elbowR, handL, handR, legL, legR, mouth, hit, prop, burgerProp },
    animate,
    setParcel(v) { anim.hasParcel = !!v; prop.visible = !!v; if (v) burgerProp.visible = false; },
    setEating(v) { burgerProp.visible = !!v; anim.hasParcel = false; prop.visible = false; },
    preset: look,
  };
}

// ---------------------------------------------------------------- first-person arms
// Built along local +Y (toward the hand). The world places and tilts the group in front of the camera.
export function createFpArm(side, opts = {}) {
  const group = new THREE.Group();
  group.name = side < 0 ? 'fp-arm-left' : 'fp-arm-right';
  const sleeve = new THREE.MeshStandardMaterial({ color: opts.sleeve ?? 0xe9dfcc, roughness: 0.9, metalness: 0.0 });
  const skin = new THREE.MeshStandardMaterial({ color: opts.skin ?? 0xa96f48, roughness: 0.58, metalness: 0.0 });
  const sleeveDark = new THREE.MeshStandardMaterial({ color: 0xc9bda6, roughness: 0.9 });

  const nail = new THREE.MeshStandardMaterial({ color: 0xd9b79f, roughness: 0.38, metalness: 0.0 });
  const sb = new Builder();
  // rolled-up sleeve: from off-screen (y < 0) to just below the elbow
  sb.add(latheGeo([[0.052, -0.16], [0.058, 0.00], [0.056, 0.12], [0.052, 0.212]], 16), sleeve, 0, 0, 0, 0, 0, 0, 1, 1, 0.95);
  // rolled cuff
  sb.add(torusGeo(0.049, 0.014, 7, 18), sleeve, 0, 0.213, 0, PI / 2, 0, 0, 1, 1, 0.94);
  sb.add(torusGeo(0.053, 0.009, 6, 16), sleeveDark, 0, 0.228, 0, PI / 2, 0, 0, 1, 1, 0.94);
  sb.build(group, { cast: false, receive: false, name: 'sleeve' });

  const hb = new Builder();
  // bare forearm: fuller near the elbow, narrow at the wrist
  hb.add(latheGeo([[0.044, 0.222], [0.043, 0.272], [0.036, 0.312], [0.033, 0.335]], 18), skin, 0, 0, 0, 0, 0, 0, 1, 1, 0.9);
  // wrist
  hb.ell(skin, 0, 0.345, 0.000, 0.028, 0.024, 0.018, 0, 0, 0, 16, 10);
  // back of the hand / palm (back faces local +Z / up in the world)
  hb.ell(skin, 0, 0.402, 0.000, 0.041, 0.050, 0.016, 0, 0, 0, 20, 14);
  // thenar pad near the thumb
  hb.ell(skin, -side * 0.024, 0.380, -0.005, 0.022, 0.034, 0.017, 0, 0, 0, 14, 10);
  // knuckle ridge
  hb.ell(skin, 0, 0.444, 0.004, 0.038, 0.015, 0.013, 0, 0, 0, 16, 10);

  // four long fingers: index (inner/thumb side), middle, ring, pinky; relaxed and slightly curled
  const xs = [-side * 0.033, -side * 0.011, side * 0.011, side * 0.031];
  const lens = [0.072, 0.080, 0.075, 0.060];
  const radii = [0.0102, 0.0106, 0.0100, 0.0088];
  const spreads = [-side, -side * 0.25, side * 0.25, side];
  for (let i = 0; i < 4; i++) {
    const x = xs[i], len = lens[i], r = radii[i], sp = spreads[i];
    const baseY = 0.448 - (i === 3 ? 0.012 : i === 0 ? 0.003 : 0);
    const p0 = [x, baseY, 0.002];
    const p1 = [x + sp * 0.004, baseY + len * 0.46, 0.002 - len * 0.03];
    const p2 = [x + sp * 0.009, baseY + len * 0.82, 0.002 - len * 0.11];
    const p3 = [x + sp * 0.014, baseY + len * 0.995, 0.002 - len * 0.22];
    hb.ell(skin, x, baseY + 0.004, 0.002, r * 1.3, r * 1.35, r * 1.25, 0, 0, 0, 12, 8);
    hb.bone(skin, p0, p1, r, 4, 8);
    hb.bone(skin, p1, p2, r * 0.94, 4, 7);
    hb.bone(skin, p2, p3, r * 0.86, 4, 7);
    hb.ell(skin, p3[0], p3[1], p3[2], r * 0.86, r * 0.86, r * 0.86, 0, 0, 0, 10, 8);
    // knuckle + middle joint crease highlights
    hb.ell(skin, x, baseY + 0.005, 0.011, r * 1.0, r * 0.85, r * 0.65, 0, 0, 0, 10, 8);
    hb.ell(skin, p1[0], p1[1], p1[2] + r * 0.72, r * 0.98, r * 0.85, r * 0.42, 0, 0, 0, 10, 8);
    // fingernail on the back of the tip
    hb.ell(nail, (p2[0] + p3[0]) * 0.5, (p2[1] + p3[1]) * 0.5 + len * 0.055, (p2[2] + p3[2]) * 0.5 + r * 0.74, r * 0.70, r * 0.92, 0.0030, 0, 0, 0, 10, 6);
  }
  // thumb: sticks out to the inner side, bent toward the palm
  const t0 = [-side * 0.034, 0.370, -0.002];
  const t1 = [-side * 0.062, 0.394, -0.010];
  const t2 = [-side * 0.080, 0.422, -0.020];
  const t3 = [-side * 0.086, 0.450, -0.034];
  hb.ell(skin, t0[0], t0[1], t0[2], 0.017, 0.020, 0.017, 0, 0, 0, 12, 9);
  hb.bone(skin, t0, t1, 0.0138, 4, 8);
  hb.bone(skin, t1, t2, 0.0118, 4, 8);
  hb.bone(skin, t2, t3, 0.0100, 4, 7);
  hb.ell(skin, t3[0], t3[1], t3[2], 0.0100, 0.0100, 0.0100, 0, 0, 0, 10, 8);
  hb.ell(nail, (t2[0] + t3[0]) * 0.5, (t2[1] + t3[1]) * 0.5, (t2[2] + t3[2]) * 0.5 + 0.0085, 0.0065, 0.0100, 0.0030, 0, 0, 0, 10, 6);
  hb.build(group, { cast: false, receive: false, name: 'hand' });

  group.userData.hand = group;
  return group;
}
