import * as THREE from 'three';
import { Builder } from './Builder.js';

/**
 * Enterable interiors: the player's home and the Jamia Masjid prayer hall.
 * They are built far from the city (x ≈ 500-560, z ≈ 600) so the city chunks
 * stream out while the player is indoors, and are reached through door
 * triggers that teleport the player in and out.
 */
export const HOME_IN = { x: 500, z: 600 };
export const MASJID_IN = { x: 560, z: 600 };
const HOME_DOOR = { x: 500, z: 595.15 };
const MASJID_DOOR = { x: 560, z: 592.0 };

function makeLabel(text, { w = 512, h = 128, bg = '#143d2b', fg = '#f5e6bf', size = 54, font = 'system-ui, sans-serif' } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px ${font}`;
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.05, emissive: 0x222222, emissiveMap: tex, emissiveIntensity: 0.35 });
  return mat;
}

function addWallCol(colliders, cx, cz, w, d, h = 3.2) {
  colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h, type: 'wall' });
}

export function buildInteriors(scene, materials, streamer, colliders) {
  const b = new Builder();

  // -------------------------------------------------------------------------
  // HOME: a 12 m x 9.6 m family room on Burns Road
  // -------------------------------------------------------------------------
  {
    const cx = HOME_IN.x;
    const cz = HOME_IN.z;
    const W = 12.4;
    const D = 9.8;
    const wallH = 3.25;
    const th = 0.3;
    const x0 = cx - W / 2;
    const x1 = cx + W / 2;
    const z0 = cz - D / 2;
    const z1 = cz + D / 2;

    b.box('tiles', W, 0.12, D, { x: cx, y: 0.06, z: cz, uv: 2.2, color: 0xe3d3b8 });
    // rug in the middle
    b.box('pavers', 3.6, 0.03, 2.4, { x: cx - 0.4, y: 0.14, z: cz + 0.5, uv: 1.2, color: 0xa1403a });
    b.box('pavers', 3.0, 0.035, 1.8, { x: cx - 0.4, y: 0.145, z: cz + 0.5, uv: 1.2, color: 0xe0b56e });

    const wallCol = 0xf0e7d6;
    const trim = 0xd7c9b2;
    // walls: north, east, west, south with a door gap (1.6 m) at x = cx
    b.box('plasterWhite', W, wallH, th, { x: cx, y: wallH / 2, z: z1 + th / 2, uv: 2.3, color: wallCol });
    b.box('plasterWhite', th, wallH, D + th * 2, { x: x1 + th / 2, y: wallH / 2, z: cz, uv: 2.3, color: wallCol });
    b.box('plasterWhite', th, wallH, D + th * 2, { x: x0 - th / 2, y: wallH / 2, z: cz, uv: 2.3, color: wallCol });
    const gapHalf = 0.85;
    const segW = (W - gapHalf * 2) / 2;
    for (const sx of [-1, 1]) {
      b.box('plasterWhite', segW, wallH, th, { x: cx + sx * (gapHalf + segW / 2), y: wallH / 2, z: z0 - th / 2, uv: 2.3, color: wallCol });
      addWallCol(colliders, cx + sx * (gapHalf + segW / 2), z0 - th / 2, segW, th, wallH);
    }
    // lintel over the door
    b.box('plasterWhite', gapHalf * 2, wallH - 2.3, th, { x: cx, y: 2.3 + (wallH - 2.3) / 2, z: z0 - th / 2, uv: 2.3, color: wallCol });
    // invisible stop across the doorway: the only way out is the EXIT button,
    // so the player can never walk out of the room into the empty void.
    addWallCol(colliders, cx, z0 - th / 2, gapHalf * 2, th, wallH);
    addWallCol(colliders, cx, z1 + th / 2, W + th * 2, th, wallH);
    addWallCol(colliders, x1 + th / 2, cz, th, D + th * 2, wallH);
    addWallCol(colliders, x0 - th / 2, cz, th, D + th * 2, wallH);
    // door frame
    for (const sx of [-1, 1]) b.box('wood', 0.16, 2.32, th + 0.12, { x: cx + sx * (gapHalf + 0.02), y: 1.16, z: z0 - th / 2, uv: 1.0, color: 0x5a3c26 });
    b.box('wood', gapHalf * 2 + 0.32, 0.16, th + 0.12, { x: cx, y: 2.34, z: z0 - th / 2, uv: 1.0, color: 0x5a3c26 });
    // skirting boards
    b.box('paint', W - 0.3, 0.16, 0.05, { x: cx, y: 0.2, z: z1 - 0.03, color: trim });
    b.box('paint', 0.05, 0.16, D - 0.3, { x: x1 - 0.03, y: 0.2, z: cz, color: trim });
    b.box('paint', 0.05, 0.16, D - 0.3, { x: x0 + 0.03, y: 0.2, z: cz, color: trim });
    // ceiling and beams
    b.box('plaster', W + 0.6, 0.2, D + 0.6, { x: cx, y: wallH + 0.1, z: cz, uv: 2.6, color: 0xe9e1d1 });
    for (const bz of [-3.2, 0, 3.2]) b.box('concrete', W, 0.22, 0.28, { x: cx, y: wallH - 0.12, z: cz + bz, uv: 1.8, color: 0xd6ccba });

    // charpai / bed along the west side
    const bedX = x0 + 1.35;
    const bedZ = z1 - 1.35;
    for (const [ox, oz] of [[-0.95, -0.68], [0.95, -0.68], [-0.95, 0.68], [0.95, 0.68]]) {
      b.box('wood', 0.1, 0.42, 0.1, { x: bedX + ox, y: 0.21, z: bedZ + oz, uv: 0.8, color: 0x6f4d2e });
    }
    b.box('wood', 2.1, 0.12, 1.56, { x: bedX, y: 0.46, z: bedZ, uv: 1.2, color: 0x8a623c });
    b.box('paint', 1.95, 0.16, 1.4, { x: bedX, y: 0.58, z: bedZ, color: 0xe9dfcc });
    b.box('paint', 1.85, 0.04, 1.3, { x: bedX, y: 0.67, z: bedZ, color: 0x9a3b34 });
    b.box('paint', 0.75, 0.14, 0.45, { x: bedX - 0.45, y: 0.72, z: bedZ - 0.35, color: 0xf4efe2 });
    b.box('paint', 0.75, 0.14, 0.45, { x: bedX + 0.45, y: 0.72, z: bedZ - 0.35, color: 0xf4efe2 });
    addWallCol(colliders, bedX, bedZ, 2.2, 1.65, 0.75);

    // sofa set along the north wall
    const soX = cx + 1.6;
    const soZ = z1 - 0.62;
    b.box('paint', 3.0, 0.45, 0.95, { x: soX, y: 0.34, z: soZ, color: 0x3f6272 });
    b.box('paint', 3.0, 0.7, 0.24, { x: soX, y: 0.78, z: soZ + 0.36, color: 0x35525f });
    for (const sx of [-1, 1]) b.box('paint', 0.24, 0.62, 0.95, { x: soX + sx * 1.38, y: 0.62, z: soZ, color: 0x35525f });
    for (const sx of [-1, 0, 1]) b.box('paint', 0.86, 0.14, 0.78, { x: soX + sx * 0.9, y: 0.63, z: soZ - 0.04, color: 0x4d7384 });
    addWallCol(colliders, soX, soZ, 3.1, 1.0, 1.1);

    // TV stand and TV on the east wall
    const tvX = x1 - 0.42;
    b.box('wood', 0.55, 0.55, 2.0, { x: tvX, y: 0.34, z: cz - 1.6, uv: 1.0, color: 0x5e432b });
    b.box('paint', 0.1, 0.9, 1.55, { x: tvX, y: 1.16, z: cz - 1.6, color: 0x14171a });
    b.box('glass', 0.02, 0.78, 1.42, { x: tvX - 0.062, y: 1.16, z: cz - 1.6, color: 0x1e3a55 });
    addWallCol(colliders, tvX, cz - 1.6, 0.6, 2.05, 1.5);

    // dining table and chairs in front of the TV
    const tbX = cx + 2.0;
    const tbZ = cz - 0.4;
    b.box('wood', 1.9, 0.09, 1.1, { x: tbX, y: 0.82, z: tbZ, uv: 1.2, color: 0x805a35 });
    for (const [ox, oz] of [[-0.82, -0.45], [0.82, -0.45], [-0.82, 0.45], [0.82, 0.45]]) {
      b.box('wood', 0.09, 0.78, 0.09, { x: tbX + ox, y: 0.39, z: tbZ + oz, uv: 0.8, color: 0x6a4829 });
    }
    // plate of fruit on the table
    b.cyl('paint', 0.3, 0.22, 0.07, 12, { x: tbX, y: 0.9, z: tbZ, color: 0xf3eee2 });
    for (const [ox, oz, col, rr] of [[-0.1, 0.04, 0xf2b632, 0.09], [0.09, 0.05, 0xc9382c, 0.085], [0.0, -0.08, 0xe8792b, 0.085]]) {
      b.sphere('paint', rr, 8, 6, { x: tbX + ox, y: 0.98, z: tbZ + oz, color: col });
    }
    for (const sx of [-1, 1]) {
      b.box('wood', 0.46, 0.06, 0.46, { x: tbX + sx * 1.32, y: 0.48, z: tbZ, uv: 0.9, color: 0x8f6a42 });
      b.box('wood', 0.46, 0.6, 0.07, { x: tbX + sx * 1.5, y: 0.78, z: tbZ, uv: 0.9, color: 0x8f6a42 });
      for (const oz of [-0.19, 0.19]) b.box('wood', 0.06, 0.48, 0.06, { x: tbX + sx * 1.32, y: 0.24, z: tbZ + oz, uv: 0.8, color: 0x6a4829 });
    }
    addWallCol(colliders, tbX, tbZ, 2.0, 1.2, 0.9);

    // kitchen counter along the south wall (east of the door)
    const kX = cx + 3.4;
    const kZ = z0 + 0.45;
    b.box('concrete', 3.2, 0.88, 0.62, { x: kX, y: 0.44, z: kZ, uv: 1.8, color: 0xd8d0c0 });
    b.box('paint', 3.3, 0.08, 0.7, { x: kX, y: 0.92, z: kZ, color: 0x3c4043 });
    b.box('paint', 0.7, 0.62, 0.6, { x: x0 + 0.6, y: 1.85, z: z0 + 0.42, color: 0xded6c5 }); // wall cabinets
    b.box('metal', 0.55, 0.08, 0.4, { x: kX - 0.7, y: 0.99, z: kZ, color: 0x2c2f31 }); // stove
    b.cyl('metal', 0.19, 0.17, 0.22, 12, { x: kX - 0.7, y: 1.08, z: kZ, color: 0x9a9da0 }); // pot
    b.cyl('metal', 0.2, 0.18, 0.04, 12, { x: kX - 0.7, y: 1.2, z: kZ, color: 0x7d8083 });
    b.box('metal', 0.5, 0.05, 0.34, { x: kX + 0.5, y: 0.98, z: kZ, color: 0xa8abae }); // sink
    addWallCol(colliders, kX, kZ, 3.25, 0.68, 1.0);

    // window on the west wall (bright panel) and wall clock
    b.box('paint', 0.06, 1.5, 1.7, { x: x0 + 0.05, y: 1.85, z: cz - 2.2, color: 0xe4d9c5 });
    b.box('glass', 0.04, 1.3, 1.5, { x: x0 + 0.085, y: 1.85, z: cz - 2.2, color: 0x9dc3d8 });
    b.box('metal', 0.05, 1.3, 0.05, { x: x0 + 0.11, y: 1.85, z: cz - 2.2, color: 0x4a4f52 });
    b.cyl('paint', 0.27, 0.27, 0.05, 16, { x: cx + 1.6, y: 2.35, z: z1 - 0.05, rx: Math.PI / 2, color: 0xf4efe2 });
    b.box('paint', 0.03, 0.2, 0.02, { x: cx + 1.6, y: 2.41, z: z1 - 0.09, color: 0x1c1c1c });
    b.box('paint', 0.14, 0.03, 0.02, { x: cx + 1.66, y: 2.35, z: z1 - 0.09, color: 0x1c1c1c });

    // ceiling fan (static blades) and lights
    b.cyl('metal', 0.035, 0.035, 0.5, 6, { x: cx - 0.2, y: wallH - 0.38, z: cz + 0.2, color: 0xc9c6bd });
    b.cyl('metal', 0.2, 0.22, 0.14, 12, { x: cx - 0.2, y: wallH - 0.66, z: cz + 0.2, color: 0x8d9194 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      b.box('metal', 1.1, 0.025, 0.15, { x: cx - 0.2 + Math.cos(a) * 0.58, y: wallH - 0.68, z: cz + 0.2 + Math.sin(a) * 0.58, ry: -a, color: 0x9ea2a5 });
    }
    b.box('lamp', 1.1, 0.07, 0.3, { x: cx - 3.2, y: wallH - 0.16, z: cz - 1.6, color: 0xfff0cd });
    b.box('lamp', 1.1, 0.07, 0.3, { x: cx + 2.8, y: wallH - 0.16, z: cz + 1.6, color: 0xfff0cd });

    // HOME board above the door inside
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), makeLabel('HOME', { bg: '#5a2c1d', fg: '#f7e3b8', size: 64 }));
    board.position.set(cx, 2.72, z0 + 0.02);
    scene.add(board);

    const light = new THREE.PointLight(0xffe2b8, 55, 17, 1.7);
    light.position.set(cx, 2.7, cz);
    scene.add(light);
  }

  // -------------------------------------------------------------------------
  // JAMIA MASJID prayer hall (20 m x 16 m), qibla wall to the west
  // -------------------------------------------------------------------------
  {
    const cx = MASJID_IN.x;
    const cz = MASJID_IN.z;
    const W = 20;
    const D = 16;
    const wallH = 4.5;
    const th = 0.35;
    const x0 = cx - W / 2;
    const x1 = cx + W / 2;
    const z0 = cz - D / 2;
    const z1 = cz + D / 2;

    // green carpet with prayer rows
    b.box('tiles', W, 0.12, D, { x: cx, y: 0.06, z: cz, uv: 2.4, color: 0x3d7a5c });
    for (const rx of [555.6, 558.2, 560.8, 563.4, 566.0]) {
      b.box('paint', 0.1, 0.02, D - 2.4, { x: rx, y: 0.135, z: cz, color: 0xe6d9a8 });
    }
    b.box('pavers', W - 2.4, 0.025, D - 2.4, { x: cx + 1.2, y: 0.13, z: cz, uv: 2.0, color: 0x4c8f6d });
    // striped row lines (individual prayer spaces)
    for (const rx of [556.9, 559.5, 562.1, 564.7]) {
      for (let i = 0; i < 7; i++) {
        b.box('paint', 0.06, 0.02, 1.2, { x: rx, y: 0.145, z: cz - 6.0 + i * 2.0, color: 0xdfd39f });
      }
    }

    const wallCol = 0xf2eee3;
    const trim = 0xd8cdb7;
    b.box('plasterWhite', W, wallH, th, { x: cx, y: wallH / 2, z: z1 + th / 2, uv: 2.4, color: wallCol });
    b.box('plasterWhite', W, wallH, th, { x: cx, y: wallH / 2, z: z0 - th / 2, uv: 2.4, color: wallCol });
    b.box('plasterWhite', th, wallH, D + th * 2, { x: x1 + th / 2, y: wallH / 2, z: cz, uv: 2.4, color: wallCol });
    // west qibla wall with mihrab niche in the middle
    b.box('plasterWhite', th, wallH, D + th * 2, { x: x0 - th / 2, y: wallH / 2, z: cz, uv: 2.4, color: wallCol });
    // mihrab: recessed arch (dark green with gold frame)
    b.box('paint', 0.12, 2.9, 2.0, { x: x0 + 0.06, y: 1.55, z: cz, color: 0x143d2b });
    b.cyl('paint', 1.0, 1.0, 0.12, 18, { x: x0 + 0.06, y: 3.0, z: cz, rz: Math.PI / 2, color: 0x143d2b });
    for (const sz of [-1, 1]) b.box('concrete', 0.2, 3.3, 0.22, { x: x0 + 0.14, y: 1.85, z: cz + sz * 1.15, uv: 1.2, color: trim });
    b.box('concrete', 0.2, 0.24, 2.7, { x: x0 + 0.14, y: 3.52, z: cz, uv: 1.2, color: trim });
    b.box('lamp', 0.06, 0.5, 0.5, { x: x0 + 0.16, y: 2.2, z: cz, color: 0xffe6b0 });
    // mimbar (steps) on the qibla wall, south of the mihrab
    for (let i = 0; i < 4; i++) {
      b.box('wood', 1.0, 0.28, 0.8, { x: x0 + 0.55 + i * 0.26, y: 0.14 + (3 - i) * 0.28, z: cz + 3.6, uv: 1.0, color: 0x6b4a2c });
    }
    b.box('wood', 0.2, 1.2, 0.8, { x: x0 + 0.5, y: 1.5, z: cz + 3.6, uv: 1.0, color: 0x5a3c26 });

    // ceiling with beams
    b.box('plaster', W + 0.8, 0.24, D + 0.8, { x: cx, y: wallH + 0.12, z: cz, uv: 2.8, color: 0xece6d8 });
    for (const bx of [554, 560, 566]) b.box('concrete', 0.34, 0.3, D, { x: bx, y: wallH - 0.15, z: cz, uv: 1.8, color: 0xd7cdba });

    // columns
    for (const px of [554.5, 560.0, 565.5]) {
      for (const pz of [cz - 5.2, cz + 5.2]) {
        b.box('concrete', 0.62, 0.3, 0.62, { x: px, y: 0.15, z: pz, uv: 1.4, color: trim });
        b.cyl('plasterWhite', 0.3, 0.34, wallH - 0.3, 12, { x: px, y: (wallH - 0.3) / 2 + 0.15, z: pz, uv: 2.0, color: wallCol });
        b.box('concrete', 0.7, 0.2, 0.7, { x: px, y: wallH - 0.1, z: pz, uv: 1.4, color: trim });
        addWallCol(colliders, px, pz, 0.7, 0.7, wallH);
      }
    }

    // walls colliders + south door gap at x = cx, 2.2 m wide
    const gapHalf = 1.1;
    const segW = (W - gapHalf * 2) / 2;
    for (const sx of [-1, 1]) {
      b.box('plasterWhite', segW, wallH, th, { x: cx + sx * (gapHalf + segW / 2), y: wallH / 2, z: z0 - th / 2, uv: 2.4, color: wallCol });
      addWallCol(colliders, cx + sx * (gapHalf + segW / 2), z0 - th / 2, segW, th, wallH);
    }
    b.box('plasterWhite', gapHalf * 2, wallH - 2.9, th, { x: cx, y: 2.9 + (wallH - 2.9) / 2, z: z0 - th / 2, uv: 2.4, color: wallCol });
    // invisible stop across the entrance: leave only through the EXIT button
    addWallCol(colliders, cx, z0 - th / 2, gapHalf * 2, th, wallH);
    addWallCol(colliders, cx, z1 + th / 2, W + th * 2, th, wallH);
    addWallCol(colliders, x1 + th / 2, cz, th, D + th * 2, wallH);
    addWallCol(colliders, x0 - th / 2, cz, th, D + th * 2, wallH);
    // entrance frame
    for (const sx of [-1, 1]) b.box('concrete', 0.22, 2.95, th + 0.16, { x: cx + sx * (gapHalf + 0.05), y: 1.47, z: z0 - th / 2, uv: 1.2, color: trim });
    b.box('concrete', gapHalf * 2 + 0.44, 0.24, th + 0.16, { x: cx, y: 2.98, z: z0 - th / 2, uv: 1.2, color: trim });

    // shoe rack beside the entrance
    b.box('wood', 2.2, 0.5, 0.45, { x: cx + 3.2, y: 0.25, z: z0 + 0.35, uv: 1.0, color: 0x7a5a38 });
    for (let i = 0; i < 6; i++) {
      b.box('paint', 0.26, 0.1, 0.36, { x: cx + 2.3 + i * 0.36, y: 0.56, z: z0 + 0.35, ry: (i % 2 ? 0.1 : -0.08), color: [0x2a2a2c, 0x6b4a2f, 0x3a3c40, 0x1f2124][i % 4] });
    }
    addWallCol(colliders, cx + 3.2, z0 + 0.35, 2.3, 0.5, 0.6);

    // wall boards: masjid name over the door, 99 names style panel on the south wall
    b.box('paint', 5.4, 1.05, 0.08, { x: cx, y: 3.75, z: z0 + 0.03, color: 0x103b2b });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.95), makeLabel('JAMIA MASJID', { bg: '#103b2b', fg: '#f0d79a', size: 58 }));
    board.position.set(cx, 3.75, z0 + 0.085);
    scene.add(board);
    for (const sz of [-4.6, 4.6]) {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), makeLabel('ALLAH \u2022 AKBAR', { bg: '#143d2b', fg: '#f0d79a', size: 42 }));
      side.position.set(x0 + 0.2, 2.8, cz + sz);
      side.rotation.y = Math.PI / 2;
      scene.add(side);
    }

    // hanging lamps and chandeliers
    for (const [lx, lz] of [[555.5, cz - 3.6], [555.5, cz + 3.6], [560.5, cz], [565.5, cz - 3.6], [565.5, cz + 3.6]]) {
      b.cyl('metal', 0.03, 0.03, 0.9, 6, { x: lx, y: wallH - 0.5, z: lz, color: 0x9c9890 });
      b.cyl('metal', 0.42, 0.3, 0.16, 12, { x: lx, y: wallH - 0.98, z: lz, color: 0xb08d4a });
      b.sphere('lamp', 0.17, 10, 7, { x: lx, y: wallH - 0.82, z: lz, color: 0xffedc4 });
    }
    const l1 = new THREE.PointLight(0xffe6bc, 75, 24, 1.55);
    l1.position.set(556.5, 3.6, cz);
    scene.add(l1);
    const l2 = new THREE.PointLight(0xffe6bc, 65, 22, 1.55);
    l2.position.set(565.5, 3.6, cz);
    scene.add(l2);
  }

  const chunks = b.buildStreamed(scene, materials, [], streamer);

  // Door triggers: city <-> interior
  const triggers = [
    {
      id: 'home-enter', x: -63.4, z: -35.0, r: 3.3, label: 'ENTER HOME',
      tx: 500, tz: 598.6, yaw: Math.PI, sound: 'door',
    },
    {
      id: 'home-exit', x: 500, z: 596.5, r: 1.55, label: 'EXIT HOME',
      tx: -61.7, tz: -35.0, yaw: -Math.PI / 2, sound: 'door',
    },
    {
      // the city masjid gate is open: walk into the courtyard and the hall door
      id: 'masjid-enter', x: -85.5, z: 24.6, r: 2.9, label: 'ENTER MASJID',
      tx: 560, tz: 595.8, yaw: Math.PI, sound: 'door',
    },
    {
      id: 'masjid-exit', x: 560, z: 593.6, r: 1.6, label: 'EXIT MASJID',
      tx: -81.8, tz: 29.6, yaw: 0, sound: 'door',
    },
  ];

  function nearestTrigger(px, pz, maxR = 99) {
    let best = null;
    let bd = maxR;
    for (const t of triggers) {
      const d = Math.hypot(px - t.x, pz - t.z);
      if (d <= bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }

  function locate(x, z) {
    if (x > HOME_IN.x - 6.6 && x < HOME_IN.x + 6.6 && z > HOME_IN.z - 5.3 && z < HOME_IN.z + 5.3) return 'Home \u2014 Burns Road';
    if (x > MASJID_IN.x - 10.4 && x < MASJID_IN.x + 10.4 && z > MASJID_IN.z - 8.4 && z < MASJID_IN.z + 8.4) return 'Jamia Masjid \u2014 Prayer Hall';
    return null;
  }

  return { triggers, nearestTrigger, locate, chunks, HOME_IN, MASJID_IN, HOME_DOOR, MASJID_DOOR };
}
