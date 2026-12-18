// Reloj común que acompaña a todos los proyectos.
import { Dia } from './dia.js';
import { hora } from './planta.js';
export const $ = (id) => document.getElementById(id);
export const el = (tag, clase, texto) => {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
};
export const boton = (texto, accion, clase = '') => { const b = el('button', clase, texto); b.type = 'button'; b.addEventListener('click', accion); return b; };
function guardado() { try { return window.sessionStorage; } catch { return null; } }

/** Arranca el día y llama a pintar(dia) en cada cambio. El reloj espera si hay una decisión. */
export function vivir(pintar) {
  const dia = new Dia(guardado());
  const caja = $('dia');
  let pausa = false; let firma = '';
  const reloj = el('strong', 'reloj'); const aviso = el('span', 'aviso'); const opciones = el('span', 'botones');
  const btn = boton('Pausar', () => { pausa = !pausa; btn.textContent = pausa ? 'Continuar' : 'Pausar'; ver(); });
  const otra = boton('Reiniciar el día', () => { dia.reiniciar(); ver(); });
  const mandos = el('span', 'mandos'); mandos.append(btn, otra);
  aviso.setAttribute('role', 'status');
  caja.append(reloj, aviso, opciones, mandos);
  function ver() {
    const { p } = dia; const d = p.pendientes[0];
    reloj.textContent = hora(p.minuto);
    const nueva = `${d?.id}${p.terminado}${p.resueltas.length}`;
    if (nueva !== firma) {
      firma = nueva;
      caja.dataset.estado = d ? 'alerta' : 'normal';
      aviso.textContent = d ? `${d.titulo}. ${d.texto}` : p.terminado ? 'El día terminó. Reinícialo para probar otras decisiones.' : 'Lo que decidas aquí se refleja en los demás proyectos.';
      opciones.replaceChildren(...(d ? d.opciones.map((o) => boton(o.texto, () => { dia.decidir(d.id, o.id); ver(); })) : []));
    }
    pintar(dia, pausa);
  }
  setInterval(() => { if (!pausa && !document.hidden && !dia.p.terminado && !dia.p.pendientes.length) { dia.avanzar(); ver(); } }, 350);
  ver();
  return { dia, ver };
}
