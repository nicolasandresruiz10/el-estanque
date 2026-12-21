// Motor de El estanque: notas, lecciones, preguntas y progreso. Sin pantalla ni sonido, para poder probarlo solo.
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
    { nombre: 'Aguda o grave', mundo: 'estanque', lecciones: [
      ['Muy lejos', mas(12, 9), 'Aguda es como un silbido, grave como un trueno. Suenan dos notas y tú dices si la segunda es más aguda o más grave.'],
      ['Más cerca', mas(7, 5), 'Truco: tararea la primera nota. Si para llegar a la segunda tienes que subir la voz, es más aguda.'],
      ['Un saltito', mas(4, 3), 'Ahora el salto es corto. Escúchalas otra vez si dudas, no hay prisa ni vidas.'],
      ['Casi iguales', mas(2, 1), 'Estas dos son vecinas en el piano. Fíjate en si la segunda tira hacia arriba o hacia abajo.'],
      ['¿O la misma?', mas(7, 3, 1, 0), 'Cuidado: a veces la segunda es la misma nota. Si no notas ningún movimiento, es igual.']] },
    { nombre: 'Notas sueltas', mundo: 'estanque', lecciones: [
      ['Do y sol', claves('nota', 0, 7), 'Aquí decimos do, re, mi. En acordes y canciones verás letras. La es la A, y desde ahí sigues el abecedario.'],
      ['Do, mi y sol', claves('nota', 0, 4, 7), 'Siempre suena antes un do. Compara: mi está cerca de do y sol queda bastante más arriba.'],
      ['Con re', claves('nota', 0, 2, 4, 7), 'Re está pegada a do: es el paso más corto que vas a oír aquí.'],
      ['Con fa', claves('nota', 0, 2, 4, 5, 7), 'Fa vive justo encima de mi, sin tecla negra en medio. Suena como si quisiera bajar a mi.'],
      ['Con la y si', claves('nota', 0, 2, 4, 5, 7, 9, 11), 'Si suena a tensión, como que pide subir al siguiente do. La es más tranquila.']] },
    { nombre: 'Intervalos', mundo: 'estanque', lecciones: [
      ['Quinta y octava', claves('int', 7, 12), 'Un intervalo es la distancia entre dos notas. En la octava, las dos parecen la misma nota, una más aguda.'],
      ['Con la tercera', claves('int', 4, 7, 12), 'La tercera es un salto corto y dulce, como de do a mi. La quinta suena abierta, como de do a sol.'],
      ['Con la cuarta', claves('int', 4, 5, 7, 12), 'La cuarta se parece a la quinta, pero suena a arranque, como de do a fa.'],
      ['Con la segunda', claves('int', 2, 4, 5, 7, 12), 'La segunda es un solo paso, como de do a re. Es el salto más corto de esta zona.'],
      ['Sexta y séptima', claves('int', 2, 4, 5, 7, 9, 11, 12), 'La séptima roza la octava sin llegar y por eso suena tensa. La sexta es amplia y suave.']] },
    { nombre: 'Acordes y melodías', mundo: 'estanque', lecciones: [
      ['Mayor o menor', claves('arp', 'mayor', 'menor'), 'Un acorde son varias notas a la vez. El mayor suele sonar más luminoso y el menor más oscuro. Primero van de una en una.'],
      ['Todas a la vez', claves('acorde', 'mayor', 'menor'), 'Ahora las tres notas suenan juntas. No intentes separarlas: quédate con la sensación.'],
      ['Tres notas', claves('mel', 3), 'Escucha la melodía y repítela en el piano. Siempre empieza en do.'],
      ['Cuatro notas', claves('mel', 4), 'Una nota más, y ahora también salen re y fa. Cántala por dentro antes de tocar.'],
      ['Cinco notas', claves('mel', 5), 'La más larga. Piensa en si cada nota sube o baja respecto a la anterior.']] },
    { nombre: 'Las negras', mundo: 'bosque', lecciones: [
      ['Medio paso', mas(1, 2), 'De una tecla a la de al lado, contando las negras, hay medio paso. Sostenido (#) es medio paso arriba y bemol (b) medio paso abajo.'],
      ['Entre do y re', claves('nota', 0, 1, 2), 'La negra entre do y re tiene dos nombres: do# si subes desde do, reb si bajas desde re. Suena igual.'],
      ['Entre re y mi', claves('nota', 0, 2, 3, 4), 'Aquí está re#, que también se llama mib. Comparada con mi, suena más oscura.'],
      ['Entre fa y sol', claves('nota', 0, 5, 6, 7), 'Fa# o solb está justo a mitad de la octava. Con el do suena muy inquieta.'],
      ['Entre sol y si', claves('nota', 0, 7, 8, 9, 10, 11), 'Quedan dos: sol# (lab) y la# (sib). Entre si y do no hay negra, y entre mi y fa tampoco.']] }
  ].map(z => {
    const lecciones = z.lecciones.map(([nombre, claves, garza]) => ({ nombre, claves, garza }));
    lecciones.push({ nombre: 'Repaso final', claves: [...new Set(lecciones.flatMap(l => l.claves))], garza: 'Todo lo de esta zona mezclado. Lo que más te ha costado saldrá más veces.' });
    return { ...z, lecciones };
  });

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
  const flojas = (stats, n = 6) => Object.keys(stats).filter(c => stats[c].fallo > .1).sort((a, b) => stats[b].fallo - stats[a].fallo).slice(0, n);

  const nuevo = () => ({ hechas: {}, stats: {}, ultimo: '', racha: 0 });
  // Fecha local, no UTC: a las 00:30 en Madrid ya es el día siguiente
  const dia = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
  const ayer = d => dia(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  const racha = (p, hoy = new Date()) => p.ultimo === dia(hoy) || p.ultimo === ayer(hoy) ? p.racha : 0;
  const apunta = (p, clave, bien) => {
    const s = p.stats[clave] || { n: 0, fallo: .5 };
    return { ...p, stats: { ...p.stats, [clave]: { n: s.n + 1, fallo: +(s.fallo * .7 + (bien ? 0 : .3)).toFixed(3) } } };
  };
  const termina = (p, id, aciertos, hoy = new Date()) => ({
    ...p, hechas: id ? { ...p.hechas, [id]: Math.max(p.hechas[id] || 0, aciertos) } : p.hechas,
    racha: p.ultimo === dia(hoy) ? p.racha : racha(p, hoy) + 1, ultimo: dia(hoy)
  });
  // Junta lo de este móvil y lo guardado en la cuenta sin perder nada de ninguno
  function junta(a, b) {
    const hechas = { ...a.hechas }, stats = { ...a.stats };
    for (const k in b.hechas) hechas[k] = Math.max(hechas[k] || 0, b.hechas[k]);
    for (const k in b.stats) if (!stats[k] || b.stats[k].n > stats[k].n) stats[k] = b.stats[k];
    const u = a.ultimo === b.ultimo ? (a.racha >= b.racha ? a : b) : a.ultimo > b.ultimo ? a : b;
    return { hechas, stats, ultimo: u.ultimo, racha: u.racha };
  }
  const siguiente = (p, z) => { const i = ZONAS[z].lecciones.findIndex((l, i) => !(z + '-' + i in p.hechas)); return i < 0 ? 5 : i; };

  return { ZONAS, INTERVALOS, nota, hz, pregunta, baraja, flojas, nuevo, dia, racha, apunta, termina, junta, siguiente };
})();
if (typeof module !== 'undefined') module.exports = Motor;
