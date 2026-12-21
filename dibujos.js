// Escenarios en 3D ya sacados como imagen (fondo-, voz- y maqueta-*.webp) y lo que se pinta encima. Suelo en y = 250 de un dibujo de 390 x 326
const Dibujos = (() => {
  const LUZ = '#FFF1C9', parada = (o, a) => `<stop offset="${o}" stop-color="${LUZ}" stop-opacity="${a}"/>`;
  // Se pone una sola vez en la página; todos los dibujos lo usan
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="d-foco" gradientUnits="userSpaceOnUse" x1="0" y1="-350" x2="0" y2="250">${parada(0, 0)}${parada(.4, .3)}${parada(1, .18)}</linearGradient><radialGradient id="d-charco">${parada(0, .75)}${parada(.6, .4)}${parada(1, 0)}</radialGradient><filter id="d-oscuro" color-interpolation-filters="sRGB"><feColorMatrix values=".16 .06 .02 0 .06  .06 .14 .02 0 .04  .06 .06 .2 0 .13  0 0 0 1 0"/></filter></defs></svg>`;
  const fondo = mundo => `<image href="fondo-${mundo}.webp" x="-195" y="-350" width="780" height="680"/>`;
  // La misma imagen dos veces: la de detrás, a oscuras; la de delante aparece al darle la luz
  function figura(mundo, id, x, y, w, { luz = true, izq = false } = {}) {
    const im = `<image href="voz-${mundo}.webp" x="${x - w / 2}" y="${y - w * .92}" width="${w}" height="${w}"/>`, b = y - w * .66, s = izq ? -1 : 1;
    return `<g id="${id}" class="figura ${luz ? 'luz' : ''}"><ellipse cx="${x}" cy="${y}" rx="${w * .24}" ry="${w * .035}" fill="#12081F" opacity=".45"/><g class="cuerpo"><g${izq ? ` transform="translate(${2 * x} 0) scale(-1 1)"` : ''}><g filter="url(#d-oscuro)">${im}</g><g class="viva">${im}</g></g></g><path class="ondas" d="M${x + s * w * .34} ${b - 9} q${s * 8} 9 0 18 M${x + s * w * .39} ${b - 16} q${s * 13} 16 0 32"/></g>`;
  }
  const foco = (x, on, w = 74) => `<g class="foco ${on ? 'on' : ''}"><path d="M${x - 14} -350 H${x + 14} L${x + w} 250 H${x - w}Z" fill="url(#d-foco)"/><ellipse cx="${x}" cy="250" rx="${w * 1.05}" ry="17" fill="url(#d-charco)"/></g>`;

  // Premios dibujados sobre el retrato (ojos en y = 90, cuello en y = 210)
  const PREMIOS = [
    ['Pajarita', '<path d="M-2 210 L-38 193 Q-43 210 -38 228Z M-2 210 L34 193 Q39 210 34 228Z" fill="#141214"/><path d="M-2 210 L-36 199 M-2 210 L32 199" stroke="#4A4448" stroke-width="2.500"/><rect x="-11" y="200" width="18" height="20" rx="5" fill="#2A262A"/>'],
    ['Gafas de sol', '<path d="M-54 80 Q-30 74 -4 80 H8 Q32 74 60 80" fill="none" stroke="#0E0D0E" stroke-width="4.500"/><path d="M-46 80 Q-24 75 -3 81 Q-3 106 -23 107 Q-45 106 -46 80Z M7 81 Q30 75 54 80 Q54 106 31 107 Q9 106 7 81Z" fill="#121013"/><path d="M-40 85 Q-28 81 -16 84 L-28 99 Q-38 96 -40 85Z M14 85 Q26 81 38 84 L26 99 Q16 96 14 85Z" fill="#fff" opacity=".16"/>'],
    ['Sombrero de jazz', '<ellipse cx="-2" cy="38" rx="86" ry="12" fill="#17130F"/><path d="M-56 38 Q-62 -22 -28 -18 Q-2 -8 24 -18 Q58 -22 52 38 Q-2 50 -56 38Z" fill="#2B241E"/><path d="M-50 -2 Q-30 -20 -8 -9" fill="none" stroke="#5A4C40" stroke-width="3" stroke-linecap="round"/><path d="M-57 26 Q-2 40 53 26 V38 Q-2 51 -57 38Z" fill="#0E0B09"/>'],
    ['Cascos', '<path d="M-68 92 Q-76 -8 0 -10 Q76 -8 58 92" fill="none" stroke="#151315" stroke-width="11"/><path d="M-66 80 Q-70 -4 0 -7 Q70 -4 56 80" fill="none" stroke="#C79F5F" stroke-width="2"/><rect x="-81" y="80" width="25" height="50" rx="12" fill="#1C191C"/><rect x="46" y="80" width="25" height="50" rx="12" fill="#1C191C"/><path d="M-76 92 v26 M66 92 v26" stroke="#C79F5F" stroke-width="2.500" stroke-linecap="round"/>']
  ];
  // Retrato en un círculo. cara: normal | feliz | duda. Sirve suelto o dentro de otro SVG
  let nTu = 0;
  const tu = (cara, puesto = -1, attrs = '') => { const id = 'tu' + nTu++; return `<svg viewBox="-114 -38 228 228" ${attrs}><clipPath id="${id}"><circle cy="76" r="108"/></clipPath><circle cy="76" r="108" fill="#FFE3B0"/><g clip-path="url(#${id})"><g transform="translate(${cara === 'normal' ? 2 : -10} -4) scale(.85)"><image href="tu-${cara}.webp" x="-150" y="-40" width="300" height="300"/>${PREMIOS[puesto]?.[1] || ''}</g></g><circle cy="76" r="108" fill="none" stroke="#fff" stroke-width="10"/></svg>`; };
  return { defs, PREMIOS, fondo, figura, foco, tu };
})();
