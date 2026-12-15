// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Micélio · cada faixa do FFT alimenta uma família de raízes.
const dt=Math.min(.08,a.dt??1/60),analysisDt=Math.min(.1,a.analysisDt??dt);
const {width:w,height:h}=p,t=a.time??0,tau=Math.PI*2,size=Math.max(1,Math.min(w,h));
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo,hi)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const groups=Object.values(a.groups??{}).sort((x,y)=>x.low-y.low);
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const fft=detail??a.spectrum??[],hz=(detail?a.detailBinHz:a.binHz)||23.4375;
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
 uniform vec3 view;
 uniform bool tip;
 uniform vec3 palette[${bandCount}];
 out vec4 light;
 void main(){
  // XY is projected once at birth. Z controls apparent size and attenuation.
  gl_Position=vec4(point.xy,0.,1.);
  float strength;
  if(tip){
   gl_PointSize=clamp(view.z*point.z*(.010+.013*tint.y),4.,34.);
   strength=(.34+.44*tint.y)*smoothstep(.20,.43,tint.y);
  }else{
   float fade=clamp(1.-(view.x-point.w)*view.y,0.,1.);
   float trail=max(0.,fade*fade-${(discardFade*discardFade).toFixed(4)})/${(1-discardFade*discardFade).toFixed(4)};
   strength=trail*(.46+.47*tint.y);
  }
  light=vec4(palette[int(tint.x)],strength*point.z);
 }`],[gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec4 light;
 uniform bool tip;
 out vec4 color;
 void main(){
  vec3 rgb=light.rgb;
  if(tip){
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
 s.view=gl.getUniformLocation(program,'view');s.tip=gl.getUniformLocation(program,'tip');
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
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
 s.births=new Float64Array(capacity);
 s.count=s.head=0;s.segments=new Float32Array(64*12);s.tips=new Float32Array(64*6);
 s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
 s.bands=Array.from({length:bandCount},(_,i)=>({lo:28*Math.pow(620,i/bandCount),hi:28*Math.pow(620,(i+1)/bandCount),level:0,slow:0,hit:false}));
 s.roots=s.bands.map((_,band)=>({
  band,z:rand(-.21,.21),pitch:0,x:rand(.15,.85),y:rand(.14,.86),angle:rand(0,tau),seed:rand(0,500),cooldown:0,age:0,child:false,heading:0,
 }));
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
 band.hit=band.level>.30&&band.level-band.slow>.15;
}


const children=[],mouse=a.mouse??{};
const margin=Math.min(size*.45,Math.max(6,size*.17));
const edgeBias=(coordinate,span)=>{
 const strength=clamp(1-Math.min(coordinate,span-coordinate)/margin);
 return (coordinate<span*.5?1:-1)*strength*strength*(3-2*strength);
};
const forks=new Set(s.roots.filter(root=>root.child).map(root=>root.band));
for(const root of s.roots){
 const band=s.bands[root.band],v=band.level;
 root.age+=dt;root.cooldown-=dt;
 if(mouse.clicked&&!root.child){
  root.anchor=null;root.z=0;root.pitch=0;root.x=clamp((mouse.nx??.5)+rand(-.13,.13));root.y=clamp((mouse.ny??.5)+rand(-.13,.13));
 }
 if(root.child){
  root.weak=v<.16?(root.weak??0)+dt:Math.max(0,(root.weak??0)-dt*2);
  if(root.weak>.85||root.age>16){root.dead=true;continue;}
 }
 if(v<.043){root.anchor=null;continue;}
 const rank=root.band/(bandCount-1),prev=s.bands[Math.max(0,root.band-1)],next=s.bands[Math.min(bandCount-1,root.band+1)];
 const neighbor=Math.max(prev.level,next.level);
 const directionBias=(next.level-prev.level)*1.7;
 root.heading+=(.48+neighbor*.80+v*.35)*dt;
 // O ruído fornece o lado da curva. Só a faixa vizinha abre ou fecha a curva.
 const yaw=.67*Math.sin(root.seed+root.heading)+.33*Math.cos(root.heading*2.4+rank*12);
 root.angle+=dt*(yaw*(.22+neighbor*3.9)+directionBias);
 const px=root.x*w,py=root.y*h,edgeX=edgeBias(px,w),edgeY=edgeBias(py,h);
 const pressure=Math.max(Math.abs(edgeX),Math.abs(edgeY));
 if(pressure>0){
  const desired=Math.atan2(edgeY,edgeX);
  let turn=Math.atan2(Math.sin(desired-root.angle),Math.cos(desired-root.angle));
  if(Math.abs(turn)>Math.PI-.035)turn=(yaw<0?-1:1)*Math.PI;
  root.angle+=turn*(1-Math.exp(-dt*pressure*6.8));
 }
 // A continuous inclination lets forks inherit depth without jumping at birth.
 const incline=.88*Math.sin(root.seed+root.heading*.53)-root.z*2.8;
 root.pitch+=(incline-root.pitch)*(1-Math.exp(-dt*1.6));
 const amplitude=Math.sqrt(v);
 const distance=(.52*v+.94*amplitude)*(36+rank*32)*dt;
 root.z=clamp(root.z+Math.sin(root.pitch)*distance/size,-.34,.34);
 const speed=distance*Math.cos(root.pitch);
 root.x+=Math.cos(root.angle)*speed/w;root.y+=Math.sin(root.angle)*speed/h;
 const overshoot=Math.max(3,size*.022);
 if(root.x*w<-overshoot||root.x*w>w+overshoot||root.y*h<-overshoot||root.y*h>h+overshoot){
  if(root.child){root.dead=true;continue;}
  root.x=clamp(root.x,margin*.18/w,1-margin*.18/w);
  root.y=clamp(root.y,margin*.18/h,1-margin*.18/h);
  root.angle=Math.atan2(edgeY,edgeX);
  continue;
 }
 const zoom=1.55/(1.8+root.z);
 const point=[(root.x*2-1)*zoom,(1-root.y*2)*zoom,zoom,t,root.band,amplitude];
 const tipOffset=tips++*6;
 s.tips.set(point,tipOffset);
 const accent=Math.max(0,v-band.slow);
 s.tips[tipOffset+5]=clamp(amplitude+accent*.48);
 if(capture){
  if(root.anchor){
   s.segments.set(root.anchor,lines*12);s.segments.set(point,lines*12+6);lines++;
  }
  root.anchor=point;
 }
 if(band.hit&&!root.child&&root.cooldown<=0&&!forks.has(root.band)&&pressure<.82){
  const sign=next.level>=prev.level?1:-1;
  children.push({...root,angle:root.angle+sign*rand(.48,.88),seed:root.seed+17,anchor:null,child:true,age:0,weak:0});
  root.angle-=sign*.14;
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
gl.uniform1i(s.tip,0);
const oldest=(s.head-s.count+capacity)%capacity;
const contiguous=Math.min(s.count,capacity-oldest);
if(contiguous)gl.drawArrays(gl.LINES,oldest*2,contiguous*2);
if(contiguous<s.count)gl.drawArrays(gl.LINES,0,(s.count-contiguous)*2);
if(tips){
 gl.bufferSubData(gl.ARRAY_BUFFER,capacity*48,s.tips,0,tips*6);
 gl.uniform1i(s.tip,1);gl.drawArrays(gl.POINTS,capacity*2,tips);
}
if(a.directWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,w,h);
