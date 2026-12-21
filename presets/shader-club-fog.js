// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Four independent galvanometer projectors: aperture, scan, shutters and cone shadows.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform bool iLensHDR;
uniform vec3 iResolution,iBands;
uniform vec4 iSpectrum[3],iProjectorPose[4],iProjectorScan[4],iProjectorShadow[4];
uniform float iShow;
uniform sampler2D iSmoke;
out vec4 outputColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);}
float smokeAt(vec2 p,float depth){
 vec2 uv=p*vec2(.32,.49)+.5+vec2(depth*.067,depth*.088);
 vec3 plume=texture(iSmoke,uv).rgb;
 vec3 weight=vec3(1.-depth,1.-abs(2.*depth-1.),depth);
 return dot(plume,weight)/dot(weight,vec3(1.));
}
float haze(vec2 p,float depth,bool fine){
 if(hasOption(6))return .045+1.5*smokeAt(p,clamp(depth*.28,0.,1.));
 vec2 q=p*vec2(2.1,3.4)+vec2(iShow*.035*(1.+depth),depth*7.);
 float n=noise(q)*.62+noise(q*2.13+vec2(0.,iShow*.026))*.27;
 n+=fine?noise(q*4.7)*.11:.055;
 return .12+smoothstep(.23,.78,n)*.88;
}
float spectral(int n){return iSpectrum[n/4][n%4];}
float fogMedium(vec2 p){
 float medium=0.,transmission=1.;
 for(int plane=0;plane<4;plane++){
  if(plane>=1+iQuality)break;
  float layer=float(plane);
  vec2 drifting=p*(.75+layer*.24)+vec2(layer*.21,layer*.079);
  float density=haze(drifting,layer,plane<2);
  density*=.4+.6*smoothstep(.05,.75,.5+.5*sin(drifting.y*5.+drifting.x*1.8-iShow*.43+layer));
  medium+=transmission*density*(.47-layer*.065);
  transmission*=1.-density*.15;
 }
 return medium;
}
vec3 projector(vec2 p,vec2 source,int id,float medium,bool matte){
 vec4 pose=iProjectorPose[id],scan=iProjectorScan[id],shadow=iProjectorShadow[id];
 vec3 tint=id==0?vec3(.025,.92,.43):id==1?vec3(.30,.24,.96):vec3(.95,.055,.15);
 vec2 q=p-source;
 // The optics remain visible when the fragment lies outside the cone.
 float lensRadius=length(q);
 vec3 beam=tint*exp(-lensRadius*62.)*.42*scan.w;
 if(!matte){
  float glass=1.-smoothstep(.005,.009+1.5/iResolution.y,lensRadius);
  beam+=mix(tint,vec3(1.),.68)*glass*scan.w*1.85;
 }
 if(shadow.w>0.){
  vec2 lens=p-source*.19;
  beam+=mix(tint,vec3(.67,.75,.86),.65)*exp(-dot(lens,lens)*2.1)*shadow.w;
 }
 pose.z*=.85+.56*iLook.y;
 float along=dot(q,pose.xy);
 if(along<=0.)return beam;
 float depth=max(.025,along),side=dot(q,vec2(-pose.y,pose.x));
 float angular=side/depth,fanCoordinate=angular/pose.z*pose.w;
 if(abs(fanCoordinate)>=pose.w+.36)return beam;
 float tooth=round(fanCoordinate),distance=abs(side-tooth*pose.z*depth/pose.w);
 float pixel=1.75/iResolution.y,width=.0013+depth*.0011;
 if(matte)width+=.023+depth*.014;
 float core=matte?0.:1.-smoothstep(width,width+pixel,distance);
 float bloom=exp(-distance/(width+.0067+depth*.0059));
 float apertureMask=1.-smoothstep(pose.w-.08,pose.w+.36,abs(fanCoordinate));
 float note=iBands[min(id,2)];
 float offset=(tooth-scan.x)/(.65+note*.45);
 float scanTooth=exp(-offset*offset);
 float chase=smoothstep(.28,.76,.5+.5*sin(tooth*2.19-scan.z));
 float activeTeeth=mix(.38+.62*chase,scanTooth,scan.y);
 float occlusion=(1.-smoothstep(shadow.y,shadow.y+.016,abs(angular-shadow.x)))*smoothstep(.58,.80,along);
 float obstruction=1.-occlusion*shadow.z;
 float nearMask=smoothstep(0.,.075,along),range=exp(-along*.20);
 float noteLane=spectral(int(mod(tooth+4.+float(id)*3.,12.)));
 if(hasOption(6)){
  float density=smokeAt(p,fract(float(id)*.27+depth*.16));
  float back=smokeAt(p+vec2(.025,-.028),fract(float(id)*.27+depth*.16));
  float pockets=smoothstep(.09,.52,density);
  medium=.025+pockets*1.65+max(0.,density-back)*2.7;
  bloom*=1.+1.8*pockets;
  activeTeeth*=mix(.15,1.4,scanTooth);
 }
 float power=scan.w*(.78+noteLane*1.6+iLook.w*.92);
 beam+=tint*(core*1.28+bloom*(.61+.58*iLook.z)+exp(-distance/(.037+depth*.031))*.22)
      *apertureMask*activeTeeth*nearMask*range*medium*obstruction*power;
 return beam;
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 float aspect=iResolution.x/iResolution.y,horizon=-.46;
 vec3 light=vec3(.003,.004,.010);
 float fogHeight=(p.y-.01)/.72;
 float fogBody=exp(-fogHeight*fogHeight)*haze(p,0.,true);
 light+=vec3(.032,.043,.074)*fogBody;
 vec2 left=vec2(-aspect*.84,horizon),right=vec2(aspect*.84,horizon);
 vec2 upperLeft=vec2(-aspect*.52,.84),upperRight=vec2(aspect*.48,.91);
 float medium=hasOption(6)?1.:fogMedium(p);
 if(hasOption(1)){light+=vec3(.07,.082,.11)*fogBody;medium=pow(medium,.72)*1.42;}
 vec3 live=projector(p,left,0,medium,false)+projector(p,right,1,medium,false)
          +projector(p,upperLeft,2,medium,false)*.72+projector(p,upperRight,3,medium,false)*.58;
 light+=live;
 if(hasOption(2)&&p.y<horizon){
  float distance=horizon-p.y;
  vec2 reflection=vec2(p.x+.038*sin(distance*23.-iShow*.8),horizon+distance*.52);
  vec3 matte=projector(reflection,left,0,medium*.53,true)+projector(reflection,right,1,medium*.53,true);
  light+=matte*vec3(.31,.42,.55)*exp(-distance*2.9);
 }
 // Haze catches subpixel dust only where the real beams are present.
 if(dot(live,live)>0.){
  vec2 grid=p*vec2(59.,43.)+vec2(iShow*.06,iShow*.10);
  if(hash(floor(grid))>=.994){
   vec2 local=fract(grid)-.5;
   float dust=exp(-dot(local,local)*230.);
   light+=vec3(.17,.22,.29)*dust*min(1.,length(live))*(.15+iBands.z*.26);
  }
 }
 light*=1.-.21*smoothstep(.80,2.3,length(p));
 color=vec4(iLensHDR?max(light*1.6,vec3(0.)):1.-exp(-light*1.6),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const bands = gl.getUniformLocation(program, 'iBands');
  const show=gl.getUniformLocation(program,'iShow');
  const projectorUniforms=['iProjectorPose[0]','iProjectorScan[0]','iProjectorShadow[0]']
    .map(name=>gl.getUniformLocation(program,name));
  const projectorValues=projectorUniforms.map(()=>new Float32Array(16));
  s.surface = {canvas, gl, program, resolution, bands, show, projectorUniforms, projectorValues};
  s.dispose = () => {
    canvas.remove();
    s.smoke?.dispose();
    gl.deleteTexture(s.emptySmoke);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
function createSmoke(gl){
 const W=352,H=208,program=gl.createProgram();
 const vertex=`#version 300 es
 out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
 const fragment=`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform sampler2D history;
 uniform vec2 motion;
 out vec4 smoke;
 float plume(vec2 p,vec2 source,float width){
  vec2 d=(p-source)*vec2(1.,1.4);
  return exp(-dot(d,d)/width);
 }
 void main(){
  float t=motion.x,beat=motion.y;
  // The curl terms are perpendicular to the gradient of a stream function.
  vec2 velocity=vec2(.19*sin(uv.y*13.-t*.6)+.10*cos(uv.y*26.+t*.58),
    .18*sin(uv.x*14.+t*.53)-.13*cos(uv.x*21.-t*.71));
  for(int i=0;i<3;i++){
   float k=float(i),phase=t*.25+k*2.1;
   vec2 core=vec2(.20+k*.30,.42)+.16*vec2(sin(phase),cos(phase*1.6));
   vec2 d=uv-core;
   velocity+=vec2(-d.y,d.x)*exp(-dot(d,d)*24.)*(i==1?-1.:1.)*(.82+beat*.6);
  }
  velocity+=vec2(.018,.12+.10*beat);
  vec2 sampleAt=uv-velocity/30.;
  vec3 older=texture(history,sampleAt).rgb;
  vec2 dx=vec2(1./352.,0.),dy=vec2(0.,1./208.);
  vec3 diffuse=.25*(texture(history,sampleAt+dx).rgb+texture(history,sampleAt-dx).rgb+
    texture(history,sampleAt+dy).rgb+texture(history,sampleAt-dy).rgb);
  older=mix(older,diffuse,.16)*.985;
  vec3 emission=vec3(
   plume(uv,vec2(.26+.14*sin(t*.7),.19),.005),
   plume(uv,vec2(.62+.13*cos(t*.6),.30),.008),
   plume(uv,vec2(.80+.14*sin(t*.4),.12),.006));
  emission+=.13*vec3(plume(uv,vec2(.50,.49),.012));
  float edge=smoothstep(.01,.16,uv.x)*smoothstep(.01,.16,1.-uv.x)
    *smoothstep(.01,.13,uv.y)*smoothstep(.01,.20,1.-uv.y);
  smoke=vec4((older+emission*(.12+.12*beat))*edge,1.);
 }`;
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  const error=gl.getShaderParameter(shader,gl.COMPILE_STATUS)?null:gl.getShaderInfoLog(shader);
  if(!error)gl.attachShader(program,shader);
  gl.deleteShader(shader);
  if(error){gl.deleteProgram(program);throw Error(error);}
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  const error=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(error);
 }
 const states=Array.from({length:2},()=>{
  const texture=gl.createTexture(),frame=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  return {texture,frame};
 });
 const motion=gl.getUniformLocation(program,'motion');
 gl.useProgram(program);
 gl.uniform1i(gl.getUniformLocation(program,'history'),0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 let index=0,clock=0,time=0,warm=true;
 return {step(dt,beat){
  clock+=Math.min(.1,dt);
  let steps=warm?24:Math.min(3,Math.floor(clock*30));
  if(warm){clock=0;warm=false;}else clock-=steps/30;
  gl.useProgram(program);gl.bindVertexArray(null);gl.disable(gl.BLEND);
  gl.viewport(0,0,W,H);gl.activeTexture(gl.TEXTURE0);
  while(steps-->0){
   gl.bindTexture(gl.TEXTURE_2D,states[index].texture);
   index=1-index;
   gl.bindFramebuffer(gl.FRAMEBUFFER,states[index].frame);
   gl.uniform2f(motion,time,beat);gl.drawArrays(gl.TRIANGLES,0,3);time+=1/30;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return states[index].texture;
 },dispose(){
  for(const {texture,frame} of states){gl.deleteTexture(texture);gl.deleteFramebuffer(frame);}
  gl.deleteProgram(program);
 }};
}
const {canvas,gl,program,resolution,show,projectorUniforms,projectorValues}=s.surface;
const model=a.presetParams?.model??0;
s.smokeUniform??=gl.getUniformLocation(program,'iSmoke');
if(model&32)s.smoke??=createSmoke(gl);
if(!s.emptySmoke){
 s.emptySmoke=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,s.emptySmoke);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
}
const smoke=model&32?s.smoke.step(a.analysisDt??a.dt??1/60,a.bass??0):s.emptySmoke;
const scale=a.shaderScale??1;
gl.useProgram(program);
gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,smoke);gl.uniform1i(s.smokeUniform,5);
gl.activeTexture(gl.TEXTURE0);
s.effectQuality??=gl.getUniformLocation(program,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.uniform3f(resolution, width, height, 1);
const audio=window.avsShaderUniforms(a,s,s.surface);
const clock=(a.time??0)*1.08;
const wallTime=a.analysisTime??a.time??0;
gl.uniform1f(show,clock);

// The camera and motor math is shared by the whole frame.
const smooth=(start,end,value)=>{
  const t=Math.min(1,Math.max(0,(value-start)/(end-start)));
  return t*t*(3-2*t);
};
const [pose,scan,shadow]=projectorValues;
const aspect=width/height;
// Ease the two upper mirrors open on treble attacks.
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const target=a.reducedMotion?0:audio.attack[2];
s.fanLift??=0;
s.fanLift+=(target-s.fanLift)*(1-Math.exp(-dt/(target>s.fanLift ? .055 : .21)));
for(let id=0;id<4;id++){
  const offset=id*4,band=Math.min(id,2);
  const note=audio.body[band],attack=audio.attack[band];
  const chapter=.5+.5*Math.sin(clock*.34+id*1.71);
  const breath=.5+.5*Math.sin(clock*(.53+id*.09)+id*1.8);
  const aperture=(.034+.466*smooth(.12,.88,breath*.72+note*.28))*(.64+chapter*.45)
    +(id>=2?.078*s.fanLift:0);
  // Fractional spacing changes continuously while the outside rays fade in and out.
  const teeth=2+4.5*smooth(.10,.85,breath*.66+note*.34);
  const base=[.60,2.54,-1.22,-1.98][id];
  let aim=base+Math.sin(clock*(.48+id*.11)+id)*(.18+chapter*.30);
  const event=(clock+13+id*13)%(53+id*4);
  const glance=smooth(0,.55,event)*(1-smooth(.68,1.55,event));
  const center=Math.atan2(-[-.46,-.46,.84,.91][id],-[-.84,.84,-.52,.48][id]*aspect);
  aim+=(center-aim)*glance*.88;

  const scanMode=smooth(.20,.82,.5+.5*Math.sin(clock*.31+id*2.3));
  const scanner=teeth*Math.sin(clock*(1.40+id*.22)+Math.sin(clock*.13+id)*1.1);
  const pulseMode=smooth(.55,.91,.5+.5*Math.cos(clock*.23+id*2.1));
  const phase=clock*(.94+id*.15)+id*.37;
  const fraction=phase-Math.floor(phase);
  const pulse=smooth(.01,.26,fraction)*(1-smooth(.59,.98,fraction));
  const shutter=.72+.12*attack;
  const pulseShutter=shutter+(.46+.46*pulse-shutter)*pulseMode*.80;
  const rest=.5+.5*Math.sin(clock*.151+id*2.7);
  let power=(.48+note*.36)*pulseShutter*(1-smooth(.966,.998,rest)*.44);
  if(((model&4)!==0))aim=base+(id%2?1:-1)*clock*(.70+.11*id);
  if(((model&8)!==0)){
    const chase=(clock*.70+id*.25)%1;
    power*=.09+.91*smooth(.04,.14,chase)*(1-smooth(.30,.43,chase));
  }
  if(((model&16)!==0)){
    const beatPhase=(wallTime*1.18+id*.5)%1;
    power*=.24+.68*smooth(.02,.14,beatPhase)*(1-smooth(.20,.40,beatPhase));
  }

  pose.set([Math.cos(aim),Math.sin(aim),aperture,teeth],offset);
  scan.set([scanner,scanMode*.90,clock*(2.65+id*.46),power],offset);
  shadow.set([
    .25*Math.sin(clock*.22+id*2.2),
    .028+.015*Math.sin(clock*.11+id),
    .88+.09*Math.sin(clock*.17+id),
    glance*(.13+attack*.06),
  ],offset);
}
projectorUniforms.forEach((location,index)=>gl.uniform4fv(location,projectorValues[index]));
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-club-fog');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
