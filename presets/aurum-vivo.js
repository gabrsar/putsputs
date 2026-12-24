// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Aurum Vivo · WASD + Q/E, drag to look, G to follow a bridge, R to resume.
if (!s.aurum) {
 const canvas=document.createElement('canvas'), gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('Aurum requires WebGL 2');
 const program=(v,f)=>{const q=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(q,sh);gl.deleteShader(sh);}gl.linkProgram(q);if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(q));return q;};
 const head='#version 300 es\nprecision highp float;precision highp int;\n';
 const full=head+`out vec2 uv;void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}`;
 const {sin,cos,PI,sqrt,exp,min,max,abs}=Math, tau=2*PI;
 let seed=(Number(a.seed)||1337)^12386;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>add(a,b,-1),
 dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),len=v=>sqrt(dot(v,v)),
 unit=v=>v.map(x=>x/(len(v)||1)),mix=(a,b,k)=>add(a,sub(b,a),k),
 cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i],
 clamp=x=>max(0,min(1,x)),up=[0,1,0];
 function curve(points,t){
  const j=min(points.length-2,Math.floor(t)), u=t-j;
  const b=points[j],c=points[j+1],a=points[j-1]||b,d=points[j+2]||c;
  return b.map((v,i)=>v+.5*u*(c[i]-a[i]+u*(2*a[i]-5*v+4*c[i]-d[i]+u*(3*(v-c[i])+d[i]-a[i]))));
 }
 const wood=[],foliage=[],leaves=[],dust=[],solid=[],trees=[],roads=[];
 // Parallel transport keeps the ribs continuous around bends.
 function tube(points,r,end,id,offset=0,steps=12){
  let p,U,total=offset,prev,ring;
  const path=[];
  const at=u=>curve(points,clamp(u)*(points.length-1));
  for(let j=0;j<=steps;j++){
   const t=j/steps,q=at(t),dir=unit(sub(at(t+.002),at(t-.002)));
   U=U?unit(add(U,dir,-dot(U,dir))):unit(cross(dir,abs(dir[1])>.9?[1,0,0]:up));
   const R=(r+(end-r)*t)*(1+.075*sin(15*t+id));
   if(j)total+=len(sub(q,p));
   const row=[...q,R,...U,total,...cross(dir,U),id];
   if(j){
    wood.push(...prev,...row);
    solid.push({p,q,r:max(R,ring),d:sub(q,p)});
   }
   path.push({q,total});p=q;prev=row;ring=R;
  }
  return {total,path};
 }
 function tree(pos,size,rich=true){
  const id=trees.length,node={pos,size,id,links:[]};trees.push(node);
  const phase=rand()*tau,lean=rand()*.28-.14;
  const point=(x,y,z)=>add(pos,[x+lean*y,y,z],size);
  const trunk=[pos,point(-.085,.24,.02),point(.035,.52,0),point(.06,.71,.01),point(0,.93,0)];
  tube(trunk,size*.144,size*.037,id,0,rich?27:7);
  for(let k=0;k<(rich?7:3);k++){
   const angle=phase+k*2.4;
   const fiber=Array.from({length:8},(_,j)=>{
    const t=j/7,a=angle+t*4,r=.113-.075*t;
    return add(curve(trunk,4*t),[cos(a),0,sin(a)],size*r);
   });
   tube(fiber,size*.061,size*.012,id,0,rich?19:7);
   const root=(r,y,b=0)=>point(r*cos(angle+b),y,r*sin(angle+b));
   tube([fiber[1],root(.24,.005),root(.39,-.055,.24),root(.53,-.26,.36),root(.68,-.39,.17)],size*.089,.002*size,id,0,rich?15:6);
  }
  for(let k=0;k<(rich?23:10);k++){
   const a=k*2.4+phase,h=rand(),w=(.96-.58*h)*(.78+.33*rand()),y=.74+.44*h;
   const side=(r,v,b=0)=>point(w*r*cos(a+b),v,w*r*sin(a+b));
   const start=curve(trunk,1.65+1.83*h),tip=side(1,y);
   const branch=tube([start,side(.32,y-.19,.24),side(.72,y-.13,-.08),tip],size*.045,size*.006,id,size*(.43+.4*h),rich?12:4);
   for(let i=0;i<(rich?10:4);i++){
    const q=side(.61+.56*rand(),y+.107*rand()-.06,rand()*.68-.34);
    if(rich&&i<5)tube([branch.path[7+i].q,mix(q,branch.path[7+i].q,.44),q],size*.013,.001*size,id,branch.path[7+i].total,4);
    foliage.push(...q,size*(.13+.15*rand()),rand(),branch.total,id,0);
    if(rich)for(let l=0;l<24;l++)leaves.push(...add(q,[rand()-.5,(rand()-.5)*.54,rand()-.5],size*.34),min(.6,size*.019),rand(),branch.total,id,1);
   }
  }
  return node;
 }
 function bridge(a,b,sag,r){
  const id=trees.length+roads.length,mid=(t,h,x)=>add(mix(a.pos,b.pos,t),[x,h,0]);
  const points=[a.pos,mid(.25,-sag*.62,2),mid(.5,-sag,0),mid(.75,-sag*.61,-2),b.pos];
  const road=tube(points,r,r,id,0,id<trees.length+2?36:12);
  for(let k=0;k<(id<trees.length+2?4:1);k++){
   const fiber=road.path.map(({q},i)=>add(q,[cos(i*.23+k*1.57),sin(i*.23+k*1.57)*.74,0],r*(k===3?1.37:.94)));
   tube(fiber,r*.37,r*.31,id,0,36);
  }
  Object.assign(road,{id,a,b,r});roads.push(road);a.links.push(road);b.links.push(road);
 }
 const home=tree([-5,0,0],34),next=tree([9,-4,-60],29),mother=tree([0,-13,-390],130);
 // Reserve the long sightline through the terraces.
 const farStart=wood.length;
 for(let row=-3;row<=9;row++)for(let col=-7;col<=7;col++){
  const x=col*49+rand()*29-14,z=-row*49+rand()*28-14;
  if(abs(x)<39&&z>-95||Math.hypot(x,z+390)<105)continue;
  const low=abs(x)<60&&z<0;
  tree([x,low?-62-rand()*43:rand()*56-51,z],low?14+rand()*17:15+rand()*27,false);
 }
 const farEnd=wood.length;
 // Individual blades gradually emerge from the mid-distance crown.
 for(let j=0;j<foliage.length;j+=8){
  const [x,y,z,r,h,d,id]=foliage.slice(j,j+7);
  if(id<3)continue;
  for(let k=0;k<5;k++)leaves.push(x+r*(rand()-.5),y+r*(rand()-.65)*.7,z+r*(rand()-.5),.45+rand()*.44,rand(),d,id,1);
 }
 bridge(home,next,6,2.35);bridge(next,mother,28,3);
 for(const n of trees.slice(3)){
  const closest=trees.slice(0,n.id).filter(q=>q!==mother).sort((a,b)=>len(sub(n.pos,a.pos))-len(sub(n.pos,b.pos)));
  for(const q of closest.slice(0,rand()<.28?2:1)){
   if(abs(q.pos[1]-n.pos[1])>55&&n.links.length)continue;
   bridge(n,q,5+rand()*10,1+rand()*1.6);
  }
 }
 // A second, slightly lower arbor in front of the first opening.
 for(let j=0;j<6;j++){
  const tip=[j*1.85-4,8.5+sin(j),7-j*1.6];
  tube([[-7,11,1],[-4,9,tip[2]],tip],.43,.04,0,9,9);
  for(let k=0;k<22;k++)leaves.push(...add(tip,[rand()-.5,rand()-.77,rand()-.5],3.7),.44+rand()*.69,rand(),13,0,1);
 }
 for(let i=0;i<38;i++){
  const t=i*.59;leaves.push(-1+cos(t)*2,6+sin(t)*1.9,7-i*.29,.46+rand()*.64,rand(),5,0,1);
 }
 for(let i=0;i<4000;i++)dust.push(rand()*160-80,rand()*90-45,rand()*160-80,.012+.034*rand(),rand(),0,0,2);
 const common=`
 uniform vec3 eye,F,X,Y;uniform float aspect,t,light,density,pan,mistLevel;
 uniform vec3 low,high;uniform vec4 front;uniform sampler2D grain,events;
 uniform highp sampler2DShadow shade;
 uniform bool baking;vec3 sun=normalize(vec3(.42,.54,-1.));
 vec3 lightSpace(vec3 p){
  vec3 x=normalize(cross(sun,vec3(0,1,0)));
  vec3 d=p-vec3(0,0,-140);
  return vec3(dot(d,x),dot(d,cross(x,sun)),-dot(d,sun))/520.;
 }
 float n(vec2 p){return texture(grain,p/256.).r;}
 float fb(vec2 p){return .5*n(p)+.26*n(p*2.16)+.14*n(p*4.7)+.1*n(p*10.4);}
 vec3 gold=vec3(1.,.365,.034);
 vec3 tone(vec3 c){
  c=max(c*light,0.);
  return pow(c/(1.+c),vec3(.51,.55,.59));
 }
 vec3 air(vec3 c,float d,vec3 p){
  float mist=smoothstep(2.,40.,-p.y+18.*(n(p.xz*.068+t*.012)-.5));
  mist*=mistLevel*smoothstep(3.,105.,d)*(.25+.7*fb(p.xz*.087+t*.018));
  float veil=1.-exp(-d*.0025-mist*.74);
  c+=vec3(.36,.14,.04)*mist*fb(p.xz*.16+vec2(t*.027,0.));
  return mix(c,vec3(.123,.036,.011)+mist*vec3(.43,.165,.066)*(.46+.95*max(0.,dot(normalize(p-eye),sun))),veil);
 }`;
 const sky=program(full,head+common+`in vec2 uv;out vec4 o;
 void main(){
 vec3 ray=normalize(F+((uv.x*2.-1.)*aspect*X+(uv.y*2.-1.)*Y)*.58);
 vec2 q=ray.xy*5.+ray.z*vec2(2.,3.)+eye.xz*.004+vec2(t*.009,0.);
 float f=fb(q);float cloud=fb(q*3.+3.*f);
 float s=max(0.,dot(ray,sun));
 float below=smoothstep(.025,.42,-ray.y);
 vec3 toHeart=normalize(vec3(0.,87.,-390.)-eye);
 float halo=pow(max(0.,dot(ray,toHeart)),18.);
 vec2 sea=(eye.xz+ray.xz*max(10.,eye.y+45.)/max(.065,-ray.y))*.052;
 float banks=fb(sea+fb(sea*3.)+t*.018);
 vec3 c=vec3(.019,.006,.003)+vec3(1.,.49,.19)*(.125+pow(s,9.)*2.5+5.*pow(s,95.))*pow(.22+cloud,3.);
 c+=gold*pow(s,5.)*n(vec2(100.*(ray.x-.41)/(ray.y-1.3),.3))*.29;
 c=mix(c,vec3(1.,.43,.18)*pow(banks,3.)*2.8,below);
 c+=vec3(1.,.35,.056)*halo*pow(cloud+.29,4.)*1.67;
 c+=gold*pow(n(q*151.),32.)*.79;
 vec3 beacon=front.xyz-eye;
 float spread=length(cross(ray,beacon));
 if(dot(ray,beacon)>0.)c+=gold*front.w*exp(-spread*.21)*.33;
 o=vec4(tone(c),1.);
 }`);
 const view=common+`
 uniform sampler2D crown;
 out vec3 P,N;out vec4 info;out vec2 uv;
 vec4 project(vec3 p){if(baking)return vec4(lightSpace(p),1.);vec3 d=p-eye;float z=dot(d,F);return vec4(dot(d,X)/(.58*aspect),dot(d,Y)/.58,z*1.0001-.1,z);}
 float pulse(int id,float x){
  float v=0.;
  for(int i=0;i<4;i++){
   vec4 e=texelFetch(events,ivec2(id,i),0);
   float d=(e.x-x)*e.y;
   v+=e.z*exp(-abs(d)*(d<0.?.92:.17));
  }return min(2.,v);
 }`;
 const woodVertex=`
 layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in vec4 C;
 layout(location=3)in vec4 D;layout(location=4)in vec4 E;layout(location=5)in vec4 G;
 uniform float sides;
 void main(){
 bool b=gl_VertexID%2==1;vec4 R=b?D:A,U=b?E:B,V=b?G:C;
 float x=float(gl_VertexID/2)/sides,ang=x*6.283185;
 N=cos(ang)*U.xyz+sin(ang)*V.xyz;
 P=R.xyz+R.w*N*(1.+.063*sin(ang*5.+U.w*.46)+.035*sin(ang*9.-U.w));
 uv=vec2(x,U.w);info=vec4(R.w,pulse(int(C.w),U.w),C.w,0.);
 gl_Position=project(P);
 }`;
 const bark=program(head+view+woodVertex,head+common+`
 in vec3 P,N;in vec4 info;in vec2 uv;out vec4 o;
 void main(){
 float d=length(P-eye),u=uv.x,v=uv.y;
 vec2 q=vec2(u*64.+v*1.4+info.z*7.,v*.85);
 q.x+=9.*fb(q*.29)+1.54*fb(q*2.);
 float f=fb(q*vec2(3.,2.)),groove=abs(fract(q.x*.125)-.5);
 float core=(1.-smoothstep(.004,.018+min(.045,fwidth(groove)),groove))*smoothstep(.31,.7,fb(q*.39));
 core+=pow(f,7.)*.76;
 float plasma=exp(-groove*14.)*(.16+low.z+info.y*3.);
 vec3 norm=normalize(N);
 float rim=pow(1.-abs(dot(normalize(eye-P),norm)),3.);
 vec3 st=lightSpace(P)*.5+.5;
 float shadow=texture(shade,st-vec3(0,0,.00052));
 float lit=max(0.,dot(norm,sun)+.44*(f-.5))*(.16+.84*shadow);
 float flow=.45+.55*sin(v*.78-t*1.5+info.z);
 vec3 c=vec3(.105,.039,.015)*(.22+lit*3.5+rim)*pow(1.85*f,5.);
 c+=gold*(plasma*.075+core*(.23+flow+low.x+high.x*.35)*(.28+f)+info.y*(.14+core*4.));
 c+=vec3(1.,.84,.46)*info.y*core*4.;
 float fissure=abs(fract(u*3.+v*.053+.17*fb(q*.43)+.043*f)-.5);
 float lava=exp(-fissure*61.)*(.43+flow+low.x*.58+info.y*3.);
 c+=vec3(1.,.32,.018)*lava*2.7+vec3(1.,.78,.34)*pow(lava,2.);
 vec3 offset=front.xyz-P;
 float bounce=front.w*exp(-length(offset)*.32);
 c+=vec3(1.,.29,.022)*bounce*(.27+max(0.,dot(norm,normalize(offset))));
 float heart=1.-step(.1,abs(info.z-2.));
 float ember=pow(f,4.)*(.6+rim*2.)+core*1.3;
 c+=gold*ember*(.32+heart*6.8+low.y*.24);
 c+=vec3(1.,.7,.32)*pow(max(0.,ember-.35),2.)*heart;
 o=vec4(tone(air(c,d*(1.-heart*.67),P)),1.);
 }`);
 const leaf=program(head+view+`
 layout(location=0)in vec4 A;layout(location=1)in vec4 B;
 void main(){
 int i=gl_VertexID;uv=vec2(i%2,i/2)*2.-1.;
 P=A.xyz;float d=length(P-eye),k=B.w,r=A.w;
 float angle=(B.x-.5)*(k==0.?.42:5.)+.09*sin(t+B.x*37.);
 vec3 x=X,y=Y;
 if(k==1.){
  r*=1.-smoothstep(17.,36.,d);
  x=normalize(vec3(cos(B.x*51.),.12,sin(B.x*51.)));y=normalize(cross(x,vec3(-x.z,.43,x.x)));
 }
 if(k==2.)P=eye+mod(A.xyz-eye+vec3(0.,t*.29,0.)+60.,120.)-60.;
 vec2 w=uv*vec2(1.,k==0.?.47:k==1.?.42:1.);
 w=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*w;
 P+=(x*w.x+y*w.y)*r;
 info=vec4(B.x,pulse(int(B.z),B.y),B.z,k);
 gl_Position=project(P);
 }`,head+common+`
 uniform sampler2D crown;in vec3 P,N;in vec4 info;in vec2 uv;out vec4 o;
 void main(){
 float d=length(P-eye),k=info.w,h=info.x;
 float flare=high.y*smoothstep(.35,.99,sin(h*42.+t*2.+pan*sign(P.x)));
 vec3 c;float alpha=1.;
 if(k<.5){
  vec4 a=texture(crown,uv*.5+.5);
  if(a.a<.43||h>density)discard;
  float v=a.r*(.42+uv.y*.49+h*.54);
  v*=.54+.89*fb(uv*5.+h*74.);
  if(dot(uv,uv)>.63+.67*(fb(uv*8.+h*34.)-.32))discard;
  c=vec3(1.,.35,.032)*(.012+v*v*3.9)*(1.+flare+info.y+high.x*.31);
  c+=vec3(1.,.84,.3)*pow(v,5.)*2.;
  if(info.z==2.)c*=vec3(6.7,4.7,2.7)*(.65+.75*smoothstep(60.,125.,P.y));
 }else if(k<1.5){
  float x=uv.x,y=abs(uv.y+.11*sin(3.*x)),edge=1.-x*x-y*y-.73*abs(x*y)-.09*abs(x);
  edge+=.023*sin(52.*x+h*24.);
  if(edge<0.)discard;
  float grainy=fb(uv*14.+h*43.);
  float veins=abs(fract(5.*x-y*2.4-y*y*.77+grainy*.12)-.5);
  float vein=exp(-y*69.)+.62*exp(-veins*41.)+.13*exp(-abs(fract(x*17.+y*5.+grainy)-.5)*18.);
  float run=exp(-abs(fract(.3*x-.55*t+h*.32)-.5)*10.);
  c=vec3(1.,.29,.027)*pow(grainy,4.)*3.2+vec3(1.,.57,.125)*((.46+run*2.+flare*2.+info.y*4.)*vein+(.41+high.z)*exp(-edge*37.));
  alpha=.72+grainy*.24;
 }else{
  if(length(uv)>1.)discard;
  c=gold*(1.+high.z*4.);alpha=(1.-length(uv))*(.64+.35*sin(t*2.+h*89.));
 }
 o=vec4(tone(air(c,info.z==2.?d*.41:d,P)),alpha);
 }`);
 // Procedural leaf clusters with overlapping shadowed sprays.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=512;
 const ctx=atlas.getContext('2d');
 for(let i=0;i<175;i++){
  let a=tau*rand(),r=sqrt(rand()),x=256+194*r*cos(a),y=256+181*r*sin(a);
  for(let j=0;j<215;j++){
   const b=rand()*tau,u=rand()**.45,v=u*sin(b),l=Math.floor(255*(.19+.8*rand())*(.72+.48*v));
   ctx.fillStyle='rgb('+l+',0,0)';ctx.beginPath();ctx.ellipse(x+u*cos(b)*54,y+v*68,2+rand()*6,1+rand()*3,b,0,tau);ctx.fill();
  }
 }
 const textures=[],buffers=[],arrays=[];
 function texture(i,data){
  const tex=gl.createTexture();textures.push(tex);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  if(i===0)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,data);
  if(i===1)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data);
  if(i<2)gl.generateMipmap(gl.TEXTURE_2D);
  else for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST);
 }
 texture(0,Uint8Array.from({length:65536},()=>rand()*256));texture(1,atlas);texture(2);
 function batch(data,count){
  const vao=gl.createVertexArray(),buf=gl.createBuffer();arrays.push(vao);buffers.push(buf);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  for(let i=0;i<count;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,count*16,i*16);gl.vertexAttribDivisor(i,1);
  }
  const n=data.length/(count*4);data.length=0;
  return vertices=>{gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,vertices,n);};
 }
 const distant=batch(wood.splice(farStart,farEnd-farStart),6),timber=batch(wood,6),crowns=batch(foliage,2),close=batch(leaves,2),pollen=batch(dust,2);
 const width=trees.length+roads.length,field=new Float32Array(width*16);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,4,0,gl.RGBA,gl.FLOAT,null);
 // The wood is stationary. Bake its directional shadow once.
 const depth=gl.createTexture(),fb=gl.createFramebuffer();
 textures.push(depth);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,depth);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,4096,4096,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 const shadowProgram=program(head+view+woodVertex,head+'void main(){}');
 gl.useProgram(shadowProgram);
 gl.uniform1i(gl.getUniformLocation(shadowProgram,'baking'),1);
 gl.viewport(0,0,4096,4096);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.uniform1f(gl.getUniformLocation(shadowProgram,'sides'),14);timber(30);
 gl.uniform1f(gl.getUniformLocation(shadowProgram,'sides'),5);distant(12);
 gl.deleteProgram(shadowProgram);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);
 gl.activeTexture(gl.TEXTURE2);
 const waves=[],front=new Float32Array(4);let branchIndex=0;
 function strike(origin,now,force,large){
  const dist=new Map([[origin,0]]),queue=[origin],paths=[],visited=new Set(),reached=new Map();
  // Only the shortest arrival excites each tree. Cycles cannot reinforce themselves.
  while(queue.length){
   queue.sort((a,b)=>dist.get(b)-dist.get(a));
   const node=queue.pop(),start=dist.get(node);
   if(visited.has(node))continue;
   visited.add(node);
   const amp=force/(1+start*.002);
   paths.push([node.id,start,1,amp]);
   if(reached.has(node))paths.push(reached.get(node));
   if(!large&&node!==origin)continue;
   const links=large?node.links:[node.links[branchIndex++%node.links.length]];
   for(const edge of links){
    const dir=node===edge.a?1:-1,end=dir===1?edge.b:edge.a;
    if(dist.has(end)&&dist.get(end)<=start+edge.total)continue;
    dist.set(end,start+edge.total);queue.push(end);
    reached.set(end,[edge.id,start,dir,amp/sqrt(max(1,links.length-1)),edge.total]);
   }
  }
  waves.push({paths,now,large,speed:large?89:26});
  if(waves.length>4)waves.splice(waves.findIndex(w=>!w.large||now-w.now>9),1);
 }
 const bands=Array(6).fill(0),peak=bands.slice(),hz=[20,60,180,500,2000,6000,16000];
 let baseline=0,last=-100,global=-100,quiet=0;
 function music(a,dt,now,o,eye){
  for(let i=0;i<6;i++){
   const v=a.energy?.(hz[i],hz[i+1])||0;
   peak[i]=max(.16,v,peak[i]*exp(-dt*.32));
   const goal=clamp(v/peak[i])*(o.response??1);
   bands[i]+=(goal-bands[i])*(1-exp(-dt*(goal>bands[i]?22+i*5:[3,6,4,3,9,16][i])));
  }
  const bass=.3*bands[0]+.7*bands[1],attack=bass-baseline,r=a.rhythm||{};
  const rawBass=max(a.energy?.(20,60)||0,a.energy?.(60,180)||0);
  if(rawBass<.035)quiet+=dt;
  const accent=max(attack, min(.55,(r.onset||0)*.79)*clamp(rawBass*2)*(o.response??1));
  baseline+=attack*(1-exp(-dt*3.4));
  if(rawBass>.035&&accent>.105&&now-last>(r.confidence>.4?min(.38,30/r.bpm):.31)){
   const near=trees.reduce((b,n)=>len(sub(eye,n.pos))<len(sub(eye,b.pos))?n:b);
   if((now-global>7||quiet>2)&&(accent>.28||rawBass>.76&&attack>.18||r.energyTrend>.14||z.phase>6&&z.phase<11)){strike(mother,now,2,true);global=now;}
   strike(near,now,min(1.7,accent*4+(quiet>1?.75:0)),false);last=now;quiet=0;
  }
  while(waves.length&&now-waves[0].now>16)waves.shift();
  field.fill(0);front.fill(0);let best=Infinity;
  waves.forEach(({paths,now:start,speed},i)=>{
   const x=(now-start)*speed;
   for(const [id,d,dir,v,l] of paths){
    const j=(i*width+id)*4;
    field[j]=dir>0?x-d:l-x+d;field[j+1]=dir;field[j+2]=v;
    if(l&&x>=d&&x<=d+l){
     const path=roads[id-trees.length].path;
     let k=1;while(k<path.length-1&&path[k].total<field[j])k++;
     const a=path[k-1],b=path[k],q=mix(a.q,b.q,(field[j]-a.total)/(b.total-a.total));
     const distance=len(sub(q,eye));
     if(distance<best){best=distance;front.set(q);front[3]=v;}
    }
   }
  });
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,4,gl.RGBA,gl.FLOAT,field);
 }
 // Nearby capsules are the same segments used by the renderer.
 const cells=new Map(),key=(x,y,z)=>x*1000000+y*1000+z,cell=x=>Math.floor(x/12);
 for(const item of solid){
  const {p,q,d,r}=item; item.dd=dot(d,d)||1;
  const lo=p.map((v,i)=>cell(min(v,q[i])-r*1.12-1)),hi=p.map((v,i)=>cell(max(v,q[i])+r*1.12+1));
  for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let k=lo[2];k<=hi[2];k++){
   const id=key(x,y,k);if(!cells.has(id))cells.set(id,[]);cells.get(id).push(item);
  }
 }
 function avoid(point){
  for(let j=0;j<4;j++){
   let moved=false;
   for(const {p,r,d,dd} of cells.get(key(...point.map(cell)))||[]){
    const v=sub(point,p),u=sub(v,d.map(x=>x*clamp(dot(v,d)/dd))),distance=len(u),margin=r*1.11+.47;
    if(distance<margin){point=add(point,unit(u),margin-distance);moved=true;}
   }
   if(!moved)break;
  }
  return point;
 }
 const route=[[.6,6.1,9],[2,5,4],[2.6,3.2,-1],[.4,1.8,-8],[1,.2,-16],[2,-3.6,-30],[5,-2,-44],[1,2,-55],[-6,8,-66],[-13,12,-80],[-15,12,-98],[-21,6,-119]];
 const z=s.aurum={front,canvas,gl,phase:0,eye:route[0],bands,waves,trees,roads};
 const abort=new AbortController(),keys=new Set();
 let opening=true,mode=0,setting=0,drag=null,yaw=0,pitch=0,forward=[0,0,-1],velocity=[0,0,0],road,index,sign,drive=0;
 function change(m){
  mode=m;keys.clear();drive=0;
  yaw=Math.atan2(forward[0],-forward[2]);pitch=Math.asin(forward[1]);
  if(m===2){
   let best=Infinity;
   for(const edge of roads)edge.path.forEach(({q},i)=>{
    const dist=len(sub(z.eye,q));
    if(dist<best){best=dist;road=edge;index=i;}
   });
   sign=index>(road.path.length-1)/2?-1:1;
  }
  if(!m){
   opening=false;route.splice(0,route.length,z.eye,add(z.eye,forward,8));z.phase=0;
  }
 }
 function listen(event,fn){window.addEventListener(event,fn,{signal:abort.signal});}
 listen('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,select,textarea,[contenteditable],dialog,.ace_editor')||document.querySelector('dialog[open],#source-panel:not([hidden])'))return;
  if(e.code==='KeyR')change(0);
  if(e.code==='KeyG')change(2);
  if(/^Key[WASDQE]$/.test(e.code)){if(mode!==1)change(1);keys.add(e.code.slice(-1));}
 });
 listen('keyup',e=>keys.delete(e.code.slice(-1)));
 listen('blur',()=>{keys.clear();drag=null;});
 listen('pointerdown',e=>{if(e.target.closest?.('#stage canvas'))drag=[e.clientX,e.clientY];});
 listen('pointermove',e=>{
  if(!drag)return;
  if(mode!==1)change(1);
  yaw+=(e.clientX-drag[0])*.004;pitch=max(-1.49,min(1.49,pitch-(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];
 });
 for(const ev of ['pointerup','pointercancel'])listen(ev,()=>drag=null);
 function navigate(a,o,dt){
  const requested=Number(o.flight??0);
  if(requested!==setting){setting=requested;change(setting);}
  const speed=o.travel??1,step=min(.25,a.dt||0)*speed;
  const energy=clamp((a.rhythm?.energy||0)+max(0,a.rhythm?.energyTrend||0));
  drive+=(energy-drive)*(1-exp(-dt*.75));
  let target,look;
  if(mode===1){
   look=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)];
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
   const move=add(add(look.map(x=>x*axis('W','S')),unit(cross(look,up)),axis('D','A')),up,axis('E','Q'));
   target=add(z.eye,unit(move),dt*speed*10);
  }else if(mode===2){
   const at=j=>add(curve(road.path.map(v=>v.q),max(0,min(road.path.length-1,j))),up,road.r*1.62+1.15);
   target=at(index);look=sub(at(index+sign*3),target);
   if(len(sub(target,z.eye))<3){
    index+=sign*step*4*(road.path.length-1)/road.total;
    if(index<=0||index>=road.path.length-1)change(0);
   }else look=sub(target,z.eye);
  }else{
   while(route.length<z.phase+4){
    if(route.length%8===0){
     const end=route.at(-1),nearby=roads.filter(edge=>edge.r<3&&edge.b.pos[1]>-48&&edge.a.pos[1]>-48&&len(sub(edge.path[Math.floor(edge.path.length/2)].q,end))<84);
     if(nearby.length){
      const edge=nearby[Math.floor(rand()*nearby.length)],mid=edge.path[Math.floor(edge.path.length/2)].q;
      const under=add(mid,up,-edge.r-3),side=unit(cross(sub(edge.b.pos,edge.a.pos),up));
      route.push(avoid(add(under,side,8)),avoid(under),avoid(add(under,side,-10)),avoid(add(edge.b.pos,[.44,.84,.15],edge.b.size)));
      continue;
     }
    }
    if(route.length%8===0){
     const n=trees[3+Math.floor(rand()*(trees.length-3))];
     const destination=add(n.pos,[.6,.73,0],n.size),end=route.at(-1);
     route.push(avoid(add(end,unit(sub(destination,end)),19)));continue;
    }
    const end=route.at(-1),dir=unit(sub(end,route.at(-2)));
    const candidate=trees.slice(0,3).concat(trees.slice(3).filter(n=>len(sub(n.pos,end))<106&&n.pos[1]>-45));
    const n=candidate[Math.floor(rand()*candidate.length)],v=rand()*tau;
    const dest=add(n.pos,[cos(v)*.65,rand()*1.1-.14,sin(v)*.65],n.size);
    const heading=unit(add(dir,unit(sub(dest,end)),1.25));
    const q=add(end,heading,15+rand()*9);
    q[1]=max(-38,min(37,q[1]));route.push(avoid(q));
   }
   if(z.phase>24){opening=false;route.splice(0,16);z.phase-=16;}
   const gap=len(sub(route[Math.floor(z.phase)+1],route[Math.floor(z.phase)]));
   z.phase+=min(.18,step*min(.43,(4.3+drive*2.8)/max(1,gap)));
   target=curve(route,z.phase);
   look=sub(curve(route,z.phase+1.35),target);
   if(opening&&z.phase<12){
    look=add(look,[0,0,-5]);
    look=mix(unit(look),unit(sub([0,56,-390],target)),clamp((z.phase-6.5+drive)*.44)*clamp((12-z.phase)*.65));
   }else if(drive>.62)look=mix(unit(look),unit(sub([0,56,-390],target)),clamp((drive-.62)*2.4));
  }
  // Look ahead along the path and start sliding before contact.
  if(mode!==1){
   const ahead=add(target,unit(velocity),1.65);
   target=add(avoid(target),sub(avoid(ahead),ahead),.56);
  }
  const delta=sub(target,z.eye),limit=dt*speed*14;
  const wanted=delta.map(v=>v*min(1,limit/(len(delta)||1))/max(.001,dt));
  velocity=mix(velocity,wanted,1-exp(-dt*7));
  const steps=max(1,Math.ceil(len(velocity)*dt/.26));
  for(let i=0;i<steps;i++)z.eye=avoid(add(z.eye,velocity,dt/steps));
  if(len(look)>.001){
   const goal=unit(look),turn=1-exp(-dt*(mode===1?14:2.4));
   const bearing=v=>Math.atan2(v[0],-v[2]),diff=bearing(goal)-bearing(forward);
   const angle=bearing(forward)+Math.atan2(sin(diff),cos(diff))*turn;
   const altitude=Math.asin(forward[1])*(1-turn)+max(-1.49,min(1.49,Math.asin(goal[1])))*turn;
   forward=[sin(angle)*cos(altitude),sin(altitude),-cos(angle)*cos(altitude)];
  }
  z.mode=mode;
  return forward;
 }
 function frame(p,a){
  const dt=min(.1,a.analysisDt??.016),now=a.analysisTime??a.time,o=a.presetParams||{};
  music(a,dt,now,o,z.eye);
  const F=navigate(a,o,dt);z.frames=(z.frames||0)+1;
  const X=unit(cross(F,up)),Y=cross(X,F);
  const scale=(a.shaderScale??1)*(o.detail??1),w=max(1,Math.round(p.width*scale)),h=max(1,Math.round(p.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const sides=14;
  function use(pr){
   gl.useProgram(pr);
   const loc=k=>gl.getUniformLocation(pr,k);
   for(const [k,v] of Object.entries({eye:z.eye,F,X,Y,low:bands.slice(0,3),high:bands.slice(3)}))gl.uniform3fv(loc(k),v);
   for(const [k,v] of Object.entries({sides,aspect:w/h,t:a.time,light:o.radiance??1,density:o.groves??1,mistLevel:o.goldenMist??1,pan:a.stereo?.available?a.stereo.balance||0:0}))gl.uniform1f(loc(k),v);
   gl.uniform4fv(loc('front'),front);gl.uniform1i(loc('shade'),3);gl.uniform1i(loc('crown'),1);gl.uniform1i(loc('events'),2);
  }
  gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
  use(sky);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);use(bark);timber((sides+1)*2);gl.uniform1f(gl.getUniformLocation(bark,"sides"),5);distant(12);
  use(leaf);crowns(4);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  close(4);pollen(4);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 }
 z.frame=frame;
 s.dispose=()=>{
  abort.abort();
  for(const b of buffers)gl.deleteBuffer(b);
  for(const v of arrays)gl.deleteVertexArray(v);
  for(const t of textures)gl.deleteTexture(t);
  for(const pr of [sky,bark,leaf])gl.deleteProgram(pr);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
}
s.aurum.frame(p,a);
