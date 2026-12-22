import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const damp = THREE.MathUtils.damp;

/**
 * Realistic third-person character. Loads the rigged man (CC0, Grab3D) with
 * walk and run clips. Idle is a held natural stance sampled from the walk clip,
 * blended in and out so there is no pop when the player starts or stops.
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

  const mixer = new THREE.AnimationMixer(model);
  const walkClip = gltf.animations.find((a) => /walk/i.test(a.name)) || gltf.animations[0];
  const runClip = gltf.animations.find((a) => /run/i.test(a.name)) || walkClip;

  // Moving actions
  const walk = mixer.clipAction(walkClip);
  const run = mixer.clipAction(runClip);
  walk.play();
  run.play();
  walk.setEffectiveWeight(0);
  run.setEffectiveWeight(0);

  // Held stance for idle: frame 0 of the walk cycle has both feet down and arms relaxed.
  // The clip must be cloned because Three.js returns the same action for the same clip object.
  const idleClip = walkClip.clone();
  idleClip.name = 'IdleStance';
  const idle = mixer.clipAction(idleClip);
  idle.play();
  idle.paused = true;
  idle.time = 0.0;
  idle.setEffectiveWeight(1);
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

    idle.setEffectiveWeight(idleW);
    walk.setEffectiveWeight(walkW);
    run.setEffectiveWeight(runWeight);
    mixer.update(dt);

    // In the air, tilt the body slightly with vertical speed.
    wrapper.rotation.x = -airBlend * 0.04 + THREE.MathUtils.clamp(vy * 0.006, -0.05, 0.05) * airBlend;

    blob.position.set(x, 0.055, z);
    const blobScale = grounded ? 1 : Math.max(0.55, 1 - y * 0.16);
    blob.scale.setScalar(blobScale);
    blob.material.opacity = grounded ? 0.72 : 0.35 * blobScale;
  }

  return { root, model, wrapper, blob, mixer, actions: { idle, walk, run }, update, clips: gltf.animations.map((a) => a.name) };
}
