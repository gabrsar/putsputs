// Each editable preset supplies the body of its own vertex transformation.
(()=>{
const vertex=`#version 300 es
precision highp float;
precision highp int;
uniform vec4 sound, controls, camera;
uniform vec4 ages[4],hits[4];
uniform vec2 screen,rig;
uniform int scene,parts;
uniform highp sampler2D history;
uniform vec4 song;
float voice,accentHit,clearance,sway;
void listen(float lane,float delay){
 vec2 uv=vec2((.5+47.*clamp(lane,0.,1.))/48.,song.x-delay*song.y);
 vec4 response=textureLod(history,uv,0.)*song.z;
 sway=response.b-response.a;
 voice=response.r;
 accentHit=response.g;
}
uniform int pass,model;
out vec3 P,N,Q,L,B;
out float pigment,occlusion;
const float tau=6.2831853;
mat3 Z(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
mat3 Y(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
mat3 X(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
float pulse(float d){
 // Smooth, causal load. At least 3.2 travel units fit in the history,
 // so even the outer joints finish releasing before their slot is reused.
 float loadSum=0.;
 for(int j=0;j<4;j++){
  vec4 v=max(vec4(0.),ages[j]-d)*5.;
  loadSum+=dot(hits[j],v*v*exp(2.-2.*v));
 }
 return .32*loadSum/(1.+.48*loadSum)*exp(-.48*d);
}
void main(){
 if(pass==2){
  vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  P=vec3(uv*2.-1.,0.);gl_Position=vec4(P.xy,.99999,1.);return;
 }
 int parent=gl_InstanceID/parts,part=gl_InstanceID%parts;
 if((model&131072)!=0){parent=gl_InstanceID/(parts*2);part=(gl_InstanceID/2)%parts;}
 float i=float(parent),n=controls.x,k=controls.y,m=controls.z,t=controls.w;
 float b=sound.x,h=sound.y,f=sound.z,e=sound.w;
 float morph=rig.y*(.5+.5*sin(.39*t+1.4*e));
 float turn=song.w,phase=camera.z,alt=(model&1)!=0?-1.:1.;
 float orbit=camera.y,dist=4.6,zoom=2.65;
 mat3 view=Y(.42*orbit*sin(.31*t+phase))*X(.2);
 vec3 pos=vec3(0),size=vec3(.1);
 mat3 R=mat3(1.);
 pigment=.5;occlusion=1.;
 { // FORMULA
 }
 // Keep each joint inside its parent's footprint. The broad vanes move
 // along the local normal, with a smaller, quicker motion at the tips.
 pigment+=.23*voice+.09*accentHit;
 if((model&65536)!=0){
  // Twist in the axis that preserves each geometry's spacing.
  float twist=.32*sin(t*.58+phase+2.*pos.z);
  mat3 torsion=scene==1||scene==4||scene==8?Y(.28*sin(.51*t)):scene==2?X(.43*sin(pos.x+t*.46)):
   scene==6?Z(.34*sin(t*.37)):Z(scene==5?twist:.38*sin(length(pos.xy)*3.+t*.57));
  pos=torsion*pos;R=torsion*R;
 }
 if(part>0){
  float hand=part>3?-1.:1.;
  int depth=1+(part-1)%3;
  float span=clearance*(.54+.41*rig.x);
  if(scene==4||scene==5||scene==6)span*=.45;
  float phaseLocal=.71*t+phase+dot(pos,vec3(1.1,1.8,.31));
  mat3 frame=R*X(hand<0.?3.14159265:0.);
  pos+=frame[2]*(size.z+.035*clearance);
  for(int j=0;j<3;j++){
   float level=float(j);
   float swing=.085*sin(phaseLocal-.69*level)+.069*voice+.042*accentHit;
   frame=frame*Z(hand*(.74+.26*sin(.41*t+level)))*Y(swing);
   float reach=span*(.58+.48*voice+.24*accentHit+.13*sin(phaseLocal-level));
   pos+=frame[2]*reach*.5;
   if(j==depth-1){
    R=frame;
    size=vec3(span*(j==2?.34:.17),span*(j==2?.092:.13),reach*.455);
    if(j==2)R=R*Z(hand*(phaseLocal+turn+f*.18+accentHit*.64));
    pigment=j==1?.19:.78+.21*accentHit;
    occlusion=.76+.1*level;
    break;
   }
   pos+=frame[2]*reach*.5;
   span*=.84;
  }
 }
 pos=Z(camera.w)*pos;
 R=Z(camera.w)*R;
 // Mirror the complete assembly in camera space. Reverse the local X basis
 // as well to preserve winding for back-face culling and the shadow pass.
 if((model&131072)!=0){
  pos=view*pos;R=view*R;view=mat3(1.);
  if(scene==5){
   // Maintain a clear central flight path inside the second set of portals.
   if(gl_InstanceID%2==0){pos.xy*=1.38;size*=.83;}
  }else{
   float ratio=scene==1?.39:scene==2||scene==8?.47:.59;
   pos=pos*ratio+vec3(1.04,0.,0.);
   size*=ratio;
  }
  if(gl_InstanceID%2==0){
   pos.x=-pos.x;
   R[0].x=-R[0].x;R[1].x=-R[1].x;R[2].x=-R[2].x;
   R[0]=-R[0];
  }
 }
 int face=gl_VertexID/4,axis=face%3;
 vec3 normal=mat3(1.)[axis]*(face<3?1.:-1.);
 vec3 tangent=mat3(1.)[(axis+1)%3];
 Q=normal+tangent*float(2*(gl_VertexID&1)-1)+cross(normal,tangent)*float((gl_VertexID&2)-1);
 P=view*(pos+R*(Q*size));N=view*R*normal;B=view*R*Q;
 vec3 sun=normalize(vec3(-.48,.74,.47)),u=normalize(cross(vec3(0,1,0),sun));
 L=vec3(dot(P,u),dot(P,cross(sun,u)),-dot(P,sun))*.31;
 if(pass==1){gl_Position=vec4(L,1);return;}
 P.z-=dist;
 gl_Position=vec4(P.xy*screen*zoom*camera.x,-1.001*P.z-.12,-P.z);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 P,N,Q,L,B;
in float pigment,occlusion;
uniform int pass,model;
uniform sampler2D shadowTex;
uniform float shadowed;
uniform vec3 ink,accent;
uniform vec2 screen;
uniform vec4 controls,camera;
out vec4 color;
// Recessed ribbed vault or tall gallery, with oblique light across the floor.
vec3 stage(vec2 uv){
 vec2 p=uv/screen;
 float t=controls.w;
 vec2 drift=vec2(.13*sin(.18*t),.07*cos(.23*t))*camera.y;
 vec2 q=p-drift;
 vec3 stone=mix(ink,vec3(.5,.52,.56),.48),gold=accent;
 if((model&16)!=0){stone=vec3(.48);gold=vec3(.8);}
 float light=exp(-1.9*length(q-vec2(-.51,.64)));
 vec3 c=stone*(.13+.72*light);
 if((model&32768)!=0)return c*.58;
 if((model&16384)!=0){
  float x=(q.x+.11*q.y)*3.8;
  float slot=fract(x);
  c*=.64+.32*slot+.16*cos(q.y*2.);
  c+=gold*(.045+.42*light)*smoothstep(.84,.99,slot);
  c*=1.-.31*exp(-14.*slot);
 }else{
  float r=length(q*vec2(.79,1.));
  float a=atan(q.y,q.x+.00001);
  float ring=fract(r*3.65);
  float ribs=.5+.5*cos(88.*a+1.8*r-.1*t);
  float relief=smoothstep(.74,.94,ring)*(1.-smoothstep(.94,1.,ring));
  c*=.64+.35*ring+.22*ribs*smoothstep(.65,.86,r);
  c+=gold*(.025+.28*light)*relief;
  c*=1.-.49*exp(-13.*ring);
  c+=stone*.075*exp(-7.*abs(r-.8));
 }
 float shaft=fract((p.x-.58*p.y+.1*drift.x)*1.68);
 c+=gold*.054*smoothstep(.38,.87,shaft)*(1.-smoothstep(.89,1.,shaft))*exp(-1.1*abs(p.x+.5));
 float floorY=-.63+.03*drift.y;
 float depth=max(0.,floorY-p.y);
 vec3 floorColor=stone*(.19+.24*depth)+gold*.12*exp(-2.*abs(p.x+.96));
 floorColor*=1.-.81*exp(-3.3*p.x*p.x-48.*(depth-.19)*(depth-.19));
 c=mix(c,floorColor,smoothstep(-.065,.045,floorY-p.y));
 c*=1.-.57*smoothstep(.72,1.54,length(uv));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 return c+.013*(grain-.5);
}
void main(){
 if(pass==1)return;
 vec3 fog=vec3(.075,.098,.13);
 if(pass==2){
  color=vec4(stage(P.xy),1.);return;
 }
 vec3 sun=normalize(vec3(-.48,.74,.47)),v=normalize(-P);
 vec3 q=abs(Q);
 float edge=max(min(q.x,q.y),min(max(q.x,q.y),q.z));
 float bevel=smoothstep(.84,1.,edge);
 vec3 n=normalize(N+.55*bevel*(B-N));
 float visibility=1.,ao=occlusion;
 vec3 uv=L*.5+.5;
 if(shadowed>.5&&all(lessThan(abs(L),vec3(.999)))){
  float bias=.00065+.002*(1.-max(0.,dot(N,sun)));
  for(int j=0;j<4;j++){
   vec2 offset=vec2(j&1,j>>1)-.5;
   visibility-=.175*step(texture(shadowTex,uv.xy+offset/1024.).r,uv.z-bias);
   // Nearby blockers in light space attenuate the ambient fill.
   float gap=uv.z-texture(shadowTex,uv.xy+.024*offset).r;
   ao-=.072*smoothstep(.009,.025,gap)*(1.-smoothstep(.04,.15,gap));
  }
 }
 float lambert=max(dot(n,sun),0.)*visibility;
 float rim=pow(1.-max(dot(n,v),0.),3.);
 vec3 base=mix(ink,accent,smoothstep(.22,.82,pigment));
 if((model&16)!=0)base=vec3(.31+.6*pigment);
 vec3 ref=reflect(-v,n);
 float strip=exp(-16.*abs(ref.y-.57))+.55*exp(-12.*abs(ref.x+.48));
 bool metal=(model&2)!=0,matte=(model&4)!=0,glass=(model&8)!=0;
 float spec=pow(max(dot(n,normalize(sun+v)),0.),metal?42.:21.)*visibility;
 vec3 c=base*(.26+.16*n.y+.83*lambert)*ao;
 if(metal)c=base*(.18+.53*lambert+.54*smoothstep(.1,.34,ref.y)+strip)*ao;
 if(!matte)c+=vec3(1.,.94,.83)*(.64*spec+.18*strip+.28*rim+.08*bevel);
 if(glass)c+=base*(.3+.34*max(0.,-dot(n,sun)));
 color=vec4(mix(c,fog,smoothstep(4.8,16.,-P.z)),glass?.61+.38*rim:1.);
}`;
function prepare(s,formula){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
 if(!gl)throw Error('Procedural MoGraph requer WebGL 2');
 s.gl=gl;
 s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
 const parallel=gl.getExtension("KHR_parallel_shader_compile");
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex.replace('// FORMULA',formula)],[gl.FRAGMENT_SHADER,fragment]]){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,src);gl.compileShader(sh);

  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);
 s.linked={gl,program,parallel};
}
function setup(s){
 const {gl,program}=s.linked;
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 s.u={};
 for(const key of 'scene parts rig sound controls camera ages hits history song screen pass model ink accent shadowed'.split(' '))
  s.u[key]=gl.getUniformLocation(program,key);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 const indices=Array.from({length:6},(_,j)=>[0,1,2,2,1,3].map(i=>4*j+i)).flat();
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(indices),gl.STATIC_DRAW);
 gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 s.map=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,s.map);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
 s.frame=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,s.frame);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,s.map,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 s.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 s.history=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,s.history);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,lanes,rows);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.uniform1i(s.u.history,1);
 gl.activeTexture(gl.TEXTURE0);
 s.silent=new Float32Array(16);
 s.ages=new Float32Array(16).fill(10);s.hits=new Float32Array(16);
 s.time=s.energy=s.last=s.pan=0;
}
// Exact critically damped response to a constant load over one analysis frame.
// Position and velocity survive attacks, releases and changes of mass.
function spring(state,index,target,omega,dt){
 const offset=state[index]-target,velocity=state[index+1];
 const decay=Math.exp(-omega*dt),slope=velocity+omega*offset;
 state[index]=target+(offset+slope*dt)*decay;
 state[index+1]=(velocity-omega*slope*dt)*decay;
 return state[index];
}
// 48 log-frequency lanes and 128 rows of uniformly spaced musical history.
// Sampling a fixed lane preserves each joint's identity as the camera moves.
const lanes=48,rows=128;
const centers=Float32Array.from({length:lanes},(_,j)=>34*Math.pow(470,(j+.5)/lanes));
function scoreFrame(a,s,audio,dt,mass){
 const score=s.score??={
  line:new Uint8Array(lanes*4),pendulums:new Float32Array(lanes*2),head:0,remainder:0,
  levels:new Float32Array(lanes),floor:new Float32Array(lanes),
  springs:new Float32Array(lanes*4),current:new Float32Array(lanes*4),previous:new Float32Array(lanes*4)
 };
 const bins=a.detailMagnitude||a.spectrum,step=a.detailMagnitude?a.detailBinHz:a.binHz;
 const groups=Object.values(a.groups||{});
 const {levels,floor,springs,line,current,previous,pendulums}=score;
 for(let j=0;j<lanes;j++){
  const frequency=centers[j];
  let group;
  for(const g of groups)if(g.low<=frequency&&g.high>frequency){group=g;break;}
  let value=audio.spectrum[j>>2]||0;
  if(bins?.length&&step>0){
   const first=Math.max(1,Math.round(frequency*.937/step));
   const end=Math.min(bins.length,Math.max(first+1,Math.round(frequency*1.066/step)));
   let peak=0;
   for(let k=first;k<end;k++)peak=Math.max(peak,bins[k]);
   const amplitude=peak*(group?.gain??1);
   value=a.detailMagnitude?Math.log1p((180+330*j/lanes)*amplitude)/3.6:amplitude;
  }
  value=group?.enabled===false?0:Math.min(1,value);
  levels[j]+=(value-levels[j])*(-Math.expm1(-dt/(value>levels[j]?.025:.13)));
  floor[j]+=(levels[j]-floor[j])*(-Math.expm1(-dt/1.55));
  const contrast=Math.max(0,levels[j]-floor[j]);
  const load=Math.min(1,.52*levels[j]+1.6*contrast);
  const transient=Math.min(1,3.2*contrast+1.5*Math.max(0,value-levels[j]));
  spring(springs,j*4,load,(11+6*j/lanes)/mass,dt);
  spring(springs,j*4+2,transient,24/mass,dt);
  // Underdamped response to spectral attacks. Integrate the exact solution
  // for this step, preserving angular momentum on release.
  const frequencyRad=(6.6+4*j/lanes)/mass,damping=2.95/mass;
  const angle=frequencyRad*dt,decay=Math.exp(-damping*dt);
  const target=.96*transient,delta=pendulums[j*2]-target,velocity=pendulums[j*2+1];
  const sine=Math.sin(angle)/frequencyRad,cosine=Math.cos(angle);
  const swing=target+decay*(delta*cosine+(velocity+damping*delta)*sine);
  pendulums[j*2]=swing;
  pendulums[j*2+1]=decay*(velocity*cosine-(damping*velocity+(frequencyRad**2+damping**2)*delta)*sine);
  current[j*4]=springs[j*4];
  current[j*4+1]=springs[j*4+2];
  current[j*4+2]=Math.max(0,Math.min(1,swing));
  current[j*4+3]=Math.max(0,Math.min(1,-swing));
 }
 // Resample by analysis time so delayed motion is independent of display FPS.
 const tick=1/60;
 score.remainder+=dt;
 while(score.remainder>=tick){
  score.remainder-=tick;
  const mix=1-score.remainder/Math.max(dt,.00001);
  for(let j=0;j<line.length;j++)line[j]=Math.round(255*(previous[j]+mix*(current[j]-previous[j])));
  score.head=(score.head+1)%rows;
  s.gl.texSubImage2D(s.gl.TEXTURE_2D,0,0,score.head,lanes,1,s.gl.RGBA,s.gl.UNSIGNED_BYTE,line);
 }
 previous.set(current);
 return (score.head-.5+score.remainder/tick)/rows;
}
window.drawMoGraph=(p,a,s,scenes,scale)=>{
 const opt=a.presetParams||{},model=opt.model|0;
 // Geometry choices occupy bits 5..11, with zero selecting Recursive Array.
 const geometry=model&4064;
 const mode=model&262144?8:geometry?Math.log2(geometry)-4:0;
 const {steps,count,symmetry,ink,accent,tunnel}=scenes[mode];
 if(!s.gl){
  const formula=scenes.map(({formula},j)=>'if(scene=='+j+'){'+formula+'}').join(' else ');
  prepare(s,formula);
  if(s.preparing)return;
 }
 if(!s.u)setup(s);
 const {gl,u,ages,hits}=s,canvas=gl.canvas;
 const n=Math.round(steps*(opt.density??1)),m=Math.max(3,Math.round(symmetry+(opt.symmetry??0)));
 const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
 const audio=window.avsShaderAudio(a,s);
 const mass=Math.sqrt(opt.mass??1.25),gain=a.reducedMotion?0:1;
 const springs=s.springs??=new Float32Array(8);
 const bass=spring(springs,0,audio.body[0],3.6/mass,dt);
 const mid=spring(springs,2,audio.body[1],4.8/mass,dt);
 const high=spring(springs,4,audio.body[2],9/mass,dt);
 gl.activeTexture(gl.TEXTURE1);
 const head=scoreFrame(a,s,audio,dt,mass);
 gl.activeTexture(gl.TEXTURE0);
 // Attack adds angular velocity, never an absolute rotation offset.
 const torque=Math.min(1,(audio.attack[1]||0)*.64+mid*.56+bass*.26);
 s.velocity=(s.velocity??0)+(torque-(s.velocity??0))*(-Math.expm1(-dt/(.28*mass)));
 s.turn=(s.turn??0)+Math.min(.15,a.dt??dt)*gain*s.velocity*.85;
 gl.uniform4f(u.song,head,.31*mass/(opt.propagation??1),gain,s.turn);
 s.pan=spring(springs,6,audio.pan,2.4/mass,dt);
 s.energy+=((a.rhythm?.energy??audio.phrase)-s.energy)*(-Math.expm1(-dt/2.8));
 if(!a.reducedMotion)s.time+=Math.min(.1,a.dt??1/60)*(.48+.33*s.energy);
 for(let j=0;j<ages.length;j++)ages[j]=Math.min(8,ages[j]+dt*(opt.propagation??1)/mass);
 const hit=Math.max(a.rhythm?.beatPulse||0,a.rhythm?.onset||0,audio.attack[0]);
 if(hit>.18&&hit>s.last+.015&&ages[0]>.2){
  ages.copyWithin(1,0);hits.copyWithin(1,0);ages[0]=0;hits[0]=hit;
 }
 s.last=hit;
 const parts=model&8192?1:model&4096?7:4;
 gl.uniform1i(u.scene,mode);gl.uniform1i(u.parts,parts);
 gl.uniform2f(u.rig,opt.reach??1,opt.morph??1);
 const w=Math.max(1,Math.round(p.width*scale)),h=Math.max(1,Math.round(p.height*scale));
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 gl.uniform2f(u.screen,Math.min(w,h)/w,Math.min(w,h)/h);
 gl.uniform4f(u.camera,opt.zoom??1,opt.orbit??1,(a.seed??1337)*.013,.055*s.pan*gain);

 gl.uniform4f(u.controls,n,opt.complexity??1,m,s.time);
 gl.uniform4f(u.sound,bass*gain,mid*gain,high*gain,s.energy*gain);
 gl.uniform4fv(u.ages,ages);gl.uniform4fv(u.hits,gain?hits:s.silent);
 gl.uniform1i(u.model,model);
 gl.uniform3fv(u.ink,ink);gl.uniform3fv(u.accent,accent);
 const draw=()=>gl.drawElementsInstanced(gl.TRIANGLES,36,gl.UNSIGNED_BYTE,0,count(n,m)*parts*(model&131072?2:1));
 const shadow=s.ready&&!tunnel&&(a.shaderTier??3)>=2;
 gl.uniform1f(u.shadowed,shadow?1:0);
 if(shadow){
  gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,s.frame);
  gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform1i(u.pass,1);draw();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 gl.bindTexture(gl.TEXTURE_2D,s.map);
 gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.uniform1i(u.pass,2);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.uniform1i(u.pass,0);
 if(model&8)gl.enable(gl.BLEND);
 draw();gl.disable(gl.BLEND);
 if(a.directWebGL)a.presentWebGL(canvas);
 else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
};
})();
