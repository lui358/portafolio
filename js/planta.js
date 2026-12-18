// Simulación de una planta ficticia. Lógica pura: sin interfaz, sin red y sin datos reales.
export const INICIO = 8 * 60;
export const FIN = 18 * 60;
export const PRECIO = 150; // puntos por tonelada, inventado
export const META = { produccion: 120, ventas: 17600 };
const MEZCLA = [0.5, 0.3, 0.2];
const RITMO = 0.2; // toneladas por minuto

export const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

const DECISIONES = [
  {
    id: 'tormenta', minuto: 8 * 60 + 30, plazo: 45, titulo: 'Tormenta en camino',
    texto: 'Lluvia fuerte a las 09:15. Los silos están abiertos y hay camiones descargando.',
    opciones: [
      { id: 'cerrar', texto: 'Cerrar los silos', buena: true },
      { id: 'seguir', texto: 'Terminar la descarga' },
    ],
  },
  {
    id: 'insumo1', minuto: 10 * 60 + 45, plazo: 60, titulo: 'El insumo 1 no alcanza para mañana',
    texto: 'Al ritmo actual, producción tendrá que bajar después del mediodía.',
    opciones: [
      { id: 'comprar', texto: 'Adelantar la compra', buena: true },
      { id: 'esperar', texto: 'Esperar al pedido normal' },
    ],
  },
  {
    id: 'molino', minuto: 12 * 60 + 30, plazo: 45, titulo: 'Vibración alta en el molino',
    texto: 'El sensor marca el doble de lo normal. Todavía funciona.',
    opciones: [
      { id: 'mantener', texto: 'Usar la línea 2 y revisarlo', buena: true },
      { id: 'forzar', texto: 'Seguir hasta el cierre' },
    ],
  },
  {
    id: 'pedido', minuto: 15 * 60, plazo: 60, titulo: 'Pedido urgente de 40 toneladas',
    texto: 'Un cliente lo necesita hoy. Ventas pregunta si puede confirmarlo.',
    opciones: [
      { id: 'confirmar', texto: 'Confirmar y reservar unidades', buena: true },
      { id: 'posponer', texto: 'Ofrecerlo para mañana' },
    ],
  },
];

export class Planta {
  constructor() {
    this.minuto = INICIO;
    this.silos = [
      { nombre: 'Insumo 1', toneladas: 92, capacidad: 160 },
      { nombre: 'Insumo 2', toneladas: 104, capacidad: 160 },
      { nombre: 'Insumo 3', toneladas: 61, capacidad: 120 },
    ];
    this.silosAbiertos = true;
    this.almacen = 70;
    this.producido = 0;
    this.vendido = 0;
    this.ventas = 0;
    this.perdido = 0;
    this.lluvia = false;
    this.frenos = {};
    this.programados = [];
    this.pendientes = [];
    this.resueltas = [];
    this.mensajes = [];
    this.historial = [{ minuto: INICIO, ventas: 0 }];
    this.documentos = 214;
    this.#avisar('Dirección', 'Todos', 'Buenos días. Planta en marcha, seis áreas conectadas.', 'normal');
  }

  get terminado() { return this.minuto >= FIN; }
  get ritmo() { return Math.min(1, ...Object.values(this.frenos)); }
  get viento() { return this.lluvia ? 58 : this.minuto >= 510 && this.minuto < 620 ? 36 : 12; }
  get recibiendo() { return this.silosAbiertos && !this.lluvia && !this.terminado; }

  /** Estado de cada área, calculado a partir de lo que ocurre en la planta. */
  areas() {
    const espera = (id) => this.pendientes.some((d) => d.id === id);
    const a = (nombre, estado, texto) => ({ nombre, estado, texto });
    return [
      a('Recepción', espera('tormenta') ? 'alerta' : this.recibiendo ? 'normal' : 'atencion', this.recibiendo ? 'Descargando camiones' : 'Descarga detenida'),
      a('Producción', this.ritmo === 0 ? 'alerta' : this.ritmo < 1 ? 'atencion' : 'normal', this.ritmo === 0 ? 'Línea detenida' : `Línea al ${Math.round(this.ritmo * 100)} %`),
      a('Almacén', this.almacen < 25 ? 'atencion' : 'normal', `${Math.round(this.almacen)} t listas`),
      a('Ventas', espera('pedido') ? 'alerta' : 'normal', espera('pedido') ? 'Espera respuesta' : `${Math.round(this.vendido)} t entregadas`),
      a('Compras', espera('insumo1') ? 'alerta' : 'normal', espera('insumo1') ? 'Falta autorización' : 'Pedidos al día'),
      a('Mantenimiento', espera('molino') ? 'alerta' : 'molino' in this.frenos ? 'atencion' : 'normal', espera('molino') ? 'Revisa el molino' : 'molino' in this.frenos ? 'Trabajando en el molino' : 'Sin pendientes'),
    ];
  }

  decidir(id, opcion, porTiempo = false) {
    const i = this.pendientes.findIndex((d) => d.id === id);
    if (i < 0) return false;
    const d = this.pendientes[i];
    const elegida = d.opciones.find((o) => o.id === opcion);
    if (!elegida) throw new Error(`Opción desconocida: ${opcion}`);
    this.pendientes.splice(i, 1);
    this.resueltas.push({ id, titulo: d.titulo, opcion: elegida.texto, buena: Boolean(elegida.buena), porTiempo });
    if (porTiempo) this.#avisar('Sistema', 'Dirección', `Sin respuesta a tiempo: ${d.titulo.toLowerCase()}.`, 'alerta');
    this.#aplicar(opcion);
    return true;
  }

  avanzar(minutos = 1) {
    for (let i = 0; i < minutos && !this.terminado; i++) this.#minuto();
  }

  #minuto() {
    this.minuto += 1;
    const m = this.minuto;
    for (const d of DECISIONES) {
      if (d.minuto === m) {
        this.pendientes.push({ ...d, vence: m + d.plazo });
        this.#avisar('Sistema', 'Dirección', `${d.titulo}. Se necesita una decisión.`, 'alerta');
      }
    }
    for (const d of [...this.pendientes]) if (m >= d.vence) this.decidir(d.id, d.opciones.find((o) => !o.buena).id, true);

    if (m === 555) {
      this.lluvia = true;
      if (this.silosAbiertos) {
        this.silos[0].toneladas -= 18;
        this.perdido += 18;
        this.#avisar('Recepción', 'Dirección', 'Entró agua al silo del insumo 1. Se pierden 18 toneladas.', 'alerta');
      } else this.#avisar('Recepción', 'Dirección', 'Llueve fuerte. Silos cerrados, grano seco.', 'bien');
    }
    if (m === 620) {
      this.lluvia = false;
      this.silosAbiertos = true;
      this.#avisar('Recepción', 'Producción', 'Pasó la lluvia. Se reanuda la descarga.', 'normal');
    }
    const listos = this.programados.filter((p) => p.minuto <= m);
    this.programados = this.programados.filter((p) => p.minuto > m);
    listos.forEach((p) => p.hacer());

    if (this.recibiendo && m % 40 === 0) {
      const s = this.silos[(m / 40) % 3];
      s.toneladas = Math.min(s.capacidad, s.toneladas + 6);
      this.#avisar('Recepción', 'Almacén', `Entraron 6 t del ${s.nombre.toLowerCase()}.`, 'normal');
    }
    const posible = Math.min(...this.silos.map((s, i) => s.toneladas / MEZCLA[i]));
    const hecho = Math.min(RITMO * this.ritmo, posible);
    this.silos.forEach((s, i) => { s.toneladas -= hecho * MEZCLA[i]; });
    this.producido += hecho;
    this.almacen += hecho;
    this.#vender(Math.min(this.almacen, 0.14 + 0.06 * Math.sin((m - INICIO) / 70)));
    if (m % 15 === 0) this.historial.push({ minuto: m, ventas: this.ventas });
    if (m % 12 === 0) this.documentos += 1;
    if (m === FIN) this.#avisar('Sistema', 'Dirección', 'Cierre del día. El resumen está listo.', 'bien');
  }

  #vender(t) {
    this.almacen -= t;
    this.vendido += t;
    this.ventas += t * PRECIO;
  }

  #despues(minutos, hacer) { this.programados.push({ minuto: this.minuto + minutos, hacer }); }

  #avisar(de, para, texto, tipo) { this.mensajes.unshift({ minuto: this.minuto, de, para, texto, tipo }); }

  #aplicar(opcion) {
    const acciones = {
      cerrar: () => {
        this.silosAbiertos = false;
        this.#avisar('Dirección', 'Recepción', 'Cierren los silos y detengan la descarga.', 'normal');
        this.#avisar('Recepción', 'Compras', 'Camiones en espera bajo techo hasta que pase la lluvia.', 'normal');
        this.#avisar('Producción', 'Dirección', 'Seguimos con el grano que ya está dentro.', 'bien');
      },
      seguir: () => this.#avisar('Dirección', 'Recepción', 'Terminen la descarga.', 'normal'),
      comprar: () => {
        this.#avisar('Dirección', 'Compras', 'Autorizado: adelanten 45 t del insumo 1.', 'normal');
        this.#avisar('Compras', 'Recepción', 'El insumo 1 llega en una hora. Preparen el silo.', 'normal');
        this.#despues(60, () => {
          this.silos[0].toneladas = Math.min(this.silos[0].capacidad, this.silos[0].toneladas + 45);
          this.#avisar('Recepción', 'Producción', 'Insumo 1 recibido. Se mantiene el ritmo.', 'bien');
        });
      },
      esperar: () => {
        this.frenos.insumo1 = 0.6;
        this.#avisar('Producción', 'Ventas', 'Bajamos el ritmo al 60 % para cuidar el insumo 1.', 'alerta');
        this.#despues(150, () => { delete this.frenos.insumo1; this.#avisar('Compras', 'Producción', 'Llegó el pedido normal del insumo 1.', 'normal'); });
      },
      mantener: () => {
        this.frenos.molino = 0.85;
        this.#avisar('Dirección', 'Mantenimiento', 'Pasen a la línea 2 y revisen el molino.', 'normal');
        this.#avisar('Mantenimiento', 'Producción', 'Cambio de línea hecho. Una hora de revisión.', 'normal');
        this.#despues(60, () => { delete this.frenos.molino; this.#avisar('Mantenimiento', 'Dirección', 'Rodamiento cambiado. Molino al 100 %.', 'bien'); });
      },
      forzar: () => {
        this.#avisar('Dirección', 'Producción', 'Sigan con el molino.', 'normal');
        this.#despues(30, () => {
          this.frenos.molino = 0;
          this.#avisar('Producción', 'Dirección', 'El molino se detuvo. Reparación de 90 minutos.', 'alerta');
          this.#despues(90, () => { delete this.frenos.molino; this.#avisar('Mantenimiento', 'Dirección', 'Molino reparado.', 'normal'); });
        });
      },
      confirmar: () => {
        const t = Math.min(40, this.almacen);
        this.#vender(t);
        this.#avisar('Dirección', 'Ventas', 'Confirmado. Reserven las unidades.', 'normal');
        this.#avisar('Almacén', 'Ventas', t >= 40 ? 'Pedido completo: 40 t en camino.' : `Solo hay ${Math.round(t)} t. Sale entrega parcial.`, t >= 40 ? 'bien' : 'alerta');
      },
      posponer: () => this.#avisar('Ventas', 'Dirección', 'El cliente buscará otro proveedor para hoy.', 'alerta'),
    };
    acciones[opcion]();
  }
}

/** Resumen por reglas: imita lo que un modelo de IA entregaría a dirección. */
export function resumen(p) {
  const lineas = [];
  if (p.pendientes.length) lineas.push(`Lo urgente: ${p.pendientes[0].titulo.toLowerCase()}. Vence a las ${hora(p.pendientes[0].vence)}.`);
  if (p.perdido) lineas.push(`Se perdieron ${p.perdido} t del insumo 1 por lluvia.`);
  if (p.ritmo < 1 && !p.terminado) lineas.push(p.ritmo === 0 ? 'La producción está detenida; conviene avisar a los clientes.' : `Producción trabaja al ${Math.round(p.ritmo * 100)} %.`);
  const transcurrido = Math.max(1, p.minuto - INICIO) / (FIN - INICIO);
  const avance = p.ventas / META.ventas;
  lineas.push(p.terminado ? `Ventas cerró al ${Math.round(avance * 100)} % de la meta.` : avance >= transcurrido * 0.95 ? 'Ventas va en línea con la meta del día.' : 'Ventas va por debajo de la meta a esta hora.');
  const bajo = p.silos.reduce((a, b) => (a.toneladas / a.capacidad < b.toneladas / b.capacidad ? a : b));
  lineas.push(`Lo más bajo es el ${bajo.nombre.toLowerCase()}: ${Math.round((bajo.toneladas / bajo.capacidad) * 100)} % del silo.`);
  return lineas.slice(0, 4);
}
