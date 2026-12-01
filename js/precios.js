// Cálculo de la cotización. Este mismo archivo se copia dentro de Apps Script
// (apps-script/Code.gs) para que el total lo confirme el servidor y el cliente no pueda alterar precios.
/* eslint-disable no-var */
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

if (typeof window !== 'undefined') { window.ixCalcularCotizacion = ixCalcularCotizacion; window.ixElementosActivos = ixElementosActivos; }
