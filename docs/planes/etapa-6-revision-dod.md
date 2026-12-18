# Etapa 6 — Revisión del DoD (Interfaz v2)

Revisión del 18 dic 2026 contra la sección 2 (principios) y la sección 8 (DoD) del [plan de la Etapa 6](etapa-6-interfaz-v2.md). Cada punto dice qué lo prueba. Lo que falta está marcado.

## Principios de diseño (F11-T15)

| Principio                     | Cómo se cumple                                                                                                                       | Qué lo prueba                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Un lugar para cada cosa       | Una hoja por venta (`?cuenta=` redirige), corregir cliente solo desde su ficha, sin «Vender» en el producto, Perfil desde la inicial | `receivables.spec.ts` («one place»), `customer-edit.spec.ts`, `inventory.spec.ts` |
| Centrado en quien lo usa      | Los textos de la tabla 4.5 aparecen tal cual: «¿Quién compra?», «¿Cuánto pagó hoy?», «Avisar con (unidades)»…                        | Las pruebas E2E buscan esos textos; guion de la prueba con la familia             |
| Consistencia                  | Una sola hoja por venta, producto y cliente. Botón dorado con ✓ = guardar; morado = ir; contorno = secundario; rojo suave = anular   | `Button` con papeles fijos (#86); `principles.spec.ts`                            |
| Jerarquía                     | Número principal en la tarjeta oscura (Inicio, Por cobrar, la venta); «Anular venta» y «Ya no lo vendo: desactivar» al final         | Capturas a 360 y 1 280 px                                                         |
| Contexto                      | Objetivos de al menos 44 × 44 px en todas las secciones y hojas; la acción principal abajo, al alcance del pulgar                    | `principles.spec.ts` a 360 y 1 440 px, Chromium y WebKit                          |
| Control                       | Cerrar y Atrás en cada hoja; confirmación antes de anular o desactivar; en las guías siempre se puede salir y nada se guarda         | `guides-practice.spec.ts`, `shell.spec.ts`                                        |
| Accesibilidad                 | Estados con palabra (insignias con texto); contraste AA (#86); foco visible; sin animación si se pide; Lighthouse accesibilidad 100  | `principles.spec.ts`; Lighthouse                                                  |
| Usabilidad antes que estética | Se quitaron las pestañas de Inicio, los atajos, la hoja de cuenta aparte y los botones repetidos                                     | Tabla 4.4 del plan, cumplida                                                      |

**Lo que encontró la revisión automática y se arregló aquí:** el enlace «vaciar» de la barra del carrito medía 48 × 29 px (su área de toque de 44 px venía de una capa invisible que no se puede medir). Ahora el enlace mismo mide 44 px, y la barra pone «N artículos» y «vaciar» uno sobre otro para que «Cobrar · ₡X» quepa en una línea a 360 px.

**Diferencia que se mantiene, como en la Etapa 4:** las líneas secundarias (fechas, «Quedan 3», pistas) miden 13 a 14 px, no 15. El texto principal sí mide 15 px o más. Si en la prueba con la familia cuesta leerlas, el cambio es rápido.

## DoD de la Etapa 6

| Criterio                                                                                     | Estado | Evidencia                                                                                                                                         |
| -------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tareas F11-T01 a T17 hechas e issues cerrados                                                | 🔶     | T01 a T15 y T17 hechas (#86–#95). **T16, la prueba con la familia (#83), queda abierta** hasta que se haga                                        |
| Corrida nocturna en verde (Chromium y WebKit) con los E2E de navegación, guías y computadora | ✅     | Corridas del 18 dic en la rama de #94: 60 de 60 en cada navegador, dos veces seguidas                                                             |
| pgTAP de `get_analytics` en verde para 1, 7 y 30 días, Administrador y Vendedor              | ✅     | `53_dashboard_analytics.sql`, 20 comprobaciones (#89)                                                                                             |
| Durante cualquier guía no sale ninguna llamada RPC de escritura                              | ✅     | `guides-practice.spec.ts` observa la red en una guía de venta completa y en una de abono                                                          |
| Dos personas nuevas hacen su primera venta en menos de 5 minutos                             | ⏳     | Pendiente: guion actualizado ([Parte A](etapa-4-guion-prueba.md)), lo haces tú                                                                    |
| Lighthouse móvil ≥ 90 y JS inicial < 250 KB gzip                                             | ✅     | Lighthouse 13.8.0, móvil: rendimiento 95, accesibilidad 100, buenas prácticas 100 (dos corridas). JS inicial: 240,8 KB gzip                       |
| Requerimientos, glosario, ADR README y `avance.md` actualizados                              | ✅     | Este PR: navegación, RF-NAV, RF-DSH, RF-VTA, RF-GUI y RF-RSP en los requerimientos; «Modo práctica» en el glosario; ADR-044 a 049 aceptados (#85) |

## Lo que aprendimos

- **WebKit en Linux es más lento que en Mac.** La barra de secciones tenía dos carreras que solo aparecían en la corrida nocturna (#92 y #94). La corrida ahora guarda capturas y trazas de cada prueba que falla durante 7 días; así se encontró la causa.
- **Una prueba que mide posiciones reales** (`layout-desktop.spec.ts`, `principles.spec.ts`) encontró cosas que las capturas no mostraban: la barra de Cobrar a la izquierda y el enlace «vaciar» demasiado bajo.

## Para cerrar la etapa

1. Tu recorrido de staging con el [guion](etapa-4-guion-prueba.md).
2. La prueba con la familia (Parte A del guion). Los hallazgos se anotan como issues.
3. Con eso, #83 se cierra y la Etapa 6 queda completa. Sigue la puerta de revisión de la Etapa 4 y `v0.9.0-beta`.
