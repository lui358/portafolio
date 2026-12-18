#!/usr/bin/env python3
"""Convierte el video RTSP de una cámara en HLS, que un navegador sí puede mostrar.

Mantiene solo los últimos segundos en disco y reinicia FFmpeg si la cámara se
desconecta o deja de enviar imagen. Requiere Python 3.11 y FFmpeg.

Uso:
    export RTSP_URL='rtsp://usuario:clave@camara/canal'
    python3 rtsp_hls.py salida/
"""
import asyncio
import os
import sys
import time
from pathlib import Path

SEGMENTO = 2        # segundos por fragmento
VENTANA = 15        # fragmentos que se conservan
CONGELADO = 20      # segundos sin fragmento nuevo para declararlo detenido
ESPERA_MAXIMA = 60  # tope entre reintentos


def comando(url: str, salida: Path) -> list[str]:
    entrada = ["-rtsp_transport", "tcp", "-timeout", "10000000"] if url.startswith("rtsp://") else ["-re"]
    return [
        "ffmpeg", "-nostdin", "-loglevel", "error", *entrada, "-i", url,
        "-c", "copy", "-an", "-f", "hls",
        "-hls_time", str(SEGMENTO), "-hls_list_size", str(VENTANA),
        "-hls_flags", "delete_segments+append_list", str(salida / "vivo.m3u8"),
    ]


def edad(salida: Path) -> float | None:
    """Segundos desde el último fragmento, o None si todavía no hay."""
    tiempos = []
    for f in salida.glob("*.ts"):
        try:
            tiempos.append(f.stat().st_mtime)
        except FileNotFoundError:  # FFmpeg acaba de borrarlo
            pass
    return time.time() - max(tiempos) if tiempos else None


async def detener(proceso: asyncio.subprocess.Process) -> None:
    if proceso.returncode is None:
        proceso.kill()
    await proceso.wait()


async def vigilar(url: str, salida: Path, avisar=print, revisar: float = 2) -> None:
    salida.mkdir(parents=True, exist_ok=True)
    fallas = 0
    while True:
        inicio = time.time()
        # Sin tubería de errores: si nadie la lee, se llena y FFmpeg se congela.
        proceso = await asyncio.create_subprocess_exec(
            *comando(url, salida), stdin=asyncio.subprocess.DEVNULL,
            stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL)
        motivo = None
        try:
            while motivo is None:
                await asyncio.sleep(revisar)
                ultima = edad(salida)
                # Un fragmento viejo, de antes del reinicio, no cuenta como señal.
                sin_imagen = min(time.time() - inicio, ultima if ultima is not None else float("inf"))
                if proceso.returncode is not None:
                    motivo = "la cámara se desconectó"
                elif sin_imagen > CONGELADO:
                    motivo = "la imagen se congeló"
                elif fallas and ultima is not None and ultima < time.time() - inicio:
                    avisar("Señal recuperada")
                    fallas = 0
        finally:
            await detener(proceso)
        fallas += 1
        espera = min(5 * fallas, ESPERA_MAXIMA)
        avisar(f"Reinicio {fallas}: {motivo}. Próximo intento en {espera} s")
        await asyncio.sleep(espera)


if __name__ == "__main__":
    if "RTSP_URL" not in os.environ or len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        asyncio.run(vigilar(os.environ["RTSP_URL"], Path(sys.argv[1])))
    except KeyboardInterrupt:
        pass
