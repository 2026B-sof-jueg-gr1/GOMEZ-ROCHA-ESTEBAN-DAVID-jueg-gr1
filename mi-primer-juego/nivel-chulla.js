/* ==========================================================================
   NIVEL: EL CHULLA QUITEÑO
   Ataques alineados a la pista incluida en audio/ (primeros 30 segundos).
   ========================================================================== */
(function () {
  const DURATION = 30;

  // Tiempo del golpe y carril. Los tiempos siguen los acentos de la grabación,
  // incluidos los cambios de frase que no encajan en una cuadrícula uniforme.
  const HITS = [
    [1.14, 0], [1.83, 2], [2.50, 1], [2.93, 3],
    [3.62, 1], [4.40, 0], [4.71, 2], [5.38, 3],
    [6.17, 0], [6.50, 2], [6.93, 1], [7.73, 3],
    [8.24, 2], [8.94, 0], [9.62, 3], [10.05, 1],
    [10.73, 0], [11.41, 2], [11.83, 1], [12.51, 3],
    [13.18, 0], [13.60, 2], [14.05, 1], [14.53, 3],
    [14.95, 2], [15.39, 0], [15.86, 3], [16.32, 1],
    [16.76, 2], [17.21, 0], [17.65, 1], [18.10, 3],
    [18.55, 2], [19.00, 0], [19.43, 3], [19.89, 1],
    [20.33, 2], [20.79, 0], [21.23, 1], [21.69, 3],
    [22.12, 2], [22.58, 0], [23.01, 3], [23.47, 1],
    [23.90, 2], [24.36, 0], [24.80, 1], [25.26, 3],
    [25.69, 2], [26.15, 0], [26.59, 3], [27.05, 1],
    [27.48, 2], [27.94, 0], [28.37, 1], [28.71, 3],
    [29.05, 2], [29.40, 0], [29.72, 1]
  ];

  function buildMap() {
    return {
      times: HITS.map(hit => hit[0]),
      cols: HITS.map(hit => hit[1])
    };
  }

  window.NIVEL_CHULLA = {
    label: 'CHULLA',
    rhythm: true,
    story: {
      title: 'EL GUARDIÁN DEL COMPÁS',
      introduction: 'Una sombra quiere silenciar las calles de Quito.\nSolo la música puede devolverles su luz.',
      objective: 'Sigue el ritmo y reúne las notas.\nGuía al héroe hasta el final.',
      victory: 'Completa la canción para salvar la ciudad.',
      defeat: 'Si pierdes toda tu vida, la sombra apagará la música.'
    },
    hero: true,
    heroBeat: 0.455,
    map: buildMap(),
    externalAudio: true,
    musicFile: 'el-chulla-quiteno-grupo-tradicion-karaoke_VByYbZ2d.mp3',
    musicDuration: DURATION,
    songTitle: 'EL CHULLA QUITEÑO',
    songSub: '(Primeros 30 segundos)',
    tileH: 80,
    fall: 280,
    hitY: 510,
    praise: ['¡Chulla!', '¡Quiteño!', '¡Bacán!', '¡De una!'],
    tileColor: 0x24120d,
    tileStroke: 0xf59e0b,
    palette: [0x171329, 0x3b1f3a, 0x713f3f, 0xb4532a, 0xf59e0b]
  };
})();
