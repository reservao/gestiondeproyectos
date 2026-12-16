# Guardar cuándo se hizo cada cosa

**Estado:** aprobada y programada (14-12-2026). Falta agregar las columnas en el Supabase del piloto.
**Viene de:** F7 de la octava revisión de Semana ([handoff.md](handoff.md), sección 10).

## El problema

Si una tarea de una semana anterior se marca como hecha hoy:

- Semana la muestra tachada, pero no la suma en "hechos".
- Al recargar la página, desaparece.

Lo mismo pasa con los entregables y las actividades de la Gantt. Así, quien cierra la semana no ve justo lo que costó sacar adelante.

La causa es que la app guarda **que** algo está hecho, pero no **cuándo** se hizo. Los hitos de gestión no tienen el problema, porque guardan su fecha real. Los pendientes tampoco, porque pertenecen a una semana.

## La solución

Guardar la fecha en que se marcó como hecho en `tareas`, `entregables` y `actividades`, en una columna nueva y opcional, `hecho_el`.

**Qué cambia en pantalla**

- Lo atrasado que se resuelve esta semana sigue en ella, tachado, también después de recargar.
- Suma en "N hechos" de Semana y sale en "Hecho esta semana" de Inicio, igual que los hitos.

**Qué no cambia**

- La regla de "atrasado" y las fechas de compromiso.
- Lo que ya estaba hecho: queda sin fecha y se ve igual que hoy. No se puede saber cuándo se hizo.

**Reglas**

- Al marcar como hecho, se guarda la fecha de hoy. Al desmarcar, se borra. Deshacer deja lo que había.
- Da lo mismo desde dónde se marque: Semana, Inicio, la ficha, el tablero de tareas o el avance de la Gantt. Se resuelve en un solo lugar del código, donde se guarda todo (`guardar`, en `src/lib/store.tsx`).

## Cambio en Supabase

Tres columnas opcionales. No borra ni modifica datos, y se puede correr más de una vez sin problema:

```sql
alter table tareas      add column if not exists hecho_el date;
alter table entregables add column if not exists hecho_el date;
alter table actividades add column if not exists hecho_el date;
```

También están en `supabase/schema.sql`, para las instalaciones nuevas.

## Pasos en el piloto

1. En Supabase → **SQL Editor**, correr las tres líneas.
2. En **Table Editor**, comprobar que `tareas`, `entregables` y `actividades` tienen `hecho_el`.
3. Publicar la versión nueva de la app.
4. Marcar una tarea atrasada, recargar y comprobar que sigue ahí, tachada.

Agregar las columnas antes no afecta a la versión publicada hoy: sigue funcionando igual.

**Si se publica antes de agregar las columnas**, la app sigue guardando bien, pero sin la fecha: al recargar, lo atrasado resuelto desaparece, como hoy. La app reconoce si la columna existe al cargar los datos. Después de agregarla basta con recargar la página.

**Para volver atrás:** publicar la versión anterior. Las columnas pueden quedar; nadie las usa.

## Alternativas

| Opción | A favor | En contra |
|---|---|---|
| **A. Columna `hecho_el`** (elegida) | Resuelve el problema completo y permite después un cierre de semana | Requiere correr un SQL en Supabase antes de publicar |
| B. Contar solo lo marcado en la visita | No toca Supabase | Al recargar se pierde igual, y otra persona no lo ve |
| C. Dejarlo como está | Nada que hacer | El trabajo atrasado que se resuelve sigue sin verse |

## Qué falta

Que quien administre el Supabase del piloto corra las tres líneas.
