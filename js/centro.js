import { vivir, $, el } from './barra.js';
import { CARTERA, tablero, recorrido } from './proyectos.js';
import { crearMapa } from './mapa.js';
import { CAMARAS } from './avisos.js';

const mapa = crearMapa($('mapa'));
const foto = $('foto');
foto.addEventListener('error', () => { foto.hidden = true; });
foto.src = `https://i.ytimg.com/vi/${CAMARAS[0].id}/hqdefault_live.jpg`;
let firma = '';
vivir((dia, pausa) => {
  mapa(dia.p, pausa);
  const t = tablero(dia); const r = recorrido(dia);
  for (const [id, x] of Object.entries(t)) {
    const caja = document.querySelector(`[data-proyecto=${id}]`);
    caja.dataset.estado = x.estado;
    caja.classList.toggle('tocado', Boolean(r?.pasos.some((s) => s.id === id)));
    caja.querySelector('.dato-grande').textContent = x.dato;
    caja.querySelector('.estado').textContent = x.texto;
  }
  const nueva = JSON.stringify(r);
  if (nueva === firma) return;
  firma = nueva;
  $('suceso').textContent = r ? r.titulo : 'Todo en orden';
  $('pasos').replaceChildren(...(r ? r.pasos.map((s, i) => {
    const li = el('li'); li.style.setProperty('--i', i);
    li.append(el('strong', '', CARTERA.find((c) => c.id === s.id).nombre), el('span', '', s.texto));
    return li;
  }) : [el('li', 'vacio', 'En cuanto ocurra algo, aquí verás por qué proyectos pasa.')]));
});
