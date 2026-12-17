# ADR-046 — Inicio como tablero con periodo y comparación

- **Estado:** Aceptada (17 dic 2026)
- **Fecha:** 2026-12-17
- **Origen:** Plan de la Etapa 6 (Interfaz v2)

## Contexto

Inicio reparte lo importante en tres pestañas: Actividad, Estado y Análisis. El análisis queda escondido, y los cuatro números de RF-DSH-01 repiten lo que la barra ya muestra con sus contadores.

## Decisión

- Inicio es **el tablero**:
  - un control de periodo **Hoy / 7 días / 30 días**, fuera de las tarjetas;
  - tarjeta principal con lo vendido, el cambio contra el periodo anterior y la tendencia;
  - Cobrado y Ganancia (el Vendedor ve Venta promedio);
  - Necesita atención;
  - ¿Cómo pagan?, Por categoría y Lo que más se vende;
  - Lo último que pasó.
- Ninguna tarjeta navega. Solo los avisos abren su venta o producto.
- Con Hoy, la comparación es contra **ayer hasta la misma hora local**.
- Una migración nueva reemplaza `get_analytics(p_days)` para aceptar `1 | 7 | 30` y devolver `sold_previous`, `hourly` (solo con 1), `payments_count` y `units` por categoría. `profit` sigue en `null` sin `analytics.profit`.
- Modifica RF-DSH-01, CU-12 y CU-13.

## Consecuencias

- `get_dashboard_summary` puede quedar para los contadores o retirarse en una migración posterior.
- Prueba pgTAP de los tres periodos para Administrador y Vendedor.
- El periodo elegido se recuerda en el celular (preferencia local, no dato de negocio).
