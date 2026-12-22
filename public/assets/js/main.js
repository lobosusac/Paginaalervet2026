/* ============================================================
   Alervet — comportamiento del sitio
   ------------------------------------------------------------
   Los datos de contacto y el horario se editan aquí, en CONFIG.
   No hace falta tocar ningún HTML.
   ============================================================ */

const CONFIG = {
  whatsapp: '50234819108',            // Con código de país (502) y sin espacios
  telefono: '3481 9108',              // Número principal
  correo: 'recepcionalervet@gmail.com',

  // ── Servicio a domicilio ─────────────────────────────────
  // Suspendido de forma indefinida. Mientras «suspendido» sea true,
  // cualquier enlace al servicio abre el aviso en lugar de navegar, y
  // la página del servicio queda bloqueada. Para reanudarlo basta
  // poner false aquí: no hay que volver a tocar las siete páginas.
  domicilio: {
    suspendido: true,
    mensaje: 'Las Visitas a Domicilio, Generales, Dermatológicas y de Alergias ' +
             'están suspendidas hasta nuevo aviso. Lamentamos los Inconvenientes'
  },

  // Cobro del traslado a domicilio, por tramos de distancia. Se aplica el
  // primer tramo cuyo tope no se supera; más allá del último se cotiza.
  //
  // Aquí NO va la fórmula interna con que se fijaron estos montos: todo lo
  // que se escriba en este archivo queda a la vista de cualquiera que abra
  // el código de la página.
  traslado: {
    tramos: [
      { hastaKm: 12.5,  cobro: 100 },
      { hastaKm: 18.75, cobro: 150 },
      { hastaKm: 25,    cobro: 200 }
    ]
  },

  // Precio del servicio cuando se presta a domicilio. «Ambas» se suma,
  // no lleva precio combinado.
  serviciosDomicilio: {
    'Consulta dermatológica': 400,
    'Prueba de alergias': 1100
  },

  // Dirección del Apps Script que consulta el calendario y guarda las
  // reservas. Es la vía recomendada: corre dentro de la cuenta de Google
  // de la clínica, así que el calendario NO necesita ser público.
  // Ver integracion/google-apps-script.gs y el README.
  reservas: {
    endpoint: 'https://script.google.com/macros/s/AKfycbzj9OhlESf9KHK1z-JoudWXhbpxcYs0bTZ798lFnfoga5pCATHB1pRmmqeIn-dE5a-o0w/exec'
  },

  // Alternativa sin Apps Script: leer un calendario público con una clave
  // de API. Solo se usa si no hay endpoint configurado arriba.
  googleCalendar: {
    apiKey: '',
    calendarId: ''
  },

  // Con cuánta anticipación se puede reservar, en días.
  diasParaReservar: 90,

  // Horario de atención. 0 = domingo … 6 = sábado. null = cerrado.
  horario: {
    0: null,
    1: [8, 16], 2: [8, 16], 3: [8, 16], 4: [8, 16], 5: [8, 16],
    6: [8, 15]
  },

  // Días sueltos en que la clínica no abre, además de los domingos.
  // La agenda deja de ofrecerlos y el rótulo de «abierto ahora» los
  // respeta. Formato aaaa-mm-dd.
  /* Días sin atención. De aquí salen tres cosas a la vez: los bloques
     que la agenda deja de ofrecer, la lista que se ve en la página y
     la fecha de regreso. Tocar solo esta lista; lo demás se recalcula. */
  cerrados: [
    '2026-12-23', '2026-12-24', '2026-12-25',   // Nochebuena y Navidad
    '2026-12-26', '2026-12-27',
    // 28 y 29 de diciembre SÍ se atiende.
    '2026-12-30', '2026-12-31',                 // fin de año
    '2027-01-01', '2027-01-02', '2027-01-03',   // año nuevo
    '2027-01-04', '2027-01-05', '2027-01-06'
  ],

  // ── Temporada navideña ───────────────────────────────────
  // El adorno se enciende y se apaga solo entre estas dos fechas.
  // Nadie tiene que acordarse de quitarlo en enero, que es lo que
  // de verdad pasa con las decoraciones de los sitios web.
  navidad: {
    desde: '2026-11-12',
    hasta: '2027-01-06'   // el 7 de enero el sitio amanece normal
  },

  /* Flores de Bach. Con «desde» y «hasta» en null, el enlace del
     menú y el bloque de la portada se quedan puestos por tiempo
     indefinido. Para volverlo de temporada basta con poner otra vez
     dos fechas aaaa-mm-dd y se apaga solo, como lo navideño.

     Las noches fuertes se escriben mes-día, sin año: son las mismas
     todos los años, así que la cuenta regresiva se arma sola con el
     año en curso y nadie tiene que venir a actualizar esto. */
  cohetes: {
    desde: null,
    hasta: null,
    fechas: [
      { dia: '12-07', nombre: 'la Quema del Diablo' },
      { dia: '12-24', nombre: 'la Nochebuena' },
      { dia: '12-31', nombre: 'el Año Nuevo' }
    ],
    /* Cuántos días antes empieza a verse la cuenta regresiva. En
       marzo, «faltan 267 días» no le sirve a nadie y hasta se lee a
       broma; con mes y medio sí hay tiempo de comprar y empezar. */
    avisarDesdeDias: 45
  }
};

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];


/**
 * Abre WhatsApp con el mensaje ya escrito.
 *
 * Algunos navegadores —y cualquier página incrustada en un iframe, como
 * una vista previa— bloquean window.open y devuelven null. En ese caso no
 * se pierde la solicitud: se muestra un enlace para que la persona lo
 * pulse ella misma, que es un clic directo y nunca se bloquea.
 */
function abrirWhatsApp(url, referencia) {
  let ventana = null;
  try {
    ventana = window.open(url, '_blank', 'noopener');
  } catch (e) {
    ventana = null;
  }
  if (ventana) return true;

  mostrarEnlaceManual(url, referencia);
  return false;
}

/** Deja a la vista un enlace pulsable cuando la ventana fue bloqueada. */
function mostrarEnlaceManual(url, referencia) {
  const ancla = referencia || document.body;
  let caja = ancla.querySelector?.('.wa-manual')
    || (ancla.nextElementSibling?.classList?.contains('wa-manual') ? ancla.nextElementSibling : null);

  if (!caja) {
    caja = document.createElement('div');
    caja.className = 'wa-manual';
    ancla.insertAdjacentElement('afterend', caja);
  }

  caja.innerHTML =
    `<p>Tu navegador bloqueó la ventana de WhatsApp. Pulsa aquí para abrirla:</p>
     <a class="btn btn-wa" target="_blank" rel="noopener">
       <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2z"/></svg>
       Abrir WhatsApp con tu solicitud
     </a>`;
  caja.querySelector('a').href = url;
  caja.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/** Arma un enlace de WhatsApp con un mensaje ya escrito. */
function waLink(mensaje) {
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}

/** Convierte 16 → "4:00 pm", 8 → "8:00 am". */
function formatHora(h) {
  const suf = h >= 12 ? 'pm' : 'am';
  const doce = h % 12 === 0 ? 12 : h % 12;
  return `${doce}:00 ${suf}`;
}

/**
 * Calcula si la clínica está abierta ahora mismo y devuelve el texto
 * que se muestra en el indicador.
 */
/** aaaa-mm-dd en hora local, sin que el huso corra el día. */
function claveDia(f) {
  return f.getFullYear() + '-' +
         String(f.getMonth() + 1).padStart(2, '0') + '-' +
         String(f.getDate()).padStart(2, '0');
}

/**
 * El día de hoy en Guatemala, aaaa-mm-dd, sin importar dónde esté
 * el visitante ni cómo tenga puesto el reloj.
 *
 * Las temporadas son de la clínica, no del navegador: si alguien
 * abre el sitio desde España a medianoche, lo navideño y la
 * temporada de cohetes tienen que empezar y terminar el mismo día
 * que aquí. «en-CA» da la fecha ya en formato aaaa-mm-dd.
 */
function hoyGuatemala() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Guatemala',
      year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  } catch (err) {
    // Navegador viejo sin husos horarios: vale más mostrar algo
    // con la fecha local que no mostrar nada.
    return claveDia(new Date());
  }
}

/** ¿La clínica cierra ese día por feriado o asueto? */
function estaCerrado(f) {
  return (CONFIG.cerrados || []).indexOf(claveDia(f)) !== -1;
}

/**
 * Agrupa los días cerrados seguidos en rangos.
 *
 * Trece fechas sueltas se leen como una pared y esconden lo único que
 * al cliente le importa: cuándo sí puede venir. Agrupadas quedan dos
 * bloques, y el hueco del 28 y 29 se vuelve visible solo.
 */
function rangosCerrados() {
  const dias = [...(CONFIG.cerrados || [])].sort();
  if (!dias.length) return [];

  const comoFecha = c => new Date(c + 'T12:00:00');
  const rangos = [];
  let ini = dias[0], prev = dias[0];

  for (const d of dias.slice(1)) {
    const siguiente = new Date(comoFecha(prev).getTime() + 86400000);
    if (claveDia(siguiente) === d) { prev = d; continue; }
    rangos.push({ de: ini, a: prev });
    ini = prev = d;
  }
  rangos.push({ de: ini, a: prev });
  return rangos;
}

/** El primer día que vuelven a atender, después del último cierre. */
function diaDeRegreso() {
  const dias = [...(CONFIG.cerrados || [])].sort();
  if (!dias.length) return null;
  let f = new Date(dias[dias.length - 1] + 'T12:00:00');
  // Puede caer en domingo o en otro feriado: se sigue avanzando.
  do { f = new Date(f.getTime() + 86400000); } while (!bloquesDe(f).length);
  return f;
}

/** «23 al 27 de diciembre», «30 de diciembre al 6 de enero». */
function textoRango(r) {
  const de = new Date(r.de + 'T12:00:00');
  const a  = new Date(r.a  + 'T12:00:00');
  const dia = f => f.getDate();
  const mes = f => f.toLocaleDateString('es-GT', { month: 'long' });

  if (r.de === r.a) {
    return de.toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' })
             .replace(',', '');
  }
  return de.getMonth() === a.getMonth()
    ? `Del ${dia(de)} al ${dia(a)} de ${mes(a)}`
    : `Del ${dia(de)} de ${mes(de)} al ${dia(a)} de ${mes(a)}`;
}

/**
 * Los días que sí se atiende entre un cierre y el siguiente. Sin
 * esto, quien lee «del 23 al 27» y «del 30 al 6» da por hecho que la
 * clínica está cerrada las dos semanas completas.
 */
function diasAbiertosEntreCierres() {
  const r = rangosCerrados();
  if (r.length < 2) return [];

  const abiertos = [];
  for (let i = 0; i < r.length - 1; i++) {
    let f = new Date(r[i].a + 'T12:00:00');
    const hasta = new Date(r[i + 1].de + 'T12:00:00');
    f = new Date(f.getTime() + 86400000);
    while (f < hasta) {
      if (bloquesDe(f).length) abiertos.push(new Date(f));
      f = new Date(f.getTime() + 86400000);
    }
  }
  return abiertos;
}

/** ¿Estamos dentro de la temporada navideña? */
function esNavidad(ahora) {
  const n = CONFIG.navidad;
  if (!n || !n.desde || !n.hasta) return false;
  const hoy = ahora ? claveDia(ahora) : hoyGuatemala();
  return hoy >= n.desde && hoy <= n.hasta;
}

/** ¿Estamos dentro de la temporada de cohetes? */
function esTemporadaCohetes(ahora) {
  const c = CONFIG.cohetes;
  if (!c) return false;
  if (!c.desde || !c.hasta) return true;   // sin fechas, se queda puesto
  const hoy = ahora ? claveDia(ahora) : hoyGuatemala();
  return hoy >= c.desde && hoy <= c.hasta;
}

/** Días entre dos claves aaaa-mm-dd, sin que el huso corra el día. */
function diasEntre(a, b) {
  const [a1, a2, a3] = a.split('-').map(Number);
  const [b1, b2, b3] = b.split('-').map(Number);
  return Math.round((new Date(b1, b2 - 1, b3) - new Date(a1, a2 - 1, a3)) / 86400000);
}

/** La próxima noche fuerte que queda por delante, o null si ya pasaron. */
function proximaNocheFuerte(ahora) {
  const fechas = (CONFIG.cohetes || {}).fechas || [];
  if (!fechas.length) return null;

  const hoy  = ahora ? claveDia(ahora) : hoyGuatemala();
  const anio = Number(hoy.slice(0, 4));

  // Las de este año y, detrás, las del siguiente: así en enero la
  // cuenta salta sola a la próxima temporada en vez de apagarse.
  const delAnio = a => fechas.map(f => ({ nombre: f.nombre, dia: a + '-' + f.dia }));
  const sig = delAnio(anio).concat(delAnio(anio + 1)).find(f => f.dia >= hoy);
  if (!sig) return null;

  return {
    nombre: sig.nombre,
    dia: sig.dia,
    dias: diasEntre(hoy, sig.dia),
    primera: sig.dia.slice(5) === fechas[0].dia
  };
}

/**
 * Escribe la cuenta regresiva y tacha las noches que ya pasaron.
 * Antes de la primera, el texto además recuerda cuándo empezar la
 * fórmula; después ya solo cuenta los días.
 */
function ponerCuentaCohetes() {
  const p = proximaNocheFuerte();

  const tope = (CONFIG.cohetes || {}).avisarDesdeDias || 45;

  document.querySelectorAll('[data-cuenta]').forEach(el => {
    // Fuera de ese margen la cuenta estorba más de lo que ayuda.
    if (!p || p.dias > tope) { el.hidden = true; return; }
    if (p.dias === 0) {
      el.textContent = `Hoy es ${p.nombre}.`;
    } else {
      const falta = p.dias === 1 ? 'Falta 1 día' : `Faltan ${p.dias} días`;
      el.textContent =
        !p.primera            ? `${falta} para ${p.nombre}.`
        : p.dias > 14         ? `${falta} para ${p.nombre}. La fórmula conviene empezarla una o dos semanas antes.`
        :                       `${falta} para ${p.nombre}: es momento de empezar la fórmula.`;
    }
    el.hidden = false;
  });

  // Se tachan las noches anteriores a la próxima, dentro de su misma
  // temporada. Fuera de diciembre no se tacha ninguna: la tanda que
  // viene todavía no empieza.
  document.querySelectorAll('[data-fechas] li[data-dia]').forEach(li => {
    if (!p) { li.classList.remove('pasada'); return; }
    const suyo = p.dia.slice(0, 4) + '-' + li.dataset.dia;
    li.classList.toggle('pasada', suyo < p.dia);
  });
}

function estadoActual(ahora = new Date()) {
  const dia = ahora.getDay();
  const hora = ahora.getHours() + ahora.getMinutes() / 60;
  const hoy = estaCerrado(ahora) ? null : CONFIG.horario[dia];

  if (hoy && hora >= hoy[0] && hora < hoy[1]) {
    return { abierto: true, texto: `Abierto ahora — cerramos a las ${formatHora(hoy[1])}` };
  }

  // Si hoy todavía no abre, ese es el próximo turno.
  if (hoy && hora < hoy[0]) {
    return { abierto: false, texto: `Cerrado — hoy abrimos a las ${formatHora(hoy[0])}` };
  }

  // Si no, buscamos el siguiente día con horario.
  for (let i = 1; i <= 14; i++) {
    const f = new Date(ahora);
    f.setDate(f.getDate() + i);
    const d = f.getDay();
    const turno = estaCerrado(f) ? null : CONFIG.horario[d];
    if (turno) {
      const cuando = i === 1 ? 'mañana' : `el ${DIAS[d]}`;
      return { abierto: false, texto: `Cerrado — abrimos ${cuando} a las ${formatHora(turno[0])}` };
    }
  }
  return { abierto: false, texto: 'Cerrado' };
}


/* ── Disponibilidad por bloques de hora ─────────────────────
   La rejilla muestra el horario de atención partido en bloques
   de una hora. Si hay un calendario configurado, marca como
   ocupados los que ya tienen una cita.
   --------------------------------------------------------- */

/** Bloques de una hora que cubren el horario de ese día. */
function bloquesDe(fecha) {
  if (estaCerrado(fecha)) return [];
  const turno = CONFIG.horario[fecha.getDay()];
  if (!turno) return [];
  const bloques = [];
  for (let h = turno[0]; h < turno[1]; h++) bloques.push(h);
  return bloques;
}

/**
 * Horas ya ocupadas según Google Calendar.
 * Devuelve null cuando no hay calendario configurado, para que la
 * interfaz sepa que no puede afirmar disponibilidad.
 */
async function horasOcupadas(fecha) {
  // Vía preferida: el Apps Script devuelve solo las horas ocupadas,
  // nunca los detalles de los eventos.
  if (CONFIG.reservas.endpoint) {
    const url = CONFIG.reservas.endpoint
      + '?accion=disponibilidad&fecha=' + fechaISO(fecha);

    let r;
    try {
      r = await fetch(url);
    } catch (e) {
      // Ni siquiera hubo respuesta: sin conexión, o el navegador bloqueó
      // la petición a otro dominio.
      throw new Error('SIN_RESPUESTA');
    }
    if (!r.ok) throw new Error('HTTP_' + r.status);

    const texto = await r.text();
    try {
      return new Set(JSON.parse(texto).ocupadas || []);
    } catch (e) {
      // Llegó algo que no es JSON: casi siempre la pantalla de inicio de
      // sesión de Google, porque la app web no está abierta a cualquiera.
      throw new Error('NO_ES_JSON');
    }
  }

  const { apiKey, calendarId } = CONFIG.googleCalendar;
  if (!apiKey || !calendarId) return null;

  const inicio = new Date(fecha); inicio.setHours(0, 0, 0, 0);
  const fin = new Date(fecha); fin.setHours(23, 59, 59, 999);

  const url = 'https://www.googleapis.com/calendar/v3/calendars/'
    + encodeURIComponent(calendarId) + '/events'
    + '?key=' + encodeURIComponent(apiKey)
    + '&timeMin=' + inicio.toISOString()
    + '&timeMax=' + fin.toISOString()
    + '&singleEvents=true&orderBy=startTime&maxResults=250';

  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error('Google Calendar respondió ' + respuesta.status);

  const bloques = bloquesDe(fecha);
  const ocupadas = new Set();

  for (const evento of (await respuesta.json()).items || []) {
    if (evento.status === 'cancelled') continue;
    if (evento.transparency === 'transparent') continue;  // marcado como "disponible"

    // Un evento de día completo bloquea la jornada entera.
    if (evento.start && evento.start.date) {
      bloques.forEach(h => ocupadas.add(h));
      continue;
    }
    if (!evento.start || !evento.start.dateTime) continue;

    const desde = new Date(evento.start.dateTime);
    const hasta = new Date(evento.end.dateTime);
    for (const h of bloques) {
      const a = new Date(fecha); a.setHours(h, 0, 0, 0);
      const b = new Date(fecha); b.setHours(h + 1, 0, 0, 0);
      if (desde < b && hasta > a) ocupadas.add(h);   // se solapan
    }
  }
  return ocupadas;
}

/**
 * Traduce el fallo a algo que le sirva a quien mantiene el sitio.
 * Los tres casos distinguen problemas muy distintos, y confundirlos
 * hace perder horas.
 */
function explicarFallo(e) {
  const clave = e && e.message;
  if (clave === 'NO_ES_JSON') {
    return 'El calendario respondió algo inesperado: probablemente la app web no está abierta a cualquier usuario.';
  }
  if (clave === 'SIN_RESPUESTA') {
    return 'No se pudo contactar al calendario.';
  }
  if (clave && clave.startsWith('HTTP_')) {
    return 'El calendario respondió con un error ' + clave.slice(5) + '.';
  }
  return 'No pudimos consultar el calendario en este momento.';
}

/** "2026-09-22" en hora local, no en UTC (toISOString corre el día). */
function fechaISO(f) {
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mes}-${dia}`;
}

/** "lunes 22 de septiembre" — sin la coma que mete el formato local. */
function fechaLarga(f) {
  return f.toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' })
          .replace(',', '');
}

/** Dibuja los bloques de un día en la rejilla. */
function pintarBloques(rejilla, fecha, ocupadas) {
  const ahora = new Date();
  const bloques = bloquesDe(fecha);
  rejilla.textContent = '';

  if (!bloques.length) {
    const cerrado = document.createElement('p');
    cerrado.className = 'agenda-cerrado';
    cerrado.textContent = 'Ese día no atendemos.';
    rejilla.appendChild(cerrado);
    return;
  }

  for (const h of bloques) {
    const inicio = new Date(fecha); inicio.setHours(h, 0, 0, 0);
    const rango = `${formatHora(h)} a ${formatHora(h + 1)}`;

    let clase, estado, elemento;
    if (inicio <= ahora) {
      clase = 'pasado'; estado = 'Ya pasó';
    } else if (ocupadas && ocupadas.has(h)) {
      clase = 'ocupado'; estado = 'No disponible';
    } else if (ocupadas) {
      clase = 'libre'; estado = 'Disponible';
    } else {
      clase = 'consultar'; estado = 'Consultar';
    }

    if (clase === 'libre' || clase === 'consultar') {
      elemento = document.createElement('button');
      elemento.type = 'button';
      elemento.addEventListener('click', () => abrirReserva(fecha, h));
    } else {
      elemento = document.createElement('div');
      elemento.setAttribute('aria-disabled', 'true');
    }

    elemento.className = 'slot ' + clase;
    const hora = document.createElement('span');
    hora.className = 'hora';
    hora.textContent = rango;
    const txt = document.createElement('span');
    txt.className = 'estado';
    txt.textContent = estado;
    elemento.append(hora, txt);
    rejilla.appendChild(elemento);
  }
}

/** Primer día con atención a partir de una fecha, o null si no hay. */
function primerDiaAbierto(desde = new Date(), limite = 30) {
  const f = new Date(desde);
  f.setHours(0, 0, 0, 0);
  for (let i = 0; i < limite; i++) {
    const bloques = bloquesDe(f);
    if (bloques.length) {
      // Si es hoy y ya cerró, se pasa al siguiente.
      const ultimo = new Date(f);
      ultimo.setHours(bloques[bloques.length - 1], 0, 0, 0);
      if (ultimo > new Date()) return f;
    }
    f.setDate(f.getDate() + 1);
  }
  return null;
}

/** Monta el calendario y la rejilla de bloques. */
function iniciarAgenda(raiz) {
  const grilla   = raiz.querySelector('[data-dias]');
  const rejilla  = raiz.querySelector('[data-slots]');
  const aviso    = raiz.querySelector('[data-aviso]');
  const titulo   = raiz.querySelector('[data-mes-titulo]');
  const anterior = raiz.querySelector('[data-mes-ant]');
  const siguiente= raiz.querySelector('[data-mes-sig]');
  if (!grilla || !rejilla) return;

  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const tope = new Date(hoy);
  tope.setDate(tope.getDate() + CONFIG.diasParaReservar);

  let seleccion = primerDiaAbierto(hoy);
  let mes = new Date(seleccion || hoy);
  mes.setDate(1);

  const mostrar = async (fecha) => {
    seleccion = fecha;
    pintarMes();

    let ocupadas = null;
    let mensaje = 'Estos son nuestros bloques de atención. Toca uno y te confirmamos si está libre.';
    let error = false;

    try {
      ocupadas = await horasOcupadas(fecha);
      if (ocupadas) mensaje = 'Disponibilidad tomada de nuestro calendario. Toca un bloque libre para reservar.';
    } catch (e) {
      mensaje = explicarFallo(e) + ' Mientras tanto, escríbenos por WhatsApp y te confirmamos la disponibilidad.';
      error = true;
      console.error('[Alervet] Falló la consulta de disponibilidad:', e);
    }

    pintarBloques(rejilla, fecha, ocupadas);
    if (aviso) {
      aviso.textContent = mensaje;
      aviso.classList.toggle('error', error);
    }
  };

  function pintarMes() {
    const año = mes.getFullYear(), m = mes.getMonth();
    if (titulo) {
      const nombre = mes.toLocaleDateString('es-GT', { month: 'long', year: 'numeric' });
      titulo.textContent = nombre.charAt(0).toUpperCase() + nombre.slice(1);
    }

    // La semana arranca en lunes: domingo (0) pasa a ser el séptimo día.
    const primero = new Date(año, m, 1);
    const hueco = (primero.getDay() + 6) % 7;
    const ultimoDia = new Date(año, m + 1, 0).getDate();

    grilla.textContent = '';
    for (let i = 0; i < hueco; i++) {
      grilla.appendChild(document.createElement('span'));
    }

    for (let d = 1; d <= ultimoDia; d++) {
      const fecha = new Date(año, m, d);
      const abierto = bloquesDe(fecha).length > 0;
      const pasado  = fecha < hoy || (fecha.getTime() === hoy.getTime() && !primerDiaAbierto(hoy));
      const lejano  = fecha > tope;
      const usable  = abierto && !pasado && !lejano;

      const celda = document.createElement('button');
      celda.type = 'button';
      celda.className = 'cal-dia';
      celda.textContent = String(d);
      celda.setAttribute('aria-label', fechaLarga(fecha));

      if (fecha.getTime() === hoy.getTime()) celda.classList.add('es-hoy');

      if (!usable) {
        celda.disabled = true;
        celda.classList.add(abierto ? 'no-disponible' : 'cerrado');
        if (!abierto) celda.title = 'No atendemos este día';
      } else {
        if (seleccion && fecha.getTime() === seleccion.getTime()) {
          celda.classList.add('elegido');
          celda.setAttribute('aria-current', 'date');
        }
        celda.addEventListener('click', () => mostrar(fecha));
      }
      grilla.appendChild(celda);
    }

    if (anterior) anterior.disabled = (año === hoy.getFullYear() && m === hoy.getMonth());
    if (siguiente) siguiente.disabled = new Date(año, m + 1, 1) > tope;
  }

  const cambiarMes = (paso) => {
    mes = new Date(mes.getFullYear(), mes.getMonth() + paso, 1);
    pintarMes();
  };
  anterior?.addEventListener('click', () => cambiarMes(-1));
  siguiente?.addEventListener('click', () => cambiarMes(1));

  if (seleccion) mostrar(seleccion);
  else pintarMes();
}


/* ── Ventana de reserva ─────────────────────────────────────
   Recoge los datos del paciente y los envía al Apps Script,
   que crea el evento en el calendario y avisa a la clínica.
   Si no hay endpoint configurado, cae a WhatsApp para no
   perder la solicitud.
   --------------------------------------------------------- */

let reservaActual = null;   // { fecha, hora }

/** La especie que se reporta: si eligió «Otro», vale lo que escribió. */
function especieDe(datos) {
  return datos.especie === 'Otro' && datos.especieOtra
    ? datos.especieOtra
    : datos.especie;
}

/**
 * Muestra el campo de texto solo cuando la especie es «Otro», y le pone
 * el required únicamente mientras se ve: un campo escondido y obligatorio
 * bloquea el envío sin que el cliente sepa por qué.
 */
function pintarEspecieOtra(dlg) {
  const select = dlg.querySelector('#r-especie');
  const caja   = dlg.querySelector('[data-especie-otra]');
  if (!select || !caja) return;

  const otro  = select.value === 'Otro';
  const input = caja.querySelector('input');

  caja.hidden = !otro;
  if (otro) {
    input.setAttribute('required', '');
  } else {
    input.removeAttribute('required');
    input.value = '';
  }
}

function abrirReserva(fecha, hora) {
  const dlg = document.getElementById('reserva');
  if (!dlg) return;

  reservaActual = { fecha, hora };

  dlg.querySelector('[data-cuando]').textContent =
    `${fechaLarga(fecha)} · ${formatHora(hora)} a ${formatHora(hora + 1)}`;

  // Volver al estado inicial por si se reabre tras una reserva.
  dlg.querySelector('[data-paso-form]').hidden = false;
  dlg.querySelector('[data-paso-ok]').hidden = true;
  dlg.querySelector('.reserva-pie').hidden = false;
  dlg.querySelector('[data-error]').hidden = true;
  dlg.querySelector('form').reset();
  pintarEspecieOtra(dlg);

  dlg.showModal();
}

/** Arma el texto que se manda por WhatsApp o va en el evento. */
function resumenReserva(datos, fecha, hora) {
  return [
    `Solicitud de cita · ${fechaLarga(fecha)} de ${formatHora(hora)} a ${formatHora(hora + 1)}`,
    `Tutor: ${datos.tutor}`,
    `Teléfono: ${datos.telefono}`,
    `Mascota: ${datos.mascota}`,
    `Especie: ${especieDe(datos)}`,
    `Sexo: ${datos.sexo}`,
    `Raza: ${datos.raza}`,
    `Edad: ${datos.edad}`,
    `Consulta: ${datos.consulta}`,
    datos.motivo ? `Motivo: ${datos.motivo}` : ''
  ].filter(Boolean).join('\n');
}

function iniciarReserva() {
  const dlg = document.getElementById('reserva');
  if (!dlg) return;

  const form   = dlg.querySelector('form');
  const error  = dlg.querySelector('[data-error]');
  const enviar = dlg.querySelector('[data-enviar]');

  dlg.querySelectorAll('[data-cerrar]').forEach(b => {
    b.addEventListener('click', () => dlg.close());
  });

  const especie = dlg.querySelector('#r-especie');
  if (especie) especie.addEventListener('change', () => pintarEspecieOtra(dlg));
  pintarEspecieOtra(dlg);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity() || !reservaActual) return;

    const { fecha, hora } = reservaActual;
    const datos = Object.fromEntries(
      [...new FormData(form).entries()].map(([k, v]) => [k, String(v).trim()])
    );

    error.hidden = true;
    enviar.setAttribute('aria-busy', 'true');
    const textoBoton = enviar.textContent;
    enviar.textContent = 'Enviando…';

    try {
      if (CONFIG.reservas.endpoint) {
        const inicio = new Date(fecha);
        inicio.setHours(hora, 0, 0, 0);

        let r;
        try {
          r = await fetch(CONFIG.reservas.endpoint, {
            method: 'POST',
            // text/plain evita la petición previa de CORS, que Apps Script
            // no sabe responder. El cuerpo sigue siendo JSON.
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              accion: 'reservar',
              inicio: inicio.toISOString(),
              duracionMin: 60,
              ...datos
            })
          });
        } catch (fallo) {
          console.error('[Alervet] No hubo respuesta del calendario:', fallo);
          throw new Error('SIN_RESPUESTA');
        }

        const respuesta = await r.json().catch(() => ({}));
        if (!r.ok || respuesta.ok === false) {
          console.error('[Alervet] El calendario rechazó la reserva:', r.status, respuesta);
          const fallo = new Error(respuesta.mensaje || 'No se pudo guardar la reserva.');
          // El servidor sabe por qué falló («esa hora acaba de ocuparse»),
          // y eso le dice al cliente qué hacer. Lo marcamos para mostrarlo tal cual.
          fallo.delServidor = Boolean(respuesta.mensaje);
          throw fallo;
        }
      } else {
        // Sin servidor configurado: la solicitud viaja por WhatsApp.
        abrirWhatsApp(waLink(resumenReserva(datos, fecha, hora)), form);
      }

      // Confirmación
      dlg.querySelector('[data-paso-form]').hidden = true;
      dlg.querySelector('.reserva-pie').hidden = true;
      const ok = dlg.querySelector('[data-paso-ok]');
      ok.querySelector('[data-resumen]').innerHTML =
        `<b>${datos.mascota}</b> · ${datos.consulta}<br>` +
        `${fechaLarga(fecha)}<br>` +
        `${formatHora(hora)} a ${formatHora(hora + 1)}`;

      // El aviso del calendario solo tiene sentido si dejó correo.
      const avisoCorreo = ok.querySelector('[data-aviso-correo]');
      if (avisoCorreo) avisoCorreo.hidden = !datos.correo;

      ok.hidden = false;

    } catch (err) {
      error.textContent = err && err.delServidor
        ? err.message
        : 'No pudimos enviar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.';
      error.hidden = false;
    } finally {
      enviar.removeAttribute('aria-busy');
      enviar.textContent = textoBoton;
    }
  });
}


/* ── Calculadora del traslado a domicilio ───────────────────
   El cliente escribe cuántos kilómetros hay de la clínica a su
   casa y ve al instante cuánto costaría el traslado.
   --------------------------------------------------------- */

/**
 * Cobro del traslado para una distancia dada.
 * `cobro` es null cuando la distancia supera el último tramo: ahí
 * no se publica precio, se cotiza con el cliente.
 */
function calcularTraslado(km) {
  if (!(km > 0)) return null;
  const tramo = CONFIG.traslado.tramos.find(t => km <= t.hastaKm);
  return { km, cobro: tramo ? tramo.cobro : null };
}

/** Q1,100 en lugar de Q1100. */
function quetzales(n) {
  return 'Q' + n.toLocaleString('es-GT');
}

/**
 * Líneas de cobro del servicio elegido. «Ambas» devuelve una por cada
 * consulta, para que el cliente vea de dónde sale cada monto en lugar
 * de un total agregado.
 */
function lineasServicio(nombre) {
  const precios = CONFIG.serviciosDomicilio;
  if (!nombre) return [];
  if (nombre === 'Ambas') {
    return Object.entries(precios).map(([etiqueta, monto]) => ({ etiqueta, monto }));
  }
  return precios[nombre] ? [{ etiqueta: nombre, monto: precios[nombre] }] : [];
}

/* ─────────────────────────────────────────────────────────
   Inscripción a un curso de Alervet Academy

   Igual que el pedido: sin servidor, arma el mensaje y lo manda
   por WhatsApp. El nombre del curso sale del atributo data-curso
   del formulario, para que esta función sirva tal cual en los
   cursos que vengan.
   --------------------------------------------------------- */
function iniciarInscripcion() {
  const form = document.querySelector('[data-inscripcion]');
  if (!form) return;

  const error = form.querySelector('[data-error]');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const d = Object.fromEntries(
      [...new FormData(form).entries()].map(([k, v]) => [k, String(v).trim()])
    );

    const lineas = [
      'Hola, quiero inscribirme a un curso de Alervet Academy.',
      '',
      'Curso: ' + (form.dataset.curso || 'el curso'),
      'Nombre: ' + d.nombre,
      'Teléfono: ' + d.telefono,
      'Correo de Gmail: ' + d.correo
    ];
    if (d.perfil) lineas.push('Llego como: ' + d.perfil);
    lineas.push('', '¿Cómo hago el pago?');

    error.hidden = true;
    abrirWhatsApp(waLink(lineas.join('\n')), form);
  });
}

/* ─────────────────────────────────────────────────────────
   Haz tu pedido (flores de Bach)

   No hay servidor: el formulario arma el mensaje y lo manda por
   WhatsApp. Por eso nada se guarda aquí, y así se lo decimos al
   cliente debajo del botón.
   --------------------------------------------------------- */
function iniciarPedido() {
  const form = document.querySelector('[data-pedido]');
  if (!form) return;

  const especie = form.querySelector('#p-especie');
  const otra    = form.querySelector('[data-especie-otra]');
  const entrega = form.querySelector('#p-entrega');
  const envio   = form.querySelector('[data-envio]');
  const error   = form.querySelector('[data-error]');

  /* Un campo escondido y obligatorio bloquea el envío sin que el
     cliente vea por qué: el required se pone y se quita con el campo. */
  const exigir = (caja, si) => {
    caja.hidden = !si;
    caja.querySelectorAll('input').forEach(i => {
      if (si) { i.setAttribute('required', ''); }
      else    { i.removeAttribute('required'); i.value = ''; }
    });
  };

  const pintar = () => {
    exigir(otra, especie.value === 'Otro');
    exigir(envio, entrega.value === 'Quiero que me lo envíen');
  };

  especie.addEventListener('change', pintar);
  entrega.addEventListener('change', pintar);
  pintar();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const d = Object.fromEntries(
      [...new FormData(form).entries()].map(([k, v]) => [k, String(v).trim()])
    );
    const especieTxt = d.especie === 'Otro' && d.especieOtra ? d.especieOtra : d.especie;

    const lineas = [
      'Hola, quiero hacer un pedido de flores de Bach.',
      '',
      'Producto: ' + d.producto,
      'Mascota: ' + d.mascota + ' (' + especieTxt + ', ' + d.peso + ')',
      'A nombre de: ' + d.nombre,
      'Teléfono: ' + d.telefono,
      'Entrega: ' + d.entrega
    ];
    if (d.direccion) {
      lineas.push('Dirección: ' + d.direccion + (d.zona ? ', ' + d.zona : ''));
    }

    error.hidden = true;
    abrirWhatsApp(waLink(lineas.join('\n')), form);
  });
}

function iniciarCalculadora(raiz) {
  const campo  = raiz.querySelector('[data-km]');
  const salida = raiz.querySelector('[data-resultado]');
  if (!campo || !salida) return;

  // El selector de servicio puede estar dentro de la calculadora o, en el
  // formulario, ser el campo «¿Qué visita necesitas?».
  const form = raiz.closest('form');
  const selector = raiz.querySelector('[data-servicio]')
    || (form && form.querySelector('[name="visita"]'));

  const fila = (etiqueta, monto, clase = '') =>
    `<div class="${clase}"><span>${etiqueta}</span><b>${quetzales(monto)}</b></div>`;

  const pintar = () => {
    const km = parseFloat(campo.value.replace(',', '.'));
    const r = calcularTraslado(km);
    const servicios = selector ? lineasServicio(selector.value) : [];

    if (!r) {
      salida.hidden = true;
      return;
    }

    if (!r.cobro) {
      salida.innerHTML =
        `<p class="calc-cotiza"><b>Nos comunicaremos contigo para darte un precio exacto.</b></p>
         <p class="calc-nota">Tu domicilio está fuera de los tramos publicados, así que lo cotizamos caso por caso.</p>`;
    } else if (servicios.length) {
      const total = servicios.reduce((suma, l) => suma + l.monto, r.cobro);
      salida.innerHTML =
        `<div class="calc-desglose">
           ${servicios.map(l => fila(l.etiqueta, l.monto)).join('')}
           ${fila('Traslado estimado', r.cobro)}
           ${fila('Total estimado', total, 'calc-suma')}
         </div>
         <p class="calc-nota">Es un estimado. Te confirmamos el total exacto por WhatsApp antes de agendar.</p>`;
    } else {
      salida.innerHTML =
        `<div class="calc-desglose">${fila('Traslado estimado', r.cobro)}</div>
         <p class="calc-nota">Elige el servicio para ver el total. Es un estimado: te confirmamos el monto exacto por WhatsApp antes de agendar.</p>`;
    }

    salida.hidden = false;
    sincronizar(campo.value);
  };

  campo.addEventListener('input', pintar);
  if (selector) selector.addEventListener('change', pintar);
  raiz._pintar = pintar;
}

/** Mantiene iguales las dos calculadoras de la página. */
function sincronizar(valor) {
  document.querySelectorAll('[data-km]').forEach(otro => {
    if (otro.value !== valor) {
      otro.value = valor;
      const raiz = otro.closest('[data-calc]');
      if (raiz && raiz._pintar) raiz._pintar();
    }
  });
}

/* ──────────────────────────────────────────────────────────
   Servicio a domicilio anulado
   ----------------------------------------------------------
   Mientras CONFIG.domicilio.suspendido sea true, el servicio
   desaparece de la vista: el menú, las tarjetas de precio, el
   panel del inicio, los enlaces del pie y las notas de traslado.
   La página del servicio no se borra —hay gente con el enlace
   guardado o recibido por WhatsApp— sino que queda mostrando
   solo el aviso.

   Todo se apaga desde ese único interruptor, así que reanudar el
   servicio es ponerlo en false; no hay que recomponer las siete
   páginas a mano, que es donde se escapa algo.
   ────────────────────────────────────────────────────────── */

/* Cualquiera de estas dos cosas pide una visita: un enlace a la
   página del servicio, o un botón que abre WhatsApp con el pedido
   ya escrito. El segundo no apunta a la página, así que solo se
   reconoce por el texto del mensaje. */
const ENLACES_DOMICILIO =
  'a[href*="servicio-a-domicilio"], a[data-wa*="domicilio"]';

const ICONO_AVISO =
  '<svg viewBox="0 0 24 24" fill="currentColor">' +
  '<path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2zm0-4h-2V7h2z"/></svg>';

/** El aviso se construye una sola vez y se reusa. */
function avisoDomicilio() {
  const existente = document.getElementById('aviso-domicilio');
  if (existente) return existente;

  const dlg = document.createElement('dialog');
  dlg.className = 'aviso';
  dlg.id = 'aviso-domicilio';
  dlg.setAttribute('aria-labelledby', 'aviso-domicilio-texto');
  dlg.innerHTML = `
    <div class="aviso-cuerpo">
      <span class="aviso-icono" aria-hidden="true">${ICONO_AVISO}</span>
      <p id="aviso-domicilio-texto"></p>
      <div class="aviso-pie">
        <button class="btn btn-solid" type="button" data-cerrar>Entendido</button>
        <a class="btn btn-ghost" href="index.html#disponibilidad">Agendar en la clínica</a>
      </div>
    </div>`;
  dlg.querySelector('#aviso-domicilio-texto').textContent = CONFIG.domicilio.mensaje;
  dlg.querySelector('[data-cerrar]').addEventListener('click', () => dlg.close());

  // Clic fuera de la tarjeta: el backdrop es el propio dialog.
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  document.body.append(dlg);
  return dlg;
}

/**
 * Qué se esconde por cada enlace encontrado. No basta con el
 * enlace: lo que sobra es el bloque que lo rodea —la tarjeta de
 * precio entera, el renglón del pie, el panel del inicio—, porque
 * si se va solo el enlace queda un precio sin forma de contratarlo.
 */
function bloqueDeDomicilio(enlace) {
  return enlace.closest('[data-domicilio], .opt, .card-domicilio, .bifurca, li')
      || enlace;
}

/** La página del servicio: se queda, pero solo con el aviso. */
function anularPaginaDomicilio() {
  const main = document.getElementById('main');
  if (!main) return;

  main.innerHTML = `
    <section class="section">
      <div class="wrap narrow">
        <div class="aviso-pagina">
          <span class="aviso-icono" aria-hidden="true">${ICONO_AVISO}</span>
          <h1>Servicio a domicilio</h1>
          <p data-mensaje></p>
          <div class="btn-row">
            <a class="btn btn-solid" href="index.html#disponibilidad">Ver horarios disponibles</a>
            <a class="btn btn-ghost" href="servicios.html">Ver servicios y precios</a>
          </div>
        </div>
      </div>
    </section>`;
  main.querySelector('[data-mensaje]').textContent = CONFIG.domicilio.mensaje;
}

function iniciarSuspensionDomicilio() {
  if (!CONFIG.domicilio || !CONFIG.domicilio.suspendido) return;

  if (location.pathname.includes('servicio-a-domicilio')) anularPaginaDomicilio();

  document.querySelectorAll(ENLACES_DOMICILIO).forEach(enlace => {
    const bloque = bloqueDeDomicilio(enlace);

    // Una rejilla de dos columnas con una sola tarjeta deja un
    // hueco raro; estas dos se reacomodan a una columna.
    const rejilla = bloque.closest('.hours-grid');
    if (rejilla) rejilla.classList.add('sola');
    const pareja = bloque.parentElement;
    if (bloque.matches('.opt') && pareja) {
      pareja.querySelectorAll('.opt').forEach(o => {
        if (o !== bloque) o.classList.add('opt-single');
      });
    }

    bloque.classList.add('oculto-domicilio');

    // Red de seguridad: si algo quedara a la vista —un enlace que
    // no caiga en ninguno de los bloques de arriba—, al menos no
    // lleva a pedir una visita.
    enlace.addEventListener('click', e => {
      e.preventDefault();
      avisoDomicilio().showModal();
    });
  });
}


/**
 * El aviso emergente de fin de año.
 *
 * Tres reglas, porque un emergente mal hecho espanta más de lo que
 * avisa:
 *  · Una sola vez por visitante. La marca lleva las fechas dentro, así
 *    que si el horario cambia vuelve a salir; si no cambia, no.
 *  · Solo en la portada, y solo mientras queden cierres por venir.
 *    Pasado el último día deja de salir sin que nadie lo quite.
 *  · Se cierra con la X, con Esc o tocando fuera, y no bloquea nada:
 *    el otro botón lleva directo a la agenda.
 */
function avisoFiestas() {
  const r = rangosCerrados();
  if (!r.length) return;

  // Solo en la portada. En las páginas internas estorba.
  const ruta = location.pathname.replace(/\/index\.html$/, '/');
  if (ruta !== '/' && !ruta.endsWith('/index.html')) return;

  // ¿Queda algún día de cierre por delante? Si ya pasaron todos, nada.
  const hoy = hoyGuatemala();
  if (!(CONFIG.cerrados || []).some(d => d >= hoy)) return;

  // Una vez por visitante, salvo que cambien las fechas.
  const marca = 'alervet-fiestas-' + (CONFIG.cerrados || []).join('');
  try { if (localStorage.getItem(marca)) return; } catch (err) {}

  const abiertos = diasAbiertosEntreCierres();
  const regreso  = diaDeRegreso();
  const largo = f => f.toLocaleDateString('es-GT',
    { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

  const dlg = document.createElement('dialog');
  dlg.className = 'aviso aviso-fiestas';
  dlg.setAttribute('aria-labelledby', 'aviso-fiestas-titulo');

  let medio = '';
  if (abiertos.length) {
    const nums = abiertos.map(f => f.getDate());
    const lista = nums.length === 1 ? String(nums[0])
                : nums.slice(0, -1).join(', ') + ' y ' + nums[nums.length - 1];
    const mes = abiertos[abiertos.length - 1].toLocaleDateString('es-GT', { month: 'long' });
    medio = `<p class="aviso-si">El ${lista} de ${mes} sí atendemos, en horario normal.</p>`;
  }

  dlg.innerHTML = `
    <button class="aviso-x" type="button" data-cerrar aria-label="Cerrar">&times;</button>
    <div class="aviso-cuerpo">
      <span class="aviso-icono" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="2"/>
          <path d="M16 3v4M8 3v4M3 11h18"/>
        </svg>
      </span>
      <h3 id="aviso-fiestas-titulo">Horario de fin de año</h3>
      <p>Estos días la clínica permanece cerrada:</p>
      <ul class="aviso-dias">${r.map(x => `<li>${textoRango(x)}</li>`).join('')}</ul>
      ${medio}
      ${regreso ? `<p class="aviso-regreso">Volvemos el ${largo(regreso)}.</p>` : ''}
      <div class="aviso-pie">
        <a class="btn btn-solid" href="#disponibilidad" data-cerrar>Ver horarios disponibles</a>
        <button class="btn btn-ghost" type="button" data-cerrar>Entendido</button>
      </div>
    </div>`;

  const cerrar = () => {
    try { localStorage.setItem(marca, '1'); } catch (err) {}
    dlg.close();
  };
  dlg.querySelectorAll('[data-cerrar]').forEach(b => b.addEventListener('click', cerrar));
  // Clic fuera de la tarjeta: el fondo es el propio dialog.
  dlg.addEventListener('click', e => { if (e.target === dlg) cerrar(); });
  // Esc lo cierra solo; hay que marcarlo igual para que no vuelva.
  dlg.addEventListener('close', () => {
    try { localStorage.setItem(marca, '1'); } catch (err) {}
  });

  document.body.append(dlg);
  // Un respiro para que no pelee con la carga de la portada.
  setTimeout(() => dlg.showModal(), 900);
}

/** La cinta de fiestas, encima del encabezado. */
function ponerCintaNavidad() {
  const cabecera = document.querySelector('.site-header');
  if (!cabecera || document.querySelector('.cinta-navidad')) return;

  const cinta = document.createElement('div');
  cinta.className = 'cinta-navidad';
  cinta.innerHTML =
    '<div class="wrap">' +
    // Un gorrito, que es más de temporada que una estrella.
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M5 16c0-6 3-11 7-11s7 5 7 11z" fill="#b8434f"/>' +
    '<rect x="3.5" y="15" width="17" height="3.6" rx="1.8" fill="currentColor"/>' +
    '<path d="M12 5c2-2.6 4.6-3.6 6.4-3-.5 2.4-2.2 3.8-4 4.4" fill="#b8434f"/>' +
    '<circle cx="19.4" cy="2.6" r="2" fill="currentColor"/></svg>' +
    '<span>Felices fiestas. <b>Revisa nuestros días de cierre</b> antes de agendar: ' +
    '<a href="#navidad">verlos aquí</a>.</span>' +
    '</div>';
  cabecera.parentNode.insertBefore(cinta, cabecera);
}

/** Dibuja una reseña aprobada. */
function tarjetaResena(r) {
  const n = Math.max(1, Math.min(5, Number(r.estrellas) || 5));

  const art = document.createElement('article');
  art.className = 'resena';

  const estrellas = document.createElement('div');
  estrellas.className = 'estrellas';
  estrellas.setAttribute('aria-label', n + ' de 5 estrellas');
  for (let i = 1; i <= 5; i++) {
    const e = document.createElement('i');
    e.textContent = '★';
    if (i > n) e.className = 'vacia';
    e.setAttribute('aria-hidden', 'true');
    estrellas.append(e);
  }

  const cita = document.createElement('blockquote');
  cita.textContent = r.comentario;

  const pie = document.createElement('div');
  pie.className = 'resena-pie';
  const quien = document.createElement('b');
  quien.textContent = r.nombre;
  pie.append(quien);
  if (r.mascota) {
    const m = document.createElement('span');
    m.textContent = 'Tutor de ' + r.mascota;
    pie.append(m);
  }

  art.append(estrellas, cita, pie);
  return art;
}

document.addEventListener('DOMContentLoaded', () => {

  /* ── Menú en celular ─────────────────────────────────────── */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');

  if (toggle && nav) {
    /* Antes esto tenía su propia medida, «max-width: 900px», distinta
       de la del CSS. Entre una y otra el desplegable se quedaba abierto
       para siempre. Ahora pregunta si el botón de hamburguesa está a la
       vista, que es la única fuente de verdad: el CSS decide dónde
       cambia el menú y el JavaScript obedece, sin poder desfasarse. */
    const esMovil = () => getComputedStyle(toggle).display !== 'none';

    const setMenu = (abierto) => {
      toggle.setAttribute('aria-expanded', String(abierto));
      nav.hidden = !abierto;
    };

    // El menú arranca cerrado en celular y siempre visible en escritorio.
    const sincronizar = () => setMenu(!esMovil());
    sincronizar();
    window.addEventListener('resize', sincronizar);

    toggle.addEventListener('click', () => {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Al tocar un enlace, el menú se cierra solo.
    nav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => { if (esMovil()) setMenu(false); });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && esMovil() && !nav.hidden) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  /* ── Indicador de abierto / cerrado ──────────────────────── */
  document.querySelectorAll('[data-status]').forEach(el => {
    const { abierto, texto } = estadoActual();
    el.textContent = texto;
    el.classList.add(abierto ? 'open' : 'shut');
  });

  /* ── Enlaces de WhatsApp ─────────────────────────────────── */
  document.querySelectorAll('[data-wa]').forEach(el => {
    el.href = waLink(el.dataset.wa || 'Hola, quiero agendar una cita para mi mascota.');
  });

  /* ── Formularios ─────────────────────────────────────────
     Sin servidor todavía: los datos se arman como un mensaje de
     WhatsApp para no perder ninguna solicitud mientras se decide
     el alojamiento definitivo.
     ------------------------------------------------------- */
  document.querySelectorAll('form[data-wa-form]').forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      const datos = new FormData(form);
      const lineas = [form.dataset.waForm];

      for (const [campo, valor] of datos.entries()) {
        const texto = String(valor).trim();
        if (!texto) continue;
        const label = form.querySelector(`[name="${campo}"]`)
          ?.closest('.field')?.querySelector('label')?.textContent
          .replace('*', '').trim() || campo;
        lineas.push(`${label}: ${texto}`);
      }

      abrirWhatsApp(waLink(lineas.join('\n')), form);
    });
  });

  /* ── Calculadora del traslado ────────────────────────────── */
  document.querySelectorAll('[data-calc]').forEach(iniciarCalculadora);

  /* ── Disponibilidad y reservas ───────────────────────────── */
  iniciarReserva();
  document.querySelectorAll('[data-agenda]').forEach(iniciarAgenda);

  /* ── Video de la doctora ─────────────────────────────────── */
  /* La miniatura es un botón. El archivo pesa 14 MB, así que no se
     descarga nada hasta que la persona decide verlo. */
  document.querySelectorAll('.video-play').forEach(boton => {
    boton.addEventListener('click', () => {
      const video = document.createElement('video');
      video.src = boton.dataset.video;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.setAttribute('width', '1080');
      video.setAttribute('height', '1780');
      boton.replaceWith(video);
      video.focus();
    });
  });

  iniciarSuspensionDomicilio();
  iniciarPedido();
  iniciarInscripcion();
  ponerCuentaCohetes();

  /* ── Temporada de cohetes ────────────────────────────────
     Igual que lo navideño: el enlace del menú y el bloque de la
     portada viven entre dos fechas y se apagan solos. La página
     flores-de-bach.html no se esconde, porque en Guatemala hay
     cohetes fuera de diciembre y el enlace que la clínica mande
     por WhatsApp tiene que seguir sirviendo en marzo.
     --------------------------------------------------------- */
  if (esTemporadaCohetes()) {
    document.querySelectorAll('.solo-cohetes').forEach(el => { el.hidden = false; });
  }

  /* ── Navidad ─────────────────────────────────────────────
     El adorno vive entre dos fechas y se apaga solo. Fuera de
     temporada no se agrega la clase, así que la sección y la
     cinta siguen ocultas por CSS y nadie tiene que acordarse
     de quitarlas en enero.
     --------------------------------------------------------- */
  if (esNavidad()) {
    document.body.classList.add('navidad');
    document.querySelectorAll('.solo-navidad').forEach(el => { el.hidden = false; });

    // Los días cerrados se escriben solos desde CONFIG, para que la
    // lista y lo que bloquea la agenda no puedan contradecirse.
    const lista = document.querySelector('[data-dias-cerrados]');
    if (lista) {
      rangosCerrados().forEach(r => {
        const li = document.createElement('li');
        li.textContent = textoRango(r);
        lista.append(li);
      });
    }

    // Los días que sí se atiende en medio, para que nadie suponga que
    // son dos semanas seguidas de cierre.
    const abiertos = document.querySelector('[data-abiertos]');
    if (abiertos) {
      const d = diasAbiertosEntreCierres();
      if (d.length) {
        const mes = d[d.length - 1].toLocaleDateString('es-GT', { month: 'long' });
        const nums = d.map(f => f.getDate());
        const lista = nums.length === 1 ? String(nums[0])
                    : nums.slice(0, -1).join(', ') + ' y ' + nums[nums.length - 1];
        abiertos.textContent = `El ${lista} de ${mes} sí atendemos, en horario normal.`;
        abiertos.hidden = false;
      }
    }

    // Cuándo vuelven. Es el dato que la gente busca en este bloque.
    const regreso = document.querySelector('[data-regreso]');
    if (regreso) {
      const f = diaDeRegreso();
      if (f) {
        regreso.textContent = 'Volvemos el ' + f.toLocaleDateString('es-GT',
          { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '') + '.';
        regreso.hidden = false;
      }
    }

    ponerCintaNavidad();
    avisoFiestas();

    // La foto de portada, en versión de temporada. Se cambia desde
    // aquí y no en el HTML porque depende de la fecha.
    const portada = document.querySelector('.hero-foto > img');
    if (portada) {
      portada.src = 'assets/img/portada-navidad.webp';
      portada.width = 2000;
      portada.height = 667;
      portada.alt = 'Perro shih tzu con cuernos de reno y moño verde, ' +
                    'junto a un árbol de Navidad y regalos';
    }

    // El ícono de la pestaña, en versión de temporada. Se cambia desde
    // aquí y no en el HTML porque depende de la fecha.
    const icono = document.querySelector('link[rel="icon"]');
    if (icono) icono.href = 'assets/img/favicon-navidad.svg';
  }

  /* ── Reseñas ─────────────────────────────────────────────
     Las aprobadas se piden al mismo script. Si no responde, se
     queda el aviso de que todavía no hay ninguna, que es mejor
     que un hueco o un error.
     --------------------------------------------------------- */
  const cajaResenas = document.querySelector('[data-resenas]');
  if (cajaResenas && CONFIG.reservas.endpoint) {
    fetch(CONFIG.reservas.endpoint + '?accion=resenas')
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        if (!d || !d.ok || !Array.isArray(d.resenas) || !d.resenas.length) return;
        cajaResenas.textContent = '';
        d.resenas.forEach(r => cajaResenas.append(tarjetaResena(r)));
        cajaResenas.hidden = false;
        const vacio = document.querySelector('[data-resenas-vacio]');
        if (vacio) vacio.hidden = true;
      })
      .catch(err => console.warn('[Alervet] No se pudieron cargar las reseñas:', err));
  }

  const formResena = document.querySelector('[data-form-resena]');
  if (formResena) {
    formResena.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!formResena.reportValidity()) return;

      const error = formResena.querySelector('[data-error]');
      const boton = formResena.querySelector('button[type="submit"]');
      const texto = boton.textContent;
      error.hidden = true;
      boton.setAttribute('aria-busy', 'true');
      boton.textContent = 'Enviando…';

      const datos = Object.fromEntries(
        [...new FormData(formResena).entries()].map(([k, v]) => [k, String(v).trim()])
      );

      try {
        const r = await fetch(CONFIG.reservas.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ accion: 'resena', ...datos })
        });
        const resp = await r.json();
        if (!resp.ok) throw new Error(resp.mensaje || 'No se pudo enviar.');

        formResena.hidden = true;
        document.querySelector('[data-resena-ok]').hidden = false;
      } catch (err) {
        error.textContent = err.message ||
          'No pudimos enviar tu opinión. Intenta de nuevo o escríbenos por WhatsApp.';
        error.hidden = false;
      } finally {
        boton.removeAttribute('aria-busy');
        boton.textContent = texto;
      }
    });
  }

  /* ── Conteo de atenciones ────────────────────────────────
     Los números de la franja vienen escritos en el HTML con el
     último conteo verificado. Si el script del calendario responde,
     se reemplazan por los de ayer al cierre. Si no responde, se
     quedan los escritos: la franja nunca aparece vacía ni en cero.
     --------------------------------------------------------- */
  const casillas = document.querySelectorAll('[data-conteo]');
  if (casillas.length && CONFIG.reservas.endpoint) {
    fetch(CONFIG.reservas.endpoint + '?accion=conteo')
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        if (!d || !d.ok) return;
        casillas.forEach(el => {
          const n = d[el.dataset.conteo];
          if (typeof n === 'number' && n > 0) el.textContent = n.toLocaleString('es-GT');
        });
        const sello = document.querySelector('[data-conteo-fecha]');
        // fechaLarga() no lleva año, y aquí el año importa.
        if (sello && d.hasta) {
          sello.textContent = new Date(d.hasta + 'T12:00:00')
            .toLocaleDateString('es-GT', { day: 'numeric', month: 'long', year: 'numeric' });
        }
      })
      .catch(err => console.warn('[Alervet] No se pudo actualizar el conteo:', err));
  }

  /* ── El flotante cede el paso ────────────────────────────
     Va fijo abajo a la derecha, así que a ciertas alturas queda
     justo encima de algo de la página. Mientras eso pase se
     desvanece: un botón de WhatsApp que tapa uno de agendar cuesta
     citas, y uno que tapa la cuenta regresiva deja el aviso a
     medias.
     --------------------------------------------------------- */
  const flotante = document.querySelector('.wa-float');
  if (flotante) {
    // Botones, y también lo que hay que poder leer entero.
    const PULSABLES = '.btn, .slot, .ev-opcion, .bifurca-op, .video-play, .cuenta';
    const MARGEN = 10;
    let pedido = false;

    function revisarFlotante() {
      pedido = false;
      const f = flotante.getBoundingClientRect();
      let choca = false;
      for (const el of document.querySelectorAll(PULSABLES)) {
        const c = el.getBoundingClientRect();
        if (c.width < 2 || c.bottom < 0 || c.top > window.innerHeight) continue;
        if (c.right > f.left - MARGEN && c.left < f.right + MARGEN &&
            c.bottom > f.top - MARGEN && c.top < f.bottom + MARGEN) { choca = true; break; }
      }
      flotante.classList.toggle('cede', choca);
    }

    const pedirRevision = () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(revisarFlotante);
    };
    window.addEventListener('scroll', pedirRevision, { passive: true });
    window.addEventListener('resize', pedirRevision);
    revisarFlotante();
  }

  /* ── Año en el pie ───────────────────────────────────────── */
  document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });
});
