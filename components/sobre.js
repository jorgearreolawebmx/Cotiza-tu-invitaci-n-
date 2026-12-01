// Componente: previsualización ilustrada del sobre (SVG generado con la configuración del cliente).
window.IX = window.IX || {};
(function (IX) {
  IX.SOBRE_MODELOS = [
    { id: 'clasico', nombre: 'Clásico', base: { cierre: 'sello', decoraciones: [], liston: false } },
    { id: 'minimalista', nombre: 'Minimalista', base: { cierre: 'ninguno', decoraciones: [], liston: false, apertura: 'recta' } },
    { id: 'lacre', nombre: 'Sello de lacre', base: { cierre: 'sello', decoraciones: [], liston: false } },
    { id: 'perlas', nombre: 'Con perlas', base: { cierre: 'sello', decoraciones: ['perlas'], liston: false } },
    { id: 'floral', nombre: 'Floral', base: { cierre: 'sello', decoraciones: ['flores'], liston: false, selloEstilo: 'floral' } },
    { id: 'liston', nombre: 'Con listón', base: { cierre: 'liston', decoraciones: [], liston: true } },
    { id: 'encaje', nombre: 'Con encaje', base: { cierre: 'sello', decoraciones: ['encaje'], liston: false } },
    { id: 'dorado', nombre: 'Detalles dorados', base: { cierre: 'sello', decoraciones: ['dorado'], liston: false } },
    { id: 'personalizado', nombre: 'Personalizado', base: {}, cotizar: true }
  ];
  IX.SOBRE_OPCIONES = {
    textura: [['lisa', 'Lisa'], ['lino', 'Lino'], ['perlada', 'Perlada'], ['acuarela', 'Acuarela'], ['kraft', 'Kraft']],
    apertura: [['triangular', 'Solapa en pico'], ['redondeada', 'Solapa redondeada'], ['recta', 'Solapa recta'], ['lateral', 'Apertura lateral']],
    cierre: [['sello', 'Sello'], ['liston', 'Listón con moño'], ['ninguno', 'Sin cierre visible']],
    selloEstilo: [['clasico', 'Clásico con iniciales'], ['floral', 'Flor'], ['monograma', 'Monograma'], ['corazon', 'Corazón']],
    decoraciones: [['flores', 'Flores'], ['perlas', 'Perlas'], ['encaje', 'Encaje'], ['dorado', 'Filo dorado']]
  };
  IX.sobrePorDefecto = (paleta) => ({
    modelo: 'clasico', exterior: (paleta && paleta.secundario) || '#F2D4DC', interior: (paleta && paleta.fondo) || '#FBF3EE',
    textura: 'lisa', apertura: 'triangular', cierre: 'sello', selloEstilo: 'clasico', selloColor: (paleta && paleta.principal) || '#A63D55',
    iniciales: '', liston: false, listonColor: (paleta && paleta.acento) || '#C9A46A', decoraciones: [], adicionales: ''
  });

  const sombra = (hex, k) => {
    const n = parseInt(String(hex || '#cccccc').replace('#', ''), 16);
    if (isNaN(n)) return hex;
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(c + (k < 0 ? c * k : (255 - c) * k))));
    r = f(r); g = f(g); b = f(b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  let uid = 0;
  IX.sobreSVG = function (cfg, opciones) {
    const c = Object.assign(IX.sobrePorDefecto(), cfg || {});
    const id = 'sb' + (uid++);
    const W = 300, H = 210, ex = c.exterior, inn = c.interior;
    const decor = c.decoraciones || [];
    const oro = '#C9A15A';
    let flap, liner, punta = [150, 118];
    if (c.apertura === 'redondeada') { flap = 'M6 8 Q150 190 294 8 Z'; liner = 'M6 8 Q150 176 294 8'; punta = [150, 98]; }
    else if (c.apertura === 'recta') { flap = 'M6 8 H294 V78 H6 Z'; liner = 'M6 78 H294'; punta = [150, 78]; }
    else if (c.apertura === 'lateral') { flap = 'M6 8 L150 105 L6 202 Z'; liner = 'M6 8 L150 105 L6 202'; punta = [150, 105]; }
    else { flap = 'M6 8 L150 118 L294 8 Z'; liner = 'M6 8 L150 118 L294 8'; }

    let tex = '';
    if (c.textura === 'lino') tex = `<pattern id="${id}t" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0H6M0 3H6M0 0V6M3 0V6" stroke="${sombra(ex, -.18)}" stroke-width=".35" opacity=".5"/></pattern>`;
    if (c.textura === 'kraft') tex = `<pattern id="${id}t" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".7" fill="${sombra(ex, -.35)}" opacity=".5"/><circle cx="10" cy="9" r=".5" fill="${sombra(ex, -.35)}" opacity=".5"/><circle cx="6" cy="12" r=".4" fill="#fff" opacity=".5"/></pattern>`;
    if (c.textura === 'perlada') tex = `<linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    if (c.textura === 'acuarela') tex = `<radialGradient id="${id}t" cx=".3" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="${sombra(ex, -.12)}" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></radialGradient>`;
    const capaTex = c.textura && c.textura !== 'lisa' ? `<rect x="6" y="8" width="288" height="194" rx="6" fill="url(#${id}t)"/>` : '';

    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vista previa del sobre"><defs>${tex}
      <filter id="${id}s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".18"/></filter></defs>`;
    s += `<g filter="url(#${id}s)"><rect x="6" y="8" width="288" height="194" rx="6" fill="${ex}"/></g>`;
    s += `<path d="M6 202 L150 112 L294 202" fill="none" stroke="${sombra(ex, -.12)}" stroke-width="1.2"/>`;
    s += `<path d="M6 8 L120 120 M294 8 L180 120" stroke="${sombra(ex, -.08)}" stroke-width="1"/>`;
    s += capaTex;
    // solapa con forro interior visible
    s += `<path d="${flap}" fill="${inn}" transform="translate(0 -3)"/>`;
    s += `<path d="${flap}" fill="${sombra(ex, .06)}" stroke="${sombra(ex, -.15)}" stroke-width="1"/>`;
    if (c.textura && c.textura !== 'lisa') s += `<path d="${flap}" fill="url(#${id}t)"/>`;
    if (decor.indexOf('dorado') >= 0) {
      s += `<rect x="12" y="14" width="276" height="182" rx="4" fill="none" stroke="${oro}" stroke-width="1.4"/>`;
      s += `<path d="${liner}" fill="none" stroke="${oro}" stroke-width="2.2"/>`;
    }
    if (decor.indexOf('encaje') >= 0) {
      let e = '';
      for (let x = 12; x < 292; x += 12) e += `<circle cx="${x}" cy="198" r="5" fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"/><circle cx="${x}" cy="198" r="1.4" fill="#fff" opacity=".9"/>`;
      s += e + `<path d="${liner}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 3" opacity=".9"/>`;
    }
    if (decor.indexOf('perlas') >= 0) {
      const pts = c.apertura === 'recta' ? Array.from({ length: 13 }, (_, i) => [18 + i * 22, 78]) :
        c.apertura === 'lateral' ? Array.from({ length: 9 }, (_, i) => [6 + i * 16.5, 8 + i * 11]) :
          Array.from({ length: 13 }, (_, i) => { const t = i / 12; const x = 6 + t * 288; const y = c.apertura === 'redondeada' ? 8 + 4 * t * (1 - t) * 90 : 8 + (1 - Math.abs(t - .5) * 2) * 110; return [x, y]; });
      pts.forEach(([x, y]) => { s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="#FFFDF8" stroke="#E6DCCB" stroke-width=".8"/><circle cx="${(x - 1).toFixed(1)}" cy="${(y - 1.2).toFixed(1)}" r="1" fill="#fff"/>`; });
    }
    if (decor.indexOf('flores') >= 0) {
      const flor = (x, y, k) => {
        let f = `<g transform="translate(${x} ${y}) scale(${k})">`;
        f += `<ellipse cx="-14" cy="6" rx="10" ry="4" fill="#8FA77B" transform="rotate(-30 -14 6)"/><ellipse cx="14" cy="8" rx="10" ry="4" fill="#9DB388" transform="rotate(25 14 8)"/>`;
        for (let a = 0; a < 360; a += 72) f += `<ellipse cx="0" cy="-7" rx="6" ry="8" fill="#F2B8C6" transform="rotate(${a})"/>`;
        return f + `<circle r="4" fill="#E8C27A"/></g>`;
      };
      s += flor(28, 186, 1) + flor(272, 184, .85) + flor(54, 196, .6);
    }
    if (c.liston || c.cierre === 'liston') {
      const lc = c.listonColor || '#C9A46A';
      s += `<rect x="6" y="${punta[1] - 7}" width="288" height="14" fill="${lc}"/><rect x="6" y="${punta[1] - 7}" width="288" height="3" fill="#fff" opacity=".25"/>`;
      if (c.cierre === 'liston') {
        s += `<path d="M150 ${punta[1]} C120 ${punta[1] - 30} 108 ${punta[1] + 8} 150 ${punta[1]} C192 ${punta[1] + 8} 180 ${punta[1] - 30} 150 ${punta[1]}" fill="${sombra(lc, -.08)}" stroke="${sombra(lc, -.25)}"/>`;
        s += `<path d="M146 ${punta[1] + 2} L130 ${punta[1] + 34} M154 ${punta[1] + 2} L170 ${punta[1] + 34}" stroke="${lc}" stroke-width="6" stroke-linecap="round"/><circle cx="150" cy="${punta[1]}" r="6" fill="${sombra(lc, -.15)}"/>`;
      }
    }
    const ini = (c.iniciales || '').trim().slice(0, 5);
    if (c.cierre === 'sello') {
      const sc = c.selloColor || '#A63D55';
      const [x, y] = punta;
      let borde = '';
      for (let a = 0; a < 360; a += 30) { const r = a * Math.PI / 180; borde += `<circle cx="${(x + Math.cos(r) * 20).toFixed(1)}" cy="${(y + Math.sin(r) * 20).toFixed(1)}" r="6" fill="${sc}"/>`; }
      s += `<g>${borde}<circle cx="${x}" cy="${y}" r="21" fill="${sc}"/><circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${sombra(sc, -.25)}" stroke-width="1.5"/>`;
      const tinta = sombra(sc, -.35);
      if (c.selloEstilo === 'floral') { for (let a = 0; a < 360; a += 60) s += `<ellipse cx="${x}" cy="${y - 6}" rx="3.2" ry="6" fill="${tinta}" transform="rotate(${a} ${x} ${y})"/>`; s += `<circle cx="${x}" cy="${y}" r="2.5" fill="${sombra(sc, .2)}"/>`; }
      else if (c.selloEstilo === 'corazon') s += `<path d="M${x} ${y + 7} C${x - 14} ${y - 2} ${x - 7} ${y - 11} ${x} ${y - 4} C${x + 7} ${y - 11} ${x + 14} ${y - 2} ${x} ${y + 7}Z" fill="${tinta}"/>`;
      else if (ini) s += `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-family="Georgia, serif" font-size="${ini.length > 3 ? 9 : 13}" font-style="${c.selloEstilo === 'monograma' ? 'italic' : 'normal'}" fill="${tinta}">${IX.esc(ini)}</text>`;
      else s += `<path d="M${x - 7} ${y + 6} Q${x} ${y - 12} ${x + 7} ${y + 6}" fill="none" stroke="${tinta}" stroke-width="2"/>`;
      s += `<ellipse cx="${x - 8}" cy="${y - 9}" rx="5" ry="2.5" fill="#fff" opacity=".25"/></g>`;
    } else if (ini) {
      s += `<text x="150" y="${punta[1] + 30}" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-style="italic" fill="${decor.indexOf('dorado') >= 0 ? oro : sombra(ex, -.45)}">${IX.esc(ini)}</text>`;
    }
    if (opciones && opciones.cotizar) s += `<rect x="190" y="170" width="100" height="22" rx="11" fill="#FFF1CF"/><text x="240" y="185" text-anchor="middle" font-size="10" font-family="sans-serif" font-weight="700" fill="#7A5200">Por cotizar</text>`;
    return s + '</svg>';
  };

  IX.sobreDesdeModelo = (actual, modeloId) => {
    const m = IX.SOBRE_MODELOS.find((x) => x.id === modeloId);
    const n = Object.assign({}, actual, { modelo: modeloId });
    if (m && m.base) Object.assign(n, IX.clone(m.base));
    return n;
  };
})(window.IX);
