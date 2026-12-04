# Decisiones técnicas pendientes

Este documento distingue decisiones ya aceptadas de temas que requieren aprobación o evidencia adicional. No cambia ADR existentes.

## 1. Gobierno del repositorio

- **Pregunta:** ¿hay Rulesets organizacionales que protejan main aunque branch protection API informe false?
- **Evidencia disponible:** `protected: false`; `protection.enabled: false`; required checks `off` y vacíos; endpoint de rulesets del repositorio con `includes_parents=true` devolvió `[]`.
- **Limitación:** el endpoint directo de branch protection devolvió HTTP 403 y el conector no permite el endpoint organizacional de rulesets. Se requiere verificación por una persona con permisos administrativos.
- **Alternativas:** rulesets de organización; branch protection del repositorio; ambos.
- **Recomendación:** verificar y exigir PR + revisión + Quality/E2E, sin force-push.
- **Consecuencia:** no hay una barrera clásica demostrada; el efecto de reglas organizacionales no se pudo determinar.
- **Prioridad:** P1.

## 2. Configuración runtime

- **Pregunta:** dónde vivirán los schemas de configuración y cómo separar server-only de variables públicas Vite.
- **Alternativas:** schemas en cada app; paquete validations con entrypoints separados; paquete config como dueño de presets/runtime.
- **Recomendación:** schemas runtime cerca de cada aplicación, compartiendo solo tipos/validadores genuinamente comunes. No exportar secretos al cliente.
- **Consecuencia:** una fuente validada por proceso y ejemplos de entorno sincronizados.
- **Prioridad:** P2.

## 3. CORS y dominios

- **Pregunta:** qué orígenes exactos existirán por local, preview, staging y producción.
- **Alternativas:** allowlist por entorno; proxy same-origin en frontend; combinación de ambos.
- **Recomendación:** allowlist exacta por entorno, sin wildcard con cookies.
- **Consecuencia:** CORS, trusted origins y cookies deben aprobarse en conjunto.
- **Prioridad:** P2 antes de despliegue web.

## 4. PostgreSQL y runtime

- **Estado:** ADR 0002 aceptado; driver y conexión diferidos.
- **Pregunta:** driver principal, pool por runtime, Hyperdrive, migraciones y testing.
- **Alternativas:** Drizzle + pg compartido; Drizzle + Postgres.js; Bun SQL local con adapter diferente en Workers.
- **Recomendación de spike:** probar primero Drizzle + pg en Bun y Workers/Hyperdrive; comparar Postgres.js y usar Bun SQL como baseline local, no como driver único cross-runtime.
- **Consecuencia:** no agregar DATABASE_URL, schema, driver ni migrations antes del ADR posterior.
- **Prioridad:** P1 previo a persistencia.

## 5. Better Auth y modelo de acceso

- **Pregunta:** esquema/plugins de Better Auth, RBAC, memberships, revocación de sesiones y vínculo User–Party.
- **Alternativas:** RBAC integrado con capabilities explícitas; roles custom limitados; portal externo separado mediante PartyPortalGrant.
- **Recomendación:** respetar separación User/Membership/Party; RBAC solo para capabilities internas; políticas de dominio para recursos, mandato y representación.
- **Consecuencia:** authn no otorga autorización automática; default deny y revalidación backend.
- **Prioridad:** P1 previo a datos protegidos.

## 6. Modelo legal y de negocio

Requieren definición por jurisdicción y revisión profesional:

- países iniciales y reglas sobre titularidad, representación y mandato;
- copropiedad, derechos, evidencia y porcentajes;
- firma, notificaciones, depósitos, garantías, renovación, terminación y cesión;
- transferencia entre administradoras y responsabilidades históricas;
- retención, consentimiento, privacidad, exportación y borrado.

No convertir la propuesta de dominio en reglas productivas sin validación local.

## 7. Finanzas y contabilidad

- **Pregunta:** plan de cuentas, reconocimiento de fondos, depósitos, anticipos, impuestos, FX, fees, mora, chargebacks, gastos y liquidaciones.
- **Alternativas:** ledger de doble partida con políticas aprobadas por país; diferir posting hasta validar contabilidad; no usar saldo editable como fuente de verdad.
- **Recomendación:** ledger append-only, UYU y USD separados, NUMERIC, reversos compensatorios e idempotencia; validar el plan con contador antes de activar.
- **Consecuencia:** no habilitar movimientos reales con reglas genéricas o inferidas.
- **Prioridad:** P1 antes de dinero real.

## 8. Documentos y Cloudflare R2

- **Pregunta:** retención, clasificación, malware scanning, URL TTL, autorización y base legal.
- **Alternativas:** storage privado con proxy de descarga; URLs firmadas breves tras autorización; cuarentena y escaneo previo.
- **Recomendación:** object keys opacos, metadata tenant-scoped, versiones inmutables y URLs de vida corta; definir escaneo/retención.
- **Consecuencia:** una URL firmada es bearer mientras sea válida.
- **Prioridad:** P1 antes de documentos reales.

## 9. CI, seguridad de dependencias y release

- **Pregunta:** reglasets, pinning de actions, Dependabot, artifacts y cache.
- **Alternativas:** tags mayores; SHA completo; tags con política automatizada de updates.
- **Recomendación:** required checks, pinning SHA revisado, Dependabot y artifacts de diagnóstico con retención corta.
- **Consecuencia:** mayor integridad de supply chain y diagnósticos reproducibles.
- **Prioridad:** P1 gobierno de rama; P2 resto.

## Decisiones ya aceptadas que no se proponen cambiar

- ADR 0001: Bun workspaces, web/API independientes, Hono Fetch-compatible y capas API.
- ADR 0002: conexión PostgreSQL diferida hasta spike.
- Stack obligatorio del proyecto: Bun, TypeScript, React/Vite, Tailwind 4, Hono, Zod, PostgreSQL, Drizzle, Better Auth, Vitest, Playwright y Cloudflare.
- Licencia GNU AGPL-3.0.

La auditoría no sustituye aprobaciones de arquitectura, producto, seguridad, legales o contables.
