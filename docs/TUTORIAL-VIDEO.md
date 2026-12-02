# Video tutorial · Centro de ayuda

El cuestionario privado (`index.html?c=…&t=…`) tiene el botón **«▶ Ver video tutorial»**, que abre el **Centro de ayuda de Invita Xalapa**.

El video es un archivo más del repositorio y **GitHub Pages lo sirve junto con la página**. No usa Google Drive, YouTube, Vimeo, Cloudflare ni iframes.

> Google Drive sigue funcionando igual para todo lo demás: expedientes, fotos y Apps Script.

## El archivo

| | |
|---|---|
| Ruta en el proyecto | `assets/videos/tutorial-invita-xalapa.mp4` |
| URL publicada | `https://jorgearreolawebmx.github.io/Cotiza-tu-invitaci-n-/assets/videos/tutorial-invita-xalapa.mp4` |
| Formato | H.264 High 3.1 + AAC estéreo 64 kbps, 720 × 1280 (9:16), 30 fps, 16:39 |
| `faststart` | Sí: el índice `moov` está al inicio del archivo |
| Tamaño | 33,25 MB (33 254 719 bytes) |
| Origen | `RESULTADO_FINAL_V3/Tutorial_Invita_Xalapa_V3_WhatsApp_720p.mp4`, recodificado en dos pasadas con ffmpeg |

Comando usado:

```
ffmpeg -i Tutorial_Invita_Xalapa_V3_WhatsApp_720p.mp4 -c:v libx264 -preset slow -profile:v high -level 3.1 -pix_fmt yuv420p -b:v 195k -maxrate 400k -bufsize 800k -g 90 -keyint_min 30 -pass 1 -an -f mp4 NUL
ffmpeg -i Tutorial_Invita_Xalapa_V3_WhatsApp_720p.mp4 -c:v libx264 -preset slow -profile:v high -level 3.1 -pix_fmt yuv420p -b:v 195k -maxrate 400k -bufsize 800k -g 90 -keyint_min 30 -pass 2 -c:a aac -b:a 64k -ac 2 -ar 44100 -movflags +faststart tutorial-invita-xalapa.mp4
```

GitHub Pages responde a las solicitudes HTTP Range con `206 Partial Content` y `Accept-Ranges: bytes`. Por eso se puede adelantar o saltar a un capítulo sin descargar el video completo.

**Cómo reemplazar el video:** sube con Git un archivo nuevo con el mismo nombre. Tiene que ser MP4 H.264 + AAC con `faststart` y pesar menos de 50 MB (GitHub rechaza archivos de más de 100 MB). No uses Git LFS: GitHub Pages no sirve archivos de LFS. Si cambia el contenido, actualiza también los capítulos.

## Reproductor

- Usa `<video controls playsinline preload="metadata">` con la ruta relativa `assets/videos/tutorial-invita-xalapa.mp4`.
- Los controles son los nativos del navegador: reproducir/pausar, barra, volumen y pantalla completa.
- Se mantiene el formato vertical 9:16, con un fotograma del logotipo como portada.
- El video no se reproduce solo. Su dirección se asigna al abrir la ventana, así que si el cliente no abre la ayuda no se descarga nada.
- Al cerrar, el video se pausa y la descarga se corta. Si se vuelve a abrir, retoma donde se quedó.
- Debajo del video está la **barra de capítulos**: avance sincronizado, marcadores interactivos (grandes para los pasos, chicos para los subtemas), nombre del capítulo al pasar el puntero, botones de ±10 s y tiempo.
- La lista de capítulos va agrupada por paso. En el teléfono va plegada debajo del video.
- **Paso actual:** se lee de la barra de progreso que ya pinta `js/app.js` (`#progreso [aria-current="step"]`). El centro de ayuda muestra «¿Tienes dudas sobre esta sección?» con **▶ VER EXPLICACIÓN DE ESTA SECCIÓN** y destaca ese capítulo.
- Si el video no carga, aparece un mensaje con el botón «Reintentar».

## Capítulos

Los tiempos están en `config/tutorial-capitulos.js` y la copia WebVTT de referencia en `assets/tutorial/capitulos.vtt`. Salen de la línea de tiempo con la que se renderizó el video V3: `RESULTADO_FINAL_V3/proyecto_editable/tiempos.json` y `storyboard.js`. Cada capítulo empieza 0,35 s antes de la frase que abre su escena, y se revisaron uno por uno mirando el fotograma y el subtítulo de cada inicio.

| Inicio | Capítulo | Paso del cuestionario |
|---|---|---|
| 0:00 | Introducción y cómo funciona | — |
| 0:45 | **Paso 1 · Paquete** | Paquete |
| 1:57 | Servicios adicionales | Paquete |
| 2:48 | **Paso 2 · Tu evento** | Tu evento |
| 3:23 | Nombres, título y mensaje | Tu evento |
| 4:13 | Fecha, horario y ubicación | Tu evento |
| 4:51 | Confirmación por WhatsApp | Tu evento |
| 5:23 | Música, Google Maps y video | Tu evento |
| 6:27 | Mesa de regalos | Tu evento |
| 6:48 | Invitados, animaciones y notas | Tu evento |
| 7:58 | **Paso 3 · Estilo** | Estilo |
| 9:06 | Paleta de colores | Estilo |
| 9:50 | Diseño del sobre | Estilo |
| 11:04 | **Paso 4 · Fotos y referencias** | Fotos |
| 12:21 | Referencias visuales | Fotos |
| 13:14 | **Paso 5 · Cotización** | Cotización |
| 13:50 | Anticipo, pagos y condiciones | Cotización |
| 15:18 | Descargar PDF/JPG y guardar | Cotización |
| 15:48 | Cierre | — |

## Cómo comprobarlo una vez publicado

```
curl -sI https://jorgearreolawebmx.github.io/Cotiza-tu-invitaci-n-/assets/videos/tutorial-invita-xalapa.mp4
curl -s -o NUL -D - -H "Range: bytes=1000000-1000999" https://jorgearreolawebmx.github.io/Cotiza-tu-invitaci-n-/assets/videos/tutorial-invita-xalapa.mp4
```

- La primera respuesta debe traer `200`, `Content-Type: video/mp4` y `Accept-Ranges: bytes`.
- La segunda debe traer `206 Partial Content` y `Content-Range: bytes 1000000-1000999/<tamaño>`.
