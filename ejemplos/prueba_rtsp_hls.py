"""Prueba el vigilante con FFmpeg real y un video generado. No necesita cámara."""
import asyncio
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

import rtsp_hls as r


class Vigilante(unittest.IsolatedAsyncioTestCase):
    def test_rtsp_usa_tcp_y_limite_de_espera(self):
        c = r.comando("rtsp://ejemplo.invalid/1", Path("x"))
        self.assertEqual(c[c.index("-rtsp_transport") + 1], "tcp")
        self.assertLess(c.index("-timeout"), c.index("-i"))

    async def test_genera_hls_y_se_recupera(self):
        with tempfile.TemporaryDirectory() as d:
            video = Path(d) / "video.mp4"
            subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=s=320x180:r=10:d=5", "-c:v", "libx264", "-g", "10", str(video)], check=True)
            avisos, salida = [], Path(d) / "hls"
            tarea = asyncio.create_task(r.vigilar(str(video), salida, avisos.append, 0.2))
            await asyncio.sleep(18)  # termina el video, espera 5 s y vuelve a arrancar
            tarea.cancel()
            await asyncio.gather(tarea, return_exceptions=True)
            self.assertIn("#EXTM3U", (salida / "vivo.m3u8").read_text())
            self.assertTrue(avisos[0].startswith("Reinicio 1: la cámara se desconectó"), avisos)
            self.assertIn("Señal recuperada", avisos)

    async def test_detecta_imagen_congelada(self):
        with tempfile.TemporaryDirectory() as d:
            falso = Path(d) / "ffmpeg"
            falso.write_text("#!/bin/sh\nexec sleep 60\n")
            falso.chmod(0o755)
            ruta, limite = os.environ["PATH"], r.CONGELADO
            os.environ["PATH"], r.CONGELADO = f"{d}:{ruta}", 1
            avisos = []
            try:
                tarea = asyncio.create_task(r.vigilar("rtsp://ejemplo.invalid/1", Path(d) / "hls", avisos.append, 0.2))
                await asyncio.sleep(2.5)
                tarea.cancel()
                await asyncio.gather(tarea, return_exceptions=True)
            finally:
                os.environ["PATH"], r.CONGELADO = ruta, limite
            self.assertIn("la imagen se congeló", avisos[0])


if __name__ == "__main__":
    unittest.main()
