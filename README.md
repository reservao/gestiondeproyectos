# Gestión de Proyectos

App interna para gestionar de forma centralizada los proyectos del equipo y el trabajo de cada semana. Todo el equipo tiene el mismo acceso, sin roles.

## Qué incluye (v0.1)

- **Inicio**: entregables, hitos y tareas de esta semana o de la próxima, cosas atrasadas y estado de cada proyecto (avance de la Gantt, hitos cumplidos o vencidos, próximo hito y próximo entregable).
- **Líneas de negocio**: cada proyecto pertenece a una línea (obligatoria al crearlo). El filtro del menú lateral muestra solo una línea en todas las pantallas. Las líneas se administran con el botón ⚙ junto al filtro.
- **Proyectos**: código, cliente, fechas, estado, jefe de proyecto y consultores. Cada proyecto tiene:
  - **Gantt**: actividades con responsable y % de avance. Las barras se arrastran para mover fechas y se estiran desde los bordes. Entregables e hitos aparecen como ◆.
  - **Compartir con cliente**: desde la pestaña Gantt se genera un enlace de solo lectura con la Gantt completa (actividades, entregables e hitos). Los datos viajan dentro del enlace, así que muestra el estado del momento en que se generó.
  - **Hitos de gestión**: checklist para marcar si se cumplió cada hito, con fecha planificada, fecha real y notas (n° de OC, n° de factura…). Cada proyecto nuevo trae la plantilla: kick off interno, firma de ficha de inicio, creación de PEP, kick off con cliente, OC, factura, cierre y ficha de cierre. Se pueden agregar más (Factura 2, etc.).
  - **Entregables**: qué se entrega, cuándo y quién es responsable.
  - **Notas**: cuaderno estilo OneNote con páginas, editor con formato (títulos, negrita, resaltado, listas, fecha) y búsqueda. Hay notas del proyecto y notas del cliente; las del cliente se ven desde todos sus proyectos.
  - **Tareas**: kanban (Por hacer / En curso / En revisión / Hecho) con responsable, fecha y prioridad. Las atrasadas se marcan en rojo.
- **Semana**: lo que toca hacer en la semana, **por persona** o **por proyecto**. Junta lo que viene de los proyectos (actividades de la Gantt, entregables, hitos y tareas) con pendientes que se agregan a mano para esa semana. En la semana actual también aparece lo atrasado.
- **Gantt general**: todos los proyectos activos en una sola línea de tiempo, con filtro por persona.
- **Equipo**: personas, sus proyectos (como jefe o consultor) y su carga de la semana.
- **Herramientas** (menú lateral): **Equipo TCT** y **Analizador de Encuestas** se usan dentro de la app; **Solicitudes de Diseño** se abre en otra pestaña con su propio inicio de sesión. Todas las personas con cuenta ven todas las herramientas.

## Herramientas integradas

Equipo TCT y Analizador de Encuestas viven en sus propios repositorios. La app guarda una copia fija de cada una en `public/herramientas/<slug>/`, con el commit de origen anotado en `public/herramientas/versiones.json`. La lista del menú está en `src/lib/herramientas.ts`.

Para traer la última versión de una herramienta:

```bash
npm run herramientas                  # todas
npm run herramientas -- equipo-tct    # solo una
```

Revisar que funcione (`npm run dev`) y subir el cambio como cualquier otro. Son páginas que procesan los archivos en el navegador y no guardan datos; sus archivos se pueden abrir sin iniciar sesión, igual que en sus repositorios públicos.

## Dónde se trabaja y dónde se publica

- **Código**: este repositorio, `FCH-CIRCULAR/Operacion`. Se trabaja en `Dev` (reglas en [CLAUDE.md](CLAUDE.md)). El paso de `Dev` a `QA` y de `QA` a `main` lo hace el **equipo de QA**; quienes desarrollan no abren ni fusionan esos pull requests.
- **App publicada**: **https://reservao.github.io/gestiondeproyectos/**, con GitHub Pages desde el repositorio público `reservao/gestiondeproyectos`. La organización tiene el plan gratuito de GitHub, que no permite Pages en repos privados.

Para publicar lo que está en `main`, quien tenga permiso de escritura en `reservao/gestiondeproyectos` ejecuta:

```bash
npm run publicar                  # publica main
npm run publicar -- --desde Dev   # publica otra rama, solo si el responsable lo pide
npm run publicar -- --prueba      # muestra qué se publicaría, sin subir nada
```

El script ([scripts/publicar.mjs](scripts/publicar.mjs)) sube a ese repositorio **público** un solo commit con el código de `main`, sin el historial de este repo y sin lo privado o interno: `solicitudes-diseno/` y su script, `HISTORIAL.md`, `CLAUDE.md`, `.claude/` y el contexto de diseño (`PRODUCT.md`, `DESIGN.md` y `.impeccable/`). GitHub Pages publica solo en unos dos minutos (`.github/workflows/pages.yml`, que en este repositorio aparece como omitido).

- Todo lo demás que llegue a `main` queda público al publicar: no escribas claves, contraseñas, correos personales ni datos de clientes en el repositorio.
- En `reservao/gestiondeproyectos` no se hacen cambios directos: los cambios se hacen aquí y se publican con el script.

## Solicitudes de Diseño (copia para revisión)

[`solicitudes-diseno/`](solicitudes-diseno/) es una **copia de solo lectura** del código de Solicitudes de Diseño, para que QA lo revise. La app no la usa: el menú abre el sitio publicado de Solicitudes. Su desarrollo sigue en su propio repositorio y la copia se actualiza con `npm run solicitudes` (detalle en [solicitudes-diseno/COPIA.md](solicitudes-diseno/COPIA.md)).

## Probar la demo

`npm run build:demo` genera `demo/gestion-de-proyectos.html`: la app entera en un solo archivo que se puede abrir directamente en el navegador. Funciona en modo demo, con los datos guardados en ese navegador.

## Probarla en local

```bash
npm install
npm run dev
```

Sin configurar nada, la app funciona en **modo demo**: guarda los datos en el navegador y arranca con datos de ejemplo. Se pueden borrar con "Reiniciar datos de ejemplo", en el menú lateral.

## Usarla en equipo (datos compartidos con Supabase)

Para el piloto actual, seguir la guía [docs/piloto.md](docs/piloto.md) (Supabase y cuentas con correo y contraseña). Resumen general:

1. Crear un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecutar [`supabase/schema.sql`](supabase/schema.sql).
3. Copiar `.env.example` a `.env` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Están en Project Settings → API.
4. En Authentication → URL Configuration, agregar la URL donde se publique la app.
5. `npm run build` y publicar la carpeta `dist/`, por ejemplo en Vercel, Netlify o GitHub Pages.

Cada persona entra con correo y contraseña; las cuentas las crea el administrador en Supabase. Los cambios de uno se ven en tiempo real en las pantallas de los demás.

## Stack

React + TypeScript + Vite, Tailwind CSS, date-fns y Supabase (opcional). La Gantt y el kanban están hechos a mano, sin librerías externas.

## Documentación

- [Investigación de alternativas](docs/investigacion-alternativas.md)
- [Puesta en marcha del piloto](docs/piloto.md)
- [Handoff y plan del hub de herramientas](docs/handoff.md)
