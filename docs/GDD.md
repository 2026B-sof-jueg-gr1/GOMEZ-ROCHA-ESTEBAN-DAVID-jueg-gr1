# Game Design Document — El Último Chulla

> **Estado del documento:** describe la versión web presente en el repositorio. “Implementado” identifica comportamiento comprobable en el código; “propuesta” señala mejoras que no deben interpretarse como funciones ya disponibles. La historia es una ficción inspirada en los apagones de Quito, no un relato documental.

## 1. High Concept

### Ficha técnica

| Campo | Definición |
|---|---|
| Título | **El Último Chulla: El Resplandor de Quito** |
| Género | Juego de ritmo musical, arcade y narrativo |
| Plataforma | Navegador web de escritorio y móvil |
| Tecnología | JavaScript y Phaser 3.80.1; Web Audio API; HTML/CSS |
| Presentación | Juego 2D en formato vertical 400 × 600, adaptado al espacio disponible |
| Público | Personas que disfrutan juegos musicales breves y relatos inspirados en la cultura quiteña |
| Estructura | Un jugador; dos niveles musicales |
| Duración de las pistas | Aproximadamente 72 s y 90 s, además de introducción, menús y resultados |
| Modelo | Experiencia individual para navegador; no se implementan cuentas ni juego en línea |

### Elevator pitch

Cuando un apagón sume a Quito en la oscuridad, el último Chulla recorre la Plaza Grande y los Andes siguiendo el compás de canciones ecuatorianas. Cada nota acertada devuelve luz a la ciudad. El jugador toca cuatro carriles al ritmo de la música, gana precisión y desbloquea el siguiente tramo de la aventura.

### Fantasía del jugador

Sentir que sus acciones musicales despiertan una ciudad conocida. El jugador no restaura la electricidad mediante una explicación técnica: participa en una metáfora fantástica sobre memoria, música y esperanza colectiva.

## 2. Pilares de diseño — MDA

| Pilar | Mecánicas | Dinámicas | Experiencia buscada |
|---|---|---|---|
| **El ritmo devuelve la luz** | Notas sincronizadas con la pista; aciertos elevan la energía visual y la luz; fallos reducen la racha. | El jugador aprende el patrón escuchando, anticipa notas y ve la ciudad responder a su desempeño. | Compromiso, recuperación y esperanza. |
| **Una aventura musical quiteña** | Introducción narrativa, dos escenarios y canciones asociadas a cada tramo. | Se pasa de la Plaza Grande al paisaje andino tras completar el primer nivel. | Identidad local y curiosidad por el siguiente lugar. |
| **Precisión accesible, dominio gradual** | Cuatro carriles, teclado o toque, juicios por precisión, combos y rangos finales. | La práctica mejora el puntaje, la precisión y la luz conseguida. | Accesibilidad inicial con margen para repetir y perfeccionar. |

## 3. Core loop y mecánicas

### Bucle principal

```text
Ver/escuchar la introducción
          ↓
Elegir un nivel disponible en el mapa
          ↓
Escuchar la pista y leer las notas que bajan
          ↓
Pulsar o sostener el carril en el momento correcto
          ↓
Actualizar aciertos, precisión, combo y luz de Quito
          ↓
Terminar la canción → ver resultados → reintentar o continuar
          └── superar el umbral del primer nivel → desbloquear Jilguerito
```

### Mecánicas implementadas

| Mecánica | Funcionamiento |
|---|---|
| Cuatro carriles | Las notas aparecen en cuatro columnas y descienden hacia una línea de golpe. |
| Entrada de ritmo | En computadora se usan `D`, `F`, `J`, `K`, de izquierda a derecha; en celular/tableta se toca la columna. Ratón también puede activar las zonas. |
| Notas simples y sostenidas | Se pulsa para una nota normal; para una nota sostenida se mantiene el carril y se suelta al terminar. Soltarla demasiado pronto la falla. |
| Juicio de precisión | Un acierto se clasifica como perfecto, bien u OK según la distancia temporal a la nota. Las ventanas se ajustan usando golpes de batería analizados. |
| Combo y puntuación | Las rachas elevan el multiplicador y el puntaje; una nota fallada reinicia la racha. |
| Luz y entorno reactivo | La barra de luz combina desempeño y avance de canción; los escenarios y efectos visuales reaccionan a la progresión. |
| Pausa y ajustes | Permite pausar, reiniciar, silenciar y cambiar volumen de música y calidad de efectos visuales. |
| Guardado local | `localStorage` conserva progreso, desbloqueo, mejores resultados y opciones en el mismo navegador. |
| Resultados y rangos | Al terminar se muestran rendimiento, precisión, fallos, luz y rango. Los rangos van desde “Desafinado” hasta “Guardián de la luz”. |

### Victoria y derrota

- **Victoria de nivel:** terminar la canción con al menos **40 % de precisión ponderada** y **40 % de luz**. La precisión pondera perfecto como 1, bien como 0,75 y OK como 0,45; los fallos cuentan como cero. Completar el primer nivel con esos umbrales desbloquea el segundo.
- **Resultado insuficiente:** al terminar por debajo de cualquiera de esos umbrales no se desbloquea el siguiente nivel. El juego muestra resultados y permite volver a intentarlo.
- **No hay derrota inmediata ni vidas:** el código actual no tiene barra de salud, límite de fallos o enemigos que dañen al protagonista. “La sombra apagará la música” funciona como texto narrativo, no como una mecánica separada.

## 4. Mundo, premisa y personajes

### Premisa

En una noche ficticia, los apagones dejan sin luz las calles de Quito y silencian la ciudad. El último Chulla, guardián simbólico de su memoria musical, usa el ritmo para despertar faroles, ventanas y paisajes. Los dos niveles representan la recuperación progresiva de dos fragmentos de luz.

### Protagonista

**El Chulla** es una figura inspirada en la tradición quiteña: elegante, vinculada a la serenata y reconocible por su sombrero y atuendo. En el juego es una representación visual animada que reacciona al ritmo y a las rachas del jugador. La ficción le atribuye un tambor y el poder simbólico de convocar la música; el jugador realiza las entradas rítmicas.

### Actores y amenazas

| Actor | Rol y comportamiento |
|---|---|
| Quito | Escenario reactivo: ventanas, faroles y montañas recuperan brillo según el avance y el desempeño. |
| La oscuridad / la sombra | Fuerza narrativa que representa el apagón. No es un enemigo con IA, combate o colisiones en la versión actual. |
| Notas musicales | Objetivos de ritmo, no personajes: el jugador debe acertarlas en el carril y momento correctos. Fallarlas reduce la precisión y rompe el combo. |
| Jilguerito | Segundo nivel musical asociado a Yarina; no es un personaje controlable independiente. |

## 5. Progresión y niveles

### Progresión general

1. **Introducción:** una secuencia muestra la ciudad iluminada, el apagón y la esperanza que queda en la música. Puede avanzarse o saltarse.
2. **Nivel 1 — Plaza Grande / “El Chulla Quiteño”:** disponible desde el inicio. La pista dura aproximadamente 72 segundos. Superar el umbral de victoria registra el nivel y abre el segundo.
3. **Nivel 2 — Quito Andino / “Jilguerito”:** pista de aproximadamente 90 segundos; el paisaje remite al Panecillo y a las montañas. Completarla reúne el segundo fragmento de luz.
4. **Cierre y repetición:** una pantalla de resultados presenta el rango y permite repetir o volver al mapa. Los récords y el progreso se guardan localmente.

### Boceto funcional — un nivel

```text
┌──────────────────────────── 400 px ────────────────────────────┐
│ LUZ [████████░░░░░░░░░░░░] 40%   PUNTAJE       PRECISIÓN      │
│                                                     pausa / ♪  │
│       D                F                J                K    │
│       │                │                │                │    │
│       │          ■ nota que desciende   │                │    │
│       │                │                ■                │    │
│       │                │                │                │    │
│═══════╪════════════════╪════════════════╪════════════════╪════│
│       [D]              [F]              [J]              [K]  │
│                  línea de golpe / zona táctil                 │
│       Ciudad ilustrada + protagonista; la luz cambia           │
└──────────────────────────── 600 px ────────────────────────────┘
```

- **Meta:** terminar la canción y alcanzar 40 % tanto en precisión como en luz.
- **Obstáculo:** interpretar los patrones musicales y acertar dentro de la ventana temporal; en notas sostenidas se debe conservar la entrada hasta el final.
- **Fallo:** una nota no acertada cuenta como fallo, reinicia la racha y baja el desempeño. No hay colisión física ni muerte del personaje.
- **Variación entre niveles:** cambian la pista, el patrón de notas, el escenario, la paleta y la representación visual. Los datos se anclan a golpes musicales medidos, en lugar de depender de una velocidad arbitraria.

## 6. Dirección de arte, audio y UI/UX

### Arte

La dirección visual usa una paleta nocturna azul y violeta, con oro/ámbar para la luz recuperada y acentos de color por carril. El arte se dibuja principalmente con gráficos vectoriales, formas y efectos de Phaser; no depende de sprites externos para los escenarios principales. La Plaza Grande, las cúpulas, los faroles, el Panecillo y las montañas sitúan el relato en Quito. El protagonista y las partículas reaccionan a golpes y combos.

### Audio

Las pistas son el reloj de referencia para colocar las notas. Los patrones y los golpes de batería se almacenan en JavaScript y se generan/analizan con herramientas Python de `mi-primer-juego/tools/`. El proyecto también sintetiza sonidos de interfaz y efectos con Web Audio. La primera canción se identifica como “El Chulla Quiteño”; la segunda como “Jilguerito” de Yarina.

**Pendiente antes de distribuir:** comprobar y registrar los permisos de uso de cada grabación, arreglo, stem y composición. Que una canción sea tradicional o de dominio popular no vuelve automáticamente libre la grabación concreta incluida. Atribuir a Yarina no sustituye una licencia o autorización.

### UI/UX y accesibilidad

- La composición de juego es vertical y se ajusta al tamaño disponible con escalado FIT; las zonas táctiles cubren cada carril.
- Las teclas `D/F/J/K` aparecen bajo sus carriles; la interfaz también muestra puntaje, precisión, barra de luz, progreso de la canción, pausa y audio.
- La música comienza tras una interacción del jugador para responder a las políticas de reproducción automática de los navegadores.
- El progreso se conserva en el navegador; borrar los datos del sitio puede eliminarlo.
- **Prueba pendiente:** validar tamaño de objetivos, legibilidad, rendimiento, latencia y reproducción de audio en dispositivos/navegadores concretos. La presencia de entrada táctil es una implementación, no una certificación universal de compatibilidad móvil.

## 7. Alcance MVP, herramientas y MoSCoW

### Herramientas y entrega

- **Motor:** Phaser 3.80.1 cargado desde CDN (jsDelivr).
- **Código:** JavaScript, HTML y CSS; Web Audio API para efectos y reproducción.
- **Herramientas de datos:** scripts Python en `tools/` para análisis de audio y generación de patrones.
- **Ejecución:** servir la carpeta raíz mediante HTTP; no se requiere bundler ni instalación de npm para jugar. La descarga de Phaser desde CDN sí requiere conexión, y las pistas locales deben permanecer en `mi-primer-juego/audio/`.

### Matriz MoSCoW

| Prioridad | Alcance |
|---|---|
| **Must have — incluido** | Introducción y menú; mapa con dos niveles; cuatro carriles con teclado/toque; notas simples y sostenidas; música sincronizada; aciertos, fallos, combos, puntaje y barra de luz; resultados y umbrales de victoria; desbloqueo del segundo nivel; pausa, reinicio, volumen/silencio; guardado local; arte reactivo. |
| **Should have — trabajo recomendado** | Probar en móviles y navegadores objetivo; publicar requisitos y controles; optimizar carga/compresión de audio; proporcionar aviso de permisos y atribuciones; revisar legibilidad y latencia en pantalla táctil. |
| **Could have — mejora opcional** | Calibración de latencia por dispositivo; opciones de accesibilidad adicionales; tabla de récords compartida; idiomas adicionales; más niveles y canciones con derechos confirmados. |
| **Won’t have — fuera del MVP actual** | Combate, enemigos con IA, multijugador, cuentas/servidor, compras integradas y mundo abierto. |

### Riesgos y límites conocidos

1. **Derechos de audio:** es el principal bloqueo potencial para redistribuir las pistas. No publicar hasta aclarar licencias/autorizaciones.
2. **Dependencia externa:** Phaser se obtiene de un CDN; sin conexión el juego puede no iniciar. Una versión autónoma podría incluir la biblioteca local, siempre respetando su licencia.
3. **Variación móvil:** los controles táctiles existen, pero latencia de audio, área visible, potencia del dispositivo y comportamiento del navegador requieren pruebas reales.
4. **Guardado local:** no se sincroniza entre dispositivos ni perfiles y puede borrarse al limpiar almacenamiento del navegador.

## Referencias de implementación

- Entrada del juego y carga de scripts: [`../mi-primer-juego/index.html`](../mi-primer-juego/index.html).
- Escenas, intro, mapa y desbloqueos: [`../mi-primer-juego/js/escenas.js`](../mi-primer-juego/js/escenas.js).
- Lógica de ritmo y resultados: [`../mi-primer-juego/js/juego.js`](../mi-primer-juego/js/juego.js).
- Guardado y preferencias: [`../mi-primer-juego/js/progreso.js`](../mi-primer-juego/js/progreso.js).
- Página de presentación: [`../index.html`](../index.html).
