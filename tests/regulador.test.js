import test from 'node:test';
import assert from 'node:assert/strict';
import { Regulador, temperaturaObjetivo } from '../js/regulador.js';
const correr = (r, s) => { for (let i = 0; i < s * 10; i++) r.avanzar(0.1); };

test('solo una tarea usa la GPU cuando el regulador está activo', () => {
  const r = new Regulador();
  r.enviar('fotos'); r.enviar('reporte');
  assert.equal(r.enCurso.length, 1);
  assert.equal(r.cola.length, 1);
});
test('la alerta pasa antes que el reporte sin cortar la tarea en curso', () => {
  const r = new Regulador();
  r.enviar('fotos'); r.enviar('reporte'); r.enviar('alerta');
  assert.equal(r.enCurso[0].tipo, 'fotos');
  assert.deepEqual(r.cola.map((t) => t.tipo), ['alerta', 'reporte']);
});
test('las solicitudes iguales comparten un solo resultado', () => {
  const r = new Regulador();
  r.enviar('reporte'); r.enviar('reporte');
  assert.equal(r.enviar('reporte').estado, 'compartida');
  assert.equal(r.ahorradas, 2);
  correr(r, 8);
  assert.equal(r.terminadas.length, 1);
  assert.equal(r.terminadas[0].solicitudes, 3);
});
test('con regulador la ráfaga termina sin acercarse al límite', () => {
  const r = new Regulador();
  ['fotos', 'reporte', 'fotos', 'alerta', 'reporte', 'alerta'].forEach((t) => r.enviar(t));
  correr(r, 30);
  assert.equal(r.apagado, false);
  assert.equal(r.terminadas.length, 3);
  assert.ok(r.maxima <= 81);
});
test('sin regulador la misma ráfaga apaga el equipo', () => {
  const r = new Regulador({ activo: false, vatios: 330 });
  ['fotos', 'reporte', 'fotos', 'alerta', 'reporte', 'alerta'].forEach((t) => r.enviar(t));
  correr(r, 10);
  assert.equal(r.apagado, true);
  assert.equal(r.enviar('alerta').estado, 'rechazada');
});
test('el modelo reproduce las mediciones: 231 W cerca de 80 °C y 281 W cerca de 93 °C', () => {
  assert.equal(Math.round(temperaturaObjetivo(231, 1)), 80);
  assert.equal(Math.round(temperaturaObjetivo(281, 1)), 93);
});
test('un tipo desconocido produce un error claro', () => {
  assert.throws(() => new Regulador().enviar('otra'), /Tipo desconocido/);
});
