// Cotización descargable: PDF completo (tamaño carta) y JPG de resumen visual.
// Se dibuja en el navegador, sin librerías externas.
window.IX = window.IX || {};
(function (IX) {
  const C = { ciruela: '#5E1A4E', rosa: '#DD4A7E', tinta: '#2E1A28', gris: '#776A72', linea: '#E7D9CB', crema: '#FAF6F2', rosaSuave: '#FBEAF1' };
  const SERIF = "'Cormorant Garamond', Georgia, serif";
  const SANS = "'Nunito Sans', Arial, sans-serif";
  const SCRIPT = "'Parisienne', cursive";

  let logoImg = null;
  const cargarLogo = () => logoImg ? Promise.resolve(logoImg) : new Promise((ok) => {
    const i = new Image(); i.onload = () => { logoImg = i; ok(i); }; i.onerror = () => ok(null); i.src = 'assets/logo.png';
  });
  const fuentes = async () => {
    try {
      await Promise.all([`600 30px ${SERIF}`, `400 16px ${SANS}`, `700 16px ${SANS}`, `400 30px ${SCRIPT}`].map((f) => document.fonts.load(f)));
    } catch (e) { /* si no cargan, se usa la tipografía del sistema */ }
  };

  const envolver = (ctx, texto, ancho) => {
    const out = [];
    String(texto || '').split('\n').forEach((parrafo) => {
      let linea = '';
      parrafo.split(/\s+/).forEach((p) => {
        const prueba = linea ? linea + ' ' + p : p;
        if (ctx.measureText(prueba).width > ancho && linea) { out.push(linea); linea = p; } else linea = prueba;
      });
      out.push(linea);
    });
    return out;
  };

  // Construye los datos que se imprimen, a partir del expediente.
  IX.datosDocumento = (exp) => {
    const cat = IX.catalogo;
    const cot = exp.cotizacion || ixCalcularCotizacion(exp.datos, cat, exp.meta || {});
    const camp = (exp.datos && exp.datos.campos) || {};
    const emision = new Date();
    const vig = new Date(emision.getTime() + (cat.condiciones.vigenciaDias || 15) * 864e5);
    return {
      folio: (exp.cliente && exp.cliente.id) ? exp.cliente.id + (exp.meta && exp.meta.version ? '-v' + exp.meta.version : '') : 'Sin folio',
      cliente: (exp.cliente && exp.cliente.nombre) || camp.nombreContacto || 'Cliente',
      evento: (exp.cliente && exp.cliente.evento) || camp.tipoEvento || '',
      fechaEvento: camp.fecha ? IX.fechaEvento(camp.fecha) : 'Por confirmar',
      cot, emision, vigencia: vig,
      estadoPago: (exp.meta && exp.meta.estadoPago) || (cot.anticipo ? 'Pendiente de anticipo' : 'Pendiente'),
      fechaEntrega: (exp.meta && exp.meta.fechaEntrega) ? IX.fechaEvento(exp.meta.fechaEntrega) : ''
    };
  };

  // ---------------- PDF (páginas tamaño carta) ----------------
  async function paginasCotizacion(exp) {
    await fuentes(); const logo = await cargarLogo();
    const d = IX.datosDocumento(exp), cat = IX.catalogo, cot = d.cot;
    const K = 2, W = 816, H = 1056, M = 56;
    const paginas = [];
    let ctx, y;
    const nueva = () => {
      const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K;
      ctx = cv.getContext('2d'); ctx.scale(K, K);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.ciruela; ctx.fillRect(0, 0, W, 6);
      paginas.push(cv); y = M;
      if (paginas.length > 1) { ctx.font = `600 14px ${SANS}`; ctx.fillStyle = C.gris; ctx.fillText('Cotización ' + d.folio + ' · continuación', M, y); y += 28; }
    };
    const espacio = (h) => { if (y + h > H - 70) nueva(); };
    const titulo = (t) => { espacio(84); ctx.font = `600 22px ${SERIF}`; ctx.fillStyle = C.ciruela; ctx.fillText(t, M, y + 18); y += 30; ctx.fillStyle = C.rosa; ctx.fillRect(M, y, 40, 2); y += 14; };
    const parrafo = (t, opt) => {
      opt = opt || {}; ctx.font = `${opt.peso || 400} ${opt.tam || 12.5}px ${SANS}`;
      const lineas = envolver(ctx, t, opt.ancho || (W - 2 * M - (opt.sangria || 0)));
      lineas.forEach((l) => { espacio(18); ctx.fillStyle = opt.color || C.tinta; ctx.fillText(l, M + (opt.sangria || 0), y + 13); y += opt.alto || 18; });
    };
    const vineta = (t, simbolo) => {
      ctx.font = `400 12.5px ${SANS}`;
      const lineas = envolver(ctx, t, W - 2 * M - 22);
      lineas.forEach((l, i) => { espacio(18); if (i === 0) { ctx.fillStyle = C.rosa; ctx.font = `700 12.5px ${SANS}`; ctx.fillText(simbolo || '•', M + 4, y + 13); ctx.font = `400 12.5px ${SANS}`; } ctx.fillStyle = C.tinta; ctx.fillText(l, M + 22, y + 13); y += 18; });
    };

    nueva();
    // Encabezado
    if (logo) { const h = 86, w = logo.width * h / logo.height; ctx.drawImage(logo, M - 6, y - 10, w, h); }
    ctx.textAlign = 'right';
    ctx.font = `600 34px ${SERIF}`; ctx.fillStyle = C.ciruela; ctx.fillText('Cotización', W - M, y + 26);
    ctx.font = `400 12px ${SANS}`; ctx.fillStyle = C.gris;
    ctx.fillText('Folio: ' + d.folio, W - M, y + 48);
    ctx.fillText('Fecha de emisión: ' + IX.fechaLarga(d.emision), W - M, y + 64);
    ctx.fillText('Válida hasta: ' + IX.fechaLarga(d.vigencia), W - M, y + 80);
    ctx.textAlign = 'left';
    y += 104;

    // Datos del cliente
    ctx.fillStyle = C.crema; ctx.fillRect(M, y, W - 2 * M, 74);
    const col = (et, val, x, yy) => { ctx.font = `700 10px ${SANS}`; ctx.fillStyle = C.rosa; ctx.fillText(et.toUpperCase(), x, yy); ctx.font = `600 15px ${SANS}`; ctx.fillStyle = C.tinta; ctx.fillText(envolver(ctx, val || '—', 300)[0], x, yy + 19); };
    col('Cliente', d.cliente, M + 18, y + 24); col('Tipo de evento', d.evento, M + 370, y + 24);
    y += 74; ctx.fillStyle = C.crema; ctx.fillRect(M, y, W - 2 * M, 50);
    col('Paquete', cot.paquete ? cot.paquete.nombre : '—', M + 18, y + 12); col('Fecha del evento', d.fechaEvento, M + 370, y + 12);
    y += 74;

    // Incluye
    titulo('Lo que incluye tu invitación');
    const mitad = Math.ceil(cot.incluidos.length / 2);
    const x2 = M + (W - 2 * M) / 2;
    espacio(mitad * 20);
    ctx.font = `400 12.5px ${SANS}`;
    cot.incluidos.forEach((t, i) => {
      const x = i < mitad ? M : x2, yy = y + (i % mitad) * 20;
      ctx.fillStyle = C.rosa; ctx.font = `700 12.5px ${SANS}`; ctx.fillText('✓', x + 2, yy + 13);
      ctx.fillStyle = C.tinta; ctx.font = `400 12.5px ${SANS}`; ctx.fillText(envolver(ctx, t, (W - 2 * M) / 2 - 28)[0], x + 20, yy + 13);
    });
    y += mitad * 20 + 12;

    // Desglose
    titulo('Desglose de precios');
    const fila = (concepto, precio, opt) => {
      opt = opt || {}; espacio(26);
      ctx.font = `${opt.peso || 400} ${opt.tam || 13}px ${opt.serif ? SERIF : SANS}`; ctx.fillStyle = opt.color || C.tinta;
      ctx.fillText(concepto, M, y + 16); ctx.textAlign = 'right'; ctx.fillText(precio, W - M, y + 16); ctx.textAlign = 'left';
      y += opt.alto || 26;
      if (!opt.sinLinea) { ctx.fillStyle = C.linea; ctx.fillRect(M, y - 4, W - 2 * M, 1); }
    };
    cot.lineas.forEach((l) => fila(l.concepto, IX.dinero(l.precio) + ' MXN'));
    if (cot.extras.length) {
      espacio(30); ctx.font = `700 10px ${SANS}`; ctx.fillStyle = C.rosa; ctx.fillText('SERVICIOS ADICIONALES', M, y + 16); y += 24;
      cot.extras.forEach((l) => fila(l.concepto, IX.dinero(l.precio) + ' MXN'));
    }
    if (cot.descuento) fila('Descuento: ' + cot.descuentoMotivo, '−' + IX.dinero(cot.descuento) + ' MXN', { color: '#2F7A55' });
    y += 6;
    fila('Total', IX.dinero(cot.total) + ' MXN', { peso: 600, tam: 26, serif: true, color: C.ciruela, alto: 40, sinLinea: true });

    // Pago
    titulo('Condiciones de pago');
    if (cot.anticipo != null) {
      espacio(62);
      const cw = (W - 2 * M - 24) / 3;
      [['Precio total', cot.total], ['Anticipo requerido (' + cot.anticipoPct + '%)', cot.anticipo], ['Saldo pendiente', cot.saldo]].forEach(([e, v], i) => {
        const x = M + i * (cw + 12);
        ctx.fillStyle = C.rosaSuave; ctx.fillRect(x, y, cw, 54);
        ctx.font = `700 10px ${SANS}`; ctx.fillStyle = C.ciruela; ctx.fillText(e.toUpperCase(), x + 12, y + 20);
        ctx.font = `600 20px ${SERIF}`; ctx.fillText(IX.dinero(v) + ' MXN', x + 12, y + 43);
      });
      y += 66;
    }
    parrafo(cot.pagoTexto);
    parrafo(cat.condiciones.metodosPago, { color: C.gris });
    parrafo('Estado del pago: ' + d.estadoPago, { peso: 700 });
    y += 6;

    titulo('Tiempo de entrega');
    parrafo(cat.condiciones.entrega);
    if (d.fechaEntrega) parrafo('Fecha de entrega acordada: ' + d.fechaEntrega, { peso: 700 });
    y += 6;
    titulo('Revisiones y modificaciones');
    cat.condiciones.revisiones.forEach((t) => vineta(t));
    y += 6;
    titulo('No incluido');
    cat.condiciones.noIncluido.forEach((t) => vineta(t, '—'));
    if (cot.noIncluidos.length && cot.paquete && cot.paquete.id !== 'pro') vineta('Elementos no contratados: ' + cot.noIncluidos.join(', ') + '.', '—');
    y += 10;
    parrafo('Esta cotización es válida hasta el ' + IX.fechaLarga(d.vigencia) + '. Los precios están expresados en pesos mexicanos.', { color: C.gris, tam: 11 });

    // Pie en todas las páginas
    const neg = cat.negocio;
    paginas.forEach((cv, i) => {
      const x = cv.getContext('2d');
      x.font = `400 10.5px ${SANS}`; x.fillStyle = C.gris;
      x.fillText(`${neg.nombre} · ${neg.responsable}${neg.whatsapp ? ' · WhatsApp ' + neg.whatsapp : ''} · ${neg.ciudad}`, M, H - 34);
      x.textAlign = 'right'; x.fillText(`Página ${i + 1} de ${paginas.length}`, W - M, H - 34); x.textAlign = 'left';
      x.fillStyle = C.linea; x.fillRect(M, H - 52, W - 2 * M, 1);
    });
    return paginas;
  }

  // PDF mínimo con una imagen JPEG por página.
  function armarPDF(jpegs) {
    const enc = new TextEncoder();
    const partes = []; let largo = 0; const offs = [];
    const add = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; };
    const n = jpegs.length;
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const obj = (id, cuerpo) => { offs[id] = largo; add(`${id} 0 obj\n`); cuerpo(); add('\nendobj\n'); };
    obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
    const kids = []; for (let i = 0; i < n; i++) kids.push(`${3 + i * 3} 0 R`);
    obj(2, () => add(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>`));
    jpegs.forEach((j, i) => {
      const pid = 3 + i * 3, cid = pid + 1, iid = pid + 2;
      obj(pid, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im${i} ${iid} 0 R >> >> /Contents ${cid} 0 R >>`));
      const s = `q 612 0 0 792 0 0 cm /Im${i} Do Q`;
      obj(cid, () => add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`));
      obj(iid, () => { add(`<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.bytes.length} >>\nstream\n`); add(j.bytes); add('\nendstream'); });
    });
    const total = 3 + n * 3;
    const xref = largo;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    add(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(partes, { type: 'application/pdf' });
  }
  const aJpeg = (cv, q) => {
    const b64 = cv.toDataURL('image/jpeg', q || .9).split(',')[1];
    const bin = atob(b64); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return { bytes: u, w: cv.width, h: cv.height };
  };

  IX.generarPDF = async (exp) => armarPDF((await paginasCotizacion(exp)).map((c) => aJpeg(c, .9)));

  // ---------------- JPG (resumen visual vertical, cómodo en el teléfono) ----------------
  IX.generarJPG = async (exp) => {
    await fuentes(); const logo = await cargarLogo();
    const d = IX.datosDocumento(exp), cot = d.cot, cat = IX.catalogo;
    const W = 1080, M = 80;
    const cortos = {}; cat.elementos.forEach((e) => { cortos[e.nombre] = e.corto || e.nombre; });
    const items = cot.incluidos.map((t) => cortos[t] || t);
    const filasInc = Math.ceil(items.length / 2);
    const H = Math.max(1350, 860 + filasInc * 46 + cot.extras.length * 46 + (cot.anticipo != null ? 120 : 0));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    x.fillStyle = C.crema; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect ? x.roundRect(40, 40, W - 80, H - 80, 36) : x.rect(40, 40, W - 80, H - 80); x.fill();
    let y = 70;
    if (logo) { const h = 170, w = logo.width * h / logo.height; x.drawImage(logo, (W - w) / 2, y, w, h); y += 190; }
    x.textAlign = 'center';
    x.font = `400 64px ${SCRIPT}`; x.fillStyle = C.rosa; x.fillText('Tu cotización', W / 2, y + 40); y += 80;
    x.font = `600 46px ${SERIF}`; x.fillStyle = C.ciruela; x.fillText(envolver(x, d.cliente, W - 2 * M)[0], W / 2, y + 30); y += 52;
    x.font = `400 26px ${SANS}`; x.fillStyle = C.gris; x.fillText([d.evento, cot.paquete ? 'Paquete ' + cot.paquete.nombre : ''].filter(Boolean).join(' · '), W / 2, y + 22); y += 60;
    x.textAlign = 'left';
    x.fillStyle = C.linea; x.fillRect(M, y, W - 2 * M, 2); y += 34;
    x.font = `800 20px ${SANS}`; x.fillStyle = C.rosa; x.fillText('INCLUYE', M, y); y += 20;
    const colW = (W - 2 * M) / 2;
    items.forEach((t, i) => {
      const cx = M + (i < filasInc ? 0 : colW), cy = y + (i % filasInc) * 46 + 32;
      x.font = `800 26px ${SANS}`; x.fillStyle = C.rosa; x.fillText('✓', cx, cy);
      x.font = `400 27px ${SANS}`; x.fillStyle = C.tinta; x.fillText(envolver(x, t, colW - 50)[0], cx + 40, cy);
    });
    y += filasInc * 46 + 40;
    if (cot.extras.length) {
      x.font = `800 20px ${SANS}`; x.fillStyle = C.rosa; x.fillText('SERVICIOS ADICIONALES', M, y); y += 14;
      cot.extras.forEach((e) => { y += 46; x.font = `400 27px ${SANS}`; x.fillStyle = C.tinta; x.fillText(envolver(x, e.concepto, W - 2 * M - 180)[0], M, y); x.textAlign = 'right'; x.fillText(IX.dinero(e.precio), W - M, y); x.textAlign = 'left'; });
      y += 40;
    }
    if (cot.descuento) { x.font = `400 27px ${SANS}`; x.fillStyle = '#2F7A55'; x.fillText('Descuento', M, y); x.textAlign = 'right'; x.fillText('−' + IX.dinero(cot.descuento), W - M, y); x.textAlign = 'left'; y += 46; }
    x.fillStyle = C.rosaSuave; x.fillRect(M, y, W - 2 * M, 130);
    x.font = `800 22px ${SANS}`; x.fillStyle = C.ciruela; x.fillText('TOTAL', M + 34, y + 76);
    x.textAlign = 'right'; x.font = `600 76px ${SERIF}`; x.fillText(IX.dinero(cot.total), W - M - 120, y + 90);
    x.font = `700 24px ${SANS}`; x.fillText('MXN', W - M - 34, y + 88); x.textAlign = 'left';
    y += 160;
    if (cot.anticipo != null) {
      x.font = `400 27px ${SANS}`; x.fillStyle = C.tinta;
      x.fillText(`Anticipo (${cot.anticipoPct}%): ${IX.dinero(cot.anticipo)}`, M, y); x.textAlign = 'right'; x.fillText(`Saldo: ${IX.dinero(cot.saldo)}`, W - M, y); x.textAlign = 'left';
      y += 60;
    }
    x.font = `400 23px ${SANS}`; x.fillStyle = C.gris;
    envolver(x, `Entrega estimada: ${cat.condiciones.diasHabilesEntrega} días hábiles después del anticipo y de recibir toda tu información.`, W - 2 * M).forEach((l) => { x.fillText(l, M, y); y += 34; });
    x.fillText('Válida hasta el ' + IX.fechaLarga(d.vigencia) + ' · Folio ' + d.folio, M, y); y += 34;
    x.fillText('El detalle completo de condiciones está en la cotización en PDF.', M, y);
    return await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', .9));
  };

  IX.nombreArchivo = (exp, ext) => {
    const n = ((exp.cliente && exp.cliente.nombre) || 'cliente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    return `cotizacion-invita-xalapa-${n || 'cliente'}.${ext}`;
  };

  // Compartir: usa el menú nativo del teléfono cuando permite adjuntar archivos;
  // si no, abre WhatsApp con un mensaje listo para que el usuario adjunte el archivo descargado.
  IX.compartirWhatsApp = async (blob, nombre, texto) => {
    const archivo = blob ? new File([blob], nombre, { type: blob.type }) : null;
    if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], text: texto, title: 'Cotización Invita Xalapa' });
        return 'menu';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancelado';
      }
    }
    if (blob) IX.descargarBlob(blob, nombre);
    const wa = ((window.IX_CONFIG && window.IX_CONFIG.WHATSAPP_NEGOCIO) || '').replace(/\D/g, '');
    window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    return 'whatsapp';
  };
})(window.IX);
