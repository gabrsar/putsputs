// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Prism corridor: immutable material/shape snapshots recede from the viewer.
const SAMPLE=.25,COUNT=96;
const WAVE_TRANSIT=1.2,WAVE_INTERVAL=.1,WAVE_ROWS=12,WAVE_POINTS=97;
const dt=Math.max(.001,Math.min(.1,a.dt||1/60));
const audio=window.avsShaderAudio(a,s);
const hsv=(h,sat,value)=>{
 const hue=(h%360+360)%360/60,c=value*sat,x=c*(1-Math.abs(hue%2-1)),m=value-c;
 const rgb=hue<1?[c,x,0]:hue<2?[x,c,0]:hue<3?[0,c,x]:hue<4?[0,x,c]:hue<5?[x,0,c]:[c,0,x];
 return rgb.map(v=>v+m);
};
const hash=n=>{const value=Math.sin(n*127.13+71.7)*43758.5453;return value-Math.floor(value);};
function snapshot(born,serial,quiet=false){
 const low=quiet?0:audio.body[0],mid=quiet?0:audio.body[1],high=quiet?0:audio.body[2];
 const center=quiet?.45:audio.center,hue=189+center*83+(quiet?0:(a.music?.trend||0)*8);
 // The cut is cast once, so a turn travels back with its original enamel.
 const cut=quiet||a.reducedMotion?0:Math.sin(born*.32+.65*Math.sin(born*.113));
 const colors=Array.from({length:8},(_,i)=>{
  const note=quiet?0:audio.spectrum[Math.floor(i*12/8)],hit=quiet?0:audio.attack[Math.floor(i*3/8)];
  return Object.freeze([...hsv(hue+i*(14+1.8*cut)+(hash(serial*.31+i)-.5)*9,.62+.15*note,.48+.30*note),Math.max(note,hit*.65)]);
 });
 return Object.freeze({born,serial,colors:Object.freeze(colors),shape:Object.freeze([
  (low-mid)*.13,(high-low)*.09,(center-.5)*.10+.054*cut+(hash(serial*.23)-.5)*.025,hash(serial+17)])});
}
if(!s.prismHistory||a.time<s.prismHistory.lastTime){
 s.prismHistory={clock:0,nextBorn:SAMPLE,serial:0,lastTime:a.time,records:[],waveClock:0,charge:0,frontBass:0,waves:new Float32Array(WAVE_ROWS*WAVE_POINTS),energy:new Float32Array(WAVE_ROWS)};
 for(let i=0;i<COUNT;i++)s.prismHistory.records.push(snapshot(-i*SAMPLE,-i,i>0));
}
const history=s.prismHistory;
history.clock+=dt;history.lastTime=a.time;
while(history.clock+1e-8>=history.nextBorn){
 history.records.unshift(snapshot(history.nextBorn,++history.serial));
 if(history.records.length>COUNT)history.records.pop();
 history.nextBorn+=SAMPLE;
}
// Each incoming packet keeps a copy of the raw waveform until it reaches the lip.
let deposited=0;
if(history.clock>=history.waveClock){
 deposited=history.energy[WAVE_ROWS-1]*.38;
 history.energy.copyWithin(1,0,WAVE_ROWS-1);
 history.waves.copyWithin(WAVE_POINTS,0,(WAVE_ROWS-1)*WAVE_POINTS);
 let power=0,flux=0,previous=0;
 const waveform=a.waveform||[];
 for(let i=0;i<WAVE_POINTS;i++){
  const value=Math.max(-1,Math.min(1,(waveform[Math.floor(i/(WAVE_POINTS-1)*(waveform.length-1))]||0)*2.4));
  history.waves[i]=value;power+=value*value;
  if(i)flux+=(value-previous)**2;
  previous=value;
 }
 history.energy[0]=Math.min(1,Math.sqrt(power/WAVE_POINTS)+.35*Math.sqrt(flux/(WAVE_POINTS-1)));
 history.waveClock+=WAVE_INTERVAL;
}
history.charge=Math.min(1,history.charge*Math.exp(-dt/.85)+deposited);
history.frontBass+=(audio.body[0]-history.frontBass)*(1-Math.exp(-dt/.22));
const fragment=`#version 300 es
precision highp float;
uniform int iQuality;
uniform vec3 iResolution;
uniform float iPhase;
uniform sampler2D materials,shapes,waves;
uniform vec3 iSymmetry;
uniform vec3 iFront; // age of newest packet, collapse charge, smoothed bass
out vec4 outputColor;
const float PI=3.14159265;
vec4 shape(float row){return texelFetch(shapes,ivec2(0,int(clamp(row,0.,95.))),0);}
vec4 material(float row,int lane){return texelFetch(materials,ivec2(lane,int(clamp(row,0.,95.))),0);}
float facetAngle(float angle,float sides){return fract(angle*sides/(2.*PI)+.5);}
float polygon(float angle,float sides){
 float halfSector=PI/sides;
 return cos((facetAngle(angle,sides)-.5)*2.*halfSector)/cos(halfSector);
}
float depthAt(vec2 p){
 float angle=atan(p.y,p.x);
 float profile=mix(polygon(angle,iSymmetry.x),polygon(angle,iSymmetry.y),iSymmetry.z);
 return 2.6/max(.0001,length(p)*profile);
}
float ageAt(float z){return max(0.,log(max(1.,z/2.6))/.32);}
float rowAt(float age){return clamp((age-iPhase)/.25,0.,95.);}
// The paired carriers from the terrain approach the octagonal birth front.
// Their detuning, separation and waveform displacement vanish at the lip.
vec3 collapseFront(float radius,float angle,int lane){
 float u=fract(angle/(2.*PI)+.5);
 float x=(1.-abs(2.*u-1.))*float(${WAVE_POINTS-1});
 int bin=int(x);
 float aa=1.5/iResolution.y;
 vec3 cold=vec3(.22,.66,1.),warm=vec3(1.,.28,.57);
 vec3 enamel=material(0.,lane).rgb;
 vec3 light=vec3(0.);
 float phaseA=angle*11.;
 float phaseB=angle*12.;
 float detune=.023+.005*sin(iFront.x*.47+angle*2.);
 for(int packet=0;packet<${WAVE_ROWS};packet++){
  float progress=clamp((iFront.x+float(packet)*${WAVE_INTERVAL.toFixed(1)})/${WAVE_TRANSIT.toFixed(1)},0.,1.);
  float spread=1.-smoothstep(0.,1.,progress);
  float center=1.+spread*.57;
  if(abs(radius-center)>.15*spread+.032)continue;
  float raw=mix(texelFetch(waves,ivec2(bin,packet),0).r,
                texelFetch(waves,ivec2(min(bin+1,${WAVE_POINTS-1}),packet),0).r,fract(x));
  float envelope=sin(progress*PI*.5)*smoothstep(0.,.14,spread);
  float phase=phaseA-progress*9.;
  float otherPhase=phaseB-progress*9.65;
  float intensity=envelope*(.43+iFront.y*.05+iFront.z*.32+abs(raw)*.45);
  for(int pass=0;pass<2;pass++){
   if(pass>0&&iQuality==0)break;
   float carrier=float(pass)*2.-1.;
   float beat=sin(phase+carrier*.55*spread)+sin(otherPhase+carrier*.8*spread);
   float target=center+spread*(raw*.072+beat*detune+carrier*.020);
   float distance=abs(radius-target);
   float core=1.-smoothstep(aa,aa*2.3,distance);
   float halo=exp(-distance/(.009+.007*spread));
   vec3 tint=mix(enamel,pass==0?cold:warm,spread*.82);
   light+=tint*(core*.47+halo*.19)*intensity;
  }
 }
 float lip=abs(radius-1.);
 float seam=1.-smoothstep(.75/iResolution.y,2.0/iResolution.y,lip);
 light+=mix(enamel,cold,.29)*(exp(-lip*82.)*.057+seam*.11);
 return light;
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/(iResolution.y*.82);
 // Same two frozen cross sections remain neighbors for their whole lifetime.
 float z=depthAt(p),age=ageAt(z),row=rowAt(age);
 vec4 section=mix(shape(floor(row)),shape(ceil(row)),fract(row));
 vec2 q=p-section.xy*2.6/z;
 z=depthAt(q);age=ageAt(z);row=rowAt(age);
 float rowBase=floor(row);
 vec4 baseShape=shape(rowBase);
 section=mix(baseShape,shape(ceil(row)),fract(row));
 q=p-section.xy*2.6/z;
 float angle=atan(q.y,q.x)-section.z,angular=(angle+PI)*8./(2.*PI);
 int lane=int(mod(floor(angular),8.));
 vec4 paint=material(rowBase,lane);
 float u=fract(angular),v=fract(row),seed=baseShape.w;
 float fine=1.-smoothstep(.30,.9,fwidth(row));
 float uFrom=facetAngle(angle,iSymmetry.x),uTo=facetAngle(angle,iSymmetry.y);
 float edgeFrom=min(uFrom,1.-uFrom),edgeTo=min(uTo,1.-uTo),joint=min(v,1.-v);
 float edge=mix(edgeFrom,edgeTo,iSymmetry.z);
 float rail=mix(exp(-edgeFrom*96.),exp(-edgeTo*96.),iSymmetry.z),rib=exp(-joint*64.)*fine;
 // Fixed faceted enamel, polished chamfer and etched conductors. These patterns
 // depend on the segment's own coordinates/seed, never its current list index.
 float facet=.16+.16*cos((u-.5)*PI),bevel=exp(-edge*32.)*.15+rib*.28;
 float trace=pow(.5+.5*cos(u*75.+seed*6.28),28.)*.055*fine;
 float notches=pow(.5+.5*cos(v*31.4+seed*9.),20.)*rail*fine;
 float inlay=exp(-abs(u-(.25+seed*.45))*120.)*fine;
 vec3 enamel=paint.rgb*(facet+bevel+trace);
 vec3 metal=mix(vec3(.17,.27,.35),paint.rgb,.58);
 vec3 c=enamel+metal*(rail*.18+notches*.10)+paint.rgb*inlay*(.025+paint.a*.18);
 // Established colors only lose light with distance; present-day music is not
 // supplied to this pass. The last recorded cross section is subpixel-sized.
 float fade=exp(-age*.105)*(1.-smoothstep(23.1,23.75,age));
 c*=fade*smoothstep(.0,.18,age+.07);
 c=mix(vec3(.001,.002,.005),c,clamp(fade*2.,0.,1.));
 float radius=2.6/z;
 c=mix(c,vec3(.002,.004,.013),smoothstep(.97,1.034,radius));
 if(radius>.93&&radius<1.65)c+=collapseFront(radius,angle,lane);
 // A distant octagonal ring picks up the colors already recorded at its depth.
 const float horizonRadius=.071;
 float horizonDistance=abs(radius-horizonRadius);
 float horizonPixel=1.5/iResolution.y;
 if(horizonDistance<max(.20,horizonPixel*2.8)){
  float horizonAge=ageAt(2.6/horizonRadius);
  vec3 horizonTint=mix(material(floor(rowAt(horizonAge)),lane).rgb,vec3(.65,.80,1.),.52);
  float horizonCore=1.-smoothstep(horizonPixel,horizonPixel*2.8,horizonDistance);
  float horizonHalo=exp(-horizonDistance*93.)*.47+exp(-horizonDistance*35.)*.17;
  c+=horizonTint*(horizonCore*.92+horizonHalo);
 }
 c*=1.-.18*smoothstep(.9,2.4,length(p));
 color=vec4(1.-exp(-c*1.5),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}`;
if(!s.surface){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw new Error('WebGL 2 indisponível.');
 const program=gl.createProgram();
 const compile=(type,source)=>{
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(error);}
  gl.attachShader(program,shader);gl.deleteShader(shader);
 };
 try{
  compile(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(v*2.-1.,0.,1.);}`);
  compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 }catch(error){gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;}
 const makeTexture=(unit,width)=>{
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,COUNT,0,gl.RGBA,gl.FLOAT,null);return texture;
 };
 const materialTexture=makeTexture(1,8),shapeTexture=makeTexture(2,1);
 const waveTexture=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0+3);gl.bindTexture(gl.TEXTURE_2D,waveTexture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,WAVE_POINTS,WAVE_ROWS,0,gl.RED,gl.FLOAT,null);
 s.surface={canvas,gl,program,materialTexture,shapeTexture,waveTexture,
  resolution:gl.getUniformLocation(program,'iResolution'),phase:gl.getUniformLocation(program,'iPhase'),
  materials:gl.getUniformLocation(program,'materials'),shapes:gl.getUniformLocation(program,'shapes'),quality:gl.getUniformLocation(program,'iQuality'),
  front:gl.getUniformLocation(program,'iFront'),symmetry:gl.getUniformLocation(program,'iSymmetry'),waves:gl.getUniformLocation(program,'waves'),
  materialData:new Float32Array(COUNT*8*4),shapeData:new Float32Array(COUNT*4)};
 s.dispose=()=>{canvas.remove();gl.deleteTexture(materialTexture);gl.deleteTexture(shapeTexture);gl.deleteTexture(waveTexture);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
const surface=s.surface,{canvas,gl,program}=surface;
const scale=a.shaderScale??1;
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.viewport(0,0,width,height);gl.useProgram(program);
gl.uniform1i(surface.quality,a.shaderTier??3);
gl.uniform3f(surface.resolution,width,height,1);
const sides=[8,6,10,5,12,7];
history.symmetryClock=(history.symmetryClock||0)+dt*(.13+audio.phrase*.28);
const transition=Math.floor(history.symmetryClock);
const morph=history.symmetryClock-transition;
const ease=morph*morph*(3-2*morph);
gl.uniform3f(surface.symmetry,sides[transition%sides.length],sides[(transition+1)%sides.length],ease);
gl.uniform1f(surface.phase,Math.max(0,history.clock-history.records[0].born));
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,surface.materialTexture);
gl.uniform1i(surface.materials,1);
gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,surface.shapeTexture);
gl.uniform1i(surface.shapes,2);
if(surface.uploadedRecord!==history.records[0]){
 for(let i=0;i<COUNT;i++){
  const record=history.records[i];surface.shapeData.set(record.shape,i*4);
  for(let lane=0;lane<8;lane++)surface.materialData.set(record.colors[lane],(i*8+lane)*4);
 }
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1,COUNT,gl.RGBA,gl.FLOAT,surface.shapeData);
 gl.activeTexture(gl.TEXTURE1);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,8,COUNT,gl.RGBA,gl.FLOAT,surface.materialData);
 surface.uploadedRecord=history.records[0];
}
gl.activeTexture(gl.TEXTURE0+3);gl.bindTexture(gl.TEXTURE_2D,surface.waveTexture);
if(surface.uploadedWaves!==history.waves||surface.uploadedWaveClock!==history.waveClock){
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,WAVE_POINTS,WAVE_ROWS,gl.RED,gl.FLOAT,history.waves);
 surface.uploadedWaves=history.waves;
 surface.uploadedWaveClock=history.waveClock;
}
gl.uniform1i(surface.waves,3);
gl.uniform3f(surface.front,Math.max(0,history.clock-history.waveClock+WAVE_INTERVAL),history.charge,history.frontBass);
gl.activeTexture(gl.TEXTURE0);
if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'prism-tunnel');else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
