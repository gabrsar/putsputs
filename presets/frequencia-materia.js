// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Da frequência à matéria · each fluorescent peak keeps its address in the mesh.
/* global p, a, s */
if(!s.matter){
 const score=createScore();
 const renderer=createRenderer(score);
 s.matter=score;
 s.draw=renderer.draw;
 s.dispose=renderer.dispose;
}
s.matter.advance(a);
s.draw(p,a);

function createScore(){
 const cols=48,rate=10,rows=121;
 const waves=new Float32Array([10,10,10]),forces=new Float32Array(3);
 const clamp=x=>Math.min(1,Math.max(0,x));
 const follow=(x,y,dt,rise,fall)=>x+(y-x)*-Math.expm1(-dt/(y>x?rise:fall));
 const levels=new Float32Array(cols),peaks=new Float32Array(cols);
 const edges=Float32Array.from({length:cols+1},(_,i)=>180*Math.pow(90,i/cols)-145);
 // Each texel holds bar height, peak, instantaneous energy and release variation.
 const data=new Float32Array(cols*rows*4);
 const score={cols,rows,rate,data,advance,head:0,elapsed:0,opening:null,dissolve:null,
  drift:0,low:0,bass:0,mid:0,high:0,waves,forces,spin:0};
 let quiet=0,playing=false;
 function advance(a){
  const rhythm=a.rhythm||{},dt=Math.max(0,a.dt??1/60),audioDt=a.analysisDt??dt;
  const fft=a.spectrum,hz=a.binHz||23.4375;
  const bass=a.bass||0,mid=a.mid||0,high=a.treble||0;
  const active=Math.max(a.level||0,bass,mid,high)>.001;
  if(active)playing=true;
  quiet=active?0:quiet+audioDt;
  // Wait for the first sound. A rest during playback lets the particles coast.
  const travel=playing?dt*Math.exp(-Math.max(0,quiet-.32)*1.65):0;
  score.elapsed+=travel;
  const accent=rhythm.phaseConfidence>.3?rhythm.beatPulse>.21:rhythm.onset>.14;
  if(score.opening===null&&score.elapsed>=4.8&&(accent||score.elapsed>=5.45))score.opening=score.elapsed;
  score.age=score.opening===null?0:score.elapsed-score.opening;
  if(score.dissolve===null&&score.age>=8.55&&(accent||score.age>=9.2))score.dissolve=score.age;
  score.decay=score.dissolve===null?0:score.age-score.dissolve;
  score.drift+=travel+dt*(playing ? .075 : 0);
  score.spin+=travel*(.052+.26*mid);
  const sub=fft?.length?fft[Math.min(fft.length-1,Math.round(54/hz))]:bass;
  score.low=follow(score.low,clamp(sub),audioDt,.14,.42);
  score.bass=follow(score.bass,clamp(bass),audioDt,.046,.21);
  score.mid=follow(score.mid,clamp(mid*1.4),audioDt,.09,.24);
  score.high=follow(score.high,clamp(high*2.4),audioDt,.022,.13);
  const hit=active?clamp(Math.max(rhythm.onset||0,(rhythm.beatPulse||0)*.72)):0;
  // Keep earlier wavefronts travelling when another attack arrives.
  for(let i=0;i<waves.length;i++)waves[i]+=dt;
  if(hit>.14&&waves[0]>.34){
   waves.copyWithin(1,0,2);forces.copyWithin(1,0,2);
   waves[0]=0;forces[0]=hit;
  }
  // Only the leading row listens to the FFT. Seal it before moving to a new address.
  const head=Math.min(rows-1,Math.max(0,Math.ceil(score.age*rate-1e-6)));
  for(let j=score.head+1;j<=head;j++)data.copyWithin(j*cols*4,(j-1)*cols*4,j*cols*4);
  score.head=head;
  if(score.age>=(rows-1)/rate)return;
  for(let i=0;i<cols;i++){
   const u=i/(cols-1);
   let energy=0;
   if(active&&fft?.length){
    const lo=edges[i]/hz,hi=Math.min(fft.length,edges[i+1]/hz);
    for(let k=Math.floor(lo);k<hi;k++){
     energy+=fft[k]*fft[k]*(Math.min(k+1,hi)-Math.max(k,lo));
    }
    energy=Math.sqrt(energy/Math.max(.001,hi-lo));
   }
   // A still, low-current display before playback. No synthetic beats.
   if(!playing){
    const arch=(x,w)=>Math.exp(-((u-x)**2)/(w*w));
    levels[i]=.09+(.34*arch(.22,.135)+.48*arch(.53,.12)+.24*arch(.81,.08))*(.83+.17*Math.cos(i*2.1));
    peaks[i]=levels[i]+.048;
   }else{
    const target=clamp(energy*(.94+.55*u)+.24*Math.max(0,energy-(u<.3?bass:mid)));
    levels[i]=follow(levels[i],target,audioDt,.032,.11);
    peaks[i]=Math.max(levels[i],peaks[i]-audioDt*(score.opening===null ? .64 : 1.72));
   }
   const at=4*(head*cols+i);
   data[at]=levels[i];data[at+1]=peaks[i];data[at+2]=energy;
   data[at+3]=.5+.5*Math.sin(i*.59+head*.22+1.7*Math.cos(i*.27-head*.16));
  }
 }
 return score;
}

function createRenderer(m){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false});
 if(!gl)throw Error('Da frequência à matéria requer WebGL 2.');
 const {cols,rows,rate}=m;
 const releaseStart=5.65;
 const header=`#version 300 es
 precision highp float;
 precision highp int;
 precision highp sampler2D;
 const int W=${cols}, H=${rows};
 const float rate=${rate}.0;
 uniform sampler2D spectrum;
 uniform vec2 size;
 uniform int head;
 uniform float age,decay,drift,spin,seed,motion;
 uniform vec4 audio;
 uniform vec3 waves,forces;
 float sat(float x){return clamp(x,0.,1.);}
 float tilt(){return smoothstep(0.,3.,age);}
 float violet(){return smoothstep(.9,7.5,decay);}
 float scale(){return max(.58,min(size.y/680.,size.x/890.));}
 mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 `;
 const material=`
 vec4 readCell(ivec2 cell){return texelFetch(spectrum,cell,0);}
 // Positive Y points up. The glass and every vertex use the same optical axis.
 float barHeight(){return .55*min(1.,.38+.66*size.x/size.y);}
 float base(){return mix(-.48*barHeight(),-.626,tilt());}
 float halfWidth(){return mix(.398,.84,tilt());}
 float stamp(int row){return min(age,float(row)/rate);}
 vec3 ridge(ivec2 cell,vec4 sampleData){
  float x=float(cell.x)*2./float(W-1)-1.;
  float t=stamp(cell.y),q=tilt();
  float depth=max(0.,min(age,float(H-1)/rate)-t)*q;
  float lift=smoothstep(1.,7.,decay);
  float perspective=1./(1.+depth*mix(.51,.19,lift));
  float cap=sampleData.y;
  float altitude=mix(cap,.67*sampleData.x+.33*cap,q);
  float bank=abs(x)*abs(x);
  float fold=.5+.5*sin(9.*x+2.*sin(t*1.6)+1.8*t);
  float relief=.055+.49*altitude*altitude+.20*altitude*fold+.17*bank*(.4+fold);
  float height=mix(barHeight()*(cap+.032),relief,q);
  vec2 xy=vec2(halfWidth()*x,base()+height);
  xy.x+=.068*q*motion*sin(.64*drift+.38*depth);
  xy.y+=q*motion*x*.048*sin(.52*drift);
  xy.y=mix(.295+.17*lift,xy.y,perspective);
  xy.x*=perspective;
  return vec3(xy,1.-perspective);
 }
 vec3 wireColor(float x,float v){
  vec3 ice=mix(vec3(.06,1.,.78),vec3(.055,.67,1.),tilt());
  vec3 blue=mix(ice,vec3(.18,.25,1.),smoothstep(.12,.96,v+.2*x));
  return mix(blue,vec3(.63,.22,1.),violet());
 }
 `;
 const glass=header+material+`
 flat out vec4 bar;
 out vec2 local;
 void main(){
  int i=gl_VertexID/6,k=gl_VertexID%6;
  vec2 corner=vec2(k==1||k==2||k==4?1.:-1.,k==0||k==1||k==3?0.:1.);
  bar=readCell(ivec2(i,head));
  float unit=2.*halfWidth()/float(W-1);
  float u=float(i)*2./float(W-1)-1.;
  float x=halfWidth()*u+.068*tilt()*motion*sin(.64*drift);
  local=vec2(corner.x*1.6,mix(-.11,1.13,corner.y));
  float y=base()+local.y*barHeight()+tilt()*motion*u*.048*sin(.52*drift);
  gl_Position=vec4(2.*vec2(x+unit*local.x,y),0.,1.);
 }`;
 const phosphor=header+`
 flat in vec4 bar;
 in vec2 local;
 out vec4 color;
 void main(){
  const float segments=24.;
  float y=local.y*segments;
  float row=clamp(floor(y),0.,segments-1.);
  float edge=abs(local.x),dy=abs(y-row-.5);
  vec2 pixels=vec2(1.26*size.x/float(W),.55*size.y/segments);
  vec2 d=(vec2(edge,dy)-vec2(.375,.348))*pixels;
  float dist=min(max(d.x,d.y),0.)+length(max(d,0.));
  float fill=1.-smoothstep(-1.1,.38,dist);
  float lit=smoothstep(-.64,.18,bar.x*segments-row);
  float hot=exp(-dy*dy*12.);
  vec3 mint=mix(vec3(.015,.68,.64),vec3(.18,1.,.63),local.y);
  mint+=vec3(.17,.17,.18)*hot;
  float spread=exp(-3.6*edge*edge)*smoothstep(-.14,.04,local.y)*(1.-smoothstep(bar.x,bar.x+.11,local.y));
  vec3 glow=vec3(.012,.18,.155)*spread;
  vec3 light=fill*mix(vec3(.009,.042,.041),mint,lit)+glow;
  color=vec4(light*(1.-smoothstep(.08,.63,tilt())),1.);
 }`;
 const surface=header+material+`
 out vec2 grid;
 out vec4 record;
 out float fog;
 void main(){
  ivec2 cell=ivec2(gl_VertexID%W,gl_VertexID/W);
  grid=vec2(cell);
  record=readCell(cell);
  vec3 pos=ridge(cell,record);
  fog=pos.z;
  gl_Position=vec4(pos.xy*2.,pos.z,1.);
 }`;
 const network=header+`
 in vec2 grid;
 in vec4 record;
 in float fog;
 out vec4 color;
 void main(){
  float x=grid.x/float(W-1),z=grid.y/float(H-1);
  float delay=2.7*z+record.w*1.65;
  float faces=1.-smoothstep(.0,2.1,decay-.47*delay);
  float wire=1.-smoothstep(1.,2.55,decay-delay);
  vec2 width=max(fwidth(grid),vec2(.0001));
  vec2 d=abs(fract(grid+.5)-.5)/width;
  float px=min(d.x,d.y);
  float filament=1.-smoothstep(.18*scale(),.82*scale()+.54,px);
  float halo=.19*exp(-1.55*px/scale());
  float power=1.-fog;
  float mist=smoothstep(.12,.75,power);
  vec3 rgb=mix(vec3(.065,.82,1.),vec3(.104,.29,1.),sat(fog*1.15+.1*x));
  rgb=mix(rgb,vec3(.50,.16,1.),violet());
  vec3 panel=vec3(.005,.022,.062)+vec3(.008,.115,.22)*record.x*record.x;
  panel+=rgb*.087*pow(1.-fog,2.)*(.5+.5*cos(grid.y*.82));
  float leading=exp(-1.36*(float(head)-grid.y));
  rgb=mix(rgb,vec3(.27,1.,.91),.68*leading);
  float intensity=(.46+.68*record.x+.39*leading)*(.25+.75*mist);
  vec3 ink=rgb*(filament+halo)*intensity*wire;
  float visible=smoothstep(.06,.62,tilt());
  color=vec4((ink+panel*faces)*visible,faces*visible);
 }`;
 // Each texel emits one identifiable vertex. Its fine grains separate only once
 // the local wire has evaporated, inheriting its position, level and colour.
 const points=header+material+`
 uniform int mist;
 out vec3 ink;
 out vec4 shape;
 vec4 random4(uint id){
  uvec4 v=id*uvec4(1597334677u,3812015801u,2798796415u,1979697957u)+uint(seed);
  v^=v>>16u;v*=2246822519u;v^=v>>13u;v*=3266489917u;v^=v>>16u;
  return vec4(v)*(1./4294967296.);
 }
 void main(){
  int id=gl_VertexID;
  ivec2 cell=ivec2(id%W,id/W);
  vec2 uv=vec2(cell)/vec2(W-1,H-1);
  vec4 sampleData=readCell(cell);
  vec3 pos=ridge(cell,sampleData);
  float delay=2.7*uv.y+1.65*sampleData.w;
  float shed=smoothstep(1.,2.55,decay-delay);
  float release=smoothstep(${releaseStart}+delay*.37,10.8+delay*.36,decay);
  float focus=1.-pos.z;
  float marker=exp(-7.5*(age-stamp(cell.y)));
  float newborn=marker*(1.-smoothstep(.0,1.8,age));
  float dispersal=smoothstep(.012,.46,release);
  bool grain=gl_InstanceID>0;
  if(grain&&dispersal==0.){
   gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;return;
  }
  vec4 rnd=random4(uint(id+1+gl_InstanceID*W*H));
  vec4 dust=random4(uint(id+177+gl_InstanceID*W*H)*733u);
  float a=sampleData.x,b=sampleData.y;
  float charge=.55*a+.45*sampleData.z;
  vec3 hue=wireColor(uv.x,pos.z);
  vec3 col=mix(hue,vec3(.79,1.,.78),newborn);
  float light=mix(.64,1.24,charge)*mix(.30,1.,focus);
  light=mix(light,1.19,newborn);
  light*=mix(marker,1.,smoothstep(.0,.34,tilt()));
  light*=mix(.92,.31,smoothstep(.15,.95,tilt())*(1.-shed));
  light+=.45*marker*tilt()*(1.-smoothstep(.0,2.,decay));
  float diameter=scale()*(1.65+1.5*focus+1.18*charge+1.6*shed);
  float glint=0.;
  if(release>0.){
   // Uncurl the sampled sheet around its centre. The two sides of a fold
   // shear at different rates, carrying the recorded ridges into spiral arms.
   vec2 v=2.*uv-1.;
   v+=(rnd.xy-.5)*vec2(.085,.047);
   v*=sqrt(max(vec2(.1),1.-.5*v.yx*v.yx));
   float r=length(v),theta=atan(v.y,v.x);
   float arm=theta+.38*sin(r*5.+.24*drift)+.18*sin(8.*r-.17*drift);
   float winding=theta-.46*sin(2.*arm)-.044*sin(4.*arm)+4.45*r;
   winding+=spin+.42*sin(2.6*r+spin*.8)+.13*motion*sin(3.*theta+.61*drift);
   vec3 distanceToFront=vec3(r)-waves*1.12;
   float kick=dot(forces,exp(-55.*distanceToFront*distanceToFront));
   float speed=.23*drift+.2*rnd.x;
   float scatter=.016+.055*r+.50*pow(dust.w,4.);
   vec3 offset=(dust.xyz+rnd.yzw-1.)*scatter;
   float pulse=motion*(.105*audio.x+.075*audio.y+.039*kick);
   float radius=(r*(.91+pulse)+.12*(charge-.47)+.018*sin(arm*4.+speed));
   float layer=(.08+.17*r)*sin(theta*3.+r*5.+speed*.65);
   vec3 cloud=vec3(radius*cos(winding),radius*sin(winding),layer+.19*(b-.52));
   cloud+=offset;
   // Advect neighbouring grains through the same currents. Local eddies
   // continue to drift in a rest, after the percussive impulse has settled.
   vec3 field=sin(cloud.yzx*5.7+vec3(.2,1.4,2.1)+speed);
   cloud+=motion*(.035+.058*audio.z)*field;
   cloud+=motion*vec3(.018,.035,.018)*sin(field.zxy*3.3+drift*.47+cloud.zxy*7.);
   cloud.yz=rotate(.945+.21*sin(spin*.66))*cloud.yz;
   cloud.xy=rotate(.29+.27*sin(spin*.74))*cloud.xy;
   float lens=1./max(.58,1.+cloud.z*.32);
   float ratio=size.x/size.y;
   vec2 plane=cloud.xy*lens*vec2(.518,.608);
   plane=rotate(1.5707963*(1.-smoothstep(.56,1.12,ratio)))*plane;
   pos.xy=mix(pos.xy,plane,release);
   pos.z=mix(pos.z,cloud.z*.34,release);
   float twinkle=.5+.5*sin(6.283*rnd.w+drift*(1.45+4.7*dust.x));
   float fire=pow(twinkle,12.)*(.16+audio.w*1.08);
   float flash=kick*smoothstep(.35,.98,rnd.z);
   glint=smoothstep(.944,1.,rnd.z)*(.25+fire+flash)*release;
   float hot=smoothstep(.76,1.,rnd.z);
   float tint=.5+.5*sin(3.*theta+6.*r+spin*.75+.48*field.x);
   vec3 violetInk=mix(vec3(.125,.13,1.),vec3(.84,.12,.94),tint);
   violetInk=mix(violetInk,vec3(.51,.42,1.),rnd.y*.69);
   violetInk=mix(violetInk,vec3(1.,.91,1.),sat(.41*hot+.28*fire+.6*glint));
   col=mix(col,violetInk,release);
   float sparkle=(.13+.34*rnd.z+.77*hot+.68*fire+.68*flash)*(.69+.49*charge);
   light=mix(light,sparkle*lens,release);
   diameter=mix(diameter,scale()*(.67+1.32*rnd.z+.94*hot+1.67*glint)*lens,release);
   if(grain)light*=dispersal*.70;
   light*=mix(1.,min(1.,size.y/420.),release);
  }
  // The peak markers shrink horizontally, retaining their luminous centre.
  float span=newborn*.72*size.x*.796/float(W-1);
  float wide=max(diameter,span);
  float h=mix(diameter,max(1.55,3.1*scale()),newborn);
  float width=ceil(max(wide*1.4,h*(3.9+glint*4.)));
  if(mist==1){
   width=scale()*mix(45.,70.+135.*dust.z,release)*.25;
   light*=mix(.065*focus,.052,release);
  }
  shape=vec4(wide,h,width,glint);
  ink=col*light;
  gl_PointSize=width;
  gl_Position=vec4(2.*pos.xy,pos.z-.0006,1.);
 }`;
 const light=header+`
 uniform int mist;
 in vec3 ink;
 in vec4 shape;
 out vec4 color;
 void main(){
  vec2 uv=gl_PointCoord-.5;
  float radius=dot(uv,uv);
  if(mist==1){
   color=vec4(ink*max(0.,exp(-18.*radius)-.0112),1.);return;
  }
  vec2 p=abs(uv)*shape.z;
  p.x=max(0.,p.x-.5*max(0.,shape.x-shape.y));
  float d=length(p)/max(.8,shape.y);
  float aa=.48/max(.8,shape.y);
  float glow=.26*exp(-2.9*d*d)+.08*exp(-.93*d*d);
  float kernel=1.-smoothstep(.32-aa,.48+aa,d);
  float star=shape.w*exp(-min(p.x,p.y)*2.2-d*.78);
  color=vec4(ink*(glow+kernel+star),1.);
 }`;
 const fullscreen=header+`
 out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
 }`;
 const atmosphere=header+`
 in vec2 uv;
 uniform sampler2D air;
 out vec4 color;
 void main(){
  vec3 glow=texture(air,uv).rgb;
  vec2 p=uv-.5;
  vec3 sky=mix(vec3(.004,.019,.021),vec3(.007,.031,.078),tilt());
  sky=mix(sky,vec3(.037,.009,.072),violet());
  sky*=.12+.88*exp(-6.*dot(p,p));
  color=vec4(sky+glow/(1.+glow*.92),1.);
 }`;
 function build(){
  const programs=[];
  function link(vertex,fragment){
   const id=gl.createProgram();
   for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);gl.attachShader(id,shader);gl.deleteShader(shader);
   }
   gl.linkProgram(id);
   const spec={id,u:{}};
   programs.push(spec);
   return spec;
  }
  const bars=link(glass,phosphor),terrain=link(surface,network);
  const stars=link(points,light),sky=link(fullscreen,atmosphere);
  for(const {id,u} of programs){
   if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
    const errors=gl.getAttachedShaders(id).map(shader=>gl.getShaderInfoLog(shader)).join(' ');
    throw Error(errors.trim()||gl.getProgramInfoLog(id));
   }
   for(let i=0;i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);i++){
    const {name}=gl.getActiveUniform(id,i);
    u[name]=gl.getUniformLocation(id,name);
   }
  }
  const indices=new Uint16Array((rows-1)*(cols-1)*6);
  for(let j=0,k=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
   const id=j*cols+i;
   indices[k++]=id;indices[k++]=id+1;indices[k++]=id+cols;
   indices[k++]=id+cols;indices[k++]=id+1;indices[k++]=id+cols+1;
  }
  const mesh=gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  function texture(unit,filter){
   const t=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   return t;
  }
  const history=texture(0,gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,cols,rows);
  const haze=texture(1,gl.LINEAR),frame=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,haze,0);
  gl.useProgram(sky.id);gl.uniform1i(sky.u.air,1);
  let w=0,h=0,uploaded=0;
  function render(p,a){
   const width=Math.max(1,Math.round(p.width*(a.shaderScale??1)));
   const height=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
   const sw=Math.ceil(width/4),sh=Math.ceil(height/4);
   if(width!==w||height!==h){
    canvas.width=w=width;canvas.height=h=height;
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   }
   function use({id,u}){
    gl.useProgram(id);
    gl.uniform2f(u.size,w,h);gl.uniform1i(u.head,m.head);
    gl.uniform1f(u.age,m.age);gl.uniform1f(u.decay,m.decay);
    gl.uniform1f(u.drift,m.drift);gl.uniform1f(u.spin,m.spin);
    gl.uniform1f(u.motion,a.reducedMotion ? (a.presetParams?.matterReducedMotion??.32) : 1);
    gl.uniform1f(u.seed,a.seed??1337);
    const bass=a.presetParams?.matterBass??1,spark=a.presetParams?.matterSpark??1;
    gl.uniform4f(u.audio,m.low*bass,m.bass*bass,m.mid,m.high*spark);
    gl.uniform3fv(u.waves,m.waves);gl.uniform3fv(u.forces,m.forces);
   }
   const count=(m.head+1)*cols;
   if(uploaded<=m.head){
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,uploaded,cols,m.head-uploaded+1,gl.RGBA,gl.FLOAT,m.data,uploaded*cols*4);
    uploaded=m.age>=(rows-1)/rate?rows:m.head;
   }
   gl.disable(gl.DEPTH_TEST);
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.viewport(0,0,sw,sh);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   use(stars);gl.uniform1i(stars.u.mist,1);
   gl.drawArrays(gl.POINTS,0,count);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.viewport(0,0,w,h);
   gl.disable(gl.BLEND);
   gl.clear(gl.DEPTH_BUFFER_BIT);
   use(sky);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.enable(gl.BLEND);
   if(m.head&&m.decay<7){
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    use(terrain);
    gl.drawElements(gl.TRIANGLES,m.head*(cols-1)*6,gl.UNSIGNED_SHORT,0);
   }
   gl.blendFunc(gl.ONE,gl.ONE);
   gl.disable(gl.DEPTH_TEST);
   if(m.age<2){
    use(bars);gl.drawArrays(gl.TRIANGLES,0,6*cols);
   }
   use(stars);gl.uniform1i(stars.u.mist,0);
   gl.drawArraysInstanced(gl.POINTS,0,count,m.decay>releaseStart?6:1);
   if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
   else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
  }
  return {render,dispose(){
   for(const {id} of programs)gl.deleteProgram(id);
   gl.deleteTexture(history);gl.deleteTexture(haze);
   gl.deleteFramebuffer(frame);gl.deleteBuffer(mesh);
  }};
 }
 let gpu=build();
 function lost(event){event.preventDefault();}
 function restore(){gpu=build();}
 canvas.addEventListener('webglcontextlost',lost);
 canvas.addEventListener('webglcontextrestored',restore);
 return {draw(p,a){if(!gl.isContextLost())gpu.render(p,a);},dispose(){
  canvas.removeEventListener('webglcontextlost',lost);
  canvas.removeEventListener('webglcontextrestored',restore);
  gpu.dispose();
 }};
}
