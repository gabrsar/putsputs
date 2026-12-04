// @putsputs-direct-webgl
// @putsputs-blendable
// Original cinematic warp starfield. No third-party artwork or source assets.
const farStars = 680, middleStars = 340, nearStars = 115;

const flight = `
vec2 heading(float t){
  return vec2(.12*sin(t*.42),.084*sin(t*.53+.48));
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
  float haze=exp(-radial*1.05);
  vec3 light=vec3(.002,.003,.008)+vec3(.012,.023,.052)*haze;
  outputColor=vec4(light*(.9+.15*iEnergy),1.);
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
uniform vec3 iResolution,iBands,iAttack;
uniform float iTravel;
uniform vec4 iPhrase,iSpectrum[3];
flat out vec2 head,axis;
flat out vec3 photosphere;
flat out vec4 appearance,optics;
${flight}
${stellarSpectrum}
float hash(uint n){
  n=(n^(n>>16u))*0x7feb352du;
  n=(n^(n>>15u))*0x846ca68bu;
  return float((n^(n>>16u))>>8u)/16777216.;
}
// Integral of the launch ramp. The head and the wake use the same flight history.
float travelDistance(float time){
  float elapsed=max(0.,time-.16);
  float ramp=clamp(elapsed/1.28,0.,1.);
  return .083*time+.917*(1.28*ramp*ramp*ramp*(1.-.5*ramp)+max(0.,elapsed-1.28));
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
  // The distant field stays fine. Foreground stars cross the same axis more rapidly.
  float layer=id<${farStars}?0.:id<${farStars + middleStars}?1.:2.;
  vec4 range=layer==0.?vec4(3.3,6.1,.15,.082):
             layer==1.?vec4(.82,5.3,.71,.65):vec4(.24,4.1,1.03,.91);
  float angle=hash(seed+1u)*6.2831853;
  float radius=(.034+2.06*pow(hash(seed+2u),.62))*(range.x+range.y)*.66;
  float aspect=iResolution.x/iResolution.y;
  vec2 star=vec2(cos(angle)*max(1.,aspect*.73),sin(angle))*radius;
  float speed=range.z*mix(.86,1.15,hash(seed+3u));
  float travelled=travelDistance(iTravel);
  float phase=fract(hash(seed+4u)-travelled*speed);
  float depth=range.x+range.y*phase;
  float fade=smoothstep(0.,.038,phase)*(1.-smoothstep(.89,1.,phase));
  int frequency=id%12;
  float note=iSpectrum[frequency/4][frequency%4];
  float exposure=range.w*(.97+.22*iBands.x+.13*iPhrase.x);
  float previous=travelDistance(iTravel-exposure);
  head=project(star,depth,iTravel);
  vec2 tail=project(star,depth+range.y*speed*(travelled-previous),iTravel-exposure);
  axis=head-tail;
  float trailLength=length(axis);
  vec2 forward=trailLength>.00001?axis/trailLength:vec2(1.,0.);
  vec2 normal=vec2(-forward.y,forward.x);

  // Temperature, luminosity and line strength are attached to the star for its whole life.
  float kelvin=mix(2700.,17000.,pow(hash(seed+5u),1.86));
  float brightness=pow(hash(seed+6u),1.35);
  float lineStrength=mix(.47,1.,hash(seed+7u));
  vec3 samples=vec3(radiance(615.,kelvin),radiance(550.,kelvin),radiance(455.,kelvin));
  // White-balance the three broad channels at 6500 K.
  samples/=vec3(0.01608312,0.01819665,0.02006067);
  photosphere=samples/max(samples.r,max(samples.g,samples.b));

  float size=(layer==0.?.00172:layer==1.?.00258:.00405)*mix(.74,1.38,brightness);
  size*=mix(1.30,.68,phase);
  float gain=(layer==0.?.39:layer==1.?.82:1.17)*mix(.53,1.17,brightness);
  gain*=fade*(.94+.23*note);
  float opticalWeight=layer>1.5?1.:.32*smoothstep(.68,.98,brightness)*step(.5,layer);
  float separation=opticalWeight>0.?min(trailLength*.065,size*mix(3.7,5.1,brightness)):0.;
  float grooveSpacing=mix(935.,1080.,hash(seed+8u));
  float orderGain=opticalWeight*mix(.28,.43,brightness)*(.91+.20*iAttack.z);
  appearance=vec4(size,gain,trailLength,kelvin);
  optics=vec4(separation,grooveSpacing,lineStrength,orderGain);

  // Fit the geometry to the wake and its two symmetric first orders.
  float pad=max(size*3.6,separation*1.21)+4./iResolution.y;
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
flat in vec4 appearance,optics;
out vec4 outputColor;
${stellarSpectrum}
float absorption(float wavelength,float center,float width,float footprint){
  float sigma=max(width,footprint*.42);
  float offset=(wavelength-center)/sigma;
  return exp(-.5*offset*offset)*width/sigma;
}
vec3 wavelengthColor(float wavelength){
  // Display approximation to the visible spectrum, in wavelength order.
  if(wavelength<445.)return mix(vec3(.29,.012,.55),vec3(.075,.10,1.),smoothstep(390.,445.,wavelength));
  if(wavelength<504.)return mix(vec3(.075,.10,1.),vec3(.015,.94,.72),smoothstep(445.,504.,wavelength));
  if(wavelength<550.)return mix(vec3(.015,.94,.72),vec3(.38,1.,.026),smoothstep(504.,550.,wavelength));
  if(wavelength<596.)return mix(vec3(.38,1.,.026),vec3(1.,.42,.018),smoothstep(550.,596.,wavelength));
  return mix(vec3(1.,.42,.018),vec3(1.,.012,.020),smoothstep(596.,666.,wavelength));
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

  // The undeviated core keeps its stellar tint. Both first orders resolve
  // wavelength across the trail: blue-violet inside, red outside.
  float fan=optics.x*mix(1.,.24,smoothstep(.09,1.,along));
  if(fan>aa*.80 && along>0. && along<1.){
    float ray=crossTrail/fan;
    // Invert x = fan*tan(asin(wavelength/gratingSpacing)).
    float angleScale=inversesqrt(1.+ray*ray);
    float wavelength=optics.y*ray*angleScale;
    float footprint=optics.y*angleScale*angleScale*angleScale*aa/fan;
    float visible=smoothstep(379.-footprint,414.,wavelength)*
                  (1.-smoothstep(674.,710.+footprint,wavelength));
    if(visible>0. && wavelength>350.){
      float kelvin=appearance.w;
      float hydrogen=smoothstep(5200.,8500.,kelvin)*(1.-smoothstep(12500.,18500.,kelvin));
      float cool=1.-smoothstep(3600.,6500.,kelvin);
      float balmer=absorption(wavelength,486.1,4.2,footprint)
                  +absorption(wavelength,656.3,4.8,footprint)*.74;
      float metal=absorption(wavelength,517.,4.0,footprint)
                 +absorption(wavelength,589.3,5.1,footprint)*.90;
      float transmission=1.-optics.z*min(.70,.47*hydrogen*balmer+.51*cool*metal);
      float stellarLight=radiance(wavelength,kelvin)/
                         max(radiance(422.,kelvin),radiance(675.,kelvin));
      float fadeOrder=smoothstep(.06,.38,along)*(1.-smoothstep(.72,.99,along));
      float intensity=visible*fadeOrder*optics.w;
      light+=wavelengthColor(wavelength)*transmission*stellarLight*intensity;
    }
  }
  outputColor=vec4(1.-exp(-light*appearance.y*1.64),0.);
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
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, farStars + middleStars + nearStars);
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
const scale = Math.min(a.drawFinishedShader ? 1 : .65, a.renderScale ?? .65);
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
if (a.drawFinishedShader) a.drawFinishedShader(s.surface, width, height);
else renderScene();
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
