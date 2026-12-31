// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Laser na fumaça. The director owns the shutters. A persistent flow field
// belongs to the room, independent of the current projection and its color.
const vertex=`#version 300 es
void main(){
 vec2 corner=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(corner*2.-1.,0.,1.);
}`;

// Bake a periodic stream function once. RG stores its perpendicular gradient,
// BA two scales of suspended material. Filtering the curl keeps eddies coherent.
const atlasSource=`#version 300 es
precision highp float;
uniform float seed;
out vec4 field;
float hash(vec2 id,float size){
 vec3 p=fract((mod(id,size).xyx+seed)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
vec3 noiseD(vec2 uv,float size){
 vec2 p=uv*size,i=floor(p),f=fract(p);
 vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f-1.)*(f-1.);
 float a=hash(i,size),b=hash(i+vec2(1,0),size);
 float c=hash(i+vec2(0,1),size),d=hash(i+1.,size);
 float k=a-b-c+d;
 return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,
             (vec2(b-a,c-a)+k*u.yx)*du);
}
void main(){
 vec2 p=gl_FragCoord.xy/vec2(1024.);
 vec3 a=noiseD(p,9.),b=noiseD(p+.17,18.),c=noiseD(p+.29,36.);
 vec2 flow=(a.zy+.55*b.zy+.29*c.zy)*vec2(1.,-1.);
 float thin=noiseD(p+.43,72.).x*.51+noiseD(p,144.).x*.30+
            noiseD(p+.2,288.).x*.13+noiseD(p,512.).x*.06;
 field=vec4(.5+.27*flow,.54*a.x+.28*b.x+.18*c.x,thin);
}`;

const geometry=`// The same half-spaces define the moving solids in both the air and light passes.
// The four-, five- and six-sided pieces occupy consecutive plane ranges.
const int pieces=3;
uniform vec3 iHull[15];
uniform vec4 iBody[pieces]; // center and velocity in camera space, per second
uniform vec3 iSpin;
int firstPlane(int id){return id*(7+id)/2;}
vec3 solid(vec2 p,int id){
 vec3 closest=vec3(0.,0.,-100.);
 for(int j=0;j<6;j++){
  if(j>=4+id)break;
  vec3 plane=iHull[firstPlane(id)+j];
  float d=dot(plane,vec3(p,1.));
  if(d>closest.z)closest=vec3(plane.xy,d);
 }
 return closest;
}
`;
const fluidSource=`#version 300 es
precision highp float;
precision highp sampler2D;
${geometry}
// A small Eulerian grid carries momentum and two smoke tracers between frames.
// Pressure is in grid units, velocity in stage units per second. Bias signed
// channels around 0.5 so the same solver also runs on RGBA8 targets.
uniform sampler2D history,atlas,pressure;
uniform vec4 stepInfo; // dt, accumulated flow time, impulse, initial fill
uniform vec2 extent;
uniform int pass;
out vec4 result;
vec4 sampleAt(vec2 uv){return texture(history,clamp(uv,vec2(.001),vec2(.999)));}
vec2 velocity(vec2 uv){return sampleAt(uv).xy*2.-1.;}
vec4 field(vec2 uv){return texture(atlas,uv);}
void main(){
 vec2 cell=1./vec2(textureSize(history,0)),uv=gl_FragCoord.xy*cell;
 vec2 x=vec2(cell.x,0.),y=vec2(0.,cell.y);
 if(pass==1){
  vec2 l=velocity(uv-x),r=velocity(uv+x),b=velocity(uv-y),t=velocity(uv+y);
  float div=.5*(r.x-l.x+t.y-b.y),curl=.5*(r.y-l.y-t.x+b.x);
  result=vec4(.5,.5+.5*div,.5+.5*curl,1.);
  return;
 }
 vec4 center=texture(pressure,uv);
 if(pass==2||pass==3){
  vec4 l=texture(pressure,uv-x),r=texture(pressure,uv+x);
  vec4 b=texture(pressure,uv-y),t=texture(pressure,uv+y);
  if(pass==2){
   result=vec4(.25*(l.x+r.x+b.x+t.x-(center.y-.5)),center.yzw);
   return;
  }
  vec4 air=sampleAt(uv);
  vec2 grad=vec2(abs(t.z-.5)-abs(b.z-.5),abs(l.z-.5)-abs(r.z-.5));
  vec2 confinement=grad/(length(grad)+.0008)*(center.z-.5);
  air.xy-=.5*vec2(r.x-l.x,t.x-b.x);
  air.xy+=confinement*min(.44,stepInfo.x*11.);
  result=clamp(air,0.,1.);
  return;
 }
 float dt=stepInfo.x,time=stepInfo.y,kick=stepInfo.z;
 vec2 p=(uv*2.-1.)*extent;
 vec2 back=.5*dt/extent;
 vec2 v=velocity(uv);
 vec2 foot=uv-back*velocity(uv-back*v*.5);
 vec4 past=sampleAt(foot);
 vec2 src=p*.216+vec2(-.067,.036)*time;
 vec4 plume=field(src+.092*(field(src*.72+time*.014).xy-.5));
 vec2 wind=field(p*.16+vec2(.023,-.013)*time).xy-.5;
 vec2 target=vec2(.19*cos(.85*time+p.y*2.3),.086)+wind*(.71+.43*kick);
 vec2 speed=mix(past.xy*2.-1.,target,1.-exp(-dt*1.41));
 float fresh=smoothstep(.19,.83,plume.z*.78+.22*plume.w);
 float dye=mix(past.z,fresh,1.-exp(-dt*.75));
 float wake=past.w*exp(-dt*1.37);
 if(stepInfo.w>.5){speed=target;dye=fresh;wake=0.;}
 // An expanding bass impulse entrains vapour in a pair of rolling jets.
 vec2 jet=p-vec2(.08*sin(time),-.48);
 speed+=jet*(dt*7.2*kick*exp(-4.8*dot(jet,jet)));
 for(int i=0;i<pieces;i++){
  vec3 hit=solid(p,i);
  vec2 q=p-iBody[i].xy,n=hit.xy;
  vec2 surface=iBody[i].zw+vec2(-q.y,q.x)*iSpin[i];
  float d=max(0.,hit.z);
  float grip=exp(-d*19.);
  vec2 dv=surface-speed;
  speed+=(.64*dv+.36*n*dot(dv,n))*(1.-exp(-dt*35.*grip));
  float curl=exp(-d*8.)*(1.-grip);
  speed+=vec2(-n.y,n.x)*iSpin[i]*(dt*.58*curl);
  float rim=exp(-d*30.)*min(1.,.24+length(dv));
  wake=max(wake,rim);
  dye+=dt*3.6*rim;
  // Shed counter-rotating vortices and let them carry a little mist
  // away from both shoulders as the piece turns.
  vec2 travel=iBody[i].zw/(.08+length(iBody[i].zw));
  vec2 offset=vec2(-travel.y,travel.x)*.117;
  vec2 aft=q+.135*travel;
  vec2 a=aft-offset,b=aft+offset;
  float l=exp(-dot(a,a)*64.),r=exp(-dot(b,b)*64.);
  speed+=dt*16.*(vec2(-a.y,a.x)*l-vec2(-b.y,b.x)*r);
  wake=max(wake,.29*(l+r)*smoothstep(.0,.11,d));
  if(hit.z<0.){speed=surface;dye=.005;wake=0.;}
 }
 result=clamp(vec4(.5+.5*speed,dye,wake),0.,1.);
}
`;

const roomGeometry=`
// Projector and observer use exactly the same first-hit test. Units are
// metres. Parameter t=1 reaches the supplied endpoint for a segment ray.
float blockHit(vec3 o,vec3 inv,vec3 centre,vec3 halfSize){
 vec3 mid=(centre-o)*inv,r=halfSize*abs(inv);
 vec3 lo=mid-r,hi=mid+r;
 float enter=max(lo.x,max(lo.y,lo.z)),leave=min(hi.x,min(hi.y,hi.z));
 return leave>max(enter,0.)?max(enter,0.):1e4;
}
float sight(vec3 o,vec3 d){
 vec3 signD=mix(vec3(-1.),vec3(1.),greaterThanEqual(d,vec3(0.)));
 vec3 inv=signD/max(abs(d),vec3(1e-7));
 vec3 t=(vec3(0.,4.5,6.)+signD*vec3(10.,4.5,10.)-o)*inv;
 float hit=min(t.x,min(t.y,t.z));
 // Stage riser, console, support columns, speaker stacks and the deep
 // returns either side of the recessed projection surface.
 hit=min(hit,blockHit(o,inv,vec3(0.,.56,14.5),vec3(10.,.56,1.5)));
 hit=min(hit,blockHit(o,inv,vec3(0.,1.48,14.87),vec3(3.6,.36,1.13)));
 for(int i=0;i<2;i++){
  float s=i==0?-1.:1.;
  hit=min(hit,blockHit(o,inv,vec3(6.5*s,4.5,8.4),vec3(.24,4.5,.35)));
  hit=min(hit,blockHit(o,inv,vec3(6.4*s,2.21,13.94),vec3(.8,1.09,.76)));
  hit=min(hit,blockHit(o,inv,vec3(7.4*s,4.5,15.35),vec3(2.6,4.5,.65)));
 }
 // The truss is open between the steel members.
 float tz=(11.9-o.z)*inv.z;
 if(tz>0.&&tz<hit){
  vec2 q=o.xy+tz*d.xy;
  float y=q.y-7.24;
  float brace=abs(abs(fract(q.x*.8)-.5)*1.12-.28-y);
  if(abs(y)<.32&&(abs(abs(y)-.275)<.037||brace<.021))hit=tz;
 }
 return hit;
}
`;
const slideGeometry=`
// The virtual slide is spanned by (1,0,pan) and (0,1,pitch). Its image
// is in scanner coordinates, independent of the camera and room depth.
uniform vec3 projector;  // aperture
uniform vec4 partner;    // receiving aperture and its share during a relay
uniform vec3 slide;      // centre XY on z=16, image radius
uniform vec2 tilt;
vec3 scanDirection(vec2 uv){
 vec2 xy=(uv-vec2(0.,.09))*slide.z;
 return vec3(slide.xy+xy,16.+dot(tilt,xy))-projector;
}
`;
const mistSource=`
// The drawing pass and the concert beams sample the same moving air in
// metres, before projection. Components: time, room haze, age, signed jet.
uniform vec4 iMist;
uniform sampler2D iFlow,iAir;
float roomMist(vec3 pos,float residual){
 vec4 air=textureLod(iAir,.5+.5*(pos.xy-vec2(0.,4.5))/vec2(11.,5.),0.);
 vec2 drift=vec2(-.031,.014)*iMist.x;
 vec2 q=vec2(pos.x+.27*pos.y,pos.z+.66*pos.y)*.135+drift+.12*(air.xy-.5);
 q+=.24*(textureLod(iFlow,q*.55-drift*.64,0.).rg-.5);
 vec4 n=textureLod(iFlow,q,0.);
 vec4 fine=textureLod(iFlow,2.71*q-.27*drift+.12*n.rg,0.);
 float cloud=smoothstep(.22,.81,.65*n.b+.35*fine.b);
 float vein=1.-smoothstep(0.,.046,abs(.72*n.a+.28*fine.b-.5));
 // A bank rolls out of a wing, rises, spreads and breaks up. The
 // advected eddies disturb its boundary as well as its translucency.
 float age=iMist.z;
 vec3 centre=vec3(sign(iMist.w)*(5.1-10.4*age),.92+4.4*age,11.7-3.6*age);
 vec3 scale=vec3(1.8,1.08,2.2)+vec3(4.6,2.7,3.7)*age;
 vec3 d=(pos-centre)/scale+.53*(n.rgb-.5)+.22*(air.xyz-.5);
 float bank=abs(iMist.w)*exp(-dot(d,d));
 float detail=.13+.92*cloud*cloud+.21*vein+.36*air.z;
 return detail*(residual+iMist.y+bank*2.35);
}
// An observer behind a wall projector sees much less scattered light
// than one looking back towards the aperture. Ink is resolved separately.
float scanScatter(vec3 point,vec3 source,vec3 eye){
 vec3 beam=point-source,view=eye-point;
 float angle=dot(beam,view)*inversesqrt(max(.0001,dot(beam,beam)*dot(view,view)));
 float density=roomMist(point,0.);
 return (.55+.42*max(0.,angle))*min(2.2,density);
}
`;
const fixtureScale=.54;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
${geometry}
${roomGeometry}
${slideGeometry}
uniform bool iBlack;
${mistSource}
uniform vec4 iDrive,iStrip[4];
uniform vec4 iBlankL,iBlankR;
float strip(float n){
 int k=int(clamp(floor(n*16.),0.,15.));
 return iStrip[k/4][k%4];
}
uniform vec3 iResolution,iBands;
uniform vec2 iSwing; // lateral shear and projector orbit
uniform vec4 iRig; // projector center in the room, cosine and sine of its roll
uniform vec4 iLook, iCue, iMotor, iLeft, iRight, iAccent;
uniform bool iLensHDR;
uniform int iQuality;
uniform vec2 iFogTuning;
out vec4 outputColor;
const vec3 green=vec3(.047,1.,.022),aqua=vec3(.025,.69,1.);
const vec3 ice=vec3(.64,.81,1.),red=vec3(1.,.013,.029);
const vec3 blue=vec3(.018,.052,1.);
float px,aspect,clock;
bool option(int mask){return (int(iLook.x)&mask)!=0;}
float sq(float x){return x*x;}
float mistGain(){
 float gain=(option(1)?1.6:1.)*iFogTuning.x;
 // The older planar cues use the room envelope, without a world depth.
 float level=iMist.y+.48*abs(iMist.w);
 return gain*(iCue.x>=10.?1.:iCue.x==7.?.62*level:.91+.48*level);
}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 turn(vec2 p,float theta){
 float c=cos(theta),s=sin(theta);
 return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);
}
// Move the projectors, keeping the smoke simulation, floor and solid faces
// in room coordinates. The same transform applies to both overlapping cues.
vec2 toRig(vec2 p){
 vec2 d=p-iRig.xy;
 return iRig.z*d+iRig.w*vec2(d.y,-d.x);
}
vec2 toRoom(vec2 p){
 return iRig.xy+iRig.z*p+iRig.w*vec2(-p.y,p.x);
}
vec4 flow(vec2 p){return textureLod(iFlow,p,0.);}
float smoke(vec3 pos,vec2 p){
 p=toRoom(p);
 pos.xy=toRoom(pos.xy);
 vec2 uv=.5+.5*p/vec2(aspect,1.);
 vec4 air=textureLod(iAir,uv,0.);
 vec2 velocity=air.xy*2.-1.;
 // Two nonparallel slices through the same drifting, curling field.
 vec2 v=vec2(pos.x+.36*pos.y,pos.z+.72*pos.y);
 vec2 q=v*.345+vec2(-.058,.026)*clock-velocity*.076;
 q+=(air.zw-.5)*vec2(.038,.065);
 vec2 drift=vec2(.031,-.024)*clock;
 vec2 r=q+.115*(flow(q*.62+drift).rg-.5);
 vec2 w=r;
 for(int i=0;i<6;i++){
  if(i>=3+iQuality)break;
  vec2 wind=flow(w+drift).rg-.5;
  w+=wind*.025;
 }
 vec4 broad=flow(w-drift*.42);
 vec2 fine=w*2.43+vec2(.32,-.17)-drift;
 fine+=.066*(flow(fine*.71+drift*.4).rg-.5);
 vec4 threads=flow(fine);
 if(iQuality>0){
  vec2 knot=fine+(.055*(flow(fine+drift).rg-.5));
  threads=mix(threads,flow(knot*1.55-drift),.43);
 }
 float n=.57*broad.b+.22*threads.b+.13*broad.a+.08*threads.a;
 float body=smoothstep(.21,.79,n);
 float whorl=abs(broad.b+.25*threads.b-.625);
 float vein=1.-smoothstep(0.,.055,whorl);
 float curls=1.-smoothstep(.005,.084,abs(threads.b-.47));
 float swirls=.018+body*body*1.52+.41*vein*body+.27*body*threads.a+.23*curls*body;
 float billow=smoothstep(.26,.74,air.z);
 return swirls*(.34+.88*billow)+.53*billow*billow+air.w*(.16+1.11*curls+.37*vein);
}
float line(float d,float w){
 float a=max(.64*px,w);
 return (1.-smoothstep(.23*a,1.44*a,abs(d)))*min(1.,w/a);
}
vec3 lens(vec2 q,vec3 tint){
 float d=length(q);
 float glow=.013/(d+.009)*exp(-3.6*d)+.60*exp(-48.*d);
 // Soft circular aperture. Only an actual camera crossing gets a flare.
 return tint*(1.8*glow)+mix(tint,vec3(1.),.72)*(5.*line(d,.006)+.74*exp(-160.*d));
}
// Clip the segment from each individual laser to this point against the
// rotating faces. Only light past a hit is blocked. Other emitters can fill it.
vec3 intercept(vec3 light,vec2 p,vec2 src,vec3 tint,float coverage){
 p=toRoom(p);
 src=toRoom(src);
 vec2 ray=p-src;
 for(int i=0;i<pieces;i++){
  vec2 axis=iBody[i].xy-src;
  float len2=max(.000001,dot(ray,ray));
  vec2 near=axis-ray*clamp(dot(axis,ray)/len2,0.,1.);
  if(dot(near,near)>.072)continue;
  float enter=0.,leave=1.,edge=-10.,facing=0.;
  for(int j=0;j<6;j++){
   if(j>=4+i)break;
   vec3 h=iHull[firstPlane(i)+j];
   float origin=dot(h,vec3(src,1.));
   float delta=dot(h.xy,ray);
   float depth=origin+delta;
   if(depth>edge){edge=depth;facing=origin;}
   if(delta<0.)enter=max(enter,origin/max(.000001,-delta));
   else leave=min(leave,-origin/max(.000001,delta));
  }
  float amount=smoothstep(.135,.29,length(axis));
  float hit=smoothstep(-px,px*1.25,(leave-enter)*sqrt(len2));
  float silhouette=1.-smoothstep(-px,px,edge);
  float rim=line(edge,.0031)+.27*exp(-abs(edge)*68.);
  float lit=coverage*smoothstep(.002,.07,max(light.r,max(light.g,light.b)));
  float shadow=hit*amount;
  float behind=smoothstep(0.,.52,(1.-leave)*sqrt(len2));
  // Preserve a little scattered light in the wake, but not the laser core.
  vec3 bounce=min(light,.71*tint)*(.105+.14*behind)+tint*(.013+.048*behind)*lit;
  light=mix(light,bounce,shadow);
  // A narrow line of scattered light traces the plane across the dark face.
  // It only appears where this projector actually illuminates the piece.
  vec2 local=p-iBody[i].xy;
  vec2 normal=axis/max(.001,length(axis));
  float slice=dot(local,normal)+.024;
  float cut=(1.08*line(slice,.0026)+.16*exp(-abs(slice)*82.))*lit*silhouette;
  light=mix(light,tint*lit*(.009+.022*max(facing,0.)),silhouette);
  light+=mix(tint,vec3(1.),.29)*cut;
  float front=smoothstep(.0,.16,facing);
  light+=mix(tint,vec3(1.),.25)*lit*rim*(.095+1.56*front);
 }
 return light;
}
vec3 intercept(vec3 light,vec2 p,vec2 src,vec3 tint){
 return intercept(light,p,src,tint,1.);
}
// The near edge sweeps across the camera. Keep the reflection attached to
// that edge, peaking at its closest point to the optical axis, even on roll.
vec3 lensContact(vec2 axis,float front,vec2 q,vec3 tint){
 float offset=front-axis.y;
 float x=abs(q.x-axis.x);
 float d=abs(front-q.y);
 float facing=exp(-sq(offset/.32));
 float gain=(.34+.66*iDrive.w)*(.48+1.45*facing);
 float focus=exp(-sq(x/.39));
 float streak=exp(-x*1.5);
 float core=line(d,.0036)*(.32+1.45*streak+1.26*focus);
 float glow=exp(-d*67.)*(.19+.64*streak)+exp(-d*13.)*(.04+.39*focus);
 float glint=facing*exp(-sq(x/.125)-sq(d/.017));
 return gain*(mix(tint,vec3(1.),.16+.52*focus)*core+tint*glow+mix(tint,ice,.61)*1.42*glint);
}
// A scanner can blank a short stretch of its path. Keep it attached to
// the same rays all the way from the aperture to the projected edge.
float transmission(float lane,float radius,vec4 gap){
 if(gap.z<=0.)return 1.;
 float feather=.006+px/max(.02,radius);
 float d=abs(lane-gap.x)-gap.y;
 float second=abs(lane-gap.x-2.95*gap.y)-.44*gap.y;
 float cut=1.-smoothstep(-feather,feather,d);
 cut+=gap.w*(1.-smoothstep(-feather,feather,second));
 return 1.-gap.z*min(1.,cut)*smoothstep(.045,.19,radius);
}
// Projection of a finite plane. t is distance along the sheet in world space.
// Its perspective narrows to a line at zero tilt, then reveals its back face.
vec3 sky(vec2 p){
 vec2 origin=vec2(-.055*min(1.,aspect),.25);
 vec2 q=turn(p-origin,iMotor.y);
 float tilt=iMotor.x,h=max(.002,abs(tilt));
 float face=tilt<0.?-1.:1.;
 float y=q.y*face;
 float span=iMotor.z,depth=max(0.,y)/h;
 float z=1./(1.+depth),t=1.-z;
 float edge=(span*y-abs(q.x)*h)/length(vec2(h,span));
 const float reach=2.78;
 float end=reach*h-y;
 float sd=min(end,edge);
 vec3 tint=mix(green,aqua,iMotor.w);
 vec3 source=lens(p-origin,tint);
 vec3 reflection=vec3(0.);
 float halo=exp(-abs(sd)*43.);
 vec3 c=tint*(.052*halo+.026*exp(-abs(sd)*9.))*exp(-length(q)*.32);
 if(abs(end)<.45){
  float spanMask=1.-smoothstep(span*reach,span*reach+.12,abs(q.x));
  float contact=transmission(q.x/reach,reach,iBlankL);
  reflection=lensContact(turn(toRig(vec2(0.))-origin,iMotor.y),face*reach*h,q,tint)*spanMask*contact;
 }
 // The optical halo spills past the sheet without lighting a polygon there.
 if(sd<-.022)return abs(end)<.45?intercept(source+reflection+c,p,origin,tint,0.):source+c;
 vec2 world=turn(q*z,-iMotor.y);
 float density=smoke(vec3(world.x,world.y,t*2.55),p);
 if(iQuality>0){
  float fine=smoke(vec3(world.x*2.4+.29,world.y,t*4.17),p);
  density=mix(density,fine,.27);
 }
 float u=q.x/max(depth,.001);
 float rays=flow(vec2(u*.52,.24)).a;
 float striae=.77+.26*rays+.034*cos(860.*u)*smoothstep(1.,2.2,depth);
 float scatter=(.20+1.17*exp(-t*3.6))*(1.+.44/(.16+abs(tilt)));
 float grazing=1.+.52*exp(-13.*h);
 float pass=option(32)?.52+1.2*exp(-sq(6.*(u-.7*sin(clock)))):1.;
 // Sweeping hot lines use the same angular coordinate as the sheet.
 float lane=u/span,phase=iDrive.x;
 float scan=sin(phase*1.41+.68*sin(phase*.91));
 float response=strip(.5+.5*lane);
 float band=floor(lane*8.+8.);
 float rayLane=(band-7.5)/8.;
 float gap=abs(lane-rayLane)*depth*span;
 float attack=strip((band+.5)/16.);
 float comb=line(gap,.0019)+.13*exp(-gap*86.);
 c+=tint*(.32+density)*comb*attack*(.42+iDrive.y+.51*iAccent.x)*smoothstep(-px,px,sd);
 float chase=exp(-sq(5.1*(lane-scan)));
 pass*=.86+.32*response+.35*chase;
 float cut=abs(lane-scan)*depth*span;
 float trace=line(cut,.0021)+.27*exp(-cut*71.);
 c+=smoothstep(-px,px,sd)*tint*(.61+1.76*response+.8*iAccent.z)*trace*(.24+density)*iDrive.w;
 pass+=.44*iAccent.z*exp(-sq(10.*u));
 float exposure=(.038+density)*scatter*striae*grazing*pass*mistGain();
 float rim=line(edge,.0028)*.76;
 // Let the haze roll off into the optical glow.
 float mask=smoothstep(-px,px,edge)*smoothstep(-px,max(px,min(.034,h*.32)),end);
 c+=tint*(mask*exposure+rim*(.29+density)*smoothstep(-.005,0.,sd+.004));
 c+=mix(tint,vec3(1.),.18)*line(edge,.0016)*(.38+.46*density);
 float light=transmission(u,depth,iBlankL);
 return intercept(source+reflection+c*light,p,origin,tint,smoothstep(-.022,0.,sd)*light);
}
// Scanner coordinate is angular. The distance to a tooth is evaluated in
// screen space, keeping long rays as fine as those beside the projector.
vec3 fan(vec2 p,vec2 src,vec4 motor,vec3 tint,float count,vec4 blank){
 if(motor.w<.002)return vec3(0.);
 vec2 q=turn(p-src,motor.x);
 float d=q.y,side=q.x,wide=motor.y;
 vec3 source=lens(p-src,tint);
 if(d<=0.)return intercept(source,p,src,tint)*motor.w;
 float edge=(wide*d-abs(side))*inversesqrt(1.+wide*wide);
 if(edge<-.085)return intercept(source,p,src,tint)*motor.w;
 float a=atan(side,max(.001,d)),angle=atan(wide);
 float lane=a/angle;
 float slide=.39*iDrive.w*sin(iDrive.x*1.81+lane*3.2)*(1.-lane*lane);
 float slot=lane*count+slide;
 float tooth=clamp(round(slot),-count,count);
 float bin=strip(.5+.5*tooth/count);
 float flex=iDrive.w*(bin-.27)*.32*cos(tooth*2.21+iDrive.x*.82);
 float dist=length(q)*abs(a-angle*(tooth-slide+flex)/count);
 float run=sin(iDrive.x*1.7+src.x*2.5+sin(iDrive.x*.71));
 float chase=exp(-sq(4.2*(tooth/count-run)));
 float radius=length(q);
 float depth=1./(1.+radius*.62);
 float fog=smoke(vec3(p*depth,(1.-depth)*2.55),p);
 float fall=.28+.75*exp(-1.85*radius);
 float cut=smoothstep(-px,px,edge);
 float sweep=option(32)?.21+1.4*exp(-sq(3.*(a/angle-sin(clock*1.3)))):1.;
 float bars=motor.z;
 float filament=(.91+.26*flow(vec2(a*.75,.27)).a);
 float stripe=(.37+.79*fog)*fall*sweep;
 stripe*=.76+.87*bin+iDrive.w*(1.24*chase+.24*cos(1.33*tooth-iDrive.x*3.));
 float dart=abs(a-angle*run)*radius;
 float scanner=(line(dart,.0022)+.16*exp(-dart*108.))*(1.-bars);
 vec3 c=mix(tint,ice,.24)*scanner*(.39+.94*bin+.37*iDrive.y)*stripe*iDrive.w;
 float ray=2.45*line(dist,.0024)+.32*exp(-110.*dist)+.065*exp(-27.*dist);
 float plane=(.14+1.35*fog)*mistGain()*filament*(.54+.38*iBands.y);
 float border=line(edge,.0024)+.14*exp(-abs(edge)*104.);
 float core=(1.-bars)*border+bars*ray;
 float light=fall*cut*plane*(1.-.95*bars)*sweep;
 c+=tint*(light+core*stripe+.025*exp(-abs(edge)*24.));
 c+=mix(tint,ice,.51)*bars*line(dist,.0014)*stripe*.86;
 float open=smoothstep(.26,.51,wide)*(1.-smoothstep(.35,.87,bars));
 float pass=mix(1.,transmission(lane,radius*angle,blank),open);
 return intercept(source+c*pass,p,src,tint,pass)*motor.w;
}
vec3 eyePos,viewRay,surfaceHit;
float farHit;
// The ceiling is parameterized by ray slope and height. Every point on one
// ray belongs to the same letter, so we only visit that letter's strokes.
uniform vec4 iStroke[80]; // eight slots of ten line segments, in scan order
uniform vec2 iInterval[80]; // normalized start and inverse duration
vec3 lettering(vec2 p,vec2 src,vec3 tint,bool contact){
 vec2 q=p-src;
 float pitch=iMotor.x,depth=iMotor.y,cap=iMotor.z;
 float size=iRight.x,progress=iRight.y,head=iRight.z;
 vec3 source=contact?vec3(0.):lens(q,tint);
 if(q.y<=.002||q.y>depth+cap+.17)return source;
 float unit=pitch*q.y/depth;
 float column=q.x/unit+.5*size;
 float slot=clamp(floor(column),0.,size-1.);
 float x=column-slot-.5;
 if(abs(x)>.66)return source;
 float dist=10.,sheet=0.,ridge=10.,guide=10.;
 int first=int(slot)*10;
 for(int j=0;j<10;j++){
  int id=first+j;
  vec2 timing=iInterval[id];
  if(timing.y==0.||progress<=timing.x)break;
  vec4 path=iStroke[id];
  float trace=clamp((progress-timing.x)*timing.y,0.,1.);
  vec2 a=path.xy,b=mix(a,path.zw,trace);
  // Intersect the ray with this stroke. A stem concentrates its entire
  // scan on one line, a crossbar lights a sheet up to its contact point.
  float span=b.x-a.x;
  float t=abs(span)<.0001?step(a.y,b.y):clamp((x-a.x)/span,0.,1.);
  float end=depth+cap*mix(a.y,b.y,t);
  float edge=(abs(x-.5*(a.x+b.x))-.5*abs(span))*unit;
  float reach=1.-smoothstep(end-px,end+px,q.y);
  sheet+=reach*(1.-smoothstep(-px,px,edge));
  ridge=min(ridge,max(abs(edge),q.y-end));
  float base=slot+.5-.5*size;
  vec2 u=vec2((a.x+base)*pitch/depth,1.)*(depth+cap*a.y);
  vec2 v=vec2((b.x+base)*pitch/depth,1.)*(depth+cap*b.y);
  vec2 delta=v-u;
  float k=clamp(dot(q-u,delta)/max(.0000001,dot(delta,delta)),0.,1.);
  dist=min(dist,length(q-u-k*delta));
  float write=(head-timing.x)*timing.y;
  if(write>=0.&&write<1.){
   vec2 tip=mix(u,v,write/max(.00001,trace));
   guide=length(q-tip*clamp(dot(q,tip)/dot(tip,tip),0.,1.));
  }
 }
 if(min(dist,min(guide,ridge))>.115&&sheet==0.)return source;
 float fog=smoke(vec3(p/(1.+q.y*.51),q.y*.94),p);
 float haze=(.38+.93*fog)*(.54+.81*exp(-2.*q.y))*mistGain();
 float ray=line(ridge,.0024)+.19*exp(-ridge*105.);
 float scan=line(guide,.0031)+.27*exp(-guide*91.);
 float strength=.76+.42*strip(column/size);
 vec3 air=tint*haze*(.24*min(2.,sheet)*strength+.66*ray+2.6*scan);
 // The receiving surface stays readable above the drifting smoke.
 float width=clamp(pitch*.019,.0026,.0075);
 float halo=.62*exp(-dist/(width*2.4))+.16*exp(-dist/(width*6.));
 vec3 ink=mix(tint,vec3(1.),.67)*line(dist,width)*3.6+tint*halo;
 float revisit=iRight.z<0.?1.:.82+.18*cos(6.283*(column/size-iRight.z));
 return source+revisit*(contact?ink:air);
}
// A shaped run keeps ligatures, combining marks and connected letters on
// one plane. Each texture column belongs to one ray from the aperture.
uniform sampler2D iScript;
vec3 scriptLight(vec2 p,vec2 src,vec3 tint,bool contact){
 vec2 q=p-src;
 vec3 source=contact?vec3(0.):lens(q,tint);
 float span=abs(iMotor.x),base=iMotor.y,h=iMotor.z;
 if(q.y<=.001||q.y>base+h+.06)return source;
 float unit=span*q.y/(base+.5*h);
 float x=.5+q.x/unit;
 if(x<0.||x>1.)return source;
 vec2 uv=vec2(x,1.-(q.y-base)/h);
 float lod=max(0.,log2(px*float(textureSize(iScript,0).y)/h)-.45);
 vec4 glyph=textureLod(iScript,uv,lod);
 float lane=iMotor.x<0.?1.-x:x;
 float visible=1.-smoothstep(iRight.y-.005,iRight.y+.005,lane);
 if(visible<=0.)return source;
 float fog=smoke(vec3(p/(1.+q.y*.51),q.y*.94),p);
 float haze=(.38+.93*fog)*(.54+.81*exp(-2.*q.y))*mistGain();
 float plane=step(0.,uv.y)*step(uv.y,1.);
 float stroke=glyph.r*plane;
 float scan=line((lane-iRight.z)*unit,.003);
 vec3 air=tint*haze*glyph.g*(.55+.48*strip(lane)+scan*3.);
 vec3 ink=mix(tint,vec3(1.),.58)*stroke*2.35+tint*glyph.a*plane*.68;
 float revisit=iRight.z<0.?1.:.82+.18*cos(6.283*(lane-iRight.z));
 return source+visible*revisit*(contact?ink:air);
}
// Reuse the shaped glyph runs and their reading direction. The original
// lettering basis is a reference view of the ceiling at y=9. A point on
// another face receives the ray aiming through that same ceiling point.
vec2 referenceView(vec3 point){
 return 1.27*(point.xy-vec2(0.,2.65))/max(.01,point.z)-vec2(0.,.22);
}
vec3 ceilingWriting(vec2 src,vec3 tint){
 const float z=6.8;
 vec3 lamp=vec3(src.x*z/1.27,2.65+(src.y+.22)*z/1.27,z);
 vec3 ray=surfaceHit-lamp;
 vec3 c=vec3(0.);
 if(ray.y>.001&&sight(lamp,ray)>.9999){
  vec3 target=lamp+ray*((9.-lamp.y)/ray.y);
  if(target.z>0.){
   vec2 mark=referenceView(target);
   c=iRight.x==0.?scriptLight(mark,src,tint,true):lettering(mark,src,tint,true);
  }
 }
 // The haze is a fan from the aperture up to the centre of the line.
 // Clip it at the nearest solid, independently of the surface lettering.
 float slope=.69;
 float t=(z+slope*(eyePos.y-lamp.y))/(viewRay.z-slope*viewRay.y);
 if(t>0.&&t<farHit){
  vec3 point=eyePos+t*viewRay;
  if(sight(lamp,point-lamp)>.9999){
   vec2 uv=referenceView(point);
   c+=iRight.x==0.?scriptLight(uv,src,tint,false):lettering(uv,src,tint,false);
  }
 }
 return c;
}
vec3 writing(vec2 p){
 float base=min(aspect*.42,.46)*abs(iMotor.w);
 vec2 src=vec2(base*sign(iMotor.w),-.48);
 vec3 tint=mix(aqua,vec3(.06,.91,1.),.42);
 vec3 c=vec3(0.);
 if(iRight.w>.001)c=ceilingWriting(src,tint)*iRight.w;
 // A faint glow at both lenses bridges the shutter change.
 c+=.12*(lens(p-vec2(base,-.48),tint)+lens(p-vec2(-base,-.48),tint));
 if(iLeft.w>.001){
  vec3 wash=mix(aqua,vec3(.61,.026,1.),iAccent.y);
  c+=fan(p,vec2(-base,-.48),iLeft,wash,7.,iBlankL);
  c+=fan(p,vec2(base,-.48),vec4(-iLeft.x,iLeft.yzw),wash,7.,iBlankR);
 }
 return c;
}
vec3 pair(vec2 p){
 float base=min(aspect*.42,.73);
 vec3 tint=mix(aqua,green,iMotor.x);
 vec2 l=turn(vec2(-base,-.48),-iSwing.y),r=turn(vec2(base,-.48),-iSwing.y);
 vec3 violet=vec3(.82,.024,.72);
 vec3 c=fan(p,l,iLeft,tint,7.,iBlankL);
 c+=fan(p,r,iRight,mix(tint,violet,iMotor.y),7.,iBlankR);
 // Split each sheet into a crossing cyan blade and an outward magenta wing.
 if(iMotor.z>.001){
  vec4 blade=vec4(iLeft.x+.99,.09,0.,iMotor.z);
  c+=fan(p,l,blade,violet,1.,iBlankL);
  blade.x=iRight.x-.99;
  c+=fan(p,r,blade,violet,1.,iBlankR);
 }
 return c;
}
vec3 movingPair(vec2 p){
 // Their colors follow the projectors, not their current side of the room.
 vec3 left=fan(p,iMotor.xy,iLeft,vec3(.016,.72,1.),6.,iBlankL);
 vec3 right=fan(p,iMotor.zw,iRight,vec3(.87,.046,.63),6.,iBlankR);
 return left+right;
}
vec3 solo(vec2 p){
 vec2 src=turn(vec2(0.,-.69),-iSwing.y);
 vec3 beam=fan(p,src,iLeft,blue,9.,iBlankL);
 float spill=length((p-src)*vec2(1.25,9.));
 return beam*1.72+blue*.145*exp(-3.8*spill);
}
// Two opposing projectors. Cold boundary lines remain stationary while
// the red illuminated sector moves from one angular interval to the next.
vec3 sectorFan(vec2 v,float dir,float fog){
 vec2 q=vec2(v.x,v.y*dir+iMotor.y);
 vec3 source=lens(q,red);
 if(q.y<0.)return source;
 float r=length(q),w=iMotor.z;
 float a=atan(q.x,max(.001,q.y));
 float unit=a/max(.01,w),tooth=clamp(round(unit*2.),-2.,2.);
 float d=abs(a-tooth*.5*w)*r;
 float mask=smoothstep(-px,px,q.y);
 float sector=(.235-abs(unit-iMotor.w))*w*r;
 float fill=smoothstep(-.002,.002,sector);
 float gain=(.38+fog)*(.23+.76*exp(-r));
 float beam=line(d,.0021)*1.75+.16*exp(-110.*d);
 beam*=.88+.57*strip(.5+tooth*.21)+.24*cos(iDrive.x*2.+tooth*1.7)*iDrive.w;
 vec3 color=mix(red,ice,iAccent.w);
 vec3 c=color*beam*gain;
 float pass=transmission((unit-iMotor.w)/.235,r*w*.235,dir>0.?iBlankL:iBlankR);
 pass=mix(1.,pass,smoothstep(.43,.72,w));
 c+=red*(.055+.7*fill*pass)*smoothstep(-px,px,(1.-abs(unit))*r)*gain*mistGain();
 c+=red*.42*exp(-abs(sector)*90.)*gain*pass;
 return source+c*mask;
}
vec3 hourglass(vec2 p){
 vec2 v=turn(p,iMotor.x);
 float r=length(p),fog=smoke(vec3(p/(1.+r*.4),r*.69),p);
 if(option(32))fog*=.38+1.75*exp(-sq(6.*(r-.8-.6*sin(clock))));
 vec2 offset=turn(vec2(0.,-iMotor.y),-iMotor.x);
 return intercept(sectorFan(v,1.,fog),p,offset,red)+intercept(sectorFan(v,-1.,fog),p,-offset,red);
}
// Each generator joins a point on the overhead scanner to the projected
// ground curve. A zero top radius makes a cone, equal radii a hollow cylinder.
// Three monotone scan segments trace a single S on the floor. The overlaps
// are real folds: each segment contributes only above its own contact line.
vec3 ribbon(vec2 p,float u,float radius,float t,float side,float jitter){
 float mid=.11*sin(iMotor.w),span=.225+.083*cos(iMotor.w*.9);
 float left=mid-span,right=mid+span;
 float x=clamp((u-mid)/span,-1.,1.);
 float a=1.-clamp((u+1.)/(right+1.),0.,1.);
 float b=clamp((u-left)/(1.-left),0.,1.);
 vec3 path=vec3(.10+.095*sqrt(a)-.20*a,
                .01+.09*x-.04*x*sqrt(max(0.,1.-x*x))+.034*sin(3.14159*x),
                -.08-.162*sqrt(b)+.26*b);
 vec3 edge=vec3(right-u,min(right-u,u-left),u-left)*radius;
 vec3 endpoint=p.y+.69-path;
 vec3 grad=max(vec3(1.),sqrt(dFdx(endpoint)*dFdx(endpoint)+dFdy(endpoint)*dFdy(endpoint))/px);
 vec3 lit=smoothstep(vec3(-px),vec3(px),min(edge,vec3(side)));
 vec3 covered=lit*smoothstep(vec3(-px),vec3(px),min(endpoint,vec3(t)));
 vec3 dist=abs(endpoint)/grad;
 float count=dot(covered,vec3(1.));
 float hit=dot(lit,1.-smoothstep(vec3(.0008),vec3(max(.004,px)),dist));
 float halo=dot(lit,exp(-dist*140.));
 float fold=min(abs(right-u),abs(left-u))*radius;
 float glint=line(fold,.0022)+(.13+.15*iAccent.x)*exp(-fold*86.);
 float trace=sin(iDrive.x*1.3+1.3*iDrive.z);
 glint+=line(abs(u-trace)*radius,.0028)*(.36+.65*iDrive.y)*iDrive.w;
 hit*=1.+1.65*exp(-sq(9.*(u-trace)))*iDrive.w;
 float density=smoke(vec3(p.x,p.y,t*.3),p);
 float wall=(.065+.115*density)*(.74+.44*jitter)*mistGain();
 wall*=.50+1.83*exp(-max(0.,t)*3.1);
 float edgeGlow=.038*exp(-abs(side)*160.);
 vec3 c=ice*(count*(wall+edgeGlow)+min(count,1.)*.57*glint);
 c+=vec3(.83,.92,1.)*(4.3*hit+.34*halo);
 return c;
}
vec3 sculpture(vec2 p){
 vec2 stage=p;
 p.x-=iSwing.x*(.75-p.y);
 float top=iMotor.x,open=iMotor.y,wide=iMotor.z*min(1.,aspect*1.14);
 float height=1.44,t=(.75-p.y)/height;
 float radius=wide*mix(top,1.,max(0.,t));
 float side=radius-abs(p.x);
 float u=clamp(p.x/max(radius,.001),-1.,1.);
 float z=sqrt(max(0.,1.-u*u));
 float angle=asin(u);
 float jitter=flow(vec2(angle*1.22,.13)).a;
 float rotor=angle-1.32*sin(.94*iDrive.x);
 float thread=.73+.34*jitter+.065*sin(198.*angle);
 thread+=.26*strip(.5+.5*u)+iDrive.w*(.65*exp(-sq(rotor*8.))+2.25*line(rotor*radius,.0031));

 float sides=exp(-abs(side)*70.);
 float wall=0.,hit=0.,shine=0.;
 float endY=0.;
 for(int i=0;i<2;i++){
  float face=i==0?1.:-1.;
  float ceiling=.75+face*.11*top*z;
  float floorY=-.69+.139*face*z;
  float dy=p.y-floorY;
  float above=ceiling-p.y;
  float h=min(above,dy);
  float sd=min(h,side);
  float mask=smoothstep(-px,px,sd);
  float fog=smoke(vec3(p.x,p.y,face*z*radius+.5),p);
  float depth=.071+.038/(.074+z)+.046*top;
  float intensity=depth*(.79+.51*fog);
  intensity*=1.+.76*(1.-top)*exp(-max(0.,t)*4.);
  wall+=mask*(intensity*thread*mistGain()+sides*.19+line(side,.0024)*.62);
  float clip=smoothstep(-2.*px,0.,side);
  float base=dy/max(1.,length(vec2(dFdx(dy),dFdy(dy)))/px);
  float cap=above/max(1.,length(vec2(dFdx(above),dFdy(above)))/px);
  float norm=.78+.5*jitter;
  hit+=clip*norm*(line(base,.0038+.0017*top)*4.1+line(cap,.0046)*top*3.2*iAccent.y);
  shine+=clip*(.57*exp(-abs(base)*103.)+.39*top*exp(-abs(cap)*95.)*iAccent.y);
  shine+=.116*top*exp(-abs(dy)*20.)*smoothstep(-.23,.01,side);
  endY+=.5*floorY;
 }
 float d=length(vec2(max(abs(p.x)-wide,0.),(p.y-endY)*2.2));
 float ground=.074*exp(-5.*d)*(.37+flow(vec2(p.x*.6,p.y*4.)).a);
 float cone=1.-smoothstep(.0,.15,top);
 vec3 c=ice*(wall*iAccent.y+shine+ground)+vec3(.87,.94,1.)*hit;
 if(open<1.)c=mix(ribbon(p,u,radius,t,side,jitter)+ice*ground,c,open);
 if(option(32))c*=.41+1.37*exp(-sq(5.*(u-.76*sin(clock))));
 c*=mix(1.,transmission(u,radius,iBlankL),cone);
 c+=cone*lens(p-vec2(0.,.75),ice);
 return intercept(c,stage,vec2(top*p.x,.75),ice);
}
// Low ambient bounce reveals a passing facet just before the laser cuts it.
vec3 facets(vec2 p){
 vec3 c=vec3(0.);
 for(int i=0;i<pieces;i++){
  vec2 local=p-iBody[i].xy;
  if(dot(local,local)>.04)continue;
  vec3 face=solid(p,i);
  float mask=1.-smoothstep(-px,px,face.z);
  float lobe=max(0.,dot(face.xy,vec2(-.42,.907)));
  c+=vec3(.34,.59,.81)*mask*(.019+.094*lobe+.105*exp(-abs(face.z)*110.));
 }
 return c;
}
// A stack of rotating scan planes. Log spacing gives the same travel time
// between gates at any depth. Fade both ends before recycling a gate.
const vec3 ember=vec3(1.,.048,.009),orchid=vec3(.86,.014,.49);
vec3 laserEdge(float d,float width,vec3 tint){
 return (tint+vec3(.16))*line(d,width)*1.65+
        tint*(.36*exp(-d*108.)+.085*exp(-d*31.));
}
vec3 portal(vec2 p){
 vec2 src=iLeft.xy;
 vec2 q=p-src;
 float r=length(q),scale=min(aspect,1.);
 float angle=atan(q.y,q.x+.00001)-iMotor.y;
 float sweep=angle+.18*sin(iMotor.x*.9);
 float fog=smoke(vec3(p*.79,1.8*r),p);
 float opening=.082*scale;
 vec3 cold=mix(aqua,vec3(.16,1.,.4),iLeft.z);
 vec3 hot=mix(orchid,ember,iLeft.z);
 float sector=.5+.5*cos(4.*sweep);
 vec3 tint=mix(cold,hot,smoothstep(.28,.72,sector));
 // Narrow spokes ride in broad shafts, leaving four clear wedges of dark.
 float lane=abs(fract(sweep*1.27323954+.5)-.5);
 float spoke=abs(lane-.128)*r;
 float fanLight=.67*exp(-sq(lane*6.))+line(spoke,.0021)+.24*exp(-spoke*86.);
 float band=strip(fract(angle*.15915494));
 vec3 c=tint*(.14+fog)*mistGain()*fanLight*(.42+band)*exp(-r*.62);
 c*=smoothstep(opening,2.*opening,r);
 float travel=iMotor.x;
 for(int j=0;j<10;j++){
  float z=float(j)+fract(travel);
  float size=opening*exp2(.54*z);
  if(r>1.48*size+.14||r<size-.14)continue;
  float index=z-travel;
  vec2 v=turn(q,iMotor.y+iMotor.z*z);
  vec2 box=abs(v);
  float square=max(box.x,box.y);
  float d=abs(mix(square,r,iMotor.w)-size);
  float fade=smoothstep(0.,1.4,z)*(1.-smoothstep(8.35,10.,z));
  float note=strip(fract(index*.1875));
  vec3 hue=mix(cold,hot,.5+.5*cos(index*3.14159265));
  float corner=abs(box.x-box.y);
  float spot=exp(-corner*24.);
  float streak=exp(-sq((v.x*cos(index)+v.y*sin(index))/.17));
  float power=(.58+.72*note+.45*iAccent.x+.95*spot+.56*streak)*fade;
  c+=laserEdge(d,.0024+.0019*min(1.,size),hue)*power;
  c+=mix(hue,ice,.38)*exp(-d*45.)*spot*fade*(.65+iAccent.z);
 }
 return intercept(c,p,src,tint);
}

// Each projector has its own lane in the spectrum. Share a slice through
// the smoke so crossing beams reveal the same eddies at their intersection.
vec3 battery(vec2 p){
 float span=min(1.45,.83*aspect);
 float fog=smoke(vec3(p*.72,p.y*.84),p);
 vec3 c=vec3(0.);
 for(int j=0;j<8;j++){
  float id=float(j),u=(id-3.5)/3.5;
  float side=sign(u);
  vec2 src=vec2(span*u,-.62+.14*u*u);
  float note=strip((id+.5)/8.);
  float wave=sin(iMotor.x+abs(u)*3.8);
  float sweep=mix(side*wave,cos(iMotor.x*.72+u*1.8),iLeft.x);
  float aim=iMotor.y*u+iMotor.z*sweep;
  vec2 q=turn(p-src,aim);
  float lit=.5+.5*cos(iMotor.x*2.-id*1.57);
  float chase=mix(1.,.13+1.24*lit*lit,iLeft.y);
  float gain=(.82+.65*note+.47*iAccent.x)*chase;
  vec3 a=mix(aqua,vec3(.27,1.,.034),iLeft.z);
  vec3 b=mix(orchid,vec3(1.,.27,.016),iLeft.z);
  vec3 tint=mix(a,b,mod(floor(id*.5),2.));
  c+=lens(p-src,tint)*gain;
  if(q.y<=0.)continue;
  float width=iMotor.w*(.74+.36*lit+.23*note);
  float edge=width*q.y-abs(q.x);
  if(edge<-.055)continue;
  float lane=q.x/max(.001,width*q.y);
  float tooth=clamp(round(lane*3.),-3.,3.);
  float dist=abs(q.x-tooth*width*q.y/3.);
  float mask=smoothstep(-px,px,edge);
  float fade=.25+.82*exp(-1.37*q.y);
  float beams=2.14*line(dist,.0029)+.28*exp(-dist*111.);
  float rim=line(abs(edge),.0027)+.16*exp(-abs(edge)*80.);
  float slit=transmission(lane,width*q.y,side<0.?iBlankL:iBlankR);
  float sheet=mistGain()*(.11+.94*fog)*mask*slit;
  float body=mix(sheet+rim,.07*sheet+beams,iLeft.w);
  vec3 light=tint*body*(.45+.74*fog)*gain*fade;
  c+=intercept(light,p,src,tint);
 }
 return c;
}

uniform sampler2D iDrawing;
// World space in metres. The camera looks into +Z. Projector rays and
// camera rays share the same opaque room, including the two support posts.
uniform float iFocal;
uniform vec4 iView;      // dolly, yaw, pitch, white stage light
uniform vec4 iBank[12];  // per scanner: xyz + power, aim + spread, hue + teeth
uniform vec4 iGlass;     // axis contact, image xy, decay of the optical ghost
uniform vec3 iWash;
uniform vec4 iStrobe;    // outer truss, inner truss, stage edge, spacing
uniform sampler2D iTrace;
uniform float iDecay;
vec2 cameraPoint(vec3 v){
 vec3 q=v-eyePos;
 q.xz=turn(q.xz,-iView.y);
 return iFocal*q.xy/max(.05,q.z)-vec2(0.,iView.z);
}
float seam(float d,float w){return 1.-smoothstep(w,w+.018+px*5.,abs(d));}
float repeatBar(float p,float period){return abs(fract(p/period+.5)-.5)*period;}
// The pivot carries the weight. Fast mirror deflections inside the head
// scan the image about this axis, without spinning the entire enclosure.
bool onRig=false;
void fixture(inout vec3 room,vec3 port,vec3 axis,vec3 gel,float power,bool hanging){
 float unit=${fixtureScale}*(iCue.x==9.?clamp(.42*aspect,.39,1.):1.);
 vec3 hub=port-.38*unit*axis;
 float t=(hub.z-eyePos.z)/viewRay.z;
 vec2 delta=eyePos.xy+t*viewRay.xy-hub.xy;
 if(t<=0.||abs(delta.x)>.78*(1.+abs(viewRay.x/viewRay.z)))return;
 float accent=max(iStrobe.x,max(iStrobe.y,iStrobe.z));
 vec3 steel=vec3(.007,.009,.013)+iWash*.009+vec3(.042)*iView.w+vec3(.28)*accent;
 float glow=min(1.,power);
 vec3 edge=steel+gel*(.025*glow);
 // The upright and its pivot collar do not tilt with the head.
 vec3 offset=(eyePos-hub)/unit;
 vec3 inv=1./(viewRay+vec3(1e-7));
 float mountDir=hanging?-1.:1.;
 float span=(hanging?9.-hub.y:hub.y)/unit;
 if(delta.y*mountDir<.32&&abs(delta.x)<.36+.3*abs(viewRay.x/viewRay.z)&&span>.2){
  float shaft=blockHit(offset,inv,vec3(0.,(-.5*span-.10)*mountDir,0.),vec3(.105,.5*span-.10,.105));
  float collar=blockHit(offset,inv,vec3(0.,-.37*mountDir,0.),vec3(.30,.043,.249));
  float foot=blockHit(offset,inv,vec3(0.,(.038-span)*mountDir,0.),vec3(.30,.038,.26));
  float mount=min(foot,min(shaft,collar));
  if(mount*unit<farHit){
   vec3 v=offset+mount*viewRay;
   float strip=1.-smoothstep(.005,.022,abs(abs(v.x)-.082));
   if(mount==foot)room=steel*(.14+.36*smoothstep(.05,.075,v.y*mountDir+span));
   else room=shaft<collar?steel*(.19+.55*strip):edge*(.19+.63*smoothstep(-.358,-.33,v.y*mountDir));
   farHit=mount*unit;onRig=true;
  }
 }
 if(abs(delta.y)>.72*(1.+abs(viewRay.y/viewRay.z)))return;
 vec3 right=normalize(vec3(axis.z,0.,-axis.x)),up=cross(axis,right);
 mat3 local=transpose(mat3(right,up,axis));
 vec3 origin=local*offset,ray=local*viewRay;
 vec3 size=vec3(.325,.223,.38);
 // Yoke spins in azimuth with the head, but stays vertical during tilt.
 vec3 level=vec3(-right.z,0.,right.x);
 vec3 ro=vec3(origin.x,offset.y*mountDir,dot(level,offset));
 vec3 rd=1./(vec3(ray.x,viewRay.y*mountDir,dot(level,viewRay))+vec3(1e-7));
 float fork=blockHit(ro,rd,vec3(0.,-.312,0.),vec3(.369,.026,.076));
 for(int i=0;i<2;i++){
  fork=min(fork,blockHit(ro,rd,vec3(i==0?-.345:.345,-.119,0.),vec3(.025,.19,.069)));
 }
 if(fork*unit<farHit){
  vec3 q=ro+fork/rd;
  float bolt=length(vec2(q.y,q.z));
  room=steel*(.32+.62*smoothstep(.05,.07,abs(q.z))+.92*(1.-smoothstep(.023,.045,bolt)));
  farHit=fork*unit;onRig=true;
 }
 float entry=blockHit(origin,1./(ray+vec3(1e-7)),vec3(0.),size);
 if(entry*unit>=farHit)return;
 vec3 q=origin+entry*ray;
 vec3 gap=size-abs(q);
 bool face=gap.z<.0001,side=gap.x<.0001;
 vec2 uv=face?q.xy:side?q.zy:q.xz;
 vec2 border=face?gap.xy:side?gap.zy:gap.xz;
 float bevel=1.-smoothstep(.002,max(.023,.84*px*t),min(border.x,border.y));
 vec3 c=steel*(face?.29:side?.51:q.y>0.?.89:.2);
 c+=edge*(.26+.43*glow)*smoothstep(.03,.38,q.z);
 float screw=1.-smoothstep(.009,.018,length(border-vec2(.032)));
 if(face&&q.z>0.){
  float r=length(uv);
  c*=.23+.77*smoothstep(.137,.154,r);
  c+=steel*(1.-smoothstep(.002,.012,abs(r-.122)));
  c+=gel*(.002+.14*glow)*(1.-smoothstep(.0,.021,abs(r-.082)));
  c+=gel*glow*exp(-r*r*290.)*1.32;
 }else{
  // Fin stack, recessed fan grille and a single shutter indicator.
  float vent=(1.-smoothstep(.009,.022,repeatBar(uv.x,.049)))*smoothstep(.042,.06,border.x);
  vent*=1.-smoothstep(.16,.34,px*t*5.);
  c*=1.-.85*vent*(1.-smoothstep(.091,.118,abs(uv.y)));
  if(face){
   float r=length(uv-vec2(.217,-.156));
   c+=gel*.09*glow*(1.-smoothstep(.008,.021,r));
   c+=edge*.47*(1.-smoothstep(.002,.014,abs(uv.y-.145)));
   float panel=1.-smoothstep(.0,.009,max(abs(uv.x+.14)-.108,abs(uv.y+.152)-.026));
   c=mix(c,vec3(.002,.006,.011)+edge*.24*strip(uv.x*4.+1.),panel);
  }else{
   c+=gel*glow*(.009+.02*bevel)*smoothstep(-.2,.37,q.z);
  }
 }
 if(side){
  float axle=length(uv);
  c=mix(c,steel*(.18+.75*seam(axle-.057,.003)),1.-smoothstep(.071,.085,axle));
 }
 room=c+edge*(.76*bevel+.96*screw);
 farHit=entry*unit;onRig=true;
}
void rig(inout vec3 room){
 // Nothing in the floor or stage racks reaches above this sightline.
 if(viewRay.y>.14*viewRay.z)return;
 for(int i=0;i<4;i++){
  vec4 port=iBank[i*3],gel=iBank[i*3+2];
  vec3 axis=normalize(vec3(0.,4.61,i<2?0.:16.)-port.xyz);
  fixture(room,port.xyz,axis,gel.rgb,port.w,false);
 }
}
// The dedicated presets specify apertures in a rotating stage plane.
// Recover each camera ray before mounting that projector in the room.
void stageRig(inout vec3 room,int cue){
 int count=cue==9?8:cue==1||cue==6||cue==7?2:cue==4?3:1;
 for(int i=0;i<8;i++){
  if(i>=count)break;
  float side=i==0?-1.:1.;
  vec2 src=vec2(0.),dir=vec2(0.);
  float power=1.;
  vec3 gel=aqua;
  if(cue==0){
   src=vec2(-.055*min(1.,aspect),.25);
   dir=turn(vec2(0.,iMotor.x),-iMotor.y);
   gel=mix(green,aqua,iMotor.w);
  }else if(cue==1||cue==5||cue==6){
   vec4 motor=i==0?iLeft:iRight;
   if(cue==1){
    src=turn(vec2(side*min(aspect*.42,.73),-.48),-iSwing.y);
    gel=mix(aqua,green,iMotor.x);
    if(i==1)gel=mix(gel,orchid,iMotor.y);
   }else if(cue==6){
    src=i==0?iMotor.xy:iMotor.zw;
    gel=i==0?aqua:orchid;
   }else{
    src=turn(vec2(0.,-.69),-iSwing.y);gel=blue;
   }
   dir=turn(vec2(0.,.57),-motor.x);power=motor.w;
  }else if(cue==2){
   // Both halves of the hourglass share a single hub.
   gel=red;
   dir=turn(vec2(.19*iMotor.w,0.),-iMotor.x);
  }else if(cue==3||cue==4){
   src=vec2((float(i)-1.)*iMotor.z*min(1.,aspect*1.14)*iMotor.x,.75);
   dir=vec2(.17*iSwing.x,-.81);gel=ice;
   if(i>0&&iMotor.x<.22)continue;
  }else if(cue==7){
   vec2 mark=vec2(side*min(aspect*.42,.46)*abs(iMotor.w),-.48);
   vec3 port=vec3(mark.x*6.8/1.27,2.65+(mark.y+.22)*6.8/1.27,6.8);
   float level=max(iLeft.w,side==sign(iMotor.w)?iRight.w:0.);
   vec3 aim=vec3(mark.x/1.27,1.45,1.);
   fixture(room,port,normalize(aim),aqua,level,false);
   continue;
  }else if(cue==8){
   src=iLeft.xy;gel=mix(aqua,ember,iLeft.z);
  }else{
   float u=(float(i)-3.5)/3.5;
   src=vec2(min(1.45,.83*aspect)*u,-.62+.14*u*u);
   float sweep=mix(sign(u)*sin(iMotor.x+abs(u)*3.8),cos(iMotor.x*.72+u*1.8),iLeft.x);
   dir=turn(vec2(0.,.61),-iMotor.y*u-iMotor.z*sweep);
   gel=i%4<2?mix(aqua,vec3(.27,1.,.034),iLeft.z):mix(orchid,vec3(1.,.27,.016),iLeft.z);
  }
  vec2 uv=toRoom(src);
  vec3 ray=vec3(uv.x,uv.y+iView.z,iFocal);
  ray.xz=turn(ray.xz,iView.y);
  float depth=min(9.8,ray.y>0.?5.54/max(.001,ray.y):1.97/max(.001,-ray.y));
  depth=min(depth,min(8.55/max(.001,abs(ray.x)),7.35/max(.001,ray.z)));
  vec3 port=eyePos+ray*depth;
  vec3 axis=-ray+vec3(toRoom(dir)-iRig.xy,0.);
  fixture(room,port,normalize(axis),gel,power,cue==0||cue==3||cue==4||cue==6||cue==8);
 }
}
// Two pairs on the truss and a pair on the stage lip. Intersect the
// fixtures in room space, respecting the posts in front of them.
vec3 flashBar(vec3 base,vec2 q,float hit,float level,float scale){
 vec2 size=vec2(.42*scale,.092);
 vec2 outside=abs(q)-size;
 if(abs(outside.x)>1.65*scale||outside.y>2.55)return base;
 float aa=max(.008,px*hit*.65);
 float face=1.-smoothstep(-aa,aa,max(outside.x,outside.y));
 float tube=1.-smoothstep(-aa,aa,max(outside.x+.042,outside.y+.046));
 vec3 lamp=mix(base,vec3(.004,.006,.009),face);
 lamp+=vec3(.021,.026,.032)*tube;
 if(level>.001){
  float dist=length(max(outside,vec2(0.)));
  float halo=(exp(-dist*4.1)+.24*exp(-dist*1.5))*
             (1.-smoothstep(.63*scale,1.1*scale,outside.x));
  float leds=.8+.2*smoothstep(.0,.024,repeatBar(q.x,.096));
  // Feed the lens a hot core in linear scene units, before tone mapping.
  lamp+=vec3(.95,.98,1.)*level*(tube*leds*54.+halo*5.2);
 }
 return lamp;
}
vec3 strobes(vec3 base,vec3 h,float material,vec2 p){
 float scale=iStrobe.w;
 float power=max(max(iStrobe.x,iStrobe.y),iStrobe.z);
 vec3 light=base;
 if(power>.001){
  // Direct flash, diffuse return from the room and a broad white veil
  // in the air. The pulse lights the entire hall, but structures still
  // read in silhouette and each bank has its own footprint.
  float x=abs(h.x);
  float truss=exp(-.18*abs(h.z-11.76)-.12*abs(h.y-7.23));
  float deck=exp(-.17*abs(h.z-12.94)-.18*abs(h.y-.94));
  float direct=truss*(iStrobe.x*exp(-.26*abs(x-5.*scale))+
                      iStrobe.y*exp(-.26*abs(x-1.9*scale)))+
               deck*iStrobe.z*exp(-.24*abs(x-4.58*scale));
  float energy=.81*power+.23*dot(iStrobe.xyz,vec3(1.));
  float dye=textureLod(iAir,.5+.5*p/vec2(aspect,1.),0.).z;
  float mist=dye*(iMist.y+.66*abs(iMist.w))*iFogTuning.x;
  float veil=energy*(.38+mist*.71);
  float bounce=material*(energy*1.18+direct*2.4);
  if(h.y<.001){
   // The low pair is reflected below the stage on the wet floor.
   float spread=abs(abs(h.x-eyePos.x*(1.-h.z/12.94))-4.58*scale*h.z/12.94);
   float streak=exp(-3.6*spread-.27*abs(h.z-9.55));
   bounce+=energy*.57+iStrobe.z*streak*(2.8+3.5*dye);
  }
  light+=vec3(.93,.968,1.)*(bounce+veil);
 }
 float t=(11.76-eyePos.z)/viewRay.z;
 vec2 q=eyePos.xy+t*viewRay.xy;
 if(t>0.&&t<farHit&&abs(q.y-7.23)<(power>.001?3.5:.19)){
  bool outer=abs(q.x)>3.45*scale;
  float offset=abs(q.x)-(outer?5.0:1.9)*scale;
  light=flashBar(light,vec2(offset,q.y-7.23),t,outer?iStrobe.x:iStrobe.y,scale);
 }
 t=(12.94-eyePos.z)/viewRay.z;
 q=eyePos.xy+t*viewRay.xy;
 if(t>0.&&t<farHit&&abs(q.y-.94)<(iStrobe.z>.001?3.5:.19))
  light=flashBar(light,vec2(abs(q.x)-4.58*scale,q.y-.94),t,iStrobe.z,scale);
 return light;
}
vec3 hall(vec2 p){
 eyePos=vec3(iView.x,2.65,0.);
 viewRay=vec3(p.x,p.y+iView.z,iFocal);
 viewRay.xz=turn(viewRay.xz,iView.y);
 farHit=sight(eyePos,viewRay);
 vec3 h=eyePos+farHit*viewRay;
 surfaceHit=h;
 if(iBlack)return vec3(0.);
 vec3 stain=iWash;
 float x=abs(h.x),z=h.z,y=h.y;
 float material=.72,spill=0.,rim=0.;
 // Low light at the back of the stage and bounced light from the wings.
 float wings=exp(-.39*abs(x-4.1)-.22*abs(y-3.)-.23*abs(z-12.));
 float ceiling=exp(-.29*abs(z-10.)-.13*x);
 float textureGrain=flow(vec2(h.x+.7*z,y+.34*z)*.53).a;
 if(y>8.999){
  // Acoustic panels between suspended rails.
  float rail=repeatBar(z-.38,3.1);
  float joist=repeatBar(h.x,2.8);
  material=.80-.47*seam(rail,.105)-.22*seam(joist,.047);
  rim=.31*seam(rail-.165,.012)+.11*seam(joist-.095,.009);
  spill=.72*ceiling;
 }else if(y<.001){
  float v=textureGrain-.5;
  material=.26+.15*v-.055*seam(repeatBar(h.x,2.2),.017);
  float smear=abs(x-3.35+.36*v);
  spill=(.34+.42*textureGrain)*exp(-smear*1.26)*smoothstep(1.,12.,z);
  spill+=.055*seam(repeatBar(z,1.8),.01);
 }else if(abs(z-11.9)<.001){
  material=.11;
  rim=.31*seam(abs(y-7.24)-.30,.02);
 }else if(z>=12.999&&y<=1.121){
  material=.19;
  rim=.29*seam(y-1.1,.014);
 }else if(z>=13.739&&x<3.601&&y<1.841){
  material=.11;
  rim=.42*seam(y-1.8,.012)+.06*seam(repeatBar(h.x,2.6),.02);
 }else if(z>=13.179&&z<14.701&&abs(x-6.4)<.801&&y<3.301){
  material=.12;
  float r=length(vec2(x-6.4,repeatBar(y-1.66,1.1)));
  rim=.14*seam(r-.45,.024);
 }else if(z>15.999||z>14.699&&x>=4.799&&x<9.999){
  float panel=repeatBar(h.x,2.6);
  material=z>15.999?1.:x<4.801?.41:.72;
  material-=.14*seam(panel,.012)+.06*seam(repeatBar(y,2.),.01);
  rim=.38*seam(x-4.8,.022);
  spill=.92*wings+.37*exp(-.95*abs(y-1.16));
 }else if(x>9.999){
  float recess=repeatBar(z-.38,3.1);
  material=.61-.38*seam(recess,.16);
  rim=.28*seam(recess-.24,.012)+.12*seam(y-1.08,.018);
  spill=.6*exp(-.4*abs(y-3.6));
 }else{
  material=.11;
  rim=.48*seam(abs(x-6.5)-.215,.015)+.14*seam(repeatBar(y,1.6),.035);
 }
 float rough=.86+.23*textureGrain;
 vec3 bounced=(vec3(.009,.015,.027)+stain*(.035+.105*wings+.054*ceiling));
 vec3 room=bounced*max(.025,material)*rough+stain*(.096*spill+.085*rim);
 // The wet floor reflects the actual location and colour of each aperture.
 if(iCue.x>=13.&&y<.001){
  for(int i=0;i<4;i++){
   vec4 src=iBank[i*3];
   vec3 q=src.xyz-eyePos;
   float zRef=src.z*eyePos.y/(eyePos.y+src.y);
   float dx=abs(h.x-eyePos.x-z*q.x/src.z+.19*(textureGrain-.5));
   float dz=abs(z-zRef);
   float streak=exp(-dx*9.-dz*.65)*(.2+.8*textureGrain);
   room+=src.w*iBank[i*3+2].rgb*(option(2)?2.4:1.)*(.32*streak+.05*exp(-dx*1.6-dz*.61));
  }
 }
 // The optional white instruments reveal geometry, including the dark posts.
 float pool=exp(-.18*abs(x-4.9)-.09*abs(z-12.));
 room+=vec3(.86,.93,1.)*iView.w*(.045+.29*pool)*max(0.,material+.65*rim)*rough;
 room=strobes(room,h,max(0.,material+.65*rim)*rough,p);
 if(iCue.x>=10.)rig(room);
 else stageRig(room,int(iCue.x));
 if(onRig){
  surfaceHit=eyePos+farHit*viewRay;
  // The nearby hardware also sits behind the veil of scattered light.
  room+=vec3(.93,.97,1.)*(.66*max(iStrobe.x,max(iStrobe.y,iStrobe.z)));
 }
 return room;
}
// A scanner sweeps S + depth * (aim + lane * tangent). The camera
// intersects that finite sheet once. Its edges and strokes therefore
// converge on the physical aperture even when viewed nearly edge-on.
vec3 sheet(vec2 p,int index){
 vec4 emitter=iBank[3*index],motor=iBank[3*index+1],color=iBank[3*index+2];
 if(emitter.w<.002)return vec3(0.);
 vec3 s=emitter.xyz,tint=color.rgb;
 vec2 src=cameraPoint(s),tangent=vec2(cos(motor.z),sin(motor.z));
 vec2 normal=vec2(-tangent.y,tangent.x);
 float dir=index<2?-1.:1.,slope=dot(normal,motor.xy);
 vec3 plane=vec3(normal,-dir*slope);
 float den=dot(viewRay,plane);
 float t=dot(s-eyePos,plane)/(den+.000001);
 vec3 delta=eyePos+t*viewRay-s;
 float depth=dir*delta.z;
 float spread=motor.w;
 vec3 light=vec3(0.);
 if((index<2||iBlack)&&s.z/viewRay.z<farHit+.01)light=lens(p-src,tint)*.94;
 vec4 blank=index%2==0?iBlankL:iBlankR;
 // The illuminated line ends on the same surface as the volume.
 vec3 hit=surfaceHit-s;
 float reach=dir*hit.z;
 if(reach>.08){
  vec2 offset=hit.xy-motor.xy*reach;
  float across=dot(tangent,offset),lane=across/(spread*reach);
  float d=abs(dot(normal,offset));
  if(d<1.6&&abs(lane)<1.09&&sight(s,hit)>.999){
   float pass=transmission(lane,reach,blank);
   float tooth=repeatBar((lane+1.)*color.w*.5,1.);
   float mask=color.w<1.?1.:.17+.83*exp(-tooth*tooth*105.);
   float w=max(.016,px*farHit);
   float mark=1.-smoothstep(.0,w*1.7,d);
   float bounce=.24*exp(-d*3.)+.46*exp(-d*17.);
   float amp=(1.-smoothstep(.99,1.075,abs(lane)))*pass;
   light+=amp*(tint*bounce+mask*mark*(tint+.27)*1.24);
  }
 }
 if(t<=0.||depth<.001||t>farHit+.02)return light*emitter.w;
 float along=dot(tangent,delta.xy-depth*motor.xy);
 float width=spread*depth,lane=along/max(.0001,width);
 float edge=width-abs(along);
 if(edge<-.09||sight(s,delta)<.999)return light*emitter.w;
 vec3 pos=s+delta;
 // Front light remains visible in light haze. The wall footprint above
 // has already been computed independently of the smoke in the room.
 float density=.045+.83*roomMist(pos,.36);
 float scatter=.56+1.05*exp(-depth*.27)+.36*exp(-abs(den)*2.2);
 float pass=transmission(lane,width,blank);
 float energy=mistGain()*pass*density*scatter*(.83+.17*strip(lane*.5+.5));
 if(option(32))energy*=.51+1.46*exp(-sq(6.*(lane-.74*sin(clock*.68))));
 float footprint=max(.009,px*t*1.18);
 float rim=1.-smoothstep(0.,footprint*1.6,abs(edge));
 float band=(lane+1.)*max(color.w,1.)*.5;

 // Use projected distance to the ray, especially at grazing angles.
 vec2 slopeRay=motor.xy+tangent*(clamp(floor(band+.5)*2./max(1.,color.w)-1.,-1.,1.)*spread);
 vec2 toothAxis=cameraPoint(s+vec3(slopeRay,dir)*3.)-src;
 vec2 w=p-src;
 float dist=abs(w.x*toothAxis.y-w.y*toothAxis.x)/max(.0001,length(toothAxis));
 float tooth=1.-smoothstep(.0,max(.0026,px*1.43),dist);
 float glow=exp(-dist*139.);
 float threads=.92+.16*flow(vec2(lane*1.63,.11)).a;
 float lit=smoothstep(-footprint,footprint,edge);
 float mixRays=smoothstep(0.,1.,color.w);
 float pulse=.82+.18*sin(floor(band+.5)*1.47+iDrive.x*.79)*iDrive.w;
 float body=mix((.19+.28*smoothstep(.37,1.,aspect))*threads,.042+(.44*glow+2.7*tooth)*pulse,mixRays);
 float border=.7*rim+.18*exp(-abs(edge)*18.);
 light+=energy*(tint*(body*lit+border)+.18*vec3(1.)*(rim+mixRays*tooth*lit));
 return light*emitter.w;
}
// Rear scanners sometimes draw circles into the air. Solve the two
// intersections of the view ray with a cone, so the near and far curtains
// separate as the bank tilts. The minor axis changes with the music.
vec3 tunnel(vec2 p,int index){
 vec4 emitter=iBank[3*index],motor=iBank[3*index+1];
 vec3 s=emitter.xyz,tint=iBank[3*index+2].rgb;
 vec2 angle=motor.xy;
 float k=motor.w;
 vec2 ratio=vec2(1.,1.28+.26*cos(motor.z*2.));
 vec3 o=eyePos-s;
 vec2 u=turn(o.xy-angle*o.z,motor.z)*ratio;
 vec2 v=turn(viewRay.xy-angle*viewRay.z,motor.z)*ratio;
 float a=dot(v,v)-sq(k*viewRay.z);
 float b=dot(u,v)-k*k*o.z*viewRay.z;
 float c=dot(u,u)-sq(k*o.z);
 float disc=b*b-a*c;
 vec3 light=iBlack?lens(p-cameraPoint(s),tint)*.85:vec3(0.);
 vec3 wall=surfaceHit-s;
 if(wall.z>.0&&sight(s,wall)>.999){
  float r=length(turn(wall.xy-angle*wall.z,motor.z)*ratio);
  float dist=abs(r-k*wall.z);
  float edge=1.-smoothstep(.0,max(.028,px*farHit*1.47),dist);
  light+=tint*(.41*exp(-dist*6.)+1.53*edge)+.33*edge;
 }
 if(disc<=0.)return light*emitter.w;
 for(int j=0;j<2;j++){
  float t=(-b+(j==0?1.:-1.)*sqrt(disc))/(a+.000001);
  if(t<0.||t>farHit)continue;
  vec3 h=eyePos+t*viewRay,q=h-s;
  if(q.z<.0||sight(s,q)<.999)continue;
  vec2 orbit=turn(q.xy-angle*q.z,motor.z)*ratio;
  float w=atan(orbit.y,orbit.x);
  float vein=pow(max(.0,cos(w*12.+motor.z*3.)),28.);
  float beam=(.17+.7*vein)*(.045+.83*roomMist(h,.36));
  float gate=transmission(w*.3183,q.z,iBlankL);
  light+=tint*mistGain()*gate*beam*(.63+.32*exp(-disc*.32));
 }
 return light*emitter.w;
}
vec3 cameraGlare(vec2 p){
 if(iGlass.x<=.00001)return vec3(0.);
 // The lens reacts only to the front-facing source crossing its aperture.
 vec2 q=p-iGlass.yz;
 float d=length(q);
 vec3 veil=vec3(.47,.8,1.)*(.19+exp(-d*1.9)+1.7*exp(-d*8.));
 veil+=vec3(1.)*(exp(-abs(q.y)*97.-abs(q.x)*1.8)+3.*exp(-d*27.));
 float ghost=length(p+.54*iGlass.yz);
 return veil*iGlass.x+vec3(.05,.34,.52)*iGlass.w*exp(-abs(ghost-.13)*65.);
}
vec3 concert(vec2 p){
 vec3 sum=cameraGlare(p);
 for(int k=0;k<4;k++)sum+=iBank[3*k+2].w<0.?tunnel(p,k):sheet(p,k);
 return sum;
}
// At the first visible surface, trace backwards to the projector. This
// resolves each side of a corner separately, even within a single stroke.
vec4 wallInk(vec3 h,vec3 src){
 vec3 ray=h-src;
 float denom=ray.z-dot(tilt,ray.xy);
 if(denom<=.0001)return vec4(0.);
 float k=(16.-src.z-dot(tilt,slide.xy-src.xy))/denom;
 vec2 uv=(src.xy+k*ray.xy-slide.xy)/slide.z+vec2(0.,.09);
 vec2 coord=uv/vec2(3.,2.)+.5;
 if(any(greaterThan(abs(coord-.5),vec2(.5)))||sight(src,ray)<.9999)return vec4(0.);
 // Limit minification on surfaces at a grazing angle. The depth test
 // above must always be per pixel, never filtered across an occluder.
 vec2 stepUV=vec2(.19,.28)*px*max(.65,h.z/(slide.z*iFocal));
 vec4 ink=textureLod(iDrawing,coord,0.);
 if(iResolution.y<860.){
  ink+=textureLod(iDrawing,coord+stepUV,0.)+textureLod(iDrawing,coord-stepUV,0.);
  stepUV.x=-stepUV.x;
  ink+=textureLod(iDrawing,coord+stepUV,0.)+textureLod(iDrawing,coord-stepUV,0.);
  ink*=.2;
  ink.rg*=1.+.83*(1.-smoothstep(108.,390.,iResolution.y));
 }
 return ink;
}
vec3 scanShow(vec2 p,int cue){
 vec3 wings=sheet(p,0)+sheet(p,1)+cameraGlare(p);
 if(onRig)return wings;
 vec3 h=surfaceHit;
 float side=cue==10&&h.x<0.?-1.:1.;
 h.x*=side;
 vec4 image=wallInk(h,projector);
 if(partner.w>0.)image=mix(image,wallInk(h,partner.xyz),partner.w);
 vec3 origin=projector;
 origin.x*=side;
 vec3 ray=scanDirection(iMotor.zw);
 ray.x*=side;
 vec3 end=origin+ray*sight(origin,ray);
 vec2 src=cameraPoint(origin),tip=cameraPoint(end);
 vec3 first=iLeft.rgb,second=iRight.rgb;
 vec3 light=wings;
 if(iBlack){
  light+=lens(p-src,first)*(.92*(1.-partner.w));
  if(partner.w>0.)light+=lens(p-cameraPoint(partner.xyz),first)*(.92*partner.w);
 }
 vec2 v=tip-src;
 float k=clamp(dot(p-src,v)/max(.000001,dot(v,v)),0.,1.);
 float d=length(p-src-v*k);
 float beamZ=1./mix(1./max(.01,(origin.z/viewRay.z)),1./max(.01,end.z/viewRay.z),k);
 float guide=beamZ<=farHit+.005?iLeft.w*(line(d,.0023)+.22*exp(-d*96.)):0.;
 vec2 airUV=p/vec2(3.,2.)+.5;
 float air=textureLod(iDrawing,airUV,0.).b;
 if(guide>.0001)guide*=scanScatter(eyePos+beamZ*viewRay,origin,eyePos);
 // B already contains the sum of the light scattered by each scanned
 // triangle at its own depth, including both apertures during a relay.
 light+=first*mistGain()*(guide+air*.5);
 vec3 ink=(first+.19)*image.r+(second+.2)*image.g;
 // Bounce is anchored to the illuminated object, so a jog in a line
 // reads as a change of surface even when the rest of the wall is dim.
 float bounce=.89+.19*flow(vec2(h.x+.38*h.z,h.y+.47*h.z)*.7).a;
 if(!iBlack){
  vec3 centre=vec3(slide.xy,16.);
  vec3 wash=mix(first,second,.3);
  float pool=exp(-length(h-centre)*.31);
  float edge=max(seam(abs(h.x)-4.8,.03),seam(h.y-1.84,.018));
  float surface=h.z>15.999?1.:h.z>14.699?.53:.25;
  light+=wash*pool*(surface*.113+edge*.09);
 }
 light+=ink*2.65*bounce+mix(first,second,.35)*image.a;
 if(iLeft.w>0.&&sight(eyePos,end-eyePos)>.9999){
  float pool=exp(-length(surfaceHit-end)*.62);
  if(!iBlack)light+=mix(first,second,.35)*.13*iLeft.w*pool;
 }
 if(cue==10&&iRight.w>.001){
  vec3 eyeRay=scanDirection(vec2(iAccent.y,iAccent.y*.36));
  eyeRay.x*=side;
  vec2 r=p-cameraPoint(origin+eyeRay*sight(origin,eyeRay));
  r.x*=side;
  vec2 beam=turn(r,-.84-.37*sin(iDrive.x*.14)*iDrive.w);
  float edge=abs(beam.x)-max(0.,beam.y)*(.055+.12*iAccent.x);
  float rim=exp(-abs(edge)*87.)*.28+line(edge,.0028);
  float fill=mistGain()*(1.-smoothstep(-px,px,edge))*.53;
  float flare=(.31+.82*roomMist(end,0.))*exp(-.81*length(r));
  light+=iRight.w*(lens(r,second)+second*flare*(rim+fill)*smoothstep(.0,.055,beam.y));
 }
 return light;
}
vec3 project(vec2 p,int cue){
 p=toRig(p);
 if(cue==0)return sky(p);
 if(cue==1)return pair(p);
 if(cue==2)return hourglass(p);
 if(cue==5)return solo(p);
 if(cue==6)return movingPair(p);
 if(cue==7)return writing(p);
 if(cue==8)return portal(p);
 if(cue==9)return battery(p);
 if(cue>=10)return scanShow(p,cue);
 return sculpture(p);
}
void main(){
 vec2 p=(2.*gl_FragCoord.xy-iResolution.xy)/iResolution.y;
 px=2./iResolution.y;aspect=iResolution.x/iResolution.y;clock=iCue.z;
 int cue=int(iCue.x);
 vec3 ambient=hall(p);
 vec3 c=ambient+(cue>=13?concert(p):cue>=10?scanShow(p,cue):cue==7?writing(p):project(p,cue)+(iBlack?vec3(0.):facets(p)));
 if(!iBlack&&option(2)&&p.y<-.5&&cue<10&&cue!=7){
  vec2 m=vec2(p.x+.012*sin(70.*p.y+clock),-.99-p.y);
  c+=project(m,cue)*.19*exp(4.*(p.y+.5));
 }
 float grainLight=grain(gl_FragCoord.xy+floor(clock*18.))-.5;
 c*=1.+grainLight*(iQuality>0?.155:.07);
 c*=iCue.w*(1.-.19*smoothstep(.65,1.85,length(p)));
 c=max(c,vec3(0.));
 if(iDecay>0.){
  vec3 tail=textureLod(iTrace,gl_FragCoord.xy/iResolution.xy,0.).rgb;
  float bright=max(tail.r,max(tail.g,tail.b));
  c=max(c,tail*iDecay*smoothstep(.055,.31,bright));
 }
 outputColor=vec4(iCue.y*(iLensHDR?c*iFogTuning.y:1.-exp(-c*iFogTuning.y)),1.);
}`;

// Allocate only on a significant aspect change. The projection and the
// pressure solve share a grid with approximately square pixels.
function createAir(gl,program){
 const u=Object.fromEntries(['history','atlas','pressure','pass','stepInfo','extent','iHull[0]','iBody[0]','iSpin']
  .map(k=>[k,gl.getUniformLocation(program,k)]));
 const half=!!gl.getExtension('EXT_color_buffer_float');
 const targets=[];
 let cols=0,rows=0,age=0,initialized=false;
 gl.useProgram(program);
 gl.uniform1i(u.history,0);gl.uniform1i(u.atlas,5);gl.uniform1i(u.pressure,1);
 for(let i=0;i<4;i++){
  const tex=gl.createTexture(),fbo=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  targets.push({tex,fbo});
 }
 function bind(unit,id){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,targets[id].tex);
 }
 function draw(pass,output){
  gl.uniform1i(u.pass,pass);
  gl.bindFramebuffer(gl.FRAMEBUFFER,targets[output].fbo);
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 return {get width(){return cols;},get height(){return rows;},
 step(aspect,tier,room,impulse){
  const height=Math.min(352,Math.round(672/aspect));
  const h=Math.max(96,Math.round(height/16)*16),w=Math.min(768,Math.max(64,Math.round(aspect*h/16)*16));
  gl.useProgram(program);
  if(!cols||(Math.abs(cols/rows-aspect)>.045*aspect&&(w!==cols||h!==rows))){
   cols=w;rows=h;
   gl.activeTexture(gl.TEXTURE0);
   for(const {tex,fbo} of targets){
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,half?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,half?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   }
   initialized=false;
  }
  if(room.reset){initialized=false;room.reset=false;}
  age+=room.dt;
  if(age>=1/90||!initialized){
   const steps=Math.min(3,Math.max(1,Math.ceil(age/.028)));
   const dt=Math.min(.036,age/steps);age=0;
   gl.viewport(0,0,cols,rows);
   gl.uniform2f(u.extent,aspect,1);
   gl.uniform3fv(u['iHull[0]'],room.hull);gl.uniform4fv(u['iBody[0]'],room.body);
   gl.uniform3fv(u.iSpin,room.spin);
   for(let k=0;k<steps;k++){
    gl.uniform4f(u.stepInfo,dt,room.time,impulse,initialized?0:1);
    // Targets 0/1 exchange projected and advected velocity, 2/3 pressure.
    bind(0,0);bind(1,3);draw(0,1);
    bind(0,1);draw(1,2);
    let pressure=2;
    for(let j=0;j<(tier>1?5:3);j++){
     bind(1,pressure);pressure=5-pressure;draw(2,pressure);
    }
    bind(1,pressure);draw(3,0);initialized=true;
   }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  bind(4,0);
  gl.activeTexture(gl.TEXTURE0);
 },dispose(){
  for(const {tex,fbo} of targets){gl.deleteTexture(tex);gl.deleteFramebuffer(fbo);}
  gl.deleteProgram(program);
 }};
}

// A stroke and its illuminated triangle share their endpoints. Accumulate
// the two ink colors, air and fringe separately, before the room's HDR pass.
const scanVertex=`#version 300 es
${slideGeometry}
layout(location=0)in vec4 ends;
layout(location=1)in vec4 style;
uniform vec4 camera; // dolly, yaw, pitch, focal length
out vec2 local;
out vec3 world;
flat out vec4 pen;
flat out vec3 aperture;
void main(){
 vec2 a=ends.xy,b=ends.zw,v=b-a;
 float len=max(.000001,length(v));
 vec2 dir=v/len;
 int id=gl_VertexID;
 bool relay=id>=9&&partner.w>0.;
 float side=id>=9&&!relay?-1.:1.;
 aperture=relay?partner.xyz:projector*vec3(side,1.,1.);
 if(id<6){
  // RG and A hold the stroke and its fringe in the slide's own basis.
  int i=id<3?id:6-id;
  local=vec2(i==1||i==3?len+.035:-.035,i>=2?.035:-.035);
  vec2 pos=a+dir*local.x+vec2(-dir.y,dir.x)*local.y;
  pen=vec4(len,style.xyz);
  world=vec3(0.);
  gl_Position=vec4(pos/vec2(1.5,1.),0.,1.);
 }else{
  // Extend past the room, then clip each fragment along BOTH sightlines.
  // Interpolating two pre-clipped endpoints would bridge a depth step.
  int corner=id%3;
  world=aperture;
  if(corner>0){
   vec3 target=projector+scanDirection(corner==1?a:b);
   target.x*=side;
   world+=2.5*(target-aperture);
  }
  vec3 q=world-vec3(camera.x,2.65,0.);
  float c=cos(camera.y),s=sin(camera.y);
  q.xz=vec2(q.x*c-q.z*s,q.x*s+q.z*c);
  vec2 p=camera.w*q.xy-vec2(0.,camera.z*q.z);
  gl_Position=vec4(p/vec2(1.5,1.),0.,q.z);
  local=vec2(0.);
  pen=vec4(-1.,0.,0.,style.w*(relay?partner.w:1.-partner.w));
 }
}
`;
const scanFragment=`#version 300 es
precision highp float;
precision highp sampler2D;
${roomGeometry}
${mistSource}
uniform vec4 camera;
in vec3 world;
flat in vec3 aperture;
in vec2 local;
flat in vec4 pen;
out vec4 data;
void main(){
 if(pen.x<0.){
  vec3 src=aperture;
  vec3 eye=vec3(camera.x,2.65,0.);
  if(sight(src,world-src)<.9999||sight(eye,world-eye)<.9999)discard;
  // Double the blue channel before RGBA8 accumulation to preserve the
  // weak contribution of short strokes. Red, green and alpha are wall ink.
  data=vec4(0.,0.,2.*pen.w*scanScatter(world,src,eye),0.);
  return;
 }
 float d=length(vec2(local.x-clamp(local.x,0.,pen.x),local.y));
 float core=(1.-smoothstep(.0005,pen.w,d));
 data=vec4(pen.yz*core,0.,.18*exp(-d*105.)*(pen.y+pen.z));
}`;
function createScanner(gl,link){
 const program=link(scanFragment,scanVertex);
 const uniforms=Object.fromEntries(['projector','partner','slide','tilt','camera','iAir','iFlow','iMist'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const buffer=gl.createBuffer(),vao=gl.createVertexArray();
 const tex=gl.createTexture(),fbo=gl.createFramebuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
  gl.vertexAttribDivisor(i,1);
 }
 gl.bindVertexArray(null);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1920,1280);
 gl.activeTexture(gl.TEXTURE0);
 let data=new Float32Array(8192);
 let scanPhase=0;
 return {draw(paths,progress,head,optics,camera,mask,width,height,blend,frameTime){
  let total=0,count=0;
  // Arc-length timing, shuttered travel and a short dwell proportional
  // to the change in tangent. Smooth curves get almost no dwell.
  for(const path of paths){
   const {points}=path;
   const times=path.times=[];
   let dx=0,dy=0;
   for(let j=2;j<points.length;j+=2){
    const u=points[j]-points[j-2],v=points[j+1]-points[j-1];
    const len=Math.max(.000001,Math.hypot(u,v));
    if(j>2)total+=.016*(1-(dx*u+dy*v)/len);
    dx=u/len;dy=v/len;
    times.push(total,len);total+=len;count++;
   }
   total+=.045;
  }
  if(data.length<count*8)data=new Float32Array(count*12);
  // Integrate a moving shutter over the most recent part of the scan.
  // Age is measured around the revisitable arc, including pen-up travel.
  const period=clamp(.047+total*.0027,.053,.118);
  // Integrate changes of scan speed instead of remapping elapsed time
  // whenever a moving shape changes perimeter.
  scanPhase=(scanPhase+frameTime/period)%1;
  const cursor=head<0?-1:progress<1?progress:scanPhase;
  const exposure=clamp(frameTime/period,.08,.76);
  let n=0,tipX=0,tipY=0,shine=0;
  for(const {points,times,hue,width:stroke,air} of paths){
   for(let j=2;j<points.length;j+=2){
    const start=times[j-2],length=times[j-1];
    if(start>progress*total)break;
    const t=Math.min(1,(progress*total-start)/length);
    const ax=points[j-2],ay=points[j-1],dx=points[j]-ax,dy=points[j+1]-ay;
    // Stay lit on the corner during dwell. Only pen lifts are dark.
    const k=(cursor*total-start)/length;
    const end=times[j]??(start+length);
    if(k>=0&&cursor*total<end){
     tipX=ax+Math.min(k,t)*dx;tipY=ay+Math.min(k,t)*dy;shine=1;
    }
    data[n++]=ax;data[n++]=ay;data[n++]=ax+t*dx;data[n++]=ay+t*dy;
    const age=(cursor+1-(start+.5*length*t)/total)%1;
    const decay=Math.pow(.5,Math.max(0,age-exposure)*period/.037);
    const dwell=1+.18*clamp((end-start-length)*64);
    const power=cursor<0?1:clamp((.07+.98*decay)*dwell);
    data[n++]=(1-hue)*power;data[n++]=hue*power;data[n++]=stroke;
    data[n++]=air*power*power*1.65;
   }
  }
  const target=gl.getParameter(gl.FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.viewport(0,0,1920,1280);gl.clearBufferfv(gl.COLOR,0,new Float32Array(4));
  gl.useProgram(program);
  gl.uniform1i(uniforms.iAir,4);gl.uniform1i(uniforms.iFlow,5);
  if(optics.mist)gl.uniform4fv(uniforms.iMist,optics.mist);
  gl.uniform3fv(uniforms.projector,optics.projector);
  if(optics.partner)gl.uniform4fv(uniforms.partner,optics.partner);
  else gl.uniform4f(uniforms.partner,0,0,0,0);
  gl.uniform3fv(uniforms.slide,optics.slide);
  gl.uniform2fv(uniforms.tilt,optics.tilt);
  gl.uniform4fv(uniforms.camera,camera);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW,0,n);
  gl.drawArraysInstanced(gl.TRIANGLES,0,mask||optics.partner?.[3]>0?12:9,n/8);
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
  if(blend)gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
  else{gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,width,height);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);gl.activeTexture(gl.TEXTURE0);
  return [tipX,tipY,.54*shine];
 },dispose(){
  gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);gl.deleteProgram(program);
  gl.deleteFramebuffer(fbo);gl.deleteTexture(tex);
 }};
}
function setup(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 indisponível.');
 function link(source,vs=vertex){
  const program=gl.createProgram();
  for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,source]]){
   const shader=gl.createShader(kind);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const log=gl.getAttachedShaders(program).map(sh=>gl.getShaderInfoLog(sh)).join('\n');
   throw Error(log||gl.getProgramInfoLog(program));
  }
  return program;
 }
 try{
  const program=link(fragment),bake=link(atlasSource);
  const flow=gl.createTexture(),frame=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,flow);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,flow,0);
  gl.viewport(0,0,1024,1024);gl.useProgram(bake);
  gl.uniform1f(gl.getUniformLocation(bake,'seed'),((Number(a.seed)||1337)>>>0)%997);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.deleteFramebuffer(frame);gl.deleteProgram(bake);
  const air=createAir(gl,link(fluidSource));
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  gl.uniform1i(uniform('iFlow'),5);gl.uniform1i(uniform('iAir'),4);
  gl.uniform1i(uniform('iScript'),2);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,flow);
  gl.uniform1i(uniform('iDrawing'),3);gl.uniform1i(uniform('iTrace'),6);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,flow);gl.activeTexture(gl.TEXTURE0);
  s.surface={canvas,gl,program,flow,air,link,body:uniform('iBody[0]'),hull:uniform('iHull[0]'),
   drive:uniform('iDrive'),strip:uniform('iStrip[0]'),bands:uniform('iBands'),resolution:uniform('iResolution'),
   stroke:uniform('iStroke[0]'),interval:uniform('iInterval[0]'),
   projector:uniform('projector'),partner:uniform('partner'),slide:uniform('slide'),tilt:uniform('tilt'),black:uniform('iBlack'),
   mist:uniform('iMist'),focal:uniform('iFocal'),view:uniform('iView'),bank:uniform('iBank[0]'),glass:uniform('iGlass'),strobe:uniform('iStrobe'),wash:uniform('iWash'),decay:uniform('iDecay'),
   blankL:uniform('iBlankL'),blankR:uniform('iBlankR'),
   swing:uniform('iSwing'),rig:uniform('iRig'),quality:uniform('iQuality'),cue:uniform('iCue'),motor:uniform('iMotor'),
   left:uniform('iLeft'),right:uniform('iRight'),accent:uniform('iAccent')};
  s.dispose=()=>{
   if(s.surface.scriptTex)gl.deleteTexture(s.surface.scriptTex);
   if(s.surface.trace){gl.deleteTexture(s.surface.trace.tex);gl.deleteFramebuffer(s.surface.trace.fbo);}
   s.surface.scanner?.dispose();canvas.remove();air.dispose();gl.deleteTexture(flow);gl.deleteProgram(program);
   gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
 }catch(error){
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  throw error;
 }
}
if(!s.surface)setup();
const surface=s.surface,{canvas,gl,program}=surface;
const width=Math.max(1,Math.round(p.width*(a.shaderScale??1)));
const height=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.width!==width)canvas.width=width;
if(canvas.height!==height)canvas.height=height;
gl.useProgram(program);
gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,surface.flow);
gl.activeTexture(gl.TEXTURE0);
gl.viewport(0,0,width,height);
gl.uniform3f(surface.resolution,width,height,1);
s.fogTuningUniform??=gl.getUniformLocation(program,'iFogTuning');
gl.uniform2f(s.fogTuningUniform,(a.presetParams?.mistLight??1),(a.presetParams?.projectorOutput??1));
gl.uniform1i(surface.quality,a.shaderTier??3);
const audio=window.avsShaderUniforms(a,s,surface);

// One cue per musical phrase. Phase-lock only with a reliable estimate.
// Integrating both clocks avoids jumps after a pause or a half-tempo estimate.
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const fade=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t);};
const rhythm=a.rhythm??{},time=a.time??0;
const dt=clamp(a.analysisDt??a.dt??1/60,0,.1);
const reduced=!!a.reducedMotion,model=a.presetParams?.model??0;
// Keep scene bits 6–12 and all effect masks intact. The two empty slots
// below the original bank select drawings and equations. Bit 23 runs a set.
const button=(model>>>6)&127;
const selected=(model&8388608)?8:(model&8)?11:(model&16)?12:(model&4194304)?7:button?31-Math.clz32(button):-1;
// The director schedules in playing seconds, independently of the beat clock.
// Reserve the entire exposure, including both fades. A reservation stays
// charged until its *end* leaves the window, even across a change of tempo.
function programCue(show,energy,trend){
 const random=()=>{
  show.random=(Math.imul(1664525,show.random)+1013904223)>>>0;
  return show.random/4294967296;
 };
 const now=show.seconds,writing=show.selected===7;
 show.book=show.book.filter(row=>row.end>now-600);
 const available=(kind,limit)=>limit-show.book.reduce((n,row)=>n+(row.kind===kind?row.span:0),0);
 const ready=now>=show.clearAfter;
 const text=writing&&!show.count||ready&&now>=show.nextText&&available('text',15)>=7.25;
 const figure=!text&&ready&&now>=show.nextFigure&&available('art',40)>=9.75;
 if(text||figure){
  const kind=text?'text':'art',span=text?7.25:9.75;
  show.book.push({kind,start:now,end:now+span,span});
  show.clearAfter=now+span+75;
  if(text)show.nextText=Math.max(show.nextText,now+(writing?125:190)+random()*95);
  else show.nextFigure=now+95+random()*55;
  // The last 0.8 seconds are the outgoing fade. Leave two frames of slack.
  show.exposure=span-.95;
  show.length=16;
  show.scene=figure?11:(writing||(show.visits[7]??0)<=(show.visits[12]??0))?7:12;
  return;
 }
 show.exposure=0;
 // Let the audience find the floor and the emitter before the first handoff.
 if(!show.count&&show.selected<0){
  show.scene=17;
  show.recent=[17];
  show.palette=1;
  show.style=.18;
  show.mirror=random()<.5?-1:1;
  return;
 }
 // Choose a family with memory. Change aperture, bank, palette and phrasing
 // independently, so quieter bars can keep a formation alive for longer.
 const quiet=energy<.24||trend<-.12;
 const deck=quiet?[13,14,15,17,20,21,22,23,26,28]:
  [13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29];
 const family=n=>[13,14,15,17,21,22,26].includes(n)?0:[20,23,29].includes(n)?1:2;
 const previousFamily=family(show.recent[0]);
 const candidates=deck.filter(n=>!show.recent.includes(n));
 const contrast=candidates.filter(n=>family(n)!==previousFamily);
 const options=contrast.length?contrast:candidates;
 show.scene=options[Math.floor(random()*options.length)];
 show.recent=[show.scene,...show.recent.slice(0,3)];
 show.palette=(show.palette+1+Math.floor(random()*4))%5;
 show.style=random();
 show.mirror=random()<.5?-1:1;
 show.length=(quiet?[64,96,64,48]:[32,48,64,64])[Math.floor(random()*4)];
 show.encounter=now>=show.nextContact&&energy>.25;
 if(show.encounter)show.nextContact=now+145+random()*130;
}
// End of director
const inferno=selected===8,directed=selected<0||selected===7,sequence=directed||inferno;
if(!s.show||time<s.show.last||selected!==s.show.selected){
 const previous=s.show&&time>=s.show.last?s.show:null;
 const seed=(Number(a.seed)>>>0)||1337;
 s.show={last:time,scene:Math.max(0,selected),selected,beat:0,length:16,count:0,verse:0,variant:0,visits:{},
  seconds:0,book:[],recent:[],nextText:180+seed%73,nextFigure:60+seed%34,nextContact:42+seed%60,
  clearAfter:0,exposure:0,style:0,palette:seed%5,random:Math.imul(seed,2654435761)>>>0,
  mirror:1,clock:previous?.clock??0,kick:0,spark:0,lock:previous?.lock??0};
 if(directed)programCue(s.show,rhythm.energy??.4,rhythm.energyTrend??0);
}
const show=s.show;
show.seconds+=dt;
const visualDt=clamp(a.dt??time-show.last,0,.3);
show.clock+=visualDt;
show.last=time;
const locked=rhythm.confidence>.45&&rhythm.phaseConfidence>.26&&rhythm.bpm>0;
const trend=clamp(rhythm.energyTrend??a.music?.trend??0,-1,1);
const strength=clamp(.6*(rhythm.energy??0)+.4*audio.phrase);
const low=Math.max(audio.attack[0],(rhythm.onset??0)*.6,locked?(rhythm.beatPulse??0)*.56:0);
const high=audio.attack[2];
show.kick+=(low-show.kick)*(-Math.expm1(-dt/(low>show.kick?.025:.20)));
show.spark+=(high-show.spark)*(-Math.expm1(-dt/(high>show.spark?.025:.14)));
show.lock+=((locked?1:0)-show.lock)*(-Math.expm1(-dt/.55));
const free=visualDt*(2.35+.46*strength+.22*trend);
const beatDt=dt*clamp((rhythm.bpm??120)/60,1,3.5);
// A cue can start between beats or run on a fixed exposure. Apply phase
// correction to each clock independently so it cannot shift the house lights.
function advanceFor(beat){
 const difference=(rhythm.beatPhase??0)-beat-beatDt;
 const correction=locked?clamp(difference-Math.round(difference),-.25,.25)*dt*3:0;
 return reduced?visualDt*1.75:free*(1-show.lock)+(beatDt+correction)*show.lock;
}
const advance=advanceFor(s.room&&time>=s.room.last?s.room.pulse:0);
show.beat+=show.exposure?16*dt/show.exposure:advanceFor(show.beat);
if(!show.exposure&&!locked&&!reduced&&low>.65&&show.beat>show.length-.42)show.beat=show.length;
if(show.beat>=show.length){
 const prev=show.scene,art=show.exposure>0,rest=show.beat-show.length;
 show.outgoing=sequence?{scene:prev,length:show.length,mirror:show.mirror,count:show.count,
  verse:show.verse,variant:show.variant,palette:show.palette,style:show.style,encounter:false,
  exposure:show.exposure,at:show.seconds}:null;
 if(prev===7)show.verse++;
 show.visits[prev]=(show.visits[prev]??0)+1;
 show.count++;
 if(directed)programCue(show,strength,trend);
 else{
  if(inferno)show.scene=[8,10,9][show.count%3];
  show.length=locked&&strength<.26&&(show.scene===3||show.scene===4)?32:16;
 }
 show.beat=art||show.exposure?0:rest;
 show.variant=show.visits[show.scene]??0;
}
const overlap=directed?(show.outgoing?.exposure ? .8 : show.exposure ? .9:.62+1.26*show.style):4;
const transitionTime=directed?show.seconds-(show.outgoing?.at??0):show.beat;
if(transitionTime>=overlap)show.outgoing=null;
const kick=reduced?0:show.kick,glint=reduced?0:show.spark;
// Keep a continuous musical pendulum across cues, even when tempo lock changes.
const live=reduced?0:(model&65536)?.33:(model&131072)?1.65:1;
const dance=model&262144?0:model&524288?1.65:1;
const scan=model>>13&7;
const blink=model>>20&3;
// Unlike the broad-band envelopes, 16 log-spaced strips can follow a pitch
// sweep within a single instrument group. Disabled frequency ranges stay dark.
function followSpectrum(room){
 const bins=a.spectrum,hz=a.binHz,groups=a.groups;
 const peaks=room.peaks;
 peaks.fill(0);
 if(bins?.length&&hz>0){
  if(room.hz!==hz||room.map?.length!==bins.length){
   room.hz=hz;
   room.map=Uint8Array.from(bins,(_,i)=>Math.floor(clamp(Math.log2(Math.max(1,i*hz)/32)/9)*15.999));
  }
  const read=(lo,hi,gain)=>{
   const end=Math.min(bins.length,Math.ceil(hi/hz));
   for(let i=Math.max(1,Math.ceil(lo/hz));i<end;i++){
    const b=room.map[i],value=bins[i]*gain;
    if(value>peaks[b])peaks[b]=Math.min(value,1.);
   }
  };
  if(groups&&Object.keys(groups).length){
   for(const k in groups){
    const g=groups[k];
    if(g.enabled)read(g.low,g.high,g.gain??1);
   }
  }else read(25,16500,1);
 }
 let weight=0,moment=0,flux=0;
 for(let j=0;j<16;j++){
  const target=Math.max(peaks[j],audio.spectrum[Math.floor(j*.75)]*.71);
  const old=room.strip[j],diff=target-old;
  const v=room.strip[j]=old+diff*(-Math.expm1(-dt/(diff>0?.024:.15)));
  moment+=j*v*v;weight+=v*v;
  flux+=Math.max(0,v-old);
 }
 const pitch=weight>.0001?moment/(15*weight):.5;
 room.pitch+=(pitch-room.pitch)*(-Math.expm1(-dt/.074));
 room.flux=Math.max(clamp(flux*.72),room.flux*Math.exp(-dt/.115));
}
// Steer towards looping paths. The pieces trade partners as they pass,
// curving around a close neighbour and picking up a little extra spin.
function movePieces(room){
 const aspect=width/height,scale=Math.min(1,aspect*1.18);
 const span=Math.min(1.32,aspect*.78);
 const pieces=room.pieces??=[[-.46,-.25],[.52,-.34],[.08,.55]].map(([x,y],id)=>({
  x:x*scale,y,vx:0,vy:0,angle:.26+id*.63,roll:0,
  radius:[.165,.135,.116][id]
 }));
 const resize=span/(room.span??span);
 room.span=span;
 for(const b of pieces){
  b.r=Math.min(b.radius*Math.sqrt(scale),aspect*.26);
  b.x=clamp(b.x*resize,b.r-aspect,aspect-b.r);b.vx*=resize;
  b.x0=b.x;b.y0=b.y;b.angle0=b.angle;
 }
 const pace=reduced?.12:.56+.28*dance+.18*dance*Math.min(1.4,room.energy);
 const elapsed=Math.min(visualDt,.12)*pace;
 const steps=Math.ceil(elapsed*60),h=steps?elapsed/steps:0;
 const follow=-Math.expm1(-h*6);
 for(let j=0;j<steps;j++){
  room.play+=h;
  const t=room.play;
  for(let id=0;id<3;id++){
   const b=pieces[id],side=id===1?-1:1;
   const arc=3.7+id*2.08+side*t*(.68+.055*id)+.88*Math.sin(.91*t+id*3.2);
   const tx=span*(.73*Math.cos(arc)+.23*Math.sin(1.36*t+id));
   const ty=.58*Math.sin(arc)+.18*Math.cos(t*1.19+id*2.6);
   const leader=pieces[(id+1)%3];
   const chase=.21+.19*Math.sin(.96*t+id*2.1);
   let vx=1.65*(tx+(leader.x-tx)*chase-b.x);
   let vy=1.65*(ty+(leader.y-ty)*chase-b.y);
   let roll=side*(.48+.4*Math.cos(arc*1.7)+.32*dance*room.energy);
   const limit=.69/Math.max(.69,Math.hypot(vx,vy));
   vx*=limit;vy*=limit;
   for(const other of pieces){
    if(other===b)continue;
    const dx=b.x-other.x,dy=b.y-other.y,d=Math.max(.001,Math.hypot(dx,dy));
    const near=1-fade(b.r+other.r,b.r+other.r+.31,d);
    const push=near*near*1.12,swerve=near*.53;
    vx+=(dx*push-dy*swerve)/d;
    vy+=(dy*push+dx*swerve)/d;
    roll+=side*near*1.14;
   }
   b.vx+=(vx-b.vx)*follow;b.vy+=(vy-b.vy)*follow;
   // Ease out before a wall, including on a narrow phone screen.
   const edge=aspect-b.r;
   b.vx=clamp(b.vx,(-edge-b.x)*6,(edge-b.x)*6);
   b.vy=clamp(b.vy,(b.r-1-b.y)*6,(1-b.r-b.y)*6);
   b.roll+=(roll-b.roll)*follow;
  }
  for(const b of pieces){
   b.x+=h*b.vx;b.y+=h*b.vy;b.angle+=h*b.roll;
  }
 }
 // Smoke is advected in simulation seconds. Resizing the stage is not motion.
 const invDt=room.dt>0?1/room.dt:0;
 for(let id=0,offset=0;id<3;offset+=3*(4+id),id++){
  const n=4+id,k=id*4,b=pieces[id];
  const cx=b.x,cy=b.y,theta=b.angle,r=b.r;
  const squash=id===0?.71:id===1?.92:.78;
  room.body[k]=cx;room.body[k+1]=cy;
  room.body[k+2]=(cx-b.x0)*invDt;room.body[k+3]=(cy-b.y0)*invDt;
  room.spin[id]=(theta-b.angle0)*invDt;
  const cs=Math.cos(theta),sn=Math.sin(theta);
  for(let j=0;j<n;j++){
   const a=(j+.5)*2*Math.PI/n;
   const x=Math.cos(a),y=Math.sin(a)/squash;
   const inv=1/Math.hypot(x,y);
   const nx=(cs*x-sn*y)*inv,ny=(sn*x+cs*y)*inv;
   const at=offset+j*3;
   room.hull[at]=nx;room.hull[at+1]=ny;
   room.hull[at+2]=-cx*nx-cy*ny-r*Math.cos(Math.PI/n)*inv;
  }
 }
}
function updateRoom(){
 if(!s.room||time<s.room.last)s.room={time:0,drive:0,play:0,last:time,reset:true,
  body:new Float32Array(12),hull:new Float32Array(45),spin:new Float32Array(3),
  strip:new Float32Array(16),peaks:new Float32Array(16),pitch:.5,flux:0};
 const room=s.room;
 room.last=time;
 followSpectrum(room);
 const excite=reduced?0:clamp(.63*audio.body[0]+.45*audio.body[1]+.35*strength+.65*kick);
 const mdt=Math.min(.10,visualDt*(reduced?.52:1.85));
 room.dt=mdt;
 room.time+=mdt*(1+.52*excite+.26*glint);
 const scanTuning=a.presetParams;
 room.drive+=mdt*((scanTuning?.scanCruise??2.72)+(scanTuning?.scanEnergy??2.94)*excite+
  (scanTuning?.scanPitch??2.35)*room.pitch+(scanTuning?.scanFlux??2.5)*room.flux);
 room.pulse=(room.pulse??0)+advance;
 const phase=room.pulse*Math.PI*.5;
 const gain=live*(.34+.53*strength+.66*kick+.32*glint+.25*room.flux);
 room.energy=((room.energy??0)-gain)*Math.exp(-dt*10)+gain;
 const beat=Math.floor(room.pulse);
 const step=Math.sin(beat*2.4);
 const target=scan===1?1.3*Math.sin(phase):scan===2?step*1.5:
  scan===4?Math.sin(phase*.5)*1.45:Math.sin(phase)+.43*Math.sin(phase*2+room.pitch*3);
 room.aim=(room.aim??0)+(target*room.energy-(room.aim??0))*(-Math.expm1(-dt*(scan===2?24:12)));
 movePieces(room);
 surface.air.step(width/height,a.shaderTier??3,room,reduced?0:kick+.22*room.flux);
 gl.useProgram(program);gl.viewport(0,0,width,height);
 gl.uniform3fv(surface.hull,room.hull);gl.uniform4fv(surface.body,room.body);
 gl.uniform4fv(surface.strip,room.strip);
 gl.uniform4f(surface.drive,room.drive,reduced?0:room.flux,room.pitch,reduced?0:1);
 return room;
}
// Short releases separated by irregular clear intervals. Use the room
// clock so a new cue, a scanner relay or a BPM change cannot restart a jet.
function updateMist(room){
 const t=room.mistTime=(room.mistTime??0)+visualDt*(reduced?.26:1);
 const mist=room.mist??=new Float32Array(4);
 const seed=(Number(a.seed)>>>0)||1337;
 const jet=room.jet??={start:3,index:0};
 const phase=seed*.017+jet.index*2.39996;
 const span=17+3.5*Math.sin(phase);
 const age=clamp((t-jet.start)/span);
 const release=fade(0,.29,age)*(1-fade(.49,1,age));
 const strength=.92+.22*Math.sin(phase*3.61);
 const side=jet.index%2?1:-1;
 mist[0]=t;
 mist[1]=.205+.046*Math.sin(.137*t+seed)+.04*Math.sin(.33*t)+.29*release;
 mist[2]=age;mist[3]=side*strength*release;
 if(age>=1){
  jet.start+=span+4.5+3.3*Math.cos(phase*2.21);
  jet.index++;
 }
 return mist;
}
const room=updateRoom();
gl.uniform4fv(surface.mist,updateMist(room));
const black=!!a.presetParams?.laserBlackout;
gl.uniform1i(surface.black,black?1:0);
// Independent world axes: adding roll never rotates a horizontal sweep into
// a vertical one. Fade in each excursion without resetting the musical phase.
const axes=a.presetParams;
const ramp=visualDt*3;
room.horizontal=reduced?0:clamp((room.horizontal??0)+(axes?.laserHorizontal?ramp:-ramp));
room.vertical=reduced?0:clamp((room.vertical??0)+(axes?.laserVertical?ramp:-ramp));
const shiftX=.21*Math.min(1.45,width/height)*room.horizontal*Math.sin(room.pulse*Math.PI/8);
const shiftY=.14*room.vertical*Math.sin(room.pulse*Math.PI/6);
let roll=room.roll??0;
if(reduced)roll=0;
else if(axes?.laserSpin){
 roll+=advance*Math.PI/16;
 if(roll>Math.PI)roll-=Math.PI*2;
}else{
 // Return by the shorter arc, also after a temporary hover preview.
 roll-=clamp(roll,-visualDt*2.4,visualDt*2.4);
}
room.roll=roll;
gl.uniform4f(surface.rig,shiftX,shiftY,Math.cos(roll),Math.sin(roll));
// Each scanner has its own quiet intervals. Change gap position and width
// only while the beam is whole, with short ramps instead of flickering.
function blanking(uniform,t,offset){
 const cycle=Math.floor(t/2.65),key=cycle*2.37+offset+(Number(a.seed)||1337)*.013;
 const age=t-cycle*2.65-.89-.38*Math.cos(key*1.73);
 const end=.68+.24*Math.sin(key*1.23);
 const amount=reduced?0:.91*fade(0,.095,age)*(1-fade(end-.17,end,age));
 const lane=.52*Math.sin(key)+.055*(age-.3)*Math.cos(key*3.);
 const halfWidth=.038+.014*Math.cos(key*.73);
 gl.uniform4f(uniform,lane,halfWidth,amount,Math.sin(key*3.7)>.16?.86:0);
}
blanking(surface.blankL,show.clock,0);
blanking(surface.blankR,show.clock*.87,3.85);
room.orbit??=0;
if(scan===4&&!reduced)room.orbit+=advance*Math.PI/8;
else room.orbit=Math.atan2(Math.sin(room.orbit),Math.cos(room.orbit))*Math.exp(-dt*6);
const orbit=room.orbit;
const spin=((model&4)&&!reduced?show.clock*.48:0)+.31*room.aim;
gl.uniform2f(surface.swing,.25*room.aim,orbit);
const pulse=room.pulse%1;
const flash=blink&&!reduced?(blink===1?clamp(kick*1.6):Math.exp(-pulse*6)):0;
const run=reduced?0:1,drive=room.drive;
const pitch=run*(room.pitch-.5),snap=run*room.flux;
const wave=run*Math.sin(drive+.63*Math.sin(drive*.47));
const sweep=run*Math.sin(drive*.58+pitch*2.6);
const flick=run*Math.sin(drive*1.94+Math.sin(drive*.69));
const clock=room.time;
// Frame the selected mode once. A graphic entering or leaving a show
// must not change the focal length of the room or the outgoing cue.
const fixedStage=selected===11||selected===12;
const narrow=Math.min(1,width/height);
const dolly=reduced||fixedStage?0:Math.sin(show.seconds*.063)*fade(0,1,Math.sin(show.seconds*.071-.86));
const artPhase=show.beat/show.length;
const settle=show.scene===7?fade(0,.09,artPhase)*(1-fade(.83,1,artPhase)):0;
const dollyScale=dolly*narrow*(1-settle);
const eyeX=dollyScale*2.05,yaw=-dollyScale*.33;
const viewPitch=fixedStage?.29:.22+.055*Math.abs(dolly);
const focal=fixedStage?1.86:1.27;
gl.uniform1f(surface.focal,focal);
function projectPoint(x,y,z){
 const dx=x-eyeX,c=Math.cos(yaw),sn=Math.sin(yaw);
 const k=focal/(z*c+dx*sn);
 return [(dx*c-z*sn)*k,(y-2.65)*k-viewPitch];
}
// A single lighting desk samples the shared music analysis once per frame.
// Its faders do not reset at a change of shape, pan or drawing.
function directLights(dj,dt,beat,level,bass,attack,trend,silent,enabled){
 const follow=(value,target,tau)=>value+(target-value)*(-Math.expm1(-dt/tau));
 dj.mix=follow(dj.mix,enabled?1:0,.32);
 dj.fast=follow(dj.fast,level,.39);
 dj.bed=follow(dj.bed,level,9);
 dj.bass=follow(dj.bass,bass,.42);
 dj.hits=follow(dj.hits,attack,.68);
 dj.silence=silent?dj.silence+dt:0;
 const rise=dj.fast-dj.bed;
 const quiet=dj.silence>.34||dj.fast<.085;
 const dropping=quiet||trend<-.2||rise<-.12;
 const strong=dj.fast>.42||dj.fast>.25&&rise>.058;
 const dancing=strong&&!dropping&&dj.hits>.047;
 dj.hot=dancing?Math.min(2.4,dj.hot+dt):Math.max(0,dj.hot-2*dt);
 dj.falling=dropping?dj.falling+dt:0;
 const bar=Math.floor(beat/4);
 if(quiet||dj.falling>.35){dj.mode='break';dj.hot=0;}
 else if(bar!==dj.bar){
  // Hold a phrase through small changes of level; a real break may
  // release it immediately. Build first, then open the whole rig.
  if(dj.hot>1.15||dj.mode==='peak'&&dj.fast>.32&&dj.hits>.035)dj.mode='peak';
  else if(trend>.07||rise>.05)dj.mode='build';
  else dj.mode=dj.fast<.16?'break':'groove';
 }
 if(bar!==dj.bar){
  dj.bar=bar;
  // The dominant band picks a pair. Alternate the lead every two bars.
  const side=(Math.floor(bar/2)+dj.seed)&1;
  const heavy=dj.bass>dj.fast;
  const lead=side+(heavy?2:0);
  if(dj.mode==='break')dj.mask=1<<lead;
  else if(dj.mode==='groove')dj.mask=bar%3===0?(heavy?12:3):(side?6:9);
  else if(dj.mode==='build')dj.mask=15^(1<<(lead^1));
  else dj.mask=15;
 }
 if(dj.mode==='break'&&(dj.mask&(dj.mask-1)))dj.mask&=-dj.mask;
 const accent=(Math.floor(beat/2)+dj.seed)&3;
 for(let i=0;i<4;i++){
  let target=0;
  if(dj.mask&(1<<i)){
   target=dj.mode==='peak'?(i===accent||i===(accent^3)?1:.56):
    dj.mode==='build'?.92:.79;
  }
  // New apertures open before the last beam fades out.
  dj.faders[i]=follow(dj.faders[i],target,target>dj.faders[i]?.14:.32);
  if(dj.faders[i]<.003)dj.faders[i]=0;
 }
}
// End of lighting desk
const djEnabled=!!(a.presetParams?.laserDJ??1)&&!reduced;
const dj=show.dj??={mix:0,bar:-1,mask:1,mode:'break',fast:strength,bed:strength,
 bass:0,hits:0,hot:0,falling:0,silence:0,seed:(Number(a.seed)>>>0)||1337,
 faders:new Float32Array(4),nextRun:6,runs:0};
const inputPeak=Math.max(audio.previous[0],audio.previous[1],audio.previous[2]);
const silent=inputPeak<.012&&((a.bass!=null||a.groups!=null)||(rhythm.energy??0)<.025);
const level=silent?0:.56*strength+.27*audio.body[0]+.17*Math.max(audio.body[1],audio.body[2]);
dj.unlocked=locked?0:(dj.unlocked??0)+dt;
const attack=Math.max(audio.attack[0],audio.attack[2]*.42,rhythm.activity??0,rhythm.onset??0);
directLights(dj,dt,room.pulse,level,audio.body[0],attack,trend,silent,djEnabled);
// Start on a downbeat. For sustained runs follow the live beat, but
// never squeeze missed pulses together. The recovery clock, the lens
// pass and the white fixtures all use unscaled playback seconds.
function stageLights(){
 show.lastFlash??=-10;
 show.flashAt??=-10;
 show.lastBeat??=0;
 show.nextBurst??=6+dj.seed%4;
 const now=show.seconds,beat=Math.floor(room.pulse);
 const downbeat=beat!==show.lastBeat&&beat%4===0;
 show.lastBeat=beat;
 const enabled=(a.presetParams?.laserStrobe??1)&&!reduced&&!black;
 const crossing=(show.encounter&&Math.abs(show.beat-show.length*.58)<5.5)||
  (selected===11&&Math.abs(show.nextContact-now)<2.55);
 const rest=djEnabled&&(dj.silence>.34||dj.falling>.35);
 const graphic=show.exposure>0||show.scene===12;
 const stop=!enabled||crossing||rest;
 if(show.burst&&(stop||show.burst.long&&(!djEnabled||graphic||dj.unlocked>.64||dj.hits<.023))){
  show.burst=null;
  show.lastFlash=now;
 }
 if(downbeat&&!reduced&&!black&&!crossing&&!rest&&!show.burst&&now-show.lastFlash>1.35){
  const run=djEnabled&&locked&&!graphic&&dj.mode==='peak'&&dj.hot>.85&&now>=dj.nextRun;
  const regular=now>=show.nextBurst&&(djEnabled?dj.mode==='groove'||dj.mode==='peak':
   strength>.18||kick>.25||now-show.nextBurst>5);
  if(enabled&&run){
   // Double time at low tempo, half time at very high tempo. A passage
   // lasts two or four bars, capped in real seconds even if BPM falls.
   const stride=rhythm.bpm<80?.5:rhythm.bpm>162?2:1;
   const bars=(dj.fast>.53||dj.runs%2===1)&&rhythm.bpm>=112?4:2;
   const count=4*bars/stride;
   // Anchor to the beat itself, not the first rendered frame after it.
   show.burst={long:true,start:now,beat,stride,count,index:0,at:now,pattern:dj.runs%3};
   dj.runs++;
   dj.nextRun=now+35+6*Math.sin(dj.seed+dj.runs*2.4);
   show.nextBurst=now+19;
   show.lastFlash=now;
  }else if(enabled&&regular){
   const id=show.burstCount??0;
   const gap=locked?clamp(45/rhythm.bpm,.36,.43):.39;
   const count=id%3===1?2:3;
   show.burst={start:now,gap,count,pattern:id%3};
   show.burstCount=id+1;
   show.lastFlash=now+gap*(count-1);
   show.nextBurst=now+23+7*Math.sin(id*2.4+dj.seed);
  }else if(blink===2&&strength>.18)show.lastFlash=show.flashAt=now;
 }
 let outer=0,inner=0,deck=0;
 const burst=show.burst;
 if(burst){
  const age=now-burst.start;
  const n=burst.long?Math.floor((room.pulse-burst.beat)/burst.stride):Math.floor(age/burst.gap);
  if(n>=burst.count||age>=8.6)show.burst=null;
  else{
   if(burst.long&&n>burst.index&&now-burst.at>=.36){
    burst.index=n;
    show.lastFlash=burst.at=now;
   }
   const tail=burst.long?now-burst.at:age-n*burst.gap;
   const light=1-fade(.025,.127,tail);
   const lane=burst.long?(burst.index%4===3?2:(burst.index+burst.pattern)%3):(burst.pattern+n)%3;
   outer=light*(lane===0||lane===2?1:0);
   inner=light*(lane===1||lane===2?.86:0);
   deck=light*(lane===2?1:lane===1?.62:0);
  }
 }
 const wash=blink===2&&!reduced&&!black?.93*Math.exp(-Math.max(0,now-show.flashAt)*10):0;
 gl.uniform4f(surface.view,eyeX,yaw,viewPitch,wash);
 gl.uniform4f(surface.strobe,outer,inner,deck,Math.min(1,width/height*1.03));
 return Math.max(outer,inner,deck)>.001;
}
const strobing=stageLights();
const gels=s.gels??=[
 [[.015,.64,1.],[.7,.024,1.]],[[.025,1.,.51],[.04,.49,1.]],
 [[.98,.066,.16],[1.,.44,.028]],[[.015,.65,1.],[1.,.018,.5]],
 [[.36,.15,1.],[.085,.91,1.]]
];
// Coordinate convention shared by the room, the galvos and the camera.
// Store the actual exit pupil, not the centre of the pan/tilt bearing.
const planes=surface.planes??=new Float32Array(48);
const stageX=Math.min(6.18,5.65*width/height);
const rackX=fixedStage?Math.min(3.25,1.83*width/height):3.25*narrow;
function aimHeads(){
 for(let i=0;i<4;i++){
  const k=i*12,x=planes[k],y=planes[k+1],z=planes[k+2];
  // Bolt the cabinet to its rack, facing the centre of its working field.
  // Only the two galvos steer. Preserve the optical target on the wall
  // (or the camera plane) when moving the ray origin out to the exit pupil.
  const reach=i<2?z:16-z;
  const d=.38*fixtureScale/Math.hypot(x,4.61-y,reach);
  const dx=-x*d,dy=(4.61-y)*d;
  planes[k]+=dx;planes[k+1]+=dy;planes[k+2]+=(i<2?-reach:reach)*d;
  planes[k+4]=(planes[k+4]*reach-dx)/(reach*(1-d));
  planes[k+5]=(planes[k+5]*reach-dy)/(reach*(1-d));
 }
 gl.uniform4fv(surface.bank,planes);
}
// Only a shaft actually crossing the pupil can cause a camera hit. Both
// the free show and the wall projection use the same pass and recovery.
function cameraPass(bank,at,offset,id){
 const track=1-fade(1.1,4.6,Math.abs(offset));
 if(!track||reduced)return;
 const x=bank[at],y=bank[at+1],z=bank[at+2];
 const u=(eyeX-x)/z,v=(2.65-y)/z;
 const set=(k,value)=>{bank[at+k]+=(value-bank[at+k])*track;};
 set(3,1);set(4,u);set(5,v+.22*offset);set(6,0);set(7,.045);set(11,0);
 if(Math.abs(offset)>.56)return;
 const miss=Math.hypot(bank[at+4]-u,bank[at+5]-v);
 const pass=Math.exp(-((miss/.048)**2));
 if(pass>.003&&show.seconds-show.lastFlash>1.35){
  show.lastFlash=show.seconds;
  show.crossing=id;
 }
 if(show.crossing===id){
  const [gx,gy]=projectPoint(x,y,z);
  gl.uniform4f(surface.glass,pass,gx,gy,pass);
 }
}
// One floor unit traces the image. The upstage pair take turns opening
// soft wings into the haze. Their envelopes run across artwork changes.
function graphicBank(sx,cx,cy,mask,formula,first,second,share){
 const lead=sx<0?2:3;
 const t=room.pulse*(reduced?.16:1);
 // Change the fan only while the shutter is closed. Give the artwork
 // occasional whole phrases to itself and let the wing pair answer in canon.
 const styles=[0,1,2,3,4,5,2,1,4,0,3,5];
 const top=n=>n===2||n===3?1:0;
 for(let i=0;i<4;i++){
  const side=i%2?1:-1,front=i<2,at=12*i;
  const x=front?side*stageX:side*Math.abs(sx);
  const y=front?3.72:1.32,z=front?13.64:5.4;
  const local=t+(i?13:0),moving=local%32;
  const slot=(2*Math.floor(local/32)+i)%styles.length;
  const style=styles[slot],last=styles[(slot+styles.length-2)%styles.length];
  const envelope=fade(2,6,moving)*(1-fade(13,18,moving));
  // The floor pair owns the trace and its relay. Only the upstage
  // accents are free to follow the DJ during a wall drawing.
  const original=style===5?0:.42*envelope;
  const backing=.47*dj.faders[i]*fade(.08,.23,dj.fast);
  const power=front&&!mask&&!formula&&!reduced?original+(backing-original)*dj.mix:0;
  const sweep=Math.sin(.25*t+side);
  const high=top(last)+(top(style)-top(last))*fade(0,2,moving);
  planes[at]=x;planes[at+1]=y;planes[at+2]=z;
  planes[at+3]=front?power:mask?1:i===lead?1-share:share;
  planes[at+4]=front?side*(-.24+.19*sweep):(cx-x)/(16-z);
  planes[at+5]=front?.32+.34*high+.16*Math.sin(.36*t+i):(cy-y)/(16-z);
  planes[at+6]=side*(1.17-.99*high+.34*Math.sin(.21*t));
  planes[at+7]=.28+.11*Math.cos(.38*t);
  planes.set(front&&i?second:first,at+8);
  planes[at+11]=style===1?5:style===2?8:style===4?2:0;
 }
 gl.uniform4f(surface.glass,0,0,0,0);
 if(fixedStage&&!formula&&!reduced){
  const at=show.nextContact,offset=(show.seconds-at)*2;
  if(offset>4.6)show.nextContact=at+177+47*Math.sin(at);
  else if(offset>=-4.6&&strength>.25)show.artPass=at;
  if(show.artPass===at)cameraPass(planes,Math.sin(at)>0?0:12,offset,-at);
 }
 aimHeads();
 const peer=(5-lead)*12;
 return {projector:planes.subarray(lead*12,lead*12+3),partner:[planes[peer],planes[peer+1],planes[peer+2],share]};
}
function bank(cue,beat,phase,planes){
 const colors=gels[cue.palette],style=cue.style,sign=cue.mirror;
 const t=beat*(reduced?.18:1),sine=Math.sin;
 const slow=sine(t*.19635+style*3.),bend=sine(t*.3927+style);
 const accent=run*fade(.0,.28,t%8)*(1-fade(.33,1.22,t%8));
 const answer=fade(.29,.37,phase)*(1-fade(.56,.68,phase));
 const finale=fade(.67,.79,phase)*(1-fade(.92,1,phase));
 const sweepBeat=sine(t*.7854+.35*sign)+.13*room.aim;
 const scale=Math.min(1,.51+width/height*.47);
 const angle=room.roll+orbit+((model&4)&&!reduced?show.clock*.48:0);
 const impulse=.06*kick+.034*glint+.034*room.flux;
 gl.uniform4f(surface.glass,0,0,0,0);
 for(let i=0;i<4;i++){
  const side=i%2?1:-1,front=i<2;
  const left=side===sign;
  const echo=t-(left?0:.63);
  const breath=sine(echo*.37+style*3.21);
  const x=side*(front?stageX:rackX), y=front?3.72:1.32,z=front?13.64:5.4;
  let power=front?1:0,aim=-side*(.19+.18*slow),lift=.48+.31*breath;
  let roll=side*(.18+.13*bend),spread=.73+.13*slow,teeth=0;
  const reply=fade(.09,.23,phase);
  const arch=fade(.23,.47,phase)*(1-fade(.68,.87,phase));
  const comb=6+Math.floor(style*6);
  switch(cue.scene){
   case 13: // A held solo. The answer arrives as a comb and retreats.
    power=front?(left?1:reply*(1-fade(.68,.85,phase))):0;
    roll=side*(.13+.29*breath);lift=.36+.25*slow+.1*breath;
    if(!left){teeth=comb;spread=.39+.18*bend;}
    break;
   case 14: // Two blades pivot in opposite directions about the back rail.
    lift=.32+.14*breath+.17*slow;
    roll=-side*(.62*slow+.36+.08*sweepBeat);spread=.96-.5*accent;
    aim=-side*(.36+.42*bend);
    break;
   case 15: // Rippling canopy, stacked high and low.
    power=front?.84:.68*arch;
    lift=front?.28+.16*breath:.54+.18*bend;
    roll=side*.15*slow+(front?.12:-.23);
    spread=.95-.29*slow;aim=-side*.07;
    break;
   case 16: // Scissor lattice. One sheet stays open as the other splits.
    roll=-side*(.15+.29*slow+.92*answer-.72*finale);
    lift=.57+.27*breath-.42*answer;
    aim=-side*(.31+.31*bend+.13*answer);
    spread=(.67+.23*breath)*(1-.76*accent);
    teeth=left?comb*(1-fade(.32,.38,phase)*(1-fade(.50,.54,phase))):comb*fade(.12,.31,phase);
    if(!front){
     lift=.26+.22*bend;roll=side*(.46+.36*slow);teeth=left?0:5;
    }
    power=front?(left?1-.82*finale:.16+.84*fade(.02,.13,phase)):.72*arch;
    break;
   case 17: // Grazing sweep. The luminous footprint passes onto the floor.
    lift=.09+.37*slow+.035*sweepBeat;roll=.28*breath;
    power=front?(left?1:.25+.55*arch):.36*(1-arch);
    if(!front){lift=.23+.24*slow;teeth=5;}
    if(!cue.count&&directed){
     const rise=fade(.16,.54,phase)*(1-fade(.69,1,phase));
     lift=-.074+.23*rise+.016*slow;
     roll=side*(.014+.23*rise)+.026*breath;
     power=front?(left?1:.68*reply):.28*finale;
    }
    break;
   case 18: // Downstage banks rake the rear wall and close in canon.
    power=front?.42*(1-arch):1;
    aim=-side*(.4+.5*breath);lift=front?.66:.35+.24*slow;
    roll=-side*(.6+.58*bend);spread=.38+.22*breath;
    teeth=front?0:comb;
    break;
   case 19: // Fast chase with a long release.
    power=.24+.76*fade(-.72,.35,sine(echo*.7854+(front?0:Math.PI)));
    lift=(front?.43:.23)+.19*breath+.1*sweepBeat;
    aim=-side*(.3+.48*slow);roll=side*.62*breath;
    spread=.44+.26*bend;teeth=front?5:9;
    break;
   case 20: // A corridor opens one side at a time.
    aim=side*(.13+.46*slow);lift=.44+.24*sweepBeat;
    spread=.32+.21*breath;teeth=left?6:9;
    roll=side*(.37+.6*bend);
    power=front?1-.65*arch:.88*arch;
    if(!front){
     aim=-side*(.28+.15*slow);lift=.29+.08*breath;
     roll=t*.15*side;spread=.20+.15*arch+.12*breath;teeth=-1;
    }
    break;
   case 21: // Alternating sheets fold almost edge-on.
    power=front?(left?.98:.21+.79*fade(-.26,.28,slow)):.44*arch;
    lift=.41+.23*slow;roll=sign*(.52*breath+.78*bend);
    spread=.71+.32*slow;aim=-side*(.43+.18*breath);
    break;
   case 22: // A high vault opens along its ridge; two thin ribs answer below.
    power=front?.9:.58*arch;
    roll=side*(front?-.71-.35*slow:.83+.31*bend);
    lift=front?.6+.19*slow:.29+.07*breath;
    aim=-side*(front?.43:.23);spread=front?.86:.62;teeth=front?0:3;
    break;
   case 23: // One rotating ellipse with a second, offset orbit.
    power=front?0:left?1:.84*reply;
    aim=-side*(.29+.19*bend);lift=.3+.122*sine(t*.39+side);
    spread=(left?.21:.34)+.078*slow;roll=t*.22*side;teeth=-1;
    break;
   case 24: // Two opposing combs slide through the same vanishing point.
    power=front?.93:.56*answer;
    aim=-side*(.47+.07*sweepBeat);lift=front?.18+.22*slow:.36;
    roll=side*(1.52+.41*bend);spread=.51+.18*breath;teeth=left?4:7;
    break;
   case 25: // A four-corner chase, with a soft overlap on each transfer.
    power=fade(-.28,.75,sine(t*.39+i*Math.PI*.5));
    lift=.29+.23*sine(t*.39+i*1.57);aim=-side*(.41+.16*slow);
    roll=.24*t+side*.74;spread=.39+.24*breath;teeth=left?0:3;
    break;
   case 26: // Suspended parallel sheets form a staircase in the fog.
    power=front?.75:.52*reply;roll=.09*slow;
    aim=-side*(front?.31:.21);
    lift=(front?.24:.38)+side*.095+.115*bend+.045*sweepBeat;
    spread=front?.84:.42;
    break;
   case 27: // A sharp pencil divides, then sweeps back to the first shaft.
    power=front?(left?1:arch):0;
    roll=side*t*.21;aim=-side*(.37+.32*slow);
    lift=.35+.31*sine(echo*.19635+1.57);
    spread=.043+.47*fade(-.58,.68,bend);teeth=2;
    break;
   case 28: // The two rear faces draw a folding kite on the wall.
    power=front?.31*finale:.94;aim=-side*.31;
    lift=front?.51:.34+side*.132*slow;roll=side*(.78+.48*bend);
    spread=.38+.16*breath;teeth=front?6:0;
    break;
   case 29: // A tunnel cut laterally by a single comb.
    power=front?(left?.74*reply:0):left?0:1;
    roll=front?.22*slow:t*.34;teeth=front?6:-1;
    aim=-side*(front?.44:.31);lift=front?.25+.23*bend:.37+.09*slow;
    spread=front?.69:.28+.12*breath;
    break;
  }
  // A short catch, a held direction and a slower release. Delay the
  // opposing bank and leave holes rather than moving all four in unison.
  const bar=(echo+16)%16;
  const catchUp=run*fade(7.49,7.90,bar)*(1-fade(8.28,10.12,bar));
  const urgency=clamp(.14+.78*strength+.28*trend+.17*glint);
  const flickAngle=catchUp*urgency*(front?1:-.64);
  roll+=side*.78*flickAngle;
  aim-=side*.53*flickAngle;
  lift+=.19*flickAngle;
  power*=1-(left?.16:.74)*catchUp;
  spread=Math.max(.036,spread*scale*(1+impulse-.14*snap-.37*catchUp));
  lift+=.024*wave+.04*room.aim+.06*pitch+shiftY;
  roll+=angle+.054*sweep+.056*room.aim;
  aim+=shiftX+.052*sweep+.11*snap*side;
  // Retain the formation's own articulation under the desk faders.
  // Even a previously idle head has a complete, continuously aimed path.
  const mixed=dj.faders[i]*(.34+.82*power+.45*(1-fade(.11,.32,dj.fast))*(1-power));
  power+=(mixed-power)*dj.mix;
  if(!front&&!reduced)power*=.91+.09*sweepBeat;
  const gel=colors[Number(!left)];
  const blend=left?.13*answer:.37*finale;
  const next=gels[(cue.palette+2)%5][Number(left)];
  const at=i*12;
  planes[at]=x;planes[at+1]=y;planes[at+2]=z;
  planes[at+3]=power*(.82+.22*strength+.19*kick)*Math.min(1.62,.86/Math.sqrt(spread));
  planes[at+4]=aim;planes[at+5]=lift;planes[at+6]=roll;planes[at+7]=spread;
  for(let j=0;j<3;j++)planes[at+8+j]=gel[j]+(next[j]-gel[j])*blend;
  planes[at+11]=teeth;
  if(cue.encounter&&front&&left)cameraPass(planes,at,beat-cue.length*.58,cue.count);
 }
}
// A formation change steers each physical scanner. Stagger the banks
// slightly so one leads while the other finishes its previous gesture.
function steerBank(cue,beat,phase,gel){
 const old=show.outgoing;
 const from=surface.previousPlanes??=new Float32Array(48);
 const steering=old?.scene>=13&&cue===show;
 if(steering)bank(old,old.length+beat,1,from);
 bank(cue,beat,phase,planes);
 if(steering){
  const t=transitionTime/overlap;
  const wash=gels[old.palette][0],k=fade(0,1,t);
  gl.uniform3f(surface.wash,...gel.map((c,i)=>wash[i]+(c-wash[i])*k));
  for(let i=0;i<4;i++){
   const at=12*i,delay=reduced?0:.055*i;
   const fraction=fade(delay,.835+delay,t);
   for(let j=3;j<12;j++){
    const id=at+j;
    // Cone and sheet use different scan paths. Switch topology on the
    // unlit bank while the other sources stay live.
    if(j===11&&(from[id]<0)!==(planes[id]<0)){
     if(fraction<.5)planes[id]=from[id];
     planes[at+3]*=fade(.0,.38,Math.abs(fraction-.5));
     continue;
    }
    const delta=planes[id]-from[id];
    const change=j===6?Math.atan2(Math.sin(delta),Math.cos(delta)):delta;
    planes[id]=from[id]+change*fraction;
   }
  }
 }
 aimHeads();
 gl.uniform4f(surface.motor,planes[4],planes[5],planes[6],planes[7]);
}
// Vector artwork and notation use the same optical path as the scanner.
// Letter coordinates run from (0,0) to (8,10); the pen lifts between paths.
const alphabet=s.alphabet??={
 P:['000A7A89867505'], U:['0A0211206071828A'], T:['0A8A','4A40'],
 S:['8A1A0906157584817000'], M:['000A458A80'], A:['004A80','2464'],
 Á:['004A80','2464','4B6D'],É:['8A0A0080','0565','4B6D'],Ó:['1002091A7A89817010','4B6D'],
 I:['1A7A','4A40','1070'], L:['0A0080'], Z:['0A8A0080'],
 O:['1002091A7A89817010'], C:['8A1A09011080'], V:['0A408A'],
 E:['8A0A0080','0565'], F:['000A8A','0565'], D:['000A6A88826000'],
 J:['2A7A711002'], G:['8A1A09011070818545'], R:['000A7A89867505','4580'],
 B:['000A7A89867505','7584817000'], Q:['1001091A7A89817010','4380'],
 Y:['0A458A','4540'], N:['000A808A'], H:['000A','808A','0585'],
 W:['0A1047808A'], X:['0A80','008A'], K:['000A','8A0580'], ' ':[],
 0:['1001091A7A89817010'],1:['284A40','1070'],2:['091A7A8987050080'],
 4:['6A0484','6A60'],6:['7A2A0802107081847505'],8:['100114157584817010','1506091A7A898675'],
 3:['0A7A89867535','7584817000'],5:['8A0A067684817000'],9:['008284897A1A09061585'],
 '=':['0787','0383'],'+':['0585','4941'],'−':['0585'],'/':['008A'],
 '(' :['6A371360'],')':['2A675320'],'·':['4446'],
 'Σ':['8A0A450080'],'π':['0787','2720','676180'],'λ':['1A3980','4600'],
 'θ':['1002091A7A89817010','0585'],'Δ':['004A8000'],f:['30496A8A','1777'],k:['101A','871580'],
 n:['1017','1547778680'],t:['4A4170','1777'],x:['0780','0087'],
 i:['4047','494A'],e:['04848717011080'],s:['8717061473817000'],
 '!':['4A43','4041'],'.':['4041'],v:['074087'],'ω':['070110304250708187','4542'],c:['8717011080'],m:['0017','175750','578780']
};
// Build correspondence once per handoff. Keep each pen lift separate:
// split the longest strokes until both drawings have the same number of
// runs, and pair nearby ends in the direction that travels least.
function planMorph(from,to){
 const count=Math.max(from.length,to.length);
 function runs(paths){
  const parts=paths.map(({points},id)=>{
   const arc=[0];
   for(let j=2;j<points.length;j+=2)
    arc.push(arc.at(-1)+Math.hypot(points[j]-points[j-2],points[j+1]-points[j-1]));
   return {id,arc,length:arc.at(-1),cuts:1};
  });
  for(let n=paths.length;n<count;n++){
   const longest=parts.reduce((a,b)=>a.length/a.cuts>b.length/b.cuts?a:b);
   longest.cuts++;
  }
  const out=[];
  for(const {id,arc,length,cuts} of parts){
   const points=paths[id].points;
   for(let k=0;k<cuts;k++){
    const knots=[0];
    for(let j=1;j<arc.length-1;j++){
     const u=arc[j]*cuts/(length||1)-k;
     if(u>0&&u<1)knots.push(u);
    }
    knots.push(1);
    // Save fractional vertex indices, not coordinates. Both drawings
    // continue animating under the same correspondence until the seam.
    function index(u){
     const d=(k+u)*length/cuts;
     let lo=0,hi=arc.length-1;
     while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(arc[mid]<d)lo=mid;else hi=mid;
     }
     return lo+clamp((d-arc[lo])/(arc[hi]-arc[lo]||1));
    }
    const sample=u=>[coord(points,index(u),0),coord(points,index(u),1)];
    out.push({id,knots,index,start:sample(0),mid:sample(.5),end:sample(1)});
   }
  }
  return out;
 }
 function distance(a,b){return (a[0]-b[0])**2+(a[1]-b[1])**2;}
 const a=runs(from),b=runs(to),chosen=[];
 const costs=a.map((u,row)=>b.map((v,col)=>{
  const direct=distance(u.start,v.start)+distance(u.end,v.end);
  const reverse=distance(u.start,v.end)+distance(u.end,v.start);
  return {u,v,row,col,flip:reverse<direct,cost:Math.min(direct,reverse)+distance(u.mid,v.mid)};
 }));
 for(const match of costs.flat().sort((a,b)=>a.cost-b.cost)){
  const {u,v}=match;
  if(u.used||v.used)continue;
  u.used=v.used=true;chosen.push(match);
 }
 // Greedy nearest ends can leave the final long stroke crossing the whole
 // image. Trade destinations when it shortens the two paths together.
 for(let pass=0;pass<3;pass++){
  let changed=false;
  for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
   const m=chosen[i],n=chosen[j];
   const x=costs[m.row][n.col],y=costs[n.row][m.col];
   if(x.cost+y.cost>=m.cost+n.cost)continue;
   chosen[i]=x;chosen[j]=y;changed=true;
  }
  if(!changed)break;
 }
 const pairs=[];
 for(const {u,v,flip} of chosen){
  const knots=[...u.knots,...v.knots.map(t=>flip?1-t:t)].sort((a,b)=>a-b);
  const indices=[];
  for(let i=0;i<knots.length;i++){
   const k=knots[i];
   if(i&&k-knots[i-1]<1e-6)continue;
   indices.push(u.index(k),v.index(flip?1-k:k));
  }
  pairs.push({from:u.id,to:v.id,indices});
 }
 return pairs.sort((a,b)=>a.from-b.from);
}
function coord(points,index,axis){
 const i=Math.min(Math.floor(index),points.length/2-2),j=2*i+axis;
 return points[j]+(points[j+2]-points[j])*(index-i);
}
function morphDrawing(a,b,k){
 const key=[show.scene,show.variant,width,height].join('/');
 if(show.morph?.key!==key)show.morph={key,pairs:planMorph(a.paths,b.paths)};
 const mix=(x,y)=>x+(y-x)*k;
 const paths=show.morph.pairs.map(pair=>{
  const u=a.paths[pair.from],v=b.paths[pair.to],pts=pair.indices;
  const points=new Array(pts.length);
  for(let i=0;i<pts.length;i+=2){
   for(let j=0;j<2;j++)points[i+j]=mix(coord(u.points,pts[i],j),coord(v.points,pts[i+1],j));
  }
  return {points,hue:mix(u.hue,v.hue),width:mix(u.width,v.width),air:mix(u.air,v.air)};
 });
 return {paths,first:a.first.map((x,j)=>mix(x,b.first[j])),second:a.second.map((x,j)=>mix(x,b.second[j]))};
}
function strokes(scene,variant,phase){
 const paths=[],aspect=width/height;
 const art=Math.min(1,aspect*1.14),fit=Math.min(1.34,aspect*.84);
 const pen=(points,hue=0,width=.006,air=.043)=>paths.push({points,hue,width,air});
 const tau=Math.PI*2,sin=Math.sin,cos=Math.cos;
 const t=room.pulse*(reduced?.16:1),pulse=kick*.05;
 const curve=(n,fn,hue=0,width=.005,air=.026)=>{
  const pts=[];
  for(let j=0;j<=n;j++)pts.push(...fn(j/n));
  pen(pts,hue,width,air);
 };
 let first=[.018,.69,1],second=[1,.043,.49],eye=0,flare=0;
 if(scene===10){
  first=[1,.026,.054];second=[1,.49,.038];
  const z=art*(.93+pulse),jaw=.04*run*(.5+.5*sin(t*2))+.06*kick;
  eye=.225*z;
  flare=run*fade(.48,.61,phase)*(1-fade(.78,.95,phase));
  const half=(points,hue=0,w=.006)=>pen(points.map(v=>v*z),hue,w,.031);
  half([0,.43,.21,.48,.39,.62,.53,.85,.57,.62,.54,.41,.45,.27,.54,.14,.47,-.1,.52,-.22,.35,-.33,.21,-.53,0,-.64]);
  half([.22,.47,.36,.38,.45,.27,.38,.49,.53,.85],.46);
  half([0,.3,.12,.38,.23,.32,.4,.21,.49,.24],.12);
  half([.025,.11,.12,.22,.37,.17,.47,.21,.36,.04,.19,-.025,.09,.016,.025,.11],.25);
  half([.095,.092,.225,.14,.38,.15,.29,.037,.18,.019,.095,.092],1,.007);
  half([.225,.128,.225,.044],.05,.009);
  half([.045,.02,.124,-.136,.033,-.111],.52);
  half([.46,-.055,.31,-.135,.34,-.24,.42,-.16],.21);
  half([0,-.24,.17,-.21,.32,-.15,.23,-.35-jaw,.1,-.43-jaw,0,-.45-jaw],.4);
  half([0,-.24,.067,-.40-jaw,.12,-.22,.17,-.38-jaw,.235,-.185,.246,-.302],.84,.0045);
  half([0,-.54,.108,-.517,.19,-.45],.1);
 }else if(scene===11){
  const playlist=[0,23,8,20,5,14,28,9,4,27,12,21,1,10,26,17,
                  6,24,11,29,7,16,22,18,2,25,13,30,3,15,31,19];
  const mode=playlist[variant%playlist.length];
  const flap=.84+.15*sin(t*2.25)+pulse;
  const y=.075+run*.045*sin(t*.89);
  if(mode===0){
   // Project hinged wings around a vertical thorax, with a small phase lag
   // on the lower pair. The vein endpoints follow the membrane.
   for(const side of [-1,1]){
    const wing=(u,v)=>{
     const angle=(1-flap)*2.63+.17*sin(t*2.25-v*2);
     const z=u*sin(angle),perspective=1/(1+.32*z);
     return [side*u*cos(angle)*art*perspective,y+v*art*perspective];
    };
    const edge=(k,lower)=>{
     const a=Math.PI*k,b=sin(a),rim=1+.032*sin(11*a);
     const u=.024+b*(lower?.59:.81)*rim;
     const v=lower?-.045-.27*b+.23*sin(2*a):.03+.39*b-.31*sin(2*a);
     return wing(u,v);
    };
    for(const lower of [false,true]){
     curve(65,k=>edge(k,lower),lower?.76:.05,.007);
     for(let j=0;j<4;j++){
      const [a,b]=edge(.19+.195*j,lower);
      const [x0,y0]=wing(.02,lower?-.07:.01);
      curve(14,k=>[x0+(a-x0)*k,y0+(b-y0)*k+art*.052*sin(k*Math.PI)*(lower?1:-1)],.24+j*.15,.0039,.008);
     }
     curve(48,k=>{
      const [x0,y0]=edge(k,lower);
      return [x0*.78,y+(y0-y)*.78];
     },lower?.16:.9,.004,.01);
     curve(28,k=>wing((lower?.49:.64)+.052*cos(tau*k),
      (lower?-.355:.433)+.061*sin(tau*k)),lower?.96:.14,.0048,.012);
    }
    curve(18,k=>[side*art*(.016+.14*k*k),y+art*(.12+.21*k+.04*sin(4*k))],.38);
    curve(24,k=>[side*.028*art*sin(k*Math.PI),y+art*(.14-.44*k)],.18,.007);
   }
  }else if(mode===1){
   // Two XY oscillators, with a slowly precessing phase between them.
   first=[.12,1,.4];second=[.38,.15,1];
   for(let j=0;j<2;j++)curve(320,k=>{
    const u=k*tau,shift=.57*sin(t*.42)+j*.19;
    return [fit*.77*sin(3*u+shift),.13+art*.55*sin(4*u+.13*j)];
   },j,.005,.016);
  }else if(mode===2){
   first=[1,.09,.22];second=[1,.54,.04];
   for(let j=0;j<3;j++)curve(125,k=>{
    const a=k*tau,r=art*(.043+.003*sin(t*2)-j*.006+kick*.003);
    return [16*r*sin(a)**3,.18+r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))];
   },j*.46,.006,.025);
  }else if(mode===3){
   // A rolling circle with a pen offset traces a closed hypotrochoid.
   for(let j=0;j<2;j++)curve(432,k=>{
    const a=3*tau*k,b=8*a/3+t*.23+j*.42;
    const r=art*(.265+.045*sin(t*.51)+pulse);
    return [art*.49*cos(a)+r*cos(b),.08+art*.49*sin(a)-r*sin(b)];
   },j,.005,.015);
  }else if(mode===4){
   // A pulsing bell pushes water into eight trailing filaments. Delay the
   // contraction down each filament so the roots stay fixed to the rim.
   first=[.04,.94,1];second=[.79,.06,1];
   const beat=t*1.47,swim=sin(beat);
   const cx=.16*art*sin(t*.38),cy=.29+.085*swim*art;
   const w=art*(.52+.065*swim+pulse),h=art*(.45-.062*swim);
   const rim=u=>[cx+w*u,cy-art*(.056*cos(4*Math.PI*u)+.044*(1-u*u))];
   curve(90,k=>[cx-w*cos(k*Math.PI),cy+h*sin(k*Math.PI)-art*.056],.03,.008);
   curve(100,k=>rim(k*2-1),.62,.006);
   for(let j=0;j<8;j++){
    const u=(j-3.5)/4,[x0,y0]=rim(u);
    curve(24,k=>[cx+w*u*sin(k*Math.PI*.62)/sin(Math.PI*.62),
     y0+(cy+h-art*.056-y0)*cos(k*Math.PI*.5)],.14+.5*Math.abs(u),.004,.012);
    const len=art*(.68+.17*cos(j*2.74)-.094*Math.abs(u));
    curve(55,k=>{
     const wave=beat-5.3*k;
     const sway=.145*sin(wave+j*.7)+.066*sin(2*wave+j*.41);
     return [x0+art*k*(sway-.14*u-.14*cos(t*.38)),y0-k*len*(.96+.055*sin(wave))];
    },.38+.59*j/7,.005,.017);
   }
  }else if(mode===5){
   // Rotate a tesseract in two independent planes, then project 4D to
   // 3D and 3D to the screen. Each edge changes exactly one coordinate.
   first=[.18,1,.54];second=[.34,.22,1];
   const a=t*.29,b=t*.43,c=t*.19,points=[];
   for(let j=0;j<16;j++){
    const x=j&1?1:-1,y=j&2?1:-1,z=j&4?1:-1,w=j&8?1:-1;
    const u=x*cos(a)-w*sin(a),v=y*cos(b)-z*sin(b);
    const depth=y*sin(b)+z*cos(b),fourth=x*sin(a)+w*cos(a);
    const scale=art*(.36+pulse)/(1.19-.2*fourth-.16*depth);
    points.push([(u*cos(c)-v*sin(c))*scale,.09+(u*sin(c)+v*cos(c))*scale]);
   }
   for(const bit of [1,2,4,8])for(let j=0;j<16;j++)if(!(j&bit)){
    pen([...points[j],...points[j|bit]],bit===8?.47:(j&8?1:0),bit===8?.004:.006,.022);
   }
  }else if(mode===6){
   // An iris tracks the music. Clip the entire moving pupil to the lids.
   first=[1,.18,.018];second=[.98,.016,.46];
   const blink=run*fade(0,.044,Math.abs(phase-.61));
   const opening=.012+.447*(reduced?1:blink);
   const width=Math.min(fit*.88,1.03),height=art*opening;
   const iris=art*(.335+.032*sin(t*.8)+pulse),cx=.26*width*sin(t*.72);
   const eyeY=.095;
   const lid=x=>height*(1-(x/width)**2);
   for(const side of [-1,1]){
    curve(72,k=>{
     const x=(2*k-1)*width;
     return [x,eyeY+side*lid(x)];
    },.86,.008);
   }
   const polar=(a,r)=>{
    const x=cx+r*cos(a),limit=lid(x);
    return [x,eyeY+clamp(r*sin(a),-limit,limit)];
   };
   const pupil=iris*(.38-.14*kick);
   curve(96,k=>polar(tau*k,iris),.18,.006);
   curve(72,k=>polar(tau*k,pupil),.07,.007);
   for(let i=0;i<32;i++){
    const a=i*tau/32+t*.32,r=iris*(.69+.24*room.strip[i%16]+.11*sin(7*a));
    pen([...polar(a,pupil),...polar(a+.15,r)],.28+.22*cos(3*a),.0035,.009);
   }
  }else if(mode===7){
   // Trefoil in perspective, with a pair of threads winding around it.
   first=[.045,.55,1];second=[1,.24,.045];
   const tilt=.91*sin(t*.41),spin=t*.33;
   for(const side of [-1,1])curve(420,k=>{
    const a=tau*k,b=3*a+t*.24;
    const r=.48+.216*cos(b)+side*.036*cos(12*a+t);
    const x=r*sin(2*a),y=r*cos(2*a),z=.27*sin(b)+side*.036*sin(12*a+t);
    const v=y*cos(tilt)-z*sin(tilt),depth=y*sin(tilt)+z*cos(tilt);
    const zoom=art*(.98+pulse)/(1-.29*depth);
    return [(x*cos(spin)-v*sin(spin))*zoom,.085+(x*sin(spin)+v*cos(spin))*zoom];
   },side>0?1:0,.006,.022);
  }else if(mode===8){
   // The ray's leading edge moves first; the trailing membrane follows.
   first=[.018,.84,1];second=[.54,.07,1];
   const swim=t*1.76, bob=.04*sin(swim);
   const wing=(s,u,v)=>{
    const fold=sin(swim-v*3.2)*u*u;
    return [s*art*u*(1-.12*fold*fold),.09+art*(bob+v+.19*fold)];
   };
   const edge=k=>{
    const a=Math.PI*k,r=sin(a);
    return [.79*r**1.25,.23*cos(a)-.13+.31*r+.045*sin(2*a)];
   };
   for(const s of [-1,1]){
    curve(56,k=>wing(s,...edge(k)),.15,.007);
    for(let j=0;j<4;j++){
     const [u,v]=edge(.31+.118*j);
     curve(19,k=>wing(s,.044+(u-.044)*k,.105+(v-.105)*k-.105*sin(Math.PI*k)),.42+.13*j,.0037,.011);
    }
    curve(32,k=>wing(s,.036+.125*sin(Math.PI*k),.12-.255*k),.23,.0045,.014);
    curve(16,k=>wing(s,.07+.017*cos(tau*k),.086+.011*sin(tau*k)),1,.005);
   }
   curve(55,k=>[art*(.115*k*sin(swim-6*k)+.038*k*k),.09+art*(bob-.35-.254*k)],.68,.0048,.013);
   curve(24,k=>[art*.044*cos(Math.PI*k),.09+art*(bob+.10+.033*sin(Math.PI*k))],.53,.004);
  }else if(mode===9){
   // A still head holds position while wrist and primary feathers oscillate.
   first=[.025,1,.56];second=[1,.025,.56];
   const beat=t*5.2,y=.09+art*.034*sin(t*.83),x=.041*sin(t*.71);
   const p=(u,v)=>[art*(x+u),y+art*v];
   const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>p(u,v)),h,w,.021);
   wire([[-.67,-.12],[-.39,-.035],[-.31,.038],[-.115,.12],[.026,.267],[.141,.305],[.259,.238],[.72,.295],[.275,.209],[.231,.099],[.124,.005],[-.013,-.124],[-.211,-.183],[-.464,-.252],[-.39,-.143],[-.67,-.12]],.15,.007);
   wire([[-.464,-.252],[-.325,-.146],[-.38,-.087],[-.209,-.097],[-.013,-.124]],.45,.0048);
   curve(20,k=>p(.155+.018*cos(tau*k),.238+.016*sin(tau*k)),1,.0053);
   curve(24,k=>p(.21-.21*k,.143-.22*k+.053*sin(Math.PI*k)),.95,.006);
   const feather=(u,v,s)=>{
    const a=s*.61+.62*sin(beat-u*1.1+s*.5);
    return p(-.112-u*cos(a)+v*sin(a),.052+u*sin(a)+v*cos(a));
   };
   for(const s of [-1,1]){
    const rim=[[0,0],[.21,.13],[.43,.234],[.519,.203],[.54,.125],[.438,.133],[.492,.071],[.378,.084],[.402,.025],[.296,.048],[.30,-.009],[.194,.025],[.052,-.035],[0,0]];
    pen(rim.flatMap(([u,v])=>feather(u,v,s)),s===1?.26:.61,s===1?.006:.0043,.019);
    for(const [u,v] of rim.slice(4,10)){
     curve(12,k=>feather(u*k,v*k+.046*sin(Math.PI*k),s),.34+.48*u,.0031,.009);
    }
   }
  }else if(mode===10){
   // Dorsoventral fluke motion travels down the whale's spine.
   first=[.045,.53,1];second=[.13,1,.83];
   const beat=t*1.43;
   const p=(u,v)=>[art*u,.09+art*(v+.074*sin(beat-2.7*u)*(1+.86*u))];
   const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>p(u,v)),h,w,.025);
   const back=k=>p(-.69+1.245*k,.08+.254*sin(Math.PI*k)**.85-.139*k);
   const belly=k=>p(-.69+1.245*k,.08-.305*sin(Math.PI*k)**.74-.18*k);
   curve(64,back,.12,.0075);
   curve(64,belly,.34,.0075);
   wire([[.555,-.059],[.632,-.032],[.695,.063],[.76,.251],[.716,.084],[.722,.028],[.809,-.016],[.793,-.085],[.70,-.153],[.555,-.10]],.1,.007);
   wire([[.225,.151],[.281,.203],[.315,.2],[.297,.138]],.48,.0055);
   curve(40,k=>p(-.137+.371*k,.006-.416*sin(Math.PI*k)**1.1-.118*k+.074*sin(beat-.6)*sin(Math.PI*k)),.95,.0065);
   for(let j=0;j<4;j++)curve(27,k=>p(-.661+.571*k,.041-.04*j-(.134+.012*j)*sin(Math.PI*k*.8)-.055*k),.53+.1*j,.0034,.01);
   curve(21,k=>p(-.45+.017*cos(tau*k),.081+.014*sin(tau*k)),.98,.0053);
   for(let j=-1;j<=1;j++)curve(22,k=>p(-.321+k*(j*.117+.042*sin(t*1.8)),.31+.265*k-.097*k*k+.025*sin(beat+j)*k),.71+.07*j,.0036,.011);
  }else if(mode===11){
   // Four transparent wings hinge from two thorax joints.
   first=[.14,1,.65];second=[.36,.22,1];
   const beat=t*3.76,bob=.038*sin(t*.99),lean=.12*sin(t*.77);
   const body=(u,v)=>[art*(u+v*lean),.09+art*(v+bob)];
   for(const side of [-1,1])for(const rear of [-1,1]){
    const w=(u,v)=>{
     const f=.77+.22*cos(beat+.68*rear);
     return body(side*u*f,v+.12*u*sin(beat+.48*side-.56*rear));
    };
    const rim=k=>{
     const a=Math.PI*k,s=sin(a);
     return w(.8*s**1.15,.127+.03*rear+rear*.27*s+.074*sin(2*a));
    };
    curve(54,rim,rear===1?.14:.51,.006);
    for(let j=0;j<2;j++){
     const [u,v]=rim(.28+j*.27),[x0,y0]=w(0,.127+.03*rear);
     curve(14,k=>[x0+(u-x0)*k,y0+(v-y0)*k+rear*art*.062*sin(Math.PI*k)],.25+j*.126,.0035,.009);
    }
   }
   curve(36,k=>body(.068*cos(tau*k),.15+.139*sin(tau*k)),.18,.0064);
   for(const s of [-1,1]){
    curve(44,k=>body(s*(.033-.022*k)+.044*k*k*sin(beat*.36),.11-.627*k),.43,.0053);
    curve(20,k=>body(s*(.044+.038*cos(tau*k)),.307+.038*sin(tau*k)),.94,.006);
   }
   for(let j=0;j<6;j++){
    const k=(j+1)/7,u=.044*k*k*sin(beat*.36),v=.11-.627*k,d=.033-.022*k;
    pen([...body(u-d,v),...body(u+d,v+.008)],.74,.0036,.011);
   }
  }else if(mode===12){
   // Overlapping lotus petals unfold from the same crown.
   first=[1,.035,.44];second=[1,.49,.048];
   const bloom=.88+.09*sin(t*.71)+pulse,drift=.048*sin(t*.83);
   const p=(u,v)=>[art*(u+v*drift),.09+art*v];
   for(const [tipX,tipY,width,h] of [[-.75,.13,.126,.59],[.75,.13,.126,.59],[-.57,.36,.14,.39],[.57,.36,.14,.39],[-.34,.53,.135,.22],[.34,.53,.135,.22],[0,.6,.164,.13]]){
    const petal=(k,s)=>{
     const v=sin(Math.PI*k*.5),d=sin(Math.PI*k)**.85*width*s;
     return p(.17*tipX+tipX*.83*v*bloom+d, -.22+(tipY+.22)*v-d*tipX*.39);
    };
    curve(52,k=>petal(1-Math.abs(2*k-1),k<.5?1:-1),h,.0062);
    curve(21,k=>petal(.73*k,0),.61+h*.32,.0037,.01);
   }
   curve(33,k=>p(.13*cos(tau*k),-.215+.047*sin(tau*k)),.97,.0051);
   for(let j=-2;j<=2;j++)curve(11,k=>p(j*.027+j*.008*k,-.205+.073*k-.006*Math.abs(j)),.93,.0033,.009);
   for(let j=0;j<3;j++)curve(60,k=>{
    const a=tau*k;
    return p((.31+j*.19)*cos(a),-.31-j*.081+(.045+j*.007)*sin(a)+.018*cos(3*a-t*1.24-j));
   },.73+j*.1,.0045,.012);
  }else if(mode===13){
   // A crane reaches with the neck while wing feathers spread on the upstroke.
   first=[.14,.81,1];second=[1,.18,.065];
   const beat=t*2.46,bob=.033*sin(beat),reach=.038*sin(beat-.4);
   const p=(u,v)=>[art*u,.09+art*(v+bob)];
   const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>p(u,v)),h,w,.018);
   wire([[-.427,-.087],[-.274,-.036],[-.128,.035],[.057,.08],[.22,.211],[.367+reach,.302],[.479+reach,.307],[.536+reach,.262],[.767+reach,.218],[.514+reach,.227],[.465+reach,.202],[.39+reach,.226],[.254,.124],[.153,-.025],[.004,-.117],[-.197,-.157],[-.427,-.087]],.18,.0074);
   curve(20,k=>p(.491+reach+.013*cos(tau*k),.273+.012*sin(tau*k)),1,.0055);
   curve(18,k=>p(.367+reach+.089*k,.303+.016*sin(Math.PI*k)),.96,.0079);
   for(const s of [-1,1]){
    const fold=(u,v)=>p(-.10-u*.4+v*.18,.004+v*(.54+.22*sin(beat+s*.58))+s*u*(.47+.13*cos(beat)));
    const edge=[[0,0],[.25,.18],[.52,.325],[.75,.267],[.65,.208],[.73,.174],[.59,.14],[.65,.108],[.53,.076],[.57,.045],[.41,.019],[.45,-.014],[.30,-.026],[.12,-.059],[0,0]];
    pen(edge.flatMap(([u,v])=>fold(u,v)),s===1?.08:.53,s===1?.0061:.0044,.019);
    for(const [u,v] of edge.slice(4,12))curve(12,k=>fold(u*k,v*k+.039*sin(Math.PI*k)),.34+.41*u,.0035,.009);
    const step=.033*sin(beat+s);
    wire([[-.174,-.113],[-.296,-.248+step],[-.65,-.363+step],[-.777,-.357+step]],.76,.0046);
   }
  }else if(mode===14){
   // The alert fox turns slightly, with ears articulating independently.
   first=[1,.14,.027];second=[1,.72,.13];
   const look=.058*sin(t*.84),nod=.044*sin(t*1.22);
   const mask=(s,u,v)=>[art*(s*u*(1+s*look*1.7)+look*(.55+v)),.09+art*(v+nod)];
   for(const s of [-1,1]){
    const ear=.051*sin(t*1.31+s*1.49);
    const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>mask(s,u,v)),h,w,.019);
    wire([[0,.278],[.128,.324],[.234,.317],[.353+ear,.593],[.515+ear,.357],[.475,.14],[.647,-.017],[.556,-.062],[.703,-.172],[.477,-.146],[.395,-.252],[.229,-.285],[.11,-.397],[0,-.442]],.12,.0076);
    wire([[.268,.313],[.361+ear,.52],[.448+ear,.354],[.413,.184],[.268,.313]],.56,.0051);
    wire([[.532,-.029],[.358,-.125],[.144,-.238],[.045,-.34],[.229,-.285],[.375,-.171],[.532,-.029]],.86,.0052);
    wire([[.097,.179],[.252,.182],[.426,.072],[.306,.033],[.175,.077],[.097,.179]],.35,.0047);
    wire([[.119,.121],[.24,.075],[.347,.082],[.306,.026],[.221,.021],[.119,.121]],.99,.0057);
    const blink=.04-.036*(.5+.5*sin(t*1.4+s*.1))**18;
    pen([...mask(s,.23,.074+blink*.5),...mask(s,.23,.074-blink)],.14,.0066,.009);
    wire([[0,-.323],[.079,-.309],[.098,-.347],[0,-.39],[0,-.43]],.62,.0062);
   }
  }else if(mode===15){
   // Chamber walls follow the logarithmic nautilus spiral.
   first=[1,.35,.044];second=[.48,.125,1];
   const rotation=-.81+.17*sin(t*.57),breathe=1+.033*sin(t*1.14)+pulse*.4;
   const shell=(a,r)=>{
    const v=a+rotation;
    return [art*(.08+r*cos(v)*breathe),.09+art*(.015+r*sin(v)*breathe)];
   };
   const radius=a=>.034*Math.exp(a*.235);
   const span=12.55;
   curve(160,k=>shell(k*span,radius(k*span)),.22,.008);
   curve(96,k=>{
    const a=span+(tau-.26)*k;
    return shell(a,radius(span)*(.99-.62*k+.039*sin(Math.PI*k)));
   },.69,.0073);
   for(let j=0;j<13;j++){
    const a=5.64+.51*j;
    curve(22,k=>{
     const angle=a+.49*sin(Math.PI*k)-.115*k;
     const r=radius(a)*(.24+.76*k);
     return shell(angle,r);
    },.32+.59*j/12,.004,.012);
   }
   for(let j=0;j<6;j++)curve(29,k=>{
    const a=span-.135-j*.065-.71*k+.16*sin(t*1.96-j*.21-6*k)*k;
    return shell(a,radius(span)*(.48+(j*.024+.17)*k));
   },.82+j*.029,.0041,.009);
   curve(20,k=>shell(span-.25+.034*cos(tau*k),radius(span)*(.47+.025*sin(tau*k))),.99,.006);
  }else if(mode===16){
   // The upright seahorse balances a curling tail and a fluttering dorsal fin.
   first=[1,.29,.048];second=[.048,.94,.67];
   const beat=t*1.66,bob=.04*sin(beat),lean=.09*sin(beat*.57);
   const p=(u,v)=>[art*(u+v*lean),.09+art*(v+bob)];
   const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>p(u,v)),h,w,.023);
   wire([[.087,.294],[.028,.41],[-.099,.458],[-.229,.422],[-.288,.34],[-.426,.293],[-.452,.225],[-.403,.195],[-.269,.235],[-.212,.188],[-.242,.106],[-.323,.016],[-.284,-.092],[-.176,-.156],[-.029,-.167],[.071,-.112],[.146,-.008],[.159,.127],[.087,.294]],.19,.0074);
   wire([[-.157,.442],[-.118,.528],[-.054,.472],[-.014,.527],[.026,.427],[.071,.463],[.084,.324]],.59,.0058);
   wire([[-.453,.225],[-.277,.269],[-.238,.305]],.74,.0042);
   curve(22,k=>p(-.169+.033*cos(tau*k),.351+.029*sin(tau*k)),.99,.0055);
   const tail=k=>{
    const a=.73+(5.68+.27*sin(beat))*k,r=.243*(1-k)**.91+.036;
    return [.15-r*cos(a),-.339+r*sin(a)];
   };
   for(const s of [-1,1])curve(56,k=>{
    const [u,v]=tail(k),d=s*(.042-.033*k);
    return p(u+d,v+d*sin(5.6*k));
   },s===1?.26:.57,.0057);
   for(let j=0;j<5;j++)curve(20,k=>p(-.259+.362*k,.09-.045*j-.038*sin(Math.PI*k)+.065*k),.56+j*.08,.0037,.009);
   const fin=(k,h)=>p(.145+k*.238,.056-.206*k+.068*h*sin(Math.PI*k)+.041*k*sin(t*5.8-k*8));
   for(const h of [-1,1])curve(28,k=>fin(k,h),.89,.0051);
   for(let j=0;j<4;j++)curve(17,k=>fin(.84*k,-.72+.48*j),.72+j*.065,.0032,.009);
  }else if(mode===17){
   // A chameleon's turret eye searches above a moving perch.
   first=[.25,1,.055];second=[.043,.78,1];
   const breath=.025*sin(t*1.55),scan=t*.91;
   const p=(u,v)=>[art*u,.09+art*(v+breath*(v+.27))];
   const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>p(u,v)),h,w,.024);
   wire([[-.539,.021],[-.455,.136],[-.356,.173],[-.254,.267],[-.108,.29],[.142,.226],[.284,.17],[.393,.221],[.473,.455],[.589,.332],[.605,.211],[.762,.072],[.688,-.003],[.514,-.037],[.349,.003],[.219,-.071],[.011,-.115],[-.209,-.09],[-.473,-.031],[-.539,.021]],.17,.0075);
   const tail=k=>{
    const a=-1.64-(6.8+.19*sin(t*1.39))*k,r=.211*(1-k)+.024;
    return p(-.525+r*cos(a),.25+r*sin(a));
   };
   curve(79,tail,.26,.0065);
   curve(37,k=>p(.51+.076*cos(tau*k),.19+.077*sin(tau*k)),.53,.0056);
   curve(25,k=>p(.51+.041*cos(scan)+.022*cos(tau*k),.19+.036*sin(scan)+.022*sin(tau*k)),.98,.0062);
   wire([[.418,.022],[.541,.033],[.681,.012],[.745,.063]],.67,.0049);
   for(const [u,knee,d] of [[-.218,-.123,-.39],[.26,.403,.24]]){
    const grip=.037*sin(scan+4*u);
    wire([[u,-.038],[knee,-.19],[d,-.302+grip],[d+.093,-.338],[d+.123,-.32]],.4,.0058);
    wire([[d,-.302+grip],[d-.065,-.345],[d-.028,-.367]],.79,.0045);
   }
   for(let j=0;j<5;j++)curve(23,k=>p(-.34+j*.132+.08*k,.103+.08*sin(Math.PI*k)-.139*k-.032*j),.4+j*.11,.0035,.009);
   curve(57,k=>p(-.79+1.56*k,-.344+.022*sin(tau*k)-.024*k),.73,.0049,.014);
  }else if(mode===18){
   // The owl banks toward the viewer, spreading its primary feathers.
   first=[.53,.31,1];second=[1,.62,.085];
   const beat=t*1.94,bank=.11*sin(t*.72),bob=.04*sin(beat);
   const p=(u,v)=>[art*(u*cos(bank)-v*sin(bank)),.09+art*(v*cos(bank)+u*sin(bank)+bob)];
   const wire=(pts,h,w)=>pen(pts.flatMap(([u,v])=>p(u,v)),h,w,.022);
   for(const s of [-1,1]){
    const wing=(u,v)=>p(s*u,v+(.18*sin(beat-.44*u)+s*.04)*u);
    const edge=[[.163,.131],[.305,.217],[.476,.271],[.729,.219],[.766,.172],[.617,.115],[.784,.046],[.603,.047],[.721,-.074],[.543,-.011],[.606,-.165],[.453,-.066],[.453,-.231],[.347,-.124],[.319,-.271],[.225,-.159],[.152,-.136]];
    pen(edge.flatMap(([u,v])=>wing(u,v)),.22,.0064,.019);
    for(const [u,v] of [edge[4],edge[7],edge[10],edge[13]])curve(11,k=>wing(.205+(u-.205)*k,.077+(v-.077)*k+.065*sin(Math.PI*k)),.42+.43*u,.0036,.009);
    curve(50,k=>{
     const a=tau*k;
     return p(s*(.104+.098*cos(a)),.279+.136*sin(a)-.029*cos(a));
    },.72,.0062);
    curve(23,k=>p(s*.103+.038*cos(tau*k),.263+.039*sin(tau*k)),.94,.0068);
    curve(26,k=>p(s*(.175+.041*sin(Math.PI*k)),.244-.542*k),.29,.0059);
    for(let j=0;j<2;j++)wire([[s*(.048+j*.05),-.276],[s*(.062+j*.052),-.344],[s*(.044+j*.051),-.39]],.82,.0043);
   }
   wire([[-.21,.261],[-.203,.46],[-.104,.411],[0,.445],[.104,.411],[.203,.46],[.21,.261]],.15,.0065);
   wire([[0,.246],[.038,.179],[0,.112],[-.038,.179],[0,.246]],.9,.007);
   wire([[-.178,-.289],[-.196,-.425],[-.083,-.487],[0,-.468],[.083,-.487],[.196,-.425],[.178,-.289]],.52,.0064);
  }else if(mode===19){
   // Wind bends the rachis, then reaches leaflets higher on the frond.
   first=[.11,1,.22];second=[.065,.78,1];
   const wind=t*1.18;
   const stem=k=>[-.328+.73*k-.125*sin(Math.PI*k)+.123*k*k*sin(wind-2*k),-.57+1.045*k];
   const p=(u,v)=>[art*u,.09+art*v];
   curve(74,k=>p(...stem(k)),.16,.0068);
   for(const s of [-1,1]){
    for(let j=0;j<9;j++){
     const k=.14+j*.094,[u,v]=stem(k+s*.018);
     const len=(.54-.37*k)*sin(Math.PI*(k+.06))**.46;
     const rise=.292-.13*k+.069*sin(wind-k*3+s*.34);
     const leaf=(q,h)=>{
      const rib=sin(Math.PI*q),serration=1+.12*sin(11*Math.PI*q);
      return p(u+s*len*q,v+rise*q+.07*rib+h*.053*rib*serration*(1-.36*k));
     };
     curve(32,q=>leaf(1-Math.abs(1-2*q),q<.5?1:-1),.15+.077*j,.0048,.012);
    }
    curve(18,q=>{
     const [u,v]=stem(.924+.076*q);
     return p(u+s*.034*sin(Math.PI*q),v+.018*sin(Math.PI*q));
    },.83,.0048,.013);
   }
  }else if(mode===20){
   // Turntable with a spinning label and an articulated tonearm.
   first=[.05,.86,1];second=[1,.31,.08];
   const deck=(x,y)=>[art*x,.09+art*y];
   const disc=(a,r)=>deck(-.18+r*cos(a),r*.84*sin(a));
   curve(88,k=>disc(tau*k,.615),.08,.007);
   for(let j=0;j<5;j++)curve(76,k=>disc(tau*k,.565-.059*j),.24+j*.048,.0036,.011);
   curve(56,k=>disc(tau*k,.222),.81,.0055);
   curve(28,k=>disc(tau*k,.035),.94,.006);
   for(let j=0;j<3;j++){
    const a=t*1.5+j*tau/3;
    curve(14,k=>disc(a+.60*k,.273),.86,.005,.012);
    curve(14,k=>disc(a+.58+.42*k,.506),.28,.004,.012);
   }
   const a=1.17+.27*sin(t*.27),tip=disc(a,.44-.065*sin(t*.27));
   const pivot=[.65,.38],elbow=[.64,.15],head=deck(.09+tip[0]/art,.046+((tip[1]-.09)/art));
   const arm=(x,y)=>deck(x+pivot[0],y+pivot[1]);
   curve(32,k=>arm(.083*cos(tau*k),.083*sin(tau*k)),.91,.006);
   pen([...deck(...pivot),...deck(...elbow),...head,...tip],.73,.008,.03);
   pen([...deck(.105+tip[0]/art,.022+(tip[1]-.09)/art),...tip],.98,.0042,.015);
  }else if(mode===21){
   // The two reels turn against a taut tape path.
   first=[.82,.11,1];second=[.06,1,.66];
   const box=(x,y)=>[art*x,.09+art*y];
   const path=(pairs,hue,width=.006)=>pen(pairs.flatMap(([x,y])=>box(x,y)),hue,width,.021);
   path([[-.69,.45],[.69,.45],[.79,.34],[.79,-.37],[.69,-.45],[-.69,-.45],[-.79,-.37],[-.79,.34],[-.69,.45]],.12,.007);
   path([[-.56,-.09],[.56,-.09],[.62,.03],[.62,.29],[-.62,.29],[-.62,.03],[-.56,-.09]],.3);
   path([[-.53,-.45],[-.45,-.24],[.45,-.24],[.53,-.45]],.71);
   path([[-.36,-.375],[-.27,-.375],[-.27,-.318],[.27,-.318],[.27,-.375],[.36,-.375]],.92,.004);
   for(const side of [-1,1]){
    const hub=(a,r)=>box(side*.32+r*cos(a),.103+r*sin(a));
    const spool=.132+side*.035*sin(t*.59);
    for(const [r,hue] of [[.16,.64],[spool,.89],[.059,.44]])curve(42,k=>hub(tau*k,r),hue,.0045,.016);
    for(let j=0;j<6;j++){
     const a=side*t*(1.12+side*.18)+j*tau/6;
     pen([...hub(a,.041),...hub(a,.075)],.96,.004,.01);
    }
    curve(24,k=>box(side*.678+.021*cos(tau*k),-.323+.021*sin(tau*k)),.59,.004,.014);
   }
   path([[-.362,-.048],[-.395,-.193],[-.332,-.211],[.332,-.211],[.395,-.193],[.362,-.048]],.81,.0045);
  }else if(mode===22){
   // A spectrum analyzer stands on a receding floor grid.
   first=[.06,.62,1];second=[.62,1,.05];
   const grid=(x,z,y=0)=>{
    const scale=1/(1+z*.88);
    return [art*(x+.29*z)*scale,.09+art*(-.49+(y+.39*z)*scale)];
   };
   for(let j=0;j<5;j++){
    pen([...grid(-.81,j*.25),...grid(.77,j*.25)],.12,.0032,.009);
    const x=-.81+j*.395;
    pen([...grid(x,0),...grid(x,1)],.18,.0032,.009);
   }
   for(let j=0;j<16;j++){
    const x=-.75+j*.091,z=.46+.047*sin(t*.83+j*.41);
    const level=.15+.79*room.strip[j]+.245*(.5+.5*sin(t*2.3-j*.57))+pulse;
    pen([...grid(x,0),...grid(x,z),...grid(x,z,level),...grid(x+.048,z,level),...grid(x+.048,z)],.31+.67*j/15,.0049,.02);
   }
  }else if(mode===23){
   // The back half of the ring is hidden by the planet.
   first=[.37,.29,1];second=[1,.56,.14];
   const roll=-.28+.14*sin(t*.41),flatten=.31+.10*sin(t*.63),r=.36+pulse*.34;
   const planet=(x,y)=>[art*(x*cos(roll)-y*sin(roll)),.09+art*(x*sin(roll)+y*cos(roll))];
   const ring=(a,radius)=>planet(radius*cos(a),radius*flatten*sin(a));
   for(let j=0;j<4;j++){
    const radius=.52+j*.091;
    const cut=Math.acos(Math.sqrt(((r/radius)**2-flatten**2)/(1-flatten**2)));
    curve(36,k=>ring(cut*k,radius),.15+j*.12,.0044,.013);
    curve(36,k=>ring(Math.PI-cut+cut*k,radius),.15+j*.12,.0044,.013);
    curve(64,k=>ring(Math.PI+Math.PI*k,radius),.68+j*.085,.0051,.021);
   }
   curve(92,k=>planet(r*cos(tau*k),r*sin(tau*k)),.37,.007);
   for(const y of [.106,.20,-.20])curve(50,k=>{
    const a=Math.PI*k,w=Math.sqrt(r*r-y*y);
    return planet(w*cos(a),y+.045*sin(a));
   },.51+.68*y,.0035,.012);
   const moon=t*.68;
   curve(32,k=>planet(.705*cos(moon)+.041*cos(tau*k),.455*sin(moon)+.041*sin(tau*k)),.93,.0055,.022);
  }else if(mode===24){
   // A delta-wing ship rolls through a pair of animated exhaust trails.
   first=[.09,1,.94];second=[.19,.26,1];
   const roll=.24*sin(t*.74),pitch=.051*sin(t*1.23);
   const ship=(x,y)=>[art*(x*cos(roll)-y*sin(roll)+.05*sin(t*.58)),.09+art*(x*sin(roll)+y*cos(roll)+pitch)];
   const edge=(pairs,hue,w=.005)=>pen(pairs.flatMap(([x,y])=>ship(x,y)),hue,w,.022);
   edge([[0,.57],[.14,.24],[.64,-.23],[.65,-.32],[.23,-.21],[.15,-.33],[-.15,-.33],[-.23,-.21],[-.65,-.32],[-.64,-.23],[-.14,.24],[0,.57]],.06,.007);
   edge([[0,.37],[.082,.15],[.059,-.021],[0,-.07],[-.059,-.021],[-.082,.15],[0,.37]],.44);
   for(const side of [-1,1]){
    edge([[side*.11,.18],[side*.20,-.10],[side*.5,-.244],[side*.245,-.15],[side*.157,-.24]],.27);
    edge([[side*.28,-.077],[side*.415,-.183],[side*.357,-.176]],.77,.004);
    for(let j=0;j<3;j++)curve(30,k=>{
     const flame=.145+.083*kick+.031*sin(t*4.3+j);
     return ship(side*(.095+j*.023+(j-1)*.029*k+.013*k*sin(t*6-9*k+j)),-.33-flame*k);
    },.78+j*.096,.0045,.018);
   }
  }else if(mode===25){
   // Three spiral arms, each with a bright edge and orbiting stars.
   first=[.38,.35,1];second=[1,.19,.61];
   const spin=t*.34,tilt=.66+.082*sin(t*.47);
   const spiral=(a,r,offset=0)=>{
    const x=r*cos(a),y=tilt*r*sin(a);
    return [art*(x*.965-y*.262),.09+art*(x*.262+y*.965+offset)];
   };
   for(let j=0;j<3;j++){
    const phase=spin+j*tau/3;
    for(let rib=0;rib<2;rib++)curve(95,k=>{
     const r=.059+k*(.714-.073*rib)+.032*sin(Math.PI*k)*sin(8*k+t*.64+j);
     return spiral(phase+4.65*k+.39*rib,r);
    },.16+.265*j+.12*rib,rib?.004:.0066,rib?.011:.023);
    for(let s=0;s<3;s++){
     const k=.16+s*.32+.035*sin(t*.89+s+j);
     const a=phase+4.65*k+.46,r=.068+.702*k+.024*sin(t*1.2+s);
     const p=spiral(a,r),size=art*(.013+.01*(.5+.5*sin(t*2.4+s+j)));
     pen([p[0]-size,p[1],p[0],p[1]-size,p[0]+size,p[1],p[0],p[1]+size,p[0]-size,p[1]],.97,.004,.015);
    }
   }
   for(let j=0;j<2;j++)curve(53,k=>spiral(tau*k+spin,.043+j*.05),.82+j*.13,.006,.024);
  }else if(mode===26){
   // Project a wire-frame torus with a slightly elliptical cross section.
   first=[.06,1,.54];second=[.11,.23,1];
   const tilt=.62+.29*sin(t*.47),turn=.18+t*.23,roll=.32*sin(t*.35);
   const torus=(a,b)=>{
    const radius=.46+(.158+pulse*.3)*cos(b),x=radius*cos(a),y=radius*sin(a),z=.145*sin(b);
    const v=y*cos(tilt)-z*sin(tilt),depth=y*sin(tilt)+z*cos(tilt);
    const s=art/(1-.21*depth);
    return [s*(x*cos(roll)-v*sin(roll)),.09+s*(x*sin(roll)+v*cos(roll))];
   };
   for(let j=0;j<5;j++)curve(104,k=>torus(tau*k,turn+j*tau/5),.16+j*.15,.005,.019);
   for(let j=0;j<10;j++)curve(28,k=>torus(turn+j*tau/10,tau*k),.24+.61*(.5+.5*sin(turn+j*tau/10)),.004,.014);
  }else if(mode===27){
   // An octahedral prism splits into eight lit triangular facets.
   first=[1,.14,.44];second=[.27,.64,1];
   const a=t*.71,b=t*.43,c=.2*sin(t*.63);
   const point=([x,y,z])=>{
    const xx=x*cos(a)-z*sin(a),zz=x*sin(a)+z*cos(a);
    const yy=y*cos(b)-zz*sin(b),depth=y*sin(b)+zz*cos(b);
    const s=art*(.544+pulse*.55)/(1-.17*depth);
    return [s*(xx*cos(c)-yy*sin(c)),.09+s*(xx*sin(c)+yy*cos(c))];
   };
   for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
    const scale=.61+pulse*.83;
    const face=[[sx,0,0],[0,sy,0],[0,0,sz],[sx,0,0]];
    const inset=face.map(([x,y,z])=>[x*scale+sx*(1-scale)/3,y*scale+sy*(1-scale)/3,z*scale+sz*(1-scale)/3]);
    const hue=(.5+.5*sin(a+sx+2*sy+3*sz))*.83+.08;
    if(sz===1)pen([...point(face[0]),...point(face[1])],.2,.0055,.02);
    if(sx===1)pen([...point(face[1]),...point(face[2])],.45,.0055,.02);
    if(sy===1)pen([...point(face[2]),...point(face[3])],.66,.0055,.02);
    pen(inset.flatMap(point),hue,.0041,.012);
   }
  }else if(mode===28){
   // A translating helix with rotating rungs and a tilted central axis.
   first=[.12,.63,1];second=[1,.15,.39];
   const roll=.39+.18*sin(t*.61),twist=t*1.12;
   const rung=(k,side)=>{
    const theta=twist+tau*2.4*k,rad=.232+.041*sin(Math.PI*k)+pulse*.31;
    const x=(k-.5)*1.38,y=side*rad*cos(theta),depth=side*rad*sin(theta);
    const s=art/(1-.18*depth);
    return [s*(x*cos(roll)-y*sin(roll)),.09+s*(x*sin(roll)+y*cos(roll))];
   };
   for(const side of [-1,1])curve(153,k=>rung(k,side),side===1?.05:.94,.0068,.026);
   for(let j=0;j<20;j++){
    const k=j/19;
    pen([...rung(k,-1),...rung(k,1)],.48+.19*sin(twist+tau*2.4*k),.0036,.012);
   }
  }else if(mode===29){
   // A rotating hourglass carries a stream of falling sparks.
   first=[.98,.22,.11];second=[1,.91,.24];
   const roll=.23*sin(t*.67),spin=t*.94;
   const glass=(x,y,z=0)=>{
    const v=.93*y+.22*z;
    return [art*(x*cos(roll)-v*sin(roll)),.09+art*(x*sin(roll)+v*cos(roll))];
   };
   const lip=(y,a)=>glass(.348*cos(a),y,.348*sin(a));
   for(const y of [-.50,.50]){
    curve(52,k=>lip(y,tau*k),.72,.0068,.019);
    curve(52,k=>lip(y*1.10,tau*k),.94,.0043,.013);
    for(let j=0;j<8;j++){
     const a=spin+j*tau/8;
     curve(34,k=>{
      const r=.034+.314*Math.pow(k,1.58),v=y*k;
      return glass(r*cos(a),v,r*sin(a));
     },.13+.48*(.5+.5*sin(a)),.0034,.011);
    }
   }
   for(let j=0;j<7;j++){
    const k=((.84*t+j/7)%1+1)%1;
    const x=(.02+.091*k*k)*sin(spin+j*2.42),y=-.417*k;
    pen([...glass(x,y),...glass(x-.009*sin(spin+j),y-.014)],.74+.25*(1-k),.0045,.012);
   }
   curve(52,k=>{
    const x=.286*(2*k-1),height=.091+.022*sin(t*.77);
    return glass(x,-.49+height*(1-Math.abs(2*k-1)));
   },.87,.0043,.013);
  }else if(mode===30){
   // Light threads sweep around a portal with a folded rim.
   first=[.17,.12,1];second=[.09,1,.67];
   const spin=t*.72,fold=.12+.054*sin(t*.77)+pulse*.35;
   const rim=(a,r,h)=>{
    const x=r*cos(a),y=r*.74*sin(a);
    return [art*(x*.97-y*.244),.09+art*(x*.244+y*.97+h)];
   };
   for(let j=0;j<5;j++)curve(96,k=>{
    const a=tau*k,turn=a*3+spin+j*.51;
    return rim(a,.603-.054*j+fold*.48*cos(turn),fold*sin(turn));
   },.1+.19*j,.006,.021);
   for(let j=0;j<6;j++)curve(32,k=>{
    const a=spin+j*tau/6+k*.78;
    return rim(a,.091+.291*k*k,.09*sin(3*a+spin)*k);
   },.45+j*.086,.004,.012);
  }else if(mode===31){
   // A paper crane folds its wings and nods its head in flight.
   first=[.04,.83,1];second=[1,.16,.61];
   const tilt=.11*sin(t*.69),rise=.041*sin(t*1.35),flap=sin(t*1.95),nod=.042*sin(t*1.95-.33);
   const fold=([x,y])=>[art*(x*cos(tilt)-y*sin(tilt)),.09+art*(x*sin(tilt)+y*cos(tilt)+rise)];
   const line=(pairs,hue,w=.006)=>pen(pairs.flatMap(fold),hue,w,.021);
   const shoulder=[-.09,.008],back=[.125,-.032],belly=[.046,-.24];
   const left=[-.785+.059*flap,.257+.209*flap],right=[.718-.074*flap,.234+.192*flap];
   const elbow=[-.26,.23+.061*flap],elbow2=[.27,.237+.077*flap];
   const neck=[-.26,.20+nod],head=[-.306,.347+nod],beak=[-.465,.28+nod];
   line([shoulder,elbow,left,belly,back,elbow2,right,belly,shoulder],.14,.007);
   line([left,shoulder,back,right],.46,.0047);
   line([elbow,back,elbow2],.66,.0042);
   line([shoulder,neck,head,beak,[-.329,.258+nod],[-.183,-.111],belly],.88,.0066);
   line([head,[-.329,.258+nod],neck],.92,.004);
   line([back,[.458,-.169],[.487,-.244],belly],.35,.006);
   line([[.458,-.169],[.275,-.172],belly],.68,.004);
  }
 }else{
  first=[.02,.78,1];second=[.62,1,.08];
  const mode=variant%7,portrait=aspect<.83;
  // Each row is made of glyph runs. Subscripts and exponents have their
  // own baselines; the summation limits share a single horizontal slot.
  const row=(y,parts)=>{
   const runs=parts.map(v=>typeof v==='string'?[v,1,0,0]:v);
   const span=runs.reduce((w,[str,h,,,advance])=>w+(advance??str.length*h),0);
   const unit=Math.min(mode===0?.18:.202,fit*2/span);
   let x=-span*unit/2;
   for(const [str,h,lift,hue,advance,offset=0] of runs){
    const w=unit*h,origin=x;
    x+=offset*unit;
    for(const ch of str){
     for(const path of alphabet[ch]){
      const pts=[];
      for(let j=0;j<path.length;j+=2)pts.push(x+w*(.12+parseInt(path[j],16)*.095),y+unit*lift+w*parseInt(path[j+1],16)*.12);
      pen(pts,hue,Math.max(.0033,Math.min(.008,w*.075)),.017);
     }
     x+=w;
    }
    if(advance!=null)x=origin+advance*unit;
   }
  };
  const sub=s=>[s,.62,-.22,.7],sup=s=>[s,.62,.84,.85];
  const twiddle=['W',['k',.62,.84,.85,0],sub('N')];
  const root=['W',sub('N'),'=e',sup('−2πi/N')];
  if(mode===0){
   const odd=portrait?['T']:[...twiddle,'O',sub('k')];
   row(portrait?.59:.46,['X',sub('k'),'=E',sub('k'),'+',...odd]);
   row(portrait?.30:.065,['X',sub('k+N/2'),'=E',sub('k'),'−',...odd]);
   if(portrait)row(-.035,['T=',...twiddle,'O',sub('k')]);
   row(-.33,root);
  }else if(mode===1){
   const factor=portrait?['W',['kn',.62,.84,.85,0],['N',.62,-.22,.7,1.24]]:['e',sup('−2πikn/N')];
   row(portrait?.42:.19,['X',sub('k'),'=',['N−1',.5,1.47,.8,0],['n=0',.5,-.84,.8,0],
    ['Σ',1,0,0,1.55,.28],'x',sub('n'),...factor]);
   if(portrait)row(.02,root);
  }else if(mode===2)row(.22,['f',sub('n'),'=440·2',sup('n/12')]);
  else if(mode===3)row(.22,['x(t)=A sin(2πft)']);
  else if(mode===4)row(.22,['λ=v/f']);
  else if(mode===5)row(.22,['BPM=60/Δt']);
  else{
   row(.41,['x(t)=A sin(θ)']);
   row(.00,['θ=ω',sub('c'),'t+I sin(ω',sub('m'),'t)']);
  }
  if(mode===0){
   // Fold the four butterfly connections into two pairs of wings.
   const fold=reduced?0:fade(.58,.81,phase);
   for(const side of [-1,1])for(const sign of [-1,1]){
    const h=.085*sign;
    curve(32,k=>{
     const a=Math.PI*k,b=sin(a);
     const x=fit*(.47*(2*k-1)*(1-fold)+side*fold*b*(sign>0?.23:.16));
     const line=h*(side<0?1-2*k:1),wing=sign*(.095*b-.068*sin(2*a));
     return [x,-.59+line*(1-fold)+wing*fold];
    },sign>0?0:1,.005,.005);
   }
  }else{
   curve(224,k=>{
    const a=tau*k-t*.24,amplitude=.084+.06*kick;
    const fm=sin(6*a+(1.2+glint)*sin(3*a));
    const trace=mode===6?fm:mode===5?Math.pow(.5+.5*cos(4*a),18):sin((mode+1)*a);
    return [fit*(2*k-1)*.82,-.35+amplitude*trace];
   },1,.004,.008);
  }
 }
 return {paths,first,second,eye,flare};
}
function drawing(scene,cue,phase){
 const aspect=width/height;
 const frame=strokes(scene,cue.variant,phase);
 // The opening is written once. By the last beat of every subsequent
 // phrase the same scanner has already become the next complete figure.
 const blend=fixedStage?fade(.75,1,phase):0;
 const {paths,first,second}=blend>0?
  morphDrawing(frame,strokes(scene,cue.variant+1,0),blend):frame;
 const {eye,flare}=frame;
 const progress=reduced||(fixedStage&&cue.count>0) ? 1 : fade(0,directed ? .14 : .37,phase);
 const head=reduced?-1:progress;
 // Send the original vectors to the scanner. The projected image is
 // resolved per surface sample, with separate sightlines for light and air.
 const travel=run*Math.sin(fixedStage?room.pulse*.29-1.35:(phase-.24)*Math.PI*1.8+cue.variant*.52);
 const mask=scene===10,formula=scene===12;
 // Keep the slide stationary in world space as the other scanner takes
 // over. The two fans overlap for the final beats of every second figure.
 const swap=fixedStage&&cue.variant%4>=2;
 const handoff=fixedStage&&cue.variant%2===1;
 const share=handoff?fade(.68,1,phase):0;
 const sx=(mask||swap?1:-cue.mirror)*rackX;
 const radius=mask?4.4:formula?5.65:5.95;
 const pitch=mask?0:.27+.26*travel;
 const pan=mask?0:cue.mirror*(formula?.08:.29)*travel;
 const cx=mask?0:(.38+(formula?1.25:2.05)*fade(.54,1.5,aspect))*travel*narrow;
 const cy=mask?4.61:4.61+(formula?.48:.93)*travel;
 const optics={mist:room.mist,...graphicBank(sx,cx,cy,mask,formula,first,second,share),slide:[cx,cy,radius],tilt:[pan,pitch]};
 const camera=[eyeX,yaw,viewPitch,focal];
 for(const path of paths)path.width*=1.24;
 const scanner=surface.scanner??=createScanner(gl,surface.link);
 const [x,y,shine]=scanner.draw(paths,progress,head,optics,camera,mask,width,height,gl.isEnabled(gl.BLEND),dt);
 gl.useProgram(program);
 gl.uniform3fv(surface.projector,optics.projector);
 gl.uniform4fv(surface.partner,optics.partner);
 gl.uniform3fv(surface.slide,optics.slide);
 gl.uniform2fv(surface.tilt,optics.tilt);
 gl.uniform4f(surface.motor,0,0,x,y);
 gl.uniform4f(surface.left,...first,shine);
 gl.uniform4f(surface.right,...second,flare);
 return eye;
}
// Let the browser shape an entire run before sampling it. The texture is
// updated only at word changes. R is ink, G the light still travelling up
// each column, A the glow around the stroke.
function loadScript(word,lang){
 if(surface.word===word&&surface.scriptLang===lang)return surface.scriptRatio;
 const ctx=surface.typesetter??=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 ctx.canvas.lang=lang;
 const rtl=lang==='ar',size=144,pad=12;
 const font='400 '+size+'px sans-serif';
 const configure=()=>{
  ctx.font=font;ctx.direction=rtl?'rtl':'ltr';ctx.textAlign='left';
 };
 configure();
 const m=ctx.measureText(word);
 const w=ctx.canvas.width=Math.ceil(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)+2*pad;
 const h=ctx.canvas.height=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)+2*pad;
 configure();
 ctx.fillStyle='white';
 ctx.fillText(word,pad+m.actualBoundingBoxLeft,pad+m.actualBoundingBoxAscent);
 const data=ctx.getImageData(0,0,w,h).data;
 ctx.filter='blur(5px)';
 ctx.globalCompositeOperation='copy';
 ctx.drawImage(ctx.canvas,0,0);
 const glow=ctx.getImageData(0,0,w,h).data;
 for(let x=0;x<w;x++){
  let light=0;
  for(let y=0,i=x*4;y<h;y++,i+=4*w){
   const ink=data[i+3];
   light+=ink;
   data[i]=ink;data[i+1]=Math.min(255,light*2.5/h);
   data[i+3]=glow[i+3];
  }
 }
 gl.activeTexture(gl.TEXTURE2);
 gl.bindTexture(gl.TEXTURE_2D,surface.scriptTex??=gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.activeTexture(gl.TEXTURE0);
 surface.word=word;surface.scriptLang=lang;
 return surface.scriptRatio=w/h;
}
function phrases(){
 const i18n=globalThis.PutsI18n,lang=i18n?.language??'pt-BR';
 if(s.wordLanguage!==lang){
  s.wordLanguage=lang;
  const lines=['PUTS / PUTS','VEJA / O SOM','PULSO / EM RGB','PUTS / QUE SOM',
   'SOLTA / O DROP','GRAVE / NA VEIA','MEU BPM / SEU RGB','LUZ / A MIL',
   'PLAY / DE NOVO','SOM / ALTO','MAIS / LUZ','DO FONE / AO NEON'];
  s.words=lines.map(line=>(i18n?.t(line)??line).split(' / '));
 }
 return s.words;
}
// Single-line capitals on an 8 by 10 grid, with extra height for accents.
// Each pair is XY in hex. Separate paths are shuttered moves.
function loadWord(word){
 if(surface.word===word)return;
 const lines=new Float32Array(80*4),times=new Float32Array(80*2);
 let length=0;
 for(let i=0;i<word.length;i++){
  let slot=i*10;
  for(const path of alphabet[word[i]]){
   const point=k=>parseInt(path[k],16);
   for(let k=0;k<path.length-2;k+=2){
    const x=(point(k)-4)*.087,y=point(k+1)*.1;
    const u=(point(k+2)-4)*.087,v=point(k+3)*.1;
    const step=Math.hypot(u-x,v-y);
    lines.set([x,y,u,v],slot*4);
    times.set([length,1/step],slot*2);
    length+=step;slot++;
   }
   length+=.09;
  }
 }
 for(let i=0;i<times.length;i+=2){times[i]/=length;times[i+1]*=length;}
 gl.uniform4fv(surface.stroke,lines);gl.uniform2fv(surface.interval,times);
 surface.word=word;
}
function drawCue(cue,beat,weight){
 const scene=cue.scene,tilt=cue.mirror;
 // Dedicated beam patterns turn around on the same trajectory instead of
 // slamming their shutters closed to hide a phase reset.
 const loop=!sequence&&scene<6;
 const phase=loop ? .5-.5*Math.cos(Math.PI*(cue.count%2+beat/cue.length)) :
  clamp(beat/(cue.length+(inferno?4:0)));
 const up=(lo,hi)=>fade(lo,hi,phase);
 const hold=(start,full,release,end)=>up(start,full)*(1-up(release,end));
 let power=.99+.18*audio.body[0]+.35*kick+.09*audio.body[1]+.12*snap;
 let wall=1,cold=1;
 const gel=gels[cue.palette??0];
 const illumination=scene===7?[.035,.66,1.]:scene>=10&&scene<13?[.12,.36,.62]:gel[0];
 gl.uniform3f(surface.wash,...illumination);
 if(scene>=13){
  steerBank(cue,beat,phase,illumination);
 }else if(scene===0){
  const lift=up(.23,.68),close=up(.84,1.);
  const angle=(-.40+.86*lift-.46*close)*(1+.17*wave+.16*kick+.13*glint);
  const wobble=.067*sweep+.027*wave+.061*pitch+.026*snap;
  const roll=(.14*hold(.10,.38,.54,.78)-.046+wobble)*tilt;
  const spread=(1.74+.27*audio.body[0]+.28*kick+.18*wave+.15*pitch)*(1-.23*Math.max(0,trend));
  gl.uniform4f(surface.motor,angle,roll+spin+orbit,spread,clamp(up(.44,.57)+.084*glint));
 }else if(scene===1){
  const lines=up(.37,.43),cross=hold(.60,.71,.825,.93);
  const wings=hold(.08,.15,.205,.29);
  const shut=1-.68*up(.87,.97);
  const separate=hold(.12,.31,.40,.45);
  const opening=hold(.01,.15,.17,.28);
  const aim=.27+.29*opening-.53*separate+.39*cross+.14*wave+.23*pitch;
  const spread=.65-.47*separate+.21*cross+.08*kick-.14*Math.max(0,trend);
  const split=clamp(lines+.47*glint+.41*snap+.19*Math.max(0,flick));
  const left=1-.84*hold(.49,.505,.608,.63);
  const right=1-.62*hold(.375,.4,.485,.505);
  const solo=hold(.395,.43,.6,.65);
  const motor=(location,side,gain)=>{
   const full=spread+.25*solo+.085*wave+.061*flick+.13*kick;
   const aperture=Math.max(.035,(full*(1-wings)+(.07+.05*kick)*wings)*shut);
   const echo=side===tilt?1:up(.014,.115);
   const inward=(aim-.32*solo)*(1-wings)+(.56+.11*wave)*wings;
   const bars=side===tilt?split:split*up(.49,.56);
   gl.uniform4f(location,spin+orbit-side*inward+.134*run*Math.sin(.77*drive+side*.42),aperture,bars,gain*shut*echo);
  };
  motor(surface.left,1,tilt===1?left:right);
  motor(surface.right,-1,tilt===1?right:left);
  gl.uniform4f(surface.motor,lines*(1-up(.82,.92)),1-up(.035,.135),wings,0);
 }else if(scene===8){
  const direction=cue.variant%2?-1:1;
  const roll=direction*(.27*run*beat+.14*room.aim)+orbit+spin;
  const twist=.23*Math.cos(phase*6.28)+.06*pitch;
  const round=hold(.26,.43,.53,.73);
  const travel=beat*(reduced?.23:1)+.12*kick;
  gl.uniform4f(surface.motor,travel,roll,twist,round);
  gl.uniform4f(surface.left,.12*run*Math.sin(phase*6.28)*Math.min(1,width/height),.07*run*Math.sin(phase*12.56),up(.38,.72),0);
 }else if(scene===9){
  const cross=hold(.13,.24,.44,.56)+hold(.67,.77,.86,.98);
  const fan=hold(.14,.30,.54,.65)+up(.74,.88);
  const rally=hold(.28,.42,.49,.61);
  const aperture=.035+.17*fan+.064*kick+.073*glint;
  gl.uniform4f(surface.motor,beat*(reduced?.25:1.42),-.46+1.37*cross,.26+.19*rally,aperture);
  gl.uniform4f(surface.left,rally,1-hold(.18,.32,.42,.57)-up(.65,.85),up(.36,.72),fan);
 }else if(scene>=10){
  wall=drawing(scene,cue,phase);
 }else if(scene===7){
  // Leave the shutters open for a reading beat before handing off.
  const reply=phase>=.46;
  const words=phrases();
  const pair=words[cue.verse%words.length],word=pair[Number(reply)];
  const shaped=word.length>8||/[^A-ZÁÉÓ ]/.test(word);
  if(!shaped)loadWord(word);
  const start=reply?.46:.09,age=phase-start;
  const writing=fade(0,.026,age)*(1-fade(.31,.37,age));
  const progress=reduced?1:clamp(age/.17);
  const head=reduced?-1:progress<1?progress:((age-.17)*8.4)%1;
  const aspect=width/height;
  // Bring the whole pair in before a long line on a narrow stage.
  // Keep both projectors in place across a mixed-script handoff (PUTS / يا سلام).
  const longest=pair.some(line=>/[^A-ZÁÉÓ ]/.test(line))?7:Math.max(pair[0].length,pair[1].length);
  const spacing=1-.46*(1-fade(.6,1.2,aspect))*fade(4,7,longest)*hold(.02,.09,.79,.92);
  const side=(reply?-1:1)*tilt*spacing;
  const base=Math.min(aspect*.42,.46)*spacing;
  const depth=.92+.016*run*Math.sin(phase*Math.PI*4);
  // Reserve space for the far corners of the tilted ceiling in portrait.
  // Stay between the posts and aim beyond the suspended truss.
  const margin=Math.max(aspect-.855,Math.min(aspect*.08,.13));
  const pitch=Math.min(.45,(aspect-base-margin)*1.52/word.length);
  const cap=Math.min(.255,pitch*.94);
  if(shaped){
   const ratio=loadScript(word,s.wordLanguage);
   const span=Math.min(.31*ratio,1.62*(aspect-base-margin));
   gl.uniform4f(surface.motor,s.wordLanguage==='ar'?-span:span,depth,span/ratio,side);
  }else gl.uniform4f(surface.motor,pitch,depth,cap,side);
  gl.uniform4f(surface.right,shaped?0:word.length,progress,head,writing);
  const violet=up(.825,.91);
  const relay=hold(.416,.453,.465,.505);
  const open=1-up(.07,.145)+up(.77,.85)+.24*relay;
  const aim=.56-.93*up(.8,.922)+.08*wave;
  const bars=1-up(.79,.87);
  gl.uniform4f(surface.left,aim,.41+.55*violet+.10*kick,bars,open);
  wall=violet;
 }else if(scene===2){
  const rotate=up(.56,.90);
  const sector=-.75+.5*(up(.06,.12)+up(.16,.22)+up(.26,.32));
  const spread=.33+.47*hold(0,.14,.27,.40)+.40*hold(.55,.68,.82,.98)+.08*kick;
  const swing=tilt*(1.16*rotate-.62*up(.8,1.)+.24*wave+.15*sweep+.37*pitch);
  gl.uniform4f(surface.motor,spin+orbit+swing,-.052+.119*hold(.09,.19,.35,.48),spread*(1+.18*flick+.16*kick),clamp(sector+.14*wave+.32*pitch,-.78,.78));
  cold=1-hold(.4,.49,.61,.75);
  if(!reduced)power*=1-hold(.36,.38,.455,.465);
 }else if(scene===6){
  // Each projector travels half the perimeter in a phrase, slowing at the
  // corners. Track the opposite beam without a camera pan or a jump on wrap.
  // Reach the opposite side before the next scene fades in. In solo mode
  // the projectors carry on around the room without stopping at the seam.
  const path=2*(selected===6?phase:clamp((phase-.085)/.69));
  const step=Math.floor(path),f=path-step;
  const arc=step+.30*f+.70*fade(0,1,f);
  const theta=(selected===6?cue.count%2:0)*Math.PI+Math.PI*(1.25-.5*arc)+orbit;
  const scaleX=Math.min(1.32,.77*width/height);
  const x=scaleX*Math.sin(Math.cos(theta)*1.42);
  const y=.79*Math.sin(Math.sin(theta)*1.42);
  gl.uniform4f(surface.motor,x,y,-x,-y);
  const aim=Math.atan2(x,-y)+spin;
  const steer=.17*sweep+.09*pitch;
  const spread=.30+.19*Math.cos(phase*4*Math.PI)+.10*kick;
  const bars=.14+.78*hold(.16,.36,.64,.85);
  const answer=.5+.5*Math.cos(phase*4*Math.PI);
  gl.uniform4f(surface.left,aim+steer+.09,spread,clamp(bars+.24*glint),.63+.43*answer);
  gl.uniform4f(surface.right,aim+Math.PI-steer-.09,spread+.09,clamp(1.-bars+.23*glint),1.06-.43*answer);
 }else if(scene===5){
  const aim=tilt*(.30*hold(.17,.32,.35,.47)-.30*hold(.47,.61,.64,.8));
  const narrow=hold(.19,.33,.58,.78);
  const aperture=(.65-.48*narrow+.1*kick)*(1-.79*up(.82,.985));
  gl.uniform4f(surface.left,spin+orbit+aim+.19*sweep+.23*pitch,aperture*(1+.24*wave+.23*kick),clamp(.32*glint+.88*hold(.56,.66,.75,.82)+.41*snap),1);
 }else{
  const cone=scene===3;
  const open=cone?up(.58,.79):1;
  const top=cone?0:selected===4?1:up(0,.32);
  const radius=cone?.86-.24*open:.62-.086*up(.45,.9);
  const fold=tilt*(.42+1.3*up(.12,.58)+.86*Math.sin(clock*1.74)+.94*sweep+pitch)+spin;
  gl.uniform4f(surface.motor,top,open,radius*(1+.067*kick+.092*sweep+.067*pitch+.024*flick),fold);
  wall=cone?1:1-.54*up(.78,.94);
 }
 if(blink===1&&!reduced)power*=.74+.68*flash;
 gl.uniform4f(surface.cue,scene,weight,clock,power);
 gl.uniform4f(surface.accent,kick,wall,glint,cold);
 gl.drawArrays(gl.TRIANGLES,0,3);
}
// Blend the two live projections into the same target before the shared
// bloom pass. Both sample the same simulation, stepped just once per frame.
// A small screen-space exposure buffer holds only short-lived highlights.
// Capture the scene before the shared lens pass. Never feed bloom back in.
function exposureBuffer(target){
 const w=Math.max(1,width>>1),h=Math.max(1,height>>1);
 let trace=surface.trace;
 // Exclude a full-power strobe from the scanner persistence buffer.
 // Otherwise its white afterimage masks the dark gap between pulses.
 const enabled=!strobing&&!reduced&&(a.shaderTier??3)>0;
 if(enabled&&!trace){
  const tex=gl.createTexture(),fbo=gl.createFramebuffer();
  trace=surface.trace={tex,fbo};
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 }
 const changed=trace&&(trace.w!==w||trace.h!==h);
 if(enabled&&changed){
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,trace.tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,trace.fbo);
  gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,trace.tex,0);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);
  trace.w=w;trace.h=h;
 }
 const reuse=enabled&&!changed&&trace.black===black&&trace.show===show&&trace.quality===a.shaderTier&&
  time>=trace.time&&time-trace.time<.18;
 if(trace){
  trace.black=black;trace.show=enabled?show:null;trace.quality=a.shaderTier;trace.time=time;
 }
 gl.activeTexture(gl.TEXTURE6);
 gl.bindTexture(gl.TEXTURE_2D,enabled?trace.tex:surface.flow);
 gl.activeTexture(gl.TEXTURE0);
 gl.uniform1f(surface.decay,reuse?Math.pow(.5,dt/.042):0);
 return enabled?trace:null;
}
// The finish pass already knows its draw target. Only older hosts need a query.
surface.renderScene=(target=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING))=>{
 const trace=exposureBuffer(target);
 renderPair();
 if(trace&&dt>0){
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,trace.fbo);
  gl.blitFramebuffer(0,0,width,height,0,0,trace.w,trace.h,gl.COLOR_BUFFER_BIT,gl.LINEAR);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);
 }
};
function renderPair(){
 const old=show.outgoing;
 if(!old||old.scene>=13&&show.scene>=13){drawCue(show,show.beat,1);return;}
 const mix=fade(0,overlap,transitionTime);
 drawCue(old,old.length+(old.exposure?0:show.beat),1-mix);
 gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
 drawCue(show,show.beat,mix);
 gl.disable(gl.BLEND);
 gl.blendFunc(gl.ONE,gl.ZERO);
};
if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'shader-club-fog');
else surface.renderScene(null);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
