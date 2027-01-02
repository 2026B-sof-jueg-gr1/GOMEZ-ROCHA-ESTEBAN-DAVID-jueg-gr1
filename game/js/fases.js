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
    vadim: [
      {
        id: 1,
        key: 'seguro',
        name: 'El Concierto',
        zone: 'Tarima encendida',
        emotion: 'Alegría',
        reward: 'Primer pulso',
        t0: 0.0,
        t1: 5.0,
        minGap: 0,
        targetDensity: 0.8,
        lanes: [0, 1],
        kisho: 'introduccion',
        safeFail: true
      },
      {
        id: 2,
        key: 'interaccion',
        name: 'La Banda',
        zone: 'Compás compartido',
        emotion: 'Confianza',
        reward: 'Primera victoria',
        t0: 5.0,
        t1: 10.0,
        minGap: 0,
        targetDensity: 1.4,
        lanes: [0, 1, 2],
        kisho: 'desarrollo',
        safeFail: true
      },
      {
        id: 3,
        key: 'enganche',
        name: 'Enganche',
        zone: 'Clímax festivo',
        emotion: 'Euforia',
        reward: 'Antes del apagón',
        t0: 10.0,
        t1: 15.3,
        minGap: 0,
        targetDensity: 1.2,
        lanes: [0, 1, 2],
        kisho: 'cierre',
        safeFail: true
      }
    ],
    chulla: [
      {
        id: 1,
        key: 'seguro',
        name: 'Espacio seguro',
        zone: 'Plaza a oscuras',
        emotion: 'Curiosidad',
        reward: 'Notas guía',
        t0: 0.0,
        t1: 7.2,
        minGap: 0.68,
        targetDensity: 0.85,
        lanes: [0, 1],
        kisho: 'introduccion',
        safeFail: true
      },
      {
        id: 2,
        key: 'interaccion',
        name: 'Interacción',
        zone: 'Portales coloniales',
        emotion: 'Confianza',
        reward: 'Primera victoria',
        t0: 7.2,
        t1: 14.4,
        minGap: 0.40,
        targetDensity: 1.45,
        lanes: [0, 1, 2],
        kisho: 'desarrollo',
        safeFail: true,
        safeMarginEnd: 1.05
      },
      {
        id: 3,
        key: 'conflicto',
        name: 'Conflicto',
        zone: 'Apagón en la plaza',
        emotion: 'Tensión',
        reward: 'Farol del cabildo',
        t0: 14.4,
        t1: 43.2,
        minGap: 0,
        targetDensity: 2.0,
        lanes: [0, 1, 2, 3],
        kisho: 'giro',
        allowOffbeat: true
      },
      {
        id: 4,
        key: 'respiro',
        name: 'Respiro',
        zone: 'Mirador de cúpulas',
        emotion: 'Alivio',
        reward: 'Vista de la meta',
        t0: 43.2,
        t1: 57.6,
        minGap: 0.78,
        targetDensity: 1.0,
        lanes: [0, 1, 2, 3],
        kisho: 'respiro'
      },
      {
        id: 5,
        key: 'climax',
        name: 'Mini-clímax',
        zone: 'Catedral encendida',
        emotion: 'Euforia',
        reward: 'Fragmento de luz',
        t0: 57.6,
        t1: 72.0,
        minGap: 0,
        targetDensity: 2.0,
        lanes: [0, 1, 2, 3],
        kisho: 'cierre',
        allowOffbeat: true
      }
    ]
  };

  const LLAVES = {
    chulla: [
      { id: 1, closePhase: 2, phases: [1, 2], minAcc: 0.50, name: 'Farol de Portales' },
      { id: 2, closePhase: 3, phases: [3],    minAcc: 0.50, name: 'Farol del Cabildo' },
      { id: 3, closePhase: 5, phases: [5],    minAcc: 0.55, name: 'Farol de Catedral' }
    ]
  };

  const Fases = {
    TABLAS,
    LLAVES,

    /** Lista de fases del nivel ([] si el nivel no usa coreografía de Cap. 1). */
    tabla(levelId) {
      return TABLAS[levelId] || [];
    },

    /** Faroles-llave de validación orgánica por fase ([] si no aplica). */
    llaves(levelId) {
      return LLAVES[levelId] || [];
    },

    /** Modo Cajas Grises (?blockout=1): valida el ritmo puro sin decoración. */
    isBlockout() {
      if (typeof window === 'undefined' || !window.location) return false;
      return /[?&]blockout=1\b/.test(window.location.search || '');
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
    },

    /**
     * Moldea la densidad en ondas (Curva de Flujo) sobre notas ya ancladas a la
     * batería real: conserva intacto `n.t` y `n.drum`, priorizando los golpes de
     * batería más marcados en las fases de aprendizaje (F1-F2) y respiro (F4).
     */
    moldearCurva(levelId, notes) {
      const list = TABLAS[levelId];
      if (!list || !list.length) return notes;
      const out = [];
      for (let p = 0; p < list.length; p++) {
        const ph = list[p];
        const hi = ph.t1 - (ph.safeMarginEnd || 0);
        const seg = notes.filter(n =>
          n.t >= ph.t0 && (p === list.length - 1 ? n.t <= ph.t1 + 0.5 : n.t < hi)
        );
        const mg = ph.minGap || 0;
        const kept = [];
        for (let i = 0; i < seg.length; i++) {
          const n = seg[i];
          n.phaseId = ph.id;
          const peso = (n.drum ? n.drum.s : 0.5) + 0.25 * Math.min(1.5, n.strength || 1);
          n._peso = peso;
          if (!mg || !kept.length || n.t - kept[kept.length - 1].t >= mg) {
            kept.push(n);
          } else if (peso > kept[kept.length - 1]._peso + 0.04) {
            if (kept.length < 2 || n.t - kept[kept.length - 2].t >= mg) {
              kept[kept.length - 1] = n;
            }
          }
        }
        for (let k = 0; k < kept.length; k++) out.push(kept[k]);
      }

      // Una novedad a la vez + Kishōtenketsu:
      // F1 usa D/F (0,1), F2 incorpora J (2), F3 abre K (3) + giro de contratiempos.
      const seenLane = [false, false, false, false];
      let prevCol = -1;
      for (let idx = 0; idx < out.length; idx++) {
        const n = out[idx];
        const ph = list[(n.phaseId || 1) - 1] || list[0];
        const allowed = ph.lanes || [0, 1, 2, 3];
        if (allowed.indexOf(n.c) === -1) {
          // lleva la nota al carril permitido más cercano evitando repetir el anterior
          let cand = allowed[allowed.length - 1];
          if (cand === prevCol && allowed.length > 1) cand = allowed[allowed.length - 2];
          n.c = cand;
        } else if (ph.id <= 2 && n.c === prevCol && allowed.length > 1) {
          // en aprendizaje inicial alterna dedos para lectura limpia
          for (let a = 0; a < allowed.length; a++) {
            if (allowed[a] !== prevCol) { n.c = allowed[a]; break; }
          }
        }
        if (!seenLane[n.c]) {
          seenLane[n.c] = true;
          n.firstOfLane = true;
        }
        if (levelId === 'vadim' && n.hold) {
          // las sostenidas del nivel 1 son indulgentes (enganche sin castigo)
          n.powerTaste = true;
        }
        const dtPrev = idx > 0 ? (n.t - out[idx - 1].t) : 9;
        n.offbeat = !!(ph.allowOffbeat && dtPrev < 0.34);
        n.idx = idx;
        prevCol = n.c;
      }

      // Sabor del poder: en el Mini-clímax (F5) de Plaza Grande convierte una nota
      // con aire suficiente (>= 0.82 s antes de la siguiente) en sostenida breve.
      for (let idx = 0; idx < out.length - 1; idx++) {
        const n = out[idx];
        if (n.phaseId === 5 && !n.hold) {
          const gapNext = out[idx + 1].t - n.t;
          if (gapNext >= 0.82) {
            n.hold = true;
            n.end = +(n.t + Math.min(0.64, gapNext - 0.24)).toFixed(3);
            n.powerTaste = true;
            break;
          }
        }
      }
      return out;
    }
  };

  window.Fases = Fases;
})();
