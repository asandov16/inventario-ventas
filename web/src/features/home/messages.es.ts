// Spanish copy for Inicio, the dashboard (CU-12, CU-13, ADR-046, prototype v3).
export const HOME_MESSAGES = {
  title: 'Inicio',
  greeting: {
    morning: (name: string) => `Buenos días, ${name}`,
    afternoon: (name: string) => `Buenas tardes, ${name}`,
    evening: (name: string) => `Buenas noches, ${name}`,
  },
  periodLabel: 'Periodo',
  periods: { 1: 'Hoy', 7: '7 días', 30: '30 días' },
  loading: 'Calculando…',

  // Main card (RF-DSH-03)
  soldLabel: { 1: 'Vendido · hoy', 7: 'Vendido · últimos 7 días', 30: 'Vendido · últimos 30 días' },
  previousName: { 1: 'ayer a esta hora', 7: 'los 7 días anteriores', 30: 'los 30 días anteriores' },
  change: (pct: number) => `${pct >= 0 ? '▲' : '▼'} ${String(Math.abs(pct))} %`,
  versus: (previous: string, sales: string) => `vs. ${previous} · ${sales}`,
  nothingToCompare: (sales: string, previous: string) =>
    `${sales} · sin ventas ${previous} para comparar`,
  salesCount: (count: number) => `${String(count)} ${count === 1 ? 'venta' : 'ventas'}`,
  trendLabel: { 1: 'Ventas por hora de hoy', 7: 'Ventas por día', 30: 'Ventas por día' },

  // Tiles (RF-DSH-04)
  collected: 'Cobrado',
  paymentsCount: (count: number) =>
    `${String(count)} ${count === 1 ? 'pago recibido' : 'pagos recibidos'}`,
  profit: 'Ganancia',
  margin: (pct: number) => `${String(pct)} % de margen`,
  average: 'Venta promedio',
  averageHint: 'por venta',

  // Necesita atención (RF-DSH-05)
  attentionTitle: 'Necesita atención',
  attentionCount: (count: number) => `${String(count)} ${count === 1 ? 'aviso' : 'avisos'}`,
  attentionAll: (count: number) => `Ver las ${String(count)}`,
  attentionLess: 'Ver menos',
  allGood: '✅ Todo en orden',
  allGoodBody: 'No hay cuentas vencidas ni productos por reponer.',
  urgent: 'Urgente',

  // Charts (RF-DSH-06, 07, 10)
  emptyTitle: 'No hay ventas en este periodo',
  emptyBody: 'Cuando registres ventas, aquí verás cómo pagan y qué se vende más.',
  mixTitle: '¿Cómo pagan?',
  mixCenter: (count: number) => (count === 1 ? 'venta' : 'ventas'),
  mixDescription: (cashPct: number, installmentsPct: number) =>
    `De contado ${String(cashPct)} %, a pagos ${String(installmentsPct)} %`,
  cash: 'De contado',
  installments: 'A pagos',
  byCategoryTitle: 'Por categoría',
  units: (count: number) => `${String(count)} ${count === 1 ? 'unidad' : 'unidades'}`,
  topTitle: 'Lo que más se vende',
  topQty: (qty: number) => `${String(qty)} ${qty === 1 ? 'vendido' : 'vendidos'}`,

  // Lo último que pasó (RF-DSH-08)
  latestTitle: 'Lo último que pasó',
  justSaved: 'Nuevo',

  // Actividad (F7-T02)
  activityEmptyTitle: 'Sin actividad todavía',
  activityEmptyBody: 'Las ventas, abonos y movimientos de inventario aparecerán aquí.',
  activityLoading: 'Cargando actividad…',
  activityMeta: (when: string, actor: string | null) => (actor ? `${when} · ${actor}` : when),
  activity: {
    sale: (folio: string, customer: string) => `Venta #${folio} a ${customer}`,
    legacy_balance: (customer: string) => `Saldo anterior de ${customer}`,
    payment: (customer: string, folio: string) => `Abono de ${customer} · venta #${folio}`,
    void: (folio: string, reason: string | null) =>
      reason ? `Venta #${folio} anulada (${reason})` : `Venta #${folio} anulada`,
    restock: (qty: string, product: string) => `Ingreso de ${qty} × ${product}`,
    adjustment: (product: string, reason: string | null) =>
      reason ? `${product}: ${reason}` : `Ajuste de conteo: ${product}`,
    product_created: (product: string, code: string) => `Nuevo producto: ${product} (${code})`,
    customer_created: (customer: string) => `Cliente nuevo: ${customer}`,
    reminder: (customer: string, folio: string) =>
      `Recordatorio enviado a ${customer} · venta #${folio}`,
    customer_updated: (customer: string, fields: string[]) =>
      fields.length > 0
        ? `Datos de ${customer} corregidos: ${fields.join(', ')}`
        : `Datos de ${customer} corregidos`,
  },
  customerFields: { name: 'nombre', phone: 'teléfono', whatsapp: 'WhatsApp' } as Record<
    string,
    string
  >,

  // Avisos (v_alerts, RF-DSH-05)
  alert: {
    overdue_installment: (customer: string, amount: string) =>
      `${customer} tiene ${amount} vencido`,
    overdue_installmentDetail: (folio: string, date: string) =>
      `Venta #${folio} · cuota del ${date}`,
    upcoming_installment: (customer: string) => `Cuota de ${customer} vence pronto`,
    upcoming_installmentDetail: (date: string, amount: string) => `${date} · ${amount}`,
    out_of_stock: (product: string) => `${product} está agotado`,
    low_stock: (product: string, left: string) => `${product}: quedan ${left}`,
    productDetail: 'Toca para ver el producto',
    saleDetail: 'Toca para ver la venta',
  },
} as const;
