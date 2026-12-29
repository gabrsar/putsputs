// @putsputs-sharp-canvas
// @putsputs-native-host-v1
// @putsputs-readable-canvas
// REPRISE  ·  anatomy of a sound
/* global p,a,s,RepriseProfile,RepriseAudio,RepriseFormat,RepriseGuide,RepriseInterface */
const ui=RepriseInterface,{t:tr}=ui,language=ui.locale(),rtl=language==='ar';
const decimal=language==='pt-BR'||language==='es'?',':rtl?'٫':'.';
const {Profile,createWorker,db,B,freq}=RepriseProfile;
const {max,min,round,abs,log2,PI}=Math;
const clamp=(x,l=0,h=1)=>max(l,min(h,x));
const now=performance.now(),player=window.avsPlayer,thumb=!a.presentWebGL;
const ctx=p.drawingContext,W=p.width,H=p.height,portrait=W/H<1,unit=max(.63,min(W/1024,H/680));
const scale=portrait?max(.76,min(1,W/430)):unit;
const paper='#060c14',ice='#e5f9ed',mint='#71e5cb',steel='#8aa9b4',copper='#ffae73',dim='#4e707d';
const number=(n,d=1)=>Number.isFinite(n)?n.toFixed(d).replace('.',decimal):n===-Infinity?'−∞':'—';
// Figure spaces reserve real glyph cells. No zero padding on quantities.
const num=(n,d=1,cells=5,sign=false)=>{
 const value=Number.isFinite(n)?(sign&&n>=0?'+':'')+number(n,d):n===-Infinity?'−∞':'—';
 return value.padStart(cells,' ');
};
const speakerModes=['bass','mid','treble'];
const speakerFade=.165;
const headingFont='Space, DM, sans-serif';
const mono='Menlo, ui-monospace, monospace';
function clock(t,decimal=false){
 const k=round(max(0,t)*(decimal?10:1));
 return String(Math.floor(k/(decimal?600:60))).padStart(3,' ')+':'+String(Math.floor(k/(decimal?10:1))%60).padStart(2,'0')+(decimal?number(k%10/10,1).slice(1):'');
}
function source(){
 const media=player?.sequenceTrack;
 if(media){
  const url=new URL(media.currentSrc||media.src,location.href);
  if(url.protocol==='blob:'||url.origin===location.origin&&url.pathname.startsWith('/assets/audio/'))
   return {id:media,url:url.href,media,label:'ARQUIVO'};
 }
 if((a.audioMode==='demo'||a.audioMode==='preview')&&!player?.currentTrack){
  // Opening Reprise from the silent visualizer uses the same example
  // as a direct link, without switching the player's current source.
  const track=window.PutsTracks[player.repriseTrack];
  return {id:'demo',label:'EXEMPLO · '+track.name.toUpperCase(),url:new URL(track.file,location.href).href};
 }
 if(a.audioMode==='preview'||a.audioMode==='demo'){
  const track=player?.currentTrack,key=Object.keys(window.PutsTracks||{}).find(k=>window.PutsTracks[k]===track);
  if(key){
   const url=new URL(track.file||'./assets/audio/'+key+'.mp3',location.href);
   if(url.origin===location.origin&&url.pathname.startsWith('/assets/audio/'))return {id:track,url:url.href,label:'PRÉVIA'};
  }
 }
 return {id:a.audioMode,label:'AO VIVO'};
}
function clear(v){
 v.qualityDetail=false;v.trackShape=v.envelopes=v.stereoBins=v.tempoRow=null;
 v.sweep=v.keySweep=v.preview=v.tempoLock=v.beatTrace=v.soundHint=v.hoverBand=null;
 v.speaker=v.speakerHover=v.speakerMotion=null;
 v.zoom=v.zoomMove=null;v.monitor=v.hoverLane=v.guide.pin=v.probe=v.stereoPoint=v.touchTarget=null;v.help=v.guide.keyboard=false;
 v.insert?.close();v.insert=null;v.fx=RepriseAudio.fresh();v.meter=v.linear=v.preparing=v.format=v.spatial=v.spatialEnd=v.spatialBars=null;v.summary=null;v.drag=null;v.abort?.abort();v.worker?.terminate();v.unsubscribe?.();
 v.worker=v.abort=v.unsubscribe=v.profile=v.token=null;
 v.doc=v.caption=v.traceFrame=v.trace=v.reveal=null;v.focus=-1;v.busy=0;v.band=null;v.offset=0;
}
function start(v,src){
 // Preview and playback share decoded samples. An identity change alone
 // must not blank the stage or lose the selected point when sound starts.
 if(v.url&&src.url===v.url&&v.profile?.duration&&!v.unsubscribe){
  Object.assign(v,src,{media:src.media});
  v.dirty=true;
  return;
 }
 clear(v);
 Object.assign(v,src,{media:src.media,url:src.url,status:'Lendo PCM…',started:now,firstAt:0,doneAt:0});
 const abort=v.abort=new AbortController();
 const make=()=>{
  const w=v.worker=createWorker();
  w.onerror=()=>{v.analytics?.action('error:analysis',v);v.status='Análise indisponível';v.dirty=true;};
  w.onmessage=({data})=>{
   if(w!==v.worker)return;
   if(data.ack){v.busy--;return;}
   const q=v.profile;
   q.append(data.rows);
   if(!v.firstAt&&q.end)v.firstAt=performance.now()-v.started;
   if(data.final){v.status='Perfil completo';q.complete=true;v.doneAt=performance.now()-v.started;w.terminate();v.worker=null;}
   v.dirty=true;
  };
  return w;
 };
 function live(){
  v.label='AO VIVO';v.status='Aguardando PCM';v.dirty=true;
  v.unsubscribe=window.AntesePCM?.subscribe(chunk=>{
   if(v.token!==chunk.source||v.profile?.rate!==chunk.sampleRate){
    const resume=v.token!=null&&v.token===chunk.resumeOf&&v.profile.rate===chunk.sampleRate;
    if(!resume){
     v.tempoLock=v.beatTrace=null;
     v.worker?.terminate();v.busy=0;v.offset=0;v.doc=v.summary=null;
     v.profile=new Profile(chunk.sampleRate,'live');
     make().postMessage({rate:chunk.sampleRate,origin:src.id});
    }else v.offset=v.sentEnd+1;
    v.token=chunk.source;
   }
   if(v.busy>=16)return; // Missing frames remain visible as a discontinuity.
   const start=chunk.start+v.offset;
   v.sentEnd=start+chunk.samples.length;v.busy++;
   v.worker.postMessage({chunk:{...chunk,start}});
  },e=>{if(e.state==='unavailable')v.analytics?.action('error:pcm',v);v.status=({paused:'Pausa',waiting:'Aguardando PCM',unavailable:'PCM indisponível',live:'Ao vivo'})[e.state]||'Sem PCM contínuo';v.dirty=true;});
 }
 if(!src.url){live();return;}
 (async()=>{
  try{
   if(src.media?.duration>720)throw Error('Long file');
   const res=await fetch(src.url,{signal:abort.signal});
   if(!res.ok||+res.headers.get('Content-Length')>100e6)throw Error('Unavailable');
   const bytes=await res.arrayBuffer();
   if(abort.signal.aborted)return;
   v.format=RepriseFormat.read(bytes);
   const audio=await new OfflineAudioContext(1,1,48000).decodeAudioData(bytes);
   if(abort.signal.aborted)return;
   if(audio.duration>720||audio.numberOfChannels>2)throw Error('Use live analysis');
   const file=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i));
   v.profile=new Profile(audio.sampleRate,v.label,audio.duration);
   make().postMessage({file,rate:audio.sampleRate,origin:v.label,duration:audio.duration},file.map(x=>x.buffer));
  }catch(e){if(!abort.signal.aborted)live();}
 })();
}

// Merge narrow display bands until each contains at least one DFT bin.
function binRange(i){
 if(v?.ranges)return v.ranges[i];
 const size=i<8?4:i<16?2:1;
 return [i-i%size,i-i%size+size];
}
// A stack of measured spectra. One GPU instance per time slice, oldest first.
// The rows share a fixed power scale so that quiet passages can recede.
const ridgeVertex=`#version 300 es
precision highp float;
uniform sampler2D relief;
uniform vec2 viewport;
uniform float fraction;
uniform int firstRow;
uniform vec2 projection;
uniform float offsetX;
out float age, dist, heightPx, along, hit;
void main(){
 int row=gl_InstanceID+firstRow;
 float t=(float(63-row)+fraction)/64.;
 // Follow the same measured frequency through the entire scale change.
 float band=float(gl_VertexID/2)/360.;
 float y=float(gl_VertexID&1);
 float x=clamp(dot(projection,vec2(band,(exp2(band*9.)-1.)/511.))-offsetX,0.,1.);
 vec2 uv=vec2(band,(float(row)+.5)/64.);
 vec2 d=texture(relief,uv).rg;
 float h=d.x;
 float v=(texture(relief,uv-vec2(.010,0.)).r+texture(relief,uv+vec2(.010,0.)).r)*.5;
 h=mix(h,v,.44);
 float scale=1.-.16*t;
 float base=.065+.47*t;
 float u=.028+.83*x*scale+.212*t;
 float peak=.425*h*scale;
 float margin=5./viewport.y;
 float dy=mix(-margin,peak+margin,y);
 gl_Position=vec4(u*2.-1.,(base+dy)*2.-1.,0.,1.);
 age=t; dist=(peak-dy)*viewport.y; heightPx=peak*viewport.y; along=band; hit=d.y;
}`;
const ridgeFragment=`#version 300 es
precision highp float;
in float age,dist,heightPx,along,hit;
uniform vec2 focus;
out vec4 pixel;
void main(){
 float width=max(1.,length(vec2(dFdx(dist),dFdy(dist))));
 float d=dist/width;
 float energy=smoothstep(.0,35.,heightPx);
 float edge=1.-smoothstep(.15,1.45,abs(d));
 float grid=1.-smoothstep(.0,.016,abs(fract(along*9.+.5)-.5));
 float climb=clamp(1.-dist/max(1.,heightPx),0.,1.);
 float near=1.-age;
 float mainRow=1.-step(.015625,age);
 vec3 sea=mix(vec3(.033,.088,.155),vec3(.025,.35,.35),near);
 vec3 ink=mix(vec3(.014,.04,.069),sea,climb*climb*.67);
 vec3 light=mix(vec3(.17,.5,.62),vec3(.36,1.,.77),near);
 light=mix(light,vec3(.74,.84,1.),hit*.62);
 light=mix(light,vec3(.91,1.,.87),mainRow);
 float activeBand=step(focus.x,along)*step(along,focus.y);
 ink=mix(ink,vec3(.26,.108,.044)*(.43+.6*climb),activeBand);
 light=mix(light,mix(vec3(1.,.54,.22),vec3(1.,.89,.58),mainRow),activeBand);
 vec3 color=ink+light*(.15*exp(-abs(d)*.33)+edge*(.53+.32*near+.31*mainRow)+grid*.14);
 float alpha=(1.-smoothstep(heightPx,heightPx+1.,dist))*smoothstep(-2.,-.3,d);
 alpha*=mix(.25,.99,energy)*(.34+.66*sqrt(near));
 pixel=vec4(color*alpha,alpha);
}`;

function engraver(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true});
 if(!gl)throw Error(tr('Reprise precisa de WebGL 2'));
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);

 const mountain=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,ridgeVertex],[gl.FRAGMENT_SHADER,ridgeFragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(mountain,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(mountain);
 if(!gl.getProgramParameter(mountain,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(mountain));
 const offsetX=gl.getUniformLocation(mountain,'offsetX');
 const range=gl.getUniformLocation(mountain,"focus"),projection=gl.getUniformLocation(mountain,"projection");
 const firstRow=gl.getUniformLocation(mountain,'firstRow'),viewport=gl.getUniformLocation(mountain,'viewport'),frac=gl.getUniformLocation(mountain,'fraction');
 const pixels=new Uint8Array(72*64*2),sums=new Float32Array(B*64),counts=new Uint8Array(64);

 let previous=null,measuredRows=0,lastFloor=0,lastKey='';
 function mountains(snap,w,h,axis,floor,band,limits){
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;previous=null;}
  const key=[axis.octaves,axis.linear,axis.offset,floor,band.lo,band.hi].join('/');
  if(previous===snap.rows.at(-1)&&lastKey===key)return canvas;
  lastKey=key;
  gl.viewport(0,0,w,h);gl.useProgram(mountain);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  const rows=snap.rows,dt=5/64;
  // Fixed time bins retain their original shapes while moving into depth.
  const bin=Math.floor(snap.end/dt),fraction=snap.end/dt-bin;
  if(previous!==rows.at(-1)||lastFloor!==floor){
   lastFloor=floor;
   pixels.fill(0);
   sums.fill(0);counts.fill(0);
   for(const r of rows){
    const y=63-bin+Math.floor(r.end/dt);
    if(y<0||y>=64)continue;
    counts[y]++;
    for(let b=0;b<B;b++)sums[y*B+b]+=r.bands[b];
    if(r.events)pixels[2*y*B+1]=255;
   }
   measuredRows=64-counts.findIndex(n=>n>0);
   for(let y=0;y<64;y++){
    if(!counts[y])continue;
    const attack=pixels[2*y*B+1];
    // Cells in a displayed band share the same accumulated power.
    for(let b=0;b<B;){
     const [from,to]=limits[b];
     let power=0;
     for(let j=from;j<to;j++)power+=sums[y*B+j];
     const level=round(255*clamp((db(power/counts[y])+floor)/(floor-6)));
     for(;b<to;b++){
      const k=2*(y*B+b);
      pixels[k]=level;pixels[k+1]=attack;
     }
    }
   }
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,B,64,0,gl.RG,gl.UNSIGNED_BYTE,pixels);
   previous=rows.at(-1);
  }
  gl.uniform1f(offsetX,axis.offset||0);gl.uniform2f(projection,axis.octaves,axis.linear);gl.uniform2f(range,log2(band.lo/32)/9,log2(band.hi/32)/9);
  gl.uniform2f(viewport,w,h);gl.uniform1f(frac,fraction);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(firstRow,64-measuredRows);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,722,measuredRows);gl.disable(gl.BLEND);
  return canvas;
 }
 // Find the frontmost visible slice at the pointer. Sample the CPU
 // texture shadow, never gl.readPixels, using the same relief projection.
 function pick(u,y,{octaves=1,linear=0,offset=0}={}){
  const frac=previous?previous.end*64/5%1:0;
  // Mirror ridgeVertex at the two ends of the triangle strip segment.
  const project=k=>Math.max(0,Math.min(1,octaves*k/360+linear*(2**(k/40)-1)/511-offset));
  function sample(row,band){
   const p=Math.max(0,Math.min(B-1,band*B-.5)),i=Math.floor(p);
   const a=pixels[2*(row*B+i)],b=pixels[2*(row*B+Math.min(i+1,B-1))];
   return (a+(b-a)*(p-i))/255;
  }
  function vertex(row,band){
   return .56*sample(row,band)+.22*(sample(row,band-.010)+sample(row,band+.010));
  }
  for(let row=63;row>=64-measuredRows;row--){
   if(!counts[row])continue;
   const age=(63-row+frac)/64,scale=1-.16*age,base=.935-.47*age;
   if(y>base)break;
   if(y<base-.425*scale)continue;
   const x=(u-.028-.212*age)/(.83*scale);
   if(x< -1e-10||x>1+1e-10)continue;
   // Stop at the first clipped vertex when zoomed into the bass range.
   let lo=0,hi=360,left=0,right=1;
   while(hi-lo>1){
    const mid=(lo+hi)>>1,pos=project(mid);
    if(pos<Math.min(x,1)||pos===0){lo=mid;left=pos;}
    else{hi=mid;right=pos;}
   }
   const a=vertex(row,lo/360),b=vertex(row,hi/360);
   const height=a+(b-a)*(x-left)/(right-left);
   if(y>=base-.425*height*scale-1e-10)return age;
  }
  return 0;
 }
 return {mountains,pick,dispose(){gl.deleteProgram(mountain);gl.deleteTexture(tex);gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}
if(!s.reprise){
 const v=s.reprise={gl:engraver(),analytics:thumb?null:window.PutsRepriseAnalytics?.create(),guide:new RepriseGuide(),actions:[],dirty:true,focus:-1,page:thumb?'anatomy':'intro',stat:0,windowMode:'5',axis:0,floor:78,fx:RepriseAudio.fresh()};
 s.needsPausedRedraw=()=>{
  v.input=window.avsInputs?.takePausedInput?.();
  // A seek can finish after the transport has stopped drawing frames.
  const seek=v.media?.paused&&v.media.currentTime!==v.renderedTime;
  return !!(seek||v.controls!==document.body.dataset.repriseControls||v.language!==ui.locale()||v.input||v.dirty||v.animateUntil>performance.now());
 };
 // A backgrounded tab can stop drawing before the next pointerleave frame.
 const release=()=>{
  if(v.preview&&v.insert?.connected)v.insert.rack.apply(v.fx);
  v.insert?.rack.sweep();v.sweep=v.keySweep=null;
  v.preview=v.hoverBand=v.hoverLane=v.speakerHover=v.touchTarget=v.drag=null;v.ignoreHover=true;v.dirty=true;if(!v.probe?.locked)v.probe=null;
  v.insert?.rack.monitor(speakerModes[v.speaker]??v.monitor??null,!!v.insert?.rack.comparing,speakerFade);
 };
 const events=new AbortController(),opts={signal:events.signal};
 if(!thumb)v.access=ui.access(v,p.canvas);
 document.addEventListener('puts-language-change',()=>{v.dirty=true;v.caption=null;},opts);
 p.canvas?.addEventListener?.('pointercancel',release,opts);
 window.addEventListener('blur',release,opts);
 document.addEventListener('puts-playback-toggle',()=>{
  if(v.sweep)release();
 },opts);
 document.addEventListener('visibilitychange',release,opts);
 // A finger leaves the canvas immediately after pointerup. Keep that
 // release until the next draw even when down and up span several frames.
 p.canvas?.addEventListener?.('pointerleave',e=>{if(e.pointerType!=='touch')release();},opts);
 s.handlesStageTap=(x,y)=>!!(v.zoom||v.help||v.guide.pin||v.guide.contains(x*v.width,y*v.height)||v.guide.hit(x*v.width,y*v.height)||v.actions.some(o=>o.hit(x*v.width,y*v.height)));
 s.dispose=()=>{if(!thumb&&p.canvas)p.canvas.style.cursor='';events.abort();v.access?.dispose();v.analytics?.dispose();clear(v);v.gl.dispose();s.reprise=s.needsPausedRedraw=s.handlesStageTap=null;};
}
const v=s.reprise;
v.width=W;v.height=H;v.dirty=false;v.language=language;v.readout=null;
if(!thumb&&(!player?.visualPaused||!v.id)){
 const src=source();
 if(v.id!==src.id||v.url!==src.url)start(v,src);
}
v.renderedTime=v.media?.currentTime;
const q=v.profile;
if(q&&v.rangeRate!==q.rate){
 v.rangeRate=q.rate;
 // Keep full FFT resolution for analysis. Merge adjacent display cells into
 // half octaves and never split an unresolved low-frequency interval.
 const groups=v.groups=[];
 let from=0;
 for(const band of RepriseProfile.stereoBands(q.rate)){
  if(band.to-from<4&&band.to!==B)continue;
  groups.push({from,to:band.to});from=band.to;
 }
 v.ranges=Array.from({length:B},(_,i)=>{
  const g=groups.find(g=>i>=g.from&&i<g.to);return g?[g.from,g.to]:[i,i+1];
 });
}
const input=a.pausedRedraw?v.input:a,accessKey=v.accessKey,pressed=k=>accessKey===k||input?.keyboard?.pressed(k);
v.accessKey=null;
if(input?.mouse)v.pointer={...input.mouse,clicked:false,released:false,moved:false};
const mouse=input?.mouse||v.pointer||{},touch=mouse.pointerType==='touch';
if(mouse.moved&&mouse.inside){v.ignoreHover=false;v.keySweep=null;}
if(v.keySweep&&v.keySweep.id!==v.focusId)v.keySweep=null;
v.guide.begin(ctx,v.help);
let helpNote;
v.input=null;
const mx=(mouse.nx??-1)*W,my=(mouse.ny??-1)*H;
const overGuide=!touch&&v.guide.covers(mx,my);
const actions=[];
function action(id,x,y,w,h,run,hit=(u,t)=>u>=x&&u<=x+w&&t>=y&&t<=y+h){
 actions.push({id,x,y,w,h,hit,run:(...args)=>{
  run(...args);
  if(!v.drag)v.analytics?.action(id,v);
 }});
}
function text(str,x,y,size=12,color=steel,align='left',width=W,font='DM, sans-serif',weight=500,explain=true,semanticId){
 const source=str;
 str=ui.isolateNumbers(ui.label(str));
 const dir=ui.direction(str);
 ctx.direction=dir;
 ctx.font=weight+' '+max(9,size*scale)+'px '+(/[ ]|[+−-]\d|\d[,:]\d/.test(str)&&font==='DM, sans-serif'?mono:font);ctx.fillStyle=color;
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y,max(1,width));
 if(explain&&!thumb)v.guide.mark(ctx,str,x,y,max(9,size*scale),align,max(1,width),source,semanticId||ui.concepts.get(source));
}
function line(x,y,u,t,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,t);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function button(id,title,x,y,w,run,active=false){
 const h=max(27,30*scale),hot=mouse.inside&&mx>=x&&mx<x+w&&abs(my-y)<h/2;
 ctx.beginPath();ctx.roundRect(x,y-h/2,w,h,h/2);ctx.fillStyle=active?'#173d3c':hot?'#1b333e':'#0d1c26';ctx.fill();
 ctx.strokeStyle=active?mint:hot?ice:'#304854';ctx.lineWidth=1;ctx.stroke();
 text(title,x+w/2,y,12.5,active?mint:ice,'center',w-9,'DM, sans-serif',600);
 action(id,x,y-h/2,w,h,run);
 const momentary=['playExample','listen','unmute','restore'].includes(id);
 Object.assign(actions.at(-1),{label:title,active:momentary?undefined:active});
}
const r=p.canvas?.getBoundingClientRect(),ratio=H/max(1,r?.height||H);
v.controls=thumb?undefined:document.body.dataset.repriseControls;
const compact=v.controls==='hidden';
const tools=v.controls&&document.getElementById('reprise-tools');
let top=0,bottom=H;
if(!thumb&&!compact){
 const full=!!document.fullscreenElement||document.getElementById('visual-screen')?.classList.contains('immersive');
 const head=document.querySelector(full?'#fullscreen-audio':'.app-header')?.getBoundingClientRect();
 const deck=document.querySelector('.preset-deck')?.getBoundingClientRect(),title=document.querySelector('.preset-title-row')?.getBoundingClientRect();
 const edge=min(deck?.top||H,title?.height?title.top:H);
 top=clamp(((head?.bottom||0)-(r?.top||0))*ratio,0,H*.26);
 bottom-=clamp(((r?.bottom||H)-edge)*ratio,0,H*.46);
}
if(tools)bottom=min(bottom,H-tools.offsetHeight*ratio);
const height=bottom-top,short=height<330;
const left=W*(portrait?.04:.034),right=W-left,width=right-left;
const header=top+min(height*.083,39*scale),base=bottom-min(33*scale,height*.09);
const navH=max(27,min(36*scale,height*.085)),navRows=portrait?2:1;
const navY=header+max(29,min(38*scale,height*.092));
const sky=navY+navH*(navRows-.5)+min(26*scale,height*.059);
const at=v.id==='demo'&&q?.duration?(a.analysisTime||0)%q.duration:q?.duration?player.playbackTime:q?.end||0;
const loaded=q?.rows.length>0;
const tabs=[
 ['intro','Do som ao shader'],['chapter0','Espectro',0],['chapter1','Ritmo',1],
 ['chapter3','Estéreo',3],['chapter4','BPM',4],['info','Qualidade digital'],
 ['studio','Estúdio'],['stats','Estatísticas']
];
const hues=[mint,'#9dc7ff',copper];
const pct=x=>x==null?'—':num(100*x,1,5)+'%';
const strongest=xs=>xs.indexOf(max(...xs));
function dot(x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=color;ctx.fill();
}
const tall=portrait&&height>=310;

const foot=v.page==='anatomy'?bottom-10*scale:base-19*scale;
const noteH=v.page==='anatomy'?min((tall?79:short?52:61)*scale,(foot-sky)*(short?.217:.198)):0;
const viewH=foot-sky-6*scale-noteH;
const cols=tall?width:width*.607;
const regions=[
 {name:'Graves',lo:32,hi:250},
 {name:'Médios',lo:250,hi:2048},
 {name:'Agudos',lo:2048,hi:16384},
 {name:'Bumbo',lo:RepriseProfile.landmarks[0][0],hi:RepriseProfile.landmarks[0][1]},
 {name:'Caixa',lo:RepriseProfile.landmarks[1][0],hi:RepriseProfile.landmarks[1][1]},
 {name:'Voz',lo:RepriseProfile.landmarks[2][0],hi:RepriseProfile.landmarks[2][1]},
 {name:'Brilho',lo:RepriseProfile.landmarks[3][0],hi:RepriseProfile.landmarks[3][1]}
];
const axes=['Oitavas','Linear','Graves'];
if(v.insert&&!v.insert.connected){
 v.insert=v.meter=v.linear=v.preparing=null;
 v.fx=RepriseAudio.fresh();
}
const fx=v.fx;
const canHear=!!player?.canAudition;
const changed=()=>fx.echo||fx.lowpass||fx.muffle||fx.phone||!!fx.band||!!fx.rate||!!fx.bits||fx.pitch!=null||fx.room!==0||fx.eq.some(g=>g!==0);
// Hover is temporary. Keep committed settings independent of the rack
// so leaving the canvas, changing pages and bypass all restore exactly.
let audition=null;
function preview(key,patch){
 if(canHear&&!player.isMuted&&!v.help&&!v.guide.pin&&!v.ignoreHover&&!touch&&mouse.inside)
  audition={key,patch};
}
function setFx(update){
 if(!canHear)return;
 if(!v.insert?.connected)v.insert=player.audition(RepriseAudio.create);
 if(!v.insert){v.analytics?.action('error:playback',v);return;}
 const settings={...fx,bypass:false,...update};
 v.preview=null;v.insert.rack.apply(settings);
 Object.assign(fx,settings);
 v.dirty=true;
}
function resetFx(){
 v.soundHint=null;
 if(v.insert?.connected)setFx(RepriseAudio.fresh());
 else v.fx=RepriseAudio.fresh();
}
function enableSound(){
 const track=player?.currentTrack||player?.analysisTrack;
 const key=v.id==='demo'?player.repriseTrack:Object.keys(window.PutsTracks||{}).find(k=>window.PutsTracks[k]===track);
 if(player?.isMuted&&canHear)player.unmute();
 else if(!canHear&&v.url&&key)player.selectExample(key,at);
}
function stopMonitor(){
 v.speaker=v.speakerHover=v.monitor=v.hoverLane=v.pendingStereo=v.stereoPoint=null;
 v.insert?.rack.monitor(null);
}
function listen(mode){
 if(!canHear){
  if(v.url){
   v.pendingStereo={mode,url:v.url,until:now+8000};
   enableSound();
  }
  return;
 }
 choose(3);
 if(player.isMuted)player.unmute();
 v.monitor=mode;
}
function page(id){
 v.qualityDetail=false;
 audition=v.hoverBand=null;
 stopMonitor();v.guide.pin=null;v.guide.keyboard=false;
 if(fx.pitch!=null||fx.band)setFx({pitch:null,band:null,bypass:fx.bypass});
 v.zoom=v.zoomMove=null;v.probe=v.band=null;
 v.page=id;v.caption=v.reveal=null;v.focus=-1;v.drag=null;v.dirty=true;
 if(v.doc)v.doc.since=at;
}
function choose(scene){
 const doc=v.doc??={scene,since:at,axisUntil:0};
 if(scene!==3)stopMonitor();
 if(scene!==0)releaseProbe();
 if(scene!==doc.scene){
  doc.outgoingFocus=v.band??doc.focus;
  doc.outgoing=doc.scene;doc.changed=performance.now();v.animateUntil=doc.changed+480;
  doc.scene=scene;doc.subject=null;
 }
 doc.since=at;v.focus=-1;v.dirty=true;
}
function activateTab(id,scene){
 if(scene!=null){
  if(v.page!=='anatomy')page('anatomy');
  choose(scene);
 }else{
  page(id);
  if(id==='intro')v.introStart=now;
 }
}
// x(f) is shared by the relief, its ticks, the summary and the example.
const easeScale=t=>t*t*(3-2*t);
const axisGoal=[{octaves:1,linear:0},{octaves:0,linear:1},{octaves:9/4,linear:0}][v.axis];
const move=v.axisMove,phase=move&&!a.reducedMotion?clamp((now-move.start)/720):1;
const blend=easeScale(phase);
const axisMap=v.axisMap=phase===1?axisGoal:{
 octaves:move.from.octaves*(1-blend)+axisGoal.octaves*blend,
 linear:move.from.linear*(1-blend)+axisGoal.linear*blend
};
if(phase===1)v.axisMove=null;
const projectHz=hz=>axisMap.octaves*log2(hz/32)/9+axisMap.linear*(hz-32)/16352;
const spanOf=b=>clamp((projectHz(b.hi)-projectHz(b.lo))*2.65,.29,.74);
const span=v.zoom?spanOf(v.zoom):1;
const origin=v.zoom?clamp((projectHz(v.zoom.lo)+projectHz(v.zoom.hi)-span)/2,0,1-span):0;
const travel=v.zoomMove&&!a.reducedMotion?easeScale(clamp((now-v.zoomMove.at)/420)):1;
const lens=v.lens=travel===1?{span,start:origin}:{
 span:v.zoomMove.from.span*(1-travel)+span*travel,
 start:v.zoomMove.from.start*(1-travel)+origin*travel
};
const viewAxis={octaves:axisMap.octaves/lens.span,linear:axisMap.linear/lens.span,offset:lens.start/lens.span};
const localHz=hz=>(projectHz(hz)-lens.start)/lens.span;
function magnify(b){
 if(!v.zoom&&!b)return;
 v.zoomMove={at:now,from:lens};v.zoom=b;
 v.animateUntil=max(v.animateUntil||0,now+460);v.dirty=true;
 v.analytics?.action('zoom',v);
}
function changeAxis(id,teach=true){
 if(v.zoom){
  const region=v.band;releaseProbe();v.band=region;
 }
 choose(0);
 if(v.axis!==id){
  v.axisMove={start:performance.now(),from:axisMap,old:v.axis};
  if(!a.reducedMotion)v.animateUntil=max(v.animateUntil||0,v.axisMove.start+760);
  v.axis=id;
 }
 if(id===2){
  if(v.probe?.hi>512||fx.band?.hi>512)releaseProbe();
  if(regions[v.band??v.doc.focus??0].hi>512)v.band=0;
 }
 v.doc.axisUntil=teach?at+9:0;
}
function octaveExample(x,y,w){
 // A magnified excerpt. The markers are reference pitches, not detected notes.
 const start=x+w*.27,end=x+w*.926;
 const middle=start+(end-start)*(projectHz(220)-projectHz(110))/(projectHz(440)-projectHz(110));
 const ink=v.axis===1?blue:mint;
 text('Três Lás',x,y,12,ice,'left',w*.205);
 const half=min(16*scale,w*.054);
 for(const [u,n] of [[start,110],[middle,220],[end,440]]){
  text(n+(n===440?' Hz':''),u,y,12.5,u===middle?copper:ice,'center',n===440?w*.145:2*half,mono);
 }
 for(const [lo,hi,delta] of [[start,middle,110],[middle,end,220]]){
  const gap=hi-lo-2*half-(hi===end?half*.55:0);
  const cx=lo+half+gap/2;
  const room=min(gap,scale*(v.axis===1?34:23));
  line(lo+half,y,cx-room/2,y,dim);
  line(cx+room/2,y,lo+half+gap,y,dim);
  if(phase>.45)text(v.axis===1?'+'+delta:'×2',cx,y,11.5,ink,'center',room-2,mono);
 }
 const dh=max(14,18*scale);
 action('scaleExample',x,y-max(dh,26)/2,w,max(dh,26),()=>changeAxis(v.axis===1?0:1));
}
function bandSelect(i){
 if(v.zoom){releaseProbe();return;}
 choose(0);v.band=i;v.probe=null;v.doc.axisUntil=0;
 if(fx.band)setFx({band:null,bypass:fx.bypass});
 magnify(regions[i]);v.ignoreHover=true;
}
function strip(items,x,y,w,selected,fn,id,ht=max(28,32*scale)){
 const step=w/items.length;
 for(let i=0;i<items.length;i++){
  const px=x+step*i,active=Array.isArray(selected)?selected[i]:i===selected;
  const hover=mouse.inside&&mx>=px&&mx<=px+step&&abs(my-y)<16*scale;
  text(items[i],px+step/2,y,12.5,active?copper:hover?ice:steel,'center',step-4,'DM, sans-serif',600);
  line(px+3,y+13*scale,px+step-3,y+13*scale,active?copper:'#24404c',active?2:1);
  action(Array.isArray(id)?id[i]:id+i,px,y-ht/2,step,ht,()=>fn(i));
  Object.assign(actions.at(-1),{label:items[i],active});
 }
}
// Invert the same blended axis used by the shader. Each input range
// contains complete analysis bins, even on the first few bass octaves.
function binAt(u){
 let l=0,r=B;
 while(r-l>1){const mid=(l+r)>>1;if(projectHz(freq(mid))<=u)l=mid;else r=mid;}
 return l;
}
function readPower(row,band){
 let power=0;
 for(let j=band.from;j<band.to;j++)power+=row.bands[j];
 return power;
}
function probeBin(i,locked){
 const [from,to]=binRange(clamp(i,0,v.axis===2?31:B-1));
 if(locked){
  choose(0);v.doc.axisUntil=0;
  if(fx.band)setFx({band:null,bypass:fx.bypass});
 }
 v.probe={from,to,lo:freq(from),hi:freq(to),locked,when:now};
 if(locked){v.band=null;magnify(v.probe);}
 v.dirty=true;
}
function probeAt(x,y,w,h,summary=false){
 const id=summary?'summaryProbe':'probe';
 const front=x+w*.028,span=w*.83;
 const hit=summary?(u,t)=>u>=x&&u<=x+w&&t>=y&&t<=y+h:
  (u,t)=>u>=front&&u<=x+w*.94&&t>=y&&t<=y+h;
 function index(u,t){
  if(u==null)return v.probe?.from??min(30,binAt(.45));
  if(summary)return binAt(clamp((u-x)/w)*(v.lens?.span??1)+(v.lens?.start??0));
  const age=v.gl.pick((u-x)/w,(t-y)/h,viewAxis);
  return binAt(lens.start+lens.span*clamp(((u-x)/w-.028-.212*age)/(.83*(1-.16*age))));
 }

 if(v.hoverBand==null&&!v.zoom&&travel===1&&!overGuide&&!v.help&&!v.guide.pin&&!fx.band&&!v.probe?.locked&&!v.drag&&!touch&&mouse.inside&&hit(mx,my)&&
    mouse.moved&&!v.ignoreHover&&phase===1&&v.doc.outgoing==null){
  probeBin(index(mx,my),false);
 }
 action(id,x,y,w,h,(u,t)=>v.zoom?releaseProbe():probeBin(index(u,t),true),hit);
}
function isolate(){
 if(fx.band){setFx({band:null,bypass:fx.bypass});return;}
 if(!canHear){enableSound();return;}
 if(player.isMuted)player.unmute();
 const b=v.probe||regions[v.band??(v.axis===2?0:v.doc.focus??0)];
 choose(0);v.doc.axisUntil=0;
 if(v.probe)v.probe.locked=true;
 else v.band=regions.indexOf(b);
 setFx({pitch:null,band:{lo:b.lo,hi:b.hi}});
}
function releaseProbe(){
 if(fx.band)setFx({band:null,bypass:fx.bypass});
 magnify(null);v.hoverBand=v.band=null;v.probe=null;v.ignoreHover=true;v.dirty=true;
}

function arrow(x,y,u,t,shade=steel){
 const angle=Math.atan2(t-y,u-x);
 line(x,y,u,t,shade,1.2*scale);
 for(const d of [-.53,.53])line(u,t,u-7*scale*Math.cos(angle+d),t-7*scale*Math.sin(angle+d),shade,1.35*scale);
}
function spectrumPlot(f,x,y,w,h){
 const active=v.doc.scene===0;
 const markers=[];
 if(active){
  v.hoverBand=null;
  const tw=min(90*scale,w*.206),th=min(30*scale,max(16,h*.105),h*.22);
  // A point halfway down each frequency rail, with a short leader to its label.
  for(let i=3;i<7;i++){
   const region=regions[i],u=localHz(Math.sqrt(region.lo*region.hi));
   if(u<0||u>1)continue;
   const age=.46+(axisMap.linear*(i===3?-.12:i===4?.12:0)),px=x+w*(.028+.83*u*(1-.16*age)+.212*age);
   const py=y+h*(.935-.47*age-.12);
   const tx=clamp(px,x+tw*.5,x+w-tw*.5);
   let ty=y+h*.599-max(i%2?h*.31:h*.16,i%2?th*2.2:th);
   if(markers.some(m=>abs(tx-m.tx)<tw&&abs(ty-m.ty)<th+3))ty=y+h*.599-max(h*.46,th*3.35);
   ty=max(y+th/2,ty);
   const hit=(u,t)=>abs(u-tx)<=tw*.5&&abs(t-ty)<=th*.55||Math.hypot(u-px,t-py)<10*scale;
   if(!v.zoom&&travel===1&&phase===1&&!overGuide&&!v.help&&!v.ignoreHover&&!touch&&mouse.inside&&hit(mx,my)){
    v.hoverBand=i;v.probe=null;preview('band'+i,{band:region,pitch:null});
   }
   action('guide'+(i-3),tx-tw/2,ty-th/2,tw,th,()=>bandSelect(i),hit);
   Object.assign(actions.at(-1),{label:region.name,active:v.band===i&&!v.probe});
   markers.push({px,py,tx,ty,tw,th,i});
  }
  probeAt(x,y,w,h);
  const box=guideLayout();
  probeAt(box.x,box.y+box.h*.228,box.w,box.h*.21,true);
 }
 const selected=active?v.hoverBand??v.band??(v.axis===2?0:v.doc.focus):v.doc.outgoingFocus;
 const guide=active&&(v.explained||v.probe)||regions[selected??0];
 const raster=min(p.pixelDensity?.()||1,1190/w,610/h);
 const plate=v.gl.mountains(f,max(2,round(w*raster)),max(2,round(h*raster)),viewAxis,v.floor,guide,v.ranges);
 ctx.drawImage(plate,x,y,w,h);
 const axis=y+h*.949;
 const pos=hz=>x+w*(.028+.83*clamp(localHz(hz)));
 const model=phase<.5?move.old:v.axis;
 const ticks=lens.span<.97?Array.from({length:37},(_,i)=>round(freq(2*i))):model===0?(w<510?[32,128,512,2048,16384]:[32,64,128,256,512,1024,2048,4096,8192,16384]):
  model===1?[32,4000,8000,12000,16384]:[32,64,128,256,512];
 ctx.save();
 ctx.globalAlpha*=.42+.58*abs(2*phase-1);
 let last=-Infinity;
 for(const hz of ticks){
  if(localHz(hz)<0)continue;
  if(localHz(hz)>1.00001)break;
  const active=hz>=guide.lo&&hz<guide.hi;
  const px=pos(hz);
  if(px-last<max(28,32*scale))continue;
  line(px,axis-4,px,axis+1,active?copper:dim);
  text(hz,px,axis+12*scale,11,active?copper:steel,'center');
  last=px;
 }
 ctx.restore();
 const start=pos(guide.lo),stop=pos(guide.hi);
 line(start,axis-2,stop,axis-2,copper,3);
 dot(start,axis-2,2.2,copper);dot(stop,axis-2,2.2,copper);
 if(guide===v.probe){
  const center=pos(Math.sqrt(guide.lo*guide.hi));
  line(center,axis-3,center,axis-h*.47,'#ffc78b72',1.2);
  glowPoint(center,axis-3,copper,2.8*scale);
 }
 for(const {px,py,tx,ty,tw,th,i} of markers){
  const hot=selected===i&&!v.probe,ink=hot?copper:ice;
  line(tx,ty,px,py,hot?copper:'#90cbceaa',1.25*scale);
  dot(px,py,6*scale,paper);dot(px,py,3.2*scale,ink);
  ctx.beginPath();ctx.roundRect(tx-tw/2,ty-th/2,tw,th,th/2);
  ctx.fillStyle=hot?'#49291c':'#091c26ef';ctx.fill();ctx.strokeStyle=hot?copper:'#68989e';ctx.stroke();
  text(regions[i].name,tx,ty,13,ink,'center',tw-9,undefined,600);
 }
 const ax=x+w*.006,ay=y+h*.9;
 arrow(ax,ay,ax,y+h*.49);
 ctx.save();ctx.translate(ax-8*scale,y+h*.70);ctx.rotate(-PI/2);
 text('Amplitude',0,0,11.5,ice,'center',h*.39);ctx.restore();
 arrow(x+w*.88,ay,x+w*.951,y+h*.47);
 text('Tempo',x+w*.95,y+h*.36,12,ice,'center',w*.10,undefined,500,true,'seconds');
 arrow(x+w*.61,y+max(h*1.058,h*.949+26*scale),x+w*.86,y+max(h*1.058,h*.949+26*scale));
 text(tr('Frequência')+' · Hz',x+w*.59,y+max(h*1.058,h*.949+26*scale),11.5,ice,'right',w*.4);
 text('agora',x+w*.98,axis,11,steel,'right',w*.114);
}
// Small cones in the stereo listener diagram.
function cone(cx,cy,r,ink,power){
 const level=clamp(1+db(power)/60);
 const pulse=a.reducedMotion?0:level**2;
 ctx.save();
 const glow=ctx.createRadialGradient(cx,cy,r*.3,cx,cy,r*1.5);
 glow.addColorStop(0,ink+'a5');glow.addColorStop(1,ink+'00');
 if(level>.01)dot(cx,cy,r*(1.2+.3*pulse),glow);
 dot(cx,cy,r,paper);
 for(const size of [1,.79+.09*pulse]){
  ctx.beginPath();ctx.arc(cx,cy,r*size,0,2*PI);
  ctx.strokeStyle=size===1?ink+'9b':ink;ctx.lineWidth=max(1,r*.056);ctx.stroke();
 }
 const fill=ctx.createRadialGradient(cx,cy,r*.1,cx,cy,r*.79);
 fill.addColorStop(0,ink+'15');fill.addColorStop(.72,ink+'65');fill.addColorStop(1,ink+'20');
 dot(cx,cy,r*(.76+.08*pulse),fill);
 dot(cx,cy,r*(.33+.1*pulse),ink);
 dot(cx-r*.075,cy-r*.08,r*.12,ice);
 ctx.restore();
}
// Fade both sides of a switch at once. A single signed interpolation
// would leave the outgoing speaker fully lit for half the transition.
function speakerMotion(id,target){
 const states=v.speakerMotion??={};
 const s=states[id]??={target:0,focus:0,mute:0,fromFocus:0,fromMute:0,start:now};
 if(target!==s.target){
  s.start=now;s.fromFocus=s.focus;s.fromMute=s.mute;s.target=target;
 }
 const duration=240,t=a.reducedMotion?1:clamp((now-s.start)/duration);
 if(t<1)v.animateUntil=max(v.animateUntil||0,s.start+duration+20);
 const u=easeScale(t);
 s.focus=s.fromFocus+(max(0,target)-s.fromFocus)*u;
 s.mute=s.fromMute+(max(0,-target)-s.fromMute)*u;
 s.value=s.focus-s.mute;
 return s;
}
// Keep Help targets available while a touch selection is latched.
function speakerLabel(color,mute){
 return color+round(255*(1-.52*mute)).toString(16).padStart(2,'0');
}
function darkenSignal(x,y,w,h,mute){
 if(!mute)return;
 ctx.save();ctx.globalAlpha*=.53*mute;
 rect(x,y,w,h,'#01050a');ctx.restore();
}
const canHoverSpeaker=!v.help&&!v.guide.pin&&!v.ignoreHover&&!touch&&mouse.inside&&!v.guide.contains(mx,my);
const drivers=['Subwoofer','Banda larga','Tweeter'];
const speakerTips=[
 'O cone grande desloca mais ar para reproduzir os sons mais graves, como o peso do bumbo.',
 'Um falante de banda larga destaca vozes e também reproduz graves e agudos, com limites nos extremos.',
 'O diafragma pequeno e leve vibra rapidamente para reproduzir pratos e consoantes.'
];
// The three drivers share a baffle. Keep their mounts fixed while
// the diaphragms move with the energy in their respective lanes.
function cabinet(cx,top,w,h){
 const x=cx-w/2,edge=w*.045;
 const panel=(x,y,width,height,r,fill,stroke)=>{
  ctx.beginPath();ctx.roundRect(x,y,width,height,r);
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=max(.7,w*.008);ctx.stroke();}
 };
 const bevel=ctx.createLinearGradient(x,top,x+w,top);
 for(const [t,c] of [[0,'#334756'],[.045,'#758792'],[.09,'#344651'],[.88,'#22333f'],[.96,'#3d515e'],[1,'#192934']])bevel.addColorStop(t,c);
 const face=ctx.createLinearGradient(x,top,x+w,top+h);
 face.addColorStop(0,'#273944');face.addColorStop(.46,'#162733');face.addColorStop(1,'#101c26');
 panel(x+edge,top+edge,w,h,edge*2,'#040b12');
 panel(x,top,w,h,edge*2,bevel,'#526674');
 panel(x+edge,top+edge,w-2*edge,h-2*edge,edge*1.15,face,'#07111a');
 for(const u of [x+edge*2.2,x+w-edge*2.2])for(const t of [top+edge*2.2,top+h-edge*2.2]){
  dot(u,t,w*.021,'#070f15');dot(u,t,w*.013,'#61737c');
  line(u-w*.007,t+w*.007,u+w*.007,t-w*.007,paper,max(.6,w*.008));
 }
}
function driver(cx,cy,r,ink,power,focus){
 const pulse=a.reducedMotion?0:clamp(1+db(power)/60)**2;
 const reach=a.reducedMotion?0:.055*focus+.075*pulse;
 ctx.save();ctx.translate(cx,cy);ctx.scale(r,r);
 const ring=(size,shade,weight)=>{
  ctx.beginPath();ctx.arc(0,0,size,0,2*PI);
  ctx.strokeStyle=shade;ctx.lineWidth=weight;ctx.stroke();
 };
 const halo=ctx.createRadialGradient(0,0,.8,0,0,1.28);
 halo.addColorStop(0,ink);halo.addColorStop(1,ink+'00');
 ctx.save();ctx.globalAlpha*=.12+.44*focus+.2*pulse;dot(0,0,1.28,halo);ctx.restore();
 dot(0,0,1.03,'#050b11');ring(1,'#506472',.028);
 ring(.9,ink,.034+.03*focus);
 const rubber=ctx.createLinearGradient(0,-.8,0,.8);
 rubber.addColorStop(0,'#62737f');rubber.addColorStop(.55,'#14212b');rubber.addColorStop(1,'#3b4c59');
 ring(.765,rubber,.123);
 const cone=ctx.createRadialGradient(0,-.15,.16,0,0,.73);
 cone.addColorStop(0,'#070d15');cone.addColorStop(.58,'#192936');cone.addColorStop(.9,'#394d5a');cone.addColorStop(1,'#07111b');
 dot(0,0,.71,cone);
 ring(.67+reach*.38,ink+'88',.023);
 const cap=.29+reach;
 const dome=ctx.createRadialGradient(-cap*.32,-cap*.45,0,0,0,cap);
 dome.addColorStop(0,ice);dome.addColorStop(.52,ink);dome.addColorStop(1,ink+'55');
 dot(0,0,cap+.04,paper);dot(0,0,cap,dome);
 ctx.restore();
}
function rhythmPlot(f,x,y,w,h){
 const lane=h*.275;
 const boxW=min(h*.30,w*.19),cx=x+w-boxW*.56;
 const gap=min(83*scale,w*.165);
 w-=boxW*1.06+gap;
 const floorY=j=>y+h*.32+lane*(2-j);
 const centerY=j=>floorY(j)-lane*[.52,.56,.43][j];
 const labelX=x+w+gap/2;
 cabinet(cx,y+h*.065,boxW,h*.833);
 v.speakerHover=null;
 const start=f.end-5,tx=t=>x+w*(t-start)/5;
 const names=['Graves','Médios','Agudos'],values=['32–250 Hz','250–2048 Hz','2048–16384 Hz'];
 if(v.doc.scene===1)for(let j=2;j>=0;j--){
  const hit=(u,t)=>abs(u-cx)<=boxW/2&&t>=floorY(j)-lane&&t<floorY(j);
  if(canHoverSpeaker&&hit(mx,my))v.speakerHover=j;
  action('speaker'+j,cx-boxW/2,floorY(j)-lane,boxW,lane,u=>{
   if(touch||u==null){
    v.speaker=v.speaker===j?null:j;
    v.speakerHover=null;v.ignoreHover=true;
   }
   if(!canHear||player.isMuted)enableSound();
   v.dirty=true;
  },hit);
  Object.assign(actions.at(-1),{label:drivers[j],active:v.speaker===j});
 }
 const selected=v.speakerHover??v.speaker;
 for(let i=0;i<=5;i++){
  const px=x+w*i/5;
  line(px,y+h*.085,px,y+h*.93,'#35535f66');
  text(i===5?'agora':'−'+(5-i)+' s',px,y+h*.97,11,steel,'center');
 }
 // The three envelopes sum to the same band-limited power as the relief.
 const bands=f.rows.map(r=>{
  let top=0;
  for(let b=48;b<B;b++)top+=r.bands[b];
  return [r.bass,max(0,r.spectral-r.bass-top),top];
 });
 const motion=hues.map((_,j)=>speakerMotion('band'+j,selected==null?0:selected===j?1:-1));
 for(let j=0;j<3;j++){
  const floor=floorY(j),co=hues[j];
  const {focus,mute}=motion[j];
  ctx.save();ctx.globalAlpha*=1-.76*mute;
  line(x,floor,x+w,floor,'#5c889777');
  const points=f.rows.map((r,k)=>[tx(r.end),floor-lane*.72*clamp(1+db(bands[k][j])/72)]);
  const fade=ctx.createLinearGradient(0,floor-lane*.8,0,floor);
  fade.addColorStop(0,co+'77');fade.addColorStop(1,co+'04');
  ctx.beginPath();ctx.moveTo(points[0][0],floor);
  for(const [px,py] of points)ctx.lineTo(px,py);
  ctx.lineTo(x+w,floor);ctx.fillStyle=fade;ctx.fill();
  for(let i=1;i<=5;i++){
   ctx.beginPath();
   for(const [px,py] of points)ctx.lineTo(px,floor+(py-floor)*i/5);
   ctx.strokeStyle=i===5?co:co+'3c';ctx.lineWidth=i===5?1.6*scale:1;ctx.stroke();
  }
  ctx.restore();
  text(names[j],x+5*scale,floor-lane*.866,12,co,'left',w*.34,headingFont,600);
  text(values[j],x+w-4*scale,floor-lane*.866,11,co,'right');
  const cy=centerY(j),r=boxW*[.389,.294,.206][j];
  const power=bands.slice(-4).reduce((sum,row)=>sum+row[j],0)/min(4,bands.length);
  ctx.save();
  driver(cx,cy,r,co,power*(1-mute),focus);
  if(mute){
   ctx.save();ctx.globalAlpha*=.82*mute;
   dot(cx,cy,r*1.05,'#02070d');ctx.restore();
  }
  ctx.globalAlpha*=1-.84*mute;
  const tip=cx-r-3*scale,origin=x+w+gap*.11;
  dot(origin,cy,2*scale,co);
  arrow(origin,cy,tip,cy,co);
  if(focus>0){
   ctx.globalAlpha*=focus;
   arrow(origin,cy,tip,cy,ice);
  }
  ctx.restore();
  text(drivers[j],labelX,cy-11*scale,11,speakerLabel(selected===j?ice:co,mute),'center',gap*.91,undefined,600,true,'drivers');
 }
 for(const time of f.attacks){
  const px=tx(time);line(px,y+h*.083,px,y+h*.92,'#ffe2b35a');
  dot(px,y+h*.92,max(1.5,2.4*scale),copper);
 }
 const last=f.attacks.at(-1),age=f.end-last;
 if(!a.reducedMotion&&age<.23){
  ctx.save();ctx.globalAlpha*=1-age/.23;
  line(tx(last),y+h*.08,tx(last),y+h*.92,ice,2*scale);
  ctx.restore();
 }
 for(let j=0;j<3;j++)darkenSignal(x,floorY(j)-lane,w,lane,motion[j].mute);
}
const blue='#9dc7ff';
function path(points,shade,weight=1,fill){
 ctx.beginPath();
 for(const [x,y] of points)ctx.lineTo(x,y);
 ctx.strokeStyle=shade;ctx.lineWidth=weight;ctx.stroke();
 if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
}
function bracket(x,x2,y,label,co,dy=12){
 line(x,y,x2,y,co);line(x,y-3,x,y+3,co);line(x2,y-3,x2,y+3,co);
 text(label,(x+x2)/2,y+dy*scale,11,co,'center',max(40,x2-x+8),mono);
}
// Front view of the listener. Sample the most recent stereo blocks and
// apply the same channel combinations that feed the listening controls.
function listener(f,cx,cy,size,mode,motion){
 const recent=f.rows.slice(-5);
 let l=0,r=0,cross=0;
 for(const row of recent){l+=row.ll;r+=row.rr;cross+=row.lr;}
 const count=max(1,recent.length);
 if(mode==='mono'||mode==='side')l=r=max(0,(l+r+(mode==='mono'?2:-2)*cross)/4);
 ctx.save();ctx.translate(cx,cy);ctx.scale(size/200,size/200);
 const stroke=(ink,width=1.6)=>{ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();};
 const fill=ctx.createLinearGradient(-32,0,32,0);
 fill.addColorStop(0,'#224d4d');fill.addColorStop(.5,'#142932');fill.addColorStop(1,'#263f57');
 for(const dir of [-1,1]){
  ctx.save();ctx.scale(dir,1);
  const {focus,mute}=motion[dir<0?'left':'right'];
  const power=(dir<0?l:r)/count*(1-mute);
  const ink=mode==='side'?copper:mode==='mono'?ice:dir<0?mint:blue;
  const level=clamp(1+db(power)/58);
  if(focus>0){
   const glow=ctx.createRadialGradient(29,0,0,29,0,38);
   glow.addColorStop(0,ink+'65');glow.addColorStop(1,ink+'00');
   ctx.save();ctx.globalAlpha*=focus;
   dot(29,0,38,glow);ctx.restore();
  }
  ctx.globalAlpha*=1-.86*mute;
  ctx.beginPath();ctx.ellipse(29,0,6,11,0,0,2*PI);ctx.fillStyle=ink+'47';ctx.fill();stroke(ink,2);
  ctx.save();
  const zoom=a.reducedMotion?1:1+.1*focus-.1*mute;
  ctx.translate(80.5,0);ctx.scale(zoom,zoom);ctx.translate(-80.5,0);
  ctx.beginPath();ctx.roundRect(64,-33,33,64,5);ctx.fillStyle='#0c1a26';ctx.fill();stroke(focus>.1?ink:ink+'ab',1.6+focus);
  cone(80.5,10,12.8,ink,power);
  cone(80.5,-17,6.5,ink,power);
  ctx.restore();
  ctx.save();ctx.globalAlpha*=1-mute;
  for(let i=0;i<3;i++){
   const wave=a.reducedMotion?0:focus*(.5+.5*Math.cos(2*PI*(now/720-i/3)));
   const reach=8+i*6+(a.reducedMotion?0:level*3)+wave*3;
   ctx.beginPath();ctx.arc(65,0,reach,PI-.72,PI+.72);
   ctx.save();ctx.globalAlpha*=clamp(.12+level*(.9-i*.13)+focus*.22)*(1-wave*.5);
   stroke(ink,2.2);ctx.restore();
  }
  ctx.restore();ctx.restore();
 }
 ctx.beginPath();ctx.moveTo(-29,-11);
 ctx.bezierCurveTo(-29,-52,29,-52,29,-11);
 ctx.bezierCurveTo(29,13,20,33,0,37);ctx.bezierCurveTo(-20,33,-29,13,-29,-11);
 ctx.fillStyle=fill;ctx.fill();stroke('#9ec6cd');
 // The same fade as the loudspeakers lights the nearest cheek and
 // shades the opposite eye. Keep a soft falloff across the nose.
 const {left,right}=motion;
 const shadow=ctx.createLinearGradient(-22,0,22,0);
 shadow.addColorStop(0,'rgba(1,6,13,'+.83*left.mute+')');
 shadow.addColorStop(.5,'rgba(1,6,13,'+.33*max(left.mute,right.mute)+')');
 shadow.addColorStop(1,'rgba(1,6,13,'+.83*right.mute+')');
 for(const dir of [-1,1]){
  const focus=dir<0?left.focus:right.focus;
  if(!focus)continue;
  const ink=dir<0?mint:blue;
  const light=ctx.createRadialGradient(dir*31,-4,0,dir*31,-4,42);
  light.addColorStop(0,ink+'cc');light.addColorStop(.55,ink+'51');light.addColorStop(1,ink+'00');
  ctx.save();ctx.globalAlpha*=focus;
  ctx.fillStyle=light;ctx.fill();stroke(light,2.4);ctx.restore();
 }
 stroke(shadow,2);
 ctx.save();ctx.clip();
 for(const dir of [-1,1]){
  ctx.beginPath();ctx.moveTo(6*dir,-3);ctx.quadraticCurveTo(13*dir,2,19*dir,-4);stroke(ice,1.9);
 }
 ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(-3,10);ctx.lineTo(2,10);stroke(steel);
 ctx.beginPath();ctx.moveTo(-7,19);ctx.quadraticCurveTo(0,23,7,19);stroke(ice);
 rect(-30,-42,60,82,shadow);
 ctx.restore();ctx.restore();
}
function spatialPlot(f,x,y,w,h){
 if(v.doc.scene===3)v.readout=f.mix.stereo?tr('Soma mono')+' '+pct(f.side==null?null:1-f.side)+' · '+tr('Diferença')+' '+pct(f.side):tr('Mono  ·  1 canal');
 const stereo=f.mix.stereo,active=stereo&&v.doc.scene===3,armed=v.hoverLane||mouse.moved;
 if(v.spatialEnd!==f.rows.at(-1)){
  v.spatialEnd=f.rows.at(-1);
  if(stereo)v.spatial=RepriseProfile.stereoSpectrum(f,v.spatial??undefined);
  v.spatialBars=v.groups;
  v.stereoBins=v.groups.map(({from,to})=>{
   const power=[0,0,0,0];
   for(let i=from;i<to;i++){
    if(stereo)for(let k=0;k<4;k++)power[k]+=v.spatial[k*B+i];
    else power[3]+=f.mix.bands[i];
   }
   return power;
  });
 }
 const lanes=['left','side','right','mono'];
 const ww=w*(tall?.475:.38),top=y+h*(tall?.265:.115),bottom=y+h*(h<255?.777:.835),span=bottom-top;
 const labelY=top-min(19*scale,h*.05);
 const size=tall?min(w*.64,h*.403):min(w*.21,h*.89);
 const cx=x+w*.5,cyHead=y+h*(tall?.085:.389);
 if(active)v.hoverLane=null;
 let probe=null;
 for(let j=0;active&&j<2;j++){
  const u=j?x+w-ww:x;
  const pick=t=>clamp(Math.floor((bottom-t)/span*B),0,B-1);
  const zones=[[0,.39],[.39,.61],[.61,1],[.63,1]];
  for(let k=0;k<3+j;k++){
   const [a,b]=zones[k],mode=lanes[k];
   const x0=u+a*ww,y0=k===3?2*labelY-top:top,bh=k===3?top-y0:span;
   const hit=(px,py)=>px>=x0&&px<u+b*ww&&py>=y0&&py<y0+bh;
   if(armed&&!overGuide&&!touch&&mouse.inside&&!v.ignoreHover&&!v.help&&!mouse.pressed&&hit(mx,my)){
    v.hoverLane=mode;v.stereoPoint=null;
    if(j&&k!==3)probe={index:pick(my),channel:k};
   }
   action('lane'+j+k,x0,y0,(b-a)*ww,bh,(px,py)=>{
    v.stereoPoint=j&&k!==3?{index:py==null?v.stereoPoint?.index??28:pick(py),channel:k}:null;
    if(!canHear&&!v.url)return;
    if(touch||px==null){
     if(v.monitor===mode){v.stereoPoint=null;listen(null);}
     else listen(mode);
    }else if(!canHear||player.isMuted)listen(null);
   },hit);
   Object.assign(actions.at(-1),{label:['Esquerda','Diferença','Direita','Mono'][k],active:v.monitor===mode});
  }
 }
 if(active)for(const mode of ['left','right']){
  const side=mode==='left'?-1:1;
  const u=cx+side*size*.4025,bw=min(size*.35,max(36*ratio,size*.223)),bh=max(32*ratio,size*.37);
  const hit=(px,py)=>abs(px-u)<=bw/2&&abs(py-cyHead)<=bh/2;
  if(canHoverSpeaker&&hit(mx,my)){v.hoverLane=mode;v.stereoPoint=null;}
  action(side<0?'speakerLeft':'speakerRight',u-bw/2,cyHead-bh/2,bw,bh,px=>{
   if(touch||px==null)listen(v.monitor===mode?null:mode);
   else if(!canHear||player.isMuted)enableSound();
  },hit);
  Object.assign(actions.at(-1),{label:side<0?'Esquerda':'Direita',active:v.monitor===mode});
 }
 const selected=active&&(v.hoverLane||v.monitor);
 const solo=selected==='left'||selected==='right';
 const motion={};
 for(const side of ['left','right'])motion[side]=speakerMotion(side,!solo?0:selected===side?1:-1);
 listener(f,cx,cyHead,size,selected,motion);
 const monoView=!stereo||selected==='mono';
 const level=p=>clamp((db(p)+66)/66);
 const cursor=probe||v.stereoPoint;
 for(let j=0;j<2;j++){
  const u=j?x+w-ww:x,mid=u+ww*.5,radius=ww*.488;
  text(j?'FFT · '+(stereo?'250 ms':'5 s'):'Intensidade',u,labelY,14,ice,'left',ww*.6,undefined,600,true,j?'fft':'rms');
  if(j&&stereo)text('▶ Mono',u+ww,labelY,13,monoView?copper:ice,'right',ww*.365);
  else text(j?'Hz':'5 s',u+ww,labelY,12,steel,'right',ww*.32,mono);
  rect(u,top,ww,span,'#07131e99');
  for(let i=0;i<=5;i++)line(u,top+i*span/5,u+ww,top+i*span/5,'#32536199');
  const grad=(dir,c)=>{
   const g=ctx.createLinearGradient(mid,0,mid+dir*radius,0);
   g.addColorStop(0,c+'26');g.addColorStop(1,c+'c4');return g;
  };
  const fills=monoView?[grad(-1,ice),grad(1,ice)]:[grad(-1,mint),grad(1,blue)];
  const series=j?v.stereoBins:f.rows;
  const py=i=>j?bottom-span*(v.groups[i].from+v.groups[i].to)/(2*B):bottom-span*(f.end-series[i].end)/5;
  for(let k=0;k<2;k++){
   const sign=k?1:-1,color=monoView?ice:k?blue:mint;
   ctx.save();ctx.globalAlpha*=monoView?1:selected==='side'?.34:1-.79*motion[k?'right':'left'].mute;
   ctx.fillStyle=fills[k];ctx.beginPath();
   for(let i=0;i<series.length;i++){
    const a=series[i],power=j?a[monoView?3:k*2]:monoView?(a.ll+a.rr+2*a.lr)*.25:k?a.rr:a.ll;
    const length=sign*level(power)*radius;
    if(j){
     const b=v.groups[i],bh=span*(b.to-b.from)/B;
     rect(mid,py(i)-bh*.431,length,bh*.862,fills[k]);
     if(length)rect(mid+length,py(i)-bh*.431,-sign*1.4*scale,bh*.862,color);
    }else ctx.lineTo(mid+length,py(i));
   }
   if(!j){
    ctx.strokeStyle=color;ctx.lineWidth=1.5*scale;ctx.stroke();
    ctx.lineTo(mid,bottom);ctx.lineTo(mid,py(0));ctx.closePath();ctx.fill();
   }
   ctx.restore();
  }
  if(!monoView){
   darkenSignal(u,top,ww/2,span,motion.left.mute);
   darkenSignal(mid,top,ww/2,span,motion.right.mute);
   // Position measures signed balance. The fine inner contour measures
   // power lost in mono, including equal levels with opposite phase.
   ctx.save();ctx.globalAlpha*=1-.8*max(motion.left.mute,motion.right.mute);
   line(mid,top,mid,bottom,'#c1edff66');
   ctx.beginPath();
   for(let i=0;i<series.length;i++){
    const a=series[i],l=j?a[0]:a.ll,r=j?a[2]:a.rr,total=max(l+r,1e-12);
    const side=j?a[1]:(l+r-2*a.lr)/4;
    const px=mid+(r-l)/total*radius*.29,t=py(i);
    const delta=Math.sqrt(clamp(2*side/total))*radius*(selected==='side'?.29:.125);
    if(delta>.1){
     const bh=j?span*(v.groups[i].to-v.groups[i].from)/B:span*a.seconds/5;
     rect(px-delta,t-(j?bh*.5:0),2*delta,bh,copper+'66');
    }
    ctx.lineTo(px,t);
   }
   ctx.strokeStyle='#07131e';ctx.lineWidth=3.2*scale;ctx.stroke();
   ctx.strokeStyle=copper;ctx.lineWidth=1.45*scale;ctx.stroke();ctx.restore();
  }
  for(const edge of [0,1]){
   const label=j?(edge?'32 Hz':'16 kHz'):(edge?'agora':'−5 s');
   const t=edge?bottom-10*scale:top+10*scale;
   rect(u,t-10*scale,min(56*scale,ww*.34),20*scale,'#07131ec9');
   text(label,u+3*scale,t,10,steel,'left',min(50*scale,ww*.31),mono);
  }
  const axis=bottom+min(h*.038,17*scale);
  if(j&&cursor){
   const i=v.groups.findIndex(b=>cursor.index>=b.from&&cursor.index<b.to);
   if(i>=0){
    const b=v.groups[i],read=num(db(series[i][cursor.channel]),1,6)+' dBFS';
    rect(u,bottom-span*b.to/B,ww,span*(b.to-b.from)/B,'#ffffff27');
    v.readout=round(freq(b.from))+'–'+round(freq(b.to))+' Hz · '+read;
    text(v.readout,mid,axis,12,ice,'center',ww,mono);
    continue;
   }
  }
  if(monoView)text('Mono',mid,axis,13,ice,'center',ww,undefined,600);
  else{
   text('E',u,axis,13,mint,'left',ww*.2,mono,600);
   text('Diferença',mid,axis,12,copper,'center',ww*.59,undefined,600);
   text('D',u+ww,axis,13,blue,'right',ww*.2,mono,600);
  }
 }
 const p=f.side;
 if(!stereo){text('Mono  ·  1 canal',cx,y+h*.946,15,ice,'center');return;}
 const cy=y+h*(h<255?.921:.946);
 const playerReady=canHear&&!player.isMuted;
 if(!canHear&&!v.url){
  text('Mono '+pct(p==null?null:1-p),x,cy,13,mint);
  text('Captura  ·  sem retorno',x+w*.5,cy,12,steel,'center',w*.37);
 }else if(active){
  const bw=min(91*scale,w*.219),gap=5*scale;
  button('listenStereo',playerReady?(changed()&&!fx.bypass?'Original':'Estéreo'):'▶ Estéreo',x,cy,bw,()=>listen(null),!selected&&playerReady);
  button('listenMono',playerReady?'Mono':'▶ Mono',x+bw+gap,cy,bw,()=>listen('mono'),selected==='mono');
 }
 const kept='Mono '+pct(p==null?null:1-p);
 if((canHear||v.url)&&w>480*scale){
  text(kept+'   '+num(f.monoDb,1,6,true)+' dB',x+w*.595,cy,12,mint,'center',w*.325);
  text(tr('Diferença')+' '+pct(p),x+w,cy,13,copper,'right',w*.235);
 }else if(canHear||v.url){
  text('M '+pct(p==null?null:1-p),x+w*.736,cy,12,mint,'right',w*.235);
  text('Diff '+pct(p),x+w,cy,12,copper,'right',w*.23,undefined,500,true,'side');
 }else text('Diff '+pct(p),x+w,cy,12,copper,'right',w*.24);
}
// Display hysteresis only. The shared rhythm detector remains the sole
// source of BPM, phase and confidence. Count only fresh audio observations.
function trackTempo(lock,r,time,quiet){
 const dt=clamp(time-(lock.time??time),0,.2);lock.time=time;
 const ok=!quiet&&r?.sampleCount>=90&&r.confidence>.4&&r.bpm>0;
 const value=ok?round(r.bpm*10)/10:null;
 lock.live=value;
 if(value==null||lock.fixed!=null&&abs(value-lock.fixed)<.65){
  lock.candidate=null;lock.dwell=0;return;
 }
 if(lock.candidate==null||abs(value-lock.candidate)>1.25){
  lock.candidate=value;lock.dwell=0;
 }
 lock.dwell+=dt*(.5+.5*r.confidence);
 lock.candidate+=(value-lock.candidate)*min(1,dt*3);
 if(lock.dwell>=(lock.fixed==null?.48:2.15)){
  lock.fixed=value;
  lock.first??=time;lock.candidate=null;lock.dwell=0;
 }
}
const pulse=v.tempoLock??={};
trackTempo(pulse,a.rhythm,a.analysisTime??at,v.doc?.frame?.quiet);
function tempo(){
 const r=a.rhythm;
 return {bpm:pulse.fixed,phase:pulse.fixed&&pulse.live&&Number.isFinite(r?.beatPhase)?r.beatPhase:null};
}
function offerExample(x,y,w,id='playExample'){
 if((canHear||v.url)&&(!canHear||player.isMuted)){
  const title=!canHear?'▶ Tocar exemplo':'▶ Ativar som';
  button(id,!canHear&&w<92*scale?'▶ Tocar':title,x,y,w,enableSound,true);
  actions.at(-1).label=title;
 }
}
// Record the wrap of the same phase that drives the dial. Keep each beat
// at its original time even when the tempo estimate changes later.
function observeBeatTrace(time){
 if(thumb||!Number.isFinite(time)||a.pausedRedraw)return;
 let trace=v.beatTrace;
 if(!trace||time<trace.playhead-.04||time-trace.playhead>.6){
  trace=v.beatTrace={beats:[],phase:null,playhead:time};
 }
 const {phase}=tempo();
 if(phase!=null&&(trace.phase==null?phase<.12:phase<trace.phase)){
  const period=60/a.rhythm.bpm;
  const beat=time-phase*period;
  if(beat>=0&&beat-(trace.beats.at(-1)??-Infinity)>period*.55)trace.beats.push(beat);
 }
 trace.phase=phase;trace.playhead=time;
 while(trace.beats[0]<time-5)trace.beats.shift();
}
observeBeatTrace(at);
function tempoHistory(f,x,y,w,h){
 const end=q.duration?at:f.end,tx=t=>x+w*(1-(end-t)/5);
 const top=y+h*.126,base=y+h*.89,height=base-top;
 const legend=top-min(h*.075,22*scale);
 text('Espectrograma',x,legend,12,mint,'left',w*.35,undefined,600,true,'spectrogram');
 text('Batidas',x+w,legend,12,ice,'right',w*.41,undefined,600,true,'tempo');
 const rows=f.rows,n=rows.length,ny=B/2;
 // Two adjacent eighth-octave bins per pixel, low to high from bottom to top.
 // Build a small time-frequency texture once per analysis hop.
 const image=v.tempoImage??=document.createElement('canvas');
 if(v.tempoRow!==rows.at(-1)){
  v.tempoRow=rows.at(-1);
  if(image.width<n||image.height!==ny){image.width=max(320,n);image.height=ny;v.tempoPixels=null;}
  const g=image.getContext('2d'),pixels=v.tempoPixels??=g.createImageData(image.width,ny);
  const cache=v.tempoColors??=new WeakMap();
  const dst=new Uint32Array(pixels.data.buffer);
  for(let i=0;i<n;i++){
   const row=rows[i];
   let column=cache.get(row);
   if(!column){
    column=new Uint32Array(ny);
    const rgba=new Uint8ClampedArray(column.buffer);
    for(let j=0;j<ny;j++){
     const level=clamp((db(row.bands[j*2]+row.bands[j*2+1])+78)/64);
     const k=(ny-1-j)*4;
     rgba[k]=36+90*level;rgba[k+1]=142+105*level;rgba[k+2]=211-24*level;
     rgba[k+3]=round(198*level*level);
    }
    cache.set(row,column);
   }
   for(let j=0;j<ny;j++)dst[j*image.width+i]=column[j];
  }
  g.putImageData(pixels,0,0,0,0,n,ny);
 }
 ctx.save();ctx.beginPath();ctx.rect(x,top,w,height);ctx.clip();
 rect(x,top,w,height,'#06111a99');
 const start=tx(rows[0].start);
 ctx.drawImage(image,0,0,n,ny,start,top,tx(f.end)-start,height);
 if(end>f.end)rect(tx(f.end),top,x+w-tx(f.end),height,'#7495a21a');
 for(const beat of v.beatTrace?.beats||[]){
  const px=tx(beat);
  line(px,top,px,base,'#e5f9edbb',max(1,1.35*scale));
 }
 for(let i=0;i<3;i++){
  const t=top+height*(2-i)/3;
  if(i<2)line(x,t,x+w,t,'#809fad46');
  rect(x,t,min(w*.235,90*scale),min(height*.15,21*scale),'#06111ace');
  text(regions[i].name,x+5*scale,t+min(height*.075,10.5*scale),tall?max(12,10.5/scale):11.5,hues[i],'left',min(w*.20,80*scale));
 }
 ctx.restore();
 line(x,base,x+w,base,dim);
 for(let i=Math.ceil((end-5)*10);i<=end*10;i++){
  const px=tx(i/10),major=i%10===0;
  line(px,base,px,base+(major?.032:.014)*h,major?mint:steel,major?1.5:1);
  if(major&&px>x+18*scale&&px<x+w-18*scale&&i>=0)text(clock(i/10),px,base+h*.071,tall?max(12,10.5/scale):11,mint,'center',w*.17,mono);
 }
 dot(x+w,base,3*scale,ice);
}
function tempoPlot(f,x,y,w,h){

 const {bpm,phase}=tempo();
 if(v.doc.scene===4){
  v.pulseState=bpm?'measured':'waiting';
  v.readout=bpm?num(bpm,1,5)+' BPM':tr('Analisando…');
  if(pulse.candidate&&bpm)v.readout+=' → '+number(pulse.live);
 }
 const cx=x+w*(tall?.228:.183),cy=y+h*(tall?.18:.301);
 const radius=tall?min(w*.214,h*.165):min(w*.16,h*.261);
 const col=tall?x+w*.536:x,span=tall?w*.464:w*.366;
 const idle=(canHear||v.url)&&(!canHear||player.isMuted);
 const entering=bpm&&!a.reducedMotion?easeScale(clamp((pulse.time-pulse.first)/.52)):1;
 // The shared phase wraps at each beat. A periodic envelope has no jump at zero.
 const beat=phase==null||a.reducedMotion?0:((1+Math.cos(2*PI*phase))*.5)**3;
 const R=radius*(.82+.18*entering)*(1+.047*beat);
 ctx.save();
 ctx.globalAlpha*=bpm?.36+.64*entering:.52;
 if(beat>.01){
  ctx.beginPath();ctx.arc(cx,cy,R*.958,0,2*PI);
  ctx.strokeStyle='rgba(113,229,203,'+(.13*beat)+')';ctx.lineWidth=radius*.075;ctx.stroke();
 }
 for(let i=0;i<60;i++){
  const angle=PI*2*(i/60-.25),co=Math.cos(angle),si=Math.sin(angle);
  const len=i%5===0?.108:.045;
  line(cx+co*R*(1-len),cy+si*R*(1-len),cx+co*R,cy+si*R,phase!=null&&i/60<=phase?mint:dim,2*scale);
 }
 if(phase!=null){
  const theta=PI*2*(phase-.25);
  dot(cx+Math.cos(theta)*R,cy+Math.sin(theta)*R,4.5*scale,copper);
 }
 ctx.restore();
 if(!bpm){
  text('Analisando…',cx,cy,min(21,radius*.24/scale),mint,'center',radius*1.57,undefined,600,true,'tempo');
 }else{
  // Apply a confirmed candidate in place. Both baselines stay fixed.
  text(number(bpm),cx,cy+radius*.035,radius*.48/scale,ice,'center',radius*1.55,mono,600,true,'tempo');
  text('BPM',cx,cy-radius*.48,min(19,radius*.165/scale),mint,'center',radius*1.28,undefined,600,true,'tempo');
  if(pulse.candidate){
   text(number(pulse.live),cx,cy+radius*.525,radius*.18/scale,copper,'center',radius*.84,mono,600,true,'tempo');
   const candidate=v.guide.targets.at(-1);
   if(candidate?.id==='tempo')candidate.progress=clamp(pulse.dwell/2.15);
  }
 }
 const dir=bpm&&pulse.live&&a.rhythm?.trendReady?a.rhythm.direction:'unknown';
 const [glyph,label,ink]=({accelerating:['↗','Acelerando',mint],decelerating:['↘','Desacelerando',copper],
  steady:['→','Estável',ice]})[dir]||['·','Tendência incerta',steel];
 const trend=glyph+'  '+tr(label);
 const ty=y+h*(tall?.065:.649);
 if(idle&&v.doc.scene===4)offerExample(col,ty,span);
 else text(trend,col+span*.5,ty,tall?14:16,ink,'center',span,undefined,600,true,'trend');
 if(v.doc.scene===4){v.tempoDirection=dir;v.readout+=' · '+tr(label);}
 const items=[[num(bpm?bpm/60:null,2,4),'batidas/s'],[num(bpm?60000/bpm:null,0,4),'ms / batida']];
 for(let j=0;j<2;j++){
  const py=y+h*(tall?.178+j*.104:.787+j*.138);
  line(col,py-h*(tall?.052:.067),col+span,py-h*(tall?.052:.067),dim);
  text(items[j][0],col,py,tall?21:short?21:26,ice,'left',span*.475,mono,500,true,'tempo');
  text(items[j][1],col+span,py,13,steel,'right',span*.505,undefined,500,true,'tempo');
 }
 if(tall)tempoHistory(f,x,y+h*.373,w,h*.627);
 else tempoHistory(f,x+w*.42,y,w*.58,h);
}
function currentFrame(){
 const doc=v.doc??={scene:0,since:at,axisUntil:0};
 const t=RepriseProfile.observedTime(q,at);
 if(doc.time!=null&&(t<doc.time-.001||t-doc.time>.8)){
  doc.since=at;doc.frame=doc.measurement=doc.subject=doc.outgoing=null;doc.changed=0;
 }
 doc.time=t;
 if(doc.frame&&t>=doc.frame.end&&t-doc.frame.end<RepriseProfile.H/q.rate)return doc.frame;
 doc.frame=RepriseProfile.anatomy(q,t);
 return doc.frame;
}
function guideLayout(){
 const x=tall?left:right-width*.333,y=tall?sky+viewH*.545:sky+viewH*.037;
 return {x,y,w:right-x,h:sky+viewH-y};
}
function guide(f,scene){
 const doc=v.doc;
 if(!doc.subject||doc.subject.scene!==scene||f.end-doc.subject.end>5||doc.subject.quiet!==f.quiet){
  doc.subject={scene,end:f.end,quiet:f.quiet};
  doc.focus=scene===0&&f.shares?strongest(f.shares):null;
 }
 if(scene>2)return;
 const {x,y,w,h}=guideLayout();
 const listenX=shortSummary?right-min(86*scale,width*.18)-min(96,w*.47)-6*scale:x+w*.47,listenY=shortSummary?header:y;
 const listenW=shortSummary?min(96,w*.47):w*.394;
 const atY=t=>y+h*t;
 text(clock(f.start,true)+' – '+clock(f.end,true),x,y,11.5,steel,'left',w*.456,mono);
 if(scene!==0||h>260)line(x,atY(.069),right,atY(.069),'#47697599');
 function pair(name,value){
  v.readout=tr(name)+' · '+value;
  text(name,x,atY(.16),tall?16:20,ice,'left',w*(v.probe&&!v.explained?.405:.65),headingFont,600);
  text(value,right,atY(.16),v.probe?16:tall?19:23,copper,'right',w*(v.probe?.43:.34),mono);
 }
 if(scene===0){
  const i=v.hoverBand??v.band??(v.axis===2?0:doc.focus??0);
  const region=v.explained||v.probe||regions[i];
  if(v.probe&&!v.explained){
   const measured=v.probe.db=db(readPower(f.mix,region));
   const label=round(region.lo)+'–'+round(region.hi)+' Hz';
   pair(label,num(measured,1,5)+' dBFS');
   v.readout=label+' · '+num(measured,1,5)+' dBFS';
  }else{
   const label=tr(region.name)+'  ·  '+region.lo+'–'+region.hi+' Hz';
   const active=regions.indexOf(region);
   const share=pct(active<=2?f.shares?.[active]:f.portions?.[active-3]);
   pair(label,share);
  }
  if(canHear||v.url){
   const play=!canHear||player.isMuted;
   const listenLabel=play?(!canHear?'▶ Tocar exemplo':'▶ Ativar som'):fx.band?'Ouvir tudo':'Isolar banda';
   button(play?'playExample':'isolate',listenLabel,listenX,listenY,listenW,play?enableSound:isolate,!!fx.band||play);
  }
  const px=n=>x+w*clamp(localHz(n));
  const base=atY(.425);
  for(let b=0;b<B;b++){
   const [from,to]=binRange(b);let power=0;
   for(let j=from;j<to;j++)power+=f.mix.bands[j];
   const length=clamp((db(power)+v.floor)/(v.floor-6))*h*.18;
   if(b!==from)continue;
   const u=px(freq(from)),bw=px(freq(to))-u;
   if(bw>0)rect(u,base-length,bw*.79,length,freq(from)<region.hi&&freq(to)>region.lo?copper:'#497a84');
  }
  line(px(region.lo),base+2,px(region.hi),base+2,copper,2.5);
  if(lens.span<.99&&h>195){
   const edge=pos=>{
    let l=32,r=16384;
    for(let n=0;n<16;n++){const m=(l+r)/2;if(projectHz(m)<pos)l=m;else r=m;}
    return round((l+r)/2);
   };
   text(edge(lens.start),x,base+10*scale,10,ice);
   text(edge(lens.start+lens.span)+' Hz',right,base+10*scale,10,ice,'right');
  }
  strip(axes,x,atY(.55),w,v.axis,changeAxis,'axis');
  octaveExample(x,atY(tall?.731:.739),w);
  strip(['Detalhe  −78 dB','Contraste  −48 dB'],x,atY(tall?.88:.9),w,v.floor===78?0:1,id=>{choose(0);v.floor=id?48:78;},'floor');
 }else if(scene===1){
  offerExample(listenX,listenY,listenW);
  const i=f.shares?strongest(f.shares):-1;
  v.readout=i<0?tr('Sem sinal'):tr('Energia por faixa')+' · '+tr(regions[i].name)+' '+pct(f.shares[i]);
  text('Energia por faixa',x,atY(.163),tall?16:20,ice,'left',w*.8,headingFont,600);
  energyPie(f,x,atY(.244),w,h*.72,5,i);
 }
}
// Keep the loudest sample and integrate power before computing any ratios.
// Reduce long windows once per measurement, never once per rendered frame.
function envelopes(f,w,energy=false){
 const stride=max(1,Math.ceil(f.rows.length/max(1,round(w/(scale*(energy?4:2))))));
 const cached=v.envelopes;
 if(cached?.f===f&&cached.stride===stride&&cached.energy===energy)return cached.out;
 const out=[];
 for(let i=0;i<f.rows.length;i+=stride){
  const end=min(i+stride,f.rows.length);
  let power=0,peak=0,dt=0,bass=0,top=0,total=0;
  for(let j=i;j<end;j++){
   const r=f.rows[j];
   power+=r.power*r.seconds;dt+=r.seconds;peak=max(peak,r.peak);
   if(energy){
    bass+=r.bass*r.seconds;total+=r.spectral*r.seconds;
    for(let b=48;b<B;b++)top+=r.bands[b]*r.seconds;
   }
  }
  out.push({time:(f.rows[i].start+f.rows[end-1].end)/2,power:power/dt,peak,bass,top,total,dt});
 }
 v.envelopes={f,stride,energy,out};
 return out;
}
function energyPie(f,x,y,w,h,seconds,focus){
 const shares=f.shares,leader=shares?strongest(shares):-1;
 const cx=x+w*.214,cy=y+h*.347,r=min(w*.182,h*.34);
 let angle=-PI/2;
 for(let i=0;i<3;i++){
  const c=hues[i],end=angle+(shares?.[i]??0)*PI*2;
  if(end>angle||!shares&&i===0){
   ctx.beginPath();ctx.arc(cx,cy,r*.848,angle,shares?end:angle+PI*2);
   ctx.strokeStyle=shares?c:dim;ctx.lineWidth=r*(focus===i?.307:.237);ctx.stroke();
  }
  angle=end;
  const ty=cy+(i-1)*min(h*.209,44*scale);
  dot(x+w*.464,ty,3.7*scale,c);
  text(regions[i].name,x+w*.50,ty,14,c,'left',w*.255,undefined,600);
  text(pct(shares?.[i]),x+w,ty,15,ice,'right',w*.245,mono,600);
 }
 text(leader<0?'Sem sinal':regions[leader].name,cx,cy-r*.19,13,leader<0?steel:hues[leader],'center',r*1.21,undefined,600,false);
 if(shares)text(pct(shares[leader]),cx,cy+r*.189,17,ice,'center',r*1.25,mono,600,false);
 const data=envelopes(f,w,true),bottom=y+h,ht=h*.224;
 rect(x,bottom-ht,w,ht,'#142733');
 let u=x+w*max(0,1-f.seconds/seconds);
 for(let i=0;i<data.length;i++){
  const a=data[i],next=i+1<data.length?x+w*(1-((f.end-a.time)+(f.end-data[i+1].time))*.5/seconds):x+w;
  if(shares&&a.total>1e-10*a.dt){
   const low=ht*a.bass/a.total,high=ht*a.top/a.total;
   rect(u,bottom-ht,next-u+.3,ht,blue);
   rect(u,bottom-low,next-u+.3,low,mint);
   rect(u,bottom-ht,next-u+.3,high,copper);
  }
  u=next;
 }
}
function attackDiagram(f,x,y,w,h){
 const times=f.attacks.slice(-8);
 const span=max(.25,(times.at(-1)-times[0])||1);
 const px=t=>x+w*.04+w*.92*(t-times[0])/span;
 // Pack the two alternating rows independently. Preserve the interval
 // endpoints even when a pair of attacks is closer than a number's width.
 const labels=[];
 for(let parity=0;parity<2;parity++){
  const row=times.map((_,i)=>i).filter(i=>i>0&&i%2===parity);
  const gap=min(w/max(1,row.length),max(24,30*scale));
  let prev=x-gap/2;
  for(const i of row){
   const mid=(px(times[i])+px(times[i-1]))/2;
   labels[i]=max(mid,prev+gap);prev=labels[i];
  }
  let next=x+w+gap/2;
  for(const i of row.reverse()){labels[i]=min(next-gap,labels[i]);next=labels[i];}
 }
 line(x,y+h*.62,x+w,y+h*.62,dim);
 for(let i=0;i<times.length;i++){
  const u=px(times[i]);
  line(u,y+.18*h,u,y+.62*h,copper,2*scale);
  dot(u,y+h*.62,3*scale,copper);
  if(i){
   const prev=px(times[i-1]);
   const by=y+h*(i%2?.37:.81),ty=by+(i%2?-13:12)*scale;
   bracket(prev,u,by,'',mint);
   if(abs(labels[i]-(prev+u)/2)>2)line((prev+u)/2,by,labels[i],(by+ty)/2,dim);
   text(num((times[i]-times[i-1])*1000,0,3),labels[i],ty,11,mint,'center',min(w/4,32*scale),mono);
  }
 }
 text('ms',x,y,11,steel);
 if(f.attacks.length>times.length)text('Últimos 8 ataques',x+w,y,11,steel,'right');
}
function anatomy(f){
 const doc=v.doc;
 const hint=regions[v.guide.box?.band];
 v.explained=doc.scene===0&&!v.probe?.locked&&!fx.band&&hint&&(v.axis!==2||hint.hi<=512)?hint:null;
 if(v.probe&&!v.probe.locked&&(!mouse.inside||mouse.moved))v.probe=null;
 const scene=doc.scene;
 const k=a.reducedMotion||doc.outgoing==null?1:clamp((now-doc.changed)/340);
 const plot=(i,alpha)=>{
  if(alpha<=0)return;
  ctx.save();ctx.globalAlpha*=alpha;
  const pad=0;
  // Leave a full line between axis labels and the preview button, even
  // with the global player and both decks expanded on a short phone.
  const plotBottom=tall&&i===0?min(viewH*.49,viewH*.545-16-9*scale):viewH*.49;
  const h=(i>=3?viewH:tall?plotBottom:viewH*.96)*(i===0?.91:1)-pad;
  ({0:spectrumPlot,1:rhythmPlot,3:spatialPlot,4:tempoPlot})[i](f,left,sky+pad,i>=3?width:cols,h);
  ctx.restore();
 };
 // Extinguish the old axes before drawing an incompatible scale. The
 // destination owns hit testing from the first frame, including fast taps.
 const incoming=1-(1-clamp((k-.32)/.68))**2;
 if(k<.32){
  const marks=v.guide.targets.length,controls=actions.length;
  plot(doc.outgoing,1-k/.32);
  v.guide.targets.length=marks;actions.length=controls;
 }else if(k===1)doc.outgoing=null;
 ctx.save();ctx.globalAlpha*=incoming;
 plot(scene,1);guide(f,scene);ctx.restore();
 sceneNote(f,scene);
}
// Read the measured relationship, never infer an instrument or a production technique.
function stereoReading(f){
 if(v.traceFrame!==f){
  v.traceFrame=f;v.trace=RepriseProfile.stereoTrace(f);
 }
 return v.trace;
}
function stereoStory(f,index){
 const {kind,points}=stereoReading(f);
 const special={
  mono:['Um só canal','É preciso um par estéreo para comparar esquerda e direita.'],
  quiet:['Sinal muito fraco','O silêncio não revela como os canais se relacionam.'],
  left:['Som só à esquerda','Ao tirar a média com o canal mudo, a amplitude cai pela metade.'],
  right:['Som só à direita','Ao tirar a média com o canal mudo, a amplitude cai pela metade.'],
  opposite:['Quase tudo se cancela','Os sinais têm sentidos opostos. Em mono, sobra muito pouco som.'],
  cancel:['Os canais se anulam em parte','A soma em mono perde mais da metade da potência. Algum detalhe pode sumir.'],
  same:['Canais quase idênticos','O traço central quase some. A média preserva praticamente todo o som.']
 };
 if(special[kind])return special[kind];
 if(index===10){
  if(f.correlation==null)return ['Correlação indefinida','A comparação exige sinal nos dois canais.'];
  if(points.some(p=>p.correlation!=null&&p.correlation<-.1))
   return ['A correlação caiu abaixo de zero','Nesse instante, a soma enfraquece o sinal. Ouça se algum detalhe se perde em mono.'];
  if(f.correlation>.9)return ['As formas se acompanham','Ondas parecidas podem ter volumes diferentes nos dois lados.'];
  if(f.correlation<.15)return ['Pouca coincidência','As ondas variam de formas diferentes. Confira o que resta em mono.'];
  return ['Movimento em comum','Quanto mais as ondas coincidem, mais elas se reforçam na soma.'];
 }
 if(index===12)return f.side<.03?
  ['Quase tudo passa para mono','Mesmo com pouca perda de potência, a posição lateral desaparece.']:
  ['O que fica em mono','A média reúne os dois canais. Ondas com sinais opostos podem se cancelar.'];
 if(kind==='moving')return index===11?
  ['A potência troca de lado','A diferença pode ficar igual quando um som sai de um lado e vai para o outro.']:
  ['O destaque troca de lado','Ora a esquerda tem mais potência, ora a direita. Isso pode soar como movimento.'];
 if(kind==='variable')return index===11?
  ['O que muda ao ouvir em mono','Nos picos em cobre, uma fração maior da potência se perde em mono.']:
  ['A diferença entre canais varia','Reflexos de uma sala ou sons em posições distintas podem criar essa variação.'];
 if(kind==='close')return ['Os canais estão próximos','A diferença tem pouca energia. Quase toda a potência passa para mono.'];
 if(kind==='leanLeft'||kind==='leanRight')return [kind==='leanLeft'?'Mais energia à esquerda':'Mais energia à direita','Só a diferença de volume já pode deslocar o som para um lado.'];
 return ['O que separa os canais',index===11?'Em mono, a parte em cobre se perde. Isso pode mudar o equilíbrio de vozes e reverberação.':'Vozes em lados diferentes ou reflexos de uma sala podem aparecer em cobre.'];
}
function metricStory(f,i,all){
 if(f.quiet)return ['Silêncio neste trecho','Sem sinal suficiente para interpretar a medida.'];
 if(i>=10)return stereoStory(f,i);
 const ref=all&&!all.quiet&&all.seconds>=f.seconds+1?all:null;
 if(i===0){
  const d=ref?f.rmsDb-ref.rmsDb:0;
  return [d>2?'Mais energia que a média':d< -2?'Menos energia que a média':'O corpo do som',
    'O RMS acompanha a energia média. Um pico breve pode passar quase despercebido aqui.'];
 }
 if(i===1)return f.peakDb>=-.5?['Perto do teto digital','Há pouca margem para aumentar o ganho sem ultrapassar o limite.']:
  ['O instante mais forte','O pico mostra a margem até o teto digital. Um único estalo pode defini-lo.'];
 if(i===2)return ['Quanto o pico se destaca','Quanto maior a distância até o RMS, mais o pico sobressai ao nível médio.'];
 if(i<8&&f.centroid==null)return ['Fora da faixa medida','Não há energia suficiente entre 32 e 16.384 Hz.'];
 if(i===3)return ['O centro de gravidade do som','Mais agudos ou menos graves puxam o centro para cima. O som pode parecer mais brilhante.'];
 if(i===4)return ['Onde se acumulam 85%','A curva soma a potência dos graves aos agudos. Acima da marca ainda pode haver brilho.'];
 if(i<8){
  const n=i-5;
  return [['O peso da base','O corpo das notas','O brilho dos ataques'][n],
   ['Bumbo e baixo podem ocupar a mesma região e encobrir um ao outro.',
    'Voz e instrumentos dividem essa região. Um pode dificultar a escuta do outro.',
    'Pratos e consoantes podem se destacar aqui, mesmo com pouca potência.'][n]];
 }
 if(i===8)return !f.attacks.length?['Sem ataques detectados','Um som sustentado pode ter muita energia sem novas entradas.']:
  ['Quantas entradas cabem em um segundo','Uma virada de bateria pode criar mais ataques sem acelerar a música.'];
 if(f.median==null)return ['Ainda sem intervalo','Dois ataques formam o primeiro intervalo.'];
 return ['O espaço entre ataques','A mediana mostra a distância típica. Várias notas podem caber em uma batida.'];
}
function teachingScale(scene){
 if(v.help||v.explained||v.probe?.locked||fx.band)return false;
 // Compare in the same time domain as changeAxis, including the exact paused frame.
 return scene===0&&at+9>=v.doc.axisUntil&&at<v.doc.axisUntil;
}
function chapterStory(f,scene){
 if(v.help)return ['Toque nas palavras sublinhadas','Os controles agora mostram explicações. Feche a ajuda com × ou Esc para voltar a explorar.'];
 if(teachingScale(scene))return [
  ['Por que a escala é logarítmica?', 'De 110 a 220 Hz e de 220 a 440 Hz, o Lá sobe uma oitava. A régua dá o mesmo espaço a cada dobra da frequência.'],
  ['Por que os graves se apertam?', 'Na escala linear, somar 220 Hz ocupa o dobro do espaço de somar 110 Hz. Nos dois saltos, o Lá sobe uma oitava.'],
  ['Uma lupa nos graves', 'Aqui cabem quatro oitavas, de 32 a 512 Hz. Os graves ganham espaço. O som acima de 512 Hz continua tocando fora do gráfico.']
 ][v.axis];
 if(f.quiet)return ['Silêncio neste trecho','As leituras voltam quando houver sinal.'];
 if(scene===0&&!v.explained&&v.hoverBand==null){
  if(fx.band)return ['O que sobrou no filtro?','As bordas do filtro são graduais. O gráfico continua medindo a entrada.'];
  if(v.zoom)return [v.band!=null?regions[v.band].name:'Onde está esse som?','Clique novamente ou fora do gráfico para voltar.'];
  if(v.probe||!v.url&&!canHear)return ['Onde está esse som?','Cada crista é um instante. Escolha um ponto e compare o nível com as barras vizinhas.'];
  if(!canHear&&v.url)return ['Prévia sem som','Toque em ▶ Tocar exemplo. Escolha Voz ou Bumbo e use Isolar banda para ouvir a diferença.'];
  if(at-v.doc.since<5&&v.band==null)return ['Qual som ocupa essa faixa?',touch?'Aponte para uma região ou clique para aproximar.':'Aponte para Bumbo ou Voz para ouvir a faixa. Clique para aproximar.'];
 }
 if(scene===0){
  const i=v.explained?regions.indexOf(v.explained):v.hoverBand??v.band??(v.axis===2?0:v.doc.focus??0);
  return i<3?metricStory(f,i+5):[
   ['O peso do bumbo','O baixo também pode acender essa região. Observe se a energia pulsa ou se sustenta.'],
   ['O corpo da caixa','Um golpe pode deixar um pulso curto aqui e uma cauda de ruído nos agudos.'],
   ['Presença da voz','Essa região ajuda a distinguir as palavras. Guitarras também podem ocupá-la.'],
   ['Brilho e textura','Pratos e sons de “s” podem deixar rastros curtos nessa região.']
  ][i-3];
 }
 if(scene===1){
  const id=v.speakerHover??v.speaker;
  const hint=!canHear&&!v.url?'Só análise':!canHear||player.isMuted?'Ative o som':'Ouvindo';
  return id==null?['Qual alto-falante toca cada faixa?','O sub reforça os graves profundos e o tweeter, os agudos. Um falante comum de banda larga cobre boa parte dos três, com menos força nos extremos.']:[tr(hint)+'  ·  '+tr(regions[id].name)+'  ·  '+tr(drivers[id]),speakerTips[id]];
 }
 if(scene===3){
  if(!f.mix.stereo)return stereoStory(f);
  const mode=v.hoverLane||v.monitor;
  if(mode){
   const hint=!canHear&&!v.url?'Só análise':!canHear||player.isMuted?'Ative o som':'Ouvindo';
   const [name,why]={
    left:['esquerda','Só o lado esquerdo toca. O direito fica em silêncio.'],
    right:['direita','Só o lado direito toca. O esquerdo fica em silêncio.'],
    side:['diferença','Você ouve metade da diferença nos dois lados. O que é igual nos dois canais desaparece.'],
    mono:['mono','Na soma mono, os dois lados tocam o mesmo sinal.']
   }[mode];
   return [tr(hint)+'  ·  '+tr(name),why];
  }
  if(canHear&&!player.isMuted&&changed()&&!fx.bypass)return ['Original  ·  efeitos suspensos','Compare os canais sem efeitos. Eles voltam quando você sair de Estéreo.'];
  return ['Estéreo tem dois canais','Os canais ocupam lados opostos. No centro, ouça o que muda entre eles.'];
 }
 return tempo().bpm?['Pulso da música','Cada linha vertical marca uma batida. Quanto mais próximas as linhas, mais rápido o pulso.']:
  ['À procura do pulso','O andamento depende de uma repetição estável. Um ataque isolado não basta.'];
}
function caption(lines,key,x,y,w,h,compact=false){
 // Keep a changing reading legible. A candidate must persist before replacing it.
 const id=lines[0],s0=v.caption,frozen=player?.visualPaused;
 if(!s0||s0.key!==key||at<s0.at-.05||at-s0.at>.85||id!==s0.id&&(frozen||id==='Silêncio neste trecho')){
  v.caption={key,id,lines,born:now};
 }else if(s0.id!==id){
  if(s0.pending!==id){s0.pending=id;s0.since=now;}
  if(now-s0.since>440&&now-s0.born>2100)v.caption={key,id,lines,born:now};
 }else s0.pending=null;
 const state=v.caption;state.at=at;
 const t=a.reducedMotion?1:clamp((now-state.born)/480);
 if(t<1)v.animateUntil=max(v.animateUntil||0,state.born+520);
 const ease=1-(1-t)**3;
 const [title,why]=state.lines.map(tr);
 ctx.save();
 ctx.globalAlpha*=1-(1-t)**2;
 ctx.translate(0,(1-ease)*6*scale);
 const titleSize=min(compact?16:18,max(12,h*.29/scale));
 const px=max(10.5,min((compact?13:14)*scale,h*.226));
 const font=language==='hi'||rtl?'system-ui, sans-serif':'DM, sans-serif';
 const cache=state.wrap;
 let layout=cache;
 if(!cache||cache.w!==w||cache.h!==h||cache.why!==why){
  let size=px,rows;
  do{
   ctx.font='500 '+size+'px '+font;
   rows=ui.lines(ctx,why,w);
   if(rows.length<=2||size<=10)break;
   size-=.5;
  }while(true);
  layout=state.wrap={w,h,why,rows,size};
 }
 const {rows,size}=layout;
 const lineH=size*1.25,top=y+max(6,h*.17);
 const align=rtl?'right':'left',anchor=rtl?x+w:x;
 text(title,anchor,top,titleSize,ice,align,w,headingFont,600);
 const start=top+max(12,min(h*.39,(titleSize*scale+size)*.61));
 for(let i=0;i<rows.length;i++)text(rows[i],anchor,start+lineH*i,size/scale,'#b4cdd4',align,w,font);
 ctx.restore();
}
function glowPoint(x,y,co,r){
 const light=ctx.createRadialGradient(x,y,0,x,y,r*4);
 light.addColorStop(0,co+'77');light.addColorStop(1,co+'00');
 dot(x,y,r*4,light);dot(x,y,r,co);dot(x,y,r*.43,ice);
}
function sceneNote(f,scene){
 const h=noteH,y=sky+viewH+4*scale;
 const target=scene===0&&v.probe?null:scene===0?[5,6,7][v.band??(v.axis===2?0:v.doc.focus??0)]:scene===1?5+(v.speakerHover??v.speaker??(f.shares?strongest(f.shares):0)):scene===3?11:scene===4?9:null;
 const key=v.help?'help':scene===0&&v.hoverBand!=null?'hover'+v.hoverBand:scene===0&&v.zoom?'zoom'+v.band:scene===0&&v.explained?'hint'+regions.indexOf(v.explained):
  scene===4?'scene4/'+v.pulseState:scene===1?'driver'+(v.speakerHover??v.speaker)+canHear+player?.isMuted:scene===0&&fx.band?'isolate':scene===0&&v.probe?'probe'+v.probe.locked:
  scene===0&&!canHear&&v.url&&!teachingScale(scene)?'preview':teachingScale(scene)?'scale'+v.axis:'scene'+scene+'/'+(scene===3?(v.hoverLane||v.monitor||'stereo')+canHear+player?.isMuted:scene===0?v.band??(v.axis===2?0:v.doc.focus):null);
 const w=tall?0:min(width*.133,126*scale),end=left+w;
 if(w&&teachingScale(scene)){
  // Three ideal tones over equal time spans (one cycle at 110 Hz).
  const mid=y+h*.46;
  for(let j=0;j<3;j++){
   const start=left+w*(j+.02)/3,span=w*.306;
   line(start,mid,start+span,mid,dim);
   const wave=[];
   for(let i=0;i<=64;i++){
    const angle=2*PI*(i/64*2**j-(a.reducedMotion?0:(now%2400)/2400));
    wave.push([start+span*i/64,mid-h*.205*Math.sin(angle)]);
   }
   path(wave,j===1?copper:mint,1.35*scale);
  }
 }else if(w&&scene===3){
  // A horizontal power balance trail, independent of the Side percentage.
  const mid=y+h*.46,cx=left+w/2,limit=w*.375;
  text('E',left,mid,11,mint);text('D',end,mid,11,blue,'right');
  line(cx-limit,mid,cx+limit,mid,dim);
  line(cx,mid-h*.21,cx,mid+h*.21,steel,scale);
  const {points}=stereoReading(f);
  for(let j=points.length-1;j>=0;j--){
   const p=points[j],age=f.end-p.time;
   if(age>.94||p.balance==null)break;
   const u=cx+limit*p.balance;
   if(j===points.length-1)glowPoint(u,mid,copper,4*scale);
   else if(!a.reducedMotion){
    ctx.save();ctx.globalAlpha*=.46*(1-age/.94);
    dot(u,mid,3.1*scale*(1-age/.94),p.balance<0?mint:blue);ctx.restore();
   }
  }
 }else if(w){
  const mid=y+h*.46;
  const points=[];
  for(let i=0;i<f.rows.length;i+=3){
   const r=f.rows[i];
   let power=r.power;
   if(scene===0){
    const j=v.explained?regions.indexOf(v.explained):v.hoverBand??v.band??(v.axis===2?0:v.doc.focus??0);
    power=j>2?r.landmarks?.[j-3]:j===0?r.bass:0;
    if(j===1||j===2){
     let top=0;
     for(let b=48;b<B;b++)top+=r.bands[b];
     power=j===2?top:max(0,r.spectral-r.bass-top);
    }
    if(!v.explained&&v.probe)power=readPower(r,v.probe);
   }
   const value=scene===1||scene===4?clamp(r.flux*2):clamp(1+db(power)/66);
   points.push([end-w*(f.end-r.end)/5,mid-h*.32*value]);
  }
  line(left,mid,end,mid,dim);
  const reflected=points.map(([x,py])=>[x,2*mid-py]);
  const ink=ctx.createLinearGradient(left,0,end,0);
  ink.addColorStop(0,copper+'05');ink.addColorStop(1,copper+'55');
  path(points.concat(reflected.reverse()),copper,scale,ink);
  if(points.length)glowPoint(...points.at(-1),copper,2.7*scale);
 }
 const x=w?end+19*scale:left;
 const compare=teachingScale(scene),canRelease=scene===0&&!!(v.zoom||v.probe?.locked);
 const arrow=compare&&!tall?118*scale:target==null&&!canRelease?0:max(26,26*scale);
 if(v.help){
  helpNote=()=>caption(chapterStory(f,scene),key,x,y,right-x-arrow,h);
  return;
 }
 caption(chapterStory(f,scene),key,x,y,right-x-arrow,h);
 if(compare){
  const label=tall?'⇄':v.axis===1?'⇄  Ver oitavas':'⇄  Ver linear';
  text(label,right-2,y+h*.42,tall?19:13,mint,'right',arrow-4,undefined,600);
  action('compareAxis',left,y,width,h,()=>changeAxis(v.axis===1?0:1));
 }else if(canRelease){
  text('×',right-4,y+h*.42,21,copper,'right');
  action('releaseProbe',right-arrow,y,arrow,h,releaseProbe);
 }else if(target!=null){
  text('↗',right-2,y+h*.42,18,copper,'right');
  action('explain',left,y,width,h,()=>{v.stat=target;page('stats');});
 }
}
// A measured, scrolling trail. Each point integrates about 250 ms, so a
// transient changes the contour without turning the caption into a ticker.
function stereoTrail(f,idx,x,y,w,h,seconds){
 const {points}=stereoReading(f);
 if(!f.mix.stereo||f.quiet){
  text(!f.mix.stereo?'1 canal':'Silêncio',x+w*.5,y+h*.5,17,steel,'center');return;
 }
 const cor=idx===10,retained=idx===12;
 const main=retained?mint:copper;
 const field=cor?'Menor correlação':retained?'Menor retenção':'Maior diferença';
 const leftX=x+33*scale,rightX=x+w-5*scale,span=rightX-leftX;
 const top=y+h*.24,bottom=y+h*.818;
 const yy=n=>bottom-n*(bottom-top),px=time=>rightX-span*(f.end-time)/seconds;
 const val=p=>cor?(1+p.correlation)/2:retained?1-p.side:p.side;
 const nowVal=cor?f.correlation:retained&&f.side!=null?1-f.side:f.side;
 let extreme=null;
 for(const p of points){
  if((cor?p.correlation:p.side)==null)continue;
  if(!extreme||(cor?p.correlation<extreme.correlation:p.side>extreme.side))extreme=p;
 }
 const amount=cor?num(extreme?.correlation,2,5,true):pct(extreme?val(extreme):null);
 text(field,x,y+h*.064,12.5,main,'left',w*.43);
 text(amount,x+w*.49,y+h*.064,13,ice,'left',w*.26,mono);
 text('250 ms',right,y+h*.064,11,steel,'right',w*.36,mono);
 for(let i=0;i<=2;i++){
  const n=i*.5;
  line(leftX,yy(n),rightX,yy(n),i===1?'#456373':'#30505b77');
  text(cor?['−1','0','+1'][i]:['0','50','100%'][i],leftX-6*scale,yy(n),10.5,steel,'right',30*scale,mono);
 }
 for(let i=0;i<5;i++){
  const u=leftX+span*i/5;
  line(u,top,u,bottom,'#46697642');
 }
 text('−'+number(seconds,v.windowMode==='total'?1:0)+' s',leftX,bottom+13*scale,11,steel,'left',w*.25,mono);
 text('agora',rightX,bottom+13*scale,11,steel,'right',w*.25);
 const baseline=cor?.5:0;
 const shade=ctx.createLinearGradient(0,top,0,bottom);
 shade.addColorStop(0,main+'8a');shade.addColorStop(.76,main+'35');shade.addColorStop(1,main+'06');
 const segments=[];let segment=[];
 for(const p of points){
  if((cor?p.correlation:p.side)==null){
   if(segment.length)segments.push(segment);
   segment=[];continue;
  }
  segment.push([px(p.time),yy(clamp(val(p)))]);
 }
 if(segment.length)segments.push(segment);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(const part of segments){
  const last=part.at(-1),first=part[0];
  ctx.beginPath();ctx.moveTo(...first);
  for(let i=1;i<part.length;i++){
   const [x0,y0]=part[i-1],[x1,y1]=part[i],c=(x0+x1)*.5;
   ctx.bezierCurveTo(c,y0,c,y1,x1,y1);
  }
  ctx.strokeStyle=main+'1f';ctx.lineWidth=6*scale;ctx.stroke();
  ctx.strokeStyle=main;ctx.lineWidth=1.5*scale;ctx.stroke();
  ctx.lineTo(last[0],yy(baseline));ctx.lineTo(first[0],yy(baseline));
  ctx.closePath();ctx.fillStyle=shade;ctx.fill();
  if(last[0]>rightX-span*.018)dot(...last,2.1*scale,ice);
 }
 if(extreme){
  const u=px(extreme.time),py=yy(clamp(val(extreme)));
  line(u,top-3*scale,u,bottom,main+'55',scale);
  glowPoint(u,py,main,3.7*scale);
 }
 if(nowVal!=null){
  const mean=yy(clamp(cor?(1+nowVal)/2:nowVal));
  ctx.setLineDash([3*scale,4*scale]);
  line(leftX,mean,rightX,mean,ice+'99');
  ctx.setLineDash([]);
  dot(leftX,mean,2.4*scale,ice);
 }
 ctx.restore();
}
function revealGraph(x,y,w,h,progress){
 if(progress>=1)return;
 const edge=x+w*progress;
 const fade=ctx.createLinearGradient(edge-w*.13,0,edge,0);
 fade.addColorStop(0,'#97ffe600');fade.addColorStop(1,'#97ffe634');
 rect(edge-w*.13,y,w*.13,h,fade);
 line(edge,y,edge,y+h,'#93f7d977',scale);
}
const intervals=['5','30','total'];
function selectWindow(mode){
 v.windowMode=mode;
 v.doc.measurement=v.caption=null;
 v.dirty=true;
}
function measurementControls(){
 const gap=7*scale,step=min(width-2*gap,330*scale)/3.55;
 let u=left;
 for(const [i,mode] of intervals.entries()){
  const w=step*(i===2?1.55:1);
  button(i===2?'windowTotal':'window'+mode,i===2?'Acumulado':mode+' s',u,base,w,()=>selectWindow(mode),v.windowMode===mode);
  u+=w+gap;
 }
 if(right-u>110*scale)text('Entrada original',right,base,12,steel,'right',right-u);
}
function measure(recent){
 const doc=v.doc;
 const limit=v.windowMode==='total'?Infinity:+v.windowMode;
 const end=recent?.end??0,span=min(limit,end);
 const last=doc.measurement;
 // Keep the long-window reductions off the animation clock.
 const interval=span<=5?0:min(.4,.05+span*.001);
 if(span<=0)doc.measurement=null;
 else if(limit===5||recent.start===0)doc.measurement=recent;
 else if(!last||end<last.end||end-last.end>=interval||player?.visualPaused&&end!==last.end)
  doc.measurement=RepriseProfile.anatomy(q,end,limit);
 return {frame:doc.measurement,limit};
}
function statisticsPanel(recent){
 const {frame:f,limit}=measure(recent);
 const accumulated=limit===Infinity;
 const seconds=accumulated?max(.25,f?.seconds||0):limit;
 measurementControls();
 if(q.complete&&!v.summary)v.summary=RepriseProfile.statistics(q.rows);
 if(!q.duration&&(!v.summary||q.end-v.summary.end>=1||q.end<v.summary.end))v.summary=RepriseProfile.anatomy(q,q.end,60);
 const all=v.summary;
 const metrics=[
  ['Nível RMS','rmsDb','dBFS',1],['Pico','peakDb','dBFS',1],['Fator de crista','crest','dB',1],
  ['Centroide','centroid','Hz',0],['Limite de 85%','rolloff85','Hz',0],
  ...regions.slice(0,3).map((r,i)=>[r.name,s=>s.shares?.[i]*100,'%',1]),
  ['Ataques','rate','/s',1],['Intervalo',s=>s.median==null?null:s.median*1000,'ms',0],
  ['Correlação','correlation','',2],['Diferença',s=>s.side==null?null:s.side*100,'%',1],
  ['Soma mono','monoDb','dB',1]
 ];
 const idx=v.stat,small=tall||height/scale<445||viewH<260,span=small?5:metrics.length;
 const start=Math.floor(idx/span)*span;
 const w=tall?width:width*.52;
 const tableTop=sky+viewH*(tall?.569:small?.159:0);
 const row=viewH*(tall?.425:small?.81:.91)/(min(span,metrics.length-start)+1);
 const x1=left+w*.657,x2=left+w;
 const fontSize=tall?max(14,11.5/scale):13;
 if(small){
  const tabH=min(tall?40:32,viewH*(tall?.081:.14));
  strip(['Níveis','Energia','Estéreo'],left,tableTop-tabH*.6,w,start/span,i=>{v.stat=i*span;},'measures',tabH);
 }
 text('Medida',left,tableTop+row*.5,13,steel);
 text(accumulated?(q.duration?'Acumulado':'Histórico'):tr('Últimos')+' '+limit+' s',x1,tableTop+row*.5,13,mint,'right',w*.29);
 text(q.duration?q.complete?'Faixa':'Lendo…':'Até 60 s',x2,tableTop+row*.5,13,ice,'right');
 for(let i=start;i<min(start+span,metrics.length);i++){
  const [title,key,unit,d]=metrics[i],y=tableTop+(i-start+1)*row,cy=y+row/2;
  function val(s){
   const n=s&&(typeof key==='string'?s[key]:key(s));
   return num(n,d,6,key==='correlation')+' '+unit;
  }
  if(idx===i){
   const spanLabel=accumulated?tr(q.duration?'Acumulado':'Histórico'):limit===1?tr('Último segundo'):tr('Últimos')+' '+limit+' s';
   const whole=tr(q.duration?q.complete?'Faixa':'Lendo…':'Até 60 s');
   v.readout=[tr(title),spanLabel,val(f),whole,val(all)].join(' · ');
  }
  if(idx===i){rect(left-4,y,w+8,row,'#372720');rect(left-4,y,2,row,copper);}
  line(left,y,x2,y,'#28434a');
  text(title,left+4,cy,fontSize,idx===i?copper:ice,'left',w*.34);
  text(val(f),x1,cy,fontSize,mint,'right',w*.285);
  text(val(all),x2,cy,fontSize,ice,'right',w*.32);
  action('stat'+i,left,y,w,row,()=>{v.stat=i;});Object.assign(actions.at(-1),{label:title,active:idx===i});
 }
 const x=tall?left:left+width*.575,y=sky+viewH*(tall?.032:.056),dw=right-x;
 const capH=min((tall?70:85)*scale,viewH*(tall?.19:.34));
 const chartBottom=sky+viewH*(tall?.475:1);
 const h=chartBottom-y-capH-8*scale;
 if(v.reveal?.index!==idx){
  v.reveal={index:idx,born:now};
  if(!a.reducedMotion)v.animateUntil=now+740;
 }
 const t=a.reducedMotion?1:clamp((now-v.reveal.born)/700),progress=1-(1-t)**3;

 text(metrics[idx][0],x,y,18,copper,'left',dw*.56,headingFont,600);
 const elapsed=f?.seconds||0;
 const timerW=min(dw*.43,154*scale);
 text('Analisado',right-timerW,y,12,steel,'left',timerW*.49);
 text(num(elapsed,1,5)+' s',right,y,12,mint,'right',timerW*.5,mono);
 if(!accumulated){
  const barY=y+12*scale;
  line(right-timerW,barY,right,barY,'#2d4953',2*scale);
  if(elapsed>0)line(right-timerW,barY,right-timerW+timerW*(limit-elapsed<RepriseProfile.H/q.rate?1:elapsed/limit),barY,mint,2*scale);
 }
 if(!f){
  if(player?.visualPaused||now-v.reveal.born>500)
   text(player?.visualPaused?'Em pausa':'Aguardando áudio',x+dw/2,y+h*.58,16,steel,'center');
  return;
 }
 ctx.save();
 const startY=y+h*.112;
 if(t<1){
  ctx.beginPath();ctx.rect(x-5*scale,startY-6*scale,(dw+10*scale)*progress,h*.92+14*scale);ctx.clip();
 }
 if(idx<=2){
  const px=t=>x+dw*(1-(f.end-t)/seconds),py=p=>y+h*(.83-.61*clamp(1+db(p)/48));
  const data=envelopes(f,dw),base=y+.83*h;
  const rms=[],peaks=[];
  for(const item of data){
   const u=px(item.time);rms.push([u,py(item.power)]);peaks.push([u,py(item.peak**2)]);
  }
  for(const d of [-36,-24,-12,0]){
   const t=py(10**(d/10));
   line(x,t,right,t,'#36525c88');
  }
  for(const [points,c] of [[peaks,copper],[rms,mint]]){
   const fill=ctx.createLinearGradient(0,y+h*.2,0,base);
   fill.addColorStop(0,c+'80');fill.addColorStop(1,c+'04');
   path([[points[0][0],base],...points,[points.at(-1)[0],base]],'transparent',0,fill);
   path(points,c,1.65*scale);
  }
  if(!f.quiet){
   const level=py(f.mix.power),peak=py(f.mix.peak**2);
   ctx.save();ctx.setLineDash([4*scale,5*scale]);
   if(idx!==1)line(x,level,right,level,ice);
   if(idx!==0)line(x,peak,right,peak,copper);
   ctx.restore();
   if(idx!==0){
    const i=data.findIndex(r=>r.peak===f.mix.peak);
    if(i>=0)glowPoint(...peaks[i],copper,3.5*scale);
   }
   if(idx===2)line(x+dw*.925,peak,x+dw*.925,level,ice,2*scale);
  }
  text('RMS '+num(f.rmsDb,1,6),x,y+h*.99,12,mint,'left',dw*.39);
  text(tr('Pico')+' '+num(f.peakDb,1,6)+' dBFS',right,y+h*.99,12,copper,'right',dw*.57);
  if(idx===2)text('+'+num(f.crest,1,4)+' dB',right,y+h*.136,12,ice,'right');
 }else if(idx<=4){
  const hi=idx===3?f.centroid:f.rolloff85;
  const px=n=>x+clamp(log2(n/32)/9)*dw,cy=y+h*.83;
  const curve=[],cumulative=[[x,cy]];let sum=0;
  for(let i=0;i<B;i++){
   const power=f.mix.bands[i];
   curve.push([x+dw*(i+.5)/B,cy-h*.59*clamp(1+db(power)/78)]);
   sum+=power;
   cumulative.push([px(freq(i+1)),cy-h*.63*sum/max(1e-15,f.mix.spectral)]);
  }
  path([[x,cy],...curve,[right,cy]],'transparent',0,blue+'36');
  path(curve,blue,1.7*scale);
  if(idx===4&&hi){
   path(cumulative,mint,1.7*scale);
   const u=px(hi),level=cy-h*.63*.85;
   ctx.save();ctx.setLineDash([3*scale,3*scale]);
   line(x,level,u,level,mint+'bb');ctx.restore();
   glowPoint(u,level,copper,3.3*scale);
  }
  if(hi){
   line(px(hi),y+h*.19,px(hi),cy,copper);
   text(num(hi,0,5)+' Hz',right,y+h*.136,12,ice,'right',dw*.64,mono);
  }
  text('32 Hz',x,y+h*.98,11,steel);text('16 384 Hz',right,y+h*.98,11,steel,'right');
 }else if(idx<=7){
  energyPie(f,x,y+h*.165,dw,h*.81,seconds,idx-5);
 }else if(idx<10)attackDiagram(f,x,y+h*.16,dw,h*.72);
 else stereoTrail(f,idx,x,y+h*.14,dw,h*.875,seconds);
 ctx.restore();
 if(t<1){ctx.save();ctx.beginPath();ctx.rect(x,startY,dw,h*.88);ctx.clip();revealGraph(x,startY,dw,h*.88,progress);ctx.restore();}
 const noteY=chartBottom-capH+7*scale;
 line(x,noteY-5*scale,right,noteY-5*scale,'#345362');
 caption(metricStory(f,idx,all),'stat'+idx,x,noteY,dw,capH,true);
}
const bands=RepriseAudio.centers;
function editSound(patch){
 if(canHear)setFx(patch);
 else if(v.url){Object.assign(fx,patch,{bypass:false});v.dirty=true;}
}
function paragraph(str,x,y,w,px=13,shade=steel,maxLines=2){
 ctx.font='500 '+max(9,px*scale)+'px DM, sans-serif';
 const lines=ui.lines(ctx,tr(str),w);
 for(let i=0;i<min(lines.length,maxLines);i++){
  const row=i===maxLines-1?lines.slice(i).join(' '):lines[i];
  text(row,rtl?x+w:x,y+i*(px+3)*scale,px,shade,rtl?'right':'left',w,undefined,500,false);
 }
}
function soundActions(){
 const bw=min(width*.308,158*scale);
 button('bypass',fx.bypass?'Aplicar de novo':'Ouvir original',left,base,bw,()=>canHear?setFx({bypass:!fx.bypass}):enableSound(),fx.bypass);
 button('reset','Zerar tudo',left+bw+6*scale,base,bw,resetFx);
 if(!canHear&&v.url||player.isMuted&&canHear)offerExample(right-bw,base,bw,'listen');
 else if(!canHear)text('Captura  ·  sem retorno',right,base,12,steel,'right',bw);
 else text(tr('Player')+' · '+number(v.insert?.rack.rate/1000,1)+' kHz',right,base,12,steel,'right',bw);
}
function changeEq(i,gain){
 v.eqIndex=i;
 if(fx.eq[i]===gain)return;
 const eq=fx.eq.slice();eq[i]=gain;editSound({eq});
}
function studio(){
 if(!canHear&&!v.url){
  text('Escuta disponível no player local',W/2,sky+viewH*.4,20,ice,'center',width);
  text('O som capturado fica fora dos alto-falantes.',W/2,sky+viewH*.54,14,steel,'center',width);
  return;
 }
 if(canHear&&!v.insert?.connected)setFx({});
 const rack=v.insert?.rack;
 if(rack&&(!v.meter||now-v.lastMeter>41)){v.meter=rack.measure();v.lastMeter=now;}
 const profiles=[
  ['Neutro',bands.map(()=>0)],
  ['Rock',[4,5,3,1,-1,-2,1,3,4,3]],
  ['Bass',[7,8,6,4,2,0,-1,-1,0,0]],
  ['Pop',[-2,-1,1,2,3,4,4,3,1,0]],
  ['Voz',[-6,-5,-4,-2,1,3,5,4,1,-2]],
  ['Jazz',[3,3,2,1,0,-1,0,2,3,4]]
 ];
 const preset=profiles.findIndex(([,g])=>g.every((n,i)=>fx.eq[i]===n));
 const categories=['Graves','Corpo','Médios','Presença','Brilho'];
 const hints=['Peso do bumbo e do baixo.','Calor da caixa, do piano e das guitarras.','Definição das vozes e dos instrumentos.',
  'Ataque das cordas e clareza das palavras.','Ar dos pratos e das consoantes.'];
 const rooms=['Sem reflexões. A fonte parece mais próxima.','Reflexões curtas por convolução aproximam o som de uma sala pequena.',
  'A convolução espalha reflexões por 1,9 s para dar sensação de espaço.','Reflexões tardias com cauda de 3,1 s simulam a distância de um estádio.'];
 const effects=['Três repetições a cada 260 ms ficam mais fracas e criam distância.',
  'Um filtro atenua os agudos acima de 1,8 kHz. O som fica abafado.',
  'O filtro corta os agudos a partir de 650 Hz, como se a música viesse do outro lado da parede.',
  'Só a faixa de 350 Hz a 3,4 kHz se destaca. A voz soa como numa chamada telefônica.'];
 const hh=viewH,atY=t=>sky+hh*t;
 const shallow=hh<230*scale||hh<205;
 strip(profiles.map(p=>p[0]),left,atY(.025),width,preset,j=>{
  v.eqMove={from:fx.eq.slice(),at:now};v.animateUntil=now+380;
  editSound({eq:profiles[j][1].slice()});v.soundHint=null;
 },'preset');
 // Shared octave columns. Signal levels have their own absolute scale,
 // separate from the +/-12 dB controls, which show the requested gains.
 const x=left+min(30*scale,width*.074),plotW=right-x,step=plotW/bands.length;
 const cx=bands.map((_,i)=>x+(i+.5)*step);
 const sy=atY(.425),h=hh*(tall?.198:.225),mid=sy+h/2,dy=g=>mid-h*g/24;
 const over=mouse.inside&&my>=atY(.137)&&my<=sy+h+24*scale&&mx>=x&&mx<right;
 const index=v.drag?.j??(over?clamp(Math.floor((mx-x)/step),0,bands.length-1):v.eqIndex??5);
 const shade=fx.bypass?steel:copper;
 const move=v.eqMove&&!a.reducedMotion?easeScale(clamp((now-v.eqMove.at)/320)):1;
 const gains=fx.eq.map((g,i)=>move===1?g:g*move+v.eqMove.from[i]*(1-move));
 const chartY=atY(shallow?.166:.14),chartH=hh*(shallow?.133:.154);
 const unitHz=n=>n<1000?String(n):n/1000+'k';
 const activeX=cx[index];
 const data=v.meter&&rack?v.meter:null;
 const bandLevel=(bins,i)=>{
  let power=0;
  for(let k=max(0,i*8-4);k<min(B,i*8+4);k++)power+=bins[k];
  return db(power);
 };
 const signals=data?.map(bins=>bands.map((_,i)=>bandLevel(bins,i)));
 const levels=signals?.map(row=>row[index]);
 const delta=levels&&levels.every(d=>d>-90)?levels[1]-levels[0]:null;
 text('Entrada',left,atY(shallow?.126:.104),12,mint,'left',width*.135);
 text(fx.bypass?'Original':'Saída',left+width*.156,atY(shallow?.126:.104),12,copper,'left',width*.135);
 const selectedHz=bands[index]<1000?bands[index]+' Hz':bands[index]/1000+' kHz';
 text(tr('Diferença')+' · '+selectedHz+'  '+num(delta,1,4,true)+' dB',left+width*.505,atY(shallow?.126:.104),12,ice,'center',width*.39,mono,500,false);
 if(rack)text(tr('Compensação')+' '+num(fx.bypass?0:rack.settings.trimDb,1,4,true)+' dB',right,atY(shallow?.126:.104),11,steel,'right',width*.29);
 rect(x,chartY,plotW,chartH,'#07151ec9');
 rect(activeX-step/2,chartY,step,chartH,'#e5f9ed12');
 for(const g of [0,-36,-72]){
  const py=chartY-chartH*g/72;
  line(x,py,right,py,'#42687960');text(g,x-4*scale,py,10,steel,'right',x-left-4,mono);
 }
 if(signals){
  const curves=signals.map(row=>row.map((d,i)=>[cx[i],chartY+chartH*clamp(-d/72)]));
  // Shade each interval separately so a crossing cannot invert the whole area.
  for(let i=1;i<curves[0].length;i++){
   const [a,b]=curves;
   const higher=a[i][1]>b[i][1];
   path([a[i-1],a[i],b[i],b[i-1]],'transparent',1,higher?'#ffae738f':'#71e5cb82');
  }
  path(curves[0],mint,max(2,2.6*scale));
  path(curves[1],copper,max(1.4,1.65*scale));
  if(delta!=null){
   const ys=curves.map(c=>c[index][1]);
   line(activeX,ys[0],activeX,ys[1],ice,2*scale);
   ys.forEach((py,i)=>dot(activeX,py,3.3*scale,i?copper:mint));
  }
 }else text('Ative o player para ouvir os efeitos',x+plotW/2,chartY+chartH/2,13,steel,'center',plotW);
 if(!shallow)for(let j=0;j<categories.length;j++){
  const u=x+j*step*2;
  text(categories[j],u+step,atY(.342),12.5,j===(index>>1)?copper:ice,'center',step*2-5,undefined,600,true,['bass','mid','mid','voice','brightness'][j]);
 }
 rect(activeX-step/2,sy,step,h,'#ffae7314');
 for(const g of [-12,0,12]){
  line(x,dy(g),right,dy(g),g?'#42687970':'#7ba6aa');
  text(g>0?'+'+g:g,x-4*scale,dy(g),10,steel,'right',x-left-4,mono);
 }
 text('Hz',x-4*scale,atY(shallow?.352:.383),10,steel,'right',x-left-4,mono);
 text('dB',x-4*scale,sy+h+hh*.045,10,steel,'right',x-left-4,mono);
 path(cx.map((u,i)=>[u,dy(gains[i])]),shade,2*scale);
 for(let j=0;j<bands.length;j++){
  const u=cx[j],g=gains[j],color=j===index?copper:ice;
  text(unitHz(bands[j]),u,atY(shallow?.352:.383),11,steel,'center',step-2,mono);
  line(u,sy,u,sy+h,'#9faebb59',1.5*scale);
  const bw=min(step*.38,18*scale);
  rect(u-bw/2,mid,bw,dy(g)-mid,shade+'88');
  dot(u,dy(g),7*scale,paper);dot(u,dy(g),5*scale,color);
  text(num(round(g),0,2,true),u,sy+h+hh*.045,13,color,'center',step-2,mono,600);
  action('eq'+j,u-step/2,sy-4*scale,step,h+8*scale,(_,pos)=>{
   v.eqIndex=j;v.eqMove=null;
   if(pos!=null){v.drag={j,sy,h};dragEq(pos);}
  });
 }
 const hint=v.drag||v.eqIndex!=null||over?hints[index>>1]:'Arraste no gráfico para cortar ou reforçar cada faixa.';
 text(hint,left,atY(tall?.717:.748),13,ice,'left',width,undefined,500,false);
 const keys=['echo','lowpass','muffle','phone'];
 const ry=atY(tall?.776:.823),ey=tall?ry+max(29,hh*.074):ry;
 if(!tall)line(left+width*.458,ry-10*scale,left+width*.458,ry+12*scale,dim,1.4*scale);
 strip(RepriseAudio.rooms.map(r=>r.name),left,ry,tall?width:width*.45,fx.room,j=>{
  editSound({room:j});v.soundHint=rooms[j];
 },'room');
 strip(['Eco','Passa-baixas','Abafado','Telefone'],tall?left:left+width*.466,ey,tall?width:width*.534,keys.map(key=>fx[key]),i=>{
  const key=keys[i];
  editSound({[key]:!fx[key]});v.soundHint=effects[i];
 },keys);
 const hot=mouse.inside?actions.find(o=>o.hit(mx,my)&&(o.id.startsWith('room')||keys.includes(o.id)))?.id:null;
 const detail=hot?.startsWith('room')?rooms[+hot.at(-1)]:hot?effects[keys.indexOf(hot)]:v.soundHint||rooms[fx.room];
 paragraph(fx.bypass?'Original  ·  efeitos suspensos':detail,left,max(ey+21*scale,atY(.923)),width,12.5,'#adcbdf');
 v.readout=[tr(profiles[preset]?.[0]||'Personalizado'),...fx.eq.map((g,j)=>bands[j]+' Hz '+g+' dB'),tr(hint),tr(detail)].join(' · ');
 soundActions();
}
function finishDrag(){
 if(!v.drag)return;
 v.analytics?.action('eq'+v.drag.j,v);
 v.drag=null;
}
function dragEq(pos){
 const {j,sy,h}=v.drag;
 changeEq(j,round(clamp(12-24*(pos-sy)/h,-12,12)));
}
// Both diagrams sonify the point under the cursor. The short idle
// release lets the music return even if the pointer stays on the plot.
let sweepPoint=null;
function qualityPlots(x,w,yy,rate,bits,limit,khz){
 const gap=w*.07,pw=(w-gap)/2,rx=x+pw+gap;
 const compact=yy(1)-yy(0)<190*scale;
 const y=yy(compact?.267:.245),bottom=yy(compact?.626:.693),h=bottom-y;
 const playable=canHear&&player.isPlaying;
 const wave=t=>.5+.43*Math.sin(PI*(3*t-.25));
 // A 1 ms window with samples at n / rate. Quantization is magnified:
 // display a few representative levels, keeping the true count above.
 const perMs=rate/1000,samples=Math.ceil(perMs);
 const steps=bits===32?12:bits===24?10:bits===16?8:bits===12?6:4;
 const point=(id,start,count,label,position)=>{
  action(id,start,y,pw,h,u=>{
   if(canHear&&player.isPaused)player.toggle();
   else if(!canHear||player.isMuted)enableSound();
   if(u==null)v.keySweep={id,index:0};
  });
  Object.assign(actions.at(-1),{label,count});
  if(v.help||v.guide.pin||overGuide)return -1;
  if(v.keySweep?.id===id&&v.focusId===id)return min(count-1,v.keySweep.index);
  if(!mouse.inside||(touch?!mouse.pressed:v.ignoreHover)||!actions.at(-1).hit(mx,my))return -1;
  return clamp(position((mx-start)/pw),0,count-1);
 };
 const sample=point('sweepSamples',x,samples,'Ouvir amostras',u=>round(u*perMs));
 const step=point('sweepLevels',rx,steps,'Ouvir níveis de volume',u=>Math.floor(u*steps));
 const active=sample>=0||step>=0;
 const level=i=>(i+1)/steps;
 const value=sample>=0?wave(sample/perMs):level(step);
 const hz=round(220+220*value);
 if(active&&playable){
  const key=sample>=0?'sample'+rate+'/'+sample:'level'+bits+'/'+step;
  sweepPoint=v.sweep?.key===key&&!mouse.clicked?v.sweep:{key,hz,gain:sample>=0?.07:.12*value,until:now+1100,playing:true};
 }
 const hint=active&&!playable?(touch?'Ative o som':'Clique para ouvir'):'Deslize para ouvir';
 if(canHear||v.url)text(active&&playable?tr('Tom')+' · '+hz+' Hz':(active?'':'↔ ')+tr(hint),x+w/2,yy(.012),12,active?ice:steel,'center',w*.35,undefined,500,false);
 text(tr('Amostragem')+' · '+khz(rate),x,yy(.113),14,mint,'left',pw,undefined,600,true,'rate');
 text(tr('Resolução')+' · '+bits+' bit',rx,yy(.113),14,copper,'left',pw,undefined,600,true,'bits');
 const metaY=yy(compact?.195:.18);
 const time=sample>=0?number(sample*1e6/rate,1)+' µs':'1 ms';
 text(rate>limit&&sample<0?tr('Limite do player')+' '+khz(limit):time,x,metaY,11.5,sample>=0?ice:steel,'left',pw,mono,500,false);
 const levels=bits===32?'Float32':(2**bits).toLocaleString(language)+' '+tr('níveis');
 text(step>=0?round(value*100)+'% · '+levels:levels,rx,metaY,11.5,step>=0?ice:steel,'left',pw,mono,500,false);
 const py=t=>bottom-h*t;
 const mark=(u,t,c)=>{
  line(u,y,u,bottom,c+'99',1.2*scale);
  dot(u,t,9*scale,c+'44');dot(u,t,5*scale,c);dot(u,t,2.5*scale,paper);
 };
 for(let i=0;i<=4;i++)line(x,py(i/4),x+pw,py(i/4),i===2?dim:'#42687950');
 const curve=[];
 for(let i=0;i<=100;i++)curve.push([x+pw*i/100,py(wave(i/100))]);
 path(curve,mint+'90',1.25*scale);
 for(let i=0;i<samples;i++){
  const u=x+pw*i/perMs,t=py(wave(i/perMs));
  line(u,py(.5),u,t,mint+'85',1.3*scale);
  dot(u,t,min(3*scale,pw/perMs*.35),mint);
 }
 if(sample>=0)mark(x+pw*sample/perMs,py(value),mint);
 line(rx,bottom,rx+pw,bottom,'#ffae7360');
 const stairs=[],dx=pw/steps;
 for(let i=0;i<steps;i++){
  const u=rx+dx*i,t=py(level(i));
  line(rx,t,u,t,'#ffae7338');
  rect(u,t,dx,bottom-t,'#ffae731d');
  stairs.push([u,t],[u+dx,t]);
 }
 path(stairs,copper,max(2,2.4*scale));
 if(step>=0){
  const u=rx+step*dx;
  rect(u,y,dx,h,'#ffae7333');
  line(u,py(value),u+dx,py(value),ice,3.5*scale);
  mark(u+dx/2,py(value),copper);
 }
 const captionY=yy(compact?.697:.756);
 paragraph('Cada ponto é uma medição da onda no tempo.',x,captionY,pw,12,steel,2);
 paragraph('Cada degrau amplia o salto entre níveis de volume gravados.',rx,captionY,pw,12,steel,2);
}
function info(){
 if(canHear&&!v.insert?.connected)setFx({});
 const rack=v.insert?.rack;
 if(rack&&v.preparing!==rack){
  v.preparing=rack;v.prepared=false;v.failed=false;
  rack.prepare().then(()=>{if(v.insert?.rack===rack)v.prepared=v.dirty=true;},
   ()=>{if(v.insert?.rack===rack)v.failed=v.dirty=true;});
 }
 const khz=n=>number(n/1000,n%1000?1:0)+' kHz';
 const yy=t=>sky+viewH*t;
 const bw=min(width*.48,203*scale);
 if(!v.qualityDetail){
  const file=!!q?.duration,meta=file&&v.format||{},rows=q?.rows||[];
  const duration=meta.frames&&meta.rate?meta.frames/meta.rate:q?.duration;
  const bitrate=meta.bytes&&duration?round(meta.bytes*8/duration/1000)+' kb/s':'—';
  const size=meta.bytes?number(meta.bytes/1e6,2)+' MB':'—';
  const label=file?meta.format||tr('Sinal da faixa'):tr('Sinal recebido');
  text(name,left,yy(.045),tall?18:23,ice,'left',width*.69,headingFont,600,false);
  text(label,right,yy(.045),16,mint,'right',width*.29,mono,600,false);
  const mid=yy(.267),amp=viewH*.14;
  line(left,mid,right,mid,dim);
  if(rows.length){
   const origin=file?0:rows[0].start,span=file?duration:q.end-origin;
   const count=min(rows.length,max(1,round(width/(2*scale))));
   let shape=v.trackShape;
   if(shape?.last!==rows.at(-1)||shape.count!==count||shape.width!==width||shape.amp!==amp||shape.mid!==mid){
    const peaks=new Float32Array(count),powers=new Float32Array(count);
    let peak=0;
    for(const row of rows){
     const i=clamp(Math.floor((row.start-origin)/span*count),0,count-1);
     peak=max(peak,row.peak);
     peaks[i]=max(peaks[i],row.peak);powers[i]=max(powers[i],row.power);
    }
    const paths=[peaks,powers].map((values,k)=>{
     const path=new Path2D();
     for(let i=0;i<count;i++){
      const u=left+width*(i+.5)/count,h=amp*(k?Math.sqrt(values[i]):values[i])/max(1,peak);
      path.moveTo(u,mid-h);path.lineTo(u,mid+h);
     }
     return path;
    });
    shape=v.trackShape={last:rows.at(-1),count,width,amp,mid,paths,peak};
   }
   const px=left+width*clamp((at-origin)/span);
   ctx.save();ctx.lineWidth=width/count*.78;
   for(const past of [false,true]){
    if(past){ctx.beginPath();ctx.rect(left,mid-amp,px-left,2*amp);ctx.clip();}
    ctx.strokeStyle=past?'#3d988e':'#345367';ctx.stroke(shape.paths[0]);
    ctx.strokeStyle=past?mint:blue;ctx.stroke(shape.paths[1]);
   }
   ctx.restore();
   line(px,mid-amp,px,mid+amp,copper,1.7*scale);dot(px,mid-amp,3*scale,copper);
   text(clock(at,true),left,yy(.46),13,copper,'left',width*.24,mono);
   text(file?clock(duration,true):tr('agora'),right,yy(.46),13,steel,'right',width*.24,mono);
   const peak=shape.peak?num(db(shape.peak**2),1,6)+' dBFS':'—';
   text(tr(file&&q.complete?'Pico da faixa':'Pico')+'  '+peak,W/2,yy(.46),13,ice,'center',width*.5);
  }else text(v.status||'Aguardando áudio',W/2,yy(.23),16,steel,'center',width);
  const fields=[
   [meta.rate?'Amostragem':'Sinal recebido',meta.rate?khz(meta.rate):q?khz(q.rate):'—','rate'],
   ['Resolução',meta.bits?meta.bits+' bit':'—','bits'],
   [file?'Taxa média':'Formato',file?bitrate:'PCM'],
   [file?'Tamanho do arquivo':'Sinal recebido',file?size:rows.length?tr(rows.at(-1).stereo?'Dois canais':'Um canal'):'—']
  ];
  for(let i=0;i<fields.length;i++){
   const [key,value,id]=fields[i],u=left+(i%(tall?2:4))*width*(tall?.522:.255);
   const w=width*(tall?.478:.235),t=tall?.532+Math.floor(i/2)*.154:.552;
   line(u,yy(t),u+w,yy(t),dim);
   text(key,u,yy(t+(tall?.042:.065)),13,steel,'left',w,undefined,500,true,id);
   text(value,u,yy(t+(tall?.103:.151)),tall?21:short?19:24,i<2?mint:ice,'left',w,mono,600);
  }
  const hint=!fx.bypass&&(fx.rate||fx.bits)?[fx.rate?khz(fx.rate):'',fx.bits?fx.bits+' bit':''].filter(Boolean).join(' · '):
   !meta.rate&&file?tr('Dados da fonte indisponíveis'):meta.channels?tr(meta.channels===1?'Um canal':'Dois canais'):'';
  text(hint,left,yy(.92),13,steel,'left',width-bw-6*scale);
  button('qualityDetail','Amostras e bits',right-bw,yy(.92),bw,()=>{v.qualityDetail=true;v.ignoreHover=true;v.focus=-1;v.dirty=true;},true);
  v.readout=[name,label,...fields.map(([key,val])=>tr(key)+' '+val)].join(' · ');
  if(changed())soundActions();
  else offerExample(left,base,bw);
  return;
 }
 const playerRate=rack?.rate||q?.rate||48000;
 const selections=[['rate',[0,24000,8000].filter(n=>n<playerRate)],['bits',[0,16,8]]];
 const controlGap=min(48*scale,viewH*.087);
 button('qualityBack','← '+tr('Voltar à faixa'),left,yy(.046),bw,()=>{v.qualityDetail=false;v.focus=-1;v.dirty=true;});
 const active={...fx};
 if(v.prepared&&rack){
  for(let j=0;j<2;j++){
   const [key,values]=selections[j];
   const y=yy(.935)-(1-j)*controlGap;
   strip(values.map(n=>n?j?n+' bit':khz(n):j?'Float32':tr('Player')),left,y,width,values.indexOf(fx[key]),i=>{
    setFx({[key]:values[i]});v.ignoreHover=true;
   },key,controlGap);
   for(let i=0;i<values.length;i++){
    const target=actions[actions.length-values.length+i];
    if(!overGuide&&target.hit(mx,my)){
     preview(target.id,{[key]:values[i]});
     if(audition)active[key]=values[i];
    }
   }
  }
 }else if(rack)text(v.failed?'Conversão indisponível':'Preparando áudio…',left,yy(.91),13,steel);
 const rate=active.rate||playerRate,bits=active.bits||32;
 qualityPlots(left,width,t=>yy(.122+t*.782),rate,bits,playerRate,khz);
 v.readout=[tr('Amostras e bits'),khz(rate),bits+' bit'].join(' · ');
 soundActions();
}
if(v.pendingStereo){
 const pending=v.pendingStereo;
 if(now>pending.until||v.url&&v.url!==pending.url)v.pendingStereo=null;
 else if(canHear&&loaded&&v.url===pending.url){
  v.pendingStereo=null;currentFrame();listen(pending.mode);
 }
}
ctx.save();rect(0,0,W,H,paper);
const grad=ctx.createRadialGradient(W*.48,H*.48,0,W*.48,H*.48,W*.61);
grad.addColorStop(0,'#112632');grad.addColorStop(1,paper);rect(0,0,W,H,grad);
const helpW=max(27,30*scale),helpX=left+min((portrait?106:116)*scale,width*.255);
text(v.help?'Ajuda':'Reprise',left,header,portrait?22:28,ice,'left',helpX-left-5*scale,headingFont,600);
button('help',v.help?'×':'?',helpX,header,helpW,()=>{
 v.help=!v.help;v.guide.pin=null;v.guide.keyboard=false;
 if(v.help){v.hoverLane=v.speakerHover=null;v.insert?.rack.monitor(speakerModes[v.speaker]??v.monitor??null,!!v.insert?.rack.comparing);}
},v.help);
const sourceLeft=helpX+helpW+13*scale,shortSummary=!portrait&&height<315;
const name=(q?.origin==='live'?tr(v.label):player?.currentTrack?.name||v.label?.split(' · ').map(tr).join(' · ')||'PCM').toLocaleUpperCase(language);
if(!portrait&&!shortSummary)text(name,sourceLeft,header,11,steel,'left',right-sourceLeft-140*scale,mono,600,false);
const opening=v.page==='intro';
v.introStart??=now;
if(!shortSummary&&changed()&&(v.page==='anatomy'||opening))
 button('restore','Zerar áudio',right-102*scale,header,102*scale,resetFx);
const currentTab=()=>tabs.findIndex(([id,,scene])=>v.page==='anatomy'?scene===(v.doc?.scene??0):v.page===id);
const navIndex=currentTab(),weights=[1.56,1.04,.91,.99,.7,1.55,.86,1.04];
for(let j=0;j<tabs.length;j++){
 const [id,title,scene]=tabs[j],selected=j===navIndex;
 const start=portrait&&j>=4?4:0;
 const sum=end=>weights.slice(start,end).reduce((s,n)=>s+n,0);
 const dx=width/sum(portrait?start+4:8),x=left+dx*sum(j),w=weights[j]*dx;
 const y=navY+(start?navH:0),hot=mouse.inside&&mx>=x&&mx<x+w&&abs(my-y)<navH/2;
 rect(x,y-navH/2,w,navH-1,selected?'#17433f':hot?'#1d3740':'#10232e');
 if(selected)rect(x,y+navH/2-3*scale,w,2.5*scale,mint);
 text(title,x+w*.5,y,portrait?12:14,selected?mint:hot?ice:'#b4cbd2','center',w-8,undefined,650,true,({intro:'shader',info:'rate'})[id]);
 action(id,x,y-navH/2,w,navH,()=>activateTab(id,scene));
 Object.assign(actions.at(-1),{label:title,active:selected});
}
// All three views follow the same measured hop, including after a seek.
function introduction(f){
 const h=base-sky,stack=tall&&h>244,small=h<256;
 const row=f?.rows?.at(-1);
 const titles=['Onda','FFT','Shader'];
 const stories=['A onda mostra o sinal da música neste instante.','A FFT mede a energia de cada frequência da música.',
  'O relevo guarda os últimos cinco segundos do espectro.'];
 const w=stack?width:width*.284,step=width*.358;
 const ph=h*(stack?(h<460?.141:.159):small?.35:.46);
 const x=i=>left+(stack?0:step*i),y=i=>sky+h*(stack?.136+i*.298:small?.23:.217);
 const heading=stack?name:'Do som ao shader';
 text(heading,left,sky+h*.026,stack?13:small?17:24,ice,'left',width*.71,headingFont,600,!stack,'shader');
 text(row?clock(row.end,true):'—',right,sky+h*.026,13,mint,'right',width*.26,mono,600,false);
 for(let i=0;i<3;i++){
  const u=x(i),top=y(i),labelY=top-h*(stack?.043:.078),color=hues[i];
  const label=i===1?'FFT · '+tr('Transformada rápida de Fourier'):titles[i];
  text(label,u,labelY,stack?14:small?13:16,color,'left',w*(i===1?.72:.56),headingFont,600,true,['wave','fft','shader'][i]);
  const tag=i===0&&row?number(row.seconds*1000,1)+' ms':i===1&&row?.peakHz?round(row.peakHz)+' Hz':i===2?'5 s':'';
  if(tag)text(tag,u+w,labelY,11.5,steel,'right',w*.265,mono,500,false);
  if(!stack&&i<2)arrow(u+w+width*.014,top+ph*.5,x(i+1)-width*.014,top+ph*.5,steel);
  if(row&&i===0){
   const wave=row.wave,mid=top+ph/2;
   line(u,mid,u+w,mid,'#345160');
   if(wave){
    ctx.beginPath();
    for(let j=0;j<wave.length;j++)ctx.lineTo(u+j*w/(wave.length-1||1),mid-wave[j]*ph/265);
    ctx.strokeStyle=mint;ctx.lineWidth=max(1,1.5*scale);ctx.stroke();
    ctx.lineTo(u+w,mid);ctx.lineTo(u,mid);ctx.closePath();ctx.fillStyle=mint+'26';ctx.fill();
   }
  }else if(row&&i===1){
   const dx=w/B;
   for(const {from,to} of v.groups){
    let power=0;
    for(let j=from;j<to;j++)power+=row.bands[j];
    const bar=ph*clamp((db(power)+78)/72);
    rect(u+from*dx,top+ph-bar,max(1,dx*(to-from)*.86),bar,hues[freq(from)<250?0:from<48?1:2]);
   }
   line(u,top+ph,u+w,top+ph,dim);
  }else if(row){
   const plate=v.gl.mountains(f,round(w*1.25),round(ph*1.25),{octaves:1,linear:0},78,{lo:0.1,hi:1},v.ranges);
   ctx.drawImage(plate,u,top,w,ph);
  }else line(u,top+ph/2,u+w,top+ph/2,dim);
  const captionY=top+ph+h*(stack?.031:.077);
  const beside=stack&&i===1;
  paragraph(stories[i],u,captionY,w*(beside?.745:1),stack?max(13,11/scale):13,'#b4cdd4',h<320?1:2);
  if(i===1){
   const wiki=language==='pt-BR'?'https://pt.wikipedia.org/wiki/Transformada_r%C3%A1pida_de_Fourier':
    'https://en.wikipedia.org/wiki/Fast_Fourier_transform';
   const ww=min(110*scale,w*(beside?.235:.6)),wx=beside?right-ww:u;
   const wy=beside?captionY:sky+h*.913,hitH=min(32*scale,h*.10);
   text('Wikipédia ↗',beside?right:wx,wy,12,mint,beside?'right':'left',ww,undefined,600,false);
   action('fftWiki',wx,wy-hitH/2,ww,hitH,()=>window.open(wiki,'_blank','noopener,noreferrer'));
   Object.assign(actions.at(-1),{label:'Wikipédia ↗',href:wiki});
  }
 }
 const bw=min(width*.42,164*scale),showPlay=(!canHear&&v.url)||(canHear&&player.isMuted);
 const gap=8*scale;
 if(showPlay)offerExample(W/2-gap/2-bw,base,bw);
 button('skipIntro','Explorar →',showPlay?W/2+gap/2:W/2-bw/2,base,bw,()=>activateTab('chapter0',0),true);
 v.readout=[tr('Transformada rápida de Fourier'),...stories.map(tr)].join(' ');
}
if(v.page==='info')info();
else if(v.page==='studio')studio();
else{
 const f=loaded&&currentFrame();
 if(loaded&&v.page==='stats')statisticsPanel(f);
 else if(opening)introduction(f);
 else if(f)anatomy(f);
 else{
  line(left,H*.5,right,H*.5,'#28434a');
  text(v.status||'Aguardando áudio',W/2,H*.5-28*scale,16,mint,'center');
 }
}
if(v.help&&!thumb){
 // The exit and instructions stay at full contrast. The guide paints its
 // terms and the definition card over this layer, even during playback.
 ctx.beginPath();ctx.rect(0,0,W,H);
 ctx.roundRect(helpX-1,header-helpW/2-1,helpW+2,helpW+2,helpW/2+1);
 ctx.fillStyle='rgba(1, 6, 11, .77)';ctx.fill('evenodd');
 helpNote?.();
}
if(v.focus>=0&&v.focusId)v.focus=actions.findIndex(o=>o.id===v.focusId);
v.actions=actions;
const stereoVisible=v.page==='anatomy'&&v.doc?.scene===3&&v.doc.frame?.mix.stereo;
const rhythmVisible=v.page==='anatomy'&&v.doc?.scene===1;
if(rhythmVisible){
 const mode=speakerModes[v.speakerHover??v.speaker]??null;
 if(mode&&canHear&&!player.isMuted&&!v.insert?.connected)setFx({bypass:fx.bypass});
 v.insert?.rack.monitor(mode,false,speakerFade);
}else if(!stereoVisible&&!v.pendingStereo&&(v.monitor||v.hoverLane||v.insert?.rack.monitorMode||v.insert?.rack.comparing))stopMonitor();
if(stereoVisible){
 const mode=v.hoverLane||v.monitor||null;
 if(mode&&canHear&&!player.isMuted&&!v.insert?.connected)setFx({bypass:fx.bypass});
 v.insert?.rack.monitor(mode,!!v.insert?.rack.settings.active,speakerFade);
}
const tapX=(mouse.pressNX??mouse.nx)*W,tapY=(mouse.pressNY??mouse.ny)*H;
const target=mouse.clicked&&actions.find(o=>o.hit(tapX,tapY));
if(!thumb&&p.canvas){
 const hover=mouse.inside&&!touch&&actions.find(o=>o.hit(mx,my));
 const hint=mouse.inside&&!touch&&(hover?.id==='help'||v.guide.hit(mx,my)||v.guide.contains(mx,my));
 p.canvas.style.cursor=v.help?(hint?'pointer':'default'):v.drag?.j!=null||/^eq\d$/.test(hover?.id)?'ns-resize':hover||hint?'pointer':'';
}
const pinned=v.guide.pin;
if(mouse.clicked)v.guide.keyboard=false;
const explainTap=mouse.clicked&&(!touch&&v.guide.contains(tapX,tapY)||target?.id!=='help'&&(pinned||v.help||!target&&touch));
if(mouse.clicked&&!explainTap)v.guide.pin=null;
if(mouse.clicked&&!explainTap)v.guide.dismiss={x:tapX,y:tapY};
// A chapter label may be much narrower than its touch target.
const card=v.guide.box;
const insideCard=pinned&&card&&tapX>=card.x&&tapX<=card.x+card.w&&tapY>=card.y&&tapY<=card.y+card.h;
const helpStrip=explainTap&&v.help&&!insideCard&&/^(chapter|guide|axis)\d$/.test(target?.id);
const previousHint=v.guide.box?.band;
if(!thumb&&v.guide.draw(ctx,{
 pointer:!v.drag&&(v.help||v.hoverBand==null)&&(mouse.inside||mouse.clicked),touch,clicked:explainTap,
 x:helpStrip?target.x+target.w/2:mouse.clicked?tapX:mx,y:helpStrip?target.y+target.h/2:mouse.clicked?tapY:my,scale,top:top+4,bottom:bottom-4,left,right,now,
 quiet:a.reducedMotion,help:v.help
}))v.animateUntil=max(v.animateUntil||0,now+70);
if(previousHint!==v.guide.box?.band)v.dirty=true;
if(v.focus>=0&&actions[v.focus]&&(!v.help||actions[v.focus].id==='help')){
 const o=actions[v.focus];ctx.strokeStyle=ice;ctx.lineWidth=1.5;ctx.strokeRect(o.x-3,o.y-3,o.w+6,o.h+6);
}
if(mouse.clicked){
 if(v.zoom&&!explainTap&&target&&!/^(guide\d|probe|summaryProbe|releaseProbe|isolate|playExample|axis\d|scaleExample|compareAxis)/.test(target.id))releaseProbe();
 // A new press may share the frame with the previous release.
 finishDrag();
 if(v.guide.follow)v.dirty=true;
 else if(pinned&&target?.id!=='help'){v.dirty=true;}
 else if(target&&!explainTap){
  v.focus=-1;v.focusId=null;
  if(touch&&!/^eq|^sweep|^probe$|^summaryProbe$/.test(target.id))
   v.touchTarget={id:target.id,x:tapX,y:tapY};
  else target.run(tapX,tapY);
  v.dirty=true;
 }
 else if(v.zoom&&!explainTap)releaseProbe();
 else v.dirty=true;
}
if(v.touchTarget){
 const pending=v.touchTarget;
 const ux=(mouse.releaseNX??mouse.nx)*W,uy=(mouse.releaseNY??mouse.ny)*H;
 if(Math.hypot(ux-pending.x,uy-pending.y)>12*ratio)v.touchTarget=null;
 else if(mouse.released){
  v.touchTarget=null;actions.find(o=>o.id===pending.id)?.run(pending.x,pending.y);v.dirty=true;
 }
}
if(v.drag&&mouse.pressed)dragEq(my);
else if(v.drag&&mouse.released&&mouse.releaseNY!=null)dragEq(mouse.releaseNY*H);
if(!mouse.pressed)finishDrag();
if(input?.keyboard||accessKey){
 const up=pressed('ArrowUp'),down=pressed('ArrowDown'),delta=+pressed('ArrowRight')-pressed('ArrowLeft');
 const enter=pressed('Enter'),esc=pressed('Escape');
 if(v.help&&(up||down||delta||enter)){
  const terms=[...new Map(v.guide.targets.slice().sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>[t.key,t])).values()];
  if(terms.length){
   const current=terms.findIndex(o=>o.key===v.guide.pin?.key);
   const step=delta||(up?-1:1);
   v.guide.keyboard=true;
   v.guide.pin=enter&&v.guide.pin?v.guide.related?.()||v.guide.pin:terms[(current<0?0:current+terms.length+step)%terms.length];
   v.focus=-1;v.focusId=null;
  }
 }else{
  if(up||down){
   v.focus=(max(0,v.focus)+(v.focus<0&&down?0:down?1:-1)+actions.length)%actions.length;
   v.focusId=actions[v.focus]?.id;
   v.ignoreHover=true;
  }
  if(enter)actions[v.focus]?.run();
  const focus=actions[v.focus]?.id;
  if(delta&&focus&&tabs.some(([id])=>id===focus)){
   const tab=tabs[(navIndex+delta+tabs.length)%tabs.length];
   activateTab(tab[0],tab[2]);v.analytics?.action(tab[0],v);
  }else if(delta&&focus?.startsWith('sweep')){
   const last=actions[v.focus].count-1;
   const index=v.keySweep?.id===focus?v.keySweep.index:delta>0?-1:last+1;
   v.keySweep={id:focus,index:clamp(index+delta,0,last)};v.ignoreHover=true;
  }else if(delta&&v.page==='stats'&&v.doc){
   const mode=intervals[clamp(intervals.indexOf(v.windowMode)+delta,0,2)];
   selectWindow(mode);v.analytics?.action(mode==='total'?'windowTotal':'window'+mode,v);
  }
  else if(delta&&v.page==='studio'&&canHear){
   const j=focus?.startsWith('eq')?+focus.slice(2):v.eqIndex??5;
   changeEq(j,clamp(fx.eq[j]+delta,-12,12));v.analytics?.action('eq'+j,v);
  }else if(delta&&(opening||v.page==='anatomy')&&v.doc){
   if(!opening&&v.doc.scene===0&&(focus==='probe'||focus==='summaryProbe'||v.probe?.locked&&!focus?.startsWith('chapter'))){
    const probe=v.probe;
    probeBin(probe?(delta>0?probe.to:probe.from-1):28,true);
    v.analytics?.action('probe',v);
   }else if(v.doc.scene===3&&focus?.startsWith('lane1')){
    const ix=v.stereoPoint?.index??28;
    const bar=v.spatialBars.find(b=>ix>=b.from&&ix<b.to);
    v.stereoPoint={index:clamp(delta>0?bar.to:bar.from-1,0,B-1),channel:+focus.at(-1)};
    v.analytics?.action(focus,v);
   }else{
    const tab=tabs[(navIndex+delta+tabs.length)%tabs.length];
    activateTab(tab[0],tab[2]);v.analytics?.action(tab[0],v);
   }
  }
 }
 if(esc){
  if(v.guide.pin||v.help){v.guide.pin=null;v.guide.keyboard=v.help=false;v.guide.dismiss={x:mx,y:my};}
  else if(v.monitor||v.hoverLane||v.stereoPoint||v.speaker!=null||v.speakerHover!=null){stopMonitor();v.ignoreHover=true;}
  else if(v.zoom||v.probe||fx.band)releaseProbe();
  else if(v.page==='info'&&v.qualityDetail){v.qualityDetail=false;v.focus=-1;}
  else if(opening)activateTab('chapter0',0);
  else if(v.page!=='anatomy')page('anatomy');
  else if(changed())resetFx();
  v.analytics?.action('escape',v);
 }
 if(up||down||delta||pressed('Enter')||pressed('Escape'))v.dirty=true;
}
if(!v.help&&!mouse.clicked&&audition&&canHear){
 if(!v.insert?.connected)setFx({});
 if(v.insert&&v.preview!==audition.key){
  v.insert.rack.apply({...fx,bypass:false,...audition.patch});v.preview=audition.key;
 }
}else if(v.preview){
 if(v.insert?.connected)v.insert.rack.apply(fx);
 v.preview=null;
}
if(v.page!=='info'||!v.qualityDetail||v.help||v.guide.pin){sweepPoint=v.keySweep=null;}
if(sweepPoint!==v.sweep){
 v.sweep=sweepPoint;
 if(sweepPoint)v.insert?.rack.sweep(sweepPoint.hz,sweepPoint.gain);
 else v.insert?.rack.sweep();
}
if(v.sweep?.playing&&v.sweep.until<=now){v.insert?.rack.sweep();v.sweep.playing=false;}
v.access?.sync(now);
v.analytics?.frame(v,a);
ctx.restore();
