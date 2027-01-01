/* ==========================================================================
   INTRO JUGABLE (VADIM) — Ataques reales medidos en el stem de bajo
   --------------------------------------------------------------------------
   Medido con Web Audio en tools/analizar_bajo.html sobre:
     mezcla : audio/vadim_makes_sound-atlas-ecuador-596167.mp3 (134.59 s)
     bajo   : audio/audio [bass] - vadim.mp3                   (75.0 BPM, pulso 0.80 s)

   Se usa únicamente la ventana 2.60 s -> 12.60 s (10.0 s):
     0.0 - 1.5 s : apagón súbito de Quito mientras cae el primer pulso de bajo
     1.6 - 9.4 s : 11 golpes graves en los carriles D (0) y F (1) que devuelven
                   chispas a las ventanas sin castigo por fallo
   ========================================================================== */
window.INTRO_VADIM = {
  file: 'audio/vadim_makes_sound-atlas-ecuador-596167.mp3',
  bpm: 75.0,
  beatSec: 0.80,
  startAt: 2.60,
  endAt: 12.60,
  duration: 10.0,
  notes: [
    { t: 1.642, tAbs: 4.242, c: 0, s: 1.50 },
    { t: 2.053, tAbs: 4.653, c: 1, s: 0.96 },
    { t: 2.499, tAbs: 5.099, c: 0, s: 0.81 },
    { t: 2.872, tAbs: 5.472, c: 1, s: 1.05 },
    { t: 3.251, tAbs: 5.851, c: 0, s: 0.72 },
    { t: 4.050, tAbs: 6.650, c: 1, s: 0.74 },
    { t: 5.283, tAbs: 7.883, c: 0, s: 1.03 },
    { t: 5.704, tAbs: 8.304, c: 1, s: 1.04 },
    { t: 6.060, tAbs: 8.660, c: 0, s: 1.34 },
    { t: 7.302, tAbs: 9.902, c: 1, s: 0.83 },
    { t: 9.332, tAbs: 11.932, c: 0, s: 0.84 }
  ]
};
