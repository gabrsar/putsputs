// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Original áudio-reativo inspirado em https://www.shadertoy.com/view/tlVGDt.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec3 iResolution;
uniform float iTime;
uniform vec3 iBands;
uniform vec3 iAttack;
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iRhythm; // estimated BPM, confidence, tempo trend, mean energy
uniform vec4 iEvents[8]; // age, strength, region, spatial seed
uniform vec4 iSpectrum[3];
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float life(vec4 e){return e.y*smoothstep(0.,.07,e.x)*exp(-e.x*.75);}


float frameBox(vec3 p,vec3 b){
 // Open frames have no front/back plates to suggest a closed end.
 vec2 q=abs(p.xy)-b.xy;
 float rim=min(length(vec2(q.x,max(q.y,0.))),length(vec2(max(q.x,0.),q.y)));
 return length(vec2(rim,p.z))-b.z;
}
float tileHash(vec2 p){return fract(sin(dot(p,vec2(127.13,311.71)))*43758.5453);}
float squareBorder(vec2 p,float size){
 vec2 q=abs(p)-size;
 return abs(length(max(q,0.))+min(max(q.x,q.y),0.));
}
// The same four rotated open frames are reused at every scale: a family of
// architectural descendants, rather than a different background effect.
float octogramFrame(vec2 p,float scale,float rotation){
 float edge=10.;
 for(int j=0;j<4;j++){
  float k=float(j);
  edge=min(edge,squareBorder(turn(rotation+k*.785398)*p,scale*(.73+k*.15)));
 }
 return edge;
}
vec3 ancestralGallery(vec3 ro,vec3 rd,float chapter){
 vec3 gallery=vec3(0.);
 // Sparse rear galleries are analytically projected, avoiding another volume
 // march. Each has a different scale, parallax, orientation and spectral region.
 for(int layer=0;layer<3;layer++){
  if(layer>=1+iQuality)break;
  float k=float(layer),depth=17.+k*13.;
  float spacing=3.4+k*.65;
  vec2 world=ro.xy+rd.xy/max(.15,rd.z)*depth;
  world+=vec2(sin(chapter*.19+k*2.1),cos(chapter*.13+k*1.7))*.23;
  vec2 id=floor((world+spacing*.5)/spacing);
  vec2 local=mod(world+spacing*.5,spacing)-spacing*.5;
  float identity=tileHash(id+k*31.7);
  float rotation=chapter*(.025+k*.009)+identity*1.7;
  local=turn(rotation)*local;
  float outer=octogramFrame(local,.73+k*.07,identity*.5);
  // Fold toward four corners, then repeat the parent on the smaller branches.
  // This brings filigree into focus only as a quiet secondary discovery.
  vec2 branch=(abs(local)-vec2(.46+k*.035))*2.65;
  float child=iQuality>=1?octogramFrame(branch,.34,chapter*.019-identity):1.;
  float aa=max(.002,fwidth(outer)*.9);
  float parentInk=1.-smoothstep(.004,.004+aa,outer);
  float childInk=exp(-child*42.);
  float childMask=1.-smoothstep(.9,1.3,length(local));
  float note=spectral(mod(floor(identity*12.)+k*4.,12.));
  // Slowly changing musical attention lets one gallery become readable while
  // the others recede. No global flash, rings, zoom or camera displacement.
  float attention=.30+.70*pow(.5+.5*sin(chapter*.31+identity*6.+k*2.3),2.);
  vec3 tint=.5+.5*cos(vec3(.4,2.45,4.6)+identity*2.8+chapter*.20+k*.8);
  float hierarchy=(.040+note*.13)*attention/(1.+k*.65);
  gallery+=tint*(parentInk*.75+childInk*childMask*.35)*hierarchy;
  // Thin ghost bevels separate stacked planes without filling their interiors.
  gallery+=tint*exp(-outer*25.)*hierarchy*.075;
 }
 return gallery;
}
// Repeated transparent architecture: light is integrated along the camera ray.
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 float chapter=iJourney.x;
 vec3 ro=vec3(.18*sin(chapter*.71),.15*cos(chapter*.53),iMotion*1.15);
 vec3 rd=normalize(vec3(uv,1.65));
 rd.xy=turn(.25*sin(chapter*.63)+iPhrase.z*.07)*rd.xy;
 rd.yz=turn(.12*sin(chapter*.41))*rd.yz;
 float travel=.1,transmission=1.;
 vec3 light=vec3(.004,.007,.022);
 for(int i=0;i<64;i++){
  if(i>=(iQuality==0?18:28+12*iQuality))break;
  vec3 world=ro+rd*travel;
  float cell=floor((world.z+2.)/4.);
  vec3 q=vec3(world.xy,mod(world.z+2.,4.)-2.);
  q.xy=turn(world.z*.09+chapter*.23)*q.xy;
  float breath=.27*sin(cell*.83+chapter*.67+sin(chapter*.21)*.48)+iBands.x*.11;
  float d=8.;
  vec3 b=q;
  b.xy=turn(sin(chapter*.39+cell*.4)*.22)*b.xy;
  for(int j=0;j<4;j++){
   float size=.83+float(j)*.23+breath;
   float frame=abs(frameBox(b,vec3(size,size,.055+float(j)*.023)))-.014;
   d=min(d,frame);
   // The four frames differ by a fixed 45-degree rotation.
   b.xy=vec2(b.x-b.y,b.x+b.y)*.70710678;
  }
  float stepSize=clamp(abs(d)*.72,.035,.85);
  // Beyond this distance even 64 of these samples stay below a display code.
  if(abs(d)>.42){
   travel+=stepSize;
   if(travel>48.)break;
   continue;
  }
  float ink=exp(-abs(d)*37.);
  float angle=atan(q.y,q.x);
  float etch=iQuality>=2?.5+.5*cos(angle*32.+q.z*9.+chapter):.5;
  float band=spectral(mod(abs(cell),12.));
  vec3 tint=.5+.5*cos(vec3(.3,2.45,4.65)+cell*.59+chapter*.42);
  vec4 event=iEvents[i%8];
  float gilding=iQuality>=1?life(event)*pow(.5+.5*cos(angle*4.+event.w*3.+event.x*2.),18.):0.;
  float density=ink*(.036+band*.058)*(1.+etch*.3+gilding*.65);
  light+=transmission*tint*density*exp(-travel*.015);
  transmission*=1.-clamp(density*.46,0.,.3);
  travel+=stepSize;
  if(travel>48.||transmission<.08)break;
 }
 // The primary architecture occludes the quieter array of recursive descendants.
 vec3 farLight=vec3(.001,.002,.006);
 farLight+=ancestralGallery(ro,rd,chapter);
 // The expensive near volume continues as an analytic sequence of open
 // frames at logarithmically increasing depths, down to subpixel scale.
 vec2 tail=turn(chapter*.11)*uv;
 float a=atan(tail.y,tail.x),r=length(tail);
 float aperture=r/(.83+.17*cos(a*8.));
 float phase=log(1./max(.00001,aperture))*4.2-iMotion*.13;
 float tailDetail=1.-smoothstep(.25,1.2,fwidth(phase));
 float rings=exp(-24.*abs(fract(phase)-.5))*tailDetail;
 float fade=exp(-r*3.)*smoothstep(0.,2./iResolution.y,r);
 farLight+=(.5+.5*cos(vec3(.4,2.3,4.5)+phase*.12+chapter*.2))*rings*fade*.12;
 // The far aperture contains only the continuing architecture.
 light+=transmission*farLight;
 color=vec4(1.-exp(-light*1.35),1.);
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
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const audio=window.avsShaderUniforms(a,s,s.surface);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-octogram');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
