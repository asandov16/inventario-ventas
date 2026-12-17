# Etapa 4 — Endurecimiento antes de la beta (PR 6: F9-T03 a F9-T06)

Revisión del 17 dic 2026 sobre `main` después del PR #53 (guías). Todo lo medido es local, con la misma compilación y las mismas migraciones que van a producción.

## F9-T03 — Revisión de UX (RF-UX-01 a 14 y sección 4.1)

Recorrido automático en un celular de 360 px por las seis secciones y las hojas con formularios (cobro, cuenta, abono, agregar stock, saldo anterior), que mide el tamaño de lo que se toca y el teclado de cada campo. Lo demás se comprueba con las pruebas E2E existentes.

| Requisito                                                    | Estado                   | Evidencia                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------ | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF-UX-01 Barra inferior con ícono y nombre; activa resaltada | Cumple                   | `shell.spec.ts`                                                                                                                                                                                                                                                         |
| RF-UX-02 Deslizar y tocar cambian de sección                 | Cumple                   | `shell.spec.ts`, guías (`guides.spec.ts`)                                                                                                                                                                                                                               |
| RF-UX-03 En computadora, barra arriba y flechas              | Cumple                   | `AppShell.tsx` (flechas fuera de formularios y hojas)                                                                                                                                                                                                                   |
| RF-UX-04 Contador rojo (vencidas, stock bajo)                | Cumple                   | `home.spec.ts`                                                                                                                                                                                                                                                          |
| RF-UX-05 Detalles en panel desde abajo; «atrás» lo cierra    | Cumple                   | `shell.spec.ts` (botón atrás), ficha del cliente y guías con `?cliente=` / `?ayuda=`                                                                                                                                                                                    |
| RF-UX-06 Objetivos táctiles de 44 × 44 px                    | **Corregido en este PR** | El recorrido encontró: selectores (Ventas \| Clientes y similares) de 40 px, chips de filtro de 36 px, Cuota / Todo de 40 px, botones − / + del carrito de 36 × 36 y «Vaciar» de 40 × 26. Ahora miden 44 px; «Vaciar» conserva su aspecto con un área de toque ampliada |
| RF-UX-06 Texto de al menos 15 px                             | **Desvío aceptado**      | El texto principal mide 15 px o más. Las líneas secundarias (fechas, «Quedan 3», ayudas) miden 13–14 px, como en el prototipo v2 aprobado. Se mantiene salvo que la prueba con la familia diga lo contrario                                                             |
| RF-UX-07 Español sencillo; ₡38 000 y «2 nov»                 | Cumple                   | Textos solo en `messages.es.ts`; `formatColones`, `formatShortDate`                                                                                                                                                                                                     |
| RF-UX-08 Confirmación o error en cada acción (4.1)           | Cumple                   | Revisado por caso de uso en las revisiones de DoD de las etapas 2 y 3                                                                                                                                                                                                   |
| RF-UX-09 Confirmación antes de lo irreversible               | Cumple                   | Anular venta, desactivar usuario (`history.spec.ts`, `profile.spec.ts`)                                                                                                                                                                                                 |
| RF-UX-10 Errores que dicen qué hacer                         | Cumple                   | `shared/api/messages.es.ts`; nuevo `customer_not_found`                                                                                                                                                                                                                 |
| RF-UX-11 Buscador y chips en listas largas                   | Cumple                   | Vender, Historial (ventas y clientes), Inventario, Por cobrar                                                                                                                                                                                                           |
| RF-UX-12 Navegador e instalable                              | Cumple                   | `pwa.spec.ts`; instalada en un celular el 20 nov                                                                                                                                                                                                                        |
| RF-UX-13 Pista de deslizar la primera vez                    | Cumple                   | `shell.spec.ts`; además, el recorrido de bienvenida                                                                                                                                                                                                                     |
| RF-UX-14 Teclado numérico en montos y teléfonos              | Cumple                   | Todos los campos de monto, precio, cantidad y teléfono usan `inputMode`. Los buscadores aceptan nombre o teléfono, así que usan el teclado de letras a propósito                                                                                                        |

Sección 4.1 (RF-FB-01 a 08): revisada caso por caso en `etapa-2-revision-dod.md` y `etapa-3-revision-dod.md`. Lo nuevo de la Etapa 4 (editar cliente, proveedores, ficha) sigue el mismo patrón: botón ocupado mientras guarda, mensaje con el dato clave y el cambio visible en pantalla.

## F9-T04 — Rendimiento (RNF-02)

| Medida                                           | Resultado             | Meta                               |
| ------------------------------------------------ | --------------------- | ---------------------------------- |
| Lighthouse móvil, 4G simulado: rendimiento       | **93**                | ≥ 90                               |
| Accesibilidad / buenas prácticas                 | 100 / 100             | —                                  |
| Primer contenido / mayor contenido / interactiva | 2,3 s / 2,7 s / 2,7 s | pantallas < 2 s con datos en caché |
| JS inicial (gzip)                                | **226 KB**            | < 250 KB                           |

Medido sobre la pantalla de entrada, que descarga el mismo paquete principal que la app. La biblioteca de Excel se carga aparte, solo al pedir un respaldo (19 KB gzip).

## F9-T05 — Seguridad

| Punto                                                        | Estado                                                                                                                                                                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Advisors de Supabase (seguridad y rendimiento)               | **Sin advertencias ni errores.** Había 15 avisos informativos de llaves foráneas sin índice; se agregan en `20261217163205_add_foreign_key_indexes.sql`. Quedan avisos de «índice sin usar», normales en una base nueva  |
| Solo la clave pública en el paquete                          | **Nuevo:** `scripts/check-bundle-keys.sh` corre después de cada compilación (CI, vista previa, staging y producción) y falla si aparece una clave `sb_secret_…` o un JWT con rol `service_role`. Nunca imprime una clave |
| Registro público desactivado en producción                   | Pendiente de confirmar por el dueño (Supabase → `inv-main` → Authentication)                                                                                                                                             |
| Advisors en el panel de `inv-main` (incluye ajustes de Auth) | Pendiente: revisarlos en el panel; esta revisión corrió sobre la base local                                                                                                                                              |
| RLS con el Vendedor real                                     | El primer día de la beta (plan, sección 5)                                                                                                                                                                               |

## F9-T06 — Privacidad (RNF-06, Ley 8968)

| Punto                                 | Estado                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| Aviso breve de uso de datos en Perfil | **Nuevo:** tarjeta «Uso de los datos» en Perfil → Mi cuenta, para los dos roles |
| Consentimiento de WhatsApp registrado | Ya existía (`whatsapp_opt_in` con fecha; se edita en Editar cliente)            |
| Aviso en el respaldo en Excel         | Ya existía (Perfil → Datos)                                                     |
| Sentry sin datos personales           | Con el PR de Sentry (necesita la cuenta)                                        |
