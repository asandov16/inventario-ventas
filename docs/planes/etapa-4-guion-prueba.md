# Guion de prueba: puerta de revisión y prueba con la familia (F9-T08, F11-T16)

Un mismo guion para dos momentos, con las pantallas de la Interfaz v2 (Etapa 6):

- **Puerta de revisión (Hito A):** tú lo recorres en **staging** (`staging.inv-web-326.pages.dev`), con datos ficticios. Si todo pasa, ese commit se etiqueta `v0.9.0-beta`.
- **Prueba con la familia (Hito B):** cada persona lo hace en **producción** el primer día real, con su propia cuenta.

En staging se puede crear y anular sin miedo. En producción, haz las pruebas con ventas reales del día; lo que se registre por error se anula con un motivo claro (nada se borra).

Anota cada problema en el **registro de hallazgos** del final. No hace falta saber por qué falla: basta con qué hiciste, qué esperabas y qué pasó, mejor con una captura **sin datos de clientes reales**.

## Parte A — Cinco tareas con dos personas nuevas (RNF-01, F11-T16)

Con **dos personas que nunca han usado la app**, una a la vez. Le das el celular con la app abierta en **Inicio** y le lees cada tarea, sin decirle dónde está nada. Mides desde que toca la pantalla hasta que ve la confirmación. Puede usar el botón **?** (las guías son una práctica: no guardan nada).

| #   | Tarea que le lees                                           | Termina cuando ve                      |
| --- | ----------------------------------------------------------- | -------------------------------------- |
| 1   | «Véndele unos aretes de contado a Tamara Odio»              | «Venta #N registrada»                  |
| 2   | «Véndele un perfume a pagos, a 2 meses, a un cliente nuevo» | «Venta #N a 2 meses registrada · …»    |
| 3   | «Danae Zeledón vino a pagar una cuota: regístrala»          | «Abono de … guardado · Saldo …»        |
| 4   | «Llegaron 5 unidades de Collar perla cultivada: agrégalas»  | «Ingreso guardado · … → … unidades»    |
| 5   | «¿Cuánto debe Marisol Ugalde y qué es lo que más compra?»   | Lo dice mirando la ficha de la clienta |

| Persona | Tarea 1 | Tarea 2 | Tarea 3 | Tarea 4 | Tarea 5 | ¿Usó las guías? | Dónde dudó |
| ------- | ------- | ------- | ------- | ------- | ------- | --------------- | ---------- |
|         |         |         |         |         |         |                 |            |
|         |         |         |         |         |         |                 |            |

**Meta (DoD de la Etapa 6):** las dos hacen la **primera venta en menos de 5 minutos**, con o sin guía. Cada duda que tengan es un hallazgo, aunque al final lo logren.

Los nombres son los de la base de prueba de staging. En producción, usa clientes y productos reales del día.

## Parte B — Los 15 casos de uso

Marca ✅ si salió como dice «Debe pasar», o anota el número del hallazgo.

### Vender

| #     | Quién      | Qué hacer                                                                                                                    | Debe pasar                                                                                                                  | ✅ / hallazgo |
| ----- | ---------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------- |
| CU-01 | Cualquiera | Venta de contado de 2 productos, pagada con SINPE                                                                            | «Venta #N registrada» con el total; el stock de los 2 productos baja                                                        |               |
| CU-02 | Cualquiera | Venta a pagos, con prima, a 2 meses                                                                                          | La app muestra «Así quedan las cuotas» antes de guardar; después, la venta aparece en **Por cobrar** con esas mismas cuotas |               |
| CU-03 | Cualquiera | En **¿Quién compra?**, busca un cliente por parte del nombre; luego **＋ Es un cliente nuevo** con un teléfono que ya existe | Lo encuentra sin tildes; con el teléfono repetido, la app dice de quién es                                                  |               |

### Historial

| #     | Quién         | Qué hacer                                                                                          | Debe pasar                                                                                     | ✅ / hallazgo |
| ----- | ------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------- |
| CU-04 | Cualquiera    | Busca la venta de CU-01 por el número y ábrela                                                     | Se abre la hoja de la venta: cliente, productos, total y quién la hizo                         |               |
| CU-05 | Administrador | **Anular venta** (al final de la hoja), con un motivo                                              | Pide confirmar; queda «Anulada» y el stock vuelve                                              |               |
| —     | Cualquiera    | **Historial → Clientes:** abre la ficha del cliente de CU-02; luego **Corregir datos del cliente** | Muestra lo que debe, sus compras, contado / a pagos y «Pagó a tiempo»; la corrección se guarda |               |

### Por cobrar

| #     | Quién      | Qué hacer                                                            | Debe pasar                                                                                                           | ✅ / hallazgo |
| ----- | ---------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------- |
| CU-06 | Cualquiera | Abre la cuenta de CU-02; en **¿Cuánto pagó hoy?** toca **Una cuota** | Se abre la hoja de la venta; el botón se ve elegido; «Abono … guardado · Saldo …» y «Le falta pagar» baja            |               |
| CU-07 | Cualquiera | **Recordarle por WhatsApp**, más abajo en la misma hoja              | Abre WhatsApp con el mensaje listo (no hace falta mandarlo); al volver, la app pregunta «Sí, lo envié / No lo envié» |               |

### Inventario

| #     | Quién         | Qué hacer                                                          | Debe pasar                                                                             | ✅ / hallazgo |
| ----- | ------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------- |
| CU-08 | Vendedor      | Busca un producto y filtra por **Por reponer**                     | Ve «Quedan …» y precios, **sin costos**; el detalle no tiene «Vender»                  |               |
| CU-09 | Administrador | **Agregar stock → Algo que ya vendo**, con el costo de cada unidad | «Ingreso guardado · … → … unidades»                                                    |               |
| CU-10 | Administrador | **Agregar stock → Un producto nuevo**, con proveedor               | Se crea con su código (por ejemplo `CPH-070`) y aparece en Vender                      |               |
| CU-11 | Administrador | Edita el precio de un producto y corrige **Unidades que contaste** | «Cambios guardados · stock ajustado … → …»; aparece en Inicio → **Lo último que pasó** |               |

### Inicio

| #     | Quién         | Qué hacer                                                                                           | Debe pasar                                                                                                              | ✅ / hallazgo |
| ----- | ------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- |
| CU-12 | Cualquiera    | Revisa **Inicio**: **Necesita atención**, **Lo último que pasó** y los contadores rojos de la barra | Aparece todo lo de este guion, con quién lo hizo; un aviso abre su venta o producto; los contadores cuadran             |               |
| CU-13 | Administrador | En **Inicio**, cambia entre **Hoy**, **7 días** y **30 días**                                       | Vendido contra el periodo anterior, Cobrado, Ganancia y lo más vendido; el Vendedor ve Venta promedio y no ve ganancias |               |

### Perfil

| #     | Quién         | Qué hacer                                                                                            | Debe pasar                                                                   | ✅ / hallazgo |
| ----- | ------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------- |
| CU-14 | Cualquiera    | Toca tu inicial (arriba a la derecha): cierra sesión, entra de nuevo y revisa **Lo que puedo hacer** | Ve su nombre, su rol, lo que puede hacer y el aviso «Uso de los datos»       |               |
| CU-15 | Administrador | **Perfil → Negocio** (categorías, métodos de pago, proveedores) y **Usuarios**                       | Los cambios se guardan con confirmación; la lista de usuarios es la correcta |               |

## Parte C — Revisiones rápidas

| Qué                                                            | Debe pasar                                                                                                                      | ✅ / hallazgo |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Botón **?** → **Vender de contado**, hasta el final            | Te lleva paso a paso; **Registrar venta** no guarda («Es una práctica…»); al salir, el carrito y la sección quedan como estaban |               |
| En una **computadora** (pantalla ancha)                        | Barra arriba; Inicio en 3 columnas; la venta se abre como panel a la derecha                                                    |               |
| Con dos celulares: vender en uno con Inicio abierto en el otro | La venta aparece sola en el otro en pocos segundos                                                                              |               |
| Apagar los datos del celular e intentar guardar                | Dice que no hay conexión y no pierde lo escrito                                                                                 |               |
| **Perfil → Datos → Descargar respaldo** (Administrador)        | Baja un Excel que se abre                                                                                                       |               |

## Registro de hallazgos

| #   | Fecha | Quién | Dónde (sección) | Qué hice | Qué esperaba | Qué pasó | Prioridad |
| --- | ----- | ----- | --------------- | -------- | ------------ | -------- | --------- |
| 1   |       |       |                 |          |              |          |           |
| 2   |       |       |                 |          |              |          |           |
| 3   |       |       |                 |          |              |          |           |

**Prioridad:**

- **P1:** no se puede vender, cobrar o entrar, o un dato queda mal (stock, saldo, cuotas). Se arregla antes de seguir.
- **P2:** se puede hacer, pero confunde o cuesta. Se arregla durante la beta.
- **P3:** detalle de aspecto o de texto. Se anota para después.
