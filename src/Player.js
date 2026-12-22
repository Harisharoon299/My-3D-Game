import * as THREE from 'three';

const damp = THREE.MathUtils.damp;

function std(color, roughness = 0.8) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

/**
 * A simple low-poly third-person character:
 * teal kameez, dark shalwar, dark hair and shoes. Built from primitives so it
 * needs no extra downloads and stays light on mobile GPUs.
 */
export function createPlayer(scene) {
  const root = new THREE.Group();
  root.name = 'player';
  scene.add(root);

  const visual = new THREE.Group();
  root.add(visual);

  const skinMat = std(0xb97c53, 0.78);
  const kameezMat = std(0x1f6f78, 0.85);
  const shalwarMat = std(0x2f3640, 0.9);
  const shoeMat = std(0x1b1b1d, 0.7);
  const hairMat = std(0x17130f, 0.95);

  // Torso (kameez)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.31, 0.72, 10), kameezMat);
  torso.position.y = 1.16;
  torso.scale.z = 0.72;
  visual.add(torso);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 8), kameezMat);
  shoulders.scale.set(1.18, 0.62, 0.72);
  shoulders.position.y = 1.46;
  visual.add(shoulders);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.14, 8), skinMat);
  neck.position.y = 1.56;
  visual.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.158, 14, 12), skinMat);
  head.scale.set(0.96, 1.12, 0.95);
  head.position.y = 1.7;
  visual.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.166, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.scale.set(0.98, 1.08, 0.98);
  hair.position.y = 1.72;
  visual.add(hair);

  // simple face so the character reads as a person from the follow camera
  const eyeGeo = new THREE.BoxGeometry(0.032, 0.036, 0.02);
  const eyeMat = std(0x20160f, 0.5);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.056 * sx, 1.715, 0.145);
    visual.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.06, 0.04), skinMat);
  nose.position.set(0, 1.672, 0.155);
  visual.add(nose);

  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.295 * side, 1.43, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.27, 4, 8), kameezMat);
    sleeve.position.y = -0.23;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), skinMat);
    hand.position.y = -0.45;
    pivot.add(hand);
    visual.add(pivot);
    return pivot;
  }

  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.135 * side, 0.86, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.085, 0.76, 8), shalwarMat);
    leg.position.y = -0.38;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.3), shoeMat);
    shoe.position.set(0, -0.8, 0.055);
    pivot.add(shoe);
    visual.add(pivot);
    return pivot;
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  visual.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // soft contact shadow for when the directional shadow is far away
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ color: 0x120e0a, transparent: true, opacity: 0.26, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.115;
  blob.renderOrder = 2;
  scene.add(blob);

  let phase = 0;
  let moveBlend = 0;
  let runBlend = 0;
  let idleTime = 0;

  function update(dt, { x, y, z, facing, speed, running, grounded, vy }) {
    root.position.set(x, y, z);
    visual.rotation.y = facing;

    idleTime += dt;
    const moving = speed > 0.15;
    moveBlend = damp(moveBlend, moving ? 1 : 0, 10, dt);
    runBlend = damp(runBlend, running && moving ? 1 : 0, 8, dt);

    if (moving && grounded) {
      phase += dt * (running ? 12.2 : 8.4) * Math.min(1.25, 0.55 + speed / 5.5);
    }

    const swing = Math.sin(phase) * (0.58 + runBlend * 0.42) * moveBlend;
    legL.rotation.x = swing * 0.95;
    legR.rotation.x = -swing * 0.95;
    armL.rotation.x = -swing * 0.85;
    armR.rotation.x = swing * 0.85;
    armL.rotation.z = -0.08 - runBlend * 0.1;
    armR.rotation.z = 0.08 + runBlend * 0.1;

    if (!grounded) {
      const air = THREE.MathUtils.clamp(-vy * 0.03, -0.45, 0.45);
      legL.rotation.x = -0.38 + air;
      legR.rotation.x = 0.42 + air;
      armL.rotation.x = -0.55;
      armR.rotation.x = 0.5;
      armL.rotation.z = -0.32;
      armR.rotation.z = 0.32;
    }

    visual.position.y = grounded
      ? Math.abs(Math.sin(phase)) * 0.035 * moveBlend * (1 + runBlend * 0.6)
      : 0;
    visual.rotation.x = runBlend * moveBlend * 0.09 + (grounded ? 0 : THREE.MathUtils.clamp(vy * 0.012, -0.1, 0.1));
    torso.rotation.y = Math.sin(phase) * 0.07 * moveBlend;
    head.rotation.y = Math.sin(idleTime * 0.55) * 0.12 * (1 - moveBlend);

    blob.position.set(x, 0.115, z);
    const blobScale = grounded ? 1 : Math.max(0.55, 1 - y * 0.12);
    blob.scale.setScalar(blobScale);
  }

  return { root, visual, blob, update };
}
