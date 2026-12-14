// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Diffraction holograms: one lead rosette, quiet conjugate orders, slow symmetry mutation.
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

vec3 spectrum(float phase){return .54+.46*cos(vec3(0.,2.12,4.28)+phase);}

void mainImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 float era=iJourney.x,clock=iTime*.84;
 float aa=1.25/iResolution.y;
 vec3 c=vec3(.003,.005,.013);
 // A main hologram owns the composition. Rear orders remain small and quiet.
 for(int head=0;head<3;head++){
  float k=float(head);
  vec2 center=head==0?vec2(0.):vec2(head==1?-.83:.83,.12*sin(era*.37+k));
  float scale=head==0?1.:.55;
  vec2 q=(p-center)/scale;
  float theta=atan(q.y,q.x), sector=(theta+3.14159265)*1.90985932;
  float noteHere=mix(spectral(mod(floor(sector),12.)),spectral(mod(floor(sector)+1.,12.)),fract(sector));
  float kick=smoothstep(.025,.58,iBands.x*.78+iAttack.x*.75);
  float r=length(q)/(1.+kick*.24+noteHere*.24);
  // Outside the aperture even the widest skirt is below one 8-bit step.
  if(r>1.18)continue;
  float angle=theta-clock*(.20+k*.045)+k*1.7;
  float morph=.5+.5*sin(clock*.39+k*.67);
  float breathing=.5+.5*sin(clock*.54+k*.9+sin(era*.081+k)*.8);
  // Integral angular symmetries blend continuously, avoiding a seam at atan.
  float petals=mix(cos(angle*5.),cos(angle*8.+sin(era*.21)*.4),morph);
  float target=.60+petals*(.12+breathing*.09+noteHere*.27);
  float silhouette=abs(r-target);
  float skirt=exp(-silhouette*90.);
  vec3 tint=spectrum(.6+k*1.7+clock*.24+noteHere*1.5);
  float protagonist=head==0?.95:.16;
  c+=tint*skirt*protagonist*(.36+iBands.y*.72+kick*.86+noteHere*.65);
  if(r<1.02&&r>.08)for(int order=0;order<2;order++){
  if(order>0&&iQuality==0)break;
   float j=float(order),note=spectral(k*3.+j*2.);
   float spin=angle+j*.41+sin(r*3.-era*.16)*.045;
   float angular=mix(sin(spin*6.+j),sin(spin*9.-j*.6),morph);
   float radial=sin(r*(15.+j*7.)+petals*.8-clock*(1.15+j*.44));
   float d=length(vec2(angular*r/8.,radial/(15.+j*7.)));
   float point=1.-smoothstep(.0032,.0048+aa/scale,d);
   float halo=exp(-d*135.);
   // Open lobes breathe independently; half the field stays dark for legibility.
   float lobe=pow(.5+.5*cos(spin*3.-era*.27+j),5.);
   float opening=smoothstep(.08,.20,r)*(1.-smoothstep(.77,1.02,r));
   float aperture=.18+.82*lobe;
   float detailWeight=(head==0?2.45:.24)/(1.+j*.8);
   c+=spectrum(k*1.7+j*.8+clock*.24)*(point+halo*.08)*opening*aperture*detailWeight*(.36+note*.8+noteHere*1.4);
  }
  // A transient writes one thin arc of the actual rosette, never a full ring.
  float ribbon=pow(.5+.5*cos(angle*2.-era*.34+k),18.);
  float accent=(iAttack[head]+kick*.3)*ribbon*exp(-silhouette*140.);
  c+=tint*accent*(head==0?.72:.12);
  // An almost invisible conjugate order hints at depth and changes slowly.
  float ghostShape=.38+.08*mix(cos(angle*7.),cos(angle*4.),breathing);
  float ghost=exp(-abs(r-ghostShape)*105.);
  c+=spectrum(k*1.7+1.1)*ghost*(head==0?.065:.008)*(.35+spectral(8.+k)*.4);
 }
 c*=1.-.22*smoothstep(.75,1.8,length(p));
 color=vec4(1.-exp(-c*1.20),1.);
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
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  s.surface = {canvas, gl, program, resolution, time, bands, timer, queries: [], gpuSamples: []};
  s.dispose = () => {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, bands, timer, queries, gpuSamples} = s.surface;
if (timer && gl.getParameter(timer.GPU_DISJOINT_EXT)) {
  for (const query of queries) gl.deleteQuery(query);
  queries.length = gpuSamples.length = 0;
  s.gpuFrameMs = undefined;
}
while (queries.length && gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE)) {
  const query = queries.shift();
  gpuSamples.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
  gl.deleteQuery(query);
  if (gpuSamples.length > 120) gpuSamples.shift();
  s.gpuFrameMs = gpuSamples.reduce((sum, ms) => sum + ms, 0) / gpuSamples.length;
}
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
window.avsShaderUniforms(a,s,s.surface);
const query = timer && queries.length < 8 ? gl.createQuery() : null;
if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-laser');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (query) {
  gl.endQuery(timer.TIME_ELAPSED_EXT);
  queries.push(query);
}
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
