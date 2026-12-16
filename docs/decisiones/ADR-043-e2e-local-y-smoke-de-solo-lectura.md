# ADR-043 — E2E completo en local; staging y producción solo con smoke de solo lectura

- **Estado:** Aceptada (reemplaza ADR-024)
- **Fecha:** 2026-12-15
- **Origen:** Plan de la Etapa 4 (D1)

## Contexto

ADR-024 preveía correr el E2E completo contra staging, con un negocio dedicado y un script que desactiva triggers para limpiar lo que dejan las pruebas. Eso exige:

- cuentas de prueba con contraseña guardada en GitHub;
- un segundo negocio en staging;
- un script de limpieza con permisos especiales;
- pruebas que dependen de lo que dejó la corrida anterior.

Mientras tanto, desde la Etapa 2 (ADR-039) el E2E corre contra Supabase local en el runner. Usa las mismas migraciones que staging y producción, empieza siempre de una base limpia y la corrida nocturna en Chromium y WebKit lleva semanas en verde.

## Decisión

- **El E2E completo corre solo contra Supabase local:** en cada PR (Chromium), cada noche (Chromium y WebKit) y antes de cada publicación a producción.
- **Staging y producción reciben un smoke de solo lectura** (`scripts/smoke.sh`) después de cada despliegue:
  - la app carga y es la versión recién publicada;
  - el manifest responde;
  - las cabeceras de seguridad están, con la URL de Supabase correcta;
  - `ping()` responde.

  No entra con ninguna cuenta y no escribe nada.

- **No existe** un negocio de pruebas en staging ni un script que desactive triggers. ADR-024 queda reemplazada.
- **Primer criterio de la beta:** "Los 15 casos de uso pasan en el e2e completo en staging" pasa a ser "Los 15 casos de uso pasan en la corrida nocturna".

## Consecuencias

- Ninguna contraseña de prueba vive en GitHub, y staging solo tiene los datos ficticios que carga una persona.
- La regla "nada se borra" no tiene excepciones en ningún ambiente.
- Lo que solo falla con la red o la configuración real de Supabase lo detectan el smoke, la vista previa de cada PR y la prueba en el celular. No lo detecta el E2E.
