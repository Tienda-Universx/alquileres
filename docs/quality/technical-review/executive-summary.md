# Revisión técnica integral — resumen ejecutivo

- Fecha: 2026-12-03
- Rama auditada: `main`
- Commit auditado: `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`
- Repositorio: `Tienda-Universx/alquileres`
- Alcance: lectura del árbol versionado completo (58 archivos), código, manifiestos, lockfile, configuración, ADR, documentación y CI disponible.
- Estado: auditoría y planificación documental. No se modificó código, dependencias, lockfile, workflows, infraestructura ni bases de datos.

## Conclusión

Alquileres tiene una base de arranque ordenada, pero todavía es un scaffold técnico, no un SaaS inmobiliario implementado. El comportamiento ejecutable se limita a una página React que consulta health, una API Hono con `GET /api/v1/health`, un cliente HTTP mínimo y un esquema Zod. No hay dominio inmobiliario, autenticación, autorización, persistencia, multi-tenancy ni ledger.

La arquitectura objetivo está razonablemente desarrollada en documentación: Clean Architecture, monolito modular, separación User/Membership/Party, tenant isolation, contratos versionados y contabilidad inmutable. Sin embargo, esas decisiones son mayoritariamente propuestas; ADR 0001 y ADR 0002 son las decisiones formalmente aceptadas revisadas aquí. No deben presentarse como controles ejecutables.

## Estado verificado

- `main` continúa en `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`.
- PR #4 sigue abierto y sin fusionar. Sus pruebas adicionales no están integradas en `main`.
- CI de `main`: run #124, ID `47219046696`, Quality y E2E success.
- Run #124 ejecutó 5 archivos Vitest / 6 casos y 1 archivo Playwright / 1 caso.
- El build web informó 251.73 kB de JavaScript (78.02 kB gzip) y 5.88 kB de CSS (1.98 kB gzip). El bundle API fue 49.43 kB. Son tamaños del scaffold, no métricas de experiencia o carga.
- La rama `main` reporta `protected: false` en el endpoint de branch protection consultado; no se pudo verificar si hay reglasets adicionales.

## Riesgos prioritarios

1. **P1 — Protección de rama no demostrada:** GitHub reporta `main` sin branch protection ni required status checks en esa configuración. Confirmar reglasets y exigir CI antes de integrar cambios.
2. **P1 — No hay controles de identidad, autorización ni tenancy ejecutables:** no es una vulnerabilidad demostrada del endpoint health actual; sí es un bloqueo absoluto antes de introducir datos o endpoints de negocio.
3. **P1 — Persistencia sin decisión técnica implementable:** ADR 0002 difiere driver, pool y conexión hasta completar el spike Bun/Workers/PostgreSQL.
4. **P2 — Configuración runtime sin contrato Zod:** API y Vite leen variables directamente; solo el puerto API tiene validación parcial.
5. **P2 — CORS local hard-coded:** adecuado para el scaffold local, insuficiente para despliegues con orígenes reales.
6. **P2 — Configuración TypeScript duplicada y paquete config sin consumidores.**
7. **P2 — CI sin publicación de trazas/reportes y con warning de Node 20 en checkout@v4.**
8. **P2 — Cobertura de main muy superficial:** el PR #4 mejora la caracterización, pero sigue sin estar fusionado y no cubre dominio, DB ni seguridad.

## Hallazgos P0

No se identificaron vulnerabilidades P0 demostrables en el código inspeccionado. El producto no expone operaciones de negocio ni persistencia. Esta conclusión no equivale a un pentest, un análisis de dependencias completo ni una certificación de seguridad.

## Recomendación

No iniciar CRUD inmobiliario todavía. Resolver primero gobierno de ramas, contratos de configuración, spike de persistencia y diseño ejecutable de autenticación/tenancy. Crear pruebas negativas de aislamiento antes de cualquier endpoint que acceda a datos tenant-owned. Mantener la contabilidad como etapa independiente, precedida por validación contable y legal local.

La hoja de ruta propuesta es incremental y se detalla en [refactoring-roadmap.md](./refactoring-roadmap.md). Ninguna etapa se ejecutó en esta auditoría.
