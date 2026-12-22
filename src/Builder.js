import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
  constructor() {
    this.buckets = new Map();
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

    let list = this.buckets.get(key);
    if (!list) {
      list = [];
      this.buckets.set(key, list);
    }
    list.push(geometry);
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

  build(scene, materials, castExcept = []) {
    const noShadow = new Set(['glass', 'lamp', 'dirt', 'field', 'hills', ...castExcept]);
    const meshes = {};
    for (const [key, geoms] of this.buckets) {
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
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = `world-${key}`;
      mesh.castShadow = !noShadow.has(key);
      mesh.receiveShadow = key !== 'lamp' && key !== 'glass';
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      scene.add(mesh);
      meshes[key] = mesh;
      if (geoms.length > 1) geoms.forEach((g) => g.dispose());
    }
    return meshes;
  }
}

export function createMaterials(textures) {
  const std = (params) => new THREE.MeshStandardMaterial({ vertexColors: true, ...params });
  return {
    plaster: std({ map: textures.plaster, roughness: 0.94, metalness: 0 }),
    brick: std({ map: textures.brick, roughness: 0.92, metalness: 0 }),
    concrete: std({ map: textures.concrete, roughness: 0.95, metalness: 0 }),
    roof: std({ map: textures.roof, roughness: 0.9, metalness: 0 }),
    asphalt: std({ map: textures.asphalt, roughness: 0.97, metalness: 0 }),
    dirt: std({ map: textures.dirt, roughness: 1, metalness: 0 }),
    field: std({ map: textures.field, roughness: 1, metalness: 0 }),
    wood: std({ map: textures.wood, roughness: 0.88, metalness: 0 }),
    metal: std({ roughness: 0.46, metalness: 0.55 }),
    paint: std({ roughness: 0.64, metalness: 0 }),
    glass: std({ roughness: 0.14, metalness: 0.6 }),
    rubber: std({ roughness: 0.96, metalness: 0 }),
    lamp: std({ color: 0xfff3d6, emissive: 0xffc56b, emissiveIntensity: 1.3, roughness: 0.4 }),
    hills: std({ roughness: 1, metalness: 0 }),
  };
}
