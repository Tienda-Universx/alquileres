# Fase 0 — Harness experimental

Este directorio es autónomo y no forma parte de los workspaces productivos. Se ejecuta con Bun 1.4.5 y dependencias fijadas en `package.json`; el lockfile se genera en la primera ejecución controlada y se incorpora después de verificarlo.

## Alcance

- PostgreSQL + `pg` + Drizzle ORM 0.45.1 bajo Bun.
- Consultas parametrizadas, prepared statements, tipos, transacciones y rollback.
- Drizzle Kit: generación y aplicación de migraciones.
- PostgreSQL RLS con `set_config('app.tenant_id', ..., true)`, rol sin privilegios de bypass y reutilización de una conexión.
- Better Auth + Drizzle + PostgreSQL bajo Bun.
- Suite Workers Vitest separada; se ejecuta en `workerd` local y no se conecta a Cloudflare remoto.

Hyperdrive permanece fuera de este harness y BLOCKED: no existe una configuración de pruebas autorizada.

## Ejecución local

Requiere Bun 1.4.5 y un PostgreSQL descartable. No apuntar a bases de producción.

```sh
bun install
export DATABASE_URL='postgres://postgres:postgres@127.0.0.1:5432/fase0'
bun run db:generate
bun run db:migrate
bun run test:postgres
bun run test:better-auth
bun run test:workers
```

## CI

El workflow dedicado solo se activa con cambios en esta rama y dentro de `spikes/fase-0/**` o su propio archivo. Usa un servicio PostgreSQL efímero, valores sintéticos y permisos `contents: read`. No usa secretos, bindings remotos, credenciales Cloudflare ni bases externas.

Las pruebas PostgreSQL y Workers Vitest son jobs separados. Workers Vitest usa Miniflare/workerd local; no demuestra integración real con Workers desplegados ni Hyperdrive.

## Evidencia

Cada ejecución de CI conserva durante siete días un artifact pequeño con el lockfile inicial, versión de PostgreSQL, SHA del commit, versiones instaladas y logs de pruebas/migraciones. Los resultados deben distinguir PASS, FAIL y BLOCKED; una simulación nunca acredita una integración remota.
