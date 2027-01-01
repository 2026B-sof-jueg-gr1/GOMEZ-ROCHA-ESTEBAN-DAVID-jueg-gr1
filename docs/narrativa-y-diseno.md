# El Último Chulla — Narrativa, identidad y diseño

> Documento de la Misión 1 («El Alma del Juego»). Describe la identidad narrativa, visual y
> ludonarrativa de **El Último Chulla: El Resplandor de Quito** tal como está implementada en
> el repositorio. No sustituye al [`GDD.md`](./GDD.md), que detalla la implementación técnica.

---

## 1. Identidad y concepto

### 1.1 Nombre comercial

**El Último Chulla: El Resplandor de Quito**

El nombre ya estaba consolidado en el proyecto (menú del juego, `docs/GDD.md`, página de
presentación y la URL de itch.io `guaynaa1508/el-ultimo-chulla`), por lo que se conserva como
nombre comercial definitivo. La forma corta **El Último Chulla** se usa en la landing, el
título del juego y los créditos.

- **Género:** juego de ritmo arcade con marco narrativo.
- **Plataforma:** navegador de escritorio y móvil (HTML5 + Phaser 3.80.1).
- **Modo:** un jugador, dos niveles musicales.
- **Duración de una partida completa:** aproximadamente 72 s + 90 s de música, más
  introducción, menús, transición y final.

### 1.2 Logline

> **Encarna al último Chulla, guardián del compás quiteño, y toca el ritmo de canciones
> ecuatorianas para encender, nota a nota, la luz de Quito frente al apagón.**

Cumple los cuatro elementos pedidos:

| Elemento | Respuesta |
|---|---|
| Protagonista / papel del jugador | El último Chulla, guardián de la memoria y del compás de la ciudad; el jugador es quien ejecuta el ritmo. |
| Misión | Recuperar dos fragmentos de luz: el Centro Histórico (Plaza Grande) y los Andes quiteños (Panecillo y Cruz Loma). |
| Obstáculo | La oscuridad del apagón y la exigencia rítmica: acertar cada nota en su ventana de precisión, incluidas las notas sostenidas. |
| Lo que lo hace especial | Cada acierto enciende literalmente la ciudad ilustrada; la música ecuatoriana es la mecánica y no un simple fondo. |

### 1.3 Lore

**Quito, una noche cualquiera de apagón.**

Quito siempre tuvo una luz propia: la de sus ventanas encendidas al anochecer, la de los
faroles del Centro Histórico, la de las cúpulas que se recortan contra el Pichincha. Pero una
noche la oscuridad empezó a devorarlo todo. Las luces se apagaron una a una, las calles
quedaron en silencio y la ciudad pareció perder sus colores.

En la memoria de la ciudad vive el **Chulla**: figura elegante de sombrero, bufanda y bastón,
que antaño recorría las calles de Quito de serenata en serenata. De todos ellos queda uno, el
**último Chulla**, guardián simbólico del compás y de las canciones que mantienen viva a la
ciudad. Su tambor no es un arma: es un pulso. Cada golpe bien dado despierta una ventana, un
farol, una cúpula; cada nota acertada devuelve un poco de luz.

La oscuridad no se vence de una vez. Se vence en dos tramos:

1. **Plaza Grande — «El Chulla Quiteño».** La plaza duerme a oscuras. Cada golpe del tambor
   despierta una ventana, un farol, una cúpula del Centro Histórico. Al completar la canción
   con el rendimiento mínimo se obtiene el **primer fragmento de luz** y se abre el camino a
   los Andes.
2. **Quito Andino — «Jilguerito» (Yarina).** La luz sube desde la ciudad hacia el Panecillo,
   la Cruz Loma y las montañas. Aquí aparecen las **notas sostenidas**: hay que mantener el
   carril pulsado para que el horizonte termine de encenderse. Completar el nivel reúne el
   **segundo fragmento de luz**.

Cuando ambos fragmentos se unen, la luz recorre Quito y la ciudad vuelve a resplandecer. El
mensaje final del juego lo resume:

> «La luz no vino del cielo: vino de tu gente, de su música y de su memoria.
> Mientras alguien cante, Quito nunca se apagará.»

**Nota de honestidad narrativa:** la historia es una **ficción inspirada en los apagones que ha
vivido Quito**, no un relato documental ni una explicación técnica del sistema eléctrico. La
oscuridad es una fuerza narrativa; en el código no existe un enemigo con inteligencia, combate
ni colisiones. El juego no afirma que la música resuelva un apagón real: usa la música como
metáfora de memoria, comunidad y esperanza.

### 1.4 Identidad visual

La identidad visual ya está implementada en el juego (arte procedural con Phaser y SVG, sin
imágenes externas) y se recoge en la landing page.

#### Paleta de colores

| Uso | Color | Hex |
|---|---|---|
| Noche / fondo profundo | Azul noche | `#050812` |
| Fondo secundario / paneles | Índigo oscuro | `#0b1024` / `#16203e` |
| Luz recuperada (acento principal) | Ámbar / oro | `#f2b33d` |
| Luz cálida / textos destacados | Oro pálido | `#ffe7b0` / `#fff3dc` |
| Texto principal | Blanco cálido | `#f4f1e8` |
| Texto secundario | Azul grisáceo | `#8fa2c0` |
| Carril 1 (D) | Rosa coral | `#ff6b8a` |
| Carril 2 (F) | Ámbar | `#f2b33d` |
| Carril 3 (J) | Cian | `#46e6ff` |
| Carril 4 (K) | Violeta | `#9b7bff` |
| Acento andino / tejido | Rojo, dorado, azul, verde | `#d62828`, `#f2b33d`, `#2b4bb5`, `#1f9e7a` |

La lógica cromática es narrativa: **frío y oscuro = apagón; cálido y dorado = luz recuperada**.
En el nivel 2 el acento pasa del ámbar al cian para señalar el amanecer andino.

#### Tipografía

- **Juego:** `Trebuchet MS` para títulos, puntaje y HUD; `Segoe UI` para textos y ayudas.
  Son fuentes del sistema: no se distribuyen archivos de fuente ni se cargan fuentes externas.
- **Landing page:** pila monoespaciada (`Courier New`, `ui-monospace`) para rótulos, HUD y
  numeración de secciones, y una pila humanista (`Trebuchet MS`, `Segoe UI`) para la lectura
  larga. El contraste entre ambas busca la sensación de consola arcade sin sacrificar
  legibilidad.

#### Estilo gráfico

- **Pixel art / arcade retro** en la landing: bordes escalonados, scanlines suaves, rejilla de
  fondo, estrellas parpadeantes y tipografía de terminal.
- **Arte procedural** en el juego: los escenarios (Plaza Grande, Basílica, Panecillo, Cruz
  Loma, volcanes) se dibujan con gráficos vectoriales, formas y partículas de Phaser, más un
  paisaje SVG generado por código en `js/paisaje.js`. No hay sprites ni imágenes externas.
- **Cultura ecuatoriana:** chakana (cruz andina), franjas de tejido andino, faroles coloniales,
  cúpulas, el Panecillo, el chulla de sombrero y bufanda.

#### Personalidad de la interfaz

- **Cálida y cercana**, con expresiones quiteñas en los juicios y combos: «¡De una!»,
  «¡Chulla!», «¡Qué bestia!», «¡Quito se ilumina!».
- **No punitiva:** no hay vidas ni muerte súbita; los fallos rompen el combo y apagan luz,
  pero la partida siempre llega al final de la canción y se puede reintentar.
- **Accesible:** teclado (`D F J K`) o pantalla táctil, pausa, reinicio, silencio, volumen y
  calidad de efectos configurables, y respeto por `prefers-reduced-motion` en la landing.

#### Elementos visuales representativos

- El **chakana** dorado como marca del juego y símbolo de la landing.
- La **barra de LUZ** (0–100 %) como HUD central.
- Los **cuatro carriles** con sus colores y letras `D F J K`.
- El **Chulla** y su tambor; las **brasas** que viajan del carril a la ciudad al acertar.
- La **Plaza Grande** y el **Panecillo** como los dos paisajes del viaje.

---

## 2. Resonancia ludonarrativa

### 2.1 Por qué la mecánica justifica el propósito educativo y cultural

El juego no explica la música ecuatoriana con textos: la convierte en la acción que el jugador
debe realizar. El propósito cultural se sostiene en cinco relaciones verificables en el código.

#### a) Ritmo musical y jugabilidad

Las notas no están colocadas a ojo: los patrones de `js/niveles.js` se generaron analizando las
grabaciones reales (tempo, fase y ataques medidos por flujo espectral). El nivel 1 tiene
**134.2 BPM** y 139 notas; el nivel 2, **110 BPM** y 120 notas (99 pulsaciones y 21 notas
sostenidas). Además, `js/bateria.js` ancla cada nota al golpe de batería más cercano (bombo,
caja o hi-hat) y ajusta la ventana de precisión según la fuerza del golpe. El reloj de juego es
el `currentTime` del audio, compensado por la latencia de salida: **la música dirige al juego**,
y no al revés. Acertar significa escuchar el compás y responder a él.

#### b) Coordinación y percepción auditiva

El jugador debe coordinar percepción auditiva, lectura visual de la nota que desciende,
selección de carril (cuatro columnas) y motricidad (tecla o toque). Las ventanas de precisión
(perfecto / bien / OK) y las notas sostenidas trabajan la anticipación y el control del tempo.
El fallo no castiga con la muerte: reduce la precisión, rompe la racha y apaga luz, de modo que
el error se convierte en información para volver a intentarlo. Esta progresión de precisión
accesible a dominio gradual es coherente con un uso educativo y con jugadores de distintas
edades.

#### c) Reconocimiento de la música ecuatoriana

Cada nivel está construido sobre una pieza reconocible:

- **«El Chulla Quiteño»** acompaña el recorrido por la Plaza Grande y el Centro Histórico.
- **«Jilguerito» (Yarina)** acompaña el ascenso al Quito Andino, con notas sostenidas que
  acompañan el fraseo melódico.

El jugador no escucha la canción como fondo: la *interpreta*. Repetir un nivel para subir el
rango es, en la práctica, volver a escuchar y reconocer la pieza. La interfaz y los créditos
nombran explícitamente las canciones y a su intérprete, lo que convierte la atribución
cultural en parte de la experiencia.

#### d) Apagones y experiencia del jugador

El contexto de los apagones se traduce en una mecánica concreta: la **barra de LUZ**. Su
cálculo depende del desempeño (precisión, combos y puntaje) y solo un 15 % del avance de la
canción, de modo que la ciudad no se enciende por esperar: se enciende por jugar. La luz del
paisaje, las ventanas, los faroles y las brasas responden a esa barra. El jugador experimenta
simbólicamente lo que el relato propone: la oscuridad no se combate con un arma, se revierte
con acción colectiva y memoria cultural. El apagón deja de ser una noticia y se convierte en
una emoción jugable: impotencia breve ante el fallo y esperanza visible en cada acierto.

#### e) Cómo las acciones refuerzan la narrativa

- **Pulsar una tecla** produce un golpe de tambor sintetizado y hace reaccionar al Chulla: el
  jugador es literalmente quien toca.
- **Acertar** emite chispas y brasas que viajan hacia la ciudad y encienden el escenario.
- **Encadenar combos** (cada 10 notas) dispara mensajes quiteños y una estela de luz.
- **Sostener una nota** mantiene la energía para que el horizonte andino termine de encenderse.
- **Terminar con el umbral mínimo** (40 % de precisión y 40 % de luz) entrega un fragmento de
  luz y desbloquea el siguiente tramo; el final une los dos fragmentos y recorre Quito con una
  onda de luz.

Así, la curva de aprendizaje, el HUD, el arte y el relato cuentan la misma historia: **cada
golpe cuenta, la luz se construye entre todos**.

### 2.2 Justificación académica breve (defendible ante el docente)

> **El Último Chulla: El Resplandor de Quito** es un juego de ritmo cuyo propósito educativo y
> cultural se sostiene en la relación entre mecánica y mensaje. Las notas se derivan del
> análisis de grabaciones reales de música ecuatoriana y se anclan a golpes de batería
> detectados; el jugador debe escuchar, anticipar y ejecutar en cuatro carriles, ejercitando
> coordinación auditivo-motora y reconocimiento rítmico. El fallo no elimina al jugador: reduce
> la luz de la ciudad, una métrica de desempeño que materializa el contexto de los apagones
> quiteños sin trivializarlo. La ficción —un último Chulla que despierta Quito con su tambor—
> da sentido a cada acción: acertar enciende ventanas, faroles y paisajes; sostener una nota
> enciende los Andes. El juego no sustituye la educación musical formal, pero convierte una
> pieza del repertorio ecuatoriano en una experiencia participativa, accesible y repetible, y
> atribuye explícitamente las obras y su intérprete. Su diseño demuestra que un videojuego
> puede ser, a la vez, arcade y vehículo de memoria cultural.

---

## 3. Síntesis de identidad para la landing

| Campo | Valor |
|---|---|
| Nombre | El Último Chulla: El Resplandor de Quito |
| Logline | Encarna al último Chulla, guardián del compás quiteño, y toca el ritmo de canciones ecuatorianas para encender, nota a nota, la luz de Quito frente al apagón. |
| Género | Ritmo arcade con narrativa |
| Niveles | Plaza Grande — «El Chulla Quiteño» · Quito Andino — «Jilguerito» (Yarina) |
| Tono | Esperanzador, cálido, quiteño, retro arcade |
| Lema | «Mientras alguien recuerde la canción, Quito no estará completamente a oscuras.» |
| Público | Familiar / todos los públicos (clasificación orientativa ESRB E · PEGI 3) |

## 4. Referencias de implementación

- Patrones de notas: `game/js/niveles.js` (generados con `game/tools/generar_mapas.py`).
- Anclaje a batería y ventanas: `game/js/bateria.js` y `game/js/drums.js`.
- Reloj, puntuación, luz y rangos: `game/js/juego.js`.
- Escenas narrativas (intro, mapa, transición, final): `game/js/escenas.js`.
- Paisaje procedural: `game/js/paisaje.js`, `game/js/arte.js`, `game/js/heroe.js`.
- Créditos y atribuciones: [`legalidad-y-licencias.md`](./legalidad-y-licencias.md).
