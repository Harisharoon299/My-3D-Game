import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Traffic and driving.
 *  - Traffic: cars, rickshaws and bikes drive along the Karachi road graph,
 *    keep to the left (Pakistan rule), slow for the player and turn at junctions.
 *  - Driving: the player can enter any parked car, rickshaw, motorcycle or moped
 *    (DRIVE button / F), steer with the joystick or WASD, and exit again (EXIT / F).
 */
const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;

const TRAFFIC_KINDS = [
  { type: 'sedan', tint: 0xf2f2ef, desat: 0.9, bright: 1.22, speed: 12.5, len: 4.5 },
  { type: 'hatchback', tint: 0xa9b6bd, desat: 0.9, bright: 1.2, speed: 11.5, len: 3.9 },
  { type: 'sedan', tint: 0x3e5876, desat: 0.86, bright: 1.25, speed: 12.5, len: 4.5 },
  { type: 'suv', tint: 0x4d5560, desat: 0.88, bright: 1.2, speed: 12, len: 4.9 },
  { type: 'pickup', tint: 0xe9e7e0, desat: 0.9, bright: 1.24, speed: 11, len: 5.0 },
  { type: 'tuktuk', tint: 0xe0aa2c, desat: 0.35, bright: 0.95, speed: 7, len: 2.8 },
  { type: 'motorcycle', tint: 0x8f2b25, desat: 0.6, bright: 1.05, speed: 15, len: 2.1, bike: true },
  { type: 'moped', tint: 0x3a3d40, desat: 0.6, bright: 0.95, speed: 11, len: 1.8, bike: true },
];

const DRIVE_SPECS = {
  sedan: { max: 21, rev: 6, accel: 10, brake: 24, turn: 2.0, radius: 1.3, bike: false, cam: 2.8 },
  hatchback: { max: 20, rev: 6, accel: 10, brake: 24, turn: 2.15, radius: 1.2, bike: false, cam: 2.6 },
  suv: { max: 20, rev: 6, accel: 9.5, brake: 24, turn: 1.9, radius: 1.4, bike: false, cam: 3.0 },
  pickup: { max: 19, rev: 6, accel: 9, brake: 23, turn: 1.85, radius: 1.45, bike: false, cam: 3.1 },
  tuktuk: { max: 13, rev: 4, accel: 6.5, brake: 18, turn: 2.5, radius: 0.95, bike: false, cam: 2.2 },
  motorcycle: { max: 25, rev: 3, accel: 12.5, brake: 26, turn: 2.8, radius: 0.55, bike: true, cam: 1.5 },
  moped: { max: 19, rev: 3, accel: 9.5, brake: 24, turn: 2.9, radius: 0.5, bike: true, cam: 1.4 },
};

// --- Cheap low-poly drivers for traffic vehicles (one mesh, vertex colours) ---
const DRIVER_SHIRTS = [0xd9d4c8, 0x3f7fc4, 0xc4574b, 0xe0b23c, 0x4d9a6b, 0x7a5aa6];
const DRIVER_SKINS = [0xc68e63, 0xb97b52, 0xa96f48, 0x8d5a3a, 0xdcae86];
const DRIVER_HAIR = 0x1b1917;
const DRIVER_BOTTOM = 0x33404f;

function paintGeo(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (geo.index) geo.dispose();
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color(hex);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function limbGeo(a, b, r, hex) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const g = new THREE.CylinderGeometry(r, r * 0.9, d.length(), 6, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return paintGeo(g, hex);
}

/** Driver / rider figure facing +Z, origin at the hips. Kept very light (about 500 triangles). */
function buildDriverGeometry(bike, variant) {
  const shirt = DRIVER_SHIRTS[variant % DRIVER_SHIRTS.length];
  const skin = DRIVER_SKINS[(variant * 3 + 1) % DRIVER_SKINS.length];
  const parts = [];
  const add = (g, hex) => parts.push(paintGeo(g, hex));
  if (bike) {
    add(new THREE.CylinderGeometry(0.155, 0.17, 0.5, 7).rotateX(0.2).translate(0, 0.26, 0.04), shirt);
    add(new THREE.SphereGeometry(0.108, 9, 7).translate(0, 0.61, 0.12), skin);
    add(new THREE.SphereGeometry(0.115, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(0, 0.635, 0.1), DRIVER_HAIR);
    add(limbGeo([0.185, 0.42, 0.06], [0.21, 0.25, 0.34], 0.05, shirt));
    add(limbGeo([0.21, 0.25, 0.34], [0.205, 0.17, 0.56], 0.045, skin));
    add(limbGeo([-0.185, 0.42, 0.06], [-0.21, 0.25, 0.34], 0.05, shirt));
    add(limbGeo([-0.21, 0.25, 0.34], [-0.205, 0.17, 0.56], 0.045, skin));
    add(limbGeo([0.1, -0.02, 0.0], [0.2, -0.2, 0.3], 0.075, DRIVER_BOTTOM));
    add(limbGeo([0.2, -0.2, 0.3], [0.22, -0.52, 0.16], 0.06, DRIVER_BOTTOM));
    add(limbGeo([-0.1, -0.02, 0.0], [-0.2, -0.2, 0.3], 0.075, DRIVER_BOTTOM));
    add(limbGeo([-0.2, -0.2, 0.3], [-0.22, -0.52, 0.16], 0.06, DRIVER_BOTTOM));
  } else {
    add(new THREE.CylinderGeometry(0.15, 0.17, 0.44, 7).translate(0, 0.2, 0), shirt);
    add(new THREE.SphereGeometry(0.105, 9, 7).translate(0, 0.52, 0.02), skin);
    add(new THREE.SphereGeometry(0.112, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(0, 0.54, 0.0), DRIVER_HAIR);
    add(limbGeo([0.185, 0.38, 0.02], [0.14, 0.24, 0.3], 0.05, shirt));
    add(limbGeo([-0.185, 0.38, 0.02], [-0.14, 0.24, 0.3], 0.05, shirt));
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeBoundingSphere();
  return merged;
}

function nodeKey(x, z) {
  return `${Math.round(x * 2)}|${Math.round(z * 2)}`;
}

/** Splits every road at its junctions into a drivable graph. */
export function buildRoadGraph(roads) {
  const nodes = new Map();
  const edges = [];
  const nodeAt = (x, z) => {
    const k = nodeKey(x, z);
    let n = nodes.get(k);
    if (!n) {
      n = { x, z, edges: [] };
      nodes.set(k, n);
    }
    return n;
  };
  const addEdge = (ax, az, bx, bz, width, main, name) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 4) return;
    const a = nodeAt(ax, az);
    const b = nodeAt(bx, bz);
    const e = { a, b, ax, az, bx, bz, len, ux: dx / len, uz: dz / len, width, main: !!main, name };
    edges.push(e);
    a.edges.push({ e, sign: 1 });
    b.edges.push({ e, sign: -1 });
  };
  for (const r of roads) {
    const dx = r.x2 - r.x1;
    const dz = r.z2 - r.z1;
    const h = Math.abs(dz) < 0.01 && Math.abs(dx) >= Math.abs(dz);
    const v = Math.abs(dx) < 0.01 && Math.abs(dz) > 0;
    if (!h && !v) {
      addEdge(r.x1, r.z1, r.x2, r.z2, r.width, r.main, r.name);
      continue;
    }
    const a0 = h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
    const a1 = h ? Math.max(r.x1, r.x2) : Math.max(r.z1, r.z2);
    const stops = [a0, a1];
    for (const s of roads) {
      if (s === r) continue;
      const sdx = s.x2 - s.x1;
      const sdz = s.z2 - s.z1;
      const sh = Math.abs(sdz) < 0.01 && Math.abs(sdx) >= Math.abs(sdz);
      const sv = Math.abs(sdx) < 0.01 && Math.abs(sdz) > 0;
      if (h && sv) {
        const x = s.x1;
        const zmin = Math.min(s.z1, s.z2) - s.width / 2;
        const zmax = Math.max(s.z1, s.z2) + s.width / 2;
        if (x > a0 + 1 && x < a1 - 1 && r.z1 > zmin - 1 && r.z1 < zmax + 1) stops.push(x);
      } else if (v && sh) {
        const z = s.z1;
        const xmin = Math.min(s.x1, s.x2) - s.width / 2;
        const xmax = Math.max(s.x1, s.x2) + s.width / 2;
        if (z > a0 + 1 && z < a1 - 1 && r.x1 > xmin - 1 && r.x1 < xmax + 1) stops.push(z);
      }
    }
    stops.sort((a, b) => a - b);
    let prev = stops[0];
    for (let i = 1; i < stops.length; i++) {
      const cur = stops[i];
      if (cur - prev < 4) continue;
      if (h) addEdge(prev, r.z1, cur, r.z1, r.width, r.main, r.name);
      else addEdge(r.x1, prev, r.x1, cur, r.width, r.main, r.name);
      prev = cur;
    }
  }
  return { nodes, edges };
}

function angleLerp(a, b, t) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

export class VehicleSystem {
  constructor({ scene, models, roads, colliders, audio, parked = [], onEvent = null }) {
    this.scene = scene;
    this.models = models;
    this.colliders = colliders;
    this.audio = audio;
    this.onEvent = onEvent;
    this.graph = buildRoadGraph(roads);
    this.parked = parked;
    this.driving = null;
    this.traffic = [];
    this.maxTraffic = 5;
    this.spawnTimer = 0;
    this.trafficEnabled = true;
    this.trafficVisible = 0;
    this.npcPositions = null;

    // one spotlight for the player's headlights at night
    this.headlight = new THREE.SpotLight(0xfff0d0, 0, 42, 0.62, 0.55, 1.25);
    this.headlight.position.set(0, -50, 0);
    this.headlightTarget = new THREE.Object3D();
    this.headlightTarget.position.set(0, -50, 0);
    scene.add(this.headlight);
    scene.add(this.headlightTarget);
    this.headlight.target = this.headlightTarget;

    // Low-poly drivers for traffic cars, rickshaws and bikes (so NPCs are seen
    // riding and driving, not empty vehicles).
    this.driverMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.driverGeos = { car: [], bike: [] };
    for (let i = 0; i < 4; i++) {
      this.driverGeos.car.push(buildDriverGeometry(false, i));
      this.driverGeos.bike.push(buildDriverGeometry(true, i));
    }
    for (let i = 0; i < 10; i++) this.traffic.push(this._makeSlot());
  }

  /** Adds a small visible driver / rider inside a traffic vehicle. */
  _addDriver(car) {
    const made = car.obj;
    if (!made || !made.group) return;
    if (car.driver) {
      made.group.remove(car.driver);
      car.driver = null;
    }
    const k = car.kind;
    if (!k) return;
    const bike = !!k.bike;
    const w = made.width || 1.7;
    const h = made.height || 1.45;
    const d = made.depth || 4.2;
    const variant = Math.floor(Math.random() * this.driverGeos[bike ? 'bike' : 'car'].length);
    const mesh = new THREE.Mesh(this.driverGeos[bike ? 'bike' : 'car'][variant], this.driverMat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    if (bike) {
      mesh.position.set(0, Math.max(0.52, h * 0.62), -d * 0.12);
    } else if (k.type === 'tuktuk') {
      mesh.position.set(0, Math.max(0.5, h * 0.34), d * 0.16);
    } else {
      // right-hand drive (Pakistan): driver sits on the right side (-X when facing +Z).
      // The head sits at the window band so the driver is seen in tall cars too.
      mesh.position.set(-w * 0.2, Math.max(0.4, h - 1.02), -d * 0.03);
    }
    made.group.add(mesh);
    car.driver = mesh;
  }

  _makeSlot() {
    const kind = TRAFFIC_KINDS[Math.floor(Math.random() * TRAFFIC_KINDS.length)];
    const made = this.models?.createVehicleGroup ? this.models.createVehicleGroup(kind) : null;
    if (!made) return { kind, obj: null, visible: false };
    made.kind = kind.type;
    made.group.visible = false;
    made.group.rotation.order = 'YXZ';
    this.scene.add(made.group);
    const slot = {
      kind,
      obj: made,
      visible: false,
      edge: null,
      dirSign: 1,
      s: 0,
      lane: 0,
      speed: 0,
      heading: 0,
      turnT: 0,
      hornCd: 4 + Math.random() * 10,
      onRoad: false,
      driver: null,
    };
    this._addDriver(slot);
    return slot;
  }

  setTrafficCount(n) {
    this.maxTraffic = Math.max(0, n | 0);
    if (this.maxTraffic === 0) {
      for (const c of this.traffic) if (c.visible) this._hideTraffic(c);
    }
  }

  _hideTraffic(car) {
    car.visible = false;
    car.onRoad = false;
    if (car.obj) car.obj.group.visible = false;
  }

  _placeOnEdge(car, edge, dirSign, s) {
    car.edge = edge;
    car.dirSign = dirSign;
    car.s = s;
    car.turnT = 1;
  }

  _spawnTraffic(car, px, pz, playerX, playerZ) {
    const edges = this.graph.edges;
    if (!edges.length) return false;
    for (let attempt = 0; attempt < 18; attempt++) {
      const e = edges[Math.floor(Math.random() * edges.length)];
      const mx = (e.ax + e.bx) / 2;
      const mz = (e.az + e.bz) / 2;
      const d = Math.hypot(mx - px, mz - pz);
      if (d < 30 || d > 105) continue;
      // keep some distance from the player and from other traffic
      let ok = true;
      for (const other of this.traffic) {
        if (other === car || !other.visible || !other.edge) continue;
        if (Math.hypot(other.x - mx, other.z - mz) < 14) { ok = false; break; }
      }
      if (!ok) continue;
      if (playerX !== undefined && Math.hypot(playerX - mx, playerZ - mz) < 9) continue;
      const dirSign = Math.random() < 0.5 ? 1 : -1;
      car.kind = TRAFFIC_KINDS[Math.floor(Math.random() * TRAFFIC_KINDS.length)];
      if (car.obj) {
        // rebuild only when the vehicle type changes
        if (car.obj.kind !== car.kind.type) this._rebuildSlot(car);
      }
      if (!car.obj) return false;
      const laneW = car.kind.bike ? 0.28 : 0.24;
      car.lane = Math.min(1.25, Math.max(0.55, e.width * laneW));
      this._placeOnEdge(car, e, dirSign, e.len * (0.2 + Math.random() * 0.6));
      car.speed = car.kind.speed * 0.8;
      const dx = e.ux * dirSign;
      const dz = e.uz * dirSign;
      car.heading = Math.atan2(dx, dz);
      car.x = (dirSign > 0 ? e.ax : e.bx) + dx * car.s + dz * car.lane;
      car.z = (dirSign > 0 ? e.az : e.bz) + dz * car.s - dx * car.lane;
      car.obj.group.position.set(car.x, 0.012, car.z);
      car.obj.group.rotation.y = car.heading;
      car.obj.group.visible = true;
      car.visible = true;
      car.onRoad = true;
      car.hornCd = 5 + Math.random() * 12;
      return true;
    }
    return false;
  }

  _rebuildSlot(car) {
    if (car.obj) {
      this.scene.remove(car.obj.group);
    }
    const made = this.models.createVehicleGroup(car.kind);
    if (!made) { car.obj = null; return; }
    made.kind = car.kind.type;
    made.group.visible = false;
    made.group.rotation.order = 'YXZ';
    this.scene.add(made.group);
    car.obj = made;
    car.driver = null;
    this._addDriver(car);
  }

  nearestParked(px, pz, maxR = 3.4) {
    let best = null;
    let bd = maxR;
    for (const p of this.parked) {
      if (!p.group || p === this.driving?.parked) continue;
      const d = Math.hypot(p.group.position.x - px, p.group.position.z - pz);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  enter(parked) {
    if (this.driving || !parked || !parked.group) return null;
    const spec = DRIVE_SPECS[parked.type] || DRIVE_SPECS.sedan;
    const g = parked.group;
    g.rotation.order = 'YXZ';
    this.driving = {
      parked,
      spec,
      type: parked.type,
      isBike: spec.bike,
      x: g.position.x,
      z: g.position.z,
      heading: g.rotation.y,
      speed: 0,
      steer: 0,
      collider: parked.collider,
      len: parked.depth || 4.4,
    };
    this.driving.parked.collider = this.driving.parked.collider || parked.collider;
    if (this.audio) this.audio.engineStart(spec.bike ? 'bike' : 'car');
    return this.driving;
  }

  setHeadlights(on) {
    if (!this.headlight) return;
    this.headlight.intensity = on && this.driving ? 850 : 0;
  }

  /** Moving vehicles (player bike/car + live traffic) for NPCs to step away from. */
  getThreats() {
    const out = [];
    const d = this.driving;
    if (d && Math.abs(d.speed) > 0.4) out.push({ x: d.x, z: d.z, speed: d.speed, r: d.spec.radius });
    for (const car of this.traffic) {
      if (!car.visible || !car.onRoad || car.speed < 0.6) continue;
      out.push({ x: car.x, z: car.z, speed: car.speed, r: car.kind.bike ? 0.4 : 1.0 });
    }
    return out;
  }

  drive(dt, { throttle = 0, steer = 0, brake = false, boost = false, px = 0, pz = 0 } = {}) {
    const d = this.driving;
    if (!d) return null;
    const spec = d.spec;
    const th = clamp(throttle, -1, 1);
    const maxSpeed = spec.max * (boost ? 1.12 : 1);
    const braking = !!brake;
    if (braking) {
      // BRAKE stops hard first; once the car is (almost) stopped it reverses.
      // Keep accelerating backwards until reverse top speed (do not brake the
      // reverse itself back to zero, or the car only crawls at ~0.5 m/s).
      if (d.speed > 0.5) d.speed = Math.max(0, d.speed - spec.brake * dt);
      else d.speed -= spec.accel * 0.62 * dt;
    } else {
      if (th > 0.02) d.speed += spec.accel * th * dt;
      else if (th < -0.02) d.speed += spec.accel * 0.75 * th * dt;
    }
    if (!braking) d.speed -= d.speed * (0.38 + Math.abs(d.speed) * 0.016) * dt;
    if (!braking && Math.abs(th) < 0.02 && Math.abs(d.speed) < 0.2) d.speed = 0;
    if (braking && d.speed > 0 && d.speed < 0.08) d.speed = 0;
    d.speed = clamp(d.speed, -spec.rev, maxSpeed);

    const sp = Math.abs(d.speed);
    // Quick, forgiving steering at low speed (PUBG-style); calmer at high speed.
    const steerGain = Math.min(1, 0.5 + sp / 1.6) * (1 - Math.min(0.42, sp / (spec.max * 2.6)));
    d.steer = damp(d.steer, steer, 9, dt);
    // steer +1 = right on screen (the camera sits behind the vehicle).
    // Even when the car is stopped against a wall it can still turn its wheels
    // while the driver holds the throttle, so it never gets stuck on the spot.
    const driveDir = sp > 0.3 ? Math.sign(d.speed) : th > 0.02 ? 1 : th < -0.02 ? -1 : 0;
    const turnFactor = sp > 0.3 ? 1 : 0.55;
    if (driveDir) d.heading -= d.steer * spec.turn * steerGain * turnFactor * driveDir * dt;

    const fx = Math.sin(d.heading);
    const fz = Math.cos(d.heading);
    let nx = d.x + fx * d.speed * dt;
    let nz = d.z + fz * d.speed * dt;

    // collide the vehicle body with buildings, walls and other parked vehicles
    const r = spec.radius;
    // If the vehicle is parked touching another collider (two bikes side by
    // side, a car close to a wall...), ignore colliders it already overlaps so
    // it can always drive away instead of being stuck on the spot.
    const overlaps = (c, x, z) => x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ;
    const blocked = (x, z) => {
      for (const c of this.colliders) {
        if (c === d.collider || c.minX > 300) continue;
        if (overlaps(c, d.x, d.z)) continue;
        if (overlaps(c, x, z)) return true;
      }
      // do not drive through moving traffic
      for (const car of this.traffic) {
        if (!car.visible || !car.onRoad) continue;
        const dx = car.x - x;
        const dz = car.z - z;
        const reach = r + (car.kind.bike ? 0.7 : 1.5);
        if (dx * dx + dz * dz < reach * reach) return true;
      }
      return false;
    };
    let hit = false;
    if (blocked(nx, nz)) {
      // Slide along the obstacle (glancing off a wall / kerb) instead of a
      // dead stop. This keeps the car moving in narrow Karachi lanes.
      const slideX = Math.abs(fx * d.speed) > 0.15 && !blocked(nx, d.z);
      const slideZ = Math.abs(fz * d.speed) > 0.15 && !blocked(d.x, nz);
      if (slideX) {
        nz = d.z;
        d.speed *= 0.95;
      } else if (slideZ) {
        nx = d.x;
        d.speed *= 0.95;
      } else {
        hit = true;
      }
    }
    if (hit) {
      d.speed = -d.speed * 0.22;
      nx = d.x;
      nz = d.z;
      if (this.onEvent && sp > 5) this.onEvent('crash');
    } else {
      // People on the road: ease off a little instead of stopping dead.
      const npc = this.npcPositions;
      if (npc && npc.length && sp > 2) {
        for (let i = 0; i < npc.length; i += 2) {
          const qx = npc[i] - nx;
          const qz = npc[i + 1] - nz;
          const ahead = qx * fx + qz * fz;
          const side = Math.abs(qx * fz - qz * fx);
          if (ahead > 0 && ahead < 1.8 + sp * 0.3 && side < 1.1) {
            d.speed *= 0.94;
            break;
          }
        }
      }
      // slow down if we would run into the player on foot right in front
      const pdx = px - nx;
      const pdz = pz - nz;
      const ahead = pdx * fx + pdz * fz;
      const side = Math.abs(pdx * fz - pdz * fx);
      if (ahead > 0 && ahead < 1.6 + sp * 0.35 && side < 1.1 && sp > 2) {
        d.speed *= 0.55;
      }
    }
    nx = clamp(nx, -126, 180);
    nz = clamp(nz, -240, 236);
    d.x = nx;
    d.z = nz;

    const g = d.parked.group;
    g.position.x = d.x;
    g.position.z = d.z;
    g.rotation.y = d.heading;
    g.rotation.z = d.isBike ? d.steer * 0.36 * Math.min(1, 0.25 + sp / 7) : 0;

    if (this.audio) this.audio.engineUpdate(d.speed, spec.max, Math.abs(th));
    if (this.headlight) {
      this.headlight.position.set(d.x + fx * (d.isBike ? 0.8 : 1.8), 0.95, d.z + fz * (d.isBike ? 0.8 : 1.8));
      this.headlightTarget.position.set(d.x + fx * 14, 0.1, d.z + fz * 14);
    }
    return d;
  }

  _syncParkedCollider(parked, x, z, rot) {
    const col = parked.collider;
    if (!col) return;
    const c = Math.abs(Math.cos(rot));
    const s = Math.abs(Math.sin(rot));
    const cw = c * parked.width + s * parked.depth;
    const cd = s * parked.width + c * parked.depth;
    col.minX = x - (cw + 0.25) / 2;
    col.maxX = x + (cw + 0.25) / 2;
    col.minZ = z - (cd + 0.25) / 2;
    col.maxZ = z + (cd + 0.25) / 2;
  }

  /** Leaves the vehicle. Returns the spot where the player should stand. */
  exit() {
    const d = this.driving;
    if (!d) return null;
    this.driving = null;
    if (this.audio) {
      this.audio.engineStop();
      this.audio.door();
    }
    this.setHeadlights(false);
    const g = d.parked.group;
    g.rotation.z = 0;
    d.parked.x = d.x;
    d.parked.z = d.z;
    d.parked.rot = d.heading;
    this._syncParkedCollider(d.parked, d.x, d.z, d.heading);

    const fx = Math.sin(d.heading);
    const fz = Math.cos(d.heading);
    const rx = Math.cos(d.heading);
    const rz = -Math.sin(d.heading);
    const dist = d.spec.radius + 1.0;
    const spots = [
      [d.x + rx * dist, d.z + rz * dist],
      [d.x - rx * dist, d.z - rz * dist],
      [d.x - fx * (d.len * 0.5 + 0.9), d.z - fz * (d.len * 0.5 + 0.9)],
    ];
    let spot = spots[0];
    for (const [sx, sz] of spots) {
      let free = true;
      for (const c of this.colliders) {
        if (c.minX > 300) continue;
        if (sx + 0.42 > c.minX && sx - 0.42 < c.maxX && sz + 0.42 > c.minZ && sz - 0.42 < c.maxZ) {
          free = false;
          break;
        }
      }
      if (free) { spot = [sx, sz]; break; }
    }
    return { x: spot[0], z: spot[1], heading: d.heading };
  }

  updateTraffic(dt, px, pz, playerIsDriving = false, playerX = px, playerZ = pz) {
    if (!this.models || !this.graph.edges.length) return;
    // hide far traffic
    for (const car of this.traffic) {
      if (!car.visible) continue;
      if (Math.hypot(car.x - px, car.z - pz) > 160) this._hideTraffic(car);
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.maxTraffic > 0) {
      this.spawnTimer = 0.7;
      let active = 0;
      for (const c of this.traffic) if (c.visible) active++;
      if (active < this.maxTraffic) {
        for (const car of this.traffic) {
          if (!car.visible) {
            this._spawnTraffic(car, px, pz, playerX, playerZ);
            break;
          }
        }
      }
    }

    let visible = 0;
    for (const car of this.traffic) {
      if (!car.visible || !car.onRoad || !car.obj) continue;
      visible++;
      const k = car.kind;
      const e = car.edge;
      const dirX = e.ux * car.dirSign;
      const dirZ = e.uz * car.dirSign;
      const lx = dirZ;
      const lz = -dirX;

      // target cruise speed
      let target = k.speed * (e.main ? 1.15 : 0.92);
      // slow for the player (on foot or driving) ahead in the lane
      const pdx = playerX - car.x;
      const pdz = playerZ - car.z;
      const pAhead = pdx * dirX + pdz * dirZ;
      const pSide = Math.abs(pdx * lx + pdz * lz);
      if (pAhead > 0.5 && pAhead < 6 + car.speed * 0.5 && pSide < 2.4) target = 0;
      // brake for people on the road ahead
      const npc = this.npcPositions;
      if (npc && npc.length) {
        for (let i = 0; i < npc.length; i += 2) {
          const qx = npc[i] - car.x;
          const qz = npc[i + 1] - car.z;
          const qAhead = qx * dirX + qz * dirZ;
          const qSide = Math.abs(qx * lx + qz * lz);
          if (qAhead > 0.5 && qAhead < 5 + car.speed * 0.45 && qSide < 1.9) {
            target = Math.min(target, 0);
            break;
          }
        }
      }
      // slow for the vehicle in front
      for (const other of this.traffic) {
        if (other === car || !other.visible || !other.onRoad) continue;
        const odx = other.x - car.x;
        const odz = other.z - car.z;
        const oAhead = odx * dirX + odz * dirZ;
        const oSide = Math.abs(odx * lx + odz * lz);
        if (oAhead > 0 && oAhead < 6 + k.len && oSide < 1.9) {
          target = Math.min(target, Math.max(0, other.speed * 0.85));
        }
      }
      const accel = target > car.speed ? 4.5 : 11;
      car.speed += clamp(target - car.speed, -accel * dt, accel * dt);
      car.s += car.speed * dt;

      // reached the junction at the end of the edge?
      if (car.s >= e.len) {
        car.s -= e.len;
        const node = car.dirSign > 0 ? e.b : e.a;
        const options = node.edges.filter((o) => o.e !== e || o.sign !== -car.dirSign);
        let pick = null;
        if (options.length) {
          // prefer going straight / the bigger road, sometimes turn
          const straight = options.filter((o) => {
            const ox = o.e.ux * o.sign;
            const oz = o.e.uz * o.sign;
            return ox * dirX + oz * dirZ > 0.7;
          });
          const pool = straight.length && Math.random() < 0.62 ? straight : options;
          pick = pool[Math.floor(Math.random() * pool.length)];
        }
        if (!pick) {
          // dead end: turn around
          pick = { e, sign: -car.dirSign };
          car.s = e.len - car.s;
        }
        this._placeOnEdge(car, pick.e, pick.sign, car.s);
      }

      // move along current edge in the left lane
      const e2 = car.edge;
      const d2x = e2.ux * car.dirSign;
      const d2z = e2.uz * car.dirSign;
      const l2x = d2z;
      const l2z = -d2x;
      const sx = car.dirSign > 0 ? e2.ax : e2.bx;
      const sz = car.dirSign > 0 ? e2.az : e2.bz;
      car.x = sx + d2x * car.s + l2x * car.lane;
      car.z = sz + d2z * car.s + l2z * car.lane;
      const targetHeading = Math.atan2(d2x, d2z);
      car.heading = angleLerp(car.heading, targetHeading, Math.min(1, dt * 6));
      car.obj.group.position.set(car.x, 0.012, car.z);
      car.obj.group.rotation.y = car.heading;
      car.obj.group.rotation.z = 0;

      // the odd horn in traffic near the player
      car.hornCd -= dt;
      const dist = Math.hypot(car.x - px, car.z - pz);
      if (car.hornCd <= 0) {
        car.hornCd = 9 + Math.random() * 16;
        if (dist < 24 && this.audio) this.audio.horn(0.28 + Math.random() * 0.2, dist / 26);
      }
    }
    this.trafficVisible = visible;
  }
}
