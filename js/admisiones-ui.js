import { $, el, boton } from './barra.js';
import { Admisiones, ETAPAS, ASESORES, DOCUMENTOS, OFERTA, ACTIVIDADES, CAMPUS, LEADS, HORA, nivel, puede, total } from './admisiones.js';
const INICIO = Date.UTC(2027, 1, 2, 16, 0);
const CASA = 'America/Mazatlan';
const fecha = (t, zona = CASA) => new Intl.DateTimeFormat('es-MX', { timeZone: zona, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t).replace(',', '');
const solo = (t, zona) => new Intl.DateTimeFormat('es-MX', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);
const pesos = (n) => `${n.toLocaleString('es-MX')} pts`;
let a; let elegido; let marcadas; let horas;

function iniciar() { a = new Admisiones(INICIO); marcadas = new Set(['requisitos', 'costos']); horas = 3; elegido = a.recibir(...LEADS[0]).folio; ver(); }
const hacer = (f) => () => { f(); ver(); };
function elegir(folio) { if (folio !== elegido) { elegido = folio; marcadas = new Set(['requisitos', 'costos']); } }
function casilla(texto, puesta, cambio) {
  const l = el('label', 'interruptor'); const i = el('input'); i.type = 'checkbox'; i.checked = puesta; i.addEventListener('change', () => cambio(i.checked)); l.append(i, el('span', '', texto)); return l;
}
/** Lo que toca hacer ahora: título, explicación y mandos. */
function paso(e) {
  const asesor = ASESORES.find((s) => s.id === e.asesor);
  if (e.cerrado) return ['Expediente cerrado', `${e.cerrado}. El historial se conserva.`, []];
  if (e.llamando) return [`${asesor.nombre} está en la llamada`, e.etapa === 1 ? 'Le explica la carrera y escucha qué busca. ¿Cómo terminó?' : 'Ya conoció el campus. ¿Qué decidió?',
    [boton(e.etapa === 1 ? 'Le interesa' : 'Quiere ingresar', hacer(() => a.resultado(e, 'si')), 'lleno'), boton('No contestó', hacer(() => a.resultado(e, 'sin'))), boton('No le interesa', hacer(() => a.resultado(e, 'no')))]];
  if (e.cita) {
    const { inicio, fuera } = e.cita;
    return ['Llamada programada', `${asesor.nombre}, a las ${solo(inicio, asesor.zona)} de su horario. Para ${e.nombre} serán las ${solo(inicio, e.zona)}. ${fuera ? 'No había espacio antes, así que coordinación ya recibió el aviso.' : ''}`, [boton('Ir a la hora de la llamada', hacer(() => a.avanzarA(inicio)), 'lleno')]];
  }
  if (e.etapa === 2) {
    const grupo = el('fieldset', 'roles'); grupo.append(el('legend', '', 'Duración de la clave'));
    for (const h of [2, 3]) { const l = el('label'); const i = el('input'); i.type = 'radio'; i.name = 'horas'; i.checked = h === horas; i.addEventListener('change', () => { horas = h; }); l.append(i, `${h} horas`); grupo.append(l); }
    return ['Esperando su confirmación', 'Si confirma, el sistema crea su usuario y una clave temporal.', [grupo, boton('El interesado confirma', hacer(() => a.confirmar(e, horas)), 'lleno')]];
  }
  if (e.etapa === 3) {
    const { acceso } = e;
    if (!acceso.entro) return ['Clave temporal enviada', `Usuario: ${acceso.usuario}. Clave: ${acceso.clave}. Si no entra antes del ${fecha(acceso.vence)}, vence.`, [boton('Entrar al campus', hacer(() => a.entrar(e)), 'lleno')]];
    const min = Math.round((acceso.vence - a.ahora) / 60000);
    return ['Está probando el campus', `Le quedan ${Math.floor(min / 60)} h ${min % 60} min. Puede ver el tema 1 y nada más.`, [boton('Terminar el tiempo de prueba', hacer(() => a.avanzarA(acceso.vence)), 'lleno')]];
  }
  if (e.etapa === 5 && !e.oferta) {
    const caja = el('div'); const suma = el('p', 'dato-grande'); const sumar = () => { suma.textContent = `Inscripción: ${pesos(total([...marcadas]))}`; };
    for (const o of OFERTA) { const fija = ['requisitos', 'costos'].includes(o.id); const l = casilla(o.texto, marcadas.has(o.id), (si) => { if (si) marcadas.add(o.id); else marcadas.delete(o.id); sumar(); }); if (fija) l.querySelector('input').disabled = true; caja.append(l); }
    sumar(); caja.append(suma);
    return ['Marca lo que recibirá por correo', 'El asesor hace clic y el correo se arma solo.', [caja, boton('Enviar correo', hacer(() => a.proponer(e, [...marcadas])), 'lleno')]];
  }
  if (e.etapa === 5) return ['Propuesta enviada', `${e.nombre} recibió: ${e.oferta.elegidas.map((id) => OFERTA.find((o) => o.id === id).texto.toLowerCase()).join('; ')}. Total: ${pesos(e.oferta.total)}.`, [boton('Acreditar pago', hacer(() => a.pagar(e)), 'lleno')]];
  if (e.etapa === 6) return ['Pagó, pero aún no es alumno', 'Ya ve temas y objetivos. Las clases se abren cuando entregue todo.', DOCUMENTOS.map((d) => { const b = boton(e.documentos.includes(d) ? `${d}: recibido` : `Cargar ${d.toLowerCase()}`, hacer(() => a.entregar(e, d))); b.disabled = e.documentos.includes(d); return b; })];
  const falta = ACTIVIDADES.find((x) => !e.avances.some((v) => v.actividad === x));
  const notas = el('table', 'cuentas'); notas.append(el('caption', '', 'Avance visible en Odoo'));
  for (const x of ACTIVIDADES) { const tr = el('tr'); const th = el('th', '', x); th.scope = 'row'; tr.append(th, el('td', '', String(e.avances.find((v) => v.actividad === x)?.nota ?? 'Pendiente'))); notas.append(tr); }
  return ['Ya es alumno', 'Moodle registra cada calificación y Odoo la muestra a la escuela.', [notas, ...(falta ? [boton(`Calificar en Moodle: ${falta.toLowerCase()}`, hacer(() => a.sincronizar(e, { actividad: falta, nota: 8 + ACTIVIDADES.indexOf(falta) % 3 })), 'lleno')] : [])]];
}
function ver() {
  const e = a.buscar(elegido);
  $('hora').textContent = fecha(a.ahora);
  const p = a.proximo(); const espera = a.expedientes.find((x) => x.llamando);
  $('siguiente').disabled = !p;
  $('pendiente').textContent = espera ? `Hay una llamada en curso con ${espera.nombre}.` : p ? `Sigue: ${p.tipo === 'llamar' ? 'llamar a' : 'cerrar el acceso de'} ${p.e.nombre}, ${fecha(p.t)}.` : 'Nada programado. Elige un expediente y da el siguiente paso.';
  const libre = LEADS[a.expedientes.length]; $('nuevo').disabled = !libre; $('nuevo').textContent = libre ? `Recibir lead de ${libre[0]}` : 'Ya llegaron todos';
  $('lista').replaceChildren(...a.expedientes.map((x) => {
    const li = el('li'); const b = boton(x.nombre, () => { elegir(x.folio); ver(); }); b.setAttribute('aria-pressed', String(x.folio === elegido));
    li.append(b, el('span', 'dato', x.cerrado ? 'Cerrado' : ETAPAS[x.etapa]), el('span', 'explica', `${x.origen}, ${x.pais}. Allá son las ${solo(a.ahora, x.zona)}.`)); return li;
  }));
  $('etapas').replaceChildren(...ETAPAS.map((t, i) => { const li = el('li', i < e.etapa ? 'hecha' : i === e.etapa ? 'actual' : '', t); if (i === e.etapa) li.setAttribute('aria-current', 'step'); return li; }));
  const [titulo, texto, mandos] = paso(e);
  $('quien').textContent = `${e.nombre}, folio ${e.folio}`; $('titulo').textContent = titulo; $('texto').textContent = texto; $('mandos').replaceChildren(...mandos);
  const n = nivel(e, a.ahora);
  $('nivel').textContent = { ninguno: 'Sin acceso en este momento.', prueba: 'Acceso de prueba.', intermedio: 'Acceso intermedio.', alumno: 'Acceso de alumno.' }[n];
  $('campus').replaceChildren(...CAMPUS.map((r) => { const ok = puede(n, r.id); const li = el('li', ok ? 'abierto' : ''); li.append(el('strong', '', r.texto), el('span', 'dato', ok ? 'Abierto' : 'Cerrado')); return li; }));
  $('bitacora').replaceChildren(...a.bitacora.map((b) => { const li = el('li'); li.dataset.tipo = b.tipo; li.append(el('span', 'dato', fecha(b.t)), el('strong', '', `${b.nombre}. `), b.texto); return li; }));
  const i = LEADS.findIndex(([, aviso]) => JSON.stringify(aviso).includes(e.correo));
  $('crudo').textContent = JSON.stringify(LEADS[i][1], null, 2);
  $('limpio').textContent = JSON.stringify({ nombre: e.nombre, correo: e.correo, telefono: e.telefono, pais: e.pais, zona: e.zona, idioma: e.idioma, origen: e.origen }, null, 2);
  $('repetir').onclick = hacer(() => a.recibir(...LEADS[i]));
}
$('nuevo').addEventListener('click', () => { const l = LEADS[a.expedientes.length]; if (l) { elegir(a.recibir(...l).folio); ver(); } });
$('siguiente').addEventListener('click', () => { const p = a.proximo(); if (p) { elegir(p.e.folio); a.avanzarA(p.t); ver(); } });
$('una').addEventListener('click', hacer(() => a.avanzarA(a.ahora + HORA)));
$('reiniciar').addEventListener('click', iniciar);
iniciar();
