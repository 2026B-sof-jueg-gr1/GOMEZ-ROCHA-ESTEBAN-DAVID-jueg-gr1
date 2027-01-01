/* ==========================================================================
   ARTE — El Último Chulla
   Todo el escenario se dibuja por código (nada de rectángulos genéricos):
   Quito colonial en capas, con un grupo de "luces" separado del "color"
   para poder encenderlo según el desempeño del jugador.

   Paleta: azul noche profundo, cúpulas ámbar, faroles cálidos, neón sutil
   en cian/magenta inspirado en la luz de las calles del Centro Histórico.
   ========================================================================== */
(function () {
  'use strict';

  const W = 400, H = 600;

  const PAL = {
    noche: 0x060a18,
    nocheAlta: 0x0b1230,
    tinta: 0x04060e,
    tintaSuave: 0x0a0f22,
    colonial: 0x1d2540,
    colonialClaro: 0x2b3557,
    teja: 0x3a2233,
    tejaClara: 0x53303c,
    oro: 0xf2b33d,
    oroClaro: 0xffe08a,
    ambar: 0xffb347,
    cian: 0x46e6ff,
    magenta: 0xff5fa2,
    rojo: 0xd62828,
    blanco: 0xfff6e8,
    piedra: 0x39425e
  };

  function rnd(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ */
  /*  Estrellas                                                          */
  /* ------------------------------------------------------------------ */
  function stars(scene, opts) {
    const list = [];
    const n = opts.count || 60;
    const r = rnd(opts.seed || 7);
    for (let i = 0; i < n; i++) {
      const s = scene.add.circle(
        r() * W, r() * (opts.maxY || 300),
        r() * (opts.maxR || 1.4) + 0.4,
        0xffffff, 0.85
      ).setDepth(opts.depth || 1);
      list.push({ o: s, tw: 0.6 + r() * 1.8, ph: r() * 6.28, base: 0.35 + r() * 0.6 });
    }
    return list;
  }

  function twinkle(list, t) {
    list.forEach(s => s.o.setAlpha(s.base * (0.55 + 0.45 * Math.sin(t * s.tw + s.ph))));
  }

  /* ------------------------------------------------------------------ */
  /*  Luna con halo                                                      */
  /* ------------------------------------------------------------------ */
  function moon(scene, x, y, r, depth) {
    const glow = scene.add.circle(x, y, r * 3.2, 0xfff0c0, 0.05).setDepth(depth);
    const glow2 = scene.add.circle(x, y, r * 1.9, 0xfff3d0, 0.10).setDepth(depth + 0.01);
    const disc = scene.add.circle(x, y, r, 0xfff8e0, 0.95).setDepth(depth + 0.02);
    const crater = scene.add.circle(x - r * 0.3, y - r * 0.2, r * 0.35, 0xeadfc4, 0.5).setDepth(depth + 0.03);
    return { glow, glow2, disc, crater, x, y };
  }

  /* ------------------------------------------------------------------ */
  /*  Cordillera (Pichincha / Andes) — perfil con nieve                  */
  /* ------------------------------------------------------------------ */
  function mountains(scene, opts) {
    const g = scene.add.graphics().setDepth(opts.depth);
    const base = opts.base || H;
    const r = rnd(opts.seed || 3);
    const pts = (opts.points || [[-60, 600, 40, 470, 150, 600]]);
    pts.forEach((p, i) => {
      g.fillStyle(i % 2 ? opts.color2 : opts.color, 1);
      g.fillTriangle(p[0], base, p[2], p[3], p[4], base);
    });
    if (opts.snow) {
      opts.snow.forEach(s => {
        g.fillStyle(0xdfe9f7, opts.snowAlpha || 0.9);
        g.fillTriangle(s[0], s[1], s[2], s[3], s[4], s[5]);
      });
    }
    return g;
  }

  /* ================================================================== */
  /*  NIVEL 1 — PLAZA GRANDE Y CENTRO HISTÓRICO                          */
  /* ================================================================== */
  function plazaGrande(scene) {
    const P = { lights: [], windows: [], faroles: [], doors: [], stars: [] };
    P.stars = stars(scene, { count: 70, seed: 11, maxY: 260, depth: 1 });
    P.moon = moon(scene, 322, 96, 20, 1.05);

    // cerros del Pichincha al fondo
    mountains(scene, {
      depth: 1.15, seed: 5, color: 0x111a33, color2: 0x0d1430, base: 470,
      points: [[-90, 470, 10, 355, 130, 470], [110, 470, 210, 320, 320, 470],
      [270, 470, 380, 350, 500, 470]],
      snow: [[210, 320, 196, 352, 226, 352]]
    });

    const r = rnd(23);
    const bloque = 1.55;

    // ---- Catedral (centro) ----
    const cat = scene.add.graphics().setDepth(1.6);
    // cuerpo
    cat.fillStyle(PAL.colonial, 1);
    cat.fillRect(118, 300, 164, 220);
    // portón y columnas
    cat.fillStyle(0x141a2c, 1);
    cat.fillRect(152, 372, 96, 148);
    cat.fillStyle(PAL.piedra, 1);
    [140, 158, 242, 260].forEach(x => cat.fillRect(x, 360, 9, 160));
    cat.fillStyle(PAL.colonialClaro, 1);
    cat.fillRect(130, 352, 140, 10);
    // frontón
    cat.fillStyle(PAL.colonial, 1);
    cat.fillTriangle(118, 300, 200, 236, 282, 300);
    cat.fillStyle(PAL.piedra, 1);
    cat.fillTriangle(134, 300, 200, 254, 266, 300);
    // torres
    [0, 1].forEach(i => {
      const x = i ? 246 : 118;
      cat.fillStyle(PAL.colonial, 1);
      cat.fillRect(x, 232, 36, 180);
      cat.fillStyle(PAL.colonialClaro, 1);
      cat.fillRect(x + 4, 222, 28, 12);
      // cúpula
      cat.fillRect(x + 8, 206, 20, 18);
      cat.fillEllipse(x + 18, 206, 28, 22);
      cat.fillStyle(PAL.piedra, 1);
      cat.fillRect(x + 16, 178, 4, 16);
      cat.fillCircle(x + 18, 176, 3);
      // cruz
      cat.fillStyle(PAL.oro, 1);
      cat.fillRect(x + 17, 166, 2, 10);
      cat.fillRect(x + 14, 169, 8, 2);
      // contorno lunar para que el hito lejano se distinga aun a 0 % de luz
      cat.lineStyle(1.2, 0x8fb0e6, 0.36);
      cat.strokeEllipse(x + 18, 206, 28, 22);
    });
    cat.lineStyle(1.2, 0x8fb0e6, 0.32);
    cat.strokeTriangle(118, 300, 200, 236, 282, 300);
    // ventanas de la fachada
    P.windows.push({ g: cat, x: 164, y: 322, w: 10, h: 18, c: 0xffd27a });
    P.windows.push({ g: cat, x: 226, y: 322, w: 10, h: 18, c: 0xffd27a });
    P.windows.push({ g: cat, x: 196, y: 262, w: 8, h: 16, c: 0xffe6a8 });

    // ---- Palacio de Carondelet (izquierda, con arcos) ----
    const car = scene.add.graphics().setDepth(1.58);
    car.fillStyle(0x232b47, 1);
    car.fillRect(-10, 340, 130, 180);
    car.fillStyle(0x2c3554, 1);
    car.fillRect(-10, 332, 130, 10);
    // arcos de la planta baja
    car.fillStyle(0x0d1222, 1);
    for (let i = 0; i < 5; i++) {
      const x = 2 + i * 25;
      car.fillRect(x, 432, 17, 88);
      car.fillCircle(x + 8.5, 432, 8.5);
    }
    // balcones
    car.fillStyle(PAL.piedra, 1);
    for (let i = 0; i < 4; i++) car.fillRect(8 + i * 30, 400, 18, 3);
    // tejado y campanario
    car.fillStyle(PAL.teja, 1);
    car.fillTriangle(-14, 332, 55, 300, 124, 332);
    car.fillStyle(PAL.colonial, 1);
    car.fillRect(44, 268, 22, 36);
    car.fillEllipse(55, 268, 26, 18);
    car.fillStyle(PAL.oro, 1);
    car.fillRect(54, 252, 2, 14);
    car.fillRect(51, 255, 8, 2);
    P.windows.push({ g: car, x: 12, y: 376, w: 12, h: 16, c: 0xffcf72 });
    P.windows.push({ g: car, x: 48, y: 376, w: 12, h: 16, c: 0xffcf72 });
    P.windows.push({ g: car, x: 84, y: 376, w: 12, h: 16, c: 0xffcf72 });
    P.windows.push({ g: car, x: 74, y: 276, w: 8, h: 12, c: 0xffe6a8 });

    // ---- Casas coloniales (derecha) ----
    const casas = scene.add.graphics().setDepth(1.57);
    const casasData = [
      [282, 372, 46, 148, 0x212a45], [328, 392, 40, 128, 0x1b2340],
      [368, 356, 44, 164, 0x252e4c]
    ];
    casasData.forEach((c, i) => {
      casas.fillStyle(c[4], 1);
      casas.fillRect(c[0], c[1], c[2], c[3]);
      casas.fillStyle(PAL.teja, 1);
      casas.fillTriangle(c[0] - 4, c[1], c[0] + c[2] / 2, c[1] - 18, c[0] + c[2] + 4, c[1]);
      // ventanas
      for (let k = 0; k < 2; k++) {
        for (let j = 0; j < 3; j++) {
          P.windows.push({ g: casas, x: c[0] + 8 + j * 14, y: c[1] + 18 + k * 40, w: 8, h: 12, c: 0xffc96b });
        }
      }
    });

    // ---- Piso de la plaza ----
    const piso = scene.add.graphics().setDepth(1.62);
    piso.fillStyle(0x0a0f1e, 1);
    piso.fillRect(0, 520, W, 80);
    piso.fillStyle(0x121a30, 1);
    piso.fillRect(0, 520, W, 4);
    // losas
    piso.lineStyle(1, 0x1c2540, 0.8);
    for (let i = 0; i < 14; i++) {
      piso.lineBetween(i * 30, 520, i * 30 - 60, 600);
    }
    piso.lineBetween(0, 556, W, 556);

    // ---- Faroles ----
    const faroles = [[36, 524], [200, 528], [364, 524]];
    faroles.forEach(f => {
      const g = scene.add.graphics().setDepth(1.72);
      g.fillStyle(PAL.tinta, 1);
      g.fillRect(f[0] - 2, f[1] - 92, 4, 92);
      g.fillRect(f[0] - 10, f[1] - 96, 20, 4);
      g.fillRect(f[0] - 8, f[1] - 74, 16, 3);
      g.fillStyle(0xfff0c0, 1);
      g.fillRect(f[0] - 6, f[1] - 92, 12, 17);
      const halo = scene.add.circle(f[0], f[1] - 84, 46, 0xffb347, 0).setDepth(1.7);
      const core = scene.add.circle(f[0], f[1] - 84, 14, 0xffd98a, 0).setDepth(1.71);
      P.faroles.push({ halo, core, x: f[0], y: f[1] - 84, ph: f[0] * 0.13 });
    });

    // ---- Bancas y personas silueta ----
    const gente = scene.add.graphics().setDepth(1.66);
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 72 + r() * 10;
      const h = 14 + r() * 4;
      gente.fillStyle(0x060a14, 1);
      gente.fillRect(x - 3, 520 - h, 6, h);
      gente.fillCircle(x, 520 - h - 3, 3.4);
    }

    // ---- Capa de luz: se enciende según el progreso ----
    // las ventanas se dibujan aparte para poder encenderlas una a una
    P.windowObjs = P.windows.map((w, i) => {
      const g = scene.add.graphics().setDepth(1.63);
      g.fillStyle(w.c, 1);
      g.fillRect(w.x, w.y, w.w, w.h);
      g.fillStyle(0xfff6dd, 0.75);
      g.fillRect(w.x + 1, w.y + 1, w.w - 2, 2);
      g.setAlpha(0);
      return { g, order: i / P.windows.length };
    });

    // halo general de la ciudad
    P.cityGlow = scene.add.rectangle(0, 250, W, 300, 0xffb347, 0).setOrigin(0).setDepth(1.5);
    P.groundGlow = scene.add.ellipse(W / 2, 540, 520, 120, 0xffb347, 0).setDepth(1.61);
    return P;
  }

  /** progreso 0..1 -> enciende ventanas, faroles, halo. */
  function updatePlaza(P, prog, t, beatPulse) {
    twinkle(P.stars, t);
    P.moon.glow.setAlpha(0.05 + 0.02 * Math.sin(t * 0.7));

    P.windowObjs.forEach((w, i) => {
      // las ventanas se encienden en orden, con un poco de desorden natural
      const th = w.order * 0.85;
      const a = Phaser.Math.Clamp((prog - th) / 0.12, 0, 1);
      w.g.setAlpha(a * (0.8 + 0.2 * Math.sin(t * 2 + i)));
    });

    P.faroles.forEach((f, i) => {
      const heat = Phaser.Math.Clamp((prog - 0.06 - i * 0.02) / 0.35, 0, 1);
      const flick = 0.9 + 0.1 * Math.sin(t * 9 + f.ph);
      f.halo.setAlpha(heat * 0.35 * flick);
      f.core.setAlpha(heat * 0.85 * flick);
      f.halo.setScale(0.85 + heat * 0.35 + beatPulse * 0.08);
    });

    P.cityGlow.setAlpha(prog * prog * 0.18 + beatPulse * 0.02 * prog);
    P.groundGlow.setAlpha(prog * prog * 0.20);
    P.groundGlow.setScale(0.9 + prog * 0.2, 1);
  }

  /* ================================================================== */
  /*  NIVEL 2 — ANDES, PANECILLO Y QUITO DESDE LA CRUZ LOMA              */
  /*  Composición pensada para el campo de juego: el horizonte ocupa la    */
  /*  mitad superior (hasta y≈330) y la ciudad en la hondonada queda      */
  /*  visible en una franja entre 330 y 470, justo encima de las notas.   */
  /* ================================================================== */
  function andes(scene) {
    const P = { stars: [], lights: [], halo: null };
    P.stars = stars(scene, { count: 90, seed: 31, maxY: 300, maxR: 1.6, depth: 1 });

    // vía láctea: puntos dispersos en diagonal
    const r = rnd(97);
    const via = scene.add.graphics().setDepth(1.01);
    for (let i = 0; i < 220; i++) {
      const k = r();
      const x = -40 + k * 480;
      const y = 250 - k * 210 + (r() - 0.5) * 60;
      via.fillStyle(0xcfe4ff, 0.05 + r() * 0.18);
      via.fillCircle(x, y, r() * 1.5 + 0.3);
    }

    // luna alta
    P.moon = moon(scene, 78, 78, 20, 1.08);

    // ---- Cordillera lejana ----
    mountains(scene, {
      depth: 1.12, seed: 13, base: 340, color: 0x1a2144, color2: 0x151c3a,
      points: [
        [-100, 340, -20, 218, 110, 340],
        [40, 340, 150, 186, 300, 340],
        [250, 340, 340, 226, 470, 340]
      ],
      snow: [[150, 186, 130, 232, 172, 232], [-20, 218, -36, 250, 0, 250]]
    });

    // ---- Cordillera cercana, con el Cotopaxi al centro-derecha ----
    const near = scene.add.graphics().setDepth(1.3);
    near.fillStyle(0x0d1330, 1);
    near.fillTriangle(-80, 400, 26, 262, 160, 400);
    near.fillTriangle(96, 400, 214, 240, 340, 400);
    near.fillStyle(0x0a0f28, 1);
    near.fillTriangle(268, 400, 356, 178, 470, 400);
    // nieve del volcán
    near.fillStyle(0xe8f0ff, 0.92);
    near.fillTriangle(356, 178, 332, 226, 366, 218);
    near.fillTriangle(356, 178, 366, 218, 380, 230);

    // ---- Ciudad de Quito en la hondonada (franja 330-420) ----
    const city = scene.add.graphics().setDepth(1.45);
    city.fillStyle(0x080c1c, 1);
    city.fillRect(0, 386, W, 44);
    // siluetas de edificios
    const rr = rnd(55);
    P.cityBuildings = [];
    for (let i = 0; i < 26; i++) {
      const x = i * 16 + rr() * 4;
      const h = 12 + rr() * 30;
      city.fillStyle(0x0b1024, 1);
      city.fillRect(x, 386 - h, 13, h + 6);
      P.cityBuildings.push({ x, y: 386 - h, w: 13, h });
    }
    // Basílica en la ciudad
    city.fillStyle(0x0b1024, 1);
    city.fillRect(286, 322, 10, 68);
    city.fillRect(300, 336, 8, 54);
    city.fillTriangle(286, 322, 291, 300, 296, 322);
    city.fillTriangle(300, 336, 304, 318, 308, 336);
    // el Panecillo a la izquierda con la Virgen
    city.fillStyle(0x0a0f22, 1);
    city.fillEllipse(86, 452, 190, 116);
    drawVirgen(city, 86, 398, 0.86);

    // luces de la ciudad (se encienden con el progreso)
    const rl = rnd(77);
    for (let i = 0; i < 70; i++) {
      const b = P.cityBuildings[i % P.cityBuildings.length];
      const yy = b.y + 3 + rl() * Math.max(2, b.h - 6);
      const o = scene.add.rectangle(b.x + 2 + rl() * 8, yy, 1.8, 1.8, 0xffd27a, 0.9).setDepth(1.46);
      o.setAlpha(0);
      P.lights.push({ o, order: rl() });
    }
    // luces que suben por las laderas
    P.slopeLights = [];
    for (let i = 0; i < 40; i++) {
      const k = rl();
      const x = 150 + k * 250;
      const y = 400 - k * 58 + rl() * 18;
      const o = scene.add.circle(x, y, 1.5, 0xffc266, 0.85).setDepth(1.47).setAlpha(0);
      P.slopeLights.push({ o, order: k });
    }

    // halo de la ciudad (débil, se expande con la luz)
    P.cityGlow = scene.add.ellipse(W / 2, 388, 420, 120, 0xffb347, 0).setDepth(1.44);
    // aurora andina sutil
    P.aurora1 = scene.add.ellipse(150, 210, 380, 80, 0x2ad9c8, 0.05).setDepth(1.05);
    P.aurora2 = scene.add.ellipse(280, 244, 320, 62, 0xbf5fd8, 0.045).setDepth(1.04);
    return P;
  }

  function drawVirgen(g, cx, by, s) {
    // alas y túnica estilizados (silueta del Panecillo)
    g.fillStyle(0x0a0f22, 1);
    g.fillTriangle(cx - 8 * s, by - 140 * s, cx - 66 * s, by - 208 * s, cx - 30 * s, by - 104 * s);
    g.fillTriangle(cx + 8 * s, by - 140 * s, cx + 66 * s, by - 208 * s, cx + 30 * s, by - 104 * s);
    g.fillTriangle(cx - 26 * s, by - 50 * s, cx + 26 * s, by - 50 * s, cx - 11 * s, by - 154 * s);
    g.fillTriangle(cx + 26 * s, by - 50 * s, cx + 11 * s, by - 154 * s, cx - 11 * s, by - 154 * s);
    g.fillCircle(cx, by - 162 * s, 8 * s);
    g.fillCircle(cx, by - 36 * s, 20 * s);
    g.fillRect(cx - 28 * s, by - 16 * s, 56 * s, 16 * s);
  }

  function updateAndes(P, prog, t, beatPulse) {
    twinkle(P.stars, t);
    P.moon.glow.setAlpha(0.05 + 0.02 * Math.sin(t * 0.6));
    P.aurora1.setAlpha(0.03 + 0.03 * Math.sin(t * 0.35) + prog * 0.03);
    P.aurora2.setAlpha(0.025 + 0.025 * Math.sin(t * 0.28 + 1.4) + prog * 0.03);
    P.lights.forEach(l => {
      l.o.setAlpha(Phaser.Math.Clamp((prog * 1.25 - l.order * 0.6) / 0.2, 0, 1) * 0.95);
    });
    P.slopeLights.forEach(l => {
      l.o.setAlpha(Phaser.Math.Clamp((prog - 0.35 - l.order * 0.5) / 0.15, 0, 1) * 0.9);
    });
    P.cityGlow.setAlpha(prog * prog * 0.16 + beatPulse * 0.02 * prog);
    P.cityGlow.setScale(0.9 + prog * 0.2, 0.9 + prog * 0.2);
  }

  /* ================================================================== */
  /*  Quito resplandeciente (final)                                      */
  /* ================================================================== */
  function quitoBrillante(scene) {
    const target = scene.add.container(0, 0).setDepth(40);
    return target;
  }

  /* ------------------------------------------------------------------ */
  /*  Fondo para menú: Plaza Grande muy oscura, con siluetas             */
  /* ------------------------------------------------------------------ */
  function menuBackdrop(scene) {
    const P = { stars: [], lights: [] };
    const bg = scene.add.graphics().setDepth(0);
    // degradado vertical
    for (let i = 0; i < 40; i++) {
      const k = i / 40;
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(0x05070f),
        Phaser.Display.Color.IntegerToColor(0x131a33), 100, k * 100);
      bg.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      bg.fillRect(0, i * 15, W, 16);
    }
    P.stars = stars(scene, { count: 60, seed: 3, maxY: 300, depth: 1 });
    P.moon = moon(scene, 330, 84, 16, 1.05);
    // montañas
    mountains(scene, {
      depth: 1.1, seed: 8, base: 460, color: 0x0a0f22, color2: 0x0c1226,
      points: [[-60, 460, 40, 340, 160, 460], [120, 460, 240, 310, 360, 460], [300, 460, 400, 360, 520, 460]]
    });

    // siluetas coloniales
    const sil = scene.add.graphics().setDepth(1.4);
    sil.fillStyle(0x070b18, 1);
    // catedral
    sil.fillRect(150, 350, 110, 130);
    sil.fillTriangle(150, 350, 205, 300, 260, 350);
    [0, 1].forEach(i => {
      const x = i ? 238 : 150;
      sil.fillRect(x, 296, 22, 40);
      sil.fillEllipse(x + 11, 296, 24, 20);
    });
    // casas y tejados
    for (let i = 0; i < 9; i++) {
      const x = -10 + i * 48;
      if (x > 140 && x < 270) continue;
      const h = 40 + ((i * 37) % 50);
      sil.fillRect(x, 480 - h, 44, h + 20);
      sil.fillTriangle(x - 4, 480 - h, x + 22, 480 - h - 16, x + 48, 480 - h);
    }
    // faroles apagados (se encienden lentamente en el menú)
    [40, 120, 300, 372].forEach((x, i) => {
      sil.fillRect(x - 1.5, 420, 3, 80);
      const glow = scene.add.circle(x, 414, 40, 0xffb347, 0).setDepth(1.5);
      const core = scene.add.circle(x, 414, 9, 0xffe6a8, 0).setDepth(1.51);
      P.lights.push({ glow, core, ph: i * 1.3 });
    });
    // muro frontal
    sil.fillStyle(0x04060e, 1);
    sil.fillRect(0, 500, W, 100);
    return P;
  }

  function updateMenuBackdrop(P, t, lit) {
    twinkle(P.stars, t);
    P.moon.glow.setAlpha(0.05 + 0.02 * Math.sin(t * 0.8));
    P.lights.forEach(l => {
      const f = 0.85 + 0.15 * Math.sin(t * 3 + l.ph);
      l.glow.setAlpha(lit * 0.22 * f);
      l.core.setAlpha(lit * 0.75 * f);
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Texturas de partículas                                             */
  /* ------------------------------------------------------------------ */
  function ensureTextures(scene) {
    if (!scene.textures.exists('spark')) {
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      for (let r = 12; r > 0; r--) {
        const a = 1 - r / 12;
        g.fillStyle(0xffffff, a * a * 0.5);
        g.fillCircle(12, 12, r);
      }
      g.fillStyle(0xffffff, 1);
      g.fillCircle(12, 12, 2.4);
      g.generateTexture('spark', 24, 24);
      g.destroy();
    }
    if (!scene.textures.exists('nota')) {
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(0, 0, 20, 20, 6);
      g.generateTexture('nota', 20, 20);
      g.destroy();
    }
    if (!scene.textures.exists('brasa')) {
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(4, 4, 4);
      g.generateTexture('brasa', 8, 8);
      g.destroy();
    }
  }

  window.Arte = {
    PAL, W, H, rnd,
    stars, twinkle, moon,
    plazaGrande, updatePlaza,
    andes, updateAndes,
    menuBackdrop, updateMenuBackdrop,
    ensureTextures
  };
})();
