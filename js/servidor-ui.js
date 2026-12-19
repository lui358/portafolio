import { $, el, boton } from './barra.js';
import { Servidor } from './servidor.js';
let s; let pos; let mensaje;
const entrada = $('orden'); const pantalla = $('pantalla');

function escribir(texto, clase) { if (texto) pantalla.append(el('div', clase, texto)); pantalla.scrollTop = pantalla.scrollHeight; }
function correr(linea) {
  escribir(`luis@servidor-demo:~$ ${linea}`, 'orden');
  const antes = s.misiones.filter((m) => m.hecha).length;
  const r = s.ejecutar(linea);
  if (r.limpiar) pantalla.replaceChildren(); else escribir(r.salida, r.error ? 'falla' : '');
  const hechas = s.misiones.filter((m) => m.hecha).length;
  if (hechas > antes) escribir(hechas === 3 ? 'Los tres pendientes quedaron resueltos.' : 'Pendiente resuelto.', 'logro');
  pos = s.historial.length; mensaje = ''; ver();
}
function ver() {
  $('misiones').replaceChildren(...s.misiones.map((m) => {
    const li = el('li', m.hecha ? 'hecha' : ''); li.append(el('strong', '', m.titulo), el('span', 'dato', m.hecha ? 'Resuelto' : 'Pendiente'), el('span', 'explica', m.texto)); return li;
  }));
  const p = s.pista();
  $('pista').replaceChildren(...(p ? [el('p', '', p[1]), boton(p[0], () => correr(p[0]), 'codigo')] : [el('p', '', 'No queda nada pendiente. Puedes seguir explorando o empezar de nuevo.')]));
  const uso = Math.round((s.usado / 60) * 100);
  const fila = (nombre, valor, explica, bajo) => { const li = el('li'); li.dataset.bajo = bajo; li.append(el('strong', '', nombre), el('span', 'dato-grande', valor), el('span', 'explica', explica)); return li; };
  $('estado').replaceChildren(
    fila('Sistema de la escuela', s.odoo ? 'Funciona' : 'Detenido', s.odoo ? 'Alumnos y personal pueden entrar.' : 'Nadie puede entrar por ahora.', !s.odoo),
    fila('Espacio en disco', `${uso} %`, s.lleno ? 'No queda espacio.' : 'Hay espacio suficiente.', s.lleno),
    fila('Respaldo de hoy', s.copia ? 'Completo' : s.respaldo ? 'Incompleto' : 'Falta', s.copia ? 'Hay una copia fuera del servidor.' : s.respaldo ? 'Falta la copia fuera del servidor.' : 'Todavía no se ha hecho.', !s.copia));
  $('mensaje').textContent = mensaje;
}
function iniciar() { s = new Servidor(); pos = 0; mensaje = ''; pantalla.replaceChildren(); escribir('Servidor de demostración. Escribe "ayuda" o usa la pista.', 'tenue'); ver(); }

$('linea-orden').addEventListener('submit', (e) => { e.preventDefault(); const v = entrada.value; entrada.value = ''; if (v.trim()) correr(v.trim()); });
entrada.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault(); pos = Math.min(s.historial.length, Math.max(0, pos + (e.key === 'ArrowUp' ? -1 : 1))); entrada.value = s.historial[pos] ?? '';
});
$('panel-reiniciar').addEventListener('click', () => { mensaje = s.reiniciarDesdePanel(); ver(); });
$('reiniciar').addEventListener('click', iniciar);
iniciar();
