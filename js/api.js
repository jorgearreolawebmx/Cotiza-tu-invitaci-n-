// Comunicación con Google Apps Script.
// Si config/app-config.js no tiene API_URL, se usa un "modo demostración" que guarda todo en este navegador.
window.IX = window.IX || {};
(function (IX) {
  const URL_API = (window.IX_CONFIG && window.IX_CONFIG.API_URL || '').trim();
  IX.modoDemo = !URL_API;

  IX.api = async function (accion, datos) {
    if (IX.modoDemo) return demo(accion, Object.assign({}, datos || {}));
    let r;
    try {
      // text/plain evita la verificación previa (CORS) que Apps Script no admite.
      r = await fetch(URL_API, {
        method: 'POST', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ accion }, datos || {}))
      });
    } catch (e) {
      throw new Error('Sin conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
    }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('El servidor respondió algo inesperado. Inténtalo de nuevo.'); }
    if (!j || !j.ok) throw new Error((j && j.error) || 'No se pudo completar la operación.');
    return j;
  };

  // ------------------------------------------------------------------
  // Modo demostración (sin Apps Script). Imita las mismas respuestas.
  // ------------------------------------------------------------------
  const CLAVE_DB = 'ix_demo_db_v1';
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE_DB)) || { clientes: {} }; } catch (e) { return { clientes: {} }; } };
  const escribir = (db) => {
    try { localStorage.setItem(CLAVE_DB, JSON.stringify(db)); } catch (e) {
      throw new Error('El navegador no tiene espacio para guardar más (modo demostración).');
    }
  };
  const aleatorio = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const sinThumbs = (d) => { const c = IX.clone(d); (c.fotos || []).forEach((f) => delete f.thumb); (c.referencias || []).forEach((f) => delete f.thumb); return c; };
  const resumenCliente = (c) => ({ id: c.id, nombre: c.nombre, evento: c.evento, paquete: (c.datos && c.datos.paquete) || c.paqueteSugerido,
    estado: c.meta.estado, actualizado: c.meta.actualizado, creado: c.meta.creado, version: c.meta.version, total: c.cotizacion ? c.cotizacion.total : 0 });
  const publico = (c) => ({ cliente: { id: c.id, nombre: c.nombre, evento: c.evento, paqueteSugerido: c.paqueteSugerido },
    datos: c.datos, meta: { estado: c.meta.estado, estadoPago: c.meta.estadoPago || '', fechaEntrega: c.meta.fechaEntrega || '', actualizado: c.meta.actualizado, version: c.meta.version, descuento: c.meta.descuento || null }, cotizacion: c.cotizacion });

  async function demo(accion, p) {
    await new Promise((r) => setTimeout(r, 250));
    const db = leer();
    const cat = await IX.cargarCatalogo();
    const cli = () => {
      const c = db.clientes[p.id];
      if (!c || c.token !== p.t) throw new Error('Este enlace no es válido o ya no está activo.');
      return c;
    };
    const admin = () => { if (p.clave !== 'demo') throw new Error('Clave incorrecta. En modo demostración la clave es: demo'); };
    const ok = (o) => Object.assign({ ok: true, demo: true }, o || {});
    switch (accion) {
      case 'obtener': return ok(publico(cli()));
      case 'guardar': {
        const c = cli();
        const d = p.datos || {};
        // las fotos las controla el servidor: solo se aceptan orden, categoría y descripciones
        ['fotos', 'referencias'].forEach((k) => {
          const actuales = c.datos[k] || [];
          const porId = {}; actuales.forEach((f) => { porId[f.fileId] = f; });
          c.datos[k] = (d[k] || []).filter((f) => porId[f.fileId]).map((f) => Object.assign({}, porId[f.fileId], {
            categoria: f.categoria, descripcion: f.descripcion, elemento: f.elemento }));
          actuales.forEach((f) => { if (!c.datos[k].some((x) => x.fileId === f.fileId)) c.datos[k].push(f); });
        });
        const fotos = c.datos.fotos, refs = c.datos.referencias;
        c.datos = Object.assign({}, d, { fotos, referencias: refs });
        c.meta.version = (c.meta.version || 0) + 1;
        c.meta.actualizado = new Date().toISOString();
        if (c.meta.estado === 'Nuevo') c.meta.estado = 'En configuración';
        c.cotizacion = window.ixCalcularCotizacion(c.datos, cat, c.meta);
        c.versiones.push({ n: c.meta.version, fecha: c.meta.actualizado, datos: sinThumbs(c.datos), total: c.cotizacion.total });
        escribir(db);
        return ok({ version: c.meta.version, actualizado: c.meta.actualizado, cotizacion: c.cotizacion });
      }
      case 'subirArchivo': {
        const c = cli();
        const k = p.tipo === 'referencia' ? 'referencias' : 'fotos';
        const lim = k === 'fotos' ? 15 : 5;
        c.datos[k] = c.datos[k] || [];
        if (c.datos[k].length >= lim) throw new Error(k === 'fotos' ? 'Ya tienes 15 fotografías. Elimina una para subir otra.' : 'Ya tienes 5 referencias. Elimina una para subir otra.');
        const a = { fileId: 'demo-' + aleatorio(8), nombre: p.nombre, thumb: p.thumb, subido: new Date().toISOString(), url: '' };
        c.datos[k].push(a);
        escribir(db);
        return ok({ archivo: a });
      }
      case 'eliminarArchivo': {
        const c = cli();
        const k = p.tipo === 'referencia' ? 'referencias' : 'fotos';
        c.datos[k] = (c.datos[k] || []).filter((f) => f.fileId !== p.fileId);
        escribir(db);
        return ok();
      }
      case 'guardarCotizacion': cli(); return ok({ url: '' });
      case 'login': admin(); return ok();
      case 'crear': {
        admin();
        if (!p.nombre) throw new Error('Escribe el nombre del cliente.');
        const id = 'IX' + Date.now().toString(36).toUpperCase().slice(-5) + aleatorio(2).toUpperCase();
        const ahora = new Date().toISOString();
        db.clientes[id] = { id, token: aleatorio(20), nombre: p.nombre, evento: p.evento || '', telefono: p.telefono || '', paqueteSugerido: p.paquete || '',
          datos: { paquete: p.paquete || '', extras: [], elementosCero: [], campos: {}, fotos: [], referencias: [] },
          meta: { estado: 'Nuevo', creado: ahora, actualizado: ahora, version: 0, descuento: null, notas: '', fechaEntrega: '' },
          cotizacion: null, versiones: [] };
        if (p.paquete) db.clientes[id].cotizacion = window.ixCalcularCotizacion(db.clientes[id].datos, cat, db.clientes[id].meta);
        escribir(db);
        return ok({ id, t: db.clientes[id].token, cliente: resumenCliente(db.clientes[id]) });
      }
      case 'listar': admin(); return ok({ clientes: Object.values(db.clientes).map(resumenCliente).sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || '')) });
      case 'detalle': {
        admin();
        const c = db.clientes[p.id]; if (!c) throw new Error('No se encontró el cliente.');
        return ok(Object.assign(publico(c), { t: c.token, telefono: c.telefono, metaCompleta: c.meta, carpetaUrl: '',
          versiones: c.versiones.map((v) => ({ n: v.n, fecha: v.fecha, total: v.total })) }));
      }
      case 'version': {
        admin();
        const c = db.clientes[p.id]; if (!c) throw new Error('No se encontró el cliente.');
        const v = c.versiones.find((x) => x.n === Number(p.n)); if (!v) throw new Error('No se encontró esa versión.');
        return ok({ version: v });
      }
      case 'actualizarMeta': {
        admin();
        const c = db.clientes[p.id]; if (!c) throw new Error('No se encontró el cliente.');
        ['estado', 'estadoPago', 'notas', 'fechaEntrega', 'descuento'].forEach((k) => { if (k in p) c.meta[k] = p[k]; });
        c.cotizacion = window.ixCalcularCotizacion(c.datos, cat, c.meta);
        escribir(db);
        return ok({ meta: c.meta, cotizacion: c.cotizacion });
      }
      default: throw new Error('Acción desconocida');
    }
  }
})(window.IX);
