// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Aurum Vivo · WASD + Q/E, drag to look, G to follow a bridge, R to resume.
if (!s.aurum) {
 const canvas=document.createElement('canvas'), gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('Aurum requires WebGL 2');
 const program=(v,f)=>{const q=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(q,sh);gl.deleteShader(sh);}gl.linkProgram(q);if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(q));return q;};
 const head='#version 300 es\nprecision highp float;precision highp int;\n';
 const full=head+`out vec2 uv;void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,1.,1.);}`;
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
 function tube(points,r,end,id,offset=0,steps=12,profile=null){
  let p,U,total=offset,prev,ring;
  const path=[];
  const at=u=>curve(points,clamp(u)*(points.length-1));
  for(let j=0;j<=steps;j++){
   const t=j/steps,q=at(t),dir=unit(sub(at(t+.002),at(t-.002)));
   U=U?unit(add(U,dir,-dot(U,dir))):unit(cross(dir,abs(dir[1])>.9?[1,0,0]:up));
   const f=t*(points.length-1),i=min(points.length-2,Math.floor(f));
   const R=(profile?r*(profile[i]+(profile[i+1]-profile[i])*(f-i)):r+(end-r)*t)*(1+.045*sin(18*t+id));
   if(j)total+=len(sub(q,p));
   const row=[...q,R,...U,total,...cross(dir,U),id];
   if(j){
    wood.push(...prev,...row);
    solid.push({p,q,r:max(R,ring),d:sub(q,p)});
   }
   path.push({q,total,r:R});p=q;prev=row;ring=R;
  }
  return {total,path};
 }
 // Integer key = tree/bridge. The fractional part keeps a conductor's voice
 // through every fork. Every leaf samples the distance of its own stem.
 const conductors=[],junctions=[];
 function tree(pos,size,rich=true){
  const id=trees.length,node={pos,size,id,links:[]};trees.push(node);
  const point=(x,y,z)=>add(pos,[x,y,z],size);
  const phase=rand()*tau;
  function foliageTip(tip,key,r){
   const {q,total}=tip;
   foliage.push(...q,r,rand(),total,key,0);
   if(!rich)return;
   const a=rand()*tau;
   for(let i=0;i<10;i++){
    const theta=a+i*2.4,spread=r*(.08+.37*rand());
    const p=add(q,[cos(theta),.5*rand()-.25,sin(theta)],spread);
    leaves.push(...p,min(.63,r*.12)*(.5+.6*rand()),rand(),total,key,1);
   }
  }
  if(!rich){
   const w=.06*sin(phase),base=tube([point(0,-.31,0),pos,point(w,.36,0),point(-w,.7,0),point(w,1,0)],.118*size,.013*size,id,0,9);
   for(let k=0;k<7;k++){
    const theta=phase+k*2.4,x=cos(theta),z=sin(theta),j=5+k%4,b=base.path[j],r=.6+rand()*.4-.11*(j-5);
    const tip=tube([b.q,point(.31*x,(b.q[1]-pos[1])/size+.17,.3*z),point(x*r,.84+.12*(j-5),z*r)],.038*size,.004*size,id,b.total,5).path.at(-1);
    foliageTip(tip,id,size*(.19+rand()*.14));
   }
   return node;
  }
  // Root foot, exit angle, shoulder height, reach, tip height and sweep.
  // Deliberately unequal cantilevers leave sky between the upper masses.
  const limbs=[
   [-1.04,-3.28,.43,1.61,.71,-.19],[-2.64,-.46,.57,1.08,.91,.15],
   [.52,2.48,.66,.93,1.14,.28],[2.45,.73,.46,1.03,.71,-.24],
   [-.14,-1.67,.69,.65,1.23,.45],[1.55,3.02,.56,1.27,1.04,.32],
   [-1.87,2.09,.68,.83,1.07,-.17],[3.18,.02,.73,.78,1.14,-.21],
   [.98,-2.13,.49,.95,.68,.22]
  ];
  const spine=y=>.049*sin(9*y-1.15)+.042*y;
  // A dark heart closes gaps behind the interlaced buttresses.
  tube([point(-.03,-.18,0),point(spine(.12),.12,0),point(spine(.34),.34,0),point(spine(.56),.56,0),point(spine(.84),.84,0)],size*.117,size*.014,id+9/16,0,37);
  for(const [k,[foot,out,h,reach,top,bend]] of limbs.entries()){
   const key=id+k/16,scale=k<3?1:k<6?.83:.66;
   const yaw=id===2?(phase-PI)*.024:phase;
   const rootAngle=foot+yaw,theta=out+yaw;
   const radial=(a,r,y,x=0)=>point(x+r*cos(a),y,r*sin(a));
   const shoulder=spine(h);
   function braid(y,turn,r){return radial(rootAngle+turn,r,y,spine(y));}
   const root=radial(rootAngle+.1,.315,-.046);
   // Extend the buttress down into the fog. Its attached end shares x=0.
   const below=[radial(rootAngle-.35,1.53,-.87),radial(rootAngle+.10,1.02,-.235+.042*sin(k*3)),
    radial(rootAngle+.19,.67,-.11+.051*sin(k*2)),radial(rootAngle+.12,.43,-.068),root];
   tube(below.reverse(),.085*size*scale,0,key,0,28,[1.08,1.21,1.04,.6,.15]);
   const side=(r,y,b=0)=>radial(theta+b,r,y,shoulder);
   const points=[root,braid(.016,.20,.18),braid(.14,.59,.104),braid(h*.61,1.32+.31*sin(k),.092),
    braid(h*.86,2.11+.44*sin(k),.079),side(.16,h,.09),side(reach*.43,h+(top-h)*(.49+.16*sin(k*3.8)),bend),
    side(reach*.69,h+(top-h)*(k===0?.38:.66+.07*cos(k*2.7)),bend*.76),side(reach*.84,h+(top-h)*.86,-.04),side(reach,top)];
   const main=tube(points,size*.085*scale,0,key,0,81,[1.08,1.19,1.02,.84,.81,.71,.53,.34,.19,.026]);
   if(id===2)conductors.push(main.path);
   // Secondary roots share the fork and disappear behind the main load.
   for(const j of [6,11]){
    const b=main.path[j],a=rootAngle+(j===6?-.55:.63);
    tube([b.q,radial(a,.28,-.024),radial(a+.14,.52,-.13),radial(a+.3,.85,-.46)],b.r*.58,.003*size,key,b.total,19);
   }
   if(id===2){
    // Hanging branchlets sit below the dense lobes, so the afterglow has
    // a silhouette of its own. Each petiole is fixed to its actual node.
    for(let j=0;j<6;j++){
     const base=main.path[57+j*4],a=theta+.52*sin(k*17+j*11);
     const length=6+10*(.5+.5*sin(47*j+k*3)),dx=cos(a)*length,dz=sin(a)*length;
     const twig=tube([base.q,add(base.q,[dx*.4,-.6,dz*.4]),
      add(base.q,[dx*.8,-length*.32,dz*.8]),add(base.q,[dx,-length*.86,dz])],
      min(.37,base.r*.31),.026,key,base.total,13);
     for(let u=5;u<=13;u++){
      const petiole=twig.path[u],h=.5+.48*sin(u*13.5+j*4+k);
      leaves.push(...petiole.q,(.35+.66*h)*(1.24-.029*u),h,petiole.total,key,3);
     }
    }
   }
   for(let j=0;j<10;j++){
    const index=43+j*4,base=main.path[index],odd=j%2?1:-1;
    const direction=theta+odd*(.44+rand()*.91),u=.16+rand()*.28,dy=.086+rand()*.18;
    const at=(t,angle,y)=>add(base.q,[cos(angle)*u*t,y,sin(angle)*u*t],size);
    const branch=tube([base.q,at(.23,theta+.27*odd,dy*.44),at(.56,direction,dy*.71),
     at(.77,direction+.14*odd,dy*.76),at(1,direction,dy)],base.r*.51,0,key,base.total,16,[1,.77,.49,.29,.064]);
    junctions.push([base.total,branch.path[0].total]);
    for(let l=0;l<6;l++){
     const c=branch.path[5+2*l],ang=direction+(l%2?-1:1)*(.58+rand()),r=.065+rand()*.105;
     const p=add(c.q,[r*cos(ang),.024+rand()*.107,r*sin(ang)],size);
     const end=tube([c.q,add(mix(c.q,p,.45),[.016*sin(ang),.022,0],size),p],
      max(c.r*.48,size*.0017),.00046*size,key,c.total,6).path.at(-1);
     foliageTip(end,key,size*(.045+rand()*.052));
     if(id===2){
      const off=add(end.q,[.05*cos(ang),.016+rand()*.04,.052*sin(ang)],size);
      const twig=tube([end.q,mix(end.q,off,.55),off],size*.00095,size*.00016,key,end.total,3).path.at(-1);
      foliageTip(twig,key,size*(.034+.042*rand()));
     }
    }
    foliageTip(branch.path.at(-1),key,size*.064);
   }
   foliageTip(main.path.at(-1),key,size*.078);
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
 const home=tree([-93,-51,-114],31),next=tree([111,-50,-221],35),mother=tree([0,-13,-390],130);
 const farStart=wood.length;
 // Low terraces frame the abyss without cutting across the silhouette.
 for(let row=-3;row<=10;row++)for(let col=-7;col<=7;col++){
  const x=col*55+rand()*32-16,z=-row*54+rand()*31-15;
  if(Math.hypot(x,z+390)<177||abs(x)<99&&z<0)continue;
  const h=14+rand()*23;
  tree([x,-54-h*.5-rand()*63,z],h,false);
 }
 const farEnd=wood.length;
 bridge(home,next,27,2.35);bridge(next,mother,44,3);
 for(const n of trees.slice(3)){
  const closest=trees.slice(0,n.id).filter(q=>q!==mother).sort((a,b)=>len(sub(n.pos,a.pos))-len(sub(n.pos,b.pos)));
  for(const q of closest.slice(0,rand()<.21?2:1))bridge(n,q,8+rand()*13,1+rand()*.86);
 }
 for(let i=0;i<1700;i++)dust.push(rand()*160-80,rand()*90-45,rand()*160-80,.009+.019*rand(),rand(),0,0,2);
 const common=`
 uniform vec3 eye,F,X,Y;uniform float aspect,t,light,density,pan,mistLevel;
 uniform vec3 low,high;uniform vec4 front,lamps[3];uniform sampler2D grain,events,storm,sap;
 uniform highp sampler2DShadow shade;
 uniform bool baking,cloudReady;
 vec3 sun=normalize(vec3(-.58,.78,-.57));
 vec3 lightSpace(vec3 p){
  vec3 x=normalize(cross(sun,vec3(0,1,0)));
  vec3 d=p-vec3(0,30,-350);
  return vec3(dot(d,x),dot(d,cross(x,sun)), -dot(d,sun))/vec3(285.,285.,820.);
 }
 float n(vec2 p){return texture(grain,p/256.).r;}
 float fb(vec2 p){return .5*n(p)+.27*n(p*2.16+17.3)+.15*n(p*4.7)+.08*n(p*10.4);}
 const vec3 gold=vec3(1.,.385,.057);
 vec3 tone(vec3 c){
  c=max(vec3(0.),light*c);
  return sqrt(c/(1.+c));
 }
 float lamp(vec3 p,vec3 norm){
  float energy=0.;
  for(int i=0;i<3;i++){
   vec3 v=lamps[i].xyz-p;
   float d=dot(v,v);
   energy+=lamps[i].w*max(0.,.25+dot(v,norm)*inversesqrt(1.+d))/(1.+d*.009);
  }
  return min(2.,energy);
 }
 vec3 background(vec3 ray){
  vec2 q=vec2(atan(ray.x,-ray.z)*.425+.5,.565-asin(clamp(ray.y,-1.,1.))*.67);
  vec3 clouds=texture(storm,q).rgb;
  vec2 u=ray.xy*6.+ray.z*3.+eye.xz*.001;
  float f=fb(u+vec2(.012*t,0.));
  float veil=fb(u*2.8+f*3.7-vec2(t*.026,t*.01));
  if(!cloudReady)clouds=vec3(.47,.64,.79)*pow(.35+veil,2.1);
  vec3 c=clouds*clouds*vec3(1.18,.98,1.13)*(.61+.64*veil);
  c+=vec3(.017,.032,.057)*veil;
  float lowBank=1.-smoothstep(-.57,-.02,ray.y+(veil-.5)*.27);
  c=mix(c,vec3(.016,.032,.053)*pow(.58+veil,2.),lowBank*.84);
  return c;
 }
 vec3 air(vec3 c,float d,vec3 p){
  float v=fb(p.xz*.031+vec2(t*.021,.005*t)+p.y*.013);
  float bank=1.-smoothstep(-59.,16.,p.y+47.*(v-.48));
  float fall=1.-exp(-max(0.,d-22.)*.0011);
  vec3 fog=mix(vec3(.003,.008,.016),vec3(.058,.107,.156),v*v);
  float w=mistLevel*bank*smoothstep(2.,96.,d);
  c=mix(c,fog,clamp(fall*.52+w*(.36+.32*v),0.,.94));
  if(d>126.)c=mix(c,background(normalize(p-eye)),smoothstep(126.,258.,d)*.96);
  return c;
 }`;
 const sky=program(full,head+common+`
 in vec2 uv;out vec4 o;
 void main(){
  vec3 ray=normalize(F+((uv.x*2.-1.)*aspect*X+(uv.y*2.-1.)*Y)*.535);
  vec3 c=background(ray);
  o=vec4(tone(c),1.);
 }`);
 const view=common+`
 uniform sampler2D crown;
 out vec3 P,N;out vec4 info;out vec2 uv;
 vec4 project(vec3 p){if(baking)return vec4(lightSpace(p),1.);vec3 d=p-eye;float z=dot(d,F);return vec4(dot(d,X)/(.535*aspect),dot(d,Y)/.535,z*1.0001-.1,z);}
 // Distances are world units from the root, including all upstream wood.
 // A leaf holds the same arrival with a slower phosphorescent decay.
 float pulse(float key,float x,float memory){
  if(baking)return 0.;
  int id=int(key);
  float lane=fract(key)*16.;
  float v=0.;
  for(int i=0;i<4;i++){
   vec4 e=texelFetch(events,ivec2(id,i),0);
   float d=(e.x-x)*e.y;
   float weight=id==2?(.19+.81*pow(.5+.5*cos(lane*2.08+e.w),2.)):.7;
   v+=e.z*weight*exp(-abs(d)*(d<0.?.53:mix(.061,.008,memory)));
  }
  if(id==2){
   vec2 pair=textureLod(sap,(vec2(x,lane)+.5)/vec2(512.,10.),0.).rg;
   v+=mix(pair.r,pair.g,memory)*1.8;
  }
  return min(2.6,v);
 }`;
 const woodVertex=`
 layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in vec4 C;
 layout(location=3)in vec4 D;layout(location=4)in vec4 E;layout(location=5)in vec4 G;
 uniform float sides;
 void main(){
 bool b=gl_VertexID%2==1;vec4 R=b?D:A,U=b?E:B,V=b?G:C;
 float x=float(gl_VertexID/2)/sides,ang=x*6.283185;
 N=cos(ang)*U.xyz+sin(ang)*V.xyz;
 P=R.xyz+R.w*N*(1.+.049*sin(ang*5.+U.w*.23)+.031*sin(ang*8.-U.w*.39));
 uv=vec2(x,U.w);info=vec4(R.w,pulse(C.w,U.w,0.),C.w,0.);
 gl_Position=project(P);
 }`;
 const bark=program(head+view+woodVertex,head+common+`
 in vec3 P,N;in vec4 info;in vec2 uv;out vec4 o;
 void main(){
 float d=length(P-eye),u=uv.x,v=uv.y,key=info.z,lane=fract(key)*16.;
 float heart=1.-step(.1,abs(floor(key)-2.));
 vec3 norm=normalize(N),eyeDir=normalize(eye-P);
 float rim=pow(1.-abs(dot(eyeDir,norm)),3.);
 vec3 st=lightSpace(P)*.5+.5;
 float shadow=texture(shade,st-vec3(0,0,.00024));
 float w=fb(vec2(v*.084+lane*7.,u*8.));
 vec2 q=vec2(u*51.+v*.09+key*13.+w*4.6,v*.24);
 float ridge=fb(q),f=fb(vec2(q.x*4.+ridge*4.,q.y*2.6));
 float fiber=smoothstep(.16,.84,.61*f+.39*ridge);
 float lit=max(0.,dot(norm,sun)+.68*(fiber-.45))*(.14+.86*shadow);
 vec3 c=(vec3(.0024,.0042,.0072)+vec3(.047,.084,.121)*lit*lit+vec3(.026,.046,.066)*rim)*(.27+1.64*fiber*fiber);
 float a=u*3.+.58*w+.18*ridge+.055*f+sin(v*.076+lane)*.11+lane*.37;
 float crack=abs(fract(a)-.5);
 float aa=clamp(fwidth(a)*.39,.001,.16);
 float core=1.-smoothstep(.006,.016+aa,crack);
 float hair=exp(-abs(fract(q.x*.45+.21*f)-.5)*49.);
 float thin=1.-smoothstep(.12,1.95,info.x);
 float alive=info.y;
 float remnant=heart*(.026+pow(max(0.,.5+.5*cos(lane*2.54+1.1)),3.)*.84);
 remnant*=smoothstep(.06,.57,ridge)*(.32+.68*smoothstep(.27,.71,w));
 float heat=remnant+alive*(3.16+1.32*f);
 float split=abs(fract(a+.31*sin(12.*w+v*.15)+f*.085)-.5);
 float beside=(1.-smoothstep(.003,.008+aa*.6,split))*smoothstep(.27,.62,ridge);
 float veins=core*(.32+1.49*fiber)+.19*exp(-crack*15.)+.26*beside+.09*hair;
 float glow=heat*(veins+thin*(.09+.09*ridge));
 c+=gold*glow*1.7+vec3(1.,.72,.26)*glow*glow*.65;
 c+=vec3(1.,.29,.034)*(lamp(P,norm)*.74*(.18+fiber)+alive*.049);
 o=vec4(tone(air(c,d*(1.-heart*.68),P)),1.);
 }`);
 const leaf=program(head+view+`
 layout(location=0)in vec4 A;layout(location=1)in vec4 B;
 void main(){
 int i=gl_VertexID;uv=vec2(i%2,i/2)*2.-1.;
 P=A.xyz;float d=length(P-eye),k=B.w,r=A.w;
 float angle=(B.x-.5)*(k==0.?1.14:5.)+.09*sin(t+B.x*37.);
 vec3 x=X,y=Y;
 if(k==1.){
  r*=1.-smoothstep(30.,79.,d);
  x=normalize(vec3(cos(B.x*51.),.12,sin(B.x*51.)));y=normalize(cross(x,vec3(-x.z,.43,x.x)));
 }
 if(k==0.)r*=(.14+.99*smoothstep(16.,52.,d));
 if(k==3.){
  float phase=32.*B.x+.17*sin(t*.76+B.x*18.);
  x=normalize(vec3(cos(phase),-.36-.62*B.x,sin(phase)));
  y=normalize(cross(x,vec3(.2,1.,-.25)));
  P+=x*r;angle=0.;
 }
 if(k==2.)P=eye+mod(A.xyz-eye+vec3(0.,t*.29,0.)+60.,120.)-60.;
 vec2 w=uv*vec2(1.,k==0.?.63:k==2.?1.:.42);
 w=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*w;
 P+=(x*w.x+y*w.y)*r;
 info=vec4(B.x,k==2.?0.:pulse(B.z,B.y,.95+.05*B.x),B.z,k);
 gl_Position=project(P);
 }`,head+common+`
 uniform sampler2D crown;in vec3 P,N;in vec4 info;in vec2 uv;out vec4 o;
 void main(){
 float d=length(P-eye),k=info.w,h=info.x;
 float carried=info.y;
 float hero=1.-step(.1,abs(floor(info.z)-2.));
 vec3 c;float alpha=1.;
 if(k<.5){
  if(h>density)discard;
  vec4 a=texture(crown,uv*.5+.5);
  if(a.a<.4)discard;
  float edge=dot(uv,uv);
  float leaf=a.r*(.8+uv.y*.41)*(.29+1.03*h);
  float lightness=leaf*leaf+edge*.041;
  c=vec3(.002,.004,.006)+vec3(.073,.132,.183)*lightness;
  float pollen=pow(a.r,3.)*smoothstep(.33,.78,h);
  float charge=carried*(.025*leaf+pollen*2.4);
  c+=gold*(charge+.027*hero*pollen)+vec3(.56,.32,.028)*charge*charge;
 }else if(k<1.5||k==3.){
  float x=uv.x,y=abs(uv.y+.11*sin(3.*x)),edge=1.-x*x-y*y-.73*abs(x*y)-.09*abs(x);
  edge+=.017*sin(52.*x+h*24.);
  if(edge<0.)discard;
  float noise=fb(uv*13.+h*43.);
  float veins=abs(fract(5.*x-y*2.+.34*noise)-.5);
  float vein=exp(-y*69.)+.62*exp(-veins*34.)+.13*exp(-abs(fract(x*17.+y*5.+noise)-.5)*18.);
  float phosphor=carried*(.23+.78*h)*(k==3.?2.7:1.);
  c=vec3(.011,.027,.042)*(.3+noise+vein)+gold*(.012+phosphor)*(.2+vein*2.3+exp(-edge*28.));
  alpha=.61+noise*.31;
  if(k==3.)c+=gold*(.042+.32*vein)*(.12+h*h*.51);
 }else{
  if(length(uv)>1.)discard;
  c=mix(vec3(.11,.22,.36),gold,step(.77,h))*(.55+high.z*1.3);
  alpha=(1.-length(uv))*(.31+.18*sin(t*.41+h*89.));
 }
 o=vec4(tone(air(c,d*(1.-hero*.68),P)),alpha);
 }`);
 // Isolate only warm radiance. Two low-resolution convolutions leave the
 // unlit edge detail intact. The sky never contributes to the amber halo.
 const glow=program(full,head+`
 in vec2 uv;out vec4 o;uniform sampler2D source;uniform vec2 axis;uniform bool extract;uniform vec4 eddies[9];uniform float aspect;
 vec3 pick(vec2 u){
  vec3 c=texture(source,u).rgb;
  return extract?c*smoothstep(.085,.46,c.r-c.b):c;
 }
 void main(){
  vec3 c=pick(uv)*.227;
  c+=(pick(uv+1.385*axis)+pick(uv-1.385*axis))*.316;
  c+=(pick(uv+3.231*axis)+pick(uv-3.231*axis))*.0705;
  float opening=0.;
  if(!extract){
   for(int i=0;i<9;i++){
    vec2 v=(uv-eddies[i].xy)*vec2(aspect,1.)*eddies[i].z;
    opening=max(opening,eddies[i].w/(1.+dot(v,v)));
   }
  }
  o=vec4(c,opening);
 }`);
 const finish=program(full,head+`
 in vec2 uv;out vec4 o;uniform sampler2D scene,halo,grain;uniform float t,mistLevel;
 void main(){
  vec4 scattered=texture(halo,uv);
  vec3 base=texture(scene,uv).rgb,hot=scattered.rgb;
  vec2 q=uv*vec2(.037,.022)+vec2(t*.00038,-t*.00018);
  float curl=texture(grain,q*.59).r;
  float fog=.6*texture(grain,q+curl*.008).r+.4*texture(grain,q*2.7+curl*.015).r;
  float eddy=scattered.a*(.48+1.19*fog);
  float mist=1.-smoothstep(.035,.415,uv.y+.255*(fog-.5));
  float bank=mistLevel*(mist*(.33+.86*fog)+.06*fog);
  float hole=smoothstep(.02,.64,eddy+.83*hot.r);
  vec3 c=mix(base,vec3(.149,.245,.337)*(.43+1.04*fog),min(.94,bank*(1.-hole)));
  c+=vec3(1.,.53,.145)*eddy*(1.-.65*hole)*fog*.40*mistLevel;
  c+=hot*(.85+1.04*fog)*(1.-c);
  c*=1.-.38*dot(uv-.5,uv-.5);
  o=vec4(c,1.);
 }`);
 // Procedural leaf clusters with overlapping shadowed sprays.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=512;
 const ctx=atlas.getContext('2d');
 // Several off-centre lobes and torn negative spaces break up the skyline.
 for(let i=0;i<32;i++){
  const a=i*2.4,r=.29+.65*rand(),x=252+150*r*cos(a),y=259+132*r*sin(a);
  for(let j=0;j<10;j++){
   const b=rand()*tau,u=rand(),cx=x+u*cos(b)*68,cy=y+u*sin(b)*91;
   const shade=.26+.67*rand();
   for(let l=0;l<51;l++){
    const angle=rand()*tau,v=sqrt(rand()),dx=cos(angle)*v,dy=sin(angle)*v;
    const light=Math.floor(255*min(1,(.25+.75*rand())*shade*(.74+.5*dy)));
    ctx.fillStyle='rgb('+light+',0,0)';
    ctx.beginPath();ctx.ellipse(cx+dx*33,cy+dy*39,2+rand()*6,1.5+rand()*3,angle,0,tau);ctx.fill();
   }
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
 // Color attachments are allocated only when the host actually resizes.
 const target=(unit,withDepth=false)=>{
  const tex=gl.createTexture(),buffer=gl.createFramebuffer(),depthBuffer=withDepth?gl.createRenderbuffer():null;
  textures.push(tex);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);
  for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  if(depthBuffer){gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer);}
  let w=0,h=0;
  return {unit,buffer,depthBuffer,bind(x,y){
   gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);gl.viewport(0,0,x,y);
   if(w===x&&h===y)return;
   w=x;h=y;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   if(depthBuffer){
    gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
   }
  }};
 };
 const scene=target(5,true),horizontal=target(6),halo=target(7);
 const clouds=gl.createTexture(),image=new Image();textures.push(clouds);
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,clouds);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.MIRRORED_REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 let cloudReady=false;
 image.onload=()=>{
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,clouds);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE2);
  cloudReady=true;
 };
 image.src=new URL('/assets/aurum/tempest.webp',location.href).href;
 // Horizontal address is arc length, row is the root family. Both channels
 // are sampled with the same coordinates at a fork, even on the last twig.
 const sap=gl.createTexture(),current=new Uint8Array(512*10*2);
 textures.push(sap);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,sap);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,10,0,gl.RG,gl.UNSIGNED_BYTE,null);
 for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);
 for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);
 gl.activeTexture(gl.TEXTURE2);
 const lamps=new Float32Array(12),notes=[],lastNote=Array(3).fill(-100);
 // The R channel fades quickly. G stores light in the phosphor after arrival.
 function illuminate(note,now){
  const age=now-note.born,x=age*note.velocity;
  const start=min(511,Math.floor(x)),elapsed=age-start/note.velocity;
  const loss=note.velocity*(.043+.012*note.band);
  const barkStep=exp(-loss/note.velocity),petalStep=exp(-1.01/note.velocity);
  for(let lane=0;lane<10;lane++){
   const affinity=.027+.973*(.5+.5*cos(lane*2.18-note.phase))**5;
   const power=note.gain*affinity*141;
   let wood=power*exp(-elapsed*loss),petal=power*exp(-elapsed*1.01);
   for(let i=(lane*512+start)*2,j=start;j>=0&&petal>.6;j--,i-=2){
    current[i]=max(current[i],Math.round(wood));
    current[i+1]=max(current[i+1],Math.round(petal));
    wood*=barkStep;petal*=petalStep;
   }
  }
 }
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
  const onsets=[];
  for(let i=0;i<6;i++){
   const v=a.energy?.(hz[i],hz[i+1])||0;
   peak[i]=max(.16,v,peak[i]*exp(-dt*(a.presetParams?.aurumPeakDecay??.32)));
   const goal=clamp(v/peak[i])*(o.response??1);
   const since=now-lastNote[i>>1];
   if(v>.026&&since>(i<2?.19:.15)){
    if(goal-bands[i]>.21)onsets.push([i,goal-bands[i]]);
    // A sustained chord keeps flowing without relaunching every
    // conductor in unison. Real attacks above still travel together.
    else if(goal>.39&&since>1.12+.19*(i>>1))onsets.push([i,goal*.47]);
   }
   bands[i]+=(goal-bands[i])*(1-exp(-dt*(goal>bands[i]?22+i*5:[3,6,4,3,9,16][i])));
  }
  // Keep per-band attacks separate from the bridge wave scheduler. Nearby
  // partials in a single analysis frame share one launch per family.
  onsets.sort((x,y)=>y[1]-x[1]);
  const groups=new Set();
  for(const [band,gain] of onsets){
   const family=band>>1;
   if(groups.has(family))continue;
   groups.add(family);lastNote[family]=now;
   notes.push({band,born:now,velocity:113+band*(a.presetParams?.aurumWaveBandSpeed??26),gain:min(1.55,gain*1.65),phase:family*2.094+band*.13});
  }
  while(notes.length&&(now<notes[0].born||now-notes[0].born>9))notes.shift();
  current.fill(0);lamps.fill(0);
  function sourceAt(path,d,force,index){
   if(d<0||d>path.at(-1).total)return;
   let j=1;while(j<path.length-1&&path[j].total<d)j++;
   const a=path[j-1],b=path[j];
   lamps.set(mix(a.q,b.q,(d-a.total)/(b.total-a.total)),index*4);
   lamps[index*4+3]=force;
  }
  let lit=0;
  for(let k=0;k<notes.length;k++){
   const note=notes[notes.length-1-k],d=(now-note.born)*note.velocity;
   illuminate(note,now);
   const path=conductors[(note.band>>1)+3*(note.band%2)];
   if(lit<3&&d>=0&&d<=path.at(-1).total)sourceAt(path,d,note.gain,lit++);
  }
  gl.activeTexture(gl.TEXTURE8);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,10,gl.RG,gl.UNSIGNED_BYTE,current);
  gl.activeTexture(gl.TEXTURE2);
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
    field[j]=dir>0?x-d:l-x+d;field[j+1]=dir;field[j+2]=v;field[j+3]=start*.44;
    if(id===mother.id&&lit<3)sourceAt(conductors[3],x-d,v,lit++);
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
 // The first pass keeps one fork in sight as the scale changes. Then a
 // continuous camera spline drifts below the boughs and back over the abyss.
 const route=[
  [18,28,-90],[-14,31,-116],[-41,27,-161],[-70,15,-211],[-88,7,-247],
  [-90,15,-293],[-64,27,-316],[-44,40,-321],[-22,46,-311],[15,45,-293],
  [55,72,-279],[99,59,-240],[107,49,-192],[76,47,-161],[40,48,-144]
 ];
 const looks=[
  [-5,68,-390],[-2,64,-390],[-3,55,-390],[-6,48,-390],[-12,40,-390],
  [-10,31,-390],[0,38,-390],[-5,47,-390],[-21,52,-395],[-10,61,-390],
  [6,76,-390],[0,63,-390],[0,58,-390],[0,55,-390],[0,55,-390]
 ];
 const count=route.length;
 const closed=(path,t)=>curve([path.at(-1),...path,path[0],path[1]],t+1);
 const z=s.aurum={front,canvas,gl,phase:0,eye:[...route[0]],bands,waves,trees,roads,conductors,junctions,current,lamps,
  get cloudReady(){return cloudReady;}};
 const abort=new AbortController(),keys=new Set();
 let mode=0,setting=0,drag=null,yaw=0,pitch=0,forward=unit(sub(looks[0],route[0])),velocity=[0,0,0],road,index,sign,drive=0;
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
   let closest=Infinity;
   route.forEach((pt,j)=>{const d=len(sub(z.eye,pt));if(d<closest){closest=d;z.phase=j;}});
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
   const k=Math.floor(z.phase),gap=len(sub(route[(k+1)%count],route[k]));
   z.phase=(z.phase+step*(3.65+min(1,drive)*1.65)/max(16,gap))%count;
   target=closed(route,z.phase);
   look=sub(closed(looks,z.phase),target);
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
 // Project a short history of the actual paths. The mist follows the wood
 // through camera turns, rather than leaving a trail in screen coordinates.
 const eddies=new Float32Array(36);
 function projectMist(now,F,X,Y,aspect){
  eddies.fill(0);let count=0;
  for(let i=notes.length-1;i>=0&&count<9;i--){
   const note=notes[i],age=now-note.born;
   if(age<0||age>4.8)continue;
   const path=conductors[(note.band>>1)+3*(note.band%2)];
   for(const j of [1,24,50,70,80]){
    const point=path[j],elapsed=age-point.total/note.velocity;
    if(elapsed<0||elapsed>2.7)continue;
    const rel=sub(point.q,z.eye),depth=dot(rel,F);
    if(depth<1)continue;
    const amount=note.gain*(1-exp(-elapsed*10))*exp(-elapsed*1.32);
    eddies.set([.5+dot(rel,X)/(depth*1.07*aspect),.5+dot(rel,Y)/(depth*1.07),depth/(21+elapsed*17),amount],count*4);
    if(++count===9)break;
   }
  }
 }
 // All five programs live as long as this scene. Cache even inactive
 // uniforms, which WebGL represents with a null location.
 const locations=new Map();
 function uniform(pr,key){
  let table=locations.get(pr);
  if(!table)locations.set(pr,table=new Map());
  if(!table.has(key))table.set(key,gl.getUniformLocation(pr,key));
  return table.get(key);
 }
 function frame(p,a){
  const dt=min(.1,a.analysisDt??.016),now=a.analysisTime??a.time,o=a.presetParams||{};
  music(a,dt,now,o,z.eye);
  const F=navigate(a,o,dt);z.frames=(z.frames||0)+1;
  const X=unit(cross(F,up)),Y=cross(X,F);
  const scale=(a.shaderScale??1)*(o.detail??1),w=max(1,Math.round(p.width*scale)),h=max(1,Math.round(p.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const sides=18;
  function use(pr){
   gl.useProgram(pr);
   const loc=k=>uniform(pr,k);
   for(const [k,v] of Object.entries({eye:z.eye,F,X,Y,low:bands.slice(0,3),high:bands.slice(3)}))gl.uniform3fv(loc(k),v);
   for(const [k,v] of Object.entries({sides,aspect:w/h,t:a.time,light:o.radiance??1,density:o.groves??1,mistLevel:o.goldenMist??1,pan:a.stereo?.available?a.stereo.balance||0:0}))gl.uniform1f(loc(k),v);
   gl.uniform4fv(loc('front'),front);
   gl.uniform4fv(loc('lamps[0]'),lamps);gl.uniform1i(loc('sap'),8);
   gl.uniform1i(loc('storm'),4);gl.uniform1i(loc('cloudReady'),cloudReady?1:0);
   gl.uniform1i(loc('shade'),3);gl.uniform1i(loc('crown'),1);gl.uniform1i(loc('events'),2);
  }
  scene.bind(w,h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
  use(bark);timber((sides+1)*2);gl.uniform1f(uniform(bark,"sides"),5);distant(12);
  use(leaf);crowns(4);gl.bindVertexArray(null);
  gl.depthFunc(gl.LEQUAL);use(sky);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  gl.useProgram(leaf);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  close(4);pollen(4);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  gl.disable(gl.DEPTH_TEST);
  const bw=max(1,Math.ceil(w/5)),bh=max(1,Math.ceil(h/5));
  gl.useProgram(glow);
  projectMist(now,F,X,Y,w/h);
  gl.uniform4fv(uniform(glow,'eddies[0]'),eddies);
  gl.uniform1f(uniform(glow,'aspect'),w/h);
  function blur(to,from,x,y,extract){
   to.bind(bw,bh);gl.uniform1i(uniform(glow,'source'),from.unit);
   gl.uniform2f(uniform(glow,'axis'),x,y);gl.uniform1i(uniform(glow,'extract'),extract);
   gl.drawArrays(gl.TRIANGLES,0,3);
  }
  blur(horizontal,scene,1/bw,0,1);blur(halo,horizontal,0,1/bh,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
  gl.useProgram(finish);
  gl.uniform1i(uniform(finish,'scene'),scene.unit);gl.uniform1i(uniform(finish,'halo'),halo.unit);
  gl.uniform1i(uniform(finish,'grain'),0);gl.uniform1f(uniform(finish,'t'),a.time);
  gl.uniform1f(uniform(finish,'mistLevel'),o.goldenMist??1);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE2);
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 }
 z.frame=frame;
 s.dispose=()=>{
  abort.abort();image.onload=null;
  for(const b of [scene,horizontal,halo]){gl.deleteFramebuffer(b.buffer);if(b.depthBuffer)gl.deleteRenderbuffer(b.depthBuffer);}
  for(const b of buffers)gl.deleteBuffer(b);
  for(const v of arrays)gl.deleteVertexArray(v);
  for(const t of textures)gl.deleteTexture(t);
  for(const pr of [sky,bark,leaf,glow,finish])gl.deleteProgram(pr);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
}
s.aurum.frame(p,a);
