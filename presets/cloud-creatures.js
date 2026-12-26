// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Sunlit cumulus banks: independent wind layers, optical thickness and silver linings.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec2 iCloudTuning;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iSpectrum[3];
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
float square(float x){return x*x;}

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 vec2 a=f*f*f*(f*(6.*f-15.)+10.);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),a.x),a.y);
}
vec2 cloudField(vec2 p,bool fineDetail){
 const mat2 octave=mat2(1.64,1.16,-1.16,1.64);
 const float amplitude=.54;
 const float falloff=.49;
 float macro=noise(p)*amplitude;
 p=octave*p;
 macro+=noise(p)*(amplitude*falloff);
 p=octave*p;
 float density=macro+noise(p)*(amplitude*falloff*falloff);
 // Keep the average density when the smallest octave is omitted.
 density+=(fineDetail?noise(octave*p):.5)*(amplitude*falloff*falloff*falloff);
 return vec2(density,macro/.8046);
}
uniform vec3 iDrift;
uniform float iSunset;

void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=pixel/iResolution.xy;float era=iJourney.x;
 float aspect=iResolution.x/iResolution.y;
 float evening=(.5+.5*sin(era*.19-.8))*.32;
 vec3 horizon=mix(vec3(.65,.77,.87),vec3(.68,.64,.72),evening);
 vec3 zenith=mix(vec3(.095,.29,.53),vec3(.17,.23,.43),evening);
 horizon=mix(horizon,vec3(.83,.24,.072),iSunset);
 zenith=mix(zenith,vec3(.075,.039,.145),iSunset);
 vec3 sky=mix(horizon,zenith,smoothstep(.02,.98,uv.y));
 vec2 sunPosition=vec2(.75+.018*sin(era*.19),mix(.80,.29,iSunset));
 float sunGlow=exp(-dot(uv-sunPosition,uv-sunPosition)*3.9);
 sky+=mix(vec3(.12,.09,.045),vec3(.27,.059,.008),iSunset)*sunGlow;
 float sunRadius=length((uv-sunPosition)*vec2(aspect,1.));
 sky+=vec3(.76,.27,.044)*iSunset*(1.-smoothstep(.046,.049,sunRadius));
 // High ice fibers sit beyond the cumulus banks. Two samples replace the
 // former full FBM pass: fine structure without another cloudy veil.
 vec2 ice=vec2(uv.x*8.-iMotion*.017,uv.y*19.+era*.031);
 float fibers=noise(ice)*.68+(iQuality>=2?noise(ice*2.1+17.):.5)*.32;
 float cirrus=square(square(fibers));
 sky+=vec3(.11,.10,.105)*cirrus*smoothstep(.43,.92,uv.y)*(.4+spectral(9.)*.4);
 vec3 lightDirection=normalize(vec3(.52,.64,.72));
 // Composite independently lit wind layers from far to near.
 for(int layer=0;layer<3;layer++){
  if(layer>=1+iQuality)break;
  float k=float(layer),scale=5.2-k*1.20;
  vec2 p=vec2(uv.x*aspect,uv.y*(1.12+k*.16))*scale;
  p+=vec2(-iDrift[layer]+iPhrase.z*(.045+k*.028),k*43.+iTime*(.007+k*.003));
  vec2 field=cloudField(p,iQuality>=3||layer>0);
  float density=field.x;
  float edgeAA=max(.007,fwidth(density)*.75);
  // Calculate screen derivatives before skipping transparent pixels.
  vec2 slope=vec2(dFdx(field.y)*iResolution.y/scale,
                  dFdy(field.y)*iResolution.y/((1.12+k*.16)*scale));
  float body=smoothstep(.405-edgeAA,.690+edgeAA,density);
  if(body<=0.)continue;
  float note=spectral(k*4.+1.);
  float center=.69-k*.145;
  float rolling=.035*sin(uv.x*3.2+iTime*.025+k*2.3);
  float envelope=exp(-square((uv.y-center-rolling)/(.16+k*.035+note*.012)));
  float coverage=1.-exp(-body*envelope*(2.1+k*.8)*iCloudTuning.x);
  vec3 normal=normalize(vec3(-slope*.55,1.));
  float diffuse=max(0.,dot(normal,lightDirection));
  float shade=exp(-body*(1.15+k*.16));
  float upperLight=smoothstep(center-.12,center+.19,uv.y);
  float silver=iCloudTuning.y*4.*body*(1.-body)*(.30+.70*diffuse);
  vec3 ambient=mix(vec3(.36,.46,.59),vec3(.42,.48,.59),shade);
  vec3 warm=vec3(1.,.91,.76)*(diffuse*.39+shade*.25+upperLight*.13);
  vec3 cloud=ambient*(.70+.18*shade)+warm;
  // Backscatter is strongest on the sunward shoulders and thin edges, not
  // across the whole cloud. Dense centers remain blue-gray and opaque.
  float sunward=exp(-square((uv.x-sunPosition.x)/(.72+k*.10)));
  cloud+=vec3(.22,.18,.105)*silver*sunward*(.48+note*.12);
  cloud=mix(cloud,cloud*vec3(.98,.91,.99),evening*.35);
  vec3 sunsetCloud=mix(vec3(.067,.038,.115),vec3(.69,.14,.044),silver*sunward);
  cloud=mix(cloud,sunsetCloud,iSunset);
  // Sustained musical regions gently raise the local light; attacks do not
  // flash the sky, form circles, or alter the camera.
  float lobe=square(.5+.5*cos(p.x*.63+p.y*.21+era*.15));
  float illuminated=lobe*lobe*lobe;
  cloud+=vec3(.035,.045,.055)*illuminated*note*silver;
  sky=mix(sky,cloud,clamp(coverage,0.,.94));
 }
 // Clear, hazy horizon gives the nearest banks room to breathe.
 sky=mix(sky,horizon,exp(-uv.y*14.)*.18);
 color=vec4(clamp(sky,0.,1.),1.);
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
  const drift=gl.getUniformLocation(program,'iDrift');
  const quality=gl.getUniformLocation(program,'iQuality');
  s.surface = {canvas, gl, program, resolution, time, bands:null, drift, quality, sunset:gl.getUniformLocation(program,'iSunset'),offsets:[0,0,0], wind:[0,0,0]};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, drift, quality, offsets, wind} = s.surface;
const scale=a.shaderScale??1;
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
s.cloudTuningUniform??=gl.getUniformLocation(program,'iCloudTuning');
gl.uniform2f(s.cloudTuningUniform,(a.presetParams?.cloudCoverage??1),(a.presetParams?.silverLining??1));
gl.uniform1i(quality,a.shaderTier??3);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
s.sunsetMode??=new URLSearchParams(location.search).get('cloud-light')==='sunset';
if(a.keyboard?.pressed('KeyN'))s.sunsetMode=!s.sunsetMode;
s.sunsetMix??=s.sunsetMode?1:0;
const visualDt=Math.min(.06,Math.max(0,a.dt??1/60));
const analysisDt=Math.min(.06,Math.max(0,a.analysisDt??visualDt));
s.sunsetMix+=((s.sunsetMode?1:0)-s.sunsetMix)*(1-Math.exp(-analysisDt*1.4));
gl.uniform1f(s.surface.sunset,s.sunsetMix);
const {body}=window.avsShaderUniforms(a,s,s.surface);
const rise=1-Math.exp(-analysisDt/(a.presetParams?.cloudWindAttack??.85));
const fall=1-Math.exp(-analysisDt/(a.presetParams?.cloudWindRelease??1.6));
for(let i=0;i<3;i++){
 wind[i]+=(body[i]-wind[i])*(body[i]>wind[i]?rise:fall);
 offsets[i]+=visualDt*(a.presetParams?.windPace??1)*(.024+i*.014+wind[i]*.065+.006*Math.sin((a.time??0)*.12+i*1.7));
}
gl.uniform3fv(drift,offsets);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'cloud-creatures');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
