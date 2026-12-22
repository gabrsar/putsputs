// The library shares one offscreen renderer and warms only cards near the scroll viewport.
(() => {
 const dialog=document.getElementById('library-dialog');
 const cache=new Map(),sourceCache=new Map(),targets=new Map(),visible=new Set();
 const sourceLimit=16;
 const thumbWidth=192,thumbHeight=108,thumbDensity=2,warmFrames=8,previewFps=12;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 let ready,engine,running=false,hover=null,hoverTimer;
 const available=()=>dialog.open&&!document.hidden;
 const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const waitForFrame=()=>new Promise(resolve=>setTimeout(resolve,1000/previewFps));
 function attachImage(target,url){
  if(!target.el.isConnected)return;
  let img=target.el.querySelector('img');
  if(!img){
   img=document.createElement('img');img.alt='';img.decoding='async';img.loading='lazy';target.el.prepend(img);
   img.addEventListener('error',()=>{
    if(!img.getAttribute('src')?.startsWith('./assets/previews/'))return;
    if(cache.get(target.entry.value)===img.getAttribute('src'))cache.delete(target.entry.value);
    img.remove();target.el.classList.remove('has-preview');pump();
   });
  }
  img.src=url;target.el.classList.add('has-preview');
 }
 function renderer(){
  if(!ready){
   ready=loadP5().then(P5=>new Promise(resolve=>{
    engine=document.createElement('div');engine.setAttribute('aria-hidden','true');
    engine.style.cssText='position:fixed;left:-10000px;top:0;pointer-events:none';document.body.append(engine);
    new P5(p=>{p.setup=()=>{p.pixelDensity(thumbDensity);p.createCanvas(thumbWidth,thumbHeight);p.noLoop();resolve(p);};},engine);
   })).catch(error=>{ready=null;throw error;});
  }
  return ready;
 }
 function makeSampler(random){
  const input=typeof a==='undefined'?{}:a;
  const audible=(input.level||0)>.001||Object.values(input.groups||{}).some(g=>g.enabled&&(g.db??-120)>-65);
  const groups=Object.fromEntries(Object.entries(input.groups||{}).map(([key,g])=>[key,{...g}]));
  if(!Object.keys(groups).length)for(let i=0;i<24;i++)groups['f'+i]={low:25*480**(i/24),high:25*480**((i+1)/24),color:'#7edac6',enabled:true,gain:1};
  const bands=Object.entries(groups);
  const spectrum=new Float32Array(audible?input.spectrum.length:1024);
  const waveform=new Float32Array(audible?input.waveform.length:2048);
  // Stage model bits are specific to its preset. Preview each card with its own code defaults.
  const frame={...input,presetParams:undefined,dt:1/previewFps,fps:previewFps,seed:1337,rand:random,groups,waveform,spectrum,
   detailMagnitude:audible?input.detailMagnitude:null,stereo:audible?input.stereo:null,
   binHz:audible?input.binHz||48000/2048:48000/2048,renderScale:1,pixelDensity:thumbDensity,shaderScale:1,shaderTier:3,drawFinishedShader:window.drawFinishedShader,showHUD:false,
   mouse:{inside:false,nx:.5,ny:.5,clicked:false,pressed:false,vx:0,vy:0},keyboard:{down:()=>false,pressed:()=>false},
   clock:input.clock||{hour:12,minute:30,second:0},music:input.music||{energy:.6,trend:0,pulse:.2,hue:190,brightness:.4,volatility:.2,flow:{x:0,y:0}}};
  return (index,live)=>{
   const time=index/previewFps;
   frame.analysisTime=frame.time=frame.elapsed=time;frame.analysisDt=frame.dt;frame.frame=index;
   if(audible){
    if(index===0||live){
     spectrum.set(input.spectrum.subarray(0,spectrum.length));waveform.set(input.waveform.subarray(0,waveform.length));
     for(const [key,band] of bands)Object.assign(band,input.groups?.[key]);
     frame.level=input.level;frame.bass=input.bass;frame.mid=input.mid;frame.treble=input.treble;
    }
   }else{
    for(const [i,[,band]] of bands.entries()){
     band.db=-45+Math.sin(time*2+i*.28)*14;band.magnitude=10**(band.db/20);
     band.level=band.energy=(band.db+59)/28;band.hit=index%12===0;
    }
    for(let i=0;i<waveform.length;i++)waveform[i]=Math.sin(i*.045+time*4)*(.18+.1*Math.sin(time*2));
    for(let i=0;i<spectrum.length;i++)spectrum[i]=(.4+.2*Math.sin(i*.05+time))*Math.exp(-i/200);
    frame.level=.22;frame.bass=.42;frame.mid=.24;frame.treble=.09;
   }
   return frame;
  };
 }
 function source(value){
  let request=sourceCache.get(value);
  if(request)sourceCache.delete(value);
  else request=window.presetLibrary.getCode(value).catch(error=>{
   if(sourceCache.get(value)===request)sourceCache.delete(value);
   throw error;
  });
  sourceCache.set(value,request);
  if(sourceCache.size>sourceLimit)sourceCache.delete(sourceCache.keys().next().value);
  return request;
 }
 function eligible(target){return target.el.isConnected&&visible.has(target)&&!target.failed;}
 function savePreview(p,target){
  const url=p.canvas.toDataURL('image/webp',.8);
  cache.set(target.entry.value,url);attachImage(target,url);
 }
 async function render(p,target,live,exporting=false){
  const key=target.entry.value,state={};
  const revision=target.revision;
  const current=()=>exporting||(available()&&eligible(target)&&revision===target.revision&&
   (live?hover===target:!hover));
  if(!current())return;
  let count=0,seed=1337;
  const random=(lo,hi)=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const unit=seed/4294967296;
   return lo===undefined?unit:hi===undefined?unit*lo:lo+unit*(hi-lo);
  };
  target.el.dataset.loading=String(!cache.has(key));
  try{
   const code=await source(key);
   const frames=target.entry.milkdrop?24:warmFrames;
   if(target.entry.milkdrop)await MilkDrop.preload(code);
   if(!current())return;
   const shader=ShaderStudio.isShader(code)?ShaderStudio.compile(code):null;
   if(shader)state.dispose=shader.dispose;
   const draw=shader?.draw??new Function('p','a','s',code),sample=makeSampler(random);
   p.resetMatrix();p.colorMode(p.RGB,255);p.background(3,6,12);
   if(live)target.el.append(p.canvas);
   while(current()&&(count<frames||live)){
    p.push();
    try{
     p.resetMatrix();
     const frame=sample(count,live);
     frame.presetParams=live?target.variant?.params:undefined;
     draw(p,frame,state);
    }finally{p.pop();}
    if(++count===frames&&!live&&(exporting||!cache.has(key))){
     savePreview(p,target);target.el.dataset.loading='false';
    }
    // Yield after each static frame and limit animated hover to twelve frames per second.
    if(count<frames||live)await (live?waitForFrame():nextPaint());
   }
  }catch(error){
   if(revision!==target.revision)return;
   target.failed=true;
   if(hover===target)hover=null;
   target.el.title='Prévia indisponível · selecione para abrir';
   console.warn('Preset preview:',target.entry.name,error.message);
  }finally{
   target.el.dataset.loading='false';
   try{state.dispose?.();}catch{}
   if(live){engine.append(p.canvas);p.canvas.removeAttribute('aria-label');}
  }
 }
 async function pump(){
  if(running||!available())return;
  running=true;
  try{
   let target;
   while(available()){
    if(hover&&!eligible(hover))hover=null;
    target=hover||Array.from(visible).find(item=>eligible(item)&&!cache.has(item.entry.value));
    if(!target)break;
    const p=await renderer();
    await render(p,target,hover===target);
   }
  }catch(error){console.warn('Preset previews:',error.message);}
  finally{running=false;}
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const target=targets.get(entry.target);
   if(!target)continue;
   if(entry.isIntersecting)visible.add(target);else visible.delete(target);
  }
  pump();
 },{root:dialog,rootMargin:'80px'});
 window.AvsPreviews={
  register(el,entry,card=el){
   const target={el,entry,revision:0,failed:false};
   if(entry.value.startsWith('file:')&&!cache.has(entry.value)){const url='./assets/previews/'+entry.value.slice(5).replaceAll('/','_').replace(/\.(?:js|frag)$/,'')+'.webp';cache.set(entry.value,url);}
   targets.set(el,target);observer.observe(el);
   if(cache.has(entry.value))queueMicrotask(()=>{const url=cache.get(entry.value);if(url)attachImage(target,url);});
   let variants;
   function scrub(event){
    if(event.pointerType!=='mouse'||reducedMotion.matches)return;
    variants??=PresetSettings.cardVariants(entry.value);
    if(variants.length<2)return;
    const {left,width}=el.getBoundingClientRect();
    const index=Math.max(0,Math.min(variants.length-1,Math.floor((event.clientX-left)/width*variants.length)));
    if(target.variant===variants[index])return;
    target.variant=variants[index];
    el.style.setProperty('--slice',100/variants.length+'%');
    el.style.setProperty('--offset',100*index/variants.length+'%');
   }
   card.addEventListener('pointermove',scrub);
   card.addEventListener('pointerenter',event=>{
    scrub(event);
    if(event.pointerType!=='mouse'||reducedMotion.matches)return;
    clearTimeout(hoverTimer);
    hoverTimer=setTimeout(()=>{if(eligible(target)){hover=target;pump();}},140);
   });
   card.addEventListener('click',event=>{
    if(event.detail&&event.target.closest('.preview-pick'))target.variant?.select();
   },true);
   card.addEventListener('pointerleave',()=>{
    variants=target.variant=undefined;
    el.style.removeProperty('--slice');
    el.style.removeProperty('--offset');
    clearTimeout(hoverTimer);
    if(hover===target){hover=null;pump();}
   });
  },
  refresh(){
   const activeArchive=new Set();
   for(const [el,target] of targets){
    if(!el.isConnected){observer.unobserve(el);targets.delete(el);visible.delete(target);}
    else if(target.entry.archive)activeArchive.add(target.entry.value);
   }
   for(const entries of [sourceCache,cache]){
    for(const key of entries.keys())if(key.startsWith('milkdrop:')&&!activeArchive.has(key))entries.delete(key);
   }
   pump();
  },
  async exportSnapshots(){
   hover=null;while(running)await waitForFrame();
   running=true;
   try{
    const p=await renderer();
    // Export the catalog independently of gallery filters and viewport changes.
    for(const entry of window.presetLibrary.entries()){
     if(!entry.value.startsWith('file:')||entry.staticPreview)continue;
     await render(p,{entry,el:document.createElement('div')},false,true);
    }
    return Object.fromEntries(cache);
   }
   finally{running=false;}
  },
  get rendered(){return cache.size;}
 };
 function stopHover(){clearTimeout(hoverTimer);hover=null;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHover();else pump();});
 new MutationObserver(()=>{
  if(!available()){stopHover();return;}
  // Start loading p5 while the user browses the static thumbnails.
  if(!reducedMotion.matches)loadP5().catch(()=>{});
  pump();
 }).observe(dialog,{attributes:true,attributeFilter:['open']});
 document.addEventListener('avs-library-changed',()=>{
  for(const entries of [sourceCache,cache]){
   for(const key of entries.keys())if((key.startsWith('local:')||key.startsWith('lab-local:')))entries.delete(key);
  }
  for(const target of targets.values())if(target.entry.value.startsWith('local:')||target.entry.value.startsWith('lab-local:')){
   target.revision++;target.failed=false;target.el.querySelector('img')?.remove();target.el.classList.remove('has-preview');
  }
  pump();
 });
})();
