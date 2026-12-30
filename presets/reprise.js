// @putsputs-sharp-canvas
// @putsputs-native-host-v1
// @putsputs-readable-canvas
// REPRISE  ·  anatomy of a sound
/* global p,a,s,RepriseRoute,RepriseProfile,RepriseAudio,RepriseFormat,RepriseGuide,RepriseInterface */
const ui=RepriseInterface,{t:tr,frequencyColors:hues,frequencyIndex}=ui,language=ui.locale(),rtl=language==='ar';
const decimal=language==='pt-BR'||language==='es'?',':rtl?'٫':'.';
const {Profile,createWorker,db,B,freq}=RepriseProfile;
const {max,min,round,abs,log2,PI}=Math;
const clamp=(x,l=0,h=1)=>max(l,min(h,x));
const now=performance.now(),player=window.avsPlayer,thumb=!a.presentWebGL;
const ctx=p.drawingContext,W=p.width,H=p.height,portrait=W/H<1,unit=max(.63,min(W/1024,H/680));
const scale=portrait?max(.76,min(1,W/430)):unit;
const paper='#060c14',ice='#f3f8fc',mint='#71e5cb',steel='#adbbc9',copper='#ffae73',lime='#c1f673',dim='#4e707d';
function number(n,d=1,sign=false){
 if(!Number.isFinite(n))return n===-Infinity?'−∞':'—';
 const fixed=n.toFixed(d);
 // Do not suggest a direction when a small difference rounds to zero.
 const value=+fixed===0?fixed.replace('-',''):sign&&n>0?'+'+fixed:fixed;
 return value.replace('.',decimal);
}
// Figure spaces reserve real glyph cells. No zero padding on quantities.
const num=(n,d=1,cells=5,sign=false)=>number(n,d,sign).padStart(cells,' ');
// Nominal rates are known in Hz. Preserve e.g. 22.05 kHz and 11025 Hz.
function khz(rate){
 if(!Number.isFinite(rate))return '—';
 if(rate%10)return number(rate,0)+' Hz';
 return String(rate/1000).replace('.',decimal)+' kHz';
}
const micros=us=>number(us,Number.isInteger(us)?0:1)+' µs';
// A 48 kHz profile has 11.7 Hz bins and one attack decision every 21.3 ms.
// Use tens for estimates, leaving the actual band edges and PCM untouched.
const estimate=n=>Number.isFinite(n)?'≈'+number(round(n/10)*10,0):'—';
const peakLabel=hz=>hz?estimate(hz)+' Hz':'—';
const attackLabel=seconds=>estimate(seconds==null?null:seconds*1000);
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
  const file=player.audioKind==='example'&&player.currentTrack?.file;
  const url=new URL(file||media.currentSrc||media.src,location.href);
  if(url.protocol==='blob:'||url.origin===location.origin&&url.pathname.startsWith('/assets/audio/'))
   return {id:media,url:url.href,media,label:'ARQUIVO'};
 }
 // A rejected file or a completed queue leaves no live PCM to wait for.
 // Only recover after a source was actually present. Initial silence belongs
 // to the opening player, which also prepares the buffered example.
 const stopped=v.url&&a.audioMode==='silence'&&player?.audioKind==='none'&&!window.remoteAudio?.waitingForHost;
 if((stopped||a.audioMode==='demo'||a.audioMode==='preview')&&!player?.currentTrack){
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
function dropSpectrum(view){
 if(view.spectrum)view.spectrum.canvas.width=0;
 view.spectrum=view.tempoImage=null;
}
function clear(v){
 dropSpectrum(v);
 v.panel=v.fade=v.highlights=null;
 v.spectrumPending=v.tempoBase=v.tempoColors=v.tempoPixels=null;
 v.spectrumLimit=v.spectrumRecovery=undefined;
 v.route=v.linkRoute=v.linkTerm=v.linkBin=v.linkLens=v.linkPCM=null;
 v.linkZoom=v.linkSolo=false;
 v.studioView='profiles';v.studioHistory=[];v.measureIO=false;v.activeMedia=v.eqIndex=null;v.qualityDetail=false;v.toneLens=v.trackShape=v.envelopes=v.stereoBins=v.tempoRow=null;
 v.sweep=v.keySweep=v.preview=v.tempoLock=v.beatTrace=v.hoverBand=v.hoverBin=null;
 v.speaker=v.speakerHover=v.speakerMotion=v.waveComparison=null;
 v.zoom=v.zoomMove=null;v.monitor=v.hoverLane=v.guide.pin=v.probe=v.stereoPoint=v.touchTarget=null;v.help=v.guide.keyboard=false;
 v.insert?.close();v.insert=null;v.fx=RepriseAudio.fresh();v.meter=v.linear=v.preparing=v.format=v.spatial=v.spatialEnd=v.spatialBars=null;v.summary=null;v.drag=null;v.abort?.abort();v.worker?.terminate();v.unsubscribe?.();
 v.worker=v.abort=v.unsubscribe=v.profile=v.token=null;
 v.introLight=v.introTrace=v.listenTouch=v.loopView=v.introPin=v.introKey=v.introDemo=null;v.introCued=false;v.introStart=null;
 v.doc=v.caption=v.traceFrame=v.trace=v.reveal=null;v.focus=-1;v.busy=0;v.band=null;v.offset=0;
}
function start(v,src){
 // Preview and playback share decoded samples. An identity change alone
 // must not blank the stage or lose the selected point when sound starts.
 if(v.url&&src.url===v.url&&v.abort&&!v.unsubscribe){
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
   if(data.detail){acceptSpectrum(v,data.detail,data.alpha);return;}
   if(data.ack){
    v.busy--;
    // A gap can flush the preceding hops after their PCM has expired.
    // Keep the overview for those rows, never replace them with silence.
    v.spectrumStart=data.start;
    if(!data.rows?.length)return;
   }
   const q=v.profile;
   q.append(data.rows);
   if(!v.firstAt&&q.end)v.firstAt=performance.now()-v.started;
   if(data.final){v.status='Perfil completo';q.complete=true;v.doneAt=performance.now()-v.started;}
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
     dropSpectrum(v);v.spectrumPending=null;v.spectrumLimit=v.spectrumRecovery=undefined;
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
   if(!src.media)player.prepareReprise?.(src.id,bytes,res.headers.get('Content-Type')||'',abort.signal);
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
uniform vec3 focusInk;
uniform vec3 frequencyColors[3];
uniform vec4 highlights[${B}];
uniform float isolate;
out float emphasis;
out float dist, heightPx, along;
flat out vec3 sea, light, accent;
flat out float edgeGain, opacity;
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
 dist=(peak-dy)*viewport.y; heightPx=peak*viewport.y; along=band;
 // Every vertex of a slice shares the same age and attack. Compute the
 // palette here instead of repeating it for every overlapping fragment.
 float near=max(0.,1.-t);
 float mainRow=row==63?1.:0.;
 // 'band' stays in pitch space across perspective, zoom and scale
 // changes. Only feather the two transitions, as in the BPM view.
 vec3 tone=mix(frequencyColors[0],frequencyColors[1],smoothstep(.29,.37,band));
 tone=mix(tone,frequencyColors[2],smoothstep(.625,.708,band));
 float strength=fftView?1.:.61;
 sea=mix(vec3(.075,.045,.10),tone*.38,near)*strength;
 light=mix(tone*.43+vec3(.02,.015,.065),tone,near);
 light=mix(light,vec3(1.),d.y*.24);
 light=mix(light,vec3(1.),.44*mainRow)*strength;
 accent=mix(focusInk,vec3(1.),.22*mainRow);
 emphasis=0.;
 if(fftView&&isolate>0.){
  float pos=clamp(band*float(highlights.length())-.5,0.,float(highlights.length()-1));
  int i=int(pos);
  vec4 lit=mix(highlights[i],highlights[min(i+1,highlights.length()-1)],smoothstep(.05,.95,fract(pos)));
  emphasis=lit.a;
  accent=mix(lit.rgb/max(.001,lit.a),vec3(1.),.18*mainRow);
 }
 edgeGain=.53+.32*near+.31*mainRow;
 opacity=.34+.66*sqrt(near);
}`;
const ridgeFragment=`#version 300 es
precision highp float;
in float dist,heightPx,along;
flat in vec3 sea, light, accent;
flat in float edgeGain, opacity;
uniform vec2 focus;
uniform float isolate;
in float emphasis;
out vec4 pixel;
void main(){
 float width=max(1.,length(vec2(dFdx(dist),dFdy(dist))));
 float d=dist/width;
 float energy=smoothstep(.0,35.,heightPx);
 float edge=1.-smoothstep(.15,1.45,abs(d));
 float grid=1.-smoothstep(.0,.016,abs(fract(along*9.+.5)-.5));
 float climb=clamp(1.-dist/max(1.,heightPx),0.,1.);
 vec3 ink=mix(vec3(.014,.04,.069),sea,climb*climb*.67);
 float activeBand=fftView?emphasis:step(focus.x,along)*step(along,focus.y);
 ink=mix(ink,accent*(.068+.175*climb),activeBand);
 vec3 color=ink+mix(light,accent,activeBand)*(.15*exp(-abs(d)*.33)+edge*edgeGain+grid*.14);
 if(fftView&&isolate>0.){
  color*=1.-.69*isolate*(1.-emphasis);
  // Preserve individual crests where a shallow viewport packs the
  // slices close together.
  color=mix(color,min(color,accent)*.91+accent*.038,emphasis);
 }
 float alpha=(1.-smoothstep(heightPx,heightPx+1.,dist))*smoothstep(-2.,-.3,d);
 alpha*=mix(.25,.99,energy)*opacity;
 pixel=vec4(color*alpha,alpha);
}`;

function engraver(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true});
 if(!gl)throw Error(tr('Este visual precisa de WebGL 2'));
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG8,B,64);
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);

 // Specialize the fragment path once per view. The full-size spectrum
 // needn't shade overlapping ridges with the opening's animated mask.
 const programs=[];
 function program(fft){
  const mountain=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,ridgeVertex],[gl.FRAGMENT_SHADER,ridgeFragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source.replace('#version 300 es','#version 300 es\n#define fftView '+fft));
   gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(mountain,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(mountain);
  if(!gl.getProgramParameter(mountain,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(mountain));
  const uniform=id=>gl.getUniformLocation(mountain,id);
  gl.useProgram(mountain);
  gl.uniform3fv(uniform('frequencyColors[0]'),hues.flatMap(color=>
   [1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)));
  return {mountain,offsetX:uniform('offsetX'),projection:uniform('projection'),firstRow:uniform('firstRow'),
   viewport:uniform('viewport'),frac:uniform('fraction'),focusInk:uniform('focusInk'),range:uniform('focus'),
   isolate:uniform('isolate'),highlights:uniform('highlights[0]')};
 }
 const pixels=new Uint8Array(B*64*2),counts=new Uint8Array(64),sums=new Float32Array(B);
 const slices=Array.from({length:64},()=>({data:new Uint8Array(2*B)}));
 const dt=5/64;
 let previous=null,measuredRows=0,lastFloor=0,lastKey='',fraction=0;
 // Store by absolute time bin, not by position on screen. Only the two
 // ends of the window change on a normal hop. Seeks can replace either end.
 function upload(rows,bin,floor,limits){
  pixels.fill(0);counts.fill(0);
  for(let end=rows.length;end>0;){
   const last=rows[end-1],id=Math.floor(last.end/dt),y=63-bin+id;
   if(y<0)break;
   let start=end-1;
   while(start>0&&rows[start-1].end>=id*dt)start--;
   counts[y]=end-start;
   const slice=slices[id&63],data=slice.data;
   if(slice.first!==rows[start]||slice.last!==last||slice.floor!==floor||slice.limits!==limits){
    slice.first=rows[start];slice.last=last;slice.floor=floor;slice.limits=limits;
    sums.fill(0);
    let attack=0;
    for(let i=start;i<end;i++){
     const r=rows[i];
     if(r.events)attack=255;
     for(let b=0;b<B;b++)sums[b]+=r.bands[b];
    }
    for(let b=0;b<B;){
     const [from,to]=limits[b];
     let power=0;
     for(let j=from;j<to;j++)power+=sums[j];
     const level=round(255*clamp((db(power/counts[y])+floor)/(floor-6)));
     for(;b<to;b++){data[2*b]=level;data[2*b+1]=attack;}
    }
   }
   pixels.set(data,2*y*B);
   end=start;
  }
  measuredRows=64-counts.findIndex(n=>n>0);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,B,64,gl.RG,gl.UNSIGNED_BYTE,pixels);
 }
 function mountains(snap,w,h,axis,floor,band,limits,time,light){
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;lastKey='';}
  const rows=snap.rows,last=rows.at(-1),bin=Math.floor(snap.end/dt);
  // Keep moving between completed FFT hops. A fraction just over one
  // is valid until the first measurement of the next slice arrives.
  const phase=time/dt-bin;
  const key=[axis.octaves,axis.linear,axis.offset,floor,band.lo,band.hi,light?.revision].join('/');
  if(previous===last&&fraction===phase&&lastKey===key)return canvas;
  lastKey=key;fraction=phase;
  const {mountain,offsetX,projection,firstRow,viewport,frac,range,focusInk,isolate,highlights}=
   programs[light?1:0]??=program(!!light);
  gl.viewport(0,0,w,h);gl.useProgram(mountain);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  if(previous!==last||lastFloor!==floor){
   upload(rows,bin,floor,limits);
   previous=last;lastFloor=floor;
  }
  if(light){
   gl.uniform1f(isolate,light.amount);
   if(light.amount)gl.uniform4fv(highlights,light.mask);
  }else{
   const ink=bandInk(band);
   gl.uniform3f(focusInk,parseInt(ink.slice(1,3),16)/255,parseInt(ink.slice(3,5),16)/255,parseInt(ink.slice(5),16)/255);
   gl.uniform2f(range,log2(band.lo/32)/9,log2(band.hi/32)/9);
  }
  gl.uniform1f(offsetX,axis.offset||0);gl.uniform2f(projection,axis.octaves,axis.linear);
  gl.uniform2f(viewport,w,h);gl.uniform1f(frac,fraction);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(firstRow,64-measuredRows);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,722,measuredRows);gl.disable(gl.BLEND);
  return canvas;
 }
 // Find the frontmost visible slice at the pointer. Sample the CPU
 // texture shadow, never gl.readPixels, using the same relief projection.
 function pick(u,y,{octaves=1,linear=0,offset=0}={},miss=0){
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
   const age=(63-row+fraction)/64,scale=1-.16*age,base=.935-.47*age;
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
  return miss;
 }
 return {mountains,pick,dispose(){programs.forEach(p=>gl.deleteProgram(p.mountain));gl.deleteTexture(tex);gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}
if(!s.reprise){
 const v=s.reprise={gl:engraver(),analytics:thumb?null:window.PutsRepriseAnalytics?.create(),guide:new RepriseGuide(),actions:[],dirty:true,focus:-1,page:thumb?'anatomy':'intro',initialScene:0,stat:0,windowMode:'5',axis:0,floor:78,fx:RepriseAudio.fresh()};
 s.needsPausedRedraw=()=>{
  v.input=window.avsInputs?.takePausedInput?.();
  // A seek can finish after the transport has stopped drawing frames.
  // A saved, paused track can arrive after the first silent frame.
  const linked=player?.sequenceTrack&&player.sequenceTrack!==v.media;
  const seek=linked||v.media?.paused&&v.media.currentTime!==v.renderedTime;
  const resized=v.width!==p.width||v.height!==p.height;
  return !!(seek||resized||v.controls!==document.body.dataset.repriseControls||v.language!==ui.locale()||v.input||v.dirty||v.animateUntil>performance.now());
 };
 // A backgrounded tab can stop drawing before the next pointerleave frame.
 const release=()=>{
  v.access?.hover(null);
  if(v.preview&&v.insert?.connected)v.insert.rack.apply(v.fx);
  v.insert?.rack.sweep();v.sweep=v.keySweep=null;
  v.preview=v.hoverBand=v.hoverBin=v.hoverLane=v.speakerHover=v.touchTarget=v.listenTouch=v.drag=null;v.ignoreHover=true;v.dirty=true;if(!v.probe?.locked)v.probe=null;
  v.insert?.rack.monitor(speakerModes[v.speaker]??v.monitor??null,!!v.insert?.rack.comparing,speakerFade);
 };
 const events=new AbortController(),opts={signal:events.signal};
 if(!thumb)v.access=ui.access(v,p.canvas);
 document.fonts?.addEventListener('loadingdone',()=>{v.paragraphs=null;v.dirty=true;},opts);
 document.addEventListener('puts-language-change',()=>{v.dirty=true;v.caption=null;},opts);
 // Closing the library can fire pointerenter over a chapter without a
 // mouse move. Wait for the user before showing a hint or auditioning a band.
 if(!thumb&&p.canvas?.addEventListener){
  v.waitForPointer=true;
  p.canvas.addEventListener('pointermove',()=>{v.waitForPointer=false;},{...opts,once:true});
 }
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
const wasDirty=v.dirty,previousControls=v.controls,previousPin=v.route?.pin,previousTerm=v.guide.pin,previousRide=v.routeDual;
v.width=W;v.height=H;v.dirty=false;v.language=language;v.readout=null;v.scaleLabels=[];
if(!thumb&&(!player?.visualPaused||!v.id||player.sequenceTrack&&player.sequenceTrack!==v.media)){
 const src=source();
 if(v.id!==src.id||v.url!==src.url){
  const openingSource=!v.profile?.rows.length;
  start(v,src);
  // The player may pass through a silent placeholder before the linked
  // track arrives. Keep the current selections through those startup resets.
  if(openingSource)ui.restoreLink(v,window.PutsLinkCode?.read().searchParams??new URL(location.href).searchParams);
 }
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
const input=a.pausedRedraw?v.input:a,accessKey=v.accessKey,pressed=k=>accessKey===k||!!input?.keyboard?.pressed(k);
v.accessKey=null;
if(input?.mouse)v.pointer={...input.mouse,clicked:false,released:false,moved:false};
const pointer=input?.mouse||v.pointer||{},touch=pointer.pointerType==='touch';
if(pointer.clicked||pointer.pressed||pointer.wheel)v.waitForPointer=false;
const mouse=v.waitForPointer&&pointer.inside?{...pointer,inside:false}:pointer;
if(mouse.moved&&mouse.inside){v.ignoreHover=false;v.keySweep=v.introKey=null;}
if(v.introKey&&v.introKey.id!==v.focusId)v.introKey=null;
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
 return actions.at(-1);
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
// Describe the mapping from the original quantity. Equal steps in dB
// represent equal ratios of signal power, not a second log of the dB value.
const {axis:axisLabel,axes}=ui;
const timeScale=axisLabel('Tempo'),levelScale=axisLabel('dBFS','Log'),hzScale=axisLabel('Hz','Log');
const waveScales=axes('→ '+timeScale,'↑ '+axisLabel('Amplitude'));
function describeScale(label){
 if(!v.scaleLabels.includes(label))v.scaleLabels.push(label);
}
function scaleNote(label,x,y,w,align='left',size=11.5,color='#a5c2cd',term){
 describeScale(label);
 const scene=v.doc?.scene;
 if(!v.help&&!term&&(v.page==='stats'||v.page==='studio'||v.page==='info')){
  const u=align==='center'?x-w*.5:align==='right'?x-w:x;
  const near=mouse.inside&&!touch&&mx>=u-10*scale&&mx<=u+w+10*scale&&abs(my-y)<max(38*scale,viewH*.33);
  const focused=v.focusId||v.drag||v.toneLens?.locked||v.keySweep;
  if(!near&&!focused)return;
 }
 // Keep the spoken mapping available when a graph's local key recedes.
 if(v.page==='anatomy'&&!v.help&&!term){
  const focused=scene===0?v.hoverBin||v.probe||v.zoom:scene===1?v.speakerHover!=null||v.speaker!=null:
   scene===3?v.hoverLane||v.monitor||v.stereoPoint:null;
  if(!focused&&!v.focusId&&!(mouse.inside&&!touch&&my>=sky&&abs(my-y)<max(18,22*scale)))return;
 }
 text(label,x,y,size,color,align,w,undefined,500,!!term,term);
}
function line(x,y,u,t,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,t);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function button(id,title,x,y,w,run,active=false){
 const primary=id==='playExample'&&v.page==='intro';
 const h=primary?playHeight:max(27,30*scale);
 if(primary){
  w=min(width,max(224*ratio,244*scale));
  x=(W-w)/2;
  y=min(y,bottom-h/2-12*ratio);
 }
 const hot=!touch&&mouse.inside&&mx>=x&&mx<x+w&&abs(my-y)<h/2;
 ctx.beginPath();ctx.roundRect(x,y-h/2,w,h,h/2);ctx.fillStyle=primary?hot?'#abffeb':mint:active?'#30465b':hot?'#203646':'#10212e';ctx.fill();
 ctx.strokeStyle=active?ice:hot?'#bdd2df':'#435c6d';ctx.lineWidth=active?1.45:1;ctx.stroke();
 text(title,x+w/2,y,primary?max(17,16*ratio/scale):12.5,primary?paper:active||hot?ice:'#d5e4ed','center',w-9,'DM, sans-serif',600,id!=='routeFull');
 action(id,x,y-h/2,w,h,run);
 const momentary=['playExample','listen','unmute','restore'].includes(id);
 Object.assign(actions.at(-1),{label:title,active:momentary?undefined:active});
}
const r=p.canvas?.getBoundingClientRect(),ratio=H/max(1,r?.height||H);
const playHeight=max(52*ratio,54*scale);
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
// The compact row stays available throughout the analysis. Use the actual
// localized button bounds and wrap the canvas heading on narrow screens.
if(tools&&!compact)bottom=min(bottom,H-tools.offsetHeight*ratio);
const logo=compact&&document.getElementById('reprise-brand').getBoundingClientRect();
const sourceButton=compact&&document.getElementById('reprise-source').getBoundingClientRect();
if(compact){
 const notice=document.getElementById('analytics-notice');
 // The first play target must not move out from under a finger when the notice fades.
 const firstPlay=v.page==='intro'&&!player?.sequenceTrack&&v.url;
 if(notice&&!notice.hidden&&(firstPlay||getComputedStyle(notice).visibility==='visible'))
  bottom-=min(H*.28,(notice.offsetHeight+8)*ratio);
}
const height=bottom-top,short=height<330;
const left=max(10*ratio,min(W*.025,22*scale)),right=W-left,width=right-left;
const startTitle=logo&&(logo.right-r.left+18)*ratio;
// Keep the space for pause even before playback to avoid moving the tabs.
const endTitle=sourceButton&&(sourceButton.left-r.left-logo.height-20)*ratio;
const wrap=compact&&endTitle-startTitle<max(268*scale,178*ratio);
const titleLeft=compact&&!wrap?startTitle:left;
const headerEnd=compact&&!wrap?endTitle:right;
const shortSummary=!portrait&&height<315;
const inline=!compact&&!portrait&&headerEnd-titleLeft>=max(855,996*scale);
const navH=max(compact&&portrait?min(38*ratio,H*.059):0,28,min(35*scale,height*.09)),navRows=portrait?2:1;
const rowH=max(28,30*scale,inline?navH:0);
const header=compact?wrap?(logo.bottom-r.top+3)*ratio+rowH/2:
 (logo.top-r.top+logo.height/2)*ratio:top+rowH/2+6*scale;
const base=bottom-max(18*ratio,24*scale);
const navY=inline?header:header+max(rowH,compact&&!wrap?logo.height*ratio:0)/2+navH/2+5*scale;
const sky=navY+navH*(navRows-.5)+min(20*scale,height*.055);
const at=v.id==='demo'&&q?.duration?(a.analysisTime||0)%q.duration:q?.duration?player.playbackTime:q?.end||0;
const loaded=q?.rows.length>0;
const tabs=[
 ['intro','Do som ao shader'],['chapter0','Espectro',0],['chapter1','Ritmo',1],['route','Pista'],
 ['chapter3','Estéreo',3],['chapter4','BPM',4],['info','Qualidade digital'],
 ['studio','Estúdio'],['stats','Estatísticas']
];
const bandInk=band=>hues[frequencyIndex(Math.sqrt(band.lo*band.hi))];
// A small nonzero contribution must not look like silence or a perfect sum.
const percentValue=n=>n>0&&n<.1?'<'+number(.1):n>99.9&&n<100?'>'+number(99.9):number(n);
const pct=x=>x==null?'—':percentValue(100*x).padStart(5,' ')+'%';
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
if(v.insert&&!v.insert.connected){
 v.insert=v.meter=v.linear=v.preparing=null;
 v.fx=RepriseAudio.fresh();v.studioHistory=[];
}
const fx=v.fx;
const canHear=!!player?.canAudition;
const introPaused=v.page==='intro'&&!!player?.sequenceTrack&&player.isPaused;
const offerPlay=(!canHear&&v.url)||(canHear&&(player.isMuted||introPaused));
const changed=()=>fx.echo||fx.lowpass||fx.muffle||fx.phone||!!fx.band||!!fx.rate||!!fx.bits||fx.pitch!=null||fx.room!==0||fx.eq.some(g=>g!==0);
// Hover is temporary. Keep committed settings independent of the rack
// so leaving the canvas, changing pages and bypass all restore exactly.
let audition=null;
function preview(key,patch){
 if(canHear&&!player.isMuted&&!v.help&&!v.guide.pin&&!v.ignoreHover&&!touch&&mouse.inside)
  audition={key,patch};
}
function setFx(update){
 // A link can restore a solo before the first playback gesture. Clearing
 // or changing it in the silent preview must also update the pending rack.
 if(!canHear){
  if(v.url){Object.assign(fx,update);v.dirty=true;}
  return;
 }
 if(!v.insert?.connected)v.insert=player.audition(RepriseAudio.create);
 if(!v.insert){v.analytics?.action('error:playback',v);return;}
 const settings={...fx,bypass:false,...update};
 v.preview=null;v.insert.rack.apply(settings);
 Object.assign(fx,settings);
 v.dirty=true;
}
function resetFx(){
 v.linkPCM=null;
 v.eqIndex=v.meter=null;
 if(v.insert?.connected)setFx(RepriseAudio.fresh());
 else v.fx=RepriseAudio.fresh();
}
function enableSound(){
 const track=player?.currentTrack||player?.analysisTrack;
 const key=v.id==='demo'?player.repriseTrack:Object.keys(window.PutsTracks||{}).find(k=>window.PutsTracks[k]===track);
 if(player?.audioKind==='preview'||canHear&&(player.isMuted||introPaused))player.unmute();
 // A local pointerdown may already have started this track before the
 // canvas handles the same gesture. Never replace a pending media element.
 else if(!canHear&&v.url&&key&&!player.sequenceTrack)player.selectExample(key,v.id==='demo'?0:at);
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
 v.linkTerm=v.linkBin=v.linkLens=null;v.linkZoom=v.linkSolo=false;
 if(id!=='route')v.route=v.linkRoute=null;
 v.introLight=v.introTrace=v.listenTouch=v.introPin=v.introKey=v.waveComparison=v.introDemo=null;
 if(v.toneLens?.locked)releaseLens();
 v.qualityDetail=false;
 audition=v.hoverBand=v.hoverBin=null;
 stopMonitor();v.guide.pin=null;v.guide.keyboard=false;
 if(fx.pitch!=null||fx.band)setFx({pitch:null,band:null,bypass:fx.bypass});
 v.zoom=v.zoomMove=null;v.probe=v.band=null;
 if(id==='studio'){
  if(v.page!=='studio')v.studioHistory=[];
  studioView('profiles');
 }
 v.page=id;v.caption=v.reveal=null;v.focus=-1;v.drag=null;v.dirty=true;
 if(v.doc)v.doc.since=at;
}
function choose(scene){
 v.initialScene=scene;
 const doc=v.doc??={scene,since:at};
 if(scene!==3)stopMonitor();
 if(scene!==0){v.linkBin=null;v.linkZoom=v.linkSolo=false;releaseProbe();}
 if(scene!==doc.scene){
  doc.outgoing=doc.scene;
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
function progressSince(start,duration){
 const t=a.reducedMotion?1:clamp((now-start)/duration);
 if(t<1)v.animateUntil=max(v.animateUntil||0,start+duration+34);
 return easeScale(t);
}
// Retarget from the visible weights, including midway through a rapid switch.
// Numerical readings and input targets always use the actual selection.
function highlight(id,index,count){
 const states=v.highlights??={};
 let m=states[id];
 if(!m||m.value.length!==count){
  m=states[id]={index,value:Array.from({length:count},(_,i)=>+(i===index))};
 }else if(m.index!==index){
  m.from=m.value.slice();m.index=index;m.start=now;
 }
 if(m.from){
  const u=progressSince(m.start,210);
  for(let i=0;i<count;i++)m.value[i]=m.from[i]*(1-u)+(i===index?u:0);
  if(u===1)m.from=null;
 }
 return m.value;
}
// Resolve a saved frequency against the decoded profile's actual bin groups.
if(q&&(v.linkBin||v.linkZoom||v.linkSolo)){
 if(v.linkBin){
  const {bin,age}=v.linkBin;
  if(v.page==='intro')v.introPin={...displayBand(bin),age,id:'introRidge'};
  else v.probe={...displayBand(bin),locked:true,when:now};
 }
 const selected=v.probe||regions[v.band];
 if(selected&&v.linkZoom)v.zoom=selected;
 if(selected&&v.linkSolo)setFx({band:{lo:selected.lo,hi:selected.hi},bypass:fx.bypass});
 v.linkBin=null;v.linkZoom=v.linkSolo=false;
}
if(canHear&&!v.insert?.connected&&(changed()||v.linkPCM||fx.bypass||!fx.preventClip))setFx({bypass:fx.bypass});
const axisGoal=[{octaves:1,linear:0},{octaves:0,linear:1},{octaves:9/4,linear:0}][v.axis];
const move=v.axisMove,phase=move&&!a.reducedMotion?clamp((now-move.start)/720):1;
const blend=easeScale(phase);
const axisMap=v.axisMap=phase===1?axisGoal:{
 octaves:move.from.octaves*(1-blend)+axisGoal.octaves*blend,
 linear:move.from.linear*(1-blend)+axisGoal.linear*blend
};
if(phase===1)v.axisMove=null;
const frequencyScale=axisMap.linear?(axisMap.octaves?'Mista':'Linear'):'Log';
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
function selectRange(i){
 choose(0);
 magnify(null);
 v.probe=v.hoverBand=null;v.band=i;v.ignoreHover=true;
 if(fx.band){
  const {lo,hi}=regions[i];
  setFx({band:{lo,hi}});
 }
}
function bandSelect(i){
 if(v.zoom){releaseProbe();return;}
 choose(0);v.band=i;v.probe=null;
 if(fx.band)setFx({band:null,bypass:fx.bypass});
 magnify(regions[i]);v.ignoreHover=true;
}
function strip(items,x,y,w,selected,fn,id,ht=max(28,32*scale),accent=ice){
 const step=w/items.length,amount=highlight(id,selected,items.length);
 for(let i=0;i<items.length;i++){
  const px=x+step*i,active=Array.isArray(selected)?selected[i]:i===selected;
  const hover=!touch&&mouse.inside&&mx>=px&&mx<=px+step&&abs(my-y)<ht/2;
  const color=active?(id==='range'?hues[i]:accent):hover?ice:steel,ruleY=y+13*scale;
  text(items[i],px+step/2,y,12.5,color,'center',step-4,'DM, sans-serif',600);
  line(px+3,ruleY,px+step-3,ruleY,'#24404c');
  if(amount[i]>0){
   const half=(step/2-3)*amount[i];
   line(px+step/2-half,ruleY,px+step/2+half,ruleY,id==='range'?hues[i]:accent,2);
  }
  action(Array.isArray(id)?id[i]:id+i,px,y-ht/2,step,ht,()=>fn(i));
  Object.assign(actions.at(-1),{label:items[i],active,cue:'rule',ink:id==='range'?hues[i]:mint,
   mark:{x:px+2,y:y-12*scale,w:step-4,h:26*scale}});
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
function displayBand(i){
 const [from,to]=binRange(clamp(i,0,B-1));
 return {from,to,lo:freq(from),hi:freq(to)};
}
const bandLabel=b=>round(b.lo)+'–'+round(b.hi)+' Hz';
// Hold the picked ridge still under a resting pointer. The music and
// relief keep moving, but the filter changes only when the pointer does.
const previousBin=v.hoverBin;
v.hoverBin=null;
function hoverBin(id,pick){
 let b=previousBin;
 if(mouse.moved||b?.id!==id){
  const i=pick();
  if(i==null)return null;
  b={...displayBand(i),id,locked:false,when:now};
 }
 v.hoverBin=b;
 if(player?.isPlaying)preview('bin'+b.from,{band:b,pitch:null});
 return b;
}
function lockProbe(i){
 choose(0);
 if(fx.band)setFx({band:null,bypass:fx.bypass});
 v.probe={...displayBand(v.axis===2?min(i,31):i),locked:true,when:now};
 v.band=null;v.ignoreHover=true;magnify(v.probe);
 v.dirty=true;
}
const visibleProbe=()=>v.hoverBand==null?(v.hoverBin||v.probe):null;
const ridgePosition=(u,age)=>clamp((u-.028-.212*age)/(.83*(1-.16*age)));
function probeAt(x,y,w,h,summary=false){
 const id=summary?'summaryProbe':'probe';
 const front=x+w*.028;
 const hit=summary?(u,t)=>u>=x&&u<=x+w&&t>=y&&t<=y+h:
  (u,t)=>u>=front&&u<=x+w*.94&&t>=y&&t<=y+h;
 function index(u,t,hover=false){
  if(u==null)return v.probe?.from??min(30,binAt(.45));
  if(summary)return binAt(clamp((u-x)/w)*(v.lens?.span??1)+(v.lens?.start??0));
  const px=(u-x)/w,py=(t-y)/h;
  const onScale=py>=.925&&px<=.858;
  const age=v.gl.pick(px,py,viewAxis,hover&&!onScale?null:0);
  return age==null?null:binAt(lens.start+lens.span*ridgePosition(px,age));
 }

 if(v.hoverBand==null&&travel===1&&!overGuide&&!v.help&&!v.guide.pin&&!v.drag&&!touch&&mouse.inside&&hit(mx,my)&&
    !v.ignoreHover&&phase===1&&v.doc.outgoing==null){
  const b=hoverBin(id,()=>index(mx,my,true));
  // A temporary comparison must not replace a zoom or a latched solo.
  if(!v.zoom&&!v.probe?.locked&&!fx.band)v.probe=b;
 }
 const plot=action(id,x,y,w,h,(u,t)=>v.zoom?releaseProbe():lockProbe(index(u,t)),hit);
 plot.cue='point';
 if(v.hoverBin?.id===id)plot.ink=bandInk(v.hoverBin);
}
function isolate(){
 if(fx.band){setFx({band:null,bypass:fx.bypass});return;}
 if(!canHear){enableSound();return;}
 if(player.isMuted)player.unmute();
 const b=v.probe||regions[v.band??(v.axis===2?0:v.doc.focus??0)];
 choose(0);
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
  // Anchor each label to the same frequency as the ridges move.
  for(let i=3;i<7;i++){
   const region=regions[i],u=localHz(Math.sqrt(region.lo*region.hi));
   if(u<0||u>1)continue;
   const age=.46+(axisMap.linear*(i===3?-.12:i===4?.12:0)),px=x+w*(.028+.83*u*(1-.16*age)+.212*age);
   const py=y+h*(.935-.47*age-.12);
   markers.push({px,py,tw,th,i});
  }
  // Keep one opaque row above the ridges. Reserve room for neighbours
  // on narrow screens and when a scale change brings markers together.
  const step=tw+min(10*scale,w*.025),ty=y+max(th/2,h*.062);
  let limit=x+w-tw/2;
  for(let j=markers.length-1;j>=0;j--){
   const m=markers[j];
   m.tx=clamp(m.px,x+tw/2+j*step,limit);
   m.ty=ty;
   limit=m.tx-step;
  }
  for(const {px,py,tx,i} of markers){
   const region=regions[i];
   const hit=(u,t)=>abs(u-tx)<=tw*.5&&abs(t-ty)<=th*.55||Math.hypot(u-px,t-py)<10*scale;
   if(travel===1&&phase===1&&!overGuide&&!v.help&&!v.guide.pin&&!v.ignoreHover&&!touch&&mouse.inside&&hit(mx,my)){
    v.hoverBand=i;preview('band'+i,{band:region,pitch:null});
   }
   action('guide'+(i-3),tx-tw/2,ty-th/2,tw,th,()=>bandSelect(i),hit);
   Object.assign(actions.at(-1),{label:region.name,active:v.band===i&&!v.probe,ink:bandInk(region)});
  }
  probeAt(x,y,w,h);
  const box=guideLayout();
  probeAt(box.x,box.y+box.h*.228,box.w,box.h*.21,true);
 }
 const selected=v.hoverBand??v.band??(v.axis===2?0:v.doc.focus);
 if(active&&(v.hoverBin||v.hoverBand!=null))v.explained=null;
 const probe=active&&visibleProbe();
 const guide=active&&(v.explained||probe)||regions[selected??0];
 const accent=bandInk(guide);
 const raster=min(p.pixelDensity?.()||1,1190/w,610/h);
 const plate=v.gl.mountains(f,max(2,round(w*raster)),max(2,round(h*raster)),viewAxis,v.floor,guide,v.ranges,v.doc.motionTime);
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
  line(px,axis-4,px,axis+1,active?accent:dim);
  text(hz,px,axis+12*scale,11,active?accent:steel,'center');
  last=px;
 }
 ctx.restore();
 const start=pos(guide.lo),stop=pos(guide.hi);
 if(v.probe?.locked||v.band!=null){
  const locked=v.probe?.locked?v.probe:regions[v.band];
  const a=pos(locked.lo),b=pos(locked.hi);
  for(const px of [a,b])line(px,axis-12*scale,px,axis,ice,1.5*scale);
  dot((a+b)/2,axis-7*scale,3.3*scale,ice);
 }
 line(start,axis-2,stop,axis-2,accent,3);
 dot(start,axis-2,2.2,accent);dot(stop,axis-2,2.2,accent);
 if(guide===probe){
  const center=pos(Math.sqrt(guide.lo*guide.hi));
  line(center,axis-3,center,axis-h*.47,accent+'72',1.2);
  glowPoint(center,axis-3,accent,2.8*scale);
 }
 for(const {px,py,tx,ty,tw,th,i} of markers){
  const hot=selected===i&&!probe,ink=hot?accent:ice;
  line(tx,ty+th/2,px,py,hot?accent:'#90cbce80',(hot?1.4:1)*scale);
  dot(px,py,6*scale,paper);dot(px,py,3.2*scale,ink);
  ctx.beginPath();ctx.roundRect(tx-tw/2,ty-th/2,tw,th,th/2);
  ctx.fillStyle=hot?paper:'#091c26';ctx.fill();
  ctx.strokeStyle=hot?accent:'#68989e';ctx.lineWidth=(hot?1.65:1)*scale;ctx.stroke();
  text(regions[i].name,tx,ty,13,ink,'center',tw-9,undefined,600);
 }
 const ax=x+w*.006,ay=y+h*.9;
 arrow(ax,ay,ax,y+h*.49);
 ctx.save();ctx.translate(ax-8*scale,y+h*.70);ctx.rotate(-PI/2);
 scaleNote(h>245*scale?axisLabel('Potência','Log')+' · dBFS':levelScale,0,0,h*.43,'center',11.5,ice,'power');ctx.restore();
 arrow(x+w*.88,ay,x+w*.951,y+h*.47);
 // Keep the depth label beside its arrow, clear of the moving ridges.
 ctx.save();ctx.translate(x+w*.9155,y+h*.685);ctx.rotate(Math.atan2(-.43*h,.071*w));
 const depth=Math.hypot(.43*h,.071*w);
 scaleNote(timeScale,max(0,(54-depth)/2),max(9,11*scale),max(54,depth),'center',11.5,ice,'seconds');
 ctx.restore();
 const labelY=y+max(h*1.058,h*.949+26*scale);
 arrow(x+w*.61,labelY,x+w*.86,labelY);
 scaleNote(tr('Frequência')+' · '+axisLabel('Hz',frequencyScale),x+w*.59,labelY,w*.55,'right',11.5,ice,'hz');
 // Move the present marker toward the tick row when the depth axis is short.
 const offset=clamp((70-depth)/20);
 text('agora',x+w*(.98+.018*offset),axis+offset*9*scale,11,steel,'right',w*.1);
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
// A short tap commits on release. A drag starting inside a listening
// surface auditions only while held and restores the previous selection.
if(!touch||!mouse.pressed||v.help||v.guide.pin)v.listenTouch=null;
else if(mouse.clicked){
 const x=(mouse.pressNX??mouse.nx)*W,y=(mouse.pressNY??mouse.ny)*H;
 const hit=v.actions?.find(o=>o.hit(x,y));
 v.listenTouch=/^(?:introBand\d|introRidge|speaker(?:\d|Left|Right)|lane\d\d)$/.test(hit?.id)?{x,y}:null;
}
const draggingListen=v.listenTouch&&Math.hypot(mx-v.listenTouch.x,my-v.listenTouch.y)>12*ratio;
const canHoverSpeaker=!v.help&&!v.guide.pin&&!v.ignoreHover&&(!touch||draggingListen)&&mouse.inside&&!v.guide.contains(mx,my);
const drivers=['Subwoofer','Banda larga','Tweeter'];
const speakerTips=[
 'O cone grande desloca mais ar para reproduzir os sons mais graves, como o peso do bumbo.',
 'Um falante de banda larga destaca vozes e também reproduz graves e agudos, com limites nos extremos.',
 'O diafragma pequeno e leve vibra rapidamente para reproduzir pratos e consoantes.'
];
// The three drivers share a baffle. Keep their mounts fixed while
// the diaphragms move with the energy in their respective lanes.
function cabinet(cx,top,w,h){
 const x=cx-w/2,r=w*.155,edge=w*.027;
 // A small, staggered perforation tile keeps the surface still as the
 // cones move. Align its pitch with device pixels to avoid moire.
 const density=ctx.getTransform().a||1;
 const pitch=max(3,round(clamp(w/43,2.5*ratio,4*ratio)*density));
 if(v.grille?.pitch!==pitch){
  const tile=document.createElement('canvas');
  tile.width=tile.height=2*pitch;
  const g=tile.getContext('2d');
  g.fillStyle='#03090f88';
  for(const [u,t] of [[.25,.5],[1.25,.5],[.75,1.5],[1.75,1.5]]){
   g.beginPath();g.arc(u*pitch,t*pitch,pitch*.22,0,2*PI);g.fill();
  }
  v.grille={pitch,pattern:ctx.createPattern(tile,'repeat')};
 }
 ctx.save();
 ctx.translate(x,top);
 const face=ctx.createLinearGradient(0,0,w*.6,h);
 face.addColorStop(0,'#24333f');face.addColorStop(1,'#15232d');
 ctx.beginPath();ctx.roundRect(0,edge,w,h,r);
 ctx.fillStyle='#050b11';ctx.fill();
 ctx.beginPath();ctx.roundRect(0,0,w,h,r);
 ctx.fillStyle=face;ctx.fill();
 ctx.strokeStyle='#42535e';ctx.lineWidth=max(.7,w*.006);ctx.stroke();
 ctx.beginPath();ctx.roundRect(edge,edge,w-2*edge,h-2*edge,r-edge);
 ctx.clip();
 ctx.scale(1/density,1/density);
 ctx.fillStyle=v.grille.pattern;
 ctx.fillRect(0,0,w*density,h*density);
 ctx.restore();
}
// Map nine octaves to visible cycles. Keep emitted fronts travelling at a
// common speed, even when the next note changes pitch or the player pauses.
function driveBand(s,f,power,j){
 const time=v.doc.motionTime,dt=time-s.time;
 const reset=!(dt>=0&&dt<.25);
 if(reset||a.reducedMotion){
  s.fronts=[];s.phase=0;s.level=0;
 }
 s.time=time;
 if(a.reducedMotion||dt===0)return;
 const hz=f.rows.at(-1).driverHz?.[j]||0;
 const level=hz?clamp((db(power)+58)/56)**1.5:0;
 const step=reset?0:dt;
 const attack=max(0,level-s.level);
 s.level=attack>0||reset?level:level+(s.level-level)*Math.exp(-step/.085);
 const cycles=hz?1.9+.65*Math.log2(hz/32):0;
 const advance=cycles*step;
 while(s.fronts.length&&time-s.fronts[0].at>=.64)s.fronts.shift();
 if(level>.08&&(reset||attack>.20&&time-(s.fronts.at(-1)?.at??-1)>.09)){
  s.phase=0;s.fronts.push({at:time,level});
 }else if(advance>0){
  s.phase+=advance;
  while(s.phase>=1){
   s.phase--;
   if(level>.08)s.fronts.push({at:time-s.phase/cycles,level});
  }
 }
}
function wavefronts(s,cx,cy,r,ink,span,lane){
 ctx.save();
 ctx.globalAlpha*=1-s.mute;
 ctx.lineCap='round';
 for(const wave of s.fronts){
  const u=(s.time-wave.at)/.64,radius=r+span*u;
  const arc=Math.asin(min(.86,lane*.39/radius));
  ctx.save();ctx.globalAlpha*=wave.level**.65*(1-u*u)*(.52+.22*s.focus);
  ctx.strokeStyle=ink;ctx.lineWidth=max(1,scale*(1+.55*wave.level));
  ctx.beginPath();ctx.arc(cx,cy,radius,-arc,arc);ctx.stroke();
  // Leave a clear corridor for the driver label and its arrow.
  const gap=Math.asin(min(1,23*scale/radius));
  if(arc>gap){
   ctx.beginPath();ctx.arc(cx,cy,radius,PI-arc,PI-gap);ctx.stroke();
   ctx.beginPath();ctx.arc(cx,cy,radius,PI+gap,PI+arc);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.restore();
}
function driver(cx,cy,r,ink,s){
 const {focus,mute}=s;
 const pulse=s.level*(1-mute)*(.54+.46*Math.cos(2*PI*s.phase));
 const travel=a.reducedMotion?0:pulse*.085;
 ctx.save();ctx.translate(cx,cy);ctx.scale(r,r);
 const ring=(size,shade,weight)=>{
  ctx.beginPath();ctx.arc(0,0,size,0,2*PI);
  ctx.strokeStyle=shade;ctx.lineWidth=weight;ctx.stroke();
 };
 // Fixed mounting lip and rubber surround. Only the diaphragm moves.
 dot(0,0,1.035,'#070d13');
 ring(1.025,'#374752',.014);
 ring(.935,ink,max(.029,.94*ratio/r)+.019*focus);
 const surround=ctx.createLinearGradient(0,-.87,0,.87);
 surround.addColorStop(0,'#36444f');surround.addColorStop(.68,'#16212b');surround.addColorStop(1,'#202c36');
 dot(0,0,.865,surround);
 const rim=.695+.36*travel;
 dot(0,0,rim+.035,'#080e15');
 dot(0,0,rim,ink);
 const cone=ctx.createRadialGradient(0,0,.29,0,0,rim);
 cone.addColorStop(0,'#0a111bc7');cone.addColorStop(.86,'#10172060');cone.addColorStop(1,'#0a111ba6');
 dot(0,0,rim,cone);
 if(r>28*ratio)for(let i=1;i<=4;i++)ring(rim-i*.06,'#10192345',.012);
 const cap=.29+travel;
 dot(0,0,cap+.041,'#0b1018');
 dot(0,0,cap,'#1b242c');
 ring(cap-.012,'#36424a',.018);
 ctx.restore();
}
function rhythmPlot(f,x,y,w,h){
 const legendH=max(13,15*scale);
 scaleNote(axes('→ '+timeScale,'↑ '+levelScale),x,y+legendH*.32,w*.67);
 y+=legendH;h-=legendH;
 const lane=h*.275;
 const boxW=min(h*.30,w*.19);
 const margin=tall?w*.105:0;
 const cx=x+w-margin-boxW*.56;
 const gap=min(83*scale,w*.165);
 const travel=min(boxW*.16+gap,(tall?W:guideLayout().x)-cx-boxW*.4-3*scale);
 w-=boxW*1.06+gap+margin;
 const floorY=j=>y+h*.32+lane*(2-j);
 const centerY=j=>floorY(j)-lane*[.52,.56,.43][j];
 const labelX=x+w+gap/2;
 cabinet(cx,y+h*.065,boxW,h*.833);
 v.speakerHover=null;
 const start=v.doc.motionTime-5,tx=t=>x+w*(t-start)/5;
 const names=['Graves','Médios','Agudos'],values=['32–250 Hz','250–2048 Hz','2048–16384 Hz'];
 if(v.doc.scene===1)for(let j=2;j>=0;j--){
  const hit=(u,t)=>u>=x&&u<=cx+boxW/2&&t>=floorY(j)-lane&&t<floorY(j);
  if(canHoverSpeaker&&hit(mx,my))v.speakerHover=j;
  action('speaker'+j,cx-boxW/2,floorY(j)-lane,boxW,lane,()=>{
   v.speaker=v.speaker===j?null:j;
   v.speakerHover=null;v.ignoreHover=true;
   if(!canHear||player.isMuted)enableSound();
   v.dirty=true;
  },hit);
  Object.assign(actions.at(-1),{label:drivers[j],active:v.speaker===j,cue:'point',ink:hues[j]});
 }
 const selected=v.speakerHover??v.speaker;
 for(let i=0;i<=5;i++){
  const px=x+w*i/5;
  line(px,y+h*.085,px,y+h*.93,'#35535f66');
  text(i===5?'agora':'−'+(5-i)+' s',px,y+h*.97,11,steel,i===0?'left':'center',w*.155);
 }
 // The three envelopes sum to the same band-limited power as the relief.
 // Each completed hop keeps its height while the time axis scrolls.
 const levels=v.rhythmLevels??=new WeakMap();
 const bands=f.rows.map(r=>{
  let sample=levels.get(r);
  if(!sample){
   let top=0;
   for(let b=48;b<B;b++)top+=r.bands[b];
   const power=[r.bass,max(0,r.spectral-r.bass-top),top];
   sample={power,height:power.map(p=>clamp(1+db(p)/72))};
   levels.set(r,sample);
  }
  return sample;
 });
 const positions=f.rows.map(r=>tx(r.end));
 const motion=hues.map((_,j)=>speakerMotion('band'+j,selected==null?0:selected===j?1:-1));
 for(let j=0;j<3;j++){
  const floor=floorY(j),co=hues[j];
  const {focus,mute}=motion[j];
  ctx.save();ctx.globalAlpha*=1-.76*mute;
  line(x,floor,x+w,floor,'#5c889777');
  const trace=gain=>{
   const height=lane*.72*gain;
   for(let i=0;i<bands.length;i++)ctx.lineTo(positions[i],floor-height*bands[i].height[j]);
   ctx.lineTo(x+w,floor-height*bands.at(-1).height[j]);
  };
  const fade=ctx.createLinearGradient(0,floor-lane*.8,0,floor);
  fade.addColorStop(0,co+'77');fade.addColorStop(1,co+'04');
  ctx.beginPath();ctx.moveTo(positions[0],floor);trace(1);
  ctx.lineTo(x+w,floor);ctx.fillStyle=fade;ctx.fill();
  for(let i=1;i<=5;i++){
   ctx.beginPath();trace(i/5);
   ctx.strokeStyle=i===5?co:co+'3c';ctx.lineWidth=i===5?1.6*scale:1;ctx.stroke();
  }
  ctx.restore();
  text(names[j],x+5*scale,floor-lane*.866,12,co,'left',w*.34,headingFont,600);
  if(v.help||selected===j)text(values[j],x+w-4*scale,floor-lane*.866,11,co,'right');
  const cy=centerY(j),r=boxW*[.39,.305,.225][j];
  driveBand(motion[j],f,bands.at(-1).power[j],j);
  ctx.save();
  wavefronts(motion[j],cx,cy,r,co,travel,lane);
  driver(cx,cy,r,co,motion[j]);
  if(v.speaker===j){
   ctx.strokeStyle=ice;ctx.lineWidth=1.6*scale;
   ctx.beginPath();ctx.arc(cx,cy,r+3*scale,0,2*PI);ctx.stroke();
  }
  if(mute){
   ctx.save();ctx.globalAlpha*=.74*mute;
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
 const last=f.attacks.at(-1),age=v.doc.motionTime-last;
 if(!a.reducedMotion&&age<.23){
  ctx.save();ctx.globalAlpha*=1-age/.23;
  line(tx(last),y+h*.08,tx(last),y+h*.92,ice,2*scale);
  ctx.restore();
 }
 for(let j=0;j<3;j++)darkenSignal(x,floorY(j)-lane,w,lane,motion[j].mute);
}
const blue='#9dc7ff',earL='#7dd8ff',earR='#e2b5ff',differenceInk='#f7d36f';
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
  const ink=mode==='side'?differenceInk:mode==='mono'?ice:dir<0?earL:earR;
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
  const ink=dir<0?earL:earR;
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
 const ww=w*(tall?.475:.38),rowH=max(13,17*scale);
 const top=y+max(h*(tall?.265:.115),tall?h*.19+2*rowH:2.2*rowH);
 const cy=y+h*(h<255?.921:.946),axisGap=max(10,min(h*.038,17*scale));
 const bottom=min(y+h*.835,cy-axisGap-(tall?rowH:0)-max(22,23*scale)),span=bottom-top;
 const labelY=top-rowH*1.85;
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
   const x0=u+a*ww,y0=k===3?labelY-rowH*.7:top,bh=k===3?1.4*rowH:span;
   const hit=(px,py)=>px>=x0&&px<u+b*ww&&py>=y0&&py<y0+bh;
   if((draggingListen||armed&&!mouse.pressed)&&!overGuide&&canHoverSpeaker&&hit(mx,my)){
    v.hoverLane=mode;
    if(j&&k!==3)probe={index:pick(my),channel:k};
   }
   action('lane'+j+k,x0,y0,(b-a)*ww,bh,(px,py)=>{
    v.stereoPoint=j&&k!==3?{index:py==null?v.stereoPoint?.index??28:pick(py),channel:k}:null;
    if(!canHear&&!v.url)return;
    if(v.monitor===mode){v.stereoPoint=null;listen(null);}
    else listen(mode);
    v.hoverLane=null;v.ignoreHover=true;
   },hit);
   Object.assign(actions.at(-1),{label:['Esquerda','Diferença','Direita','Mono'][k],active:v.monitor===mode,
    cue:k===3?'rule':'point',ink:[earL,differenceInk,earR,mint][k]});
  }
 }
 if(active)for(const mode of ['left','right']){
  const side=mode==='left'?-1:1;
  const u=cx+side*size*.4025,bw=min(size*.42,max(42*ratio,size*.29)),bh=max(38*ratio,size*.43);
  const hit=(px,py)=>abs(px-u)<=bw/2&&py>=cyHead-bh/2&&py<=cyHead+size*.29+max(9*scale,size*.07);
  if(canHoverSpeaker&&hit(mx,my))v.hoverLane=mode;
  action(side<0?'speakerLeft':'speakerRight',u-bw/2,cyHead-bh/2,bw,bh,px=>{
   if(!canHear&&!v.url)return;
   listen(v.monitor===mode?null:mode);
   v.hoverLane=null;v.ignoreHover=true;
  },hit);
  Object.assign(actions.at(-1),{label:side<0?'Esquerda':'Direita',active:v.monitor===mode,cue:'point',ink:side<0?earL:earR});
 }
 const selected=active&&(v.hoverLane||v.monitor);
 const solo=selected==='left'||selected==='right';
 const motion={};
 for(const side of ['left','right'])motion[side]=speakerMotion(side,!solo?0:selected===side?1:-1);
 listener(f,cx,cyHead,size,selected,motion);
 if(stereo){
  for(const [k,mode] of ['left','right'].entries()){
   const side=k?1:-1,px=cx+side*size*.4025,py=cyHead+size*.29;
   const active=selected===mode,pin=v.monitor===mode,ink=k?earR:earL;
   const r=clamp(size*.067,8*scale,13*scale);
   dot(px,py,r,pin?ink:'#102433');
   ctx.strokeStyle=active?ice:ink;ctx.lineWidth=active?2*scale:scale;
   ctx.beginPath();ctx.arc(px,py,r,0,PI*2);ctx.stroke();
   text(k?'D':'E',px,py,11,pin?paper:ink,'center',r*1.5,mono,700,false);
   if(active||pin)line(px-r*.5,py+r+3*scale,px+r*.5,py+r+3*scale,ice,1.8*scale);
  }
 }
 const monoView=!stereo||selected==='mono';
 const level=p=>clamp((db(p)+66)/66);
 const cursor=probe||(!v.hoverLane&&v.stereoPoint);
 for(let j=0;j<2;j++){
  const u=j?x+w-ww:x,mid=u+ww*.5,radius=ww*.488;
  scaleNote(axes('↔ '+levelScale,j?'↑ '+hzScale:'↓ '+timeScale),u,labelY+rowH,ww);
  text(j?cursor||v.help?'FFT · '+(stereo?'250 ms':'5 s'):'FFT':'Intensidade',u,labelY,14,ice,'left',ww*.6,undefined,600,true,j?'fft':'rms');
  if(j&&stereo)text('▶ Mono',u+ww,labelY,13,monoView?differenceInk:ice,'right',ww*.365);
  else if(v.help||selected)text(j?'Hz':'5 s',u+ww,labelY,12,steel,'right',ww*.32,mono);
  rect(u,top,ww,span,'#07131e99');
  for(let i=0;i<=5;i++)line(u,top+i*span/5,u+ww,top+i*span/5,'#32536199');
  const grad=(dir,c)=>{
   const g=ctx.createLinearGradient(mid,0,mid+dir*radius,0);
   g.addColorStop(0,c+'26');g.addColorStop(1,c+'c4');return g;
  };
  const fills=monoView?[grad(-1,ice),grad(1,ice)]:[grad(-1,earL),grad(1,earR)];
  const series=j?v.stereoBins:f.rows;
  const py=i=>j?bottom-span*(v.groups[i].from+v.groups[i].to)/(2*B):bottom-span*(v.doc.motionTime-series[i].end)/5;
  for(let k=0;k<2;k++){
   const sign=k?1:-1,color=monoView?ice:k?earR:earL;
   ctx.save();ctx.globalAlpha*=monoView?1:selected==='side'?.34:1-.79*motion[k?'right':'left'].mute;
   ctx.fillStyle=fills[k];ctx.beginPath();
   for(let i=0;i<series.length;i++){
    const a=series[i],power=j?a[monoView?3:k*2]:monoView?(a.ll+a.rr+2*a.lr)*.25:k?a.rr:a.ll;
    const length=sign*level(power)*radius;
    if(j){
     const b=v.groups[i],bh=span*(b.to-b.from)/B;
     rect(mid,py(i)-bh*.431,length,bh*.862,fills[k]);
     if(length)rect(mid+length,py(i)-bh*.431,-sign*1.4*scale,bh*.862,color);
    }else{
     ctx.lineTo(mid+length,py(i));
     if(i===series.length-1)ctx.lineTo(mid+length,bottom);
    }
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
     rect(px-delta,t-(j?bh*.5:0),2*delta,bh,differenceInk+'66');
    }
    ctx.lineTo(px,t);
    if(!j&&i===series.length-1)ctx.lineTo(px,bottom);
   }
   ctx.strokeStyle='#07131e';ctx.lineWidth=3.2*scale;ctx.stroke();
   ctx.strokeStyle=differenceInk;ctx.lineWidth=1.45*scale;ctx.stroke();ctx.restore();
  }
  for(const edge of [0,1]){
   const label=j?(edge?'32 Hz':'16 kHz'):(edge?'agora':'−5 s');
   const t=edge?bottom-10*scale:top+10*scale;
   rect(u,t-10*scale,min(56*scale,ww*.34),20*scale,'#07131ec9');
   text(label,u+3*scale,t,10,steel,'left',min(50*scale,ww*.31),mono);
  }
  const axis=bottom+axisGap;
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
   text('E',u,axis,13,earL,'left',ww*.2,mono,600);
   text('Diferença',mid,axis,12,differenceInk,'center',ww*.59,undefined,600);
   text('D',u+ww,axis,13,earR,'right',ww*.2,mono,600);
  }
 }
 if(!monoView){
  const balance=axisLabel('Balanço'),diff=tr('Largura')+' · '+axisLabel('Diferença','Raiz quadrada');
  if(tall)scaleNote(axes(balance,diff),cx,bottom+axisGap+rowH,w,'center',11,differenceInk);
  else{
   const keyY=cyHead+size*.39+rowH*.6;
   scaleNote(balance,cx,keyY,w-2*ww,'center',11,differenceInk);
   scaleNote(diff,cx,keyY+rowH,w-2*ww,'center',11,differenceInk);
  }
 }
 const p=f.side;
 if(!stereo){text('Mono  ·  1 canal',cx,y+h*.946,15,ice,'center');return;}
 const playerReady=canHear&&!player.isMuted;
 if(!canHear&&!v.url){
  text(tr('Mono')+' '+pct(p==null?null:1-p),x,cy,13,earL);
  text('Captura  ·  sem retorno',x+w*.5,cy,12,steel,'center',w*.37);
 }else if(active){
  const bw=min(91*scale,w*.219),gap=5*scale;
  button('listenStereo',playerReady?(changed()&&!fx.bypass?'Original':'Estéreo'):'▶ Estéreo',x,cy,bw,()=>listen(null),!selected&&playerReady);
  button('listenMono',playerReady?'Mono':'▶ Mono',x+bw+gap,cy,bw,()=>listen('mono'),selected==='mono');
 }
 const kept=tr('Mono')+' '+pct(p==null?null:1-p);
 if((canHear||v.url)&&w>480*scale){
  text(kept+'   '+num(f.monoDb,1,6,true)+' dB',x+w*.595,cy,12,earL,'center',w*.325);
  text(tr('Diferença')+' '+pct(p),x+w,cy,13,differenceInk,'right',w*.235);
 }else if(canHear||v.url){
  const separation=min(8.5*scale,h*.035);
  text(kept,x+w,cy-separation,12,earL,'right',w*.5);
  text(tr('Diferença')+' '+pct(p),x+w,cy+separation,12,differenceInk,'right',w*.5,undefined,500,true,'side');
 }else text(tr('Diferença')+' '+pct(p),x+w,cy,12,differenceInk,'right',w*.29,undefined,500,true,'side');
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
 if(offerPlay){
  const title=introPaused?'▶ Tocar':!canHear?'▶ Tocar exemplo':'▶ Ativar som';
  button(id,!canHear&&w<92*scale?'▶ Tocar':title,x,y,w,enableSound,true);
  actions.at(-1).label=title;
 }
}
// Record the wrap of the same phase that drives the dial. Keep each beat
// at its original time even when the tempo estimate changes later.
function wrapped(previous,time){
 return q?.complete&&q.duration&&(v.media?.loop||v.id==='demo')&&
  previous>q.duration-.65&&time<min(.65,q.duration/2)&&time<previous;
}
function observeBeatTrace(time){
 if(thumb||!Number.isFinite(time)||a.pausedRedraw)return;
 let trace=v.beatTrace;
 if(trace&&wrapped(trace.playhead,time)){
  // Carry measured history across the wrap, never infer a beat at zero.
  const shifted=new Map();
  for(const [beat,mark] of trace.markers)if(mark.time!=null)
   shifted.set(beat-q.duration,{...mark,time:mark.time-q.duration});
  trace.markers=shifted;trace.beats=[...shifted.keys()];
  trace.phase=null;trace.playhead=time;
 }
 if(!trace||time<trace.playhead-.04||time-trace.playhead>.6){
  trace=v.beatTrace={beats:[],markers:new Map(),phase:null,playhead:time};
 }
 const {phase}=tempo();
 if(phase!=null&&(trace.phase==null?phase<.12:phase<trace.phase)){
  const period=60/a.rhythm.bpm;
  const beat=time-phase*period;
  if(beat>=0&&beat-(trace.beats.at(-1)??-Infinity)>period*.55){
   trace.beats.push(beat);
   trace.markers.set(beat,{radius:min(.055,period*.17)});
  }
 }
 trace.phase=phase;trace.playhead=time;
 // Wait for live PCM to cover both sides before fixing a marker once.
 for(const [beat,mark] of trace.markers){
  if(mark.time==null&&(q.end>=beat+mark.radius||time>=beat+mark.radius+.04||q.complete))
   mark.time=RepriseProfile.beatColumn(q.rows,beat,mark.radius);
 }
 while(trace.beats[0]<time-5.055)trace.markers.delete(trace.beats.shift());
}
observeBeatTrace(at);
// A mirrored ring keeps the five-second crop contiguous even across a
// wrap. Only new strips cross the worker boundary or touch the canvas.
function spectrumPalette(height,cuts){
 return Array.from({length:height},(_,j)=>{
  const u=(j+.5)/height,i=u<(cuts[1]+cuts[2])/2?1:2;
  const width=min(cuts[i]-cuts[i-1],cuts[i+1]-cuts[i])*.25;
  const t=clamp(.5+(u-cuts[i])/width),mix=t*t*(3-2*t);
  return [1,3,5].map(offset=>{
   const lo=parseInt(hues[i-1].slice(offset,offset+2),16);
   const hi=parseInt(hues[i].slice(offset,offset+2),16);
   return round(lo+(hi-lo)*mix);
  });
 });
}
function acceptSpectrum(view,{first,count,ms},alpha){
 const pending=view.spectrumPending;
 view.spectrumPending=null;view.dirty=true;
 if(!pending||view.spectrum!==pending||first!==pending.end)return;
 const {height,capacity,palette,g,columns}=pending;
 const strip=g.createImageData(count,height),rgba=strip.data;
 for(let j=0;j<height;j++){
  const [red,green,blue]=palette[j];
  let k=(height-1-j)*count*4;
  for(let i=0;i<count;i++){
   rgba[k++]=red;rgba[k++]=green;rgba[k++]=blue;rgba[k++]=alpha[i*height+j];
  }
 }
 const offset=((first%capacity)+capacity)%capacity;
 g.putImageData(strip,offset,0);
 g.putImageData(strip,offset+capacity,0);
 if(offset+count>capacity)g.putImageData(strip,offset-capacity,0);
 pending.end+=count;
 pending.start=max(pending.start,pending.end-capacity);
 // A slow worker must not accumulate PCM behind the visual queue.
 pending.slow=ms>count*650/columns?pending.slow+count:0;
 if(pending.slow>columns*.75)view.spectrumLimit=pending.level-1;
}
function detailedSpectrum(rows,linear,cuts,w,h){
 if(!v.worker){
  if(v.spectrum)dropSpectrum(v);
  return null;
 }
 if(!q.duration&&round(rows[0].start*q.rate)<v.spectrumStart)return null;
 const density=max(1,window.devicePixelRatio||1);
 const large=max(w*density,h*density*1.4);
 const target=large>=1280?3:large>=800?2:large>=420?1:0;
 // A host cap is not evidence that FFT detail is expensive. A stalled
 // worker can still independently lower the limit in acceptSpectrum.
 const sampling=!player.visualPaused&&!document.hidden&&!a.qualitySuspended&&!a.presentationLimit;
 if(v.spectrumLimit!=null){
  const r=v.spectrumRecovery??={limit:v.spectrumLimit,last:now,wait:4000,elapsed:0,frames:0};
  const dt=now-r.last;r.last=now;
  if(r.limit!==v.spectrumLimit){
   if(r.limit>v.spectrumLimit&&r.probe!=null&&now-r.probe<4500)r.wait=min(32000,r.wait*2);
   r.limit=v.spectrumLimit;r.elapsed=r.frames=0;r.probe=undefined;
  }
  if(!sampling||dt>=150||v.spectrumLimit>=target){
   r.elapsed=r.frames=0;
  }else if(dt>0){
   r.elapsed+=dt;r.frames++;
   if(r.elapsed>=r.wait){
    if(r.elapsed/r.frames<=20.4){
     r.probe=now;r.limit=++v.spectrumLimit;
    }
    r.elapsed=r.frames=0;
   }
  }
  // Keep observing cadence even at the native hop resolution.
  if(v.spectrumLimit<0){
   if(v.spectrum)dropSpectrum(v);
   return null;
  }
 }
 const level=min(target,v.spectrumLimit??3);
 let surface=v.spectrum;
 if(!surface||surface.linear!==linear||surface.level!==level){
  // At 48 kHz: 2, 4, 8 or 16 analyses per 1024-sample measurement.
  const step=max(1,round(q.rate/(93.75*2**level)));
  const columns=q.rate/step,height=[432,768,1152,1536][level];
  const capacity=Math.ceil(columns*6);
  // Reuse the backing store on axis changes. No old pixel is drawn
  // until the new buffer covers the requested time range.
  const canvas=surface?.canvas??document.createElement('canvas');
  if(canvas.width!==2*capacity)canvas.width=2*capacity;
  if(canvas.height!==height)canvas.height=height;
  surface=v.spectrum={canvas,g:canvas.getContext('2d'),linear,level,height,step,columns,capacity,
   palette:spectrumPalette(height,cuts),start:0,end:0,slow:0,frames:0,elapsed:0};
 }
 const {columns,step,height,capacity}=surface;
 const from=rows[0].start*columns,to=rows.at(-1).end*columns;
 const first=Math.floor(from+1e-7),last=Math.ceil(to-1e-7);
 if(first<surface.start||first>surface.end+(v.spectrumPending?columns*.5:0)){
  surface.start=surface.end=first;
 }
 // Prefetch a short distance for files. Never predict a live column.
 const targetEnd=q.duration?min(Math.ceil(q.duration*columns),last+Math.ceil(columns*.48)):last;
 if(!v.spectrumPending&&targetEnd>surface.end){
  const count=min(targetEnd-surface.end,Math.ceil(columns*(q.duration ? .32 : .08)));
  v.spectrumPending=surface;
  v.worker.postMessage({detail:{first:surface.end,count,step,height,linear}});
 }
 if(surface.start>first||surface.end<=first||surface.end<last-(q.duration?0:columns*.12))return null;
 const dt=now-surface.last;
 surface.last=now;
 if(!sampling||dt>=150)surface.elapsed=surface.frames=0;
 else if(dt>0){
  surface.frames++;surface.elapsed+=dt;
  if(surface.elapsed>=2000){
   if(surface.elapsed/surface.frames>21)v.spectrumLimit=level-1;
   surface.elapsed=surface.frames=0;
  }
 }
 return {image:surface.canvas,offset:((from%capacity)+capacity)%capacity,
  width:min(to,surface.end)-from,until:min(to,surface.end)/columns};
}

function tempoHistory(f,x,y,w,h){
 const linear=v.tempoScale===1;
 const legend=y+h*.05,hintY=legend+max(23*scale,h*.071);
 const keyY=hintY+max(14,17*scale),top=keyY+max(17,21*scale,h*.055),base=y+h*.89,height=base-top;
 const size=min(6*scale,w*.016),control=min(w*.36,154*scale);
 function marker(px,py){
  ctx.beginPath();ctx.moveTo(px-size,py-size*.8);ctx.lineTo(px+size,py-size*.8);
  ctx.lineTo(px,py+size*.9);ctx.closePath();ctx.fillStyle=ice;ctx.fill();
 }
 text('Espectrograma',x,legend,12,ice,'left',w*.31,undefined,600,true,'spectrogram');
 strip(['Log','Linear'],x+(w-control)/2,legend,control,linear?1:0,i=>{v.tempoScale=i;},'tempoScale',max(24,28*scale),ice);
 const hints=['Cada oitava ocupa o mesmo espaço. Os graves ganham detalhe.','Cada hertz ocupa o mesmo espaço. Os agudos ganham detalhe.'];
 text(hints[linear?1:0],x,hintY,11.5,steel,'left',w,undefined,500,false);
 scaleNote(axes('→ '+timeScale,'↑ '+(linear?axisLabel('Hz'):hzScale),tr('Opacidade quadrática em dB')),x,keyY,w);
 text('Batidas',x+w,legend,12,ice,'right',w*.22,undefined,600,true,'tempo');
 marker(x+w-min(w*.22,ctx.measureText(tr('Batidas')).width)-2*size,legend);
 actions.slice(-2).forEach((item,i)=>{item.label=tr(item.label)+' · '+tr(hints[i]);});
 const gutter=min(w*.18,max(48,62*scale));
 x+=gutter;w-=gutter;
 const end=q.duration&&f!==v.doc.still?at:f.end,tx=t=>x+w*(1-(end-t)/5);
 const cuts=linear?[0,(250-32)/16352,(2048-32)/16352,1]:[0,1/3,2/3,1];
 for(let i=0;i<3;i++){
  const center=base-height*(cuts[i]+cuts[i+1])/2;
  const gap=min(height/4,max(14,17*scale));
  const labelY=min(center,base-(i+.35)*gap);
  text(regions[i].name,x-6*scale,labelY,11.5,hues[i],'right',gutter-8*scale);
 }
 for(const mark of v.beatTrace?.markers.values()||[]){
  if(mark.time>=end-5&&mark.time<=end)marker(tx(mark.time),top-size*1.35);
 }
 const rows=f.rows,n=rows.length,ny=RepriseProfile.spectrumRows;
 const detail=detailedSpectrum(rows,linear,cuts,w,height);
 ctx.save();ctx.beginPath();ctx.rect(x,top,w,height);ctx.clip();
 rect(x,top,w,height,'#06111a99');
 ctx.imageSmoothingEnabled=true;
 const start=tx(rows[0].start),right=tx(f.end);
 // The original measurement is immediately available during a seek, on
 // slower hardware and at the live edge while the next strip is computing.
 if(v.tempoLinear!==linear){
  v.tempoLinear=linear;v.tempoRow=null;v.tempoPalette=null;v.tempoColors=null;
 }
 if(!detail||detail.until<f.end-1e-7){
  const image=v.tempoBase??=document.createElement('canvas');
  if(v.tempoRow!==rows.at(-1)){
   v.tempoRow=rows.at(-1);
   if(image.width<n||image.height!==ny){image.width=max(320,n);image.height=ny;v.tempoPixels=null;}
   const g=image.getContext('2d'),pixels=v.tempoPixels??=g.createImageData(image.width,ny);
   const palette=v.tempoPalette??=spectrumPalette(ny,cuts);
   const cache=v.tempoColors??=new WeakMap();
   const dst=new Uint32Array(pixels.data.buffer);
   for(let i=0;i<n;i++){
    const row=rows[i];
    let column=cache.get(row);
    if(!column){
     column=new Uint32Array(ny);
     const rgba=new Uint8ClampedArray(column.buffer);
     const alpha=linear?row.linearSpectrogram:row.spectrogram;
     for(let j=0;j<ny;j++){
      const k=(ny-1-j)*4;
      rgba[k]=palette[j][0];rgba[k+1]=palette[j][1];rgba[k+2]=palette[j][2];
      rgba[k+3]=alpha[j];
     }
     cache.set(row,column);
    }
    for(let j=0;j<ny;j++)dst[j*image.width+i]=column[j];
   }
   g.putImageData(pixels,0,0,0,0,n,ny);
  }
  v.tempoImage=image;
  const cut=detail?(detail.until-rows[0].start)/(f.end-rows[0].start):0;
  ctx.drawImage(image,n*cut,0,n*(1-cut),ny,start+(right-start)*cut,top,(right-start)*(1-cut),height);
 }
 if(detail){
  v.tempoImage=detail.image;
  ctx.drawImage(detail.image,detail.offset,0,detail.width,detail.image.height,start,top,tx(detail.until)-start,height);
 }
 if(end>f.end)rect(tx(f.end),top,x+w-tx(f.end),height,'#7495a21a');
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
 const showCandidate=pulse.candidate&&round(pulse.live)!==round(bpm);
 if(v.doc.scene===4){
  v.pulseState=bpm?'measured':'waiting';
  v.readout=bpm?num(bpm,0,3)+' BPM':tr('Analisando…');
  if(showCandidate&&bpm)v.readout+=' → '+number(pulse.live,0);
 }
 // Leave room for the phase label between the dial and the spectrogram.
 const radius=tall?min(w*.214,h*.165,h*.202-max(13,16*scale)):min(w*.16,h*.261,max(h*.17,h*.348-max(24,24*scale)));
 const cx=x+w*(tall?.228:.183),cy=y+(tall?min(h*.18,radius+5*scale):h*.301);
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
  text(number(bpm,0),cx,cy+radius*.035,radius*.48/scale,ice,'center',radius*1.55,mono,600,true,'tempo');
  text('BPM',cx,cy-radius*.48,min(19,radius*.165/scale),ice,'center',radius*1.28,undefined,600,true,'tempo');
  if(showCandidate){
   text(number(pulse.live,0),cx,cy+radius*.525,radius*.18/scale,copper,'center',radius*.84,mono,600,true,'tempo');
   const candidate=v.guide.targets.at(-1);
   if(candidate?.id==='tempo')candidate.progress=clamp(pulse.dwell/2.15);
  }
 }
 scaleNote('↻ '+axisLabel('Fase'),cx,cy+radius+max(8,12*scale),w*(tall?.43:.36),'center',11);
 const dir=bpm&&pulse.live&&a.rhythm?.trendReady?a.rhythm.direction:'unknown';
 const [glyph,label,ink]=({accelerating:['↗','Acelerando',mint],decelerating:['↘','Desacelerando',copper],
  steady:['→','Estável',ice]})[dir]||['·','Tendência incerta',steel];
 const trend=glyph+'  '+tr(label);
 const ty=y+h*(tall?.065:.649);
 if(idle&&v.doc.scene===4)offerExample(col,ty,span);
 else text(trend,col+span*.5,ty,tall?14:16,ink,'center',span,undefined,600,true,'trend');
 if(v.doc.scene===4){v.tempoDirection=dir;v.readout+=' · '+tr(label);}
 // These are conversions of the BPM on the dial, not separate measurements.
 const shown=round(bpm);
 const items=[[num(shown?shown/60:null,1,4),'batidas/s'],[num(shown?60000/shown:null,0,4),'ms / batida']];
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
 const doc=v.doc??={scene:v.initialScene,since:at};
 const clockTime=RepriseProfile.observedTime(q,at);
 const hop=RepriseProfile.H/q.rate;
 const loop=wrapped(doc.playhead,at);
 const jump=doc.playhead!=null&&(at<doc.playhead-.001||at-doc.playhead>.8);
 doc.playhead=at;
 if(loop){
  v.loopView??=RepriseProfile.loopWindow(q);
  doc.acrossLoop=!!v.loopView;
  doc.frame=doc.measurement=null;
  if(doc.subject)doc.subject.end-=q.duration;
  doc.since-=q.duration;
 }else if(jump){
  doc.acrossLoop=false;
  doc.since=at;doc.frame=doc.measurement=doc.subject=doc.outgoing=null;
 }
 if(clockTime>=30)doc.acrossLoop=false;
 // At a paused seek to zero allow inspecting the first real file hop.
 const t=q.duration&&!doc.acrossLoop?max(clockTime,q.rows[0]?.end||0):clockTime;
 // Files have a continuous transport. Live PCM arrives in blocks, so only
 // advance the drawing between deliveries, at most one hop if input stops.
 doc.motionTime=q.duration?t:clamp((doc.motionTime??t)+(a.analysisDt||0),t,t+hop);
 doc.time=t;
 // Use the same endpoint tolerance as anatomy. In live mode the next
 // timestamp lands exactly one hop later, modulo floating-point error.
 if(doc.frame&&t>=doc.frame.end-1e-9&&t-doc.frame.end<hop-1e-9)return doc.frame;
 doc.frame=RepriseProfile.anatomy(doc.acrossLoop&&t<5?v.loopView:q,t,5,doc.acrossLoop?-5.1:0);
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
 const listenW=shortSummary?min(96,w*.47):w*.394;
 const listenX=shortSummary?headerEnd-listenW:x+w*.47,listenY=shortSummary?header:y;
 const atY=t=>y+h*t;
 if(v.help||v.hoverBin||v.hoverBand!=null)text(clock(f.start<0?q.duration+f.start:f.start,true)+' – '+clock(f.end<0?q.duration+f.end:f.end,true),x,y,11.5,steel,'left',w*.456,mono);
 if(scene!==0||h>260)line(x,atY(.069),right,atY(.069),'#47697599');
 const probe=visibleProbe();
 function pair(name,value,ink){
  v.readout=tr(name)+' · '+value;
  text(name,x,atY(.16),tall?16:20,ice,'left',w*(probe&&!v.explained?.405:.65),headingFont,600);
  text(value,right,atY(.16),probe?16:tall?19:23,ink,'right',w*(probe?.43:.34),mono);
 }
 if(scene===0){
  const i=v.hoverBand??v.band??(v.axis===2?0:doc.focus??0);
  const region=v.explained||probe||regions[i];
  if(probe&&!v.explained){
   const measured=probe.db=db(readPower(f.mix,region));
   const label=bandLabel(region);
   pair(label,num(measured,1,5)+' dBFS',bandInk(region));
   v.readout=label+' · '+num(measured,1,5)+' dBFS';
  }else{
   const label=tr(region.name)+'  ·  '+region.lo+'–'+region.hi+' Hz';
   const active=regions.indexOf(region);
   const share=pct(active<=2?f.shares?.[active]:f.portions?.[active-3]);
   pair(label,share,bandInk(region));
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
   if(bw>0)rect(u,base-length,bw*.79,length,freq(from)<region.hi&&freq(to)>region.lo?bandInk(region):hues[frequencyIndex(freq((from+to)/2))]+'63');
  }
  line(px(region.lo),base+2,px(region.hi),base+2,bandInk(region),2.5);
  const edges=lens.span<.99&&h>195,keyY=base+max(9,min(h*.066,19*scale));
  if(h>126*ratio)scaleNote(axes('→ '+axisLabel('Hz',frequencyScale),'↑ '+levelScale),x+w/2,keyY,w*(edges?.56:1),'center');
  if(edges){
   const edge=pos=>{
    let l=32,r=16384;
    for(let n=0;n<16;n++){const m=(l+r)/2;if(projectHz(m)<pos)l=m;else r=m;}
    return round((l+r)/2);
   };
   text(edge(lens.start),x,keyY,10,ice);
   text(edge(lens.start+lens.span)+' Hz',right,keyY,10,ice,'right');
  }
  const selected=regions.indexOf(region);
  const gap=min(h*.15,30*scale),floorY=atY(tall?.88:.9);
  const rangeY=min(max(atY(.59),keyY+max(12,14*scale)),floorY-26*ratio);
  // On short screens the two control rows take priority over the instrument hints.
  const hints=gap>18*scale&&floorY-rangeY>gap+max(15*ratio,16*scale);
  const hitH=min(floorY-rangeY,max(28,32*scale));
  strip(['Graves','Médios','Agudos'],x,rangeY,w,selected,selectRange,'range',hints?max(28,2*gap+12*scale):hitH);
  if(hints)['Peso do bumbo','Som da voz','Brilho dos pratos'].forEach((hint,j)=>{
   text(hint,x+w*(j+.5)/3,rangeY+gap,11.5,selected===j?ice:steel,'center',w/3-6,'DM, sans-serif',500,false);
  });
  strip(['Mostrar sons fracos','Só sons fortes'],x,floorY,w,v.floor===78?0:1,id=>{choose(0);v.floor=id?48:78;},'floor',hitH);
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
 // Anchor groups to the audio clock. A rolling window should move existing
 // peaks to the left, not regroup the entire history on every new hop.
 const out=[],hop=round(f.rows[0].start*q.rate/RepriseProfile.H);
 const offset=((hop%stride)+stride)%stride;
 for(let i=0;i<f.rows.length;){
  const end=min(i+stride-(i?0:offset),f.rows.length);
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
  i=end;
 }
 v.envelopes={f,stride,energy,out};
 return out;
}
function energyPie(f,x,y,w,h,seconds,focus,light){
 const fills=hues,labels=hues;
 const shares=f.shares,selected=shares?focus:-1;
 const keyH=min(max(14,17*scale),h*.25),body=min(h*.69,h*.776-keyH);
 const cx=x+w*.214,cy=y+body/2,r=min(w*.182,body*.49);
 let angle=-PI/2;
 for(let i=0;i<3;i++){
  const c=fills[i],end=angle+(shares?.[i]??0)*PI*2;
  const amount=light?.[i+5]??+(focus===i);
  if(end>angle||!shares&&i===0){
   ctx.beginPath();ctx.arc(cx,cy,r*.848,angle,shares?end:angle+PI*2);
   ctx.strokeStyle=shares?c:dim;ctx.lineWidth=r*(.237+.07*amount);ctx.stroke();
  }
  angle=end;
  const row=min(max(10,body*.31),44*scale),ty=cy+(1-i)*row;
  if(light&&amount>0){
   ctx.save();ctx.globalAlpha*=amount;
   dot(x+w*.464,ty,8*scale,c+'32');ctx.restore();
  }
  dot(x+w*.464,ty,(3.2+amount)*scale,c);
  text(regions[i].name,x+w*.50,ty,min(14,row*.88/scale),labels[i],'left',w*.255,undefined,600);
  text(pct(shares?.[i]),x+w,ty,min(15,row*.91/scale),ice,'right',w*.245,mono,600);
 }
 // On tiny rings the adjacent legend already gives all three percentages.
 if(r>=max(27,34*scale)){
  text(selected<0?'Sem sinal':regions[selected].name,cx,cy-r*.19,13,selected<0?steel:labels[selected],'center',r*1.21,undefined,600,false);
  if(shares)text(pct(shares[selected]),cx,cy+r*.189,17,ice,'center',r*1.25,mono,600,false);
 }
 const data=envelopes(f,w,true),bottom=y+h,ht=h*.224;
 const keyY=bottom-ht-keyH*.5;
 scaleNote(tr('Anel')+' · '+axisLabel('%'),cx,keyY,w*.415,'center',11);
 scaleNote(axes('→ '+timeScale,'↑ '+axisLabel('%')),x+w,keyY,w*.56,'right',11);
 rect(x,bottom-ht,w,ht,'#142733');
 // Snap shared edges so the middle fill cannot bleed between adjacent bars.
 let u=round(x+w*max(0,1-f.seconds/seconds));
 for(let i=0;i<data.length;i++){
  const a=data[i],next=round(x+w*(1-(f.end-a.time-a.dt/2)/seconds));
  if(shares&&a.total>1e-10*a.dt){
   const low=ht*a.bass/a.total,high=ht*a.top/a.total;
   rect(u,bottom-ht,next-u,ht,fills[1]);
   rect(u,bottom-low,next-u,low,fills[0]);
   rect(u,bottom-ht,next-u,high,fills[2]);
  }
  u=next;
 }
}
function attackDiagram(f,x,y,w,h,attack,interval){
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
  // Leave the upper row of interval labels clear even for fast attacks.
  line(u,y+.27*h,u,y+.62*h,copper,(1.3+attack)*scale);
  dot(u,y+h*.62,(2.8+attack)*scale,copper);
  if(i){
   const prev=px(times[i-1]);
   const by=y+h*(i%2?.27:.81),ty=by+(i%2?-min(13*scale,h*.27-11):min(12*scale,h*.19));
   ctx.save();ctx.globalAlpha*=.58+.42*interval;
   bracket(prev,u,by,'',mint);ctx.restore();
   if(abs(labels[i]-(prev+u)/2)>2)line((prev+u)/2,by,labels[i],(by+ty)/2,dim);
   text(attackLabel(times[i]-times[i-1]),labels[i],ty,11,mint,'center',min(w/4,32*scale),mono);
  }
 }
 scaleNote('→ '+timeScale+' · ms',x,y,w*.53);
 if(f.attacks.length>times.length)text('Últimos 8 ataques',x+w,y,11,steel,'right');
}
function anatomy(f){
 const doc=v.doc;
 const hint=regions[v.guide.box?.band];
 v.explained=doc.scene===0&&!v.probe?.locked&&!fx.band&&hint&&(v.axis!==2||hint.hi<=512)?hint:null;
 if(v.probe&&!v.probe.locked&&(!mouse.inside||mouse.moved))v.probe=null;
 const scene=doc.scene;
 // Only the destination runs. Redrawing an old chapter here used to change
 // hover previews and leave the stage almost empty between chapters.
 const plotBottom=tall&&scene===0?min(viewH*.49,viewH*.545-16-9*scale):viewH*.49;
 const h=(scene>=3?viewH:tall?plotBottom:viewH*.96)*(scene===0?.91:1);
 ctx.save();
 ({0:spectrumPlot,1:rhythmPlot,3:spatialPlot,4:tempoPlot})[scene](f,left,sky,scene>=3?width:cols,h);
 ctx.restore();
 guide(f,scene);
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
function chapterStory(f,scene){
 if(v.help)return ['Toque nas palavras sublinhadas','Os controles agora mostram explicações. Feche a ajuda com × ou Esc para voltar a explorar.'];
 if(f.quiet)return ['Silêncio neste trecho','As leituras voltam quando houver sinal.'];
 if(scene===0&&!v.explained&&v.hoverBand==null){
  if(fx.band)return ['O que sobrou no filtro?','As bordas do filtro são graduais. O gráfico continua medindo a entrada.'];
  if(v.zoom)return [v.band!=null?regions[v.band].name:'Onde está esse som?','Clique novamente ou fora do gráfico para voltar.'];
  if(v.probe||!v.url&&!canHear)return ['Onde está esse som?','Cada crista é um instante. Escolha um ponto e compare o nível com as barras vizinhas.'];
  if(!canHear&&v.url)return ['Prévia sem som','Toque em ▶ Tocar exemplo. Escolha Voz ou Bumbo e use Isolar banda para ouvir a diferença.'];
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
   if(mode==='side'&&f.side!=null&&f.side<.0001)return ['Canais quase idênticos','O traço central quase some. A média preserva praticamente todo o som.'];
   if(mode==='mono'&&f.side>.9999)return ['Quase tudo se cancela','Os sinais têm sentidos opostos. Em mono, sobra muito pouco som.'];
   if((mode==='left'&&!f.mix.ll)||(mode==='right'&&!f.mix.rr))return [tr(name),tr('Sem sinal')];
   return [tr(hint)+'  ·  '+tr(name),why];
  }
  if(canHear&&!player.isMuted&&changed()&&!fx.bypass)return ['Original  ·  efeitos suspensos','Compare os canais sem efeitos. Eles voltam quando você sair de Estéreo.'];
  return ['Esquerda e direita','Compare os lados nas orelhas ou nos gráficos. O centro revela a diferença.'];
 }
 return tempo().bpm?['Pulso da música','Cada triângulo marca uma batida estimada. Quanto mais próximos os triângulos, mais rápido o pulso.']:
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
 const t=progressSince(state.born,compact?260:320);
 const ease=1-(1-t)**3;
 const [title,why]=state.lines.map(tr);
 ctx.save();
 ctx.globalAlpha*=.42+.58*ease;
 ctx.translate(0,(1-ease)*4*scale);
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
 const h=noteH,y=sky+viewH+4*scale,probe=visibleProbe();
 const target=scene===0&&probe?null:scene===0?[5,6,7][v.band??(v.axis===2?0:v.doc.focus??0)]:scene===1?5+(v.speakerHover??v.speaker??(f.shares?strongest(f.shares):0)):scene===3?11:scene===4?9:null;
 const key=v.help?'help':scene===0&&v.hoverBand!=null?'hover'+v.hoverBand:scene===0&&v.zoom?'zoom'+v.band:scene===0&&v.explained?'hint'+regions.indexOf(v.explained):
  scene===4?'scene4/'+v.pulseState:scene===1?'driver'+(v.speakerHover??v.speaker)+canHear+player?.isMuted:scene===0&&fx.band?'isolate':scene===0&&v.probe?'probe'+v.probe.locked:
  scene===0&&!canHear&&v.url?'preview':'scene'+scene+'/'+(scene===3?(v.hoverLane||v.monitor||'stereo')+canHear+player?.isMuted:scene===0?v.band??(v.axis===2?0:v.doc.focus):null);
 const showTrail=!tall&&(scene===0||scene===3);
 const w=showTrail?min(width*.19,max(121,143*scale)):0,end=left+w;
 const miniH=h-max(12,14*scale);
 if(w){
  const label=scene===3?'↔ '+axisLabel('Balanço'):axes('→ '+axisLabel('s'),'↑ '+levelScale);
  scaleNote(label,left+w/2,y+miniH+6*scale,w,'center',10.5);
 }
 if(w&&scene===3){
  // A horizontal power balance trail, independent of the Side percentage.
  const mid=y+miniH*.5,cx=left+w/2,limit=w*.375;
  text('E',left,mid,11,earL);text('D',end,mid,11,earR,'right');
  line(cx-limit,mid,cx+limit,mid,dim);
  line(cx,mid-h*.21,cx,mid+h*.21,steel,scale);
  const {points}=stereoReading(f);
  for(let j=points.length-1;j>=0;j--){
   const p=points[j],age=f.end-p.time;
   if(age>.94||p.balance==null)break;
   const u=cx+limit*p.balance;
   if(j===points.length-1)glowPoint(u,mid,differenceInk,4*scale);
   else if(!a.reducedMotion){
    ctx.save();ctx.globalAlpha*=.46*(1-age/.94);
    dot(u,mid,3.1*scale*(1-age/.94),p.balance<0?earL:earR);ctx.restore();
   }
  }
 }else if(w){
  const mid=y+miniH*.5;
  const region=v.explained||regions[v.hoverBand??v.band??(v.axis===2?0:v.doc.focus??0)];
  const j=regions.indexOf(region),points=[];
  for(let i=0;i<f.rows.length;i+=3){
   const r=f.rows[i];
   let power=j>2?r.landmarks?.[j-3]:r.bass;
   if(!v.explained&&probe)power=readPower(r,probe);
   else if(j===1||j===2){
    let top=0;
    for(let b=48;b<B;b++)top+=r.bands[b];
    power=j===2?top:max(0,r.spectral-r.bass-top);
   }
   const value=clamp(1+db(power)/66);
   points.push([end-w*(f.end-r.end)/5,mid-miniH*.38*value]);
  }
  line(left,mid,end,mid,dim);
  const reflected=points.map(([x,py])=>[x,2*mid-py]);
  const ink=ctx.createLinearGradient(left,0,end,0);
  const co=bandInk(probe||region);
  ink.addColorStop(0,co+'05');ink.addColorStop(1,co+'55');
  path(points.concat(reflected.reverse()),co,scale,ink);
  if(points.length)glowPoint(...points.at(-1),co,2.7*scale);
 }
 const x=w?end+19*scale:left;
 const canRelease=scene===0&&!!(v.zoom||v.probe?.locked);
 const arrow=target==null&&!canRelease?0:max(26,26*scale);
 if(v.help){
  helpNote=()=>caption(chapterStory(f,scene),key,x,y,right-x-arrow,h);
  return;
 }
 const active=scene===0?probe||v.hoverBand!=null||v.band!=null||v.explained||fx.band:
  scene===1?v.speakerHover!=null||v.speaker!=null:
  scene===3||!tempo().bpm||!!v.beatTrace?.beats?.length;
 const details=active||v.focusId==='explain'||f.quiet;
 if(details)caption(chapterStory(f,scene),key,x,y,right-x-arrow,h);
 else v.caption=null;
 if(canRelease){
  text('×',right-4,y+h*.42,21,ice,'right');
  action('releaseProbe',right-arrow,y,arrow,h,releaseProbe).mark={x:right-arrow,y:y+h*.42-arrow/2,w:arrow,h:arrow};
 }else if(target!=null){
  const linkW=min(width*.59,174*scale),linkX=details?right-arrow:x;
  const label=details?'↗':tr('Abrir medida')+'  ↗';
  text(label,linkX+(details?arrow-2:0),y+h*.42,details?18:13,ice,details?'right':'left',linkW,undefined,600,false);
  action('explain',left,y,details?width:x-left+linkW,h,()=>{v.stat=target;page('stats');}).cue='row';
 }
}
// A measured, scrolling trail. Each point integrates about 250 ms, so a
// transient changes the contour without turning the caption into a ticker.
function stereoTrail(f,idx,x,y,w,h,seconds,legend){
 const cor=idx===10,retained=idx===12;
 const main=retained?mint:copper;
 const field=cor?'Menor correlação':retained?'Menor retenção':'Maior diferença';
 const leftX=x+33*scale,rightX=x+w-5*scale,span=rightX-leftX;
 const top=y+h*.24,bottom=min(y+h*.818,y+h-13*scale);
 legend(axes('→ '+timeScale,'↑ '+axisLabel(cor?'Correlação':'%')),leftX+span*.5,bottom+13*scale,span*.58,'center',11);
 if(!f.mix.stereo||f.quiet){
  text(!f.mix.stereo?'1 canal':'Silêncio',x+w*.5,y+h*.5,17,steel,'center');return;
 }
 const {points}=stereoReading(f);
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
const intervals=['5','30','total'];
function selectWindow(mode){
 if(mode===v.windowMode)return;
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
 const end=recent?.end??0,span=limit===Infinity?end:min(limit,recent.seconds);
 if(doc.acrossLoop&&limit!==Infinity&&end<limit){
  if(limit===5)doc.measurement=recent;
  else if(!doc.measurement||end<doc.measurement.end||end-doc.measurement.end>.08||player?.visualPaused)
   doc.measurement=RepriseProfile.anatomy(v.loopView,end,limit,-limit-.1);
  return {frame:doc.measurement,limit};
 }
 if(doc.acrossLoop&&end<=0)return {frame:v.summary,limit};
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
  ['Ataques','rate','/s',1],['Intervalo','median','ms',0],
  ['Correlação','correlation','',2],['Diferença',s=>s.side==null?null:s.side*100,'%',1],
  ['Soma mono','monoDb','dB',1]
 ];
 const idx=v.stat,small=tall||height/scale<445||viewH<260,span=small?5:metrics.length;
 const start=Math.floor(idx/span)*span;
 // Move the focus within a chart. Only a new scale or time window
 // brings in a new chart. Keep the exact values visible throughout.
 const weights=highlight('metrics',idx,metrics.length);
 const light=weights.map((n,i)=>i===idx?.62+.38*n:.38*n);
 const family=idx<3?0:idx<5?3:idx<8?5:idx<10?8:idx;
 if(v.reveal?.family!==family||v.reveal.mode!==v.windowMode){
  v.reveal={family,mode:v.windowMode,born:now};
 }
 v.reveal.index=idx;
 const arrival=progressSince(v.reveal.born,245);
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
 text(accumulated?(q.duration?'Acumulado':'Histórico'):tr('Últimos')+' '+limit+' s',x1,tableTop+row*.5,13,'#bed6ec','right',w*.29);
 text(q.duration?q.complete?'Faixa':'Lendo…':'Até 60 s',x2,tableTop+row*.5,13,ice,'right');
 for(let i=start;i<min(start+span,metrics.length);i++){
  const [title,key,unit,d]=metrics[i],y=tableTop+(i-start+1)*row,cy=y+row/2;
  function val(s){
   const n=s&&(typeof key==='string'?s[key]:key(s));
   const value=key==='median'?attackLabel(n):key==='centroid'?estimate(n):
    unit==='%'?percentValue(n):number(n,d,key==='correlation');
   return value.padStart(6,' ')+' '+unit;
  }
  if(idx===i){
   const spanLabel=accumulated?tr(q.duration?'Acumulado':'Histórico'):limit===1?tr('Último segundo'):tr('Últimos')+' '+limit+' s';
   const whole=tr(q.duration?q.complete?'Faixa':'Lendo…':'Até 60 s');
   v.readout=[tr(title),spanLabel,val(f),whole,val(all)].join(' · ');
  }
  if(light[i]>0||idx===i){
   const amount=light[i],ink=i>=5&&i<=7?hues[i-5]:ice;
   ctx.save();ctx.globalAlpha*=amount;
   rect(left-4,y,w+8,row,'#233647');ctx.restore();
   if(idx===i)rect(left-4,cy-row*amount/2,2*scale,row*amount,ink);
  }
  line(left,y,x2,y,'#28434a');
  text(title,left+4,cy,fontSize,i>=5&&i<=7?hues[i-5]:idx===i?ice:'#c9d8e1','left',w*.34);
  text(val(f),x1,cy,fontSize,i>=5&&i<=7?hues[i-5]:'#bed6ec','right',w*.285);
  text(val(all),x2,cy,fontSize,ice,'right',w*.32);
  action('stat'+i,left,y,w,row,()=>{v.stat=i;});
  Object.assign(actions.at(-1),{label:title,active:idx===i,cue:'row',ink:i>=5&&i<=7?hues[i-5]:mint});
 }
 const x=tall?left:left+width*.575,y=sky+viewH*(tall?.032:.056),dw=right-x;
 const capH=min((tall?70:85)*scale,viewH*(tall?.17:.34));
 const chartBottom=sky+viewH*(tall?.475:1);
 const h=chartBottom-y-capH-8*scale;
 text(metrics[idx][0],x,y,18,idx>=5&&idx<=7?hues[idx-5]:ice,'left',dw*.56,headingFont,600);
 const elapsed=f?.seconds||0;
 const timerW=min(dw*.43,184*scale);
 text('Analisado',right-timerW,y,12,steel,'left',timerW*.42);
 text(number(elapsed,1)+' '+(accumulated?'s':axisLabel('s')),right,y,12,mint,'right',timerW*.58,mono,500,false);
 if(!accumulated){
  v.scaleLabels.push(tr('Analisado')+' · '+axisLabel('s'));
  const barY=y+min(h*.11,12*scale);
  line(right-timerW,barY,right,barY,'#2d4953',2*scale);
  if(elapsed>0)line(right-timerW,barY,right-timerW+timerW*(limit-elapsed<RepriseProfile.H/q.rate?1:elapsed/limit),barY,mint,2*scale);
 }
 if(!f){
  if(player?.visualPaused||now-v.reveal.born>500)
   text(player?.visualPaused?'Em pausa':'Aguardando áudio',x+dw/2,y+h*.58,16,steel,'center');
  return;
 }
 const legend=scaleNote;
 const keyY=y+max(15,18*scale,h*.136),plotTop=max(y+h*.20,keyY+max(8,9*scale));
 ctx.save();ctx.globalAlpha*=.56+.44*arrival;
 if(idx<=2){
  const data=envelopes(f,dw),base=y+.83*h;
  const range=base-max(plotTop,y+h*.22);
  const px=t=>x+dw*(1-(f.end-t)/seconds),py=p=>base-range*clamp(1+db(p)/48);
  const rms=[],peaks=[];
  for(const item of data){
   const u=px(item.time);rms.push([u,py(item.power)]);peaks.push([u,py(item.peak**2)]);
  }
  for(const d of [-36,-24,-12,0]){
   const t=py(10**(d/10));
   line(x,t,right,t,'#36525c88');
  }
  const peakLight=light[1]+light[2],rmsLight=light[0]+light[2];
  for(const [points,c,amount] of [[peaks,copper,peakLight],[rms,mint,rmsLight]]){
   ctx.save();ctx.globalAlpha*=.65+.35*amount;
   const fill=ctx.createLinearGradient(0,y+h*.2,0,base);
   fill.addColorStop(0,c+'80');fill.addColorStop(1,c+'04');
   path([[points[0][0],base],...points,[points.at(-1)[0],base]],'transparent',0,fill);
   path(points,c,(1.35+.65*amount)*scale);ctx.restore();
  }
  if(!f.quiet){
   const level=py(f.mix.power),peak=py(f.mix.peak**2);
   ctx.save();ctx.setLineDash([4*scale,5*scale]);
   const opacity=ctx.globalAlpha;
   ctx.globalAlpha=opacity*rmsLight;
   line(x,level,right,level,ice);
   ctx.globalAlpha=opacity*peakLight;
   line(x,peak,right,peak,copper);
   ctx.setLineDash([]);
   if(peakLight){
    const i=data.findIndex(r=>r.peak===f.mix.peak);
    if(i>=0)glowPoint(...peaks[i],copper,3.5*scale);
   }
   if(light[2]){
    ctx.globalAlpha=opacity*light[2];
    line(x+dw*.925,peak,x+dw*.925,level,ice,2*scale);
   }
   ctx.restore();
  }
  legend(axes('→ '+timeScale,'↑ '+levelScale),x,keyY,dw*(idx===2?.72:1));
  text('RMS '+num(f.rmsDb,1,6),x,y+h*.99,12,mint,'left',dw*.39);
  text(tr('Pico')+' '+num(f.peakDb,1,6)+' dBFS',right,y+h*.99,12,copper,'right',dw*.57);
  if(idx===2)text('+'+num(f.crest,1,4)+' dB',right,keyY,12,ice,'right');
 }else if(idx<=4){
  const hi=idx===3?f.centroid:f.rolloff85;
  const px=n=>x+clamp(log2(n/32)/9)*dw,cy=y+h*.83;
  const curve=[],cumulative=[[x,cy]],range=cy-plotTop,powerRange=cy-max(plotTop,y+h*.24);let sum=0;
  for(let i=0;i<B;i++){
   const power=f.mix.bands[i];
   curve.push([x+dw*(i+.5)/B,cy-powerRange*clamp(1+db(power)/78)]);
   sum+=power;
   cumulative.push([px(freq(i+1)),cy-range*sum/max(1e-15,f.mix.spectral)]);
  }
  path([[x,cy],...curve,[right,cy]],'transparent',0,blue+'36');
  path(curve,blue,1.7*scale);
  if(light[4]&&f.rolloff85){
   ctx.save();ctx.globalAlpha*=light[4];
   path(cumulative,mint,1.7*scale);
   const u=px(f.rolloff85),level=cy-range*.85;
   ctx.save();ctx.setLineDash([3*scale,3*scale]);
   line(x,level,u,level,mint+'bb');ctx.restore();
   glowPoint(u,level,copper,3.3*scale);ctx.restore();
  }
  if(hi){
   line(px(hi),plotTop,px(hi),cy,copper,(2-light[idx])*scale);
   text((idx===3?estimate(hi):num(hi,0,5))+' Hz',right,keyY,12,ice,'right',dw*.64,mono);
  }
  legend('↑ '+levelScale,x,keyY,dw*.31,'left',11,blue);
  if(idx===4)legend('↑ '+axisLabel('%'),x+dw*.35,keyY,dw*.30,'left',11,mint);
  legend('→ '+hzScale,x+dw/2,y+h*.98,dw*.48,'center',11);
  text('32 Hz',x,y+h*.98,11,steel);text('16 384 Hz',right,y+h*.98,11,steel,'right');
 }else if(idx<=7){
  energyPie(f,x,y+h*.165,dw,h*.81,seconds,idx-5,light);
 }else if(idx<10)attackDiagram(f,x,keyY,dw,min(h*.72,y+h-keyY),light[8],light[9]);
 else stereoTrail(f,idx,x,keyY,dw,y+h-keyY,seconds,legend);
 ctx.restore();
 const noteY=chartBottom-capH+7*scale;
 line(x,noteY-5*scale,right,noteY-5*scale,'#345362');
 caption(metricStory(f,idx,all),'stat'+idx,x,noteY,dw,capH,true);
}
const bands=RepriseAudio.centers;
function editSound(patch){
 rememberSound();
 setFx({...patch,bypass:fx.bypass});
 v.meter=null;
}
function paragraph(str,x,y,w,px=13,shade=steel,maxLines=2,cacheIndex=3){
 const font='500 '+max(9,px*scale)+'px DM, sans-serif',content=tr(str);
 // Reuse layouts across frames for intro, studio and quality captions.
 const cache=v.paragraphs??=[];
 let layout=cache[cacheIndex];
 if(!layout||layout.font!==font||layout.w!==w||layout.content!==content||layout.language!==language){
  ctx.font=font;
  layout=cache[cacheIndex]={font,w,content,language,lines:ui.lines(ctx,content,w)};
 }
 const lines=layout.lines;
 for(let i=0;i<min(lines.length,maxLines);i++){
  const row=i===maxLines-1?lines.slice(i).join(' '):lines[i];
  text(row,rtl?x+w:x,y+i*(px+3)*scale,px,shade,rtl?'right':'left',w,undefined,500,false);
 }
}
function soundActions(){
 const bw=min(width*.308,158*scale);
 button('bypass',fx.bypass?'Aplicar de novo':'Ouvir original',left,base,bw,()=>canHear?setFx({bypass:!fx.bypass}):enableSound(),fx.bypass);
 button('reset','Zerar tudo',left+bw+6*scale,base,bw,resetFx);
 const listen=!canHear&&v.url||player.isMuted&&canHear;
 if(listen)offerExample(right-bw,base,bw,'listen');
 else if(!canHear)text('Captura  ·  sem retorno',right,base,12,steel,'right',bw);
 else text(tr('Player')+' · '+khz(v.insert?.rack.rate),right,base,12,steel,'right',bw);
}
function changeEq(i,gain){
 v.eqIndex=i;
 if(fx.eq[i]===gain)return;
 const eq=fx.eq.slice();eq[i]=gain;editSound({eq});
}
// Stroked 24-unit icons keep the mode names readable without relying on emoji fonts.
function studioIcons(){
 return v.studioIcons??=Object.fromEntries(Object.entries({
  Neutro:'M3 6h7m4 0h7M3 12h7m4 0h7M3 18h7m4 0h7M10 4h4v4h-4zM10 10h4v4h-4zM10 16h4v4h-4z',
  Rock:'M14 2 4 14h7l-1 8 10-12h-7z',
  Bass:'M5 2.5h14v19H5z M12 10a4.5 4.5 0 1 0 .01 0z M11 6h2',
  Pop:'m12 2 3 6.6 7 .9-5.2 5 1.3 7-6.1-3.4-6.1 3.4 1.3-7L2 9.5l7-.9z',
  Voz:'M8.5 6a3.5 3.5 0 0 1 7 0v5a3.5 3.5 0 0 1-7 0z M5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
  Jazz:'M9 18V5l11-2v13M9 9l11-2 M9 18a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0 M20 16a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',
  Seco:'M3 12h4l3-9 4 18 3-9h4',
  Sala:'m3 7 9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10',
  Arena:'M2 9a10 5 0 1 0 20 0 10 5 0 1 0-20 0 M2 9l2 7q8 7 16 0l2-7 M7 12.5l1 6M17 12.5l-1 6',
  Estádio:'M3 11q9 4 18 0l-2 8q-7 4-14 0z M6 12V3l5 2-5 2M15 12V3l5 2-5 2 M10 21v-4h4v4',
  Eco:'M3 9q3 3 0 6M8 6q6 6 0 12M14 3q9 9 0 18',
  'Passa-baixas':'M2 6h8q4 0 6 6l3 7h3 M3 19h2m4 0h2',
  Abafado:'M3 9h4l6-5v16l-6-5H3z M17 10v4m4-3v2',
  Telefone:'M3 4q-1 7 6 14 5 4 10 3l2-5-5-2-2 2q-4-2-6-6l2-2-2-5z'
 }).map(([name,d])=>[name,new Path2D(d)]));
}
function studioIcon(icon,x,y,d,color){
 ctx.save();ctx.translate(x,y);ctx.scale(d/24,d/24);ctx.translate(-12,-12);
 ctx.strokeStyle=color;ctx.lineWidth=1.9;ctx.lineJoin=ctx.lineCap='round';ctx.stroke(icon);ctx.restore();
}
function studioSwitch(item,x,y,d,on,hot,ink=mint){
 item.mark={x:x-d-2*scale,y:y-d/2-2*scale,w:2*d+4*scale,h:d+4*scale};
 item.ink=ink;
 ctx.beginPath();ctx.roundRect(x-d,y-d/2,d*2,d,d/2);
 ctx.fillStyle=on?ink:hot?'#537585':'#304955';ctx.fill();
 dot(x+(on?1:-1)*d*.5,y,d*.36,on?'#092e29':ice);
}
// A filled choice is exclusive within its row. Independent effects use switches.
function studioChoices(items,id,selected,choose,x,y,w,h){
 const step=w/items.length,gap=min(6*scale,step*.06),icons=studioIcons();
 const stack=h>=45*scale,px=max(10,13*scale),icon=min((stack?21:17)*scale,step*.33);
 for(let j=0;j<items.length;j++){
  const title=items[j],u=x+j*step+gap/2,cx=u+(step-gap)/2,cy=y+h/2;
  action(id+j,u,y,step-gap,h,()=>choose(j));
  const item=actions.at(-1),active=j===selected,hot=mouse.inside&&!touch&&item.hit(mx,my);
  Object.assign(item,{label:title,active,radius:7*scale});
  const ink=active||hot?ice:'#b1cbd2';
  ctx.beginPath();ctx.roundRect(u,y,step-gap,h,7*scale);
  ctx.fillStyle=active?'#30465b':hot?'#1e3945':'#122630';ctx.fill();
  if(active){ctx.strokeStyle=ice;ctx.lineWidth=scale;ctx.stroke();}
  const show=stack||step>max(70,84*scale),offset=show&&!stack?icon+5*scale:0;
  const limit=step-gap-offset-6*scale;
  if(show){
   ctx.font='600 '+px+'px DM, sans-serif';
   const move=stack?0:(min(limit,ctx.measureText(ui.label(title)).width)+5*scale)/2;
   studioIcon(icons[title],cx+(rtl?move:-move),cy-(stack?9*scale:0),icon,ink);
  }
  text(title,cx+(rtl?-1:1)*offset/2,cy+(stack?12*scale:0),px/scale,ink,'center',limit,undefined,600,v.help);
 }
}
function eqHint(index,selected,preset,brief){
 const lo=min(...fx.eq),hi=max(...fx.eq);
 if(fx.bypass)return tr('Você ouve o original. Os ajustes estão guardados.');
 if(!fx.preventClip)return tr('Arraste para cima para reforçar ou para baixo para reduzir.');
 if(lo===12)return tr('Tudo no máximo. A compensação reduz o nível geral e a música pode até soar mais baixa.');
 if(hi===-12)return tr('Tudo no mínimo. A música fica bem mais baixa, mas continua audível.');
 if(lo>0)return tr('Com todos os pontos acima de zero, a compensação reduz o nível geral. O timbre também muda.');
 if(hi<0)return tr('Com todos os pontos abaixo de zero, a música perde volume e o timbre muda.');
 if(!selected&&preset>=0)return tr([
  brief?'Arraste para cima para reforçar ou para baixo para reduzir.':
   'Em 0 dB, este ponto não altera a faixa.',
  'Graves e agudos em destaque, com os médios mais recuados.',
  'Mais peso no bumbo e nas notas graves do baixo.',
  'Vozes e melodias ganham destaque sobre os graves.',
  'Menos graves e mais clareza nas palavras.',
  'O contrabaixo ganha corpo e os pratos ganham brilho.'
 ][preset]);
 const gain=fx.eq[index];
 if(v.measureIO&&index===9&&gain>0)return tr('Em 16 kHz, o filtro aplica metade do ganho em dB. A compensação reduz o nível de todas as frequências.');
 if(!gain)return tr(['Peso do bumbo e do baixo.','Calor da caixa, do piano e das guitarras.','Definição das vozes e dos instrumentos.',
  'Ataque das cordas e clareza das palavras.','Ar dos pratos e das consoantes.'][index>>1])+' '+tr('Em 0 dB, este ponto não altera a faixa.');
 const descriptions=[
  ['O grave mais profundo ganha força.','O grave mais profundo fica mais discreto.'],
  ['O bumbo e o baixo ganham impacto.','O bumbo e o baixo perdem impacto.'],
  ['As notas graves ficam mais encorpadas.','As notas graves ficam mais leves.'],
  ['O piano e as guitarras soam mais cheios.','O piano e as guitarras perdem um pouco de corpo.'],
  ['Vozes e violões ganham corpo.','Vozes e violões soam mais finos.'],
  ['A voz se destaca entre os instrumentos.','A voz recua na mistura.'],
  ['As palavras ficam mais nítidas.','As palavras podem ficar menos nítidas.'],
  ['A palhetada e a batida da caixa ficam mais marcadas.','A palhetada e a batida da caixa ficam mais suaves.'],
  ['Os pratos e os sons de “s” se destacam.','Os pratos e os sons de “s” ficam mais suaves.'],
  ['Os agudos ganham brilho e sensação de espaço.','Os agudos perdem um pouco de brilho.']
 ];
 return tr(descriptions[index][gain>0?0:1]);
}
function studioHeading(title,id,x,y,w,limit=w){
 text(title,rtl?x+w:x,y,max(15/scale,19),ice,rtl?'right':'left',limit,headingFont,600,v.help,id);
}
// Studio views share the same rack. Changing the view never changes the sound.
function studioView(view){
 v.studioView=view;v.eqIndex=null;v.drag=null;
 v.focus=-1;v.focusId=null;v.ignoreHover=true;v.dirty=true;
}
function rememberSound(){
 if(v.drag?.edited)return;
 if(v.drag)v.drag.edited=true;
 // EQ arrays are replaced, never modified in place.
 const history=v.studioHistory;
 if(history.length===24)history.shift();
 history.push({...fx});
}
function undoSound(){
 const prior=v.studioHistory.pop();
 if(!prior)return;
 v.eqIndex=v.meter=null;
 if(canHear)setFx({...prior,bypass:fx.bypass});
 else Object.assign(fx,prior,{bypass:fx.bypass});
 v.dirty=true;
}
function studioCompare(x,y,w,h){
 const labels=['Original','Ajustado'],half=(w-4)/2;
 ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fillStyle='#07141e';ctx.fill();
 ctx.strokeStyle='#34505b';ctx.stroke();
 for(let i=0;i<2;i++){
  const original=i===0,on=fx.bypass===original,u=x+2+(rtl?1-i:i)*half;
  action(original?'bypass':'applyStudio',u,y,half,h,()=>{
   if(!on){
    setFx({bypass:original});
    if(!original)v.analytics?.action('bypass',v);
   }
   v.meter=null;
  });
  const item=actions.at(-1),hot=!touch&&mouse.inside&&item.hit(mx,my);
  Object.assign(item,{label:labels[i],active:on,mark:{x:u,y:y+2,w:half,h:h-4}});
  if(on||hot){
   ctx.beginPath();ctx.roundRect(u,y+2,half,h-4,h/2);ctx.fillStyle=on?ice:'#233945';ctx.fill();
  }
  text(labels[i],u+half/2,y+h*.5,max(11/scale,13),on?'#0a1c29':ice,'center',half-6,undefined,600,false);
 }
}
function studioProfiles(profiles,preset,x,y,w,h,z){
 const cols=w<540*z?2:3,rows=6/cols,gap=min(14*z,h*.045,w*.027);
 const cw=(w-gap*(cols-1))/cols,ch=(h-gap*(rows-1))/rows;
 const icons=studioIcons(),order=[0,2,4,1,3,5];
 const spacious=ch>100*z,stack=ch>76*z,described=ch>60*z;
 for(const [i,j] of order.entries()){
  const [icon,gains,name,desc]=profiles[j],on=j===preset;
  const u=x+(rtl?cols-1-i%cols:i%cols)*(cw+gap),top=y+Math.floor(i/cols)*(ch+gap);
  action('preset'+j,u,top,cw,ch,()=>{
   if(on)return;
   editSound({eq:gains.slice()});v.eqIndex=null;
  });
  const item=actions.at(-1),hot=!touch&&mouse.inside&&item.hit(mx,my);
  Object.assign(item,{label:tr(name)+' · '+tr(desc),active:on,radius:min(14*z,ch*.18)});
  ctx.beginPath();ctx.roundRect(u,top,cw,ch,min(14*z,ch*.18));
  ctx.fillStyle=on?'#263c50':hot?'#193541':'#11232e';ctx.fill();
  ctx.strokeStyle=on?ice:hot?'#57828a':'#213844';ctx.lineWidth=(on?1.65:1)*z;ctx.stroke();
  const cx=u+cw/2,cy=top+ch/2,ink=on?ice:ice;
  const iconSize=min(32*z,ch*.24);
  if(stack)studioIcon(icons[icon],cx,top+ch*.245,iconSize,on?ice:'#adccd6');
  const titleY=stack?top+ch*.53:described?top+ch*.30:cy;
  text(name,cx,titleY,max(12/scale,spacious?19:15),ink,'center',cw-(stack?14:32)*z,headingFont,600,false);
  if(described){
   const pad=min(12*z,cw*.05),px=max(10/scale,spacious?13.5:12);
   const cap=tr(desc);
   ctx.font='500 '+max(9,px*scale)+'px DM, sans-serif';
   const multiline=ctx.measureText(cap).width>cw-2*pad&&ch>98*z;
   const lines=multiline?ui.lines(ctx,cap,cw-2*pad):[cap];
   const dy=(px+2)*scale,baseY=top+ch*(stack?.765:.69);
   text(lines[0],cx,baseY-(lines.length>1?dy/2:0),px,'#b1cbd2','center',cw-2*pad,undefined,500,false);
   if(lines.length>1)text(lines.slice(1).join(language==='zh-CN'?'':' '),cx,baseY+dy/2,px,'#b1cbd2','center',cw-2*pad,undefined,500,false);
  }
  if(on){
   const d=min(10*z,ch*.14),a=rtl?u+1.85*d:u+cw-1.85*d,b=stack?top+1.85*d:described?titleY:cy;
   dot(a,b,d,ice);
   path([[a-d*.5,b],[a-d*.15,b+d*.36],[a+d*.52,b-d*.38]],'#092e29',1.7*z);
  }
 }
}
function studioEffects(x,y,w,h,z){
 const rooms=['Som direto, sem reverberação.','Reflexos curtos de uma sala pequena.',
  'O som se espalha e dura mais 1,9 s.','O som parece distante e reverbera por 3,1 s.'];
 const effects=[
  ['echo','Eco','Repete o som três vezes, cada vez mais baixo.'],
  ['lowpass','Passa-baixas','Suaviza os agudos acima de 1,8 kHz.'],
  ['muffle','Abafado','Parece que o som vem de trás da parede.'],
  ['phone','Telefone','Simula o som de uma ligação.']
 ];
 const compact=h<218*z,head=min(34*z,h*.14),roomH=min(92*z,h*.29);
 studioHeading('Ambiente','room',x,y+head*.4,w,w*.33);
 text(rooms[fx.room],rtl?x:x+w,y+head*.4,max(10/scale,13),'#b7d2d9',rtl?'left':'right',w*.65,undefined,500,false);
 studioChoices(RepriseAudio.rooms.map(r=>r.name),'room',fx.room,j=>{
  if(fx.room!==j)editSound({room:j});
 },x,y+head,w,roomH);
 const ey=y+head+roomH+min(30*z,h*.07);
 studioHeading('Efeitos','io',x,ey+head*.4,w,w*.33);
 text('Combine os efeitos que quiser.',rtl?x:x+w,ey+head*.4,max(10/scale,13),'#b7d2d9',rtl?'left':'right',w*.65,undefined,500,false);
 const cols=w>620*z||compact?2:1,gap=cols===1?0:28*z;
 const row=(y+h-ey-head)*cols/4,sw=(w-gap)/cols,d=min(16*z,row*.4),icons=studioIcons();
 const described=row>44*z;
 for(const [i,[key,title,help]] of effects.entries()){
  const on=fx[key],u=x+(rtl?cols-1-i%cols:i%cols)*(sw+gap),top=ey+head+Math.floor(i/cols)*row;
  const cy=top+row/2,pad=4*z;
  action(key,u,top,sw,row,()=>editSound({[key]:!on}));
  const item=actions.at(-1),hot=!touch&&mouse.inside&&item.hit(mx,my);
  Object.assign(item,{label:tr(title)+' · '+tr(help),active:on});
  if(hot)rect(u,top,sw,row,'#9dc7ff0b');
  if(i>=cols)line(u+pad,top,u+sw-pad,top,'#263d47');
  const icon=sw>186*z,indent=pad+(icon?35*z:0),span=sw-indent-pad-2*d-8*z;
  const ink=on?ice:hot?ice:'#d3e6e9',tx=rtl?u+sw-indent:u+indent;
  if(icon)studioIcon(icons[title],rtl?u+sw-pad-12*z:u+pad+12*z,cy,min(row*.58,23*z),on?ice:steel);
  studioSwitch(item,rtl?u+pad+d:u+sw-pad-d,cy,d,on,hot);
  text(title,tx,cy-(described?10*z:0),max(11/scale,16),ink,rtl?'right':'left',span,undefined,600,v.help,'io');
  if(described)text(help,tx,cy+11*z,max(10/scale,13),'#a4bfc9',rtl?'right':'left',span,undefined,500,false);
 }
 return [rooms[fx.room],...effects.filter(([key])=>fx[key]).map(e=>e[1])].map(tr).join(' · ');
}
// Shared frequency columns. The EQ uses the left dB axis and the two
// measured signals use the right dBFS axis, before player volume.
function studioMeter(rack,cx,top,bottom,index){
 if(!v.meter||now-v.lastMeter>41){v.meter=rack.measure();v.lastMeter=now;}
 const signals=v.meter.map(bins=>bands.map((_,i)=>{
  let power=0;
  for(let k=max(0,i*8-4);k<min(B,i*8+4);k++)power+=bins[k];
  return db(power);
 }));
 const [input,output]=signals.map(row=>row.map((d,i)=>[cx[i],top+(bottom-top)*clamp(-d/72)]));
 const values=signals.map(row=>row[index]);
 const delta=values.every(d=>d>-90)?values[1]-values[0]:null;
 const hz=bands[index]<1000?bands[index]+' Hz':bands[index]/1000+' kHz';
 const diff=tr('Diferença')+' · '+hz+'  '+num(delta,1,4,true)+' dB';
 return {input,output,diff,delta};
}
function studioPlot(x,y,w,h,gains,preset,rack){
 const z=max(.76,scale),show=rack&&v.measureIO;
 const cyan='#54dcff',violet='#d29aff',shade=fx.bypass?steel:ice;
 const margin=min(38*z,w*.089),start=x+margin,end=x+w-(show?margin:5*z);
 const step=(end-start)/bands.length,cx=bands.map((_,j)=>start+step*(j+.5));
 const size=max(10/scale,11.5),compact=step<59*z;
 const trimDb=rack?.settings.trimDb||0,lowered=trimDb<-.05;
 const trim=fx.bypass?tr('Original'):!fx.preventClip?tr('Pode saturar'):
  tr('Compensação geral')+' '+number(trimDb,1)+' dB';
 const keyH=max(14,18*z);
 const split=show&&w<643*z,brief=show&&h-keyH<140*z;
 const legendH=show?(brief?16:split?44:24)*z:0;
 const keyY=y+keyH*.42,topTrim=lowered&&(!show||brief);
 if(show&&!brief){
  scaleNote('↑ '+axisLabel('dB','Log'),x,keyY,w*.3,'left',11.5,shade);
  scaleNote('→ '+hzScale,x+w*.5,keyY,w*.37,'center');
  scaleNote('↑ '+levelScale,x+w,keyY,w*.3,'right',11.5,'#b7c8f3');
 }else scaleNote(axes('→ '+hzScale,'↑ '+axisLabel('dB','Log'),show?'↑ '+levelScale:''),x,keyY,topTrim?w*.54:w);
 const trimLabel=lowered?'↓ '+trim:'';
 if(topTrim)text(trimLabel,x+w,keyY,size,lime,'right',w*.45,undefined,600,v.help,'eq');
 y+=keyH;h-=keyH;
 const area=h-legendH,groups=area>146*z&&step>30*z;
 const sy=y+legendH+(groups?34*z:min(11*z,area*.14)),floor=y+h-min(31*z,area*.32);
 // Overlapping boosts can require more than 12 dB of headroom. Keep
 // the pointer's scale fixed until release, then extend only the lower axis.
 const depth=v.drag?.depth??(trimDb< -12.05?24:12);
 const span=floor-sy,gainSpan=span*24/(12+depth),mid=sy+gainSpan/2,dy=g=>mid-gainSpan*g/24;
 const labelY=floor+min(18*z,area*.21);
 const over=!touch&&!v.ignoreHover&&mouse.inside&&my>=y+legendH&&my<=y+h&&mx>=start&&mx<end;
 const focused=v.focus>=0&&/^(eq|ioBand)\d$/.test(v.focusId)?+v.focusId.at(-1):null;
 const selected=v.drag?.j??focused??(over?Math.floor((mx-start)/step):v.eqIndex);
 const index=selected??5,meter=show&&studioMeter(rack,cx,sy,floor,index);
 const levels=meter?meter.diff+' · '+trim:rack?trim:null;
 const checking=v.focus>=0&&v.focusId?.startsWith('ioBand');
 const hint=show&&lowered&&checking?
  tr('A compensação reduz o nível geral. A diferença medida já inclui essa redução.'):
  eqHint(index,selected!=null,preset,w<600*z);
 if(meter){
  const slot=min(87*z,w*.28),keyY=y+(brief?6:10)*z;
  for(const [i,[name,ink]] of [['Ganho',shade],['Entrada',cyan],[fx.bypass?'Original':'Saída',violet]].entries()){
   const u=x+i*slot;
   ctx.save();
   if(i===1)ctx.setLineDash([5*z,6*z]);
   line(u,keyY,u+18*z,keyY,ink,(i===2?2.8:2)*z);
   if(!i)dot(u+9*z,keyY,3.5*z,ice);
   ctx.restore();
   text(name,u+23*z,keyY,size,ink,'left',slot-26*z,undefined,600,v.help,i?'io':'eq');
  }
  if(brief&&span<=68*z&&selected!=null){
   // On a very shallow plot, keep the gain away from the moving traces.
   const g=round(gains[index]);
   text((g>0?'+':'')+g+' dB',x+w,keyY,size,shade,'right',w-3*slot,mono,600,false);
  }
  if(!brief){
   const readY=keyY+(split?20*z:0),u=split?x:x+3*slot,space=x+w-u;
   text(meter.diff,u,readY,size,ice,'left',space*.51,undefined,500,false);
   if(lowered)text(trimLabel,x+w,readY,size,lime,'right',space*.47,undefined,600,true,'eq');
  }
 }
 if(groups)for(const [j,category] of ['Graves','Corpo','Médios','Presença','Brilho'].entries()){
  text(category,start+(j*2+1)*step,y+legendH+10*z,12.5,selected!=null&&j===(selected>>1)?shade:'#adc8d1','center',step*2-5*z,undefined,600,true,['bass','mid','mid','voice','brightness'][j]);
 }
 if(selected!=null)rect(cx[index]-step/2,sy,step,span,shade+'0d');
 const ticks=span>145*z?[12,6,0,-6,-12]:[12,0,-12];
 if(depth>12){
  if(span>145*z)ticks.push(-18);
  ticks.push(-depth);
 }
 for(const g of ticks){
  const py=dy(g);
  line(start,py,end,py,g?'#36536270':'#658890');
  text((g>0?'+':'')+g+(g?'':' dB'),start-5*z,py,size,show?shade:g?steel:ice,'right',margin-6*z,mono,500,!g||v.help,'eq');
  if(show)text((g-12)*72/(12+depth),end+5*z,py,size,'#b7c8f3','left',margin-6*z,mono,500,false);
 }
 if(show&&brief)text('dBFS',x+w,labelY,size,'#b7c8f3','right',margin,mono,500,v.help,'dbfs');
 for(const [j,u] of cx.entries())line(u,sy,u,floor,j===selected?shade+'88':'#58788353',z);
 if(lowered){
  // One uniform gain offset on the dB axis, independent of the dBFS spectra.
  const level=min(floor,dy(trimDb)),drop=level-mid;
  const tint=ctx.createLinearGradient(0,mid,0,level);
  tint.addColorStop(0,lime+'04');tint.addColorStop(1,lime+'23');
  rect(start,mid,end-start,drop,tint);
  line(start,level,end,level,lime,2*z);
  for(const col of [2,5,8]){
   const u=start+col*step,tip=min(5*z,drop*.32);
   if(tip<1.5*z)continue;
   line(u,mid+2*z,u,level-2*z,lime+'a8',1.35*z);
   path([[u-tip,level-tip-2*z],[u,level-2*z],[u+tip,level-tip-2*z]],lime,2*z);
  }
 }
 if(meter){
  const {input,output,delta}=meter;
  ctx.save();ctx.lineJoin='round';
  // The dashed input also exposes the solid output when the signals coincide.
  path(output,violet,2.8*z);
  ctx.setLineDash([5*z,6*z]);
  path(input,paper,3.7*z);path(input,cyan,2.2*z);ctx.restore();
  if(delta!=null){
   const u=cx[index];
   line(u,input[index][1],u,output[index][1],'#b7c8f3aa',z);
   dot(u,output[index][1],4*z,violet);dot(u,input[index][1],3*z,cyan);
  }
 }
 const curve=cx.map((u,i)=>[u,dy(gains[i])]);
 if(show)path(curve,paper,4.8*z);
 else path([[cx[0],mid],...curve,[cx.at(-1),mid]],'transparent',1,shade+'25');
 path(curve,shade,2.2*z);
 for(const [j,[u,py]] of curve.entries()){
  const active=j===selected,g=round(gains[j]),radius=min((active?7:5.7)*z,step*.28);
  const hue=fx.bypass?steel:hues[frequencyIndex(bands[j])];
  if(active)dot(u,py,radius+5*z,hue+'44');
  dot(u,py,radius+2*z,active?ice:paper);dot(u,py,radius,hue);
  if((g||active)&&span>(brief?68:51)*z){
   const label=py+(py<sy+20*z?18:-18)*z,value=(g>0?'+':'')+g;
   if(show||lowered){
    const half=min(step/2-1,(value.length*3.7+3)*z);
    ctx.beginPath();ctx.roundRect(u-half,label-7*z,2*half,14*z,3*z);ctx.fillStyle=paper;ctx.fill();
   }
   text(value,u,label,size,active?hue:ice,'center',step-2,mono,600,false);
  }
  const nearHandle=pos=>abs(pos-py)<=max(15*ratio,12*z);
  action('eq'+j,u-step/2,sy-5*z,step,span+10*z,(_,pos)=>{
   v.eqIndex=j;
   if(pos!=null)v.drag={j,start:pos,gain:fx.eq[j],h:gainSpan,depth,near:nearHandle(pos)};
  });
  const halo=radius+5*z;
  Object.assign(actions.at(-1),{nearHandle,cue:'handle',ink:hue,mark:{x:u-halo,y:py-halo,w:halo*2,h:halo*2}});
 }
 // Tapping any point or label inspects the band without writing a gain.
 if(compact)text('Hz',start-5*z,labelY,size,steel,'right',margin-6*z,mono,500,v.help);
 for(const [j,u] of cx.entries()){
  const n=bands[j],unit=compact?n<1000?n:n/1000+'k':n<1000?n+' Hz':n/1000+' kHz';
  if(show){
   const top=floor+5*z;
   action('ioBand'+j,u-step/2,top,step,y+h-top,()=>{v.eqIndex=j;v.dirty=true;});
   Object.assign(actions.at(-1),{label:tr('Diferença')+' · '+n+' Hz',cue:'rule',ink:hues[frequencyIndex(n)]});
   if(j===index)rect(u-step*.43,top,step*.86,y+h-top,'#a1caff18');
  }
  text(unit,u,labelY,size,j===selected?shade:show?'#c6d8fb':'#a5c2ce','center',step-2,mono,500,false);
 }
 return {hint,levels,note:brief?meter.diff:hint,brief};
}
function studio(){
 if(!canHear&&!v.url){
  text('Escuta disponível no player local',W/2,sky+viewH*.4,20,ice,'center',width);
  text('O som capturado fica fora dos alto-falantes.',W/2,sky+viewH*.54,14,steel,'center',width);
  return;
 }
 if(canHear&&!v.insert?.connected)setFx({bypass:fx.bypass});
 const rack=v.insert?.rack;
 const profiles=[
  ['Neutro',bands.map(()=>0),'Neutro','Sem reforços nem cortes.'],
  ['Rock',[4,5,3,1,-1,-2,1,3,4,3],'Rock','Guitarras e bateria em destaque.'],
  ['Bass',[7,8,6,4,2,0,-1,-1,0,0],'Mais graves','Mais peso na batida e no baixo.'],
  ['Pop',[-2,-1,1,2,3,4,4,3,1,0],'Pop','Destaca a voz e a melodia.'],
  ['Voz',[-6,-5,-4,-2,1,3,5,4,1,-2],'Realçar a voz','Deixa as palavras mais claras.'],
  ['Jazz',[3,3,2,1,0,-1,0,2,3,4],'Jazz','Baixo encorpado e pratos nítidos.']
 ];
 const preset=profiles.findIndex(([,g])=>g.every((n,i)=>fx.eq[i]===n));
 const view=v.studioView,home=view==='profiles',eq=view==='equalizer';
 const z=max(.76,scale),w=min(width,(eq?974:886)*z),x=(W-w)/2;
 const compact=w<560*z,space=bottom-sky;
 if(v.controls==='shown'&&space<(compact?278:198)*z){
  const bw=min(width,290*z);
  button('expandStudio','Ocultar o player e ampliar o Estúdio',(W-bw)/2,sky+space/2,bw,()=>document.getElementById('reprise-toggle').click(),true);
  v.readout=tr('Ocultar o player e ampliar o Estúdio');
  return;
 }
 const h=min(space-12*z,(eq||portrait?720:488)*z),y=sky+(space-h)*.40;
 const small=h<323*z,stack=compact&&!small;
 const head=min((stack?76:78)*z,h*.215),bar=min((stack?97:57)*z,h*.21);
 const bodyY=y+head,bodyH=h-head-bar;
 const tiny=bodyH<170*z,profile=tr(profiles[preset]?.[2]||'Personalizado');
 const effects=+(fx.room!==0)+[fx.lowpass,fx.muffle,fx.phone,fx.echo].filter(Boolean).length;
 const active=changed(),dirty=active||!fx.preventClip||fx.bypass;
 const listen=!canHear||player.isMuted;
 const title=home?'Perfis de som':eq?'Equalizador':'Ambiente e efeitos';
 const titleY=y+head*.295,selectH=min(head*.63,max(30,34*z));
 const compareW=listen?min(156*z,w*.41):min(202*z,w*.47);
 const titleW=w-(listen||active||fx.bypass?compareW+9*z:0);
 text(title,rtl?x+w:x,titleY,max(16/scale,compact?21:26),ice,rtl?'right':'left',titleW,headingFont,600,false);
 const compareX=rtl?x:x+w-compareW;
 if(listen)offerExample(compareX,titleY,compareW,'listen');
 else if(active||fx.bypass)studioCompare(compareX,titleY-selectH/2,compareW,selectH);
 const status=fx.bypass?'Você ouve o original. Selecione Ajustado para ouvir as mudanças.':
  !fx.preventClip?'Sem proteção, os picos acima de 0 dBFS são cortados e o som pode distorcer.':
  home&&preset<0?'Equalizador personalizado. Escolher um perfil troca seus ajustes.':
  home&&rack?.settings.trimDb<-.05?'O volume geral baixou para evitar distorção.':
  home?'Escolha uma opção e ouça a diferença.':
  eq?'Arraste os pontos para ajustar. Toque para consultar.':'';
 if(!tiny&&status)text(status,rtl?x+w:x,y+head*.696,max(11/scale,13.5),fx.bypass?mint:!fx.preventClip?'#ffa6a6':home&&preset>=0&&rack?.settings.trimDb<-.05?lime:'#adc7d0',rtl?'right':'left',w,undefined,500,false);
 let detail='';
 if(home){
  studioProfiles(profiles,preset,x,bodyY,w,bodyH,z);
 }else if(eq){
  const row=rack?min(max(30,39*z),bodyH*.21):0;
  if(rack){
   function toggle(id,title,offset,on,ink,term,run){
    const tw=min(w*.49,220*z),u=rtl?x+w-offset-tw:x+offset,cy=bodyY+row*.43,d=min(15*z,row*.44);
    action(id,u,bodyY,tw,row,run);
    const item=actions.at(-1),hot=!touch&&mouse.inside&&item.hit(mx,my);
    Object.assign(item,{label:title,active:on});
    studioSwitch(item,rtl?u+tw-d:u+d,cy,d,on,hot,ink);
    text(title,rtl?u+tw-2*d-9*z:u+2*d+9*z,cy,max(11/scale,13.5),on?ink:hot?ice:'#b1cbd2',rtl?'right':'left',tw-2*d-12*z,undefined,600,v.help,term);
   }
   toggle('preventClip','Evitar saturação',0,fx.preventClip,lime,'eq',()=>editSound({preventClip:!fx.preventClip}));
   toggle('measureIO',compact?'Entrada e saída':'Mostrar entrada e saída',min(w*.51,220*z),!!v.measureIO,ice,'io',()=>{
    v.measureIO=!v.measureIO;v.meter=null;v.dirty=true;
   });
  }
  const caption=tiny?0:min(44*z,bodyH*.14);
  const {hint,levels,note,brief}=studioPlot(x,bodyY+row,w,bodyH-row-caption,fx.eq,preset,rack);
  if(caption&&(!fx.bypass||brief))paragraph(note,x,bodyY+bodyH-caption*.59,w,max(11/scale,brief?12:13.5),'#c4dbe0',caption<30*z?1:2,4);
  detail=[hint,...fx.eq.map((g,j)=>bands[j]+' Hz '+g+' dB'),levels].filter(Boolean).join(' · ');
 }else detail=studioEffects(x,bodyY,w,bodyH,z);
 const undo=!!v.studioHistory.length;
 const bh=min(max(32,36*z),bar*(stack?.41:.76)),bottomY=y+h-bh/2;
 const navY=stack?bottomY-bar*.48:bottomY;
 const navW=stack?w:min(w*.59,410*z);
 function tool(id,title,offset,bw,cy,run,subtle=false){
  const u=rtl?x+w-offset-bw:x+offset;
  action(id,u,cy-bh/2,bw,bh,run);
  const item=actions.at(-1),hot=!touch&&mouse.inside&&item.hit(mx,my);
  item.label=title;
  const ink=hot?ice:subtle?'#b4ccd3':ice;
  ctx.beginPath();ctx.roundRect(u,cy-bh/2,bw,bh,bh/2);
  ctx.fillStyle=hot?'#1e3c45':subtle?'#0c1a24':'#19313c';ctx.fill();
  const pad=subtle?0:min(16*z,bw*.10),sign=rtl?-1:1;
  text(title,u+bw/2-sign*pad*.42,cy,max(10.5/scale,13.5),ink,'center',bw-pad*2-8*z,undefined,600,false);
  if(!subtle){
   const a=rtl?u+pad:u+bw-pad,d=min(4*z,bh*.16);
   path([[a-sign*d,cy-d],[a,cy],[a-sign*d,cy+d]],ink,1.6*z);
  }
 }
 const gap=min(10*z,w*.018),first=(navW-gap)*.432;
 tool(home?'studioEq':'studioProfiles',home?'Equalizador':'Perfis',0,first,navY,()=>studioView(home?'equalizer':'profiles'));
 const more=home||eq;
 const label=more?tr('Ambiente e efeitos')+(effects?' ('+effects+')':''):'Equalizador';
 tool(more?'studioPane':'studioEq',label,first+gap,navW-first-gap,navY,()=>studioView(more?'effects':'equalizer'));
 const tw=stack?(w-gap)/2:min((w-navW-2*gap)/2,122*z);
 if(undo)tool('studioUndo','Desfazer',w-2*tw-gap,tw,bottomY,undoSound,true);
 if(dirty)tool('reset','Zerar tudo',w-tw,tw,bottomY,()=>{rememberSound();resetFx();},true);
 v.readout=[tr(title),profile,tr(status),detail].filter(Boolean).join(' · ');
}
function finishDrag(){
 if(!v.drag)return;
 if(v.drag.edited)v.analytics?.action('eq'+v.drag.j,v);
 v.drag=null;
}
function dragEq(pos){
 const {j,start,gain,h,near,edited}=v.drag;
 if(!near||!edited&&abs(pos-start)<4*ratio)return;
 changeEq(j,round(clamp(gain+24*(start-pos)/h,-12,12)));
}
// Both diagrams sonify the point under the cursor. The short idle
// release lets the music return even if the pointer stays on the plot.
let sweepPoint=null;
// Both quality screens use the same 30-second ruler, even for a short clip.
function releaseLens(){
 if(v.toneLens)v.toneLens.locked=false;
 v.dirty=true;
}
function toneLens(x,w,yy,ref,overview=false,compactBand=null){
 const rows=q?.rows||[],end=q?.end||0;
 if(v.toneLens?.profile!==q)v.toneLens={profile:q,locked:false};
 const lens=v.toneLens;
 if(v.linkLens!=null&&(end>=v.linkLens||q.complete)){
  if(v.linkLens<=end){
   lens.origin=30*Math.floor(Math.min(v.linkLens,Math.max(0,end-.001))/30);
   lens.seconds=v.linkLens-lens.origin;lens.locked=true;
  }
  v.linkLens=null;
 }
 // Follow the transport even when paused, seeking or using reduced motion.
 // Only an explicit selection holds a different page of the ruler.
 const playhead=clamp(at,0,end);
 const origin=lens.locked?lens.origin:q?.duration?
  30*Math.floor(min(playhead,max(0,end-.001))/30):max(0,end-30);
 const extent=clamp(end-origin,0,30);
 lens.origin=origin;lens.extent=extent;
 lens.seconds=clamp(lens.locked?lens.seconds:playhead-origin,0,extent);
 const keyY=overview?yy(.047):max(yy(.053),yy(.012)+max(12,15*scale));
 const bottom=compactBand?.bottom??yy(.275);
 const top=compactBand?.top??min(bottom-10,max(yy(.084),keyY+max(8,10*scale)));
 const mid=(top+bottom)/2,r=min(43*scale,(bottom-top)*.49);
 if(compactBand||keyY>top-7)describeScale(waveScales);
 else scaleNote(waveScales,x,keyY,w);
 const position=u=>clamp((u-x)/w*30,0,extent);
 action('toneLens',x,top,w*extent/30,bottom-top,u=>{
  // Clicking the offset lens inspects the selected time, not empty space.
  if(u>x+w*extent/30)u=undefined;
  const same=u==null||abs(position(u)-lens.seconds)*w/30<8*scale;
  lens.locked=overview||!lens.locked||!same;
  if(u!=null)lens.seconds=position(u);
  if(overview){v.exampleKhz=0;v.qualityDetail=true;v.focus=-1;v.ignoreHover=true;}
  v.dirty=true;
 });
 Object.assign(actions.at(-1),{label:tr('Lupa do sinal'),active:lens.locked,cue:'point'});
 if(lens.locked&&!overview&&!v.help&&!v.guide.pin&&!overGuide&&mouse.pressed&&mouse.moved&&
    actions.at(-1).hit(mouse.pressNX*W,mouse.pressNY*H))lens.seconds=position(mx);
 const count=max(1,Math.ceil(w/(2*scale)));
 let shape=v.trackShape;
 if(!shape||shape.last!==rows.at(-1)||shape.count!==count||shape.width!==w||shape.origin!==origin){
  const peaks=new Float32Array(count),powers=new Float32Array(count);
  let peak=0;
  for(const row of rows){
   if(row.end<=origin||row.start>=origin+30)continue;
   const i=max(0,Math.floor((row.start-origin)*count/30));
   peak=max(peak,row.peak);peaks[i]=max(peaks[i],row.peak);powers[i]=max(powers[i],row.power);
  }
  shape=v.trackShape={last:rows.at(-1),count,width:w,origin,peaks,powers,peak,extent};
 }
 const px=x+w*extent/30;
 rect(x,top,px-x,bottom-top,'#17394866');
 ctx.save();ctx.beginPath();ctx.rect(x,top,px-x,bottom-top);ctx.clip();
 for(const [values,color] of [[shape.peaks,'#397895'],[shape.powers,ref]]){
  ctx.beginPath();
  for(let i=0;i<count;i++){
   if(!values[i])continue;
   const u=x+w*(i+.5)/count,h=(bottom-top)*.47*(values===shape.peaks?values[i]:Math.sqrt(values[i]))/max(.001,shape.peak);
   ctx.moveTo(u,mid-h);ctx.lineTo(u,mid+h);
  }
  ctx.strokeStyle=color;ctx.lineWidth=w/count*.83;ctx.stroke();
 }
 ctx.restore();
 for(let i=0;i<=6;i++){
  const u=x+w*i/6;
  line(u,top,u,bottom,dim+'66');
  if(!compactBand&&(!portrait||i%2===0))text(number(origin+i*5,0)+' s',u,yy(.314),11,steel,i===0?'left':i===6?'right':'center',w/7,mono,500,false);
 }
 if(!extent)return {wave:()=>.5,t:null,hz:null,scan:0};
 const targetTime=origin+lens.seconds;
 let lo=0,hi=rows.length;
 while(lo<hi){const m=(lo+hi)>>1;if(rows[m].end<=targetTime)lo=m+1;else hi=m;}
 // Across a live gap, the next block does not describe the selected point.
 const next=rows[min(lo,rows.length-1)];
 const row=targetTime>=next?.start?next:null,pcm=row?.lens;
 const wave=u=>{
  if(!pcm?.length)return .5;
  const index=u*q.rate/2000,i=Math.floor(index),f=index-i;
  const value=(pcm[i]||0)*(1-f)+(pcm[i+1]||0)*f;
  return clamp(.5+.47*value/max(.001,row.peak));
 };
 const cursor=x+w*lens.seconds/30;
 // On short clips the glass would hide the entire waveform.
 const offset=extent<10?px-x+r+12*scale:0;
 const cx=clamp(cursor+offset,x+r+3*scale,x+w-r*1.12-3*scale);
 if(offset){
  const control=actions.at(-1),onTrack=control.hit;
  control.hit=(u,t)=>onTrack(u,t)||Math.hypot(u-cx,t-mid)<=r+2*scale;
 }
 if(lens.locked&&playhead>=origin&&playhead<=origin+extent){
  const pos=x+w*(playhead-origin)/30;
  line(pos,top,pos,bottom,copper,1.6*scale);
 }
 // Illustrate samples and levels inside the glass without moving the lens.
 const scan=(targetTime%3)/3;
 const levels=overview&&!a.reducedMotion&&Math.floor(targetTime/3)%2===1;
 const color=lens.locked?ice:levels?copper:mint;
 line(cursor,top,cursor,bottom,paper,4*scale);
 line(cursor,top,cursor,bottom,color,2*scale);
 line(cursor,bottom,cx,mid,color,2*scale);
 dot(cursor,bottom,3*scale,color);
 dot(cx,mid,r+2*scale,color);dot(cx,mid,r,paper);
 line(cx+r*.7,mid+r*.7,cx+r*1.07,mid+r*1.07,color,4*scale);
 // Magnify quiet detail inside the glass only. The plots keep their true scale.
 const values=Array.from({length:65},(_,i)=>wave(i/64));
 const low=min(...values),high=max(...values);
 const gain=min(16,1/max(.001,high-low));
 const detail=value=>(value-(low+high)/2)*gain;
 const gx=u=>cx+r*1.6*(u-.5),gy=value=>mid-r*value;
 path(values.map((value,i)=>[gx(i/64),gy(detail(value))]),levels?ref+'ad':ref,(levels?1.35:1.8)*scale);
 const scanning=scan>0&&!lens.locked&&!a.reducedMotion;
 const focus=scanning?min(7,Math.floor(scan*8)):-1;
 if(levels){
  const steps=[];
  for(let i=0;i<8;i++){
   const sy=gy(round(detail(values[i*8])*6)/6);
   steps.push([gx(i/8),sy],[gx((i+1)/8),sy]);
  }
  path(steps,copper,2.2*scale);
  if(scanning)dot(gx(scan),steps[2*focus][1],3*scale,copper);
 }else if(overview){
  for(let i=0;i<8;i++)dot(gx(i/8),gy(detail(values[i*8])),min(i===focus?4*scale:2.6*scale,r*.09),mint);
 }
 return {wave,t:overview?targetTime:row?.start,hz:row?.peakHz,scan,levels};
}
function qualityPlots(x,w,pw,yy,rate,bits){
 const rx=x+w-pw,compact=yy(1)-yy(0)<270*scale;
 const keyY=max(yy(.507),yy(.469)+max(12,14*scale));
 // A landscape phone with the player open can have under 100 px
 // between the tabs and controls. Reserve space for the actual signal.
 const band=viewH<175?{top:sky+22,bottom:sky+22+max(12,(viewH-48)*.38)}:null;
 const y=band?band.bottom+(viewH<108?6:20):max(yy(compact?.55:.535),keyY+max(9,11*scale));
 const bottom=band?sky+viewH*.925-14:yy(.84),h=max(4,bottom-y);
 const playable=canHear&&player.isPlaying;
 // t spans the same half millisecond in both magnified views.
 const frequency=v.exampleKhz||0;
 const ref='#a6cfff';
 const {wave:signal,t:instant,hz:peakHz,scan}=toneLens(x,w,yy,ref,false,band);
 // The example tones replace only the two diagrams below the recording.
 const wave=frequency?u=>.5-.5*Math.cos(PI*frequency*u):signal;
 const intervals=rate/2000,samples=Math.ceil(intervals);
 // Magnify the vertical spacing only. The audio uses the actual bit depth.
 const steps=bits===32?16:bits===16?8:4;
 const quantize=t=>round(wave(t)*(steps-1));
 const point=(id,start,count,label,position)=>{
  action(id,start,y,pw,h,u=>{
   if(canHear&&player.isPaused)player.toggle();
   else if(!canHear||player.isMuted)enableSound();
   if(u==null)v.keySweep={id,index:0};
  });
  Object.assign(actions.at(-1),{label,count,cue:'point',ink:start===x?ref:copper});
  if(v.help||v.guide.pin||overGuide)return -1;
  if(v.keySweep?.id===id&&v.focusId===id)return min(count-1,v.keySweep.index);
  if(!mouse.inside||(touch?!mouse.pressed:v.ignoreHover)||!actions.at(-1).hit(mx,my))return -1;
  return clamp(position((mx-start)/pw),0,count-1);
 };
 const sample=point('sweepSamples',x,samples,'Ouvir amostras',u=>round(u*intervals));
 const step=point('sweepLevels',rx,steps,'Ouvir níveis de volume',quantize);
 const active=sample>=0||step>=0;
 const level=i=>i/(steps-1);
 const value=sample>=0?wave(sample/intervals):level(step);
 const hz=round(220+220*value);
 if(active&&playable){
  const key=(sample>=0?'sample'+rate+'/'+sample:'level'+bits+'/'+step)+'/'+frequency;
  sweepPoint=v.sweep?.key===key&&!mouse.clicked?v.sweep:{key,hz,gain:sample>=0?.07:.12*(step+1)/steps,until:now+1100,playing:true};
 }
 const hint=active&&!playable?(touch?'Ative o som':'Clique para ouvir'):'Deslize para ouvir';
 const top=band?sky+viewH*.046:yy(.012),titleY=band?y-10:yy(.397),metaY=yy(.469);
 const period=frequency?'T = '+micros(1000/frequency):peakLabel(peakHz);
 const extent=v.toneLens.extent;
 const elapsed=extent>0&&extent<.1?'<'+number(.1):number(extent);
 if(!band)text(tr('Faixa')+' · '+(round(extent*10)<300?elapsed+' / ':'')+'30 s',x,top,14,ref,'left',w*.31,undefined,600);
 const slice=number(.5)+' ms';
 if(!band||!v.toneLens.locked||active)text(instant==null?slice:number(instant,2)+' s → '+slice,x+w/2,top,12,ice,'center',w*.34,mono,500,false);
 const tip=active&&playable?tr('Tom')+' · '+hz+' Hz':active?tr(hint):tr('Fixar lupa');
 if(v.toneLens.locked&&!active){
  const bw=min(w*.29,121*scale);
  button('releaseLens','Soltar lupa',band?x+(w-bw)/2:x+w-bw,top,bw,releaseLens);
 }else if(!band)text(tip,x+w,top,12,active?ice:steel,'right',w*.31,undefined,500,false);
 if(!band||viewH>=108){
  text(tr('Amostragem')+' · '+khz(rate),x,titleY,16,mint,'left',pw,undefined,600,true,'rate');
  text(tr('Resolução')+' · '+bits+' bit',rx,titleY,16,copper,'left',pw,undefined,600,true,'bits');
 }
 const time=sample>=0?'t = '+micros(sample*1e6/rate):samples+' '+tr('Amostras').toLocaleLowerCase(language)+' · Δt = '+micros(1e6/rate);
 if(!band)text(time,x,metaY,12,sample>=0?ice:steel,'left',pw,mono,500,false);
 const levels=bits===32?'Float32':'2'+(bits===8?'⁸':'¹⁶')+' = '+(2**bits).toLocaleString(language)+' '+tr('níveis');
 if(!band){
  text(step>=0?round(value*100)+'% · '+levels:levels,rx,metaY,12,step>=0?ice:steel,'left',pw,mono,500,false);
  scaleNote(waveScales,x,keyY,pw,'left',11);
  scaleNote(waveScales,rx,keyY,pw,'left',11);
 }
 const py=t=>bottom-h*(.04+.92*t);
 const mark=(u,t,c)=>{
  line(u,y,u,bottom,c+'99',1.2*scale);
  dot(u,t,9*scale,c+'44');dot(u,t,5*scale,c);dot(u,t,2.5*scale,paper);
 };
 const curve=[],stairs=[];
 for(let i=0;i<steps;i++){
  const t=py(level(i));
  line(rx,t,rx+pw,t,i===step?copper+'bb':copper+'32',i===step?2*scale:1);
 }
 for(let i=0;i<=4;i++)line(x,py(i/4),x+pw,py(i/4),i===2?dim:'#42687950');
 let prev;
 const count=Math.ceil(pw);
 for(let i=0;i<=count;i++){
  const t=i/count,u=pw*t,k=quantize(t);
  curve.push([x+u,py(wave(t))]);
  if(k!==prev){
   if(i)stairs.push([rx+u,py(level(prev))]);
   stairs.push([rx+u,py(level(k))]);prev=k;
  }
 }
 stairs.push([rx+pw,py(level(prev))]);
 path(curve,ref,2*scale);
 ctx.save();ctx.translate(rx-x,0);path(curve,ref,2*scale);ctx.restore();
 for(let i=0;i<samples;i++){
  const u=x+pw*i/intervals,t=py(wave(i/intervals));
  line(u,y,u,bottom,mint+'33');
  line(u,py(.5),u,t,mint+'bb',2*scale);
  const r=min(4.6*scale,pw/intervals*.34);
  dot(u,t,r+scale,paper);dot(u,t,r,mint);
 }
 if(sample>=0)mark(x+pw*sample/intervals,py(value),mint);
 path(stairs,copper,3*scale);
 if(step>=0&&!v.keySweep)mark(clamp(mx,rx,rx+pw),py(value),copper);
 const captionY=yy(portrait?.896:.93);
 const legend=(frequency?tr('Exemplo')+' · '+frequency+' kHz':tr('Sinal estimado'))+' · '+period;
 const legendWidth=min(w*.33,265*scale);
 if(!portrait&&!band){
  line(x+w/2-legendWidth/2,yy(-.125),x+w/2-legendWidth/2+18*scale,yy(-.125),ref,2*scale);
  text(legend,x+w/2+10*scale,yy(-.125),12,ref,'center',legendWidth-22*scale,mono,500,false);
 }
 if(frequency&&!active&&!v.toneLens.locked&&!a.reducedMotion){
  const i=min(samples-1,Math.floor(scan*samples)),u=i/intervals;
  mark(x+pw*u,py(wave(u)),mint);
  const tx=rx+pw*u;
  line(tx,py(wave(u)),tx,py(level(quantize(u))),ice,2*scale);
  mark(tx,py(level(quantize(u))),copper);
 }
 if(band)return;
 paragraph('Cada ponto é uma medição da onda no tempo.',x,captionY,pw,12,mint,2,4);
 paragraph('Cada degrau amplia o salto entre níveis de volume gravados.',rx,captionY,pw,12,copper,2,5);
}
function prepareConversion(rack){
 if(rack&&v.preparing!==rack){
  v.preparing=rack;v.prepared=false;v.failed=false;
  rack.prepare().then(()=>{if(v.insert?.rack===rack)v.prepared=v.dirty=true;},
   ()=>{if(v.insert?.rack===rack)v.failed=v.dirty=true;});
 }
}
if(v.linkPCM&&v.insert?.connected){
 const rack=v.insert.rack;
 prepareConversion(rack);
 if(v.prepared||v.failed){
  const {rate,bits}=v.linkPCM;v.linkPCM=null;
  if(v.prepared)setFx({rate:rate<rack.rate?rate:0,bits,bypass:fx.bypass});
 }
}
function info(){
 if(canHear&&!v.insert?.connected)setFx({bypass:fx.bypass});
 const rack=v.insert?.rack;
 prepareConversion(rack);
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
  if(rows.length){
   const lens=toneLens(left,width,t=>yy(.039+t*1.19),blue,true);
   text(clock(lens.t,true)+' · '+peakLabel(lens.hz),left,yy(.477),13,mint,'left',width*.42,mono);
   const levels=lens.levels;
   text(levels?'Os degraus mostram os níveis disponíveis.':'Os pontos marcam as capturas do sinal.',right,yy(.477),13,levels?copper:mint,'right',width*.57,undefined,550,false);
   if(!portrait)text(tr('Pico')+' · '+(v.trackShape.peak?num(db(v.trackShape.peak**2),1,6)+' dBFS':'—'),left+width*.37,yy(.477),12,steel,'center',width*.2,mono);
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
  button('qualityDetail','Amostras e bits',right-bw,yy(.92),bw,()=>{v.exampleKhz=0;v.qualityDetail=true;v.ignoreHover=true;v.focus=-1;v.dirty=true;},true);
  v.readout=[name,label,...fields.map(([key,val])=>tr(key)+' '+val)].join(' · ');
  if(changed())soundActions();
  else offerExample(left,base,bw);
  return;
 }
 const playerRate=rack?.rate||q?.rate||48000;
 const selections=[['rate',[0,24000,8000].filter(n=>n<playerRate)],['bits',[0,16,8]]];
 const plotWidth=width*(portrait?.475:.467);
 button('qualityBack','← '+tr('Voltar à faixa'),left,yy(.046),bw,()=>{v.qualityDetail=false;v.focus=-1;releaseLens();});
 const frequencies=[0,1,2,3];
 const selectorWidth=min(plotWidth,300*scale),tonesW=selectorWidth*.75;
 const labelY=yy(.046)-min(21*scale,viewH*.046+8*scale),labelX=right-tonesW/2;
 const gap=min(tonesW*.31,34*scale);
 text('Exemplos',labelX,labelY,11,'#a6cfff','center',gap*2-6*scale,undefined,600,false);
 for(const dir of [-1,1])line(labelX+dir*gap,labelY,labelX+dir*(tonesW/2-4*scale),labelY,'#456373');
 strip(frequencies.map(k=>k?k+' kHz':tr('Faixa')),right-selectorWidth,yy(.046),selectorWidth,frequencies.indexOf(v.exampleKhz||0),i=>{
  v.exampleKhz=frequencies[i];v.keySweep=null;v.dirty=true;
 },'exampleHz',min(44*scale,viewH*.17),'#a6cfff');
 for(let i=1;i<=3;i++)actions.at(i-4).label=tr('Exemplo')+' · '+i+' kHz';
 const active={...fx,...v.linkPCM};
 if(v.prepared&&rack){
  for(let j=0;j<2;j++){
   const [key,values]=selections[j];
   const start=j?right-plotWidth:left;
   strip(values.map(n=>n?j?n+' bit':khz(n):j?'Float32':tr('Player')),start,yy(.925),plotWidth,values.indexOf(fx[key]),i=>{
    setFx({[key]:values[i]});v.ignoreHover=true;
   },key,min(44*scale,viewH*.16),j?copper:mint);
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
 qualityPlots(left,width,plotWidth,t=>yy(.14+t*.75),rate,bits);
 v.readout=[tr('Amostras e bits'),v.exampleKhz?tr('Exemplo')+' · '+v.exampleKhz+' kHz':tr('Faixa'),khz(rate),bits+' bit'].join(' · ');
 soundActions();
}
if(v.pendingStereo){
 const pending=v.pendingStereo;
 if(now>pending.until||v.url&&v.url!==pending.url)v.pendingStereo=null;
 else if(canHear&&loaded&&v.url===pending.url){
  v.pendingStereo=null;currentFrame();listen(pending.mode);
 }
}
ctx.save();
// Snapshot only on a change of view. An interruption starts from the
// visible composite, without running two sets of audio or canvas controls.
const panel=v.page==='anatomy'?'chapter'+(v.doc?.scene??v.initialScene):
 v.page==='info'&&v.qualityDetail?'samples':v.page==='studio'?'studio/'+v.studioView:v.page;
const layout=[W,H,sky,bottom,language,ctx.canvas.width,ctx.canvas.height].join('/');
if(thumb||a.reducedMotion||v.layout!==layout||v.help||window.visualTransition?.active){
 v.fade=null;
}else if(v.panel&&v.panel!==panel){
 const y=navY+navH*(navRows-.5)+1,h=bottom-y;
 if(h>0){
  const src=ctx.canvas,d=min(src.width/W,1920/W,1080/h);
  const image=document.createElement('canvas');
  image.width=max(1,round(W*d));image.height=max(1,round(h*d));
  image.getContext('2d').drawImage(src,0,y*src.height/H,src.width,h*src.height/H,0,0,image.width,image.height);
  v.fade={image,y,h,start:now};
 }
}
v.panel=panel;v.layout=layout;
if(v.fade&&now-v.fade.start>=220)v.fade=null;
if(!v.fade&&v.doc)v.doc.outgoing=null;
const rideOnly=v.page==='route'&&loaded&&v.routeFull;
const brand=window.PutsI18n?.t('Por Dentro do Som')||'Por Dentro do Som';
const helpW=max(27,30*scale);
ctx.font='600 '+max(9,(portrait?19:20)*scale)+'px '+headingFont;
const headingWidth=ctx.measureText(brand).width+14*scale;
const helpX=titleLeft+min(compact?headingWidth:(portrait?194:202)*scale,(headerEnd-titleLeft)*(inline?.216:.61));
const grad=ctx.createRadialGradient(W*.48,H*.48,0,W*.48,H*.48,W*.61);
grad.addColorStop(0,'#112632');grad.addColorStop(1,paper);
if(!rideOnly){
 rect(0,0,W,H,grad);
 text(v.help?'Ajuda':brand,titleLeft,header,portrait?19:20,ice,'left',helpX-titleLeft-9*scale,headingFont,600,false);
 button('help',v.help?'×':'?',helpX,header,helpW,()=>{
  v.help=!v.help;v.guide.pin=null;v.guide.keyboard=false;v.ignoreHover=true;v.introKey=null;
  if(v.help){v.hoverLane=v.speakerHover=null;v.insert?.rack.monitor(speakerModes[v.speaker]??v.monitor??null,!!v.insert?.rack.comparing);}
 },v.help);
}
const sourceLeft=helpX+helpW+10*scale;
const name=(q?.origin==='live'?tr(v.label):player?.currentTrack?.name||v.label?.split(' · ').map(tr).join(' · ')||'PCM').toLocaleUpperCase(language);

const opening=v.page==='intro';
let introFFT;
if(opening){v.speakerHover=null;v.waveComparison=null;}
v.introStart??=now;
const restore=!shortSummary&&changed()&&(v.page==='anatomy'||opening);
// Keep the tab targets stationary when switching between short landscape views.
const actionSpace=shortSummary?min(96,width*.333*.47)+6*scale:restore?112*scale:0;
const navLeft=inline?sourceLeft:left,navRight=inline?headerEnd-actionSpace:right;
if(restore)button('restore','Zerar áudio',headerEnd-102*scale,header,102*scale,resetFx);
if(!rideOnly&&!inline&&(!portrait||compact)&&!shortSummary&&(v.url||loaded)){
 const space=headerEnd-sourceLeft-(restore?112*scale:0);
 if(space>48*scale){
  const file=player?.audioKind==='local'&&document.getElementById('track-title').textContent;
  const limit=Math.floor(space/(max(10*ratio,11*scale)*.62));
  const label=file&&file.length>limit?file.slice(0,limit-1)+'…':file||name;
  text(label,sourceLeft,header,max(10*ratio/scale,11),steel,'left',space,mono,600,false);
 }
}
const currentTab=()=>tabs.findIndex(([id,,scene])=>v.page==='anatomy'?scene===(v.doc?.scene??v.initialScene):v.page===id);
const navIndex=currentTab(),weights=[1.56,1.04,.85,.72,.99,.65,1.55,.86,1.04];
const tabLight=highlight('tabs',navIndex,tabs.length);
if(!rideOnly)for(let j=0;j<tabs.length;j++){
 const [id,title,scene]=tabs[j],selected=j===navIndex;
 const start=portrait&&j>=5?5:0;
 const sum=end=>weights.slice(start,end).reduce((s,n)=>s+n,0);
 const dx=(navRight-navLeft)/sum(portrait&&!start?5:tabs.length),x=navLeft+dx*sum(j),w=weights[j]*dx;
 const y=navY+(start?navH:0),hot=!touch&&mouse.inside&&mx>=x&&mx<x+w&&abs(my-y)<navH/2;
 if(selected||tabLight[j]||hot){
  const strength=(selected?.62:0)+.38*tabLight[j];
  ctx.save();ctx.globalAlpha*=hot?1:strength;
  ctx.beginPath();ctx.roundRect(x+1,y-navH/2,w-2,navH-2,min(7*scale,navH*.22));
  ctx.fillStyle=selected||!hot?'#233647':'#152c3a';ctx.fill();
  const half=w*.34*strength;
  rect(x+w*.5-half,y+navH*.5-2.5*scale,half*2,2*scale,ice);
  ctx.restore();
 }
 text(title,x+w*.5,y,compact?max(portrait?12:13,12*ratio/scale):portrait?12:13,selected||hot?ice:'#b4cbd2','center',w-8,undefined,selected?650:500,v.help||hot,({intro:'shader',info:'rate',route:'route'})[id]);
 action(id,x,y-navH/2,w,navH,()=>activateTab(id,scene));
 Object.assign(actions.at(-1),{label:title,active:selected,radius:min(7*scale,navH*.22),
  mark:{x:x+1,y:y-navH/2,w:w-2,h:navH-2}});
}
// A single selection drives all three panels. A hover never overwrites
// a pinned choice, and the automatic cue never enters the audio path.
function listenMark(x,y,r,ink,on){
 ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.strokeStyle=ctx.fillStyle=ink;
 ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=.15;
 ctx.beginPath();ctx.moveTo(-.86,-.29);ctx.lineTo(-.49,-.29);ctx.lineTo(-.02,-.7);ctx.lineTo(-.02,.7);
 ctx.lineTo(-.49,.29);ctx.lineTo(-.86,.29);ctx.closePath();if(on)ctx.fill();else ctx.stroke();
 for(const d of [.52,.89]){ctx.beginPath();ctx.arc(-.03,0,d,-.73,.73);ctx.stroke();}
 ctx.restore();
}
// A new focus starts at the currently visible blend, including when
// someone moves across several bands before the previous fade finishes.
function introLight(band){
 const light=v.introLight??={mask:new Float32Array(B*4),from:new Float32Array(B*4),
  target:new Float32Array(B*4),amount:0,revision:0,at:-Infinity};
 if(band?.lo!==light.lo||band?.hi!==light.hi){
  light.previous=light.marker;
  light.marker=band?{position:clamp(log2(Math.sqrt(band.lo*band.hi)/32)/9),ink:bandInk(band)}:null;
  light.lo=band?.lo;light.hi=band?.hi;
  light.from.set(light.mask);light.target.fill(0);
  light.start=light.amount;light.at=now;
  if(band){
   const color=bandInk(band);
   const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
   for(let i=0;i<B;i++)if(freq(i+.5)>=band.lo&&freq(i+.5)<band.hi){
    light.target.set(rgb,4*i);light.target[4*i+3]=1;
   }
  }
 }
 if(light.at!==-Infinity){
  const duration=band?205:265;
  const t=light.blend=a.reducedMotion?1:easeScale(clamp((now-light.at)/duration));
  light.amount=light.start+((band?1:0)-light.start)*t;
  for(let i=0;i<light.mask.length;i++)light.mask[i]=light.from[i]+(light.target[i]-light.from[i])*t;
  light.revision++;
  if(t<1)v.animateUntil=max(v.animateUntil||0,light.at+duration+20);
  else{light.at=-Infinity;light.previous=null;}
 }
 return light;
}
// Same signed peak reduction as the idle waveform. Opposite channels
// stay visible and the player keeps its original channel routing.
function tracePeaks(channels,out){
 const [left,right]=channels;
 for(let i=0;i<out.length;i++){
  let peak=0;
  for(let j=8*i;j<8*i+8;j++){
   const s=abs(left[j])>=abs(right[j])?left[j]:right[j];
   if(abs(s)>abs(peak))peak=s;
  }
  out[i]=peak;
 }
}
function introWave(row,x,y,w,h,band,mode,ink,ready){
 const samples=ready&&band&&v.insert?.rack?.readWave();
 const matched=samples&&(mode?samples.mode===mode:!samples.mode&&samples.band?.lo===band.lo&&samples.band.hi===band.hi);
 v.waveComparison=matched?samples:null;
 const trace=v.introTrace??={source:new Float32Array(128),filtered:new Float32Array(128),tail:new Float32Array(128)};
 if(matched){
  // Fade the previous trace separately. Blending the samples themselves
  // would draw a signal that was never present at either tap.
  if(trace.ink&&trace.ink!==ink&&trace.visible&&!a.reducedMotion){
   trace.tail.set(trace.filtered);trace.prior=trace.ink;trace.at=now;
  }
  tracePeaks(samples.source,trace.source);
  tracePeaks(samples.filtered,trace.filtered);
  trace.ink=ink;
 }
 const mix=speakerMotion('introTrace',matched?1:0).focus;
 const mid=y+h/2,amp=h*.455;
 function curve(values,gain){
  ctx.beginPath();
  for(let k=0;k<values.length;k++)ctx.lineTo(x+w*k/(values.length-1),mid-clamp(values[k]*gain,-.46*h,.46*h));
 }
 line(x,mid,x+w,mid,'#3e5667',1);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 if(row.wave){
  const g=ctx.createLinearGradient(x,y,x,y+h);
  g.addColorStop(0,'#def4fc44');g.addColorStop(.5,'#8dbacc12');g.addColorStop(1,'#def4fc44');
  curve(matched?trace.source:row.wave,matched?amp:amp/127);
  ctx.globalAlpha*=1-.71*mix;ctx.strokeStyle='#d4ebf5';ctx.lineWidth=max(1,(1.55-.53*mix)*scale);ctx.stroke();
  ctx.lineTo(x+w,mid);ctx.lineTo(x,mid);ctx.closePath();ctx.fillStyle=g;ctx.fill();
 }
 ctx.restore();
 function filtered(values,tone,alpha){
  ctx.save();ctx.globalAlpha*=alpha;ctx.lineJoin='round';ctx.lineCap='round';
  curve(values,amp);
  ctx.strokeStyle=tone+'24';ctx.lineWidth=7*scale;ctx.stroke();
  ctx.strokeStyle=tone;ctx.lineWidth=max(1.4,2.15*scale);ctx.stroke();
  ctx.lineTo(x+w,mid);ctx.lineTo(x,mid);ctx.closePath();ctx.fillStyle=tone+'25';ctx.fill();
  ctx.restore();
 }
 trace.visible=mix>0&&!!trace.ink;
 if(trace.visible){
  const t=trace.prior&&!a.reducedMotion?easeScale(clamp((now-trace.at)/145)):1;
  if(t<1)filtered(trace.tail,trace.prior,(1-t)*mix);
  else trace.prior=null;
  filtered(trace.filtered,trace.ink,t*mix);
 }
 return trace.visible?mix:0;
}
// Cubic links split the input into frequency regions. A short moving
// highlight follows the selected path; no change to timing or playback.
function fftLink(x,y,xx,yy,co,focus,mute,phase){
 const dx=xx-x,dy=yy-y;
 ctx.save();ctx.lineCap='round';
 ctx.globalAlpha*=(.45+.43*focus)*(1-.76*mute);
 ctx.beginPath();ctx.moveTo(x,y);
 ctx.bezierCurveTo(x+.53*dx,y,xx-.53*dx,yy,xx,yy);
 ctx.strokeStyle=co;ctx.lineWidth=(1+1.15*focus)*scale;ctx.stroke();
 if(focus&&!a.reducedMotion){
  const t=phase,r=1-t;
  const px=x+dx*(3*r*r*t*.53+3*r*t*t*.47+t*t*t),py=y+dy*easeScale(t);
  ctx.globalAlpha*=focus*Math.sin(PI*t);
  glowPoint(px,py,co,2.3*scale);
 }
 ctx.restore();
}
function introduction(f){
 // Compute the same play target before and after the first PCM frame.
 const stack=portrait&&height>=340;
 const avail=base-sky,short=avail<217*scale;
 const playRoom=offerPlay?playHeight+10*ratio:0;
 const compact=!stack&&width<700*ratio;
 const body=avail-playRoom,w=stack?width:width*(compact?.374:.336);
 const outer=stack?width:width*(compact?.25:.257);
 const x=i=>i===0?left:i===1?(W-w)/2:right-outer;
 const pad=stack?min(12*scale,body*.028):body*(short?.128:.155);
 const titleGap=stack?min(23*scale,body*.042):min(39*scale,body*.104);
 const dy=stack?(body-pad)/3:0;
 const ph=max(8,stack?dy-titleGap-min(39*scale,dy*.255):body-2*pad-titleGap);
 const top=i=>sky+pad+i*dy+titleGap;
 const labelY=i=>top(i)-titleGap;
 const u=x(1),fy=top(1),rx=x(2),ry=top(2),lane=ph/3,baseY=fy+ph;
 const playY=stack||short?base:min(base,baseY+playHeight/2+max(24*scale,body*.055));
 if(!f)return offerExample(left,playY,width);
 const row=f.rows.at(-1),ready=canHear&&!player.isMuted&&player.isPlaying;
 const over=(x,y,w,h)=>mouse.inside&&mx>=x&&mx<x+w&&my>=y&&my<y+h;
 const canPick=canHoverSpeaker&&!overGuide;
 const binAtRidge=(px,py)=>{
  const col=(px-rx)/outer;
  // The front edge of the relief doubles as a continuous frequency
  // ruler. Even silent groups have a target, also on touch screens.
  const front=ry+ph*.935;
  if(col>=.028&&col<=.858&&abs(py-front)<=min(.18*ph,max(.067*ph,16*ratio)))
   return {...displayBand(Math.floor(B*(col-.028)/.83)),age:0};
  const age=v.gl.pick(col,(py-ry)/ph,{},null);
  if(age==null)return null;
  return {...displayBand(Math.floor(B*ridgePosition(col,age))),age};
 };
 const pin=(choice,id)=>{
  const old=v.introPin;
  v.introPin=old&&old.speaker===choice.speaker&&old.from===choice.from?null:{...choice,id};
  v.ignoreHover=true;v.introKey=null;v.dirty=true;
  if(!canHear||player.isMuted)enableSound();
 };
 introFFT={left:u,right:u+w,top:labelY(1)-10*scale,bottom:baseY};
 let hover=null;
 if(canPick&&over(u,fy,w,3*lane))hover={speaker:Math.floor((my-fy)/lane)};
 else if(canPick&&over(rx,ry,outer,ph)){
  const ridge=!mouse.moved&&previousBin?.id==='introRidge'?previousBin:binAtRidge(mx,my);
  if(ridge)hover={...ridge,id:'introRidge'};
 }
 if(hover?.from!=null){
  v.hoverBin=previousBin?.id===hover.id&&previousBin.from===hover.from&&!mouse.moved?previousBin:hover;
  hover=v.hoverBin;
 }
 const choice=hover||v.introKey||v.introPin;
 const idx=choice?.speaker,band=idx!=null?regions[idx]:choice;
 const selected=band?frequencyIndex(Math.sqrt(band.lo*band.hi)):null,ink=hues[selected]||ice;
 const mode=idx==null?null:speakerModes[idx];
 const audible=ready&&!!band;
 if(audible){
  if(mode)v.speakerHover=idx;
  else audition={key:'bin'+band.from,patch:{band,pitch:null},fixed:choice!==hover};
 }
 const powers=[0,0,0];
 for(let i=0;i<B;i++)powers[frequencyIndex(freq(i+.5))]+=row.bands[i];
 // Only the first measured attack can demonstrate a relationship.
 if(choice||v.help||a.reducedMotion){v.introCued=true;v.introDemo=null;}
 if(ready&&!v.introCued&&now-v.introStart>1000&&row.events&&row.peakHz){
  v.introCued=true;
  v.introDemo={at:now,band:displayBand(Math.floor(log2(row.peakHz/32)*8))};
 }
 const cue=v.introDemo;
 const cueTime=cue?(now-cue.at)/820:2;
 const demo=ready&&!choice&&!v.help&&!a.reducedMotion&&cueTime<1?cue.band:null;
 const highlight=band||demo,light=introLight(highlight);
 const lit=demo?frequencyIndex(Math.sqrt(demo.lo*demo.hi)):selected;
 const phase=(v.doc.motionTime*.78%1+1)%1;
 describeScale(waveScales);describeScale(axes('→ '+hzScale,'↑ '+levelScale,'↗ '+timeScale));
 describeScale(axes('→ '+axisLabel('Fase'),'↑ '+levelScale));
 for(let i=0;i<3;i++){
  const title=['Onda','FFT','Shader'][i],xx=x(i),yy=labelY(i);
  text(title,xx,yy,i===1?(stack?18:21):stack?15:17,ice,'left',(i===1?w:outer)*.45,headingFont,600,true,['wave','fft','shader'][i]);
 }
 const waveX=x(0),waveY=top(0);
 const compared=introWave(row,waveX,waveY,outer,ph,band,mode,ink,ready);
 const foot=i=>top(i)+ph+min(16*scale,stack?dy*.078:body*.075);
 if(compared){
  ctx.save();ctx.globalAlpha*=compared;
  const tone=v.introTrace.ink;
  line(waveX,foot(0),waveX+outer*.063,foot(0),'#aec5d4',1.1*scale);
  text('Entrada',waveX+outer*.085,foot(0),11,steel,'left',outer*.33,undefined,500,false);
  line(waveX+outer*.49,foot(0),waveX+outer*.55,foot(0),tone,1.9*scale);
  text('Sinal filtrado',waveX+outer*.57,foot(0),11,tone,'left',outer*.43,undefined,600,false);
  ctx.restore();
 }else if(over(waveX,waveY,outer,ph)&&!touch||v.help){
  const t=clamp((mx-waveX)/outer),sx=waveX+outer*t;
  if(!v.help){
   const point=row.wave?.[round((row.wave.length-1)*t)]??0;
   const sy=waveY+ph*(.5-.455*point/127);
   line(sx,waveY,sx,waveY+ph,'#cee7f45e');line(waveX,sy,sx,sy,'#cee7f45e');
   dot(sx,sy,3.2*scale,ice);
   text(number(row.seconds*1000*t,1)+' ms',clamp(sx,waveX+outer*.14,waveX+outer*.86),foot(0),11,ice,'center',outer*.28,mono,600,false);
  }else text(waveScales,waveX,foot(0),11,steel,'left',outer,undefined,500,false);
  text('Amplitude',waveX+outer,labelY(0),11.5,steel,'right',outer*.48,undefined,500,false);
 }else if(band&&!ready){
  text(tr('Energia')+' · '+num(db(idx==null?readPower(row,band):powers[idx]),1,5)+' dBFS',waveX+outer,labelY(0),11,ink,'right',outer*.68,mono,500,false);
 }
 const start=u+w*(compact?.345:.30),span=u+w-start,junction=fy+ph/2;
 const exit=u+w+(rx-u-w)*.86;
 const split=waveX+outer+(u-waveX-outer)*.13;
 if(!stack)line(waveX+outer,junction,split,junction,steel,1.1*scale);
 for(let k=0;k<3;k++){
  const y=fy+k*lane,mid=y+lane*.5,cycles=2<<k;
  const hot=k===lit,pinned=v.introPin?.speaker===k,co=hues[k];
  const {focus,mute}=speakerMotion('intro'+k,lit==null?0:hot?1:-1);
  if(!stack){
   fftLink(split,junction,u-7*scale,mid,co,focus,mute,phase);
   fftLink(u+w,mid,exit,junction,co,focus,mute,phase);
  }
  ctx.save();
  if(focus){
   ctx.save();ctx.globalAlpha*=focus;
   ctx.translate(u+w*.52,mid);ctx.scale(w*.64,lane*.59);
   const glow=ctx.createRadialGradient(0,0,0,0,0,1);
   glow.addColorStop(0,co+'2b');glow.addColorStop(.58,co+'13');glow.addColorStop(1,co+'00');
   rect(-1,-1,2,2,glow);ctx.restore();
  }
  if(pinned){
   ctx.save();ctx.globalAlpha*=.4+.6*focus;
   line(u-4*scale,mid-lane*.16,u-4*scale,mid+lane*.16,co,2.2*scale);ctx.restore();
  }
  const amplitude=lane*.405*clamp((db(powers[k])+78)/72);
  const steps=max(16,Math.ceil(2*PI*cycles*Math.sqrt(max(1,amplitude*(p.pixelDensity?.()||1)))));
  const labelColor=speakerLabel(co,mute*.76);
  text(regions[k].name,u,mid,min(max(14,11*ratio/scale),lane*.54/scale),labelColor,'left',w*(compact?.225:.19),undefined,650,true,speakerModes[k]);
  if(ready||v.url)listenMark(u+w*(compact?.28:.245),mid,min(max(8.5*scale,7*ratio),w*.04,lane*.24),labelColor,hot&&audible);
  ctx.globalAlpha*=1-.76*mute;
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();
  for(let j=0;j<=steps;j++){
   const t=j/steps;
   const taper=easeScale(clamp(min(t,1-t)*9));
   ctx.lineTo(start+span*t,mid-amplitude*taper*Math.sin(2*PI*cycles*(t-v.doc.motionTime*.22)));
  }
  if(focus>0){
   ctx.save();ctx.globalAlpha*=focus;
   ctx.strokeStyle=co+'12';ctx.lineWidth=12*scale;ctx.stroke();
   ctx.strokeStyle=co+'26';ctx.lineWidth=6*scale;ctx.stroke();
   ctx.restore();
  }
  ctx.strokeStyle=co;ctx.lineWidth=max(1.4,(1.94+focus)*scale);ctx.stroke();
  ctx.restore();
  const id='introBand'+k;
  action(id,u,y,w,lane,()=>pin({speaker:k},id));
  Object.assign(actions.at(-1),{label:regions[k].name,active:pinned,cue:'point',ink:co});
 }
 if(!stack){
  dot(split,junction,2.45*scale,ice);
  arrow(exit,junction,rx+outer*.01,junction,'#89a4b1');
 }
 const ridgeBand=highlight||{lo:.1,hi:1};
 const raster=min(1.35,max(1,1250/outer));
 const plate=v.gl.mountains(f,round(outer*raster),round(ph*raster),{octaves:1,linear:0},78,ridgeBand,v.ranges,v.doc.motionTime,light);
 ctx.drawImage(plate,rx,ry,outer,ph);
 const baseline=ry+ph*.935,lo=rx+.028*outer,axis=outer*.83;
 line(lo,baseline,lo+axis,baseline,'#88a7ba57',scale);
 if(light.amount){
  if(light.painted!==light.revision||light.axis!==axis||light.x!==lo){
   const gradient=ctx.createLinearGradient(lo,0,lo+axis,0);
   for(let i=0;i<B;i++){
    const o=4*i,a=light.mask[o+3],s=a>0?255/a:0;
    gradient.addColorStop((i+.5)/B,'rgba('+round(light.mask[o]*s)+','+round(light.mask[o+1]*s)+','+round(light.mask[o+2]*s)+','+a+')');
   }
   light.gradient=gradient;light.axis=axis;light.x=lo;light.painted=light.revision;
  }
  line(lo,baseline,lo+axis,baseline,light.gradient,2.8*scale);
  const mark=(m,alpha)=>{
   if(!m||!alpha)return;
   ctx.save();ctx.globalAlpha*=alpha;
   glowPoint(lo+axis*m.position,baseline,m.ink,3.5*scale);
   ctx.restore();
  };
  mark(light.previous,(1-light.blend)*light.start);
  mark(light.marker,light.blend);
 }
 if(band){
  const pos=light.marker.position;
  const age=choice.age??0;
  const px=rx+outer*(.028+.83*pos*(1-.16*age)+.212*age),py=ry+ph*(.935-.47*age);
  const fx=rx+outer*(.028+.83*pos),front=ry+ph*.935;
  line(px,py,fx,front,ink,1.2*scale);
  if(age>.025){
   line(rx+outer*.028,py,px,py,ink+'99');
   text('−'+number(age*5,1)+' s',rx+outer,labelY(2),12,ink,'right',outer*.5,mono,600,false);
  }
  if(idx!=null)text(bandLabel(band),clamp(fx,rx+outer*.24,rx+outer*.76),foot(2),11.5,ink,'center',outer*.47,mono,600,false);
  else{
   // Read the power of this group at the pointed time, independently of
   // the present-day solo. No seeking when inspecting an older ridge.
   const target=f.end-age*5;
   let j=f.rows.length-1;
   while(j>0&&f.rows[j].start>target)j--;
   const dbLabel=number(db(readPower(f.rows[j],band)),1)+' dBFS';
   text(dbLabel,clamp(fx,rx+outer*.24,rx+outer*.76),foot(2),11.5,ink,'center',outer*.47,mono,600,false);
  }
  const label=audible?tr('Ouvindo agora'):tr('Energia');
  const size=v.introPin?min(w*.32,max(78*ratio,95*scale)):0;
  text(label+' · '+(idx!=null?tr(regions[idx].name):bandLabel(band)),u,foot(1),11.5,ink,'left',w-size-6*scale,undefined,600,false);
  if(v.introPin){
   const xx=u+w-size,yy=foot(1),hh=min(24*scale,1.65*(yy-baseY));
   const hot=over(xx,baseY,size,2*(yy-baseY));
   ctx.beginPath();ctx.roundRect(xx,yy-hh/2,size,hh,hh*.45);
   ctx.fillStyle=hot?'#395268':'#223749';ctx.fill();ctx.strokeStyle=hot?ice:'#607e93';ctx.lineWidth=scale;ctx.stroke();
   text('× '+tr(audible?'Ouvir tudo':'Soltar seleção'),xx+size/2,yy,11.5,ice,'center',size-9*scale,undefined,600,false);
   action('introClear',xx,baseY,size,max(34*ratio,yy-baseY+hh*.5),()=>{v.introPin=v.introKey=null;v.ignoreHover=true;});
   Object.assign(actions.at(-1),{label:'Soltar seleção',mark:{x:xx,y:yy-hh/2,w:size,h:hh}});
  }
 }else{
  text('agora',rx+outer*.87,ry+ph*.97,11,steel,'right',outer*.25,undefined,500,false);
  if(v.help){
   text(axes('→ '+axisLabel('Fase'),'↑ '+levelScale),u,foot(1),11,steel,'left',w,undefined,500,false);
   text(axes('→ '+hzScale,'↑ '+levelScale,'↗ '+timeScale),rx,foot(2),11,steel,'left',outer,undefined,500,false);
  }
 }
 action('introRidge',rx,ry,outer,ph,(px,py)=>{
  const b=px==null?v.introKey||(v.introPin?.from!=null?v.introPin:displayBand(28)):binAtRidge(px,py);
  if(b)pin(b,'introRidge');
 },(px,py)=>px>=rx&&px<=rx+outer&&py>=ry&&py<=ry+ph&&!!binAtRidge(px,py));
 Object.assign(actions.at(-1),{label:tr('Shader')+' · '+tr('Explorar frequências'),active:v.introPin?.id==='introRidge',cue:'point',ink});
 if(offerPlay)offerExample(left,playY,width);
 v.readout=band?bandLabel(band)+' · '+tr(audible?'Ouvindo agora':'Energia'):
  [tr('A onda mostra o sinal da música neste instante.'),tr('Transformada rápida de Fourier'),tr('O relevo guarda os últimos cinco segundos do espectro.')].join(' ');
}
// A decoded preview can precede playback. Live captures have no player
// element, so their first measured frame is the readiness signal.
if(v.spectrum&&(v.page!=='anatomy'||v.doc?.scene!==4))dropSpectrum(v);
const routeReady=loaded&&v.page==='route';
const frame=loaded&&!routeReady&&currentFrame();
const activeSource=!v.url||v.media&&canHear&&(player.isPlaying||player.isPaused||v.media===v.activeMedia);
if(routeReady){
 RepriseRoute.draw({v,q,at,player,activeSource,reduced:a.reducedMotion,ctx,ui,text,scaleNote,button,action,actions,clock,line,rect,
   left,right,sky,base,header,titleLeft,scale,headingFont,mono,ice,mint,copper,steel,rtl,mx,my,mouse,touch,overGuide,keyboardFocus:v.focusId});
}else if(!thumb&&(opening||v.page==='anatomy')&&loaded&&!activeSource&&q.duration){
 // A stable still of the actual file gives the first gesture a target.
 const doc=v.doc??={scene:v.initialScene,since:at};
 if(!doc.still||doc.still.end<min(4.9,q.duration-.05)&&!doc.stillComplete){
  doc.still=RepriseProfile.anatomy(q,min(5,q.end));
  doc.stillComplete=q.complete;
 }
 if(doc.still){
  doc.motionTime=doc.still.end;
  if(opening)introduction(doc.still);
  else anatomy(doc.still);
 }else if(opening)introduction();
 else offerExample(left,base,160*scale);
}else if(!thumb&&!frame){
 // Once a decoded frame exists, linked statistics, quality and studio
 // views can render even while the player waits for a playback gesture.
 const failed=v.status==='Análise indisponível'||v.status==='PCM indisponível';
 v.readout=failed?v.status:!activeSource&&loaded?tr('Prévia sem som'):tr('Preparando o áudio…');
 text(v.readout,W/2,(sky+base)/2,21,mint,'center',width,headingFont,600,false);
 const bw=min(width*.42,164*scale);
 if(!v.media||canHear){
  if(opening)introduction();
  else offerExample((W-bw)/2,base,bw);
 }
}else{
 if(activeSource)v.activeMedia=v.media;
 if(v.page==='info')info();
 else if(v.page==='studio')studio();
 else if(v.page==='stats')statisticsPanel(frame);
 else if(opening)introduction(frame);
 else if(frame)anatomy(frame);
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
if(opening||rhythmVisible){
 const mode=speakerModes[v.speakerHover??(opening?null:v.speaker)]??null;
 if(mode&&canHear&&!player.isMuted&&!v.insert?.connected)setFx({bypass:fx.bypass});
 const switchingBin=opening&&(v.hoverBin||previousBin);
 v.insert?.rack.monitor(mode,false,switchingBin ? .025 : speakerFade);
}else if(!(v.page==='anatomy'&&(v.doc?.scene??v.initialScene)===3&&!v.doc?.frame)&&!stereoVisible&&!v.pendingStereo&&(v.monitor||v.hoverLane||v.insert?.rack.monitorMode||v.insert?.rack.comparing))stopMonitor();
if(stereoVisible){
 const mode=v.hoverLane||v.monitor||null;
 if(mode&&canHear&&!player.isMuted&&!v.insert?.connected)setFx({bypass:fx.bypass});
 v.insert?.rack.monitor(mode,!!v.insert?.rack.settings.active,speakerFade);
}
const tapX=(mouse.pressNX??mouse.nx)*W,tapY=(mouse.pressNY??mouse.ny)*H;
const target=mouse.clicked&&actions.find(o=>o.hit(tapX,tapY));
if(v.linkTerm){
 const {term,anchor}=v.linkTerm;
 const target=v.guide.targets.find(o=>o.id===anchor.id);
 if(target){
  v.guide.pin={...target,id:term.id,key:term.key,anchor:anchor!==term?anchor.key:undefined};
  v.guide.keyboard=true;
 }
 if(target||loaded||mouse.clicked||accessKey)v.linkTerm=null;
}
const pinned=v.guide.pin;
if(mouse.clicked)v.guide.keyboard=false;
const insideCard=mouse.clicked&&(!touch||pinned)&&v.guide.contains(tapX,tapY);
const explainTap=mouse.clicked&&(insideCard||target?.id!=='help'&&(pinned||v.help||!target&&touch));
if(mouse.clicked&&!explainTap)v.guide.pin=null;
if(mouse.clicked&&!explainTap)v.guide.dismiss={x:tapX,y:tapY};
// A chapter label may be much narrower than its touch target.
const wideTerm=o=>/^(chapter|guide|range)\d$/.test(o?.id);
const helpStrip=explainTap&&v.help&&!insideCard&&wideTerm(target);
const previousHint=v.guide.box?.band;
if(!thumb&&v.guide.draw(ctx,{
 pointer:!v.drag&&(v.help||v.hoverBand==null)&&(mouse.inside||mouse.clicked),touch,clicked:explainTap,
 x:helpStrip?target.x+target.w/2:mouse.clicked?tapX:mx,y:helpStrip?target.y+target.h/2:mouse.clicked?tapY:my,scale,top:top+4,bottom:bottom-4,left,right,now,
 quiet:a.reducedMotion,help:v.help,avoid:introFFT
}))v.animateUntil=max(v.animateUntil||0,now+70);
if(previousHint!==v.guide.box?.band)v.dirty=true;
if(!thumb&&p.canvas){
 const inside=mouse.inside&&!touch;
 const inCard=inside&&v.guide.contains(mx,my);
 let hover=inside&&actions.find(o=>o.hit(mx,my));
 if(inCard)hover=v.guide.cardControl(my);
 else if(inside&&v.help&&hover?.id!=='help'){
  const term=wideTerm(hover)?v.guide.hit(hover.x+hover.w/2,hover.y+hover.h/2):v.guide.hit(mx,my);
  hover=term&&v.guide.termControl(term,copper);
 }else if(v.guide.pin&&hover?.id!=='help')hover=null;
 else if(hover?.cue==='point'){
  const term=v.guide.hit(mx,my);
  if(term)hover=v.guide.termControl(term,hover.ink,hover.id);
 }
 const canDragGain=v.drag?v.drag.near:hover?.nearHandle?.(my);
 const hint=inside&&!inCard&&!v.help&&!hover&&v.guide.hit(mx,my);
 p.canvas.style.cursor=canDragGain?'ns-resize':hover?'pointer':hint?'help':v.help||inCard?'default':'';
 v.access?.hover(hover,r,W,H,mouse.pressed||mouse.clicked);
}
if(v.focus>=0&&actions[v.focus]&&(!v.help||actions[v.focus].id==='help')){
 const o=actions[v.focus];
 ctx.strokeStyle=paper;ctx.lineWidth=3;ctx.strokeRect(o.x-2,o.y-2,o.w+4,o.h+4);
 ctx.strokeStyle=ice;ctx.lineWidth=1.5;ctx.strokeRect(o.x-3,o.y-3,o.w+6,o.h+6);
}
if(mouse.clicked){
 if(v.zoom&&!explainTap&&target&&!/^(help$|guide\d|probe|summaryProbe|releaseProbe|isolate|playExample|range\d)/.test(target.id))releaseProbe();
 // A new press may share the frame with the previous release.
 finishDrag();
 if(v.guide.follow)v.dirty=true;
 else if(pinned&&target?.id!=='help'){v.dirty=true;}
 else if(target&&!explainTap){
  v.focus=-1;v.focusId=null;
  if(touch&&!/^eq|^sweep|^toneLens$|^probe$|^summaryProbe$/.test(target.id))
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
  }else if(delta&&opening&&focus==='introRidge'){
   const b=v.introKey||v.introPin;
   const i=b?.from==null?28:delta>0?b.to:b.from-1;
   v.introKey={...displayBand(i),id:focus};v.ignoreHover=true;
   v.analytics?.action('introMove',v);
  }else if(delta&&v.page==='route'&&focus==='routePlot'&&v.route?.model.parts.length){
   RepriseRoute.move(v.route,delta);
   v.analytics?.action('routeMove',v);
  }else if(delta&&focus==='toneLens'){
   v.toneLens.locked=true;
   v.toneLens.seconds=clamp(v.toneLens.seconds+delta*.1,0,v.toneLens.extent);
   v.analytics?.action('lensMove',v);
  }else if(delta&&focus?.startsWith('sweep')){
   const last=actions[v.focus].count-1;
   const index=v.keySweep?.id===focus?v.keySweep.index:delta>0?-1:last+1;
   v.keySweep={id:focus,index:clamp(index+delta,0,last)};v.ignoreHover=true;
   v.analytics?.action(focus,v);
  }else if(delta&&v.page==='stats'&&v.doc){
   const mode=intervals[clamp(intervals.indexOf(v.windowMode)+delta,0,2)];
   selectWindow(mode);v.analytics?.action(mode==='total'?'windowTotal':'window'+mode,v);
  }
  else if(delta&&v.page==='studio'&&focus?.startsWith('ioBand')){
   v.eqIndex=clamp(+focus.at(-1)+delta,0,bands.length-1);
   v.focusId='ioBand'+v.eqIndex;v.focus=actions.findIndex(o=>o.id===v.focusId);
   v.dirty=true;
  }else if(delta&&v.page==='studio'&&canHear&&actions.some(o=>o.id==='eq0')&&(!focus||/^eq\d$/.test(focus))){
   const j=focus?.startsWith('eq')?+focus.slice(2):v.eqIndex??5;
   changeEq(j,clamp(fx.eq[j]+delta,-12,12));v.analytics?.action('eq'+j,v);
  }else if(delta&&(opening||v.page==='anatomy')&&v.doc){
   if(!opening&&v.doc.scene===0&&(focus==='probe'||focus==='summaryProbe'||v.probe?.locked&&!focus?.startsWith('chapter'))){
    const probe=v.probe;
    lockProbe(probe?(delta>0?probe.to:probe.from-1):28);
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
  let dismissal='escape';
  if(v.guide.pin||v.help){v.guide.pin=null;v.guide.keyboard=v.help=false;v.ignoreHover=true;v.guide.dismiss={x:mx,y:my};}
  else if(opening&&(v.introKey||v.introPin||v.hoverBin||v.speakerHover!=null)){
   v.introKey=v.introPin=v.hoverBin=v.speakerHover=audition=null;v.ignoreHover=true;
  }
  else if(v.hoverBin){audition=v.hoverBin=null;v.ignoreHover=true;if(!v.probe?.locked)v.probe=null;}
  else if(v.monitor||v.hoverLane||v.stereoPoint||v.speaker!=null||v.speakerHover!=null){stopMonitor();v.ignoreHover=true;}
  else if(v.zoom||v.probe||fx.band)releaseProbe();
  else if(v.page==='studio'&&v.studioView!=='profiles')studioView('profiles');
  else if(v.page==='info'&&v.toneLens?.locked)releaseLens();
  else if(v.page==='info'&&v.qualityDetail){v.qualityDetail=false;v.focus=-1;}
  else if(rideOnly){v.routeFull=false;v.ignoreHover=true;dismissal='routeBack';}
  else if(v.page==='route'&&v.route&&RepriseRoute.escape?.(v.route,mx,my)){v.dirty=true;dismissal='routeDismiss';}
  else if(opening)activateTab('chapter0',0);
  else if(v.page!=='anatomy')page('anatomy');
  else if(changed())resetFx();
  v.analytics?.action(dismissal,v);
 }
 if(up||down||delta||pressed('Enter')||pressed('Escape'))v.dirty=true;
}
if(audition&&canHear&&(!v.help&&!mouse.clicked&&!v.ignoreHover||audition.fixed&&v.page==='intro')){
 if(!v.insert?.connected)setFx({});
 if(v.insert&&v.preview!==audition.key){
  // Echo tails and Studio filters must not obscure a temporary band.
  const base=audition.patch.band?RepriseAudio.fresh():fx;
  v.insert.rack.apply({...base,bypass:false,...audition.patch});v.preview=audition.key;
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
// Separate the two sets of lettering, retaining light through the handoff.
// The destination already handles input, even during a fast second tap.
if(v.fade){
 const {image,y,h,start}=v.fade,elapsed=now-start;
 const outgoing=elapsed<65;
 ctx.save();
 if(outgoing)ctx.drawImage(image,0,y,W,h);
 ctx.globalAlpha*=.71*(outgoing?easeScale(elapsed/65):1-easeScale((elapsed-65)/155));
 rect(0,y,W,h,grad);ctx.restore();
 v.animateUntil=max(v.animateUntil||0,start+255);
}
// Native accessibility clicks run between draws. Canvas and touch actions
// run above, including Escape, release and drags while playback is paused.
if(!thumb&&v.controls&&(wasDirty||v.dirty||!v.lastLink||previousControls!==v.controls||
   previousPin!==v.route?.pin||previousTerm!==v.guide.pin||previousRide!==v.routeDual||mouse.pressed||mouse.released))ui.syncLink(v);
v.access?.sync(now);
v.analytics?.frame(v,a);
ctx.restore();
