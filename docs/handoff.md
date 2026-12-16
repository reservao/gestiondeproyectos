# Handoff — Gestión de Proyectos y futuro hub de herramientas

Documento para retomar el trabajo **en otro computador y en un chat nuevo** con Claude Code.
Actualizado: **14-12-2026**. Estado del hub: **plan aprobado, en pausa**; no se ha empezado a construir. En curso: **mejoras de diseño de la app actual** (sección 10).

> **Para Claude (chat nuevo):** lee este archivo completo y luego `README.md`. Las decisiones de la sección 2 ya están tomadas por el responsable: no las vuelvas a discutir salvo que él lo pida. No empieces ninguna etapa del plan (sección 3) sin que el responsable lo indique. La interfaz usa español de Chile con tuteo, sin voseo.

> **Ojo:** desde el 26-11-2026 el código vive en `FCH-CIRCULAR/Operacion` (privado), pero lo que llega a `main` se publica en el repositorio **público** `reservao/gestiondeproyectos`. No escribas aquí claves, correos personales ni datos de clientes.

---

## 1. Estado actual

- **La app** es un gestor de proyectos interno (detalle en `README.md`): Inicio, Semana, Gantt general, Proyectos (Gantt, hitos de gestión, entregables, notas, tareas), Equipo, líneas de negocio y enlace de solo lectura para clientes.
- **Stack**: React 19, TypeScript, Vite, Tailwind 4, date-fns, Supabase opcional. Sin pruebas automáticas.
- **Datos**: la app publicada usa el proyecto de Supabase del **piloto**, con los mismos datos para todo el equipo y cuentas con correo y contraseña que crea el administrador (guía en [piloto.md](piloto.md)). En local, sin `.env`, arranca en **modo demo** (datos en el navegador). Un workflow diario (`mantener-supabase.yml`) evita que Supabase pause el proyecto.
- **Publicación**: con `npm run publicar`, que copia lo que llegó a `main` al repositorio público; ahí GitHub Pages lo publica con `.github/workflows/pages.yml`, en https://reservao.github.io/gestiondeproyectos/. Solo se publica si el responsable lo pide (detalle en `README.md`). Desde el 24-11-2026 sirve la app compilada (el 23-11 se veía en blanco porque Pages servía el código fuente).
- **Repositorio público**: el dueño es `reservao`. El responsable tiene permiso de **escritura**, no de administrador (no puede cambiar Settings, secretos de Actions ni colaboradores).
- **Respaldo**: copia privada completa, con historial, en la cuenta de GitHub del responsable (`gestiondeproyectos`, creada el 26-11-2026). No se sincroniza sola: para actualizarla, `git push` a ese remoto.

## 2. Decisiones tomadas (24-11-2026)

El objetivo es convertir esta app en un **hub**: un gestor de proyectos que además aloje otras herramientas internas, con **un solo inicio de sesión** y un **rol distinto por herramienta**.

| Tema | Decisión |
|---|---|
| Forma | **Una sola app**: cada herramienta es un módulo dentro del mismo código. Nada de apps separadas con inicio de sesión compartido |
| Alcance de la primera versión | **Solo el gestor de proyectos + usuarios y roles + la estructura para integrar herramientas**. Ninguna otra herramienta se integra todavía |
| Repositorio del hub | **Repositorio nuevo en la cuenta del responsable** (nombre por confirmar, propuesta `hub-herramientas`, privado) |
| Base de datos y cuentas | **Proyecto nuevo de Supabase**, región São Paulo. Será el único sistema de cuentas del hub |
| Inicio de sesión | **Solo correo y contraseña**. Sin Google ni Microsoft. Sin registro público: se entra por invitación |
| Correo | **Brevo** (SMTP para invitaciones y recuperación de contraseña), como en la herramienta Solicitudes de Diseño |
| Roles globales | Un **superadmin** (todas las herramientas) y un **admin por herramienta** |
| Permisos de admin de herramienta | Invita personas y da o quita acceso **a su herramienta**. Solo el superadmin desactiva cuentas y nombra admins |
| Cuentas | **Todos** los miembros del equipo tendrán cuenta |
| Modo demo | **Se elimina** |
| Menú | Menú **desplegable** en la barra superior con las herramientas. Muestra las que la persona puede usar; el superadmin ve todas, incluidas las desactivadas o en desarrollo |
| Hosting | Recomendado **Cloudflare (Workers con archivos estáticos)**, dominio gratuito `workers.dev`. No decidido formalmente (sección 6) |

### Roles en Gestión de Proyectos (aprobados)

Hoy la app **no tiene permisos**: el campo "rol" de cada persona es texto libre y jefe/consultores son asignaciones por proyecto. Se reutilizan esos conceptos como roles reales:

| Rol | Ve | Edita |
|---|---|---|
| Superadmin | Todo el hub | Todo; crea usuarios y nombra admins |
| Admin de Gestión | Todo en Gestión | Todo en Gestión; asigna roles en Gestión |
| Jefe de proyecto | Todos los proyectos | Crea proyectos; edita todo en los que dirige |
| Consultor | Todos los proyectos | Tareas, avance de la Gantt y notas de los proyectos donde participa; su planificación semanal |

La pantalla **Equipo** pasa a mostrar los usuarios con acceso a Gestión (desaparece la tabla `personas` como lista aparte).

## 3. Plan por etapas

Trabajar **una rama por etapa** y que el responsable apruebe cada una antes de seguir.

1. **Preparación**
   - Crear el repositorio nuevo y traer este código con su historial.
   - Responsable: crear el proyecto de Supabase (São Paulo, registro público desactivado, contraseña mínima de 8) y tener la clave SMTP de Brevo.
   - Avisar a `reservao` antes de mover el código (es su repositorio y no tiene licencia).
2. **Base técnica**
   - Pasar `supabase/schema.sql` a migraciones versionadas (`supabase/migrations/`) con pruebas de seguridad por rol.
   - Eliminar el modo demo (`BackendLocal`, datos de ejemplo, `npm run build:demo`).
   - Corregir la recarga completa (sección 7, punto 2).
3. **Usuarios**
   - Tablas `perfiles` (con marca de superadmin y `activo`), `herramientas` y `accesos` (usuario, herramienta, rol).
   - Login, invitación, definir contraseña, recuperación, cerrar sesión y cierre por inactividad.
   - Función de servidor (Edge Function) para invitar y desactivar usuarios: crear cuentas exige la clave de servicio, que nunca va al navegador.
   - Panel de usuarios: el superadmin ve todo; cada admin, solo su herramienta.
4. **Estructura del hub**
   - Registro de herramientas: una carpeta por herramienta (`src/herramientas/<slug>/`) con su ficha (nombre, ícono, ruta, roles, tipo).
   - Menú desplegable, página de inicio y protección contra errores por herramienta (si una falla, el resto sigue).
   - Soporte para herramientas **nativas** y **embebidas** (sección 4).
   - Comando y plantilla para crear una herramienta nueva, más una guía corta.
   - Gestión de Proyectos queda como la única herramienta registrada.
5. **Roles en Gestión**: aplicar la tabla de la sección 2 en la base de datos (RLS) y en las pantallas.
6. **Pruebas y publicación**: un usuario de prueba por rol (más uno desactivado) y publicación en Cloudflare.

### Reglas para construirlo

- **Toda autorización en la base de datos** (RLS y funciones SQL). Ocultar botones es comodidad, no seguridad.
- El rol se lee siempre de las tablas, **nunca de `user_metadata`**. Toda política verifica que el perfil esté activo.
- La clave de servicio solo vive en secretos de Edge Functions y en `.env.local`.
- Cada herramienta guarda sus tablas en su propio esquema de Postgres.

## 4. Cómo se integrarán herramientas más adelante

| | Nativa | Embebida |
|---|---|---|
| Qué es | Módulo escrito dentro del hub | App independiente mostrada dentro del hub, con el menú visible |
| Cuándo | Guarda datos, necesita roles o saber quién es el usuario | Solo procesa archivos en el navegador y no guarda nada |
| Código | En el repositorio del hub | En su propio repositorio; el hub copia una versión fija |

Una embebida puede pasar a nativa cuando necesite datos o roles. El código de una página web es público: lo que se protege son los datos. En una embebida sin datos, el acceso consiste en mostrarla o no en el hub.

**Mantenimiento y actualización**

- Todo cambio va por rama y pull request. El CI revisa tipos y corre las pruebas; al aprobarse, Cloudflare publica solo.
- Los cambios de base de datos van como migraciones en el mismo flujo, nunca a mano en el panel.
- Embebidas: una tarea automática detecta versiones nuevas en su repositorio y abre un pull request en el hub.
- Cloudflare guarda versiones anteriores para volver atrás. Las migraciones se corrigen con otra migración.
- El superadmin activa, desactiva o marca "en desarrollo" una herramienta desde la base de datos, sin publicar código.
- En el repositorio del hub conviene exigir pull request para publicar y asignar un responsable por carpeta (`CODEOWNERS`).

**Agregar una herramienta**: crear la carpeta con el comando y la plantilla → migración que la registra (y, si es nativa, sus tablas y RLS) → pull request → aparece "en desarrollo" → el superadmin la activa y su admin da acceso.

### Inventario de herramientas futuras (no integrar todavía)

| Herramienta | Qué es | Tipo previsto | Roles |
|---|---|---|---|
| EquipoTCT (`reservao/EquipoTCT`) | HTML/JS estático, convierte Word de competencias en Excel en el navegador (SOT, Carga, Plano) | Embebida | Solo acceso |
| Analizador de Encuestas (`reservao/Analizador-de-Encuestas`) | Un HTML de ~700 KB con librerías desde CDN | Embebida | Solo acceso |
| Previsión de Consumo (`reservao/prevision-consumo-app`) | Flask + pandas en Render. Cloudflare no ejecuta Python | Nativa, reescrita en JavaScript (~300 líneas) | Solo acceso |
| Solicitudes de Diseño (repositorio privado del responsable) | App completa en piloto (React + Supabase, roles `colaborador`, `disenador`, `admin`) | Nativa, se migra **solo si el piloto funciona** | Sus tres roles, como accesos a esa herramienta |

El repositorio `reservao/prueba` no es una herramienta.

**Solicitudes de Diseño como referencia**: usa el mismo stack y sirve de base para la etapa 3. Su `src/lib/auth`, sus pantallas de login, invitación y recuperación, su función `admin-users`, sus migraciones con pruebas pgTAP y su `docs/guia-cuentas.md` (Supabase, Brevo, Cloudflare) se pueden adaptar. Su decisión J-16 ya preveía integrarse a un hub. Al migrarla habrá que mover tablas, adjuntos, cola de correos, tarea diaria y respaldos; las contraseñas en principio se pueden conservar entre proyectos de Supabase, pero hay que probarlo. Después se elimina su proyecto de Supabase para liberar el cupo gratuito.

## 5. Funciones recientes que el plan debe respetar

- **Enlace para clientes** (`src/lib/compartir.ts`, ruta `#/cliente/...`): la Gantt viaja comprimida dentro del enlace, sin servidor ni login. En el hub debe seguir siendo una ruta pública. Un enlace ya enviado **no se puede revocar** y muestra la foto del momento en que se generó.
- **Líneas de negocio**: tabla `lineas_negocio`, obligatoria al crear un proyecto, con filtro general guardado en el navegador.

## 6. Publicación: Cloudflare frente a Vercel (evaluado 23-11-2026)

**Recomendado Cloudflare.** La app es estática y el responsable ya tiene cuenta.

- **Cloudflare Workers (gratis)**: archivos estáticos sin costo ni tope de peticiones, 100 Workers por cuenta, 3.000 minutos de build al mes. Se puede publicar desde el PC con `wrangler deploy`, sin depender del dueño del repositorio. Cloudflare Access protege la página (gratis hasta 50 usuarios), pero no la API de Supabase.
- **Vercel, descartado**: el plan Hobby es solo para uso personal o no comercial (una herramienta de empresa exige Pro, desde US$20 de crédito al mes) y bloquea despliegues de quien no es dueño de la cuenta.
- Con una sola app, el dominio gratuito `workers.dev` sirve. Un dominio propio solo haría falta para compartir sesión entre apps separadas.

**Límites del plan gratuito de Supabase**

| Límite | Impacto |
|---|---|
| 2 proyectos activos | El responsable ya usa uno (Solicitudes); el hub ocupa el segundo |
| 500 MB de base, 50.000 usuarios al mes, 200 conexiones en tiempo real | Suficiente |
| 5 GB de transferencia al mes | Riesgo por la recarga completa (sección 7) |
| 2 correos de autenticación por hora | Bloqueante sin SMTP propio: se resuelve con Brevo (300 al día gratis) |
| Sin respaldos automáticos | Programar un respaldo semanal con GitHub Actions, como Solicitudes |
| Pausa tras 1 semana sin uso | Riesgo en vacaciones; los datos se conservan |

## 7. Problemas conocidos del código actual

1. **Seguridad**: `schema.sql` da acceso total a cualquier usuario autenticado: toda persona con cuenta puede ver, editar y borrar todo. La app ya no permite registrarse, pero la protección depende de que el registro siga **desactivado en el panel de Supabase** ([piloto.md](piloto.md), paso 3). Lo resuelven las etapas 1, 3 y 5.
2. **Transferencia**: cada cambio hace que todas las pantallas abiertas descarguen la base completa (`recargar` en `src/lib/store.tsx`). Ejemplo: 1 MB de datos, 8 personas y 50 cambios al día dan unos 9 GB al mes, casi el doble del límite.
3. **Sin roles**, y la cuenta no está vinculada a una persona del equipo. Cerrar sesión ya existe.
4. ✅ Resuelto: el workflow de Pages ya pasa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, así que lo publicado usa los datos del piloto.
5. `schema.sql` usa nombres genéricos (`personas`, `proyectos`) y no debe ejecutarse en un proyecto de Supabase que tenga otros datos.

## 8. Pendientes y preguntas abiertas

- Confirmar el nombre del repositorio del hub (propuesta `hub-herramientas`, privado).
- Avisar a `reservao` del plan y del traslado del código.
- ¿Qué roles pueden generar enlaces para clientes? Propuesta: admin de Gestión y jefe del proyecto.
- ¿Las líneas de negocio limitan permisos (por ejemplo, un jefe que solo ve su línea) o son solo un filtro? Hoy son solo un filtro.
- Remitente de Brevo: sin dominio de la empresa, los correos pueden caer en spam.

## 9. Cómo retomar en otro computador

1. Instalar Node.js 22 o superior, Git y GitHub CLI (`gh auth login`).
2. Clonar: `git clone https://github.com/FCH-CIRCULAR/Operacion.git` y trabajar en la rama `Dev` (reglas en `CLAUDE.md`).
3. `npm install` y `npm run dev`. Sin `.env`, la app arranca en modo demo.
4. Para revisar Solicitudes de Diseño como referencia, clonar su repositorio privado y leer su `docs/handoff.md`.
5. Abrir Claude Code en la carpeta y pedirle que lea este archivo. Indicarle qué etapa del plan quieres empezar, o seguir con el diseño (sección 10).

## 10. Mejoras de diseño en curso (desde el 07-12-2026)

Se trabaja la interfaz de la app actual (no el hub) con el skill de diseño **Impeccable** (`/impeccable`). El registro de lo hecho, paso a paso, está en [cambios-impeccable.md](cambios-impeccable.md). Cada persona lo instala para sí misma, a nivel de usuario: `npx impeccable install --providers=claude --scope=global` (no se instala en el repositorio).

### Para partir la próxima sesión (cierre del 14-12-2026)

**En qué quedó:** Semana tiene hechos los 5 hallazgos prioritarios de la octava revisión (26/40) y 9 de los otros 13 P2. No se ha vuelto a puntuar después de esos cambios.

**Del lado del responsable, en el piloto:**
1. Agregar la columna `hecho_el` en Supabase (tres líneas de SQL en [propuesta-fecha-hecho.md](propuesta-fecha-hecho.md)). Mientras falte, la app guarda igual, pero lo atrasado que se resuelve desaparece de la semana al recargar.
2. Con la versión nueva publicada, probar con el Supabase real dos cosas que solo se probaron simuladas: que lo atrasado resuelto siga ahí al recargar, y el aviso "No se guardó" con Reintentar.

**Siguiente trabajo en Semana (P2 abiertos; el responsable aún no elige).** Orden sugerido:
1. F32: título y enlace al proyecto muy juntos para tocarlos en el teléfono.
2. F33: la Matriz no tiene encabezados para el lector de pantalla.
3. F10: atajos de teclado para cambiar de semana.
4. F11: huecos entre tarjetas a 1440 px.

Después conviene una novena revisión de Semana, para ver si el puntaje sube.

**No tocar sin hablarlo antes:** la tabla "Proyectos en curso" de Inicio (postergada), el doble uso de "pendiente" (se queda así) y el hub (en pausa).

**Archivos de contexto** (en la raíz, no se publican):

- `PRODUCT.md`: usuarios, propósito, qué distingue a la app, restricciones y principios de producto.
- `DESIGN.md`: el sistema visual actual (colores, tipografía, componentes) y sus reglas: índigo solo para acción y selección, rojo solo para lo atrasado o peligroso, densidad compacta, nada que parezca plantilla genérica ni "AI slop". `.impeccable/design.json` se genera junto con él.
- `.impeccable/critique/` guarda las revisiones de cada pantalla en el computador de quien las corrió (no se suben a Git).

**Revisión de Inicio (07-12-2026): 22/40, aceptable.** 36 hallazgos (8 P1, 20 P2, 8 P3). Lo más grave: cifras que no cuadraban entre indicadores, listas y Semana; estructura de plantilla genérica (4 tarjetas iguales y 3 columnas iguales); y hitos de gestión que se cierran con un clic, con fecha de hoy y sin n° de OC.

El responsable eligió atacar primero las cifras, que Inicio parta en "lo mío" y abordar solo los 5 problemas prioritarios. Plan:

1. ✅ **Lo atrasado se ve siempre** (hecho el 07-12-2026). Hay un panel "Atrasados a hoy" que no desaparece en "Próxima semana", los textos dicen la semana elegida y los cuatro indicadores bajan a su panel en la misma página.
2. ✅ **Que las cifras cuadren con Semana** (hecho el 09-12-2026). Una sola regla de "atrasado" (`estaAtrasado` en `src/lib/agenda.ts`): no está hecho y su fecha límite pasó, también para las actividades de la Gantt. Cada atraso que cuenta el punto de salud se ve en su columna de la tabla.
3. ✅ **Reordenar Inicio y partir en "lo mío"** (hecho el 09-12-2026). Frase de estado en vez de las 4 tarjetas, una sola lista por tiempo con los hitos de gestión arriba, y "¿Quién eres?" recordado en el navegador, con cambio a "Todo el equipo" en la misma pantalla. La tabla de proyectos no cambió.
4. ✅ **Cierre seguro de hitos de gestión** (hecho el 09-12-2026). Al marcar un hito se piden la fecha real (viene con la de hoy) y el n° de OC o factura, opcional, que queda en las notas; con Enter se confirma. Al desmarcarlo se conserva la fecha real.
5. ✅ **Pasada final y nuevas revisiones** (hecho el 09-12-2026). Inicio pasó de 22 a **29/40** en cinco revisiones (22 → 25 → 26 → 26 → 29), la primera vez en la banda "bueno".

**Inicio: lo que queda.** La tabla "Proyectos en curso" está **postergada**: el responsable quiere hablarla antes con dos jefes de proyecto. No tocarla hasta entonces. También quedan:
- el espacio vacío a 1440 px (va con la tabla);
- varios deslizadores de avance abiertos a la vez;
- el anillo de la insignia "Alta";
- la ayuda de los grupos;
- las acciones en lote.

**Revisión de Semana (09-12-2026): 27 → 27 → 26/40.**
- **Ya hecho:**
  - la semana, la vista y "Solo lo que falta" quedan en la dirección;
  - la Matriz se apila en el teléfono;
  - las filas marcadas no saltan;
  - un resumen del equipo arriba;
  - los hitos de gestión sin fecha tienen su fecha en la misma pantalla;
  - la marca "Tú", y tu tarjeta sale primero;
  - el foco sigue al ítem cuando cambia de lugar (`src/lib/foco.ts`);
  - la Matriz muestra el avance;
  - se ordena por fecha;
  - dice "Sin responsable" en todas partes.
- **Por qué no sube el puntaje:** la tercera revisión probó más a fondo y encontró problemas que ya existían.
- **Para la próxima sesión (P1 y P2 de la tercera revisión), en este orden:**
  1. ✅ **[P1] Borrar desde Semana** (hecho el 11-12-2026): una tarea, hito, entregable o actividad se borra con aviso y Deshacer, sin la pregunta "¿Eliminar? Sí/No". Vale también en la ficha del proyecto.
  2. ✅ **[P1] "Poner fecha"** a un hito sin fecha (hecho el 11-12-2026): el aviso dice adónde fue el hito y el foco pasa al siguiente hito sin fecha.
  3. ✅ **[P2] Fecha inválida en la dirección** (hecho el 11-12-2026): se valida con `esFecha` y hay un ErrorBoundary (`src/components/ErrorPantalla.tsx`) alrededor de las pantallas.
  4. ✅ **[P2] Editar una tarea, hito, entregable o actividad** (hecho el 11-12-2026): aviso con Deshacer que dice a qué tarjeta pasó, título con el proyecto ("Editar hito · PRY-001") y lo mismo al reasignar un pendiente.
  5. ✅ **[P2] Otros** (hecho el 11-12-2026):
     - los hitos sin fecha también en las semanas que vienen;
     - "Tú" en gris, no en índigo;
     - el deslizador de avance dentro de la tarjeta de la Matriz;
     - el cambio de semana o de vista se anuncia al lector de pantalla;
     - el foco va al ítem vecino después de eliminar, y a "No" en "¿Eliminar? Sí/No";
     - ✅ el aviso que se corta (hecho el 11-12-2026: ahora es oscuro y el texto pasa a otra línea).
- **El detalle de los 29 hallazgos** está en la revisión guardada en `.impeccable/critique/`. Solo existe en el computador donde se corrió; el resumen está en HISTORIAL.md.

**Cuarta revisión de Semana (11-12-2026): 31/40, bueno** (27 → 27 → 26 → 31). 19 hallazgos: 1 P1, 5 P2, 13 P3. El responsable eligió los 5 prioritarios, en este orden, y subir los datos de 11 a 12 px:
  1. ✅ **[P1+P2] Fechas que se pierden** (hecho el 11-12-2026): la fecha de entrega de la tarea es obligatoria y el aviso dice en qué semana quedó lo que se movió.
  2. ✅ (hecho el 11-12-2026) **[P2] Legibilidad:** lo hecho en `slate-500` en vez de `slate-400` (2,6:1, `Agenda.tsx:174`), y las fechas y atrasos de las filas y tarjetas en 12 px (`Agenda.tsx:179`, `MatrizProyectos.tsx:137`).
  3. ✅ (hecho el 11-12-2026) **[P2] Editor de avance:** que baje siempre a su propia línea; en las tarjetas de 3 columnas aplasta el título a unos 70 px (`Agenda.tsx:267`).
  4. ✅ (hecho el 11-12-2026) **[P2] Teléfono:** controles en una fila y los hitos sin fecha en una línea, para que lo propio no quede bajo unos 330 px.

**Quinta revisión de Semana (11-12-2026): 29/40** (27 → 27 → 26 → 31 → 29). Sin P1. El responsable eligió "Orden visual":
  1. ✅ (hecho el 11-12-2026) tarjetas a su medida, quien no tiene nada en una línea al final, orden por atrasos y Matriz sin nombres cortados (F3, F4, F9, F12, F16).
  2. ✅ (hecho el 11-12-2026) Deshacer de 5 niveles (F5).
  3. ✅ (hecho el 11-12-2026) calendario para elegir la semana y menos paradas de Tab (F1, F2).
  4. ✅ (hecho el 11-12-2026) "Pasar lo pendiente a la semana siguiente", solo los pendientes agregados a mano, y "Ver semana N" en el aviso (F11, F7).
  5. ✅ (hecho el 11-12-2026) los detalles: F6 (solo para hitos, por su fecha real; las tareas y entregables no guardan cuándo se marcaron), F8, F10, F13, F14, F15, F17 y F18. Antes decía: lo atrasado marcado que desaparece al recargar (F6); y detalles P3 (F8, F10, F13, F14, F15, F17, F18).

**Sexta revisión de Semana (11-12-2026): 29/40** (27 → 27 → 26 → 31 → 29 → 29). Dos P1, ambos en los avisos. El responsable eligió "Los avisos":
  1. ✅ (hecho el 11-12-2026) "Ver semana N" resalta y enfoca el ítem movido (F1), y el aviso es cómodo en el teléfono, con botones de 44 px (F4).
  2. ✅ (hecho el 11-12-2026) "Deshacer lo anterior" dice qué deshace (F2). El nombre accesible de "Esta semana" ahora coincide con su texto (F6). La fecha escrita de los hitos sin fecha va en su propia línea en el teléfono (F7).
  3. ✅ (hecho el 11-12-2026) eliminar hitos, entregables y actividades pide confirmación y después deja Deshacer. Las tareas y los pendientes siguen directos (F5, a pedido del responsable).
  - F3 ("pendiente" se usa para dos cosas distintas) queda como está, por decisión del responsable.

**Séptima revisión de Semana (11-12-2026): 30/40** (27 → 27 → 26 → 31 → 29 → 29 → 30). Sin P1. Los dos P2 están hechos; quedan los P3:
  - ✅ (hecho el 14-12-2026) [P2] F1: el orden de las tarjetas se decide al llegar a la semana y no cambia mientras se está en ella.
  - ✅ (hecho el 14-12-2026) [P2] F2: "Ver semana N" mantiene el aviso con Deshacer, que vuelve a contar 10 s.
  - Encontrado al probar (14-12-2026): después de deshacer la fecha de un hito, el foco vuelve al campo de fecha, y ahí un segundo Ctrl+Z no deshace la acción anterior. El botón "Deshacer lo anterior" sí funciona.
  - ✅ (hecho el 14-12-2026) [P3] F3 y F4: el aviso "Deshecho" dice adónde vuelve el ítem y, si se deshace mirando otra semana, ofrece "Ver semana N".
  - ✅ (hecho el 14-12-2026) "Ver semana N" conserva la Matriz y "Solo lo que falta" (encontrado al probar F4).
  - ✅ (hecho el 14-12-2026) [P3] F5: al elegir una fecha que ya pasó, se avisa antes de guardar.
  - ✅ (hecho el 14-12-2026) [P3] F7, F8 y F9: "Pasar…" con aspecto de botón, nombres de los consultores en la Matriz y solo la fecha en lo hecho.
  - [P3] hueco de unos 200 px a 1440 (F6); atajos de semana (F10); acciones en lote (F11); leyenda de tipos (F12); tarjetas sin nombre de región para el lector (F13); "hechos" suelto a 390 (F14); Matriz larga en el teléfono (F15).

**Octava revisión de Semana (14-12-2026): 26/40** (27 → 27 → 26 → 31 → 29 → 29 → 30 → 26). 38 hallazgos: 4 P1, 14 P2, 20 P3. Los cinco prioritarios ya existían antes de los cambios del 14-12; esta revisión probó más a fondo. El responsable eligió los 5 prioritarios, partiendo por F2 y F5:
  - ✅ (hecho el 14-12-2026: "N pendientes quedaron en semanas anteriores", con Traer, en Semana y en Inicio) [P1] F2: un pendiente sin terminar de una semana pasada no aparece en la actual, aunque la pantalla dice que incluye lo atrasado (`src/lib/agenda.ts`).
  - ✅ (hecho el 14-12-2026: aviso fijo con Reintentar; probado con un Supabase simulado, falta en el piloto) [P1] F5: si falla un guardado, `recargar` borra el error casi al instante (`fallo` en el store).
  - ✅ (hecho el 14-12-2026) [P1] F3: con una línea filtrada, un pendiente agregado sin proyecto no se ve y el aviso no lo explica.
  - ✅ (hecho el 14-12-2026) [P1] F1: al cambiar la semana de un pendiente, el aviso no dice adónde fue (`EditorAgenda` no pasa `vista`).
  - ✅ (hecho el 14-12-2026) [P2] F4: al poner una fecha pasada en la semana actual, el aviso manda a otra semana, pero el ítem sigue a la vista como atrasado.
  - [P2] Otros (✅ = hecho el 14-12-2026): ✅ foco perdido al llegar a 100 % (F6); ✅ tareas atrasadas hechas que no se cuentan (F7; falta agregar las columnas en Supabase, ver [propuesta-fecha-hecho.md](propuesta-fecha-hecho.md)); ✅ salto de 46 px con "Solo lo que falta" (F8); ✅ filtro por persona (F9); atajos (F10); huecos a 1440 (F11); ✅ hitos sin fecha siempre abiertos (F12); ✅ proyecto solo con código (F13); ✅ pasar un solo pendiente (F15); ✅ ayuda de tipos (F17); ✅ "Sin nada asignado" con una línea filtrada (F20); título y enlace muy juntos (F32); Matriz sin encabezados para el lector (F33).
  - Los P3 están en la revisión guardada en `.impeccable/critique/`, que no se sube a Git.

**Para más adelante:**
- ✅ pasada final (11-12-2026): F4, F6, F11, F12 y F16 de la cuarta revisión. F7 (un solo nivel de Deshacer) quedó hecho en la quinta. Quedan de esa revisión F8, F9, F10, F13, F14 (atajos) y el resto de F15;
- el contraste de las iniciales de los avatares de color medio (`tintaSobre` no siempre llega a 4,5:1);
- los atajos de teclado;
- los detalles P3.
