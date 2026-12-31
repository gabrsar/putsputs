// One WebGL stage per active Pista preset. Keep musical time independent of playback speed.
window.PutsPista=(()=>{
 const sat=x=>Math.max(0,Math.min(1,x));
 const ease=(from,to,dt,seconds)=>from+(to-from)*-Math.expm1(-dt/seconds);
 const bands=[27,68,145,320,720,1600,3500,7700,16000];
 const knobs=['low','mid','high'];
 function create(a,spec){
  const seed=Number(a.seed)||547;
  let n=seed|0;
  return {id:spec.id,seed,random:()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296),
   time:0,t:spec.start||0,dt:0,step:0,age:0,scene:0,model:0,weights:new Float32Array(4),
   from:new Float32Array(4),blend:1,crossTime:1,
   bag:[],lens:0,focus:0,span:6,center:.4,width:0,pan:0,low:0,mid:0,high:0,hit:0,
   energy:0,presence:0,quiet:true,strikes:[false,false,false],beats:[],tone:new Float32Array(8),
   floor:[0,0,0],last:[-1,-1,-1],peaks:[.36,.28,.19],raw:[0,0,0],lastAttack:-1,change:0,volume:0,
   u1:new Float32Array(4),u2:new Float32Array(4),u3:new Float32Array(4),u4:new Float32Array(4),u5:new Float32Array(4),
   memory:{}};
 }
 function signal(v,a,first){
  const dt=v.dt,st=a.stereo,quiet=v.quiet=!(a.level>.0001);
  v.rhythm=a.rhythm||{};
  const detail=a.audioMode!=='demo'&&a.detailMagnitude?.length&&a.detailBinHz;
  const fft=detail?a.detailMagnitude:a.spectrum,bin=detail||a.binHz||23.4375;
  let area=0,moment=0,peak=0,edge=0;
  v.raw.fill(0);
  for(let j=0;j<8;j++){
   let power=0;
   const group=j<2?0:j<6?1:2;
   if(!quiet&&fft){
    const end=Math.min(fft.length,Math.ceil(bands[j+1]/bin));
    for(let k=Math.max(1,Math.ceil(bands[j]/bin));k<end;k++){
     const x=fft[k];
     power=detail?power+x*x:Math.max(power,x);
    }
   }
   if(detail)v.raw[group]+=power;
   power=detail?Math.sqrt(power):power;
   if(!fft&&!quiet)power=[a.bass,a.mid,a.treble][group]||0;
   peak=Math.max(peak,power);
   area+=power;moment+=power*j;
   v.tone[j]=power;
  }
  if(peak>0)for(let j=0;j<8;j++)v.tone[j]/=peak;
  if(area>0)v.center=ease(v.center,moment/(area*7),dt,.12);
  v.pan=ease(v.pan,!quiet&&st?.available?st.balance||0:0,dt,.18);
  v.width=ease(v.width,!quiet&&st?.available?sat(st.width||0):0,dt,.25);
  for(let i=0;i<3;i++){
   const raw=quiet?0:detail?Math.sqrt(v.raw[i]):[a.bass,a.mid,a.treble][i]||0;
   const base=detail?[.025,.012,.006][i]:[.36,.28,.19][i];
   v.peaks[i]=Math.max(raw,base,first?0:v.peaks[i]*Math.exp(-dt/4.5));
   const level=v.raw[i]=sat(raw/v.peaks[i]),key=knobs[i];
   const rise=level-v.floor[i];
   const fire=!quiet&&!first&&level>.24&&rise>.17&&v.time-v.last[i]>.14;
   v.strikes[i]=fire;
   if(fire){
    v.last[i]=v.time;
    edge=Math.max(edge,sat(.64*level+.58*rise));
   }
   v.floor[i]=fire||first?level:ease(v.floor[i],level,dt,.105);
   v[key]=first?level:ease(v[key],level,dt,(level>v[key] ? .028 : .17)*(v.calm?2.8:1));
  }
  v.attack=edge>0&&v.time-v.lastAttack>.105;
  v.hit*=Math.exp(-dt/.185);
  if(v.attack){
   v.lastAttack=v.time;
   v.hit=Math.max(v.hit,v.calm?edge*.33:edge);
   v.beats.unshift({time:v.time,low:v.low,mid:v.mid,high:v.high,center:v.center,pan:v.pan,strength:edge});
   if(v.beats.length>12)v.beats.pop();
  }
  const power=.44*v.low+.34*v.mid+.22*v.high;
  v.energy=ease(v.energy,power,dt,.19);
  // Use input level for swells. An adaptive FFT peak can drift even on a steady tone.
  const volume=quiet?0:a.level;
  v.volume=first?volume:ease(v.volume,volume,dt,.78);
  v.change=ease(v.change,Math.abs(volume-v.volume)/Math.max(.035,v.volume),dt,.21);
  v.presence=first?+!quiet:ease(v.presence,+!quiet,dt,quiet?1.5:.23);
 }
 function direct(v,spec,model,first){
  const r=v.rhythm,dt=v.dt;
  v.age+=v.quiet?0:dt;
  const synced=r.phaseConfidence>.48&&r.confidence>.4&&r.bpm>=60&&r.bpm<=190;
  const period=synced?60/r.bpm:0;
  const beat=synced&&r.beatPulse>.52;
  // With a reliable clock, reserve the change for a downstroke or a strong accent.
  // Without one, individual attacks remain free to lead the phrase.
  const accent=v.attack&&(!synced||beat||v.strikes[0]||v.age>v.span+1.5*period);
  // The clock sets eligibility only. A held note should keep its composition.
  const swell=v.age>v.span+2.4&&v.change>.18;
  const next=!model&&!v.quiet&&v.age>=v.span&&(accent||beat||swell);
  v.changed=first||model!==v.model||next;
  if(v.changed){
   if(first||model!==v.model){
    v.bag.length=0;
    v.scene=model||v.scene||1;
    if(!model)for(let i=1;i<=spec.count;i++)if(i!==v.scene)v.bag.push(i);
   }else{
    if(!v.bag.length)for(let i=1;i<=spec.count;i++)v.bag.push(i);
    let best=-1,index=0;
    for(const [k,id] of v.bag.entries()){
     const score=v.random()+.7*([v.low,v.mid,v.high,1-v.energy][id-1]);
     if(id!==v.scene&&score>best){best=score;index=k;}
    }
    v.scene=v.bag.splice(index,1)[0];
   }
   v.from.set(v.weights);
   v.blend=first?1:0;
   v.crossTime=v.calm?1.7:synced?Math.max(.58,Math.min(1.22,2*period)):.88;
   v.model=model;v.age=0;
   const hold=4.6+v.random()*3.6;
   v.span=(synced?Math.max(2,Math.round(hold/(period*4)))*period*4-.035:hold)*(v.calm?1.65:1);
   v.focus=first||model||v.random()<.45?0:.07+.22*v.random();
  }
  // Ease both ends of a morph. A second cue can start from the exact mix on screen.
  v.blend=sat(v.blend+dt/v.crossTime);
  const mix=v.blend*v.blend*(3-2*v.blend);
  for(let i=0;i<4;i++){
   const target=+(v.scene===i+1);
   v.weights[i]=v.from[i]+(target-v.from[i])*mix;
  }
  v.lens=ease(v.lens,v.calm?0:v.focus*(.65+.6*v.energy),dt,1.15);
 }
 function draw(p,a,s,spec){
  const first=!s.pista;
  if(first){
   const canvas=document.createElement('canvas');
   const stage=renderer(canvas,spec);
   s.pista=create(a,spec);
   s.pista.stage=stage;
   s.dispose=stage.dispose;
  }
  const v=listen(a,s.pista,first);
  if(first||v.dt>0){
   v.step=v.dt>0?(a.dt??v.dt)*(v.presence<.003?0:v.presence):0;
   v.t+=v.step;
   const model=a.presetParams?.model|0;
   direct(v,spec,model>=0&&model<=spec.count?model:0,first);
   spec.update?.(v,v.memory);
  }
  // A single half-float mip chain, optional depth and room for the swap chain.
  // Respect automatic quality and keep the Ultra path bounded on very large displays.
  const budget=a.renderBudgetBytes||512*1024*1024;
  const limit=Math.sqrt(budget/(Math.max(1,p.width*p.height)*26));
  const scale=Math.min(spec.scale??(p.drawingContext?.canvas.width/p.width||1),limit);
  const canvas=v.stage.paint(v,Math.max(1,Math.round(p.width*scale)),Math.max(1,Math.round(p.height*scale)));
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 }
 function renderer(canvas,spec){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,desynchronized:false,preserveDrawingBuffer:false});
  if(!gl)throw Error('É preciso ativar o WebGL 2 para ver este preset.');
  const hdr=!!gl.getExtension('EXT_color_buffer_float');
  const header=`#version 300 es
  precision highp float;
  precision highp int;
  uniform float t;
  uniform vec2 res;
  uniform vec4 a;
  uniform vec4 f,modes,sound,u1,u2,u3,u4,u5;
  uniform float dens;
  const float PI=3.14159265359;
  const float TAU=6.28318530718;
  float sat(float x){return clamp(x,0.,1.);}
  float sq(float x){return x*x;}
  float G(float x){return exp(-x*x);}
  mat2 rot(float r){return mat2(cos(r),sin(r),-sin(r),cos(r));}
  float h1(float p){
   uint x=uint(int(p));x=((x>>16u)^x)*0x45d9f3bu;x=((x>>16u)^x)*0x45d9f3bu;x=(x>>16u)^x;return float(x>>8u)*(1./16777216.);
  }
  float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.11369,.13787));p3+=dot(p3,p3.yzx+19.19);return fract((p3.x+p3.y)*p3.z);}
  float noise(vec2 x){vec2 i=floor(x),v=fract(x);v=v*v*(3.-2.*v);
  return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),v.x),v.y);}
  float fbm(vec2 p){float z=0.;float w=.54;for(int i=0;i<5;i++){z+=noise(p)*w;p=mat2(1.7,-1.17,1.17,1.7)*p+4.8;w*=.48;}return z;}
  vec2 screenScale(){return vec2(res.y/res.x,1.)*min(1.,.78*res.x/res.y+.20);}
  `;
  const base=`out vec2 v;
  void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
  function program(vs,fs){
   const p=gl.createProgram();
   for(const [typ,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const sh=gl.createShader(typ);gl.shaderSource(sh,header+s);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);gl.deleteShader(sh);
   }
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const names={};
   for(const name of ['t','res','a','f','dens','modes','sound','u1','u2','u3','u4','u5'])names[name]=gl.getUniformLocation(p,name);
   return {p,...names};
  }
  const full=body=>program(base,`in vec2 v;out vec4 col;
  float aa(float x){return max(fwidth(x)*.65,1./res.y);}
  float solid(float d){float w=aa(d);return 1.-smoothstep(-w,w,d);}
  float ink(float v,float w){return solid(abs(v)-w);}
  float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
  `+body+`
  void main(){vec2 p=(v*2.-1.)/screenScale();col=vec4(max(scene(p),vec3(0.)),1.);}`);
  const pts=body=>program(`out vec3 rad;
  void main(){float i=float(gl_VertexID);float x=h1(i*5.+1.),y=h1(i*5.+2.),z=h1(i*5.+3.),w=h1(i*5.+4.),k=h1(i*5.+5.);
  vec3 p=vec3(0.),c=vec3(1.);float size=1.9;float cam=4.;
  `+body+`
  float persp=cam/max(.5,cam-p.z);
  gl_Position=vec4(p.xy*screenScale()*persp,0.,1.);
  float pointSize=max(1.42,size*res.y/600.*pow(persp,.58));
  gl_PointSize=min(pointSize,24.);rad=c*pow(res.y/600.,2.)*3.3/(pointSize*pointSize)/dens;
 }`,`in vec3 rad;out vec4 col;
 void main(){vec2 p=gl_PointCoord*2.-1.;float v=max(0.,1.-dot(p,p));col=vec4(v*v*rad,1.);}`);
  const [obj,total,bloom,geo]=spec.build({pts,full,program});
  // Diffusion uses the same linear texture at progressively coarser mip levels.
  const post=program(base,`in vec2 v;uniform sampler2D tex;out vec4 col;
  vec3 readAt(vec2 p,float l){return textureLod(tex,clamp(p,.001,.999),l).rgb;}
  // Four overlapping samples soften the coarsest mip cells around narrow filaments.
  vec3 veil(vec2 uv,float level){
   vec2 d=vec2(.69,.34)*exp2(level);
   vec2 e=vec2(-d.y,d.x)/res;
   d/=res;
   return .25*(readAt(uv+d,level)+readAt(uv-d,level)+readAt(uv+e,level)+readAt(uv-e,level));
  }
  void main(){
   vec2 p=v-.5;vec2 uv=p/(1.+f.x)+.5;float lv=log2(max(.46,min(res.y,res.x*1.25)/540.));vec3 sharp=readAt(uv,0.);
   vec3 blur=readAt(uv,1.55+lv)*.235+readAt(uv,3.0+lv)*.22
             +veil(uv,4.56+lv)*.27+veil(uv,5.98+lv)*.275;
   vec3 c=sharp+blur*dens;
   c*=max(.35,1.-dot(p,p)*1.10);
   c*=(.15+.85*f.w);
   // Keep the shoulder gentle enough to retain the hue of hot edges and kill
   // the residual haze of empty mip cells. The black floor stays noise-free.
   c=max(vec3(0.),c-.00024);
   c=(c*(2.26*c+.077))/(c*(2.24*c+.73)+.14);
   c=pow(c,vec3(.48));
   float gr=hash(gl_FragCoord.xy+mod(floor(t*16.),251.))-.5;
   c+=gr*.016*smoothstep(.002,.12,max(c.r,max(c.g,c.b)));
   col=vec4(c,1.);
  }`);
  let tex,fb,dep,W=0,H=0;
  function resize(w,h){
   if(w===W&&h===H)return false;
   W=canvas.width=w;H=canvas.height=h;
   if(tex)release();
   tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   // The widest veil reads 5.98 + lv. Include the upper trilinear tap
   // (with .02 headroom), but never generate levels beyond that sample.
   const lv=Math.log2(Math.max(.46,Math.min(h,w*1.25)/540));
   const last=Math.min(Math.floor(Math.log2(Math.max(w,h))),Math.ceil(6+lv));
   gl.texStorage2D(gl.TEXTURE_2D,last+1,hdr?gl.RGBA16F:gl.RGBA8,w,h);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,last);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   if(geo){
    dep=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,dep);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,dep);
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('A placa não conseguiu criar o palco.');
   return true;
  }
  function release(){
   gl.deleteTexture(tex);gl.deleteFramebuffer(fb);
   if(dep)gl.deleteRenderbuffer(dep);
  }
  function dispose(){
   if(tex)release();
   gl.deleteProgram(obj.p);gl.deleteProgram(post.p);
   gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  function paint(v,width,height){
   const changed=resize(width,height);gl.viewport(0,0,W,H);
   function use(o,scale){
    gl.useProgram(o.p);
    // Each program owns its uniforms. Resolution and density are fixed
    // until resize. A linked sampler already reads texture unit zero.
    if(changed){
     if(o.res)gl.uniform2f(o.res,W,H);
     if(o.dens)gl.uniform1f(o.dens,scale);
    }
    if(o.t)gl.uniform1f(o.t,v.t);
    if(o.f)gl.uniform4f(o.f,o===post?v.lens:0,0,v.energy,v.presence);
    if(o===post)return;
    if(o.a)gl.uniform4f(o.a,v.low,v.mid,v.high,v.hit);
    if(o.sound)gl.uniform4f(o.sound,v.center,v.pan,v.width,+v.calm);
    if(o.modes)gl.uniform4fv(o.modes,v.weights);
    if(o.u1)gl.uniform4fv(o.u1,v.u1);
    if(o.u2)gl.uniform4fv(o.u2,v.u2);
    if(o.u3)gl.uniform4fv(o.u3,v.u3);
    if(o.u4)gl.uniform4fv(o.u4,v.u4);
    if(o.u5)gl.uniform4fv(o.u5,v.u5);
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.bindTexture(gl.TEXTURE_2D,null);

   if(geo){
    use(obj,1);gl.enable(gl.DEPTH_TEST);gl.drawArraysInstanced(gl.TRIANGLES,0,36,total);gl.disable(gl.DEPTH_TEST);
   }else if(total){
    const q=Math.min(1.55,Math.max(.18,W*H/(940*570)));use(obj,q);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,Math.floor(total*q));gl.disable(gl.BLEND);
   }else{use(obj,1);gl.drawArrays(gl.TRIANGLES,0,3)}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D);
   use(post,bloom);gl.drawArrays(gl.TRIANGLES,0,3);
   return canvas;
  }
  return {paint,dispose};
 }
 // Allow other renderers to use Pista's transient and band envelopes
 // without allocating a second WebGL stage.
 function listen(a,previous,first=!previous){
  const v=previous||create(a,{});
  v.dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??0));
  if(first||v.dt>0){
   v.time+=v.dt;
   v.calm=!!a.reducedMotion;
   signal(v,a,first);
  }
  return v;
 }
 return {draw,listen};
})();
