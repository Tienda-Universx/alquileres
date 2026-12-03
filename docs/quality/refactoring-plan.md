# Plan propuesto de refactorización

Este documento contiene propuestas; no autoriza ni ejecuta cambios productivos. Orden sujeto a los resultados de caracterización y a aprobación expresa.

## Principios

- Preservar primero el comportamiento observado que se decida mantener.
- Separar defectos confirmados de ausencias de funcionalidad y decisiones aún no especificadas.
- Cada cambio futuro debe ser pequeño, con tests focalizados inmediatos y suite completa al cerrar cada unidad.
- No cambiar stack ni decisiones aprobadas; no agregar infraestructura/costos sin autorización.

## Orden recomendado

1. **Cerrar la línea base:** obtener CI completa para los tests de caracterización; investigar y clasificar cada fallo. Resolver únicamente defectos de tests dentro de esta rama sin modificar producción.
2. **Entorno tipado:** diseñar contrato Zod para variables realmente consumidas (`API_HOST`, `API_PORT`, `WEB_PORT`, `VITE_API_BASE_URL`, `NODE_ENV`) y política explícita de defaults/errores. Separar validación server y Vite/browser para evitar exponer secretos. No incluir `DATABASE_URL` antes del spike PostgreSQL.
3. **Cliente HTTP:** acordar el contrato de URL base (incluyendo barras múltiples), errores HTTP/JSON/schema y cancelación/timeout solo si requisitos operativos lo justifican. No normalizar anomalías sin decisión de compatibilidad.
4. **UI lifecycle:** mantener el estado accesible checking/online/offline. La caracterización incluye desmontaje bajo StrictMode con health pendiente; el test observa ausencia de commits visibles y errores tras resolver. La llamada interna al setter no es observable de forma fiable en React 19 cuando el dispatch se ignora silenciosamente. Evaluar AbortController o patrón equivalente solo con evidencia de requisito.
5. **HTTP/CORS:** externalizar orígenes por entorno con allowlist exacta y pruebas negativas. Mantener comportamiento de navegador y preflight documentado.
6. **Config TypeScript:** decidir si `packages/config` es la fuente canónica; alinear los tsconfigs gradualmente y probar que los flags strict no se debilitan.
7. **Persistencia (fase posterior y separada):** completar ADR 0002/spike antes de driver, conexiones, schema o migraciones. Ninguna persistencia se incluye en la fase actual.
8. **Dominio y seguridad (futuro):** introducir autenticación, autorización, tenancy y ledger solo con modelos de dominio, transacciones y pruebas de aislamiento/integridad desde el inicio.

## No hacer en esta etapa

No refactorizar API/UI/client, no agregar validación runtime, no tocar dependencias, lockfile, configuración CI, infraestructura, bases de datos ni despliegues.
