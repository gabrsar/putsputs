// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Veja o som: fixed frequency positions, physical band magnitudes, no decorative clock.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform sampler2D iAudio;
uniform float invitation;
out vec4 fragColor;
float heightAt(float x) {
  float bin = clamp((x-.10)/.80,0.,1.) * 255.;
  int left=int(floor(bin));
  return mix(texelFetch(iAudio,ivec2(left,0),0).r,
    texelFetch(iAudio,ivec2(min(left+1,255),0),0).r,fract(bin));
}
void main() {
  vec2 uv=gl_FragCoord.xy/iResolution.xy;
  float h=heightAt(uv.x);
  float y=.40+.34*h;
  float slope=(heightAt(uv.x+1./iResolution.x)-heightAt(uv.x-1./iResolution.x))*.17*iResolution.y;
  float d=abs(uv.y-y)*iResolution.y/sqrt(1.+slope*slope);
  float edge=smoothstep(.075,.12,uv.x)*(1.-smoothstep(.88,.925,uv.x));
  vec3 tint=mix(vec3(.13,.70,1.),vec3(.76,.39,1.),smoothstep(.15,.85,uv.x));
  float core=1.-smoothstep(.8,2.,d);
  float halo=exp(-d/8.)*.28+exp(-d/24.)*.055;
  float fill=step(uv.y,y)*smoothstep(.39,y+.001,uv.y)*h*.07;
  vec3 color=vec3(.006,.009,.020)+edge*(tint*(halo+fill)+mix(tint,vec3(.85,.94,1.),.65)*core);
  color+=edge*tint*exp(-d/16.)*invitation*.22;
  // Two oblique focal axes and wavelength-dependent displacement.
  vec3 scatter=vec3(0.);
  for(int i=-4;i<=4;i++){
    float u=float(i)*.004;
    float dy=uv.y-.40-.34*heightAt(uv.x+u);
    vec3 offset=vec3(.0022,0.,-.0026);
    scatter+=exp(-abs(dy+u*.64+offset)*280.)+.36*exp(-abs(dy-u*1.55-offset)*170.);
  }
  fragColor=vec4(color+edge*scatter*(.052+.095*h)*mix(tint,vec3(1.),.36),1.);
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
  const uniform = name => gl.getUniformLocation(program, name);
  s.surface = {canvas, gl, program, texture, time:uniform('iTime'), resolution:uniform('iResolution'), audio:uniform('iAudio'), invitation:uniform('invitation')};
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
const {canvas, gl, program, texture, time, resolution, audio} = s.surface;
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
const dt=Math.max(.001,Math.min(.1,a.analysisDt||a.dt||1/60));
for(let i=0;i<256;i++){
  const x=i/255;
  let power=0;
  for(const g of groups){
    const center=Math.log(Math.sqrt(g.low*g.high)/40)/Math.log(300);
    const width=Math.max(.019,Math.log(g.high/g.low)/Math.log(300)*.48);
    const distance=(x-center)/width;
    power+=g.magnitude*g.magnitude*Math.exp(-.5*distance*distance);
  }
  const target=Math.min(1,Math.pow(Math.sqrt(power)*7,.72));
  s.curve[i]+=(target-s.curve[i])*(1-Math.exp(-dt/(target>s.curve[i]?.018:.065)));
}
const fft = s.curve;
gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, fft.length, 1, 0, gl.RED, gl.FLOAT, fft);
gl.uniform1i(audio, 0); gl.uniform1f(time, a.time || 0);
// Invitation only: the line stays flat; its light breathes until audio starts.
const waiting=false;
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
gl.uniform1f(s.surface.invitation,(waiting && !reduced) ? .8+.6*Math.sin((a.analysisTime||a.time||0)*1.6) : 0);
gl.uniform3f(resolution, canvas.width, canvas.height, 1);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
