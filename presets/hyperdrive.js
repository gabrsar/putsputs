// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @element-color 258
// Mirrored spectral tunnel with outward-growing musical terrain and sparse integrated landmarks.
const fragment=`#version 300 es
precision highp float;
uniform int iQuality,iModel;
uniform vec2 iDriveTuning;
uniform vec3 iResolution;
uniform sampler2D iWall;
uniform float iPhase,iLamp,iClock;
uniform vec4 iLights[4];
uniform vec3 iLightColors[4];
out vec4 outputColor;
const float PI=3.14159265359;
const float TAU=6.28318530718;
const float GRID=64., CELL_TIME=.36;
float ageAt(float z){
 float age=log(220./max(.01,z))/.22;
 return (iModel&2)!=0?30.20-age:age;
}
float rowAt(float age){return clamp((age-iPhase)/.24,0.,126.999);}
vec4 material(float u,float row){
 // Hardware interpolation preserves the wrapped lanes and the smoothed row blend.
 float y=(floor(row)+.5+smoothstep(0.,1.,fract(row)))/128.;
 return textureLod(iWall,vec2(u,y),0.);
}
vec2 bend(float z,float born){
 float envelope=z/(z+5.);
 return vec2(sin(born*.19)*.70+sin(born*.083)*.22,cos(born*.157)*.62)*envelope;
}
float twist(float born){return born*.065+.20*sin(born*.11);}
vec3 illumination(vec3 p,vec3 normal){
 vec3 c=vec3(0.);
 for(int i=0;i<4;i++){
  vec3 delta=iLights[i].xyz-p;float d2=dot(delta,delta);
  c+=iLightColors[i]*iLights[i].w*(.08+.92*max(0.,dot(normal,normalize(delta))))/(1.+d2*.65);
 }
 return c;
}
float terrainVertex(vec2 grid){
 float theta=(grid.x/GRID)*TAU-PI,born=grid.y*CELL_TIME;
 float u=grid.x/GRID+.5/128.;
 float row=rowAt(iClock-born);
 float energy=textureLod(iWall,vec2(u,(row+.5)/128.),0.).a;
 float ridge=sin(theta*3.+born*.13)+.45*sin(theta*5.-born*.21);
 // A shallow relief keeps the closely spaced opening ribs from folding over.
 float depth=born<0.?.125:.34;
 return .10+.16*pow(.5+.5*sin(born*.31+sin(theta*2.)*.65),3.)*(.6+.4*ridge)+depth*pow(energy,1.45);
}
float relief(float theta,float born){
 float weight=smoothstep(3.,9.,iClock-born);
 if(weight<=0.)return .18;
 // Smooth quad interpolation keeps frequency relief continuous across cell edges.
 vec2 grid=vec2(fract((theta+PI)/TAU)*GRID,born/CELL_TIME),id=floor(grid),f=fract(grid);
 float a=terrainVertex(id),b=terrainVertex(id+vec2(1,0));
 float c=terrainVertex(id+vec2(0,1)),d=terrainVertex(id+vec2(1,1));
 vec2 blend=f*f*(3.-2.*f);
 float height=mix(mix(a,b,blend.x),mix(c,d,blend.x),blend.y);
 float displacement=(iModel&8)!=0?.19*sin(theta*5.+born*1.33)+.07*cos(theta*8.-born*.59):0.;
 return mix(.18,height+displacement,weight);
}
void renderImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 vec3 ray=normalize(vec3(p,1.82));
 float radial2=max(.00008*.00008,dot(ray.xy,ray.xy));
 float wallT=2.*inversesqrt(radial2);
 for(int i=0;i<4;i++){
  if(i>=2+iQuality)break;
  float z=wallT*ray.z,born=iClock-ageAt(z);
  vec2 center=bend(z,born);
  float height=.22;
  if(i>=2){
   vec2 q=ray.xy*wallT-center;
   height=relief(atan(q.y,q.x)-twist(born),born);
  }
  float radius=2.-height,d=dot(ray.xy,center);
  wallT=(d+sqrt(max(.000001,d*d+radial2*(radius*radius-dot(center,center)))))/radial2;
 }
 vec3 point=ray*wallT;
 float age=ageAt(point.z),row=rowAt(age),born=iClock-age;
 vec2 q=point.xy-bend(point.z,born);
 float theta=atan(q.y,q.x)-twist(born),u=fract((theta+PI)/TAU);
 // Cells are anchored to their birth time, so their seams travel with the history.
 vec2 grid=vec2(u*GRID,born/CELL_TIME);
 vec2 cell=fract(grid)-.5;
 float edge=min(.5-abs(cell.x),.5-abs(cell.y));
 float footprint=max(fwidth(grid.x),fwidth(grid.y));
 float aa=max(.003,footprint*.45);
 float face=smoothstep(.010-aa,.024+aa,edge);
 float detail=1.-smoothstep(.35,1.15,footprint);
 face=mix(.82,face,detail);
 vec4 paint=material(u,row);
 if(detail>0.){
  float cellBorn=(floor(grid.y)+.5)*CELL_TIME;
  float sampleU=(floor(grid.x)+.5)/GRID;
  paint=mix(paint,material(sampleU,rowAt(iClock-cellBorn)),detail);
 }
 vec3 n=normalize(cross(dFdx(point),dFdy(point)));
 if(dot(n,vec3(-q,0.))<0.)n=-n;
 float amplitude=pow(paint.a,2.15);
 vec3 tint=paint.rgb;
 float facet=.28+.72*max(0.,dot(n,normalize(vec3(-.5,.75,-.35))));
 vec3 light=vec3(.002,.003,.005)+tint*(.010+amplitude*(.88+.09*face)*facet);
 light*=.94+.06*face;
 light+=tint*(.025+amplitude*.28)*(1.-face)*detail;
 // Edge light uses the frozen row amplitude, never the current spectrum.
 float grazing=1.-clamp(abs(dot(ray,n)),0.,1.);
 float bevel=exp(-abs(edge-.052)/max(aa,.016))*detail;
 light+=tint*paint.a*(.14+.31*grazing*grazing)*(.48+.52*face);
 light+=mix(tint,vec3(.68,.91,1.),.34)*bevel*(.018+.19*paint.a);
 if((iModel&1)!=0){
  float wire=(1.-face)*detail;
  light=(tint+vec3(.028,.11,.16))*(.085+amplitude*.93)*wire+vec3(.002,.004,.008);
 }
 // Luster comes from the recorded wall and alternate banks along the passage.
 float bank=.5+.5*cos(born*.28);
 float reflectance=.35+.12*bank+.20*paint.a;
 light+=illumination(point,n)*reflectance*(.88+.12*face);
 float facing=max(0.,dot(n,-ray));
 light+=tint*amplitude*bank*.085*facing*facing*facing;
 float sourceFade=smoothstep(-.4,1.4,age);
 light*=sourceFade;
 vec2 sourcePosition=bend(220.,iClock)*1.82/220.;
 float sourceRadius=length(p-sourcePosition);
 if(sourceRadius<.12&&(iModel&2)==0){
  float birthEdge=abs(sourceRadius-.020);
  float birth=exp(-birthEdge/.004)*(.10+iLamp*.35)+exp(-sourceRadius*90.)*iLamp*.06;
  light+=material(u,0.).rgb*birth*iDriveTuning.y;
 }
 light*=1.-.27*smoothstep(.7,2.3,length(p));
 color=vec4(1.-exp(-light*1.7*iDriveTuning.x),1.);
}
void mainImage(out vec4 color,in vec2 pixel){renderImage(color,pixel);}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;

const COUNT=128,LANES=128,SAMPLE=.24;
const audio=window.avsShaderAudio(a,s);
const dt=Math.max(0,Math.min(.1,a.dt??1/60));
const analysisDt=Math.max(0,Math.min(.1,a.analysisDt??dt));
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const hsv=(h,sat,v)=>{const k=n=>(n+h*6)%6;return [5,3,1].map(n=>v-v*sat*Math.max(0,Math.min(k(n),4-k(n),1)));};
if(!s.hyper||a.time<s.hyper.lastTime){
 s.hyper={clock:0,next:SAMPLE,serial:0,lastTime:a.time,records:[],colors:new Float32Array(COUNT*LANES*4)};
 if(s.surface)s.surface.uploaded=null;
}
const tube=s.hyper;tube.lastTime=a.time;
const snapshot=(born,serial,history)=>{
 const values=[],rotation=born*.012*Math.PI;
 const ringHue=a.elementHue?.(Math.floor(serial/5));
 const seed=(a.seed??1337)*.013;
 for(let i=0;i<LANES;i++){
  // Two complete mirrored frequency copies: 0 → 1 → 0, 0 → 1 → 0.
  const phase=(i/LANES-rotation/(Math.PI*2))*2,f=1.-Math.abs(2.*(phase-Math.floor(phase))-1.);
  const hz=25*Math.pow(480,f);
  let value;
  if(born<0){
   // Only fill the unseen past. These luminous ribs leave with the wall,
   // without raising the noise floor of any incoming music.
   const band=history?.groups.find(g=>g.low<=hz&&hz<g.high);
   const ridge=.5+.5*Math.cos(f*13.-born*.83+seed);
   const arch=.5+.5*Math.cos(born*3.4+1.8*ridge+seed);
   const opening=.14+.30*ridge**3+.31*arch**5;
   value=clamp(opening+(band?.recordedLevel??0)*(1-opening));
  }else{
   const at=f*10.999,lo=Math.floor(at),blend=at-lo;
   const note=audio.spectrum[lo]*(1-blend)+audio.spectrum[Math.min(11,lo+1)]*blend;
   const bin=hz/Math.max(1,a.binHz||23.4375),spectrum=a.spectrum||[];
   const index=Math.min(spectrum.length-1,Math.max(0,Math.floor(bin)));
   value=clamp(note*.65+(spectrum[index]||0)*.35);
  }
  const hue=ringHue==null?((.57+born*.006+f*.035)%1+1)%1:ringHue/360;
  values.push(...hsv(hue,.62,.85),value);
 }
 return Object.freeze({born,serial,rotation,colors:Object.freeze(values),shape:Object.freeze([
  (audio.body[0]-audio.body[1])*.08,(audio.body[1]-audio.body[2])*.06,
  Math.sin(born*.07)*.025,serial])});
};
if(!tube.records.length){
 const history=a.visualHistory??[];
 let j=history.length-1;
 for(let i=0;i<COUNT;i++){
  const born=-i*SAMPLE,time=a.time+born;
  while(j>=0&&history[j].time>time)j--;
  const sample=j>=0&&time-history[j].time<SAMPLE?history[j]:null;
  tube.records.push(snapshot(born,-i,sample));
 }
}
tube.clock+=dt;
while(tube.clock+1e-8>=tube.next){tube.records.unshift(snapshot(tube.next,++tube.serial));tube.records.length=COUNT;tube.next+=SAMPLE;}
if(!s.surface){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 indisponível.');
 const program=gl.createProgram();
 const compile=(kind,source)=>{const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(message);}gl.attachShader(program,shader);gl.deleteShader(shader);};
 try{
  compile(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`);
  compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }catch(error){gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;}
 const wall=gl.createTexture(),uniform=name=>gl.getUniformLocation(program,name);
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,wall);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,LANES,COUNT,0,gl.RGBA,gl.FLOAT,null);
 s.surface={canvas,gl,program,wall,resolution:uniform('iResolution'),wallUniform:uniform('iWall'),phase:uniform('iPhase'),lamp:uniform('iLamp'),clock:uniform('iClock'),quality:uniform('iQuality'),model:uniform('iModel'),lights:uniform('iLights[0]'),lightColors:uniform('iLightColors[0]'),uploaded:null};
 s.dispose=()=>{canvas.remove();gl.deleteTexture(wall);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
const surface=s.surface,{canvas,gl,program}=surface;
const scale=a.shaderScale??1;
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.useProgram(program);
s.driveTuningUniform??=gl.getUniformLocation(program,'iDriveTuning');
gl.uniform2f(s.driveTuningUniform,a.presetParams?.wallLight??1,a.presetParams?.sourceGlow??1);
gl.viewport(0,0,width,height);
const model=a.presetParams?.model??0;
gl.uniform1i(surface.quality,a.shaderTier??3);
gl.uniform1i(surface.model,model);
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,surface.wall);
if(surface.uploaded!==tube.serial){
 for(let i=0;i<COUNT;i++)tube.colors.set(tube.records[i].colors,i*LANES*4);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,LANES,COUNT,gl.RGBA,gl.FLOAT,tube.colors);
 surface.uploaded=tube.serial;
}
gl.uniform1i(surface.wallUniform,1);
gl.uniform3f(surface.resolution,width,height,1);
gl.uniform1f(surface.phase,tube.clock-tube.records[0].born);
const body=audio.body.reduce((sum,v)=>sum+v,0)/audio.body.length;
const lampTarget=Number.isFinite(a.rhythm?.energy)?clamp(body*.68+a.rhythm.energy*.32):body;
surface.lampLevel??=lampTarget;
const lampTime=lampTarget>surface.lampLevel ? .18 : .52;
surface.lampLevel+=(lampTarget-surface.lampLevel)*(1.-Math.exp(-analysisDt/lampTime));
gl.uniform1f(surface.lamp,surface.lampLevel);
gl.uniform1f(surface.clock,tube.clock);
gl.activeTexture(gl.TEXTURE0);
// One opaque wall pass. No spawned geometry or competing depth surfaces.
const phase=tube.clock-tube.records[0].born;
// Four bounded sources sampled from luminous historical cells. No extra render pass.
const candidates=[];
for(let row=0;row<COUNT;row+=4){
 const record=tube.records[row],age=row*SAMPLE+phase,z=220*Math.exp(-(((model&2)!==0)?30.20-age:age)*.22);
 if(z<1.3||z>45)continue;
 const falloff=Math.exp(-Math.abs(Math.log(z/6.))*.28);
 for(let lane=0;lane<LANES;lane+=4){
  const power=Math.pow(record.colors[lane*4+3],2.15);
  candidates.push({record,lane,z,power,relevance:power*falloff});
 }
}
candidates.sort((a,b)=>b.relevance-a.relevance);
const chosen=[];
for(const c of candidates){
 if(chosen.some(v=>Math.abs(v.z-c.z)<2.5&&Math.abs(v.lane-c.lane)<20))continue;
 chosen.push(c);if(chosen.length===4)break;
}
surface.lightData??=new Float32Array(16);surface.lightTints??=new Float32Array(12);
const targetLights=surface.targetLights??=new Float32Array(16);
const targetTints=surface.targetTints??=new Float32Array(12);
targetLights.fill(0);
targetTints.fill(0);
for(let i=0;i<chosen.length;i++){
 const {record,lane,z,power}=chosen[i],born=record.born;
 const angle=lane/LANES*Math.PI*2-Math.PI+born*(a.presetParams?.driveLampTwist??.065)+.20*Math.sin(born*.11),envelope=z/(z+5.);
 targetLights.set([Math.cos(angle)*1.62+(Math.sin(born*.19)*.70+Math.sin(born*.083)*.22)*envelope,Math.sin(angle)*1.62+Math.cos(born*.157)*.62*envelope,z,power*3.5],i*4);
 const color=lane*4;
 targetTints.set([record.colors[color],record.colors[color+1],record.colors[color+2]],i*3);
}
// Retain local illumination but remove abrupt hotspot changes and sparkling cores.
const smoothing=surface.lightsReady?1.-Math.exp(-analysisDt/(a.presetParams?.driveLampResponse??.85)):1.;
for(let i=0;i<16;i++)surface.lightData[i]+=(targetLights[i]-surface.lightData[i])*smoothing;
for(let i=0;i<12;i++)surface.lightTints[i]+=(targetTints[i]-surface.lightTints[i])*smoothing;
surface.lightsReady=true;
gl.uniform4fv(surface.lights,surface.lightData);gl.uniform3fv(surface.lightColors,surface.lightTints);

if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'hyperdrive');else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
