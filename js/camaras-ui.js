import { vivir, $, el, boton } from './barra.js';
import { CAMARAS, SUCESOS, ruta } from './avisos.js';
import { hora } from './planta.js';

$('muro').replaceChildren(...CAMARAS.map((c) => {
  const f = el('figure', 'camara'); const marco = el('div', 'marco');
  const img = el('img'); img.src = `https://i.ytimg.com/vi/${c.id}/hqdefault_live.jpg`; img.alt = `${c.nombre}: ${c.lugar}`; img.loading = 'lazy';
  img.addEventListener('error', () => img.remove());
  const ver = boton('Ver en vivo', () => {
    const v = el('iframe'); v.src = `https://www.youtube-nocookie.com/embed/${c.id}?autoplay=1&mute=1&playsinline=1`;
    v.title = `Transmisión pública: ${c.nombre}`; v.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; v.allowFullscreen = true; v.referrerPolicy = 'strict-origin-when-cross-origin';
    marco.replaceChildren(v);
  }, 'lleno');
  ver.setAttribute('aria-label', `Ver en vivo: ${c.nombre}`);
  marco.append(img, ver);
  const pie = el('figcaption'); const a = el('a', '', c.fuente); a.href = `https://www.youtube.com/watch?v=${c.id}`; a.rel = 'noopener';
  const linea = el('span', '', 'Cámara de ejemplo, pública. Fuente: '); linea.append(a);
  pie.append(el('strong', '', c.nombre), el('span', '', `${c.lugar}. ${c.uso}.`), linea);
  f.append(marco, pie); return f;
}));

let suceso = 'persona';
const botones = Object.entries(SUCESOS).map(([id, s]) => { const b = boton(s.nombre, () => { suceso = id; pintarRuta(); }); b.dataset.id = id; return b; });
$('sucesos').append(...botones);
function pintarRuta() {
  botones.forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === suceso));
  const r = ruta(suceso, document.querySelector('[name=turno]:checked').value);
  const pasos = [['La cámara detecta', r.texto], ['El sistema decide', `${r.prioridad}.`], ...(r.destinos.length ? [['Recibe el mensaje', `${r.destinos.join(' y ')}.`], ['Después', r.escala]] : [['Nadie recibe mensaje', r.motivo]])];
  $('ruta').replaceChildren(...pasos.map(([a, b], i) => { const li = el('li'); li.style.setProperty('--i', i); li.append(el('strong', '', a), el('span', '', b)); return li; }));
}
document.querySelectorAll('[name=turno]').forEach((x) => x.addEventListener('change', pintarRuta));
pintarRuta();
let n = 0; let primero = null;
vivir(({ p }) => {
  if (p.mensajes.length === n && primero === p.mensajes.at(-1)) return;
  n = p.mensajes.length; primero = p.mensajes.at(-1);
  $('mensajes').replaceChildren(...p.mensajes.slice(0, 30).map((m) => { const li = el('li'); li.dataset.tipo = m.tipo; li.append(el('span', 'quien', `${m.de} a ${m.para}`), el('time', '', hora(m.minuto)), el('p', '', m.texto)); return li; }));
});
