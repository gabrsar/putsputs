// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Original cinematic warp starfield. No third-party artwork or source assets.
const farStars = 340, middleStars = 85, nearStars = 18, eventStars = 8;

const flight = `
vec2 heading(float t){
  return vec2(.050*sin(t*.28),.036*sin(t*.32+.48));
}
`;

const edgeVignette = `
float vignette(vec2 screen){
  return 1.-.62*smoothstep(.48,1.28,length(screen));
}
`;

const fullscreenVertex = `#version 300 es
uniform vec3 iResolution;
uniform float iTravel,iEnergy;
out vec2 screen,spacePosition;
flat out float hazeGain;
${flight}
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  screen=corner*2.-1.;
  spacePosition=screen*vec2(iResolution.x/iResolution.y,1.)-heading(iTravel);
  hazeGain=.9+.13*iEnergy+.065*sin(iTravel*.032);
  gl_Position=vec4(screen,0.,1.);
}
`;

const spaceFragment = `#version 300 es
precision highp float;
in vec2 screen,spacePosition;
flat in float hazeGain;
out vec4 outputColor;
${edgeVignette}
void main(){
  float haze=exp(-dot(spacePosition,spacePosition)*1.05);
  vec3 light=vec3(.002,.003,.008)+vec3(.012,.023,.052)*haze;
  // Spatially stable dither before the 8-bit framebuffer quantizes the haze.
  vec2 pixel=floor(gl_FragCoord.xy);
  float dither=fract(52.9829189*fract(dot(pixel,vec2(.06711056,.00583715))))-.5;
  outputColor=vec4(light*vignette(screen)*hazeGain+dither/255.,1.);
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
// @element-color 215
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution,iBands;
uniform float iTravel;
uniform vec4 iPhrase,iSpectrum[3],iEvents[8];
uniform float iFlare;
out vec2 trailPosition,screen;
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
  float bank=.033*sin(time*.36);
  vec2 position=(star-.047*vec2(sin(time*.41),cos(time*.38)))/depth;
  return vec2(cos(bank)*position.x-sin(bank)*position.y,
              sin(bank)*position.x+cos(bank)*position.y)+heading(time);
}
void main(){
  int id=gl_InstanceID;
  uint seed=uint(id)*11u;
  int eventIndex=id-${farStars + middleStars + nearStars};
  bool eventStar=eventIndex>=0;
  vec4 event=eventStar?iEvents[eventIndex]:vec4(0.);
  if(eventStar && (event.y<=.23 || event.x>=4.)){
    gl_Position=vec4(2.,2.,0.,1.);
    return;
  }
  flash=0.;
  // The distant field stays fine. Foreground stars cross the same axis more rapidly.
  float layer=id<${farStars}?0.:id<${farStars + middleStars}?1.:2.;
  vec4 range=layer==0.?vec4(.018,9.39,.060,.075):
             layer==1.?vec4(.018,6.59,.085,.15):vec4(.018,4.53,.14,.23);
  float angle=hash(seed+1u)*6.2831853;
  float radius=(.15+1.94*pow(hash(seed+2u),.69))*(range.x+range.y)*.66;
  float aspect=iResolution.x/iResolution.y;
  vec2 star=vec2(cos(angle)*max(1.,aspect*.73),sin(angle))*radius;
  float speed=range.z*mix(.86,1.15,hash(seed+3u));
  float journey=hash(seed+4u)-iTravel*speed;
  float phase=fract(journey);
  float depth=range.x+range.y*phase;
  float fade=1.-smoothstep(.88,1.,phase);
  int frequency=id%12;
  float note=iSpectrum[frequency/4][frequency%4];
  float exposure=range.w*(.97+.12*iBands.x+.13*iPhrase.x);

  float trailDepth=range.y*speed*exposure;
  if(eventStar){
    // Each frequency region has a lane. The event keeps its birth location.
    float angle=(event.z-1.)*1.8+1.7*event.w+float(eventIndex%2)*3.14159;
    star=vec2(cos(angle)*max(1.,aspect*.60),sin(angle))*(1.52+.45*abs(event.w));
    depth=max(.018,2.8*exp(-event.x*.68));
    trailDepth=.13+.12*event.y;
    fade=smoothstep(.015,.19,event.x)*(1.-smoothstep(3.25,4.,event.x))*smoothstep(.23,.53,event.y);
    flash=iFlare*smoothstep(.69,.94,event.y)*smoothstep(.025,.18,event.x)*
          (1.-smoothstep(.22,.67,event.x));
    for(int other=0;other<8;other++){
      vec4 candidate=iEvents[other];
      if(candidate.y>.69 && candidate.x<.67 &&
         (candidate.y>event.y || (candidate.y==event.y && other<eventIndex))) flash=0.;
    }
  }
  vec2 head=project(star,depth,iTravel);
  vec2 tail=project(star,depth+trailDepth,iTravel-exposure);
  // The lens resolves approaching heads before their exposure opens into a wake.
  float outer=smoothstep(.09,.64,length(head));
  float wake=mix(.52,.86+.31*iPhrase.x+.19*note,outer);
  float stretch=hasOption(3)?.08:hasOption(4)?2.:wake;
  vec2 axis=(head-tail)*stretch*(.78+1.6*iLook.y+note);
  if(hasOption(4)) axis=vec2(-axis.y,axis.x);
  axis/=1.+length(axis)*2.8;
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
  if(dynamicColors()){
    float generation=eventStar?floor(event.w*4096.):floor(journey);
    photosphere=elementColor(float(id)+457.*generation);
  }

  float size=(layer==0.?.00172:layer==1.?.00258:.00405)*mix(.74,1.38,brightness)*(1.+note+.65*iLook.w+(hasOption(3)?1.2:0.));
  size*=mix(1.30,.68,phase);
  float gain=(layer==0.?.39:layer==1.?.82:1.17)*mix(.53,1.17,brightness);
  gain*=fade*(.83+.38*note);
  if(layer>1.5&&!eventStar){
    // Sustained notes bring individual foreground stars in gradually.
    float threshold=mix(.14,.61,hash(seed+9u));
    gain*=mix(.52,1.,smoothstep(threshold,threshold+.14,.76*note+.24*iPhrase.x));
  }
  if(eventStar)gain+=flash*.32;
  appearance=vec4(size,gain,trailLength,layer>1.5?1.:0.);
  float aa=1.4/iResolution.y;
  float pad=2.95*max(size,aa);
  if(layer>1.5)pad=max(pad,size*max(5.8,3.6+flash*5.)+aa);
  vec2 corner=vec2(float(gl_VertexID/2),float(gl_VertexID%2));
  trailPosition=vec2(mix(-trailLength-pad,pad,corner.x),mix(-pad,pad,corner.y));
  vec2 position=head+forward*trailPosition.x+normal*trailPosition.y;
  screen=position/vec2(aspect,1.);
  gl_Position=vec4(screen,0.,1.);
}
`;

const starFragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
in vec2 trailPosition,screen;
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
  float size=appearance.x;
  float trailLength=appearance.z;
  float longitudinal=trailPosition.x;
  float crossTrail=abs(trailPosition.y);
  float along=clamp(1.+longitudinal/max(trailLength,.00001),0.,1.);
  float beyond=longitudinal-clamp(longitudinal,-trailLength,0.);
  float distance=length(vec2(crossTrail,beyond));
  float aa=1.4/iResolution.y;

  float width=size*mix(.18,.86,along);
  float core=1.-smoothstep(max(0.,width-aa),width+aa,distance);
  float glowScale=max(size,aa);
  float glow=1.-smoothstep(.19*glowScale,2.95*glowScale,distance);
  float envelope=smoothstep(0.,.45,along)*mix(.37,1.,along);
  float headDistance=length(trailPosition);
  float headGlint=1.-smoothstep(.05*glowScale,1.18*glowScale,headDistance);
  vec3 light=photosphere*((core+glow*.14)*envelope+headGlint*.26);

  // Soft tangential coma on the luminous heads near the lens perimeter.
  float offAxis=smoothstep(.18,.80,length(screen));
  vec2 tailOffset=trailPosition/glowScale+vec2(.64,0.);
  float coma=offAxis*exp(-dot(tailOffset*vec2(.95,.42),tailOffset))*
             (1.-smoothstep(1.95,2.92,headDistance/glowScale));
  light+=photosphere.bgr*coma*.38;
  light+=photosphere*glow*envelope*(.07+.12*along);
  // A narrow colour separation follows only a close star's wake.
  if(appearance.w>0.){
    float fringe=smoothstep(.08,.55,along)*(1.-smoothstep(.62,1.,along));
    float inner=1.-smoothstep(aa,2.*aa,abs(distance-width-size*.7));
    float outer=1.-smoothstep(aa,2.*aa,abs(distance-width-size*1.35));
    light+=fringe*.075*(inner*vec3(.20,.46,1.)+outer*vec3(1.,.26,.10));
    float resolved=smoothstep(5.*aa,14.*aa,trailLength);
    if(resolved>0. && along<.84){
      float extent=min(size*5.6,trailLength*.23);
      vec2 wake=vec2(longitudinal+trailLength*.47,crossTrail);
      float spikes=diffractionRay(wake,vec2(.60,.80),extent,size*.12,aa*.78)
                  +diffractionRay(wake,vec2(-.60,.80),extent*.78,size*.10,aa*.78);
      light+=photosphere*spikes*resolved*.82;
    }
    if(flash>0.){
      float flareRadius=size*(3.6+flash*5.);
      float flare=1.-smoothstep(0.,flareRadius,headDistance);
      light+=photosphere*flash*(flare*flare*.52+headGlint);
    }
  }
  outputColor=vec4((1.-exp(-light*appearance.y*1.64))*vignette(screen),0.);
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
        gl.shaderSource(shader, ShaderStudio.elementShader(source));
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
s.flare??=gl.getUniformLocation(program,'iFlare');
const lift=Math.max(0,Math.min(1,a.rhythm?.energyTrend??0));
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
s.flareExposure??=0;
s.flareExposure+=(lift-s.flareExposure)*(1-Math.exp(-dt/(lift>s.flareExposure?(a.presetParams?.warpFlareAttack??.19):(a.presetParams?.warpFlareRelease??.85))));
gl.uniform1f(s.flare,a.reducedMotion?0:(.19+.67*s.flareExposure)*(a.presetParams?.flareGain??1));
s.travelClock = (s.travelClock || 0) + Math.max(0, a.dt ?? 1/60)*(a.presetParams?.warpPace??1);
gl.uniform1f(travel, s.travelClock);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-warp-stars');
else renderScene();
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
