// Costos por fórmula con precios inventados. La unidad son puntos (pts), no dinero.
export const PRECIOS = { insumo1: 100, insumo2: 80, insumo3: 160 };
export const OPERACION = 20; // mano de obra y gastos por tonelada
export const PRODUCTOS = [
  { nombre: 'Alimento 1', receta: { insumo1: 0.5, insumo2: 0.3, insumo3: 0.2 }, precio: 150 },
  { nombre: 'Alimento 2', receta: { insumo1: 0.4, insumo2: 0.4, insumo3: 0.2 }, precio: 155 },
  { nombre: 'Alimento 3', receta: { insumo1: 0.6, insumo2: 0.3, insumo3: 0.1 }, precio: 140 },
];
export const MINIMO = 0.1;

export function costo(producto, insumo1 = PRECIOS.insumo1) {
  const precios = { ...PRECIOS, insumo1 };
  return Object.entries(producto.receta).reduce((s, [k, v]) => s + v * precios[k], OPERACION);
}
export const margen = (producto, insumo1) => 1 - costo(producto, insumo1) / producto.precio;
export const precioSugerido = (producto, insumo1) => Math.max(producto.precio, Math.ceil(costo(producto, insumo1) / (1 - MINIMO)));

/** Resultado del día: une ventas, grano perdido, compras y refacciones. */
export function resultado({ p, insumo1 }, gastoRefacciones = 0) {
  const eligio = (id) => p.resueltas.find((r) => r.id === id);
  const partidas = [
    { nombre: 'Ventas', valor: p.ventas },
    { nombre: 'Costo de lo vendido', valor: -p.vendido * costo(PRODUCTOS[0], insumo1) },
    { nombre: 'Grano perdido por lluvia', valor: -p.perdido * insumo1 },
    { nombre: 'Compra adelantada', valor: eligio('insumo1')?.buena ? -45 * insumo1 * 0.03 : 0 },
    { nombre: 'Refacciones', valor: -gastoRefacciones },
  ].map((x) => ({ ...x, valor: x.valor || 0 }));
  return { partidas, utilidad: partidas.reduce((s, x) => s + x.valor, 0) };
}
