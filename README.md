# Portafolio de Luis Manuel Castro Moreno

Demuestra con ejemplos funcionales lo que dice mi CV. Los sistemas reales son privados; aquí hay versiones nuevas, escritas para este sitio y con datos ficticios.

| Carpeta | Contenido |
|---|---|
| `react/` | Tablero de análisis de datos en React, con su almacén en modelo estrella |
| `js/` | Simulación de la planta y demás demos, sin librerías |
| `ejemplos/` | Servicio en Python que convierte RTSP en HLS y se recupera de fallas |
| `casos/` | Proyectos reales, sin datos confidenciales |
| `tests/` | Pruebas. Comparan el tablero contra SQLite y la agregación de MongoDB |

```
npm ci          # instala las dependencias
npm start       # compila y abre http://127.0.0.1:8123
npm test        # pruebas del sitio
cd ejemplos && python3 prueba_rtsp_hls.py   # requiere FFmpeg
```

Cada cambio en `main` se prueba y, si todo pasa, se publica en GitHub Pages.
