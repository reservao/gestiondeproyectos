# Cambios del plan de diseño de Impeccable

Registro de los cambios hechos en la app con el skill de diseño Impeccable (`/impeccable`). El contexto del plan está en [handoff.md](handoff.md), sección 10. El detalle técnico de cada cambio está en [HISTORIAL.md](../HISTORIAL.md) y en su commit.

**Cómo agregar un cambio:** una fila al principio de la tabla "Cambios realizados" (lo más nuevo arriba), en el mismo commit que el cambio, y actualizar el estado del paso en "Plan y estado".

## Plan y estado

La revisión de Inicio con Impeccable (07-12-2026) dio **22/40**, con 36 hallazgos (8 P1, 20 P2 y 8 P3). El responsable eligió atacar 5 problemas prioritarios, en este orden.

| Paso | Qué resuelve | Comando | Estado |
|---|---|---|---|
| 1. Lo atrasado se ve siempre | Lo atrasado desaparecía al mirar la próxima semana y los indicadores no calzaban con las listas | `/impeccable clarify` | ✅ Hecho (07-12-2026) |
| 2. Que las cifras cuadren con Semana | "Atrasado" se calculaba distinto en cada pantalla | `/impeccable clarify` | ✅ Hecho (09-12-2026) |
| 3. Reordenar Inicio y partir en "lo mío" | Estructura de plantilla genérica: 4 tarjetas iguales y 3 columnas iguales | `/impeccable layout` | ✅ Hecho (09-12-2026) |
| 4. Cierre seguro de hitos de gestión | Un hito se cierra con un clic, con fecha de hoy y sin n° de OC; al desmarcarlo se borra la fecha real | `/impeccable harden` | ✅ Hecho (09-12-2026) |
| 5. Pasada final y nueva revisión | Detalles finales y comparar el puntaje con el 22/40 inicial | `/impeccable polish` y `/impeccable critique` | ✅ Hecho (09-12-2026): 25/40 |

## Cambios realizados

| Fecha | Paso | Qué cambió en pantalla | Commit |
|---|---|---|---|
| 14-12-2026 | Semana, 8.ª revisión F7 | Lo atrasado que se resuelve esta semana sigue en ella, tachado, y suma en "hechos", también en Inicio. Requiere una columna nueva en Supabase. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 8.ª revisión F12+F17 | "?" con la explicación de cada tipo. Hasta 3 hitos sin fecha a la vista, con "Ver los N". | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 8.ª revisión F6+F9+F15 | Lista para mirar a una sola persona. "Semana N →" en cada pendiente. El foco no se pierde al llegar a 100 %. "Matriz por proyecto" ahora es "Por proyecto". | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 8.ª revisión F8+F13+F20 | La lista no salta al marcar con "Solo lo que falta". Nombre del proyecto junto a cada ítem, también en Inicio. "Sin nada asignado en «Consultoría»" al filtrar por línea. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Inicio, por F2 de la 8.ª revisión de Semana | Inicio muestra los pendientes que quedaron en semanas anteriores, después de lo atrasado, con Traer. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 8.ª revisión F1+F3+F4 | Los avisos dicen a qué semana pasó un pendiente, si el filtro de línea lo oculta y si una fecha pasada lo deja como atraso. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 8.ª revisión F2+F5 | La semana actual ofrece traer los pendientes que quedaron en semanas anteriores. Si un cambio no se guarda, queda un aviso rojo con Reintentar. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Octava revisión de Semana | Sin cambios en pantalla. Resultado: 26/40 (antes 30), con 38 hallazgos (4 P1, 14 P2, 20 P3). | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 7.ª revisión F7+F8+F9 | "Pasar…" con aspecto de botón. Nombres de los consultores en la Matriz. Lo hecho muestra solo su fecha. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 7.ª revisión F5 | Aviso en rojo al elegir una fecha que ya pasó. "Ver semana N" conserva la Matriz y "Solo lo que falta". | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 7.ª revisión F3+F4 | El aviso "Deshecho" dice adónde vuelve el ítem y ofrece "Ver semana N" si se deshizo mirando otra semana. | ver HISTORIAL 14-12-2026 |
| 14-12-2026 | Semana, 7.ª revisión F1+F2 | Las tarjetas de personas no cambian de lugar mientras se está en la semana. "Ver semana N" mantiene el aviso con Deshacer. | ver HISTORIAL 14-12-2026 |
| 11-12-2026 | Semana, 7.ª revisión | Sin cambios en pantalla: revisión final del día, 30/40 y sin P1. Lo pendiente quedó en docs/handoff.md. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 6.ª revisión F5 | Eliminar un hito, entregable o actividad pregunta antes ("¿Eliminar este hito?") y después deja Deshacer. Tareas y pendientes siguen directos. "Sí" y "No" de 44 px en el teléfono. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 6.ª revisión: avisos | "Ver semana N" resalta y enfoca el ítem movido. Aviso a todo el ancho en el teléfono, con botones de 44 px. "Deshacer lo anterior" dice qué deshace. "Esta semana" se llama como se ve. Fecha escrita de los hitos sin fecha en su propia línea en el teléfono. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 5.ª revisión: detalles | El hito cumplido esta semana sigue en ella. Fecha escrita bajo los campos de fecha. "· 4 hechos" en el resumen. "100 % · hecho". Casillas en índigo y cabecera que no salta. Toques de 44 px y espacio al pie en el teléfono. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 5.ª revisión F11+F7 | "Pasar N pendientes a la semana siguiente" en cada tarjeta (solo pendientes agregados a mano). "Ver semana N" en los avisos que dicen que algo quedó en otra semana. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 5.ª revisión F1+F2 | Botón de calendario para ir a cualquier semana. El enlace al proyecto de cada fila sale del recorrido con Tab (2 paradas por fila). | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 5.ª revisión F5 | Ctrl+Z deshace las últimas 5 acciones; la confirmación "Deshecho" ofrece "Deshacer lo anterior". En toda la app. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 5.ª revisión: orden visual | Tarjetas de persona a su medida, quien no tiene nada en una línea al final, orden por atrasos (tú primero). Matriz con tarjetas que llenan la celda, sin nombres cortados ni insignia "Atrasado". | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | 5.ª revisión de Semana | **29/40** (antes 31), sin P1. Encuentra problemas que ya existían: nombres cortados en la Matriz, tarjetas vacías de 330 px, sin jerarquía sin "¿Quién eres?", un solo Deshacer y navegar semana a semana. El detector solo marca la tarjeta dentro de tarjeta de la Matriz. | — |
| 11-12-2026 | Semana, pasada final | Sin insignia "Atrasado" en cada fila de las tarjetas de persona (la fecha roja y la cifra bastan). Nombre leído una vez en el encabezado de la tarjeta. "Esta semana" con aspecto de elegida. Encabezado de la Matriz que dice si incluye lo atrasado. "Deshecho" dura 3 s. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 4.ª revisión F5 | En el teléfono: semanas y vista en una fila ("Persona / Matriz"), hitos sin fecha en una línea que se despliega con "Ponerle fecha", y sus controles más altos. La primera tarjeta sube de ~490 a ~350 px. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 4.ª revisión F3 | El deslizador de avance baja siempre a su propia línea, bajo el título, también en el computador. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 4.ª revisión F17+F18 | Lo hecho en gris más oscuro (4,7:1) en Semana y en la ficha del proyecto. Fechas y datos bajo cada ítem en 12 px en vez de 11. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 4.ª revisión F1+F2 | La fecha de entrega de una tarea es obligatoria. Al mover la fecha de una tarea, hito, entregable o actividad a otra semana, el aviso dice en cuál quedó (o que el hito quedó sin fecha). | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | 4.ª revisión de Semana | **31/40**, la primera en la banda "bueno" (antes 26). Queda 1 P1 (tareas sin fecha que desaparecen) y 5 P2. El detector solo encuentra los datos en 11 px, lo hecho en gris claro (2,6:1) y la tarjeta dentro de tarjeta de la Matriz. | — |
| 11-12-2026 | Semana, 3.ª revisión P2 | Hitos sin fecha también en las semanas que vienen. "Tú" en gris. Deslizador de avance dentro de la tarjeta de la Matriz. Cambio de semana o de vista anunciado al lector de pantalla. Foco al ítem vecino tras eliminar y en "No" al preguntar "¿Eliminar?". | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 3.ª revisión P2 | Guardar o crear una tarea, hito, entregable o actividad avisa con Deshacer y dice a qué tarjeta pasó si cambió el responsable. "Editar hito · PRY-001" (lo mismo en tarea, entregable y actividad). Reasignar un pendiente dice a qué tarjeta fue. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 3.ª revisión P2 | Una fecha inválida en la dirección muestra la semana actual con un aviso, en vez de dejar la app en blanco. Si una pantalla falla, el menú sigue y aparece un mensaje con "Ir a Inicio" y "Volver a cargar". | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Prueba del responsable | Avisos oscuros (se distinguen del fondo) y sin cortar el texto: se lee adónde fue el hito. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 3.ª revisión P1 | "Poner fecha" a un hito sin fecha: el aviso dice adónde fue (tarjeta del jefe, Sin responsable, fila de la Matriz u otra semana), el hito se resalta y el foco pasa al siguiente hito sin fecha. Deshacer devuelve el foco al campo de fecha. | ver HISTORIAL 11-12-2026 |
| 11-12-2026 | Semana, 3.ª revisión P1 | Eliminar una tarea, hito, entregable o actividad borra al instante y muestra un aviso con Deshacer (y Ctrl+Z), en vez de preguntar "¿Eliminar? Sí/No". Vale en Semana y en la ficha del proyecto. | ver HISTORIAL 11-12-2026 |
| 09-12-2026 | Semana P1+P2 | El foco ya no se pierde al editar, eliminar o deshacer. Fecha de los hitos sin fecha en la misma pantalla. Tu tarjeta primero y con "Tú", y el botón principal te propone como responsable. Matriz con avance y lo hecho legible. Lo de hoy arriba. "Sin responsable" en todas partes. | 8077d18 |
| 09-12-2026 | Fila y teléfono | El botón de editar cubre solo el título (el enlace al proyecto ya no va dentro). Toques de 33 a 40 px en el teléfono. Identidad bajo la frase. "Sin día fijo", "Hecho por adelantado", "el equipo está al día". Aviso "Marcado como hecho" al 100 %. Textos de ejemplo más oscuros y campos en una columna en el teléfono. | a4751e4 |
| 09-12-2026 | Agregar y eliminar | Aviso con Deshacer al guardar un pendiente, que dice si no se ve en la vista actual. Responsable propuesto = quien eres. Eliminar un pendiente con Deshacer en vez de preguntar. | 02559eb |
| 09-12-2026 | 5.ª revisión | Nueva revisión de Inicio: **29/40**, la primera en la banda "bueno" (antes 26). El detector no encuentra nada en el código ni en la URL. Queda 1 P1: guardar un pendiente nuevo no avisa, y si es de otra persona o de otra semana no se ve en la vista actual. | — |
| 09-12-2026 | Resto de la 4.ª revisión | Los formularios preguntan antes de descartar lo escrito. Aviso "Deshecho (…)" al deshacer. "Todo el equipo" funciona con "¿Quién eres?" abierto. "Atrasado · resuelto, estás al día". Frase en 16 px en el teléfono. Textos, títulos h3, "Agregar pendiente · semana N" sin casilla "Hecho", índigo 600 en la paleta de personas y pie lateral en 12 px. | add6858 |
| 09-12-2026 | P2 de la fila | El título de la fila se subraya y se anuncia como "Editar: …". Nombre de pila junto al avatar en "Todo el equipo". 100 % con el deslizador deja la fila tachada en su lugar. "Planificar la semana" lleva a la semana y la persona elegidas. | 1a5e8fc |
| 09-12-2026 | P1 de la 4.ª revisión | Un pendiente se guarda siempre en el lunes de la semana elegida, y los antiguos con otro día vuelven a aparecer (probado en el navegador). El deslizador de avance tiene ✕ para cancelar y en el teléfono va en su propia línea. "¿Quién eres?" recibe el foco, se cierra con Escape y devuelve el foco a "No soy yo". | 422add2 |
| 09-12-2026 | 4.ª revisión | Nueva revisión de Inicio: **26/40**, igual que la anterior pero con otros problemas. Los P1 anteriores quedaron resueltos y el detector bajó de 12 a 2 hallazgos. Quedan 3 P1: un pendiente con fecha que no es lunes no aparece en ninguna pantalla, el deslizador de avance no se cancela en el teléfono y el foco se pierde en "¿Quién eres?". | — |
| 09-12-2026 | Detalles | Texto gris claro con información pasa a gris apagado en toda la app (4,7:1). Avatares de 11 px con texto oscuro sobre colores claros y nombre para lectores de pantalla. "Vence la próxima semana", "Atrasado" en gris cuando ya no queda nada, "empieza en 5 días" en actividades que aún no empiezan. Casilla del hito "Marcar cumplido (pide la fecha real)". "¿Quién eres?" con "Cancelar" y "Eres tú ahora". Punto de color en las columnas del tablero de tareas. | `d4feb98` |
| 09-12-2026 | Intent | El aviso con Deshacer dura 10 s, se deshace con Ctrl+Z (⌘Z en Mac), el foco vuelve a la casilla y en el teléfono ya no se sale de la pantalla. | `f0faef8` |
| 09-12-2026 | Intent | "+ Agregar pendiente" al final de la lista de Inicio (con tu nombre en "Lo mío") y "Planificar la semana →". El avance de las actividades se actualiza en la misma fila con un deslizador, con aviso y Deshacer. | `c7bce1a` |
| 09-12-2026 | 3.ª revisión | El cuadro de cumplir hito dice el proyecto y la fecha planificada, ofrece "Se cumplió en la fecha planificada" con un clic, escribe la fecha elegida y pide n° de OC, n° de factura o una nota según el hito. | `c42f380` |
| 09-12-2026 | 3.ª revisión | Desmarcar una tarea o actividad la devuelve a como estaba ("En curso", 40 %), no a "Por hacer" ni 0 %. Si la carga falla, "No pudimos cargar los proyectos" con Reintentar en vez de "nada atrasado". | `847c4dd` |
| 09-12-2026 | 2.ª ronda | Pasada final: selectores desactivados mientras se pregunta "¿Quién eres?"; en "Próxima semana" lo atrasado queda en una línea con "Ver lo atrasado"; la lista con el ancho de la frase; leyenda de colores visible en el teléfono y selectores de 40 px ahí; el estado vacío ofrece mirar la próxima semana. | `b7ae548` |
| 09-12-2026 | 2.ª ronda | Insignias de tipo en gris (solo "Hito" en ámbar) y prioridad sin rojo ni ámbar ("Alta" con borde); DESIGN.md corregido. Al cerrar un cuadro el foco vuelve a donde estaba. Cada casilla tiene nombre propio para lectores de pantalla. | `1086e7c` |
| 09-12-2026 | 2.ª ronda | La frase dice qué está atrasado ("2 hitos de gestión y 1 tarea atrasados") y cuenta los pendientes sin fecha. "Atrasado" reemplaza a "vencido" en hitos, tabla y proyecto. Insignias "Semana" y "Gantt" pasan a "Pendiente" y "Actividad". | `5e3c39e` |
| 09-12-2026 | 2.ª ronda | Nuevo grupo "En curso esta semana" en Inicio con las actividades de la Gantt abiertas y su avance; la frase agrega "Además, tienes 1 actividad de la Gantt en curso". | `4a56ec2` |
| 09-12-2026 | 2.ª ronda | Al marcar o desmarcar algo aparece un aviso con **Deshacer** (6 s, anunciado a lectores de pantalla), en toda la app. En Inicio, lo recién marcado queda tachado en su lugar; al volver, lo hecho se junta en "Hecho esta semana". | `ef2d3f7` |
| 09-12-2026 | 5 | Pasada final: tamaños de letra de la escala, casillas más fáciles de tocar en el teléfono y punto de salud accesible. Nueva revisión de Inicio: **25/40** (antes 22/40); los 8 P1 de la primera quedaron resueltos. | `f9fcc33` |
| 09-12-2026 | 4 | Al marcar un hito de gestión se abre un cuadro chico con la fecha en que se cumplió (viene con la de hoy) y el n° de OC o factura, opcional; con Enter se confirma. El n° queda al comienzo de las notas del hito. Al desmarcar ya no se borra la fecha real, y al volver a marcarlo el cuadro la trae puesta. | `92f9a7c` |
| 09-12-2026 | 3 | Las 4 tarjetas pasan a ser una frase de estado y los 4 paneles, una sola lista por tiempo (atrasado → hoy → resto de la semana → sin fecha → hecho), con los hitos de gestión arriba de cada grupo y sin íconos decorativos. Inicio pregunta "¿Quién eres?" una vez y lo recuerda en el navegador; "Lo mío / Todo el equipo" cambia la vista en la misma pantalla. El jefe ve los hitos de sus proyectos. La tabla de proyectos no cambia. | `a4c338d` |
| 09-12-2026 | 2 | Una sola regla de "atrasado" en todas las pantallas: no está hecho y su fecha límite pasó, también para las actividades de la Gantt (hecha = 100 %). Una actividad vencida sin llegar al 100 % ahora aparece en Inicio, Semana, Equipo y la matriz, y cuenta en el estado del proyecto. En la tabla de Inicio, cada atraso que cuenta el punto de color se ve en su columna (insignias en Avance Gantt y Próximo entregable), y el punto dice de qué salen los atrasos. En el resumen del proyecto, "Atrasos" se detalla por tipo y la pestaña Gantt lleva un punto rojo. | `2122db1` |
| 07-12-2026 | 1 | Nuevo panel "Atrasados a hoy" en Inicio, que no desaparece al mirar la próxima semana. Los paneles de Entregables, Hitos y Tareas muestran solo lo de la semana elegida que no está atrasado, así que calzan con los indicadores. Los textos dicen la semana elegida y los cuatro indicadores bajan a su panel en la misma página. | `11dac3e` |

## Segunda ronda (desde el 09-12-2026)

La revisión del paso 5 dejó 2 P1 y 13 P2. El responsable eligió atacarlos uno por uno, en este orden, y después **evaluar el UX con Intent**.

| Tema | Comando | Estado |
|---|---|---|
| Marcar con deshacer: aviso "Deshacer" y la fila queda tachada en su lugar | `/impeccable harden` | ✅ Hecho (09-12-2026) |
| Actividades de la Gantt en curso en Inicio | `/impeccable layout` | ✅ Hecho (09-12-2026) |
| Frase más clara: qué está atrasado, pendientes sin fecha, "vencido"/"atrasado" | `/impeccable clarify` | ✅ Hecho (09-12-2026) |
| Colores de insignias según DESIGN.md, foco al cerrar formularios, nombre de cada casilla | `/impeccable colorize` y `/impeccable audit` | ✅ Hecho (09-12-2026) |
| Pasada final y nueva revisión | `/impeccable polish` y `/impeccable critique` | ✅ Hecho (09-12-2026): **26/40** (antes 25/40). Quedan 2 P1: desmarcar reinicia el avance o estado, y si la carga falla Inicio dice "nada atrasado" |
| Evaluación de UX con Intent | `/intent:evaluate` | ✅ Hecho (09-12-2026): **68/100**, en [evaluacion-ux-inicio.md](evaluacion-ux-inicio.md) |

## Fuera de esta pasada

Quedaron para más adelante, por decisión del responsable o porque aparecieron durante el trabajo.

- [x] Contraste del texto gris claro (`slate-400`) y de las iniciales de los avatares (09-12-2026).
- [x] Nombres de las casillas para lectores de pantalla (09-12-2026).
- [ ] **Tabla de proyectos (postergada por el responsable el 09-12-2026):** que se filtre en "Lo mío", que nombre el hito atrasado en vez de contarlo, el semáforo según DESIGN.md, la leyenda que diga qué cuenta, "Próximo hito" cuando ya está atrasado y la vista en el teléfono. Antes, hablar con dos jefes de proyecto sobre qué miran primero en la mañana (ver [evaluacion-ux-inicio.md](evaluacion-ux-inicio.md), pregunta 2).
- [x] Detalles P3 de la revisión de Inicio, salvo los de la tabla de proyectos (09-12-2026).
- [x] Tablero de tareas del proyecto: el borde superior grueso de color pasa a un punto junto al título de cada columna (09-12-2026).
- [x] Menú lateral: no es un problema real. El menú queda fijo y cubre toda la altura al desplazarse; solo se ve cortado en las capturas de página completa (revisado el 09-12-2026).
- [x] Decidir si los hitos dicen "vencido" o "atrasado": se usa "atrasado" en toda la app (09-12-2026).
