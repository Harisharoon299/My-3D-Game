// Karachi Anda Burger Point — first-person step-by-step street food cooking game.
import * as THREE from 'three';
import './style.css';
import { createWorld, STATIONS } from './world.js';
import { createCustomer, LOOK_PRESETS, WORKER_LOOKS } from './Characters.js';
import { AudioFx } from './Audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const forceTouch = params.get('touch');
const isTouch = forceTouch === '1' || (forceTouch !== '0' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0));
const isPhone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
document.body.classList.toggle('touch', isTouch);

// ------------------------------------------------------------------ constants
const ITEMS = {
  anda: { id: 'anda', name: 'Anda Burger', urdu: 'انڈا برگر', price: 120, eggs: 1, cheese: false, basePatience: 80 },
  double: { id: 'double', name: 'Double Anda Burger', urdu: 'ڈبل انڈا برگر', price: 180, eggs: 2, cheese: false, basePatience: 86 },
  cheese: { id: 'cheese', name: 'Cheese Anda Burger', urdu: 'چیز انڈا برگر', price: 220, eggs: 1, cheese: true, basePatience: 84 },
};
const STEP_ORDER = ['bun', 'toast', 'eggs', 'fry', 'toppings', 'assemble', 'pickup', 'serve'];
const STEP_TITLE = {
  bun: 'Bun uthao', toast: 'Bun toast karo', eggs: 'Anda uthao', fry: 'Anda fry karo',
  toppings: 'Toppings dalo', assemble: 'Burger jodo', pickup: 'Parcel uthao', serve: 'Customer ko serve karo',
};
const STATION_TITLES = { bun: 'Bun Tray', egg: 'Egg Crate', tawa: 'Tawa', prep: 'Prep Board' };
const HINTS = {
  bun: 'Bun Tray (left) par dekho aur E / USE dabao.',
  toast: 'Tawa par dekho, E / USE daba kar rakho, perfect zone par chhoro.',
  eggs: 'Egg Crate par dekho aur E / USE dabao.',
  fry: 'Tawa par dekho, E / USE daba kar rakho, perfect zone par chhoro.',
  toppings: 'Prep Board par dekho aur topping dalo.',
  assemble: 'Prep Board par dekho aur burger jodo.',
  pickup: 'Prep Board se packed burger uthao.',
  serve: 'Customer ki taraf dekho phir E / USE dabao.',
};
const TOPPING_LABELS = ['Pyaz dalo', 'Ketchup lagao', 'Chatni lagao', 'Masala chhidko', 'Cheese slice rakho'];
const NEED = { bun: 'bun', toast: 'tawa', eggs: 'egg', fry: 'tawa', toppings: 'prep', assemble: 'prep', pickup: 'prep', serve: 'customer' };
const SLOTS = [new THREE.Vector3(-0.9, 0, -1.42), new THREE.Vector3(-2.05, 0, -2.12), new THREE.Vector3(0.25, 0, -2.18)];
const DOOR_X = 3.075;
const EAT_TIME = 9.5;
const TIERS = {
  low: { label: 'Low', dprPhone: 0.7, dprDesktop: 0.85, shadow: 0, shadowEvery: 1, fogFar: 36, stars: 0.35, extraLights: false, detail: false, note: 'Sab se tez: koi shadow nahi, halki lighting.' },
  medium: { label: 'Medium', dprPhone: 1.0, dprDesktop: 1.25, shadow: 1024, shadowEvery: 2, fogFar: 48, stars: 0.7, extraLights: false, detail: true, note: 'Santulit: 1024 shadow, aas-paas ki saari cheezen.' },
  high: { label: 'High', dprPhone: 1.5, dprDesktop: 2.0, shadow: 2048, shadowEvery: 1, fogFar: 64, stars: 1, extraLights: true, detail: true, note: 'Behtareen look: 2048 shadow, extra lights, poori tafseel.' },
};
const SAVE_KEY = 'anda-burger-shop-v1';
const QUALITY_KEY = 'anda-burger-quality';
const PERSIST_KEYS = ['day', 'cash', 'bestCash', 'servedToday', 'target', 'orderCount', 'ratingSum', 'ratingCount', 'streak', 'bestStreak', 'earnedToday', 'servedTotal', 'perfectTotal'];

function defaults() {
  return { day: 1, cash: 0, bestCash: 0, servedToday: 0, target: 5, orderCount: 0, ratingSum: 0, ratingCount: 0, streak: 0, bestStreak: 0, earnedToday: 0, servedTotal: 0, perfectTotal: 0 };
}
function loadSave() {
  if (params.get('fresh') === '1') return null;
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || typeof d !== 'object') return null;
    const out = {};
    for (const k of PERSIST_KEYS) {
      if (typeof d[k] === 'number' && Number.isFinite(d[k]) && d[k] >= 0) out[k] = d[k];
    }
    return Object.keys(out).length ? out : null;
  } catch (e) { return null; }
}
function saveGame() {
  try {
    const out = {};
    for (const k of PERSIST_KEYS) out[k] = state[k];
    localStorage.setItem(SAVE_KEY, JSON.stringify(out));
  } catch (e) { /* storage can be blocked in private mode */ }
}
function rs(n) { return 'Rs ' + Math.round(n).toLocaleString('en-US'); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function dayTitle(day) { return day >= 4 ? 'Karachi Famous' : day >= 2 ? 'Chalta Dhaba' : 'Naya Tapri'; }
function dayLevel(day) { return day >= 4 ? 3 : day >= 2 ? 2 : 1; }
function formatRating() {
  const s = state.ratingCount ? state.ratingSum / state.ratingCount : 5;
  return s.toFixed(1);
}

// ------------------------------------------------------------------ runtime state
const state = Object.assign(defaults(), loadSave() || {});
const initialSave = loadSave();
if (state.servedToday >= state.target) {
  state.day += 1; state.servedToday = 0; state.earnedToday = 0; state.target = Math.min(8, 5 + state.day - 1);
}
state.target = clamp(state.target, 5, 8);
state.day = Math.max(1, Math.round(state.day));
state.phase = 'boot';
state.modalOpen = false;
state.started = false;
state.dayEnding = false;
state.dayEndTimer = 0;
state.firstOrderOfDay = true;
state.nextSpawn = 1.0;
state.order = null;
state.step = 0;
state.orderSerial = 0;
state.customerSerial = 0;
state.time = 0;
state.shiftTime = 0;
state.introT = 1;
state.yaw = 0;
state.pitch = -0.2;
state.aim = null;
state.holding = false;
state.cook = null;
state.bestStreakToday = 0;
let lastHintAt = -10;

const audio = new AudioFx();
let world = null;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x3a2a3c, 14, 48);
const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.05, 180);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: !isPhone, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.setSize(window.innerWidth, window.innerHeight, false);

const raycaster = new THREE.Raycaster();
const NDC0 = new THREE.Vector2(0, 0);
const _v = new THREE.Vector3();
const tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
const tmpQ = new THREE.Quaternion();
const introStart = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
const player = { x: -0.55, z: 1.72, vx: 0, vz: 0, bob: 0, running: false };
const keys = Object.create(null);
const joy = { x: 0, y: 0, active: false, id: null };
let dragLook = { id: null, x: 0, y: 0, moved: 0, mouse: false };

// DOM refs
const introEl = $('intro'), hud = $('hud'), worldUi = $('worldUi'), ticket = $('ticket'), ticketEmpty = $('ticketEmpty'), ticketBody = $('ticketBody');
const ticketNo = $('ticketNo'), ticketCust = $('ticketCust'), ticketPatience = $('ticketPatience'), ticketItem = $('ticketItem'), ticketPrice = $('ticketPrice'), ticketUrdu = $('ticketUrdu'), patienceBar = $('patienceBar');
const guide = $('guide'), prompt = $('prompt'), promptKey = $('promptKey'), promptTitle = $('promptTitle'), promptSub = $('promptSub'), meter = $('meter'), meterFill = $('meterFill'), reticle = $('reticle');
const toast = $('toast'), dayModal = $('dayModal'), qualityPanel = $('qualityPanel'), qualityNote = $('qualityNote');
const useBtn = $('useBtn'), useBtnLabel = $('useBtnLabel'), joystick = $('joystick'), joystickKnob = $('joystickKnob');
const cashText = $('cashText'), dayChip = $('dayChip'), servedText = $('servedText'), ratingText = $('ratingText'), levelText = $('levelText'), streakText = $('streakText');
const startBtnText = $('startBtnText'), resetBtn = $('resetBtn'), bestCashEl = $('bestCash');

// ------------------------------------------------------------------ customers + static people
const customers = [];
const queue = [];
let seats = [];
let chaiWala = null, chaiCustomer = null;
const workers = [];

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
}

function pickItem(force) {
  if (force && ITEMS[force]) return ITEMS[force];
  const r = Math.random();
  if (state.day >= 3 && r < 0.26) return ITEMS.cheese;
  if (state.day >= 2 && r < 0.58) return ITEMS.double;
  return ITEMS.anda;
}

function pickPreset() {
  // Prefer a look that is not already at the counter.
  const used = new Set(customers.map((c) => c.preset.name));
  const free = LOOK_PRESETS.filter((l) => !used.has(l.name));
  const pool = free.length ? free : LOOK_PRESETS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function setBubble(c, mode, main = '', sub = '') {
  c.bubbleMode = mode;
  if (mode === 'none') { c.bubbleEl.style.display = 'none'; return; }
  c.bubbleEl.className = 'cust-bubble' + (mode === 'queue' ? ' queue' : mode === 'happy' ? ' happy' : mode === 'angry' ? ' angry' : '');
  c.bubbleEl.innerHTML = main + (sub ? `<small>${sub}</small>` : '');
  c.bubbleEl.style.display = 'block';
}

function spawnCustomer(forceItem = null, forcePreset = null, ignoreDayOneRule = false) {
  const preset = forcePreset || pickPreset();
  const ch = createCustomer(preset);
  const side = Math.random() < 0.5 ? -1 : 1;
  // Customers come in from the sidewalk and walk up to the counter first.
  ch.group.position.set(side * 9.2, 0, -3.9);
  scene.add(ch.group);
  const el = document.createElement('div');
  el.className = 'cust-bubble'; el.style.display = 'none';
  worldUi.appendChild(el);
  ch.parts.hit.userData.customerHit = true;
  const c = {
    id: ++state.customerSerial, preset, name: preset.name, ch, group: ch.group, hit: ch.parts.hit, bubbleEl: el,
    state: 'toQueue', slot: -1, target: SLOTS[0].clone(), speed: 2.2 + Math.random() * 0.22,
    itemChoice: null, bubbleMode: 'none', bubbleTimer: 0, talkT: 0, cheer: 0, moving: false, bubbleHidden: false,
    seat: null, path: null, pathI: 0, eatT: 0,
  };
  c.itemChoice = (!ignoreDayOneRule && state.firstOrderOfDay) ? ITEMS.anda : pickItem(forceItem);
  if (!ignoreDayOneRule && state.firstOrderOfDay) state.firstOrderOfDay = false;
  if (forceItem && ITEMS[forceItem]) c.itemChoice = ITEMS[forceItem];
  ch.parts.hit.userData.customer = c;
  customers.push(c);
  queue.push(c);
  assignSlots();
  setBubble(c, 'none');
  return c;
}

function assignSlots() {
  queue.forEach((c, i) => {
    c.slot = i;
    c.target.copy(SLOTS[Math.min(i, 2)]);
    if (c.state === 'leaving' || c.state === 'ordering' || c.state === 'toSeat' || c.state === 'seated' || c.state === 'eating') return;
    c.state = 'toQueue';
    c.path = null;
    if (i === 0) setBubble(c, 'queue', 'Mera number?');
    else if (i === 1) setBubble(c, 'queue', 'Line me hoon...');
    else setBubble(c, 'none');
  });
}

function exitFor(c) {
  const side = c.group.position.x < 0 ? -1 : 1;
  return new THREE.Vector3(side * 8.4, 0, -3.95);
}

// Free steel-table seat nearest to the back first, so the hall fills like the reference.
function claimSeat(c) {
  if (!seats.length) return null;
  let best = null, score = -1;
  for (const s of seats) {
    if (s.occupied) continue;
    const sc = s.z + Math.random() * 0.4;
    if (sc > score) { score = sc; best = s; }
  }
  if (!best) best = seats.find((s) => !s.occupied) || null;
  if (best) { best.occupied = true; c.seat = best; }
  return best;
}

function releaseSeat(c, clearFood = true) {
  if (!c.seat) return null;
  const s = c.seat;
  if (clearFood) world.setTableFood(s.index, false);
  s.occupied = false;
  c.seat = null;
  return s;
}

function seatPreZ(seat) { return Math.min(seat.z + 0.55, 8.45); }

function seatPath(seat) {
  const pz = seatPreZ(seat);
  return [
    new THREE.Vector3(DOOR_X, -0.9, 0), new THREE.Vector3(DOOR_X, 0.45, 0),
    new THREE.Vector3(DOOR_X, pz, 0), new THREE.Vector3(seat.x, pz, 0), new THREE.Vector3(seat.x, seat.z, 0),
  ].map((v) => new THREE.Vector3(v.x, 0, v.y));
}

function exitPathFromSeat(seat) {
  const pz = seatPreZ(seat);
  const side = DOOR_X + 1.1;
  return [
    new THREE.Vector3(seat.x, pz), new THREE.Vector3(DOOR_X, pz), new THREE.Vector3(DOOR_X, 0.45),
    new THREE.Vector3(DOOR_X, -0.9), new THREE.Vector3(side, -2.4), new THREE.Vector3(side + 3.6, -4.1),
  ];
}

function stepPath(c, dt) {
  while (c.path && c.pathI < c.path.length) {
    const t = c.path[c.pathI];
    const dx = t.x - c.group.position.x, dz = t.z - c.group.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.07) { c.pathI++; continue; }
    const step = Math.min(d, c.speed * dt);
    c.group.position.x += (dx / d) * step;
    c.group.position.z += (dz / d) * step;
    c.group.rotation.y = lerpAngle(c.group.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8));
    c.moving = true;
    return false;
  }
  c.moving = false;
  c.path = null;
  return true;
}

function removeCustomer(index) {
  const c = customers[index];
  if (c.seat) releaseSeat(c, true);
  scene.remove(c.group);
  if (c.bubbleEl) c.bubbleEl.remove();
  customers.splice(index, 1);
}

// Remove diners from the previous day when a new day starts.
function clearDiners() {
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i];
    if (c.state === 'eating' || c.state === 'leaving') { releaseSeat(c, true); removeCustomer(i); }
  }
}

function resetCookState(item) {
  return {
    bunTaken: false,
    toast: { p: 0, state: 'idle', perfect: false, started: false },
    eggsTaken: 0, eggsRequired: item ? item.eggs : 1,
    fry: { p: 0, state: 'idle', perfect: false, started: false },
    toppingIdx: 0, assemble: 0, wrapped: false, parcelPicked: false, holdLock: false,
  };
}

function startOrder(c) {
  if (state.order || queue[0] !== c) return;
  const item = c.itemChoice || pickItem();
  c.orderItem = item;
  state.orderCount++;
  const patience = Math.max(48, item.basePatience - (state.day - 1) * 4);
  state.order = { customer: c, item, number: state.orderCount, patience, maxPatience: patience };
  state.step = 0;
  state.holdLock = false;
  state.holding = false;
  state.cook = resetCookState(item);
  world.resetAll();
  world.held.show(null);
  audio.sizzle(false);
  claimSeat(c);
  c.state = 'ordering'; c.talkT = 2.0; c.bubbleHidden = false; c.cheer = 0;
  setBubble(c, 'order', `${c.name}: Ek ${item.name} bana do!`, item.urdu);
  audio.orderBell();
  ticket.classList.remove('idle', 'hurry');
  ticketEmpty.classList.add('hidden'); ticketBody.classList.remove('hidden');
  ticketNo.textContent = 'ORDER #' + state.order.number;
  ticketCust.textContent = c.name;
  ticketItem.textContent = item.name;
  ticketPrice.textContent = rs(item.price);
  ticketUrdu.textContent = item.urdu;
  patienceBar.style.width = '100%';
  ticketPatience.textContent = Math.ceil(patience) + 's';
  guide.classList.remove('hidden');
  updateGuide();
  updateStats();
  showToast(`${c.name} ka order: ${item.name} — ${rs(item.price)}`, 'info', 2200);
  updatePrompt(true);
}

function updateTicketIdle() {
  ticket.classList.add('idle'); ticket.classList.remove('hurry');
  ticketEmpty.classList.remove('hidden'); ticketBody.classList.add('hidden');
  guide.classList.add('hidden');
}

function addRating(n) {
  state.ratingSum += n; state.ratingCount++;
}

function serveCustomer(c) {
  const o = state.order;
  if (!o || o.customer !== c) return false;
  const ratio = clamp(o.patience / o.maxPatience, 0, 1);
  const perfects = (state.cook.toast.perfect ? 1 : 0) + (state.cook.fry.perfect ? 1 : 0);
  const rating = clamp(3 + Math.round(ratio * 1.35 + perfects * 0.33), 1, 5);
  let tip = 0;
  if (ratio > 0.12) tip = Math.round(o.item.price * (0.08 + 0.17 * ratio) + perfects * 8);
  state.streak++;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  let bonus = 0;
  if (state.streak % 3 === 0) bonus = 20;
  const total = o.item.price + tip + bonus;
  state.cash += total; state.earnedToday += total;
  state.servedToday++; state.servedTotal++; state.perfectTotal += perfects;
  state.bestCash = Math.max(state.bestCash, state.cash);
  addRating(rating);
  const ref = _v.copy(c.group.position).add(new THREE.Vector3(0, (c.group.position.y + 1.95 * c.preset.height + 0.25), 0));

  world.setParcelOnBoard(false);
  world.held.show(null);
  state.order = null; state.step = 0; state.holding = false; state.cook = resetCookState(null);
  world.resetAll(); audio.sizzle(false);
  // The diner stays at the table and eats the burger, then gets up and leaves.
  c.state = 'eating'; c.eatT = EAT_TIME; c.cheer = 1; c.bubbleTimer = 2.9; c.talkT = 0; c.speed = 2.05; c.moving = false;
  c.ch.setParcel(false); c.ch.setEating(true);
  if (c.seat) world.setTableFood(c.seat.index, true);
  setBubble(c, 'happy', 'Shukriya bhai! Zabardast burger!', 'بہت مزیدار!');
  queue.shift();
  assignSlots();
  if (state.nextSpawn < 1.6) state.nextSpawn = 1.6 + Math.random() * 0.8;
  if (state.servedToday >= state.target && queue.length === 0) {
    state.dayEnding = true; state.dayEndTimer = 1.5;
  }
  updateTicketIdle();
  updateStats();
  saveGame();
  audio.cash(); audio.happy();
  floatCash(ref, `+${rs(total)}`, [tip ? `Tip ${rs(tip)}` : '', bonus ? `Streak bonus ${rs(bonus)}` : '', `${'★'.repeat(rating)}`].filter(Boolean).join('  '));
  showToast(`${c.name} khush! +${rs(total)}${tip ? ` (tip ${rs(tip)})` : ''} ${'★'.repeat(rating)}`, 'good', 2600);
  return true;
}

function expireOrder(c) {
  const o = state.order;
  if (!o || o.customer !== c) return;
  state.order = null; state.step = 0; state.holding = false; state.cook = resetCookState(null);
  world.resetAll(); world.held.show(null); audio.sizzle(false);
  state.streak = 0;
  addRating(1);
  const seat = releaseSeat(c, true);
  c.state = 'leaving'; c.speed = 2.15; c.bubbleTimer = 2.4; c.talkT = 0; c.cheer = 0; c.moving = false;
  c.ch.setParcel(false); c.ch.setEating(false);
  if (seat) { c.path = exitPathFromSeat(seat); c.pathI = 0; }
  else { c.path = null; c.target.copy(exitFor(c)); }
  setBubble(c, 'angry', 'Bohat der kar di! Main ja raha hoon.', 'بہت دیر کر دی!');
  queue.shift();
  assignSlots();
  if (state.nextSpawn < 1.8) state.nextSpawn = 1.8 + Math.random() * 0.8;
  updateTicketIdle();
  updateStats();
  saveGame();
  audio.fail();
  showToast(`${c.name} naraz ho gaya! Order late ho gaya.`, 'bad', 2600);
}

function floatCash(worldPos, main, sub) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const el = document.createElement('div');
  el.className = 'float-cash';
  el.innerHTML = main + (sub ? `<small>${sub}</small>` : '');
  el.style.left = ((_v.x * 0.5 + 0.5) * window.innerWidth).toFixed(0) + 'px';
  el.style.top = ((-_v.y * 0.5 + 0.5) * window.innerHeight - 40).toFixed(0) + 'px';
  worldUi.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

function finishMeal(c) {
  const seat = releaseSeat(c, true);
  c.ch.setEating(false);
  c.state = 'leaving'; c.speed = 2.05; c.cheer = 0; c.talkT = 0; c.moving = false; c.bubbleTimer = 0;
  if (seat) { c.path = exitPathFromSeat(seat); c.pathI = 0; }
  else { c.path = null; c.target.copy(exitFor(c)); }
  setBubble(c, 'none');
}

function updateCustomers(dt) {
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i];
    if (c.state === 'toQueue') {
      const dx = c.target.x - c.group.position.x, dz = c.target.z - c.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.06) {
        c.moving = false; c.state = 'atQueue';
        if (queue[0] === c && !state.order) startOrder(c);
        else if (c.slot >= 1) setBubble(c, 'queue', c.slot === 1 ? 'Mera number?' : 'Line me hoon...');
      } else {
        const step = Math.min(d, c.speed * dt);
        c.group.position.x += (dx / d) * step; c.group.position.z += (dz / d) * step;
        c.group.rotation.y = lerpAngle(c.group.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8));
        c.moving = true;
      }
    } else if (c.state === 'atQueue') {
      c.moving = false;
    } else if (c.state === 'ordering') {
      c.moving = false;
      if (c.talkT > 0) c.talkT = Math.max(0, c.talkT - dt);
      // After placing the order the customer walks through the glass door to a free table.
      if (c.talkT <= 0 && state.order && state.order.customer === c) {
        setBubble(c, 'none');
        c.state = 'toSeat'; c.speed = 2.0; c.path = seatPath(c.seat); c.pathI = 0; c.moving = true;
      }
    } else if (c.state === 'toSeat') {
      if (stepPath(c, dt)) {
        if (c.seat) {
          c.group.position.set(c.seat.x, 0, c.seat.z);
          c.group.rotation.y = c.seat.rot;
          c.state = 'seated'; c.moving = false;
          setBubble(c, 'queue', 'Bhai jaldi banao!');
        } else { c.state = 'seated'; c.moving = false; }
      }
    } else if (c.state === 'seated') {
      c.moving = false;
      if (c.seat) c.group.rotation.y = lerpAngle(c.group.rotation.y, c.seat.rot, Math.min(1, dt * 8));
    } else if (c.state === 'eating') {
      c.moving = false;
      c.eatT -= dt;
      c.cheer = Math.max(0, c.cheer - dt * 0.55);
      if (c.bubbleTimer > 0) {
        c.bubbleTimer -= dt;
        if (c.bubbleTimer <= 0) setBubble(c, 'none');
      }
      if (c.eatT < EAT_TIME - 2.2 && c.eatT > 1.4 && c.bubbleMode === 'none') setBubble(c, 'happy', 'Wah! Kya swaad hai!', 'واہ! کیا ذائقہ ہے!');
      if (c.eatT <= 1.4 && c.bubbleMode === 'happy') setBubble(c, 'none');
      if (c.eatT <= 0) finishMeal(c);
    } else if (c.state === 'leaving') {
      c.cheer = Math.max(0, c.cheer - dt * 0.55);
      if (c.bubbleMode === 'happy' || c.bubbleMode === 'angry') {
        c.bubbleTimer -= dt;
        if (c.bubbleTimer <= 0) setBubble(c, 'none');
      }
      if (c.path) {
        if (stepPath(c, dt)) { removeCustomer(i); continue; }
      } else {
        const dx = c.target.x - c.group.position.x, dz = c.target.z - c.group.position.z, d = Math.hypot(dx, dz);
        if (d < 0.08) { removeCustomer(i); continue; }
        const step = Math.min(d, c.speed * dt);
        c.group.position.x += (dx / d) * step; c.group.position.z += (dz / d) * step;
        c.group.rotation.y = lerpAngle(c.group.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8));
        c.moving = true;
      }
    }
    if (c.state === 'atQueue' || c.state === 'ordering') {
      const face = c.slot === 0 ? 0 : (c.slot === 1 ? 0.2 : -0.2);
      c.group.rotation.y = lerpAngle(c.group.rotation.y, face, Math.min(1, dt * 7));
    }
    const seated = c.state === 'seated' || c.state === 'eating';
    const talk = c.state === 'ordering' && c.talkT > 0;
    c.ch.animate(dt, {
      moving: c.moving, speed: c.speed / 1.7, talk,
      cheer: c.cheer, angry: c.state === 'leaving' && c.bubbleMode === 'angry' && c.bubbleTimer > 0,
      sit: seated ? 1 : 0, seatY: world.STOOL_TOP, eat: c.state === 'eating' && c.eatT < EAT_TIME - 0.85 && c.eatT > 0.6,
      time: state.time,
    });
  }
}

function updateBubbles() {
  if (state.phase !== 'playing') return;
  const w = window.innerWidth, h = window.innerHeight;
  for (const c of customers) {
    if (c.bubbleMode === 'none') { c.bubbleEl.style.display = 'none'; continue; }
    _v.set(c.group.position.x, c.group.position.y + 1.96 * c.preset.height + (c.preset.kind === 'kid' ? 0.1 : 0), c.group.position.z).project(camera);
    if (_v.z > 1 || _v.z < -1 || _v.x < -1.25 || _v.x > 1.25 || _v.y > 1.45 || _v.y < -1.3) {
      c.bubbleEl.style.display = 'none'; continue;
    }
    c.bubbleEl.style.display = 'block';
    c.bubbleEl.style.transform = `translate(${((_v.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-_v.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%, -100%)`;
  }
}

function spawnTick(dt) {
  if (state.modalOpen || state.dayEnding) return;
  if (state.servedToday + queue.length >= state.target) return;
  if (queue.length >= 3) return;
  state.nextSpawn -= dt;
  if (state.nextSpawn <= 0) {
    const waiting = customers.filter((c) => c.state !== 'leaving' && c.state !== 'eating').length;
    const eaters = customers.filter((c) => c.state === 'eating').length;
    if (waiting < 3 && eaters < 4) {
      spawnCustomer();
      state.nextSpawn = Math.max(2.3, 5.6 - (state.day - 1) * 0.45) + Math.random() * 1.5;
    } else {
      state.nextSpawn = 0.5;
    }
  }
}

// ------------------------------------------------------------------ day flow
function openDaySummary() {
  state.modalOpen = true;
  state.holding = false; audio.sizzle(false);
  for (const k of Object.keys(keys)) keys[k] = false;
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { /* ignore */ } }
  $('modalTitle').textContent = `Day ${state.day} Mukammal!`;
  $('modalSub').textContent = state.earnedToday >= 600 ? 'Waah! Aaj tawa garam raha aur cash bhi acha bana.' : 'Shabash! Kal aur tez rush aayega.';
  $('modalEarned').textContent = rs(state.earnedToday);
  $('modalServed').textContent = String(state.target);
  $('modalRating').textContent = '★ ' + formatRating();
  $('modalStreak').textContent = String(state.bestStreak);
  const next = state.day + 1;
  let unlock = '';
  if (next === 2) unlock = 'Naya menu unlock: Double Anda Burger (Rs 180) — kal se customer order karenge!';
  else if (next === 3) unlock = 'Naya menu unlock: Cheese Anda Burger (Rs 220) — cheese slice topping bhi dalni hogi!';
  else unlock = `Kal se mazeed customers aur tez rush. Aap ka level: ${dayLevel(next)} (${dayTitle(next)}).`;
  $('unlockLine').textContent = unlock;
  $('nextDayText').textContent = `Day ${next} Shuru Karo`;
  dayModal.classList.remove('hidden');
  updatePrompt(true);
  audio.day();
  saveGame();
}

function nextDay() {
  if (!state.modalOpen) return;
  dayModal.classList.add('hidden');
  state.modalOpen = false;
  clearDiners();
  state.day += 1;
  state.servedToday = 0;
  state.earnedToday = 0;
  state.target = Math.min(8, 5 + state.day - 1);
  state.dayEnding = false;
  state.firstOrderOfDay = true;
  state.nextSpawn = 0.9;
  state.bestStreakToday = 0;
  updateTicketIdle();
  updateStats();
  updatePrompt(true);
  saveGame();
  audio.click();
  const unlock = state.day === 2 ? 'Double Anda Burger unlock! (Rs 180)' : state.day === 3 ? 'Cheese Anda Burger unlock! (Rs 220)' : `Day ${state.day} shuru — ${dayTitle(state.day)}!`;
  showToast(unlock, 'info', 2800);
}

// ------------------------------------------------------------------ guide + prompt
function buildGuideDom() {
  guide.innerHTML = STEP_ORDER.map((id, i) => `<div class="step-pill" data-step="${id}"><i>${i + 1}</i><span>${id}</span></div>`).join('');
}

function stepLabels() {
  const c = state.cook, cheese = state.order && state.order.item.cheese ? 1 : 0;
  return {
    bun: 'Bun', toast: 'Toast', eggs: `Anda ${c.eggsTaken}/${c.eggsRequired}`, fry: 'Fry',
    toppings: `Toppings ${c.toppingIdx}/${4 + cheese}`, assemble: `Jodo ${c.assemble}/3`, pickup: 'Parcel', serve: 'Serve',
  };
}

function updateGuide() {
  if (!state.order) { guide.classList.add('hidden'); return; }
  guide.classList.remove('hidden');
  const labels = stepLabels();
  const pills = guide.children;
  for (let i = 0; i < pills.length; i++) {
    const id = STEP_ORDER[i], p = pills[i];
    p.className = 'step-pill' + (i < state.step ? ' done' : i === state.step ? ' active' : '');
    p.querySelector('i').textContent = i < state.step ? '✓' : String(i + 1);
    p.querySelector('span').textContent = labels[id];
  }
}

function advanceStep() {
  state.step++;
  updateGuide();
  refreshTarget();
  updatePrompt(true);
  audio.tick();
}

function promptInfoFor(step, onExpected) {
  const c = state.cook, o = state.order;
  if (!onExpected) return { title: null, hold: false, showMeter: false };
  const hold = step === 'toast' || step === 'fry';
  let sub = '';
  if (step === 'bun') sub = isTouch ? 'Bun tray par USE dabao' : 'Bun tray par E dabao';
  else if (step === 'eggs') sub = isTouch ? 'Egg crate par USE dabao' : 'Egg crate par E dabao';
  else if (step === 'toast' || step === 'fry') {
    const st = step === 'toast' ? c.toast : c.fry;
    const what = step === 'toast' ? 'Bun' : 'Anda';
    if (st.state === 'cooking') sub = `${what} pak raha hai… ${Math.round(st.p * 100)}% — Perfect zone par chhoro!`;
    else if (st.state === 'burnt') sub = `Jal gaya! Dobara ${isTouch ? 'USE daba kar rakho' : 'E daba kar rakho'}.`;
    else if (st.state === 'paused') sub = `Phir ${isTouch ? 'USE daba kar rakho' : 'E daba kar rakho'} — ${Math.round(st.p * 100)}% ho gaya.`;
    else sub = `${isTouch ? 'USE daba kar rakho' : 'E daba kar rakho'} — Perfect zone (green) par chhoro`;
  } else if (step === 'toppings') {
    const idx = c.toppingIdx;
    const list = ['onion', 'ketchup', 'chutney', 'masala'].concat(o.item.cheese ? ['cheese'] : []);
    sub = `${TOPPING_LABELS[list[idx]] || ''} (${idx}/${list.length}) — ${isTouch ? 'USE' : 'E'} dabao`;
  } else if (step === 'assemble') {
    sub = ['Anda stack par rakho', 'Upper bun rakho', 'Paper me wrap karo'][c.assemble] + ' — click dabao';
  } else if (step === 'pickup') sub = 'Packed burger utha lo';
  else if (step === 'serve') sub = `${o.customer.name} ki taraf dekho, ${isTouch ? 'USE' : 'E'} dabao`;
  return { title: STEP_TITLE[step], hold, showMeter: hold, sub };
}

let promptSig = '';
function updatePrompt(force = false) {
  let visible = false, dim = false, title = '', sub = '', hold = false, showMeter = false;
  const step = state.order ? STEP_ORDER[state.step] : null;
  const t = state.aim;
  if (state.phase === 'playing' && !state.modalOpen && state.order && step) {
    const need = NEED[step];
    const on = t ? (t.type === 'station' ? t.id : (t.customer === state.order.customer ? 'customer' : null)) : null;
    if (on === need && need === 'customer' && state.order.customer.state !== 'seated') {
      // The customer is still walking to the table; do not serve before they sit.
      visible = true; dim = true; title = STEP_TITLE[step]; sub = `${state.order.customer.name} table par baith raha hai…`;
    } else if (on === need) {
      const info = promptInfoFor(step, true);
      visible = true; title = info.title; sub = info.sub; hold = info.hold; showMeter = info.showMeter;
    } else if (t && t.type === 'station') {
      visible = true; dim = true;
      title = STATION_TITLES[t.id];
      sub = 'Pehle: ' + STEP_TITLE[step];
    }
  }
  const sig = [visible, dim, title, sub, hold, showMeter, isTouch, state.step].join('|');
  if (sig !== promptSig || force) {
    promptSig = sig;
    prompt.classList.toggle('hidden', !visible);
    if (visible) {
      prompt.classList.toggle('dim', dim);
      promptKey.textContent = isTouch ? (hold ? 'HOLD' : 'USE') : 'E';
      promptKey.classList.toggle('hold', isTouch && hold);
      promptTitle.textContent = title;
      promptSub.textContent = sub;
      meter.classList.toggle('hidden', !showMeter);
    }
  }
  reticle.classList.toggle('active', visible && !dim);
  if (visible && showMeter) {
    const st = step === 'toast' ? state.cook.toast : state.cook.fry;
    meterFill.style.width = clamp((st.p / 1.12) * 100, 0, 100).toFixed(1) + '%';
    meterFill.classList.toggle('perfect', st.p >= 0.72 && st.p <= 0.96);
    meterFill.classList.toggle('burnt', st.p > 1.0);
  }
  useBtn.classList.toggle('dim', !(visible && !dim));
  if (isTouch) useBtnLabel.textContent = visible && hold ? 'HOLD' : 'USE';
}

function refreshTarget() {
  if (state.phase !== 'playing') { state.aim = null; return; }
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera(NDC0, camera);
  const list = world.raycastTargets.slice();
  for (const c of customers) if (c.state !== 'leaving' && c.state !== 'eating') list.push(c.hit);
  const hits = raycaster.intersectObjects(list, false);
  let t = null;
  for (const h of hits) {
    const o = h.object;
    if (o.userData.interact) { t = { type: 'station', id: o.userData.interact }; break; }
    if (o.userData.customerHit) {
      const c = o.userData.customer;
      if (c && c.state !== 'leaving') { t = { type: 'customer', id: 'customer', customer: c }; break; }
    }
  }
  state.aim = t;
}

// ------------------------------------------------------------------ actions
function hintWrong() {
  const step = STEP_ORDER[state.step];
  if (state.time - lastHintAt < 1.1) return;
  lastHintAt = state.time;
  showToast(HINTS[step] || 'Sahi station par dekho.', 'info', 1700);
  audio.tick();
}

function updateHold(dt) {
  const active = state.holding;
  if (!state.order || !state.cook) { audio.sizzle(false); return; }
  const step = STEP_ORDER[state.step];
  const t = state.aim;
  const c = state.cook;
  if (step === 'toast' || step === 'fry') {
    const st = step === 'toast' ? c.toast : c.fry;
    const atTawa = !!t && t.type === 'station' && t.id === 'tawa';
    const holdingHere = active && !c.holdLock && atTawa;
    if (holdingHere) {
      st.started = true; st.state = 'cooking';
      st.p += dt / (step === 'toast' ? 2.35 : 2.75);
      if (st.p >= 1.12) {
        st.p = 0; st.state = 'burnt'; c.holdLock = true;
        if (step === 'toast') { world.setBunVisual(0, 'burnt'); showToast('Bun jal gaya! Dobara toast karo.', 'bad', 1900); }
        else { world.setEggVisual(0, c.eggsRequired, 'burnt'); showToast('Anda jal gaya! Dobara fry karo.', 'bad', 1900); }
        audio.burn(); audio.sizzle(false);
      } else if (step === 'toast') world.setBunVisual(st.p, 'cook');
      else world.setEggVisual(st.p, c.eggsRequired, 'cook');
    } else if (st.state === 'cooking' && !active) {
      st.state = st.p > 0.01 ? 'paused' : 'idle';
    }
    audio.sizzle(holdingHere && st.state === 'cooking');
  } else {
    audio.sizzle(false);
  }
}

function pressUse() {
  if (state.phase !== 'playing' || state.modalOpen) return;
  audio.init();
  state.holding = true;
  refreshTarget();
  const t = state.aim;
  reticle.classList.remove('hit'); void reticle.offsetWidth; reticle.classList.add('hit');
  if (!state.order) {
    if (t && t.type === 'customer') showToast('Customer khud order dega — pehle station sambhalo.', 'info', 1500);
    return;
  }
  const step = STEP_ORDER[state.step], c = state.cook, o = state.order, item = o.item;
  const on = t ? (t.type === 'station' ? t.id : (t.customer === o.customer ? 'customer' : null)) : null;
  if (on !== NEED[step]) { hintWrong(); return; }
  if (NEED[step] === 'customer' && o.customer.state !== 'seated') {
    showToast(`${o.customer.name} table par baith raha hai…`, 'info', 1500);
    return;
  }

  if (step === 'bun') {
    c.bunTaken = true;
    world.setBunOnTawa(true); world.setBunVisual(0, 'raw');
    audio.place();
    advanceStep();
  } else if (step === 'toast') {
    const st = c.toast;
    c.holdLock = false;
    st.started = true; st.state = 'cooking';
  } else if (step === 'eggs') {
    c.eggsTaken++;
    world.setEggsOnTawa(c.eggsTaken); world.setEggVisual(0, c.eggsTaken, 'cook');
    world.held.show('eggs');
    audio.place();
    if (c.eggsTaken >= c.eggsRequired) advanceStep();
    else { updateGuide(); showToast(`Anda ${c.eggsTaken}/${c.eggsRequired} utha liya`, 'info', 900); }
  } else if (step === 'fry') {
    const st = c.fry;
    c.holdLock = false;
    world.held.show(null);
    st.started = true; st.state = 'cooking';
  } else if (step === 'toppings') {
    const list = ['onion', 'ketchup', 'chutney', 'masala'].concat(item.cheese ? ['cheese'] : []);
    const idx = c.toppingIdx;
    if (idx < list.length) {
      const name = list[idx];
      world.setLayer(name, true);
      c.toppingIdx++;
      if (name === 'onion') audio.chop();
      else if (name === 'ketchup' || name === 'chutney') audio.squeeze();
      else audio.place();
      if (c.toppingIdx >= list.length) advanceStep();
      else { updateGuide(); updatePrompt(true); }
    }
  } else if (step === 'assemble') {
    if (c.assemble === 0) {
      world.setEggsOnStack(true, c.eggsRequired); world.hideTawaEggs();
      c.assemble = 1; audio.place(); updateGuide(); updatePrompt(true);
    } else if (c.assemble === 1) {
      world.setTopBun(true); world.hideTawaBuns();
      c.assemble = 2; audio.place(); updateGuide(); updatePrompt(true);
    } else if (c.assemble === 2) {
      world.setWrapped(true, true); c.assemble = 3; c.wrapped = true;
      audio.paper();
      advanceStep();
    }
  } else if (step === 'pickup') {
    world.setParcelOnBoard(false); world.held.show('parcel');
    c.parcelPicked = true; audio.paper();
    advanceStep();
  } else if (step === 'serve') {
    serveCustomer(o.customer);
  }
  refreshTarget();
  updatePrompt(true);
}

function releaseUse() {
  if (!state.holding) return;
  state.holding = false;
  audio.sizzle(false);
  if (!state.order || !state.cook) return;
  const step = STEP_ORDER[state.step], c = state.cook;
  c.holdLock = false;
  if (step === 'toast' || step === 'fry') {
    const st = step === 'toast' ? c.toast : c.fry;
    if (st.state === 'cooking' || st.state === 'paused') {
      if (st.p >= 0.72) {
        st.state = 'done';
        st.perfect = st.p <= 0.96;
        if (step === 'toast') world.setBunVisual(1, 'done'); else world.setEggVisual(1, c.eggsRequired, 'done');
        audio.ding();
        const label = step === 'toast' ? 'Bun' : 'Anda';
        showToast(st.perfect ? `${label} perfect pak gaya!` : `${label} pak gaya (thora zyada) — chalega.`, st.perfect ? 'good' : 'info', 1700);
        advanceStep();
      } else {
        st.state = st.p > 0.01 ? 'paused' : 'idle';
        if (step === 'toast') world.setBunVisual(st.p, 'cook'); else world.setEggVisual(st.p, c.eggsRequired, 'cook');
      }
    }
  }
  refreshTarget();
  updatePrompt(true);
}

// ------------------------------------------------------------------ HUD helpers
let toastTimer = 0;
function showToast(msg, kind = 'info', ms = 1900) {
  toast.textContent = msg;
  toast.className = 'toast show' + (kind === 'good' ? ' good' : kind === 'bad' ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
}

function updateStats() {
  cashText.textContent = rs(state.cash);
  dayChip.textContent = 'Day ' + state.day;
  servedText.textContent = `${Math.min(state.servedToday, state.target)}/${state.target}`;
  ratingText.textContent = '★ ' + formatRating();
  levelText.textContent = `Level ${dayLevel(state.day)} • ${dayTitle(state.day)}`;
  streakText.textContent = 'Streak ' + state.streak;
}

function updateIntroFoot() {
  bestCashEl.textContent = `Best kamai: ${rs(state.bestCash)}`;
  const hasProgress = state.day > 1 || state.cash > 0 || state.servedToday > 0 || state.servedTotal > 0;
  resetBtn.classList.toggle('hidden', !hasProgress);
  startBtnText.textContent = hasProgress ? 'Shift Jari Rakho' : 'Shift Shuru Karo';
}

function updateMuteUi() {
  const btn = $('soundBtn');
  btn.classList.toggle('muted', audio.muted);
  btn.setAttribute('aria-pressed', String(!audio.muted));
}

// ------------------------------------------------------------------ camera + movement
let introClock = 0;
function setIntroCamera(t) {
  const wantFov = camera.aspect < 0.9 ? 64 : 50;
  if (camera.fov !== wantFov) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
  const p = world.intro.pos, l = world.intro.look;
  camera.position.set(p.x + Math.sin(t * 0.22) * 0.16, p.y + Math.sin(t * 0.35) * 0.04, p.z + Math.cos(t * 0.18) * 0.08);
  camera.lookAt(l.x + Math.sin(t * 0.15) * 0.08, l.y, l.z);
}

function fppPose() {
  const sp = Math.hypot(player.vx, player.vz);
  const sf = Math.min(1, sp / 2.5);
  const bob = Math.sin(player.bob) * 0.02 * sf;
  const sway = Math.cos(player.bob * 0.5) * 0.008 * sf;
  return { x: player.x + sway, y: 1.62 + bob, z: player.z, yaw: state.yaw + Math.sin(player.bob * 0.5) * 0.003 * sf, pitch: state.pitch };
}

function updateCameraPose(dt) {
  if (state.phase === 'intro') { setIntroCamera(introClock); return; }
  const pose = fppPose();
  if (state.introT < 1) {
    state.introT = Math.min(1, state.introT + dt / 1.05);
    const t = state.introT * state.introT * (3 - 2 * state.introT);
    camera.position.set(lerp(introStart.pos.x, pose.x, t), lerp(introStart.pos.y, pose.y, t), lerp(introStart.pos.z, pose.z, t));
    tmpE.set(pose.pitch, pose.yaw, 0, 'YXZ'); tmpQ.setFromEuler(tmpE);
    camera.quaternion.copy(introStart.quat).slerp(tmpQ, t);
    if (camera.fov !== 64) { camera.fov = 64; camera.updateProjectionMatrix(); }
  } else {
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(pose.pitch, pose.yaw, 0);
    const fov = camera.aspect < 0.9 ? 74 : 64;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
}

function updateMovement(dt) {
  if (state.introT < 0.85) return;
  let f = 0, r = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1;
  if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyD || keys.ArrowRight) r += 1;
  if (keys.KeyA || keys.ArrowLeft) r -= 1;
  f += -joy.y; r += joy.x;
  const len = Math.hypot(f, r);
  if (len > 1) { f /= len; r /= len; }
  // Shift on a keyboard or pushing the joystick fully forward makes the player run.
  const wantRun = !!(keys.ShiftLeft || keys.ShiftRight) || (joy.active && Math.hypot(joy.x, joy.y) > 0.86);
  player.running = wantRun && len > 0.35;
  const speed = player.running ? 4.15 : 2.6;
  const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
  const tx = (-sin * f + cos * r) * speed;
  const tz = (-cos * f - sin * r) * speed;
  const k = Math.min(1, dt * (len > 0.05 ? 11 : 9));
  player.vx += (tx - player.vx) * k;
  player.vz += (tz - player.vz) * k;
  // Walk behind the counter, through the kitchen opening and around the tables; slide along obstacles.
  const nx = player.x + player.vx * dt, nz = player.z + player.vz * dt;
  if (world.canStand(nx, player.z)) player.x = nx; else player.vx = 0;
  if (world.canStand(player.x, nz)) player.z = nz; else player.vz = 0;
  const sp = Math.hypot(player.vx, player.vz);
  if (sp > 0.25) {
    const prev = Math.floor(player.bob / Math.PI);
    player.bob += dt * (4.4 + sp * 2.3);
    if (Math.floor(player.bob / Math.PI) !== prev) audio.step();
  } else {
    player.bob *= Math.max(0, 1 - dt * 6);
  }
}

// ------------------------------------------------------------------ main update
function update(dt) {
  state.shiftTime += dt;
  updateMovement(dt);
  updateCameraPose(dt);
  refreshTarget();
  updateHold(dt);
  if (state.order) {
    const o = state.order;
    o.patience = Math.max(0, o.patience - dt);
    const pct = o.patience / o.maxPatience * 100;
    patienceBar.style.width = pct.toFixed(1) + '%';
    ticketPatience.textContent = Math.ceil(o.patience) + 's';
    ticket.classList.toggle('hurry', pct < 28);
    if (o.patience <= 0) expireOrder(o.customer);
  }
  updateCustomers(dt);
  spawnTick(dt);
  if (state.dayEnding) {
    state.dayEndTimer -= dt;
    if (state.dayEndTimer <= 0 && !state.modalOpen) { state.dayEnding = false; openDaySummary(); }
  }
  world.held.update(dt, state.time, state.holding && state.order && (STEP_ORDER[state.step] === 'toast' || STEP_ORDER[state.step] === 'fry'));
  updatePrompt();
}

function animateStatic(dt) {
  const t = state.time;
  if (chaiWala) chaiWala.animate(dt, { moving: false, talk: Math.sin(t * 0.5) > 0.55 && Math.sin(t * 0.17) > -0.2, time: t });
  if (chaiCustomer) chaiCustomer.animate(dt, { moving: false, talk: false, cheer: 0, time: t });
  for (const w of workers) w.animate(dt, { moving: false, work: true, cheer: 0, time: t });
}

function tickWorld(dt) {
  if (world) world.update(dt, state.time);
}

// ------------------------------------------------------------------ quality
let tierName = 'medium';
let manualQuality = params.has('quality') && TIERS[params.get('quality')];
let autoQuality = !manualQuality && !params.has('quality') && params.get('auto') !== '0';
let renderScale = 1;
let fps = 60, fpsAcc = 0, fpsFrames = 0, lowWins = 0, highWins = 0, frameCount = 0, shiftRealT = 0;

function applyPixelRatio() {
  const tier = TIERS[tierName];
  const cap = isPhone ? tier.dprPhone : tier.dprDesktop;
  const pr = Math.max(0.45, Math.min(window.devicePixelRatio || 1, cap) * renderScale);
  renderer.setPixelRatio(pr);
}
function updateQualityUi() {
  document.querySelectorAll('.quality-option').forEach((b) => b.classList.toggle('active', b.dataset.quality === tierName));
  const autoNote = manualQuality ? 'Aap ne khud chuni hai.' : (autoQuality ? 'Auto: fps kam ho to quality khud kam hogi.' : 'Locked.');
  qualityNote.textContent = `${TIERS[tierName].note} ${autoNote} Pixel ${renderer.getPixelRatio().toFixed(2)}.`;
}
function applyQuality(name, opts = {}) {
  if (!TIERS[name]) return;
  tierName = name;
  const tier = TIERS[name];
  if (opts.manual) { manualQuality = true; autoQuality = false; renderScale = 1; }
  renderer.shadowMap.enabled = tier.shadow > 0;
  if (tier.shadow > 0) world.setShadowSize(tier.shadow);
  else world.setShadowSize(512);
  renderer.shadowMap.needsUpdate = true;
  world.applyQuality(tier);
  scene.fog.far = tier.fogFar;
  scene.fog.near = name === 'low' ? 10 : 14;
  applyPixelRatio();
  updateQualityUi();
}
function initQuality() {
  let q = null;
  if (params.has('quality') && TIERS[params.get('quality')]) q = params.get('quality');
  else { try { const sv = localStorage.getItem(QUALITY_KEY); if (sv && TIERS[sv]) q = sv; } catch (e) { /* ignore */ } }
  if (q) { tierName = q; if (!params.has('quality')) { manualQuality = true; autoQuality = false; } }
  else tierName = isPhone ? 'medium' : 'high';
  if (params.get('auto') === '0') autoQuality = false;
  applyQuality(tierName, {});
}
function saveQuality() { try { localStorage.setItem(QUALITY_KEY, tierName); } catch (e) { /* ignore */ } }

function trackPerf(rawDt) {
  fpsAcc += rawDt; fpsFrames++; shiftRealT += rawDt;
  if (fpsAcc < 1.3) return;
  fps = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0;
  if (state.phase !== 'playing' || state.modalOpen || !autoQuality || shiftRealT < 5) { lowWins = 0; highWins = 0; return; }
  if (fps < 23) lowWins++; else lowWins = 0;
  if (fps > 50) highWins++; else highWins = 0;
  if (lowWins >= 2) {
    lowWins = 0;
    if (tierName !== 'low') {
      const nxt = tierName === 'high' ? 'medium' : 'low';
      renderScale = 1;
      applyQuality(nxt, {});
      showToast(`Auto graphics: ${TIERS[nxt].label} for smooth play`, 'info', 2300);
    } else if (renderScale > 0.66) {
      renderScale = Math.max(0.65, renderScale - 0.12);
      applyPixelRatio(); updateQualityUi();
    }
  } else if (highWins >= 3) {
    highWins = 0;
    if (renderScale < 1) { renderScale = Math.min(1, renderScale + 0.08); applyPixelRatio(); updateQualityUi(); }
  }
}

// ------------------------------------------------------------------ start / reset
function startShift(animated = true) {
  if (state.phase !== 'intro') return;
  audio.init();
  state.phase = 'playing';
  state.started = true;
  world.held.group.visible = true;
  introEl.classList.add('fade');
  setTimeout(() => introEl.classList.add('hidden'), 450);
  hud.classList.remove('hidden');
  player.x = -0.55; player.z = 1.72; player.vx = 0; player.vz = 0; player.bob = 0; player.running = false;
  state.yaw = 0; state.pitch = -0.16;
  if (animated) {
    state.introT = 0;
    introStart.pos.copy(camera.position); introStart.quat.copy(camera.quaternion);
  } else {
    state.introT = 1;
  }
  state.nextSpawn = 0.5;
  state.dayEnding = false;
  state.shiftTime = 0;
  shiftRealT = 0; lowWins = 0; highWins = 0;
  updateCameraPose(0);
  refreshTarget();
  updatePrompt(true);
  updateStats();
  updateIntroFoot();
  showToast('Shift shuru! Pehla customer aa raha hai...', 'info', 2300);
  saveGame();
}

function resetSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  Object.assign(state, defaults());
  state.order = null; state.step = 0; state.streak = 0;
  updateIntroFoot();
  updateStats();
}

// ------------------------------------------------------------------ boot
function makeStaticPeople() {
  chaiWala = createCustomer(LOOK_PRESETS[5]);
  chaiWala.group.position.set(-8.75, 0, -0.1);
  chaiWala.group.rotation.y = Math.PI + 0.1;
  scene.add(chaiWala.group);
  chaiCustomer = createCustomer(LOOK_PRESETS[1]);
  chaiCustomer.group.position.set(-7.55, 0, -1.35);
  chaiCustomer.group.rotation.y = 0.35;
  scene.add(chaiCustomer.group);
  // Two shop workers in red shirts behind the counter.
  const w1 = createCustomer(WORKER_LOOKS[0]);
  w1.group.position.set(-4.45, 0, 1.52); w1.group.rotation.y = Math.PI - 0.06; scene.add(w1.group); workers.push(w1);
  const w2 = createCustomer(WORKER_LOOKS[1]);
  w2.group.position.set(-3.66, 0, 2.28); w2.group.rotation.y = -2.72; scene.add(w2.group); workers.push(w2);
  seats = world.seats;
}

async function boot() {
  try {
    await Promise.race([document.fonts.load('700 48px "Noto Nastaliq Urdu"'), new Promise((r) => setTimeout(r, 1600))]);
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  } catch (e) { /* fall back to system fonts */ }
  try {
    world = createWorld(scene);
  } catch (e) {
    $('loadingText').textContent = 'Shop load nahi hui: ' + e.message;
    console.error(e);
    throw e;
  }
  camera.add(world.held.group);
  scene.add(camera);
  makeStaticPeople();
  buildGuideDom();

  // buttons + input
  $('startBtn').addEventListener('click', () => startShift(true));
  resetBtn.addEventListener('click', (e) => { e.stopPropagation(); resetSave(); });
  $('nextDayBtn').addEventListener('click', nextDay);
  $('soundBtn').addEventListener('click', (e) => { e.stopPropagation(); audio.init(); audio.setMuted(!audio.muted); updateMuteUi(); audio.click(); });
  const qBtn = $('qualityBtn');
  qBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    qualityPanel.classList.toggle('hidden');
    qBtn.setAttribute('aria-expanded', String(!qualityPanel.classList.contains('hidden')));
  });
  document.querySelectorAll('.quality-option').forEach((btn) => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    applyQuality(btn.dataset.quality, { manual: true });
    saveQuality();
    audio.click();
  }));
  document.addEventListener('pointerdown', (e) => {
    if (qualityPanel.classList.contains('hidden')) return;
    if (qualityPanel.contains(e.target) || qBtn.contains(e.target)) return;
    qualityPanel.classList.add('hidden'); qBtn.setAttribute('aria-expanded', 'false');
  });

  // keyboard
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) { audio.init(); audio.setMuted(!audio.muted); updateMuteUi(); return; }
    if (state.phase !== 'playing') return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if (e.code === 'KeyE' && !e.repeat) pressUse();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'KeyE') releaseUse();
  });

  // mouse look (pointer lock) + drag fallback
  const canvas = $('game');
  canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'playing' || state.modalOpen) return;
    if (e.pointerType === 'touch') {
      if (dragLook.id === null) { dragLook = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, mouse: false }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
    } else {
      if (document.pointerLockElement === canvas) return;
      dragLook = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, mouse: true };
      if (canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* drag fallback */ } }
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragLook.id !== e.pointerId || state.phase !== 'playing' || state.modalOpen) return;
    if (e.pointerType !== 'touch' && document.pointerLockElement === canvas) return;
    const dx = e.clientX - dragLook.x, dy = e.clientY - dragLook.y;
    dragLook.x = e.clientX; dragLook.y = e.clientY; dragLook.moved += Math.abs(dx) + Math.abs(dy);
    const sens = e.pointerType === 'touch' ? 0.0044 : 0.0038;
    state.yaw -= dx * sens; state.pitch = clamp(state.pitch - dy * sens, -1.15, 0.85);
  });
  const endDrag = (e) => { if (dragLook.id === e.pointerId) dragLook.id = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas) { dragLook.id = null; releaseUse(); }
  });
  document.addEventListener('mousedown', (e) => {
    if (state.phase !== 'playing' || state.modalOpen) return;
    if (document.pointerLockElement === canvas && e.button === 0) pressUse();
  });
  document.addEventListener('mouseup', (e) => {
    if (document.pointerLockElement === canvas && e.button === 0) releaseUse();
  });

  // joystick
  function setJoy(e) {
    const r = joystick.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width * 0.34, len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    joystickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    joy.x = dx / max; joy.y = dy / max;
  }
  joystick.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    joy.active = true; joy.id = e.pointerId; joystick.classList.add('active');
    try { joystick.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    setJoy(e);
  });
  joystick.addEventListener('pointermove', (e) => { if (joy.active && joy.id === e.pointerId) { e.preventDefault(); setJoy(e); } });
  const endJoy = (e) => {
    if (joy.id === e.pointerId) { joy.active = false; joy.id = null; joy.x = 0; joy.y = 0; joystick.classList.remove('active'); joystickKnob.style.transform = 'translate(0px, 0px)'; }
  };
  joystick.addEventListener('pointerup', endJoy);
  joystick.addEventListener('pointercancel', endJoy);

  // USE button
  useBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    useBtn.classList.add('active');
    try { useBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pressUse();
  });
  const endUse = (e) => { e.preventDefault(); e.stopPropagation(); useBtn.classList.remove('active'); releaseUse(); };
  useBtn.addEventListener('pointerup', endUse);
  useBtn.addEventListener('pointercancel', endUse);

  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    releaseUse(); joy.active = false; joy.x = 0; joy.y = 0; joystick.classList.remove('active'); joystickKnob.style.transform = 'translate(0px, 0px)';
  });
  window.addEventListener('resize', onResize);

  initQuality();
  updateMuteUi();
  updateStats();
  updateIntroFoot();
  updateTicketIdle();
  resizeNow();

  state.phase = 'intro';
  world.held.group.visible = false;
  setIntroCamera(0);
  tickWorld(0.016);
  updatePrompt(true);
  renderer.render(scene, camera);
  $('loading').classList.add('done');
  introEl.classList.remove('hidden');
  requestAnimationFrame(frame);
}

function resizeNow() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (state.phase === 'intro') setIntroCamera(introClock);
  else updateCameraPose(0);
  applyPixelRatio();
  updateQualityUi();
}
function onResize() { resizeNow(); }

// ------------------------------------------------------------------ frame loop
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = now;
  const raw = Math.min(0.5, Math.max(0.0005, (now - lastT) / 1000));
  const dt = Math.min(0.05, raw);
  lastT = now;
  introClock += dt;
  state.time += dt;
  if (state.phase === 'intro') {
    updateCameraPose(0);
    world.held.update(dt, state.time, false);
    animateStatic(dt);
  } else if (state.phase === 'playing') {
    if (!state.modalOpen) {
      update(dt);
    } else {
      updateCameraPose(0);
      world.held.update(dt, state.time, false);
      animateStatic(dt);
      updatePrompt();
    }
    updateBubbles();
  }
  tickWorld(dt);
  frameCount++;
  if (renderer.shadowMap.enabled && frameCount % TIERS[tierName].shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  trackPerf(raw);
}

// ------------------------------------------------------------------ debug / test API
function simulate(seconds) {
  const dt = 1 / 60;
  let left = Math.max(0, seconds);
  let guard = 0;
  while (left > 1e-6 && state.phase === 'playing' && guard++ < 60 * 600) {
    const s = Math.min(dt, left);
    state.time += s;
    if (!state.modalOpen) update(s);
    else { updateCameraPose(0); animateStatic(s); }
    world.held.update(s, state.time, false);
    tickWorld(s);
    left -= s;
    if (state.modalOpen) break;
  }
  updateBubbles();
  return getState();
}

function debugLookAt(id) {
  if (state.phase === 'intro') startShift(false);
  let p = null;
  if (id === 'customer') {
    const c = (state.order && state.order.customer) || customers.find((x) => x.state === 'seated' || x.state === 'eating') || queue[0];
    if (!c) return { ok: false, reason: 'no customer' };
    const seatedNow = c.state === 'seated' || c.state === 'eating';
    p = new THREE.Vector3(c.group.position.x, seatedNow ? c.group.position.y + 0.80 * c.preset.height : 1.08 * c.preset.height, c.group.position.z);
  } else if (id === 'counter') {
    p = new THREE.Vector3(-0.6, 1.12, 0.0);
  } else if (id === 'mural') {
    p = new THREE.Vector3(5.26, 2.2, 4.65);
  } else if (id === 'backwall') {
    p = new THREE.Vector3(2.4, 2.2, 9.0);
  } else if (id === 'dining') {
    p = new THREE.Vector3(3.05, 1.3, 6.2);
  } else if (id === 'worker') {
    p = new THREE.Vector3(-4.35, 1.2, 1.5);
  } else if (id === 'sign') {
    p = new THREE.Vector3(0, 4.3, 0);
  } else if (STATIONS[id]) {
    p = STATIONS[id].pos.clone();
  } else return { ok: false, reason: 'unknown target' };
  const eye = camera.position;
  const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
  state.yaw = Math.atan2(-dx, -dz);
  state.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.15, 0.85);
  state.introT = 1;
  updateCameraPose(0);
  refreshTarget();
  updatePrompt(true);
  return { ok: true, yaw: state.yaw, pitch: state.pitch, target: state.aim ? state.aim.id : null, targetType: state.aim ? state.aim.type : null };
}

function getState() {
  const o = state.order;
  return {
    phase: state.phase, started: state.started, modalOpen: state.modalOpen,
    day: state.day, level: dayLevel(state.day), title: dayTitle(state.day),
    cash: state.cash, bestCash: state.bestCash, earnedToday: state.earnedToday,
    servedToday: state.servedToday, servedTotal: state.servedTotal, target: state.target, nextDayTarget: Math.min(8, 5 + state.day),
    streak: state.streak, bestStreak: state.bestStreak, rating: Number(formatRating()), ratingCount: state.ratingCount,
    order: o ? { number: o.number, customer: o.customer.name, item: o.item.id, itemName: o.item.name, price: o.item.price, patience: Number(o.patience.toFixed(1)), maxPatience: o.maxPatience, eggs: o.item.eggs, cheese: o.item.cheese } : null,
    step: o ? state.step : -1, stepId: o ? STEP_ORDER[state.step] : null,
    cook: state.cook ? {
      bunTaken: state.cook.bunTaken, toast: { ...state.cook.toast }, eggsTaken: state.cook.eggsTaken, eggsRequired: state.cook.eggsRequired,
      fry: { ...state.cook.fry }, toppingIdx: state.cook.toppingIdx, assemble: state.cook.assemble, wrapped: state.cook.wrapped, parcelPicked: state.cook.parcelPicked,
    } : null,
    aim: state.aim ? state.aim.id : null, aimType: state.aim ? state.aim.type : null,
    holding: state.holding,
    prompt: prompt.classList.contains('hidden') ? null : { title: promptTitle.textContent, sub: promptSub.textContent, dim: prompt.classList.contains('dim'), key: promptKey.textContent },
    ticketVisible: !ticketBody.classList.contains('hidden'), ticketTitle: ticketItem.textContent, ticketPrice: ticketPrice.textContent,
    queue: queue.map((c) => ({ name: c.name, state: c.state, slot: c.slot, item: c.itemChoice ? c.itemChoice.id : null, pos: [Number(c.group.position.x.toFixed(2)), Number(c.group.position.z.toFixed(2))] })),
    customers: customers.map((c) => ({ name: c.name, state: c.state, bubble: c.bubbleMode, bubbleText: c.bubbleEl.textContent, pos: [Number(c.group.position.x.toFixed(2)), Number(c.group.position.z.toFixed(2))], y: Number(c.group.position.y.toFixed(2)), rot: Number(c.group.rotation.y.toFixed(2)), seat: c.seat ? c.seat.index : null, eatT: Number(c.eatT.toFixed(1)), eating: c.state === 'eating' })),
    running: player.running, seatsFree: seats.filter((s) => !s.occupied).length, workers: workers.length,
    player: { x: Number(player.x.toFixed(3)), z: Number(player.z.toFixed(3)), yaw: Number(state.yaw.toFixed(3)), pitch: Number(state.pitch.toFixed(3)) },
    camera: [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))], fov: camera.fov,
    quality: tierName, autoQuality, manualQuality, pixelRatio: Number(renderer.getPixelRatio().toFixed(2)), renderScale,
    shadows: renderer.shadowMap.enabled, fogFar: scene.fog.far, fps: Number(fps.toFixed(1)),
    drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
    audio: { ready: !!audio.ctx, muted: audio.muted, state: audio.ctx ? audio.ctx.state : 'none' },
    toast: toast.classList.contains('show') ? toast.textContent : '', guideActive: guide.classList.contains('hidden') ? null : Array.from(guide.children).findIndex((p) => p.classList.contains('active')),
  };
}

window.__game = {
  start() { startShift(false); return getState(); },
  spawn(item = null, presetIndex = null) { if (state.phase === 'playing' && !state.modalOpen) spawnCustomer(item, presetIndex != null ? LOOK_PRESETS[presetIndex] : null, true); return getState(); },
  simulate, lookAt: debugLookAt,
  teleport(x, z) { if (world.canStand(x, z)) { player.x = x; player.z = z; player.vx = 0; player.vz = 0; } updateCameraPose(0); refreshTarget(); return getState(); },
  use() { pressUse(); releaseUse(); return getState(); },
  hold(sec) {
    pressUse();
    const n = Math.max(1, Math.round(sec * 60));
    for (let i = 0; i < n; i++) { updateHold(1 / 60); updatePrompt(); }
    releaseUse();
    updateGuide();
    return getState();
  },
  press() { pressUse(); return getState(); },
  release() { releaseUse(); return getState(); },
  nextDay() { nextDay(); return getState(); },
  setQuality(q) { if (TIERS[q]) { applyQuality(q, { manual: true }); saveQuality(); } return getState(); },
  setAuto(on) { autoQuality = !!on; manualQuality = !on; return getState(); },
  mute(m) { audio.init(); audio.setMuted(!!m); updateMuteUi(); return getState(); },
  reset() { resetSave(); updatePrompt(true); return getState(); },
  clearSave() { resetSave(); return getState(); },
  getState, state, world, camera, scene, renderer, customers, queue,
};

boot().catch((e) => console.error('Boot failed', e));
