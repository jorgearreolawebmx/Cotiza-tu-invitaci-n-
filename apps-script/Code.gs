/**
 * INVITA XALAPA — Servidor (Google Apps Script)
 * ------------------------------------------------------------
 * Pega este archivo completo en tu proyecto de Apps Script (Code.gs).
 *
 * CONFIGURACIÓN (una sola vez):
 *  1. Cambia los tres valores de CONFIG_INICIAL aquí abajo.
 *  2. Elige la función «configurar» en la barra superior y pulsa «Ejecutar». Acepta los permisos.
 *  3. Implementar → Nueva implementación → Aplicación web
 *       Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 *  4. Copia la URL que termina en /exec y pégala en config/app-config.js (API_URL) en GitHub.
 *
 * Para cambiar tu clave después: cámbiala en CONFIG_INICIAL y vuelve a ejecutar «configurar».
 * No necesitas volver a implementar ni se pierde ningún expediente.
 */
var CONFIG_INICIAL = {
  CLAVE_ADMIN: 'CAMBIA-ESTA-CLAVE',
  URL_CATALOGO: 'https://TU-USUARIO.github.io/TU-REPOSITORIO/config/catalogo.json',
  NOMBRE_CARPETA: 'INVITA XALAPA · Expedientes'
};

var LIMITE_FOTOS = 15;
var LIMITE_REFERENCIAS = 5;
var ESTADOS = ['Nuevo', 'En configuración', 'Cotizado', 'Anticipo recibido', 'En producción', 'En revisión', 'Entregado', 'Cancelado'];
var ESTADOS_PAGO = ['Pendiente de anticipo', 'Anticipo recibido', 'Pendiente de liquidación', 'Pagado', 'Cancelado'];

// ============================================================ configuración
function configurar() {
  var props = PropertiesService.getScriptProperties();
  if (!CONFIG_INICIAL.CLAVE_ADMIN || CONFIG_INICIAL.CLAVE_ADMIN === 'CAMBIA-ESTA-CLAVE' || CONFIG_INICIAL.CLAVE_ADMIN.length < 6) {
    throw new Error('Escribe tu propia CLAVE_ADMIN (mínimo 6 caracteres) en CONFIG_INICIAL antes de ejecutar configurar().');
  }
  props.setProperty('CLAVE_ADMIN', CONFIG_INICIAL.CLAVE_ADMIN);
  props.setProperty('URL_CATALOGO', CONFIG_INICIAL.URL_CATALOGO);

  var raiz = null, id = props.getProperty('CARPETA_RAIZ');
  if (id) { try { raiz = DriveApp.getFolderById(id); if (raiz.isTrashed()) raiz = null; } catch (e) { raiz = null; } }
  if (!raiz) { raiz = DriveApp.createFolder(CONFIG_INICIAL.NOMBRE_CARPETA); props.setProperty('CARPETA_RAIZ', raiz.getId()); }
  if (!props.getProperty('INDICE_ID')) {
    var f = raiz.createFile('indice.json', JSON.stringify({ clientes: {} }), 'application/json');
    props.setProperty('INDICE_ID', f.getId());
  }
  var msg = 'Carpeta lista: ' + raiz.getUrl();
  try { CacheService.getScriptCache().remove('catalogo'); var c = obtenerCatalogo_(); msg += '\nCatálogo leído: ' + c.paquetes.length + ' paquetes.'; }
  catch (e) { msg += '\nAVISO: ' + e.message + ' (Puedes continuar; revisa URL_CATALOGO cuando la página ya esté publicada en GitHub Pages).'; }
  Logger.log(msg);
  return msg;
}

// ============================================================ entrada web
function doGet() {
  return salida_({ ok: true, servicio: 'Invita Xalapa', configurado: !!PropertiesService.getScriptProperties().getProperty('CARPETA_RAIZ') });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) throw publico_('Solicitud vacía.');
    var p = JSON.parse(e.postData.contents);
    var r = rutear_(p.accion, p);
    r.ok = true;
    return salida_(r);
  } catch (err) {
    var m = err && err.publico ? err.message : 'Ocurrió un problema en el servidor. Inténtalo de nuevo en un momento.';
    if (!(err && err.publico)) console.error(err && err.stack || err);
    return salida_({ ok: false, error: m });
  }
}

function rutear_(accion, p) {
  if (!PropertiesService.getScriptProperties().getProperty('CARPETA_RAIZ')) throw publico_('El sistema aún no está configurado: ejecuta configurar() en Apps Script.');
  switch (accion) {
    case 'obtener': return obtener_(p);
    case 'guardar': return guardar_(p);
    case 'subirArchivo': return subirArchivo_(p);
    case 'eliminarArchivo': return eliminarArchivo_(p);
    case 'guardarCotizacion': return guardarCotizacion_(p);
    case 'login': admin_(p); return {};
    case 'crear': admin_(p); return crear_(p);
    case 'listar': admin_(p); return listar_();
    case 'detalle': admin_(p); return detalle_(p);
    case 'version': admin_(p); return version_(p);
    case 'actualizarMeta': admin_(p); return actualizarMeta_(p);
  }
  throw publico_('Acción no reconocida.');
}

// ============================================================ cliente
function obtener_(p) {
  var x = expedienteCliente_(p);
  return publicoExp_(x.exp);
}

function guardar_(p) {
  var lock = bloquear_();
  try {
    var x = expedienteCliente_(p), exp = x.exp, cat = obtenerCatalogo_();
    var d = p.datos || {};
    if (JSON.stringify(d).length > 900000) throw publico_('La información es demasiado grande para guardarse.');
    var limpio = limpiarDatos_(d, exp.datos, cat);
    exp.datos = limpio;
    exp.meta.version = (exp.meta.version || 0) + 1;
    exp.meta.actualizado = new Date().toISOString();
    if (exp.meta.estado === 'Nuevo') exp.meta.estado = 'En configuración';
    exp.cotizacion = ixCalcularCotizacion(exp.datos, cat, exp.meta);

    var carpeta = DriveApp.getFolderById(exp.carpetaId);
    var vers = subcarpeta_(carpeta, 'historial-versiones');
    var nombre = 'v' + ('000' + exp.meta.version).slice(-4) + '.json';
    var vf = vers.createFile(nombre, JSON.stringify({ n: exp.meta.version, fecha: exp.meta.actualizado, datos: sinThumbs_(exp.datos), total: exp.cotizacion.total }), 'application/json');
    exp.historial = exp.historial || [];
    exp.historial.push({ n: exp.meta.version, fecha: exp.meta.actualizado, total: exp.cotizacion.total, fileId: vf.getId() });
    escribirExp_(x.file, exp);
    actualizarIndice_(exp);
    return { version: exp.meta.version, actualizado: exp.meta.actualizado, cotizacion: exp.cotizacion };
  } finally { lock.releaseLock(); }
}

function subirArchivo_(p) {
  var tipo = p.tipo === 'referencia' ? 'referencia' : 'foto';
  var k = tipo === 'foto' ? 'fotos' : 'referencias';
  var lim = tipo === 'foto' ? LIMITE_FOTOS : LIMITE_REFERENCIAS;
  if (!/^image\/(jpeg|png|webp|gif|heic|heif)$/i.test(p.mime || '')) throw publico_('Solo se aceptan imágenes.');
  var bytes = Utilities.base64Decode(String(p.base64 || ''));
  if (!bytes.length) throw publico_('La imagen llegó vacía.');
  if (bytes.length > 15 * 1024 * 1024) throw publico_('La imagen es demasiado grande (máximo 15 MB).');
  var thumb = String(p.thumb || '');
  if (thumb.length > 120000 || (thumb && thumb.indexOf('data:image/') !== 0)) thumb = '';
  var lock = bloquear_();
  try {
    var x = expedienteCliente_(p), exp = x.exp;
    exp.datos[k] = exp.datos[k] || [];
    if (exp.datos[k].length >= lim) throw publico_(tipo === 'foto' ? 'Ya tienes 15 fotografías. Elimina o sustituye una para subir otra.' : 'Ya tienes 5 referencias. Elimina o sustituye una para subir otra.');
    var carpeta = subcarpeta_(DriveApp.getFolderById(exp.carpetaId), tipo === 'foto' ? 'fotos-invitacion' : 'imagenes-referencia');
    var nombre = String(p.nombre || 'imagen').replace(/[\\\/:*?"<>|]+/g, '_').slice(0, 120);
    var f = carpeta.createFile(Utilities.newBlob(bytes, p.mime, nombre));
    var a = { fileId: f.getId(), nombre: nombre, thumb: thumb, url: f.getUrl(), subido: new Date().toISOString() };
    exp.datos[k].push(a);
    escribirExp_(x.file, exp);
    return { archivo: a };
  } finally { lock.releaseLock(); }
}

function eliminarArchivo_(p) {
  var k = p.tipo === 'referencia' ? 'referencias' : 'fotos';
  var lock = bloquear_();
  try {
    var x = expedienteCliente_(p), exp = x.exp, lista = exp.datos[k] || [];
    var i = -1;
    for (var j = 0; j < lista.length; j++) if (lista[j].fileId === p.fileId) i = j;
    if (i < 0) return {};
    try { DriveApp.getFileById(p.fileId).setTrashed(true); } catch (e) { /* ya no existía */ }
    lista.splice(i, 1);
    escribirExp_(x.file, exp);
    return {};
  } finally { lock.releaseLock(); }
}

function guardarCotizacion_(p) {
  var x = expedienteCliente_(p), exp = x.exp;
  var bytes = Utilities.base64Decode(String(p.base64 || ''));
  if (!bytes.length || bytes.length > 12 * 1024 * 1024) throw publico_('Archivo no válido.');
  var c = subcarpeta_(DriveApp.getFolderById(exp.carpetaId), 'cotizaciones');
  var nombre = 'cotizacion-v' + (exp.meta.version || 0) + '-' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmm') + '.pdf';
  var f = c.createFile(Utilities.newBlob(bytes, 'application/pdf', nombre));
  return { url: f.getUrl() };
}

// ============================================================ administración
function crear_(p) {
  var nombre = String(p.nombre || '').trim().slice(0, 120);
  if (!nombre) throw publico_('Escribe el nombre del cliente.');
  var cat = obtenerCatalogo_();
  var paq = valido_(p.paquete, cat.paquetes.map(function (x) { return x.id; })) ? p.paquete : '';
  var lock = bloquear_();
  try {
    var id = 'IX' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMM') + aleatorio_(4).toUpperCase();
    var token = aleatorio_(24);
    var raiz = DriveApp.getFolderById(prop_('CARPETA_RAIZ'));
    var carpeta = raiz.createFolder(id + ' · ' + nombre);
    var ahora = new Date().toISOString();
    var exp = {
      id: id, token: token, nombre: nombre, evento: String(p.evento || '').slice(0, 60), telefono: String(p.telefono || '').replace(/\D/g, '').slice(0, 15),
      paqueteSugerido: paq, carpetaId: carpeta.getId(),
      datos: { paquete: paq, extras: [], elementosCero: [], campos: {}, fotos: [], referencias: [] },
      meta: { estado: 'Nuevo', estadoPago: '', creado: ahora, actualizado: ahora, version: 0, descuento: null, notas: '', fechaEntrega: '' },
      cotizacion: null, historial: []
    };
    if (paq) exp.cotizacion = ixCalcularCotizacion(exp.datos, cat, exp.meta);
    var f = carpeta.createFile('expediente.json', JSON.stringify(exp), 'application/json');
    exp.expedienteId = f.getId();
    escribirExp_(f, exp);
    actualizarIndice_(exp);
    return { id: id, t: token };
  } finally { lock.releaseLock(); }
}

function listar_() {
  var idx = leerIndice_(), l = [];
  for (var k in idx.clientes) l.push(idx.clientes[k]);
  l.sort(function (a, b) { return String(b.actualizado || '').localeCompare(String(a.actualizado || '')); });
  return { clientes: l };
}

function detalle_(p) {
  var x = expedientePorId_(p.id), exp = x.exp;
  var r = publicoExp_(exp);
  r.t = exp.token; r.telefono = exp.telefono; r.metaCompleta = exp.meta;
  r.carpetaUrl = DriveApp.getFolderById(exp.carpetaId).getUrl();
  r.versiones = (exp.historial || []).map(function (v) { return { n: v.n, fecha: v.fecha, total: v.total }; });
  return r;
}

function version_(p) {
  var exp = expedientePorId_(p.id).exp, n = Number(p.n), v = null;
  (exp.historial || []).forEach(function (h) { if (h.n === n) v = h; });
  if (!v) throw publico_('No se encontró esa versión.');
  return { version: JSON.parse(DriveApp.getFileById(v.fileId).getBlob().getDataAsString('UTF-8')) };
}

function actualizarMeta_(p) {
  var lock = bloquear_();
  try {
    var x = expedientePorId_(p.id), exp = x.exp, m = exp.meta;
    if ('estado' in p && valido_(p.estado, ESTADOS)) m.estado = p.estado;
    if ('estadoPago' in p && valido_(p.estadoPago, ESTADOS_PAGO)) m.estadoPago = p.estadoPago;
    if ('fechaEntrega' in p) m.fechaEntrega = /^\d{4}-\d{2}-\d{2}$/.test(p.fechaEntrega || '') ? p.fechaEntrega : '';
    if ('notas' in p) m.notas = String(p.notas || '').slice(0, 5000);
    if ('descuento' in p) {
      var monto = p.descuento ? Math.round(Number(p.descuento.monto)) : 0;
      m.descuento = monto > 0 ? { monto: monto, motivo: String(p.descuento.motivo || 'Descuento autorizado').slice(0, 80) } : null;
    }
    exp.cotizacion = exp.datos.paquete ? ixCalcularCotizacion(exp.datos, obtenerCatalogo_(), m) : null;
    escribirExp_(x.file, exp);
    actualizarIndice_(exp);
    return { meta: m, cotizacion: exp.cotizacion };
  } finally { lock.releaseLock(); }
}

// ============================================================ auxiliares
function publico_(msg) { var e = new Error(msg); e.publico = true; return e; }
function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function bloquear_() { var l = LockService.getScriptLock(); if (!l.tryLock(25000)) throw publico_('El sistema está ocupado. Inténtalo de nuevo en unos segundos.'); return l; }
function valido_(v, lista) { return lista.indexOf(v) >= 0; }
function aleatorio_(n) {
  var abc = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
  var u = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  for (var i = 0; i < n; i++) s += abc[parseInt(u.substr((i * 2) % 60, 2), 16) % abc.length];
  return s;
}

function admin_(p) {
  var clave = prop_('CLAVE_ADMIN');
  if (!clave || String(p.clave || '') !== clave) { Utilities.sleep(800); throw publico_('Clave incorrecta.'); }
}

function leerIndice_() {
  var f = DriveApp.getFileById(prop_('INDICE_ID'));
  try { return JSON.parse(f.getBlob().getDataAsString('UTF-8')) || { clientes: {} }; } catch (e) { return { clientes: {} }; }
}
function actualizarIndice_(exp) {
  var idx = leerIndice_();
  idx.clientes[exp.id] = {
    id: exp.id, nombre: exp.nombre, evento: exp.evento, paquete: exp.datos.paquete || exp.paqueteSugerido || '', estado: exp.meta.estado,
    estadoPago: exp.meta.estadoPago || '', actualizado: exp.meta.actualizado, creado: exp.meta.creado, version: exp.meta.version,
    total: exp.cotizacion ? exp.cotizacion.total : 0, carpetaId: exp.carpetaId, expedienteId: exp.expedienteId
  };
  DriveApp.getFileById(prop_('INDICE_ID')).setContent(JSON.stringify(idx));
}

function expedientePorId_(id) {
  var idx = leerIndice_(), r = idx.clientes[String(id || '')];
  if (!r) throw publico_('Este enlace no es válido o ya no está activo.');
  var f = DriveApp.getFileById(r.expedienteId);
  return { file: f, exp: JSON.parse(f.getBlob().getDataAsString('UTF-8')) };
}
function expedienteCliente_(p) {
  var x = expedientePorId_(p.id);
  if (!p.t || x.exp.token !== String(p.t)) throw publico_('Este enlace no es válido o ya no está activo.');
  return x;
}
function escribirExp_(file, exp) { file.setContent(JSON.stringify(exp)); }

function publicoExp_(exp) {
  return {
    cliente: { id: exp.id, nombre: exp.nombre, evento: exp.evento, paqueteSugerido: exp.paqueteSugerido },
    datos: exp.datos,
    meta: { estado: exp.meta.estado, estadoPago: exp.meta.estadoPago || '', fechaEntrega: exp.meta.fechaEntrega || '', actualizado: exp.meta.actualizado, version: exp.meta.version, descuento: exp.meta.descuento || null },
    cotizacion: exp.cotizacion
  };
}

function subcarpeta_(padre, nombre) {
  var it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}

function sinThumbs_(d) {
  var c = JSON.parse(JSON.stringify(d));
  (c.fotos || []).forEach(function (f) { delete f.thumb; });
  (c.referencias || []).forEach(function (f) { delete f.thumb; });
  return c;
}

// Acepta solo lo que el cliente puede cambiar. Las fotos solo cambian de orden, categoría y descripción.
function limpiarDatos_(d, anterior, cat) {
  var idsPaq = cat.paquetes.map(function (x) { return x.id; });
  var idsEl = cat.elementos.map(function (x) { return x.id; });
  var idsEx = cat.extras.map(function (x) { return x.id; });
  var texto = function (v, n) { return v == null ? '' : String(v).slice(0, n || 2000); };
  var campos = {};
  var dc = d.campos || {};
  Object.keys(dc).slice(0, 80).forEach(function (k) { if (/^[a-zA-Z0-9]{1,40}$/.test(k)) campos[k] = texto(dc[k]); });
  var out = {
    paquete: valido_(d.paquete, idsPaq) ? d.paquete : '',
    elementosCero: (d.elementosCero || []).filter(function (x) { return valido_(x, idsEl); }),
    ceroPersonalizado: !!d.ceroPersonalizado,
    extras: (d.extras || []).filter(function (x) { return valido_(x, idsEx); }),
    campos: campos,
    estilo: {
      ambientes: (d.estilo && d.estilo.ambientes || []).slice(0, 12).map(function (x) { return texto(x, 40); }),
      notas: texto(d.estilo && d.estilo.notas, 3000),
      paleta: {}
    },
    sobre: {},
    fotos: [], referencias: []
  };
  var pal = (d.estilo && d.estilo.paleta) || {};
  ['id', 'nombre', 'principal', 'secundario', 'fondo', 'acento', 'texto'].forEach(function (k) { out.estilo.paleta[k] = texto(pal[k], 40); });
  var s = d.sobre || {};
  ['modelo', 'exterior', 'interior', 'textura', 'apertura', 'cierre', 'selloEstilo', 'selloColor', 'listonColor'].forEach(function (k) { out.sobre[k] = texto(s[k], 40); });
  out.sobre.iniciales = texto(s.iniciales, 5);
  out.sobre.adicionales = texto(s.adicionales, 2000);
  out.sobre.liston = !!s.liston;
  out.sobre.decoraciones = (s.decoraciones || []).slice(0, 8).map(function (x) { return texto(x, 20); });
  ['fotos', 'referencias'].forEach(function (k) {
    var actuales = (anterior && anterior[k]) || [], porId = {};
    actuales.forEach(function (f) { porId[f.fileId] = f; });
    var vistos = {};
    (d[k] || []).forEach(function (f) {
      var a = f && porId[f.fileId];
      if (!a || vistos[f.fileId]) return;
      vistos[f.fileId] = true;
      var n = JSON.parse(JSON.stringify(a));
      if (k === 'fotos') n.categoria = texto(f.categoria, 40);
      else { n.descripcion = texto(f.descripcion, 1000); n.elemento = texto(f.elemento, 40); }
      out[k].push(n);
    });
    actuales.forEach(function (f) { if (!vistos[f.fileId]) out[k].push(f); });
  });
  return out;
}

// Catálogo de precios: se lee de GitHub Pages (config/catalogo.json) y se guarda una copia de respaldo en Drive.
function obtenerCatalogo_() {
  var cache = CacheService.getScriptCache(), c = cache.get('catalogo');
  if (c) return JSON.parse(c);
  var url = prop_('URL_CATALOGO'), txt = null;
  try {
    var r = UrlFetchApp.fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + Date.now(), { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() === 200) { var j = JSON.parse(r.getContentText('UTF-8')); if (j && j.paquetes && j.elementos) txt = JSON.stringify(j); }
  } catch (e) { txt = null; }
  var raiz = DriveApp.getFolderById(prop_('CARPETA_RAIZ'));
  var it = raiz.getFilesByName('catalogo-respaldo.json');
  if (txt) {
    try { cache.put('catalogo', txt, 600); } catch (e) { /* catálogo grande: sin caché */ }
    if (it.hasNext()) it.next().setContent(txt); else raiz.createFile('catalogo-respaldo.json', txt, 'application/json');
    return JSON.parse(txt);
  }
  if (it.hasNext()) return JSON.parse(it.next().getBlob().getDataAsString('UTF-8'));
  throw publico_('No se pudo leer el catálogo de precios. Revisa URL_CATALOGO en Apps Script.');
}

// ============================================================ cálculo de la cotización
// (copia exacta de js/precios.js de la página)
function ixElementosActivos(datos, catalogo) {
  var paq = null;
  for (var i = 0; i < catalogo.paquetes.length; i++) if (catalogo.paquetes[i].id === datos.paquete) paq = catalogo.paquetes[i];
  if (!paq) return [];
  if (paq.id === 'cero') {
    var sel = (datos.elementosCero || []).slice();
    catalogo.elementos.forEach(function (e) { if (e.obligatorio && sel.indexOf(e.id) < 0) sel.push(e.id); });
    return catalogo.elementos.filter(function (e) { return sel.indexOf(e.id) >= 0; }).map(function (e) { return e.id; });
  }
  return paq.incluye.slice();
}

function ixCalcularCotizacion(datos, catalogo, meta) {
  datos = datos || {}; meta = meta || {};
  var r = { paquete: null, lineas: [], extras: [], subtotalInvitacion: 0, subtotalExtras: 0, descuento: 0,
    descuentoMotivo: '', total: 0, anticipoPct: null, anticipo: null, saldo: null, pagoTexto: '', incluidos: [], noIncluidos: [] };
  var paq = null;
  catalogo.paquetes.forEach(function (p) { if (p.id === datos.paquete) paq = p; });
  if (!paq) return r;
  r.paquete = { id: paq.id, nombre: paq.nombre };
  var activos = ixElementosActivos(datos, catalogo);
  var porId = {};
  catalogo.elementos.forEach(function (e) { porId[e.id] = e; });
  r.incluidos = activos.map(function (id) { return porId[id] ? porId[id].nombre : id; });
  r.noIncluidos = catalogo.elementos.filter(function (e) { return activos.indexOf(e.id) < 0; }).map(function (e) { return e.nombre; });

  if (paq.id === 'cero') {
    activos.forEach(function (id) {
      var e = porId[id];
      if (e) { r.lineas.push({ id: id, concepto: e.nombre, precio: Number(e.precio) || 0 }); r.subtotalInvitacion += Number(e.precio) || 0; }
    });
  } else {
    r.lineas.push({ id: paq.id, concepto: 'Paquete ' + paq.nombre, precio: Number(paq.precio) || 0 });
    r.subtotalInvitacion = Number(paq.precio) || 0;
  }

  var usadoGrupo = {};
  (datos.extras || []).forEach(function (id) {
    catalogo.extras.forEach(function (x) {
      if (x.id !== id) return;
      if (x.grupo) { if (usadoGrupo[x.grupo]) return; usadoGrupo[x.grupo] = true; }
      r.extras.push({ id: x.id, concepto: x.nombre, precio: Number(x.precio) || 0 });
      r.subtotalExtras += Number(x.precio) || 0;
    });
  });

  var bruto = r.subtotalInvitacion + r.subtotalExtras;
  var d = meta.descuento && Number(meta.descuento.monto) > 0 ? Math.min(Number(meta.descuento.monto), bruto) : 0;
  r.descuento = Math.round(d);
  r.descuentoMotivo = d ? String(meta.descuento.motivo || 'Descuento autorizado') : '';
  r.total = bruto - r.descuento;

  var pago = (catalogo.condiciones && catalogo.condiciones.pago && catalogo.condiciones.pago[paq.id]) || {};
  r.pagoTexto = pago.texto || '';
  if (pago.anticipoPct) {
    r.anticipoPct = Number(pago.anticipoPct);
    r.anticipo = Math.ceil(r.total * r.anticipoPct / 100);
    r.saldo = r.total - r.anticipo;
  }
  return r;
}

