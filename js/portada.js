import { Planta, hora } from './planta.js';
import { crearMapa } from './mapa.js';
const pintar = crearMapa(document.getElementById('mapa'));
const aviso = document.getElementById('ultimo');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let p = new Planta();
const ver = () => { pintar(p, quieto); const m = p.mensajes[0]; aviso.textContent = `${hora(m.minuto)}  ${m.de} a ${m.para}: ${m.texto}`; };
p.avanzar(20); ver();
if (!quieto) setInterval(() => {
  if (document.hidden) return;
  if (p.terminado) p = new Planta();
  p.avanzar();
  const d = p.pendientes[0];
  if (d && d.vence - p.minuto < d.plazo - 12) p.decidir(d.id, d.opciones.find((o) => o.buena).id);
  ver();
}, 350);
