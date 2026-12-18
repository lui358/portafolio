// Modelo simplificado de un regulador de GPU. Datos ficticios; lógica pura, sin interfaz.
export const TIPOS = {
  alerta: { nombre: 'Alerta de seguridad', prioridad: 0, segundos: 4 },
  reporte: { nombre: 'Resumen de reporte', prioridad: 1, segundos: 6 },
  fotos: { nombre: 'Clasificar fotos de inventario', prioridad: 2, segundos: 8 },
};
export const LIMITE_CRITICO = 110;
export const REPOSO = 45;

/** Temperatura a la que tiende la GPU según su potencia y las tareas simultáneas. */
export function temperaturaObjetivo(vatios, tareas) {
  if (tareas === 0) return REPOSO;
  return 80 + (vatios - 231) * 0.26 + (tareas - 1) * 4;
}

export class Regulador {
  constructor({ activo = true, vatios = 231 } = {}) {
    this.activo = activo;
    this.vatios = vatios;
    this.reiniciar();
  }

  reiniciar() {
    this.temperatura = REPOSO;
    this.maxima = REPOSO;
    this.cola = [];
    this.enCurso = [];
    this.terminadas = [];
    this.apagado = false;
    this.ahorradas = 0;
    this.siguienteId = 1;
  }

  enviar(tipo) {
    if (!TIPOS[tipo]) throw new Error(`Tipo desconocido: ${tipo}`);
    if (this.apagado) return { estado: 'rechazada' };
    if (this.activo) {
      const igual = [...this.enCurso, ...this.cola].find((t) => t.tipo === tipo);
      if (igual) {
        igual.solicitudes += 1;
        this.ahorradas += 1;
        return { estado: 'compartida', tarea: igual };
      }
    }
    const tarea = { id: this.siguienteId++, tipo, solicitudes: 1, restante: TIPOS[tipo].segundos };
    this.cola.push(tarea);
    this.#despachar();
    return { estado: this.enCurso.includes(tarea) ? 'en curso' : 'en cola', tarea };
  }

  avanzar(segundos) {
    if (this.apagado) return;
    const objetivo = temperaturaObjetivo(this.vatios, this.enCurso.length);
    this.temperatura += (objetivo - this.temperatura) * Math.min(1, segundos * 0.9);
    this.maxima = Math.max(this.maxima, this.temperatura);
    if (this.temperatura >= LIMITE_CRITICO) {
      this.apagado = true;
      this.cola = [];
      this.enCurso = [];
      return;
    }
    for (const t of this.enCurso) t.restante -= segundos;
    this.terminadas.push(...this.enCurso.filter((t) => t.restante <= 0));
    this.enCurso = this.enCurso.filter((t) => t.restante > 0);
    this.#despachar();
  }

  #despachar() {
    if (!this.activo) {
      this.enCurso.push(...this.cola.splice(0));
      return;
    }
    this.cola.sort((a, b) => TIPOS[a.tipo].prioridad - TIPOS[b.tipo].prioridad || a.id - b.id);
    if (this.enCurso.length === 0 && this.cola.length) this.enCurso.push(this.cola.shift());
  }
}
