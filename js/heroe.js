/* ==========================================================================
   HÉROE — EL CHULLA
   Silueta reconocible: sombrero de ala ancha con cinta roja, saco azul de
   Quito con vuelta amarilla, bufanda, pantalón oscuro y un rondador
   (zampoña) que canaliza la energía luminosa.

   Todo se dibuja en capas dentro de un contenedor para animar por partes:
     sombra · cuerpo · brazo · cabeza · rondador · aura
   Estados: idle, hit, combo, focus, celebrate, hurt
   ========================================================================== */
(function () {
  'use strict';

  const C = {
    piel: 0xf0c39a,
    pielSombra: 0xd9a67d,
    saco: 0x2b4bb5,
    sacoOscuro: 0x1b2f78,
    sacoClaro: 0x3f63d8,
    vuelta: 0xf2c14e,
    camisa: 0xf7f4ea,
    pantalon: 0x131a33,
    zapato: 0x080b16,
    cinta: 0xd62828,
    sombrero: 0x171d33,
    sombreroLuz: 0x28304f,
    madera: 0xb98a4a,
    maderaOscura: 0x8a6231,
    oro: 0xffd479,
    pelo: 0x1a1410
  };

  class Heroe {
    constructor(scene, x, y, opts) {
      opts = opts || {};
      this.scene = scene;
      this.scale = opts.scale || 1;
      this.state = 'idle';
      this.t = 0;
      this.energy = 0;
      this.lookX = 0;

      const c = scene.add.container(x, y).setDepth(opts.depth || 2);
      this.root = c;

      // sombra en el suelo
      this.sombra = scene.add.ellipse(0, 0, 54, 12, 0x000000, 0.45);
      c.add(this.sombra);

      this.body = scene.add.container(0, 0);
      c.add(this.body);

      // aura de energía (detrás)
      this.auraOuter = scene.add.circle(0, -52, 46, 0xffc766, 0);
      this.auraInner = scene.add.circle(0, -52, 28, 0xfff0c0, 0);
      this.body.add([this.auraOuter, this.auraInner]);

      this.legs = this.drawLegs();
      this.body.add(this.legs);

      this.torso = this.drawTorso();
      this.body.add(this.torso);

      this.armBack = this.drawArm(false);
      this.body.add(this.armBack);

      this.head = this.drawHead();
      this.body.add(this.head);

      this.instrument = this.drawInstrument();
      this.body.add(this.instrument);

      this.arm = this.drawArm(true);
      this.body.add(this.arm);

      this.setScale(this.scale);
      this.idleTween = null;
      this.startIdle();
    }

    /* ------------------------------ piezas ------------------------------ */
    drawLegs() {
      const g = this.scene.add.graphics();
      g.fillStyle(C.pantalon, 1);
      g.fillRoundedRect(-13, -30, 11, 26, 3);
      g.fillRoundedRect(3, -30, 11, 26, 3);
      g.fillStyle(C.zapato, 1);
      g.fillRoundedRect(-15, -7, 15, 7, 3);
      g.fillRoundedRect(1, -7, 15, 7, 3);
      // ribete de la franela en la cintura
      g.fillStyle(C.sacoOscuro, 1);
      g.fillRect(-14, -33, 28, 5);
      return g;
    }

    drawTorso() {
      const g = this.scene.add.graphics();
      // saco
      g.fillStyle(C.saco, 1);
      g.fillRoundedRect(-17, -62, 34, 32, 7);
      // sombra lateral
      g.fillStyle(C.sacoOscuro, 1);
      g.fillRoundedRect(7, -62, 10, 32, 6);
      // vuelta amarilla (detalle de identidad)
      g.fillStyle(C.vuelta, 1);
      g.fillRect(-17, -38, 34, 4);
      // camisa al pecho
      g.fillStyle(C.camisa, 1);
      g.fillTriangle(-6, -62, 6, -62, 0, -44);
      // botones
      g.fillStyle(C.oro, 1);
      g.fillCircle(0, -48, 1.4);
      g.fillCircle(0, -42, 1.4);
      // bufanda roja, con la punta al viento
      g.fillStyle(C.cinta, 1);
      g.fillRoundedRect(-9, -66, 18, 6, 3);
      g.fillTriangle(-4, -63, 2, -63, -6, -44);
      g.fillTriangle(2, -63, 8, -62, 12, -52);
      return g;
    }

    drawArm(front) {
      const g = this.scene.add.graphics();
      g.fillStyle(front ? C.saco : C.sacoOscuro, 1);
      g.fillRoundedRect(-4, -58, 8, 20, 4);
      g.fillStyle(front ? C.sacoClaro : C.saco, 1);
      g.fillRoundedRect(-3.5, -42, 7, 13, 3);
      // mano
      g.fillStyle(front ? C.piel : C.pielSombra, 1);
      g.fillCircle(0, -28, 3.6);
      if (!front) g.setAlpha(1);
      // origen en el hombro para poder rotar el brazo frontal
      g.y = 0;
      g.x = front ? 13 : -13;
      g.setAlpha(front ? 1 : 0.95);
      return g;
    }

    drawHead() {
      const g = this.scene.add.graphics();
      // cuello
      g.fillStyle(C.pielSombra, 1);
      g.fillRect(-3.5, -66, 7, 5);
      // cara
      g.fillStyle(C.piel, 1);
      g.fillEllipse(0, -74, 17, 19);
      // oreja
      g.fillStyle(C.pielSombra, 1);
      g.fillCircle(-8.5, -73, 2.2);
      // pelo
      g.fillStyle(C.pelo, 1);
      g.fillEllipse(0, -80, 17, 9);
      // cejas / ojos
      g.fillStyle(0x241b14, 1);
      g.fillRect(-6.4, -77, 4, 1.6);
      g.fillRect(2.4, -77, 4, 1.6);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(-4.4, -74.6, 1.7);
      g.fillCircle(4.4, -74.6, 1.7);
      g.fillStyle(0x14202e, 1);
      g.fillCircle(-4.2 + this.lookX, -74.5, 0.95);
      g.fillCircle(4.6 + this.lookX, -74.5, 0.95);
      // nariz y sonrisa
      g.fillStyle(C.pielSombra, 1);
      g.fillCircle(0, -71.5, 1.2);
      g.lineStyle(1.2, 0x8c4a3c, 0.9);
      g.beginPath();
      g.arc(0.5, -69.5, 3, 0.15 * Math.PI, 0.85 * Math.PI);
      g.strokePath();
      // bigote fino
      g.fillStyle(0x2a1d15, 0.9);
      g.fillRect(-3.5, -70.4, 7, 1.1);
      // sombrero de ala ancha
      g.fillStyle(C.sombrero, 1);
      g.fillEllipse(0, -83, 40, 8);
      g.fillRoundedRect(-11, -96, 22, 13, 3);
      g.fillStyle(C.sombreroLuz, 1);
      g.fillRoundedRect(-11, -96, 22, 4, 2);
      // cinta roja del sombrero
      g.fillStyle(C.cinta, 1);
      g.fillRect(-11, -86, 22, 3.2);
      g.fillStyle(C.oro, 1);
      g.fillRect(-2, -86, 4, 3.2);
      return g;
    }

    drawInstrument() {
      // rondador: varias flautas de distinta longitud, emiten luz
      const c = this.scene.add.container(0, -40);
      const g = this.scene.add.graphics();
      const n = 6;
      for (let i = 0; i < n; i++) {
        const x = -6 + i * 2.4;
        const h = 9 + (i % 3) * 3;
        g.fillStyle(i % 2 ? C.madera : C.maderaOscura, 1);
        g.fillRoundedRect(x, -h / 2, 2, h, 1);
      }
      g.fillStyle(C.oro, 0.9);
      g.fillRect(-6, -2.5, 16, 1.2);
      c.add(g);
      this.instrGlow = this.scene.add.circle(2, 0, 13, 0xffd479, 0.0);
      c.add(this.instrGlow);
      return c;
    }

    /* ---------------------------- animaciones ---------------------------- */
    setScale(s) {
      this.baseScale = s;
      this.root.setScale(s);
    }

    startIdle() {
      if (this.idleTween) this.idleTween.stop();
      this.body.y = 0;
      this.idleTween = this.scene.tweens.add({
        targets: this.body,
        y: -3,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    /** Gobierna cada frame: respiración, brillo del rondador, parpadeo. */
    update(dt, songTime) {
      this.t += dt;
      // pulso del ritmo sobre el aura
      const beat = this.beatPeriod || 0.4471;
      const phase = songTime != null ? ((songTime / beat) % 1 + 1) % 1 : 0;
      const pump = Math.max(0, 1 - phase * 4) * this.energy;
      const a = 0.10 + this.energy * 0.32 + pump * 0.25;
      this.auraOuter.setAlpha(a * 0.7);
      this.auraInner.setAlpha(a);
      const auraS = 1 + pump * 0.18 + this.energy * 0.25;
      this.auraOuter.setScale(auraS);
      this.auraInner.setScale(auraS);
      this.instrGlow.setAlpha(0.15 + this.energy * 0.75 + pump * 0.4);
      this.instrGlow.setScale(1 + pump * 0.5);
      // el brazo acompaña al rondador
      this.arm.rotation = -0.5 - pump * 0.25;
      this.armBack.rotation = 0.35;
      // micro movimiento de cabeza según la dirección en que mira
      this.lookX += ((this.targetLook || 0) - this.lookX) * Math.min(1, dt * 8);
    }

    setEnergy(v) {
      this.energy = Phaser.Math.Clamp(v, 0, 1);
    }

    /** Mira hacia un carril (-1 izquierda … 1 derecha). */
    look(lane) {
      this.targetLook = (lane - 1.5) / 1.8;
    }

    hit(col, quality) {
      const scene = this.scene;
      const perfect = quality === 'perfect';
      // salto breve y destello
      scene.tweens.killTweensOf(this.body);
      this.body.setScale(1, 1);
      scene.tweens.add({
        targets: this.body,
        scaleX: perfect ? 1.10 : 1.06,
        scaleY: perfect ? 0.92 : 0.96,
        duration: 70,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.body.setScale(1);
          this.startIdle();
        }
      });
      this.head.y = -3;
      scene.tweens.add({ targets: this.head, y: 0, duration: 220, ease: 'Back.easeOut' });
      this.state = 'hit';
      this.energy = Math.min(1, this.energy + (perfect ? 0.18 : 0.11));
    }

    combo(level) {
      const scene = this.scene;
      this.state = 'combo';
      this.body.angle = 0;
      scene.tweens.add({
        targets: this.body,
        angle: { from: -6, to: 0 },
        duration: 260,
        ease: 'Back.easeOut'
      });
      this.energy = Math.min(1, this.energy + 0.08);
    }

    hurt() {
      const scene = this.scene;
      this.state = 'hurt';
      scene.tweens.add({
        targets: this.body,
        angle: { from: 7, to: 0 },
        duration: 260,
        ease: 'Sine.easeOut'
      });
      this.body.setAlpha(0.75);
      scene.tweens.add({ targets: this.body, alpha: 1, duration: 260 });
      this.energy = Math.max(0, this.energy - 0.22);
    }

    focus(on) {
      this.state = on ? 'focus' : 'idle';
      const scene = this.scene;
      scene.tweens.add({
        targets: this.sombra,
        scaleX: on ? 1.15 : 1,
        duration: 300
      });
    }

    celebrate() {
      const scene = this.scene;
      this.state = 'celebrate';
      if (this.idleTween) this.idleTween.pause();
      this.energy = 1;
      scene.tweens.add({
        targets: this.body,
        y: -14,
        duration: 260,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      scene.tweens.add({
        targets: this.arm,
        rotation: { from: -2.4, to: -0.2 },
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      scene.tweens.add({
        targets: this.armBack,
        rotation: { from: 2.2, to: 0.3 },
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    destroy() {
      this.root.destroy();
    }
  }

  window.Heroe = Heroe;
})();
