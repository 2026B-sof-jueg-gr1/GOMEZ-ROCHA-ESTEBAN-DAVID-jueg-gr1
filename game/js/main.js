/* ==========================================================================
   ARRANQUE — configuración de Phaser y registro de escenas.
   ========================================================================== */
(function () {
  'use strict';

  const W = 400, H = 600;

  // factor de dibujo según la densidad de pantalla (2x mínimo, 3x máximo)
  const SCALE = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)));
  window.PAL_S = SCALE;

  // Todo texto se rasteriza a la resolución alta
  const _addText = Phaser.GameObjects.GameObjectFactory.prototype.text;
  Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, text, style) {
    return _addText.call(this, x, y, text, Object.assign({ resolution: SCALE }, style));
  };

  // progreso guardado antes de crear cualquier escena
  window.Progreso.load();
  window.AudioSys.init();
  window.AudioSys.setMuted(!!window.Progreso.get('muted'));
  window.AudioSys.setMusicVolume(
    typeof window.Progreso.get('musicVol') === 'number' ? window.Progreso.get('musicVol') : 0.85
  );

  const config = {
    type: Phaser.AUTO,
    width: W * SCALE,
    height: H * SCALE,
    parent: 'game',
    // lienzo transparente: el fondo de las teclas lo dibuja js/paisaje.js detrás
    // (cuando no hay nivel en juego ese fondo es el mismo #050812 de antes)
    transparent: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      roundPixels: false,
      powerPreference: 'high-performance'
    },
    scene: [
      window.ESCENAS.Boot,
      window.ESCENAS.Menu,
      window.ESCENAS.Mapa,
      window.GameScene,
      window.ESCENAS.RoboLuz,
      window.ESCENAS.Config,
      window.ESCENAS.Creditos,
      window.ESCENAS.Transicion,
      window.ESCENAS.Final
    ]
  };

  window.game = new Phaser.Game(config);
})();
