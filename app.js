{
const { ZONAS, INTERVALOS, CANCIONES, SONIDOS, nota } = Motor, { MUNDOS, OJOS, TU, PREMIOS, tu, animal, garza, libelula } = Dibujos;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], app = $('#app');
const GRIS = ['#8FA6A3', '#5C7573', '#DCE5E1'];
const EN_CLAUDE = !!window.claude, EN_WEB = !EN_CLAUDE && location.protocol.startsWith('http');
const pinta = n => { const { color, oscuro } = nota(n); return [color, oscuro, '#F8EFD8']; };
const nombre = n => `${nota(n).n}, ${nota(n).l}`;
const espera = ms => new Promise(r => setTimeout(r, ms));
let sal = null; // lo que hay que apagar al salir de una pantalla (micro, relojes...)
const entra = p => { V.p = p; sal?.(); sal = null; };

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
const mueve = quien => { for (const q of quien || '') { const e = $('#' + q); if (e) { e.classList.remove('canta'); e.getBoundingClientRect(); e.classList.add('canta'); } } };
// pasos: [{ n: [notas], quien: 'a' | 'b' | 'abc', t }]; `quien` es el que se mueve al cantar. Corta lo que sonara antes
async function suena(pasos, cada = 1.05) {
  suelta(); const mio = turno;
  try { await despierta(); } catch { return avisa('Este navegador no deja reproducir sonido.'); }
  if (mio !== turno) return;
  bus = ctx.createGain(); bus.connect(ctx.destination);
  const t0 = ctx.currentTime + .05;
  pasos.forEach((p, i) => {
    const t = p.t ?? i * cada;
    p.n.forEach(n => Sonido.toca(ctx, P.ajustes.sonido, n, t0 + t, p.n.length > 1 ? 1.8 : Math.max(1, cada), 1 / Math.sqrt(p.n.length), bus));
    relojes.push(setTimeout(() => mueve(p.quien), 50 + t * 1000));
  });
}
// Una tecla del piano libre: no corta las demás, para poder hacer acordes
async function pulsa(n) { try { await despierta(); } catch { return avisa('Este navegador no deja reproducir sonido.'); } if (!bus) { bus = ctx.createGain(); bus.connect(ctx.destination); } Sonido.toca(ctx, P.ajustes.sonido, n, ctx.currentTime + .005, 1.4, .8, bus); }
const ritmo = q => q.tipo === 'mel' ? .65 : q.tipo === 'arp' ? .7 : 1.05;
const avisa = t => { const e = $('#sub'); if (e) e.textContent = t; };

// ---------- progreso guardado ----------
const CAJA = 'estanque:v1'; // el nombre antiguo se queda para no perder lo guardado
let P = Motor.nuevo(), V = { p: 'mapa', z: 0, l: 0 }, S = null, F = null, nube = 'buscando';
try { P = Motor.limpia(JSON.parse(localStorage.getItem(CAJA))); } catch {}
const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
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
  if (!id) { clearTimeout(tarde); nube = EN_CLAUDE ? 'mal' : 'aqui'; return notaNube(); }
  ficha = db.doc(`data/users/${id}/progreso`);
  ficha.onSnapshot(s => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
    clearTimeout(tarde); nube = 'bien';
    const primera = guardado === undefined, antes = canon(P);
    guardado = s.exists ? canon(s.data()) : '';
    if (s.exists) P = Motor.junta(P, Motor.limpia(s.data()));
    guardaAqui();
    if (V.p === 'mapa' && antes !== canon(P)) { if (primera) V.z = zonaActual(); mapa(); } else notaNube();
    if (primera) sube();
  }, () => { clearTimeout(tarde); nube = 'mal'; ficha = null; notaNube(); });
}
const notaNube = () => { const e = $('#nube'); if (e) e.hidden = nube !== 'mal'; };
const cambia = (que) => { P = { ...P, ajustes: { ...P.ajustes, ...que, t: Date.now() } }; guardaAqui(); sube(); };
const ganado = i => i + '-5' in P.hechas;
const yo = (cara, fondo, attrs) => tu(cara, P.ajustes.puesto, fondo, attrs);

// ---------- piezas ----------
const trazo = (d, t = 24, g = 2) => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ASPA = trazo('M5 5 L19 19 M19 5 L5 19', 22, 2.6), OTRA = trazo('M4 12 A8 8 0 1 1 7 18 M4 6 V12 H10', 24, 2.2), PLAY = '<svg aria-hidden="true" width="14" height="16" viewBox="0 0 16 18" style="margin-right:9px;vertical-align:-1px"><path d="M2 2 L14 9 L2 16Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const flecha = d => trazo(d < 0 ? 'M15 5 L8 12 L15 19' : 'M9 5 L16 12 L9 19', 22, 2.8);
const cabecera = (titulo, encima = '') => `<header><div class="fila" style="gap:4px"><button class="redondo" id="salir" aria-label="Volver" style="margin-left:-13px">${ASPA}</button>${encima ? `<span class="gris" style="font-size:16px">${encima}</span></div><h1 style="margin-top:2px">${titulo}</h1>` : `<h1>${titulo}</h1></div>`}</header>`;
const letrero = (x, y, t) => { const w = Math.max(64, t.length * 9 + 22); return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="32" rx="9" fill="var(--fondo)"/><text x="${x}" y="${y + 22}" font-size="17" font-weight="600">${t}</text>`; };
const MENU = [['mapa', 'Camino', 'M6 20 a2.500 2.500 0 1 0 0 -.1 M8.500 19 H15 a3.500 3.500 0 0 0 0 -7 H9 a3.500 3.500 0 0 1 0 -7 H15 M18 7.500 a2.500 2.500 0 1 0 0 -.1'], ['practicar', 'Practicar', 'M9 18 V5 L19 3 V16 M9 18 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3 M19 16 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3'], ['oido', 'Mi oído', 'M4 20 V13 M10 20 V8 M16 20 V11 M22 20 V4'], ['perfil', 'Perfil', 'M12 12 a4 4 0 1 0 0 -8 a4 4 0 0 0 0 8 M4 21 a8 8 0 0 1 16 0']];
const PANTALLA = { mapa: () => mapa(), practicar: () => practicar(), oido: () => miOido(), perfil: () => perfil() };
const menu = () => `<nav>${MENU.map(([id, t, d]) => `<button data-ir="${id}" ${V.p === id ? 'aria-current="page"' : ''}>${trazo(d, 24, 2)}<span>${t}</span></button>`).join('')}</nav>`;
const enlazaMenu = () => $$('[data-ir]').forEach(b => b.onclick = () => { suelta(); PANTALLA[b.dataset.ir](); });

function piano({ base = 0, activas, colores = true, marcas = {} }) {
  const tecla = (s, negra, estilo) => {
    const n = base + s, k = nota(n), on = !activas || activas.includes(n);
    if (negra && !on) return `<button class="tecla negra" disabled aria-hidden="true" tabindex="-1" style="${estilo}"></button>`;
    const dentro = negra ? `<b>${k.l}</b>${k.n}<b>${k.l2}</b>${k.n2}` : `<span style="background:${on && colores ? k.color : 'transparent'}"><b>${k.l}</b>${k.n}</span>`;
    return `<button class="tecla ${negra ? 'negra' : ''} ${marcas[n] || ''}" data-n="${n}" ${on ? '' : 'disabled'} style="${estilo}" aria-label="${k.n}${negra ? ' o ' + k.n2 : ''}">${dentro}</button>`;
  };
  return `<div class="piano">${[0, 2, 4, 5, 7, 9, 11].map(s => tecla(s, false, '')).join('')}${NEGRAS.map(([s, i]) => tecla(s, true, `left:${(i * 100 / 7 - 5.2).toFixed(2)}%`)).join('')}</div>`;
}
const NEGRAS = [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]]; // semitono y entre qué blancas va
// Suena al apoyar el dedo, no al levantarlo; el clic sin dedo (detail 0) es el teclado
function alTocar(fn) {
  $$('.tecla[data-n]:not([disabled])').forEach(t => {
    t.onpointerdown = e => { if (!e.button) fn(+t.dataset.n, t); };
    t.onclick = e => { if (!e.detail) fn(+t.dataset.n, t); };
  });
}
const destello = t => { t.classList.add('toca'); setTimeout(() => t.classList.remove('toca'), 260); };

// ---------- camino ----------
const NODOS = [[105, 540], [270, 458], [112, 376], [250, 294], [110, 216], [250, 134]];
const zonaActual = () => { const z = ZONAS.findIndex((_, z) => ZONAS[z].lecciones.some((l, i) => !(z + '-' + i in P.hechas))); return z < 0 ? ZONAS.length - 1 : z; };
const abierta = (z, l) => l === 0 || z + '-' + (l - 1) in P.hechas || z + '-' + l in P.hechas;
function dibujaZona(z) {
  const zona = ZONAS[z], m = MUNDOS[zona.mundo], sig = Motor.siguiente(P, z);
  const nodos = zona.lecciones.map((l, i) => {
    const [x, y] = NODOS[i], hecha = z + '-' + i in P.hechas, ok = abierta(z, i), rx = i === sig ? 62 : i === 5 ? 56 : 48, ry = rx * .46, bajo = y + (i === sig ? 52 : 43);
    return `<g class="nodo" role="button" tabindex="0" data-l="${i}" aria-label="Lección ${i + 1}, ${l.nombre}, ${l.que}${hecha ? ', hecha' : ok ? '' : ', cerrada'}"><rect x="${x - 76}" y="${y - 36}" width="152" height="100" fill="transparent"/><ellipse class="aro" cx="${x}" cy="${y + 2}" rx="${rx + 9}" ry="${ry + 6}" fill="none" stroke="#F4E7B8" stroke-width="3" opacity="0"/>${m.piso(x, y, rx, ry, m.pisos[i === sig ? 1 : hecha ? 0 : 2])}${hecha && i !== sig && i !== 5 ? `<path d="M${x - 16} ${y} l11 10 l21 -20" fill="none" stroke="#0D2A31" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><path d="M${x - 16} ${y} l11 10 l21 -20" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<text x="${x}" y="${bajo}" font-size="17" font-weight="600">${l.nombre}</text><text x="${x}" y="${bajo + 17}" font-size="14.500" class="suave">${l.que}</text></g>`;
  }).join('');
  const [sx, sy] = NODOS[sig], final = sig === 5;
  return `<section class="zona" aria-label="${zona.nombre}"><svg viewBox="0 0 390 616" preserveAspectRatio="xMidYMax meet" overflow="visible">${m.mapa}<path d="M105 540 Q150 486 270 458 Q200 400 112 376 Q150 320 250 294 Q200 238 110 216 Q150 158 250 134" fill="none" stroke="#F4E7B8" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 13" opacity=".75"/>${nodos}<g pointer-events="none"><svg x="308" y="176" width="86" height="161" viewBox="0 0 160 300" overflow="visible">${garza}</svg><svg x="${final ? 272 : 200}" y="${final ? 78 : 88}" width="104" height="48" viewBox="0 0 166 76" overflow="visible">${m.sabio}</svg>${yo('normal', undefined, `x="${(final ? sx - 30 : sx) - 43}" y="${sy - 90}" width="86" height="86"`)}</g></svg></section>`;
}
function mapa(foco) {
  entra('mapa');
  const dias = Motor.racha(P);
  app.innerHTML = `<header class="fila">${yo('normal', undefined, 'width="56" height="56" style="flex:none" role="img" aria-label="Tu personaje"')}<div class="crece"><h1 id="titulo"></h1><div class="fila gris" style="gap:10px;margin-top:4px"><span id="cual" class="junto"></span><span class="fila" style="gap:4px" aria-hidden="true">${ZONAS.map((_, z) => `<span class="barra" style="width:13px;height:4px"><i style="width:${ZONAS[z].lecciones.filter((l, i) => z + '-' + i in P.hechas).length / 6 * 100}%"></i></span>`).join('')}</span></div></div><div class="fila junto" style="gap:6px;font-size:17px;font-weight:600" aria-label="Racha">${libelula}${dias}</div></header>
<div class="marco"><button class="redondo mueve" id="antes" style="left:10px" aria-label="Mundo anterior">${flecha(-1)}</button><button class="redondo mueve" id="luego" style="right:10px" aria-label="Mundo siguiente">${flecha(1)}</button><div id="zonas" tabindex="-1">${ZONAS.map((_, z) => dibujaZona(z)).join('')}</div></div><div class="panel" id="ficha"></div>${menu()}`;
  enlazaMenu();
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
  const { z, l } = V, zona = ZONAS[z], L = zona.lecciones[l], id = z + '-' + l, ok = abierta(z, l), sigue = S?.modo === 'leccion' && S.z === z && S.l === l, novato = !Object.keys(P.hechas).length;
  app.dataset.mundo = zona.mundo;
  $('#titulo').textContent = zona.nombre; $('#cual').textContent = `Mundo ${z + 1} de ${ZONAS.length}`;
  $('#antes').hidden = z === 0; $('#luego').hidden = z === ZONAS.length - 1;
  $$('.zona').forEach((s, i) => s.querySelectorAll('.aro').forEach((a, j) => a.setAttribute('opacity', i === z && j === l ? 1 : 0)));
  $('#ficha').innerHTML = `<div class="fila"><div class="crece"><div style="font-size:20px;font-weight:700;line-height:1.15">${L.nombre}</div><div class="gris" style="margin-top:3px">${!ok ? 'Termina antes la anterior' : sigue ? `Vas por la ${S.hechas + 1} de 10` : id in P.hechas ? (P.hechas[id] ? `Tu mejor: ${P.hechas[id]} de 10` : 'Superada en la prueba') : l === 5 && !ganado(z) ? `Premio: ${PREMIOS[z][0].toLowerCase()}` : 'Lección de 10 preguntas'}</div></div><button class="gordo" id="empezar" ${ok ? '' : 'disabled'}>${sigue ? 'Seguir' : id in P.hechas ? 'Repetir' : 'Empezar'}</button></div>${novato ? '<button class="linea ancho" id="nivel" style="margin-top:12px">¿Ya sabes algo? Haz la prueba de nivel</button>' : ''}<div class="gris" id="nube" style="margin-top:10px" hidden>Ahora mismo tu progreso solo se guarda en este navegador.</div>`;
  $('#empezar').onclick = () => sigue ? leccion() : aprende();
  if (novato) $('#nivel').onclick = () => nivel(0);
  notaNube();
}

// ---------- la garza explica ----------
function aprende() {
  entra('aprende');
  const { z, l } = V, zona = ZONAS[z], L = zona.lecciones[l], teclas = [...new Set(L.claves.flatMap(c => c.startsWith('nota:') ? [+c.slice(5)] : c.startsWith('mel:') ? [0, 2, 4, 5, 7] : []))];
  const m = MUNDOS[zona.mundo], ejemplos = [];
  if (!teclas.length) for (const c of L.claves) { const q = Motor.pregunta(c, L.claves, () => 0), t = q.opciones.find(o => o[0] === q.buena)[1]; if (!ejemplos.some(e => e.t === t)) ejemplos.push({ t, q }); }
  const abc = z === 1 && l === 0 ? `<div class="abc">${[9, 11, 0, 2, 4, 5, 7].map(n => `<span style="background:${nota(n).color}"><b>${nota(n).l}</b>${nota(n).n}</span>`).join('')}</div>` : '';
  app.innerHTML = `${cabecera(L.nombre, L.que[0].toUpperCase() + L.que.slice(1))}
<div class="escena"><svg viewBox="0 0 390 320" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${m.escena}<svg x="240" y="26" width="138" height="258" viewBox="0 0 160 300" overflow="visible">${garza}</svg></svg><div class="globo">${L.garza}</div></div>
<div class="panel fila"><span class="gris crece" id="sub">${teclas.length ? 'Toca las teclas y escúchalas.' : 'Toca y escucha un ejemplo.'}</span><button class="gordo" id="practicar">Practicar</button></div>${abc}
${teclas.length ? piano({ activas: teclas }) : `<div class="opciones" style="grid-template-columns:repeat(${ejemplos.length > 2 ? 3 : 2},1fr)">${ejemplos.map((e, i) => `<button class="opcion" data-i="${i}">${e.t}</button>`).join('')}</div>`}`;
  alTocar((n, t) => { destello(t); suena([{ n: [n] }]); });
  $$('.opcion').forEach(b => b.onclick = () => { const { q } = ejemplos[b.dataset.i]; suena(q.suena, ritmo(q)); });
  $('#salir').onclick = () => { suelta(); mapa(true); };
  $('#practicar').onclick = () => empieza({ modo: 'leccion', z, l, claves: L.claves });
}

// ---------- sesiones de preguntas ----------
// modo: leccion | repaso | dos (dos minutos) | dia (reto del día) | nivel (prueba) | reto (con un amigo)
const REPITE = ['leccion', 'repaso', 'dia'];
function empieza({ modo, z = V.z, l = -1, claves, mazo = Motor.baraja(claves, P.stats), ...mas }) {
  S = { modo, z, l, claves, mazo: mazo.map(c => c.c ? c : { c }), i: 0, hechas: 0, aciertos: 0, falladas: [], seguidas: 0, total: mazo.length, hasta: modo === 'dos' ? Date.now() + 120000 : 0, ...mas };
  nuevaPregunta(); leccion(true);
}
function nuevaPregunta() {
  const m = S.mazo[S.i];
  if (!m.q) { if (S.modo !== 'nivel' && !m.otra) m.c = Motor.ajusta(m.c, S.claves, P.stats, S.seguidas); m.q = Motor.pregunta(m.c, S.claves); }
  S.q = m.q; S.resp = null; S.toques = []; S.pista = false;
}
// Mezcla lo que fallas con lo que se le parece: si solo saliera lo fallado, sabrías la respuesta sin escuchar
function paraRepasar() {
  const lecc = ZONAS.flatMap(z => z.lecciones.slice(0, 5));
  return [...new Set(Motor.flojas(P.stats).flatMap(c => lecc.find(l => l.claves.includes(c))?.claves || []))];
}
const repasa = () => empieza({ modo: 'repaso', claves: paraRepasar() });
function dosMinutos() { const c = paraRepasar(), claves = c.length ? c : ZONAS[0].lecciones[0].claves; empieza({ modo: 'dos', claves, mazo: Motor.baraja(claves, P.stats, 1) }); }
function retoDelDia() { const c = 'mel:5', q = Motor.pregunta(c, [c], Motor.semilla('dia' + Motor.dia())); empieza({ modo: 'dia', z: 3, claves: [c], mazo: [{ c, q }] }); }
function nivel(z, pasadas = 0) { const claves = ZONAS[z].lecciones[5].claves; empieza({ modo: 'nivel', z, claves, mazo: ZONAS[z].lecciones.slice(0, 5).map(l => l.claves[Math.floor(Math.random() * l.claves.length)]), pasadas }); }
function reto(z, semilla, rival) { const claves = ZONAS[z].lecciones[5].claves, r = Motor.semilla(semilla); empieza({ modo: 'reto', z, claves, mazo: Motor.baraja(claves, {}, 10, r).map(c => ({ c, q: Motor.pregunta(c, claves, r) })), semilla, rival }); }

const ESCONDITE = { charca: 'entre los juncos', teatro: 'tras el telón', cine: 'en la pantalla', club: 'en el altavoz', bosque: 'entre las hojas' };
const PIDE = {
  nota: m => [`¿Qué nota canta escondida ${ESCONDITE[m]}?`, 'Primero suena do', 'Luego toca en el piano la nota escondida.'],
  cmp: () => ['¿Cómo es la segunda nota?', 'Suenan dos notas', 'Compara la segunda con la primera.'],
  int: () => ['¿Qué distancia hay entre las dos?', 'Suenan dos notas', 'Fíjate en lo largo que es el salto.'],
  arp: () => ['¿Es mayor o menor?', 'Tres notas y el acorde', 'Primero sueltas y luego a la vez.'],
  acorde: () => ['¿Es mayor o menor?', 'Suena un acorde', 'Quédate con la sensación.'],
  mel: () => ['Repite la melodía en el piano', 'Escucha y repite', 'Empieza siempre en do.']
};
const PISTA = { nota: 'Sube desde do hasta la nota escondida. Cuenta los pasos.', cmp: 'Va de la primera a la segunda, tecla a tecla.', int: 'Una melodía que empieza con este salto.', arp: 'Más despacio, nota a nota.', acorde: 'El acorde, nota a nota.', mel: 'La melodía, más despacio.' };
function veredicto(q, r) {
  const [a, b] = q.notas, bien = r === q.buena, de = `De ${nota(a).n} a ${nota(b).n}.`;
  if (q.tipo === 'nota') return bien ? [`Eso es: ${nota(b).n}, la ${nota(b).l}`, b === 0 ? 'La misma que la de referencia.' : `${b === 1 ? '1 medio paso' : b + ' medios pasos'} por encima de do.`] : [`Era ${nota(b).n}, la ${nota(b).l}`, `Tocaste ${nota(r).n}, que es más ${r > b ? 'aguda' : 'grave'}. Compáralas.`];
  if (q.tipo === 'cmp') { const t = { sube: 'más aguda', baja: 'más grave', igual: 'la misma' }[q.buena]; return [(bien ? 'Eso es, ' : 'Era ') + t, b === a ? `Las dos eran ${nota(a).n}.` : de]; }
  if (q.tipo === 'int') return [(bien ? 'Eso es, una ' : 'Era una ') + INTERVALOS[q.buena].toLowerCase(), bien ? de : `Dijiste ${INTERVALOS[r].toLowerCase()}. ${de}`];
  if (q.tipo === 'mel') return [bien ? 'Melodía perfecta' : `Fallaste en la nota ${S.toques.length}`, q.notas.map(n => nota(n).n).join(', ')];
  return [(bien ? 'Eso es, ' : 'Era ') + q.buena, q.buena === 'mayor' ? 'La nota de en medio está más alta: suena más luminoso.' : 'La nota de en medio está más baja: suena más oscuro.'];
}
function escena(q, visto) {
  const mundo = app.dataset.mundo, m = MUNDOS[mundo], [a, b] = q.notas;
  if (q.tipo === 'arp' || q.tipo === 'acorde') return m.escena + (mundo === 'charca' ? [66, 195, 324].map(x => m.piso(x, 252, 60, 22, m.pisos[0])).join('') : m.suelo) + q.notas.map((n, i) => animal(mundo, 'abc'[i], 62 + i * 130, 256, 122, visto ? pinta(n) : i % 2 ? TU : GRIS, false, i) + (visto ? letrero(66 + i * 129, 276, nota(n).n) : '')).join('');
  const [la, lb] = q.tipo === 'nota' ? [nombre(0), nombre(b)] : q.tipo === 'mel' ? ['tú', q.notas.map(n => nota(n).n).join(' ')] : visto ? [nota(a).n, nota(b).n] : ['1ª', '2ª'];
  const alto = Math.max(.72, Math.min(1.15, .95 - (b - a) * .025)); // cuanto más aguda, más pequeña
  return m.escena + m.suelo + animal(mundo, 'a', 95, 250, 182, q.tipo === 'mel' ? TU : q.tipo === 'nota' || visto ? pinta(a) : GRIS)
    + `<svg x="206" y="30" width="180" height="230" viewBox="0 0 180 230" overflow="visible"><g ${visto ? '' : 'id="b"'} class="susurra">${m.escondite.replace('OJOS', visto ? '' : OJOS)}</g></svg>`
    + (visto ? `<g class="asoma">${animal(mundo, 'b', 296, 250, 160 * (q.tipo === 'mel' ? .9 : alto), q.tipo === 'mel' ? pinta(4) : pinta(b), true, 2)}</g>` : '') + letrero(102, 280, la) + letrero(q.tipo === 'mel' && visto ? 280 : 296, 280, visto || q.tipo === 'cmp' || q.tipo === 'int' ? lb : '?');
}
function leccion(toca) {
  entra('leccion');
  const { q, resp, modo } = S, visto = resp !== null, bien = visto && resp === q.buena, reloj = modo === 'dos', cuenta = () => { const s = Math.max(0, Math.ceil((S.hasta - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  app.dataset.mundo = ZONAS[S.z].mundo;
  const [h, t, s] = visto ? [PIDE[q.tipo](app.dataset.mundo)[0], ...veredicto(q, resp)] : PIDE[q.tipo](app.dataset.mundo);
  const marcas = !visto ? {} : q.tipo === 'nota' ? { [resp]: 'mal', [q.buena]: 'bien' } : q.tipo === 'mel' && !bien ? { [S.toques.at(-1)]: 'mal', [q.notas[S.toques.length - 1]]: 'bien' } : {};
  const avance = reloj ? (S.hasta - Date.now()) / 1200 : REPITE.includes(modo) ? S.hechas / S.total * 100 : S.i / S.total * 100;
  app.innerHTML = `<header><div class="fila"><button class="redondo" id="salir" aria-label="Salir" style="margin-left:-13px">${ASPA}</button><div class="barra crece" role="progressbar" aria-label="Progreso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(avance)}"><i id="avance" style="width:${avance}%"></i></div><span class="gris" id="cuenta" style="font-size:16px">${reloj ? cuenta() : S.mazo[S.i].otra ? 'Otra vez' : modo === 'dia' ? 'Reto del día' : `${S.i + 1} de ${S.total}`}</span></div><h1 style="margin-top:4px">${h}</h1></header>
<div class="escena"><svg viewBox="0 0 390 326" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${escena(q, visto)}${visto ? `<g class="asoma2">${yo(bien ? 'feliz' : 'duda', bien ? '#4F8F5A' : '#8A4B45', 'x="140" y="-2" width="112" height="112"')}</g>` : ''}</svg>${visto || modo === 'nivel' ? '' : '<button class="linea pista" id="pista">Pista</button>'}</div>
<div class="panel fila"><div class="crece" role="status"><div id="msg" style="font-size:19px;font-weight:700;line-height:1.15">${t}</div><div class="gris" id="sub" style="margin-top:4px">${s}</div></div>${visto ? `<button class="redondo" id="oir" aria-label="Volver a escuchar">${OTRA}</button><button class="gordo" id="sigue">Seguir</button>` : `<button class="gordo" id="oir">${PLAY}Escuchar</button>`}</div>
${q.teclas ? piano({ activas: q.teclas, colores: modo === 'leccion' && S.l < 5, marcas }) : `<div class="opciones" style="grid-template-columns:repeat(${q.opciones.length > 4 || q.opciones.length === 3 ? 3 : 2},1fr)">${q.opciones.map(([id, n]) => `<button class="opcion ${visto && id === q.buena ? 'bien' : visto && id === resp ? 'mal' : ''}" data-r="${id}" ${visto ? 'disabled' : ''}>${n}</button>`).join('')}</div>`}`;
  if (reloj) { const id = setInterval(() => { $('#cuenta').textContent = cuenta(); $('#avance').style.width = Math.max(0, (S.hasta - Date.now()) / 1200) + '%'; }, 250); sal = () => clearInterval(id); }
  $('#salir').onclick = () => { suelta(); sube(); if (modo === 'leccion') mapa(true); else { S = null; practicar(); } };
  $('#oir').onclick = () => suena(q.suena, ritmo(q));
  if (visto) { $('#sigue').onclick = avanza; $('#sigue').focus({ preventScroll: true }); alTocar((n, t) => { destello(t); suena([{ n: [n] }]); }); return; }
  if ($('#pista')) $('#pista').onclick = () => { S.pista = true; avisa(PISTA[q.tipo]); suena(Motor.pista(q), q.tipo === 'mel' ? 1.1 : q.tipo === 'nota' || q.tipo === 'cmp' ? .5 : .6); };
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
  const { q, pista } = S, bien = r === q.buena, carta = S.mazo[S.i];
  if (S.resp !== null) return;
  S.resp = r;
  if (!pista) { P = Motor.apunta(P, q.clave, bien); guardaAqui(); S.seguidas = bien ? Math.max(1, S.seguidas + 1) : Math.min(-1, S.seguidas - 1); } // con pista no cuenta ni a favor ni en contra
  if (bien) { S.hechas++; if (!carta.otra && !pista) S.aciertos++; }
  else { if (!S.falladas.includes(q.clave)) S.falladas.push(q.clave); if (REPITE.includes(S.modo)) S.mazo.push({ c: q.clave, q: S.modo === 'dia' ? q : null, otra: true }); }
  leccion();
  if (q.tipo === 'nota') suena(bien ? [{ n: [r], quien: 'b' }] : [{ n: [r] }, { n: [q.buena], quien: 'b' }]);
  else if (q.tipo === 'mel') { const ultima = S.toques.at(-1); suena(bien ? [{ n: [ultima], quien: 'a' }] : [{ n: [ultima], quien: 'a' }, { n: [], quien: '' }, ...q.suena], .65); }
  else if (!bien) suena(q.suena, ritmo(q)); else suelta();
}
function avanza() {
  S.i++;
  if (S.modo === 'dos' && Date.now() < S.hasta) S.mazo.push({ c: Motor.baraja(S.claves, P.stats, 1)[0] });
  if (S.i < S.mazo.length) { nuevaPregunta(); return leccion(true); }
  const { modo, z, l, aciertos, falladas, semilla, rival } = S, premio = modo === 'leccion' && l === 5 && !ganado(z) ? z : -1;
  let { pasadas } = S;
  if (modo === 'nivel' && aciertos === 5) {
    pasadas++; P = { ...P, hechas: { ...Object.fromEntries([0, 1, 2, 3, 4].map(i => [z + '-' + i, 0])), ...P.hechas } }; guardaAqui();
    if (z < ZONAS.length - 1) return nivel(z + 1, pasadas);
  }
  P = Motor.termina(P, modo === 'leccion' ? z + '-' + l : '', aciertos);
  if (modo === 'dia') P.reto = Motor.dia();
  if (premio >= 0) P.ajustes = { ...P.ajustes, puesto: premio, t: Date.now() };
  guardaAqui(); sube();
  F = { modo, z, l, aciertos, total: modo === 'dos' ? S.i : S.total, intentos: S.i, falladas, premio, semilla, rival, pasadas }; S = null; fin();
}

// ---------- final ----------
const enPalabras = c => { const [t, d] = c.split(':'), x = Math.abs(+d); return t === 'nota' ? nota(+d).n : t === 'int' ? 'la ' + INTERVALOS[d].toLowerCase() : t === 'mel' ? `melodías de ${d}` : t === 'cmp' ? (x === 0 ? 'notas iguales' : x < 3 ? 'notas vecinas' : x < 5 ? 'saltos cortos' : 'saltos largos') : 'acorde ' + d; };
const lista = cs => [...new Set(cs.map(enPalabras))].join(', ');
function fin() {
  entra('fin'); suelta();
  const { modo, z, l, aciertos, total, intentos, falladas, premio, semilla, rival, pasadas } = F, dias = Motor.racha(P);
  app.dataset.mundo = ZONAS[z].mundo;
  const titulo = premio >= 0 ? `¡Premio! ${PREMIOS[premio][0]}` : modo === 'leccion' ? (l === 5 ? 'Mundo superado' : 'Lección terminada') : modo === 'dia' ? 'Reto del día superado' : modo === 'nivel' ? (pasadas ? `Te saltas ${pasadas === 1 ? 'un mundo' : pasadas + ' mundos'}` : 'Empiezas desde el principio') : modo === 'reto' ? (rival === undefined ? 'Reto listo para enviar' : aciertos > rival ? '¡Has ganado!' : aciertos === rival ? 'Empate' : 'Esta vez gana tu amigo') : modo === 'dos' ? 'Se acabó el tiempo' : 'Repaso terminado';
  const nota1 = premio >= 0 ? 'Ya lo llevas puesto. Puedes cambiarlo en tu perfil.' : modo === 'nivel' ? (pasadas ? 'Sus lecciones quedan abiertas. El repaso final sigue ahí: es el que da el premio.' : 'Es lo mejor para coger buena base. Vas a ir rápido.') : falladas.length ? `Te ha costado: ${lista(falladas)}. Te saldrá más veces.` : '';
  const cifra = modo === 'dia' ? `<b>${intentos}</b><span class="gris">${intentos === 1 ? 'intento' : 'intentos'}</span>` : modo === 'nivel' ? `<b>${pasadas} de 5</b><span class="gris">mundos</span>` : `<b>${aciertos} de ${total}</b><span class="gris">${modo === 'dos' ? 'aciertos' : 'a la primera'}</span>`;
  app.innerHTML = `<div class="fin">${yo('feliz', '#4F8F5A', 'class="retrato" role="img" aria-label="Tu personaje con el pulgar arriba"')}<h1>${titulo}</h1><div class="cifras"><div>${cifra}</div>${rival === undefined ? `<div><b>${dias}</b><span class="gris">${dias === 1 ? 'día' : 'días'} de racha</span></div>` : `<div><b>${rival} de 10</b><span class="gris">tu amigo</span></div>`}</div>${nota1 ? `<p class="gris" style="margin:0;max-width:310px;font-size:16px">${nota1}</p>` : ''}<div class="gris" id="sub" role="status"></div></div><div class="panel" style="margin-top:0;display:grid;gap:10px">${modo === 'reto' && EN_WEB ? '<button class="gordo" id="enviar">Enviar reto</button>' : ''}<button class="${modo === 'reto' && EN_WEB ? 'linea' : 'gordo'}" id="ya">Seguir</button></div>`;
  $('#ya').onclick = () => { if (modo === 'leccion' && l === 5 && z < ZONAS.length - 1 && V.z === z) V.z++; if (modo === 'nivel') V.z = Math.min(pasadas, ZONAS.length - 1); if (modo === 'leccion' || modo === 'nivel') mapa(true); else practicar(); };
  if ($('#enviar')) $('#enviar').onclick = async () => {
    const url = `${location.origin}${location.pathname}#reto-${z}-${semilla}-${aciertos}`, text = `He acertado ${aciertos} de 10 en Oído Fino. ¿Me superas?`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); avisa('Enlace copiado. Pégalo donde quieras.'); } } catch (e) { if (e.name !== 'AbortError') avisa(url); }
  };
  $(modo === 'reto' && EN_WEB ? '#enviar' : '#ya').focus();
}

// ---------- practicar ----------
const pagina = (titulo, dentro) => { app.dataset.mundo = ZONAS[V.z].mundo; app.innerHTML = `<header><h1>${titulo}</h1></header><div class="pagina">${dentro}</div>${menu()}`; enlazaMenu(); };
function practicar() {
  entra('practicar');
  const hoy = P.reto === Motor.dia(), hayFallos = Motor.flojas(P.stats).length;
  const cosas = [
    ['Dos minutos', 'Una sesión rápida con lo que más te cuesta', 'M12 7 V13 L16 15 M12 22 a9 9 0 1 0 0 -18 a9 9 0 0 0 0 18 M9 1.500 H15', dosMinutos],
    hayFallos && ['Repasar fallos', lista(Motor.flojas(P.stats)), 'M4 12 A8 8 0 1 1 7 18 M4 6 V12 H10', repasa],
    ['Reto del día', hoy ? 'Hecho por hoy. Mañana hay otra' : 'Una melodía nueva cada día', hoy ? 'M4 12.500 L10 18 L20 6' : 'M5 5 H19 V20 H5Z M5 10 H19 M9 2.500 V6 M15 2.500 V6', retoDelDia],
    navigator.mediaDevices && !EN_CLAUDE && ['Canta la nota', 'El micro te dice si te quedas corto o te pasas', 'M12 15 a4 4 0 0 0 4 -4 V6 a4 4 0 0 0 -8 0 V11 a4 4 0 0 0 4 4 M5 11 a7 7 0 0 0 14 0 M12 18 V22', canta],
    window.speechSynthesis && ['Solo escuchar', 'Suena, piensas y una voz dice cuál era', 'M4 14 V12 a8 8 0 0 1 16 0 V14 M4 14 h3 v6 h-3Z M17 14 h3 v6 h-3Z', escuchar],
    ['Piano libre', 'Toca lo que quieras y grábalo', 'M3 5 H21 V19 H3Z M9 5 V14 M15 5 V14 M9 14 V19 M15 14 V19', libre],
    ['Canciones de referencia', 'Una melodía para recordar cada intervalo', 'M9 18 V6 L20 3 V15 M9 18 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3 M20 15 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3', canciones],
    EN_WEB && ['Reta a un amigo', `Diez preguntas de ${ZONAS[V.z].que}, las mismas para los dos`, 'M8 11 a3.500 3.500 0 1 0 0 -7 a3.500 3.500 0 0 0 0 7 M2 20 a6 6 0 0 1 12 0 M17 11 a3 3 0 1 0 0 -6 M17 14 a5.500 5.500 0 0 1 5 6', () => reto(V.z, Math.floor(Math.random() * 1e8).toString(36))],
    ['Prueba de nivel', 'Sáltate los mundos que ya domines', 'M4 20 H9 V15 H14 V10 H19 V4', () => nivel(0)]
  ].filter(Boolean);
  pagina('Practicar', `<div class="lista">${cosas.map(([t, d, i], k) => `<button data-k="${k}"><span class="icono">${trazo(i, 24, 2)}</span><span class="crece"><b>${t}</b><span class="gris">${d}</span></span>${flecha(1)}</button>`).join('')}</div>`);
  $$('[data-k]').forEach(b => b.onclick = cosas[b.dataset.k][3]);
}

function canciones() {
  entra('canciones');
  app.innerHTML = `${cabecera('Canciones de referencia')}<div class="pagina"><p class="gris" style="margin:0 0 14px;font-size:16px">Cuando oigas un salto, prueba a tararear cuál de estas empieza igual.</p><div class="lista">${Object.entries(CANCIONES).map(([i, [t]]) => `<button data-i="${i}"><span class="icono">${trazo('M8 5 L19 12 L8 19Z', 22, 2)}</span><span class="crece"><b>${INTERVALOS[i]}</b><span class="gris">${t}</span></span></button>`).join('')}</div></div>`;
  $$('[data-i]').forEach(b => b.onclick = () => suena(CANCIONES[b.dataset.i][1].map(n => ({ n: [n] })), .5));
  $('#salir').onclick = () => { suelta(); practicar(); };
}

function escuchar() {
  entra('escuchar');
  let z = V.z, vivo = 0, cerrojo;
  const voz = speechSynthesis, dice = q => q.tipo === 'nota' ? nota(q.buena).n.replace('#', ' sostenido') : q.tipo === 'int' ? INTERVALOS[q.buena] : q.tipo === 'cmp' ? q.opciones.find(o => o[0] === q.buena)[1] : q.buena;
  const di = t => new Promise(ok => { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.voice = voz.getVoices().find(v => v.lang.startsWith('es')) || null; u.onend = u.onerror = ok; setTimeout(ok, 4000); voz.speak(u); });
  const para = () => { vivo++; suelta(); voz.cancel(); cerrojo?.release().catch(() => {}); cerrojo = null; };
  async function anda() {
    const mio = ++vivo, sigo = () => mio === vivo, claves = ZONAS[z].lecciones[5].claves.filter(c => !c.startsWith('mel'));
    navigator.wakeLock?.request('screen').then(c => sigo() ? cerrojo = c : c.release(), () => {});
    while (sigo()) {
      const q = Motor.pregunta(Motor.baraja(claves, P.stats, 1)[0], claves);
      $('#msg').textContent = 'Escucha'; $('#sub').textContent = PIDE[q.tipo](ZONAS[z].mundo)[0].replace(/ escondida.*/, '?');
      suena(q.suena, ritmo(q)); await espera(q.suena.length * ritmo(q) * 1000 + 3200); if (!sigo()) return;
      const t = dice(q); $('#msg').textContent = t[0].toUpperCase() + t.slice(1); $('#sub').textContent = 'Era esa'; await di(t); await espera(1300);
    }
  }
  const pinto = () => {
    app.dataset.mundo = ZONAS[z].mundo; const m = MUNDOS[ZONAS[z].mundo];
    app.innerHTML = `${cabecera('Solo escuchar')}<div class="escena"><svg viewBox="0 0 390 320" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${m.escena}${m.suelo}${animal(ZONAS[z].mundo, 'a', 95, 250, 170, pinta(0))}<g>${animal(ZONAS[z].mundo, 'b', 296, 250, 150, pinta(7), true, 2)}</g></svg></div><div class="panel"><div role="status" style="text-align:center;min-height:62px"><div id="msg" style="font-size:26px;font-weight:700;line-height:1.15">Sin tocar la pantalla</div><div class="gris" id="sub" style="margin-top:4px">Suena, tienes tres segundos y una voz lo dice.</div></div><button class="gordo ancho" id="marcha" style="margin-top:12px">Empezar</button><div class="chips" style="margin-top:14px" role="group" aria-label="Qué quieres escuchar">${ZONAS.map((x, i) => `<button data-z="${i}" aria-pressed="${i === z}">${x.que[0].toUpperCase() + x.que.slice(1).replace(' y melodías', '')}</button>`).join('')}</div></div>`;
    let on = false;
    $('#marcha').onclick = e => { on = !on; e.target.textContent = on ? 'Parar' : 'Empezar'; if (on) anda(); else { para(); $('#msg').textContent = 'En pausa'; } };
    $$('[data-z]').forEach(b => b.onclick = () => { para(); z = +b.dataset.z; pinto(); });
    $('#salir').onclick = practicar;
  };
  sal = para; pinto();
}

function canta() {
  entra('canta');
  const sabidas = [...new Set(ZONAS[1].lecciones.flatMap((l, i) => '1-' + i in P.hechas ? l.claves : []))].map(c => +c.slice(5)), notas = Motor.baraja((sabidas.length > 2 ? sabidas : [0, 4, 7]).map(String), {}, 5).map(Number);
  let i = 0, flujo, oreja, reloj, sordo = 0, dentro = 0;
  const m = MUNDOS[app.dataset.mundo];
  app.innerHTML = `${cabecera('Canta la nota')}<div class="escena"><svg viewBox="0 0 390 320" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${m.escena}<rect x="40" y="128" width="310" height="44" rx="22" fill="#F4E7B8" opacity=".25"/><path d="M40 150 H350" stroke="#F4E7B8" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/><g id="bola" style="transition:transform .12s" transform="translate(0 0)" opacity=".35"><circle cx="195" cy="150" r="20" fill="#F4E7B8" stroke="#0D2A31" stroke-width="4"/></g></svg></div><div class="panel"><div role="status" style="text-align:center;min-height:66px"><div id="msg" style="font-size:26px;font-weight:700;line-height:1.15">Canta con la app</div><div class="gris" id="sub" style="margin-top:4px">Suena un do y tú cantas la nota que te pida, en la octava que te salga cómoda. El sonido no sale de tu móvil.</div></div><button class="gordo ancho" id="marcha" style="margin-top:12px">Encender el micro</button><button class="linea ancho" id="ayuda" style="margin-top:10px" hidden>Oír la nota</button></div>`;
  const toca = (...ns) => { suena(ns.map(n => ({ n: [n] })), .9); sordo = Date.now() + ns.length * 900 + 500; };
  const apaga = () => { clearInterval(reloj); flujo?.getTracks().forEach(t => t.stop()); flujo = null; };
  const pide = () => { dentro = 0; $('#msg').textContent = `Canta ${nombre(notas[i])}`; avisa(`${i + 1} de ${notas.length}. Acabas de oír do.`); $('#ayuda').hidden = false; toca(0); };
  const mira = () => {
    if (Date.now() < sordo) return;
    const x = new Float32Array(4096); oreja.getFloatTimeDomainData(x);
    const f = Motor.escucha(x, ctx.sampleRate), bola = $('#bola');
    bola.setAttribute('opacity', f ? 1 : .35);
    if (!f) { dentro = Math.max(0, dentro - 1); return; }
    const d = Motor.desvio(f, notas[i]);
    bola.style.transform = `translateY(${-d * 22}px)`;
    if (Math.abs(d) < .5) { dentro++; avisa('Ahí, aguanta'); } else { dentro = 0; avisa(d < 0 ? 'Te quedas corto: sube un poco' : 'Te pasas: baja un poco'); }
    if (dentro < 10) return;
    i++; toca(notas[i - 1]); $('#msg').textContent = '¡Clavada!'; avisa('Esta era.');
    if (i < notas.length) { sordo += 1200; setTimeout(() => { if (flujo) pide(); }, 1600); return; }
    apaga(); P = Motor.termina(P, '', 0); guardaAqui(); sube(); $('#msg').textContent = '¡Las cinco!'; avisa('Micro apagado.'); $('#ayuda').hidden = true; $('#marcha').hidden = false; $('#marcha').textContent = 'Otra ronda'; $('#marcha').onclick = canta;
  };
  $('#marcha').onclick = async () => {
    try {
      await despierta();
      const f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (V.p !== 'canta') return f.getTracks().forEach(t => t.stop());
      flujo = f; oreja = ctx.createAnalyser(); oreja.fftSize = 4096; ctx.createMediaStreamSource(f).connect(oreja);
      $('#marcha').hidden = true; reloj = setInterval(mira, 70); pide();
    } catch { avisa('No he podido usar el micro. Dale permiso en los ajustes del navegador y vuelve a probar.'); }
  };
  $('#ayuda').onclick = () => toca(0, notas[i]);
  $('#salir').onclick = () => { suelta(); practicar(); };
  sal = apaga;
}

// ---------- piano libre ----------
let toma = []; try { toma = JSON.parse(localStorage.getItem('estanque:toma')) || []; } catch {}
function libre() {
  entra('libre'); let base = 0, t0 = 0;
  const mundo = app.dataset.mundo, m = MUNDOS[mundo];
  app.innerHTML = `${cabecera('Piano libre')}<div class="escena"><svg viewBox="0 0 390 320" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${m.escena}${mundo === 'charca' ? m.piso(195, 252, 104, 34, m.pisos[0]) : m.suelo}<g id="quien"></g></svg></div><div class="panel"><div class="fila"><button class="redondo linea" style="padding:0;flex:none" id="baja" aria-label="Octava más grave">${flecha(-1)}</button><div class="crece" role="status" style="text-align:center"><div id="msg" style="font-size:22px;font-weight:700;line-height:1.15">Toca lo que quieras</div><div class="gris" id="sub" style="margin-top:3px"></div></div><button class="redondo linea" style="padding:0;flex:none" id="alza" aria-label="Octava más aguda">${flecha(1)}</button></div><div class="fila" style="margin-top:12px"><button class="linea" id="graba">Grabar</button><button class="linea" id="oye">Oír lo grabado</button></div></div><div id="teclado"></div>`;
  const pon = n => { $('#quien').innerHTML = animal(mundo, 'a', 190, 254, 176 - n * 2.6, n === null ? TU : pinta(n)); };
  const pinto = () => {
    $('#teclado').innerHTML = piano({ base }); $('#sub').textContent = ['Octava grave', 'Octava central', 'Octava aguda'][base / 12 + 1];
    $('#baja').disabled = base < 0; $('#alza').disabled = base > 0; $('#oye').disabled = !toma.length;
    alTocar((n, t) => { destello(t); pon(n); const k = nota(n); $('#msg').textContent = k.n2 ? `${k.n} o ${k.n2} (${k.l}, ${k.l2})` : nombre(n); pulsa(n); mueve('a'); if (t0 && toma.length < 500) toma.push({ n: [n], t: (Date.now() - t0) / 1000 }); });
  };
  $('#baja').onclick = () => { base -= 12; pinto(); }; $('#alza').onclick = () => { base += 12; pinto(); };
  const acaba = () => { if (!t0) return; t0 = 0; if (toma[0]) { const d = toma[0].t; toma.forEach(x => x.t -= d); } try { localStorage.setItem('estanque:toma', JSON.stringify(toma)); } catch {} };
  $('#graba').onclick = e => { if (t0) { acaba(); e.target.textContent = 'Grabar'; $('#oye').disabled = !toma.length; } else { suelta(); toma = []; t0 = Date.now(); e.target.textContent = 'Parar'; $('#oye').disabled = true; } };
  $('#oye').onclick = () => suena(toma);
  $('#salir').onclick = () => { suelta(); practicar(); };
  sal = acaba; pon(null); pinto();
}

// ---------- mi oído ----------
function miOido() {
  entra('oido');
  const suma = f => { const t = [0, 0]; for (const [c, s] of Object.entries(P.stats)) if (f(c)) { t[0] += s.n; t[1] += Motor.buenas(s); } return t; };
  const pct = ([n, b]) => n ? Math.round(b / n * 100) : null, linea = (t, f) => { const p = pct(suma(f)); return p === null ? '' : `<div class="medida"><span>${t}</span><span class="barra"><i style="width:${p}%"></i></span><b>${p}%</b></div>`; };
  const bloque = (t, filas) => filas.join('') ? `<h2>${t}</h2>${filas.join('')}` : '';
  const tecla = (n, negra, estilo) => { const p = pct(suma(c => c === 'nota:' + n)), k = nota(n); return `<div class="${negra ? 'mn' : 'mb'}" style="${estilo}" role="img" aria-label="${k.n}: ${p === null ? 'sin practicar' : p + ' por ciento'}"><i style="height:${p ?? 0}%;background:${k.color}"></i><span>${p === null ? '' : p + (negra ? '' : '%')}${negra ? '' : `<b>${k.n}</b>`}</span></div>`; };
  const semana = [...Array(7)].map((_, i) => { const h = new Date(), d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 6 + i); return { l: 'DLMXJVS'[d.getDay()], v: P.dias[Motor.dia(d)] || [0, 0] }; }), max = Math.max(1, ...semana.map(d => d.v[0])), flojas = Motor.flojas(P.stats);
  const lejos = (a, b) => c => { const x = Math.abs(+c.slice(4)); return c.startsWith('cmp:') && x >= a && x <= b; };
  pagina('Mi oído', !Object.keys(P.stats).length ? `<div class="vacio">${yo('normal', undefined, 'width="150" height="150" aria-hidden="true"')}<p>Aquí verás qué notas dominas y cuáles se te resisten. Haz tu primera lección y vuelve.</p><button class="gordo" data-ir="mapa">Ir al camino</button></div>`
    : `${flojas.length ? `<div class="aviso"><div class="crece"><b>Se te resisten</b><span class="gris">${lista(flojas)}</span></div><button class="gordo" id="ya">Practicar</button></div>` : ''}
<h2>Notas</h2><div class="mapa">${[0, 2, 4, 5, 7, 9, 11].map(n => tecla(n, false, '')).join('')}${NEGRAS.map(([n, i]) => tecla(n, true, `left:${(i * 100 / 7 - 5.2).toFixed(2)}%`)).join('')}</div>
<h2>Esta semana</h2><div class="semana">${semana.map(d => `<div><span>${d.v[0] || ''}</span><i style="height:${d.v[0] / max * 90}px"></i><b>${d.l}</b></div>`).join('')}</div><p class="gris" style="margin:8px 0 0">Preguntas contestadas cada día</p>
${bloque('Agudas y graves', [linea('Saltos largos', lejos(5, 12)), linea('Saltos cortos', lejos(3, 4)), linea('Notas vecinas', lejos(1, 2)), linea('La misma nota', lejos(0, 0))])}
${bloque('Intervalos', Object.entries(INTERVALOS).map(([i, t]) => linea(t, c => c === 'int:' + i)))}
${bloque('Acordes y melodías', [linea('Mayor', c => /^(arp|acorde):mayor/.test(c)), linea('Menor', c => /^(arp|acorde):menor/.test(c)), linea('Melodías', c => c.startsWith('mel:'))])}`);
  if ($('#ya')) $('#ya').onclick = repasa;
}

// ---------- perfil ----------
let instala = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instala = e; if (V.p === 'perfil') perfil(); });
addEventListener('appinstalled', () => { instala = null; if (V.p === 'perfil') perfil(); });
function perfil(aviso = '') {
  entra('perfil');
  const hechas = Object.keys(P.hechas).length, total = Object.values(P.stats).reduce((s, x) => s + x.n, 0), dias = Motor.racha(P);
  pagina('Perfil', `<div class="yo">${yo('normal', undefined, 'width="150" height="150" role="img" aria-label="Tu personaje"')}<div class="cifras chicas"><div><b>${dias}</b><span class="gris">${dias === 1 ? 'día' : 'días'} de racha</span></div><div><b>${hechas}<small> de 30</small></b><span class="gris">lecciones</span></div><div><b>${total}</b><span class="gris">respuestas</span></div></div></div>
${instala ? '<button class="gordo ancho" id="instala" style="margin-top:16px">Instalar en este móvil</button>' : ''}
<h2>Premios</h2><div class="premios">${PREMIOS.map(([t], i) => `<button data-i="${i}" ${ganado(i) ? `aria-pressed="${P.ajustes.puesto === i}"` : 'disabled'}>${tu('normal', i, ganado(i) ? '#3A7C7C' : 'var(--raya)', 'width="76" height="76" aria-hidden="true"')}<b>${t}</b><span class="gris">${ganado(i) ? (P.ajustes.puesto === i ? 'Puesto' : 'Tocar para ponértelo') : ZONAS[i].nombre}</span></button>`).join('')}</div>
<h2>Sonido</h2><div class="chips" role="group" aria-label="Sonido">${SONIDOS.map(([id, t]) => `<button data-s="${id}" aria-pressed="${P.ajustes.sonido === id}">${t}</button>`).join('')}</div>
${EN_CLAUDE ? '' : `<h2>Copia de seguridad</h2><p class="gris" style="margin:0 0 12px">Tu progreso vive solo en este móvil. Guarda una copia por si lo cambias o borras los datos.</p><div class="fila"><button class="linea" id="copia">Guardar copia</button><button class="linea" id="trae">Recuperar copia</button></div><input type="file" id="archivo" accept=".json,application/json" hidden aria-label="Archivo de copia">`}<p class="gris" id="sub" role="status" style="margin:12px 0 0">${aviso}</p>`);
  $$('.premios [data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i, y = $('.pagina').scrollTop; cambia({ puesto: P.ajustes.puesto === i ? -1 : i }); perfil(); $('.pagina').scrollTop = y; });
  $$('[data-s]').forEach(b => b.onclick = () => { cambia({ sonido: b.dataset.s }); $$('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); suena([0, 4, 7].map(n => ({ n: [n] })), .45); });
  if ($('#instala')) $('#instala').onclick = () => { instala.prompt(); instala = null; perfil(); };
  if (EN_CLAUDE) return;
  $('#copia').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(P)], { type: 'application/json' })); a.download = `oido-fino-${Motor.dia()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); avisa('Copia guardada en tus descargas.'); };
  $('#trae').onclick = () => $('#archivo').click();
  $('#archivo').onchange = async e => {
    let c; try { c = Motor.limpia(JSON.parse(await e.target.files[0].text())); } catch { return avisa('Ese archivo no es una copia de Oído Fino.'); }
    if (!Object.keys(c.hechas).length && !Object.keys(c.stats).length) return avisa('Ese archivo no es una copia de Oído Fino.');
    P = Motor.junta(P, c); guardaAqui(); sube(); perfil('Copia recuperada. Se ha juntado con lo que ya tenías.');
  };
}

// ---------- arranque ----------
document.addEventListener('keydown', e => { if (V.p === 'mapa' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const b = $(e.key === 'ArrowLeft' ? '#antes' : '#luego'); if (!b.hidden) b.click(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && (V.p === 'canta' || V.p === 'escuchar')) { suelta(); practicar(); } }); // nada de micro ni bucles en segundo plano
addEventListener('resize', () => { if (V.p === 'mapa') { const t = $('#zonas'); t.scrollLeft = V.z * t.clientWidth; } });
function retado() { // enlace #reto-mundo-semilla-aciertos
  const m = /^#reto-([0-4])-([a-z0-9]{1,8})-(10|\d)$/.exec(location.hash); if (!m) return false;
  history.replaceState(null, '', location.pathname);
  entra('retado'); V.z = +m[1]; app.dataset.mundo = ZONAS[V.z].mundo;
  app.innerHTML = `<div class="fin">${yo('normal', undefined, 'class="retrato" aria-hidden="true"')}<h1>Te han retado</h1><p class="gris" style="margin:0;max-width:300px;font-size:17px">Tu amigo acertó ${m[3]} de 10 en ${ZONAS[V.z].que}. Te tocan las mismas preguntas.</p></div><div class="panel" style="margin-top:0;display:grid;gap:10px"><button class="gordo" id="va">Acepto</button><button class="linea" id="no">Ahora no</button></div>`;
  $('#va').onclick = () => reto(V.z, m[2], +m[3]); $('#no').onclick = () => mapa(true);
  return true;
}
function arranca(d) {
  if (d?.V) { V = d.V; S = d.S; F = d.F; } else V.z = zonaActual();
  app.dataset.mundo = ZONAS[V.z].mundo;
  if (!retado()) (V.p === 'leccion' && S ? leccion : V.p === 'fin' && F ? fin : { aprende, libre, canciones, ...PANTALLA }[V.p] || (V.p === 'mapa' ? mapa : practicar))();
  conecta();
}
addEventListener('hashchange', retado);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ V, S, F }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);
}
