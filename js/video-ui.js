import { comando, efecto, Vigilante } from './video.js';
import { $, el } from './barra.js';
const valores = () => { const f = new FormData($('opciones')); return { transporte: f.get('transporte'), segmento: +f.get('segmento'), ventana: +f.get('ventana'), convertir: f.has('convertir') }; };
function armar() {
  const v = valores(); const e = efecto(v);
  $('v-segmento').textContent = `${v.segmento} s`; $('v-ventana').textContent = v.ventana;
  $('comando').textContent = comando(v);
  $('efecto').replaceChildren(el('li', '', `Se ve con unos ${e.retraso} segundos de retraso.`), el('li', '', `Guarda los últimos ${e.memoria} segundos: cerca de ${e.disco} MB por cámara a 4 Mbps.`), el('li', '', e.red), el('li', '', e.cpu));
}
$('opciones').addEventListener('input', armar); armar();

const g = new Vigilante();
const botones = [...document.querySelectorAll('[data-camara]')];
function pintar() {
  botones.forEach((b) => b.setAttribute('aria-pressed', b.dataset.camara === g.camara));
  $('fragmentos').replaceChildren(...g.fragmentos.map((x) => el('span', x ? 'llega' : 'falta')));
  $('salud').textContent = !g.proceso ? `Sin video. Reintenta en ${Math.max(0, g.proximo - g.t)} s.` : g.edad > 3 ? `Hace ${g.edad} s que no llega imagen. A los 20 s reinicia.` : 'Video en orden.';
  $('bitacora').replaceChildren(...(g.log.length ? g.log.slice(0, 8).map((x) => el('li', '', `Segundo ${x.t}. ${x.texto}`)) : [el('li', '', 'Sin incidentes. Provoca uno.')]));
}
botones.forEach((b) => b.addEventListener('click', () => { g.poner(b.dataset.camara); pintar(); }));
setInterval(() => { if (!document.hidden) { g.segundo(); pintar(); } }, 400); pintar();
fetch('ejemplos/rtsp_hls.py').then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => { $('codigo').textContent = t; }).catch(() => { $('codigo').textContent = 'Abre el archivo con el enlace de arriba.'; });
