(() => {
  const select=document.getElementById('preset');
  const description=document.getElementById('preset-description');
  const hiddenPresets=new Set([
    'file:presets/fire-pilot.js','file:presets/fft-playground.js',
    'file:presets/scope-bench.js','file:presets/scope-phase.js',
    'file:presets/shader-neon-district.js','file:presets/cloud-creatures.js','file:presets/aurora.js'
  ]);
  const library=[
    {name:'Zen · Ondas harmônicas',path:'presets/zen-harmonics.frag',text:'Ondas suaves em camadas. Escolha Banho de cor para uma transição lenta de tons com luzes sincronizadas à tela.'},
    {name:'Zen · Arte com fios',path:'presets/zen-string-spiral.frag',text:'Desenhe espirais, leques e curvas ao ritmo da música.'},
    {name:'Zen · Jardim japonês',path:'presets/zen-pond-garden.frag',text:'Nuvens passam sobre um lago tranquilo. Pétalas e folhas caem perto da margem, entre reflexos e ondulações.'},
    {name:'Veja o som · primeira escuta',path:'presets/see-sound.js',text:'Uma linha de luz revela a música: graves à esquerda, agudos à direita; a altura acompanha a intensidade.'},
    {name:'★ Histórico 3D · visual.js',path:'visual.js',text:'Histórico de 30 segundos com bandas agrupadas e órbita automática no eixo Z.'},
    {name:'Caleidoscópio · pintura sonora',path:'presets/kaleido-pintura.js',text:'O espectro desenha os traços, e a música alterna pinceladas e efeitos nos espelhos. S muda os eixos; N limpa a tinta.'},
    {"name": "Caleidoscópio · mandala líquida", "path": "presets/kaleido-liquid.js", "text": "A mandala se transforma suavemente entre oito espelhos líquidos e doze pétalas, acompanhando a música."},
    {name:'Substrate · tinta mineral',path:'presets/perlin-current.js',text:'Adaptação musical inspirada no Substrate de Jared Tarbell e baseada no código original. A música move as fissuras, que renascem ao encontrar outra fissura ou atingir uma borda. Clique para recomeçar.'},
    {name:'Mandala · tinta e luz',path:'presets/ink-mandala.js',text:'Anéis de tinta branca se abrem e fecham em simetrias harmônicas sobre fundo preto.'},
    {name:'Tapeçaria · emissão estéreo',path:'presets/spectral-stereo.js',text:'O corte de frequências é vertical. O histórico de cada canal flui do centro para seu lado. Em mono, os canais se espelham.'},
    {name:'Tapeçaria · blocos laterais',path:'presets/spectral-weave-lateral.js',text:'As células da Tapeçaria original fluem do centro para as bordas. Clique no palco para inverter o fluxo.'},
    {name:'Tapestry 2 · Wow!',path:'presets/spectral-wow.js',text:'Traços brancos empilhados sobre fundo preto, com picos que respondem às frequências da música.'},
    {"name": "Violão · madeira e ressonância", "path": "presets/guitar-resonance.js", "text": "Violão deitado, seis cordas excitadas pelo áudio. Passe o mouse pressionado sobre as cordas para dedilhar."},
    {"name": "Handdrawing · sismógrafo à mão", "path": "presets/handdrawn-garden.js", "text": "A caneta vai e volta sobre a textura de papel que cobre o palco; o histórico fica imóvel e apaga devagar. Frequência e amplitude desenham os arcos. P pausa o traço; N limpa."},
    {"name": "Infinity · desenho por frequência", "path": "presets/infinity-ribbon.js", "text": "Uma linha por faixa, com centro e tamanho em Perlin. O rastro gira e se expande aos poucos enquanto desaparece atrás do traço novo."},
    {"name": "Sofá · trama setentista", "path": "presets/couch-jacquard.js", "text": "Tecido retro de chevrons entrelaçados, fios e cores de estofado. Ondulações suaves e reflexos passam pelos fios; clique troca a paleta."},
    {name:'Bordado · bastidor musical',path:'presets/embroidery-hoop.js',text:'Linhas costuram um desenho botânico conectado ao longo de minutos. Cada faixa de áudio tem seu ponto e sua cor. Clique troca o pano.'},
    {name:'Ruby · visuais para cães',path:'presets/dog-friendly.js',text:'Passarinhos cruzam o fundo devagar e formiguinhas passam em fila. De vez em quando, um passarinho leva uma bolinha no bico. Clique para lançar o próximo brinquedo.'},
    {name:'Analog Rhythm',path:'presets/analog-rhythm.js',text:'Do ponteiro ao fósforo. A câmera percorre um aparelho estéreo no ritmo da música.'},
    {"name": "VFD", "path": "presets/vfd.js", "text": "Quinze mostradores fluorescentes. Clique no visor para alternar FPS, hora e data."},
    {"name": "Sound Waves · matéria em interferência", "path": "presets/sound-wave-field.js", "text": "Campo amplo de interferência com duas fontes, waveform no relevo e vinheta suave; clique move a fonte e W alterna linhas/pontos."},
    {name:'Moiré Fluido · zoom e metamorfose',path:'presets/moire-fluid.js',text:'Moiré com espessura, cores, ângulos, zoom e proporções seguindo alvos aleatórios independentes e suaves.'},
    {name:'Relativistic Odyssey',path:'presets/relativistic-odyssey.js',text:'Atravesse um cinturão de destroços, mergulhe no plasma e veja a música ecoar em torno de um buraco negro.'},
    {name:'Shader · Distrito neon',path:'presets/shader-neon-district.js',text:'Viagem entre prédios e letreiros de neon refletidos no asfalto molhado.'},
    {name:'Shader · Ruínas em trânsito',path:'presets/shader-ruin-flight.js',text:'Sobrevoe uma cidade em ruínas com tráfego ao ritmo da música.'},
    {name:'Shader · Aurora',path:'presets/aurora.js',text:'Cortinas de luz ondulam no céu com as frequências da música.'},
    {name:'Shader · Nuvens',path:'presets/cloud-creatures.js',text:'Camadas de nuvens se movem com o vento, iluminadas pelo sol.'},
    {name:'Shader · Ondas de veludo',path:'presets/couch-velvet-waves.js',text:'Uma trama de sofá em veludo ondula com a música. Clique para trocar a paleta.'},
    {name:'Shader · Túnel de prismas',path:'presets/prism-tunnel.js',text:'Viagem por um túnel que guarda o histórico do espectro musical.'},
    {name:'Shader · Braseiro experimental',path:'presets/fire-pilot.js',text:'Simulação de fogo musical na GPU.'},
    {name:'Shader · FFT Playground',path:'presets/fft-playground.js',text:'Uma linha branca sobre fundo preto mostra o espectro ao vivo. Ponto de partida para editar seu próprio shader.'},
    {name:'Shader · Corrente de fósforo',path:'presets/shader-phosphor-current.frag',text:'Pontos de fósforo percorrem anéis deformados. Graves alargam as células e agudos acendem os pontos.'},
    {name:'Shader · Arrays',path:'presets/shader-arrays.js',text:'Íris de vidro com doze camadas de lâminas e giro em cascata.'},
    {name:'Shader · Raios',path:'presets/shader-storm.js',text:'Combine o céu, a chuva e as descargas sobre o lago. O céu dinâmico reage aos picos da música.'},
    {name:'Shader · Estuário elétrico',path:'presets/shader-electric-estuary.frag',text:'Duas margens de malha triangular seguem um horizonte sinuoso. Graves levantam a malha e agudos iluminam seus nós.'},
    {name:'Shader · Maré cromática',path:'presets/shader-chromatic-tide.frag',text:'Pigmentos quentes e frios se dobram como tinta. Médios curvam as faixas e agudos revelam centelhas no grão.'},
    {name:'MilkDrop · Vórtice de vidro',path:'presets/milkdrop-glass-eddy.js',text:'Um pentágono de vidro e a onda do áudio deixam espirais que se torcem a cada quadro. Importe seus próprios arquivos .milk pelo editor.'},
    {name:'Shader · Túnel de íris',path:'presets/shader-aperture-run.js',text:'Voo em primeira pessoa por túneis com janelas musicais, armadilhas e portas recortadas. O HUD projeta a rota e destrava portas. Use as setas para escolher saídas dos discos e F ou clique no palco para disparar.'},
    {"name": "Shader · fogo turbulento", "path": "presets/shader-fire.js", "text": "Fogo volumétrico sobre um leito amplo de brasas, fumaça oclusiva e plumas térmicas geradas pelos ataques."},
    {"name": "Shader · difração de pista", "path": "presets/shader-laser.js", "text": "Uma roseta de difração protagonista, ordens secundárias discretas e simetrias que sofrem mutações lentas."},
    {name:"Shader · Octogramas orbitais",path:"presets/shader-octogram.js",text:"Arquitetura transparente com galerias e cópias recursivas do octograma; a música alterna os planos em destaque."},
    {name:"Shader · Grade de pressão",path:"presets/shader-space-grid.frag",text:"Graves curvam o piso e o teto. Cada coluna acende com uma frequência, dos graves no centro aos agudos nas bordas."},
    {name:"Shader · Órbita espectral",path:"presets/shader-space-ring.frag",text:"Um anel inclinado com 160 barras. Os graves expandem o núcleo e os agudos desenham as pontas."},
    {name:"Shader · Planos de som",path:"presets/shader-space-planes.frag",text:"Doze lâminas em perspectiva. Cada plano mostra uma faixa do espectro, dos graves à frente aos agudos ao fundo."},
    {name:"Fractal · Mergulho de Mandelbrot",path:"presets/mandelbrot-dive.js",text:"Em queda livre, a câmera se vira para olhar para cima e volta. Os graves engrossam as camadas e os médios deslocam a passagem pelo fractal."},
    {name:"Fractal · Galerias de Menger",path:"presets/shader-menger.frag",text:"Viagem por um labirinto de cubos. Graves aceleram o voo, médios guiam as curvas e agudos iluminam as juntas."},
    {name:"Fractal · Opala",path:"presets/shader-opal.frag",text:"Uma órbita entre cristais octaédricos. A música conduz a câmera e muda os reflexos do cristal."},
    {name:"Shader · Jardim fractal",path:"presets/shader-bulb-atlas.js",text:"Jardim fractal com filamentos e braços perturbados suavemente por doze regiões do espectro."},
    {name:"Mandala · nebulosa fractal",path:"presets/shader-nebula-mandala.js",text:"Nuvens cromáticas em 4 a 12 pétalas espelhadas. Graves mudam a simetria, médios deformam as dobras e agudos iluminam o fractal.",credit:"Espelhar as nuvens criou uma mandala de 4 a 12 pétalas guiadas pelos graves. As pétalas têm cores vivas e o miolo é mais suave para dar profundidade."},
    {name:"Nebular Afterglow · versão musical",path:"presets/shader-nebular-afterglow.js",text:"Adaptação próxima do original de Geckoo1337. Graves impulsionam a viagem, médios acendem as nuvens e agudos iluminam o halo.",credit:"Mantivemos a composição próxima do original. Os graves impulsionam a viagem, os médios realçam as nuvens e os agudos acendem o halo. Limitamos os passos do shader para evitar manchas pretas."},
    {name:"Nebulosa · halo fractal",path:"presets/shader-fractal-halo.js",text:"Nuvens cromáticas e um halo de dobras fractais. Graves iluminam o núcleo, médios acendem o gás e agudos realçam o halo.",credit:"Criamos um percurso que curva por bolsões na névoa, com avanço guiado pelos graves. Os desvios trazem trepidação e desfoque, e o halo fica mais discreto no centro."},
    {name:"Shader · Deriva estelar",path:"presets/shader-nebula-drift.js",text:"Universo em camadas de estrelas, gigantes, gás emissivo e poeira oclusiva; frequências ionizam regiões diferentes."},
    {name:"Shader · Laser na fumaça",path:"presets/shader-club-fog.js",text:"Projetores com abertura e mira independentes, varreduras, oclusões e raros feixes direcionados ao espectador."},
    {name:'Shader · Corredor de luz',path:'presets/shader-luminous-corridor.js',text:'Barras luminosas em um corredor curvo profundo; doze regiões do espectro e ecos musicais. Base: Jan Mróz (jaszunio15), CC BY 3.0; adaptação putsputs.'},
    {name:'Shader · Dobra estelar',path:'presets/shader-warp-stars.js',text:'Dobra suave. A música aproxima estrelas e os picos fortes acendem um brilho.'},
    {name:'Caleidoscópio · seda',path:'presets/kaleido-silk.js',text:'Seda espelhada com rastros luminosos. A média de faixas ativas muda a simetria.'},
    {name:'Caleidoscópio · vitral',path:'presets/kaleido-glass.js',text:'Peças de vidro colorido com histórico, bordas suavizadas e bloom.'},
    {"name": "Braseiro · fogo vivo", "path": "presets/doom-fire.js", "text": "Fogo em resolução reduzida com advecção longa, combustível por frequência, rajadas Perlin e brasas que sobem."},
    {name:'Polar · tear espectral',path:'presets/polar-loom.js',text:'Observatório polar facetado, amostragem espelhada e oito segundos de memória.'},
    {"name": "Polar · rosas luminosas", "path": "presets/polar-rose.js", "text": "Rosas harmônicas com nervuras, bloom, centelhas e respiração musical. Detalhes surgem e somem com as frases."},
    {"name": "Color Mix · sirenes na noite", "path": "presets/color-additive.js", "text": "Reflexos vermelhos e azuis como luzes de polícia através de vidro, alternância musical e manchas de luz."},
    {"name": "Hyperdrive · nascedouro musical", "path": "presets/hyperdrive.js", "text": "Espectro espelhado, luz de entrada e paisagens geométricas nas paredes; cada trecho guarda suas cores musicais."},
    {name:'Procedural MoGraph',path:'presets/mograph.js',text:'Nove esculturas articuladas. Combine geometria, ramificações, materiais e cenários.'},
    {name:'Arrays',path:'presets/arrays.js',text:'Repita uma peça em 3D. Combine trajetórias, materiais e torção com a música.'},
    {name:'Fractal',path:'presets/fractal-julia.js',text:'Escolha a geometria e deixe a música alterar a fórmula, a cor ou a profundidade.'},
    {name:'Pontos · tinta permanente',path:'presets/permanent-points.js',text:'A música deposita pigmentos no palco. A tinta antiga se estica, borra e deixa franjas cromáticas.'},
    {name:'Terreno · mundo musical',path:'presets/terrain-history.js',text:'Mundo musical com grade quadrada sem diagonais, faces opacas, antialiasing e 24 segundos de histórico.'},
    {"name": "AVS · Bass Spin néon", "path": "presets/avs-bass-spin.js", "text": "Lâminas guiadas pelos graves, memória de rotação, bloom e pequenos ecos nas viradas."},
    {name:'Wireframe · Orbital',path:'presets/wireframe-orbital.js',text:'Formas giratórias com resposta musical por face ou segmento.'},
    {name:'Terreno · Picos orbitais',path:'presets/wireframe-peaks.js',text:'Montanhas sólidas crescem em camadas, com agudos perto da câmera e graves no horizonte.'},
    {name:'AVS · Dot Plane',path:'presets/avs-dot-plane.js',text:'Releitura do horizonte pontilhado modulado por ondas e espectro.'},
    {name:'AVS · Scope Star',path:'presets/avs-scope-star.js',text:'Roseta em perspectiva, pétalas e cores em transição, com ecos que se abrem e se dissipam.'},
    {name:'AVS · Roto Feedback',path:'presets/avs-roto-feedback.js',text:'Fitas espectrais com rotação, distorção e rastros luminosos em expansão.'},
    {name:'Retrô · Spectrum 98',path:'presets/retro-spectrum.js',text:'Barras de fósforo e picos em queda numa tela CRT com curvatura, scanlines e vinheta.'},
    {name:'Osciloscópio · bancada analógica',path:'presets/scope-bench.js',text:'Tubo verde com retícula gravada e persistência de fósforo. O disparo na subida estabiliza a forma de onda do áudio.'},
    {name:'Osciloscópio · monitor de fase',path:'presets/scope-phase.js',text:'Um feixe âmbar desenha a relação entre os canais. Em mono, compara a onda com uma cópia atrasada.'},
    {name:'Retrô · Osciloscópio CRT',path:'presets/retro-scope.js',text:'Onda real do áudio com rastros de fósforo. Troque o Modelo para usar a bancada analógica, a janela longa ou o monitor de fase.'},
    {name:'Retrô · Vórtice de fósforo',path:'presets/retro-vortex.js',text:'Laços puxados pelo grave deixam espirais de cor com realimentação.'},
    {"name": "Psicodélico · plasma líquido", "path": "presets/psychedelic-liquid.js", "text": "Rios cromáticos com memória desfocada, dobras Perlin, glow e centelhas que entram em certas frases."},
    {"name": "Psicodélico · túnel cromático", "path": "presets/psychedelic-tunnel.js", "text": "Anéis luminosos em perspectiva, dobras fluidas e profundidade que respiram com a música."},
    {"name": "Micélio · raízes por frequência", "path": "presets/organic-mycelium.js", "text": "Raízes partem de pontos espalhados pelo palco. A amplitude dita a velocidade, e os picos fortes bifurcam os caminhos."},
    {name:'Lounge · veludo e vinho',path:'presets/wine-velvet.js',text:'Fitas de veludo ondulam com a música, entre reflexos rubi e dourados.'},
    {name:'Lounge · âmbar e negroni',path:'presets/negroni-amber.js',text:'Mergulho lento entre molduras de vidro âmbar, com torção suave e reflexos musicais.'},
    {name:'Areia de Chladni',path:'presets/science-chladni.frag',text:'A areia se concentra onde a placa quase não vibra. Misture harmônicos e explore os nós em ouro, porcelana ou obsidiana.'},
    {name:'Dueto de ondas',path:'presets/science-duet.frag',text:'Onde crista e vale se anulam, aparece uma faixa escura. Em Fontes, escolha Ondas L/R para modular a interferência ou L/R puro para desenhar cada canal. Sem estéreo, ambos usam a onda mono.'},
    {name:'Cóclea de luz',path:'presets/science-cochlea.frag',text:'Dos graves no centro aos agudos na borda. Cada traço cresce com uma faixa da FFT. Memória acrescenta ecos ou distribui cinco segundos de som pela espiral.'},
    {name:'Cóclea 3D · Terreno espiral',path:'presets/science-cochlea-3d.js',text:'O espectro sobe em caixas ao longo da espiral. A aresta acesa mostra o presente e as fileiras atrás dela guardam o relevo das últimas batidas.'},
    {name:'Tapeçaria · espectrograma',path:'presets/spectral-weave.js',text:'Doze segundos em células de cor: frequência × tempo, com ataques destacados.'}
  ];
  const group=document.createElement('optgroup');group.label='Biblioteca · editáveis no WebStorm';
  for(const entry of library){
    const option=new Option(entry.name,'file:'+entry.path);
    option.hidden=hiddenPresets.has(option.value);
    group.append(option);
  }
  // Butterchurn's default MilkDrop pack, version 2.4.7.
  const classicsGroup=document.createElement('optgroup');classicsGroup.label='Clássicos do MilkDrop';
  const classics=[
    ["mig-304", "Mig 304 · Geiss Remix 2", "Geometria das ondas · Mig + Geiss · Traçado X/Y com os dois canais de áudio."],
    ["atom-smasher", "Atom Smasher", "Geometria das ondas · Benski · Dois anéis se deformam com os canais esquerdo e direito."],
    ["alien-web-bouncer", "Alien Web Bouncer", "Geometria das ondas · Flexi · A onda percorre uma teia de curvas e reflexos."],
    ["blue-light-condition", "Blue Light Condition · More Flash Mix", "Geometria das ondas · Phat, Yin + Eo.S. · Dois traços se abrem ao ritmo da soma dos canais."],
    ["artificial-poles", "Artificial Poles · Orbit Mix", "Geometria das ondas · Yin + Phat · Órbitas pulsantes desenhadas pelas ondas estéreo."],
    ["fractaldrop-triple-mix","FractalDrop (Triple Mix)","MilkDrop clássico · Rovastar + Loadus + Geiss"],
    ["skylight-stained-glass-majesty","Skylight (Stained Glass Majesty)","MilkDrop clássico · Eo.S. + Zylot"],
    ["area-51","Area 51","MilkDrop clássico · Flexi"],
    ["extreme-heat","Extreme Heat","MilkDrop clássico · Martin"],
    ["cauldron-painterly-2","Cauldron (Painterly 2)","MilkDrop clássico · Geiss"],
    ["magellans-nebula","Magellan’s Nebula","MilkDrop clássico · TonyMilkdrop + Flexi"],
    ["acid-wiring","Acid Wiring","MilkDrop clássico · Martin"],
    ["rewop","Rewop","MilkDrop clássico · Unchained"],
    ["smashing-fractals-acid-etching","Smashing Fractals (Acid Etching)","MilkDrop clássico · Flexi"],
    ["songflower-moss-posy","Songflower (Moss Posy)","MilkDrop clássico · Aderrasi"],
    ["alien-fish-pond","Alien Fish Pond","MilkDrop clássico · Flexi"],
    ["ghost-city","Ghost City","MilkDrop clássico · Martin"],
    ["bouncing-balls-double-mindblob-neon","Bouncing Balls (Double Mindblob Neon)","MilkDrop clássico · Flexi"],
    ["tokamak-witchery","Tokamak Witchery","MilkDrop clássico · Flexi + Fishbrain + Geiss + Martin"],
    ["oozing-resistance","Oozing Resistance","MilkDrop clássico · Rovastar"],
    ["diamond-cutter-camille","Diamond Cutter (Camille)","MilkDrop clássico · Martin + Flexi"],
    ["neon-mindblob-grafitti","Neon Mindblob Grafitti","MilkDrop clássico · Flexi + Fishbrain"],
    ["thumb-drum","Thumb Drum","MilkDrop clássico · Geiss"],
    ["swing-out-on-the-spiral","Swing Out on the Spiral","MilkDrop clássico · Flexi"],
    ["vector-exp-1","Vector Exp 1","MilkDrop clássico · Suksma"],
    ["infused-with-the-spiral","Infused With the Spiral","MilkDrop clássico · Flexi"],
    ["infinity-2010-update","Infinity (2010 Update)","MilkDrop clássico · Martin"],
    ["jelly-showoff-parade","Jelly Showoff Parade","MilkDrop clássico · Flexi + Stahlregen"],
    ["sunflower-passion-enlightment-mix","Sunflower Passion (Enlightment Mix)","MilkDrop clássico · Suksma + Rovastar + Phat + Flexi + Martin"],
    ["wormhole-pillars-hall-of-shadows","Wormhole Pillars (Hall of Shadows)","MilkDrop clássico · Unchained + Rovastar"],
    ["witchcraft-reloaded","Witchcraft Reloaded","MilkDrop clássico · Martin"],
    ["glowsticks-v2-05-and-proton-lights","Glowsticks v2 05 and Proton Lights","MilkDrop clássico · Eo.S. + Krash + Phat"],
    ["the-neverending-explosion-of-red-liquid-fire","The Neverending Explosion of Red Liquid Fire","MilkDrop clássico · Cope"],
    ["mandala-chasers","Mandala Chasers","MilkDrop clássico · Phat + Fishbrain + Eo.S."],
    ["astral-projection","Astral Projection","MilkDrop clássico · Flexi + Martin"],
    ["charisma","Charisma","MilkDrop clássico · Martin"],
    ["what-is-the-matrix","What Is the Matrix","MilkDrop clássico · Flexi"],
    ["leonardo-da-vincis-balloon","Leonardo Da Vinci’s Balloon","MilkDrop clássico · TonyMilkdrop + Flexi"],
    ["enterstate","Enterstate","MilkDrop clássico · Martin + Flexi + Fishbrain + Sto"],
    ["mandelbox-explorer","Mandelbox Explorer","Fractais MilkDrop · Martin · Graves modulam o avanço e o foco. Médios guiam a rotação e a cor."],
    ["hurricane-nightmare-posterize-mix","Hurricane Nightmare (Posterize Mix)","MilkDrop clássico · Rovastar + Geiss"],
    ["mashup-431","Mashup (431)","MilkDrop clássico · $$ Royal"],
    ["sawtooth-grin-roam","Sawtooth Grin Roam","MilkDrop clássico"],
  ].map(([slug,name,text])=>({name:'MilkDrop · '+name,path:'presets/milkdrop-'+slug+'.js',text}));
  for(const entry of classics)classicsGroup.append(new Option(entry.name,'file:'+entry.path));
  library.push(...classics);
  const labGroup=document.createElement('optgroup');labGroup.label='MilkDrop Lab · catálogo';
  for(const record of window.PutsPutsLabCatalog||[]){
    const value='lab-published:'+record.id;
    library.push({value,name:record.name,code:MilkDrop.labCode(record.preset),milkdrop:true,text:'Criado no MilkDrop Lab'});
    labGroup.append(new Option(record.name,value));
  }
  select.replaceChildren(group,classicsGroup,labGroup);select.value='file:visual.js';description.textContent=library[0].text;
  const legacyChange=select.onchange;
  let disabled=new Set();
  try{const stored=JSON.parse(localStorage.getItem('avs-disabled-presets-v1')||'[]');if(Array.isArray(stored))disabled=new Set(stored);}catch{}
  const mergedPetals='file:presets/kaleido-petals.js', mergedMandala='file:presets/kaleido-liquid.js';
  if(disabled.delete(mergedPetals))disabled.add(mergedMandala);
  const entryValue=entry=>entry.value||'file:'+entry.path;
  const modeKey='avs-library-mode-v1';
  const modes=['all','zen','intense'];
  let mode='all';
  try{const stored=localStorage.getItem(modeKey);if(modes.includes(stored))mode=stored;}catch{}
  const zen=new Set(('wireframe-orbital wireframe-peaks see-sound terrain-history aurora cloud-creatures couch-jacquard dog-friendly embroidery-hoop fft-playground guitar-resonance handdrawn-garden ink-mandala kaleido-silk lorenz-silk negroni-amber organic-mycelium painting-drying perlin-current permanent-points polar-loom polar-rose retro-aurora shader-nebula-drift shader-nebular-afterglow sound-wave-field waiting-room wine-velvet').split(' '));
  for(const slug of ['zen-harmonics','zen-string-spiral','zen-pond-garden'])zen.add(slug);
  const intense=new Set(('arrays shader-arrays avs-bass-spin avs-roto-feedback avs-scope-star couch-dancing-weave doom-fire fire-pilot hyperdrive kaleido-glass kaleido-pintura prism-tunnel psychedelic-liquid psychedelic-tunnel retro-vortex shader-aperture-run shader-storm shader-club-fog shader-electric-estuary shader-fire shader-laser shader-luminous-corridor shader-neon-district shader-octogram shader-ruin-flight shader-warp-stars spectral-prisms spectral-wow').split(' '));
  function allows(value,modeFilter=mode){
    if(modeFilter==='all')return true;
    const slug=value.replace(/^file:presets\//,'').replace(/\.(js|frag)$/,'');
    return modeFilter==='zen'?zen.has(slug):!zen.has(slug);
  }
  function isIntense(value){
    const slug=value.replace(/^file:presets\//,'').replace(/\.(js|frag)$/,'');
    return intense.has(slug)||slug==='relativistic-odyssey'||slug.startsWith('milkdrop-')||value.startsWith('milkdrop:')||
      (value.startsWith('local:')||value.startsWith('lab-'))&&!!findEntry(value)?.milkdrop;
  }
  const included=value=>allows(value)&&!disabled.has(value)&&!hiddenPresets.has(value);
  const gardenPath='presets/zen-pond-garden.frag',gardenValue='file:'+gardenPath;
  const gardenOption=[...select.options].find(option=>option.value===gardenValue);
  let gardenPreparing=true,preparedGarden;
  gardenOption.disabled=true;
  const available=value=>value!==gardenValue||!gardenPreparing;
  function setMode(next){
    if(!modes.includes(next))return;
    mode=next;
    try{localStorage.setItem(modeKey,mode);}catch{}
    bag=[];
    const pool=library.map(entryValue).filter(included);
    if(shuffle&&pool.filter(inSequence).length<2)stopShuffle();
    if(!allows(select.value)){
      const preferred=next==='zen'?'file:presets/terrain-history.js':'file:presets/shader-laser.js';
      load(pool.includes(preferred)?preferred:pool[0]||preferred);
    }
    announceLibrary();
  }
  const announceLibrary=()=>document.dispatchEvent(new Event('avs-library-changed'));
  function persistEnabled(){
    try{localStorage.setItem('avs-disabled-presets-v1',JSON.stringify([...disabled]));}catch{}
    bag=[];announceLibrary();
  }
  let revision=0,loading=false,shuffle=false,nextAt=0,bag=[],lastSwitch=0,pausedAt=null,detector=null,changeFrames=0;
  const interval=document.getElementById('shuffle-interval');
  let lastInterval='60',songTrack=null,lastAudible=null,sawSignal=false,switchedInSilence=false;
  const SILENCE_MS=6000;
  function resetSong(now){
    songTrack=window.avsPlayer?.sequenceTrack??null;
    lastAudible=now;
    sawSignal=false;
    switchedInSilence=false;
  }
  function songBoundary(now){
    const track=window.avsPlayer?.sequenceTrack??null;
    if(track){
      if(track===songTrack)return false;
      resetSong(now);
      return true;
    }
    if(songTrack)resetSong(now);
    if(typeof a==='undefined')return false;
    if(a.sequenceLevel>=.001){
      sawSignal=true;
      lastAudible=now;
      switchedInSilence=false;
    }
    if(sawSignal&&!switchedInSilence&&now-lastAudible>=SILENCE_MS){
      switchedInSilence=true;
      return true;
    }
    return false;
  }
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function updateProgress(now){
    const fraction=shuffle&&interval.value!=='song'&&!reducedMotion.matches?Math.min(1,Math.max(0,((pausedAt??now)-lastSwitch)/(nextAt-lastSwitch))):0;
    interval.style.setProperty('--interval-progress',`${fraction*100}%`);
  }
  function syncClock(now){
    if(!shuffle)return;
    if(loading||document.hidden||window.avsPlayer?.isPaused){
      pausedAt??=now;
    }else if(pausedAt!==null){
      const pausedFor=now-pausedAt;
      lastSwitch+=pausedFor;nextAt+=pausedFor;if(lastAudible!==null)lastAudible+=pausedFor;pausedAt=null;
    }
  }
  const schedule=()=>{
    if(!shuffle)return;
    lastSwitch=performance.now();
    pausedAt=null;
    const duration=interval.value==='song'?Infinity:interval.value==='dynamic'?45000+Math.random()*75000:Math.max(5000,Number(interval.value)*1000);
    nextAt=lastSwitch+duration;
    syncClock(lastSwitch);
    updateProgress(lastSwitch);
  };
  function musicalTurn(){
    if(typeof a==='undefined'||!a.features)return false;
    const f=a.features;
    if(!detector||detector.revision!==f.revision){detector={revision:f.revision,db:f.db,shape:[...f.shape]};changeFrames=0;return false;}
    const levelChange=Math.abs(f.db-detector.db);
    const timbre=f.shape.reduce((sum,v,i)=>sum+Math.abs(v-detector.shape[i]),0);
    const audible=f.db>-65;
    const changed=(audible&&levelChange>9)||(audible&&timbre>.65)||(f.db<-85&&detector.db>-60);
    changeFrames=changed?changeFrames+1:Math.max(0,changeFrames-1);
    // Baseline tracks musical phrases, not individual frames.
    detector.db+=(f.db-detector.db)*.03;
    detector.shape=detector.shape.map((v,i)=>v+(f.shape[i]-v)*.03);
    if(performance.now()-lastSwitch<9000){changeFrames=0;return false;}
    if(changeFrames>=3){changeFrames=0;return true;}
    return false;
  }
  function varyReading(){
    if(!document.getElementById('shuffle-reading').checked)return;
    const layouts=['detail48','balanced24','thirds','octaves','bass','voices'];
    const scales=['sqrt','linear','log'];
    const layout=document.getElementById('band-layout'),scale=document.getElementById('amplitude-scale');
    layout.value=layouts[Math.floor(Math.random()*layouts.length)];
    scale.value=scales[Math.floor(Math.random()*scales.length)];
    layout.dispatchEvent(new Event('change'));detector=null;changeFrames=0;
  }
  function announceSequence(){
    document.dispatchEvent(new CustomEvent('avs-sequence-changed',{detail:{shuffle}}));
  }
  let sequenceFilter=null;
  const inSequence=value=>included(value)&&(!sequenceFilter||sequenceFilter.has(value));
  function stopShuffle(){
    sequenceFilter=null;
    shuffle=false;
    pausedAt=null;
    updateProgress(performance.now());
    announceSequence();
  }
  function startShuffle(duration){
    const wasRunning=shuffle;
    if(!shuffle){
      if(library.filter(entry=>inSequence(entryValue(entry))).length<2){
        description.textContent='Ative pelo menos dois presets para usar o shuffle.';
        stopShuffle();
        return;
      }
      bag=[];
    }
    shuffle=true;
    interval.value=lastInterval=duration;
    if(duration==='song')resetSong(performance.now());
    schedule();
    announceSequence();
    if(!wasRunning)nextRandom();
  }
  interval.onchange=()=>startShuffle(interval.value);
  for(const [id,event]of [['run','click'],['codefile','change'],['reload-script','click'],['watch-script','change']]){
    document.getElementById(id).addEventListener(event,stopShuffle,true);
  }
  function nextRandom(){
    bag=bag.filter(value=>value!==select.value&&inSequence(value)&&available(value));
    if(!bag.length){
      bag=library.map(entryValue).filter(value=>value!==select.value&&inSequence(value)&&available(value));
      for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
    }
    const value=bag.pop();if(!value){schedule();return;}
    varyReading();load(value,{randomizeLook:true,selectionKind:'sequence'});
  }
  setInterval(()=>{
    const now=performance.now();
    syncClock(now);
    if(!shuffle||pausedAt!==null)return;
    const turn=interval.value==='song' ? songBoundary(now) : now>=nextAt || (interval.value==='dynamic'&&musicalTurn());
    if(turn)nextRandom();
  },500);
  setInterval(()=>{
    if(!shuffle)return;
    const now=performance.now();
    syncClock(now);updateProgress(now);
  },100);
  document.addEventListener('visibilitychange',()=>syncClock(performance.now()));
  const credit=document.getElementById('visual-credit');
  const creditDialog=document.getElementById('visual-credit-dialog');
  const creditChanges=document.getElementById('visual-credit-changes');
  const originalTitle=credit.title;
  const sourceCredit=document.createElement('p');
  sourceCredit.setAttribute('data-i18n-skip','');
  creditDialog.append(sourceCredit);
  credit.addEventListener('click',()=>creditDialog.showModal());
  document.addEventListener('avs-preset-loaded',event=>{
    const current=findEntry(event.detail.value);
    const changes=current?.credit;
    const source=current?.archive?'projectM · '+current.name:
      current?.originalName?'Butterchurn Presets 2.4.7 · '+current.originalName:
      current?.milkdrop&&/\s[-–—]\s/.test(current.name)?current.name:
      current?.path==='presets/shader-luminous-corridor.js'?'Jan Mróz (jaszunio15) · CC BY 3.0 · Adaptação PutsPuts':
      current?.path==='presets/perlin-current.js'?'Substrate · Jared Tarbell · Adaptação PutsPuts':'';
    credit.hidden=!changes&&!source;
    credit.title=source||originalTitle;
    for(const child of creditDialog.children)if(!child.matches('.dialog-header'))child.hidden=child===sourceCredit?!source:!!source;
    document.getElementById('visual-credit-title').textContent=source?current.name:'Nebular Afterglow';
    sourceCredit.textContent=source;
    if(changes)creditChanges.textContent=changes;
    else if(creditDialog.open)creditDialog.close();
  });
  for(const event of ['avs-preset-draft','avs-editor-user-edit']){
    document.addEventListener(event,()=>{if(creditDialog.open)creditDialog.close();credit.hidden=true;});
  }
  const invalidate=()=>{revision++;loading=false};
  document.addEventListener('avs-editor-user-edit',()=>{stopShuffle();invalidate();});
  for(const [id,event]of [['run','click'],['codefile','change'],['reload-script','click'],['watch-script','change']]){
    document.getElementById(id).addEventListener(event,invalidate,true);
  }
  let selectedArchive,archiveOption;
  function selectArchive(entry){
    archiveOption?.remove();
    selectedArchive=entry;
    archiveOption=new Option(entry.name,entry.value);
    select.add(archiveOption);
  }
  const previousVisuals=[];
  let displayed;
  document.addEventListener('avs-preset-loaded',({detail:{value,backTo}})=>{
    if(value===displayed?.value)return;
    // Commit navigation only after a successful load, including automatic changes.
    if(backTo && backTo===previousVisuals.at(-1) && value===backTo.value){
      previousVisuals.pop();
    }else if(displayed){
      previousVisuals.push(displayed);
      if(previousVisuals.length>100)previousVisuals.shift();
    }
    displayed={value,archive:selectedArchive?.value===value?selectedArchive:null};
  });
  const findEntry=value=>selectedArchive?.value===value?selectedArchive:library.find(entry=>entryValue(entry)===value);
  async function readCode(path){
    const response=await fetch('./'+path,{cache:'no-store'});
    if(!response.ok)throw Error('HTTP '+response.status);
    return response.text();
  }
  async function getCode(value){
    if(value.startsWith('milkdrop:'))return MilkDrop.archivePreset(value);
    const entry=findEntry(value);
    if(!entry)throw Error('Visual indisponível');
    if(typeof entry.code==='string')return entry.code;
    if(entry.path!=='presets/shader-aperture-run.js')return readCode(entry.path);
    const [iris,solid]=await Promise.all([readCode(entry.path),readCode('presets/shader-tunnel.js')]);
    return [
      iris.split('\n',3).join('\n'),
      'const solidRoute=Boolean(a.presetParams?.model&2048);',
      'if(!s.route || s.solidRoute!==solidRoute){',
      ' s.route?.dispose?.();s.route={};s.solidRoute=solidRoute;',
      ' s.dispose=()=>s.route.dispose?.();',
      '}',
      'if(solidRoute){',
      ' (function(p,a,s){',solid,' })(p,{...a,presetParams:{...a.presetParams,model:a.presetParams.model&15}},s.route);',
      '}else{',
      ' (function(p,a,s){',iris,' })(p,a,s.route);',
      '}'
    ].join('\n');
  }
  // Keep the compiled program on its original WebGL context until the first selection.
  const gardenPreparation=readCode(gardenPath)
    .then(code=>ShaderStudio.compile(code,{background:true}))
    .then(shader=>{preparedGarden=shader;})
    .catch(error=>console.warn('Zen · Jardim japonês:',error.message))
    .finally(()=>{
      gardenPreparing=false;
      gardenOption.disabled=false;
      bag=[];
      announceLibrary();
    });
  // Keep only the next cue in memory. Ordinary selections and live edits
  // always read fresh source, even after the tutorial is interrupted.
  let upcoming;
  function prepareCue(value){
    upcoming=value ? {value,source:getCode(value).then(async code=>{
      if(MilkDrop.isPreset(code))await MilkDrop.preload(code);
      return code;
    }).catch(()=>null)} : null;
  }
  select.onchange=async event=>{
    window.putsMetrics?.select(select.value,event.isTrusted?'manual':event.detail?.selectionKind);
    const randomizeLook=event.detail?.randomizeLook===true;
    const ticket=++revision;loading=true;schedule();
    const entry=findEntry(select.value);
    if(!entry){loading=false;description.textContent='Preset clássico · código editável';legacyChange();return;}
    description.textContent='Carregando '+entry.name+'…';
    try{
      const value=entryValue(entry);
      if(value===gardenValue&&gardenPreparing){
        await gardenPreparation;
        if(ticket!==revision)return;
      }
      const prepared=upcoming?.value===value ? upcoming.source : null;
      upcoming=null;
      const code=(prepared && await prepared) || await getCode(value);
      if(MilkDrop.isPreset(code))await MilkDrop.preload(code);
      if(ticket!==revision)return;
      if(!ShaderStudio.isShader(code))new Function('p','a','s',code);
      if(entry.seed!==undefined)document.getElementById('preset-seed').value=String(entry.seed);
      if(Number.isInteger(event.detail?.requestedModel))PresetSettings.requestModel(entryValue(entry),event.detail.requestedModel);
      codeEditor.setValue(code);
      let compiledShader;
      if(value===gardenValue&&preparedGarden){
        if(preparedGarden.source===code&&!preparedGarden.contextLost)compiledShader=preparedGarden;
        else preparedGarden.dispose();
        preparedGarden=null;
      }
      if(apply({randomizeLook,compiledShader})){
        if(classics.includes(entry))entry.originalName=code.match(/^\/\/ (.+)\r?\n\/\/ Source: butterchurn-presets/m)?.[1];
        if(entry.path)window.followScript(entry.path,code,()=>getCode(entryValue(entry)));
        else document.getElementById('watch-script').checked=false;
        description.textContent=entry.text;
        document.getElementById('script-status').textContent=entry.path?'Preset: '+entry.path+' · acompanhando alterações no WebStorm':entry===selectedArchive?'MilkDrop · acervo do projectM':'Preset local · salvo neste navegador';
        document.dispatchEvent(new CustomEvent('avs-preset-loaded',{detail:{value:select.value,name:entry.name,backTo:event.detail?.backTo}}));
      }else description.textContent='Erro ao aplicar · consulte o editor';
    }catch(error){if(ticket===revision){
      window.putsMetrics?.failure('visual_load');
      description.textContent='Não foi possível carregar: '+error.message;
      if(entry===selectedArchive)document.getElementById('error').textContent=description.textContent;
    }}
    finally{if(ticket===revision)loading=false;}
  };
  function load(value,detail){
    if(value==='file:presets/fractal-mandelbrot.js'){
      value='file:presets/fractal-julia.js';
      detail={requestedModel:4,...detail};
    }
    select.value=value===mergedPetals?mergedMandala:value;
    select.dispatchEvent(new CustomEvent('change',{bubbles:true,detail}));
  }
  function step(direction){
    if(direction<0){
      while(previousVisuals.length){
        const backTo=previousVisuals.at(-1);
        if(backTo.archive)selectArchive(backTo.archive);
        if(findEntry(backTo.value))return load(backTo.value,{backTo});
        previousVisuals.pop(); // Local preset removed since it was shown.
      }
      return;
    }
    const eligible=library.map(entryValue).filter(value=>included(value)&&available(value));
    if(!eligible.length)return;
    const index=eligible.indexOf(select.value);
    const next=(index+1)%eligible.length;
    load(eligible[next]);
  }
  for(const [id,direction]of [['preset-prev',-1],['preset-next',1]]){
    document.getElementById(id).onclick=()=>step(direction);
  }
  let localGroup;
  window.presetLibrary={
    setLocals(records){
      for(let i=library.length-1;i>=0;i--)if(library[i].value?.startsWith('local:'))library.splice(i,1);
      localGroup?.remove();localGroup=document.createElement('optgroup');localGroup.label='Meus presets · somente neste navegador';
      for(const record of records){
        library.push({name:record.name,value:'local:'+record.id,code:record.code,milkdrop:MilkDrop.isPreset(record.code),seed:record.seed,text:'Preset local: '+record.name});
        localGroup.append(new Option(record.name,'local:'+record.id));
      }
      select.append(localGroup);bag=[];announceLibrary();
    },
    getCode,allows,isIntense,setMode,get mode(){return mode;},
    entries({includeMerged=false}={}){
      const bundled=library.filter(entry=>includeMerged||!hiddenPresets.has(entryValue(entry))).map(entry=>({value:entryValue(entry),name:entry.name,text:entry.text,
        milkdrop:entry.milkdrop||entry.path?.startsWith('presets/milkdrop-')||typeof entry.code==='string'&&MilkDrop.isPreset(entry.code),enabled:included(entryValue(entry)),blocked:!allows(entryValue(entry)),
        originalName:entry.originalName,preparing:!available(entryValue(entry)),
        staticPreview:[gardenValue,'file:presets/relativistic-odyssey.js'].includes(entryValue(entry))}));
      return selectedArchive&&select.value===selectedArchive.value?[...bundled,selectedArchive]:bundled;
    },
    loadArchive(entry){
      stopShuffle();
      selectArchive(entry);
      load(entry.value);
    },
    setEnabled(value,enabled){if(enabled)disabled.delete(value);else disabled.add(value);persistEnabled();if(library.filter(entry=>inSequence(entryValue(entry))).length<2)stopShuffle();},
    setAllEnabled(enabled){disabled=new Set(enabled?[]:library.map(entryValue));persistEnabled();if(!enabled)stopShuffle();},
    load,step,prepareCue,
    random(){
      const eligible=library.filter(entry=>included(entryValue(entry))&&available(entryValue(entry))&&entryValue(entry)!==select.value);
      if(!eligible.length)return;
      load(entryValue(eligible[Math.floor(Math.random()*eligible.length)]),{randomizeLook:true});
    },
    get shuffling(){return shuffle;},
    startSequence(values){
      sequenceFilter=values?new Set(values):null;
      bag=[];
      startShuffle(lastInterval);
    },
    toggleSequence(){if(shuffle)stopShuffle();else startShuffle(lastInterval);},
    hold(){stopShuffle();},
    pause(){stopShuffle();invalidate();}
  };
  const labStorageKey='milkdrop-lab-v1';
  const labLocalGroup=document.createElement('optgroup');labLocalGroup.label='MilkDrop Lab · neste navegador';
  let draftRequest=0;

  async function refreshLabDrafts(){
    const request=++draftRequest;
    let records=[];
    try{
      records=await MilkDrop.labDrafts(JSON.parse(localStorage.getItem(labStorageKey)||'null'));
    }catch(error){console.warn('MilkDrop Lab:',error.message);}
    if(request!==draftRequest)return;
    const selected=select.value;
    for(let i=library.length-1;i>=0;i--)if(library[i].value?.startsWith('lab-local:'))library.splice(i,1);
    labLocalGroup.replaceChildren();
    for(const record of records){
      const value='lab-local:'+record.id;
      library.push({value,name:record.name,code:MilkDrop.labCode(record.preset),milkdrop:true,text:'Rascunho local do MilkDrop Lab'});
      labLocalGroup.append(new Option(record.name,value));
    }
    if(records.length)select.append(labLocalGroup);else labLocalGroup.remove();
    if(findEntry(selected))select.value=selected;
    bag=[];announceLibrary();
    const address=new URL(location.href),id=address.searchParams.get('lab');
    if(id&&findEntry('lab-local:'+id)){
      address.searchParams.delete('lab');history.replaceState(history.state,'',address);
      load('lab-local:'+id);
    }
  }
  window.addEventListener('storage',event=>{if(event.key===labStorageKey||event.key===null)void refreshLabDrafts();});
  void refreshLabDrafts();
  document.getElementById('reload-script').addEventListener('click',()=>{select.value='file:visual.js';description.textContent=library[0].text;});
})();
