# Runbook — Volver a la versión anterior

Úsalo cuando una versión recién publicada en producción no funciona bien y no puede esperar un arreglo.

## La app (Cloudflare Pages): un minuto

Cada publicación queda guardada en Cloudflare, así que volver atrás no requiere construir nada.

1. Cloudflare → **Workers & Pages** → proyecto **`inv-web`** → **Deployments**.
2. En la lista de **Production**, busca la publicación anterior a la que falló. Cada una muestra su commit.
3. Menú **⋯** → **Rollback to this deployment** → confirma.
4. Abre `https://inv-web-326.pages.dev` y revisa que funcione. En los celulares, la app ofrece la versión "nueva", que en realidad es la anterior.

Después, arregla el problema con un PR normal y publica un número nuevo (`release.md`). **No reutilices** el número de la versión que falló.

## La base de datos: nunca hacia atrás

Las migraciones solo avanzan (CLAUDE.md, regla 4). Una migración no se "deshace" en producción:

- **Si la versión anterior de la app funciona con la base nueva** (lo normal: casi todas las migraciones agregan, no quitan), basta con volver la app atrás como arriba.
- **Si la migración dañó algo,** se corrige con una **migración nueva** que repara el problema, por PR, revisada en staging y publicada con un número nuevo.
- **Solo si se perdieron datos** y no hay arreglo posible, se restaura un respaldo (`restaurar-respaldo.md`, sección "Restaurar"). Es el último recurso: se pierde lo que se registró después de esa copia.

## Avisar a la familia

Mientras se resuelve, pide que **no registren nada** si la app muestra errores al guardar. Lo que vendan en ese rato se anota en papel y se carga después (con **Cargar saldo anterior** si fue a pagos).
