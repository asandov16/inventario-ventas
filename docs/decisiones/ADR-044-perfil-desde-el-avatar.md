# ADR-044 — Perfil se abre desde el avatar; la barra queda con cinco secciones

- **Estado:** Aceptada (17 dic 2026)
- **Fecha:** 2026-12-17
- **Origen:** Plan de la Etapa 6 (Interfaz v2)

## Contexto

Perfil es la sexta sección de la barra. Es lo que menos se usa en el día a día y ocupa un lugar al mismo nivel que Vender o Por cobrar. Con seis pestañas, los nombres quedan apretados en celulares angostos.

## Decisión

- La barra tiene **cinco secciones**: Inicio, Vender, Historial, Por cobrar e Inventario.
- El avatar del encabezado abre **Perfil como hoja** (`?perfil=1`, con `useUrlSheet` según ADR-037). Dentro, cada opción (Lo que puedo hacer, Cambiar contraseña, Guías, Negocio, Datos, Usuarios) abre su propia hoja.
- La ruta `/perfil` se mantiene por compatibilidad: abre Inicio con la hoja de Perfil.
- Modifica §4 y RF-UX-01/02 de los requerimientos funcionales.

## Consecuencias

- El `Track` tiene cinco paneles y el contador rojo sigue en Por cobrar e Inventario.
- Cambian las pruebas E2E de `shell` y `profile`.
- Atrás cierra Perfil, igual que cualquier hoja.
