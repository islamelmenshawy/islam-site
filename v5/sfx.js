// Zero-dependency Web Audio API sound effects engine for Islam Elmenshawy v5 3D Portfolio

const PENTATONIC = [330, 370, 415, 494, 554, 659, 740, 831];
const STORAGE_KEY = "islam_sfx";

function readInitialEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

class SoundEngine {
  constructor() {
    this.enabled = readInitialEnabled();
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.lastTick = 0;
    this.lastHover = 0;
    this._bindUnlock();
  }

  _bindUnlock() {
    if (typeof window === "undefined") return;
    const onGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === "running") {
        window.removeEventListener("pointerdown", onGesture, true);
        window.removeEventListener("keydown", onGesture, true);
        window.removeEventListener("touchstart", onGesture, true);
        window.removeEventListener("wheel", onGesture, true);
      }
    };
    window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    window.addEventListener("keydown", onGesture, { capture: true, passive: true });
    window.addEventListener("touchstart", onGesture, { capture: true, passive: true });
    window.addEventListener("wheel", onGesture, { capture: true, passive: true });
  }

  _ensureCtx() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      this._buildNoise();
    } catch {
      this.ctx = null;
      this.master = null;
    }
    return this.ctx;
  }

  _buildNoise() {
    if (!this.ctx) return;
    try {
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    } catch {
      this.noiseBuf = null;
    }
  }

  unlock() {
    const ctx = this._ensureCtx();
    if (!ctx) return null;
    if (ctx.state === "suspended" && this.enabled && !document.hidden) {
      try {
        ctx.resume().catch(() => {});
      } catch {}
    }
    return ctx;
  }

  _ready() {
    if (!this.enabled || (typeof document !== "undefined" && document.hidden)) return null;
    const ctx = this.unlock();
    if (!ctx || !this.master || ctx.state !== "running") return null;
    return ctx;
  }

  setHidden(hidden) {
    if (!this.ctx) return;
    try {
      if (hidden && this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      } else if (!hidden && this.enabled && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    } catch {}
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(val, persist = true) {
    this.enabled = Boolean(val);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, this.enabled ? "on" : "off");
      } catch {}
    }
    if (this.enabled) {
      this.unlock();
      this._playConfirm();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled, true);
    return this.enabled;
  }

  _playConfirm() {
    const ctx = this._ensureCtx();
    if (!ctx || !this.master) return;
    const run = () => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.3, now);
        osc.frequency.exponentialRampToValueAtTime(784, now + 0.08);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.15);
      } catch {}
    };
    if (ctx.state === "running") run();
    else ctx.resume().then(run).catch(() => {});
  }

  // Soft crystalline detent click when entering a tunnel station
  tick(idx = 0) {
    const nowMs = performance.now();
    if (nowMs - this.lastTick < 70) return;
    const ctx = this._ready();
    if (!ctx) return;
    this.lastTick = nowMs;
    try {
      const now = ctx.currentTime;
      const base = PENTATONIC[Math.abs(idx) % PENTATONIC.length];
      const freq = idx >= 8 ? base * 1.18 : base;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();

      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc1.connect(g);
      osc2.connect(g2);
      g2.connect(g);
      g.connect(this.master);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.052);
      osc2.stop(now + 0.052);
    } catch {}
  }

  // Ultra-soft airy high-frequency micro-blip on card/core hover
  hover() {
    const nowMs = performance.now();
    if (nowMs - this.lastHover < 90) return;
    const ctx = this._ready();
    if (!ctx) return;
    this.lastHover = nowMs;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.032);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  // Crisp minimal tactile UI click
  click() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.032);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  // Warm ascending dual-sine chord + soft bandpass noise swell for drawer open
  open() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [392, 587.3].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * 0.94, now + i * 0.03);
        osc.frequency.exponentialRampToValueAtTime(freq, now + i * 0.03 + 0.08);
        g.gain.setValueAtTime(0.0001, now + i * 0.03);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.11, now + i * 0.03 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.03);
        osc.stop(now + 0.2);
      });

      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.exponentialRampToValueAtTime(1400, now + 0.16);
        filter.Q.value = 1.6;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.09, now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.2);
      }
    } catch {}
  }

  // Gentle descending muted glass tone for drawer close
  close() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.12);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.145);
    } catch {}
  }

  // Smooth swept low-pass noise + soft sub whoosh for tunnel launch / return
  launch(reverse = false) {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.Q.value = 1.8;
        if (reverse) {
          filter.frequency.setValueAtTime(1100, now);
          filter.frequency.exponentialRampToValueAtTime(220, now + 0.27);
        } else {
          filter.frequency.setValueAtTime(220, now);
          filter.frequency.exponentialRampToValueAtTime(1400, now + 0.26);
        }
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.18, now + 0.06);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.master);
        src.start(now);
        src.stop(now + 0.3);
      }

      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = "sine";
      if (reverse) {
        sub.frequency.setValueAtTime(135, now);
        sub.frequency.exponentialRampToValueAtTime(68, now + 0.26);
      } else {
        sub.frequency.setValueAtTime(68, now);
        sub.frequency.exponentialRampToValueAtTime(150, now + 0.25);
      }
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.14, now + 0.05);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
      sub.connect(sg);
      sg.connect(this.master);
      sub.start(now);
      sub.stop(now + 0.29);
    } catch {}
  }

  // Resonant sci-fi harmonic shimmer for clicking the 3D AI Core
  core() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const freqs = [196, 392, 587.3, 784];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.015, now + 0.4);
        const peak = i === 0 ? 0.16 : 0.075 / (i * 0.7 + 0.5);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.03 + i * 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.44);
      });
    } catch {}
  }

  // Pleasant two-note ascending chime for copy link / form submit
  success() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [
        { f: 587.3, t: 0, d: 0.12 },
        { f: 880, t: 0.075, d: 0.16 },
      ].forEach((n) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(0.0001, now + n.t);
        g.gain.linearRampToValueAtTime(0.16, now + n.t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);
      });
    } catch {}
  }
}

export const sfx = new SoundEngine();
