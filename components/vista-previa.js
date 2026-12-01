// Componente: teléfono de vista previa (infograma) que refleja paquete, paleta y datos del cliente.
window.IX = window.IX || {};
(function (IX) {
  // Orden en que las secciones aparecen dentro de una invitación
  const ORDEN = ['sobre', 'portada', 'nombre', 'fecha', 'cuenta', 'maps', 'galeria', 'video', 'regalos', 'rsvp', 'musica', 'animaciones', 'panel'];
  const ETIQ = {
    sobre: 'Abre tu sobre', fecha: 'Fecha y lugar', cuenta: 'Cuenta regresiva', maps: 'Cómo llegar', galeria: 'Galería de fotos',
    video: 'Video', regalos: 'Mesa de regalos', rsvp: 'Confirmar por WhatsApp', musica: 'Música de fondo', animaciones: 'Animaciones especiales', panel: 'Panel de invitados (para ti)'
  };
  const ICON = { sobre: 'mail', fecha: 'calendar', cuenta: 'hourglass', maps: 'pin', galeria: 'gallery', video: 'video', regalos: 'gift', rsvp: 'whatsapp', musica: 'music', animaciones: 'sparkles', panel: 'users' };

  const luminancia = (hex) => {
    const n = parseInt(String(hex || '#ffffff').replace('#', ''), 16);
    if (isNaN(n)) return 1;
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };
  IX.textoSobre = (hex) => luminancia(hex) > 0.6 ? '#2E1A28' : '#FFFFFF';

  IX.telefonoHTML = (activos, datos, cliente) => {
    const p = (datos.estilo && datos.estilo.paleta) || {};
    const camp = datos.campos || {};
    const nombre = camp.nombres || (cliente && cliente.nombre) || 'Tu nombre';
    const titulo = camp.titulo || IX.tituloSugerido((cliente && cliente.evento) || camp.tipoEvento) || 'Tu evento';
    const portada = (datos.fotos || []).find((f) => f.categoria === 'Portada' && f.thumb);
    let h = `<div class="telefono" style="--fondo:${p.fondo || '#FAF6F2'};--principal-inv:${p.principal || '#5E1A4E'};--tinta-inv:${p.texto || '#2E1A28'}" aria-label="Vista previa de tu invitación">`;
    ORDEN.forEach((id) => {
      if (activos.indexOf(id) < 0) return;
      if (id === 'portada' || id === 'nombre') {
        if (h.indexOf('tel-portada') >= 0) return;
        const fondo = portada ? `background-image:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.5)),url(${portada.thumb});background-size:cover;background-position:center;` : '';
        h += `<div class="tel-portada" style="${fondo}">${activos.indexOf('nombre') >= 0 ? `<span class="t1">${IX.esc(titulo)}</span><span class="t2">${IX.esc(nombre)}</span>` : '<span class="t1">Portada</span>'}</div>`;
        return;
      }
      if (id === 'fecha' && camp.fecha) {
        h += `<div class="tel-sec">${IX.icon('calendar')}<span>${IX.esc(IX.fechaEvento(camp.fecha))}</span></div>`;
        return;
      }
      h += `<div class="tel-sec">${IX.icon(ICON[id] || 'info')}<span>${ETIQ[id] || id}</span></div>`;
    });
    if (activos.length <= 1) h += '<p class="small muted" style="text-align:center;margin-top:2rem">Elige un paquete o marca elementos para ver tu invitación aquí.</p>';
    return h + '</div>';
  };

  IX.vistaPaletaHTML = (p, datos, cliente) => {
    const camp = (datos && datos.campos) || {};
    return `<div class="vista-paleta" style="background:${p.fondo};color:${p.texto};border-color:${p.secundario}">
      <div class="small" style="letter-spacing:.2em;text-transform:uppercase;color:${p.acento}">${IX.esc(camp.titulo || 'Así se verán tus colores')}</div>
      <div class="s" style="color:${p.principal}">${IX.esc(camp.nombres || (cliente && cliente.nombre) || 'Tu nombre')}</div>
      <div class="small" style="color:${p.texto}">${camp.fecha ? IX.esc(IX.fechaEvento(camp.fecha)) : 'Sábado 21 de noviembre'}</div>
      <span class="b" style="background:${p.principal};color:${IX.textoSobre(p.principal)}">Confirmar asistencia</span>
      <div style="height:6px;border-radius:3px;margin:.8rem auto 0;width:60%;background:${p.secundario}"></div>
    </div>`;
  };
})(window.IX);
