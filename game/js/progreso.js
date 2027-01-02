/* ==========================================================================
   PROGRESO Y UI COMPARTIDA
   - Progreso: LocalStorage (desbloqueo de nivel 2, mejores marcas, ajustes).
   - Kit de UI: botones con estilo del juego, tipografías, paneles y textos
     de ayuda reutilizados por todas las escenas.
   ========================================================================== */
(function () {
  'use strict';

  const KEY = 'elultimochulla.v1';

  const DEFAULT = {
    unlocked: { vadim: true, chulla: false, jilguerito: false },
    best: {},          // mejor puntuacion por nivel
    bestLight: {},     // mejor % de luz por nivel
    completed: {},     // nivel completado al menos una vez
    fragments: 0,      // fragmentos de luz (0-2)
    seenIntro: false,
    muted: false,
    musicVol: 0.85,
    quality: 'alto'    // alto | medio
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  let state = clone(DEFAULT);

  const Progreso = {
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const p = JSON.parse(raw);
          state = Object.assign(clone(DEFAULT), p);
          state.unlocked = Object.assign(clone(DEFAULT.unlocked), p.unlocked || {});
        }
      } catch (e) { state = clone(DEFAULT); }
      if (window.AudioSys) {
        window.AudioSys.muted = !!state.muted;
        window.AudioSys.musicVolume = typeof state.musicVol === 'number' ? state.musicVol : 0.85;
      }
      return state;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* modo privado */ }
    },
    get(k) { return state[k]; },
    set(k, v) { state[k] = v; this.save(); },
    data() { return state; },

    completeLevel(level, res) {
      const prev = state.best[level] || 0;
      const isRecord = res.score > prev;
      if (isRecord) state.best[level] = res.score;
      state.bestLight[level] = Math.max(state.bestLight[level] || 0, res.light);
      if (res.won) {
        state.completed[level] = true;
        const total = (state.completed.chulla ? 1 : 0) + (state.completed.jilguerito ? 1 : 0);
        state.fragments = total;
        // recorrido: vadim (El Concierto) -> chulla (Plaza Grande) -> jilguerito (Quito Andino)
        if (level === 'vadim') state.unlocked.chulla = true;
        if (level === 'chulla') state.unlocked.jilguerito = true;
      }
      this.save();
      return isRecord;
    },
    reset() {
      state = clone(DEFAULT);
      this.save();
    }
  };

  /* ------------------------------------------------------------------ */
  /*  Kit de UI                                                          */
  /* ------------------------------------------------------------------ */
  const UI = {
    fontHead: '"Trebuchet MS", "Segoe UI", sans-serif',
    fontBody: '"Segoe UI", "Trebuchet MS", sans-serif',

    title(scene, x, y, text, size, color) {
      return scene.add.text(x, y, text, {
        fontFamily: UI.fontHead,
        fontSize: (size || 30) + 'px',
        color: color || '#ffe7b0',
        fontStyle: 'bold',
        align: 'center'
      }).setOrigin(0.5);
    },

    body(scene, x, y, text, size, color) {
      return scene.add.text(x, y, text, {
        fontFamily: UI.fontBody,
        fontSize: (size || 14) + 'px',
        color: color || '#d9e2f2',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: 330 }
      }).setOrigin(0.5);
    },

    /** Botón principal. Devuelve el contenedor (ya interactivo). */
    button(scene, x, y, w, h, label, opts) {
      opts = opts || {};
      const c = scene.add.container(x, y);
      const g = scene.add.graphics();
      const fill = opts.color || 0xf2b33d;
      const dark = opts.dark || 0x1a2240;

      const draw = (hover, press) => {
        g.clear();
        const yy = press ? 2 : 0;
        // borde luminoso
        g.fillStyle(opts.glow || fill, hover ? 0.22 : 0.10);
        g.fillRoundedRect(-w / 2 - 4, -h / 2 - 4 + yy, w + 8, h + 8, 14);
        // cuerpo
        g.fillStyle(dark, 0.96);
        g.fillRoundedRect(-w / 2, -h / 2 + yy, w, h, 11);
        g.lineStyle(2, fill, hover ? 1 : 0.7);
        g.strokeRoundedRect(-w / 2, -h / 2 + yy, w, h, 11);
        // brillo superior
        g.fillStyle(0xffffff, hover ? 0.10 : 0.05);
        g.fillRoundedRect(-w / 2 + 3, -h / 2 + 3 + yy, w - 6, h / 2 - 4, 8);
      };
      draw(false, false);

      const txt = scene.add.text(0, 0, label, {
        fontFamily: UI.fontHead,
        fontSize: (opts.size || 17) + 'px',
        color: opts.textColor || '#fff3dc',
        fontStyle: 'bold',
        align: 'center'
      }).setOrigin(0.5);

      c.add([g, txt]);
      const zone = scene.add.zone(0, 0, w + 10, h + 10).setInteractive({ useHandCursor: true });
      c.add(zone);

      zone.on('pointerover', () => { draw(true, false); if (opts.onHover) opts.onHover(); });
      zone.on('pointerout', () => draw(false, false));
      zone.on('pointerdown', () => {
        draw(true, true);
        window.AudioSys && window.AudioSys.click();
        if (opts.onClick) opts.onClick();
      });
      zone.on('pointerup', () => draw(true, false));

      c.setLabel = (t) => txt.setText(t);
      c.setEnabled = (en) => {
        txt.setAlpha(en ? 1 : 0.4);
        if (en) zone.setInteractive({ useHandCursor: true });
        else zone.disableInteractive();
      };
      return c;
    },

    /** Panel oscuro con borde dorado, para cajas de diálogo/resultados. */
    panel(scene, x, y, w, h, color) {
      const g = scene.add.graphics();
      g.fillStyle(0x0a1024, 0.92);
      g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 18);
      g.lineStyle(2, color || 0xf2b33d, 0.75);
      g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 18);
      g.lineStyle(1, 0xffffff, 0.08);
      g.strokeRoundedRect(x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, 15);
      return g;
    },

    /** Tejido andino decorativo (franja de triángulos). */
    textile(scene, x, y, w, h) {
      const colors = [0xd62828, 0xf2b33d, 0x2b4bb5, 0x1f9e7a];
      const g = scene.add.graphics();
      const n = Math.floor(w / h);
      for (let i = 0; i < n; i++) {
        g.fillStyle(colors[i % 4], 0.9);
        g.fillTriangle(x + i * h, y + h, x + i * h + h / 2, y, x + i * h + h, y + h);
      }
      return g;
    },

    /** Cruz andina (chakana) simple. */
    chakana(scene, x, y, u, color, alpha) {
      const g = scene.add.graphics();
      g.fillStyle(color, alpha == null ? 1 : alpha);
      g.fillRect(x - u, y - 3 * u, 2 * u, 6 * u);
      g.fillRect(x - 3 * u, y - u, 6 * u, 2 * u);
      g.fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u);
      return g;
    },

    /** Accesorio de esquina: botón pequeño con icono de texto. */
    chip(scene, x, y, label, onClick, opts) {
      opts = opts || {};
      const w = opts.w || 38, h = opts.h || 30;
      const g = scene.add.graphics();
      g.fillStyle(0x0a1024, 0.8);
      g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
      g.lineStyle(1.5, 0xffffff, 0.35);
      g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
      const t = scene.add.text(x, y, label, {
        fontFamily: UI.fontHead, fontSize: (opts.size || 14) + 'px',
        color: '#ffe7b0', fontStyle: 'bold'
      }).setOrigin(0.5);
      const z = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => {
        window.AudioSys && window.AudioSys.click();
        if (onClick) onClick();
      });
      return { g, t, z, setLabel: (s) => t.setText(s) };
    }
  };

  window.Progreso = Progreso;
  window.UI = UI;
})();
