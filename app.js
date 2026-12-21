{
const { ZONAS, INTERVALOS, nota } = Motor, { MUNDOS, OJOS, TU, animal, garza, libelula } = Dibujos;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], app = $('#app');
const GRIS = ['#8FA6A3', '#5C7573', '#DCE5E1'];
const pinta = n => { const { color, oscuro } = nota(n); return [color, oscuro, '#F8EFD8']; };
const nombre = n => `${nota(n).n}, ${nota(n).l}`;

// ---------- sonido ----------
let ctx, bus, turno = 0, relojes = [];
function suelta() {
  turno++; relojes.forEach(clearTimeout); relojes = [];
  $$('.canta').forEach(e => e.classList.remove('canta'));
  if (bus) { const b = bus; b.gain.cancelScheduledValues(0); b.gain.setTargetAtTime(0, ctx.currentTime, .02); setTimeout(() => b.disconnect(), 200); bus = null; }
}
async function despierta() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) throw Error('sin audio');
  ctx ||= new A();
  if (ctx.state !== 'running') await ctx.resume();
}
function tono(n, t, largo, vol, salida) {
  for (const [m, v] of [[1, .3], [2, .1], [3, .04]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = Motor.hz(n) * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + .015); g.gain.exponentialRampToValueAtTime(.0005, t + largo);
    o.connect(g).connect(salida); o.start(t); o.stop(t + largo + .05);
  }
}
// pasos: [{ n: [notas], quien: 'a' | 'b' | 'abc' }]; `quien` es el animal que mueve la garganta
async function suena(pasos, cada = 1.05) {
  suelta(); const mio = turno;
  try { await despierta(); } catch { return avisa('Este navegador no deja reproducir sonido.'); }
  if (mio !== turno) return;
  bus = ctx.createGain(); bus.connect(ctx.destination);
  const t0 = ctx.currentTime + .05;
  pasos.forEach((p, i) => {
    p.n.forEach(n => tono(n, t0 + i * cada, p.n.length > 1 ? 1.8 : Math.max(1, cada), 1 / Math.sqrt(p.n.length), bus));
    relojes.push(setTimeout(() => { for (const q of p.quien || '') { const e = $('#' + q); if (e) { e.classList.remove('canta'); e.getBoundingClientRect(); e.classList.add('canta'); } } }, 50 + i * cada * 1000));
  });
}
const ritmo = q => q.tipo === 'mel' ? .65 : q.tipo === 'arp' ? .7 : 1.05;
const avisa = t => { const e = $('#sub'); if (e) e.textContent = t; };

// ---------- progreso guardado ----------
const CAJA = 'estanque:v1';
let P = Motor.nuevo(), V = { p: 'mapa', z: 0, l: 0 }, S = null, F = null, nube = 'buscando';
try { P = Motor.junta(P, { ...Motor.nuevo(), ...JSON.parse(localStorage.getItem(CAJA)) }); } catch {}
const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort()) : v);
let ficha, guardado, subiendo = false;
const guardaAqui = () => { try { localStorage.setItem(CAJA, JSON.stringify(P)); } catch {} };
async function sube() { // una escritura cada vez y solo si algo ha cambiado
  if (!ficha || guardado === undefined || subiendo) return;
  subiendo = true;
  try { while (guardado !== canon(P)) { const va = canon(P); await ficha.set(JSON.parse(va)); guardado = va; } nube = 'bien'; }
  catch { nube = 'mal'; }
  subiendo = false; notaNube();
}
async function conecta() {
  const tarde = setTimeout(() => { if (nube === 'buscando') { nube = 'mal'; notaNube(); } }, 10000);
  const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]).catch(() => []);
  const id = db && await user?.id();
  if (!id) { clearTimeout(tarde); nube = window.claude ? 'mal' : 'aqui'; return notaNube(); }
  ficha = db.doc(`data/users/${id}/progreso`);
  ficha.onSnapshot(s => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
    clearTimeout(tarde); nube = 'bien';
    const primera = guardado === undefined, antes = canon(P);
    guardado = s.exists ? canon(s.data()) : '';
    if (s.exists) P = Motor.junta(P, { ...Motor.nuevo(), ...s.data() });
    guardaAqui();
    if (V.p === 'mapa' && antes !== canon(P)) { if (primera) V.z = zonaActual(); mapa(); } else notaNube();
    if (primera) sube();
  }, () => { clearTimeout(tarde); nube = 'mal'; ficha = null; notaNube(); });
}
const notaNube = () => { const e = $('#nube'); if (e) e.hidden = nube !== 'mal'; };

// ---------- piezas ----------
const ASPA = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20"><path d="M3 3 L17 17 M17 3 L3 17" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/></svg>';
const PLAY = '<svg aria-hidden="true" width="14" height="16" viewBox="0 0 16 18" style="margin-right:9px;vertical-align:-1px"><path d="M2 2 L14 9 L2 16Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const OTRA = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 A8 8 0 1 1 7 18"/><path d="M4 6 V12 H10"/></svg>';
const flecha = d => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M${d < 0 ? '13 3 L6 10 L13 17' : '7 3 L14 10 L7 17'}" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const salir = '<button class="redondo" id="salir" aria-label="Volver al camino" style="margin-left:-13px">' + ASPA + '</button>';
const letrero = (x, y, t) => { const w = Math.max(64, t.length * 9 + 22); return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="32" rx="9" fill="var(--fondo)"/><text x="${x}" y="${y + 22}" font-size="17" font-weight="600">${t}</text>`; };

function piano({ base = 0, activas, colores = true, marcas = {} }) {
  const tecla = (s, negra, estilo) => {
    const n = base + s, k = nota(n), on = !activas || activas.includes(n);
    if (negra && !on) return `<button class="tecla negra" disabled aria-hidden="true" tabindex="-1" style="${estilo}"></button>`;
    const dentro = negra ? `<b>${k.l}</b>${k.n}<b>${k.l2}</b>${k.n2}` : `<span style="background:${on && colores ? k.color : 'transparent'}"><b>${k.l}</b>${k.n}</span>`;
    return `<button class="tecla ${negra ? 'negra' : ''} ${marcas[n] || ''}" data-n="${n}" ${on ? '' : 'disabled'} style="${estilo}" aria-label="${k.n}${negra ? ' o ' + k.n2 : ''}">${dentro}</button>`;
  };
  return `<div class="piano">${[0, 2, 4, 5, 7, 9, 11].map(s => tecla(s, false, '')).join('')}${[[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]].map(([s, i]) => tecla(s, true, `left:${(i * 100 / 7 - 5.2).toFixed(2)}%`)).join('')}</div>`;
}
// Suena al apoyar el dedo, no al levantarlo; el clic sin dedo (detail 0) es el teclado
function alTocar(fn) {
  $$('.tecla[data-n]:not([disabled])').forEach(t => {
    t.onpointerdown = e => { if (e.button) return; fn(+t.dataset.n, t); };
    t.onclick = e => { if (!e.detail) fn(+t.dataset.n, t); };
  });
}
const destello = t => { t.classList.add('toca'); setTimeout(() => t.classList.remove('toca'), 260); };

// ---------- camino ----------
const NODOS = [[105, 545], [262, 462], [115, 382], [245, 300], [110, 224], [250, 142]];
const zonaActual = () => { const z = ZONAS.findIndex((_, z) => ZONAS[z].lecciones.some((l, i) => !(z + '-' + i in P.hechas))); return z < 0 ? ZONAS.length - 1 : z; };
const abierta = (z, l) => l === 0 || z + '-' + (l - 1) in P.hechas || z + '-' + l in P.hechas;
function dibujaZona(z) {
  const zona = ZONAS[z], m = MUNDOS[zona.mundo], sig = Motor.siguiente(P, z);
  const nodos = zona.lecciones.map((l, i) => {
    const [x, y] = NODOS[i], hecha = z + '-' + i in P.hechas, ok = abierta(z, i), rx = i === sig ? 64 : i === 5 ? 58 : 50, ry = rx * .46;
    return `<g class="nodo" role="button" tabindex="0" data-l="${i}" aria-label="Lección ${i + 1}, ${l.nombre}${hecha ? ', hecha' : ok ? '' : ', cerrada'}"><rect x="${x - 72}" y="${y - 40}" width="144" height="88" fill="transparent"/><ellipse class="aro" cx="${x}" cy="${y + 2}" rx="${rx + 9}" ry="${ry + 6}" fill="none" stroke="#F4E7B8" stroke-width="3" opacity="0"/>${m.piso(x, y, rx, ry, m.pisos[i === sig ? 1 : hecha ? 0 : 2])}${hecha && i !== sig && i !== 5 ? `<path d="M${x - 16} ${y} l11 10 l21 -20" fill="none" stroke="#F6EFE0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<text x="${x}" y="${y + (i === sig ? 56 : 46)}" font-size="17" font-weight="600">${l.nombre}</text></g>`;
  }).join('');
  const [sx, sy] = NODOS[sig], final = sig === 5;
  return `<section class="zona" aria-label="${zona.nombre}"><svg viewBox="0 0 390 616" preserveAspectRatio="xMidYMax meet" overflow="visible">${m.mapa}<path d="M105 545 Q150 490 262 462 Q200 405 115 382 Q150 325 245 300 Q200 245 110 224 Q150 165 250 142" fill="none" stroke="#F4E7B8" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 13" opacity=".75"/>${nodos}<g pointer-events="none"><svg x="301" y="186" width="92" height="172" viewBox="0 0 160 300" overflow="visible">${garza}</svg><svg x="${final ? 268 : 200}" y="${final ? 84 : 98}" width="104" height="48" viewBox="0 0 166 76" overflow="visible">${m.sabio}</svg>${animal(zona.mundo, 'tu' + z, final ? sx - 20 : sx, sy + 6, final ? 100 : 130, TU, false, 'respira')}</g></svg></section>`;
}
function mapa(foco) {
  V.p = 'mapa';
  app.innerHTML = `<header class="fila"><img class="foto" src="rana.png" alt="Rana" width="54" height="54"><div class="crece"><h1 id="titulo"></h1><div class="fila gris" style="gap:10px;margin-top:5px"><span id="cual" class="junto"></span><span class="fila" style="gap:4px" aria-hidden="true">${ZONAS.map((_, z) => `<span class="barra" style="width:13px;height:4px"><i style="width:${ZONAS[z].lecciones.filter((l, i) => z + '-' + i in P.hechas).length / 6 * 100}%"></i></span>`).join('')}</span></div></div><div class="fila junto" style="gap:7px;font-size:17px;font-weight:600" aria-label="Racha">${libelula}${Motor.racha(P)} ${Motor.racha(P) === 1 ? 'día' : 'días'}</div></header>
<div class="marco"><button class="redondo mueve" id="antes" style="left:10px" aria-label="Zona anterior">${flecha(-1)}</button><button class="redondo mueve" id="luego" style="right:10px" aria-label="Zona siguiente">${flecha(1)}</button>
<div id="zonas" tabindex="-1">${ZONAS.map((_, z) => dibujaZona(z)).join('')}</div></div><div class="panel" id="ficha"></div>`;
  const tira = $('#zonas'), ir = z => tira.scrollTo({ left: z * tira.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  tira.scrollLeft = V.z * tira.clientWidth;
  tira.onscroll = () => { const z = Math.round(tira.scrollLeft / tira.clientWidth); if (z !== V.z && ZONAS[z]) { V.z = z; V.l = Motor.siguiente(P, z); eligeLeccion(); } };
  $('#antes').onclick = () => ir(V.z - 1); $('#luego').onclick = () => ir(V.z + 1);
  $$('.nodo').forEach(n => { n.onclick = () => { V.l = +n.dataset.l; eligeLeccion(); }; n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); n.onclick(); } }; });
  V.l = Motor.siguiente(P, V.z);
  eligeLeccion();
  $$('.zona').forEach((s, z) => { const y = NODOS[Motor.siguiente(P, z)][1] / 616 * s.scrollHeight; s.scrollTop = y - s.clientHeight * .6; });
  if (foco) $('#empezar').focus();
}
function eligeLeccion() {
  const { z, l } = V, zona = ZONAS[z], id = z + '-' + l, ok = abierta(z, l), sigue = S && S.z === z && S.l === l;
  app.dataset.mundo = zona.mundo;
  $('#titulo').textContent = zona.nombre; $('#cual').textContent = `Zona ${z + 1} de ${ZONAS.length}`;
  $('#antes').hidden = z === 0; $('#luego').hidden = z === ZONAS.length - 1;
  $$('.zona').forEach((s, i) => s.querySelectorAll('.aro').forEach((a, j) => a.setAttribute('opacity', i === z && j === l ? 1 : 0)));
  $('#ficha').innerHTML = `<div class="fila"><div class="crece"><div style="font-size:20px;font-weight:700;line-height:1.15">${l === 5 ? 'Repaso final' : 'Lección ' + (l + 1)}</div><div class="gris" style="margin-top:4px">${!ok ? 'Termina antes la anterior' : sigue ? `Vas por la ${S.hechas + 1} de 10` : id in P.hechas ? `Tu mejor: ${P.hechas[id]} de 10` : '10 preguntas, 3 min'}</div></div><button class="gordo" id="empezar" ${ok ? '' : 'disabled'}>${sigue ? 'Seguir' : id in P.hechas ? 'Repetir' : 'Empezar'}</button></div><div class="fila" style="margin-top:14px"><button class="linea" id="libre">Piano libre</button>${Motor.flojas(P.stats).length && Object.keys(P.hechas).length ? '<button class="linea" id="repaso">Repasar fallos</button>' : ''}</div><div class="gris" id="nube" style="margin-top:10px" hidden>Ahora mismo tu progreso solo se guarda en este navegador.</div>`;
  $('#empezar').onclick = () => sigue ? leccion() : aprende();
  $('#libre').onclick = libre; if ($('#repaso')) $('#repaso').onclick = repasa;
  notaNube();
}

// ---------- la garza explica ----------
function aprende() {
  V.p = 'aprende';
  const { z, l } = V, zona = ZONAS[z], L = zona.lecciones[l], teclas = [...new Set(L.claves.flatMap(c => c.startsWith('nota:') ? [+c.slice(5)] : c.startsWith('mel:') ? [0, 2, 4, 5, 7] : []))];
  const m = MUNDOS[zona.mundo], ejemplos = [];
  if (!teclas.length) for (const c of L.claves) { const q = Motor.pregunta(c, L.claves, () => 0), t = q.opciones.find(o => o[0] === q.buena)[1]; if (!ejemplos.some(e => e.t === t)) ejemplos.push({ t, q }); }
  const abc = z === 1 && l === 0 ? `<div class="abc">${[9, 11, 0, 2, 4, 5, 7].map(n => `<span style="background:${nota(n).color}"><b>${nota(n).l}</b>${nota(n).n}</span>`).join('')}</div>` : '';
  app.innerHTML = `<header><div class="fila" style="gap:4px">${salir}<span class="gris" style="font-size:16px">${zona.nombre}</span></div><h1 style="margin-top:2px">${l === 5 ? 'Repaso final' : L.nombre}</h1></header>
<div class="escena"><svg viewBox="0 0 390 320" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${m.escena}<svg x="240" y="26" width="138" height="258" viewBox="0 0 160 300" overflow="visible">${garza}</svg></svg><div class="globo">${L.garza}</div></div>
<div class="panel fila"><span class="gris crece" id="sub">${teclas.length ? 'Toca las teclas y escúchalas.' : 'Toca y escucha un ejemplo.'}</span><button class="gordo" id="practicar">Practicar</button></div>${abc}
${teclas.length ? piano({ activas: teclas }) : `<div class="opciones" style="grid-template-columns:repeat(${ejemplos.length > 4 ? 3 : ejemplos.length === 3 ? 3 : 2},1fr)">${ejemplos.map((e, i) => `<button class="opcion" data-i="${i}">${e.t}</button>`).join('')}</div>`}`;
  alTocar((n, t) => { destello(t); suena([{ n: [n] }]); });
  $$('.opcion').forEach(b => b.onclick = () => { const { q } = ejemplos[b.dataset.i]; suena(q.suena, ritmo(q)); });
  $('#salir').onclick = () => { suelta(); mapa(true); };
  $('#practicar').onclick = () => empieza(z, l, L.claves, Motor.baraja(L.claves, P.stats));
}

// ---------- lección ----------
function empieza(z, l, claves, mazo) {
  S = { z, l, claves, mazo: mazo.map(c => ({ c })), i: 0, hechas: 0, aciertos: 0, falladas: [] };
  nuevaPregunta(); leccion(true);
}
function nuevaPregunta() { S.q = Motor.pregunta(S.mazo[S.i].c, S.claves); S.resp = null; S.toques = []; }
function repasa() {
  // Mezcla lo que fallas con lo que se le parece: si solo saliera lo fallado, sabrías la respuesta sin escuchar
  const lecc = ZONAS.flatMap(z => z.lecciones.slice(0, 5));
  const claves = [...new Set(Motor.flojas(P.stats).flatMap(c => lecc.find(l => l.claves.includes(c))?.claves || []))];
  if (claves.length) empieza(V.z, -1, claves, Motor.baraja(claves, P.stats));
}
const PIDE = {
  nota: m => [`¿Qué nota canta escondida entre ${m === 'bosque' ? 'las hojas' : 'los juncos'}?`, 'Primero suena do', 'Luego toca en el piano la nota escondida.'],
  cmp: () => ['¿Cómo es la segunda nota?', 'Suenan dos notas', 'Compara la segunda con la primera.'],
  int: () => ['¿Qué distancia hay entre las dos?', 'Suenan dos notas', 'Fíjate en lo largo que es el salto.'],
  arp: () => ['¿Es mayor o menor?', 'Tres notas y el acorde', 'Primero sueltas y luego a la vez.'],
  acorde: () => ['¿Es mayor o menor?', 'Suena un acorde', 'Quédate con la sensación.'],
  mel: () => ['Repite la melodía en el piano', 'Escucha y repite', 'Empieza siempre en do.']
};
function veredicto(q, r) {
  const [a, b] = q.notas, bien = r === q.buena, de = `De ${nota(a).n} a ${nota(b).n}.`;
  if (q.tipo === 'nota') return bien ? [`Eso es: ${nota(b).n}, la ${nota(b).l}`, b ? `${INTERVALOS[b] || 'Nota negra'}: ${b} medios pasos sobre do.`.replace('1 medios pasos', '1 medio paso') : 'La misma que la de referencia.'] : [`Era ${nota(b).n}, la ${nota(b).l}`, `Tocaste ${nota(r).n}, que es más ${r > b ? 'aguda' : 'grave'}. Compáralas.`];
  if (q.tipo === 'cmp') { const t = { sube: 'más aguda', baja: 'más grave', igual: 'la misma' }[q.buena]; return [(bien ? 'Eso es, ' : 'Era ') + t, b === a ? `Las dos eran ${nota(a).n}.` : de]; }
  if (q.tipo === 'int') return [(bien ? 'Eso es, una ' : 'Era una ') + INTERVALOS[q.buena].toLowerCase(), bien ? de : `Dijiste ${INTERVALOS[r].toLowerCase()}. ${de}`];
  if (q.tipo === 'mel') return [bien ? 'Melodía perfecta' : `Fallaste en la nota ${S.toques.length}`, q.notas.map(n => nota(n).n).join(', ')];
  return [(bien ? 'Eso es, ' : 'Era ') + q.buena, q.buena === 'mayor' ? 'La nota de en medio está más alta: suena más luminoso.' : 'La nota de en medio está más baja: suena más oscuro.'];
}
function escena(q, visto) {
  const mundo = app.dataset.mundo, m = MUNDOS[mundo], [a, b] = q.notas;
  if (q.tipo === 'arp' || q.tipo === 'acorde') return m.escena + (mundo === 'bosque' ? m.suelo : [66, 195, 324].map(x => m.piso(x, 252, 60, 22, m.pisos[0])).join('')) + q.notas.map((n, i) => animal(mundo, 'abc'[i], 62 + i * 130, 256, 118, visto ? pinta(n) : i % 2 ? TU : GRIS) + (visto ? letrero(66 + i * 129, 276, nota(n).n) : '')).join('');
  const [la, lb] = q.tipo === 'nota' ? [nombre(0), nombre(b)] : q.tipo === 'mel' ? ['tú', q.notas.map(n => nota(n).n).join(' ')] : visto ? [nota(a).n, nota(b).n] : ['1ª', '2ª'];
  const alto = Math.max(.72, Math.min(1.15, .95 - (b - a) * .025)); // cuanto más aguda, más pequeña
  return m.escena + m.suelo + animal(mundo, 'a', 95, 250, 182, q.tipo === 'mel' ? TU : q.tipo === 'nota' || visto ? pinta(a) : GRIS)
    + `<svg x="206" y="30" width="180" height="230" viewBox="0 0 180 230" overflow="visible"><g ${visto ? '' : 'id="b"'} class="susurra">${m.escondite.replace('OJOS', visto ? '' : OJOS)}</g></svg>`
    + (visto ? `<g class="asoma">${animal(mundo, 'b', 296, 250, 160 * (q.tipo === 'mel' ? .9 : alto), q.tipo === 'mel' ? pinta(4) : pinta(b), true)}</g>` : '') + letrero(102, 280, la) + letrero(q.tipo === 'mel' && visto ? 280 : 296, 280, visto || q.tipo === 'cmp' || q.tipo === 'int' ? lb : '?');
}
function leccion(toca) {
  V.p = 'leccion';
  const { q, resp } = S, visto = resp !== null, bien = visto && resp === q.buena;
  app.dataset.mundo = ZONAS[S.z].mundo;
  const [h, t, s] = visto ? [PIDE[q.tipo](app.dataset.mundo)[0], ...veredicto(q, resp)] : PIDE[q.tipo](app.dataset.mundo);
  const marcas = !visto ? {} : q.tipo === 'nota' ? { [resp]: 'mal', [q.buena]: 'bien' } : q.tipo === 'mel' && !bien ? { [S.toques.at(-1)]: 'mal', [q.notas[S.toques.length - 1]]: 'bien' } : {};
  app.innerHTML = `<header><div class="fila">${salir}<div class="barra crece" role="progressbar" aria-label="Progreso" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${S.hechas}"><i style="width:${S.hechas * 10}%"></i></div><span class="gris" style="font-size:16px">${S.mazo[S.i].otra ? 'Otra vez' : `${S.i + 1} de 10`}</span></div><h1 style="margin-top:4px">${h}</h1></header>
<div class="escena"><svg viewBox="0 0 390 326" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${escena(q, visto)}${bien ? '<g class="pulgar"><clipPath id="corte"><circle cx="196" cy="54" r="48"/></clipPath><image href="rana.png" x="148" y="6" width="96" height="96" clip-path="url(#corte)"/><circle cx="196" cy="54" r="48" fill="none" stroke="#F4E7B8" stroke-width="4"/></g>' : ''}</svg></div>
<div class="panel fila"><div class="crece" role="status"><div id="msg" style="font-size:19px;font-weight:700;line-height:1.15">${t}</div><div class="gris" id="sub" style="margin-top:4px">${s}</div></div>${visto ? `<button class="redondo" id="oir" aria-label="Volver a escuchar">${OTRA}</button><button class="gordo" id="sigue">Seguir</button>` : `<button class="gordo" id="oir">${PLAY}Escuchar</button>`}</div>
${q.teclas ? piano({ activas: q.teclas, colores: S.l >= 0 && S.l < 5, marcas }) : `<div class="opciones" style="grid-template-columns:repeat(${q.opciones.length > 4 || q.opciones.length === 3 ? 3 : 2},1fr)">${q.opciones.map(([id, n]) => `<button class="opcion ${visto && id === q.buena ? 'bien' : visto && id === resp ? 'mal' : ''}" data-r="${id}" ${visto ? 'disabled' : ''}>${n}</button>`).join('')}</div>`}`;
  $('#salir').onclick = () => { suelta(); sube(); mapa(true); };
  $('#oir').onclick = () => suena(q.suena, ritmo(q));
  if (visto) { $('#sigue').onclick = avanza; $('#sigue').focus({ preventScroll: true }); alTocar((n, t) => { destello(t); suena([{ n: [n] }]); }); return; }
  $$('.opcion').forEach(b => b.onclick = () => responde(b.dataset.r));
  alTocar(q.tipo === 'nota' ? responde : (n, t) => {
    S.toques.push(n); destello(t);
    const i = S.toques.length;
    if (n !== q.notas[i - 1]) return responde('mal');
    if (i === q.notas.length) return responde(q.buena);
    suena([{ n: [n], quien: 'a' }]); $('#msg').textContent = `Llevas ${i} de ${q.notas.length}`;
  });
  if (toca) suena(q.suena, ritmo(q));
}
function responde(r) {
  const { q } = S, bien = r === q.buena, carta = S.mazo[S.i];
  if (S.resp !== null) return;
  S.resp = r; P = Motor.apunta(P, q.clave, bien); guardaAqui();
  if (bien) { S.hechas++; if (!carta.otra) S.aciertos++; } else { S.mazo.push({ c: q.clave, otra: true }); if (!S.falladas.includes(q.clave)) S.falladas.push(q.clave); }
  leccion();
  if (q.tipo === 'nota') suena(bien ? [{ n: [r], quien: 'b' }] : [{ n: [r] }, { n: [q.buena], quien: 'b' }]);
  else if (q.tipo === 'mel') { const ultima = S.toques.at(-1); suena(bien ? [{ n: [ultima], quien: 'a' }] : [{ n: [ultima], quien: 'a' }, { n: [], quien: '' }, ...q.suena], .65); }
  else if (!bien) suena(q.suena, ritmo(q)); else suelta();
}
function avanza() {
  if (++S.i < S.mazo.length) { nuevaPregunta(); return leccion(true); }
  P = Motor.termina(P, S.l < 0 ? '' : S.z + '-' + S.l, S.aciertos); guardaAqui(); sube();
  F = { z: S.z, l: S.l, aciertos: S.aciertos, falladas: S.falladas }; S = null; fin();
}

// ---------- final ----------
const enPalabras = c => { const [t, d] = c.split(':'), x = Math.abs(+d); return t === 'nota' ? nota(+d).n : t === 'int' ? 'la ' + INTERVALOS[d].toLowerCase() : t === 'mel' ? `melodías de ${d}` : t === 'cmp' ? (x === 0 ? 'notas iguales' : x < 3 ? 'notas vecinas' : x < 5 ? 'saltos cortos' : 'saltos largos') : 'acorde ' + d; };
function fin() {
  V.p = 'fin'; suelta();
  const dias = Motor.racha(P);
  app.innerHTML = `<div class="fin"><img class="foto" src="rana.png" alt="Rana"><h1>${F.l < 0 ? 'Repaso terminado' : F.l === 5 ? 'Zona terminada' : 'Lección terminada'}</h1><div class="cifras"><div><b>${F.aciertos} de 10</b><span class="gris">a la primera</span></div><div><b>${dias}</b><span class="gris">${dias === 1 ? 'día' : 'días'} de racha</span></div></div>${F.falladas.length ? `<p class="gris" style="margin:0;max-width:300px;font-size:16px">Te ha costado: ${[...new Set(F.falladas.map(enPalabras))].join(', ')}. Te saldrá más veces.</p>` : ''}</div><div class="panel" style="margin-top:0"><button class="gordo" id="ya" style="width:100%">Seguir</button></div>`;
  $('#ya').onclick = () => { if (F.l === 5 && F.z < ZONAS.length - 1 && V.z === F.z) V.z++; mapa(true); };
  $('#ya').focus();
}

// ---------- piano libre ----------
function libre() {
  V.p = 'libre'; let base = 0;
  const mundo = app.dataset.mundo, m = MUNDOS[mundo];
  app.innerHTML = `<header class="fila" style="gap:4px">${salir}<h1>Piano libre</h1></header><div class="escena"><svg viewBox="0 0 390 320" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${m.escena}${mundo === 'bosque' ? m.suelo : m.piso(195, 252, 104, 34, m.pisos[0])}<g id="quien"></g></svg></div><div class="panel fila"><button class="redondo linea" style="padding:0;flex:none" id="baja" aria-label="Octava más grave">${flecha(-1)}</button><div class="crece" role="status" style="text-align:center"><div id="msg" style="font-size:24px;font-weight:700;line-height:1.15">Toca lo que quieras</div><div class="gris" id="sub" style="margin-top:3px"></div></div><button class="redondo linea" style="padding:0;flex:none" id="alza" aria-label="Octava más aguda">${flecha(1)}</button></div><div id="teclado"></div>`;
  const pon = n => { $('#quien').innerHTML = animal(mundo, 'a', 190, 256, 176 - n * 2.6, n === null ? TU : pinta(n)); };
  const pinto = () => {
    $('#teclado').innerHTML = piano({ base }); $('#sub').textContent = ['Octava grave', 'Octava central', 'Octava aguda'][base / 12 + 1];
    $('#baja').disabled = base < 0; $('#alza').disabled = base > 0; $$('#baja,#alza').forEach(b => b.style.opacity = b.disabled ? .35 : 1);
    alTocar((n, t) => { destello(t); pon(n); const k = nota(n); $('#msg').textContent = k.n2 ? `${k.n} o ${k.n2} (${k.l}, ${k.l2})` : nombre(n); suena([{ n: [n], quien: 'a' }]); });
  };
  $('#baja').onclick = () => { base -= 12; pinto(); }; $('#alza').onclick = () => { base += 12; pinto(); };
  $('#salir').onclick = () => { suelta(); mapa(true); };
  pon(null); pinto();
}

// ---------- arranque ----------
document.addEventListener('keydown', e => { if (V.p === 'mapa' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const b = $(e.key === 'ArrowLeft' ? '#antes' : '#luego'); if (!b.hidden) b.click(); } });
addEventListener('resize', () => { if (V.p === 'mapa') { const t = $('#zonas'); t.scrollLeft = V.z * t.clientWidth; } });
function arranca(d) {
  if (d?.V) { V = d.V; S = d.S; F = d.F; } else V.z = zonaActual();
  if (V.p === 'leccion' && S) leccion(); else if (V.p === 'fin' && F) fin(); else if (V.p === 'aprende') aprende(); else if (V.p === 'libre') { app.dataset.mundo = ZONAS[V.z].mundo; libre(); } else mapa();
  conecta();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ V, S, F }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);
}
