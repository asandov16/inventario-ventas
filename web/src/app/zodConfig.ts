import { z } from 'zod';

// Imported first by main.tsx, before any schema is created. The Content-Security-Policy
// forbids eval (F8-T10); without this, Zod probes `new Function` to compile schemas,
// which the browser reports as a violation.
z.config({ jitless: true });
