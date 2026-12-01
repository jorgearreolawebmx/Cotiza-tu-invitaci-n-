// Panel administrativo de Invita Xalapa.
(function (IX) {
  const ESTADOS = ['Nuevo', 'En configuración', 'Cotizado', 'Anticipo recibido', 'En producción', 'En revisión', 'Entregado', 'Cancelado'];
  const ESTADOS_PAGO = ['Pendiente de anticipo', 'Anticipo recibido', 'Pendiente de liquidación', 'Pagado', 'Cancelado'];
  const A = { clave: sessionStorage.getItem('ix_clave') || '', vista: 'clientes', clientes: [], filtro: '', filtroEstado: '', actual: null };
  let cat;
  const app = () => IX.$('#app');
  const api = (accion, datos) => IX.api(accion, Object.assign({ clave: A.clave }, datos || {}));
  const enlaceCliente = (id, t) => new URL(`index.html?c=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`, location.href).href;
  const paqNombre = (id) => { const p = cat.paquetes.find((x) => x.id === id); return p ? p.nombre : 'Sin elegir'; };

  async function iniciar() {
    cat = await IX.cargarCatalogo();
    if (!A.clave) return login();
    try { await api('login'); casa(); } catch (e) { A.clave = ''; sessionStorage.removeItem('ix_clave'); login(e.message); }
  }
  function login(msg) {
    app().innerHTML = `<div class="login"><img src="assets/logo.png" alt="Invita Xalapa"><h2>Panel de administración</h2>
      ${IX.modoDemo ? '<p class="chip aviso">Modo demostración · clave: demo</p>' : ''}
      <form id="fLogin"><div class="campo"><label for="clave">Clave de acceso</label><input id="clave" type="password" autocomplete="current-password" required></div>
      <p class="msg-error" id="errLogin">${IX.esc(msg || '')}</p><button class="btn btn-primario" style="width:100%">${IX.icon('lock')} Entrar</button></form></div>`;
    IX.$('#clave').focus();
    IX.$('#fLogin').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button'); b.disabled = true;
      A.clave = IX.$('#clave').value.trim();
      try { await api('login'); sessionStorage.setItem('ix_clave', A.clave); casa(); }
      catch (err) { IX.$('#errLogin').textContent = err.message; b.disabled = false; }
    };
  }
  function marco(contenido) {
    app().innerHTML = `${IX.modoDemo ? '<div class="demo-banda">Modo demostración: los datos viven solo en este navegador.</div>' : ''}
      <header class="cabecera"><div class="cabecera-in"><a href="admin.html"><img class="logo" src="assets/logo.png" alt="Invita Xalapa"></a>
      <div><p class="eyebrow" style="margin:0">Panel</p><strong style="font-family:var(--serif);font-size:1.25rem;color:var(--ciruela)">Mis clientes</strong></div>
      <button class="btn btn-sec" style="margin-left:auto" data-a="salir">${IX.icon('logout')} Salir</button></div></header>
      <main class="contenedor"><div id="vista">${contenido}</div></main>`;
  }

  // ---------------- Inicio: crear y listar
  async function casa() {
    A.actual = null; A.turno = (A.turno || 0) + 1;
    marco(`<div class="tabs" role="tablist">
        <button class="tab" role="tab" data-tab="clientes" aria-selected="${A.vista === 'clientes'}">${IX.icon('users')} Clientes</button>
        <button class="tab" role="tab" data-tab="nuevo" aria-selected="${A.vista === 'nuevo'}">${IX.icon('plus')} Crear cuestionario</button></div>
      <div id="tabCont"></div>`);
    if (A.vista === 'nuevo') return vistaNuevo();
    IX.$('#tabCont').innerHTML = '<div class="cargando-pagina" style="min-height:30vh"><div class="giro"></div></div>';
    const turno = A.turno = (A.turno || 0) + 1;
    try {
      const l = (await api('listar')).clientes || [];
      if (turno !== A.turno || A.vista !== 'clientes' || A.actual) return; // el usuario ya cambió de vista
      A.clientes = l; vistaClientes();
    } catch (e) { if (turno === A.turno && IX.$('#tabCont')) IX.$('#tabCont').innerHTML = `<p class="msg-error">${IX.esc(e.message)}</p>`; }
  }
  function vistaNuevo() {
    IX.$('#tabCont').innerHTML = `<section class="seccion"><div class="seccion-cab"><div class="ico-circ">${IX.icon('plus')}</div><div><h3>Crear cuestionario</h3><p>Genera el enlace personal de tu cliente y envíaselo por WhatsApp.</p></div></div>
      <form id="fNuevo"><div class="rejilla-2">
        <div class="campo"><label for="nNombre">Nombre del cliente</label><input id="nNombre" type="text" required placeholder="Allison Abril Portilla"></div>
        <div class="campo"><label for="nEvento">Tipo de evento</label><select id="nEvento" required><option value="">Selecciona…</option>${cat.eventos.map((e) => `<option>${e}</option>`).join('')}</select></div>
        <div class="campo"><label for="nPaq">Paquete sugerido</label><select id="nPaq"><option value="">Que el cliente elija</option>${cat.paquetes.map((p) => `<option value="${p.id}">${p.nombre}${p.precio ? ' · ' + IX.dinero(p.precio) : ''}</option>`).join('')}</select></div>
        <div class="campo"><label for="nTel">WhatsApp del cliente (opcional)</label><input id="nTel" type="tel" inputmode="tel" placeholder="228 123 4567"></div>
      </div><p class="msg-error" id="errNuevo"></p><button class="btn btn-primario">${IX.icon('link')} Generar enlace</button></form>
      <div id="resNuevo"></div></section>`;
    IX.$('#fNuevo').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button'); b.disabled = true; IX.$('#errNuevo').textContent = '';
      const nombre = IX.$('#nNombre').value.trim(), evento = IX.$('#nEvento').value, tel = IX.$('#nTel').value.replace(/\D/g, '');
      if (tel && tel.length < 10) { IX.$('#errNuevo').textContent = 'El WhatsApp debe tener 10 dígitos.'; b.disabled = false; return; }
      try {
        const r = await api('crear', { nombre, evento, paquete: IX.$('#nPaq').value, telefono: tel });
        const link = enlaceCliente(r.id, r.t);
        mostrarEnlace(IX.$('#resNuevo'), nombre, link, tel);
        e.target.reset();
      } catch (err) { IX.$('#errNuevo').textContent = err.message; }
      b.disabled = false;
    };
  }
  const mensajeWA = (nombre, link) => `Hola ${nombre.split(' ')[0]}, este es tu enlace para configurar tu invitación con Invita Xalapa. Puedes elegir tu paquete, colores, sobre y subir tus fotos; guarda tus cambios y continúa cuando quieras:\n${link}`;
  function mostrarEnlace(box, nombre, link, tel) {
    const tel52 = tel ? (tel.length === 10 ? '52' + tel : tel) : '';
    box.innerHTML = `<div class="enlace-caja"><p class="eyebrow">Enlace de ${IX.esc(nombre)}</p><p style="font-family:ui-monospace,monospace;font-size:.85rem">${IX.esc(link)}</p>
      <div class="acciones-doc"><button class="btn btn-primario" data-copiar="${IX.esc(link)}">${IX.icon('copy')} Copiar enlace</button>
      <button class="btn btn-sec" data-copiar="${IX.esc(mensajeWA(nombre, link))}">${IX.icon('copy')} Copiar mensaje para WhatsApp</button>
      <a class="btn btn-rosa" target="_blank" rel="noopener" href="https://wa.me/${tel52}?text=${encodeURIComponent(mensajeWA(nombre, link))}">${IX.icon('whatsapp')} Abrir WhatsApp</a>
      <a class="btn btn-sec" target="_blank" rel="noopener" href="${IX.esc(link)}">${IX.icon('eye')} Ver como cliente</a></div></div>`;
  }
  function vistaClientes() {
    const t = IX.$('#tabCont');
    if (!A.clientes.length) { t.innerHTML = `<div class="vacio"><h3>Crea tu primer cuestionario</h3><p>Cada cliente recibe un enlace personal. Lo verás aquí con su estado y última actualización.</p><button class="btn btn-primario" data-tab="nuevo">${IX.icon('plus')} Crear cuestionario</button></div>`; return; }
    t.innerHTML = `<div class="filtros"><input type="search" id="busca" placeholder="Buscar por nombre o evento" value="${IX.esc(A.filtro)}" aria-label="Buscar">
      <select id="fEstado" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${ESTADOS.map((e) => `<option ${A.filtroEstado === e ? 'selected' : ''}>${e}</option>`).join('')}</select>
      <button class="btn btn-sec" data-a="recargar">${IX.icon('replace')} Actualizar</button></div><div class="clientes" id="lista"></div>`;
    pintarLista();
    IX.$('#busca').oninput = (e) => { A.filtro = e.target.value; pintarLista(); };
    IX.$('#fEstado').onchange = (e) => { A.filtroEstado = e.target.value; pintarLista(); };
  }
  function pintarLista() {
    const f = A.filtro.toLowerCase();
    const l = A.clientes.filter((c) => (!f || (c.nombre + ' ' + c.evento).toLowerCase().includes(f)) && (!A.filtroEstado || c.estado === A.filtroEstado));
    IX.$('#lista').innerHTML = l.length ? l.map((c) => `<button class="cli" data-cli="${IX.esc(c.id)}">
      <span class="fila"><span>${IX.esc(c.evento || 'Evento')}</span><span class="estado-chip" data-e="${IX.esc(c.estado)}">${IX.esc(c.estado)}</span></span>
      <span class="nom">${IX.esc(c.nombre)}</span>
      <span class="fila"><span>${IX.esc(paqNombre(c.paquete))}</span><span class="tot">${c.total ? IX.dinero(c.total) : ''}</span></span>
      <span class="fila"><span>${c.version ? 'Actualizado ' + IX.fechaHora(c.actualizado) : 'Sin cambios del cliente'}</span><span>${c.version ? 'v' + c.version : ''}</span></span></button>`).join('')
      : '<p class="vacio">No hay clientes con ese filtro.</p>';
  }

  // ---------------- Detalle de un cliente
  async function detalle(id) {
    A.turno = (A.turno || 0) + 1;
    marco('<div class="cargando-pagina" style="min-height:40vh"><div class="giro"></div></div>');
    try { A.actual = await api('detalle', { id }); }
    catch (e) { IX.$('#vista').innerHTML = `<p class="msg-error">${IX.esc(e.message)}</p><button class="btn btn-sec" data-a="volver">Volver</button>`; return; }
    pintarDetalle();
  }
  function etiquetaCampo(k) {
    for (const id in IX.CAMPOS) { const g = IX.CAMPOS[id]; if (g.campos) { const c = g.campos.find((x) => x.k === k); if (c) return c.et; } }
    const extra = { tipoEvento: 'Tipo de evento', nombreContacto: 'Nombre de contacto', telefonoContacto: 'WhatsApp del cliente', notasGenerales: 'Notas generales' };
    return extra[k] || (IX.CAMPOS_GENERALES.find((x) => x.k === k) || {}).et || k;
  }
  function pintarDetalle() {
    const d = A.actual, dat = d.datos || {}, m = d.metaCompleta || {}, cot = d.cotizacion || ixCalcularCotizacion(dat, cat, m);
    const act = dat.paquete ? ixElementosActivos(dat, cat) : [];
    const link = enlaceCliente(d.cliente.id, d.t);
    const camp = dat.campos || {};
    const p = (dat.estilo && dat.estilo.paleta) || {};
    const s = dat.sobre;
    // Campos con su elemento: los de elementos inactivos se muestran aparte (se conservan, no se borran)
    const visibles = [], ocultos = [];
    Object.keys(camp).forEach((k) => {
      if (!String(camp[k] || '').trim()) return;
      let dueño = null; for (const id in IX.CAMPOS) { const g = IX.CAMPOS[id]; if (g.campos && g.campos.some((c) => c.k === k)) dueño = id; }
      (dueño && act.indexOf(dueño) < 0 ? ocultos : visibles).push(k);
    });
    const kv = (ks) => `<dl class="kv">${ks.map((k) => `<dt>${IX.esc(etiquetaCampo(k))}</dt><dd>${/^(fecha|fechaLimite)$/.test(k) ? IX.esc(IX.fechaEvento(camp[k])) : /^https?:/.test(camp[k]) ? `<a href="${IX.esc(camp[k])}" target="_blank" rel="noopener">${IX.esc(camp[k])}</a>` : IX.esc(camp[k])}</dd>`).join('')}</dl>`;
    const sec = (ico, t, h) => `<section class="seccion"><div class="seccion-cab"><div class="ico-circ">${IX.icon(ico)}</div><div><h3>${t}</h3></div></div>${h}</section>`;
    const fotos = (dat.fotos || []).map((f, i) => `<div class="foto"><a class="img" style="background-image:url(${f.thumb || ''})" ${f.url ? `href="${IX.esc(f.url)}" target="_blank" rel="noopener"` : ''}><span class="orden">${i + 1}</span></a>
      <div class="cuerpo"><span class="nom" title="${IX.esc(f.nombre)}">${IX.esc(f.nombre)}</span><span class="chip">${IX.esc(f.categoria || 'Sin categoría')}</span></div></div>`).join('');
    const refs = (dat.referencias || []).map((f) => `<div class="foto"><a class="img" style="background-image:url(${f.thumb || ''})" ${f.url ? `href="${IX.esc(f.url)}" target="_blank" rel="noopener"` : ''}></a>
      <div class="cuerpo"><span class="chip">${IX.esc(f.elemento || 'Sin indicar')}</span><span class="small">${IX.esc(f.descripcion || '—')}</span></div></div>`).join('');

    IX.$('#vista').innerHTML = `
      <button class="btn btn-texto" data-a="volver">${IX.icon('left')} Todos los clientes</button>
      <div class="det-cab"><div><p class="eyebrow">${IX.esc(d.cliente.evento || 'Evento')} · ${IX.esc(d.cliente.id)}</p><h2>${IX.esc(d.cliente.nombre)}</h2>
        <p class="small muted">${m.version ? 'Última modificación del cliente: ' + IX.fechaHora(m.actualizado) + ' · versión ' + m.version : 'El cliente aún no ha guardado cambios.'}${d.telefono ? ' · WhatsApp ' + IX.esc(d.telefono) : ''}</p></div>
        <div class="acciones-doc"><button class="btn btn-sec" data-copiar="${IX.esc(link)}">${IX.icon('copy')} Copiar enlace</button>
        <a class="btn btn-sec" href="${IX.esc(link)}" target="_blank" rel="noopener">${IX.icon('eye')} Ver como cliente</a>
        ${d.carpetaUrl ? `<a class="btn btn-sec" href="${IX.esc(d.carpetaUrl)}" target="_blank" rel="noopener">${IX.icon('drive')} Carpeta en Drive</a>` : ''}
        <button class="btn btn-sec" data-a="refrescar">${IX.icon('replace')} Actualizar</button></div></div>

      <section class="seccion"><div class="rejilla-2">
        <div class="campo"><label for="mEstado">Estado</label><select id="mEstado">${ESTADOS.map((e) => `<option ${m.estado === e ? 'selected' : ''}>${e}</option>`).join('')}</select></div>
        <div class="campo"><label for="mPago">Estado del pago</label><select id="mPago">${ESTADOS_PAGO.map((e) => `<option ${(m.estadoPago || 'Pendiente de anticipo') === e ? 'selected' : ''}>${e}</option>`).join('')}</select></div>
        <div class="campo"><label for="mEntrega">Fecha de entrega acordada</label><input id="mEntrega" type="date" value="${IX.esc(m.fechaEntrega || '')}"></div>
        <div class="campo"><label for="mDesc">Descuento autorizado (MXN)</label><input id="mDesc" type="number" min="0" step="1" value="${m.descuento && m.descuento.monto ? m.descuento.monto : ''}" placeholder="0"></div>
        <div class="campo"><label for="mDescMot">Motivo del descuento</label><input id="mDescMot" type="text" value="${IX.esc((m.descuento && m.descuento.motivo) || '')}" placeholder="Cliente recomendado"></div>
      </div><div class="campo"><label for="mNotas">Notas internas (solo tú las ves)</label><textarea id="mNotas">${IX.esc(m.notas || '')}</textarea></div>
      <button class="btn btn-primario" data-a="guardarMeta">${IX.icon('save')} Guardar control</button></section>

      <div class="det-grid">
        ${sec('layout', 'Paquete y elementos', `<p><b>${dat.paquete ? (dat.paquete === 'cero' ? 'Desde cero' : 'Paquete ' + IX.esc(paqNombre(dat.paquete))) : 'Sin elegir'}</b></p>
          <ul class="lista-check">${act.map((id) => `<li>${IX.esc((cat.elementos.find((e) => e.id === id) || {}).nombre || id)}</li>`).join('')}</ul>
          ${cot.extras.length ? `<p class="etq" style="margin:.8rem 0 .3rem">Servicios adicionales</p><ul class="lista-check">${cot.extras.map((x) => `<li>${IX.esc(x.concepto)}</li>`).join('')}</ul>` : ''}`)}
        ${sec('file', 'Cotización actual', `<table class="cot-tabla"><tbody>${cot.lineas.concat(cot.extras).map((l) => `<tr><td>${IX.esc(l.concepto)}</td><td>${IX.dinero(l.precio)}</td></tr>`).join('')}
          ${cot.descuento ? `<tr><td>${IX.esc(cot.descuentoMotivo)}</td><td>−${IX.dinero(cot.descuento)}</td></tr>` : ''}<tr class="tot"><td>Total</td><td>${IX.dinero(cot.total)}</td></tr></tbody></table>
          ${cot.anticipo != null ? `<p class="small">Anticipo ${cot.anticipoPct}%: <b>${IX.dinero(cot.anticipo)}</b> · Saldo: <b>${IX.dinero(cot.saldo)}</b></p>` : ''}
          <div class="acciones-doc"><button class="btn btn-sec" data-a="pdf">${IX.icon('download')} PDF</button><button class="btn btn-sec" data-a="jpg">${IX.icon('photo')} JPG</button></div>`)}
      </div>
      ${sec('calendar', 'Datos del evento', visibles.length ? kv(visibles) : '<p class="muted">Sin datos todavía.</p>')}
      ${ocultos.length ? sec('info', 'Datos conservados de elementos que ya no están activos', kv(ocultos)) : ''}
      <div class="det-grid">
        ${sec('palette', 'Estilo y paleta', `${(dat.estilo && dat.estilo.ambientes || []).length ? `<div class="chips" style="margin-bottom:.8rem">${dat.estilo.ambientes.map((a) => `<span class="chip">${IX.esc(a)}</span>`).join('')}</div>` : ''}
          ${dat.estilo && dat.estilo.notas ? `<p style="white-space:pre-wrap">${IX.esc(dat.estilo.notas)}</p>` : ''}
          <p class="small muted">${IX.esc(p.nombre || '')}</p><div class="swatches">${['principal', 'secundario', 'fondo', 'acento', 'texto'].map((k) => `<div class="sw"><i style="background:${p[k] || '#fff'}"></i>${k}<code>${IX.esc(p[k] || '')}</code></div>`).join('')}</div>`)}
        ${act.indexOf('sobre') >= 0 && s ? sec('mail', 'Diseño del sobre', `<div class="sobre-grande" style="position:static;margin-bottom:1rem">${IX.sobreSVG(s, { cotizar: s.modelo === 'personalizado' || !!String(s.adicionales || '').trim() })}</div>
          <dl class="kv"><dt>Modelo</dt><dd>${IX.esc((IX.SOBRE_MODELOS.find((x) => x.id === s.modelo) || {}).nombre || s.modelo)}</dd>
          <dt>Exterior / interior</dt><dd><code>${IX.esc(s.exterior)}</code> / <code>${IX.esc(s.interior)}</code></dd>
          <dt>Textura</dt><dd>${IX.esc(s.textura)}</dd><dt>Apertura</dt><dd>${IX.esc(s.apertura)}</dd><dt>Cierre</dt><dd>${IX.esc(s.cierre)}${s.cierre === 'sello' ? ' · ' + IX.esc(s.selloEstilo) + ' <code>' + IX.esc(s.selloColor) + '</code>' : ''}</dd>
          <dt>Iniciales</dt><dd>${IX.esc(s.iniciales || 'Sin iniciales')}</dd><dt>Listón</dt><dd>${s.liston || s.cierre === 'liston' ? 'Sí <code>' + IX.esc(s.listonColor) + '</code>' : 'No'}</dd>
          <dt>Decoraciones</dt><dd>${IX.esc((s.decoraciones || []).join(', ') || 'Ninguna')}</dd><dt>Adicionales</dt><dd>${IX.esc(s.adicionales || '—')}</dd></dl>`) : ''}
      </div>
      ${sec('photo', `Fotografías para la invitación (${(dat.fotos || []).length} de 15)`, fotos ? `<div class="fotos">${fotos}</div>` : '<p class="muted">Sin fotografías.</p>')}
      ${sec('eye', `Imágenes de referencia (${(dat.referencias || []).length} de 5)`, refs ? `<div class="fotos">${refs}</div>` : '<p class="muted">Sin referencias.</p>')}
      ${sec('history', 'Historial de cambios', historialHTML())}`;
  }
  function historialHTML() {
    const v = (A.actual.versiones || []).slice().reverse();
    if (!v.length) return '<p class="muted">El historial aparece cuando el cliente guarda cambios.</p>';
    return `<p class="small muted">Elige dos versiones para ver qué cambió.</p>
      <table class="historial"><thead><tr><th></th><th>Versión</th><th>Fecha</th><th>Total</th></tr></thead><tbody>
      ${v.map((x, i) => `<tr><td><input type="checkbox" data-ver="${x.n}" ${i < 2 ? 'checked' : ''} aria-label="Versión ${x.n}"></td><td>v${x.n}</td><td>${IX.fechaHora(x.fecha)}</td><td>${IX.dinero(x.total)}</td></tr>`).join('')}</tbody></table>
      <button class="btn btn-sec" style="margin-top:.8rem" data-a="comparar" ${v.length < 2 ? 'disabled' : ''}>${IX.icon('history')} Comparar versiones</button><div id="diff"></div>`;
  }
  // Convierte el expediente en pares "ruta → valor" legibles
  function aplanar(d) {
    const out = {};
    const eti = { paquete: 'Paquete', extras: 'Servicios adicionales', elementosCero: 'Elementos (desde cero)' };
    out[eti.paquete] = paqNombre(d.paquete);
    out[eti.extras] = (d.extras || []).map((id) => (cat.extras.find((x) => x.id === id) || {}).nombre || id).join(', ');
    if (d.paquete === 'cero') out[eti.elementosCero] = (d.elementosCero || []).map((id) => (cat.elementos.find((x) => x.id === id) || {}).corto || id).join(', ');
    Object.keys(d.campos || {}).forEach((k) => { out[etiquetaCampo(k)] = d.campos[k]; });
    const e = d.estilo || {};
    out['Ambientes'] = (e.ambientes || []).join(', '); out['Idea de estilo'] = e.notas || '';
    const p = e.paleta || {}; ['principal', 'secundario', 'fondo', 'acento', 'texto'].forEach((k) => { out['Color ' + k] = p[k] || ''; });
    const s = d.sobre || {}; ['modelo', 'exterior', 'interior', 'textura', 'apertura', 'cierre', 'selloEstilo', 'selloColor', 'iniciales', 'listonColor', 'adicionales'].forEach((k) => { out['Sobre · ' + k] = s[k] == null ? '' : s[k]; });
    out['Sobre · listón'] = s.liston ? 'Sí' : 'No'; out['Sobre · decoraciones'] = (s.decoraciones || []).join(', ');
    out['Fotografías'] = (d.fotos || []).map((f, i) => `${i + 1}. ${f.nombre} (${f.categoria || '—'})`).join('\n');
    out['Referencias'] = (d.referencias || []).map((f) => `${f.nombre}: ${f.elemento || '—'} — ${f.descripcion || ''}`).join('\n');
    return out;
  }
  async function comparar() {
    const sel = IX.$$('[data-ver]:checked').map((x) => Number(x.dataset.ver)).sort((a, b) => a - b);
    const box = IX.$('#diff');
    if (sel.length !== 2) { box.innerHTML = '<p class="msg-error">Marca exactamente dos versiones.</p>'; return; }
    box.innerHTML = '<div class="giro" style="margin:1rem auto"></div>';
    try {
      const [a, b] = await Promise.all(sel.map((n) => api('version', { id: A.actual.cliente.id, n })));
      const fa = aplanar(a.version.datos), fb = aplanar(b.version.datos);
      const claves = Array.from(new Set(Object.keys(fa).concat(Object.keys(fb))));
      const cambios = claves.filter((k) => String(fa[k] || '') !== String(fb[k] || ''));
      box.innerHTML = cambios.length ? `<table class="diff"><thead><tr><th style="width:26%">Dato</th><th>v${sel[0]} · ${IX.fechaHora(a.version.fecha)}</th><th>v${sel[1]} · ${IX.fechaHora(b.version.fecha)}</th></tr></thead><tbody>
        ${cambios.map((k) => `<tr><td><b>${IX.esc(k)}</b></td><td class="antes" style="white-space:pre-wrap">${IX.esc(fa[k] || '—')}</td><td class="despues" style="white-space:pre-wrap">${IX.esc(fb[k] || '—')}</td></tr>`).join('')}</tbody></table>`
        : '<p class="muted" style="margin-top:1rem">No hay diferencias entre estas versiones.</p>';
    } catch (e) { box.innerHTML = `<p class="msg-error">${IX.esc(e.message)}</p>`; }
  }
  async function guardarMeta(btn) {
    const monto = Number(IX.$('#mDesc').value || 0);
    if (monto < 0 || isNaN(monto)) { IX.toast('El descuento debe ser un número positivo.', 'error'); return; }
    btn.disabled = true;
    try {
      const r = await api('actualizarMeta', { id: A.actual.cliente.id, estado: IX.$('#mEstado').value, estadoPago: IX.$('#mPago').value, fechaEntrega: IX.$('#mEntrega').value,
        notas: IX.$('#mNotas').value, descuento: monto > 0 ? { monto: Math.round(monto), motivo: IX.$('#mDescMot').value.trim() || 'Descuento autorizado' } : null });
      A.actual.metaCompleta = r.meta; A.actual.cotizacion = r.cotizacion;
      IX.toast('Control guardado', 'ok'); pintarDetalle();
    } catch (e) { IX.toast(e.message, 'error'); btn.disabled = false; }
  }
  async function doc(tipo, btn) {
    const d = A.actual;
    const exp = { cliente: d.cliente, datos: d.datos, meta: d.metaCompleta, cotizacion: d.cotizacion || ixCalcularCotizacion(d.datos, cat, d.metaCompleta) };
    if (!d.datos.paquete) { IX.toast('El cliente aún no elige paquete.'); return; }
    btn.disabled = true;
    try {
      const b = tipo === 'pdf' ? await IX.generarPDF(exp) : await IX.generarJPG(exp);
      IX.descargarBlob(b, IX.nombreArchivo(exp, tipo));
    } catch (e) { IX.toast(e.message, 'error'); }
    btn.disabled = false;
  }

  document.addEventListener('click', async (e) => {
    const t = e.target;
    const tab = t.closest('[data-tab]'); if (tab) { A.vista = tab.dataset.tab; casa(); return; }
    const cli = t.closest('[data-cli]'); if (cli) { detalle(cli.dataset.cli); return; }
    const cp = t.closest('[data-copiar]'); if (cp) { IX.toast(await IX.copiar(cp.dataset.copiar) ? 'Copiado' : 'No se pudo copiar', 'ok'); return; }
    const a = t.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a;
    if (k === 'salir') { sessionStorage.removeItem('ix_clave'); A.clave = ''; login(); }
    if (k === 'volver') { A.vista = 'clientes'; casa(); }
    if (k === 'recargar') casa();
    if (k === 'refrescar') detalle(A.actual.cliente.id);
    if (k === 'guardarMeta') guardarMeta(a);
    if (k === 'comparar') comparar();
    if (k === 'pdf' || k === 'jpg') doc(k, a);
  });

  iniciar();
})(window.IX);
