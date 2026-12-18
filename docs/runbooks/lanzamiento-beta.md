# Lanzar la beta en producción (Hito B)

Paso a paso para pasar de «lista para producción» a «el negocio vende con la app» (plan de la Etapa 4, sección 5). Se hace una sola vez, idealmente en un día tranquilo, con el celular de cada persona a mano. Toma unas 2 horas.

> Datos reales: viven solo en `inv-main` y en los respaldos cifrados. Nunca en staging, en el repositorio, en un PR ni en un chat. Las contraseñas se entregan en persona.

## 0. Antes de empezar (todo debe estar en ✅)

| Requisito                                                                                | Cómo se comprueba                                                                                   |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Diste el visto bueno a staging con el guion (`docs/planes/etapa-4-guion-prueba.md`)      | Tú                                                                                                  |
| 7 respaldos nocturnos seguidos en verde y la prueba de restauración del domingo en verde | `inventario-backups` → Actions                                                                      |
| Registro público desactivado en `inv-main`                                               | Supabase → `inv-main` → Authentication → Sign In / Providers → «Allow new users to sign up» apagado |
| Advisors de `inv-main` sin advertencias                                                  | Supabase → `inv-main` → Advisors                                                                    |
| Sentry recibe errores                                                                    | Ya probado con `v0.1.4` (runbook `sentry.md`)                                                       |
| Verificación en dos pasos en GitHub, Supabase, Cloudflare y Sentry                       | Tú                                                                                                  |
| El CSV del inventario listo (el del 26 oct, sin recontar: decisión del 18 dic 2026)      | Runbook `cargar-inventario.md`                                                                      |
| El cuaderno de deudas a mano                                                             | Tú                                                                                                  |

## 1. Publicar la versión aprobada

1. El commit que revisaste en staging se etiqueta `v0.9.0-beta` (runbook `release.md`).
2. Apruebas el despliegue en GitHub → Actions → **release** → **Review deployments** → `production`.
3. El release termina en verde, con la prueba de humo. Abre `https://inv-web-326.pages.dev`: debe pedir entrar.

Desde aquí, **`main` queda congelado**: solo entran arreglos (sección 7).

## 2. Las cuentas

Con el runbook `crear-usuario.md`, **en `inv-main`**:

1. Tu cuenta de **Administrador** primero.
2. Entra en la app con ella: **Perfil → Negocio** → escribe el nombre real del negocio y guarda. El nombre vive solo en la base, nunca en el código.
3. La segunda cuenta de **Administrador** y la del **Vendedor**.
4. Cada persona abre `https://inv-web-326.pages.dev` en su celular, entra con la contraseña temporal y la cambia en **Perfil → Mi cuenta**.
5. Cada persona instala la app:
   - **Android (Chrome):** menú **⋮** → **Instalar app** (o «Agregar a la pantalla principal»);
   - **iPhone (Safari):** botón **Compartir** → **Agregar a pantalla de inicio**.

   Desde ahí se abre con el ícono, como cualquier app. Si quedó instalada la de staging, bórrala para no confundirlas.

Nadie comparte cuenta: así la actividad dice quién hizo qué.

## 3. El inventario

1. Carga los productos con `cargar-inventario.md`: primero el paso que solo revisa el archivo, luego el que muestra qué cambiaría, y al final `--aplicar`.
2. Los totales que muestra al terminar deben ser iguales a los del archivo.
3. **Perfil → Negocio:** desactiva las categorías que no se usan (por ejemplo «Bisutería», que viene por defecto).
4. Abre 5 productos al azar en **Inventario** y compáralos con la mercadería: precio, cantidad y proveedor. Si una cantidad no cuadra, se corrige en **Editar producto → Unidades que contaste** (queda como ajuste en la actividad).

## 4. El cuaderno de deudas

Para cada deuda del cuaderno: **Perfil → Datos → Cargar saldo anterior** (o la guía «Cargar un saldo anterior» del botón **?**).

- El contador «Saldos cargados: N · ₡X» del formulario sirve para ir marcando el cuaderno.
- Al terminar, los dos Administradores comparan **Por cobrar → Total por cobrar** con la suma del cuaderno. Deben ser iguales al colón.

## 5. El primer día real

1. Cada persona hace su primera venta sin ayuda. Anota cuánto tarda desde que abre la app hasta ver el número de venta: la meta es menos de 5 minutos (guion, parte A).
2. El **Vendedor** confirma que no ve costos ni ganancias en ningún lado (Inventario, Inicio, Perfil).
3. Al cerrar el día, **Inicio** debe cuadrar con lo vendido y cobrado en efectivo y SINPE.
4. Lo que salga mal o confunda se anota en el registro de hallazgos del guion.

## 6. Todos los días durante la beta

- Revisa los correos de GitHub (respaldo, salud) y de Sentry. Un correo de error es un hallazgo.
- Una vez por semana, confirma que la prueba de restauración del domingo quedó en verde.
- Al cumplir el primer mes con datos reales, pasa `inv-main` a Supabase Pro (US$25 al mes, ADR-017): en el plan gratuito una pausa dejaría la app sin servicio.

## 7. Arreglos durante la beta

- Solo entran a `main` **arreglos** de hallazgos. Las funcionalidades nuevas esperan al final de la beta: el puntaje del cliente, el modo sin conexión y cualquier idea nueva.
- Cada arreglo pasa por staging y sale como `v0.9.1-beta`, `v0.9.2-beta`… con tu aprobación (runbook `release.md`).
- Si algo sale muy mal tras un release, el runbook `rollback.md` dice cómo volver atrás.

## 8. Fin de la beta

Se cierra cuando se cumplen los criterios del plan (sección 8, Hito B):

- los 15 casos de uso pasan en la corrida nocturna;
- inventario real cargado y el cuaderno cuadrado;
- las 3 personas usaron la app un día real y el Vendedor no vio costos;
- primera venta en menos de 5 minutos;
- sin errores P1 y Sentry limpio 48 horas.

Entonces: revisión del DoD de la Etapa 4, actualización de `avance.md` y la decisión de llamar a la versión `v1.0.0`.

## Si alguien sale del negocio o pierde el celular

Runbook `crear-usuario.md`, «Desactivar a una persona»: se desactiva su perfil (nada se borra) y se cambia su contraseña. La sesión de ese celular deja de funcionar.
