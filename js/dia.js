// Un solo día compartido por todos los proyectos. Guarda las decisiones y repite la
// simulación al cambiar de página: así todos parten de los mismos hechos.
import { Planta } from './planta.js';
const CLAVE = 'dia-ficticio';
const VACIO = () => ({ minuto: 480, decisiones: [], insumo1: 100, compras: {} });

export class Dia {
  constructor(almacen = null) {
    this.almacen = almacen;
    let d = null;
    try { d = JSON.parse(almacen?.getItem(CLAVE)); } catch { /* sin datos guardados */ }
    try { this.#cargar({ ...VACIO(), ...d }); } catch { this.#cargar(VACIO()); }
  }
  #cargar(d) {
    this.p = new Planta();
    this.decisiones = []; this.insumo1 = d.insumo1; this.compras = d.compras;
    for (const x of d.decisiones) { this.p.avanzar(x.minuto - this.p.minuto); this.decidir(x.id, x.opcion); }
    this.p.avanzar(d.minuto - this.p.minuto);
  }
  decidir(id, opcion) {
    const minuto = this.p.minuto;
    if (!this.p.decidir(id, opcion)) return false;
    this.decisiones.push({ id, opcion, minuto });
    this.guardar();
    return true;
  }
  avanzar(minutos = 1) { this.p.avanzar(minutos); this.guardar(); }
  guardar() {
    const { decisiones, insumo1, compras } = this;
    try { this.almacen?.setItem(CLAVE, JSON.stringify({ minuto: this.p.minuto, decisiones, insumo1, compras })); } catch { /* modo privado */ }
  }
  reiniciar() { this.#cargar(VACIO()); this.guardar(); }
}
