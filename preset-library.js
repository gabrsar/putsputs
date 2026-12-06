(() => {
  const select=document.getElementById('preset');
  const description=document.getElementById('preset-description');
  const library=[
    {name:'Veja o som · primeira escuta',path:'presets/see-sound.js',text:'Uma linha de luz revela a música: graves à esquerda, agudos à direita; a altura acompanha a intensidade. Experimente com a faixa Primeira luz.'},
    {name:'★ Histórico 3D · visual.js',path:'visual.js',text:'Seu visual principal: 48 bandas, histórico e câmera manual.'},
    {name:'Caleidoscópio · pintura sonora',path:'presets/kaleido-pintura.js',text:'A música pinta camadas de manchas, fitas e pontos. Começa com oito eixos e muda de simetria ao tocar. S muda os eixos; N limpa a tinta.'},
    {"name": "Caleidoscópio · pétalas em transe", "path": "presets/kaleido-petals.js", "text": "Doze espelhos, ondas musicais, filamentos e rastros que alternam de densidade ao longo da frase."},
    {"name": "Caleidoscópio · mandala líquida", "path": "presets/kaleido-liquid.js", "text": "Espelhos de Perlin, filamentos cromáticos e memória com bloom; a música faz a mandala abrir e fechar."},
    {"name": "Sofá · ondas de veludo", "path": "presets/couch-velvet-waves.js", "text": "Variação de tecido com ondas contínuas, fios e paleta de veludo."},
    {"name": "Perlin · correntes musicais", "path": "presets/perlin-current.js", "text": "Campo vetorial com uma família de fios por frequência, ventos Perlin e rajadas nos ataques."},
    {"name": "Nuvens · camadas de vento", "path": "presets/cloud-creatures.js", "text": "Nuvens de ruído em camadas. O espectro move ventos em alturas diferentes. N alterna entre dia e pôr do sol."},
    {"name": "Violão · madeira e ressonância", "path": "presets/guitar-resonance.js", "text": "Violão deitado, seis cordas excitadas pelo áudio. Passe o mouse pressionado sobre as cordas para dedilhar."},
    {"name": "Handdrawing · sismógrafo à mão", "path": "presets/handdrawn-garden.js", "text": "A caneta vai e volta sobre a textura de papel que cobre o palco; o histórico fica imóvel e apaga devagar. Frequência e amplitude desenham os arcos. P pausa o traço; N limpa."},
    {"name": "Infinity · desenho por frequência", "path": "presets/infinity-ribbon.js", "text": "Inspirado no seu Infinity Hand Drawer: uma linha por faixa, centro e tamanho em Perlin, traços acumulados e reversão de sentido."},
    {"name": "Sofá · trama setentista", "path": "presets/couch-jacquard.js", "text": "Tecido retro de chevrons entrelaçados, fios e cores de estofado. Ondulações suaves e reflexos passam pelos fios; clique troca a paleta."},
    {"name": "Bordado · picos de linha", "path": "presets/embroidery-bloom.js", "text": "A agulha costura os picos da música em fileiras de tecido, com cor por frequência, tensão e fio solto. Clique começa outro pano."},
    {"name": "VFD · observatório de fósforo", "path": "presets/vfd-observatory.js", "text": "Vidro, grades de eletrodos, fósforo apagado, filamentos, contatos e trilhas. Barras com peak hold e modo waveform. Clique alterna."},
    {"name": "VFD · matriz de pixels", "path": "presets/vfd-pixel-matrix.js", "text": "Display fluorescente laranja de 104 × 36 pontos, relógio em dot matrix, grade física e persistência luminosa. Clique alterna espectro/waveform."},
    {"name": "Sound Waves · matéria em interferência", "path": "presets/sound-wave-field.js", "text": "Campo amplo de interferência com duas fontes, waveform no relevo e vinheta suave; clique move a fonte e W alterna linhas/pontos."},
    {name:'Aurora · cortinas espectrais',path:'presets/aurora.js',text:'Cortinas atmosféricas em profundidade, fios verdes e violetas, céu estrelado e reflexos; frequências iluminam regiões diferentes.'},
    {"name": "Lissajous · néon XY", "path": "presets/lissajous.js", "text": "Quatro famílias XY ocupam o palco, com fases independentes, waveform estéreo e persistência de fósforo."},
    {name:'Moiré · interferência',path:'presets/moire.js',text:'Duas tramas de linhas revelam padrões de interferência ligados às bandas.'},
    {name:'Moiré Fluido · zoom e metamorfose',path:'presets/moire-fluid.js',text:'Moiré com espessura, cores, ângulos, zoom e proporções seguindo alvos aleatórios independentes e suaves.'},
    {name:'Shader · Túnel de íris',path:'presets/shader-aperture-run.js',text:'Voo em primeira pessoa por túneis com janelas musicais, armadilhas e portas recortadas. O HUD projeta a rota e destrava portas. Use as setas para escolher saídas dos discos e F ou clique no palco para disparar.'},
    {"name": "Shader · túnel sólido", "path": "presets/shader-tunnel.js", "text": "Encruzilhadas com duas ou três entradas independentes e anteparos reforçados. Use as setas para escolher as entradas laterais ou verticais e Enter para seguir pelo meio quando houver uma terceira entrada."},
    {"name": "Shader · fogo turbulento", "path": "presets/shader-fire.js", "text": "Fogo volumétrico sobre um leito amplo de brasas, fumaça oclusiva e plumas térmicas geradas pelos ataques."},
    {"name": "Shader · difração de pista", "path": "presets/shader-laser.js", "text": "Uma roseta de difração protagonista, ordens secundárias discretas e simetrias que sofrem mutações lentas."},
    {name:"Shader · Octogramas orbitais",path:"presets/shader-octogram.js",text:"Arquitetura transparente com galerias e cópias recursivas do octograma; a música alterna os planos em destaque."},
    {name:"Shader · Jardim fractal",path:"presets/shader-bulb-atlas.js",text:"Jardim fractal com filamentos e braços perturbados suavemente por doze regiões do espectro."},
    {name:"Mandala · nebulosa fractal",path:"presets/shader-nebula-mandala.js",text:"Nuvens cromáticas em 4 a 12 pétalas espelhadas. Graves mudam a simetria, médios deformam as dobras e agudos iluminam o fractal.",credit:"Espelhar as nuvens criou uma mandala de 4 a 12 pétalas guiadas pelos graves. As pétalas têm cores vivas e o miolo é mais suave para dar profundidade."},
    {name:"Nebular Afterglow · versão musical",path:"presets/shader-nebular-afterglow.js",text:"Adaptação próxima do original de Geckoo1337. Graves impulsionam a viagem, médios acendem as nuvens e agudos iluminam o halo.",credit:"Mantivemos a composição próxima do original. Os graves impulsionam a viagem, os médios realçam as nuvens e os agudos acendem o halo. Limitamos os passos do shader para evitar manchas pretas."},
    {name:"Nebulosa · halo fractal",path:"presets/shader-fractal-halo.js",text:"Nuvens cromáticas e um halo de dobras fractais. Graves iluminam o núcleo, médios acendem o gás e agudos realçam o halo.",credit:"Criamos um percurso que curva por bolsões na névoa, com avanço guiado pelos graves. Os desvios trazem trepidação e desfoque, e o halo fica mais discreto no centro."},
    {name:"Shader · Deriva estelar",path:"presets/shader-nebula-drift.js",text:"Universo em camadas de estrelas, gigantes, gás emissivo e poeira oclusiva; frequências ionizam regiões diferentes."},
    {name:"Shader · Ruínas em trânsito",path:"presets/shader-ruin-flight.js",text:"Cidade em trânsito com janelas individuais, carros, pedestres, chuva e semáforos que organizam as filas."},
    {name:"Shader · Distrito Neon",path:"presets/shader-neon-district.js",text:"Cidade cyberpunk noturna com letreiros musicais, asfalto molhado, carros, pedestres, semáforos e chuva sob canhões de luz."},
    {name:"Shader · Laser na fumaça",path:"presets/shader-club-fog.js",text:"Projetores com abertura e mira independentes, varreduras, oclusões e raros feixes direcionados ao espectador."},
    {name:'Shader · Corredor de luz',path:'presets/shader-luminous-corridor.js',text:'Barras luminosas em um corredor curvo profundo; doze regiões do espectro e ecos musicais. Base: Jan Mróz (jaszunio15), CC BY 3.0; adaptação putsputs.'},
    {name:'Shader · Dobra estelar',path:'presets/shader-warp-stars.js',text:'Dobra suave. A música aproxima estrelas e os picos fortes acendem um brilho.'},
    {name:'Caleidoscópio · seda',path:'presets/kaleido-silk.js',text:'Seda espelhada com rotação lenta e rastros luminosos.'},
    {name:'Caleidoscópio · vitral',path:'presets/kaleido-glass.js',text:'Peças de vidro colorido com histórico, bordas suavizadas e bloom.'},
    {name:"Braseiro experimental",path:"presets/fire-pilot.js",text:"Simula calor em WebGL 2. Use ?fire=gpu para testar WebGPU."},
    {"name": "Braseiro · fogo vivo", "path": "presets/doom-fire.js", "text": "Fogo em resolução reduzida com advecção longa, combustível por frequência, rajadas Perlin e brasas que sobem."},
    {name:'Polar · tear espectral',path:'presets/polar-loom.js',text:'Observatório polar facetado, amostragem espelhada e oito segundos de memória.'},
    {"name": "Polar · rosas luminosas", "path": "presets/polar-rose.js", "text": "Rosas harmônicas com nervuras, bloom, centelhas e respiração musical. Detalhes surgem e somem com as frases."},
    {"name": "Color Mix · sirenes na noite", "path": "presets/color-additive.js", "text": "Reflexos vermelhos e azuis como luzes de polícia através de vidro, alternância musical e manchas de luz."},
    {name:'Color Mix · tinta CMY',path:'presets/color-ink.js',text:'Fitas ciano, magenta e âmbar se misturam sobre fundo escuro.'},
    {"name": "Hyperdrive · nascedouro musical", "path": "presets/hyperdrive.js", "text": "Espectro espelhado, luz de entrada e paisagens geométricas nas paredes; cada trecho guarda suas cores musicais."},
    {name:'Fractal · Julia',path:'presets/fractal-julia.js',text:'Julia com movimento interno por regiões do espectro, braços vivos e parâmetros complexos suavizados.'},
    {name:'Fractal · Mandelbrot',path:'presets/fractal-mandelbrot.js',text:'Mandelbrot com perturbações locais sutis, preservando o cardioide e os satélites durante a viagem.'},
    {name:'Lorenz · seda caótica',path:'presets/lorenz-silk.js',text:'Lorenz com até 200 partículas, avanço e rotação 3D influenciados pela música.'},
    {name:'Lorenz · órbitas gêmeas',path:'presets/lorenz-twin.js',text:'Atrator esquerdo e direito perturbados pelos canais reais do estéreo; a prévia mono usa sinal combinado.'},
    {name:'Pontos · tinta permanente',path:'presets/permanent-points.js',text:'Os pontos se expandem pelo palco e somem aos poucos. O áudio controla densidade e dispersão.'},
    {name:'Terreno · mundo musical',path:'presets/terrain-history.js',text:'Mundo musical com grade quadrada sem diagonais, faces opacas, antialiasing e 24 segundos de histórico.'},
    {"name": "AVS · Bass Spin néon", "path": "presets/avs-bass-spin.js", "text": "Lâminas guiadas pelos graves, memória de rotação, bloom e pequenos ecos nas viradas."},
    {name:'AVS · Dot Plane',path:'presets/avs-dot-plane.js',text:'Releitura do horizonte pontilhado modulado por ondas e espectro.'},
    {name:'AVS · Scope Star',path:'presets/avs-scope-star.js',text:'Roseta em perspectiva, pétalas e cores em transição, com ecos que se abrem e se dissipam.'},
    {name:'AVS · Roto Feedback',path:'presets/avs-roto-feedback.js',text:'Fitas espectrais com rotação, distorção e rastros luminosos em expansão.'},
    {name:'Retrô · Spectrum 98',path:'presets/retro-spectrum.js',text:'Barras de fósforo segmentadas, picos em queda e frequências dos graves aos agudos.'},
    {name:'Osciloscópio · bancada analógica',path:'presets/scope-bench.js',text:'Tubo verde com retícula gravada e persistência curta. O disparo na subida estabiliza a forma de onda do áudio.'},
    {name:'Osciloscópio · monitor de fase',path:'presets/scope-phase.js',text:'Um feixe âmbar desenha a relação entre os canais. Em mono, compara a onda com uma cópia atrasada.'},
    {name:'Retrô · Osciloscópio CRT',path:'presets/retro-scope.js',text:'A onda real do áudio varre uma grade azul com rastros de fósforo.'},
    {name:'Retrô · Aurora XP',path:'presets/retro-aurora.js',text:'Fitas translúcidas em azul elétrico, violeta e verde reagem a diferentes frequências.'},
    {name:'Retrô · Vórtice de fósforo',path:'presets/retro-vortex.js',text:'Laços puxados pelo grave deixam espirais de cor com realimentação.'},
    {"name": "Psicodélico · plasma líquido", "path": "presets/psychedelic-liquid.js", "text": "Rios cromáticos com memória desfocada, dobras Perlin, glow e centelhas que entram em certas frases."},
    {"name": "Psicodélico · túnel cromático", "path": "presets/psychedelic-tunnel.js", "text": "Anéis luminosos em perspectiva, dobras fluidas e profundidade que respiram com a música."},
    {"name": "Micélio · raízes por frequência", "path": "presets/organic-mycelium.js", "text": "Cada faixa tem sua raiz e cor. A energia faz crescer, picos bifurcam e mudanças de timbre desviam os ramos."},
    {name:'Lounge · veludo e vinho',path:'presets/wine-velvet.js',text:'Fitas de veludo ondulam com a música, entre reflexos rubi e dourados.'},
    {name:'Lounge · âmbar e negroni',path:'presets/negroni-amber.js',text:'Mergulho lento entre molduras de vidro âmbar, com torção suave e reflexos musicais.'},
    {name:'Tapeçaria · espectrograma',path:'presets/spectral-weave.js',text:'Doze segundos em células de cor: frequência × tempo, com ataques destacados.'}
  ];
  const group=document.createElement('optgroup');group.label='Biblioteca · editáveis no WebStorm';
  for(const entry of library)group.append(new Option(entry.name,'file:'+entry.path));
  select.replaceChildren();select.prepend(group);select.value='file:visual.js';description.textContent=library[0].text;
  const legacyChange=select.onchange;
  let disabled=new Set();
  try{const stored=JSON.parse(localStorage.getItem('avs-disabled-presets-v1')||'[]');if(Array.isArray(stored))disabled=new Set(stored);}catch{}
  const entryValue=entry=>entry.value||'file:'+entry.path;
  const announceLibrary=()=>document.dispatchEvent(new Event('avs-library-changed'));
  function persistEnabled(){
    try{localStorage.setItem('avs-disabled-presets-v1',JSON.stringify([...disabled]));}catch{}
    bag=[];announceLibrary();
  }
  let revision=0,loading=false,shuffle=false,nextAt=0,bag=[],lastSwitch=0,pausedAt=null,detector=null,changeFrames=0;
  const shuffleButton=document.getElementById('shuffle-presets');
  const interval=document.getElementById('shuffle-interval');
  const progress=document.getElementById('sequence-progress');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function updateProgress(now){
    const fraction=shuffle&&!reducedMotion.matches?Math.min(1,Math.max(0,((pausedAt??now)-lastSwitch)/(nextAt-lastSwitch))):0;
    progress.setAttribute('stroke-dashoffset',String(1-fraction));
  }
  function syncClock(now){
    if(!shuffle)return;
    if(loading||document.hidden||window.avsPlayer?.isPaused){
      pausedAt??=now;
    }else if(pausedAt!==null){
      const pausedFor=now-pausedAt;
      lastSwitch+=pausedFor;nextAt+=pausedFor;pausedAt=null;
    }
  }
  const schedule=()=>{
    lastSwitch=performance.now();
    pausedAt=null;
    const duration=interval.value==='dynamic'?45000+Math.random()*75000:Math.max(5000,Number(interval.value)*1000);
    nextAt=lastSwitch+duration;
    syncClock(lastSwitch);
    updateProgress(lastSwitch);
  };
  function musicalTurn(){
    if((interval.value!=='dynamic'&&!document.getElementById('shuffle-musical').checked)||typeof a==='undefined'||!a.features)return false;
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
    layout.dispatchEvent(new Event('change',{bubbles:true}));detector=null;changeFrames=0;
  }
  function announceSequence(){document.dispatchEvent(new CustomEvent('avs-sequence-changed',{detail:{shuffle}}));}
  function stopShuffle(){shuffle=false;pausedAt=null;updateProgress(performance.now());shuffleButton.textContent='Troca automática: desligada';shuffleButton.setAttribute('aria-pressed','false');announceSequence();}
  shuffleButton.onclick=()=>{
    if(!shuffle&&library.filter(entry=>!disabled.has(entryValue(entry))).length<2){description.textContent='Ative pelo menos dois presets para usar o shuffle.';return;}
    shuffle=!shuffle;shuffleButton.textContent='Troca automática: '+(shuffle?'ligada':'desligada');
    shuffleButton.setAttribute('aria-pressed',String(shuffle));bag=[];schedule();announceSequence();
  };
  interval.onchange=schedule;
  for(const [id,event]of [['run','click'],['codefile','change'],['reload-script','click'],['watch-script','change']]){
    document.getElementById(id).addEventListener(event,stopShuffle,true);
  }
  setInterval(()=>{
    const now=performance.now();
    syncClock(now);
    if(!shuffle||pausedAt!==null)return;
    if(!(interval.value==='dynamic'&&musicalTurn())&&now<nextAt)return;
    if(!bag.length){
      bag=library.map(entryValue).filter(value=>value!==select.value&&!disabled.has(value));
      for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
    }
    bag=bag.filter(value=>!disabled.has(value));
    const value=bag.pop();if(!value){schedule();return;}
    varyReading();select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));schedule();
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
  credit.addEventListener('click',()=>creditDialog.showModal());
  document.addEventListener('avs-preset-loaded',event=>{
    const changes=library.find(entry=>entryValue(entry)===event.detail.value)?.credit;
    credit.hidden=!changes;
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
  select.onchange=async()=>{
    const ticket=++revision;loading=true;schedule();
    const entry=library.find(item=>(item.value||'file:'+item.path)===select.value);
    if(!entry){loading=false;description.textContent='Preset clássico · código editável';legacyChange();return;}
    description.textContent='Carregando '+entry.name+'…';
    try{
      let code=entry.code;
      if(typeof code!=='string'){const response=await fetch('./'+entry.path,{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);code=await response.text();}
      if(ticket!==revision)return;
      if(!ShaderStudio.isShader(code))new Function('p','a','s',code);
      if(entry.seed!==undefined)document.getElementById('preset-seed').value=String(entry.seed);
      codeEditor.setValue(code);
      if(apply()){
        if(entry.path)window.followScript(entry.path,code);
        else document.getElementById('watch-script').checked=false;
        description.textContent=entry.text;
        document.getElementById('script-status').textContent=entry.path?'Preset: '+entry.path+' · acompanhando alterações no WebStorm':'Preset local · salvo neste navegador';
        document.dispatchEvent(new CustomEvent('avs-preset-loaded',{detail:{value:select.value,name:entry.name}}));
      }else description.textContent='Erro ao aplicar · consulte o editor';
    }catch(error){if(ticket===revision)description.textContent='Não foi possível carregar: '+error.message;}
    finally{if(ticket===revision)loading=false;}
  };
  for(const [id,step]of [['preset-prev',-1],['preset-next',1]]){
    document.getElementById(id).onclick=()=>{
      const eligible=library.map(entryValue).filter(value=>!disabled.has(value));
      if(!eligible.length)return;
      const index=eligible.indexOf(select.value);select.value=eligible[index<0?(step>0?0:eligible.length-1):(index+step+eligible.length)%eligible.length];
      select.dispatchEvent(new Event('change',{bubbles:true}));
    };
  }
  let localGroup;
  window.presetLibrary={
    setLocals(records){
      for(let i=library.length-1;i>=0;i--)if(library[i].value?.startsWith('local:'))library.splice(i,1);
      localGroup?.remove();localGroup=document.createElement('optgroup');localGroup.label='Meus presets · somente neste navegador';
      for(const record of records){
        library.push({name:record.name,value:'local:'+record.id,code:record.code,seed:record.seed,text:'Preset local: '+record.name});
        localGroup.append(new Option(record.name,'local:'+record.id));
      }
      select.append(localGroup);bag=[];announceLibrary();
    },
    async getCode(value){const entry=library.find(e=>entryValue(e)===value);if(!entry)throw Error('Visual indisponível');if(typeof entry.code==='string')return entry.code;const response=await fetch('./'+entry.path,{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);return response.text();},
    entries(){return library.map(entry=>({value:entryValue(entry),name:entry.name,text:entry.text,enabled:!disabled.has(entryValue(entry))}));},
    setEnabled(value,enabled){if(enabled)disabled.delete(value);else disabled.add(value);persistEnabled();if(library.filter(entry=>!disabled.has(entryValue(entry))).length<2)stopShuffle();},
    setAllEnabled(enabled){disabled=new Set(enabled?[]:library.map(entryValue));persistEnabled();if(!enabled)stopShuffle();},
    load(value){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));},
    random(){
      const eligible=library.filter(entry=>!disabled.has(entryValue(entry))&&entryValue(entry)!==select.value);
      if(!eligible.length)return;
      this.load(entryValue(eligible[Math.floor(Math.random()*eligible.length)]));schedule();
    },
    get shuffling(){return shuffle;},
    hold(){stopShuffle();},
    pause(){stopShuffle();invalidate();}
  };
  document.getElementById('reload-script').addEventListener('click',()=>{select.value='file:visual.js';description.textContent=library[0].text;});
})();
