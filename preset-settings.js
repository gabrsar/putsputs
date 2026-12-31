const PresetSettings=(()=>{
 const $=id=>document.getElementById(id);
 const panel=$('preset-parameters'),stage=$('stage'),palette=$('stage-palette'),tint=$('stage-tint'),tempo=$('stage-tempo');
 const storageKey='avs-preset-looks-v1',stageKey='avs-stage-look-v1';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 const saved=read(storageKey,{});
 const fieldParam=name=>name.startsWith('uniform:')?'uniform-'+name.slice(8):'adjust-'+name;
 function bridgeEffects(id){
  const coil=Number([2,3,5].includes(id));
  return {'uniform:trackCoil':coil,'uniform:trackWarm':coil,'uniform:trackPeriod':28,
   'uniform:trackPeriod2':id>=4?21:28,'uniform:trackGap':id>=4?1:0};
 }
 function restoreLink(key,params,legacyModel){
  incoming={key,params,legacyModel};
  const style=params.get('stage-style');
  if(/^[0-4]$/.test(style)){
   stageLook.style=Number(style);
   const level=variations[stageLook.style].level,amount=params.get('stage-intensity');
   if(level&&/^([0-9]{1,2}|100)$/.test(amount))(stageLook.levels??={})[level]=Number(amount);
  }
  const color=params.get('stage-palette'),hex=params.get('stage-tint');
  if(PresetModes.palettes.includes(color))stageLook.palette=palette.value=color;
  if(/^#[a-f0-9]{6}$/i.test(hex))stageLook.tint=tint.value=hex;
  if(color==='dither'){
   const pattern=params.get('dither-pattern'),count=Number(params.get('dither-count'));
   if(ditherPatterns.some(([id])=>id===pattern))stageLook.ditherPattern=ditherSelect.value=pattern;
   if(inks[count]){
    stageLook.ditherCount=count;
    for(const [name] of inks[count]){
     const ink=params.get('dither-'+name);
     if(/^#[a-f0-9]{6}$/i.test(ink))stageLook[name]=ink;
    }
   }
  }
  const light=params.get('stage-lighting');
  if(['normal','dark','night'].includes(light))stage.dataset.lighting=stageLook.lighting=lighting.value=light;
  const speed=params.get('stage-tempo');
  if(speed&&Number.isFinite(Number(speed)))stageLook.tempo=tempo.value=String(clamp(Number(speed),Number(tempo.min),Number(tempo.max)));
 }
 function writeLink(key,params){
  if(!key||active?.key!==key)return;
  if(active.options.rows.some(row=>row.length>1)||active.options.effects.length)
   params.set('variant',active.options.value);
  const style=active.variations[active.selectedStyle];
  params.set('stage-style',style.local?style.id:active.selectedStyle);
  const level=style.level;
  if(level)params.set('stage-intensity',stageLook.levels?.[level]??100);
  if(palette.value&&!(stageLook.palette==='dynamic'&&!active.elementColors&&palette.value==='original'))params.set('stage-palette',palette.value);
  if(palette.value==='custom')params.set('stage-tint',tint.value);
  if(palette.value==='dither'){
   const count=stageLook.ditherCount??2;
   params.set('dither-pattern',ditherSelect.value);
   params.set('dither-count',count);
   for(const [name,fallback] of inks[count]??inks[2])params.set('dither-'+name,stageLook[name]??fallback);
  }
  params.set('stage-lighting',lighting.value);
  params.set('stage-tempo',tempo.value);
  active.writeFields(params);
 }
 // Carry the two braziers' own sliders into the shared fire preset once.
 for(const [slug,names] of [['doom-fire',['flameTurbulence','heatLoss','emberRate']],['fire-pilot',['emberFuel','emberBass']]]){
  const legacy=saved['file:presets/'+slug+'.js'];
  if(!legacy?.edits)continue;
  const fire=saved['file:presets/shader-fire.js']??={edits:{}};
  if(fire[slug+'Imported'])continue;
  for(const [style,edits] of Object.entries(legacy.edits)){
   for(const name of names)if(edits[name]!=null)(fire.edits[style]??={})[name]??=edits[name];
  }
  fire[slug+'Imported']=true;
 }
 const legacyBoard=saved['file:presets/fenolite.js'];
 if(legacyBoard?.edits){
  const vfd=saved['file:presets/vfd.js']??={edits:{}};
  if(!vfd.fenoliteImported){
   for(const [style,edits] of Object.entries(legacyBoard.edits)){
    for(const [name,value] of Object.entries(edits))if(name.startsWith('led'))(vfd.edits[style]??={})[name]??=value;
   }
   vfd.fenoliteImported=true;
  }
 }
 const stageLook=read(stageKey,{});
 // The home page and its tutorial start with the original stage. Leave stored
 // settings intact for preset links, including the compact ?p= form.
 const entryParams=window.PutsLinkCode?.read().searchParams??new URLSearchParams(location.search);
 if(!entryParams.get('preset')){
  for(const key of ['palette','style','lighting','tempo'])delete stageLook[key];
 }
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
 const paletteTransfer=[...document.querySelector('#stage-colorize feComponentTransfer').children];
 const linearTable=Array(3).fill([0,.25,.5,.75,1]).flat();
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const ditherPatterns=[['bayer','Bayer 4×4'],['fine','Bayer fino'],['dots','Pontos'],['lines','Linhas'],['diagonal','Diagonal'],['cross','Trama cruzada'],['noise','Ruído fixo'],['drift','Diagonal em movimento'],['rain','Chuva de pontos'],['grain','Grão animado']];
 const ditherSelect=document.createElement('select');
 ditherSelect.id='stage-dither-pattern';
 for(const [value,label] of ditherPatterns)ditherSelect.add(new Option(label,value));
 ditherSelect.value=ditherPatterns.some(([id])=>id===stageLook.ditherPattern)?stageLook.ditherPattern:'bayer';
 const ditherImage=document.querySelector('#stage-dither feImage');
 let ditherPreview,ditherTimer=0,ditherPhase=0,ditherSignature='';
 const tileSize=kind=>kind==='fine'?2:kind==='bayer'?4:8;
 function threshold(kind,x,y,size,phase){
    const xx=(x+phase)%size,yy=(y+phase)%size;
    let n;
    if(kind==='bayer')n=(bayer[y*4+x]+.5)/16;
    else if(kind==='fine')n=([0,2,3,1][y*2+x]+.5)/4;
    else if(kind==='dots'||kind==='rain')n=Math.min(1,Math.hypot(xx-3.5,yy-3.5)/5);
    else if(kind==='lines')n=(y+.5)/size;
    else if(kind==='diagonal'||kind==='drift')n=((xx+y)%size+.5)/size;
    else if(kind==='cross')n=(Math.min(x,y,size-1-x,size-1-y)+.5)/4;
    else {const seed=Math.sin((x+1)*127.1+(y+1)*311.7+phase*74.7)*43758.5453;n=seed-Math.floor(seed);}
    return n;
 }
 // Two and three tones use luminance. Four inks use subtractive overprints.
 const inks={
  2:[['ditherDark','#000000','Sombras'],['ditherLight','#ffffff','Luzes']],
  3:[['triDark','#000000','Sombras'],['triMid','#808080','Meios-tons'],['triLight','#ffffff','Luzes']],
  4:[['inkK','#000000','Preto'],['inkM','#ff00ff','Magenta'],['inkC','#00ffff','Ciano'],['inkY','#ffff00','Amarelo']]
 };
 let modePreview;
 const inkCount=()=>modePreview??([3,4].includes(stageLook.ditherCount)?stageLook.ditherCount:2);
 const composite=document.querySelector('#stage-dither feComposite');
 const transfer=composite.nextElementSibling;
 const binary=transfer.cloneNode(true);
 const encodeRGB=document.createElementNS(composite.namespaceURI,'feColorMatrix');
 // Pack the three threshold bits into one of eight evenly spaced lookup indices.
 encodeRGB.setAttribute('values','0.571429 0.285714 0.142857 0 0 '.repeat(3)+'0 0 0 1 0');
 function overprints([k,m,c,y]){
  const multiply=(a,b)=>'#'+[1,3,5].map(i=>{
   const value=hex=>parseInt(hex.slice(i,i+2),16);
   return Math.round(value(a)*value(b)/255).toString(16).padStart(2,'0');
  }).join('');
  // Shared ink goes to K. Where all channels are bright, leave the paper bare.
  return [k,multiply(c,m),multiply(c,y),c,multiply(m,y),m,y,'#ffffff'];
 }
 const ditherPreviewImages=new Map(),ditherCanvasPalettes=new WeakMap();
 let ditherPreviewPalette='',ditherPreviewColors=[];
 function createDitherPreview(ctx,kind,count){
  const size=tileSize(kind),image=ctx.createImageData(40,32);
  const {data}=image;
  for(let y=0;y<32;y++)for(let x=0;x<40;x++){
   const t=threshold(kind,x%size,y%size,size,0),light=.08+.84*x/39;
   let index=Math.floor(light*(count-1)+t);
   if(count===4){
    const r=light+t>=1,g=y/32+t>=1,b=1-light+t>=1;
    index=4*r+2*g+Number(b);
   }
   const color=ditherPreviewColors[index],pixel=(y*40+x)*4;
   data[pixel]=color>>>16;
   data[pixel+1]=(color>>>8)&255;
   data[pixel+2]=color&255;
   data[pixel+3]=255;
  }
  return image;
 }
 function syncDither(){
  const count=inkCount(),tones=inks[count],cmyk=count===4;
  const colors=tones.map(([key,fallback])=>stageLook[key]||fallback);
  const table=cmyk?overprints(colors):colors;
  const levels=cmyk?2:count;
  composite.setAttribute('in',cmyk?'SourceGraphic':'gray');
  composite.setAttribute('k2',(levels-1)/levels);
  composite.setAttribute('k3',1/levels);
  composite.setAttribute('k4',0);
  if(cmyk&&!binary.parentNode)transfer.before(binary,encodeRGB);
  if(!cmyk&&binary.parentNode){binary.remove();encodeRGB.remove();}
  Array.from(transfer.children).forEach((channel,i)=>{
   channel.setAttribute('tableValues',table.map(hex=>parseInt(hex.slice(1+i*2,3+i*2),16)/255).join(' '));
  });
  // Both pickers share the same thumbnails. Pattern selection only changes
  // the pressed state because the thumbnail colors depend on the ink table.
  const previewPalette=count+':'+table.join(',');
  if(previewPalette!==ditherPreviewPalette){
   ditherPreviewPalette=previewPalette;
   ditherPreviewColors=table.map(hex=>parseInt(hex.slice(1),16));
   ditherPreviewImages.clear();
  }
  for(const picker of document.querySelectorAll('.dither-picker')){
   for(const mode of picker.querySelectorAll('[data-inks]')){
    mode.setAttribute('aria-pressed',String(+mode.dataset.inks===(stageLook.ditherCount??2)));
   }
   picker.querySelectorAll('input').forEach((input,i)=>{
    input.hidden=i>=count;
    if(input.hidden)return;
    input.value=colors[i];
    input.setAttribute('aria-label',tones[i][2]);
   });
   for(const button of picker.querySelectorAll('[data-pattern]')){
    const kind=button.dataset.pattern;
    button.setAttribute('aria-pressed',String(kind===ditherSelect.value));
    const canvas=button.firstChild;
    if(ditherCanvasPalettes.get(canvas)===previewPalette)continue;
    const ctx=canvas.getContext('2d');
    let image=ditherPreviewImages.get(kind);
    if(!image){
     image=createDitherPreview(ctx,kind,count);
     ditherPreviewImages.set(kind,image);
    }
    ctx.putImageData(image,0,0);
    ditherCanvasPalettes.set(canvas,previewPalette);
   }
  }
 }
 syncDither();
 function paintDither(){
  const kind=ditherPreview??ditherSelect.value,animated=['drift','rain','grain'].includes(kind)&&!reducedMotion.matches&&!$('reduce-stage-motion')?.checked;
  const phase=animated?ditherPhase:0,size=tileSize(kind);
  const signature=kind+':'+phase;
  if(signature!==ditherSignature){
   ditherSignature=signature;
   const pixels=[];
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const n=threshold(kind,x,y,size,phase);
    const v=Math.max(2,Math.min(253,Math.round(n*255)));
    pixels.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="rgb(${v},${v},${v})"/>`);
   }
   ditherImage.setAttribute('width',size);ditherImage.setAttribute('height',size);
   ditherImage.setAttribute('href','data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'">'+pixels.join('')+'</svg>'));
  }
  if(animated&&visiblePalette()==='dither'&&!document.hidden){
   if(!ditherTimer)ditherTimer=setTimeout(()=>{ditherTimer=0;ditherPhase++;paintDither();},kind==='grain'?100:160);
  }else{clearTimeout(ditherTimer);ditherTimer=0;}
 }
 ditherSelect.addEventListener('change',()=>{
  stageLook.ditherPattern=ditherSelect.value;save(stageKey,stageLook);paintDither();
  document.dispatchEvent(new Event('avs-look-change'));
 });
 document.addEventListener('visibilitychange',paintDither);
 window.StageDither={createPicker(trigger){
  const wrap=document.createElement('div');wrap.className='dither-picker';
  const list=document.createElement('div');list.className='dither-pattern-list';
  wrap.append(list);
  function apply(){
   palette.value='dither';
   for(const event of ['input','change'])palette.dispatchEvent(new Event(event,{bubbles:true}));
   syncDither();
  }
  for(const [id,label] of ditherPatterns){
   const b=document.createElement('button');b.type='button';b.dataset.pattern=id;
   b.setAttribute('aria-label',label);
   const canvas=document.createElement('canvas');canvas.width=40;canvas.height=32;b.append(canvas);
   if(['drift','rain','grain'].includes(id))b.className='moving-pattern';
   quickHover.bind(b,()=>{
    ditherPreview=id;
    palettePreview='dither';
    updatePalette(false);
   },()=>{
    ditherPreview=undefined;
    palettePreview=undefined;
    updatePalette(false);
   },{immediate:true});
   b.onclick=()=>{
    ditherSelect.value=id;ditherSelect.dispatchEvent(new Event('change',{bubbles:true}));
    apply();
    clearQuickPreview();
   };
   list.append(b);
  }
  const modes=document.createElement('div');modes.className='dither-modes';
  for(const count of [2,3,4]){
   const mode=document.createElement('button');mode.type='button';mode.dataset.inks=count;
   mode.textContent=count===4?'4 · CMYK':count+' cores';
   quickHover.bind(mode,()=>{
    modePreview=count;palettePreview='dither';
    syncDither();updatePalette(false);
   },()=>{
    modePreview=undefined;palettePreview=undefined;
    syncDither();updatePalette(false);
   },{immediate:true});
   mode.onclick=()=>{stageLook.ditherCount=count;clearQuickPreview();apply();};
   modes.append(mode);
  }
  wrap.append(modes);
  const controls=document.createElement('div');controls.className='dither-tones';
  for(let i=0;i<4;i++){
   const input=document.createElement('input');input.type='color';
   input.oninput=()=>{
    const [key]=inks[inkCount()][i];
    stageLook[key]=input.value;
    if(palette.value!=='dither')apply();
    else syncDither();
   };
   input.onchange=()=>{save(stageKey,stageLook);document.dispatchEvent(new Event('avs-look-change'));};
   controls.append(input);
  }
  const reset=document.createElement('button');reset.type='button';reset.textContent='↺';
  reset.setAttribute('aria-label','Restaurar cores deste modo');
  reset.onclick=()=>{for(const [key] of inks[inkCount()])delete stageLook[key];apply();};
  controls.append(reset);wrap.append(controls);
  if(trigger){
   wrap.classList.add('quick-dither-patterns');
   let closeTimer;
   const show=open=>{
    clearTimeout(closeTimer);
    if(!open&&(ditherPreview!==undefined||modePreview!==undefined)&&wrap.matches(':hover'))clearQuickPreview();
    wrap.hidden=!open;
    if(open){
     const box=trigger.parentElement.getBoundingClientRect();
     // Convert viewport distances to the picker's local layout units.
     const scale=wrap.currentCSSZoom||1;
     const above=(box.top-8)/scale,below=(innerHeight-box.bottom-8)/scale;
     wrap.classList.toggle('below',above<wrap.scrollHeight+2&&below>above);
     wrap.style.maxHeight=Math.max(above,below)+'px';
    }
    trigger.setAttribute('aria-expanded',String(open));
   };
   show(false);
   wrap.onpointerenter=()=>clearTimeout(closeTimer);
   trigger.onpointerenter=e=>{if(e.pointerType==='mouse')show(true);};
   trigger.addEventListener('click',()=>show(true));
   trigger.onkeydown=e=>{if(e.key==='ArrowUp'){e.preventDefault();show(true);list.querySelector('[aria-pressed=true]').focus();}};
   const inside=node=>node instanceof Node&&(trigger.contains(node)||wrap.contains(node));
   for(const el of [trigger,wrap]){
    el.onpointerleave=e=>{if(e.pointerType==='mouse'&&!inside(e.relatedTarget))closeTimer=setTimeout(()=>show(false),160);};
    el.onfocusout=e=>{if(e.relatedTarget&&!inside(e.relatedTarget))show(false);};
   }
   document.addEventListener('pointerdown',e=>{if(!inside(e.target))show(false);},true);
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!wrap.hidden){show(false);trigger.focus();}});
  }
  queueMicrotask(syncDither);
  return wrap;
 }};
 const paletteMatrices={
  original:[1,0,0,0,1,0,0,0,1],
  gray:[.2126,.7152,.0722,.2126,.7152,.0722,.2126,.7152,.0722],
  sepia:[.393,.769,.189,.349,.686,.168,.272,.534,.131]
 };
 let paletteFrame=0,presentedPalette=[...paletteMatrices.original,0,...linearTable],paletteDestination,palettePreview,modelFrame;

 function showIntroColors(){
  return active?.introColors&&!active.previewingStyle&&palettePreview===undefined;
 }

 function visiblePalette(){
  return showIntroColors()?'original':palettePreview??palette.value;
 }

 // Interpolate both the mixing matrix and the three tone curves. Identity
 // curves keep the old matrix-only filters exact during interrupted previews.
 function targetPalette(){
  const mode=active?.modes.colors.get(visiblePalette());
  const base=mode?.native?paletteMatrices.original:mode?.table?paletteMatrices.gray:baseMatrix();
  return [...base.slice(0,9),base[9]??0,...(mode?.table??linearTable)];
 }
 function baseMatrix(){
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
  if(active?.values.paletteMode)animate=false;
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
   // Positive and negative prints cross neutral gray at mid-fade. Stagger
   // the channels so the drawing stays legible while the paper changes.
   const reverse=(from[10]-from[14])*(target[10]-target[14])<0;
   presentedPalette=target.map((v,i)=>{
    if(!reverse||i<10)return mix(from[i],v,weight);
    const phase=Math.floor((i-10)/5)*.16;
    return mix(from[i],v,ease(clamp((progress-phase)/.68,0,1)));
   });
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

 function afterDraw(canvas,direct,tier=3){
  if(window.AvsPreviews?.pendingShot)window.AvsPreviews.capture(active?.key,direct?stage.querySelector('.direct-webgl-stage')||canvas:canvas);
  if(window.ControlStudio?.pendingShot)window.ControlStudio.afterFrame(direct?stage.querySelector('.direct-webgl-stage')||canvas:canvas);
  if(!active?.modelChanged())return;
  active.commitModel();
  refreshFilter();
  if(reducedMotion.matches||$('reduce-stage-motion')?.checked||!canvas.width||!canvas.height)return;

  // Copy the outgoing model before the WebGL drawing buffer is presented.
  const webgl=direct?stage.querySelector('.direct-webgl-stage'):null;
  const source=webgl??canvas;
  const maxPixels=tier===0?640*360:tier===1?1280*720:2073600;
  const scale=Math.min(1,Math.sqrt(maxPixels/(source.width*source.height)));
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
 // Keep a*² + q² ≤ 1, rounding toward zero on the hundredth grid.
 function limitPartner(value,partner){
  const limit=Math.floor(Math.sqrt(Math.max(0,10000-Math.round(value*100)**2)))/100;
  return Math.max(-limit,Math.min(limit,partner));
 }
 const common=[
  slider('motion','Velocidade do preset',.25,2,.05,1),
  slider('light','Luminosidade do preset',.01,1.6,.01,1),
  slider('saturation','Saturação',0,1.8,.05,1),
  slider('hue','Rotação de matiz',-180,180,5,0),
  slider('reactivity','Resposta à música',.35,1.75,.05,1)
 ];
 const tubeChoice=(name,label,options,value=0)=>({name,label,options,min:0,max:options.length-1,step:1,value});
 const opticalSlider=(name,label,step=.05)=>({...slider(name,label,0,2,step,1),bounded:true,fixedDefault:true});
 const meshPatterns=['Automática','Losangos','Retangular','Hexagonal'];
 const contextualFocus=new Set(['tubeFocus','focalPlane']);
 const vuMask=tubeChoice('vuMask','Máscara do VU',['Máscara original','Meia-lua','Degraus','Janela','Arco duplo']);
 const ledFields=[
   {...tubeChoice('ledDark','Iluminação da placa',['Luzes acesas','Escuro']),fixedDefault:true,
    hint:'Apaga a luz do ambiente e mantém os LEDs acesos conforme a música.'},
   {...slider('ledGain','Sensibilidade',.1,4,.05,1.4),unit:'×',bounded:true,fixedDefault:true,
    hint:'Ajusta a resposta dos LEDs ao volume do áudio.'},
   {...tubeChoice('ledMode','Leitura',['Barra de pico','Ponto · média']),fixedDefault:true,
    hint:'Mostra os picos como uma barra ou o nível médio como um ponto.'},
   {...tubeChoice('ledTest','Fonte',['Áudio','Teste manual']),fixedDefault:true,
    hint:'Use o áudio ao vivo ou escolha um nível para testar os dois canais.'},
   {...slider('ledDb','Nível de teste',-21,5,1,3),unit:' dB',bounded:true,fixedDefault:true,
    hint:'Aplica o mesmo nível de teste aos canais L e R.'},
   {...slider('ledZoom','Ampliação',.65,3,.05,1),unit:'×',bounded:true,fixedDefault:true,
    hint:'Aproxima ou afasta a placa.'},
   {...slider('ledAngle','Paralaxe',0,1,.05,.65),bounded:true,fixedDefault:true,
    hint:'Regula a inclinação ao mover o ponteiro. Arraste a placa para girar e clique para voltar.'},
   {...slider('ledGlow','Halo',0,2,.05,1),unit:'×',bounded:true,fixedDefault:true,
    hint:'Ajusta a luz difusa em torno dos LEDs acesos.'}
  ];
 const tubeFields=[
  tubeChoice('tubeCamera','Câmera',['Fixa','VFD Rithym']),
  tubeChoice('tubeInspect','Detalhe fixo',['Plano geral','1','2','3','4','5']),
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
  tubeChoice('tubeZoom','Zoom',['100%','50%','25%','150%','200%','300%','65%','75%','85%'],8),
  tubeChoice('tubeSDR','HDR',['Ativar HDR','Usar SDR']),
  tubeChoice('tubeFace','Carcaça',['Original','Aço escovado','Madeira','Plástico','Acrílico','Metal pintado','Sem carcaça']),
  slider('tubeBacklight','Luz de fundo',0,1,.05,0),
  slider('tubeRim','Brilho da borda',0,1.5,.05,.55),
  slider('tubePower','Emissão',0,5,.1,2.5),
  slider('tubeExposure','Exposição',.15,2,.05,1),
  slider('tubeHDR','Pico HDR',1,8,.25,6),
  slider('tubeGain','Sensibilidade',.1,2.5,.05,1),
  slider('tubePersistence','Persistência',.25,4,.05,1),
  tubeChoice('tubeControls','Controles do aparelho',['Ocultos','Visíveis'],1),
  tubeChoice('tubeFocus','Plano focal',['Automático','Fósforo','Grade elétrica','Vidro','Manual']),
  opticalSlider('tubeFocusDistance','Distância de foco',.01),
  opticalSlider('tubeAperture','Abertura'),
  tubeChoice('tubeMesh','Malha da grade',meshPatterns),
  opticalSlider('tubeInkSpread','Expansão do depósito'),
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
 const cassiniScenes=[
  ['auto','Filme contínuo'],
  ['daphnis','Dáfnis'],
  ['equinox','Equinócio em Keeler'],
  ['pandora','Pandora'],
  ['prometheus','Prometeu e o anel F'],
  ['hyperion','Hipérion'],
  ['enceladus','Jatos de Encélado'],
  ['ice','Poeira do anel E'],
  ['janus','Ondas de Jano'],
  ['seismic','Sismologia do anel C'],
  ['propeller','Hélice de Blériot'],
  ['star','Ocultação de Aldebarã'],
  ['polar','Polo norte'],
  ['earth','A Terra à distância'],
  ['farewell','Despedida de Encélado'],
  ['transit','Trânsito sobre Saturno'],
  ['corrugation','Ondulações dos anéis C e D'],
  ['encke','Divisão de Encke'],
  ['spokes','Marcas radiais no anel B'],
  ['transmission','Luz transmitida']
 ];
 const anteseAppearance=name=>name==='palette'||name==='comic';
 function migrateAnteseAppearance(values){
  if(values?.palette!==6)return false;
  values.palette=5;values.comic=1;
  return true;
 }
 const builtIn={
  'file:presets/antese.js':[
   {...slider('palette','Esquema de cores',0,5,1,0),options:['Ícaro + VFD','Paper Day','Paper Night','P&B','Scientific Article','Legacy Software'],fixedDefault:true},
   {...slider('comic','Comic Sans',0,1,1,0),options:['Não','Sim'],effectSwitch:true,fixedDefault:true},
   {...slider('historySec','Memória visível',16,64,16,16),unit:' s',fixedDefault:true,bounded:true,
    hint:'Ajusta quantos segundos recentes aparecem nas leituras do histórico.'},
   {...slider('cutoffDb','Limiar espectral',-80,-6,1,-35),unit:' dB',fixedDefault:true,bounded:true,
    hint:'Marca o nível de corte por banda. Em Predomínio, define o nível total mínimo para votar. Em Sustentação, determina quando uma banda está ativa.'},
   {...slider('halo','Intensidade do halo',0,1.5,0.05,1),unit:'×',fixedDefault:true,bounded:true,
    hint:'Ajusta a luz difusa em torno dos traços.'},
   {...slider('cycles','Referência das voltas',0,1,1,0),options:['Por segundos','Por quatro pulsos'],fixedDefault:true}
  ],
  'file:presets/osc-afterimage.js':[
   {...slider('scopeWaveform','Forma de onda',0,4,1,0),options:['Automática','Quadrada','Triangular','Serra','Senoidal']},
   {...slider('scopeGain','Ganho vertical',0.25,2.5,0.05,1),unit:'×',fixedDefault:true,hint:'Ajusta a altura do traço do osciloscópio.'}
  ],
  'file:presets/overload.js':[{...slider('hudGain','Intensidade',.25,2,.05,1),unit:'×',bounded:true,fixedDefault:true}],
  'file:presets/black-box.js':[{...slider('hudGain','Intensidade',.25,2,.05,1),unit:'×',bounded:true,fixedDefault:true}],
  'file:presets/crossfire.js':[{...slider('hudGain','Intensidade',.25,2,.05,1),unit:'×',bounded:true,fixedDefault:true}],
  'file:presets/reator.js':[
   {...slider('reactorRail','Barra lateral',0,8,1,0),options:['Automática','Pente','Cascata','Espelho','Fósforo','Maré','Código','Órbita','Sismógrafo'],fixedDefault:true},
   {...slider('reactorGain','Ganho da resposta sonora',0.25,2.5,0.05,1),unit:'×',fixedDefault:true}
  ],
  'file:presets/aurum-vivo.js':[
   {...slider('flight','Navegação',0,2,1,0),options:['Passeio','Voo livre','Seguir ponte']},
   slider('travel','Velocidade',.2,3,.1,1),
   slider('groves','Densidade',.3,1,.05,1),
   slider('response','Resposta musical',0,2,.05,1),
   slider('radiance','Luz',.3,2,.05,1),
   slider('detail','Qualidade',.5,1,.05,1)
  ],
  'file:presets/shader-saturn.js':[
   // Preserve numeric IDs for existing scenes and older shared links.
   {...slider('saturnTrip','Viagem',0,5,1,5),options:['Expedição','Ring chase','Cassini trip','Ring calm trip','Ice Rider','Amaze trip']},
   {...slider('cassiniScene','Plano Cassini',0,cassiniScenes.length-1,1,0),options:cassiniScenes.map(([,label])=>label)},
   {...slider('saturnRaw','Câmera bruta ISS',0,1,1,0),options:['Não','Sim'],effectSwitch:true},
   {...slider('saturnNotes','Notas da missão',0,2,1,1),options:['Desligadas','Legendas','Ficha técnica']},
   {...slider('musicMode','Modo musical',0,6,1,1),options:['Natural','Scanner','Ressonância','LED Beacons','Vertex Symphony','Harmonic Ice','Tempestade']},
   {...slider('route','Rota da expedição',0,7,1,0),options:['Viagem automática','Voo pelos anéis','Órbita polar','Luas','Eclipse','Rasante polar','Aurora','Grande tempestade']},
   {...slider('lensZoom','Zoom da lente',.25,2,.01,1),suggestions:[.5,1,1.5,2]},
   slider('ringSpeed','Velocidade nos anéis (m/s)',1,26,.5,9),
   {...slider('ringDrive','Controle de velocidade',0,1,1,1),options:['Manual','Energia da música']},
   {...slider('vehicle','Veículo',0,3,1,0),options:['Automática','Explorer','Racing','Cassini']},
   {...slider('craftCamera','Câmera da nave',0,4,1,0),options:['Automática','Acompanhamento externo','Livre','Perseguição','Embarcada']},
   {...slider('cameraShield','Escudo da câmera',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('visor','HUD',0,3,1,1),options:['Desligado','Contextual','Completo','Minimalista']},
   {...slider('headlight','Farol',0,2,1,0),options:['Automático','Ligado','Desligado']},
   {...slider('units','Unidades',0,2,1,0),options:['Automáticas','Métricas','Imperiais']},
   {...slider('ship','Nave',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('scans','Varredura musical',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('warp','Dobra espacial',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('targets','Alvos',0,1,1,1),options:['Não','Sim'],effectSwitch:true},
   {...slider('flightStyle','Estilo de voo',0,2,1,2),options:['Contemplativa','Exploração','Cinematográfica']},
   {...slider('lighting','Iluminação',0,2,1,1),options:['Naturalista','Cinematográfica','Alto contraste']},
   {...slider('density','Densidade',0,2,1,1),options:['Normal','Alta','Extrema']},
   {...slider('fragments','Fragmentos',0,2,1,0),options:['Automático','Alto','Insano']},
   slider('iceDust','Poeira de gelo',0,2,.05,1),
   slider('iceFog','Névoa nos anéis',0,2,.05,1),
   {...slider('rockDetail','Detalhe do gelo',0,2,1,0),options:['Automático','Alto','Ultra']},
   {...slider('aurora','Aurora',0,2,1,2),options:['Desligada','Naturalista','Cinematográfica']},
   {...slider('scanStyle','Estilo da varredura',0,2,1,1),options:['Sutil','Adaptativo','Intenso']},
   {...slider('deepRate','Eventos distantes',0,2,1,0),options:['Raros','Ocasionais','Frequentes']}
  ],
  'file:presets/relativistic-odyssey.js':[
   {...slider('metricModel','Modelo físico',0,4,1,0),options:['Personalizado','Schwarzschild','Kerr','Reissner–Nordström','Kerr–Newman']},
   {...slider('opticalFilter','Filtro óptico',0,1,1,0),options:['Cinematics','Physical Realism']},
   {...slider('dilation','Dilatação do tempo',0,2,1,1),options:['Desligada','Ligada','Com relógios']},
   {...slider('spin','Rotação do buraco negro',-1,1,.01,0),simulationHint:'Inverta o sentido da rotação para mudar a assimetria da sombra.'},
   {...slider('charge','Carga elétrica',0,1,.01,0),simulationHint:'A carga reduz a sombra. A rotação e a carga dividem um limite comum.'},
   {...slider('magnetism','Campo magnético',0,1,.01,0),simulationHint:'O campo organiza o plasma em filamentos e concentra os jatos polares.'},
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
   slider('thickness','Espessura do disco',.4,2,.1,1),
   slider('heat','Temperatura',.5,1.6,.05,1),
   slider('echo','Ecos gravitacionais',0,3,.1,1),
   slider('syncEcho','Sincronizar ecos',0,1,1,1),
   slider('jets','Jatos polares',0,1,1,1),
   slider('grain','Grão',0,1,.05,.15),
   {...slider('diskPalette','Paleta do disco',0,2,1,0),options:['Automática','Âmbar','Azul Relativístico']},
   slider('density','Densidade do plasma',.1,3,.05,1),
   slider('transparency','Transparência',0,1,.05,.5),
   slider('illumination','Iluminação do disco',.1,3,.05,1),
   slider('exposure','Exposição',.2,3,.05,1),
   slider('adaptation','Tempo de adaptação',.2,8,.2,2),
   slider('shotDuration','Duração dos planos',30,240,5,90),
   slider('fov','Campo de visão',.6,1.6,.05,1),
   slider('cinematic','Intensidade cinematográfica',0,1,.05,1),
   {...slider('fallDuration','Duração da queda',0,3,1,0),options:['72 s','120 s','180 s','300 s']},
   {...slider('holdEnd','Ao final da queda',0,1,1,0),options:['Repetir','Permanecer no escuro']},
   {...slider('planets','Planetas e luas',0,2,1,0),options:['Automática','Não','Sim']},
   {...slider('ship','Nave de exploração',0,2,1,0),options:['Automática','Não','Sim']},
   {...slider('cockpit','Cabine',0,2,1,0),options:['Automática','Não','Sim']},
   {...slider('flightPath','Trajetória da câmera',0,6,1,0),options:['Do cenário','Câmera de bordo','Órbita polar','Voo de aproximação','Perseguir nave','Contemplativa','Queda além do horizonte']},
   {...slider('hudMode','Instrumentação',0,4,1,0),options:['Automático','Minimalista','Cinematográfico','Científico','Completo']},
   slider('hudLight','Intensidade do HUD',.15,1.5,.05,1),
   slider('projectionLevel','Projeção no vidro',0,1,.05,1),
   slider('jetLight','Intensidade dos jatos',0,3,.05,1),
   slider('collimation','Colimação dos jatos',.5,2,.05,1),
   slider('strands','Filamentos magnéticos',0,2,.05,1),
   slider('mountains','Altura das montanhas',0,1.8,.05,1),
   slider('oceanDistance','Distância do buraco negro',.7,1.6,.05,1),
   {...slider('supersample','Supersampling',0,2,1,0),options:['1×','1.25×','1.5×']},
   slider('glass','Reflexos no vidro',0,2,.05,1),
   slider('waves','Intensidade das ondas',0,2,.05,1),
   slider('plasmaResponse','Resposta do plasma',0,2,.05,1)
  ],
  'file:presets/shader-fractal-halo.js':[
   {...slider('gasPalette','Paleta',0,2,1,0),options:['Cinemática','Emissão','Original']},
   slider('camera','Movimento da câmera',0,1.5,.05,1),
   slider('stars','Campo estelar',0,2,.05,1),
   slider('core','Núcleo',0,2,.05,1),
   slider('echo','Ecos de luz',0,2,.05,1)
  ],
  'file:presets/shader-nebula-drift.js':[
   {...slider('gasPalette','Paleta',0,2,1,0),options:['Cinemática','Emissão','Violeta']},
   slider('flight','Velocidade da câmera',0,2.5,.05,1),
   slider('camera','Movimento da câmera',0,1.5,.05,1),
   slider('stars','Campo estelar',0,2,.05,1),
   slider('dust','Poeira interestelar',0,2,.05,1),
   slider('emission','Brilho do gás',0,2,.05,1),
   slider('echo','Ecos de luz',0,6,.05,1)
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
  'file:presets/shader-club-fog.js':[
   {...tubeChoice('laserVertical','Vertical',['Não','Sim']),effectSwitch:true,hint:'Sobe e desce a projeção. Combine com os outros eixos se quiser.'},
   {...tubeChoice('laserHorizontal','Horizontal',['Não','Sim']),effectSwitch:true,hint:'Desloca a projeção de um lado para o outro.'},
   {...tubeChoice('laserSpin','Spin',['Não','Sim']),effectSwitch:true,hint:'Gira a projeção inteira em torno do próprio centro.'},
   {...tubeChoice('laserBlackout','Fundo preto',['Não','Sim']),effectSwitch:true,fixedDefault:true,shortcut:false,
    hint:'Oculta a sala e mantém os feixes de laser visíveis.'},
   {...tubeChoice('laserStrobe','Estrobos de palco',['Não','Sim'],1),effectSwitch:true,fixedDefault:true,shortcut:false,
    hint:'Emite flashes brancos intensos. O DJ automático pode prolongar as sequências. Os estrobos ficam inativos com Fundo preto ou movimento reduzido.'},
   {...tubeChoice('laserDJ','DJ automático',['Não','Sim'],1),effectSwitch:true,fixedDefault:true,shortcut:false,
    hint:'Coordena os canhões de laser e as luzes com a música. Pode prolongar o estrobo nos picos.'}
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
   tubeChoice('analogInspect','Supermacro',['Não','Sim']),
   tubeChoice('focalPlane','Plano focal',['Automático','Plano de fundo','Plano frontal','Vidro','Manual']),
   opticalSlider('focusDistance','Distância de foco',.01),
   {...slider('focus','Abertura',0,2,.1,1),bounded:true},
   tubeChoice('mesh','Malha da grade',meshPatterns),
   opticalSlider('inkSpread','Expansão do depósito'),
   slider('trail','Persistência (ms)',15,400,1,48),
   slider('bloom','Halo',0,2,.1,1),
   slider('wear','Imperfeições',0,2,.1,1),
   slider('gain','Sensibilidade',.1,3,.05,1),
   slider('still','Movimento reduzido',0,1,1,0),
   vuMask
  ],
  'file:presets/vfd.js':[...tubeFields,vuMask,...ledFields],
  'file:presets/kaleido-liquid.js':[
   slider('mutation','Velocidade da mutação',.25,2,.05,1),
   slider('trail','Persistência dos rastros',.35,1.8,.05,1),
   slider('glow','Halo',0,1.5,.05,1)
  ],
  'file:presets/perlin-current.js':[
   slider('growth','Velocidade das fissuras',.1,5,.05,.75),
   {...slider('branchRate','Taxa de ramificação',0,6,.05,.4),unit:'/s',group:'motion'},
   slider('wash','Intensidade da tinta',.25,1.75,.05,1),
   {name:'darkPaper',label:'Papel',options:['Claro','Escuro'],min:0,max:1,step:1,value:1},
   {name:'inkPalette',label:'Paleta de tinta',options:['Neon','Pastel','Aurora','Brasa','Mineral'],min:0,max:4,step:1,value:0,group:'color'}
  ],
  'file:presets/cais-de-uma-lasca.js':[
   slider('passage','Velocidade da queda',0,1.35,.05,1),
   slider('afterglow','Sombra entre dobras',0,1.4,.05,1)
  ],
  'file:presets/quinta-fundicao.js':[
   slider('bank','Inclinação musical',0,1,.05,1),
   slider('descent','Velocidade da descida',0,2,1/60,1/3),
   slider('branches','Máximo de cópias',3,8,1,7),
   slider('delay','Tempo entre fornos',.65,1.6,.05,1),
   slider('eclipse','Sombra da comporta',0,1,.05,1)
  ],
  'file:presets/atelier.js':[
   {...slider('atelierSpeed','Velocidade',0,5,1,0),fixedDefault:true,
    hint:'O tempo indicado é para pintar. Depois, são 8 s para apreciar a obra e 2 s para virar a folha.',
    options:['1× · 600 s','2× · 300 s','5× · 120 s','10× · 60 s','0,5× · 20 min','0,1× · 100 min']},
   {...slider('atelierPainting','Pintura',0,10,1,0),fixedDefault:true,
    options:['Sequência automática','A Noite Estrelada','Mona Lisa','A Grande Onda de Kanagawa','O Grito',
     'O Nascimento de Vênus','Moça com Brinco de Pérola','Abaporu','O Beijo','A Criação de Adão','American Gothic']}
  ],
  'file:presets/embroidery-hoop.js':[slider('stitchSpeed','Velocidade do preenchimento',.25,3,.05,1)],
  'file:presets/terrain-history.js':[slider('lineGain','Brilho da linha musical',.25,2.5,.05,1.25)]
 };
 const meters=['meterMode','Barras','Linha','Espelhado'];
 let pendingUniform,incoming;
 const models={
  'file:presets/audio-only.js':['model','Só cor','Informações'],
  'file:presets/pipes.js':['model','Clássico','Neon','Cromado'],
  'file:presets/permanent-points.js':['model','Original','Livre'],
  'file:presets/shader-saturn.js':['model','Expedição','Observação'],
  'file:presets/relativistic-odyssey.js':['model','Relativistic Odyssey','Event Horizon','Accretion Storm','Tidal Graveyard','Photon Echoes','Ergosphere','Colossal','Polar orbiter + skim','Rasante no horizonte','Poking the bear with the short stick','Oceano Relativístico','Eclipse','A far away monster','Disk surfer',null,'Black hole scenery'],
  'file:presets/mograph.js':['model','Recursive Array','Contrafase','Metal','Fosco','Vidro','Monocromático',
   'Cubic Ocean','Helical Machine','Radial Bloom','Kinetic Lattice','Infinite Corridor','Morphing Swarm','Mechanical Mandala',
   'Dupla ramificação','Estrutura simples','Galeria','Fundo liso','Torção orbital','Espelhamento axial','Pendulum Choir'],
  'file:presets/science-chladni.frag':['model','Placa plana','Rosácea','Cúpula','Linhas de nível',null,null],
  'file:presets/science-duet.frag':['model','Dueto','Câmara de espelhos','Vórtice','Frentes de pressão',null,null],
  'file:presets/science-cochlea.frag':['model','Espiral','Náutilo','Dália',null,'Pérolas','Eco invertido'],
  'file:presets/zen-harmonics.frag':['model','Original','Leque de seda','Ondas cruzadas','Anéis','Ondas espelhadas','Seda diagonal','Anéis de interferência',null,null,'Vinheta',
    'Dunas de seda','Véus de aurora','Laço de maré','Flor de água','Espiral de névoa','Horizonte lunar'],
  'file:presets/voos-chase.js':["model", "Direção automática", "Ilhas flutuantes", "Perseguição", "Câmera lateral", "Frontal", "Plano geral", "Cerco de Véspera"],
  'file:presets/voos-road.js':["model", "Costa ao pôr do sol", "Metrópole", "Alpes", "Deserto", "Chuva noturna", "Clássico"],
  // Retired palette IDs 2 through 6 still occur in saved links.
  'file:presets/voos-dragon.js':['model','Caçada','Guardião',null,null,null,null,null,'Original','Vertigem'],
  'file:presets/motion-study-15.frag':['model','Uma minhoca','Duas minhocas'],
  'file:presets/motion-studies.frag':['model',
    null, null, null, null,
    '05 · Areia Suspensa', '06 · Maré de Latão', null, '08 · Escrita de Vento',
    null, null, '11 · Rente ao Mar', null,
    '13 · Ninho de Néon', '14 · Seda ao Luar', '15 · Pontes de Fótons', null,
    null, null, null, null,
    null, '22 · Cristais Errantes', null, null,
    '25 · Chuva de Âmbar', '26 · Rastros de Mercúrio', '27 · Catedral Infinita'
  ],
  'file:presets/zen-line-atlas.frag':['model', 'Seda âmbar', 'Cidade vertical', 'Órbitas de opala', 'Maré estelar', null, 'Meridianos', 'Fitas solares', 'Ponte de pérolas', 'Pincel de vento', 'Chuva de vidro', null, 'Mar de cobre', 'Cascata elétrica', 'Jardim de circuitos', 'Lâminas de seda', 'Dueto no lago', 'Vitrais de som', null, null, null, null, 'Nó de luz', 'Prisma aberto', 'Caligrafia do ar', 'Rios de néon', 'Chuva de ouro', 'Corte de luar', 'Arcos de maré', null, 'Cascata suspensa'],
  'file:presets/zen-string-spiral.frag':['model','Arcos de tinta','Papel noturno','Linhas e curvas',null,null,null,null,null,null,'Fio único','Curvas sobrepostas','Mosaico à mão','Pincel seco','Rabiscos','Quadros em espiral','Cabos em perspectiva','Espiral de fios','Linhas dançantes','Apagar aos poucos','Esfumar o fundo','Espessura por frequência','Carvão granulado','Hachura cruzada','Colorido'],
  // Reserve the retired weather IDs so saved looks keep their other flags.
  'file:presets/wireframe-peaks.js':['model','Original',null,null,'Câmera fixa','Desativar brilho','Terreno fixo','Malha de arame','Synthwave','Ocultar caixas','Balanço musical','Baixa','Rente ao chão'],
  'file:presets/wireframe-orbital.js':['model','Esfera','Octaedro','Cubo arredondado','Toroide','Cubo','Tetraedro','Icosaedro','Dodecaedro','Fita de Möbius','Pulso conjunto','Concêntrica','Radial','Completa','Oculto','Grade interna','Destacar vértices','Destacar arestas','Persistência visual','Astigmatismo','Aberração cromática','Brilho difuso','Ocultar malha','Só expandir','Só afundar'],
  'file:presets/shader-storm.js':['model','Nuvens','Pôr do sol','Synthwave','Aurora boreal','Eclipse','Chuva','Raios','Clarões','Céu dinâmico','Revoada'],
  'file:visual.js':['model','Original','Relevo baixo','Histórico curto'],
  'file:presets/avs-dot-plane.js':['model','Original','Wireframe','Malha longa','Malha espelhada infinita','Barras altas'],
  'file:presets/avs-roto-feedback.js':['model','Original','Rastros curtos','Rastros longos','Para dentro'],
  'file:presets/avs-scope-star.js':['model','Original','Fita infinita','Torção'],
  'file:presets/avs-bass-spin.js':['model','Original','Quatro lâminas','Nove lâminas','Wireframe'],
  'file:presets/retro-vortex.js':['model','Original','Laço de cinco pontas','Espirais opostas'],
  'file:presets/spectral-stereo.js':['model','Original',null,'Graves no alto'],
  'file:presets/shader-nebula-family.js':['model',null,'Mandala','Fractal Halo'],
  'file:presets/shader-fractal-halo.js':['model','Original','Halo gravado','Nuvem suave','Eclipse','Bungee Jump'],
  'file:presets/shader-nebular-afterglow.js':['model','Original','Nuvem filamentar','Núcleo suave','Torção'],
  'file:presets/kaleido-liquid.js':['model','Original','Espelhos fixos','Pétalas fixas','Contrarrotação',null],
  'file:presets/perlin-current.js':['model','Ramos retos',null,'Veios finos','Lavagem forte','Fissuras largas','Ramos curvos','Ramos geométricos','Ramos responsivos','Mixed'],
  'file:presets/terrain-history.js':['terrainMode','Original','Aurora','Tempestade','Espiral','Espelhado'],
  'file:presets/vfd.js':['model','Observatório','Matriz','Monitor','Fita','Catedral','Fase','Horizonte','Iso','Órbita','Aquário','Campo','Túnel','Relevo','Pontos','Proto 07','Torre','VU Studio','VU Nocturne','Torre 10',null,'Fan 78','Dual 88','Silver 80',null,'Mini 5','RX 90','UX 46','Quartz 50','DSP 90','Prism 70','DIN 80','Red X','Blue 14','Scope 76','Trilogy 19','Fenolite','Macro','Cobre','Estéreo'],
  'file:presets/kaleido-silk.js':['silkMode','Original','9×','5×','12×','Simetria fluida'],
  'file:presets/embroidery-hoop.js':['stitchMode','Original','Costura de picos','Rosa bordada','Jardim bordado','Rosácea bordada','Linha arco-íris','Contorno contrastante',null,null],
  'file:presets/guitar-resonance.js':['model','Original','Câmera lenta','Aliasing estroboscópico',null],
  'file:presets/handdrawn-garden.js':['model','Papel claro','Papel escuro'],
  'file:presets/shader-aperture-run.js':['model','3×',null,'6×',null,'12×','Inimigos','Aliados','Explosões','HUD','Parede musical',null,null,'Túnel sólido'],
  'file:presets/kaleido-pintura.js':['model','Original',null,null,'Rosácea de seis eixos','Vitral de doze eixos','Leque de cinco eixos',null,'Mandala caligráfica','Rosácea botânica','Renda infinita','Espirógrafo espectral','Mandala de memória','Vitral orgânico','Geometria sagrada viva','Mandala de seda','Gravura pontilhada','Metamorfose','Nanquim','Henna','Palácio','Mosaico','Areia','Zentangle','Kolam','Fractal','Desenho livre'],
  'file:presets/shader-bulb-atlas.js':['model','Original','Mergulho','Jardim curvo',null,null,'Bungee Jump'],
  'file:presets/shader-chromatic-tide.frag':['model','Original','Arco','Espiral','Cascata vertical','Quatro espelhos',null],
  'file:presets/shader-club-fog.js':['model','Automático','Névoa densa','Reflexo fosco','Canhões giratórios','Figuras a laser','Som em fórmulas','Varredura na fumaça','Mar de laser','Leques','Ampulheta','Cortina de luz','Cilindro de luz','Leque azul','Lasers móveis','Vai e vem','Passos no grave','Órbita','Sutil','Intenso','Giro suave','Dança livre','Pulso no grave','Pisca no tempo','Escrita a laser','Inferno²'],
  'file:presets/shader-electric-estuary.frag':['model','Original','Facetas coloridas',null,'Delta refletido','Circuito âmbar'],
  'file:presets/shader-fire.js':['model','Fogo volumétrico','Fogo em pixels','Vórtices de ar','Fogo frio','Fogo quente',null,null,'Braseiro','Braseiro experimental'],
  'file:presets/shader-laser.js':['model','Original',null,'Lóbulos fixos','Céu estelar',null,'Rastro torcido'],
  'file:presets/shader-luminous-corridor.js':['model','Original','Espiral','Voo inverso','Luz baixa'],
  'file:presets/mandelbrot-dive.js':['model','Original','Labirinto','Colossal'],
  'file:presets/shader-menger.frag':['model','Original','Queda livre','Seguir a abertura','Galeria bioluminescente','Planta em néon','Bungee Jump'],
  'file:presets/shader-nebula-drift.js':['model','Original',null,'Galáxias','Recife Estelar'],
  'file:presets/shader-nebula-mandala.js':['model','Original','Coroas gravadas','Pétalas torcidas','Intensa','Profunda','Bungee Jump'],
  'file:presets/shader-octogram.js':['model','Original','Denso','Hexágonos','Contrarrotação','Fundo caleidoscópico',null],
  'file:presets/shader-opal.frag':['model','Original','Macro','Fundo espectral',null,'Cristais espelhados','Âmbar luminoso'],
  'file:presets/shader-phosphor-current.frag':['model','Original','Espiral contínua','Seis pétalas','Anéis quadrados','Losangos de fósforo',null],
  'file:presets/shader-space-grid.frag':['model','Original','Estéreo vertical',null,'Cúpula de luz','Túnel de grade'],
  'file:presets/shader-space-planes.frag':['model','Original',null,'Barras em camadas','Girando','Fundo espectral','Fundo em espiral',null],
  'file:presets/shader-space-ring.frag':['model','Original','Osciloscópio radial','Rosácea','Para dentro',null,'Fundo espectral'],
  'file:presets/kaleido-glass.js':['model','Original','Simetria fluida','Reflexão invertida',null],
  'file:presets/polar-loom.js':['model','Original','Super vivo','Poente refletido','Rosácea facetada','Coroa fria',null,'Torção espectral'],
  'file:presets/polar-rose.js':['model','Original','Limpa','Espiral',null],
  'file:presets/color-additive.js':['model','Original','Âmbar e violeta','Patrulha',null,null],
  'file:presets/hyperdrive.js':['model','Original','Wireframe','Marcha à ré',null,'Parede ondulada'],
  'file:presets/milkdrop-glass-eddy.js':['model','Pentágono','Triângulo','Quadrado','Hexágono','Disco'],
  'file:presets/couch-velvet-waves.js':['model','Original','Cotelê','Trama cruzada'],
  'file:presets/shader-arrays.js':['model','Íris',null,null,null,null,'Contrarrotação'],
  'file:presets/arrays.js':['model','Coroa torcida','Espiral','Nó de trevo','Túnel infinito','Onda','Rosácea','Dupla hélice','Triângulo','Hexágono','Círculo','Metal escovado','Porcelana','Neon','Câmera fixa','Contrarrotação','Giro musical','Impacto','Profundidade','Cor'],
  'file:presets/fractal-julia.js':['model','Julia','Contornos','Bungee Jump','Mandelbrot','Estrela · Pentaflake','Neve · Koch','Árvore binária','Hilbert','Dragão de Heighway','Curva de Lévy','Gosper','Fórmula','Cor','Profundidade','Sem áudio','Giro musical','Impacto','Distância','Torção','Orientação','Variação'],
  'file:presets/infinity-ribbon.js':['model','Original',null,'Trança'],
  'file:presets/moire-fluid.js':['model','Original','Anéis de interferência','Leques'],
  'file:presets/retro-spectrum.js':['model','Original','Espelho CRT','Apenas picos','Projeção cilíndrica','Projeção esférica',null,'Fósforo neon','Fósforo âmbar','Barras contínuas'],
  'file:presets/scope-bench.js':['model','Original','Dois canais','Janela longa'],
  'file:presets/osc-afterimage.js':['model','Return Path','Phase Aperture','Strata'],
  'file:presets/antese.js':['model','Rhythm','Antese','Persistência','Varredura','Pontos','Predomínio','Carta estelar','Voltas','Recorrência','Estatísticas da sessão','Balanço de potência','Relatório 95','Grade de pulsos','Cromagrama','Sustentação','FFT aberta'],
  'file:presets/pista-nadir.js':['model','Rhythm','Massa crítica','Queda lateral','Ecos de gravidade'],
  'file:presets/pista-polifase.js':['model','Rhythm','Revezamento','Contratempo','Uníssono'],
  'file:presets/pista-quorum.js':['model','Rhythm','Parentesco','Debandada','Maioria móvel'],
  'file:presets/pista-avesso.js':['model','Rhythm','Pele dupla','Arrasto','Negativo'],
  'file:presets/pista-dizima.js':['model','Rhythm','Herança','Fuga','Dízima periódica'],
  'file:presets/pista-limiar.js':['model','Rhythm','Fio frio','Luz rasante','Terceira cor'],
  'file:presets/pista-paralaxe.js':['model','Rhythm','Ponto cego','Imagem dupla','Interferência'],
  'file:presets/pista-pressagio.js':['model','Rhythm','Quase','Vão livre','Desvio'],
  'file:presets/pista-febre.js':['model','Rhythm','Convecção','Fio de fuga','Sol negro','Depois da luz'],
  // Preserve the numbered Ícaro links when a scene leaves the set.
  'file:presets/reator.js':['model','Rhythm','OSC Reactor',null,'Ruptura','Leitura hexadecimal',
   null,null,null,null,'Triangulação',null,'Fase estéreo','Frequências em fuga',null,'Colisor de partículas','Espectrômetro de massa'],
  'file:presets/sound-wave-field.js':['model','Original','Fonte única','Ondas estacionárias'],
  'file:presets/spectral-weave.js':['model','Original','Perspectiva','Ataques','Neon ultravioleta','Neon ácido','Neon magenta','Blocos laterais'],
  'file:presets/spectral-wow.js':['model','Original','Fitas translúcidas','Fio de grafite'],
  'file:presets/milkdrop-infused-with-the-spiral.js':['model','Original','Núcleo hexagonal','Cisalhamento radial','Mel espesso','Corrente fluida','Núcleo triangular','Estrela de oito pontas','Losango cortante','Sem refração','Sem colar','Contornos luminosos'],
  'file:presets/milkdrop-thumb-drum.js':['model','Original','Cor por densidade','Cor por velocidade','Zoom respirado','Multigiro','Dois rotores','Rotores livres','Gotas de tinta','Convecção nas bordas'],
  'file:presets/milkdrop-tokamak-witchery.js':['model','Original','Graves dominantes','Médios dominantes','Agudos dominantes','Convolução larga','Convolução cerrada','Mais riscos','Menos riscos','Mistura fria','Mistura quente'],
  'file:presets/milkdrop-ghost-city.js':['model','Original','Cidade colorida','Cidade neon','Avenidas largas'],
  'file:presets/negroni-amber.js':['model','Original','Fundo de safira','Geometria dinâmica','Recuo','Vidro em espiral','Losangos','Hexágonos','Fluxo sobre o vidro',null,'Fundo prismático'],
  'file:presets/wine-velvet.js':['model','Original','Contrafluxo','Laços de veludo',null],
  'file:presets/organic-mycelium.js':['model','Original',null,'Marcha constante','Giro Perlin','Deriva musical',null,'Mapa cíclico','Estrelas em movimento'],
  'file:presets/psychedelic-tunnel.js':['model','Original','Fluxo inverso',null,null],
  'file:presets/psychedelic-liquid.js':['model','Original','Seis lóbulos','Rastro persistente',null],
  'file:presets/retro-scope.js':['model','Original','Bancada analógica','Dois canais','Janela longa','Monitor de fase','Radar Beep','Anéis por oitava','Mapa de ataques','Persistência longa','Anéis de impacto','Sem bipes','Preencher tela','Radar inteiro','Destacar picos','Cores por frequência','Só graves','Pulso da câmera','Ocultar alvos','Pulso da tela'],
  'file:presets/shader-warp-stars.js':['model','Original',null,null,'Campo estelar']
 };
 // Each row is exclusive. Remaining nonzero IDs are independent switches.
 // Preserve label indices so old single-choice looks can be restored.
 const layouts={
  'mograph':[[6,7,8,9,10,11,12,19],[13,14],[2,3,4],[15,16]],
  'science-chladni':[[1,2]], 'science-duet':[[1,2]], 'science-cochlea':[[1,2]],
  'zen-harmonics':[[1,2,3,4,5,6,10,11,12,13,14,15]], 'zen-string-spiral':[[10,11,12,13,14,15,16,17,1,2,9]],
  'shader-storm':[[1,2,3,4]],
  'shader-nebular-afterglow':[[1,2]], 'shader-fractal-halo':[[1,2]],
  'visual':[], 'avs-dot-plane':[[2,3]], 'avs-roto-feedback':[[1,2]],
  'avs-scope-star':[], 'avs-bass-spin':[[1,2]],
  'retro-vortex':[], 'spectral-stereo':[],
  'wireframe-orbital':[[1,2,3,4,5,6,7,8],[10,11,12,21],[13,14],[22,23]], 'wireframe-peaks':[[5],[3,9],[10,11]], 'terrain-history':[], 'kaleido-pintura':[[3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25]], 'kaleido-liquid':[[1,2]], 'perlin-current':[[5,6,7,8]],
  'shader-bulb-atlas':[], 'shader-chromatic-tide':[],
  'shader-club-fog':[[7,8,9,10,11,12,13,23,4,5,24],[14,15,16],[17,18],[19,20],[21,22]], 'shader-electric-estuary':[],
  'shader-fire':[[1,2,7,8],[3,4]], 'shader-laser':[[2]],
  'mandelbrot-dive':[[1,2]],
  'shader-luminous-corridor':[], 'shader-menger':[[1,2],[3,4]],
  'shader-nebula-drift':[[3]], 'shader-nebula-mandala':[[3,4]],
  'shader-octogram':[], 'shader-opal':[],
  'shader-phosphor-current':[[2,3,4]], 'shader-space-grid':[[3,4]],
  'shader-space-planes':[[2],[4,5]], 'shader-space-ring':[],
  'kaleido-glass':[], 'polar-loom':[[2,3,4]], 'polar-rose':[],
  'color-additive':[], 'hyperdrive':[], 'shader-arrays':[], 'arrays':[[1,2,3,4,5,6],[7,8,9],[10,11,12]], 'fractal-julia':[[3,4,5,6,7,8,9,10]],
  'retro-spectrum':[[3,4],[6,7]], 'scope-bench':[], 'spectral-weave':[[1,6],[3,4,5]], 'spectral-wow':[[1,2]],
  'milkdrop-infused-with-the-spiral':[[1,5,6,7],[3,4]],
  'milkdrop-thumb-drum':[[1,2],[4,5,6]], 'milkdrop-tokamak-witchery':[[1,2,3],[4,5],[6,7],[8,9]],
  'milkdrop-ghost-city':[[1,2]], 'negroni-amber':[[2,5,6]], 'wine-velvet':[],
  'permanent-points':[[1]],
  'organic-mycelium':[[2,3,4]], 'psychedelic-tunnel':[], 'psychedelic-liquid':[],
  'retro-scope':[[1,4,5],[6,7],[11,12]], 'shader-warp-stars':[[3]],
  'guitar-resonance':[[1,2]], 'handdrawn-garden':[[1]], 'embroidery-hoop':[[1,2,3,4]],
  'shader-aperture-run':[[2,4],[12]]
 };
 const bit=id=>id?1<<(id-1):0;
 function modelDefinition(key){
  const milkdrop=key.startsWith('file:presets/milkdrop-')&&MilkDrop.looks[key.replace(/^file:presets\/milkdrop-/, '').replace(/\.js$/, '')];
  const [modelKey,...labels]=models[key]??(milkdrop?['model','Original',...milkdrop.labels]:[]);
  return {modelKey,labels,milkdrop};
 }
 const rhythmIndex=labels=>labels.findIndex(label=>/^(rhythm|ritmo)$/i.test(label));
 const firstModel=labels=>Math.max(0,labels.findIndex(Boolean));
 const initialModel=labels=>Math.max(firstModel(labels),rhythmIndex(labels));
 function restoreModel(key,labels,record){
  if(record.model==null&&record.mods==null)record.model=initialModel(labels);
  if(key==='file:presets/motion-study-15.frag'&&record.model>=2&&record.model<=5){
   const id=record.model;
   record.model=id===3?0:1;
   if(record.edits)record.edits[stageLook.style]={...bridgeEffects(id),...record.edits[stageLook.style]};
  }
  // Soft graphite and angular strokes are the two ends of one gesture.
  // Restore old links and saved drawings without touching the paper effects.
  if(key==='file:presets/zen-string-spiral.frag'){
   if(record.model===3||record.model===4)record.model=2;
   if(record.mods&12)record.mods=(record.mods&~12)|2;
  }
  // The three wall presets only offset the same repeating sequence.
  if(key==='file:presets/shader-aperture-run.js'){
   if(record.model===10||record.model===11)record.model=9;
   if(record.mods&1536)record.mods=(record.mods&~1536)|256;
  }
  if(key==='file:presets/relativistic-odyssey.js'&&record.model===14)return;
  // The two retired perspective displays now share Prism's original slot.
  if(key==='file:presets/vfd.js'&&(record.model===19||record.model===23))record.model=29;
  if(!labels[record.model])record.model=key==='file:presets/reator.js'?1:firstModel(labels);
 }
 function modelOptions(key,labels,record,shuffle,look){
  const name=key.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,'');
  const groups=look?.rows??layouts[name];
  if(name==='shader-nebula-family')return {rows:[[1,2]],effects:[],selected:value=>value,choose:(_,row,id)=>id,
   value:shuffle?randomItem([1,2]):record.model===2?2:1};
  if(name==='relativistic-odyssey'){
   const routes=[12,9,15,7,13];
   return {rows:[routes],effects:[],selected:value=>value,choose:(_,row,id)=>id,
    value:shuffle?randomItem(routes):record.model||12};
  }
  const ids=labels.map((label,i)=>label ? i : 0).filter(Boolean);
  const effects=groups?ids.filter(id=>!groups.some(row=>row.includes(id))):[];
  const rows=(groups??[ids]).map(row=>labels[0]===null?row:[0,...row]);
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
  const secondary={'shader-fire':'Chama','shader-space-planes':'Fundo','milkdrop-infused-with-the-spiral':'Fluxo'};
  const titles={'shader-club-fog':['Variante','Movimento do laser','Liveness','Polígonos','Pisca-pisca'],'arrays':['Trajetória','Peça','Material'],'fractal-julia':['Geometria','Resposta à música'],'wireframe-orbital':['Geometria','Malha','Núcleo','Deformação'],'wireframe-peaks':['Terreno','Câmera','Altura'],'retro-scope':['Variante','Modo do radar','Enquadramento'],'shader-aperture-run':['Janelas','Percurso'],'embroidery-hoop':['Desenho'],'spectral-weave':['Variante','Cor'],'milkdrop-tokamak-witchery':['Faixa de frequência','Convolução','Densidade dos riscos','Mistura de cores'],'milkdrop-thumb-drum':['Cor','Movimento dos rotores']};
  // Legacy fractal links encode all channels as zero and silence as bit 13.
  // Arrays instead store opt-outs so old links keep their musical response.
  const channels=1024|2048|4096|16384|32768|65536|131072|262144;
  function enabled(v,id){
   if(name==='arrays'&&id>=15)return !(v&bit(id));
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
  const effectMask=mask(effects);
  function withEffects(model,source){
   const combined=(model&~effectMask)|(source&effectMask);
   return name==='retro-scope'&&!(model&1)?combined&~6:combined;
  }
  return {enabled,toggle,rows,effects,withEffects,selected,choose,value,titles:name==='mograph'?['Geometria','Camadas','Material','Cenário']:titles[name],secondary:secondary[name]??'Visual',bench:name==='retro-scope',packed:true};
 }
 const variations=[
  {label:'Original',icon:'M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z', common:[1,1,1,0,1], shape:0},
  {label:'Calma',level:'calm',icon:'M2 9Q7 5 12 9T22 9M2 15Q7 11 12 15T22 15', common:[.35,.68,.72,-10,.5], shape:-.22},
  {label:'Viva',level:'vivid',icon:'M14 2 4 14H11L10 22 20 10H13Z', common:[1.2,1.1,1.35,20,1.65], shape:.22},
  {label:'Noturna',level:'night',icon:'M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z', common:[.45,.09,.75,-45,.45], shape:-.12},
  {label:'Prismática',icon:'M12 3 22 20H2Z M2 14 10 11 22 12 M10 11 22 16', common:[1,1,1.15,95,1.1], shape:.12, prismatic:true}
 ];
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

 // The mode sets a baseline for every visual. Manual edits belong to the
 // visual, except for the response applied to the incoming signal.
 const sharedFields=new Set(['reactivity']);
 function localEdits(key,record){
  if(record.localEdits)return;
  for(const [style,values] of Object.entries(stageLook.edits||{})){
   for(const field of key==='file:presets/vfd.js'?[...common,...tubeFields]:common){
    if(!sharedFields.has(field.name)&&values[field.name]!=null){
     (record.edits[style]??={})[field.name]??=values[field.name];
    }
   }
  }
  record.localEdits=true;
 }
 function intensity(index,styles=variations){
  const level=styles[index]?.level;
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
   case 'file:presets/motion-study-08.frag':return .96;
   case 'file:presets/perlin-current.js':return values.darkPaper?0:.63;
   case 'file:presets/handdrawn-garden.js':
   case 'file:presets/handdrawn-rhythm.js':return values.model&1?0:.56;
   case 'file:presets/embroidery-bloom.js':
   case 'file:presets/embroidery-hoop.js':return .83;
   case 'file:presets/waiting-room.js':return .89;
   default:return 0;
  }
 }
 function refreshFilter(){
  if(!paletteFrame)presentedPalette=targetPalette();
  const look=active?.values,osc=active?.modulator;
  const variation=active?.variations[active.visibleStyle];
  const intro=showIntroColors(),color=visiblePalette();
  updateButtonTheme(color);
  stage.toggleAttribute('data-prismatic',Boolean(variation?.prismatic&&!intro));
  const brightness=(Number($('visual-brightness').value)||1)*(osc?.value('light')??look?.light??1);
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
  const saturation=osc?.value('saturation')??look?.saturation,hue=osc?.value('hue')??look?.hue;
  if(!intro&&look&&saturation!==1)filters.push('saturate('+saturation+')');
  if(!intro&&look&&hue!==0)filters.push('hue-rotate('+hue+'deg)');
  const mode=active?.modes.colors.get(color);
  const globalFilter=!mode?.native&&!mode?.table;
  if(!paletteFrame&&globalFilter&&color==='gray')filters.push('grayscale(1)');
  else if(!paletteFrame&&globalFilter&&color==='sepia')filters.push('sepia(1)');
  else if(paletteFrame||mode?.table||globalFilter&&(color==='custom'||color==='night')){
   paletteTransfer.forEach((channel,i)=>{
    const table=presentedPalette.slice(10+5*i,15+5*i).join(' ');
    if(channel.getAttribute('tableValues')!==table){
     channel.setAttribute('type','table');
     channel.setAttribute('tableValues',table);
    }
   });
   const matrix=[];
   for(let row=0;row<3;row++)matrix.push(...presentedPalette.slice(row*3,row*3+3),0,presentedPalette[9]??0);
   const coefficients=[...matrix,0,0,0,1,0].join(' ');
   if(colorMatrix.getAttribute('values')!==coefficients)colorMatrix.setAttribute('values',coefficients);
   filters.push('url("#stage-colorize")');
  }
  if(color==='night'&&light!==1)filters.push('brightness('+light+')');
  // Give neutral strokes chroma for the animated hue rotation.
  if(prism)filters.push('brightness(.76)','sepia(.72)','saturate(4)');
  if(pale)filters.push('invert(1)');
  const calibrated=active?.variations[3]?.calibrated;
  if(nightMix&&!calibrated)filters.push('contrast('+(1+.65*night)+')','brightness('+mix(1,Math.min(1-.86*night,brightness),nightMix)+')');
  if(prismOffset)filters.push('hue-rotate('+prismOffset+'deg)');
  if(color==='dither'&&globalFilter)filters.push('url("#stage-dither")');
  if(nightMix&&calibrated)filters.push('brightness('+mix(1,brightness,nightMix)+')');
  paintDither();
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
 symbol('Caçada','M12 3v4m0 10v4M3 12h4m10 0h4M12 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14Zm0 5a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z','pulse');
 symbol('Guardião','M12 2 20 6v5c0 5-3 8-8 11-5-3-8-6-8-11V6Z M8 12l3 3 5-6');
 symbol('Vertigem','M12 2a10 10 0 1 0 10 10 7 7 0 1 0-14 0 4 4 0 1 0 8 0 2 2 0 1 0-4 0');
 symbol('Ryū:Original','M10 3 4 21M14 3l6 18M8 6h8M6 10h12M4 15h16M2 20h20');
 symbol('Febre:Rhythm',pulse,'pulse');
 symbol('Febre:Convecção','M3 12c0-10 15-13 17-4 1 5-5 8-8 4M21 12c0 10-15 13-17 4-1-5 5-8 8-4','spin');
 symbol('Febre:Fio de fuga','M2 12h13M3 6c6 0 6 4 11 4M3 18c6 0 6-4 11-4M19 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z','pulse');
 symbol('Febre:Sol negro','M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12ZM12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1','spin');
 symbol('Febre:Depois da luz','M10 3Q11 11 18 12Q11 13 10 21Q9 13 2 12Q9 11 10 3ZM19 2v6m-3-3h6M19 16v4m-2-2h4','pulse');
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
 symbol('Macro','M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16 16l6 6M6 10h8m-4-4v8');
 symbol('Fundo espectral','M2 12h2m3-5v10m3-14v18m4-15v12m3-9v6m3-4v2');
 symbol('Cristais espelhados','M10 3 2 12l8 9ZM14 3l8 9-8 9Z');
 symbol('Âmbar luminoso','M7 7h10l3 6-8 9-8-9ZM4 13h16M12 7l-3 6 3 9 3-9ZM12 2v2M3 3l2 2m16-2-2 2');
 symbol('Câmera bruta ISS','M2 6h13v12H2zM15 10l7-4v12l-7-4M6 10h5');
 symbol('Nave','M12 2 22 20 12 16 2 20ZM12 10v6m-3 4v2m6-2v2');
 symbol('Dobra espacial','M3 3q12 9 0 18M21 3Q9 12 21 21M2 12h20M9 8l3 4-3 4');
 symbol('Alvos',ring+'M12 1v6m0 10v6M1 12h6m10 0h6M11 12h2');
 symbol('Garoa','M5 7 4 9m9 0-1 2m8-6-1 2M6 15l-1 2m10 0-1 2');
 symbol('Chuva forte|Tempestade','M5 4 2 11M12 4 5 20M18 4l-7 16m11-11-5 11');
 symbol('Nuvens|Nuvem suave','M6 19A5 5 0 0 1 6 9A6 6 0 0 1 18 10A4.5 4.5 0 0 1 18 19Z');
 symbol('Pôr do sol|Poente refletido','M2 15H22M5 15A7 7 0 0 1 19 15M5 18H19M8 21H16M12 2V5M3 6 5 8M21 6 19 8','fall');
 symbol('Eclipse',ring+' M9 3A9 9 0 0 0 21 15');
 symbol('Raios','M14 2 4 14H11L10 22 20 10H13Z','pulse');
 symbol('Vento','M2 9H14A3 3 0 1 0 11 6M2 13H19A2 2 0 1 0 17 11M4 17H12A2 2 0 1 1 10 19');
 symbol('Espiral|Espiral contínua|Fundo em espiral|Traço em espiral','M12 12C12 8 18 10 16 14S6 18 6 11S18 1 21 10S8 28 3 16Q0 9 6 4','spin');
 symbol('Rastros curtos','M10 7H14M6 12H14M10 17H14M18 9a3 3 0 1 0 .01 0Z');
 symbol('Rastros longos|Rastro longo','M4 7H14M2 12H14M4 17H14M18 9a3 3 0 1 0 .01 0Z');
 symbol('Campo estelar|Céu estelar|Fagulhas','M9 3 11 10 17 12 11 14 9 21 7 14 2 12 7 10ZM19 2V8M16 5H22M18 17V21M16 19H20','pulse');
 symbol('Girando|Giro automático','M3 11A9 9 0 1 1 6 19M3 5V11H9','spin');
 symbol('Câmera fixa','M3 7H7L9 4H15L17 7H21V20H3ZM12 10a3.5 3.5 0 1 0 .01 0Z');
 symbol('Sem bipes','M3 9H7L12 5V19L7 15H3ZM16 10 22 16M16 16 22 10');
 symbol('Radar Beep',ring+' M12 6A6 6 0 1 0 18 12M12 12 20 4M8 13h1','spin');
 symbol('Projeção cilíndrica','M3 6C3 1 21 1 21 6V18C21 23 3 23 3 18ZM3 6C3 11 21 11 21 6');
 symbol('Galáxias','M12 10a2 2 0 1 0 .01 0ZM3 11C6 2 19 1 22 7S16 17 12 16M21 13C18 22 5 23 2 17S8 7 12 8','spin');
 symbol('Original','M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z');
 symbol('Recife Estelar','M2 18Q7 12 12 17T22 16M4 22Q8 17 13 21M8 15V8M8 12 4 9M8 10 11 6M17 16V9M17 12 14 9M17 10 20 7M12 2v4m-2-2h4');
 symbol('Cinemática','M3 8h18v13H3zM3 8 2 4 19 2 20 6ZM7 4l3 3m3-4 3 3M9 12l6 3-6 3Z');
 symbol('Emissão','M12 8a4 4 0 1 0 .01 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l3 3m8 8 3 3M5 19l3-3M16 8l3-3','pulse');
 symbol('Violeta','M12 21V11M12 13C3 14 2 8 5 6c3-2 6 1 7 5M12 13C21 14 22 8 19 6c-3-2-6 1-7 5M12 9C7 5 10 2 12 2s5 3 0 7');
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
 symbol('Zen: efeitos','M4 7h16M4 17h16M8 4v6M16 14v6');
 symbol('Apagar aos poucos','M4 14 13 5a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-7 7H9ZM8 10l7 7M4 21h16');
 symbol('Esfumar o fundo','M4 6h10M4 12h7M4 18h10M18 6h2M15 12h5M18 18h2');
 symbol('Espessura por frequência','M3 8c4-8 7 8 11 0s5 0 7 0M3 18c4-8 7 8 11 0s5 0 7 0M3 16v4M7 17v6M11 17v4');
 symbol('Carvão granulado','M4 15 14 5l5 5L9 20H4ZM12 7l5 5M15 18h.1M19 16h.1M19 21h.1');
 symbol('Colorido','M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h5a3 3 0 0 0 3-3c0-4-4-7-9-7ZM7 9h.1M11 6h.1M16 7h.1M6 14h.1');
 symbol('Hachura cruzada','M5 4v16M12 4v16M19 4v16M3 8h18M3 16h18');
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
 symbol('VFD:Luzes acesas','M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2');
 symbol('VFD:Escuro','M20.7 14.3A9 9 0 0 1 9.7 3.3a9 9 0 1 0 11 11Z');
 symbol('VFD:Fenolite|VFD:Placa','M2 5h20v14H2Z M5 10h.4m3 0h.4m3 0h.4m3 0h.4m3 0h.4 M5 14h.4m3 0h.4m3 0h.4m3 0h.4m3 0h.4');
 symbol('VFD:Macro','M16 16l6 6M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M13 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0');
 symbol('VFD:Cobre','M3 4h18v16H3ZM6 8h6l4 4h2M6 12h4l4 4h4M6 16h3M16 8h2');
 symbol('VFD:Estéreo','M2 8h2m2 0h2m2 0h2m2 0h2m2 0h2M2 16h2m2 0h2m2 0h2m2 0h2');
 symbol('VFD:Observatório','M2 5h5m3 0h12M3 19v-5m3 5V9m3 10v-7m3 7v-5m3 5V8m3 11v-8m3 8v-4');
 symbol('VFD:Matriz','M3 5h4m3 0h11M3 18h.5m3 0H7m3 0h.5m3 0h.5m3 0h.5m3 0h.5M3 15h.5M6.5 15H7m3 0h.5m3 0h.5m3 0h.5M6.5 12H7m3 0h.5m6.5 0h.5M6.5 9H7');
 symbol('VFD:Monitor','M2 6h20M2 9h11m4 0h1M2 14h20M2 17h15m3 0h1');
 symbol('VFD:Fita','M2 6h20v12H2zM4 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 10h4m-4 4h4');
 symbol('VFD:Catedral','M3 19v-7m3 7V9m3 10V7m3 12V4m3 15V7m3 12V9m3 10v-7M2 22h20');
 symbol('VFD:Fase','M5 19a10 10 0 1 1 14 0M8 16a6 6 0 1 1 8 0M9 20h6M10 12h4');
 symbol('VFD:Horizonte','M2 11h20M2 20l8-9m12 9-8-9M5 17h14M8 14h8M12 11v9M9 5h6');
 symbol('VFD:Iso','M2 10l2 2 2-2m0-3 2 2 2-2m0-2 2 2 2-2m0 3 2 2 2-2m0-2 2 2 2-2M2 14l2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2M4 19h16');
 symbol('VFD:Órbita','M2 12a4 6 0 1 0 8 0a4 6 0 1 0-8 0M14 12a4 6 0 1 0 8 0a4 6 0 1 0-8 0M6 10v4m12-4v4M10 12h4');
 symbol('VFD:Aquário','M2 12Q9 3 16 11L22 7V17L16 13Q9 21 2 12ZM7 11h.2M4 5h.4');
 symbol('VFD:Campo','M2 12a4 7 0 1 0 8 0a4 7 0 1 0-8 0M14 12a4 7 0 1 0 8 0a4 7 0 1 0-8 0M1 12h22');
 symbol('VFD:Túnel','M6 3h12l4 5v8l-4 5H6l-4-5V8zM9 9h6v6H9zM6 3l3 6m9-6-3 6M6 21l3-6m9 6-3-6');
 symbol('VFD:Relevo','M2 18l4-3 4 2 5-5 7 4M4 13l4-4 3 2 4-4 5 3M7 6l3-2 3 1M3 21h18');
 symbol('VFD:Pontos','M2 9h4m-4 6h4M9 5v14M11 12q3-10 6 0t5 0M11 12q3 10 6 0t5 0');
 symbol('VFD:Proto 07','M2 5h6m5 0h9M3 18v-5m3 5V9m3 9v-7M13 12l2-2 2 4 2-4 3 2M13 18h9');
 symbol('VFD:Torre 10','M4 20V8m4 12V4m4 16V6m4 14V3m4 17V7M2 22h20');
 symbol('VFD:Fan 78','M6 16 1 9q5-5 10 0l-5 7V7M18 16l-5-7q5-5 10 0l-5 7V7');
 symbol('VFD:Dual 88','M2 12a3.5 6 0 1 0 7 0a3.5 6 0 1 0-7 0M15 12a3.5 6 0 1 0 7 0a3.5 6 0 1 0-7 0M11 15v-4m2 4V9');
 symbol('VFD:Silver 80','M1 10q5-6 10 0M3 15q3-4 6 0M13 10q5-6 10 0M15 15q3-4 6 0M5 18h2m10 0h2');
 symbol('VFD:Mini 5','M3 18V9m4 9V6m5 12V4m5 14V8m4 10v-5');
 symbol('VFD:RX 90','M2 18v-6m3 6V7m3 11V9m3 9v-7M14 8h8m-8 4h6m-6 4h8');
 symbol('VFD:UX 46','M4 3h16v18H4zM8 7h8M7 17v-4m3 4V10m4 7v-5m3 5v-3');
 symbol('VFD:Quartz 50','M2 6h20M3 6v3m3-3v2m3-2v3m3-3v2m3-2v3m3-3v2m3-2v3M3 17v-4m3 4v-4m4 0h8m-8 4h11');
 symbol('VFD:DSP 90','M2 12a5 6 0 1 0 10 0a5 6 0 1 0-10 0M5 12h4m6-5h7M15 17v-5m3 5v-7m3 7v-4');
 symbol('VFD:Prism 70','M2 7h2m16 0h2M7 5h10M5 9Q2 13 3 18q9 3 18 0 1-5-2-9M8 19l1-8m3 9V9m4 10-1-6M3 15q9 2 18 0');
 symbol('VFD:DIN 80','M2 6h20v12H2zM5 10v4m3-4v4m3-4h6m-6 4h5m3-2h.1');
 symbol('VFD:Red X','M2 4l7 5v6l-7 5m20-16-7 5v6l7 5M1 8q3 4 0 8m22-8q-3 4 0 8M11 12h2');
 symbol('VFD:Blue 14','M3 19V9m3 10V4m3 15V6m3 13V9m3 10v-6m5 6V5');
 symbol('VFD:Trilogy 19','M2 4h7m3 0h10M2 8h20M3 12v4m4-4v2m4-2v4m4-4v3m4-3v4M2 20h10m4 0h6');
 symbol('VFD:Scope 76','M1 12a5 7 0 1 0 10 0a5 7 0 1 0-10 0M2 12l2-2 3 4 3-3M13 12q2-4 4 0m1 0q2-4 4 0M15 16l1-4m4 4 1-4');
 symbol('VFD:Torre','M6 4v16m12-16v16M10 6h4m-4 4h4m-4 4h4m-4 4h4');
 symbol('VFD:VU|VFD:VU Studio','M1 6h22v12H1zM12 6v12M3 11q3-3 6 0M7 16l-2-5m9 0q3-3 6 0M17 16l2-5');
 symbol('VFD:VU Nocturne','M1 11q5-7 10 0M3 13q3-4 6 0M6 18l-2-7m9 0q5-7 10 0M15 13q3-4 6 0m-3 5 2-7');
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
 symbol('VU:Máscara original',ring+' M2 13Q5 16 8 14T16 13Q19 15 22 13');
 symbol('VU:Meia-lua',ring+' M2 10Q12 19 22 10');
 symbol('VU:Degraus',ring+' M2 15h4v-2h3v-2h6v2h3v2h4');
 symbol('VU:Janela',ring+' M6 8h12q2 0 2 2v3q0 2-2 2H6q-2 0-2-2v-3q0-2 2-2Z');
 symbol('VU:Arco duplo',ring+' M2 14Q7 7 12 14Q17 7 22 14');
 // Shapes in the quick picker also serve as drawings for choices without a studio still.
 // Keep small radial figures centered on the same 24-unit canvas as the other symbols.
 function radialFigure(count,outer,inner){
  const points=Array.from({length:count*2},(_,i)=>{
   const angle=i*Math.PI/count,r=i%2?inner:outer;
   return (12+r*Math.sin(angle)).toFixed(1)+' '+(12-r*Math.cos(angle)).toFixed(1);
  });
  return 'M'+points.join(' ')+'Z';
 }
 const core='M12 9a3 3 0 1 0 .01 0Z';
 const flare='M12 2 14 10 22 12 14 14 12 22 10 14 2 12 10 10Z';
 const petals='M12 12C3-1 21-1 12 12C18-3 27 13 12 12C27 11 18 27 12 12C21 25 3 25 12 12C6 27-3 11 12 12C-3 13 6-3 12 12Z';
 const waves='M2 9q5-8 10 0t10 0M2 15q5-8 10 0t10 0';
 const dome='M2 18a10 10 0 0 1 20 0Z M12 8c-5 3-5 7-5 10M12 8c5 3 5 7 5 10M4 13h16';
 const fan='M2 9Q12-2 22 9L12 21ZM7 6l5 15 5-15M12 4v17';
 const note='M9 17V6l11-3v12M9 17a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3';
 const orbit='M2 12a10 5 0 1 0 20 0 10 5 0 1 0-20 0Z';
 const frame='M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5';
 const tunnel='M3 3h18v18H3ZM9 9h6v6H9ZM3 3l6 6m6 0 6-6m0 18-6-6m-6 0-6 6';
 const falling='M12 3v16m-5-5 5 5 5-5';
 symbol('Automático|Automática|Viagem automática','M3 8a10 10 0 0 1 17-2m0-4v5h-5M21 16a10 10 0 0 1-17 2m0 4v-5h5M8 16l4-9 4 9m-6-3h4','spin');
 symbol('Vórtice|Redemoinho largo','M12 12C10 5 16 1 22 7M12 12C19 10 23 16 17 22M12 12C14 19 8 23 2 17M12 12C5 14 1 8 7 2','spin');
 symbol('Rosácea|Seis pétalas|Seis lóbulos|Rosácea de seis eixos|Rosácea bordada',petals,'spin');
 symbol('Contracorrente|Contrafluxo|Ondas L/R','M2 8q4-6 9-1t10-1m-5-1 5 1-1 5M22 16q-4 6-9 1T3 18m5 1-5-1 1-5');
 symbol('Tear de luz|Trama diagonal','M3 7l4-4M3 14 14 3M3 21 21 3M10 21 21 10M17 21l4-4M4 4l16 16M11 3l10 10M3 11l10 10');
 symbol('Mercúrio|Gotas de tinta','M11 2C9 7 4 10 4 15a7 7 0 1 0 14 0C18 10 13 7 11 2ZM8 15q0 3 3 3M19 3l-1 3a2 2 0 1 0 3 0Z','fall');
 symbol('Dobra de coral','M12 22V8l-4-5M12 12l4-6V2M12 17l-7-5-2-7M5 12l3-3M12 19l8-5 1-6M18 15l-2-3');
 symbol('Emojis',ring+'M8 9v1m8-1v1M7 14q5 7 10 0');
 symbol('Alfabeto','M2 19 7 5l5 14M4 14h6m5-9v14h3a3.5 3.5 0 0 0 0-7h-3 3a3.5 3.5 0 0 0 0-7Z');
 symbol('Hexadecimal','M3 19 8 5l5 14M5 14h6m5 5V5h6m-6 7h5');
 symbol('Binário','M3 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0ZM15 8l4-3v14m-4 0h7');
 symbol('Ondulada|Corrente fluida|Rastro de onda',waves);
 symbol('uniform:Lente:Vertical','M5 3v18M12 3v18M19 3v18');
 symbol('Discos','M9 3a6 6 0 1 0 .01 0ZM16 10a6 6 0 1 0 .01 0ZM9 8v2m7 5v2');
 symbol('Tubos','M3 6a3 3 0 0 1 6 0v12a3 3 0 0 1-6 0ZM15 6a3 3 0 0 1 6 0v12a3 3 0 0 1-6 0ZM3 6q3 5 6 0m6 0q3 5 6 0');
 symbol('Bipirâmide','M12 2 2 11l10 11 10-11ZM2 11l10 3 10-3M12 2v20');
 symbol('Hélice|Trança|Rastro torcido','M5 2c0 8 14 12 14 20M19 2C19 10 5 14 5 22M6 5h12M8 9h8M8 15h8M6 19h12');
 symbol('Coroa|Coroa fria','M2 7l5 5 5-9 5 9 5-5-3 13H5ZM5 16h14');
 symbol('Dispersão|Fundo prismático','M3 19 11 4l8 15ZM2 12h9l10-5m-10 5 11 1m-11-1 10 6');
 symbol('Lente','M12 2q-12 10 0 20 12-10 0-20ZM2 6l20 12M2 18 22 6');
 symbol('Interferência|Anéis de interferência','M8 5a7 7 0 1 0 .01 0ZM16 5a7 7 0 1 0 .01 0ZM8 10a2 2 0 1 0 .01 0ZM16 10a2 2 0 1 0 .01 0Z');
 symbol('Contrarrotação|Dois giros','M2 10a10 10 0 0 1 19-2M21 3v6h-6M22 14a10 10 0 0 1-19 2M3 21v-6h6M9 12h6','spin');
 symbol('Anéis quadrados','M2 2h20v20H2ZM6 6h12v12H6ZM10 10h4v4h-4Z','pulse');
 symbol('Synthwave','M2 13h20M5 10a7 7 0 0 1 14 0ZM5 7h14M3 18h18M10 13l-7 9m11-9 7 9m-9-9v9');
 symbol('Clarões|Explosões|Explosão radial',radialFigure(8,10,4),'pulse');
 symbol('Céu dinâmico','M4 10a8 8 0 0 1 15-1M19 4v5h-5M20 14a8 8 0 0 1-15 1M5 20v-5h5'+core,'spin');
 symbol('Revoada','M2 12q4 0 6 5 2-5 6-5M10 5q3 0 5 4 2-4 6-4M15 17q2 0 3 3 1-3 4-3');
 symbol('Facetas coloridas|Cor facetada','M2 9 7 4h10l5 5-10 12ZM2 9h20M7 4l5 17 5-17M8 9l4-5 4 5');
 symbol('Delta refletido','M12 2 3 10h18ZM12 22 3 14h18Z');
 symbol('Circuito âmbar|Circuito ortogonal','M3 3v11h10v7M7 3v7h10v11M11 3v3h10v10M3 18h5v3');
 symbol('Arco','M2 18a10 10 0 0 1 20 0M6 18a6 6 0 0 1 12 0');
 symbol('Cascata vertical','M4 3v11m-2-2 2 2 2-2M12 6v15m-3-3 3 3 3-3M20 3v11m-2-2 2 2 2-2','fall');
 symbol('Quatro espelhos|Câmara de espelhos','M3 3h7L3 10ZM21 3h-7l7 7ZM3 21h7l-7-7ZM21 21h-7l7-7ZM12 8l4 4-4 4-4-4Z');
 symbol('Túnel de íris',ring+'M9 3l8 9-6 5-5-6 3-3M3 16l6-8h12M11 17l9 1M6 11l1 9M17 12l1-8','spin');
 symbol('Túnel sólido',tunnel);
 symbol('Inimigos','M2 4l10 6L22 4l-3 10-7 7-7-7ZM7 13l3 2m7-2-3 2');
 symbol('Aliados','M12 2 22 17l-10-4-10 4ZM12 17v5m-3-2h6');
 symbol('HUD|Visor',frame+'M6 12h4m4 0h4m-6-6v4m0 4v4');
 symbol('Parede musical|Barras em camadas','M3 5l4 2v13l-4-2ZM10 3l4 2v13l-4-2ZM17 8l4 2v11l-4-2Z');
 const flame='M11 2c1 7-6 7-5 11l-3-2a9 9 0 1 0 17 1l-1-5-3 4q0-6-5-9Z';
 symbol('Fogo volumétrico',flame+'M9 21q-2-4 3-8 5 5 3 8','pulse');
 symbol('Fogo em pixels','M3 20V10h4v4h3V3h4v5h4v5h3v7ZM10 20v-4h4v4');
 symbol('Vórtices de ar','M2 8h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M3 16h5a3 3 0 1 1-3 3');
 symbol('Braseiro','M2 14h20l-4 6H6ZM6 11q-2-2 1-5M11 11c-3-4 5-5 2-9M17 11q3-2 1-5','pulse');
 symbol('Braseiro experimental','M9 3h6m-5 0v6L3 20q0 1 2 1h14q2 0 2-1L14 9V3M7 14h10M10 18h.5m3-2h.5');
 symbol('Natural','M4 19C1 7 12 6 21 3c0 12-4 19-14 16M3 22l13-12');
 symbol('Fogo frio','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m12 14-1-4 4-2M6 19l1-4-4-2m18-2-4-2 1-4');
 symbol('Fogo quente',flame+'M10 20l4-5m-2 6 4-4','pulse');
 symbol('Lóbulos fixos|Pétalas fixas','M12 12C-1-1 25-1 12 12C25-1 25 25 12 12C25 25-1 25 12 12C-1 25-1-1 12 12Z');
 symbol('Denso|Núcleo comprimido',radialFigure(8,10,7)+radialFigure(8,6,3));
 symbol('Fundo caleidoscópico|Vitral de doze eixos',radialFigure(12,10,7)+'M5 5l14 14M19 5 5 19M2 12h20M12 2v20','spin');
 symbol('Cúpula de luz|Cúpula',dome+'M12 2v3M3 5l2 2M21 5l-2 2');
 symbol('Túnel de grade',tunnel+'M6 6h12v12H6Z');
 symbol('Estéreo vertical','M12 2v20M3 6h6M6 10h3M2 14h7M5 18h4M15 6h3M15 10h6M15 14h4M15 18h7');
 symbol('Osciloscópio radial|Pulso radial',ring+'M2 12h5l3-5 4 10 3-5h5','pulse');
 symbol('Para dentro','M2 2l7 7H4m5 0V4M22 22l-7-7h5m-5 0v5M22 2l-7 7h5m-5 0V4M2 22l7-7H4m5 0v5');
 symbol('Labirinto','M3 21V3h18v18H7V7h10v10h-6v-6h2');
 symbol('Colossal','M3 17v4h4M21 7V3h-4M3 7V3h4M21 17v4h-4M7 7h10v10H7Z');
 symbol('Queda livre',falling+'M5 2v7M19 2v7M8 2v3M16 2v3','fall');
 symbol('Seguir a abertura',frame+'M4 19 16 7h-6m6 0v6');
 symbol('Galeria bioluminescente',tunnel+'M3 12h5m8 0h5M12 3v5m0 8v5','pulse');
 symbol('Planta em néon','M3 3h18v18H3ZM3 10h7V3m4 18v-7h7M7 15h3v3m5-9h2V6');
 symbol('Bungee Jump','M3 3h18M12 3v4l-3 2 6 3-6 3 3 2v5','fall');
 symbol('Mergulho',falling+'M2 20q3-3 5 0t5 0 5 0 5 0','fall');
 symbol('Jardim curvo','M4 22Q5 6 21 5M9 22C3 8 18 6 19 14s-9 8-6 1M4 16Q-1 9 5 4q6 2 3 7');
 symbol('Mandala',ring+petals,'spin');
 symbol('Fractal Halo',radialFigure(8,10,7)+core,'spin');
 symbol('Luz baixa','M5 18h14M7 15a5 5 0 0 1 10 0M12 4v3M4 8l2 2m14-2-2 2M2 15h2m16 0h2');

 // The beam outline and its motion are independent controls.
 symbol('laserVertical','M12 2v20M7 7l5-5 5 5M7 17l5 5 5-5M2 12h4m12 0h4');
 symbol('laserHorizontal','M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5M12 2v4m0 12v4');
 symbol('laserSpin','M20 9a8.5 8.5 0 1 0 .2 6M20 3v6h-6'+core,'spin');
 symbol('laserBlackout|Fundo preto','M3 3h18v18H3ZM14 7a5.5 5.5 0 1 0 3 8 5.5 5.5 0 0 1-3-8Z');
 symbol('laserStrobe','M3 14h18v5H3ZM6 11 4 8m8 3V6m6 5 2-3M8 16.5h.1m3.9 0h.1m3.9 0h.1');
 symbol('laserDJ','M4 5h16v14H4ZM7 9v6m5-8v10m5-8v6M6 11h2m3 3h2m3-3h2');
 symbol('Mar de laser','M2 8l20 8M2 12l20 4M2 16h20M2 20l20-4M2 4l20 12');
 symbol('Leques','M2 6l5 15 5-15ZM7 6v15M12 6l5 15 5-15ZM17 6v15');
 symbol('Ampulheta','M4 3h16L4 21h16ZM12 3v18');
 symbol('Cortina de luz','M3 3h18M5 6 2 21M9 6 8 21M15 6l1 15M19 6l3 15');
 symbol('Cilindro de luz','M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0ZM4 6v12q8 6 16 0V6M9 9v11m6-11v11');
 symbol('Leque azul|Leque de cinco eixos',fan);
 symbol('Inferno²','M4 3q4 5 8 3 4 2 8-3l-1 11-7 7-7-7ZM7 10l3 2m7-2-3 2m-5 3 3 1 3-1');
 symbol('Figuras a laser','M12 11C-2-5 0 12 7 13c-9 7 3 10 5 1 2 9 14 6 5-1 7-1 9-18-5-2Zm0-1-2-4m2 4 2-4m-2 5v7');
 symbol('Som em fórmulas','M12 4H3l6 8-6 8h9m2-11h7m-7 5h7');
 symbol('Escrita a laser','M3 13 7 3l4 10M5 9h4M14 3h8m-4 0v10M4 16l8 5 8-5M12 21l-2-5');
 symbol('Lasers móveis','M2 21 14 8M2 21 7 6M2 21l17-5M12 3q8 0 9 9l-4-2m4 2 1-5');
 symbol('Fluxo musical|Energia da música|Seguir a música',note,'pulse');
 symbol('Vai e vem','M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5');
 symbol('Passos no grave','M2 19h6v-6h7V7h7M3 9V5m4 4V2m4 7V6','pulse');
 symbol('Órbita|Órbita oval',orbit+core,'spin');
 symbol('Sutil','M2 12h5l3-3 4 6 3-3h5');
 symbol('Intenso','M2 12h3l2-8 3 16 4-18 3 18 2-8h3','pulse');
 symbol('Balanço|Balanço musical','M12 3 6 15a3 3 0 1 0 5 2l1-14 7 14M4 21q8 2 16-2');
 symbol('Giro suave','M5 16A9 7 0 1 1 20 9M14 9h7V3M9 14l3-4 3 4Z','spin');
 symbol('Dança livre|Deriva musical','M2 17C10-8 19 5 12 12S1 11 7 9s9 18 15-4');
 symbol('Desligado|Desligada|Desligadas',ring+'M5 5l14 14');
 symbol('Ligado|Ligada','M12 2v10M6 5a9 9 0 1 0 12 0');
 symbol('Pulso no grave','M3 8h4l5-4v16l-5-4H3ZM15 8q4 4 0 8m3-11q7 7 0 14','pulse');
 symbol('Pisca no tempo|Aliasing estroboscópico',flare+'M4 4l2 2m12 0 2-2M4 20l2-2m12 0 2 2','pulse');
 symbol('Névoa densa','M3 6h11m3 0h4M5 10h16M2 14h6m3 0h9M4 18h15');
 symbol('Reflexo fosco','M5 9l7-7 7 7ZM2 12h20M6 15h12M8 18h8M11 21h2');
 symbol('Canhões giratórios','M3 21h18M8 21v-5l-3-5 7-5 4 6-5 4h-3M14 5l7-3m-5 6 6-1m-5 4 4 1');
 symbol('Varredura na fumaça','M2 9h12M2 14h7m7 0h6M3 19h18M6 18 20 4l-7 15');
 symbol('Escudo da câmera','M12 2 3 6c0 9 4 13 9 16 5-3 9-7 9-16Z'+core);
 symbol('Varredura musical|Scanner','M2 7V3h20v4M2 17v4h20v-4M2 12h20M7 9v6m5-10v14m5-10v6');
 symbol('Cabine|Embarcada|Câmera de bordo','M2 18 5 6q7-4 14 0l3 12-6-3H8ZM5 6l3 9m11-9-3 9M9 19h6');
 symbol('Vinheta','M3 3h18v18H3ZM12 5a7 7 0 1 0 .01 0ZM4 7l3-3m10 16 3-3');
 symbol('Distorção musical do disco',orbit+'M2 14q5-10 10 0t10 0M12 2v4m0 12v4');
 symbol('Passeio|Contemplativa','M3 16h18M6 16a6 6 0 0 1 12 0M9 20h6M12 3v4');
 symbol('Voo livre|Livre','M2 11 22 3l-8 19-3-8ZM11 14 22 3');
 symbol('Seguir ponte','M2 19Q12 3 22 19M2 13h20M6 8v13M18 8v13M6 8q6 6 12 0');
 symbol('Expedição|Exploração',ring+'M7 17l3-7 7-3-3 7Z');
 symbol('Observação','M2 12q10-14 20 0-10 14-20 0Z'+core);
 symbol('Ring chase|Perseguição','M2 4l8 5-8 5 2-5ZM12 10l10 5-10 5 2-5ZM4 19h4M16 5h4');
 symbol('Ring calm trip','M2 17q10-8 20 0M2 21q10-8 20 0M4 12a8 8 0 0 1 16 0');
 symbol('Amaze trip','M3 19Q5 4 21 3M7 21Q9 8 22 8M15 16l2-4 1 4 4 1-4 1-1 4-2-4-4-1Z');
 symbol('Cassini trip|Cassini','M4 4q14-2 15 14Q6 18 4 4ZM13 10l7-7m-4 0h4v4M9 16l-3 5m0 0h10M13 18l2 3');
 symbol('Explorer','M6 8l6-5 6 5v8l-6 5-6-5ZM2 6v12m20-12v12M2 12h4m12 0h4'+core);
 symbol('Racing','M3 20l9-18 9 18-9-6ZM9 19v3m6-3v3');
 symbol('ringDrive:Manual','M3 12h18M6 8v8m12-8v8M12 3v6m-3-3h6M9 19h6');
 symbol('visor:Minimalista','M5 12h4m6 0h4M12 9v6');
 symbol('visor:Contextual',frame+core);
 symbol('visor:Completo',frame+core+'M2 12h4m12 0h4M12 2v4m0 12v4');
 symbol('Legendas','M2 5h20v14H2ZM5 12h4m3 0h7M5 15h8m3 0h3');
 symbol('Ficha técnica','M5 2h10l4 4v16H5ZM9 8h5m-5 5h7m-7 4h5');
 symbol('Ressonância','M5 5q-6 7 0 14M19 5q6 7 0 14M8 8q-4 4 0 8M16 8q4 4 0 8M12 10v4','pulse');
 symbol('LED Beacons','M4 20h16M6 17l1-9h10l1 9ZM12 2v3M3 5l2 2m16-2-2 2','pulse');
 symbol('Vertex Symphony','M2 18l6-9 5 7 7-13M8 7a2 2 0 1 0 .01 0ZM13 14a2 2 0 1 0 .01 0ZM20 2v4');
 symbol('Harmonic Ice','M12 2 4 7v10l8 5 8-5V7ZM12 2v20M4 7l16 10M4 17 20 7','spin');
 symbol('Acompanhamento externo','M2 6h9v8H2ZM11 10l5-3v6ZM17 13l5 8-5-2-5 2Z');
 symbol('Cinematográfica','M2 5h20v14H2ZM2 8h20M2 16h20M6 5v3m6-3v3m6-3v3M6 16v3m6-3v3m6-3v3');
 symbol('Naturalista','M3 19 9 9l4 7 3-4 5 7ZM17 3a3 3 0 1 0 .01 0Z');
 symbol('Alto contraste',ring+'M12 2v20M12 6h7m-7 4h9m-9 4h9m-9 4h7');
 symbol('Adaptativo','M2 12h4l3-5 4 10 4-9 2 4h3M3 7V3h4M21 17v4h-4');

 // Optics, waveforms and instruments.
 symbol('Copa cheia','M12 22V12m0 5-4-4m4 2 4-5M6 17a5 5 0 0 1 0-10A6 6 0 0 1 18 7a5 5 0 0 1 0 10Z');
 symbol('Sem folhas',trunk+forks);
 symbol('Relevo baixo|Terreno fixo','M2 17h20M2 13l6-5 5 4 4-3 5 4');
 symbol('Histórico curto|Janela longa','M4 10a8 8 0 1 1 1 7M4 5v5h5M12 7v6l4 2');
 symbol('Banho de cor|Super vivo','M12 2C10 7 4 11 4 15a8 8 0 1 0 16 0C20 11 14 7 12 2ZM8 15q0 4 4 4');
 symbol('Ondas cruzadas|Ondas estacionárias|Dueto|Dois canais','M2 12q5-15 10 0t10 0M2 12q5 15 10 0t10 0');
 symbol('Ondas espelhadas','M2 8q5-8 10 0t10 0M2 16q5 8 10 0t10 0');
 symbol('Fio de grafite','M1 12h3c4 0 4-12 8 0s4 0 8 0h3M4 12c4 0 5 8 8 0s5 0 8 0M4 12c5 0 5-4 8 0s6 0 8 0');
 symbol('Seda diagonal|Fitas translúcidas','M2 18C5 6 19 18 22 6M2 13C5 1 19 13 22 1M2 23C5 11 19 23 22 11');
 symbol('Espelhos fixos|Reflexo interno','M12 2v20M3 4l6 8-6 8ZM21 4l-6 8 6 8Z');
 symbol('Prisma torcido','M12 2 2 17l20 4ZM2 17l11-3-1-12m1 12 9 7M5 12l13-1');
 symbol('Simetria fluida','M12 2C8 12 2 6 2 12s7 0 10 10c3-10 10-4 10-10s-6 0-10-10Z'+core);
 symbol('Papel escuro|Escuro','M5 2h9l5 5v15H5ZM14 2v6h5M9 10q-3 10 7 7-7-1-7-7Z');
 symbol('Claro','M5 2h9l5 5v15H5ZM14 2v6h5M12 10v8m-4-4h8');
 symbol('Veios finos','M6 22 9 14 7 9 12 2M9 14l6-4 2-6m-2 6 3 5 4 1');
 symbol('Fissuras largas','M3 22 9 13 6 9 14 2 11 8 17 13ZM16 12l5-5M6 9 2 7');
 symbol('Lavagem forte','M2 19Q6 2 21 3l-4 8-6 3 1 3-6 4ZM5 17 16 7');
 symbol('Gravura|Pigmento granulado|Papel granulado','M4 5h1m5-2h1m6 3h1M2 11h1m4-2h1m5 3h1m6 0h1M5 17h1m5 3h1m4-4h1m3 5h1');
 symbol('Flor de lótus|Flor de cristal','M12 20Q4 11 12 2q8 9 0 18ZM12 20Q2 20 2 8q4 0 6 3m4 9q10 0 10-12-4 0-6 3');
 symbol('Estrela de oito pontas',radialFigure(8,10,5),'spin');
 symbol('Rosácea de doze eixos|Dália|Coroa radial',radialFigure(12,10,6)+core,'spin');
 symbol('Filigrana|Linhas de nível','M7 20C-4 6 8 1 16 4s7 17-3 17S2 9 10 7s12 10 4 10-4-7-1-6');
 symbol('Pétalas alternadas|Rosa bordada',radialFigure(5,10,6)+core,'spin');
 symbol('Graves no alto','M3 3h18M5 6v14M10 6v9M15 6v6M20 6v2');
 symbol('Ataques em fio|Costura de picos|Ataques','M2 17h3l3-12 3 12h3l3-8 2 8h3M2 21h20');
 symbol('Câmera lenta|Movimento reduzido','M3 12a9 9 0 0 1 16-6M4 16l1 2m4 3h2m5-1 2-2m3-5v-2M10 8l6 4-6 4Z');
 symbol('Caneta flutuante','M6 16 7 10 17 2l5 5-9 8-7 1ZM14 5l5 5M6 16l5-5M2 21q4-4 9-1t10 0');
 symbol('Jardim bordado','M12 22V10m0 8Q2 18 2 11q9 0 10 7t10-7q-7 0-10 7M12 2a4 4 0 1 0 .01 0Z');
 symbol('Contorno contrastante|Contorno neon|Contornos neon|Contornos luminosos',radialFigure(5,10,7)+radialFigure(5,6,4));
 symbol('Fonte única','M12 10a2 2 0 1 0 .01 0ZM8 7q-5 5 0 10m8-10q5 5 0 10M5 4q-8 8 0 16M19 4q8 8 0 16');
 symbol('Quatro lâminas',radialFigure(4,10,3),'spin');
 symbol('Nove lâminas',radialFigure(9,10,3),'spin');
 symbol('Persistência visual|Persistência longa|Ecos','M5 5q-6 7 0 14M10 5q-6 7 0 14M16 6a6 6 0 1 0 .01 0Z');
 symbol('Astigmatismo',orbit+'M12 2a5 10 0 1 0 .01 0Z');
 symbol('Aberração cromática','M7 6a6 6 0 1 0 .01 0ZM12 6a6 6 0 1 0 .01 0ZM17 6a6 6 0 1 0 .01 0Z');
 symbol('Brilho difuso|Luz difusa|Halo',ring+'M12 6a6 6 0 1 0 .01 0Z','pulse');
 symbol('Panorâmica','M2 5q10 5 20 0v14q-10-5-20 0ZM6 12h12');
 symbol('Baixa','M2 20h20M4 14l5-6 6 6h-4v3H4ZM15 7l5-4m-2 8 4-2');
 symbol('Rente ao chão','M2 20h20M6 16h12M2 11h13l-4-4m4 4-4 4');
 symbol('Desativar brilho','M3 3l18 18M7 12a5 5 0 0 0 5 5m0-10a5 5 0 0 1 5 5M12 2v2M2 12h2m8 8v2m8-10h2M5 19l2-2M17 7l2-2');
 symbol('Malha longa|Perspectiva','M2 21 8 3h8l6 18ZM12 3v18M7 7h10M5 12h14M3 17h18');
 symbol('Malha espelhada infinita','M3 3h18L3 21h18ZM2 12h20M12 3v18M7 7h10M7 17h10');
 symbol('Parede ondulada','M2 5q5-5 10 0t10 0v14q-5 5-10 0T2 19ZM2 12q5-5 10 0t10 0M7 3v14m10-10v14');
 symbol('Apenas picos','M3 15h3M8 6h3m2 4h3m2 9h3');
 symbol('Barras contínuas|Barras','M4 20V8h3v12ZM10 20V3h4v17ZM17 20v-8h3v8Z');
 symbol('Linha|Osciloscópio',pulse);
 symbol('Bancada analógica|VFD','M2 5h20v14H2ZM5 15V9h10v6ZM18 10v1m0 3v1');
 symbol('Monitor de fase|Monitor X/Y',ring+'M6 18C-3 10 11 1 12 12S26 14 18 6M6 18l12-12');
 symbol('Anéis por oitava',ring+'M12 6a6 6 0 1 0 .01 0ZM12 2v20M2 12h20');
 symbol('Mapa de ataques',frame+'M7 9h3M8.5 7.5v3M15 14h3m-1.5-1.5v3M9 16h1M14 7h1');
 symbol('Preencher tela',frame+'M6 6h12v12H6Z');
 symbol('Radar inteiro',frame+'M12 5a7 7 0 1 0 .01 0ZM12 12l5-5','spin');
 symbol('Destacar picos','M2 17h5l4-10 4 10h7M11 2v2M4 5l2 2m10 0 2-2');
 symbol('Só graves|Graves dominantes','M4 20V4h4v16ZM13 20v-8m6 8v-4');
 symbol('Médios dominantes','M4 20v-9m6 9V4h4v16ZM20 20v-9');
 symbol('Agudos dominantes','M4 20v-4m6 4v-8m6 8V4h4v16Z');
 symbol('Ocultar alvos',ring+'M4 4l16 16M12 2v5m0 10v5M2 12h5m10 0h5');
 symbol('Pulso da tela','M2 4h20v16H2ZM5 12h3l2-4 4 8 2-4h3','pulse');
 symbol('Laço de cinco pontas','M12 2 18 21 2 9h20L6 21Z','spin');
 symbol('Espirais opostas|Órbitas cruzadas','M12 12C-5-10 4 31 12 12S29 28 12 12ZM12 12C-5 34 4-7 12 12S29-4 12 12Z','spin');
 symbol('Retangular',grid);
 symbol('Hexagonal','M12 5l6 3v8l-6 3-6-3V8ZM12 2v3M6 8 2 6m4 10-4 2m10 1v3m6-6 4 2M18 8l4-2');
 symbol('VU L','M2 16a10 10 0 0 1 20 0ZM12 16 6 9M3 20h7');
 symbol('VU R','M2 16a10 10 0 0 1 20 0ZM12 16l6-7M14 20h7');
 symbol('Gravador de rolos','M7 4a5 5 0 1 0 .01 0ZM17 4a5 5 0 1 0 .01 0ZM3 12l4 8h10l4-8M7 8v2m10-2v2');
 symbol('Picos estéreo','M3 6h12M3 10h8M3 14h15M3 18h10M19 6h2M15 10h2m4 4h1m-5 4h2');
 symbol('Olho mágico',ring+core+'M6 4l4 6m4 0 4-6M6 20l4-6m4 0 4 6');
 symbol('Variada|Aleatório','M2 6h4c6 0 6 12 12 12h4l-4-4m4 4-4 4M2 18h4q3 0 4-3m4-6q2-3 4-3h4l-4-4m4 4-4 4');
 symbol('Direta','M2 12h19l-6-6m6 6-6 6');
 symbol('Em arco','M2 17q10-23 20 0l-6-1m6 1-1-6');
 symbol('Aproximação','M3 21 20 4H9m11 0v11M3 12V3h9');
 symbol('Desfoque rápido|Desfoque progressivo','M3 9h5m-6 4h5m-2 4h4M16 6a6 6 0 1 0 .01 0ZM11 10h6m-6 4h4');

 // Science, spectrum and polar projections.
 symbol('Placa plana','M2 11 14 5l8 7-12 6ZM2 14l8 7 12-6');
 symbol('Seguir linha','M2 13q5-14 10 0t10 0M12 10a3 3 0 1 0 .01 0Z');
 symbol('Fixar frequência','M3 4h7m-5 0 1 9h2L9 4M7 13v8M14 20V9h7v11ZM15 9V6a2.5 2.5 0 0 1 5 0v3');
 symbol('Solo','M12 3a9 9 0 1 0 .01 0Z'+core);
 symbol('Conjunto','M7 2a5 5 0 1 0 .01 0ZM17 2a5 5 0 1 0 .01 0ZM12 12a5 5 0 1 0 .01 0Z');
 symbol('Laboratório','M8 2h8m-6 0v7l-7 11h18L14 9V2M7 14h10m-6 3h1');
 symbol('Frentes de pressão','M3 6q6 6 0 12M8 3q8 9 0 18M21 6q-6 6 0 12M16 3q-8 9 0 18');
 symbol('L/R puro','M5 5v14M19 5v14M2 12h6m8 0h6');
 symbol('Náutilo','M12 12c-5-8 11-6 5 3S0 13 4 6s21-5 17 10l-9 6v-6M4 6l6 3m4-7-1 5m8 1-4 2');
 symbol('Pérolas','M5 3a3 3 0 1 0 .01 0ZM6 12a4 4 0 1 0 .01 0ZM17 10a5 5 0 1 0 .01 0Z');
 symbol('Eco invertido','M2 4l7 8-7 8M9 4l7 8-7 8M22 4l-6 8 6 8');
 symbol('Ao vivo',core+'M7 7q-5 5 0 10M17 7q5 5 0 10M4 4q-6 8 0 16M20 4q6 8 0 16','pulse');
 symbol('Cinco segundos',ring+'M15 7H9v5h4a3 3 0 0 1 0 6H9');
 symbol('Terreno espiral','M3 16q9 10 18 0M2 11c0 9 20 9 20 0S5 0 5 9s13 5 11 0q-2-3-5 0');
 symbol('Anfiteatro','M2 5v12q10 9 20 0V5M2 5q10 9 20 0M2 11q10 9 20 0M7 9v10m10-10v10');
 symbol('Escadaria helicoidal','M12 2v20M4 5h8v4h8v4h-8v4H4v4h8');
 symbol('Arestas de néon',cube+'M3 7l9 10 9-10');
 symbol('Vista aérea','M2 7l5-4 6 4 8-4v14l-8 4-6-4-5 4ZM7 3v14m6-10v14');
 symbol('Aurora polar','M2 10q4-9 8-3t12-4M2 15q4-9 8-3t12-4M2 21l6-6 5 5 4-4 5 5');
 symbol('Marcha constante','M2 12h20M6 8v8m6-8v8m6-8v8');
 symbol('Giro Perlin|Mapa cíclico','M3 12q4-8 9 0t9 0M4 7q7-9 16 0h-5m5 0V2M20 17q-7 9-16 0h5m-5 0v5','spin');
 symbol('Estrelas em movimento','M12 12l10-10M15 16l6-4M8 9l4-6M8 10l2 4 4 2-4 1-2 5-1-5-5-1 5-2Z');
 symbol('Laços de veludo','M12 12C-1-3-1 27 12 12S25 27 12 12ZM3 9c5 0 7 4 9 7s6 4 9-2');
 symbol('Recuo','M21 6H9l-6 6 6 6h12l-6-6Z');
 symbol('Vidro em espiral','M4 3h16l-3 18H7ZM5 6q15 3 4 7t8 4');
 symbol('Fluxo sobre o vidro','M3 3h18v18H3ZM3 12q4-8 9 0t9 0');
 symbol('Limpa',ring);
 symbol('Patrulha','M4 17h16l-2-9H6ZM2 21h20M12 2v3M2 5l2 2m18-2-2 2');
 symbol('Clássico','M3 3h9v9h9v9H8v-9H3Z');
 symbol('Neon','M3 4h11v8h7v8H10v-8H3ZM3 8h7m4 8h7');
 symbol('Cromado','M3 4h11v8h7v8H8v-8H3ZM5 9l3-3m0 4 4-4m0 12 4-4m0 4 3-3');

 // Landscapes and silk patterns.
 symbol('Dunas de seda','M2 16Q7 4 22 13M2 20Q9 8 22 17M2 10Q13 1 22 9');
 symbol('Véus de aurora','M3 19Q9 16 7 5M8 21Q14 16 12 4M13 19Q19 13 17 3M18 17Q22 12 21 6');
 symbol('Laço de maré','M2 17C18 17 20-1 11 5s4 15 11 10M3 21q5-3 10-1t8-1');
 symbol('Flor de água',radialFigure(7,10,6)+core,'spin');
 symbol('Espiral de névoa','M2 17h10M5 21h14M3 13C0 1 20-1 21 10c1 8-14 7-14 0 0-6 10-5 9 0');
 symbol('Horizonte lunar','M2 16h20M4 20h10M12 2a6 6 0 1 0 6 8q-8 1-6-8Z');
 symbol('Floresta na neblina','M2 16h14M7 20h15M3 12l5-9 5 9ZM13 8l3-4 5 9h-5');
 symbol('Floresta bioluminescente','M2 19 8 5l6 14ZM8 19v3M17 2l1 5 4 1-4 1-1 5-1-5-4-1 4-1ZM18 16v6m-3-3h6');
 symbol('Complexo industrial','M2 21V10l7-4v5l6-5v5h6v10ZM18 11V3h3v8M6 16h1m4 0h1m4 0h1');
 symbol('Deserto monumental','M2 20q7-5 13-2l7 2M6 16l2-8h5l2 10M17 2a3 3 0 1 0 .01 0Z');
 symbol('Montanhas chinesas','M2 20 7 6l4 14m-2-7 5-11 5 18m-3-8 4-4 2 12M3 21h16');
 symbol('Ruínas de guerra','M3 21V5h4v4l3-1v13m5 0V4l6 3v14M5 13h2m10-2h2M2 21h20');
 symbol('Mundo glacial','M2 17l6-9 3 5 4-10 7 14ZM5 12l3 2 2-2m3-4 3 3 2-2M6 21h12');
 symbol('Maré de vidro','M2 16l5-9 5 9 4-12 6 12ZM2 20q5-3 10 0t10 0');
 symbol('Cidade neon','M2 21V9h6V3h7v9h6v9ZM5 12v5m6-10v10m7-2v2');
 symbol('THE FACTORY MUST GROW','M2 21h20M6 21l4-9-4-5 4-4 8 4M6 7l3 1m7-2-2 6 3 2m2-7 3 4-2 3M6 19h6');
 symbol('Observatório abissal','M2 5q3-4 6 0t6 0 6 0M4 20a8 8 0 0 1 16 0ZM12 12V8l5-1M8 20v-3m8 3v-3');
 symbol('Cidade de papel','M2 7l7-4 6 6 7-3v11l-7 4-6-6-7 3ZM9 3v12m6-6v12');
 symbol('Somente paisagem','M2 20l7-11 6 11m-3-6 4-4 6 10ZM17 2a3 3 0 1 0 .01 0Z');
 symbol('Com personagem','M13 2a2.5 2.5 0 1 0 .01 0ZM5 14l4-5h4l3 5h4M13 9l-3 6 5 2 1 5M10 15l-5 6');
 symbol('Permanecer','M12 22Q-3 4 12 2q15 2 0 20ZM12 6a3 3 0 1 0 .01 0Z');
 symbol('Sequência personalizada','M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12');

 // MilkDrop geometry and feedback.
 symbol('Poça alongada|Bolhas ovais',orbit+'M6 12q5-5 12 0');
 symbol('Braços abertos','M12 12Q2 9 3 4M12 12q3-10 8-9M12 12q10 3 9 8M12 12Q9 22 4 21'+core,'spin');
 symbol('Poeira estelar|Pólen luminoso',flare+'M4 4h1m14 1h1M4 19h1m14 1h1','pulse');
 symbol('Degraus de cor','M3 21v-6h6V9h6V3h6v18ZM9 15v6m6-12v12');
 symbol('Zoom respirado',frame+core,'pulse');
 symbol('Sem bordas','M2 2l20 20M8 3H3v5m0 8v5h5m8 0h5v-5m0-8V3h-5');
 symbol('Gravura radial|Corte radial',ring+'M12 2v20M2 12h20M5 5l14 14M5 19 19 5');
 symbol('Gravura em losango','M12 2 22 12 12 22 2 12ZM12 7l5 5-5 5-5-5Z');
 symbol('Relevo gravado|Relevo original','M2 19l6-9 5 6 3-4 6 7ZM2 12l6-9 5 6 3-4 6 7');
 symbol('Pétalas alongadas','M12 12C4-2 20-2 12 12C28 5 21 22 12 12C20 26 4 26 12 12C-4 19 3 2 12 12Z','spin');
 symbol('Orvalho','M12 2Q3 12 5 17a8 8 0 0 0 14-5ZM8 14q0 4 4 4');
 symbol('Rastro de tinta','M2 16q10-12 17-12l-8 9 11-5-7 9M3 20l4-3');
 symbol('Peixes circulares','M10 5a7 7 0 1 0 .01 0ZM17 12l5-5v10ZM7 10h1');
 symbol('Peixes quadrados','M3 6h13v12H3ZM16 12l6-5v10ZM7 10h1');
 symbol('Voronoi','M3 3h18v18H3ZM3 11l6-4 6 6-5 8M9 7l1-4m5 10 6-3M7 15h1m7-8h1m0 10h1');
 symbol('Nuvens de cardumes','M2 8q4-5 8 0-4 5-8 0Zm8 0 3-2v4ZM10 17q4-5 8 0-4 5-8 0Zm8 0 3-2v4Z');
 symbol('Cidade colorida','M2 21V9h6V3h7v9h6v9ZM5 12h.5m5-5h1m-1 4h1m0 5h1m5 0h1');
 symbol('Avenidas largas','M2 22 9 3h6l7 19M12 5v2m0 4v3m0 4v4');
 symbol('Convolução larga','M2 18C7 18 5 5 12 5s5 13 10 13M2 21h20');
 symbol('Convolução cerrada','M2 18h6c2 0 1-15 4-15s2 15 4 15h6M2 21h20');
 symbol('Mais riscos','M2 17l5-12M6 19l6-15M11 19l6-15M16 19l6-15');
 symbol('Menos riscos','M5 19 11 5M13 19l6-14');
 symbol('Corte diagonal','M2 19 19 2H2ZM5 22 22 5v17Z');
 symbol('Reflexo original','M3 12h18M6 9l6-7 6 7M6 15l6 7 6-7');
 symbol('Textura original','M2 9l7-7M2 16 16 2M2 22 22 2M8 22 22 8M15 22l7-7');
 symbol('Bordas de vidro|Bordas de luz','M3 3h18v18H3ZM6 16V6h10M9 18h9V9');
 symbol('Nuvens cruzadas','M3 8q4-8 10 1 6 9 9 1M3 16q4 8 10-1 6-9 9-1');
 symbol('Cor por densidade','M3 6h1m4 0h1m3 0h8M3 12h1m4 0h4m3 0h5M3 18h5m3 0h9');
 symbol('Cor por velocidade','M3 7h8M2 12h12M3 17h8M14 5l7 7-7 7');
 symbol('Multigiro',radialFigure(7,10,3),'spin');
 symbol('Dois rotores','M7 2v10M2 7h10M17 12v10m-5-5h10M3 3l8 8m2 2 8 8','spin');
 symbol('Rotores livres','M2 6l4-4 4 4M6 2v8M14 8l4-4 4 4M18 4v8M8 18l4-4 4 4m-4-4v8','spin');
 symbol('Convecção nas bordas',frame+'M6 18q-5-6 0-12m12 0q5 6 0 12M9 12h6','spin');
 symbol('Vetores diagonais','M3 11l8-8H6m5 0v5M4 20 20 4h-5m5 0v5m-7 12 8-8h-5m5 0v5');
 symbol('Malha radial',ring+'M12 7a5 5 0 1 0 .01 0ZM12 2v20M2 12h20');
 symbol('Contorno fino','M3 3h18v18H3Z');
 symbol('Faixas de cor','M2 5h20v4H2ZM2 15h20v4H2Z');
 symbol('Mel espesso','M3 3h18v7q-3-4-5 0v9a3 3 0 0 1-6 0v-7q0-5-3-1t-4-1Z','fall');
 symbol('Cisalhamento radial','M3 10q3-10 15-6L12 10ZM21 14q-3 10-15 6l6-6Z','spin');
 symbol('Sem refração','M2 12h20M7 4l-2 16M19 4l-2 16M3 3l18 18');
 symbol('Sem colar','M3 3l18 18M3 9q-2 11 9 11m4-1 3-3q4-5 2-10M9 17l3 5 3-5Z');
 symbol('Coroa oval',orbit+'M3 10 2 5l5 3 5-5 5 5 5-3-1 5M6 15l-2 4 8-2 8 2-2-4');
 symbol('Pétalas gravadas',petals+'M12 3v18','spin');
 symbol('Cinzas','M3 7h1m4-4h1m6 3h1m4 5h1M8 11h1m-5 5h1m8-2h1M2 21h20','fall');
 symbol('Halo quente',ring+'M12 6q-10 12 0 12t0-12Z');
 symbol('Jogo da Vida',grid+'M3 3l6 6m6 0 6 6M3 15l6 6m0-6 6 6m0-6 6 6');
 symbol('Refração Möbius','M12 12C1 0-2 22 8 16L16 8C26 2 23 24 12 12ZM9 2l6 20');
 symbol('Fluido azul','M12 2Q1 14 6 19t12 0Q23 14 12 2ZM5 15q3-4 7 0t7 0');
 symbol('Dentes diagonais','M2 16l3-8 4 8 3-8 4 8 3-8 3 8');
 symbol('Engrenagem radial',radialFigure(9,10,7)+core,'spin');
 symbol('Cantos luminosos',frame+'M6 9V6h3m6 0h3v3M6 15v3h3m6 0h3v-3','pulse');

 // Each swatch uses the same four stripes as the VFD picker.
 const choiceColors=new Map([
  ['Ouro',['#16626c','#ad560e','#ffd675','#ffefac']],
  ['Porcelana',['#eee7d4','#d0cbb4','#49749e','#1d3963']],
  ['Obsidiana',['#57437b','#8256bd','#a1cbff','#513965']],
  ['Neon ultravioleta',['#42fcff','#426fff','#8942ff','#ff42de']],
  ['Neon ácido',['#9dff29','#2aff40','#29ffb5','#29d9ff']],
  ['Neon magenta',['#b948ff','#ff48a2','#ff6648','#aeff48']],
  ['Âmbar e violeta',['#ff8c2a','#ffc978','#cc8cff','#9949ff']],
  ['Âmbar',['#ad501c','#f47829','#ffad45','#ffe29a']],
  ['Azul Relativístico',['#2c4ddc','#467dff','#59e2ff','#fff']],
  ['Fundo de safira',['#28376c','#2b4bc0','#4884fa','#76d8ff']],
  ['uniform:Luz:Maré de vidro',['#06afff','#72e1ff','#ff7d57','#ff2913']],
  ['uniform:Luz:Aurora',['#0dffa1','#70fadb','#c481ff','#a629ff']],
  ['Cobre e índigo',['#4f45ff','#9385ff','#ffce7a','#ff8a1f']],
  ['Gelo e fogo',['#53ccff','#c0f8ff','#ffb42d','#fb5531']],
  ['Fósforo neon',['#13aaff','#6064ff','#ec44ff','#f7baff']],
  ['Fósforo âmbar',['#ff951f','#ffc14b','#ffdb77','#fff7ad']],
  ['Linha arco-íris',['#ff6086','#ffcd44','#42edac','#6887ff']],
  ['Cores por frequência',['#f4556e','#ffba49','#39f3ac','#659aff']],
  ['Mistura fria',['#5377f8','#60bfff','#58eded','#c9ffff']],
  ['Mistura quente',['#e64b6b','#ff8554','#ffc744','#fff294']]
 ]);
 function hasModelIcon(name){return modelIcons.has(name)||choiceColors.has(name)||/^\d+×$/.test(name);}
 function modelIcon(name){
  const colors=choiceColors.get(name);
  if(colors)return colorStripes(colors);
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
  const colors=window.PutsVFD.palettes[index];
  if(!colors)return modelIcon('VFD:Brilho HDR intenso');
  return colorStripes(colors.map(rgb=>'rgb('+rgb.map(v=>Math.round(255*Math.sqrt(v))).join(',')+')'));
 }
 function colorStripes(colors){
  const swatch=document.createElementNS('http://www.w3.org/2000/svg','svg');
  swatch.setAttribute('viewBox','0 0 24 24');
  swatch.setAttribute('aria-hidden','true');
  swatch.setAttribute('class','model-icon');
  for(let i=0;i<4;i++){
   const bar=document.createElementNS(swatch.namespaceURI,'path');
   bar.setAttribute('d','M'+(4.5+i*5)+' 6v12');
   bar.style.stroke=colors[i]||colors[0];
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

 function variantButtons(){
  return [...$('quick-model').querySelectorAll('.variant-choice:not([hidden]):enabled')];
 }
 function activate(look,firstVariant=false){
  closeModels();
  clearQuickPreview();
  active?.finishStyle();
  clearModelFrame();
  active=look;
  syncPaletteChoices(look);
  const color=stageLook;
  restorePalette(look);
  tint.value=color.tint??defaultTint;
  updateStage();
  renderControls(look);
  // Wait for the incoming controls. A variant can be a model or a shader field.
  if(firstVariant){
   const first=variantButtons()[0];
   if(first&&first.ariaPressed!=='true'){
    first.click();
    if(look.modelChanged())look.commitModel();
   }
  }
  window.ControlStudio?.attach(look);
  // A worker or a lazy dependency may finish after the preset-loaded event.
  document.dispatchEvent(new Event('avs-palette-ready'));
  if(look.key==='file:presets/antese.js')document.dispatchEvent(new Event('avs-antese-palette-change'));
  if(look.key==='file:presets/vfd.js'||look.key==='file:presets/mograph.js'||look.key==='file:presets/science-chladni.frag')document.dispatchEvent(new Event('avs-preset-model-change'));
 }

 const modelPicker=$('model-picker');
 // The same summary buttons serve crowded decks and small screens.
 // Close a disclosure when resizing back into the inline layout.
 matchMedia('(max-width:700px), (max-height:500px) and (max-width:1000px)')
  .addEventListener('change',()=>closeModels());
 function closeModels(restoreFocus=false){
  const open=modelPicker.querySelector('.model-summary[aria-expanded=true]');
  if(!open)return;
  quickHover.resumeOnMove();
  open.setAttribute('aria-expanded','false');
  modelPicker.removeAttribute('data-expanded');
  delete document.body.dataset.choiceFocus;
  if(restoreFocus)open.focus({preventScroll:true});
 }
 modelPicker.addEventListener('click',event=>{
  const choice=event.target.closest('.model-options:not([data-multiple]) button');
  if(choice)closeModels(true);
 });
 document.addEventListener('click',event=>{
  if(!modelPicker.contains(event.target))closeModels();
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeModels(true);
 });
 document.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||!event.key.startsWith('Arrow'))return;
  const group=modelPicker.querySelector('.model-summary[aria-expanded=true]+.model-options');
  if(!group||!group.parentElement.contains(event.target))return;
  const items=[...group.querySelectorAll('button:enabled:not([hidden])')];
  const index=items.indexOf(event.target);
  const style=getComputedStyle(group),dir=style.direction==='rtl'?-1:1;
  const columns=style.display==='grid'?style.gridTemplateColumns.split(' ').length:1;
  const step={ArrowLeft:-dir,ArrowRight:dir,ArrowUp:-columns,ArrowDown:columns}[event.key];
  const next=index<0?items.find(button=>button.ariaPressed==='true')||items[0]:items[clamp(index+step,0,items.length-1)];
  event.preventDefault();event.stopImmediatePropagation();
  next?.focus();
 },true);
 window.addEventListener('blur',()=>closeModels());
 // Travel options describe the route, independently of the color variation.
 const worlds={bruma:'Floresta na neblina',bosque:'Floresta bioluminescente',forja:'Complexo industrial',
  dunas:'Deserto monumental',jade:'Montanhas chinesas',frente:'Ruínas de guerra',orbita:'Mundo glacial',
  neon:'Cidade neon',fabrica:'THE FACTORY MUST GROW',
  salina:'Maré de vidro',abissal:'Observatório abissal',dobras:'Cidade de papel'};
 const travelChoices={
  world:['Paisagem',worlds],
  traveler:['Viajante',{'1':'Com personagem','0':'Somente paisagem'}],
  travel:['Modo de viagem',{auto:'Automático',hold:'Permanecer',shuffle:'Aleatório',custom:'Sequência personalizada'}],
  pace:['Ritmo do viajante',{music:'Seguir a música',slow:'Passeio contemplativo',walk:'Caminhada',run:'Corrida',jog:'Trote',sprint:'Fuga máxima'}],
  character:['Personagem',{male:'Masculino',female:'Feminino',neutral:'Neutro',alien:'Alien'}],
  action:['Atuação',{auto:'Automática',contemplate:'Contemplação',despair:'Desespero',pull:'Puxando',push:'Empurrando',carry:'Carregando',think:'Pensativo',fear:'Medo',escape:'Fuga',recover:'Recuperando o fôlego',tired:'Caminhada exausta',stumble:'Recuperando o equilíbrio',relief:'Alívio',second:'Segundo fôlego'}],
  stay:['Tempo por paisagem',{music:'Seguir a música',30:'30 segundos',60:'1 minuto',120:'2 minutos',300:'5 minutos',600:'10 minutos',infinite:'Infinito'}]
 };
 function journeyOptions(saved={},params=new URLSearchParams(),factory=false){
  const trip={world:'bruma',traveler:'1',travel:'auto',stay:'music',pace:'music',character:'male',action:'auto'};
  for(const [name,[,choices]] of Object.entries(travelChoices)){
   const v=params.get(name)??saved[name];
   if(Object.hasOwn(choices,v))trip[name]=v;
  }
  if(factory){
   const {traveler,character,pace,action}=trip;
   return {traveler,character,pace:pace==='music'?'walk':pace,action};
  }
  const route=(params.get('journey-route')??saved['journey-route']??'').split(',').filter(w=>Object.hasOwn(worlds,w));
  trip['journey-route']=new Set(route).size>=2?[...new Set(route)].join(','):'bruma,jade,neon';
  return trip;
 }
 function journeyControls(look,addRow){
  const trip=look.values.journey,fields={};
  // Count actual visits only. Thumbnails and shared links keep their own seed.
  look.values.nextFactoryTrip=()=>{
   const key='avs-factory-trip-v1',last=read(key,null);
   const next=Number.isSafeInteger(last)?last+1:Math.floor(Math.random()*0x1000000);
   save(key,next);
   return next;
  };
  const group=document.createElement('div'),routeBox=document.createElement('div');
  const route=()=>trip['journey-route'].split(',');
  function update(saveChanges){
   if(fields.stay){
    fields.stay.value=trip.stay;
    fields.stay.parentElement.hidden=trip.travel==='hold';
   }
   for(const name of ['pace','character','action']){
    fields[name].value=trip[name];
    fields[name].disabled=trip.traveler==='0';
   }
   look.syncFields?.();
   routeBox.hidden=trip.travel!=='custom';
   if(saveChanges){
    look.record.journey={...trip};
    look.persist();
   }
   if(active===look)document.dispatchEvent(new Event('avs-preset-model-change'));
  }
  function select(title,options,parent){
   const label=document.createElement('label'),input=document.createElement('select');
   label.className='field';label.append(title,input);parent.append(label);
   for(const [value,text] of Object.entries(options))input.add(new Option(text,value));
   return input;
  }
  for(const [name,[title,options]] of Object.entries(travelChoices)){
   if(!Object.hasOwn(trip,name))continue;
   const change=value=>{
    trip[name]=value;
    if(name==='travel'&&trip.travel==='custom'&&!route().includes(trip.world))trip.world=route()[0];
    update(true);
   };
   if(['stay','pace','character','action'].includes(name)){
    const choices=look.values.factory&&name==='pace'
     ?Object.fromEntries(['slow','walk','jog','run','sprint'].map(key=>[key,options[key]])):options;
    const input=fields[name]=select(title,choices,name==='stay'?group:$('preset-filters'));
    input.id='journey-'+name;
    input.onchange=()=>change(input.value);
   }else{
    const keys=Object.keys(options);
    addRow(title,keys.map((_,i)=>i),false,0,{
     usageKey:'journey_'+name,min:0,options:Object.values(options),read:()=>keys.indexOf(trip[name]),choose:id=>change(keys[id])
    });
   }
  }
  // The standalone factory shares the actor, but never changes worlds.
  if(look.values.factory){
   look.syncJourney=()=>update(false);
   look.resetJourney=()=>{Object.assign(trip,journeyOptions(undefined,undefined,true));update(true);};
   update(false);
   return;
  }
  const sequence=document.createElement('ol');
  routeBox.append(sequence);
  const add=select('Adicionar à rota',{},routeBox);
  function list(){
   sequence.replaceChildren();add.replaceChildren(new Option('Escolher paisagem',''));
   const order=route();
   sequence.className='journey-stops';
   for(const [index,id] of order.entries()){
    const li=document.createElement('li'),row=document.createElement('div'),name=document.createElement('span');
    name.textContent=worlds[id];name.id='stop-'+id;
    row.append(name);li.append(row);sequence.append(li);
    function action(symbol,title,disabled,change){
     const button=document.createElement('button');
     button.type='button';button.className='text-button';button.textContent=symbol;
     button.setAttribute('aria-label',title);button.setAttribute('aria-describedby',name.id);
     button.title=title;button.disabled=disabled;
     button.onclick=()=>{
      change();trip['journey-route']=order.join(',');
      list();update(true);
      const focus=sequence.children[Math.min(index,order.length-1)];
      focus?.querySelector('button:enabled')?.focus();
     };
     row.append(button);
    }
    action('↑','Mover para cima',index===0,()=>order.splice(index-1,0,...order.splice(index,1)));
    action('↓','Mover para baixo',index===order.length-1,()=>order.splice(index+1,0,...order.splice(index,1)));
    action('×','Remover da rota',order.length<=2,()=>{
     order.splice(index,1);
     if(trip.world===id)trip.world=order[0];
    });
   }
   for(const id in worlds)if(!order.includes(id))add.add(new Option(worlds[id],id));
   add.disabled=add.options.length===1;
  }
  add.onchange=()=>{
   if(!add.value)return;
   trip['journey-route']+=','+add.value;
   list();update(true);
  };
  group.append(routeBox);
  panel.append(group);list();
  // The selector changes before the cut. Attribute the new landscape
  // only when the renderer actually switches chapters halfway through it.
  let lastWorld,lastUsage;
  look.journeyUsage=world=>{
   if(lastWorld===world&&lastUsage===look.usage)return lastUsage;
   if(lastWorld===world&&lastUsage&&look.usage?.variant!=='journey_world_'+world)return lastUsage;
   lastWorld=world;
   return lastUsage=look.usage;
  };
  look.values.onWorld=world=>{
   if(active!==look)return;
   look.autoWorld=trip.world!==world;
   trip.world=world;update(false);
   look.autoWorld=false;
  };
  look.syncJourney=()=>{list();update(false);};
  look.resetJourney=()=>{Object.assign(trip,journeyOptions());list();update(true);};
  update(false);
 }
 const factoryFields=[
  ['density','Densidade da fábrica','Ajusta a presença da indústria na paisagem. Em 0×, só aparece a floresta.'],
  ['attacks','Frequência de ataques','Ajusta a frequência com que surgem inimigos.'],
  ['bots','Robôs da fábrica','Ajusta a atividade dos robôs da fábrica.'],
  ['pollution','Poluição industrial','Ajusta a intensidade da fumaça industrial.'],
  ['cycle','Velocidade do ciclo dia e noite','Em 1×, um dia completo dura oito minutos. Em 0×, a iluminação fica fixa.'],
  ['events','Eventos raros','Ajusta a frequência dos eventos raros.']
 ].map(([name,label,hint])=>({...slider(name,label,0,3,.05,1),hint,bounded:true,unit:'×',factory:true}));
 function factoryOptions(saved={},params=new URLSearchParams()){
  return Object.fromEntries(factoryFields.map(({name,min,max,value})=>{
   const raw=params.get('factory-'+name)??saved?.[name];
   const number=typeof raw==='number'||typeof raw==='string'&&raw.trim()?Number(raw):NaN;
   return [name,Number.isFinite(number)?clamp(number,min,max):value];
  }));
 }
 // Named choices are variants by default. Keep simulation and hardware settings
 // in the panel, and expose a small set of artistic sliders for each preset.
 const detailedChoices=new Set([
  'quality','metricModel','supersample','fallDuration','holdEnd','units','density','fragments','rockDetail','deepRate'
 ]);
 const filterFields={
  'shader-saturn':'iceDust iceFog',
  'relativistic-odyssey':'bloom blur grain exposure astigmatism retention',
  'shader-fractal-halo':'stars core echo',
  'shader-nebula-drift':'stars dust emission echo',
  'mograph':'morph zoom',
  'shader-arrays':'twist copies',
  'arrays':'twist copies',
  'shader-storm':'rain flash',
  'analog-rhythm':'bloom wear zoom',
  'antese':'historySec cutoffDb halo cycles',
  'vfd':'ledGain ledMode ledTest ledDb ledZoom ledAngle ledGlow tubeInfo tubeBars tubeProfile tubeCalm tubeFace tubeControls tubeBacklight',
  'kaleido-liquid':'glow trail',
  'perlin-current':'wash',
  'embroidery-hoop':'stitchSpeed',
  'terrain-history':'lineGain',
  'science-chladni':'escala',
  'science-cochlea':'prisma torcao',
  'science-duet':'refracao distancia',
  'shader-chromatic-tide':'pigment',
  'shader-electric-estuary':'relief causticas',
  'shader-menger':'desfoque polimento',
  'shader-opal':'cintilancia iridescencia desfoque',
  'shader-phosphor-current':'depth',
  'shader-space-grid':'relevo',
  'shader-space-planes':'relevo',
  'shader-space-ring':'relevo',
  'zen-harmonics':'waveDepth colorDrift',
  'zen-pond-garden':'Peixes Intensidade',
  'zen-line-atlas':'espessura colorDrift',
  'motion-study-15':'trackCoil trackWarm trackPeriod trackPeriod2 trackRadius trackGap sceneZoom trackFloor trackCeiling trackShake trackParticles trackSparks',
  'motion-studies':'espessura',
  'zen-string-spiral':'grafite'
 };
 const uniformNames={
  audioAmount:'Reatividade musical',velocidade:'Velocidade',zoom:'Zoom',giro:'Giro',figura:'Figura',
  foco:'Foco',abertura:'Abertura',dobra:'Dobra',orbita:'Órbita',tensao:'Tensão',harmonia:'Harmonia',
  ganho:'Ganho',frequencia:'Frequência',voltas:'Voltas',Memoria:'Memória',Optica:'Óptica'
 };
 const filterLabels={
  trackCoil:'Estilo do traço',trackWarm:'Paleta do traço',trackPeriod:'Tempo por volta',trackPeriod2:'Tempo por volta da segunda',trackRadius:'Raio da órbita',trackGap:'Distância entre órbitas',
  trackFloor:'Chão',trackCeiling:'Teto',trackShake:'Tremer a tela',trackParticles:'Partículas',trackSparks:'Centelhas',
  escala:'Escala',prisma:'Prisma',torcao:'Torção',refracao:'Refração',distancia:'Distância',
  pigment:'Pigmento',relief:'Relevo',causticas:'Cáusticas',desfoque:'Desfoque',polimento:'Polimento',
  cintilancia:'Cintilação',iridescencia:'Iridescência',depth:'Profundidade',relevo:'Relevo',
  espessura:'Espessura',waveDepth:'Profundidade das ondas',colorDrift:'Variação de cor',grafite:'Grafite',Intensidade:'Intensidade do filtro'
 };
 function renderControls(look){
  panel.replaceChildren();
  const filters=$('preset-filters');
  filters.replaceChildren();
  const slug=look.key.replace(/^file:presets\//,'').replace(/\.(js|frag)$/,'');
  const entryStage=structuredClone(stageLook),entryPalette=palette.value,entryStyle=look.selectedStyle;
  const {localStyle,localPalette}=look.record;
  const quickFields=new Set(filterFields[slug]?.split(' '));
  const isFilter=field=>quickFields.has(field.name.replace(/^uniform:/,''))||['light','hue','saturation'].includes(field.name);
  const shaderPanel=$('shader-parameters');
  shaderPanel.replaceChildren();
  const quick=$('quick-variation');
  const levelBar=$('style-level'),range=levelBar.querySelector('input'),percent=levelBar.querySelector('output');
  levelBar.hidden=true;
  look.showLevel=showLevel;
  function showLevel(open){
   const index=look.selectedStyle,style=look.variations[index];
   levelBar.hidden=!open||!style.level;
   for(const button of quick.children){
    if(button.hasAttribute('aria-controls'))button.setAttribute('aria-expanded',String(!levelBar.hidden&&button===quick.children[index]));
   }
   if(levelBar.hidden)return;
   levelBar.dataset.level=style.level;
   levelBar.querySelector('span').textContent=style.label;
   range.value=Math.round(intensity(index,look.variations)*100);
   paintLevel();
  }
  function paintLevel(){
   range.style.setProperty('--fill',range.value+'%');
   percent.value=range.value+'%';
   range.setAttribute('aria-valuetext',percent.value);
  }
  range.oninput=()=>{
   clearQuickPreview();
   const style=look.variations[look.selectedStyle];
   (stageLook.levels??={})[style.level]=range.valueAsNumber;
   look.introColors=false;
   look.load();
   paintLevel();
   syncFields();
  };
  range.onchange=()=>{save(stageKey,stageLook);document.dispatchEvent(new Event('avs-look-change'));};
  range.onkeydown=event=>{
   if(event.key==='Escape'){
    showLevel(false);
    quick.children[look.selectedStyle].focus({preventScroll:true});
   }
  };
  const focusedStyle=[...quick.children].indexOf(document.activeElement);
  quick.replaceChildren(...look.variations.map(({label,icon,prismatic,level},index)=>{
   const button=quickButton(label);
   button.hidden=button.disabled=!!look.variations[index].hidden;
   button.setAttribute('aria-keyshortcuts','Shift+'+(index+1));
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
  function previewStyle(index){
   look.previewStyle(index,true);
   updatePalette(true);
   refreshFilter();
  }
  look.enableCalm=()=>{
   const index=look.variations.findIndex(style=>style.level==='calm');
   if(index>=0&&look.selectedStyle!==index)applyVariation(index,false);
  };
  function applyVariation(index,open=true){
   if(!look.variations[index]||look.variations[index].hidden)return;
   if(index===look.selectedStyle){
    previewStyle();
    showLevel(levelBar.hidden);
    return;
   }
   look.introColors=false;
   const style=look.variations[index];
   if(style.local)look.record.localStyle=style.id;
   else{
    delete look.record.localStyle;
    stageLook.style=index;
   }
   save(stageKey,stageLook);
   look.previewStyle(undefined,true);
   look.persist();
   refreshVariation(open);
   updatePalette(true);
  }
  const modelGroup=$('quick-model');
  const host=modelGroup.parentElement;
  const musicalScenes=slug==='reator'||slug==='antese'||slug.startsWith('pista-');
  const febre=slug==='pista-febre';
  const dragon=slug==='voos-dragon';
  modelPicker.toggleAttribute('data-scenes',musicalScenes&&!febre);
  // Leave the plot available for touch inspection while picking a scene.
  const instrument=slug==='antese';
  modelPicker.toggleAttribute('data-instrument',instrument);
  const garden=look.key==='file:presets/zen-pond-garden.frag';
  const treeControls=[];
  const visibleFields=slug==='relativistic-odyssey'
   ?look.fields.filter(f=>common.includes(f)||['diskPalette','visor','vignette','bloom','blur','grain','exposure','astigmatism','retention','flight','diskMusic'].includes(f.name))
   :look.fields.filter(field=>!field.detail);
  if(slug==='motion-study-15'){
   const order=[...quickFields].map(name=>'uniform:'+name);
   const rank=field=>order.includes(field.name)?order.indexOf(field.name):order.length;
   visibleFields.sort((a,b)=>rank(a)-rank(b));
  }
  const switches=visibleFields.filter(field=>field.effectSwitch||
   ['jets','syncEcho','still','alertPulse','gForce','diskMusic','explosions'].includes(field.name))
   .map(field=>({...field,effectSwitch:true}));
  if(slug==='relativistic-odyssey'){
   const mounted=()=>look.fieldValue('cockpit')===2||!look.fieldValue('cockpit')&&look.values.model===14;
   switches.unshift({name:'cockpit',label:'Cabine',effectSwitch:true,isOn:mounted,patch:()=>({cockpit:mounted()?1:2})});
  }
  const switched=new Set(switches.map(field=>field.name));
  const shaderChoices=visibleFields.filter(field=>field.options&&!switched.has(field.name)&&
   !tubeFields.includes(field)&&!contextualFocus.has(field.name)&&!detailedChoices.has(field.name)&&!isFilter(field));
  const split=garden&&shaderChoices.length>=6;
  modelPicker.toggleAttribute('data-split-choices',split);
  modelPicker.prepend(host);
  modelPicker.querySelectorAll('.shader-choice-bank').forEach(node=>node.remove());
  host.hidden=false;
  host.querySelector('.model-summary')?.remove();
  document.getElementById('board-light-toggle')?.remove();
  modelPicker.querySelectorAll('.model-extra').forEach(node=>node.remove());
  const options=look.options;
  const {rows,effects,selected,choose,bench}=options;
  const controlsById=[],summaries=[],scopedRows=[];
  const effectPreviews=new WeakMap();
  let fieldsBeforePreview;
  const catalog=cardVariants(look.key,true);
  let first=true,last=host;
  const ledViews=[35,36,37,38];
  const tubeFamilies=look.key==='file:presets/vfd.js'?[[15,18],[16,17],ledViews]:[];
  function addRow(title,ids,toggles,mode=0,field=null,family=null){
   const group=first?modelGroup:document.createElement('div');
   const scenes=first&&musicalScenes;
   const iconOnly=first&&febre;
   group.toggleAttribute('data-icon-only',iconOnly);
   const row=first?host:document.createElement('div');
   if(!first){
    row.className='look-row model-extra';
    if(slug==='shader-saturn'){
     row.hidden=true;row.dataset.saturnDetail='';
    }
    row.append(document.createElement('span'),group);
    last.after(row);last=row;
   }
   first=false;
   if(family)summaries.push(()=>{row.hidden=!family.includes(options.value);});
   const current=()=>family?(family.includes(options.value)?options.value:family[0]):
    tubeFamilies.find(pair=>pair.includes(options.value))?.[0]??selected(options.value,ids);
   if(mode)scopedRows.push({row,mode});
   if(garden&&field?.name==='uniform:Arvores')treeControls.push(row);
   const fieldValue=()=>field.read?field.read():look.fieldValue(field.name);
   row.firstElementChild.textContent=title;
   group.dataset.field=field?.name||'';
   group.dataset.choiceKey=field?.name||field?.usageKey||(toggles?'':'model:'+ids.find(id=>id!==0));
   group.className='model-options';
   group.id ||= 'model-options-'+summaries.length;
   // Field switches use the existing per-style edits, leaving camera IDs intact.
   const enabled=id=>id.isOn?id.isOn():id.effectSwitch?look.fieldValue(id.name)!==0:options.enabled(options.value,id);
   function optionLabel(id){
    if(family===ledViews&&id===ledViews[0])return 'Placa';
    if(id.effectSwitch)return id.label;
    if(!field&&!family&&tubeFamilies.length&&id===16)return 'VU';
    if(field)return field.options[id-field.min];
    if(slug==='relativistic-odyssey'&&id===14)return 'Câmera de bordo';
    if(id!==0)return look.models[id];
    if(slug==='shader-fire'&&ids[1]===3)return 'Natural';
    if(slug==='shader-club-fog')return {14:'Fluxo musical',17:'Natural',19:'Balanço',21:'Desligado'}[ids[1]]??look.models[id];
    if(look.key==='file:presets/mograph.js')return {2:'Cerâmica',13:'Articulações',15:'Anfiteatro'}[ids[1]]??look.models[id];
    if(look.key==='file:presets/arrays.js')return {7:'Quadrado',10:'Iridescente'}[ids[1]]??look.models[id];

    if(look.key==='file:presets/shader-aperture-run.js'&&ids[1]===12)return 'Túnel de íris';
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
   const antesePalette=instrument&&field?.name==='palette';
   const vfd=look.key==='file:presets/vfd.js';
   if(vfd&&(toggles||field?.name.startsWith('tube')))summaries.push(()=>{row.hidden=ledViews.includes(options.value)});
   const groupIcon=!vfd&&field&&((garden&&modelIcon('Jardim: '+title))||modelIcon(title));
   if(groupIcon)summary.prepend(groupIcon);
   if(field?.hint)summary.dataset.choiceHint=field.hint;
   const zenEffects=toggles&&look.key==='file:presets/zen-string-spiral.frag';
   const fractal=!field&&look.key==='file:presets/fractal-julia.js';
   const palette=field?.name==='tubeColor';
   // Resolve the original choice before translation. The same words can
   // name a landscape, an optical effect or a palette in different fields.
   function drawingName(name){
    if(iconOnly)return 'Febre:'+name;
    if(dragon&&!field&&name==='Original')return 'Ryū:Original';
    if(!field?.name)return name;
    const key=(garden?'Jardim: ':field.name+':')+name;
    return hasModelIcon(key)?key:name;
   }
   const illustrated=field?.name?.startsWith('uniform:')&&ids.every(id=>hasModelIcon(drawingName(optionLabel(id))));
   const compact=vfd?(!field||field.name==='ledDark'):fractal||!field&&(!toggles||zenEffects)&&ids.every(id=>hasModelIcon(drawingName(optionLabel(id))));
   group.classList.toggle('geometry-options',title==='Geometria');
   if(compact||antesePalette){
    if(compact)summary.classList.add('icon-summary');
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
     modelPicker.setAttribute('data-expanded','');
     document.body.dataset.choiceFocus=group.id;
     const selected=group.querySelector('button[aria-pressed=true]:not([hidden])');
     (selected||group).scrollIntoView({block:'nearest',inline:'nearest'});
    }
   };
   summaries.push(()=>{
    const count=toggles?ids.filter((id,i)=>!group.children[i].hidden&&enabled(id)).length:0;
    value.textContent=field?optionLabel(fieldValue()):
     toggles?String(count):optionLabel(current());
    if(field===vuMask||vfd&&field&&!compact&&field.name!=='tubeZoom'){
     summary.querySelector('svg')?.remove();
     const icon=palette?paletteIcon(fieldValue()):modelIcon((field===vuMask?'VU:':'VFD:')+value.textContent);
     if(icon)summary.prepend(icon);
    }
    if(compact){
     summary.querySelector('svg')?.remove();
     const glyph=toggles?(ids.includes(16)?16:20):selected(options.value,ids);
     const icon=modelIcon(vfd?'VFD:'+(toggles?title:value.textContent):fractal?'Fractal:'+glyph:zenEffects?'Zen: efeitos':drawingName(value.textContent));
     if(icon)summary.prepend(icon);
    }
    summary.classList.toggle('has-effects',count>0);
   });
   group.setAttribute('role','group');
   group.setAttribute('aria-label',title);
   group.toggleAttribute('data-multiple',toggles);
   group.toggleAttribute('data-vfd-zoom',field?.name==='tubeZoom');
   group.replaceChildren(...ids.map(id=>{
    const button=quickButton(optionLabel(id));
    if(id.name)button.dataset.field=id.name;
    if(toggles)button.dataset.choiceKey=id.name||'effect:'+id;
    if(id.effectSwitch&&id.hint)button.dataset.choiceHint=id.hint;
    button.className=toggles?'effect-switch':'variant-choice';
    const name=optionLabel(id);
    if(instrument&&id.name==='comic')button.classList.add('antese-comic');
    if(dragon&&!field)button.dataset.choiceHint=id===8?'O dragão dourado entre anéis de gelo.':id===7?'Ryū voa ao redor do trilho original.':
     id===0?'Ryū persegue uma pérola luminosa.':'Ryū protege uma pérola luminosa.';
    if(slug==='spectral-weave'&&name==='Blocos laterais')button.dataset.choiceHint='As células da Tapeçaria original fluem do centro para as bordas. Clique no palco para inverter o fluxo.';
    if(family)button.className='instrument-style';
    if(fractal||vfd)button.title=name;
    if(field===vuMask){
     button.title=name;
     button.dataset.choiceHint=window.PutsFieldHint?.(slug,field.name)||'';
    }
    if(field?.name==='tubeCamera'&&id)button.dataset.choiceHint=window.PutsFieldHint?.('vfd','tubeCamera')||'';
    if(field?.name==='tubeRoute')button.dataset.choiceHint=id?'A câmera explora apenas o mostrador selecionado.':'A câmera percorre os mostradores ao ritmo da música.';
    if(vfd&&field)button.className=palette?'palette-choice icon-option':'zoom-choice';
    const icon=field===vuMask?modelIcon('VU:'+name):palette?paletteIcon(id):vfd?modelIcon('VFD:'+name):fractal?modelIcon('Fractal:'+id):field?.hint&&gardenPalettes.has(name)?gardenPainting(name):
     (id.effectSwitch&&modelIcon(id.name))||modelIcon(drawingName(name));
    if(field?.hint)button.dataset.choiceHint=name==='Variável'?
     (title==='Céu'?'A seed escolhe uma das seis iluminações do céu.':'A seed escolhe entre espelho, correnteza e chuva.'):gardenOptionHints[name]??field.hint;
    if(iconOnly&&id===0)button.dataset.choiceHint='Segure D ou toque e segure a imagem. Solte e espere o grave.';
    if(icon&&(!scenes||iconOnly)){
     if(field&&!field.hint&&!palette&&!illustrated)button.classList.add('shader-choice-with-icon');
     else button.classList.add('icon-option');
     button.prepend(icon);
    }
    const active=()=>field?fieldValue()===id:
     toggles?enabled(id):current()===id;
    const next=()=>{
     if(toggles)return options.toggle(options.value,id);
     if(!family&&tubeFamilies.some(pair=>pair[0]===id&&pair.includes(options.value)))return options.value;
     const value=choose(options.value,ids,id);
     return bench&&id!==1?value&~6:value;
    };
    button.onclick=()=>{
     if(field?.choose){
      field.choose(id);
      return;
     }
     if(id.patch&&id.name==='cockpit'){
      editField(id,id.patch().cockpit);
      look.persist();syncFields();document.dispatchEvent(new Event('avs-preset-model-change'));return;
     }
     if(id.patch){
      const edits=look.record.edits;
      const style=edits[look.selectedStyle]??={};
      if(id.memory&&active())style[id.memory]=look.values[id.name];
      for(const [name,value] of Object.entries(id.patch()))editField({name},value);
      look.persist();
      syncFields();
      return;
     }
     if(id.effectSwitch){
      editField(id,active()?0:1);
      if(sharedFields.has(id.name)){save(stageKey,stageLook);document.dispatchEvent(new Event('avs-look-change'));}
      else look.persist();
      syncFields();
      if(instrument&&id.name==='comic')closeModels(true);
      if(slug==='relativistic-odyssey'&&id.name==='visor')document.dispatchEvent(new Event('avs-preset-model-change'));
      return;
     }
     if(field){
      editField(field,id);
      if(sharedFields.has(field.name)){save(stageKey,stageLook);document.dispatchEvent(new Event('avs-look-change'));}
      else look.persist();
      syncFields();
      if(['hudMode','tubeCamera','tubeRoute','ledDark','uniform:Camera','uniform:Palco'].includes(field.name))document.dispatchEvent(new Event('avs-preset-model-change'));
      return;
     }
     options.value=next();
     if(options.packed)look.record.mods=options.value;
     else look.record.model=options.value;
     look.applyModel();
     look.persist();
     sync();
     document.dispatchEvent(new Event('avs-preset-model-change'));
    };
    // Stable catalog slots, independent of translated labels and effect masks.
    const fieldKey=field?.name??field?.usageKey;
    const slot=fieldKey ? fieldKey.replace(/^uniform:/,'u_')+'_'+id : 'm'+id;
    const label=typeof id==='number'&&!field?String(look.models[id]||'').normalize('NFD')
     .replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').slice(0,38):'';
    const effect=toggles ? id.name||'fx'+id+'_'+label : null;
    if(effect)button.addEventListener('click',()=>{look.manualEffect=effect;},{capture:true});
    controlsById.push({button,active,row,toggles,effect,id,ids,family,slot:label?slot+'_'+label:slot,primary:group===modelGroup,field:fieldKey,shortcut:id.shortcut});
    // The studio uses stills. On stage, prefer symbols for shapes and effects.
    let preview;
    if(field?.name?.startsWith('uniform:')&&field.labels)preview='u-'+field.name.slice(8)+'-'+id;
    else if(!field&&typeof id==='number'&&catalog.length){
     const base=catalog[0].model;
     const target=toggles?options.toggle(base,id):choose(base,ids,id);
     preview=catalog.find(v=>v.model===target)?.model;
    }
    if(!iconOnly&&preview!=null&&look.key.startsWith('file:')&&slug!=='zen-string-spiral'){
     const src=window.AvsPreviews?.url(look.key,preview);
     if(src){
      button.dataset.previewImage=src;
      // Named scenes are easier to identify from their composition. Keep the
      // caption in the DOM for translation and as a fallback for a missing still.
      if((!icon||scenes)&&!field&&!toggles){
       const img=document.createElement('img');
       img.alt='';img.draggable=false;img.loading='lazy';img.decoding='async';
       img.onerror=()=>img.remove();
       img.src=src;
       button.prepend(img);
      }
     }
    }
    // Do not restart a journey or a running camera on accidental pointer entry.
    if(scenes||dragon&&!field||antesePalette||instrument&&id.name==='comic'||field?.choose||['atelierPainting','saturnTrip','cassiniScene','route','tubeCamera','tubeRoute','ledDark'].includes(field?.name))return button;
    let show,restore;
    const commit=button.onclick;
    if(field||id.effectSwitch){
     const name=field?.name??id.name;
     show=()=>{
      look.finishStyle();
      const patch=id.patch?id.patch():{[name]:field?id:Number(!active())};
      fieldsBeforePreview=Object.fromEntries(Object.keys(patch).map(k=>[k,look.values[k]]));
      Object.assign(look.values,patch);
     };
     restore=()=>{Object.assign(look.values,fieldsBeforePreview);fieldsBeforePreview=undefined;};
     button.onclick=()=>{clearQuickPreview();commit();};
    }else{
     show=()=>{
      if(vfd&&look.values.tubeCamera&&!ledViews.includes(options.value)&&!ledViews.includes(id))return;
      look.previewModel(next(),toggles);
     };
     restore=()=>look.previewModel(undefined,toggles);
     button.onclick=()=>{commit();clearQuickPreview();};
    }
    const bindHover=target=>quickHover.bind(target,show,restore);
    bindHover(button);
    effectPreviews.set(button,bindHover);
    return button;
   }));
  }
  function sync(){
   if(look.controls)window.ControlStudio?.syncReset();
   const selectedValues={...look.values,model:options.value};
   if(slug==='vfd')selectedValues.tubeFocus=look.fieldValue('tubeFocus');
   if(slug==='analog-rhythm'){
    selectedValues.shot=look.fieldValue('shot');
    selectedValues.focalPlane=look.fieldValue('focalPlane');
   }
   const visible=name=>PresetDetails.visible(slug,name,selectedValues);
   for(const {field,input} of controls){
    input.parentElement.hidden=!visible(field.name);
    if(field.name==='tubeInfo'){
     const readout=mode=>PresetDetails.vfdReadout(options.value,mode);
     for(const option of input.options)option.hidden=readout(+option.value)!==+option.value;
     input.value=readout(look.fieldValue(field.name));
    }
    if(contextualFocus.has(field.name)){
     const labels=PresetDetails.focusLabels(slug,selectedValues);
     for(const option of input.options){
      const title=labels[+option.value]??field.options[+option.value];
      option.hidden=labels[+option.value]===null;
      if(option.dataset.label!==title){
       option.dataset.label=title;
       option.textContent=title;
      }
     }
     const value=look.fieldValue(field.name);
     input.value=labels[value]===null?1:value;
    }
   }
   for(const control of treeControls)control.hidden=look.fieldValue('uniform:Cenario')!==1;
   for(const {button} of controlsById)if(button.dataset.field)button.hidden=!visible(button.dataset.field);
   for(const update of summaries)update();
   for(const {row,mode} of scopedRows)row.hidden=!(options.value&mode);
   // Keep the same order in the deck, the inspector and keyboard help.
   // R, F and C have their own actions. Digits retain their original positions.
   const letters='QWETASDGZXVB',digits='1234567890';
   let index=0;
   for(const {button,active,row,toggles,shortcut} of controlsById){
    button.setAttribute('aria-pressed',active());
    if(!toggles||shortcut===false)continue;
    if(row.hidden||button.hidden||!letters[index]){
     button.removeAttribute('aria-keyshortcuts');
     continue;
    }
    button.setAttribute('aria-keyshortcuts',letters[index]+(digits[index]?' '+digits[index]:''));
    index++;
   }
   // Snapshot only committed choices. Hover, translation and animation ticks
   // must never open a usage interval or require reading DOM in the draw loop.
   const effects={},choices={};
   let variant='default';
   for(const c of controlsById){
    if(c.button.hidden||c.row.hidden&&!c.row.hasAttribute('data-saturn-detail'))continue;
    const on=c.button.getAttribute('aria-pressed')==='true';
    if(c.effect)effects[c.effect]=on;
    else if(on&&c.primary)variant=c.slot;
    else if(on&&c.field)choices[c.field]=c.slot;
   }
   const model=look.models.length&&options.rows.length?'m'+options.rows.map(row=>selected(options.value,row)).join('.'):'default';
   const usage={variant,model,style:look.selectedStyle,effects,choices,random:look.randomized,automatic:look.autoWorld,manual:look.manualEffect};
   // afterDraw commits the requested model after the outgoing frame.
   look.pendingUsage=look.modelChanged()?usage:null;
   if(!look.pendingUsage)look.usage=usage;
   look.manualEffect=undefined;
  }
  // The compact deck has one itinerary selector. The remaining model
  // rows still back the detailed studio controls and shared links.
  if(slug==='shader-saturn'){
   const trip=look.fields.find(f=>f.name==='saturnTrip');
   addRow(trip.label,[1,3,5,2],false,0,{...trip,
    read:()=>{
     const n=look.fieldValue('saturnTrip');
     return n===4?3:n||5;
    },
    choose(value){
     for(const [name,n] of Object.entries({cassiniScene:0,route:0,saturnTrip:value}))editField({name},n);
     if(value===1){
      // Selecting a pursuit from an old clean or onboard view must
      // actually reveal both fighters.
      for(const name of ['ship','craftCamera','vehicle'])editField({name},name==='ship'?1:0);
      options.value=look.record.model=0;
      look.previewModel();look.commitModel();
     }
     look.persist();syncFields();
     document.dispatchEvent(new Event('avs-preset-model-change'));
    }
   });
  }
  if(look.models.length){
   if(tubeFamilies.length){
    addRow('Variante',rows[0].filter(id=>!tubeFamilies.some(pair=>pair.includes(id)&&pair[0]!==id)),false);
    for(const pair of tubeFamilies)addRow(pair===ledViews?'Vista':'Estilo',pair,false,0,null,pair);
   }else rows.forEach((ids,i)=>addRow(options.titles?.[i]??(i?options.secondary:dragon?'Comportamento':'Variante'),ids,false,bench&&i?16:0));
   if(bench){
    addRow('Efeitos',effects.filter(id=>id<5),true,1);
    addRow('Efeitos do radar',effects.filter(id=>id>5),true,16);
   }else if(slug==='shader-club-fog'){
    // Keep the existing effect shortcuts and scene IDs. Axes are opt-in,
    // including when the library chooses a random scene.
    const roomEffects=['laserBlackout','laserStrobe','laserDJ'];
    addRow('Efeitos',[...effects,...switches.filter(field=>roomEffects.includes(field.name))],true);
    addRow('Eixos do laser',switches.filter(field=>!roomEffects.includes(field.name)),true);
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
   }else if(look.key==='file:presets/arrays.js'){
    addRow('Resposta à música',[16,18,17,15],true);
    addRow('Efeitos',[13,14],true);
   }else{
    switches.unshift(...effects);
    if(look.key==='file:presets/vfd.js'){
     // Switch the actual controls so the panel, hover and saved style agree.
     const remembered=key=>look.record.edits[look.selectedStyle]?.[key];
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
     summaries.push(()=>{routeRow.hidden=!PresetDetails.visible(slug,'tubeRoute',look.values)});
    }
    const colors=look.fields.find(field=>field.name==='tubeColor');
    if(colors)addRow(colors.label,colors.options.map((_,i)=>i),false,0,colors);
    const zoom=look.fields.find(field=>field.name==='tubeZoom');
    if(zoom){
     const intermediate=[6,7,8];
     addRow(zoom.label,[2,1,...intermediate,0,3,4,5],false,0,zoom);
     const shuffle=quickButton('Aleatório');
     shuffle.className='zoom-choice';
     shuffle.title='Zoom aleatório';
     shuffle.setAttribute('aria-label',shuffle.title);
     shuffle.onclick=()=>{
      clearQuickPreview();
      editField(zoom,randomItem(intermediate.filter(id=>id!==look.fieldValue(zoom.name))));
      look.persist();
      syncFields();
     };
     last.querySelector('[data-vfd-zoom]').append(shuffle);
    }
   }
  }else{
   modelGroup.replaceChildren();
   if(look.values.journey)journeyControls(look,addRow);
  }
  for(const field of shaderChoices){
   if(slug==='shader-saturn'&&field.name==='saturnTrip')continue;
   addRow(field.label,field.options.map((_,index)=>field.min+index),false,0,field);
   if(field.name==='ledDark'){
    // The compact deck hides the picker. Reuse its choice handler and saved value.
    const group=last.querySelector('.model-options');
    const light=document.createElement('button');
    light.id='board-light-toggle';light.type='button';light.className='icon-button';
    light.setAttribute('aria-label',field.label);
    light.onclick=()=>group.children[1-look.fieldValue(field.name)].click();
    document.getElementById('advanced-flag').parentElement.before(light);
    summaries.push(()=>{
     const dark=look.fieldValue(field.name);
     light.hidden=!ledViews.includes(options.value);
     light.setAttribute('aria-pressed',String(!!dark));
     light.title=field.options[1-dark];
     light.replaceChildren(modelIcon('VFD:'+field.options[dark]));
    });
   }
   if(field===vuMask||field.name==='scopeWaveform'||field.name==='ledDark'){
    const choiceRow=last;
    summaries.push(()=>{choiceRow.hidden=!PresetDetails.visible(slug,field.name,{...look.values,model:options.value})});
   }
  }
  if(!look.models.length&&switches.length)addRow('Efeitos',switches,true);
  host.hidden=first;
  const library=window.presetLibrary;
  if(library?.mandalas?.has(look.key)){
   const choices=[...library.mandalas].filter(([key])=>key===look.key||library.allows(key));
   if(choices.length>1){
    const row=document.createElement('div'),group=document.createElement('div'),label=document.createElement('span');
    row.className='look-row model-extra';
    label.textContent='Mandala';
    group.id='mandala-models';group.dataset.choiceKey='mandala';
    group.className='model-options';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Mandala');
    for(const [key,name] of choices){
     const button=document.createElement('button');
     button.type='button';
     button.textContent=window.PutsI18n?.t(name)||name;
     button.setAttribute('aria-pressed',String(key===look.key));
     button.onclick=()=>{
      if(key!==$('preset').value)library.load(key,{selectionKind:'manual',randomizeLook:false});
     };
     group.append(button);
    }
    row.append(label,group);
    modelPicker.prepend(row);
   }
  }
  // Keep typical rows of shortcuts inline. A long bank or four or more
  // groups use the disclosures even with detailed settings turned off.
  const deckItems=controlsById.filter(item=>!item.row.hidden);
  modelPicker.toggleAttribute('data-grouped',instrument||slug==='atelier'||deckItems.length>15||new Set(deckItems.map(item=>item.row)).size>=4);
  modelPicker.toggleAttribute('data-shader-choices',instrument||!look.models.length&&shaderChoices.length>0);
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
   if(field.factory){
    look.values.factory[field.name]=clamp(value,field.min,field.max);
    look.record.factory={...look.values.factory};
    return;
   }
   if(odyssey&&['flightPath','opticalFilter'].includes(field.name))look.record.routesEdited=true;
   // A manual camera or route choice belongs to the instrument across
   // styles, including when returning from another visual in the library.
   if(field.name==='tubeCamera'||field.name==='tubeRoute'){
    look.record[field.name]=look.linked[field.name]=look.values[field.name]=value;
    return;
   }
   if(instrument&&anteseAppearance(field.name)){
    delete look.linked[field.name];
    look.record[field.name]=look.values[field.name]=value;
    return;
   }
   const store=sharedFields.has(field.name)&&!look.variations[look.selectedStyle].local?(stageLook.edits??={}):look.record.edits;
   const overrides=store[look.selectedStyle]??={};
   if(garden&&field.name==='uniform:Cenario'&&value===1)look.randomizeGarden();
   delete look.linked[field.name];
   look.values[field.name]=overrides[field.name]=value;
   if(slug==='shader-saturn'&&['cassiniScene','route'].includes(field.name)){
    delete look.linked.saturnTrip;
    look.values.saturnTrip=overrides.saturnTrip=field.name==='cassiniScene'?2:0;
   }
   if(['hue','saturation'].includes(field.name))look.introColors=false;
  }
  const controls=[];
  const sections=new Map();
  const odyssey=look.key==='file:presets/relativistic-odyssey.js';
  const groups=new Map();
  if(odyssey){
   for(const [title,names] of Object.entries({
    'Física':'metricModel spin charge magnetism collimation jetLight strands',
    'Plasma':'thickness heat density transparency illumination detail',
    'Fotografia':'exposure adaptation cinematic astigmatism retention',
    'Câmera':'flight shotDuration fov waves mountains oceanDistance',
    'Objetos celestes':'rocks dust',
    'Dilatação temporal':'fallDuration holdEnd',
    'HUD e cabine':'glass hudLight projectionLevel',
    'Reatividade musical':'plasmaResponse shake echo',
    'Qualidade':'quality resolution adaptive supersample integration samples ring history'
   })){
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent=title;
    summary.style.cssText='cursor:pointer;padding:7px 0;font-weight:600';
    details.style.borderTop='1px solid #ffffff1a';
    details.open=title==='Física'||(title==='Dilatação temporal'&&look.values.model===9);
    details.append(summary);
    sections.set(title,details);
    for(const name of names.split(' '))groups.set(name,details);
   }
  }
  function parentFor(field){
   if(isFilter(field))return filters;
   if(groups.has(field.name))return groups.get(field.name);
   if(!tubeFields.includes(field)||['tubeMagnify','tubeShot','tubeSDR','tubeHDR','tubeRim','tubePower','tubeGain'].includes(field.name)){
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
  for(const field of visibleFields){
   if(switched.has(field.name)||shaderChoices.includes(field))continue;
   if(field.name==='tubeCamera'||field.name==='tubeRoute'||field.name==='tubeZoom'||field.name==='tubeColor')continue;
   const label=document.createElement('label'),input=document.createElement(field.options?'select':'input');
   label.className='field';
   const filterLabel=isFilter(field)&&field.name.startsWith('uniform:')?filterLabels[field.name.slice(8)]:null;
   label.append(filterLabel??field.label??field.name);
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
    Object.assign(input,{type:'range',min:field.suggested?.min??field.min,max:field.suggested?.max??field.max,step:field.step});
    if(slug==='antese'&&isFilter(field)||ledFields.includes(field)||field.name==='iceDust'||field.name==='iceFog')input.setAttribute('aria-label',field.label);
    label.append(output);
   }
   if(field.simulationHint){
    input.dataset.choiceHint=field.simulationHint;
    input.setAttribute('aria-label',field.label);
   }
   label.append(input);
   input.oninput=()=>{
    editField(field,Number(input.value));
    if(odyssey&&field.name==='metricModel'&&Number(input.value)){
     const [spin,charge]=[[0,0],[0,0],[.93,0],[0,.88],[.78,.58]][Number(input.value)];
     editField({name:'spin'},spin);
     editField({name:'charge'},charge);
     syncFields();
    }
    if(field.simulationHint&&field.name!=='magnetism'){
     editField({name:'metricModel'},0);
     controls.find(c=>c.field.name==='metricModel').input.value=0;
     const other=controls.find(c=>c.field.name===(field.name==='spin'?'charge':'spin'));
     const limited=limitPartner(Number(input.value),look.values[other.field.name]);
     if(limited!==look.values[other.field.name]){
      editField(other.field,limited);
      other.input.value=other.output.value=limited;
     }
    }
    window.ControlStudio?.syncReset();
    if(output)output.value=input.value+(field.unit??(field.name==='growth'?'×':''));
    if(odyssey&&['quality','supersample'].includes(field.name))syncFields();
    if(field.options||['tubeRim','tubeBacklight','tubeBurst','tubeWave','iceDust'].includes(field.name))sync();
    refreshFilter();
   };
   input.onchange=()=>{
    if(sharedFields.has(field.name)){save(stageKey,stageLook);document.dispatchEvent(new Event('avs-look-change'));}
    else look.persist();
   };
   controls.push({field,input,output});
   parentFor(field).append(label);
  }
  if(odyssey){
   const restart=document.createElement('button');
   restart.type='button';restart.className='text-button';restart.textContent='Reiniciar viagem';
   restart.onclick=()=>{look.values.restartFall=(look.values.restartFall??0)+1;};
   panel.append(restart);
  }
  panel.append(...[...sections.values()].filter(section=>section.childElementCount>1));
  if(look.drawingReset){
   const restart=document.createElement('button');
   restart.type='button';restart.className='text-button';restart.textContent='Reiniciar desenho';
   restart.onclick=()=>{look.values.resetDrawing=(look.values.resetDrawing??0)+1;};
   filters.append(restart);
  }
  function refreshVariation(open=$('settings-toggle').dataset.settingsLevel==='2'||!levelBar.hidden){
   showLevel(open);
   for(const [index,button] of [...quick.children].entries()){
    button.setAttribute('aria-pressed',index===look.selectedStyle);
   }
   syncFields();
  }
  function syncFields(){
   for(const {field,input,output} of controls){
    const fixed=odyssey&&field.name==='adaptive'&&(look.fieldValue('quality')===4||look.fieldValue('supersample')>0);
    if(odyssey&&field.name==='adaptive')input.disabled=fixed;
    input.value=fixed?0:look.fieldValue(field.name);
    if(output)output.value=input.value+(field.unit??(field.name==='growth'?'×':''));
   }
   sync();
   refreshFilter();
  }
  function restoreStage(){
   restorePalette(look);tint.value=stageLook.tint||defaultTint;
   lighting.value=stage.dataset.lighting=stageLook.lighting||'normal';
   tempo.value=stageLook.tempo??1;
   ditherSelect.value=stageLook.ditherPattern||'bayer';
   if(palette.value==='dither')syncDither();
   updateStage();updatePalette(false);
  }
  // Compare committed controls only. Hover previews mutate the live renderer
  // temporarily and must never reveal a reset action or change its baseline.
  function modified(){
   if(options.value!==look.defaultModel||look.selectedStyle!==entryStyle||
      palette.value!==entryPalette||lighting.value!==(entryStage.lighting??'normal')||
      +tempo.value!==+(entryStage.tempo??1)||tint.value!==entryStage.tint)return true;
   if(intensity(look.selectedStyle,look.variations)!==((entryStage.levels?.[look.variations[look.selectedStyle].level]??100)/100))return true;
   if(palette.value==='dither'&&['ditherCount','ditherPattern',...inks[inkCount()].map(([name])=>name)]
    .some(name=>stageLook[name]!==entryStage[name]))return true;
   const journey=look.values.journey;
   if(journey&&Object.entries(journeyOptions(undefined,undefined,!!look.values.factory))
    .some(([key,value])=>journey[key]!==value))return true;
   if(look.modulator&&!look.modulator.matches(look.modulator.defaults()))return true;
   const edits=look.record.edits[look.selectedStyle];
   return look.fields.some(({name,factory})=>{
    if(sharedFields.has(name))return false;
    const value=factory?look.values.factory[name]:look.linked[name]??(instrument&&anteseAppearance(name)?look.record[name]:edits?.[name]);
    return value!=null&&value!==(factory?1:look.defaults[name]);
   });
  }
  // Keep the compact deck and the editor on the same preset and style record.
  look.controls={
   slug,controls,sharedFields,applyVariation,refreshVariation,limitPartner,modelIcon,
   choices:controlsById,
   journeyDefaults:journeyOptions(undefined,undefined,!!look.values.factory),
   clearPreview:clearQuickPreview,
   bindEffectPreview(source,target){effectPreviews.get(source)?.(target);},
   resumeOnMove:quickHover.resumeOnMove,
   modified,
   resetStage(){
    clearQuickPreview();
    // Legacy stage records can still contain local edits for unvisited visuals.
    for(const edits of Object.values(stageLook.edits??{})){
     for(const name of sharedFields)delete edits[name];
    }
    for(const key of ['levels','ditherPattern','ditherCount',...Object.values(inks).flat().map(([key])=>key)])delete stageLook[key];
    delete look.record.localStyle;delete look.record.localPalette;
    Object.assign(stageLook,{style:0,lighting:'normal',palette:'original',tint:defaultTint,tempo:1});
    look.introColors=false;
    look.previewStyle();
    restoreStage();refreshVariation();
   },
   reset(fromStage=false){
    clearQuickPreview();look.finishStyle();
    if(fromStage){
     // Preserve the user's incoming stage preferences and shared audio edits.
     const edits=stageLook.edits;
     for(const key of Object.keys(stageLook))delete stageLook[key];
     Object.assign(stageLook,structuredClone(entryStage));
     Object.assign(look.record,{localStyle,localPalette});
     if(edits)stageLook.edits=edits;
     restoreStage();
    }
    for(const name of Object.keys(look.linked))delete look.linked[name];
    look.record.edits={};
    if(instrument){delete look.record.palette;delete look.record.comic;}
    if(slug==='vfd'){delete look.record.tubeCamera;delete look.record.tubeRoute;}
    if(odyssey)delete look.record.routesEdited;
    look.record.localEdits=true;
    delete look.record.mods;
    look.record.model=0;
    options.value=look.defaultModel;
    if(options.packed)look.record.mods=options.value;
    else look.record.model=options.value;
    look.previewModel();look.commitModel();look.load();
    look.resetJourney?.();
    if(look.values.factory){
     Object.assign(look.values.factory,factoryOptions());
     delete look.record.factory;
    }
    refreshVariation();
    document.dispatchEvent(new Event('avs-preset-model-change'));
   },
   openColor(anchor){picker.open(anchor,tint.value);},
   applyReference(values){
    look.modulator?.replace(values.modulations??{});
    for(const field of look.fields){
     if(!field.section)continue;
     const value=ControlScale.create(field).normalize(values[field.name]);
     if(value!=null)editField(field,value);
    }
    syncFields();refreshFilter();
   },
   set(field,value){
    const control=controls.find(item=>item.field===field);
    // The two-axis control also works in layouts that hide the physics inputs.
    if(field.detail||field.section){
     if(!Number.isFinite(value))return;
     value=ControlScale.constrain(field,value);
     if(value==null)return;
    }
    if(!control&&odyssey&&field.name==='metricModel'){
     editField(field,value);
     if(value){
      const [spin,charge]=[[0,0],[0,0],[.93,0],[0,.88],[.78,.58]][value];
      editField({name:'spin'},spin);editField({name:'charge'},charge);
     }
    }else if(!control&&odyssey&&['spin','charge'].includes(field.name)){
     const name=field.name==='spin'?'charge':'spin';
     editField(field,value);
     editField({name:'metricModel'},0);
     const partner=limitPartner(value,look.values[name]);
     if(partner!==look.values[name])editField({name},partner);
    }else if(control&&(field.options||field.simulationHint||field.name==='supersample')){
     control.input.value=value;
     control.input.oninput();
    }else editField(field,value);
    if(control){
     control.input.value=look.values[field.name];
     if(control.output)control.output.value=look.fieldValue(field.name)+(field.unit??'');
    }
    refreshFilter();
   },
   persist(){look.persist();save(stageKey,stageLook);syncFields();},
   capture(){
    const values=Object.fromEntries(look.fields.map(f=>[f.name,look.fieldValue(f.name)]));
    // Undo and saved versions must start from the committed field values.
    Object.assign(values,fieldsBeforePreview);
    return structuredClone({record:look.record,stage:stageLook,linked:look.linked,model:options.value,values,journey:look.values.journey});
   },
   restore(snapshot,persist){
    clearQuickPreview();look.finishStyle();
    const copy=structuredClone(snapshot);
    if(instrument)for(const values of [copy.record,copy.linked,copy.values])migrateAnteseAppearance(values);
    for(const [target,source] of [[stageLook,copy.stage],[look.record,copy.record],[look.linked,copy.linked??{}]]){
     for(const k of Object.keys(target))delete target[k];
     Object.assign(target,source);
    }
    options.value=copy.model;
    look.previewModel();look.commitModel();look.load();
    for(const field of look.fields){
     const v=copy.values[field.name];
     if(Number.isFinite(v)){
      const values=field.factory?look.values.factory:look.values;
      values[field.name]=field.detail||field.section?ControlScale.constrain(field,v)??field.value:v;
     }
    }
    if(copy.journey&&look.values.journey){
     Object.assign(look.values.journey,copy.journey);
     look.syncJourney?.();
    }
    restoreStage();refreshVariation();
    if(persist)this.persist();
    document.dispatchEvent(new Event('avs-preset-model-change'));
   }
  };
  look.syncFields=syncFields;
  refreshVariation();
 }

 function chooseUniform(key,name,id){
  pendingUniform={key,name:'uniform:'+name};
  const record=saved[key]??={model:0,edits:{}};
  const edits=record.edits??={};
  const style=PresetModes.resolve(key,variations).styleIndex(record.localStyle??stageLook.style);
  (edits[style]??={})['uniform:'+name]=id;
  save(storageKey,saved);
 }
 function cardVariants(key,catalog=false,{includeEffects=true}={}){
  const {modelKey,labels,milkdrop}=modelDefinition(key);
  if(!modelKey)return [];
  const record=catalog?{}:{...saved[key]};
  restoreModel(key,labels,record);
  if((catalog||!saved[key])&&key==='file:presets/wireframe-peaks.js')record.mods=32;
  const options=modelOptions(key,labels,record,false,milkdrop);
  const {value,rows,effects,choose,toggle,packed}=options;
  // Effect thumbnails belong to the editor. A preset with only switches
  // keeps its single base card in the library.
  if(!includeEffects&&!rows.some(row=>row.length>1))return [];
  const retiredCabin=key==='file:presets/relativistic-odyssey.js'&&!rows[0].includes(value);
  const variants=new Map();
  if(!retiredCabin)variants.set(value,{label:labels[packed?0:value]});
  for(const row of rows){
   for(const id of row){
    const next=choose(value,row,id);
    const model=options.bench&&row===rows[0]&&id!==1?next&~6:next;
    if(!variants.has(model))variants.set(model,{label:labels[id]});
   }
  }
  if(includeEffects)for(const id of effects){
   const model=toggle(value,id);
   if(!variants.has(model))variants.set(model,{label:labels[id]});
  }
  // Scope effects require the matching instrument to be visible.
  if(catalog&&key==='file:presets/retro-scope.js'){
   for(const [model,info] of [...variants]){
    if(!model||(model&25))continue;
    variants.delete(model);variants.set(model|(model&6?1:16),info);
   }
  }
  if(key==='file:presets/vfd.js'){
   for(const [model,info] of variants){
    if(!window.PutsVFD?.ledModels?.includes(window.PutsVFD.variantSlots[model]))continue;
    info.context='Fenolite';
    if(info.label==='Fenolite')info.label='Placa';
   }
  }
  return Array.from(variants,([model,info])=>({
   ...info,model,params:{[modelKey]:model},
   select(){
    const target=saved[key]??={edits:{}};
    let next=model;
    if(!includeEffects&&packed){
     const prior={...record,...target};
     restoreModel(key,labels,prior);
     next=options.withEffects(model,modelOptions(key,labels,prior,false,milkdrop).value);
    }
    Object.assign(target,record,{[packed?'mods':'model']:next});
    save(storageKey,saved);
   }
  }));
 }
 function bind(key,shader,randomizeLook=false){
  const stored=saved[key]??{selected:0,edits:{}};
  // The old mirrored arrangement (2) has no successor.
  if(key.startsWith('file:presets/motion-study-')){
   for(const edits of Object.values(stored.edits??{})){
    if(edits?.['uniform:Arranjo']===2)delete edits['uniform:Arranjo'];
   }
  }
  if(!saved[key] && key==='file:presets/wireframe-peaks.js')stored.mods=32;
  const record=randomizeLook?structuredClone(stored):(saved[key]=stored);
  if(key==='file:presets/antese.js'&&migrateAnteseAppearance(record)&&!randomizeLook)save(storageKey,saved);
  localEdits(key,record);
  const {modelKey,labels,milkdrop}=modelDefinition(key);
  restoreModel(key,labels,record);
  const uniformLabels=key==='file:presets/zen-line-atlas.frag'||(key==='file:presets/motion-studies.frag'||/^file:presets\/motion-study-\d{2}\.frag$/.test(key))?{
    difracao:['Difração'],espessura:['Espessura'],audioAmount:['Reatividade musical'],colorDrift:['Variação de cor']
   }:key==='file:presets/zen-pond-garden.frag'?gardenChoices:
   key==='file:presets/science-chladni.frag'?{
    Sintonia:['Frequência em Hz (0 captura o pico)'],Camera:['Câmera'],
    Duracao:['Duração do plano (s)'],Ampliacao:['Ampliação da câmera']
   }:{};
  const uniformFields=(shader?.sliders??[]).map(field=>({
   ...field,name:'uniform:'+field.name,label:uniformLabels[field.name]?.[0]??filterLabels[field.name]??uniformNames[field.name]??field.name,
   hint:uniformLabels[field.name]?.[1],options:field.labels,
   ...globalThis.PresetDetails?.describe(key,field.name)
  }));
  if(key==='file:presets/motion-study-15.frag'){
   for(const field of uniformFields){
    if(field.name==='uniform:sceneZoom')field.label='Enquadramento';
    if(field.name==='uniform:trackCoil')field.options=['Traço luminoso','Espiral'];
    if(field.name==='uniform:trackWarm')field.options=['Neon','Incandescente'];
    if(field.name.startsWith('uniform:trackPeriod'))field.unit=' s';
   }
  }
  for(const field of uniformFields){
   if(!field.options)continue;
   const index=rhythmIndex(field.options);
   if(index>=0)field.value=field.min+index;
  }
  const details=globalThis.PresetDetails?.fieldsFor(key)??[];
  const baseFields=key==='file:presets/asas-de-luz.js'&&globalThis.PresetDetails?.asasCommon
   ?[...PresetDetails.asasCommon,...common.filter(f=>sharedFields.has(f.name))]:common;
  const sourceFields=[...baseFields,...(builtIn[key]??[]),...uniformFields,...details];
  const fields=globalThis.PutsPerformance?.fieldsFor(key,sourceFields)??sourceFields;
  const values={};
  const params=globalThis.PutsLinkCode?.read().searchParams??new URLSearchParams(typeof location==='undefined'?'':location.search);
  if(key==='file:presets/quinta-fundicao.js'){
   // Shuffle each visit. A link with its own seed can replay the same itinerary.
   if(randomizeLook||params.get('preset')!=='quinta-fundicao'||!params.get('preset-seed')){
    values.shuffleSeed=Math.floor(Math.random()*0x100000000);
   }
  }
  if(key==='file:presets/travessia.js'||key==='file:presets/fabrica.js'){
   const factory=key==='file:presets/fabrica.js';
   // During preset switches the address still belongs to the outgoing scene.
   const own=params.get('preset')===(factory?'fabrica':'travessia')?params:undefined;
   values.journey=journeyOptions(record.journey,own,factory);
   if(factory)values.factory=factoryOptions(record.factory,own);
  }
  const modes=PresetModes.resolve(key,variations),choices=modes.styles;
  const defaults={model:initialModel(labels)};
  if(key==='file:presets/wireframe-peaks.js')defaults.mods=32;
  const defaultModel=modelOptions(key,labels,defaults,false,milkdrop).value;
  const options=modelOptions(key,labels,record,randomizeLook,milkdrop);
  const initialModelValue=options.value;
  // Consume link state once. Later gallery selections own their own settings.
  const link=incoming?.key===key&&!randomizeLook?incoming:null;
  if(link)incoming=null;
  // Resolve local IDs only against the incoming scene, never the outgoing DOM.
  if(link?.params.has('stage-style')){
   const style=choices[modes.styleIndex(link.params.get('stage-style'))];
   if(style.local){
    record.localStyle=style.id;
    const level=style.level,amount=link.params.get('stage-intensity');
    if(level&&/^([0-9]{1,2}|100)$/.test(amount))(stageLook.levels??={})[level]=Number(amount);
   }else delete record.localStyle;
  }
  if(link?.params.has('stage-palette')){
   const id=link.params.get('stage-palette');
   if(modes.colors.has(id)&&!PresetModes.palettes.includes(id))record.localPalette=id;
   else delete record.localPalette;
  }
  const selectedStyle=()=>modes.styleIndex(record.localStyle??stageLook.style);
  const variant=link?.params.get('variant');
  if(link?.legacyModel==null&&/^(0|[1-9]\d{0,9})$/.test(variant)){
   // Two retired paint effects occupied the low bits of shared links.
   const id=key==='file:presets/kaleido-pintura.js'&&Number(variant)<2**25?Number(variant)&~3:Number(variant);
   if(options.packed){
    const normalized=modelOptions(key,labels,{...record,mods:id},false,milkdrop);
    if(normalized.value===id)options.value=id;
   }else if(options.rows[0].includes(id))options.value=id;
  }
  // Override the displayed model only. Keep the user's saved variations intact.
  const intro=globalThis.PutsOnboarding;
  if(intro?.active){
   if(key==='file:presets/terrain-history.js')options.value=0;
   if(key==='file:presets/vfd.js'&&intro.plate)options.value=Math.max(0,window.PutsVFD.modelSlots.indexOf(window.PutsVFD.canonicalModel(intro.plate)));
  }
  // A shared link belongs to this scene, independent of look previews. Keep
  // its fields out of saved styles until the user actually edits a control.
  const linked={};
  if(link&&key==='file:presets/motion-study-15.frag'){
   const old=Number(link.params.get('bridge-model')??variant);
   if(old>=2&&old<=5)Object.assign(linked,bridgeEffects(old));
  }
  let renderedModel=options.value,modelPreview,stylePreview;
  let styleFrame=0,styleTarget,night=0,nightMix=0,prismOffset=0;
  const visibleStyle=()=>stylePreview??selectedStyle();
  const visibleModel=()=>modelPreview??options.value;
  function finishStyle(){
   if(!styleFrame)return;
   cancelAnimationFrame(styleFrame);
   styleFrame=0;
   for(const {name} of fields)values[name]=styleTarget.values[name];
   ({night,nightMix}=styleTarget);
   prismOffset=0;
  }
  function resolveFields(values,record,renderedModel,selected,withoutEdits=false){
   const variation=choices[selected]??choices[0];
   const amount=intensity(selected,choices);
   fields.forEach((field,index)=>{
    if(key==='file:presets/antese.js'&&anteseAppearance(field.name)){
     const value=record[field.name];
     values[field.name]=Number.isInteger(value)&&value>=field.min&&value<=field.max?value:field.value;
     return;
    }
    // Explicit baselines can also drive detail fields and fixed defaults.
    const native=variation.native?.[field.name];
    if(native!=null&&record.edits?.[selected]?.[field.name]==null){
     const original=record.edits?.[0]?.[field.name]??field.value;
     values[field.name]=clamp(mix(original,native,amount),field.min,field.max);
     return;
    }
    // Additional inspector fields have no legacy style offsets. Keep all five
    // starting looks unchanged and restore typed precision within hard limits.
    if(field.detail||(key==='file:presets/motion-study-15.frag'&&field.name.startsWith('uniform:'))||
       field.section&&(selected===0||record.edits?.[selected]?.[field.name]!=null)){
     const edit=record.edits?.[selected]?.[field.name];
     values[field.name]=Number.isFinite(edit)?ControlScale.constrain(field,edit)??field.value:field.value;
     return;
    }
    if(field.simulationHint||key==='file:presets/relativistic-odyssey.js'&&['shotDuration','fallDuration','flight','holdEnd','fov','cinematic','adaptation','resolution','adaptive','quality','supersample','flightPath','metricModel','hudMode','hudLight','projectionLevel','mountains','oceanDistance','collimation','strands','jetLight','cockpit'].includes(field.name)){
     const fallback=field.name==='spin'&&renderedModel===5?.84:field.value;
     values[field.name]=clamp(record.edits?.[selected]?.[field.name]??fallback,field.min,field.max);
     return;
    }
    const baseline=field.fixedDefault||['tubeRim','tubeBacklight','uniform:Sintonia','uniform:Duracao','uniform:Ampliacao'].includes(field.name)?field.value:variation.common[index]??(field.options?field.value:field.value+variation.shape*(field.max-field.min));
    const edits=!withoutEdits&&sharedFields.has(field.name)&&!variation.local?stageLook.edits:record.edits;
    const original=edits?.[0]?.[field.name]??field.value;
    // Manual field edits take precedence over the style mix.
    // Zoom IDs preserve saved slots and are not ordered by magnification.
    const value=edits?.[selected]?.[field.name]??(amount===1||field.name==='tubeZoom'?baseline:original+(baseline-original)*amount);
    // Manual continuous edits can exceed a preset's suggested range.
    if(!field.options&&Number.isFinite(edits?.[selected]?.[field.name])&&
       globalThis.ControlScale?.free(field)){
     values[field.name]=value;return;
    }
    const steps=Math.round((value-field.min)/field.step);
    const useUniformDefault=selected===0&&field.name.startsWith('uniform:')&&edits?.[0]?.[field.name]===undefined;
    values[field.name]=useUniformDefault?field.value:clamp(Number((field.min+steps*field.step).toFixed(8)),field.min,field.max);
   });
   if(key==='file:presets/vfd.js'&&!PresetDetails.vfdHousing)values.tubeFace=6;
   if(key==='file:presets/relativistic-odyssey.js'){
    values.spin=limitPartner(values.charge,values.spin);
    // These controls used to be forced off even after a manual change.
    for(const name of ['flightPath','opticalFilter']){
     if(!record.routesEdited||record.edits?.[selected]?.[name]==null)values[name]=0;
    }
   }
  }
  // Use exactly the same quantization and per-style defaults as reset.
  const defaultValues={};
  resolveFields(defaultValues,defaults,defaultModel,selectedStyle(),true);
  // Resolve the same style, intensity and variant with manual edits removed.
  function fieldDefaults(){
   const base={};
   resolveFields(base,defaults,options.value,selectedStyle(),true);
   if(values.factory)Object.assign(base,factoryOptions());
   if(key==='file:presets/vfd.js'){
    base.tubeRoute=base.tubeCamera=Number([16,17].includes(options.value)&&!values.tubeInspect);
   }
   return base;
  }
  function defaultMeterCamera(){
   if(key!=='file:presets/vfd.js'||linked.tubeCamera!=null)return;
   // Keep the VU in frame on first visit. A saved camera, shared route or
   // locked inspection always wins. Hover previews leave the controls alone.
   const vu=(options.value===16||options.value===17)&&!values.tubeInspect;
   values.tubeCamera=Number(vu);
   values.tubeRoute=linked.tubeRoute??Number(vu);
  }
  function load(){
   finishStyle();
   const selected=visibleStyle();
   const variation=choices[selected]??choices[0];
   if(modelKey)values[modelKey]=renderedModel;
   night=variation.level==='night'?intensity(selected,choices):0;
   nightMix=Number(night>0);
   resolveFields(values,record,renderedModel,selected);
   Object.assign(values,linked);
   defaultMeterCamera();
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
    for(const {name,options,step,detail} of fields){
     const target=styleTarget.values[name];
     const initial=from.values[name];
     if(options||detail&&step===1)values[name]=weight<.5?initial:target;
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
  if(key==='file:presets/motion-study-22.frag'&&typeof location!=='undefined'){
   for(const field of shader?.sliders??[]){
    const raw=params.get('crystal-'+field.name.toLowerCase());
    if(raw && /^\d+$/.test(raw) && field.labels && Number(raw)>=field.min && Number(raw)<=field.max){
     linked['uniform:'+field.name]=Number(raw);
    }
   }
  }
  if(key==='file:presets/relativistic-odyssey.js'&&typeof location!=='undefined'){
   const cabin=params.get('odyssey-cabin'),hud=params.get('odyssey-hud');
   if(cabin==='on'||cabin==='off')linked.cockpit=cabin==='on'?2:1;
   if(/^[0-4]$/.test(hud)){linked.visor=1;linked.hudMode=Number(hud);}
   if(hud==='off')linked.visor=0;
  }
  if(key==='file:presets/shader-saturn.js'){
   const speed=params.get('saturn-speed');
   if(speed?.trim()&&Number.isFinite(Number(speed)))linked.ringSpeed=Math.min(26,Math.max(1,Math.round(Number(speed)*2)/2));
   const travel=params.get('saturn-trip');
   const trip=travel==='chase'?1:travel==='calm'?3:
    ['expedition','racing','cassini','drift','ice-rider','amaze'].indexOf(travel);
   const scene=cassiniScenes.findIndex(([id])=>id===params.get('saturn-scene'));
   if(scene>=0){
    linked.cassiniScene=scene;
    linked.saturnTrip=2;
   }else if(trip>=0){
    linked.saturnTrip=trip;
    linked.cassiniScene=0;
    linked.route=0;
    if(travel==='chase'){
     renderedModel=options.value=0;
     linked.ship=1;linked.craftCamera=0;linked.vehicle=0;
    }
   }else if(params.has('saturn-route'))linked.saturnTrip=0;
   for(const [param,field,choices] of [
    ['saturn-route','route',['auto','rings','polar','moons','eclipse','skim','aurora','storm']],
    ['saturn-drive','ringDrive',['manual','music']],
    ['saturn-camera-shield','cameraShield',['off','on']],
    ['saturn-music','musicMode',['natural','scanner','resonance','led','vertex','ice','storm']],
    ['saturn-notes','saturnNotes',['off','captions','data']],
    ['saturn-raw','saturnRaw',['0','1']],
    ['saturn-headlight','headlight',['auto','on','off']],
    ['saturn-hud','visor',['off','context','full','minimal']],
    ['saturn-camera','craftCamera',['auto','external','free','chase','onboard']]
   ]){
    const choice=choices.indexOf(params.get(param));
    if(choice>=0)linked[field]=choice;
   }
  }
  if(key==='file:presets/science-chladni.frag'){
   const stage=['solo','ensemble','lab'].indexOf(params.get('sand-stage'));
   const camera=['fixed','cinematic','macro'].indexOf(params.get('sand-camera'));
   if(stage>=0)linked['uniform:Palco']=stage;
   if(camera>=0)linked['uniform:Camera']=camera;
  }
  if(key==='file:presets/antese.js'){
   if(params.get('preset')==='antese'){
    const palette=params.get('antese-palette');
    linked.palette=/^[0-6]$/.test(palette)?Number(palette):0;
    linked.comic=Number(params.get('antese-comic')==='1');
    migrateAnteseAppearance(linked);
   }
  }
  if(key==='file:presets/vfd.js'){
   // Read legacy style-specific choices without saving a shared link.
   for(const name of ['tubeCamera','tubeRoute']){
    const choice=record[name]??record.edits?.[selectedStyle()]?.[name]??record.edits?.[0]?.[name];
    if(choice===0||choice===1)linked[name]=choice;
   }
   const room=params.get('led-light');
   if(room==='dark'||room==='on')linked.ledDark=Number(room==='dark');
   const camera=params.get('vfd-camera');
   if(camera==='rithym'||camera==='macro'){
    linked.tubeCamera=1;
    linked.tubeRoute=Number(camera==='macro'||params.get('vfd-route')==='single');
   }
  }
  if(link)for(const field of fields){
   const raw=link.params.get(fieldParam(field.name));
   if(!raw?.trim()||raw.length>32)continue;
   const value=Number(raw);
   if(!Number.isFinite(value)||ControlScale.constrain(field,value)!==value)continue;
   if(field.options&&!field.options[value-field.min])continue;
   linked[field.name]=value;
  }
  // A gallery pick supersedes the outgoing link for that field only.
  const pickedField=pendingUniform?.key===key?pendingUniform.name:null;
  pendingUniform=null;
  if(pickedField)delete linked[pickedField];
  const galleryField=pickedField??(!modelKey&&uniformFields.find(field=>field.labels)?.name);
  load();
  if(intro?.active&&key==='file:presets/vfd.js'&&intro.plate){
   Object.assign(values,{tubeCamera:0,tubeColor:0,tubeBars:0,tubeInfo:0});
  }
  const introColors=!randomizeLook&&selectedStyle()===0&&(stageLook.palette??'original')==='original'&&key==='file:presets/terrain-history.js'&&document.documentElement.dataset.intro==='welcome';
  const inspectorFields=values.factory?[...fields,...factoryFields]:fields;
  const targets=key==='file:presets/asas-de-luz.js'?[]:globalThis.PutsPerformance?.motionFields(fields,key)??[];
  const holds=globalThis.PutsPerformance?.holdFields(inspectorFields,key)??[];
  const modulator=key==='file:presets/asas-de-luz.js'?PresetDetails.createAsasMotion(values,record,visibleStyle):
   targets.length||holds.length?PresetDetails.createMotion(values,record,visibleStyle,targets,false,holds):null;
  let lastLight,lastHue,lastSaturation;
  function sampleMotion(dt,elapsed){
   const frame=modulator.sample(dt,elapsed);
   if(active?.modulator===modulator&&(frame.light!==lastLight||frame.hue!==lastHue||frame.saturation!==lastSaturation)){
    lastLight=frame.light;lastHue=frame.hue;lastSaturation=frame.saturation;
    refreshFilter();
   }
   return frame;
  }
  return {key,modes,get selectedStyle(){return selectedStyle();},randomized:randomizeLook,introColors,record,linked,modulator,sampleMotion:modulator?sampleMotion:null,fieldDefaults,defaults:defaultValues,fields:inspectorFields,values,initialModelValue,defaultModel,models:labels,options,drawingReset:key==='file:presets/organic-mycelium.js',applyModel(){this.previewModel();defaultMeterCamera();},variations:choices,load,
  writeFields(params){
   // Read committed settings, never a hover preview or a modulated frame.
   const selected=selectedStyle(),committed={};
   resolveFields(committed,record,options.value,selected);
   Object.assign(committed,linked);
   for(const field of fields){
    const {name}=field,value=committed[name];
    const edits=sharedFields.has(name)&&!choices[selected].local?stageLook.edits:record.edits;
    if(!Number.isFinite(value))continue;
    if(field.labels||linked[name]!=null||edits?.[selected]?.[name]!=null||
       (selected&&edits?.[0]?.[name]!=null))params.set(fieldParam(name),value);
   }
  },
  get galleryVariant(){
   if(galleryField)return 'u-'+galleryField.slice(8)+'-'+this.fieldValue(galleryField);
   return options.packed?options.withEffects(options.value,defaultModel):options.value;
  },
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
   delete linked[name];
   values[name]=field.value;
   this.syncFields?.();
  },
  fieldValue(name){return values.factory?.[name]??(styleFrame?styleTarget.values[name]:values[name]);},
  previewModel(index,immediate=false){
   modelPreview=index;
   if(immediate||reducedMotion.matches){this.commitModel();refreshFilter();}
  },
  modelChanged(){return !!modelKey&&renderedModel!==visibleModel();},
  commitModel(){
   values[modelKey]=renderedModel=visibleModel();
   if(this.pendingUsage&&renderedModel===options.value){
    this.usage=this.pendingUsage;
    this.pendingUsage=null;
   }
   if(key==='file:presets/zen-string-spiral.frag')values.inkPreview=renderedModel^options.value;
   if(key==='file:presets/relativistic-odyssey.js'){
    const spin=record.edits?.[visibleStyle()]?.spin??(renderedModel===5?.84:0);
    values.spin=limitPartner(values.charge,spin);
    this.syncFields?.();
   }
  },
  persist(){
   // A generated variant is temporary until the user actually edits it.
   if(randomizeLook){
    record[options.packed?'mods':'model']=options.value;
    saved[key]=record;
   }
   save(storageKey,saved);
   if(active===this)document.dispatchEvent(new Event('avs-look-change'));
   if(active===this&&key==='file:presets/antese.js')document.dispatchEvent(new Event('avs-antese-palette-change'));
   if(active===this&&values.factory)document.dispatchEvent(new Event('avs-factory-change'));
  },updateShader(frame=values){
   for(const field of shader?.sliders??[]){
    shader.set(field,frame['uniform:'+field.name]);
   }
  }};
 }

 const defaultTint=tint.value;
 // activate() resolves the palette after the link and preset are known.
 // Applying the last palette here can flash dithering during a clean reload.
 palette.value='original';
 stageLook.tint=/^#[0-9a-f]{6}$/i.test(stageLook.tint)?stageLook.tint.toLowerCase():defaultTint;
 tint.value=stageLook.tint;
 if(stageLook.tempo)tempo.value=stageLook.tempo;
 const colors=$('quick-colors');
 const picker=StageColorPicker(
  color=>{
   palette.value='custom';
   tint.value=color;
   tint.dispatchEvent(new Event('input',{bubbles:true}));
  },
  ()=>tint.dispatchEvent(new Event('change',{bubbles:true})),
  shuffleColors.flatMap(color=>color.tint?[color.tint]:[])
 );
 function restorePalette(look){
  palette.value=look.record.localPalette??stageLook.palette??'original';
  if(!palette.value||palette.selectedOptions[0]?.disabled)palette.value='original';
 }
 function syncPaletteChoices(look){
  for(const el of [...palette.querySelectorAll('[data-local]'),...colors.querySelectorAll('[data-local]')])el.remove();
  for(const [id,mode] of look.modes.colors){
   let option=[...palette.options].find(o=>o.value===id);
   if(!option){
    option=new Option(mode.label,id);
    option.dataset.local='';
    palette.add(option);
    addColorButton(option).dataset.local='';
   }
   const button=colors.querySelector('[data-palette="'+id+'"]');
   button.hidden=option.hidden=option.disabled=!!mode.hidden||(id==='dynamic'&&!look.elementColors&&!mode.native&&!mode.table);
   button.style.setProperty('--palette-gradient',mode.gradient??'');
   button.toggleAttribute('data-gradient',!!mode.gradient);
  }
 }
 function addColorButton(option){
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
   // Persisted drawings must never deposit a new pigment just from hovering.
   if(option.value==='dynamic'||active?.modes.colors.get(option.value)?.native||active?.values.paletteMode)return;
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
  return button;
 }
 for(const option of palette.options)addColorButton(option);
 colors.append(StageDither.createPicker(colors.querySelector('[data-palette=dither]')));
 function updateStage(event){
  const colorInput=event?.target===palette||event?.target===tint;
  if(colorInput){
   palettePreview=undefined;
   if(active)active.introColors=false;
  }
  if(active){
   if(!palette.value||palette.selectedOptions[0]?.disabled)palette.value='original';
   const mode=active.modes.colors.get(palette.value);
   active.values.paletteMode=mode?.native??0;
   const dynamic=palette.value==='dynamic'&&!mode?.native&&!mode?.table;
   const changed=dynamic!==active.values.dynamicColor;
   active.values.dynamicColor=dynamic;
   if(changed&&colorInput)active.syncFields?.();
  }
  for(const button of colors.querySelectorAll('button[data-palette]'))button.setAttribute('aria-pressed',button.dataset.palette===palette.value);

  colors.style.setProperty('--swatch',tint.value);
  $('stage-tempo-value').value=Number(tempo.value).toFixed(2)+'×';
  if(colorInput||!event)updatePalette(colorInput);
 }
 for(const field of [palette,tint,tempo]){
  field.addEventListener('input',updateStage);
  field.addEventListener('change',()=>{
   if(field===tempo)stageLook.tempo=tempo.value;
   else{
    stageLook.tint=tint.value;
    if(PresetModes.palettes.includes(palette.value)){
     if(active)delete active.record.localPalette;
     stageLook.palette=palette.value;
    }else if(active)active.record.localPalette=palette.value;
    active?.persist();
   }
   save(stageKey,stageLook);
  });
 }
 updateStage();
 const directModel=key=>['file:presets/voos-road.js','file:presets/voos-chase.js','file:presets/voos-dragon.js'].includes(key)||key?.startsWith('file:presets/pista-')||key==='file:presets/pipes.js'||key==='file:presets/osc-afterimage.js'||key==='file:presets/reator.js'||key==='file:presets/antese.js'||key==='file:presets/motion-study-15.frag'||key==='file:presets/shader-nebula-family.js'||key==='file:presets/relativistic-odyssey.js'||key==='file:presets/vfd.js'||key==='file:presets/zen-line-atlas.frag'||key==='file:presets/motion-studies.frag';
 function requestModel(key,mods){
  const record=saved[key]??={model:0,edits:{}};
  if(directModel(key))record.model=mods;
  else record.mods=mods;
  save(storageKey,saved);
 }
 return {bind,activate,restoreLink,writeLink,variantButtons,compositeModel,pausedParams:()=>active?.sampleMotion?.(0),factoryOptions,get factory(){return active?.values.factory;},closeChoices(restoreModel=false){
  clearQuickPreview();closeModels();
  if(restoreModel)active?.previewModel(undefined,true);
  window.ControlStudio?.closeQuick?.();
 },
  showIntensity:open=>active?.showLevel?.(open),get journey(){return active?.values.journey;},get ledDark(){return active?.values.ledDark;},get tubeCamera(){return active?.values.tubeCamera;},get tubeRoute(){return active?.values.tubeRoute;},get styleIndex(){return active?.visibleStyle;},
  get galleryVariant(){return active?.galleryVariant;},
 get anteseComic(){return active?.key==='file:presets/antese.js'?active.fieldValue('comic'):undefined;},
 get antesePalette(){return active?.key==='file:presets/antese.js'?active.fieldValue('palette'):undefined;},
  get sandStage(){return ['solo','ensemble','lab'][active?.values['uniform:Palco']];},
  get sandCamera(){return ['fixed','cinematic','macro'][active?.values['uniform:Camera']];},
  get odysseyView(){
   if(active?.key!=='file:presets/relativistic-odyssey.js')return;
   const {cockpit,visor,hudMode}=active.values;
   return {cabin:cockpit===2?'on':cockpit===1?'off':null,hud:visor===0?'off':hudMode?String(hudMode):null};
  },
  get diagnosticModel(){
   if(!active||!models[active.key])return;
   const {options}=active;
   return options.rows.map(row=>models[active.key][1+options.selected(options.value,row)]).filter(Boolean).join(' / ').slice(0,100);
  },get switchingModel(){return !!modelFrame;},cardVariants,chooseUniform,enableCalm:()=>active?.enableCalm(),requestModel,modelFor:key=>active?.key===key?active.options.value:(directModel(key)?saved[key]?.model:saved[key]?.mods),get model(){return active?.options.value;},refreshFilter,afterDraw,get reactivity(){return active?.values.reactivity??1;},get speed(){return Number(tempo.value)*(active?.modulator?.value('motion')??active?.values.motion??1);}};
})();
