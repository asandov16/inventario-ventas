# ADR-045 — Un lugar para cada tarea y hoja única de venta

- **Estado:** Aceptada (17 dic 2026)
- **Fecha:** 2026-12-17
- **Origen:** Plan de la Etapa 6 (Interfaz v2)

## Contexto

Hoy varias tareas se hacen en más de un lugar:

- el abono, en la hoja de la cuenta y desde la venta;
- corregir un cliente, en la venta, la cuenta y la ficha (PR #48 y #52);
- vender, desde Vender y desde el detalle del producto.

En la prueba con el prototipo v2 se sintió como "se llega a todos lados desde todos lados". Para personas con poca experiencia técnica eso es más difícil de aprender y recordar.

## Decisión

- **Regla:** cada tarea se hace en un solo lugar. Otras pantallas pueden **abrir** ese lugar, pero no copiarlo. La tabla 4.3 del plan de la Etapa 6 es la referencia.
- **Hoja única de venta** (`?venta=<id>`): reúne lo que hoy está en la venta y en la cuenta. Orden: estado → cliente → Le falta pagar → ¿Cuánto pagó hoy? → Cuotas → Pagos recibidos → Recordatorio → Productos → Anular.
- `?cuenta=<id>` redirige a `?venta=<id>`.
- Corregir un cliente solo se hace desde su ficha. En la venta, el cliente es una tarjeta que abre la ficha. Reemplaza en parte lo hecho en el PR #48.
- Se quita "Vender" del detalle del producto (CU-08).

## Consecuencias

- Se borra `AccountSheet`; `SaleDetailSheet` crece.
- Prueba E2E nueva: cada entrada (Por cobrar, Historial, Inicio, ficha) abre la misma hoja.
- No cambia ninguna RPC: `register_payment`, `record_reminder` y `update_customer_contact` siguen igual.
