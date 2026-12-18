import test from 'node:test';
import assert from 'node:assert/strict';
import { Planta, resumen, hora, INICIO, META } from '../js/planta.js';

function dia(buena) {
  const p = new Planta();
  while (!p.terminado) {
    p.avanzar();
    for (const d of [...p.pendientes]) p.decidir(d.id, d.opciones.find((o) => Boolean(o.buena) === buena).id);
  }
  return p;
}
test('decidir bien evita pérdidas y cumple la meta de ventas', () => {
  const p = dia(true);
  assert.equal(p.perdido, 0);
  assert.equal(p.resueltas.length, 4);
  assert.ok(p.ventas >= META.ventas, `ventas ${p.ventas}`);
});
test('decidir mal cuesta grano, producción y ventas', () => {
  const a = dia(true); const b = dia(false);
  assert.equal(b.perdido, 18);
  assert.ok(b.producido < a.producido - 15);
  assert.ok(b.ventas < a.ventas);
});
test('si nadie responde, el plazo vence y queda registrado', () => {
  const p = new Planta(); p.avanzar(600);
  assert.equal(p.resueltas.length, 4);
  assert.ok(p.resueltas.every((r) => r.porTiempo && !r.buena));
});
test('cerrar los silos detiene la recepción hasta que pasa la lluvia', () => {
  const p = new Planta(); p.avanzar(30);
  assert.equal(p.decidir('tormenta', 'cerrar'), true);
  assert.equal(p.recibiendo, false);
  p.avanzar(110);
  assert.equal(p.recibiendo, true);
});
test('el grano se conserva: entradas, producción y ventas cuadran', () => {
  const p = dia(true);
  assert.ok(Math.abs(70 + p.producido - p.vendido - p.almacen) < 1e-6);
  assert.ok(p.silos.every((s) => s.toneladas >= 0 && s.toneladas <= s.capacidad));
});
test('una decisión no se aplica dos veces', () => {
  const p = new Planta(); p.avanzar(30);
  p.decidir('tormenta', 'cerrar');
  assert.equal(p.decidir('tormenta', 'seguir'), false);
});
test('el resumen pone primero lo urgente', () => {
  const p = new Planta(); p.avanzar(30);
  assert.match(resumen(p)[0], /tormenta.*09:15/);
  assert.equal(hora(INICIO), '08:00');
});
