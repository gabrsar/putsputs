// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Original áudio-reativo inspirado em https://www.shadertoy.com/view/tlVGDt.
const fragment = `#version 300 es
precision highp float;
// @element-color 251
uniform int iQuality;
uniform vec4 iOctogramTuning;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform float iTime;
uniform vec3 iBands;
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iEvents[8]; // age, strength, region, spatial seed
uniform vec4 iSpectrum[3];
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float life(vec4 e){return e.y*smoothstep(0.,.07,e.x)*exp(-e.x*.75);}


vec2 squareAxes(vec2 p){
 vec2 q=abs(p);
 return vec2(max(q.x,q.y),min(q.x,q.y));
}
float hexAxes(vec2 p){p=abs(p);return max(p.x,dot(p,vec2(.5,.8660254)));}
vec2 turn45(vec2 p){return vec2(p.x-p.y,p.x+p.y)*.70710678;}
float rimSquared(vec2 axes,float size){
 float edge=axes.x-size;
 float corner=max(axes.y-size,0.);
 return edge*edge+corner*corner;
}
float openFrameDistance(vec2 axes,float zSquared,float size,float radius){
 return abs(sqrt(rimSquared(axes,size)+zSquared)-radius)-.014;
}
float tileHash(vec2 p){return fract(sin(dot(p,vec2(127.13,311.71)))*43758.5453);}
// Open frames at 90 degrees share their square axes. Only the 45-degree
// pair needs another rotation, and the gallery needs one square root.
float octogramFrame(vec2 p,float scale,float rotation){
 p=turn(rotation)*p;
 vec2 axes=squareAxes(p),diagonal=squareAxes(turn45(p));
 float straight=min(rimSquared(axes,scale*.73),rimSquared(axes,scale*1.03));
 float slanted=min(rimSquared(diagonal,scale*.88),rimSquared(diagonal,scale*1.18));
 return sqrt(min(straight,slanted));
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
  tint=elementColor(id.x+37.*id.y+601.*k,tint);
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
 // The host clock already follows the shared rhythm. The accumulated energy
 // adds a gentle change in travel without moving the camera on individual hits.
 float drift=iTime*.18+iMotion*.42;
 vec3 ro=vec3(.12*sin(chapter*.60),.10*cos(chapter*.46),drift);
 vec3 rd=normalize(vec3(uv,1.65));
 rd.xy=turn(.14*sin(chapter*.55)+iPhrase.z*.045)*rd.xy;
 rd.yz=turn(.07*sin(chapter*.34))*rd.yz;
 float travel=.1,transmission=1.;
 float lastCell=1e20,frameSize=0.,cellRotation=0.;
 vec3 frameTint=vec3(0.);
 float frameBand=0.,polish=0.;
 float breathPhase=chapter*.67+sin(chapter*.21)*.48;
 float rotationPhase=chapter*.23;
 int steps=iQuality==0?18:28+12*iQuality;
 vec3 light=vec3(.004,.007,.022);
 for(int i=0;i<steps;i++){
  vec3 world=ro+rd*travel;
  float span=hasOption(1)?2.35:4.;
  float cell=floor(world.z/span+.5);
  float z=world.z-cell*span;
  if(cell!=lastCell){
   lastCell=cell;
   frameSize=.83+.27*sin(cell*.83+breathPhase)+iBands.x*.075;
   cellRotation=sin(chapter*.39+cell*.4)*.22;
   frameBand=spectral(mod(abs(cell),12.));
   polish=smoothstep(.16,.86,.5+.5*sin(chapter*.57-cell*.93))*(.39+.61*frameBand);
   frameTint=elementColor(cell,.5+.5*cos(vec3(.3,2.45,4.65)+cell*.59+chapter*.42));
  }
  float twist=world.z*.09+rotationPhase;
  vec2 p=turn(twist+cellRotation)*world.xy;
  p/=1.+.18*iLook.y;
  p=turn(.24*iLook.z)*p;
  vec2 axes=squareAxes(p),diagonal=squareAxes(turn45(p));
  if(hasOption(2)){
   axes=vec2(hexAxes(p),0.);
   diagonal=vec2(hexAxes(turn(.523599)*p),0.);
  }
  float zSquared=z*z;
  float inner=min(openFrameDistance(axes,zSquared,frameSize,.055),
                  openFrameDistance(diagonal,zSquared,frameSize+.23,.078));
  vec2 outerAxes=axes,outerDiagonal=diagonal;
  if(hasOption(3)){
   vec2 opposite=turn(-2.*(twist+cellRotation))*p;
   outerAxes=squareAxes(opposite);outerDiagonal=squareAxes(turn45(opposite));
  }
  float outer=min(openFrameDistance(outerAxes,zSquared,frameSize+.46,.101),
                  openFrameDistance(outerDiagonal,zSquared,frameSize+.69,.124));
  float distanceToFrame=abs(min(inner,outer));
  float stepSize=clamp(distanceToFrame*.72,.035,.85);
  // Beyond this distance even 64 of these samples stay below a display code.
  if(distanceToFrame>.42){
   travel+=stepSize;
   if(travel>48.)break;
   continue;
  }
  float ink=exp(-distanceToFrame*iOctogramTuning.z);
  float etch=.5,gilding=0.;
  if(iQuality>=1){
   // Attach the highlights to a depth cell so they stay put between samples.
   vec4 event=iEvents[int(mod(cell,8.))];
   if(iQuality>=2||event.y>0.){
    float angle=atan(world.y,world.x)+twist;
    if(iQuality>=2)etch=.5+.5*cos(angle*32.+z*9.+chapter);
    if(event.y>0.)gilding=life(event)*pow(.5+.5*cos(angle*4.+event.w*3.+event.x*2.),18.);
   }
  }
  // Alternating bevels catch the moving light while the frame spacing stays fixed.
  float outerFrame=smoothstep(-.045,.045,inner-outer);
  float bevel=mix(1.12+.18*polish,.68+.28*polish,outerFrame);
  float density=iOctogramTuning.x*ink*(.036+frameBand*.058)*(1.+etch*.3+gilding*.32)*bevel;
  float highlight=ink*ink*(.08+.16*frameBand+.30*gilding);
  vec3 facet=mix(vec3(.56,.82,1.),vec3(1.,.66,.32),etch*(.58+.42*polish));
  vec3 tint=mix(frameTint,facet,clamp(highlight*1.6,0.,1.));
  tint+=facet*etch*etch*.055;
  light+=transmission*tint*density*exp(-travel*.019);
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
 float aperture=r/(.83+.17*cos(a*(hasOption(2)?6.:8.)));
 float phase=log(1./max(.00001,aperture))*4.2-drift*.11;
 float tailDetail=1.-smoothstep(.25,1.2,fwidth(phase));
 // The bass makes the receding apertures momentarily show their etched faces.
 float rings=exp(-(24.-6.*iBands.x)*abs(fract(phase)-.5))*tailDetail;
 float fade=exp(-r*iOctogramTuning.w)*smoothstep(0.,2./iResolution.y,r);
 farLight+=elementColor(floor(phase),.5+.5*cos(vec3(.4,2.3,4.5)+phase*.12+chapter*.2))*rings*fade*.12;
 if(hasOption(4)){
  float folded=abs(fract(a/1.04719755+.5)-.5);
  vec2 tile=vec2(folded*7.,r*9.+chapter*.37);
  float pattern=exp(-19.*abs(fract(tile.y+.39*cos(tile.x*3.))-.5));
  farLight+=(.47+.45*cos(vec3(.1,2.2,4.3)+tile.y*.7))*pattern*exp(-r*1.6)*.43;
 }
 // The far aperture contains only the continuing architecture.
 light+=transmission*farLight;
 color=vec4(iLensHDR?max(light*1.35*iOctogramTuning.y,vec3(0.)):1.-exp(-light*1.35*iOctogramTuning.y),1.);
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
    gl.shaderSource(shader, ShaderStudio.elementShader(code));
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
s.octogramTuningUniform??=gl.getUniformLocation(program,'iOctogramTuning');
gl.uniform4f(s.octogramTuningUniform,(a.presetParams?.inkDensity??1),(a.presetParams?.volumeLight??1),
  (a.presetParams?.octogramFrameSharpness??37.),(a.presetParams?.octogramOuterFalloff??3.));
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
window.avsShaderUniforms(a,s,s.surface);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-octogram');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
