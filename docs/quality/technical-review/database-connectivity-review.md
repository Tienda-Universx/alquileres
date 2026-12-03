# Revisión de conectividad PostgreSQL: Bun, Workers, Hyperdrive y Drizzle

## Estado actual y restricción

ADR 0002 está aceptado con estrategia de conexión diferida. El repositorio declara `drizzle-orm@0.45.1`, pero no incluye driver, conexión, pool, schema, migraciones, DATABASE_URL ni tests de integración. No se modificó esta decisión ni se implementó código.

## Evidencia documental externa consultada

Documentación oficial consultada el 2026-12-03:

- Cloudflare recomienda `node-postgres (pg)` para Workers + Hyperdrive por compatibilidad con caching; mínimo documentado: `pg@8.16.3`. [Driver pg](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/node-postgres/).
- Cloudflare también soporta Postgres.js, mínimo `postgres@3.4.5`; advierte no usar `prepare: false` con Hyperdrive transaction pooling porque puede causar queries colgadas/fallos intermitentes. [Postgres.js](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/postgres-js/).
- Drizzle documenta adapters PostgreSQL para node-postgres y postgres.js. [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql).
- Drizzle documenta integración nativa `drizzle-orm/bun-sql`; Bun SQL incorpora pool, transacciones, prepared statements y TLS. [Drizzle Bun SQL](https://orm.drizzle.team/docs/connect-bun-sql), [Bun SQL](https://bun.com/docs/runtime/sql).

## Comparación

### Opción A — Drizzle + node-postgres (`pg`) en Bun y Workers/Hyperdrive

**Ventajas**

- Cloudflare lo recomienda para Workers + Hyperdrive y destaca compatibilidad con caching.
- Drizzle tiene adapter oficial `drizzle-orm/node-postgres`.
- `pg` es ampliamente utilizado y también puede ejecutarse en Bun mediante compatibilidad Node.
- Permite mantener un driver y un modelo Drizzle común entre entornos.

**Desventajas/limitaciones**

- Requiere probar compatibilidad real con Bun 1.4.5 y versión de `pg` fijada.
- Workers requiere compatibilidad Node y binding Hyperdrive.
- La gestión de clientes debe diferir por runtime: no copiar sin más el pool de un proceso persistente a Workers.
- La semántica de prepared statements, transacciones y pooling de Hyperdrive debe validarse con los casos del dominio.

### Opción B — Drizzle + Postgres.js

**Ventajas**

- Adapter oficial de Drizzle.
- Cloudflare documenta soporte de Hyperdrive y Bun puede ejecutar paquetes Node compatibles.
- Configuración de conexiones acotada por cliente; Cloudflare muestra límites de conexiones por request.

**Desventajas/limitaciones**

- Cloudflare prefiere `pg` para compatibilidad de caching.
- No usar `prepare: false` con Hyperdrive transaction pooling.
- Hay que validar prepared statements, transacciones y comportamiento de tipos con los dos runtimes.

### Opción C — Drizzle + Bun SQL nativo

**Ventajas**

- Driver nativo de Bun; pool, transacciones, prepared statements, TLS y timeouts están en el runtime.
- Drizzle mantiene un adapter oficial `drizzle-orm/bun-sql`.
- Buena opción si API fuera exclusivamente Bun.

**Desventajas/limitaciones**

- No es un driver para Cloudflare Workers; obliga a mantener otro adapter/runtime en producción.
- Aumenta divergencia de comportamiento y pruebas entre local y producción.
- No satisface por sí solo el objetivo de portabilidad de ADR 0002.

## Recomendación para el spike

**Candidato principal a probar: Drizzle + `pg` en ambos entornos, con configuración de conexión específica por runtime.** Es el camino con mayor alineación documental con Hyperdrive y permite evitar dos drivers de consulta distintos. No es una decisión aprobada ni una afirmación de compatibilidad ya probada.

Postgres.js debe ser el comparador secundario en el spike. Bun SQL nativo debe conservarse como baseline de rendimiento local, pero no como adapter único si Cloudflare Workers continúa siendo runtime objetivo.

## Diseño de spike (sin recursos productivos)

1. Fijar Bun 1.4.5 y versiones exactas de `drizzle-orm`, `pg` y `@types/pg` en una rama aislada.
2. Probar conexión a PostgreSQL local efímero desde Bun.
3. Ejecutar el mismo set de queries Drizzle con pg y, si el tiempo lo permite, Postgres.js.
4. Validar conexión desde Worker local/emulado y un entorno de prueba aprobado con Hyperdrive; no crear recursos facturables sin autorización.
5. Medir cold start, p50/p95, throughput, conexiones, espera de pool, memoria, fallos y latencia de transacción.
6. Probar BEGIN/COMMIT/ROLLBACK, savepoints si se requieren, prepared statements, parámetros NUMERIC, timestamptz/date, arrays y errores de conexión.
7. Probar aislamiento: transacción tenant-scoped, `SET LOCAL`, rollback, reuso de conexión y ausencia de contexto residual.
8. Probar límites de conexiones y timeouts; documentar comportamiento ante DB caída.
9. Separar migraciones de requests runtime. Evaluar Drizzle Kit como herramienta de desarrollo/CI y un rol de migración con privilegios separados del rol de aplicación.
10. Registrar evidencia reproducible y una decisión en ADR posterior antes de agregar DATABASE_URL o schema productivo.

## Pooling, Hyperdrive y tenancy

Hyperdrive mantiene un pool hacia PostgreSQL y está diseñado para reducir conexiones directas desde Workers. El cliente por request y los límites deben seguir la guía del driver. La arquitectura no debe depender de estado de sesión persistente: el tenant context debe establecerse dentro de una transacción con `SET LOCAL`, y todas las operaciones protegidas deben compartir esa transacción. Verificar expresamente rollback, errores y reuso de conexiones bajo transaction pooling.

RLS no sustituye scope explícito, FKs compuestas ni autorización de aplicación. El rol runtime no debe ser owner ni tener BYPASSRLS. El rol de migración debe estar separado.

## Migraciones y pruebas

No existe Drizzle Kit ni contrato de migración en manifests. La selección debe definir:

- fuente de schema y convenciones de migración;
- quién genera y revisa migraciones;
- ejecución única en pipeline controlado;
- rollback/forward-fix;
- permisos DB por entorno;
- test de migración desde DB vacía y desde versión anterior;
- pruebas de integración con PostgreSQL real/desechable.

## Decisiones pendientes

- Confirmar Cloudflare Workers como runtime productivo y proveedor PostgreSQL.
- Driver principal y adapter Drizzle.
- Modelo de conexión por request/proceso y límites.
- Uso de Hyperdrive y su configuración por entorno.
- RLS, roles y tenant context.
- Estrategia de migraciones y rol migrador.
- Observabilidad, pooling, costos y política de fallos.

**No se recomienda crear DATABASE_URL, driver, schema ni migraciones hasta aprobar el resultado del spike y el ADR posterior.**
