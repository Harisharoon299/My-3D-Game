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
import { GameAudio } from './Audio.js';
import { DayNight, formatClock } from './DayNight.js';
import { VehicleSystem } from './Vehicles.js';
import { buildInteriors } from './Interiors.js';

const loadingEl = document.getElementById('loading');
const loadingText = document.getElementById('loadingText');
const hudEl = document.getElementById('hud');
const locationEl = document.getElementById('locationName');
const objectiveEl = document.getElementById('objective');
const objectiveText = document.getElementById('objectiveText');
const toastEl = document.getElementById('toast');
const desktopHint = document.getElementById('desktopHint');
const minimapCanvas = document.getElementById('minimap');
const clockEl = document.getElementById('clock');
const weatherEl = document.getElementById('weather');
const tempEl = document.getElementById('temp');
const prayerInfoEl = document.getElementById('prayerInfo');
const actionBtn = document.getElementById('actionBtn');
const soundBtn = document.getElementById('soundBtn');
const subtitleEl = document.getElementById('subtitle');
const subtitleNameEl = document.getElementById('subtitleName');
const subtitleTextEl = document.getElementById('subtitleText');
const subtitleUrduEl = document.getElementById('subtitleUrdu');
// A person speaks (voice + subtitle) only when the player is this close, so
// voices from far-away NPCs across the street never play.
const VOICE_RANGE = 15;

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
      maxDpr: Math.min(deviceDpr, 0.9), floorDpr: 0.6,
      draw: 70, fogNear: 32, fogFar: 90, far: 280,
      shadow: 0, shadowRefresh: 0, skyOct: 2, pbrMaps: false,
      minimapEvery: 6, budget: 2, snapBudget: 32, aniso: 2, npc: 2,
    };
  }
  if (name === 'high') {
    return {
      name, label: 'High',
      maxDpr: isHandset ? Math.min(deviceDpr, 1.75) : Math.min(deviceDpr, 2),
      floorDpr: isHandset ? 1.0 : 2,
      draw: isHandset ? 130 : 760,
      fogNear: isHandset ? 50 : 150, fogFar: isHandset ? 150 : 800,
      far: isHandset ? 400 : 1800,
      shadow: 2048, shadowRefresh: isHandset ? 3 : 1, skyOct: 4, pbrMaps: true,
      minimapEvery: 2, budget: 3, snapBudget: 999, aniso: 8, npc: 5,
    };
  }
  return {
    name: 'medium', label: 'Medium',
    maxDpr: isHandset ? Math.min(deviceDpr, 1.2) : Math.min(deviceDpr, 1.5),
    floorDpr: isHandset ? 0.7 : 1,
    draw: isHandset ? 96 : 220,
    fogNear: isHandset ? 38 : 90, fogFar: isHandset ? 108 : 280,
    far: isHandset ? 300 : 600,
    shadow: 1024, shadowRefresh: 4, skyOct: 2, pbrMaps: !isHandset,
    minimapEvery: 6, budget: 2, snapBudget: 42, aniso: 2, npc: 3,
  };
}
function trafficCountFor(name) {
  return name === 'low' ? 1 : name === 'medium' ? 2 : 4;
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
      // no MSAA on phones: big fill-rate saving, the lower pixel ratio hides it
      antialias: !isHandset,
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
  renderer.shadowMap.type = isHandset ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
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
      uStars: { value: 0 },
      uDay: { value: 1 },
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
      uniform float uStars;
      uniform float uDay;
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
        cloudCol *= mix(0.16, 1.0, uDay);
        col = mix(col, cloudCol, cloud * 0.88);
        // stars on a clear night
        vec2 sp = floor(dir.xz / (abs(dir.y) + 0.35) * 110.0);
        float star = step(0.9965, hash(sp + 7.3)) * smoothstep(0.02, 0.22, dir.y);
        col += vec3(0.85, 0.9, 1.0) * star * uStars * (1.0 - cloud * 0.85) * 1.4;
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

  // Soft warm glow that stands in for the street lamps around the player at night.
  const streetGlow = new THREE.PointLight(0xffd7a0, 0, 32, 1.7);
  streetGlow.position.set(0, 6, 0);
  scene.add(streetGlow);

  loadingText.textContent = 'Loading Karachi street textures and 3D models...';
  await nextFrame();

  const textures = await createTextures(renderer.capabilities.getMaxAnisotropy(), quality.aniso);
  const materials = createMaterials(textures);
  timeUniform.value = 0;

  // Day/night cycle, weather and prayer times for Karachi (?t=18.5 starts at 18:30)
  const urlT = parseFloat(params.get('t'));
  const dayNight = new DayNight({
    skyMat, sun, hemi, scene, renderer, sky, materials,
    startHour: Number.isFinite(urlT) ? urlT : 15 + 40 / 60,
    timeScale: params.get('fast') === '1' ? 1 / 6 : 1 / 60,
  });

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

  // Recoloured clothes / skin / hair versions of the player texture atlas, so
  // the NPCs still use the player's own character model but nobody looks the
  // same: different kameez, trousers, skin tones, kids, ladies and elders.
  loadingText.textContent = 'Dressing the people of Karachi...';
  await nextFrame();
  const lookLoader = new THREE.TextureLoader();
  const lookBase = `${import.meta.env.BASE_URL}models/npc_look_`;
  const looks = (await Promise.all(
    Array.from({ length: 14 }, (_, i) => lookLoader.loadAsync(`${lookBase}${i}.jpg`).catch(() => null))
  )).filter(Boolean);
  for (const t of looks) {
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(4, quality.aniso);
    t.needsUpdate = true;
  }
  // NPCs clone the player's own character model (same body, walk cycle and idle pose)
  const npcs = new KarachiNpcs(scene, {
    source: player.source,
    animations: player.animations,
    standPose: player.standPose,
    looks,
  });
  npcs.setMaxActive(quality.npc);

  // Sound (synthesised city, car, walk and weather sounds + device voices)
  const audio = new GameAudio();
  // Every spoken line also appears as a text bar at the bottom of the screen,
  // with the speaker's name, so the talk is readable even when sound is off.
  let subtitleTimer = 0;
  function showSubtitle(name, line, extra = 0) {
    if (!subtitleEl) return;
    subtitleNameEl.textContent = name || '';
    subtitleTextEl.textContent = line.ro || line.ur || '';
    if (subtitleUrduEl) subtitleUrduEl.textContent = line.ur && line.ro ? line.ur : '';
    subtitleEl.classList.remove('hidden');
    const len = (line.ro || line.ur || '').length;
    const ms = Math.max(3800, len * 95 + 2100 + extra);
    subtitleTimer = ms;
  }
  npcs.onSpeak = (line, x, z, seed, voice) => {
    const dist = Math.hypot(x - state.pos.x, z - state.pos.z);
    if (dist > VOICE_RANGE) return;
    const spoke = dayNight.events.length ? false : audio.speakNpc(line, dist, seed, voice || {});
    // The text always comes with the voice (or while muted).
    if (spoke !== false || audio.muted) showSubtitle(voice?.name || '', line);
  };

  // Enterable home and Jamia Masjid prayer hall
  const interiors = buildInteriors(scene, materials, streamer, world.colliders);

  // Traffic and drivable parked cars / rickshaws / bikes
  const vehicles = new VehicleSystem({
    scene,
    models: world.models,
    roads: world.mapData.roads,
    colliders: world.colliders,
    audio,
    parked: world.mapData.vehicles,
  });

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

  // Start audio on the first tap, click or key press; sound button toggles mute
  const unlockAudio = () => audio.unlock();
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);
  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    const muted = audio.setMuted(!audio.muted);
    soundBtn.classList.toggle('muted', muted);
    soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    showToast(muted ? 'Sound off' : 'Sound on', 1.4);
  });
  soundBtn.addEventListener('pointerdown', (e) => e.stopPropagation());

  const keys = new Set();
  const input = { jx: 0, jy: 0, runTouch: false, gas: false, brake: false, steerL: false, steerR: false };
  let jumpQueued = false;
  let actionQueued = false;
  let hornQueued = false;
  let stepAcc = 0;
  let lookId = null;
  let lastLookX = 0;
  let lastLookY = 0;

  const MOVE_KEYS = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'ShiftLeft', 'ShiftRight', 'Space', 'KeyF', 'KeyH', 'KeyM',
  ]);

  window.addEventListener('keydown', (e) => {
    if (!MOVE_KEYS.has(e.code)) return;
    e.preventDefault();
    if (e.code === 'Space') {
      if (!e.repeat) jumpQueued = true;
    }
    if (e.code === 'KeyF' && !e.repeat) actionQueued = true;
    if (e.code === 'KeyH' && !e.repeat) hornQueued = true;
    if (e.code === 'KeyM' && !e.repeat) soundBtn.click();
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

  // --- driving buttons (touch): steer left/right, gas, brake, horn ---
  function holdDriveBtn(id, onDown, onUp) {
    const el = document.getElementById(id);
    if (!el) return;
    let pid = null;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pid = e.pointerId;
      onDown();
      el.classList.add('active');
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    const end = (e) => {
      if (pid !== null && e.pointerId !== undefined && e.pointerId !== pid) return;
      pid = null;
      if (onUp) onUp();
      el.classList.remove('active');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  holdDriveBtn('gasBtn', () => { input.gas = true; }, () => { input.gas = false; });
  holdDriveBtn('brakeBtn', () => { input.brake = true; }, () => { input.brake = false; });
  holdDriveBtn('steerLBtn', () => { input.steerL = true; }, () => { input.steerL = false; });
  holdDriveBtn('steerRBtn', () => { input.steerR = true; }, () => { input.steerR = false; });
  holdDriveBtn('hornBtn', () => { hornQueued = true; });
  for (const id of ['gasBtn', 'brakeBtn', 'steerLBtn', 'steerRBtn', 'hornBtn']) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', (e) => e.preventDefault());
  }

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

  function clearHoldInputs() {
    input.gas = false; input.brake = false; input.steerL = false; input.steerR = false;
    input.runTouch = false;
    runBtn.classList.remove('active');
    jumpBtn.classList.remove('active');
    for (const id of ['gasBtn', 'brakeBtn', 'steerLBtn', 'steerRBtn', 'hornBtn']) {
      const el = document.getElementById(id);
      if (el) el.classList.remove('active');
    }
  }
  window.addEventListener('blur', () => {
    keys.clear();
    resetJoystick();
    clearHoldInputs();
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
    // The city clamp only applies outdoors. The home and masjid interiors sit
    // far outside the city bounds (x around 500-570); clamping there used to
    // yank the player to the edge of the map on the first step indoors.
    if (state.pos.x < 300) {
      state.pos.x = clamp(state.pos.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
      state.pos.z = clamp(state.pos.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
    }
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
    const runHeld = keys.has('ShiftLeft') || keys.has('ShiftRight') || input.runTouch;

    // ---- Driving: steer the car / rickshaw / bike and follow with the camera ----
    if (vehicles.driving) {
      // PUBG-style touch control: the left joystick steers and drives (push it
      // up to go, pull it down to brake/reverse), the right side has GAS,
      // BRAKE and HORN; keyboard WASD still works on desktop.
      const joyThrottle = -iy > 0.12 ? -iy : 0;
      const joyBrake = iy > 0.55 && !input.gas;
      const throttle = clamp((input.gas ? 1 : 0) + joyThrottle, -1, 1);
      const steer = clamp(ix + (input.steerR ? 1 : 0) - (input.steerL ? 1 : 0), -1, 1);
      const d2 = vehicles.drive(dt, { throttle, steer, brake: input.brake || joyBrake, boost: runHeld, px: state.pos.x, pz: state.pos.z });
      if ((jumpQueued || hornQueued) && audio) {
        audio.horn(d2.isBike ? 0.22 : 0.36);
      }
      jumpQueued = false;
      hornQueued = false;
      state.pos.x = d2.x;
      state.pos.z = d2.z;
      state.y = 0;
      state.vy = 0;
      state.grounded = true;
      state.speed = Math.abs(d2.speed);
      state.running = runHeld && state.speed > 8;
      state.facing = d2.heading;
      // Keep the character visible as the rider on bikes and the driver in cars.
      player.root.visible = true;
      player.blob.visible = false;
      // In a car the driver sits on the right-hand seat (Pakistan right-hand drive).
      // The seat height follows the car body so the driver's head sits in the
      // window and is visible in tall pickups and SUVs too.
      let pvx = d2.x;
      let pvz = d2.z;
      if (!d2.isBike) {
        const off = 0.36 * ((d2.parked?.width || 1.8) / 1.8);
        pvx -= Math.cos(d2.heading) * off;
        pvz += Math.sin(d2.heading) * off;
      }
      const rideY = d2.isBike ? -0.17 : clamp((d2.parked?.height || 1.5) - 2.06, -0.5, 0.0);
      player.update(dt, {
        x: pvx, y: 0, z: pvz, facing: d2.heading, speed: 0, running: false, grounded: true, vy: 0,
        ride: d2.isBike ? 'bike' : 'car', steer: d2.steer, rideY,
      });
      // camera swings behind the vehicle
      const wantYaw = d2.heading + Math.PI;
      let dyaw = wantYaw - state.yaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      state.yaw += dyaw * Math.min(1, dt * (Math.abs(d2.speed) > 1.5 ? 5 : 2.2));
      state.pitch = clamp(state.pitch, 0.12, 0.42);
      return;
    }
    if (!player.root.visible) player.root.visible = true;
    if (!player.blob.visible) player.blob.visible = true;

    const strength = mag < 0.1 ? 0 : clamp((mag - 0.1) / 0.8, 0, 1);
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

    // footsteps on the ground while walking or running
    if (state.grounded && state.speed > 0.6) {
      stepAcc += state.speed * dt;
      if (stepAcc > (state.running ? 2.2 : 1.65)) {
        stepAcc = 0;
        audio.footstep(state.running);
      }
    } else {
      stepAcc = 0;
    }
  }

  function updateCamera(dt, snap = false) {
    // GTA-style over-the-shoulder follow camera: close, low and slightly to the right.
    const drive = vehicles.driving;
    const tx = state.pos.x;
    const ty = state.y + (drive ? (drive.isBike ? 1.15 : 1.4) : 1.48);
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
    const desired = CAM_BASE + (drive ? drive.spec.cam : (state.running ? 0.45 : 0)) + clamp(state.speed * 0.02, 0, 0.3);

    // pull the camera in when a building, wall or parked vehicle would block the view
    let allowed = desired;
    for (let i = 2; i <= 30; i++) {
      const d = (desired * i) / 30;
      const px = aimX + ox * d;
      const py = aimY + oy * d;
      const pz = aimZ + oz * d;
      let hit = false;
      for (const c of world.colliders) {
        if (drive && c === drive.collider) continue;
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

    const targetFov = state.baseFov + (drive ? clamp((state.speed - 6) * 0.5, 0, 8) : (state.running ? 3 : 0));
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

  function currentLocation(x, z) {
    return interiors.locate(x, z) || world.getLocationName(x, z);
  }

  function teleportPlayer(x, z, yaw) {
    state.pos.set(x, 0, z);
    state.y = 0;
    state.vy = 0;
    state.grounded = true;
    state.speed = 0;
    state.yaw = yaw;
    state.facing = yaw + Math.PI;
    state.pitch = 0.2;
    camTarget.set(x, 1.48, z);
    state.camDist = CAM_BASE;
    updateCamera(0, true);
    streamer.update(x, z, 0, true);
  }

  // One context button (and the F key) drives cars, enters buildings and exits.
  let currentAction = null;
  let wasDriving = false;
  function updateDrivingUi() {
    const on = !!vehicles.driving;
    if (on === wasDriving) return;
    wasDriving = on;
    document.body.classList.toggle('driving', on);
    if (!on) clearHoldInputs();
    resetJoystick();
  }
  function refreshAction() {
    updateDrivingUi();
    let act = null;
    if (vehicles.driving) {
      act = { type: 'exit', label: 'EXIT ' + (vehicles.driving.isBike ? 'BIKE' : 'VEHICLE') };
    } else {
      const tr = interiors.nearestTrigger(state.pos.x, state.pos.z, 2.9);
      const pk = vehicles.nearestParked(state.pos.x, state.pos.z, 3.6);
      const dTr = tr ? Math.hypot(tr.x - state.pos.x, tr.z - state.pos.z) : 99;
      const dPk = pk ? Math.hypot(pk.group.position.x - state.pos.x, pk.group.position.z - state.pos.z) : 99;
      if (tr && dTr <= dPk) act = { type: 'enter', label: tr.label, trigger: tr };
      else if (pk) act = { type: 'drive', label: pk.type === 'motorcycle' || pk.type === 'moped' ? 'RIDE BIKE' : 'DRIVE', parked: pk };
    }
    currentAction = act;
    if (act) {
      if (actionBtn.textContent !== act.label) actionBtn.textContent = act.label;
      actionBtn.classList.remove('hidden');
    } else {
      actionBtn.classList.add('hidden');
    }
  }

  function doAction() {
    const act = currentAction;
    if (!act) return;
    if (act.type === 'exit') {
      const spot = vehicles.exit();
      if (spot) {
        state.pos.set(spot.x, 0, spot.z);
        state.facing = spot.heading;
        state.yaw = spot.heading + Math.PI;
        camTarget.set(spot.x, 1.48, spot.z);
        state.camDist = CAM_BASE;
        updateCamera(0, true);
        streamer.update(spot.x, spot.z, 0, true);
      }
      currentAction = null;
      actionBtn.classList.add('hidden');
      return;
    }
    if (act.type === 'drive') {
      const d = vehicles.enter(act.parked);
      if (!d) return;
      state.pos.set(d.x, 0, d.z);
      state.yaw = d.heading + Math.PI;
      state.pitch = 0.24;
      state.camDist = CAM_BASE + d.spec.cam;
      updateCamera(0, true);
      vehicles.setHeadlights(dayNight.nightF > 0.45);
      showToast(`Driving: ${act.parked.type}`, 1.8);
      showSubtitle('', { ro: 'Joystick: push up to go, left / right to steer. GAS and BRAKE on the right.' }, 800);
      return;
    }
    if (act.type === 'enter') {
      const tr = act.trigger;
      audio.door();
      teleportPlayer(tr.tx, tr.tz, tr.yaw);
      showToast(tr.id.startsWith('home') ? 'Home, Burns Road' : 'Jamia Masjid, prayer hall', 2.0);
    }
  }
  actionBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    doAction();
  });
  actionBtn.addEventListener('pointerdown', (e) => e.stopPropagation());

  function updateHud(dt) {
    locTimer -= dt;
    if (locTimer <= 0) {
      locTimer = 0.25;
      const name = currentLocation(state.pos.x, state.pos.z);
      if (name !== lastLocation) {
        lastLocation = name;
        locationEl.textContent = name;
        const discoverable = ['Burns Road', 'Empress Market', 'Mazar-e-Quaid', 'Teen Talwar, Clifton', 'Sea View, Clifton', 'Habib Bank Plaza', 'Korangi Industrial Area', 'Jamia Masjid', 'Shahrah-e-Faisal'];
        if (started && elapsed > 1.5 && discoverable.includes(name) && !visited.has(name)) {
          visited.add(name);
          showToast(`Discovered: ${name}`);
        }
      }
      // clock, weather, temperature and the next prayer time
      if (clockEl) clockEl.textContent = dayNight.clock;
      if (weatherEl && weatherEl.textContent !== dayNight.weather.name) weatherEl.textContent = dayNight.weather.name;
      if (tempEl) tempEl.textContent = `${dayNight.temp}\u00b0C`;
      if (prayerInfoEl) {
        const np = dayNight.nextPrayer();
        const text = `Next: ${np.name} ${formatClock(np.hour)}`;
        if (prayerInfoEl.textContent !== text) prayerInfoEl.textContent = text;
      }
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.remove('show');
    }
    if (subtitleTimer > 0) {
      subtitleTimer -= dt * 1000;
      if (subtitleTimer <= 0 && subtitleEl) subtitleEl.classList.add('hidden');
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

    if (actionQueued) {
      actionQueued = false;
      doAction();
    }
    refreshAction();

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
    // Day/night fog range and the number of moving traffic vehicles.
    dayNight.setQuality(quality);
    dayNight.refresh();
    vehicles.setTrafficCount(trafficCountFor(quality.name));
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

    // clock, sun, sky, weather and prayer times
    dayNight.update(dt);
    updatePlayer(dt);
    updateCamera(dt);
    // keep the sky dome centred on the camera so it is never clipped by the far plane
    sky.position.copy(camera.position);
    timeUniform.value = elapsed;
    world.update(elapsed);
    // local people walk, work and talk in Urdu while the player is near them
    // indoors the city is unloaded, so more of the jamaat / family can be shown
    const insideNow = interiors.locate(state.pos.x, state.pos.z);
    const npcCap = insideNow ? Math.max(quality.npc, quality.name === 'high' ? 8 : quality.name === 'medium' ? 5 : 4) : quality.npc;
    if (npcs.maxActive !== npcCap) npcs.setMaxActive(npcCap);
    npcs.setActiveRadius(insideNow ? (insideNow.startsWith('Home') ? 9 : 11) : 68);
    // people step aside / wait when a car or bike comes near
    npcs.setThreats(vehicles.getThreats());
    npcs.update(dt, elapsed, state.pos.x, state.pos.z);
    vehicles.npcPositions = npcs.getActivePositions();
    // moving traffic keeps to the left and slows down for the player and people
    vehicles.updateTraffic(dt, state.pos.x, state.pos.z, !!vehicles.driving, state.pos.x, state.pos.z);
    vehicles.setTrafficCount(trafficCountFor(quality.name));
    vehicles.setHeadlights(!!vehicles.driving && dayNight.nightF > 0.45);
    // stream cells in as the player moves, and release cells left far behind
    streamer.update(state.pos.x, state.pos.z, dt, false);

    // Azan at the five prayer times
    for (const ev of dayNight.events) {
      if (ev.type !== 'azan') continue;
      audio.azan(ev.prayer);
      const ur = { Fajr: 'الفجر', Zuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' }[ev.prayer] || '';
      showToast(`Azan-e-${ev.prayer} ${ur}`, 5);
      showSubtitle(`Azan-e-${ev.prayer} ${ur}`, {
        ro: 'Allahu Akbar, Allahu Akbar — hayya alas-salah, hayya alal-falah',
        ur: 'اللہ اکبر، اللہ اکبر — حی علی الصلاۃ، حی علی الفلاح',
      }, 9000);
    }
    dayNight.events.length = 0;

    // keep the sun/moon shadow frustum centred on the player; snap to reduce shimmer
    const sx = Math.round(state.pos.x / 4) * 4;
    const sz = Math.round(state.pos.z / 4) * 4;
    const sdir = dayNight.sunDir;
    sun.position.set(sx + sdir.x * 78, 6 + sdir.y * 78, sz + sdir.z * 78);
    streetGlow.position.set(state.pos.x, 6.2, state.pos.z);
    streetGlow.intensity = 70 * dayNight.nightF;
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

      // city / weather / engine ambience follows the scene
      audio.updateAmbient({
        traffic: 0.35 + Math.min(0.5, vehicles.trafficVisible * 0.09),
        cloud: dayNight.weather.cloud,
        wind: dayNight.weather.wind,
        rain: dayNight.weather.rain,
        speed: clamp(state.speed / 20, 0, 1),
      });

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
      lastLocation = currentLocation(state.pos.x, state.pos.z);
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
        location: currentLocation(state.pos.x, state.pos.z),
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
        clock: dayNight.clock,
        tod: dayNight.tod,
        day: dayNight.day,
        weather: dayNight.weather.name,
        temp: dayNight.temp,
        night: Math.round(dayNight.nightF * 100) / 100,
        prayerTimes: Object.fromEntries(Object.entries(dayNight.prayers).map(([k, v]) => [k, formatClock(v)])),
        nextPrayer: dayNight.nextPrayer(),
        driving: vehicles.driving ? { type: vehicles.driving.type, isBike: vehicles.driving.isBike, speed: Math.round(vehicles.driving.speed * 10) / 10 } : null,
        trafficVisible: vehicles.trafficVisible,
        trafficSlots: vehicles.traffic.length,
        interior: interiors.locate(state.pos.x, state.pos.z),
        action: currentAction ? { type: currentAction.type, label: currentAction.label } : null,
        audioStarted: audio.started,
        muted: audio.muted,
        speech: audio.speechOK || audio.nativeTTS,
        speechVoices: {
          urdu: !!(audio.urduVoice || audio.nativeUrdu),
          hindi: !!(audio.hindiVoice || audio.nativeHindi),
          arabic: !!(audio.arabicVoice || audio.nativeArabic),
          native: audio.nativeTTS,
          engine: audio.engine,
          voiceClips: audio.voiceIndex ? Object.keys(audio.voiceIndex).length : 0,
          azanClip: !!audio.azanBuffer,
        },
        playerVisible: player.root.visible,
        playerPos: { x: player.root.position.x, y: player.root.position.y, z: player.root.position.z },
        trafficDrivers: vehicles.traffic.filter((c) => c.visible && c.driver).length,
        looks: looks.length,
        subtitle: subtitleEl && !subtitleEl.classList.contains('hidden') ? subtitleTextEl.textContent : null,
        subtitleUrdu: subtitleUrduEl ? subtitleUrduEl.textContent : null,
        voiceRange: VOICE_RANGE,
      };
    },
    teleport(x, z, yaw = state.yaw) {
      if (vehicles.driving) vehicles.exit();
      teleportPlayer(x, z, yaw);
    },
    setTime(h) {
      dayNight.setTime(h);
      return { clock: dayNight.clock, night: dayNight.nightF, weather: dayNight.weather.name };
    },
    triggerAzan(prayer = 'Zuhr') {
      audio.azan(prayer);
      showToast(`Azan-e-${prayer}`, 5);
    },
    action() {
      refreshAction();
      doAction();
      return this.getState();
    },
    driveInput(throttle = 0, steer = 0, seconds = 1, boost = false, brake = false) {
      let left = seconds;
      while (left > 1e-6) {
        const dt = Math.min(1 / 60, left);
        const d2 = vehicles.drive(dt, { throttle, steer, brake, boost, px: state.pos.x, pz: state.pos.z });
        if (!d2) break;
        state.pos.x = d2.x;
        state.pos.z = d2.z;
        state.yaw = d2.heading + Math.PI;
        player.update(dt, {
          x: d2.x, y: 0, z: d2.z, facing: d2.heading, speed: 0, running: false, grounded: true, vy: 0,
          ride: d2.isBike ? 'bike' : 'car', steer: d2.steer,
          rideY: d2.isBike ? -0.17 : clamp((d2.parked?.height || 1.5) - 2.06, -0.5, 0.0),
        });
        updateCamera(dt);
        left -= dt;
      }
      return this.getState();
    },
    enterVehicle() {
      const pk = vehicles.nearestParked(state.pos.x, state.pos.z, 6);
      if (!pk) return { ok: false };
      const d = vehicles.enter(pk);
      if (d) { state.pos.set(d.x, 0, d.z); state.yaw = d.heading + Math.PI; updateCamera(0, true); }
      return { ok: !!d, type: pk.type };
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
    audio,
    dayNight,
    vehicles,
    interiors,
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
