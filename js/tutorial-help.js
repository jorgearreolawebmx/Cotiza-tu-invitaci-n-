// Centro de ayuda del cuestionario: botón «Ver video tutorial» y reproductor HTML5 vertical con capítulos.
// - El MP4 se sirve desde un almacenamiento externo (Cloudflare R2): config/app-config.js → TUTORIAL_VIDEO_URL.
// - Los capítulos están en config/tutorial-capitulos.js (window.IX_TUTORIAL).
// - El paso actual se lee de la barra de progreso que ya pinta js/app.js (#progreso [aria-current="step"]).
(function () {
  'use strict';
  var helpHtml = '<section class="ayuda-organizacion" aria-label="Ayuda para configurar tu invitación">' +
    '<div class="ayuda-organizacion-texto"><strong>¿Necesitas ayuda para organizarte?</strong>' +
    '<span>Te mostramos qué información y fotografías debes preparar para tu invitación.</span></div>' +
    '<button type="button" class="btn btn-ayuda" data-video-tutorial>▶&nbsp; Ver video tutorial</button></section>';

  var PASOS = ['Paquete', 'Tu evento', 'Estilo', 'Fotos', 'Cotización'];
  var ICO = {
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
    pausa: '<rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
    atras: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/><text x="12" y="15.3" text-anchor="middle" font-size="7.5" font-weight="800" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">10</text>',
    adelante: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/><text x="12" y="15.3" text-anchor="middle" font-size="7.5" font-weight="800" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">10</text>',
    vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    mudo: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    pantalla: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    salir: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
  };
  var svg = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>'; };

  // Recuerda dónde se quedó el cliente mientras la página siga abierta.
  var memoria = { tiempo: 0, volumen: 1, mudo: false };
  var actual = null;   // estado del reproductor abierto

  function esc(value) {
    return window.IX && typeof window.IX.esc === 'function' ? window.IX.esc(value) :
      String(value).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); });
  }
  function reloj(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function datosTutorial() {
    var t = window.IX_TUTORIAL || {};
    var caps = (t.capitulos || []).slice().sort(function (a, b) { return a.inicio - b.inicio; });
    return { duracion: Number(t.duracion) || 0, capitulos: caps };
  }

  // Solo se acepta un archivo de video directo (MP4/WebM) por HTTPS o del mismo sitio. Nada de Drive ni iframes.
  function urlVideo() {
    var c = window.IX_CONFIG || {};
    var raw = String(c.TUTORIAL_VIDEO_URL || '').trim();
    if (!raw && /\.(mp4|webm)(?:$|[?#])/i.test(String(c.TUTORIAL_URL || ''))) raw = String(c.TUTORIAL_URL).trim();
    if (!raw) return { estado: 'pendiente' };
    var url;
    try { url = new URL(raw, window.location.href); } catch (e) { return { estado: 'invalida' }; }
    if (url.protocol !== 'https:' && url.origin !== window.location.origin) return { estado: 'invalida' };
    if (/(^|\.)google\.com$/i.test(url.hostname) || /(^|\.)googleusercontent\.com$/i.test(url.hostname)) return { estado: 'invalida' };
    return { estado: 'ok', url: url.href };
  }

  // Paso del cuestionario en el que está el cliente (lo pinta js/app.js en la barra de progreso).
  function pasoActual() {
    var b = document.querySelector('#progreso [aria-current="step"]');
    var n = b ? Number(b.getAttribute('data-ir')) : NaN;
    return n >= 0 && n < PASOS.length ? n : null;
  }

  // ------------------------------------------------------------------ marcado
  function htmlCapitulos(caps, paso) {
    var grupos = [];
    caps.forEach(function (c, i) {
      if (c.nivel === 'paso' || !grupos.length) grupos.push({ cab: c, idx: i, temas: [] });
      else grupos[grupos.length - 1].temas.push({ c: c, idx: i });
    });
    return grupos.map(function (g) {
      var c = g.cab, esPaso = c.paso !== null && c.paso !== undefined;
      var insignia = esPaso ? String(c.paso + 1) : (c.inicio === 0 ? '★' : '✓');
      var tuPaso = esPaso && c.paso === paso;
      return '<li class="ixh-grupo' + (tuPaso ? ' es-tu-paso' : '') + '">' +
        '<button type="button" class="ixh-cap ixh-cap-paso" data-cap="' + g.idx + '">' +
          '<span class="ixh-insignia" aria-hidden="true">' + insignia + '</span>' +
          '<span class="ixh-cap-txt"><span class="ixh-cap-tit">' + (esPaso ? 'Paso ' + (c.paso + 1) + ' · ' : '') + esc(c.titulo) +
          (tuPaso ? ' <em class="ixh-tu-paso">Tu paso actual</em>' : '') + '</span>' +
          '<span class="ixh-cap-desc">' + esc(c.descripcion || '') + '</span></span>' +
          '<span class="ixh-cap-t">' + reloj(c.inicio) + '</span></button>' +
        (g.temas.length ? '<ul class="ixh-temas">' + g.temas.map(function (t) {
          return '<li><button type="button" class="ixh-cap ixh-cap-tema" data-cap="' + t.idx + '">' +
            '<span class="ixh-cap-tit">' + esc(t.c.titulo) + '</span><span class="ixh-cap-t">' + reloj(t.c.inicio) + '</span></button></li>';
        }).join('') + '</ul>' : '') + '</li>';
    }).join('');
  }

  function htmlSugerencia(cap, paso) {
    if (!cap) return '';
    return '<div class="ixh-sugerencia" role="note">' +
      '<p class="ixh-sug-paso">Estás en el paso ' + (paso + 1) + ' · ' + esc(PASOS[paso]) + '</p>' +
      '<p class="ixh-sug-txt">¿Tienes dudas sobre esta sección? Reproduce la explicación de <strong>' + esc(cap.titulo) + '</strong>.</p>' +
      '<button type="button" class="btn btn-primario ixh-sug-btn" data-ver-seccion>▶&nbsp; Ver explicación de esta sección</button></div>';
  }

  function htmlModal(fuente, datos, paso, capSug) {
    var cab = '<header class="ixh-cab"><div class="ixh-cab-txt"><p class="eyebrow">Invita Xalapa</p>' +
      '<h2 id="ixTituloTutorial">Centro de ayuda de Invita Xalapa</h2>' +
      '<p class="ixh-intro">Encuentra la explicación del paso en el que tienes dudas.</p></div>' +
      '<button type="button" class="ixh-cerrar" data-cerrar-tutorial aria-label="Cerrar centro de ayuda">×</button></header>';
    if (fuente.estado !== 'ok') {
      var msg = fuente.estado === 'pendiente'
        ? 'El video tutorial estará disponible aquí en cuanto publiquemos la guía. Mientras tanto, puedes continuar con el cuestionario y guardar tu avance.'
        : 'El enlace del video tutorial no es válido. Avísanos por WhatsApp y lo corregimos.';
      return '<section class="ixh-modal ixh-modal-sola" role="dialog" aria-modal="true" aria-labelledby="ixTituloTutorial">' + cab +
        '<div class="tutorial-pendiente"><span class="tutorial-pendiente-ico">▶</span><h3>Tu guía paso a paso</h3><p>' + msg + '</p></div></section>';
    }
    var marcas = datos.duracion ? datos.capitulos.map(function (c, i) {
      if (c.inicio <= 0) return '';
      return '<button type="button" tabindex="-1" class="ixh-marca ' + (c.nivel === 'paso' ? 'ixh-marca-paso' : 'ixh-marca-tema') +
        (capSug && c === capSug ? ' es-sugerida' : '') + '" data-marca="' + i + '" style="left:' + (c.inicio / datos.duracion * 100).toFixed(3) + '%"' +
        ' aria-label="Ir a ' + esc(c.titulo) + ' (' + reloj(c.inicio) + ')"></button>';
    }).join('') : '';
    var tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    return '<section class="ixh-modal" role="dialog" aria-modal="true" aria-labelledby="ixTituloTutorial">' + cab +
      '<div class="ixh-cuerpo">' +
        '<div class="ixh-col-video">' +
          '<div class="ixh-reproductor" data-estado="pausa">' +
            '<div class="ixh-pantalla">' +
              '<video class="ixh-video" playsinline webkit-playsinline preload="metadata" poster="assets/tutorial/poster-tutorial.jpg" aria-label="Video tutorial de Invita Xalapa">' +
                '<track kind="chapters" srclang="es" label="Capítulos" src="assets/tutorial/capitulos.vtt">' +
                'Tu navegador no puede reproducir este video.</video>' +
              '<button type="button" class="ixh-gran-play" data-accion="play" aria-label="Reproducir">' + svg('play') + '</button>' +
              '<div class="ixh-carga" aria-hidden="true"><span></span></div>' +
              '<div class="ixh-error" role="alert" hidden><p><strong>No pudimos reproducir el video.</strong><br>Revisa tu conexión a internet e inténtalo de nuevo.</p>' +
                '<button type="button" class="btn btn-sec" data-accion="reintentar">Reintentar</button></div>' +
            '</div>' +
            '<div class="ixh-controles">' +
              '<div class="ixh-barra" role="slider" tabindex="0" aria-label="Posición del video" aria-valuemin="0" aria-valuemax="' + Math.round(datos.duracion) + '" aria-valuenow="0" aria-valuetext="0:00">' +
                '<div class="ixh-pista"><div class="ixh-cargado"></div><div class="ixh-avance"></div></div>' +
                marcas + '<div class="ixh-perilla"></div><div class="ixh-globo" hidden></div></div>' +
              '<div class="ixh-fila">' +
                '<button type="button" class="ixh-btn" data-accion="play" aria-label="Reproducir">' + svg('play') + '</button>' +
                '<button type="button" class="ixh-btn" data-accion="atras" aria-label="Retroceder 10 segundos">' + svg('atras') + '</button>' +
                '<button type="button" class="ixh-btn" data-accion="adelante" aria-label="Adelantar 10 segundos">' + svg('adelante') + '</button>' +
                '<span class="ixh-tiempo"><span data-t-actual>0:00</span> / <span data-t-total>' + reloj(datos.duracion) + '</span></span>' +
                '<span class="ixh-espacio"></span>' +
                '<button type="button" class="ixh-btn" data-accion="mudo" aria-label="Silenciar">' + svg('vol') + '</button>' +
                (tactil ? '' : '<input class="ixh-volumen" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volumen">') +
                '<button type="button" class="ixh-btn" data-accion="pantalla" aria-label="Pantalla completa">' + svg('pantalla') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="ixh-lateral">' +
          '<div class="ixh-actual" aria-live="polite"><span class="ixh-actual-et">Capítulo actual</span><strong data-cap-actual>Introducción y cómo funciona</strong></div>' +
          htmlSugerencia(capSug, paso) +
          '<details class="ixh-capitulos"' + (window.innerWidth >= 860 ? ' open' : '') + '>' +
            '<summary>Capítulos del tutorial <span>' + datos.capitulos.length + ' temas · elige solo lo que necesitas</span></summary>' +
            '<ol class="ixh-lista">' + htmlCapitulos(datos.capitulos, paso) + '</ol>' +
          '</details>' +
        '</aside>' +
      '</div></section>';
  }

  // ------------------------------------------------------------------ reproductor
  function iniciarReproductor(modal, fuente, datos) {
    var $ = function (s) { return modal.querySelector(s); };
    var video = $('.ixh-video'), cont = $('.ixh-reproductor'), barra = $('.ixh-barra');
    var avance = $('.ixh-avance'), cargado = $('.ixh-cargado'), perilla = $('.ixh-perilla'), globo = $('.ixh-globo');
    var tActual = $('[data-t-actual]'), tTotal = $('[data-t-total]'), capActual = $('[data-cap-actual]');
    var errorBox = $('.ixh-error'), vol = $('.ixh-volumen');
    var caps = datos.capitulos;
    var st = { video: video, pendiente: null, arrastrando: false, capIdx: -1 };
    var dur = function () { return isFinite(video.duration) && video.duration > 0 ? video.duration : datos.duracion; };

    function capituloEn(t) {
      var idx = 0;
      for (var i = 0; i < caps.length; i++) if (caps[i].inicio <= t + 0.05) idx = i;
      return idx;
    }
    function pintarTiempo(t) {
      var d = dur(), p = d ? Math.min(100, t / d * 100) : 0;
      avance.style.width = p + '%'; perilla.style.left = p + '%';
      tActual.textContent = reloj(t);
      barra.setAttribute('aria-valuenow', Math.round(t));
      barra.setAttribute('aria-valuetext', reloj(t) + ' de ' + reloj(d));
      var idx = capituloEn(t);
      if (idx !== st.capIdx && caps[idx]) {
        st.capIdx = idx;
        var c = caps[idx], padre = c;
        for (var i = idx; i >= 0; i--) if (caps[i].nivel === 'paso') { padre = caps[i]; break; }
        capActual.textContent = padre !== c ? padre.titulo + ' › ' + c.titulo : c.titulo;
        modal.querySelectorAll('.ixh-cap.es-actual').forEach(function (b) { b.classList.remove('es-actual'); b.removeAttribute('aria-current'); });
        var b = modal.querySelector('.ixh-cap[data-cap="' + idx + '"]');
        if (b) { b.classList.add('es-actual'); b.setAttribute('aria-current', 'true'); if (st.interactuado) enLista(b); }
      }
    }
    // Mantiene visible el capítulo activo dentro de la lista (solo desplaza la lista, no la página).
    function enLista(el) {
      var lista = modal.querySelector('.ixh-lista');
      if (!lista || lista.scrollHeight <= lista.clientHeight + 2 || !lista.offsetParent) return;
      var r = el.getBoundingClientRect(), l = lista.getBoundingClientRect();
      if (r.top < l.top + 4 || r.bottom > l.bottom - 4) lista.scrollTop += r.top - l.top - 8;
    }
    st.enLista = enLista;
    function pintarCargado() {
      var d = dur(), b = video.buffered, fin = 0;
      for (var i = 0; i < b.length; i++) if (b.start(i) <= video.currentTime + 0.5) fin = Math.max(fin, b.end(i));
      cargado.style.width = (d ? fin / d * 100 : 0) + '%';
    }
    function estado(e) { cont.setAttribute('data-estado', e); }
    function cargando(on) { cont.classList.toggle('esta-cargando', !!on); }
    function pintarPlay() {
      var pausado = video.paused;
      modal.querySelectorAll('[data-accion="play"]').forEach(function (b) {
        b.setAttribute('aria-label', pausado ? 'Reproducir' : 'Pausar');
        if (b.classList.contains('ixh-btn')) b.innerHTML = svg(pausado ? 'play' : 'pausa');
      });
      estado(pausado ? 'pausa' : 'reproduciendo');
    }
    function pintarVolumen() {
      var mudo = video.muted || video.volume === 0;
      var b = $('[data-accion="mudo"]');
      b.innerHTML = svg(mudo ? 'mudo' : 'vol'); b.setAttribute('aria-label', mudo ? 'Activar sonido' : 'Silenciar');
      if (vol) vol.value = video.muted ? 0 : video.volume;
      memoria.volumen = video.volume; memoria.mudo = video.muted;
    }
    function reproducir() {
      errorBox.hidden = true;
      var p = video.play();
      if (p && p.catch) p.catch(function (e) { if (e && e.name !== 'AbortError') pintarPlay(); });
    }
    function irA(t, iniciar) {
      st.interactuado = true;
      t = Math.max(0, Math.min(t, dur() ? dur() - 0.25 : t));
      if (video.readyState >= 1) video.currentTime = t; else st.pendiente = t;
      pintarTiempo(t);
      if (iniciar) reproducir();
    }
    st.irA = irA;

    // Fuente: solo se asigna al abrir la ventana (preload="metadata" → descarga solo el índice).
    video.src = fuente.url;
    video.volume = memoria.volumen; video.muted = memoria.mudo;
    if (memoria.tiempo > 1) st.pendiente = memoria.tiempo;
    cargando(true);

    video.addEventListener('loadedmetadata', function () {
      tTotal.textContent = reloj(dur()); barra.setAttribute('aria-valuemax', Math.round(dur()));
      if (st.pendiente !== null) { video.currentTime = st.pendiente; st.pendiente = null; }
      cargando(false); pintarTiempo(video.currentTime);
    });
    video.addEventListener('timeupdate', function () {
      if (st.cerrado) return;
      if (!st.arrastrando) pintarTiempo(video.currentTime);
      if (video.readyState >= 1) memoria.tiempo = video.currentTime;
    });
    video.addEventListener('progress', pintarCargado);
    video.addEventListener('seeked', pintarCargado);
    video.addEventListener('play', function () { st.interactuado = true; pintarPlay(); });
    video.addEventListener('pause', pintarPlay);
    video.addEventListener('ended', pintarPlay);
    video.addEventListener('waiting', function () { cargando(true); });
    video.addEventListener('seeking', function () { if (!video.paused) cargando(true); });
    ['playing', 'canplay', 'seeked', 'pause'].forEach(function (ev) { video.addEventListener(ev, function () { cargando(false); }); });
    video.addEventListener('volumechange', pintarVolumen);
    video.addEventListener('error', function () {
      if (!video.getAttribute('src')) return;   // se vació al cerrar
      cargando(false); errorBox.hidden = false; estado('error');
    });
    video.addEventListener('click', function () { video.paused ? reproducir() : video.pause(); });

    // Barra de progreso: clic, arrastre (ratón y dedo) y teclado.
    function tiempoDesde(ev) {
      var r = barra.getBoundingClientRect();
      var x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      return Math.max(0, Math.min(1, x / r.width)) * dur();
    }
    function mostrarGlobo(t, x) {
      var c = caps[capituloEn(t)];
      globo.hidden = false;
      globo.innerHTML = '<strong>' + reloj(t) + '</strong>' + (c ? ' · ' + esc(c.titulo) : '');
      var r = barra.getBoundingClientRect(), w = globo.offsetWidth;
      globo.style.left = Math.max(w / 2, Math.min(r.width - w / 2, x)) + 'px';
    }
    barra.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('.ixh-marca')) return;
      st.arrastrando = true; barra.setPointerCapture && barra.setPointerCapture(ev.pointerId);
      var t = tiempoDesde(ev); pintarTiempo(t); st.tArrastre = t; ev.preventDefault();
    });
    barra.addEventListener('pointermove', function (ev) {
      var t = tiempoDesde(ev);
      if (st.arrastrando) { pintarTiempo(t); st.tArrastre = t; }
      if (ev.pointerType !== 'touch' || st.arrastrando) mostrarGlobo(t, ev.clientX - barra.getBoundingClientRect().left);
    });
    function soltar() {
      if (!st.arrastrando) return;
      st.arrastrando = false; globo.hidden = true; irA(st.tArrastre, false);
    }
    barra.addEventListener('pointerup', soltar);
    barra.addEventListener('pointercancel', soltar);
    barra.addEventListener('pointerleave', function () { if (!st.arrastrando) globo.hidden = true; });
    barra.addEventListener('keydown', function (ev) {
      var k = ev.key, t = video.currentTime;
      if (k === 'ArrowRight' || k === 'ArrowUp') irA(t + 5);
      else if (k === 'ArrowLeft' || k === 'ArrowDown') irA(t - 5);
      else if (k === 'PageUp') { var s = caps[Math.min(caps.length - 1, capituloEn(t) + 1)]; if (s) irA(s.inicio); }
      else if (k === 'PageDown') { var a = caps[capituloEn(t - 3)]; if (a) irA(a.inicio); }
      else if (k === 'Home') irA(0);
      else if (k === 'End') irA(dur());
      else return;
      ev.preventDefault();
    });
    // Marcadores interactivos de la barra: saltan al inicio del capítulo sin cambiar reproducir/pausa.
    modal.querySelectorAll('.ixh-marca').forEach(function (m) {
      var c = caps[Number(m.getAttribute('data-marca'))];
      m.addEventListener('click', function (ev) { ev.stopPropagation(); irA(c.inicio, false); });
      m.addEventListener('pointerenter', function () { mostrarGlobo(c.inicio, m.offsetLeft); });
    });

    if (vol) vol.addEventListener('input', function () { video.volume = Number(vol.value); video.muted = video.volume === 0; });

    // Pantalla completa del contenedor (conserva capítulos y controles). En iPhone se usa la del sistema.
    function enPantalla() { return document.fullscreenElement || document.webkitFullscreenElement; }
    function alternarPantalla() {
      if (enPantalla()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (cont.requestFullscreen) cont.requestFullscreen().catch(function () {});
      else if (cont.webkitRequestFullscreen) cont.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    }
    function pintarPantalla() {
      var on = enPantalla() === cont, b = $('[data-accion="pantalla"]');
      if (!b) return;
      b.innerHTML = svg(on ? 'salir' : 'pantalla'); b.setAttribute('aria-label', on ? 'Salir de pantalla completa' : 'Pantalla completa');
    }
    st.pintarPantalla = pintarPantalla;
    document.addEventListener('fullscreenchange', pintarPantalla);
    document.addEventListener('webkitfullscreenchange', pintarPantalla);

    st.accion = function (a) {
      if (a === 'play') video.paused ? reproducir() : video.pause();
      else if (a === 'atras') irA(video.currentTime - 10);
      else if (a === 'adelante') irA(video.currentTime + 10);
      else if (a === 'mudo') { video.muted = !video.muted; if (!video.muted && video.volume === 0) video.volume = 0.8; }
      else if (a === 'pantalla') alternarPantalla();
      else if (a === 'reintentar') {
        errorBox.hidden = true; cargando(true); var t = memoria.tiempo;
        video.src = fuente.url; video.load(); if (t > 1) st.pendiente = t;
      }
    };
    st.liberar = function () {
      document.removeEventListener('fullscreenchange', pintarPantalla);
      document.removeEventListener('webkitfullscreenchange', pintarPantalla);
      if (enPantalla()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { /* nada */ } }
      if (video.readyState >= 1) memoria.tiempo = video.currentTime;
      st.cerrado = true;
      video.pause();
      video.removeAttribute('src'); video.load();   // corta la descarga al cerrar
    };
    pintarTiempo(memoria.tiempo > 1 ? memoria.tiempo : 0);
    pintarVolumen();
    return st;
  }

  // ------------------------------------------------------------------ ventana
  function closeTutorial() {
    var modal = document.getElementById('ixTutorialModal');
    if (!modal) return;
    if (actual && actual.liberar) actual.liberar();
    var volver = actual && actual.volverA;
    actual = null;
    modal.remove();
    document.documentElement.classList.remove('ixh-bloqueo');
    if (volver && document.contains(volver)) volver.focus();
  }
  function openTutorial(origen) {
    closeTutorial();
    var fuente = urlVideo(), datos = datosTutorial(), paso = pasoActual();
    var capSug = null;
    if (paso !== null) datos.capitulos.forEach(function (c) { if (!capSug && c.nivel === 'paso' && c.paso === paso) capSug = c; });
    var modal = document.createElement('div');
    modal.id = 'ixTutorialModal'; modal.className = 'ixh-fondo';
    modal.innerHTML = htmlModal(fuente, datos, paso, capSug);
    document.body.appendChild(modal);
    document.documentElement.classList.add('ixh-bloqueo');
    actual = fuente.estado === 'ok' ? iniciarReproductor(modal, fuente, datos) : {};
    actual.volverA = origen || null;
    actual.capSug = capSug;
    ajustarLista();
    var grupo = modal.querySelector('.ixh-grupo.es-tu-paso');
    if (grupo && actual.enLista) actual.enLista(grupo);
    var close = modal.querySelector('[data-cerrar-tutorial]'); if (close) close.focus();
  }
  function insertHelp() {
    var params = new URLSearchParams(window.location.search);
    if (!params.has('c') || !params.has('t') || document.body.classList.contains('admin')) return;
    var header = document.querySelector('.cabecera'), step = document.querySelector('#paso');
    if (!header || !step) return;
    var block = document.querySelector('.ayuda-organizacion');
    if (!block) { header.insertAdjacentHTML('afterend', helpHtml); block = document.querySelector('.ayuda-organizacion'); }
    else if (header.nextElementSibling !== block) header.insertAdjacentElement('afterend', block);
  }

  document.addEventListener('click', function (event) {
    var t = event.target;
    var abrir = t.closest('[data-video-tutorial]');
    if (abrir) { openTutorial(abrir); return; }
    if (!document.getElementById('ixTutorialModal')) return;
    if (t.closest('[data-cerrar-tutorial]') || t.id === 'ixTutorialModal') { closeTutorial(); return; }
    if (!actual || !actual.irA) return;
    var acc = t.closest('[data-accion]');
    if (acc) { actual.accion(acc.getAttribute('data-accion')); return; }
    var cap = t.closest('[data-cap]');
    if (cap) {
      var c = datosTutorial().capitulos[Number(cap.getAttribute('data-cap'))];
      if (c) { actual.irA(c.inicio, true); mostrarVideo(); }
      return;
    }
    if (t.closest('[data-ver-seccion]') && actual.capSug) { actual.irA(actual.capSug.inicio, true); mostrarVideo(); }
  });
  // En escritorio la lista de capítulos termina a la misma altura que el reproductor (se desplaza por dentro).
  function ajustarLista() {
    var modal = document.getElementById('ixTutorialModal');
    var lista = modal && modal.querySelector('.ixh-lista'), rep = modal && modal.querySelector('.ixh-reproductor');
    if (!lista || !rep) return;
    if (window.innerWidth < 860) { lista.style.maxHeight = ''; return; }
    var fin = rep.getBoundingClientRect().bottom, ini = lista.getBoundingClientRect().top;
    lista.style.maxHeight = Math.max(200, Math.floor(fin - ini - 8)) + 'px';
  }
  window.addEventListener('resize', ajustarLista);
  document.addEventListener('toggle', ajustarLista, true);
  // En pantallas pequeñas la lista queda debajo del video: al elegir un capítulo se vuelve a mostrar el reproductor.
  function mostrarVideo() {
    var r = document.querySelector('#ixTutorialModal .ixh-reproductor');
    if (!r) return;
    var b = r.getBoundingClientRect();
    if (b.top < 0 || b.bottom > window.innerHeight) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('keydown', function (event) {
    var modal = document.getElementById('ixTutorialModal');
    if (!modal) return;
    if (event.key === 'Escape') {
      if (document.fullscreenElement || document.webkitFullscreenElement) return;
      closeTutorial(); return;
    }
    if (event.key === 'Tab') {   // mantiene el foco dentro de la ventana
      var f = Array.prototype.filter.call(modal.querySelectorAll('button, [href], input, summary, [tabindex="0"]'), function (el) { return el.offsetParent !== null && !el.disabled; });
      if (!f.length) return;
      if (event.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); event.preventDefault(); }
      else if (!event.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); event.preventDefault(); }
      return;
    }
    var en = event.target;
    if ((event.key === ' ' || event.key === 'k') && actual && actual.accion && !en.closest('button, input, summary, .ixh-barra')) {
      actual.accion('play'); event.preventDefault();
    }
  });
  var observer = new MutationObserver(insertHelp);
  observer.observe(document.body, { childList:true, subtree:true });
  insertHelp();
})();
