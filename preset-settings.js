const PresetSettings=(()=>{
 const $=id=>document.getElementById(id);
 const panel=$('preset-parameters'),stage=$('stage'),palette=$('stage-palette'),tint=$('stage-tint'),tempo=$('stage-tempo');
 const storageKey='avs-preset-looks-v1',stageKey='avs-stage-look-v1';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const saved=read(storageKey,{});
 const stageLook=read(stageKey,{});
 const randomItem=items=>items[Math.floor(Math.random()*items.length)];
 const shuffleColors=[
  {palette:'original'},{palette:'gray'},{palette:'sepia'},
  ...['#7ce9ff','#ffb770','#e9a3ff','#9ef0ac','#ff92b3'].map(tint=>({palette:'custom',tint}))
 ];
 let active;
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
  'file:presets/terrain-history.js':[slider('lineGain','Altura da linha musical',.25,2.5,.05,1.25)]
 };
 const meters=['meterMode','Barras','Linha','Espelhado'];
 const models={
  'file:presets/shader-storm.js':['model','Nuvens','Pôr do sol','Synthwave','Aurora boreal','Eclipse','Chuva','Raios','Clarões','Céu dinâmico','Revoada'],
  'file:visual.js':['model','Original','Relevo baixo','Histórico curto'],
  'file:presets/avs-dot-plane.js':['model','Original','Wireframe','Paralaxe'],
  'file:presets/avs-roto-feedback.js':['model','Original','Rastros curtos','Rastros longos','Para dentro'],
  'file:presets/avs-scope-star.js':['model','Original','Fita infinita','Torção'],
  'file:presets/avs-bass-spin.js':['model','Original','Quatro lâminas','Nove lâminas','Wireframe'],
  'file:presets/doom-fire.js':['model','Original','Chama baixa','Incandescência'],
  'file:presets/kaleido-liquid.js':['model','Original','Espelhos fixos','Pétalas fixas'],
  'file:presets/retro-vortex.js':['model','Original','Laço de cinco pontas','Espirais opostas'],
  'file:presets/spectral-stereo.js':['model','Original','Eco curto','Graves no alto'],
  'file:presets/spectral-weave-lateral.js':['model','Original','Ponto cheio','Ataques em fio'],
  'file:presets/shader-fractal-halo.js':['model','Original','Halo gravado','Nuvem suave','Eclipse'],
  'file:presets/shader-nebular-afterglow.js':['model','Original','Nuvem filamentar','Núcleo suave','Torção'],
  'file:presets/terrain-history.js':['terrainMode','Original','Aurora','Tempestade','Espiral','Espelhado'],
  'file:presets/vfd-observatory.js':meters,
  'file:presets/vfd-pixel-matrix.js':meters,
  'file:presets/kaleido-silk.js':['silkMode','Original','9×','5×','12×','Simetria fluida'],
  'file:presets/embroidery-hoop.js':['stitchMode','Original','Flor'],
  'file:presets/shader-aperture-run.js':['model','3×','2×','6×','4×','12×'],
  'file:presets/kaleido-pintura.js':['model','Original','Reflexo interno','Prisma torcido'],
  'file:presets/shader-bulb-atlas.js':['model','Original','Mergulho','Jardins gêmeos','Turbulento','Calmo'],
  'file:presets/shader-chromatic-tide.frag':['model','Original','Arco','Espiral','Cascata vertical','Quatro espelhos','Ondas cruzadas'],
  'file:presets/shader-club-fog.js':['model','Original','Névoa densa','Reflexo fosco','Canhões giratórios','Feixes alternados','Pulso de luz'],
  'file:presets/shader-electric-estuary.frag':['model','Original','Facetas coloridas','Lago calmo','Delta refletido','Circuito âmbar'],
  'file:presets/shader-fire.js':['model','Original','Fogo em pixels','Vórtices de ar','Fogo frio','Fogo quente','Fagulhas','Vento'],
  'file:presets/shader-laser.js':['model','Original','Lóbulos variáveis','Lóbulos fixos','Céu estelar','Fumaça difusa','Rastro torcido'],
  'file:presets/shader-luminous-corridor.js':['model','Original','Espiral','Voo inverso','Luz baixa'],
  'file:presets/shader-menger.frag':['model','Original','Queda livre','Seguir a abertura','Galeria bioluminescente','Planta em néon'],
  'file:presets/shader-nebula-drift.js':['model','Original','Gigante anelado','Galáxias'],
  'file:presets/shader-nebula-mandala.js':['model','Original','Coroas gravadas','Pétalas torcidas','Intensa','Profunda'],
  'file:presets/shader-octogram.js':['model','Original','Denso','Hexágonos','Contrarrotação','Fundo caleidoscópico','Fundo grave'],
  'file:presets/shader-opal.frag':['model','Original','Macro','Fundo espectral','Torção','Cristais espelhados','Âmbar luminoso'],
  'file:presets/shader-phosphor-current.frag':['model','Original','Espiral dupla','Seis pétalas','Anéis quadrados','Losangos de fósforo','Órbitas gêmeas'],
  'file:presets/shader-space-grid.frag':['model','Original','Estéreo vertical','Horizonte infinito','Cúpula de luz','Túnel de grade'],
  'file:presets/shader-space-planes.frag':['model','Original','Senoides','Barras em camadas','Girando','Fundo espectral','Fundo em espiral','Largo'],
  'file:presets/shader-space-ring.frag':['model','Original','Osciloscópio radial','Rosácea','Para dentro','Torcido','Fundo espectral'],
  'file:presets/shader-tunnel.js':['model','Três bandas','Duas bandas','Seis bandas','Nove bandas','Medidores espelhados'],
  'file:presets/kaleido-glass.js':['model','Original','Simetria fluida','Reflexão invertida','Rastro difuso'],
  'file:presets/polar-loom.js':['model','Original','Intenso','Poente refletido'],
  'file:presets/polar-rose.js':['model','Original','Limpa','Espiral','Histórico curto'],
  'file:presets/color-additive.js':['model','Original','Âmbar e violeta','Patrulha','Rápida','Deriva'],
  'file:presets/hyperdrive.js':['model','Original','Wireframe','Marcha à ré','Luzes internas','Parede ondulada'],
  'file:presets/milkdrop-glass-eddy.js':['model','Pentágono','Triângulo','Quadrado','Hexágono','Disco'],
  'file:presets/couch-velvet-waves.js':['model','Original','Cotelê','Trama cruzada'],
  'file:presets/fractal-julia.js':['model','Original','Gravura de órbita'],
  'file:presets/fractal-mandelbrot.js':['model','Original','Curvas de nível'],
  'file:presets/infinity-ribbon.js':['model','Original','Rosácea','Trança'],
  'file:presets/ink-mandala.js':['model','Original','Gravura','Dois giros'],
  'file:presets/moire-fluid.js':['model','Original','Anéis de interferência','Leques'],
  'file:presets/retro-spectrum.js':['model','Original','Espelho CRT','Apenas picos'],
  'file:presets/scope-bench.js':['model','Original','Dois canais','Janela longa'],
  'file:presets/sound-wave-field.js':['model','Original','Fonte única','Ondas estacionárias'],
  'file:presets/spectral-weave.js':['model','Original','Perspectiva','Ataques'],
  'file:presets/spectral-wow.js':['model','Original','Fitas translúcidas'],
  'file:presets/milkdrop-infused-with-the-spiral.js':['model','Original','Núcleo hexagonal','Torção dupla','Mel espesso','Corrente fluida','Núcleo triangular'],
  'file:presets/milkdrop-thumb-drum.js':['model','Original','Cor por densidade','Cor por velocidade','Zoom respirado'],
  'file:presets/milkdrop-tokamak-witchery.js':['model','Original','Riscos serrilhados','Queda diagonal','Contracorrentes','Redemoinhos'],
  'file:presets/milkdrop-ghost-city.js':['model','Original','Cidade colorida','Cidade neon','Avenidas largas'],
  'file:presets/negroni-amber.js':['model','Original','Fundo de safira','Arcos de vitral','Recuo','Vidro em espiral'],
  'file:presets/wine-velvet.js':['model','Original','Contrafluxo','Laços de veludo','Maré ampla'],
  'file:presets/organic-mycelium.js':['model','Original','Pontas luminosas','Marcha constante','Giro Perlin','Deriva musical','Raízes grossas'],
  'file:presets/psychedelic-tunnel.js':['model','Original','Fluxo inverso','Arrancada','Abismo'],
  'file:presets/psychedelic-liquid.js':['model','Original','Seis lóbulos','Rastro persistente','Torção cruzada'],
  'file:presets/retro-scope.js':['model','Original','Bancada analógica','Dois canais','Janela longa','Monitor de fase'],
  'file:presets/shader-warp-stars.js':['model','Original','Rastros curtos','Rastros longos','Campo estelar','Rastros transversais']
 };
 // Each row is exclusive. Remaining nonzero IDs are independent switches.
 // Preserve label indices so old single-choice looks can be restored.
 const layouts={
  'shader-storm':[[1,2,3,4]],
  'shader-tunnel':[[1,2,3]], 'shader-nebular-afterglow':[[1,2]], 'shader-fractal-halo':[[1,2]],
  'visual':[], 'avs-dot-plane':[], 'avs-roto-feedback':[[1,2]],
  'avs-scope-star':[], 'avs-bass-spin':[[1,2]], 'doom-fire':[],
  'retro-vortex':[], 'spectral-stereo':[], 'spectral-weave-lateral':[],
  'terrain-history':[], 'kaleido-pintura':[],
  'shader-bulb-atlas':[[3,4]], 'shader-chromatic-tide':[],
  'shader-club-fog':[], 'shader-electric-estuary':[],
  'shader-fire':[[1,2],[3,4]], 'shader-laser':[[1,2]],
  'shader-luminous-corridor':[], 'shader-menger':[[1,2],[3,4]],
  'shader-nebula-drift':[], 'shader-nebula-mandala':[[3,4]],
  'shader-octogram':[], 'shader-opal':[],
  'shader-phosphor-current':[[2,3,4]], 'shader-space-grid':[[3,4]],
  'shader-space-planes':[[1,2],[4,5]], 'shader-space-ring':[],
  'kaleido-glass':[], 'polar-loom':[], 'polar-rose':[],
  'color-additive':[], 'hyperdrive':[], 'fractal-julia':[], 'fractal-mandelbrot':[],
  'ink-mandala':[], 'retro-spectrum':[], 'scope-bench':[], 'spectral-weave':[], 'spectral-wow':[],
  'milkdrop-infused-with-the-spiral':[[1,5],[3,4]],
  'milkdrop-thumb-drum':[[1,2]], 'milkdrop-tokamak-witchery':[[2,3,4]],
  'milkdrop-ghost-city':[[1,2]], 'negroni-amber':[], 'wine-velvet':[],
  'organic-mycelium':[[2,3,4]], 'psychedelic-tunnel':[], 'psychedelic-liquid':[],
  'retro-scope':[[1,4]], 'shader-warp-stars':[[1,2,3]]
 };
 const bit=id=>id?1<<(id-1):0;
 function modelOptions(key,labels,record,shuffle){
  const name=key.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,'');
  const groups=layouts[name];
  const ids=labels.map((_,i)=>i).slice(1);
  const effects=groups?ids.filter(id=>!groups.some(row=>row.includes(id))):[];
  const rows=(groups??[ids]).map(row=>[0,...row]);
  const mask=row=>row.reduce((bits,id)=>bits|bit(id),0);
  const selected=(value,row)=>groups?row.find(id=>value&bit(id))??0:value;
  const choose=(value,row,id)=>groups?(value&~mask(row))|bit(id):id;
  if(!groups)return {rows,effects,selected,choose,value:record.model};
  // Old storm looks combined the sky with weather. Restore the whole scene.
  let initial=bit(record.model);
  if(name==='shader-storm'){
   const rain=bit(5),bolt=bit(6),flash=bit(7),storm=rain|bolt|flash;
   initial=[storm,rain,bolt|flash,flash,0,bit(1)|bolt|flash,bit(2)|bolt|flash,
    bit(3)|bolt|flash,bit(4)|bolt|flash,storm|bit(8)|bit(9)][record.model]??storm;
  }
  let value=Number.isInteger(record.mods)?record.mods&mask(ids):initial;
  for(const row of rows)value=choose(value,row,shuffle?randomItem(row):selected(value,row));
  if(shuffle)for(const id of effects)value=choose(value,[id],Math.random()<.35?id:0);
  // The two scope switches belong to the analog bench.
  if(name==='retro-scope'&&(value&6)&&!(value&8))value|=1;
  const secondary={'shader-fire':'Chama','shader-space-planes':'Fundo','milkdrop-infused-with-the-spiral':'Fluxo'};
  return {rows,effects,selected,choose,value,secondary:secondary[name]??'Visual',bench:name==='retro-scope',packed:true};
 }
 const variations=[
  {label:'Original',icon:'M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z', common:[1,1,1,0,1], shape:0},
  {label:'Calma',icon:'M2 9Q7 5 12 9T22 9M2 15Q7 11 12 15T22 15', common:[.35,.68,.72,-10,.5], shape:-.22},
  {label:'Viva',icon:'M14 2 4 14H11L10 22 20 10H13Z', common:[1.2,1.1,1.35,20,1.65], shape:.22},
  {label:'Noturna',icon:'M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z', common:[.45,.09,.75,-45,.45], shape:-.12,night:true},
  {label:'Prismática',icon:'M12 3 22 20H2Z M2 14 10 11 22 12 M10 11 22 16', common:[1,1,1.15,95,1.1], shape:.12, prismatic:true}
 ];
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

 function refreshFilter(){
  const look=active?.values;
  const variation=active?.variations[active.record.selected];
  stage.toggleAttribute('data-prismatic',Boolean(variation?.prismatic&&!active.introColors));
  const brightness=(Number($('visual-brightness').value)||1)*(look?.light??1);
  const filters=[];
  const night=active?.variations[active.visibleStyle??active.record.selected]?.night;
  if(!night&&brightness!==1)filters.push('brightness('+brightness+')');
  // Keep the opening terrain's blue-to-red cue independent of saved color filters.
  if(active?.introColors){
   if(night)filters.push('contrast(1.65)','brightness('+Math.min(.14,brightness)+')');
   stage.style.setProperty('--stage-filter',filters.join(' '));
   return;
  }
  if(look&&look.saturation!==1)filters.push('saturate('+look.saturation+')');
  if(look&&look.hue!==0)filters.push('hue-rotate('+look.hue+'deg)');
  if(palette.value==='gray')filters.push('grayscale(1)');
  if(palette.value==='sepia')filters.push('sepia(1)');
  if(palette.value==='custom'){
   const hex=tint.value;
   const channels=[1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16)/255);
   const matrix=channels.flatMap(v=>[.2126*v,.7152*v,.0722*v,0,0]);
   document.querySelector('#stage-colorize feColorMatrix').setAttribute('values',[...matrix,0,0,0,1,0].join(' '));
   filters.push('url("#stage-colorize")');
  }
  if(night)filters.push('contrast(1.65)','brightness('+Math.min(.14,brightness)+')');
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

 function quickAction(button,apply,click=apply){
  button.onclick=click;
  button.addEventListener('pointerenter',event=>{
   if(event.pointerType==='mouse'&&!event.buttons)apply();
  });
 }

 function activate(look){
  active=look;
  const color=look.color??stageLook;
  palette.value=color.palette??'original';
  if(!palette.value)palette.value='original';
  tint.value=color.tint??defaultTint;
  updateStage();
  renderControls(look);
 }

 function renderControls(look){
  panel.replaceChildren();
  const choice=document.createElement('select'),row=document.createElement('label');
  row.className='field';
  row.append('Estilo',choice);
  look.variations.forEach(({label},index)=>choice.add(new Option(label,index)));
  choice.value=look.record.selected;
  const quick=$('quick-variation');
  const focusedStyle=[...quick.children].indexOf(document.activeElement);
  quick.replaceChildren(...look.variations.map(({label,icon,prismatic},index)=>{
   const button=quickButton(label);
   if(prismatic)button.dataset.prismatic='';
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');
   svg.setAttribute('aria-hidden','true');
   const path=document.createElementNS(svg.namespaceURI,'path');
   path.setAttribute('d',icon);
   svg.append(path);
   button.prepend(svg);
   quickAction(button,()=>applyVariation(index));
   return button;
  }));
  if(focusedStyle>=0)quick.children[focusedStyle]?.focus({preventScroll:true});
  choice.onchange=()=>applyVariation(Number(choice.value));
  function applyVariation(index){
   if(index===look.record.selected)return;
   look.introColors=false;
   look.record.selected=index;
   look.load();
   look.persist();
   refreshVariation();
  }
  panel.append(row);
  const modelGroup=$('quick-model');
  const host=modelGroup.parentElement;
  host.hidden=!look.models.length;
  host.parentElement.querySelectorAll('.model-extra').forEach(node=>node.remove());
  const options=look.options;
  const {rows,effects,selected,choose,bench}=options;
  const controlsById=[];
  let first=true,last=host;
  function addRow(title,ids,toggles){
   const group=first?modelGroup:document.createElement('div');
   const row=first?host:document.createElement('div');
   if(!first){
    row.className='look-row model-extra';
    row.append(document.createElement('span'),group);
    last.after(row);last=row;
   }
   first=false;
   row.firstElementChild.textContent=title;
   group.className='model-options';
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
    };
    controlsById.push({button,active,toggles});
    return button;
   }));
  }
  function sync(){
   for(const {button,active,toggles} of controlsById){
    button.setAttribute('aria-pressed',active());
    button.disabled=Boolean(bench&&toggles&&!(options.value&1));
   }
  }
  if(look.models.length){
   rows.forEach((ids,i)=>addRow(i?options.secondary:'Variante',ids,false));
   if(effects.length)addRow('Efeitos',effects,true);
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
    const overrides=look.record.edits[choice.value]??={};
    look.values[field.name]=overrides[field.name]=Number(input.value);
    if(output)output.value=input.value+(field.name==='growth'?'×':'');
    if(['hue','saturation'].includes(field.name))look.introColors=false;
    refreshFilter();
   };
   input.onchange=()=>look.persist();
   controls.push({field,input,output});
   panel.append(label);
  }
  const reset=document.createElement('button');
  reset.type='button';reset.className='text-button';reset.textContent='Restaurar variação';
  reset.onclick=()=>{delete look.record.edits[choice.value];look.load();look.persist();refreshVariation();};
  panel.append(reset);

  function refreshVariation(){
   choice.value=look.record.selected;
   for(const [index,button] of [...quick.children].entries()){
    button.setAttribute('aria-pressed',index===look.record.selected);
   }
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
  const [modelKey,...labels]=models[key]??[];
  if(!labels[record.model])record.model=0;
  const uniformFields=(shader?.sliders??[]).map(field=>({...field,name:'uniform:'+field.name,label:field.name}));
  const fields=[...common,...(builtIn[key]??[]),...uniformFields];
  const values={};
  const choices=key==='file:presets/perlin-current.js'
   ? [...variations,{...variations[0],label:'Papel escuro',icon:'M5 2H14L19 7V22H5Z M14 2V8H19 M9 13H15 M9 17H13',native:{darkPaper:1}}] : variations;
  let color;
  if(randomizeLook){
   const previousStyle=active?.record.selected??record.selected;
   record.selected=randomItem(choices.map((_,index)=>index).filter(index=>index!==previousStyle));
   if(labels.length)record.model=Math.floor(Math.random()*labels.length);
   color=randomItem(shuffleColors.filter(option=>option.palette!==palette.value||
    (option.palette==='custom'&&option.tint!==tint.value)));
  }
  const options=modelOptions(key,labels,record,randomizeLook);
  function load(){
   const variation=choices[record.selected]??choices[0];
   if(modelKey)values[modelKey]=options.value;
   const local=record.edits[record.selected];
   fields.forEach((field,index)=>{
    const baseline=variation.common[index]??variation.native?.[field.name]??(field.value+variation.shape*(field.max-field.min));
    const value=local?.[field.name]??baseline;
    const steps=Math.round((value-field.min)/field.step);
    values[field.name]=clamp(Number((field.min+steps*field.step).toFixed(8)),field.min,field.max);
   });
  }
  load();
  const introColors=!randomizeLook&&key==='file:presets/terrain-history.js'&&document.documentElement.dataset.intro==='welcome';
  return {introColors,color,record,fields,values,models:labels,options,applyModel(){this.load();},variations:choices,load,persist(){
   if(!randomizeLook)save(storageKey,saved);
  },updateShader(){
   for(const field of shader?.sliders??[]){
    const name='uniform:'+field.name;
    const tuned=record.selected!==0||Object.hasOwn(record.edits[0]??{},name);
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
  quickAction(button,apply,()=>{
   apply();
   if(option.value==='custom')picker.open(button,tint.value);
  });
  colors.append(button);
 }
 function updateStage(event){
  if(active&&(event?.target===palette||event?.target===tint))active.introColors=false;
  for(const button of colors.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.palette===palette.value);

  colors.style.setProperty('--swatch',tint.value);
  colorButton.style.setProperty('--picker-color',tint.value);
  currentColor.textContent=tint.value.toUpperCase();
  $('stage-tint-field').hidden=palette.value!=='custom';
  $('stage-tempo-value').value=Number(tempo.value).toFixed(2)+'×';
  refreshFilter();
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
 return {bind,activate,refreshFilter,get reactivity(){return active?.values.reactivity??1;},get speed(){return Number(tempo.value)*(active?.values.motion??1);}};
})();
