/* ==========================================================================
   BANDA — Grupo de artistas tocando en vivo (Nivel 1: El Concierto · Vadim)
   --------------------------------------------------------------------------
   Dibuja por código una tarima festiva en Quito con tres músicos acompañando
   al Chulla: bajista (reacciona a los golpes reales de audio [bass] - vadim),
   guitarrista/charanguista y zampoñero, con reflectores y guirnaldas de luz.
   ========================================================================== */
(function () {
  'use strict';

  const W = 400;

  class Banda {
    constructor(scene, opts) {
      opts = opts || {};
      this.scene = scene;
      this.depth = opts.depth || 4.85;
      this.bassKick = 0;
      this.energy = 0.5;
      this.dim = 0;
      this.noteTimer = 0;
      this.root = scene.add.container(0, 0).setDepth(this.depth);

      // Reflectores cálidos del concierto (detrás de los músicos)
      this.beams = [];
      const beamCfg = [
        { x: 96, col: 0xff8a5c, a: 0.14 },
        { x: 200, col: 0xffd479, a: 0.16 },
        { x: 304, col: 0x46e6ff, a: 0.12 }
      ];
      beamCfg.forEach((b, i) => {
        const g = scene.add.graphics();
        g.fillStyle(b.col, 1);
        g.fillTriangle(b.x, 224, b.x - 56, 422, b.x + 56, 422);
        g.setAlpha(b.a);
        this.root.add(g);
        this.beams.push({ g, baseAlpha: b.a, ph: i * 2.1 });
      });

      // Guirnalda de focos festivos sobre la tarima
      const cord = scene.add.graphics();
      cord.lineStyle(1.4, 0x2a2438, 0.9);
      cord.beginPath();
      cord.moveTo(16, 280);
      for (let x = 16; x <= W - 16; x += 24) {
        const k = (x - 16) / (W - 32);
        const sag = Math.sin(k * Math.PI) * 20;
        cord.lineTo(x, 280 + sag);
      }
      cord.strokePath();
      this.root.add(cord);

      this.bulbs = [];
      const bulbCols = [0xffd479, 0xff8a5c, 0xffe9a8, 0x46e6ff, 0xff5fa2];
      for (let i = 0; i < 9; i++) {
        const k = (i + 0.5) / 9;
        const bx = 22 + k * (W - 44);
        const by = 282 + Math.sin(k * Math.PI) * 20;
        const col = bulbCols[i % bulbCols.length];
        const halo = scene.add.circle(bx, by, 10, col, 0.24);
        const dot = scene.add.circle(bx, by, 3, col, 0.95);
        this.root.add([halo, dot]);
        this.bulbs.push({ halo, dot, ph: i * 0.7 });
      }

      // Tarima de madera colonial
      const stage = scene.add.graphics();
      stage.fillStyle(0x2a1c1a, 0.92);
      stage.fillRoundedRect(26, 404, W - 52, 24, 5);
      stage.fillStyle(0x523426, 0.95);
      stage.fillRoundedRect(22, 400, W - 44, 8, 4);
      stage.lineStyle(1.5, 0xffb347, 0.45);
      stage.lineBetween(26, 402, W - 26, 402);
      this.root.add(stage);

      // Onda grave del bajista sobre la tarima
      this.bassRing = scene.add.ellipse(92, 404, 54, 12, 0xff8a5c, 0).setStrokeStyle(1.8, 0xffb347, 0);
      this.root.add(this.bassRing);

      // 3 artistas acompañantes (El Chulla ocupa x=316 como 4.º integrante)
      this.bajista = this.makeMusician(92, 402, {
        poncho: 0xc93848, ponchoAlt: 0xf2b33d, hat: 0x1a1e36, skin: 0xe8b892, inst: 'bajo'
      });
      this.guitarrista = this.makeMusician(172, 400, {
        poncho: 0x1f8e7a, ponchoAlt: 0xffe08a, hat: 0x2d2438, skin: 0xf0c29c, inst: 'charango'
      });
      this.zamponero = this.makeMusician(244, 401, {
        poncho: 0x7b4cc4, ponchoAlt: 0xff8a5c, hat: 0x241d36, skin: 0xe5b38c, inst: 'zampona'
      });
      this.members = [this.bajista, this.guitarrista, this.zamponero];

      // Notas musicales flotantes (pool simple)
      this.notes = [];
    }

    makeMusician(x, y, cfg) {
      const c = this.scene.add.container(x, y);
      const shadow = this.scene.add.ellipse(0, 2, 34, 8, 0x000000, 0.42);
      const body = this.scene.add.container(0, 0);
      const g = this.scene.add.graphics();

      // piernas
      g.fillStyle(0x14192e, 1);
      g.fillRoundedRect(-8, -18, 6, 18, 2);
      g.fillRoundedRect(2, -18, 6, 18, 2);

      // poncho / levita colorida
      g.fillStyle(cfg.poncho, 1);
      g.beginPath();
      g.moveTo(-16, -14);
      g.lineTo(-12, -44);
      g.lineTo(12, -44);
      g.lineTo(16, -14);
      g.closePath();
      g.fillPath();
      g.lineStyle(1.1, 0x0b1020, 0.85);
      g.strokePath();

      // franja textil andina
      g.fillStyle(cfg.ponchoAlt, 0.92);
      g.fillRect(-13, -22, 26, 4);

      // cabeza
      g.fillStyle(cfg.skin, 1);
      g.fillCircle(0, -53, 8.5);
      g.lineStyle(1, 0x0b1020, 0.75);
      g.strokeCircle(0, -53, 8.5);
      // ojos alegres
      g.fillStyle(0x121626, 1);
      g.fillCircle(-3, -54, 1.3);
      g.fillCircle(3, -54, 1.3);

      // sombrero tradicional
      g.fillStyle(cfg.hat, 1);
      g.fillEllipse(0, -60, 24, 5.5);
      g.fillRoundedRect(-8, -69, 16, 10, 3);
      g.fillStyle(cfg.ponchoAlt, 0.9);
      g.fillRect(-8, -62, 16, 2);

      body.add(g);

      // instrumento animado aparte
      const inst = this.scene.add.graphics();
      if (cfg.inst === 'bajo') {
        // cuerpo del bajo + mástil largo
        inst.fillStyle(0x8c2d1f, 1);
        inst.fillEllipse(-4, -26, 16, 12);
        inst.lineStyle(1, 0x0b1020, 0.85);
        inst.strokeEllipse(-4, -26, 16, 12);
        inst.lineStyle(3, 0xd8a866, 1);
        inst.lineBetween(2, -28, 22, -44);
        inst.lineStyle(1, 0xfff3dc, 0.7);
        inst.lineBetween(-6, -26, 21, -43);
      } else if (cfg.inst === 'charango') {
        inst.fillStyle(0xc78842, 1);
        inst.fillEllipse(-2, -27, 13, 10);
        inst.fillStyle(0x3a2010, 1);
        inst.fillCircle(-2, -27, 2.5);
        inst.lineStyle(2.4, 0x9c6428, 1);
        inst.lineBetween(3, -29, 16, -38);
      } else {
        // zampoña (cañas escalonadas frente a la boca)
        inst.fillStyle(0xe8c47a, 1);
        for (let k = 0; k < 5; k++) {
          inst.fillRect(-6 + k * 2.6, -48, 2, 11 - k * 1.4);
        }
        inst.fillStyle(0xd62828, 0.9);
        inst.fillRect(-7, -45, 14, 2);
      }
      body.add(inst);

      c.add([shadow, body]);
      this.root.add(c);
      return { root: c, body, inst, type: cfg.inst, baseY: y };
    }

    /** Pulso real del bajo (audio [bass] - vadim): hace vibrar al bajista y la tarima. */
    golpeBajo(strength) {
      this.bassKick = Math.min(1.4, Math.max(this.bassKick, 0.6 + (strength || 0.8) * 0.6));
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

      // reflectores y focos al compás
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

      // animación de cada músico
      const bp = (beatPulse || 0) * alive;
      // Bajista: rebote con el golpe grave del stem
      this.bajista.body.y = -this.bassKick * 5 * alive;
      this.bajista.body.rotation = Math.sin(t * 3.9) * 0.045 * alive;
      this.bajista.inst.rotation = -this.bassKick * 0.14 * alive;

      // Guitarrista: rasgueo y balanceo al pulso
      this.guitarrista.body.y = -bp * 4;
      this.guitarrista.body.rotation = Math.sin(t * 4.2 + 1.1) * 0.055 * alive;
      this.guitarrista.inst.rotation = Math.sin(t * 11) * 0.06 * alive;

      // Zampoñero: balanceo suave andino
      this.zamponero.body.y = -bp * 3;
      this.zamponero.body.rotation = Math.sin(t * 3.1 + 2.2) * 0.07 * alive;

      // Notas flotantes cuando la banda está animada
      if (alive > 0.45) {
        this.noteTimer += dt * (0.8 + this.energy * 1.1);
        if (this.noteTimer >= 0.72) {
          this.noteTimer = 0;
          const m = this.members[Math.floor(Math.random() * this.members.length)];
          const cols = ['#ffd479', '#ff8a5c', '#46e6ff', '#ffe9a8'];
          this.spawnMusicNote(m.root.x + Phaser.Math.Between(-8, 8), m.root.y - 68, cols[Math.floor(Math.random() * cols.length)]);
        }
      }
    }

    destroy() {
      if (this.root) { this.root.destroy(true); this.root = null; }
    }
  }

  window.Banda = Banda;
})();
