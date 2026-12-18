import { resumen, hora, INICIO, FIN, META } from './planta.js';
import { crearMapa } from './mapa.js';
import { Dia } from './dia.js';
import { CARTERA, tablero } from './proyectos.js';

const $ = (id) => document.getElementById(id);
const pesos = { format: (n) => `${Math.round(n).toLocaleString('es-MX')} pts` };
const pintarMapa = crearMapa($('mapa'));
let guardado = null; try { guardado = window.sessionStorage; } catch { /* modo privado */ }
const dia = new Dia(guardado);
let { p } = dia; let pausa = false; let velocidad = 1; let firma = ''; let cuantos = 0; let otros = '';

const el = (tag, clase, texto) => {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
};

function decisiones() {
  const nueva = p.pendientes.map((d) => d.id).join() + p.resueltas.length + p.terminado;
  if (nueva !== firma) {
    firma = nueva;
    const caja = $('decision');
    caja.dataset.estado = p.pendientes.length ? 'alerta' : 'normal';
    if (p.terminado) {
      const bien = p.resueltas.filter((r) => r.buena).length;
      const otra = el('button', 'lleno', 'Vivir el día otra vez');
      otra.addEventListener('click', iniciar);
      caja.replaceChildren(el('h2', '', 'Cierre del día'), el('p', '', `${bien} de ${p.resueltas.length} decisiones evitaron un problema. Vendiste ${pesos.format(p.ventas)} y perdiste ${p.perdido} t de grano.`), otra);
    } else if (p.pendientes.length) {
      const d = p.pendientes[0];
      const botones = el('div', 'opciones');
      d.opciones.forEach((o) => {
        const b = el('button', '', o.texto);
        b.addEventListener('click', () => { dia.decidir(d.id, o.id); pintar(); });
        botones.append(b);
      });
      caja.replaceChildren(el('h2', '', d.titulo), el('p', '', d.texto), botones, el('p', 'plazo'));
    } else {
      const u = p.resueltas.at(-1);
      caja.replaceChildren(el('h2', '', u ? (u.buena ? 'Bien resuelto' : 'Tuvo un costo') : 'Todo en orden'), el('p', '', u ? `${u.titulo}: ${u.porTiempo ? 'nadie respondió a tiempo' : u.opcion.toLowerCase()}. Mira los mensajes para ver cómo reaccionó cada área.` : 'Cuando algo necesite una decisión, aparecerá aquí.'));
    }
  }
  const plazo = document.querySelector('.plazo');
  if (plazo && p.pendientes.length) plazo.textContent = `Quedan ${p.pendientes[0].vence - p.minuto} minutos de planta`;
}

function mensajes() {
  if (p.mensajes.length === cuantos) return;
  cuantos = p.mensajes.length;
  $('mensajes').replaceChildren(...p.mensajes.slice(0, 30).map((m) => {
    const li = el('li'); li.dataset.tipo = m.tipo;
    li.append(el('span', 'quien', `${m.de} a ${m.para}`), el('time', '', hora(m.minuto)), el('p', '', m.texto));
    return li;
  }));
}

function grafica() {
  const X = (m) => ((m - INICIO) / (FIN - INICIO)) * 400;
  const Y = (v) => 150 - (v / (META.ventas * 1.35)) * 140;
  const puntos = [...p.historial, { minuto: p.minuto, ventas: p.ventas }].map((h) => `${X(h.minuto).toFixed(1)},${Y(h.ventas).toFixed(1)}`).join(' ');
  $('linea').setAttribute('points', puntos);
  $('area').setAttribute('points', `0,150 ${puntos} ${X(p.minuto).toFixed(1)},150`);
  $('ritmo').setAttribute('y2', Y(META.ventas));
}

function pintar() {
  pintarMapa(p, pausa);
  $('hora').textContent = hora(p.minuto);
  $('clima').textContent = p.lluvia ? 'Tormenta' : p.viento > 20 ? 'Nublado' : 'Despejado';
  $('viento').textContent = `Viento ${p.viento} km/h`;
  $('prod').textContent = `${Math.round(p.producido)} t`;
  $('prodmeta').textContent = `${Math.round((p.producido / META.produccion) * 100)} % de la meta`;
  $('ventas').textContent = pesos.format(p.ventas);
  $('ventasmeta').textContent = `${Math.round((p.ventas / META.ventas) * 100)} % de la meta`;
  $('docs').textContent = p.documentos;
  decisiones(); mensajes(); grafica();
  $('areas').replaceChildren(...p.areas().map((a) => { const li = el('li'); li.dataset.estado = a.estado; li.append(el('strong', '', a.nombre), el('span', '', a.texto)); return li; }));
  $('insumos').replaceChildren(...p.silos.map((s) => {
    const li = el('li'); const pct = (s.toneladas / s.capacidad) * 100; const riel = el('div', 'riel'); const b = el('div', 'nivel');
    b.style.width = `${pct}%`; b.dataset.bajo = pct < 35; riel.append(b);
    li.append(el('span', '', s.nombre), el('span', 'dato', `${Math.round(s.toneladas)} de ${s.capacidad} t`), riel); return li;
  }));
  const t = tablero(dia);
  const nuevos = JSON.stringify(t);
  if (nuevos !== otros) {
    otros = nuevos;
    $('proyectos').replaceChildren(...['costos', 'refacciones', 'camaras', 'equipos'].map((id) => {
      const c = CARTERA.find((x) => x.id === id); const li = el('li'); const a = el('a', '', c.nombre); a.href = c.pagina;
      li.append(a, el('span', 'dato', t[id].dato)); return li;
    }));
  }
  $('resumen').replaceChildren(...resumen(p).map((t) => el('li', '', t)));
}

function iniciar() { dia.reiniciar(); p = dia.p; firma = ''; cuantos = 0; pintar(); }
function alternarPausa() { pausa = !pausa; $('pausa').textContent = pausa ? 'Continuar' : 'Pausar'; pintar(); }
$('pausa').addEventListener('click', alternarPausa);
$('rapido').addEventListener('click', () => { velocidad = velocidad === 1 ? 3 : 1; $('rapido').textContent = velocidad === 1 ? 'Acelerar' : 'Velocidad normal'; });
$('reiniciar').addEventListener('click', iniciar);
setInterval(() => { if (!pausa && !document.hidden && !p.terminado) { dia.avanzar(velocidad); pintar(); } }, 350);
pintar();
