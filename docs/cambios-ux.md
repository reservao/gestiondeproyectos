# Mejoras de UI y UX (30-11-2026)

Cambios hechos a partir de una revisión de la app como usuario, en escritorio (1440 px) y en teléfono (390 px). El objetivo fue corregir lo que confundía, lo que mostraba información de más y lo que no funcionaba bien en el teléfono, sin cambiar el modelo de datos.

Para probarlos: `npm install` (se agregó una dependencia) y `npm run dev`.

## 1. Enlace para el cliente

- **Los hitos de gestión ya no se comparten por defecto.** Kick off, PEP, orden de compra, factura y cierre son internos; antes el cliente los veía, incluida la OC vencida en rojo.
- En el modal "Compartir Gantt con el cliente" hay una casilla nueva, **"Incluir los hitos de gestión"**, desmarcada, que explica por qué son internos.
- El texto del modal ahora dice que el cliente ve actividades y entregables.
- La vista del cliente muestra en la leyenda solo lo que trae el enlace: si no hay hitos, no aparece "Hito".

Archivos: [compartir.ts](../src/lib/compartir.ts), [ModalCompartir.tsx](../src/components/ModalCompartir.tsx), [ClienteGantt.tsx](../src/pages/ClienteGantt.tsx).

## 2. Cifras que coinciden entre pantallas

- **Indicadores de Inicio.** "Entregables de la semana" e "Hitos de la semana" sumaban también lo vencido en semanas anteriores. Ahora se llaman **"Entregables que vencen esta semana"** e **"Hitos que vencen esta semana"** y cuentan solo eso. Lo vencido queda en el indicador **"Atrasados"** (antes "Cosas atrasadas").
- **Hitos sin fecha.** El Resumen decía "4 de 8 hitos" y la Gantt "Hitos de gestión (7)" sin explicar la diferencia. Ahora el grupo de la Gantt muestra **"· 1 sin fecha"**, con una ayuda que indica dónde ponerle fecha.

Archivos: [Inicio.tsx](../src/pages/Inicio.tsx), [ProyectoDetalle.tsx](../src/pages/ProyectoDetalle.tsx).

## 3. Plurales correctos

Se reemplazaron todos los textos con "(s)" por plurales reales con una función común, `plural()`:

| Antes | Ahora |
|---|---|
| 1 vencido(s) | 1 vencido |
| 2 pendiente(s) | 2 pendientes |
| 2 cosa(s) atrasada(s) o vencida(s) | 2 atrasados |
| 3 proyecto(s) quedarán sin línea | 3 proyectos quedarán sin línea / Un proyecto quedará sin línea |

Pantallas: Inicio, Proyectos, detalle del proyecto, Semana (vista por persona y por proyecto), Equipo y la administración de líneas de negocio.

## 4. Leyendas

- **Gantt.** Una sola leyenda, igual en la Gantt del proyecto, la Gantt general (que no tenía) y la vista del cliente. Explica: entregable, hito, relleno = cumplido o entregado, rojo = atrasado, barra = actividad y su avance, y la línea de hoy.
- **Proyectos en curso (Inicio).** Se explica el punto de color: verde = al día, amarillo = 1 o 2 atrasos, rojo = 3 o más.
- **Semana, vista por proyecto.** El encabezado explica que el borde izquierdo de cada tarjeta tiene el color del responsable.

Archivos: [Gantt.tsx](../src/components/Gantt.tsx) (`LeyendaGantt`), [GanttGeneral.tsx](../src/pages/GanttGeneral.tsx), [MatrizProyectos.tsx](../src/components/MatrizProyectos.tsx).

## 5. Navegación e indicadores que se pueden apretar

Los cuatro indicadores de Inicio parecían botones y no hacían nada. Ahora:

| Indicador | Lleva a |
|---|---|
| Proyectos activos | Proyectos |
| Entregables que vencen esta semana | Panel de entregables, en la misma página |
| Hitos que vencen esta semana | Panel de hitos, en la misma página |
| Atrasados | Semana |

En Equipo, las etiquetas de pendientes y atrasados de cada persona llevan a Semana.

## 6. Textos más claros

- **"Eliminar proyecto"** y **"Eliminar nota"**, en vez de dos botones "Eliminar" rojos en la misma pantalla.
- La tarjeta **"Notas"** del Resumen se llama **"Descripción"**, para no confundirla con la pestaña Notas (el cuaderno).
- En el editor de notas, "⌫ Formato" pasa a **"Quitar formato"** y "📅 Fecha" a **"Insertar fecha"**.
- En la tabla de hitos, la columna Notas muestra **"+ Agregar nota"** cuando está vacía; antes no había señal de que se podía escribir.
- En Semana, el mismo texto en las dos vistas: **"+ Agregar pendiente"** (antes "+ agregar" y "+ Proponer actividad").
- Los botones ← y → de Semana dicen "Semana anterior" y "Semana siguiente" al pasar el mouse.
- **Campos obligatorios marcados con asterisco** en todos los formularios: nombre del proyecto, línea de negocio, fechas, nombre de hito, entregable, actividad, tarea, pendiente y persona.
- Los nombres que se cortan (tarjetas de proyecto, Gantt, Equipo) se ven completos al pasar el mouse.

## 7. Aspecto general

- **Íconos uniformes.** Los emoji del menú, de los títulos de Inicio, de la Gantt general y de algunos botones pasaron a íconos de la librería [`lucide-react`](https://lucide.dev). Los emoji se veían distintos en cada sistema operativo.
- **Ícono de la pestaña del navegador.** Antes no había (daba error 404). Va incrustado en [index.html](../index.html), así que también funciona en la demo de un solo archivo.
- **Título de la pestaña según la pantalla**, por ejemplo "Semana 49 · Gestión de Proyectos" o "PRY-001 · Diagnóstico de procesos · Gestión de Proyectos". Antes era siempre el mismo y, después de abrir la vista del cliente en la misma pestaña, quedaba con el nombre del proyecto.
- **Pestañas del proyecto** sin las flechas ▲▼ que aparecían a la derecha.

## 8. Teléfono

- **Menú plegable.** La cabecera es una barra fija con el nombre de la app y un botón ☰. El menú (filtro de línea, secciones, herramientas y cuenta) se abre con ese botón y se cierra al elegir una sección. Antes era una fila horizontal de nueve opciones, la sección actual podía quedar fuera de vista y la cabecera ocupaba unos 180 px sin quedar fija.
- **Gantt.** La columna de nombres mide 150 px en el teléfono (260 px en pantallas grandes), para que se vea la línea de tiempo.
- **Arrastre táctil.** Las barras de la Gantt se pueden mover con el dedo; antes el gesto desplazaba la página. *No se probó en un dispositivo táctil real.*
- **Sin desplazamiento lateral de la página** en el detalle del proyecto: el texto oculto de las pestañas la ensanchaba.

Archivos: [App.tsx](../src/App.tsx), [Gantt.tsx](../src/components/Gantt.tsx), [index.css](../src/index.css) (clase `sin-scrollbar`).

## 9. Accesibilidad

- **Modales** ([ui.tsx](../src/components/ui.tsx)): se identifican como diálogo (`role="dialog"`, `aria-modal`, título asociado). Al abrir, el foco entra al diálogo; Tab no se sale de él; al cerrar, el foco vuelve al botón que lo abrió. Escape sigue cerrando.
- **Pestañas del proyecto**: se marcan como pestañas (`role="tablist"`, `role="tab"`, `aria-selected`). El punto rojo de atraso tiene un texto para lectores de pantalla, por ejemplo "2 tareas atrasadas".
- **Botones que solo tenían símbolo** (⚙, ☰, ✕): ahora tienen un nombre para lectores de pantalla.

## Código nuevo

- [src/lib/texto.ts](../src/lib/texto.ts):
  - `plural(n, singular, plural?)`: plurales.
  - `useTitulo(titulo)`: título de la pestaña del navegador.
  - `useEsMovil()`: indica si la pantalla mide menos de 640 px.
- `LeyendaGantt` en [Gantt.tsx](../src/components/Gantt.tsx).
- Prop `requerido` en `Campo` ([ui.tsx](../src/components/ui.tsx)).
- `crearFoto()` ([compartir.ts](../src/lib/compartir.ts)) recibe ahora `{ conResponsables, conHitos }`.
- Dependencia nueva: `lucide-react`. El ícono de cada herramienta en [herramientas.ts](../src/lib/herramientas.ts) es ahora un componente de esa librería, no un emoji.

## Pendiente

- **Equipo TCT y Analizador de Encuestas** mantienen su propio estilo visual, distinto del gestor. Su código vive en sus repositorios y la copia de aquí se reemplaza con `npm run herramientas`, así que el cambio hay que hacerlo allá. Hoy solo hay permiso de lectura en esos repositorios.
- **Carga de cada persona en Equipo**: sigue siendo un número de pendientes. Para compararla con lo que cada persona puede abarcar, primero hay que definir cómo se mide.
- **Revisar en un teléfono o tablet real** el arrastre de barras de la Gantt.
