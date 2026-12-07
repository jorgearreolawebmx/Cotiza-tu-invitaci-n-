// Página del cliente: configurador de invitación.
(function (IX) {
  const PASOS = ['Paquete', 'Tu evento', 'Estilo', 'Fotos', 'Cotización'];
  const CATEG_FOTO = ['Portada', 'Galería', 'Persona o pareja', 'Familia', 'Lugar', 'Otra'];
  const QUE_GUSTO = ['Sobre', 'Colores', 'Tipografía', 'Animación', 'Composición', 'Fondo', 'Otro'];
  const AMBIENTES = ['Romántico', 'Elegante', 'Minimalista', 'Floral', 'Boho', 'Vintage', 'Clásico', 'Moderno', 'Temático'];
  const FONDOS_EJ = [['fondos-minimalistas', 'Minimalistas'], ['fondos-xv-clasico', 'XV clásico'], ['fondos-xv-boho', 'Boho'], ['fondos-vintage', 'Vintage'], ['fondos-animados', 'Animados'], ['fondos-minimalistas-bodas', 'Bodas minimalistas'], ['fondos-animados-bodas', 'Bodas animados']];
  const BORRADOR = 'ix_borrador_publico_v1';

  const S = { modo: 'publico', cliente: null, datos: null, meta: {}, paso: 0, sucio: false, guardando: false, ultimo: null, verOtros: false, subiendo: 0 };
  let cat;
  const app = () => IX.$('#app');

  // ---------------------------------------------------------------- arranque
  async function iniciar() {
    try { cat = await IX.cargarCatalogo(); } catch (e) { return error('No se pudo cargar la página. Revisa tu conexión y recarga.'); }
    const q = new URLSearchParams(location.search);
    const id = q.get('c'), t = q.get('t');
    if (id && t) {
      S.modo = 'cliente'; S.id = id; S.t = t;
      try {
        const r = await IX.api('obtener', { id, t });
        S.cliente = r.cliente; S.meta = r.meta || {};
        S.datos = normalizar(r.datos, r.cliente);
        S.ultimo = S.meta.version ? S.meta.actualizado : null;
      } catch (e) { return error(e.message); }
    } else {
      S.modo = 'publico';
      let b = null; try { b = JSON.parse(localStorage.getItem(BORRADOR)); } catch (e) { b = null; }
      S.datos = normalizar(b, null);
    }
    const pg = Number(sessionStorage.getItem('ix_paso_' + (S.id || 'pub')));
    S.paso = pg >= 0 && pg < PASOS.length ? pg : 0;
    pintar();
    window.addEventListener('beforeunload', (e) => { if (S.modo === 'cliente' && (S.sucio || S.subiendo)) { e.preventDefault(); e.returnValue = ''; } });
  }
  function error(msg) {
    app().innerHTML = `<div class="cargando-pagina"><img class="logo" src="assets/logo.png" alt="Invita Xalapa" style="height:90px">
      <h2>No pudimos abrir tu invitación</h2><p class="muted" style="max-width:420px;text-align:center">${IX.esc(msg)}</p>
      <a class="btn btn-sec" href="index.html">Ir a la página principal</a></div>`;
  }
  function normalizar(d, cliente) {
    d = d || {};
    const paletaBase = cat.paletas[0];
    const n = {
      paquete: d.paquete || (cliente && cliente.paqueteSugerido) || '',
      elementosCero: d.elementosCero || ['diseno'],
      extras: d.extras || [],
      campos: d.campos || {},
      estilo: Object.assign({ ambientes: [], notas: '', paleta: Object.assign({}, paletaBase) }, d.estilo || {}),
      sobre: d.sobre || null,
      fotos: d.fotos || [],
      referencias: d.referencias || []
    };
    if (!n.sobre) n.sobre = IX.sobrePorDefecto(n.estilo.paleta);
    if (cliente && cliente.evento && !n.campos.tipoEvento) n.campos.tipoEvento = cliente.evento;
    return n;
  }
  const activos = () => S.datos.paquete ? ixElementosActivos(S.datos, cat) : [];
  const cotizacion = () => ixCalcularCotizacion(S.datos, cat, S.meta);
  const elem = (id) => cat.elementos.find((e) => e.id === id);
  const paqueteObj = (id) => cat.paquetes.find((p) => p.id === id);

  function cambio() {
    if (S.modo === 'publico') { try { localStorage.setItem(BORRADOR, JSON.stringify(S.datos)); } catch (e) { /* sin espacio */ } }
    else { S.sucio = true; }
    pintarEstado(); pintarResumen();
  }

  // ---------------------------------------------------------------- estructura general
  function pintar() {
    const c = S.cliente;
    app().innerHTML = `
      ${IX.modoDemo ? '<div class="demo-banda">Modo demostración: la conexión con Apps Script aún no está configurada; los cambios se guardan solo en este navegador.</div>' : ''}
      <header class="cabecera"><div class="cabecera-in">
        <a href="index.html" aria-label="Inicio"><img class="logo" src="assets/logo.png" alt="Invita Xalapa"></a>
        <div><p class="eyebrow" style="margin:0">Configurador de invitaciones</p>
        <strong style="font-family:var(--serif);font-size:1.25rem;color:var(--ciruela)">${c ? 'Hola, ' + IX.esc(c.nombre.split(' ')[0]) : 'Cotiza tu invitación digital'}</strong></div>
        <div class="estado-guardado" id="estadoCab"></div>
      </div>
      <nav class="progreso" id="progreso" aria-label="Pasos"></nav></header>
      ${S.modo === 'publico' && S.paso === 0 ? portada() : ''}
      <main class="contenedor">
        <div id="paso" class="panel-paso"></div>
        <aside class="lateral"><div class="resumen" id="resumen"></div></aside>
      </main>
      <div class="barra-guardar"><div class="barra-in" id="barra"></div></div>`;
    pintarProgreso(); pintarPaso(); pintarResumen(); pintarEstado();
  }
  function portada() {
    return `<section class="hero">
      <div><p class="eyebrow">Invitaciones digitales · Xalapa</p>
      <h1>Diseñamos tu invitación <span class="script">a tu gusto</span></h1>
      <p class="muted">Elige tu paquete, tus colores y tu sobre, y conoce el precio al momento. Cada diseño es único y se hace a la medida de tu evento.</p>
      <a class="btn btn-primario" href="#paso">Empezar a cotizar ${IX.icon('right')}</a></div>
      <div class="hero-img"><img src="assets/trabajos/boda-y-xv.jpg" alt="Ejemplos de invitaciones digitales de boda y XV años" loading="eager"></div>
    </section>
    <section class="trabajos" aria-label="Algunos trabajos">
      <img src="assets/trabajos/bautizo-y-xv.jpg" alt="Invitaciones de bautizo y XV años" loading="lazy">
      <img src="assets/trabajos/portada-boda.jpg" alt="Portada de invitación de boda con cuenta regresiva" loading="lazy">
      <img src="assets/trabajos/revelar-fecha.jpg" alt="Sección para raspar y revelar la fecha" loading="lazy">
    </section>`;
  }
  function pintarProgreso() {
    IX.$('#progreso').innerHTML = PASOS.map((p, i) =>
      `<button type="button" class="paso-btn ${i === S.paso ? 'activo' : ''} ${i < S.paso ? 'hecho' : ''}" data-ir="${i}" ${i === S.paso ? 'aria-current="step"' : ''}><span class="num">${i + 1}</span>${p}</button>`).join('');
  }
  function irA(i) {
    if (i > 0 && !S.datos.paquete) { IX.toast('Primero elige un paquete o «Desde cero».'); i = 0; }
    S.paso = Math.max(0, Math.min(PASOS.length - 1, i));
    sessionStorage.setItem('ix_paso_' + (S.id || 'pub'), S.paso);
    if (S.modo === 'publico' && (S.paso === 0) !== !!IX.$('.hero')) { pintar(); }
    else { pintarProgreso(); pintarPaso(); }
    const destino = IX.$('#progreso');
    window.scrollTo({ top: destino ? Math.max(0, IX.$('main').offsetTop - 130) : 0, behavior: 'smooth' });
  }

  // ---------------------------------------------------------------- resumen y barra
  function pintarResumen() {
    const cot = cotizacion();
    const r = IX.$('#resumen'); if (!r) return;
    const paq = S.datos.paquete ? paqueteObj(S.datos.paquete) : null;
    r.innerHTML = `<p class="eyebrow">Tu cotización</p>
      <h3>${paq ? (paq.id === 'cero' ? 'Invitación desde cero' : 'Paquete ' + IX.esc(paq.nombre)) : 'Sin seleccionar'}</h3>
      ${!paq ? '<p class="small muted">Elige un paquete o «Desde cero» para empezar.</p>' : ''}
      ${cot.lineas.map((l) => `<div class="linea"><span>${IX.esc(l.concepto)}</span><b>${IX.dinero(l.precio)}</b></div>`).join('')}
      ${cot.extras.map((l) => `<div class="linea"><span>${IX.esc(l.concepto)}</span><b>${IX.dinero(l.precio)}</b></div>`).join('')}
      ${cot.descuento ? `<div class="linea" style="color:var(--ok)"><span>${IX.esc(cot.descuentoMotivo)}</span><b>−${IX.dinero(cot.descuento)}</b></div>` : ''}
      <div class="total"><span class="eyebrow" style="color:var(--tinta)">Total</span><span><strong>${IX.dinero(cot.total)}</strong> <span class="small muted">MXN</span></span></div>
      ${cot.anticipo != null ? `<p class="small muted" style="margin:0">Anticipo ${cot.anticipoPct}%: <b>${IX.dinero(cot.anticipo)}</b> · Saldo al entregar: <b>${IX.dinero(cot.saldo)}</b></p>` : ''}
      <div class="acciones">
        ${S.modo === 'cliente' ? `<button class="btn btn-primario" data-accion="guardar">${IX.icon('save')} Guardar cambios</button>` : ''}
        <button class="btn btn-sec" data-ir="4">${IX.icon('eye')} Ver cotización completa</button>
      </div>
      <p class="small muted" style="margin:.8rem 0 0">${IX.esc(cat.condiciones.metodosPago)}</p>`;
    const b = IX.$('#barra');
    const btn = S.modo === 'cliente'
      ? `<button class="btn btn-primario" data-accion="guardar" ${S.guardando ? 'disabled' : ''}>${IX.icon('save')} ${S.guardando ? 'Guardando…' : 'Guardar cambios'}</button>`
      : `<button class="btn btn-primario" data-ir="4">${IX.icon('download')} Mi cotización</button>`;
    b.innerHTML = `<div class="total-mini"><span class="small muted">Total</span><strong>${IX.dinero(cot.total)}</strong></div>
      <div class="estado" id="estadoBarra"></div>${btn}`;
    pintarEstado();
  }
  function pintarEstado() {
    let txt = '', cls = '';
    if (S.modo === 'publico') { txt = 'Tu selección se conserva en este dispositivo.'; }
    else if (S.guardando) { txt = 'Guardando cambios…'; cls = 'trabajando'; }
    else if (S.errorGuardado) { txt = 'No se pudieron guardar los cambios'; cls = 'error'; }
    else if (S.subiendo) { txt = 'Subiendo fotografías…'; cls = 'trabajando'; }
    else if (S.sucio) { txt = 'Tienes cambios sin guardar'; cls = 'trabajando'; }
    else if (S.recienGuardado) { txt = 'Cambios guardados correctamente · ' + IX.fechaHora(S.ultimo); cls = 'ok'; }
    else if (S.ultimo) { txt = 'Última actualización: ' + IX.fechaHora(S.ultimo); }
    else { txt = 'Aún no has guardado cambios'; }
    ['#estadoBarra', '#estadoCab'].forEach((s) => { const e = IX.$(s); if (e) { e.textContent = txt; e.className = (s === '#estadoBarra' ? 'estado ' : 'estado-guardado ') + cls; } });
    const b = IX.$('#barra [data-accion=guardar]');
    if (b) { b.disabled = S.guardando; b.innerHTML = IX.icon('save') + (S.guardando ? ' Guardando…' : ' Guardar cambios'); }
  }

  // ---------------------------------------------------------------- guardar
  function validarTodo() {
    let primero = null; const errores = [];
    const act = activos();
    act.forEach((id) => {
      const g = IX.CAMPOS[id]; if (!g || !g.campos) return;
      g.campos.forEach((c) => { const m = IX.validarCampo(c, S.datos.campos[c.k]); if (m) errores.push({ c, m }); });
    });
    IX.$$('[data-campo]').forEach((el) => {
      const def = buscarDef(el.dataset.campo); if (!def) return;
      const m = IX.validarCampo(def, el.value);
      el.classList.toggle('invalido', !!m);
      const span = el.parentElement.querySelector('.msg-error'); if (span) span.textContent = m;
      if (m && !primero) primero = el;
    });
    return { errores, primero };
  }
  function buscarDef(k) {
    for (const id in IX.CAMPOS) { const g = IX.CAMPOS[id]; if (g.campos) { const c = g.campos.find((x) => x.k === k); if (c) return c; } }
    return IX.CAMPOS_GENERALES.find((x) => x.k === k) || null;
  }
  async function guardar() {
    if (S.modo !== 'cliente' || S.guardando) return false;
    if (S.subiendo) { IX.toast('Espera a que terminen de subir tus fotografías.'); return false; }
    const v = validarTodo();
    if (v.errores.length) {
      S.errorGuardado = false;
      IX.toast('Revisa: ' + v.errores[0].c.et + ' — ' + v.errores[0].m, 'error');
      if (!v.primero) irA(1); else v.primero.focus();
      return false;
    }
    S.guardando = true; S.errorGuardado = false; S.recienGuardado = false; pintarEstado();
    try {
      const r = await IX.api('guardar', { id: S.id, t: S.t, datos: S.datos });
      S.sucio = false; S.ultimo = r.actualizado; S.meta.version = r.version; S.meta.actualizado = r.actualizado; S.recienGuardado = true;
      IX.toast('Cambios guardados correctamente', 'ok');
      setTimeout(() => { S.recienGuardado = false; pintarEstado(); }, 6000);
      return true;
    } catch (e) {
      S.errorGuardado = true;
      IX.toast('No se pudieron guardar los cambios. ' + e.message, 'error');
      return false;
    } finally { S.guardando = false; pintarEstado(); }
  }

  // ---------------------------------------------------------------- pasos
  function pintarPaso() {
    const p = IX.$('#paso');
    p.innerHTML = [paso1, paso2, paso3, paso4, paso5][S.paso]();
    p.insertAdjacentHTML('beforeend', `<div class="nav-pasos">
      ${S.paso > 0 ? `<button class="btn btn-sec" data-ir="${S.paso - 1}">${IX.icon('left')} ${PASOS[S.paso - 1]}</button>` : '<span></span>'}
      ${S.paso < PASOS.length - 1 ? `<button class="btn btn-primario" data-ir="${S.paso + 1}">${PASOS[S.paso + 1]} ${IX.icon('right')}</button>` : ''}</div>`);
    p.classList.remove('panel-paso'); void p.offsetWidth; p.classList.add('panel-paso');
  }
  const cab = (ico, titulo, sub) => `<div class="seccion-cab"><div class="ico-circ">${IX.icon(ico)}</div><div><h3>${titulo}</h3>${sub ? `<p>${sub}</p>` : ''}</div></div>`;

  // --- Paso 1: paquete + infograma + extras
  function paso1() {
    const sug = S.cliente && S.cliente.paqueteSugerido;
    const paqs = cat.paquetes.map((p) => `<button type="button" class="paq ${S.datos.paquete === p.id ? 'sel' : ''}" data-paquete="${p.id}" aria-pressed="${S.datos.paquete === p.id}">
      ${sug === p.id ? '<span class="sug">Sugerido</span>' : ''}
      <span class="n">${IX.esc(p.nombre)}</span><span class="p">${p.precio != null ? IX.dinero(p.precio) + ' <small class="muted">MXN</small>' : 'Tú eliges'}</span><span class="l">${IX.esc(p.lema)}</span></button>`).join('');
    return `<section class="seccion">${cab('layout', '¿Cómo quieres empezar?', 'Puedes cambiar de paquete cuando quieras; tus datos se conservan.')}
      <div class="paquetes">${paqs}</div></section>
      ${S.datos.paquete ? `<section class="seccion" id="infograma">${infograma()}</section>` : ''}
      <section class="seccion">${cab('plus', 'Servicios adicionales', 'Opcionales. Marca y desmarca libremente; el precio se actualiza al momento.')}
      <div class="extras">${cat.extras.map((x) => {
        const on = S.datos.extras.indexOf(x.id) >= 0;
        return `<label class="extra ${on ? 'sel' : ''}"><input type="checkbox" data-extra="${x.id}" ${on ? 'checked' : ''}>
          <div><b>${IX.esc(x.nombre)}</b><span>${IX.esc(x.descripcion)}${x.grupo ? ' · Elige un solo nivel de animación.' : ''}</span></div><span class="precio">${IX.dinero(x.precio)}</span></label>`;
      }).join('')}</div></section>`;
  }
  function infograma() {
    const act = activos(), cero = S.datos.paquete === 'cero';
    const fila = (e, on, lado) => `<div class="elem ${on ? 'inc' : 'fuera'}">
      <div class="ico-circ">${IX.icon(e.icono)}</div><div class="txt"><b>${IX.esc(e.nombre)}</b><span>${IX.esc(e.descripcion)}</span></div>
      <div class="lado">${e.ejemplos ? `<button type="button" class="btn btn-sec ver" data-ejemplos="${e.id}">Ver ejemplos</button>` : ''}${lado}</div></div>`;
    let lista;
    if (cero) {
      lista = cat.elementos.map((e) => {
        const on = act.indexOf(e.id) >= 0;
        const lado = e.obligatorio ? `<span class="chip">Necesario · ${IX.dinero(e.precio)}</span>`
          : `<span>${IX.dinero(e.precio)}</span><label class="switch" title="${on ? 'Quitar' : 'Agregar'}"><input type="checkbox" data-elemento="${e.id}" ${on ? 'checked' : ''} aria-label="${IX.esc(e.nombre)}"><span></span></label>`;
        return fila(e, on, lado);
      }).join('');
    } else {
      const inc = cat.elementos.filter((e) => act.indexOf(e.id) >= 0);
      const otros = cat.elementos.filter((e) => act.indexOf(e.id) < 0);
      lista = inc.map((e) => fila(e, true, '<span class="chip">Incluido</span>')).join('');
      if (otros.length) {
        lista += `<button type="button" class="btn btn-texto" data-accion="verOtros" aria-expanded="${S.verOtros}">${S.verOtros ? 'Ocultar' : 'Ver'} lo que agregan otros paquetes (${otros.length})</button>`;
        if (S.verOtros) lista += otros.map((e) => {
          const en = cat.paquetes.find((p) => p.id !== 'cero' && p.incluye.indexOf(e.id) >= 0);
          return fila(e, false, `<span class="chip gris">En ${en ? IX.esc(en.nombre) : 'Desde cero'}</span>`);
        }).join('');
      }
    }
    return `${cab('sparkles', 'Lo que lleva tu invitación', cero ? 'Marca cada elemento que quieras. Puedes quitarlo después sin perder lo que escribiste.' : 'Esto es lo que incluye tu paquete. Toca «Ver ejemplos» para inspirarte.')}
      <div class="infograma"><div>${lista}</div><div>${IX.telefonoHTML(act, S.datos, S.cliente)}
      <p class="small muted" style="text-align:center;margin-top:.6rem">Vista de referencia. Tu diseño final se hace a tu gusto.</p></div></div>`;
  }
  async function elegirPaquete(id) {
    if (S.datos.paquete === id) return;
    const antes = activos();
    // Al pasar a «Desde cero» por primera vez, se parte de lo que ya tenía su paquete
    if (id === 'cero' && S.datos.paquete && S.datos.paquete !== 'cero' && !S.datos.ceroPersonalizado) S.datos.elementosCero = antes.slice();
    const prueba = Object.assign({}, S.datos, { paquete: id });
    const despues = ixElementosActivos(prueba, cat);
    const pierde = antes.filter((x) => despues.indexOf(x) < 0);
    const conDatos = pierde.filter((x) => tieneDatos(x));
    if (S.datos.paquete && pierde.length) {
      const ok = await IX.confirmar('Cambiar de paquete',
        `<p>Estos elementos no están incluidos en <b>${IX.esc(paqueteObj(id).nombre)}</b>:</p><ul>${pierde.map((x) => `<li>${IX.esc(elem(x).nombre)}${conDatos.indexOf(x) >= 0 ? ' <span class="chip aviso">tiene datos</span>' : ''}</li>`).join('')}</ul>
        <p class="small muted">No se borra nada: lo que escribiste se guarda y vuelve a aparecer si regresas a un paquete que lo incluya.</p>`, 'Cambiar paquete');
      if (!ok) return;
    }
    S.datos.paquete = id;
    cambio(); pintarPaso();
  }
  function tieneDatos(id) {
    const g = IX.CAMPOS[id];
    if (g && g.campos && g.campos.some((c) => String(S.datos.campos[c.k] || '').trim())) return true;
    if (id === 'sobre' && S.datos.sobre && (S.datos.sobre.iniciales || S.datos.sobre.adicionales)) return true;
    return false;
  }
  function alternarElemento(id, on) {
    const l = S.datos.elementosCero;
    const i = l.indexOf(id);
    if (on && i < 0) l.push(id);
    if (!on && i >= 0) l.splice(i, 1);
    S.datos.ceroPersonalizado = true;
    if (!on && tieneDatos(id)) IX.toast('Ocultamos «' + elem(id).corto + '». Lo que escribiste se conserva si lo vuelves a activar.');
    cambio();
    const inf = IX.$('#infograma'); if (inf) inf.innerHTML = infograma();
  }
  function alternarExtra(id, on) {
    const x = cat.extras.find((e) => e.id === id);
    let l = S.datos.extras.filter((e) => e !== id);
    if (on) {
      if (x.grupo) {
        const quitados = l.filter((e) => { const o = cat.extras.find((z) => z.id === e); return o && o.grupo === x.grupo; });
        if (quitados.length) IX.toast('Solo se puede elegir un nivel de animación; cambiamos tu selección.');
        l = l.filter((e) => quitados.indexOf(e) < 0);
      }
      l.push(id);
    }
    S.datos.extras = l;
    cambio();
    IX.$$('[data-extra]').forEach((c) => { c.checked = l.indexOf(c.dataset.extra) >= 0; c.closest('.extra').classList.toggle('sel', c.checked); });
  }

  // --- Paso 2: datos del evento (solo lo que corresponde al paquete)
  function paso2() {
    const act = activos(), camp = S.datos.campos;
    let h = '';
    const gen = [];
    if (S.modo === 'publico') gen.push({ k: 'nombreContacto', et: 'Tu nombre', tipo: 'text', ph: 'Nombre y apellido' });
    gen.push({ k: 'tipoEvento', et: 'Tipo de evento', tipo: 'select', ops: [''].concat(cat.eventos) });
    gen.push({ k: 'telefonoContacto', et: 'Tu WhatsApp (opcional)', tipo: 'tel', ph: '228 123 4567' });
    h += `<section class="seccion">${cab('signature', 'Tus datos', S.modo === 'cliente' ? 'Puedes llenar esto poco a poco: guarda y continúa cuando quieras.' : 'Para preparar tu cotización.')}
      <div class="rejilla-2">${gen.map((c) => IX.campoHTML(c, camp[c.k])).join('')}</div></section>`;
    const faltan = IX.faltantes(act, camp);
    act.forEach((id) => {
      const g = IX.CAMPOS[id]; if (!g) return;
      const e = elem(id);
      h += `<section class="seccion">${cab(e.icono, IX.esc(g.titulo), g.ayuda ? IX.esc(g.ayuda) : '')}
        ${g.info ? `<p class="small muted" style="margin:0">${IX.icon('info')} ${IX.esc(g.info)}</p>` : ''}
        ${g.campos ? `<div class="rejilla-2">${g.campos.map((c) => IX.campoHTML(Object.assign({}, c, c.k === 'titulo' && !c.phSet ? { ph: IX.tituloSugerido(camp.tipoEvento) || c.ph } : {}), camp[c.k])).join('')}</div>` : ''}</section>`;
    });
    h += `<section class="seccion">${cab('edit', 'Notas', '')}${IX.CAMPOS_GENERALES.map((c) => IX.campoHTML(c, camp[c.k])).join('')}</section>`;
    if (faltan.length) h = `<p class="chip aviso" style="margin-bottom:1rem">Faltan ${faltan.length} dato${faltan.length > 1 ? 's' : ''} importantes; puedes completarlos después.</p>` + h;
    return h;
  }

  // --- Paso 3: estilo, paleta y sobre
  function paso3() {
    const e = S.datos.estilo, p = e.paleta, act = activos();
    const pal = cat.paletas.map((x) => `<button type="button" class="paleta-op ${p.id === x.id ? 'sel' : ''}" data-paleta="${x.id}" aria-pressed="${p.id === x.id}">
      <div class="muestras">${['principal', 'secundario', 'fondo', 'acento', 'texto'].map((k) => `<i style="background:${x[k]}"></i>`).join('')}</div><b>${IX.esc(x.nombre)}</b></button>`).join('')
      + `<button type="button" class="paleta-op ${p.id === 'personalizada' ? 'sel' : ''}" data-paleta="personalizada"><div class="muestras" style="background:conic-gradient(#E8B4BC,#C9A46A,#6F7F5E,#3E6590,#7A5C9E,#E8B4BC)"></div><b>Crear la mía</b></button>`;
    const etq = { principal: 'Principal', secundario: 'Secundario', fondo: 'Fondo', acento: 'Acentos', texto: 'Texto' };
    let h = `<section class="seccion">${cab('sparkles', 'El estilo de tu invitación', 'Elige uno o varios ambientes. Tu diseño será único.')}
      <div class="chips">${AMBIENTES.map((a) => `<button type="button" class="chip-sel" data-ambiente="${a}" aria-pressed="${e.ambientes.indexOf(a) >= 0}">${a}</button>`).join('')}</div>
      <div class="campo" style="margin-top:1rem"><label for="f_notasEstilo">Cuéntanos tu idea (opcional)</label><textarea id="f_notasEstilo" data-estilo="notas" placeholder="Me gustaría algo elegante con flores rosas y detalles dorados…">${IX.esc(e.notas)}</textarea></div>
      <p class="etq" style="margin-bottom:.4rem">Ejemplos de fondos</p><div class="chips">${FONDOS_EJ.map(([f, n]) => `<button type="button" class="chip-sel" data-ver="${f}" data-titulo="Fondos ${n}">${IX.icon('eye')} ${n}</button>`).join('')}</div></section>
      <section class="seccion">${cab('palette', 'Paleta de colores', 'Cambia tus colores cuantas veces quieras. Cambiar colores no tiene costo.')}
      <div class="paletas">${pal}</div>
      <div class="editor-colores">${Object.keys(etq).map((k) => `<div class="color-campo"><input type="color" data-color="${k}" value="${p[k]}" aria-label="Color ${etq[k]}">
        <div><small>${etq[k]}</small><input type="text" data-hex="${k}" value="${p[k]}" maxlength="7" aria-label="Código HEX ${etq[k]}"></div></div>`).join('')}</div>
      <div id="vistaPaleta">${IX.vistaPaletaHTML(p, S.datos, S.cliente)}</div></section>`;
    if (act.indexOf('sobre') >= 0) h += `<section class="seccion" id="secSobre">${sobreHTML()}</section>`;
    return h;
  }
  function sobreHTML() {
    const s = S.datos.sobre, O = IX.SOBRE_OPCIONES;
    const cotizar = s.modelo === 'personalizado' || String(s.adicionales || '').trim();
    const sel = (k, ops) => `<select data-sobre="${k}">${ops.map(([v, t]) => `<option value="${v}" ${s[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    return `${cab('mail', 'Diseño del sobre', 'Así abrirán tus invitados tu invitación.')}
      <div class="sobres">${IX.SOBRE_MODELOS.map((m) => `<button type="button" class="sobre-op ${s.modelo === m.id ? 'sel' : ''}" data-modelo="${m.id}" aria-pressed="${s.modelo === m.id}">
        ${IX.sobreSVG(IX.sobreDesdeModelo(s, m.id))}${IX.esc(m.nombre)}${m.cotizar ? '<br><span class="chip aviso">Por cotizar</span>' : ''}</button>`).join('')}</div>
      <p class="acciones-doc" style="margin:.8rem 0"><button type="button" class="btn btn-sec" data-ver="sobres-estilos,sobres-bodas" data-titulo="Sobres">${IX.icon('eye')} Ver ejemplos de sobres</button>
      <button type="button" class="btn btn-sec" data-accion="sobrePaleta">${IX.icon('palette')} Usar los colores de mi paleta</button></p>
      <div class="sobre-vista" style="margin-top:1rem">
        <div class="sobre-grande" id="sobreGrande">${IX.sobreSVG(s, { cotizar })}</div>
        <div>
          <div class="rejilla-2">
            <div class="color-campo"><input type="color" data-sobre="exterior" value="${s.exterior}" aria-label="Color exterior"><div><small>Color exterior</small><input type="text" data-sobrehex="exterior" value="${s.exterior}" maxlength="7"></div></div>
            <div class="color-campo"><input type="color" data-sobre="interior" value="${s.interior}" aria-label="Color interior"><div><small>Color interior</small><input type="text" data-sobrehex="interior" value="${s.interior}" maxlength="7"></div></div>
          </div>
          <div class="rejilla-2" style="margin-top:.8rem">
            <div class="campo"><label>Textura</label>${sel('textura', O.textura)}</div>
            <div class="campo"><label>Tipo de apertura</label>${sel('apertura', O.apertura)}</div>
            <div class="campo"><label>Tipo de cierre</label>${sel('cierre', O.cierre)}</div>
            ${s.cierre === 'sello' ? `<div class="campo"><label>Sello</label>${sel('selloEstilo', O.selloEstilo)}</div>
              <div class="campo"><label>Color del sello</label><div class="color-campo"><input type="color" data-sobre="selloColor" value="${s.selloColor}" aria-label="Color del sello"><input type="text" data-sobrehex="selloColor" value="${s.selloColor}" maxlength="7"></div></div>` : ''}
            <div class="campo"><label for="sbIni">Iniciales (opcional)</label><input id="sbIni" type="text" data-sobre="iniciales" value="${IX.esc(s.iniciales)}" maxlength="5" placeholder="A&R"><span class="ayuda">Déjalo vacío para un sobre sin iniciales.</span></div>
          </div>
          <div style="display:flex;align-items:center;gap:.8rem;margin:.2rem 0 1rem">
            <label class="switch"><input type="checkbox" data-sobre="liston" ${s.liston || s.cierre === 'liston' ? 'checked' : ''} ${s.cierre === 'liston' ? 'disabled' : ''} aria-label="Listón"><span></span></label><span class="etq">Listón</span>
            ${s.liston || s.cierre === 'liston' ? `<div class="color-campo" style="padding:.2rem .4rem"><input type="color" data-sobre="listonColor" value="${s.listonColor}" aria-label="Color del listón"><small>Color del listón</small></div>` : ''}
          </div>
          <p class="etq" style="margin-bottom:.4rem">Decoraciones</p>
          <div class="chips">${O.decoraciones.map(([v, t]) => `<button type="button" class="chip-sel" data-decor="${v}" aria-pressed="${(s.decoraciones || []).indexOf(v) >= 0}">${t}</button>`).join('')}</div>
          <div class="campo" style="margin-top:1rem"><label for="sbAd">Elementos adicionales (opcional)</label><textarea id="sbAd" data-sobre="adicionales" placeholder="Un detalle especial: escudo familiar, ilustración de la iglesia…">${IX.esc(s.adicionales || '')}</textarea>
          <span class="ayuda">Los detalles especiales que requieren trabajo adicional se cotizan aparte antes de realizarse.</span></div>
          <div id="sobreCotizar">${cotizar ? '<span class="chip aviso">Pendiente de cotización: Invita Xalapa te confirmará el precio de los detalles especiales.</span>' : ''}</div>
        </div></div>`;
  }
  function refrescarSobre(completo) {
    if (completo) { const s = IX.$('#secSobre'); if (s) s.innerHTML = sobreHTML(); return; }
    const s = S.datos.sobre; const cotizar = s.modelo === 'personalizado' || String(s.adicionales || '').trim();
    IX.$('#sobreGrande').innerHTML = IX.sobreSVG(s, { cotizar });
    IX.$('#sobreCotizar').innerHTML = cotizar ? '<span class="chip aviso">Pendiente de cotización: Invita Xalapa te confirmará el precio de los detalles especiales.</span>' : '';
  }
  const hexValido = (v) => /^#[0-9a-f]{6}$/i.test(v);

  // --- Paso 4: fotografías y referencias
  function paso4() {
    const act = activos();
    const usos = [];
    if (act.indexOf('portada') >= 0) usos.push('1 de portada');
    if (act.indexOf('galeria') >= 0) usos.push('hasta 10 para la galería');
    const dif = `<div class="diferencia"><div class="a"><b>Fotografías para la invitación</b><br>Las que aparecerán en tu invitación. Máximo 15.</div>
      <div class="b"><b>Imágenes de referencia</b><br>Ejemplos que te gustan para inspirar el diseño. No aparecen en tu invitación. Máximo 5.</div></div>`;
    if (S.modo === 'publico') {
      const wa = (window.IX_CONFIG.WHATSAPP_NEGOCIO || '').replace(/\D/g, '');
      return `<section class="seccion">${cab('photo', 'Tus fotografías', '')}${dif}
        <p>Cuando Invita Xalapa te envíe tu enlace personal podrás subir aquí tus fotos y referencias, y guardar tus cambios para continuar después.</p>
        ${wa ? `<a class="btn btn-rosa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent('Hola, quiero mi enlace personal para configurar mi invitación.')}">${IX.icon('whatsapp')} Pedir mi enlace por WhatsApp</a>` : ''}</section>`;
    }
    const f = S.datos.fotos, r = S.datos.referencias;
    return `<section class="seccion">${cab('photo', 'Fotografías para la invitación', usos.length ? 'Tu paquete usa ' + usos.join(' y ') + '. Puedes subir hasta 15 para que elijamos juntos.' : 'Puedes subir hasta 15 fotografías.')}
      ${dif}
      <label class="zona-carga" data-zona="foto"><input type="file" accept="image/*" multiple data-subir="foto">
        ${IX.icon('upload')} <b>Toca para elegir fotos</b> o arrástralas aquí<br><span class="small muted"><span class="contador">${f.length} de 15</span> fotografías</span></label>
      <div class="fotos" id="listaFotos">${f.map((x, i) => tarjetaFoto(x, i, 'foto')).join('')}</div></section>
      <section class="seccion">${cab('eye', 'Imágenes de referencia', 'Un sobre que te gustó, una combinación de colores, una invitación de Pinterest… Cuéntanos qué te gustó de cada una.')}
      <label class="zona-carga" data-zona="referencia"><input type="file" accept="image/*" multiple data-subir="referencia">
        ${IX.icon('upload')} <b>Toca para elegir imágenes de referencia</b><br><span class="small muted"><span class="contador">${r.length} de 5</span> referencias</span></label>
      <div class="fotos" id="listaRefs">${r.map((x, i) => tarjetaFoto(x, i, 'referencia')).join('')}</div></section>`;
  }
  function tarjetaFoto(x, i, tipo) {
    const lista = tipo === 'foto' ? S.datos.fotos : S.datos.referencias;
    const img = x.thumb ? `background-image:url(${x.thumb})` : '';
    if (x.temporal) return `<div class="foto cargando ${x.error ? 'error' : ''}"><div class="img" style="${img}"></div><div class="cuerpo"><span class="nom">${IX.esc(x.nombre)}</span><span class="estado-carga">${IX.esc(x.estado || 'Preparando…')}</span></div></div>`;
    const herr = `<div class="herr">
      ${tipo === 'foto' ? `<button class="btn-icono" data-mover="-1" data-tipo="${tipo}" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover antes">${IX.icon('left')}</button>
      <button class="btn-icono" data-mover="1" data-tipo="${tipo}" data-i="${i}" ${i === lista.length - 1 ? 'disabled' : ''} aria-label="Mover después">${IX.icon('right')}</button>` : ''}
      <label class="btn-icono" aria-label="Sustituir" title="Sustituir">${IX.icon('replace')}<input type="file" accept="image/*" hidden data-sustituir="${tipo}" data-i="${i}"></label>
      <button class="btn-icono btn-peligro" data-eliminar="${tipo}" data-i="${i}" aria-label="Eliminar" title="Eliminar">${IX.icon('trash')}</button></div>`;
    if (tipo === 'foto') return `<div class="foto"><div class="img" style="${img}"><span class="orden">${i + 1}</span></div><div class="cuerpo">
      <span class="nom" title="${IX.esc(x.nombre)}">${IX.esc(x.nombre)}</span>
      <select data-fcat="${i}" aria-label="Categoría">${CATEG_FOTO.map((c) => `<option ${x.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}</select>${herr}</div></div>`;
    return `<div class="foto"><div class="img" style="${img}"></div><div class="cuerpo">
      <span class="nom" title="${IX.esc(x.nombre)}">${IX.esc(x.nombre)}</span>
      <select data-rgusto="${i}" aria-label="¿Qué te gustó?"><option value="">¿Qué te gustó?</option>${QUE_GUSTO.map((c) => `<option ${x.elemento === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <textarea data-rdesc="${i}" placeholder="Describe lo que te gustó" aria-label="Descripción">${IX.esc(x.descripcion || '')}</textarea>${herr}</div></div>`;
  }
  function repintarFotos() {
    if (S.paso !== 3) return;
    const lf = IX.$('#listaFotos'), lr = IX.$('#listaRefs');
    if (lf) lf.innerHTML = S.datos.fotos.map((x, i) => tarjetaFoto(x, i, 'foto')).join('');
    if (lr) lr.innerHTML = S.datos.referencias.map((x, i) => tarjetaFoto(x, i, 'referencia')).join('');
    const cs = IX.$$('.contador');
    if (cs[0]) cs[0].textContent = S.datos.fotos.filter((x) => !x.temporal).length + ' de 15';
    if (cs[1]) cs[1].textContent = S.datos.referencias.filter((x) => !x.temporal).length + ' de 5';
  }
  async function subir(files, tipo, reemplazarIndice) {
    const lista = tipo === 'foto' ? S.datos.fotos : S.datos.referencias;
    const lim = tipo === 'foto' ? 15 : 5;
    files = Array.from(files || []).filter((f) => /^image\//.test(f.type));
    if (!files.length) { IX.toast('Elige archivos de imagen (JPG, PNG o HEIC compatible).'); return; }
    if (reemplazarIndice == null) {
      const libres = lim - lista.length;
      if (libres <= 0) { IX.toast(tipo === 'foto' ? 'Ya tienes 15 fotografías. Elimina o sustituye una.' : 'Ya tienes 5 referencias. Elimina o sustituye una.', 'error'); return; }
      if (files.length > libres) { IX.toast(`Solo caben ${libres} más; subiremos las primeras ${libres}.`); files = files.slice(0, libres); }
    } else files = files.slice(0, 1);
    for (const file of files) {
      const tmp = { temporal: true, nombre: file.name, estado: 'Preparando…' };
      const anterior = reemplazarIndice != null ? lista[reemplazarIndice] : null;
      if (anterior) lista.splice(reemplazarIndice, 1, tmp); else lista.push(tmp);
      S.subiendo++; pintarEstado(); repintarFotos();
      try {
        const img = await IX.prepararImagen(file, tipo === 'foto' ? 2000 : 1400);
        tmp.thumb = img.thumb; tmp.estado = 'Subiendo…'; repintarFotos();
        const r = await IX.api('subirArchivo', { id: S.id, t: S.t, tipo, nombre: file.name, mime: img.mime, base64: img.base64, thumb: img.thumb });
        const nuevo = Object.assign({}, r.archivo, tipo === 'foto'
          ? { categoria: anterior ? anterior.categoria : (S.datos.fotos.some((x) => x.categoria === 'Portada') ? 'Galería' : 'Portada') }
          : { descripcion: anterior ? anterior.descripcion : '', elemento: anterior ? anterior.elemento : '' });
        lista.splice(lista.indexOf(tmp), 1, nuevo);
        if (anterior) await IX.api('eliminarArchivo', { id: S.id, t: S.t, tipo, fileId: anterior.fileId }).catch(() => {});
        S.sucio = true;
      } catch (e) {
        tmp.error = true; tmp.estado = 'No se pudo subir'; repintarFotos();
        IX.toast(file.name + ': ' + e.message, 'error');
        await new Promise((r) => setTimeout(r, 2500));
        const k = lista.indexOf(tmp);
        if (k >= 0) { if (anterior) lista.splice(k, 1, anterior); else lista.splice(k, 1); }
      } finally { S.subiendo--; repintarFotos(); pintarEstado(); }
    }
    if (S.paso === 1 || S.paso === 0) pintarPaso();
  }
  async function eliminar(tipo, i) {
    const lista = tipo === 'foto' ? S.datos.fotos : S.datos.referencias;
    const x = lista[i]; if (!x) return;
    const ok = await IX.confirmar('Eliminar imagen', `<p>¿Eliminar <b>${IX.esc(x.nombre)}</b>? Esta acción no se puede deshacer desde aquí.</p>`, 'Eliminar');
    if (!ok) return;
    try {
      await IX.api('eliminarArchivo', { id: S.id, t: S.t, tipo, fileId: x.fileId });
      lista.splice(lista.indexOf(x), 1); S.sucio = true; repintarFotos(); pintarEstado();
      IX.toast('Imagen eliminada');
    } catch (e) { IX.toast(e.message, 'error'); }
  }

  // --- Paso 5: cotización
  function paso5() {
    const cot = cotizacion(), c = cat.condiciones;
    if (!cot.paquete) return '<section class="seccion"><p>Elige un paquete para ver tu cotización.</p></section>';
    return `<section class="seccion">${cab('file', 'Tu cotización', 'Revisa qué incluye y descárgala o compártela.')}
      <table class="cot-tabla"><tbody>
        ${cot.lineas.map((l) => `<tr><td>${IX.esc(l.concepto)}</td><td>${IX.dinero(l.precio)}</td></tr>`).join('')}
        ${cot.extras.map((l) => `<tr><td>${IX.esc(l.concepto)} <span class="chip gris">Adicional</span></td><td>${IX.dinero(l.precio)}</td></tr>`).join('')}
        ${cot.descuento ? `<tr><td style="color:var(--ok)">${IX.esc(cot.descuentoMotivo)}</td><td style="color:var(--ok)">−${IX.dinero(cot.descuento)}</td></tr>` : ''}
        <tr class="tot"><td>Total</td><td>${IX.dinero(cot.total)} MXN</td></tr></tbody></table>
      ${cot.anticipo != null ? `<div class="condiciones" style="margin-top:1rem">
        <div class="cond"><h4>Anticipo (${cot.anticipoPct}%)</h4><b style="font-size:1.3rem">${IX.dinero(cot.anticipo)}</b></div>
        <div class="cond"><h4>Saldo al entregar</h4><b style="font-size:1.3rem">${IX.dinero(cot.saldo)}</b></div>
        <div class="cond"><h4>Estado del pago</h4><b>${IX.esc(S.meta.estadoPago || 'Pendiente de anticipo')}</b></div></div>` : ''}
      <div class="acciones-doc" style="margin-top:1.2rem">
        <button class="btn btn-primario" data-accion="pdf">${IX.icon('download')} Descargar PDF</button>
        <button class="btn btn-sec" data-accion="jpg">${IX.icon('photo')} Descargar JPG</button>
        <button class="btn btn-rosa" data-accion="compartir">${IX.icon('whatsapp')} Compartir por WhatsApp</button>
      </div>
      <p class="small muted" style="margin-top:.6rem" id="notaDoc">El PDF tiene todo el detalle; el JPG es un resumen visual cómodo para el teléfono.</p></section>
      <section class="seccion">${cab('check', 'Lo que incluye', '')}<ul class="lista-check">${cot.incluidos.map((t) => `<li>${IX.esc(t)}</li>`).join('')}</ul>
      ${cot.paquete.id !== 'pro' && cot.noIncluidos.length ? `<p class="etq" style="margin:1rem 0 .3rem">No incluido en tu selección</p><ul class="lista-check lista-x">${cot.noIncluidos.map((t) => `<li>${IX.esc(t)}</li>`).join('')}</ul>` : ''}</section>
      <section class="condiciones">
        <div class="cond"><h4>Tiempo de entrega</h4><p>${IX.esc(c.entrega)}</p><p class="muted" style="margin:0">Se cuenta en días hábiles.</p></div>
        <div class="cond"><h4>Revisiones</h4><ul>${c.revisiones.map((t) => `<li>${IX.esc(t)}</li>`).join('')}</ul></div>
        <div class="cond"><h4>Pago</h4><p>${IX.esc(cot.pagoTexto)}</p><p class="muted" style="margin:0">${IX.esc(c.metodosPago)}</p></div>
        <div class="cond"><h4>No incluido</h4><ul>${c.noIncluido.map((t) => `<li>${IX.esc(t)}</li>`).join('')}</ul></div>
      </section>`;
  }
  const expediente = () => ({
    cliente: S.cliente || { id: '', nombre: S.datos.campos.nombreContacto || 'Cliente', evento: S.datos.campos.tipoEvento || '' },
    datos: S.datos, meta: S.meta, cotizacion: cotizacion()
  });
  let ultimoPDF = null;
  async function antesDeDocumento() {
    if (!S.datos.paquete) { IX.toast('Elige un paquete primero.'); return false; }
    if (S.modo === 'publico' && !String(S.datos.campos.nombreContacto || '').trim()) {
      IX.toast('Escribe tu nombre en «Tus datos» para tu cotización.'); irA(1);
      setTimeout(() => { const e = IX.$('#f_nombreContacto'); if (e) e.focus(); }, 400); return false;
    }
    if (S.modo === 'cliente' && S.sucio) {
      const g = await IX.dialogo({ titulo: 'Tienes cambios sin guardar', html: '<p>Te recomendamos guardar para que tu cotización y tu expediente coincidan.</p>',
        botones: [{ texto: 'Continuar sin guardar', valor: 'no' }, { texto: 'Guardar y continuar', valor: 'si', clase: 'btn-primario' }] });
      if (g === null) return false;
      if (g === 'si' && !(await guardar())) return false;
    }
    return true;
  }
  async function documento(tipo, boton) {
    if (!(await antesDeDocumento())) return;
    const txt = boton.innerHTML; boton.disabled = true; boton.textContent = 'Generando…';
    try {
      const exp = expediente();
      if (tipo === 'pdf') {
        const b = await IX.generarPDF(exp); ultimoPDF = b;
        IX.descargarBlob(b, IX.nombreArchivo(exp, 'pdf'));
        IX.toast('Cotización PDF descargada', 'ok');
        if (S.modo === 'cliente' && !IX.modoDemo) guardarCopia(b);
      } else if (tipo === 'jpg') {
        IX.descargarBlob(await IX.generarJPG(exp), IX.nombreArchivo(exp, 'jpg'));
        IX.toast('Cotización JPG descargada', 'ok');
      } else {
        const b = ultimoPDF || await IX.generarPDF(exp);
        const cot = exp.cotizacion;
        const texto = `Hola, te comparto mi cotización de Invita Xalapa: ${cot.paquete.id === 'cero' ? 'invitación desde cero' : 'paquete ' + cot.paquete.nombre} por ${IX.dinero(cot.total)} MXN.`;
        const r = await IX.compartirWhatsApp(b, IX.nombreArchivo(exp, 'pdf'), texto);
        const nota = IX.$('#notaDoc');
        if (nota) nota.textContent = r === 'menu' ? 'Se abrió el menú para compartir de tu teléfono. Elige WhatsApp y envíala a Invita Xalapa (961 380 5924).'
          : r === 'whatsapp' ? 'Abrimos WhatsApp con Invita Xalapa y descargamos tu PDF: adjúntalo en la conversación antes de enviar.'
            : 'Compartir cancelado.';
      }
    } catch (e) { IX.toast('No se pudo generar el documento. ' + e.message, 'error'); }
    finally { boton.disabled = false; boton.innerHTML = txt; }
  }
  function guardarCopia(blob) {
    const fr = new FileReader();
    fr.onload = () => IX.api('guardarCotizacion', { id: S.id, t: S.t, base64: String(fr.result).split(',')[1] }).catch(() => {});
    fr.readAsDataURL(blob);
  }

  // ---------------------------------------------------------------- eventos
  document.addEventListener('click', async (e) => {
    const t = e.target;
    const ir = t.closest('[data-ir]'); if (ir) { irA(Number(ir.dataset.ir)); return; }
    const pq = t.closest('[data-paquete]'); if (pq) { elegirPaquete(pq.dataset.paquete); return; }
    const ej = t.closest('[data-ejemplos]'); if (ej) { const el = elem(ej.dataset.ejemplos); IX.verEjemplos(el.ejemplos, el.nombre); return; }
    const ver = t.closest('[data-ver]'); if (ver) { IX.verEjemplos(ver.dataset.ver.split(','), ver.dataset.titulo); return; }
    const acc = t.closest('[data-accion]');
    if (acc) {
      const a = acc.dataset.accion;
      if (a === 'guardar') guardar();
      if (a === 'verOtros') { S.verOtros = !S.verOtros; IX.$('#infograma').innerHTML = infograma(); }
      if (a === 'pdf' || a === 'jpg' || a === 'compartir') documento(a, acc);
      if (a === 'sobrePaleta') {
        const p = S.datos.estilo.paleta;
        Object.assign(S.datos.sobre, { exterior: p.secundario, interior: p.fondo, selloColor: p.principal, listonColor: p.acento });
        cambio(); refrescarSobre(true);
      }
      return;
    }
    const amb = t.closest('[data-ambiente]');
    if (amb) {
      const l = S.datos.estilo.ambientes, v = amb.dataset.ambiente, i = l.indexOf(v);
      if (i >= 0) l.splice(i, 1); else l.push(v);
      amb.setAttribute('aria-pressed', i < 0); cambio(); return;
    }
    const pal = t.closest('[data-paleta]');
    if (pal) {
      const id = pal.dataset.paleta;
      if (id === 'personalizada') S.datos.estilo.paleta = Object.assign({}, S.datos.estilo.paleta, { id: 'personalizada', nombre: 'Personalizada' });
      else S.datos.estilo.paleta = Object.assign({}, cat.paletas.find((x) => x.id === id));
      cambio(); pintarPaso(); return;
    }
    const mod = t.closest('[data-modelo]');
    if (mod) { S.datos.sobre = IX.sobreDesdeModelo(S.datos.sobre, mod.dataset.modelo); cambio(); refrescarSobre(true); return; }
    const dec = t.closest('[data-decor]');
    if (dec) {
      const l = S.datos.sobre.decoraciones = S.datos.sobre.decoraciones || [];
      const v = dec.dataset.decor, i = l.indexOf(v);
      if (i >= 0) l.splice(i, 1); else l.push(v);
      dec.setAttribute('aria-pressed', i < 0); cambio(); refrescarSobre(); return;
    }
    const mv = t.closest('[data-mover]');
    if (mv) {
      const l = S.datos.fotos, i = Number(mv.dataset.i), j = i + Number(mv.dataset.mover);
      if (j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]]; S.sucio = true; pintarEstado(); repintarFotos(); return;
    }
    const el = t.closest('[data-eliminar]'); if (el) { eliminar(el.dataset.eliminar, Number(el.dataset.i)); return; }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.campo) {
      S.datos.campos[t.dataset.campo] = t.value;
      if (t.classList.contains('invalido')) { t.classList.remove('invalido'); const s = t.parentElement.querySelector('.msg-error'); if (s) s.textContent = ''; }
      cambio(); return;
    }
    if (t.dataset.estilo) { S.datos.estilo[t.dataset.estilo] = t.value; cambio(); return; }
    if (t.dataset.color || t.dataset.hex) {
      const k = t.dataset.color || t.dataset.hex, v = t.value.trim();
      if (!hexValido(v)) { t.classList.toggle('invalido', !!t.dataset.hex); return; }
      t.classList.remove('invalido');
      S.datos.estilo.paleta = Object.assign({}, S.datos.estilo.paleta, { [k]: v.toUpperCase(), id: 'personalizada', nombre: 'Personalizada' });
      const par = IX.$(t.dataset.color ? `[data-hex="${k}"]` : `[data-color="${k}"]`); if (par) par.value = v.toUpperCase();
      IX.$('#vistaPaleta').innerHTML = IX.vistaPaletaHTML(S.datos.estilo.paleta, S.datos, S.cliente);
      IX.$$('[data-paleta]').forEach((b) => b.classList.toggle('sel', b.dataset.paleta === 'personalizada'));
      cambio(); return;
    }
    if (t.dataset.sobre && t.type !== 'checkbox' && t.tagName !== 'SELECT') {
      const k = t.dataset.sobre;
      if (t.type === 'color') { S.datos.sobre[k] = t.value.toUpperCase(); const h = IX.$(`[data-sobrehex="${k}"]`); if (h) h.value = t.value.toUpperCase(); }
      else S.datos.sobre[k] = t.value;
      cambio(); refrescarSobre(); return;
    }
    if (t.dataset.sobrehex) {
      const k = t.dataset.sobrehex, v = t.value.trim();
      if (!hexValido(v)) { t.classList.add('invalido'); return; }
      t.classList.remove('invalido'); S.datos.sobre[k] = v.toUpperCase();
      const c = IX.$(`input[type=color][data-sobre="${k}"]`); if (c) c.value = v;
      cambio(); refrescarSobre(); return;
    }
    if (t.dataset.rdesc != null) { S.datos.referencias[Number(t.dataset.rdesc)].descripcion = t.value; S.sucio = true; pintarEstado(); }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.elemento) { alternarElemento(t.dataset.elemento, t.checked); return; }
    if (t.dataset.extra) { alternarExtra(t.dataset.extra, t.checked); return; }
    if (t.dataset.sobre && (t.tagName === 'SELECT' || t.type === 'checkbox')) {
      S.datos.sobre[t.dataset.sobre] = t.type === 'checkbox' ? t.checked : t.value;
      cambio(); refrescarSobre(t.dataset.sobre === 'cierre' || t.dataset.sobre === 'liston'); return;
    }
    if (t.dataset.campo && t.dataset.campo === 'tipoEvento') { const ti = IX.$('#f_titulo'); if (ti && !ti.value) ti.placeholder = IX.tituloSugerido(t.value) || ti.placeholder; }
    if (t.dataset.campo) {
      const def = buscarDef(t.dataset.campo);
      if (def) { const m = IX.validarCampo(def, t.value); t.classList.toggle('invalido', !!m); const s = t.parentElement.querySelector('.msg-error'); if (s) s.textContent = m; }
      return;
    }
    if (t.dataset.fcat != null) { S.datos.fotos[Number(t.dataset.fcat)].categoria = t.value; S.sucio = true; pintarEstado(); return; }
    if (t.dataset.rgusto != null) { S.datos.referencias[Number(t.dataset.rgusto)].elemento = t.value; S.sucio = true; pintarEstado(); return; }
    if (t.dataset.subir) { subir(t.files, t.dataset.subir); t.value = ''; return; }
    if (t.dataset.sustituir) { subir(t.files, t.dataset.sustituir, Number(t.dataset.i)); t.value = ''; }
  });

  ['dragover', 'dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => {
    const z = e.target.closest && e.target.closest('[data-zona]'); if (!z) return;
    e.preventDefault();
    z.classList.toggle('arrastre', ev === 'dragover');
    if (ev === 'drop') subir(e.dataTransfer.files, z.dataset.zona);
  }));

  iniciar();
})(window.IX);
