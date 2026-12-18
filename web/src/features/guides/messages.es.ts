// Spanish copy for the interactive guides (ADR-047, RF-GUI-01 to 09). Plain words, one idea per step.
export const GUIDES_MESSAGES = {
  helpButton: 'Guías: ¿cómo se hace?',
  sheetTitle: '¿Cómo se hace?',
  sheetIntro:
    'Elige una guía. Te lleva paso a paso por la pantalla real. Es una práctica: no se guarda nada.',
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
  exit: 'Salir',
  tapHint: '👆 Toca lo resaltado',
  practiceNote: 'Práctica: no se guarda nada',
  notOnScreen: 'Esto no está en tu pantalla ahora. Toca Siguiente o sal de la guía.',
  blocked: 'Es una práctica: aquí no se guarda nada. Toca Siguiente o Salir.',
  practiceEnded: 'Fin de la práctica. Todo quedó como estaba.',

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
      summary: 'Una venta que se paga completa hoy.',
      steps: [
        { title: 'Ve a Vender', body: 'Toca Vender en la barra de secciones.' },
        {
          title: 'Elige un producto',
          body: 'Toca un producto para agregarlo. Si lleva más, tócalo otra vez.',
        },
        { title: 'Cobrar', body: 'Abajo aparece Cobrar con el total. Tócalo.' },
        {
          title: '¿Quién compra?',
          body: 'Busca al cliente por nombre o teléfono y tócalo. Si es nuevo, toca Es un cliente nuevo.',
        },
        {
          title: '¿Cómo paga?',
          body: 'Deja De contado y elige cómo pagó: efectivo, SINPE Móvil o tarjeta.',
        },
        {
          title: 'Registrar venta',
          body: 'Al tocar Registrar venta se guarda y ves el número de la venta. En esta práctica no se guarda nada.',
        },
      ],
    },
    sellInstallments: {
      title: 'Vender a pagos',
      summary: 'Una venta en cuotas, hasta 3 meses.',
      steps: [
        { title: 'Ve a Vender', body: 'Toca Vender en la barra de secciones.' },
        { title: 'Elige un producto', body: 'Toca un producto para agregarlo.' },
        { title: 'Cobrar', body: 'Abajo aparece Cobrar con el total. Tócalo.' },
        {
          title: '¿Quién compra?',
          body: 'Busca al cliente y tócalo. En una venta a pagos el cliente es obligatorio.',
        },
        { title: 'A pagos', body: 'Toca A pagos.' },
        {
          title: 'Así quedan las cuotas',
          body: 'Escribe la prima si dio algo hoy y elige 1, 2 o 3 meses. Aquí ves cuánto paga y cuándo vence cada cuota.',
        },
        {
          title: 'Registrar venta',
          body: 'Al tocar Registrar venta se guarda y la cuenta queda en Por cobrar. En esta práctica no se guarda nada.',
        },
      ],
    },
    payment: {
      title: 'Registrar un abono',
      summary: 'Cuando un cliente paga una cuota o parte.',
      steps: [
        { title: 'Ve a Por cobrar', body: 'Toca Por cobrar en la barra de secciones.' },
        {
          title: 'Abre la cuenta',
          body: 'Las vencidas van primero. Toca la cuenta del cliente.',
        },
        {
          title: '¿Cuánto pagó hoy?',
          body: 'Toca Lo vencido, Una cuota o Todo, o escribe el monto. Luego elige cómo pagó.',
        },
        {
          title: 'Recordarle por WhatsApp',
          body: 'Más abajo, Enviar por WhatsApp abre el mensaje listo para mandar.',
        },
        {
          title: 'Guardar abono',
          body: 'Al tocar Guardar abono se guarda y ves el saldo nuevo. En esta práctica no se guarda nada.',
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
          title: '¿Qué llegó?',
          body: 'Elige Algo que ya vendo y el producto, o Un producto nuevo. Escribe cuántas unidades llegaron y el costo de cada una.',
        },
        {
          title: 'Guardar ingreso',
          body: 'Al tocar Guardar ingreso se suman las unidades. En esta práctica no se guarda nada.',
        },
      ],
    },
    voidSale: {
      title: 'Anular una venta',
      summary: 'Solo si se registró por error o se devolvió.',
      steps: [
        { title: 'Ve a Historial', body: 'Toca Historial en la barra de secciones.' },
        { title: 'Abre la venta', body: 'Toca la venta que quieres anular.' },
        {
          title: 'Anular venta',
          body: 'Al final de la venta está Anular venta. Te pide el motivo y los productos regresan al inventario. En esta práctica no se anula nada.',
        },
      ],
    },
    customerRecord: {
      title: 'Ver la ficha de un cliente',
      summary: 'Qué compra, cuánto debe y si paga a tiempo.',
      steps: [
        { title: 'Ve a Historial', body: 'Toca Historial en la barra de secciones.' },
        { title: 'Clientes', body: 'Toca Clientes.' },
        { title: 'Elige un cliente', body: 'Toca un cliente de la lista.' },
        {
          title: 'Su ficha',
          body: 'Ves cuánto debe, sus compras, lo que más compra y si paga a tiempo. También llegas aquí tocando el cliente en una venta.',
        },
      ],
    },
    editCustomer: {
      title: 'Corregir un cliente',
      summary: 'Un nombre o un teléfono mal escrito.',
      steps: [
        { title: 'Ve a Historial', body: 'Toca Historial en la barra de secciones.' },
        { title: 'Clientes', body: 'Toca Clientes.' },
        { title: 'Elige un cliente', body: 'Toca el cliente que quieres corregir.' },
        {
          title: 'Corregir datos del cliente',
          body: 'En su ficha, toca Corregir datos del cliente.',
        },
        {
          title: 'Cambia lo que está mal',
          body: 'Corrige el nombre o el teléfono. Si el teléfono ya es de otro cliente, la app te dice de quién.',
        },
        {
          title: 'Guardar cambios',
          body: 'Al tocar Guardar cambios queda corregido en todas sus ventas. En esta práctica no se guarda nada.',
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
          body: 'Elige el cliente y escribe lo que compró, el total, lo que ya pagó, cuántas cuotas faltan y cuándo vence la primera.',
        },
        {
          title: 'Guardar',
          body: 'Al guardar, la deuda queda en Por cobrar con sus cuotas. En esta práctica no se guarda nada.',
        },
      ],
    },
  },
} as const;
