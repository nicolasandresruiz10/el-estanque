// Motor de Oído Fino: notas, lecciones, preguntas y progreso. Sin pantalla ni sonido, para poder probarlo solo.
// Una nota es un número de semitonos desde do central: 0 = do, 4 = mi, 12 = do agudo.
const Motor = (() => {
  const NOTAS = [
    ['do', 'C', '#E57A5C', '#9C4330'], ['do#', 'C#', '#A9BBB9', '#647C7B', 'reb', 'Db'], ['re', 'D', '#D99A5B', '#94602B'], ['re#', 'D#', '#A9BBB9', '#647C7B', 'mib', 'Eb'],
    ['mi', 'E', '#E2AE3F', '#9A7022'], ['fa', 'F', '#8DB54A', '#577B30'], ['fa#', 'F#', '#A9BBB9', '#647C7B', 'solb', 'Gb'], ['sol', 'G', '#6FB4D6', '#3B7796'],
    ['sol#', 'G#', '#A9BBB9', '#647C7B', 'lab', 'Ab'], ['la', 'A', '#A3A0D8', '#66639E'], ['la#', 'A#', '#A9BBB9', '#647C7B', 'sib', 'Bb'], ['si', 'B', '#D991AE', '#985470']
  ].map(([n, l, color, oscuro, n2, l2]) => ({ n, l, color, oscuro, n2, l2 }));
  const nota = i => NOTAS[((i % 12) + 12) % 12];
  const hz = i => 261.6256 * 2 ** (i / 12);
  const INTERVALOS = { 2: 'Segunda', 4: 'Tercera', 5: 'Cuarta', 7: 'Quinta', 9: 'Sexta', 11: 'Séptima', 12: 'Octava' };

  const claves = (tipo, ...xs) => xs.map(x => tipo + ':' + x);
  const mas = (...xs) => claves('cmp', ...xs.flatMap(x => x ? [x, -x] : [0]));
  // Cada lección: nombre, claves que puede preguntar y lo que explica la garza
  const ZONAS = [
    { nombre: 'La Charca de Medianoche', que: 'agudas y graves', mundo: 'charca', final: 'La gran croada', lecciones: [
      ['Trueno y silbido', 'muy lejos', mas(12, 9), 'Aguda es como un silbido, grave como un trueno. Suenan dos notas y tú dices si la segunda es más aguda o más grave.'],
      ['Dos orillas', 'más cerca', mas(7, 5), 'Truco: tararea la primera nota. Si para llegar a la segunda tienes que subir la voz, es más aguda.'],
      ['Salto corto', 'un saltito', mas(4, 3), 'Ahora el salto es corto. Escúchalas otra vez si dudas, no hay prisa ni vidas.'],
      ['Por un pelo', 'casi iguales', mas(2, 1), 'Estas dos son vecinas en el piano. Fíjate en si la segunda tira hacia arriba o hacia abajo.'],
      ['¿Eco o trampa?', '¿es la misma?', mas(7, 3, 1, 0), 'Cuidado: a veces la segunda es la misma nota. Si no notas ningún movimiento, es igual.']] },
    { nombre: 'Teatro Medialuz', que: 'notas sueltas', mundo: 'teatro', final: 'Noche de estreno', lecciones: [
      ['Se abre el telón', 'do y sol', claves('nota', 0, 7), 'Aquí decimos do, re, mi. En acordes y canciones verás letras. La es la A, y desde ahí sigues el abecedario.'],
      ['El trío estelar', 'do, mi y sol', claves('nota', 0, 4, 7), 'Siempre suena antes un do. Compara: mi está cerca de do y sol queda bastante más arriba.'],
      ['Entra re', 'se añade re', claves('nota', 0, 2, 4, 7), 'Re está pegada a do: es el paso más corto que vas a oír aquí.'],
      ['El giro de fa', 'se añade fa', claves('nota', 0, 2, 4, 5, 7), 'Fa vive justo encima de mi, sin tecla negra en medio. Suena como si quisiera bajar a mi.'],
      ['Reparto completo', 'se añaden la y si', claves('nota', 0, 2, 4, 5, 7, 9, 11), 'Si suena a tensión, como que pide subir al siguiente do. La es más tranquila.']] },
    { nombre: 'Cine Eclipse', que: 'intervalos', mundo: 'cine', final: 'Sesión doble', lecciones: [
      ['Plano general', 'quinta y octava', claves('int', 7, 12), 'Un intervalo es la distancia entre dos notas. En la octava, las dos parecen la misma nota, una más aguda.'],
      ['Primer plano', 'la tercera', claves('int', 4, 7, 12), 'La tercera es un salto corto y dulce, como de do a mi. La quinta suena abierta, como de do a sol.'],
      ['¡Acción!', 'la cuarta', claves('int', 4, 5, 7, 12), 'La cuarta se parece a la quinta, pero suena a arranque, como de do a fa.'],
      ['Cámara lenta', 'la segunda', claves('int', 2, 4, 5, 7, 12), 'La segunda es un solo paso, como de do a re. Es el salto más corto de esta zona.'],
      ['Final abierto', 'sexta y séptima', claves('int', 2, 4, 5, 7, 9, 11, 12), 'La séptima roza la octava sin llegar y por eso suena tensa. La sexta es amplia y suave.']] },
    { nombre: 'Club La Séptima', que: 'acordes y melodías', mundo: 'club', final: 'Jam final', lecciones: [
      ['Luz y sombra', 'mayor o menor', claves('arp', 'mayor', 'menor'), 'Un acorde son varias notas a la vez. El mayor suele sonar más luminoso y el menor más oscuro. Primero van de una en una.'],
      ['De golpe', 'todas a la vez', claves('acorde', 'mayor', 'menor'), 'Ahora las tres notas suenan juntas. No intentes separarlas: quédate con la sensación.'],
      ['Primer riff', 'tres notas', claves('mel', 3), 'Escucha la melodía y repítela en el piano. Siempre empieza en do.'],
      ['La réplica', 'cuatro notas', claves('mel', 4), 'Una nota más, y ahora también salen re y fa. Cántala por dentro antes de tocar.'],
      ['Solo sin red', 'cinco notas', claves('mel', 5), 'La más larga. Piensa en si cada nota sube o baja respecto a la anterior.']] },
    { nombre: 'El Bosque de Ébano', que: 'teclas negras', mundo: 'bosque', final: 'Canto de ébano', lecciones: [
      ['Entre dos ramas', 'medio paso', mas(1, 2), 'De una tecla a la de al lado, contando las negras, hay medio paso. Sostenido (#) es medio paso arriba y bemol (b) medio paso abajo.'],
      ['Doble nombre', 'do# o reb', claves('nota', 0, 1, 2), 'La negra entre do y re tiene dos nombres: do# si subes desde do, reb si bajas desde re. Suena igual.'],
      ['La nota azul', 're# o mib', claves('nota', 0, 2, 3, 4), 'Aquí está re#, que también se llama mib. Con el do suena a blues: por eso la llaman nota azul.'],
      ['El tritono', 'fa# o solb', claves('nota', 0, 5, 6, 7), 'Fa# o solb está justo a mitad de la octava. Con el do forma el tritono, el salto más inquieto de todos.'],
      ['Las dos últimas', 'sol# y la#', claves('nota', 0, 7, 8, 9, 10, 11), 'Quedan dos: sol# (lab) y la# (sib). Entre si y do no hay negra, y entre mi y fa tampoco.']] }
  ].map(z => {
    const lecciones = z.lecciones.map(([nombre, que, claves, garza]) => ({ nombre, que, claves, garza }));
    lecciones.push({ nombre: z.final, que: 'repaso', claves: [...new Set(lecciones.flatMap(l => l.claves))], garza: 'Todo lo de esta zona mezclado. Lo que más te ha costado saldrá más veces.' });
    return { ...z, lecciones };
  });

  const SONIDOS = [['suave', 'Suave'], ['piano', 'Piano'], ['guitarra', 'Guitarra'], ['flauta', 'Flauta'], ['bajo', 'Bajo']];
  // Comienzos de melodías tradicionales, sin derechos. Empiezan (o casi) con ese salto
  const CANCIONES = { 2: ['Martinillo', [0, 2, 4, 0]], 4: ['When the Saints Go Marching In', [0, 4, 5, 7]], 5: ['Marcha nupcial, de Wagner', [0, 5, 5, 5]], 7: ['Campanita del lugar', [0, 0, 7, 7, 9, 9, 7]], 9: ['My Bonnie', [0, 9, 7, 5, 7, 5, 2, 0]], 11: ['Casi la octava: le falta un pelo', [0, 11, 12]], 12: ['La misma nota, más aguda', [0, 12, 0, 12]] };

  // Azar repetible: con la misma semilla salen las mismas preguntas (retos)
  const semilla = txt => { let h = 2166136261; for (const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  const azar = (a, b, r) => a + Math.floor(r() * (b - a + 1));
  const MELODIA = { 3: [0, 4, 7], 4: [0, 2, 4, 5, 7], 5: [0, 2, 4, 5, 7] };

  // Convierte una clave ('nota:4') en una pregunta concreta. `claves` son las opciones de la lección.
  function pregunta(clave, claves, r = Math.random) {
    const [tipo, dato] = clave.split(':'), x = +dato, q = { clave, tipo };
    const lados = (a, b) => [{ n: [a], quien: 'a' }, { n: [b], quien: 'b' }];
    if (tipo === 'nota') return { ...q, buena: x, notas: [0, x], suena: lados(0, x), teclas: claves.filter(c => c.startsWith('nota:')).map(c => +c.slice(5)) };
    if (tipo === 'cmp') {
      const a = azar(Math.max(0, -x), Math.min(19, 19 - x), r);
      const op = [['sube', 'Más aguda'], ['baja', 'Más grave']];
      if (claves.includes('cmp:0')) op.push(['igual', 'Es la misma']);
      return { ...q, buena: x > 0 ? 'sube' : x < 0 ? 'baja' : 'igual', notas: [a, a + x], suena: lados(a, a + x), opciones: op };
    }
    if (tipo === 'int') {
      const a = azar(0, 7, r);
      return { ...q, buena: dato, notas: [a, a + x], suena: lados(a, a + x), opciones: claves.filter(c => c.startsWith('int:')).map(c => +c.slice(4)).sort((m, n) => m - n).map(n => ['' + n, INTERVALOS[n]]) };
    }
    if (tipo === 'mel') {
      const notas = [0];
      while (notas.length < x) { const n = MELODIA[x][azar(0, MELODIA[x].length - 1, r)]; if (n !== notas.at(-1)) notas.push(n); }
      return { ...q, buena: notas.join(), notas, suena: notas.map(n => ({ n: [n], quien: 'b' })), teclas: MELODIA[x] };
    }
    const a = azar(0, 7, r), notas = [a, a + (dato === 'mayor' ? 4 : 3), a + 7], junto = { n: notas, quien: 'abc' };
    return { ...q, buena: dato, notas, suena: tipo === 'arp' ? [...notas.map((n, i) => ({ n: [n], quien: 'abc'[i] })), junto] : [junto], opciones: [['mayor', 'Mayor'], ['menor', 'Menor']] };
  }

  // Pista: el mismo sonido, pero con los escalones de en medio
  function pista(q) {
    const [a, b] = q.notas, paso = n => ({ n: [n], quien: 'a' });
    if (q.tipo === 'int') return CANCIONES[b - a][1].map(n => paso(a + n));
    if (q.tipo === 'nota') return [0, 2, 4, 5, 7, 9, 11].filter(n => n < b).concat(b).map(paso);
    if (q.tipo === 'cmp') return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => paso(a + Math.sign(b - a) * i));
    if (q.tipo === 'mel') return q.suena;
    return [...q.notas.map(paso), { n: q.notas, quien: 'abc' }];
  }

  // Repaso inteligente: `fallo` es una media que da más peso a lo reciente (0 = lo clavas, 1 = siempre fallas)
  const peso = (stats, c) => .4 + 3 * (stats[c] ? stats[c].fallo : .5);
  function baraja(claves, stats, total = 10, r = Math.random) {
    const mazo = [], faltan = new Set(claves);
    while (mazo.length < total) {
      let posibles = faltan.size >= total - mazo.length ? [...faltan] : claves;
      if (claves.length > 1 && mazo.length > 1 && mazo.at(-1) === mazo.at(-2)) {
        const otras = posibles.filter(c => c !== mazo.at(-1));
        posibles = otras.length ? otras : claves.filter(c => c !== mazo.at(-1));
      }
      let t = r() * posibles.reduce((s, c) => s + peso(stats, c), 0);
      const c = posibles.find(c => (t -= peso(stats, c)) < 0) ?? posibles.at(-1);
      mazo.push(c); faltan.delete(c);
    }
    return mazo;
  }
  // Dificultad que se adapta: `seguidas` son aciertos (+) o fallos (-) consecutivos
  const dureza = (c, stats) => c.startsWith('cmp:') ? 1 / (Math.abs(+c.slice(4)) || .7) : stats[c] ? stats[c].fallo : .5;
  function ajusta(clave, claves, stats, seguidas, r = Math.random) {
    if (seguidas > -2 && seguidas < 3 || r() < .5) return clave;
    const orden = [...claves].sort((a, b) => dureza(a, stats) - dureza(b, stats));
    const dos = seguidas > 0 ? orden.slice(-2) : orden.slice(0, 2);
    return dos[Math.floor(r() * dos.length)];
  }
  // Tono de lo que oye el micro (método YIN). Devuelve hercios, o 0 si no hay una nota clara
  function escucha(x, sr) {
    const W = x.length >> 1, max = Math.min(W, Math.floor(sr / 60)), min = Math.floor(sr / 1100), d = new Float32Array(max + 1);
    let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i];
    if (Math.sqrt(e / x.length) < .008) return 0;
    let suma = 0;
    for (let t = 1; t <= max; t++) { let s = 0; for (let i = 0; i < W; i++) { const y = x[i] - x[i + t]; s += y * y; } suma += s; d[t] = suma ? s * t / suma : 1; }
    for (let t = min; t < max; t++) if (d[t] < .15) {
      while (t + 1 < max && d[t + 1] < d[t]) t++;
      const a = d[t - 1], b = d[t], c = d[t + 1], k = a + c - 2 * b;
      return sr / (t + (k ? (a - c) / (2 * k) : 0));
    }
    return 0;
  }
  // Cuántos semitonos se desvía de la nota, sin importar la octava en la que cantes: de -6 a 6
  const desvio = (f, n) => { const s = 12 * Math.log2(f / hz(n)); return s - 12 * Math.round(s / 12); };
  const flojas = (stats, n = 6) => Object.keys(stats).filter(c => stats[c].fallo > .1).sort((a, b) => stats[b].fallo - stats[a].fallo).slice(0, n);

  const nuevo = () => ({ hechas: {}, stats: {}, dias: {}, ultimo: '', racha: 0, reto: '', ajustes: { t: 0, puesto: -1, sonido: 'suave' } });
  // Fecha local, no UTC: a las 00:30 en Madrid ya es el día siguiente
  const dia = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
  const ayer = d => dia(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  const racha = (p, hoy = new Date()) => p.ultimo === dia(hoy) || p.ultimo === ayer(hoy) ? p.racha : 0;
  const buenas = s => s.b ?? Math.round(s.n * (1 - s.fallo)); // lo guardado antes no contaba los aciertos
  const apunta = (p, clave, bien, hoy = new Date()) => {
    const s = p.stats[clave] || { n: 0, b: 0, fallo: .5 }, d = p.dias[dia(hoy)] || [0, 0];
    const dias = Object.fromEntries(Object.entries({ ...p.dias, [dia(hoy)]: [d[0] + 1, d[1] + bien] }).sort().slice(-60));
    return { ...p, dias, stats: { ...p.stats, [clave]: { n: s.n + 1, b: buenas(s) + bien, fallo: +(s.fallo * .7 + (bien ? 0 : .3)).toFixed(3) } } };
  };
  const termina = (p, id, aciertos, hoy = new Date()) => ({
    ...p, hechas: id ? { ...p.hechas, [id]: Math.max(p.hechas[id] || 0, aciertos) } : p.hechas,
    racha: p.ultimo === dia(hoy) ? p.racha : racha(p, hoy) + 1, ultimo: dia(hoy)
  });
  // Junta dos progresos (este móvil, la cuenta o una copia) sin perder nada de ninguno
  function junta(a, b) {
    const mezcla = (x, y, gana) => { const o = { ...x }; for (const k in y) if (!(k in o) || gana(y[k], o[k])) o[k] = y[k]; return o; };
    const u = a.ultimo === b.ultimo ? (a.racha >= b.racha ? a : b) : a.ultimo > b.ultimo ? a : b;
    return { hechas: mezcla(a.hechas, b.hechas, (y, x) => y > x), stats: mezcla(a.stats, b.stats, (y, x) => y.n > x.n), dias: mezcla(a.dias, b.dias, (y, x) => y[0] > x[0]),
      ultimo: u.ultimo, racha: u.racha, reto: a.reto > b.reto ? a.reto : b.reto, ajustes: b.ajustes.t > a.ajustes.t ? b.ajustes : a.ajustes };
  }
  // Un archivo de copia puede venir roto o tocado: solo entra lo que tiene la forma esperada
  function limpia(d) {
    const p = nuevo(), num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b, fecha = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x), pares = o => Object.entries(o && typeof o === 'object' ? o : {});
    if (!d || typeof d !== 'object') return p;
    for (const [k, v] of pares(d.hechas)) if (/^[0-4]-[0-5]$/.test(k) && num(v, 0, 10)) p.hechas[k] = v;
    for (const [k, v] of pares(d.stats)) if (/^(nota|cmp|int|mel):-?\d{1,2}$|^(arp|acorde):(mayor|menor)$/.test(k) && v && num(v.n, 1, 1e6) && num(v.fallo, 0, 1)) p.stats[k] = { n: v.n, b: num(v.b, 0, v.n) ? v.b : buenas({ n: v.n, fallo: v.fallo }), fallo: v.fallo };
    for (const [k, v] of pares(d.dias)) if (fecha(k) && Array.isArray(v) && num(v[0], 0, 1e5) && num(v[1], 0, v[0])) p.dias[k] = [v[0], v[1]];
    if (fecha(d.ultimo) && num(d.racha, 0, 1e4)) { p.ultimo = d.ultimo; p.racha = d.racha; }
    if (fecha(d.reto)) p.reto = d.reto;
    const a = d.ajustes; if (a && num(a.t, 0, 1e14) && num(a.puesto, -1, 4) && SONIDOS.some(s => s[0] === a.sonido)) p.ajustes = { t: a.t, puesto: a.puesto, sonido: a.sonido };
    return p;
  }
  const siguiente = (p, z) => { const i = ZONAS[z].lecciones.findIndex((l, i) => !(z + '-' + i in p.hechas)); return i < 0 ? 5 : i; };

  return { ZONAS, INTERVALOS, SONIDOS, CANCIONES, nota, hz, semilla, pregunta, pista, baraja, ajusta, escucha, desvio, flojas, nuevo, dia, racha, buenas, apunta, termina, junta, limpia, siguiente };
})();
if (typeof module !== 'undefined') module.exports = Motor;
