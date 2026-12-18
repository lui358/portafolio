// Reglas de aviso ficticias: qué se reporta, a quién y qué pasa si nadie contesta.
export const SUCESOS = {
  camion: { nombre: 'Llega un camión', texto: 'Camión en el acceso. Hora registrada.', dia: ['Recepción'], noche: ['Guardia'], prioridad: 'Normal' },
  persona: { nombre: 'Alguien fuera de horario', texto: 'Movimiento en una zona cerrada.', dia: [], noche: ['Guardia', 'Seguridad'], prioridad: 'Urgente', escala: 'Dirección', motivo: 'De día hay personal trabajando: se guarda en la bitácora y no molesta a nadie.' },
  lluvia: { nombre: 'Lluvia con silo abierto', texto: 'Llueve y un silo sigue abierto.', dia: ['Recepción', 'Producción'], noche: ['Guardia', 'Producción'], prioridad: 'Urgente', escala: 'Dirección' },
  senal: { nombre: 'Cámara sin señal', texto: 'Una cámara dejó de responder.', dia: ['Sistemas'], noche: ['Sistemas'], prioridad: 'Normal', escala: 'Mantenimiento' },
};
export function ruta(suceso, turno) {
  const s = SUCESOS[suceso];
  const destinos = s[turno];
  if (!destinos.length) return { destinos, texto: s.texto, prioridad: 'Solo bitácora', escala: null, motivo: s.motivo };
  return { destinos, texto: s.texto, prioridad: s.prioridad, escala: s.escala ? `Si nadie responde en 5 minutos, avisa a ${s.escala}.` : 'No necesita respuesta.', motivo: null };
}
// Transmisiones públicas de terceros que permiten incrustarse. No son cámaras de mis proyectos.
export const CAMARAS = [
  { id: 'r9Ll7kLTrx0', nombre: 'Ciudad de México', lugar: 'Vista sur desde la Torre Latinoamericana', fuente: 'Webcams de México', uso: 'Tránsito y visibilidad' },
  { id: 'KzsNnyN8D_Q', nombre: 'Aeropuerto de Los Ángeles', lugar: 'Pistas 25L y 25R', fuente: 'Airline Videos Live', uso: 'Llegadas y salidas' },
  { id: 'xytHO8TgCBE', nombre: 'Volcán Popocatépetl', lugar: 'Vista desde Tlamacas', fuente: 'Webcams de México', uso: 'Clima y riesgo' },
  { id: '2juLrCH5w9U', nombre: 'Cruce vial', lugar: 'Springboro, Ohio', fuente: 'City of Springboro', uso: 'Flujo de vehículos' },
];
