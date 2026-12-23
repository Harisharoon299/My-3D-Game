import * as THREE from 'three';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import './style.css';
import { createTextures } from './textures.js';
import { createMaterials } from './Builder.js';
import { buildWorld } from './layout.js';
import { createPlayer } from './Player.js';
import { Minimap } from './Minimap.js';
import { Streamer } from './Streamer.js';
import { KarachiNpcs } from './Npcs.js';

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
const deviceDpr = window.devicePixelRatio || 1;

// ---------------------------------------------------------------------------
// Graphics quality tiers. Phones start on Medium so the game runs smoothly out
// of the box; the player can pick Low (fastest) or High (best look) from the
// gear button. The choice is saved on the device and applied without a reload.
// ---------------------------------------------------------------------------
const QUALITY_KEY = 'hdc-quality';
const QUALITY_NAMES = ['low', 'medium', 'high'];
function qualityTier(name) {
  if (name === 'low') {
    return {
      name, label: 'Low',
      maxDpr: Math.min(deviceDpr, 1), floorDpr: 0.75,
      draw: 85, fogNear: 34, fogFar: 100, far: 320,
      shadow: 0, shadowRefresh: 0, skyOct: 2, pbrMaps: false,
      minimapEvery: 6, budget: 2, snapBudget: 36, aniso: 2, npc: 7,
    };
  }
  if (name === 'high') {
    return {
      name, label: 'High',
      maxDpr: isHandset ? Math.min(deviceDpr, 2.5) : Math.min(deviceDpr, 2),
      floorDpr: isHandset ? 1.25 : 2,
      draw: isHandset ? 160 : 760,
      fogNear: isHandset ? 55 : 150, fogFar: isHandset ? 170 : 800,
      far: isHandset ? 460 : 1800,
      shadow: 2048, shadowRefresh: isHandset ? 2 : 1, skyOct: 4, pbrMaps: true,
      minimapEvery: 2, budget: 3, snapBudget: 999, aniso: 8, npc: 18,
    };
  }
  return {
    name: 'medium', label: 'Medium',
    maxDpr: isHandset ? Math.min(deviceDpr, 1.75) : Math.min(deviceDpr, 1.5),
    floorDpr: isHandset ? 0.95 : 1,
    draw: isHandset ? 128 : 220,
    fogNear: isHandset ? 46 : 90, fogFar: isHandset ? 138 : 280,
    far: isHandset ? 380 : 600,
    shadow: 1024, shadowRefresh: 2, skyOct: 3, pbrMaps: true,
    minimapEvery: 4, budget: 2, snapBudget: 48, aniso: 4, npc: 12,
  };
}
function initialQuality() {
  const fromUrl = (params.get('quality') || '').toLowerCase();
  if (QUALITY_NAMES.includes(fromUrl)) return fromUrl;
  if (params.get('hq') === '1') return 'high';
  if (params.get('hq') === '0') return 'medium';
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    if (QUALITY_NAMES.includes(saved)) return saved;
  } catch { /* storage can be blocked in private mode */ }
  return isHandset ? 'medium' : 'high';
}
let quality = qualityTier(initialQuality());
// A tier chosen from the URL or the gear panel is locked. Otherwise the game
// steps the tier down by itself if the device cannot keep up (see frame loop).
let manualQuality =
  QUALITY_NAMES.includes((params.get('quality') || '').toLowerCase()) || params.get('hq') === '1' || params.get('hq') === '0';
let autoStepNote = '';

if (isTouch) document.body.classList.add('touch');

const WALK_SPEED = 3.25;
const RUN_SPEED = 6.7;
const PLAYER_RADIUS = 0.42;
const WORLD_BOUNDS = { minX: -128, maxX: 182, minZ: -242, maxZ: 238 };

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
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
  } catch (err) {
    loadingText.textContent = 'This device or browser could not start WebGL.';
    throw err;
  }

  let renderScale = quality.maxDpr;
  renderer.setPixelRatio(renderScale);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = quality.shadow > 0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // On lighter tiers the shadow map is refreshed every few frames instead of every frame.
  renderer.shadowMap.autoUpdate = quality.shadowRefresh <= 1;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc8d3dc, quality.fogNear, quality.fogFar);
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, quality.far);

  // Bright afternoon sky with drifting procedural clouds and a warm sun halo.
  const timeUniform = { value: 0 };
  const sunDirection = new THREE.Vector3(-42, 64, 36).normalize();
  const skyGeo = new THREE.SphereGeometry(1000, 32, 18);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x2362b8) },
      horizonColor: { value: new THREE.Color(0xb7cee2) },
      groundColor: { value: new THREE.Color(0xb7a78f) },
      sunColor: { value: new THREE.Color(0xfff2cf) },
      sunDirection: { value: sunDirection },
      uTime: timeUniform,
    },
    defines: { SKY_OCTAVES: quality.skyOct },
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
      uniform vec3 groundColor;
      uniform vec3 sunColor;
      uniform vec3 sunDirection;
      uniform float uTime;
      varying vec3 vWorldPosition;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
        for (int i = 0; i < SKY_OCTAVES; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 dir = normalize(vWorldPosition - cameraPosition);
        float h = max(dir.y, 0.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.55));
        col = mix(col, groundColor, smoothstep(0.0, -0.08, dir.y));
        float sd = max(dot(dir, normalize(sunDirection)), 0.0);
        col += sunColor * (pow(sd, 900.0) * 2.4 + pow(sd, 24.0) * 0.16);
        vec2 uv = dir.xz / (h + 0.16) * 0.72 + vec2(uTime * 0.004, uTime * 0.0015);
        float f = fbm(uv * 1.3);
        float detail = fbm(uv * 3.4 + 11.0);
        float cloud = smoothstep(0.53, 0.76, f + detail * 0.2);
        cloud *= smoothstep(0.015, 0.16, dir.y) * (1.0 - smoothstep(0.7, 0.98, h) * 0.4);
        vec3 cloudCol = mix(vec3(0.66, 0.72, 0.80), vec3(1.08, 1.05, 1.0), smoothstep(0.2, 0.9, f));
        col = mix(col, cloudCol, cloud * 0.88);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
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
  // keep the sky sphere just inside the camera far plane on every tier
  sky.scale.setScalar(Math.min(1, (quality.far * 0.8) / 1000));
  scene.add(sky);

  // Bake the sky and ground into an environment map so glass, paint and metal reflect the real sky.
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(skyGeo, skyMat.clone()));
    const envGround = new THREE.Mesh(
      new THREE.CircleGeometry(900, 24),
      new THREE.MeshBasicMaterial({ color: 0x8b7b66 })
    );
    envGround.rotation.x = -Math.PI / 2;
    envGround.position.y = -6;
    envScene.add(envGround);
    const envRT = pmrem.fromScene(envScene, 0.035, 1, 1500);
    scene.environment = envRT.texture;
    pmrem.dispose();
    envGround.geometry.dispose();
    envGround.material.dispose();
  } catch (err) {
    console.warn('[env] reflection map failed', err);
  }

  // Natural lighting: warm sun with a tight shadow frustum and a cool sky fill.
  const hemi = new THREE.HemisphereLight(0xcfe1ff, 0xa48d70, 0.55);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0d8, 3.25);
  sun.castShadow = quality.shadow > 0;
  const shadowSize = Math.max(512, quality.shadow || 512);
  const shadowHigh = quality.shadow >= 2048;
  const shadowRange = shadowHigh ? (isHandset ? 40 : 48) : 34;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.left = -shadowRange;
  sun.shadow.camera.right = shadowRange;
  sun.shadow.camera.top = shadowRange;
  sun.shadow.camera.bottom = -shadowRange;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = shadowHigh ? (isHandset ? 150 : 190) : 130;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = shadowHigh ? 2.4 : 1.6;
  scene.add(sun);
  scene.add(sun.target);
  const sunOffset = new THREE.Vector3(-42, 64, 36);

  loadingText.textContent = 'Loading Karachi street textures and 3D models...';
  await nextFrame();

  const textures = await createTextures(renderer.capabilities.getMaxAnisotropy(), quality.aniso);
  const materials = createMaterials(textures);
  timeUniform.value = 0;

  // GTA-style streaming: only cells near the player are built and drawn.
  const streamer = new Streamer({
    loadRadius: quality.draw,
    unloadRadius: quality.draw + 36,
    budget: quality.budget,
    snapBudget: quality.snapBudget,
  });

  loadingText.textContent = 'Building Karachi streets, landmarks and people...';
  await nextFrame();
  const [world, player] = await Promise.all([
    buildWorld(scene, textures, materials, timeUniform, streamer),
    createPlayer(scene),
  ]);
  const minimap = new Minimap(minimapCanvas, world.mapData);
  const npcs = new KarachiNpcs(scene);
  npcs.setMaxActive(quality.npc);

  loadingText.textContent = 'Opening the streets of Karachi...';
  await nextFrame();

  // ---------------------------------------------------------------------------
  // State + input
  // ---------------------------------------------------------------------------
  const state = {
    pos: new THREE.Vector3(29.7, 0, -44.5),
    y: 0,
    vy: 0,
    grounded: true,
    facing: Math.PI,
    speed: 0,
    running: false,
    yaw: 0.3,
    pitch: 0.2,
    camDist: 4.6,
    baseFov: 50,
  };
  const camTarget = new THREE.Vector3(state.pos.x, 1.48, state.pos.z);
  const CAM_BASE = 4.6;
  streamer.update(state.pos.x, state.pos.z, 0, true);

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
    state.pitch = clamp(state.pitch + dy * 0.0032, 0.04, 0.56);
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
    // GTA-style over-the-shoulder follow camera: close, low and slightly to the right.
    const tx = state.pos.x;
    const ty = state.y + 1.48;
    const tz = state.pos.z;
    camTarget.x = snap ? tx : damp(camTarget.x, tx, 20, dt);
    camTarget.y = snap ? ty : damp(camTarget.y, ty, 13, dt);
    camTarget.z = snap ? tz : damp(camTarget.z, tz, 20, dt);

    const cp = Math.cos(state.pitch);
    const sp = Math.sin(state.pitch);
    const ox = Math.sin(state.yaw) * cp;
    const oy = sp;
    const oz = Math.cos(state.yaw) * cp;
    const shoulder = 0.38;
    const rx = Math.cos(state.yaw);
    const rz = -Math.sin(state.yaw);
    const aimX = camTarget.x + rx * shoulder;
    const aimY = camTarget.y + 0.08;
    const aimZ = camTarget.z + rz * shoulder;
    const desired = CAM_BASE + (state.running ? 0.45 : 0) + clamp(state.speed * 0.02, 0, 0.15);

    // pull the camera in when a building, wall or parked vehicle would block the view
    let allowed = desired;
    for (let i = 2; i <= 30; i++) {
      const d = (desired * i) / 30;
      const px = aimX + ox * d;
      const py = aimY + oy * d;
      const pz = aimZ + oz * d;
      let hit = false;
      for (const c of world.colliders) {
        if (px > c.minX - 0.25 && px < c.maxX + 0.25 && pz > c.minZ - 0.25 && pz < c.maxZ + 0.25 && py < c.h + 0.2) {
          hit = true;
          break;
        }
      }
      if (hit) {
        allowed = Math.max(0.75, d - 0.45);
        break;
      }
    }
    state.camDist = snap || allowed < state.camDist ? allowed : damp(state.camDist, allowed, 3.2, dt);
    const dist = state.camDist;

    camera.position.set(
      aimX + ox * dist,
      Math.max(0.75, aimY + oy * dist),
      aimZ + oz * dist
    );
    camera.lookAt(aimX, aimY, aimZ);

    const targetFov = state.baseFov + (state.running ? 3 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = damp(camera.fov, targetFov, 4, dt);
      camera.updateProjectionMatrix();
    }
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
        const discoverable = ['Burns Road', 'Empress Market', 'Mazar-e-Quaid', 'Teen Talwar, Clifton', 'Sea View, Clifton', 'Habib Bank Plaza', 'Korangi Industrial Area', 'Jamia Masjid', 'Shahrah-e-Faisal'];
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
        objectiveText.textContent = 'Welcome home. Karachi is yours to explore.';
        objectiveDone = true;
        visited.add('Home');
        showToast('Home reached. Karachi is yours to explore.', 3.2);
        setTimeout(() => objectiveEl.classList.add('fade'), 3200);
      } else if (state.speed > 1 && elapsed > 11) {
        objectiveEl.classList.add('fade');
      }
    }
    if (elapsed > 13) desktopHint.classList.add('fade');

    if (frameNo % quality.minimapEvery === 0) minimap.draw(state.pos.x, state.pos.z, state.facing, npcs.getDots());
  }

  // ---------------------------------------------------------------------------
  // Resize + frame loop
  // ---------------------------------------------------------------------------
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    state.baseFov = camera.aspect < 0.85 ? 64 : 50;
    camera.fov = state.baseFov;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
  onResize();

  let lastTime = performance.now();
  fpsTime = lastTime;
  let lowFpsStreak = 0;
  let highFpsStreak = 0;
  let autoLowChecks = 0;
  let startedAt = 0;

  // ---------------------------------------------------------------------------
  // Graphics quality: apply a tier live (no page reload). The gear button calls
  // this; the rows below only touch things that can change at runtime.
  // ---------------------------------------------------------------------------
  const QUALITY_TUNED = new WeakSet();
  function tuneMaterial(m, keepMaps, forceDirty) {
    if (!m || !m.isMeshStandardMaterial) return;
    if (!QUALITY_TUNED.has(m)) {
      QUALITY_TUNED.add(m);
      m.userData.qNormalMap = m.normalMap || null;
      m.userData.qRoughnessMap = m.roughnessMap || null;
    }
    const n = keepMaps ? m.userData.qNormalMap : null;
    const r = keepMaps ? m.userData.qRoughnessMap : null;
    if (m.normalMap === n && m.roughnessMap === r && !forceDirty) return;
    m.normalMap = n;
    m.roughnessMap = r;
    m.needsUpdate = true;
  }

  function applyQuality(name, { persist = true } = {}) {
    const next = qualityTier(name);
    const shadowChanged = (quality.shadow > 0) !== (next.shadow > 0);
    quality = next;
    if (persist) {
      try { localStorage.setItem(QUALITY_KEY, quality.name); } catch { /* private mode */ }
    }
    // Resolution and adaptive resolution bounds.
    renderScale = quality.maxDpr;
    renderer.setPixelRatio(renderScale);
    lowFpsStreak = 0;
    highFpsStreak = 0;
    // View distance, fog, camera range and streaming radius.
    scene.fog.near = quality.fogNear;
    scene.fog.far = quality.fogFar;
    camera.far = quality.far;
    camera.updateProjectionMatrix();
    sky.scale.setScalar(Math.min(1, (quality.far * 0.8) / 1000));
    streamer.loadRadius = quality.draw;
    streamer.unloadRadius = quality.draw + 36;
    streamer.budget = quality.budget;
    streamer.snapBudget = quality.snapBudget;
    streamer.timer = 0;
    // Sky cloud detail.
    skyMat.defines.SKY_OCTAVES = quality.skyOct;
    skyMat.needsUpdate = true;
    // Shadows.
    const shadowsOn = quality.shadow > 0;
    sun.castShadow = shadowsOn;
    renderer.shadowMap.enabled = shadowsOn;
    renderer.shadowMap.autoUpdate = quality.shadowRefresh <= 1;
    if (shadowsOn) {
      const size = quality.shadow;
      const high = size >= 2048;
      sun.shadow.mapSize.set(size, size);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      const range = high ? (isHandset ? 40 : 48) : 34;
      const cam = sun.shadow.camera;
      cam.left = -range;
      cam.right = range;
      cam.top = range;
      cam.bottom = -range;
      cam.near = 10;
      cam.far = high ? (isHandset ? 150 : 190) : 130;
      cam.updateProjectionMatrix();
      sun.shadow.radius = high ? 2.4 : 1.6;
    }
    // How many local people are drawn and animated.
    npcs.setMaxActive(quality.npc);
    // Normal and roughness maps, plus texture filtering.
    for (const m of Object.values(materials)) tuneMaterial(m, quality.pbrMaps, shadowChanged);
    scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) tuneMaterial(m, quality.pbrMaps, shadowChanged);
    });
    const tuneTex = (t) => {
      if (t && t.isTexture) {
        t.anisotropy = quality.aniso;
        t.needsUpdate = true;
      }
    };
    for (const v of Object.values(textures)) {
      if (v && v.isTexture) tuneTex(v);
      else if (v) for (const t of Object.values(v)) tuneTex(t);
    }
    // Release cells that are now out of range right away.
    streamer.update(state.pos.x, state.pos.z, 0, false);
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;
    frameNo++;

    updatePlayer(dt);
    updateCamera(dt);
    // keep the sky dome centred on the camera so it is never clipped by the far plane
    sky.position.copy(camera.position);
    timeUniform.value = elapsed;
    world.update(elapsed);
    // local people walk, work and talk in Urdu while the player is near them
    npcs.update(dt, elapsed, state.pos.x, state.pos.z);
    // stream cells in as the player moves, and release cells left far behind
    streamer.update(state.pos.x, state.pos.z, dt, false);

    // keep the shadow frustum centred on the player; snap to reduce shimmer
    const sx = Math.round(state.pos.x / 4) * 4;
    const sz = Math.round(state.pos.z / 4) * 4;
    sun.position.set(sx + sunOffset.x, sunOffset.y, sz + sunOffset.z);
    sun.target.position.set(sx, 0, sz);
    sun.target.updateMatrixWorld();
    if (quality.shadow > 0 && quality.shadowRefresh > 1) {
      // Always draw the shadow map on the first frames, before the manual
      // refresh schedule starts, so every material compiles with a ready map.
      renderer.shadowMap.needsUpdate = frameNo <= 2 || frameNo % quality.shadowRefresh === 0;
    }

    updateHud(dt);
    renderer.render(scene, camera);

    fpsFrames++;
    if (now - fpsTime > 500) {
      fps = (fpsFrames * 1000) / (now - fpsTime);
      fpsFrames = 0;
      fpsTime = now;

      // Adaptive resolution: if the device struggles, render fewer pixels; if it
      // runs freely, raise the resolution again (up to the tier's pixel ratio cap).
      const minDpr = Math.min(quality.floorDpr, quality.maxDpr);
      if (minDpr < quality.maxDpr) {
        if (fps < 26) {
          lowFpsStreak++;
          highFpsStreak = 0;
        } else if (fps > 50) {
          highFpsStreak++;
          lowFpsStreak = 0;
        } else {
          lowFpsStreak = 0;
          highFpsStreak = 0;
        }
        if (lowFpsStreak >= 2 && renderScale > minDpr) {
          renderScale = Math.max(minDpr, renderScale - 0.2);
          renderer.setPixelRatio(renderScale);
          lowFpsStreak = 0;
        } else if (highFpsStreak >= 4 && renderScale < quality.maxDpr) {
          renderScale = Math.min(quality.maxDpr, renderScale + 0.1);
          renderer.setPixelRatio(renderScale);
          highFpsStreak = 0;
        }
      }

      // Automatic quality drop: a slow device is moved down a tier instead of
      // leaving the player on a laggy setting. A manual pick from the gear panel
      // (or a URL tier) is never overridden.
      if (fps < 24) autoLowChecks++;
      else autoLowChecks = 0;
      if (!manualQuality && autoLowChecks >= 3 && quality.name !== 'low' && startedAt > 0 && now - startedAt > 5000) {
        autoLowChecks = 0;
        const next = quality.name === 'high' ? 'medium' : 'low';
        applyQuality(next, { persist: false });
        autoStepNote = next;
        refreshQualityUi();
        showToast(`Auto graphics: ${quality.label} for smooth play`, 2.6);
      }
    }

    if (!started) {
      started = true;
      startedAt = now;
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
        vehicles: world.mapData.vehicles.length,
        treeCards: world.treeInfo?.cards || 0,
        treeCells: world.treeInfo?.treeCells || 0,
        chunks: world.chunks || 0,
        streamItems: streamer.items.length,
        loadedCells: streamer.loadedCount,
        loads: streamer.loads,
        unloads: streamer.unloads,
        pixelRatio: renderer.getPixelRatio(),
        drawDistance: quality.draw,
        quality: quality.name,
        lowPower: quality.name !== 'high',
        manualQuality,
        autoQuality: autoStepNote || null,
        npcs: npcs.getStats(),
        landmarks: world.mapData.landmarks.map((l) => l.name),
      };
    },
    teleport(x, z, yaw = state.yaw) {
      state.pos.set(x, 0, z);
      state.y = 0;
      state.vy = 0;
      state.grounded = true;
      state.speed = 0;
      state.yaw = yaw;
      camTarget.set(x, 1.48, z);
      state.camDist = CAM_BASE;
      updateCamera(0, true);
      streamer.update(x, z, 0, true);
    },
    setView(yaw, pitch) {
      state.yaw = yaw;
      state.pitch = clamp(pitch, 0.04, 0.56);
      updateCamera(0, true);
    },
    // Deterministic sim helpers for automated checks (no extra rendering cost).
    press(code, down = true) {
      if (down) {
        keys.add(code);
        if (code === 'Space') jumpQueued = true;
      } else {
        keys.delete(code);
      }
    },
    simulate(seconds, step = 1 / 60) {
      let left = seconds;
      while (left > 1e-6) {
        const dt = Math.min(step, left);
        updatePlayer(dt);
        updateCamera(dt);
        left -= dt;
      }
      return this.getState();
    },
    world,
    scene,
    camera,
    renderer,
    player,
    npcs,
  };

  // ---------------------------------------------------------------------------
  // Graphics quality button + panel
  // ---------------------------------------------------------------------------
  const qualityBtn = document.getElementById('qualityBtn');
  const qualityPanel = document.getElementById('qualityPanel');
  const qualityNote = document.getElementById('qualityNote');
  const qualityBtns = [...document.querySelectorAll('.quality-option')];
  const qualityNotes = {
    low: 'Fastest. Shorter view, no shadows, lower resolution, fewer people.',
    medium: 'Balanced. Smooth on most phones. Drops to Low by itself if needed.',
    high: 'Best look. Full view, sharper shadows, highest resolution, more people.',
  };
  function refreshQualityUi() {
    for (const b of qualityBtns) b.classList.toggle('active', b.dataset.quality === quality.name);
    qualityNote.textContent = qualityNotes[quality.name];
  }
  function setQualityPanelOpen(open) {
    qualityPanel.classList.toggle('hidden', !open);
    qualityBtn.classList.toggle('active', open);
    qualityBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  qualityBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setQualityPanelOpen(qualityPanel.classList.contains('hidden'));
  });
  for (const b of qualityBtns) {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const name = b.dataset.quality;
      manualQuality = true;
      if (name === quality.name) return;
      applyQuality(name);
      refreshQualityUi();
      showToast(`Graphics: ${quality.label}`, 1.8);
    });
  }
  refreshQualityUi();
  applyQuality(quality.name, { persist: false });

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
  console.error('Failed to start Karachi City', err);
  loadingText.textContent = `Could not start the game: ${err?.message || err}`;
  const loader = loadingEl.querySelector('.loader');
  if (loader) loader.style.display = 'none';
});
