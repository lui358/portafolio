// Limpieza de capturas: corrige lo evidente y aparta lo dudoso. Nunca adivina.
const MESES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };
export const CRUDOS = [
  { folio: 'A-101', fecha: '03/02/2026', producto: 'Alimento 1', importe: '1,200.00' },
  { folio: 'A-102', fecha: '2026-02-03', producto: 'ALIMENTO 2', importe: '330 pts' },
  { folio: 'A-103', fecha: '3-feb-26', producto: 'alimento 3 ', importe: '1 320.00' },
  { folio: 'A-101', fecha: '03/02/2026', producto: 'Alimento 1', importe: '1,200.00' },
  { folio: 'A-104', fecha: '03/02/2062', producto: 'Alimento 4', importe: '260.00' },
  { folio: 'A-105', fecha: '04/02/2026', producto: 'Alimento 5', importe: '1I2.00' },
  { folio: 'A-106', fecha: '31/02/2026', producto: 'Alimento 6', importe: '450.00' },
];
export function fecha(t, hoy = '2026-11-30') {
  const s = String(t).trim().toLowerCase(); let a; let m; let d; let x;
  if ((x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [, a, m, d] = x.map(Number);
  else if ((x = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) [, d, m, a] = x.map(Number);
  else if ((x = s.match(/^(\d{1,2})-([a-z]{3})-(\d{2})$/))) { d = +x[1]; m = MESES[x[2]]; a = 2000 + +x[3]; } else return { error: 'La fecha no se entiende' };
  const f = new Date(Date.UTC(a, m - 1, d));
  if (!m || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return { error: 'Esa fecha no existe' };
  const iso = f.toISOString().slice(0, 10);
  return iso > hoy ? { error: 'La fecha está en el futuro' } : { valor: iso };
}
export function importe(t) {
  const s = String(t).replace(/pts|[$,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) > 0 ? { valor: Number(s) } : { error: 'El importe tiene una letra o está vacío' };
}
export function limpiar(filas) {
  const validas = []; const revisar = []; const repetidas = []; const vistos = new Set();
  filas.forEach((f, fila) => {
    if (vistos.has(f.folio)) { repetidas.push({ ...f, fila }); return; }
    vistos.add(f.folio);
    const a = fecha(f.fecha); const b = importe(f.importe);
    if (a.error || b.error) revisar.push({ ...f, fila, campo: a.error ? 'fecha' : 'importe', motivo: a.error ?? b.error });
    else { const p = f.producto.trim().toLowerCase(); validas.push({ folio: f.folio, fecha: a.valor, producto: p[0].toUpperCase() + p.slice(1), importe: b.valor }); }
  });
  return { validas, revisar, repetidas };
}
