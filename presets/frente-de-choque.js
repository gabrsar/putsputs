// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Frente de Choque. Distances are measured in frame heights, relative to the emitter.
if (!s.shock) {
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl) throw Error('Frente de Choque requer WebGL 2.');
 const maxFronts=10, drops=65536;
 const cameraDepth=.46, emitterHeight=.28;
 const nearWater=Math.sqrt(cameraDepth**2-emitterHeight**2);
 const z=s.shock={canvas,gl,frames:0,ready:false,waves:[],launched:0};
 const programs=[],textures=[],buffers=[],arrays=[];
 const head=`#version 300 es
 precision highp float;
 precision highp int;
 const int MAX_FRONTS=${maxFronts};
 const float floorY=-${emitterHeight};
 const float nearWater=${nearWater};
 const float perspective=2.4;
 uniform vec2 size;
 // Uniform zoom preserves the circular silhouette in a narrow viewport.
 uniform float zoom;
 float eye(){return .49-(1.-zoom)*.15;}
 // Camera translation is measured in frame heights. The last pair encodes
 // roll and magnification. The simulation always stays in world space.
 uniform vec4 camera;
 uniform vec2 shutter;
 mat2 lens(){return mat2(camera.z,camera.w,-camera.w,camera.z);}
 vec4 project(vec2 p){
  vec2 q=lens()*(p*zoom+vec2(0.,eye()-.5))+camera.xy;
  return vec4(q*vec2(2.*size.y/size.x,2.),0.,1.);
 }
 uniform float time, rain;
 uniform int count;
 // radius now, radius last frame, pressure, sequence number
 uniform vec4 wave[MAX_FRONTS];
 `;
 function program(v,f,feedback){
  const pr=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const sh=gl.createShader(type);
   gl.shaderSource(sh,head+src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(pr,sh);gl.deleteShader(sh);
  }
  if(feedback)gl.transformFeedbackVaryings(pr,feedback,gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  programs.push(pr);
  const u={};
  for(let i=0;i<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(pr,i).name;
   u[name.replace('[0]','')]=gl.getUniformLocation(pr,name);
  }
  return {pr,u};
 }
 // A wet, empty backplate. All refraction, rain, spray and condensation move independently.
 const scene=program(`
 void main(){
  vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(v*2.-1.,0.,1.);
 }`,`
 uniform sampler2D yard,noiseMap;
 uniform float vapor,flash,plateReady;
 uniform vec3 residue[MAX_FRONTS]; // moisture, breakup, surface displacement
 out vec4 color;
 vec3 n(vec2 p){return textureLod(noiseMap,p/256.,0.).rgb;}

 float bell(float x){return exp2(-1.44*x*x);}
 float speck(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 void main(){
  vec2 uv=gl_FragCoord.xy/size;
  float aspect=size.x/size.y;
  vec2 sensor=(uv-.5)*vec2(aspect,1.)-camera.xy;
  vec2 q=transpose(lens())*sensor/dot(camera.zw,camera.zw);
  uv.y=q.y+.5;
  vec2 p=(q-vec2(0.,eye()-.5))/zoom;
  float d=length(p);
  vec2 dir=p/max(d,.0001);
  float y=p.y-floorY;
  float air=smoothstep(-.012,.01,y);
  float dust=0.,mist=0.,wake=0.,flecks=0.;
  // Invert the perspective of the water plane. The leading edge reaches
  // the bottom center at exactly the radius that hits the camera mount.
  float floorScreen=eye()+floorY*zoom;
  float depth=max(0.,1.-uv.y/floorScreen);
  vec2 surface=vec2(p.x,depth*nearWater*(1.+perspective))/(1.+depth*perspective);
  float distanceOnWater=length(surface);
  float crest=0.,trough=0.,slope=0.;
  vec2 bend=vec2(0.);
  vec3 flow=n(p*vec2(9.,21.)-vec2(.27,.08)*time);
  vec3 small=n(p*vec2(68.,93.)+flow.xy*2.-vec2(.48,.58)*time);
  vec3 grit=n(p*vec2(291.,410.)+small.xy*2.+vec2(.24,-.52)*time);
  float rng=speck(gl_FragCoord.xy+mod(floor(time*37.),113.));
  for(int i=0;i<MAX_FRONTS;i++){
   if(i>=count)break;
   vec4 event=wave[i];
   float r=event.x, pressure=event.z;
   float veil=residue[i].x, erosion=residue[i].y;
   if(veil<=0.)continue;
   float edge=d-r;
   float width=(.003+.043*r)*(1.+.82*erosion);
   if(y>-.024 && edge<width*4. && d>.17*r){
    // Material coordinates travel with the expanding surface. Warping them twice
    // breaks the silhouette into threads without moving the center of pressure.
    // As compression subsides, the remaining vapor sags and tears into wisps.
    vec2 settled=p+vec2(0.,erosion*erosion*(.056+.082*flow.x));
    vec2 st=settled/(.12+r)+fract(event.w*vec2(.347,.719))*9.;
    vec3 cloud=n(st*4.5+vec2(r,-r)*.72);
    vec3 curl=n(st*17.+cloud.xy*2.8+flow.yz*.65-r*1.3);
    vec3 filament=n(st*55.+curl.xy*2.6+cloud.yz*4.3+small.xy*.65);
    float rough=dot(vec3(cloud.z,curl.y,filament.x)-.5,vec3(1.04,.62,.23))+.07*(grit.x-.5);
    float x=(length(settled)-r)/width+rough*(1.+erosion*1.4);
    float skin=bell((x+.14)*1.08);
    float pocket=smoothstep(.19,.87,cloud.x*.53+curl.x*.32+filament.z*.15);
    float vein=bell((x+.12+.44*(curl.z-.5))*5.8);
    float wisp=bell((x+.68+.8*(filament.y-.5))*3.4);
    float threads=bell((filament.z-.51)*9.)*smoothstep(.35,.79,curl.y);
    float inner=smoothstep(.24,.84,d/max(.0001,r))*smoothstep(.48,.75,cloud.y*.4+curl.z*.4+filament.x*.2);
    float billow=skin*(.055+.45*pocket+.30*threads)+(.12+.95*pocket)*(.38*vein+.25*wisp);
    billow+=inner*(.21+.59*threads)*(1.-smoothstep(-.1,.04,edge));
    float scraps=mix(1.,smoothstep(.27,.66,pocket+.16*(small.x-.5)),erosion);
    dust+=veil*scraps*billow*(.64+.54*grit.g+.22*rng)*air;
    float ripple=(x+.22)*bell((x+.22)*.68);
    bend+=pressure*air*(dir*(.025*ripple+.003*inner)+(.008*skin+.004*inner)*(curl.xy-.5));
    flecks+=skin*veil*pocket*smoothstep(.84,.995,rng)*.18;
   }
   if(r>-floorY && y<.16){
    float ground=sqrt(max(0.,r*r-floorY*floorY));
    float h=y+.004*(grit.y-.5);
    float drift=abs(p.x)-ground;
    float spread=.028+ground*.23;
    float lift=max(.003,.012+.029*ground+.012*(small.z-.5));
    float fan=bell((h-max(0.,drift)*.21)/lift)*bell((drift-.035)/(spread*1.36));
    float trail=bell((h-.012)/(.012+.023*flow.x))*bell((drift+.08)/.19);
    float fog=bell(h/(.014+.013*flow.x))*(1.-smoothstep(-.06,.14,drift));
    float contact=pressure*smoothstep(0.,.085,ground);
    mist+=contact*(fan*(.51+.86*small.y)+fog*.46+.31*trail)*(.51+.78*grit.x);
    if(y<0.){
     // The pressure falls away in the air. Water keeps carrying the wave,
     // including a bright broken lip, a shaded trough and two smaller wakes.
     float amplitude=residue[i].z*smoothstep(0.,.051,ground);
     float rough=.011*(flow.g-.5)+.006*(small.r-.5)+.002*(grit.r-.5);
     float rim=distanceOnWater-ground+rough;
     float width=.007+.005*amplitude;
     float lead=bell(rim/width);
     float second=bell((rim+.039)/(.69*width));
     float third=bell((rim+.079)/(.77*width));
     float foam=lead+.45*second+.19*third;
     float face=bell((rim+.018)/.015);
     crest+=amplitude*foam;
     trough+=amplitude*face;
     slope+=amplitude*(lead-face+.42*second+.16*third);
     wake+=amplitude*(bell((rim+.006)/.034)+.49*bell((rim+.065)/.049));
    }
   }
  }
  vec2 floorNoise=n(p*vec2(87.,410.)+vec2(.04,-1.55)*time).xy-.5;
  float water=(1.-air)*(1.-smoothstep(-.02,.015,y));
  bend+=water*(.33*rain+2.8*wake)*floorNoise*vec2(.009,.0045);
  vec2 normal=surface/max(.0001,distanceOnWater);
  bend+=water*clamp(slope,-1.,1.)*normal*vec2(.014,.021)*(.66+.55*depth);
  float plateWidth=max(2.,aspect/zoom);
  float lampScreen=eye()-.06*zoom;
  float sy=uv.y<floorScreen?uv.y*.21/floorScreen:
           uv.y<lampScreen?.21+y:.43+.57*(uv.y-lampScreen)/(1.-lampScreen);
  vec2 tc=vec2(.5+(p.x+bend.x)/plateWidth,1.-sy-bend.y);
  vec3 bg=texture(yard,tc).rgb;
  if(dot(shutter,shutter)>1e-8){
   vec2 blur=shutter*vec2(1./plateWidth,-1.)/zoom;
   bg=.42*bg+.29*(texture(yard,tc+blur).rgb+texture(yard,tc-blur).rgb);
  }
  if(plateReady<.5){
   float light=bell((p.y+.06)*225.)*bell((fract(p.x*10.+.5)-.5)*23.);
   bg=vec3(.14,.17,.105)+light;
  }
  bg*=vec3(.98,1.025,1.06);
  bg+=vec3(.052,.062,.055)*(flow.x*.26+small.z*.09+.2)*air;
  float haze=bell(y*29.)*(.4+.4*flow.x+.2*small.y);
  float sparkle=water*pow(max(0.,grit.r),13.)*(.22+.6*rng);
  float white=rain*(.051*haze+.18*sparkle+.37*mist);
  bg*=1.-.48*water*min(1.,trough);
  float glints=.17+.53*grit.g+.69*small.b*small.b;
  white+=water*(crest*glints*.51+.04*wake)+sparkle*.52*wake;
  if(y<0.){
   // Short-lived rings around individual raindrop impacts in the foreground.
   vec2 cells=vec2(p.x*22.,-y*117.)/(1.-y*3.);
   vec3 tile=n(floor(cells)+.5);
   float age=fract(time*1.62+tile.x);
   vec2 delta=fract(cells)-.5+(tile.yz-.5)*.34;
   float ring=bell((length(delta)-age*.34)/.048);
   white+=rain*(.15*ring+.45*bell(length(delta)/.085)*bell(age*8.))*
          smoothstep(.25,.93,tile.y)*(1.-age)*smoothstep(0.,.07,-y);
  }
  white+=vapor*(.61*dust+flecks);
  white+=flash*(1.4*bell(d*221.)+.48*bell(d*42.)+.12*bell(d*10.)+
                water*.38*bell(p.x*25.)*(.45+floorNoise.y));
  vec3 silver=vec3(1.,1.,.88);
  vec3 lit=bg+(silver-bg)*(1.-exp(-white));
  lit+=.026*(rng-.5);
  color=vec4(lit,1.);
 }`);
 // Each drop has a persistent 3D position and velocity. The last front ID
 // prevents a fast droplet overtaking a shell from getting hit twice.
 const attrs=`
 layout(location=0) in vec4 position;
 layout(location=1) in vec4 velocity;
 layout(location=2) in vec4 randoms;
 layout(location=3) in vec2 carry;
 `;
 const physics=program(attrs+`
 uniform float dt, span;
 out vec4 nextPosition;
 out vec4 nextVelocity;
 out vec2 nextCarry;
 void main(){
  vec3 p=position.xyz,v=velocity.xyz;
  float bounce=position.w, last=velocity.w;
  // Keep the displacement history until the droplet lands, even if the
  // pressure front has long since expired or a later beat catches the drop.
  float age=carry.x+dt, wet=carry.y;
  float terminal=.41+.44*randoms.y;
  float drag=1.34+.93*randoms.z;
  vec3 before=p;
  if(bounce<0.){
   // Initial drag breaks the jet. Its sideways momentum then carries the
   // returning sheets of water outward while gravity bends them down.
   float lateral=mix(3.4,1.25,smoothstep(.08,.58,age));
   vec3 rate=mix(vec3(drag),vec3(lateral,drag+.48,drag+1.3),wet);
   float fall=terminal*mix(1.,.68+.32*smoothstep(.52,1.68,age),wet);
   v=mix(vec3(.012*(randoms.z-.5),-fall,0.),v,exp(-dt*rate));
  }else{
   v.y-=dt*3.2;
   v.xz*=exp(-dt*2.);
   bounce+=dt;
  }
  p+=v*dt;
  float previous=length(before), dist=length(p);
  for(int i=0;i<MAX_FRONTS;i++){
   if(i>=count)break;
   vec4 w=wave[i];
   if(w.z<.035 || w.w<=last || previous<w.y || dist>w.x)continue;
   vec3 normal=p/max(.001,dist);
   float impulse=w.z*(.98+randoms.x*1.06);
   v+=normal*impulse;
   v.y+=impulse*.55;
   if(v.y>0.)v.y=1.25*tanh(v.y*.8);
   age=0.;wet=max(wet,min(1.,1.45*w.z));
   v.xz+=impulse*.16*(randoms.yw-.5);
   if(p.y<floorY+.055){
    v.y=max(v.y,impulse*(.10+.23*randoms.z));
    v.xz*=1.31;
   }
   last=w.w;
  }
  if(p.y<=floorY && bounce<0.){
   bounce=0.;p.y=floorY;
   float hit=max(.15,-v.y);
   v.y=min(.43,hit*(.066+.16*randoms.z)+wet*(.045+.124*randoms.x));
   v.xz=v.xz*.6+(randoms.xw-.5)*hit*.44;
  }
  if(p.y<floorY || bounce>.37 || abs(p.x)>span+.35 || abs(p.z)>1.45){
   vec3 seed=fract(randoms.xyz*vec3(37.73,19.11,41.37)+randoms.w*fract(time*.758)*101.);
   p=vec3((seed.x*2.-1.)*span,(1.-eye())/zoom+.07+seed.y*.16,(seed.z-.5)*1.62);
   bounce=-1.;age=0.;wet=0.;
   v=vec3(.012*(randoms.z-.5),-terminal,0.);
  }
  nextPosition=vec4(p,bounce);
  nextVelocity=vec4(v,last);
  nextCarry=vec2(age,wet);
 }`,`out vec4 color;void main(){color=vec4(0.);}`,['nextPosition','nextVelocity','nextCarry']);

 const streaks=program(attrs+`
 out vec2 local;
 out float intensity;
 void main(){
  vec3 p=position.xyz,v=velocity.xyz;
  float near=smoothstep(-.76,.87,p.z);
  float depth=.026*p.z+.216*max(p.z,0.)*max(p.z,0.);
  vec2 center=p.xy-vec2(0.,depth);
  float drop=step(position.w,-.001);
  vec2 motion=v.xy-vec2(0.,v.z*(.026+.432*max(p.z,0.)));
  motion+=shutter*(64./zoom);
  float speed=max(.001,length(motion));
  vec2 direction=motion/speed;
  float wind=clamp(length(v.xz)+abs(v.y+.41+.44*randoms.y),0.,1.);
  float thrown=carry.y*smoothstep(.14,.65,carry.x);
  float flank=smoothstep(.08,.62,abs(p.x));
  float falling=thrown*smoothstep(.035,.38,-v.y)*(.27+.73*flank);
  float splash=carry.y*(1.-drop)*(1.-smoothstep(.015,.15,position.w));
  float width=(.00035+.00043*near+.00028*randoms.w)*mix(.76,1.,drop)*(1.+.48*falling+.9*splash);
  float px=1./(size.y*zoom);
  float w=max(px*.76,width);
  float len=max(px*1.2,speed*(.004+.008*randoms.x+.005*near)*mix(.25,1.,drop)*(1.+1.78*falling));
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 point=center+direction*corner.y*len+vec2(-direction.y,direction.x)*corner.x*w;
  gl_Position=project(point);
  float glint=pow(randoms.w,4.);
  float alpha=(.11+.18*near)*(.29+glint*1.22);
  alpha+=wind*(.12+.14*glint);
  alpha+=falling*(.18+.46*glint)+splash*(.36+.29*glint);
  alpha*=mix(1.65,1.,drop)*(.76+.24*smoothstep(-.29,.55,center.y));
  intensity=alpha*min(1.,width/w)*min(1.,rain*1.45);
  local=corner;
 }`,`
 in vec2 local;
 in float intensity;
 out vec4 color;
 void main(){
  float coverage=max(0.,1.-abs(local.x))*(1.-local.y*local.y);
  color=vec4(vec3(.97,1.,.88)*coverage*intensity,1.);
 }`);

 // Fine floor spray trails the expanding footprint. Each vertex is a splash
 // born when the front crossed its own patch of wet concrete.
 const spray=program(`
 layout(location=2) in vec4 randoms;
 out float shine;
 void main(){
  vec4 w=wave[gl_InstanceID];
  float radius=-floorY+1.58*randoms.x;
  float age=w.x-radius;
  float life=.07+.32*randoms.y;
  if(age<0. || age>life){
   gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;shine=0.;return;
  }
  float t=age/life;
  float theta=6.2831853*fract(randoms.z+w.w*.3819);
  float strength=.14+.86*randoms.w*randoms.w;
  float spread=sqrt(radius*radius-floorY*floorY)+age*(.6+1.36*strength);
  vec2 ground=vec2(cos(theta),sin(theta))*spread;
  float height=4.*t*(1.-t)*strength*life*.165;
  vec2 point=vec2(ground.x,floorY+height-.084*ground.y);
  float magnify=1.;
  if(ground.y>0.){
   // Match the near half of the splash to the same projected ripple as the
   // water shader. A droplet thrown past the lens leaves the shot below it.
   float depth=ground.y/max(.01,nearWater*(1.+perspective)-perspective*ground.y);
   magnify=1.+perspective*depth;
   point.x=ground.x*magnify;
   point.y=floorY-depth*(eye()/zoom+floorY)+height*min(magnify,3.);
  }
  gl_Position=project(point);
  gl_PointSize=max(1.,size.y*(.0007+.0011*strength)*min(1.7,sqrt(magnify)));
  shine=.58*(.28+.72*randoms.y)*w.z*(1.-t)*min(1.,rain);
 }`,`
 in float shine;
 out vec4 color;
 void main(){
  vec2 c=gl_PointCoord-.5;
  float a=shine*max(0.,1.-3.5*dot(c,c));
  color=vec4(vec3(1.,1.,.87)*a,1.);
 }`);

 let seed=(Number(a.seed)||1337)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function texture(unit,w,h,data,wrap){
  const tx=gl.createTexture();textures.push(tx);
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  return tx;
 }
 const noise=new Uint8Array(256*256*4);
 for(let i=0;i<noise.length;i++)noise[i]=rand()*256;
 texture(1,256,256,noise,gl.REPEAT);
 const plate=texture(0,1,1,null,gl.CLAMP_TO_EDGE),image=new Image();
 image.onload=()=>{
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,plate);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  z.ready=true;
 };
 image.src=new URL('/assets/frente-de-choque/patio.webp',location.href).href;

 const initial=new Float32Array(drops*10),seeds=new Float32Array(drops*4);
 const zoomFor=aspect=>Math.min(1,Math.max(.48,(aspect+.06)/1.08));
 const startZoom=zoomFor(p.width/p.height);
 const top=(.51+.15*(1-startZoom))/startZoom;
 const span=aspect=>Math.max(.61,.5*aspect/zoomFor(aspect)+.06);
 for(let i=0;i<drops;i++){
  const r=rand();
  seeds.set([rand(),r,rand(),rand()],4*i);
  initial.set([(2*rand()-1)*span(p.width/p.height),rand()*(top+.44)-.28,(rand()-.5)*1.62,-1.,0,-.41-.44*r,0,0,0,0],10*i);
 }
 function buffer(data,usage){
  const b=gl.createBuffer();buffers.push(b);
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage);
  return b;
 }
 const properties=buffer(seeds,gl.STATIC_DRAW);
 function bank(data){
  const state=buffer(data,gl.DYNAMIC_COPY);
  function layout(divisor){
   const vao=gl.createVertexArray();arrays.push(vao);
   gl.bindVertexArray(vao);
   // Two vec4s and a vec2 travel through feedback. Only the random seed is static.
   for(let i=0;i<4;i++){
    gl.bindBuffer(gl.ARRAY_BUFFER,i===2?properties:state);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===3?2:4,gl.FLOAT,false,i===2?16:40,[0,16,0,32][i]);
    gl.vertexAttribDivisor(i,divisor);
   }
   gl.bindVertexArray(null);
   return vao;
  }
  return {state,update:layout(0),draw:layout(1)};
 }
 let current=bank(initial),next=bank(initial.byteLength);
 gl.bindBuffer(gl.ARRAY_BUFFER,null);
 const fronts=new Float32Array(maxFronts*4);
 const residue=new Float32Array(maxFronts*3);
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>x*x*(3-2*x);
 let baseline=0,bassFloor=0,prevBass=0,prevPhase=0,lastHit=-Infinity,prevOnset=0,clock=0;
 function listen(a,o){
  const now=a.analysisTime??a.time,dt=Math.min(.1,a.analysisDt??a.dt);
  const r=a.rhythm||{}, bass=clamp(a.bass||0), onset=clamp(r.onset||0);
  const lock=r.phaseConfidence>.32, phase=r.beatPhase||0;
  const pulse=lock&&phase<prevPhase&&r.beatPulse>.12;
  const rise=Math.max(0,bass-prevBass);
  const threshold=Math.max(.048,baseline*1.68);
  const accent=onset>threshold&&(prevOnset<=threshold||onset>prevOnset*1.4);
  const kick=rise>.048&&bass>bassFloor+.046;
  const downbeat=pulse&&(onset>.018||bass>bassFloor+.03);
  const demo=a.audioMode==='demo'&&bass>.17&&prevBass<=.17;
  const gap=lock?Math.min(.29,32/(r.bpm||120)):.20;
  if((accent||kick||downbeat||demo)&&now-lastHit>=gap){
   // A quiet attack can have a sharp leading edge even without much bass.
   const punch=clamp(Math.max(onset*2.2,rise*3.5,demo?.58:0));
   const contrast=clamp((onset-baseline)*6);
   const weight=clamp(.16+.48*bass+.28*punch+.24*Math.max(0,bass-bassFloor)+.20*contrast+.14*(r.energy||0)+(a.audioMode==='demo'?.19:0));
   const force=weight*(o.force??1);
   const speed=(.66+.44*punch+.2*(r.confidence>.4?clamp((r.bpm-70)/100):weight))*(o.propagation??1);
   // Even the softest attack has a path from the emitter to the foreground.
   // Invert the radius law so slow waves keep their wake through that crossing.
   const range=.72+.32*force**1.6;
   const arrival=2*range/speed*(1/Math.sqrt(1-cameraDepth/range)-1);
   const lifetime=Math.max(arrival+1.15,1.66+1.32*Math.sqrt(force)+.58*range/speed);
   z.waves.push({id:++z.launched,born:clock,speed,range,force,arrival,lifetime,radius:0});
   // Start fading the oldest front two attacks before its slot is needed.
   if(z.waves.length>=maxFronts-1)z.waves[z.waves.length-maxFronts+1].release??=now;
   if(z.waves.length>maxFronts)z.waves.shift();
   lastHit=now;
  }
  baseline+=(onset-baseline)*-Math.expm1(-dt*4);
  bassFloor+=(bass-bassFloor)*-Math.expm1(-dt*5);
  prevPhase=phase;prevBass=bass;prevOnset=onset;
 }
 const camera=z.camera=new Float32Array([0,0,1,0]);
 const shutter=new Float32Array(2);
 function advance(now,dt,realDt,aspect,reduced){
  let x=0,y=0,roll=0,recoil=0;
  let count=0,flash=0;
  for(const w of z.waves){
   const age=clock-w.born;
   const u=age/w.lifetime;
   if(u>=1)continue;
   const previous=w.radius, travel=age*w.speed/w.range;
   // Same initial velocity with a much longer approach to the limiting radius.
   w.radius=w.range*(1-1/(1+.5*travel)**2);
   const crowded=w.release==null?1:1-ease(clamp((now-w.release)/.32));
   const strength=Math.sqrt(w.force)*crowded;
   const power=strength*(1-ease(clamp((travel-.38)/1.55)))*(1-ease(clamp((u-.5)*2)));
   // Interpolate the crossing within this frame. Mount vibrations decay in
   // real seconds independently of the speed at which the next wave travels.
   const veil=strength*(1-ease(clamp((u-.15)/.85)));
   if(!reduced && previous<cameraDepth && w.radius>=cameraDepth){
    w.hitAge=realDt*(w.radius-cameraDepth)/(w.radius-previous);
    // Derivative of the expansion law at the lens. A slower front still
    // nudges the camera even after its spray has subsided.
    const arrivalSpeed=w.speed*(1-cameraDepth/w.range)**1.5;
    w.kick=Math.min(1.35,veil*arrivalSpeed/.54);
   }else if(w.hitAge!=null)w.hitAge+=realDt;
   if(!reduced && w.hitAge!=null && w.hitAge<.56){
    const t=w.hitAge, side=Math.sin(2.4*w.id+.17);
    const impulse=w.kick*Math.exp(-8.9*t)*(1-ease(clamp((t-.38)/.18)));
    const shock=impulse*(1-Math.exp(-135*t));
    y-=shock*(.019*Math.sin(47*t)+.005*Math.sin(119*t));
    x+=shock*side*(.011*Math.sin(59*t)+.0035*Math.sin(97*t));
    roll+=shock*side*.014*Math.sin(36*t);
    recoil+=shock*(.046+.012*Math.sin(45*t));
   }
   const erosion=ease(clamp((u-.20)/.68));
   residue[count*3]=veil;
   residue[count*3+1]=erosion;
   residue[count*3+2]=(.30+.70*Math.sqrt(w.force))*crowded*(1-ease(clamp((age-w.arrival)/1.1)));
   flash=Math.max(flash,w.force*Math.exp(-age*23));
   fronts[count*4]=w.radius;fronts[count*4+1]=previous;
   fronts[count*4+2]=power;fronts[count*4+3]=w.id;
   z.waves[count++]=w;
  }
  z.waves.length=count;
  // Limit combined shocks without accumulating drift. Keep the image edges
  // outside the sensor as the tripod rocks, also in portrait orientation.
  x=.014*Math.tanh(x/.014)*Math.min(1,aspect);
  y=.022*Math.tanh(y/.022);
  roll=.012*Math.tanh(roll/.012)*Math.min(1,aspect,2/aspect);
  const crop=1+Math.max(.062*Math.tanh(recoil/.062),
   2*Math.abs(y)+aspect*Math.abs(roll),(2*Math.abs(x)+Math.abs(roll))/aspect);
  const exposure=!reduced&&realDt>0&&dt>0?Math.min(.3,.003/realDt):0;
  shutter[0]=(x-camera[0])*exposure;shutter[1]=(y-camera[1])*exposure;
  camera[0]=x;camera[1]=y;
  camera[2]=Math.cos(roll)*crop;camera[3]=Math.sin(roll)*crop;
  return flash;
 }
 z.frame=(p,a)=>{
  const o=a.presetParams||{},dt=Math.max(0,Math.min(a.dt??.016,.12));
  const rain=o.rainfall??1, scale=a.shaderScale??1;
  const w=Math.max(1,Math.round(p.width*scale)),h=Math.max(1,Math.round(p.height*scale));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
  gl.viewport(0,0,w,h);
  clock+=dt;
  // A redraw of the paused stage is not a new attack.
  if(dt>0)listen(a,o);
  const flash=advance(a.analysisTime??a.time,dt,a.analysisDt??dt,w/h,a.reducedMotion);
  function use({pr,u}){
   gl.useProgram(pr);
   if(u.size)gl.uniform2f(u.size,w,h);
   if(u.camera)gl.uniform4fv(u.camera,camera);
   if(u.shutter)gl.uniform2fv(u.shutter,shutter);
   if(u.zoom)gl.uniform1f(u.zoom,zoomFor(w/h));
   if(u.time)gl.uniform1f(u.time,clock);
   if(u.rain)gl.uniform1f(u.rain,rain);
   if(u.wave){
    gl.uniform1i(u.count,z.waves.length);
    gl.uniform4fv(u.wave,fronts);
   }
   return u;
  }
  const sim=use(physics);
  gl.uniform1f(sim.dt,dt);gl.uniform1f(sim.span,span(w/h));
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.bindVertexArray(current.update);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,next.state);
  gl.beginTransformFeedback(gl.POINTS);
  gl.drawArrays(gl.POINTS,0,drops);
  gl.endTransformFeedback();
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.bindVertexArray(null);
  const swap=current;current=next;next=swap;

  const q=use(scene);
  gl.uniform1i(q.yard,0);gl.uniform1i(q.noiseMap,1);
  gl.uniform3fv(q.residue,residue);
  gl.uniform1f(q.flash,flash*(a.reducedMotion?(a.presetParams?.shockReducedFlash??.28):1));
  gl.uniform1f(q.vapor,o.condensation??1);
  gl.uniform1f(q.plateReady,z.ready?1:0);
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(rain>0){
   use(streaks);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE);
   gl.bindVertexArray(current.draw);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(drops*rain*.5));
   if(z.waves.length){
    use(spray);gl.bindVertexArray(current.update);
    gl.drawArraysInstanced(gl.POINTS,0,Math.round(16000*rain),z.waves.length);
   }
   gl.bindVertexArray(null);gl.disable(gl.BLEND);
  }
  z.frames++;
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
 s.dispose=()=>{
  image.onload=null;
  for(const vao of arrays)gl.deleteVertexArray(vao);
  for(const b of buffers)gl.deleteBuffer(b);
  for(const t of textures)gl.deleteTexture(t);
  for(const pr of programs)gl.deleteProgram(pr);
  canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
}
s.shock.frame(p,a);
