(()=>{
 const V=window.PutsVFD;
 // Pack antialiased vector coverage once, including transparent guard texels.
 function atlas(cells,limit,density=3.2){
  if(cells.some(c=>!c.bounds.every(Number.isFinite)))throw Error("Invalid VFD segment bounds");
  const order=cells.slice().sort((a,b)=>b.bounds[3]-a.bounds[3]);
  let scale=density,x,y,row;
  do{
   x=y=row=0;
   for(const c of order){
    const [l,t,w,h]=c.bounds,W=Math.ceil(w*scale)+6,H=Math.ceil(h*scale)+6;
    if(x+W>limit){x=0;y+=row;row=0;}
    c.tile=[x,y,W,H];x+=W;row=Math.max(row,H);
   }
   if(y+row<=limit&&order.every(c=>c.tile[2]<=limit))break;
   scale*=.8;
  }while(scale>.05);
  const mask=document.createElement('canvas'),data=new Float32Array(cells.length*8);
  mask.width=limit;mask.height=Math.max(1,y+row);
  const ctx=mask.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=ctx.strokeStyle='white';
  cells.forEach((c,i)=>{
   const [x,y,w,h]=c.tile,l=c.bounds[0]-3/scale,t=c.bounds[1]-3/scale;
   ctx.setTransform(scale,0,0,scale,x-l*scale+c.error*.28,y-t*scale);
   c.paint(ctx);
   // Trim the quad inside its guard band. Otherwise trilinear samples
   // along its perimeter can import a neighbouring glyph from a lower mip.
   const pad=2;
   data.set([l+pad/scale,t+pad/scale,(w-pad*2)/scale,(h-pad*2)/scale,
    (x+pad)/limit,(y+pad)/mask.height,(w-pad*2)/limit,(h-pad*2)/mask.height],i*8);
  });
  return {mask,data};
 }
 const full=`out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0,1);
 }`;
 const vertex=`layout(location=0)in vec4 rect;
 layout(location=1)in vec4 tile;
 layout(location=2)in vec3 current;
 uniform vec2 plateSize,origin;
 out vec2 uv;out vec3 emission;
 void main(){
  vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);
  uv=tile.xy+tile.zw*p;emission=current;
  gl_Position=vec4(2.*(rect.xy+rect.zw*p-vec2(600,270)-origin)/plateSize,0,1);
 }`;
 const mask=`in vec3 emission;
 uniform sampler2D src;
 uniform float power;
 uniform bool closeup;
 // Reconstruct the contour of the white mask with a cubic B-spline.
 // Four hardware-filtered taps cover a 4x4 footprint without ringing.
 float coverage(vec2 p){
  vec2 size=vec2(textureSize(src,0));
  vec2 coord=p*size-.5, f=fract(coord),g=1.-f;
  vec2 a=g*g*g/6., b=(4.-6.*f*f+3.*f*f*f)/6.;
  vec2 d=f*f*f/6., c=(4.-6.*g*g+3.*g*g*g)/6.;
  vec2 lo=a+b, hi=c+d;
  vec2 left=(floor(coord)+.5-a/lo)/size;
  vec2 right=(floor(coord)+1.5+d/hi)/size;
  return mix(mix(textureLod(src,left,0.).r,textureLod(src,vec2(right.x,left.y),0.).r,hi.x),
             mix(textureLod(src,vec2(left.x,right.y),0.).r,textureLod(src,right,0.).r,hi.x),hi.y);
 }
 void main(){
  float a;
  if(closeup){
   vec2 footprint=fwidth(uv)*vec2(textureSize(src,0));
   float ratio=max(footprint.x,footprint.y);
   float v=coverage(uv);
   float aa=clamp(.78*fwidth(v),.105,.5);
   a=mix(smoothstep(.5-aa,.5+aa,v),texture(src,uv).r,smoothstep(.4,1.2,ratio));
  }else a=texture(src,uv).r;
  color=vec4(emission*power*a,a);
 }`;
 // Cascading tent filters. Each level retains linear scene values.
 const down=`uniform sampler2D src;
 void main(){
  vec2 d=.82/vec2(textureSize(src,0));
  vec3 v=texture(src,uv).rgb*4.;
  v+=texture(src,uv+d).rgb+texture(src,uv-d).rgb+
    texture(src,uv+vec2(d.x,-d.y)).rgb+texture(src,uv+vec2(-d.x,d.y)).rgb;
  color=vec4(v*.125,1);
 }`;
 const optics=`uniform sampler2D src,nearField,scatter,farField,halfField,quarterField;
 uniform float hdrBoost;
 uniform vec2 lens,smudgeSeed;
 uniform vec3 assembly; // focal plane, mesh type, stacked housing
 uniform vec4 movement;
 uniform sampler2D trace,detail,controls;
 uniform float hasControls;
 uniform vec4 cropWindow;
 uniform vec2 special;
 uniform vec3 lamp;
 uniform vec4 frame,pose,glass,light,fx;
 uniform vec2 view,plateSize,body;
 uniform vec4 face,travel,viewport;
 uniform vec2 streakAxis;
 uniform int blurPairs;
 float grain(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
 }
 float smoothGrain(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
             mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
 }
 // Gradient Perlin noise, fixed to the cover glass rather than the camera.
 vec2 gradient(vec2 p){
  float a=grain(p)*6.2831853;
  return vec2(cos(a),sin(a));
 }
 float perlin(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(gradient(i),f),dot(gradient(i+vec2(1,0)),f-vec2(1,0)),u.x),
   mix(dot(gradient(i+vec2(0,1)),f-vec2(0,1)),dot(gradient(i+1.),f-1.),u.x),u.y);
 }
 float smearMask(vec2 p){
  if(grain(smudgeSeed)<.22)return 0.;
  float residueMask=0.;
  for(int i=0;i<3;i++){
   vec2 key=smudgeSeed+float(i)*vec2(17.3,41.7);
   vec2 center=(vec2(grain(key+3.),grain(key+9.))-.5)*face.xy*1.5;
   float a=grain(key+21.)*6.2831853;
   vec2 d=p-center;
   d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
   vec2 local=d/vec2(45.+grain(key+7.)*40.,16.+grain(key+4.)*15.);
   local.x+=.3*perlin(p*.018+key);
   float envelope=1.-smoothstep(.45,1.25,length(local));
   float oil=smoothstep(-.15,.28,perlin(d*vec2(.018,.065)+key));
   residueMask=max(residueMask,envelope*oil);
  }
  return residueMask;
 }
 vec4 surface(vec2 p){
  vec4 v=texture(src,.5+(p-viewport.xy)/viewport.zw);
  if(cropWindow.z>0.){
   vec2 at=(p-cropWindow.xy)/cropWindow.zw;
   float fade=1.-smoothstep(.46,.495,max(abs(at.x),abs(at.y)));
   v=mix(v,texture(detail,at+.5),fade);
  }
  return v;
 }
 float wire(float p,float w){
  float aa=max(.001,fwidth(p));
  return (1.-smoothstep(0.,aa+w,abs(fract(p+.5)-.5)))*w/(aa+w);
 }
 // Integrate a wire across its projected thickness and the lens footprint.
 float strand(float p,float width,float coc){
  float spread=max(.001,fwidth(p))+coc;
  return (1.-smoothstep(0.,spread+width,abs(fract(p+.5)-.5)))*width/(width+spread);
 }
 float lattice(vec2 q,float coc){
  if(assembly.y<1.5)
   return strand((q.x+.39*q.y)/5.,.041,coc)+strand((q.x-.39*q.y)/5.,.041,coc);
  if(assembly.y<2.5)
   return strand(q.x/6.,.039,coc)+strand(q.y/9.,.031,coc);
  vec2 period=vec2(1.,1.73205),p=q/6.;
  vec2 a=mod(p,period)-.5*period,b=mod(p+.5*period,period)-.5*period;
  vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
  float distanceToWire=.5-max(h.x,dot(h,vec2(.5,.866025)));
  float spread=max(.001,length(fwidth(p))*.5)+coc;
  return (1.-smoothstep(0.,.026+spread,distanceToWire))*.026/(.026+spread);
 }
 float pane(vec2 p,vec2 halfSize,float radius){
  vec2 q=abs(p)-halfSize+radius;
  return min(max(q.x,q.y),0.)+length(max(q,0.))-radius;
 }
 void main(){
  vec2 size=plateSize;
  vec2 q=(uv-.5)*frame.xy*vec2(1,-1);
  // Perspective projection in fixed plate units. The glass, grid, pointer
  // and phosphor already have separate depth offsets in the optical stack.
  if(travel.w>0.){
   float c=cos(travel.z),s=sin(travel.z);
   q=mat2(c,s,-s,c)*q;
   q/=1.+.29*dot(q/frame.y,view);
  }
  q+=travel.xy;
  float real=glass.x,reflectance=glass.y,tint=glass.z,age=glass.w;
  q+=pose.z*vec2(q.y,-q.x)*.00055;
  vec2 corner=abs(q)-face.xy;
  float d=face.w>.5?max(max(corner.x,corner.y),.707107*(corner.x+corner.y+face.z)):pane(q,face.xy,face.z);
  float outside=d-body.y;
  float edge=1./max(frame.z,.05);
  if(outside>0.){color=vec4(0,0,0,1);return;}
  vec2 glassPos=q-view*3.-pose.y*vec2(.45,1.);
  vec2 eye=glassPos/size;
  float angle=dot(eye,eye);
  vec2 shift=(view*2.2+eye*3.+vec2(.67,1.1))*(1.+.16*tint)+vec2(0,pose.y-pose.x);
  vec2 plate=q-view*7.-pose.x*vec2(.32,1.);
  plate+=real*plate*angle*.004;
  float radius=length(plate);
  plate+=fx.x*plate*.0018*sin(radius*.054-fx.y);
  vec2 tex=.5+(plate-viewport.xy)/viewport.zw;
  bool macro=cropWindow.z>0.;
  vec2 grainUV=(plate+size)*3.5;
  float sand=macro?smoothGrain(grainUV):grain(floor(grainUV));
  if(travel.w>0.)sand=mix(.5,sand,.54);
  vec4 source=texture(src,tex+real*(sand-.5)*min(.23,.45*edge)/viewport.zw);
  if(macro){
   vec2 focusUV=(plate-cropWindow.xy)/cropWindow.zw;
   float fade=1.-smoothstep(.46,.495,max(abs(focusUV.x),abs(focusUV.y)));
   source=mix(source,texture(detail,focusUV+.5),fade);
  }
  vec3 fire=source.rgb;
  vec3 contact=texture(nearField,tex).rgb;
  float closeView=smoothstep(1.4,5.,frame.z);
  float focal=assembly.x+dot(uv-.5,view)*1.45;
  float blurRadius=closeView*min(1.6,abs(focal))*1.32;
  // Use the existing low-pass pyramid for a continuous circle of confusion.
  // Discrete taps on a sharp mask would repeat contours at high magnification.
  if(blurRadius>.015){
   float footprint=blurRadius*float(textureSize(src,0).x)/viewport.z;
   vec3 soft=texture(halfField,tex).rgb;
   soft=mix(soft,texture(quarterField,tex).rgb,smoothstep(1.,3.,footprint));
   soft=mix(soft,contact,smoothstep(3.,6.,footprint));
   soft=mix(soft,texture(scatter,tex).rgb,.68*smoothstep(6.,20.,footprint));
   fire=mix(fire,soft,smoothstep(.015,.18,blurRadius));
  }
  if(travel.w>1.){
   vec2 delta=streakAxis/viewport.zw;
   vec3 blur=contact;
   // Cover the same motion path with fewer samples at lower tiers.
   for(int i=1;i<=blurPairs;i++){
    vec2 offset=delta*(5.*float(i)/float(blurPairs));
    blur+=texture(nearField,tex+offset).rgb+texture(nearField,tex-offset).rgb;
   }
   fire=mix(fire,blur/float(2*blurPairs+1),travel.w-1.);
  }
  // Finger drag residue scatters only sparse portions of the outer pane.
  // The same physical mask persists through pans, zooms and audio changes.
  if(lens.y>.5){
   float residue=smearMask(glassPos);
   if(residue>.001){
    float r=.65+.55*residue;
    vec4 soft=(surface(plate+vec2(r,r))+surface(plate-vec2(r,r))
              +surface(plate+vec2(r,-r))+surface(plate+vec2(-r,r)))*.25;
    source=mix(source,soft,residue*.38);
    fire=mix(fire,mix(soft.rgb,contact,.16),residue*.46);
   }
  }
  // Sample the prefiltered emission along the lens's long axis.
  if(lens.x>.5){
   vec2 axis=vec2(.86,-.51)*2.4/viewport.zw;
   vec3 streak=vec3(0.);
   for(int i=1;i<=6;i++){
    vec2 offset=axis*float(i);
    streak+=(texture(nearField,tex+offset).rgb+texture(nearField,tex-offset).rgb)*float(7-i);
   }
   fire=mix(fire,streak/42.,.32);
  }
  vec3 haze=texture(scatter,tex).rgb;
  vec3 spill=texture(farField,tex).rgb;
  vec2 grid=plate+shift*.49;
  float coc=closeView*abs(1.-focal)*.105;
  float mesh=lattice(grid,coc);
  vec2 bevel=vec2(.045,.12)+view*.43;
  float sidewall=closeView*max(0.,lattice(grid-bevel,coc)-mesh);
  vec2 cathode=plate+shift*.92;
  float filament=strand((cathode.y+.000008*cathode.x*cathode.x)/55.,.005,abs(1.85-focal)*closeView*.014);
  float bank=wire((grid.x+44.)/88.,.007);
  float rim=abs(plate.y)-face.y+19.;
  float pin=wire(plate.x/22.,.094)*smoothstep(0.,5.,rim);
  float shadow=lattice(grid+shift*.25,coc+.04);
  float occlusion=1.-real*(.205*mesh+.36*filament+.11*bank+.082*shadow);
  float uneven=.09*sin(plate.x*.26)*sin(plate.y*.42)+.29*(sand-.5);
  if(macro){
   float relief=smoothGrain(plate*1.8+smudgeSeed);
   float granules=smoothGrain(grainUV+vec2(.42,.17))-sand;
   uneven+=closeView*(1.-smoothstep(.12,1.,blurRadius))*(.34*(relief-.5)+.41*granules);
  }
  fire*=max(0.,occlusion)*(1.+real*uneven);
  vec3 dark=vec3(.0014,.00225,.0026)+min(source.a,1.)*vec3(.0045,.0074,.0072);
  dark+=real*(vec3(.002,.003,.0028)*(mesh+bank)+vec3(.008,.005,.002)*pin+vec3(.006,.002,.001)*filament);
  vec3 ghost=texture(src,tex+shift/viewport.zw).rgb*.037+texture(src,tex-shift*2.3/viewport.zw).rgb*.012;
  float fresnel=.043+.115*angle;
  vec3 trans=exp(-vec3(.52,.19,.24)*tint*(1.+angle*.42));
  vec3 c=dark+fire+reflectance*ghost*(.77+5.*fresnel)*trans;
  c+=real*sidewall*(vec3(.021,.025,.031)+.18*contact);
  c+=light.x*(.16*contact+.062*haze+.036*spill+vec3(.035,.005,.002)*haze.bgr);
  c+=real*(.017*contact*(mesh+bank)+.021*spill);
  // Light caught on unpowered phosphor is localized to the coated surface.
  float unlit=min(1.,source.a)*(1.-smoothstep(.01,.3,max(fire.r,max(fire.g,fire.b))*light.y));
  c+=real*unlit*(.21*contact+.09*haze+.032*spill);
  // Cool electroluminescent sheet behind the anodes, under the smoked glass.
  if(fx.w>0.){
   float diffusion=.94-.42*angle+.055*sin(plate.y*.031+plate.x*.009)+.06*(sand-.5);
   vec2 sheet=plate/face.xy;
   float lampX=abs(sheet.x)-.88;
   float lamps=exp(-7.*lampX*lampX-2.*sheet.y*sheet.y);
   diffusion*=.74+.59*lamps+.09*sin(sheet.y*4.+sheet.x*2.)-.12*age*sheet.x;
   float mask=1.-.51*min(source.a,1.);
   c+=lamp*.31*fx.w*fx.w*diffusion*occlusion*mask;
  }
  if(special.x>.5){
   vec2 pos=(plate+vec2(340.,0.))/336.;
   float dist=length(pos)*2.;
   vec3 phosphor=lamp*vec3(.55,1.,.21);
   float beam=texture(trace,.5+pos*(1.+.025*dist*dist)).r;
   c+=phosphor*(.021+.024*(1.-dist)+beam*special.x*.83)*(1.-smoothstep(.94,1.,dist));
  }
  if(special.y>.5){
   vec2 p=plate/face.xy;
   float bulbs=exp(-4.*p.y*p.y-12.*pow(abs(abs(p.x)-.88),2.));
   float transmission=1.-.88*smoothstep(.025,.58,max(fire.r,max(fire.g,fire.b))*light.y);
   vec3 lcd=lamp*vec3(1.,.77,.45)*(.52+.26*bulbs+.23*fx.w-.1*p.y*p.y);
   c=lcd*transmission*(.995+.021*(sand-.5)-.085*min(source.a,1.));
   fire=vec3(0.);
  }
  if(movement.z>0.){
   bool paper=movement.z<1.5;
   vec2 local=plate-vec2(plate.x<0.?-280.:280.,0.);
   float well=pane(local,vec2(264.,face.y-14.),7.);
   float shade=1.-.72*exp(min(0.,well)*.058);
   float lightPool=.77+.19*cos(local.x*.018)+.13*cos(local.y*.021)-.001*local.y;
   vec3 stock=mix(vec3(.85,.58,.31),lamp,.32)*(.68+.32*movement.w)*lightPool;
   stock+=lamp*fx.w*.46;
   stock*=.95+.10*sand-.08*age;
   float ink=clamp(source.a,0.,1.);
   vec2 arm=local-vec2(0.,112.)-view*2.;
   float a=((plate.x<0.?movement.x:movement.y)-.5)*1.62;
   vec2 axis=vec2(sin(a),-cos(a)),normal=vec2(-axis.y,axis.x);
   float reach=dot(arm,axis),across=dot(arm,normal);
   float tip=1.-smoothstep(237.,239.,reach);
   float width=mix(1.52,.48,smoothstep(14.,239.,reach))+.98*(1.-smoothstep(29.,53.,reach));
   float needle=(1.-smoothstep(width,width+edge,abs(across)))*tip*step(-17.,reach);
   float shadowLine=exp(-abs(across-3.-reach*.009)*.53)*tip*step(0.,reach);
   vec3 base=paper?mix(stock,vec3(.014,.009,.007),ink):c;
   if(paper){
    if(local.x>max(0.,-arm.y*.42))base=mix(base,vec3(.46,.023,.009),ink);
    if(local.y>58.&&local.x>140.)base=mix(base,c,ink);
    base+=.032*contact;
    fire=vec3(0.);
   }
   base*=shade*(1.-.42*shadowLine);
   vec3 enamel=paper?vec3(.006,.005,.004):vec3(.87,.28,.052);
   enamel+=vec3(.063,.054,.042)*exp(-abs(across+.71*width)*3.);
   base=mix(base,enamel,needle);
   // Recessed bearing with a conical collar and a slotted brass fastener.
   float hub=length(arm);
   base*=1.-.47*(1.-smoothstep(13.,24.,length(arm-vec2(2.,4.))));
   float lambert=clamp(.47-dot(arm,vec2(.021,.037)),0.,1.);
   float bevel=exp(-abs(hub-16.)*1.4)+.56*exp(-abs(hub-12.));
   vec3 collar=vec3(.77,.81,.82)*(.009+.031*lambert+.21*lambert*bevel);
   float slot=max(abs(dot(arm,vec2(.62,.785)))-.48,abs(dot(arm,vec2(-.785,.62)))-3.6);
   vec3 brass=vec3(.37,.26,.13)*(.26+.72*lambert+.31*sin(arm.y*.7+arm.x*.3));
   brass*=.1+.9*smoothstep(-.4,.4,slot);
   collar=mix(brass,collar,smoothstep(4.2,5.2,hub));
   base=mix(base,collar,1.-smoothstep(16.,16.+edge,hub));
   c=mix(base,vec3(.003)+.034*exp(-abs(well-3.)),smoothstep(-edge,edge,well));
  }
  c*=trans;
  // A soft strip light reflected in the front surface, in viewer coordinates.
  float stripe=eye.y+.33+eye.x*.41+.35*view.y+.13*view.x;
  float room=(.014+.085*smoothstep(.005,.018,stripe)*(1.-smoothstep(.02,.22,stripe)))*fresnel;
  // Defocused window with mullions, fixed in the surrounding room.
  vec2 windowUV=eye+view*vec2(.72,.54)+vec2(.19,.3);
  windowUV.y+=.26*windowUV.x;
  float skylight=1.-smoothstep(-.044,.063,pane(windowUV,vec2(.285,.105),.018));
  room+=skylight*(.003+.006*smoothstep(.0,.045,abs(abs(windowUV.x)-.091)));
  float dust=grain(floor(glassPos*1.6));
  float marks=step(.9988,dust)+.32*step(.999,grain(vec2(floor(glassPos.x/32.),floor(3.*glassPos.y+.29*glassPos.x))));
  if(macro){
   // Isolated grains on the outer glass have round, subpixel-filtered silhouettes.
   float r=length(fract(glassPos*1.6)-.5);
   float cluster=smoothGrain(glassPos*.022+smudgeSeed);
   marks=step(.9999-.005*cluster*cluster,dust)*(1.-smoothstep(.035,.31+edge,r));
  }
  c+=reflectance*vec3(.74,.88,1.)*(room+age*marks*(.038+dot(haze,vec3(.16))));
  if(age>.05&&closeView>0.){
   vec2 cell=glassPos/132.+smudgeSeed;
   float seed=grain(floor(cell));
   vec2 local=(fract(cell)-.5)*132.;
   float scratch=step(.88,seed)*(1.-smoothstep(6.,38.,abs(local.x)))*
    (1.-smoothstep(.02,.115+edge,abs(local.y+local.x*(seed-.56)+.001*local.x*local.x)));
   c=mix(c,contact*.65+vec3(.083,.09,.095)*reflectance,min(1.,scratch*age*closeView));
  }
  if(age>.3){
   vec2 grainPos=glassPos*.54;
   float dirt=grain(floor(grainPos));
   float fleck=(1.-smoothstep(.12,.48,length(fract(grainPos)-.5)))*step(.993,dirt);
   float film=.5+.25*sin(glassPos.x*.043+sin(glassPos.y*.058))+.25*cos(glassPos.y*.036);
   float soil=min(1.,age-.3)*real;
   c*=1.-soil*(.085*film+.38*fleck);
   c+=soil*(.013*film*spill+fleck*(vec3(.032,.028,.02)+.24*haze));
  }
  // Edge light collected from the nearest strip of phosphor. A long
  // scattering path carries some of the light through the dark bezel.
  vec2 edgeUV=clamp(tex,vec2(.11,.23),vec2(.89,.77));
  vec3 bounced=texture(farField,edgeUV).rgb*trans;
  float gasket=exp(-abs(d+5.)*.16);
  c+=real*(.022*spill+bounced*(.012+.065*gasket)*smoothstep(-68.,-6.,d));
  float inner=smoothstep(-9.,0.,d);
  c*=1.-inner*.75;
  // A recessed rubber seal, machined lip and a separate face material.
  if(d>-edge){
   float depth=d/max(body.y,1.);
   float lip=exp(-abs(d-2.)*1.1)+.48*exp(-abs(d-6.)*.93);
   float rail=exp(-abs(outside+2.5)*.86);
   float key=.63-.55*eye.y+.23*sin(eye.x*5.+view.x);
   float speck=grain(floor(q*1.7))-.5;
   float brushed=grain(floor(q*vec2(.025,2.3)))-.5;
   vec3 base=vec3(.023,.026,.027)*(1.+brushed*.73+speck*.14);
   float shine=.065;
   if(body.x==2.){
    float y=q.y+.013*q.x+2.3*sin(q.x*.024+q.y*.05)+sin(q.x*.041);
    float rings=sin(y*.71+1.3*sin(y*.19)+.4*sin(y*1.5));
    base=vec3(.046,.018,.008)*(.83+.16*rings+.28*brushed+.13*speck);
    shine=.033;
   }else if(body.x==3.){
    base=vec3(.015,.016,.018)*(1.+.28*speck);
    shine=.023;
   }else if(body.x==4.){
    base=vec3(.004,.008,.011)+bounced*.035+room*vec3(.56,.86,1.);
    shine=.088;
   }else if(body.x==5.){
    base=vec3(.012,.022,.024)*(1.+.16*speck);
    shine=.044;
   }
   vec3 metal=base*(.53+.65*key)*smoothstep(4.,9.,d);
   metal+=shine*key*(lip+.6*rail)+real*bounced*(.015+.073*lip)*exp(-d*.075);
   if(body.x!=4.&&body.y>25.&&face.z<50.){
    vec2 bolt=abs(q)-face.xy-body.y*.39;
    float r=length(bolt);
    metal=mix(metal,vec3(.009+.024*smoothstep(-4.,4.,bolt.y)),1.-smoothstep(4.,5.,r));
    metal+=.035*exp(-abs(r-5.)*1.8);
    metal*=1.-.86*(1.-smoothstep(.45,1.1,min(abs(bolt.x),abs(bolt.y))))*(1.-smoothstep(2.,3.,r));
   }
   if(hasControls>.5 && q.y>face.y && abs(q.x)<face.x){
    vec2 panelUV=vec2(.5+.5*q.x/face.x,(q.y-face.y)/body.y);
    vec4 part=texture(controls,panelUV);
    metal=mix(metal,part.rgb*part.rgb*(.63+.32*key),part.a);
   }
   c=mix(c,metal*frame.w,smoothstep(-edge,edge,d));
  }
  if(assembly.z>.5){
   // Trilogy: two recessed separators between the three independent readouts.
   vec2 rail=q+vec2(0.,270.);
   rail.y=abs(rail.y-284.)-92.;
   float band=abs(rail.y);
   vec2 cap=vec2(mod(rail.x+28.,56.)-28.,rail.y);
   float button=pane(cap,vec2(21.,6.),2.);
   float row=1.-smoothstep(133.,135.,abs(rail.x));
   vec3 fascia=vec3(.008,.009,.011)+.013*exp(-abs(rail.y+10.));
   fascia+=row*(1.-smoothstep(-edge,edge,button))*(.036-.003*cap.y+.092*exp(-abs(cap.y+5.)));
   c=mix(c,fascia,1.-smoothstep(11.-edge,11.+edge,band));
  }
  c*=1.-smoothstep(-edge*1.4,0.,outside);
  c*=light.y*(1.+fx.z*.42);
  // Reserve extended luminance for lit phosphor. Keep the glass, spill
  // and housing at their original exposure, including in SDR.
  if(light.w>.5 && hdrBoost>.5){
   float emission=max(fire.r,max(fire.g,fire.b))*light.y;
   float core=smoothstep(.18,1.45,emission)*min(source.a,1.);
   c*=1.+.44*(light.z-1.)*core;
  }
  if(travel.w>0.){
   float side=dot(uv-.5,view);
   float peripheral=smoothstep(.17,.73,length(uv-.5)+abs(side)*.45);
   c=mix(c,contact*trans*light.y*.75+dark*light.y,.24*peripheral*(1.-smoothstep(-10.,0.,d)));
   c*=1.-.54*max(0.,travel.w-1.);
  }
  float peak=max(c.r,max(c.g,c.b)),ceiling=light.z;
  // One shoulder for all channels keeps the phosphor hue intact.
  c/=pow(1.+pow(peak/ceiling,1.65),1./1.65);
  vec3 sdr=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  color=vec4(light.w>.5?sqrt(c/8.):sdr,1.);
 }`;
 V.renderer=(cells,hardware)=>{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl)throw Error('VFD requires WebGL 2');
  const T=gl.TEXTURE_2D,B=gl.ARRAY_BUFFER,F=gl.FRAMEBUFFER;
  const floating=!!gl.getExtension('EXT_color_buffer_float');
  function program(v,f){
   const p=gl.createProgram();
   for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'in vec2 uv;out vec4 color;\n'+f]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
    gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const loc={};
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const k=gl.getActiveUniform(p,i).name;loc[k]=gl.getUniformLocation(p,k);
   }
   return {p,...loc};
  }
  const emit=program(vertex,mask),downsample=program(full,down),finish=program(full,optics);
  function texture(){
   const t=gl.createTexture();gl.bindTexture(T,t);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,k,gl.LINEAR);
   return t;
  }
  const limit=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  // Separate CRT surface. Rasterize stereo sum/difference with phosphor decay.
  // Each layout keeps functional groups together. Draw only on changes of model or seed.
  const families={
   deck:['REW','PLAY','PAUSE','STOP','FF','EJECT'],
   tuner:['BAND','TUNE −','TUNE +','MEMORY','1','2','3','4'],
   receiver:['INPUT','BASS','TREBLE','BALANCE','MUTE','VOLUME'],
   azure:['EQ','BYPASS','RANGE','PEAK HOLD','RESET'],
   prototype:['MODE','RANGE','PEAK HOLD','RESET'],
   stereo:['RANGE','PEAK HOLD','RESET']
  };
  const panelTexture=texture();
  gl.texImage2D(T,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  let panelKey;
  function bindControls(o,seed,width,height){
   const labels=families[o.id],enabled=!!(labels&&height>=30&&o.controls);
   gl.activeTexture(gl.TEXTURE6);gl.bindTexture(T,panelTexture);
   gl.uniform1i(finish.controls,6);gl.uniform1f(finish.hasControls,+enabled);
   if(!enabled)return;
   const key=o.id+'/'+seed;
   if(panelKey===key)return;
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   const scale=Math.min(3,Math.floor(limit/width));
   canvas.width=width*scale;canvas.height=height*scale;
   ctx.scale(scale,scale);
   const style=Math.abs(seed|0)%3;
   const pitch=Math.min(86,(width-160)/labels.length);
   const y=height*.65;
   ctx.textAlign='center';ctx.font='bold 8px Arial';
   for(const [i,label] of labels.entries()){
    const x=width*.5+(i-(labels.length-1)/2)*pitch;
    ctx.fillStyle='#8a9294';ctx.fillText(label,x,height*.33);
    const dial=o.id==='receiver'&&label!=='MUTE';
    const h=dial?(label==='VOLUME'?17:14):10+style;
    const w=dial?h:Math.min(46+style*5,pitch-9);
    const r=dial?h*.5:1+style;
    const contour=(pad,dy,fill)=>{
     ctx.beginPath();ctx.roundRect(x-w/2-pad,y-h/2-pad+dy,w+2*pad,h+2*pad,r+pad);
     ctx.fillStyle=fill;ctx.fill();
    };
    contour(1.7,.8,'#08090b');
    const finish=ctx.createLinearGradient(x,y-h/2,x+(dial?h*.44:0),y+h/2);
    finish.addColorStop(0,'#818688');finish.addColorStop(.18,'#34383d');finish.addColorStop(1,'#16181b');
    contour(0,0,finish);
    if(dial){ctx.fillStyle='#a6adad';ctx.fillRect(x-.7,y-h*.42,1.4,h*.27);}
    if(label==='PEAK HOLD'||label==='MUTE'){
     ctx.beginPath();ctx.arc(x-w*.36,y,1.65,0,Math.PI*2);ctx.fillStyle='#632d20';ctx.fill();
    }
   }
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
   gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   panelKey=key;
  }
  const beamMap=texture();
  gl.texImage2D(T,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,null);
  let scope;
  function sweep(a,dt,calm,resolution){
   if(scope?.canvas.width!==resolution){
    const screen=document.createElement('canvas');
    screen.width=screen.height=resolution;
    scope=screen.getContext('2d',{alpha:false});scope.scale(resolution/512,resolution/512);
   }
   const l=a.stereo?.left?.waveform||a.waveform,r=a.stereo?.right?.waveform||l;
   scope.shadowBlur=0;scope.shadowColor='transparent';
   scope.fillStyle='rgba(0,0,0,'+(1-Math.exp(-dt/(calm?.26:.095)))+')';
   scope.fillRect(0,0,512,512);
   if(l?.length&&r?.length){
    scope.beginPath();
    const n=Math.min(l.length,r.length,1024);
    for(let i=0;i<n;i++){
     const left=l[i],right=r[(i+(l===r?Math.floor(n*.11):0))%n];
     const x=left-right,y=left+right,gain=229/Math.max(1,Math.hypot(x,y));
     scope.lineTo(256+x*gain,256-y*gain);
    }
    scope.strokeStyle=calm?'#529652':'#b7ffb7';
    scope.lineWidth=2.2;scope.shadowBlur=6*resolution/512;scope.shadowColor='#bfffbd';scope.stroke();
   }
   gl.texImage2D(T,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,scope.canvas);
  }
  const vao=gl.createVertexArray();
  let coverage=texture(),spare,prepared;
  const buffer=gl.createBuffer(),current=gl.createBuffer();
  let crop=null,indices=null,stream=null;
  function replace(next,hw){
   cells=next;hardware=hw;scope=null;crop=undefined;
  }
  function fillMask(target,packed){
   const bitmap=packed.mask;
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,target);
   // White canvas masks store subpixel coverage in alpha. Unpremultiplied
   // red would turn even a 1% covered pixel into a fully lit texel.
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   gl.texImage2D(T,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,bitmap);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.texParameteri(T,gl.TEXTURE_MAX_LEVEL,1);gl.generateMipmap(T);
   gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   bitmap.width=bitmap.height=1;
  }
  function framing(point,face,aspect,o,shot=o.camera?.shot??0){
   if(!point)return null;
   const [gw,gh]=face;
   // The entire path and its halo fit the same texture throughout the shot.
   const span=V.shotSpan(point,face,shot)*Math.max(.85,Math.min(1.2,1.78/aspect));
   // Retain the entire unzoomed shot so a pointer pan never outruns the atlas.
   const height=span/(o.magnify*Math.min(1,o.zoom));
   const dx=point.dx||0,dy=point.dy||0;
   const reach=2*(point.r||0);
   const cw=Math.ceil(height*aspect*1.68+height*.35+100+Math.abs(dx)+reach);
   const ch=Math.ceil(height*1.65+height*aspect*.29+100+Math.abs(dy)+reach);
   const region=cw*ch<gw*gh?[point.x-600+dx/2,point.y-270+dy/2,cw,ch]:null;
   return {region,span};
  }
  function build(next,region,target){
   let visible=next,offsets=null;
   if(region){
    const [cx,cy,w,h]=region;
    offsets=[];
    visible=next.filter(({bounds:[x,y,dx,dy]},i)=>{
     if(x>600+cx+w/2||x+dx<600+cx-w/2||y>270+cy+h/2||y+dy<270+cy-h/2)return false;
     offsets.push(i*3);return true;
    });
   }
   const packed=atlas(visible,limit,region?9:3.2);
   fillMask(target,packed);
   return {cells:next,region,data:packed.data,offsets};
  }
  function warm(next,point,face,o){
   if(gl.isContextLost())return;
   const region=framing(point,face,canvas.width/canvas.height,o,(o.camera?.shot??0)+1)?.region??null;
   spare??=texture();
   prepared=build(next,region,spare);
  }
  function sameRegion(a,b){
   return a===b||a&&b&&a.every((v,i)=>v===b[i]);
  }
  function upload(region){
   crop=region;
   let packed;
   if(prepared?.cells===cells&&sameRegion(region,prepared.region)){
    [coverage,spare]=[spare,coverage];
    packed=prepared;prepared=null;
   }else packed=build(cells,region,coverage);
   const {data,offsets}=packed;
   indices=offsets;
   stream=indices?new Float32Array(indices.length*3):null;
   gl.bindBuffer(B,buffer);gl.bufferData(B,data,gl.STATIC_DRAW);
  }
  replace(cells,hardware);gl.bindVertexArray(vao);gl.bindBuffer(B,buffer);
  for(let i=0;i<3;i++){
   if(i===2)gl.bindBuffer(B,current);
   gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);
   gl.vertexAttribPointer(i,i===2?3:4,gl.FLOAT,false,i===2?12:32,i===1?16:0);
  }
  gl.bindVertexArray(null);
  const levels=Array.from({length:7},()=>({t:texture(),fb:gl.createFramebuffer()}));
  // The light pyramid stays anchored to the rack. Render only the sharp
  // foreground again in a smaller window that moves with the macro lens.
  const focus={t:texture(),fb:gl.createFramebuffer()};
  function resizeTarget(l,w,h){
   if(l.w===w&&l.h===h)return;
   l.w=w;l.h=h;
   gl.bindTexture(T,l.t);
   gl.texImage2D(T,0,floating?gl.RGBA16F:gl.RGBA8,l.w,l.h,0,gl.RGBA,floating?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
   gl.bindFramebuffer(F,l.fb);gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,l.t,0);
   if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('VFD framebuffer incomplete');
  }
  let width=0,ratio=0;
  function allocate(w){
   width=w;
   for(const l of levels){
    resizeTarget(l,w,Math.ceil(w*ratio));w=Math.ceil(w/2);
   }
  }
  gl.useProgram(finish.p);
  ['src','nearField','scatter','farField'].forEach((k,i)=>gl.uniform1i(finish[k],i));
  const hdr=V.presenter(canvas);
  let vx=0,vy=0,lastFrame;
  const panX={target:0,lead:0,value:0},panY={target:0,lead:0,value:0};
  function followPan(axis,pointer,dt,zoom,calm){
   if(zoom<=1){axis.target=axis.lead=axis.value=0;return;}
   if(Number.isFinite(pointer))axis.target=Math.max(-1,Math.min(1,(pointer-.5)/.46));
   if(calm){axis.lead=axis.value=axis.target;return;}
   // Exact critically damped response, independent of refresh rate.
   const t=dt/(.09+.025*(zoom-1)),decay=Math.exp(-t);
   const offset=axis.lead-axis.target;
   axis.value=axis.target+(axis.value-axis.target+t*offset)*decay;
   axis.lead=axis.target+offset*decay;
  }
  // Invert the same screen-to-plate projection used by the shader. This also
  // accounts for the viewing angle and parallax during a moving shot.
  function pick(nx,ny){
   if(!lastFrame)return null;
   const {fw,fh,cx,cy,roll,eyeX,eyeY,moving,plateOffset,chassis}=lastFrame;
   const x=(nx-.5)*fw,y=(ny-.5)*fh;
   const u=x*Math.cos(roll)-y*Math.sin(roll),v=x*Math.sin(roll)+y*Math.cos(roll);
   const z=moving?1+.29*(u*eyeX+v*eyeY)/fh:1;
   const qx=cx+u/z,qy=cy+v/z;
   return [600+qx+chassis*qy*.00055-eyeX*7-plateOffset*.32,
           270+qy-chassis*qx*.00055-eyeY*7-plateOffset];
  }
  return {canvas,gl,floating,hdr,replace,warm,pick,dispose(){
   hdr.dispose();canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
  },render(p,a,f,o,dt){
   const w=Math.max(1,Math.round(p.width*o.scale)),h=Math.max(1,Math.round(p.height*o.scale));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   const [gw,gh,radius,margin,finishId,cut=0]=o.face;
   const rim=o.casing>0?margin:0,sw=gw+28,sh=gh+28;
   const camera=o.camera,macro=camera?.point;
   const fit=o.zoom*Math.min(w/(gw+2*rim+44),h/(gh+2*rim+44));
   let z=fit,cx=0,cy=0,roll=0,eyeX=0,eyeY=0,blur=0,dir=1,dy=0;
   let region=null;
   const moving=!!camera&&!o.calm;
   if(moving){
    const {shot,pass,progress}=camera;
    const t=progress*progress*(3-2*progress),phase=t-.5;
    const aspect=w/h,hand=shot%2?1:-1;
    if(macro){
     const detail=framing(macro,o.face,aspect,o);
     region=detail.region;
     const {x,y,bearing,r,dx=0,dy=0}=macro;
     const path=camera.tracking??(.12+.76*t);
     const pan=bearing*Math.PI/180+(Math.floor(shot/6)%2?Math.PI:0);
     const pace=Math.min(1,detail.span/(220*o.magnify));
     const orbit=phase*2*pace;
     const push=1+hand*phase*.39*pace;
     z=Math.max(fit,h*o.magnify*o.zoom/(detail.span*push));
     const travel=Math.min(w,h)/z*phase*.31*pace;
     cx=x-600+dx*path+travel*Math.cos(pan);
     cy=y-270+dy*path+travel*Math.sin(pan);
     if(r){
      const angle=macro.start+macro.sweep*path;
      cx+=r*Math.cos(angle);cy+=r*Math.sin(angle);
     }
     // Keep the broader composition inside the instrument, including
     // nearby components rather than empty glass beyond the aperture.
     const padX=Math.min(gw/2,w/z*.43),padY=Math.min(gh/2,h/z*.43);
     cx=Math.max(-gw/2+padX,Math.min(gw/2-padX,cx));
     cy=Math.max(-gh/2+padY,Math.min(gh/2-padY,cy));
     roll=.058*Math.sin(pan+.8)+.048*hand*orbit;
     eyeX=.27*Math.cos(pan)*orbit+.09*hand;
     eyeY=.18*Math.sin(pan)*orbit-.06*hand;
    }else{
     // Re-establish the whole instrument between runs of detail shots.
     z=fit*(1+.13*t);
     roll=.026*hand*(2*t-1);
     eyeX=.18*hand*(2*t-1);eyeY=.06*Math.sin(Math.PI*t);
    }
    const fw=w/z,fh=h/z;
    if(pass){
     const n=shot+(pass===1?0:-1);
     dir=n%2?-1:1;dy=[.21,-.55,.68,-.12][n%4];
     const u=camera.elapsed/camera.span;
     blur=Math.pow(pass===1?u:1-u,2);
     const shift=(pass===1?1:-1)*blur;
     cx+=dir*fw*.29*shift;cy+=dy*fh*.36*shift;
     roll+=.09*shift;
    }
   }
   const pointer=a.mouse?.inside?a.mouse:null;
   followPan(panX,pointer?.nx,dt,o.zoom,o.calm);
   followPan(panY,pointer?.ny,dt,o.zoom,o.calm);
   if(o.zoom>1){
    // Stay within the original shot in macro mode and within the housing otherwise.
    const fw=w/z,fh=h/z;
    const rangeX=Math.max(0,(gw+2*rim-fw)/2);
    const rangeY=Math.max(0,(gh+2*rim-fh)/2);
    const reachX=macro?Math.min(rangeX,fw*(o.zoom-1)/2):rangeX;
    const reachY=macro?Math.min(rangeY,fh*(o.zoom-1)/2):rangeY;
    const x=cx+panX.value*reachX,y=cy+panY.value*reachY;
    cx+=(1-blur)*(Math.max(-rangeX,Math.min(rangeX,x))-cx);
    cy+=(1-blur)*(Math.max(-rangeY,Math.min(rangeY,y))-cy);
   }
   if(!sameRegion(crop,region))upload(region);
   const [ox,oy,rw,rh]=region||[0,0,sw,sh];
   // Keep render targets stable while the camera travels. Respect the height
   // limit too, especially for a portrait macro of a tall meter.
   const desired=macro?Math.min(4096,Math.max(1280,w*1.75)):
    moving?Math.min(3584,Math.max(1536,w*1.6)):sw*z;
   const target=Math.min(limit,Math.floor(limit*rw/rh),Math.max(768,Math.ceil(desired/64)*64));
   gl.activeTexture(gl.TEXTURE0);
   if(width!==target||ratio!==rh/rw){ratio=rh/rw;allocate(target);}
   const detailScale=Math.min(1.42,limit/Math.max(w,h),Math.sqrt(9000000/(w*h)));
   if(macro)resizeTarget(focus,Math.ceil(w*detailScale),Math.ceil(h*detailScale));
   const active=hdr.ready(a.directWebGL&&floating&&!o.sdr);
   const ease=-Math.expm1(-dt/.27);
   vx+=((!o.calm&&a.mouse?.inside?a.mouse.nx-.5:0)-vx)*ease;
   vy+=((!o.calm&&a.mouse?.inside?a.mouse.ny-.5:0)-vy)*ease;
   gl.bindFramebuffer(F,levels[0].fb);gl.viewport(0,0,width,levels[0].h);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.bindVertexArray(vao);gl.useProgram(emit.p);
   gl.bindTexture(T,coverage);gl.bindBuffer(B,current);
   if(indices){
    const rgb=hardware.output;
    for(let j=0;j<indices.length;j++){
     const i=indices[j];stream[j*3]=rgb[i];stream[j*3+1]=rgb[i+1];stream[j*3+2]=rgb[i+2];
    }
   }
   gl.bufferData(B,indices?stream:hardware.output,gl.STREAM_DRAW);
   gl.uniform2f(emit.plateSize,rw,rh);gl.uniform2f(emit.origin,ox,oy);
   gl.uniform1i(emit.closeup,0);
   gl.uniform1f(emit.power,o.power*(floating?1:.125));
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,indices?indices.length:cells.length);
   let dw=0,dh=0,fx=0,fy=0;
   if(macro){
    // Guard the rotated frustum and optical displacement. Quantize the
    // origin to texels so slow pans never rephase the focus grid.
    const aspect=w/h,turn=Math.abs(Math.sin(roll));
    const guard=1.09/Math.max(.58,1-.16*(Math.abs(eyeX)*aspect+Math.abs(eyeY)));
    dw=(w+h*turn)/z*guard+8;
    dh=(h+w*turn)/z*guard+8;
    fx=Math.round((cx-7*eyeX)*focus.w/dw)*dw/focus.w;
    fy=Math.round((cy-7*eyeY)*focus.h/dh)*dh/focus.h;
    gl.bindFramebuffer(F,focus.fb);gl.viewport(0,0,focus.w,focus.h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(emit.plateSize,dw,dh);gl.uniform2f(emit.origin,fx,fy);
    gl.uniform1i(emit.closeup,1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,indices?indices.length:cells.length);
   }
   gl.disable(gl.BLEND);gl.bindVertexArray(null);
   gl.useProgram(downsample.p);
   const m=macro?2:width<1450?0:width<2650?1:2;
   for(let i=1;i<=5+Math.min(1,m);i++){
    const l=levels[i];
    gl.bindFramebuffer(F,l.fb);gl.viewport(0,0,l.w,l.h);
    gl.bindTexture(T,levels[i-1].t);gl.drawArrays(gl.TRIANGLES,0,3);
   }
   gl.bindFramebuffer(F,null);gl.viewport(0,0,w,h);gl.useProgram(finish.p);

   [0,1+m,3+m,5+Math.min(1,m)].forEach((n,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(T,levels[n].t);
   });
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(T,levels[1].t);gl.uniform1i(finish.halfField,7);
   gl.activeTexture(gl.TEXTURE8);gl.bindTexture(T,levels[2].t);gl.uniform1i(finish.quarterField,8);
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(T,macro?focus.t:levels[0].t);
   gl.uniform1i(finish.detail,5);
   bindControls(o,a.seed??1337,gw,rim);
   gl.uniform4f(finish.cropWindow,fx,fy,dw,dh);
   const s=hardware.springs;
   gl.uniform2f(finish.plateSize,sw,sh);
   gl.uniform4f(finish.face,gw/2,gh/2,radius,cut);
   gl.uniform2f(finish.body,o.material||finishId,rim);
   gl.uniform4f(finish.frame,w/z,h/z,z,o.casing);
   gl.uniform4f(finish.pose,s[0][2],s[1][2],s[2][2],0);
   lastFrame={fw:w/z,fh:h/z,cx,cy,roll,moving,eyeX:moving?eyeX:vx,eyeY:moving?eyeY:vy,
    plateOffset:s[0][2],chassis:s[2][2]};
   gl.uniform2f(finish.view,lastFrame.eyeX,lastFrame.eyeY);
   gl.uniform4f(finish.viewport,ox,oy,rw,rh);
   gl.uniform4f(finish.travel,cx,cy,roll,moving?1+blur:0);
   gl.uniform1i(finish.blurPairs,2+(a.shaderTier??3));
   gl.uniform2f(finish.streakAxis,dir*blur*w/z*.024,dy*blur*h/z*.024);
   gl.uniform4f(finish.glass,o.real,o.reflections,o.tint,o.age);
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(T,beamMap);
   if(o.scope)sweep(a,dt,o.calm,macro?1536:moving?1024:512);
   gl.uniform1i(finish.trace,4);
   gl.uniform2f(finish.special,o.scope?Math.max(.51,o.power):0,+o.lcd);
   gl.uniform4f(finish.movement,hardware.needles[0],hardware.needles[1],o.instrument,hardware.temperature);
   gl.uniform3fv(finish.lamp,o.palette?.[0]||(o.instrument===1||o.lcd?V.colors.gold:V.colors.mint));
   const rack=moving&&macro?Math.sin(Math.PI*camera.progress)**4:0;
   gl.uniform3f(finish.assembly,o.focus?o.focus-1:rack,o.mesh,+(o.id==='trilogy'));
   gl.uniform2f(finish.lens,o.astigmatism,o.glassBlur);
   gl.uniform2f(finish.smudgeSeed,(a.seed??1337)%997,V.models.indexOf(o.id)*13.7+19.);
   gl.uniform1f(finish.hdrBoost,o.boost);
   gl.uniform4f(finish.light,o.bloom,o.exposure*(floating?1:8),active?o.headroom:1,+active);
   gl.uniform4f(finish.fx,Math.min(.035,o.wave*.035)*f.pulse,f.time*9,Math.min(.06,o.burst*.06)*f.pulse,o.backlight);
   gl.drawArrays(gl.TRIANGLES,0,3);
   const out=active?hdr.show():canvas;
   if(active&&out===canvas){
    gl.uniform4f(finish.light,o.bloom,o.exposure,1,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
   }
   if(a.directWebGL&&a.presentWebGL){
    (out===canvas?hdr.canvas:canvas).remove();a.presentWebGL(out);
   }else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
   return out===hdr.canvas;
  }};
 };
})();
