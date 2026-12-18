import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { aggregate } from 'mingo';
import { generar, consultar, aSql, aMongo, aDia, aIso, DIAS, PRODUCTOS, CANALES, anterior, hallazgos, ticketsDelDia } from '../react/almacen.js';
import { CRUDOS, limpiar, fecha } from '../react/limpieza.js';

const chico = generar(1.2, 7);
const FILTROS = [{ desde: 0, hasta: DIAS - 1 }, { desde: aDia('2024-01-01'), hasta: aDia('2024-12-31') }, { desde: aDia('2023-03-01'), hasta: aDia('2025-06-30'), producto: 2 }, { desde: aDia('2022-01-01'), hasta: aDia('2026-11-30'), canal: 1 }, { desde: aDia('2022-06-01'), hasta: aDia('2023-12-31'), producto: 0, canal: 2 }];

test('el almacén completo tiene el tamaño anunciado', () => {
  const a = generar();
  assert.ok(a.ventas > 170000 && a.ventas < 190000, `ventas ${a.ventas}`); assert.ok(a.partidas > 360000 && a.partidas < 420000, `partidas ${a.partidas}`);
  assert.equal(consultar(a).leidas, a.partidas);
});
test('el tablero y SQL devuelven lo mismo, centavo por centavo', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE dim_fecha(id INTEGER PRIMARY KEY, fecha TEXT); CREATE TABLE dim_producto(id INTEGER PRIMARY KEY, nombre TEXT); CREATE TABLE dim_canal(id INTEGER PRIMARY KEY, nombre TEXT); CREATE TABLE hechos_ventas(venta_id INTEGER, fecha_id INTEGER, producto_id INTEGER, canal_id INTEGER, cantidad INTEGER, importe INTEGER); BEGIN');
  const f = db.prepare('INSERT INTO dim_fecha VALUES(?,?)'); for (let d = 0; d < DIAS; d++) f.run(d, aIso(d));
  PRODUCTOS.forEach((n, i) => db.prepare('INSERT INTO dim_producto VALUES(?,?)').run(i, n)); CANALES.forEach((n, i) => db.prepare('INSERT INTO dim_canal VALUES(?,?)').run(i, n));
  const h = db.prepare('INSERT INTO hechos_ventas VALUES(?,?,?,?,?,?)');
  for (let v = 0; v < chico.ventas; v++) for (let p = chico.vInicio[v]; p < chico.vInicio[v + 1]; p++) h.run(v, chico.vDia[v], chico.pProducto[p], chico.vCanal[v], chico.pCantidad[p], chico.pImporte[p]);
  db.exec('COMMIT');
  for (const q of FILTROS) {
    const filas = db.prepare(aSql(q)).all(); const r = consultar(chico, q);
    assert.equal(filas.reduce((s, x) => s + x.ventas, 0), r.total);
    for (const x of filas) assert.equal(x.ventas, r.porProducto[PRODUCTOS.indexOf(x.nombre)]);
    if (q.producto !== undefined) assert.equal(filas[0].tickets, r.tickets);
  }
});
test('el tablero y la agregación de MongoDB devuelven lo mismo', () => {
  const docs = []; for (let v = 0; v < chico.ventas; v++) { const partidas = []; for (let p = chico.vInicio[v]; p < chico.vInicio[v + 1]; p++) partidas.push({ producto: PRODUCTOS[chico.pProducto[p]], cantidad: chico.pCantidad[p], importe: chico.pImporte[p] }); docs.push({ fecha: aIso(chico.vDia[v]), canal: CANALES[chico.vCanal[v]], partidas }); }
  for (const q of FILTROS) { const filas = aggregate(docs, aMongo(q)); const r = consultar(chico, q); assert.equal(filas.reduce((s, x) => s + x.ventas, 0), r.total); if (q.producto !== undefined) assert.equal(filas[0].tickets, r.tickets); }
});
test('compara contra las mismas fechas del año anterior, incluso en bisiesto', () => {
  const r = anterior({ desde: aDia('2024-02-29'), hasta: aDia('2024-02-29') }); assert.equal(aIso(r.desde), '2023-02-28');
  assert.equal(anterior({ desde: 0, hasta: 30 }), null);
});
test('los hallazgos detectan la caída de agosto de 2024', () => {
  const a = generar(20); const q = { desde: aDia('2024-01-01'), hasta: aDia('2024-12-31'), producto: null, canal: null };
  assert.ok(hallazgos(a, q, consultar(a, q), consultar(a, anterior(q))).some((x) => x.includes('10/08/2024')));
});
test('los tickets del día suman el total del día', () => {
  const d = aDia('2025-05-09'); assert.equal(ticketsDelDia(chico, d, {}, 999).reduce((s, t) => s + t.total, 0), consultar(chico, { desde: d, hasta: d }).total);
});
test('la limpieza corrige formatos, quita repetidos y aparta lo dudoso', () => {
  const r = limpiar(CRUDOS); assert.equal(r.validas.length, 3); assert.equal(r.repetidas.length, 1); assert.deepEqual(r.revisar.map((x) => x.folio), ['A-104', 'A-105', 'A-106']);
  assert.ok(r.validas.every((x) => x.fecha === '2026-02-03')); assert.ok(fecha('hola').error);
});
