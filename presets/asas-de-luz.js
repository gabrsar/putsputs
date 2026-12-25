// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Asas de luz · um único tecido musical.
// A mesma amostra é fio, vértice de uma superfície e ponto em voo.
/* global p, a, s */
if(!s.stage){
 s.stage=createStage();
 s.dispose=s.stage.dispose;
}
s.stage.draw(p,a);

function createStage(){
 const {sin,cos,exp,tanh,sqrt,floor,min,max,abs,PI}=Math;
 const clamp=x=>min(1,max(0,x)),mix=(x,y,t)=>x+(y-x)*t;
 const smooth=(a,b,t)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
 const cols=105,rows=40,count=cols*rows,stride=4*count;
 const seam=5.69,unweave=15.14,airborne=17.2;
 // One physical address per (sample time, log-frequency bin). No ring
 // overwrite and no target cloud. The three planes below are a single texture.
 // xyz + horizontal bond, RGB + depth bond, thread light / node size / light / face extent.
 const mesh=new Float32Array(3*stride);
 const recorded=new Float32Array(count*4);
 const births=Float64Array.from({length:rows},(_,i)=>seam+i*30/126);
 const samples=new Float32Array(31*rows);
 const envelope=new Float32Array(28);
 const history=new Float32Array(64*3);
 const directions=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  // A sub-interval offset breaks up the sampling lattice. It never chooses a destination.
  directions[i*2]=(i*.7548776662467)%1-.5;
  directions[i*2+1]=(i*.569840290998)%1-.5;
 }
 let filled=0,previous=-1,lastTick=-Infinity,firstTick=0;
 let wingClock=0,clock=0,started=false,offset=0,delayOrigin=0,cycle=0;
 let quietFor=0,gate=1,still=0;
 const header=`#version 300 es
 precision highp float;
 precision highp int;
 precision highp sampler2D;
 uniform vec2 size;
 uniform float open,scale,fade;
 vec4 position(vec2 xy){return vec4(xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}
 `;
 const background=`
 out vec2 uv;
 void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;gl_Position=position(p);
 }`;
 const reduce=`
 uniform sampler2D filaments;
 out vec4 result;
 void main(){
  vec2 q=gl_FragCoord.xy/ceil(size*.25),d=1./size;
  // Four bilinear taps integrate a 4 x 4 block, including subpixel threads.
  vec3 c=texture(filaments,q+d).rgb+texture(filaments,q-d).rgb
        +texture(filaments,q+vec2(d.x,-d.y)).rgb+texture(filaments,q+vec2(-d.x,d.y)).rgb;
  result=vec4(c*.25,1.);
 }`;
 const diffusion=`
 uniform sampler2D lightMap;
 out vec4 result;
 vec3 scatter(vec2 q,float radius){
  float lod=max(0.,log2(radius*.27));
  vec2 d=vec2(radius*.69)/size;
  vec3 c=textureLod(lightMap,q,lod).rgb*.28;
  c+=.18*(textureLod(lightMap,q+d,lod).rgb+textureLod(lightMap,q-d,lod).rgb+
          textureLod(lightMap,q+vec2(d.x,-d.y),lod).rgb+textureLod(lightMap,q+vec2(-d.x,d.y),lod).rgb);
  return c;
 }
 void main(){
  vec2 q=gl_FragCoord.xy/ceil(size*.25);
  vec3 nearLight=scatter(q,scale*2.8),farLight=scatter(q,scale*10.);
  vec3 air=scatter(q,scale*30.);
  result=vec4(nearLight*.72+farLight*.78+air*.44,1.);
 }`;
 const sky=`
 uniform sampler2D filaments,atmosphere;
 in vec2 uv;out vec4 result;
 void main(){
  vec2 q=(uv-vec2(.5,.36+.145*open))*vec2(1.,min(1.65,size.y/size.x));
  vec3 glow=mix(vec3(5,14,35),vec3(26,9,31),fade);
  vec3 bg=mix(glow,vec3(1,2,8),smoothstep(.0,.73,length(q)))/255.;
  vec2 st=gl_FragCoord.xy/size;
  vec3 focus=texture(filaments,st).rgb,halo=texture(atmosphere,st).rgb;
  // Keep the colored penumbra while the brightest crossings go white.
  vec3 light=(focus+halo*vec3(.96,1.,1.06))*1.6;
  vec3 shoulder=max(light-.8,0.);
  result=vec4(bg+min(light,.8)+shoulder/(1.+4.*shoulder),1.);
 }`;
 // All primitives fetch exactly the same deformed position before projection.
 const geometry=`
 uniform sampler2D cloth;
 uniform int primitive,steps;
 const int W=${cols},H=${rows};
 const float horizon=.133;
 out vec3 ink;
 out float across,thickness;
 vec4 vertex(ivec2 ij){return texelFetch(cloth,ij,0);}
 vec4 dye(ivec2 ij){return texelFetch(cloth,ij+ivec2(0,H),0);}
 vec4 weight(ivec2 ij){return texelFetch(cloth,ij+ivec2(0,2*H),0);}
 vec3 project(vec3 p){
  return vec3(vec2(.5,horizon)+p.xy/(1.+p.z),1.65*p.z/(1.+p.z)-.72);
 }
 vec4 screen(vec3 p){return vec4(p.x*2.-1.,1.-2.*p.y,p.z,1.);}
 vec3 curve(vec3 a,vec3 b,vec3 c,vec3 d,float t){
  return b+.5*t*(c-a+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
 }
 void main(){
  int id=gl_VertexID;
  across=0.;thickness=1.;gl_PointSize=1.;ink=vec3(0.);
  gl_Position=vec4(-3.,-3.,0.,1.);
  if(primitive==3){
   ivec2 ij=ivec2(id%W,id/W);
   vec4 w=weight(ij);
   if(w.z<.002)return;
   vec3 p=project(vertex(ij).xyz);
   p.z-=.004;
   gl_Position=screen(p);
   gl_PointSize=max(2.,w.y*scale*6.);
   ink=dye(ij).rgb*w.z;
   return;
  }
  int tri=id%6;
  vec2 corner=vec2(tri==1||tri==4||tri==5?1.:0.,tri==2||tri==3||tri==5?1.:0.);
  if(primitive==0){
   int cell=id/6;
   ivec2 ij=ivec2(cell%(W-1),cell/(W-1));
   ivec2 right=ij+ivec2(1,0),next=ij+ivec2(0,1);
   float cover=min(weight(next).w,weight(next+ivec2(1,0)).w);
   if(cover<.001)return;
   vec3 a=vertex(ij).xyz,b=vertex(right).xyz,c=vertex(next).xyz,d=vertex(next+ivec2(1,0)).xyz;
   // The free boundary walks across the cell. The face physically contracts
   // to its attached edge before the remaining connections can come apart.
   float v=corner.y*cover;
   vec3 point=mix(mix(a,b,corner.x),mix(c,d,corner.x),v);
   vec3 normal=cross(b-a,c-a);
   float shade=dot(normal,vec3(-.59,.22,.775))/max(length(normal),1e-7);
   float light=.005+.095*pow(max(0.,shade),3.)+.014*abs(shade);
   ink=mix(dye(ij).rgb,dye(next).rgb,v)*light;
   gl_Position=screen(project(point));
   return;
  }
  bool crosswise=primitive==1;
  int parts=crosswise?steps:2,segment=id/6,edge=segment/parts;
  int pitch=crosswise?W-1:W;
  ivec2 ij=ivec2(edge%pitch,edge/pitch),dir=crosswise?ivec2(1,0):ivec2(0,1);
  vec4 a=vertex(ij),b=vertex(ij+dir);
  vec4 ca=dye(ij),cb=dye(ij+dir);
  float bond=crosswise?min(a.w,b.w):cb.w;
  if(bond<.001)return;
  // Each half edge slides towards its own endpoint. Alpha stays constant.
  int part=segment%parts;
  float f=part<parts/2?0.:1.;
  float u0=mix(f,float(part)/float(parts),bond),u1=u0+bond/float(parts);
  vec3 p0,p1;
  if(crosswise&&steps>2){
   vec3 before=vertex(max(ij-dir,ivec2(0))).xyz;
   vec3 after=vertex(min(ij+2*dir,ivec2(W-1,H-1))).xyz;
   p0=project(curve(before,a.xyz,b.xyz,after,u0));
   p1=project(curve(before,a.xyz,b.xyz,after,u1));
  }else{
   p0=project(mix(a.xyz,b.xyz,u0));
   p1=project(mix(a.xyz,b.xyz,u1));
  }
  float t=mix(u0,u1,corner.x);
  vec3 p=mix(p0,p1,corner.x);
  vec2 tangent=(p1.xy-p0.xy)*size;
  float len=length(tangent);
  if(len<.002)return;
  vec2 normal=vec2(-tangent.y,tangent.x)/len;
  float power=mix(weight(ij).x,weight(ij+dir).x,t);
  if(!crosswise)power*=ij.x%4==0?.98:.075;
  thickness=mix(.31,.91,smoothstep(.32,.97,power))*(crosswise?1.:.82);
  float extent=thickness+1.25/max(.6,scale);
  across=(corner.y*2.-1.)*extent;
  p.xy+=(normal*across*scale+tangent/len*(corner.x-.5)*min(.62,len*.3))/size;
  p.z-=.002;
  ink=mix(ca.rgb,cb.rgb,t)*power;
  gl_Position=screen(p);
 }`;
 const surface=`
 uniform int primitive;
 in vec3 ink;
 in float across,thickness;
 out vec4 result;
 void main(){
  float coverage=1.;
  if(primitive==3){
   float d=length(gl_PointCoord-.5)*6.;
   float aa=clamp(fwidth(d)*.58,.12,.76);
   coverage=1.-smoothstep(.90-aa,.90+aa,d)+.19*exp(-.57*d*d);
  }else if(primitive!=0){
   float aa=.68/max(.6,scale);
   float d=abs(across);
   coverage=1.-smoothstep(max(0.,thickness-aa),thickness+aa,d);
   coverage*=min(1.,thickness/aa*1.42);
  }
  result=vec4(.625*coverage*ink,1.);
 }`;
 let gpu;
 function build(){
  const programs=[];
  function program(vertex,fragment){
   const id=gl.createProgram();
   for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,header+text);gl.compileShader(shader);gl.attachShader(id,shader);gl.deleteShader(shader);
   }
   gl.linkProgram(id);programs.push(id);
   return {id};
  }
  const bg=program(background,sky),shape=program(geometry,surface);
  const down=program(background,reduce),blur=program(background,diffusion);
  for(const spec of [bg,shape,down,blur]){
   const id=spec.id;
   if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
    const log=gl.getAttachedShaders(id).map(sh=>gl.getShaderInfoLog(sh)).join(' ');
    throw Error(log.trim()||gl.getProgramInfoLog(id));
   }
   for(const key of ['size','open','scale','fade','primitive','steps'])
    spec[key]=gl.getUniformLocation(id,key);
  }
  const depth=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  const cloth=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cloth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,cols,rows*3);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.useProgram(shape.id);gl.uniform1i(gl.getUniformLocation(shape.id,'cloth'),0);
  function sampler(spec,name,unit){
   gl.useProgram(spec.id);
   gl.uniform1i(gl.getUniformLocation(spec.id,name),unit);
  }
  sampler(down,'filaments',2);sampler(blur,'lightMap',3);
  sampler(bg,'filaments',2);sampler(bg,'atmosphere',4);
  function layer(unit){
   const tex=gl.createTexture(),frame=gl.createFramebuffer();
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,unit===3?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   let width=0,height=0;
   return {bind(w,h){
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    if(w!==width||h!==height){
     width=w;height=h;
     if(unit===2){
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
     }
     gl.activeTexture(gl.TEXTURE0+unit);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    gl.viewport(0,0,w,h);
   },dispose(){gl.deleteFramebuffer(frame);gl.deleteTexture(tex)}};
  }
  const field=layer(2),small=layer(3),aura=layer(4);
  gl.blendFunc(gl.ONE,gl.ONE);gl.depthFunc(gl.LEQUAL);
  function render(p,a,open,fade){
   const w=max(1,Math.round(p.width*(a.shaderScale??1))),h=max(1,Math.round(p.height*(a.shaderScale??1)));
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   const scale=max(.78,min(w/722,h/406));
   const steps=p.width<520||a.shaderTier===0?2:4;
   function use(program){
    gl.useProgram(program.id);gl.uniform2f(program.size,w,h);
    gl.uniform1f(program.scale,scale);gl.uniform1f(program.open,open);gl.uniform1f(program.fade,fade);
   }
   function draw(which,vertices){
    gl.uniform1i(shape.primitive,which);
    gl.drawArrays(which===3?gl.POINTS:gl.TRIANGLES,0,vertices);
   }
   gl.activeTexture(gl.TEXTURE0);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,3*rows,gl.RGBA,gl.FLOAT,mesh);
   field.bind(w,h);
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   use(shape);gl.uniform1i(shape.steps,steps);
   if(hasFaces)draw(0,6*(cols-1)*(rows-1));
   gl.enable(gl.BLEND);gl.depthMask(false);
   if(hasWeft)draw(1,6*steps*(cols-1)*rows);
   if(hasWarp)draw(2,12*cols*(rows-1));
   draw(3,count);
   gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);
   const sw=Math.ceil(w/4),sh=Math.ceil(h/4);
   small.bind(sw,sh);use(down);gl.drawArrays(gl.TRIANGLES,0,3);
   aura.bind(sw,sh);gl.activeTexture(gl.TEXTURE3);gl.generateMipmap(gl.TEXTURE_2D);
   use(blur);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
   use(bg);gl.drawArrays(gl.TRIANGLES,0,3);
   if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
   else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
  }
  return {render,dispose(){
   field.dispose();small.dispose();aura.dispose();
   gl.deleteTexture(cloth);gl.deleteRenderbuffer(depth);
   for(const program of programs)gl.deleteProgram(program);
  }};
 }
 if(gl){
  gpu=build();
  canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{gpu=build()});
 }
 let hasFaces=false,hasWeft=false,hasWarp=false;
 const bands=new Float32Array(31),raw=new Float32Array(31),past=new Float32Array(31);
 let lastAudio=-Infinity;
 const edges=Float32Array.from({length:29},(_,i)=>55*206**(i/28));
 function spectrum(target,at,fft,hz,gain){
  for(let i=0;i<28;i++){
   const lo=Math.min(fft.length-1,Math.round(edges[i]/hz));
   const hi=Math.min(fft.length,Math.max(lo+1,Math.round(edges[i+1]/hz)));
   let sum=0;for(let j=lo;j<hi;j++)sum+=fft[j]*fft[j];
   target[at+3+i]=clamp(gain*Math.sqrt(sum/(hi-lo)));
  }
 }
 // Sample Pulso at the transport position. All rows of a ridge use the same
 // analysis, including the rows rebuilt after a seek or a suspended tab.
 function readTrack(analysis,time,dest,at){
  const packet=analysis.read(time);
  spectrum(dest,at,packet.bins,packet.sampleRate/analysis.fft,1/196);
  dest[at]=clamp(packet.rms*1.94+.35*dest[at+3]);
  dest[at+1]=clamp((dest[at+11]+dest[at+13]+dest[at+15])*.493-.23);
  dest[at+2]=clamp((dest[at+25]+dest[at+27]+dest[at+29])*.56);
 }
 function listen(a,analysis,time,dt,pending){
  if(analysis)readTrack(analysis,time,raw,0);
  else{
   spectrum(raw,0,a.spectrum,a.binHz||23.4375,1.15);
   raw[0]=pending?.57:clamp(1.95*a.level+.41*a.bass+.035*(a.rhythm?.onset||0));
   raw[1]=pending?.58:clamp(1.76*a.mid+.08*smooth(.0003,.028,a.level));
   raw[2]=pending?.18:clamp(2.6*a.treble);
  }
  // Follow attacks promptly, let the folds settle instead of snapping back
  // at the rate of the FFT. A jump in playback has no residual inertia.
  const skip=time<lastAudio||time-lastAudio>.3;
  lastAudio=time;
  const rise=skip||analysis?1:1-exp(-dt/.017),fall=skip||analysis?1:1-exp(-dt/.058);
  for(let i=0;i<31;i++)bands[i]=mix(bands[i],raw[i],raw[i]>bands[i]?rise:fall);
 }
 // Keep a short, interpolated delay for the wave that moves through the cloth.
 const trace=new Float32Array(256*3);
 function propagate(time,analysis){
  const tick=floor(time*60);
  if(tick<lastTick||tick-lastTick>=64){
   firstTick=analysis?max(0,tick-63):tick;
   lastTick=firstTick-1;
  }
  while(lastTick<tick){
   const at=++lastTick%64*3;
   if(analysis&&lastTick<tick)readTrack(analysis,max(0,lastTick/60-delayOrigin),past,0);
   const source=analysis&&lastTick<tick?past:bands;
   for(let k=0;k<3;k++)history[at+k]=source[k];
  }
  for(let i=0;i<256;i++){
   const q=max(firstTick,time*60-i*.21),j=floor(q),f=q-j;
   const a=max(firstTick,j-1)%64*3,b=j%64*3,c=min(tick,j+1)%64*3,d=min(tick,j+2)%64*3;
   const wa=(1-f)**3/6,wd=f*f*f/6,wb=2/3-f*f+.5*f*f*f,wc=1-wa-wb-wd;
   for(let k=0;k<3;k++)trace[3*i+k]=wa*history[a+k]+wb*history[b+k]+wc*history[c+k]+wd*history[d+k];
  }
 }
 function frequency(array,offset,u){
  const x=clamp(u)*26.999,k=floor(x),t=x-k;
  const a=array[offset+max(0,k-1)],b=array[offset+k],c=array[offset+k+1],d=array[offset+min(27,k+2)];
  return clamp(b+.5*t*(c-a+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a))));
 }
 // A row is born on the moving edge. After recording, even its local colour
 // and accumulated energy belong to that instant, never to the next kick.
 function record(j,analysis){
  const at=31*j;
  if(analysis)readTrack(analysis,births[j]+.067,samples,at);
  else samples.set(bands,at);
  const low=samples[at],mid=samples[at+1],high=samples[at+2];
  for(let k=0;k<28;k++)envelope[k]=.77*envelope[k]+.23*samples[at+3+k];
  for(let i=0;i<cols;i++){
   const u=i/(cols-1),id=j*cols+i,idx=4*id;
   const raw=frequency(samples,at+3,u);
   const lo=frequency(samples,at+3,u-.045),hi=frequency(samples,at+3,u+.045);
   const broad=(frequency(samples,at+3,u-.14)+frequency(samples,at+3,u+.14))*.5;
   const energy=clamp((raw*.44+(lo+hi)*.28)*(.81+u*.93));
   const band=mix(mix(low,mid,smooth(.08,.51,u)),high,smooth(.54,.84,u));
   const pressure=clamp(.66*energy+.34*band+.36*(raw-broad));
   const bank=smooth(.035,.23,u)*smooth(.99,.82,u);
   const strength=clamp(.84*pressure+.16*raw)*bank;
   const former=j?recorded[idx-4*cols]:0;
   const prominence=clamp(pressure+.4*(raw-broad)-.05);
   const peak=bank*(.019*raw+.44*prominence**3*(.34+.86*band));
   recorded[idx]=mix(peak,former,j?.23:0);
   recorded[idx+1]=strength;
   recorded[idx+2]=clamp(frequency(envelope,0,u)*(.85+.83*u));
   recorded[idx+3]=clamp(.16+.53*u+.23*high+.08*(1-low));
  }
 }
 // World space is relative to the optical axis and horizon. Bond fractions
 // are physical lengths, not opacity. All three passes use this one record.
 function node(k,x,y,z,across,along,face,r,g,b,thread,radius,emission){
  const c=k+stride,w=c+stride;
  mesh[k]=x;mesh[k+1]=y;mesh[k+2]=z;mesh[k+3]=across;
  mesh[c]=r;mesh[c+1]=g;mesh[c+2]=b;mesh[c+3]=along;
  mesh[w]=thread;mesh[w+1]=radius;mesh[w+2]=emission;mesh[w+3]=face;
  if(across>0)hasWeft=true;
  if(along>0)hasWarp=true;
  if(face>0)hasFaces=true;
 }
 function silk(time,open,quiet,a,returning){
  const live=quiet?0:1;
  const base=mix(.375,.505,open);
  const near=smooth(.40,.91,bands[0]),lift=smooth(.27,.88,bands[1]);
  const impact=live*(near-.42);
  const gleam=1+.16*(a.introHeat||0);
  const top=base-.058,bottom=mix(.616,.945,open)-base;
  for(let j=0;j<rows;j++){
   const v=j/(rows-1),hem=j===0,cut=j===rows-1;
   const line=hem?1.08:cut?.57:.18+.26*(.5+.5*cos(14*v+1.8*sin(time)))**4;
   const hue=smooth(.10,.58,v),violet=smooth(.48,.99,v);
   for(let i=0;i<cols;i++){
    const u=i/(cols-1),k=4*(j*cols+i),q=u*2-1,d=abs(q),side=q<0?-1:1;
    const t=floor(181*d+36*v)*3;
    const p=max(0,t-27),n=t+27;
    const bass=.46*trace[t]+.27*(trace[p]+trace[n]);
    const voice=.46*trace[t+1]+.27*(trace[p+1]+trace[n+1]);
    const high=.46*trace[t+2]+.27*(trace[p+2]+trace[n+2]);
    const attack=smooth(.37,.92,bass),tail=smooth(.37,.92,.5*trace[t+72]+.25*(trace[t+45]+trace[t+99]));
    const push=live*(attack-tail),snap=live*(smooth(.22,.88,high)-.54*attack);
    const arch=sin(PI*d*.89),root=smooth(.0,.36,d),plume=sin(PI*v);
    const power=quiet?.88:.65+.36*attack+.48*impact+.15*voice;
    // One section of silk can still be accelerating while the other folds
    // underneath it. Bass sets the depth of the fold; a snare turns it over.
    const twist=1.17*sin(5.4*d-1.81*time)+.32*side*sin(time*1.3)+.78*snap+.65*push;
    const turn=1.12*twist+.34*sin(4*v+time)+.18*side;
    const curl=cos(PI*v+turn);
    const wing=(.34+.66*d)*root;
    const throwY=wing*(.52-.98*v+.51*curl)+arch*(.32*curl+.30*plume*sin(twist+3.5*v));
    const roll=arch*(.28*push*cos(3.1*v-.4)+.32*snap*side+.225*sin(6.8*d-1.52*time+v*3.6));
    const sway=(.19*side*sin(1.14*time+.7)+impact*.39+lift*.13-.075)*root;
    const pulse=sin(q*68-4*time+v*.7)*exp(-d*7)*sin(d*25);
    const waveform=a.waveform[floor(u*(a.waveform.length-1))]||0;
    const string=(.094+.225*near+.086*bands[2])*pulse+.038*live*waveform*exp(-d*6);
    const y0=mix(.244,.363,open)*(power*throwY+roll+sway+string);
    const bound=y0>0?top-(1-open)*.094*smooth(.34,.87,-q):bottom;
    const stretch=quiet?gate:smooth(.02,.97,gate+.27*(.54-d)+.115*(.44-v));
    const y=base-stretch*bound*tanh(y0*1.39/bound);
    const x=q*(.472-.019*(1-open))*(1-stretch*(.16*v*v+.034*sin(3.9*d+5.4*v+.68*time)))
     +stretch*arch*(.016*push*side+.057*sin(PI*v+turn)*side+.015*snap);
    const z=stretch*(.023+.25*v+.083*arch*plume*sin(twist+4*v));
    const edge=exp(-(((v-.17-.095*push-.05*sin(4*d+time))/.048)**2))*arch;
    const fire=high*high*exp(-(((v-.81-.11*sin(6*d-time))/.068)**2))*root;
    const rim=hem?1:edge*attack;
    const red=mix(.05+.15*hue+.49*violet+.38*fire,.74,rim);
    const green=mix(.94-.51*hue-.17*violet+.19*fire,1,rim);
    const blue=mix(.87+.13*hue-.22*fire,.94,rim);
    const seamLight=exp(-(((v-.64-.18*cos(twist*1.7))/.077)**2));
    const shine=line*(.78+.64*bass+.38*voice)+1.32*edge*attack+.78*fire+.20*seamLight;
    const control=hem?1:mix(.47,1,smooth(.015,.26,d));
    const thread=mix(hem?.92*(1-d*d):0,shine*control*gleam,gate);
    const glint=gate*root*(.38*fire+.48*edge*attack)*(.35+.65*(.5+.5*cos(i*2.4))**6);
    // The unlit layers pack into the leading strand during the rest.
    const bond=hem?1:smooth(0,.25,gate);
    const dx=x*(1+z),dy=(y-.133)*(1+z),to=k+stride,w=to+stride;
    if(returning>0){
     const p=returning;
     node(k,mix(mesh[k],dx,p),mix(mesh[k+1],dy,p),mix(mesh[k+2],z,p),bond*smooth(.22,.86,p),0,0,
      mix(mesh[to],red,p),mix(mesh[to+1],green,p),mix(mesh[to+2],blue,p),
      mix(mesh[w],thread,p),mix(mesh[w+1],.85,p),mix(mesh[w+2],glint,p));
    }else node(k,dx,dy,z,bond,0,0,red,green,blue,thread,.85+.48*edge,glint);
   }
  }
 }
 function unfold(time,quiet,analysis){
  // Fill any missed samples on a seek. The same slots that made the cloth
  // now hold the measured relief. Keep the complete phrase through the flight.
  while(filled<rows&&time>=births[filled]){
   record(filled,analysis);
   filled++;
  }
  const grow=smooth(seam,seam+1.82,time),energy=quiet?0:1;
  const yaw=quiet?0:.052*grow;
  const phase=quiet?1.82:(time-unweave)*1.24;
  for(let j=0;j<rows;j++){
   const age=time-births[j],v=j/(rows-1),depth=1-v;
   const seconds=max(0,age);
   const z0=.362*min(12,seconds)+.083*sqrt(min(12,seconds));
   const ground=.372+.353*grow;
   const fresh=exp(-3.65*seconds),front=exp(-6*seconds);
   const attack=samples[31*j],treble=samples[31*j+2];
   for(let i=0;i<cols;i++){
    const u=i/(cols-1),q=2*u-1,id=j*cols+i,k=4*id;
    if(age<0){
     // Unused material stays folded around the current generating edge.
     const prev=k-4*cols;
     node(k,mesh[prev],mesh[prev+1],mesh[prev+2],0,0,0,0,0,0,0,0,0);
     continue;
    }
    const height=recorded[k],strong=recorded[k+1],memory=recorded[k+2],tone=recorded[k+3];
    const marker=i%8===0?1:i%4===0?.64:.10;
    const spread=.056*abs(q)+.034*(1-strong);
    const localAge=age-spread;
    const rise=smooth(-.028,.128,localAge);
    const woven=smooth(.033,.162,localAge);
    const lengthwise=smooth(.058,.208,localAge);
    const built=smooth(.102,.225,localAge);
    const last=k-4*cols;
    const z=mix(j?mesh[last+2]:0,z0,rise);
    const x=mix(j?mesh[last]:q*.491,q*(.491+.144*grow+.31*z0)+yaw*z0+grow*.10*(treble-attack),rise);
    const relief=ground-height*(.77+.55*grow)+.028*q*grow;
    const y=mix(j?mesh[last+1]:.372,relief,rise);
    const light=clamp(.29+.58*strong+.27*attack);
    const cool=clamp(.02+.65*smooth(.0,4.0,seconds)+tone*.26);
    const r=.018+.68*cool**4+.80*fresh+.20*(1-grow)+height*.48;
    const g=.095+.92*(1-cool)+.42*fresh+.10*treble;
    const b=.70+.3*cool+.12*memory;
    const thread=(.17+.39*light+.17*attack+.51*fresh+.61*height)*(.60+.40*exp(-z0*.88));
    const heat=marker*(.12+.44*strong+.16*memory+.96*fresh);
    const across=j===0?1:woven;
    const along=j===0?0:lengthwise;
    const face=j===0?0:built;
    const size=(.52+marker*(.44+strong*.68+front*1.94))/sqrt(1+z0*.66);
    const shine=(heat+.19*front)*rise;
    if(time<unweave){
     node(k,x,y,z,across,along,face,r,g,b,j===0?mix(.92*(1-q*q),thread,rise):thread,size,shine);
     continue;
    }
    // Pull each node into flight with its original band and row. Its incident
    // faces peel back first. Tension shortens the two halves of every edge.
    const onset=unweave+.61*depth+.25*(1-strong)+.115*abs(q)+.07*sin(8*u+v*3);
    const since=time-onset;
    const peel=smooth(.005,.29,since);
    const cut=smooth(.22,.57,since);
    const lift=smooth(onset-.035,airborne-.39*v,time);
    const arc=4*lift*(1-lift),sail=lift*lift;
    const returnLight=smooth(.16,.63,since);
    // Travel along the frequency axis with the original neighbours. The
    // distance to the camera is released into the lateral spread of the row.
    const index=3*floor(178*abs(q)+41*depth);
    const kick=smooth(.38,.94,trace[index]),back=smooth(.38,.94,trace[index+90]);
    const accent=trace[index+2],bend=(kick-back)*energy;
    const lane=v-.5,side=sin(PI*u);
    const turn=7.83*u-1.73*phase+2.12*lane+1.5*height;
    const flow=sin(5.75*u-phase+.4*trace[index+1]);
    const eddy=cos(10.2*u+phase*.71+1.13*lane);
    const tilt=sin(turn),curvature=cos(turn);
    const radius=(.108+.199*side+.143*kick)*(.62+.52*memory);
    const sx=q*(.476-.043*depth)+side*(.092*lane*tilt+.037*bend*curvature+.049*(strong-.51))
     +directions[2*id]*.007;
    const cy=.49+.188*flow+.095*eddy+.060*bend*tilt;
    const excursion=cy+lane*radius*curvature+.12*(.32-height)*tilt+
     (strong-.5)*.18+.078*directions[2*id+1]-.5;
    const sy=.5+(abs(excursion)<.32?excursion:Math.sign(excursion)*(.32+.138*tanh((abs(excursion)-.32)/.138)));
    const sz=.055+.145*depth+.044*tilt+.115*height;
    // With reduced motion the topology still changes, close to its source.
    const move=lift*(quiet?.15:1);
    const flightZ=mix(z,sz,move);
    const sweep=arc*(quiet?.08:1);
    const dx=mix(x,sx*(1+sz),move)+sweep*(.14*sin(6.28*u-2.5*lift+1.2*lane)+.11*q*depth);
    const dy=mix(y,(sy-.133)*(1+sz),move)-sweep*(.11+.29*height+.065*sin(9*u+4*v-2.61*lift));
    // The captured energy is still legible when the current sound changes.
    const memoryLight=.26*strong+.35*memory+.39*height/.48;
    const stored=clamp(memoryLight);
    const edge=smooth(0,.12,u)*smooth(1,.88,u);
    const wave=sin(23*u+9*v-3.9*phase);
    const flash=accent*(.5+.5*wave)**7;
    const ember=smooth(.03,.97,lift+.16*(tone-.5)+.08*accent);
    const gold=clamp(.035+.29*stored+.47*marker+.64*flash);
    const red=mix(r,1-.44*depth*(1-stored),ember);
    const green=mix(g,.135+.71*gold,ember);
    const blue=mix(b,.13+.39*gold+.40*depth,ember);
    const amount=(.15+.69*stored+.18*marker)*(.20+.80*edge);
    const shimmer=.43+.57*(.5+.5*sin(12*turn+6.5*strong+12*v));
    const luminosity=amount*(.35+.72*shimmer+.70*flash)*(1+.19*kick);
    const rad=(.39+1.35*stored**2+1.06*gold*marker+.78*flash)*(.61+.68*shimmer);
    const released=1-(1-peel*.26)*(1-returnLight);
    node(k,dx,dy,flightZ,across*(1-cut),along*(1-cut),face*(1-peel),
     red,green,blue,thread,mix(size,rad,released),mix(shine,luminosity,released)+.125*arc);
   }
  }
 }
 // On devices without WebGL2 project the same cloth, including the shortening
 // connections. Fewer strokes are drawn at this quality level.
 function fallback(p){
  const ctx=p.drawingContext,w=p.width,h=p.height;
  const X=k=>w*(.5+mesh[k]/(1+mesh[k+2])),Y=k=>h*(.133+mesh[k+1]/(1+mesh[k+2]));
  ctx.save();ctx.fillStyle='#040817';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  function link(k,b,length){
   if(length<.01)return;
   const x=X(k),y=Y(k),dx=(X(b)-x)*length*.5,dy=(Y(b)-y)*length*.5;
   ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.moveTo(X(b),Y(b));ctx.lineTo(X(b)-dx,Y(b)-dy);
  }
  for(let j=0;j<rows;j++){
   ctx.beginPath();ctx.lineWidth=j?.8:1.6;
   ctx.strokeStyle=j?'#517bd775':'#b1fff9';
   for(let i=0;i<cols;i++){
    const k=4*(j*cols+i);
    if(i)link(k,k-4,min(mesh[k+3],mesh[k-1]));
    if(j&&i%4===0)link(k,k-4*cols,mesh[stride+k+3]);
   }
   ctx.stroke();
  }
  for(let k=0;k<stride;k+=4){
   const w=2*stride+k,c=stride+k;
   if(mesh[w+2]<.12)continue;
   ctx.fillStyle='rgba('+floor(255*mesh[c])+','+floor(255*mesh[c+1])+','+floor(255*mesh[c+2])+','+clamp(mesh[w+2])+')';
   ctx.beginPath();ctx.arc(X(k),Y(k),mesh[w+1],0,PI*2);ctx.fill();
  }
  ctx.restore();
 }
 function draw(p,a){
  const intro=window.PutsOnboarding;
  const welcome=intro?.active&&document.documentElement.dataset.intro==='welcome';
  const media=intro?.active&&intro.demoMedia;
  const quiet=a.reducedMotion??motion.matches;
  const dt=min(.1,max(0,a.analysisDt??a.dt??1/60));
  const level=a.level||0;
  if(media){
   if(!started){
    started=true;
    delayOrigin=Number.isFinite(lastTick)?lastTick/60:0;
    quietFor=0;gate=1;clock=0;
   }
   if(media.loop&&clock-offset>media.duration-1&&media.currentTime<1)offset+=media.duration;
   clock=offset+media.currentTime;
  }else if(!started){
   wingClock+=welcome?dt:a.dt;
   // Outside the tutorial any source plays the full journey. The points
   // weave themselves back into silk before the next phrase starts.
   if(!welcome&&(clock>0||level>.0003))clock+=a.dt;
  }
  const lap=started?0:floor(clock/30);
  const time=clock-30*lap;
  if(time<previous||lap!==cycle){
   filled=0;envelope.fill(0);cycle=lap;
  }
  previous=time;
  const analysis=started&&!offset?intro?.analysis:null;
  listen(a,analysis,started?time:a.time,dt,welcome&&a.audioMode==='silence');
  if(quiet){
   still+=(level-still)*(1-exp(-dt*4));
   bands[0]=.44+.38*still;bands[1]=.45+.18*still;bands[2]=.14+.16*still;
  }
  const active=smooth(.0003,.028,level);
  quietFor=active>.07?0:quietFor+dt;
  const target=welcome?.77+.23*active:1-smooth(0,.30,quietFor);
  gate+=(target-gate)*(1-exp(-dt/(target>gate?.018:.029)));
  propagate(started?time+delayOrigin:(a.analysisTime??a.time),quiet?null:analysis);
  const open=welcome?0:started?smooth(0,.67,time):1;
  const returning=started?0:smooth(26.4,30,time);
  const fold=started?1-smooth(5.0,5.36,time):1-smooth(5.10,seam,time);
  hasFaces=hasWeft=hasWarp=false;
  if(time>=seam)unfold(time,quiet,analysis);
  if(time<seam||returning){
   const saved=gate;
   if(time<seam)gate*=fold;
   silk(quiet?1.92:wingClock+(started?time:0),open,quiet,a,returning);
   gate=saved;
  }
  const fade=smooth(unweave,airborne,time)*(1-returning);
  if(!gl)fallback(p);
  else if(!gl.isContextLost())gpu.render(p,a,open,fade);
 }
 return {draw,mesh,recorded,cols,rows,dispose(){
  gpu?.dispose();canvas.remove();gl?.getExtension('WEBGL_lose_context')?.loseContext();
 }};
}
