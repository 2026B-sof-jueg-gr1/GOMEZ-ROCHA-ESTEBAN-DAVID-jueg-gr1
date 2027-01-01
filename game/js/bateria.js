/* ==========================================================================
   BATERÍA — sensibilidad del juego basada en los stems de drums de cada nivel.
   --------------------------------------------------------------------------
   Datos: window.DRUMS (js/drums.js, generado por tools/drums_onsets.py).
   Cada golpe: [t, tipo, fuerza]  tipo 0 = bombo, 1 = caja, 2 = hat.

   Qué hace:
     1. anclar()   Mueve cada nota al instante exacto del golpe de batería más
                   cercano (hasta ±SNAP s). Así "acertar" = caer sobre el golpe
                   que se oye, no sobre una aproximación de la mezcla completa.
     2. ventanas() Ventanas de precisión por nota. Los golpes suaves (hat,
                   fantasmas) son más difíciles de oír: ventana algo más amplia.
                   Los acentos fuertes (bombo / caja) conservan la ventana base.
     3. cercano()  Golpe de batería más próximo a un instante (para el sonido
                   y el efecto al presionar una tecla).

   Todo es ajustable con las constantes de abajo.
   ========================================================================== */
(function () {
  'use strict';

  const SNAP = 0.075;            // s: distancia máxima para anclar una nota a un golpe
  const BASE = { perfect: 0.055, good: 0.11, ok: 0.175 };
  const SOFT_EXTRA = 0.15;       // hasta +15 % de ventana en golpes muy suaves
  const MISS_PAD = 1.1;          // la tecla "engancha" hasta ok * 1.1

  /** Índice del primer golpe con t >= x (búsqueda binaria). */
  function lowerBound(hits, x) {
    let lo = 0, hi = hits.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (hits[mid][0] < x) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  const Bateria = {
    BASE, SNAP,

    /** Golpes de un nivel ([] si no hay datos). */
    hits(levelId) {
      const d = window.DRUMS && window.DRUMS[levelId];
      return d ? d.hits : [];
    },

    /** Golpe más cercano a t dentro de ±tol; devuelve {t,k,s} o null. */
    cercano(hits, t, tol) {
      if (!hits.length) return null;
      const i = lowerBound(hits, t);
      let best = null, bd = tol;
      for (let j = Math.max(0, i - 2); j < Math.min(hits.length, i + 2); j++) {
        const d = Math.abs(hits[j][0] - t);
        if (d <= bd) { bd = d; best = hits[j]; }
      }
      return best ? { t: best[0], k: best[1], s: best[2] } : null;
    },

    /**
     * Ancla las notas a los golpes de batería. Modifica `notes` (n.t, n.end) y
     * devuelve cuántas se anclaron. Cada golpe se usa una sola vez. A igualdad
     * de distancia gana el golpe más fuerte.
     */
    anclar(notes, hits) {
      if (!hits.length) return 0;
      const usados = new Set();
      let n = 0;
      for (const note of notes) {
        const i = lowerBound(hits, note.t - SNAP);
        let best = -1, bs = Infinity;
        for (let j = i; j < hits.length && hits[j][0] <= note.t + SNAP; j++) {
          if (usados.has(j)) continue;
          const sc = Math.abs(hits[j][0] - note.t) / SNAP - 0.35 * hits[j][2];
          if (sc < bs) { bs = sc; best = j; }
        }
        if (best >= 0) {
          usados.add(best);
          const h = hits[best];
          const dur = note.end - note.t;
          note.t = h[0];
          note.end = note.t + dur;
          note.drum = { t: h[0], k: h[1], s: h[2] };
          n++;
        }
      }
      notes.sort((a, b) => a.t - b.t);
      notes.forEach((x, i) => { x.idx = i; });
      return n;
    },

    /** Ventanas (s) de una nota según el golpe de batería al que está anclada. */
    ventanas(drum) {
      const f = drum ? 1 + SOFT_EXTRA * (1 - Math.min(1, drum.s)) : 1;
      const w = { perfect: BASE.perfect * f, good: BASE.good * f, ok: BASE.ok * f };
      w.miss = w.ok * MISS_PAD;
      return w;
    }
  };

  window.Bateria = Bateria;
})();
