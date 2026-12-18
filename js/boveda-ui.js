import { DOCUMENTOS, buscar } from './boveda.js';
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = x; return e; };
const rol = () => document.querySelector('[name=rol]:checked').value;
let fuente = null;
function lista() {
  $('docs').replaceChildren(...DOCUMENTOS.map((d) => {
    const li = el('li', '', ''); const ok = d.roles.includes(rol());
    li.dataset.estado = !ok ? 'cerrado' : d.archivo === fuente ? 'usado' : 'abierto';
    li.append(el('span', 'origen', d.origen), el('span', 'md', ok ? d.archivo : 'Documento restringido'), el('span', 'dato', !ok ? 'Sin acceso' : d.archivo === fuente ? 'Fuente' : 'Disponible'));
    return li;
  }));
}
function preguntar(texto) {
  if (!texto.trim()) return;
  $('pregunta').value = texto;
  const r = buscar(texto, rol());
  fuente = r.fuente;
  $('respuesta').replaceChildren(el('p', 'dicho', r.respuesta ?? 'No encontré esa información en los documentos a los que tienes acceso.'), el('p', 'nota', r.fuente ? `Fuente: ${r.fuente}` : 'Prefiere decir que no sabe antes que inventar una respuesta.'));
  lista();
}
$('form').addEventListener('submit', (e) => { e.preventDefault(); preguntar($('pregunta').value); });
document.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => preguntar(b.textContent)));
document.querySelectorAll('[name=rol]').forEach((r) => r.addEventListener('change', () => { fuente = null; if ($('pregunta').value) preguntar($('pregunta').value); else lista(); }));
lista();
