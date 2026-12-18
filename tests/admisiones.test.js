import test from 'node:test';
import assert from 'node:assert/strict';
import { Admisiones, LEADS, ASESORES, HORA, MIN, CAMPUS, DOCUMENTOS, normalizar, local, buscarEspacio, nivel, puede, total } from '../js/admisiones.js';
const MARTES = Date.UTC(2027, 1, 2, 16, 0); // martes 02/02/2027, 09:00 en Culiacán
const crear = (i = 0, t = MARTES) => { const a = new Admisiones(t); return [a, a.recibir(...LEADS[i])]; };
const llamar = (a, e, r) => { a.avanzarA(e.cita.inicio); a.resultado(e, r); };
const hastaPrueba = (i, t) => { const [a, e] = crear(i, t); llamar(a, e, 'si'); a.confirmar(e); return [a, e]; };
const hastaPropuesta = () => { const [a, e] = hastaPrueba(); a.entrar(e); a.avanzarA(e.acceso.vence); llamar(a, e, 'si'); return [a, e]; };

test('Meta y Google quedan con los mismos campos', () => {
  assert.deepEqual(Object.keys(normalizar(...LEADS[0])), Object.keys(normalizar(...LEADS[1])));
  assert.throws(() => normalizar('Meta', { field_data: [] }), /incompleto/);
});
test('un lead repetido no crea otro expediente', () => {
  const [a, e] = crear(); const [o, aviso] = structuredClone(LEADS[0]);
  aviso.field_data[1].values[0] = ' LAURA@example.com ';
  assert.equal(a.recibir(o, aviso), e); assert.equal(a.expedientes.length, 1);
});
test('la hora local respeta el horario de verano', () => {
  assert.equal(local(Date.UTC(2027, 0, 15, 12), 'Europe/Madrid').hora, 13);
  assert.equal(local(Date.UTC(2027, 6, 15, 12), 'Europe/Madrid').hora, 14);
});
test('toda llamada cae en horario del asesor, del cliente y en su idioma, a cualquier hora de la semana', () => {
  for (let h = 0; h < 168; h += 1) for (let i = 0; i < LEADS.length; i += 1) {
    const [a, e] = hastaPrueba(i, MARTES + h * HORA + 7 * MIN); a.entrar(e); const fin = e.acceso.vence; a.avanzarA(fin);
    const s = ASESORES.find((x) => x.id === e.cita.asesor); const l = local(e.cita.inicio, s.zona); const c = local(e.cita.inicio, e.zona);
    assert.ok(s.idiomas.includes(e.idioma)); assert.ok(l.dia > 0 && l.dia < 6 && l.hora >= 9 && l.hora <= 17.5); assert.ok(c.hora >= 9 && c.hora <= 19.5);
    assert.ok(e.cita.inicio >= fin + 15 * MIN); assert.equal(e.cita.fuera, e.cita.inicio > fin + 12 * HORA);
    assert.equal(a.bitacora.some((b) => b.tipo === 'alerta'), e.cita.fuera);
  }
});
test('la segunda llamada busca la hora en que llegó el lead', () => {
  const base = { desde: Date.UTC(2027, 1, 2, 15), horas: 10, zona: 'America/Bogota', asesor: ASESORES[0] };
  assert.equal(local(buscarEspacio({ ...base, preferida: 15 }), 'America/Bogota').hora, 15);
  assert.ok(local(buscarEspacio(base), 'America/Bogota').hora < 15);
});
test('un asesor no recibe dos llamadas a la vez', () => {
  const a = new Admisiones(MARTES); for (const l of LEADS) a.recibir(...l);
  for (const x of a.citas) for (const y of a.citas) if (x !== y && x.asesor === y.asesor) assert.ok(Math.abs(x.inicio - y.inicio) >= 30 * MIN);
});
test('la prueba solo abre el tema 1, no acredita y se cierra a las 3 horas', () => {
  const [a, e] = hastaPrueba(); assert.equal(nivel(e, a.ahora), 'ninguno'); a.entrar(e);
  assert.deepEqual(CAMPUS.filter((r) => puede(nivel(e, a.ahora), r.id)).map((r) => r.id), ['s1m1c1t1']);
  const entro = a.ahora; a.avanzarA(entro + 3 * HORA - MIN); assert.equal(nivel(e, a.ahora), 'prueba');
  a.avanzarA(entro + 3 * HORA); assert.equal(nivel(e, a.ahora), 'ninguno'); assert.equal(e.acceso.clave, null); assert.equal(e.etapa, 4);
  assert.throws(() => a.entrar(e));
});
test('la clave temporal dura de 2 a 3 horas', () => {
  for (const [h, ok] of [[1, false], [2, true], [3, true], [4, false]]) { const [a, e] = crear(); llamar(a, e, 'si'); if (ok) a.confirmar(e, h); else assert.throws(() => a.confirmar(e, h)); }
});
test('una clave sin usar vence y también genera llamada', () => {
  const [a, e] = hastaPrueba(); a.avanzarA(e.acceso.vence); assert.equal(e.etapa, 4); assert.ok(e.cita);
});
test('pagar no lo hace alumno: faltan documentos', () => {
  const [a, e] = hastaPropuesta(); assert.throws(() => a.pagar(e)); assert.throws(() => a.proponer(e, ['costos']));
  a.proponer(e, ['requisitos', 'costos', 'promocion', 'cupon']); assert.equal(e.oferta.total, 850); a.pagar(e);
  assert.deepEqual(CAMPUS.filter((r) => puede(nivel(e, a.ahora), r.id)).map((r) => r.tipo), ['temario', 'temario']);
  for (const d of DOCUMENTOS.slice(0, -1)) a.entregar(e, d); assert.equal(nivel(e, a.ahora), 'intermedio');
  assert.throws(() => a.sincronizar(e, { actividad: 'Ensayo del tema 1', nota: 9 }));
  a.entregar(e, DOCUMENTOS.at(-1)); assert.equal(nivel(e, a.ahora), 'alumno'); assert.ok(CAMPUS.every((r) => puede('alumno', r.id)));
  const n = { actividad: 'Ensayo del tema 1', nota: 9 };
  assert.equal(a.sincronizar(e, n), true); assert.equal(a.sincronizar(e, n), false); a.sincronizar(e, { ...n, nota: 10 });
  assert.deepEqual(e.avances, [{ ...n, nota: 10 }]);
});
test('tres llamadas sin respuesta cierran el expediente', () => {
  const [a, e] = crear(); for (let i = 0; i < 3; i += 1) llamar(a, e, 'sin'); assert.ok(e.cerrado); assert.equal(a.proximo(), null);
});
test('sin descuentos se cobra completo', () => assert.equal(total(['costos']), 1000));
