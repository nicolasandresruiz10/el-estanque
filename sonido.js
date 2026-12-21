// Instrumentos hechos con código: no hay archivos de audio que descargar
const Sonido = (() => {
  const cuerdas = {};
  // Cuerda pulsada (Karplus-Strong): un chasquido que da vueltas y se va apagando
  function cuerda(ctx, f, brillo) {
    const id = f.toFixed(3) + brillo + ctx.sampleRate; if (cuerdas[id]) return cuerdas[id];
    const sr = ctx.sampleRate, N = Math.round(sr / f), b = ctx.createBuffer(1, Math.floor(sr * 2.2), sr), y = b.getChannelData(0);
    let previo = 0; for (let i = 0; i < N; i++) y[i] = previo = previo * (1 - brillo) + (Math.random() * 2 - 1) * brillo;
    const media = y.subarray(0, N).reduce((s, v) => s + v, 0) / N; for (let i = 0; i < N; i++) y[i] -= media;
    for (let i = N; i < y.length; i++) y[i] = .4985 * (y[i - N] + y[i - N - 1 < 0 ? 0 : i - N - 1]);
    let pico = 0; for (const v of y) pico = Math.max(pico, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] /= pico;
    b.afina = f * (N + .5) / sr; // el bucle mide medio paso de más: se corrige al reproducir
    return cuerdas[id] = b;
  }
  function onda(ctx, tipo, f, t, ataque, vol, largo, salida) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0005, t + largo);
    o.connect(g).connect(salida); o.start(t); o.stop(t + largo + .05); return o;
  }
  // Toca la nota n (semitonos desde do central) en el instante t
  function toca(ctx, cual, n, t, largo, vol, salida) {
    const f = Motor.hz(cual === 'bajo' ? n - 12 : n);
    if (cual === 'guitarra' || cual === 'bajo') {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = cuerda(ctx, f, cual === 'bajo' ? .25 : .6); s.playbackRate.value = s.buffer.afina;
      g.gain.setValueAtTime(vol * (cual === 'bajo' ? .75 : .5), t); g.gain.setValueAtTime(vol * (cual === 'bajo' ? .75 : .5), t + largo * .7); g.gain.linearRampToValueAtTime(0, t + largo + .1);
      s.connect(g).connect(salida); s.start(t); s.stop(t + largo + .15);
    } else if (cual === 'flauta') {
      const o = onda(ctx, 'sine', f, t, .07, .34 * vol, largo * 1.6, salida), vib = ctx.createOscillator(), p = ctx.createGain();
      vib.frequency.value = 5; p.gain.setValueAtTime(0, t); p.gain.linearRampToValueAtTime(f * .003, t + .5); vib.connect(p).connect(o.frequency); vib.start(t); vib.stop(t + largo * 1.6);
      onda(ctx, 'sine', f * 2, t, .05, .06 * vol, largo, salida); onda(ctx, 'triangle', f * 3, t, .02, .025 * vol, .3, salida);
    } else if (cual === 'piano') for (let k = 1; k < 7; k++) onda(ctx, 'sine', f * k, t, .006, .34 * vol / k ** 1.5, largo * (1.5 / k ** .6), salida);
    else for (const [k, v] of [[1, .3], [2, .1], [3, .04]]) onda(ctx, k === 1 ? 'triangle' : 'sine', f * k, t, .015, v * vol, largo, salida);
  }
  return { toca };
})();
