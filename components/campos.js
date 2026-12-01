// Componente: preguntas del cuestionario. Cada grupo aparece solo si su elemento está activo.
window.IX = window.IX || {};
(function (IX) {
  // tipo: text | tel | date | time | url | number | textarea | select | info
  IX.CAMPOS = {
    nombre: { titulo: 'Nombre y título', ayuda: 'Cómo aparecerá en la portada.', campos: [
      { k: 'nombres', et: 'Nombre(s) que aparecen en la invitación', tipo: 'text', ph: 'Abril & Ricardo', req: true },
      { k: 'titulo', et: 'Título del evento', tipo: 'text', ph: 'Nos casamos · Mis XV años · Mi bautizo', req: true },
      { k: 'frase', et: 'Frase o mensaje (opcional)', tipo: 'textarea', ph: 'Hay momentos que se guardan para siempre en el corazón…' },
      { k: 'familia', et: 'Padres, padrinos u otras personas (opcional)', tipo: 'textarea', ph: 'Mis papás: Ana Hernández y Víctor Portilla' }
    ] },
    portada: { titulo: 'Fotografía de portada', info: 'En el paso Fotos sube tu imagen y marca su categoría como «Portada».' },
    fecha: { titulo: 'Fecha, lugar y dirección', ayuda: 'Puedes corregir fecha y lugar más adelante sin costo.', campos: [
      { k: 'fecha', et: 'Fecha del evento', tipo: 'date', req: true },
      { k: 'hora', et: 'Hora', tipo: 'time' },
      { k: 'lugar', et: 'Nombre del lugar', tipo: 'text', ph: 'Parroquia de Nuestra Señora del Rosario', req: true },
      { k: 'direccion', et: 'Dirección', tipo: 'textarea', ph: 'Calle, número, colonia y ciudad', req: true },
      { k: 'lugar2', et: 'Segundo lugar, por ejemplo la recepción (opcional)', tipo: 'text', ph: 'Salón Platino' },
      { k: 'hora2', et: 'Hora del segundo lugar', tipo: 'time' },
      { k: 'direccion2', et: 'Dirección del segundo lugar', tipo: 'textarea' }
    ] },
    rsvp: { titulo: 'Confirmación por WhatsApp', campos: [
      { k: 'whatsappRsvp', et: 'Número que recibirá las confirmaciones', tipo: 'tel', ph: '228 123 4567', req: true },
      { k: 'fechaLimite', et: 'Confirmar antes de (opcional)', tipo: 'date' },
      { k: 'mensajeRsvp', et: 'Mensaje para confirmar (opcional)', tipo: 'text', ph: 'Agradecemos nos confirmes tu asistencia' }
    ] },
    sobre: { titulo: 'Sobre animado', info: 'El diseño del sobre lo eliges en el paso Estilo.' },
    musica: { titulo: 'Música de fondo', campos: [
      { k: 'cancion', et: 'Canción y artista', tipo: 'text', ph: 'Perfect — Ed Sheeran', req: true },
      { k: 'enlaceCancion', et: 'Enlace a la canción (opcional)', tipo: 'url', ph: 'https://…' }
    ] },
    cuenta: { titulo: 'Cuenta regresiva', info: 'Se calcula con la fecha y hora de tu evento.' },
    maps: { titulo: 'Ubicación con Google Maps', ayuda: 'En Google Maps toca «Compartir» y copia el enlace.', campos: [
      { k: 'mapsLugar', et: 'Enlace de Google Maps del lugar', tipo: 'url', ph: 'https://maps.app.goo.gl/…' },
      { k: 'mapsLugar2', et: 'Enlace del segundo lugar (opcional)', tipo: 'url', ph: 'https://maps.app.goo.gl/…' }
    ] },
    galeria: { titulo: 'Galería', info: 'En el paso Fotos marca hasta 10 fotos con la categoría «Galería».' },
    video: { titulo: 'Video', campos: [
      { k: 'enlaceVideo', et: 'Enlace del video (YouTube, Drive u otro)', tipo: 'url', ph: 'https://…' },
      { k: 'notaVideo', et: 'Notas sobre el video (opcional)', tipo: 'textarea' }
    ] },
    regalos: { titulo: 'Mesa de regalos', campos: [
      { k: 'mesaRegalos', et: 'Tus mesas de regalos', tipo: 'textarea', ph: 'Liverpool · evento 51234567\nAmazon · https://…', ayuda: 'Una por línea: tienda y número de evento o enlace.' },
      { k: 'lluviaSobres', et: '¿Lluvia de sobres o regalo en efectivo?', tipo: 'select', ops: ['', 'Sí', 'No'] }
    ] },
    panel: { titulo: 'Gestión de invitados', campos: [
      { k: 'invitadosAprox', et: 'Número aproximado de invitados', tipo: 'number', ph: '150' },
      { k: 'notasInvitados', et: 'Cómo quieres manejar a tus invitados (opcional)', tipo: 'textarea', ph: 'Pases por familia, invitados con acompañante…' }
    ] },
    animaciones: { titulo: 'Animaciones', campos: [
      { k: 'notasAnimaciones', et: '¿Qué efectos te gustaría? (opcional)', tipo: 'textarea', ph: 'Pétalos cayendo, fotos que aparecen al deslizar…' }
    ] }
  };
  IX.CAMPOS_GENERALES = [
    { k: 'notasGenerales', et: '¿Algo más que debamos saber? (opcional)', tipo: 'textarea', ph: 'Código de vestimenta, idea especial, fechas importantes…' }
  ];

  const tituloSugerido = { 'Boda': 'Nos casamos', 'XV años': 'Mis XV años', 'Bautizo': 'Mi bautizo', 'Primera comunión': 'Mi primera comunión', 'Baby shower': 'Baby shower', 'Cumpleaños': 'Mi cumpleaños', 'Graduación': 'Mi graduación', 'Aniversario': 'Nuestro aniversario' };
  IX.tituloSugerido = (ev) => tituloSugerido[ev] || '';

  IX.campoHTML = (c, valor) => {
    const id = 'f_' + c.k, v = valor == null ? '' : valor;
    const ayuda = c.ayuda ? `<span class="ayuda">${IX.esc(c.ayuda)}</span>` : '';
    const et = `<label for="${id}">${IX.esc(c.et)}</label>`;
    if (c.tipo === 'textarea') return `<div class="campo">${et}<textarea id="${id}" data-campo="${c.k}" placeholder="${IX.esc(c.ph || '')}">${IX.esc(v)}</textarea>${ayuda}<span class="msg-error"></span></div>`;
    if (c.tipo === 'select') return `<div class="campo">${et}<select id="${id}" data-campo="${c.k}">${c.ops.map((o) => `<option value="${IX.esc(o)}" ${o === v ? 'selected' : ''}>${o ? IX.esc(o) : 'Selecciona…'}</option>`).join('')}</select>${ayuda}</div>`;
    const extra = c.tipo === 'tel' ? 'inputmode="tel" autocomplete="tel"' : c.tipo === 'number' ? 'inputmode="numeric" min="0" step="1"' : '';
    return `<div class="campo">${et}<input id="${id}" type="${c.tipo}" data-campo="${c.k}" value="${IX.esc(v)}" placeholder="${IX.esc(c.ph || '')}" ${extra}>${ayuda}<span class="msg-error"></span></div>`;
  };

  // Valida formatos (no obliga a llenar todo: el cliente puede guardar y continuar después).
  IX.validarCampo = (c, v) => {
    v = String(v == null ? '' : v).trim();
    if (!v) return '';
    if (c.tipo === 'tel' && v.replace(/\D/g, '').length < 10) return 'Escribe un número de 10 dígitos.';
    if (c.tipo === 'url' && !/^https?:\/\/\S+\.\S+/i.test(v)) return 'Pega un enlace completo que empiece con https://';
    if (c.tipo === 'date' && isNaN(new Date(v + 'T12:00'))) return 'Fecha no válida.';
    if (c.tipo === 'number' && (isNaN(Number(v)) || Number(v) < 0)) return 'Escribe un número.';
    return '';
  };

  // Cuántos datos obligatorios faltan en los elementos activos.
  IX.faltantes = (activos, campos) => {
    const f = [];
    activos.forEach((id) => {
      const g = IX.CAMPOS[id]; if (!g || !g.campos) return;
      g.campos.forEach((c) => { if (c.req && !String(campos[c.k] || '').trim()) f.push(c.et); });
    });
    return f;
  };
})(window.IX);
