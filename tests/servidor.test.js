import test from 'node:test';
import assert from 'node:assert/strict';
import { Servidor } from '../js/servidor.js';
const IP = '203.0.113.7';
test('siguiendo las pistas se resuelven los tres pendientes', () => {
  const s = new Servidor(); let pasos = 0;
  while (s.pista()) { const r = s.ejecutar(s.pista()[0]); assert.ok(!r.error, r.salida); assert.ok((pasos += 1) < 15); }
  assert.ok(s.misiones.every((m) => m.hecha));
});
test('reiniciar sin liberar espacio falla, en la terminal y en el panel', () => {
  const s = new Servidor();
  assert.ok(s.ejecutar('sudo systemctl restart odoo').error); assert.match(s.reiniciarDesdePanel(), /disco está lleno/); assert.equal(s.odoo, false);
  s.ejecutar('sudo rm /var/log/odoo/odoo.log.1'); assert.match(s.reiniciarDesdePanel(), /funcionando/); assert.equal(s.odoo, true);
});
test('lo delicado pide sudo', () => {
  const s = new Servidor();
  for (const o of ['systemctl restart odoo', 'rm /var/log/odoo/odoo.log.1', 'tail /var/log/auth.log', `ufw insert 1 deny from ${IP}`]) assert.ok(s.ejecutar(o).error, o);
  assert.ok(s.viejo && !s.bloqueada);
});
test('el bloqueo solo sirve si va antes de la regla que permite el acceso', () => {
  const s = new Servidor();
  s.ejecutar(`sudo ufw deny from ${IP}`); assert.equal(s.bloqueada, false);
  s.ejecutar(`sudo ufw insert 1 deny from ${IP}`); assert.equal(s.bloqueada, true);
  assert.ok(s.ejecutar('sudo ufw insert 1 deny from 999.1.1.1').error);
});
test('el respaldo necesita espacio y una copia fuera', () => {
  const s = new Servidor(); const dump = 'pg_dump escuela > /respaldos/escuela.sql'; const copia = 'rsync -a /respaldos/ nas:/respaldos/';
  assert.ok(s.ejecutar(dump).error); assert.ok(s.ejecutar(copia).error);
  s.ejecutar('sudo rm /var/log/odoo/odoo.log.1'); s.ejecutar(dump); assert.equal(s.misiones[2].hecha, false);
  s.ejecutar(copia); assert.equal(s.misiones[2].hecha, true);
});
test('las órdenes se pueden unir y las desconocidas no rompen nada', () => {
  const s = new Servidor();
  assert.equal(s.ejecutar('sudo cat /var/log/auth.log | grep Failed | tail -n 2').salida.split('\n').length, 2);
  assert.ok(s.ejecutar('sudo rm -rf /').error);
  for (const o of ['xyz', 'sudo', '|', 'ls | ', 'systemctl', 'service', 'systemctl status constructor', 'grep', 'cat', 'rm', 'ls /nada', 'du', 'head -n', 'ls', 'ls /', 'cat LEEME.txt', 'ayuda', 'history']) assert.equal(typeof s.ejecutar(o).salida, 'string', o);
});
