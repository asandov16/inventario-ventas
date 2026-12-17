# Avisos de errores con Sentry

Sentry avisa por correo cuando la app de producción tiene un error que nadie esperaba. Solo se activa en producción y solo manda errores de programación: los avisos de reglas del negocio, la falta de internet o una sesión vencida no se mandan, porque la app ya los explica en pantalla.

> Antes de salir del celular, cada reporte se limpia: teléfonos, correos, montos, claves y lo escrito en los buscadores se borran, y no se mandan encabezados, cookies ni datos de la persona (Ley 8968). Aun así, nunca escribas nombres ni teléfonos de clientes en los comentarios de Sentry.

## Preparar (una sola vez, unos 15 minutos)

### 1. Cuenta y proyecto

1. Crea una cuenta gratuita en sentry.io (plan Developer) y activa la verificación en dos pasos.
2. Crea un proyecto:
   - **Platform:** React;
   - **Name:** un nombre genérico, por ejemplo `inventario-web` (nunca el nombre real del negocio);
   - **Alert frequency:** «Alert me on every new issue».
3. En **Settings → Security & Privacy** de la organización, activa:
   - **Data Scrubber**;
   - **Use Default Scrubbers**;
   - **Prevent Storing of IP Addresses**.

### 2. Cargar los datos en GitHub

Desde una terminal, en la carpeta del repositorio. El DSN, la organización y el proyecto son públicos; el token es secreto y el comando lo pide sin mostrarlo.

| Dato                       | Dónde está en Sentry                                                       | Comando                                                           |
| -------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| DSN                        | Project Settings → Client Keys (DSN)                                       | `gh variable set VITE_SENTRY_DSN --env production --body "<DSN>"` |
| Organización               | Settings → Organization Settings → **Organization Slug**                   | `gh variable set SENTRY_ORG --env production --body "<slug>"`     |
| Proyecto                   | Project Settings → General → **Name** (el _slug_)                          | `gh variable set SENTRY_PROJECT --env production --body "<slug>"` |
| Token para subir los mapas | Settings → Developer Settings → **Organization Tokens** → Create New Token | `gh secret set SENTRY_AUTH_TOKEN --env production`                |

Nunca pegues el token en el chat, en un archivo ni en un PR.

### 3. Activarlo

Los datos entran con la siguiente publicación (runbook `release.md`). En ese release:

- el paso **Upload source maps to Sentry** sube los mapas con el nombre de la versión (por ejemplo `v0.9.0-beta`);
- el paso **Do not publish source maps** los borra antes de publicar: nunca se sirven.

### 4. Probar que llega

1. Abre `https://inv-web-326.pages.dev` en una **ventana privada** de la computadora (así carga la versión nueva y no una guardada) y espera unos 10 segundos. No hace falta entrar: Sentry arranca también en la pantalla de entrada.
2. Abre la consola del navegador (F12 → Console) y escribe:

   ```js
   setTimeout(() => {
     throw new Error('Prueba de Sentry');
   });
   ```

3. En unos segundos debe aparecer «Prueba de Sentry» en **Issues**, con la versión publicada. Revisa que no traiga nombres ni teléfonos. Luego márcalo como **Resolved**.

## Durante la beta

- Revisa cada día los correos de Sentry.
- Un error nuevo se anota en GitHub como _issue_, sin datos de clientes, y se arregla como `v0.9.x-beta`.
- Criterio de la beta: 48 horas sin errores nuevos.

## Si el token se filtra

Bórralo en Sentry (Organization Tokens → Revoke), crea uno nuevo y vuelve a correr `gh secret set SENTRY_AUTH_TOKEN --env production`.
