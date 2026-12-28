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

const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
${geometry}
uniform sampler2D iFlow,iAir;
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
float mistGain(){return (option(1)?1.6:1.)*iFogTuning.x;}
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
 float streak=exp(-abs(q.x)*7.-abs(q.y)*410.);
 return tint*(1.8*glow+.48*streak)+mix(tint,vec3(1.),.72)*
        (5.*line(d,.006)+.74*exp(-160.*d)+.76*streak);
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
// The ceiling is parameterized by ray slope and height. Every point on one
// ray belongs to the same letter, so we only visit that letter's strokes.
uniform vec4 iStroke[80]; // eight slots of ten line segments, in scan order
uniform vec2 iInterval[80]; // normalized start and inverse duration
vec3 lettering(vec2 p,vec2 src,vec3 tint){
 vec2 q=p-src;
 float pitch=iMotor.x,depth=iMotor.y,cap=iMotor.z;
 float size=iRight.x,progress=iRight.y,head=iRight.z;
 vec3 source=lens(q,tint);
 if(q.y<=.002||q.y>depth+cap+.17)return source;
 float unit=pitch*q.y/depth;
 float column=q.x/unit+.5*size;
 float slot=clamp(floor(column),0.,size-1.);
 float x=column-slot-.5;
 if(abs(x)>.66)return source;
 float dist=10.,sheet=0.,ridge=10.,spark=10.,guide=10.;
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
   spark=length(q-tip);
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
 ink+=mix(tint,vec3(1.),.74)*(2.+iAccent.z)*exp(-spark/(width*2.8));
 return intercept(source+air,p,src,tint)+ink;
}
// A shaped run keeps ligatures, combining marks and connected letters on
// one plane. Each texture column belongs to one ray from the aperture.
uniform sampler2D iScript;
vec3 scriptLight(vec2 p,vec2 src,vec3 tint){
 vec2 q=p-src;
 vec3 source=lens(q,tint);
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
 float spark=scan*exp(-abs(uv.y-glyph.b)*h*80.)*step(.002,glyph.b);
 return intercept(source+visible*air,p,src,tint)+visible*(ink+ice*spark*2.);
}
vec3 writing(vec2 p){
 float base=min(aspect*.42,.73)*abs(iMotor.w);
 vec2 src=vec2(base*sign(iMotor.w),-.48);
 vec3 tint=mix(aqua,vec3(.06,.91,1.),.42);
 vec3 c=vec3(0.);
 if(iRight.w>.001)c=(iRight.x==0.?scriptLight(p,src,tint):lettering(p,src,tint))*iRight.w;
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
vec3 scanShow(vec2 p,int cue){
 vec2 src=iMotor.xy,tip=iMotor.zw;
 // The mask uses two mirrored scanners. Keep the room and occluders
 // in world coordinates, even when the artwork is exactly symmetric.
 vec2 uv=p;
 if(cue==10){
  uv.x=abs(p.x);
  if(p.x<0.){src.x=-src.x;tip.x=-tip.x;}
 }
 // The small gallery cards otherwise sample between strokes and turn
 // continuous outlines into dots. Resolve their footprint before bloom.
 vec2 coord=uv/vec2(3.,2.)+.5;
 vec4 image=textureLod(iDrawing,coord,0.);
 if(iResolution.y<480.){
  vec2 stepUV=px/vec2(9.,6.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   if(x!=0||y!=0)image+=textureLod(iDrawing,coord+vec2(x,y)*stepUV,0.);
  }
  image/=9.;
  image.rg*=1.+.86*(1.-smoothstep(108.,360.,iResolution.y));
 }
 vec3 first=iLeft.rgb,second=iRight.rgb;
 vec3 light=lens(p-src,first)*.92;
 vec2 v=tip-src;
 float k=clamp(dot(p-src,v)/max(.000001,dot(v,v)),0.,1.);
 float d=length(p-src-v*k);
 float fog=smoke(vec3(p*.81,length(p-src)*.7),p);
 float guide=iLeft.w*(line(d,.0023)+.22*exp(-d*96.));
 light+=first*(.29+.89*fog)*mistGain()*(guide+image.b);
 vec3 ink=(first+.19)*image.r+(second+.2)*image.g;
 light=intercept(light,p,src,first)+ink*2.35+mix(first,second,.35)*image.a;
 light+=lens(p-tip,mix(first,ice,.38))*iLeft.w;
 if(cue==10&&iRight.w>.001){
  vec2 r=vec2(abs(p.x),p.y)-vec2(iAccent.y,iAccent.y*.36);
  vec2 beam=turn(r,-.84-.37*sin(iDrive.x*.14)*iDrive.w);
  float edge=abs(beam.x)-max(0.,beam.y)*(.055+.12*iAccent.x);
  float rim=exp(-abs(edge)*87.)*.28+line(edge,.0028);
  float fill=mistGain()*(1.-smoothstep(-px,px,edge))*.53;
  float flare=(.31+.82*fog)*exp(-.81*length(r));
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
 vec3 c=project(p,cue)+facets(p);
 if(option(2)&&p.y<-.5){
  vec2 m=vec2(p.x+.012*sin(70.*p.y+clock),-.99-p.y);
  c+=project(m,cue)*.19*exp(4.*(p.y+.5));
 }
 float grainLight=grain(gl_FragCoord.xy+floor(clock*18.))-.5;
 c*=1.+grainLight*(iQuality>0?.155:.07);
 c*=iCue.w*(1.-.19*smoothstep(.65,1.85,length(p)));
 c=max(c,vec3(0.));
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
layout(location=0)in vec4 ends;
layout(location=1)in vec4 style;
uniform vec2 source;
out vec2 local;
flat out vec4 pen;
void main(){
 vec2 a=ends.xy,b=ends.zw,v=b-a;
 float len=max(.000001,length(v));
 vec2 dir=v/len;
 int id=gl_VertexID;
 vec2 pos;
 if(id<6){
  int i=id<3?id:6-id;
  local=vec2(i==1||i==3?len+.035:-.035,i>=2?.035:-.035);
  pos=a+dir*local.x+vec2(-dir.y,dir.x)*local.y;
  pen=vec4(len,style.xyz);
 }else{
  pos=id==6?source:id==7?a:b;
  local=vec2(0.);
  pen=vec4(-1.,0.,0.,style.w);
 }
 gl_Position=vec4(pos/vec2(1.5,1.),0.,1.);
}`;
const scanFragment=`#version 300 es
precision highp float;
in vec2 local;
flat in vec4 pen;
out vec4 data;
void main(){
 if(pen.x<0.){data=vec4(0.,0.,pen.w,0.);return;}
 float d=length(vec2(local.x-clamp(local.x,0.,pen.x),local.y));
 float core=(1.-smoothstep(.0005,pen.w,d));
 data=vec4(pen.yz*core,0.,.18*exp(-d*105.)*(pen.y+pen.z));
}`;
function createScanner(gl,link){
 const program=link(scanFragment,scanVertex);
 const source=gl.getUniformLocation(program,'source');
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
 return {draw(paths,progress,head,x,y,width,height,blend){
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
  let n=0,tipX=0,tipY=0,shine=0;
  for(const {points,times,hue,width:stroke,air} of paths){
   for(let j=2;j<points.length;j+=2){
    const start=times[j-2],length=times[j-1];
    if(start>progress*total)break;
    const t=Math.min(1,(progress*total-start)/length);
    const ax=points[j-2],ay=points[j-1],dx=points[j]-ax,dy=points[j+1]-ay;
    // Stay lit on the corner during dwell. Only pen lifts are dark.
    const k=(head*total-start)/length;
    const end=times[j]??(start+length);
    if(k>=0&&head*total<end){
     tipX=ax+Math.min(k,t)*dx;tipY=ay+Math.min(k,t)*dy;shine=1;
    }
    data[n++]=ax;data[n++]=ay;data[n++]=ax+t*dx;data[n++]=ay+t*dy;
    data[n++]=1-hue;data[n++]=hue;data[n++]=stroke;data[n++]=air;
   }
  }
  const target=gl.getParameter(gl.FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.viewport(0,0,1920,1280);gl.clearBufferfv(gl.COLOR,0,new Float32Array(4));
  gl.useProgram(program);gl.uniform2f(source,x,y);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW,0,n);
  gl.drawArraysInstanced(gl.TRIANGLES,0,9,n/8);
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
  if(blend)gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
  else{gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,width,height);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);gl.activeTexture(gl.TEXTURE0);
  return [tipX,tipY,shine];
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
  gl.uniform1i(uniform('iDrawing'),3);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,flow);gl.activeTexture(gl.TEXTURE0);
  s.surface={canvas,gl,program,flow,air,link,body:uniform('iBody[0]'),hull:uniform('iHull[0]'),
   drive:uniform('iDrive'),strip:uniform('iStrip[0]'),bands:uniform('iBands'),resolution:uniform('iResolution'),
   stroke:uniform('iStroke[0]'),interval:uniform('iInterval[0]'),
   blankL:uniform('iBlankL'),blankR:uniform('iBlankR'),
   swing:uniform('iSwing'),rig:uniform('iRig'),quality:uniform('iQuality'),cue:uniform('iCue'),motor:uniform('iMotor'),
   left:uniform('iLeft'),right:uniform('iRight'),accent:uniform('iAccent')};
  s.dispose=()=>{
   if(s.surface.scriptTex)gl.deleteTexture(s.surface.scriptTex);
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
const inferno=selected===8,sequence=selected<0||inferno;
if(!s.show||time<s.show.last||selected!==s.show.selected){
 const previous=s.show&&time>=s.show.last?s.show:null;
 s.show={last:time,scene:Math.max(0,selected),selected,beat:0,length:16,pending:[6,1,7,8,12,11,2,3,4,9,5],count:0,verse:0,variant:0,visits:{},
  random:(Number(a.seed)>>>0)||1337,mirror:1,clock:previous?.clock??0,kick:0,spark:0,lock:previous?.lock??0};
}
const show=s.show;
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
const difference=(rhythm.beatPhase??0)-show.beat-beatDt;
const correction=locked?clamp(difference-Math.round(difference),-.25,.25)*dt*3:0;
const advance=reduced?visualDt*1.75:free*(1-show.lock)+(beatDt+correction)*show.lock;
show.beat+=advance;
// A strong transient can take the last fraction of a free-running phrase.
if(!locked&&!reduced&&low>.65&&show.beat>show.length-.42)show.beat=show.length;
if(show.beat>=show.length){
 show.beat-=show.length;
 show.random=(Math.imul(1664525,show.random)+1013904223)>>>0;
 const pick=show.random/4294967296;
 // Alternate the paired motifs with quiet solos. Deal the whole bag before
 // repeating a scene. Let the first floor drawing close into the cylinder.
 if(!show.pending.length)show.pending=[0,1,2,3,4,5,6,7,8,9,11,12];
 if(show.count===3&&trend<-.12)show.pending=[12,11,3,4,8,2,9,5];
 let next=show.pending[0];
 if(show.count>=11){
  const quiet=strength<.22||trend<-.13;
  const candidates=show.pending.filter(id=>id!==show.scene&&(quiet?id===3||id===4:id!==3&&id!==4));
  const valid=candidates.length?candidates:show.pending.filter(id=>id!==show.scene);
  next=valid[Math.floor(pick*valid.length)]??next;
 }
 if(inferno)next=[10,9,8][show.count%3];
 else if(selected>=0)next=selected;
 else show.pending.splice(show.pending.indexOf(next),1);
 // The closed ribbon is already the bottom ring of the cylinder. Let
 // that pair unfold continuously; all other automatic handoffs overlap.
 const joined=show.scene===3&&next===4;
 show.outgoing=sequence&&!joined?{scene:show.scene,length:show.length,mirror:show.mirror,count:show.count,verse:show.verse,variant:show.variant}:null;
 if(show.scene===7)show.verse++;
 show.visits[show.scene]=(show.visits[show.scene]??0)+1;
 show.variant=show.visits[next]??0;
 show.scene=next;show.count++;
 show.mirror=show.count<11||pick<.5?1:-1;
 show.length=locked&&strength<.26&&(next===3||next===4)?32:16;
}
const overlap=4;
if(show.beat>=overlap)show.outgoing=null;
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
const room=updateRoom();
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
function drawing(scene,cue,phase){
 const paths=[],aspect=width/height;
 const art=Math.min(1,aspect*1.08),fit=Math.min(1.34,aspect*.88);
 const pen=(points,hue=0,width=.006,air=.043)=>paths.push({points,hue,width,air});
 const tau=Math.PI*2,sin=Math.sin,cos=Math.cos;
 const t=room.pulse*(reduced?.16:1),pulse=kick*.05;
 const variant=cue.variant;
 const curve=(n,fn,hue=0,width=.005,air=.026)=>{
  const pts=[];
  for(let j=0;j<=n;j++)pts.push(...fn(j/n));
  pen(pts,hue,width,air);
 };
 let first=[.018,.69,1],second=[1,.043,.49],eye=0,flare=0;
 let progress=fade(0,.37,phase),head=progress;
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
  const mode=variant%4;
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
  }else{
   // A rolling circle with a pen offset traces a closed hypotrochoid.
   for(let j=0;j<2;j++)curve(432,k=>{
    const a=3*tau*k,b=8*a/3+t*.23+j*.42;
    const r=art*(.265+.045*sin(t*.51)+pulse);
    return [art*.49*cos(a)+r*cos(b),.08+art*.49*sin(a)-r*sin(b)];
   },j,.005,.015);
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
 if(progress>=1)head=((phase-.37)*2.9)%1;
 if(reduced){progress=1;head=-1;}
 const srcX=(scene===10?1:-cue.mirror)*fit*.72,srcY=-.79;
 const scanner=surface.scanner??=createScanner(gl,surface.link);
 const [x,y,shine]=scanner.draw(paths,progress,head,srcX,srcY,width,height,gl.isEnabled(gl.BLEND));
 gl.useProgram(program);
 gl.uniform4f(surface.motor,srcX,srcY,x,y);
 gl.uniform4f(surface.left,...first,shine);
 gl.uniform4f(surface.right,...second,flare);
 return eye;
}
// Let the browser shape an entire run before sampling it. The texture is
// updated only at word changes. R is ink, G the light still travelling up
// each column, B the first contact, A the glow around the stroke.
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
  let light=0,hit=0;
  for(let y=0,i=x*4;y<h;y++,i+=4*w){
   const ink=data[i+3];
   light+=ink;
   if(!hit&&ink>80)hit=255*(y+.5)/h;
   data[i]=ink;data[i+1]=Math.min(255,light*2.5/h);
   data[i+2]=hit;data[i+3]=glow[i+3];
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
 const phase=clamp(beat/(cue.length+(sequence?overlap:0)));
 const up=(lo,hi)=>fade(lo,hi,phase);
 const hold=(start,full,release,end)=>up(start,full)*(1-up(release,end));
 let power=.99+.18*audio.body[0]+.35*kick+.09*audio.body[1]+.12*snap;
 let wall=1,cold=1;
 if(scene===0){
  const lift=up(.23,.68),close=up(.84,1.);
  const angle=(-.40+.86*lift-.46*close)*(1+.17*wave+.16*kick+.13*glint);
  const wobble=.067*sweep+.027*wave+.061*pitch+.026*snap;
  const roll=(.14*hold(.10,.38,.54,.78)-.046+wobble)*tilt;
  const spread=(1.74+.27*audio.body[0]+.28*kick+.18*wave+.15*pitch)*(1-.23*Math.max(0,trend));
  gl.uniform4f(surface.motor,angle,roll+spin+orbit,spread,clamp(up(.44,.57)+.084*glint));
 }else if(scene===1){
  const lines=up(.37,.43),cross=hold(.60,.71,.825,.93);
  const wings=hold(.08,.15,.205,.29);
  const shut=1-up(.87,.97);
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
  const base=Math.min(aspect*.42,.73)*spacing;
  const depth=.83+.016*run*Math.sin(phase*Math.PI*4);
  // Reserve space for the far corners of the tilted ceiling in portrait.
  const margin=Math.min(aspect*.08,.13);
  const pitch=Math.min(.45,(aspect-base-margin)*1.52/word.length);
  const cap=Math.min(.255,pitch*.94);
  if(shaped){
   const ratio=loadScript(word,s.wordLanguage);
   const span=Math.min(.31*ratio,1.62*(aspect-base-margin));
   gl.uniform4f(surface.motor,s.wordLanguage==='ar'?-span:span,depth,span/ratio,side);
  }else gl.uniform4f(surface.motor,pitch,depth,cap,side);
  gl.uniform4f(surface.right,shaped?0:word.length,progress,head,writing);
  // Return to the opening fan across the solo loop, without a blackout.
  const reset=selected===7?up(.936,1):0;
  const violet=up(.825,.91)*(1-reset);
  const relay=hold(.416,.453,.465,.505);
  const open=1-up(.07,.145)+up(.77,.85)+.24*relay;
  const aim=.56-.93*up(.8,.922)*(1-reset)+.08*wave;
  const bars=1-up(.79,.87)*(1-reset);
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
  const aperture=(.65-.48*narrow+.1*kick)*(1-.95*up(.82,.985));
  gl.uniform4f(surface.left,spin+orbit+aim+.19*sweep+.23*pitch,aperture*(1+.24*wave+.23*kick),clamp(.32*glint+.88*hold(.56,.66,.75,.82)+.41*snap),1);
 }else{
  const cone=scene===3;
  const open=cone?up(.58,.79):1;
  const top=cone?0:selected===4?1:up(0,.32);
  const radius=cone?.86-.24*open:.62-.086*up(.45,.9);
  const fold=tilt*(.42+1.3*up(.12,.58)+.86*Math.sin(clock*1.74)+.94*sweep+pitch)+spin;
  gl.uniform4f(surface.motor,top,open,radius*(1+.067*kick+.092*sweep+.067*pitch+.024*flick),fold);
  wall=cone?1:1-up(.78,.94);
 }
 if(!sequence&&scene!==6&&scene!==7&&!reduced){
  power*=(1-up(.94,.99))*(cue.count?up(0,.035):1);
 }
 if(blink&&!reduced)power*=blink===1?.56+1.23*flash:.33+1.8*flash;
 gl.uniform4f(surface.cue,scene,weight,clock,power);
 gl.uniform4f(surface.accent,kick,wall,glint,cold);
 gl.drawArrays(gl.TRIANGLES,0,3);
}
// Blend the two live projections into the same target before the shared
// bloom pass. Both sample the same simulation, stepped just once per frame.
surface.renderScene=()=>{
 const old=show.outgoing;
 if(!old){drawCue(show,show.beat,1);return;}
 const mix=fade(0,overlap,show.beat);
 drawCue(old,old.length+show.beat,1-mix);
 gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
 drawCue(show,show.beat,mix);
 gl.disable(gl.BLEND);
 gl.blendFunc(gl.ONE,gl.ZERO);
};
if(a.drawFinishedShader)a.drawFinishedShader(surface,width,height,a,'shader-club-fog');
else surface.renderScene();
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
