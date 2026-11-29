// @putsputs-direct-webgl
// @putsputs-blendable
// Original cosmic landscape: emission gas, occulting dust, layered stars and spectral ionization.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution,iBands,iAttack;
uniform float iTime,iMotion;
uniform vec4 iPhrase,iJourney,iEvents[8],iSpectrum[3];
out vec4 outputColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 id=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(id),hash(id+vec2(1.,0.)),f.x),mix(hash(id+vec2(0.,1.)),hash(id+1.),f.x),f.y);}
float gas(vec2 p){return noise(p)*.58+noise(p*2.13+7.7)*.29+noise(p*4.67+19.3)*.13;}
float band(int n){return iSpectrum[n/4][n%4];}
vec3 stellarTint(float h){return mix(mix(vec3(.40,.62,1.),vec3(.91,.94,1.),smoothstep(.0,.75,h)),vec3(1.,.64,.31),smoothstep(.88,1.,h));}
vec3 stars(vec2 p,float scale,float threshold,float seed){
 vec2 grid=p*scale,id=floor(grid),cell=fract(grid);
 float h=hash(id+seed),h2=hash(id+seed+49.);
 vec2 center=vec2(hash(id+seed+11.),hash(id+seed+21.))*.64+.18;
 float d=length(cell-center)/scale;
 float size=mix(.00048,.0016,pow(h2,8.));
 float aa=.8/iResolution.y;
 float core=exp(-pow(d/(size+aa),2.));
 float halo=exp(-d/(size*3.7+aa))*.075;
 int region=int(floor(h2*11.999));
 float music=.70+band(region)*.35;
 float shimmer=.9+.10*sin(iTime*(.19+h*.11)+h2*21.);
 return stellarTint(h2)*(core+halo)*step(threshold,h)*shimmer*music;
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 // An unrolled camera traverses the sky slowly. Different depths parallax;
 // neither beats nor stereo roll, zoom or shake the observer.
 vec2 drift=vec2(iTime*.0008,.025*sin(iTime*.006));
 vec2 sky=uv+drift;
 vec3 background=vec3(.0017,.0026,.008);
 float arm=sky.y-sky.x*.27-.16*sin(sky.x*.72+iJourney.x*.035);
 float galactic=exp(-pow(arm/.49,2.));
 background+=vec3(.012,.017,.033)*galactic*(.35+gas(sky*2.2));
 background+=stars(sky,119.,.992,27.)*.62;
 background+=stars(sky+vec2(.031,-.013),73.,.985,83.)*.85;
 // Gas emission and optical depth are integrated in separate sheets. Dark
 // dust lanes really occult distant stars instead of becoming colored grain.
 vec3 nebula=vec3(0.);float transmission=1.;
 for(int layer=0;layer<9;layer++){
  float k=float(layer),depth=1.+k*.26;
  vec2 q=uv*depth+drift*(.32+k*.20)+vec2(k*11.71,k*7.39);
  float broad=gas(q*1.18+vec2(iTime*.0012,-iTime*.0004));
  float detail=gas(q*3.1+vec2(19.3,7.1));
  float strand=abs(detail-.49-.045*sin(q.x*1.9));
  float filament=exp(-strand*52.);
  float lane=uv.y-uv.x*.27-.17*sin(uv.x*.73+k*.24+iJourney.x*.035);
  float envelope=exp(-pow((lane+.14*sin(k*1.7))/.65,2.));
  float empty=1.-smoothstep(.61,.83,noise(q*.67+31.));
  float density=smoothstep(.28,.64,broad)*envelope*(.28+empty*.72);
  float coldDust=smoothstep(.48,.76,gas(q*1.83+71.))*density;
  int region=int(mod(k*1.73+floor(q.x*.4+12.),12.));
  float note=band(region);
  vec4 e=iEvents[layer%8];
  float age=e.x;
  float ion=e.y*exp(-age*.85)*pow(.5+.5*cos(q.x*1.8+q.y*.7-age*1.3+e.w*5.),14.);
  // Hydrogen red, oxygen teal and blue reflection nebulae occupy different gas.
  vec3 hydrogen=vec3(.52,.035,.14),oxygen=vec3(.022,.38,.31),reflection=vec3(.105,.21,.50);
  float chemistry=.5+.5*sin(q.x*.54+q.y*.41+k*.79);
  vec3 tint=mix(hydrogen,reflection,smoothstep(.15,.75,chemistry));
  tint=mix(tint,oxygen,smoothstep(.57,.82,detail)*.65);
  float emission=density*(.052+note*.070)+filament*density*(.055+ion*.22);
  nebula+=transmission*tint*emission;
  transmission*=exp(-density*.14-coldDust*.25);
 }
 vec3 light=nebula*2.3+background*transmission;
 // A few nearer stars sit in front of the dust, with a restrained diffraction
 // signature. Their individuality, not a shared impact shape, carries attacks.
 for(int j=0;j<6;j++){
  float id=float(j),h=hash(vec2(id,17.));
  vec2 pos=vec2((hash(vec2(id,39.))-.5)*2.6,(hash(vec2(id,47.))-.5)*1.55);
  vec2 q=uv-pos+drift*(1.1+h*.6);
  float size=.0018+h*.0024,d=length(q),aa=1./iResolution.y;
  float core=exp(-pow(d/(size+aa),2.));
  float glow=exp(-d/(size*5.))* .10;
  float spike=(exp(-abs(q.x)/(size*.35+aa))*exp(-abs(q.y)/(size*13.))+exp(-abs(q.y)/(size*.35+aa))*exp(-abs(q.x)/(size*13.)))*.045;
  float note=band(j*2),flare=iAttack[j%3]*smoothstep(.4,.95,h);
  light+=stellarTint(hash(vec2(id,93.)))*(core+glow+spike)*(.60+note*.45+flare*.22);
 }
 light+=stars(uv*1.10+drift*1.8,38.,.976,149.)*.65;
 light*=1.-.16*smoothstep(.85,2.4,length(uv));
 color=vec4(pow(1.-exp(-light*1.75),vec3(.94)),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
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
const scale = Math.min(a.drawFinishedShader ? .8 : .55, a.renderScale ?? .65);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const audio=window.avsShaderUniforms(a,s,s.surface);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface, width, height);
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
