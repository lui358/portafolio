// Almacén de datos ficticio en memoria: modelo estrella guardado por columnas.
// Hechos: partidas de venta. Dimensiones: fecha, producto y canal.
export const PRODUCTOS = Array.from({ length: 12 }, (_, i) => `Alimento ${i + 1}`);
export const CANALES = ['Canal 1', 'Canal 2', 'Canal 3'];
const PESO = [14, 12, 11, 10, 9, 8, 8, 7, 7, 6, 5, 3];
const PRECIO = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]; // puntos inventados, no dinero
const INICIO = Date.UTC(2022, 0, 1);
const MS = 86400000;
export const DIAS = Math.round((Date.UTC(2026, 11, 1) - INICIO) / MS); // del 01/01/2022 al 30/11/2026

export const aIso = (dia) => new Date(INICIO + dia * MS).toISOString().slice(0, 10);
export const aDia = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - INICIO) / MS);
export const aTexto = (dia) => aIso(dia).split('-').reverse().join('/');
export const semana = (dia) => new Date(INICIO + dia * MS).getUTCDay();

function azar(semilla) { // mulberry32: mismos datos en cada visita
  let a = semilla;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const SEMANA = [0.35, 1.12, 1.02, 1, 1.05, 1.2, 1.26];
const FALLA = [aDia('2024-08-10'), aDia('2024-08-24')];
const BAJA = [aDia('2023-04-01'), aDia('2023-05-31')];

export function generar(porDia = 100, semilla = 2026) {
  const r = azar(semilla);
  const maxV = Math.ceil(DIAS * porDia * 1.3) + DIAS; const maxP = maxV * 3;
  const vDia = new Uint16Array(maxV); const vCanal = new Uint8Array(maxV); const vInicio = new Uint32Array(maxV + 1);
  const pProducto = new Uint8Array(maxP); const pCantidad = new Uint8Array(maxP); const pImporte = new Uint32Array(maxP); // centésimas de punto
  const diaInicio = new Uint32Array(DIAS + 1);
  let v = 0; let p = 0;
  for (let d = 0; d < DIAS; d++) {
    diaInicio[d] = v;
    const avance = d / DIAS; const fecha = new Date(INICIO + d * MS);
    let f = (0.75 + 0.5 * avance) * SEMANA[semana(d)] * (1 + 0.14 * Math.cos((fecha.getUTCMonth() / 12) * 2 * Math.PI));
    const falla = d >= FALLA[0] && d <= FALLA[1];
    if (falla) f *= 0.45;
    if (d >= BAJA[0] && d <= BAJA[1]) f *= 0.6;
    const n = Math.max(1, Math.round(porDia * f * (0.85 + r() * 0.3)));
    for (let i = 0; i < n; i++) {
      const c = r(); const canal = c < 0.72 ? 0 : c < 0.9 ? 1 : 2;
      vDia[v] = d; vCanal[v] = canal; vInicio[v] = p;
      const q = r(); const lineas = q < 0.4 ? 1 : q < 0.68 ? 2 : q < 0.85 ? 3 : q < 0.95 ? 4 : 5;
      let x = r() * 100; let prod = 0; while (x > PESO[prod]) { x -= PESO[prod]; prod++; }
      const salto = [1, 5, 7, 11][Math.floor(r() * 4)]; // primos con 12: no repite producto en la venta
      for (let k = 0; k < lineas; k++) {
        const id = (prod + k * salto) % 12;
        const cant = 1 + Math.floor(r() * [4, 9, 20][canal]);
        pProducto[p] = id; pCantidad[p] = cant;
        pImporte[p] = Math.round(cant * PRECIO[id] * 100 * (0.68 + 0.42 * avance) * [1, 0.97, 0.92][canal]);
        p++;
      }
      v++;
    }
  }
  diaInicio[DIAS] = v; vInicio[v] = p;
  return { ventas: v, partidas: p, vDia, vCanal, vInicio, pProducto, pCantidad, pImporte, diaInicio };
}

/** Una sola pasada por las partidas del periodo. Los importes salen en centésimas exactas. */
export function consultar(a, { desde = 0, hasta = DIAS - 1, producto = null, canal = null } = {}) {
  const porDia = new Float64Array(hasta - desde + 1);
  const porProducto = new Float64Array(PRODUCTOS.length); const porCanal = new Float64Array(CANALES.length);
  let total = 0; let tickets = 0;
  const v1 = a.diaInicio[hasta + 1];
  const leidas = a.vInicio[v1] - a.vInicio[a.diaInicio[desde]];
  for (let v = a.diaInicio[desde]; v < v1; v++) {
    const c = a.vCanal[v]; const conCanal = canal === null || c === canal; let suma = 0;
    for (let p = a.vInicio[v], fin = a.vInicio[v + 1]; p < fin; p++) {
      const id = a.pProducto[p]; const imp = a.pImporte[p];
      if (conCanal) porProducto[id] += imp;
      if (producto === null || id === producto) suma += imp;
    }
    if (!suma) continue;
    porCanal[c] += suma;
    if (conCanal) { total += suma; tickets++; porDia[a.vDia[v] - desde] += suma; }
  }
  return { total, tickets, porDia, porProducto, porCanal, leidas };
}

export function porMes(porDia, desde = 0) {
  const meses = new Map();
  porDia.forEach((x, i) => { const k = aIso(desde + i).slice(0, 7); meses.set(k, (meses.get(k) ?? 0) + x); });
  return [...meses].map(([mes, valor]) => ({ mes, valor }));
}
/** El mismo periodo, un año antes; null si no hay historia. */
export function anterior({ desde, hasta, ...resto }) {
  const mover = (d) => { const [y, m, n] = aIso(d).split('-').map(Number); const ultimo = new Date(Date.UTC(y - 1, m, 0)).getUTCDate(); return Math.round((Date.UTC(y - 1, m - 1, Math.min(n, ultimo)) - INICIO) / MS); };
  const r = { ...resto, desde: mover(desde), hasta: mover(hasta) };
  return r.desde < 0 ? null : r;
}
export function ticketsDelDia(a, dia, { producto = null, canal = null } = {}, limite = 6) {
  const t = [];
  for (let v = a.diaInicio[dia]; v < a.diaInicio[dia + 1]; v++) {
    if (canal !== null && a.vCanal[v] !== canal) continue;
    const partidas = [];
    for (let p = a.vInicio[v]; p < a.vInicio[v + 1]; p++) partidas.push({ producto: a.pProducto[p], cantidad: a.pCantidad[p], importe: a.pImporte[p] });
    if (producto !== null && !partidas.some((x) => x.producto === producto)) continue;
    t.push({ folio: v + 1, canal: a.vCanal[v], partidas, total: partidas.reduce((s, x) => s + x.importe, 0) });
  }
  return t.sort((x, y) => y.total - x.total).slice(0, limite);
}

export function aSql({ desde, hasta, producto = null, canal = null }) {
  return `SELECT p.nombre,
       SUM(h.importe)             AS ventas,
       COUNT(DISTINCT h.venta_id) AS tickets
FROM hechos_ventas h
JOIN dim_fecha    f ON f.id = h.fecha_id
JOIN dim_producto p ON p.id = h.producto_id
JOIN dim_canal    c ON c.id = h.canal_id
WHERE f.fecha BETWEEN '${aIso(desde)}' AND '${aIso(hasta)}'${producto === null ? '' : `\n  AND p.nombre = '${PRODUCTOS[producto]}'`}${canal === null ? '' : `\n  AND c.nombre = '${CANALES[canal]}'`}
GROUP BY p.nombre
ORDER BY ventas DESC;`;
}
export function aMongo({ desde, hasta, producto = null, canal = null }) {
  const filtro = { fecha: { $gte: aIso(desde), $lte: aIso(hasta) } };
  if (canal !== null) filtro.canal = CANALES[canal];
  return [{ $match: filtro }, { $unwind: '$partidas' },
    ...(producto === null ? [] : [{ $match: { 'partidas.producto': PRODUCTOS[producto] } }]),
    { $group: { _id: '$partidas.producto', ventas: { $sum: '$partidas.importe' }, tickets: { $sum: 1 } } },
    { $sort: { ventas: -1 } }];
}

/** Lo que conviene decirle a dirección. Son reglas sobre los datos, no un modelo de IA. */
export function hallazgos(a, filtro, actual, previo) {
  const l = []; const pct = (x) => `${Math.abs(x * 100).toFixed(1)} %`;
  if (previo?.total) { const c = actual.total / previo.total - 1; l.push(`Las ventas ${c >= 0 ? 'subieron' : 'bajaron'} ${pct(c)} contra el mismo periodo del año anterior.`); }
  if (filtro.producto === null && actual.total) { const i = actual.porProducto.indexOf(Math.max(...actual.porProducto)); l.push(`${PRODUCTOS[i]} aporta ${pct(actual.porProducto[i] / actual.total)} de las ventas.`); }
  const suma = Array(7).fill(0); const n = Array(7).fill(0);
  actual.porDia.forEach((x, i) => { const s = semana(filtro.desde + i); suma[s] += x; n[s]++; });
  if (actual.porDia.length >= 28) {
    const prom = suma.map((x, i) => x / n[i]); const i = prom.indexOf(Math.max(...prom));
    l.push(`El ${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][i]} es el mejor día: conviene llegar con inventario completo.`);
  }
  if (filtro.desde <= FALLA[0] && filtro.hasta >= FALLA[1]) {
    const media = (d, h) => consultar(a, { ...filtro, desde: d, hasta: h }).total / (h - d + 1);
    const c = media(...FALLA) / media(FALLA[0] - 28, FALLA[0] - 1) - 1;
    if (c < -0.2) l.push(`Del ${aTexto(FALLA[0])} al ${aTexto(FALLA[1])} la venta diaria cayó ${pct(c)}. Hay que preguntar qué pasó.`);
  }
  return l;
}
