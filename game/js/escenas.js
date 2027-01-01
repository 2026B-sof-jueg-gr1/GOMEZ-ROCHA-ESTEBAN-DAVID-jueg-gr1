/* ==========================================================================
   ESCENAS NARRATIVAS — Boot, Intro cinematográfica, Menú, Mapa,
   Transición entre canciones y Final.
   ========================================================================== */
(function () {
  'use strict';

  const W = 400, H = 600;
  function setupCamera(scene) {
    scene.cameras.main.setZoom(window.PAL_S || 2).centerOn(W / 2, H / 2);
  }

  const LEVELS = {
    chulla: {
      id: 'chulla', name: 'PLAZA GRANDE', song: 'El Chulla Quiteño',
      sub: 'Centro Histórico de Quito', file: 'audio/chulla-quiteno-letra_hzqT8Idu.mp3',
      length: 72, color: 0xf2b33d, accent: 0xd62828,
      intro: 'La plaza duerme a oscuras.\nTu tambor despierta cada ventana y farol.'
    },
    jilguerito: {
      id: 'jilguerito', name: 'QUITO ANDINO', song: 'Jilguerito',
      sub: 'Yarina · Panecillo y Cruz Loma', file: 'audio/jilguerito_AVMUmdQx.mp3',
      length: 90, color: 0x46e6ff, accent: 0x1f9e7a,
      intro: 'La luz sube hacia los Andes.\nSostén la nota y enciende el horizonte.'
    }
  };

  /* ================================================================== */
  /*  BOOT — precarga de audio                                          */
  /* ================================================================== */
  class BootScene extends Phaser.Scene {
    constructor() { super('Boot'); }

    create() {
      setupCamera(this);
      this.add.rectangle(0, 0, W, H, 0x04060e).setOrigin(0).setDepth(0);
      window.Progreso.load();
      Arte.ensureTextures(this);

      UI.chakana(this, W / 2, 250, 9, 0xf2b33d, 0.9).setDepth(2);
      UI.title(this, W / 2, 320, 'EL ÚLTIMO CHULLA', 24, '#ffe7b0').setDepth(2);
      UI.body(this, W / 2, 350, 'Preparando la ciudad…', 12, '#8fa2c0').setDepth(2);

      const barBg = this.add.rectangle(W / 2, 390, 200, 6, 0x1a2240).setDepth(2);
      const bar = this.add.rectangle(W / 2 - 100, 390, 0, 6, 0xf2b33d).setOrigin(0, 0.5).setDepth(3);

      const files = [LEVELS.chulla.file, LEVELS.jilguerito.file];
      if (window.INTRO_VADIM && window.INTRO_VADIM.file) files.push(window.INTRO_VADIM.file);
      let pressed = false;

      const start = () => {
        if (pressed) return;
        pressed = true;
        window.AudioSys.unlock();
        const d = window.Progreso.data();
        this.scene.start(d.seenIntro ? 'Menu' : 'Intro');
      };

      // Precarga real de los MP3 (se reutilizan después desde el caché HTTP)
      let loaded = 0;
      const done = () => {
        loaded++;
        bar.width = 200 * (loaded / files.length);
        if (loaded >= files.length) {
          this.time.delayedCall(250, () => {
            UI.body(this, W / 2, 430, 'Toca la pantalla para entrar', 13, '#ffe7b0').setDepth(4);
            UI.chip(this, W / 2, 470, 'ENTRAR  ▸', start, { w: 190, h: 44, size: 16 }).g.setDepth(4);
            this.input.once('pointerdown', start);
          });
        }
      };
      files.forEach(f => {
        const a = new Audio();
        a.preload = 'auto';
        a.src = f;
        a.addEventListener('canplaythrough', done, { once: true });
        a.addEventListener('error', done, { once: true });
        a.load();
      });
      this.time.delayedCall(2600, () => {
        if (!pressed) {
          UI.body(this, W / 2, 430, 'Toca la pantalla o pulsa ESPACIO', 13, '#ffe7b0').setDepth(4);
          UI.chip(this, W / 2, 470, 'ENTRAR  ▸', start, { w: 190, h: 44, size: 16 }).g.setDepth(4);
          this.input.once('pointerdown', start);
          this.input.keyboard.once('keydown-SPACE', start);
          this.input.keyboard.once('keydown-ENTER', start);
        }
      });
    }
  }

  /* ================================================================== */
  /*  INTRO JUGABLE — Quito se apaga al pulso del bajo (Vadim, 10 s)    */
  /* ================================================================== */
  const INTRO_X = [146, 254];
  const INTRO_COLS = [0xff6b8a, 0xf2b33d];
  const INTRO_SPAWN_Y = 176;
  const INTRO_HIT_Y = 472;
  const INTRO_TRAVEL = 1.45;
  const INTRO_WIN = 0.24;

  class IntroScene extends Phaser.Scene {
    constructor() { super('Intro'); }

    init(data) {
      this.fromMenu = !!(data && data.fromMenu);
    }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(500, 0, 0, 0);
      const lay = this.buildLayeredCity();
      this.lay = lay;
      this.timers = [];
      this.finished = false;
      this.introTime = 0;
      this.introHits = 0;
      this._relitCursor = 0;
      this._press = [0, 0];
      this._cue = [0, 0];

      const cfg = window.INTRO_VADIM || {
        file: 'audio/vadim_makes_sound-atlas-ecuador-596167.mp3',
        startAt: 2.6, endAt: 12.6, duration: 10.0, notes: []
      };
      this.introCfg = cfg;
      this.notes = cfg.notes.map((n, i) => ({
        t: n.t, c: n.c, s: n.s || 1, state: 0, idx: i, obj: null, glow: null
      }));

      this.buildIntroLanes();
      this.bindIntroInput();

      // Botón saltar
      this.skipChip = UI.chip(this, W - 48, 26, 'SALTAR ▸', () => this.finishIntro(), { w: 78, h: 26, size: 11 });
      this.skipChip.g.setDepth(30); this.skipChip.t.setDepth(31); this.skipChip.z.setDepth(32);

      this.events.once('shutdown', () => {
        window.AudioSys.stop(0);
      });

      this.startIntroMusic();
      this.runTimeline(lay);

      this.input.keyboard.on('keydown-SPACE', () => this.finishIntro());
      this.input.keyboard.on('keydown-ENTER', () => this.finishIntro());
      this.input.keyboard.on('keydown-ESC', () => this.finishIntro());
    }

    startIntroMusic() {
      const cfg = this.introCfg;
      window.AudioSys.unlock();
      this.track = window.AudioSys.play(cfg.file, {
        startAt: cfg.startAt,
        endAt: cfg.endAt,
        fadeIn: 320,
        onTime: cur => { if (cur >= cfg.endAt && !this.finished) this.finishIntro(); }
      });
    }

    buildIntroLanes() {
      const g = this.add.graphics().setDepth(4.1);
      // dos carriles translúcidos sobre la ciudad para probar D y F desde el segundo 1
      [0, 1].forEach(c => {
        const cx = INTRO_X[c];
        g.fillStyle(0x040712, 0.34);
        g.fillRoundedRect(cx - 42, INTRO_SPAWN_Y - 12, 84, INTRO_HIT_Y - INTRO_SPAWN_Y + 52, 12);
        g.lineStyle(1, 0xffffff, 0.08);
        g.strokeRoundedRect(cx - 42, INTRO_SPAWN_Y - 12, 84, INTRO_HIT_Y - INTRO_SPAWN_Y + 52, 12);
      });

      this.pads = [];
      this.keyLabels = [];
      ['D', 'F'].forEach((k, c) => {
        const pad = this.add.graphics().setDepth(4.5);
        this.pads.push(pad);
        const lbl = this.add.text(INTRO_X[c], INTRO_HIT_Y + 33, k, {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '15px',
          color: c === 0 ? '#ff6b8a' : '#f2b33d', fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(4.7).setAlpha(0.7);
        this.keyLabels.push(lbl);
        this.drawIntroPad(c);
      });
    }

    drawIntroPad(c) {
      const g = this.pads[c];
      if (!g) return;
      const x = INTRO_X[c];
      const col = INTRO_COLS[c];
      const eff = Math.max(this._press[c], this._cue[c] * 0.78);
      g.clear();
      g.fillStyle(col, 0.04 + eff * 0.18);
      g.fillRoundedRect(x - 38, INTRO_SPAWN_Y - 6, 76, INTRO_HIT_Y - INTRO_SPAWN_Y + 10, 10);
      g.fillStyle(0x0b1226, 0.9);
      g.fillRoundedRect(x - 34, INTRO_HIT_Y - 12, 68, 26, 8);
      g.lineStyle(1.8, col, 0.45 + eff * 0.55);
      g.strokeRoundedRect(x - 34, INTRO_HIT_Y - 12, 68, 26, 8);
      if (eff > 0.02) {
        g.fillStyle(col, eff * 0.42);
        g.fillRoundedRect(x - 34, INTRO_HIT_Y - 12, 68, 26, 8);
      }
      if (this._cue[c] > 0.06 && !this._press[c]) {
        const k = this._cue[c];
        g.lineStyle(2, 0xfff0c0, k * 0.8);
        g.strokeRoundedRect(x - 34 - 2 * k, INTRO_HIT_Y - 12 - 2 * k, 68 + 4 * k, 26 + 4 * k, 9);
      }
      if (this.keyLabels[c]) this.keyLabels[c].setAlpha(0.65 + eff * 0.35);
    }

    bindIntroInput() {
      const kb = this.input.keyboard;
      kb.on('keydown', e => {
        const k = e.key.toUpperCase();
        if ((k === 'D' || k === 'F') && !e.repeat) this.pressIntro(k === 'D' ? 0 : 1);
      });
      kb.on('keyup', e => {
        const k = e.key.toUpperCase();
        if (k === 'D' || k === 'F') this.releaseIntro(k === 'D' ? 0 : 1);
      });
      // zonas táctiles: mitad izquierda = D, mitad derecha = F (bajo la franja de SALTAR)
      [0, 1].forEach(c => {
        const z = this.add.zone(c * (W / 2), 62, W / 2, H - 62)
          .setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(12);
        z.on('pointerdown', () => this.pressIntro(c));
        z.on('pointerup', () => this.releaseIntro(c));
        z.on('pointerout', () => this.releaseIntro(c));
      });
    }

    pressIntro(col) {
      if (this.finished) return;
      window.AudioSys.unlock();
      if (this.track && this.track.blocked) {
        this.track.blocked = false;
        this.track.el.play().catch(() => {});
      }
      this._press[col] = 1;
      this.drawIntroPad(col);

      // respuesta inmediata del Chulla y su tambor
      window.AudioSys.tambor(col, 0.85);
      if (this.lay && this.lay.hero) {
        this.lay.hero.look(col === 0 ? 1.2 : 2.6);
        if (this.lay.hero.tocar) this.lay.hero.tocar(col, 0.9);
      }

      let best = null, bd = INTRO_WIN;
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.state !== 0 || n.c !== col) continue;
        const d = Math.abs(n.t - this.introTime);
        if (d <= bd) { bd = d; best = n; }
      }
      if (best) this.hitIntroNote(best);
      else this.relightSpark(col, false);
    }

    releaseIntro(col) {
      this._press[col] = 0;
      this.drawIntroPad(col);
    }

    hitIntroNote(n) {
      n.state = 1;
      this.introHits++;
      window.AudioSys.light();
      this.relightSpark(n.c, true);
      if (n.obj) {
        const ring = this.add.circle(n.obj.x, INTRO_HIT_Y, 13, INTRO_COLS[n.c], 0)
          .setStrokeStyle(2.4, 0xfff0c0, 0.95).setDepth(5.6);
        this.tweens.add({
          targets: ring, scale: 2.2, alpha: 0, duration: 280,
          onComplete: () => ring.destroy()
        });
        this.tweens.add({
          targets: n.obj, scaleX: 1.6, scaleY: 1.6, alpha: 0, duration: 160,
          onComplete: () => this.destroyIntroNote(n)
        });
      }
      if (n.glow) n.glow.setAlpha(0);
    }

    relightSpark(col, strong) {
      const lay = this.lay;
      if (!lay) return;
      this.emitSpark(INTRO_X[col], INTRO_HIT_Y - 6);
      if (lay.hero) lay.hero.energy = Math.min(0.95, (lay.hero.energy || 0.2) + (strong ? 0.14 : 0.04));
      if (!strong) return;
      // cada bajo acertado devuelve vida a ventanas apagadas y a un farol
      for (let k = 0; k < 3; k++) {
        const w = lay.windows[(this._relitCursor++) % lay.windows.length];
        if (w && w.o) {
          this.tweens.killTweensOf(w.o);
          this.tweens.add({ targets: w.o, alpha: 0.92, duration: 220 });
        }
      }
      const f = lay.faroles[this.introHits % lay.faroles.length];
      if (f) {
        this.tweens.killTweensOf([f.halo, f.core]);
        this.tweens.add({ targets: f.halo, alpha: 0.32, duration: 260 });
        this.tweens.add({ targets: f.core, alpha: 0.92, duration: 260 });
      }
    }

    destroyIntroNote(n) {
      if (n.obj) { n.obj.destroy(); n.obj = null; }
      if (n.glow) { n.glow.destroy(); n.glow = null; }
    }

    /** Ciudad en capas: cielo, cerros, fachadas, ventanas encendidas. */
    buildLayeredCity() {
      const s = this;
      const sky = [];
      for (let i = 0; i < 46; i++) {
        const k = i / 46;
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.IntegerToColor(0x0b1830),
          Phaser.Display.Color.IntegerToColor(0x1b2a52), 100, k * 100);
        const r = s.add.rectangle(0, i * 13, W, 14, Phaser.Display.Color.GetColor(c.r, c.g, c.b)).setOrigin(0).setDepth(0);
        sky.push(r);
      }
      const stars = Arte.stars(this, { count: 70, seed: 21, maxY: 300, depth: 0.5 });

      const hills = this.add.graphics().setDepth(0.6);
      hills.fillStyle(0x0d1428, 1);
      hills.fillTriangle(-80, 480, 40, 350, 170, 480);
      hills.fillTriangle(120, 480, 240, 320, 380, 480);
      hills.fillTriangle(300, 480, 400, 370, 520, 480);

      // Fachada colonial con ventanas individuales
      const fac = this.add.graphics().setDepth(1);
      fac.fillStyle(0x151d34, 1);
      fac.fillRect(30, 340, 150, 160);
      fac.fillRect(200, 300, 130, 200);
      fac.fillRect(330, 356, 90, 144);
      fac.fillStyle(0x1d2742, 1);
      fac.fillRect(200, 290, 130, 12);
      // catedral
      fac.fillStyle(0x141c32, 1);
      fac.fillRect(160, 286, 46, 214);
      fac.fillRect(150, 300, 12, 20);
      fac.fillEllipse(183, 286, 50, 26);
      fac.fillStyle(0x1e2846, 1);
      fac.fillTriangle(140, 340, 185, 268, 230, 340);
      // tejados
      fac.fillStyle(0x231a2c, 1);
      fac.fillTriangle(24, 340, 105, 312, 186, 340);
      fac.fillTriangle(324, 356, 372, 330, 424, 356);

      const windows = [];
      const r = Arte.rnd(41);
      for (let i = 0; i < 34; i++) {
        const wx = 38 + r() * 370;
        const wy = 356 + r() * 130;
        const w = this.add.rectangle(wx, wy, 7, 10, 0xffcf7a, 0.9).setDepth(1.5);
        windows.push({ o: w, ph: r() * 6.28 });
      }
      // faroles
      const faroles = [];
      [66, 200, 340].forEach((x, i) => {
        const halo = this.add.circle(x, 500, 40, 0xffb347, 0.35).setDepth(2);
        const core = this.add.circle(x, 500, 9, 0xffe6a8, 0.95).setDepth(2.1);
        faroles.push({ halo, core, ph: i });
      });
      // silueta frontal de la plaza
      const ground = this.add.graphics().setDepth(2.2);
      ground.fillStyle(0x04060e, 1);
      ground.fillRect(0, 520, W, 80);

      // personajes mirando la ciudad
      const hero = new Heroe(this, 92, 556, { scale: 1.15, depth: 3 });
      hero.look(2.4);
      hero.energy = 0;

      return { sky, stars, fac, windows, faroles, hero, ground, hills };
    }

    runTimeline(lay) {
      const T = (ms, fn) => this.timers.push(this.time.delayedCall(ms, fn));

      // 1. Apagón inmediato sobre el mundo ordinario (0.2 - 1.5 s)
      T(140, () => {
        this.showCaption('El apagón silencia de golpe\nlas calles de Quito.');
        lay.windows.forEach((w, i) => {
          const order = (i * 19) % lay.windows.length;
          this.time.delayedCall(120 + order * 28, () => {
            this.tweens.add({ targets: w.o, alpha: 0.04, duration: 280 });
          });
        });
        lay.faroles.forEach((f, i) => {
          this.time.delayedCall(260 + i * 220, () => {
            this.tweens.add({ targets: [f.halo, f.core], alpha: 0.02, duration: 320 });
          });
        });
        lay.sky.forEach((r, j) => {
          this.tweens.add({ targets: r, fillColor: 0x070a16, duration: 1300, delay: j * 10 });
        });
      });

      // 2. El bajo entra a 1.64 s: el jugador golpea D y F y ve encenderse ventanas
      T(3600, () => this.showCaption('Tu tambor sigue el pulso:\ncada golpe despierta una ventana.'));

      // 3. Llamado directo a la Plaza Grande
      T(7500, () => this.showCaption('¡Enciende la Plaza Grande!', '#ffe7b0', 16));
    }

    update(time, delta) {
      if (this.finished) return;
      const dt = Math.min(delta / 1000, 0.05);
      const st = window.AudioSys.time();
      if (st != null && st >= 0 && this.track && !this.track.blocked && !this.track.error) {
        if (st > this.introTime - 0.15) this.introTime = st;
      } else {
        this.introTime += dt;
      }

      if (this.lay && this.lay.hero && this.lay.hero.update) {
        this.lay.hero.beatPeriod = this.introCfg.beatSec || 0.8;
        this.lay.hero.update(dt, this.introTime);
      }

      const tNow = this.introTime;
      const speed = (INTRO_HIT_Y - INTRO_SPAWN_Y) / INTRO_TRAVEL;
      const nextCue = [0, 0];

      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.state === 0 && !n.obj && n.t - tNow <= INTRO_TRAVEL) {
          this.spawnIntroNote(n);
        }
        if (n.state === 0) {
          const rem = n.t - tNow;
          if (rem >= -0.05 && rem <= 0.85) {
            const p = 1 - Math.max(0, rem) / 0.85;
            if (p > nextCue[n.c]) nextCue[n.c] = p;
          }
        }
        const y = INTRO_HIT_Y - (n.t - tNow) * speed;
        if (n.obj) {
          n.obj.y = y;
          if (n.glow) n.glow.y = y;
        }
        // fallo seguro en la intro: sin sonido de error ni castigo
        if (n.state === 0 && tNow > n.t + INTRO_WIN) {
          n.state = 2;
          if (n.obj) {
            this.tweens.add({
              targets: [n.obj, n.glow].filter(Boolean),
              alpha: 0, duration: 180,
              onComplete: () => this.destroyIntroNote(n)
            });
          }
        }
      }

      for (let c = 0; c < 2; c++) {
        if (Math.abs(nextCue[c] - this._cue[c]) > 0.02) {
          this._cue[c] = nextCue[c];
          if (!this._press[c]) this.drawIntroPad(c);
        }
      }

      if (tNow >= (this.introCfg.duration || 10.0)) {
        this.finishIntro();
      }
    }

    spawnIntroNote(n) {
      const cx = INTRO_X[n.c];
      const col = INTRO_COLS[n.c];
      const speed = (INTRO_HIT_Y - INTRO_SPAWN_Y) / INTRO_TRAVEL;
      const y = INTRO_HIT_Y - (n.t - this.introTime) * speed;
      const glow = this.add.circle(cx, y, 25, col, 0.30).setDepth(5.0).setBlendMode('ADD');
      const g = this.add.graphics();
      g.fillStyle(col, 1);
      g.fillRoundedRect(-26, -10, 52, 20, 8);
      g.fillStyle(0xffffff, 0.85);
      g.fillRoundedRect(-23, -7, 46, 5, 3);
      g.lineStyle(1.5, 0xfff0c0, 0.7);
      g.strokeRoundedRect(-26, -10, 52, 20, 8);
      n.obj = this.add.container(cx, y, [g]).setDepth(5.2);
      n.glow = glow;
    }

    emitSpark(x, y) {
      const p = this.add.particles(x, y, 'spark', {
        lifespan: 1200,
        speed: { min: 10, max: 60 },
        angle: { min: 200, max: 340 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 1, end: 0 },
        tint: [0xffe08a, 0xffb347, 0xffffff],
        frequency: 60,
        quantity: 2
      }).setDepth(4);
      this.time.delayedCall(1500, () => p.stop());
    }

    showCaption(text, color, size) {
      this.fadeCaption();
      const y = 104;
      this.caption = this.add.text(W / 2, y, text, {
        fontFamily: '"Trebuchet MS", sans-serif',
        fontSize: (size || 14) + 'px',
        color: typeof color === 'string' ? color : '#f2f6ff',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: 328 }
      }).setOrigin(0.5).setDepth(10).setAlpha(0);
      this.caption.setStroke('#04060e', 5);
      this.tweens.add({ targets: this.caption, alpha: 1, y: y - 4, duration: 500, ease: 'Sine.easeOut' });
    }

    fadeCaption() {
      if (this.caption) {
        const c = this.caption;
        this.caption = null;
        this.tweens.add({ targets: c, alpha: 0, duration: 320, onComplete: () => c.destroy() });
      }
    }

    finishIntro() {
      if (this.finished) return;
      this.finished = true;
      if (this.timers) this.timers.forEach(t => { if (t && !t.hasDispatched) t.remove(); });
      window.AudioSys.stop(380);
      this.cameras.main.fadeOut(420, 4, 6, 14);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        window.Progreso.set('seenIntro', true);
        // Regla de los 3 minutos: en el primer arranque entra directo a Plaza Grande
        if (this.fromMenu) this.scene.start('Menu');
        else this.scene.start('Juego', { level: 'chulla' });
      });
    }
  }

  /* ================================================================== */
  /*  MENÚ                                                              */
  /* ================================================================== */
  class MenuScene extends Phaser.Scene {
    constructor() { super('Menu'); }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(500, 0, 0, 0);
      this.back = Arte.menuBackdrop(this);
      Arte.ensureTextures(this);
      const d = window.Progreso.data();

      // Título con animación de entrada
      const logo = this.add.container(W / 2, 128).setDepth(5);
      const halo = this.add.circle(0, 0, 120, 0xffb347, 0.07);
      const t1 = this.add.text(0, -22, 'EL ÚLTIMO', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '42px',
        color: '#fff3dc', fontStyle: 'bold'
      }).setOrigin(0.5);
      const t2 = this.add.text(0, 22, 'CHULLA', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '62px',
        color: '#f2b33d', fontStyle: 'bold'
      }).setOrigin(0.5);
      t1.setStroke('#1a1206', 6); t2.setStroke('#4a2c06', 7);
      const t3 = this.add.text(0, 62, 'EL RESPLANDOR DE QUITO', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '14px',
        color: '#9fb3d1', letterSpacing: 3
      }).setOrigin(0.5);
      logo.add([halo, t1, t2, t3]);
      this.tweens.add({ targets: t2, scale: { from: 0.7, to: 1 }, duration: 700, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t3, alpha: { from: 0, to: 1 }, duration: 900, delay: 400 });
      this.tweens.add({ targets: halo, scale: { from: 0.8, to: 1.25 }, alpha: { from: 0.12, to: 0.03 }, duration: 2600, yoyo: true, repeat: -1 });

      // Fragmentos de luz obtenidos
      const frag = this.add.container(W / 2, 210).setDepth(5);
      for (let i = 0; i < 2; i++) {
        const on = i < d.fragments;
        const s = this.add.star(-21 + i * 42, 0, 5, 6, 13, on ? 0xffd479 : 0x243050)
          .setStrokeStyle(1.8, on ? 0xfff0c0 : 0x3a4767);
        if (on) this.tweens.add({ targets: s, angle: 360, duration: 9000, repeat: -1 });
        frag.add(s);
      }
      frag.add(this.add.text(0, 28, d.fragments + '/2 FRAGMENTOS DE LUZ', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#6f83a5'
      }).setOrigin(0.5));

      const items = [
        { label: 'JUGAR', color: 0xf2b33d, act: () => this.scene.start('Mapa') },
        { label: 'HISTORIA', color: 0x46e6ff, act: () => this.scene.start('Intro', { fromMenu: true }) },
        { label: 'NIVELES', color: 0x9b7bff, act: () => this.scene.start('Mapa') },
        { label: 'CONFIGURACIÓN', color: 0x1f9e7a, act: () => this.scene.start('Config') },
        { label: 'CRÉDITOS', color: 0xd62828, act: () => this.scene.start('Creditos') }
      ];
      items.forEach((it, i) => {
        const y = 272 + i * 50;
        const b = UI.button(this, W / 2, y, 290, 46, it.label, {
          color: it.color, glow: it.color, size: 19,
          onClick: it.act
        }).setDepth(6).setAlpha(0);
        b.y = y + 18;
        this.tweens.add({ targets: b, y: y, alpha: 1, duration: 420, delay: 120 + i * 90, ease: 'Back.easeOut' });
      });

      UI.textile(this, W / 2 - 120, 540, 240, 10).setDepth(6);
      this.add.text(W / 2, 572, 'Música: El Chulla Quiteño · Jilguerito (Yarina)', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '12px', color: '#5d6f8f'
      }).setOrigin(0.5).setDepth(6);

      // Mute
      const muteChip = UI.chip(this, W - 26, 26, window.AudioSys.muted ? '×' : '♪', () => {
        const m = window.AudioSys.toggleMute();
        muteChip.setLabel(m ? '×' : '♪');
      }, { w: 32, h: 28 });
      muteChip.g.setDepth(8); muteChip.t.setDepth(9); muteChip.z.setDepth(9);

      window.AudioSys.unlock();
      this.time.delayedCall(150, () => window.AudioSys.ambience());
      this.events.once('shutdown', () => window.AudioSys.ambienceOff());

      this.input.keyboard.on('keydown-ENTER', () => this.scene.start('Mapa'));
      this.input.keyboard.on('keydown-M', () => {
        const m = window.AudioSys.toggleMute();
        muteChip.setLabel(m ? '×' : '♪');
      });

      // Partículas de polvo suspendido
      this.dust = this.add.particles(0, 0, 'brasa', {
        x: { min: 0, max: W }, y: { min: 200, max: H },
        lifespan: 9000, speedY: { min: -8, max: -3 }, speedX: { min: -6, max: 6 },
        scale: { start: 0.35, end: 0 },
        alpha: { start: 0.35, end: 0 },
        tint: [0xffd479, 0x46e6ff],
        frequency: 320, quantity: 1
      }).setDepth(4);
    }

    update(time, delta) {
      Arte.updateMenuBackdrop(this.back, time / 1000, 0.45 + 0.2 * Math.sin(time / 2600));
    }
  }

  /* ================================================================== */
  /*  MAPA DE NIVELES                                                   */
  /* ================================================================== */
  class MapScene extends Phaser.Scene {
    constructor() { super('Mapa'); }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(400, 0, 0, 0);
      const d = window.Progreso.data();
      this.add.rectangle(0, 0, W, H, 0x050812).setOrigin(0).setDepth(0);

      // Fondo de ciudad minimalista con aurora
      const bg = this.add.graphics().setDepth(0.5);
      for (let i = 0; i < 30; i++) {
        const k = i / 30;
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.IntegerToColor(0x060a18),
          Phaser.Display.Color.IntegerToColor(0x16203e), 100, k * 100);
        bg.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
        bg.fillRect(0, i * 20, W, 21);
      }
      Arte.stars(this, { count: 50, seed: 9, maxY: 340, depth: 0.6 });

      const hills = this.add.graphics().setDepth(0.8);
      hills.fillStyle(0x0a0f20, 1);
      hills.fillTriangle(-70, 600, 30, 420, 150, 600);
      hills.fillTriangle(120, 600, 250, 360, 400, 600);
      hills.fillTriangle(280, 600, 380, 440, 520, 600);
      hills.fillStyle(0x070b16, 1);
      hills.fillEllipse(110, 640, 300, 200);

      UI.title(this, W / 2, 34, 'MAPA DE QUITO', 20, '#ffe7b0').setDepth(5);
      this.add.text(W / 2, 54, 'Dos canciones. Dos fragmentos de luz.', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#7f92b3'
      }).setOrigin(0.5).setDepth(5);

      this.makeNode(142, 250, LEVELS.chulla, d, true);
      this.makeNode(268, 420, LEVELS.jilguerito, d, false);

      // camino punteado entre nodos
      const path = this.add.graphics().setDepth(2);
      path.lineStyle(2, 0x3a4a6e, 0.9);
      for (let i = 0; i <= 22; i++) {
        const k = i / 22;
        const x = Phaser.Math.Interpolation.QuadraticBezier(k, 142, 300, 268);
        const y = Phaser.Math.Interpolation.QuadraticBezier(k, 250, 300, 420);
        path.fillStyle(d.unlocked.jilguerito ? 0xffd479 : 0x2a3550, i % 2 ? 0.9 : 0.35);
        path.fillCircle(x, y, d.unlocked.jilguerito ? 2.4 : 1.8);
      }

      UI.button(this, 60, 60, 74, 32, '◂ MENÚ', {
        color: 0x9fb3d1, size: 12, onClick: () => this.scene.start('Menu')
      }).setDepth(8);

      // Fragmentos
      const fc = this.add.container(W - 78, 60).setDepth(8);
      fc.add(this.add.text(0, 0, 'LUZ  ' + d.fragments + '/2', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '12px', color: '#ffd479', fontStyle: 'bold'
      }).setOrigin(0.5));

      this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
    }

    /** Nodos ilustrados: cuadro con el escenario del nivel + estado. */
    makeNode(x, y, lvl, d, first) {
      const unlocked = d.unlocked[lvl.id];
      const done = d.completed[lvl.id];
      const isJil = lvl.id === 'jilguerito';
      const w = 168, h = 118;

      const c = this.add.container(x, y).setDepth(4);
      const card = this.add.graphics();
      // marco
      card.fillStyle(0x0a1226, 0.96);
      card.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      card.lineStyle(2, unlocked ? lvl.color : 0x2a3550, unlocked ? 0.95 : 0.6);
      card.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
      c.add(card);

      // miniatura del escenario (versión reducida dibujada a mano)
      const mini = this.add.graphics();
      mini.fillStyle(unlocked ? (isJil ? 0x0e1730 : 0x121a30) : 0x080b16, 1);
      mini.fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, 64, 10);
      if (isJil) {
        mini.fillStyle(unlocked ? 0x1a2144 : 0x0c1020, 1);
        mini.fillTriangle(-w / 2 + 4, 18, -10, -36, 80, 18);
        mini.fillStyle(unlocked ? 0xdfe9f7 : 0x243050, 1);
        mini.fillTriangle(-10, -36, -18, -20, -2, -22);
        mini.fillStyle(unlocked ? 0x0a0f28 : 0x080b16, 1);
        mini.fillTriangle(-80, 20, -30, -10, 30, 20);
        // ciudad
        const rr = Arte.rnd(5);
        for (let i = 0; i < 9; i++) {
          const bx = -w / 2 + 10 + i * 17;
          const bh = 6 + rr() * 12;
          mini.fillRect(bx, 56 - bh, 12, bh);
          if (unlocked) {
            mini.fillStyle(0xffcf7a, 0.9);
            mini.fillRect(bx + 3, 56 - bh + 2, 2, 2);
            mini.fillStyle(0x0a0f28, 1);
          }
        }
        if (unlocked) {
          mini.fillStyle(0xffd479, 0.5);
          mini.fillCircle(-14, 24, 22);
        }
      } else {
        // plaza: catedral + carondelet
        mini.fillStyle(unlocked ? 0x20294a : 0x0c1020, 1);
        mini.fillRect(-46, 6, 92, 58);
        mini.fillTriangle(-56, 6, 0, -26, 56, 6);
        mini.fillRect(-56, 2, 18, 62);
        mini.fillRect(38, 2, 18, 62);
        mini.fillEllipse(-47, 2, 22, 16);
        mini.fillEllipse(47, 2, 22, 16);
        mini.fillStyle(unlocked ? 0xffcf7a : 0x1a2340, 1);
        [[-30, 22], [0, 22], [30, 22], [-41, 12], [41, 12]].forEach(p => mini.fillRect(p[0], p[1], 6, 9));
        mini.fillStyle(unlocked ? 0xffb347 : 0x141c32, 0.35);
        mini.fillCircle(0, 40, 40);
      }
      c.add(mini);

      // estado
      let badge;
      if (!unlocked) {
        badge = this.add.text(0, -h / 2 - 1, '✕', {
          fontFamily: 'sans-serif', fontSize: '22px', color: '#54658a', fontStyle: 'bold'
        }).setOrigin(0.5);
        mini.setAlpha(0.85);
      } else if (done) {
        badge = this.add.star(w / 2 - 16, -h / 2 + 4, 5, 5, 11, 0xffd479).setStrokeStyle(1.5, 0xfff0c0);
        this.tweens.add({ targets: badge, scale: { from: 0.6, to: 1 }, duration: 600, delay: 300, ease: 'Back.easeOut' });
      } else {
        badge = this.add.circle(w / 2 - 16, -h / 2 + 8, 6, lvl.color, 1);
        this.tweens.add({ targets: badge, scale: { from: 1, to: 1.45 }, alpha: { from: 1, to: 0.3 }, duration: 900, yoyo: true, repeat: -1 });
      }
      c.add(badge);

      // textos
      const num = this.add.text(-w / 2 + 12, h / 2 - 44, (first ? '1' : '2') + '. ' + lvl.name, {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '12px', color: unlocked ? '#fff3dc' : '#54658a', fontStyle: 'bold'
      }).setOrigin(0, 0.5);
      const song = this.add.text(-w / 2 + 12, h / 2 - 28, lvl.song, {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px',
        color: unlocked ? Phaser.Display.Color.IntegerToColor(lvl.color).rgba : '#3d4a68'
      }).setOrigin(0, 0.5);
      const best = this.add.text(-w / 2 + 12, h / 2 - 13, unlocked
        ? (d.best[lvl.id] ? 'MEJOR ' + d.best[lvl.id] + ' · ' + (d.bestLight[lvl.id] || 0) + '% luz' : 'SIN JUGAR')
        : 'SE DESBLOQUEA AL COMPLETAR EL 1', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '8.5px', color: '#6f83a5'
      }).setOrigin(0, 0.5);
      c.add([num, song, best]);

      if (unlocked) {
        const zone = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
        c.add(zone);
        zone.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.04, duration: 160 }));
        zone.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 160 }));
        zone.on('pointerdown', () => {
          window.AudioSys.click();
          this.cameras.main.fadeOut(280, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Juego', { level: lvl.id }));
        });
      } else {
        c.setAlpha(0.92);
        // mensaje al tocar un nivel bloqueado
        const z2 = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: false });
        c.add(z2);
        z2.on('pointerdown', () => {
          const m = this.add.text(W / 2, 520, 'Completa "El Chulla Quiteño" para desbloquear Jilguerito.', {
            fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#ffffff',
            backgroundColor: '#1a2240', padding: { x: 10, y: 6 }, align: 'center',
            wordWrap: { width: 300 }
          }).setOrigin(0.5).setDepth(20);
          this.time.delayedCall(2400, () => m.destroy());
        });
      }
      c.setScale(0.92);
      this.tweens.add({ targets: c, scale: 1, duration: 500, delay: first ? 150 : 300, ease: 'Back.easeOut' });
    }
  }

  /* ================================================================== */
  /*  CONFIGURACIÓN                                                     */
  /* ================================================================== */
  class ConfigScene extends Phaser.Scene {
    constructor() { super('Config'); }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.add.rectangle(0, 0, W, H, 0x050812).setOrigin(0).setDepth(0);
      const back = Arte.menuBackdrop(this);
      back.stars.forEach(s => s.o.setAlpha(0.3));
      this.bg = back;

      UI.title(this, W / 2, 70, 'CONFIGURACIÓN', 22, '#ffe7b0').setDepth(5);
      const d = window.Progreso.data();

      const rows = [];
      // Música
      rows.push(['MÚSICA', () => d.musicVol > 0.01 ? Math.round(d.musicVol * 100) + '%' : 'SILENCIO',
        (dir) => {
          d.musicVol = Phaser.Math.Clamp((d.musicVol || 0.85) + dir * 0.15, 0, 1);
          window.AudioSys.setMusicVolume(d.musicVol);
          window.Progreso.set('musicVol', d.musicVol);
        }]);
      // Efectos
      rows.push(['EFECTOS', () => window.AudioSys.muted ? 'SILENCIO' : 'ACTIVADOS',
        () => {
          const m = window.AudioSys.toggleMute();
          window.Progreso.set('muted', m);
        }]);
      // Calidad de efectos
      rows.push(['EFECTOS VISUALES', () => d.quality === 'medio' ? 'MEDIO' : 'ALTO',
        () => {
          d.quality = d.quality === 'medio' ? 'alto' : 'medio';
          window.Progreso.set('quality', d.quality);
        }]);
      // Progreso
      rows.push(['REINICIAR PROGRESO', () => 'BORRAR', () => {
        window.Progreso.reset();
        window.AudioSys.setMuted(false);
        this.scene.restart();
      }]);

      let y = 170;
      rows.forEach(([label, value, action], i) => {
        const c = this.add.container(W / 2, y).setDepth(5);
        const g = this.add.graphics();
        g.fillStyle(0x0b1224, 0.9);
        g.fillRoundedRect(-160, -22, 320, 44, 10);
        g.lineStyle(1, 0x2c3a5c, 1);
        g.strokeRoundedRect(-160, -22, 320, 44, 10);
        const l = this.add.text(-144, 0, label, {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '13px', color: '#d9e2f2', fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        const v = this.add.text(96, 0, value(), {
          fontFamily: '"Segoe UI", sans-serif', fontSize: '12px', color: '#ffd479'
        }).setOrigin(1, 0.5);
        c.add([g, l, v]);
        // flechas
        const mkArrow = (x, txt, dir) => {
          const t = this.add.text(x, 0, txt, {
            fontFamily: 'sans-serif', fontSize: '18px', color: '#7f92b3'
          }).setOrigin(0.5).setInteractive({ useHandCursor: true });
          t.on('pointerdown', () => {
            window.AudioSys.click();
            action(dir);
            v.setText(value());
            if (i === 3) this.scene.restart();
          });
          return t;
        };
        if (i < 3) {
          c.add(mkArrow(118, '◂', -1));
          c.add(mkArrow(148, '▸', 1));
        } else {
          const z = this.add.zone(130, 0, 70, 40).setInteractive({ useHandCursor: true });
          z.on('pointerdown', () => { window.AudioSys.click(); action(); });
          c.add(z);
          v.setColor('#e2635c');
        }
        c.setAlpha(0);
        this.tweens.add({ targets: c, alpha: 1, duration: 300, delay: i * 80 });
        y += 62;
      });

      UI.body(this, W / 2, 430, 'Controles\nD F J K · toca o desliza sobre las columnas\nP pausa · R reintentar · M silencio', 12, '#7f92b3').setDepth(5);

      UI.button(this, W / 2, 520, 180, 40, '◂ VOLVER', {
        color: 0x9fb3d1, size: 14, onClick: () => this.scene.start('Menu')
      }).setDepth(6);
      this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
    }

    update(t) { Arte.updateMenuBackdrop(this.bg, t / 1000, 0.35); }
  }

  /* ================================================================== */
  /*  CRÉDITOS                                                          */
  /* ================================================================== */
  class CreditosScene extends Phaser.Scene {
    constructor() { super('Creditos'); }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.add.rectangle(0, 0, W, H, 0x050812).setOrigin(0).setDepth(0);
      this.bg = Arte.menuBackdrop(this);
      this.bg.stars.forEach(s => s.o.setAlpha(0.3));

      UI.title(this, W / 2, 70, 'CRÉDITOS', 22, '#ffe7b0').setDepth(5);
      const lines = [
        ['UN JUEGO DE RITMO SOBRE QUITO', '#ffd479', 12],
        ['', '#fff', 6],
        ['Música', '#8fb0d8', 10],
        ['"El Chulla Quiteño" — dominio popular ecuatoriano', '#e6eefc', 11],
        ['"Jilguerito" — Yarina', '#e6eefc', 11],
        ['', '#fff', 6],
        ['Diseño, código y arte procedural', '#8fb0d8', 10],
        ['Escenarios, héroe y efectos dibujados por código\ncon Phaser 3 (sin imágenes externas)', '#e6eefc', 11],
        ['', '#fff', 6],
        ['Análisis musical', '#8fb0d8', 10],
        ['Tempo y ataques detectados por flujo espectral\nsobre las grabaciones originales', '#e6eefc', 11],
        ['', '#fff', 6],
        ['Hecho con cariño por y para Quito.', '#ffd479', 12]
      ];
      let y = 118;
      lines.forEach(([txt, color, size]) => {
        if (txt) {
          this.add.text(W / 2, y, txt, {
            fontFamily: '"Segoe UI", sans-serif', fontSize: size + 'px', color,
            align: 'center', wordWrap: { width: 320 }, lineSpacing: 4
          }).setOrigin(0.5, 0).setDepth(5);
          y += size * (txt.split('\n').length) + 14;
        } else y += 8;
      });
      UI.textile(this, W / 2 - 90, y + 4, 180, 8).setDepth(5);

      UI.button(this, W / 2, 556, 150, 36, '◂ VOLVER', {
        color: 0x9fb3d1, size: 13, onClick: () => this.scene.start('Menu')
      }).setDepth(6);
      this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
    }

    update(t) { Arte.updateMenuBackdrop(this.bg, t / 1000, 0.3); }
  }

  /* ================================================================== */
  /*  TRANSICIÓN — tras completar el nivel 1                            */
  /* ================================================================== */
  class TransicionScene extends Phaser.Scene {
    constructor() { super('Transicion'); }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(600, 0, 0, 0);
      this.add.rectangle(0, 0, W, H, 0x04060e).setOrigin(0).setDepth(0);
      Arte.ensureTextures(this);

      const P = Arte.plazaGrande(this);
      this.P = P;
      Arte.updatePlaza(P, 0.82, 0, 0);

      // silueta lejana de las cumbres andinas aún en penumbra (hito hacia el Cap. 2)
      const cumbres = this.add.graphics().setDepth(1.51);
      cumbres.lineStyle(1.4, 0x46e6ff, 0.32);
      cumbres.beginPath();
      cumbres.moveTo(0, 188);
      cumbres.lineTo(86, 152);
      cumbres.lineTo(152, 168);
      cumbres.lineTo(214, 126);
      cumbres.lineTo(286, 160);
      cumbres.lineTo(352, 142);
      cumbres.lineTo(W, 172);
      cumbres.strokePath();
      const beacon = this.add.circle(214, 124, 5, 0x46e6ff, 0.75).setDepth(1.53);
      this.tweens.add({ targets: beacon, scale: { from: 0.8, to: 1.8 }, alpha: { from: 0.85, to: 0.2 }, duration: 1400, yoyo: true, repeat: -1 });

      // rayos de luz que salen de la ciudad hacia la montaña
      const beams = this.add.graphics().setDepth(1.52);
      beams.fillStyle(0xffd479, 0.055);
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 52;
        beams.fillTriangle(x, 560, x - 26, 120, x + 26, 120);
      }
      beams.setAlpha(0);
      this.tweens.add({ targets: beams, alpha: 1, duration: 3200, delay: 1000 });

      const hero = new Heroe(this, 200, 566, { scale: 1.2, depth: 3 });
      hero.look(2);
      hero.energy = 0.9;
      this.hero = hero;

      // ---- fragmento de luz ----
      const frag = this.add.star(W / 2, 214, 5, 14, 30, 0xffd479)
        .setStrokeStyle(2, 0xfff0c0).setDepth(6).setAlpha(0).setScale(0);
      const fragLabel = this.add.text(W / 2, 254, 'PRIMER FRAGMENTO DE LUZ', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '13px', color: '#ffd479',
        fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(6).setAlpha(0);

      // Cierre: resuelve la meta local y abre la gran pregunta del Capítulo 2 (<= 2 líneas)
      const cap = this.add.text(W / 2, 326,
        'La Plaza Grande recuperó su resplandor.\n¿Podrá tu compás despertar los Andes?', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '13.5px', color: '#fff3dc',
        align: 'center', wordWrap: { width: 312 }, lineSpacing: 6
      }).setOrigin(0.5).setDepth(6).setAlpha(0);

      const unlock = this.add.text(W / 2, 398, 'SE DESBLOQUEÓ: JILGUERITO', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '14px', color: '#46e6ff',
        fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(6).setAlpha(0);

      this.tweens.add({ targets: frag, alpha: 1, scale: 1, duration: 900, delay: 1800, ease: 'Back.easeOut' });
      this.tweens.add({ targets: frag, angle: 360, duration: 12000, repeat: -1 });
      this.tweens.add({ targets: frag, y: 204, duration: 1600, yoyo: true, repeat: -1, delay: 2700, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: fragLabel, alpha: 1, duration: 700, delay: 1900 });
      this.tweens.add({ targets: cap, alpha: 1, y: 318, duration: 800, delay: 2500 });
      this.tweens.add({ targets: unlock, alpha: 1, y: 390, duration: 800, delay: 3600, ease: 'Back.easeOut' });

      window.AudioSys.light();

      const go = () => {
        this.cameras.main.fadeOut(450, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Juego', { level: 'jilguerito' }));
      };

      const btn = UI.button(this, W / 2, 488, 250, 46, 'IR A JILGUERITO ▸', {
        color: 0x46e6ff, size: 15, onClick: go
      }).setDepth(8).setAlpha(0);
      this.tweens.add({ targets: btn, alpha: 1, duration: 700, delay: 6000 });

      UI.button(this, W / 2, 548, 150, 32, 'MAPA', {
        color: 0x9fb3d1, size: 12, onClick: () => this.scene.start('Mapa')
      }).setDepth(8);

      this.time.delayedCall(7400, () => {
        this.autoTimer = this.time.delayedCall(8000, go);
      });
    }

    update(time, delta) {
      Arte.updatePlaza(this.P, 0.82 + 0.05 * Math.sin(time / 1500), time / 1000, 0);
      if (this.hero) this.hero.update(delta / 1000, time / 1000);
    }
  }

  /* ================================================================== */
  /*  FINAL — Quito resplandeciente                                     */
  /* ================================================================== */
  class FinalScene extends Phaser.Scene {
    constructor() { super('Final'); }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(800, 0, 0, 0);
      Arte.ensureTextures(this);

      // Fondo: panorama andino ya iluminado
      const P = Arte.andes(this);
      this.P = P;
      Arte.updateAndes(P, 1, 0, 0);

      // ciudad + plaza iluminadas encima
      const P2 = Arte.plazaGrande(this);
      this.P2 = P2;
      P2.stars.forEach(s => s.o.setDepth(1));
      P2.windowObjs.forEach(w => w.g.setDepth(1.63));
      Arte.updatePlaza(P2, 1, 0, 0);

      // --- primero se ve la ciudad apagada, luego la onda de luz ---
      this.overlay = this.add.rectangle(0, 0, W, H, 0x02030a, 0.86).setOrigin(0).setDepth(20);
      this.add.text(W / 2, 300, '', {}).setVisible(false);

      const hero = new Heroe(this, 200, 566, { scale: 1.25, depth: 22 });
      hero.look(2);
      hero.energy = 1;
      hero.celebrate();
      this.time.delayedCall(400, () => this.hero = hero);
      this.hero2 = hero;

      // onda luminosa
      this.wave = this.add.circle(200, 470, 10, 0xfff0c0, 0.9).setDepth(21).setAlpha(0);
      this.wave2 = this.add.circle(200, 470, 10, 0xffb347, 0.5).setDepth(21).setAlpha(0);

      this.fragment1 = this.add.star(120, 150, 5, 14, 30, 0xffd479).setStrokeStyle(2, 0xfff0c0).setDepth(23);
      this.fragment2 = this.add.star(280, 150, 5, 14, 30, 0xffd479).setStrokeStyle(2, 0xfff0c0).setDepth(23);
      this.fragment1.setScale(0); this.fragment2.setScale(0);

      const title = this.add.text(W / 2, 210, 'QUITO, RESPLANDECIENTE', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '25px', color: '#fff3dc',
        fontStyle: 'bold', align: 'center'
      }).setOrigin(0.5).setDepth(24).setAlpha(0).setStroke('#4a2c06', 7);

      const msg = this.add.text(W / 2, 268,
        'La luz no vino del cielo: vino de tu gente,\nde su música y de su memoria.\nMientras alguien cante, Quito nunca se apagará.', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '13px', color: '#e8f1ff',
        align: 'center', lineSpacing: 7, wordWrap: { width: 320 }
      }).setOrigin(0.5).setDepth(24).setAlpha(0);

      const btn = UI.button(this, W / 2, 430, 210, 42, 'VOLVER AL MAPA', {
        color: 0xffd479, size: 14,
        onClick: () => {
          this.cameras.main.fadeOut(400, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Mapa'));
        }
      }).setDepth(25).setAlpha(0);

      const btn2 = UI.button(this, W / 2, 484, 210, 34, 'CRÉDITOS', {
        color: 0x9fb3d1, size: 12, onClick: () => this.scene.start('Creditos')
      }).setDepth(25).setAlpha(0);

      const TL = this.tweens;

      // 1. los dos fragmentos se unen
      TL.add({ targets: [this.fragment1, this.fragment2], alpha: 1, scale: 1, duration: 600, delay: 600, ease: 'Back.easeOut' });
      TL.add({ targets: this.fragment1, x: 200, y: 172, duration: 900, delay: 1500, ease: 'Sine.easeInOut' });
      TL.add({ targets: this.fragment2, x: 200, y: 172, duration: 900, delay: 1500, ease: 'Sine.easeInOut' });
      this.time.delayedCall(2500, () => {
        window.AudioSys.light();
        this.fragment1.setScale(1.6); this.fragment2.setScale(1.6);
        this.tweens.add({ targets: [this.fragment1, this.fragment2], scale: 0, alpha: 0, duration: 500 });
      });

      // 2. onda luminosa que recorre Quito
      this.lightUp = { v: 0 };
      this.time.delayedCall(2900, () => {
        this.overlay.setAlpha(0.86);
        this.wave.setAlpha(1); this.wave2.setAlpha(0.5);
        this.tweens.add({ targets: this.overlay, alpha: 0, duration: 2200 });
        this.tweens.add({ targets: this.wave, scale: 26, alpha: 0, duration: 2400, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: this.wave2, scale: 34, alpha: 0, duration: 2800, ease: 'Cubic.easeOut' });
        window.AudioSys.whoosh();
        this.tweens.add({ targets: this.hero2.body, alpha: 1, duration: 800 });
      });

      this.time.delayedCall(3100, () => {
        this.tweens.add({ targets: this.lightUp, v: 1, duration: 3000, ease: 'Sine.easeOut' });
      });

      TL.add({ targets: title, alpha: 1, y: 196, duration: 900, delay: 4600 });
      TL.add({ targets: msg, alpha: 1, duration: 900, delay: 5600 });
      TL.add({ targets: [btn, btn2], alpha: 1, duration: 700, delay: 6600 });

      // confeti de luz
      this.time.delayedCall(4200, () => {
        this.confetti = this.add.particles(0, -20, 'spark', {
          x: { min: 0, max: W },
          lifespan: 5200,
          speedY: { min: 40, max: 90 },
          speedX: { min: -20, max: 20 },
          scale: { start: 0.5, end: 0.05 },
          alpha: { start: 0.9, end: 0 },
          tint: [0xffd479, 0x46e6ff, 0xff7ab0, 0xffffff],
          frequency: 160,
          quantity: 1
        }).setDepth(26);
      });
    }

    update(time, delta) {
      const t = time / 1000;
      const prog = this.lightUp ? this.lightUp.v : 0.05;
      Arte.updateAndes(this.P, 0.15 + prog * 0.85, t, 0);
      Arte.updatePlaza(this.P2, prog, t, 0);
      if (this.hero2) this.hero2.update(delta / 1000, t);
    }
  }

  window.ESCENAS = {
    Boot: BootScene, Intro: IntroScene, Menu: MenuScene, Mapa: MapScene,
    Config: ConfigScene, Creditos: CreditosScene,
    Transicion: TransicionScene, Final: FinalScene, LEVELS
  };
  window.NIVELES_CFG = LEVELS;
})();
