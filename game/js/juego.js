/* ==========================================================================
   JUEGO — Escena de ritmo (nivel 1 y nivel 2)
   --------------------------------------------------------------------------
   Reloj: <audio>.currentTime compensado con la latencia de salida. Las notas
   viajan hacia la línea de golpe y se posicionan por ese reloj, así que
   pausar, reanudar o reiniciar nunca desfasa la partitura.

   Progreso de luz 0-100 %: no es el tiempo transcurrido. Se calcula con
   precisión, combos y puntaje:
        luz = 72 % desempeño + 28 % avance de la canción
   El avance sólo aporta un piso lento (techo 28 %) para que un jugador que
   falla todo no termine con la ciudad encendida.

   Los patrones vienen medidos del audio real (js/niveles.js).
   ========================================================================== */
(function () {
  'use strict';

  const W = 400, H = 600;
  const COLS = 4;
  const COL_W = W / COLS;

  const HIT_Y = 508;            // línea de golpe
  const TRAVEL = 2.05;          // segundos que tarda una nota en cruzar la pantalla
  const NOTE_SPAWN_Y = 90;      // las notas aparecen debajo del HUD
  const NOTE_SPEED = (HIT_Y - NOTE_SPAWN_Y) / TRAVEL;
  const NOTE_H = 22;
  const HOLD_W = COL_W * 0.42;

  // Ventanas de precisión: ahora son por nota y salen de js/bateria.js
  // (según el golpe de batería al que está anclada cada nota).
  const WIN_MAX = 0.23;         // tope: fuera de esto ninguna tecla engancha una nota

  const KEYMAP = { D: 0, F: 1, J: 2, K: 3 };
  const LANE_COLORS = [0xff6b8a, 0xf2b33d, 0x46e6ff, 0x9b7bff];

  const PRAISE = [
    '¡DE UNA!', '¡CHULLA!', '¡QUÉ BESTIA!', '¡BIEN HECHO!',
    '¡QUITO SE ILUMINA!', '¡LA LUZ VUELVE!', '¡ENAMORADO DE QUITO!'
  ];

  const RANKS = [
    { min: 0.00, name: 'DESAFINADO',      color: '#7d8aa6', note: 'La ciudad sigue a oscuras.' },
    { min: 0.40, name: 'APRENDIZ DEL RITMO', color: '#9b7bff', note: 'Algo se encendió en la plaza.' },
    { min: 0.62, name: 'QUITEÑO DE CORAZÓN', color: '#46e6ff', note: 'Las ventanas ya te reconocen.' },
    { min: 0.80, name: 'MAESTRO DEL CHULLA', color: '#f2b33d', note: 'El Centro Histórico vuelve a brillar.' },
    { min: 0.93, name: 'GUARDIÁN DE LA LUZ', color: '#ffd479', note: 'Nada queda a oscuras en Quito.' }
  ];

  function rankOf(acc) {
    let r = RANKS[0];
    for (let i = 0; i < RANKS.length; i++) if (acc >= RANKS[i].min) r = RANKS[i];
    return r;
  }

  /* ================================================================== */
  class GameScene extends Phaser.Scene {
    constructor() { super('Juego'); }

    init(data) {
      this.levelId = (data && data.level) || 'chulla';
      const cfg = window.NIVELES_CFG[this.levelId];
      this.cfg = cfg;
      this.pattern = window.PATRONES[this.levelId];
      this.isAndes = this.levelId === 'jilguerito';
      this.isVadim = this.levelId === 'vadim';
      this.isStory = !!(data && data.story);
      this.blockout = !!(window.Fases && window.Fases.isBlockout());

      // estado de la partida
      this.score = 0;
      this.hits = 0;
      this.misses = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.consecutiveMiss = 0;
      this.comboCount = 0;          // para el tween de cada 10
      this.perfect = 0;
      this.good = 0;
      this.ok = 0;
      this.light = this.isVadim ? 0.80 : 0;   // En El Concierto Quito empieza iluminado
      this.lightTarget = this.isVadim ? 0.82 : 0;
      this.songTime = 0;
      this.finished = false;
      this.paused = false;
      this.started = false;
      this.beatPulse = 0;
      this.lastBeatIndex = -1;
      this.energy = 0;
      this.lastPraise = 0;
      this.fx = [];
      this._press = [0, 0, 0, 0];
      this._cue = [0, 0, 0, 0];
      this._holdActive = [null, null, null, null];
      this._dIdx = 0;               // siguiente golpe de batería por reaccionar
      this._bIdx = 0;               // siguiente golpe de bajo (nivel 1: Vadim)
      this._keepMusic = false;
      this.banda = null;
      this.phases = window.Fases ? window.Fases.tabla(this.levelId) : [];
      this.gateDefs = window.Fases ? window.Fases.llaves(this.levelId) : [];
      this.gates = [];
      this.phase = null;
      this.phaseIndex = -1;
      this.firstVictoryDone = false;
      this.safeFramingShown = false;
      this.blackoutPressure = 0;
    }

    /* ------------------------------------------------------------------ */
    /*  CREACIÓN                                                          */
    /* ------------------------------------------------------------------ */
    create() {
      const s = window.PAL_S || 2;
      this.baseZoom = s;
      this.cameras.main.setZoom(s).centerOn(W / 2, H / 2);
      this.cameras.main.fadeIn(1000, 0, 0, 0);
      if (this.blockout) {
        this.cameras.main.setBackgroundColor('#1b1f27');
        const pz = typeof document !== 'undefined' && document.getElementById('paisaje');
        if (pz) pz.style.visibility = 'hidden';
        this.events.once('shutdown', () => { if (pz) pz.style.visibility = ''; });
      } else if (!(window.Paisaje && window.Paisaje.centro)) {
        this.cameras.main.setBackgroundColor('#050812');
      }

      Arte.ensureTextures(this);
      window.AudioSys.unlock();

      // barras laterales: paisaje del nivel, que se enciende con la luz
      if (window.Paisaje && !this.blockout) {
        window.Paisaje.nivel(this.levelId);
        this.events.once('shutdown', () => window.Paisaje.reposo());
      }

      this.buildScenery();
      this.buildLanes();
      this.buildHud();
      this.buildHero();
      this.buildParticles();
      this.bindInput();

      // notas preparadas: copia ordenada con posición de pantalla precalculada
      this.notes = this.pattern.notes.map((n, i) => ({
        t: n.t,
        end: n.k === 'hold' ? n.t + (n.d || 0.4) : n.t,
        c: n.c,
        hold: n.k === 'hold',
        strength: n.s || 1,
        state: 0,          // 0 pendiente | 1 acertada | 2 fallada | 3 sosteniendo
        idx: i,
        obj: null,
        tail: null,
        glow: null,
        held: false
      }));

      // sensibilidad basada en los drums del nivel: cada nota se ancla al golpe
      // de batería real más cercano y recibe su propia ventana de precisión
      this.drumHits = window.Bateria.hits(this.levelId);
      window.Bateria.anclar(this.notes, this.drumHits);
      const ws = (this.cfg && this.cfg.winScale) || 1;
      this.notes.forEach(n => {
        const w = window.Bateria.ventanas(n.drum);
        n.win = ws === 1 ? w : {
          perfect: w.perfect * ws,
          good: w.good * ws,
          ok: w.ok * ws,
          miss: Math.min(WIN_MAX, w.miss * ws)
        };
      });
      if (window.Fases) {
        this.notes = window.Fases.moldearCurva(this.levelId, this.notes);
      }

      // contadores y escala de luz compensada si la curva filtró notas
      this.totalNotes = this.notes.length;
      this.lightScale = this.totalNotes > 0 ? (this.pattern.notes.length / this.totalNotes) : 1;
      this.updatePhase(0);

      this.events.once('shutdown', () => this.cleanup());

      // pausa / reinicio / silencio
      this.input.keyboard.on('keydown-P', () => this.togglePause());
      this.input.keyboard.on('keydown-ESC', () => { if (this.paused) this.togglePause(); });
      this.input.keyboard.on('keydown-R', () => this.restart());
      this.input.keyboard.on('keydown-M', () => this.toggleMute());
      this.input.keyboard.on('keydown-SPACE', () => {
        if (this.ended && this.endedShown) this.leaveToContinue();
      });

      // pausa automática si el jugador cambia de pestaña
      this._onBlur = () => { if (!this.finished && !this.paused) this.togglePause(); };
      this.game.events.on(Phaser.Core.Events.BLUR, this._onBlur);

      this.time.delayedCall(420, () => this.showLevelCard());
    }

    /* --------------------------- escenario ---------------------------- */
    buildScenery() {
      if (this.blockout) {
        this.P = null;
        const grid = this.add.graphics().setDepth(1);
        grid.fillStyle(0x232832, 1);
        grid.fillRect(0, 60, W, HIT_Y - 40);
        grid.lineStyle(1, 0x3a4252, 0.65);
        for (let y = 100; y < HIT_Y; y += 50) grid.lineBetween(0, y, W, y);
        return;
      }
      if (window.Paisaje && window.Paisaje.centro) {
        // el fondo de las teclas es el mismo paisaje de las barras laterales
        // (SVG detrás del lienzo), que se ilumina con this.light
        this.P = null;
      } else if (this.isAndes) {
        this.P = Arte.andes(this);
      } else {
        this.P = Arte.plazaGrande(this);
      }
      // viñeta para que la interfaz se lea
      const v = this.add.graphics().setDepth(3);
      v.fillStyle(0x02030a, 0.35);
      v.fillRect(0, 0, W, 96);
      v.fillStyle(0x02030a, 0.25);
      v.fillRect(0, H - 128, W, 128);

      // respiración del apagón (presión ambiental durante F3 Conflicto, sin daño ni enemigos)
      const bv = this.add.graphics().setDepth(3.15).setAlpha(0);
      bv.fillStyle(0x010208, 0.62);
      bv.fillRect(0, 60, 34, HIT_Y - 40);
      bv.fillRect(W - 34, 60, 34, HIT_Y - 40);
      bv.fillStyle(0x010208, 0.34);
      bv.fillRect(34, 60, 26, HIT_Y - 40);
      bv.fillRect(W - 60, 60, 26, HIT_Y - 40);
      bv.fillRect(0, 60, W, 56);
      this.blackoutVignette = bv;
    }

    /* ---------------------------- carriles ---------------------------- */
    buildLanes() {
      const g = this.add.graphics().setDepth(3.2);
      // velo degradado: el campo de juego se separa del escenario para que
      // las notas siempre se lean, sin tapar la arquitectura
      for (let i = 0; i < 26; i++) {
        const k = i / 26;
        g.fillStyle(0x05070f, 0.06 + k * 0.34);
        g.fillRect(0, 40 + i * 18, W, 19);
      }
      // columna de juego
      g.fillStyle(0x05070f, 0.34);
      g.fillRect(0, 60, W, HIT_Y - 40);

      // separadores verticales
      for (let i = 1; i < COLS; i++) {
        g.fillStyle(0x8fb6ff, 0.07);
        g.fillRect(i * COL_W - 0.5, 60, 1, HIT_Y - 40);
      }

      // receptores: teclas
      this.pads = [];
      for (let c = 0; c < COLS; c++) {
        const cx = c * COL_W + COL_W / 2;
        const pad = this.add.graphics().setDepth(4);
        this.pads.push({ g: pad, col: c, cx, hit: 0 });
        this.drawPad(c, 0);
      }

      // línea de golpe
      this.hitLine = this.add.graphics().setDepth(4.4);
      this.hitLine.lineStyle(2, 0xfff0c0, 0.55);
      this.hitLine.beginPath();
      this.hitLine.moveTo(0, HIT_Y + NOTE_H / 2);
      this.hitLine.lineTo(W, HIT_Y + NOTE_H / 2);
      this.hitLine.strokePath();

      // letras grabadas en cada receptor (identificador físico, no frase tutorial)
      const keys = ['D', 'F', 'J', 'K'];
      this.keyLabels = keys.map((k, i) =>
        this.add.text(i * COL_W + COL_W / 2, HIT_Y + 40, k, {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '15px',
          color: this._hex(LANE_COLORS[i]), fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(4.5).setAlpha(0.55)
      );

      // marco del campo
      const f = this.add.graphics().setDepth(4.6);
      f.lineStyle(1, 0xffffff, 0.06);
      f.strokeRect(0, 60, W, HIT_Y - 40);

      // estela de migas de pan (conecta notas iniciales para guiar la mirada)
      this.breadcrumbGfx = this.add.graphics().setDepth(4.8);
      // franja superior de previsualización segura (2 s antes del conflicto)
      this.safeFrameBar = this.add.rectangle(W / 2, 74, W - 4, 26, 0xff9f43, 0)
        .setDepth(4.7).setBlendMode('ADD');
    }

    isLaneActive(col) {
      if (!this.phase || !this.phase.lanes) return true;
      return this.phase.lanes.indexOf(col) !== -1;
    }

    drawPad(col, glow) {
      const p = this.pads[col];
      if (!p) return;
      const g = p.g;
      const x = p.cx;
      const c1 = LANE_COLORS[col];
      const active = this.isLaneActive(col);
      const cue = (this._cue && this._cue[col]) || 0;
      const eff = Math.max(glow || 0, cue * 0.72);
      g.clear();
      // halo del carril (carriles aún bloqueados quedan en penumbra limpia)
      const laneAlpha = active ? (0.035 + eff * 0.20) : 0.01;
      g.fillStyle(c1, laneAlpha);
      g.fillRect(col * COL_W + 1, 60, COL_W - 2, HIT_Y - 40);
      // tecla receptora
      const w = COL_W - 16, h = 30;
      g.fillStyle(0x0b1226, active ? 0.9 : 0.45);
      g.fillRoundedRect(x - w / 2, HIT_Y + 4, w, h, 9);
      g.lineStyle(active ? 1.6 : 1.0, c1, active ? (0.35 + eff * 0.65) : 0.12);
      g.strokeRoundedRect(x - w / 2, HIT_Y + 4, w, h, 9);
      if (eff > 0.01) {
        g.fillStyle(c1, eff * (glow > 0 ? 0.45 : 0.28));
        g.fillRoundedRect(x - w / 2, HIT_Y + 4, w, h, 9);
      }
      if (cue > 0.05 && !glow) {
        // señal visual sin texto: aro guía que invita a pulsar cuando llega la nota
        g.lineStyle(2, 0xfff0c0, cue * 0.75);
        g.strokeRoundedRect(x - w / 2 - 2 * cue, HIT_Y + 4 - 2 * cue, w + 4 * cue, h + 4 * cue, 10);
      }
      if (this.keyLabels && this.keyLabels[col]) {
        this.keyLabels[col].setAlpha(active ? (0.55 + eff * 0.42) : 0.16);
      }
    }

    /* ------------------------------ HUD ------------------------------- */
    buildHud() {
      const gold = '#ffe7b0';
      const dim = '#7f92b3';

      // barra de luz (0-100 %)
      const barY = 26, barX = 64, barW = 232;
      this.barX = barX; this.barW = barW;
      this.add.text(14, barY, 'LUZ', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '11px',
        color: dim, fontStyle: 'bold'
      }).setOrigin(0, 0.5).setDepth(6);

      const bg = this.add.graphics().setDepth(6);
      bg.fillStyle(0x0a1024, 0.9);
      bg.fillRoundedRect(barX, barY - 6, barW, 12, 6);
      bg.lineStyle(1, 0xffffff, 0.18);
      bg.strokeRoundedRect(barX, barY - 6, barW, 12, 6);
      // marca visual del objetivo inicial (umbral 40 % de luz)
      const goalX = barX + barW * 0.40;
      bg.lineStyle(1.4, 0xffd479, 0.65);
      bg.lineBetween(goalX, barY - 8, goalX, barY + 8);

      this.barFill = this.add.graphics().setDepth(6.1);
      this.barGlow = this.add.rectangle(barX, barY, 1, 12, 0xfff0c0, 0.0).setOrigin(0, 0.5).setDepth(6.2);
      this.lightText = this.add.text(barX + barW + 10, barY, '0%', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '12px',
        color: gold, fontStyle: 'bold'
      }).setOrigin(0, 0.5).setDepth(6);

      // puntaje
      this.scoreText = this.add.text(14, 50, '0', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '20px',
        color: '#ffffff', fontStyle: 'bold'
      }).setOrigin(0, 0.5).setDepth(6);

      // precisión
      this.accText = this.add.text(W - 14, 50, '100%', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '12px',
        color: dim
      }).setOrigin(1, 0.5).setDepth(6);

      // faroles-llave (validación orgánica al cierre de F2, F3 y F5)
      this.buildGateLanterns();

      // progreso de la canción (línea fina superior)
      this.songBar = this.add.graphics().setDepth(6);
      this.drawSongBar(0);

      // combo (aparece a partir de 8)
      this.comboText = this.add.text(W / 2, 340, '', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '44px',
        color: '#ffffff', fontStyle: 'bold',
        stroke: '#000000', strokeThickness: 6
      }).setOrigin(0.5).setDepth(7).setAlpha(0);
      this.comboSub = this.add.text(W / 2, 372, '', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px',
        color: gold, fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(7).setAlpha(0);

      // botones de esquina
      this.pauseChip = UI.chip(this, W - 26, 84, '| |', () => this.togglePause(), { w: 34, h: 26, size: 12 });
      this.pauseChip.g.setDepth(6.5); this.pauseChip.t.setDepth(6.6); this.pauseChip.z.setDepth(7.2);

      this.muteChip = UI.chip(this, W - 70, 84, window.AudioSys.muted ? '×' : '♪',
        () => this.toggleMute(), { w: 34, h: 26, size: 13 });
      this.muteChip.g.setDepth(6.5); this.muteChip.t.setDepth(6.6); this.muteChip.z.setDepth(7.2);

      // banner de juicio (PERFECTO / BIEN / OK)
      this.judgeText = this.add.text(W / 2, HIT_Y - 74, '', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '15px',
        color: '#ffffff', fontStyle: 'bold',
        stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5).setDepth(7.5).setAlpha(0);

      if (this.blockout) {
        this.blockoutLabel = this.add.text(14, 84, 'BLOCKOUT', {
          fontFamily: 'Consolas, monospace', fontSize: '10px',
          color: '#e5e9f0', backgroundColor: '#2e3440dd', padding: { x: 6, y: 3 }
        }).setOrigin(0, 0.5).setDepth(7.6);
      }
    }

    drawSongBar(p) {
      const g = this.songBar;
      const cl = Phaser.Math.Clamp(p, 0, 1);
      g.clear();
      if (!this.phases || !this.phases.length) {
        g.fillStyle(0xffffff, 0.10);
        g.fillRect(0, 0, W, 3);
        g.fillStyle(this.cfg.color, 0.85);
        g.fillRect(0, 0, W * cl, 3);
        return;
      }

      const dur = this.pattern.duration || 72;
      const colors = [0x46e6ff, 0x7be0b8, 0xff9f43, 0x9b7bff, 0xffd479];
      for (let i = 0; i < this.phases.length; i++) {
        const ph = this.phases[i];
        const x0 = (ph.t0 / dur) * W;
        const x1 = (ph.t1 / dur) * W;
        const segW = Math.max(1, x1 - x0 - 1.5);
        const isCurrent = this.phase && this.phase.id === ph.id;
        g.fillStyle(0xffffff, isCurrent ? 0.18 : 0.08);
        g.fillRect(x0, 0, segW, 4);

        const curX = cl * W;
        if (curX > x0) {
          const fillW = Math.min(segW, curX - x0);
          g.fillStyle(colors[i % colors.length], isCurrent ? 0.98 : 0.78);
          g.fillRect(x0, 0, fillW, 4);
        }
        // hito divisor entre fases
        if (i > 0) {
          const reached = cl * dur >= ph.t0;
          g.fillStyle(reached ? 0xfff0c0 : 0x5c6e91, reached ? 0.95 : 0.55);
          g.fillCircle(x0, 3.5, reached ? 2.4 : 1.6);
        }
      }
    }

    /* ------------------------------ héroe ----------------------------- */
    buildHero() {
      const hx = this.isAndes ? 232 : (this.isVadim ? 316 : 306);
      const hy = this.isAndes ? 352 : (this.isVadim ? 404 : 402);
      if (this.isVadim && !this.blockout && window.Banda) {
        this.banda = new window.Banda(this, { depth: 4.85 });
      }
      if (this.blockout) {
        const box = this.add.rectangle(hx, hy - 18, 30, 44, 0x7b8596)
          .setStrokeStyle(2, 0xd8dee9).setDepth(5.05);
        this.heroe = {
          energy: 0,
          beatPeriod: this.pattern.unit,
          look() {},
          tocar() { box.setScale(1.08, 0.94); },
          hit() { box.setFillStyle(0xd8dee9); },
          setEnergy(e) { this.energy = e; },
          combo() {},
          hurt() { box.setFillStyle(0x525a69); },
          golpe(_, s) { box.y = hy - 18 - s * 3; },
          update() { box.scaleX += (1 - box.scaleX) * 0.25; box.scaleY += (1 - box.scaleY) * 0.25; box.y += (hy - 18 - box.y) * 0.25; },
          celebrate() { box.setFillStyle(0xe5e9f0); },
          destroy() { box.destroy(); }
        };
        return;
      }
      // El héroe vive en la plaza (nivel 1) o sobre el Panecillo (nivel 2),
      // siempre por encima de las notas para no quedar tapado.
      this.heroe = new window.Heroe(this, hx, hy, {
        scale: this.isAndes ? 0.54 : 0.72,
        depth: 5.05
      });
      this.heroe.beatPeriod = this.pattern.unit;
      this.heroe.setEnergy(0.05);
      // marca de suelo para anclarlo
      const anchor = this.add.graphics().setDepth(5.02);
      anchor.fillStyle(this.cfg.color, 0.20);
      anchor.fillEllipse(hx, hy + 7, 42, 9);
    }

    buildParticles() {
      const q = (window.Progreso.get('quality') === 'medio') ? 0.5 : 1;
      // chispas al acertar
      this.sparks = this.add.particles(0, 0, 'spark', {
        lifespan: 620,
        speed: { min: 40, max: 170 },
        angle: { min: 200, max: 340 },
        scale: { start: 0.75 * q, end: 0 },
        alpha: { start: 1, end: 0 },
        gravityY: 260,
        quantity: Math.max(3, Math.round(6 * q)),
        emitting: false,
        blendMode: 'ADD'
      }).setDepth(5.2);

      // brasas que suben hacia la ciudad (energía que viaja al escenario)
      this.energy = 0;
      this.brasas = this.add.particles(0, 0, 'brasa', {
        lifespan: 1100,
        speedY: { min: -220, max: -90 },
        speedX: { min: -40, max: 40 },
        scale: { start: 0.9 * q, end: 0 },
        alpha: { start: 0.95, end: 0 },
        tint: [0xffd479, 0xffb347, 0xfff0c0],
        quantity: Math.max(1, Math.round(2 * q)),
        frequency: 90,
        emitting: false,
        blendMode: 'ADD'
      }).setDepth(5.1);

      // polvo ambiental tenue
      this.dust = this.add.particles(0, 0, 'spark', {
        x: { min: 0, max: W },
        y: { min: 120, max: H - 160 },
        lifespan: 4200,
        speedY: { min: -14, max: -4 },
        speedX: { min: -8, max: 8 },
        scale: { start: 0.16 * q, end: 0 },
        alpha: { start: 0.28, end: 0 },
        frequency: 260 / (q || 1),
        tint: 0xcfe4ff,
        blendMode: 'ADD'
      }).setDepth(3.4);
    }

    /* ----------------------------- entrada ---------------------------- */
    bindInput() {
      const kb = this.input.keyboard;
      kb.on('keydown', e => {
        const col = KEYMAP[e.key.toUpperCase()];
        if (col !== undefined && !e.repeat) this.press(col, e);
      });
      kb.on('keyup', e => {
        const col = KEYMAP[e.key.toUpperCase()];
        if (col !== undefined) this.release(col);
      });
      // táctil / ratón sobre los carriles
      for (let c = 0; c < COLS; c++) {
        const z = this.add.zone(c * COL_W, 60, COL_W, HIT_Y + 44 - 60)
          .setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(6.8);
        z.on('pointerdown', p => this.press(c, p && p.event));
        z.on('pointerup', () => this.release(c));
        z.on('pointerout', () => this.release(c));
      }
    }

    /* ------------------------------ música ---------------------------- */
    startMusic() {
      const t0 = this.pattern.startAt || (this.cfg && this.cfg.startAt) || 0;
      this.track = window.AudioSys.play(this.cfg.file, {
        startAt: t0,
        fadeIn: 300,
        onEnd: () => { if (!this.isVadim) this.finish(); },
        onBlocked: () => {
          // autoplay bloqueado: pedimos un toque y reintentamos
          this.blockedHint = this.add.text(W / 2, 300, 'Toca la pantalla para empezar', {
            fontFamily: '"Trebuchet MS", sans-serif', fontSize: '16px', color: '#ffe7b0',
            backgroundColor: '#0a1024cc', padding: { x: 14, y: 10 }, fontStyle: 'bold'
          }).setOrigin(0.5).setDepth(30);
          this.input.once('pointerdown', () => this.resumeAudio());
        }
      });
      this.started = true;
    }

    resumeAudio() {
      if (this.blockedHint) { this.blockedHint.destroy(); this.blockedHint = null; }
      window.AudioSys.unlock();
      if (this.track && this.track.blocked) {
        this.track.blocked = false;
        this.track.el.play().catch(() => {});
      }
    }

    toggleMute() {
      const m = window.AudioSys.toggleMute();
      window.Progreso.set('muted', m);
      this.muteChip.setLabel(m ? '×' : '♪');
    }

    /* ------------------------------ pausa ----------------------------- */
    togglePause() {
      if (this.finished || this.ended) return;
      if (this.paused) this.doResume();
      else this.doPause();
    }

    doPause() {
      this.paused = true;
      if (this.baseZoom) this.cameras.main.zoomTo(this.baseZoom, 220, 'Sine.easeOut', true);
      window.AudioSys.pause();
      window.AudioSys.ambienceOff();

      const d = 40;
      const panel = this.add.container(0, 0).setDepth(d);
      const ve = this.add.rectangle(0, 0, W, H, 0x02030a, 0.78).setOrigin(0);
      panel.add(ve);
      panel.add(UI.panel(this, W / 2, 260, 300, 296, this.cfg.color));
      panel.add(UI.title(this, W / 2, 150, 'PAUSA', 26));
      panel.add(UI.body(this, W / 2, 180, this.cfg.song + '\n' + this.cfg.name, 12, '#9fb3d1'));

      const mk = (y, label, col, fn) => {
        const b = UI.button(this, W / 2, y, 220, 40, label, { color: col, size: 15, onClick: fn });
        panel.add(b);
        return b;
      };
      mk(238, 'CONTINUAR', this.cfg.color, () => this.doResume());
      mk(288, 'REINICIAR', 0x46e6ff, () => this.restart());
      mk(338, 'SALIR AL MAPA', 0xd62828, () => this.leaveToMap());
      panel.add(UI.body(this, W / 2, 388, 'P pausa · R reinicio · M silencio', 10, '#6f83a5'));

      this.pausePanel = panel;
      this.tweens.add({ targets: panel, alpha: { from: 0, to: 1 }, duration: 180 });
    }

    doResume() {
      this.paused = false;
      if (this.pausePanel) { this.pausePanel.destroy(true); this.pausePanel = null; }
      this.applyPhaseCamera(this.phase, 320);
      window.AudioSys.resume();
    }

    /* ---------------------------- entrada ----------------------------- */
    /**
     * Instante de la pulsación en el reloj de la canción. Se usa la hora real
     * del evento (timeStamp) en vez del último frame: así una tecla pulsada
     * entre dos frames no pierde hasta ~16 ms de precisión.
     */
    pressTime(ev) {
      let t = window.AudioSys.time();
      if (t == null || t < this.songTime - 0.25) t = this.songTime;
      const ts = ev && ev.timeStamp;
      if (ts) {
        const lag = (performance.now() - ts) / 1000;
        if (lag > 0 && lag < 0.06) t -= lag;   // valores raros se ignoran
      }
      return t;
    }

    press(col, ev) {
      if (!this.started || this.paused || this.finished) return;
      this._press[col] = 1;
      this.drawPad(col, 1);
      this.heroe.look(col);
      window.AudioSys.unlock();

      const tp = this.pressTime(ev);
      const best = this.findNote(col, tp);

      // cada tecla suena y se ve como un baquetazo, acierte o no
      const q0 = best ? this.judge(tp - best.t, best.win) : null;
      let vel = q0 === 'perfect' ? 1 : q0 === 'good' ? 0.85 : q0 === 'ok' ? 0.7 : 0.55;
      if (best && best.drum) vel *= 0.75 + 0.25 * best.drum.s;   // acento de batería = golpe más fuerte
      window.AudioSys.tambor(col, vel);
      this.heroe.tocar(col, vel);

      if (!best) {
        // tecla al aire: golpe fantasma muy discreto
        this.ghost(col);
        return;
      }
      this.hitNote(best, col, tp);
    }

    release(col) {
      this._press[col] = 0;
      this.drawPad(col, 0);
      const h = this._holdActive[col];
      if (h) {
        this._holdActive[col] = null;
        if (!h.obj) return;
        // si se suelta antes de tiempo, la nota queda a medias (salvo adelanto Sabor del Poder)
        if (this.songTime < h.end - 0.14) {
          if (h.powerTaste) {
            h.state = 1;
            this.popNote(h, 'good');
          } else {
            h.state = 2;
            this.breakHold(h, 'soltaste antes');
          }
        } else {
          this.finishHold(h);
        }
      }
    }

    /** Nota más cercana del carril dentro de la ventana. */
    findNote(col, tp) {
      let best = null, bd = WIN_MAX;
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.state !== 0 || n.c !== col) continue;
        if (n.t > tp + WIN_MAX) break;                // ordenadas por tiempo
        const d = Math.abs(n.t - tp);
        if (d < bd && d <= n.win.miss) { bd = d; best = n; }
      }
      return best;
    }

    /* ------------------------------ aciertos --------------------------- */
    judge(dt, win) {
      const a = Math.abs(dt);
      if (a <= win.perfect) return 'perfect';
      if (a <= win.good) return 'good';
      if (a <= win.ok) return 'ok';
      return null;
    }

    hitNote(n, col, tp) {
      if (tp == null) tp = this.songTime;
      const dt = tp - n.t;
      const q = this.judge(dt, n.win);
      if (!q) return;

      n.state = 1;
      n.hitTime = tp;
      n.judge = q;
      this.hits++;
      this.streak++;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
      this.consecutiveMiss = 0;

      const mult = this.multiplier();
      const base = q === 'perfect' ? 100 : q === 'good' ? 70 : 45;
      // golpe de batería: acentos fuertes (bombo/caja marcados) pagan un 15 % más
      const dr = n.drum || window.Bateria.cercano(this.drumHits, tp, 0.06);
      const acento = dr && dr.s >= 0.8 ? 1.15 : 1;
      const gain = Math.round(base * mult * acento * (0.8 + 0.4 * Math.min(1.5, n.strength)));
      this.score += gain;

      if (q === 'perfect') this.perfect++;
      else if (q === 'good') this.good++;
      else this.ok++;

      // energía / aura
      this.heroe.hit(col, q);
      this.heroe.setEnergy(Math.min(1, 0.25 + this.streak / 60));
      // el sonido del tambor ya sonó en press(); aquí sólo el efecto visual del golpe
      if (dr) this.drumFx(col, dr, q);

      this.sparkAt(col, q);
      this.applyLightGain(q, n);

      if (n.hold) {
        n.state = 3;
        this._holdActive[col] = n;
        if (n.obj) {
          this.tweens.add({ targets: n.obj, scaleX: 1.18, scaleY: 1.1, duration: 90, yoyo: true });
        }
      } else {
        this.popNote(n, q);
      }

      this.showJudge(q);
      this.updateScoreUi();

      // Primera victoria temprana (0-14.4 s, equivalente escalado de 0-60 s):
      // 6 aciertos iniciales despiertan el primer farol/ventana (4 en El Concierto)
      const fvNeed = this.isVadim ? 4 : 6;
      if (!this.firstVictoryDone && this.phases.length && tp <= 14.8 && this.hits >= fvNeed) {
        this.triggerFirstVictory(col);
      }

      // combo cada 10: mensaje ecuatoriano + efecto
      if (this.streak > 0 && this.streak % 10 === 0) {
        this.comboCount++;
        this.celebrateCombo(this.streak);
      }
      if (this.streak % 4 === 0) this.heroe.combo(this.streak);
    }

    finishHold(n) {
      // bonus de sostén: se paga al final
      n.state = 1;
      const beats = Math.max(1, Math.round((n.end - n.t) / this.pattern.unit));
      const bonus = Math.round(28 * beats * this.multiplier());
      this.score += bonus;
      this.lightTarget = Math.min(1, this.lightTarget + 0.018);
      window.AudioSys.blip(n.c, 'good');
      this.popNote(n, 'good');
      this.showJudge('hold');
      this.updateScoreUi();
    }

    breakHold(n, why) {
      this.misses++;
      this.streak = 0;
      this.consecutiveMiss++;
      this.heroe.hurt();
      window.AudioSys.miss();
      if (n.obj) {
        this.tweens.add({
          targets: [n.obj, n.tail].filter(Boolean),
          alpha: 0, duration: 200, onComplete: () => this.destroyNote(n)
        });
      }
      this.showJudge('break');
      this.updateScoreUi();
    }

    /** Respuesta visual al presionar: depende del timbre y la fuerza del golpe. */
    drumFx(col, dr, q) {
      const x = col * COL_W + COL_W / 2;
      const fuerza = dr.s * (q === 'perfect' ? 1 : 0.7);
      // el bombo "pega" en la pantalla (temblor mínimo, sólo en aciertos buenos)
      if (dr.k === 0 && q !== 'ok') this.cameras.main.shake(70, 0.0012 + 0.0016 * fuerza);
      const color = dr.k === 0 ? 0xffb347 : dr.k === 1 ? 0xffffff : 0xb8f0ff;
      const ring = this.add.circle(x, HIT_Y + 4, 10, color, 0)
        .setStrokeStyle(dr.k === 1 ? 3 : 2, color, 0.55 + 0.4 * fuerza).setDepth(5.5);
      this.tweens.add({
        targets: ring, scale: dr.k === 0 ? 3.2 : 2.2, alpha: 0,
        duration: dr.k === 0 ? 260 : 180, ease: 'Quad.easeOut',
        onComplete: () => ring.destroy()
      });
    }

    /** El héroe sigue la batería del nivel aunque el jugador no pulse. */
    driveDrums() {
      const h = this.drumHits;
      if (!h || !h.length || !this.heroe || !this.heroe.golpe) return;
      const t = this.songTime;
      while (this._dIdx < h.length && h[this._dIdx][0] <= t) {
        const d = h[this._dIdx++];
        if (t - d[0] < 0.12 && d[2] >= 0.35) this.heroe.golpe(d[1], d[2]);
      }
    }

    /** El bajista y el héroe siguen los golpes reales del stem de bajo en Vadim. */
    driveBass() {
      const b = this.pattern && this.pattern.bass;
      if (!b || !b.length) return;
      const t = this.songTime;
      while (this._bIdx < b.length && b[this._bIdx][0] <= t) {
        const d = b[this._bIdx++];
        if (t - d[0] < 0.14) {
          if (this.banda) this.banda.golpeBajo(d[1]);
          if (this.heroe && this.heroe.golpe && d[1] >= 0.65) this.heroe.golpe(0, d[1]);
        }
      }
    }

    ghost(col) {
      // sin nota: sólo un pequeño destello
      this.tweens.add({ targets: this.hitLine, alpha: { from: 1, to: 0.55 }, duration: 90 });
    }

    isSafeFail(n) {
      if (!this.phases || !this.phases.length) return false;
      const ph = (n && n.phaseId) ? this.phases[n.phaseId - 1] : this.phase;
      return !!(ph && ph.safeFail);
    }

    /* ------------------------------ fallos ----------------------------- */
    missNote(n) {
      n.state = 2;
      const safe = this.isSafeFail(n);
      if (n.hold) {
        if (n.obj) {
          this.tweens.add({
            targets: [n.obj, n.tail].filter(Boolean),
            alpha: 0, duration: 220, onComplete: () => this.destroyNote(n)
          });
        }
      } else if (n.obj) {
        this.tweens.add({
          targets: n.obj,
          alpha: 0, y: n.obj.y + 16, duration: 220,
          onComplete: () => this.destroyNote(n)
        });
      }
      if (n.glow) {
        this.tweens.add({ targets: n.glow, alpha: 0, duration: 180 });
      }
      this.misses++;
      if (!safe) {
        this.streak = 0;
        this.consecutiveMiss++;
        this.heroe.hurt();
        window.AudioSys.miss();
        this.lightTarget = Math.max(0, this.lightTarget - 0.009);
        this.showJudge('miss');
      }
      this.updateScoreUi();
    }

    /* --------------------------- multiplicador ------------------------- */
    multiplier() {
      const s = this.streak;
      if (s >= 80) return 4;
      if (s >= 50) return 3;
      if (s >= 25) return 2;
      if (s >= 10) return 1.5;
      return 1;
    }

    /* ---------------------------- luz / progreso -----------------------
       La luz NO depende del tiempo: depende del desempeño. Cada nota
       acertada enciende una porción de la ciudad, cada fallo la apaga.
       El avance de la canción sólo aporta un piso pequeño (máx. 15 %) para
       que el jugador vea progreso aunque le cueste, pero jamás encienda
       la ciudad por el mero hecho de esperar.
       Calibrado para que:
         ~90 % de aciertos  ->  100 % de luz
         ~70 % de aciertos  ->  ~85 % de luz
         ~50 % de aciertos  ->  ~55 % de luz
       ------------------------------------------------------------------ */
    applyLightGain(q, n) {
      const quality = q === 'perfect' ? 1.0 : q === 'good' ? 0.78 : 0.55;
      const scale = this.lightScale || 1;
      const gain = 0.0145 * scale * quality * (0.9 + 0.2 * Math.min(1.5, n.strength || 1));
      this.lightTarget = Math.min(1, this.lightTarget + gain);
      // energía que viaja al escenario
      this.energy += q === 'perfect' ? 3 : 2;
      this.brasas.emitParticleAt(
        n.c * COL_W + COL_W / 2,
        HIT_Y - 10,
        Math.min(4, q === 'perfect' ? 3 : 2)
      );
    }

    updateLighting(dt) {
      // el desempeño manda; el avance de la canción sólo pone un piso mínimo
      const progress = Phaser.Math.Clamp(this.songTime / this.pattern.duration, 0, 1);
      const floor = progress * 0.15;
      const target = Math.max(this.lightTarget, floor);
      // suavizado (más rápido al encender que al apagar)
      const k = target > this.light ? 1.6 : 1.1;
      this.light += (target - this.light) * Math.min(1, dt * k * 2.2);

      // presión ambiental del apagón en F3 (cede con la racha y desaparece en F4 Respiro)
      const t = this.songTime;
      const inConflict = !!(this.phase && this.phase.key === 'conflicto');
      const pressTarget = inConflict ? Phaser.Math.Clamp(0.75 - this.streak * 0.022, 0.16, 0.75) : 0;
      this.blackoutPressure += (pressTarget - this.blackoutPressure) * Math.min(1, dt * 2.6);
      const breath = this.blackoutPressure * (0.82 + 0.18 * Math.sin(t * 3.6));
      if (this.blackoutVignette) this.blackoutVignette.setAlpha(breath);

      const flicker = breath > 0.05 ? breath * 0.09 * (0.5 + 0.5 * Math.sin(t * 11.0)) : 0;
      const visualLight = Phaser.Math.Clamp(this.light - flicker, 0, 1);

      if (window.Paisaje) window.Paisaje.luz(visualLight);

      if (this.P) {
        if (this.isAndes) Arte.updateAndes(this.P, visualLight, t, this.beatPulse);
        else Arte.updatePlaza(this.P, visualLight, t, this.beatPulse);
      }

      // barra
      const w = this.barW * this.light;
      this.barFill.clear();
      const c1 = this.isAndes ? 0x46e6ff : 0xf2b33d;
      const c2 = this.isAndes ? 0x9b7bff : 0xfff0c0;
      this.barFill.fillStyle(c1, 0.95);
      this.barFill.fillRoundedRect(this.barX, 20, Math.max(2, w), 12, 6);
      this.barFill.fillStyle(c2, 0.9);
      this.barFill.fillRoundedRect(this.barX, 20, Math.max(2, w), 5, 4);
      this.barGlow.setX(this.barX + w);
      this.barGlow.setAlpha(0.35 + this.beatPulse * 0.3);
      this.lightText.setText(Math.round(this.light * 100) + '%');
    }

    /* ------------------------------- FX -------------------------------- */
    sparkAt(col, q) {
      const x = col * COL_W + COL_W / 2;
      const n = q === 'perfect' ? 10 : q === 'good' ? 6 : 4;
      this.sparks.setParticleTint(LANE_COLORS[col]);
      this.sparks.emitParticleAt(x, HIT_Y + 10, n);
    }

    popNote(n, q) {
      if (!n.obj) return;
      const o = n.obj;
      const col = LANE_COLORS[n.c];
      // anillo de impacto
      const ring = this.add.circle(o.x, o.y, 14, col, 0).setStrokeStyle(2.5, col, 0.95)
        .setDepth(5.4).setScale(0.7);
      this.tweens.add({
        targets: ring, scale: 2.1, alpha: 0, duration: 320,
        ease: 'Quad.easeOut', onComplete: () => ring.destroy()
      });
      // pulso de la tecla
      this.tweens.add({
        targets: this.pads[n.c], hit: 1, duration: 60,
        onUpdate: () => this.drawPad(n.c, this._press[n.c] ? 1 : 0.55),
        onComplete: () => this.drawPad(n.c, this._press[n.c] ? 1 : 0)
      });

      this.tweens.add({
        targets: o,
        scaleX: q === 'perfect' ? 1.9 : 1.5,
        scaleY: q === 'perfect' ? 1.9 : 1.5,
        alpha: 0, duration: 180, ease: 'Quad.easeOut',
        onComplete: () => this.destroyNote(n)
      });
      if (n.tail) {
        n.tail.setAlpha(0);
      }
    }

    destroyNote(n) {
      if (n.obj) { n.obj.destroy(); n.obj = null; }
      if (n.tail) { n.tail.destroy(); n.tail = null; }
      if (n.glow) { n.glow.destroy(); n.glow = null; }
    }

    showJudge(q) {
      const map = {
        perfect: ['PERFECTO', '#ffe08a'],
        good: ['BIEN', '#8ce0ff'],
        ok: ['OK', '#b9c6de'],
        break: ['SE CORTA', '#ff9b9b'],
        miss: ['FALLASTE', '#ff8a8a'],
        hold: ['SOSTENIDO', '#a8ffd0']
      };
      const m = map[q] || map.ok;
      this.judgeText.setText(m[0]).setColor(m[1]);
      this.judgeText.setAlpha(1).setScale(1.25);
      this.tweens.killTweensOf(this.judgeText);
      this.tweens.add({ targets: this.judgeText, scale: 1, duration: 140 });
      this.tweens.add({ targets: this.judgeText, alpha: 0, duration: 260, delay: 240 });
    }

    celebrateCombo(streak) {
      const idx = Math.min(Math.floor(streak / 20), PRAISE.length - 1);
      const msg = streak >= 20 ? PRAISE[Math.min(3 + Math.floor(streak / 30), PRAISE.length - 1)] : PRAISE[idx];
      const t = this.add.text(Phaser.Math.Between(120, 280), 300, msg, {
        fontFamily: '"Trebuchet MS", sans-serif',
        fontSize: streak >= 40 ? '26px' : '22px',
        color: '#ffffff', fontStyle: 'bold',
        stroke: '#000000', strokeThickness: 5
      }).setOrigin(0.5).setDepth(8).setAlpha(0).setScale(0.7);
      window.AudioSys.combo(Math.min(8, Math.floor(streak / 10)));
      window.AudioSys.light();
      this.tweens.add({
        targets: t, alpha: 1, scale: 1, duration: 220, ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: t, y: t.y - 44, alpha: 0, duration: 700,
            onComplete: () => t.destroy()
          });
        }
      });
      // estela de luz hacia la ciudad
      this.energy += 8;
      this.brasas.emitParticleAt(W / 2, 400, 10);
      this.cameras.main.flash(90, 60, 50, 20, false);
    }

    updateComboUi() {
      const s = this.streak;
      if (s >= 8) {
        this.comboText.setText('x' + s);
        this.comboSub.setText('COMBO  ·  ×' + this.multiplier().toFixed(1));
        this.comboText.setAlpha(0.92);
        this.comboSub.setAlpha(0.8);
      } else {
        this.comboText.setAlpha(0);
        this.comboSub.setAlpha(0);
      }
    }

    updateScoreUi() {
      this.scoreText.setText(this.formatScore(this.score));
      const total = this.hits + this.misses;
      const acc = total ? this.accuracy() : 1;
      this.accText.setText((acc * 100).toFixed(0) + '%');
      this.accText.setColor(acc > 0.9 ? '#8ce0ff' : acc > 0.7 ? '#ffe08a' : '#ff9b9b');
    }

    accuracy() {
      const total = this.perfect + this.good + this.ok + this.misses;
      if (!total) return 1;
      return (this.perfect * 1 + this.good * 0.75 + this.ok * 0.45) / total;
    }

    formatScore(v) {
      return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }

    _hex(n) {
      return '#' + n.toString(16).padStart(6, '0');
    }

    /* -------------------- título en vivo sobre escena ------------------ */
    showLevelCard() {
      const c = this.add.container(0, 0).setDepth(26);
      const g = this.add.graphics();
      g.fillStyle(0x050919, 0.66);
      g.fillRoundedRect(24, 198, W - 48, 168, 16);
      g.lineStyle(1.4, this.cfg.color, 0.45);
      g.strokeRoundedRect(24, 198, W - 48, 168, 16);
      c.add(g);

      c.add(UI.title(this, W / 2, 232, this.cfg.name, 26, '#ffffff'));
      const line = this.add.text(W / 2, 262, '"' + this.cfg.song + '"', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '14px',
        color: this.hexOf(this.cfg.color), fontStyle: 'italic'
      }).setOrigin(0.5);
      c.add(line);
      c.add(UI.textile(this, W / 2 - 60, 284, 120, 12));
      c.add(UI.body(this, W / 2, 330, this.cfg.intro, 12, '#b6c4dd'));

      this.tweens.add({ targets: c, alpha: { from: 0, to: 1 }, duration: 260 });
      this.time.delayedCall(1750, () => {
        this.tweens.add({
          targets: c, alpha: 0, duration: 420,
          onComplete: () => {
            c.destroy(true);
            this.startMusic();
          }
        });
      });
    }

    hexOf(n) { return '#' + n.toString(16).padStart(6, '0'); }

    /* ------------------------- coreografía de fases ------------------- */
    updatePhase(t) {
      if (!this.phases || !this.phases.length || !window.Fases) return;
      const next = window.Fases.actual(this.levelId, t);
      if (next && (!this.phase || next.id !== this.phase.id)) {
        const prev = this.phase;
        this.phase = next;
        this.phaseIndex = next.id - 1;
        this.onPhaseEnter(next, prev);
      }
    }

    onPhaseEnter(next, prev) {
      // refresca foco visual de carriles activos al abrir una novedad
      if (this.pads) {
        for (let c = 0; c < COLS; c++) this.drawPad(c, this._press[c]);
      }
      if (window.Paisaje && window.Paisaje.fase && !this.blockout) {
        window.Paisaje.fase(next.id);
      }
      if (next.id > 1) {
        this.evaluateGates(next.id - 1);
        this.pulseMilestone(next);
        this.applyPhaseCamera(next);
      }
      this.events.emit('phasechange', next, prev);
    }

    /** Micro-cinemática de cámara por fase (<= 3.8 % para no recortar HUD ni carriles táctiles). */
    applyPhaseCamera(ph, durOverride) {
      if (!ph || !this.baseZoom || this.finished) return;
      const factor = ph.id === 3 ? 1.032 : ph.id === 5 ? 1.038 : 1.0;
      const dur = durOverride || (ph.id === 4 ? 1100 : 880);
      this.cameras.main.zoomTo(this.baseZoom * factor, dur, 'Sine.easeInOut', true);
    }

    pulseMilestone(ph) {
      const dur = (this.pattern && this.pattern.duration) || 72;
      const x = Phaser.Math.Clamp((ph.t0 / dur) * W, 8, W - 8);
      const dot = this.add.circle(x, 4, 4, 0xfff0c0, 0.95).setDepth(7.6);
      this.tweens.add({
        targets: dot,
        scale: 3.2,
        alpha: 0,
        duration: 460,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy()
      });
    }

    /** Safe framing: 2 s antes de F3 anuncia en zona segura el nuevo reto y el 4.º carril. */
    checkSafeFraming(t) {
      if (this.safeFramingShown || !this.phases || this.phases.length < 3) return;
      const f3 = this.phases[2];
      if (f3.key !== 'conflicto') return;
      if (t >= f3.t0 - 2.0 && t < f3.t0) {
        this.safeFramingShown = true;
        window.AudioSys.whoosh();
        if (this.safeFrameBar) {
          this.tweens.add({
            targets: this.safeFrameBar,
            fillAlpha: { from: 0, to: 0.26 },
            duration: 480,
            yoyo: true,
            repeat: 1
          });
        }
        // pre-aviso de 2 s en el 4.º receptor (K) antes de que entre en juego
        if (this.keyLabels && this.keyLabels[3]) {
          this.tweens.add({
            targets: this.keyLabels[3],
            alpha: { from: 0.16, to: 0.65 },
            duration: 450,
            yoyo: true,
            repeat: 1
          });
        }
      }
    }

    buildGateLanterns() {
      this.gates = [];
      if (!this.gateDefs || !this.gateDefs.length) return;
      const span = 24;
      const x0 = W / 2 - ((this.gateDefs.length - 1) * span) / 2;
      for (let i = 0; i < this.gateDefs.length; i++) {
        const def = this.gateDefs[i];
        const x = x0 + i * span, y = 50;
        const halo = this.add.circle(x, y, 11, 0xffb347, 0).setDepth(6.2);
        const g = this.add.graphics().setDepth(6.3);
        const gate = { def, x, y, g, halo, state: 'pending', acc: 0 };
        this.gates.push(gate);
        this.drawGateLantern(gate);
      }
    }

    drawGateLantern(gate) {
      const g = gate.g, x = gate.x, y = gate.y;
      const lit = gate.state === 'lit', dim = gate.state === 'dim';
      g.clear();
      // herraje colonial del farol-llave
      const iron = lit ? 0xffe09a : (dim ? 0x39445e : 0x5c6e91);
      g.fillStyle(iron, lit ? 0.95 : 0.7);
      g.fillTriangle(x - 6, y - 5, x + 6, y - 5, x, y - 10);
      g.fillRect(x - 4, y + 6, 8, 2);
      g.lineStyle(1.3, iron, lit ? 0.95 : 0.65);
      g.strokeRoundedRect(x - 5, y - 5, 10, 11, 2);
      if (lit) {
        g.fillStyle(0xffd479, 0.95);
        g.fillRoundedRect(x - 3.6, y - 3.6, 7.2, 8.2, 1.5);
        g.fillStyle(0xffffff, 0.85);
        g.fillCircle(x, y + 0.5, 2);
      } else {
        g.fillStyle(0x0b1226, dim ? 0.9 : 0.65);
        g.fillRoundedRect(x - 3.6, y - 3.6, 7.2, 8.2, 1.5);
      }
    }

    evaluateGates(closedPhaseId) {
      if (!this.gates || !this.gates.length) return;
      for (let i = 0; i < this.gates.length; i++) {
        const gate = this.gates[i];
        if (gate.state !== 'pending' || gate.def.closePhase > closedPhaseId) continue;
        const pool = this.notes.filter(n => gate.def.phases.indexOf(n.phaseId) !== -1);
        if (!pool.length) continue;
        let sum = 0, hits = 0;
        for (let k = 0; k < pool.length; k++) {
          const q = pool[k].judge;
          if (q === 'perfect') { sum += 1; hits++; }
          else if (q === 'good') { sum += 0.75; hits++; }
          else if (q === 'ok') { sum += 0.45; hits++; }
        }
        gate.acc = sum / pool.length;
        gate.state = (hits > 0 && gate.acc >= gate.def.minAcc) ? 'lit' : 'dim';
        this.drawGateLantern(gate);
        if (gate.state === 'lit') {
          gate.halo.setAlpha(0.42).setScale(0.6);
          this.tweens.add({ targets: gate.halo, scale: 1.35, alpha: 0.24, duration: 420, ease: 'Back.easeOut' });
          window.AudioSys.light();
          if (this.brasas && !this.finished) this.brasas.emitParticleAt(gate.x, gate.y + 8, 5);
        }
      }
    }

    /* ================================================================== */
    /*  BUCLE                                                             */
    /* ================================================================== */
    update(time, delta) {
      const dt = Math.min(delta / 1000, 0.05);

      if (this.paused) {
        // la escena sigue animando suavemente para que no parezca congelada
        if (this.P && this.P.stars) Arte.twinkle(this.P.stars, time / 1000);
        return;
      }

      const st = window.AudioSys.time();
      if (st != null && !this.finished) {
        // el reloj nunca retrocede dentro de una misma partida
        if (st > this.songTime - 0.25) this.songTime = st;
      }

      const p = Phaser.Math.Clamp(this.songTime / this.pattern.duration, 0, 1);
      this.updatePhase(this.songTime);
      this.checkSafeFraming(this.songTime);
      this.drawSongBar(p);

      // pulso de negra según el tempo medido
      const bi = Math.floor((this.songTime - this.pattern.offset) / this.pattern.unit);
      const ph = ((this.songTime - this.pattern.offset) / this.pattern.unit) % 1;
      this.beatPulse = Math.max(0, 1 - ph * 3.2);
      if (bi !== this.lastBeatIndex && bi >= 0 && !this.finished) {
        this.lastBeatIndex = bi;
        // las notas iluminan el escenario en cada pulso (respiración de la ciudad)
        if (this.light > 0.05) this.brasas.emitParticleAt(Phaser.Math.Between(40, 360), 500, 1);
      }

      this.updateNotes(dt);
      this.updateLighting(dt);

      if (this.heroe) {
        this.heroe.beatPeriod = this.pattern.unit;
        this.heroe.update(dt, this.songTime);
        this.driveDrums();
        this.driveBass();
        this.heroe.setEnergy(Phaser.Math.Linear(this.heroe.energy, Math.min(1, 0.18 + this.streak / 48), 0.06));
      }
      if (this.banda) {
        this.banda.update(dt, this.songTime, this.beatPulse, this.energy);
      }

      this.updateComboUi();
      if (this.blockoutLabel) {
        const ph = this.phase;
        const tag = ph
          ? ('BLOCKOUT · F' + ph.id + ' ' + ph.key.toUpperCase() + ' (' + ph.targetDensity + ' n/s) · ' + this.songTime.toFixed(1) + 's')
          : ('BLOCKOUT · ' + this.songTime.toFixed(1) + 's');
        this.blockoutLabel.setText(tag);
      }

      // fin por tiempo (en El Concierto salta la animación de la Sombra cerca de los 15 s)
      const endT = this.pattern.playEnd || this.pattern.duration;
      if (!this.finished && this.songTime >= endT - 0.05) {
        this.finish(this.isVadim ? true : undefined);
      }
    }

    updateNotes(dt) {
      const tNow = this.songTime;
      const nextCue = [0, 0, 0, 0];

      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];

        // aparición
        if (n.state === 0 && n.obj === null && n.t - tNow <= TRAVEL) {
          this.spawnNote(n);
        }

        // pre-iluminación sin texto en F1 y en la primera aparición de cada carril
        if (n.state === 0 && (n.phaseId === 1 || n.firstOfLane)) {
          const rem = n.t - tNow;
          if (rem >= -0.06 && rem <= 0.95) {
            const pulse = 1 - Math.max(0, rem) / 0.95;
            if (pulse > nextCue[n.c]) nextCue[n.c] = pulse;
          }
        }

        const y = HIT_Y - (n.t - tNow) * NOTE_SPEED;

        if (n.obj) {
          n.obj.y = y;
          if (n.glow) n.glow.y = y;
          // la nota se agranda al acercarse al receptor
          const k = Phaser.Math.Clamp(1 - (n.t - tNow) / TRAVEL, 0, 1);
          const sc = 0.86 + 0.14 * k;
          if (n.state !== 1 && n.state !== 3) n.obj.setScale(sc);
        }

        // cola de las notas sostenidas
        if (n.tail) {
          const yEnd = HIT_Y - (n.end - tNow) * NOTE_SPEED;
          const top = Math.min(y, yEnd);
          const h = Math.max(4, Math.abs(yEnd - y));
          n.tail.clear();
          const col = LANE_COLORS[n.c];
          n.tail.fillStyle(col, 0.34);
          n.tail.fillRoundedRect(n.c * COL_W + COL_W / 2 - HOLD_W / 2, top, HOLD_W, h, 5);
          n.tail.fillStyle(0xffffff, 0.16);
          n.tail.fillRoundedRect(n.c * COL_W + COL_W / 2 - HOLD_W / 2 + 2, top + 2, HOLD_W - 4, Math.max(2, h - 4), 4);
          if (n.state === 3) {
            const prog = Phaser.Math.Clamp((tNow - n.t) / (n.end - n.t), 0, 1);
            // la sostenida se consume a medida que avanza
            const pulse = 0.55 + 0.25 * Math.sin(this.songTime * 18);
            n.tail.fillStyle(0xffffff, pulse * (1 - prog * 0.5));
            n.tail.fillRect(n.c * COL_W + COL_W / 2 - HOLD_W / 2, top, HOLD_W * prog, 3);
            if (prog >= 1) {
              this._holdActive[n.c] = null;
              this.finishHold(n);
            }
          }
        }

        // fallo por tiempo
        if (n.state === 0 && tNow > n.t + n.win.ok) {
          if (n.obj) this.missNote(n);
          else {
            n.state = 2;
            this.misses++;
            if (!this.isSafeFail(n)) { this.streak = 0; this.consecutiveMiss++; }
            this.updateScoreUi();
          }
        }
        // sostenida abandonada
        if (n.state === 3 && n.obj && tNow > n.end + 0.02) {
          this._holdActive[n.c] = null;
          this.finishHold(n);
        }
      }

      // actualiza los receptores cuya señal guía cambió
      for (let c = 0; c < COLS; c++) {
        if (Math.abs(nextCue[c] - this._cue[c]) > 0.02) {
          this._cue[c] = nextCue[c];
          if (!this._press[c]) this.drawPad(c, 0);
        }
      }

      this.drawBreadcrumbs();
    }

    /** Migas de pan luminosas entre notas guía visibles en F1 y F2. */
    drawBreadcrumbs() {
      const g = this.breadcrumbGfx;
      if (!g) return;
      g.clear();
      if (!this.phases.length || (this.phase && this.phase.id > 2)) return;

      const vis = [];
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.phaseId > 2) break;
        if (n.state === 0 && n.obj && n.obj.y >= 70 && n.obj.y <= HIT_Y + 8) {
          vis.push(n);
          if (vis.length >= 4) break;
        }
      }
      for (let i = 0; i + 1 < vis.length; i++) {
        const a = vis[i], b = vis[i + 1];
        const x1 = a.c * COL_W + COL_W / 2, y1 = a.obj.y;
        const x2 = b.c * COL_W + COL_W / 2, y2 = b.obj.y;
        const steps = 6;
        for (let s = 1; s < steps; s++) {
          const k = s / steps;
          const arc = Math.sin(k * Math.PI) * 10 * Math.sign(x2 - x1 || 1);
          const px = Phaser.Math.Linear(x1, x2, k) + arc;
          const py = Phaser.Math.Linear(y1, y2, k);
          g.fillStyle(0xffd479, 0.34 * (1 - Math.abs(k - 0.5)));
          g.fillCircle(px, py, 2.3);
        }
      }
    }

    triggerFirstVictory(col) {
      this.firstVictoryDone = true;
      // cruza el umbral visual de encendido de faroles/ventanas de la Plaza Grande
      this.lightTarget = Math.min(1, Math.max(this.lightTarget + 0.045, 0.145));
      window.AudioSys.light();
      if (this.heroe) this.heroe.combo(6);
      const x = col * COL_W + COL_W / 2;
      this.brasas.emitParticleAt(x, HIT_Y - 12, 10);

      const msg = this.isVadim ? '¡LA BANDA PRENDE QUITO!' : '¡PRIMERA LUZ EN LA PLAZA!';
      const badge = this.add.text(W / 2, 272, msg, {
        fontFamily: '"Trebuchet MS", sans-serif',
        fontSize: '16px',
        color: '#ffd479',
        fontStyle: 'bold',
        stroke: '#04060e',
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(8).setAlpha(0).setScale(0.75);

      this.tweens.add({
        targets: badge, alpha: 1, scale: 1, duration: 220, ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: badge, y: badge.y - 30, alpha: 0, duration: 850, delay: 260,
            onComplete: () => badge.destroy()
          });
        }
      });
    }

    spawnNote(n) {
      const cx = n.c * COL_W + COL_W / 2;
      const col = this.blockout ? 0xd8dee9 : LANE_COLORS[n.c];
      const y = HIT_Y - (n.t - this.songTime) * NOTE_SPEED;
      const isGuide = n.phaseId === 1 || n.firstOfLane;

      // resplandor de fondo (desactivado en modo cajas grises)
      let glow = null;
      if (!this.blockout) {
        const glowCol = n.offbeat ? 0xff9f43 : (n.powerTaste ? 0xffd479 : col);
        const glowR = n.powerTaste ? 30 : (isGuide || n.offbeat ? 27 : 22);
        glow = this.add.circle(cx, y, glowR, glowCol, isGuide || n.offbeat ? 0.32 : 0.20)
          .setDepth(5.0).setBlendMode('ADD');
        this.tweens.add({
          targets: glow,
          scale: { from: isGuide ? 0.8 : 0.7, to: isGuide || n.offbeat ? 1.32 : 1.15 },
          alpha: { from: isGuide || n.offbeat ? 0.40 : 0.28, to: 0.14 },
          duration: n.offbeat ? 280 : 420, yoyo: true, repeat: -1
        });
      }

      let tail = null;
      if (n.hold) {
        // la cola se redibuja cada frame (Graphics), no un rectángulo
        tail = this.add.graphics().setDepth(5.04);
      }

      let obj;
      if (n.hold) {
        // cabecera de sostenida: cápsula con doble aro (dorado brillante si es Sabor del Poder)
        const g = this.add.graphics();
        g.fillStyle(col, 0.95);
        g.fillRoundedRect(-COL_W * 0.21, -11, COL_W * 0.42, 22, 11);
        g.fillStyle(0xffffff, 0.85);
        g.fillRoundedRect(-COL_W * 0.21 + 3, -8, COL_W * 0.42 - 6, 5, 3);
        g.lineStyle(n.powerTaste && !this.blockout ? 2.5 : 2, n.powerTaste && !this.blockout ? 0xffd479 : 0xffffff, 0.95);
        g.strokeRoundedRect(-COL_W * 0.21 - 1, -12, COL_W * 0.42 + 2, 24, 12);
        if (n.powerTaste && !this.blockout) {
          g.lineStyle(1.4, 0xfff0c0, 0.75);
          g.strokeRoundedRect(-COL_W * 0.21 - 4, -15, COL_W * 0.42 + 8, 30, 14);
        }
        obj = this.add.container(cx, y, [g]).setDepth(5.2);
      } else {
        const g = this.add.graphics();
        g.fillStyle(col, 1);
        g.fillRoundedRect(-COL_W * 0.30, -11, COL_W * 0.60, 22, 8);
        g.fillStyle(0xffffff, 0.85);
        g.fillRoundedRect(-COL_W * 0.30 + 3, -8, COL_W * 0.60 - 6, 6, 4);
        if (n.offbeat && !this.blockout) {
          // Contraste de reto obvio: bisel ámbar intenso y muescas laterales en contratiempos
          g.lineStyle(2.2, 0xffb347, 0.98);
          g.strokeRoundedRect(-COL_W * 0.30 - 1.5, -12.5, COL_W * 0.60 + 3, 25, 9);
          g.fillStyle(0xfff0c0, 0.95);
          g.fillTriangle(-COL_W * 0.30 - 5, 0, -COL_W * 0.30 - 1, -4, -COL_W * 0.30 - 1, 4);
          g.fillTriangle(COL_W * 0.30 + 5, 0, COL_W * 0.30 + 1, -4, COL_W * 0.30 + 1, 4);
        } else {
          g.lineStyle(1.4, 0xffffff, 0.55);
          g.strokeRoundedRect(-COL_W * 0.30, -11, COL_W * 0.60, 22, 8);
        }
        obj = this.add.container(cx, y, [g]).setDepth(5.2);
        // marca de fuerza del ataque (notas más fuertes son más grandes)
        const sc = 0.92 + Math.min(0.22, n.strength * 0.12);
        obj.setScale(sc);
      }

      n.obj = obj;
      n.tail = tail;
      n.glow = glow;
    }

    /* ================================================================== */
    /*  FIN DE PARTIDA                                                    */
    /* ================================================================== */
    finish(won) {
      if (this.finished) return;
      this.finished = true;
      this.ended = true;
      if (this.baseZoom) this.cameras.main.zoomTo(this.baseZoom, 500, 'Sine.easeOut', true);
      this.songTime = Math.min(this.songTime, this.pattern.duration);
      // En El Concierto (Vadim) la pista sigue reproduciéndose en RoboLuz hasta el salto de nivel
      if (this.isVadim) {
        this._keepMusic = true;
        if (window.AudioSys._track && window.AudioSys._track.el) {
          window.AudioSys._track.el.loop = true;
        }
      } else {
        window.AudioSys.stop(700);
      }

      // apaga efectos de juego
      this.brasas.stop();
      this.dust.stop();

      // Las notas que siguen pendientes al terminar cuentan como fallos.
      // Así se calcula una precisión real en partidas incompletas.
      this.notes.forEach(n => {
        if (n.state === 0) {
          n.state = 2;
          this.misses++;
          if (n.obj) this.destroyNote(n);
        }
      });
      this.streak = 0;
      this.evaluateGates(99);

      // barrido final de luz
      this.lightTarget = 1;
      this.tweens.add({
        targets: this,
        light: Math.max(this.light, Math.min(1, this.light + 0.35)),
        duration: 1400, ease: 'Sine.easeOut'
      });

      const acc = this.accuracy();
      const lightPct = Math.round(Phaser.Math.Clamp(this.light, 0, 1) * 100);
      const rank = rankOf(acc);
      if (won === undefined) won = acc >= 0.40 && lightPct >= 40;

      this.resultado = {
        score: Math.round(this.score),
        hits: this.hits,
        misses: this.misses,
        maxCombo: this.maxStreak,
        accuracy: acc,
        light: lightPct,
        perfect: this.perfect,
        good: this.good,
        ok: this.ok,
        rank: rank.name,
        won: won
      };

      const isRecord = window.Progreso.completeLevel(this.levelId, this.resultado);
      this.resultado.record = isRecord;

      // En El Concierto (nivel 1, ~15 s): la Sombra roba la luz de Quito y el héroe decide buscarla
      if (this.isVadim) {
        window.Progreso.set('seenIntro', true);
        this.cameras.main.fadeOut(420, 4, 6, 14);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('RoboLuz', { resultado: this.resultado, story: this.isStory });
        });
        return;
      }

      this.time.delayedCall(900, () => this.showResults());
    }

    showResults() {
      const r = this.resultado;
      const cfg = this.cfg;
      const D = 40;
      const c = this.add.container(0, 0).setDepth(D);
      this.resultPanel = c;

      const veil = this.add.rectangle(0, 0, W, H, 0x02030a, 0).setOrigin(0);
      c.add(veil);
      this.tweens.add({ targets: veil, fillAlpha: 0.86, duration: 500 });

      // el héroe celebra detrás del panel
      if (this.heroe) this.heroe.celebrate();

      const accPct = Math.round(r.accuracy * 100);
      const rank = rankOf(r.accuracy);

      c.add(UI.panel(this, W / 2, 306, 348, 452, cfg.color));

      const title = UI.title(this, W / 2, 116, cfg.name, 20, '#ffffff');
      c.add(title);
      const song = this.add.text(W / 2, 140, '"' + cfg.song + '"', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '12px',
        color: this.hexOf(cfg.color), fontStyle: 'italic'
      }).setOrigin(0.5);
      c.add(song);

      // rango
      const rankT = this.add.text(W / 2, 178, rank.name, {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '21px',
        color: rank.color, fontStyle: 'bold', align: 'center'
      }).setOrigin(0.5).setScale(0.6).setAlpha(0);
      c.add(rankT);
      this.tweens.add({ targets: rankT, scale: 1, alpha: 1, duration: 500, delay: 300, ease: 'Back.easeOut' });

      const noteT = this.add.text(W / 2, 202, rank.note, {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#93a5c4'
      }).setOrigin(0.5).setAlpha(0);
      c.add(noteT);
      this.tweens.add({ targets: noteT, alpha: 1, duration: 400, delay: 700 });

      // puntaje
      const scoreT = this.add.text(W / 2, 240, '0', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '38px',
        color: '#ffffff', fontStyle: 'bold'
      }).setOrigin(0.5);
      c.add(scoreT);
      const ctr = { v: 0 };
      this.tweens.add({
        targets: ctr, v: r.score, duration: 900, delay: 400, ease: 'Cubic.easeOut',
        onUpdate: () => scoreT.setText(this.formatScore(ctr.v))
      });
      if (r.record) {
        const rb = this.add.text(W / 2 + 96, 226, 'RÉCORD', {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '9px',
          color: '#0b1226', backgroundColor: '#ffd479', padding: { x: 5, y: 3 },
          fontStyle: 'bold'
        }).setOrigin(0.5).setAlpha(0);
        c.add(rb);
        this.tweens.add({ targets: rb, alpha: 1, duration: 300, delay: 1300 });
      }

      // estadísticas
      const rows = [
        ['Precisión', accPct + '%'],
        ['Aciertos', String(r.hits)],
        ['Fallos', String(r.misses)],
        ['Combo máximo', '×' + r.maxCombo],
        ['Ciudad iluminada', r.light + '%']
      ];
      rows.forEach((row, i) => {
        const y = 286 + i * 22;
        const l = this.add.text(74, y, row[0], {
          fontFamily: '"Segoe UI", sans-serif', fontSize: '12px', color: '#8fa2c2'
        }).setOrigin(0, 0.5);
        const v = this.add.text(326, y, row[1], {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '13px',
          color: i === 4 ? '#ffd479' : '#ffffff', fontStyle: 'bold'
        }).setOrigin(1, 0.5);
        c.add([l, v]);
        l.setAlpha(0); v.setAlpha(0);
        this.tweens.add({ targets: [l, v], alpha: 1, duration: 300, delay: 600 + i * 90 });
      });

      // mini barra de luz
      const lbg = this.add.graphics();
      lbg.fillStyle(0x0a1024, 0.9);
      lbg.fillRoundedRect(74, 396, 252, 10, 5);
      lbg.lineStyle(1, 0xffffff, 0.16);
      lbg.strokeRoundedRect(74, 396, 252, 10, 5);
      c.add(lbg);
      const lf = this.add.graphics();
      c.add(lf);
      const lc = { v: 0 };
      this.tweens.add({
        targets: lc, v: r.light, duration: 1000, delay: 800, ease: 'Sine.easeOut',
        onUpdate: () => {
          lf.clear();
          lf.fillStyle(cfg.color, 0.95);
          lf.fillRoundedRect(74, 396, Math.max(3, 252 * lc.v / 100), 10, 5);
        }
      });

      // fragmento obtenido
      if (r.won) {
        const frag = this.add.star(W / 2 - 74, 424, 5, 7, 15, 0xffd479)
          .setStrokeStyle(1.5, 0xfff0c0).setScale(0).setAlpha(0);
        c.add(frag);
        const ft = this.add.text(W / 2 - 54, 424, 'FRAGMENTO DE LUZ OBTENIDO', {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '10px',
          color: '#ffd479', fontStyle: 'bold'
        }).setOrigin(0, 0.5).setAlpha(0);
        c.add(ft);
        this.tweens.add({ targets: frag, scale: 1, alpha: 1, duration: 500, delay: 1200, ease: 'Back.easeOut' });
        this.tweens.add({ targets: ft, alpha: 1, duration: 400, delay: 1400 });
        this.tweens.add({ targets: frag, angle: 360, duration: 9000, delay: 1700, repeat: -1 });
        window.AudioSys.light();
      } else {
        const ft = this.add.text(W / 2, 424, 'La ciudad aún espera tu luz', {
          fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#8fa2c2'
        }).setOrigin(0.5).setAlpha(0);
        c.add(ft);
        this.tweens.add({ targets: ft, alpha: 1, duration: 400, delay: 1200 });
      }

      // botones
      const bY = 486;
      const retry = UI.button(this, 80, bY, 132, 36, 'REINTENTAR', {
        color: 0x46e6ff, size: 12, onClick: () => this.restart()
      });
      const map = UI.button(this, W / 2, bY, 104, 36, 'AL MAPA', {
        color: 0x9fb3d1, size: 12, onClick: () => this.leaveToMap()
      });
      const contLabel = r.won ? (this.levelId === 'chulla' ? 'CONTINUAR ▸' : 'FINAL ▸') : 'SEGUIR ▸';
      const cont = UI.button(this, 320, bY, 132, 36, contLabel, {
        color: cfg.color, size: 12, onClick: () => this.leaveToContinue()
      });
      [retry, map, cont].forEach((b, i) => {
        b.setAlpha(0);
        c.add(b);
        this.tweens.add({ targets: b, alpha: 1, duration: 300, delay: 1200 + i * 110 });
      });

      // nota de continuación
      const nxt = this.add.text(W / 2, 516, r.won
        ? (this.levelId === 'chulla' ? 'Se desbloqueó: Jilguerito' : 'Los dos fragmentos se unen')
        : 'Puedes reintentar sin perder tu mejor marca', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '9.5px', color: '#7f92b3'
      }).setOrigin(0.5).setAlpha(0);
      c.add(nxt);
      this.tweens.add({ targets: nxt, alpha: 1, duration: 300, delay: 1700 });

      this.endedShown = true;
      window.AudioSys.light();
    }

    /* --------------------------- navegación ---------------------------- */
    restart() {
      window.AudioSys.stop(0);
      const lvl = this.levelId;
      this.scene.restart({ level: lvl });
    }

    leaveToMap() {
      window.AudioSys.stop(200);
      this.cameras.main.fadeOut(320, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Mapa'));
    }

    leaveToContinue() {
      window.AudioSys.stop(300);
      const r = this.resultado || {};
      let next = 'Mapa';
      if (r.won) {
        if (this.levelId === 'chulla') next = 'Transicion';
        else next = 'Final';
      }
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(next));
    }

    cleanup() {
      if (!this._keepMusic) window.AudioSys.stop(0);
      this.game.events.off(Phaser.Core.Events.BLUR, this._onBlur);
      if (this.heroe) { this.heroe.destroy(); this.heroe = null; }
      if (this.banda) { this.banda.destroy(); this.banda = null; }
      if (this.brasas) this.brasas.destroy();
      if (this.sparks) this.sparks.destroy();
      if (this.dust) this.dust.destroy();
      this.notes.forEach(n => this.destroyNote(n));
      this.notes = [];
    }
  }

  window.GameScene = GameScene;
})();
