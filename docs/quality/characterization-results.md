# Resultados de caracterización

- Rama: `quality/behavior-characterization`
- Commit base: `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`
- Fecha de registro: 2026-12-03

## Estado de ejecución

Los tests de caracterización se incorporaron en esta rama. **Todavía no se dispone de una ejecución verificable de esta nueva línea base.**

Se intentó clonar el repositorio para ejecutar la suite localmente, pero el entorno de ejecución no pudo resolver `github.com` (error DNS: `Could not resolve host: github.com`). Por ese motivo no se afirma que se hayan ejecutado localmente Vitest, Playwright, format, lint, typecheck ni build.

La verificación remota debe realizarse mediante GitHub Actions sobre el SHA final del PR. Hasta que termine, todos los resultados de los tests nuevos se consideran pendientes, no aprobados.

## Ejecuciones observadas

- Run #125, SHA `c616880f6dedb2ea3694320baff78189ee43f10f`: falló en `format:check`. Biome señaló tres archivos (test HTTP, test API client e inventario Markdown); lint, typecheck, Vitest y build quedaron omitidos por el orden secuencial del job.
- Run #127, SHA `210e744eca7584607799e0b8bbd764a785779fb7`: volvió a fallar en `format:check`. Persistían desalineaciones en las tablas del inventario y saltos de línea en aserciones del cliente API; los pasos posteriores volvieron a quedar omitidos.
- Se aplicaron correcciones de formato en commits posteriores. La validación de esos cambios y la suite completa siguen pendientes de una nueva ejecución de CI.

Ambos fallos se clasifican como **formato de los tests/documentación**, no como defectos funcionales del código productivo ni como fallos de aserciones. No hubo todavía ejecución de Vitest o Playwright sobre los tests nuevos.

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
