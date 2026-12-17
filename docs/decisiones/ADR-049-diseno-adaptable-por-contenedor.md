# ADR-049 — Diseño adaptable por ancho del contenedor

- **Estado:** Aceptada (17 dic 2026)
- **Fecha:** 2026-12-17
- **Origen:** Plan de la Etapa 6 (Interfaz v2)

## Contexto

RF-UX-03 ya pide la barra arriba en computadora. En pantallas anchas, el contenido sigue en una sola columna y desperdicia espacio. Las hojas que suben desde abajo se ven raras en un monitor.

## Decisión

- Desde 900 px de ancho de la app:
  - barra en el encabezado;
  - contenido de hasta 1 140 px centrado;
  - tablero en 3 columnas, catálogo en 4 y cuentas por cobrar en 2;
  - hojas como panel de 480 px a la derecha;
  - barra de Cobrar abajo a la derecha.
- Bajo 900 px, todo queda como en el celular.
- Se usan **container queries** sobre el contenedor de la app, no media queries de la ventana, para que el diseño siga al ancho real de la app.

## Consecuencias

- E2E nuevo a 1 280 px; se mantiene la prueba de 360 px.
- Los navegadores de RNF-03 de los últimos 5 años soportan container queries desde 2023. Se verifica en WebKit en la corrida nocturna.
