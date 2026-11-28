/* ==========================================================================
   HÉROE — EL CHULLA (rediseño)
   Silueta reconocible de Quito: sombrero de paño de ala ancha con cinta roja,
   levita azul con vuelta amarilla y solapas, bufanda roja al viento, pantalón
   oscuro con zapatos lustrados y un tambor colgado al pecho que toca con dos
   baquetas.

   Qué cambió respecto a la versión anterior:
     · contorno oscuro + sombra / luz en cada pieza (se lee mejor a escala chica)
     · cabeza más grande y expresiva: la cara se redibuja según el estado
       (normal, parpadeo, feliz, golpe, celebración) y los ojos siguen el carril
     · brazos articulados (hombro + codo); cada pulsación golpea el tambor con la
       baqueta del lado del carril (carriles 0-1 izquierda, 2-3 derecha)
     · bufanda con cola independiente que ondea con la energía
     · reacciona a la batería del nivel: golpe(tipo, fuerza)
         bombo -> el cuerpo se clava al suelo · caja -> salta el sombrero y
         ondea la bufanda · hat -> pequeño tic de cabeza y destello del parche
       (si el jugador no está pulsando, además acompaña la batería con baquetazos)

   API pública (igual que antes): setScale, update, setEnergy, look, hit, combo,
   hurt, focus, celebrate, destroy; campos root, body, energy, beatPeriod.
   Nuevo: golpe(tipo, fuerza) y tocar(carril, fuerza) -> baquetazo.
   ========================================================================== */
(function () {
  'use strict';

  const C = {
    linea: 0x0b1020,
    piel: 0xf2c6a0, pielSombra: 0xd49b74, rubor: 0xe8806f,
    saco: 0x2d52c8, sacoOscuro: 0x1a307f, sacoClaro: 0x4a76ec,
    vuelta: 0xf6c94e, vueltaOscura: 0xc99a22,
    camisa: 0xfaf6ea,
    pantalon: 0x151c38, pantalonLuz: 0x283257,
    zapato: 0x0a0d1a,
    cinta: 0xd62828, cintaOscura: 0x9c1b1b,
    sombrero: 0x1b2140, sombreroLuz: 0x3a4575, sombreroSombra: 0x0f1328,
    madera: 0xc79a55, maderaOscura: 0x8a6231, maderaLuz: 0xe9c88a,
    tambor: 0xb4532a, tamborLuz: 0xd9743c, tamborOscuro: 0x7a3318, parche: 0xf3e6c4,
    oro: 0xffd479, pelo: 0x1a1410, boca: 0x8c4a3c
  };

  const HEAD_Y = -66;   // cuello (pivote de la cabeza)
  const HAT_Y = -21.5;    // centro del ala, relativo al cuello

  /** Polígono relleno con contorno opcional. pts = [x0,y0,x1,y1,...] */
  function poly(g, pts, fill, alpha, line) {
    g.fillStyle(fill, alpha == null ? 1 : alpha);
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillPath();
    if (line) {
      g.lineStyle(1.1, C.linea, 0.85);
      g.strokePath();
    }
  }

  /** Línea gruesa con contorno (miembros). pts = [x0,y0,...] */
  function limb(g, pts, w, color) {
    const path = () => {
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.strokePath();
    };
    g.lineStyle(w + 2.4, C.linea, 0.9); path();
    g.lineStyle(w, color, 1); path();
    // juntas redondeadas
    for (let i = 0; i < pts.length; i += 2) {
      g.fillStyle(C.linea, 0.9); g.fillCircle(pts[i], pts[i + 1], w / 2 + 1.2);
    }
    for (let i = 0; i < pts.length; i += 2) {
      g.fillStyle(color, 1); g.fillCircle(pts[i], pts[i + 1], w / 2);
    }
  }

  class Heroe {
    constructor(scene, x, y, opts) {
      opts = opts || {};
      this.scene = scene;
      this.scale = opts.scale || 1;
      this.state = 'idle';
      this.t = 0;
      this.energy = 0;
      this.lookX = 0;
      this.targetLook = 0;
      this.headDip = 0;
      this.scarfKick = 0;
      this.glowKick = 0;
      this.strike = [0, 0];      // golpe de cada baqueta (0 izq, 1 der)
      this.drumPulse = 0;
      this.lastPress = -9;
      this._alt = 0;
      this.expr = 'idle';
      this.exprUntil = 0;
      this.nextBlink = 1.5 + Math.random() * 2;
      this._faceKey = '';

      const c = scene.add.container(x, y).setDepth(opts.depth || 2);
      this.root = c;

      // sombra en el suelo
      this.sombra = scene.add.ellipse(0, 0, 58, 12, 0x000000, 0.45);
      c.add(this.sombra);

      // body: respiración y saltos · rig: pose y golpes de batería (pivote en los pies)
      this.body = scene.add.container(0, 0);
      c.add(this.body);
      this.rig = scene.add.container(0, 0);
      this.body.add(this.rig);

      // aura de energía (detrás de todo)
      this.auraOuter = scene.add.circle(0, -54, 48, 0xffc766, 0);
      this.auraInner = scene.add.circle(0, -54, 29, 0xfff0c0, 0);
      this.rig.add([this.auraOuter, this.auraInner]);

      this.scarfTail = this.drawScarfTail();
      this.rig.add(this.scarfTail);

      this.legs = this.drawLegs();
      this.rig.add(this.legs);

      this.torso = this.drawTorso();
      this.rig.add(this.torso);

      this.drum = this.drawDrum();
      this.rig.add(this.drum);

      this.armBack = this.drawArm(true);
      this.rig.add(this.armBack);

      this.headC = scene.add.container(0, HEAD_Y);
      this.face = scene.add.graphics();
      this.hat = this.drawHat();
      this.headC.add([this.face, this.hat]);
      this.rig.add(this.headC);
      this.drawFace('idle', false);

      this.arm = this.drawArm(false);
      this.rig.add(this.arm);

      this.setScale(this.scale);
      this.idleTween = null;
      this.startIdle();
    }

    /* ------------------------------ piezas ------------------------------ */
    drawLegs() {
      const g = this.scene.add.graphics();
      [-7, 7].forEach((x, i) => {
        // pierna
        g.fillStyle(C.pantalon, 1);
        g.fillRoundedRect(x - 5.5, -29, 11, 24, 3);
        g.fillStyle(C.pantalonLuz, 1);
        g.fillRect(x - 3.6, -28, 2, 21);
        g.lineStyle(1.1, C.linea, 0.85);
        g.strokeRoundedRect(x - 5.5, -29, 11, 24, 3);
        // zapato lustrado, punta hacia afuera
        const dir = i === 0 ? -1 : 1;
        g.fillStyle(C.zapato, 1);
        g.fillEllipse(x + dir * 1.8, -3.2, 15, 8);
        g.lineStyle(1, C.linea, 0.9);
        g.strokeEllipse(x + dir * 1.8, -3.2, 15, 8);
        g.fillStyle(0xffffff, 0.28);
        g.fillEllipse(x + dir * 1.2 - 1.5, -5, 6, 2);
      });
      return g;
    }

    drawTorso() {
      const g = this.scene.add.graphics();
      // levita
      poly(g, [-17, -65, 17, -65, 20, -52, 21, -27, -21, -27, -20, -52], C.saco, 1, true);
      // luz a la izquierda, sombra a la derecha
      poly(g, [-17, -65, -12, -65, -14, -50, -15, -28, -20.5, -28, -19.6, -52], C.sacoClaro, 0.75);
      poly(g, [9, -65, 17, -65, 20, -52, 20.6, -28, 11, -28, 13, -50], C.sacoOscuro, 0.85);
      // vuelta amarilla en el borde inferior
      poly(g, [-21, -31, 21, -31, 21, -27, -21, -27], C.vuelta, 1);
      g.fillStyle(C.vueltaOscura, 1);
      g.fillRect(-21, -28.6, 42, 1.6);
      // camisa y solapas
      poly(g, [-7, -65, 7, -65, 0, -44], C.camisa, 1);
      poly(g, [-17, -65, -7, -65, 0, -44, -9.5, -39, -16, -52], C.sacoClaro, 1, true);
      poly(g, [17, -65, 7, -65, 0, -44, 9.5, -39, 16, -52], C.saco, 1, true);
      g.lineStyle(1, C.vuelta, 0.95);
      g.beginPath(); g.moveTo(-7, -65); g.lineTo(0, -44); g.lineTo(7, -65); g.strokePath();
      // costura central y botones
      g.lineStyle(1, C.linea, 0.45);
      g.beginPath(); g.moveTo(0, -44); g.lineTo(0, -30); g.strokePath();
      // correas del tambor sobre los hombros
      poly(g, [-12.5, -65, -8, -65, -12, -43, -17.5, -43], C.cinta, 1, true);
      poly(g, [12.5, -65, 8, -65, 12, -43, 17.5, -43], C.cinta, 1, true);
      g.fillStyle(C.vuelta, 1);
      g.fillRect(-10.4, -57, 2.2, 1.3);
      g.fillRect(8.2, -57, 2.2, 1.3);
      // bufanda al cuello
      g.fillStyle(C.linea, 0.9);
      g.fillRoundedRect(-12.4, -70, 24.8, 9.2, 4.6);
      g.fillStyle(C.cinta, 1);
      g.fillRoundedRect(-11.5, -69.2, 23, 7.4, 3.7);
      g.fillStyle(C.cintaOscura, 1);
      g.fillRoundedRect(-11.5, -64.4, 23, 2.6, 1.3);
      g.fillStyle(C.vuelta, 1);
      g.fillRect(-11, -66.7, 22, 1.2);
      g.fillStyle(0xffffff, 0.3);
      g.fillRoundedRect(-9, -68.6, 12, 1.4, 0.7);
      // cola frontal de la bufanda
      poly(g, [-4.2, -63, 4.8, -63, 6.2, -45, -3, -45], C.cinta, 1, true);
      poly(g, [-3.8, -52.5, 5.6, -52.5, 5.8, -50.5, -3.5, -50.5], C.vuelta, 1);
      g.lineStyle(1.2, C.cintaOscura, 1);
      for (let fx = -2; fx <= 5; fx += 2.3) {
        g.beginPath(); g.moveTo(fx, -45); g.lineTo(fx + 0.4, -42.2); g.strokePath();
      }
      return g;
    }

    drawScarfTail() {
      // cola trasera de la bufanda: pivota en el cuello y ondea
      const c = this.scene.add.container(8, -63);
      const g = this.scene.add.graphics();
      poly(g, [0, -1.5, 13, -4, 24, -0.5, 27, 6, 17, 4, 9, 7.5, 1, 5], C.cinta, 1, true);
      poly(g, [14, -3.4, 18, -2.6, 20.5, 4.4, 16.5, 3.8], C.vuelta, 1);
      poly(g, [1, 3, 9, 5.5, 10, 7.5, 1, 5.5], C.cintaOscura, 0.9);
      c.add(g);
      c.rotation = -0.15;
      return c;
    }

    /**
     * Brazo articulado: hombro -> codo (contenedor `fore`) -> mano con baqueta.
     * El antebrazo gira en el codo para golpear el parche. left=true es el izquierdo.
     */
    drawArm(left) {
      const sc = this.scene, s = left ? -1 : 1;
      const c = sc.add.container(s * 15, -62);
      const g = sc.add.graphics();
      limb(g, [0, 0, s * 9, 9], 7.8, left ? C.sacoOscuro : C.saco);
      g.fillStyle(C.sacoClaro, left ? 0.35 : 0.7);
      g.fillCircle(s * 0.6, 0.2, 3.2);

      const fore = sc.add.container(s * 9, 9);
      const f = sc.add.graphics();
      limb(f, [0, 0, -s * 9, -4], 7, left ? C.sacoOscuro : C.saco);
      // baqueta: pasa por la mano y termina en una cabeza redonda
      f.lineStyle(3.4, C.linea, 0.9);
      f.beginPath(); f.moveTo(-s * 4.4, -9.4); f.lineTo(-s * 14.5, 4); f.strokePath();
      f.lineStyle(2, C.maderaLuz, 1);
      f.beginPath(); f.moveTo(-s * 4.4, -9.4); f.lineTo(-s * 14.5, 4); f.strokePath();
      f.fillStyle(C.linea, 0.9); f.fillCircle(-s * 14.8, 4.3, 2.8);
      f.fillStyle(C.madera, 1); f.fillCircle(-s * 14.8, 4.3, 2.1);
      f.fillStyle(C.maderaLuz, 1); f.fillCircle(-s * 15.4, 3.6, 0.8);
      // puño con vuelta amarilla y mano
      f.fillStyle(C.vuelta, 1); f.fillCircle(-s * 6.3, -3.2, 4);
      f.fillStyle(C.piel, 1); f.fillCircle(-s * 9, -4.4, 3.8);
      f.lineStyle(1, C.linea, 0.85); f.strokeCircle(-s * 9, -4.4, 3.8);
      f.fillStyle(C.pielSombra, 1); f.fillCircle(-s * 7.6, -6.5, 1.6);   // pulgar
      fore.add(f);

      c.add([g, fore]);
      if (left) this.foreL = fore; else this.foreR = fore;
      return c;
    }

    /** Tambor colgado al pecho: casco de madera, cuerdas, aros dorados y parche. */
    drawDrum() {
      const sc = this.scene;
      const c = sc.add.container(0, 0);
      const g = sc.add.graphics();
      const cy = -27.5, rx = 17.5, ry = 4.8;
      const lowerArc = (color, w, a) => {
        g.lineStyle(w, color, a);
        g.beginPath();
        for (let i = 0; i <= 14; i++) {
          const th = Math.PI * i / 14;
          const px = rx * Math.cos(th), py = cy + ry * Math.sin(th);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.strokePath();
      };
      // casco
      g.fillStyle(C.tambor, 1);
      g.fillEllipse(0, cy, rx * 2, ry * 2);
      g.fillRect(-rx, -44, rx * 2, 16.5);
      g.fillStyle(C.tamborLuz, 0.85);
      g.fillRect(-rx, -44, 6.5, 16.5);
      g.fillStyle(C.tamborOscuro, 0.75);
      g.fillRect(rx - 7, -44, 7, 16.5);
      // cuerdas de tensión (rombos)
      g.lineStyle(1.3, C.camisa, 0.9);
      [0, 1].forEach(k => {
        g.beginPath();
        for (let i = 0; i <= 6; i++) {
          const x = -16 + i * (32 / 6);
          const y = (i + k) % 2 ? -41 : -30.5;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.strokePath();
      });
      // contorno y aro inferior dorado
      lowerArc(C.linea, 3.6, 0.9);
      lowerArc(C.vuelta, 2, 1);
      g.lineStyle(1.2, C.linea, 0.9);
      g.beginPath(); g.moveTo(-rx, -44); g.lineTo(-rx, cy); g.strokePath();
      g.beginPath(); g.moveTo(rx, -44); g.lineTo(rx, cy); g.strokePath();
      c.add(g);

      // parche (se aplasta un poco con cada golpe)
      const head = sc.add.container(0, -44);
      const h = sc.add.graphics();
      h.fillStyle(C.vuelta, 1); h.fillEllipse(0, 0.6, rx * 2 + 1, 10.4);
      h.fillStyle(C.parche, 1); h.fillEllipse(0, 0, rx * 2 - 1.5, 8.6);
      h.lineStyle(1.1, C.linea, 0.9); h.strokeEllipse(0, 0.3, rx * 2 + 1, 10.4);
      h.lineStyle(1, C.maderaOscura, 0.5); h.strokeEllipse(0, 0, rx * 2 - 6.5, 6.2);
      h.fillStyle(0xffffff, 0.55); h.fillEllipse(-6, -1.4, 9, 1.8);
      head.add(h);
      c.add(head);
      this.drumHead = head;

      // brillo del parche: crece con la energía y con cada golpe
      this.instrGlow = sc.add.ellipse(0, -44, 38, 13, 0xffd479, 0);
      c.add(this.instrGlow);
      return c;
    }

    drawHat() {
      // sombrero de paño: ala ancha, copa con hendidura, cinta roja y hebilla
      const c = this.scene.add.container(0, HAT_Y);
      const g = this.scene.add.graphics();
      // ala
      g.fillStyle(C.sombreroSombra, 1);
      g.fillEllipse(0, 1.6, 47, 9.5);
      g.fillStyle(C.sombrero, 1);
      g.fillEllipse(0, 0, 47, 9.5);
      g.lineStyle(1.1, C.linea, 0.9);
      g.strokeEllipse(0, 0, 47, 9.5);
      g.lineStyle(1.1, C.sombreroLuz, 0.65);
      g.strokeEllipse(0, -0.5, 42, 7.2);
      // copa
      const crown = [-11.6, -1.5, -12.2, -9, -9.2, -14.6, -4.4, -16.6, 0, -13.6, 4.4, -16.6, 9.2, -14.6, 12.2, -9, 11.6, -1.5];
      poly(g, crown, C.sombrero, 1, true);
      poly(g, [-11.6, -1.5, -12.2, -9, -9.2, -14.6, -6.2, -14.2, -8, -9, -7.6, -1.5], C.sombreroLuz, 0.7);
      poly(g, [6, -15, 9.2, -14.6, 12.2, -9, 11.6, -1.5, 8.6, -1.5, 9.4, -9], C.sombreroSombra, 0.6);
      // cinta y hebilla
      g.fillStyle(C.cinta, 1);
      g.fillRect(-11.9, -6.2, 23.8, 4.4);
      g.fillStyle(C.cintaOscura, 1);
      g.fillRect(-11.9, -3, 23.8, 1.2);
      g.lineStyle(0.9, C.linea, 0.8);
      g.strokeRect(-11.9, -6.2, 23.8, 4.4);
      g.fillStyle(C.oro, 1);
      g.fillRoundedRect(-1.6, -6.6, 3.2, 5.4, 1);
      c.add(g);
      return c;
    }

    /**
     * Cara completa (se redibuja sólo cuando cambia la expresión o la mirada).
     * Coordenadas con el cuello en (0,0): centro de la cara en (0,-11).
     */
    drawFace(expr, blink) {
      const g = this.face;
      g.clear();
      const look = this.lookX || 0;
      const happy = expr === 'happy' || expr === 'celebrate';
      const hurt = expr === 'hurt';

      // cuello y orejas
      g.fillStyle(C.pielSombra, 1);
      g.fillRect(-3.8, -3.5, 7.6, 5.5);
      [-1, 1].forEach(s => {
        g.fillStyle(C.piel, 1); g.fillCircle(s * 10.6, -10.5, 2.8);
        g.lineStyle(0.9, C.linea, 0.7); g.strokeCircle(s * 10.6, -10.5, 2.8);
        g.fillStyle(C.pielSombra, 1); g.fillCircle(s * 10.8, -10.5, 1.3);
      });
      // cara con media luna de sombra a la derecha
      g.fillStyle(C.pielSombra, 1);
      g.fillEllipse(0, -11, 21.5, 23.5);
      g.fillStyle(C.piel, 1);
      g.fillEllipse(-1.2, -11.6, 19.2, 22.4);
      g.lineStyle(1.1, C.linea, 0.8);
      g.strokeEllipse(0, -11, 21.5, 23.5);
      // patillas
      g.fillStyle(C.pelo, 1);
      g.fillEllipse(-9.6, -15, 3.4, 8);
      g.fillEllipse(9.6, -15, 3.4, 8);
      // sombra del ala sobre la frente
      g.fillStyle(0x000000, 0.22);
      g.fillEllipse(0, -17.6, 20, 5.4);
      // mejillas
      g.fillStyle(C.rubor, happy ? 0.55 : 0.32);
      g.fillCircle(-6.8, -5.4, 2.5);
      g.fillCircle(6.8, -5.4, 2.5);
      // nariz
      g.fillStyle(C.pielSombra, 1);
      g.fillCircle(0.6, -6.9, 1.4);
      g.fillStyle(0xffffff, 0.35);
      g.fillCircle(0.1, -7.5, 0.55);

      // ojos y cejas
      const ey = -10.6;
      [-1, 1].forEach(s => {
        const ex = s * 5.3;
        if (blink) {
          g.lineStyle(1.5, C.linea, 1);
          g.beginPath(); g.moveTo(ex - 2.5, ey + 0.6); g.lineTo(ex + 2.5, ey + 0.6); g.strokePath();
        } else if (happy) {
          g.lineStyle(1.7, C.linea, 1);
          g.beginPath(); g.arc(ex, ey + 1.7, 2.6, Math.PI, 0, false); g.strokePath();
        } else if (hurt) {
          g.lineStyle(1.6, C.linea, 1);
          g.beginPath();
          g.moveTo(ex - s * 2.6, ey - 1.9); g.lineTo(ex + s * 1.5, ey); g.lineTo(ex - s * 2.6, ey + 1.9);
          g.strokePath();
        } else {
          g.fillStyle(0xffffff, 1);
          g.fillEllipse(ex, ey, 6, 7);
          g.lineStyle(0.9, C.linea, 0.7);
          g.strokeEllipse(ex, ey, 6, 7);
          g.fillStyle(0x14202e, 1);
          g.fillCircle(ex + look * 0.9, ey + 0.4, 2);
          g.fillStyle(0xffffff, 1);
          g.fillCircle(ex + look * 0.9 + 0.7, ey - 0.5, 0.75);
        }
        // cejas
        g.lineStyle(1.8, C.pelo, 1);
        g.beginPath();
        if (hurt) { g.moveTo(ex - s * 3, ey - 4.2); g.lineTo(ex + s * 2.6, ey - 6.2); }
        else if (happy) { g.moveTo(ex - 2.8, ey - 5.6); g.lineTo(ex + 2.8, ey - 6.2); }
        else { g.moveTo(ex - 2.8, ey - 4.8); g.lineTo(ex + 2.8, ey - 5.3); }
        g.strokePath();
      });

      // bigote y boca
      g.fillStyle(C.pelo, 1);
      g.fillEllipse(-2.6, -4.3, 5.4, 2.4);
      g.fillEllipse(2.6, -4.3, 5.4, 2.4);
      if (happy) {
        g.fillStyle(0x6b1f1f, 1);
        g.beginPath(); g.arc(0, -2.7, 3.8, 0, Math.PI, false); g.closePath(); g.fillPath();
        g.fillStyle(C.camisa, 1); g.fillRect(-3, -2.8, 6, 1.4);
        g.fillStyle(0xe8737a, 1); g.fillEllipse(0, -0.2, 3.6, 1.7);
      } else if (hurt) {
        g.lineStyle(1.3, C.boca, 1);
        g.beginPath(); g.arc(0, 1.2, 2.8, 1.15 * Math.PI, 1.85 * Math.PI, false); g.strokePath();
        // gota de sudor
        g.fillStyle(0x9fdcff, 1); g.fillEllipse(12.6, -19, 3.2, 4.8);
        g.fillStyle(0xffffff, 0.8); g.fillCircle(12, -19.6, 0.6);
      } else {
        g.lineStyle(1.3, C.boca, 1);
        g.beginPath(); g.arc(0, -3.6, 3, 0.2 * Math.PI, 0.8 * Math.PI, false); g.strokePath();
      }
    }

    /* ---------------------------- animaciones ---------------------------- */
    setScale(s) {
      this.baseScale = s;
      this.root.setScale(s);
    }

    startIdle() {
      if (this.idleTween) this.idleTween.stop();
      this.body.y = 0;
      this.idleTween = this.scene.tweens.add({
        targets: this.body,
        y: -3,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    /** Gobierna cada frame: respiración, aura, bufanda, parpadeo y expresión. */
    update(dt, songTime) {
      this.t += dt;
      const beat = this.beatPeriod || 0.4471;
      const phase = songTime != null ? ((songTime / beat) % 1 + 1) % 1 : 0;
      const pump = Math.max(0, 1 - phase * 4) * this.energy;

      // aura y brillo del parche
      const a = 0.10 + this.energy * 0.32 + pump * 0.25;
      this.auraOuter.setAlpha(a * 0.7);
      this.auraInner.setAlpha(a);
      const auraS = 1 + pump * 0.18 + this.energy * 0.25;
      this.auraOuter.setScale(auraS);
      this.auraInner.setScale(auraS);
      this.glowKick *= Math.exp(-dt * 10);
      this.drumPulse *= Math.exp(-dt * 12);
      this.strike[0] *= Math.exp(-dt * 16);
      this.strike[1] *= Math.exp(-dt * 16);
      this.drumHead.scaleY = 1 - 0.2 * this.drumPulse;
      this.instrGlow.setAlpha(Math.min(0.9, 0.04 + this.energy * 0.3 + pump * 0.22 + this.glowKick + this.drumPulse * 0.5));
      this.instrGlow.setScale(1 + pump * 0.08 + this.drumPulse * 0.12);

      // bufanda al viento
      this.scarfKick *= Math.exp(-dt * 7);
      this.scarfTail.rotation = -0.15
        + Math.sin(this.t * 6.5) * (0.08 + this.energy * 0.2)
        - this.scarfKick * 0.55;

      // brazos (la celebración los anima con tweens)
      if (this.state !== 'celebrate') {
        const sway = Math.sin(this.t * 1.9) * 0.025;
        this.arm.rotation = -0.03 - pump * 0.05 + sway;
        this.armBack.rotation = 0.03 + pump * 0.05 - sway;
        // baquetazo: el antebrazo gira en el codo y la baqueta baja al parche
        this.foreR.rotation = -0.5 * this.strike[1] - 0.05 * pump;
        this.foreL.rotation = 0.5 * this.strike[0] + 0.05 * pump;
      }

      // cabeza: mirada, inclinación y rebote con el pulso
      this.lookX += ((this.targetLook || 0) - this.lookX) * Math.min(1, dt * 8);
      this.headDip *= Math.exp(-dt * 14);
      this.headC.rotation = this.lookX * 0.05;
      this.headC.y = HEAD_Y + this.headDip - pump * 1.4;

      // expresión y parpadeo (se redibuja sólo si algo cambió)
      if (this.state !== 'celebrate') {
        const want = this.t < this.exprUntil ? this.expr : 'idle';
        let blink = false;
        if (this.t >= this.nextBlink) {
          blink = this.t < this.nextBlink + 0.12;
          if (!blink) this.nextBlink = this.t + 2.2 + Math.random() * 2.6;
        }
        const key = want + (blink && want === 'idle' ? ':b' : '') + ':' + Math.round(this.lookX * 2);
        if (key !== this._faceKey) {
          this._faceKey = key;
          this.drawFace(want, blink && want === 'idle');
        }
      }
    }

    setEnergy(v) {
      this.energy = Phaser.Math.Clamp(v, 0, 1);
    }

    /** Mira hacia un carril (-1 izquierda … 1 derecha). */
    look(lane) {
      this.targetLook = (lane - 1.5) / 1.8;
    }

    /** Baquetazo del jugador: carriles 0-1 usan la mano izquierda, 2-3 la derecha. */
    tocar(col, fuerza) {
      const v = Math.min(1, fuerza == null ? 1 : fuerza);
      this.lastPress = this.t;
      this.drumPulse = Math.max(this.drumPulse, v);
      this.headDip = Math.max(this.headDip, 1.6 * v);
      if (this.state === 'celebrate') return;
      this.strike[col < 2 ? 0 : 1] = v;
    }

    /** Reacción a un golpe de batería del nivel. tipo: 0 bombo · 1 caja · 2 hat. */
    golpe(tipo, fuerza) {
      if (this.state === 'celebrate') return;
      const sc = this.scene;
      const s = Math.min(1, fuerza || 0.5);
      // si el jugador no está tocando, el héroe acompaña la batería con las baquetas
      if (tipo < 2 && s >= 0.5 && this.t - this.lastPress > 0.4) {
        this._alt ^= 1;
        this.strike[this._alt] = 0.55 * s;
        this.drumPulse = Math.max(this.drumPulse, 0.3 * s);
      }
      if (tipo === 0) {
        sc.tweens.killTweensOf(this.rig);
        this.rig.setScale(1, 1);
        sc.tweens.add({
          targets: this.rig,
          scaleX: 1 + 0.035 * s, scaleY: 1 - 0.05 * s,
          duration: 55, yoyo: true, ease: 'Quad.easeOut',
          onComplete: () => this.rig.setScale(1, 1)
        });
        sc.tweens.killTweensOf(this.sombra);
        this.sombra.setScale(1, 1);
        sc.tweens.add({ targets: this.sombra, scaleX: 1.12, duration: 70, yoyo: true });
      } else if (tipo === 1) {
        sc.tweens.killTweensOf(this.hat);
        this.hat.y = HAT_Y; this.hat.rotation = 0;
        sc.tweens.add({
          targets: this.hat,
          y: HAT_Y - 1.5 - 2.5 * s, rotation: -0.1 * s,
          duration: 60, yoyo: true, ease: 'Quad.easeOut',
          onComplete: () => { this.hat.y = HAT_Y; this.hat.rotation = 0; }
        });
        this.scarfKick = Math.max(this.scarfKick, s);
      } else {
        this.headDip = Math.max(this.headDip, 1.2 * s);
        this.glowKick = Math.max(this.glowKick, 0.45 * s);
      }
    }

    hit(col, quality) {
      const scene = this.scene;
      const perfect = quality === 'perfect';
      // salto breve y destello
      scene.tweens.killTweensOf(this.body);
      this.body.setScale(1, 1);
      scene.tweens.add({
        targets: this.body,
        scaleX: perfect ? 1.10 : 1.06,
        scaleY: perfect ? 0.92 : 0.96,
        duration: 70,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.body.setScale(1);
          this.startIdle();
        }
      });
      this.headDip = perfect ? 4 : 2.5;
      this.state = 'hit';
      this.energy = Math.min(1, this.energy + (perfect ? 0.18 : 0.11));
      if (perfect) { this.expr = 'happy'; this.exprUntil = this.t + 0.32; }
    }

    combo(level) {
      const scene = this.scene;
      this.state = 'combo';
      this.body.angle = 0;
      scene.tweens.add({
        targets: this.body,
        angle: { from: -6, to: 0 },
        duration: 260,
        ease: 'Back.easeOut'
      });
      this.energy = Math.min(1, this.energy + 0.08);
      this.expr = 'happy'; this.exprUntil = this.t + 0.5;
    }

    hurt() {
      const scene = this.scene;
      this.state = 'hurt';
      scene.tweens.add({
        targets: this.body,
        angle: { from: 7, to: 0 },
        duration: 260,
        ease: 'Sine.easeOut'
      });
      this.body.setAlpha(0.75);
      scene.tweens.add({ targets: this.body, alpha: 1, duration: 260 });
      this.energy = Math.max(0, this.energy - 0.22);
      this.expr = 'hurt'; this.exprUntil = this.t + 0.55;
    }

    focus(on) {
      this.state = on ? 'focus' : 'idle';
      const scene = this.scene;
      scene.tweens.add({
        targets: this.sombra,
        scaleX: on ? 1.15 : 1,
        duration: 300
      });
    }

    celebrate() {
      const scene = this.scene;
      this.state = 'celebrate';
      this.drawFace('celebrate', false);
      this.foreL.rotation = 0; this.foreR.rotation = 0;
      if (this.idleTween) this.idleTween.pause();
      this.energy = 1;
      scene.tweens.add({
        targets: this.body,
        y: -14,
        duration: 260,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      // brazos arriba con las baquetas en alto
      scene.tweens.add({
        targets: this.arm,
        rotation: { from: -2.35, to: -2.95 },
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      scene.tweens.add({
        targets: this.armBack,
        rotation: { from: 2.3, to: 2.9 },
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    destroy() {
      this.root.destroy();
    }
  }

  window.Heroe = Heroe;
})();
