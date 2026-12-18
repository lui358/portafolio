import test from 'node:test';
import assert from 'node:assert/strict';
import { Dia } from '../js/dia.js';
import { PRODUCTOS, margen, precioSugerido, costo, MINIMO, resultado } from '../js/costos.js';
import { folios, gasto, autorizar } from '../js/refacciones.js';
import { CARTERA, tablero, recorrido, tareas } from '../js/proyectos.js';
import { ruta, SUCESOS } from '../js/avisos.js';
const memoria = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
function jugar(dia, buena) { while (!dia.p.terminado) { dia.avanzar(); for (const d of [...dia.p.pendientes]) dia.decidir(d.id, d.opciones.find((o) => Boolean(o.buena) === buena).id); } return dia; }

test('al cambiar de página el día continúa idéntico', () => {
  const m = memoria(); const a = new Dia(m);
  a.avanzar(33); a.decidir('tormenta', 'cerrar'); a.avanzar(260); a.insumo1 = 120; autorizar(a, 'sensor', 'C');
  const b = new Dia(m);
  for (const k of ['minuto', 'ventas', 'producido', 'perdido', 'silos', 'mensajes', 'resueltas', 'pendientes']) assert.deepEqual(b.p[k], a.p[k], k);
  assert.deepEqual([b.insumo1, b.compras], [a.insumo1, a.compras]);
});
test('datos guardados dañados no rompen el sitio', () => {
  for (const v of ['{mal', 'null', '{"decisiones":5}']) { const m = memoria(); m.setItem('dia-ficticio', v); assert.equal(new Dia(m).p.minuto, 480); }
});
test('los márgenes base coinciden con los que cita la bóveda', () => {
  assert.equal(Math.round(margen(PRODUCTOS[0]) * 100), 16); assert.equal(Math.round(margen(PRODUCTOS[1]) * 100), 20);
});
test('el precio sugerido recupera el margen mínimo', () => {
  for (const x of PRODUCTOS) assert.ok(1 - costo(x, 140) / precioSugerido(x, 140) >= MINIMO - 1e-9);
});
test('decidir mal reduce la utilidad del día', () => {
  const a = jugar(new Dia(), true); const b = jugar(new Dia(), false);
  assert.ok(resultado(a, gasto(a)).utilidad > resultado(b, gasto(b)).utilidad);
});
test('el molino abre un folio y su pieza llega a costos', () => {
  const d = new Dia(); assert.ok(!folios(d).some((f) => f.folio === 104)); jugar(d, true);
  const antes = resultado(d, gasto(d)).utilidad;
  assert.equal(autorizar(d, 'rodamiento', 'A'), true); assert.equal(autorizar(d, 'rodamiento', 'B'), false);
  assert.ok(Math.abs(antes - resultado(d, gasto(d)).utilidad - 185) < 1e-6);
});
test('el tablero y los recorridos solo usan proyectos que existen', () => {
  const ids = CARTERA.map((c) => c.id);
  for (const buena of [true, false]) { const d = new Dia(); while (!d.p.terminado) { d.avanzar();
    Object.keys(tablero(d)).forEach((id) => assert.ok(ids.includes(id))); recorrido(d)?.pasos.forEach((s) => assert.ok(ids.includes(s.id))); assert.ok(tareas(d).length);
    for (const x of [...d.p.pendientes]) d.decidir(x.id, x.opciones.find((o) => Boolean(o.buena) === buena).id); } }
});
test('de día no se molesta a nadie por movimiento normal; de noche sí se avisa', () => {
  assert.equal(ruta('persona', 'dia').destinos.length, 0); assert.ok(ruta('persona', 'noche').destinos.includes('Guardia'));
  for (const s of Object.keys(SUCESOS)) for (const t of ['dia', 'noche']) assert.ok(ruta(s, t).prioridad);
});

test('el recorrido no anuncia la pérdida antes de que llueva', () => {
  const d = new Dia(); d.avanzar(30); d.decidir('tormenta', 'seguir');
  assert.ok(!recorrido(d).pasos.some((s) => s.id === 'costos')); assert.equal(d.p.perdido, 0);
  d.avanzar(45); assert.ok(recorrido(d).pasos.some((s) => s.id === 'costos')); assert.equal(d.p.perdido, 18);
});
