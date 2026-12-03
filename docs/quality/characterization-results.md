# Resultados de caracterización

- Rama: `quality/behavior-characterization`
- Commit base: `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`
- Fecha de registro: 2026-12-03

## Estado de ejecución

Los tests de caracterización se incorporaron en esta rama. **Todavía no se dispone de una ejecución verificable de esta nueva línea base.**

Se intentó clonar el repositorio para ejecutar la suite localmente, pero el entorno de ejecución no pudo resolver `github.com` (error DNS: `Could not resolve host: github.com`). Por ese motivo no se afirma que se hayan ejecutado localmente Vitest, Playwright, format, lint, typecheck ni build.

La verificación remota debe realizarse mediante GitHub Actions sobre el SHA final del PR. Hasta que termine, todos los resultados de los tests nuevos se consideran pendientes, no aprobados.

## Clasificación de fallos

No se clasifican fallos funcionales sin salida de ejecución. Cuando CI entregue resultados, cada fallo se clasificará como:

1. defecto real de la implementación original;
2. test defectuoso;
3. comportamiento no definido por los requisitos actuales;
4. limitación del entorno o mecanismo de pruebas.

No se cambiará una aserción únicamente para hacer pasar CI sin investigar la causa.

## Observaciones estáticas (no equivalen a fallos de test)

- El cliente elimina solo una barra final y concatena `/health`; no normaliza URLs con más de una barra final.
- El cliente no establece timeout ni cancelación; no se interpreta como defecto sin requisito explícito.
- La UI tiene guard `active` en cleanup, pero no existe todavía un test automatizado de desmontaje.
- El servidor valida el puerto en runtime, pero no valida centralmente el entorno con Zod.
- El paquete config exporta un preset TypeScript que los proyectos no consumen.
- El paquete database no contiene código de persistencia.

## Ejecuciones remotas

Pendiente de CI del PR de caracterización. Registrar aquí SHA, workflow/run ID, jobs, conteos y resultados exactos antes de cerrar la fase.
