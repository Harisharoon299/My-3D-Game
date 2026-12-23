import * as THREE from 'three';

/**
 * Karachi day/night cycle, weather and prayer times.
 * Game clock: 1 real second = 1 game minute, so a full day lasts 24 minutes.
 * Prayer times are calculated from Karachi's latitude and longitude.
 */
const LAT = 24.8607;
const LNG = 67.0011;
const TZ = 5;
const clamp = THREE.MathUtils.clamp;

export const PRAYER_NAMES = ['Fajr', 'Zuhr', 'Asr', 'Maghrib', 'Isha'];

function deg(d) {
  return (d * Math.PI) / 180;
}
function fixAngle(a) {
  a = a % 360;
  return a < 0 ? a + 360 : a;
}
function fixHour(h) {
  h = h % 24;
  return h < 0 ? h + 24 : h;
}

/** Prayer times for a date, in local decimal hours (Asia/Karachi). */
export function prayerTimes(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const doy = Math.floor((date - start) / 86400000);
  const g = (2 * Math.PI) / 365 * (doy - 1 + 0.5);
  const eqtime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const noon = 720 - 4 * LNG - eqtime + TZ * 60; // minutes

  const hourAngle = (altDeg) => {
    const cosH =
      (Math.sin(deg(altDeg)) - Math.sin(deg(LAT)) * Math.sin(decl)) /
      (Math.cos(deg(LAT)) * Math.cos(decl));
    const h = Math.acos(clamp(cosH, -1, 1));
    return (h * 180) / Math.PI;
  };
  const asrAlt = (Math.atan(1 / (1 + Math.tan(Math.abs(deg(LAT - decl))))) * 180) / Math.PI;

  const fajr = noon - 4 * hourAngle(-18);
  const sunrise = noon - 4 * hourAngle(-0.833);
  const zuhr = noon + 1;
  const asr = noon + 4 * hourAngle(asrAlt);
  const maghrib = noon + 4 * hourAngle(-0.833);
  const isha = noon + 4 * hourAngle(-18);
  const toH = (m) => fixHour(m / 60);
  return {
    Fajr: toH(fajr),
    Sunrise: toH(sunrise),
    Zuhr: toH(zuhr),
    Asr: toH(asr),
    Maghrib: toH(maghrib),
    Isha: toH(isha),
  };
}

export function formatClock(hours) {
  const h = Math.floor(fixHour(hours));
  const m = Math.floor((fixHour(hours) - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const WEATHERS = [
  { name: 'Clear', cloud: 0.0, haze: 0.0, wind: 0.25, rain: 0 },
  { name: 'Hazy', cloud: 0.15, haze: 0.8, wind: 0.2, rain: 0 },
  { name: 'Cloudy', cloud: 0.65, haze: 0.25, wind: 0.45, rain: 0 },
  { name: 'Breezy', cloud: 0.25, haze: 0.1, wind: 0.85, rain: 0 },
  { name: 'Light Rain', cloud: 0.9, haze: 0.35, wind: 0.6, rain: 0.7 },
];

const C = {
  topDay: new THREE.Color(0x2362b8),
  topDusk: new THREE.Color(0x2a3a72),
  topNight: new THREE.Color(0x050a18),
  horizDay: new THREE.Color(0xb7cee2),
  horizDusk: new THREE.Color(0xf2925c),
  horizNight: new THREE.Color(0x121b30),
  groundDay: new THREE.Color(0xb7a78f),
  groundDusk: new THREE.Color(0x8a6a52),
  groundNight: new THREE.Color(0x0d0f12),
  sunDay: new THREE.Color(0xfff2cf),
  sunDusk: new THREE.Color(0xffb066),
  sunNight: new THREE.Color(0x9fb6e8),
  lightDay: new THREE.Color(0xfff0d8),
  lightDusk: new THREE.Color(0xffb27a),
  lightNight: new THREE.Color(0x9fb0d8),
  hemiSkyDay: new THREE.Color(0xcfe1ff),
  hemiSkyNight: new THREE.Color(0x22314f),
  hemiGroundDay: new THREE.Color(0xa48d70),
  hemiGroundNight: new THREE.Color(0x1b1a1c),
  cloudGrey: new THREE.Color(0x9aa3ab),
  hazeCol: new THREE.Color(0xd0ae7c),
};

export class DayNight {
  constructor({ skyMat, sun, hemi, scene, renderer, sky, materials, startHour = 15 + 40 / 60, timeScale = 1 / 60 }) {
    this.skyMat = skyMat;
    this.sun = sun;
    this.hemi = hemi;
    this.scene = scene;
    this.renderer = renderer;
    this.sky = sky;
    this.materials = materials;
    this.tod = fixHour(startHour);
    this.day = 1;
    this.timeScale = timeScale; // game hours per real second
    this.baseFogNear = scene.fog.near;
    this.baseFogFar = scene.fog.far;
    this.baseExposure = 0.95;
    this.weatherIndex = 0;
    this.weatherTimer = 0;
    this.weatherHours = 3;
    this.sunDir = new THREE.Vector3(-0.4, 0.6, 0.35).normalize();
    this.events = [];
    this.prayers = prayerTimes(new Date());
    this.prayerOrder = PRAYER_NAMES.map((name) => ({ name, hour: this.prayers[name] })).sort((a, b) => a.hour - b.hour);
    this.lastPrayerCheck = -1;
    this.clock = formatClock(this.tod);
    this.weather = WEATHERS[0];
    this.temp = 28;
    this.dayF = 1;
    this.nightF = 0;
    this._apply();
  }

  setQuality(q) {
    this.baseFogNear = q.fogNear;
    this.baseFogFar = q.fogFar;
  }

  refresh() {
    this._apply();
  }

  setTime(hours) {
    this.tod = fixHour(hours);
    this.lastPrayerCheck = this.tod - 0.01;
    this._apply();
  }

  /** Next prayer and minutes until it. */
  nextPrayer() {
    let best = null;
    for (const p of this.prayerOrder) {
      const diff = fixHour(p.hour - this.tod);
      if (!best || diff < best.diff) best = { name: p.name, hour: p.hour, diff };
    }
    return best;
  }

  _checkPrayers(prev, now) {
    for (const p of this.prayerOrder) {
      let crossed = false;
      if (now >= prev) crossed = p.hour > prev && p.hour <= now;
      else crossed = p.hour > prev || (p.hour > 0 && p.hour <= now);
      if (crossed) this.events.push({ type: 'azan', prayer: p.name });
    }
  }

  update(dt) {
    const prev = this.tod;
    const step = dt * this.timeScale;
    this.tod += step;
    if (this.tod >= 24) {
      this.tod -= 24;
      this.day++;
      this.prayers = prayerTimes(new Date());
      this.prayerOrder = PRAYER_NAMES.map((name) => ({ name, hour: this.prayers[name] })).sort((a, b) => a.hour - b.hour);
    }
    this._checkPrayers(prev, this.tod);

    // Weather changes every few game hours
    this.weatherTimer += step;
    if (this.weatherTimer >= this.weatherHours) {
      this.weatherTimer = 0;
      const seed = (this.day * 7 + Math.floor(this.tod / 3) * 13) % WEATHERS.length;
      this.weatherIndex = seed;
    }
    this.weather = WEATHERS[this.weatherIndex];
    this._apply();
    return { clock: this.clock, tod: this.tod, weather: this.weather, temp: this.temp };
  }

  _apply() {
    const tod = this.tod;
    // Sun path: rises in the east at ~6, highest at noon, sets in the west ~18
    const ang = (Math.PI * (tod - 6)) / 12;
    const sinE = Math.sin(ang);
    const dayF = clamp((sinE + 0.10) / 0.24, 0, 1);
    const dayFs = dayF * dayF * (3 - 2 * dayF);
    const duskF = Math.max(0, 1 - Math.abs(sinE) / 0.3) * (sinE > -0.3 ? 1 : 0);
    this.dayF = dayFs;
    this.nightF = 1 - dayFs;
    const w = this.weather;

    if (sinE > -0.02) {
      this.sunDir.set(Math.cos(ang) * 0.85, Math.max(0.08, sinE), 0.32).normalize();
    } else {
      // moon high in the sky at night
      this.sunDir.set(0.32, 0.72, -0.42).normalize();
    }

    const top = new THREE.Color().copy(C.topNight).lerp(C.topDay, dayFs).lerp(C.topDusk, duskF * 0.55);
    const horiz = new THREE.Color().copy(C.horizNight).lerp(C.horizDay, dayFs).lerp(C.horizDusk, duskF * 0.85);
    const ground = new THREE.Color().copy(C.groundNight).lerp(C.groundDay, dayFs).lerp(C.groundDusk, duskF * 0.6);
    const sunCol = new THREE.Color().copy(C.sunNight).lerp(C.sunDay, dayFs).lerp(C.sunDusk, duskF * 0.9);
    const lightCol = new THREE.Color().copy(C.lightNight).lerp(C.lightDay, dayFs).lerp(C.lightDusk, duskF * 0.85);

    // Weather tint
    if (w.cloud > 0) {
      top.lerp(C.cloudGrey, w.cloud * 0.55);
      horiz.lerp(C.cloudGrey, w.cloud * 0.35);
    }
    if (w.haze > 0) {
      horiz.lerp(C.hazeCol, w.haze * 0.4 * (0.35 + 0.65 * dayFs));
      top.lerp(C.hazeCol, w.haze * 0.18 * dayFs);
    }

    const u = this.skyMat.uniforms;
    u.topColor.value.copy(top);
    u.horizonColor.value.copy(horiz);
    u.groundColor.value.copy(ground);
    u.sunColor.value.copy(sunCol);
    u.sunDirection.value.copy(this.sunDir);
    if (u.uStars) u.uStars.value = clamp((0.35 - sinE) / 0.4, 0, 1);
    if (u.uDay) u.uDay.value = dayFs;

    this.sun.color.copy(lightCol);
    // the moon keeps night playable: a soft blue key light instead of full darkness
    this.sun.intensity = (0.58 + 2.7 * dayFs) * (1 - 0.5 * w.cloud);
    this.hemi.color.copy(C.hemiSkyNight).lerp(C.hemiSkyDay, dayFs);
    this.hemi.groundColor.copy(C.hemiGroundNight).lerp(C.hemiGroundDay, dayFs);
    this.hemi.intensity = (0.4 + 0.24 * dayFs) * (1 - 0.15 * w.haze);

    const fog = this.scene.fog;
    fog.color.copy(horiz).lerp(C.cloudGrey, w.cloud * 0.3);
    const weatherFog = 1 - w.haze * 0.28 - w.rain * 0.3 - w.cloud * 0.1;
    const nightFog = 0.9 + 0.1 * dayFs;
    fog.near = this.baseFogNear * weatherFog * nightFog;
    fog.far = this.baseFogFar * weatherFog * nightFog;

    this.scene.background = fog.color;
    this.renderer.toneMappingExposure = this.baseExposure * (0.82 + 0.18 * dayFs);

    if (this.materials?.lamp?.emissiveIntensity !== undefined) {
      this.materials.lamp.emissiveIntensity = 0.35 + 1.9 * this.nightF;
    }

    // temperature curve for Karachi: coolest around 3-5 am, hottest around 3 pm
    const curve = Math.cos((Math.PI * (tod - 15)) / 12);
    this.temp = Math.round(27.5 + curve * 5.5 - w.cloud * 1.5 - w.rain * 2.5);
    this.clock = formatClock(tod);
  }
}
