// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Original cinematic warp starfield. No third-party artwork or source assets.
const farStars = 340, middleStars = 85, nearStars = 18, eventStars = 8;

const flight = `
vec2 heading(float t){
  return vec2(.072*sin(t*.28),.048*sin(t*.32+.48));
}
`;

const fullscreenVertex = `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.-1.,0.,1.);
}
`;

const spaceFragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTravel,iEnergy;
out vec4 outputColor;
${flight}
void main(){
  vec2 p=(2.*gl_FragCoord.xy-iResolution.xy)/iResolution.y-heading(iTravel);
  float radial=dot(p,p);
  vec2 screen=abs(2.*gl_FragCoord.xy/iResolution.xy-1.);
  float vignette=1.-.62*smoothstep(.48,1.28,length(screen));
  float haze=exp(-radial*1.05);
  vec3 light=vec3(.002,.003,.008)+vec3(.012,.023,.052)*haze;
  // Spatially stable dither before the 8-bit framebuffer quantizes the haze.
  vec2 pixel=floor(gl_FragCoord.xy);
  float dither=fract(52.9829189*fract(dot(pixel,vec2(.06711056,.00583715))))-.5;
  outputColor=vec4(light*vignette*(.9+.15*iEnergy+.065*sin(iTravel*.032))+dither/255.,1.);
}
`;

const edgeVignette = `
float vignette(vec2 pixel,vec2 resolution){
 vec2 screen=abs(2.*pixel/resolution-1.);
 return 1.-.62*smoothstep(.48,1.28,length(screen));
}
`;

const stellarSpectrum = `
// Planck radiance in arbitrary units: only relative visible intensities matter here.
float radiance(float wavelength,float kelvin){
  float scale=550./wavelength;
  float square=scale*scale;
  return square*square*scale/(exp(14387769./(wavelength*kelvin))-1.);
}
`;

const starVertex = `#version 300 es
precision highp float;
precision highp int;
uniform vec3 iResolution,iBands;
uniform float iTravel;
uniform vec4 iPhrase,iSpectrum[3],iEvents[8];
flat out vec2 head,axis;
flat out vec3 photosphere;
flat out vec4 appearance;
flat out float flash;
${flight}
${stellarSpectrum}
float hash(uint n){
  n=(n^(n>>16u))*0x7feb352du;
  n=(n^(n>>15u))*0x846ca68bu;
  return float((n^(n>>16u))>>8u)/16777216.;
}
vec2 project(vec2 star,float depth,float time){
  float bank=.052*sin(time*.36);
  vec2 position=(star-.066*vec2(sin(time*.41),cos(time*.38)))/depth;
  return vec2(cos(bank)*position.x-sin(bank)*position.y,
              sin(bank)*position.x+cos(bank)*position.y)+heading(time);
}
void main(){
  int id=gl_InstanceID;
  uint seed=uint(id)*11u;
  int eventIndex=id-${farStars + middleStars + nearStars};
  bool eventStar=eventIndex>=0;
  vec4 event=eventStar?iEvents[eventIndex]:vec4(0.);
  flash=0.;
  // The distant field stays fine. Foreground stars cross the same axis more rapidly.
  float layer=id<${farStars}?0.:id<${farStars + middleStars}?1.:2.;
  vec4 range=layer==0.?vec4(.018,9.39,.060,.075):
             layer==1.?vec4(.018,6.59,.085,.15):vec4(.018,4.53,.16,.23);
  float angle=hash(seed+1u)*6.2831853;
  float radius=(.15+1.94*pow(hash(seed+2u),.69))*(range.x+range.y)*.66;
  float aspect=iResolution.x/iResolution.y;
  vec2 star=vec2(cos(angle)*max(1.,aspect*.73),sin(angle))*radius;
  float speed=range.z*mix(.86,1.15,hash(seed+3u));
  float phase=fract(hash(seed+4u)-iTravel*speed);
  float depth=range.x+range.y*phase;
  float fade=1.-smoothstep(.88,1.,phase);
  int frequency=id%12;
  float note=iSpectrum[frequency/4][frequency%4];
  float exposure=range.w*(.97+.22*iBands.x+.13*iPhrase.x);

  float trailDepth=range.y*speed*exposure;
  if(eventStar){
    // Each frequency region has a lane. The event keeps its birth location.
    float angle=(event.z-1.)*1.8+1.7*event.w+float(eventIndex%2)*3.14159;
    star=vec2(cos(angle)*max(1.,aspect*.60),sin(angle))*(1.52+.45*abs(event.w));
    depth=max(.018,2.8*exp(-event.x*.74));
    trailDepth=.13+.12*event.y;
    fade=smoothstep(.015,.19,event.x)*(1.-smoothstep(3.25,4.,event.x))*smoothstep(.23,.53,event.y);
    flash=1.8*smoothstep(.67,.91,event.y)*smoothstep(.01,.11,event.x)*
          (1.-smoothstep(.17,.56,event.x));
    for(int other=0;other<8;other++){
      vec4 candidate=iEvents[other];
      if(candidate.y>.67 && candidate.x<.56 &&
         (candidate.y>event.y || (candidate.y==event.y && other<eventIndex))) flash=0.;
    }
  }
  head=project(star,depth,iTravel);
  vec2 tail=project(star,depth+trailDepth,iTravel-exposure);
  axis=head-tail;
  float trailLength=length(axis);
  vec2 forward=trailLength>.00001?axis/trailLength:vec2(1.,0.);
  vec2 normal=vec2(-forward.y,forward.x);

  // Temperature, luminosity and line strength are attached to the star for its whole life.
  float kelvin=eventStar?mix(3300.,11500.,event.z*.5):
    mix(2700.,17000.,pow(hash(seed+5u),1.86));
  float brightness=pow(hash(seed+6u),1.35);
  vec3 samples=vec3(radiance(615.,kelvin),radiance(550.,kelvin),radiance(455.,kelvin));
  // White-balance the three broad channels at 6500 K.
  samples/=vec3(0.01608312,0.01819665,0.02006067);
  photosphere=samples/max(samples.r,max(samples.g,samples.b));

  float size=(layer==0.?.00172:layer==1.?.00258:.00405)*mix(.74,1.38,brightness);
  size*=mix(1.30,.68,phase);
  float gain=(layer==0.?.39:layer==1.?.82:1.17)*mix(.53,1.17,brightness);
  gain*=fade*(.83+.38*note);
  if(layer>1.5&&!eventStar){
    // Sustained notes bring individual foreground stars in gradually.
    float threshold=mix(.14,.61,hash(seed+9u));
    gain*=mix(.52,1.,smoothstep(threshold,threshold+.14,.76*note+.24*iPhrase.x));
  }
  if(eventStar)gain+=flash*.46;
  appearance=vec4(size,gain,trailLength,layer>1.5?1.:0.);
  float pad=size*max(5.8,3.6+flash*5.)+4./iResolution.y;
  vec2 corner=vec2(float(gl_VertexID/2),float(gl_VertexID%2));
  vec2 position=tail+forward*mix(-pad,trailLength+pad,corner.x)
                    +normal*mix(-pad,pad,corner.y);
  gl_Position=vec4(position/vec2(aspect,1.),0.,1.);
}
`;

const starFragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
flat in vec2 head,axis;
flat in vec3 photosphere;
flat in vec4 appearance;
flat in float flash;
out vec4 outputColor;
// Two thin diffraction axes through a point in the wake.
${edgeVignette}
float diffractionRay(vec2 p,vec2 direction,float extent,float width,float aa){
  float axial=abs(dot(p,direction));
  float lateral=abs(p.x*direction.y-p.y*direction.x);
  float taper=1.-smoothstep(0.,extent,axial);
  return taper*taper*(1.-smoothstep(width,width+aa,lateral));
}
void main(){
  vec2 p=(2.*gl_FragCoord.xy-iResolution.xy)/iResolution.y;
  float size=appearance.x;
  float trailLength=appearance.z;
  vec2 forward=trailLength>.00001?axis/trailLength:vec2(1.,0.);
  vec2 delta=p-head;
  float longitudinal=dot(delta,forward);
  float crossTrail=abs(forward.x*delta.y-forward.y*delta.x);
  float along=clamp(1.+longitudinal/max(trailLength,.00001),0.,1.);
  float beyond=longitudinal-clamp(longitudinal,-trailLength,0.);
  float distance=length(vec2(crossTrail,beyond));
  float aa=1.4/iResolution.y;

  float width=size*mix(.18,.86,along);
  float core=1.-smoothstep(max(0.,width-aa),width+aa,distance);
  float glow=1.-smoothstep(.19,2.95,distance/max(size,aa));
  float envelope=smoothstep(0.,.45,along)*mix(.37,1.,along);
  float headGlint=1.-smoothstep(.05,1.18,length(delta)/max(size,aa));
  vec3 light=photosphere*((core+glow*.14)*envelope+headGlint*.26);

  // A narrow colour separation follows only a close star's wake.
  float fringe=appearance.w*smoothstep(.08,.55,along)*(1.-smoothstep(.62,1.,along));
  float inner=1.-smoothstep(aa,2.*aa,abs(distance-width-size*.7));
  float outer=1.-smoothstep(aa,2.*aa,abs(distance-width-size*1.35));
  light+=fringe*.075*(inner*vec3(.20,.46,1.)+outer*vec3(1.,.26,.10));
  float resolved=smoothstep(5.*aa,14.*aa,trailLength);
  if(appearance.w>0. && resolved>0. && along<.84){
    float extent=min(size*5.6,trailLength*.23);
    vec2 wake=vec2(longitudinal+trailLength*.47,crossTrail);
    float spikes=diffractionRay(wake,vec2(.60,.80),extent,size*.12,aa*.78)
                +diffractionRay(wake,vec2(-.60,.80),extent*.78,size*.10,aa*.78);
    light+=photosphere*spikes*resolved*.82;
  }
  float flareRadius=size*(3.6+flash*5.);
  float flare=(1.-smoothstep(0.,flareRadius,length(delta)));
  light+=photosphere*flash*(flare*flare*.52+headGlint);
  outputColor=vec4((1.-exp(-light*appearance.y*1.64))*vignette(gl_FragCoord.xy,iResolution.xy),0.);
}
`;

if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {antialias: false, depth: false});
  if (!gl) throw new Error('WebGL 2 indisponível.');

  const link = (vertex, fragment) => {
    const program = gl.createProgram();
    try {
      for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
        const error = compiled ? null : gl.getShaderInfoLog(shader);
        if (compiled) gl.attachShader(program, shader);
        gl.deleteShader(shader);
        if (!compiled) throw new Error(error);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      return program;
    } catch (error) {
      gl.deleteProgram(program);
      throw error;
    }
  };

  let spaceProgram, program;
  try {
    spaceProgram = link(fullscreenVertex, spaceFragment);
    program = link(starVertex, starFragment);
  } catch (error) {
    if (spaceProgram) gl.deleteProgram(spaceProgram);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }

  const resolution = gl.getUniformLocation(program, 'iResolution');
  const bands = gl.getUniformLocation(program, 'iBands');
  const travel = gl.getUniformLocation(program, 'iTravel');
  const spaceResolution = gl.getUniformLocation(spaceProgram, 'iResolution');
  const spaceTravel = gl.getUniformLocation(spaceProgram, 'iTravel');
  const spaceEnergy = gl.getUniformLocation(spaceProgram, 'iEnergy');
  s.surface = {canvas, gl, program, bands, resolution, travel, renderScene() {
    gl.useProgram(spaceProgram);
    gl.uniform3f(spaceResolution, canvas.width, canvas.height, 1);
    gl.uniform1f(spaceTravel, s.travelClock);
    gl.uniform1f(spaceEnergy, s.shaderAudio.phrase);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, farStars + middleStars + nearStars + (s.quality>=1?eventStars:0));
    gl.disable(gl.BLEND);
  }};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.deleteProgram(spaceProgram);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}

const {canvas, gl, program, resolution, travel, renderScene} = s.surface;
const scale=a.shaderScale??1;
s.quality=a.shaderTier??3;
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
window.avsShaderUniforms(a, s, s.surface);
s.travelClock = (s.travelClock || 0) + Math.max(.001, Math.min(.1, a.dt || 1/60));
gl.uniform1f(travel, s.travelClock);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-warp-stars');
else renderScene();
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
