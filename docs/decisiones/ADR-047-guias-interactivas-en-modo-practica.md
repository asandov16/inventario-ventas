# ADR-047 — Guías interactivas en modo práctica

- **Estado:** Aceptada (17 dic 2026)
- **Fecha:** 2026-12-17
- **Origen:** Plan de la Etapa 6 (Interfaz v2)

## Contexto

Las guías del PR #53 señalan dónde tocar, pero la persona avanza con Siguiente y puede hacer la acción real. Una guía que lleva hasta "Registrar venta" crearía una venta de prueba, y eso no puede pasar: nada se borra (RN-12).

## Decisión

- **Guías interactivas**, al estilo Pendo pero hechas en la app, sin terceros (se mantiene el criterio del plan 6c): oscurecen la pantalla, resaltan el elemento real, bloquean los demás toques y avanzan cuando la persona toca lo resaltado o logra algo (pasos `look`, `tap` y `reach`).
- **Modo práctica:** mientras hay una guía abierta, `useRpcMutation` rechaza toda escritura. Es un solo punto, con prueba. Además, los botones de guardar no responden y muestran "Es una práctica: aquí no se guarda nada".
- El último paso de cada guía resalta el botón de guardar y explica qué pasaría.
- Al salir, se restauran el carrito, el formulario de cobro y la sección.

## Consecuencias

- Prueba E2E: durante una guía no sale ninguna llamada RPC de escritura (observada en la red).
- Las lecturas sí ocurren: la guía recorre datos reales, sin cambiarlos.
- Se reescriben las 9 guías con el motor nuevo. Los textos siguen en `messages.es.ts`.
