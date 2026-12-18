// Admisiones: del anuncio al alumno. Reglas puras, sin pantalla. Las horas se guardan en milisegundos UTC.
export const MIN = 60000;
export const HORA = 60 * MIN;
export const ETAPAS = ['Registro', 'Primera llamada', 'Seguimiento', 'Prueba', 'Segunda llamada', 'Propuesta', 'Acceso intermedio', 'Alumno'];
export const LIMITE_LLAMADA = 12; // horas para volver a llamar al terminar la prueba
export const LIMITE_PRUEBA = 3; // horas de acceso desde que entra
const VIGENCIA_SIN_USO = 24; // horas para estrenar la clave
const DURACION_LLAMADA = 30 * MIN;
const INTENTOS = 3;
const CLIENTE = { abre: 9, cierra: 20 }; // horario en que aceptamos llamar, en la hora del cliente

export const ASESORES = [
  { id: 'mx', nombre: 'Asesora en Culiacán', zona: 'America/Mazatlan', idiomas: ['es'], abre: 9, cierra: 18 },
  { id: 'es', nombre: 'Asesor en Barcelona', zona: 'Europe/Madrid', idiomas: ['es'], abre: 9, cierra: 18 },
  { id: 'br', nombre: 'Asesora en São Paulo', zona: 'America/Sao_Paulo', idiomas: ['pt', 'es'], abre: 9, cierra: 18 },
];
export const DOCUMENTOS = ['Identificación', 'Acta de nacimiento', 'Título anterior', 'Fotografía'];
export const OFERTA = [
  { id: 'requisitos', texto: 'Documentos que debe entregar' },
  { id: 'costos', texto: 'Costos y formas de pago' },
  { id: 'promocion', texto: 'Promoción del mes: 10 % menos', rebaja: 10 },
  { id: 'convenio', texto: 'Descuento por convenio: 15 % menos', rebaja: 15 },
  { id: 'cupon', texto: 'Cupón de 50 puntos', fijo: 50 },
];
export const INSCRIPCION = 1000; // puntos inventados, no dinero
export const ACTIVIDADES = ['Foro de presentación', 'Ensayo del tema 1', 'Examen del capítulo 1'];
/** Contenido del campus. El tema 1 es la única clase abierta durante la prueba. */
export const CAMPUS = [
  { id: 'objetivos', texto: 'Objetivos generales de la carrera', tipo: 'temario' },
  { id: 'materias', texto: 'Temas de todas las materias', tipo: 'temario' },
  { id: 's1m1c1t1', texto: 'Semestre 1, materia 1, capítulo 1, tema 1', tipo: 'clase' },
  { id: 's1m1c1t2', texto: 'Semestre 1, materia 1, capítulo 1, tema 2', tipo: 'clase' },
  { id: 's1m2', texto: 'Semestre 1, materia 2', tipo: 'clase' },
  { id: 'entregas', texto: 'Entregar tareas y acreditar', tipo: 'entrega' },
];

/* ---------- Horarios ---------- */
const formatos = new Map();
/** Día de la semana (0 domingo) y hora decimal en la zona indicada. Respeta horarios de verano. */
export function local(t, zona) {
  if (!formatos.has(zona)) formatos.set(zona, new Intl.DateTimeFormat('en-US', { timeZone: zona, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }));
  const p = Object.fromEntries(formatos.get(zona).formatToParts(t).map((x) => [x.type, x.value]));
  return { dia: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), hora: Number(p.hour) + Number(p.minute) / 60 };
}
const cabe = ({ hora }, { abre, cierra }) => hora >= abre && hora + DURACION_LLAMADA / HORA <= cierra;
const atiende = (a, t) => { const l = local(t, a.zona); return l.dia > 0 && l.dia < 6 && cabe(l, a); };
const distancia = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 24 - d); };

/**
 * Busca un espacio libre del asesor que también sea buena hora para el cliente.
 * Con `preferida` elige el más cercano a esa hora local; sin ella, el primero.
 */
export function buscarEspacio({ desde, horas, zona, asesor, citas = [], preferida = null }) {
  const inicio = Math.ceil(desde / (15 * MIN)) * 15 * MIN;
  let mejor = null;
  for (let t = inicio; t <= desde + horas * HORA; t += 15 * MIN) {
    const cliente = local(t, zona);
    if (!cabe(cliente, CLIENTE) || !atiende(asesor, t)) continue;
    if (citas.some((c) => c.asesor === asesor.id && Math.abs(c.inicio - t) < DURACION_LLAMADA)) continue;
    if (preferida === null) return t;
    const lejos = distancia(cliente.hora, preferida);
    if (!mejor || lejos < mejor.lejos) mejor = { t, lejos };
  }
  return mejor?.t ?? null;
}

/* ---------- Entrada de leads ---------- */
const PAISES = { MX: ['México', 'America/Mexico_City', 'es'], CO: ['Colombia', 'America/Bogota', 'es'], ES: ['España', 'Europe/Madrid', 'es'], BR: ['Brasil', 'America/Sao_Paulo', 'pt'] };
/** Meta y Google mandan los mismos datos con formas distintas. Aquí quedan iguales. */
export function normalizar(origen, aviso) {
  let d;
  if (origen === 'Meta') d = Object.fromEntries((aviso.field_data ?? []).map((c) => [c.name, c.values?.[0]]));
  else if (origen === 'Google') {
    const c = Object.fromEntries((aviso.user_column_data ?? []).map((x) => [x.column_id, x.string_value]));
    d = { full_name: c.FULL_NAME, email: c.EMAIL, phone_number: c.PHONE_NUMBER, country: c.COUNTRY };
  } else throw new Error('Origen desconocido');
  const pais = PAISES[d.country];
  const correo = (d.email ?? '').trim().toLowerCase();
  if (!d.full_name || !/^\S+@\S+\.\S+$/.test(correo) || !pais) throw new Error('Lead incompleto');
  return { nombre: d.full_name.trim(), correo, telefono: (d.phone_number ?? '').replace(/[^\d+]/g, ''), pais: pais[0], zona: pais[1], idioma: pais[2], origen };
}

/* ---------- Permisos del campus ---------- */
export function nivel(exp, ahora) {
  if (exp.etapa === 7) return 'alumno';
  if (exp.etapa === 6) return 'intermedio';
  if (exp.etapa === 3 && exp.acceso?.entro && ahora < exp.acceso.vence) return 'prueba';
  return 'ninguno';
}
export function puede(n, recurso) {
  const r = CAMPUS.find((x) => x.id === recurso);
  if (!r) return false;
  if (n === 'alumno') return true;
  if (n === 'intermedio') return r.tipo === 'temario';
  if (n === 'prueba') return r.id === 's1m1c1t1';
  return false;
}
export function total(elegidas) {
  const o = OFERTA.filter((x) => elegidas.includes(x.id));
  const rebaja = o.reduce((s, x) => s + (x.rebaja ?? 0), 0);
  return INSCRIPCION * (1 - rebaja / 100) - o.reduce((s, x) => s + (x.fijo ?? 0), 0);
}
function clave() {
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(10)), (n) => letras[n % letras.length]).join('');
}

/* ---------- Proceso ---------- */
export class Admisiones {
  constructor(inicio) { this.ahora = inicio; this.expedientes = []; this.bitacora = []; this.folio = 1; }
  get citas() { return this.expedientes.filter((e) => e.cita).map((e) => e.cita); }
  buscar(folio) { return this.expedientes.find((e) => e.folio === folio); }
  anotar(exp, texto, tipo = 'auto') { this.bitacora.unshift({ t: this.ahora, folio: exp.folio, nombre: exp.nombre, texto, tipo }); }
  exigir(exp, etapa, ok = true) { if (exp.cerrado || exp.etapa !== etapa || !ok) throw new Error('Ese paso no corresponde'); }

  recibir(origen, aviso) {
    const d = normalizar(origen, aviso);
    const previo = this.expedientes.find((e) => e.correo === d.correo);
    if (previo) { this.anotar(previo, `Volvió a llegar desde ${origen}. Se reconoció el correo y no se duplicó.`); return previo; }
    const exp = { folio: this.folio++, ...d, llego: this.ahora, etapa: 0, asesor: null, cita: null, llamando: false, intentos: 0, acceso: null, oferta: null, pagado: false, documentos: [], avances: [], cerrado: '' };
    this.expedientes.push(exp);
    this.anotar(exp, `Lead de ${origen} registrado con los datos del anuncio.`);
    exp.etapa = 1;
    this.agendar(exp, this.ahora, 96);
    return exp;
  }
  agendar(exp, desde, horas, preferida = null, margen = 0) {
    const aptos = ASESORES.filter((a) => a.idiomas.includes(exp.idioma));
    const asignado = aptos.find((a) => a.id === exp.asesor);
    const buscar = (a, h) => ({ a, t: buscarEspacio({ desde: desde + margen, horas: h - margen / HORA, zona: exp.zona, asesor: a, citas: this.citas, preferida }) });
    let op = asignado ? [buscar(asignado, horas)].filter((x) => x.t !== null) : [];
    if (!op.length) op = aptos.map((a) => buscar(a, horas)).filter((x) => x.t !== null);
    let fuera = false;
    if (!op.length) { // fin de semana o noche: se avisa y se toma el primer espacio posible
      fuera = true; preferida = null;
      op = aptos.map((a) => buscar(a, 120)).filter((x) => x.t !== null);
    }
    op.sort((x, y) => x.t - y.t);
    const { a, t } = op[0];
    const cambio = exp.asesor && exp.asesor !== a.id;
    exp.asesor = a.id;
    exp.cita = { asesor: a.id, inicio: t, folio: exp.folio, fuera };
    this.anotar(exp, `Llamada programada en el marcador con: ${a.nombre}.${cambio ? ' El asesor asignado no tenía espacio.' : ''}`);
    if (fuera) this.anotar(exp, `No hubo espacio dentro de ${horas} horas. Se avisó a coordinación.`, 'alerta');
  }
  /** Próximo hecho programado de todos los expedientes. */
  proximo() {
    const lista = [];
    for (const e of this.expedientes) {
      if (e.cerrado) continue;
      if (e.cita && !e.llamando) lista.push({ t: e.cita.inicio, e, tipo: 'llamar' });
      if (e.etapa === 3 && e.acceso) lista.push({ t: e.acceso.vence, e, tipo: 'vencer' });
    }
    return lista.sort((a, b) => a.t - b.t)[0] ?? null;
  }
  avanzarA(t) {
    for (let p = this.proximo(); p && p.t <= t; p = this.proximo()) {
      this.ahora = Math.max(this.ahora, p.t);
      if (p.tipo === 'llamar') { p.e.llamando = true; this.anotar(p.e, 'El marcador llama y abre la ficha al asesor.'); } else this.vencer(p.e);
    }
    this.ahora = Math.max(this.ahora, t);
  }
  vencer(exp) {
    const uso = exp.acceso.entro;
    exp.acceso.clave = null; // la clave deja de existir
    exp.etapa = 4; exp.intentos = 0;
    this.anotar(exp, uso ? 'Terminó la prueba. El acceso se cerró solo.' : 'La clave venció sin usarse. El acceso se cerró solo.');
    this.agendar(exp, this.ahora, LIMITE_LLAMADA, local(exp.llego, exp.zona).hora, 15 * MIN);
  }
  resultado(exp, r) {
    if (!exp.llamando || ![1, 4].includes(exp.etapa) || !['si', 'no', 'sin'].includes(r)) throw new Error('No hay llamada en curso');
    exp.llamando = false; exp.cita = null;
    if (r === 'sin') {
      exp.intentos += 1;
      this.anotar(exp, `No contestó. Intento ${exp.intentos} de ${INTENTOS}.`, 'persona');
      if (exp.intentos >= INTENTOS) exp.cerrado = 'No se pudo contactar';
      else this.agendar(exp, this.ahora + 2 * HORA, exp.etapa === 4 ? LIMITE_LLAMADA : 96);
    } else if (r === 'no') { exp.cerrado = 'No le interesa por ahora'; this.anotar(exp, 'Se cierra el expediente y se conserva el motivo.', 'persona'); } else {
      this.anotar(exp, exp.etapa === 1 ? 'Recibió información. Se abrió su ficha de seguimiento.' : 'Confirmó que quiere ingresar.', 'persona');
      exp.etapa += 1;
    }
  }
  confirmar(exp, horas = LIMITE_PRUEBA) {
    this.exigir(exp, 2, horas >= 2 && horas <= LIMITE_PRUEBA);
    exp.etapa = 3;
    exp.acceso = { usuario: `prueba-${String(exp.folio).padStart(4, '0')}`, clave: clave(), horas, entro: null, vence: this.ahora + VIGENCIA_SIN_USO * HORA };
    this.anotar(exp, `Usuario y clave temporal enviados por correo. Duran ${horas} horas desde que entra.`);
  }
  entrar(exp) {
    this.exigir(exp, 3, exp.acceso && !exp.acceso.entro && this.ahora < exp.acceso.vence);
    exp.acceso.entro = this.ahora; exp.acceso.vence = this.ahora + exp.acceso.horas * HORA;
    this.anotar(exp, 'Entró al campus. Solo tiene abierto el tema 1.', 'persona');
  }
  proponer(exp, elegidas) {
    this.exigir(exp, 5, elegidas.includes('requisitos') && elegidas.includes('costos'));
    exp.oferta = { elegidas: OFERTA.filter((o) => elegidas.includes(o.id)).map((o) => o.id), total: total(elegidas) };
    this.anotar(exp, 'Correo enviado con lo que marcó el asesor.');
  }
  pagar(exp) {
    this.exigir(exp, 5, exp.oferta);
    exp.pagado = true; exp.etapa = 6;
    this.anotar(exp, 'Pago acreditado. Se abrió el acceso intermedio, sin clases.');
  }
  entregar(exp, doc) {
    this.exigir(exp, 6, DOCUMENTOS.includes(doc) && !exp.documentos.includes(doc));
    exp.documentos.push(doc);
    this.anotar(exp, `Documento recibido: ${doc.toLowerCase()}.`, 'persona');
    if (DOCUMENTOS.every((d) => exp.documentos.includes(d))) { exp.etapa = 7; this.anotar(exp, 'Expediente completo. Ya es alumno y se abrieron sus clases.'); }
  }
  /** Aviso del campus. Si se repite, no se cuenta dos veces; si cambia la nota, se actualiza. */
  sincronizar(exp, { actividad, nota }) {
    this.exigir(exp, 7, ACTIVIDADES.includes(actividad) && nota >= 0 && nota <= 10);
    const previo = exp.avances.find((a) => a.actividad === actividad);
    if (previo?.nota === nota) return false;
    if (previo) previo.nota = nota; else exp.avances.push({ actividad, nota });
    this.anotar(exp, `Calificación copiada de Moodle a Odoo: ${actividad.toLowerCase()}, ${nota}.`);
    return true;
  }
}

/* ---------- Leads ficticios, con la forma en que los manda cada plataforma ---------- */
const meta = (id, n, c, t, p) => ['Meta', { leadgen_id: id, field_data: [['full_name', n], ['email', c], ['phone_number', t], ['country', p]].map(([name, v]) => ({ name, values: [v] })) }];
const google = (id, n, c, t, p) => ['Google', { lead_id: id, user_column_data: [['FULL_NAME', n], ['EMAIL', c], ['PHONE_NUMBER', t], ['COUNTRY', p]].map(([column_id, string_value]) => ({ column_id, string_value })) }];
export const LEADS = [
  meta('m-001', 'Laura Ejemplo', 'laura@example.com', '555 0101', 'CO'),
  google('g-001', 'Andrés Muestra', 'andres@example.com', '555 0102', 'ES'),
  meta('m-002', 'Beatriz Modelo', 'beatriz@example.com', '555 0103', 'BR'),
  google('g-002', 'Diego Prueba', 'diego@example.com', '555 0104', 'MX'),
];
