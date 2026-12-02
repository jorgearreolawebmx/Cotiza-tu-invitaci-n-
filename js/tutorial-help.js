(function () {
  'use strict';
  var helpHtml = '<section class="ayuda-organizacion" aria-label="Ayuda para configurar tu invitación">' +
    '<div class="ayuda-organizacion-texto"><strong>¿Necesitas ayuda para organizarte?</strong>' +
    '<span>Te mostramos qué información y fotografías debes preparar para tu invitación.</span></div>' +
    '<button type="button" class="btn btn-ayuda" data-video-tutorial>▶&nbsp; Ver video tutorial</button></section>';

  function esc(value) {
    return window.IX && typeof window.IX.esc === 'function' ? window.IX.esc(value) :
      String(value).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); });
  }

  function videoHtml(rawUrl) {
    if (!rawUrl) return '<div class="tutorial-pendiente"><span class="tutorial-pendiente-ico">▶</span>' +
      '<h3>Tu guía paso a paso</h3><p>El video tutorial estará disponible aquí en cuanto publiquemos la guía. Mientras tanto, puedes continuar con el cuestionario y guardar tu avance.</p></div>';
    var url;
    try { url = new URL(rawUrl, window.location.href); } catch (e) { return '<p class="msg-error">El enlace del tutorial no es válido.</p>'; }
    if (url.protocol !== 'https:') return '<p class="msg-error">El tutorial debe utilizar un enlace seguro HTTPS.</p>';
    var host = url.hostname.replace(/^www\./, ''), embed = '', driveFallback = '';
    if (host === 'youtu.be') {
      var yshort = url.pathname.split('/').filter(Boolean)[0];
      if (yshort) embed = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yshort);
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      var yid = url.searchParams.get('v') || ((url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/) || [])[1]);
      if (yid) embed = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yid);
    } else if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      var vid = url.pathname.split('/').filter(Boolean).pop();
      if (vid && /^\d+$/.test(vid)) embed = 'https://player.vimeo.com/video/' + vid;
    } else if (host === 'drive.google.com') {
      var did = (url.pathname.match(/\/file\/d\/([^/]+)/) || [])[1];
      if (did) {\n        embed = 'https://drive.google.com/file/d/' + encodeURIComponent(did) + '/preview';\n        driveFallback = 'https://drive.google.com/file/d/' + encodeURIComponent(did) + '/view';\n      }
    }
    if (embed) {\n      var player = '<div class="tutorial-video"><iframe src="' + esc(embed) + '" title="Video tutorial de Invita Xalapa" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
      if (driveFallback) player += '<p class="tutorial-video-fallback">¿No se reproduce aquí? <a href="' + esc(driveFallback) + '" target="_blank" rel="noopener noreferrer">Abrir el video directamente en Google Drive</a></p>';
      return player;
    }
    if (/\.(mp4|webm|ogg)(?:$|\?)/i.test(url.pathname + url.search)) return '<div class="tutorial-video"><video controls playsinline preload="metadata"><source src="' + esc(url.href) + '">Tu navegador no puede reproducir este video.</video></div>';
    return '<div class="tutorial-pendiente"><p>El video está publicado en un enlace externo.</p><a class="btn btn-primario" href="' + esc(url.href) + '" target="_blank" rel="noopener noreferrer">Abrir video</a></div>';
  }

  function closeTutorial() {
    var modal = document.getElementById('ixTutorialModal');
    if (modal) modal.remove();
  }
  function openTutorial() {
    closeTutorial();
    var config = window.IX_CONFIG || {}, url = String(config.TUTORIAL_URL || '').trim();
    var modal = document.createElement('div');
    modal.id = 'ixTutorialModal'; modal.className = 'tutorial-fondo';
    modal.innerHTML = '<section class="tutorial-modal" role="dialog" aria-modal="true" aria-labelledby="ixTituloTutorial">' +
      '<div class="tutorial-modal-cab"><div><p class="eyebrow">Invita Xalapa</p><h2 id="ixTituloTutorial">¿Cómo configurar tu invitación?</h2></div>' +
      '<button type="button" class="tutorial-cerrar" data-cerrar-tutorial aria-label="Cerrar tutorial">×</button></div>' +
      videoHtml(url) + '</section>';
    document.body.appendChild(modal);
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
    if (event.target.closest('[data-video-tutorial]')) { openTutorial(); return; }
    if (event.target.closest('[data-cerrar-tutorial]') || event.target.id === 'ixTutorialModal') closeTutorial();
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeTutorial(); });
  var observer = new MutationObserver(insertHelp);
  observer.observe(document.body, { childList:true, subtree:true });
  insertHelp();
})();