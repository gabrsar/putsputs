// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Mirrored spectral tunnel with outward-growing musical terrain and sparse integrated landmarks.
const fragment=`#version 300 es
precision highp float;
uniform int iQuality;
uniform vec3 iResolution;
uniform sampler2D iWall,iShapes;
uniform float iPhase,iLamp,iClock;
uniform vec4 iLights[4];
uniform vec3 iLightColors[4];
out vec4 outputColor;
const float PI=3.14159265359;
const float TAU=6.28318530718;
const float GRID=64., CELL_TIME=.36;
float hash(float n){return fract(sin(n*127.13+71.7)*43758.5453);}
float ageAt(float z){return log(220./max(.01,z))/.22;}
float depthAt(float age){return 220.*exp(-max(0.,age)*.22);}
float rowAt(float z){return clamp((ageAt(z)-iPhase)/.24,0.,126.999);}
vec4 section(float row){return texelFetch(iShapes,ivec2(0,int(clamp(row,0.,127.))),0);}
vec4 material(float u,float row){
 float x=fract(u)*128.-.5;int i=int(floor(x)),j=int(floor(row));
 vec4 a=mix(texelFetch(iWall,ivec2((i+128)%128,j),0),texelFetch(iWall,ivec2((i+129)%128,j),0),fract(x));
 vec4 b=mix(texelFetch(iWall,ivec2((i+128)%128,min(127,j+1)),0),texelFetch(iWall,ivec2((i+129)%128,min(127,j+1)),0),fract(x));
 return mix(a,b,smoothstep(0.,1.,fract(row)));
}
vec2 bend(float z){
 float born=iClock-ageAt(z),envelope=z/(z+5.);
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
 int lane=int(mod(grid.x*(128./GRID)+128.,128.));
 float row=clamp(((iClock-born)-iPhase)/.24,0.,126.999);
 int lo=int(floor(row));
 float energy=mix(texelFetch(iWall,ivec2(lane,lo),0).a,
                  texelFetch(iWall,ivec2(lane,lo+1),0).a,fract(row));
 float ridge=sin(theta*3.+born*.13)+.45*sin(theta*5.-born*.21);
 return .10+.16*pow(.5+.5*sin(born*.31+sin(theta*2.)*.65),3.)*(.6+.4*ridge)+.34*pow(energy,1.45);
}
float relief(float theta,float born){
 // Smooth quad interpolation keeps frequency relief continuous across cell edges.
 vec2 grid=vec2(fract((theta+PI)/TAU)*GRID,born/CELL_TIME),id=floor(grid),f=fract(grid);
 float a=terrainVertex(id),b=terrainVertex(id+vec2(1,0));
 float c=terrainVertex(id+vec2(0,1)),d=terrainVertex(id+vec2(1,1));
 vec2 blend=f*f*(3.-2.*f);
 float height=mix(mix(a,b,blend.x),mix(c,d,blend.x),blend.y);
 return mix(.18,height,smoothstep(3.,9.,iClock-born));
}
void renderImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 vec3 ray=normalize(vec3(p,1.82));
 float radial=max(.00008,length(ray.xy)),wallT=2./radial;
 float theta=0.,born=0.;
 for(int i=0;i<4;i++){
  if(i>=2+iQuality)break;
  float z=wallT*ray.z;vec2 center=bend(z);
  born=iClock-ageAt(z);vec2 q=ray.xy*wallT-center;
  theta=atan(q.y,q.x)-twist(born);
  float polygon=1.;
  float height=i<2?.22:relief(theta,born);
  float radius=(2.-height)*polygon,d=dot(ray.xy,center);
  wallT=(d+sqrt(max(.000001,d*d+radial*radial*(radius*radius-dot(center,center)))))/(radial*radial);
 }
 vec3 point=ray*wallT;vec2 q=point.xy-bend(point.z);
 float age=ageAt(point.z),row=rowAt(point.z);born=iClock-age;
 theta=atan(q.y,q.x)-twist(born);float u=fract((theta+PI)/TAU);
 // Cells are anchored to their birth time, so their seams travel with the history.
 vec2 grid=vec2(u*GRID,born/CELL_TIME);
 vec2 cell=fract(grid)-.5;
 float edge=min(.5-abs(cell.x),.5-abs(cell.y));
 float footprint=max(fwidth(grid.x),fwidth(grid.y));
 float aa=max(.003,footprint*.45);
 float face=smoothstep(.010-aa,.024+aa,edge);
 float detail=1.-smoothstep(.35,1.15,footprint);
 face=mix(.82,face,detail);
 float cellBorn=(floor(grid.y)+.5)*CELL_TIME;
 float sampleRow=clamp(((iClock-cellBorn)-iPhase)/.24,0.,126.999);
 float sampleU=fract((floor(grid.x)+.5)/GRID);
 vec4 paint=mix(material(u,row),material(sampleU,sampleRow),detail);
 vec3 n=normalize(cross(dFdx(point),dFdy(point)));
 if(dot(n,vec3(-q,0.))<0.)n=-n;
 float amplitude=pow(paint.a,2.15);
 vec3 tint=paint.rgb;
 float facet=.28+.72*max(0.,dot(n,normalize(vec3(-.5,.75,-.35))));
 vec3 light=vec3(.002,.003,.005)+tint*(.010+amplitude*(.88+.09*face)*facet);
 light*=.94+.06*face;
 light+=tint*(.025+amplitude*.28)*(1.-face)*detail;
 light+=illumination(point,n)*(.40+.05*face);
 float sourceFade=smoothstep(-.4,1.4,age);
 light*=sourceFade;
 vec2 sourcePosition=bend(220.)*1.82/220.;
 float sourceRadius=length(p-sourcePosition);
 float birthEdge=abs(sourceRadius-.020);
 vec3 source=material(u,0.).rgb;
 float birth=exp(-birthEdge/.004)*(.10+iLamp*.35)+exp(-sourceRadius*90.)*iLamp*.06;
 light+=source*birth;
 light*=1.-.27*smoothstep(.7,2.3,length(p));
 color=vec4(1.-exp(-light*1.7),1.);
}
void mainImage(out vec4 color,in vec2 pixel){renderImage(color,pixel);}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;

const COUNT=128,LANES=128,SAMPLE=.24;
const audio=window.avsShaderAudio(a,s),dt=Math.max(0,Math.min(.1,a.dt??1/60));
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const hsv=(h,sat,v)=>{const k=n=>(n+h*6)%6;return [5,3,1].map(n=>v-v*sat*Math.max(0,Math.min(k(n),4-k(n),1)));};
if(!s.hyper||a.time<s.hyper.lastTime)s.hyper={clock:0,next:SAMPLE,serial:0,lastTime:a.time,records:[],colors:new Float32Array(COUNT*LANES*4),shapes:new Float32Array(COUNT*4)};
const tube=s.hyper;tube.lastTime=a.time;
const snapshot=(born,serial)=>{
 const values=[],rotation=born*.012*Math.PI;
 for(let i=0;i<LANES;i++){
  // Two complete mirrored frequency copies: 0â†’1â†’0, 0â†’1â†’0.
  const phase=(i/LANES-rotation/(Math.PI*2))*2,f=1.-Math.abs(2.*(phase-Math.floor(phase))-1.);
  const at=f*10.999,lo=Math.floor(at),blend=at-lo;
  const note=audio.spectrum[lo]*(1-blend)+audio.spectrum[Math.min(11,lo+1)]*blend;
  const hz=25*Math.pow(480,f),bin=hz/Math.max(1,a.binHz||23.4375),spectrum=a.spectrum||[];
  const index=Math.min(spectrum.length-1,Math.max(0,Math.floor(bin)));
  const value=clamp(note*.65+(spectrum[index]||0)*.35);
  const hue=((.57+born*.006+f*.035)%1+1)%1;
  values.push(...hsv(hue,.62,.85),value);
 }
 return Object.freeze({born,serial,rotation,colors:Object.freeze(values),shape:Object.freeze([
  (audio.body[0]-audio.body[1])*.08,(audio.body[1]-audio.body[2])*.06,
  Math.sin(born*.07)*.025,serial])});
};
if(!tube.records.length)for(let i=0;i<COUNT;i++)tube.records.push(snapshot(-i*SAMPLE,-i));
tube.clock+=dt;
while(tube.clock+1e-8>=tube.next){tube.records.unshift(snapshot(tube.next,++tube.serial));tube.records.length=COUNT;tube.next+=SAMPLE;}
if(!s.surface){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 indisponÃ­vel.');
 const program=gl.createProgram();
 const compile=(kind,source)=>{const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(message);}gl.attachShader(program,shader);gl.deleteShader(shader);};
 try{
  compile(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`);
  compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }catch(error){gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;}
 const texture=(unit,width)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,COUNT,0,gl.RGBA,gl.FLOAT,null);return t;};
 const wall=texture(1,LANES),shapes=texture(2,1),uniform=n=>gl.getUniformLocation(program,n);
 s.surface={canvas,gl,program,wall,shapes,resolution:uniform('iResolution'),wallUniform:uniform('iWall'),shapeUniform:uniform('iShapes'),phase:uniform('iPhase'),lamp:uniform('iLamp'),clock:uniform('iClock'),lights:uniform('iLights[0]'),lightColors:uniform('iLightColors[0]'),uploaded:null};
 s.dispose=()=>{canvas.remove();gl.deleteTexture(wall);gl.deleteTexture(shapes);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
const surface=s.surface,{canvas,gl,program}=surface;
const scale=a.shaderScale??1;
const effectProgram=s.surface.program;
gl.useProgram(effectProgram);
s.effectQuality??=gl.getUniformLocation(effectProgram,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.useProgram(program);gl.viewport(0,0,width,height);
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,surface.wall);
gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,surface.shapes);
if(surface.uploaded!==tube.serial){
 for(let i=0;i<COUNT;i++){tube.colors.set(tube.records[i].colors,i*LANES*4);tube.shapes.set(tube.records[i].shape,i*4);}
 gl.activeTexture(gl.TEXTURE1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,LANES,COUNT,gl.RGBA,gl.FLOAT,tube.colors);
 gl.activeTexture(gl.TEXTURE2);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1,COUNT,gl.RGBA,gl.FLOAT,tube.shapes);
 surface.uploaded=tube.serial;
}
gl.uniform1i(surface.wallUniform,1);gl.uniform1i(surface.shapeUniform,2);
gl.uniform3f(surface.resolution,width,height,1);
gl.uniform1f(surface.phase,tube.clock-tube.records[0].born);
gl.uniform1f(surface.lamp,audio.body.reduce((sum,v)=>sum+v,0)/audio.body.length);
gl.uniform1f(surface.clock,tube.clock);
gl.activeTexture(gl.TEXTURE0);
// One opaque wall pass. No spawned geometry or competing depth surfaces.
const phase=tube.clock-tube.records[0].born;
// Four bounded sources sampled from luminous historical cells. No extra render pass.
const candidates=[];
for(let row=0;row<COUNT;row+=4){
 const record=tube.records[row],age=row*SAMPLE+phase,z=220*Math.exp(-age*.22);
 if(z<1.3||z>45)continue;
 for(let lane=0;lane<LANES;lane+=4){
  const energy=record.colors[lane*4+3];
  candidates.push({record,lane,z,power:Math.pow(energy,2.15)});
 }
}
const relevance=c=>c.power*Math.exp(-Math.abs(Math.log(c.z/6.))*.28);
candidates.sort((a,b)=>relevance(b)-relevance(a));
const chosen=[];
for(const c of candidates){
 if(chosen.some(v=>Math.abs(v.z-c.z)<2.5&&Math.abs(v.lane-c.lane)<20))continue;
 chosen.push(c);if(chosen.length===4)break;
}
surface.lightData??=new Float32Array(16);surface.lightTints??=new Float32Array(12);
const targetLights=new Float32Array(16),targetTints=new Float32Array(12);
for(let i=0;i<chosen.length;i++){
 const {record,lane,z,power}=chosen[i],born=record.born;
 const angle=lane/LANES*Math.PI*2-Math.PI+born*.065+.20*Math.sin(born*.11),envelope=z/(z+5.);
 targetLights.set([Math.cos(angle)*1.62+(Math.sin(born*.19)*.70+Math.sin(born*.083)*.22)*envelope,Math.sin(angle)*1.62+Math.cos(born*.157)*.62*envelope,z,power*3.5],i*4);
 targetTints.set(record.colors.slice(lane*4,lane*4+3),i*3);
}
// Retain local illumination but remove abrupt hotspot changes and sparkling cores.
const smoothing=surface.lightsReady?1.-Math.exp(-dt/.85):1.;
for(let i=0;i<16;i++)surface.lightData[i]+=(targetLights[i]-surface.lightData[i])*smoothing;
for(let i=0;i<12;i++)surface.lightTints[i]+=(targetTints[i]-surface.lightTints[i])*smoothing;
surface.lightsReady=true;
gl.uniform4fv(surface.lights,surface.lightData);gl.uniform3fv(surface.lightColors,surface.lightTints);

if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'hyperdrive');else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
