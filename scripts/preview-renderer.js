// Loaded by scripts/render-previews.cjs only, never by the gallery.
(()=>{
 const thumbWidth=192,thumbHeight=108,thumbDensity=2,previewFps=12;
 let ready,engine;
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
  const groups=Object.fromEntries(Object.entries(input.groups||{}).map(([key,g])=>[key,{...g}]));
  if(!Object.keys(groups).length)for(let i=0;i<24;i++)groups['f'+i]={low:25*480**(i/24),high:25*480**((i+1)/24),color:'#7edac6',enabled:true,gain:1};
  const bands=Object.entries(groups);
  const spectrum=new Float32Array(1024);
  const waveform=new Float32Array(2048);
  // Stage model bits are specific to its preset. Preview each card with its own code defaults.
  const frame={...input,directWebGL:false,presentWebGL:undefined,presetParams:undefined,dt:1/previewFps,fps:previewFps,seed:1337,rand:random,groups,waveform,spectrum,
   detailMagnitude:null,stereo:null,
   binHz:48000/2048,renderScale:1,pixelDensity:thumbDensity,shaderScale:1,shaderTier:3,drawFinishedShader:window.drawFinishedShader,showHUD:false,
   mouse:{inside:false,nx:.5,ny:.5,clicked:false,pressed:false,vx:0,vy:0},keyboard:{down:()=>false,pressed:()=>false},
   clock:{hour:12,minute:30,second:0},music:{energy:.6,trend:0,pulse:.2,hue:190,brightness:.4,volatility:.2,flow:{x:0,y:0}}};
  return index=>{
   const time=index/previewFps;
   frame.analysisSequence=index+1;frame.analysisTime=frame.time=frame.elapsed=time;frame.analysisDt=frame.dt;frame.frame=index;
   {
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

 window.renderPreview=async (value,params,audit)=>{
  const p=await renderer(),state={};
  const code=await presetLibrary.getCode(value);
  if(MilkDrop.isPreset(code))await MilkDrop.preload(code);
  await window.PresetDependencies?.load(code);
  let seed=1337;
  const sample=makeSampler((lo,hi)=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const unit=seed/4294967296;
   return lo===undefined?unit:hi===undefined?unit*lo:lo+unit*(hi-lo);
  });
  p.randomSeed(seed);p.noiseSeed(seed);
  const shader=ShaderStudio.isShader(code)?ShaderStudio.compile(code,{stage:true}):null;
  if(shader)state.dispose=shader.dispose;
  try{
   if(shader&&audit?.configure)audit.configure(shader);
   if(params?.uniform)shader.set(shader.sliders.find(s=>s.name===params.uniform),params.value);
   const draw=shader?.draw??new Function('p','a','s',code);
   p.resetMatrix();p.colorMode(p.RGB,255);p.background(3,6,12);
   // Let feedback scenes develop. Never export a cut to black between beats.
   // The pen needs enough time to reach the outer border of the page.
   const frames=value==='file:presets/kaleido-pintura.js'&&params?.model>=64?64:MilkDrop.isPreset(code)?32:12;
   let limit=frames;
   for(let i=0;i<limit;i++){
    p.push();
    try{
     p.resetMatrix();
     const frame=sample(i);
     frame.presetParams=params;
     audit?.input(frame,i,p);
     draw(p,frame,state);
     audit?.sample(p,i,state);
    }finally{p.pop();}
    if(i===limit-1&&limit<96){
     const pixels=p.drawingContext.getImageData(0,0,p.canvas.width,p.canvas.height).data;
     let lit=0;
     for(let j=0;j<pixels.length;j+=16)if(Math.max(pixels[j],pixels[j+1],pixels[j+2])>40)lit++;
     if(lit<40)limit+=12;
    }
    if(i===0||i%4===3)await new Promise(resolve=>requestAnimationFrame(resolve));
   }
   if(audit)return;
   return p.canvas.toDataURL('image/webp',.79);
  }finally{state.dispose?.();}
 };
})();
