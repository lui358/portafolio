import { vivir, $, el, boton } from './barra.js';
import { ETAPAS, COTIZACIONES, folios, autorizar } from './refacciones.js';
import { dinero } from './proyectos.js';
let firma = '';
const { dia, ver } = vivir((d) => {
  const lista = folios(d); const nueva = JSON.stringify(lista);
  if (nueva === firma) return;
  firma = nueva;
  $('folios').replaceChildren(...lista.map((f) => {
    const li = el('li'); const pasos = el('ol', 'etapas');
    pasos.append(...ETAPAS.map((e, i) => { const x = el('li', i < f.etapa ? 'hecha' : i === f.etapa ? 'actual' : '', e); if (i === f.etapa) x.setAttribute('aria-current', 'step'); return x; }));
    li.append(el('strong', '', `${f.folio}  ${f.pieza}`), el('span', 'dato', f.precio ? dinero(f.precio) : 'Por cotizar'), el('span', 'explica', `${f.area}. ${f.nota ?? ''}`), pasos); return li;
  }));
  const f = lista.filter((x) => x.espera).at(-1);
  $('comparar').replaceChildren(...(f ? [el('h2', '', `Elige cotización: ${f.pieza.toLowerCase()}`), ...COTIZACIONES[f.clave].map((c) => {
    const caja = el('div', 'cotizacion'); const b = boton('Autorizar', () => { autorizar(dia, f.clave, c.id); ver(); }); b.setAttribute('aria-label', `Autorizar ${c.proveedor}`);
    caja.append(el('strong', '', c.proveedor), el('span', 'dato-grande', dinero(c.precio)), el('span', 'explica', `Entrega: ${c.entrega.toLowerCase()}. Garantía: ${c.garantia}.`), b); return caja;
  })] : [el('h2', '', 'No hay compras por autorizar'), el('p', '', 'El gasto ya aparece en Costos y ventas. Si el molino falla, aquí se abrirá un folio nuevo.')]));
});
