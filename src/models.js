import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MODEL_BASE = `${import.meta.env.BASE_URL}models/`;

function cleanGeometry(mesh) {
  const src = mesh.geometry;
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const name of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  g.morphAttributes = {};
  g.clearGroups();
  g.applyMatrix4(mesh.matrixWorld);
  return g;
}

/** Merge every mesh that shares a material, and normalise the model to ground-centre origin. */
function prepareModel(gltf) {
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat) return;
    const key = (mat.name || 'material').replace(/\.\d+$/, '');
    if (!groups.has(key)) groups.set(key, { material: mat, geoms: [] });
    groups.get(key).geoms.push(cleanGeometry(o));
  });
  const parts = [];
  const box = new THREE.Box3();
  for (const [name, grp] of groups) {
    const merged = grp.geoms.length === 1 ? grp.geoms[0] : mergeGeometries(grp.geoms, false);
    if (!merged) continue;
    merged.computeBoundingBox();
    box.union(merged.boundingBox);
    parts.push({ name, geometry: merged, source: grp.material });
  }
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  for (const p of parts) {
    p.geometry.translate(-center.x, -box.min.y, -center.z);
    p.geometry.computeBoundingSphere();
  }
  return { parts, size: [size.x, size.y, size.z] };
}

function makeCanvasTexture(srcMap, canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = srcMap.flipY;
  map.colorSpace = srcMap.colorSpace || THREE.SRGBColorSpace;
  map.wrapS = srcMap.wrapS;
  map.wrapT = srcMap.wrapT;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

/** Desaturate the pastel body scan so a realistic paint colour can be multiplied over it. */
function paintMaterial(src, { tint = 0xffffff, desat = 0.85, bright = 1.18 } = {}) {
  const m = src.clone();
  if (src.map && src.map.image) {
    try {
      const img = src.map.image;
      const w = img.width || 512;
      const h = img.height || 512;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        const lum = 0.3 * r + 0.59 * g + 0.11 * b;
        px[i] = Math.min(255, (lum + (r - lum) * (1 - desat)) * bright);
        px[i + 1] = Math.min(255, (lum + (g - lum) * (1 - desat)) * bright);
        px[i + 2] = Math.min(255, (lum + (b - lum) * (1 - desat)) * bright);
      }
      ctx.putImageData(data, 0, 0);
      m.map = makeCanvasTexture(src.map, c);
    } catch (err) {
      console.warn('[models] could not recolour body texture', err);
    }
  }
  m.color.set(tint);
  m.roughness = 0.42;
  m.metalness = 0.22;
  m.envMapIntensity = 1.1;
  m.needsUpdate = true;
  return m;
}

function finishMaterial(src, name, bodyOpts) {
  const m = src.clone();
  m.envMapIntensity = 0.9;
  if (/glass|window/i.test(name)) {
    // Light, see-through glass so the driver / rider can be seen inside.
    m.transparent = true;
    m.opacity = 0.14;
    m.color.set(0xb4d8e8);
    m.roughness = 0.04;
    m.metalness = 0.1;
    m.envMapIntensity = 0.45;
    m.depthWrite = false;
  } else if (/_body_pbr/i.test(name)) {
    return paintMaterial(src, bodyOpts);
  } else if (/_paint_/i.test(name)) {
    m.color.set(bodyOpts.tint || 0xffffff);
    m.roughness = Math.min(m.roughness ?? 0.5, 0.45);
    m.metalness = 0.18;
  } else if (/_tire_/i.test(name)) {
    m.roughness = 0.95;
    m.metalness = 0;
  } else if (/_rim_|_hubcap_|_metal_white_/i.test(name)) {
    m.metalness = Math.max(m.metalness || 0, 0.65);
    m.roughness = Math.min(m.roughness ?? 0.3, 0.32);
    m.envMapIntensity = 1.3;
  }
  m.needsUpdate = true;
  return m;
}

function contactBlobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(15,11,7,0.62)');
  g.addColorStop(0.6, 'rgba(15,11,7,0.3)');
  g.addColorStop(1, 'rgba(15,11,7,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class WorldModels {
  constructor(scene, loader = new GLTFLoader(), streamer = null) {
    this.scene = scene;
    this.loader = loader;
    this.streamer = streamer;
    this.models = {};
    this.poleMaterial = null;
    this.blobTex = contactBlobTexture();
  }

  async loadVehicleTypes(types) {
    await Promise.all(
      types.map(async (type) => {
        if (this.models[type]) return;
        try {
          const gltf = await this.loader.loadAsync(`${MODEL_BASE}${type}.glb`);
          this.models[type] = prepareModel(gltf);
        } catch (err) {
          console.warn('[models] could not load vehicle', type, err);
        }
      })
    );
  }

  async loadPowerPole() {
    try {
      const gltf = await this.loader.loadAsync(`${MODEL_BASE}power-pole.glb`);
      this.pole = prepareModel(gltf);
    } catch (err) {
      console.warn('[models] could not load power pole', err);
    }
  }

  /**
   * Builds a vehicle group from a prepared merged model without placing it in
   * the scene, so the same builder serves parked cars and moving traffic.
   */
  createVehicleGroup({ type, tint = 0xffffff, desat = 0.85, bright = 1.18, scale = 1 }) {
    const model = this.models[type];
    if (!model) return null;
    const group = new THREE.Group();
    group.name = `vehicle-${type}`;
    group.scale.setScalar(scale);
    const bodyOpts = { tint, desat, bright };
    for (const part of model.parts) {
      const mat = finishMaterial(part.source, part.name, bodyOpts);
      const mesh = new THREE.Mesh(part.geometry, mat);
      mesh.castShadow = !/glass|window/i.test(part.name);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    const [w, h, d] = model.size;
    return { group, width: w * scale, depth: d * scale, height: h * scale };
  }

  /** Adds a parked vehicle from a prepared merged model. */
  addVehicle({ type, x, z, rot = 0, tint = 0xffffff, desat = 0.85, bright = 1.18, scale = 1 }) {
    const model = this.models[type];
    if (!model) return null;
    const made = this.createVehicleGroup({ type, tint, desat, bright, scale });
    const group = made.group;
    group.position.set(x, 0.012, z);
    group.rotation.y = rot;
    this.scene.add(group);

    const w = made.width / scale;
    const h = made.height / scale;
    const d = made.depth / scale;
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 1.35 * scale, d * 1.18 * scale),
      new THREE.MeshBasicMaterial({ map: this.blobTex, transparent: true, depthWrite: false, opacity: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.rotation.z = -rot;
    blob.position.set(x, 0.058, z);
    blob.renderOrder = 1;
    this.scene.add(blob);

    if (this.streamer) {
      this.streamer.add({
        x, z, r: 3,
        load() { group.visible = true; blob.visible = true; },
        unload() { group.visible = false; blob.visible = false; },
      });
    }

    return { group, width: made.width, depth: made.depth, height: made.height };
  }

  addPowerPole(x, z, rot = 0, scale = 1) {
    if (!this.pole) return null;
    const group = new THREE.Group();
    group.name = 'power-pole';
    group.position.set(x, 0, z);
    group.rotation.y = rot;
    group.scale.setScalar(scale);
    for (const part of this.pole.parts) {
      const mat = part.source.clone();
      mat.envMapIntensity = 0.7;
      const mesh = new THREE.Mesh(part.geometry, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.scene.add(group);
    if (this.streamer) {
      this.streamer.add({
        x, z, r: 2,
        load() { group.visible = true; },
        unload() { group.visible = false; },
      });
    }
    return group;
  }
}
