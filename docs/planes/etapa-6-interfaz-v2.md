# Plan — Etapa 6: Interfaz v2 (F11)

Sistema de Inventario y Ventas · 17 dic 2026 · Estado: **aprobado el 17 dic 2026** (ADR-044 a ADR-049 aceptados)

> **Decisión del 17 dic 2026:** la Etapa 6 se construye **antes de la prueba con la familia**. Producción todavía no tiene usuarios, así que la beta sale directamente con la interfaz nueva: la familia aprende una sola interfaz y las guías se escriben una vez. El orden queda: Etapa 4 hasta el Hito A → Etapa 6 → puerta de revisión y Hito B de la Etapa 4 → Etapa 5. Esto responde P-1.

## 1. Contexto

Esta etapa rediseña **la navegación y la presentación**, sin tocar las reglas de negocio. Se construye antes de la prueba con la familia (decisión del 17 dic 2026): la beta sale con la interfaz nueva.

Por qué: la interfaz actual tiene varios caminos hacia el mismo lugar. Por ejemplo, el abono se registra desde la cuenta y desde la venta, y al cliente se le corrige desde la venta, desde la cuenta y desde su ficha. Inicio reparte lo importante en tres pestañas. Para personas con poca experiencia técnica eso confunde.

Fuentes:

- **Prototipo v3** (`docs/prototipo/v3.html`, 17 dic 2026): funcional, con datos ficticios, vista de celular y de computadora. Es la referencia visual y de comportamiento de este plan.
- Requerimientos funcionales (`docs/requerimientos-funcionales.md`) y ADR-001 a ADR-043.
- Referencia visual: panel de comercio móvil con tarjeta principal oscura, tarjetas de colores, control de periodo en píldora y dona de distribución.
- Principios de UX de UX Design Institute (2026), en la sección 2.

## 2. Principios de diseño

Se aplican a cada pantalla y sirven para revisar cada PR de esta etapa.

| Principio                           | Cómo se aplica en la app                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Un lugar para cada cosa** (nuevo) | Cada tarea tiene un solo lugar donde se hace (tabla 4.3). Una pantalla puede **abrir** ese lugar, pero no lo copia.                                        |
| Centrado en quien lo usa            | Los textos son preguntas de la vida real: "¿Quién compra?", "¿Cuánto pagó hoy?", "Avisar con 3 unidades". Se mide con personas reales (RNF-01).            |
| Consistencia                        | Una sola hoja por venta, producto y cliente, se abra desde donde se abra. Botón dorado = guardar; botón morado = ir a otro lugar.                          |
| Jerarquía                           | Cada pantalla abre con su número principal en la tarjeta oscura y su acción principal arriba. Lo raro (anular, desactivar) va al final.                    |
| Contexto                            | Se usa con una mano, de pie, a veces con clientes al frente. Botones de al menos 44 px y la acción principal al alcance del pulgar.                        |
| Control                             | Atrás y Cerrar en cada hoja. Confirmación antes de lo que no se deshace. En las guías siempre se puede salir, y nada de lo que se toca en ellas se guarda. |
| Accesibilidad                       | Texto de 15 px o más, contraste AA, estado con ícono + palabra (nunca solo color), objetivos de 44 × 44 px, foco visible, sin animación si se pide.        |
| Usabilidad antes que estética       | Si un adorno compite con una tarea, se quita. Se quitaron atajos, tarjetas y pestañas que repetían destinos.                                               |

## 3. Qué no cambia

- **Reglas de negocio:** RN-01 a RN-18, sin excepción. Por ejemplo, el cliente sigue siendo obligatorio, el stock no puede quedar negativo, las cuotas se calculan igual, nada se borra y los duplicados se detectan en 10 minutos.
- **Base de datos:** tablas, RLS, permisos y RPC de escritura. El único cambio es una lectura del tablero (F11-T07).
- **Estándar de respuestas** (sección 4.1 y RN-17): estado "Guardando…", toast de éxito con dato clave, error junto al campo, Reintentar sin perder lo escrito y confirmación de duplicados.
- **Roles y permisos:** el Vendedor sigue sin ver costos, ganancia, Anular ni Agregar stock.
- **Tecnología:** React + TypeScript + Vite, CSS Modules con variables (ADR-013), rutas y hojas por URL (ADR-037), sin servicios de terceros para las guías.

## 4. Cambios a los requerimientos

### 4.1 Requerimientos que se modifican

| Requerimiento                 | Hoy                                                               | En la v2                                                                                                                                                                          | ADR     |
| ----------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| §4 Navegación, RF-UX-01/02    | Seis secciones en la barra, Perfil incluido                       | **Cinco secciones**: Inicio, Vender, Historial, Por cobrar, Inventario. Perfil se abre desde el avatar de arriba a la derecha                                                     | ADR-044 |
| RF-UX-01                      | Barra inferior fija                                               | Barra **flotante** en píldora; ícono y nombre; la sección activa va dentro de un círculo oscuro; contador rojo igual que hoy                                                      | ADR-048 |
| RF-UX-03                      | En computadora la barra va arriba                                 | Igual, y además el contenido usa el ancho: tablero en 3 columnas, catálogo en 4, cuentas en 2 y hojas como panel a la derecha                                                     | ADR-049 |
| RF-DSH-01                     | Saludo y cuatro números tocables                                  | Saludo, **control de periodo** (Hoy / 7 / 30 días) y tablero: Vendido con comparación, Cobrado, Ganancia o Venta promedio. Por cobrar y Stock bajo salen: la barra ya los muestra | ADR-046 |
| CU-12                         | Pestañas Actividad y Estado                                       | Un solo tablero: **Necesita atención** (antes Estado) arriba y **Lo último que pasó** (antes Actividad) abajo                                                                     | ADR-046 |
| CU-13                         | Pestaña Análisis, 7 o 30 días                                     | El análisis es el tablero de Inicio, con **Hoy** como periodo nuevo y comparación con el periodo anterior                                                                         | ADR-046 |
| CU-04, CU-06, CU-07           | Hoja de venta (`?venta=`) y hoja de cuenta (`?cuenta=`) separadas | **Una sola hoja de venta.** Si tiene saldo, abre con "Le falta pagar", el formulario de abono y, al final, el recordatorio. `?cuenta=<id>` redirige a `?venta=<id>`               | ADR-045 |
| CU-08                         | Desde el detalle del producto se puede ir a Vender                | Se quita. Se vende solo en Vender                                                                                                                                                 | ADR-045 |
| RF-CLI-02 y PR #48            | **Editar cliente** en la venta, la cuenta y la ficha              | Corregir un cliente **solo desde su ficha**. La venta muestra al cliente como una tarjeta que abre la ficha                                                                       | ADR-045 |
| Guías (PR #53, plan 6c)       | Señalan en pantalla dónde tocar; la persona avanza con Siguiente  | **Interactivas**: resaltan, bloquean el resto, esperan a que la persona toque y avanzan solas. **Modo práctica: nada se guarda**                                                  | ADR-047 |
| §5 textos de varias pantallas | Etiquetas de formulario                                           | Preguntas de la vida real (tabla 4.5)                                                                                                                                             | —       |

### 4.2 Requerimientos nuevos

**Navegación (NAV)**

| ID        | Requerimiento                                                                                                                                                                                                                             | Prioridad |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-NAV-01 | La barra tiene cinco secciones. Deslizar a los lados y las flechas del teclado siguen funcionando (RF-UX-02/03).                                                                                                                          | Debe      |
| RF-NAV-02 | El avatar abre Perfil como una hoja (`?perfil=1`). La ruta `/perfil` sigue funcionando: abre Inicio con esa hoja.                                                                                                                         | Debe      |
| RF-NAV-03 | Perfil muestra la identidad (nombre, rol, negocio), mis ventas de 30 días y una lista: Lo que puedo hacer, Cambiar contraseña, Guías y, solo Administrador, Negocio, Datos y Usuarios. Cada fila abre su hoja. Cerrar sesión va al final. | Debe      |
| RF-NAV-04 | Cada tarea se hace en un solo lugar (tabla 4.3). Una prueba E2E por tarea verifica que el lugar es el mismo desde cada entrada.                                                                                                           | Debe      |

**Tablero de Inicio (DSH)**

| ID        | Requerimiento                                                                                                                                                                                                                                                                     | Prioridad |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-DSH-02 | Un solo control de periodo, **Hoy / 7 días / 30 días**, fuera de las tarjetas. Cambia todo el tablero a la vez. Por defecto: 7 días; se recuerda por persona en el celular.                                                                                                       | Debe      |
| RF-DSH-03 | Tarjeta principal oscura: **Vendido** del periodo, cantidad de ventas, cambio contra el periodo anterior (▲/▼ %) y tendencia. Con Hoy, por hora y comparada con ayer **hasta la misma hora**; con 7 y 30 días, por día. Sin ventas antes: "sin ventas para comparar". No se toca. | Debe      |
| RF-DSH-04 | Dos tarjetas: **Cobrado** (dinero recibido en el periodo, con cantidad de pagos) y **Ganancia** con % de margen (solo con `analytics.profit`). El Vendedor ve **Venta promedio** en su lugar.                                                                                     | Debe      |
| RF-DSH-05 | **Necesita atención**: los avisos de `v_alerts`, urgentes primero, máximo 3 con "Ver las N". Cada aviso abre la hoja de la venta o del producto. Sin avisos: "✅ Todo en orden".                                                                                                  | Debe      |
| RF-DSH-06 | **¿Cómo pagan?**: dona contado / a pagos con cantidad de ventas al centro y, debajo, monto, cantidad y % de cada uno.                                                                                                                                                             | Debe      |
| RF-DSH-07 | **Por categoría** (monto, unidades, % y barra, con el ícono de la categoría) y **Lo que más se vende** (top 5 con su posición y barra).                                                                                                                                           | Debe      |
| RF-DSH-08 | **Lo último que pasó**: las 6 actividades más recientes. Cumple RF-FB-07: lo recién guardado aparece resaltado.                                                                                                                                                                   | Debe      |
| RF-DSH-09 | Ninguna tarjeta del tablero lleva a otra sección. Solo los avisos (RF-DSH-05) abren algo.                                                                                                                                                                                         | Debe      |
| RF-DSH-10 | Periodo sin ventas: la tarjeta principal muestra ₡0 y los gráficos se reemplazan por "No hay ventas en este periodo".                                                                                                                                                             | Debe      |

**Hoja única de venta (VTA)**

| ID        | Requerimiento                                                                                                                                                                                                                                                                                                                                                    | Prioridad |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-VTA-01 | Historial, Por cobrar, Inicio y la ficha del cliente abren la misma hoja `?venta=<id>`.                                                                                                                                                                                                                                                                          | Debe      |
| RF-VTA-02 | Orden de la hoja: aviso de éxito (si viene de guardar) → estado, fecha y vendedor → tarjeta del cliente (abre la ficha) → si es a pagos, **Le falta pagar** con barra y % → formulario **¿Cuánto pagó hoy?** si tiene saldo → Cuotas → Pagos recibidos → Recordarle por WhatsApp (si tiene saldo) → Productos → **Anular venta** (solo Administrador, al final). | Debe      |
| RF-VTA-03 | Montos rápidos del abono: **Lo vencido** (si es distinto de una cuota), **Una cuota**, **Todo** (si es distinto de una cuota). El que coincide con el campo se ve elegido.                                                                                                                                                                                       | Debe      |
| RF-VTA-04 | Después de guardar un abono se mantienen RF-FB-03 y RF-FB-05: el pago aparece resaltado, el formulario se cierra y queda **Registrar otro abono**.                                                                                                                                                                                                               | Debe      |

**Guías interactivas (GUI)**

| ID        | Requerimiento                                                                                                                                                                                                                                                                                                                                   | Prioridad |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-GUI-01 | Cada paso oscurece la pantalla, resalta un elemento real y muestra una burbuja con: nombre de la guía, "Paso N de M", barra de avance, título, texto, **Salir**, **Atrás** y **Siguiente** o "👆 Toca lo resaltado".                                                                                                                            | Debe      |
| RF-GUI-02 | Tres tipos de paso: **mirar** (avanza con Siguiente), **tocar** (avanza cuando la persona toca lo resaltado) y **lograr** (avanza cuando se cumple una condición, por ejemplo "hay un cliente elegido"). Un paso puede permitir tocar dentro de una zona (la hoja abierta).                                                                     | Debe      |
| RF-GUI-03 | Fuera de lo permitido, los toques no hacen nada y la burbuja se sacude.                                                                                                                                                                                                                                                                         | Debe      |
| RF-GUI-04 | **Modo práctica.** Mientras hay una guía abierta, ninguna acción escribe: el bloqueo vive en `useRpcMutation` (un solo punto) y además los botones de guardar no responden. Tocar uno muestra "Es una práctica: aquí no se guarda nada. Toca Siguiente o Salir". El último paso de cada guía resalta el botón de guardar y explica qué pasaría. | Debe      |
| RF-GUI-05 | Al salir o terminar, todo vuelve a como estaba: carrito, cliente elegido, formulario de cobro y sección. Mensaje: "Fin de la práctica. Todo quedó como estaba."                                                                                                                                                                                 | Debe      |
| RF-GUI-06 | La burbuja dice "Práctica: no se guarda nada" en todas las guías, salvo en el recorrido.                                                                                                                                                                                                                                                        | Debe      |
| RF-GUI-07 | Si lo resaltado no está en pantalla (por ejemplo, no hay cuentas), la burbuja va al centro y dice "Esto no está en tu pantalla ahora. Toca Siguiente o sal de la guía".                                                                                                                                                                         | Debe      |
| RF-GUI-08 | Guías: Recorrido, Vender de contado, Vender a pagos, Registrar un abono, Agregar stock, Anular una venta, Corregir un cliente, Ver la ficha de un cliente y Cargar un saldo anterior. Cada persona ve solo las de lo que puede hacer. La bienvenida se ofrece una vez por celular, como hoy.                                                    | Debe      |
| RF-GUI-09 | Escape o el botón Atrás del celular salen de la guía.                                                                                                                                                                                                                                                                                           | Debería   |

**Diseño adaptable (RSP)**

| ID        | Requerimiento                                                                                                                                                                                                                   | Prioridad |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-RSP-01 | Bajo 900 px de ancho: una columna, barra flotante abajo y hojas desde abajo, como el prototipo en Celular.                                                                                                                      | Debe      |
| RF-RSP-02 | Desde 900 px: barra arriba, en el encabezado; contenido de hasta 1 140 px centrado; tablero en 3 columnas; catálogo en 4; cuentas por cobrar en 2; hojas como panel de 480 px a la derecha; barra de Cobrar abajo a la derecha. | Debe      |
| RF-RSP-03 | Nada se sale a 360 px (prueba existente de la Etapa 3) ni a 1 440 px.                                                                                                                                                           | Debe      |

### 4.3 Un lugar para cada tarea

| Tarea                  | Único lugar donde se hace                  | Desde dónde se abre                                                | Lo que se quita                                           |
| ---------------------- | ------------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------------- |
| Vender                 | Vender → Cobrar                            | Barra                                                              | "Vender" en el detalle del producto; atajo en Inicio      |
| Registrar un abono     | Hoja de la venta                           | Por cobrar, Historial, Inicio (aviso), ficha del cliente           | Hoja `?cuenta=` aparte; atajo "Cobrar un abono" en Inicio |
| Enviar recordatorio    | Hoja de la venta                           | Igual que el abono                                                 | —                                                         |
| Anular                 | Hoja de la venta, al final (Administrador) | Igual que el abono                                                 | —                                                         |
| Agregar stock          | Hoja Agregar stock                         | Botón + de Inventario; "Agregar stock" en el producto (misma hoja) | Atajo en Inicio                                           |
| Editar producto        | Hoja Editar producto (Administrador)       | Detalle del producto                                               | —                                                         |
| Corregir un cliente    | Ficha del cliente → Corregir datos         | Tarjeta del cliente en la venta; Historial → Clientes              | Botones "Editar cliente" en la venta y en la cuenta       |
| Ver cómo va el negocio | Inicio                                     | Barra                                                              | Pestaña Análisis; hoja aparte                             |
| Mi cuenta y el negocio | Perfil (hoja)                              | Avatar                                                             | Sexta sección de la barra                                 |

### 4.4 Lo que se quita

- Pestañas Actividad / Estado / Análisis de Inicio.
- Tarjetas de Por cobrar y Stock bajo en Inicio (la barra ya muestra el contador).
- Bloque de atajos en Inicio.
- Hoja de cuenta separada (`?cuenta=`), con redirección para enlaces viejos.
- "Vender" en el detalle del producto.
- "Editar cliente" en la venta y en la cuenta (solo en la ficha).
- Sexta sección de la barra (Perfil).

**Se mantiene, aunque el prototipo no lo muestra:** "Más filtros" de Historial (Desde, Hasta y Vendedor, RF-HIS-01) y el formulario Cargar saldo anterior, con los componentes nuevos.

### 4.5 Textos que cambian

| Pantalla           | Hoy                                 | En la v2                                     |
| ------------------ | ----------------------------------- | -------------------------------------------- |
| Hoja de cobro      | Confirmar venta                     | Cobrar                                       |
| Hoja de cobro      | Cliente · obligatorio en toda venta | 1 ¿Quién compra? · Obligatorio en toda venta |
| Hoja de cobro      | Tipo de venta                       | 2 ¿Cómo paga?                                |
| Hoja de cobro      | Prima / abono inicial               | Prima: lo que paga hoy (puede ser ₡0)        |
| Hoja de cobro      | Plan de cuotas                      | Así quedan las cuotas                        |
| Buscar cliente     | ＋ Nuevo cliente                    | ＋ Es un cliente nuevo                       |
| Venta              | Saldo                               | Le falta pagar                               |
| Venta              | Registrar abono / Monto recibido    | ¿Cuánto pagó hoy?                            |
| Venta              | Método                              | ¿Cómo pagó?                                  |
| Venta              | Cuota ₡X                            | Una cuota ₡X (y Lo vencido ₡X)               |
| Venta              | Recordatorio de cobro               | Recordarle por WhatsApp                      |
| Ficha del cliente  | Editar cliente                      | Corregir datos del cliente                   |
| Por cobrar         | Total por cobrar                    | Te deben                                     |
| Por cobrar         | Próx. 7 días                        | Vence en 7 días                              |
| Inventario         | ⚠️ Stock bajo (chip)                | Por reponer                                  |
| Producto           | En stock                            | Quedan                                       |
| Producto / Agregar | Stock mínimo                        | Avisar con (unidades)                        |
| Editar producto    | Stock (conteo físico)               | Unidades que contaste                        |
| Editar producto    | Desactivar producto                 | Ya no lo vendo: desactivar                   |
| Agregar stock      | ¿Qué vas a ingresar?                | 1 ¿Qué llegó?                                |
| Agregar stock      | Producto existente / Producto nuevo | Algo que ya vendo / Un producto nuevo        |
| Agregar stock      | Cantidad                            | ¿Cuántas unidades llegaron?                  |
| Agregar stock      | Costo unitario                      | Costo de cada unidad                         |

Los mensajes de éxito, error, duplicado y confirmación de la sección 4.1 **no cambian**.

## 5. Sistema visual

Se agrega a `web/src/shared/styles/tokens.css` (ADR-048). Los nombres siguen el patrón actual.

| Token                 | Valor                             | Uso                                                           |
| --------------------- | --------------------------------- | ------------------------------------------------------------- |
| `--color-brand-deep`  | `#2b1530`                         | Tarjeta principal, chip y segmento activos, ícono activo      |
| `--color-gold-bright` | `#f0c36a`                         | Botón de guardar, acento sobre fondo oscuro, tarjeta Ganancia |
| `--radius-card`       | 24 px (antes 16)                  | Tarjetas y listas                                             |
| `--radius-hero`       | 28 px                             | Tarjeta principal y hojas                                     |
| `--radius-pill`       | 999 px                            | Botones, chips, segmentos, buscador, barra                    |
| `--shadow-hero`       | `0 10px 30px rgb(43 21 48 / 35%)` | Tarjeta principal                                             |

Componentes nuevos o cambiados en `web/src/shared/ui/`:

- **HeroCard:** fondo degradado de `#3b1d40` a `--color-brand-deep`, etiqueta, número de 42 px, chip dorado y gráfico de área opcional. Nunca es un botón.
- **StatTile:** tarjeta blanca o dorada con etiqueta, número de 28 px, barra y nota.
- **IconTile:** cuadro de 44 px (36 px pequeño) con ícono. Colores: marca, dorado, ok, atención, peligro, gris u oscuro.
- **Segmented:** píldora blanca; la opción activa, en `--color-brand-deep`.
- **Chip:** píldora de 42 px; la activa, oscura.
- **Button**, cuatro variantes:
  - `save`: dorado con texto oscuro y ✓. Es la única que guarda.
  - `go`: morado, para navegar o abrir.
  - `ghost`: secundario.
  - `danger`: anular o desactivar.
- **StepHeader:** número en círculo oscuro, o ✓ verde si el paso está completo, más una pregunta.
- **TabBar:** píldora flotante blanca, a 12 px de los bordes; el ícono activo va en un círculo oscuro con el ícono dorado. Desde 900 px se ve en línea, en el encabezado.
- **Donut** y **AreaSpark:** SVG propios, sin librería.

Íconos por estado de venta (Historial y avisos): contado = bolsa; a pagos = calendario; vencida = alerta roja; pagada = check verde; anulada = prohibido gris. Siempre van con la etiqueta en palabras.

## 6. Cambios técnicos

| Área          | Cambio                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rutas y hojas | `sections.tsx` con 5 secciones; `Track` con 5 paneles. `/perfil` → `/?perfil=1`. `?cuenta=<id>` → `?venta=<id>` (redirección en `useUrlSheet`). ADR-037 sigue vigente.                                                                                                                                                                                                                          |
| Lectura nueva | Migración nueva (solo hacia adelante) que reemplaza `get_analytics(p_days)`: acepta `1 \| 7 \| 30` y agrega `sold_previous` (con 1, ayer hasta la misma hora local), `hourly` (si `p_days = 1`), `payments_count` y `units` por categoría. Profit sigue `null` sin `analytics.profit`. pgTAP para los tres periodos y para el Vendedor.                                                         |
| Escritura     | Ninguna RPC nueva ni cambiada.                                                                                                                                                                                                                                                                                                                                                                  |
| Guías         | `features/guides`: motor con pasos `look \| tap \| reach`, zona permitida, bloqueo de toques en captura, burbuja posicionada por `getBoundingClientRect` dentro del contenedor de scroll (sin mover la página), `GuidePracticeContext`. `useRpcMutation` rechaza cuando `practice = true` (prueba Vitest). Instantánea y restauración del carrito (`sessionStorage`) y del formulario de cobro. |
| Estilos       | Container queries (`container: app / inline-size`) para RF-RSP-02, así el diseño sigue al ancho real de la app.                                                                                                                                                                                                                                                                                 |
| Pruebas       | Se actualizan los E2E de `shell`, `home`, `profile`, `history`, `receivables`, `customer-edit`, `guides`, `sell-*` e `inventory*`. Nuevos: `navigation-one-place.spec.ts` (RF-NAV-04), `guides-practice.spec.ts` (ninguna llamada RPC de escritura sale durante una guía, verificado en la red) y `layout-desktop.spec.ts` a 1 280 px.                                                          |

## 7. Entregas

Una rama por PR; pruebas antes del código; el CI en verde. Las tareas usan el prefijo F11 (F10 es Sin conexión).

| PR  | Contenido                                                                                                                                                  | Tareas            | Historias      | Rama                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | -------------- | ---------------------------- |
| 1   | Tokens y componentes base (sección 5) con su página de muestra en desarrollo; ADR-048                                                                      | F11-T01, T02      | V2-H07         | `feat/stage-6-design-tokens` |
| 2   | Navegación: 5 secciones, barra flotante, avatar → Perfil en hoja con su lista; redirección de `/perfil`; ADR-044                                           | F11-T03, T04      | V2-H01         | `feat/stage-6-navigation`    |
| 3   | Hoja única de venta: une venta y cuenta; orden RF-VTA-02; redirección de `?cuenta=`; cliente solo en la ficha; ADR-045                                     | F11-T05, T06      | V2-H02         | `feat/stage-6-sale-sheet`    |
| 4   | Tablero de Inicio: migración de `get_analytics` + pgTAP; tablero RF-DSH-02 a 10; ADR-046                                                                   | F11-T07, T08      | V2-H03         | `feat/stage-6-dashboard`     |
| 5   | Vender, Historial, Por cobrar e Inventario con los componentes nuevos y los textos de la tabla 4.5; quitar "Vender" del producto                           | F11-T09, T10      | V2-H05, V2-H07 | `feat/stage-6-sections`      |
| 6   | Guías interactivas en modo práctica; ADR-047                                                                                                               | F11-T11, T12, T13 | V2-H04         | `feat/stage-6-guides`        |
| 7   | Diseño adaptable desde 900 px; ADR-049                                                                                                                     | F11-T14           | V2-H06         | `feat/stage-6-responsive`    |
| 8   | Endurecimiento y documentos: revisión contra la sección 2; 360 y 1 440 px; Lighthouse; prueba con la familia; actualizar requerimientos, glosario y avance | F11-T15, T16, T17 | todas          | `chore/stage-6-hardening`    |

Orden: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. El 4 puede ir en paralelo con el 3. El 6 va después del 5, porque las guías apuntan a los elementos finales.

### 7.1 Tareas

| ID      | Tarea                                                                                                                                                                   | Tamaño |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| F11-T01 | Tokens nuevos y radios; revisar contraste AA de dorado y oscuro                                                                                                         | S      |
| F11-T02 | HeroCard, StatTile, IconTile, StepHeader, Donut y AreaSpark; variantes de Button, Chip y Segmented; página de muestra                                                   | M      |
| F11-T03 | `sections.tsx` y `Track` con 5 paneles; TabBar flotante con contador; redirección de `/perfil`                                                                          | M      |
| F11-T04 | Perfil como hoja (`?perfil=1`) con la lista RF-NAV-03 y una hoja por fila; avatar en el encabezado                                                                      | M      |
| F11-T05 | Hoja única de venta con el orden RF-VTA-02 y los montos rápidos RF-VTA-03; borrar `AccountSheet`; redirección de `?cuenta=`                                             | L      |
| F11-T06 | Tarjeta del cliente → ficha; quitar "Editar cliente" de venta y cuenta; "Corregir datos del cliente" en la ficha                                                        | S      |
| F11-T07 | Migración de `get_analytics` (1, 7 y 30; periodo anterior; por hora; pagos; unidades) + pgTAP                                                                           | M      |
| F11-T08 | Tablero de Inicio (RF-DSH-02 a 10); periodo recordado por persona                                                                                                       | L      |
| F11-T09 | Vender y la hoja Cobrar con pasos y textos nuevos; Agregar stock con pasos; Editar producto con textos nuevos                                                           | M      |
| F11-T10 | Historial (íconos de estado, Ventas \| Clientes, Más filtros), Por cobrar (tarjeta principal, cuentas como tarjetas con barra) e Inventario (barra de 3 colores, chips) | M      |
| F11-T11 | Motor de guías: pasos `look`, `tap` y `reach`, zona permitida, bloqueo y sacudida, posicionamiento, Escape y Atrás                                                      | L      |
| F11-T12 | Modo práctica: bloqueo en `useRpcMutation`, botones de guardar inertes con mensaje, instantánea y restauración                                                          | M      |
| F11-T13 | Reescribir las 9 guías con el motor nuevo; E2E `guides-practice.spec.ts`                                                                                                | M      |
| F11-T14 | Container queries RF-RSP-02 y hojas laterales; E2E `layout-desktop.spec.ts`                                                                                             | M      |
| F11-T15 | Revisión de cada pantalla contra la sección 2 y RF-UX-06/07; 360 px y 1 440 px en Chromium y WebKit                                                                     | S      |
| F11-T16 | Prueba con la familia: guion con 5 tareas, dos personas nuevas, primera venta en menos de 5 min (RNF-01); hallazgos como issues                                         | M      |
| F11-T17 | Actualizar `requerimientos-funcionales.md` (tabla 4.1 de este plan), `glosario.md`, ADR README y `avance.md`; prototipo v3 en `docs/prototipo/`                         | S      |

### 7.2 Historias de usuario

**V2-H01 · Moverme sin perderme.** Como vendedora, quiero ver solo cinco secciones abajo y mi perfil en mi foto, para no confundirme con opciones que casi no uso.

- Dado que abro la app, entonces veo Inicio, Vender, Historial, Por cobrar e Inventario abajo, y mi inicial arriba a la derecha.
- Cuando toco mi inicial, entonces se abre Perfil sobre la pantalla en la que estaba, y Atrás la cierra.
- Dado un enlace viejo a `/perfil`, entonces se abre Inicio con Perfil abierto.

**V2-H02 · Cobrar en un solo lugar.** Como persona que cobra, quiero que la venta que abro, desde donde sea, tenga ahí mismo el abono, para no buscar dónde se hace.

- Dada una venta a pagos con saldo, cuando la abro desde Por cobrar, Historial, un aviso de Inicio o la ficha, entonces veo la misma hoja con "¿Cuánto pagó hoy?" arriba.
- Cuando guardo un abono, entonces se mantienen los mensajes, el resaltado y "Registrar otro abono" de hoy.
- Dado un enlace viejo `?cuenta=<id>`, entonces se abre `?venta=<id>`.
- Cuando busco "Editar cliente" en la venta, entonces no está: la tarjeta del cliente abre su ficha, y ahí está "Corregir datos del cliente".

**V2-H03 · Ver cómo va el negocio de un vistazo.** Como dueña, quiero ver en Inicio lo vendido, lo cobrado y la ganancia de hoy, 7 o 30 días comparados con antes, para decidir sin ir a otra pantalla.

- Cuando cambio el periodo, entonces cambian todas las tarjetas y gráficos a la vez.
- Dado Hoy a las 11:00, entonces la comparación es contra ayer hasta las 11:00.
- Dado el Vendedor, entonces ve Venta promedio en lugar de Ganancia y la red no trae costos.
- Dado un periodo sin ventas, entonces veo ₡0 y "No hay ventas en este periodo".
- Lo que necesita atención está justo debajo de los números, y cada aviso abre su venta o producto.

**V2-H04 · Practicar sin miedo.** Como persona nueva, quiero que una guía me lleve tocando la app de verdad, sin que nada se guarde, para aprender sin miedo a dañar algo.

- Cuando sigo "Vender de contado", entonces la guía avanza cuando toco lo resaltado y no deja tocar otra cosa.
- Cuando llego al último paso, entonces el botón Registrar venta se ve resaltado pero no guarda; si lo toco, la app me dice que es una práctica.
- Durante cualquier guía no sale ninguna llamada de escritura (verificado en la red).
- Cuando salgo, entonces el carrito, el cliente y la sección quedan como estaban.

**V2-H05 · Preguntas que entiendo.** Como vendedora, quiero que la app me pregunte en palabras simples, para no tener que interpretar términos.

- Los textos de la tabla 4.5 aparecen tal cual.
- Los mensajes de la sección 4.1 no cambian.

**V2-H06 · Aprovechar la computadora.** Como dueña que revisa el negocio en la computadora, quiero que la pantalla ancha muestre más a la vez.

- Desde 900 px: barra en el encabezado, tablero en 3 columnas, catálogo en 4, cuentas en 2 y hojas a la derecha.
- Nada se sale a 360 px ni a 1 440 px.

**V2-H07 · Lo importante primero.** Como cualquier persona que usa la app, quiero que cada pantalla me muestre primero su número y su acción principal, para saber qué hacer sin leer todo.

- Cada sección abre con su tarjeta principal o su catálogo.
- El botón de guardar siempre es dorado y el de ir, morado.
- El estado de una venta nunca depende solo del color.

## 8. DoD de la Etapa 6

- [ ] Las tareas F11-T01 a T17 están hechas y sus issues, cerrados.
- [ ] La corrida nocturna (Chromium y WebKit) está en verde, con los E2E nuevos de navegación, guías en práctica y computadora.
- [ ] pgTAP de `get_analytics` en verde para 1, 7 y 30 días, Administrador y Vendedor.
- [ ] Durante cualquier guía no sale ninguna llamada RPC de escritura.
- [ ] En la prueba con la familia, dos personas nuevas hacen su primera venta en menos de 5 minutos, con o sin guía.
- [ ] Lighthouse móvil ≥ 90 y JS inicial < 250 KB gzip.
- [ ] Requerimientos, glosario, ADR README (ADR-044 a 049 aceptados) y `avance.md` están actualizados.

## 9. Riesgos

| Riesgo                                             | Señal                                  | Mitigación                                                                                          |
| -------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| La familia ya aprendió la interfaz de la beta      | Quejas de "¿dónde quedó…?"             | Recorrido de bienvenida que se vuelve a ofrecer tras la actualización, con lo que cambió            |
| Muchas pruebas E2E dependen de textos y selectores | PRs con decenas de pruebas rotas       | Cambiar las pruebas en el mismo PR que la pantalla; selectores por rol y `data-guide`, no por texto |
| Una guía deja algo a medias                        | Carrito o formulario distinto al salir | Instantánea + restauración con prueba E2E; bloqueo de escritura en un solo punto                    |
| El dorado no da contraste suficiente               | Texto blanco sobre dorado ilegible     | El dorado siempre lleva texto oscuro (`--color-ink`); revisión AA en F11-T01                        |
| Se mezcla con la Etapa 5 (Sin conexión)            | Conflictos en la venta y el abono      | Decidir el orden (pregunta P-1) y no correr las dos a la vez                                        |

## 10. Preguntas abiertas

- **P-1. ¿Qué va primero: Sin conexión (Etapa 5) o Interfaz v2 (Etapa 6)?** Recomendación: si no hay ferias en las próximas semanas, la v2 primero. No toca la base y así los estados sin conexión se diseñan una sola vez, ya con la interfaz nueva. Si hay ferias cerca, primero Sin conexión.
- **P-2. ¿Basta con las 6 actividades más recientes en Inicio?** RF-FB-07 pide ver lo guardado; hoy hay carga infinita. Propuesta: 6, y si hace falta más, una hoja "Ver toda la actividad".
- **P-3. ¿El periodo por defecto es 7 días u Hoy?** Propuesta: 7 días, porque Hoy suele estar casi vacío en la mañana.
- **P-4. ¿Se vuelve a ofrecer el recorrido a quienes ya usan la beta cuando llegue la v2?** Propuesta: sí, una vez, con un paso que diga qué cambió.

## 11. Cómo se llevan las historias y tareas

Hoy el avance se registra en `docs/roadmap.md`, en los planes de cada etapa y en los PR. Para esta etapa y las siguientes se propone sumar **GitHub Issues**, sin quitar nada de lo anterior:

- **Fuente de verdad de los requisitos:** este plan y los ADR, en el repositorio.
- **Fuente de verdad del trabajo:** los issues del milestone **Etapa 6 · Interfaz v2**. Hay un issue por historia (V2-Hxx), con su lista de tareas, y un issue por tarea (F11-Txx).
- **Tablero:** un GitHub Project con columnas Por hacer, En curso, En revisión y Hecho.
- **Etiquetas:** `tipo:historia`, `tipo:tarea`, `tipo:arreglo`, `tipo:idea`, `etapa:6`, `area:inicio`, `area:vender`, `area:historial`, `area:por-cobrar`, `area:inventario`, `area:perfil`, `area:guias`, `area:base`, `prioridad:debe`, `prioridad:deberia`, `prioridad:podria`.
- **Formularios** en `.github/ISSUE_TEMPLATE/`: historia, tarea e idea o hallazgo. Las ideas que surgen en el celular o en claude.ai entran como `tipo:idea` y se revisan al planear la siguiente etapa.
- **Cada PR** dice `Closes #N` de sus tareas. Al cerrar la etapa, `avance.md` resume como hoy.
- **Creación inicial:** `scripts/crear-issues-v2.sh` crea las etiquetas, el milestone, las 7 historias y las 17 tareas con `gh`. Por defecto solo muestra lo que haría; con `--aplicar` los crea.
- **Repositorio público:** los issues son públicos. Aplica la misma revisión de exposición que en los PR: sin datos reales, sin nombre del negocio y sin capturas con clientes.

**Alternativa sin GitHub:** seguir solo con este plan y marcar las casillas, como en el roadmap. Es más simple, pero no tiene tablero ni lugar para las ideas sueltas.

## 12. Cómo empezar en Claude Code

```text
Lee CLAUDE.md, docs/planes/etapa-6-interfaz-v2.md y los ADR-044 a ADR-049.
Abre docs/prototipo/v3.html en el navegador como referencia.
Primero: copia los archivos de este paquete a sus rutas, corre
scripts/crear-issues-v2.sh sin --aplicar y muéstrame lo que crearía.
Después: plan para el PR 1 (F11-T01, T02). No implementes todavía.
```
