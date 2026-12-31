// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @element-color 166
// Micélio · cada faixa do FFT alimenta uma família de raízes.
const dt=Math.min(.08,a.dt??1/60),analysisDt=Math.min(.1,a.analysisDt??dt);
const {width:w,height:h}=p,t=a.time??0,tau=Math.PI*2,size=Math.max(1,Math.min(w,h));
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo,hi)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const groups=Object.values(a.groups??{}).sort((x,y)=>x.low-y.low);
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const fft=detail??a.spectrum??[],hz=(detail?a.detailBinHz:a.binHz)||23.4375;
const model=a.presetParams?.model??0;
const brightTips=((model&1)!==0),constantPace=((model&2)!==0),perlinSteering=((model&4)!==0),musicalDrift=((model&8)!==0),thickRoots=((model&16)!==0);
const wrap=Boolean(model&32),stars=Boolean(model&64);
// Seeded one-dimensional gradient noise gives each tip a continuous direction.
function perlin(position,seed){
 const cell=Math.floor(position),f=position-cell;
 const left=Math.sin(127.1*cell+seed*74.7);
 const right=Math.sin(127.1*(cell+1)+seed*74.7);
 const blend=f*f*f*(f*(6*f-15)+10);
 return 2*(left*f*(1-blend)+right*(f-1)*blend);
}
const bandCount=32,fadeSeconds=110,discardFade=.10;
const lifetime=fadeSeconds*(1-discardFade),capacity=64*Math.ceil(12*lifetime);
if(!s.gl){
 const canvas=document.createElement('canvas');
 const gl=s.gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false});
 if(!gl)throw Error('WebGL 2 indisponível');
 const program=s.program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec4 point;
 layout(location=1) in vec2 tint;
 layout(location=2) in vec4 endpoint;
 layout(location=3) in vec2 endTint;
 uniform vec2 resolution;
 uniform vec3 view;
 out vec2 local;
 flat out vec2 dimensions;
 uniform highp int mode;
  uniform bool brightTips;
 uniform vec3 palette[${bandCount}];
 out vec4 light;
 void main(){
  // XY is projected once at birth. Z controls apparent size and attenuation.
  gl_Position=vec4(point.xy,0.,1.);
  float strength;
  local=vec2(0.);
  dimensions=vec2(0.);
  if(mode==2){
   vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   gl_Position=vec4(uv*2.-1.,0.,1.);
   local=uv;
   light=vec4(view.x,view.z,0.,1.);
   return;
  }
  if(mode==1){
   gl_PointSize=clamp(view.z*point.z*(.010+.013*tint.y),4.,34.);
   strength=(.34+.44*tint.y)*smoothstep(.20,.43,tint.y);
   if(brightTips){
    gl_PointSize=clamp(view.z*point.z*(.022+.022*tint.y),8.,64.);
    strength=(.48+.55*tint.y)*smoothstep(.10,.37,tint.y);
   }
  }else{
   vec2 delta=(endpoint.xy-point.xy)*resolution*.5;
   float len=length(delta);
   vec2 direction=len>.0001?delta/len:vec2(1.,0.);
   float radius=max(.46,view.z*.00125)*point.z*(.78+.5*tint.y);
   // Width is baked into the fractional part of the band at each segment's birth.
   radius*=1.+fract(tint.x)*3.5;
   float side=(gl_VertexID&1)==0?-1.:1.;
   float along=gl_VertexID<2?0.:1.;
   float margin=radius+1.;
   local=vec2(mix(-margin,len+margin,along),side*margin);
   dimensions=vec2(len,radius);
   vec2 offset=direction*local.x+vec2(-direction.y,direction.x)*local.y;
   gl_Position.xy+=offset*2./resolution;
   float fade=clamp(1.-(view.x-mix(point.w,endpoint.w,along))*view.y,0.,1.);
   float trail=max(0.,fade*fade-${(discardFade*discardFade).toFixed(4)})/${(1-discardFade*discardFade).toFixed(4)};
   strength=trail*(.39+.43*mix(tint.y,endTint.y,along));
  }
  light=vec4(palette[int(tint.x)],strength*point.z);
 }`],[gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec4 light;
 in vec2 local;
 flat in vec2 dimensions;
 uniform highp int mode;
 uniform bool movingStars;
 out vec4 color;
 void main(){
  vec3 rgb=light.rgb;
  if(mode==2){
   vec2 uv=local;
   float time=light.x;
   vec2 field=uv*vec2(34.,23.)+vec2(.2*sin(time*.13),time*.048);
   vec2 cell=floor(field);
   float seed=fract(sin(dot(cell,vec2(43.21,79.41)))*1493.);
   vec2 dust=fract(field)-.22-.56*fract(vec2(seed*17.,seed*8.));
   float grain=1.-smoothstep(0.,.018+.052*seed,length(dust));
   float veil=sin(uv.x*5.+sin(uv.y*9.+time*.05))+cos(uv.y*6.-uv.x*2.);
   if(mode==2&&!movingStars)grain=0.;
   vec3 fog=mix(vec3(.012,.009,.039),vec3(.012,.085,.09),.48+.22*veil);
   color=vec4(fog+grain*vec3(.19,.37,.38)*(.6+.4*sin(18.*seed+time*.53)),1.);
   return;
  }
  if(mode==0){
   float edge=length(vec2(local.x-clamp(local.x,0.,dimensions.x),local.y));
   // Highlight the core only on strands wide enough to resolve it.
   float core=1.-smoothstep(.0,max(.5,dimensions.y*.65),edge);
   rgb=mix(rgb,vec3(1.,.95,.78),.36*core*smoothstep(.7,2.4,dimensions.y));
   rgb*=1.-smoothstep(dimensions.y-.65,dimensions.y+.65,edge);
  }else{
   float d=length(gl_PointCoord-.5);
   float halo=.64*(1.-smoothstep(.06,.47,d));
   float core=1.-smoothstep(.065,.23,d);
   rgb=rgb*halo+mix(rgb,vec3(1.),.24)*core*.60;
  }
  color=vec4(rgb*light.a,1.);
 }`]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 s.view=gl.getUniformLocation(program,'view');s.mode=gl.getUniformLocation(program,'mode');s.resolution=gl.getUniformLocation(program,'resolution');
 s.brightTips=gl.getUniformLocation(program,'brightTips');
 s.movingStars=gl.getUniformLocation(program,'movingStars');
 const palette=new Float32Array(bandCount*3);
 for(let band=0;band<bandCount;band++){
  const hue=.63+band/(bandCount-1)*5.3;
  palette.set([0,4.19,2.09].map(phase=>.52+.48*Math.cos(hue+phase)),band*3);
 }
 gl.useProgram(program);
 gl.uniform3fv(gl.getUniformLocation(program,'palette[0]'),palette);
 s.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,s.buffer);
 gl.bufferData(gl.ARRAY_BUFFER,(capacity*2+64)*24,gl.DYNAMIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
 s.tipArray=gl.createVertexArray();
 gl.bindVertexArray(s.tipArray);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i,i===0?4:2,gl.FLOAT,false,24,i*16);
 }
 s.lineArray=gl.createVertexArray();
 gl.bindVertexArray(s.lineArray);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
 gl.bindVertexArray(null);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
 s.births=new Float64Array(capacity);
 s.count=s.head=0;s.segments=new Float32Array(64*12);s.tips=new Float32Array(64*6);
 s.clearDrawing=()=>{s.head=s.count=0;};
 s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
 s.bands=Array.from({length:bandCount},(_,i)=>({lo:28*Math.pow(620,i/bandCount),hi:28*Math.pow(620,(i+1)/bandCount),level:0,slow:0,hit:false}));
 const heading=rand(0,tau);
 s.roots=s.bands.map((_,band)=>({
  band,z:rand(-.21,.21),pitch:0,x:rand(.045,.955),y:rand(.045,.955),angle:heading+rand(-.09,.09),seed:rand(0,500),cooldown:1.8,age:0,child:false,heading:0,
 }));
}
if(s.resetDrawing!==a.presetParams?.resetDrawing){
 s.resetDrawing=a.presetParams?.resetDrawing;
 s.clearDrawing();
 s.roots=s.roots.filter(root=>!root.child);
 for(const root of s.roots)Object.assign(root,{x:rand(.05,.95),y:rand(.05,.95),angle:rand(0,tau),z:0,anchor:null,pigment:null});
}
const gl=s.gl,canvas=gl.canvas;
const W=Math.max(1,Math.round(w*a.shaderScale)),H=Math.max(1,Math.round(h*a.shaderScale));
if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
gl.viewport(0,0,W,H);gl.useProgram(s.program);
let lines=0,tips=0;
const capture=t-(s.last??-1)>=1/12-1e-6;
if(capture)s.last=t;
const rise=1-Math.exp(-analysisDt/.080),fall=1-Math.exp(-analysisDt/.27),reference=1-Math.exp(-analysisDt/.95);
let groupIndex=0;
for(const band of s.bands){
 const center=Math.sqrt(band.lo*band.hi);
 while(groupIndex<groups.length-1 && groups[groupIndex].high<=center)groupIndex++;
 const group=groups[groupIndex],matches=group&&group.low<=center&&group.high>=center;
 const first=Math.max(1,Math.floor(band.lo/hz+.5)),end=Math.min(fft.length,Math.max(first+1,Math.floor(band.hi/hz+.5)));
 let peak=0,squares=0;
 for(let bin=first;bin<end;bin++){
  const sample=fft[bin]??0;
  peak=Math.max(peak,sample);squares+=sample*sample;
 }
 const magnitude=peak*.6+Math.sqrt(squares/Math.max(1,end-first))*.4;
 const tilt=clamp(Math.log2(center/260)/6);
 const trim=matches?(group.enabled?(group.gain??1):0):1;
 let signal=detail?clamp((20*Math.log10(Math.max(1e-7,magnitude*trim))+78+tilt*14)/54):clamp((magnitude*trim-.05)*(1.5+tilt*2.35));
 if(!fft.length)signal=matches&&group.enabled?(a.visualLevel?.(group.db??-120)??clamp(((group.db??-120)+80)/55)):0;
 band.level+=(signal-band.level)*(signal>band.level?rise:fall);
 band.slow+=(signal-band.slow)*reference;
 const attack=Math.max(0,band.level-band.slow);
 band.hit=band.level>.30&&attack>.15;
 const pulse=a.reducedMotion?0:attack;
 band.pressure=(band.pressure??0)+(pulse-(band.pressure??0))*(pulse>(band.pressure??0)?rise:fall);
}


const children=[],mouse=a.mouse??{};
const margin=Math.min(size*.45,Math.max(6,size*.075));
const edgeBias=(coordinate,span)=>{
 const strength=clamp(1-Math.min(coordinate,span-coordinate)/margin);
 return (coordinate<span*.5?1:-1)*strength*strength*(3-2*strength);
};
const forks=new Set(s.roots.filter(root=>root.child).map(root=>root.band));
for(const root of s.roots){
 const band=s.bands[root.band],v=band.level;
 root.age+=dt;
 if(mouse.clicked&&!root.child){
  root.anchor=null;root.z=0;root.pitch=0;root.x=clamp((mouse.nx??.5)+rand(-.13,.13));root.y=clamp((mouse.ny??.5)+rand(-.13,.13));
 }
 if(root.child){
  root.weak=v<.16?(root.weak??0)+dt:Math.max(0,(root.weak??0)-dt*2);
  if(root.weak>.85||root.age>16){root.dead=true;continue;}
 }
 if(!constantPace&&v<.043){root.anchor=null;continue;}
 root.cooldown-=dt;
 const rank=root.band/(bandCount-1),prev=s.bands[Math.max(0,root.band-1)],next=s.bands[Math.min(bandCount-1,root.band+1)];
 const neighbor=Math.max(prev.level,next.level);
 const directionBias=(next.level-prev.level)*1.7;
 root.heading+=(.48+neighbor*.80+v*.35)*dt;
 // O ruído fornece o lado da curva. Só a faixa vizinha abre ou fecha a curva.
 const yaw=perlinSteering||musicalDrift
  ? perlin(root.heading*.72,root.seed)+.42*perlin(root.heading*1.81,root.seed+41)
  : .67*Math.sin(root.seed+root.heading)+.33*Math.cos(root.heading*2.4+rank*12);
 if(constantPace){
  root.angle+=dt*(yaw*(.14+v*4.7)+directionBias*.62);
 }else if(perlinSteering){
  root.angle+=dt*yaw*2.9;
 }else if(musicalDrift){
  root.angle+=dt*(yaw*(1.6+v*3.2)+directionBias*.80);
 }else root.angle+=dt*(yaw*(.22+neighbor*3.9)+directionBias);
 const px=root.x*w,py=root.y*h,edgeX=edgeBias(px,w),edgeY=edgeBias(py,h);
 const pressure=wrap?0:Math.max(Math.abs(edgeX),Math.abs(edgeY));
 if(pressure>0){
  const desired=Math.atan2(edgeY,edgeX);
  let turn=Math.atan2(Math.sin(desired-root.angle),Math.cos(desired-root.angle));
  if(Math.abs(turn)>Math.PI-.035)turn=(yaw<0?-1:1)*Math.PI;
  root.angle+=turn*(1-Math.exp(-dt*pressure*(a.presetParams?.rootTurnResponse??6.8)));
 }
 // A continuous inclination lets forks inherit depth without jumping at birth.
 const incline=.88*Math.sin(root.seed+root.heading*.53)-root.z*2.8;
 root.pitch+=(incline-root.pitch)*(1-Math.exp(-dt*(a.presetParams?.rootDepthResponse??1.6)));
 const amplitude=Math.sqrt(v);
 let distance=(.52*v+.94*amplitude)*(56+rank*45)*dt*(a.presetParams?.rootSpeed??1);
 if(constantPace)distance=(18+rank*22)*analysisDt;
 if(musicalDrift){
  const current=perlin(root.heading*.58,root.seed+109);
  const accent=Math.max(0,v-band.slow);
  distance*=.57+.58*clamp(.5+current)+1.5*accent;
 }
 // Keep the same fraction of the stage in small previews and portrait views.
 distance*=Math.min(1,size/720);
 root.z=clamp(root.z+Math.sin(root.pitch)*distance/size,-.34,.34);
 const speed=distance*Math.cos(root.pitch);
 root.x+=Math.cos(root.angle)*speed/w;root.y+=Math.sin(root.angle)*speed/h;
 if(wrap&&(root.x<0||root.x>=1||root.y<0||root.y>=1)){
  root.x=(root.x%1+1)%1;root.y=(root.y%1+1)%1;root.anchor=null;
 }
 const overshoot=Math.max(3,size*.022);
 if(root.x*w<-overshoot||root.x*w>w+overshoot||root.y*h<-overshoot||root.y*h>h+overshoot){
  if(root.child){root.dead=true;continue;}
  root.x=clamp(root.x,margin*.18/w,1-margin*.18/w);
  root.y=clamp(root.y,margin*.18/h,1-margin*.18/h);
  root.angle=Math.atan2(edgeY,edgeX);
  continue;
 }
 const zoom=1.55/(1.8+root.z);
 // New growth carries a swell behind the bright tip. The old branch stays in the buffer.
 const swell=band.pressure??0;
 // Keep the width below the next band index in the packed vertex attribute.
 const width=Math.min(.999,(.025+amplitude*amplitude*(thickRoots?.87:.52+.36*swell))*(a.presetParams?.rootWidth??1)*(root.child?.56:1));
 // A new root or fork picks one of the existing GPU pigments. Keep its
 // frequency band separate so the colour never changes the motion.
 if(a.elementHue&&root.pigment==null)root.pigment=Math.floor(a.elementHue()*bandCount/360);
 const color=a.elementHue?root.pigment:root.band;
 const point=[(root.x*2-1)*(wrap?1:zoom*1.14),(1-root.y*2)*(wrap?1:zoom*1.14),zoom,t,color+width,amplitude];
 const tipOffset=tips++*6;
 s.tips.set(point,tipOffset);
 const accent=Math.max(0,v-band.slow);
 s.tips[tipOffset+5]=clamp(amplitude+accent*(brightTips?1.25:.37)+swell*.47);
 if(capture){
  if(root.anchor){
   s.segments.set(root.anchor,lines*12);s.segments.set(point,lines*12+6);lines++;
  }
  root.anchor=point;
 }
 if(band.hit&&!root.child&&root.cooldown<=0&&!forks.has(root.band)&&pressure<.82){
  const sign=next.level>=prev.level?1:-1;
  children.push({...root,angle:root.angle+sign*rand(.48,.88),seed:root.seed+17,anchor:null,pigment:null,child:true,age:0,weak:0});
  root.angle-=sign*(.11+swell*.25);
  root.cooldown=2.4;forks.add(root.band);
 }
}
s.roots=s.roots.filter(root=>!root.dead).concat(children);
// Circular GPU history. Upload only new branches, never the old network.
while(s.count&&t-s.births[(s.head-s.count+capacity)%capacity]>=lifetime)s.count--;
if(lines){
 const first=Math.min(capacity-s.head,lines);
 s.births.fill(t,s.head,s.head+first);
 if(first<lines)s.births.fill(t,0,lines-first);
 gl.bufferSubData(gl.ARRAY_BUFFER,s.head*48,s.segments,0,first*12);
 if(first<lines)gl.bufferSubData(gl.ARRAY_BUFFER,0,s.segments,first*12,(lines-first)*12);
 s.head=(s.head+lines)%capacity;s.count=Math.min(capacity,s.count+lines);
}
gl.clearColor(.006,.012,.032,1);gl.clear(gl.COLOR_BUFFER_BIT);
gl.uniform3f(s.view,t,1/fadeSeconds,Math.min(W,H));
gl.uniform2f(s.resolution,W,H);
gl.uniform1i(s.brightTips,Number(brightTips));
gl.uniform1i(s.movingStars,Number(stars));
gl.bindVertexArray(null);
gl.uniform1i(s.mode,2);
gl.drawArrays(gl.TRIANGLES,0,3);
gl.uniform1i(s.mode,0);
gl.bindVertexArray(s.lineArray);
function drawSegments(start,count){
 for(let i=0;i<4;i++){
  gl.vertexAttribPointer(i,i%2===0?4:2,gl.FLOAT,false,48,start*48+Math.floor(i/2)*24+(i%2)*16);
 }
 gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
}
const oldest=(s.head-s.count+capacity)%capacity;
const contiguous=Math.min(s.count,capacity-oldest);
if(contiguous)drawSegments(oldest,contiguous);
if(contiguous<s.count)drawSegments(0,s.count-contiguous);
if(brightTips&&tips){
 gl.bufferSubData(gl.ARRAY_BUFFER,capacity*48,s.tips,0,tips*6);
 gl.bindVertexArray(s.tipArray);gl.uniform1i(s.mode,1);gl.drawArrays(gl.POINTS,capacity*2,tips);
}
if(a.directWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,w,h);
