import { vivir, $, el } from './barra.js';
import { PRODUCTOS, PRECIOS, MINIMO, costo, margen, precioSugerido, resultado } from './costos.js';
import { gasto } from './refacciones.js';
import { dinero } from './proyectos.js';
const { dia, ver } = vivir((d) => {
  $('insumo1').value = d.insumo1; $('precio').textContent = `${dinero(d.insumo1)} por tonelada`;
  const cambio = Math.round((d.insumo1 / PRECIOS.insumo1 - 1) * 100);
  $('cambio').textContent = cambio ? `${Math.abs(cambio)} % ${cambio > 0 ? 'más caro' : 'más barato'} que el precio base.` : 'Es el precio base. Muévelo y mira qué pasa.';
  $('productos').replaceChildren(...PRODUCTOS.map((x) => {
    const m = margen(x, d.insumo1); const bajo = m < MINIMO; const li = el('li'); li.dataset.bajo = bajo;
    const riel = el('div', 'riel'); const b = el('div', 'nivel'); b.style.width = `${Math.max(0, Math.min(100, m * 250))}%`; riel.append(b);
    li.append(el('strong', '', x.nombre), el('span', 'dato-grande', `${(m * 100).toFixed(1)} %`), riel, el('span', 'explica', `Cuesta ${dinero(costo(x, d.insumo1))} y se vende en ${dinero(x.precio)}.${bajo ? ` Súbelo a ${dinero(precioSugerido(x, d.insumo1))} para recuperar el ${MINIMO * 100} %.` : ''}`));
    return li;
  }));
  const r = resultado(d, gasto(d));
  $('partidas').replaceChildren(...[...r.partidas, { nombre: 'Utilidad del día', valor: r.partidas.reduce((s, x) => s + Math.round(x.valor), 0), total: true }].map((x) => { const tr = el('tr', x.total ? 'total' : ''); const th = el('th', '', x.nombre); th.scope = 'row'; tr.append(th, el('td', '', dinero(x.valor))); return tr; }));
});
$('insumo1').addEventListener('input', (e) => { dia.insumo1 = Number(e.target.value); dia.guardar(); ver(); });
