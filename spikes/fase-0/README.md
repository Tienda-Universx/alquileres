# Fase 0 — Harness experimental

Este directorio es autónomo y no forma parte de los workspaces productivos. El harness usa Bun 1.4.5 y dependencias fijadas exactamente en `package.json`. No se conecta a servicios productivos ni crea infraestructura externa.

## Alcance de las pruebas

- PostgreSQL 17 efímero en GitHub Actions y `pg` 8.23.1.
- Consultas parametrizadas, prepared statements nombrados y tipos `numeric`, `jsonb`, `text[]` y `timestamptz`.
- Drizzle ORM 0.45.1: insert/select y precisión decimal.
- Drizzle Kit 0.31.11: generación y aplicación de migraciones.
- Transacciones y rollback.
- PostgreSQL RLS: rol de aplicación sin `SUPERUSER` ni `BYPASSRLS`, contexto transaccional `set_config('app.tenant_id', ..., true)`, filtro de lectura, protección de escritura, contexto ausente y reutilización de una conexión.
- Better Auth 1.7.30 + adapter Drizzle 1.7.30 + PostgreSQL: signup y lectura de sesión bajo Bun.
- Workers Vitest 4.1.12 / `workerd` local con `remoteBindings: false`.

## RLS: política y cobertura

La política experimental utiliza:

```sql
tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
```

La conversión con `NULLIF` evita intentar convertir la cadena vacía a UUID cuando el parámetro de sesión no está definido o queda vacío tras una transacción. El test mantiene una conexión de aplicación con pool de tamaño uno y compara `pg_backend_pid()` antes y después de alternar contextos.

La suite comprueba:
- A ve registros de A y no ve registros de B.
- A no puede actualizar registros de B; el test comprueba que el resultado de `UPDATE ... RETURNING` contiene cero filas y verifica con el rol propietario que B no fue alterado.
- A puede actualizar un registro propio.
- Un `INSERT` que intenta asignar un registro a B bajo contexto A es rechazado por RLS.
- Tras rollback, la conexión reutilizada no conserva el tenant A; sin contexto no puede leer ni modificar filas.
- B ve registros de B y no ve registros de A.
- El PID del backend se mantiene para demostrar reutilización de la conexión.
- El test separado de rollback verifica que la fila insertada dentro de la transacción revertida no persiste.

**Estado de evidencia RLS:** FAIL en la primera ejecución observada (ver abajo). La corrección `NULLIF(..., '')` está en el código, y la cobertura de UPDATE cross-tenant fue reforzada. Aún no hay una ejecución posterior con resultado PASS que valide esa corrección. No considerar RLS aprobado hasta disponer de un log de PostgreSQL exitoso de una ejecución nueva.

## Versiones fijadas

| Componente | Versión |
|---|---:|
| Bun | 1.4.5 |
| PostgreSQL | 17.12 observado en el primer runner |
| `pg` | 8.23.1 |
| Drizzle ORM | 0.45.1 |
| Drizzle Kit | 0.31.11 |
| Better Auth | 1.7.30 |
| Better Auth Drizzle adapter | 1.7.30 |
| `@cloudflare/vitest-plugin` | 1.10.3 |
| Vitest | 4.1.12 |

## Evidencia observada

### Ejecución 47899314329

[GitHub Actions — ejecución 47899314329](https://github.com/Tienda-Universx/alquileres/actions/runs/47899314329)

Commit probado: `5721553abbcf0340304686eedf2a7c05e0bb4deb`.

Evidencia descargada de su artifact:
- Bun 1.4.5 y PostgreSQL 17.12.
- Drizzle Kit `generate`: PASS; generó cinco tablas.
- Drizzle Kit `migrate`: PASS; aplicó migraciones con driver `pg`.
- Pruebas PostgreSQL: 4 PASS y 1 FAIL. El fallo RLS fue `22P02 invalid input syntax for type uuid: ""`.
- Better Auth: PASS; 1 prueba y 5 assertions (signup y get-session).
- Workers Vitest: PASS; 1 test local con binding sintético.

La ejecución global apareció como exitosa porque los comandos canalizados a `tee` no propagaban correctamente el código de salida. El workflow fue corregido para usar `set -euo pipefail`; el resultado global histórico no acredita RLS.

### Ejecución 47899500551

[GitHub Actions — ejecución 47899500551](https://github.com/Tienda-Universx/alquileres/actions/runs/47899500551)

Estado observado durante esta revisión: `queued`, sin jobs reportados por la API. No hay logs ni artifacts nuevos disponibles para confirmar la corrección RLS.

## Lockfile

En la primera ejecución, Bun 1.4.5 generó `bun.lock` y se incluyó en el artifact de CI (64087 bytes). Sin embargo, la rama consultada no contiene `spikes/fase-0/bun.lock`. Un artifact no equivale a un archivo versionado.

El workflow contempla bootstrap sin frozen únicamente si el archivo no existe; si existe, utiliza `bun install --frozen-lockfile`. El job de persistencia depende del éxito de PostgreSQL y Workers. Después de crear el lockfile, el workflow intenta iniciar una ejecución explícita `workflow_dispatch` para validar el estado ya versionado. **Hasta que el archivo aparezca en el árbol Git y una ejecución posterior muestre instalación frozen exitosa, el lockfile sigue pendiente.**

## Workflow y manejo de errores

El workflow dedicado:
- Solo opera sobre `spike/fase-0-execution-environment`.
- Usa PostgreSQL efímero en runner `ubuntu-24.04`.
- Separa PostgreSQL y Workers Vitest en jobs independientes.
- Usa `set -euo pipefail` y `tee` con propagación de errores.
- Conserva artifacts de evidencia durante siete días.
- Solo permite persistencia después de que ambos jobs de validación terminen en `success`.
- Restringe `contents: write` y `actions: write` al job que persiste el lockfile y dispara la validación frozen. No requiere PAT ni secretos personales.

Los pushes autenticados con `GITHUB_TOKEN` no generan automáticamente nuevos eventos de workflow. Por eso, el job de persistencia solicita explícitamente un nuevo `workflow_dispatch` tras incorporar el lockfile.

## Hyperdrive

**BLOCKED.** No se validó Hyperdrive real ni se debe inferir su compatibilidad a partir de Workers Vitest local. Para probarlo se necesitaría un recurso Hyperdrive configurado contra una base PostgreSQL de prueba, los identificadores/credenciales de conexión correspondientes y autorización explícita para utilizar esa infraestructura. No se creó ningún recurso Cloudflare, no se hizo despliegue y no se usaron servicios de Axion.

## Estado al actualizar esta documentación

- PostgreSQL, `pg`, prepared statements y tipos: PASS en ejecución histórica.
- Drizzle ORM y Drizzle Kit generate/migrate: PASS en ejecución histórica.
- Transacciones y rollback: PASS en ejecución histórica.
- Better Auth signup y sesión: PASS en ejecución histórica.
- Workers Vitest local: PASS en ejecución histórica.
- RLS tras corrección `NULLIF`: PENDIENTE de nueva ejecución satisfactoria.
- Aislamiento de UPDATE cross-tenant: PENDIENTE de nueva ejecución con la cobertura reforzada.
- Lockfile versionado: PENDIENTE.
- Instalación frozen posterior al versionado: PENDIENTE.
- Hyperdrive: BLOCKED.

No se declara Fase 0 completada hasta que las pruebas pendientes tengan evidencia real. No se modifica `main`, no se modifican ADR, no se crea ni fusiona PR y no se inicia Fase 1.
