# Financial domain: immutable ledger and rental accounting boundaries

**Estado:** Propuesta de dominio; no implementada ni validada contablemente.  
**Fecha:** 2026-12-03

## 1. Invariantes

- Hechos contabilizados no se editan ni eliminan.
- Cada asiento se balancea por moneda; UYU y USD nunca se suman, compensan ni convierten implícitamente.
- Importes exactos: NUMERIC/decimal, nunca IEEE-754 float. API usa strings decimales + currency.
- Cargos, pagos, asignaciones, reversos y posting son operaciones idempotentes, autorizadas y transaccionales.
- Saldo se deriva del ledger; una proyección se actualiza en la misma transacción y puede reconstruirse.
- Toda operación tiene tenant, actor humano/servicio, fuente, timestamp, correlation e idempotency.
- Ninguna regla tributaria, legal o contable uruguaya se presupone en esta propuesta.

## 2. Separar obligación, flujo de fondos y contabilidad

- **Charge:** importe exigible según contrato/política aprobada.
- **Payment:** recepción confirmada o pendiente de fondos; no implica que se haya aplicado a una deuda.
- **Allocation:** aplicación parcial/total de un Payment a uno o más Charges.
- **Unapplied credit:** fondos recibidos aún no asignados; no se convierten automáticamente en ingreso ni cancelan cualquier cargo.
- **JournalEntry/JournalLine:** representación contable balanceada de un hecho.
- **DepositPosition:** obligación/posición asociada a depósito recibido, separada de renta; clasificación depende de custodia y criterio contable.
- **GuaranteeInstrument:** garantía no dineraria (tipo, proveedor, cobertura, vigencia, evidencia y estado), no dinero recibido.
- **Expense:** gasto documentado y clasificado; su imputación a propietario/inquilino depende de contrato y reglas validadas.
- **Settlement:** snapshot versionado de cálculo por parte, período y moneda, no un saldo editable.

No equiparar Payment con ingreso, Charge con asiento ni Settlement con payout bancario.

## 3. Libro mayor de doble partida

Cada asiento contabilizado tiene una sola moneda, al menos dos líneas positivas, débitos = créditos, cuenta y fuente válidas. Los borradores pueden cambiarse; posted entry y sus líneas son append-only. El runtime no tiene UPDATE/DELETE sobre hechos contabilizados; los controles DB y auditoría deben reforzarlo.

Ejemplo exclusivamente ilustrativo, no un plan de cuentas aprobado:

| Cuenta ilustrativa | Lado    |   Importe | Moneda |
| ------------------ | ------- | --------: | ------ |
| Caja / clearing    | Débito  | 12,500.00 | UYU    |
| Cuenta por cobrar  | Crédito | 12,500.00 | UYU    |

Un error se corrige con asiento de reverso vinculado al original y asiento correcto/ajuste. La reversión parcial requiere que el acumulado revertido no supere el saldo original no revertido. Cada reverso incluye motivo, actor, aprobación cuando corresponda y referencia al asiento origen.

## 4. Depósitos, garantías y anticipos

- Depósito en efectivo: registrar recepción, titular/pagador, contrato, moneda, monto, custodio/ubicación operativa, estado y obligación de devolución. No clasificarlo como renta por defecto.
- Devolución total/parcial: evento de salida vinculado al depósito y al recibo original; registrar deducciones disputadas como hechos separados y documentados, nunca editar la recepción.
- Garantía no dineraria: instrumento independiente con emisor, cobertura declarada, vigencia, condiciones, evidencia y eventos de renovación/ejecución/liberación. No inventar su tratamiento.
- Anticipo: pago recibido con crédito no aplicado. Asignarlo a cargos futuros solo con regla/consentimiento y trazabilidad; no crear cargos futuros ficticios para cuadrar.
- Garantía de terceros y responsabilidad de garantes dependen del contrato y de validación legal; rol garante no implica automáticamente débito a su Party.

Tratamiento jurídico/contable, custodia, plazo, deducciones y devolución de depósitos requieren asesoramiento local.

## 5. Cargos, vencimientos e impagos

Cargos recurrentes se generan desde versión contractual y política aprobada con source/idempotency key única. Un cambio contractual no reescribe cargos ya posteados: crea ajuste o crédito/débito. Vencimientos son fechas civiles en zona horaria definida.

Recargos por mora, intereses, períodos de gracia, feriados, prorrateo, redondeo y ejecución de garantías permanecen deshabilitados hasta validar contrato, jurisdicción y reglas contables. No calcular penalidades por una heurística genérica.

## 6. Pagos, asignaciones, devoluciones y reembolsos

Un Payment puede quedar pending/confirmed/failed/cancelled según proveedor. Verificar firma del webhook, evento único, tenant/cuenta comercial esperada, monto, moneda y referencia. No confiar en tenant_id del payload.

Una asignación puede cubrir parcialmente un cargo; varios pagos pueden cubrir un cargo. Imponer igualdad de moneda y suma asignada <= fondos confirmados netos de asignaciones válidas/reversiones. El remanente es crédito no aplicado.

Reembolso/refund es un flujo de pago saliente nuevo, idempotente y vinculado al pago/recibo original; no borrar ni reducir el pago recibido. Chargeback, rechazo bancario y devolución fallida son eventos distintos y requieren conciliación. No prometer reversibilidad instantánea de pagos externos.

Evitar doble aplicación concurrente con locks en orden determinista o control optimista/serializable con retry acotado. Idempotency key única por tenant + operación; provider event ID único por proveedor/cuenta. Persistir resultado previo para retries.

## 7. Gastos y liquidaciones

Expense incluye proveedor, evidencia, fecha, moneda, categoría y Property/Unit. La base de imputación (directa, porcentaje, área, unidad u otra) es una política versionada aprobada; no elegir una sin definición comercial/contractual.

Settlement se calcula por Party, período, moneda y versión de política; contiene líneas con referencias a cargos, cobros, gastos, fees y ajustes. Draft recalculable; posted inmutable. Correcciones posteriores generan SettlementAdjustment y asientos vinculados. Pago de liquidación es un desembolso separado y conciliable.

## 8. Atomicidad y procesos externos

En una transacción de posting: validar principal/tenant y estado; validar idempotency; bloquear o versionar fuentes; insertar asiento y líneas; actualizar proyección opcional; append audit + outbox; commit. No mantener transacciones abiertas durante llamadas al proveedor. Inbox/outbox deduplica eventos; consumidor vuelve a autorizar y valida vigencia de recursos.

## 9. Casos límite

- Webhook duplicado: devuelve resultado previo, no contabiliza de nuevo.
- Pago parcial: asigna lo confirmado y deja resto abierto.
- Anticipo: crédito no aplicado, no ingreso ni asignación automática.
- USD para cargo UYU: rechazar salvo operación explícita de FX con tasa/fuente/fecha/política.
- Reembolso parcial: nuevo movimiento de salida con límite acumulado.
- Reverso parcial: nunca supera monto no revertido.
- Dos asignaciones concurrentes: una puede fallar/reintentar, sin sobreasignación.
- Cambio de alquiler a mitad de mes: bloquear hasta política de prorrateo aprobada.
- Depósito retenido/disputado: no deducir automáticamente ni alterar recibo original.
- Settlement ya posteado: ajuste nuevo, no recalcular el snapshot publicado.

## 10. Validación contable/legal pendiente

Plan de cuentas y reconocimiento; depósito y custodia; garantías personales/reales; anticipos; recargos/intereses; impuestos y comprobantes; FX y tasa de cambio; fees y chargebacks; reembolsos; gastos repercutibles; períodos y aprobación de liquidación; escala y redondeo; retención de evidencia. Todo requiere validación profesional antes de activar operaciones reales.
