// Lógica del laboratorio de video: arma el comando y simula al vigilante.
export function comando({ transporte = 'tcp', segmento = 2, ventana = 15, convertir = false } = {}) {
  return ['ffmpeg', `-rtsp_transport ${transporte} -timeout 10000000`, '-i "$RTSP_URL"', convertir ? '-c:v libx264 -preset veryfast -an' : '-c copy -an', `-f hls -hls_time ${segmento} -hls_list_size ${ventana}`, '-hls_flags delete_segments', 'salida/vivo.m3u8'].join(' \\\n  ');
}
export function efecto({ transporte, segmento, ventana, convertir, mbps = 4 }) {
  return {
    retraso: segmento * 3, // el reproductor suele esperar tres fragmentos
    memoria: segmento * ventana, disco: Math.round((segmento * ventana * mbps) / 8),
    red: transporte === 'tcp' ? 'TCP reenvía lo que se pierde: imagen estable.' : 'UDP responde antes, pero puede perder partes de la imagen.',
    cpu: convertir ? 'Convertir usa procesador por cada cámara. Hace falta si la cámara envía H.265 y el navegador no lo admite.' : 'Copiar casi no usa procesador: el video pasa sin cambios.',
  };
}
export const CONGELADO = 20;
export class Vigilante {
  constructor() { this.t = 0; this.camara = 'normal'; this.proceso = true; this.ultimo = 0; this.fallas = 0; this.proximo = 0; this.arranque = 0; this.log = []; this.fragmentos = Array(30).fill(true); }
  get edad() { return this.t - this.ultimo; }
  poner(estado) { this.camara = estado; if (estado === 'cortada' && this.proceso) { this.proceso = false; this.#reiniciar('la cámara se desconectó'); } }
  segundo() {
    this.t++;
    if (!this.proceso && this.t >= this.proximo) { if (this.camara === 'cortada') this.#reiniciar('la cámara no responde'); else { this.proceso = true; this.arranque = this.t; } }
    const llega = this.proceso && this.camara === 'normal';
    if (this.t % 2 === 0) { this.fragmentos.push(llega); this.fragmentos.shift(); if (llega) { this.ultimo = this.t; if (this.fallas) { this.#anotar('Señal recuperada. Se avisa a Sistemas.'); this.fallas = 0; } } }
    if (this.proceso && this.camara === 'congelada' && Math.min(this.edad, this.t - this.arranque) > CONGELADO) { this.proceso = false; this.#reiniciar('la imagen se congeló'); }
  }
  #reiniciar(motivo) { this.fallas++; const espera = Math.min(5 * this.fallas, 60); this.proximo = this.t + espera; this.#anotar(`Reinicio ${this.fallas}: ${motivo}. Próximo intento en ${espera} s.`); if (this.fallas === 3) this.#anotar('Tres fallas seguidas: se avisa a Mantenimiento.'); }
  #anotar(texto) { this.log.unshift({ t: this.t, texto }); }
}
