// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Based on the shader supplied by the user: Jan Mróz (jaszunio15).
// Original and adaptation: CC BY 3.0, https://creativecommons.org/licenses/by/3.0/
// Changes: periodic columns, twelve audio regions, and smoothed musical bends and light trails.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec4 iCorridorTuning;
precision highp int;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform float iTravel;
uniform vec2 iResponse; // Audio presence and tempo drive.
uniform vec4 iPhrase,iBeamLevel[3];
out vec4 outputColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float band(int n){return iBeamLevel[n/4][n%4];}
// Assign each beam a fixed band, independent of the camera and its neighbors.
int beamBand(ivec3 beam){
 uvec3 key=uvec3(beam);
 uint seed=(key.x*73856093u)^(key.y*19349663u)^(key.z*83492791u);
 seed=(seed^(seed>>16u))*0x7feb352du;
 return int((seed^(seed>>15u))%12u);
}
vec2 path(float z){
 float bend=.19+.20*iResponse.x+.36*iResponse.y;
 return -vec2(sin(z*.052)*2.8,cos(z*.043)*2.2)*bend;
}
// Adapted from the supplied Jan Mróz repeated-box corridor. Column-stable
// lengths let the axial repetition be evaluated analytically: nine neighbors
// instead of twenty-seven SDF calls per march step.
vec4 objectSDF(vec3 world,float wakeFraction,vec3 paletteCos,vec3 paletteSin,float brightness){
 vec3 p=world-vec3(path(world.z),0.);
 const float spacing=.64;
 if(hasOption(1)){
  float twist=world.z*.18;
  p.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xy;
 }
 float r=length(p.xy),wall=max(r-5.6,1.65-r);
 // Leave empty space without hashing nearby columns or evaluating their color.
 if(wall>.42)return vec4(0.,0.,0.,wall);
 vec2 cell=floor(p.xy/spacing);
 ivec3 closestBeam=ivec3(0);
 float closest=1e4,columnSeed=0.,closestWake=0.,closestBehind=0.;
 vec2 home=p.xy-(cell+.5)*spacing;
 vec2 direction=mix(vec2(-1.),vec2(1.),greaterThanEqual(home,vec2(0.)));
 for(int x=0;x<3;x++)for(int y=0;y<3;y++){
  // Seed the distance with the home column, then visit the near side
  // of the pixel before spending a hash on the farther candidates.
  vec2 order=vec2(x==0?0.:x==1?1.:-1.,y==0?0.:y==1?1.:-1.);
  vec2 neighbor=order*direction;
  if(iQuality<=1&&(x==2||y==2))continue;
  vec2 id=cell+neighbor;
  // A column cannot reach outside its maximum jitter and beam width.
  vec2 local=home-neighbor*spacing;
  vec2 bound=abs(local)-(.325*spacing+.0531);
  if(max(bound.x,bound.y)>closest)continue;
  float h=hash(id),h2=hash(id+57.7);
  vec2 lateral=abs(local-(vec2(h,h2)-.5)*(.65*spacing))-(.027+h*.026);
  float lateralBound=max(lateral.x,lateral.y);
  // The signed distance to the box cannot be smaller than its distance in XY.
  if(lateralBound>=closest)continue;
  float lengthZ=4.+h2*5.;
  float halfBar=lengthZ*(.31+.16*h);
  float wake=(lengthZ-2.*halfBar)*wakeFraction;
  // Shift the repeat center so the bars extend only away from the camera.
  float repeat=(p.z+h*lengthZ+wake*.5)/lengthZ+.5;
  float qz=(fract(repeat)-.5)*lengthZ;
  vec3 delta=vec3(lateral,abs(qz)-halfBar-wake*.5);
  float d=length(max(delta,0.))+min(max(lateralBound,delta.z),0.);
  if(d<closest){
   closest=d;
   closestBeam=ivec3(ivec2(id),int(floor(repeat)));
   columnSeed=h;
   closestBehind=max(0.,-qz-halfBar+wake*.5);
   closestWake=wake;
  }
 }
 float distanceField=max(closest,wall);
 if(distanceField>.42)return vec4(0.,0.,0.,distanceField);
 float wakeFade=1.-smoothstep(0.,max(.001,closestWake),closestBehind);
 if(wakeFade<=0.)return vec4(0.,0.,0.,distanceField);
 float note=band(beamBand(closestBeam));
 float beamTone=columnSeed*2.10;
 vec3 tint=.52+.48*(paletteCos*cos(beamTone)-paletteSin*sin(beamTone));
 tint*=.0018+brightness*(.012+note*.65);
 return vec4(tint*wakeFade,distanceField);
}

void mainImage(out vec4 color,in vec2 pixel){
 float chapter=iTravel*.022;
 float blend=smoothstep(.68,1.,fract(chapter));
 float family=mod(floor(chapter),3.);
 float offset=family<.5?.72:family<1.5?2.75:4.70;
 float next=family<.5?2.75:family<1.5?4.70:.72;
 // Resolve the palette once per ray. Each column adds its own hue phase.
 vec3 channels=vec3(0.,2.0944,4.1888)+iPhrase.y*.24;
 vec3 paletteCos=cos(channels+offset),paletteSin=sin(channels+offset);
 if(blend>0.){
  paletteCos=mix(paletteCos,cos(channels+next),blend);
  paletteSin=mix(paletteSin,sin(channels+next),blend);
 }
 float brightness=smoothstep(.04,.78,iResponse.x);
 float scattering=.055+.058*iResponse.y;
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 float direction=hasOption(2)?1.:-1.;
 float z=direction*iTravel*.9;
 vec3 ro=vec3(path(z),z),ahead=vec3(path(z-2.),z-2.);
 vec3 forward=normalize(ahead-ro),right=normalize(cross(forward,vec3(0.,1.,0.))),up=cross(right,forward);
 vec3 rd=normalize(forward*1.65+right*uv.x+up*uv.y);
 float distance=0.,transmission=1.;
 vec3 light=vec3(.0005,.0008,.0018);
 float wakeFraction=iResponse.x*mix(.12,.40,iResponse.y)*(.94+.06*sin(iTravel*.034));
 int steps=iQuality==0?8:min(64,28+12*iQuality);
 float stepFactor=iQuality==0?.92:.68;
 float minStep=iQuality==0?.075:.035;
 float gain=iQuality==0?1.28:1.;
 // Beyond this point even the largest bend cannot bring a beam back
 // into the ray. Twist preserves the radius.
 float escapeRadius=6.02+length(vec2(2.8,2.2))*(.19+.20*iResponse.x+.36*iResponse.y);
 float exitDistance=(escapeRadius+length(ro.xy))/max(.0001,length(rd.xy));
 for(int i=0;i<steps;i++){
  vec3 world=ro+rd*distance;
  vec4 sampleField=objectSDF(world,wakeFraction,paletteCos,paletteSin,brightness);
  float d=abs(sampleField.a)*(hasOption(1)?.73:1.);
  // Cross empty space faster while keeping the smaller steps around beam edges.
  float stepSize=clamp(d*(d>.42?max(.86,stepFactor):stepFactor),minStep,1.5);
  if(sampleField.a<=.42){
   float density=exp(-d*iCorridorTuning.z);
   float core=exp(-d*iCorridorTuning.w);
   float fog=exp(-distance*iCorridorTuning.y);
   light+=transmission*sampleField.rgb*(density*scattering+core*.16)*fog*gain;
   transmission*=1.-density*.038;
  }
  distance+=stepSize;
  if(distance>min(86.,exitDistance)||transmission<.08)break;
 }
 // The distant light field converges below pixel scale instead of ending in a lid.
 float r=length(uv),a=atan(uv.y,uv.x);
 float line=pow(.5+.5*cos(a*104.+sin(a*13.)*.6),25.);
 float far=exp(-r*7.)*(1.-smoothstep(.001,.018,r))*.12;
 if(iQuality==0)line*=1.3+.5*sin(r*9.+iTravel*.04);
 light+=vec3(.08,.20,.55)*(line*.025+far)*transmission*(.018+.982*smoothstep(.08,.85,iResponse.x));
 // Color the outer scattering of the existing beam integral.
 float scattered=(1.-transmission)*smoothstep(.09,.72,r);
 light+=light.brg*(.12*scattered);
 light*=1.-.18*smoothstep(.8,2.2,r);
 color=vec4(1.-exp(-light*(hasOption(3)?.82:1.6)*iCorridorTuning.x),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = s.linked?.canvas ?? document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = s.linked?.program ?? gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!s.preparing && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    if (!s.linked) {
      const parallel=s.preparing && gl.getExtension('KHR_parallel_shader_compile');
      compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
      compile(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (s.preparing) {
        s.linked={canvas,program,gl,parallel};
        s.dispose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
        return;
      }
    }
    delete s.linked;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const travel = gl.getUniformLocation(program, 'iTravel');
  const response = gl.getUniformLocation(program, 'iResponse');
  const beamLevel = gl.getUniformLocation(program, 'iBeamLevel[0]');
  const beamLevels = new Float32Array(12);
  s.surface = {canvas, gl, program, resolution, travel, response, beamLevel, beamLevels, bands: null};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, travel, response, beamLevel, beamLevels} = s.surface;
const scale=a.shaderScale??1;
const effectProgram=s.surface.program;
gl.useProgram(effectProgram);
s.effectQuality??=gl.getUniformLocation(effectProgram,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
s.corridorTuningUniform??=gl.getUniformLocation(program,'iCorridorTuning');
gl.uniform4f(s.corridorTuningUniform,(a.presetParams?.beamExposure??1),(a.presetParams?.fogDepth??0.027),
  (a.presetParams?.corridorBeamSoftness??17.),(a.presetParams?.corridorBeamCore??82.));
gl.uniform3f(resolution, width, height, 1);
const audio = window.avsShaderUniforms(a, s, s.surface);
for (let i = 0; i < beamLevels.length; i++) beamLevels[i] = Math.pow(audio.spectrum[i], .85);
gl.uniform4fv(beamLevel, beamLevels);
const clamp = value => Math.max(0, Math.min(1, value || 0));
const visualDt = Math.max(0, Math.min(.15, a.dt ?? 1/60));
const analysisDt = Math.max(0, Math.min(.1, a.analysisDt ?? visualDt));
const rhythm = a.rhythm;
const attack = Math.max(...audio.attack);
const signal = Math.max(...audio.body, attack * .65);
const presence = clamp((signal - .027) / .37);
const confidence = clamp(((rhythm?.confidence ?? 0) - .26) / .42);
const tempo = confidence * clamp(((rhythm?.bpm ?? 0) - 75) / 85);
const activity = clamp(rhythm?.activity ?? attack * .55);
const drive = presence * clamp(.08 + .25 * activity + .55 * tempo);
const ease = (previous, target, seconds) => target + (previous - target) * Math.exp(-analysisDt / seconds);
s.presence = ease(s.presence ?? 0, presence, presence > (s.presence ?? 0) ? .13 : .42);
s.drive = ease(s.drive ?? 0, drive, .78);
// The shared visual delta already includes the live tempo and visual speed control.
const speed = .60 + .82 * s.presence;
s.travelClock = (s.travelClock ?? 0) + visualDt * speed * (a.presetParams?.corridorPace??1);
gl.uniform1f(travel, s.travelClock);
gl.uniform2f(response, s.presence, s.drive);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-luminous-corridor');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
