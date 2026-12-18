import test from 'node:test';
import assert from 'node:assert/strict';
import { buscar } from '../js/boveda.js';
test('responde con la fuente correcta', () => {
  assert.equal(buscar('¿Qué hago con los silos si va a llover? Hay lluvia', 'operacion').fuente, 'silos/protocolo-lluvia.md');
  const r = buscar('¿Qué hago si vibra el molino?', 'operacion');
  assert.equal(r.fuente, 'mantenimiento/molino.md');
  assert.match(r.respuesta, /línea 2/);
});
test('Operación nunca recibe documentos de Dirección', () => {
  const p = '¿Cuál es el margen del alimento 1?';
  assert.match(buscar(p, 'direccion').respuesta, /alimento 1 es de 16 %/);
  const r = buscar(p, 'operacion');
  assert.equal(r.fuente, null); assert.equal(r.respuesta, null);
});
test('distingue un producto de otro', () => assert.match(buscar('¿Cuál es el margen del alimento 2?', 'direccion').respuesta, /alimento 2 es de 20 %/));
test('sin coincidencias no inventa', () => assert.equal(buscar('¿Quién ganó el mundial?', 'direccion').respuesta, null));
