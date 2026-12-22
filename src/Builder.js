import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CELL_SIZE } from './Streamer.js';

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

export function plotMatrix(x, z, rot = 0) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, 0, z),
    new THREE.Quaternion().setFromAxisAngle(Y_AXIS, rot),
    new THREE.Vector3(1, 1, 1)
  );
}

export function localPoint(parent, lx, ly, lz) {
  return new THREE.Vector3(lx, ly, lz).applyMatrix4(parent);
}

/** Scale the six faces of a BoxGeometry so a texture repeats at roughly `uv` metres. */
function scaleBoxUV(geo, w, h, d, uv) {
  const attr = geo.attributes.uv;
  const dims = [
    [d, h], [d, h],
    [w, d], [w, d],
    [w, h], [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      attr.setXY(idx, (attr.getX(idx) * dims[f][0]) / uv, (attr.getY(idx) * dims[f][1]) / uv);
    }
  }
}

/**
 * Collects transformed geometries per material bucket and merges each bucket into
 * one static mesh. This keeps the colony to a small number of draw calls.
 */
export class Builder {
  constructor(cellSize = CELL_SIZE) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  push(key, geometry, color = 0xffffff, opts = {}, parent = null) {
    _color.set(color);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    _pos.set(opts.x || 0, opts.y || 0, opts.z || 0);
    _euler.set(opts.rx || 0, opts.ry || 0, opts.rz || 0, 'XYZ');
    _quat.setFromEuler(_euler);
    _scale.set(opts.sx ?? 1, opts.sy ?? 1, opts.sz ?? 1);
    const m = new THREE.Matrix4().compose(_pos, _quat, _scale);
    if (parent) m.premultiply(parent);
    geometry.applyMatrix4(m);

    // Sort every piece into a world grid cell so the chunks can stream in and out.
    geometry.computeBoundingBox();
    geometry.boundingBox.getCenter(_pos);
    const cx = Math.floor(_pos.x / this.cellSize);
    const cz = Math.floor(_pos.z / this.cellSize);
    const ck = `${cx}|${cz}`;
    let cell = this.cells.get(ck);
    if (!cell) {
      cell = { cx, cz, x: (cx + 0.5) * this.cellSize, z: (cz + 0.5) * this.cellSize, geoms: [] };
      this.cells.set(ck, cell);
    }
    cell.geoms.push({ key, geometry });
  }

  box(key, w, h, d, opts = {}, parent = null) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (opts.uv) scaleBoxUV(g, w, h, d, opts.uv);
    this.push(key, g, opts.color ?? 0xffffff, opts, parent);
  }

  cyl(key, rTop, rBottom, h, segments = 10, opts = {}, parent = null) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, segments, 1, !!opts.openEnded);
    if (opts.uv) {
      const attr = g.attributes.uv;
      const circ = Math.PI * (rTop + rBottom);
      for (let i = 0; i < attr.count; i++) {
        attr.setXY(i, (attr.getX(i) * circ) / opts.uv, (attr.getY(i) * h) / opts.uv);
      }
    }
    this.push(key, g, opts.color ?? 0xffffff, opts, parent);
  }

  cone(key, radius, h, segments = 10, opts = {}, parent = null) {
    const g = new THREE.ConeGeometry(radius, h, segments, 1, !!opts.openEnded);
    this.push(key, g, opts.color ?? 0xffffff, opts, parent);
  }

  sphere(key, radius, widthSeg = 14, heightSeg = 10, opts = {}, parent = null) {
    const g = new THREE.SphereGeometry(
      radius, widthSeg, heightSeg,
      opts.phiStart ?? 0, opts.phiLength ?? Math.PI * 2,
      opts.thetaStart ?? 0, opts.thetaLength ?? Math.PI
    );
    this.push(key, g, opts.color ?? 0xffffff, opts, parent);
  }

  torus(key, radius, tube, radialSeg = 6, tubularSeg = 16, opts = {}, parent = null) {
    const g = new THREE.TorusGeometry(radius, tube, radialSeg, tubularSeg, opts.arc ?? Math.PI * 2);
    this.push(key, g, opts.color ?? 0xffffff, opts, parent);
  }

  /**
   * Registers one streamable chunk per grid cell. Geometry is merged lazily the
   * first time the player comes close, and its GPU buffers are released when the
   * player leaves. Returns the number of chunks.
   */
  buildStreamed(scene, materials, castExcept = [], streamer) {
    const noShadow = new Set(['glass', 'lamp', 'dirt', 'field', 'hills', 'asphalt', 'paint', 'pavers', ...castExcept]);
    const noReceive = new Set(['lamp', 'glass']);
    const halfDiag = Math.SQRT1_2 * this.cellSize;
    for (const cell of this.cells.values()) {
      const raw = cell.geoms;
      let built = null;
      streamer.add({
        x: cell.x,
        z: cell.z,
        r: halfDiag,
        load() {
          if (built) {
            for (const m of built) scene.add(m);
            return;
          }
          built = [];
          const byKey = new Map();
          for (const g of raw) {
            let list = byKey.get(g.key);
            if (!list) {
              list = [];
              byKey.set(g.key, list);
            }
            list.push(g.geometry);
          }
          raw.length = 0;
          for (const [key, geoms] of byKey) {
            const material = materials[key];
            if (!material) {
              console.warn('[builder] no material for bucket', key);
              continue;
            }
            const merged = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
            if (!merged) {
              console.warn('[builder] could not merge bucket', key);
              continue;
            }
            if (geoms.length > 1) geoms.forEach((g) => g.dispose());
            merged.computeBoundingSphere();
            const mesh = new THREE.Mesh(merged, material);
            mesh.name = `world-${key}`;
            mesh.castShadow = !noShadow.has(key);
            mesh.receiveShadow = !noReceive.has(key);
            mesh.matrixAutoUpdate = false;
            mesh.updateMatrix();
            scene.add(mesh);
            built.push(mesh);
          }
          byKey.clear();
        },
        unload() {
          if (!built) return;
          for (const m of built) {
            if (m.parent) m.parent.remove(m);
            m.geometry.dispose();
          }
        },
      });
    }
    return this.cells.size;
  }
}

export function createMaterials(textures, { low = false } = {}) {
  // Phones skip the normal and roughness maps: the colour scan still gives the
  // surface detail, and the lighting shader gets much cheaper per pixel.
  const pbr = (key, extra = {}) => {
    const t = textures[key];
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: t?.map || null,
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0.45,
      ...extra,
    });
    if (!low) {
      mat.normalMap = t?.normalMap || null;
      mat.roughnessMap = t?.arm || null;
    } else {
      delete mat.normalScale;
    }
    return mat;
  };
  return {
    asphalt: pbr('asphalt', { roughness: 0.96, envMapIntensity: 0.35 }),
    plaster: pbr('plaster', { normalScale: new THREE.Vector2(0.8, 0.8), envMapIntensity: 0.35 }),
    plasterWhite: pbr('plasterWhite', { normalScale: new THREE.Vector2(0.75, 0.75), envMapIntensity: 0.35 }),
    brick: pbr('brick', { normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 0.3 }),
    pavers: pbr('pavers', { normalScale: new THREE.Vector2(1.0, 1.0), envMapIntensity: 0.35 }),
    concrete: pbr('concrete', { normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.35 }),
    roof: pbr('roof', { normalScale: new THREE.Vector2(0.8, 0.8), envMapIntensity: 0.3 }),
    dirt: pbr('dirt', { normalScale: new THREE.Vector2(1.0, 1.0), envMapIntensity: 0.25 }),
    field: pbr('field', { normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.25 }),
    wood: pbr('wood', { normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: 0.35 }),
    shutter: pbr('shutter', { normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.8, metalness: 0.25, envMapIntensity: 0.7 }),
    corrugated: pbr('corrugated', { normalScale: new THREE.Vector2(1.2, 1.2), metalness: 0.35, roughness: 0.8, envMapIntensity: 0.8 }),
    tiles: pbr('tiles', { normalScale: new THREE.Vector2(0.8, 0.8), envMapIntensity: 0.5 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.65, envMapIntensity: 1.0 }),
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05, envMapIntensity: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.8 }),
    rubber: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, envMapIntensity: 0.3 }),
    solidDark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.3 }),
    lamp: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xfff3d6, emissive: 0xffc56b, emissiveIntensity: 0.9, roughness: 0.4 }),
    hills: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
  };
}
