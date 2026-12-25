// Low-poly Karachi customers built from simple primitives. Characters face +Z by default.
import * as THREE from 'three';

const G = {
  torso: new THREE.CapsuleGeometry(0.175, 0.42, 5, 12),
  leg: new THREE.CapsuleGeometry(0.078, 0.44, 4, 9),
  arm: new THREE.CapsuleGeometry(0.058, 0.34, 4, 9),
  hand: new THREE.SphereGeometry(0.05, 10, 8),
  head: new THREE.SphereGeometry(0.145, 16, 12),
  hair: new THREE.SphereGeometry(0.151, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.56),
  eye: new THREE.SphereGeometry(0.016, 8, 6),
  nose: new THREE.SphereGeometry(0.026, 8, 6),
  foot: new THREE.BoxGeometry(0.125, 0.07, 0.24),
  neck: new THREE.CylinderGeometry(0.055, 0.062, 0.09, 10),
  dupatta: new THREE.SphereGeometry(0.158, 16, 12, Math.PI / 2 + 0.62, Math.PI * 2 - 1.24, 0, Math.PI * 0.72),
  scarf: new THREE.BoxGeometry(0.46, 0.2, 0.1),
  hit: new THREE.BoxGeometry(0.74, 1.6, 0.62),
  blob: new THREE.CircleGeometry(0.34, 18),
  cap: new THREE.SphereGeometry(0.151, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
  beard: new THREE.SphereGeometry(0.115, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.5),
  brow: new THREE.BoxGeometry(0.055, 0.012, 0.016),
  stache: new THREE.BoxGeometry(0.085, 0.024, 0.03),
  mouth: new THREE.BoxGeometry(0.05, 0.018, 0.016),
  fringe: new THREE.BoxGeometry(0.21, 0.04, 0.03),
};

const hitMat = new THREE.MeshBasicMaterial();
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x15100c });
const mouthMat = new THREE.MeshBasicMaterial({ color: 0x5e2b25 });

export const LOOK_PRESETS = [
  { name: 'Aslam Bhai', kind: 'kurta', skin: 0xa86a45, kameez: 0xf2efe6, shalwar: 0xe8e3d5, hair: 0x17120f, mustache: true, height: 1.0 },
  { name: 'Bilal', kind: 'shirt', skin: 0xb57a52, kameez: 0x2f6f8f, shalwar: 0x2b2f3a, hair: 0x15100d, mustache: true, height: 1.02 },
  { name: 'Danish', kind: 'kurta', skin: 0xc08a5e, kameez: 0x7fb6a4, shalwar: 0xf0ece0, hair: 0x1a1410, height: 0.98 },
  { name: 'Usman', kind: 'shirt', skin: 0xa2673f, kameez: 0xb33a2e, shalwar: 0x26354d, hair: 0x16110d, mustache: true, height: 1.04 },
  { name: 'Salman', kind: 'kurta', skin: 0xc9956b, kameez: 0x2e3f66, shalwar: 0xd9d4c8, hair: 0x14110e, height: 1.0 },
  { name: 'Chacha Rafiq', kind: 'elder', skin: 0x9c6742, kameez: 0xf3f0e7, shalwar: 0xe9e4d8, hair: 0xd9d5cf, beard: 0xe8e4dc, cap: true, height: 0.95 },
  { name: 'Faizan', kind: 'kurta', skin: 0xb98258, kameez: 0xd9a83c, shalwar: 0xf2eee3, hair: 0x17120e, height: 1.03 },
  { name: 'Imran', kind: 'shirt', skin: 0xa9714a, kameez: 0x5a8f4f, shalwar: 0x2d2f36, hair: 0x1a1410, height: 0.99 },
  { name: 'Sana', kind: 'woman', skin: 0xc28a61, kameez: 0xc94f6d, dupatta: 0xf0b23e, shalwar: 0xf1e8da, height: 0.94 },
  { name: 'Ayesha', kind: 'woman', skin: 0xb77e56, kameez: 0x3e7d9c, dupatta: 0xf3e7cf, shalwar: 0xf3ede2, height: 0.92 },
  { name: 'Rukhsana Aunty', kind: 'woman', skin: 0xa56e48, kameez: 0x6a4c93, dupatta: 0xe9c46a, shalwar: 0xefe7da, hair: 0x2a2422, height: 0.9 },
  { name: 'Faiza', kind: 'woman', skin: 0xc99771, kameez: 0x2f8f7a, dupatta: 0xef7b45, shalwar: 0xf5f0e6, hair: 0x2a1c16, height: 0.93 },
  { name: 'Chhotu', kind: 'kid', skin: 0xbd855b, kameez: 0x3b82b8, shalwar: 0xe8e2d5, hair: 0x18120e, height: 0.74 },
  { name: 'Babu', kind: 'kid', skin: 0xb47b52, kameez: 0xe2703a, shalwar: 0x2f3b55, hair: 0x15100d, height: 0.7 },
];

function mat(color, rough = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
}

function add(parent, geo, material, x, y, z, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (shadow) m.castShadow = true;
  parent.add(m);
  return m;
}

export function createCustomer(look) {
  const root = new THREE.Group();
  root.name = 'customer-' + look.name;
  const woman = look.kind === 'woman';
  const skin = mat(look.skin, 0.8);
  const cloth = mat(look.kameez, 0.9);
  const lower = mat(look.shalwar, 0.9);
  const hair = mat(look.hair ?? 0x17120f, 0.9);
  const shoe = mat(0x2a211b, 0.85);
  const extra = woman || look.kind === 'elder' ? mat(look.dupatta ?? look.kameez, 0.9) : null;

  // legs + feet stay on the ground
  const legX = 0.1;
  for (const s of [-1, 1]) {
    const leg = add(root, G.leg, lower, s * legX, 0.46, 0);
    leg.scale.set(1, 1, 1);
    const foot = add(root, G.foot, shoe, s * legX, 0.035, 0.045);
    foot.userData.side = s;
    if (s < 0) root.userData.legL = leg; else root.userData.legR = leg;
    if (s < 0) root.userData.footL = foot; else root.userData.footR = foot;
  }

  const body = new THREE.Group();
  root.add(body);
  const torso = add(body, G.torso, cloth, 0, 1.08, 0);
  torso.scale.set(1, 1, 0.7);

  add(body, G.neck, skin, 0, 1.49, 0);
  const head = add(body, G.head, skin, 0, 1.64, 0.005);
  head.scale.set(1, 1.07, 0.95);

  // face
  for (const s of [-1, 1]) {
    add(body, G.eye, eyeMat, s * 0.052, 1.665, 0.128, false);
    const brow = add(body, G.brow, hair, s * 0.052, 1.7, 0.128, false);
    brow.rotation.z = s * -0.12;
  }
  add(body, G.nose, skin, 0, 1.615, 0.145);
  const mouth = add(body, G.mouth, mouthMat, 0, 1.565, 0.132, false);
  if (look.mustache) {
    const st = add(body, G.stache, hair, 0, 1.585, 0.136, false);
    st.scale.set(1.05, 1, 1);
  }

  // hair, dupatta, cap, beard
  if (woman) {
    const d = add(body, G.dupatta, extra, 0, 1.64, 0.0);
    d.rotation.x = -0.1;
    const fringe = add(body, G.fringe, extra, 0, 1.765, 0.105, false);
    fringe.rotation.x = 0.25;
    if (look.hair) {
      const hr = add(body, G.hair, hair, 0, 1.64, 0.005, false);
      hr.rotation.x = -0.3;
      hr.scale.set(0.99, 0.99, 0.97);
    }
    // scarf draped over shoulders and chest
    const scarf = add(body, G.scarf, extra, 0, 1.38, 0.03);
    scarf.rotation.x = 0.1;
    scarf.scale.set(1, 1, 0.85);
    const tail = add(body, G.scarf, extra, -0.13, 1.23, 0.14);
    tail.rotation.set(0.2, 0, 0.12);
    tail.scale.set(0.42, 1.25, 0.55);
  } else {
    const hr = add(body, G.hair, hair, 0, 1.64, 0.005, false);
    hr.rotation.x = -0.3;
    if (look.cap) {
      const cap = add(body, G.cap, extra, 0, 1.66, 0.0, false);
      cap.rotation.x = -0.12;
    }
  }
  if (look.beard) {
    const b = add(body, G.beard, mat(look.beard, 0.9), 0, 1.585, 0.072, false);
    b.scale.set(1.0, 1.0, 0.9);
  }

  // arms
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.225, 1.34, 0);
  armR.position.set(0.225, 1.34, 0);
  body.add(armL, armR);
  const sleeveMat = look.kind === 'shirt' || look.kind === 'kid' ? skin : cloth;
  for (const [grp, side] of [[armL, -1], [armR, 1]]) {
    const arm = add(grp, G.arm, sleeveMat, 0, -0.235, 0);
    if (look.kind === 'shirt' || look.kind === 'kid') {
      // short sleeve cap at the shoulder
      const sl = add(grp, G.arm, cloth, 0, -0.07, 0);
      sl.scale.set(1.08, 0.36, 1.08);
    }
    add(grp, G.hand, skin, 0, -0.47, 0, false);
    grp.rotation.z = side * 0.06;
  }

  // soft blob shadow on the ground
  const blob = new THREE.Mesh(G.blob, blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.014;
  blob.renderOrder = 2;
  root.add(blob);

  // invisible interaction box for the crosshair raycaster
  const hit = new THREE.Mesh(G.hit, hitMat);
  hit.position.y = 1.05;
  hit.visible = false;
  hit.userData.customerHit = true;
  root.add(hit);

  const scale = look.height ?? 1;
  root.scale.setScalar(scale);
  if (look.kind === 'kid') head.scale.multiplyScalar(1.13);

  const anim = {
    phase: Math.random() * 6,
    move: 0, talk: 0, cheer: 0, angry: 0, wave: 0,
    legL: 0, legR: 0, armLx: 0, armRx: 0,
  };

  function animate(dt, p = {}) {
    const moving = !!p.moving;
    const speed = p.speed ?? 1;
    const talk = p.talk ? 1 : 0;
    const cheer = Math.max(0, p.cheer || 0);
    const angry = p.angry ? 1 : 0;
    anim.move += ((moving ? 1 : 0) - anim.move) * Math.min(1, dt * 10);
    anim.talk += (talk - anim.talk) * Math.min(1, dt * 8);
    anim.cheer = cheer;
    anim.angry += (angry - anim.angry) * Math.min(1, dt * 8);
    if (moving) anim.phase += dt * 7.4 * speed;

    const swing = Math.sin(anim.phase) * 0.62 * anim.move;
    const targetLegL = swing;
    const targetLegR = -swing;
    let targetArmL = -swing * 0.75;
    let targetArmR = swing * 0.75;
    if (anim.talk > 0.05) {
      targetArmR = -1.05 - Math.sin(anim.phase * 2.2) * 0.22 - anim.talk * 0.45;
    }
    if (cheer > 0.02) {
      targetArmL = -2.45 * cheer;
      targetArmR = -2.45 * cheer;
    }
    if (anim.angry > 0.05) {
      targetArmR = -0.7 - Math.sin(anim.phase * 3.3) * 0.45;
    }
    const k = Math.min(1, dt * 12);
    anim.legL += (targetLegL - anim.legL) * k;
    anim.legR += (targetLegR - anim.legR) * k;
    anim.armLx += (targetArmL - anim.armLx) * k;
    anim.armRx += (targetArmR - anim.armRx) * k;

    root.userData.legL.rotation.x = anim.legL;
    root.userData.legR.rotation.x = anim.legR;
    armL.rotation.x = anim.armLx;
    armR.rotation.x = anim.armRx;

    const bob = moving ? Math.abs(Math.sin(anim.phase * 2)) * 0.028 * anim.move : Math.sin(performance.now() * 0.0016 + anim.phase) * 0.006;
    const hop = cheer > 0.02 ? Math.abs(Math.sin(cheer * Math.PI * 3)) * 0.08 * cheer : 0;
    body.position.y = bob + hop;
    // idle breathing + talking head nod
    torso.scale.y = 1 + Math.sin(performance.now() * 0.0021 + anim.phase) * 0.008;
    head.rotation.x = anim.talk * (Math.sin(performance.now() * 0.008) * 0.06) + (anim.angry > 0.05 ? 0.06 : 0);
    head.rotation.y = anim.angry > 0.05 ? Math.sin(performance.now() * 0.014) * 0.14 : anim.talk * Math.sin(performance.now() * 0.004) * 0.05;
    armL.rotation.z = -0.06 - (cheer > 0.02 ? 0.28 * cheer : 0);
    armR.rotation.z = 0.06 + (cheer > 0.02 ? 0.28 * cheer : 0);
    mouth.scale.y = 1 + anim.talk * (0.5 + 0.5 * Math.max(0, Math.sin(performance.now() * 0.017)));
    blob.scale.setScalar(1);
  }

  // set initial pose immediately
  animate(0.016, {});
  return {
    group: root,
    parts: { body, head, armL, armR, legL: root.userData.legL, legR: root.userData.legR, mouth, hit },
    animate,
    preset: look,
  };
}
