// Búsqueda con permisos sobre documentos ficticios. Corre completa en el navegador.
export const DOCUMENTOS = [
  { archivo: 'silos/protocolo-lluvia.md', origen: 'Protocolo.docx', roles: ['operacion', 'direccion'], texto: 'Con pronóstico de lluvia fuerte, cierre los silos 30 minutos antes. Los camiones esperan bajo techo. Recepción avisa a Producción y Compras.' },
  { archivo: 'mantenimiento/molino.md', origen: 'Manual_molino.pdf', roles: ['operacion', 'direccion'], texto: 'Si la vibración del molino supera 7 mm/s, cambie a la línea 2. Revise los rodamientos antes de volver a arrancar.' },
  { archivo: 'compras/politica-materia-prima.md', origen: 'Politica.docx', roles: ['operacion', 'direccion'], texto: 'Compre materia prima cuando el inventario cubra menos de tres días. Toda compra adelantada necesita autorización de Dirección.' },
  { archivo: 'direccion/margen-por-producto.md', origen: 'Costos.xlsx', roles: ['direccion'], texto: 'El margen del alimento 1 es de 16 %. El margen del alimento 2 es de 20 %. Son cifras ficticias.' },
  { archivo: 'direccion/contratos-clientes.md', origen: 'Contratos.pdf', roles: ['direccion'], texto: 'Los clientes con contrato anual reciben entrega urgente el mismo día. La penalización por retraso es de 2 %.' },
  { archivo: 'almacen/rotacion.md', origen: 'Almacen.pptx', roles: ['operacion', 'direccion'], texto: 'Las tarimas salen en orden de llegada. El producto terminado no debe pasar más de 45 días en almacén.' },
];
const VACIAS = new Set('a al algo como con cual cuales cuando cuanto de del el ella en es esta este hacer hago hay la las lo los me mi para por que se si sin su sus tiene un una y qué debo hace mas muy son'.split(' '));
export const palabras = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^a-z0-9]+/).filter((p) => (p.length > 2 || /^\d+$/.test(p)) && !VACIAS.has(p)).map((p) => p.replace(/(es|s)$/, '').slice(0, 6));

export function buscar(pregunta, rol, docs = DOCUMENTOS) {
  const q = [...new Set(palabras(pregunta))];
  const puntuar = (d) => {
    const cuerpo = new Set(palabras(`${d.archivo} ${d.texto}`));
    return q.reduce((s, p) => s + (cuerpo.has(p) ? Math.log(1 + docs.length / docs.filter((o) => palabras(`${o.archivo} ${o.texto}`).includes(p)).length) : 0), 0);
  };
  const todos = docs.map((d) => ({ doc: d, puntos: puntuar(d) })).filter((r) => r.puntos > 0).sort((a, b) => b.puntos - a.puntos);
  const permitidos = todos.filter((r) => r.doc.roles.includes(rol));
  if (!permitidos.length) return { respuesta: null, fuente: null };
  const { doc } = permitidos[0];
  const frases = doc.texto.split(/(?<=\.)\s+/);
  const valor = (f) => palabras(f).filter((p) => q.includes(p)).length;
  const mejor = frases.reduce((a, b) => (valor(b) > valor(a) ? b : a));
  return { respuesta: mejor, fuente: doc.archivo };
}
