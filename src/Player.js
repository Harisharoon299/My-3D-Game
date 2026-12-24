import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const damp = THREE.MathUtils.damp;

// Standing idle clip: a 48 s seamless loop sampled at 10 Hz. The first seconds
// are a calm straight stand (so he settles right after he stops), then the
// GTA-style AFK beats play: look around, scratch the head, set the shirt,
// look back over the shoulder.
const IDLE_DURATION = 48;
const IDLE_RATE = 10;
const W_IDLE = (Math.PI * 2) / IDLE_DURATION;

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const _dq = new THREE.Quaternion();

const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** Smooth 0 to 1 between times a and b. */
function ramp(t, a, b) {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
/** 1 inside a..b with soft edges, 0 outside. */
function span(t, a, b, fade = 0.5) {
  return ramp(t, a, a + fade) * (1 - ramp(t, b - fade, b));
}
/** Short bell-shaped pulse of length len starting at a. */
function pulse(t, a, len) {
  const x = (t - a) / len;
  return x > 0 && x < 1 ? Math.sin(Math.PI * x) ** 2 : 0;
}

/**
 * Procedural standing pose at time t. Every calm wave is a whole multiple of
 * the loop frequency, and every action fades in and out inside the loop, so
 * the clip repeats without a jump.
 */
function idlePose(t) {
  const w = W_IDLE;
  // Calm stand: slow weight shift from leg to leg, breathing, loose arms.
  const shift = Math.sin(t * w * 2) * 0.6 + Math.sin(t * w + 1.3) * 0.4;
  const shiftSlow = Math.sin(t * w * 2 + 0.5);
  const breath = Math.sin(t * w * 6);
  const sway = Math.sin(t * w * 2 + 2.0);

  // 7.0-11.5 s: look left, hold, look right, hold, back to centre.
  let glance = 0;
  glance += ramp(t, 7.0, 7.9) * 0.95;
  glance -= ramp(t, 8.8, 9.7) * 1.9;
  glance += ramp(t, 10.4, 11.4) * 0.95;
  // small glances in the calm parts
  const calmLook =
    (Math.sin(t * w * 3 + 0.7) * 0.6 + Math.sin(t * w * 5 + 2.1) * 0.4) *
    (0.5 + 0.5 * Math.sin(t * w * 2 + 0.4));

  // 30.0-34.8 s: twist the upper body and look back over the right shoulder.
  const back = ramp(t, 30.0, 31.2) * (1 - ramp(t, 33.4, 34.8));

  // 13.5-18.5 s: raise the right hand and scratch the head.
  const scratch = ramp(t, 13.5, 14.7) * (1 - ramp(t, 17.2, 18.5));
  const scratchOn = span(t, 14.6, 17.3, 0.4);

  // 21.5-26.5 s: both hands pull the shirt hem down twice.
  const clothes = ramp(t, 21.5, 22.8) * (1 - ramp(t, 25.2, 26.5));
  const pull = pulse(t, 22.8, 1.15) + pulse(t, 23.95, 1.15);

  const yaw = glance + back * 0.95 + calmLook * 0.24;
  const headTilt = scratch * 0.15 - back * 0.05;
  // positive pitch dips the chin (he looks down at his shirt and at the ground when scratching)
  const lookDown = scratch * 0.13 + clothes * 0.2 + back * 0.02;
  const twist = back * 0.3;
  const lean = clothes * 0.05 - pull * 0.03;

  return {
    rot: {
      Hips: [[AXIS_Y, shift * 0.035 + back * 0.08], [AXIS_Z, shiftSlow * 0.022], [AXIS_X, breath * 0.006 + lean * 0.4]],
      Spine02: [[AXIS_X, breath * 0.008 + lean * 0.3], [AXIS_Y, twist * 0.3]],
      Spine01: [[AXIS_X, breath * 0.012 + lean * 0.4], [AXIS_Y, twist * 0.35]],
      Spine: [[AXIS_X, -breath * 0.018 + lean * 0.5 + scratch * 0.03], [AXIS_Z, -shiftSlow * 0.015], [AXIS_Y, twist * 0.35]],
      neck: [[AXIS_Y, yaw * 0.28], [AXIS_X, lookDown * 0.45]],
      Head: [[AXIS_Y, yaw * 0.55], [AXIS_X, lookDown * 0.7], [AXIS_Z, shiftSlow * 0.02 + headTilt]],
      LeftShoulder: [[AXIS_X, breath * 0.01 + clothes * 0.06]],
      RightShoulder: [[AXIS_X, breath * 0.01 + scratch * 0.1 + clothes * 0.06]],
      LeftArm: [[AXIS_X, sway * 0.03 - shift * 0.025], [AXIS_Z, shift * 0.02 + 0.012]],
      RightArm: [[AXIS_X, -sway * 0.03 - shift * 0.025], [AXIS_Z, -shift * 0.02 - 0.012]],
      LeftForeArm: [[AXIS_X, sway * 0.025 + 0.05]],
      RightForeArm: [[AXIS_X, -sway * 0.025 + 0.05]],
      LeftHand: [[AXIS_X, sway * 0.03]],
      RightHand: [[AXIS_X, -sway * 0.03]],
      LeftUpLeg: [[AXIS_Z, shift * 0.014]],
      RightUpLeg: [[AXIS_Z, shift * 0.014]],
      LeftLeg: [[AXIS_X, Math.max(0, -shift) * 0.03]],
      RightLeg: [[AXIS_X, Math.max(0, shift) * 0.03]],
      LeftFoot: [[AXIS_X, Math.max(0, -shift) * -0.02]],
      RightFoot: [[AXIS_X, Math.max(0, shift) * -0.02]],
    },
    hips: [shift * 0.012, 0, 0],
    scratch,
    scratchOn,
    clothes,
    pull,
  };
}

/**
 * Realistic third-person character. Loads the rigged man (CC0, Grab3D) with
 * walk and run clips. The standing idle is a baked animation clip on the same
 * skeleton: a straight neutral stand (average of the walk cycle, legs under
 * the body) plus the procedural GTA-style idle and AFK actions. The two arms
 * are solved with a small two-bone IK for the head scratch and the shirt pull.
 */
export async function createPlayer(scene, loader = new GLTFLoader()) {
  const root = new THREE.Group();
  root.name = 'player';
  scene.add(root);

  const gltf = await loader.loadAsync('./models/player.glb');
  const model = gltf.scene;

  // Normalise height to 1.78 m and put the feet on the ground.
  const box = new THREE.Box3().setFromObject(model);
  const rawH = box.max.y - box.min.y;
  const scale = 1.78 / rawH;
  const wrapper = new THREE.Group();
  model.position.set(-((box.min.x + box.max.x) / 2) * scale, -box.min.y * scale, -((box.min.z + box.max.z) / 2) * scale);
  model.scale.setScalar(scale);
  wrapper.add(model);
  root.add(wrapper);

  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        m.envMapIntensity = 0.55;
        if (m.map) m.map.anisotropy = 4;
        m.needsUpdate = true;
      }
    }
  });

  const bones = {};
  model.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
  });
  const boneNames = Object.keys(bones);

  const mixer = new THREE.AnimationMixer(model);
  const walkClip = gltf.animations.find((a) => /walk/i.test(a.name)) || gltf.animations[0];
  const runClip = gltf.animations.find((a) => /run/i.test(a.name)) || walkClip;

  // Moving actions
  const walk = mixer.clipAction(walkClip);
  const run = mixer.clipAction(runClip);
  walk.play();
  run.play();
  run.setEffectiveWeight(0);

  // ---------------------------------------------------------------------------
  // Neutral stand: average the whole walk cycle so both legs sit under the body
  // and the arms hang relaxed (frame 0 of the walk is mid-stride).
  // ---------------------------------------------------------------------------
  const baseQ = {};
  const baseP = {};
  {
    const steps = 24;
    const dur = walkClip.duration;
    const acc = {};
    walk.setEffectiveWeight(1);
    run.setEffectiveWeight(0);
    for (let i = 0; i < steps; i++) {
      walk.time = (i / steps) * dur;
      mixer.update(0);
      for (const name of boneNames) {
        const b = bones[name];
        let a = acc[name];
        if (!a) a = acc[name] = { q: new THREE.Quaternion(0, 0, 0, 0), p: new THREE.Vector3(), first: b.quaternion.clone() };
        const s = a.first.dot(b.quaternion) < 0 ? -1 : 1;
        a.q.x += b.quaternion.x * s;
        a.q.y += b.quaternion.y * s;
        a.q.z += b.quaternion.z * s;
        a.q.w += b.quaternion.w * s;
        a.p.add(b.position);
      }
    }
    for (const name of boneNames) {
      const a = acc[name];
      baseQ[name] = a.q.normalize().clone();
      baseP[name] = a.p.multiplyScalar(1 / steps).clone();
    }
  }

  // Bake in the character's own space: root at the origin, facing +Z.
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  wrapper.rotation.set(0, 0, 0);

  function applyBase() {
    for (const name of boneNames) {
      bones[name].quaternion.copy(baseQ[name]);
      bones[name].position.copy(baseP[name]);
    }
  }

  // Lift the averaged body so the lowest toe sits where it does on a planted foot.
  applyBase();
  model.updateMatrixWorld(true);
  const _v = new THREE.Vector3();
  const toeY = (n) => bones[n].getWorldPosition(_v).y;
  const groundFix = 0.055 - Math.min(toeY('LeftToeBase'), toeY('RightToeBase'));

  // ---------------------------------------------------------------------------
  // Two-bone arm IK (wrist to target, elbow bent toward pole)
  // ---------------------------------------------------------------------------
  const _S = new THREE.Vector3();
  const _E = new THREE.Vector3();
  const _W = new THREE.Vector3();
  const _d = new THREE.Vector3();
  const _pole = new THREE.Vector3();
  const _elbow = new THREE.Vector3();
  const _uDir = new THREE.Vector3();
  const _fDir = new THREE.Vector3();
  const _cur = new THREE.Vector3();
  const _qDelta = new THREE.Quaternion();
  const _qParent = new THREE.Quaternion();
  const _qTarget = new THREE.Quaternion();

  function aimBone(bone, child, aimedDir, weight) {
    bone.getWorldPosition(_v);
    child.getWorldPosition(_cur).sub(_v).normalize();
    _qDelta.setFromUnitVectors(_cur, aimedDir);
    bone.getWorldQuaternion(_qTarget).premultiply(_qDelta);
    bone.parent.getWorldQuaternion(_qParent).invert();
    _qTarget.premultiply(_qParent);
    bone.quaternion.slerp(_qTarget, weight);
    model.updateMatrixWorld(true);
  }

  function solveArm(side, target, pole, weight) {
    if (weight <= 0.0001) return;
    const A = bones[side + 'Arm'];
    const F = bones[side + 'ForeArm'];
    const H = bones[side + 'Hand'];
    model.updateMatrixWorld(true);
    A.getWorldPosition(_S);
    F.getWorldPosition(_E);
    H.getWorldPosition(_W);
    const l1 = _S.distanceTo(_E);
    const l2 = _E.distanceTo(_W);
    _d.subVectors(target, _S);
    const dist = THREE.MathUtils.clamp(_d.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.01);
    _d.normalize();
    // elbow on the circle around the shoulder-wrist line, on the pole side
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    _pole.copy(pole).addScaledVector(_d, -pole.dot(_d));
    if (_pole.lengthSq() < 1e-6) _pole.set(0, -1, 0).addScaledVector(_d, _d.y);
    _pole.normalize();
    _elbow.copy(_S).addScaledVector(_d, a).addScaledVector(_pole, h);
    _uDir.subVectors(_elbow, _S).normalize();
    _fDir.copy(_S).addScaledVector(_d, dist).sub(_elbow).normalize();

    aimBone(A, F, _uDir, weight);
    aimBone(F, H, _fDir, weight);
  }

  // ---------------------------------------------------------------------------
  // Bake the standing idle clip sample by sample
  // ---------------------------------------------------------------------------
  const sampleCount = Math.round(IDLE_DURATION * IDLE_RATE) + 1;
  const times = new Float32Array(sampleCount);
  const trackDefs = [];
  for (const track of walkClip.tracks) {
    const dot = track.name.lastIndexOf('.');
    const nodeName = track.name.slice(0, dot);
    const prop = track.name.slice(dot + 1);
    if (!bones[nodeName]) continue;
    trackDefs.push({
      nodeName,
      prop,
      size: track.getValueSize(),
      name: track.name,
      values: null,
    });
  }
  for (const d of trackDefs) d.values = new Float32Array(sampleCount * d.size);

  const headPos = new THREE.Vector3();
  const hipsPos = new THREE.Vector3();
  const targetR = new THREE.Vector3();
  const targetL = new THREE.Vector3();
  const poleScratch = new THREE.Vector3(-1, -0.55, 0.15);
  const poleClothR = new THREE.Vector3(-0.9, 0.1, -0.45);
  const poleClothL = new THREE.Vector3(0.9, 0.1, -0.45);

  for (let i = 0; i < sampleCount; i++) {
    const t = Math.min(IDLE_DURATION, i / IDLE_RATE);
    times[i] = t;

    applyBase();
    const pose = idlePose(t);
    for (const name in pose.rot) {
      const b = bones[name];
      if (!b) continue;
      for (const [axis, angle] of pose.rot[name]) {
        _dq.setFromAxisAngle(axis, angle);
        b.quaternion.multiply(_dq);
      }
    }
    bones.Hips.position.x += pose.hips[0];
    bones.Hips.position.y += groundFix + pose.hips[1];
    bones.Hips.position.z += pose.hips[2];
    model.updateMatrixWorld(true);

    if (pose.scratch > 0.0001) {
      // right hand rubs the right side of the head (temple and hair) in a small circle
      bones.Head.getWorldPosition(headPos);
      const ph = t * Math.PI * 2 * 1.6;
      targetR.set(
        headPos.x - 0.155 + Math.sin(ph) * 0.022,
        headPos.y + 0.115 + Math.sin(ph * 2 + 0.6) * 0.02,
        headPos.z + 0.045 + Math.cos(ph) * 0.028
      );
      solveArm('Right', targetR, poleScratch, pose.scratch);
    }
    if (pose.clothes > 0.0001) {
      // both hands hold the shirt hem at the waist and tug it down
      bones.Hips.getWorldPosition(hipsPos);
      const hy = hipsPos.y + 0.045 - pose.pull * 0.085;
      const hz = hipsPos.z + 0.16 + pose.pull * 0.02;
      targetR.set(hipsPos.x - 0.15, hy, hz);
      targetL.set(hipsPos.x + 0.15, hy, hz);
      solveArm('Right', targetR, poleClothR, pose.clothes);
      solveArm('Left', targetL, poleClothL, pose.clothes);
    }

    for (const d of trackDefs) {
      const b = bones[d.nodeName];
      const o = i * d.size;
      if (d.prop === 'quaternion') {
        d.values[o] = b.quaternion.x;
        d.values[o + 1] = b.quaternion.y;
        d.values[o + 2] = b.quaternion.z;
        d.values[o + 3] = b.quaternion.w;
      } else if (d.prop === 'position') {
        d.values[o] = b.position.x;
        d.values[o + 1] = b.position.y;
        d.values[o + 2] = b.position.z;
      } else {
        d.values[o] = b.scale.x;
        d.values[o + 1] = b.scale.y;
        d.values[o + 2] = b.scale.z;
      }
    }
  }

  const idleTracks = trackDefs.map((d) =>
    d.prop === 'quaternion'
      ? new THREE.QuaternionKeyframeTrack(d.name, times, d.values)
      : new THREE.VectorKeyframeTrack(d.name, times, d.values)
  );
  const idleClip = new THREE.AnimationClip('StandingIdle', IDLE_DURATION, idleTracks);

  const idle = mixer.clipAction(idleClip);
  idle.play();
  idle.setEffectiveWeight(1);
  walk.setEffectiveWeight(0);
  idle.time = 0;
  mixer.update(0);

  // Straight standing pose (frame 0 of the baked idle) so NPCs built from this
  // character can share the same look and stand still without an animator.
  const standPose = {};
  for (const name of boneNames) {
    standPose[name] = { q: bones[name].quaternion.clone(), p: bones[name].position.clone() };
  }

  // Soft contact shadow under the feet.
  const blobTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(18,13,8,0.62)');
    g.addColorStop(0.55, 'rgba(18,13,8,0.28)');
    g.addColorStop(1, 'rgba(18,13,8,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.25),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.055;
  blob.renderOrder = 2;
  blob.name = 'player-contact-shadow';
  scene.add(blob);

  let moveBlend = 0;
  let runW = 0;
  let speedSmooth = 0;
  let airBlend = 0;
  let idleTime = 0;
  let wasIdle = false;

  // --- Riding / driving pose: keeps the character visible on bikes and in cars ---
  const _rideDir = new THREE.Vector3();
  const _yAxis = new THREE.Vector3(0, 1, 0);
  function poseLimb(parent, child, x, y, z, yaw) {
    const a = bones[parent];
    const b = bones[child];
    if (!a || !b) return;
    _rideDir.set(x, y, z).normalize().applyAxisAngle(_yAxis, yaw);
    aimBone(a, b, _rideDir, 1);
  }
  function ridingPose(ride) {
    const yaw = root.rotation.y;
    if (ride === 'bike') {
      // sitting on the seat, knees forward, hands on the handlebar
      poseLimb('LeftUpLeg', 'LeftLeg', 0.28, -0.62, 0.78, yaw);
      poseLimb('RightUpLeg', 'RightLeg', -0.28, -0.62, 0.78, yaw);
      poseLimb('LeftLeg', 'LeftFoot', 0.05, -1, -0.12, yaw);
      poseLimb('RightLeg', 'RightFoot', -0.05, -1, -0.12, yaw);
      poseLimb('LeftArm', 'LeftForeArm', 0.3, -0.5, 0.62, yaw);
      poseLimb('RightArm', 'RightForeArm', -0.3, -0.5, 0.62, yaw);
      poseLimb('LeftForeArm', 'LeftHand', -0.1, -0.08, 1, yaw);
      poseLimb('RightForeArm', 'RightHand', 0.1, -0.08, 1, yaw);
    } else {
      // seated in the car: thighs forward, shins down, hands on the steering wheel
      poseLimb('LeftUpLeg', 'LeftLeg', 0.1, -0.12, 1, yaw);
      poseLimb('RightUpLeg', 'RightLeg', -0.1, -0.12, 1, yaw);
      poseLimb('LeftLeg', 'LeftFoot', 0.03, -1, 0.28, yaw);
      poseLimb('RightLeg', 'RightFoot', -0.03, -1, 0.28, yaw);
      poseLimb('LeftArm', 'LeftForeArm', 0.18, -0.62, 0.78, yaw);
      poseLimb('RightArm', 'RightForeArm', -0.18, -0.62, 0.78, yaw);
      poseLimb('LeftForeArm', 'LeftHand', -0.4, 0.12, 0.9, yaw);
      poseLimb('RightForeArm', 'RightHand', 0.4, 0.12, 0.9, yaw);
    }
  }

  function update(dt, { x, y, z, facing, speed, running, grounded, vy, ride = null, steer = 0, rideY = null }) {
    root.position.set(x, y, z);
    root.rotation.y = facing;

    speedSmooth = damp(speedSmooth, speed, 9, dt);
    moveBlend = damp(moveBlend, speedSmooth > 0.25 ? 1 : 0, 9, dt);
    const runTarget = grounded && running && speedSmooth > 3.6 ? 1 : 0;
    runW = damp(runW, runTarget, 7, dt);
    airBlend = damp(airBlend, grounded ? 0 : 1, 10, dt);
    const walkW = Math.max(0, moveBlend - runW * moveBlend);
    const runWeight = runW * moveBlend;
    const idleW = Math.max(0, 1 - moveBlend);

    // Every stop starts the idle from zero: he first stands straight and calm,
    // and the AFK actions begin after a few seconds of standing still.
    const nowIdle = moveBlend < 0.06;
    if (nowIdle && !wasIdle) idle.time = 0;
    wasIdle = nowIdle;

    // Playback rate follows real speed so the feet do not slide badly.
    walk.timeScale = THREE.MathUtils.clamp(speedSmooth / 1.55, 0.55, 1.6);
    run.timeScale = THREE.MathUtils.clamp(speedSmooth / 4.9, 0.6, 1.45);
    idle.timeScale = 1;

    idle.setEffectiveWeight(idleW);
    walk.setEffectiveWeight(walkW);
    run.setEffectiveWeight(runWeight);
    mixer.update(dt);
    if (idleW > 0.001) idleTime += dt;

    // In the air, tilt the body slightly with vertical speed.
    wrapper.rotation.x = -airBlend * 0.04 + THREE.MathUtils.clamp(vy * 0.006, -0.05, 0.05) * airBlend;

    if (ride) {
      // The player sits on the bike seat / in the car driver seat instead of
      // vanishing. The bike lean follows the steering, the car body hides the legs.
      wrapper.position.y = ride === 'bike' ? -0.17 : (rideY ?? -0.42);
      wrapper.rotation.x = ride === 'bike' ? 0.1 : airBlend * 0;
      wrapper.rotation.z = ride === 'bike' ? -steer * 0.3 : 0;
      ridingPose(ride);
    } else {
      wrapper.position.y = 0;
      wrapper.rotation.z = 0;
    }

    blob.position.set(x, 0.055, z);
    const blobScale = ride ? 0.001 : grounded ? 1 : Math.max(0.55, 1 - y * 0.16);
    blob.scale.setScalar(blobScale);
    blob.material.opacity = ride ? 0 : grounded ? 0.72 : 0.35 * blobScale;
  }

  return {
    root, model, wrapper, blob, bones, mixer,
    actions: { idle, walk, run },
    update,
    idleTime: () => idleTime,
    idleClipDuration: IDLE_DURATION,
    clips: gltf.animations.map((a) => a.name),
    source: model,
    animations: gltf.animations,
    standPose,
    boneNames,
  };
}
