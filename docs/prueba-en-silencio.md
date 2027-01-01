# Protocolo de Prueba en Silencio — Capítulo 1 («El Último Chulla»)

Guía de taller (10 minutos) para validar el **Contrato Silencioso** del Primer Capítulo
(Intro jugable con bajo de Vadim + Nivel 1 *Plaza Grande*) con una persona externa al equipo.

---

## 1. Preparación (1 min)

1. Sirve el repositorio localmente: `python -m http.server 8000`.
2. Abre una ventana privada o borra `elultimochulla.v1` en `localStorage` (o usa **Configuración → Reiniciar progreso**) para simular el **primer arranque real**.
3. Opcional — validar primero en **Cajas Grises**:
   - `<http://localhost:8000/game/index.html?blockout=1>` oculta paisajes, arte procedural y brillos decorativos, mostrando solo cajas geométricas y la telemetría de las 5 fases (`F1..F5`, densidad objetivo y reloj).
   - Versión final con arte: `<http://localhost:8000/game/index.html>`.

## 2. Regla de oro para quien observa

- **Silencio absoluto:** no expliques qué teclas pulsar, no señales los carriles `D F J K`, no avises cuándo entra el tercer o cuarto carril ni qué significan los faroles-llave.
- Si quien juega pregunta «¿qué hago?», responde únicamente: *«Prueba lo que te pida la pantalla»* y anota el segundo exacto.

## 3. Hoja de observación (anotar Sí / Duda / Falla + segundo)

| Tramo | Qué debe ocurrir sin palabras | Observación |
|---|---|---|
| **Intro jugable (0–10 s, Vadim)** | Descubre `D` y `F` (o toque izq./der.) por la pre-iluminación de receptores y ve encenderse ventanas con el bajo, entrando directo a Plaza Grande sin pasar por menús. | |
| **F1 Espacio seguro (0–7.2 s)** | Reconoce el pulso básico en `D` y `F` sin carteles de instrucciones; si falla una nota, no pierde luz ni recibe mensaje de castigo. | |
| **F2 Interacción y Primera Victoria (7.2–14.4 s)** | Sigue las migas de pan hacia el nuevo carril `J` y logra encender la **Primera Luz en la Plaza** (6 aciertos) + el primer farol-llave. | |
| **Safe framing → F3 Conflicto (12.4–43.2 s)** | Percibe el aviso de 2 s en la franja superior y en `K` antes del primer contratiempo; siente la presión del apagón sin confundirla con muerte o bloqueo. | |
| **F4 Respiro (43.2–57.6 s)** | Nota la bajada de tensión (notas espaciadas en golpes fuertes) y ubica su avance en los 5 tramos de la barra superior y la meta del 40 % de LUZ. | |
| **F5 Mini-clímax y cierre (57.6–72.0 s)** | Experimenta la nota sostenida breve (*Sabor del poder*) sin frustrarse si la suelta antes, obtiene el fragmento de luz y entiende el gancho hacia los Andes (*Jilguerito*). | |

## 4. Criterio de aprobación

El capítulo supera la prueba si una persona nueva llega desde la pantalla de carga hasta el cierre de **Plaza Grande** en menos de **2 minutos**, encendiendo al menos **40 % de LUZ** sin haber recibido ninguna instrucción verbal del equipo.
