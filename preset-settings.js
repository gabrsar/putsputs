const PresetSettings=(()=>{
 const $=id=>document.getElementById(id);
 const panel=$('preset-parameters'),stage=$('stage'),palette=$('stage-palette'),tint=$('stage-tint'),tempo=$('stage-tempo');
 const storageKey='avs-preset-looks-v1',stageKey='avs-stage-look-v1';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const saved=read(storageKey,{});
 let active;
 const slider=(name,label,min,max,step,value)=>({name,label,min,max,step,value});
 const common=[
  slider('motion','Velocidade do preset',.25,2,.05,1),
  slider('light','Luminosidade do preset',.4,1.6,.05,1),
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
  'file:presets/terrain-history.js':['terrainMode','Original','Aurora','Tempestade','Espiral','Espelhado'],
  'file:presets/vfd-observatory.js':meters,
  'file:presets/vfd-pixel-matrix.js':meters,
  'file:presets/kaleido-silk.js':['silkMode','Original','9×','5×','12×'],
  'file:presets/embroidery-hoop.js':['stitchMode','Original','Flor'],
  'file:presets/shader-aperture-run.js':['model','3×','2×','6×','4×','12×']
 };
 const variations=[
  {label:'Original',icon:'M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z', common:[1,1,1,0,1], shape:0},
  {label:'Calma',icon:'M2 9Q7 5 12 9T22 9M2 15Q7 11 12 15T22 15', common:[.55,.85,.8,-10,.75], shape:-.22},
  {label:'Viva',icon:'M14 2 4 14H11L10 22 20 10H13Z', common:[1.2,1.1,1.35,20,1.25], shape:.22},
  {label:'Noturna',icon:'M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z', common:[.8,.65,.9,-45,.9], shape:-.12},
  {label:'Prismática',icon:'M12 3 22 20H2Z M2 14 10 11 22 12 M10 11 22 16', common:[1,1,1.15,95,1.1], shape:.12}
 ];
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

 function refreshFilter(){
  const look=active?.values;
  const brightness=(Number($('visual-brightness').value)||1)*(look?.light??1);
  const filters=[];
  if(brightness!==1)filters.push('brightness('+brightness+')');
  // Keep the opening terrain's blue-to-red cue independent of saved color filters.
  if(active?.introColors){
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

 function activate(look){
  active=look;
  panel.replaceChildren();
  const choice=document.createElement('select'),row=document.createElement('label');
  row.className='field';
  row.append('Estilo',choice);
  look.variations.forEach(({label},index)=>choice.add(new Option(label,index)));
  choice.value=look.record.selected;
  const quick=$('quick-variation');
  const restoreFocus=quick.contains(document.activeElement);
  quick.replaceChildren(...look.variations.map(({label,icon},index)=>{
   const button=quickButton(label);
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');
   svg.setAttribute('aria-hidden','true');
   const path=document.createElementNS(svg.namespaceURI,'path');
   path.setAttribute('d',icon);
   svg.append(path);
   button.prepend(svg);
   button.setAttribute('aria-pressed',index===Number(choice.value));
   button.onclick=()=>{if(index!==Number(choice.value))applyVariation(index);};
   return button;
  }));
  if(restoreFocus)quick.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  choice.onchange=()=>applyVariation(choice.value);
  function applyVariation(value){
   look.introColors=false;
   const focused=document.activeElement===choice;
   look.record.selected=Number(value);
   look.load();
   look.persist();
   activate(look);
   if(focused)panel.querySelector('select').focus({preventScroll:true});
  };
  panel.append(row);
  const modelGroup=$('quick-model');
  modelGroup.parentElement.hidden=!look.models.length;
  modelGroup.replaceChildren(...look.models.map((label,index)=>{
   const button=quickButton(label);
   button.setAttribute('aria-pressed',index===look.record.model);
   button.onclick=()=>{
    look.record.model=index;
    look.load();
    look.persist();
    for(const item of modelGroup.children)item.setAttribute('aria-pressed',item===button);
   };
   return button;
  }));
  for(const field of look.fields){
   const label=document.createElement('label'),input=document.createElement(field.options?'select':'input');
   label.className='field';
   label.append(field.label??field.name);
   let output;
   if(field.options){
    field.options.forEach((name,index)=>input.add(new Option(name,index)));
    input.value=look.values[field.name];
   }else{
    output=document.createElement('output');
    Object.assign(input,{type:'range',min:field.min,max:field.max,step:field.step,value:look.values[field.name]});
    output.value=input.value+(field.name==='growth'?'×':'');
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
   panel.append(label);
  }
  const reset=document.createElement('button');
  reset.type='button';reset.className='text-button';reset.textContent='Restaurar variação';
  reset.onclick=()=>{delete look.record.edits[choice.value];look.load();look.persist();activate(look);panel.lastElementChild.focus();};
  panel.append(reset);
  refreshFilter();
 }

 function bind(key,shader){
  const record=saved[key]??={selected:0,edits:{}};
  const [modelKey,...labels]=models[key]??[];
  if(!labels[record.model])record.model=0;
  const uniformFields=(shader?.sliders??[]).map(field=>({...field,name:'uniform:'+field.name,label:field.name}));
  const fields=[...common,...(builtIn[key]??[]),...uniformFields];
  const values={};
  const choices=key==='file:presets/perlin-current.js'
   ? [...variations,{...variations[0],label:'Papel escuro',icon:'M5 2H14L19 7V22H5Z M14 2V8H19 M9 13H15 M9 17H13',native:{darkPaper:1}}] : variations;
  function load(){
   const variation=choices[record.selected]??choices[0];
   if(modelKey)values[modelKey]=record.model;
   const local=record.edits[record.selected];
   fields.forEach((field,index)=>{
    const baseline=variation.common[index]??variation.native?.[field.name]??(field.value+variation.shape*(field.max-field.min));
    const value=local?.[field.name]??baseline;
    const steps=Math.round((value-field.min)/field.step);
    values[field.name]=clamp(Number((field.min+steps*field.step).toFixed(8)),field.min,field.max);
   });
  }
  load();
  const introColors=key==='file:presets/terrain-history.js'&&document.documentElement.dataset.intro==='welcome';
  return {introColors,record,fields,values,models:labels,variations:choices,load,persist:()=>save(storageKey,saved),updateShader(){
   for(const field of shader?.sliders??[]){
    const name='uniform:'+field.name;
    const tuned=record.selected!==0||Object.hasOwn(record.edits[0]??{},name);
    shader.set(field,tuned?values[name]:field.value);
   }
  }};
 }

 const stageLook=read(stageKey,{});
 palette.value=stageLook.palette||'original';
 if(!palette.value)palette.value='original';
 if(stageLook.tint)tint.value=stageLook.tint;
 if(stageLook.tempo)tempo.value=stageLook.tempo;
 const colors=$('quick-colors');
 for(const option of palette.options){
  const button=quickButton(option.textContent);
  button.dataset.palette=option.value;
  button.onclick=()=>{
   palette.value=option.value;
   palette.dispatchEvent(new Event('input',{bubbles:true}));
   palette.dispatchEvent(new Event('change',{bubbles:true}));
   if(option.value==='custom')colorPicker.click();
  };
  colors.append(button);
 }
 const colorPicker=document.createElement('input');
 colorPicker.type='color';
 colorPicker.setAttribute('aria-label','Uma cor');
 for(const type of ['input','change'])colorPicker.addEventListener(type,()=>{
  tint.value=colorPicker.value;
  tint.dispatchEvent(new Event(type,{bubbles:true}));
 });
 colorPicker.tabIndex=-1;
 colorPicker.setAttribute('aria-hidden','true');
 colors.append(colorPicker);
 function updateStage(event){
  if(active&&(event?.target===palette||event?.target===tint))active.introColors=false;
  for(const button of colors.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.palette===palette.value);

  colorPicker.value=tint.value;
  colors.style.setProperty('--swatch',tint.value);
  $('stage-tint-field').hidden=palette.value!=='custom';
  $('stage-tempo-value').value=Number(tempo.value).toFixed(2)+'×';
  refreshFilter();
 }
 for(const field of [palette,tint,tempo]){
  field.addEventListener('input',updateStage);
  field.addEventListener('change',()=>save(stageKey,{palette:palette.value,tint:tint.value,tempo:tempo.value}));
 }
 updateStage();
 return {bind,activate,refreshFilter,get reactivity(){return active?.values.reactivity??1;},get speed(){return Number(tempo.value)*(active?.values.motion??1);}};
})();
