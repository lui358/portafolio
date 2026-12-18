import test from 'node:test';
import assert from 'node:assert/strict';
import { comando, efecto, Vigilante } from '../js/video.js';
const correr = (g, n) => { for (let i = 0; i < n; i++) g.segundo(); };
test('el comando nunca incluye credenciales', () => { assert.match(comando(), /"\$RTSP_URL"/); assert.doesNotMatch(comando(), /rtsp:\/\//); });
test('menos segundos por fragmento significa menos retraso', () => assert.ok(efecto({ segmento: 1, ventana: 10 }).retraso < efecto({ segmento: 4, ventana: 10 }).retraso));
test('una imagen congelada se detecta y se recupera', () => {
  const g = new Vigilante(); correr(g, 10); g.poner('congelada'); correr(g, 15); assert.equal(g.log.length, 0); correr(g, 10); assert.match(g.log[0].texto, /congeló/);
  g.poner('normal'); correr(g, 20); assert.match(g.log[0].texto, /recuperada/); assert.equal(g.fallas, 0);
});
test('una cámara cortada se reintenta cada vez más despacio', () => {
  const g = new Vigilante(); g.poner('cortada'); correr(g, 60); const esperas = g.log.map((x) => +(x.texto.match(/en (\d+) s/)?.[1] ?? 0)).filter(Boolean).reverse(); assert.deepEqual(esperas.slice(0, 4), [5, 10, 15, 20]);
});
