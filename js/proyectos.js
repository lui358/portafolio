// Une los proyectos: cada uno resume su estado a partir del mismo día.
import { PRODUCTOS, margen, MINIMO, resultado } from './costos.js';
import { folios, gasto } from './refacciones.js';
import { hora } from './planta.js';

export const CARTERA = [
  { id: 'planta', nombre: 'Planta y producción', equipo: 'Producción', etapa: 'En uso', avance: 100, meta: 'Ver silos, línea, almacén y clima en una pantalla.', documento: 'Guía de operación', sigue: 'Agregar el pronóstico de tres días.', pagina: 'planta.html' },
  { id: 'camaras', nombre: 'Cámaras y avisos', equipo: 'Seguridad', etapa: 'En uso', avance: 100, meta: 'Que cada aviso llegue a quien puede actuar.', documento: 'Reglas de aviso por turno', sigue: 'Revisar los avisos que nadie atendió.', pagina: 'camaras.html' },
  { id: 'costos', nombre: 'Costos y ventas', equipo: 'Dirección', etapa: 'En uso', avance: 100, meta: 'Conocer el margen antes de fijar un precio.', documento: 'Catálogo de fórmulas', sigue: 'Comparar contra el mes anterior.', pagina: 'costos.html' },
  { id: 'datos', nombre: 'Análisis de datos', equipo: 'Dirección', etapa: 'En uso', avance: 100, meta: 'Comparar periodos, productos y canales.', documento: 'Diccionario de datos', sigue: 'Sumar el costo por partida.', pagina: 'datos.html' },
  { id: 'refacciones', nombre: 'Refacciones y compras', equipo: 'Compras', etapa: 'En uso', avance: 100, meta: 'Seguir cada pieza, de la solicitud a la factura.', documento: 'Manual por tipo de usuario', sigue: 'Autorizar desde el celular.', pagina: 'refacciones.html' },
  { id: 'equipos', nombre: 'Proyectos y equipos', equipo: 'Sistemas', etapa: 'En uso', avance: 100, meta: 'Saber quién hace qué y qué falta.', documento: 'Acuerdos de trabajo', sigue: 'Cerrar las tareas del día.', pagina: 'proyectos.html' },
  { id: 'boveda', nombre: 'Bóveda de documentos', equipo: 'Sistemas', etapa: 'Piloto', avance: 62, meta: 'Consultar manuales y políticas con permisos.', documento: 'Política de acceso', sigue: 'Sumar los documentos de otra área.', pagina: 'boveda.html' },
  { id: 'ia', nombre: 'Servidor de IA', equipo: 'Sistemas', etapa: 'En uso', avance: 100, meta: 'Atender a todos sin sobrecalentar el equipo.', documento: 'Límites y prioridades', sigue: 'Medir el consumo por área.', pagina: 'demo.html' },
  { id: 'movil', nombre: 'Control desde el celular', equipo: 'Sistemas', etapa: 'Pruebas', avance: 81, meta: 'Llevar lo urgente al celular de cada responsable.', documento: 'Lista de pruebas', sigue: 'Probar una semana con Dirección.' },
  { id: 'venta', nombre: 'Punto de venta', equipo: 'Ventas', etapa: 'Diseño', avance: 34, meta: 'Registrar la venta donde ocurre.', documento: 'Requisitos', sigue: 'Validar los flujos con Ventas.' },
];
const pct = (x) => `${(x * 100).toFixed(1)} %`;
export const dinero = (n) => `${n < 0 ? '−' : ''}${Math.round(Math.abs(n)).toLocaleString('es-MX')} pts`;

/** Tareas que el día va creando por sí solo para cada equipo. */
export function tareas(dia) {
  const { p } = dia;
  const t = [{ titulo: 'Revisar los avisos de la noche', equipo: 'Seguridad', desde: 480, dura: 40 }];
  const r = (id) => p.resueltas.find((x) => x.id === id);
  if (r('tormenta')) t.push({ titulo: r('tormenta').buena ? 'Revisar los sellos de los silos' : 'Retirar el grano mojado', equipo: 'Producción', desde: 555, dura: 70 });
  if (r('insumo1')) t.push({ titulo: r('insumo1').buena ? 'Recibir la compra del insumo 1' : 'Ajustar el plan de producción', equipo: 'Compras', desde: 650, dura: 80 });
  if (r('molino')) t.push({ titulo: r('molino').buena ? 'Cambiar el rodamiento del molino' : 'Reparar el molino', equipo: 'Mantenimiento', desde: 750, dura: r('molino').buena ? 60 : 150 });
  if (r('pedido')) t.push({ titulo: r('pedido').buena ? 'Dar seguimiento a la entrega urgente' : 'Recuperar al cliente del pedido', equipo: 'Ventas', desde: 905, dura: 60 });
  for (const f of folios(dia)) if (f.espera) t.push({ titulo: `Elegir cotización: ${f.pieza.toLowerCase()}`, equipo: 'Compras', desde: p.minuto, dura: Infinity });
  return t.filter((x) => p.minuto >= x.desde).map((x) => ({ ...x, hecha: p.minuto >= x.desde + x.dura }));
}

/** Estado breve de cada proyecto para el tablero general. */
export function tablero(dia) {
  const { p, insumo1 } = dia;
  const peor = PRODUCTOS.reduce((a, b) => (margen(a, insumo1) < margen(b, insumo1) ? a : b));
  const espera = folios(dia).filter((f) => f.espera).length;
  const abiertas = tareas(dia).filter((t) => !t.hecha).length;
  const leyendo = p.minuto % 12 < 5 && !p.terminado;
  return {
    planta: { estado: p.pendientes.length || p.ritmo === 0 ? 'alerta' : p.ritmo < 1 || p.lluvia ? 'atencion' : 'normal', dato: `${Math.round(p.producido)} t`, texto: p.pendientes[0]?.titulo ?? (p.lluvia ? 'Trabajando bajo la lluvia' : 'producidas hoy') },
    camaras: { estado: p.lluvia ? 'atencion' : 'normal', dato: `${p.mensajes.length} ${p.mensajes.length === 1 ? "aviso" : "avisos"}`, texto: `El último, a las ${hora(p.mensajes[0].minuto)}` },
    costos: { estado: margen(peor, insumo1) < MINIMO ? 'alerta' : 'normal', dato: dinero(resultado(dia, gasto(dia)).utilidad), texto: `Margen más bajo: ${peor.nombre.toLowerCase()}, ${pct(margen(peor, insumo1))}` },
    datos: { estado: 'normal', dato: 'Cinco años', texto: 'de ventas inventadas para explorar' },
    refacciones: { estado: espera ? 'atencion' : 'normal', dato: `${folios(dia).length} folios`, texto: espera ? `${espera} ${espera === 1 ? 'espera' : 'esperan'} tu elección` : 'Todo autorizado' },
    equipos: { estado: 'normal', dato: `${abiertas} ${abiertas === 1 ? 'tarea abierta' : 'tareas abiertas'}`, texto: `${CARTERA.length} proyectos en cuatro etapas` },
    boveda: { estado: 'normal', dato: `${p.documentos} documentos`, texto: 'Cada quien ve lo que le corresponde' },
    ia: { estado: 'normal', dato: leyendo ? '80 °C' : '64 °C', texto: leyendo ? 'Leyendo un reporte' : 'En espera del siguiente reporte' },
  };
}

/** El camino que siguió el último suceso a través de los proyectos. */
export function recorrido(dia) {
  const { p } = dia;
  const d = p.pendientes[0];
  if (d) return { titulo: d.titulo, pasos: [{ id: 'planta', texto: 'Detecta el problema' }, { id: 'camaras', texto: 'Avisa a Dirección' }] };
  const u = p.resueltas.at(-1);
  if (!u) return null;
  const b = u.buena;
  const caminos = {
    tormenta: [['planta', b ? 'Cierra los silos' : 'Entra agua al silo'], ['camaras', 'Avisa a las áreas'], ['equipos', b ? 'Programa revisar los sellos' : 'Programa retirar el grano'], ['costos', b ? 'Registra cero pérdidas' : 'Registra el grano perdido']],
    insumo1: [['planta', b ? 'Mantiene el ritmo' : 'Baja el ritmo al 60 %'], ['camaras', b ? 'Avisa que viene el insumo 1' : 'Avisa a Ventas'], ['equipos', b ? 'Programa la recepción' : 'Ajusta el plan'], ['costos', b ? 'Suma la compra adelantada' : 'Refleja la venta menor']],
    molino: [['planta', b ? 'Cambia a la línea 2' : 'Sigue hasta la falla'], ['camaras', 'Avisa a Mantenimiento'], ['refacciones', 'Abre el folio 104'], ['equipos', 'Asigna la reparación'], ['costos', 'Suma la pieza autorizada']],
    pedido: [['camaras', b ? 'Avisa a Almacén' : 'Avisa a Dirección'], ['planta', b ? 'Aparta el producto' : 'Conserva el producto'], ['equipos', b ? 'Da seguimiento a la entrega' : 'Intenta recuperar al cliente'], ['costos', b ? 'Registra la venta' : 'La venta no llega']],
  };
  // Antes de que llegue la lluvia todavía no hay consecuencias que contar.
  if (u.id === 'tormenta' && p.minuto < 555) caminos.tormenta = [['planta', b ? 'Cierra los silos' : 'Sigue con los silos abiertos'], ['camaras', b ? 'Avisa a Recepción y Compras' : 'Avisa a Recepción']];
  return { titulo: u.titulo, pasos: caminos[u.id].map(([id, texto]) => ({ id, texto })) };
}
