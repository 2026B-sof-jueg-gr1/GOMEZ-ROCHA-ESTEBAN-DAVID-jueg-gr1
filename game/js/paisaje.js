/* ==========================================================================
   PAISAJE — las barras laterales del juego.
   --------------------------------------------------------------------------
   El juego es un lienzo vertical (400×600) centrado en la página; a los lados
   queda espacio. Aquí se dibuja un paisaje por nivel, ilustrado en SVG:

     chulla      Quito: Basílica del Voto Nacional (izq.) y la Virgen del
                 Panecillo con el Cotopaxi y el Teleférico (der.)
     jilguerito  Cayambe: el volcán con el sol naciendo y jilgueros andinos
                 (izq.) · Inti Raymi, danzante, bizcochos y queso de hoja (der.)

   Tema: recuperar la luz. El paisaje empieza a oscuras y se enciende con el
   progreso de luz de la partida (0 → 1): se disipa la noche, se apagan las
   estrellas, se encienden ventanas y faroles y, en Cayambe, sale el sol.

   API:  Paisaje.nivel('chulla' | 'jilguerito')   elige el paisaje
         Paisaje.luz(0..1)                        enciende el paisaje
         Paisaje.reposo()                         paisaje de menús (Quito, tenue)
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------ utilidades ------------------------------ */
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const n1 = v => +v.toFixed(1);
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Cómo responde cada capa a la luz l (0 oscuro … 1 encendido). */
  const EST = {
    noche:     l => ({ opacity: +(0.82 * Math.pow(1 - l, 1.15)).toFixed(3) }),
    silueta:   l => ({ opacity: +clamp(0.78 - l * 0.85, 0.14, 0.78).toFixed(3) }),
    alba:      l => ({ opacity: +(0.5 * l).toFixed(3) }),
    estrellas: l => ({ opacity: +clamp(1 - l * 1.7, 0, 1).toFixed(3) }),
    luces:     l => ({ opacity: +clamp((l - 0.08) * 1.9, 0, 1).toFixed(3) }),
    luces2:    l => ({ opacity: +clamp((l - 0.4) * 2.2, 0, 1).toFixed(3) }),
    inti:      l => ({ opacity: +(0.4 + 0.6 * l).toFixed(3) }),
    // ánimo de los personajes: triste (m1) -> normal (m2) -> feliz (m3), según la luz
    m1:        l => ({ opacity: +(l <= 0.28 ? 1 : l >= 0.36 ? 0 : (0.36 - l) / 0.08).toFixed(3) }),
    m2:        l => ({ opacity: +(l < 0.28 ? 0 : l < 0.36 ? (l - 0.28) / 0.08 : l < 0.64 ? 1 : l < 0.72 ? (0.72 - l) / 0.08 : 0).toFixed(3) }),
    m3:        l => ({ opacity: +(l < 0.64 ? 0 : l >= 0.72 ? 1 : (l - 0.64) / 0.08).toFixed(3) }),
    sol:       l => ({ opacity: +clamp(0.3 + l, 0, 1).toFixed(3), tr: 'translate(0 ' + n1((1 - l) * 200) + ')' })
  };

  /** <g> con la respuesta a la luz ya aplicada (se actualiza luego en el DOM). */
  function G(k, l, inner, extra) {
    const e = EST[k](l);
    return '<g data-k="' + k + '" opacity="' + e.opacity + '"' + (e.tr ? ' transform="' + e.tr + '"' : '') +
      (extra || '') + '>' + inner + '</g>';
  }
  const R = (x, y, w, h, fill, ex) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (ex || '') + '/>';
  const P = (d, fill, ex) => '<path d="' + d + '" fill="' + fill + '"' + (ex || '') + '/>';
  const C = (x, y, r, fill, ex) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (ex || '') + '/>';
  const E = (x, y, rx, ry, fill, ex) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (ex || '') + '/>';
  const T = (pts, fill, ex) => '<polygon points="' + pts + '" fill="' + fill + '"' + (ex || '') + '/>';
  const L = (d, stroke, w, ex) => '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round"' + (ex || '') + '/>';

  function stars(r, n, maxY) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = n1(r() * 400), y = n1(r() * maxY), rad = n1(0.6 + r() * 1.3);
      s += C(x, y, rad, '#fff', ' opacity="' + n1(0.45 + r() * 0.55) + '"' + (i % 4 === 0 ? ' class="tw" style="animation-delay:' + n1(r() * 3) + 's"' : ''));
    }
    return s;
  }

  function defs(p, cielo) {
    return '<defs>' +
      '<linearGradient id="' + p + 'sky" x1="0" y1="0" x2="0" y2="1">' +
        cielo.map((c, i) => '<stop offset="' + c[0] + '" stop-color="' + c[1] + '"/>').join('') +
      '</linearGradient>' +
      '<radialGradient id="' + p + 'glow"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + p + 'lamp"><stop offset="0" stop-color="#ffe29a" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc766" stop-opacity=".35"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + p + 'sun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffd25a"/><stop offset="1" stop-color="#ff9a3c"/></radialGradient>' +
      '<linearGradient id="' + p + 'warm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb35a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></linearGradient>' +
    '</defs>';
  }

  /** Cierra el panel: bruma cálida (alba) + noche + silueta lunar + luces + detalles micro/meso. */
  function cierre(p, l, luces, luces2, silueta, extraPost) {
    return G('alba', l, R(0, 380, 400, 420, 'url(#' + p + 'warm)')) +
      G('noche', l, R(0, 0, 400, 800, '#040716')) +
      (silueta ? G('silueta', l, silueta) : '') +
      G('luces', l, luces) +
      G('luces2', l, luces2 || '') +
      (extraPost || '');
  }

  /* ---------------------------- jilguero andino ---------------------------- */
  /* mood: 1 triste (cabeza gacha, ojo cerrado, lágrima, colores apagados)
           2 normal  ·  3 feliz (canta, alas arriba, mejillas rosadas)        */
  function jilguero(x, y, s, dir, mood, extra) {
    const tri = mood === 1, fel = mood === 3;
    const body = tri ? '#c9b25a' : '#ffd23f', belly = tri ? '#d9ca8b' : '#ffe680';
    let head = C(10, -6, 6.5, body) + P('M3.8 -7 Q5 -14.5 12 -12.8 Q16.6 -11.4 16.5 -7 Q12 -9.8 3.8 -7Z', '#1c1c24');
    if (tri) {
      head += L('M10.4 -6.2 Q12.8 -3.4 15.2 -6.2', '#111', 1.4) + E(14.8, -1.4, 1.2, 2, '#7fd6ff') + C(14.4, -2.2, 0.5, '#fff', ' opacity=".85"') +
        P('M15.8 -3.2 L21.4 -0.4 L15.2 -1.6Z', '#b9855a');
    } else if (fel) {
      head += L('M10.4 -5 Q12.8 -8.6 15.2 -5', '#111', 1.5) + C(11.6, -2.4, 2.1, '#ff8f7a', ' opacity=".65"') +
        P('M16 -6.6 L23.5 -9.6 L16.6 -5.2Z', '#c9885a') + P('M16.2 -4.6 L22.4 -1.6 L16 -3.2Z', '#b37548') + P('M16.8 -4.4 L20 -3 L16.6 -3.6Z', '#e8737a');
    } else {
      head += C(12.6, -6, 1.4, '#fff') + C(13, -6, 0.75, '#111') + P('M16 -6.6 L23 -4.6 L16 -3.2Z', '#c9885a');
    }
    const hdr = tri ? '<g transform="translate(-1 4) rotate(16 4 -1)">' : '<g>';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + n1(dir * s) + ' ' + s + ')"' + (extra || '') + '>' +
      P(tri ? 'M-10 3 L-24 14 L-20 17 L-8 9Z' : 'M-10 2 L-25 9 L-22 13 L-8 7Z', '#1c1c24') +
      E(0, 0, 12, 8, body) + E(2, 3, 8, 4.5, belly) +
      P(fel ? 'M-9 -3 Q-4 -17 9 -9 Q3 3 -9 4Z' : tri ? 'M-9 0 Q0 -4 10 3 Q2 9 -9 6Z' : 'M-9 -2 Q0 -9 10 -1 Q2 6 -9 4Z', '#23232e') +
      L(fel ? 'M-3 -8 Q2 -11 6 -7' : 'M-3 -3.6 Q2 -5 7 -1.4', body, 1.7) +
      hdr + head + '</g>' +
      L('M-2 7 V14 M3 7 V14', '#6b4a2f', 1.5) +
    '</g>';
  }
  function nota(x, y, s, col) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      E(0, 0, 3.2, 2.4, col, ' transform="rotate(-20)"') + L('M2.6 -1 V-11 Q6 -9 6 -6', col, 1.3) + '</g>';
  }

  /* ======================================================================== */
  /*  QUITO · izquierda — Basílica del Voto Nacional                          */
  /* ======================================================================== */
  function quitoIzq(l) {
    const p = 'ql', r = rng(11);
    let s = defs(p, [[0, '#16225a'], [0.35, '#4b3f87'], [0.62, '#b5668a'], [0.8, '#f0985a'], [1, '#f7c47f']]);
    let luz = '', luz2 = '';
    s += R(0, 0, 400, 800, 'url(#' + p + 'sky)');
    s += G('estrellas', l, stars(r, 46, 420));
    s += C(210, 560, 230, 'url(#' + p + 'glow)', ' opacity=".5"');
    // Pichincha
    s += P('M-10 650 L40 600 L90 566 L130 524 L170 494 L206 458 L236 474 L272 506 L312 546 L352 580 L410 616 L410 730 L-10 730Z', '#4e4c8c');
    s += P('M206 458 L236 474 L272 506 L312 546 L352 580 L410 616 L410 730 L300 730 L262 560Z', '#3c3a76', ' opacity=".75"');
    s += P('M130 524 L170 494 L206 458 L190 520 L150 600 L110 700 L-10 730 L-10 650 L40 600 L90 566Z', '#6a66a8', ' opacity=".45"');
    // casitas de la ladera
    const pal = ['#d8b48a', '#c9826b', '#e6d3a3', '#b86a5a', '#d9c3a0'];
    for (let x = -6; x < 410; x += 15) {
      const h = 9 + Math.floor(r() * 10), y = 724 - h, c = pal[Math.floor(r() * pal.length)];
      s += R(x, y, 13, h, c) + T((x - 1) + ',' + y + ' ' + (x + 6.5) + ',' + (y - 5) + ' ' + (x + 14) + ',' + y, '#9c4a3a');
      if (r() > 0.4) luz2 += R(x + 4, y + 3, 3, 3.5, '#ffd479', r() > 0.5 ? ' class="tw" style="animation-delay:' + n1(r() * 3) + 's"' : '');
    }
    // contrafuertes
    s += T('136,712 108,712 136,612', '#b8a78b') + T('284,712 312,712 284,612', '#b8a78b');
    // cuerpo, torres y espiras
    s += R(148, 520, 124, 192, '#cdbba0');
    s += R(136, 400, 46, 312, '#d6c4a8') + R(238, 400, 46, 312, '#d6c4a8');
    s += R(172, 400, 10, 312, '#b9a789', ' opacity=".55"') + R(274, 400, 10, 312, '#b9a789', ' opacity=".55"');
    [470, 566].forEach(y => { s += R(132, y, 54, 4, '#a99577') + R(234, y, 54, 4, '#a99577'); });
    // espiras (cobre verdoso) con crochets
    [[159], [261]].forEach(a => {
      const cx = a[0];
      s += T((cx - 27) + ',400 ' + (cx + 27) + ',400 ' + cx + ',310', '#6c8a8a') + T(cx + ',310 ' + (cx + 27) + ',400 ' + (cx + 8) + ',400', '#4f6c70', ' opacity=".8"');
      for (let i = 0; i < 5; i++) {
        const y = 392 - i * 16, hw = 27 * (y - 310) / 90;
        s += T((cx - hw) + ',' + y + ' ' + (cx - hw - 5) + ',' + (y + 4) + ' ' + (cx - hw) + ',' + (y + 8), '#86a5a2') +
             T((cx + hw) + ',' + y + ' ' + (cx + hw + 5) + ',' + (y + 4) + ' ' + (cx + hw) + ',' + (y + 8), '#86a5a2');
      }
      s += L('M' + cx + ' 310 V294 M' + (cx - 5) + ' 301 H' + (cx + 5), '#e9d9a8', 1.6);
      s += R(cx - 27, 396, 54, 5, '#a99577');
      // ventana de campanario (apagada) y luz
      const d = 'M' + (cx - 11) + ' 466 V440 Q' + cx + ' 414 ' + (cx + 11) + ' 440 V466Z';
      s += P(d, '#2a2038') + R(cx - 9, 480, 3, 26, '#2a2038') + R(cx + 6, 480, 3, 26, '#2a2038');
      luz += P(d, '#ffcf70') + R(cx - 9, 480, 3, 26, '#ffcf70') + R(cx + 6, 480, 3, 26, '#ffcf70');
      luz += C(cx, 452, 26, 'url(#' + p + 'lamp)', ' opacity=".55"');
    });
    // frontón central con rosetón
    s += T('182,540 238,540 210,440', '#d9c8ac') + T('192,540 228,540 210,462', '#cdbba0');
    s += T('205,440 215,440 210,398', '#6c8a8a') + L('M210 398 V386 M206 392 H214', '#e9d9a8', 1.5);
    s += C(210, 505, 14, '#2a2038') + '<circle cx="210" cy="505" r="14" fill="none" stroke="#a99577" stroke-width="3"/>' +
         L('M210 491 V519 M196 505 H224 M200 495 L220 515 M220 495 L200 515', '#a99577', 1.2);
    luz += C(210, 505, 12.5, '#ffb85a') + C(210, 505, 40, 'url(#' + p + 'lamp)', ' opacity=".6"') +
           L('M210 492.5 V517.5 M197.5 505 H222.5 M201 496 L219 514 M219 496 L201 514', '#a15f1e', 1.1);
    // portal
    const portal = 'M186 712 V664 Q210 626 234 664 V712Z';
    s += P(portal, '#2a2038') + L('M192 712 V668 Q210 638 228 668 V712', '#a99577', 2);
    luz += P(portal, '#ffb85a', ' opacity=".9"') + R(209, 650, 2, 62, '#a15f1e');
    // casas coloniales izquierda y derecha
    const casa = (x0, w, hTejado, nVent) => {
      let o = R(x0, 662, w, 62, '#e8dcc3') + R(x0, 662, w, 5, '#cfc2a6') +
        T((x0 - 6) + ',664 ' + (x0 + w + 6) + ',664 ' + (x0 + w - 8) + ',' + (664 - hTejado) + ' ' + (x0 + 8) + ',' + (664 - hTejado), '#b5493a') +
        R(x0 - 6, 662, w + 12, 3, '#8f3a30');
      for (let i = 0; i < nVent; i++) {
        const wx = x0 + 10 + i * (w - 20) / Math.max(1, nVent - 0.35) * 0.98;
        o += R(wx, 676, 18, 26, '#2a2038') + R(wx - 4, 700, 26, 3, '#3f7a52') + R(wx - 3, 700, 2, 8, '#3f7a52') + R(wx + 19, 700, 2, 8, '#3f7a52');
        luz2 += R(wx, 676, 18, 26, '#ffcf70', ' opacity=".9"') + R(wx + 8.5, 676, 1.2, 26, '#a15f1e');
      }
      return o;
    };
    s += casa(0, 112, 30, 2) + casa(300, 100, 22, 2);
    // calle empedrada
    s += T('0,722 400,722 400,800 0,800', '#3a3350');
    for (let i = 0; i < 9; i++) s += L('M' + (-20 + i * 55) + ' 800 L' + (140 + i * 15) + ' 722', '#4c4468', 1, ' opacity=".6"');
    for (let j = 0; j < 4; j++) s += L('M0 ' + (738 + j * 15) + ' H400', '#4c4468', 1, ' opacity=".5"');
    // faroles
    [60, 346].forEach(x => {
      s += R(x - 2.5, 590, 5, 140, '#1f2430') + R(x - 7, 726, 14, 6, '#1f2430') +
           P('M' + (x - 10) + ' 590 H' + (x + 10) + ' L' + (x + 6) + ' 566 H' + (x - 6) + 'Z', '#2d3446') +
           P('M' + (x - 7) + ' 588 H' + (x + 7) + ' L' + (x + 4) + ' 570 H' + (x - 4) + 'Z', '#3a3a4c');
      luz += C(x, 579, 52, 'url(#' + p + 'lamp)') + P('M' + (x - 7) + ' 588 H' + (x + 7) + ' L' + (x + 4) + ' 570 H' + (x - 4) + 'Z', '#ffe29a');
    });
    s += cierre(p, l, luz, luz2);
    return s;
  }

  /* ======================================================================== */
  /*  QUITO · derecha — Virgen del Panecillo, Cotopaxi y Teleférico           */
  /* ======================================================================== */
  function quitoDer(l) {
    const p = 'qr', r = rng(23);
    let s = defs(p, [[0, '#16225a'], [0.35, '#4b3f87'], [0.62, '#b5668a'], [0.8, '#f0985a'], [1, '#f7c47f']]);
    let luz = '', luz2 = '';
    s += R(0, 0, 400, 800, 'url(#' + p + 'sky)');
    s += G('estrellas', l, stars(r, 44, 400));
    // Cotopaxi
    s += P('M-60 740 L150 432 L205 394 L240 388 L290 402 L330 442 L470 740Z', '#5a5a9c');
    s += P('M240 388 L290 402 L330 442 L470 740 L300 740 L262 530Z', '#3f3f78', ' opacity=".8"');
    s += P('M150 432 L205 394 L240 388 L290 402 L330 442 L304 454 L288 436 L266 474 L246 442 L226 482 L206 444 L180 456Z', '#f2eefc');
    s += P('M240 388 L290 402 L330 442 L304 454 L288 436 L266 474 L246 442Z', '#c9c3e6', ' opacity=".9"');
    s += E(246, 382, 26, 8, '#ffffff', ' opacity=".28"') + E(266, 372, 18, 6, '#ffffff', ' opacity=".2"');
    // cerros verdes
    s += P('M-10 710 Q80 622 180 650 Q260 610 330 660 Q380 648 410 668 L410 780 L-10 780Z', '#2f4f4a');
    // teleférico (cable, torres) detrás del Panecillo
    s += L('M-10 540 L410 372', '#2a2f45', 1.6);
    s += T('62,720 78,720 72,500 68,500', '#2a2f45') + L('M64 700 L76 640 M76 700 L64 640 M66 640 L74 580 M74 640 L66 580', '#2a2f45', 1.2);
    s += T('326,600 334,600 332,408 328,408', '#2a2f45');
    s += '<g class="cabina"><g transform="translate(150 ' + n1(540 - 0.4 * 160) + ')">' +
      L('M0 0 V12', '#2a2f45', 1.6) + R(-12, 12, 24, 18, '#d64545', ' rx="3"') + R(-9, 16, 18, 7, '#ffe9a8', ' opacity=".35"') +
      R(-14, 9, 28, 4, '#33384c') + '</g></g>';
    luz += '<g class="cabina"><g transform="translate(150 ' + n1(540 - 0.4 * 160) + ')">' + R(-9, 16, 18, 7, '#ffe9a8') + C(0, 22, 26, 'url(#' + p + 'lamp)', ' opacity=".5"') + '</g></g>';
    // el Panecillo
    s += P('M40 800 Q130 646 250 624 Q350 634 430 800Z', '#3f6a43');
    s += P('M40 800 Q130 646 250 624 Q190 700 150 800Z', '#5d8a52', ' opacity=".55"');
    // casitas en la falda
    const pal = ['#e6d3a3', '#d8b48a', '#c9826b', '#efe2c0'];
    for (let i = 0; i < 26; i++) {
      const x = 50 + r() * 330, y = 700 + r() * 70, w = 12 + r() * 8, h = 9 + r() * 6;
      s += R(n1(x), n1(y), n1(w), n1(h), pal[i % pal.length]) + T(n1(x - 1) + ',' + n1(y) + ' ' + n1(x + w / 2) + ',' + n1(y - 5) + ' ' + n1(x + w + 1) + ',' + n1(y), '#9c4a3a');
      if (i % 2) luz2 += R(n1(x + 3), n1(y + 3), 3, 3.5, '#ffd479', ' class="tw" style="animation-delay:' + n1(r() * 3) + 's"');
    }
    // la Virgen
    s += P('M244 502 Q198 468 208 548 Q226 524 244 548Z', '#cfd5e6') + P('M256 502 Q302 468 292 548 Q274 524 256 548Z', '#cfd5e6');
    s += P('M244 502 Q214 486 214 530 Q228 516 244 534Z', '#b9c0d6', ' opacity=".7"');
    s += R(232, 596, 36, 28, '#d9d4ca') + R(226, 618, 48, 8, '#bfb9ad') + R(238, 590, 24, 8, '#c9c4ba');
    s += P('M243 486 Q238 530 232 592 L268 592 Q262 530 257 486Z', '#dfe4f0') + P('M250 486 L257 486 Q262 530 268 592 L250 592Z', '#b9c0d6');
    s += E(250, 526, 4.5, 8, '#e9ecf5') + C(250, 478, 6, '#e9ecf5') + C(250, 592, 5, '#8fa0c0');
    s += '<circle cx="250" cy="478" r="13" fill="none" stroke="#ffe28a" stroke-width="1.2"/>';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += C(n1(250 + 13 * Math.cos(a)), n1(478 + 13 * Math.sin(a)), 1.4, '#ffe28a'); }
    luz += C(250, 532, 96, 'url(#' + p + 'lamp)', ' opacity=".6"') + '<circle cx="250" cy="478" r="13" fill="none" stroke="#fff3c0" stroke-width="2"/>';
    // eucaliptos
    [[18, 0.9], [388, 1.05]].forEach(a => {
      const x = a[0], k = a[1];
      s += R(x - 3, 620, 6, 180, '#1b2a2c') +
        E(x, 600, 26 * k, 40 * k, '#1d3a35') + E(x - 10 * k, 640, 20 * k, 30 * k, '#17302d') + E(x + 12 * k, 650, 18 * k, 26 * k, '#1d3a35');
    });
    s += R(0, 784, 400, 16, '#2c2a45');
    // Hito lejano y línea guía del Teleférico visibles en penumbra desde l = 0
    const silDer =
      L('M150 432 L205 394 L240 388 L290 402 L330 442', '#9fb6e8', 1.2, ' opacity=".45"') +
      L('M-10 540 L410 372', '#7d93c4', 1.2, ' opacity=".42"') +
      '<circle cx="250" cy="478" r="13" fill="none" stroke="#ffd98a" stroke-width="1.3" opacity=".65"/>' +
      C(250, 478, 28, 'url(#' + p + 'lamp)', ' opacity=".22"');
    s += cierre(p, l, luz, luz2, silDer);
    return s;
  }

  /* ======================================================================== */
  /*  CAYAMBE · izquierda — volcán, sol naciente, páramo y jilgueros          */
  /* ======================================================================== */
  const CIELO_CAYAMBE = [[0, '#0f1c4d'], [0.4, '#4a4a9a'], [0.68, '#e3779a'], [0.86, '#ffb36b'], [1, '#ffd89a']];

  /** chuquiragua: la flor de los Andes (tallo, hojas y flor naranja). */
  function chuquiragua(x, y, k) {
    let o = L('M' + x + ' ' + y + ' V' + n1(y - 36 * k), '#4d6b2f', 2.2);
    for (let i = 0; i < 6; i++) {
      o += L('M' + x + ' ' + n1(y - 8 * k - i * 5 * k) + ' q' + n1(10 * k * (i % 2 ? 1 : -1)) + ' -4 ' + n1(12 * k * (i % 2 ? 1 : -1)) + ' -10', '#5d7f38', 1.4);
    }
    return o + C(x, n1(y - 40 * k), n1(6 * k), '#ff7a2f') + C(n1(x - 4 * k), n1(y - 38 * k), n1(3.6 * k), '#ff9448') +
      C(n1(x + 4 * k), n1(y - 38 * k), n1(3.6 * k), '#ff5b2a') + C(x, n1(y - 44 * k), n1(3 * k), '#ffb36b');
  }

  /** Ruido de pajonal: manojos de paja repartidos entre y0 e y1. */
  function pajonal(r, n, y0, y1) {
    let o = '';
    for (let i = 0; i < n; i++) {
      const x = r() * 400, y = y0 + r() * (y1 - y0), h = 10 + (y - y0) * 0.16, c = i % 2 ? '#c9b45a' : '#a4a94c';
      o += L('M' + n1(x) + ' ' + n1(y) + ' q-3 -' + n1(h * 0.6) + ' -5 -' + n1(h) + ' M' + n1(x) + ' ' + n1(y) + ' q0 -' + n1(h * 0.7) + ' 1 -' + n1(h * 1.1) + ' M' + n1(x) + ' ' + n1(y) + ' q3 -' + n1(h * 0.6) + ' 6 -' + n1(h * 0.9), c, 1.4);
    }
    return o;
  }

  function cayambeIzq(l) {
    const p = 'cl', r = rng(41);
    let s = defs(p, CIELO_CAYAMBE);
    let luz = '', luz2 = '';
    s += R(0, 0, 400, 800, 'url(#' + p + 'sky)');
    s += G('estrellas', l, stars(r, 50, 400));
    // el sol nace detrás de la cumbre (sube con la luz)
    s += G('sol', l, C(214, 436, 150, 'url(#' + p + 'glow)', ' opacity=".8"') + C(214, 436, 46, 'url(#' + p + 'sun)'));
    // volcán Cayambe
    s += P('M-60 720 L20 628 L70 576 L110 534 L150 480 L185 446 L214 424 L250 440 L285 476 L322 524 L362 574 L460 668 L460 740Z', '#4b4b8e');
    s += P('M214 424 L250 440 L285 476 L322 524 L362 574 L460 668 L460 740 L330 740 L282 560Z', '#35366f', ' opacity=".8"');
    s += P('M150 480 L185 446 L214 424 L250 440 L285 476 L270 494 L252 480 L238 514 L220 486 L204 524 L188 490 L168 512Z', '#f4f1ff');
    s += P('M214 424 L250 440 L285 476 L270 494 L252 480 L238 514 L220 486Z', '#c6c1e8');
    s += L('M200 470 L192 520 M228 468 L232 512 M170 500 L150 548', '#ffffff', 1.2, ' opacity=".55"');
    s += L('M110 534 L150 480 M70 576 L110 534', '#6a68b0', 1.6, ' opacity=".6"');
    // páramo
    s += P('M-10 690 Q90 642 200 668 Q320 694 410 650 L410 800 L-10 800Z', '#6d7a3f');
    s += P('M-10 690 Q90 642 200 668 Q120 700 60 800 L-10 800Z', '#8a9448', ' opacity=".55"');
    s += P('M-10 740 Q120 706 240 726 Q340 742 410 716 L410 800 L-10 800Z', '#5b6a35');
    s += pajonal(r, 46, 700, 796);
    [[60, 770, 1], [338, 776, 1.15], [210, 786, 0.85], [292, 752, 0.7]].forEach(a => { s += chuquiragua(a[0], a[1], a[2]); });
    // rama con dos jilgueros: cambian de ánimo con la luz
    s += L('M-12 612 Q60 604 120 596 T214 586', '#4a3320', 10);
    s += L('M70 604 q10 -22 26 -28 M150 592 q12 -16 30 -18 M30 608 q-4 18 6 28', '#4a3320', 3);
    [[96, 578], [182, 574], [40, 640], [204, 590]].forEach(a => { s += E(a[0], a[1], 7, 3, '#5d7f38', ' transform="rotate(-25 ' + a[0] + ' ' + a[1] + ')"'); });
    [1, 2, 3].forEach(m => {
      s += G('m' + m, l,
        jilguero(98, 584, 1.9, 1, m, m === 1 ? '' : ' class="bob"') +
        jilguero(196, 578, 1.6, -1, m, m === 1 ? '' : ' class="bob" style="animation-delay:-1.2s"') +
        (m === 3 ? nota(150, 538, 1.4, '#ffd23f') + nota(168, 516, 1.1, '#ffe680') + nota(128, 512, 1.0, '#ffd23f') : ''));
    });
    // brillos de rocío / luz del amanecer
    for (let i = 0; i < 22; i++) luz2 += C(n1(r() * 400), n1(690 + r() * 100), n1(0.8 + r() * 1.2), '#fff6d0', ' class="tw" style="animation-delay:' + n1(r() * 3) + 's"');
    luz += C(214, 430, 70, 'url(#' + p + 'lamp)', ' opacity=".5"');
    s += cierre(p, l, luz, luz2);
    return s;
  }

  /* ======================================================================== */
  /*  CAYAMBE · derecha — Inti Raymi: Taita Inti, danzante, bizcochos         */
  /* ======================================================================== */

  /** Cara del Taita Inti según el ánimo (1 triste · 2 normal · 3 feliz). */
  function intiCara(m) {
    const nariz = P('M200 394 L194 410 H206Z', '#e58a2a');
    if (m === 1) {
      return L('M180 397 q6 5 12 0 M208 397 q6 5 12 0', '#7a3b12', 2.4) + L('M178 389 L192 383 M222 389 L208 383', '#7a3b12', 2) + nariz +
        L('M188 426 Q200 414 212 426', '#7a3b12', 2.6) + E(184, 410, 2.2, 3.8, '#7fd6ff') + C(183.4, 408.4, 0.8, '#fff');
    }
    if (m === 3) {
      return L('M180 400 q6 -8 12 0 M208 400 q6 -8 12 0', '#7a3b12', 2.6) + nariz +
        P('M185 413 Q200 439 215 413Z', '#7a3b12') + R(190, 413, 20, 3, '#fff6e8') +
        C(178, 410, 6, '#ff6a3a', ' opacity=".7"') + C(222, 410, 6, '#ff6a3a', ' opacity=".7"');
    }
    return E(186, 392, 6, 3.4, '#7a3b12') + E(214, 392, 6, 3.4, '#7a3b12') + nariz + L('M187 418 Q200 428 213 418', '#7a3b12', 2.4) +
      C(180, 408, 5, '#ff8a4a', ' opacity=".55"') + C(220, 408, 5, '#ff8a4a', ' opacity=".55"');
  }

  /** El danzante (aruchico): hombros caídos y cintas lacias si está triste; brazos arriba y cintas al viento si está feliz. */
  function danzante(m) {
    const cint = ['#ff4d6d', '#ffd23f', '#46e6ff', '#7be495', '#ff8a3d', '#b57bff'];
    let d = '';
    cint.forEach((c, i) => {
      const k = (i - 2.5) * 16;
      const path = m === 1 ? 'M205 536 q' + n1(k * 0.15) + ' 24 ' + n1(k * 0.2) + ' 60'
        : m === 3 ? 'M205 536 q' + n1(k * 1.1) + ' 6 ' + n1(k * 1.9) + ' 46'
        : 'M205 536 q' + n1(k) + ' 14 ' + n1(k * 1.4) + ' 54';
      d += L(path, c, 3.4, m === 1 ? ' opacity=".55"' : ' class="ond" style="animation-delay:' + n1(i * 0.2) + 's"');
    });
    const ojos = m === 1 ? L('M193 571 q4 4 8 0 M209 571 q4 4 8 0', '#2a1a1a', 2) + L('M191 566 L201 562 M219 566 L209 562', '#2a1a1a', 1.8) + E(196, 579, 1.5, 2.6, '#7fd6ff')
      : m === 3 ? L('M193 572 q4 -6 8 0 M209 572 q4 -6 8 0', '#2a1a1a', 2.2)
      : L('M193 568 q4 -3 8 0 M209 568 q4 -3 8 0', '#2a1a1a', 2);
    const boca = m === 1 ? L('M197 601 Q205 594 213 601', '#7a2a2a', 2)
      : m === 3 ? P('M195 595 Q205 609 215 595Z', '#7a1f1f') + R(199, 595, 12, 2.4, '#fff6e8')
      : L('M196 595 Q205 601 214 595', '#7a2a2a', 2);
    const mej = m === 1 ? 0.3 : m === 3 ? 1 : 0.8;
    d += E(205, 548, 31, 7.5, '#2b1f3a') + P('M190 548 L192 516 Q205 508 218 516 L220 548Z', '#3a2a55') +
      R(190, 536, 30, 6, '#c2273a') + C(198, 539, 2, '#ffd479') + C(205, 539, 2, '#ffd479') + C(212, 539, 2, '#ffd479') +
      E(205, 574, 17, 21, '#f0b184') + E(197, 581, 4.5, 4, '#e0605a', ' opacity="' + mej + '"') + E(213, 581, 4.5, 4, '#e0605a', ' opacity="' + mej + '"') +
      ojos + P('M205 572 L200 584 H210Z', '#d89466') +
      P('M190 588 Q205 580 220 588 Q212 594 205 590 Q198 594 190 588Z', '#1b1420') + boca;
    // brazo con el acial (látigo): caído, a media altura o en alto
    const acial = m === 1 ? L('M236 612 q10 18 6 46', '#2a1a1a', 2.4) + C(236, 612, 5, '#f0b184')
      : m === 3 ? L('M236 612 q30 -34 36 -74 q2 -10 -6 -16', '#2a1a1a', 2.4, ' class="ond"') + C(236, 612, 5, '#f0b184')
      : L('M236 612 q26 -24 40 -52 q4 -10 -2 -18', '#2a1a1a', 2.4, ' class="ond"') + C(236, 612, 5, '#f0b184');
    d += P('M186 598 H224 L230 672 H180Z', '#f5efe6') +
      P('M174 600 Q205 590 236 600 L250 660 H160Z', '#c2273a') + R(168, 616, 74, 5, '#ffd23f') + R(164, 634, 82, 5, '#2f9e6e') + R(160, 650, 90, 5, '#ffd23f') +
      L('M163 660 v8 M171 660 v8 M179 660 v8 M187 660 v8 M195 660 v8 M203 660 v8 M211 660 v8 M219 660 v8 M227 660 v8 M235 660 v8 M243 660 v8', '#c2273a', 2) +
      acial + L('M174 612 q-12 20 -2 34', '#c2273a', 7) + C(172, 648, 5, '#f0b184') +
      R(188, 670, 14, 74, '#1f2438') + R(208, 670, 14, 74, '#1f2438') + E(195, 748, 12, 5, '#f2ead6') + E(215, 748, 12, 5, '#f2ead6');
    // postura: encorvado cuando está triste
    return m === 1 ? '<g transform="translate(0 7) rotate(2.5 205 748)">' + d + '</g>' : d;
  }

  function cayambeDer(l) {
    const p = 'cr', r = rng(53);
    let s = defs(p, CIELO_CAYAMBE);
    let luz = '', luz2 = '';
    s += R(0, 0, 400, 800, 'url(#' + p + 'sky)');
    s += G('estrellas', l, stars(r, 44, 380));
    // Taita Inti: disco solar con rayos y cara cambiante
    let rayos = '';
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 360, long = i % 2 === 0;
      rayos += T('200,' + (long ? 318 : 322) + ' 192,' + (long ? 392 : 380) + ' 208,' + (long ? 392 : 380), long ? '#ff9a3c' : '#ffc34a', ' transform="rotate(' + a + ' 200 400)"');
    }
    const inti = C(200, 400, 150, 'url(#' + p + 'glow)', ' opacity=".7"') +
      '<g class="gira" style="transform-origin:200px 400px">' + rayos + '</g>' +
      C(200, 400, 48, '#ffcf4a') + '<circle cx="200" cy="400" r="48" fill="none" stroke="#ff9a3c" stroke-width="3"/>' + '<circle cx="200" cy="400" r="39" fill="none" stroke="#ffe08a" stroke-width="1.5"/>' +
      G('m1', l, intiCara(1)) + G('m2', l, intiCara(2)) + G('m3', l, intiCara(3));
    s += G('inti', l, inti);
    // cerros lejanos y choza de paja
    s += P('M-10 700 Q60 640 140 668 Q220 634 300 664 Q360 646 410 676 L410 800 L-10 800Z', '#5b5f8a');
    s += P('M-10 726 Q100 690 200 712 Q300 730 410 700 L410 800 L-10 800Z', '#6d7a3f');
    s += R(28, 690, 56, 36, '#d8c69a') + T('20,692 92,692 70,656 42,656', '#c9a24a') + T('42,656 70,656 62,648 50,648', '#b88f3a');
    s += R(48, 702, 14, 24, '#2a2038');
    luz2 += R(48, 702, 14, 24, '#ffcf70') + C(55, 712, 34, 'url(#' + p + 'lamp)', ' opacity=".6"');
    // banderines de fiesta
    let ban = L('M-10 470 Q100 506 200 482 T410 456', '#3a2a55', 1.6);
    const cols = ['#ff4d6d', '#ffd23f', '#46e6ff', '#7be495', '#ff8a3d', '#b57bff'];
    for (let i = 0; i < 18; i++) {
      const t = (i + 0.5) / 18, x = -10 + t * 420;
      const y = 470 + 36 * Math.sin(Math.PI * t * 1.0) * (1 - t * 0.55) + (t < 0.5 ? 0 : -6 * (t - 0.5) * 4);
      ban += T(n1(x - 6) + ',' + n1(y) + ' ' + n1(x + 6) + ',' + n1(y - 1) + ' ' + n1(x) + ',' + n1(y + 15), cols[i % cols.length], ' class="ond" style="animation-delay:' + n1(i * 0.15) + 's"');
    }
    s += ban;
    // canasta de bizcochos y queso de hoja
    s += T('60,752 126,752 118,788 68,788', '#b8793f') + R(60, 748, 66, 6, '#a0642f') + L('M64 762 H122 M66 772 H120 M72 756 L76 788 M86 756 L88 788 M100 756 L100 788 M114 756 L112 788', '#8f5a2a', 1);
    s += P('M62 750 Q93 728 124 750Z', '#c2273a');
    [[78, 742], [96, 738], [114, 744], [88, 732], [106, 730]].forEach(a => { s += E(a[0], a[1], 10, 5.4, '#e8b86a') + E(a[0] - 2, a[1] - 1.5, 6, 2, '#f6d9a0', ' opacity=".8"'); });
    s += R(136, 764, 40, 18, '#7aa13f', ' rx="7"') + L('M142 773 Q156 764 170 773 M142 778 Q156 770 170 778', '#5d8530', 1.1) + E(156, 764, 20, 4, '#9bc050');
    // el danzante: tres estados de ánimo superpuestos
    let dz = '';
    [1, 2, 3].forEach(m => { dz += G('m' + m, l, '<g class="baila" style="transform-origin:205px 748px">' + danzante(m) + '</g>'); });
    s += '<g transform="translate(205 748) scale(1.15) translate(-205 -748)">' + dz + '</g>';
    luz += C(205, 620, 150, 'url(#' + p + 'lamp)', ' opacity=".55"');
    // jilguero: triste posado en la choza; después vuela, y feliz canta mientras vuela
    s += G('m1', l, jilguero(62, 650, 1.3, 1, 1));
    s += G('m2', l, '<g class="vuela">' + jilguero(70, 250, 0.9, 1, 2) + '</g>');
    s += G('m3', l, '<g class="vuela">' + jilguero(70, 250, 0.9, 1, 3) + nota(96, 236, 0.9, '#ffd23f') + '</g>');
    s += cierre(p, l, luz, luz2);
    return s;
  }

  /* ======================================================================== */
  /*  FONDO DE LAS TECLAS (lienzo 400×600) — mismo cielo, misma luz            */
  /*  Notas de composición: lo más detallado va arriba (y<300) y abajo         */
  /*  (calle); la franja media queda tranquila para que se lean las notas.    */
  /* ======================================================================== */
  const CIELO_QUITO_C = [[0, '#16225a'], [0.3, '#4b3f87'], [0.55, '#b5668a'], [0.72, '#f0985a'], [1, '#f7c47f']];
  const CIELO_CAYAMBE_C = [[0, '#0f1c4d'], [0.35, '#4a4a9a'], [0.6, '#e3779a'], [0.78, '#ffb36b'], [1, '#ffd89a']];

  function centroQuito(l) {
    const p = 'qc', r = rng(77);
    let s = defs(p, CIELO_QUITO_C);
    let luz = '', luz2 = '';
    s += R(0, 0, 400, 600, 'url(#' + p + 'sky)');
    s += G('estrellas', l, stars(r, 55, 300));
    s += C(200, 420, 260, 'url(#' + p + 'glow)', ' opacity=".55"');
    // Pichincha
    s += P('M-10 384 L30 352 L70 330 L110 300 L150 270 L190 244 L226 256 L262 282 L300 312 L340 338 L380 356 L410 366 L410 480 L-10 480Z', '#4e4c8c');
    s += P('M190 244 L226 256 L262 282 L300 312 L340 338 L380 356 L410 366 L410 480 L290 480 L240 340Z', '#3c3a76', ' opacity=".75"');
    s += P('M110 300 L150 270 L190 244 L176 304 L140 364 L100 440 L-10 480 L-10 384 L30 352 L70 330Z', '#6a66a8', ' opacity=".45"');
    s += P('M-10 436 Q80 402 170 426 Q260 388 360 420 Q390 410 410 424 L410 490 L-10 490Z', '#3f4a6e');
    // casas del Centro Histórico (dos filas)
    const pal = ['#d8b48a', '#c9826b', '#e6d3a3', '#b86a5a', '#d9c3a0'];
    const casas = (base, hMin, hMax, dim) => {
      let o = '';
      for (let x = -8; x < 410; x += 17) {
        const h = hMin + Math.floor(r() * (hMax - hMin)), y = base - h, c = pal[Math.floor(r() * pal.length)];
        o += R(x, y, 15, h, c) + T((x - 1) + ',' + y + ' ' + (x + 7.5) + ',' + (y - 6) + ' ' + (x + 16) + ',' + y, '#9c4a3a');
        if (dim) o += R(x, y, 15, h, '#2a2450', ' opacity=".35"');
        if (r() > 0.35) luz2 += R(x + 5, y + 5, 4, 5, '#ffd479', ' class="tw" style="animation-delay:' + n1(r() * 3) + 's"');
      }
      return o;
    };
    s += casas(474, 12, 26, true);
    // San Francisco: dos torres bajas
    s += R(38, 410, 66, 68, '#d6c4a8') + R(38, 396, 16, 14, '#d6c4a8') + R(88, 396, 16, 14, '#d6c4a8') +
      P('M36 396 Q46 380 56 396Z', '#7aa39b') + P('M86 396 Q96 380 106 396Z', '#7aa39b') + L('M46 380 V372 M96 380 V372 M43 376 H49 M93 376 H99', '#e9d9a8', 1.3) +
      R(44, 420, 7, 14, '#2a2038') + R(91, 420, 7, 14, '#2a2038') + P('M62 478 V440 Q71 424 80 440 V478Z', '#2a2038');
    luz += R(44, 420, 7, 14, '#ffcf70') + R(91, 420, 7, 14, '#ffcf70') + P('M62 478 V440 Q71 424 80 440 V478Z', '#ffb85a', ' opacity=".9"');
    // La Compañía: fachada y cúpula
    s += R(150, 418, 56, 60, '#d9c8ac') + T('150,418 206,418 178,394', '#cdbba0') + R(168, 440, 20, 38, '#2a2038') + C(178, 428, 6, '#2a2038') +
      R(214, 404, 34, 74, '#cdbba0') + P('M210 404 Q231 366 252 404Z', '#c9a24a') + L('M231 372 V360 M227 365 H235', '#e9d9a8', 1.4);
    luz += R(168, 440, 20, 38, '#ffb85a', ' opacity=".9"') + C(178, 428, 5, '#ffcf70') + R(224, 414, 14, 22, '#ffcf70', ' opacity=".9"');
    // Catedral: cúpula verde-azulada y campanario
    s += R(290, 420, 56, 58, '#d6c4a8') + P('M286 420 Q318 368 350 420Z', '#5b8f86') + P('M318 368 Q336 386 350 420 L318 420Z', '#497a72', ' opacity=".7"') +
      L('M318 372 V356 M313 362 H323', '#e9d9a8', 1.4) + R(306, 436, 24, 42, '#2a2038');
    luz += R(306, 436, 24, 42, '#ffb85a', ' opacity=".85"') + C(318, 396, 30, 'url(#' + p + 'lamp)', ' opacity=".45"');
    // Basílica a lo lejos
    [366, 384].forEach(cx => { s += R(cx - 4, 400, 8, 74, '#c9b8a4') + T((cx - 6) + ',400 ' + (cx + 6) + ',400 ' + cx + ',372', '#6c8a8a'); });
    s += casas(494, 16, 34, false);
    // plaza empedrada
    s += T('0,494 400,494 400,600 0,600', '#3a3350');
    for (let i = 0; i < 10; i++) s += L('M' + (-30 + i * 50) + ' 600 L' + (150 + i * 11) + ' 494', '#4c4468', 1, ' opacity=".55"');
    for (let j = 0; j < 5; j++) s += L('M0 ' + (510 + j * 20) + ' H400', '#4c4468', 1, ' opacity=".45"');
    // faroles
    [22, 378].forEach(x => {
      s += R(x - 2.5, 400, 5, 170, '#1f2430') + R(x - 8, 566, 16, 7, '#1f2430') +
        P('M' + (x - 10) + ' 400 H' + (x + 10) + ' L' + (x + 6) + ' 376 H' + (x - 6) + 'Z', '#2d3446');
      luz += C(x, 389, 58, 'url(#' + p + 'lamp)') + P('M' + (x - 7) + ' 398 H' + (x + 7) + ' L' + (x + 4) + ' 380 H' + (x - 4) + 'Z', '#ffe29a');
    });
    // Guía visual sin flechas: silueta lunar de cúpulas/cruces (hito lejano) y
    // líneas de fuga del empedrado que apuntan hacia La Compañía y la Catedral.
    const silCentro =
      L('M-10 384 L30 352 L70 330 L110 300 L150 270 L190 244 L226 256 L262 282 L300 312 L340 338 L380 356 L410 366', '#7b96cf', 1.2, ' opacity=".42"') +
      L('M36 396 Q46 380 56 396 M86 396 Q96 380 106 396', '#8dc2ba', 1.2, ' opacity=".55"') +
      L('M210 404 Q231 366 252 404', '#f0cf7a', 1.5, ' opacity=".68"') +
      L('M231 372 V360 M227 365 H235', '#ffe9a8', 1.4, ' opacity=".8"') +
      L('M286 420 Q318 368 350 420', '#8dd4c8', 1.6, ' opacity=".72"') +
      L('M318 372 V356 M313 362 H323', '#ffe9a8', 1.5, ' opacity=".88"') +
      C(318, 362, 20, 'url(#' + p + 'lamp)', ' opacity=".26"') +
      C(231, 365, 16, 'url(#' + p + 'lamp)', ' opacity=".22"') +
      L('M42 600 L182 494 M146 600 L214 494 M254 600 L264 494 M358 600 L314 494', '#8aa2d6', 1.2, ' opacity=".34"');

    // Narrativa ambiental MESO (escena congelada en la plaza: banca colonial y
    // vecinos con poncho y guitarra que pasan de resguardarse con una vela a festejar)
    const banca = R(84, 504, 34, 3, '#2d3448') + R(88, 507, 2.5, 7, '#1d2230') + R(111, 507, 2.5, 7, '#1d2230') +
      R(85, 498, 32, 2.5, '#3b435c');
    const meso1 = G('m1', l,
      banca +
      // vecinos acurrucados junto a un frasco con vela en pleno apagón
      P('M91 505 L95 493 L100 505Z', '#28324e') + C(95.5, 490.5, 2.6, '#1e2538') +
      P('M102 505 L106 494 L111 505Z', '#35294a') + C(106.5, 491.5, 2.5, '#1e2538') +
      C(101, 502, 1.6, '#ffcf70') + C(101, 502, 7, 'url(#' + p + 'lamp)', ' opacity=".55"') +
      E(116, 503, 2.5, 4.5, '#5b3a24', ' transform="rotate(18 116 503)"'));
    const meso2 = G('m2', l,
      banca +
      P('M92 505 L96 489 L101 505Z', '#3a4c7a') + C(96.5, 486.5, 2.7, '#d8b48a') +
      P('M104 505 L108 490 L113 505Z', '#6e3b5e') + C(108.5, 487.5, 2.6, '#d8b48a') +
      E(100, 496, 2.6, 4.4, '#8c5832', ' transform="rotate(-24 100 496)"'));
    const meso3 = G('m3', l,
      banca +
      '<g class="baila">' +
        P('M92 505 L96 488 L101 505Z', '#4d66a3') + C(96.5, 485.5, 2.7, '#ffe0b8') +
        P('M104 505 L109 489 L114 505Z', '#9e4770') + C(109, 486.5, 2.6, '#ffe0b8') +
        E(100, 495, 2.7, 4.5, '#b8763e', ' transform="rotate(-28 100 495)"') +
      '</g>' +
      nota(104, 476, 0.9, '#ffd479') + nota(115, 470, 0.75, '#ffe9a8'));

    // Narrativa ambiental MICRO (detalles breves opcionales por fase del Cap. 1):
    // F1 farol izquierdo chisporroteando · F2-F3 vela que se asoma a un balcón · F4-F5 aves nocturnas hacia la Catedral
    const micro =
      '<g class="micro-f1">' +
        C(22, 389, 22, 'url(#' + p + 'lamp)', ' opacity=".55"') +
        P('M16 397 H28 L25 381 H19Z', '#ffd98a', ' opacity=".85"') +
      '</g>' +
      '<g class="micro-f23">' +
        R(124, 456, 8, 2, '#3d4866') + C(128, 453, 1.7, '#ffe29a') +
        C(128, 453, 10, 'url(#' + p + 'lamp)', ' opacity=".65"') +
      '</g>' +
      '<g class="micro-f45"><g class="vuela2">' +
        L('M52 366 q4 -4 8 0 q4 -4 8 0', '#cfe0ff', 1.3, ' opacity=".7"') +
        L('M68 358 q3 -3 6 0 q3 -3 6 0', '#cfe0ff', 1.1, ' opacity=".6"') +
      '</g></g>';

    s += cierre(p, l, luz, luz2, silCentro, meso1 + meso2 + meso3 + micro);
    return s;
  }

  function centroCayambe(l) {
    const p = 'cc', r = rng(91);
    let s = defs(p, CIELO_CAYAMBE_C);
    let luz = '', luz2 = '';
    s += '<defs><linearGradient id="' + p + 'lago" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset=".45" stop-color="#e3779a"/><stop offset="1" stop-color="#4a4a9a"/></linearGradient></defs>';
    s += R(0, 0, 400, 600, 'url(#' + p + 'sky)');
    s += G('estrellas', l, stars(r, 56, 320));
    // el sol sale detrás del volcán
    s += G('sol', l, C(150, 262, 140, 'url(#' + p + 'glow)', ' opacity=".8"') + C(150, 262, 42, 'url(#' + p + 'sun)'));
    // volcán
    s += P('M-60 474 L20 392 L60 342 L100 296 L125 266 L150 240 L178 258 L208 284 L240 320 L275 354 L330 394 L470 474Z', '#4b4b8e');
    s += P('M150 240 L178 258 L208 284 L240 320 L275 354 L330 394 L470 474 L330 474 L220 330Z', '#35366f', ' opacity=".8"');
    s += P('M100 296 L125 266 L150 240 L178 258 L208 284 L194 298 L178 286 L162 316 L146 290 L132 322 L118 296Z', '#f4f1ff');
    s += P('M150 240 L178 258 L208 284 L194 298 L178 286 L162 316Z', '#c6c1e8');
    s += L('M140 290 L134 330 M164 288 L168 322 M110 312 L96 346', '#ffffff', 1.2, ' opacity=".5"');
    // lomas del páramo y laguna con reflejo del amanecer
    s += P('M-10 474 Q70 418 150 448 Q230 404 320 438 Q380 418 410 444 L410 510 L-10 510Z', '#5b5f8a');
    s += P('M-10 490 Q100 452 210 474 Q320 492 410 458 L410 530 L-10 530Z', '#6d7a3f');
    s += P('M30 506 Q120 482 210 496 Q300 480 372 502 Q320 530 200 532 Q80 532 30 506Z', 'url(#' + p + 'lago)');
    s += L('M70 508 H150 M180 500 H270 M240 518 H330 M100 521 H190', '#fff3c8', 1.4, ' opacity=".55"');
    s += P('M-10 530 Q130 508 260 524 Q350 534 410 516 L410 600 L-10 600Z', '#5b6a35');
    s += P('M-10 566 Q150 542 300 562 Q360 568 410 554 L410 600 L-10 600Z', '#4a5a2c');
    s += pajonal(r, 60, 522, 598);
    [[44, 580, 1.05], [356, 574, 1.2], [210, 592, 0.8]].forEach(a => { s += chuquiragua(a[0], a[1], a[2]); });
    s += E(120, 590, 22, 8, '#6b5a4a') + E(112, 586, 14, 6, '#85735f') + E(300, 592, 26, 9, '#6b5a4a') + E(310, 587, 16, 6, '#85735f');
    // bandada de jilgueros: llega cuando la tierra se alegra
    s += G('m2', l, '<g class="vuela2">' + jilguero(40, 150, 0.7, 1, 2) + '</g>');
    s += G('m3', l, '<g class="vuela2">' + jilguero(40, 150, 0.7, 1, 3) + jilguero(-10, 176, 0.55, 1, 3) + jilguero(-52, 140, 0.6, 1, 3) + '</g>');
    for (let i = 0; i < 24; i++) luz2 += C(n1(r() * 400), n1(540 + r() * 56), n1(0.8 + r() * 1.2), '#fff6d0', ' class="tw" style="animation-delay:' + n1(r() * 3) + 's"');
    luz += C(150, 258, 80, 'url(#' + p + 'lamp)', ' opacity=".5"');
    s += cierre(p, l, luz, luz2);
    return s;
  }

  /* ------------------------------ catálogo ------------------------------- */
  const NIVELES = {
    chulla: {
      izq: { svg: quitoIzq, cap: 'Basílica del Voto Nacional', sub: 'Quito · Centro Histórico' },
      der: { svg: quitoDer, cap: 'El Panecillo y el Cotopaxi', sub: 'Virgen de Quito · Teleférico' },
      centro: { svg: centroQuito }
    },
    jilguerito: {
      izq: { svg: cayambeIzq, cap: 'Volcán Cayambe · 5790 m', sub: 'Jilgueros andinos del páramo' },
      der: { svg: cayambeDer, cap: 'Inti Raymi de Cayambe', sub: 'Fiesta del Sol · bizcochos y queso de hoja' },
      centro: { svg: centroCayambe }
    }
  };

  /* ---------------------------------- DOM ---------------------------------- */
  const Paisaje = {
    _svg: (nivel, lado, luz) => (lado === 'centro' ? NIVELES[nivel].centro : NIVELES[nivel][lado]).svg(luz),
    NIVELES,
    centro: false
  };

  /** 1 triste · 2 normal · 3 feliz (los mismos cortes que m1/m2/m3). */
  const animoDe = l => (l < 0.32 ? 1 : l < 0.68 ? 2 : 3);

  if (typeof document !== 'undefined') {
    Paisaje.centro = true;   // el fondo de las teclas lo dibuja este módulo (detrás del lienzo, que es transparente)
    const CSS = [
      '#paisaje{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:#04060f}',
      '#paisaje .pn,#paisaje .pc{position:absolute;overflow:hidden}',
      '#paisaje .pn{top:0;bottom:0}',
      '#paisaje .pc{background:#050812}',
      '#paisaje .pn svg,#paisaje .pc svg{position:absolute;inset:0;width:100%;height:100%;display:block}',
      '#paisaje .pn::after{content:"";position:absolute;inset:0;pointer-events:none}',
      '#paisaje .pl::after{background:linear-gradient(to right,rgba(3,5,14,.35) 0%,rgba(3,5,14,0) 25%,rgba(3,5,14,0) 70%,rgba(3,5,14,.85) 100%)}',
      '#paisaje .pr::after{background:linear-gradient(to left,rgba(3,5,14,.35) 0%,rgba(3,5,14,0) 25%,rgba(3,5,14,0) 70%,rgba(3,5,14,.85) 100%)}',
      '#paisaje .cap{position:absolute;left:8px;right:8px;bottom:3.2vh;text-align:center;color:#ffe7b0;font:700 11px/1.5 "Segoe UI","Trebuchet MS",sans-serif;letter-spacing:.2em;text-transform:uppercase;text-shadow:0 1px 8px #000,0 0 3px #000;z-index:2}',
      '#paisaje .cap small{display:block;margin-top:2px;color:#c3d0ea;font-weight:500;font-size:10px;letter-spacing:.1em;text-transform:none}',
      '#paisaje .mini .cap{display:none}',
      '@keyframes pz-tw{0%,100%{opacity:.3}50%{opacity:1}}',
      '@keyframes pz-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
      '@keyframes pz-gira{to{transform:rotate(360deg)}}',
      '@keyframes pz-baila{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(2.2deg)}}',
      '@keyframes pz-ond{0%,100%{transform:skewX(0deg)}50%{transform:skewX(5deg)}}',
      '@keyframes pz-cab{from{transform:translate(0,0)}to{transform:translate(140px,-56px)}}',
      '@keyframes pz-vuela{0%{transform:translate(-120px,40px)}100%{transform:translate(520px,-60px)}}',
      '@keyframes pz-vuela2{0%{transform:translate(-80px,0)}100%{transform:translate(520px,-30px)}}',
      '#paisaje .tw{animation:pz-tw 3.2s ease-in-out infinite}',
      '#paisaje .bob{animation:pz-bob 2.4s ease-in-out infinite}',
      '#paisaje .gira{animation:pz-gira 90s linear infinite}',
      '#paisaje .baila{animation:pz-baila 1.8s ease-in-out infinite}',
      '#paisaje .ond{animation:pz-ond 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:top center}',
      '#paisaje .cabina{animation:pz-cab 48s linear infinite alternate}',
      '#paisaje .vuela{animation:pz-vuela 38s linear infinite}',
      '#paisaje .vuela2{animation:pz-vuela2 30s linear infinite}',
      /* el ánimo también cambia el ritmo: lento y apagado si están tristes, vivo si están felices */
      '#paisaje[data-animo="1"] .baila{animation-duration:7s}',
      '#paisaje[data-animo="1"] .ond{animation-duration:6s}',
      '#paisaje[data-animo="1"] .gira{animation-duration:260s}',
      '#paisaje[data-animo="1"] .bob{animation:none}',
      '#paisaje[data-animo="3"] .baila{animation-duration:1.1s}',
      '#paisaje[data-animo="3"] .bob{animation-duration:1.4s}',
      '#paisaje[data-animo="3"] .ond{animation-duration:1.3s}',
      '@keyframes pz-spark{0%,100%{opacity:.08}18%{opacity:.85}24%{opacity:.12}62%{opacity:.7}68%{opacity:.15}}',
      '#paisaje .micro-f1,#paisaje .micro-f23,#paisaje .micro-f45{opacity:0;transition:opacity .6s ease}',
      '#paisaje[data-fase="1"] .micro-f1{opacity:1;animation:pz-spark 1.9s linear infinite}',
      '#paisaje[data-fase="2"] .micro-f23,#paisaje[data-fase="3"] .micro-f23{opacity:1}',
      '#paisaje[data-fase="4"] .micro-f45,#paisaje[data-fase="5"] .micro-f45{opacity:1}',
      '@media (prefers-reduced-motion:reduce){#paisaje *{animation:none!important}}'
    ].join('\n');

    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    const root = document.getElementById('paisaje') || (function () {
      const d = document.createElement('div'); d.id = 'paisaje';
      document.body.insertBefore(d, document.body.firstChild); return d;
    })();
    const pl = document.createElement('div'); pl.className = 'pn pl';
    const pr = document.createElement('div'); pr.className = 'pn pr';
    const pc = document.createElement('div'); pc.className = 'pc';
    root.appendChild(pl); root.appendChild(pr); root.appendChild(pc);

    let actual = null, luzActual = 0, capas = [], animo = 0;

    function setAnimo(l) {
      const a = animoDe(l);
      if (a !== animo) { animo = a; root.setAttribute('data-animo', a); }
    }

    function montar(nivel, luz, conCentro) {
      const def = NIVELES[nivel];
      [['izq', pl], ['der', pr]].forEach(a => {
        const d = def[a[0]];
        a[1].innerHTML =
          '<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + d.svg(luz) + '</svg>' +
          '<div class="cap">' + d.cap + '<small>' + d.sub + '</small></div>';
      });
      // fondo de las teclas: sólo mientras se juega un nivel
      pc.innerHTML = conCentro
        ? '<svg viewBox="0 0 400 600" preserveAspectRatio="none" aria-hidden="true">' + def.centro.svg(luz) + '</svg>'
        : '';
      capas = Array.prototype.slice.call(root.querySelectorAll('[data-k]'));
      actual = nivel; luzActual = luz;
      setAnimo(luz);
    }

    Paisaje.nivel = function (nivel) {
      if (!NIVELES[nivel]) nivel = 'chulla';
      montar(nivel, 0, true);
    };

    Paisaje.luz = function (l) {
      l = clamp(+l || 0, 0, 1);
      if (!actual) montar('chulla', l, false);
      if (Math.abs(l - luzActual) < 0.004 && l !== 0 && l !== 1) return;
      luzActual = l;
      setAnimo(l);
      for (let i = 0; i < capas.length; i++) {
        const el = capas[i], e = EST[el.getAttribute('data-k')](l);
        el.style.opacity = e.opacity;
        if (e.tr) el.setAttribute('transform', e.tr);
      }
    };

    Paisaje.reposo = function () {
      root.removeAttribute('data-fase');
      montar('chulla', 0.3, false);
    };

    Paisaje.fase = function (id) {
      if (id) root.setAttribute('data-fase', String(id));
      else root.removeAttribute('data-fase');
    };

    /* Barras = espacio libre a los lados del lienzo; el fondo de teclas ocupa el lienzo. */
    function ajustar() {
      const cv = document.querySelector('#game canvas');
      const W = window.innerWidth, H = window.innerHeight;
      let x0, x1, y0, y1;
      if (cv) { const b = cv.getBoundingClientRect(); x0 = b.left; x1 = b.right; y0 = b.top; y1 = b.bottom; }
      else { const w = Math.min(W, H * 2 / 3); x0 = (W - w) / 2; x1 = x0 + w; y0 = 0; y1 = H; }
      pl.style.left = '0px'; pl.style.width = Math.max(0, x0) + 'px';
      pr.style.left = x1 + 'px'; pr.style.width = Math.max(0, W - x1) + 'px';
      pl.style.display = x0 > 24 ? 'block' : 'none';
      pr.style.display = (W - x1) > 24 ? 'block' : 'none';
      pl.classList.toggle('mini', x0 < 150);
      pr.classList.toggle('mini', (W - x1) < 150);
      pc.style.left = x0 + 'px'; pc.style.top = y0 + 'px';
      pc.style.width = Math.max(0, x1 - x0) + 'px'; pc.style.height = Math.max(0, y1 - y0) + 'px';
    }
    window.addEventListener('resize', ajustar);
    window.addEventListener('orientationchange', ajustar);
    setInterval(ajustar, 600);   // Phaser reajusta el lienzo tras cargar

    montar('chulla', 0.3, false);
    ajustar();
  }

  window.Paisaje = Paisaje;
})();
