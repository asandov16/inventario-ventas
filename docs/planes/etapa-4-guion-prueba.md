# Guion de prueba: puerta de revisión y prueba con la familia (F9-T08)

Un mismo guion para dos momentos:

- **Puerta de revisión (Hito A):** tú lo recorres en **staging** (`staging.inv-web-326.pages.dev`), con datos ficticios. Si todo pasa, ese commit se etiqueta `v0.9.0-beta`.
- **Prueba con la familia (Hito B):** cada persona lo hace en **producción** el primer día real, con su propia cuenta.

En staging se puede crear y anular sin miedo. En producción, haz las pruebas con ventas reales del día; lo que se registre por error se anula con un motivo claro (nada se borra).

Anota cada problema en el **registro de hallazgos** del final. No hace falta saber por qué falla: basta con qué hiciste, qué esperabas y qué pasó, mejor con una captura **sin datos de clientes reales**.

## Parte A — Primera venta sin ayuda (RNF-01)

Para cada persona, la primera vez que usa la app:

1. Le das el celular con la app abierta en **Inicio** y le dices solo: «Véndele un producto de contado a un cliente».
2. Mides desde que toca la pantalla hasta que ve **«Venta #N registrada»**.
3. No le ayudas. Puede usar el botón **?** si quiere.

| Persona | Rol | Tiempo | ¿Usó las guías? | Dónde dudó |
| ------- | --- | ------ | --------------- | ---------- |
|         |     |        |                 |            |
|         |     |        |                 |            |
|         |     |        |                 |            |

**Meta:** menos de 5 minutos.

## Parte B — Los 15 casos de uso

Marca ✅ si salió como dice «Debe pasar», o anota el número del hallazgo.

### Vender

| #     | Quién      | Qué hacer                                                                                                  | Debe pasar                                                                                                     | ✅ / hallazgo |
| ----- | ---------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------- |
| CU-01 | Cualquiera | Venta de contado de 2 productos, pagada con SINPE                                                          | «Venta #N registrada» con el total; el stock de los 2 productos baja                                           |               |
| CU-02 | Cualquiera | Venta a pagos, con prima, a 2 meses                                                                        | La app muestra las cuotas antes de guardar; después, la venta aparece en **Por cobrar** con esas mismas cuotas |               |
| CU-03 | Cualquiera | En la venta, busca un cliente por parte del nombre; luego registra uno nuevo con un teléfono que ya existe | Lo encuentra sin tildes; con el teléfono repetido, la app dice de quién es                                     |               |

### Historial

| #     | Quién         | Qué hacer                                                    | Debe pasar                                                            | ✅ / hallazgo |
| ----- | ------------- | ------------------------------------------------------------ | --------------------------------------------------------------------- | ------------- |
| CU-04 | Cualquiera    | Busca la venta de CU-01 por el número y ábrela               | Se ve el detalle con productos, total y quién la hizo                 |               |
| CU-05 | Administrador | Anula esa venta con un motivo                                | Pide confirmar; queda «Anulada» y el stock vuelve                     |               |
| —     | Cualquiera    | **Historial → Clientes:** abre la ficha del cliente de CU-02 | Muestra lo que debe, sus compras, contado / a pagos y «Pagó a tiempo» |               |

### Por cobrar

| #     | Quién      | Qué hacer                                         | Debe pasar                                                                                                           | ✅ / hallazgo |
| ----- | ---------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------- |
| CU-06 | Cualquiera | Abono a la cuenta de CU-02 con el botón **Cuota** | El botón se ve elegido; «Abono … guardado · Saldo …» y el saldo baja                                                 |               |
| CU-07 | Cualquiera | **Enviar por WhatsApp** en esa cuenta             | Abre WhatsApp con el mensaje listo (no hace falta mandarlo); al volver, la app pregunta «Sí, lo envié / No lo envié» |               |

### Inventario

| #     | Quién         | Qué hacer                                                     | Debe pasar                                                                          | ✅ / hallazgo |
| ----- | ------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------- |
| CU-08 | Vendedor      | Busca un producto y filtra por **Stock bajo**                 | Ve cantidades y precios, **sin costos**                                             |               |
| CU-09 | Administrador | **Agregar stock** a un producto, con costo                    | «Ingreso guardado · … → … unidades»                                                 |               |
| CU-10 | Administrador | **Producto nuevo**, con proveedor                             | Se crea con su código (por ejemplo `CPH-070`) y aparece en Vender                   |               |
| CU-11 | Administrador | Edita el precio de un producto y corrige su cantidad (conteo) | «Cambios guardados · stock ajustado … → …»; el cambio aparece en Inicio → Actividad |               |

### Inicio

| #     | Quién         | Qué hacer                                                        | Debe pasar                                                                                           | ✅ / hallazgo |
| ----- | ------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------- |
| CU-12 | Cualquiera    | Revisa **Inicio → Actividad** y los contadores rojos de la barra | Aparece todo lo de este guion, con quién lo hizo; los contadores cuadran con Por cobrar e Inventario |               |
| CU-13 | Administrador | **Inicio → Análisis**                                            | Ventas, ganancia y lo más vendido; el Vendedor no ve ganancias                                       |               |

### Perfil

| #     | Quién         | Qué hacer                                                                      | Debe pasar                                                                   | ✅ / hallazgo |
| ----- | ------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------- |
| CU-14 | Cualquiera    | Cierra sesión, entra de nuevo y revisa **Perfil → Mi cuenta**                  | Ve su nombre, su rol, lo que puede hacer y el aviso «Uso de los datos»       |               |
| CU-15 | Administrador | **Perfil → Negocio** (categorías, métodos de pago, proveedores) y **Usuarios** | Los cambios se guardan con confirmación; la lista de usuarios es la correcta |               |

## Parte C — Revisiones rápidas

| Qué                                                            | Debe pasar                                         | ✅ / hallazgo |
| -------------------------------------------------------------- | -------------------------------------------------- | ------------- |
| Botón **?** → una guía cualquiera                              | Señala los botones correctos y se puede salir      |               |
| Con dos celulares: vender en uno con Inicio abierto en el otro | La venta aparece sola en el otro en pocos segundos |               |
| Apagar los datos del celular e intentar guardar                | Dice que no hay conexión y no pierde lo escrito    |               |
| **Perfil → Datos → Descargar respaldo** (Administrador)        | Baja un Excel que se abre                          |               |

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
