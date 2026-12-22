import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const damp = THREE.MathUtils.damp;

// Standing idle clip: a 24 s seamless loop sampled at 10 Hz.
const IDLE_DURATION = 24;
const IDLE_RATE = 10;

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const _dq = new THREE.Quaternion();
const _bq = new THREE.Quaternion();

/**
 * GTA-style standing pose as a function of time: slow weight shift from leg to
 * leg, chest breathing, the head glancing around and loose arms following the
 * body sway. Every wave is a whole multiple of the loop frequency, so the clip
 * repeats without a jump.
 */
function idlePose(t) {
  const w = (Math.PI * 2) / IDLE_DURATION;
  const shift = Math.sin(t * w * 2) * 0.65 + Math.sin(t * w + 1.3) * 0.35; // -1 right leg .. +1 left leg
  const shiftSlow = Math.sin(t * w * 2 + 0.5);
  const breath = Math.sin(t * w * 6);
  const sway = Math.sin(t * w * 2 + 2.0);
  const lookYaw = (Math.sin(t * w + 0.7) * 0.6 + Math.sin(t * w * 3 + 2.1) * 0.25 + Math.sin(t * w + 4.2) * 0.15) * (0.55 + 0.45 * Math.sin(t * w + 0.4));
  const lookPitch = Math.sin(t * w * 2 + 1.1) * 0.05 - 0.02;
  return {
    Hips: { r: [[AXIS_Y, shift * 0.05], [AXIS_Z, shiftSlow * 0.028], [AXIS_X, breath * 0.008]], p: [shift * 0.014, 0, 0] },
    Spine: { r: [[AXIS_Z, -shiftSlow * 0.02], [AXIS_X, breath * 0.01]] },
    Spine01: { r: [[AXIS_X, breath * 0.012], [AXIS_Z, -shiftSlow * 0.015]] },
    Spine02: { r: [[AXIS_X, -breath * 0.018]] },
    neck: { r: [[AXIS_Y, lookYaw * 0.2], [AXIS_X, lookPitch * 0.4]] },
    Head: { r: [[AXIS_Y, lookYaw * 0.32], [AXIS_X, lookPitch * 0.6], [AXIS_Z, shiftSlow * 0.025]] },
    LeftShoulder: { r: [[AXIS_X, breath * 0.012]] },
    RightShoulder: { r: [[AXIS_X, breath * 0.012]] },
    LeftArm: { r: [[AXIS_X, sway * 0.035 - shift * 0.03], [AXIS_Z, shift * 0.018 + 0.01]] },
    RightArm: { r: [[AXIS_X, -sway * 0.035 - shift * 0.03], [AXIS_Z, -shift * 0.018 - 0.01]] },
    LeftForeArm: { r: [[AXIS_X, sway * 0.03 + 0.04]] },
    RightForeArm: { r: [[AXIS_X, -sway * 0.03 + 0.04]] },
    LeftHand: { r: [[AXIS_X, sway * 0.035]] },
    RightHand: { r: [[AXIS_X, -sway * 0.035]] },
    LeftUpLeg: { r: [[AXIS_Z, shift * 0.018]] },
    RightUpLeg: { r: [[AXIS_Z, shift * 0.018]] },
    LeftLeg: { r: [[AXIS_X, Math.max(0, -shift) * 0.045]] },
    RightLeg: { r: [[AXIS_X, Math.max(0, shift) * 0.045]] },
    LeftFoot: { r: [[AXIS_X, Math.max(0, -shift) * -0.03]] },
    RightFoot: { r: [[AXIS_X, Math.max(0, shift) * -0.03]] },
  };
}

/**
 * Realistic third-person character. Loads the rigged man (CC0, Grab3D) with
 * walk and run clips. The standing idle is a baked animation clip built on the
 * same skeleton: frame 0 of the walk cycle (feet down, arms relaxed) plus the
 * procedural GTA-style idle motion, so the mixer crossfades it like any clip.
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

  const mixer = new THREE.AnimationMixer(model);
  const walkClip = gltf.animations.find((a) => /walk/i.test(a.name)) || gltf.animations[0];
  const runClip = gltf.animations.find((a) => /run/i.test(a.name)) || walkClip;

  // Moving actions
  const walk = mixer.clipAction(walkClip);
  const run = mixer.clipAction(runClip);
  walk.play();
  run.play();
  run.setEffectiveWeight(0);

  // Pose the skeleton at frame 0 of the walk cycle and read it as the idle base.
  walk.setEffectiveWeight(1);
  mixer.update(0);

  const sampleCount = Math.round(IDLE_DURATION * IDLE_RATE) + 1;
  const times = new Float32Array(sampleCount);
  const poses = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = Math.min(IDLE_DURATION, i / IDLE_RATE);
    times[i] = t;
    poses.push(idlePose(t));
  }
  const idleTracks = [];
  for (const track of walkClip.tracks) {
    const dot = track.name.lastIndexOf('.');
    const nodeName = track.name.slice(0, dot);
    const prop = track.name.slice(dot + 1);
    const bone = bones[nodeName];
    if (!bone) continue;
    const size = track.getValueSize();
    const values = new Float32Array(sampleCount * size);
    for (let i = 0; i < sampleCount; i++) {
      const pose = poses[i][nodeName];
      const o = i * size;
      if (prop === 'quaternion') {
        _bq.copy(bone.quaternion);
        if (pose?.r) {
          for (const [axis, angle] of pose.r) {
            _dq.setFromAxisAngle(axis, angle);
            _bq.multiply(_dq);
          }
        }
        values[o] = _bq.x;
        values[o + 1] = _bq.y;
        values[o + 2] = _bq.z;
        values[o + 3] = _bq.w;
      } else if (prop === 'position') {
        const p = pose?.p;
        values[o] = bone.position.x + (p ? p[0] : 0);
        values[o + 1] = bone.position.y + (p ? p[1] : 0);
        values[o + 2] = bone.position.z + (p ? p[2] : 0);
      } else {
        // scale: keep the frame 0 value
        values[o] = bone.scale.x;
        values[o + 1] = bone.scale.y;
        values[o + 2] = bone.scale.z;
      }
    }
    idleTracks.push(
      prop === 'quaternion'
        ? new THREE.QuaternionKeyframeTrack(track.name, times, values)
        : new THREE.VectorKeyframeTrack(track.name, times, values)
    );
  }
  const idleClip = new THREE.AnimationClip('StandingIdle', IDLE_DURATION, idleTracks);

  const idle = mixer.clipAction(idleClip);
  idle.play();
  idle.setEffectiveWeight(1);
  walk.setEffectiveWeight(0);
  mixer.update(0);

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

  function update(dt, { x, y, z, facing, speed, running, grounded, vy }) {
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

    blob.position.set(x, 0.055, z);
    const blobScale = grounded ? 1 : Math.max(0.55, 1 - y * 0.16);
    blob.scale.setScalar(blobScale);
    blob.material.opacity = grounded ? 0.72 : 0.35 * blobScale;
  }

  return {
    root, model, wrapper, blob, bones, mixer,
    actions: { idle, walk, run },
    update,
    idleTime: () => idleTime,
    idleClipDuration: IDLE_DURATION,
    clips: gltf.animations.map((a) => a.name),
  };
}
