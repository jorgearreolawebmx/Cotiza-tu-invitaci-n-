// Utilidades compartidas por la página del cliente y el panel.
window.IX = window.IX || {};
(function (IX) {
  IX.$ = (s, r) => (r || document).querySelector(s);
  IX.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  IX.esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  IX.dinero = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-MX');
  IX.clone = (o) => JSON.parse(JSON.stringify(o));

  IX.fechaHora = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
      d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  };
  IX.fechaLarga = (d) => (d || new Date()).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  IX.fechaEvento = (s) => {
    if (!s) return '';
    const [y, m, d] = s.split('-').map(Number);
    if (!y) return s;
    return new Date(y, m - 1, d).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  IX.cargarCatalogo = async () => {
    if (IX.catalogo) return IX.catalogo;
    const r = await fetch('config/catalogo.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('No se pudo cargar el catálogo');
    IX.catalogo = await r.json();
    return IX.catalogo;
  };

  // ---------- Iconos (trazos simples, 24×24) ----------
  const P = {
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/>',
    signature: '<path d="M3 17c3 0 4-9 7-9s-1 9 2 9 3-4 5-4 2 2 4 2"/><path d="M3 21h18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 10c0 3 2 5 5 5l1-1.5-2-1-1 .8c-.9-.4-1.6-1.1-2-2l.8-1-1-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    music: '<circle cx="7" cy="17" r="3"/><circle cx="17" cy="15" r="3"/><path d="M10 17V5l10-2v12"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 9s-10 3-10 9M17 3c0 6-10 6-10 9"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    gallery: '<rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/><path d="m21 17-4-4-6 6"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9M12 8c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4 2 4 5"/>',
    sparkles: '<path d="M12 3l1.8 4.7L18 9.5l-4.2 1.8L12 16l-1.8-4.7L6 9.5l4.2-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM5 15l.6 1.4 1.4.6-1.4.6L5 19l-.6-1.4L3 17l1.4-.6z"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
    save: '<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 3v5h8V3M8 21v-7h8v7"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    replace: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    drive: '<path d="M8 3h8l6 10-4 7H6l-4-7z"/><path d="m8 3 6 10H2M16 3l-6 10 4 7"/>',
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>'
  };
  IX.icon = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.info}</svg>`;

  // ---------- Avisos ----------
  IX.toast = (msg, tipo) => {
    let box = IX.$('#ix-toasts');
    if (!box) { box = document.createElement('div'); box.id = 'ix-toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + (tipo || '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 3800);
    setTimeout(() => t.remove(), 4300);
  };

  // Ventana de diálogo. botones: [{texto, valor, clase}]
  IX.dialogo = ({ titulo, html, botones }) => new Promise((resolve) => {
    const w = document.createElement('div');
    w.className = 'modal-fondo';
    w.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${IX.esc(titulo || '')}">
      ${titulo ? `<h3>${IX.esc(titulo)}</h3>` : ''}<div class="modal-cuerpo">${html || ''}</div>
      <div class="modal-acciones">${(botones || [{ texto: 'Entendido', valor: true, clase: 'btn-primario' }]).map((b, i) =>
        `<button type="button" class="btn ${b.clase || 'btn-sec'}" data-i="${i}">${IX.esc(b.texto)}</button>`).join('')}</div></div>`;
    const cerrar = (v) => { w.remove(); document.removeEventListener('keydown', esc); resolve(v); };
    const esc = (e) => { if (e.key === 'Escape') cerrar(null); };
    w.addEventListener('click', (e) => {
      if (e.target === w) return cerrar(null);
      const b = e.target.closest('button[data-i]');
      if (b) cerrar((botones || [{ valor: true }])[b.dataset.i].valor);
    });
    document.addEventListener('keydown', esc);
    document.body.appendChild(w);
    const f = w.querySelector('.btn-primario') || w.querySelector('button'); if (f) f.focus();
  });
  IX.confirmar = (titulo, html, si) => IX.dialogo({ titulo, html, botones: [{ texto: 'Cancelar', valor: false }, { texto: si || 'Sí, continuar', valor: true, clase: 'btn-primario' }] });

  // Visor de ejemplos
  IX.verEjemplos = (lista, titulo) => {
    if (!lista || !lista.length) return;
    let i = 0;
    const w = document.createElement('div');
    w.className = 'modal-fondo visor';
    const pintar = () => {
      w.innerHTML = `<div class="visor-caja" role="dialog" aria-modal="true" aria-label="Ejemplos de estilo">
        <div class="visor-top"><div><p class="eyebrow">Ejemplos de estilo</p><h3>${IX.esc(titulo || '')}</h3></div>
        <button class="btn-icono" data-a="x" aria-label="Cerrar">${IX.icon('x')}</button></div>
        <img src="assets/ejemplos/${lista[i]}.jpg" alt="Ejemplos de ${IX.esc(titulo || '')}">
        <p class="visor-nota">Son referencias de estilo: cada invitación se diseña a tu gusto y es única.</p>
        ${lista.length > 1 ? `<div class="visor-nav"><button class="btn btn-sec" data-a="p">${IX.icon('left')} Anterior</button><span>${i + 1} de ${lista.length}</span><button class="btn btn-sec" data-a="n">Siguiente ${IX.icon('right')}</button></div>` : ''}
      </div>`;
    };
    pintar();
    const esc = (e) => { if (e.key === 'Escape') { w.remove(); document.removeEventListener('keydown', esc); } };
    document.addEventListener('keydown', esc);
    w.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]');
      if (e.target === w || (a && a.dataset.a === 'x')) { w.remove(); document.removeEventListener('keydown', esc); return; }
      if (a && a.dataset.a === 'n') { i = (i + 1) % lista.length; pintar(); }
      if (a && a.dataset.a === 'p') { i = (i - 1 + lista.length) % lista.length; pintar(); }
    });
    document.body.appendChild(w);
  };

  // ---------- Imágenes ----------
  const cargarImg = (file) => new Promise((ok, mal) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
  const lienzo = (img, lado, calidad) => {
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', calidad);
  };
  // Devuelve { base64, mime, thumb } listo para enviar. Reduce el tamaño para que la carga sea rápida.
  IX.prepararImagen = async (file, lado) => {
    if (!/^image\//.test(file.type)) throw new Error('El archivo no es una imagen');
    const img = await cargarImg(file);
    const grande = lienzo(img, lado || 2000, 0.86);
    const thumb = lienzo(img, 280, 0.72);
    return { base64: grande.split(',')[1], mime: 'image/jpeg', thumb, ancho: img.naturalWidth, alto: img.naturalHeight };
  };

  IX.descargarBlob = (blob, nombre) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  IX.copiar = async (texto) => {
    try { await navigator.clipboard.writeText(texto); return true; } catch (e) {
      const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      t.remove(); return ok;
    }
  };
})(window.IX);
