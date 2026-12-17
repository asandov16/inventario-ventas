# ADR-048 — Sistema visual v2

- **Estado:** Aceptada (17 dic 2026)
- **Fecha:** 2026-12-17
- **Origen:** Plan de la Etapa 6 (Interfaz v2)

## Contexto

El prototipo v3 aplica un estilo de panel de comercio: tarjeta principal oscura, tarjetas redondeadas, números grandes, íconos de color y controles en píldora. Mantiene la paleta de ADR-013.

## Decisión

- Dos tokens nuevos: `--color-brand-deep: #2b1530` y `--color-gold-bright: #f0c36a`. Radios de 24 px (tarjetas) y 28 px (tarjeta principal y hojas). Píldora de 999 px.
- Componentes nuevos o cambiados: HeroCard, StatTile, IconTile, StepHeader, Donut, AreaSpark, Segmented, Chip, Button y TabBar flotante (sección 5 del plan).
- **Semántica de botones:** dorado = guardar; morado = ir o abrir; borde = secundario; rojo suave = anular o desactivar.
- El dorado siempre lleva texto oscuro.
- El estado de una venta lleva ícono + palabra, nunca solo color.
- Gráficos en SVG propio, sin librería, para cuidar el JS inicial (< 250 KB).

## Consecuencias

- Extiende ADR-013, que no se reemplaza.
- Una página de muestra en desarrollo permite revisar los componentes sin datos.
