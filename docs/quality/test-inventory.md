# Inventario de tests

- Base: `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`
- Rama: `quality/behavior-characterization`
- Fecha: 2026-12-03

## Inventario preexistente (base)

| Proyecto    | Archivo                                         | Casos | Comportamiento cubierto                                     |
| ----------- | ----------------------------------------------- | ----: | ----------------------------------------------------------- |
| API         | `apps/api/src/application/health-check.test.ts` |     1 | Payload fijo de `checkHealth()`                             |
| Web         | `apps/web/src/ui/app.test.tsx`                  |     1 | Existencia de `getHealth` en el cliente; no renderiza React |
| API client  | `packages/api-client/src/index.test.ts`         |     1 | Existencia del método; no ejecuta fetch                     |
| Shared      | `packages/shared/src/index.test.ts`             |     1 | Forma exitosa del tipo Result                               |
| Validations | `packages/validations/src/index.test.ts`        |     2 | Health válido y rechazo de estado desconocido               |
| Playwright  | `tests/bootstrap.spec.ts`                       |     1 | Render bootstrap y conectividad API real                    |

Totales verificados en la auditoría base: 5 proyectos Vitest, 5 archivos Vitest, 6 casos Vitest; 1 archivo Playwright con 1 caso. Total: 6 archivos y 7 casos.

## Tests agregados en esta rama

| Archivo                                                       | Casos | Alcance                                                                                                                                      |
| ------------------------------------------------------------- | ----: | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/presentation/http/app.characterization.test.ts` |     5 | GET health, dos origins permitidos, origin no permitido, preflight OPTIONS                                                                   |
| `packages/api-client/src/index.characterization.test.ts`      |     6 | Normalización de una barra final, URL/path y fetch, respuesta exitosa, HTTP no exitoso, JSON inválido, esquema inválido, error de transporte |
| `packages/shared/src/result.characterization.test.ts`         |     2 | Forma discriminada de éxito y error                                                                                                          |
| `tests/health-characterization.spec.ts`                       |     2 | Estado checking→online y estado offline                                                                                                      |

**Resultado verificado en CI (run #131):** 5 proyectos Vitest, 8 archivos Vitest y 19 casos aprobados; 2 archivos Playwright y 3 casos aprobados. Total: 10 archivos de test y 22 casos. No hubo fallos de aserciones.

## Matriz de cobertura

| Área            | Cobertura anterior               | Cobertura agregada                                          | Pendiente                                                              |
| --------------- | -------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| Health use case | Retorno fijo                     | —                                                           | Dependencias externas no aplican actualmente                           |
| HTTP health     | Ninguna directa                  | GET/status/body                                             | Métodos no registrados, headers y errores globales                     |
| CORS            | Indirecta por E2E                | origins permitidos/no permitido y preflight                 | Variaciones de métodos/headers y navegador con origin bloqueado        |
| API client      | Solo existencia método           | URL, GET implícito, parseo, status, JSON, Zod, fetch reject | URL base inválida, doble slash, timeout/cancelación (no implementados) |
| UI              | E2E happy path                   | checking/online/offline                                     | cleanup/unmount sin setState, StrictMode, import env alternativo       |
| Validaciones    | Health válido/estado desconocido | No se modificó                                              | claves extra, valores ausentes y tipos; env schema inexistente         |
| Result          | Forma exitosa                    | Éxito y error                                               | No hay comportamiento runtime por ser type-only                        |
| Config          | Ninguna                          | Inspección estática                                         | Confirmar preset sin duplicar opciones mediante typecheck dedicado     |
| Database        | Ninguna                          | Inspección estática                                         | Sin código productivo que probar                                       |
| Entorno         | Ninguna                          | Inspección estática                                         | Proceso server env/puerto por subprocess y ausencia de schema central  |
| E2E             | Bootstrap conectado              | checking/offline                                            | Flujos inmobiliarios no implementados                                  |

## Límites

No se añadió dependencia de testing, no se cambió configuración productiva y no se atribuye cobertura de UI a una prueba que solo instancia el API client. No se implementaron pruebas para capacidades inexistentes.
