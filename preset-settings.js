const PresetSettings=(()=>{
 const $=id=>document.getElementById(id);
 const panel=$('preset-parameters'),stage=$('stage'),palette=$('stage-palette'),tint=$('stage-tint'),tempo=$('stage-tempo');
 const storageKey='avs-preset-looks-v1',stageKey='avs-stage-look-v1';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const saved=read(storageKey,{});
 const stageLook=read(stageKey,{});
 for(const style of Object.values(stageLook.edits||{})){
  if(style?.tubeCamera===2){style.tubeCamera=1;style.tubeRoute=1}
 }
 const lighting=$('stage-lighting');
 lighting.value=['night','dark'].includes(stageLook.lighting)?stageLook.lighting:'normal';
 stage.dataset.lighting=lighting.value;
 lighting.addEventListener('change',()=>{
  stage.dataset.lighting=stageLook.lighting=lighting.value;
  save(stageKey,stageLook);
 });
 stageLook.style=[0,1,2,3,4].includes(stageLook.style)?stageLook.style:0;
 const randomItem=items=>items[Math.floor(Math.random()*items.length)];
 const shuffleColors=[
  {palette:'original'},{palette:'gray'},{palette:'sepia'},
  ...['#7ce9ff','#ffb770','#e9a3ff','#9ef0ac','#ff92b3'].map(tint=>({palette:'custom',tint}))
 ];
 let active;
 const quickHover=createStageHover(),clearQuickPreview=quickHover.clear;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const colorDuration=850,modelDuration=680,styleDuration=780;
 const ease=progress=>progress*progress*(3-2*progress);
 const mix=(from,to,weight)=>from+(to-from)*weight;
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
  if(color==='night'){
   const paper=paperLevel(active?.key,active?.values);
   const gain=paper?-1.12/paper:1.65;
   return [...paletteMatrices.gray.map(v=>v*gain),paper?1.12:-.09];
  }
  if(color!=='custom')return paletteMatrices[color]??paletteMatrices.original;
  const channels=[1,3,5].map(offset=>parseInt(tint.value.slice(offset,offset+2),16)/255);
  return channels.flatMap(value=>paletteMatrices.gray.slice(0,3).map(weight=>weight*value));
 }

 function updatePalette(animate){
  updateButtonTheme(visiblePalette());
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
   const weight=ease(progress);
   presentedPalette=Array.from({length:10},(_,i)=>mix(from[i]??0,target[i]??0,weight));
   paletteFrame=progress<1?requestAnimationFrame(tick):0;
   refreshFilter();
  }
  paletteFrame=requestAnimationFrame(tick);
 }

 function clearModelFrame(){
  modelFrame?.remove();
  modelFrame=null;
 }

 function compositeModel(target){
  if(!modelFrame)return;
  const ctx=target.getContext('2d'),style=getComputedStyle(modelFrame);
  const scale=style.transform==='none'?1:new DOMMatrixReadOnly(style.transform).a;
  ctx.save();
  ctx.globalAlpha=Number(style.opacity);
  ctx.drawImage(modelFrame,target.width*(1-scale)/2,target.height*(1-scale)/2,target.width*scale,target.height*scale);
  ctx.restore();
 }

 function afterDraw(canvas,direct){
  if(!active?.modelChanged())return;
  active.commitModel();
  refreshFilter();
  if(reducedMotion.matches||$('reduce-stage-motion')?.checked||!canvas.width||!canvas.height)return;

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
  compositeModel(snapshot);
  clearModelFrame();
  modelFrame=snapshot;
  stage.append(snapshot);
  const fade=snapshot.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.032)'}],
   {duration:modelDuration,easing:'cubic-bezier(.42,0,.32,1)',fill:'forwards'});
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
 const tubeChoice=(name,label,options,value=0)=>({name,label,options,min:0,max:options.length-1,step:1,value});
 const tubeFields=[
  tubeChoice('tubeCamera','Câmera',['Fixa','VFD Rithym']),
  tubeChoice('tubeRoute','VFD Rithym',['Variar','Manter componente']),
  slider('tubeMagnify','Ampliação da câmera',.7,2,.05,1),
  slider('tubeShot','Duração do plano (s)',4,22,1,8),
  tubeChoice('tubeInfo','Leitura',['Automática','FPS','Hora','Hora e data']),
  tubeChoice('tubeBars','Barras clássicas',['Barras','Linha','Espelhado']),
  tubeChoice('tubeProfile','Hardware',['Factory New','Well Preserved','Vintage','Loose Contact','Overdrive','Experimental'],1),
  tubeChoice('tubeCalm','Movimento e flashes',['Normal','Reduzidos']),
  tubeChoice('tubeColor','Paleta',['Original','Verde','Ciano','Âmbar','Vermelho','Semáforo','Pacífico','Cobre','Polar']),
  {...tubeChoice('tubeBoost','Brilho HDR intenso',['Não','Sim'],1),effectSwitch:true},
  {...tubeChoice('tubeAstigmatism','Astigmatismo',['Não','Sim']),effectSwitch:true},
  {...tubeChoice('tubeGlassBlur','Desfoque do vidro',['Não','Sim']),effectSwitch:true},
  tubeChoice('tubeZoom','Zoom',['100%','50%','25%']),
  tubeChoice('tubeSDR','HDR',['Ativar HDR','Usar SDR']),
  tubeChoice('tubeFace','Carcaça',['Original','Aço escovado','Madeira','Plástico','Acrílico','Metal pintado','Sem carcaça']),
  slider('tubeBacklight','Luz de fundo',0,1,.05,0),
  slider('tubeRim','Brilho da borda',0,1.5,.05,.55),
  slider('tubePower','Emissão',0,5,.1,2.5),
  slider('tubeExposure','Exposição',.15,2,.05,1),
  slider('tubeHDR','Pico HDR',1,8,.25,6),
  slider('tubeGain','Sensibilidade',.1,2.5,.05,1),
  slider('tubePersistence','Persistência',.25,4,.05,1),
  slider('tubeDetail','Grade e textura',0,1.5,.05,1),
  slider('tubeBloom','Dispersão da luz',0,2,.05,1),
  slider('tubeGlass','Reflexos',0,2,.05,1),
  slider('tubeTint','Vidro fumê',0,2,.05,.85),
  {...tubeChoice('tubeWorn','Display envelhecido',['Não','Sim']),effectSwitch:true},
  {...tubeChoice('tubeLoose','Mau contato',['Não','Sim']),effectSwitch:true},
  slider('tubeAge','Desgaste',0,2,.05,1),
  slider('tubeFault','Instabilidade',0,2,.05,1),
  slider('tubeVibration','Vibração',0,3,.05,1),
  slider('tubeFX','Efeitos artísticos',0,1,.05,1),
  slider('tubeBurst','Pulso de luz',0,1,.05,0),
  slider('tubeWave','Onda no vidro',0,1,.05,0)
 ];
 function moGraphFields(){
  return [
   slider('density','Densidade',.55,1.35,.05,1),
   slider('complexity','Complexidade',.4,1.8,.05,1),
   slider('propagation','Propagação',.55,2,.05,1),
   slider('symmetry','Simetria relativa',-3,6,1,0),
   slider('mass','Massa',.5,2.5,.05,1.25),
   slider('reach','Extensão dos ramos',.3,1.8,.05,1),
   slider('morph','Metamorfose',0,1.5,.05,1),
   slider('zoom','Zoom da câmera',.65,1.45,.05,1),
   slider('orbit','Movimento da câmera',0,1.5,.05,1)
  ];
 }
 const builtIn={
  'file:presets/relativistic-odyssey.js':[
   {...slider('opticalFilter','Filtro óptico',0,1,1,0),options:['Cinematics','Physical Realism']},
   {...slider('quality','Qualidade',0,4,1,2),options:['Low','Medium','High','Ultra','Cinematic']},
   slider('resolution','Resolução interna',.3,1,.05,1),
   slider('adaptive','Resolução dinâmica',0,1,1,1),
   slider('integration','Precisão das trajetórias',.6,2,.1,1),
   slider('samples','Amostras por espessura',2,16,1,6),
   slider('rocks','Destroços',0,2,.1,1),
   slider('dust','Partículas',0,2,.1,1),
   slider('detail','Turbulência',0,2,.1,1),
   slider('ring','Precisão do anel',.5,2,.1,1),
   slider('history','Acumulação temporal',0,.9,.05,.65),
   slider('bloom','Halo',0,2,.05,.8),
   slider('astigmatism','Astigmatismo',0,2,.05,1.25),
   slider('retention','Retenção de brilho',0,1,.05,.55),
   slider('blur','Rastro de movimento',0,2,.1,.6),
   slider('flight','Velocidade da câmera',.1,4,.1,1),
   slider('shake','Tremor nas batidas',0,2,.05,1),
   {...slider('vignette','Vinheta',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('visor','HUD',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('alertPulse','Alerta pulsante',0,1,1,1),options:['Não','Sim']},
   {...slider('gForce','Visão em aceleração',0,1,1,1),options:['Não','Sim']},
   {...slider('diskMusic','Distorção musical do disco',0,1,1,1),options:['Não','Sim']},
   {...slider('explosions','Explosões',0,1,1,1),options:['Não','Sim']},
   slider('spin','Rotação do buraco negro',-1,1,.05,0),
   slider('thickness','Espessura do disco',.4,2,.1,1),
   slider('heat','Temperatura',.5,1.6,.05,1),
   slider('echo','Ecos gravitacionais',0,3,.1,1),
   slider('syncEcho','Sincronizar ecos',0,1,1,1),
   slider('jets','Jatos polares',0,1,1,1),
   slider('grain','Grão',0,1,.05,.15)
  ],
  'file:presets/mograph.js':moGraphFields(),
  'file:presets/fractal-julia.js':[slider('delay','Atraso do giro (s)',0,2,.05,.8)],
  'file:presets/shader-arrays.js':[
   slider('copies','Cópias por camada',6,32,1,18),
   slider('delay','Atraso do giro (s)',0,2,.05,1.15),
   slider('twist','Torção',-2,2,.05,1)
  ],
  'file:presets/arrays.js':[
   slider('copies','Cópias',12,384,1,112),
   slider('delay','Atraso do giro (s)',0,2,.05,.8),
   slider('twist','Torção',-2,2,.05,1),
   slider('spacing','Distância entre peças',.5,1.5,.025,1),
   slider('pieceScale','Escala da peça',.4,1.6,.025,1),
   slider('thickness','Espessura do perfil',.35,2,.05,1)
  ],
  'file:presets/shader-storm.js':[
   slider('drift','Movimento da paisagem',0,3,.1,1),
   slider('growth','Velocidade da descarga',.65,2,.05,1),
   slider('sensitivity','Sensibilidade dos raios',.5,2,.05,1),
   slider('flash','Intensidade do clarão',0,1.5,.05,.85),
   {name:'rainLevel',label:'Nível de chuva',options:['Garoa','Chuva','Chuva forte','Tempestade'],min:0,max:3,step:1,value:1},
   slider('rain','Densidade da chuva',0,2,.05,1)
  ],
  'file:presets/analog-rhythm.js':[
   {...slider('shot','Enquadramento',0,8,1,0),options:['Automático','VU L','VU R','VFD','Osciloscópio','Gravador de rolos','Picos estéreo','Olho mágico','Monitor X/Y']},
   {...slider('transition','Transição',0,4,1,0),options:['Variada','Direta','Em arco','Aproximação','Desfoque rápido']},
   slider('activity','Atividade da câmera',0,2,.1,1),
   slider('duration','Duração dos planos (s)',4,25,1,8),
   slider('pan','Travessia (ms)',120,250,5,190),
   slider('blur','Borrão de movimento',0,1,.05,.65),
   slider('zoom','Ampliação',.85,1.65,.05,1),
   slider('macro','Variação de zoom',0,1.3,.05,1),
   slider('angles','Ângulos da câmera',0,1.2,.05,1),
   slider('orbit','Rotação durante o plano',0,1.5,.05,1),
   slider('panRange','Amplitude da panorâmica',0,1.5,.05,1),
   slider('parallax','Paralaxe',0,1.5,.05,1),
   slider('focus','Profundidade de campo',0,2,.1,1),
   slider('trail','Persistência (ms)',15,400,1,48),
   slider('bloom','Halo',0,2,.1,1),
   slider('wear','Imperfeições',0,2,.1,1),
   slider('gain','Sensibilidade',.1,3,.05,1),
   slider('still','Movimento reduzido',0,1,1,0)
  ],
  'file:presets/vfd.js':tubeFields,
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
  'file:presets/relativistic-odyssey.js':['model','Relativistic Odyssey','Event Horizon','Accretion Storm','Tidal Graveyard','Photon Echoes','Ergosphere','Colossal','Juno · Órbita polar','Rasante no horizonte'],
  'file:presets/mograph.js':['model','Recursive Array','Contrafase','Metal','Fosco','Vidro','Monocromático',
   'Cubic Ocean','Helical Machine','Radial Bloom','Kinetic Lattice','Infinite Corridor','Morphing Swarm','Mechanical Mandala',
   'Dupla ramificação','Estrutura simples','Galeria','Fundo liso','Torção orbital','Espelhamento axial','Pendulum Choir'],
  'file:presets/science-chladni.frag':['model','Placa plana','Rosácea','Cúpula','Linhas de nível','Poeira em órbita','Iridescência'],
  'file:presets/science-duet.frag':['model','Dueto','Câmara de espelhos','Vórtice','Frentes de pressão','Prisma','Órbitas luminosas'],
  'file:presets/science-cochlea.frag':['model','Espiral','Náutilo','Dália','Fios de seda','Pérolas','Eco invertido'],
  'file:presets/science-cochlea-3d.js':['model','Terreno espiral','Anfiteatro','Flor de cristal','Escadaria helicoidal','Arestas de néon','Gelo e fogo','Vista aérea','Câmera fixa','Aurora polar'],
  'file:presets/zen-harmonics.frag':['model','Original','Banho de cor','Ondas cruzadas','Anéis','Ondas espelhadas','Seda diagonal','Anéis de interferência',null,null,'Vinheta'],
  'file:presets/zen-string-spiral.frag':['model','Arcos de tinta','Papel noturno','Linhas e curvas',null,null,'Tinta de 1 bit','Retícula de pontos','Hachura diagonal','Grão de tinta','Fio único','Curvas sobrepostas','Mosaico à mão','Pincel seco','Rabiscos','Quadros em espiral','Cabos em perspectiva','Espiral de fios','Linhas dançantes','Apagar aos poucos','Esfumar o fundo','Espessura por frequência','Carvão granulado','Hachura cruzada'],
  // Reserve the retired weather IDs so saved looks keep their other flags.
  'file:presets/wireframe-peaks.js':['model','Original',null,null,'Câmera fixa','Desativar brilho','Terreno fixo','Malha de arame','Synthwave','Ocultar caixas','Balanço musical','Baixa','Rente ao chão'],
  'file:presets/wireframe-orbital.js':['model','Esfera','Octaedro','Cubo arredondado','Toroide','Cubo','Tetraedro','Icosaedro','Dodecaedro','Fita de Möbius','Pulso conjunto','Concêntrica','Radial','Completa','Oculto','Grade interna','Destacar vértices','Destacar arestas','Persistência visual','Astigmatismo','Aberração cromática','Brilho difuso','Ocultar malha','Só expandir','Só afundar'],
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
  'file:presets/vfd.js':['model','Observatório','Matriz','Monitor','Fita','Catedral','Fase','Horizonte','Iso','Órbita','Aquário','Campo','Túnel','Relevo','Pontos','Proto 07','Torre','VU Studio','VU Nocturne','Torre 10','Dome 99','Fan 78','Dual 88','Silver 80','Mirror 95','Mini 5','RX 90','UX 46','Quartz 50','DSP 90','Prism 70','DIN 80','Red X','Blue 14','Scope 76','Trilogy 19'],
  'file:presets/kaleido-silk.js':['silkMode','Original','9×','5×','12×','Simetria fluida'],
  'file:presets/embroidery-hoop.js':['stitchMode','Original','Costura de picos','Rosa bordada','Jardim bordado','Rosácea bordada','Linha arco-íris','Contorno contrastante','Linha grossa','Linha fina'],
  'file:presets/guitar-resonance.js':['model','Original','Câmera lenta','Aliasing estroboscópico','Amplitude alta'],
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
  'file:presets/mandelbrot-dive.js':['model','Original','Labirinto','Colossal'],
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
  'file:presets/shader-arrays.js':['model','Íris','Giro musical','Impacto','Profundidade','Cor','Contrarrotação'],
  'file:presets/arrays.js':['model','Coroa torcida','Espiral','Nó de trevo','Túnel infinito','Onda','Rosácea','Dupla hélice','Triângulo','Hexágono','Círculo','Metal escovado','Porcelana','Neon','Câmera fixa','Contrarrotação','Giro musical','Impacto','Profundidade','Cor'],
  'file:presets/fractal-julia.js':['model','Julia','Contornos','Bungee Jump','Mandelbrot','Estrela · Pentaflake','Neve · Koch','Árvore binária','Hilbert','Dragão de Heighway','Curva de Lévy','Gosper','Fórmula','Cor','Profundidade','Sem áudio','Giro musical','Impacto','Distância','Torção','Orientação','Variação'],
  'file:presets/infinity-ribbon.js':['model','Original','Rosácea','Trança'],
  'file:presets/ink-mandala.js':['model','Original','Gravura','Dois giros','Flor de lótus','Estrela de oito pontas','Rosácea de doze eixos',null,'Filigrana','Pulso radial','Pétalas alternadas'],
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
  'file:presets/retro-scope.js':['model','Original','Bancada analógica','Dois canais','Janela longa','Monitor de fase','Radar Beep','Anéis por oitava','Mapa de ataques','Persistência longa','Anéis de impacto','Sem bipes','Preencher tela','Radar inteiro','Destacar picos','Cores por frequência','Só graves','Pulso da câmera','Ocultar alvos','Pulso da tela'],
  'file:presets/shader-warp-stars.js':['model','Original','Rastros curtos','Rastros longos','Campo estelar','Rastros transversais']
 };
 // Each row is exclusive. Remaining nonzero IDs are independent switches.
 // Preserve label indices so old single-choice looks can be restored.
 const layouts={
  'mograph':[[6,7,8,9,10,11,12,19],[13,14],[2,3,4],[15,16]],
  'science-chladni':[[1,2]], 'science-duet':[[1,2]], 'science-cochlea':[[1,2]],
  'science-cochlea-3d':[[1,2,3]],
  'zen-harmonics':[[1,2,3,4,5,6]], 'zen-string-spiral':[[10,11,12,13,14,15,16,17,1,2,9],[5,6,7,8]],
  'shader-storm':[[1,2,3,4]],
  'shader-nebular-afterglow':[[1,2]], 'shader-fractal-halo':[[1,2]],
  'visual':[], 'avs-dot-plane':[[2,3]], 'avs-roto-feedback':[[1,2]],
  'avs-scope-star':[], 'avs-bass-spin':[[1,2]], 'doom-fire':[],
  'retro-vortex':[], 'spectral-stereo':[], 'spectral-weave-lateral':[],
  'wireframe-orbital':[[1,2,3,4,5,6,7,8],[10,11,12,21],[13,14],[22,23]], 'wireframe-peaks':[[5],[3,9],[10,11]], 'terrain-history':[], 'kaleido-pintura':[[3,4,5]], 'kaleido-liquid':[[1,2]], 'perlin-current':[[1,2]],
  'shader-bulb-atlas':[[3,4]], 'shader-chromatic-tide':[],
  'shader-club-fog':[], 'shader-electric-estuary':[],
  'shader-fire':[[1,2],[3,4]], 'shader-laser':[[1,2]],
  'mandelbrot-dive':[[1,2]],
  'shader-luminous-corridor':[], 'shader-menger':[[1,2],[3,4]],
  'shader-nebula-drift':[], 'shader-nebula-mandala':[[3,4]],
  'shader-octogram':[], 'shader-opal':[],
  'shader-phosphor-current':[[2,3,4]], 'shader-space-grid':[[3,4]],
  'shader-space-planes':[[1,2],[4,5]], 'shader-space-ring':[],
  'kaleido-glass':[], 'polar-loom':[[2,3,4]], 'polar-rose':[],
  'color-additive':[], 'hyperdrive':[], 'shader-arrays':[], 'arrays':[[1,2,3,4,5,6],[7,8,9],[10,11,12]], 'fractal-julia':[[3,4,5,6,7,8,9,10]],
  'ink-mandala':[[3,4,5]], 'retro-spectrum':[[3,4],[6,7]], 'scope-bench':[], 'spectral-weave':[[3,4,5]], 'spectral-wow':[],
  'milkdrop-infused-with-the-spiral':[[1,5,6,7],[3,4]],
  'milkdrop-thumb-drum':[[1,2],[4,5,6]], 'milkdrop-tokamak-witchery':[[1,2,3],[4,5],[6,7],[8,9]],
  'milkdrop-ghost-city':[[1,2]], 'negroni-amber':[[2,5,6]], 'wine-velvet':[],
  'organic-mycelium':[[2,3,4]], 'psychedelic-tunnel':[], 'psychedelic-liquid':[],
  'retro-scope':[[1,4,5],[6,7],[11,12]], 'shader-warp-stars':[[1,2,3]],
  'guitar-resonance':[[1,2]], 'handdrawn-garden':[[1]], 'embroidery-hoop':[[1,2,3,4],[7,8]],
  'shader-aperture-run':[[1,2,3,4],[9,10,11],[12]]
 };
 const bit=id=>id?1<<(id-1):0;
 function modelDefinition(key){
  const milkdrop=key.startsWith('file:presets/milkdrop-')&&MilkDrop.looks[key.replace(/^file:presets\/milkdrop-/, '').replace(/\.js$/, '')];
  const [modelKey,...labels]=models[key]??(milkdrop?['model','Original',...milkdrop.labels]:[]);
  return {modelKey,labels,milkdrop};
 }
 function restoreModel(key,labels,record){
  // Soft graphite and angular strokes are the two ends of one gesture.
  // Restore old links and saved drawings without touching the paper effects.
  if(key==='file:presets/zen-string-spiral.frag'){
   if(record.model===3||record.model===4)record.model=2;
   if(record.mods&12)record.mods=(record.mods&~12)|2;
  }
  if(!labels[record.model])record.model=0;
 }
 function modelOptions(key,labels,record,shuffle,look){
  const name=key.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,'');
  const groups=look?.rows??layouts[name];
  const ids=labels.map((label,i)=>label ? i : 0).filter(Boolean);
  const effects=groups?ids.filter(id=>!groups.some(row=>row.includes(id))):[];
  const rows=(groups??[ids]).map(row=>[0,...row]);
  const mask=row=>row.reduce((bits,id)=>bits|bit(id),0);
  const selected=(value,row)=>groups?row.find(id=>value&bit(id))??0:value;
  const choose=(value,row,id)=>groups?(value&~mask(row))|bit(id):id;
  if(!groups)return {rows,effects,selected,choose,value:shuffle?randomItem(rows[0]):record.model};
  // Old storm looks combined the sky with weather. Restore the whole scene.
  let initial=(ids.includes(record.model) ? bit(record.model) : 0)||(look?.defaults??0);
  if(name==='shader-aperture-run')initial|=240;
  if(name==='milkdrop-tokamak-witchery'&&record.modelSchema!==2){delete record.mods;record.modelSchema=2;}
  if(name==='shader-storm'){
   const rain=bit(5),bolt=bit(6),flash=bit(7),storm=rain|bolt|flash;
   initial=[storm,rain,bolt|flash,flash,0,bit(1)|bolt|flash,bit(2)|bolt|flash,
    bit(3)|bolt|flash,bit(4)|bolt|flash,storm|bit(8)|bit(9)][record.model]??storm;
  }
  // The old switch disabled screen pulse. Keep saved opt-outs off.
  if(name==='retro-scope'&&!record.screenPulseOptIn){
   if(Number.isInteger(record.mods))record.mods&=~131072;
   record.screenPulseOptIn=true;
  }
  let value=Number.isInteger(record.mods)?record.mods&mask(ids):initial;
  for(const row of rows)value=choose(value,row,shuffle?randomItem(row):selected(value,row));
  if(shuffle)for(const id of effects)value=choose(value,[id],Math.random()<.35?id:0);
  // The two scope switches belong to the analog bench.
  if(name==='retro-scope'&&(value&6)&&!(value&24))value|=1;
  const secondary={'zen-string-spiral':'Dithering','shader-fire':'Chama','shader-space-planes':'Fundo','milkdrop-infused-with-the-spiral':'Fluxo'};
  const titles={'arrays':['Trajetória','Peça','Material'],'fractal-julia':['Geometria','Resposta à música'],'wireframe-orbital':['Geometria','Malha','Núcleo','Deformação'],'wireframe-peaks':['Terreno','Câmera','Altura'],'retro-scope':['Variante','Modo do radar','Enquadramento'],'shader-aperture-run':['Janelas','Parede musical','Percurso'],'embroidery-hoop':['Desenho','Espessura'],'milkdrop-tokamak-witchery':['Faixa de frequência','Convolução','Densidade dos riscos','Mistura de cores'],'milkdrop-thumb-drum':['Cor','Movimento dos rotores']};
  // Legacy fractal links encode all channels as zero and silence as bit 13.
  // Arrays instead store opt-outs so old links keep their musical response.
  const channels=1024|2048|4096|16384|32768|65536|131072|262144;
  function enabled(v,id){
   if((name==='arrays'&&id>=15)||(name==='shader-arrays'&&id<=4))return !(v&bit(id));
   if(name==='fractal-julia'&&id>=11&&id<=19)return Boolean(((v&(channels|8192))||channels)&bit(id));
   return Boolean(v&bit(id));
  }
  function toggle(v,id){
   if(name!=='fractal-julia'||id<11||id>19)return v^bit(id);
   const base=v&~(channels|8192);
   if(id===14)return base|((v&8192)?0:8192);
   const next=((v&(channels|8192)?v:channels)&channels)^bit(id);
   return base|(next===channels?0:next||8192);
  }
  if(name==='fractal-julia'&&value&8192)value&=~channels;
  return {enabled,toggle,rows,effects,selected,choose,value,titles:name==='mograph'?['Geometria','Camadas','Material','Cenário']:titles[name],secondary:secondary[name]??'Visual',bench:name==='retro-scope',packed:true};
 }
 const variations=[
  {label:'Original',icon:'M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z', common:[1,1,1,0,1], shape:0},
  {label:'Calma',level:'calm',icon:'M2 9Q7 5 12 9T22 9M2 15Q7 11 12 15T22 15', common:[.35,.68,.72,-10,.5], shape:-.22},
  {label:'Viva',level:'vivid',icon:'M14 2 4 14H11L10 22 20 10H13Z', common:[1.2,1.1,1.35,20,1.65], shape:.22},
  {label:'Noturna',level:'night',icon:'M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z', common:[.45,.09,.75,-45,.45], shape:-.12},
  {label:'Prismática',icon:'M12 3 22 20H2Z M2 14 10 11 22 12 M10 11 22 16', common:[1,1,1.15,95,1.1], shape:.12, prismatic:true}
 ];
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

 const sharedFields=new Set([...common,...tubeFields].map(field=>field.name));
 function intensity(index){
  const level=variations[index]?.level;
  return level?clamp(stageLook.levels?.[level]??100,0,100)/100:1;
 }

 let buttonTheme;
 function updateButtonTheme(color){
  const theme=color==='custom'?tint.value:color==='sepia'?'#bc8850':color==='gray'?'#999':null;
  if(theme!==buttonTheme){
   buttonTheme=theme;
   document.body.style.setProperty('--stage-button-theme',theme);
  }
 }
 // Luminance of the unlit paper. Other presets use a dark stage.
 function paperLevel(key,values){
  switch(key){
   case 'file:presets/zen-string-spiral.frag':{
    // Match the drawing branches in zen-string-spiral.frag.
    const model=values.model&131071;
    if(!(model&~240)||(model&97792))return .80;
    if(model&270)return .74;
    return model&1?0:.68;
   }
   case 'file:presets/perlin-current.js':return values.darkPaper||(values.model&1)?0:.63;
   case 'file:presets/handdrawn-garden.js':
   case 'file:presets/handdrawn-rhythm.js':return .56;
   case 'file:presets/embroidery-bloom.js':
   case 'file:presets/embroidery-hoop.js':return .83;
   case 'file:presets/waiting-room.js':return .89;
   default:return 0;
  }
 }
 function refreshFilter(){
  if(!paletteFrame)presentedPalette=targetPalette();
  const look=active?.values;
  const variation=active?.variations[active.visibleStyle];
  const intro=showIntroColors(),color=visiblePalette();
  updateButtonTheme(color);
  stage.toggleAttribute('data-prismatic',Boolean(variation?.prismatic&&!intro));
  const brightness=(Number($('visual-brightness').value)||1)*(look?.light??1);
  const filters=[];
  const {night=0,nightMix=0,prismOffset=0}=active??{};
  const light=mix(brightness,1,nightMix);
  // Normalize the paper before brightness or hue can clip the ink.
  const prism=variation?.prismatic&&!intro;
  const paper=paperLevel(active?.key,look);
  stage.toggleAttribute('data-night-paper',color==='night'&&!!paper);
  const pale=prism&&color!=='night'&&paper;
  if(pale)filters.push('invert(1)');
  if(light!==1&&color!=='night')filters.push('brightness('+light+')');
  // Keep the opening terrain's blue-to-red cue independent of saved color filters.
  if(!intro&&look&&look.saturation!==1)filters.push('saturate('+look.saturation+')');
  if(!intro&&look&&look.hue!==0)filters.push('hue-rotate('+look.hue+'deg)');
  if(!paletteFrame&&color==='gray')filters.push('grayscale(1)');
  else if(!paletteFrame&&color==='sepia')filters.push('sepia(1)');
  else if(paletteFrame||color==='custom'||color==='night'){
   const matrix=[];
   for(let row=0;row<3;row++)matrix.push(...presentedPalette.slice(row*3,row*3+3),0,presentedPalette[9]??0);
   colorMatrix.setAttribute('values',[...matrix,0,0,0,1,0].join(' '));
   filters.push('url("#stage-colorize")');
  }
  if(color==='night'&&light!==1)filters.push('brightness('+light+')');
  // Give neutral strokes chroma for the animated hue rotation.
  if(prism)filters.push('brightness(.76)','sepia(.72)','saturate(4)');
  if(pale)filters.push('invert(1)');
  if(nightMix)filters.push('contrast('+(1+.65*night)+')','brightness('+mix(1,Math.min(1-.86*night,brightness),nightMix)+')');
  if(prismOffset)filters.push('hue-rotate('+prismOffset+'deg)');
  stage.style.setProperty('--stage-filter',filters.join(' '));
 }

 // Use source labels before localization so every preset shares the same symbols.
 const modelIcons=new Map();
 function symbol(names,path,motion='tilt'){
  for(const name of names.split('|'))modelIcons.set(name,{path,motion});
 }
 const ring='M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20Z';
 const cube='M12 2 21 7V17L12 22 3 17V7Z M3 7 12 12 21 7M12 12V22';
 const grid='M3 3H21V21H3Z M9 3V21M15 3V21M3 9H21M3 15H21';
 const pulse='M2 12H6L9 4 13 20 16 9 18 12H22';
 // Keep the fractal glyphs local to this picker, even for shared captions.
 const fractalGlyphs=[
  'M2 13C3 3 15 2 14 9S4 15 7 10M22 11C21 21 9 22 10 15S20 9 17 14',
  ring+' M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12Z',
  'M3 4H21M12 4V8L9 10 15 13 9 16 12 18V22',
  'M9 12C4 2 22 1 21 12S4 22 9 12M9 12A3 3 0 1 1 3 12A3 3 0 1 1 9 12',
  'M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z M9 8 15 8 17 14 12 18 7 14Z',
  'M12 2V22M3 7 21 17M3 17 21 7M9 4 12 7 15 4M9 20 12 17 15 20M3 11 7 9 6 5M18 19 17 15 21 13M3 13 7 15 6 19M18 5 17 9 21 11',
  'M12 22V14L6 8V3M6 8H2M12 14 18 8V3M18 8H22M12 14V6L9 3M12 6 15 3',
  'M3 21V15H9V21H15V15H21V21M3 15V9H9V3H3M21 15V9H15V3H21M9 3H15',
  'M3 18H9V12H3V6H9V12H15V6H21V12H15V18H21',
  'M3 8H7V4H12V9H17V4H21V15H16V20H8V15H3Z',
  'M12 2 21 7V17L12 22 3 17V7Z M3 7 12 12 21 7M12 12V22M7 5 16 10V20',
  'M19 3H15L9 21H5M6 10H17M15 15 21 21M21 15 15 21',
  'M12 2C9 7 5 11 5 15A7 7 0 0 0 19 15C19 11 15 7 12 2ZM9 15Q9 18 12 18',
  'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
  'M3 9H7L12 4V20L7 15H3ZM16 9 22 15M22 9 16 15',
  'M20 9A9 9 0 1 0 20 16M20 3V9H14M14 8V15A2 2 0 1 1 12 13',
  pulse,
  'M3 5V19M21 5V19M6 12H18M9 9 6 12 9 15M15 9 18 12 15 15',
  'M4 3C4 10 20 14 20 21M20 3C20 10 4 14 4 21M6 7H18M6 17H18',
  ring+' M17 6 14 14 7 18 10 10Z',
  'M12 2 22 12 12 22 2 12ZM12 2V22M2 12H22M7 7 17 17'
 ];
 fractalGlyphs.forEach((path,id)=>symbol('Fractal:'+id,path));
 const gardenChoices={
  Cenario:['Cenário','Use a composição fixa ou sorteie um jardim.'],
  Estacao:['Estação','Escolha entre a copa cheia e os galhos sem folhas.'],
  Arvores:['Árvores','Escolha uma árvore na ilha ou um bosque ao fundo.'],
  Ceu:['Céu','Muda a luz e a paleta do lago com o horário e o clima escolhidos.'],
  Agua:['Água','Escolhe como a água se move e reflete a paisagem. Chuva acrescenta marcas de gotas.'],
  Ondulacoes:['Ondulações','Controla até onde as ondas da margem avançam e quanto elas agitam o reflexo.'],
  Pintura:['Pintura','Troca a técnica da ilustração, da transparência da aguada ao contraste do sumi-e.'],
  Detalhe:['Detalhe','Ajusta a quantidade de galhos, folhas e traços finos. Essencial é mais leve para renderizar.'],
  Filtro:['Filtro','Altera as cores e a textura da imagem, como numa impressão em índigo ou xilogravura.'],
  Vento:['Vento','Muda a força da brisa nos galhos finos e o movimento das folhas e pétalas que caem.']
 };
 const gardenOptionHints={
  'Fixo':'Usa a composição original, com uma árvore sobre a ilha e a lanterna na outra margem.',
  'Dinâmico':'Sorteia a paisagem, os troncos, os galhos e a densidade da copa ao entrar neste modo.',
  'Árvore solitária':'A névoa cobre o bosque e deixa a árvore da ilha em destaque.',
  'Bosque':'Mantém as árvores do fundo visíveis entre as montanhas.',
  'Poente':'O sol alaranjado ilumina o lago com tons quentes.',
  'Alvorada':'O sol nasce perto da linha das montanhas.',
  'Lua':'Troca o sol pela lua e banha o jardim em azul.',
  'Encoberto':'Nuvens espalham a luz pelo céu.',
  'Poente rubro':'Intensifica os tons vermelhos do céu e do reflexo.',
  'Correnteza':'O movimento da água arrasta a tinta do reflexo.',
  'Chuva':'Gotas formam círculos que se espalham pelo lago.',
  'Espelho com brisa':'Pequenas ondas aparecem bem perto da margem.',
  'Margens vivas':'As ondas avançam da margem até o meio do lago.',
  'Aguada':'Mantém as camadas de cor translúcidas e a textura suave do papel.',
  'Papel molhado':'Suaviza a granulação e espalha a tinta nas bordas.',
  'Essencial':'Desenha menos ramos e folhas para aliviar a carga gráfica.',
  'Médio':'Acrescenta folhas e flores aos galhos principais.',
  'Completo':'Inclui os ramos mais finos e as árvores distantes.',
  'Sem filtro':'Mantém as cores originais da pintura.',
  'Índigo':'Tinge as sombras de azul profundo e preserva os vermelhos.',
  'Outono':'Traz tons de cobre e âmbar para a folhagem.',
  'Luz difusa':'Espalha um brilho suave em torno do sol ou da lua.',
  'Papel antigo':'Aquece a pintura com sépia, fibras e manchas de papel.',
  'Brisa musical':'O balanço dos ramos finos acompanha a intensidade da música.',
  'Vento de outono':'Uma brisa constante leva as folhas mais longe.',
  'Quase calmo':'Reduz o balanço dos ramos e a distância percorrida pelas folhas.',
  'Noite estrelada':'Escurece o céu e deixa os reflexos em tons de azul.',
  'Espelho':'Deixa o lago mais calmo e destaca o reflexo da paisagem.',
  'Água batida':'Espalha ondas mais largas e irregulares pelo lago.',
  'Sumi-e':'Transforma a pintura em tinta monocromática com contraste marcado.',
  'Pincel seco':'Deixa os traços granulados e realça as fibras do papel.',
  'Xilogravura':'Agrupa os tons em faixas e acrescenta textura de impressão.',
  'Rajadas fortes':'Enverga mais os ramos finos e leva as folhas mais longe.'
 };
 symbol('Jardim: Cenário|Jardim: Fixo','M2 19 8 8l4 6 3-10 7 15ZM6 12l2 2 2-2m3-3 2 2 2-2');
 symbol('Jardim: Céu|Poente|Alvorada|Poente rubro','M3 17h18M5 21h14m-12-4a5 5 0 0 1 10 0M12 4v3M4 8l2 2m14-2-2 2');
 symbol('Jardim: Água|Correnteza','M2 7q2.5-4 5 0t5 0t5 0t5 0M2 12q2.5-4 5 0t5 0t5 0t5 0M2 17q2.5-4 5 0t5 0t5 0t5 0');
 symbol('Jardim: Ondulações|Margens vivas|Água batida|Espelho com brisa','M12 3C9 7 8 9 8 11a4 4 0 0 0 8 0c0-2-1-4-4-8ZM5 13c-5 3-2 8 7 8s12-5 7-8');
 symbol('Jardim: Pintura|Aguada|Sumi-e|Pincel seco','M8 15 18 3q2-2 3 0 1 1-1 3L10 17ZM9 17c-3-2-6 0-5 3H2c3 3 8 1 7-3Z');
 symbol('Jardim: Detalhe','M3 4h18v16H3ZM7 8h10M7 12h10M7 16h6');
 symbol('Jardim: Filtro','M3 21 16 8l-3-3L1 17ZM10 8l3 3M19 2v6m-3-3h6m-4 7v8m-4-4h8M5 2v4M3 4h4');
 symbol('Jardim: Árvores|Jardim: Bosque','M12 2 6 15h12ZM12 15v6M6 6 1 17h5m-2 0v3M18 6l5 11h-5m2 0v3');
 symbol('Jardim: Dinâmico|Jardim: Variável','M2 6h4c6 0 6 12 12 12h4m-4-4 4 4-4 4M2 18h4q3 0 4-3m4-6q1-3 4-3h4m-4-4 4 4-4 4');
 symbol('Jardim: Espelho com brisa','M2 12q5-4 10 0t10 0');
 symbol('Jardim: Margens vivas','M2 9q5-5 10 0t10 0M2 16q5-5 10 0t10 0');
 symbol('Jardim: Água batida','M2 6l4-3 6 5 6-5 4 3M2 12l4-3 6 5 6-5 4 3M2 18l4-3 6 5 6-5 4 3');
 symbol('Jardim: Papel molhado','M3 3h13v5M3 3v18h10M17 9q-9 12 0 12t0-12Z');
 symbol('Jardim: Sumi-e','M19 5C9-3-2 12 6 19c7 6 18-2 14-10 1 9-10 12-13 5S14 2 19 5Z');
 symbol('Jardim: Pincel seco','M3 16 18 3M4 20 21 5M10 19l10-9M2 12l6-5M15 19l5-4');
 const trunk='M12 22V4m0 11L5 8m7 4 7-7';
 const forks='M8 11H3m5 0V5m8 3h5m-5 0V3M12 18l7-5';
 symbol('Jardim: Essencial',trunk);
 symbol('Jardim: Médio',trunk+forks);
 symbol('Jardim: Completo',trunk+forks+'M5 11 2 7m6 0L5 3m7 5 3-5m2 5 5 3m-6 4v-4m0 4h6M12 19 4 15H2m5 1v-3');
 symbol('Jardim: Quase calmo','M3 13h14a3 3 0 1 0-3-3');
 symbol('Jardim: Brisa musical','M2 8h8M2 12h6M2 16h4M13 17V6l8-2v11M13 17a3 2 0 1 1-6 0 3 2 0 1 1 6 0M21 15a3 2 0 1 1-6 0 3 2 0 1 1 6 0');
 symbol('Jardim: Vento de outono','M2 7h8M1 11h7M2 15h4M8 21 18 10M10 18Q6 8 22 5q-1 15-12 13Z');
 symbol('Jardim: Rajadas fortes','M2 5h12l-3-3m3 3-3 3M1 12h21l-4-4m4 4-4 4M3 19h12l-3-3m3 3-3 3');
 const gardenPalettes=new Map([
  ['Sem filtro',['#efe2c2','#eb895e','#8f9980','#335750']],
  ['Índigo',['#cde8f4','#ec8064','#628eb7','#132e67']],
  ['Outono',['#ffe6ac','#e76725','#cf7936','#763723']],
  ['Xilogravura',['#fff2cf','#ba3928','#24383b','#091919']],
  ['Luz difusa',['#fff4ce','#ffffff','#d8c49b','#869289']],
  ['Papel antigo',['#e3bd80','#b88152','#a07547','#62412a']],
  ['Poente',['#ffce96','#ed753b','#b88667','#563e49']],
  ['Alvorada',['#fbd9df','#fff9ba','#ac96b1','#685879']],
  ['Poente rubro',['#f07b61','#ffdc86','#b83534','#531d35']]
 ]);
 function gardenPainting(name){
  const [sky,sun,ridge,bank]=gardenPalettes.get(name);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 30 22');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','garden-painting');
  svg.innerHTML=`<rect width="30" height="22" rx="4" fill="${sky}"/>
   <circle cx="9" cy="${name==='Alvorada'?11:7}" r="4.5" fill="${sun}"/>
   <path d="M0 16L8 11 13 13 23 5 30 12V17H0Z" fill="${ridge}"/>
   <path d="M0 12Q8 12 13 16L20 13 24 14 30 10V17H0ZM3 19H15V20H3ZM18 18H28V19H18Z" fill="${bank}"/>`;
  return svg;
 }
 symbol('Lua','M21 16A9 9 0 0 1 8 3a9 9 0 1 0 13 13Z');
 symbol('Noite estrelada','M5 2v8m-4-4h8m8 3v12m-6-6h12');
 symbol('Árvore solitária|Bosque','M12 22v-7m-1 2C1 20 2 9 7 9a5 5 0 0 1 10-1c6 0 7 11-6 9Z');
 symbol('Névoa em ciclos|Encoberto','M4 12a3 3 0 0 1 0-6 5 5 0 0 1 10-1 4 4 0 1 1 3 7ZM3 16h18M6 20h12');
 symbol('Espelho','M3 12h18M6 8l4-4 4 4M6 16l4 4 4-4');
 symbol('Esfera|Projeção esférica',ring+' M12 2C6 6 6 18 12 22C18 18 18 6 12 2M2 12Q12 18 22 12M3 8Q12 12 21 8');
 symbol('Octaedro','M12 2 22 12 12 22 2 12Z M2 12 10 15 22 12M12 2 10 15 12 22');
 symbol('Cubo arredondado','M8 4Q12 2 16 4L19 6Q21 7 21 10V15Q21 18 18 19L15 21Q12 22 9 21L5 19Q3 18 3 15V10Q3 7 5 6Z M4 7Q12 13 20 7M12 10V21');
 symbol('Toroide','M2 13C2 4 22 1 22 11V14C22 21 2 24 2 15Z M2 13C3 21 22 18 22 11M7 12C7 9 17 7 17 10S7 15 7 12Z');
 symbol('Cubo',cube);
 symbol('Tetraedro','M10 2 22 17 2 21Z M10 2 9 14 22 17M9 14 2 21');
 symbol('Icosaedro','M12 2 21 7V17L12 22 3 17V7Z M3 7 12 8 21 7 16 16 12 8 7 16 3 7M3 17 7 16H16L21 17M7 16 12 22 16 16M12 2V8');
 symbol('Dodecaedro','M9 2H15L20 6 22 12 20 18 15 22H9L4 18 2 12 4 6Z M12 6 18 10 16 17H8L6 10Z M9 2 12 6 15 2M2 12 6 10M22 12 18 10M8 17 9 22M16 17 15 22');
 symbol('Fita de Möbius|Fita infinita','M12 12C5 0-2 9 3 16Q6 21 12 12C19 0 26 9 21 16Q18 21 12 12Z M2 13Q5 5 10 15M14 9Q19 19 22 11');
 symbol('Pentágono','M12 2 22 10 18 21H6L2 10Z');
 symbol('Triângulo|Núcleo triangular','M12 3 22 21H2Z');
 symbol('Quadrado','M3 3H21V21H3Z');
 symbol('Hexágono|Hexágonos|Núcleo hexagonal','M12 2 21 7V17L12 22 3 17V7Z');
 symbol('Losangos|Losango cortante|Losangos de fósforo','M12 2 21 12 12 22 3 12Z');
 symbol('Disco',ring+' M12 9a3 3 0 1 0 .01 0Z');
 symbol('Vértices|Destacar vértices',[5,12,19].flatMap(x=>[5,12,19].map(y=>'M'+x+' '+(y-1)+'a1 1 0 1 0 .01 0Z')).join(' '),'pulse');
 symbol('Concêntrica|Anéis|Anéis pulsantes|Anéis de impacto',ring+' M12 6a6 6 0 1 0 .01 0ZM12 10a2 2 0 1 0 .01 0Z','pulse');
 symbol('Radial',ring+' M2 12H22M12 2V22M5 5 19 19M5 19 19 5','spin');
 symbol('Completa|Malha de arame|Wireframe|Destacar arestas',grid);
 symbol('Grade interna',cube+' M7 5 16 10V20M17 5 8 10V20M3 12 12 17 21 12');
 symbol('Sólido','M3 7 12 2 21 7 12 12Z M3 7V17L12 22 21 17V7M12 12V22M6 10V18M9 12V20');
 symbol('Oculto|Ocultar malha','M2 2 22 22M9 5Q17 3 22 12L19 16M15 19Q7 21 2 12L5 8M9 9A4 4 0 0 0 15 15');
 symbol('Expandir e afundar','M7 3V21M3 7 7 3 11 7M17 3V21M13 17 17 21 21 17','pulse');
 symbol('Só expandir','M3 9V3H9M15 21H21V15M3 3 21 21M3 15V21H9M15 3H21V9M3 21 21 3','pulse');
 symbol('Só afundar','M2 2 9 9H3M9 9V3M22 22 15 15H21M15 15V21M2 22 9 15H3M9 15V21M22 2 15 9H21M15 9V3','pulse');
 symbol('Pulso conjunto|Pulso da câmera|Reativo',pulse,'pulse');
 symbol('Senoides','M2 12Q7 -3 12 12T22 12');
 symbol('Chuva','M5 13A4 4 0 0 1 6 5A6 6 0 0 1 17 7A4 4 0 0 1 19 14H5M8 17 6 21M13 17 11 21M18 17 16 21','fall');
 symbol('Nuvens|Nuvem suave','M6 19A5 5 0 0 1 6 9A6 6 0 0 1 18 10A4.5 4.5 0 0 1 18 19Z');
 symbol('Pôr do sol|Poente refletido','M2 15H22M5 15A7 7 0 0 1 19 15M5 18H19M8 21H16M12 2V5M3 6 5 8M21 6 19 8','fall');
 symbol('Eclipse',ring+' M9 3A9 9 0 0 0 21 15');
 symbol('Raios','M14 2 4 14H11L10 22 20 10H13Z','pulse');
 symbol('Vento','M2 9H14A3 3 0 1 0 11 6M2 13H19A2 2 0 1 0 17 11M4 17H12A2 2 0 1 1 10 19');
 symbol('Espiral|Espiral contínua|Fundo em espiral|Traço em espiral','M12 12C12 8 18 10 16 14S6 18 6 11S18 1 21 10S8 28 3 16Q0 9 6 4','spin');
 symbol('Rastros curtos','M10 7H14M6 12H14M10 17H14M18 9a3 3 0 1 0 .01 0Z');
 symbol('Rastros longos|Rastro longo','M4 7H14M2 12H14M4 17H14M18 9a3 3 0 1 0 .01 0Z');
 symbol('Campo estelar|Céu estelar|Fagulhas','M9 3 11 10 17 12 11 14 9 21 7 14 2 12 7 10ZM19 2V8M16 5H22M18 17V21M16 19H20','pulse');
 symbol('Gigante anelado','M12 4a8 8 0 1 0 .01 0ZM4 12C-4 20 6 18 13 14S26 4 19 7');
 symbol('Girando|Giro automático','M3 11A9 9 0 1 1 6 19M3 5V11H9','spin');
 symbol('Câmera fixa','M3 7H7L9 4H15L17 7H21V20H3ZM12 10a3.5 3.5 0 1 0 .01 0Z');
 symbol('Sem bipes','M3 9H7L12 5V19L7 15H3ZM16 10 22 16M16 16 22 10');
 symbol('Radar Beep',ring+' M12 6A6 6 0 1 0 18 12M12 12 20 4M8 13h1','spin');
 symbol('Projeção cilíndrica','M3 6C3 1 21 1 21 6V18C21 23 3 23 3 18ZM3 6C3 11 21 11 21 6');
 symbol('Galáxias','M12 10a2 2 0 1 0 .01 0ZM3 11C6 2 19 1 22 7S16 17 12 16M21 13C18 22 5 23 2 17S8 7 12 8','spin');
 symbol('Rosácea facetada','M12 2 15 7 21 7 19 12 21 17 15 17 12 22 9 17 3 17 5 12 3 7 9 7Z M12 2V22M3 7 21 17M3 17 21 7','spin');
 symbol('Tempestade','M4 14A4 4 0 0 1 6 6A6 6 0 0 1 17 7A4 4 0 0 1 19 15H15M12 12 8 18H12L10 22','pulse');
 symbol('Aurora|Aurora boreal','M2 15Q7 4 12 10T22 5M2 19Q7 8 12 14T22 9M2 22Q7 12 12 18T22 13');
 symbol('Espelhado|Espelho CRT|Reflexão invertida','M12 2V22M8 5 2 12 8 19ZM16 5 22 12 16 19Z');
 symbol('Barras altas','M2 21H22M4 21V12H7V21M10 21V3H13V21M16 21V8H19V21');
 symbol('Ocultar caixas','M2 2 22 22M4 8V19H17M7 4H20V16M12 8a4 4 0 0 1 4 4');
 symbol('Torção|Torção cruzada|Torção espectral','M4 3C4 10 20 14 20 21M20 3C20 10 4 14 4 21M5 6H19M5 18H19','tilt');
 symbol('Rastros de luz|Rastro difuso|Rastro persistente|Rastros transversais','M2 7H12M5 12H16M2 17H12M18 8 22 12 18 16','pulse');
 symbol('Arrancada|Rápida','M2 7H6M3 17H7M7 5 14 12 7 19M14 5 21 12 14 19','pulse');
 symbol('Fluxo inverso|Voo inverso|Marcha à ré','M12 4 2 12 12 20ZM22 4 12 12 22 20Z');
 symbol('Geometria dinâmica','M12 3 16.5 11.5 21 20 12 20 3 20 7.5 11.5Z','morph');
 symbol('Julia','M12 12C2 2 0 13 7 14S15 8 14 5 9 5 10 10 19 22 22 14 15 8 12 12Z');
 symbol('Mandelbrot','M10 12C5 2 21 2 22 10S12 22 9 15ZM8 8a4 4 0 1 0 .01 0ZM2 10a1 1 0 1 0 .01 0Z');
 // Zen ink tools. Pincel seco shares the brush symbol with the garden.
 symbol('Arcos de tinta','M2 19Q12-12 22 19M2 19Q12-3 22 19M2 19Q12 6 22 19');
 symbol('Curvas sobrepostas','M2 10C10-9 14 25 22 6M2 15C10-4 14 30 22 11M2 20C10 1 14 35 22 16');
 symbol('Mosaico à mão','M3 3H21V21H3ZM3 15 12 3 17 13 21 9M7 21 17 13 21 18M3 7 12 17');
 symbol('Rabiscos','M2 16C18-9 25 5 8 17S13-2 17 9 4 24 13 17L22 11');
 symbol('Quadros em espiral','M3 3H21V21H3ZM3 8 16 3 21 16 8 21ZM7 14 10 7 17 10 14 17Z');
 symbol('Cabos em perspectiva','M2 3C18 4 4 20 22 21M2 8C15 8 6 16 22 17M4 22Q9 5 21 3M11 22Q12 10 22 8');
 symbol('Linhas dançantes','M3 4L21 13M3 9L21 8M3 14L21 3M3 19L21 18');
 symbol('Zen: efeitos','M4 20 17 7M3 15 12 6M9 21 18 12M18 2V8M15 5H21M5 3V9M2 6H8');
 symbol('Apagar aos poucos','M3 15 15 3 22 10 12 20H8ZM8 10 15 17M12 20H22');
 symbol('Esfumar o fundo','M9 4A8 8 0 1 0 9 20M10 8A4 4 0 0 0 10 16M13 6H17M13 10H22M13 14H20M13 18H16');
 symbol('Espessura por frequência','M2 12C7 12 7 2 12 6S17 17 22 12C17 23 14 22 10 14S6 10 2 12ZM10 8 17 17M13 9 18 15');
 symbol('Carvão granulado','M4 14 15 3 21 9 10 20 3 21ZM4 14 10 20M8 15 17 6M15 18h1M19 15h.2M17 21h.2M21 19h.2');
 symbol('Hachura cruzada','M3 10 10 3M3 17 17 3M8 21 21 8M3 14 10 21M3 7 17 21M8 3 21 16M15 3 21 9');
 symbol('Espiral de fios','M21 21H3V3H21V17H7V7H17V13H11V11');
 symbol('Papel noturno','M20 16A9 9 0 0 1 8 3 10 10 0 1 0 20 16ZM16 3V9M13 6H19');
 symbol('Linhas e curvas','M3 20V4H20M3 20Q3 4 20 4M3 20Q20 20 20 4M3 20 20 4');
 symbol('Grafite suave','M3 21 5 15 17 3Q19 1 22 6L9 19ZM5 15 9 19M14 6 19 11M13 21H21');
 symbol('Traço angular','M2 17 8 4 15 17 22 4M2 21 8 12 15 21 22 12');
 symbol('Fio único','M2 18C22 21 20 3 12 4S3 18 22 9');
 symbol('Sem retícula',ring+'M5 5 19 19');
 symbol('Tinta de 1 bit',ring+'M12 2V22M15 3V21M18 5V19M20 7V17');
 symbol('Retícula de pontos','M5 5h.1M12 5h.1M19 5h.1M5 12h.1M12 12h.1M19 12h.1M5 19h.1M12 19h.1M19 19h.1');
 symbol('Hachura diagonal','M3 10 10 3M3 16 16 3M4 21 21 4M10 21 21 10M16 21 21 16');
 symbol('Grão de tinta','M4 5h1M10 3v1M17 6h2M7 10v2M14 10h.1M20 13v1M3 16h.1M11 15h2M7 20h1M16 19v2M21 18h.1');
 // Keep plate silhouettes scoped to VFD, even for shared model names.
 symbol('VFD:Observatório','M2 16a10 10 0 0 1 20 0M6 16a6 6 0 0 1 12 0M12 16l5-9M4 20h16');
 symbol('VFD:Matriz','M3 5h18v14H3z M7 9h1m3 0h1m3 0h1M7 12h1m3 0h1m3 0h1M7 15h1m3 0h1m3 0h1');
 symbol('VFD:Monitor','M2 6h20M2 13h20M2 9h11m3 0h1M2 16h16m2 0h1');
 symbol('VFD:Fita','M2 5h20v14H2z M5 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 13h10M6 19l2-3h8l2 3');
 symbol('VFD:Catedral','M3 20v-6m3 6V9m3 11V6m3 14V3m3 17V6m3 14V9m3 11v-6');
 symbol('VFD:Fase',ring+' M12 6a6 6 0 1 0 6 6M12 12l7-7');
 symbol('VFD:Horizonte','M2 9h20M3 20l7-11m11 11L14 9M5 16h14M8 12h8M9 6a3 3 0 0 1 6 0');
 symbol('VFD:Iso',cube+' M3 12l9 5 9-5');
 symbol('VFD:Órbita','M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M5 12C-9 26 24 11 22 6Q21 4 17 6');
 symbol('VFD:Aquário','M2 12Q9 3 16 11L22 7V17L16 13Q9 21 2 12ZM7 11h.2M4 5h.4');
 symbol('VFD:Campo','M3 4Q18 12 3 20M21 4Q6 12 21 20M2 8Q8 12 2 16M22 8Q16 12 22 16');
 symbol('VFD:Túnel','M2 4h20v16H2zM6 7h12v10H6zM10 10h4v4h-4zM2 4l4 3m12 10 4 3');
 symbol('VFD:Relevo','M2 18l6-8 4 5 4-8 6 11M2 12l6-8 4 5 2-4M4 21h16');
 symbol('VFD:Pontos','M3 12h.1M6 9h.1M6 15h.1M9 6h.1M9 12h.1M9 18h.1M12 9h.1M12 15h.1M15 12h.1M18 9h.1M18 15h.1M21 12h.1');
 symbol('VFD:Proto 07','M2 5h20v14H2zM5 15v-4m3 4V8m3 7v-5M15 9h4l-3 6');
 symbol('VFD:Torre 10','M3 4v16m4-16v16m5-16v16m5-16v16m4-16v16');
 symbol('VFD:Dome 99','M3 18Q1 9 6 5h12q5 4 3 13zM8 6l-1 12M16 6l1 12M3 11h18');
 symbol('VFD:Fan 78','M12 20L2 8m10 12L7 5m5 15V4m0 16 5-15m-5 15L22 8');
 symbol('VFD:Dual 88','M2 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M14 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 5v14');
 symbol('VFD:Silver 80','M2 10Q12 0 22 10M6 15q6-6 12 0M12 19l6-12');
 symbol('VFD:Mirror 95','M3 4h18l-5 5H8zM3 20h18l-5-5H8z');
 symbol('VFD:Mini 5','M3 18V9m4 9V6m5 12V4m5 14V8m4 10v-5');
 symbol('VFD:RX 90','M2 6h20v12H2zM5 14v-3m3 3V9m4 1h7m-7 4h4');
 symbol('VFD:UX 46','M3 4h18v16H3zM8 8h8M7 16v-2m5 2v-5m5 5v-3');
 symbol('VFD:Quartz 50','M2 7h20M4 7v4m4-4v2m4-2v4m4-4v2m4-2v4M8 16h8');
 symbol('VFD:DSP 90','M2 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0M17 7h4m-4 5h4m-4 5h4');
 symbol('VFD:Prism 70','M2 20l4-13h12l4 13zM5 12h14M4 16h16M12 7v13');
 symbol('VFD:DIN 80','M1 7h22v10H1zM4 10v4m4-4v4m4-4h8m-8 4h4');
 symbol('VFD:Red X','M3 4l18 16M3 20L21 4M3 10v4m18-4v4');
 symbol('VFD:Blue 14','M3 19V9m3 10V4m3 15V6m3 13V9m3 10v-6m5 6V5');
 symbol('VFD:Trilogy 19','M2 4h7m3 0h10M2 8h20M3 12v4m4-4v2m4-2v4m4-4v3m4-3v4M2 20h10m4 0h6');
 symbol('VFD:Scope 76','M2 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M4 12l3-3 4 6 3-3M19 6v12m3-12v12');
 symbol('VFD:Torre','M6 3v18M18 3v18M10 5h4m-4 5h4m-4 5h4m-4 5h4');
 symbol('VFD:VU|VFD:VU Studio','M2 5h20v14H2zM5 11Q12 5 19 11M12 16l4-8');
 symbol('VFD:VU Nocturne','M2 16a10 10 0 0 1 20 0M12 17L6 8M8 20h8M12 6v3M18 8l-2 2');
 symbol('VFD:HDR',ring+' M12 2v20M15 6v12M18 8v8');
 symbol('VFD:Brilho HDR intenso','M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2zM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2');
 symbol('VFD:Astigmatismo','M2 18L22 6M6 19L20 10M4 14L18 5M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0');
 symbol('VFD:Desfoque do vidro','M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12 2h.1M12 22h.1M2 12h.1M22 12h.1M5 5h.1M19 5h.1M5 19h.1M19 19h.1');
 symbol('VFD:Display envelhecido','M3 4h18v15H3zM8 7l4 4-3 3 4 2M16 7h2M6 11h1');
 symbol('VFD:Mau contato','M2 14h5l3-10 4 16 3-10 2 4h3M3 5l2 2M19 18l2 2');
 symbol('VFD:Luz de fundo','M3 18h18v3H3zM7 14a5 5 0 0 1 10 0M12 2v3M4 6l2 2M20 6l-2 2');
 symbol('VFD:Carcaça','M2 4h20v16H2zM5 7h14v10H5z');
 symbol('VFD:Efeitos','M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z');
 symbol('VFD:Fixa','M3 5h18v14H3z M9 12h6 M12 9v6');
 symbol('VFD:VFD Rithym','M2 12h4l3-8 4 16 3-8h6 M17 7l5 5-5 5');
 symbol('VFD:Variar','M2 6h4c6 0 6 12 12 12h4m-4-4 4 4-4 4M2 18h4c6 0 6-12 12-12h4m-4-4 4 4-4 4');
 symbol('VFD:Manter componente','M16 16l6 6 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M7 10h6 M10 7v6');
 symbol('VFD:100%','M2 5h20v14H2z');
 symbol('VFD:50%','M2 5h20v14H2zM7 9h10v6H7z');
 symbol('VFD:25%','M2 5h20v14H2zM10 10.5h4v3h-4z');
 function hasModelIcon(name){return modelIcons.has(name)||/^\d+×$/.test(name);}
 function modelIcon(name){
  const icon=modelIcons.get(name);
  if(!icon&&!hasModelIcon(name))return null;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','model-icon '+(icon?.motion??'numeric'));
  const path=document.createElementNS(svg.namespaceURI,icon?'path':'text');
  if(icon)path.setAttribute('d',icon.path);
  else{
   path.setAttribute('x','12');
   path.setAttribute('y','16');
   path.textContent=name;
  }
  svg.append(path);
  return svg;
 }

 function paletteIcon(index){
  const swatch=modelIcon('VFD:Carcaça');
  swatch.replaceChildren();
  const colors=window.PutsVFD.palettes[index];
  if(!colors)return modelIcon('VFD:Brilho HDR intenso');
  for(let i=0;i<4;i++){
   const bar=document.createElementNS(swatch.namespaceURI,'path');
   bar.setAttribute('d','M'+(4.5+i*5)+' 6v12');
   bar.style.stroke='rgb('+(colors[i]||colors[0]).map(v=>Math.round(255*Math.sqrt(v))).join(',')+')';
   bar.style.strokeWidth=3.8;
   swatch.append(bar);
  }
  return swatch;
 }
 function quickButton(label){
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label',label);
  const caption=document.createElement('span');
  caption.textContent=label;
  button.append(caption);
  return button;
 }

 function quickAction(button,preview,restore,click){
  quickHover.bind(button,preview,restore);
  button.onclick=()=>{
   click();
   clearQuickPreview();
  };
 }

 function activate(look){
  clearQuickPreview();
  active?.finishStyle();
  clearModelFrame();
  active=look;
  const color=stageLook;
  palette.value=color.palette??'original';
  if(!palette.value)palette.value='original';
  tint.value=color.tint??defaultTint;
  updateStage();
  renderControls(look);
  if(look.key==='file:presets/mograph.js')document.dispatchEvent(new Event('avs-preset-model-change'));
 }

 const modelPicker=$('model-picker');
 function closeModels(restoreFocus=false){
  const open=modelPicker.querySelector('.model-summary[aria-expanded=true]');
  if(!open)return;
  clearQuickPreview();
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
  const shaderPanel=$('shader-parameters');
  shaderPanel.replaceChildren();
  $('shader-options').hidden=!look.fields.some(field=>field.name.startsWith('uniform:'));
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
   clearQuickPreview();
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
   look.previewStyle(index,true);
   updatePalette(true);
   refreshFilter();
  }
  look.enableCalm=()=>{
   const index=look.variations.findIndex(style=>style.level==='calm');
   if(index>=0&&stageLook.style!==index)applyVariation(index,false);
  };
  function applyVariation(index,open=true){
   if(index===stageLook.style){
    previewStyle();
    showLevel(levelBar.hidden);
    return;
   }
   look.introColors=false;
   stageLook.style=index;
   save(stageKey,stageLook);
   look.previewStyle(undefined,true);
   look.persist();
   refreshVariation(open);
   updatePalette(true);
  }
  panel.append(row);
  const modelGroup=$('quick-model');
  const host=modelGroup.parentElement;
  const garden=look.key==='file:presets/zen-pond-garden.frag';
  const treeControls=[];
  const shaderChoices=look.fields.filter(field=>field.labels&&field.name.startsWith('uniform:'));
  const shaderOnly=shaderChoices.length>0&&!look.models.length;
  const split=shaderOnly&&shaderChoices.length>=6;
  modelPicker.toggleAttribute('data-shader-choices',shaderOnly);
  modelPicker.toggleAttribute('data-split-choices',split);
  modelPicker.prepend(host);
  modelPicker.querySelectorAll('.shader-choice-bank').forEach(node=>node.remove());
  host.hidden=!look.models.length&&!shaderChoices.length;
  host.querySelector('.model-summary')?.remove();
  modelPicker.querySelectorAll('.model-extra').forEach(node=>node.remove());
  const options=look.options;
  const {rows,effects,selected,choose,bench}=options;
  const controlsById=[],summaries=[],scopedRows=[];
  let first=true,last=host;
  const tubeFamilies=look.key==='file:presets/vfd.js'?[[15,18],[16,17]]:[];
  function addRow(title,ids,toggles,mode=0,field=null,family=null){
   const group=first?modelGroup:document.createElement('div');
   const row=first?host:document.createElement('div');
   if(!first){
    row.className='look-row model-extra';
    row.append(document.createElement('span'),group);
    last.after(row);last=row;
   }
   first=false;
   if(family)summaries.push(()=>{row.hidden=!family.includes(options.value);});
   const current=()=>family?(family.includes(options.value)?options.value:family[0]):
    tubeFamilies.find(pair=>pair.includes(options.value))?.[0]??selected(options.value,ids);
   if(mode)scopedRows.push({row,mode});
   if(garden&&field?.name==='uniform:Arvores')treeControls.push(row);
   row.firstElementChild.textContent=title;
   group.className='model-options';
   group.id ||= 'model-options-'+summaries.length;
   // Field switches use the existing per-style edits, leaving camera IDs intact.
   const enabled=id=>id.isOn?id.isOn():id.effectSwitch?look.fieldValue(id.name)!==0:options.enabled(options.value,id);
   function optionLabel(id){
    if(id.effectSwitch)return id.label;
    if(!field&&!family&&tubeFamilies.length&&id===16)return 'VU';
    if(field)return field.options[id-field.min];
    if(id!==0)return look.models[id];
    if(look.key==='file:presets/mograph.js')return {2:'Cerâmica',13:'Articulações',15:'Anfiteatro'}[ids[1]]??look.models[id];
    if(look.key==='file:presets/arrays.js')return {7:'Quadrado',10:'Iridescente'}[ids[1]]??look.models[id];

    if(look.models[ids[1]]==='Tinta de 1 bit')return 'Sem retícula';
    if(look.key==='file:presets/wireframe-orbital.js')return {10:'Vértices',13:'Sólido',22:'Expandir e afundar'}[ids[1]]??look.models[id];
    if(look.key==='file:presets/wireframe-peaks.js')return {5:'Reativo',3:'Giro automático',10:'Panorâmica'}[ids[1]]??look.models[id];
    return look.models[id];
   }
   const summary=document.createElement('button');
   summary.type='button';
   summary.className='model-summary';
   summary.setAttribute('aria-controls',group.id);
   summary.setAttribute('aria-expanded','false');
   const label=document.createElement('span'),value=document.createElement('strong');
   label.textContent=title;
   summary.append(label,value);
   const vfd=look.key==='file:presets/vfd.js';
   const groupIcon=!vfd&&field&&(modelIcon('Jardim: '+title)??modelIcon(title));
   if(groupIcon)summary.prepend(groupIcon);
   if(field?.hint)summary.dataset.choiceHint=field.hint;
   const zenEffects=toggles&&look.key==='file:presets/zen-string-spiral.frag';
   const fractal=!field&&look.key==='file:presets/fractal-julia.js';
   const palette=field?.name==='tubeColor';
   const compact=vfd?!field:fractal||!field&&(!toggles||zenEffects)&&ids.every(id=>hasModelIcon(optionLabel(id)));
   group.classList.toggle('geometry-options',title==='Geometria');
   if(compact){
    summary.classList.add('icon-summary');
    label.id=group.id+'-label';
    value.id=group.id+'-value';
    summary.setAttribute('aria-labelledby',label.id+' '+value.id);
   }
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
    const count=toggles?ids.filter(enabled).length:0;
    value.textContent=field?optionLabel(look.fieldValue(field.name)):
     toggles?String(count):optionLabel(current());
    if(compact){
     summary.querySelector('svg')?.remove();
     const glyph=toggles?(ids.includes(16)?16:20):selected(options.value,ids);
     summary.prepend(modelIcon(vfd?'VFD:'+(toggles?title:value.textContent):fractal?'Fractal:'+glyph:zenEffects?'Zen: efeitos':value.textContent));
    }
    summary.classList.toggle('has-effects',count>0);
   });
   group.setAttribute('role','group');
   group.setAttribute('aria-label',title);
   group.replaceChildren(...ids.map(id=>{
    const button=quickButton(optionLabel(id));
    button.className=toggles?'effect-switch':'variant-choice';
    const name=optionLabel(id);
    if(family)button.className='instrument-style';
    if(fractal||vfd)button.title=name;
    if(field?.name==='tubeRoute')button.dataset.choiceHint=id?'A câmera explora apenas o mostrador selecionado.':'A câmera percorre os mostradores ao ritmo da música.';
    if(vfd&&field)button.className=palette?'palette-choice icon-option':'zoom-choice';
    const icon=palette?paletteIcon(id):vfd?modelIcon('VFD:'+name):fractal?modelIcon('Fractal:'+id):field?.hint&&gardenPalettes.has(name)?gardenPainting(name):
     (field&&modelIcon('Jardim: '+name))||modelIcon(name);
    if(field?.hint)button.dataset.choiceHint=name==='Variável'?
     (title==='Céu'?'A seed escolhe uma das seis iluminações do céu.':'A seed escolhe entre espelho, correnteza e chuva.'):gardenOptionHints[name]??field.hint;
    if(icon){
     if(field&&!field.hint&&!palette)button.classList.add('shader-choice-with-icon');
     else button.classList.add('icon-option');
     button.prepend(icon);
    }
    const active=()=>field?look.fieldValue(field.name)===id:
     toggles?enabled(id):current()===id;
    const next=()=>{
     if(toggles)return options.toggle(options.value,id);
     if(!family&&tubeFamilies.some(pair=>pair[0]===id&&pair.includes(options.value)))return options.value;
     const value=choose(options.value,ids,id);
     return bench&&id!==1?value&~6:value;
    };
    button.onclick=()=>{
     if(id.patch){
      const edits=stageLook.edits??={};
      const style=edits[choice.value]??={};
      if(id.memory&&active())style[id.memory]=look.values[id.name];
      for(const [name,value] of Object.entries(id.patch()))editField({name},value);
      save(stageKey,stageLook);
      syncFields();
      return;
     }
     if(id.effectSwitch){
      editField(id,active()?0:1);
      if(sharedFields.has(id.name))save(stageKey,stageLook);
      else look.persist();
      syncFields();
      return;
     }
     if(field){
      editField(field,id);
      if(sharedFields.has(field.name))save(stageKey,stageLook);
      else look.persist();
      syncFields();
      if(field.name==='tubeCamera'||field.name==='tubeRoute')document.dispatchEvent(new Event('avs-preset-model-change'));
      closeModels(true);
      return;
     }
     options.value=next();
     if(options.packed)look.record.mods=options.value;
     else look.record.model=options.value;
     look.applyModel();
     look.persist();
     sync();
     document.dispatchEvent(new Event('avs-preset-model-change'));
     if(!toggles)closeModels(true);
    };
    if(field||id.effectSwitch){
     const name=field?.name??id.name;
     let previous;
     quickHover.bind(button,()=>{
      look.finishStyle();
      const patch=id.patch?id.patch():{[name]:field?id:Number(!active())};
      previous=Object.fromEntries(Object.keys(patch).map(k=>[k,look.values[k]]));
      Object.assign(look.values,patch);
     },()=>{Object.assign(look.values,previous);});
     const commit=button.onclick;
     button.onclick=()=>{clearQuickPreview();commit();};
    }else quickAction(button,()=>look.previewModel(next()),()=>look.previewModel(),button.onclick);
    controlsById.push({button,active});
    return button;
   }));
  }
  function sync(){
   if(look.key==='file:presets/vfd.js'){
    const camera=look.fieldValue('tubeCamera');
    for(const {field,input} of controls){
     if(field.name==='tubeBars')input.parentElement.hidden=options.value>1;
     if(field.name==='tubeMagnify')input.parentElement.hidden=!camera;
     if(field.name==='tubeShot')input.parentElement.hidden=camera!==1;
    }
   }
   for(const control of treeControls)control.hidden=look.fieldValue('uniform:Cenario')!==1;
   for(const update of summaries)update();
   for(const {row,mode} of scopedRows)row.hidden=!(options.value&mode);
   for(const {button,active} of controlsById)button.setAttribute('aria-pressed',active());
  }
  if(look.models.length){
   if(tubeFamilies.length){
    addRow('Variante',rows[0].filter(id=>!tubeFamilies.some(pair=>pair[1]===id)),false);
    for(const pair of tubeFamilies)addRow('Estilo',pair,false,0,null,pair);
   }else rows.forEach((ids,i)=>addRow(options.titles?.[i]??(i?options.secondary:'Variante'),ids,false,bench&&i?16:0));
   if(bench){
    addRow('Efeitos',effects.filter(id=>id<5),true,1);
    addRow('Efeitos do radar',effects.filter(id=>id>5),true,16);
   }else if(look.key==='file:presets/wireframe-orbital.js'){
    addRow('Destaques',[15,16],true);
    addRow('Efeitos ópticos',[17,18,19,20],true);
    addRow('Resposta musical',[9],true);
   }else if(look.key==='file:presets/wireframe-peaks.js'){
    addRow('Acabamento',[6,7,4],true);
    addRow('Palco',[8],true);
   }else if(look.key==='file:presets/fractal-julia.js'){
    addRow('Resposta à música',[16,11,12,13,15,17,18,19,14],true);
    addRow('Efeitos',[20,1,2],true);
   }else if(look.key==='file:presets/shader-arrays.js'){
    addRow('Resposta à música',[1,2,3,4],true);
    addRow('Efeitos',[5],true);
   }else if(look.key==='file:presets/arrays.js'){
    addRow('Resposta à música',[16,18,17,15],true);
    addRow('Efeitos',[13,14],true);
   }else{
    const switches=effects.concat(look.fields.filter(field=>field.effectSwitch));
    if(look.key==='file:presets/vfd.js'){
     // Switch the actual controls so the panel, hover and saved style agree.
     const remembered=key=>stageLook.edits?.[choice.value]?.[key];
     const hdrOn=()=>look.fieldValue('tubeSDR')===0;
     switches.unshift({effectSwitch:true,name:'tubeSDR',label:'HDR',isOn:hdrOn,
      patch:()=>({tubeSDR:Number(hdrOn())})});
     const lit=()=>look.fieldValue('tubeBacklight')>0;
     const framed=()=>look.fieldValue('tubeFace')!==6&&look.fieldValue('tubeRim')>0;
     switches.push(
      {effectSwitch:true,name:'tubeBacklight',label:'Luz de fundo',memory:'lastBacklight',isOn:lit,
       patch:()=>({tubeBacklight:lit()?0:remembered('lastBacklight')||.4})},
      {effectSwitch:true,name:'tubeFace',label:'Carcaça',memory:'lastFace',isOn:framed,
       patch:()=>framed()?{tubeFace:6}:{tubeFace:look.values.tubeFace===6?remembered('lastFace')??0:look.values.tubeFace,
        tubeRim:look.values.tubeRim||.55}}
     );
    }
    if(switches.length)addRow('Efeitos',switches,true);
    const camera=look.fields.find(field=>field.name==='tubeCamera');
    if(camera){
     addRow(camera.label,[0,1],false,0,camera);
     const route=look.fields.find(field=>field.name==='tubeRoute');
     addRow(route.label,[0,1],false,0,route);
     const routeRow=last;
     summaries.push(()=>{routeRow.hidden=!look.fieldValue('tubeCamera')});
    }
    const colors=look.fields.find(field=>field.name==='tubeColor');
    if(colors)addRow(colors.label,colors.options.map((_,i)=>i),false,0,colors);
    const zoom=look.fields.find(field=>field.name==='tubeZoom');
    if(zoom)addRow(zoom.label,[0,1,2],false,0,zoom);
   }
  }else modelGroup.replaceChildren();
  for(const field of shaderChoices){
   addRow(field.label,field.options.map((_,index)=>field.min+index),false,0,field);
  }
  if(split){
   const half=Math.ceil(shaderChoices.length/2);
   modelPicker.style.setProperty('--shader-bank-rows',half);
   const lanes=[document.createElement('div'),document.createElement('div')];
   for(const lane of lanes){
    lane.className='shader-choice-bank';
    modelPicker.append(lane);
   }
   const choiceRows=[host,...modelPicker.querySelectorAll('.model-extra')];
   choiceRows.forEach((row,index)=>lanes[Number(index>=half)].append(row));
  }
  function editField(field,value){
   clearQuickPreview();
   look.finishStyle();
   const store=sharedFields.has(field.name)?(stageLook.edits??={}):look.record.edits;
   const overrides=store[choice.value]??={};
   if(garden&&field.name==='uniform:Cenario'&&value===1)look.randomizeGarden();
   look.values[field.name]=overrides[field.name]=value;
   if(['hue','saturation'].includes(field.name))look.introColors=false;
  }
  const controls=[];
  const sections=new Map();
  function parentFor(field){
   if(!tubeFields.includes(field)||['tubeMagnify','tubeShot','tubeSDR','tubeHDR','tubeFace','tubeBacklight','tubeRim','tubeInfo','tubeBars','tubeProfile','tubeColor','tubeCalm','tubePower','tubeGain'].includes(field.name)){
    return field.name.startsWith('uniform:')?shaderPanel:panel;
   }
   const title=['tubeAge','tubeFault','tubeVibration','tubePersistence'].includes(field.name)?'Eletrônica e mecânica':
    ['tubeFX','tubeWave','tubeBurst'].includes(field.name)?'Efeitos artísticos':'Vidro e saída';
   if(!sections.has(title)){
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent=title;summary.className='field';summary.style.cursor='pointer';
    details.append(summary);sections.set(title,details);
   }
   return sections.get(title);
  }
  for(const field of look.fields){
   if(field.effectSwitch)continue;
   if(field.name==='tubeCamera'||field.name==='tubeRoute'||field.name==='tubeZoom'||field.name==='tubeColor')continue;
   const label=document.createElement('label'),input=document.createElement(field.options?'select':'input');
   label.className='field';
   if(garden&&field.name==='uniform:Arvores')treeControls.push(label);
   label.append(field.label??field.name);
   if(field.name==='tubeSDR'){
    const status=document.createElement('output');
    status.id='vfd-output-status';
    status.setAttribute('aria-live','polite');
    label.append(status);
   }
   let output;
   if(field.options){
    field.options.forEach((name,index)=>input.add(new Option(name,field.min+index)));
   }else{
    output=document.createElement('output');
    Object.assign(input,{type:'range',min:field.min,max:field.max,step:field.step});
    label.append(output);
   }
   label.append(input);
   input.oninput=()=>{
    editField(field,Number(input.value));
    if(output)output.value=input.value+(field.name==='growth'?'×':'');
    if(field.labels||['tubeSDR','tubeFace','tubeRim','tubeBacklight'].includes(field.name))sync();
    refreshFilter();
   };
   input.onchange=()=>{
    if(sharedFields.has(field.name))save(stageKey,stageLook);
    else look.persist();
   };
   controls.push({field,input,output});
   parentFor(field).append(label);
  }
  panel.append(...sections.values());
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
    input.value=look.fieldValue(field.name);
    if(output)output.value=input.value+(field.name==='growth'?'×':'');
   }
   sync();
   refreshFilter();
  }
  look.syncFields=syncFields;
  refreshVariation();
 }

 function cardVariants(key){
  const {modelKey,labels,milkdrop}=modelDefinition(key);
  if(!modelKey)return [];
  const record={model:0,...saved[key]};
  restoreModel(key,labels,record);
  if(!saved[key]&&key==='file:presets/wireframe-peaks.js')record.mods=32;
  const options=modelOptions(key,labels,record,false,milkdrop);
  const {value,rows,effects,choose,toggle,packed}=options;
  const variants=new Set([value]);
  for(const row of rows){
   for(const id of row){
    const next=choose(value,row,id);
    variants.add(options.bench&&row===rows[0]&&id!==1?next&~6:next);
   }
  }
  for(const id of effects)variants.add(toggle(value,id));
  return Array.from(variants,model=>({
   params:{[modelKey]:model},
   select(){
    const target=saved[key]??={edits:{}};
    Object.assign(target,record,{[packed?'mods':'model']:model});
    save(storageKey,saved);
   }
  }));
 }
 function bind(key,shader,randomizeLook=false){
  const stored=saved[key]??{selected:0,edits:{}};
  if(!saved[key] && key==='file:presets/wireframe-peaks.js')stored.mods=32;
  const record=randomizeLook?structuredClone(stored):(saved[key]=stored);
  const {modelKey,labels,milkdrop}=modelDefinition(key);
  restoreModel(key,labels,record);
  const uniformLabels=key==='file:presets/zen-pond-garden.frag'?gardenChoices:{};
  const uniformFields=(shader?.sliders??[]).map(field=>({
   ...field,name:'uniform:'+field.name,label:uniformLabels[field.name]?.[0]??field.name,
   hint:uniformLabels[field.name]?.[1],options:field.labels
  }));
  const fields=[...common,...(builtIn[key]??[]),...uniformFields];
  const values={};
  const choices=variations;
  const options=modelOptions(key,labels,record,randomizeLook,milkdrop);
  // Override the displayed model only. Keep the user's saved variations intact.
  const intro=globalThis.PutsOnboarding;
  if(intro?.active){
   if(key==='file:presets/terrain-history.js')options.value=0;
   if(key==='file:presets/vfd.js'&&intro.plate)options.value=Math.max(0,window.PutsVFD.models.indexOf(intro.plate));
  }
  let renderedModel=options.value,modelPreview,stylePreview;
  let styleFrame=0,styleTarget,night=0,nightMix=0,prismOffset=0;
  const visibleStyle=()=>stylePreview??stageLook.style;
  const visibleModel=()=>modelPreview??options.value;
  function finishStyle(){
   if(!styleFrame)return;
   cancelAnimationFrame(styleFrame);
   styleFrame=0;
   for(const {name} of fields)values[name]=styleTarget.values[name];
   ({night,nightMix}=styleTarget);
   prismOffset=0;
  }
  function load(){
   finishStyle();
   const selected=visibleStyle();
   const variation=choices[selected]??choices[0];
   if(modelKey)values[modelKey]=renderedModel;
   const amount=intensity(selected);
   night=variation.level==='night'?amount:0;
   nightMix=Number(night>0);
   fields.forEach((field,index)=>{
    const baseline=['tubeRim','tubeBacklight'].includes(field.name)?field.value:variation.common[index]??variation.native?.[field.name]??(field.options?field.value:field.value+variation.shape*(field.max-field.min));
    const edits=sharedFields.has(field.name)?stageLook.edits:record.edits;
    const original=edits?.[0]?.[field.name]??field.value;
    // Manual field edits take precedence over the style mix.
    const value=edits?.[selected]?.[field.name]??(amount===1?baseline:original+(baseline-original)*amount);
    const steps=Math.round((value-field.min)/field.step);
    const useUniformDefault=selected===0&&field.name.startsWith('uniform:')&&edits?.[0]?.[field.name]===undefined;
    values[field.name]=useUniformDefault?field.value:clamp(Number((field.min+steps*field.step).toFixed(8)),field.min,field.max);
   });
  }
  function previewStyle(index,animate){
   const previous=visibleStyle();
   stylePreview=index;
   if(!animate||reducedMotion.matches||$('reduce-stage-motion')?.checked){load();return;}
   // Committing a preview leaves its in-progress transition running.
   if(styleFrame&&styleTarget.index===visibleStyle())return;
   const from={values:{...values},night,nightMix,prismOffset};
   if(!choices[visibleStyle()].prismatic&&stage.hasAttribute('data-prismatic')){
    const hue=parseFloat(getComputedStyle(stage).getPropertyValue('--prismatic-hue'))||0;
    from.prismOffset=((hue+from.prismOffset+540)%360)-180;
   }
   load();
   if(previous===visibleStyle()&&from.night===night&&from.nightMix===nightMix&&!from.prismOffset&&
    fields.every(({name})=>from.values[name]===values[name]))return;
   styleTarget={index:visibleStyle(),values:{...values},night,nightMix};
   const start=performance.now();
   function tick(now){
    const progress=clamp((now-start)/styleDuration,0,1);
    const weight=progress**3*(10+progress*(6*progress-15));
    for(const {name,options} of fields){
     const target=styleTarget.values[name];
     const initial=from.values[name];
     if(options)values[name]=weight<.5?initial:target;
     else if(name==='hue')values[name]=initial+(((target-initial)%360+540)%360-180)*weight;
     else if((name==='motion'||name==='zoom')&&initial>0&&target>0)
      values[name]=initial*Math.pow(target/initial,weight);
     else values[name]=mix(initial,target,weight);
    }
    night=mix(from.night,styleTarget.night,weight);
    nightMix=mix(from.nightMix,styleTarget.nightMix,weight);
    prismOffset=mix(from.prismOffset,0,weight);
    if(progress===1)finishStyle();
    else styleFrame=requestAnimationFrame(tick);
    refreshFilter();
   }
   tick(start);
  }
  load();
  if(key==='file:presets/vfd.js'){
   const camera=new URLSearchParams(location.search).get('vfd-camera');
   if(camera==='rithym'||camera==='macro'){
    values.tubeCamera=1;
    values.tubeRoute=Number(camera==='macro'||new URLSearchParams(location.search).get('vfd-route')==='single');
   }
  }
  if(intro?.active&&key==='file:presets/vfd.js'&&intro.plate){
   Object.assign(values,{tubeCamera:0,tubeColor:0,tubeBars:0,tubeInfo:0});
  }
  const introColors=!randomizeLook&&stageLook.style===0&&(stageLook.palette??'original')==='original'&&key==='file:presets/terrain-history.js'&&document.documentElement.dataset.intro==='welcome';
  return {key,introColors,record,fields,values,models:labels,options,drawingReset:key==='file:presets/organic-mycelium.js',applyModel(){this.previewModel();},variations:choices,load,
  get visibleStyle(){return visibleStyle();},
  get previewingStyle(){return stylePreview!==undefined;},
  get night(){return night;},
  get nightMix(){return nightMix;},
  get prismOffset(){return prismOffset;},
  previewStyle,finishStyle,
  randomizeGarden(){
   shader.setUniform('iSceneSeed',[Math.random(),Math.random(),Math.random(),Math.random()]);
  },
  applyShaderDefault(field){
   finishStyle();
   const name='uniform:'+field.name;
   const overrides=record.edits?.[visibleStyle()];
   if(overrides?.[name]!==undefined){
    overrides[name]=field.value;
    this.persist();
   }
   values[name]=field.value;
   this.syncFields?.();
  },
  fieldValue(name){return styleFrame?styleTarget.values[name]:values[name];},
  previewModel(index){
   modelPreview=index;
   if(reducedMotion.matches){this.commitModel();refreshFilter();}
  },
  modelChanged(){return !!modelKey&&renderedModel!==visibleModel();},
  commitModel(){values[modelKey]=renderedModel=visibleModel();},
  persist(){
   if(!randomizeLook)save(storageKey,saved);
  },updateShader(){
   for(const field of shader?.sliders??[]){
    shader.set(field,values['uniform:'+field.name]);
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
  if(key==='file:presets/relativistic-odyssey.js'||key==='file:presets/vfd.js')record.model=mods;
  else record.mods=mods;
  save(storageKey,saved);
 }
 return {bind,activate,compositeModel,get tubeCamera(){return active?.values.tubeCamera;},get tubeRoute(){return active?.values.tubeRoute;},get switchingModel(){return !!modelFrame;},cardVariants,enableCalm:()=>active?.enableCalm(),requestModel,modelFor:key=>active?.key===key?active.options.value:(key==='file:presets/relativistic-odyssey.js'||key==='file:presets/vfd.js'?saved[key]?.model:saved[key]?.mods),get model(){return active?.options.value;},refreshFilter,afterDraw,get reactivity(){return active?.values.reactivity??1;},get speed(){return Number(tempo.value)*(active?.values.motion??1);}};
})();
