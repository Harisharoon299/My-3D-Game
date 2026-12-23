/**
 * Procedural sound for Karachi City. Everything is synthesised with WebAudio
 * (no audio files to download), and NPC / Azan voices use the device speech
 * engine when it is available. Audio starts on the first tap or key press.
 */
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.engine = null;
    this.ambient = null;
    this.lastStep = 0;
    this.lastSpeak = 0;
    this.lastHorn = 0;
    this.azanUntil = 0;
    this.speechOK =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';
    this.voices = [];
    this.urduVoice = null;
    this.hindiVoice = null;
    this.arabicVoice = null;
    if (this.speechOK) {
      this._loadVoices();
      try {
        window.speechSynthesis.addEventListener('voiceschanged', () => this._loadVoices());
      } catch {
        window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
      }
    }
  }

  _loadVoices() {
    if (!this.speechOK) return;
    try {
      this.voices = window.speechSynthesis.getVoices() || [];
    } catch {
      this.voices = [];
    }
    const find = (re) => this.voices.find((v) => re.test(v.lang || ''));
    this.urduVoice = find(/^ur/i) || null;
    this.hindiVoice = find(/^hi/i) || find(/^en-IN/i) || null;
    this.arabicVoice = find(/^ar/i) || null;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      this._startAmbient();
      this.started = true;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) {
      console.warn('[audio] WebAudio not available', err);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    if (this.muted && this.speechOK) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    return this.muted;
  }

  _noiseBuffer(seconds = 2) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buf;
  }

  _startAmbient() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuffer(3);
    src.loop = true;
    // city traffic rumble
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 240;
    const trafficGain = ctx.createGain();
    trafficGain.gain.value = 0.16;
    src.connect(lp).connect(trafficGain).connect(this.master);
    // wind / weather bed
    const ws = ctx.createBufferSource();
    ws.buffer = this._noiseBuffer(3);
    ws.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.03;
    ws.connect(bp).connect(windGain).connect(this.master);
    // rain hiss (silent in clear weather)
    const rs = ctx.createBufferSource();
    rs.buffer = this._noiseBuffer(2);
    rs.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1900;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rs.connect(hp).connect(rainGain).connect(this.master);
    try {
      src.start();
      ws.start();
      rs.start();
    } catch { /* ignore */ }
    this.ambient = { trafficGain, windGain, rainGain, bp };
  }

  /** Weather + traffic bed. cloud/wind/rain are 0..1, traffic 0..1, speed 0..1. */
  updateAmbient({ traffic = 0.5, cloud = 0, wind = 0.3, rain = 0, speed = 0 }) {
    if (!this.ambient || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.ambient;
    g.trafficGain.gain.setTargetAtTime(0.1 + traffic * 0.14, t, 0.4);
    g.windGain.gain.setTargetAtTime(0.015 + wind * 0.09 + speed * 0.06, t, 0.4);
    g.rainGain.gain.setTargetAtTime(rain * 0.12, t, 0.5);
    g.bp.frequency.setTargetAtTime(420 + wind * 380 + speed * 500, t, 0.5);
  }

  _ready() {
    return this.ctx && this.started && !this.muted;
  }

  footstep(running = false) {
    if (!this._ready()) return;
    const now = performance.now();
    if (now - this.lastStep < (running ? 240 : 300)) return;
    this.lastStep = now;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.12);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 750 + Math.random() * 500;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    const peak = running ? 0.22 : 0.13;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + 0.13);
  }

  door() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  horn(duration = 0.32, far = 0) {
    if (!this._ready()) return;
    const now = performance.now();
    if (now - this.lastHorn < 180) return;
    this.lastHorn = now;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    const peak = Math.max(0.02, 0.13 * (1 - far * 0.75));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    g.gain.setValueAtTime(peak, t + duration);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.05);
    for (const f of [415, 520]) {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = f * (1 + (Math.random() - 0.5) * 0.02);
      osc.connect(g);
      osc.start(t);
      osc.stop(t + duration + 0.07);
    }
    g.connect(this.master);
  }

  engineStart(kind = 'car') {
    if (!this._ready()) return;
    this.engineStop();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = kind === 'bike' ? 900 : 420;
    lp.Q.value = 1.2;
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = kind === 'bike' ? 95 : 60;
    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = kind === 'bike' ? 190 : 120;
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    osc1.connect(lp);
    osc2.connect(g2).connect(lp);
    lp.connect(g).connect(this.master);
    osc1.start(t);
    osc2.start(t);
    g.gain.setTargetAtTime(kind === 'bike' ? 0.06 : 0.075, t, 0.15);
    this.engine = { g, osc1, osc2, lp, kind };
  }

  engineUpdate(speed, maxSpeed, throttle = 0) {
    if (!this.engine || !this.ctx) return;
    const t = this.ctx.currentTime;
    const s = Math.min(1, Math.abs(speed) / Math.max(1, maxSpeed));
    const gear = (s * 3) % 1;
    const base = this.engine.kind === 'bike' ? 88 : 52;
    const freq = base + s * (this.engine.kind === 'bike' ? 150 : 95) + gear * 22 + throttle * 12;
    this.engine.osc1.frequency.setTargetAtTime(freq, t, 0.06);
    this.engine.osc2.frequency.setTargetAtTime(freq * 2.02, t, 0.06);
    this.engine.lp.frequency.setTargetAtTime(320 + s * 1500 + throttle * 500, t, 0.08);
    const vol = this.engine.kind === 'bike' ? 0.05 + s * 0.06 : 0.055 + s * 0.05;
    this.engine.g.gain.setTargetAtTime(vol, t, 0.1);
  }

  engineStop() {
    if (!this.engine) return;
    const e = this.engine;
    this.engine = null;
    try {
      const t = this.ctx.currentTime;
      e.g.gain.setTargetAtTime(0.0001, t, 0.08);
      e.osc1.stop(t + 0.4);
      e.osc2.stop(t + 0.4);
    } catch { /* ignore */ }
  }

  // ---------------------------------------------------------------------------
  // Voices (NPC lines + Azan) through the device speech engine
  // ---------------------------------------------------------------------------
  _utterance(text, lang, { rate = 1, pitch = 1, volume = 1 } = {}) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    let voice = null;
    if (/^ur/i.test(lang)) voice = this.urduVoice || this.hindiVoice;
    else if (/^ar/i.test(lang)) voice = this.arabicVoice || this.urduVoice;
    else if (/^hi/i.test(lang)) voice = this.hindiVoice || this.urduVoice;
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = pitch;
    u.volume = volume;
    return u;
  }

  /**
   * Speaks an NPC line. Prefers the Urdu script with an Urdu voice, falls back
   * to Roman Urdu with a Hindi/Indian English voice, then to any default voice.
   */
  speakNpc(line, dist = 10, seed = 0) {
    if (!this.speechOK || this.muted) return false;
    const now = performance.now();
    if (now < this.azanUntil) return false;
    if (now - this.lastSpeak < 2100) return false;
    let synth;
    try { synth = window.speechSynthesis; } catch { return false; }
    if (synth.speaking || synth.pending) return false;
    this.lastSpeak = now;
    const vol = Math.max(0.25, Math.min(1, 1 - dist / 34));
    const pitch = 0.86 + ((seed * 7) % 10) * 0.03;
    let text, lang;
    if (this.urduVoice && line.ur) {
      text = line.ur;
      lang = 'ur-PK';
    } else {
      text = line.ro || line.ur;
      lang = this.hindiVoice ? 'hi-IN' : 'en-IN';
    }
    try {
      synth.speak(this._utterance(text, lang, { rate: 0.98, pitch, volume: vol }));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Azan call: the Arabic call is queued phrase by phrase in the device voice.
   * If the device has no speech engine, a soft muezzin-style melody plays.
   */
  azan(prayer = 'Zuhr') {
    this.azanStop();
    this.azanUntil = performance.now() + 45000;
    if (this.muted) return;
    const phrases = [
      'Allahu Akbar, Allahu Akbar',
      'Allahu Akbar, Allahu Akbar',
      'Ash-hadu an la ilaha illallah',
      'Ash-hadu an la ilaha illallah',
      'Ash-hadu anna Muhammadar rasulullah',
      'Ash-hadu anna Muhammadar rasulullah',
      'Hayya alas-salah',
      'Hayya alas-salah',
      'Hayya alal-falah',
      'Hayya alal-falah',
      'Allahu Akbar, Allahu Akbar',
      'La ilaha illallah',
    ];
    if (this.speechOK && !(prayer === 'Fajr' && false)) {
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        this.azanPhrases = phrases;
        this.azanIndex = 0;
        const next = () => {
          if (this.azanIndex >= this.azanPhrases.length) return;
          const text = this.azanPhrases[this.azanIndex++];
          const u = this._utterance(text, this.arabicVoice ? 'ar-SA' : 'ar', { rate: 0.82, pitch: 0.9, volume: 1 });
          u.onend = next;
          u.onerror = next;
          try { synth.speak(u); } catch { /* ignore */ }
        };
        next();
        return;
      } catch { /* fall through to melody */ }
    }
    this._azanMelody();
  }

  azanStop() {
    this.azanPhrases = null;
    if (this.speechOK) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
  }

  _azanMelody() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const notes = [
      [0, 1.1, 196], [1.15, 0.5, 220], [1.7, 1.3, 233], [3.05, 0.6, 220], [3.7, 0.7, 196],
      [4.5, 1.4, 174], [6.0, 0.5, 196], [6.55, 0.8, 220], [7.4, 0.4, 233], [7.85, 1.5, 220],
      [9.5, 0.5, 196], [10.05, 0.7, 174], [10.8, 1.6, 196], [12.6, 0.5, 220], [13.15, 0.6, 233],
      [13.8, 1.6, 261], [15.5, 0.5, 233], [16.05, 0.6, 220], [16.7, 1.4, 196], [18.2, 0.7, 174],
      [19.0, 2.2, 196],
    ];
    const t0 = ctx.currentTime + 0.15;
    for (const [start, dur, freq] of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0 + start);
      osc.frequency.linearRampToValueAtTime(freq * 1.015, t0 + start + dur * 0.5);
      osc.frequency.linearRampToValueAtTime(freq * 0.99, t0 + start + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(0.11, t0 + start + 0.08);
      g.gain.setValueAtTime(0.1, t0 + start + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      osc.connect(g).connect(this.master);
      osc.start(t0 + start);
      osc.stop(t0 + start + dur + 0.05);
    }
  }
}
