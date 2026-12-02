# INVITA XALAPA · Configurador de invitaciones digitales

Página web propia para que cada cliente configure su invitación (paquete, elementos, colores, sobre, fotos y referencias), vea su precio al momento, descargue su cotización en PDF o JPG y la comparta por WhatsApp. Tú consultas todo desde tu panel.

Funciona solo con tres piezas:

| Pieza | Qué hace |
|---|---|
| **GitHub Pages** | Aloja la página (`index.html`) y tu panel (`admin.html`). |
| **Google Apps Script** | Recibe y guarda la información (`apps-script/Code.gs`). |
| **Google Drive** | Guarda los expedientes, fotos, referencias, versiones y cotizaciones. |

---

## Configuración inicial (una sola vez, unos 15 minutos)

### 1. Sube la página a GitHub
1. Crea un repositorio nuevo en GitHub (por ejemplo `invita-xalapa`).
2. Sube **todo el contenido** de esta carpeta (no la carpeta en sí: `index.html` debe quedar en la raíz del repositorio).
3. En el repositorio: **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Espera 1–2 minutos. Tu página quedará en `https://TU-USUARIO.github.io/invita-xalapa/`.
5. Comprueba que abre `https://TU-USUARIO.github.io/invita-xalapa/config/catalogo.json` (debe mostrar texto con los precios).

### 2. Crea el servidor en Apps Script
1. Entra a <https://script.google.com> con la cuenta de Google donde quieres guardar los expedientes y pulsa **Nuevo proyecto**. Ponle nombre: `Invita Xalapa`.
2. Borra lo que trae `Código.gs` y pega **todo** el contenido de `apps-script/Code.gs`.
3. Arriba del archivo, en `CONFIG_INICIAL`, cambia:
   - `CLAVE_ADMIN`: la clave para entrar a tu panel (mínimo 6 caracteres).
   - `URL_CATALOGO`: la dirección del paso 1.5 (`…/config/catalogo.json`).
4. Guarda (icono de disco). En la barra superior elige la función **`configurar`** y pulsa **Ejecutar**.
   Google pedirá permisos: **Revisar permisos → tu cuenta → Configuración avanzada → Ir a Invita Xalapa → Permitir**. Es normal: el script es tuyo.
   Al terminar verás «Carpeta lista…» y «Catálogo leído: 4 paquetes». En tu Drive aparecerá la carpeta **INVITA XALAPA · Expedientes**.
5. **Implementar → Nueva implementación →** (engrane) **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Pulsa **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).
6. (Opcional) En **Configuración del proyecto** elige la zona horaria **(GMT-06:00) Ciudad de México**.

### 3. Conecta la página con el servidor
En GitHub abre `config/app-config.js`, pulsa el lápiz (editar) y pega:

```js
API_URL: 'https://script.google.com/macros/s/……/exec',
WHATSAPP_NEGOCIO: '5212281234567',  // tu número con 52 + 10 dígitos (se usa en la página pública)
TUTORIAL_VIDEO_URL: 'https://…/tutorial-invita-xalapa-v3.mp4'  // MP4 del tutorial en Cloudflare R2; puede quedar vacío
```

Guarda con **Commit changes**. Listo: ya no tienes que volver a conectar nada.

> Mientras `API_URL` esté vacía, la página funciona en **modo demostración** (todo se guarda solo en el navegador; la clave del panel es `demo`). Sirve para probarla antes de configurar Apps Script.

---

## Uso diario

1. Entra a `https://TU-USUARIO.github.io/invita-xalapa/admin.html` con tu clave.
2. **Crear cuestionario**: nombre del cliente, tipo de evento y paquete sugerido → **Generar enlace**.
3. **Copiar mensaje para WhatsApp** o **Abrir WhatsApp** y envíaselo.
4. El cliente configura, sube fotos y pulsa **Guardar cambios** cuantas veces quiera.
5. En **Clientes** ves a cada uno con su evento, paquete, estado y última actualización. Al abrirlo ves todo en una sola vista: datos, paleta con códigos HEX, sobre, fotos, referencias, cotización e historial. Puedes comparar dos versiones para ver qué cambió.
6. Desde ahí cambias el estado, el estado del pago, la fecha de entrega, notas internas y descuentos autorizados (el cliente ve el descuento en su cotización, pero no puede cambiar precios).

En Drive, cada cliente tiene su carpeta:

```
INVITA XALAPA · Expedientes/
├── indice.json                  (lista de clientes)
├── catalogo-respaldo.json       (copia de tus precios por si GitHub no responde)
└── IX2612ABCD · Nombre del cliente/
    ├── expediente.json          (información actual)
    ├── fotos-invitacion/        (hasta 15)
    ├── imagenes-referencia/     (hasta 5)
    ├── historial-versiones/     (una por cada «Guardar cambios»)
    └── cotizaciones/            (PDF que descarga el cliente)
```

Las fotos eliminadas por el cliente van a la papelera de Drive (recuperables 30 días).

---

## Cómo hacer cambios

| Quiero cambiar… | Dónde |
|---|---|
| Precios, paquetes, extras, paletas, condiciones de entrega, pago o revisiones | `config/catalogo.json` en GitHub. Apps Script toma los precios nuevos en máximo 10 minutos. |
| Textos, diseño o funciones de la página | Archivos de `css/`, `js/` y `components/` en GitHub. |
| Ejemplos de estilo (sobres, fondos, etc.) | Sustituye las imágenes en `assets/ejemplos/` con el mismo nombre. |
| Tu clave del panel | `CONFIG_INICIAL.CLAVE_ADMIN` en Apps Script y vuelve a ejecutar `configurar`. |
| Video de ayuda del cuestionario | `TUTORIAL_VIDEO_URL` en `config/app-config.js`: enlace HTTPS directo al MP4 en Cloudflare R2. Ya no se usan Google Drive, YouTube ni iframes. Guía completa: [`docs/TUTORIAL-CLOUDFLARE-R2.md`](docs/TUTORIAL-CLOUDFLARE-R2.md). |
| Capítulos del video tutorial | `config/tutorial-capitulos.js` (y su copia de referencia `assets/tutorial/capitulos.vtt`). |
| El código de Apps Script (solo si te envían una versión nueva) | Pega el nuevo `Code.gs` → **Implementar → Administrar implementaciones → lápiz → Versión: Nueva versión → Implementar**. La URL no cambia. |

La forma de pago del paquete Básico y de «Desde cero» está en `condiciones.pago` del catálogo; hoy dice que se acuerda directamente contigo. Si quieres pedir anticipo también ahí, cambia `"anticipoPct": null` por `"anticipoPct": 50`.

---

## Estructura

```
index.html            Página del cliente (configurador y página pública)
admin.html            Panel de administración
config/
  app-config.js       URL de Apps Script, WhatsApp del negocio y URL del video tutorial
  tutorial-capitulos.js  Capítulos del video tutorial (tiempos y paso del cuestionario)
  catalogo.json       Paquetes, precios, extras, paletas y condiciones
css/                  Estilos (styles.css, admin.css, mobile-improvements.css, tutorial-ayuda.css)
js/
  app.js              Configurador del cliente
  admin.js            Panel
  api.js              Conexión con Apps Script (y modo demostración)
  precios.js          Cálculo de la cotización (también está copiado en Code.gs)
  documento.js        PDF, JPG y compartir por WhatsApp
  util.js             Utilidades e iconos
  tutorial-help.js    Botón de ayuda y centro de ayuda (reproductor HTML5 con capítulos)
components/
  campos.js           Preguntas que aparecen según el paquete
  sobre.js            Ilustración y opciones del sobre
  vista-previa.js     Teléfono de vista previa (infograma)
assets/               Logotipo, trabajos y ejemplos de estilo
  tutorial/           Portada (poster) y capítulos WebVTT del video tutorial
docs/
  TUTORIAL-CLOUDFLARE-R2.md  Cómo publicar el video tutorial en Cloudflare R2
apps-script/
  Code.gs             Servidor (se pega en Apps Script)
  appsscript.json     Manifiesto opcional
```

## Notas

- **Privacidad:** cada cliente entra con un enlace con código único; sin ese código no puede verse ningún expediente. Tu panel pide clave. Las fotos quedan privadas en tu Drive (no se comparten públicamente).
- **Fotos:** se reducen en el teléfono del cliente (máx. 2000 px) antes de subirse, para que la carga sea rápida.
- **Cotización:** el PDF (tamaño carta) incluye todo el detalle; el JPG es un resumen vertical para ver en el teléfono. En teléfonos compatibles, «Compartir por WhatsApp» adjunta el PDF directamente; si el navegador no lo permite, abre WhatsApp con el mensaje listo y descarga el PDF para adjuntarlo.
- **Siguiente fase (preparada, no incluida aún):** contrato digital con firma, comprobante de depósito con validación y expediente único en PDF.
