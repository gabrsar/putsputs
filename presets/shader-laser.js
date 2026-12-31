// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Diffraction holograms: one lead rosette, quiet conjugate orders, slow symmetry mutation.
const fragment = `#version 300 es
precision highp float;
// @element-color 202
uniform int iQuality;
uniform vec4 iLaserTuning;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform bool iLensHDR;
uniform vec3 iResolution;
uniform float iTime;
uniform vec3 iBands;
uniform vec3 iAttack;
uniform vec4 iPhrase; // energy, spectral center, stereo pan, trend
uniform float iMotion;
uniform vec4 iRhythm; // estimated BPM, confidence, tempo trend, mean energy
uniform vec4 iEvents[8]; // age, strength, region, spatial seed
uniform vec4 iSpectrum[3];
uniform vec4 iGhosts[8]; // age, rotation, expansion, strength
uniform vec4 iJourney; // accumulated musical evolution, activity, elapsed, energy
float spectral(int i){return iSpectrum[i/4][i%4];}

float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 spectrum(float phase){return .54+.46*cos(vec3(0.,2.12,4.28)+phase);}

void mainImage(out vec4 color,in vec2 pixel){
 vec2 p=(2.*pixel-iResolution.xy)/iResolution.y;
 float era=iJourney.x,clock=iTime*.72;
 float aa=1.25/iResolution.y;
 float kick=smoothstep(.04,.72,iBands.x*.92+iAttack.x*.18);
 float expansion=1.+kick*.12;
 // Every spectral note is at most one. Reject points outside the largest aperture.
 float maxRadius=1.18*(expansion+.20);
 float maxRadiusSquared=maxRadius*maxRadius;
 float petalPhase=sin(era*iLaserTuning.z)*.4;
 float channelSplit=.047*iPhrase.z;
 vec3 c=vec3(.003,.005,.013);
 float radius=length(p),theta=atan(p.y,p.x+1e-7);
 if(hasOption(3)){
  vec2 cell=p*45.,id=floor(cell);
  vec2 offset=fract(cell)-vec2(grain(id+1.),grain(id+7.));
  float stars=step(.984,grain(id))*exp(-dot(offset,offset)*105.);
  c+=vec3(.38,.58,.87)*stars*.33;
 }
 if(hasOption(5)){
  for(int i=0;i<8;i++){
   vec4 ghost=iGhosts[i];
   if(ghost.w<=0.)continue;
   float angle=theta-ghost.y+ghost.x*(radius-.4)*.92;
   float contour=abs(radius/ghost.z-(.51+.19*cos(angle*5.)));
   c+=spectrum(1.2+ghost.x*2.1)*exp(-contour/(.014+.023*ghost.x))*ghost.w*.17;
  }
 }
 // A main hologram owns the composition. Rear orders remain small and quiet.
 for(int head=0;head<3;head++){
  float k=float(head);
  vec2 center=head==0?vec2(0.):vec2(head==1?-.83:.83,.12*sin(era*.37+k));
  if(head!=0)center.x+=.085*iPhrase.z;
  float scale=head==0?1.:.55;
  vec2 q=(p-center)/scale;
  float radiusSquared=dot(q,q);
  if(radiusSquared>maxRadiusSquared)continue;
  float theta=atan(q.y,q.x+1e-7), sector=max(0.,theta+3.14159265)*1.90985932;
  int sectorIndex=int(floor(sector));
  float noteHere=mix(spectral(sectorIndex%12),spectral((sectorIndex+1)%12),fract(sector));
  float r=sqrt(radiusSquared)/(expansion+noteHere*.20);
  if(r>1.18)continue;
  float angle=theta-clock*(.20+k*.045)+k*1.7;
  float morph=.5+.5*sin(clock*.39+k*.67);
  float breathing=.5+.5*sin(clock*.54+k*.9+sin(era*.081+k)*.8);
  // Integral angular symmetries blend continuously, avoiding a seam at atan.
  float petals=mix(cos(angle*5.),cos(angle*8.+petalPhase),morph);
  // The bright outer family crossfades with its adjacent order during a phrase.
  float wander=smoothstep(.35,.82,breathing)*(.15+.28*iPhrase.x);
  petals=mix(petals,cos(angle*7.-petalPhase),wander);
  if(hasOption(2))petals=cos((theta+k*1.7)*6.);
  float target=.51+.17*iLook.y+petals*(.12+breathing*.09+noteHere*.22);
  float silhouette=abs(r-target);
  float skirt=exp(-silhouette*(90.-19.*wander));
  vec3 tint=elementColor(k,spectrum(.6+k*1.7+clock*.24+noteHere*1.5));
  float protagonist=head==0?.95:.16;
  c+=iLaserTuning.x*tint*skirt*protagonist*(.52+iLook.w*.85+iBands.y*.62+kick*.39+noteHere*.56);
  // A narrow diffracted edge catches the upper register on the main rosette.
  if(head==0){
   float split=abs(r-target-.014-.009*iBands.z);
   float fringe=1.-smoothstep(.001,.0025+aa,split);
   c+=tint.gbr*fringe*(.055+.34*iAttack.z)*(.32+.68*abs(petals));
  }
  if(r<1.02&&r>.08){
   float spinBase=angle+sin(r*3.-era*.16)*.045;
   float opening=smoothstep(.08,.20,r)*(1.-smoothstep(.77,1.02,r));
   int orderCount=iQuality==0?1:2;
   for(int order=0;order<orderCount;order++){
    float j=float(order),note=spectral(head*3+order*2);
    // Opposite diffraction orders separate with the stereo image.
    float spin=spinBase+j*.41+(2.*j-1.)*channelSplit*opening;
    float angular=mix(sin(spin*6.+j),sin(spin*9.-j*.6),morph);
    float frequency=15.+j*7.;
    float radial=sin(r*frequency+petals*.8-clock*(1.15+j*.44));
    float d=length(vec2(angular*r/8.,radial/frequency));
    float point=1.-smoothstep(.0032,.0048+aa/scale,d);
    float halo=exp(-d*iLaserTuning.w);
    // Open lobes breathe independently; half the field stays dark for legibility.
    float lobe=.5+.5*cos(spin*3.-era*.27+j);
    float lobeSquared=lobe*lobe;
    float aperture=.18+.82*lobeSquared*lobeSquared*lobe;
    float detailWeight=(head==0?2.20:.24)/(1.+j*.8);
    // The higher order answers a treble strike only inside the aperture.
    float diffraction=1.+(head==0?j*.62*iAttack.z:0.);
    c+=elementColor(3.+k*2.+j,spectrum(k*1.7+j*.8+clock*.24))*(point+halo*.08)*iLaserTuning.y*opening*aperture*detailWeight*diffraction*(.40+note*.70+noteHere*1.10);
   }
  }
  // A transient writes one thin arc of the actual rosette, never a full ring.
  if(silhouette<.055){
   float ribbon=.5+.5*cos(angle*2.-era*.34+k);
   float ribbon2=ribbon*ribbon, ribbon4=ribbon2*ribbon2;
   float ribbon8=ribbon4*ribbon4, ribbon16=ribbon8*ribbon8;
   float accent=(iAttack[head]*.60+kick*.16)*ribbon16*ribbon2*exp(-silhouette*140.);
   float fringe=exp(-abs(silhouette-.009)*310.);
   c+=tint.brg*fringe*(.028+.11*accent);
   c+=tint*accent*(head==0?.72:.12);
  }
  // An almost invisible conjugate order hints at depth and changes slowly.
  if(r>.245&&r<.515){
   float ghostShape=.38+.08*mix(cos(angle*7.+r*breathing*1.7),cos(angle*4.),breathing);
   float ghost=exp(-abs(r-ghostShape)*105.);
   c+=spectrum(k*1.7+1.1)*ghost*(head==0?.065:.008)*(.35+spectral(8+head)*.4);
  }
 }
 c*=1.-.22*smoothstep(.75,1.8,length(p));
 color=vec4(iLensHDR?max(c*1.20,vec3(0.)):1.-exp(-c*1.20),1.);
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
s.laserTuningUniform??=gl.getUniformLocation(program,'iLaserTuning');
gl.uniform4f(s.laserTuningUniform,(a.presetParams?.rosetteLight??1),(a.presetParams?.diffractionLight??1),
  (a.presetParams?.laserPetalOscillation??.21),(a.presetParams?.laserDiffractionHaloProfile??135.));
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const audio=window.avsShaderUniforms(a,s,s.surface);
if((a.presetParams?.model&16)!==0){
 const now=a.time??0;
 const ghosts=s.ghosts??=[];
 if((s.ghostTime??-10)>now)ghosts.length=0;
 if(!ghosts.length||now-s.ghostTime>.14){
  s.ghostTime=now;
  ghosts.unshift({born:now,expansion:1.+audio.body[0]*.26,strength:.43+audio.body[1]*.57});
  if(ghosts.length>8)ghosts.pop();
 }
 const data=s.ghostData??=new Float32Array(32);
 data.fill(0);
 ghosts.forEach(({born,expansion,strength},index)=>{
  const age=now-born;
  data.set([age,born*(a.presetParams?.laserGhostTwist??.144),expansion,strength*Math.exp(-age*(a.presetParams?.laserGhostDecay??2.3))*Math.min(1,age*5.)],index*4);
 });
 s.ghostUniform??=gl.getUniformLocation(program,'iGhosts[0]');
 gl.uniform4fv(s.ghostUniform,data);
}else if(s.ghosts)s.ghosts.length=0;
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
