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
    vadim: {
      id: 'vadim', name: 'EL CONCIERTO', song: 'Vadim · Atlas Ecuador',
      sub: 'Quito · Noche de música', file: 'audio/vadim-makes-sound-atlas-ecuador.mp3',
      length: 20, color: 0xff8a5c, accent: 0xff5fa2,
      startAt: 2.4, playEnd: 20.5, cinematic: true,
      winScale: 1.3, lightRef: 80,
      intro: 'Quito celebra con música.\nÚnete al compás de la banda.'
    },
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

      const files = [LEVELS.vadim.file, LEVELS.chulla.file, LEVELS.jilguerito.file];
      let pressed = false;

      const start = () => {
        if (pressed) return;
        pressed = true;
        window.AudioSys.unlock();
        const d = window.Progreso.data();
        // Regla de los 3 minutos: el primer arranque entra directo al Concierto (nivel 1)
        if (d.seenIntro) this.scene.start('Menu');
        else this.scene.start('Juego', { level: 'vadim' });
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

      // Progreso del recorrido: Nivel 1 (Concierto) + 2 fragmentos de luz
      const frag = this.add.container(W / 2, 208).setDepth(5);
      const doneCount = (d.completed.vadim ? 1 : 0) + (d.completed.chulla ? 1 : 0) + (d.completed.jilguerito ? 1 : 0);
      const badges = [
        { on: !!d.completed.vadim, col: 0xff8a5c },
        { on: d.fragments >= 1, col: 0xffd479 },
        { on: d.fragments >= 2, col: 0x46e6ff }
      ];
      badges.forEach((b, i) => {
        const s = this.add.star(-34 + i * 34, 0, 5, 5.5, 11.5, b.on ? b.col : 0x243050)
          .setStrokeStyle(1.6, b.on ? 0xfff0c0 : 0x3a4767);
        if (b.on) this.tweens.add({ targets: s, angle: 360, duration: 9000, repeat: -1 });
        frag.add(s);
      });
      frag.add(this.add.text(0, 26, doneCount + '/3 NIVELES  ·  ' + d.fragments + '/2 FRAGMENTOS DE LUZ', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '10.5px', color: '#8296b8'
      }).setOrigin(0.5));

      const nextLevel = !d.completed.vadim ? 'vadim' : (!d.completed.chulla ? 'chulla' : (!d.completed.jilguerito ? 'jilguerito' : null));
      const playAction = () => {
        if (nextLevel) this.scene.start('Juego', { level: nextLevel });
        else this.scene.start('Mapa');
      };
      const playLabel = nextLevel === 'vadim' ? 'JUGAR · EL CONCIERTO' : (nextLevel ? 'CONTINUAR AVENTURA' : 'JUGAR');

      const items = [
        { label: playLabel, color: 0xf2b33d, act: playAction },
        { label: 'MAPA DE NIVELES', color: 0x9b7bff, act: () => this.scene.start('Mapa') },
        { label: 'HISTORIA', color: 0x46e6ff, act: () => this.scene.start('Juego', { level: 'vadim', story: true }) },
        { label: 'CONFIGURACIÓN', color: 0x1f9e7a, act: () => this.scene.start('Config') },
        { label: 'CRÉDITOS', color: 0xd62828, act: () => this.scene.start('Creditos') }
      ];
      items.forEach((it, i) => {
        const y = 272 + i * 50;
        const b = UI.button(this, W / 2, y, 290, 46, it.label, {
          color: it.color, glow: it.color, size: i === 0 ? 17 : 18,
          onClick: it.act
        }).setDepth(6).setAlpha(0);
        b.y = y + 18;
        this.tweens.add({ targets: b, y: y, alpha: 1, duration: 420, delay: 120 + i * 90, ease: 'Back.easeOut' });
      });

      UI.textile(this, W / 2 - 120, 540, 240, 10).setDepth(6);
      this.add.text(W / 2, 572, 'Música: Vadim · El Chulla Quiteño · Jilguerito (Yarina)', {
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
      this.add.text(W / 2, 54, 'Tres canciones. Dos fragmentos de luz.', {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#7f92b3'
      }).setOrigin(0.5).setDepth(5);

      // recorrido: El Concierto -> Plaza Grande -> Quito Andino
      const nodes = [
        { x: 142, y: 162, lvl: LEVELS.vadim },
        { x: 258, y: 318, lvl: LEVELS.chulla },
        { x: 142, y: 474, lvl: LEVELS.jilguerito }
      ];
      nodes.forEach((n, i) => this.makeNode(n.x, n.y, n.lvl, d, i));

      // camino punteado entre nodos (se ilumina al desbloquear el siguiente)
      const path = this.add.graphics().setDepth(2);
      path.lineStyle(2, 0x3a4a6e, 0.9);
      for (let s = 0; s < nodes.length - 1; s++) {
        const a = nodes[s], b = nodes[s + 1];
        const open = d.unlocked[b.lvl.id];
        for (let i = 0; i <= 22; i++) {
          const k = i / 22;
          const cx = (a.x + b.x) / 2 + (s % 2 ? -70 : 70);
          const x = Phaser.Math.Interpolation.QuadraticBezier(k, a.x, cx, b.x);
          const y = Phaser.Math.Interpolation.QuadraticBezier(k, a.y, (a.y + b.y) / 2, b.y);
          path.fillStyle(open ? 0xffd479 : 0x2a3550, i % 2 ? 0.9 : 0.35);
          path.fillCircle(x, y, open ? 2.4 : 1.8);
        }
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
    makeNode(x, y, lvl, d, index) {
      const first = index === 0;
      const unlocked = d.unlocked[lvl.id];
      const done = d.completed[lvl.id];
      const isJil = lvl.id === 'jilguerito';
      const isVad = lvl.id === 'vadim';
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
      if (isVad) {
        // escenario de concierto dentro de la ventana superior (-53..+11)
        mini.fillStyle(unlocked ? 0xff8a5c : 0x1a2340, unlocked ? 0.22 : 0.3);
        mini.fillTriangle(-36, -50, -58, 6, -14, 6);
        mini.fillTriangle(36, -50, 14, 6, 58, 6);
        mini.fillStyle(unlocked ? 0x6b4a2a : 0x141c32, 1);
        mini.fillRect(-58, -2, 116, 8);
        [[-38, 0x4a76ec], [-12, 0xd62828], [14, 0x1f9e7a], [40, 0xff5fa2]].forEach((m, i) => {
          mini.fillStyle(unlocked ? m[1] : 0x243050, 1);
          mini.fillRect(m[0] - 4, -18 + (i % 2) * 2, 8, 16);
          mini.fillStyle(unlocked ? 0xf2c6a0 : 0x2a3550, 1);
          mini.fillCircle(m[0], -22 + (i % 2) * 2, 4);
        });
      } else if (isJil) {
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
      const tagTxt = isVad ? 'INICIO · BANDA' : (isJil ? 'CAP. 2 · ANDES' : 'CAP. 1 · 5 FASES');
      const tag = this.add.text(-w / 2 + 12, -h / 2 + 14, tagTxt, {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '8.5px',
        color: unlocked ? '#ffe7b0' : '#4a5a7a', backgroundColor: '#050812bb',
        padding: { x: 4, y: 2 }, fontStyle: 'bold'
      }).setOrigin(0, 0.5);
      const num = this.add.text(-w / 2 + 12, h / 2 - 44, (index + 1) + '. ' + lvl.name, {
        fontFamily: '"Trebuchet MS", sans-serif', fontSize: '12px', color: unlocked ? '#fff3dc' : '#54658a', fontStyle: 'bold'
      }).setOrigin(0, 0.5);
      const song = this.add.text(-w / 2 + 12, h / 2 - 28, lvl.song, {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '11px',
        color: unlocked ? Phaser.Display.Color.IntegerToColor(lvl.color).rgba : '#3d4a68'
      }).setOrigin(0, 0.5);
      const best = this.add.text(-w / 2 + 12, h / 2 - 13, unlocked
        ? (d.best[lvl.id] ? 'MEJOR ' + d.best[lvl.id] + ' · ' + (d.bestLight[lvl.id] || 0) + '% luz' : 'SIN JUGAR')
        : 'SE DESBLOQUEA AL COMPLETAR EL ' + index, {
        fontFamily: '"Segoe UI", sans-serif', fontSize: '8.5px', color: '#6f83a5'
      }).setOrigin(0, 0.5);
      c.add([tag, num, song, best]);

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
          const need = lvl.id === 'chulla' ? 'El Concierto' : 'El Chulla Quiteño';
          const m = this.add.text(W / 2, 540, 'Completa "' + need + '" para desbloquear ' + lvl.name + '.', {
            fontFamily: '"Segoe UI", sans-serif', fontSize: '11px', color: '#ffffff',
            backgroundColor: '#1a2240', padding: { x: 10, y: 6 }, align: 'center',
            wordWrap: { width: 300 }
          }).setOrigin(0.5).setDepth(20);
          this.time.delayedCall(2400, () => m.destroy());
        });
      }
      c.setScale(0.92);
      this.tweens.add({ targets: c, scale: 1, duration: 500, delay: 150 + index * 150, ease: 'Back.easeOut' });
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
        ['"Vadim" — Atlas Ecuador (nivel 1; autoría y derechos por verificar)', '#e6eefc', 11],
        ['"El Chulla Quiteño" — dominio popular ecuatoriano', '#e6eefc', 11],
        ['"Jilguerito" — Yarina', '#e6eefc', 11],
        ['', '#fff', 6],
        ['Diseño, código y arte procedural', '#8fb0d8', 10],
        ['Escenarios, héroe, banda y fases dibujados por código\ncon Phaser 3 (sin imágenes externas)', '#e6eefc', 11],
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

  /* ================================================================== */
  /*  ROBO DE LA LUZ — La Sombra apaga Quito y el Chulla decide actuar  */
  /* ================================================================== */
  class RoboLuzScene extends Phaser.Scene {
    constructor() { super('RoboLuz'); }

    init(data) {
      this.resultado = (data && data.resultado) || null;
      this.fromStory = !!(data && data.story);
    }

    create() {
      setupCamera(this);
      this.cameras.main.fadeIn(420, 4, 6, 14);
      this.add.rectangle(0, 0, W, H, 0x04060e).setOrigin(0).setDepth(0);
      Arte.ensureTextures(this);

      // Quito iluminado al cierre del concierto
      this.P = Arte.plazaGrande(this);
      this.cityState = { light: 0.90, dim: 0 };
      Arte.updatePlaza(this.P, 0.90, 0, 0);

      // Banda en la tarima + El Chulla
      this.banda = window.Banda ? new window.Banda(this, { depth: 2.4 }) : null;
      this.hero = new Heroe(this, 316, 404, { scale: 0.72, depth: 3.4 });
      this.hero.energy = 0.65;
      this.hero.beatPeriod = 0.8;

      // Velo nocturno que se cierra cuando roban la luz
      this.darkVeil = this.add.rectangle(0, 0, W, H, 0x02030a, 0).setOrigin(0).setDepth(2.8);

      // La Sombra: vórtice oscuro con estelas que absorben la luz (fuerza narrativa, sin combate)
      const sh = this.add.container(W / 2, -90).setDepth(4.2);
      const aura = this.add.circle(0, 0, 74, 0x120826, 0.55);
      const core = this.add.circle(0, 0, 44, 0x04020a, 0.96).setStrokeStyle(2, 0x5c3a8a, 0.7);
      const tendrils = this.add.graphics();
      tendrils.fillStyle(0x090414, 0.88);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        tendrils.fillTriangle(
          Math.cos(a) * 20, Math.sin(a) * 20,
          Math.cos(a + 0.35) * 66, Math.sin(a + 0.35) * 66,
          Math.cos(a - 0.25) * 52, Math.sin(a - 0.25) * 52
        );
      }
      const stolenOrb = this.add.circle(0, 0, 6, 0xffe08a, 0).setBlendMode('ADD');
      const stolenHalo = this.add.circle(0, 0, 22, 0xffb347, 0).setBlendMode('ADD');
      sh.add([aura, tendrils, core, stolenHalo, stolenOrb]);
      this.shadow = sh;
      this.tendrils = tendrils;
      this.stolenOrb = stolenOrb;
      this.stolenHalo = stolenHalo;

      this.caption = null;
      this.done = false;
      this.readyForAction = false;

      // Botón saltar siempre accesible
      const skip = UI.chip(this, W - 48, 26, 'SALTAR ▸', () => this.goNext(), { w: 78, h: 26, size: 11 });
      skip.g.setDepth(20); skip.t.setDepth(21); skip.z.setDepth(22);

      // Mantiene la pista de Vadim reproduciéndose mientras aparece el Chulla y el texto
      if (window.AudioSys._track && window.AudioSys._track.el) {
        window.AudioSys._track.el.loop = true;
      } else {
        const tr = window.AudioSys.play(LEVELS.vadim.file, { startAt: 22.9, fadeIn: 300 });
        if (tr && tr.el) tr.el.loop = true;
      }
      this.events.once('shutdown', () => window.AudioSys.stop(0));

      this.runSequence();

      this.input.keyboard.on('keydown-SPACE', () => { if (this.readyForAction) this.goNext(); });
      this.input.keyboard.on('keydown-ENTER', () => { if (this.readyForAction) this.goNext(); });
      this.input.keyboard.on('keydown-ESC', () => this.goNext());
    }

    showCap(text, color) {
      if (this.caption) {
        const old = this.caption;
        this.tweens.add({ targets: old, alpha: 0, duration: 280, onComplete: () => old.destroy() });
      }
      const t = this.add.text(W / 2, 102, text, {
        fontFamily: '"Trebuchet MS", sans-serif',
        fontSize: '14.5px',
        color: color || '#f2f6ff',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: 332 }
      }).setOrigin(0.5).setDepth(12).setAlpha(0);
      t.setStroke('#04060e', 5);
      this.caption = t;
      this.tweens.add({ targets: t, alpha: 1, y: 96, duration: 420, ease: 'Sine.easeOut' });
    }

    runSequence() {
      // 1. La Sombra desciende sobre el concierto (0.25 s)
      this.time.delayedCall(250, () => {
        window.AudioSys.whoosh();
        this.showCap('¡Una sombra cae sobre el concierto\ny se lleva la luz de Quito!');
        this.tweens.add({
          targets: this.shadow,
          y: 214,
          duration: 1050,
          ease: 'Cubic.easeOut'
        });
      });

      // 2. Arranca las chispas de luz de ventanas, faroles y tarima (1.05 s)
      this.time.delayedCall(1050, () => {
        this.cameras.main.shake(420, 0.004);
        this.tweens.add({
          targets: this.cityState,
          light: 0,
          dim: 1,
          duration: 1450,
          ease: 'Sine.easeInOut'
        });
        this.tweens.add({ targets: this.darkVeil, fillAlpha: 0.42, duration: 1350 });

        // 14 haces de luz robados que vuelan desde la ciudad hacia la Sombra
        for (let i = 0; i < 14; i++) {
          const sx = 34 + (i * 27) % (W - 68);
          const sy = 310 + ((i * 43) % 190);
          const orb = this.add.circle(sx, sy, 4.5, 0xffe08a, 0.95).setDepth(4.5).setBlendMode('ADD');
          this.tweens.add({
            targets: orb,
            x: W / 2,
            y: 214,
            scale: 0.35,
            alpha: 0.2,
            duration: 900 + (i % 4) * 140,
            delay: i * 55,
            ease: 'Cubic.easeIn',
            onComplete: () => orb.destroy()
          });
        }
        // la Sombra brilla con la luz robada
        this.tweens.add({ targets: this.stolenOrb, alpha: 0.95, scale: 3.1, duration: 1100, delay: 320 });
        this.tweens.add({ targets: this.stolenHalo, alpha: 0.55, scale: 2.3, duration: 1100, delay: 320 });
        if (this.hero) this.hero.hurt();
      });

      // 3. La Sombra huye hacia las cumbres llevándose la luz (2.75 s)
      this.time.delayedCall(2750, () => {
        window.AudioSys.whoosh();
        this.tweens.add({
          targets: this.shadow,
          x: W + 90,
          y: -90,
          scale: 0.65,
          duration: 1200,
          ease: 'Cubic.easeIn'
        });
      });

      // 4. Escena del Héroe: El Chulla da un paso al frente y se anima a ir a buscarla (4.1 s)
      this.time.delayedCall(4100, () => {
        if (this.banda && this.banda.root) {
          this.tweens.add({ targets: this.banda.root, alpha: 0.18, duration: 700 });
        }
        this.tweens.add({
          targets: this.hero.root,
          x: W / 2,
          y: 478,
          scaleX: 1.18,
          scaleY: 1.18,
          duration: 850,
          ease: 'Sine.easeOut'
        });
        this.hero.look(2);
      });

      // 5. Golpe de tambor lleno de determinación + chispa dorada (5.0 s)
      this.time.delayedCall(5000, () => {
        window.AudioSys.tambor(1, 0.95);
        window.AudioSys.light();
        this.hero.energy = 0.82;
        if (this.hero.tocar) this.hero.tocar(1, 1);
        this.hero.celebrate();

        const ring = this.add.circle(W / 2, 436, 14, 0xffd479, 0)
          .setStrokeStyle(3, 0xffe08a, 0.95).setDepth(5.2);
        this.tweens.add({
          targets: ring, scale: 6.5, alpha: 0, duration: 900, ease: 'Quad.easeOut',
          onComplete: () => ring.destroy()
        });
        const sp = this.add.particles(W / 2, 434, 'spark', {
          lifespan: 1100, speed: { min: 30, max: 110 }, angle: { min: 200, max: 340 },
          scale: { start: 0.75, end: 0 }, alpha: { start: 1, end: 0 },
          tint: [0xffe08a, 0xffb347, 0xffffff], quantity: 14, emitting: false
        }).setDepth(5.3);
        sp.explode(14);
        this.time.delayedCall(1200, () => sp.destroy());

        this.showCap('Pero el compás sigue vivo en tu tambor.\n¡El Último Chulla sale a buscar la luz!', '#ffe7b0');
      });

      // 6. Botones para iniciar el recorrido hacia Plaza Grande (nivel 2) o ver el mapa (5.75 s)
      this.time.delayedCall(5750, () => {
        this.readyForAction = true;
        const b1 = UI.button(this, W / 2, 514, 248, 44, 'IR A PLAZA GRANDE ▸', {
          color: 0xf2b33d, size: 14, onClick: () => this.goNext()
        }).setDepth(15).setAlpha(0);
        const b2 = UI.button(this, W / 2, 566, 150, 30, 'VER MAPA', {
          color: 0x9fb3d1, size: 11, onClick: () => this.goMap()
        }).setDepth(15).setAlpha(0);
        this.tweens.add({ targets: [b1, b2], alpha: 1, duration: 480 });
      });
    }

    goNext() {
      if (this.done) return;
      this.done = true;
      window.AudioSys.stop(380);
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        if (this.fromStory) this.scene.start('Mapa');
        else this.scene.start('Juego', { level: 'chulla' });
      });
    }

    goMap() {
      if (this.done) return;
      this.done = true;
      window.AudioSys.stop(320);
      this.cameras.main.fadeOut(350, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Mapa'));
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 0.05);
      const t = time / 1000;
      if (this.P) Arte.updatePlaza(this.P, this.cityState.light, t, 0);
      if (window.Paisaje && window.Paisaje.luz) window.Paisaje.luz(this.cityState.light);
      if (this.banda) {
        this.banda.setDim(this.cityState.dim);
        this.banda.update(dt, t, this.cityState.light * 0.5, this.cityState.light);
      }
      if (this.hero) this.hero.update(dt, t);
      if (this.tendrils) this.tendrils.rotation += dt * 1.8;
    }
  }

  window.ESCENAS = {
    Boot: BootScene, Menu: MenuScene, Mapa: MapScene,
    Config: ConfigScene, Creditos: CreditosScene,
    RoboLuz: RoboLuzScene, Transicion: TransicionScene, Final: FinalScene, LEVELS
  };
  window.NIVELES_CFG = LEVELS;
})();
