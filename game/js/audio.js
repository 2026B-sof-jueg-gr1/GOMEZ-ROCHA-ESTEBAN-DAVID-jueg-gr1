/* ==========================================================================
   AUDIO — El Último Chulla
   - Música: elemento <audio> con reloj de muestra exacto (currentTime) y
     compensación de latencia de salida, para que las notas y la música nunca
     se desfasen (también tras pausar, reanudar o reiniciar).
   - Efectos: sintetizados con WebAudio (sin archivos extra).
   - Ambiente: capas suaves para menú y cinemáticas.
   ========================================================================== */
(function () {
  'use strict';

  const AudioSys = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    muted: false,
    musicVolume: 0.85,
    sfxVolume: 0.75,
    _track: null,

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.master);
      return this.ctx;
    },

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },

    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.value = m ? 0 : 1;
      if (this._track) this._track.el.muted = m;
      if (window.Progreso) window.Progreso.set('muted', m);
    },

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    },

    setMusicVolume(v) {
      this.musicVolume = v;
      if (this.musicGain) this.musicGain.gain.value = v;
      if (this._track) this._track.el.volume = Math.min(1, v);
      if (window.Progreso) window.Progreso.set('musicVol', v);
    },

    latency() {
      if (!this.ctx) return 0;
      return (this.ctx.outputLatency || this.ctx.baseLatency || 0);
    },

    /* ------------------------------ Música ------------------------------ */
    /** Carga (o reutiliza) una pista. Devuelve un objeto control. */
    play(src, opts) {
      opts = opts || {};
      this.stop(0);
      const el = new Audio();
      el.src = src;
      el.preload = 'auto';
      el.loop = false;
      el.volume = Math.min(1, this.musicVolume);
      el.muted = this.muted;

      const track = {
        el,
        startAt: opts.startAt || 0,
        endAt: opts.endAt || Infinity,
        startedCtx: 0,
        pausedAt: 0,
        paused: false,
        onEnd: opts.onEnd || null,
        onTime: opts.onTime || null,
        done: false
      };
      this._track = track;

      if (opts.fadeIn) {
        el.volume = 0;
        const steps = 20;
        let i = 0;
        const f = setInterval(() => {
          i++;
          el.volume = Math.min(1, this.musicVolume) * (i / steps);
          if (i >= steps) clearInterval(f);
        }, opts.fadeIn / steps);
      }

      el.addEventListener('timeupdate', () => {
        if (!track.paused && track.onTime) track.onTime(el.currentTime);
      });
      el.addEventListener('ended', () => {
        track.done = true;
        if (track.onEnd) track.onEnd();
      });
      el.addEventListener('error', () => {
        track.error = true;
        if (opts.onError) opts.onError();
      });
      // las peticiones de reproducción antes de un gesto pueden fallar: se reintenta
      const doPlay = () => {
        if (track.startAt > 0) el.currentTime = track.startAt;
        const p = el.play();
        if (p && p.catch) p.catch(() => {
          track.blocked = true;
          if (opts.onBlocked) opts.onBlocked();
        });
        track.startedCtx = this.ctx ? this.ctx.currentTime : 0;
      };
      if (el.readyState >= 1) doPlay();
      else el.addEventListener('loadedmetadata', () => { doPlay(); }, { once: true });
      return track;
    },

    /** Tiempo de canción real (s) compensando latencia; null si no suena. */
    time() {
      const tr = this._track;
      if (!tr) return null;
      if (tr.paused) return this._pauseClock;
      const t = tr.el.currentTime - tr.startAt - this.latency();
      this._lastClock = t;
      return t;
    },

    pause() {
      const tr = this._track;
      if (!tr || tr.paused) return;
      this._pauseClock = this._lastClock || 0;
      tr.paused = true;
      tr.el.pause();
    },

    resume() {
      const tr = this._track;
      if (!tr || !tr.paused) return;
      tr.paused = false;
      tr.el.play().catch(() => {});
    },

    stop(fadeMs) {
      const tr = this._track;
      this._track = null;
      if (!tr) return;
      const el = tr.el;
      if (fadeMs) {
        const from = el.volume;
        const t0 = performance.now();
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / fadeMs);
          el.volume = from * (1 - k);
          if (k < 1) requestAnimationFrame(step);
          else { el.pause(); el.src = ''; }
        };
        step();
      } else {
        el.pause();
        el.src = '';
      }
    },

    /* ------------------------------ Efectos ------------------------------ */
    _env(node, t, attack, decay, peak) {
      const g = node.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0.0001, t);
      g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
      g.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    },

    blip(col, quality) {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const scale = [0, 3, 5, 7, 10, 12, 15]; // pentatónica menor
      const semi = scale[Math.min(col, scale.length - 1)] + (quality === 'perfect' ? 12 : 0);
      const f = 523.25 * Math.pow(2, semi / 12);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      o2.type = 'sine';
      o2.frequency.setValueAtTime(f * 2, t);
      g2.gain.value = 0.35;
      this._env(g, t, 0.008, quality === 'perfect' ? 0.5 : 0.32, quality === 'perfect' ? 0.3 : 0.2);
      this._env(g2, t, 0.006, 0.2, 0.12);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.sfxGain);
      o.start(t); o2.start(t);
      o.stop(t + 0.6); o2.stop(t + 0.4);
      // chispa de aire
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx, 0.05);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 6000;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.05, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      n.connect(hp); hp.connect(ng); ng.connect(this.sfxGain);
      n.start(t);
    },

    /**
     * Golpe de batería sintetizado según el tipo medido en el stem de drums.
     * tipo: 0 bombo | 1 caja | 2 hat   fuerza: 0..1   quality: perfect|good|ok
     * Se mezcla bajo, como refuerzo táctil del golpe que ya suena en la pista.
     */
    drum(tipo, fuerza, quality) {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const q = quality === 'perfect' ? 1 : quality === 'good' ? 0.8 : 0.6;
      const v = (0.10 + 0.30 * Math.min(1, fuerza || 0.5)) * q;
      if (tipo === 0) {                       // bombo: seno con caída de tono
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
        this._env(g, t, 0.003, 0.2, v * 1.5);
        o.connect(g); g.connect(this.sfxGain);
        o.start(t); o.stop(t + 0.3);
      } else if (tipo === 1) {                // caja: ruido filtrado + cuerpo
        const n = ctx.createBufferSource();
        n.buffer = this._noise(ctx, 0.2);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
        const ng = ctx.createGain();
        this._env(ng, t, 0.002, 0.13, v);
        n.connect(bp); bp.connect(ng); ng.connect(this.sfxGain);
        n.start(t);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(210, t);
        o.frequency.exponentialRampToValueAtTime(120, t + 0.08);
        this._env(g, t, 0.002, 0.09, v * 0.6);
        o.connect(g); g.connect(this.sfxGain);
        o.start(t); o.stop(t + 0.15);
      } else {                                // hat: chasquido agudo corto
        const n = ctx.createBufferSource();
        n.buffer = this._noise(ctx, 0.08);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 7500;
        const ng = ctx.createGain();
        this._env(ng, t, 0.001, 0.045, v * 0.55);
        n.connect(hp); hp.connect(ng); ng.connect(this.sfxGain);
        n.start(t);
      }
    },

    /**
     * Tambor al presionar una tecla. Un tambor por carril, de grave a agudo.
     * vel: 0..1 (más fuerte en aciertos precisos y en golpes de batería marcados).
     */
    tambor(col, vel) {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const v = Math.max(0.15, Math.min(1, vel == null ? 0.8 : vel));
      const c = Math.max(0, Math.min(3, col | 0));
      const f = [92, 128, 176, 236][c];
      // membrana: tono que cae rápido hacia la nota del tambor
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.9, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      this._env(g, t, 0.002, 0.3 - c * 0.03, 0.62 * v);
      o.connect(g); g.connect(this.sfxGain);
      o.start(t); o.stop(t + 0.45);
      // parcial de la membrana: da el carácter de piel
      const o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(f * 2.4, t);
      o2.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.08);
      this._env(g2, t, 0.002, 0.12, 0.2 * v);
      o2.connect(g2); g2.connect(this.sfxGain);
      o2.start(t); o2.stop(t + 0.25);
      // golpe seco de la baqueta
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx, 0.05);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.9;
      const ng = ctx.createGain();
      this._env(ng, t, 0.001, 0.035, 0.24 * v);
      n.connect(bp); bp.connect(ng); ng.connect(this.sfxGain);
      n.start(t);
    },

    miss() {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 900;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(90, t + 0.16);
      this._env(g, t, 0.005, 0.16, 0.10);
      o.connect(lp); lp.connect(g); g.connect(this.sfxGain);
      o.start(t); o.stop(t + 0.22);
    },

    combo(level) {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const base = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      const n = Math.min(3 + Math.floor(level / 2), 5);
      for (let i = 0; i < n; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(base[i] * (1 + level * 0.01), t + i * 0.055);
        this._env(g, t + i * 0.055, 0.006, 0.34, 0.16);
        o.connect(g); g.connect(this.sfxGain);
        o.start(t + i * 0.055); o.stop(t + i * 0.055 + 0.4);
      }
    },

    light() {
      // "fragmento recuperado": arpegio andino ascendente
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      [440, 554.37, 659.25, 880, 1108.7].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t + i * 0.09);
        this._env(g, t + i * 0.09, 0.01, 0.9, 0.18);
        o.connect(g); g.connect(this.sfxGain);
        o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1);
      });
    },

    click() {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(880, t);
      this._env(g, t, 0.003, 0.07, 0.07);
      o.connect(g); g.connect(this.sfxGain);
      o.start(t); o.stop(t + 0.1);
    },

    whoosh() {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + 0.001;
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx, 0.9);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(300, t);
      bp.frequency.exponentialRampToValueAtTime(2600, t + 0.7);
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.1, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      n.connect(bp); bp.connect(g); g.connect(this.sfxGain);
      n.start(t); n.stop(t + 0.9);
    },

    _noise(ctx, dur) {
      const len = Math.floor(ctx.sampleRate * dur);
      const b = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return b;
    },

    /* --------------------------- Ambiente (menú) --------------------------- */
    ambience() {
      const ctx = this.init();
      if (!this._amb) {
        const g = ctx.createGain();
        g.gain.value = 0;
        g.connect(this.master);
        // drone andino en La menor, pentatónica
        const freqs = [110, 164.81, 220, 329.63];
        const osc = freqs.map((f, i) => {
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          o.type = i % 2 ? 'sine' : 'triangle';
          o.frequency.value = f;
          og.gain.value = i === 0 ? 0.10 : 0.035;
          const lfo = ctx.createOscillator();
          const lg = ctx.createGain();
          lfo.frequency.value = 0.07 + i * 0.033;
          lg.gain.value = 0.018;
          lfo.connect(lg); lg.connect(og.gain);
          o.connect(og); og.connect(g);
          o.start(); lfo.start();
          return [o, lfo];
        });
        this._amb = { gain: g, nodes: osc };
      }
      const g = this._amb.gain;
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.6);
    },

    ambienceOff() {
      if (!this._amb || !this.ctx) return;
      const g = this._amb.gain;
      g.gain.cancelScheduledValues(this.ctx.currentTime);
      g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.9);
    }
  };

  window.AudioSys = AudioSys;
})();
