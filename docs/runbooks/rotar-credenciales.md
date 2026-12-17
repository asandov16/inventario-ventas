# Cambiar una credencial (si se filtró o por precaución)

Una credencial filtrada está comprometida: **se cambia de inmediato**, aunque se borre el mensaje o el commit donde apareció. Este runbook dice dónde vive cada una, cómo se cambia y qué hay que actualizar después.

> Los comandos `gh secret set` piden el valor sin mostrarlo. Nunca pegues una credencial en el chat, en un archivo ni en un PR. Córrelos desde una terminal normal, en la carpeta del repositorio.

## Producción (`inv-main`)

| Credencial                                     | Dónde se cambia                                                                                                          | Qué actualizar después                                                                                                                                                                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contraseña de la base                          | Supabase → `inv-main` → Project Settings → Database → **Reset database password** (guárdala en tu gestor de contraseñas) | `gh secret set SUPABASE_DB_PASSWORD --env production` (solo la contraseña) y `gh secret set PROD_DB_URL -R asandov16/inventario-backups` (la conexión completa del _Session pooler_). Luego corre un respaldo a mano para comprobarla |
| Clave secreta (`sb_secret_…` / `service_role`) | Supabase → `inv-main` → Project Settings → API Keys → crea una nueva y revoca la vieja                                   | Nada: no se usa en ningún lado. Si apareció en el código, avisa: es un incidente                                                                                                                                                      |
| Clave pública (`sb_publishable_…`)             | Igual que la anterior. Es pública por diseño; se cambia solo si alguien abusa de ella                                    | `gh secret set VITE_SUPABASE_ANON_KEY --env production`, `gh variable set PROD_SUPABASE_ANON_KEY --body "<clave>"` y un release nuevo                                                                                                 |
| Contraseña de una persona                      | Supabase → `inv-main` → Authentication → Users → la persona → **Reset password** / cambiar contraseña                    | Se la entregas en persona; ella la cambia en Perfil                                                                                                                                                                                   |

## Staging (`inv-staging`)

| Credencial                            | Dónde se cambia                                        | Qué actualizar después                               |
| ------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------- |
| Contraseña de la base                 | Supabase → `inv-staging` → Project Settings → Database | `gh secret set SUPABASE_DB_PASSWORD --env staging`   |
| Clave pública                         | Supabase → `inv-staging` → API Keys                    | `gh secret set VITE_SUPABASE_ANON_KEY --env staging` |
| Contraseñas de los usuarios de prueba | Supabase → `inv-staging` → Authentication              | Ninguna (no se usan en el CI)                        |

## Cuentas y herramientas

| Credencial                                          | Dónde se cambia                                                                      | Qué actualizar después                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Token de Supabase (CI)                              | supabase.com → Account → Access Tokens → revoca y crea uno                           | `gh secret set SUPABASE_ACCESS_TOKEN`                                                |
| Token de Cloudflare                                 | Cloudflare → My Profile → API Tokens → **Roll**                                      | `gh secret set CLOUDFLARE_API_TOKEN`                                                 |
| Token de Sentry                                     | Sentry → Settings → Developer Settings → Organization Tokens → **Revoke** y crea uno | `gh secret set SENTRY_AUTH_TOKEN --env production`                                   |
| DSN de Sentry                                       | Es público. Si recibe basura: Sentry → Client Keys → crea otra y desactiva la vieja  | `gh variable set VITE_SENTRY_DSN --env production --body "<DSN>"` y un release nuevo |
| Contraseña de GitHub, Supabase, Cloudflare o Sentry | En cada servicio                                                                     | Revisa la verificación en dos pasos y cierra las sesiones abiertas                   |

## Llaves de los respaldos (`age`)

| Llave                            | Qué pasa si se filtra                              | Qué hacer                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pública (`BACKUP_AGE_RECIPIENT`) | Nada grave: solo sirve para cifrar                 | Puede quedarse                                                                                                                                                                                                                                                                                                                                             |
| Privada (`BACKUP_AGE_IDENTITY`)  | Quien la tenga y consiga un respaldo puede abrirlo | Crea un par nuevo (runbook `restaurar-respaldo.md`, «Preparar»), carga las dos con `gh secret set … -R asandov16/inventario-backups` y corre un respaldo y una prueba de restauración. **Guarda la llave vieja** en tu gestor de contraseñas: los respaldos anteriores solo se abren con ella. Luego cambia también la contraseña de la base, por si acaso |

## Después de cualquier cambio

1. Corre a mano lo que use la credencial: un respaldo, el `health`, o un release.
2. Confirma que quedó en verde.
3. Si la credencial se filtró en el repositorio (que es público), avisa: además de cambiarla, hay que revisar si alguien la usó.
