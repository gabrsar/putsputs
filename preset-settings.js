const PresetSettings=(()=>{
 const $=id=>document.getElementById(id);
 const panel=$('preset-parameters'),stage=$('stage'),palette=$('stage-palette'),tint=$('stage-tint'),tempo=$('stage-tempo');
 const storageKey='avs-preset-looks-v1',stageKey='avs-stage-look-v1';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const saved=read(storageKey,{});
 const stageLook=read(stageKey,{});
 const mixing=$('stage-mixing'),mixingToggle=$('mixing-toggle');
 function syncMixing(){
  const enabled=stageLook.mixing===true;
  mixing.checked=enabled;
  mixingToggle.setAttribute('aria-pressed',String(enabled));
 }
 function setMixing(enabled){
  stageLook.mixing=enabled;
  active?.resetMix();
  syncMixing();
  save(stageKey,stageLook);
 }
 syncMixing();
 mixing.onchange=()=>setMixing(mixing.checked);
 mixingToggle.onclick=()=>setMixing(!stageLook.mixing);
 stageLook.style=[0,1,2,3,4].includes(stageLook.style)?stageLook.style:0;
 const randomItem=items=>items[Math.floor(Math.random()*items.length)];
 const shuffleColors=[
  {palette:'original'},{palette:'gray'},{palette:'sepia'},
  ...['#7ce9ff','#ffb770','#e9a3ff','#9ef0ac','#ff92b3'].map(tint=>({palette:'custom',tint}))
 ];
 let active,clearQuickPreview;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const colorDuration=850,modelDuration=420;
 const colorMatrix=document.querySelector('#stage-colorize feColorMatrix');
 const paletteMatrices={
  original:[1,0,0,0,1,0,0,0,1],
  gray:[.2126,.7152,.0722,.2126,.7152,.0722,.2126,.7152,.0722],
  sepia:[.393,.769,.189,.349,.686,.168,.272,.534,.131]
 };
 let paletteFrame=0,presentedPalette=paletteMatrices.original,paletteDestination,palettePreview,modelFrame;

 function showIntroColors(){
  return active?.introColors&&!active.previewingStyle&&palettePreview===undefined;
 }

 function visiblePalette(){
  return showIntroColors()?'original':palettePreview??palette.value;
 }

 function targetPalette(){
  const color=visiblePalette();
  if(color!=='custom')return paletteMatrices[color]??paletteMatrices.original;
  const channels=[1,3,5].map(offset=>parseInt(tint.value.slice(offset,offset+2),16)/255);
  return channels.flatMap(value=>paletteMatrices.gray.slice(0,3).map(weight=>weight*value));
 }

 function updatePalette(animate){
  const target=targetPalette(),from=presentedPalette;
  if(animate&&paletteFrame&&!reducedMotion.matches&&target.every((value,index)=>value===paletteDestination[index]))return;
  cancelAnimationFrame(paletteFrame);
  paletteFrame=0;
  paletteDestination=target;
  if(!animate||reducedMotion.matches||target.every((value,index)=>value===from[index])){
   presentedPalette=target;
   refreshFilter();
   return;
  }
  const start=performance.now();
  function tick(now){
   const progress=clamp((now-start)/colorDuration,0,1);
   const weight=progress*progress*(3-2*progress);
   presentedPalette=from.map((value,index)=>value+(target[index]-value)*weight);
   paletteFrame=progress<1?requestAnimationFrame(tick):0;
   refreshFilter();
  }
  paletteFrame=requestAnimationFrame(tick);
 }

 function clearModelFrame(){
  modelFrame?.remove();
  modelFrame=null;
 }

 function afterDraw(canvas,direct,dt){
  active?.advanceMix(dt);
  if(!active?.modelChanged())return;
  active.commitModel();
  if(reducedMotion.matches||!canvas.width||!canvas.height)return;

  // Copy the outgoing model before the WebGL drawing buffer is presented.
  const webgl=direct?stage.querySelector('.direct-webgl-stage'):null;
  const source=webgl??canvas;
  const scale=Math.min(1,Math.sqrt(2073600/(source.width*source.height)));
  const snapshot=document.createElement('canvas');
  snapshot.width=Math.max(1,Math.round(source.width*scale));
  snapshot.height=Math.max(1,Math.round(source.height*scale));
  snapshot.className='model-crossfade';
  snapshot.setAttribute('aria-hidden','true');
  Object.assign(snapshot.style,{position:'absolute',inset:'0',zIndex:'2',pointerEvents:'none'});
  const ctx=snapshot.getContext('2d');
  const paint=layer=>ctx.drawImage(layer,0,0,snapshot.width,snapshot.height);
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,snapshot.width,snapshot.height);
  paint(source);
  if(webgl?.classList.contains('direct-webgl-overlay'))paint(canvas);
  if(modelFrame){
   ctx.globalAlpha=Number(getComputedStyle(modelFrame).opacity);
   paint(modelFrame);
  }
  clearModelFrame();
  modelFrame=snapshot;
  stage.append(snapshot);
  const fade=snapshot.animate([{opacity:1},{opacity:0}],{duration:mixing.checked?1650:modelDuration,easing:'ease-in-out',fill:'forwards'});
  fade.onfinish=()=>{if(modelFrame===snapshot)clearModelFrame();};
 }
 const slider=(name,label,min,max,step,value)=>({name,label,min,max,step,value});
 const common=[
  slider('motion','Velocidade do preset',.25,2,.05,1),
  slider('light','Luminosidade do preset',.01,1.6,.01,1),
  slider('saturation','Saturação',0,1.8,.05,1),
  slider('hue','Rotação de matiz',-180,180,5,0),
  slider('reactivity','Resposta à música',.35,1.75,.05,1)
 ];
 const vfd=[
  slider('glow','Halo do fósforo',0,1.5,.05,1),
  slider('ghost','Segmentos apagados',0,.035,.001,.005),
  slider('meter','Sensibilidade das barras',.5,1.8,.05,1)
 ];
 const builtIn={
  'file:presets/shader-storm.js':[
   slider('drift','Movimento da paisagem',0,3,.1,1),
   slider('growth','Velocidade da descarga',.65,2,.05,1),
   slider('sensitivity','Sensibilidade dos raios',.5,2,.05,1),
   slider('flash','Intensidade do clarão',0,1.5,.05,.85),
   slider('rain','Densidade da chuva',0,2,.05,1)
  ],
  'file:presets/vfd-observatory.js':vfd,
  'file:presets/vfd-pixel-matrix.js':vfd,
  'file:presets/kaleido-liquid.js':[
   slider('mutation','Velocidade da mutação',.25,2,.05,1),
   slider('trail','Persistência dos rastros',.35,1.8,.05,1),
   slider('glow','Halo',0,1.5,.05,1)
  ],
  'file:presets/perlin-current.js':[
   slider('growth','Velocidade das fissuras',.35,5,.05,2),
   slider('wash','Intensidade da tinta',.25,1.75,.05,1),
   {name:'darkPaper',label:'Papel',options:['Claro','Escuro'],min:0,max:1,step:1,value:0}
  ],
  'file:presets/embroidery-hoop.js':[slider('stitchSpeed','Velocidade do preenchimento',.25,3,.05,1)],
  'file:presets/terrain-history.js':[slider('lineGain','Altura da linha musical',.25,2.5,.05,1.25)]
 };
 const meters=['meterMode','Barras','Linha','Espelhado'];
 const models={
  'file:presets/shader-storm.js':['model','Nuvens','Pôr do sol','Synthwave','Aurora boreal','Eclipse','Chuva','Raios','Clarões','Céu dinâmico','Revoada'],
  'file:visual.js':['model','Original','Relevo baixo','Histórico curto'],
  'file:presets/avs-dot-plane.js':['model','Original','Wireframe','Malha longa','Malha espelhada infinita','Barras altas'],
  'file:presets/avs-roto-feedback.js':['model','Original','Rastros curtos','Rastros longos','Para dentro'],
  'file:presets/avs-scope-star.js':['model','Original','Fita infinita','Torção'],
  'file:presets/avs-bass-spin.js':['model','Original','Quatro lâminas','Nove lâminas','Wireframe'],
  'file:presets/doom-fire.js':['model','Original','Chama baixa','Incandescência'],
  'file:presets/kaleido-liquid.js':['model','Original','Espelhos fixos','Pétalas fixas'],
  'file:presets/retro-vortex.js':['model','Original','Laço de cinco pontas','Espirais opostas'],
  'file:presets/spectral-stereo.js':['model','Original','Eco curto','Graves no alto'],
  'file:presets/spectral-weave-lateral.js':['model','Original','Ponto cheio','Ataques em fio'],
  'file:presets/shader-fractal-halo.js':['model','Original','Halo gravado','Nuvem suave','Eclipse','Bungee Jump'],
  'file:presets/shader-nebular-afterglow.js':['model','Original','Nuvem filamentar','Núcleo suave','Torção'],
  'file:presets/kaleido-liquid.js':['model','Original','Espelhos fixos','Pétalas fixas','Contrarrotação','Rastros de luz'],
  'file:presets/perlin-current.js':['model','Original','Papel escuro','Veios finos','Lavagem forte','Fissuras largas'],
  'file:presets/terrain-history.js':['terrainMode','Original','Aurora','Tempestade','Espiral','Espelhado'],
  'file:presets/vfd-observatory.js':meters,
  'file:presets/vfd-pixel-matrix.js':meters,
  'file:presets/kaleido-silk.js':['silkMode','Original','9×','5×','12×','Simetria fluida'],
  'file:presets/embroidery-hoop.js':['stitchMode','Original','Costura de picos','Rosa bordada','Jardim bordado','Rosácea bordada','Linha arco-íris','Contorno contrastante','Linha grossa','Linha fina'],
  'file:presets/guitar-resonance.js':['model','Original','Câmera lenta','Aliasing estroboscópico','Amplitude alta','Notas nas cordas'],
  'file:presets/handdrawn-garden.js':['model','Original','Traço rítmico','Caneta flutuante','Traço em espiral'],
  'file:presets/shader-aperture-run.js':['model','3×','2×','6×','4×','12×','Inimigos','Aliados','Explosões','HUD','Parede musical · espectro','Parede musical · barras','Parede musical · senoides','Túnel sólido'],
  'file:presets/kaleido-pintura.js':['model','Original','Reflexo interno','Prisma torcido','Rosácea de seis eixos','Vitral de doze eixos','Leque de cinco eixos','Anéis'],
  'file:presets/shader-bulb-atlas.js':['model','Original','Mergulho','Jardim curvo','Turbulento','Calmo','Bungee Jump'],
  'file:presets/shader-chromatic-tide.frag':['model','Original','Arco','Espiral','Cascata vertical','Quatro espelhos','Ondas cruzadas'],
  'file:presets/shader-club-fog.js':['model','Original','Névoa densa','Reflexo fosco','Canhões giratórios','Feixes alternados','Pulso de luz','Varredura na fumaça'],
  'file:presets/shader-electric-estuary.frag':['model','Original','Facetas coloridas','Lago calmo','Delta refletido','Circuito âmbar'],
  'file:presets/shader-fire.js':['model','Original','Fogo em pixels','Vórtices de ar','Fogo frio','Fogo quente','Fagulhas','Vento'],
  'file:presets/shader-laser.js':['model','Original','Lóbulos variáveis','Lóbulos fixos','Céu estelar','Fumaça difusa','Rastro torcido'],
  'file:presets/shader-luminous-corridor.js':['model','Original','Espiral','Voo inverso','Luz baixa'],
  'file:presets/shader-menger.frag':['model','Original','Queda livre','Seguir a abertura','Galeria bioluminescente','Planta em néon','Bungee Jump'],
  'file:presets/shader-nebula-drift.js':['model','Original','Gigante anelado','Galáxias'],
  'file:presets/shader-nebula-mandala.js':['model','Original','Coroas gravadas','Pétalas torcidas','Intensa','Profunda','Bungee Jump'],
  'file:presets/shader-octogram.js':['model','Original','Denso','Hexágonos','Contrarrotação','Fundo caleidoscópico','Fundo grave'],
  'file:presets/shader-opal.frag':['model','Original','Macro','Fundo espectral','Torção','Cristais espelhados','Âmbar luminoso'],
  'file:presets/shader-phosphor-current.frag':['model','Original','Espiral contínua','Seis pétalas','Anéis quadrados','Losangos de fósforo','Anéis pulsantes'],
  'file:presets/shader-space-grid.frag':['model','Original','Estéreo vertical','Horizonte infinito','Cúpula de luz','Túnel de grade'],
  'file:presets/shader-space-planes.frag':['model','Original','Senoides','Barras em camadas','Girando','Fundo espectral','Fundo em espiral','Largo'],
  'file:presets/shader-space-ring.frag':['model','Original','Osciloscópio radial','Rosácea','Para dentro','Torcido','Fundo espectral'],
  'file:presets/kaleido-glass.js':['model','Original','Simetria fluida','Reflexão invertida','Rastro difuso'],
  'file:presets/polar-loom.js':['model','Original','Super vivo','Poente refletido','Rosácea facetada','Coroa fria','Rastro longo','Torção espectral'],
  'file:presets/polar-rose.js':['model','Original','Limpa','Espiral','Histórico curto'],
  'file:presets/color-additive.js':['model','Original','Âmbar e violeta','Patrulha','Rápida','Deriva'],
  'file:presets/hyperdrive.js':['model','Original','Wireframe','Marcha à ré','Luzes internas','Parede ondulada'],
  'file:presets/milkdrop-glass-eddy.js':['model','Pentágono','Triângulo','Quadrado','Hexágono','Disco'],
  'file:presets/couch-velvet-waves.js':['model','Original','Cotelê','Trama cruzada'],
  'file:presets/fractal-julia.js':['model','Original','Gravura de órbita','Bungee Jump'],
  'file:presets/fractal-mandelbrot.js':['model','Original','Curvas de nível','Bungee Jump'],
  'file:presets/infinity-ribbon.js':['model','Original','Rosácea','Trança'],
  'file:presets/ink-mandala.js':['model','Original','Gravura','Dois giros','Flor de lótus','Estrela de oito pontas','Rosácea de doze eixos','Halo','Filigrana','Pulso radial','Pétalas alternadas'],
  'file:presets/moire-fluid.js':['model','Original','Anéis de interferência','Leques'],
  'file:presets/retro-spectrum.js':['model','Original','Espelho CRT','Apenas picos','Projeção cilíndrica','Projeção esférica','CRT intenso','Fósforo neon','Fósforo âmbar','Barras contínuas'],
  'file:presets/scope-bench.js':['model','Original','Dois canais','Janela longa'],
  'file:presets/sound-wave-field.js':['model','Original','Fonte única','Ondas estacionárias'],
  'file:presets/spectral-weave.js':['model','Original','Perspectiva','Ataques','Neon ultravioleta','Neon ácido','Neon magenta'],
  'file:presets/spectral-wow.js':['model','Original','Fitas translúcidas'],
  'file:presets/milkdrop-infused-with-the-spiral.js':['model','Original','Núcleo hexagonal','Cisalhamento radial','Mel espesso','Corrente fluida','Núcleo triangular','Estrela de oito pontas','Losango cortante','Sem refração','Sem colar','Contornos luminosos'],
  'file:presets/milkdrop-thumb-drum.js':['model','Original','Cor por densidade','Cor por velocidade','Zoom respirado','Multigiro','Dois rotores','Rotores livres','Gotas de tinta','Convecção nas bordas'],
  'file:presets/milkdrop-tokamak-witchery.js':['model','Original','Graves dominantes','Médios dominantes','Agudos dominantes','Convolução larga','Convolução cerrada','Mais riscos','Menos riscos','Mistura fria','Mistura quente'],
  'file:presets/milkdrop-ghost-city.js':['model','Original','Cidade colorida','Cidade neon','Avenidas largas'],
  'file:presets/negroni-amber.js':['model','Original','Fundo de safira','Geometria dinâmica','Recuo','Vidro em espiral','Losangos','Hexágonos','Fluxo sobre o vidro','Caústicas intensas','Fundo prismático'],
  'file:presets/wine-velvet.js':['model','Original','Contrafluxo','Laços de veludo','Maré ampla'],
  'file:presets/organic-mycelium.js':['model','Original','Pontas luminosas','Marcha constante','Giro Perlin','Deriva musical','Raízes grossas','Mapa cíclico','Estrelas em movimento'],
  'file:presets/psychedelic-tunnel.js':['model','Original','Fluxo inverso','Arrancada','Abismo'],
  'file:presets/psychedelic-liquid.js':['model','Original','Seis lóbulos','Rastro persistente','Torção cruzada'],
  'file:presets/retro-scope.js':['model','Original','Bancada analógica','Dois canais','Janela longa','Monitor de fase','Radar Beep','Anéis por oitava','Mapa de ataques','Persistência longa','Anéis de impacto','Sem bipes'],
  'file:presets/shader-warp-stars.js':['model','Original','Rastros curtos','Rastros longos','Campo estelar','Rastros transversais']
 };
 // Each row is exclusive. Remaining nonzero IDs are independent switches.
 // Preserve label indices so old single-choice looks can be restored.
 const layouts={
  'shader-storm':[[1,2,3,4]],
  'shader-nebular-afterglow':[[1,2]], 'shader-fractal-halo':[[1,2]],
  'visual':[], 'avs-dot-plane':[[2,3]], 'avs-roto-feedback':[[1,2]],
  'avs-scope-star':[], 'avs-bass-spin':[[1,2]], 'doom-fire':[],
  'retro-vortex':[], 'spectral-stereo':[], 'spectral-weave-lateral':[],
  'terrain-history':[], 'kaleido-pintura':[[3,4,5]], 'kaleido-liquid':[[1,2]], 'perlin-current':[[1,2]],
  'shader-bulb-atlas':[[3,4]], 'shader-chromatic-tide':[],
  'shader-club-fog':[], 'shader-electric-estuary':[],
  'shader-fire':[[1,2],[3,4]], 'shader-laser':[[1,2]],
  'shader-luminous-corridor':[], 'shader-menger':[[1,2],[3,4]],
  'shader-nebula-drift':[], 'shader-nebula-mandala':[[3,4]],
  'shader-octogram':[], 'shader-opal':[],
  'shader-phosphor-current':[[2,3,4]], 'shader-space-grid':[[3,4]],
  'shader-space-planes':[[1,2],[4,5]], 'shader-space-ring':[],
  'kaleido-glass':[], 'polar-loom':[[2,3,4]], 'polar-rose':[],
  'color-additive':[], 'hyperdrive':[], 'fractal-julia':[], 'fractal-mandelbrot':[],
  'ink-mandala':[[3,4,5]], 'retro-spectrum':[[3,4],[6,7]], 'scope-bench':[], 'spectral-weave':[[3,4,5]], 'spectral-wow':[],
  'milkdrop-infused-with-the-spiral':[[1,5,6,7],[3,4]],
  'milkdrop-thumb-drum':[[1,2],[4,5,6]], 'milkdrop-tokamak-witchery':[[1,2,3],[4,5],[6,7],[8,9]],
  'milkdrop-ghost-city':[[1,2]], 'negroni-amber':[[2,5,6]], 'wine-velvet':[],
  'organic-mycelium':[[2,3,4]], 'psychedelic-tunnel':[], 'psychedelic-liquid':[],
  'retro-scope':[[1,4,5],[6,7]], 'shader-warp-stars':[[1,2,3]],
  'guitar-resonance':[[1,2]], 'handdrawn-garden':[[1]], 'embroidery-hoop':[[1,2,3,4],[7,8]],
  'shader-aperture-run':[[1,2,3,4],[9,10,11],[12]]
 };
 const bit=id=>id?1<<(id-1):0;
 function modelOptions(key,labels,record,shuffle,look){
  const name=key.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,'');
  const groups=look?.rows??layouts[name];
  const ids=labels.map((_,i)=>i).slice(1);
  const effects=groups?ids.filter(id=>!groups.some(row=>row.includes(id))):[];
  const rows=(groups??[ids]).map(row=>[0,...row]);
  const mask=row=>row.reduce((bits,id)=>bits|bit(id),0);
  const selected=(value,row)=>groups?row.find(id=>value&bit(id))??0:value;
  const choose=(value,row,id)=>groups?(value&~mask(row))|bit(id):id;
  if(!groups)return {rows,effects,selected,choose,value:shuffle?randomItem(rows[0]):record.model};
  // Old storm looks combined the sky with weather. Restore the whole scene.
  let initial=bit(record.model)||(look?.defaults??0);
  if(name==='shader-aperture-run')initial|=240;
  if(name==='milkdrop-tokamak-witchery'&&record.modelSchema!==2){delete record.mods;record.modelSchema=2;}
  if(name==='shader-storm'){
   const rain=bit(5),bolt=bit(6),flash=bit(7),storm=rain|bolt|flash;
   initial=[storm,rain,bolt|flash,flash,0,bit(1)|bolt|flash,bit(2)|bolt|flash,
    bit(3)|bolt|flash,bit(4)|bolt|flash,storm|bit(8)|bit(9)][record.model]??storm;
  }
  let value=Number.isInteger(record.mods)?record.mods&mask(ids):initial;
  for(const row of rows)value=choose(value,row,shuffle?randomItem(row):selected(value,row));
  if(shuffle)for(const id of effects)value=choose(value,[id],Math.random()<.35?id:0);
  // The two scope switches belong to the analog bench.
  if(name==='retro-scope'&&(value&6)&&!(value&24))value|=1;
  const secondary={'shader-fire':'Chama','shader-space-planes':'Fundo','milkdrop-infused-with-the-spiral':'Fluxo'};
  const titles={'retro-scope':['Variante','Modo do radar'],'shader-aperture-run':['Janelas','Parede musical','Percurso'],'embroidery-hoop':['Desenho','Espessura'],'milkdrop-tokamak-witchery':['Faixa de frequência','Convolução','Densidade dos riscos','Mistura de cores'],'milkdrop-thumb-drum':['Cor','Movimento dos rotores']};
  return {rows,effects,selected,choose,value,titles:titles[name],secondary:secondary[name]??'Visual',bench:name==='retro-scope',packed:true};
 }
 const variations=[
  {label:'Original',icon:'M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z', common:[1,1,1,0,1], shape:0},
  {label:'Calma',level:'calm',icon:'M2 9Q7 5 12 9T22 9M2 15Q7 11 12 15T22 15', common:[.35,.68,.72,-10,.5], shape:-.22},
  {label:'Viva',level:'vivid',icon:'M14 2 4 14H11L10 22 20 10H13Z', common:[1.2,1.1,1.35,20,1.65], shape:.22},
  {label:'Noturna',level:'night',icon:'M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z', common:[.45,.09,.75,-45,.45], shape:-.12},
  {label:'Prismática',icon:'M12 3 22 20H2Z M2 14 10 11 22 12 M10 11 22 16', common:[1,1,1.15,95,1.1], shape:.12, prismatic:true}
 ];
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

 const sharedFields=new Set(common.map(field=>field.name));
 function intensity(index){
  const level=variations[index]?.level;
  return level?clamp(stageLook.levels?.[level]??100,0,100)/100:1;
 }

 function refreshFilter(){
  if(!paletteFrame)presentedPalette=targetPalette();
  const look=active?.values;
  const variation=active?.variations[active.visibleStyle];
  const intro=showIntroColors(),color=visiblePalette();
  stage.toggleAttribute('data-prismatic',Boolean(variation?.prismatic&&!intro));
  const brightness=(Number($('visual-brightness').value)||1)*(look?.light??1);
  const filters=[];
  const night=variation?.level==='night'?intensity(active.visibleStyle):0;
  if(!night&&brightness!==1)filters.push('brightness('+brightness+')');
  // Keep the opening terrain's blue-to-red cue independent of saved color filters.
  if(!intro&&look&&look.saturation!==1)filters.push('saturate('+look.saturation+')');
  if(!intro&&look&&look.hue!==0)filters.push('hue-rotate('+look.hue+'deg)');
  if(!paletteFrame&&color==='gray')filters.push('grayscale(1)');
  else if(!paletteFrame&&color==='sepia')filters.push('sepia(1)');
  else if(paletteFrame||color==='custom'){
   const matrix=[];
   for(let row=0;row<3;row++)matrix.push(...presentedPalette.slice(row*3,row*3+3),0,0);
   colorMatrix.setAttribute('values',[...matrix,0,0,0,1,0].join(' '));
   filters.push('url("#stage-colorize")');
  }
  if(night)filters.push('contrast('+(1+.65*night)+')','brightness('+Math.min(1-.86*night,brightness)+')');
  stage.style.setProperty('--stage-filter',filters.join(' '));
 }

 function quickButton(label){
  const button=document.createElement('button');
  button.type='button';
  button.title=label;
  button.setAttribute('aria-label',label);
  const caption=document.createElement('span');
  caption.textContent=label;
  button.append(caption);
  return button;
 }

 function quickAction(button,preview,restore,click){
  function stop(){
   if(clearQuickPreview!==stop)return;
   clearQuickPreview=undefined;
   restore();
  }
  button.addEventListener('pointerenter',event=>{
   if(event.pointerType!=='mouse'||event.buttons)return;
   clearQuickPreview?.();
   clearQuickPreview=stop;
   preview();
  });
  button.addEventListener('pointerleave',stop);
  button.addEventListener('pointercancel',stop);
  button.onclick=()=>{
   click();
   clearQuickPreview?.();
  };
 }
 window.addEventListener('blur',()=>clearQuickPreview?.());

 function activate(look){
  clearQuickPreview?.();
  clearModelFrame();
  active=look;
  const color=stageLook;
  palette.value=color.palette??'original';
  if(!palette.value)palette.value='original';
  tint.value=color.tint??defaultTint;
  updateStage();
  renderControls(look);
 }

 const modelPicker=$('model-picker');
 function closeModels(restoreFocus=false){
  const open=modelPicker.querySelector('.model-summary[aria-expanded=true]');
  if(!open)return;
  clearQuickPreview?.();
  open.setAttribute('aria-expanded','false');
  if(restoreFocus)open.focus({preventScroll:true});
 }
 document.addEventListener('click',event=>{
  if(!modelPicker.contains(event.target))closeModels();
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeModels(true);
 });

 function renderControls(look){
  panel.replaceChildren();
  const choice=document.createElement('select'),row=document.createElement('label');
  row.className='field';
  row.append('Estilo',choice);
  look.variations.forEach(({label},index)=>choice.add(new Option(label,index)));
  choice.value=stageLook.style;
  const quick=$('quick-variation');
  const levelBar=$('style-level'),range=levelBar.querySelector('input'),percent=levelBar.querySelector('output');
  levelBar.hidden=true;
  function showLevel(open){
   const index=stageLook.style,style=look.variations[index];
   levelBar.hidden=!open||!style.level;
   for(const button of quick.children){
    if(button.hasAttribute('aria-controls'))button.setAttribute('aria-expanded',String(!levelBar.hidden&&button===quick.children[index]));
   }
   if(levelBar.hidden)return;
   levelBar.dataset.level=style.level;
   levelBar.querySelector('span').textContent=window.PutsI18n?.t(style.label)??style.label;
   range.value=Math.round(intensity(index)*100);
   paintLevel();
  }
  function paintLevel(){
   range.style.setProperty('--fill',range.value+'%');
   percent.value=range.value+'%';
   range.setAttribute('aria-valuetext',percent.value);
  }
  range.oninput=()=>{
   clearQuickPreview?.();
   const style=look.variations[stageLook.style];
   (stageLook.levels??={})[style.level]=range.valueAsNumber;
   look.introColors=false;
   look.load();
   paintLevel();
   syncFields();
  };
  range.onchange=()=>save(stageKey,stageLook);
  range.onkeydown=event=>{
   if(event.key==='Escape'){
    showLevel(false);
    quick.children[stageLook.style].focus({preventScroll:true});
   }
  };
  const focusedStyle=[...quick.children].indexOf(document.activeElement);
  quick.replaceChildren(...look.variations.map(({label,icon,prismatic,level},index)=>{
   const button=quickButton(label);
   if(level){
    button.setAttribute('aria-controls',levelBar.id);
    button.setAttribute('aria-expanded','false');
   }
   if(prismatic)button.dataset.prismatic='';
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');
   svg.setAttribute('aria-hidden','true');
   const path=document.createElementNS(svg.namespaceURI,'path');
   path.setAttribute('d',icon);
   svg.append(path);
   button.prepend(svg);
   quickAction(button,()=>previewStyle(index),()=>previewStyle(),()=>applyVariation(index));
   return button;
  }));
  if(focusedStyle>=0)quick.children[focusedStyle]?.focus({preventScroll:true});
  choice.onchange=()=>applyVariation(Number(choice.value));
  function previewStyle(index){
   look.previewStyle(index);
   updatePalette(true);
   refreshFilter();
  }
  function applyVariation(index){
   if(index===stageLook.style){
    previewStyle();
    showLevel(levelBar.hidden);
    return;
   }
   look.introColors=false;
   stageLook.style=index;
   save(stageKey,stageLook);
   look.previewStyle();
   look.persist();
   refreshVariation(true);
   updatePalette(true);
  }
  panel.append(row);
  const modelGroup=$('quick-model');
  const host=modelGroup.parentElement;
  host.hidden=!look.models.length;
  host.querySelector('.model-summary')?.remove();
  modelPicker.querySelectorAll('.model-extra').forEach(node=>node.remove());
  const options=look.options;
  const {rows,effects,selected,choose,bench}=options;
  const controlsById=[],summaries=[],scopedRows=[];
  let first=true,last=host;
  function addRow(title,ids,toggles,mode=0){
   const group=first?modelGroup:document.createElement('div');
   const row=first?host:document.createElement('div');
   if(!first){
    row.className='look-row model-extra';
    row.append(document.createElement('span'),group);
    last.after(row);last=row;
   }
   first=false;
   if(mode)scopedRows.push({row,mode});
   row.firstElementChild.textContent=title;
   group.className='model-options';
   group.id ||= 'model-options-'+summaries.length;
   const summary=document.createElement('button');
   summary.type='button';
   summary.className='model-summary';
   summary.setAttribute('aria-controls',group.id);
   summary.setAttribute('aria-expanded','false');
   const label=document.createElement('span'),value=document.createElement('strong');
   label.textContent=title;
   summary.append(label,value);
   group.before(summary);
   summary.onclick=()=>{
    const expand=summary.getAttribute('aria-expanded')==='false';
    closeModels();
    if(expand){
     summary.setAttribute('aria-expanded','true');
     group.scrollTop=0;
    }
   };
   summaries.push(()=>{
    const count=toggles?ids.filter(id=>options.value&bit(id)).length:0;
    value.textContent=toggles?String(count):look.models[selected(options.value,ids)];
    summary.classList.toggle('has-effects',count>0);
   });
   group.setAttribute('role','group');
   group.setAttribute('aria-label',title);
   group.replaceChildren(...ids.map(id=>{
    const button=quickButton(look.models[id]);
    button.className=toggles?'effect-switch':'variant-choice';
    const active=()=>toggles?Boolean(options.value&bit(id)):selected(options.value,ids)===id;
    const next=()=>{
     if(toggles)return options.value^bit(id);
     const value=choose(options.value,ids,id);
     return bench&&id!==1?value&~6:value;
    };
    button.onclick=()=>{
     options.value=next();
     if(options.packed)look.record.mods=options.value;
     else look.record.model=options.value;
     look.applyModel();
     look.persist();
     sync();
     if(!toggles)closeModels(true);
    };
    if(!toggles)quickAction(button,()=>look.previewModel(next()),()=>look.previewModel(),button.onclick);
    controlsById.push({button,active});
    return button;
   }));
  }
  function sync(){
   for(const update of summaries)update();
   for(const {row,mode} of scopedRows)row.hidden=!(options.value&mode);
   for(const {button,active} of controlsById)button.setAttribute('aria-pressed',active());
  }
  if(look.models.length){
   rows.forEach((ids,i)=>addRow(options.titles?.[i]??(i?options.secondary:'Variante'),ids,false,bench&&i?16:0));
   if(bench){
    addRow('Efeitos',effects.filter(id=>id<5),true,1);
    addRow('Efeitos do radar',effects.filter(id=>id>5),true,16);
   }else if(effects.length)addRow('Efeitos',effects,true);
   sync();
  }else modelGroup.replaceChildren();
  const controls=[];
  for(const field of look.fields){
   const label=document.createElement('label'),input=document.createElement(field.options?'select':'input');
   label.className='field';
   label.append(field.label??field.name);
   let output;
   if(field.options){
    field.options.forEach((name,index)=>input.add(new Option(name,index)));
   }else{
    output=document.createElement('output');
    Object.assign(input,{type:'range',min:field.min,max:field.max,step:field.step});
    label.append(output);
   }
   label.append(input);
   input.oninput=()=>{
    const store=sharedFields.has(field.name)?(stageLook.edits??={}):look.record.edits;
    const overrides=store[choice.value]??={};
    look.values[field.name]=overrides[field.name]=Number(input.value);
    if(output)output.value=input.value+(field.name==='growth'?'×':'');
    if(['hue','saturation'].includes(field.name))look.introColors=false;
    refreshFilter();
   };
   input.onchange=()=>{
    if(sharedFields.has(field.name))save(stageKey,stageLook);
    else look.persist();
   };
   controls.push({field,input,output});
   panel.append(label);
  }
  if(look.drawingReset){
   const restart=document.createElement('button');
   restart.type='button';restart.className='text-button';restart.textContent='Reiniciar desenho';
   restart.onclick=()=>{look.values.resetDrawing=(look.values.resetDrawing??0)+1;};
   panel.append(restart);
  }
  const reset=document.createElement('button');
  reset.type='button';reset.className='text-button';reset.textContent='Restaurar variação';
  reset.onclick=()=>{
   delete look.record.edits[choice.value];
   delete stageLook.edits?.[choice.value];
   delete stageLook.levels?.[look.variations[choice.value].level];
   save(stageKey,stageLook);
   look.load();
   look.persist();
   refreshVariation();
  };
  panel.append(reset);

  function refreshVariation(open=!levelBar.hidden){
   showLevel(open);
   choice.value=stageLook.style;
   for(const [index,button] of [...quick.children].entries()){
    button.setAttribute('aria-pressed',index===stageLook.style);
   }
   syncFields();
  }
  function syncFields(){
   for(const {field,input,output} of controls){
    input.value=look.values[field.name];
    if(output)output.value=input.value+(field.name==='growth'?'×':'');
   }
   refreshFilter();
  }
  refreshVariation();
 }

 function bind(key,shader,randomizeLook=false){
  const stored=saved[key]??{selected:0,edits:{}};
  const record=randomizeLook?structuredClone(stored):(saved[key]=stored);
  const milkdrop=key.startsWith('file:presets/milkdrop-')&&MilkDrop.looks[key.replace(/^file:presets\/milkdrop-/, '').replace(/\.js$/, '')];
  const [modelKey,...labels]=models[key]??(milkdrop?['model','Original',...milkdrop.labels]:[]);
  if(!labels[record.model])record.model=0;
  const uniformFields=(shader?.sliders??[]).map(field=>({...field,name:'uniform:'+field.name,label:field.name}));
  const fields=[...common,...(builtIn[key]??[]),...uniformFields];
  const values={};
  const choices=variations;
  const options=modelOptions(key,labels,record,randomizeLook,milkdrop);
  let renderedModel=options.value,modelPreview,stylePreview,mixedModel,mixElapsed=0;
  const mixSteps=[...options.rows.filter(row=>row.length>1),...options.effects.map(id=>[0,id])];
  const visibleStyle=()=>stylePreview??stageLook.style;
  const visibleModel=()=>modelPreview??mixedModel??options.value;
  function advanceMix(dt=0){
   if(!stageLook.mixing||modelPreview!==undefined||!mixSteps.length)return;
   mixElapsed+=Math.min(.1,dt);
   if(mixElapsed<5.5)return;
   mixElapsed=0;
   const current=visibleModel();
   const eligible=options.bench?mixSteps.filter(row=>options.value&16?row[1]>5:row.includes(5)||(row[1]<5?current&1:current&16)):mixSteps;
   const row=randomItem(eligible);
   const choices=row.map(id=>options.choose(current,row,id)).filter(value=>value!==current);
   if(choices.length)mixedModel=randomItem(choices);
  }
  function load(){
   const selected=visibleStyle();
   const variation=choices[selected]??choices[0];
   if(modelKey)values[modelKey]=renderedModel;
   const amount=intensity(selected);
   fields.forEach((field,index)=>{
    const baseline=variation.common[index]??variation.native?.[field.name]??(field.value+variation.shape*(field.max-field.min));
    const edits=sharedFields.has(field.name)?stageLook.edits:record.edits;
    const original=edits?.[0]?.[field.name]??field.value;
    // Manual field edits take precedence over the style mix.
    const value=edits?.[selected]?.[field.name]??(amount===1?baseline:original+(baseline-original)*amount);
    const steps=Math.round((value-field.min)/field.step);
    values[field.name]=clamp(Number((field.min+steps*field.step).toFixed(8)),field.min,field.max);
   });
  }
  load();
  const introColors=!randomizeLook&&stageLook.style===0&&(stageLook.palette??'original')==='original'&&key==='file:presets/terrain-history.js'&&document.documentElement.dataset.intro==='welcome';
  return {introColors,record,fields,values,models:labels,options,advanceMix,resetMix(){mixedModel=undefined;mixElapsed=0;},drawingReset:key==='file:presets/organic-mycelium.js',applyModel(){this.resetMix();this.previewModel();},variations:choices,load,
  get visibleStyle(){return visibleStyle();},
  get previewingStyle(){return stylePreview!==undefined;},
  previewStyle(index){stylePreview=index;load();},
  previewModel(index){
   modelPreview=index;
   if(reducedMotion.matches)this.commitModel();
  },
  modelChanged(){return !!modelKey&&renderedModel!==visibleModel();},
  commitModel(){values[modelKey]=renderedModel=visibleModel();},
  persist(){
   if(!randomizeLook)save(storageKey,saved);
  },updateShader(){
   for(const field of shader?.sliders??[]){
    const name='uniform:'+field.name;
    const tuned=visibleStyle()!==0||Object.hasOwn(record.edits[0]??{},name);
    shader.set(field,tuned?values[name]:field.value);
   }
  }};
 }

 const defaultTint=tint.value;
 palette.value=stageLook.palette||'original';
 if(!palette.value)palette.value='original';
 stageLook.tint=/^#[0-9a-f]{6}$/i.test(stageLook.tint)?stageLook.tint.toLowerCase():defaultTint;
 tint.value=stageLook.tint;
 if(stageLook.tempo)tempo.value=stageLook.tempo;
 const colors=$('quick-colors'),colorButton=$('stage-color-settings'),currentColor=$('stage-color-current');
 const picker=StageColorPicker(
  color=>{
   palette.value='custom';
   tint.value=color;
   tint.dispatchEvent(new Event('input',{bubbles:true}));
  },
  ()=>tint.dispatchEvent(new Event('change',{bubbles:true})),
  shuffleColors.flatMap(color=>color.tint?[color.tint]:[])
 );
 colorButton.onclick=()=>picker.open(colorButton,tint.value);
 for(const option of palette.options){
  const button=quickButton(option.textContent);
  button.dataset.palette=option.value;
  if(option.value==='custom'){
   button.setAttribute('aria-haspopup','dialog');
   button.setAttribute('aria-controls','stage-color-picker');
  }
  const apply=()=>{
   if(palette.value===option.value)return;
   palette.value=option.value;
   palette.dispatchEvent(new Event('input',{bubbles:true}));
   palette.dispatchEvent(new Event('change',{bubbles:true}));
  };
  quickAction(button,()=>{
   palettePreview=option.value;
   updatePalette(true);
  },()=>{
   if(palettePreview===undefined)return;
   palettePreview=undefined;
   updatePalette(true);
  },()=>{
   apply();
   if(option.value==='custom')picker.open(button,tint.value);
  });
  colors.append(button);
 }
 function updateStage(event){
  const colorInput=event?.target===palette||event?.target===tint;
  if(colorInput){
   palettePreview=undefined;
   if(active)active.introColors=false;
  }
  for(const button of colors.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.palette===palette.value);

  colors.style.setProperty('--swatch',tint.value);
  colorButton.style.setProperty('--picker-color',tint.value);
  currentColor.textContent=tint.value.toUpperCase();
  $('stage-tint-field').hidden=palette.value!=='custom';
  $('stage-tempo-value').value=Number(tempo.value).toFixed(2)+'×';
  if(colorInput||!event)updatePalette(colorInput);
 }
 for(const field of [palette,tint,tempo]){
  field.addEventListener('input',updateStage);
  field.addEventListener('change',()=>{
   if(field===tempo)stageLook.tempo=tempo.value;
   else Object.assign(stageLook,{palette:palette.value,tint:tint.value});
   save(stageKey,stageLook);
  });
 }
 updateStage();
 function requestModel(key,mods){
  const record=saved[key]??={model:0,edits:{}};
  record.mods=mods;
  save(storageKey,saved);
 }
 return {bind,activate,requestModel,refreshFilter,afterDraw,get reactivity(){return active?.values.reactivity??1;},get speed(){return Number(tempo.value)*(active?.values.motion??1);}};
})();
