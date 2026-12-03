# Inventario de tests

- Base: `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`
- Rama: `quality/behavior-characterization`
- Fecha: 2026-12-03

## Inventario preexistente (base)

| Proyecto    | Archivo                                         | Casos | Comportamiento cubierto                                     |
| ----------- | ----------------------------------------------- | ----- | ----------------------------------------------------------- |
| API         | `apps/api/src/application/health-check.test.ts` | 1     | Payload fijo de `checkHealth()`                             |
| Web         | `apps/web/src/ui/app.test.tsx`                  | 1     | Existencia de `getHealth` en el cliente; no renderiza React |
| API client  | `packages/api-client/src/index.test.ts`         | 1     | Existencia del método; no ejecuta fetch                     |
| Shared      | `packages/shared/src/index.test.ts`             | 1     | Forma exitosa del tipo Result                               |
| Validations | `packages/validations/src/index.test.ts`        | 2     | Health válido y rechazo de estado desconocido               |
| Playwright  | `tests/bootstrap.spec.ts`                       | 1     | Render bootstrap y conectividad API real                    |

Totales verificados en la auditoría base: 5 proyectos Vitest, 5 archivos Vitest, 6 casos Vitest; 1 archivo Playwright con 1 caso. Total: 6 archivos y 7 casos.

## Tests agregados en esta rama

| Archivo                                                       | Casos | Alcance                                                                                                                                      |
| ------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/presentation/http/app.characterization.test.ts` | 5     | GET health, dos origins permitidos, origin no permitido, preflight OPTIONS                                                                   |
| `packages/api-client/src/index.characterization.test.ts`      | 6     | Normalización de una barra final, URL/path y fetch, respuesta exitosa, HTTP no exitoso, JSON inválido, esquema inválido, error de transporte |
| `packages/shared/src/result.characterization.test.ts`         | 2     | Forma discriminada de éxito y error                                                                                                          |
| `tests/health-characterization.spec.ts`                       | 2     | Estado checking→online y estado offline                                                                                                      |
| `tests/health-unmount.spec.ts`                                | 1     | Mantiene health pendiente, desmonta el App real bajo StrictMode y resuelve después; comprueba ausencia de commits visibles y errores         |

**Verificación anterior (run #134, SHA `c13cf48d12c6339f7dd8fc4d79efda04c08d21b5`):** 5 proyectos Vitest, 8 archivos Vitest y 19 casos aprobados; 2 archivos Playwright y 3 casos aprobados. La prueba de desmontaje se agregó después de ese SHA. Run #139 verificó 19 casos Vitest y 4 casos Playwright sobre el SHA `86b6844c6b42730440df49ecf9dc8353088abd1f`; run #143 volvió a verificar los mismos conteos sobre el SHA `a8e182b63f8338ee24d868535733f9bd813c69d0`; run #148 verificó nuevamente 19 casos Vitest y 4 casos Playwright sobre `9b1f70ce8f5c2d584249724e8a7f543927408663`.

## Matriz de cobertura

| Área            | Cobertura anterior               | Cobertura agregada                                          | Pendiente                                                                       |
| --------------- | -------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Health use case | Retorno fijo                     | —                                                           | Dependencias externas no aplican actualmente                                    |
| HTTP health     | Ninguna directa                  | GET/status/body                                             | Métodos no registrados, headers y errores globales                              |
| CORS            | Indirecta por E2E                | origins permitidos/no permitido y preflight                 | Variaciones de métodos/headers y navegador con origin bloqueado                 |
| API client      | Solo existencia método           | URL, GET implícito, parseo, status, JSON, Zod, fetch reject | URL base inválida, doble slash, timeout/cancelación (no implementados)          |
| UI              | E2E happy path                   | checking/online/offline y desmontaje con health pendiente   | Observar directamente un dispatch ignorado por React 19; import env alternativo |
| Validaciones    | Health válido/estado desconocido | No se modificó                                              | claves extra, valores ausentes y tipos; env schema inexistente                  |
| Result          | Forma exitosa                    | Éxito y error                                               | No hay comportamiento runtime por ser type-only                                 |
| Config          | Ninguna                          | Inspección estática                                         | Confirmar preset sin duplicar opciones mediante typecheck dedicado              |
| Database        | Ninguna                          | Inspección estática                                         | Sin código productivo que probar                                                |
| Entorno         | Ninguna                          | Inspección estática                                         | Proceso server env/puerto por subprocess y ausencia de schema central           |
| E2E             | Bootstrap conectado              | checking/offline/desmontaje con health pendiente            | Flujos inmobiliarios no implementados                                           |

## Totales de la rama

- Vitest: 5 proyectos, 8 archivos, 19 casos.
- Playwright: 3 archivos, 4 casos (bootstrap, checking/offline y desmontaje con health pendiente).
- Total: 11 archivos de test y 23 casos.
- Fixture auxiliar de UI: `apps/web/test-fixtures/unmount.html` (no se cuenta como archivo de test).
- Verificación de esos conteos: runs #139, #143 y #148, todos con Quality y E2E success. Run #148 verificó el SHA `9b1f70ce8f5c2d584249724e8a7f543927408663`; esta actualización documental requiere una nueva ejecución sobre su SHA resultante.

## Límites

No se añadió dependencia de testing. El fixture `apps/web/test-fixtures/unmount.html` importa y monta el componente `App` productivo real; no duplica su lógica. La prueba confirma que no hay commits posteriores visibles ni errores de página después del desmontaje. React 19 puede ignorar silenciosamente un dispatch posterior al unmount, por lo que la ausencia de llamada interna al setter no queda directamente instrumentada. No se atribuye esa garantía más fuerte al test.
