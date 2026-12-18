// Folios ficticios: de la solicitud a la factura.
export const ETAPAS = ['Solicitud', 'Cotización', 'Autorización', 'Entrega', 'Factura'];
export const COTIZACIONES = {
  sensor: [
    { id: 'A', proveedor: 'Proveedor A', precio: 70, entrega: 'Hoy', garantia: '12 meses' },
    { id: 'B', proveedor: 'Proveedor B', precio: 60, entrega: '4 días', garantia: '3 meses' },
    { id: 'C', proveedor: 'Proveedor C', precio: 65, entrega: 'Mañana', garantia: '12 meses' },
  ],
  rodamiento: [
    { id: 'A', proveedor: 'Proveedor A', precio: 185, entrega: 'Hoy', garantia: '12 meses' },
    { id: 'B', proveedor: 'Proveedor B', precio: 150, entrega: '6 días', garantia: '6 meses' },
    { id: 'C', proveedor: 'Proveedor C', precio: 170, entrega: 'Mañana', garantia: '12 meses' },
  ],
};
export function folios({ p, compras }) {
  const porHora = (horas) => Math.max(0, horas.filter((h) => p.minuto >= h).length - 1);
  const porCompra = (clave) => {
    const c = compras[clave];
    if (!c) return 1;
    const pasado = p.minuto - c.minuto;
    return pasado < 20 ? 2 : pasado < 90 ? 3 : 4;
  };
  const lista = [
    { folio: 101, pieza: 'Banda transportadora', area: 'Recepción', etapa: porHora([0, 0, 0, 0, 600]), precio: 270 },
    { folio: 102, pieza: 'Filtros de aire', area: 'Producción', etapa: porHora([0, 500, 570, 690, 840]), precio: 40 },
    { folio: 103, pieza: 'Sensor de humedad', area: 'Almacén', etapa: porCompra('sensor'), clave: 'sensor' },
  ];
  if (p.resueltas.some((r) => r.id === 'molino')) lista.push({ folio: 104, pieza: 'Rodamiento del molino', area: 'Mantenimiento', etapa: porCompra('rodamiento'), clave: 'rodamiento', nota: 'Mantenimiento usó la pieza de reserva. Hay que reponerla.' });
  return lista.map((f) => ({ ...f, precio: f.precio ?? COTIZACIONES[f.clave].find((c) => c.id === compras[f.clave]?.id)?.precio ?? null, espera: Boolean(f.clave && !compras[f.clave]) }));
}
export const gasto = (dia) => folios(dia).filter((f) => f.clave && f.precio).reduce((s, f) => s + f.precio, 0);
export function autorizar(dia, clave, id) {
  const f = folios(dia).find((x) => x.clave === clave && x.espera);
  if (!f || !COTIZACIONES[clave].some((c) => c.id === id)) return false;
  dia.compras[clave] = { id, minuto: dia.p.minuto };
  dia.guardar();
  return true;
}
