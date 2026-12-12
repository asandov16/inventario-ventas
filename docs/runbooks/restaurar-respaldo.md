# Runbook — Respaldos de producción

Cada noche se guarda una copia completa de producción (`inv-main`), cifrada, en el repositorio **privado** `inventario-backups` (ADR-004, ADR-021). Cada domingo se prueba que la última copia se puede abrir y restaurar. Este runbook explica cómo dejarlo andando, qué hacer si falla y cómo restaurar.

| Qué                | Dónde                               | Cuándo                        |
| ------------------ | ----------------------------------- | ----------------------------- |
| `backup.yml`       | `inventario-backups`                | Cada noche, 2:00 Costa Rica   |
| `restore-test.yml` | `inventario-backups`                | Cada domingo, 4:00 Costa Rica |
| `health.yml`       | Este repositorio                    | Cada día, 7:00 Costa Rica     |
| Copias cifradas    | `inventario-backups` → **Releases** | Se guardan 30 días            |

**Qué guarda cada copia:** los datos del negocio y la lógica de la base:

- ventas, abonos, clientes, inventario y movimientos (esquemas `public` y `private`);
- las cuentas para entrar (`auth`);
- el historial de migraciones;
- los permisos y las reglas de acceso.

La copia se cifra con `age` antes de subirla: sin la llave privada no se puede leer.

> **Nunca** pegues en un chat, un PR o un archivo del repositorio la conexión a la base, la contraseña ni la llave privada. Los comandos de abajo las piden sin mostrarlas.

## Preparar (una vez)

Necesitas `gh` con sesión iniciada y `age` (`brew install age`).

### 1. El repositorio de respaldos

Si `inventario-backups` está vacío, créale el primer archivo (lo demás llega por PR):

```bash
gh api -X PUT repos/asandov16/inventario-backups/contents/README.md \
  -f message="chore: start the repository" \
  -f content="$(printf '# inventario-backups\n' | base64)"
```

### 2. Las llaves de `age`

```bash
umask 077
age-keygen -o ~/inv-respaldos-llave.txt
```

1. Abre `~/inv-respaldos-llave.txt` y copia **todo** su contenido en tu gestor de contraseñas, como nota segura llamada "Llave de respaldos de inventario". **Si se pierde, ninguna copia se puede abrir.**
2. Carga las dos llaves en el repositorio de respaldos:

   ```bash
   age-keygen -y ~/inv-respaldos-llave.txt | gh secret set BACKUP_AGE_RECIPIENT -R asandov16/inventario-backups
   gh secret set BACKUP_AGE_IDENTITY -R asandov16/inventario-backups < ~/inv-respaldos-llave.txt
   ```

3. Borra el archivo de la computadora: `rm ~/inv-respaldos-llave.txt`. La llave queda solo en tu gestor y en GitHub.

### 3. La conexión a producción

1. Supabase → proyecto **`inv-main`** → botón **Connect** → pestaña **Session pooler**. Copia la cadena de conexión (empieza con `postgresql://postgres.tkutayzwgalkavwwurvg:`, puerto `5432`) y reemplaza `[YOUR-PASSWORD]` por la contraseña de la base.
2. En la Terminal:

   ```bash
   gh secret set PROD_DB_URL -R asandov16/inventario-backups
   ```

   Pide el valor sin mostrarlo: pega la cadena y Enter.

### 4. Probar

```bash
gh workflow run backup -R asandov16/inventario-backups
```

Espera unos 3 minutos. En `inventario-backups` → **Releases** debe aparecer `Respaldo <fecha> UTC` con un archivo `.dump.age`. Después:

```bash
gh workflow run restore-test -R asandov16/inventario-backups
```

Debe terminar en verde con `Backup check OK: 5 rules hold`. Desde ahí corren solos. Para el DoD de la Etapa 4 hacen falta **7 noches seguidas en verde**.

## Si llega un correo de GitHub: "backup" o "restore-test" falló

| El paso que falló dice              | Qué hacer                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Secret … is missing`               | Falta un secreto: repite el paso 2 o 3 de "Preparar"                                                               |
| `Could not read the server version` | La conexión no sirve: contraseña cambiada, proyecto pausado (`proyecto-pausado.md`) o cadena mal copiada           |
| `The dump is too small`             | El respaldo salió casi vacío: no lo des por bueno. Corre el workflow de nuevo y, si se repite, avisa a Claude Code |
| `There is no backup yet`            | Todavía no hay copias: corre primero `backup`                                                                      |
| `pg_restore reported errors`        | La copia no se restaura limpia. La copia anterior sigue en Releases; avisa a Claude Code                           |
| `Backup check FAILED: …`            | Se restauró, pero rompe una regla del negocio (stock, abonos, folios o cuotas). Avisa a Claude Code con el texto   |

Si `health` falla, la app de producción no responde: revisa `proyecto-pausado.md`.

## Restaurar (emergencia)

Úsalo solo si producción se perdió o se dañó sin arreglo. Primero, **detén el uso de la app**: pide a la familia que no registre nada hasta que vuelva. Cada venta en papel se carga después.

### A. En un proyecto nuevo de Supabase (la forma normal)

1. **Proyecto nuevo:** Supabase → **New project**, en la misma región (ADR-016), con una contraseña nueva. Si el plan gratuito no deja crear otro, pausa `inv-staging` mientras tanto.
2. **La copia:** en `inventario-backups` → **Releases**, descarga la última `.dump.age` (o la de antes del daño) a una carpeta temporal.
3. **Descifrar:** copia la llave desde tu gestor a `~/llave.txt` y corre:

   ```bash
   umask 077
   age -d -i ~/llave.txt -o ~/respaldo.dump ~/Downloads/respaldo-<fecha>.dump.age
   rm ~/llave.txt
   ```

4. **Restaurar:** con Docker abierto, desde una copia local de `inventario-backups`:

   ```bash
   read -rs DB_URL   # pega la conexión (session pooler) del proyecto NUEVO y Enter
   bash scripts/restaurar.sh "$DB_URL" ~/respaldo.dump
   ```

   El script restaura, en orden:
   1. las extensiones;
   2. las cuentas para entrar;
   3. los datos, la lógica, los permisos y las reglas de acceso;
   4. el tiempo real.

   Se detiene en el primer error.

5. **Verificar:** `docker run --rm -i postgres:17 psql "$DB_URL" -q < scripts/verificar-respaldo.sql` debe decir `Backup check OK`.
6. **Apuntar la app al proyecto nuevo:**
   - actualiza en GitHub los secretos del Environment `production`: URL, clave pública, `SUPABASE_PROJECT_REF` y contraseña;
   - actualiza `PROD_DB_URL` en `inventario-backups` y las variables `PROD_SUPABASE_URL` y `PROD_SUPABASE_ANON_KEY`;
   - vuelve a publicar el último tag (`release.md`).
7. **Borrar** `~/respaldo.dump` y la carpeta temporal. Entra con una cuenta real y revisa ventas, saldos y stock con la familia.

### B. Solo para revisar una copia (sin tocar producción)

El workflow `restore-test` ya lo hace cada semana, en GitHub. No descargues copias descifradas a una computadora para "ver" datos.

## Cómo se probó

El 12 dic 2026, con la base local (datos ficticios) en el papel de producción:

- se respaldó con los mismos comandos;
- se cifró y descifró sin cambios;
- se restauró con `restaurar.sh` en un proyecto de Supabase nuevo, con el rol `postgres`, que es el que da un proyecto real.

Después de restaurar:

- las 5 reglas se cumplieron;
- los 112 permisos y reglas de acceso, y los 96 triggers e índices, quedaron idénticos al original;
- se entró con una cuenta y se leyeron las ventas por la API;
- sin sesión, la lectura se rechazó.
