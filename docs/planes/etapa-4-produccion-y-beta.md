# Plan — Etapa 4: Producción y beta (F8 + F9)

> **17 dic 2026:** el Hito A está construido. Antes de la puerta de revisión y del Hito B va la **Etapa 6, Interfaz v2** ([plan](etapa-6-interfaz-v2.md)): la beta sale con la interfaz nueva.

## 1. Contexto

Las etapas 0 a 3 están cerradas: los 15 casos de uso funcionan en staging y se probaron en un celular. Hoy **nada llega a producción**:

- `inv-main` no tiene las migraciones (el keep-alive solo lo despierta).
- No hay respaldos: `inventario-backups` existe, privado y vacío.
- No hay forma de publicar una versión.

La Etapa 4 lleva la app a producción **en dos pasos con una puerta entre ellos**. La beta solo recibe lo que ya revisaste en staging.

## 2. Beta y producción: cómo se separan

**No hay un tercer ambiente.** Los ambientes son dos, y la beta es una fase de producción:

| Ambiente                                                     | Qué tiene                                  | Qué recibe                                                                                                    | Datos                                                                                                       |
| ------------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Staging** (`staging.inv-web-326.pages.dev`, `inv-staging`) | Lo último de `main`, después de cada merge | Todo PR que apruebes. Aquí **revisas** cada funcionalidad                                                     | Solo ficticios (teléfonos `1230-…`). Nunca datos reales: las vistas previas de los PRs también apuntan aquí |
| **Producción** (`inv-web-326.pages.dev`, `inv-main`)         | **Solo un tag** que tú eliges              | Nada sin tu aprobación: cada publicación espera tu clic en el Environment `production` (ya tiene 2 revisores) | Reales: clientes, deudas, costos                                                                            |

**La beta** es la primera versión en producción que usan las 3 personas reales del negocio con datos reales, durante unas semanas, antes de llamarla v1.0. Para que no entre nada sin revisar:

1. **Hito A, "Lista para producción"** (PRs 1 a 6): todo se construye y se revisa en staging. Producción solo recibe el tag de prueba `v0.1.0`: crea las tablas y prueba el camino de publicación, **pero no tiene usuarios, así que nadie puede entrar**.
2. **Puerta de revisión:**
   - recorres staging con el guion de la beta (los 15 casos de uso, la ficha del cliente y los arreglos);
   - lo que salga se corrige y se vuelve a revisar;
   - cuando das el visto bueno, ese commit exacto se etiqueta `v0.9.0-beta`.
3. **Hito B, "Beta en producción"** (PR 7 y el tag):
   - se publica `v0.9.0-beta` con tu aprobación;
   - se crean los usuarios reales y se cargan productos y deudas;
   - empieza la beta.
4. **Congelamiento durante la beta:** a `main` solo entran **arreglos**. Cada arreglo pasa por staging y sale como `v0.9.1-beta`, `v0.9.2-beta`… con tu aprobación. Las funcionalidades nuevas esperan al final de la beta:
   - el puntaje del cliente;
   - el modo sin conexión (F10);
   - cualquier idea nueva.

   Con un solo equipo, congelar `main` es más simple y seguro que mantener ramas de release.

## 3. Decisiones de este plan

| #   | Decisión                                                                                                                                                                                                                                                                                                                              | Por qué                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | **El E2E completo sigue contra Supabase local en el runner** (ADR-039), cada noche en Chromium y WebKit. Staging y producción reciben un **smoke de solo lectura** después de cada despliegue. Nuevo **ADR-043**, que reemplaza ADR-024 y ajusta F8-T02/T04 y el primer criterio de la beta ("en staging" → "en la corrida nocturna") | Probar contra staging exige usuarios E2E con contraseñas en GitHub y un script de limpieza que desactiva triggers. La corrida local usa las mismas migraciones y ya es estable |
| D2  | **Producción en `inv-web-326.pages.dev`**, sin dominio propio en la beta                                                                                                                                                                                                                                                              | Costo cero; un dominio se agrega después sin cambiar la app                                                                                                                    |
| D3  | **Ficha del cliente antes de la beta, solo con hechos.** El puntaje y las tendencias van después de la beta, con datos reales y solo para Administradores (Ley 8968)                                                                                                                                                                  | Editar un cliente necesita un lugar en la app; un puntaje sobre datos de prueba no dice nada                                                                                   |
| D4  | **Editar un cliente queda en la actividad** (`customer_updated`, qué campo cambió, sin el teléfono viejo en el texto)                                                                                                                                                                                                                 | El teléfono decide a quién le llega el WhatsApp                                                                                                                                |
| D5  | **Respaldos primero**                                                                                                                                                                                                                                                                                                                 | El DoD de F8 pide 7 noches seguidas antes de cargar datos reales                                                                                                               |
| D6  | **Sentry con `VITE_SENTRY_DSN`**, agregado a los valores públicos de `CLAUDE.md` (el DSN es público por diseño); el token de _source maps_ va solo en el Environment `production`                                                                                                                                                     | ADR-014 y la regla del repo público                                                                                                                                            |
| D7  | **Congelamiento de `main` durante la beta** (sección 2), escrito en `CLAUDE.md` mientras dure                                                                                                                                                                                                                                         | Garantiza que producción solo reciba lo revisado                                                                                                                               |

## 4. Entregas

**Hito A — Lista para producción**

| PR  | Contenido                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Tareas                                         | Rama                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| 1   | **Respaldos y salud.** En `inventario-backups` (privado, ADR-021): `backup.yml` cada noche a las 2:00 CR (`pg_dump` con la versión del servidor → `age` → _release asset_ → borra los de más de 30 días) y `restore-test.yml` semanal (`pg_restore` en el runner + `verificar-respaldo.sql`: conteos, stock = Σ movimientos, Σ pagos ≤ total, folios sin huecos). En este repo: `health.yml` diario y el runbook `restaurar-respaldo.md`                                                                                                                                         | F8-T05, T06, T08                               | `feat/stage-4-backups`                                  |
| 2   | **Publicar con un tag.** `release.yml` (`v*.*.*`): E2E completo → tu aprobación → `supabase db push` a `inv-main` → build de producción → Pages `production` → smoke de solo lectura. Smoke de solo lectura tras cada despliegue a staging. `_headers` (CSP, caché). ADR-043. Runbooks `release.md` y `rollback.md`                                                                                                                                                                                                                                                              | F8-T01–T04, T10, T11                           | `feat/stage-4-release`                                  |
| —   | **Tag `v0.1.0`**: crea el esquema en `inv-main` y prueba el camino completo. Después se corre `bootstrap/prod.sql`. **Sin usuarios: nadie puede entrar**                                                                                                                                                                                                                                                                                                                                                                                                                         | DoD F8                                         | —                                                       |
| 3   | **Sentry** solo en producción; `beforeSend` borra nombres, teléfonos, montos y correos (con pruebas); _source maps_ subidos en el release y nunca servidos                                                                                                                                                                                                                                                                                                                                                                                                                       | F8-T09, parte de F9-T06                        | `feat/stage-4-sentry`                                   |
| 4   | **Arreglos de la prueba en el celular:** **Cuota** / **Todo** se ven elegidos; campos de fecha alineados en Android e iPhone; **Editar cliente** desde la venta y la cuenta, con `update_customer`, aviso de teléfono repetido y `customer_updated` en la actividad                                                                                                                                                                                                                                                                                                              | Pendientes de `avance.md`                      | `fix/stage-4-phone-test`                                |
| 5   | **Ficha del cliente** (`?cliente=<id>`): se abre al tocar el nombre en una venta, en una cuenta o en la lista. Muestra:<br>• teléfono con **Editar** y saldo;<br>• compras y total, contado / a pagos;<br>• sus 3 productos más comprados y las últimas compras;<br>• "Pagó a tiempo 5 de 6 cuotas".<br>**Historial** gana **Ventas \| Clientes**: lista con búsqueda, por última compra. `get_customer_detail` y `v_customers_list` con pgTAP. El Vendedor la ve sin costos                                                                                                     | RF-CLI-01/02                                   | `feat/stage-4-customer-record`                          |
| 6   | **Endurecimiento:**<br>• revisión contra RF-UX-01 a 14 y la tabla 4.1;<br>• Lighthouse móvil ≥ 90 y JS < 250 KB;<br>• Advisors de Supabase sin alertas;<br>• CI verifica que el bundle solo trae la clave pública;<br>• aviso de uso de datos en Perfil (Ley 8968)                                                                                                                                                                                                                                                                                                               | F9-T03–T06                                     | `chore/stage-4-hardening`                               |
| 6b  | **Proveedores y carga del inventario real** (pedido del 16 dic):<br>• tabla `suppliers` y campo **Proveedor** en cada producto, elegido de una lista en Perfil → Negocio; las categorías siguen siendo las líneas;<br>• script `scripts/importar-productos.ts` que carga un CSV con las mismas RPC de la app (prueba en seco, sin duplicar si se repite).<br>El CSV adaptado vive solo en la computadora del dueño, nunca en el repositorio                                                                                                                                      | F9-T01                                         | `feat/stage-4-suppliers`, `feat/stage-4-product-import` |
| 6c  | **Guías rápidas** (pedido del 16 dic): un recorrido de bienvenida que se ofrece una vez por celular, y "¿Cómo se hace?" en el botón **?** de arriba, con guías paso a paso que señalan los botones reales (vender de contado y a pagos, abono y recordatorio, ficha del cliente, corregir un cliente, ingresar stock, anular una venta, cargar un saldo anterior). Cada persona ve solo las guías de lo que puede hacer. Hechas en la app, sin servicios de terceros como Pendo: sin costo, sin enviar datos de uso afuera (Ley 8968) y compatibles con la política de seguridad | Apoya F9-T08 (primera venta en menos de 5 min) | `feat/stage-4-guides`                                   |

**Puerta de revisión:** tu recorrido de staging con el guion. Cuando apruebas, el commit revisado se etiqueta `v0.9.0-beta`.

**Hito B — Beta en producción**

| PR  | Contenido                                                                                                                                                                              | Tareas                | Rama                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------- |
| 7   | Runbook `lanzamiento-beta.md` (sección 5, paso a paso) y guion de la prueba con la familia (15 casos, primera venta en menos de 5 min). Script CSV de productos solo si son más de ~40 | F9-T01, T02, T07, T08 | `docs/stage-4-launch` |
| —   | **`v0.9.0-beta` a producción** con tu aprobación; usuarios, productos y cuaderno; día real de ventas; los arreglos como `v0.9.x-beta`                                                  | F9-T09                | —                     |

## 5. Producción: usuarios, credenciales y datos

**Personas y accesos**

- **3 cuentas reales** (ADR-018): 2 Administradores y 1 Vendedor.
  - Las creas tú en Supabase → `inv-main` → Authentication, con `private.link_user` (runbook `crear-usuario.md`).
  - Cada persona tiene su propio correo; nadie comparte cuenta, para que la actividad diga quién hizo qué.
- **Contraseñas:** tú pones una temporal, la entregas en persona (nunca por chat ni WhatsApp) y cada quien la cambia en Perfil al entrar. Mínimo 10 caracteres.
- **El registro público queda cerrado** en `inv-main`: solo existen las cuentas que tú creas. Los usuarios de prueba (`@test.local`) nunca existen en producción (ADR-033).
- **Olvido de contraseña:** en la beta no hay correo de recuperación; tú la restableces desde el panel (runbook).
- **Si alguien sale del negocio o pierde el celular:** se desactiva su perfil (`active = false`, nada se borra) y se cambia su contraseña. La sesión del celular perdido deja de funcionar.
- **El Vendedor nunca ve costos ni ganancias:** lo comprueba la base y se revisa con la cuenta real el primer día.

**Credenciales del sistema**

| Credencial                                                                  | Dónde vive                                          | Quién la ve                                           |
| --------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------- |
| URL y clave pública de Supabase, DSN de Sentry                              | En la app (públicas por diseño)                     | Cualquiera; la seguridad la dan RLS y los permisos    |
| Contraseña de la base de `inv-main` (`SUPABASE_DB_PASSWORD`, `PROD_DB_URL`) | Environment `production` y `inventario-backups`     | Solo los workflows. Nunca en un archivo ni en el chat |
| Llave privada de `age` (para abrir respaldos)                               | `inventario-backups` y **tu gestor de contraseñas** | Tú. Si se pierde, los respaldos no se pueden abrir    |
| Token de Sentry, token de Cloudflare, token de Supabase                     | Secretos de GitHub                                  | Solo los workflows                                    |
| Clave `service_role`                                                        | Solo en el panel de Supabase                        | Nunca sale de ahí (CLAUDE.md)                         |

- **Tus cuentas** de GitHub, Supabase, Cloudflare y Sentry con verificación en dos pasos y los códigos de recuperación guardados. Hoy son la puerta a todo.
- **Si una credencial se filtra:** se rota de inmediato. El runbook `rotar-credenciales.md` (PR 7) dice dónde se cambia cada una.

**Datos reales**

- Viven solo en `inv-main` y en los respaldos cifrados. Nunca en staging, en el repo, en un PR ni en un chat.
- Nadie descarga copias de la base a una computadora. El respaldo en Excel de Perfil es para el negocio y trae el aviso de privacidad.
- Aviso de uso de datos en Perfil y consentimiento de WhatsApp de cada cliente (Ley 8968, PR 6).
- **Monitoreo:**
  - `health.yml` y los respaldos te avisan por correo si fallan;
  - Sentry te avisa de errores nuevos;
  - durante la beta, revisar esos correos cada día.
- **Plan de Supabase:** pasar `inv-main` a Pro (US$25 al mes) al cumplir el primer mes con datos reales (ADR-017). En el plan gratuito, una pausa por inactividad dejaría la app sin servicio.

## 6. Lo que haces tú (y cuándo)

| Cuándo                      | Qué                                                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ya                          | Correr `staging-fictional-phones.sql` en **inv-staging** (runbook `staging.md`)                                                                                                                                          |
| Pendiente (venció el 2 dic) | Cambiar OrbStack por Docker Desktop (solo afecta el trabajo local)                                                                                                                                                       |
| Ya                          | Revisar y aprobar los PRs de Dependabot abiertos (#39, #41–#44) cuando estén en verde                                                                                                                                    |
| PR 1                        | Crear las llaves de `age` (la privada a tu gestor de contraseñas) y cargar `PROD_DB_URL`, `BACKUP_AGE_RECIPIENT` y la llave privada en `inventario-backups` con `! gh secret set …`: los valores nunca pasan por el chat |
| PR 2 / `v0.1.0`             | Aprobar la publicación; correr `bootstrap/prod.sql` en **inv-main**                                                                                                                                                      |
| PR 3                        | Crear la cuenta gratuita de Sentry y cargar el DSN y el token                                                                                                                                                            |
| Ahora                       | Activar la verificación en dos pasos en GitHub, Supabase, Cloudflare (y Sentry al crearla)                                                                                                                               |
| Puerta                      | Recorrer staging con el guion y dar el visto bueno                                                                                                                                                                       |
| Hito B                      | Aprobar `v0.9.0-beta`; nombre real del negocio desde Perfil; las 3 cuentas; productos y cuaderno; el día real de ventas                                                                                                  |

**Para el PR 7, sin prisa:** ¿cuántos productos tiene el negocio, más o menos? Si son muchos, conviene el script CSV.

## 7. Pruebas

| Tipo       | Qué cubre                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| pgTAP      | `get_customer_detail` y `v_customers_list` (quién sí y quién no, otro negocio, sin costos para el Vendedor); `customer_updated`   |
| Vitest     | Chip elegido según el monto; resumen de la ficha; `beforeSend` de Sentry                                                          |
| E2E        | Editar cliente y teléfono repetido; ficha desde la venta y desde la lista; fechas a 360 px; corrida nocturna en Chromium y WebKit |
| Respaldo   | `restore-test.yml` sobre el respaldo real                                                                                         |
| Producción | Smoke de solo lectura en cada release: la app carga, `ping()`, manifest y cabeceras de seguridad                                  |

## 8. DoD de la Etapa 4

- **Hito A:**
  - 7 respaldos seguidos y 1 restauración en verde;
  - `v0.1.0` publicado sin pasos manuales salvo la aprobación;
  - `health.yml` y Sentry activos;
  - PRs 3 a 6 revisados en staging;
  - tu visto bueno en la puerta.
- **Hito B (criterios de la beta, con D1):**
  - los 15 casos de uso pasan en la corrida nocturna;
  - producción con inventario real y el cuaderno cuadrado;
  - las 3 personas usaron la app un día real, y el Vendedor no vio costos;
  - primera venta en menos de 5 min;
  - sin errores P1 y Sentry limpio 48 h.
- **Al cierre:**
  - revisión del DoD;
  - avance y «Punto actual» actualizados;
  - la presentación solo si la pides.

## 9. Riesgos

| Riesgo                                           | Mitigación                                                                               |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Algo sin revisar llega a producción              | Solo tags aprobados por ti; congelamiento de `main` durante la beta (D7)                 |
| `pg_dump` con versión distinta a la del servidor | Imagen `postgres:<versión del servidor>` leída en cada corrida                           |
| Un respaldo que nadie puede abrir                | Restauración semanal; llave privada también en tu gestor                                 |
| La primera migración a producción falla a medias | Se prueba antes en una base local vacía; cada migración en su transacción; `rollback.md` |
| Sentry captura datos personales                  | `beforeSend` con pruebas; se revisa un error real antes de la beta                       |
| Pausa del plan gratuito                          | Keep-alive, `health.yml` y Pro al primer mes (ADR-017)                                   |

## 10. Verificación

- **Cada PR:**
  - `pnpm check`, `pnpm build`, `pnpm db:reset && pnpm test:e2e`;
  - `pnpm db:test` y `pnpm gen:types` si toca SQL;
  - CI en verde y vista previa en el celular.
- **PR 1:** `backup.yml` y `restore-test.yml` a mano; el archivo cifrado en Releases.
- **`v0.1.0`:** release completo con aprobación; producción carga y pide entrar, pero no hay cuentas.
- **Puerta y beta:** tu recorrido de staging, las 7 noches en verde y la prueba con la familia.
