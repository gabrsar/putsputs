// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Original áudio-reativo inspirado em https://www.shadertoy.com/view/MdXSWn.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec4 iAtlasTuning;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iMaterialAudio; // bass, mid, treble, soft mid attack
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iSpectrum[3];
uniform vec4 iLife[3];
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
float tissueBand(float angle){
 float x=mod((angle+3.14159265)*1.90985932,12.);int i=int(x),j=(i+1)%12;
 return mix(iLife[i/4][i%4],iLife[j/4][j%4],fract(x));
}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

float hash(vec2 p){return fract(sin(dot(p,vec2(121.5,73.8)))*43758.5453);}
vec3 palette(float n){return .51+.46*cos(vec3(.45,2.45,4.1)+n);}

void mainImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 float era=iJourney.x,theta=.20*sin(iMotion*.055);
 vec2 z=turn(theta)*p*(.98+.065*sin(era*.71));
 if(hasOption(1)){
  float dive=.5+.5*sin(iTime*.24);
  z=z*mix(.98,.16,dive)+vec2(-.39,.23)*dive;
 }
 if(hasOption(2)){
  float r=length(z),angle=.64*r+.31*sin(era*.43)*exp(-r*r);
  z=turn(angle)*z*(1.+.18*r)-vec2(.20,.06);
 }
 if(hasOption(5)){
  float cycle=iMotion/13.,phase=fract(cycle),jump=smoothstep(.11,.55,phase)*(1.-smoothstep(.60,.86,phase));
  float branch=floor(cycle)+smoothstep(.86,1.,phase);
  vec2 target=vec2(sin(branch*2.51),cos(branch*1.71))*.43;
  z=z*exp(-4.0*jump)+target;
 }
 z/=1.+.21*iLook.y;
 float rootRadius=length(z);
 vec2 rootDirection=rootRadius>1e-8?z/rootRadius:vec2(1.,0.);
 float rootAngle=atan(rootDirection.y,rootDirection.x);
 float branch=tissueBand(rootAngle),neighbor=tissueBand(rootAngle+.52);
 float mantle=smoothstep(.08,.40,rootRadius)*exp(-rootRadius*.32);
 // Independent sectors flex the Julia filigree instead of scaling the canvas.
 float swell=.5+.5*clamp(iPhrase.w,-1.,1.);
 float turbulence=.075+.16*iLook.z+.044*swell;
 z+=vec2(-rootDirection.y,rootDirection.x)*mantle*
     ((branch-neighbor)*turbulence+rootDirection.y*iPhrase.z*.019);
 z+=z*branch*mantle*.005;
 vec2 c=vec2(-.743,.124)+vec2(.014*cos(iMotion*.062),.018*sin(iMotion*.075))+vec2(iPhrase.y-.5,iPhrase.x-.5)*.005;
 c+=vec2(branch-neighbor,branch*.5-neighbor*.3)*mantle*.0016;
 float n=0.,trap=10.,crossTrap=10.,petalTrap=10.,lenSq=dot(z,z),stripe=0.,vascular=0.;
 vec2 petalsPhase=vec2(cos(era*.2),-sin(era*.2));
 vec2 stripePhase=vec2(sin(era*.13),cos(era*.13));
 // Advance the two orbit weights by exp(-.11) and exp(-.08) each step.
 const vec2 orbitDecay=vec2(.89583414,.92311635);
 vec2 orbitWeight=vec2(1.);
 int iterations=min(110,56+18*iQuality);
 for(int j=0;j<iterations&&lenSq<=64.;j++){
  z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
  float orbitSq=dot(z,z);
  vec2 unit=orbitSq>1e-30?z*inversesqrt(orbitSq):vec2(1.,0.);
  if(j<5)z+=vec2(-z.y,z.x)*tissueBand(atan(unit.y,unit.x))*.00055/(1.+orbitSq);
  lenSq=j<5?dot(z,z):orbitSq;n+=1.;
  float radius=sqrt(lenSq);
  vascular+=exp(-abs(radius-.58)*32.)*orbitWeight.x;
  trap=min(trap,abs(length(z-vec2(.25,.12))-.58));
  crossTrap=min(crossTrap,min(abs(z.x),abs(z.y)));
  vec2 second=vec2(unit.x*unit.x-unit.y*unit.y,2.*unit.x*unit.y);
  vec2 fourth=vec2(second.x*second.x-second.y*second.y,2.*second.x*second.y);
  vec2 fifth=vec2(fourth.x*unit.x-fourth.y*unit.y,fourth.x*unit.y+fourth.y*unit.x);
  petalTrap=min(petalTrap,abs(radius-(.45+.10*dot(fifth,petalsPhase))));
  stripe+=dot(fourth,stripePhase)*orbitWeight.y;
  orbitWeight*=orbitDecay;
 }
 vascular*=branch;
 float escaped=step(64.,lenSq);
 float smoothN=n+1.-log2(max(1.,log2(max(2.,sqrt(lenSq)))));
 vec3 sky=vec3(.009,.012,.035);
 // Three parallax star sheets and translucent nebular folds under the fractal.
 for(int layer=0;layer<3;layer++){
  if(layer>=1+iQuality)break;
  float k=float(layer);vec2 grid=(p+vec2(sin(era*.3+k),cos(era*.23+k))*.08)*(31.+k*19.);
  vec2 id=floor(grid),local=fract(grid)-.5;
  float star=exp(-dot(local,local)*(170.+k*60.))*step(.985,hash(id+k*27.));
  sky+=palette(k*1.8+era*.1)*star*(.12+spectral(7.+k)*.3)/(1.+k*.4);
 }
 float nebula=pow(.5+.5*sin(p.x*4.+p.y*3.+sin(p.y*7.+era*iAtlasTuning.z)),3.)*exp(-abs(p.y)*iAtlasTuning.w);
 sky+=vec3(.10,.045,.19)*nebula*iAtlasTuning.y;
 // Musical detail is carried by the iterated veins and petal traps below.
 float contour=exp(-trap*(24.+iMaterialAudio.z*8.+3.5*sin(era*.35)));
 float veins=exp(-crossTrap*80.),petals=exp(-petalTrap*44.);
 vec3 tint=palette(log(max(1.,smoothN))*1.55+iMaterialAudio.y*.7+era*.14);
 float filaments=smoothstep(.02,.88,1.-exp(-n*.043))*escaped;
 vec3 matter=tint*(contour*.56+filaments*.36);
 matter+=palette(stripe*.25+era*.19)*veins*(.035+branch*.18);
 matter+=palette(2.+stripe*.13)*petals*(.025+neighbor*.15+iMaterialAudio.w*.065);
 matter+=palette(stripe*.15+2.4)*vascular*.018;
 // At the junctions of the two orbit traps a short glint follows the mids.
 float buds=petals*veins*mantle;
 // Light migrates from the cross-vein junctions into the finer tip of each orbit.
 float tip=clamp(.64+1.8*(branch-neighbor)+stripe*.16,0.,1.);
 matter+=mix(vec3(.41,.72,1.),vec3(1.,.69,.31),tip)*buds*
         (.12+.55*iMaterialAudio.w*tip+.21*neighbor);
 // Counterlight is strongest where the two orbit traps nearly touch.
 matter+=vec3(.22,.56,.88)*sqrt(max(0.,veins*contour))*filaments*.24;
 float veil=mix(.34,.88,smoothstep(3.,85.,n));
 matter*=iAtlasTuning.x;
 vec3 cOut=sky*(1.-veil*.68)+matter*(.72+iMaterialAudio.x*.23);
 cOut=mix(cOut,sky*.32+matter*.34,(1.-escaped)*.70);
 color=vec4(iLensHDR?max(cOut*1.4,vec3(0.)):1.-exp(-cOut*1.4),1.);
}

out vec4 outputColor;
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
  const time = gl.getUniformLocation(program, 'iTime');
  const bands = gl.getUniformLocation(program, 'iBands');
  s.surface = {canvas, gl, program, resolution, time, bands};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, bands} = s.surface;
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
s.atlasTuningUniform??=gl.getUniformLocation(program,'iAtlasTuning');
gl.uniform4f(s.atlasTuningUniform,(a.presetParams?.fractalLight??1),(a.presetParams?.nebulaLight??1),
  (a.presetParams?.atlasNebulaPace??.2),(a.presetParams?.atlasNebulaFalloff??.94));
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const audio=window.avsShaderUniforms(a,s,s.surface);
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
s.fractalLife??=new Float32Array(12);
s.fractalMaterial??=new Float32Array(4);
// Slow tissue envelopes move individual sectors, with faster accents in their light.
for(let i=0;i<12;i++){
 const target=Math.max(0,Math.min(1,audio.spectrum[i]||0));
 s.fractalLife[i]+=(target-s.fractalLife[i])*(1-Math.exp(-dt/(target>s.fractalLife[i]?.62:1.35)));
}

for(let i=0;i<4;i++){
 const target=i<3?audio.body[i]:audio.attack[1];
 const current=s.fractalMaterial[i];
 const response=i<3?(target>current?.28:.78):(target>current?.08:.37);
 s.fractalMaterial[i]+=(target-current)*(1-Math.exp(-dt/response));
}
if(s.surface.life===undefined)s.surface.life=gl.getUniformLocation(program,'iLife[0]');
if(s.surface.materialAudio===undefined)s.surface.materialAudio=gl.getUniformLocation(program,'iMaterialAudio');
gl.uniform4fv(s.surface.life,s.fractalLife);
gl.uniform4fv(s.surface.materialAudio,s.fractalMaterial);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-bulb-atlas');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
