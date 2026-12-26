// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Veja o som: fixed frequency positions, physical band magnitudes, no decorative clock.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform sampler2D iAudio;
uniform float curvePeak;
out vec4 fragColor;
float heightAt(float x) {
  float bin = clamp((x-.10)/.80,0.,1.) * 255.;
  int left=int(floor(bin));
  return mix(texelFetch(iAudio,ivec2(left,0),0).r,
    texelFetch(iAudio,ivec2(min(left+1,255),0),0).r,fract(bin));
}
void main() {
  vec2 uv=gl_FragCoord.xy/iResolution.xy;
  vec3 background=vec3(.006,.009,.020);
  if(uv.x<=.075 || uv.x>=.925){
    fragColor=vec4(background,1.);
    return;
  }
  float h=heightAt(uv.x);
  float y=.40+.34*h;
  float slope=(heightAt(uv.x+1./iResolution.x)-heightAt(uv.x-1./iResolution.x))*.17*iResolution.y;
  float d=abs(uv.y-y)*iResolution.y*inversesqrt(1.+slope*slope);
  float edge=smoothstep(.075,.12,uv.x)*(1.-smoothstep(.88,.925,uv.x));
  vec3 tint=mix(vec3(.13,.70,1.),vec3(.76,.39,1.),smoothstep(.15,.85,uv.x));
  float core=1.-smoothstep(.8,2.,d);
  float halo=exp(-d/8.)*.28+exp(-d/24.)*.055;
  float fill=step(uv.y,y)*smoothstep(.39,y+.001,uv.y)*h*.07;
  vec3 color=background+edge*(tint*(halo+fill)+mix(tint,vec3(.85,.94,1.),.65)*core);
  // The curve stays within this interval at every horizontal scatter sample.
  // Beyond the margin even the broadest lobe sums to less than half an 8-bit step.
  if(uv.y>.34 && uv.y<.46+.34*curvePeak){
    vec3 scatter=vec3(0.);
    vec3 offset=vec3(.0022,0.,-.0026);
    for(int i=-4;i<=4;i++){
      float u=float(i)*.004;
      float dy=uv.y-.40-.34*heightAt(uv.x+u);
      scatter+=exp(-abs(dy+u*.64+offset)*280.)+.36*exp(-abs(dy-u*1.55-offset)*170.);
    }
    // Keep the bright core distinct when the chromatic lobes overlap.
    color+=edge*scatter*(.043+.077*h)*mix(tint,vec3(1.),.36);
  }
  fragColor=vec4(color,1.);
}`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false});
  if (!gl) throw Error('Veja o som requires WebGL 2.');
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`],
    [gl.FRAGMENT_SHADER, fragment]
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
  for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, 256, 1);
  const uniform = name => gl.getUniformLocation(program, name);
  s.surface = {canvas, gl, program, texture, resolution:uniform('iResolution'), audio:uniform('iAudio'), curvePeak:uniform('curvePeak')};
  const labels=document.createElement('div');
  labels.className='intro-frequencies';
  labels.setAttribute('data-i18n-ignore','');
  labels.style.cssText='position:absolute;inset:64% 10% auto;display:flex;justify-content:space-between;pointer-events:none;color:#a5afca;font:12px system-ui;letter-spacing:.12em;z-index:2;direction:ltr';
  const labelNodes=['Graves','Médios','Agudos'].map(source=>{const label=document.createElement('span');labels.append(label);return {label,source};});
  const translateLabels=()=>{
    const t=text=>window.PutsI18n?.t(text)??text;
    labels.setAttribute('aria-label',t('Graves à esquerda, médios no centro, agudos à direita. A altura acompanha a intensidade do som.'));
    for(const {label,source} of labelNodes){label.textContent=t(source);label.dir='auto';}
  };
  translateLabels();document.addEventListener('puts-language-change',translateLabels);
  document.getElementById('stage').append(labels);
  s.curve=new Float32Array(256);
  s.dispose = () => {
    document.removeEventListener('puts-language-change',translateLabels);
    labels.remove();
    gl.deleteTexture(texture); gl.deleteProgram(program); canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, texture, resolution, audio, curvePeak} = s.surface;
const nativeWidth=Math.max(1,Math.round(p.width*(a.shaderScale??1)));
if(canvas.width!==nativeWidth)canvas.width=nativeWidth;
const nativeHeight=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.height!==nativeHeight)canvas.height=nativeHeight;
gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(program);
gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
// Reuse the shared analysis. Fixed gain preserves soft/loud differences.
// Gaussian spreading makes adjacent FFT bands one readable luminous curve.
const groups=Object.values(a.groups||{}).filter(g=>g.enabled && g.magnitude>0);
// Silent invitation needs no AudioContext or autoplay permission. The familiar
// melody illustrates pitch and note envelopes; live audio takes over on click.
if(document.documentElement.dataset.intro==='welcome'){
  const melody=[60,60,67,67,69,69,67,67,65,65,64,64,62,62,60,60];
  const beat=(a.analysisTime||a.time||0)/.625;
  const midi=melody[Math.floor(beat)%melody.length];
  const hz=440*Math.pow(2,(midi-69)/12);
  groups.length=0;
  groups.push({low:hz*.97,high:hz*1.03,magnitude:.12*Math.exp(-(beat%1)*3)});
}
const logRange=Math.log(300);
const bands=groups.map(g=>({
  center:Math.log(Math.sqrt(g.low*g.high)/40)/logRange,
  width:Math.max(.019,Math.log(g.high/g.low)/logRange*.48),
  power:g.magnitude*g.magnitude
}));
const dt=Math.max(.001,Math.min(.1,a.analysisDt||a.dt||1/60));
const attack=1-Math.exp(-dt/(a.presetParams?.riseTime??.018));
const release=1-Math.exp(-dt/(a.presetParams?.fallTime??.065));
const curveLift=(a.presetParams?.curveLift??7);
let peak=0;
for(let i=0;i<256;i++){
  const x=i/255;
  let power=0;
  for(const band of bands){
    const distance=(x-band.center)/band.width;
    power+=band.power*Math.exp(-(a.presetParams?.bandProfile??.5)*distance*distance);
  }
  const target=Math.min(1,Math.pow(Math.sqrt(power)*curveLift,.72));
  s.curve[i]+=(target-s.curve[i])*(target>s.curve[i]?attack:release);
  peak=Math.max(peak,s.curve[i]);
}
const fft = s.curve;
gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fft.length, 1, gl.RED, gl.FLOAT, fft);
gl.uniform1i(audio, 0);
gl.uniform1f(curvePeak, peak);
gl.uniform3f(resolution, canvas.width, canvas.height, 1);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
