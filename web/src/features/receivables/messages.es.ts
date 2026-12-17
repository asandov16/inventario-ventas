// Spanish copy for the receivables feature (CU-06, CU-07, F5-T05 to T07, prototype v2).
export const RECEIVABLES_MESSAGES = {
  title: 'Cuentas por cobrar',
  aside: 'Ventas a pagos',
  totalLabel: (count: number) =>
    `Te deben · ${String(count)} ${count === 1 ? 'cuenta' : 'cuentas'}`,
  overdueLabel: (count: number) =>
    `Vencido · ${String(count)} ${count === 1 ? 'cliente' : 'clientes'}`,
  next7Label: 'Vence en 7 días',
  rowPaid: (pct: number) => `${String(pct)} % pagado`,
  tabsLabel: 'Cuentas',
  tabOpen: (count: number) => `Pendientes (${String(count)})`,
  tabSettled: (count: number) => `Liquidadas (${String(count)})`,
  loading: 'Cargando cuentas…',
  emptyOpen: '🎉 Nadie tiene saldo pendiente',
  emptySettled: 'Todavía no hay cuentas liquidadas',
  rowLabel: (customer: string, folio: number) => `Cuenta de ${customer}, venta #${String(folio)}`,
  rowOverdue: (date: string) => `Vencida desde ${date}`,
  rowNext: (date: string) => `Próxima cuota ${date}`,
  rowSettled: 'Liquidada',
  rowReminded: (when: string) => `💬 ${when}`,
  rowOf: (total: string) => `de ${total}`,

  // The account block of the sale sheet (F5-T06, ADR-045)
  balanceLabel: 'Le falta pagar',
  paidOffTitle: 'Cuenta liquidada',
  paidOffBody: (amount: string, customer: string) =>
    `Abono de ${amount} guardado. ${customer} ya no tiene saldo pendiente.`,
  paymentSavedTitle: (amount: string) => `Abono de ${amount} guardado`,
  paymentSavedBody: (balance: string) => `Saldo: ${balance}`,
  progress: (pct: number) => `${String(pct)} % pagado`,
  purchaseNote: (total: string, months: number | null) =>
    months === null
      ? `Compra de ${total}`
      : `Compra de ${total} a ${String(months)} ${months === 1 ? 'mes' : 'meses'}`,
  overdueNote: (amount: string) => `${amount} vencido`,
  nextDueNote: (date: string) => `próxima cuota ${date}`,
  noDueNote: 'sin cuotas pendientes',
  formTitle: '¿Cuánto pagó hoy?',
  amountLabel: 'Monto recibido',
  quickOverdue: (amount: string) => `Lo vencido ${amount}`,
  quickInstallment: (amount: string) => `Una cuota ${amount}`,
  quickAll: (amount: string) => `Todo ${amount}`,
  quickLabel: 'Montos rápidos',
  methodLabel: '¿Cómo pagó?',
  save: 'Guardar abono',
  saving: 'Guardando abono…',
  again: '＋ Registrar otro abono',
  errors: {
    required: 'Escribe un monto mayor a ₡0.',
    positive: 'Escribe un monto mayor a ₡0.',
    not_a_number: 'Escribe solo números.',
    over_balance: (balance: string) => `El monto es mayor que el saldo. El saldo es ${balance}.`,
    method: 'Elige el método de pago.',
  },
  duplicateTitle: '¿Registrar otro abono igual?',
  duplicateMessage: (amount: string, customer: string, when: string) =>
    `Ya se registró un abono de ${amount} para ${customer} (${when}).`,
  duplicateConfirm: 'Sí, es otro abono',
  duplicateCancel: 'No, cancelar',
  paymentToast: (amount: string, balance: string) =>
    `Abono de ${amount} guardado · Saldo ${balance}`,
  paidOffToast: (customer: string) => `Cuenta liquidada · ${customer}`,

  // Reminder (F5-T07)
  reminderTitle: 'Recordarle por WhatsApp',
  lastReminder: (when: string) => `Último recordatorio: ${when}`,
  sendWhatsapp: (phone: string) => `💬 Enviar por WhatsApp a ${phone}`,
  invalidPhoneTitle: 'Este cliente no tiene un teléfono válido',
  invalidPhoneBody: 'Corrige su teléfono en su ficha para enviarle recordatorios.',
  copy: 'Copiar mensaje',
  copied: 'Mensaje copiado. Pégalo en WhatsApp.',
  copyFailed: 'No se pudo copiar el mensaje. Escríbelo en WhatsApp.',
  askTitle: '¿Enviaste el recordatorio?',
  askBody: 'Lo anotamos en la cuenta para saber cuándo se le recordó.',
  askNo: 'No lo envié',
  askYes: 'Sí, lo envié',
  askSaving: 'Guardando…',
  reminderToast: 'Recordatorio enviado hoy',
  reminderSentTitle: 'Recordatorio enviado hoy',
  reminderSentBody: (customer: string) => `Se le recordó hoy a ${customer}.`,
} as const;
