// Spanish copy for the quick guides (Stage 4 plan PR 6c). Plain words, one idea per step.
export const GUIDES_MESSAGES = {
  helpButton: 'Guías: ¿cómo se hace?',
  sheetTitle: '¿Cómo se hace?',
  sheetIntro: 'Elige una guía. Te muestra en la pantalla dónde tocar, paso a paso.',
  stepsCount: (count: number) => `${String(count)} pasos`,

  welcomeBannerTitle: '¿Primera vez en la app?',
  welcomeBannerBody: 'Te mostramos dónde está cada cosa en menos de un minuto.',
  welcomeBannerStart: 'Ver recorrido',
  welcomeBannerLater: 'Ahora no',
  welcomeBannerHint: 'Las guías siempre están en el botón ? de arriba.',

  overlayLabel: (guide: string) => `Guía: ${guide}`,
  progress: (step: number, total: number) => `Paso ${String(step)} de ${String(total)}`,
  back: 'Atrás',
  next: 'Siguiente',
  done: 'Listo',
  exit: 'Salir de la guía',

  guides: {
    welcome: {
      title: 'Recorrido de la app',
      summary: 'Qué hay en cada sección.',
      steps: [
        {
          title: 'Bienvenida',
          body: 'Te mostramos para qué sirve cada sección. Toca Siguiente para avanzar.',
        },
        {
          title: 'Inicio',
          body: 'Cómo va el negocio. Elige Hoy, 7 o 30 días y todo cambia: lo vendido, lo cobrado y lo que más se vende. Más abajo, Necesita atención muestra cuotas vencidas y productos por reponer.',
        },
        {
          title: 'Vender',
          body: 'Aquí se hacen las ventas, de contado o a pagos.',
        },
        {
          title: 'Historial',
          body: 'Todas las ventas. En Clientes está la ficha de cada cliente.',
        },
        {
          title: 'Por cobrar',
          body: 'Quién debe y cuánto. Aquí se registran los abonos y se envían recordatorios.',
        },
        {
          title: 'Inventario',
          body: 'Los productos, cuántos quedan y el botón para agregar stock.',
        },
        {
          title: 'Perfil',
          body: 'Toca tu inicial, arriba a la derecha: tu cuenta y, si eres Administrador, los datos del negocio.',
        },
        {
          title: 'Cambiar de sección',
          body: 'Toca abajo o desliza el dedo a los lados. Las guías siempre están aquí, en el botón ?.',
        },
      ],
    },
    sellCash: {
      title: 'Vender de contado',
      summary: 'Una venta que se paga completa.',
      steps: [
        { title: 'Ve a Vender', body: 'Toca Vender en la barra de secciones.' },
        { title: 'Busca el producto', body: 'Escribe parte del nombre o el código.' },
        {
          title: 'Agrega lo que lleva',
          body: 'Toca cada producto para agregarlo. Tócalo otra vez para sumar otra unidad.',
        },
        {
          title: 'Cobrar',
          body: 'Aparece abajo con el total. Tócalo cuando ya esté todo.',
        },
        {
          title: 'Termina la venta',
          body: 'Busca o crea el cliente, elige De contado y cómo pagó, y toca Registrar venta. Verás el número de la venta.',
        },
      ],
    },
    sellInstallments: {
      title: 'Vender a pagos',
      summary: 'Una venta en cuotas, hasta 3 meses.',
      steps: [
        { title: 'Ve a Vender', body: 'Toca Vender en la barra de secciones.' },
        {
          title: 'Agrega lo que lleva',
          body: 'Toca cada producto para agregarlo y luego toca Cobrar abajo.',
        },
        {
          title: 'Elige A pagos',
          body: 'En la hoja de cobro elige el cliente y A pagos. Escribe la prima si dio algo hoy y elige 1, 2 o 3 meses.',
        },
        {
          title: 'Revisa las cuotas',
          body: 'La app te muestra cuánto paga y cuándo vence cada cuota. Toca Registrar venta.',
        },
        {
          title: 'Listo',
          body: 'La cuenta queda en Por cobrar. Al abrirla se ve la venta, y ahí mismo se registran los abonos.',
        },
      ],
    },
    payment: {
      title: 'Registrar un abono',
      summary: 'Cuando un cliente paga una cuota o parte.',
      steps: [
        { title: 'Ve a Por cobrar', body: 'Toca Por cobrar en la barra de secciones.' },
        {
          title: 'Busca la cuenta',
          body: 'Están primero las vencidas. Toca la cuenta del cliente: se abre la venta con todo lo que debe.',
        },
        {
          title: '¿Cuánto pagó hoy?',
          body: 'Escribe el monto o toca Lo vencido, Una cuota o Todo. Elige cómo pagó y toca Guardar abono. Verás el saldo nuevo.',
        },
        {
          title: 'Recordatorio',
          body: 'En la misma venta, más abajo, Enviar por WhatsApp abre el mensaje listo para mandar.',
        },
      ],
    },
    restock: {
      title: 'Agregar stock',
      summary: 'Cuando llega mercadería.',
      steps: [
        { title: 'Ve a Inventario', body: 'Toca Inventario en la barra de secciones.' },
        { title: 'Agregar stock', body: 'Toca Agregar stock.' },
        {
          title: 'Escribe lo que llegó',
          body: 'En ¿Qué llegó?, busca el producto, escribe cuántas unidades llegaron y el costo de cada una, y guarda. Si es un producto nuevo, toca Un producto nuevo.',
        },
      ],
    },
    voidSale: {
      title: 'Anular una venta',
      summary: 'Si una venta se registró por error.',
      steps: [
        { title: 'Ve a Historial', body: 'Toca Historial en la barra de secciones.' },
        { title: 'Busca la venta', body: 'Toca la venta para abrirla.' },
        {
          title: 'Anular',
          body: 'Al final de la venta toca Anular, escribe el motivo y confirma. Los productos vuelven al inventario y la cuenta se cierra.',
        },
      ],
    },
    customerRecord: {
      title: 'Ver la ficha de un cliente',
      summary: 'Lo que debe, lo que compra y si paga a tiempo.',
      steps: [
        { title: 'Ve a Historial', body: 'Toca Historial en la barra de secciones.' },
        { title: 'Clientes', body: 'Toca Clientes.' },
        {
          title: 'Abre la ficha',
          body: 'Busca por nombre o teléfono y toca el cliente. También se abre desde una venta con Ver ficha del cliente.',
        },
      ],
    },
    editCustomer: {
      title: 'Corregir un cliente',
      summary: 'Un nombre o un teléfono mal escrito.',
      steps: [
        { title: 'Ve a Historial', body: 'Toca Historial en la barra de secciones.' },
        { title: 'Clientes', body: 'Toca Clientes y abre el cliente.' },
        {
          title: 'Corregir datos del cliente',
          body: 'En su ficha, toca Corregir datos del cliente, cambia el nombre o el teléfono y guarda. Si el teléfono ya es de otro cliente, la app te dice de quién. También llegas a la ficha tocando el cliente en una venta.',
        },
      ],
    },
    legacyBalance: {
      title: 'Cargar un saldo anterior',
      summary: 'Pasar una deuda del cuaderno a la app.',
      steps: [
        { title: 'Abre tu perfil', body: 'Toca tu inicial, arriba a la derecha.' },
        { title: 'Datos', body: 'En el perfil, toca Datos.' },
        {
          title: 'Cargar saldo anterior',
          body: 'Elige el cliente y escribe lo que compró, el total, lo que ya pagó, cuántas cuotas faltan y cuándo vence la primera. Revisa las cuotas y guarda.',
        },
      ],
    },
  },
} as const;
