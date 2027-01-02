/* ==========================================================================
   BANDA — Grupo de artistas tocando en vivo (Nivel 1: El Concierto · Vadim)
   --------------------------------------------------------------------------
   Dibuja por código una tarima festiva en Quito con tres músicos acompañando
   al Chulla (bajista, charanguista y zampoñero) al mismo nivel de detalle
   que js/heroe.js: contornos oscuros, luces/sombras, rostros expresivos,
   textiles andinos y brazos articulados tocando cada instrumento al compás.
   ========================================================================== */
(function () {
  'use strict';

  const W = 400;
  const LINEA = 0x0b1020;

  /** Polígono relleno con contorno oscuro nítido (estilo heroe.js). */
  function poly(g, pts, fill, alpha, stroke) {
    g.fillStyle(fill, alpha == null ? 1 : alpha);
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillPath();
    if (stroke) {
      g.lineStyle(1.1, LINEA, 0.85);
      g.strokePath();
    }
  }

  /** Brazo articulado con contorno oscuro y articulación redondeada. */
  function drawArm(g, x0, y0, x1, y1, x2, y2, w, sleeveCol, skinCol) {
    const strokePath = (lw, col, a) => {
      g.lineStyle(lw, col, a);
      g.beginPath();
      g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2);
      g.strokePath();
    };
    strokePath(w + 2.2, LINEA, 0.88);
    strokePath(w, sleeveCol, 1);
    g.fillStyle(sleeveCol, 1);
    g.fillCircle(x1, y1, w * 0.5);
    // mano
    g.fillStyle(skinCol, 1);
    g.fillCircle(x2, y2, w * 0.58);
    g.lineStyle(1, LINEA, 0.85);
    g.strokeCircle(x2, y2, w * 0.58);
  }

  class Banda {
    constructor(scene, opts) {
      opts = opts || {};
      this.scene = scene;
      this.depth = opts.depth || 4.85;
      this.bassKick = 0;
      this.energy = 0.55;
      this.dim = 0;
      this.noteTimer = 0;
      this.root = scene.add.container(0, 0).setDepth(this.depth);

      // Reflectores cálidos del concierto (detrás de los músicos)
      this.beams = [];
      const beamCfg = [
        { x: 86,  col: 0xff8a5c, a: 0.14 },
        { x: 196, col: 0xffd479, a: 0.16 },
        { x: 306, col: 0x46e6ff, a: 0.13 }
      ];
      beamCfg.forEach((b, i) => {
        const g = scene.add.graphics();
        g.fillStyle(b.col, 1);
        g.fillTriangle(b.x, 222, b.x - 58, 424, b.x + 58, 424);
        g.setAlpha(b.a);
        this.root.add(g);
        this.beams.push({ g, baseAlpha: b.a, ph: i * 2.1 });
      });

      // Guirnalda de focos festivos sobre la tarima
      const cord = scene.add.graphics();
      cord.lineStyle(1.4, 0x262036, 0.9);
      cord.beginPath();
      cord.moveTo(14, 276);
      for (let x = 14; x <= W - 14; x += 22) {
        const k = (x - 14) / (W - 28);
        cord.lineTo(x, 276 + Math.sin(k * Math.PI) * 20);
      }
      cord.strokePath();
      this.root.add(cord);

      this.bulbs = [];
      const bulbCols = [0xffd479, 0xff8a5c, 0xffe9a8, 0x46e6ff, 0xff5fa2];
      for (let i = 0; i < 9; i++) {
        const k = (i + 0.5) / 9;
        const bx = 20 + k * (W - 40);
        const by = 278 + Math.sin(k * Math.PI) * 20;
        const col = bulbCols[i % bulbCols.length];
        const halo = scene.add.circle(bx, by, 10, col, 0.24);
        const dot = scene.add.circle(bx, by, 3, col, 0.95);
        this.root.add([halo, dot]);
        this.bulbs.push({ halo, dot, ph: i * 0.7 });
      }

      // Tarima de madera colonial con tablas y foquitos frontales de escenario
      const stage = scene.add.graphics();
      stage.fillStyle(0x211515, 0.94);
      stage.fillRoundedRect(20, 404, W - 40, 26, 5);
      stage.fillStyle(0x4a2e20, 0.96);
      stage.fillRoundedRect(16, 399, W - 32, 9, 4);
      stage.fillStyle(0x69422d, 0.75);
      stage.fillRect(22, 400, W - 44, 2.5);
      // vetas de tablas
      stage.lineStyle(1, 0x2a1812, 0.75);
      for (let x = 58; x < W - 40; x += 48) stage.lineBetween(x, 400, x - 4, 428);
      stage.lineStyle(1.3, 0xffb347, 0.5);
      stage.lineBetween(20, 401, W - 20, 401);
      this.root.add(stage);

      // Foquitos de borde de tarima
      this.footLights = [];
      for (let i = 0; i < 6; i++) {
        const fx = 52 + i * 59;
        const fl = scene.add.circle(fx, 405, 2.2, 0xffe29a, 0.9);
        const fh = scene.add.circle(fx, 405, 7, 0xffb347, 0.22);
        this.root.add([fh, fl]);
        this.footLights.push({ fl, fh, ph: i * 0.9 });
      }

      // Onda grave del bajista sobre la tarima
      this.bassRing = scene.add.ellipse(84, 405, 56, 12, 0xff8a5c, 0).setStrokeStyle(1.8, 0xffb347, 0);
      this.root.add(this.bassRing);

      // 3 artistas acompañantes (El Chulla ocupa x=316 como 4.º integrante)
      this.bajista = this.makeMusician(84, 403, {
        inst: 'bajo',
        poncho: 0xb82e3f, ponchoDark: 0x7a1c29, ponchoLight: 0xd94b5b,
        trim: 0xf2b33d, trim2: 0xfff0c0,
        hat: 0x1a2038, hatLight: 0x35406b, band: 0xf2b33d,
        skin: 0xebb991, skinShade: 0xcf966e, hair: 0x1a1410,
        pants: 0x161d36, braids: false, feather: false
      });
      this.guitarrista = this.makeMusician(164, 401, {
        inst: 'charango',
        poncho: 0x1b8a76, ponchoDark: 0x115c4f, ponchoLight: 0x2fb39b,
        trim: 0xffe08a, trim2: 0xff6b8a,
        hat: 0x2d2138, hatLight: 0x4b385e, band: 0xff6b8a,
        skin: 0xf0c29c, skinShade: 0xd29c75, hair: 0x1e1612,
        pants: 0x192038, braids: true, feather: false
      });
      this.zamponero = this.makeMusician(240, 402, {
        inst: 'zampona',
        poncho: 0x6b3fb5, ponchoDark: 0x45257a, ponchoLight: 0x8e62d6,
        trim: 0xff8a5c, trim2: 0xffe08a,
        hat: 0x221d36, hatLight: 0x3d3560, band: 0xff8a5c,
        skin: 0xe6b48c, skinShade: 0xc89169, hair: 0x1a1410,
        pants: 0x151b33, braids: false, feather: true
      });
      this.members = [this.bajista, this.guitarrista, this.zamponero];
    }

    makeMusician(x, y, cfg) {
      const root = this.scene.add.container(x, y);
      const shadow = this.scene.add.ellipse(0, 2, 38, 9, 0x000000, 0.45);
      const body = this.scene.add.container(0, 0);

      // Capa 1: piernas, zapatos lustrados y cuerpo/poncho detallado
      const torso = this.scene.add.graphics();

      // pantalones con sombra y brillo sutil
      torso.fillStyle(cfg.pants, 1);
      torso.fillRoundedRect(-9.5, -20, 7.5, 19, 2.5);
      torso.fillRoundedRect(2, -20, 7.5, 19, 2.5);
      torso.lineStyle(1.1, LINEA, 0.85);
      torso.strokeRoundedRect(-9.5, -20, 7.5, 19, 2.5);
      torso.strokeRoundedRect(2, -20, 7.5, 19, 2.5);
      // zapatos lustrados
      torso.fillStyle(0x0a0d1a, 1);
      torso.fillEllipse(-6.5, -1, 11, 5);
      torso.fillEllipse(6.5, -1, 11, 5);
      torso.fillStyle(0x4b587c, 0.6);
      torso.fillEllipse(-7.5, -2, 4, 1.5);
      torso.fillEllipse(5.5, -2, 4, 1.5);

      // flecos inferiores del poncho
      torso.lineStyle(1.2, cfg.trim, 0.85);
      for (let fx = -15; fx <= 15; fx += 3.8) {
        torso.lineBetween(fx, -16, fx, -12.5);
      }

      // poncho / levita con sombra derecha e iluminación izquierda
      poly(torso, [-17, -16, -13, -46, 13, -46, 17, -16], cfg.poncho, 1, true);
      poly(torso, [0, -46, 13, -46, 17, -16, 1, -16], cfg.ponchoDark, 0.45, false);
      poly(torso, [-13, -46, -5, -46, -7, -16, -17, -16], cfg.ponchoLight, 0.3, false);

      // cuello de camisa blanca en V
      poly(torso, [-5, -46, 5, -46, 0, -39], 0xfaf6ea, 1, true);

      // franja andina bordada con rombos geométricos
      torso.fillStyle(cfg.ponchoDark, 0.9);
      torso.fillRect(-15.5, -25, 31, 6.5);
      torso.fillStyle(cfg.trim, 0.95);
      torso.fillRect(-15.5, -25.5, 31, 1.3);
      torso.fillRect(-15.5, -19.2, 31, 1.3);
      for (let rx = -11; rx <= 11; rx += 5.5) {
        poly(torso, [rx, -24.2, rx + 2.2, -21.8, rx, -19.4, rx - 2.2, -21.8], cfg.trim2, 0.95, false);
      }
      body.add(torso);

      // Capa 2: cabeza expresiva + cabello/trenzas + sombrero modelado
      const head = this.scene.add.container(0, -54);
      const hg = this.scene.add.graphics();

      // cabello / trenzas detrás de la cara
      if (cfg.braids) {
        hg.fillStyle(cfg.hair, 1);
        hg.fillRoundedRect(-11.5, -2, 3.8, 17, 2);
        hg.fillRoundedRect(7.7, -2, 3.8, 17, 2);
        hg.fillStyle(cfg.trim2, 0.95);
        hg.fillRect(-11.8, 11, 4.4, 2.2);
        hg.fillRect(7.4, 11, 4.4, 2.2);
      } else {
        hg.fillStyle(cfg.hair, 1);
        hg.fillCircle(-8, -1, 4);
        hg.fillCircle(8, -1, 4);
      }

      // cuello + rostro con sombreado suave
      hg.fillStyle(cfg.skinShade, 1);
      hg.fillRect(-3, 5, 6, 5);
      hg.fillStyle(cfg.skin, 1);
      hg.fillCircle(0, -1, 9.6);
      // sombra lateral de la cara
      hg.fillStyle(cfg.skinShade, 0.4);
      hg.fillEllipse(5, 0, 7, 15);
      hg.lineStyle(1.1, LINEA, 0.85);
      hg.strokeCircle(0, -1, 9.6);

      // cejas
      hg.lineStyle(1.2, cfg.hair, 0.9);
      hg.lineBetween(-5.5, -5.2, -2, -5.6);
      hg.lineBetween(2, -5.6, 5.5, -5.2);

      // ojos expresivos con brillo
      [-3.4, 3.4].forEach(ex => {
        hg.fillStyle(0xffffff, 1);
        hg.fillEllipse(ex, -2, 3.4, 3.8);
        hg.fillStyle(0x141826, 1);
        hg.fillCircle(ex + 0.3, -1.8, 1.3);
        hg.fillStyle(0xffffff, 0.95);
        hg.fillCircle(ex - 0.3, -2.5, 0.55);
      });
      // rubor en mejillas
      hg.fillStyle(0xe8806f, 0.36);
      hg.fillEllipse(-5.6, 1.4, 3.4, 2);
      hg.fillEllipse(5.6, 1.4, 3.4, 2);
      // sonrisa cálida
      hg.lineStyle(1.2, 0x8c4a3c, 0.95);
      hg.beginPath();
      hg.arc(0, 1.2, 3.2, 0.25, Math.PI - 0.25, false);
      hg.strokePath();

      // sombrero tradicional con ala, copa y cinta
      hg.fillStyle(cfg.hat, 1);
      hg.fillEllipse(0, -9.2, 27, 6.2);
      hg.lineStyle(1.1, LINEA, 0.85);
      hg.strokeEllipse(0, -9.2, 27, 6.2);
      poly(hg, [-9, -9.5, -7.5, -20, 7.5, -20, 9, -9.5], cfg.hat, 1, true);
      poly(hg, [-7, -19.5, -2, -19.5, -3, -10.5, -8, -10.5], cfg.hatLight, 0.4, false);
      hg.fillStyle(cfg.band, 0.98);
      hg.fillRect(-8.5, -12.6, 17, 2.8);
      if (cfg.feather) {
        poly(hg, [7, -12, 13, -22, 10, -11], 0xffd479, 0.95, true);
      }
      head.add(hg);
      body.add(head);

      // Capa 3: instrumento detallado
      const inst = this.scene.add.graphics();
      if (cfg.inst === 'bajo') {
        // cuerpo contorneado del bajo + golpeador + pastillas + mástil + clavijero
        inst.fillStyle(0x7c231a, 1);
        inst.fillEllipse(-6, -24, 18, 13.5);
        inst.fillEllipse(2, -27, 10, 9);
        inst.lineStyle(1.1, LINEA, 0.9);
        inst.strokeEllipse(-6, -24, 18, 13.5);
        inst.fillStyle(0xf6ead4, 0.9);
        inst.fillEllipse(-3, -23, 8, 6);
        inst.fillStyle(0x1b1e2b, 1);
        inst.fillRect(-9, -27, 3, 6);
        // mástil y trastes
        inst.lineStyle(4.2, LINEA, 0.9);
        inst.lineBetween(1, -27, 24, -44);
        inst.lineStyle(2.8, 0xcf9b58, 1);
        inst.lineBetween(1, -27, 24, -44);
        // clavijero
        poly(inst, [23, -43, 29, -48, 31, -45, 25, -40], 0x7c231a, 1, true);
        // cuerdas
        inst.lineStyle(0.9, 0xfff3dc, 0.78);
        inst.lineBetween(-9, -24, 24, -44);
        inst.lineBetween(-8, -22, 25, -42.5);
      } else if (cfg.inst === 'charango') {
        // caja tallada, roseta dorada, boca, puente y clavijero
        inst.fillStyle(0xb97432, 1);
        inst.fillEllipse(-3, -25, 14, 11);
        inst.fillEllipse(3, -28, 9, 8);
        inst.lineStyle(1.1, LINEA, 0.9);
        inst.strokeEllipse(-3, -25, 14, 11);
        inst.lineStyle(1.2, 0xffe08a, 0.9);
        inst.strokeCircle(-3, -25, 3.6);
        inst.fillStyle(0x2d160b, 1);
        inst.fillCircle(-3, -25, 2.5);
        inst.lineStyle(3.4, LINEA, 0.88);
        inst.lineBetween(4, -29, 18, -39);
        inst.lineStyle(2.2, 0x8f5622, 1);
        inst.lineBetween(4, -29, 18, -39);
        inst.lineStyle(0.8, 0xfff3dc, 0.7);
        inst.lineBetween(-6, -25, 18, -39);
      } else {
        // zampoña andina de 7 cañas degradadas con amarre textil
        for (let k = 0; k < 7; k++) {
          const cx = -9 + k * 2.6;
          const ch = 13.5 - k * 1.25;
          inst.fillStyle(k % 2 ? 0xe6bf70 : 0xd4a854, 1);
          inst.fillRoundedRect(cx, -50, 2.2, ch, 1);
          inst.lineStyle(0.7, LINEA, 0.65);
          inst.strokeRoundedRect(cx, -50, 2.2, ch, 1);
        }
        inst.fillStyle(0xd62828, 0.95);
        inst.fillRect(-10, -47, 19.5, 2.3);
        inst.fillStyle(0xffd479, 0.95);
        inst.fillRect(-10, -46.2, 19.5, 0.9);
      }
      body.add(inst);

      // Capa 4: brazos articulados dinámicos (se redibujan al compás)
      const arms = this.scene.add.graphics();
      body.add(arms);

      root.add([shadow, body]);
      this.root.add(root);

      const m = { root, body, head, inst, arms, cfg, type: cfg.inst, baseY: y };
      this.drawMemberArms(m, 0, 0);
      return m;
    }

    drawMemberArms(m, t, kick) {
      const g = m.arms;
      const c = m.cfg;
      g.clear();
      if (m.type === 'bajo') {
        // mano izq. sobre el mástil, mano der. pulsando las cuerdas con el golpe grave
        const pluck = Math.sin(t * 9) * 1.4 + kick * 3.5;
        drawArm(g, 11, -39, 17, -34, 15, -37, 4.4, c.ponchoLight, c.skin);
        drawArm(g, -12, -39, -14, -29, -5, -24 + pluck, 4.6, c.poncho, c.skin);
      } else if (m.type === 'charango') {
        // rasgueo ágil de mano derecha + mano izquierda en el diapasón
        const strum = Math.sin(t * 14) * 3.2;
        drawArm(g, 10, -39, 15, -34, 12, -35, 4.2, c.ponchoLight, c.skin);
        drawArm(g, -11, -39, -12, -29, -3, -25 + strum, 4.4, c.poncho, c.skin);
      } else {
        // ambas manos sosteniendo la zampoña frente a la boca con leve vaivén
        const lift = Math.sin(t * 3.4) * 1.6;
        drawArm(g, -11, -39, -14, -42, -9, -45 + lift, 4.3, c.poncho, c.skin);
        drawArm(g, 11, -39, 14, -42, 9, -45 + lift, 4.3, c.ponchoLight, c.skin);
      }
    }

    /** Pulso real del bajo (audio [bass] - vadim): hace vibrar al bajista y la tarima. */
    golpeBajo(strength) {
      this.bassKick = Math.min(1.4, Math.max(this.bassKick, 0.65 + (strength || 0.8) * 0.6));
      if (this.dim < 0.7 && this.bassRing) {
        this.bassRing.setScale(0.7).setAlpha(0.75 * (1 - this.dim));
        this.scene.tweens.killTweensOf(this.bassRing);
        this.scene.tweens.add({
          targets: this.bassRing,
          scaleX: 2.1, scaleY: 1.6, alpha: 0,
          duration: 320, ease: 'Quad.easeOut'
        });
      }
    }

    setDim(k) {
      this.dim = Phaser.Math.Clamp(k, 0, 1);
    }

    spawnMusicNote(x, y, col) {
      const t = this.scene.add.text(x, y, Math.random() > 0.5 ? '♪' : '♫', {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '13px',
        color: col, fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(this.depth + 0.1).setAlpha(0.9);
      this.scene.tweens.add({
        targets: t,
        y: y - 34,
        x: x + Phaser.Math.Between(-14, 14),
        alpha: 0,
        duration: 950,
        ease: 'Sine.easeOut',
        onComplete: () => t.destroy()
      });
    }

    update(dt, t, beatPulse, energy) {
      this.energy = energy != null ? energy : this.energy;
      this.bassKick = Math.max(0, this.bassKick - dt * 3.8);
      const alive = 1 - this.dim;

      // reflectores, guirnalda y foquitos de tarima al compás
      for (let i = 0; i < this.beams.length; i++) {
        const b = this.beams[i];
        const sway = Math.sin(t * 1.4 + b.ph) * 0.03;
        b.g.setAlpha(Math.max(0, (b.baseAlpha + (beatPulse || 0) * 0.08 + sway) * alive));
      }
      for (let i = 0; i < this.bulbs.length; i++) {
        const b = this.bulbs[i];
        const tw = 0.72 + 0.28 * Math.sin(t * 3.8 + b.ph);
        b.halo.setAlpha(0.28 * tw * alive);
        b.dot.setAlpha(0.95 * alive + 0.08 * this.dim);
      }
      for (let i = 0; i < this.footLights.length; i++) {
        const f = this.footLights[i];
        const tw = 0.7 + 0.3 * Math.sin(t * 4.5 + f.ph);
        f.fh.setAlpha(0.25 * tw * alive);
        f.fl.setAlpha(0.9 * alive);
      }

      // animación de cada músico + brazos articulados
      const bp = (beatPulse || 0) * alive;
      // Bajista
      this.bajista.body.y = -this.bassKick * 5 * alive;
      this.bajista.body.rotation = Math.sin(t * 3.9) * 0.045 * alive;
      this.bajista.head.rotation = this.bassKick * 0.1 * alive;
      this.bajista.inst.rotation = -this.bassKick * 0.1 * alive;
      this.drawMemberArms(this.bajista, t, this.bassKick * alive);

      // Charanguista
      this.guitarrista.body.y = -bp * 4;
      this.guitarrista.body.rotation = Math.sin(t * 4.2 + 1.1) * 0.055 * alive;
      this.guitarrista.head.rotation = Math.sin(t * 4.2 + 1.6) * 0.06 * alive;
      this.guitarrista.inst.rotation = Math.sin(t * 11) * 0.04 * alive;
      this.drawMemberArms(this.guitarrista, t * alive, 0);

      // Zampoñero
      this.zamponero.body.y = -bp * 3;
      this.zamponero.body.rotation = Math.sin(t * 3.1 + 2.2) * 0.065 * alive;
      this.zamponero.head.rotation = Math.sin(t * 3.1 + 2.5) * 0.05 * alive;
      this.drawMemberArms(this.zamponero, t * alive, 0);

      // Notas flotantes cuando la banda está animada
      if (alive > 0.45) {
        this.noteTimer += dt * (0.8 + this.energy * 1.1);
        if (this.noteTimer >= 0.72) {
          this.noteTimer = 0;
          const m = this.members[Math.floor(Math.random() * this.members.length)];
          const cols = ['#ffd479', '#ff8a5c', '#46e6ff', '#ffe9a8'];
          this.spawnMusicNote(m.root.x + Phaser.Math.Between(-8, 8), m.root.y - 74, cols[Math.floor(Math.random() * cols.length)]);
        }
      }
    }

    destroy() {
      if (this.root) { this.root.destroy(true); this.root = null; }
    }
  }

  window.Banda = Banda;
})();
