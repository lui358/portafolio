const NS = 'http://www.w3.org/2000/svg';
const MAPA = `
<g class="lluvia">${Array.from({ length: 34 }, (_, i) => `<line x1="${(i * 71) % 640}" y1="${(i * 37) % 200}" x2="${((i * 71) % 640) - 8}" y2="${((i * 37) % 200) + 22}"/>`).join('')}</g>
<path class="via" data-via="entrada" d="M138 190H158V42H535M235 42V66M385 42V66M535 42V66"/>
<path class="via" data-via="proceso" d="M235 252V282H535V252M385 252V282H72V322M138 356H171M303 356H337M469 356H502"/>
${[235, 385, 535].map((x, i) => `<g data-silo="${i}"><clipPath id="c${i}"><path d="M${x - 52} 92H${x + 52}V222L${x + 18} 252H${x - 18}L${x - 52} 222Z"/></clipPath>
<rect class="grano" x="${x - 52}" y="92" width="104" height="160" clip-path="url(#c${i})"/><path class="casco" d="M${x - 52} 92H${x + 52}V222L${x + 18} 252H${x - 18}L${x - 52} 222Z"/>
<path class="tapa" d="M${x - 58} 92L${x} 68L${x + 58} 92Z"/><text x="${x}" y="150" class="nombre"></text><text x="${x}" y="182" class="valor"></text></g>`).join('')}
${[['Recepción', 72, 190], ['Producción', 72, 356], ['Mezcla', 237, 356], ['Almacén', 403, 356], ['Ventas', 568, 356]].map(([n, x, y]) => `<g class="area" data-area="${n}"><rect x="${x - 64}" y="${y - 34}" width="128" height="68" rx="6"/><text x="${x}" y="${y - 4}" class="nombre">${n}</text><text x="${x}" y="${y + 20}" class="detalle"></text></g>`).join('')}`;

export function crearMapa(contenedor) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 640 400');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Mapa animado de la planta: recepción, silos, producción, mezcla, almacén y ventas');
  svg.classList.add('mapa');
  svg.innerHTML = MAPA; // texto fijo del propio sitio
  contenedor.append(svg);
  const via = (n, si) => svg.querySelector(`[data-via=${n}]`).classList.toggle('activa', si);
  return (p, pausa = false) => {
    svg.classList.toggle('llueve', p.lluvia);
    svg.classList.toggle('pausa', pausa || p.terminado);
    via('entrada', p.recibiendo);
    via('proceso', p.ritmo > 0 && !p.terminado);
    p.silos.forEach((s, i) => {
      const g = svg.querySelector(`[data-silo="${i}"]`);
      const alto = 160 * (s.toneladas / s.capacidad);
      g.querySelector('.grano').setAttribute('y', 252 - alto);
      g.querySelector('.grano').setAttribute('height', alto);
      g.classList.toggle('abierto', p.silosAbiertos);
      g.querySelector('.nombre').textContent = s.nombre;
      g.querySelector('.valor').textContent = `${Math.round(s.toneladas)} t`;
    });
    const areas = Object.fromEntries(p.areas().map((a) => [a.nombre, a]));
    const detalle = {
      'Recepción': p.recibiendo ? 'recibiendo' : 'en pausa', 'Producción': `${Math.round(p.producido)} t`,
      Mezcla: p.ritmo ? `al ${Math.round(p.ritmo * 100)} %` : 'detenida', 'Almacén': `${Math.round(p.almacen)} t`, Ventas: `${Math.round(p.vendido)} t`,
    };
    svg.querySelectorAll('.area').forEach((g) => {
      const n = g.dataset.area;
      g.dataset.estado = (areas[n] ?? areas['Producción']).estado;
      g.querySelector('.detalle').textContent = detalle[n];
    });
  };
}
