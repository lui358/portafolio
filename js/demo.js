import { Regulador, TIPOS, LIMITE_CRITICO, REPOSO } from './regulador.js';

const $ = (id) => document.getElementById(id);
const PASO = 0.1;
let reg = new Regulador({ activo: true, vatios: 231 });

function fila(t, curso) {
  const li = document.createElement('li');
  const nombre = document.createElement('span');
  nombre.textContent = TIPOS[t.tipo].nombre + (t.solicitudes > 1 ? ` (${t.solicitudes} solicitudes)` : '');
  const dato = document.createElement('span');
  dato.className = 'dato';
  dato.textContent = curso ? `${Math.max(0, t.restante).toFixed(0)} s` : 'espera';
  li.append(nombre, dato);
  return li;
}

function lista(id, tareas, curso, vacio) {
  const ul = $(id);
  if (tareas.length) return ul.replaceChildren(...tareas.map((t) => fila(t, curso)));
  const li = document.createElement('li');
  li.className = 'vacio';
  li.textContent = vacio;
  ul.replaceChildren(li);
}

function pintar() {
  const pct = Math.min(100, ((reg.temperatura - 30) / (LIMITE_CRITICO - 30)) * 100);
  $('barra').style.width = `${pct}%`;
  $('barra').dataset.nivel = reg.temperatura > 98 ? 'alto' : reg.temperatura > 86 ? 'medio' : 'bajo';
  $('temp').textContent = `${Math.round(reg.temperatura)} °C`;
  $('maxima').textContent = `${Math.round(reg.maxima)} °C`;
  $('hechas').textContent = reg.terminadas.reduce((s, t) => s + t.solicitudes, 0);
  $('ahorradas').textContent = reg.ahorradas;
  lista('curso', reg.enCurso, true, 'La GPU está libre');
  lista('cola', reg.cola, false, 'Nadie espera');
  $('apagado').hidden = !reg.apagado;
  document.querySelectorAll('[data-tipo], #rafaga').forEach((b) => { b.disabled = reg.apagado; });
}

const avisar = (t) => { $('aviso').textContent = t; };
const RESPUESTA = {
  compartida: 'Ya había una tarea igual: comparte el resultado y no usa más GPU.',
  'en cola': 'La GPU está ocupada. La tarea espera su turno según su prioridad.',
  'en curso': 'La tarea entró directo a la GPU.',
};

document.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => {
  avisar(RESPUESTA[reg.enviar(b.dataset.tipo).estado] ?? '');
  pintar();
}));
$('rafaga').addEventListener('click', () => {
  ['fotos', 'reporte', 'fotos', 'alerta', 'reporte', 'alerta'].forEach((t) => reg.enviar(t));
  avisar(reg.activo ? 'Seis solicitudes: se agrupan las iguales y la alerta pasa primero.' : 'Seis solicitudes entraron a la GPU al mismo tiempo.');
  pintar();
});
function configurar() {
  const activo = $('activo').checked;
  reg = new Regulador({ activo, vatios: activo ? 231 : 330 });
  $('modo').textContent = activo ? 'Encendido: una tarea a la vez, límite de 231 W' : 'Apagado: todo entra junto, hasta 330 W';
  avisar('');
  pintar();
}
$('activo').addEventListener('change', configurar);
$('reiniciar').addEventListener('click', configurar);
setInterval(() => { if (reg.enCurso.length || reg.temperatura > REPOSO + 0.5) { reg.avanzar(PASO); pintar(); } }, PASO * 1000);
configurar();
