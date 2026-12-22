import * as THREE from 'three';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import './style.css';
import { createTextures } from './textures.js';
import { createMaterials } from './Builder.js';
import { buildWorld } from './layout.js';
import { createPlayer } from './Player.js';
import { Minimap } from './Minimap.js';

const loadingEl = document.getElementById('loading');
const loadingText = document.getElementById('loadingText');
const hudEl = document.getElementById('hud');
const locationEl = document.getElementById('locationName');
const objectiveEl = document.getElementById('objective');
const objectiveText = document.getElementById('objectiveText');
const toastEl = document.getElementById('toast');
const desktopHint = document.getElementById('desktopHint');
const minimapCanvas = document.getElementById('minimap');

const params = new URLSearchParams(window.location.search);
const coarsePointer =
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
  (navigator.maxTouchPoints || 0) > 0 ||
  'ontouchstart' in window;
const forceTouch = params.get('touch');
const isTouch = forceTouch === '1' ? true : forceTouch === '0' ? false : coarsePointer;
const isHandset =
  isTouch ||
  Math.min(window.screen?.width || 1920, window.screen?.height || 1080) < 820 ||
  /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

if (isTouch) document.body.classList.add('touch');

const WALK_SPEED = 3.25;
const RUN_SPEED = 6.7;
const PLAYER_RADIUS = 0.42;
const WORLD_BOUNDS = { minX: -128, maxX: 154, minZ: -242, maxZ: 238 };

const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

async function init() {
  await nextFrame();
  if (Capacitor.isNativePlatform()) {
    try {
      await StatusBar.hide();
    } catch {
      /* the status bar plugin is optional on the web */
    }
  }

  const canvas = document.getElementById('game');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isHandset,
      powerPreference: 'high-performance',
      stencil: false,
    });
  } catch (err) {
    loadingText.textContent = 'This device or browser could not start WebGL.';
    throw err;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isHandset ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isHandset ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.09;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdfcaa7, 170, 740);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 1600);

  // Warm afternoon sky dome
  const skyGeo = new THREE.SphereGeometry(1000, 24, 12);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x4385cc) },
      horizonColor: { value: new THREE.Color(0xe4d2b6) },
      offset: { value: 70.0 },
      exponent: { value: 0.56 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
        vec3 col = mix(horizonColor, topColor, pow(max(h, 0.0), exponent));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  sky.name = 'sky';
  scene.add(sky);

  // Lights: warm low sun + cool sky fill
  const hemi = new THREE.HemisphereLight(0xc4dcff, 0x967554, 1.42);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0d6, 3.2);
  sun.castShadow = true;
  const shadowSize = isHandset ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.left = -56;
  sun.shadow.camera.right = 56;
  sun.shadow.camera.top = 56;
  sun.shadow.camera.bottom = -56;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 230;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = isHandset ? 1.4 : 2.2;
  scene.add(sun);
  scene.add(sun.target);
  const sunOffset = new THREE.Vector3(-54, 88, 44);

  loadingText.textContent = 'Laying roads and building the colony...';
  await nextFrame();

  const textures = createTextures();
  const materials = createMaterials(textures);
  const world = buildWorld(scene, textures, materials);
  const player = createPlayer(scene);
  const minimap = new Minimap(minimapCanvas, world.mapData);

  loadingText.textContent = 'Opening the streets...';
  await nextFrame();

  // ---------------------------------------------------------------------------
  // State + input
  // ---------------------------------------------------------------------------
  const state = {
    pos: new THREE.Vector3(-61.6, 0, -35.0),
    y: 0,
    vy: 0,
    grounded: true,
    facing: Math.PI,
    speed: 0,
    running: false,
    yaw: 0,
    pitch: 0.29,
    camDist: 6.7,
  };
  const camTarget = new THREE.Vector3(state.pos.x, 1.5, state.pos.z);

  const keys = new Set();
  const input = { jx: 0, jy: 0, runTouch: false };
  let jumpQueued = false;
  let lookId = null;
  let lastLookX = 0;
  let lastLookY = 0;

  const MOVE_KEYS = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'ShiftLeft', 'ShiftRight', 'Space',
  ]);

  window.addEventListener('keydown', (e) => {
    if (!MOVE_KEYS.has(e.code)) return;
    e.preventDefault();
    if (e.code === 'Space') {
      if (!e.repeat) jumpQueued = true;
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (!MOVE_KEYS.has(e.code)) return;
    e.preventDefault();
    keys.delete(e.code);
  });

  // --- virtual joystick ---
  const joyEl = document.getElementById('joystick');
  const knobEl = document.getElementById('joystickKnob');
  let joyId = null;
  let joyCx = 0;
  let joyCy = 0;
  let joyRadius = 42;

  function updateJoystick(e) {
    const dx = e.clientX - joyCx;
    const dy = e.clientY - joyCy;
    const len = Math.hypot(dx, dy);
    const k = len > joyRadius ? joyRadius / len : 1;
    const nx = dx * k;
    const ny = dy * k;
    knobEl.style.transform = `translate(${nx}px, ${ny}px)`;
    input.jx = nx / joyRadius;
    input.jy = ny / joyRadius;
  }

  function resetJoystick() {
    joyId = null;
    input.jx = 0;
    input.jy = 0;
    knobEl.style.transform = 'translate(0px, 0px)';
    joyEl.classList.remove('active');
  }

  joyEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    joyId = e.pointerId;
    const rect = joyEl.getBoundingClientRect();
    joyCx = rect.left + rect.width / 2;
    joyCy = rect.top + rect.height / 2;
    joyRadius = rect.width * 0.34;
    joyEl.classList.add('active');
    try { joyEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    updateJoystick(e);
  });
  joyEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    e.preventDefault();
    updateJoystick(e);
  });
  const endJoy = (e) => {
    if (joyId !== null && e.pointerId !== joyId) return;
    resetJoystick();
  };
  joyEl.addEventListener('pointerup', endJoy);
  joyEl.addEventListener('pointercancel', endJoy);
  joyEl.addEventListener('lostpointercapture', endJoy);

  // --- run + jump buttons ---
  const runBtn = document.getElementById('runBtn');
  const jumpBtn = document.getElementById('jumpBtn');
  let runPointerId = null;
  runBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    runPointerId = e.pointerId;
    input.runTouch = true;
    runBtn.classList.add('active');
    try { runBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });
  const endRun = (e) => {
    if (runPointerId !== null && e.pointerId !== runPointerId) return;
    runPointerId = null;
    input.runTouch = false;
    runBtn.classList.remove('active');
  };
  runBtn.addEventListener('pointerup', endRun);
  runBtn.addEventListener('pointercancel', endRun);
  runBtn.addEventListener('lostpointercapture', endRun);
  runBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    jumpQueued = true;
    jumpBtn.classList.add('active');
    try { jumpBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });
  const endJump = () => jumpBtn.classList.remove('active');
  jumpBtn.addEventListener('pointerup', endJump);
  jumpBtn.addEventListener('pointercancel', endJump);
  jumpBtn.addEventListener('lostpointercapture', endJump);
  jumpBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  // --- camera drag on the 3D view (mouse or touch) ---
  canvas.addEventListener('pointerdown', (e) => {
    if (lookId !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    lookId = e.pointerId;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    const dx = e.clientX - lastLookX;
    const dy = e.clientY - lastLookY;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    state.yaw -= dx * 0.0045;
    state.pitch = clamp(state.pitch + dy * 0.0032, 0.08, 0.62);
  });
  const endLook = (e) => {
    if (e.pointerId === lookId) lookId = null;
  };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);
  canvas.addEventListener('lostpointercapture', endLook);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('blur', () => {
    keys.clear();
    resetJoystick();
    input.runTouch = false;
    runBtn.classList.remove('active');
    jumpBtn.classList.remove('active');
  });

  // ---------------------------------------------------------------------------
  // Physics + camera
  // ---------------------------------------------------------------------------
  function resolveAxis(axis, delta) {
    const p = state.pos;
    if (axis === 'x') p.x += delta;
    else p.z += delta;
    for (const c of world.colliders) {
      if (p.x + PLAYER_RADIUS <= c.minX || p.x - PLAYER_RADIUS >= c.maxX) continue;
      if (p.z + PLAYER_RADIUS <= c.minZ || p.z - PLAYER_RADIUS >= c.maxZ) continue;
      if (axis === 'x') {
        if (delta > 0) p.x = c.minX - PLAYER_RADIUS;
        else if (delta < 0) p.x = c.maxX + PLAYER_RADIUS;
        else {
          const left = p.x - (c.minX - PLAYER_RADIUS);
          const right = c.maxX + PLAYER_RADIUS - p.x;
          p.x += left < right ? -left : right;
        }
      } else if (delta > 0) {
        p.z = c.minZ - PLAYER_RADIUS;
      } else if (delta < 0) {
        p.z = c.maxZ + PLAYER_RADIUS;
      } else {
        const back = p.z - (c.minZ - PLAYER_RADIUS);
        const front = c.maxZ + PLAYER_RADIUS - p.z;
        p.z += back < front ? -back : front;
      }
    }
  }

  function moveWithCollisions(dx, dz) {
    resolveAxis('x', dx);
    resolveAxis('z', dz);
    state.pos.x = clamp(state.pos.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
    state.pos.z = clamp(state.pos.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
  }

  function shortestAngle(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  function updatePlayer(dt) {
    let kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    let ky = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    let ix = input.jx;
    let iy = input.jy;
    if (Math.hypot(ix, iy) < 0.08) {
      ix = kx;
      iy = ky;
    }
    let mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
      mag = 1;
    }
    const strength = mag < 0.1 ? 0 : clamp((mag - 0.1) / 0.8, 0, 1);
    const runHeld = keys.has('ShiftLeft') || keys.has('ShiftRight') || input.runTouch;
    const wantRun = runHeld && strength > 0.15;
    const targetSpeed = strength * (wantRun ? RUN_SPEED : WALK_SPEED);

    if (strength > 0.01) {
      const fx = -Math.sin(state.yaw);
      const fz = -Math.cos(state.yaw);
      const rx = Math.cos(state.yaw);
      const rz = -Math.sin(state.yaw);
      let dirX = rx * ix + fx * -iy;
      let dirZ = rz * ix + fz * -iy;
      const dl = Math.hypot(dirX, dirZ);
      if (dl > 0.001) {
        dirX /= dl;
        dirZ /= dl;
      }
      state.speed = damp(state.speed, targetSpeed, 11, dt);
      const step = state.speed * dt;
      moveWithCollisions(dirX * step, dirZ * step);
      const targetFacing = Math.atan2(dirX, dirZ);
      state.facing += shortestAngle(state.facing, targetFacing) * (1 - Math.exp(-13 * dt));
      state.running = wantRun;
    } else {
      state.speed = damp(state.speed, 0, 15, dt);
      if (state.speed < 0.02) state.speed = 0;
      state.running = false;
    }

    if (jumpQueued) {
      if (state.grounded) {
        state.vy = 7.2;
        state.grounded = false;
      }
      jumpQueued = false;
    }

    if (!state.grounded) {
      state.vy -= 21.5 * dt;
      state.y += state.vy * dt;
      if (state.y <= 0) {
        state.y = 0;
        state.vy = 0;
        state.grounded = true;
      }
    }

    player.update(dt, {
      x: state.pos.x,
      y: state.y,
      z: state.pos.z,
      facing: state.facing,
      speed: state.grounded ? state.speed : 0,
      running: state.running,
      grounded: state.grounded,
      vy: state.vy,
    });
  }

  function updateCamera(dt, snap = false) {
    const tx = state.pos.x;
    const ty = state.y + 1.5;
    const tz = state.pos.z;
    camTarget.x = snap ? tx : damp(camTarget.x, tx, 18, dt);
    camTarget.y = snap ? ty : damp(camTarget.y, ty, 14, dt);
    camTarget.z = snap ? tz : damp(camTarget.z, tz, 18, dt);

    const cp = Math.cos(state.pitch);
    const sp = Math.sin(state.pitch);
    const ox = Math.sin(state.yaw) * cp;
    const oy = sp;
    const oz = Math.cos(state.yaw) * cp;
    const desired = 6.7;

    // pull the camera in when a building or wall would block the view
    let allowed = desired;
    for (let i = 2; i <= 28; i++) {
      const d = (desired * i) / 28;
      const px = camTarget.x + ox * d;
      const py = camTarget.y + oy * d;
      const pz = camTarget.z + oz * d;
      let hit = false;
      for (const c of world.colliders) {
        if (px > c.minX - 0.28 && px < c.maxX + 0.28 && pz > c.minZ - 0.28 && pz < c.maxZ + 0.28 && py < c.h + 0.25) {
          hit = true;
          break;
        }
      }
      if (hit) {
        allowed = Math.max(0.7, d - 0.5);
        break;
      }
    }
    state.camDist = snap || allowed < state.camDist ? allowed : damp(state.camDist, allowed, 3.5, dt);
    const dist = state.camDist;

    camera.position.set(
      camTarget.x + ox * dist,
      Math.max(0.65, camTarget.y + oy * dist),
      camTarget.z + oz * dist
    );
    camera.lookAt(camTarget.x, camTarget.y + 0.12, camTarget.z);
  }

  // ---------------------------------------------------------------------------
  // HUD
  // ---------------------------------------------------------------------------
  const visited = new Set();
  let lastLocation = '';
  let locTimer = 0;
  let toastTimer = 0;
  let objectiveDone = false;
  let elapsed = 0;
  let frameNo = 0;
  let fps = 60;
  let fpsFrames = 0;
  let fpsTime = 0;
  let started = false;

  function showToast(text, duration = 2.4) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    toastTimer = duration;
  }

  function updateHud(dt) {
    locTimer -= dt;
    if (locTimer <= 0) {
      locTimer = 0.25;
      const name = world.getLocationName(state.pos.x, state.pos.z);
      if (name !== lastLocation) {
        lastLocation = name;
        locationEl.textContent = name;
        const discoverable = ['Hub Dam Road', 'Colony Bazaar', 'Karam Ceramics Factory', 'Jamia Masjid', 'The Orchard', 'Open Fields'];
        if (started && elapsed > 1.5 && discoverable.includes(name) && !visited.has(name)) {
          visited.add(name);
          showToast(`Discovered: ${name}`);
        }
      }
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.remove('show');
    }
    if (!objectiveDone) {
      const nearHome = Math.hypot(state.pos.x - (-63.4), state.pos.z - (-35)) < 4.5;
      if (nearHome && elapsed > 2.0) {
        objectiveText.textContent = 'Welcome home. The colony is yours to explore.';
        objectiveDone = true;
        visited.add('Home');
        showToast('Home reached. Phase 1 is ready to explore.', 3.2);
        setTimeout(() => objectiveEl.classList.add('fade'), 3200);
      } else if (state.speed > 1 && elapsed > 11) {
        objectiveEl.classList.add('fade');
      }
    }
    if (elapsed > 13) desktopHint.classList.add('fade');

    if (frameNo % 2 === 0) minimap.draw(state.pos.x, state.pos.z, state.facing);
  }

  // ---------------------------------------------------------------------------
  // Resize + frame loop
  // ---------------------------------------------------------------------------
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.85 ? 68 : 56;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
  onResize();

  let lastTime = performance.now();
  fpsTime = lastTime;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;
    frameNo++;

    updatePlayer(dt);
    updateCamera(dt);
    world.update(elapsed);

    // keep the shadow frustum centred on the player; snap to reduce shimmer
    const sx = Math.round(state.pos.x / 4) * 4;
    const sz = Math.round(state.pos.z / 4) * 4;
    sun.position.set(sx + sunOffset.x, sunOffset.y, sz + sunOffset.z);
    sun.target.position.set(sx, 0, sz);
    sun.target.updateMatrixWorld();

    updateHud(dt);
    renderer.render(scene, camera);

    fpsFrames++;
    if (now - fpsTime > 500) {
      fps = (fpsFrames * 1000) / (now - fpsTime);
      fpsFrames = 0;
      fpsTime = now;
    }

    if (!started) {
      started = true;
      lastLocation = world.getLocationName(state.pos.x, state.pos.z);
      locationEl.textContent = lastLocation;
      loadingEl.classList.add('done');
      hudEl.classList.remove('hidden');
      document.body.dataset.ready = '1';
    }
  }

  // Used by automated checks; harmless in normal play
  window.__game = {
    getState() {
      return {
        ready: started,
        x: state.pos.x,
        y: state.y,
        z: state.pos.z,
        speed: state.speed,
        running: state.running,
        grounded: state.grounded,
        facing: state.facing,
        yaw: state.yaw,
        pitch: state.pitch,
        camDist: state.camDist,
        location: world.getLocationName(state.pos.x, state.pos.z),
        fps: Math.round(fps),
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        touch: isTouch,
        colliders: world.colliders.length,
        trees: world.mapData.trees.length,
        buildings: world.mapData.buildings.length,
      };
    },
    teleport(x, z, yaw = state.yaw) {
      state.pos.set(x, 0, z);
      state.y = 0;
      state.vy = 0;
      state.grounded = true;
      state.speed = 0;
      state.yaw = yaw;
      camTarget.set(x, 1.5, z);
      updateCamera(0, true);
    },
    setView(yaw, pitch) {
      state.yaw = yaw;
      state.pitch = clamp(pitch, 0.08, 0.62);
    },
    world,
    scene,
    camera,
    renderer,
    player,
  };

  updateCamera(0, true);
  renderer.setAnimationLoop(frame);
  setTimeout(() => {
    if (!started) {
      started = true;
      loadingEl.classList.add('done');
      hudEl.classList.remove('hidden');
      document.body.dataset.ready = '1';
    }
  }, 1500);
}

init().catch((err) => {
  console.error('Failed to start Hub Dam Colony', err);
  loadingText.textContent = `Could not start the game: ${err?.message || err}`;
  const loader = loadingEl.querySelector('.loader');
  if (loader) loader.style.display = 'none';
});
