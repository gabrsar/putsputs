// Only metadata at startup. The player opens one score at a time.
(() => {
  const scores = [
    ['analog-rhythm', 'Âmbar em Dois', 40],
    ['antese', 'Lâmina de Parciais', 48],
    ['asas-de-luz', 'O Avesso da Luz', 44],
    ['atelier', 'Azul em Camadas', 40],
    ['aurum-vivo', 'A Copa Escuta', 48],
    ['bortle-2', 'Brasas no Zênite', 48],
    ['fractal-julia', 'Órbita em Defasagem', 48],
    ['motion-studies', 'Passo de Cobre', 50],
    ['quinta-fundicao', 'O Baile dos Cadinhos', 40],
    ['reator', 'Pulso de Tolerância', 44],
    ['relativistic-odyssey', 'O Peso de um Segundo', 48],
    ['reprise', 'Entre os Fones', 40],
    ['shader-club-fog', 'Pressão Violeta', 44.8],
    ['shader-fire', 'Dente de Brasa', 48],
    ['shader-laser', 'Roseta de Borracha', 40],
    ['shader-nebula-drift', 'Eco na Fenda', 48],
    ['shader-nebula-family', 'Queda Livre', 45],
    ['shader-saturn', 'A Distância de um Grão', 40],
    ['terrain-history', 'Serra Magnética', 40],
    ['travessia', 'Chão de Lua', 48],
    ['vfd', 'Fósforo e Cobre', 43.2],
    ['voos-chase', 'Flanco Incandescente', 40],
    ['voos-dragon', 'Pérola sob o Arco', 48],
    ['zen-pond-garden', 'Entre dois círculos', 48]
  ];
  const keys = new Map();
  for (const [score, name, duration] of scores) {
    const key = 'score-' + score;
    keys.set(score, key);
    window.PutsTracks[key] = {
      name, score, duration, preview:false, loop:true, author:'PutsPuts · Sound',
      file:'./assets/audio/' + key + '.mp3'
    };
  }

  // Other visuals borrow an existing score by family. Keep playing when two
  // successive visuals share a score, including variants of the same shader.
  const families = [
    [/^motion-study-/, 'motion-studies'],
    [/^voos-road|hyperdrive|aperture-run|warp-stars/, 'voos-chase'],
    [/^voos-spark|^zen-|garden|dog-friendly|^osc-/, 'zen-pond-garden'],
    [/^pista-|^avs-|tunnel|corridor|shock|choque/, 'shader-club-fog'],
    [/^milkdrop-|psychedelic|plasma|cosmic-pop/, 'shader-laser'],
    [/fractal|bulb|mandelbrot|menger|moire|octogram|kaleido/, 'fractal-julia'],
    [/nebula|space-|storm|aurora/, 'shader-nebula-drift'],
    [/embroidery|jacquard|pintura|ink-|perlin|handdrawn|opal/, 'atelier'],
    [/negroni|wine|guitar/, 'analog-rhythm'],
    [/science-|spectral|sound-wave|polar-|infinity-ribbon/, 'antese'],
    [/retro-|vfd-|scope-|fft-/, 'vfd'],
    [/fabrica|pipes|foundry/, 'quinta-fundicao']
  ];
  window.PutsScores = {
    forVisual(value) {
      const slug = String(value).replace(/^file:presets\//, '').replace(/\.(js|frag)$/, '');
      if (keys.has(slug)) return keys.get(slug);
      const group = families.find(([pattern]) => pattern.test(slug));
      return keys.get(group?.[1] || 'terrain-history');
    }
  };
})();
