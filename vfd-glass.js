// Both fluorescent displays use the same pane. The color comes from the phosphor itself.
(() => {
 const surface=()=>{
  const canvas=document.createElement('canvas');
  return {canvas,ctx:canvas.getContext('2d')};
 };
 const streakSamples=[[-.78,.16],[-.43,.30],[-.08,.45],[.27,.36],[.64,.24],[1,.12]];
 window.avsVfdGlass=({width:w,height:h},seed,warm)=>{
  const blur=surface(),veil=surface(),directional=surface(),detail=surface();
  const size=Math.min(w,h),scale=Math.min(.58,Math.sqrt(150000/Math.max(1,w*h)));
  const rw=Math.max(1,Math.round(w*scale)),rh=Math.max(1,Math.round(h*scale));
  for(const {canvas} of [blur,veil,directional,detail]){
   canvas.width=rw;canvas.height=rh;
  }
  const paneSeed=(Number(seed)||1337)^(warm?0xa1b97:0x7c451);
  let bits=paneSeed;
  const rand=()=>{
   bits=(Math.imul(bits,1664525)+1013904223)|0;
   return (bits>>>0)/4294967296;
  };
  const cornerX=rw*(rand()<.5?.18:.82),cornerY=rh*(rand()<.5?.24:.77);
  const axis=(rand()-.5)*1.57,reach=size*(.011+rand()*.008)*scale;
  const tight=Math.max(.35,size*.0038*scale),wide=Math.max(.85,size*.0105*scale);
  const tint=warm?'224,185,142':'146,201,222';
  const event=(seconds,kind)=>{
   const interval=8.2+kind*1.73;
   const time=seconds/interval+kind*.21,epoch=Math.floor(time),u=time-epoch;
   const sample=salt=>{
    const word=Math.imul((paneSeed^salt^(epoch*0x73c5))|0,0x5bd1e995);
    return ((word^(word>>>17))>>>0)/4294967296;
   };
   const on=sample(kind*443+2)>.35;
   const envelope=Math.pow(Math.sin(Math.PI*u),.82);
   return {
    amount:on?envelope*(.21+sample(kind*937+41)*.79):0,
    angle:axis+(sample(kind*257+73)-.5)*1.45,
   };
  };
  const c=veil.ctx;
  const mist=c.createRadialGradient(cornerX,cornerY,0,cornerX,cornerY,Math.max(1,Math.hypot(rw,rh)*.44));
  mist.addColorStop(0,'rgba(255,255,255,.66)');
  mist.addColorStop(.52,'rgba(255,255,255,.23)');
  mist.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=mist;c.fillRect(0,0,rw,rh);

  // A few stable hairlines and uneven transmission, seeded per pane.
  const lines=Array.from({length:3+Math.floor(rand()*3)},()=>({
   x:.18+rand()*.64,y:.13+rand()*.74,length:.025+rand()*.069,
   tilt:(rand()-.5)*.044,bend:(rand()-.5)*.013,
  }));
  const trace=(ctx,width,height,line)=>{
   const x=line.x*width,y=line.y*height,len=line.length*width;
   ctx.beginPath();ctx.moveTo(x,y);
   ctx.quadraticCurveTo(x+len*.51,y+line.bend*height,x+len,y+line.tilt*height);
  };
  for(const line of lines){
   trace(c,rw,rh,line);c.strokeStyle='rgba(255,255,255,.21)';c.lineWidth=Math.max(.55,scale*1.75);c.stroke();
  }
  const drawBlur=(layer,ink,radius)=>{
   const out=layer.ctx;
   out.clearRect(0,0,rw,rh);
   out.filter='blur('+radius.toFixed(2)+'px)';
   out.drawImage(ink,0,0,rw,rh);
   out.filter='none';
  };
  let coating;
  return {
   halo(ctx,ink,seconds,glow=1){
    if(glow<=0)return;
    const astigmatism=event(seconds,1),cloud=event(seconds,2),fringe=event(seconds,3);
    drawBlur(blur,ink,tight);
    const smear=directional.ctx;
    smear.clearRect(0,0,rw,rh);
    const span=reach*(.62+astigmatism.amount*.92);
    const angle=axis+(astigmatism.angle-axis)*astigmatism.amount;
    const dx=Math.cos(angle)*span,dy=Math.sin(angle)*span;
    // Overlapping samples of already blurred light make a continuous streak.
    for(const [offset,weight] of streakSamples){
     smear.globalAlpha=weight;smear.drawImage(blur.canvas,dx*offset,dy*offset);
    }
    smear.globalAlpha=1;
    drawBlur(detail,ink,wide);
    detail.ctx.globalCompositeOperation='destination-in';detail.ctx.drawImage(veil.canvas,0,0);
    detail.ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=(.57)*glow;ctx.drawImage(blur.canvas,0,0,w,h);
    ctx.globalAlpha=(.085+astigmatism.amount*.158)*glow;ctx.drawImage(directional.canvas,0,0,w,h);
    ctx.globalAlpha=(.20+cloud.amount*.18)*glow;ctx.drawImage(detail.canvas,0,0,w,h);
    if(fringe.amount>.002){
     const displacement=(.7+size*.0028)*fringe.amount;
     const x=Math.cos(fringe.angle)*displacement,y=Math.sin(fringe.angle)*displacement;
     ctx.globalAlpha=(fringe.amount*.08)*glow;
     // The directional layer has already been drawn. Reuse it to color
     // the fringes at the same small resolution as the phosphor halo.
     smear.clearRect(0,0,rw,rh);
     smear.filter='hue-rotate(21deg)';smear.drawImage(blur.canvas,0,0);
     ctx.drawImage(directional.canvas,x,y,w,h);
     smear.clearRect(0,0,rw,rh);
     smear.filter='hue-rotate(-25deg)';smear.drawImage(blur.canvas,0,0);
     ctx.drawImage(directional.canvas,-x,-y,w,h);
     smear.filter='none';
    }
    // Reuse the low-resolution streak buffer after the fringe pass.
    // Flatten alpha onto black before isolating the brightest phosphor.
    smear.save();smear.fillStyle='#000';smear.fillRect(0,0,rw,rh);
    smear.drawImage(ink,0,0,rw,rh);smear.restore();
    detail.ctx.clearRect(0,0,rw,rh);
    detail.ctx.filter='brightness(75%) contrast(5) blur('+Math.max(1,tight*1.9).toFixed(2)+'px)';
    detail.ctx.drawImage(directional.canvas,0,0);
    detail.ctx.filter='none';
    ctx.globalAlpha=(.48)*glow;ctx.drawImage(detail.canvas,0,0,w,h);
    ctx.restore();
   },
   surface(ctx,pad){
    ctx.save();
    ctx.beginPath();ctx.roundRect(pad*.67,pad*.60,w-pad*1.34,h-pad*1.2,Math.max(2,pad*.19));ctx.clip();
    if(!coating){
     const x=cornerX/rw*w,y=cornerY/rh*h;
     coating=ctx.createRadialGradient(x,y,0,x,y,Math.hypot(w,h)*.55);
     coating.addColorStop(0,'rgba('+tint+',.025)');
     coating.addColorStop(.49,'rgba('+tint+',.009)');
     coating.addColorStop(1,'rgba('+tint+',0)');
    }
    ctx.fillStyle=coating;ctx.fillRect(0,0,w,h);
    for(const line of lines){
     trace(ctx,w,h,line);
     ctx.strokeStyle='rgba('+tint+',.026)';ctx.lineWidth=.53;ctx.stroke();
    }
    ctx.restore();
   },
   dispose(){
    for(const layer of [blur,veil,directional,detail])layer.canvas.width=layer.canvas.height=0;
   },
  };
 };
})();

// Scatter only the live beam. Unequal optical axes stretch the faint outer halo.
function scopeBloom(width,height,unit){
 const layers=[[.010,1.3,.64],[.042,1.65,.36],[.085,2.5,.115]];
 return layers.map(([spread,stretch,opacity])=>{
  const scale=Math.min(1,3/(unit*spread));
  const source=document.createElement('canvas'),blur=document.createElement('canvas');
  source.width=blur.width=Math.max(1,Math.ceil(width*scale/stretch));
  source.height=blur.height=Math.max(1,Math.ceil(height*scale));
  const beam=source.getContext('2d'),glow=blur.getContext('2d');
  beam.setTransform(source.width/width,0,0,source.height/height,0,0);
  beam.lineCap=beam.lineJoin='round';
  beam.lineWidth=Math.max(2,unit*spread*1.38);
  glow.filter='blur('+Math.max(.8,unit*spread*scale)+'px)';
  return {beam,glow,opacity,spread};
 });
}
window.avsScopeTrace=(p,a,s,path,peak,color,core,mode,travel=0)=>{
 const {drawingContext:c,width:w,height:h}=p;
 const dt=Math.max(0,a.analysisDt??a.dt??1/60),unit=Math.min(w,h);
 const key=[w,h,mode].join('/');
 if(s.traceKey!==key){
  s.traceKey=key;s.traces=[];s.sampleAge=1;s.activity=0;
  s.bloom=scopeBloom(w,h,unit);
 }
 // Measure beam travel in screen heights per sweep, independent of pixel density.
 const target=Math.min(1,Math.max(0,(travel-2)/7));
 const response=target > s.activity ? .055 : .32;
 s.activity+=(target-s.activity)*(1-Math.exp(-dt/response));
 const thickness=1-.5*s.activity;
 const power=Math.min(1,Math.sqrt(peak*5));
 s.silentFor=power>.005?0:(s.silentFor??0)+dt;
 c.save();
 c.lineJoin=c.lineCap='round';
 c.globalCompositeOperation='screen';
 c.imageSmoothingEnabled=true;
 for(const {beam,glow,opacity,spread} of s.bloom){
  const {width,height}=glow.canvas;
  if(s.silentFor>1.15){glow.clearRect(0,0,width,height);continue;}
  beam.clearRect(0,0,w,h);
  beam.strokeStyle=color;
  beam.stroke(path);
  // Excitation is immediate. Scattered light lingers briefly after deflection.
  glow.save();
  glow.filter='none';
  glow.globalCompositeOperation='destination-out';
  glow.globalAlpha=1-Math.exp(-dt/(.030+spread*.85));
  glow.fillRect(0,0,width,height);
  glow.restore();
  glow.globalAlpha=power*(1-Math.exp(-dt/.020));
  glow.drawImage(beam.canvas,0,0);
  // Concentrate the extra light near the beam, leaving the long tail soft.
  const boost=1+.48*power**4/(1+spread*40);
  c.globalAlpha=opacity*boost*(1-.24*s.activity);
  c.drawImage(glow.canvas,unit*spread*.19,unit*spread*.08,w,h);
 }
 for(const trace of s.traces)trace.age+=dt;
 s.traces=s.traces.filter(trace=>trace.age<1.15);
 c.strokeStyle=color;
 for(const trace of s.traces){
  c.lineWidth=Math.max(1.2,unit*.003)*trace.thickness;
  c.globalAlpha=trace.power*(.34*Math.exp(-trace.age/.092)+.12*Math.exp(-trace.age/.34));
  c.stroke(trace.path);
 }
 s.sampleAge+=dt;
 if(s.sampleAge>=1/36){
  if(power>.02)s.traces.push({path,power,thickness,age:0});
  s.sampleAge=0;
 }
 // Keep the hot filament at the native pixel density.
 for(const [width,alpha] of [[.014,.12],[.008,.26],[.005,.60],[.0032,1]]){
  c.globalAlpha=alpha*(.045+.955*power);
  c.lineWidth=Math.max(1,unit*width)*thickness;
  c.strokeStyle=alpha===1?core:color;
  c.stroke(path);
 }
 c.restore();
};
const vfdGlyphs=window.avsVfdGlyphs=Object.freeze({'0':'6999996','1':'4622227','2':'E11048F','3':'F11611E','4':'26AFA22','5':'F88E11E','6':'688E99E','7':'F112444','8':'6996996','9':'E997116','A':'699F999','B':'E99E99E','C':'7888887','D':'E99999E','E':'F88E88F','F':'F88E888','G':'788B997','H':'999F999','I':'7222227','J':'1111996','K':'9AC8CA9','L':'888888F','M':'9FF9999','N':'9DDBB99','O':'6999996','P':'E99E888','Q':'6999BA5','R':'E99ECA9','S':'788611E','T':'F222222','U':'9999996','V':'9999966','W':'9999FF9','X':'9996999','Y':'9996222','Z':'F11248F','/':'1122448','-':'000F000','.':'0000002',':':'0020020','?':'6912202'});
const vfdSymbols={
 '*':[0,21,14,31,14,21,0],'+':[0,4,4,31,4,4,0],
 '/':[1,2,2,4,8,8,16],'-':[0,0,0,31,0,0,0],
 '.':[0,0,0,0,0,0,4],':':[0,0,4,0,4,0,0],
 '(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8]
};
window.avsVfdPalette=(s,a,warm)=>{
 const palettes=warm?[[255,186,82],[124,255,224],[145,198,255],[255,152,213]]:
                     [[117,255,208],[255,186,82],[145,198,255],[255,152,213]];
 if(a.mouse?.clicked&&a.mouse.inside)s.phosphorColor=((s.phosphorColor??0)+1)%palettes.length;
 return palettes[s.phosphorColor??0];
};
const vfdPixelColor='#ffba52';
window.avsVfdPixel=(c,character,x,y,cell,clock=false,color=vfdPixelColor,off=.01)=>{
 const symbol=vfdSymbols[character];
 const glyph=vfdGlyphs[character]??vfdGlyphs['?'];
 c.fillStyle=color;
 for(let row=0;row<7;row++){
  const mask=symbol?symbol[row]:parseInt(glyph[row],16)<<1;
  for(let column=0;column<5;column++){
   const on=mask&(16>>column);
   if(!on&&!clock)continue;
   c.globalAlpha=on?1:off;
   c.fillRect(x+column*cell,y+row*cell,cell*.70,cell*.70);
  }
 }
 c.globalAlpha=1;
};

// Letters use the closest shapes available on a seven-segment tube.
const vfdMasks={A:119,B:124,C:57,D:94,E:121,F:113,G:61,H:118,I:6,J:30,
 K:118,L:56,M:55,N:84,O:63,P:115,Q:103,R:80,S:109,T:120,U:62,V:28,
 W:42,X:118,Y:110,Z:91,'-':64,'/':82,'.':8,':':72,'?':83};
const vfdDigits=[63,6,91,79,102,109,125,7,127,111];
const vfdSegments=[[.1,0,.8,.1],[.87,.06,.1,.4],[.87,.54,.1,.4],[.1,.9,.8,.1],
 [.03,.54,.1,.4],[.03,.06,.1,.4],[.1,.45,.8,.1]];
function drawVfdSegments(c,mask,x,y,height,off=.005){
 const width=height*.52;
 for(const [index,[sx,sy,sw,sh]] of vfdSegments.entries()){
  const left=x+sx*width,top=y+sy*height,w=sw*width,h=sh*height;
  const bevel=Math.min(w,h)*.46;
  c.globalAlpha=(mask&(1<<index)) ? .92 : off;
  c.beginPath();
  if(w>h){
   c.moveTo(left,top+h/2);c.lineTo(left+bevel,top);c.lineTo(left+w-bevel,top);
   c.lineTo(left+w,top+h/2);c.lineTo(left+w-bevel,top+h);c.lineTo(left+bevel,top+h);
  }else{
   c.moveTo(left+w/2,top);c.lineTo(left+w,top+bevel);c.lineTo(left+w,top+h-bevel);
   c.lineTo(left+w/2,top+h);c.lineTo(left,top+h-bevel);c.lineTo(left,top+bevel);
  }
  c.closePath();c.fill();
 }
}
window.avsVfdDigit=(g,digit,x,y,height,off)=>drawVfdSegments(g.drawingContext,vfdDigits[digit],x,y,height,off);
window.avsMarquee=(g,a,s,x,y,width,height,warm,color,off)=>{
 const c=g.drawingContext,cell=height/7,segmentWidth=height*.52;
 const advance=warm?cell*7:segmentWidth*1.45;
 const name=a.sourceName||'UNKNOWN';
 const label=(a.sourceKind&&a.sourceKind.toUpperCase()!==name.toUpperCase()?a.sourceKind+' / ':'')+name;
 if(s.caption!==label){
  s.caption=label;s.captionCell=0;
  s.captionGlyphs=Array.from(label.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase());
 }
 const now=performance.now();
 // Count rendered frames over the last six one-second samples.
 if(!s.fpsSamples||now-s.lastVfdFrame>2000){
  s.fpsSamples=[];s.fpsStartedAt=now;s.fpsFrames=0;
  s.fpsGlyphs=Array.from((a.fps>0?Math.round(a.fps):'--')+' FPS');
 }else{
  s.fpsFrames++;
  const elapsed=now-s.fpsStartedAt;
  if(elapsed>=1000){
   s.fpsSamples.push({frames:s.fpsFrames,elapsed});
   if(s.fpsSamples.length>6)s.fpsSamples.shift();
   const frames=s.fpsSamples.reduce((total,sample)=>total+sample.frames,0);
   const duration=s.fpsSamples.reduce((total,sample)=>total+sample.elapsed,0);
   s.fpsGlyphs=Array.from(Math.round(1000*frames/duration)+' FPS');
   s.fpsStartedAt=now;s.fpsFrames=0;
   s.captionCell=(s.captionCell+1)%(s.captionGlyphs.length+4);
  }
 }
 s.lastVfdFrame=now;
 const fps=s.fpsGlyphs;
 const fpsWidth=fps.length*advance;
 const showFps=width>=fpsWidth+6*advance;
 const room=width-(showFps?fpsWidth+2*advance:0);
 function draw(glyphs,left){
  for(const [index,character] of glyphs.entries()){
   if(character===' ')continue;
   const start=left+index*advance;
   if(start+advance<x||start>=x+width)continue;
   if(!warm){
    const mask=vfdDigits[character]??vfdMasks[character]??vfdMasks['?'];
    drawVfdSegments(c,mask,start,y-height/2,height,off);
    continue;
   }
   window.avsVfdPixel(c,character,start,y-height/2,cell,false,color);
  }
 }
 c.save();c.fillStyle=color??(warm?'#ffb861':'#89ffe4');
 if(showFps)draw(fps,x+width-fpsWidth+(warm?cell:0));
 const slots=Math.floor(room/advance);
 c.beginPath();c.rect(x,y-height/2,slots*advance,height);c.clip();
 const span=s.captionGlyphs.length*advance,period=span+4*advance;
 const offset=span>slots*advance?s.captionCell*advance:0;
 draw(s.captionGlyphs,x-offset);
 if(offset)draw(s.captionGlyphs,x-offset+period);
 c.restore();
};
