# Runbook — Publicar una versión en producción

Producción (`https://inv-web-326.pages.dev`, base `inv-main`) **solo** recibe una versión cuando tú la apruebas (ADR-043, plan de la Etapa 4). Staging recibe cada merge a `main`; producción, solo un **tag** que tú creas y luego apruebas.

| Paso            | Quién  | Qué pasa                                                                                                                                                                               |
| --------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Crear el tag | Tú     | `v0.1.0`, `v0.9.0-beta`… sobre un commit que **ya está en `main`** y que revisaste en staging                                                                                          |
| 2. Verificar    | GitHub | El workflow `release`:<br>• comprueba que el commit está en `main`;<br>• corre `pnpm check` y el E2E completo contra una base local                                                    |
| 3. Aprobar      | Tú     | GitHub te pide aprobar el despliegue en el Environment `production`                                                                                                                    |
| 4. Publicar     | GitHub | Aplica las migraciones nuevas a `inv-main`, construye con los valores de producción y publica en Cloudflare Pages                                                                      |
| 5. Smoke        | GitHub | Comprueba, sin entrar con ninguna cuenta y sin escribir nada:<br>• que se sirve la versión nueva;<br>• que responden el manifest y `ping()`;<br>• que están las cabeceras de seguridad |

## Preparar (una vez)

1. **Dirección del pooler de producción.** Supabase → **`inv-main`** → **Connect** → **Session pooler**. Copia solo el host, lo que va entre `@` y `:5432` (por ejemplo `aws-0-us-east-1.pooler.supabase.com`). Después:

   ```bash
   gh variable set SUPABASE_POOLER_HOST --env production --body "<el host>"
   ```

   Es un nombre de servidor, no un secreto.

2. Los secretos del Environment `production` ya existen (Etapa 0): `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Si cambias la contraseña de la base, actualiza `SUPABASE_DB_PASSWORD` aquí y `PROD_DB_URL` en `inventario-backups`.

## Publicar

1. Revisa en staging (`https://staging.inv-web-326.pages.dev`) lo que va a salir.
2. Elige el número:

   | Tipo                             | Número                        |
   | -------------------------------- | ----------------------------- |
   | Prueba del camino de publicación | `v0.1.0`                      |
   | Beta                             | `v0.9.0-beta`                 |
   | Arreglos durante la beta         | `v0.9.1-beta`, `v0.9.2-beta`… |
   | Después                          | `v1.0.0`                      |

3. Desde la carpeta del proyecto, con `main` al día:

   ```bash
   git checkout main && git pull
   git tag -a v0.1.0 -m "v0.1.0"
   git push origin v0.1.0
   ```

4. GitHub → **Actions** → workflow **release**. Cuando termine la verificación (unos 10 minutos), aparece **Review deployments**: marca `production` y **Approve and deploy**.
5. Espera el final en verde. El resumen dice `Published v0.1.0 at https://inv-web-326.pages.dev`.
6. Abre producción en el celular. La app pregunta si quieres la versión nueva: acepta.

**Si el tag apunta a un commit que no está en `main`, el workflow se detiene en el primer paso.** Así nada sin revisar llega a producción.

## Primera publicación (`v0.1.0`): crear el negocio

La primera publicación crea las tablas en `inv-main`, pero el negocio todavía no existe. Después del release en verde:

1. Supabase → **`inv-main`** → SQL Editor → nueva consulta. Pega y ejecuta `supabase/bootstrap/prod.sql`: crea el negocio con sus roles, categorías y métodos de pago. Solo se puede correr una vez.
2. Supabase → `inv-main` → **Authentication** → **Sign In / Providers**: desactiva **Allow new users to sign up**. En producción solo existen las cuentas que tú creas (`crear-usuario.md`).
3. **No crees usuarios todavía.** Las cuentas reales se crean al empezar la beta (Hito B). Hasta entonces, nadie puede entrar a producción.
4. Desde ese día, la prueba semanal de `inventario-backups` revisa las reglas del negocio sobre una copia real.

## Si algo falla

| Paso que falló                       | Qué significa                                        | Qué hacer                                                                                                                                          |
| ------------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `The tag points to a commit on main` | Etiquetaste un commit que no está en `main`          | Borra el tag (`git push origin :refs/tags/vX.Y.Z` y `git tag -d vX.Y.Z`) y etiqueta un commit de `main`                                            |
| `pnpm check` o `Full E2E`            | La versión no pasa sus pruebas                       | No se publicó nada. Corrige con un PR, haz merge y usa un número nuevo                                                                             |
| `Apply new migrations to inv-main`   | La base de producción rechazó una migración          | Nada se publicó en la app. Cada migración corre en su transacción, así que la que falló no quedó a medias. Avisa a Claude Code antes de reintentar |
| `SUPABASE_POOLER_HOST is not set`    | Falta el paso 1 de "Preparar"                        | Configúralo y vuelve a correr el job (**Re-run failed jobs**)                                                                                      |
| `Publish to production`              | Cloudflare no aceptó la publicación                  | Vuelve a correr el job. Las migraciones ya aplicadas no se repiten                                                                                 |
| `Read-only smoke test`               | Producción no sirve la versión nueva o le falta algo | Mira el mensaje. Si la app quedó mal, sigue `rollback.md`                                                                                          |
