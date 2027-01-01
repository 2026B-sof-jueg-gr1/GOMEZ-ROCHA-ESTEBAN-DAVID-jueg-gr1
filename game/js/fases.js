/* ==========================================================================
   FASES DEL CAPÍTULO 1 — Coreografía de 5 ritmos escalada a 72 s
   --------------------------------------------------------------------------
   Traduce la arquitectura de diseño del Primer Capítulo (referencia de 5 min:
   0-30 s · 30-60 s · 1-3 min · 3-4 min · 5+ min -> 10 % · 20 % · 60 % · 80 % · 100 %)
   a los 72.0 s reales de «El Chulla Quiteño» (Plaza Grande), sin alargar la
   grabación ni editar los archivos generados (js/niveles.js, js/drums.js).
   ========================================================================== */
(function () {
  'use strict';

  const TABLAS = {
    chulla: [
      {
        id: 1,
        key: 'seguro',
        name: 'Espacio seguro',
        zone: 'Plaza a oscuras',
        emotion: 'Curiosidad',
        reward: 'Notas guía',
        t0: 0.0,
        t1: 7.2
      },
      {
        id: 2,
        key: 'interaccion',
        name: 'Interacción',
        zone: 'Portales coloniales',
        emotion: 'Confianza',
        reward: 'Primera victoria',
        t0: 7.2,
        t1: 14.4
      },
      {
        id: 3,
        key: 'conflicto',
        name: 'Conflicto',
        zone: 'Apagón en la plaza',
        emotion: 'Tensión',
        reward: 'Farol del cabildo',
        t0: 14.4,
        t1: 43.2
      },
      {
        id: 4,
        key: 'respiro',
        name: 'Respiro',
        zone: 'Mirador de cúpulas',
        emotion: 'Alivio',
        reward: 'Vista de la meta',
        t0: 43.2,
        t1: 57.6
      },
      {
        id: 5,
        key: 'climax',
        name: 'Mini-clímax',
        zone: 'Catedral encendida',
        emotion: 'Euforia',
        reward: 'Fragmento de luz',
        t0: 57.6,
        t1: 72.0
      }
    ]
  };

  const Fases = {
    TABLAS,

    /** Lista de fases del nivel ([] si el nivel no usa coreografía de Cap. 1). */
    tabla(levelId) {
      return TABLAS[levelId] || [];
    },

    /** Fase activa en el segundo `t` (o null si el nivel no tiene tabla). */
    actual(levelId, t) {
      const list = TABLAS[levelId];
      if (!list || !list.length) return null;
      const clamped = Math.max(0, t || 0);
      for (let i = 0; i < list.length; i++) {
        if (clamped < list[i].t1 || i === list.length - 1) return list[i];
      }
      return list[list.length - 1];
    }
  };

  window.Fases = Fases;
})();
