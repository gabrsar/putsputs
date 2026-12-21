// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Relativistic Odyssey | lengths in Schwarzschild radii. Each model has its own rail.
if(!s.draw){
 const {sin,cos,exp,sqrt,min,max,abs,PI}=Math, tau=2*PI;
 const clamp=x=>min(1,max(0,x));
 const add=(x,y,k=1)=>x.map((v,i)=>v+y[i]*k);
 const mul=(x,k)=>x.map(v=>v*k);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const turn=(u,v,t)=>add(mul(u,cos(t)),v,sin(t));
 // Radius, height, unwrapped longitude, pan from inward, tilt from nadir-facing
 // sightline, bank, vertical half-frame tangent. Hold the gaze after each pass.
 const voyage=[
 [21,3,0,.15,.03,-.12,.43],[18,2,.17,-.09,-.04,.07,.4],
 [15.6,1,.48,.32,.07,.18,.48],[14,.45,.92,1.12,.14,-.16,.55],
 [12,.9,1.55,.46,-.07,-.22,.47],[9,.58,2.32,.18,-.13,.09,.51],
 [7,.08,3.24,.72,.04,.23,.6],[5,.68,4.22,.34,.12,-.08,.56],
 [3.32,1,5.73,-.16,.02,-.31,.78],[5,2.7,7.41,-.62,.08,.11,.62],
 [8,9,8.47,-.23,-.04,.24,.55],[4,19,9.26,.23,.06,.07,.63],
 [9,17,10,.56,.08,-.08,.57],[16,8,10.45,.08,.03,-.16,.48],
 [20,-1,10.84,-.63,.16,.05,.52],[23,-4,11.12,-1.68,.42,.19,.55],
 [25,-3,11.53,-2.42,.23,.11,.5],[26,-1,11.88,-1.24,.63,-.22,.54],
 [24,1,12.25,.03,.12,-.2,.48]];
 const paths=[voyage,[voyage[0],voyage[1],[12,.7,1,.12,0,-.1,.38],[10,6,2,0,0,.13,.45],[8,13,3,-.12,0,0,.55],[13,5,4,0,0,-.2,.45],[15,-2,5,.12,.03,.1,.42]],
 voyage.slice(4,9).concat([[6,1,7,.4,0,.2,.59],[10,.25,8,.7,0,-.1,.48]]),
 voyage.slice(1,4).concat([[16,-2,1.6,1.65,.2,.21,.52],[21,-1,2.4,.2,0,.1,.44],[20,2,3,-.55,.03,-.23,.43]]),
 [[9,.8,0,0,0,.08,.38],[7,2,1,.05,0,-.1,.44],[6,-.4,2,0,0,.16,.48],[8,-3,3,-.1,0,0,.44],[12,.25,4,.13,0,-.18,.36]],
 voyage.slice(7,10).concat([[7,-1,9,.21,0,.3,.58],[4,-1,10,.22,0,.1,.68]])];
 // Alternate passages through the same system. A high orbit can replace the
 // surf, or an outbound dive can interrupt the retreat. End knots are shared.
 const detours=[
  {},
  {4:[14,5,1.52,.28,-.1,.15,.49],5:[11,10,2.1,-.45,.03,.23,.53],
   6:[6,8,3.1,-.2,.01,.11,.54],7:[4,3,4.3,.1,0,-.18,.6]},
  {10:[8,1,8.5,.8,.03,.2,.52],11:[10,-.18,9.3,1.25,.04,.3,.56],
   12:[13,-1,10,.45,0,.08,.48],13:[16,-3,10.45,-.15,.03,-.12,.41]},
  {14:[12,3,10.9,.4,0,.12,.51],15:[7,.8,11.32,.07,0,.2,.53],
   16:[6,-1,11.72,-.2,0,-.2,.62],17:[14,-3,12.03,-.3,.09,-.14,.52]}
 ];
 const routes=new Map([[0,0]]);
 function pose(u,m,intensity){
  const path=paths[m],n=path.length,i=Math.floor(u),f=u-i;
  function knot(j){
   const lap=Math.floor(j/n),k=j-lap*n;
   if(!routes.has(lap))routes.set(lap,(Math.abs(lap)+(intensity>.54?2:0))%4);
   const row=(!m&&detours[routes.get(lap)][k]||path[k]).slice();
   row[2]+=lap*(path[n-1][2]-path[0][2]+(m===0?.32:.8));
   if(m===5&&k===1)row[0]=2.25;
   return row;
  }
  const [A,B,C,D]=[-1,0,1,2].map(j=>knot(i+j));
  let [r,y,h,pan,tilt,bank,lens]=B.map((b,j)=>{
   const a=A[j],c=C[j],d=D[j];
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
  routes.delete(Math.floor(i/n)-2);
  const drift=sin(u*.257);
  r*=1+.085*drift-.09*intensity;
  y+=r/Math.hypot(12,r)*sin(u*.43)*.45;
  if(!m){
   const side=sin(u*.081);
   y*=1+.32*side;
   pan+=.12*side*sin(u*1.22);
   y+=intensity*.17*sin(u*1.4);
  }
  h+=.28*sin(.187*u);
  pan+=.075*sin(u*.713);
  bank=.45*bank+.018*sin(.94*u);
  const radial=[sin(h),0,cos(h)],east=[cos(h),0,-sin(h)],up=[0,1,0];
  const eye=add(mul(radial,r),up,y);
  // Derive the horizon from heading, even when looking straight down.
  const heading=turn(mul(radial,-1),east,pan);
  const forward=turn(heading,up,.78*tilt-Math.atan2(y,r)*cos(pan));
  const level=cross(heading,up);
  const right=turn(level,cross(level,forward),bank);
  return {eye,forward,right,up:cross(right,forward),lens};
 }
 const audio={bands:Array(6).fill(0),peak:Array(6).fill(.1),last:Array(6).fill(0),
  slow:0,fast:0,drive:0,dolly:0,pace:1,shock:10,cool:0,flash:14,release:0,events:new Float32Array(32),index:0};
 const hz=[20,65,160,420,1800,5000,16000];
 let time=0,flow=0,travel=0,model=-1,delay=.026;
 function listen(a,dt,step,m,opt){
  const b=audio,r=a.rhythm||{},ease=(x,y,t)=>x+(y-x)*(1-exp(-dt/t));
  let flux=0,sum=0,kick=0,snap=0;
  for(let i=0;i<6;i++){
   const x=a.energy?.(hz[i],hz[i+1])||0;
   sum+=x/6;b.peak[i]=max(.045,x,ease(b.peak[i],0,4));
   const level=clamp((x-.003)/b.peak[i]);
   const rise=max(0,level-b.last[i]);
   flux+=rise;
   if(i<2)kick+=rise;
   if(i>2)snap+=rise;
   b.last[i]=level;
   b.bands[i]=ease(b.bands[i],level,level>b.bands[i]?(i===0?.24:.045):.48);
  }
  b.fast=ease(b.fast,sum,.16);b.slow=ease(b.slow,sum,9);
  const contrast=clamp((b.fast-b.slow)/(b.slow+.06));
  b.drive=ease(b.drive,sum<.003?0:clamp((r.energy??b.slow)*1.4+.33*contrast+.3*(r.energyTrend||0)),3);
  b.shock+=step;b.flash+=step;b.cool-=dt;
  b.release*=exp(-dt/3);
  if(kick>.22&&b.last[1]>.65&&b.shock>.52)b.shock=0;
  if(contrast>.55&&kick>.45&&b.slow>.015&&b.release<.1)b.release=1;
  if((flux>.48&&b.cool<=0)||time>b.next){
   const j=b.index++,angle=j*2.4+flow*.15;
   b.events.set([time,3.4+2.3*abs(sin(j*7)),angle,flux>.48?1:.46],4*(j%8));
   b.cool=.36;b.next=time+(m===2?2.8:6)+1.6*sin(angle);
   if(b.flash>(m===3?13:32-14*b.drive)&&(b.release>.85||snap>.56||b.flash>40))b.flash=0;
  }
  delay=ease(delay,opt.syncEcho!==0&&r.confidence>.4&&r.bpm>0?30/r.bpm/16.32*min(2,step/max(dt,.001)):.026,2);
  flow+=step*(1+.4*b.bands[1]+(m===2?.55:0));
  const boost=4*b.release*(1-b.release);
  // Only slow envelopes steer the camera. Keep kicks in the plasma.
  b.dolly=ease(b.dolly,b.drive,2.2);
  b.pace=ease(b.pace,(opt.flight??1)*(1+.33*b.dolly+.06*b.bands[1]+.22*boost),1.35);
  travel+=step*[.099,.044,.135,.09,.056,.12][m]*b.pace;
 }
 audio.next=1;
 // Broad phase. Insert swept bounds including half the longest ray segment.
 const grid=new Uint16Array(32*10*32*4),bodies=new Float32Array(4096*4);
 let seed=7951;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const belt=Array.from({length:3800},(_,i)=>{
  const fine=i>=800,r=(fine?5:12)+random()*14,h=random()*tau;
  return {r,h,y:(random()-.5)*(fine?3:6),speed:sqrt(.5/r**3)*(1+.24*random()),
   size:fine?.008+.023*random():.048+random()**5*.64};
 });
 // The leading limb grazes the opening route. Orbit continues regardless of camera speed.
 belt[0]={r:15.1,h:.45,y:1.55,speed:.012,size:1.63};
 belt[1]={r:18,h:1.27,y:-1.05,speed:.009,size:2.9};
 const sides=new Int8Array(800);
 function populate(o,m,eye,step=1/60){
  grid.fill(0);
  function put(id,x,y,z,size){
   if(size<.001)return;
   let index=id*4;
   bodies[index]=x;bodies[index+1]=y;bodies[index+2]=z;bodies[index+3]=size;
   const pad=(size*1.15+.58)*.5;
   x=x*.5+16;y=y*.5+5;z=z*.5+16;
   for(let k=max(0,Math.floor(z-pad));k<=min(31,z+pad);k++)
    for(let j=max(0,Math.floor(y-pad));j<=min(9,y+pad);j++)
     for(let i=max(0,Math.floor(x-pad));i<=min(31,x+pad);i++){
      const key=((k*10+j)*32+i)*4;
      for(let n=0;n<4;n++)if(!grid[key+n]){grid[key+n]=id;break;}
     }
  }
  const age=audio.flash;
  const phi=.017*time+1.7,r=13.5;
  if(age>=12&&o.rocks!==0){
   put(3899,r*sin(phi),.6,r*cos(phi),.55*clamp((age-12)/5));
  }else if(o.rocks!==0){
   for(let i=0;i<80;i++){
    // Opposite pairs inherit the parent's orbit. The fastest pieces shed chips.
    const parent=i%20,q=Math.floor(parent/2)*2.4,sign=parent%2?-1:1;
    const d=sign*age*(.17+.37*abs(sin(q*41)));
    const secondary=max(0,age-2.7);
    if(i>=20&&!secondary)continue;
    const drift=i<20?0:secondary*.18;
    const size=i<20?.19/(1+.14*parent):.033*clamp(secondary*4);
    put(3900+i,r*sin(phi)+d*cos(q)+drift*cos(i),.6+d*sin(q)*.48+drift*sin(i),
     r*cos(phi)+d*sin(q*13)+drift*cos(3*i),size*clamp(12-age));
   }
  }
  const railHeight=eye[1];
  for(let i=0;i<belt.length;i++){
   const fine=i>=800;
   if(fine?i-800>=1500*(o.dust??1):i>=min(800,(m===3?400:220)*(o.rocks??1)))continue;
   const {r,h,y,size,speed}=belt[i],q=h+speed*time;
   const x=r*sin(q),z=r*cos(q),alt=y+.42*sin(q*2)+.7*sin(q);
   put(i+1,x,alt,z,size);
   if(fine)continue;
   // Pick a side on approach and hold it until clear of the limb.
   const margin=size*1.09+.06;
   // Start steering early. Even a small rock needs time to pass beneath us.
   const distance=Math.hypot(x-eye[0],z-eye[2]);
   const approach=2.85*margin+.5;
   if(distance>approach){sides[i]=0;continue;}
   if(!sides[i])sides[i]=railHeight<alt?-1:1;
   const dy=(railHeight-alt)*sides[i]/margin;
   const lift=clamp(1-distance/approach);
   const gap=1.1-dy;
   const clearance=gap<=0?0:gap<.2?gap*gap*2.5:gap-.1;
   eye[1]+=sides[i]*margin*clearance*lift**3*(10+lift*(6*lift-15));
  }
  // Damp only the clearance correction, preserving the timing of the flight rail.
  const k=1-exp(-step/.19);
  const correction=eye[1]-railHeight;
  steering??={lead:correction,lift:correction};
  steering.lead+=k*(correction-steering.lead);
  steering.lift+=k*(steering.lead-steering.lift);
  eye[1]=railHeight+steering.lift;
 }
 let steering;
 // Smooth the observer boost separately from position. Dividing raw position
 // changes by a single frame's duration used to turn tiny corrections into pans.
 function stabilize(cam,old,step){
  const delta=add(cam.eye,old?.eye??cam.eye,-1);
  const target=mul(delta,.085/Math.hypot(.7*step,...delta,.00001));
  const k=1-exp(-step/.48);
  const follow=(from,to)=>add(from,add(to,from,-1),k);
  cam.drift=follow(old?.drift??[0,0,0],target);
  cam.velocity=follow(old?.velocity??[0,0,0],cam.drift);
  return delta;
 }
 const common=`#version 300 es
 precision highp float;
 precision highp int;
 in vec2 uv;
 out vec4 color;
 uniform vec2 res;
 uniform float clock;
 float sat(float x){return clamp(x,0.,1.);}
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
 }
 `;
 const scene=common+`
 uniform vec3 eye,velocity;
 uniform mat3 basis;
 uniform vec4 bands,activity,quality,disk,events[8],echo;
 uniform float lens;
 uniform sampler2D field,objects;
 uniform highp usampler3D cells;
 float noise3(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 z=textureLod(field,(i.xy+vec2(37,17)*i.z+f.xy+.5)/256.,0.).rg;
  return mix(z.x,z.y,f.z);
 }
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 sky(vec3 d){
  vec3 v=d;v.xy=rot(.46)*v.xy;
  float n=noise3(v*5.)+.45*noise3(v*14.)+.19*noise3(v*45.)+.1*noise3(v*135.);
  float band=exp(-6.*abs(v.y+.18+.23*(n-.9)));
  vec3 c=vec3(.00024,.00048,.0012)+mix(vec3(.004,.012,.026),vec3(.027,.012,.021),noise3(v*3.))*band*n*n;
  // Octahedral chart with the seam on the far hemisphere.
  vec2 st=d.xy/dot(abs(d),vec3(1));
  if(d.z<0.)st=(1.-abs(st.yx))*sign(st);
  vec2 dx=dFdx(st),dy=dFdy(st);
  for(int i=0;i<3;i++){
   float scale=i==0?64.:i==1?216.:610.;
   vec2 p=st*scale,id=floor(p),q=fract(p)-.25-.5*vec2(hash(id+3.),hash(id+7.));
   float h=hash(id);
   float sigma=i==0?.025:i==1?.049:.081;
   mat2 J=mat2(dx,dy)*scale*.38;
   mat2 cov=J*transpose(J)+mat2(sigma*sigma);
   float size=sqrt(max(1.e-10,determinant(cov)));
   float w=exp(-.5*dot(q,inverse(cov)*q))*sigma*sigma/size;
   if(h<.05+.23*band){
    float power=i==0?4.:i==1?.53:.072;
    c+=mix(vec3(.4,.66,1),vec3(1,.74,.48),hash(id+12.))*power*w*(.15+hash(id+17.));
    if(i==0&&h<.008){
     q=rot(h*800.)*q;
     c+=vec3(.09,.073,.06)*exp(-length(q*vec2(9,42)));
    }
   }
  }
  return c;
 }
 // Local rest coordinates of a tumbling, stratified fragment.
 vec3 local(vec3 p,float id){
  p.xy=rot(id+clock*(.02+.08*fract(id*.327)))*p.xy;
  p.yz=rot(id*17.+clock*.047)*p.yz;
  return p*vec3(1.,1.13+.59*fract(id*.31),1.24);
 }
 float surface(vec3 p,float id){
  vec3 q=local(p,id);
  return max(length(q)-.84,max(abs(q.y)-.68,abs(dot(q,vec3(.8,.1,.55)))-.73))
    +.34*(noise3(q*3.+id)-.5)+.13*(noise3(q*9.)-.5)+.046*(noise3(q*30.)-.5);
 }
 vec3 rock(vec3 p,float id,vec3 center){
  vec2 e=vec2(.009,0);
  vec3 n=normalize(vec3(surface(p+e.xyy,id)-surface(p-e.xyy,id),
    surface(p+e.yxy,id)-surface(p-e.yxy,id),surface(p+e.yyx,id)-surface(p-e.yyx,id)));
  vec3 q=local(p,id);
  float grit=noise3(q*64.)+.45*noise3(q*194.);
  vec3 cell=q*4.+id;
  vec3 crater=fract(cell)-.5;
  float rim=length(crater)-.29;
  float pit=1.-smoothstep(-.08,.04,rim);
  grit*=1.-.66*pit+.36*exp(-abs(rim)*60.);
  float cracks=pow(sat(1.-abs(noise3(q*6.+.14*grit)-.5)*22.),3.);
  float heat=max(sat((16.-length(center))*.26),id>=3900.?exp(-activity.w*.5):0.);
  float light=max(0.,dot(n,-normalize(center))+.12*(grit-.7));
  float cold=max(0.,dot(n,normalize(vec3(.1,1.,.2))));
  return (.19+.81*grit)*(vec3(.002,.004,.009)*cold+vec3(.19,.09,.047)*light*light)
   +vec3(2.,.31,.035)*heat*heat*cracks;
 }
 bool intersectRock(vec3 start,vec3 dir,float len,out vec3 shade,out float hit){
  ivec3 cell=ivec3(floor((start+dir*len*.5)*.5))+ivec3(16,5,16);
  uvec4 ids=texelFetch(cells,cell,0);
  hit=len+1.;
  for(int j=0;j<4;j++){
   int k=int(ids[j]);if(k==0)break;
   vec4 body=texelFetch(objects,ivec2(k%64,k/64),0);
   vec3 offset=body.xyz-start;
   float b=dot(offset,dir),h=body.w*body.w-dot(offset,offset)+b*b;
   if(h<=0.)continue;
   float t=max(0.,b-sqrt(h));
   if(t>len||t>=hit||b+sqrt(h)<0.)continue;
   if(k>800&&k<3899){
    shade=vec3(1.,.56,.22)*(.25+activity.x)*(.24+fract(float(k)*.427));
    hit=t;continue;
   }
   for(int l=0;l<28;l++){
    vec3 p=(dir*t-offset)/body.w;
    float dist=surface(p,float(k));
    if(dist<.006){
     shade=rock(p,float(k),body.xyz);
     if(k>=3900)shade+=vec3(8,2,.4)*exp(-activity.w*.86);
     hit=t;break;
    }
    t+=dist*.55*body.w;
    if(t>min(len,hit)||t>b+body.w)break;
   }
  }
  return hit<=len;
 }
 // Advected polar octaves. Periodic angular coordinates avoid a longitude seam.
 void plasma(inout vec4 light,vec3 p,vec3 ray,float ds,float distance,float observer){
  float r=max(.1,length(p.xz)),height=disk.x*(.055+.033*r);
  float z=p.y/height;
  if(r<1.25||r>13.5||abs(z)>3.8)return;
  float lag=distance*echo.x;
  float omega=inversesqrt(2.*r*r*r);
  float t=activity.y-lag;
  vec2 axis=p.xz/r;
  float plunge=1.-smoothstep(1.5,3.2,r);
  float radial=r+.09*sin(3.*r-t*.42)+.15*bands.x*sin(r*2.-t*.87);
  vec2 stream=rot(-.057*t+2.7*log(r))*axis;
  // Bound accumulated shear at small scales with alternating, crossfaded flow maps.
  float phase=t/14.;
  float f=fract(phase);
  vec3 coord=vec3(stream*2.,radial*1.4+z*.42);
  float macro=noise3(coord);
  vec2 a=rot(-omega*(14.*f)+3.*log(r))*axis;
  vec2 b=rot(-omega*(14.*fract(phase+.5))+3.*log(r))*axis;
  float w=abs(f*2.-1.);
  float vortex=mix(noise3(vec3(a*6.,r*3.+z)),noise3(vec3(b*6.,r*3.+z)),w);
  float warp=(macro-.5)*(.48+.37*bands.z)+(vortex-.5)*(.14+.15*bands.w);
  float lane=radial+warp+.033*z+.024*t+.14*plunge*sin(5.*r+t);
  vec3 fine=vec3(a*12.+z,12.*lane);
  vec3 other=vec3(b*12.+z,12.*lane);
  float ridge=mix(noise3(fine),noise3(other),w);
  float fil=1.-abs(2.*ridge-1.);
  float grain=quality.z>0.?noise3(vec3(axis*49.+1.4*z,42.*lane+.6*fil)):.5;
  if(quality.z>1.1)grain+=.35*(noise3(vec3(axis*127.,lane*144.+z))-.5);
  float structure=.36*macro+.32*vortex+.32*ridge+.24*(grain-.5)*quality.z;
  float gaps=smoothstep(.13,.64,macro+.25*vortex);
  float thread=pow(fil,9.)*(.52+bands.y*.22);
  float density=exp(6.6*(structure-.56))*(.18+thread+.58*fil*fil)*(.14+.86*gaps);
  float pulse=exp(-pow(abs(r-2.6-activity.z*2.6)*3.,2.));
  float layer=z+1.16*warp;
  float profile=exp(-layer*layer*2.65)+.022*exp(-.31*z*z);
  float edge=smoothstep(1.35,3.35,r)*(1.-smoothstep(7.,13.45,r));
  float tau=ds/height*profile*density*edge*(1.65+.8*bands.x+1.7*pulse);
  float flare=0.;
  for(int j=0;j<8;j++){
   if(r>6.9)break;
   vec4 ev=events[j];
   float age=clock-ev.x-lag;
   if(age<0.||age>3.||ev.w==0.)continue;
   vec2 spot=rot(ev.z+omega*age)*vec2(1,0);
   vec2 delta=(axis-spot)*r;
   flare+=ev.w*exp(-age*1.6-6.*(r-ev.y)*(r-ev.y)-dot(delta,delta)/(.16+age));
  }
  vec3 vel=vec3(axis.y,0,-axis.x)*min(.62,inversesqrt(max(.1,2.*(r-1.))))-plunge*.54*normalize(p);
  float g=observer*sqrt(max(.001,(1.-1./length(p))*(1.-dot(vel,vel))))/(1.+dot(vel,ray));
  float temp=disk.y*pow(3.5/r,.76)*(.83+.31*structure+.16*fil+.45*flare)*sqrt(g);
  vec3 spectrum=mix(vec3(1,.055,.006),vec3(1,.43,.105),smoothstep(.32,.81,temp));
  spectrum=mix(spectrum,vec3(1.,.91,.75),smoothstep(.72,1.3,temp));
  spectrum=mix(spectrum,vec3(.59,.8,1.),smoothstep(1.25,1.85,temp));
  float emission=pow(4.35/r,1.9)*(.12+.39*density+thread+.24*grain*activity.x+flare*echo.y*16.+pulse*.75);
  float opacity=1.-exp(-tau);
  light.rgb+=light.a*opacity*spectrum*min(96.,emission*g*g*g*g);
  light.a*=1.-opacity;
 }
 // Affine Schwarzschild orbit: x'' = -3 L² x / (2 r^5), Rs=1.
 vec3 accel(vec3 x,float L2){
  float u=inversesqrt(max(.5,dot(x,x)));
  return -1.5*L2*x*u*u*u*u*u;
 }
 void main(){
  vec2 screen=(gl_FragCoord.xy-.5*res)*2./res.y;
  vec3 view=normalize(basis*vec3(screen*lens,1));
  float gamma=inversesqrt(1.-dot(velocity,velocity)),mu=dot(view,velocity);
  vec3 ray=normalize(view+velocity*gamma*(mu*gamma/(1.+gamma)-1.));
  float R=length(eye),lapse=sqrt(1.-1./R);
  float observer=1./(gamma*(1.-mu)*lapse);
  vec3 x=eye,n=x/R;
  // An azimuthal shift in the local frame offsets the capture cone.
  ray=normalize(ray+disk.z*.48*cross(vec3(0,1,0),n)/(R*R));
  vec3 v=n*dot(ray,n)+(ray-n*dot(ray,n))/lapse;
  vec3 L=cross(x,v);
  float L2=dot(L,L),path=0.,depth=55.;
  vec4 light=vec4(0,0,0,1);
  bool escaped=false;
  float jitterStep=hash(gl_FragCoord.xy);
  vec3 impact=vec3(13.5*sin(echo.z),.6,13.5*cos(echo.z));
  for(int i=0;i<640;i++){
   float r=length(x);
   if(r<1.006||light.a<.006)break;
   if(r>27.&&dot(x,v)>0.){escaped=true;break;}
   float rho=length(x.xz),height=disk.x*(.055+.033*rho);
   float h=min(1.,r*(r<3.5?.062/quality.w:.155)/quality.x);
   if(disk.w>0.&&rho<2.&&abs(x.y)>1.5)h=min(h,max(.13,.36*rho));
   if(rho<14.6&&rho>1.1){
    float gap=max(0.,abs(x.y)-height*2.8);
    float stride=height*2./(quality.y*(.26+abs(v.y)));
    h=min(h,max(stride,gap*.82));
   }
   vec3 halfV=v+.5*h*accel(x,L2);
   vec3 next=x+h*halfV;
   // Transport the orbit and tangent together, preserving |x cross v|.
   if(disk.z!=0.){
    mat2 drag=rot(-.56*disk.z*h/(r*r*r));
    next.xz=drag*next.xz;
    halfV.xz=drag*halfV.xz;
   }
   float ds=length(next-x);
   vec3 dir=(next-x)/max(ds,.000001),shade;
   float hit;
   bool solid=false;
   if(rho>3.&&abs(x.y)<8.)solid=intersectRock(x,dir,ds,shade,hit);
   if(solid)ds=hit;
   vec3 p=x+dir*ds*(.36+.28*jitterStep);
   if(rho<14.6)plasma(light,p,dir,ds,path,observer);
   if(disk.w>0.&&rho<4.&&abs(p.y)>1.6){
    vec3 center=x+dir*ds*.5;
    float along=clamp(-dot(center.xz,dir.xz)/max(.001,dot(dir.xz,dir.xz)),-ds*.5,ds*.5);
    p=center+.56*along*dir;
    float width=.12+.057*abs(p.y);
    float jet=smoothstep(1.65,3.5,abs(p.y))*exp(-dot(p.xz,p.xz)/(width*width)-abs(p.y)*.16);
    light.rgb+=light.a*ds*vec3(.051,.14,.34)*jet*(.24+.7*noise3(vec3(p.xz*2.,abs(p.y)-clock*2.)));
   }
   if(activity.w<12.&&echo.w>0.){
    vec3 d=p-impact;
    d.y*=2.;
    float cloud=exp(-dot(d,d)/(.08+.15*activity.w*activity.w));
    light.rgb+=light.a*ds*vec3(1.,.34,.095)*cloud*(14.*exp(-activity.w*4.)+.24*exp(-activity.w*.34)*noise3(p*4.));
   }
   if(solid){light.rgb+=light.a*shade;light.a=0.;}
   if(depth==55.&&light.a<.75)depth=path+ds*.5;
   path+=ds/max(.12,1.-1./r);
   v=halfV+.5*h*accel(next,L2);x=next;
  }
  vec3 stars=sky(normalize(v));
  if(escaped)light.rgb+=light.a*stars*pow(observer,3.);
  color=vec4(min(light.rgb,vec3(180)),depth);
 }`;
 const resolve=common+`
 uniform sampler2D frame,previous;
 uniform mat3 basis,oldBasis;
 uniform vec3 displacement;
 uniform vec4 params;
 void main(){
  vec4 cur=texture(frame,uv);
  vec3 world=basis*normalize(vec3((uv-.5)*2.*res/res.y*params.x,1.))*cur.a+displacement;
  vec3 prior=transpose(oldBasis)*world;
  vec2 old=.5+.5*prior.xy/max(.01,prior.z)/params.y*res.y/res;
  vec4 prev=texture(previous,old);
  float weight=params.z*(1.-smoothstep(.025,.22,abs(prev.a-cur.a)/max(.1,cur.a)));
  if(any(greaterThan(abs(old-.5),vec2(.5)))||prior.z<=0.)weight=0.;
  vec3 lo=cur.rgb,hi=lo;
  for(int i=0;i<4;i++){
   vec2 offset=i<2?vec2(1,0):vec2(0,1);
   vec3 tap=texture(frame,uv+offset*(i%2==0?1.:-1.)/res).rgb;
   lo=min(lo,tap);hi=max(hi,tap);
  }
  vec2 blur=(old-uv)*min(.42*params.w,.024/max(.001,length(old-uv)));
  vec3 hdr=mix(cur.rgb,clamp(prev.rgb,lo,hi),weight);
  for(int i=1;i<=3;i++){
   vec4 tap=texture(frame,uv+blur*float(i)/3.);
   hdr=mix(hdr,tap.rgb,.18*(1.-smoothstep(.05,.35,abs(tap.a-cur.a)/max(.1,cur.a))));
  }
  color=vec4(hdr,cur.a);
 }`;
 const meter=common+`
 uniform sampler2D frame,previous;
 uniform float dt;
 void main(){
  vec3 mean=textureLod(frame,vec2(.5),15.).rgb;
  float target=clamp(.43/sqrt(.025+dot(mean,vec3(.25,.65,.1))),.16,1.8);
  float old=texture(previous,vec2(.5)).r;
  color=vec4(mix(old,target,old==0.?1.:1.-exp(-dt*(target<old?2.:.7))));
 }`;
 const finish=common+`
 uniform sampler2D frame,exposure;
 uniform vec2 optics;
 void main(){
  vec2 q=uv-.5;
  vec3 x=textureLod(frame,uv,0.).rgb;
  x.r=mix(x.r,textureLod(frame,uv+q/res,0.).r,.25);
  vec3 glow=vec3(0);
  for(int j=0;j<4;j++){
   float level=1.5+1.45*float(j);
   vec2 off=.55*exp2(level)/res;
   glow+=.25*(textureLod(frame,uv+off,level)+textureLod(frame,uv-off,level)
    +textureLod(frame,uv+off*vec2(-1,1),level)+textureLod(frame,uv+off*vec2(1,-1),level)).rgb;
  }
  vec3 spike=textureLod(frame,uv+vec2(.012,0),2.).rgb+textureLod(frame,uv-vec2(.012,0),2.).rgb;
  x+=optics.x*(glow*.048+spike*.009)*smoothstep(0.,.008,x.r+glow.r*.014);
  x*=texture(exposure,vec2(.5)).r*(1.-.64*dot(q,q));
  x=x*(2.32*x+.03)/(x*(2.43*x+.59)+.14);
  float grain=(hash(gl_FragCoord.xy+fract(clock))-.5)*(.0039+.033*optics.y);
  color=vec4(pow(clamp(x,0.,1.),vec3(.4545))+grain,1);
 }`;
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('Odyssey requires WebGL2 and HDR framebuffers');
 const vertex=`#version 300 es
 out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(2.*uv-1.,0,1);
 }`;
 function link(source){
  const pr=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
   gl.attachShader(pr,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(pr);
  return pr;
 }
 function program(pr){
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getAttachedShaders(pr).map(sh=>gl.getShaderInfoLog(sh)).join(' ')+gl.getProgramInfoLog(pr));
  const loc={};
  for(let i=0;i<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(pr,i).name.replace('[0]','');
   loc[name]=gl.getUniformLocation(pr,name);
  }
  return {pr,loc};
 }
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 const links=[scene,resolve,meter,finish].map(link);
 s.linked={gl,parallel,program:links[0]};
 let programs;
 const T=gl.TEXTURE_2D,V=gl.TEXTURE_3D,F=gl.FRAMEBUFFER;
 const textures=[];
 function texture(target=T,filter=gl.LINEAR,repeat=false){
  const tex=gl.createTexture();textures.push(tex);gl.bindTexture(target,tex);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,filter);
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?filter:gl.LINEAR);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,axis,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  return tex;
 }
 const field=texture(T,gl.LINEAR,true),noise=new Uint8Array(256*256*2);
 for(let i=0;i<65536;i++)noise[i*2]=random()*256;
 for(let i=0;i<65536;i++)noise[i*2+1]=noise[2*(((i+37)&255)+(((i>>8)+17)&255)*256)];
 gl.texImage2D(T,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,noise);
 const objects=texture(T,gl.NEAREST);
 gl.texImage2D(T,0,gl.RGBA32F,64,64,0,gl.RGBA,gl.FLOAT,null);
 const cells=texture(V,gl.NEAREST);
 gl.texImage3D(V,0,gl.RGBA16UI,32,10,32,0,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,null);
 const targets=Array.from({length:5},(_,i)=>({
  fbo:gl.createFramebuffer(),tex:texture(T,i===1||i===2?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
 }));
 s.dispose=()=>{
  targets.forEach(x=>gl.deleteFramebuffer(x.fbo));
  links.forEach(pr=>gl.deleteProgram(pr));
  textures.forEach(x=>gl.deleteTexture(x));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
 let W=0,H=0,count=0,old,scale=1,average=.017;
 function pass(index,out,uniforms,inputs){
  const {pr,loc}=programs[index];gl.useProgram(pr);
  gl.bindFramebuffer(F,out?.fbo??null);
  gl.viewport(0,0,index===2?1:out?W:canvas.width,index===2?1:out?H:canvas.height);
  for(const [key,v] of Object.entries({res:[W,H],clock:time,...uniforms})){
   if(loc[key]==null)continue;
   if(typeof v==='number')gl.uniform1f(loc[key],v);
   else if(v.length===9)gl.uniformMatrix3fv(loc[key],false,v);
   else gl['uniform'+min(4,v.length)+'fv'](loc[key],v);
  }
  let i=0;
  for(const [key,tex] of Object.entries(inputs)){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(tex===cells?V:T,tex);gl.uniform1i(loc[key],i++);
  }
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 s.draw=(p,a)=>{
  programs??=links.map(program);
  const o=a.presetParams||{},m=o.model??0,q=[.59,.8,1,1.25,1.55][Math.round(o.quality??2)];
  const dt=min(.1,a.analysisDt??a.dt??.016),step=min(.25,a.dt??.016);
  if(model!==m){model=m;old=null;steering=null;sides.fill(0);travel=0;}
  time+=step;listen(a,dt,step,m,o);
  const cam=pose(travel,m,audio.dolly),prior=old||cam;
  populate(o,m,cam.eye,step);
  cam.basis=[...cam.right,...cam.up,...cam.forward];
  const delta=stabilize(cam,old,step);
  const w=max(1,Math.round(p.width*(a.shaderScale??1))),h=max(1,Math.round(p.height*(a.shaderScale??1)));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  average+=.055*(dt-average);
  if(!count||o.adaptive===0)scale=1;
  else if(count%48===0){
   if(average>.019)scale=max(.4,scale-.1);
   if(average<.015)scale=min(1,scale+.05);
  }
  const ratio=min(1,(o.resolution??.8)*sqrt(q)*scale);
  if(W!==Math.ceil(w*ratio)||H!==Math.ceil(h*ratio)){
   W=Math.ceil(w*ratio);H=Math.ceil(h*ratio);old=null;
   targets.forEach(({tex,fbo},i)=>{
    if(i>=3&&count)return;
    gl.bindTexture(T,tex);gl.texImage2D(T,0,gl.RGBA16F,i>=3?1:W,i>=3?1:H,0,gl.RGBA,gl.HALF_FLOAT,null);
    if(i===1||i===2)gl.generateMipmap(T);
    gl.bindFramebuffer(F,fbo);gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,tex,0);
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete HDR buffer');
   });
  }
  gl.bindTexture(V,cells);gl.texSubImage3D(V,0,0,0,0,32,10,32,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,grid);
  gl.bindTexture(T,objects);gl.texSubImage2D(T,0,0,0,64,64,gl.RGBA,gl.FLOAT,bodies);
  const [raw,A,B,C,D]=targets,even=count%2===0,current=even?A:B,history=even?B:A,exposure=even?C:D;
  const b=audio.bands,taa=o.history??.65;
  pass(0,raw,{eye:cam.eye,basis:cam.basis,lens:cam.lens,velocity:cam.velocity,
   bands:[b[0],b[1],b[2],(b[3]+b[4])*.5],activity:[b[5],flow,audio.shock,audio.flash],
   quality:[(o.integration??1)*q,(o.samples??6)*q,(o.detail??1)*q*(m===2?1.4:1),(o.ring??1)*(m===4?1.6:1)],
   disk:[o.thickness??1,o.heat??1,m===5?.84:(o.spin??0),o.jets??1],
   echo:[delay,(o.echo??1)*(m===4?2.5:1),.017*time+1.7,o.rocks??1],
   events:audio.events},{field,cells,objects});
  pass(1,current,{basis:cam.basis,oldBasis:prior.basis,displacement:delta,
   params:[cam.lens,prior.lens,old?taa:0,old?(o.blur??.6):0]},{frame:raw.tex,previous:history.tex});
  gl.bindTexture(T,current.tex);gl.generateMipmap(T);
  pass(2,exposure,{dt},{frame:current.tex,previous:(even?D:C).tex});
  pass(3,null,{optics:[o.bloom??.8,o.grain??.15]},{frame:current.tex,exposure:exposure.tex});
  old=cam;count++;
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
}
if(!s.preparing)s.draw(p,a);
