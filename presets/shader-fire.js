// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Volumetric combustion: broad coal bed, ten advected depth slices, smoke absorption.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec4 iLook;
uniform vec3 iResolution;
uniform vec3 iBands;
uniform vec3 iAttack;
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iEvents[8]; // age, strength, region, spatial seed
uniform vec4 iSpectrum[3];
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
float life(vec4 e){return e.y*smoothstep(0.,.16,e.x)*exp(-e.x*.75);}

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float sum=0.,weight=.54;
 for(int i=0;i<4;i++){sum+=noise(p)*weight;p=mat2(1.67,1.24,-1.24,1.67)*p;weight*=.49;}
 return sum;
}


// A broad combustion bed is viewed through ten independently advected slices.
// Music changes fuel distribution and buoyant releases, never the camera.
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=pixel/iResolution.xy;
 float aspect=iResolution.x/iResolution.y;
 vec2 p=vec2((uv.x-.5)*aspect,uv.y);
 float time=iMotion*.26,era=iJourney.x;
 float slot=uv.x*11.;
 float note=mix(spectral(floor(slot)),spectral(ceil(slot)),smoothstep(0.,1.,fract(slot)));
 float bed=iLook.x==1.?.72:iLook.x==2.?.82+.28*cos(p.x*15.):iLook.x==3.?.62+.62*abs(p.x):iLook.x==4.?1.2-.76*abs(p.x):1.;
 p.y/=max(.35,bed*(.78+.47*iLook.y+.66*note));
 p.x+=.055*iLook.z*sin(p.y*9.);
 float sway=.052+.019*sin(era*.26);
 float bedWidth=max(.65,aspect*.67);
 // Individual onsets ease into rising thermal currents among the tongues.
 float release=0.;
 for(int j=0;j<8;j++){
  vec4 e=iEvents[j];
  if(e.y<=0.||e.x<=0.)continue;
  float x=e.w*.68+sway*sin(p.y*6.-e.x*1.7+e.w*4.);
  float y=.08+e.x*.115;
  vec2 offset=(p-vec2(x,y))/vec2(.075,.19);
  release+=exp(-dot(offset,offset))*life(e)*.10;
 }
 float audioFuel=.035*iBands.x+.055*iPhrase.x+.035*note+release;
 float cooling=1.30-.07*iBands.y;
 vec3 light=vec3(.006,.005,.009),transmission=vec3(1.);
 float totalFlame=0.;
 for(int layer=0;layer<10;layer++){
  if(layer>=4+2*iQuality)break;
  float z=-.78+float(layer)*.1733;
  vec2 q=vec2(p.x*(.91+z*.12)+z*.09,p.y+z*.024);
  float up=time*(.77+z*.065);
  float large=fbm(vec2(q.x*3.7+z*.8,q.y*3.1-up));
  // A wide coal bed feeds many unequal tongues.
  float bed=.70+.075*sin(q.x*8.+z*4.2+era*.17)+.06*sin(q.x*19.-z*6.);
  float side=q.x/bedWidth;
  float side2=side*side;
  float sides=exp(-side2*side2*side2);
  float structure=bed*sides+audioFuel-q.y*cooling+(large-.50)*.83;
  float flame=0.;
  vec3 material=vec3(.030,.024,.030);
  // Curl can add at most .20 to structure. Above the flame, only smoke contributes.
  if(structure+.20>.035){
   float curl=noise(vec2(q.x*12.+large*2.2+z*.7,q.y*9.2-up*1.38));
   structure+=(curl-.5)*.40;
   if(structure>.035){
    float filament=noise(vec2(q.x*22.+curl*1.5,q.y*15.-up*1.8+z*4.));
    flame=smoothstep(.035,.34,structure)*smoothstep(-.025,.035,q.y);
    flame*=.32+.68*smoothstep(.23,.78,curl*.68+filament*.32);
    float heat=clamp(structure*.92+.08*filament,0.,1.);
    heat*=.55+.60*smoothstep(.28,.8,curl);
    float rim=max(0.,1.-abs(structure-.11)*5.);
    vec3 fireColor=vec3(1.55,.10+.96*pow(heat,1.55),.012+.33*pow(heat,3.8));
    fireColor*=.27+heat*.9;
    fireColor+=vec3(.31,.055,.007)*rim*rim*rim*filament;
    material=mix(material,fireColor,flame);
   }
  }
  // Cool translucent folds absorb light from deeper layers.
  float smoke=smoothstep(.45,.73,large)*smoothstep(.24,.68,q.y)*(1.-flame*.82);
  float opacity=1.-exp(-(flame*.20+smoke*.067));
  light+=transmission*material*opacity;
  transmission*=exp(-vec3(.21,.27,.31)*(flame*.54+smoke*.75));
  totalFlame+=flame*.1;
 }
 // Discontinuous glowing coals spread along the base instead of a white central blob.
 float coal=noise(vec2(p.x*37.,1.3+sin(era*.3)*.1));
 float coalBed=exp(-p.y*47.)*smoothstep(.40,.78,coal);
 light+=vec3(.47,.075,.011)*coalBed*(.45+iBands.x*.16+iPhrase.x*.19);
 // Back ash and foreground sparks follow different velocities and focus planes.
 float sparkFade=exp(-p.y*1.7)*(1.-totalFlame*.65);
 for(int layer=0;layer<3;layer++){
  if(layer>=1+iQuality)break;
  float k=float(layer),scale=31.+k*15.;
  vec2 grid=vec2((p.x+sin(p.y*5.+era*.4+k)*.032)*scale,(p.y-time*(.13+k*.065))*scale*.66);
  vec2 id=floor(grid);
  float threshold=.992-spectral(7.+k*2.)*.012-iAttack.z*.003;
  float seed=hash(id+7.);
  if(seed<=threshold)continue;
  float presence=smoothstep(threshold,threshold+.004,seed);
  vec2 offset=(fract(grid)-vec2(hash(id+k),hash(id+2.+k)))*vec2(1.,.52);
  float spark=exp(-dot(offset,offset)*(200.-k*34.));
  light+=vec3(.82,.28+k*.035,.045)*spark*presence*sparkFade*(.11+k*.12);
 }
 float veil=1.-.17*smoothstep(.65,1.15,length(vec2((uv.x-.5)*1.2,uv.y-.45)));
 color=vec4(1.-exp(-light*veil*1.35),1.);
}

out vec4 outputColor;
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
  s.surface = {canvas, gl, program, resolution, bands};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, bands} = s.surface;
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
gl.uniform3f(resolution, width, height, 1);
window.avsShaderUniforms(a,s,s.surface);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-fire');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
