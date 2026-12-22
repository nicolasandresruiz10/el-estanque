{
const { ZONAS, INTERVALOS, CANCIONES, SONIDOS, nota } = Motor, { PREMIOS, defs, fondo, figura, foco, tu } = Dibujos, { llave } = Motor;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], app = $('#app');
const EN_CLAUDE = !!window.claude, EN_WEB = !EN_CLAUDE && location.protocol.startsWith('http');
const nombre = n => `${nota(n).n}, ${nota(n).l}`;
const espera = ms => new Promise(r => setTimeout(r, ms));
let sal = null; // lo que hay que apagar al salir de una pantalla (micro, relojes...)
// La barra de arriba del móvil coge el color de la pantalla
const tinta = () => { const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(app).backgroundColor; };
const entra = (p, blanca) => { V.p = p; sal?.(); sal = null; app.className = blanca ? 'blanca' : ''; requestAnimationFrame(tinta); };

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
let P = Motor.nuevo(), V = { p: 'inicio', z: 0, l: 0 }, S = null, F = null, nube = 'buscando';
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
    if (/^(inicio|mapa)$/.test(V.p) && antes !== canon(P)) { if (primera) V.z = zonaActual(); PANTALLA[V.p](); } else notaNube();
    if (primera) sube();
  }, () => { clearTimeout(tarde); nube = 'mal'; ficha = null; notaNube(); });
}
const notaNube = () => { const e = $('#nube'); if (e) e.hidden = nube !== 'mal'; };
const cambia = (que) => { P = { ...P, ajustes: { ...P.ajustes, ...que, t: Date.now() } }; guardaAqui(); sube(); };
const ganado = i => i >= 0 && llave(i, 5) in P.hechas;
const yo = (cara, attrs) => tu(cara, ganado(P.ajustes.puesto) ? P.ajustes.puesto : -1, attrs);
const LECCIONES = ZONAS.length * 6;
document.body.insertAdjacentHTML('afterbegin', defs);

// ---------- piezas ----------
const trazo = (d, t = 24, g = 2) => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ASPA = trazo('M5 5 L19 19 M19 5 L5 19', 20, 2.8), OTRA = trazo('M4 12 A8 8 0 1 1 7 18 M4 6 V12 H10', 24, 2.2), PLAY = trazo('M8 5 L19 12 L8 19Z', 28, 2.6), HECHO = trazo('M5 12.500 L10 17.500 L19 7', 22, 3.2);
const RELOJ = 'M12 8 V13 L15 15 M12 21 a8 8 0 1 0 0 -16 a8 8 0 0 0 0 16 M9 2 H15';
const COLOR = { 0: '#FFC247', 2: '#FF9A5C', 4: '#FF9FAE', 5: '#F2647C', 7: '#BBA9FF', 9: '#7FA6FF', 11: '#45CCC3' }; // un color por nota blanca
const flecha = d => trazo(d < 0 ? 'M15 5 L8 12 L15 19' : 'M9 5 L16 12 L9 19', 20, 2.4);
const cabecera = (titulo, encima = '') => `<header class="fila"><button class="redondo" id="salir" aria-label="Volver">${ASPA}</button><div class="crece"><h1 class="medio">${titulo}</h1>${encima ? `<div>${encima}</div>` : ''}</div></header>`;
const sala = (mundo, encima) => `<svg viewBox="0 0 390 326" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${fondo(mundo)}<rect x="-900" y="-900" width="2200" height="2200" fill="#1A0D33" opacity=".2"/>${encima}</svg>`;
const letrero = (x, y, t, oscuro) => { const w = Math.max(52, t.length * 9 + 26); return `<rect x="${x - w / 2}" y="${y}" width="${w}" height="32" rx="16" fill="${oscuro ? '#1D1830' : '#fff'}"/><text x="${x}" y="${y + 21.500}" font-size="17" font-weight="700" fill="${oscuro ? '#fff' : '#1D1830'}">${t}</text>`; };
const maqueta = (mundo, attrs = '') => `<img src="maqueta-${mundo}.webp" alt="" ${attrs}>`;
const MENU = [['inicio', 'Inicio', 'M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4Z'], ['mapa', 'Mundos', 'M12 3 L21 8 V16 L12 21 L3 16 V8Z M3 8 L12 13 L21 8 M12 13 V21'], ['practicar', 'Practicar', 'M9 18 V5 L19 3 V16 M9 18 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3 M19 16 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3'], ['perfil', 'Yo', 'M12 12 a4 4 0 1 0 0 -8 a4 4 0 0 0 0 8 M4 21 a8 8 0 0 1 16 0']];
const PANTALLA = { inicio: () => inicio(), mapa: () => mapa(), practicar: () => practicar(), perfil: () => perfil() };
const menu = () => `<nav>${MENU.map(([id, t, d]) => `<button data-ir="${id}" ${V.p === id ? 'aria-current="page"' : ''}>${trazo(d, 24, 2)}<span>${t}</span></button>`).join('')}</nav>`;
const enlazaMenu = () => $$('[data-ir]').forEach(b => b.onclick = () => { suelta(); PANTALLA[b.dataset.ir](); });
const NUBE = '<div class="gris" id="nube" hidden>Ahora mismo tu progreso solo se guarda en este navegador.</div>';

function piano({ base = 0, activas, marcas = {} }) {
  const tecla = (s, negra, estilo) => {
    const n = base + s, k = nota(n), on = !activas || activas.includes(n);
    if (negra && !on) return `<button class="tecla negra" disabled aria-hidden="true" tabindex="-1" style="${estilo}"></button>`;
    const dentro = negra ? `<b>${k.l}</b>${k.n}<b>${k.l2}</b>${k.n2}` : `<b>${k.l}</b>${k.n}`;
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

// ---------- inicio ----------
const hecha = (z, l) => llave(z, l) in P.hechas;
// Un mundo superado en la prueba de nivel (aciertos 0) no te retiene por su repaso final
const zonaActual = () => { const z = ZONAS.findIndex((x, z) => x.lecciones.some((_, l) => !hecha(z, l) && !(l === 5 && P.hechas[llave(z, 4)] === 0))); return z < 0 ? ZONAS.length - 1 : z; };
const abierta = (z, l) => l === 0 || hecha(z, l - 1) || hecha(z, l);
const aMedias = (z, l) => S?.modo === 'leccion' && S.z === z && S.l === l;
const abre = (z, l) => { V.z = z; V.l = l; if (aMedias(z, l)) leccion(); else aprende(); };
function inicio() {
  entra('inicio');
  const [z, l] = S?.modo === 'leccion' ? [S.z, S.l] : [zonaActual(), Motor.siguiente(P, zonaActual())], zona = ZONAS[z], dias = Motor.racha(P), novato = !Object.keys(P.hechas).length;
  const h = new Date(), semana = [...'LMXJVSD'].map((d, i) => [d, Motor.dia(new Date(h.getFullYear(), h.getMonth(), h.getDate() - (h.getDay() + 6) % 7 + i)) in P.dias]), cuesta = Motor.flojas(P.stats, 2);
  V.z = z; app.dataset.mundo = zona.mundo;
  app.innerHTML = `<header class="fila">${yo('normal', 'width="52" height="52" style="flex:none" aria-hidden="true"')}<div class="crece"><div>Hola${P.ajustes.nombre ? ', ' + P.ajustes.nombre : ''}</div><h1 class="medio">¿Afinamos un rato?</h1></div><div class="racha" role="img" aria-label="Racha: ${dias}">${trazo('M12 3 C13 8 18 9 18 15 A6 6 0 0 1 6 15 C6 12 8 11 9 8 C10 10 11 10 12 3Z', 20, 2.2)}<span>${dias}</span></div></header>
<div class="portada">${maqueta(zona.mundo)}</div>
<div class="hoja"><div class="fila"><div class="crece"><div class="gris">${aMedias(z, l) ? `Vas por la ${S.hechas + 1} de 10` : `${zona.nombre}, lección ${l + 1}`}</div><h2>${zona.lecciones[l].nombre}</h2></div><button class="gordo" id="seguir">${novato ? 'Empezar' : 'Seguir'}</button></div>
<div class="dos"><button class="ficha rosa" id="dia">${trazo(MENU[2][2], 26, 2.2)}<b>Reto del día</b><span>${P.reto === Motor.dia() ? 'Hecho por hoy' : 'Una melodía'}</span></button><button class="ficha turquesa" id="rapida">${trazo(RELOJ, 26, 2.2)}<b>Dos minutos</b><span>${cuesta.length ? 'Repasa ' + cuesta.map(enPalabras).join(' y ') : 'Sesión rápida'}</span></button></div>
<div class="dias" role="img" aria-label="Esta semana has practicado ${semana.filter(d => d[1]).length} días">${semana.map(([d, si]) => `<div><i class="${si ? 'si' : ''}">${si ? HECHO : ''}</i>${d}</div>`).join('')}</div>
${novato ? '<button class="linea ancho" id="nivel">¿Ya sabes algo? Haz la prueba de nivel</button>' : ''}${NUBE}</div>${menu()}`;
  enlazaMenu(); notaNube();
  $('#seguir').onclick = () => abre(z, l); $('#dia').onclick = retoDelDia; $('#rapida').onclick = dosMinutos;
  if (novato) $('#nivel').onclick = () => nivel(0);
}

// ---------- mundos ----------
function mapa(foco) {
  entra('mapa');
  const z = V.z, zona = ZONAS[z], sig = Motor.siguiente(P, z), X = l => l % 2 ? 40 : 84; // el centro de cada bola, a un lado y a otro
  app.dataset.mundo = zona.mundo;
  const paso = l => {
    const L = zona.lecciones[l], si = hecha(z, l), aqui = l === sig, mejor = P.hechas[llave(z, l)];
    const que = aMedias(z, l) ? `Vas por la ${S.hechas + 1} de 10` : si ? (mejor ? `Tu mejor: ${mejor} de 10` : 'Superada en la prueba') : l === 5 ? 'Repaso, con premio' : L.que[0].toUpperCase() + L.que.slice(1);
    return `<button class="paso" data-l="${l}" ${aqui ? 'id="empezar"' : ''} ${abierta(z, l) ? '' : 'disabled'} aria-label="Lección ${l + 1}, ${L.nombre}, ${que}${si ? ', hecha' : abierta(z, l) ? '' : ', cerrada'}"><span class="bola ${si ? 'si' : ''} ${aqui ? 'aqui' : ''}" style="left:${X(l)}px">${aqui ? yo('normal') : si ? HECHO : l === 5 ? trazo('M12 3 L14.700 9 L21 9.600 L16.200 13.900 L17.700 20.300 L12 16.900 L6.300 20.300 L7.800 13.900 L3 9.600 L9.300 9Z', 24, 2.2) : l + 1}</span><span class="crece"><b>${L.nombre}</b><span>${que}</span></span>${aqui ? `<span class="ya">${PLAY}</span>` : ''}</button>`;
  };
  const camino = [5, 4, 3, 2, 1, 0].map((l, i) => i ? `C${X(l + 1)} ${i * 100} ${X(l)} ${i * 100} ${X(l)} ${i * 100 + 50}` : `M${X(l)} 50`).join(' ');
  app.innerHTML = `<div class="mundos" role="group" aria-label="Mundos">${ZONAS.map((x, i) => `<button data-z="${i}" data-mundo="${x.mundo}" aria-label="${x.nombre}" aria-pressed="${i === z}">${maqueta(x.mundo)}</button>`).join('')}</div>
<div class="mundo"><div class="titular"><div class="crece"><h1 id="titulo">${zona.nombre}</h1><div>${zona.que[0].toUpperCase() + zona.que.slice(1)}, ${zona.lecciones.filter((_, l) => hecha(z, l)).length} de 6</div>${NUBE}</div>${maqueta(zona.mundo)}</div>
<div class="camino"><svg viewBox="0 0 124 600" preserveAspectRatio="none" aria-hidden="true"><path d="${camino}" vector-effect="non-scaling-stroke"/></svg>${[5, 4, 3, 2, 1, 0].map(paso).join('')}</div></div>${menu()}`;
  enlazaMenu(); notaNube();
  $$('[data-z]').forEach(b => b.onclick = () => { V.z = +b.dataset.z; mapa(); $('[data-z][aria-pressed=true]').focus(); });
  $$('.paso').forEach(b => b.onclick = () => abre(z, +b.dataset.l));
  $('#empezar').scrollIntoView({ block: 'nearest' });
  if (foco) $('#empezar').focus({ preventScroll: true });
}

// ---------- explicación ----------
function aprende() {
  entra('aprende');
  const { z, l } = V, zona = ZONAS[z], L = zona.lecciones[l], teclas = [...new Set(L.claves.flatMap(c => /^(nota|tecla):/.test(c) ? [+c.split(':')[1]] : c.startsWith('mel:') ? Motor.BLANCAS : []))].sort((a, b) => a - b);
  const ejemplos = [];
  if (!teclas.length) for (const c of L.claves) { const q = Motor.pregunta(c, L.claves, () => 0), t = q.opciones.find(o => o[0] === q.buena)[1]; if (!ejemplos.some(e => e.t === t)) ejemplos.push({ t, q }); }
  const abc = z === 0 && l === 0 ? `<div class="abc">${[9, 11, 0, 2, 4, 5, 7].map(n => `<span style="background:${COLOR[n]}"><b>${nota(n).l}</b>${nota(n).n}</span>`).join('')}</div>` : '';
  app.innerHTML = `${cabecera(L.nombre, L.que[0].toUpperCase() + L.que.slice(1))}
<div class="escena">${sala(zona.mundo, foco(306, true) + figura(zona.mundo, 'a', 306, 250, 176, { izq: true }))}<p class="globo">${L.texto}</p></div>
<div class="pie"><span class="crece" id="sub">${teclas.length ? 'Toca las teclas y escúchalas.' : 'Toca y escucha un ejemplo.'}</span><button class="gordo" id="practicar">Practicar</button></div>${abc}
${teclas.length ? piano({ activas: teclas }) : `<div class="opciones" style="grid-template-columns:repeat(${ejemplos.length > 2 ? 3 : 2},1fr)">${ejemplos.map((e, i) => `<button class="opcion" data-i="${i}">${e.t}</button>`).join('')}</div>`}`;
  alTocar((n, t) => { destello(t); suena([{ n: [n] }]); });
  $$('.opcion').forEach(b => b.onclick = () => { const { q } = ejemplos[b.dataset.i]; suena(q.suena, ritmo(q)); });
  $('#salir').onclick = () => { suelta(); mapa(true); };
  $('#practicar').onclick = () => empieza({ modo: 'leccion', z, l, claves: L.claves, elige: L.elige });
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
  if (!m.q) { if (S.modo !== 'nivel' && !m.otra) m.c = Motor.ajusta(m.c, S.claves, P.stats, S.seguidas); m.q = Motor.pregunta(m.c, S.claves, Math.random, S.elige); }
  S.q = m.q; S.resp = null; S.toques = []; S.pista = false;
}
// Mezcla lo que fallas con lo que se le parece: si solo saliera lo fallado, sabrías la respuesta sin escuchar
function paraRepasar() {
  const lecc = ZONAS.flatMap(z => z.lecciones.slice(0, 5));
  return [...new Set(Motor.flojas(P.stats).flatMap(c => lecc.find(l => l.claves.includes(c))?.claves || []))];
}
const repasa = () => empieza({ modo: 'repaso', claves: paraRepasar() });
function dosMinutos() { const c = paraRepasar(), claves = c.length ? c : ZONAS[0].lecciones[4].claves; empieza({ modo: 'dos', claves, mazo: Motor.baraja(claves, P.stats, 1) }); }
function retoDelDia() { const c = 'mel:5', q = Motor.pregunta(c, [c], Motor.semilla('dia' + Motor.dia())); empieza({ modo: 'dia', z: ZONAS.findIndex(z => z.mundo === 'club'), claves: [c], mazo: [{ c, q }] }); }
function nivel(z, pasadas = 0) { const claves = ZONAS[z].lecciones[5].claves; empieza({ modo: 'nivel', z, claves, mazo: ZONAS[z].lecciones.slice(0, 5).map(l => l.claves[Math.floor(Math.random() * l.claves.length)]), pasadas }); }
function reto(z, semilla, rival) { const claves = ZONAS[z].lecciones[5].claves, r = Motor.semilla(semilla); empieza({ modo: 'reto', z, claves, mazo: Motor.baraja(claves, {}, 10, r).map(c => ({ c, q: Motor.pregunta(c, claves, r) })), semilla, rival }); }

const PIDE = {
  nota: ['¿Qué nota suena a oscuras?', 'Luego, tócala en el piano.'],
  tecla: ['¿Dónde está?', 'Búscala en el piano.'],
  int: ['¿Qué distancia hay entre las dos?', 'Fíjate en lo largo que es el salto.'],
  arp: ['¿Es mayor o menor?', 'Primero van sueltas y luego a la vez.'],
  acorde: ['¿Es mayor o menor?', 'Quédate con la sensación.'],
  mel: ['Repite la melodía en el piano', 'Escucha y repite.']
};
// Lo que se pide, con la nota de la que se parte
const pide = q => { const [t, s] = PIDE[q.tipo], de = nota(q.notas[0]).n; return q.tipo === 'nota' ? [t, `Primero suena ${de}. ${s}`] : q.tipo === 'mel' ? [t, `${s} Empieza en ${de}.`] : q.tipo === 'tecla' ? [`Toca el ${de}`, `En letras, ${nota(q.buena).l}. ${s}`] : [t, s]; };
const PISTA = { nota: 'De la primera a la de la sombra, tecla a tecla. Cuenta los pasos.', tecla: 'Cuenta desde do: do, re, mi...', int: 'Una melodía que empieza con este salto.', arp: 'Más despacio, nota a nota.', acorde: 'El acorde, nota a nota.', mel: 'La melodía, más despacio.' };
function veredicto(q, r) {
  const [a, b] = q.notas, bien = r === q.buena;
  const d = b - a, pasos = Math.abs(d) === 1 ? '1 medio paso' : Math.abs(d) + ' medios pasos';
  if (q.tipo === 'tecla') return bien ? [`Eso es: ${nota(a).n}, la ${nota(a).l}`, 'Ya sabes dónde vive.'] : [`Ese era ${nota(r).n}`, `El ${nota(a).n} está más a la ${r > a ? 'izquierda' : 'derecha'}.`];
  if (q.tipo === 'nota') return bien ? [`Eso es: ${nota(b).n}, la ${nota(b).l}`, `${pasos} por ${d > 0 ? 'encima' : 'debajo'} de ${nota(a).n}.`] : [`Era ${nota(b).n}, la ${nota(b).l}`, `Tocaste ${nota(r).n}, que es más ${r > b ? 'aguda' : 'grave'}. Compáralas.`];
  if (q.tipo === 'int') { const de = `De ${nota(a).n} a ${nota(b).n}.`; return [(bien ? 'Eso es, una ' : 'Era una ') + INTERVALOS[q.buena].toLowerCase(), bien ? de : `Dijiste ${INTERVALOS[r].toLowerCase()}. ${de}`]; }
  if (q.tipo === 'mel') return [bien ? 'Melodía perfecta' : `Fallaste en la nota ${S.toques.length}`, q.notas.map(n => nota(n).n).join(', ')];
  return [(bien ? 'Eso es, ' : 'Era ') + q.buena, q.buena === 'mayor' ? 'La nota de en medio está más alta: suena más luminoso.' : 'La nota de en medio está más baja: suena más oscuro.'];
}
function escena(q, visto) {
  const mundo = app.dataset.mundo, [a, b] = q.notas;
  if (q.tipo === 'arp' || q.tipo === 'acorde') return [66, 195, 324].map((x, i) => foco(x, true, 58) + figura(mundo, 'abc'[i], x, 250, 136) + (visto ? letrero(x, 278, nota(q.notas[i]).n) : '')).join('');
  if (q.tipo === 'tecla') return foco(195, true) + figura(mundo, 'b', 195, 250, 176) + letrero(195, 278, nombre(a));
  const [la, lb] = q.tipo === 'nota' ? [nombre(a), nombre(b)] : q.tipo === 'mel' ? ['tú', q.notas.map(n => nota(n).n).join(' ')] : visto ? [nota(a).n, nota(b).n] : ['1ª', '2ª'];
  return foco(100, true) + foco(292, visto) + figura(mundo, 'a', 98, 250, 176) + figura(mundo, 'b', 294, 250, 176, { luz: visto, izq: true })
    + letrero(100, 278, la) + letrero(q.tipo === 'mel' && visto ? 282 : 292, 278, visto || q.tipo === 'int' ? lb : '?', !visto);
}
function leccion(toca) {
  entra('leccion');
  const { q, resp, modo } = S, visto = resp !== null, bien = visto && resp === q.buena, reloj = modo === 'dos', cuenta = () => { const s = Math.max(0, Math.ceil((S.hasta - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  app.dataset.mundo = ZONAS[S.z].mundo;
  const [t, s] = visto ? veredicto(q, resp) : pide(q);
  const marcas = !visto ? {} : /nota|tecla/.test(q.tipo) ? { [resp]: 'mal', [q.buena]: 'bien' } : q.tipo === 'mel' && !bien ? { [S.toques.at(-1)]: 'mal', [q.notas[S.toques.length - 1]]: 'bien' } : {};
  const avance = reloj ? (S.hasta - Date.now()) / 1200 : REPITE.includes(modo) ? S.hechas / S.total * 100 : S.i / S.total * 100;
  app.innerHTML = `<header class="fila"><button class="redondo" id="salir" aria-label="Salir">${ASPA}</button><div class="barra crece" role="progressbar" aria-label="Progreso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(avance)}"><i id="avance" style="width:${avance}%"></i></div><b id="cuenta">${reloj ? cuenta() : S.mazo[S.i].otra ? 'Otra vez' : modo === 'dia' ? 'Reto del día' : `${S.i + 1} de ${S.total}`}</b></header>
<div class="escena">${sala(app.dataset.mundo, escena(q, visto) + (visto ? `<g class="asoma">${yo(bien ? 'feliz' : 'duda', 'x="143" y="2" width="104" height="104"')}</g>` : ''))}${visto || modo === 'nivel' ? '' : '<button class="pista" id="pista">Pista</button>'}</div>
<div class="pie"><div class="crece" role="status"><h1 class="medio" id="msg">${t}</h1><div id="sub">${s}</div></div>${visto ? `<button class="redondo" id="oir" aria-label="Volver a escuchar">${OTRA}</button><button class="gordo" id="sigue">Seguir</button>` : `<button class="oir" id="oir" aria-label="Escuchar">${PLAY}</button>`}</div>
${q.teclas ? piano({ activas: q.teclas, marcas }) : `<div class="opciones" style="grid-template-columns:repeat(${q.opciones.length > 4 || q.opciones.length === 3 ? 3 : 2},1fr)">${q.opciones.map(([id, n]) => `<button class="opcion ${visto && id === q.buena ? 'bien' : visto && id === resp ? 'mal' : ''}" data-r="${id}" ${visto ? 'disabled' : ''}>${n}</button>`).join('')}</div>`}`;
  if (reloj) { const id = setInterval(() => { $('#cuenta').textContent = cuenta(); $('#avance').style.width = Math.max(0, (S.hasta - Date.now()) / 1200) + '%'; }, 250); sal = () => clearInterval(id); }
  $('#salir').onclick = () => { suelta(); sube(); if (modo === 'leccion') mapa(true); else { S = null; practicar(); } };
  $('#oir').onclick = () => suena(q.suena, ritmo(q));
  if (visto) { $('#sigue').onclick = avanza; $('#sigue').focus({ preventScroll: true }); alTocar((n, t) => { destello(t); suena([{ n: [n] }]); }); return; }
  if ($('#pista')) $('#pista').onclick = () => { S.pista = true; avisa(PISTA[q.tipo]); suena(Motor.pista(q), q.tipo === 'mel' ? 1.1 : /nota|tecla/.test(q.tipo) ? .5 : .6); };
  $$('.opcion').forEach(b => b.onclick = () => responde(b.dataset.r));
  alTocar(/nota|tecla/.test(q.tipo) ? responde : (n, t) => {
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
  if (/nota|tecla/.test(q.tipo)) suena(bien ? [{ n: [r], quien: 'b' }] : [{ n: [r] }, { n: [q.buena], quien: 'b' }]);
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
    pasadas++; P = { ...P, hechas: { ...Object.fromEntries([0, 1, 2, 3, 4].map(l => [llave(z, l), 0])), ...P.hechas } }; guardaAqui();
    if (z < ZONAS.length - 1) return nivel(z + 1, pasadas);
  }
  P = Motor.termina(P, modo === 'leccion' ? llave(z, l) : '', aciertos);
  if (modo === 'dia') P.reto = Motor.dia();
  if (premio >= 0) P.ajustes = { ...P.ajustes, puesto: premio, t: Date.now() };
  guardaAqui(); sube();
  F = { modo, z, l, aciertos, total: modo === 'dos' ? S.i : S.total, intentos: S.i, falladas, premio, semilla, rival, pasadas }; S = null; fin();
}

// ---------- final ----------
const enPalabras = c => { const [t, d] = c.split(':'); return t === 'nota' ? nota(+d).n : t === 'tecla' ? `dónde está ${nota(+d).n}` : t === 'int' ? 'la ' + INTERVALOS[d].toLowerCase() : t === 'mel' ? `melodías de ${d}` : 'acorde ' + d; };
const lista = cs => [...new Set(cs.map(enPalabras))].join(', ');
function fin() {
  entra('fin'); suelta();
  const { modo, z, l, aciertos, total, intentos, falladas, premio, semilla, rival, pasadas } = F, dias = Motor.racha(P);
  app.dataset.mundo = ZONAS[z].mundo;
  const titulo = premio >= 0 ? `¡Premio! ${PREMIOS[premio][0]}` : modo === 'leccion' ? (l === 5 ? 'Mundo superado' : 'Lección terminada') : modo === 'dia' ? 'Reto del día superado' : modo === 'nivel' ? (pasadas ? `Te saltas ${pasadas === 1 ? 'un mundo' : pasadas + ' mundos'}` : 'Empiezas desde el principio') : modo === 'reto' ? (rival === undefined ? 'Reto listo para enviar' : aciertos > rival ? '¡Has ganado!' : aciertos === rival ? 'Empate' : 'Esta vez gana tu amigo') : modo === 'dos' ? 'Se acabó el tiempo' : 'Repaso terminado';
  const nota1 = premio >= 0 ? 'Ya lo llevas puesto. Puedes cambiarlo en tu perfil.' : modo === 'nivel' ? (pasadas ? 'Sus lecciones quedan abiertas. El repaso final sigue ahí: es el que da el premio.' : 'Es lo mejor para coger buena base. Vas a ir rápido.') : falladas.length ? `Te ha costado: ${lista(falladas)}. Te saldrá más veces.` : '';
  const cifra = modo === 'dia' ? `<b>${intentos}</b><span class="gris">${intentos === 1 ? 'intento' : 'intentos'}</span>` : modo === 'nivel' ? `<b>${pasadas} de ${ZONAS.length}</b><span class="gris">mundos</span>` : `<b>${aciertos} de ${total}</b><span class="gris">${modo === 'dos' ? 'aciertos' : 'a la primera'}</span>`;
  app.innerHTML = `<div class="fin">${yo('feliz', 'class="retrato" role="img" aria-label="Tu personaje con el pulgar arriba"')}<h1>${titulo}</h1><div class="cifras"><div>${cifra}</div>${rival === undefined ? `<div><b>${dias}</b><span class="gris">${dias === 1 ? 'día' : 'días'} de racha</span></div>` : `<div><b>${rival} de 10</b><span class="gris">tu amigo</span></div>`}</div>${nota1 ? `<p>${nota1}</p>` : ''}<div id="sub" role="status"></div></div><div class="hoja">${modo === 'reto' && EN_WEB ? '<button class="gordo" id="enviar">Enviar reto</button>' : ''}<button class="${modo === 'reto' && EN_WEB ? 'linea' : 'gordo'}" id="ya">Seguir</button></div>`;
  $('#ya').onclick = () => { if (modo === 'leccion' && l === 5 && z < ZONAS.length - 1 && V.z === z) V.z++; if (modo === 'nivel') V.z = Math.min(pasadas, ZONAS.length - 1); if (modo === 'leccion' || modo === 'nivel') mapa(true); else practicar(); };
  if ($('#enviar')) $('#enviar').onclick = async () => {
    const url = `${location.origin}${location.pathname}#reto-${z}-${semilla}-${aciertos}`, text = `He acertado ${aciertos} de 10 en Oído Fino. ¿Me superas?`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); avisa('Enlace copiado. Pégalo donde quieras.'); } } catch (e) { if (e.name !== 'AbortError') avisa(url); }
  };
  $(modo === 'reto' && EN_WEB ? '#enviar' : '#ya').focus();
}

// ---------- practicar ----------
const pagina = dentro => { app.dataset.mundo = ZONAS[V.z].mundo; app.innerHTML = `<div class="pagina">${dentro}</div>${menu()}`; enlazaMenu(); };
function practicar() {
  entra('practicar', true);
  const hoy = P.reto === Motor.dia(), fallos = Motor.flojas(P.stats);
  const cosas = [
    navigator.mediaDevices && !EN_CLAUDE && ['Canta la nota', 'El micro te corrige', 'M12 15 a4 4 0 0 0 4 -4 V6 a4 4 0 0 0 -8 0 V11 a4 4 0 0 0 4 4 M5 11 a7 7 0 0 0 14 0 M12 18 V22', canta],
    window.speechSynthesis && ['Solo escuchar', 'Sin tocar el móvil', 'M4 14 V12 a8 8 0 0 1 16 0 V14 M4 14 h3 v6 h-3Z M17 14 h3 v6 h-3Z', escuchar],
    ['Piano libre', 'Toca y grábate', 'M3 5 H21 V19 H3Z M9 5 V14 M15 5 V14 M9 14 V19 M15 14 V19', libre],
    EN_WEB && ['Reta a un amigo', 'Las mismas diez', 'M8 11 a3.500 3.500 0 1 0 0 -7 a3.500 3.500 0 0 0 0 7 M2 20 a6 6 0 0 1 12 0 M17 11 a3 3 0 1 0 0 -6 M17 14 a5.500 5.500 0 0 1 5 6', () => reto(V.z, Math.floor(Math.random() * 1e8).toString(36))],
    ['Dos minutos', 'Con lo que te cuesta', RELOJ, dosMinutos],
    ['Canciones de referencia', 'Una por intervalo', MENU[2][2], canciones],
    fallos.length && ['Repasar fallos', lista(fallos), 'M4 12 A8 8 0 1 1 7 18 M4 6 V12 H10', repasa],
    ['Prueba de nivel', 'Sáltate los mundos que ya domines', 'M4 20 H9 V15 H14 V10 H19 V4', () => nivel(0)]
  ].filter(Boolean), boton = ([t, d, i], k) => `<button class="${k < 4 ? 'ficha' : ''}" data-k="${k}"><span class="icono">${trazo(i, 24, 2.2)}</span><span class="crece"><b>${t}</b><span>${d}</span></span>${k < 4 ? '' : flecha(1)}</button>`;
  pagina(`<h1>Practicar</h1><button class="reto rosa" id="dia"><span><b>Reto del día</b><span>${hoy ? 'Hecho por hoy. Mañana hay otra melodía' : 'Una melodía nueva cada mañana'}</span><i>${hoy ? 'Repetir' : 'Jugar'}</i></span>${maqueta('cine')}</button><div class="dos">${cosas.slice(0, 4).map(boton).join('')}</div><div class="lista">${cosas.slice(4).map((x, k) => boton(x, k + 4)).join('')}</div>`);
  $('#dia').onclick = retoDelDia;
  $$('[data-k]').forEach(b => b.onclick = cosas[b.dataset.k][3]);
}

function canciones() {
  entra('canciones', true);
  app.innerHTML = `${cabecera('Canciones de referencia')}<div class="pagina"><p>Cuando oigas un salto, prueba a tararear cuál de estas empieza igual.</p><div class="lista">${Object.entries(CANCIONES).map(([i, [t]]) => `<button data-i="${i}"><span class="icono">${trazo('M8 5 L19 12 L8 19Z', 22, 2)}</span><span class="crece"><b>${INTERVALOS[i]}</b><span>${t}</span></span></button>`).join('')}</div></div>`;
  $$('[data-i]').forEach(b => b.onclick = () => suena(CANCIONES[b.dataset.i][1].map(n => ({ n: [n] })), .5));
  $('#salir').onclick = () => { suelta(); practicar(); };
}

function escuchar() {
  entra('escuchar');
  let z = V.z, vivo = 0, cerrojo;
  const voz = speechSynthesis, dice = q => q.tipo === 'nota' ? nota(q.buena).n.replace('#', ' sostenido') : q.tipo === 'int' ? INTERVALOS[q.buena] : q.buena;
  const di = t => new Promise(ok => { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.voice = voz.getVoices().find(v => v.lang.startsWith('es')) || null; u.onend = u.onerror = ok; setTimeout(ok, 4000); voz.speak(u); });
  const para = () => { vivo++; suelta(); voz.cancel(); cerrojo?.release().catch(() => {}); cerrojo = null; };
  const enciende = on => { $('#b').classList.toggle('luz', on); $$('.foco')[1].classList.toggle('on', on); };
  async function anda() {
    const mio = ++vivo, sigo = () => mio === vivo, claves = ZONAS[z].lecciones[5].claves.filter(c => !/^(mel|tecla)/.test(c));
    navigator.wakeLock?.request('screen').then(c => sigo() ? cerrojo = c : c.release(), () => {});
    while (sigo()) {
      const q = Motor.pregunta(Motor.baraja(claves, P.stats, 1)[0], claves);
      $('#msg').textContent = 'Escucha'; $('#sub').textContent = PIDE[q.tipo][0]; enciende(false);
      suena(q.suena, ritmo(q)); await espera(q.suena.length * ritmo(q) * 1000 + 3200); if (!sigo()) return;
      const t = dice(q); $('#msg').textContent = t[0].toUpperCase() + t.slice(1); $('#sub').textContent = 'Era esa'; enciende(true); await di(t); await espera(1300);
    }
  }
  const pinto = () => {
    const { mundo } = ZONAS[z]; app.dataset.mundo = mundo;
    app.innerHTML = `${cabecera('Solo escuchar')}<div class="escena">${sala(mundo, foco(100, true) + foco(292, false) + figura(mundo, 'a', 98, 250, 176) + figura(mundo, 'b', 294, 250, 176, { luz: false, izq: true }))}</div><div class="hoja"><div role="status" class="aviso"><div id="msg">Sin tocar la pantalla</div><div class="gris" id="sub">Suena, tienes tres segundos y una voz lo dice.</div></div><button class="gordo ancho" id="marcha">Empezar</button><div class="chips" role="group" aria-label="Qué quieres escuchar">${ZONAS.map((x, i) => `<button data-z="${i}" aria-pressed="${i === z}">${x.que[0].toUpperCase() + x.que.slice(1).replace(' y melodías', '')}</button>`).join('')}</div></div>`;
    let on = false;
    $('#marcha').onclick = e => { on = !on; e.target.textContent = on ? 'Parar' : 'Empezar'; if (on) anda(); else { para(); $('#msg').textContent = 'En pausa'; } };
    $$('[data-z]').forEach(b => b.onclick = () => { para(); z = +b.dataset.z; pinto(); });
    $('#salir').onclick = practicar;
  };
  sal = para; pinto();
}

function canta() {
  entra('canta');
  const sabidas = [...new Set(ZONAS[0].lecciones.flatMap((x, l) => hecha(0, l) ? x.claves : []))].map(c => +c.slice(5)), notas = Motor.baraja((sabidas.length > 2 ? sabidas : [0, 4, 7]).map(String), {}, 5).map(Number);
  let i = 0, flujo, oreja, reloj, sordo = 0, dentro = 0;
  app.innerHTML = `${cabecera('Canta la nota')}<div class="escena">${sala(app.dataset.mundo, '<rect x="40" y="126" width="310" height="48" rx="24" fill="#1D1830" opacity=".75"/><path d="M62 150 H328" stroke="#fff" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/><g id="bola" style="transition:transform .12s" opacity=".35"><circle cx="195" cy="150" r="19" fill="#FFC247" stroke="#fff" stroke-width="4"/></g>')}</div><div class="hoja"><div role="status" class="aviso"><div id="msg">Canta con la app</div><div class="gris" id="sub">Suena un do y tú cantas la nota que te pida, en la octava que te salga cómoda. El sonido no sale de tu móvil.</div></div><button class="gordo ancho" id="marcha">Encender el micro</button><button class="linea ancho" id="ayuda" hidden>Oír la nota</button></div>`;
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
  const { mundo } = app.dataset;
  app.innerHTML = `${cabecera('Piano libre')}<div class="escena">${sala(mundo, foco(195, true, 90) + figura(mundo, 'a', 195, 250, 190))}</div><div class="hoja"><div class="fila"><button class="redondo" id="baja" aria-label="Octava más grave">${flecha(-1)}</button><div class="crece aviso" role="status"><div id="msg">Toca lo que quieras</div><div class="gris" id="sub"></div></div><button class="redondo" id="alza" aria-label="Octava más aguda">${flecha(1)}</button></div><div class="fila"><button class="linea" id="graba">Grabar</button><button class="linea" id="oye">Oír lo grabado</button></div></div><div id="teclado"></div>`;
  const pinto = () => {
    $('#teclado').innerHTML = piano({ base }); $('#sub').textContent = ['Octava grave', 'Octava central', 'Octava aguda'][base / 12 + 1];
    $('#baja').disabled = base < 0; $('#alza').disabled = base > 0; $('#oye').disabled = !toma.length;
    alTocar((n, t) => { destello(t); const k = nota(n); $('#msg').textContent = k.n2 ? `${k.n} o ${k.n2} (${k.l}, ${k.l2})` : nombre(n); pulsa(n); mueve('a'); if (t0 && toma.length < 500) toma.push({ n: [n], t: (Date.now() - t0) / 1000 }); });
  };
  $('#baja').onclick = () => { base -= 12; pinto(); }; $('#alza').onclick = () => { base += 12; pinto(); };
  const acaba = () => { if (!t0) return; t0 = 0; if (toma[0]) { const d = toma[0].t; toma.forEach(x => x.t -= d); } try { localStorage.setItem('estanque:toma', JSON.stringify(toma)); } catch {} };
  $('#graba').onclick = e => { if (t0) { acaba(); e.target.textContent = 'Grabar'; $('#oye').disabled = !toma.length; } else { suelta(); toma = []; t0 = Date.now(); e.target.textContent = 'Parar'; $('#oye').disabled = true; } };
  $('#oye').onclick = () => suena(toma);
  $('#salir').onclick = () => { suelta(); practicar(); };
  sal = acaba; pinto();
}

// ---------- mi oído (dentro de Yo) ----------
function miOido() {
  const suma = f => { const t = [0, 0]; for (const [c, s] of Object.entries(P.stats)) if (f(c)) { t[0] += s.n; t[1] += Motor.buenas(s); } return t; };
  const pct = f => { const [n, b] = suma(f); return n ? Math.round(b / n * 100) : null; }, linea = (t, f) => { const p = pct(f); return p === null ? '' : `<div class="medida"><span>${t}</span><span class="barra"><i style="width:${p}%"></i></span><b>${p}%</b></div>`; };
  const bloque = (t, filas) => filas.join('') ? `<h3>${t}</h3>${filas.join('')}` : '';
  const semana = [...Array(7)].map((_, i) => { const h = new Date(), d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 6 + i); return { l: 'DLMXJVS'[d.getDay()], v: (P.dias[Motor.dia(d)] || [0])[0] }; }), max = Math.max(1, ...semana.map(d => d.v)), fallos = Motor.flojas(P.stats, 3);
  if (!Object.keys(P.stats).length) return '<h2>Mi oído</h2><p class="gris">Aquí verás qué notas dominas y cuáles se te resisten. Haz tu primera lección y vuelve.</p>';
  return `<div class="fila"><div class="crece"><h2>Mi oído</h2><div class="gris">${fallos.length ? 'Se te resiste: ' + lista(fallos) : 'Nada se te resiste ahora mismo'}</div></div>${fallos.length ? '<button class="linea" id="ya">Repasar</button>' : ''}</div>
<div class="columnas">${Object.keys(COLOR).map(n => { const p = pct(c => c === 'nota:' + n), k = nota(+n); return `<div role="img" aria-label="${k.n}: ${p === null ? 'sin practicar' : p + ' por ciento'}"><span>${p === null ? '' : p + '%'}</span><i style="height:${(p ?? 0) * 1.5 + 6}px;background:${p === null ? 'var(--raya)' : COLOR[n]}"></i><b>${k.n}</b></div>`; }).join('')}</div>
${bloque('Teclas negras', NEGRAS.map(([n]) => linea(`${nota(n).n} o ${nota(n).n2}`, c => c === 'nota:' + n)))}
${bloque('Intervalos', Object.entries(INTERVALOS).map(([i, t]) => linea(t, c => c === 'int:' + i)))}
${bloque('Acordes y melodías', [linea('Mayor', c => /^(arp|acorde):mayor/.test(c)), linea('Menor', c => /^(arp|acorde):menor/.test(c)), linea('Melodías', c => c.startsWith('mel:'))])}
<h3>Preguntas de esta semana</h3><div class="columnas baja">${semana.map(d => `<div><span>${d.v || ''}</span><i style="height:${d.v / max * 70 + 4}px;background:${d.v ? 'var(--m)' : 'var(--raya)'}"></i><b>${d.l}</b></div>`).join('')}</div>`;
}

// ---------- perfil ----------
let instala = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instala = e; if (V.p === 'perfil') perfil(); });
addEventListener('appinstalled', () => { instala = null; if (V.p === 'perfil') perfil(); });
function perfil(aviso = '') {
  entra('perfil', true);
  const hechas = Object.keys(P.hechas).length, total = Object.values(P.stats).reduce((s, x) => s + x.n, 0), dias = Motor.racha(P), falta = ZONAS.findIndex((_, i) => !ganado(i)), alguno = ZONAS.some((_, i) => ganado(i));
  pagina(`<div class="yo"><div class="fila">${yo('normal', 'width="96" height="96" style="flex:none" role="img" aria-label="Tu personaje"')}<div class="crece"><h1><input id="nombre" value="${P.ajustes.nombre}" placeholder="Tu nombre" aria-label="Tu nombre" maxlength="20" autocomplete="off" enterkeyhint="done"></h1><div>Vas por ${ZONAS[zonaActual()].nombre}</div></div></div><div class="cifras"><div><b>${dias}</b>${dias === 1 ? 'día seguido' : 'días seguidos'}</div><div><b>${hechas}</b>de ${LECCIONES} lecciones</div><div><b>${total}</b>${total === 1 ? 'respuesta' : 'respuestas'}</div></div></div>
${instala ? '<button class="gordo ancho" id="instala">Instalar en este móvil</button>' : ''}
${miOido()}
<h2>Maquetas</h2><p class="gris">${falta < 0 ? 'Las tienes todas.' : `Termina ${ZONAS[falta].nombre} y te llevas la suya con premio: ${PREMIOS[falta][0].toLowerCase()}.`}${alguno ? ' Toca una para ponerte su premio.' : ''}</p><div class="premios">${ZONAS.map((x, i) => `<button data-i="${i}" data-mundo="${x.mundo}" ${ganado(i) ? `aria-pressed="${P.ajustes.puesto === i}"` : 'disabled'} aria-label="${x.nombre}, ${PREMIOS[i][0]}${ganado(i) ? '' : ', sin ganar'}"><span>${maqueta(x.mundo)}</span>${PREMIOS[i][0]}</button>`).join('')}</div>
<h2>Sonido</h2><div class="chips" role="group" aria-label="Sonido">${SONIDOS.map(([id, t]) => `<button data-s="${id}" aria-pressed="${P.ajustes.sonido === id}">${t}</button>`).join('')}</div>
${EN_CLAUDE ? '' : `<h2>Copia de seguridad</h2><p class="gris">Tu progreso vive solo en este móvil. Guarda una copia por si lo cambias o borras los datos.</p><div class="fila"><button class="linea" id="copia">Guardar copia</button><button class="linea" id="trae">Recuperar copia</button></div><input type="file" id="archivo" accept=".json,application/json" hidden aria-label="Archivo de copia">`}<p class="gris" id="sub" role="status">${aviso}</p>`);
  if ($('#ya')) $('#ya').onclick = repasa;
  $('#nombre').onchange = e => { cambia({ nombre: Motor.limpiaNombre(e.target.value) }); e.target.value = P.ajustes.nombre; };
  $('#nombre').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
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
document.addEventListener('visibilitychange', () => { if (document.hidden && (V.p === 'canta' || V.p === 'escuchar')) { suelta(); practicar(); } }); // nada de micro ni bucles en segundo plano
function retado() { // enlace #reto-mundo-semilla-aciertos
  const m = /^#reto-([0-3])-([a-z0-9]{1,8})-(10|\d)$/.exec(location.hash); if (!m) return false;
  history.replaceState(null, '', location.pathname);
  entra('retado'); V.z = +m[1]; app.dataset.mundo = ZONAS[V.z].mundo;
  app.innerHTML = `<div class="fin">${yo('normal', 'class="retrato" aria-hidden="true"')}<h1>Te han retado</h1><p>Tu amigo acertó ${m[3]} de 10 en ${ZONAS[V.z].que}. Te tocan las mismas preguntas.</p></div><div class="hoja"><button class="gordo" id="va">Acepto</button><button class="linea" id="no">Ahora no</button></div>`;
  $('#va').onclick = () => reto(V.z, m[2], +m[3]); $('#no').onclick = () => mapa(true);
  return true;
}
function arranca(d) {
  if (d?.V) { V = d.V; S = d.S; F = d.F; } else V.z = zonaActual();
  app.dataset.mundo = ZONAS[V.z].mundo;
  if (!retado()) (V.p === 'leccion' && S ? leccion : V.p === 'fin' && F ? fin : { aprende, libre, canciones, ...PANTALLA }[V.p] || inicio)();
  conecta();
}
addEventListener('hashchange', retado);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tinta);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ V, S, F }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);
}
