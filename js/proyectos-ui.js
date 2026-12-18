import { vivir, $, el, boton } from './barra.js';
import { CARTERA, tareas } from './proyectos.js';
const ETAPAS = ['Diseño', 'Pruebas', 'Piloto', 'En uso'];
let elegido = 'movil'; let firma = '';
const botones = CARTERA.map((c) => { const b = boton(c.nombre, () => { elegido = c.id; detalle(); }); b.dataset.id = c.id; return b; });
$('etapas').replaceChildren(...ETAPAS.map((e) => { const d = el('div'); d.append(el('h3', '', e), ...botones.filter((b) => CARTERA.find((c) => c.id === b.dataset.id).etapa === e)); return d; }));
function detalle() {
  botones.forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === elegido));
  const c = CARTERA.find((x) => x.id === elegido); const dl = el('dl', 'ficha');
  for (const [a, b] of [['Responsable', c.equipo], ['Avance', `${c.avance} %`], ['Documento', c.documento], ['Sigue', c.sigue]]) { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); dl.append(d); }
  const partes = [el('h2', '', c.nombre), el('p', '', c.meta), dl];
  if (c.pagina) { const a = el('a', 'boton lleno', 'Abrir el proyecto'); a.href = c.pagina; partes.push(a); }
  $('detalle').replaceChildren(...partes);
}
detalle();
vivir((d) => {
  const t = tareas(d).sort((a, b) => a.hecha - b.hecha); const nueva = JSON.stringify(t.map((x) => [x.titulo, x.hecha]));
  if (nueva === firma) return; firma = nueva;
  $('tareas').replaceChildren(...t.map((x) => { const li = el('li', x.hecha ? 'hecha' : ''); li.append(el('strong', '', x.titulo), el('span', 'dato', x.hecha ? 'Terminada' : 'En curso'), el('span', 'explica', x.equipo)); return li; }));
});
