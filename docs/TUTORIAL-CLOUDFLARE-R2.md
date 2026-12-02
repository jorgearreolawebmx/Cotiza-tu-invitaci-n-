# Video tutorial · Centro de ayuda y Cloudflare R2

El cuestionario privado (`index.html?c=…&t=…`) tiene el botón **«▶ Ver video tutorial»**. Ese botón abre el **Centro de ayuda de Invita Xalapa**. El video se reproduce dentro de la página con un reproductor HTML5 propio: sin Google Drive, sin iframes y sin salir de la página.

> Google Drive sigue funcionando para todo lo demás: expedientes, fotos y Apps Script. Lo único que dejó de usar Drive es el video tutorial.

## Qué hace el centro de ayuda

- **Reproductor vertical 9:16.** Tiene reproducir/pausar, retroceder/adelantar 10 s, barra de progreso, tiempo transcurrido y duración, volumen, pantalla completa, indicador de carga y mensaje de error con «Reintentar».
- **Controles debajo del video.** Así no tapan los subtítulos que ya trae el video.
- **Sin reproducción automática.** El video usa `preload="metadata"` y su dirección se asigna solo al abrir la ventana. Si el cliente nunca abre la ayuda, no se descarga nada. Al cerrar, el video se pausa y la descarga se corta. Si se vuelve a abrir, retoma donde se quedó.
- **Capítulos.**
  - En la barra de progreso hay marcadores interactivos: los grandes son los pasos y los chicos, los subtemas. Al pasar el puntero muestran el nombre del capítulo.
  - Hay una lista de capítulos agrupada por paso. En el teléfono va plegada debajo del video.
- **Detección del paso actual.**
  - El centro de ayuda lee el paso activo de la barra de progreso que ya pinta `js/app.js` (`#progreso [aria-current="step"]`). No duplica la navegación.
  - Muestra «¿Tienes dudas sobre esta sección? Reproduce la explicación de …» con el botón **▶ VER EXPLICACIÓN DE ESTA SECCIÓN**.
  - Destaca el capítulo en la lista («Tu paso actual») y su marcador en la barra.

## Capítulos

Los tiempos salen de la línea de tiempo con la que se renderizó el video: `RESULTADO_FINAL_V3/proyecto_editable/tiempos.json` y `storyboard.js`. Cada capítulo empieza 0,35 s antes de la frase que abre su escena. Se comprobaron uno por uno mirando el fotograma y el subtítulo de cada inicio en `Tutorial_Invita_Xalapa_V3_WhatsApp_720p.mp4`.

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

Los tiempos exactos (con décimas) están en `config/tutorial-capitulos.js`. El archivo `assets/tutorial/capitulos.vtt` es la copia WebVTT de referencia. **Si vuelves a editar el video, actualiza los dos archivos.**

## El archivo de video

| | |
|---|---|
| Archivo para subir | `RESULTADO_FINAL_V3/web/tutorial-invita-xalapa.mp4` (67,7 MB) |
| Origen | `RESULTADO_FINAL_V3/Tutorial_Invita_Xalapa_V3_WhatsApp_720p.mp4`, sin recodificar |
| Formato | H.264 (avc1) + AAC (mp4a), 720 × 1280, 16:39 |
| `faststart` | Sí. El índice `moov` se movió al inicio para que el video empiece a reproducirse y se pueda adelantar sin descargarlo completo. El original tenía el índice al final. |

No se encontró en los materiales ninguna versión de unos 33 MB: la versión optimizada más ligera es la de 720p (67,7 MB). Para bajarla a unos 33 MB hay que recodificarla con un bitrate más bajo, por ejemplo con `ffmpeg`, que no está instalado en este equipo. Ejemplo:

```
ffmpeg -i Tutorial_Invita_Xalapa_V3_WhatsApp_720p.mp4 -c:v libx264 -profile:v high -preset slow -b:v 210k -maxrate 300k -bufsize 600k -pix_fmt yuv420p -c:a aac -b:a 64k -ac 2 -movflags +faststart tutorial-invita-xalapa-v3.mp4
```

El MP4 **no** se guarda en el repositorio de GitHub.

## Configuración de Cloudflare R2 (la hace el dueño de la cuenta)

Estado comprobado el 2 de diciembre de 2026:

- No hay ninguna cuenta de Cloudflare conectada en este equipo: ni `wrangler`, ni credenciales, ni variables de entorno.
- No se pudo comprobar si existe un bucket de R2.
- El sitio se publica con **GitHub Pages** (`jorgearreolawebmx.github.io/Cotiza-tu-invitaci-n-/`) y no tiene dominio propio.

### Pasos

1. **Crear el bucket.** En el panel de Cloudflare ve a **R2 Object Storage → Create bucket**. Usa el nombre `invita-xalapa-media` y la ubicación automática.
2. **Subir el video.**
   - Entra al bucket y elige **Upload**.
   - Sube `tutorial-invita-xalapa.mp4` con la clave `tutorial/tutorial-invita-xalapa-v3.mp4`. Pon la versión en el nombre: si un día cambias el video, súbelo con otro nombre en lugar de sobrescribirlo.
   - En los metadatos del objeto revisa:
     - `Content-Type: video/mp4`. El panel lo pone solo por la extensión; compruébalo.
     - `Cache-Control: public, max-age=31536000, immutable`.

   Con Wrangler (opcional), el mismo paso es:
   ```
   npx wrangler login
   npx wrangler r2 object put invita-xalapa-media/tutorial/tutorial-invita-xalapa-v3.mp4 --file tutorial-invita-xalapa.mp4 --content-type video/mp4 --cache-control "public, max-age=31536000, immutable" --remote
   ```
3. **Dar acceso público de lectura.** En **Bucket → Settings → Public access**, elige una opción:
   - **Dominio propio (recomendado).** Usa **Custom Domains → Connect Domain**, por ejemplo `videos.tudominio.com`. El dominio debe estar administrado en Cloudflare. Con dominio propio funcionan la caché de Cloudflare, las solicitudes HTTP Range (adelantar y retroceder) y las reglas de caché.
   - **Subdominio `r2.dev`.** Sirve para pruebas. Cloudflare lo limita y no lo recomienda para producción.
4. **Caché (con dominio propio).** En **Caching → Cache Rules** crea una regla para el host `videos.tudominio.com`: *Eligible for cache*, *Edge TTL: respetar el origen*. El `Cache-Control` del objeto ya pide un año.
5. **CORS: no hace falta.** El `<video>` se reproduce sin `crossorigin` ni lectura por JavaScript. Si algún día se agrega `crossorigin`, añade en **Settings → CORS policy** el origen del sitio (`https://jorgearreolawebmx.github.io`) con `GET` y `HEAD`.
6. **Conectar la página.** En `config/app-config.js` escribe la URL pública final:
   ```js
   TUTORIAL_VIDEO_URL: 'https://videos.tudominio.com/tutorial/tutorial-invita-xalapa-v3.mp4'
   ```
   Solo se aceptan enlaces HTTPS directos a `.mp4`/`.webm`. Los de Google Drive se rechazan a propósito. **Ninguna clave ni token va en el JavaScript público:** el bucket es de solo lectura pública.

### Comprobar que R2 sirve bien el video

```
curl -sI https://videos.tudominio.com/tutorial/tutorial-invita-xalapa-v3.mp4
curl -s -o NUL -D - -H "Range: bytes=1000000-1000999" https://videos.tudominio.com/tutorial/tutorial-invita-xalapa-v3.mp4
```

- La primera respuesta debe traer `200`, `Content-Type: video/mp4` y `Accept-Ranges: bytes`.
- La segunda debe traer `206 Partial Content` y `Content-Range: bytes 1000000-1000999/67738601`.

## Lo que se probó y lo que falta

Se probó en local, con un servidor que responde con `Range`/`206` igual que R2:

- Reproducción del MP4 y salto a cada capítulo.
- Marcadores de la barra, lista, botón de la sección actual, ±10 s y teclado.
- Detección de los 5 pasos.
- Cierre con Esc y con la X: pausa y corte de la descarga.
- Reapertura en el mismo punto.
- Estados «pendiente», «enlace inválido (Drive)» y «error de carga».
- Diseño en escritorio (1366 × 860), tableta (768 × 1024) y teléfono (375 × 812).
- Ninguna solicitud a Google Drive.

Pendiente:

- **Publicar en R2 y probar con la URL real.**
- **Probar en dispositivos reales:** Chrome para Android y Safari en iPhone. En iPhone la pantalla completa usa el reproductor del sistema.
- **Probar la pantalla completa en un navegador normal.** El navegador integrado que se usó en las pruebas no permite la API Fullscreen.
