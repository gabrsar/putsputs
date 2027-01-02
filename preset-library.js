(() => {
  const select=document.getElementById('preset');
  const description=document.getElementById('preset-description');
  // Retired visuals keep their catalog positions but cannot be opened by link either.
  const retiredPresets=new Set([
    'file:presets/see-sound.js',
    'file:presets/couch-velvet-waves.js','file:presets/prism-tunnel.js','file:presets/shader-ruin-flight.js',
    'file:presets/mograph.js','file:presets/arrays.js',
    'file:presets/black-box.js','file:presets/crossfire.js','file:presets/overload.js',
    ...['01','02','03','07','09','16','17','18','20','23'].map(id=>'file:presets/motion-study-'+id+'.frag')
  ]);
  const hiddenPresets=new Set([
    ...retiredPresets,
    'file:presets/motion-study-25.frag',
    'file:visual.js', // Keep shared links and the external editor available.
    'file:presets/fft-playground.js',
    'file:presets/scope-bench.js','file:presets/scope-phase.js',
    'file:presets/shader-neon-district.js','file:presets/cloud-creatures.js','file:presets/aurora.js',
    'file:presets/shader-nebular-afterglow.js','file:presets/shader-nebula-mandala.js','file:presets/shader-fractal-halo.js'
  ]);
  // Only explicitly approved bundled visuals are offered outside development.
  const development=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const approved=new Set([
    'audio-only','voos-chase',
    'shader-nebula-drift','shader-club-fog','shader-luminous-corridor','shader-warp-stars',
    'kaleido-silk','kaleido-glass','polar-loom','polar-rose','color-additive','hyperdrive','fractal-julia',
    'permanent-points','terrain-history','avs-bass-spin','wireframe-orbital','wireframe-peaks',
    'avs-dot-plane','avs-scope-star','avs-roto-feedback','pipes','retro-spectrum','retro-scope','retro-vortex',
    'psychedelic-liquid','psychedelic-tunnel','organic-mycelium','wine-velvet','negroni-amber',
    'science-chladni','science-duet','science-cochlea','science-cochlea-3d','spectral-weave',
    'milkdrop-mig-304','milkdrop-atom-smasher','milkdrop-alien-web-bouncer','milkdrop-blue-light-condition',
    'milkdrop-artificial-poles','milkdrop-fractaldrop-triple-mix','milkdrop-area-51',
    'milkdrop-cauldron-painterly-2','milkdrop-magellans-nebula','milkdrop-acid-wiring',
    'milkdrop-smashing-fractals-acid-etching','milkdrop-alien-fish-pond','milkdrop-ghost-city',
    'milkdrop-bouncing-balls-double-mindblob-neon','milkdrop-tokamak-witchery','milkdrop-oozing-resistance',
    'milkdrop-neon-mindblob-grafitti','milkdrop-swing-out-on-the-spiral','milkdrop-infused-with-the-spiral',
    'milkdrop-infinity-2010-update','milkdrop-jelly-showoff-parade','milkdrop-sunflower-passion-enlightment-mix',
    'milkdrop-witchcraft-reloaded','milkdrop-glowsticks-v2-05-and-proton-lights',
    'milkdrop-the-neverending-explosion-of-red-liquid-fire','milkdrop-mandala-chasers','milkdrop-charisma',
    'milkdrop-leonardo-da-vincis-balloon','milkdrop-enterstate','milkdrop-mandelbox-explorer',
    'milkdrop-hurricane-nightmare-posterize-mix','milkdrop-sawtooth-grin-roam',
    'frente-de-choque','asas-de-luz','quinta-fundicao','osc-afterimage','reator','pista-nadir','pista-febre','antese','reprise','zen-harmonics','zen-string-spiral',
    'motion-studies','motion-study-02','cosmic-pop','motion-study-05','motion-study-06','motion-study-07',
    'motion-study-09','motion-study-11','motion-study-15','motion-study-22','motion-study-27','zen-pond-garden',
    'kaleido-pintura','kaleido-liquid','perlin-current','spectral-stereo','spectral-wow','handdrawn-garden',
    'infinity-ribbon','couch-jacquard','embroidery-hoop','dog-friendly','analog-rhythm','vfd','sound-wave-field',
    'moire-fluid','relativistic-odyssey','travessia','shader-saturn','shader-phosphor-current','shader-storm',
    'milkdrop-glass-eddy','shader-aperture-run','shader-fire','shader-laser','shader-octogram','shader-space-ring',
    'shader-space-planes','mandelbrot-dive','shader-menger','shader-opal','shader-bulb-atlas','shader-nebula-family',
  ]);
  const isPublished=value=>value.startsWith('file:presets/')&&approved.has(value.slice('file:presets/'.length).replace(/\.(js|frag)$/,''));
  const available=entry=>development||isPublished('file:'+entry.path);
  const library=[
    {name:'Zen · Ondas harmônicas',path:'presets/zen-harmonics.frag',text:'Ondas em camadas. Na Seda diagonal, os graves fazem pequenas ondulações percorrerem as dobras.'},

    {name:'Ateliê · Grandes mestres',path:'presets/atelier.js',text:'Dez clássicos se sobrepõem em pinceladas. Os graves espalham tinta e os agudos trazem os retoques.'},
    {name:'1833',path:'presets/bortle-2.js',text:'Princeton, 13 de novembro de 1833. As batidas acendem as Leônidas entre o brilho zodiacal e a Via Láctea.'},
    {name:'Voos · Periapsis',path:'presets/voos-chase.js',text:'Cinco pilotos disputam o cinturão, as ilhas flutuantes ou o estaleiro orbital. Os ataques musicais marcam disparos e cortes de câmera.'},
    {name:'Voos · Faísca',path:'presets/voos-spark.js',text:'Uma centelha dança entre estrelas e deixa fios de luz.'},
    {name:'Voos · Overdrive',path:'presets/voos-road.js',text:'Curvas, ultrapassagens e saltos em rampas. A energia da música carrega o nitro.'},
    {name:'Voos · Ryū',path:'presets/voos-dragon.js',text:'Voe entre pontes e ilhas flutuantes. Na Caçada, Ryū persegue a pérola. Como Guardião, ele protege a pérola.'},
    {name:'Zen · Arte com fios',path:'presets/zen-string-spiral.frag',text:'Desenhe espirais, leques e curvas ao ritmo da música.'},
    {name:'Zen · Atlas de linhas',path:'presets/zen-line-atlas.frag',text:'Explore 23 desenhos de luz, tinta e movimento ao ritmo da música.'},
    {name:'Estudos de movimento',path:'presets/motion-studies.frag',text:'Escolha entre 11 cenas de luz, matéria e movimento que reagem à música.'},
    {"name": "Farol de Plasma", "path": "presets/motion-study-01.frag", "text": "Farol de Plasma · luz e movimento que reagem à música."},
    {"name": "Bilhar Orbital", "path": "presets/motion-study-02.frag", "text": "Bilhar Orbital · luz e movimento que reagem à música."},
    {"name": "Recife Estelar", "path": "presets/motion-study-03.frag", "text": "Recife Estelar · luz e movimento que reagem à música."},
    {name:"Carnaval Cósmico",path:"presets/cosmic-pop.frag",text:"Flores, discos voadores, aliens, cogumelos e planetas giram em uma estampa 3D ao ritmo da música."},
    {"name": "Areia Suspensa", "path": "presets/motion-study-05.frag", "text": "Areia Suspensa · luz e movimento que reagem à música."},
    {"name": "Maré de Latão", "path": "presets/motion-study-06.frag", "text": "Maré de Latão · luz e movimento que reagem à música."},
    {"name": "Véu de Ametista", "path": "presets/motion-study-07.frag", "text": "Véu de Ametista · luz e movimento que reagem à música."},
    {"name": "Escrita de Vento", "path": "presets/motion-study-08.frag", "text": "Escrita de Vento · luz e movimento que reagem à música."},
    {"name": "Monção de Glifos", "path": "presets/motion-study-09.frag", "text": "Monção de Glifos · luz e movimento que reagem à música."},
    {"name": "Rente ao Mar", "path": "presets/motion-study-11.frag", "text": "Rente ao Mar · luz e movimento que reagem à música."},
    {"name": "Ninho de Néon", "path": "presets/motion-study-13.frag", "text": "Ninho de Néon · luz e movimento que reagem à música."},
    {"name": "Seda ao Luar", "path": "presets/motion-study-14.frag", "text": "Seda ao Luar · luz e movimento que reagem à música."},
    {"name": "Pontes de Fótons", "path": "presets/motion-study-15.frag", "text": "A ponta registra os pulsos da música. O traço se apaga aos poucos. Com giros diferentes, uma ponta ultrapassa a outra."},
    {"name": "Vitral Submerso", "path": "presets/motion-study-16.frag", "text": "Vitral Submerso · luz e movimento que reagem à música."},
    {"name": "Pétalas de Nanquim", "path": "presets/motion-study-17.frag", "text": "Pétalas de Nanquim · luz e movimento que reagem à música."},
    {"name": "Pista de Saturno", "path": "presets/motion-study-18.frag", "text": "Pista de Saturno · luz e movimento que reagem à música."},
    {"name": "Eco Pirata", "path": "presets/motion-study-20.frag", "text": "Eco Pirata · luz e movimento que reagem à música."},
    {"name": "Cristais Errantes", "path": "presets/motion-study-22.frag", "text": "Cristais Errantes · luz e movimento que reagem à música."},
    {"name": "Nó de Gravidade", "path": "presets/motion-study-23.frag", "text": "Nó de Gravidade · luz e movimento que reagem à música."},
    {"name": "Chuva de Âmbar", "path": "presets/motion-study-25.frag", "text": "Chuva de Âmbar · luz e movimento que reagem à música."},
    {"name": "Rastros de Mercúrio", "path": "presets/motion-study-26.frag", "text": "Rastros de Mercúrio · luz e movimento que reagem à música."},
    {"name": "Catedral Infinita", "path": "presets/motion-study-27.frag", "text": "Catedral Infinita · luz e movimento que reagem à música."},
    {name:'Zen · Jardim japonês',path:'presets/zen-pond-garden.frag',text:'Nuvens passam sobre um lago tranquilo. Pétalas e folhas caem perto da margem, entre reflexos e ondulações.'},
    {name:'Veja o som · primeira escuta',path:'presets/see-sound.js',text:'Uma linha de luz revela a música: graves à esquerda, agudos à direita; a altura acompanha a intensidade.'},
    {name:'★ Histórico 3D · visual.js',path:'visual.js',text:'Histórico de 30 segundos com bandas agrupadas e órbita automática no eixo Z.'},
    {name:'Caleidoscópio · pintura sonora',path:'presets/kaleido-pintura.js',text:'A música conduz a caneta, o pincel e a areia. S muda os eixos e C limpa a folha.'},
    {"name": "Caleidoscópio · mandala líquida", "path": "presets/kaleido-liquid.js", "text": "A mandala se transforma suavemente entre oito espelhos líquidos e doze pétalas, acompanhando a música."},
    {name:'Substrate · tinta mineral',path:'presets/perlin-current.js',text:'Adaptação musical inspirada no Substrate de Jared Tarbell e baseada no código original. A música move as fissuras, que renascem ao encontrar outra fissura ou atingir uma borda. Clique para recomeçar.'},
    {name:'Tapeçaria · emissão estéreo',path:'presets/spectral-stereo.js',text:'O corte de frequências é vertical. O histórico de cada canal flui do centro para seu lado. Em mono, os canais se espelham.'},
    {name:'Tapestry 2 · Wow!',path:'presets/spectral-wow.js',text:'Traços brancos empilhados sobre fundo preto, com picos que respondem às frequências da música.'},
    {"name": "Violão · madeira e ressonância", "path": "presets/guitar-resonance.js", "text": "Violão deitado, seis cordas excitadas pelo áudio. Passe o mouse pressionado sobre as cordas para dedilhar."},
    {"name": "Handdrawing · sismógrafo à mão", "path": "presets/handdrawn-garden.js", "text": "A caneta vai e volta sobre o papel claro ou escuro. Os traços antigos somem aos poucos. Frequência e amplitude desenham os arcos. P pausa o traço e C limpa o papel."},
    {"name": "Infinity · desenho por frequência", "path": "presets/infinity-ribbon.js", "text": "Uma linha por faixa, com centro e tamanho em Perlin. O rastro gira e se expande aos poucos enquanto desaparece atrás do traço novo."},
    {"name": "Sofá · trama setentista", "path": "presets/couch-jacquard.js", "text": "Tecido retro de chevrons entrelaçados, fios e cores de estofado. Ondulações suaves e reflexos passam pelos fios; clique troca a paleta."},
    {name:'Bordado · bastidor musical',path:'presets/embroidery-hoop.js',text:'Linhas costuram um desenho botânico conectado ao longo de minutos. Cada faixa de áudio tem seu ponto e sua cor. Clique troca o pano.'},
    {name:'Ruby · visuais para cães',path:'presets/dog-friendly.js',text:'Passarinhos cruzam o fundo devagar e formiguinhas passam em fila. De vez em quando, um passarinho leva uma bolinha no bico. Clique para lançar o próximo brinquedo.'},
    {name:'Analog Rhythm',path:'presets/analog-rhythm.js',text:'Do ponteiro ao fósforo. A câmera percorre um aparelho estéreo no ritmo da música.'},
    {"name": "VFD", "path": "presets/vfd.js", "text": "33 mostradores fluorescentes e a placa Fenolite com duas barras de 12 LEDs. Mova o ponteiro para explorar a placa."},
    {"name": "Sound Waves · matéria em interferência", "path": "presets/sound-wave-field.js", "text": "Campo amplo de interferência com duas fontes, waveform no relevo e vinheta suave; clique move a fonte e W alterna linhas/pontos."},
    {name:'Moiré Fluido · zoom e metamorfose',path:'presets/moire-fluid.js',text:'Moiré com espessura, cores, ângulos, zoom e proporções seguindo alvos aleatórios independentes e suaves.'},
    {name:'Relativistic Odyssey',path:'presets/relativistic-odyssey.js',text:'Atravesse um cinturão de destroços, mergulhe no plasma e veja a música ecoar em torno de um buraco negro.'},
    {name:'Aurum Vivo',path:'presets/aurum-vivo.js',text:'A música corre das raízes à copa de uma árvore colossal. Arraste para olhar, WASD para voar, Q/E para descer/subir, G para seguir uma ponte e R para retomar o passeio.'},
    {name:'Travessia · Mundos em movimento',path:'presets/travessia.js',text:'Percorra doze paisagens. O viajante passeia, caminha ou corre conforme a intensidade da música. Escolha o ritmo em Filtros ou clique na cena para avançar.'},
    {name:'Saturno · Viagem pelos anéis',path:'presets/shader-saturn.js',text:'Voe entre fragmentos de gelo e atravesse a divisão de Cassini com um scanner musical e um HUD de voo. Arraste para olhar ao redor e use a roda ou a pinça para ajustar o zoom.'},
    {name:'Shader · Distrito neon',path:'presets/shader-neon-district.js',text:'Viagem entre prédios e letreiros de neon refletidos no asfalto molhado.'},
    {name:'Shader · Ruínas em trânsito',path:'presets/shader-ruin-flight.js',text:'Sobrevoe uma cidade em ruínas com tráfego ao ritmo da música.'},
    {name:'Shader · Aurora',path:'presets/aurora.js',text:'Cortinas de luz ondulam no céu com as frequências da música.'},
    {name:'Shader · Nuvens',path:'presets/cloud-creatures.js',text:'Camadas de nuvens se movem com o vento, iluminadas pelo sol.'},
    {name:'Shader · Ondas de veludo',path:'presets/couch-velvet-waves.js',text:'Uma trama de sofá em veludo ondula com a música. Clique para trocar a paleta.'},
    {name:'Shader · Túnel de prismas',path:'presets/prism-tunnel.js',text:'Viagem por um túnel que guarda o histórico do espectro musical.'},
    {name:'Shader · FFT Playground',path:'presets/fft-playground.js',text:'Uma linha branca sobre fundo preto mostra o espectro ao vivo. Ponto de partida para editar seu próprio shader.'},
    {name:'Shader · Corrente de fósforo',path:'presets/shader-phosphor-current.frag',text:'Pontos de fósforo percorrem anéis deformados. Graves alargam as células e agudos acendem os pontos.'},
    {name:'Shader · Arrays',path:'presets/shader-arrays.js',text:'Íris de vidro com doze camadas de lâminas e giro em cascata.'},
    {name:'Shader · Raios',path:'presets/shader-storm.js',text:'Combine o céu, a chuva e as descargas sobre o lago. O céu dinâmico reage aos picos da música.'},
    {name:'Shader · Estuário elétrico',path:'presets/shader-electric-estuary.frag',text:'Duas margens de malha triangular seguem um horizonte sinuoso. Graves levantam a malha e agudos iluminam seus nós.'},
    {name:'Shader · Maré cromática',path:'presets/shader-chromatic-tide.frag',text:'Pigmentos quentes e frios se dobram como tinta. Médios curvam as faixas e agudos revelam centelhas no grão.'},
    {name:'MilkDrop · Vórtice de vidro',path:'presets/milkdrop-glass-eddy.js',text:'Um pentágono de vidro e a onda do áudio deixam espirais que se torcem a cada quadro. Importe seus próprios arquivos .milk pelo editor.'},
    {name:'Shader · Túnel de íris',path:'presets/shader-aperture-run.js',text:'Voo em primeira pessoa por túneis com janelas musicais, armadilhas e portas recortadas. O HUD projeta a rota e destrava portas. Use as setas para escolher saídas dos discos e F ou clique no palco para disparar.'},
    {name:'Fogo',path:'presets/shader-fire.js',text:'Escolha entre chamas volumétricas, fogo em pixels, vórtices e dois braseiros. Os graves alimentam o fogo.'},
    {"name": "Shader · difração de pista", "path": "presets/shader-laser.js", "text": "Uma roseta de difração protagonista, ordens secundárias discretas e simetrias que sofrem mutações lentas."},
    {name:"Shader · Octogramas orbitais",path:"presets/shader-octogram.js",text:"Arquitetura transparente com galerias e cópias recursivas do octograma; a música alterna os planos em destaque."},
    {name:"Shader · Grade de pressão",path:"presets/shader-space-grid.frag",text:"Graves curvam o piso e o teto. Cada coluna acende com uma frequência, dos graves no centro aos agudos nas bordas."},
    {name:"Shader · Órbita espectral",path:"presets/shader-space-ring.frag",text:"Um anel inclinado com 160 barras. Os graves expandem o núcleo e os agudos desenham as pontas."},
    {name:"Shader · Planos de som",path:"presets/shader-space-planes.frag",text:"Doze lâminas em perspectiva. Cada plano mostra uma faixa do espectro, dos graves à frente aos agudos ao fundo."},
    {name:"Fractal · Mergulho de Mandelbrot",path:"presets/mandelbrot-dive.js",text:"Em queda livre, a câmera se vira para olhar para cima e volta. Os graves engrossam as camadas e os médios deslocam a passagem pelo fractal."},
    {name:"Fractal · Galerias de Menger",path:"presets/shader-menger.frag",text:"Viagem por um labirinto de cubos. Graves aceleram o voo, médios guiam as curvas e agudos iluminam as juntas."},
    {name:"Fractal · Opala",path:"presets/shader-opal.frag",text:"Uma órbita entre cristais octaédricos. A música conduz a câmera e muda os reflexos do cristal."},
    {name:"Shader · Jardim fractal",path:"presets/shader-bulb-atlas.js",text:"Jardim fractal com filamentos e braços perturbados suavemente por doze regiões do espectro."},
    {name:"Nebula Fall",path:"presets/shader-nebula-family.js",text:"Escolha entre Mandala e Fractal Halo no controle Modelo. Nuvens, dobras fractais e saltos de queda acompanham a música.",credit:"Nebula Fall é uma criação do PutsPuts. Nos inspiramos bastante no trabalho de Geckoo1337, que é maravilhoso, para criar nossa própria experiência visual e musical."},
    {name:"Shader · Deriva estelar",path:"presets/shader-nebula-drift.js",text:"Voe entre nuvens de gás e poeira. Cada faixa de frequência acende estrelas diferentes. Clique perto de uma delas para lançar um eco de luz."},
    {name:"Shader · Laser na fumaça",path:"presets/shader-club-fog.js",text:"Lâminas de luz, leques cruzados e cortinas de laser na fumaça, em sincronia com a música."},
    {name:'Shader · Corredor de luz',path:'presets/shader-luminous-corridor.js',text:'Barras luminosas em um corredor curvo profundo; doze regiões do espectro e ecos musicais. Base: Jan Mróz (jaszunio15), CC BY 3.0; adaptação putsputs.'},
    {name:'Shader · Dobra estelar',path:'presets/shader-warp-stars.js',text:'Dobra suave. A música aproxima estrelas e os picos fortes acendem um brilho.'},
    {name:'Caleidoscópio · seda',path:'presets/kaleido-silk.js',text:'Seda espelhada com rastros luminosos. A média de faixas ativas muda a simetria.'},
    {name:'Caleidoscópio · vitral',path:'presets/kaleido-glass.js',text:'Peças de vidro colorido com histórico, bordas suavizadas e bloom.'},
    {name:'Polar · tear espectral',path:'presets/polar-loom.js',text:'Observatório polar facetado, amostragem espelhada e oito segundos de memória.'},
    {"name": "Polar · rosas luminosas", "path": "presets/polar-rose.js", "text": "Rosas harmônicas com nervuras, bloom, centelhas e respiração musical. Detalhes surgem e somem com as frases."},
    {"name": "Color Mix · sirenes na noite", "path": "presets/color-additive.js", "text": "Reflexos vermelhos e azuis como luzes de polícia através de vidro, alternância musical e manchas de luz."},
    {"name": "Hyperdrive · nascedouro musical", "path": "presets/hyperdrive.js", "text": "Espectro espelhado, luz de entrada e paisagens geométricas nas paredes; cada trecho guarda suas cores musicais."},
    {name:'Procedural MoGraph',path:'presets/mograph.js',text:'Nove esculturas articuladas. Combine geometria, ramificações, materiais e cenários.'},
    {name:'Arrays',path:'presets/arrays.js',text:'Repita uma peça em 3D. Combine trajetórias, materiais e torção com a música.'},
    {name:'Fractal',path:'presets/fractal-julia.js',text:'Escolha a geometria e deixe a música alterar a fórmula, a cor ou a profundidade.'},
    {name:'Pontos · tinta permanente',path:'presets/permanent-points.js',text:'A música desenha curvas de pontos. Cada batida deixa uma gota e, no silêncio, a tinta fica onde caiu. C limpa o papel.'},
    {name:'Terreno · mundo musical',path:'presets/terrain-history.js',text:'Mundo musical com grade quadrada sem diagonais, faces opacas, antialiasing e 24 segundos de histórico.'},
    {"name": "AVS · Bass Spin néon", "path": "presets/avs-bass-spin.js", "text": "Lâminas guiadas pelos graves, memória de rotação, bloom e pequenos ecos nas viradas."},
    {name:'Wireframe · Orbital',path:'presets/wireframe-orbital.js',text:'Formas giratórias com resposta musical por face ou segmento.'},
    {name:'Terreno · Picos orbitais',path:'presets/wireframe-peaks.js',text:'Montanhas sólidas crescem em camadas, com agudos perto da câmera e graves no horizonte.'},
    {name:'AVS · Dot Plane',path:'presets/avs-dot-plane.js',text:'Releitura do horizonte pontilhado modulado por ondas e espectro.'},
    {name:'AVS · Scope Star',path:'presets/avs-scope-star.js',text:'Roseta em perspectiva, pétalas e cores em transição, com ecos que se abrem e se dissipam.'},
    {name:'AVS · Roto Feedback',path:'presets/avs-roto-feedback.js',text:'Fitas espectrais com rotação, distorção e rastros luminosos em expansão.'},
    {name:'Retrô · Canos 3D',path:'presets/pipes.js',text:'Canos coloridos crescem no escuro. Os graves aceleram as pontas, as batidas sugerem curvas e os agudos iluminam os reflexos.'},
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
    {name:'Cóclea 3D · Terreno espiral',path:'presets/science-cochlea-3d.js',text:'Uma malha de luz forma uma espiral, com os graves no centro e os agudos na borda. A crista acesa mostra o som atual, e o relevo atrás registra as últimas batidas.'},
    {name:'Tapeçaria · espectrograma',path:'presets/spectral-weave.js',text:'Doze segundos em células de cor: frequência × tempo, com ataques destacados.'}
  ].filter(available);
  const group=document.createElement('optgroup');group.label='Biblioteca · editáveis no WebStorm';
  for(const entry of library){
    const option=new Option(entry.name,'file:'+entry.path);
    option.hidden=hiddenPresets.has(option.value);
    option.disabled=retiredPresets.has(option.value);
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
  ].map(([slug,name,text])=>({name:'MilkDrop · '+name,path:'presets/milkdrop-'+slug+'.js',text})).filter(available);
  for(const entry of classics)classicsGroup.append(new Option(entry.name,'file:'+entry.path));
  library.push(...classics);
  const labGroup=document.createElement('optgroup');labGroup.label='MilkDrop Lab · catálogo';
  for(const record of development?window.PutsPutsLabCatalog||[]:[]){
    const value='lab-published:'+record.id;
    library.push({value,name:record.name,code:MilkDrop.labCode(record.preset),milkdrop:true,text:'Criado no MilkDrop Lab'});
    labGroup.append(new Option(record.name,value));
  }
  const factory={name:'THE FACTORY MUST GROW',path:'presets/fabrica.js',sourcePath:'presets/travessia.js',
    text:'Uma fábrica automatizada muda com a música e atravessa o dia e a noite.'};
  const shock={name:'Frente de Choque',path:'presets/frente-de-choque.js',text:'A cada batida, uma onda de pressão esférica afasta as gotas, distorce as luzes e levanta respingos do piso molhado.'};
  // Append new scenes without changing existing catalog or option indices.
  const wings={name:'Asas de luz',path:'presets/asas-de-luz.js',text:'As barras do espectro formam montanhas, abrem asas e se soltam em partículas de luz.'};
  const matter={name:'Da frequência à matéria',path:'presets/frequencia-materia.js',text:'O espectro VFD se transforma em terreno 3D e se dispersa em uma nuvem violeta ao ritmo da música.'};
  const tides=[
    {name:'Cais de uma lasca',path:'presets/cais-de-uma-lasca.js',text:'Uma lasca salta antes da queda. O som escolhe a passagem entre os cais de cobre.'},
    {name:'A quinta fundição',path:'presets/quinta-fundicao.js',text:'82 mundos nas bocas de uma máquina planetária. Siga o aro de cobre.'}
  ];
  const osc={name:'OSC / Afterimage',path:'presets/osc-afterimage.js',text:'Três estudos de osciloscópio com rastros de fósforo: retorno do feixe, fase estéreo e camadas de ondas.'};
  const reator={name:'Reator Ícaro',path:'presets/reator.js',text:'O modo Rhythm troca de câmera nos ataques da música. Escolha também entre oito instrumentos da nave Ícaro, do colisor inspirado no LHC ao espectrômetro de massa.',
    concept:{
      author:'u/GroundbreakingUse905',url:'https://www.reddit.com/user/GroundbreakingUse905/',
      title:'In love with this type of audio visualizers',post:'https://www.reddit.com/r/vjing/comments/1ytrpap/comment/19uqmuw65xb9g/?context=3',
      note:'As ondas de luz que você animou no Blender inspiraram os oito instrumentos da nave Ícaro. Obrigado por dar força à nossa versão!'
    }};
  const pista=[
   {name:'Pista · Nadir',path:'presets/pista-nadir.js',text:'Uma chuva de pontos muda de direção. Uma falha na corrente revela onde fica o chão.'},
   {name:'Pista · Polifase',path:'presets/pista-polifase.js',text:'Três fontes de luz dividem o escuro. O som escolhe quem acende primeiro e quando as três se encontram.'},
   {name:'Pista · Quórum',path:'presets/pista-quorum.js',text:'Um timbre volta e a multidão reconhece o mesmo gesto. Siga a mudança de uma família à outra.'},
   {name:'Pista · Avesso',path:'presets/pista-avesso.js',text:'Os ataques rasgam uma pele de luz. A forma aparece por um instante no que ficou escuro.'},
   {name:'Pista · Dízima',path:'presets/pista-dizima.js',text:'Cada ataque imprime uma geração dentro da anterior. Sete camadas depois, um corte devolve a primeira marca.'},
   {name:'Pista · Limiar',path:'presets/pista-limiar.js',text:'A luz raspa a névoa. Um agudo põe em foco a linha fina entre duas cores.'},
   {name:'Pista · Paralaxe',path:'presets/pista-paralaxe.js',text:'Uma escultura desmontada se alinha por um instante. A próxima batida escolhe onde ela se abre.'},
   {name:'Pista · Presságio',path:'presets/pista-pressagio.js',text:'A imagem toma fôlego antes do impacto. A batida pode abrir a passagem ou deixar a tensão no ar.'},
   {name:'Pista · 05h47 · Febre',path:'presets/pista-febre.js',text:'Uma estrela se comprime até virar um fio. Siga o ponto azul. Segure D e solte no grave para abrir a órbita.'}
  ];
  const antese={name:'Antese',path:'presets/antese.js',text:'Um atlas da distribuição espectral e da memória da música. Explore o mesmo som em quinze leituras ou deixe o modo Rhythm alternar entre elas.'};
  const audioOnly={name:'Só áudio',path:'presets/audio-only.js',text:'Ouça música ou rádio sem animação. Escolha a cor de fundo ao lado do título.'};
  const reprise={name:'Por Dentro do Som',path:'presets/reprise.js',text:'Ouça só o grave, descubra o que muda entre os ouvidos e viaje pela sua música.'};
  const instruments=[
   {name:'Overload',path:'presets/overload.js',text:'O grave carrega a rede. Siga o contato branco até o circuito falhar e a corrente encontrar outro caminho.'},
   {name:'Black Box',path:'presets/black-box.js',text:'O som perfura uma fita. A luz atravessa os furos que coincidem em duas passagens da música.'},
   {name:'Crossfire',path:'presets/crossfire.js',text:'Graves e caixas lançam peças em sentidos opostos. O intervalo entre os golpes decide onde as cruzes aparecem.'}
  ];
  const lissajous={name:'MilkDrop · Harmonic Lissajous Attractor',path:'presets/milkdrop-harmonic-lissajous-attractor.js',text:'Três fitas de luz se entrelaçam em oito formas. Os graves aceleram o movimento e os agudos acendem as faíscas.'};
  const equilibrio={name:'MilkDrop · Harmonic Lissajous II · Equilíbrio',path:'presets/milkdrop-lissajous-equilibrio.js',text:'O nó passa de três para cinco e sete lóbulos. A música afasta as fitas, que aos poucos retomam a forma em movimento.'};
  const additions=[factory,shock,wings,matter,...tides,osc,reator,...pista,antese,reprise,audioOnly,...instruments,lissajous,equilibrio].filter(entry=>available(entry)&&!retiredPresets.has('file:'+entry.path));
  library.push(...additions);
  select.replaceChildren(group,classicsGroup,labGroup,...additions.map(entry=>new Option(entry.name,'file:'+entry.path)));
  const initial=library.find(entry=>'file:'+entry.path===window.PutsOnboarding?.homeVisual)??library[0];
  select.value='file:'+initial.path;description.textContent=initial.text;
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
  // Review the default scene, including attacks, camera cuts and changes in
  // contrast. Keep feedback-based MilkDrop and unreviewed imports out of Zen.
  const visualSlug=value=>value.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,'');
  const visualModes={
    zen:[
      'atelier','bortle-2',
      'analog-rhythm','antese','audio-only','arrays','asas-de-luz','aurora','aurum-vivo','avs-dot-plane','black-box',
      'cloud-creatures','couch-jacquard','couch-velvet-waves','dog-friendly','embroidery-hoop',
      'fft-playground','guitar-resonance','handdrawn-garden','infinity-ribbon',
      'kaleido-liquid','mograph','moire-fluid','motion-study-01','motion-study-03','motion-study-08',
      'motion-study-09','motion-study-11','motion-study-15','motion-study-23',
      'negroni-amber','organic-mycelium','osc-afterimage','perlin-current','permanent-points','pipes',
      'pista-limiar','polar-loom','reprise','retro-scope','retro-spectrum','science-chladni',
      'science-cochlea','scope-bench','scope-phase','see-sound','shader-bulb-atlas','shader-chromatic-tide',
      'shader-electric-estuary','shader-nebula-drift','shader-opal','shader-space-planes',
      'sound-wave-field','spectral-stereo','spectral-weave','spectral-wow','terrain-history','travessia',
      'vfd','visual','wine-velvet','wireframe-orbital','zen-harmonics','zen-line-atlas','zen-pond-garden',
      'zen-string-spiral',
    ],
    intense:[
      'voos-chase','voos-spark','voos-road','voos-dragon',
      'avs-bass-spin','avs-roto-feedback','avs-scope-star','cais-de-uma-lasca','color-additive',
      'cosmic-pop','crossfire','fabrica','fractal-julia','frente-de-choque','frequencia-materia',
      'hyperdrive','kaleido-glass','kaleido-pintura','kaleido-silk','mandelbrot-dive','milkdrop-glass-eddy',
      'motion-studies','motion-study-02','motion-study-05','motion-study-06','motion-study-07',
      'motion-study-13','motion-study-14','motion-study-16','motion-study-17',
      'motion-study-18','motion-study-20','motion-study-22','motion-study-25','motion-study-26',
      'motion-study-27','overload','pista-avesso','pista-dizima','pista-febre','pista-nadir',
      'pista-paralaxe','pista-polifase','pista-pressagio','pista-quorum','polar-rose','prism-tunnel',
      'psychedelic-liquid','psychedelic-tunnel','quinta-fundicao','reator','relativistic-odyssey',
      'retro-vortex','science-cochlea-3d','science-duet','shader-aperture-run','shader-arrays',
      'shader-club-fog','shader-fire','shader-laser','shader-luminous-corridor','shader-menger',
      'shader-nebula-family','shader-neon-district','shader-octogram','shader-phosphor-current',
      'shader-ruin-flight','shader-saturn','shader-space-grid','shader-space-ring','shader-storm',
      'shader-warp-stars','wireframe-peaks',
      ...classics.map(entry=>visualSlug(entryValue(entry))),
    ],
  };
  const intensityBySlug=new Map();
  for(const [category,slugs] of Object.entries(visualModes)){
    for(const slug of slugs)intensityBySlug.set(slug,category);
  }
  function intensityOf(value){
    return intensityBySlug.get(visualSlug(value))??'intense';
  }
  function allows(value,modeFilter=mode){
    return modeFilter==='all'||intensityOf(value)===modeFilter;
  }
  const isIntense=value=>allows(value,'intense');
  const included=value=>allows(value)&&!disabled.has(value)&&!hiddenPresets.has(value);
  // Keep each engine's original link, settings and rendering host behind one catalog slot.
  const mandalas=new Map(['liquid','silk','glass','pintura'].map((id,i)=>
    ['file:presets/kaleido-'+id+'.js',['Mandala líquida','Seda','Vitral','Pintura sonora'][i]]));
  const mandalaSlot=()=>[...mandalas.keys()].find(included);
  const slot=value=>mandalas.has(value)?mandalaSlot():value;
  const inDeck=value=>included(value)&&value===slot(value);
  const gardenValue='file:presets/zen-pond-garden.frag';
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
  let songPosition=0;
  function resetSong(now){
    songTrack=window.avsPlayer?.sequenceTrack??null;
    songPosition=songTrack?.currentTime??0;
    lastAudible=now;
    sawSignal=false;
    switchedInSilence=false;
  }
  function songBoundary(now){
    const track=window.avsPlayer?.sequenceTrack??null;
    if(track){
      // A score is installed by the visual itself. Only a completed loop
      // should request another visual in the per-song sequence.
      if(window.avsPlayer?.suggestedMusic){
        if(track!==songTrack){resetSong(now);return false;}
        const looped=songPosition>track.duration*.8&&track.currentTime<track.duration*.2;
        songPosition=track.currentTime;
        return looped;
      }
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
  let sequenceFilter=null,warmCandidate=null;
  const inSequence=value=>sequenceFilter?included(value)&&sequenceFilter.has(value):value!=='file:presets/audio-only.js'&&inDeck(value);
  function stopShuffle(){
    sequenceFilter=null;
    shuffle=false;
    warmCandidate=null;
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
  function nextCandidate(){
    const current=sequenceFilter?select.value:slot(select.value);
    bag=bag.filter(value=>value!==current&&inSequence(value));
    if(!bag.length){
      bag=library.map(entryValue).filter(value=>value!==current&&inSequence(value));
      for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
    }
    return bag[bag.length-1];
  }
  function nextRandom(){
    const value=nextCandidate();if(!value){schedule();return;}
    bag.pop();warmCandidate=null;
    varyReading();load(value,{randomizeLook:true,selectionKind:'sequence'});
  }
  function spareCapacity(){
    return !loading&&pausedAt===null&&!document.hidden&&!window.avsPlayer?.isPaused&&
      !window.visualTransition?.active&&!window.navigator?.connection?.saveData&&
      !(typeof libraryDialog!=='undefined'&&libraryDialog?.open)&&
      !(typeof a!=='undefined'&&(a.gpuFrameMs>13.5||a.workerCpuMs>10||a.renderFrameMs>10||a.presentationLimit));
  }
  const canWarm=()=>shuffle&&spareCapacity();
  async function warmNext(){
    if(!canWarm())return;
    if(warmCandidate&&warmCandidate===bag.at(-1)&&inSequence(warmCandidate))return;
    const value=nextCandidate();
    if(!value?.startsWith('file:')||warmCandidate===value)return;
    warmCandidate=value;
    const ticket=revision;
    // Only the immediate cue may warm a program. Other hints are text only.
    try{
      const code=await (window.presetLibrary?.prepareSequence?.(bag.slice(-3).reverse())??getCode(value));
      if(ticket!==revision||warmCandidate!==value||!canWarm()||!inSequence(value))return;
      if(MilkDrop.isPreset(code))await MilkDrop.preload(code);
      else if(ShaderStudio.isShader(code))await StageRenderer.warm(code);
      else if(!code.includes('// @putsputs-native-host-v1'))await loadP5();
    }catch{} // Best effort. Normal loading owns error reporting.
  }
  setInterval(()=>{
    const now=performance.now();
    syncClock(now);
    if(!shuffle||pausedAt!==null)return;
    const turn=interval.value==='song' ? songBoundary(now) : now>=nextAt || (interval.value==='dynamic'&&musicalTurn());
    if(turn)nextRandom();
    else if(now-lastSwitch>1500&&(nextAt-now<=4000||interval.value==='song'||interval.value==='dynamic'))warmNext();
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
  const vfdCredit=document.getElementById('visual-credit-vfd');
  const originalTitle=credit.title;
  const sourceCredit=document.createElement('p');
  sourceCredit.setAttribute('data-i18n-skip','');
  creditDialog.append(sourceCredit);
  credit.addEventListener('click',()=>creditDialog.showModal());
  creditDialog.addEventListener('click',event=>{
    if(event.target!==creditDialog)return;
    const r=creditDialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)creditDialog.close();
  });
  document.addEventListener('avs-preset-loaded',event=>{
    const current=findEntry(event.detail.value);
    const vfd=current?.path==='presets/vfd.js';
    const changes=current?.credit;
    const concept=current?.concept;
    const source=concept?concept.author:current?.archive?'projectM · '+current.name:
      current?.originalName?'Butterchurn Presets 2.4.7 · '+current.originalName:
      current?.milkdrop&&/\s[-–—]\s/.test(current.name)?current.name:
      current?.path==='presets/shader-luminous-corridor.js'?'Jan Mróz (jaszunio15) · CC BY 3.0 · Adaptação PutsPuts':
      current?.path==='presets/perlin-current.js'?'Substrate · Jared Tarbell · Adaptação PutsPuts':'';
    if(!vfd && !vfdCredit.hidden && creditDialog.open)creditDialog.close();
    credit.hidden=!vfd&&!changes&&!source;
    for(const child of creditDialog.children){
      if(child.matches('.dialog-header'))continue;
      child.hidden=child===vfdCredit?!vfd:child===sourceCredit?!source:vfd||!!source;
    }
    const nebula=current?.path==='presets/shader-nebula-family.js';
    const label=nebula||concept?'Crédito pela ideia original':'Créditos do visual';
    credit.title=nebula?'Crédito pela ideia original · Geckoo1337':vfd||concept?label:source||originalTitle;
    creditDialog.querySelector('.eyebrow').textContent=nebula||concept?label:'CRÉDITOS DO VISUAL';
    credit.setAttribute('aria-label',label);
    const legacyAuthor=creditDialog.querySelector(':scope > .visual-credit-author');
    const hideLegacyAuthor=vfd||nebula||!!source;
    legacyAuthor.hidden=hideLegacyAuthor;
    legacyAuthor.nextElementSibling.hidden=hideLegacyAuthor;
    creditDialog.querySelector('.visual-credit-changes h3').textContent=nebula?'Inspiração e criação':'O que mudou no PutsPuts';
    document.getElementById('visual-credit-title').textContent=vfd?'VFD · PutsPuts':source||nebula?current.name:'Nebular Afterglow';
    // Translate the thank-you and adaptation notes, keeping names and post titles intact.
    sourceCredit.toggleAttribute('data-i18n-skip',!concept&&!source.endsWith(' · Adaptação PutsPuts'));
    sourceCredit.classList.toggle('concept-credit',!!concept);
    if(concept){
      const profile=document.createElement('a'),post=document.createElement('a');
      for(const link of [profile,post]){
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.dir='ltr';
        link.setAttribute('data-i18n-skip','');
      }
      profile.href=concept.url;
      profile.textContent=concept.author;
      const note=document.createElement('span');
      note.textContent=concept.note;
      const community=document.createElement('small'),title=document.createElement('strong');
      community.textContent='Reddit · r/vjing';
      title.textContent=concept.title;
      post.href=concept.post;
      post.className='concept-post';
      post.append(community,title);
      sourceCredit.replaceChildren(profile,note,post);
    }else sourceCredit.textContent=source;
    if(changes)creditChanges.textContent=changes;
    else if(!vfd && creditDialog.open)creditDialog.close();
  });
  for(const event of ['avs-preset-draft','avs-editor-user-edit']){
    document.addEventListener(event,()=>{if(creditDialog.open)creditDialog.close();credit.hidden=true;});
  }
  const invalidate=()=>{revision++;loading=false;cancelReads();};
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
  const wrapIndex=(index,length)=>((index%length)+length)%length;
  let displayed;
  document.addEventListener('avs-preset-loaded',({detail:{value,backTo}})=>{
    if(value===displayed?.value)return;
    // Commit navigation only after a successful load, including automatic changes.
    if(backTo){
      // A catalog step after exhausting history must not bounce back to
      // the same visual the next time the user presses Previous.
      if(backTo===previousVisuals.at(-1)&&value===backTo.value)previousVisuals.pop();
    }else if(displayed&&!(mandalas.has(displayed.value)&&mandalas.has(value))){
      previousVisuals.push(displayed);
      if(previousVisuals.length>100)previousVisuals.shift();
    }
    displayed={value,archive:selectedArchive?.value===value?selectedArchive:null};
  });
  const findEntry=value=>selectedArchive?.value===value?selectedArchive:library.find(entry=>entryValue(entry)===value);
  // The watcher and editor bypass navigation snapshots and see fresh files.
  const reading=new Map();
  function readCode(path,signal,priority='auto'){
    const existing=reading.get(path);
    if(existing&&!existing.signal?.aborted)return existing.promise;
    const request={signal};
    request.promise=fetch('./'+path,{cache:'no-store',signal,priority}).then(response=>{
      if(!response.ok)throw Error('HTTP '+response.status);
      return response.text();
    }).finally(()=>{if(reading.get(path)===request)reading.delete(path);});
    reading.set(path,request);
    return request.promise;
  }
  async function getCode(value,signal,priority){
    const read=path=>readCode(path,signal,priority);
    if(development&&value.startsWith('milkdrop:'))return MilkDrop.archivePreset(value);
    const entry=findEntry(value);
    if(!entry)throw Error('Visual indisponível');
    if(typeof entry.code==='string')return entry.code;
    // Include the mesh helper in the editable source, including local exports.
    if(tides.includes(entry)){
      const sources=[entry.path,'presets/tide-mesh.js'];
      if(entry.path==='presets/quinta-fundicao.js')sources.push('presets/foundry-realms.js','presets/foundry-atlas.js','presets/foundry-workshop.js','presets/foundry-sound.js','presets/foundry-home.js','presets/foundry-outdoors.js');
      return (await Promise.all(sources.map(read))).join('\n');
    }
    if(entry===factory){
      const code=await read(factory.sourcePath);
      const defaults=JSON.stringify(PresetSettings.factoryOptions());
      // Keep the host declarations first and the editor source self-contained.
      return code.replace(/^(?:\/\/[^\n]*\n)*/,header=>header+
        'if(!a.presetParams?.factory)a={...a,presetParams:{...a.presetParams,factory:'+defaults+'}};\n');
    }
    if(entry.path!=='presets/shader-aperture-run.js')return read(entry.path);
    const [iris,solid]=await Promise.all([read(entry.path),read('presets/shader-tunnel.js')]);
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
  // Navigation hints never instantiate a scene. A direct link or a random
  // pick has no predictable successor, so it starts with an empty queue.
  const ahead=new Map(),behind=new Map();
  const small=(navigator.deviceMemory??8)<=4;
  const maxChars=small?128*1024:512*1024;
  let activeRead,hint,idleTimer,idleCallback,queue=[],lastSource;
  function stopQueue(){
    clearTimeout(idleTimer);
    if(idleCallback!=null)window.cancelIdleCallback?.(idleCallback);
    idleCallback=null;
  }
  function cancelReads(keep){
    stopQueue();queue=[];
    if(activeRead?.value!==keep){activeRead?.controller.abort();activeRead=null;}
    if(hint?.value!==keep){hint?.controller.abort();hint=null;}
  }
  function remember(map,value,code,limit){
    if(!value.startsWith('file:')||code.length>maxChars)return;
    map.delete(value);map.set(value,{code,time:performance.now()});
    let chars=0;
    for(const entry of map.values())chars+=entry.code.length;
    while(map.size>limit||chars>maxChars){
      const key=map.keys().next().value;
      chars-=map.get(key).code.length;map.delete(key);
    }
  }
  function recent(map,value){
    const record=map.get(value);
    if(record&&performance.now()-record.time<30000)return record.code;
    map.delete(value);
  }
  function prepare(value){
    const cached=recent(ahead,value);
    if(cached)return Promise.resolve(cached);
    if(hint?.value===value)return hint.promise;
    hint?.controller.abort();
    const item=hint={value,controller:new AbortController()};
    item.promise=getCode(value,item.controller.signal,'low').then(code=>{
      if(hint===item&&!item.controller.signal.aborted)remember(ahead,value,code,small?1:3);
      return code;
    }).finally(()=>{if(hint===item)hint=null;});
    return item.promise;
  }
  function deferNext(){
    if(!queue.length||document.hidden||navigator.connection?.saveData)return;
    const ticket=revision;
    idleTimer=setTimeout(()=>{
      const run=async()=>{
        if(ticket!==revision||!queue.length||document.hidden)return;
        if(!spareCapacity()||hint){deferNext();return;}
        const value=queue.shift();
        if(included(value)&&(!shuffle||inSequence(value))){
          try{await prepare(value);}catch{} // Foreground load owns errors.
        }
        if(ticket===revision)deferNext();
      };
      if(window.requestIdleCallback)idleCallback=window.requestIdleCallback(run);else run();
    },650);
  }
  function plan(values,immediate=false){
    stopQueue();
    const next=values.filter(v=>v?.startsWith('file:')&&v!==select.value).slice(0,small?1:3);
    for(const key of ahead.keys())if(!next.includes(key))ahead.delete(key);
    queue=next;
    const first=immediate&&queue.shift();
    deferNext();
    if(first)return prepare(first);
  }
  function prepareCue(value){
    if(hint&&hint.value!==value)hint.controller.abort();
    if(!value){stopQueue();queue=[];return;}
    if(document.hidden||navigator.connection?.saveData)return;
    if(loading){plan([value]);return;}
    if(!spareCapacity())return;
    prepare(value).then(code=>{
      if(!ahead.has(value)||!spareCapacity())return;
      if(MilkDrop.isPreset(code))return MilkDrop.preload(code);
      return StageRenderer.warm(code);
    }).catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){hint?.controller.abort();stopQueue();}
    else deferNext();
  });
  let sourcePreset,sourceCode;
  select.onchange=async event=>{
    // Invalidate pending compiles before waiting for the new source.
    const loadRevision=beginVisualLoad();
    const origin=event.isTrusted?'manual':event.detail?.selectionKind;
    if(shuffle&&origin!=='sequence'&&[entryValue(reprise),entryValue(audioOnly)].includes(select.value))stopShuffle();
    const freePlay=document.getElementById('settings-toggle')?.dataset?.settingsLevel==='0';
    const firstVariant=event.detail?.firstVariant;
    const randomizeLook=freePlay&&!firstVariant&&(event.detail?.randomizeLook??origin==='manual')&&
      !event.detail?.backTo&&!Number.isInteger(event.detail?.requestedModel);
    const ticket=++revision;loading=true;schedule();
    cancelReads(select.value);
    const entry=findEntry(select.value);
    if(!entry){loading=false;description.textContent='Preset clássico · código editável';legacyChange();return;}
    description.textContent='Carregando '+entry.name+'…';
    try{
      const value=entryValue(entry);
      const controller=activeRead?.controller??new AbortController();
      activeRead={value,controller};
      const waiting=hint?.value===value?hint.promise:null;
      const cached=recent(ahead,value)||(event.detail?.backTo&&recent(behind,value));
      const code=cached||(waiting&&await waiting.catch(()=>null))||
        await getCode(value,controller.signal,'high');
      ahead.delete(value);
      if(ticket===revision)activeRead=null;
      if(ticket!==revision)return;
      if(MilkDrop.isPreset(code))await MilkDrop.preload(code);
      if(ticket!==revision)return;
      if(!ShaderStudio.isShader(code))new Function('p','a','s',code);
      if(entry.seed!==undefined)document.getElementById('preset-seed').value=String(entry.seed);
      if(Number.isInteger(event.detail?.requestedModel))PresetSettings.requestModel(entryValue(entry),event.detail.requestedModel);
      GeometryStage.remember(value,code);
      codeEditor.setValue(code);
      sourcePreset=value;
      sourceCode=codeEditor.getValue();
      if(apply({randomizeLook,firstVariant,revision:loadRevision})){
        if(lastSource&&lastSource.value!==value)remember(behind,lastSource.value,lastSource.code,small?1:2);
        behind.delete(value);
        lastSource=entry.path?{value,code}:null;
        if(event.detail?.step){
          const ordered=library.map(entryValue).filter(inDeck),index=ordered.indexOf(slot(value));
          const direction=event.detail.step<0?-1:1;
          plan([1,2,3].map(n=>ordered[wrapIndex(index+direction*n,ordered.length)]));
        }else if(origin!=='sequence')ahead.clear();
        window.putsMetrics?.select(value,origin);
        if(classics.includes(entry))entry.originalName=code.match(/^\/\/ (.+)\r?\n\/\/ Source: butterchurn-presets/m)?.[1];
        if(entry.path)window.followScript(entry.path,code,()=>getCode(entryValue(entry)));
        else document.getElementById('watch-script').checked=false;
        description.textContent=entry.text;
        document.getElementById('script-status').textContent=entry.path?'Preset: '+(entry.sourcePath??entry.path)+' · acompanhando alterações no WebStorm':entry===selectedArchive?'MilkDrop · acervo do projectM':'Preset local · salvo neste navegador';
        document.dispatchEvent(new CustomEvent('avs-preset-loaded',{detail:{value:select.value,name:entry.name,origin,backTo:event.detail?.backTo}}));
      }else description.textContent='Erro ao aplicar · consulte o editor';
    }catch(error){if(ticket===revision){
      finishVisualLoad(loadRevision);
      window.putsMetrics?.failure('visual_load',select.value,error);
      description.textContent='Não foi possível carregar: '+error.message;
      if(entry===selectedArchive)document.getElementById('error').textContent=description.textContent;
    }}
    finally{
      if(ticket===revision){activeRead=null;loading=false;}
      else finishVisualLoad(loadRevision);
    }
  };
  function load(value,detail){
    if(retiredPresets.has(value))return;
    if(value==='file:presets/doom-fire.js'||value==='file:presets/fire-pilot.js'){
      detail={...detail,requestedModel:value.endsWith('/doom-fire.js')?64:128};
      value='file:presets/shader-fire.js';
    }
    if(value==='file:presets/fractal-mandelbrot.js'){
      value='file:presets/fractal-julia.js';
      detail={requestedModel:4,...detail};
    }
    if(value==='file:presets/spectral-weave-lateral.js'){
      value='file:presets/spectral-weave.js';
      detail={requestedModel:32,...detail};
    }
    if(value===mergedPetals)value=mergedMandala;
    if(!findEntry(value))return;
    select.value=value;
    select.dispatchEvent(new CustomEvent('change',{bubbles:true,detail}));
  }
  function step(direction,firstVariant=false,fallback){
    if(direction<0){
      while(previousVisuals.length){
        const backTo=previousVisuals.at(-1);
        if(!allows(backTo.value)){previousVisuals.pop();continue;}
        if(backTo.archive)selectArchive(backTo.archive);
        if(findEntry(backTo.value))return load(backTo.value,{backTo,selectionKind:'manual'});
        previousVisuals.pop(); // Local preset removed since it was shown.
      }
      // A direct link has no previous visual. Stay in this player so local audio survives.
      if(fallback&&fallback!==select.value&&inDeck(fallback))return load(fallback,{selectionKind:'manual',randomizeLook:false});
    }
    const eligible=library.map(entryValue).filter(inDeck);
    if(!eligible.length)return;
    const index=eligible.indexOf(slot(select.value));
    const start=index<0&&direction<0?0:index;
    const value=eligible[wrapIndex(start+direction,eligible.length)];
    if(value===slot(select.value))return;
    load(value,{selectionKind:'manual',step:direction,firstVariant,backTo:direction<0?{value}:undefined});
  }
  let localGroup;
  window.presetLibrary={
    development,isPublished,mandalas,
    matchesSource:(value,code)=>sourcePreset===value&&sourceCode===code,
    setLocals(records){
      const selected=select.value;
      for(let i=library.length-1;i>=0;i--)if(library[i].value?.startsWith('local:'))library.splice(i,1);
      localGroup?.remove();localGroup=document.createElement('optgroup');localGroup.label='Meus presets · somente neste navegador';
      for(const record of records){
        library.push({name:record.name,value:'local:'+record.id,code:record.code,milkdrop:MilkDrop.isPreset(record.code),seed:record.seed,text:'Preset local: '+record.name});
        localGroup.append(new Option(record.name,'local:'+record.id));
      }
      select.append(localGroup);
      if(selected.startsWith('local:')&&findEntry(selected))select.value=selected;
      bag=[];announceLibrary();
    },
    async getCode(value){
      const code=await getCode(value);
      await window.PresetDependencies?.load(code);
      return code;
    },allows,isIntense,setMode,get mode(){return mode;},
    entries({includeMerged=false,expandMandalas=includeMerged}={}){
      const excluded=includeMerged?retiredPresets:hiddenPresets;
      const bundled=library.filter(entry=>!excluded.has(entryValue(entry))).map(entry=>({value:entryValue(entry),name:entry.name,text:entry.text,
        milkdrop:entry.milkdrop||entry.path?.startsWith('presets/milkdrop-')||typeof entry.code==='string'&&MilkDrop.isPreset(entry.code),enabled:included(entryValue(entry)),blocked:!allows(entryValue(entry)),
        originalName:entry.originalName,
        staticPreview:[entryValue(audioOnly),gardenValue,...instruments.map(entryValue),'file:presets/reprise.js','file:presets/relativistic-odyssey.js','file:presets/frente-de-choque.js'].includes(entryValue(entry))}));
      const representative=mandalaSlot()??[...mandalas.keys()].find(value=>allows(value));
      const visible=expandMandalas?bundled:bundled.filter(e=>!mandalas.has(e.value)||e.value===representative);
      return selectedArchive&&select.value===selectedArchive.value?[...visible,selectedArchive]:visible;
    },
    loadArchive(entry){
      if(!development)return;
      stopShuffle();
      selectArchive(entry);
      load(entry.value,{selectionKind:'manual'});
    },
    setEnabled(value,enabled){if(enabled)disabled.delete(value);else disabled.add(value);persistEnabled();if(library.filter(entry=>inSequence(entryValue(entry))).length<2)stopShuffle();},
    setAllEnabled(enabled){disabled=new Set(enabled?[]:library.map(entryValue));persistEnabled();if(!enabled)stopShuffle();},
    load,step,prepareCue,
    prepareSequence:values=>plan(values,true),
    navigationStats:()=>({ahead:[...ahead.keys()],behind:[...behind.keys()],pending:reading.size,queued:queue.length}),
    random(){
      const eligible=library.filter(entry=>inDeck(entryValue(entry))&&entryValue(entry)!==slot(select.value));
      if(!eligible.length)return;
      load(entryValue(eligible[Math.floor(Math.random()*eligible.length)]),{selectionKind:'manual'});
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
  if(!development)document.getElementById('reload-script').closest('details').hidden=true;
  else document.getElementById('reload-script').addEventListener('click',()=>{select.value='file:visual.js';description.textContent=findEntry(select.value).text;});
})();
