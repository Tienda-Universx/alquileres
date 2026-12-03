# Revisión de CI/CD

## Estado observado

Workflow único: `.github/workflows/ci.yml`.

Triggers: workflow_dispatch, pull_request y push a main. Permisos globales: `contents: read`. Concurrency por workflow/ref con cancelación de ejecuciones obsoletas.

Jobs:

- `quality`: checkout, Bun 1.4.5, frozen install, format, lint, typecheck, Vitest y build.
- `e2e`: depende de quality, hace checkout e instalación nuevamente, instala Chromium y dependencias del sistema y ejecuta Playwright.

Playwright usa reporter list y `trace: retain-on-failure`.

## Evidencia de CI

Run #124 (ID `47219046696`) en main SHA `11b2a3fdc5846046ba3fb60beddc5344ab75cbc4`: Quality y E2E success.

Quality:

- format check: 53 archivos;
- lint: 54 archivos;
- typecheck de shared, validations, API, API client y web;
- Vitest: 5 proyectos, 5 archivos y 6 casos aprobados;
- build web: JS 251.73 kB (78.02 kB gzip), CSS 5.88 kB (1.98 kB gzip);
- build API: bundle 49.43 kB.

E2E: 1 prueba Playwright aprobada.

El log final de ambos jobs incluye warning: `actions/checkout@v4` apunta a Node.js 20, runtime deprecado y forzado a Node 24. GitHub anunció retiro de Node 20 para Actions runners el 23-09-2026. [Changelog oficial](https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/).

## Hallazgos

1. **Checkout:** migrar a versión de checkout compatible con Node 24 y runner vigente. La versión v5 ya migró a Node 24; revisar versión soportada actual antes de cambiar.
2. **Pinning:** las actions usan tags mayores mutables. Evaluar pinning por SHA completo verificado y automatización de updates.
3. **Artifacts:** no se publica `test-results` ni `playwright-report`; las trazas quedan en el filesystem efímero del runner. Agregar upload condicionado a fallo y retención corta.
4. **Caching:** cada job instala dependencias por separado. Medir cache del store `~/.bun/install/cache` usando hash de `bun.lock`; no cachear `node_modules` sin prueba de estabilidad.
5. **Chromium:** E2E instala Chromium y paquetes OS en cada run. Evaluar cache de browsers o imagen preconstruida solo si la medición muestra ahorro estable; los paquetes del sistema pueden seguir requiriendo instalación.
6. **Serialización:** E2E depende de Quality. Esto preserva gate claro pero posterga el browser test; medir tiempo real antes de paralelizar.
7. **Timeouts:** no hay timeout explícito de job; considerar límites máximos razonables para evitar runners colgados.
8. **Cobertura/reportes:** no se publican reportes de test ni cobertura. Incorporarlos cuando los tests representen invariantes de dominio, no solo para producir porcentajes.

## Recomendaciones priorizadas

- P1: verificar reglasets/protección de main y exigir Quality + E2E.
- P2: actualizar checkout y publicar trazas/reportes E2E con `if: failure()`.
- P2: fijar actions a SHA completo tras validar release y automatizar updates.
- P2: medir tiempos y probar cache de Bun/Playwright con comparación antes/después.
- P3: evaluar paralelización de E2E solo después de medir y mantener la condición de calidad como requisito de merge.

No se modificó el workflow ni se redujo cobertura.
