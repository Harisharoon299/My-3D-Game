import { Capacitor } from '@capacitor/core';

/**
 * Procedural sound for Karachi City. Everything is synthesised with WebAudio
 * (no audio files to download), and NPC / Azan voices use the device speech
 * engine. On the Android app the native TextToSpeech engine is used (the
 * WebView speech engine is often silent there); on a computer the browser
 * speech engine is used. If no speech engine is available at all, NPCs get a
 * soft synthesised "mumble" so they still make a voice-like sound.
 */
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.native = Capacitor.isNativePlatform();
    this.tts = null;
    this.ttsLangs = [];
    this.nativeTTS = false;
    this.nativeUrdu = false;
    this.nativeHindi = false;
    this.nativeArabic = false;
    this.nativeEnglish = false;
    this.busyUntil = 0;
    this.engine = 'none';
    this.master = null;
    this.muted = false;
    this.started = false;
    this.ambient = null;
    this.lastStep = 0;
    this.lastSpeak = 0;
    this.lastHorn = 0;
    this.azanUntil = 0;
    // Bundled human-like voice clips (public/audio/voice) and the recorded Azan
    // (public/audio/azan.mp3). These play instead of the robotic phone TTS.
    this.voiceBase = `${import.meta.env.BASE_URL}audio/voice/`;
    this.voiceIndex = null;
    this.voiceBuffers = new Map();
    this.voiceSrc = null;
    this.voiceToken = 0;
    this.azanSrc = null;
    this.azanBuffer = null;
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
    if (this.native) this._initNative();
    this._loadVoiceIndex();
  }

  /** Loads the list of bundled voice clips (Urdu line -> male / female file). */
  _loadVoiceIndex() {
    if (typeof fetch !== 'function') return;
    fetch(`${this.voiceBase}index.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && typeof j === 'object') this.voiceIndex = j;
      })
      .catch(() => { /* fall back to the speech engine */ });
  }

  /** Fetches and decodes a clip once; keeps only the last 20 decoded clips in RAM. */
  async _clipBuffer(url) {
    const cached = this.voiceBuffers.get(url);
    if (cached) {
      this.voiceBuffers.delete(url);
      this.voiceBuffers.set(url, cached);
      return cached;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`clip ${res.status}`);
    const data = await res.arrayBuffer();
    const buf = await new Promise((resolve, reject) => {
      const p = this.ctx.decodeAudioData(data, resolve, reject);
      if (p && p.catch) p.catch(reject);
    });
    this.voiceBuffers.set(url, buf);
    while (this.voiceBuffers.size > 20) {
      const oldest = this.voiceBuffers.keys().next().value;
      this.voiceBuffers.delete(oldest);
    }
    return buf;
  }

  /** Plays a decoded buffer through the master gain (so mute works). */
  _startBuffer(buf, volume, rate = 1, maxMs = 0) {
    if (!this._ready() || !buf) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g).connect(this.master);
    src.start();
    return { src, g, until: performance.now() + (maxMs || (buf.duration * 1000) / rate + 250) };
  }

  _stopVoice() {
    if (!this.voiceSrc) return;
    try { this.voiceSrc.src.stop(); } catch { /* already ended */ }
    this.voiceSrc = null;
  }

  _stopAzanSrc() {
    if (!this.azanSrc) return;
    try { this.azanSrc.src.stop(); } catch { /* already ended */ }
    this.azanSrc = null;
  }

  /** Loads the Capacitor native TextToSpeech plugin on Android / iOS. */
  _initNative() {
    if (!this.native) return Promise.resolve(false);
    if (this._nativeInit) return this._nativeInit;
    this._nativeInit = (async () => {
      try {
        const mod = await import('@capacitor-community/text-to-speech');
        const tts = mod.TextToSpeech;
        const res = await tts.getSupportedLanguages();
        const langs = (res && res.languages) || [];
        this.tts = tts;
        this.ttsLangs = langs;
        this.nativeUrdu = langs.some((l) => /^ur/i.test(l));
        this.nativeHindi = langs.some((l) => /^hi/i.test(l));
        this.nativeArabic = langs.some((l) => /^ar/i.test(l));
        this.nativeEnglish = langs.some((l) => /^en/i.test(l));
        this.nativeTTS = true;
        this.engine = 'native';
        console.info('[audio] native TTS ready,', langs.length, 'languages');
      } catch (err) {
        this.nativeTTS = false;
        console.warn('[audio] native TTS unavailable', err);
      }
      return this.nativeTTS;
    })();
    return this._nativeInit;
  }

  /** Language for a Roman Urdu NPC line on the native engine. */
  _npcLang() {
    if (this.nativeUrdu) return 'ur-PK';
    if (this.ttsLangs.some((l) => /^en-IN/i.test(l))) return 'en-IN';
    if (this.nativeHindi) return 'hi-IN';
    if (this.nativeEnglish) return 'en-US';
    return this.ttsLangs[0] || 'en-US';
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
    if (this.native) this._initNative();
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
    if (this.muted) this.azanStop();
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
   * Speaks an NPC line. On the Android app the native engine speaks Urdu when
   * an Urdu voice is installed, otherwise Roman Urdu with an Indian voice.
   * On the web the browser speech engine is used. Without any engine a soft
   * synthesised mumble stands in for the voice.
   */
  speakNpc(line, dist = 10, seed = 0, voice = {}) {
    if (this.muted) return false;
    if (!line) return false;
    const now = performance.now();
    if (now < this.azanUntil) return false;
    if (now < this.busyUntil) return false;
    if (now - this.lastSpeak < 1700) return false;
    // Only people close to the player are heard.
    if (dist > 17) return false;
    const text = line.ro || line.ur || '';
    const vol = Math.max(0.55, Math.min(1, 1 - dist / 22));
    let pitch = 0.86 + ((seed * 7) % 10) * 0.035;
    if (voice.kid) pitch = Math.min(1.6, pitch + 0.35);
    else if (voice.female) pitch = Math.min(1.45, pitch + 0.22);
    const ms = Math.min(6500, Math.max(1400, text.length * 66));
    this.lastSpeak = now;

    // 0. Bundled human-like Urdu clips: a male and a female voice per line.
    const entry = this.voiceIndex && line.ur ? this.voiceIndex[line.ur] : null;
    if (entry && this._ready()) {
      const file = voice.female || voice.kid ? entry.f || entry.m : entry.m || entry.f;
      if (file) {
        this._stopVoice();
        const token = ++this.voiceToken;
        this.busyUntil = now + ms;
        this.engine = 'voice';
        const rate = voice.kid ? 1.16 : (voice.female ? 1.01 : 0.98) + ((seed % 5) - 2) * 0.012;
        const url = this.voiceBase + file;
        this._clipBuffer(url)
          .then((buf) => {
            if (token !== this.voiceToken || this.muted || !this._ready()) return;
            this.voiceSrc = this._startBuffer(buf, vol, rate, ms);
          })
          .catch((err) => {
            console.warn('[audio] voice clip failed, using speech engine', err);
            if (token === this.voiceToken && !this.muted) this._speakFallback(text, pitch, vol, now, ms, line);
          });
        return 'voice';
      }
    }
    this.voiceToken++;
    return this._speakFallback(text, pitch, vol, now, ms, line);
  }

  /** Old path: native TTS, then browser speech, then the synthesised mumble. */
  _speakFallback(text, pitch, vol, now, ms, line = null) {
    this.lastSpeak = now;

    // 1. Android / iOS native speech engine
    if (this.nativeTTS && this.tts) {
      this.busyUntil = now + ms;
      try {
        const useUrdu = this.nativeUrdu && line?.ur;
        const said = useUrdu ? line.ur : text;
        const lang = useUrdu ? 'ur-PK' : this._npcLang();
        Promise.resolve(this.tts.speak({ text: said, lang, rate: 0.95, pitch, volume: vol, queueStrategy: 0 }))
          .catch((err) => { console.warn('[audio] native speak failed', err); this.busyUntil = now + 500; });
        this.engine = 'native';
        return 'native';
      } catch (err) {
        this.busyUntil = now + 400;
        console.warn('[audio] native speak threw', err);
      }
    }

    // 2. Browser speech engine (desktop / mobile web)
    if (this.speechOK && !this.native && this.voices.length > 0) {
      let synth;
      try { synth = window.speechSynthesis; } catch { synth = null; }
      if (synth && !synth.speaking && !synth.pending) {
        let said, lang;
        if (this.urduVoice && line?.ur) {
          said = line.ur;
          lang = 'ur-PK';
        } else {
          said = text;
          lang = this.hindiVoice ? 'hi-IN' : 'en-IN';
        }
        this.busyUntil = now + ms;
        try {
          synth.speak(this._utterance(said, lang, { rate: 0.98, pitch, volume: vol }));
          this.engine = 'web';
          return 'web';
        } catch { /* fall through to mumble */ }
      }
    }

    // 3. No speech engine: play a quiet voice-like mumble
    this.busyUntil = now + 500;
    this._mumble(seed, Math.min(2.2, 0.5 + text.length * 0.028), pitch, vol);
    this.engine = 'mumble';
    return 'mumble';
  }

  /** Short synthetic babble used when no speech engine can talk. */
  _mumble(seed, duration = 1.4, pitch = 1, vol = 0.6) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.03;
    const out = ctx.createGain();
    out.gain.value = Math.min(0.42, 0.2 * vol + 0.06);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 850;
    bp.Q.value = 0.8;
    out.connect(bp).connect(this.master);
    let k = Math.floor(Math.abs(seed)) * 7919 + 17;
    const rnd = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
    let t = 0;
    while (t < duration) {
      const syllable = 0.08 + rnd() * 0.12;
      const f0 = (135 + rnd() * 70) * pitch;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f0, t0 + t);
      osc.frequency.linearRampToValueAtTime(f0 * (0.86 + rnd() * 0.3), t0 + t + syllable);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + t);
      g.gain.exponentialRampToValueAtTime(0.65, t0 + t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + syllable);
      osc.connect(g).connect(out);
      osc.start(t0 + t);
      osc.stop(t0 + t + syllable + 0.02);
      t += syllable + 0.04 + rnd() * 0.05;
    }
  }

  /**
   * Azan call: the Arabic call is queued phrase by phrase in the device voice.
   * If the device has no speech engine, a soft muezzin-style melody plays.
   */
  azan(prayer = 'Zuhr') {
    this.azanStop();
    this.azanUntil = performance.now() + 60000;
    if (this.muted) return;
    // Real recorded Azan (human muezzin, CC0, see README credits).
    this.engineAzan = 'clip';
    this._playAzanClip();
  }

  async _playAzanClip() {
    try {
      if (!this._ready()) throw new Error('audio locked');
      if (!this.azanBuffer) {
        const res = await fetch(`${import.meta.env.BASE_URL}audio/azan.mp3`);
        if (!res.ok) throw new Error(`azan ${res.status}`);
        const data = await res.arrayBuffer();
        this.azanBuffer = await new Promise((resolve, reject) => {
          const p = this.ctx.decodeAudioData(data, resolve, reject);
          if (p && p.catch) p.catch(reject);
        });
      }
      if (this.muted) return;
      this._stopAzanSrc();
      this.azanSrc = this._startBuffer(this.azanBuffer, 0.95, 1, 160000);
    } catch (err) {
      console.warn('[audio] azan recording unavailable, speech fallback', err);
      if (!this.muted) this._azanFallback();
    }
  }

  /** Used only when the recorded Azan file cannot be loaded. */
  _azanFallback() {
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
    if (this.nativeTTS && this.tts) {
      const lang = this.nativeArabic ? 'ar-SA' : (this.arabicVoice ? 'ar-SA' : 'en-US');
      (async () => {
        try {
          await this.tts.stop().catch(() => {});
          for (const phrase of phrases) {
            await this.tts.speak({ text: phrase, lang, rate: 0.8, pitch: 0.9, volume: 1, queueStrategy: 1 });
          }
        } catch (err) {
          console.warn('[audio] native azan failed, melody fallback', err);
          this._azanMelody();
        }
      })();
      return;
    }
    if (this.speechOK && !this.native) {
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
    this._stopAzanSrc();
    if (this.tts) {
      try { Promise.resolve(this.tts.stop()).catch(() => {}); } catch { /* ignore */ }
    }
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
