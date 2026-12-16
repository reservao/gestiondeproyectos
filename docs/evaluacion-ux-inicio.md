# Evaluación de UX de Inicio con Intent (09-12-2026)

Evaluación de la pantalla Inicio con el skill `/intent:evaluate`, después de tres revisiones de Impeccable (22 → 25 → 26/40, en [cambios-impeccable.md](cambios-impeccable.md)). Impeccable mira la calidad de la pantalla; esta evaluación mira si las tareas del equipo se pueden hacer desde ella y responde tres preguntas de producto que quedaron abiertas.

**Qué se evaluó:** Inicio en escritorio (1440 px) y teléfono (390 px), en modo demo, con los datos de ejemplo, en "Lo mío" y "Todo el equipo", esta semana y la próxima. Se recorrieron 7 tareas del jefe de proyecto y del consultor. **No se evaluó:** las demás pantallas (salvo para ver adónde lleva Inicio), el modo Supabase con datos reales ni a usuarios reales: no hay investigación con el equipo (PRODUCT.md, "Evidence on Hand"), así que las tasas de éxito son estimaciones del recorrido, no mediciones.

## Puntaje de salud de UX: 68/100

| Componente | Peso | Resultado | Aporte |
|---|---|---|---|
| Heurísticas (gravedad total 14 de 40; 0 = sin problemas) | 50 % | 65/100 | 32,5 |
| Éxito de tareas (2 sin tropiezo, 3 con duda, 2 fallan) | 35 % | 60/100 | 21 |
| Patrones manipuladores (ninguno) | 15 % | 100/100 | 15 |
| **Total** | | | **68/100** |

Bueno en lo que hace (mirar y marcar), con huecos en lo que el equipo también necesita hacer desde ahí: actualizar avance, agregar algo a la semana y deshacer con teclado.

## Patrones manipuladores: limpio

No hay confirmshaming, opciones premarcadas, urgencia falsa ni consentimientos asimétricos. El rojo se usa solo para lo atrasado y la frase de estado no exagera. "¿Quién eres?" ofrece salir ("Prefiero ver lo de todo el equipo") con el mismo peso visual que elegir.

## Las tres preguntas abiertas

### 1. ¿Inicio debería permitir planificar la semana y no solo mirarla?

**Recomendación: no convertir Inicio en la pantalla de planificación, pero sí darle una entrada directa.** La planificación ya vive en Semana, que tiene "+ Agregar a la semana" y "+ Agregar pendiente" por persona. Duplicarla en Inicio crearía dos lugares para lo mismo (H4). El problema real es que desde Inicio no se ve que eso existe: el único camino es el enlace "Ver la semana por persona →", que habla de mirar, no de agregar (tarea T5).

- Un botón "+ Agregar pendiente" en la tarjeta de Inicio, que abra el mismo formulario de Semana con la persona ("Lo mío") y la semana elegida ya puestas. Sobre todo en el estado vacío y al mirar la próxima semana.
- Cambiar el enlace a "Planificar la semana →".

→ `/journey` (punto de entrada) y `/articulate` (rótulo del enlace).

### 2. ¿La tabla "Proyectos en curso" responde a "qué me toca"?

**No del todo, pero responde a otra pregunta que el producto necesita: "¿qué proyecto se está quedando sin control administrativo?"** (Principio 1 y el criterio de éxito de PRODUCT.md: que ningún proyecto se quede sin facturar). Es la única parte de Inicio que muestra eso por proyecto, así que no conviene quitarla. Sus fallas:

- En "Lo mío" no cambia: el jefe ve todos los proyectos, no los suyos (los controles de la cabecera parecen afectar a toda la página).
- El punto de color suma por igual una tarea atrasada y una factura atrasada; el Principio 1 pide que lo administrativo salte a la vista.
- "Próximo hito" muestra un hito ya atrasado, y la insignia "1 atrasado" no dice cuál.
- En el teléfono, las columnas Hitos, Tareas y Próximo hito quedan fuera de la pantalla sin aviso (Principio 5).

Recomendación: que en "Lo mío" muestre los proyectos donde la persona es jefe o tiene trabajo; que los hitos de gestión atrasados se nombren ("Factura 1 atrasada") en vez de contarse junto a todo lo demás; y fichas apiladas en el teléfono.

→ `/organize` (qué muestra la tabla en cada vista), `/strategize` (qué pesa en la salud del proyecto) y `/transpose` (teléfono).

### 3. ¿La casilla es la metáfora correcta?

**Para "terminar", sí; para "avanzar", no.** Marcar como hecho es la transición más frecuente de los cuatro tipos, y una casilla la resuelve en un clic. Desde el 09-12-2026, desmarcar devuelve la tarea o actividad a como estaba, así que la casilla ya no destruye información. Lo que la casilla no cubre:

- **Actividades con porcentaje:** "Análisis · 40 % de avance" solo se puede llevar a 100 %. Para ponerla en 60 % hay que adivinar que tocar el título abre el editor, donde está el control de avance (tarea T4).
- **Hitos de gestión:** la casilla abre un cuadro (fecha real y n° de OC), pero se ve igual que las demás. Está bien que pida esos datos; está mal que no lo anticipe.
- **Tareas de cuatro estados:** pasar de "Por hacer" a "En curso" no se puede desde Inicio, pero eso es trabajo del tablero del proyecto y no hace falta traerlo.

Recomendación: mantener la casilla y agregar en el grupo "En curso esta semana" un control de avance en la misma fila ("40 % · Actualizar"); y en los hitos, un rótulo que diga que pide datos ("Cumplir…", con `aria-haspopup="dialog"`).

→ `/journey` (avance en la fila) y `/include` (rótulo accesible de la casilla del hito).

## Recorrido de tareas

Cada paso responde cuatro preguntas: ¿la persona intenta lo correcto? (motivación), ¿ve que la acción está disponible? (visibilidad), ¿entiende qué hará? (comprensión) y ¿ve que funcionó? (respuesta).

| Tarea | Quién | Resultado | Dónde se tropieza |
|---|---|---|---|
| T1. Abrir Inicio y saber qué me toca hoy | Consultor | ✅ Sin tropiezo | La frase y los grupos por momento lo responden en segundos. La primera vez, "¿Quién eres?" es claro. |
| T2. Marcar una tarea como hecha | Consultor | ✅ Sin tropiezo | La fila queda tachada en su lugar, la frase se actualiza y aparece "Deshacer". |
| T3. Cerrar el hito de OC con su número | Jefe | ⚠️ Duda | Comprensión: la casilla no anticipa que abre un cuadro. El cuadro ya muestra el proyecto, la fecha planificada y pide "N° de OC". |
| T4. Pasar una actividad de 40 % a 60 % | Consultor | ⚠️ Duda | Visibilidad: no hay control de avance a la vista; hay que tocar el título para abrir el editor. |
| T5. Agregar un pendiente para la próxima semana | Consultor | ❌ Falla | Visibilidad y comprensión: Inicio no tiene "Agregar"; "Ver la semana por persona" no sugiere que ahí se agrega. |
| T6. Saber qué proyecto tiene la factura atrasada | Jefe | ⚠️ Duda (❌ en el teléfono) | Comprensión: "1 atrasado" no dice qué hito; el detalle está en un tooltip. En el teléfono la columna no se ve. |
| T7. Deshacer con teclado algo marcado por error | Cualquiera | ❌ Falla | Visibilidad y respuesta: el aviso dura 6 s y queda al final del orden de tabulación; tras "Deshacer" el foco se pierde. |

Estimación: 2 de 7 tareas sin tropiezo, 3 con duda recuperable y 2 que fallan.

## Heurísticas

Escala de gravedad de Intent: 0 = sin problemas, 1 = cosmético, 2 = menor, 3 = mayor, 4 = catastrófico.

| # | Heurística | Gravedad | Qué se encontró |
|---|---|---|---|
| H1 | Visibilidad del estado | 2 | "Marcado como hecho" aparece antes de que se guarde; si falla, el ítem vuelve solo y el aviso rojo no dice cuál. |
| H2 | Lenguaje del usuario | 1 | "En curso" incluye actividades al 0 % que aún no empiezan; "Próximo hito" muestra uno ya atrasado. |
| H3 | Control y libertad | 2 | "Deshacer" no se alcanza con teclado en 6 s; al cambiar de persona no hay "Cancelar". |
| H4 | Consistencia | 2 | La casilla del hito actúa distinto sin anunciarlo; los controles de la cabecera no afectan la tabla; el semáforo usa ámbar y verde fuera de las reglas de DESIGN.md. |
| H5 | Prevención de errores | 1 | Resuelto lo grave (desmarcar y fecha real del hito). Queda: desmarcar en otro computador deja la actividad en 0 %, aunque el aviso lo dice. |
| H6 | Reconocer antes que recordar | 1 | El jefe se muestra solo con iniciales (dos personas "DR" se confunden). |
| H7 | Flexibilidad y eficiencia | 2 | No se puede agregar ni actualizar avance desde Inicio; sin atajos ni marcado por lote. |
| H8 | Estética y minimalismo | 1 | Espacio vacío a la derecha de la lista en pantallas anchas. |
| H9 | Recuperación de errores | 1 | La falla de carga ya tiene "Reintentar"; un guardado fallido no dice qué cambio se perdió. |
| H10 | Ayuda | 1 | La leyenda del semáforo no dice qué cuenta como atraso. |

## Lo que funciona (proteger en cualquier cambio)

- **La frase de estado.** Responde la pregunta del Principio 2 en una línea, dice qué cuenta cada cifra (Principio 4) y lleva a lo atrasado con un clic.
- **Marcar sin perder el lugar.** La fila tachada que no salta, el aviso con "Deshacer" y los conteos que cuadran con la frase hacen que marcar se sienta seguro.
- **El cierre de hitos con contexto.** Proyecto, fecha planificada, "Se cumplió en la fecha planificada" y un campo que pide n° de OC o de factura según el hito: es lo más propio del producto.
- **"Lo mío" sin cuentas.** Elegir quién eres una vez y recordarlo en el navegador da una vista personal sin esperar el hub.

## Acciones recomendadas, por skill

1. **`/journey`** — T4 y T5: control de avance en la fila de las actividades en curso, y "+ Agregar pendiente" en Inicio con la persona y la semana ya puestas (pregunta 1 y 3).
2. **`/organize`** — Pregunta 2: que "Lo mío" filtre también la tabla, o que los controles bajen a la tarjeta de la agenda.
3. **`/strategize`** — Pregunta 2: decidir cómo pesan los hitos de gestión en la salud del proyecto, y reemplazar el semáforo por atrasos nombrados ("Factura 1 atrasada").
4. **`/include`** — T7 y T3: "Deshacer" alcanzable con teclado (más tiempo, atajo, foco que vuelve), "Cancelar" en "¿Quién eres?", rótulo accesible en la casilla del hito, contraste del gris claro y de los avatares.
5. **`/transpose`** — T6 en el teléfono: la tabla de proyectos como fichas apiladas y el aviso que no se salga de la pantalla.
6. **`/articulate`** — "Planificar la semana →", "En curso" vs. "Abiertas", "Próximo hito" atrasado, el aviso de guardado fallido que nombre el cambio.
7. **`/fortify`** — El aviso de éxito optimista: si el guardado falla, reemplazarlo por "No se pudo marcar 'X'. Reintentar".
8. **`/measure`** e **`/investigate`** — No hay datos de uso ni conversaciones con el equipo. Antes de rediseñar la tabla (punto 3), conviene preguntar a dos jefes de proyecto qué miran primero en la mañana.
