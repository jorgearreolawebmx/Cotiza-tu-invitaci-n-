// Capítulos del video tutorial de Invita Xalapa (Tutorial_Invita_Xalapa_V3, 16:39).
// Los tiempos salen de la línea de tiempo con la que se renderizó el video
// (RESULTADO_FINAL_V3/proyecto_editable/tiempos.json + storyboard.js): cada capítulo empieza
// 0,35 s antes de la frase que abre su escena. Se comprobaron viendo el fotograma de cada inicio.
// paso: índice del paso del cuestionario (0 Paquete · 1 Tu evento · 2 Estilo · 3 Fotos · 4 Cotización).
// nivel: 'paso' = capítulo principal (marcador grande) · 'tema' = subtema dentro de un paso.
// Si cambias un tiempo aquí, actualiza también assets/tutorial/capitulos.vtt.
window.IX_TUTORIAL = {
  duracion: 999.296,
  capitulos: [
    { id: "intro", titulo: "Introducción y cómo funciona", inicio: 0, paso: null, nivel: "paso", descripcion: "Bienvenida, los cinco pasos y cómo guardar tu avance." },
    { id: "paquete", titulo: "Paquete", inicio: 45.5, paso: 0, nivel: "paso", descripcion: "Básico, Pro y Premium; qué incluye cada uno." },
    { id: "servicios", titulo: "Servicios adicionales", inicio: 117.7, paso: 0, nivel: "tema", descripcion: "Galería, animaciones y extras opcionales." },
    { id: "evento", titulo: "Tu evento", inicio: 168.6, paso: 1, nivel: "paso", descripcion: "Tipo de evento y datos generales." },
    { id: "nombres", titulo: "Nombres, título y mensaje", inicio: 203.5, paso: 1, nivel: "tema", descripcion: "Protagonistas, título, frase especial y padres." },
    { id: "fecha", titulo: "Fecha, horario y ubicación", inicio: 253.4, paso: 1, nivel: "tema", descripcion: "Fecha, hora, lugar, dirección y segunda ubicación." },
    { id: "rsvp", titulo: "Confirmación por WhatsApp", inicio: 291.7, paso: 1, nivel: "tema", descripcion: "Número, fecha límite y mensaje de confirmación." },
    { id: "musica", titulo: "Música, Google Maps y video", inicio: 323.0, paso: 1, nivel: "tema", descripcion: "Canción, cuenta regresiva, mapa y video." },
    { id: "regalos", titulo: "Mesa de regalos", inicio: 387.4, paso: 1, nivel: "tema", descripcion: "Tiendas, números de evento y lluvia de sobres." },
    { id: "invitados", titulo: "Invitados, animaciones y notas", inicio: 408.6, paso: 1, nivel: "tema", descripcion: "Asistentes, pases, animaciones y notas generales." },
    { id: "estilo", titulo: "Estilo", inicio: 478.2, paso: 2, nivel: "paso", descripcion: "Ambientes, tu idea y ejemplos de fondos." },
    { id: "paleta", titulo: "Paleta de colores", inicio: 546.9, paso: 2, nivel: "tema", descripcion: "Paletas prediseñadas o «Crear la mía»." },
    { id: "sobre", titulo: "Diseño del sobre", inicio: 590.0, paso: 2, nivel: "tema", descripcion: "Modelo, colores, textura, cierre, sello y listón." },
    { id: "fotos", titulo: "Fotos y referencias", inicio: 664.9, paso: 3, nivel: "paso", descripcion: "Fotos de tu invitación y sus categorías." },
    { id: "referencias", titulo: "Referencias visuales", inicio: 741.1, paso: 3, nivel: "tema", descripcion: "Hasta cinco imágenes de inspiración." },
    { id: "cotizacion", titulo: "Cotización", inicio: 794.5, paso: 4, nivel: "paso", descripcion: "Desglose, total y precio del paquete." },
    { id: "pagos", titulo: "Anticipo, pagos y condiciones", inicio: 830.3, paso: 4, nivel: "tema", descripcion: "Anticipo, entrega, revisiones y vigencia." },
    { id: "descargar", titulo: "Descargar PDF/JPG y guardar", inicio: 918.3, paso: 4, nivel: "tema", descripcion: "Descarga tu cotización y guarda tus cambios." },
    { id: "cierre", titulo: "Cierre", inicio: 948.3, paso: null, nivel: "paso", descripcion: "Resumen final y agradecimiento." }
  ]
};
