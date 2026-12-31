// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Cais de uma lasca · pedras suspensas e ferro nativo
// Each spur gives birth to two smaller broken crescents. A fragment is
// an instance of the same masonry, right down to the missing voussoir.
if(!s.mesh){
 const vertex=`
 void main(){
  tag=C;info=B;st=vec4(uv,0.,0.);
  if(C.x<0.){world=vec3(uv,0.);gl_Position=vec4(2.*uv-1.,.99998,1.);return;}
  float u=uv.x,v=uv.y;
  vec3 p;
  if(C.x>1.5){
   float a=(u+.5)*tau;
   float w=1.+.085*sin(a*5.+B.z)+.035*cos(a*11.-B.z);
   p=vec3(vec2(cos(a),sin(a))*w*A.w,B.y*v);
   st.zw=vec2(u*18.,p.z);
  }else{
   // The cross-section returns underneath. Two bevels keep the lip
   // readable from the shadow side.
   const vec2 section[11]=vec2[11](vec2(.582,.040),vec2(.603,.013),vec2(.684,0.),
    vec2(.965,0.),vec2(1.,.036),vec2(1.,.185),vec2(.968,.209),
    vec2(.949,.34),vec2(.65,.34),vec2(.625,.255),vec2(.582,.040));
   vec2 q=section[int(v*10.+.5)];
   float endCap=C.w;
   float angle=B.x+u*B.y;
   float rib=floor((angle-B.x)*5.+.01);
   float ridge=sin(17.*angle+1.2)+.53*cos(33.*angle);
   if(endCap!=0.){
    // Fan from the section interior to the section outline.
    angle=B.x+max(0.,endCap)*B.y;
    ridge=sin(17.*angle+1.2)+.53*cos(33.*angle);
    q=mix(vec2(.782,.133),q,u);
   }
   q.x+=.012*ridge+.034*sin(3.*angle+1.);
   q.y*=.84+.21*cos(7.*angle)+.09*cos(27.*angle);
   q.y+=.033*sin(5.*angle)+.012*ridge;
   p=vec3(q.x*vec2(cos(angle),sin(angle)),q.y)*A.w;
   p.yz=turn(C.y)*p.yz;
   p.xy=turn(B.z)*p.xy;
   st.zw=vec2(angle,q.y);
  }
  world=p+A.xyz;
  vec3 d=world-vec3(pose.xy,0.);
  d.xy=turn(pose.w)*d.xy;
  vec2 yz=turn(-pose.z)*d.yz;
  float depth=yz.x,f=1.62*min(1.,view.z*1.14);
  gl_Position=vec4(d.x*f/view.z,-yz.y*f,depth*1.00035-.062,depth);
 }`;
 const fragment=`
 vec3 air(vec3 dir){
  float beam=dot(dir,normalize(vec3(.32,.71,.64)));
  float sun=pow(sat(beam),9.);
  vec3 low=vec3(.037,.128,.188),day=vec3(.76,.752,.624);
  return mix(low,day,sat(.12+.76*dir.y+.32*dir.x))+.47*sun*vec3(1.,.76,.46);
 }
 void main(){
  vec2 screen=(2.*gl_FragCoord.xy/view.xy-1.)*vec2(view.z,1.)/(1.62*min(1.,view.z*1.14));
  vec3 ray=vec3(screen.x,turn(pose.z)*vec2(1.,-screen.y));ray.xy=turn(-pose.w)*ray.xy;ray=normalize(ray);
  vec3 mist=air(ray);
  if(tag.x<0.){color=printFilm(mist);return;}
  vec3 N=normalize(cross(dFdx(world),dFdy(world)));
  if(dot(N,ray)>0.)N=-N;
  vec3 L=normalize(vec3(.63,.35,-.78));
  float D=distance(vec3(pose.xy,0.),world);
  bool pillar=tag.x>1.5;
  vec2 p=pillar?vec2(st.z,st.w+info.x):tag.w!=0.?vec2(st.x*4.,st.y*6.):vec2(st.z*4.,st.y*5.);
  float mineral=rock(p*vec2(1.45,4.1));
  float grit=rock(p*vec2(15.,22.)+mineral*1.7);
  float fleck=grain(p*97.);
  float wash=rock(p*vec2(1.1,.48)+grit*.36);
  float scale=max(.0001,fwidth(p.x));
  float pitch=p.x*(pillar?1.:2.75);
  float joint=abs(fract(pitch)-.5);
  float grooves=line(joint,.023,min(.45,scale*1.4))*(1.-smoothstep(.04,.27,scale));
  float shade=smoothstep(.21,.72,wash+.21*(grit-.5));
  float lit=max(0.,dot(N,L));
  float sky=max(0.,-N.z);
  float edge=pow(1.-sat(-dot(N,ray)),3.);
  float stone=.29+.51*wash+.52*(grit-.5)+.35*mineral+.28*(fleck-.5)-grooves*.29;
  vec3 cold=vec3(.032,.053,.083)+sky*vec3(.048,.101,.14);
  vec3 warm=mix(vec3(.18,.113,.095),vec3(.78,.52,.29),shade);
  vec3 c=stone*(cold+warm*lit*(.52+.25*sky));
  c+=edge*vec3(.09,.105,.11)*(.35+.65*lit);
  float occlusion=1.;
  if(pillar){
   float ledge=fract((st.w+info.x)*.127);
   float gap=abs(fract(st.z*2.12)-.5);
   float rib=smoothstep(.034,.093,gap);
   c*=(.51+.18*shade+.23*smoothstep(.03,.18,ledge))*(.5+.5*rib);
   float floorId=floor((st.w+info.x)*.127);
   float bay=fract(st.z*1.167+.29*floorId);
   float port=1.-smoothstep(.043,.055,abs(bay-.5));
   float crack=port*line(ledge-.43,.114,.008);
   c+=vec3(1.,.49,.17)*crack*smoothstep(.48,.85,grain(vec2(floorId,floor(st.z*1.167+.29*floorId))))*.65;
   c*=.68+.32*smoothstep(.14,.23,ledge);
   float band=line(ledge-.75,.014,.008);
   c+=band*vec3(.23,.11,.035)*lit;
  }else{
   float seam=abs(fract(st.z*2.95+.2)-.5);
   float w=fwidth(st.y);
   float ridge=line(st.y-.144,.008,w)+line(st.y-.82,.006,w);
   float inset=smoothstep(.34,.42,st.y)*(1.-smoothstep(.68,.72,st.y));
   float section=fract(st.z*1.45);
   float strut=smoothstep(.32,.45,abs(section-.5));
   c*=1.-.56*inset*(1.-strut);
   float z0=st.y+.008*(grit-.5);
   float canal=line(z0-.197,.031,.003+w)+line(z0-.284,.005,w);
   float studs=line(z0-.196,.013,.003+w)*line(abs(fract(st.z*8.)-.5),.21,.023+scale);
   float stria=line(fract(79.*z0+.2*wash)-.5,.135,w*75.)*(1.-smoothstep(.002,.01,w));
   c*=1.-.61*canal-.15*stria;
   c+=vec3(.54,.39,.25)*(.42*studs+.21*stria)*shade;
   c*=.76+.24*smoothstep(.02,.3,abs(section-.5));
   c*=1.-.38*line(seam,.009,min(.25,fwidth(st.z)*2.))*(1.-smoothstep(.04,.17,scale));
   float d=score.x-.085-abs(st.w)*.98-.21*st.x-.105*tag.z;
   float wake=score.y*smoothstep(-.12,.075,d)*exp(-max(0.,d)*2.1);
   float side=info.w;
   float scar=line(st.y-.232,.0045,w)+.47*line(st.y-.244,.002,w);
   float ore=smoothstep(.57,.84,grit+wash*.34);
   float hot=ridge*(.34+.55*ore)+scar*ore;
   float signet=1.-smoothstep(.005,.008,abs(st.x-.82));
   if(tag.w!=0.){hot=0.;signet=0.;c=mix(c*.61,vec3(.17,.12,.083)*stone,.28);}
   float marker=signet*(.44+.56*ore);
   hot+=marker*(.21+1.3*line(st.y-.2,.13,w));
   c*=1.-.62*wake*(.46+.54*shade);
   c+=vec3(1.,.44,.098)*(hot*(.49+1.1*wake+side*.31)+.29*wake*ridge+marker*.35);
   c+=vec3(.37,.135,.042)*side*(.18+.19*sky)*shade;
   if(tag.x>.5)c=c*1.48+vec3(.58,.203,.035)*(1.+score.w*.5);
  }
  // Light shafts live in the rock coordinate frame.
  float shaft=world.x-.52*world.y;
  float split=.5+.5*cos(shaft*.75+world.z*.27+score.z);
  float haze=1.-exp(-.017*D-.00038*D*D);
  haze+=.26*split*split*smoothstep(3.,28.,D)*(1.-haze);
  if(pillar)haze=mix(haze,1.,smoothstep(.78,1.,st.y)+1.-smoothstep(0.,.13,st.y));
  haze=mix(haze,1.,smoothstep(45.,66.,D));
  if(tag.x>.5&&tag.x<1.5)haze*=.64;
  color=printFilm(mix(c,mist,haze));
 }`;
 s.mesh=tideMesh(s,vertex,fragment,[[88,10,32],[32,10,288],[32,1,120],[1,1,1],[1,10,300]],2400000);
}
const m=tideSignal(a,s),options=a.presetParams??{};
const [close,far,columns,sky,caps]=s.mesh.batches;
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x));
const noise=n=>.5+.5*Math.sin(74.17*n+5.1*Math.sin(n*3.53+1.3));
if(!s.route){
 s.z=-1.42;s.lean=0;s.wait=0;s.vel=0;s.flash=0;s.fall=[];
 s.route=[];s.lastDrop=-10;s.rest=0;s.hold=0;s.shadow=0;s.next=0;
}
const span=n=>11.7*n+2.1*Math.sin(n*1.86);
const routeKey=(a.seed??1337)%997;
const floor=n=>({x:n?2.38*Math.sin(n*1.9):0,y:n?1.45*Math.cos(n*1.41):0,z:span(n),r:6+.95*Math.sin(n*2.6),n});
const at=(node,side)=>[node.x+side*node.r*1.24,node.y+.07*node.r,node.z+node.r*.18];
const addFloor=()=>{const f=floor(s.next++);f.side=0;f.goal=[f.x,f.y,f.z];s.route.push(f);};
while(s.route.length<9)addFloor();
const held=a.reducedMotion||options.passage===0;
const dt=m.dt;
if(!held)s.wait+=m.step*(m.quiet<.6?1:0);
s.rest-=dt;
s.hold=Math.max(0,s.hold-dt);
const first=s.route[0],next=s.route[1];
if(!next.chosen&&s.z>=first.z-.36){
 next.chosen=true;
 const bias=.31+.54*(m.balance-.285)+2.7*m.contrast+.032*Math.sin(next.n*2.13)+.046*Math.tanh((m.spacing-.54)*4);
 next.side=bias>.349?1:bias<.282?-1:0;
 if(next.n%3===1&&!next.side)next.side=bias>.33?1:-1;
 if(first.side*next.side<0&&next.z-first.z<13)next.side=0;
 if(first.side===next.side&&first.side&&s.previous?.side===first.side)next.side=0;
 next.goal=next.side?at(next,next.side):[next.x,next.y,next.z];
}
if(m.hit&&m.low>m.high*.8&&s.hold<=0){s.flash=m.now;s.pulse=m.fire;}
if(!held&&s.z>4&&s.rest<0&&m.body>.44&&m.hit&&s.z-first.z>2.8&&next.z-s.z>4){
 s.hold=1.48;s.rest=21;
}
const go=ease((s.wait-3.1)/2.6);
const speed=go*(.96+.95*ease((s.z+1.2)/5))*(m.quiet>1.25||s.hold>.26?0:1);
s.vel+=(speed-s.vel)*-Math.expm1(-m.step/(s.hold>.26?.16:.72));
if(s.hold>.24&&s.vel<.06)s.vel=0;
if(!held)s.z+=s.vel*m.step*(options.passage??1);
const z=s.z;
if(!held)s.lean=ease((s.wait-.65)/5.2);
const lean=s.lean;
const u=(z-first.goal[2])/(next.goal[2]-first.goal[2]);
const t=ease((u-.065)/.91);
const X=first.goal[0]+(next.goal[0]-first.goal[0])*t;
const Y=first.goal[1]+(next.goal[1]-first.goal[1])*t;
const dip=4*sat(u)*(1-sat(u));
const initial=first.n===0?1-lean:0;
const x=X-.76*initial+.44*dip*Math.sin(first.n*2.1);
const margin=(1-t)*(first.side?.25:1)+t*(next.side?.25:1);
const y=Y-3.87*initial-margin*(1.42-.41*Math.sin(.37*z))-.48*dip;
const yaw=.036+(a.presetParams?.shardCameraTurn??.165)*dip*Math.sign(next.goal[0]-first.goal[0]);
// Reach past vertical without a roll. The lit underside of the old
// crescent reappears in the same direction as the new entrance.
const pitch=1.26-.46*initial+.19*Math.cos(z*.39)*(.91-.56*initial)
 +.61*ease((Math.sin(.136*z)-.26)/.74)*ease((z-12)/12);
if(s.hold<.24)s.shadow=m.now-s.flash;
const transit=s.shadow;
if((s.fall.length===0&&s.lastDrop<0||m.hit&&m.now-s.lastDrop>2.05||s.hold===1.48||m.sustain&&m.weight>.035&&m.now-s.lastDrop>5.6)&&dt>0){
 const toss=noise(routeKey+17*(s.drops??0));
 s.drops=(s.drops??0)+1;
 const alt=s.drops===1?1:-s.lastHand;
 s.lastHand=alt;s.lastDrop=m.now;
 // On the arrest, send the witness through the light just above
 // the selected mouth, even when the eye is looking past vertical.
 const stopped=s.hold===1.48;
 const ahead=stopped?1.48*Math.cos(pitch)+.86:1.98;
 // Freeze the launch conditions. Each fragment carries its own
 // spin and rebound, including through a musical stop.
 s.fall.push({x:x+(.39+.32*toss)*alt,y:y+ahead,z:z+(stopped?1.46:1.02),
  life:0,alt,pace:.78+.21*toss+.32*m.tone,stopped,
  spin:alt*(.82+1.04*toss),bounce:.99+.43*noise(routeKey+s.drops*31)});
}
for(const rock of s.fall){
 rock.life+=dt*rock.pace;
 const q=rock.life;
 const bounce=Math.max(0,q-.67);
 const h=.68*q*q-rock.bounce*bounce+.67*bounce*bounce;
 const r=.126+.078*sat(q)+(rock.stopped?.036:0);
 far.add(rock.x+rock.alt*(.32*q-.55*bounce),rock.y+q*(rock.stopped?-.22:.45),rock.z+h-z,r,-1.14,5.37,q*rock.spin,1,1,.87*Math.sin(2.34*q),0);
}
s.fall=s.fall.filter(r=>r.life<7.5&&r.z-z>-5);
function spur(cx,cy,cz,r,rot,level,heat,hand=0){
 const batch=r>3&&cz-z<45?close:far;
 batch.add(cx,cy,cz-z,r,-1.14,5.37,rot,heat,0,level===0?.025*Math.sin(cz):-.09,level);
 if(cz-z<46)for(const cap of [-1,1])caps.add(cx,cy,cz-z,r,-1.14,5.37,rot,heat,0,level===0?.025*Math.sin(cz):-.09,level,cap);
 if(level===2||cz-z>64&&level>0)return;
 for(const k of [-1,1]){
  const dx=k*r*1.24,dy=r*.07,angle=level?rot:0;
  spur(cx+dx*Math.cos(angle)-dy*Math.sin(angle),cy+dx*Math.sin(angle)+dy*Math.cos(angle),cz+.18*r,r*.395,rot+k*.83,level+1,level?heat*.55:hand*k>0?1:0);
 }
}
for(const f of s.previous?[s.previous,...s.route]:s.route){
 const rot=f.n?.38*Math.sin(f.n*4.38)+f.n*.87:-.27;
 spur(f.x,f.y,f.z,f.r,rot,0,0,f.side);
}
for(let j=0;j<48;j++){
 const theta=j*2.39996,r=12.9+noise(j+1)*27;
 const x0=r*Math.cos(theta),y0=r*Math.sin(theta);
 if(Math.abs(x0)<11&&Math.abs(y0)<11)continue;
 const radius=.54+2.31*noise(2*j+7);
 const base=83.97*noise(3*j+5),length=20+19*noise(5*j);
 const h=base+Math.floor((z+77-base)/84)*84;
 for(const start of [h,h-84]){
  const height=start-z;
  columns.add(x0,y0,height,radius,start, length,j,0,2);
  if(height>-36&&height<60){
   far.add(x0,y0,height+length*.24,radius*1.73,-1.14,5.37,j,0,0,.13,2);
   far.add(x0,y0,height+length*.24+radius*.89,radius*1.37,-1.14,5.37,j,0,0,.13,2);
  }
 }
}
sky.add(0,0,0,0,0,0,0,0,-1);
s.mesh.render(p,a,[Math.min(6,transit),(s.pulse||0)*(options.afterglow??1),z*.27,m.fire],[x,y,pitch,yaw]);
if(z>=next.goal[2]){s.previous=s.route.shift();addFloor();}
