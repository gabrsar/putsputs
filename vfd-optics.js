(()=>{
 const V=window.PutsVFD;
 // Pack antialiased vector coverage once, including transparent guard texels.
 function atlas(cells,limit,density=3.2){
  if(cells.some(c=>!c.bounds.every(Number.isFinite)))throw Error("Invalid VFD segment bounds");
  const order=cells.slice().sort((a,b)=>b.bounds[3]-a.bounds[3]);
  let scale=density,x,y,row,guard;
  do{
   guard=3+Math.ceil(.33*scale);
   x=y=row=0;
   for(const c of order){
    const [l,t,w,h]=c.bounds,W=Math.ceil(w*scale)+guard*2,H=Math.ceil(h*scale)+guard*2;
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
   const [x,y,w,h]=c.tile,l=c.bounds[0]-guard/scale,t=c.bounds[1]-guard/scale;
   ctx.setTransform(scale,0,0,scale,x-l*scale+c.error*.28,y-t*scale);
   c.paint(ctx);
   // Trim the quad inside its guard band. Otherwise trilinear samples
   // along its perimeter can import a neighbouring glyph from a lower mip.
   const pad=2;
   data.set([l+pad/scale,t+pad/scale,(w-pad*2)/scale,(h-pad*2)/scale,
    (x+pad)/limit,(y+pad)/mask.height,(w-pad*2)/limit,(h-pad*2)/mask.height],i*8);
  });
  return {mask,data,scale};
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
 out vec2 uv,art;out vec3 emission;
 void main(){
  vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);
  uv=tile.xy+tile.zw*p;emission=current;
  art=rect.xy+rect.zw*p;gl_Position=vec4(2.*(art-vec2(600,270)-origin)/plateSize,0,1);
 }`;
 const mask=`in vec3 emission;
 in vec2 art;
 uniform vec3 printModel; // texels/unit, print gain, grain seed
 ${V.opticalGLSL}
 uniform sampler2D src;
 uniform float power;
 uniform bool closeup;
 float coverage(vec2 p){return lensCubic(src,p,0).r;}
 void main(){
  float a;
  if(closeup){
   vec2 footprint=fwidth(uv)*vec2(textureSize(src,0));
   float ratio=max(footprint.x,footprint.y);
   float v=coverage(uv);
   float aa=clamp(.78*fwidth(v),.105,.5);
   // Estimate a continuous signed edge in atlas texels. Probe its nearest
   // side also outside the nominal silhouette, inside the reserved padding.
   float spread=printModel.y*(1.-smoothstep(.32,1.2,ratio));
   if(spread>0.){
    vec2 pos=art+vec2(printModel.z,printModel.z*.39);
    vec2 delta=1./vec2(textureSize(src,0));
    float l=textureLod(src,uv-vec2(delta.x,0),0.).r;
    float r=textureLod(src,uv+vec2(delta.x,0),0.).r;
    float t=textureLod(src,uv-vec2(0,delta.y),0.).r;
    float b=textureLod(src,uv+vec2(0,delta.y),0.).r;
    vec2 gradient=vec2(r-l,b-t);
    if(dot(gradient,gradient)>.0002||v>.001&&v<.999){
     float gain=min(.22,depositEdge(pos,spread));
     vec2 offset=gradient*inversesqrt(max(.001,dot(gradient,gradient)));
     v=coverage(uv+offset*gain*printModel.x*delta);
    }
   }
   a=mix(smoothstep(.5-aa,.5+aa,v),textureLod(src,uv,0.).r,smoothstep(.4,1.2,ratio));
  }else a=texture(src,uv).r;
  color=vec4(emission*power*a,a);
 }`;
 // Separable [1,3,3,1]/8 on each axis at 2:1 reduction, in linear light.
 const down=`uniform sampler2D src;
 void main(){
  vec2 d=.75/vec2(textureSize(src,0));
  color=.25*(texture(src,uv+d)+texture(src,uv-d)+
             texture(src,uv+vec2(d.x,-d.y))+texture(src,uv+vec2(-d.x,d.y)));
 }`;
 const optics=floating=>`const float radianceScale=${floating?'1.':'8.'};
 uniform sampler2D src,nearField,scatter,farField,halfField,quarterField,midField;
 uniform float hdrBoost;
 uniform vec2 lens,smudgeSeed;
 uniform vec2 lensControl; // aperture, manual focus override
 uniform vec2 assembly; // focal plane, mesh type
 uniform vec4 movement;
 uniform sampler2D trace,detail,controls,finishNoise;
 uniform int partCount;
 uniform vec4 cabinet; // physical chassis centre and half extents, independent of glass
 uniform vec2 fasciaModel; // ink spread and key close-up
 uniform int trim;
 const int matrixTrim=1,prismTrim=2,receiverTrim=3,deckTrim=4;
 uniform vec2 pilot;
 uniform vec4 wheel; // protruding master dial: centre, radius, index angle
 uniform vec4 inkRect,partBox[${V.panelSlots}];
 // A dial stores index direction in yz. A key bank stores cap ink, last index
 // and signed pitch in yzw. Resolve only the nearest key in each bank.
 uniform vec4 partStyle[${V.panelSlots}];
 uniform vec4 cropWindow;
 uniform vec3 special; // scope, LCD, CRT beam intensity
 uniform vec3 lamp;
 uniform vec4 frame,pose,glass,light,fx;
 uniform vec2 view,plateSize;
 // Inverse projected right/down basis, camera normal and inverse distance.
 uniform mat2 film;
 uniform vec4 axisZ;
 uniform vec4 studio; // wall, cabinet depth, focus offset, pupil / distance
 uniform vec3 body; // finish, rim width, original material selected
 uniform vec4 face,travel,viewport;
 uniform vec2 streakAxis;
 uniform int blurPairs;
 float defocus(float delta,float stepZ,float layer,float pupil){
  return pupil*(delta+stepZ*layer)/max(.3,stepZ*(axisZ.z+layer*axisZ.w));
 }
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
  float residueMask=0.;
  for(int i=0;i<3;i++){
   vec2 key=smudgeSeed+float(i)*vec2(17.3,41.7);
   vec2 center=(vec2(grain(key+3.),grain(key+9.))-.5)*face.xy*1.5;
   float a=grain(key+21.)*6.2831853;
   vec2 d=p-center;
   d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
   vec2 local=d/vec2(62.+grain(key+7.)*45.,21.+grain(key+4.)*19.);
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
 ${V.opticalGLSL}
 float pane(vec2 p,vec2 halfSize,float radius){
  vec2 q=abs(p)-halfSize+radius;
  return min(max(q.x,q.y),0.)+length(max(q,0.))-radius;
 }
 // The macro pyramid uses reductions 1, 2, 4, 8, 16, 32, 64. Blend
 // adjacent footprints only. Skipping 16 produced a second, wider edge.
 vec4 field(sampler2D level,vec2 p){return lensCubic(level,p,0);}
 float phosphorTrace(vec2 p){return dot(texture(trace,p).rg,vec2(65280.,255.)/65535.);}
 vec4 defocusLayer(vec2 p,float footprint,vec4 nearLight,vec4 haze,vec4 spill){
  float l=clamp(log2(max(1.,footprint*1.05)),0.,6.);
  if(l<1.)return mix(field(src,p),field(halfField,p),l);
  if(l<2.)return mix(field(halfField,p),field(quarterField,p),l-1.);
  if(l<3.)return mix(field(quarterField,p),nearLight,l-2.);
  if(l<4.)return mix(nearLight,field(midField,p),l-3.);
  if(l<5.)return mix(field(midField,p),haze,l-4.);
  return mix(haze,spill,l-5.);
 }
 float keyGlyph(vec2 p,int n){
  if(n==0||n==4){
   if(n==0)p.x=-p.x;
   p.x-=p.x<0.?-3.45:3.45;
   return max(-p.x-3.,abs(p.y)+.60*p.x-1.87);
  }
  if(n==1)return max(-p.x-3.25,abs(p.y)+.58*p.x-2.11);
  if(n==2)return max(abs(abs(p.x)-2.1)-1.13,abs(p.y)-3.65);
  if(n==3)return max(abs(p.x),abs(p.y))-3.41;
  return min(max(abs(p.x)-4.1,abs(p.y-3.25)-.66),max(p.y-1.15,.87*abs(p.x)-p.y-2.68));
 }
 // Material positions stay in part coordinates. The projected pixel and
 // the lens determine which prefiltered levels to blend, never the UVs.
 float stock(vec2 p,vec2 frequency,float footprint){
  vec2 uv=p*frequency/vec2(textureSize(finishNoise,0));
  float span=max(frequency.x,frequency.y)*footprint;
  return textureLod(finishNoise,uv,log2(max(1.,span*1.45))).r-.5;
 }
 vec4 present(vec3 c){
  c=max(c,vec3(0.));
  float peak=max(c.r,max(c.g,c.b));
  c/=pow(1.+pow(peak/light.z,1.65),1./1.65);
  vec3 sdr=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  return vec4(light.w>.5?sqrt(c/8.):sdr,1.);
 }
 // Analytic intersections behind the front plate. Distances are in the
 // same units as the artwork. Positive Z runs from the glass to the back.
 vec3 surroundings(vec2 p,vec2 ray,float pixel){
  vec2 halfBox=cabinet.zw;
  float depth=studio.y;
  vec2 wall=(p+ray*(depth*1.68))/halfBox.x;
  vec2 offset=(wall+vec2(.68,.33))*vec2(.79,1.02);
  float pool=exp(-dot(offset,offset)*.84);
  vec3 room=studio.x>1.5?vec3(.003,.002,.013)+vec3(.059,.058,.36)*pool:
            studio.x>.5?vec3(.016,.016,.018)+vec3(.169,.162,.158)*pool:
            vec3(.003,.005,.009)*pool;
  // Shelf and a soft-edged shadow behind the feet, both in world space.
  float floorZ=(halfBox.y-p.y)/max(.0001,ray.y);
  if(ray.y>.0001&&floorZ<depth*1.68){
   float x=p.x+floorZ*ray.x;
   float apron=(floorZ+depth*.48)/halfBox.x;
   float edge=smoothstep(-.012,.012,apron);
   float contact=length(vec2(max(abs(x)-halfBox.x*.91,0.),max(abs(floorZ-.46*depth)-.42*depth,0.)));
   float shadow=1.-.96*exp(-contact/(halfBox.x*.093));
   float band=exp(-abs(x/halfBox.x+.32)*1.5);
   vec3 surface=(studio.x>1.5?vec3(.023,.022,.04):vec3(.034,.034,.036))*(.34+.77*band);
   if(studio.x<.5)surface*=.26;
   surface*=.96+.07*stock(vec2(x,floorZ),vec2(.07,.36),max(pixel,3.));
   room=surface*shadow*(.16+.84*edge+1.06*exp(-abs(apron)*135.));
  }
  // Two pairs of recessed isolators, with a narrow metal ferrule.
  float base=halfBox.y-32.;
  // Light cannot reach the far wall directly under the plinth.
  if(p.y>base&&p.y<halfBox.y)room*=.09+.91*smoothstep(.83,1.08,abs(p.x)/halfBox.x);
  for(int i=1;i>=0;i--){
   float z=depth*(i==0?.085:.87);
   vec2 foot=p+z*ray;
   float w=min(82.,halfBox.x*.105);
   vec2 fp=vec2(abs(foot.x)-halfBox.x*.778,foot.y-base-14.);
   float r=pane(fp,vec2(w,18.),6.);
   float shade=.016+.035*exp(-abs(fp.x/w+.69)*6.);
   float trimLight=.115*exp(-abs(fp.y-11.)/(1.6+pixel));
   room=mix(room,vec3(1.,.91,.72)*(shade+trimLight)*(.63+.37*pool),
            1.-smoothstep(-pixel,pixel,r));
  }
  p.y+=16.;halfBox.y-=16.;
  vec2 inv=1./mix(min(ray,vec2(-.00001)),max(ray,vec2(.00001)),step(vec2(0.),ray));
  vec2 t0=(-halfBox-p)*inv,t1=(halfBox-p)*inv;
  vec2 lo=min(t0,t1),hi=max(t0,t1);
  float entry=max(lo.x,lo.y),exitZ=min(min(hi.x,hi.y),depth);
  if(entry<0.||exitZ<=entry)return room;
  vec2 hit=p+ray*entry;
  bool side=lo.x>lo.y;
  vec2 s=vec2(entry,side?hit.y:hit.x);
  float reach=entry/depth;
  float footprint=max(1.,pixel/max(.04,abs(side?ray.x:ray.y)));
  float rolloff=(1.-.62*reach)*(.7+.35*pool);
  float noise=stock(s,vec2(.022,.67),footprint);
  vec3 baseColor=vec3(.019,.022,.028)*(.92+.34*noise);
  if(side&&body.x==2.){
   vec2 grainPos=s+vec2(0.,sin(.009*s.x)*3.);
   float wood=.82+.49*stock(grainPos,vec2(.009,.12),footprint)+noise*.32;
   baseColor=vec3(.178,.093,.043)*wood;
  }else if(!side){
   baseColor*=hit.y>0.?.24:1.6;
   // Short perforations in the rear half of the lid, filtered at distance.
   if(hit.y<0.&&reach>.49&&reach<.82&&abs(hit.x)<halfBox.x*.76){
    float slots=abs(fract((hit.x+halfBox.x)/15.)-.5)*15.;
    baseColor*=.24+.76*smoothstep(1.-footprint,2.+footprint,slots);
   }
  }
  float screw=length(vec2(min(entry,depth-entry)-depth*.17,abs(hit.y)-halfBox.y*.61));
  if(side){
   baseColor*=.12+.88*smoothstep(11.-pixel,12.+pixel,screw);
   baseColor+=.04*exp(-abs(screw-13.)/max(1.,pixel));
  }
  baseColor*=.56+.44*smoothstep(0.,6.+footprint,abs(entry-34.));
  baseColor+=vec3(.11,.125,.148)*exp(-entry/(4.+footprint))*(1.-.47*reach);
  float feather=clamp((exitZ-entry)/max(1.,footprint),0.,1.);
  return mix(room,baseColor*rolloff,feather);
 }
 // Cylindrical control. The shaft stays in the panel while the cap moves
 // with the eye. Sample radial brushing at the projected pixel footprint.
 vec3 rotary(vec2 p,float r,vec2 indexDir,vec3 under,float aa,vec2 lift){
  vec2 top=p-lift;
  float well=length(p)-r;
  float d=length(top)-r;
  float shadow=length(p-vec2(.04,.106)*r)-r;
  under*=.24+.76*smoothstep(-aa,aa+.16*r,shadow);
  under+=vec3(.048)*exp(-abs(well-3.)/(.65+aa));
  under*=.07+.93*smoothstep(1.6-aa,2.+aa,well);
  vec2 n=top/max(length(top),.01);
  float stripe=dot(n,vec2(.84,.54));
  float shine=pow(max(0.,1.-stripe*stripe),6.);
  float wall=.012+.052*shine;
  float side=length(p-lift*clamp(dot(p,lift)/max(.01,dot(lift,lift)),0.,1.))-r;
  float cutDepth=clamp(dot(p,lift)/max(1.,dot(lift,lift)),0.,1.);
  wall*=.55+.45*smoothstep(.02,.88,cutDepth);
  vec3 barrel=vec3(.79,.85,1.)*wall;
  barrel+=vec3(.23,.137,.076)*exp(-abs(p.y/r+.63)*8.)*smoothstep(.05,.96,cutDepth);
  under=mix(under,barrel,1.-smoothstep(-aa,aa,side));
  float theta=atan(top.y,top.x+.0001)+.52*view.x;
  float sheen=.5+.5*cos(2.*theta+.72)*smoothstep(0.,aa*2.+1.,length(top));
  float satin=.082+.115*sheen+.125*pow(sheen,8.)+.055*pow(.5+.5*cos(4.*theta-1.7),6.);
  satin+=.017*(1.-smoothstep(.065,.16,aa))*sin(12.*d);
  satin+=.012*stock(top,vec2(2.),aa*1.6);
  // Keep the highlights on the turned edge. Small tone knobs are darker
  // than the master and the moulded EQ wheel has a wider rolled shoulder.
  float arc=max(0.,dot(n,normalize(vec2(-.64+.36*view.x,-.87))));
  satin*=trim==prismTrim?.46:r<50.?.63:.82;
  float shoulder=trim==prismTrim?6.:3.5;
  satin+=.46*pow(arc,8.)*exp(-abs(d+shoulder)/(.9+aa));
  satin*=.57+.43*smoothstep(0.,1.5+aa,abs(d+shoulder+2.));
  float bevel=smoothstep(-2.-aa,-1.+aa,d);
  satin=mix(satin,.035+.52*max(0.,dot(n,vec2(-.48,-.87))),bevel);
  float pointer=pane(vec2(dot(top,vec2(indexDir.y,-indexDir.x)),dot(top,indexDir)-.77*r),
                     vec2(max(1.,r*.025),r*.165),.4);
  satin=mix(satin,.008,1.-smoothstep(-aa,aa,pointer));
  vec3 finish=vec3(.83,.88,.97)*satin;
  if(r>60.){
   float strip=exp(-abs(d+shoulder)/(2.3+aa))*6./(6.+aa);
   float glint=pow(arc,5.)*strip;
   float bounce=pow(max(0.,dot(n,vec2(-.93,-.36))),10.);
   finish*=.47+.24*arc;
   finish+=vec3(1.,.47,.19)*(1.21*glint+.12*bounce);
   finish+=vec3(.26,.33,.47)*strip*pow(max(0.,dot(n,vec2(.6,.8))),9.);
  }
  if(trim==receiverTrim&&r>100.){
   float mark=length(top-indexDir*.86*r);
   finish+=vec3(1.1,.24,.038)*(1.-smoothstep(1.1-aa,2.6+aa,mark));
  }
  return mix(under,finish,1.-smoothstep(-aa,aa,d));
 }
 vec3 powerKey(vec2 p,float r,vec3 under,float aa){
  float flange=length(p)-r;
  vec2 cap=p-3.*view+vec2(0.,1.7);
  float d=length(cap)-r;
  under*=.045+.955*smoothstep(3.-aa,5.+aa,flange);
  under+=vec3(.07,.075,.08)*exp(-abs(flange-5.)/(.65+aa))*smoothstep(-r,r,p.y);
  vec2 n=cap/max(.01,length(cap));
  float glow=max(0.,dot(n,vec2(-.52,-.85)));
  float key=.024-.012*cap.y/r+.011*stock(cap,vec2(.41),aa*1.6);
  key+=.13*glow*exp(-abs(d+1.9)/(1.2+aa));
  float ring=max(abs(length(cap)-r*.39)-1.6,min(-cap.y,5.-abs(cap.x)));
  float bar=pane(cap+vec2(0.,.32*r),vec2(1.55,.23*r),1.);
  key+=.15*(1.-smoothstep(-aa,aa,min(ring,bar)));
  return mix(under,vec3(key),1.-smoothstep(-aa,aa,d));
 }
 vec3 pushKey(vec2 p,vec2 halfSize,int icon,vec3 under,float aa,vec2 lift){
  bool tape=icon>=0;
  // Roll the top edge into the recess and reveal the lower side wall.
  float groove=pane(p-vec2(0.,.5),halfSize+vec2(1.65,2.),2.3);
  float edgeLight=exp(-abs(groove-.65)/(.38+aa));
  under+=vec3(.036)*edgeLight*smoothstep(-2.,3.,p.y);
  under*=.065+.935*smoothstep(-aa,aa,groove);
  float depth=halfSize.y*(trim==matrixTrim?.23:.16);
  float side=pane(p-.5*lift-vec2(0.,.65),halfSize+.5*abs(lift),1.4);
  float flank=(tape?.087:.019)*(.87-.43*smoothstep(halfSize.y-depth,halfSize.y,p.y));
  flank*=.91+.09*cos(p.x*.12+view.x);
  under=mix(under,vec3(flank),1.-smoothstep(-aa,aa,side));
  p-=lift;
  p.y+=depth*.5;
  float d=pane(p,halfSize-vec2(.2,depth*.5),1.4);
  float v=p.y/halfSize.y;
  float window=.5+.5*cos(p.x*.046+float(icon)*1.2+view.x);
  float brushed=stock(p,vec2(.056,6.2),aa*1.6);
  float grain=stock(p,vec2(10.),aa*1.6);
  float base=tape?.34+.14*window-.087*v+brushed*.086+grain*.04:
                  .052+.018*window-.023*v+grain*.009;
  base+=(tape?.13:.036)*exp(-abs(p.y-halfSize.y+depth*.5+.5)/(.28+aa));
  base+=(tape?.34:.11)*exp(-abs(d+.72)/(.4+aa))*clamp(.46-.56*v,.08,1.);
  if(trim>0){
   // A moulded key rolls into a thin highlight above its dark skirt.
   float bevel=exp(-abs(d+2.4)/(.64+aa))*max(0.,-v)*2.2/(2.2+aa);
   float crown=smoothstep(.47,.93,v);
   base=base*(1.-.4*crown)+.39*bevel;
   if(tape)base=.64*base+.67*bevel;
   if(trim==matrixTrim&&halfSize.y>27.)base+=.023*(1.-smoothstep(-.51,-.34,v));
  }
  if(tape){
   float scale=min(4.3,halfSize.y*.094);
   vec2 pos=p/scale;
   float mark=keyGlyph(pos,icon)*scale;
   float wall=keyGlyph(pos-vec2(.15,.21),icon)*scale;
   float cut=(1.-smoothstep(-aa,aa,mark))*(1.-.46*smoothstep(4.,22.,aa));
   base=mix(base,.021,cut)+.27*max(0.,1.-smoothstep(-aa,aa,wall)-cut);
  }
  return mix(under,vec3(.946,.977,1.)*base,1.-smoothstep(-aa,aa,d));
 }
 void main(){
  vec2 size=plateSize;
  vec2 q=(uv-.5)*frame.xy*vec2(1,-1);
  q=film*q;
  float depthRatio=1./max(.3,1.+dot(q,axisZ.xy)*axisZ.w);
  q*=depthRatio;
  // A ray walks through the front, towards positive cabinet depth.
  vec2 ray=(q*axisZ.w-axisZ.xy)/axisZ.z;
  float axial=-dot(q,axisZ.xy);
  q+=travel.xy;
  float real=glass.x,reflectance=glass.y,tint=glass.z,age=glass.w;
  q+=pose.z*vec2(q.y,-q.x)*.00055;
  vec2 corner=abs(q)-face.xy;
  float d=face.w>.5?max(max(corner.x,corner.y),.707107*(corner.x+corner.y+face.z)):pane(q,face.xy,face.z);
  vec2 chassisPos=q-cabinet.xy;
  // Take derivatives before the silhouette and glass branches diverge.
  float panelPixel=max(length(dFdx(q)),length(dFdy(q)));
  float outside=body.y>0.?pane(chassisPos,cabinet.zw,9.):d;
  if(body.y>0.)outside=max(outside,chassisPos.y-cabinet.w+32.);
  float edge=1./max(frame.z,.05);
  if(outside>0.){
   color=body.y>0.?present(surroundings(chassisPos,ray,panelPixel)*frame.w*light.y):vec4(0,0,0,1);
   return;
  }
  vec2 glassPos=q+ray*2.-pose.y*vec2(.45,1.);
  vec2 eye=glassPos/size;
  float angle=dot(eye,eye);
  vec2 shift=(-ray*5.+eye*1.5+vec2(.67,1.1))*(1.+.16*tint)+vec2(0,pose.y-pose.x);
  vec2 plate=q+ray*7.-pose.x*vec2(.32,1.);
  plate+=real*plate*angle*.004;
  float radius=length(plate);
  plate+=fx.x*plate*.045*sin(radius*.054-fx.y);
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
  vec4 nearby=macro?field(nearField,tex):texture(nearField,tex);
  vec4 hazeField=macro?field(scatter,tex):texture(scatter,tex);
  vec4 spillField=macro?field(farField,tex):texture(farField,tex);
  vec3 contact=nearby.rgb;
  float closeView=smoothstep(1.4,5.,frame.z);
  // Signed defocus is proportional to (Z - Zf) / Z. Projected depths
  // vary across the front as well as between the layers along this ray.
  float depthStep=depthRatio/axisZ.z;
  float deltaZ=axial-studio.z;
  float aperture=lensControl.x*studio.w;
  float maxRadius=min(27.,frame.y*.035);
  float blurRadius=min(maxRadius,abs(defocus(deltaZ,depthStep,7.,aperture)));
  float glassBlur=min(maxRadius,abs(defocus(deltaZ,depthStep,2.,aperture)));
  float glassDetail=1.-smoothstep(.04,1.15,glassBlur);
  float powderDetail=1.-smoothstep(.035,.62,blurRadius);
  // Blur coverage and radiance together to keep the pigment on its plane.
  if(blurRadius>.005){
   float footprint=blurRadius*float(textureSize(src,0).x)/viewport.z;
   // General views can assign different pyramid levels to the light
   // textures. Use only the first two fixed reductions there.
   vec4 soft=macro?defocusLayer(tex,footprint,nearby,hazeField,spillField):
                   mix(field(halfField,tex),field(quarterField,tex),smoothstep(1.,3.,footprint));
   source=mix(source,soft,smoothstep(.005,.19,blurRadius));
  }
  vec3 fire=source.rgb;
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
   float residue=smearMask(glassPos)*mix(.35,1.,glassDetail)*powderDetail;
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
  // RGBA8 stores one eighth of the emission. Decode just those samples
  // before mixing in glass, the unlit deposit, ambient light and reflections.
  source.rgb*=radianceScale;
  fire*=radianceScale;
  contact*=radianceScale;
  vec3 haze=hazeField.rgb*radianceScale,spill=spillField.rgb*radianceScale;
  // CRT and mechanical movements have no VFD electrode in front of them.
  bool tube=movement.z<.5&&special.y<.5&&(special.x<.5||plate.x>-140.);
  vec2 grid=plate+shift*.49;
  float coc=abs(defocus(deltaZ,depthStep,4.5,aperture))*.72;
  // Keep the etched webs close in apparent weight across all three pitches.
  float gauge=assembly.y>2.5?1.75:assembly.y>1.5?2.4:2.35;
  vec3 web=tubeGrid(grid,assembly.y,coc,view,gauge)*float(tube);
  vec2 cathode=plate+shift*.92;
  float filament=float(tube)*strand((cathode.y+.000008*cathode.x*cathode.x)/55.,.005,abs(defocus(deltaZ,depthStep,2.9,aperture))*.019);
  float bank=float(tube)*strand((grid.x+44.)/88.,.007,coc/88.);
  float rim=abs(plate.y)-face.y+19.;
  float pin=float(tube)*wire(plate.x/22.,.094)*smoothstep(0.,5.,rim);
  float density=clamp(real,0.,1.);
  // The wire remains available for deliberate close focus. In automatic
  // views the deposit reads first, even as the camera approaches the glass.
  float mesh=web.x*mix(.18,mix(.67,.988,lensControl.y),closeView);
  float occlusion=(1.-density*mesh)*(1.-density*(.32*filament+.14*bank+.09*web.z));
  float uneven=.06*sin(plate.x*.26)*sin(plate.y*.42)+.21*(sand-.5);
  if(macro&&powderDetail>.001){
   float relief=smoothGrain(plate*1.8+smudgeSeed);
   float fleck=depositNoise((plate+smudgeSeed)*15.);
   float powder=grain(floor(plate*29.));
   uneven+=closeView*(.41*(relief-.5)+.53*(fleck-.5)+.30*(powder-.5));
  }
  fire*=occlusion*max(.08,1.+real*uneven*powderDetail);
  vec3 dark=vec3(.0014,.00225,.0026)+min(source.a,1.)*vec3(.003,.0048,.0046)*occlusion;
  dark+=real*(vec3(.002,.003,.0028)*(mesh+bank)+vec3(.008,.005,.002)*pin+vec3(.006,.002,.001)*filament);
  vec3 ghost=texture(nearField,tex+shift/viewport.zw).rgb*.029+texture(nearField,tex-shift*2.3/viewport.zw).rgb*.009;
  vec2 glassUV=abs(glassPos)/face.xy;
  float cornerFade=1.-.42*smoothstep(.36,.94,glassUV.x*glassUV.y);
  reflectance*=cornerFade;
  float fresnel=.039+.084*angle;
  vec3 trans=exp(-vec3(.52,.19,.24)*tint*(1.+angle*.42));
  vec3 c=dark+fire+reflectance*ghost*radianceScale*(.77+5.*fresnel)*trans*mix(1.,.19,closeView);
  c+=density*web.y*closeView*(vec3(.013,.017,.019)+.065*contact);
  float leak=mix(1.,.035+.965*occlusion,closeView);
  c+=mix(.84,.54,closeView)*leak*light.x*(.145*contact+.045*haze+.019*spill);
  c+=leak*real*.011*spill;
  float unlit=min(1.,source.a)*(1.-smoothstep(.01,.3,max(source.r,max(source.g,source.b))*light.y));
  c+=real*unlit*occlusion*(.095*contact+.042*haze+.014*spill);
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
   vec3 phosphor=lamp*vec3(.75,1.,.40);
   vec2 at=.5+pos*(1.+.025*dist*dist);
   vec2 dx=dFdx(at)*.3333,dy=dFdy(at)*.3333;
   if(dist<1.){
    // Average over the pixel footprint when a thin trace is smaller than a pixel.
    float beam=phosphorTrace(at);
    if(edge>.46)beam=(beam*2.+phosphorTrace(at+dx)+phosphorTrace(at-dx)+
                            phosphorTrace(at+dy)+phosphorTrace(at-dy))*.166667;
    vec3 core=phosphor+vec3(.17*beam);
    c+=(phosphor*(.017+.018*(1.-dist))+core*beam*special.z)*(1.-smoothstep(.94,1.,dist));
   }
  }
  if(special.y>.5){
   vec2 p=plate/face.xy;
   float bulbs=exp(-4.*p.y*p.y-12.*pow(abs(abs(p.x)-.88),2.));
   float transmission=1.-.88*smoothstep(.025,.58,max(fire.r,max(fire.g,fire.b))*light.y);
   vec3 lcd=.88*lamp*vec3(1.,.77,.45)*(.52+.26*bulbs+.23*fx.w-.1*p.y*p.y);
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
   float softArm=min(maxRadius,abs(defocus(deltaZ,depthStep,4.5,aperture)));
   float tip=1.-smoothstep(237.-softArm,239.+softArm,reach);
   float width=mix(1.52,.48,smoothstep(14.,239.,reach))+.98*(1.-smoothstep(29.,53.,reach));
   float needle=(1.-smoothstep(width-softArm,width+edge+softArm,abs(across)))*tip*step(-17.,reach);
   float shadowLine=exp(-abs(across-3.-reach*.009)*.53)*tip*step(0.,reach);
   vec3 base=paper?mix(stock,vec3(.014,.009,.007),ink):c;
   if(paper){
    if(local.x>max(0.,(112.-local.y)*.396))base=mix(base,vec3(.46,.023,.009),ink);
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
   base=mix(base,collar,1.-smoothstep(16.-softArm,16.+edge+softArm,hub));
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
  c+=reflectance*vec3(.74,.88,1.)*(room+age*marks*glassDetail*(.038+dot(haze,vec3(.16))));
  if(age>.05&&closeView>0.){
   vec2 cell=glassPos/132.+smudgeSeed;
   float seed=grain(floor(cell));
   vec2 local=(fract(cell)-.5)*132.;
   float scratch=step(.88,seed)*(1.-smoothstep(6.,38.,abs(local.x)))*
    (1.-smoothstep(.02,.115+edge,abs(local.y+local.x*(seed-.56)+.001*local.x*local.x)));
   c=mix(c,contact*.65+vec3(.083,.09,.095)*reflectance,min(1.,scratch*age*closeView*glassDetail));
  }
  if(age>.3){
   vec2 grainPos=glassPos*.54;
   float dirt=grain(floor(grainPos));
   float fleck=glassDetail*(1.-smoothstep(.12,.48,length(fract(grainPos)-.5)))*step(.993,dirt);
   float film=.5+.25*sin(glassPos.x*.043+sin(glassPos.y*.058))+.25*cos(glassPos.y*.036);
   float soil=min(1.,age-.3)*real;
   c*=1.-soil*(.085*film+.38*fleck);
   c+=soil*(.013*film*spill+fleck*(vec3(.032,.028,.02)+.24*haze));
  }
  // Edge light collected from the nearest strip of phosphor. A long
  // scattering path carries some of the light through the dark bezel.
  vec2 edgeUV=clamp(tex,vec2(.11,.23),vec2(.89,.77));
  vec3 bounced=texture(farField,edgeUV).rgb*radianceScale*trans;
  float gasket=exp(-abs(d+5.)*.16);
  c+=real*(.011*leak*spill+cornerFade*bounced*(.008+.043*gasket)*smoothstep(-58.,-6.,d));
  if(body.y>0.&&d>-32.){
   // A second, recessed edge catches a short return on the glass.
   float bevel=pane(q+ray*10.,face.xy-vec2(6.),face.z);
   float rimLight=exp(-abs(bevel+1.)/(.62+edge));
   c*=1.-.62*smoothstep(-3.,1.,bevel);
   c+=vec3(.044,.06,.077)*rimLight*reflectance*(.38+.62*abs(ray.x));
  }
  float inner=smoothstep(-9.,0.,d);
  c*=1.-inner*.75;
  // A recessed rubber seal, machined lip and a separate face material.
  if(body.y>0.&&d>-edge){
   float lip=exp(-abs(d-2.)*1.1)+.48*exp(-abs(d-6.)*.93);
   float rail=exp(-abs(outside+2.5)*.86);
   vec2 local=chassisPos/cabinet.zw;
   vec2 panelEye=q/size;
   float key=clamp(.76-.25*local.y+.19*sin(panelEye.x*5.+view.x),.24,1.32);
   float footprint=length(vec2(panelPixel,glassBlur))+.45*length(streakAxis);
   float speck=stock(chassisPos,vec2(1.38),footprint);
   vec3 base;
   float shine;
   // On the receiver the walnut is confined to the two cheeks.
   float cheek=cabinet.z-abs(chassisPos.x);
   if(body.x==2.&&(body.z==0.||trim!=receiverTrim||cheek<100.)){
    // A single slow bend carries both the wide grain and the fine pores.
    vec2 fibre=chassisPos;
    fibre.y+=.013*fibre.x+21.*stock(chassisPos,vec2(.004,.011),footprint)
                         +3.8*stock(chassisPos,vec2(.013,.043),footprint);
    float growth=stock(fibre,vec2(.004,.082),footprint);
    float streak=stock(fibre,vec2(.014,.44),footprint);
    float pores=stock(fibre,vec2(.047,1.54),footprint);
    float vein=smoothstep(.12,.45,growth+.3*streak);
    base=vec3(.048,.019,.008)*(.89+.38*growth+.39*streak+.32*pores+.14*speck)
         -vec3(.009,.005,.002)*vein;
    shine=.033;
   }else if(body.x==3.){
    float mould=stock(chassisPos,vec2(.37),footprint);
    base=vec3(.015,.016,.018)*(1.+.19*mould+.31*speck);
    shine=.023;
   }else if(body.x==4.){
    base=vec3(.004,.008,.011)+bounced*.035+room*vec3(.56,.86,1.);
    shine=.088;
   }else if(body.x==5.){
    float enamel=stock(chassisPos,vec2(.26),footprint);
    base=vec3(.012,.022,.024)*(1.+.12*enamel+.20*speck);
    shine=.044;
   }else{
    float satin=stock(chassisPos,vec2(.004,.21),footprint);
    float brush=stock(chassisPos,vec2(.011,.64),footprint);
    float hairline=stock(chassisPos,vec2(.038,2.3),footprint);
    base=vec3(.023,.026,.027)*(1.+.19*satin+.52*brush+.45*hairline+.12*speck);
    shine=.065;
   }
   vec3 metal=base*(.53+.65*key)*smoothstep(4.,9.,d);
   metal+=shine*key*(lip+.6*rail)+real*bounced*(.015+.073*lip)*exp(-d*.075);
   // Extruded top edge, recessed plinth and end caps catch a grazing light.
   vec2 inset=cabinet.zw-abs(chassisPos);
   float baseLine=cabinet.w-chassisPos.y-31.;
   float channel=min(inset.x-25.,baseLine);
   metal*=.48+.52*smoothstep(-1.,2.,channel);
   metal*=.38+.62*smoothstep(0.,1.6+edge,abs(channel));
   metal+=vec3(.036,.04,.048)*exp(-abs(channel-2.)/(.64+edge));
   metal+=vec3(.055,.058,.063)*exp(-abs(chassisPos.y+cabinet.w-9.)/(1.+edge));
   // A folded cassette door occupies the left bay. It has no second screen.
   if(trim==deckTrim&&q.x< -540.){
    float door=pane(q-vec2(-1298.,-6.),vec2(568.,295.),9.);
    metal*=.18+.82*smoothstep(1.,6.+edge,abs(door));
    metal+=.055*exp(-abs(door+5.)/(.95+edge));
    if(door<0.){
     metal*=.7+.21*smoothstep(-315.,318.,q.y);
     metal+=.033*exp(-abs(q.y-271.)/(1.+edge));
     // A shallow smoked inspection slot, passive hubs and a folded grip.
     vec2 slot=q-vec2(-1298.,-48.);
     float window=pane(slot,vec2(347.,118.),14.);
     float hub=length(vec2(abs(slot.x)-202.,slot.y));
     float reel=.003+.018*exp(-abs(hub-66.)/3.)+.014*exp(-abs(hub-24.)/4.);
     reel+=.008*(1.-smoothstep(22.,26.,hub));
     reel+=.009*exp(-abs(slot.y+.21*slot.x+61.)/32.);
     metal=mix(metal,vec3(.72,.91,1.)*reel,1.-smoothstep(-edge,edge,window));
     metal+=.05*exp(-abs(window-4.)/(1.+edge))*smoothstep(-125.,110.,slot.y);
     float grip=pane(slot-vec2(0.,249.),vec2(186.,9.),7.);
     metal*=.16+.84*smoothstep(-edge,edge,grip);
     metal+=.033*exp(-abs(grip-1.)/(1.+edge))*step(249.,slot.y);
    }
   }
   if(trim>0){
    float seam=trim==matrixTrim?237.:trim==prismTrim?290.:trim==receiverTrim?173.:438.;
    float joint=q.y-seam;
    // The centre strip stops before reaching the spindle or tape bay.
    float strip=1.-smoothstep(face.x+16.,face.x+21.,abs(q.x));
    float end=cheek-(trim==receiverTrim?100.:trim==prismTrim?59.:43.);
    metal*=1.-.84*exp(-abs(joint)/(1.5+edge))*strip;
    metal+=vec3(.023,.027,.03)*exp(-abs(joint-3.2)/(.6+edge))*strip;
    metal*=.16+.84*smoothstep(0.,3.+edge,abs(end));
    metal+=vec3(.066,.068,.073)*exp(-abs(end-3.)/(.55+edge));
    metal+=vec3(.035,.044,.05)*exp(-abs(inset.y-17.)/(2.+edge))*step(chassisPos.y,0.);
    if(chassisPos.y>cabinet.w-27.)metal=vec3(.009+.043*exp(-abs(inset.y-14.)/4.));
   }
   if(body.x!=4.){
    vec2 bolt=inset-vec2(46.,51.);
    float r=length(bolt);
    metal=mix(metal,vec3(.009+.024*smoothstep(-4.,4.,bolt.y)),1.-smoothstep(4.,5.,r));
    metal+=.035*exp(-abs(r-5.)*1.8);
    metal*=1.-.86*(1.-smoothstep(.45,1.1,min(abs(bolt.x),abs(bolt.y))))*(1.-smoothstep(2.,3.,r));
   }
   if(partCount>0&&all(lessThan(abs(q-inkRect.xy-.5*inkRect.zw),.5*inkRect.zw))){
    vec2 panelUV=(q-inkRect.xy)/inkRect.zw;
    float focusLoss=min(maxRadius,abs(defocus(deltaZ,depthStep,-12.,aperture)));
    float inkLoss=min(maxRadius,abs(defocus(deltaZ,depthStep,0.,aperture)));
    vec2 texels=vec2(textureSize(controls,0));
    float lod=max(0.,log2(max(edge,inkLoss)*texels.x/inkRect.z));
    if(closeView>.01){
     float ink=fasciaModel.x*closeView*(1.-smoothstep(.0,.63,inkLoss));
     float gain=depositEdge(q+smudgeSeed,ink*.037);
     vec2 stepUV=1./texels;
     vec2 g=vec2(textureLod(controls,panelUV+vec2(stepUV.x,0.),0.).a-
                 textureLod(controls,panelUV-vec2(stepUV.x,0.),0.).a,
                 textureLod(controls,panelUV+vec2(0.,stepUV.y),0.).a-
                 textureLod(controls,panelUV-vec2(0.,stepUV.y),0.).a);
     panelUV+=gain*g*inversesqrt(.01+dot(g,g))/inkRect.zw;
    }
    float aa=max(.035,.63*panelPixel+focusLoss);
    for(int j=0;j<partCount;j++){
     vec2 p=q-partBox[j].xy;
     vec2 halfSize=partBox[j].zw;
     vec4 style=partStyle[j];
     if(style.w!=0.){
      // Continuous black insert surrounds a family of switches.
      vec2 span=vec2(max(0.,style.w),max(0.,-style.w))*.5*style.z;
      if(any(greaterThan(abs(p-span),span+halfSize+10.+aa)))continue;
      float recess=pane(p-span,span+halfSize+5.,4.);
      metal*=.21+.79*smoothstep(-aa,aa,recess);
      metal+=vec3(.033)*exp(-abs(recess-1.)/(.48+aa))*smoothstep(0.,halfSize.y,p.y-span.y);
      bool across=style.w>0.;
      float axis=across?p.x:p.y;
      float index=clamp(floor(axis/abs(style.w)+.5),0.,style.z);
      p-=index*vec2(max(0.,style.w),max(0.,-style.w));
     }
     bool dial=style.x== -2.;
     if(any(greaterThan(abs(p),halfSize+(dial?halfSize.x*.38:7.)+aa)))continue;
     if(dial){
      if(halfSize.x>60.)continue;
      metal=rotary(p,halfSize.x,style.yz,metal,aa,ray*halfSize.x*.66);
     }
     else if(style.x== -3.)metal=powerKey(p,halfSize.x,metal,aa);
     else{
      vec2 lift=ray*min(12.,halfSize.y*.33);
      metal=pushKey(p,halfSize,int(style.x),metal,aa,lift);
      if(style.y>0.){
       panelUV-=lift/inkRect.zw;
       inkLoss=focusLoss;
       lod=max(0.,log2(max(edge,inkLoss)*texels.x/inkRect.z));
      }
     }
    }
    vec4 ink=lensPrint(controls,panelUV,lod,inkLoss,edge);
    float paint=trim>0?.33+.14*key:.77+.4*key;
    metal=mix(metal,ink.rgb*ink.rgb*(paint+.055*speck),ink.a);
   }
   // A narrow softbox rakes across the fascia. Let the sides fall into
   // shadow beyond the crop, without attenuating the glass or its readouts.
   float beam=panelEye.x+.38*panelEye.y+.13*view.x;
   float sideLight=.21+.64*exp(-3.8*(beam+.33)*(beam+.33))+.37*exp(-9.*(beam-.52)*(beam-.52));
   float falloff=1.-.84*smoothstep(.32,1.03,abs(local.x+.08*local.y));
   if(trim>0){
    // The strip light grazes a different section of each fixed front.
    // Its position is independent of the keys' visibility and the signal.
    float centre=trim==matrixTrim?-.38:trim==prismTrim?.34:trim==receiverTrim?-.21:-.12;
    float u=local.x+.19*local.y+.15*view.x;
    float sweep=u-centre;
    float fill=u-(trim==receiverTrim?.69:-centre);
    sideLight=.13+.95*exp(-6.*sweep*sweep)+.36*exp(-18.*fill*fill);
    falloff=.93-.55*smoothstep(.67,1.08,abs(local.x));
    float rake=exp(-36.*sweep*sweep);
    // The cut is brightest on a few bevels, never across the whole panel.
    metal*=vec3(.75,.86,1.);
    metal+=vec3(.39,.58,.83)*rake*max(metal-.021,vec3(0.));
    if(trim==receiverTrim&&cheek<100.)metal*=2.1;
   }
   float seal=exp(-abs(d-body.y*.52)/(.56+edge));
   metal*=mix(sideLight*falloff,.98,exp(-d*.043)*.77);
   metal+=shine*seal*(.3+.72*sideLight)*falloff;
   metal+=real*bounced*.052*exp(-d*.027);
   // A long cool fold and a shorter return pick up separate sources.
   float line=abs(chassisPos.y+cabinet.w-10.);
   float softbox=exp(-5.2*pow(abs(local.x+.45-.32*view.x),2.));
   float railGloss=(.038+.27*softbox)*exp(-line/(1.5+edge));
   float ledge=exp(-abs(q.y-face.y-13.)/(1.15+edge));
   metal+=vec3(.66,.81,1.)*(railGloss+.13*ledge*softbox*smoothstep(0.,49.,face.x-abs(q.x)));
   if(trim>0){
    float hotspot=length(vec2((q.x-wheel.x+wheel.z*1.2+view.x*87.)*.67,q.y-wheel.y+wheel.z*.46));
    float warm=exp(-hotspot/max(1.,wheel.z*.73));
    if(trim!=matrixTrim)metal+=vec3(.37,.15,.053)*warm*(.27+.73*key);
   }
   if(partCount>0&&pilot.x!=0.){
    float lampDist=length(q-pilot);
    metal*=.15+.85*smoothstep(5.-edge,7.+edge,lampDist);
    metal+=vec3(.76,.095,.013)*(.17*exp(-lampDist/7.)+1.-smoothstep(2.-edge,4.+edge,lampDist));
   }
   c=mix(c,metal*frame.w,smoothstep(-edge,edge,d));
  }
  // The wheel sits in front of both the printed legends and the pane.
  // Its soft, premultiplied silhouette extends beyond the mounting hole.
  if(partCount>0&&wheel.z>0.){
   vec2 p=q-wheel.xy;
   float reach=wheel.z*.94;
   vec2 lift=ray*reach;
   if(all(lessThan(abs(p-.5*lift),vec2(wheel.z+maxRadius+13.)+.5*abs(lift)))){
    float loss=abs(defocus(deltaZ,depthStep,-reach,aperture));
    float aa=.62*panelPixel+min(maxRadius*1.7,loss);
    vec2 indexDir=vec2(sin(wheel.w),-cos(wheel.w));
    float gain=max(.0001,frame.w*(.53+.23*max(0.,-p.y/wheel.z)));
    c=gain*rotary(p,wheel.z,indexDir,c/gain,aa,lift);
    fire*=smoothstep(-aa,aa,length(p-lift)-wheel.z);
   }
  }
  c*=1.-smoothstep(-edge*1.4,0.,outside);
  c*=light.y*(1.+fx.z*.42*(1.-smoothstep(-edge,edge,d)));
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
   c=mix(c,contact*trans*light.y*.75+dark*light.y,.095*peripheral*occlusion*float(tube)*(1.-smoothstep(-10.,0.,d)));
   c*=1.-.54*max(0.,travel.w-1.);
  }
  color=present(c);
 }`;
 // The same pinhole projection drives the shader, glass interaction and
 // the forward projection used to register a point on a physical control.
 function projection(yaw,pitch,roll,distance){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const c=Math.cos(roll),s=Math.sin(roll);
  const a=c/cy,b=-s/cy,u=(s+sy*sp*a)/cp,v=(c+sy*sp*b)/cp;
  return {a,b,u,v,nx:sy*cp,ny:sp,nz:cy*cp,inv:1/distance};
 }
 V.renderer=(cells,hardware,defer=false)=>{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl)throw Error('VFD requires WebGL 2');
  const T=gl.TEXTURE_2D,B=gl.ARRAY_BUFFER,F=gl.FRAMEBUFFER;
  const floating=!!gl.getExtension('EXT_color_buffer_float');
  const parallel=defer&&gl.getExtension('KHR_parallel_shader_compile');
  let pending=defer?[]:null;
  function uniforms(target){
   const {p}=target;
   if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
    const message=gl.getAttachedShaders(p).map(shader=>gl.getShaderInfoLog(shader)).filter(Boolean).join('\n');
    throw Error(message||gl.getProgramInfoLog(p));
   }
   const count=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
   for(let i=0;i<count;i++){
    const k=gl.getActiveUniform(p,i).name;target[k]=gl.getUniformLocation(p,k);
   }
  }
  function program(v,f){
   const p=gl.createProgram();
   for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'in vec2 uv;out vec4 color;\n'+f]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
    gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s);
   }
   gl.linkProgram(p);
   const target={p};
   if(pending)pending.push(target);
   else uniforms(target);
   return target;
  }
  const emit=program(vertex,mask),downsample=program(full,down),finish=program(full,optics(floating));
  function texture(){
   const t=gl.createTexture();gl.bindTexture(T,t);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,k,gl.LINEAR);
   return t;
  }
  const limit=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  // One repeatable grain field shared by all materials and all camera shots.
  const finishNoise=texture();
  {
   const data=new Uint8Array(512*512);
   let bits=0x6a09e667;
   for(let i=0;i<data.length;i++){
    bits^=bits<<13;bits^=bits>>>17;bits^=bits<<5;
    data[i]=bits>>>24;
   }
   gl.texImage2D(T,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,data);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,axis,gl.REPEAT);
   gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  }
  // Only the stationary ink is stored in the control atlas.
  const panelTexture=texture();
  gl.texImage2D(T,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  let panelKey,lightPanel;
  function bindControls(o,panel,macro){
   gl.uniform1i(finish.trim,o.casing>0?V.cabinets[o.id].trim||0:0);
   gl.uniform1i(finish.partCount,panel?.groups.length||0);
   gl.uniform2f(finish.fasciaModel,o.inkSpread,+!!macro?.panel);
   gl.activeTexture(gl.TEXTURE6);gl.bindTexture(T,panelTexture);
   gl.uniform1i(finish.controls,6);
   // The warm reflector stays in the same place with the keys hidden,
   // including when we first enter a new model with its controls off.
   const layout=V.panels[o.id];
   if(layout!==lightPanel){
    const wheel=layout?.parts.find(k=>k.ticks&&k.w>120);
    gl.uniform4f(finish.wheel,wheel?.x||0,wheel?.y||0,(wheel?.w||0)/2,wheel?.angle||0);
    lightPanel=layout;
   }
   if(!panel||panelKey===panel)return;
   const {parts,groups}=panel;
   gl.uniform2f(finish.pilot,...(panel.pilot||[0,0]));
   const left=Math.min(...parts.map(k=>k.x-k.w/2))-29;
   const top=Math.min(...parts.map(k=>k.y-k.h/2))-52;
   const width=Math.ceil(Math.max(...parts.map(k=>k.x+k.w/2))-left+29);
   const height=Math.ceil(Math.max(...parts.map(k=>k.y+k.h/2))-top+29);
   gl.uniform4f(finish.inkRect,left,top,width,height);
   gl.uniform4fv(finish['partBox[0]'],groups.flatMap(k=>[k.x,k.y,k.w/2,k.h/2]));
   gl.uniform4fv(finish['partStyle[0]'],groups.flatMap(k=>k.ticks?
    [-2,Math.sin(k.angle),-Math.cos(k.angle),0]:[k.icon??-1,+!!k.onCap,(k.count||1)-1,k.pitch||0]));
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   const scale=Math.min(6,limit/Math.max(width,height));
   canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
   ctx.scale(canvas.width/width,canvas.height/height);ctx.translate(-left,-top);
   ctx.textAlign='center';ctx.letterSpacing='.72px';
   ctx.fillStyle=ctx.strokeStyle=o.id==='deck'||o.id==='receiver'?'#f1ddbb':'#dce1df';
   if(o.id==='pixel-matrix'){
    ctx.font='600 12px Arial';
    ctx.fillText('EQUALIZER MEMORY',-183,342);
    ctx.fillRect(-570,338,292,1);ctx.fillRect(-88,338,292,1);
   }
   if(o.id==='prism'){
    ctx.font='600 13px Arial';
    ctx.fillText('PRESET MEMORY',0,315);
    ctx.fillRect(-244,310,158,1);ctx.fillRect(86,310,158,1);
   }
   for(const {label,x,y,w,h,ticks,ends,onCap} of parts){
    const r=w/2;
    ctx.font='600 13px Arial';
    if(ticks){
     for(let i=0;i<ticks;i++){
      const angle=4.68*(i/(ticks-1)-.5),major=i===0||i===ticks-1||i===(ticks-1)/2||ticks>11&&i%5===0;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      ctx.fillRect(major?-1:-.5,-r-9,major?2:1,major?-6:-3);
      ctx.restore();
     }
     if(ends){
      ctx.fillText(ends[0],x-.72*(r+12),y+.69*(r+12)+13);
      ctx.fillText(ends[1],x+.72*(r+12),y+.69*(r+12)+13);
     }
     ctx.font='600 14px Arial';
     ctx.fillText(label,x,y-r-25);
    }else{
     const captionY=onCap?y+4:y-h/2-13;
     if(onCap&&h>=39)ctx.font='600 15px Arial';
     ctx.fillText(label,x,captionY,w-8);
    }
   }
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
   gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   panelKey=panel;
  }
  let scope;
  function strike(a,mode,elapsed){
   const xy=mode==='xy',l=xy?a.stereo.left.waveform:a.waveform,r=xy?a.stereo.right.waveform:l;
   const n=Math.min(l.length,r.length,1024);
   if(n<2)return;
   // One gain for the entire scan preserves slopes, ellipses and L/R balance.
   // Align the newest samples, even if the host supplied unequal block sizes.
   const lo=l.length-n,ro=r.length-n;
   let power=0;
   for(let i=0;i<n;i++){
    const x=l[lo+i],y=r[ro+i],p=x*x+y*y;
    if(Number.isFinite(p))power=Math.max(power,p);
   }
   const peak=Math.sqrt(power*(xy?2:.5));
   scope.range=Math.max(.025,peak,scope.range*Math.exp(-elapsed/.38));
   if(peak<.0002)return;
   const {pen,range}=scope;
   let start=0,span=n-1;
   if(!xy){
    // Lock the mono time base to the last rising zero crossing that leaves
    // room for a full sweep. Keep the corners inside the round aperture.
    span=Math.max(1,Math.floor(n*.65));
    for(let i=n-1-span;i>0;i--){
     if(l[lo+i-1]<=0&&l[lo+i]>0){start=i;break;}
    }
   }
   const gain=(xy?222:128)/range;
   let connected=false;
   pen.beginPath();
   for(let j=0;j<=span;j++){
    const i=start+j,left=l[lo+i],right=r[ro+i];
    if(!Number.isFinite(left)||!Number.isFinite(right)){connected=false;continue;}
    const x=256+(xy?(right-left)*gain:352*(j/span-.5));
    const y=256-(xy?left+right:left)*gain;
    if(connected)pen.lineTo(x,y);
    else pen.moveTo(x,y);
    connected=true;
    // Give recent samples the brightest trace, with repeated crossings
    // gradually lighting up the most densely visited parts of the tube.
    if(xy&&j>0&&j%64===0&&j<span){
     pen.globalAlpha=.16+.68*(j/span)**2;
     pen.stroke();pen.beginPath();pen.moveTo(x,y);
    }
   }
   pen.globalAlpha=.96;pen.stroke();pen.globalAlpha=1;
  }
  function sweep(a,dt,o,mode){
   // Keep a fixed grid in physical screen coordinates through camera cuts.
   const size=1024;
   if(!scope){
    const screen=document.createElement('canvas');
    screen.width=screen.height=size;
    const pen=screen.getContext('2d',{alpha:false});
    pen.scale(size/512,size/512);
    pen.strokeStyle='white';pen.lineWidth=2.2;pen.lineCap=pen.lineJoin='round';
    const beam=texture();
    gl.texImage2D(T,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,null);
    const history=Array.from({length:2},()=>{
     const t=texture(),fb=gl.createFramebuffer();
     gl.texImage2D(T,0,gl.RG8,size,size,0,gl.RG,gl.UNSIGNED_BYTE,null);
     gl.bindFramebuffer(F,fb);gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,t,0);
     return {t,fb};
    });
    const phosphor=program(full,`uniform sampler2D current,previous;
     uniform float decay;
     void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      // Two bytes keep faint traces decaying without a float render target.
      float old=dot(texelFetch(previous,p,0).rg,vec2(65280.,255.))*decay;
      float beam=texelFetch(current,p,0).r*65535.;
      float value=floor(max(old,beam)+.001);
      color=vec4(vec2(floor(value/256.),mod(value,256.))/255.,0.,1.);
     }`);
    gl.useProgram(phosphor.p);
    gl.uniform1i(phosphor.current,0);gl.uniform1i(phosphor.previous,1);
    scope={pen,beam,history,phosphor,index:0,reset:true};
   }
   const {pen,beam,history,phosphor}=scope;
   if(dt<=0&&!scope.reset)return history[scope.index].t;
   const elapsed=Math.max(dt,a.analysisTime-scope.time||0);
   scope.time=a.analysisTime;
   pen.fillStyle='black';pen.fillRect(0,0,512,512);
   if(mode&&dt>0){
    if(scope.reset||mode!==scope.mode){
     scope.reset=true;scope.range=0;scope.mode=mode;
    }
    strike(a,mode,elapsed);
   }else scope.range=0;
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,beam);
   gl.texSubImage2D(T,0,0,0,gl.RED,gl.UNSIGNED_BYTE,pen.canvas);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(T,history[scope.index].t);
   scope.index=1-scope.index;
   gl.bindFramebuffer(F,history[scope.index].fb);gl.viewport(0,0,size,size);
   gl.useProgram(phosphor.p);
   // The newly struck phosphor replaces its own afterimage without adding a halo.
   gl.uniform1f(phosphor.decay,scope.reset?0:Math.exp(-elapsed/((o.calm?.14:.053)*o.persistence)));
   scope.reset=false;
   gl.drawArrays(gl.TRIANGLES,0,3);
   return history[scope.index].t;
  }
  const vao=gl.createVertexArray();
  let coverage=texture(),spare,prepared;
  const buffer=gl.createBuffer(),current=gl.createBuffer();
  let crop=null,indices=null,stream=null,maskScale=1;
  function replace(next,hw){
   cells=next;hardware=hw;crop=undefined;
   if(scope)scope.reset=true;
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
  function framing(point,face,aspect,o){
   if(!point)return null;
   const [gw,gh]=face;
   // The entire path and its halo fit the same texture throughout the shot.
   const span=V.shotSpan(point,aspect);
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
   return {cells:next,region,data:packed.data,offsets,scale:packed.scale};
  }
  function warm(next,point,face,o){
   if(gl.isContextLost())return;
   const region=framing(point,face,canvas.width/canvas.height,o)?.region??null;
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
   maskScale=packed.scale;indices=offsets;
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
  function setupSamplers(){
   gl.useProgram(finish.p);
   gl.uniform1i(finish.finishNoise,10);
   ['src','nearField','scatter','farField'].forEach((k,i)=>gl.uniform1i(finish[k],i));
  }
  if(!pending)setupSamplers();
  async function prepare(waitForPrograms){
   if(!pending)return true;
   if(!await waitForPrograms({gl,parallel,programs:pending.map(pass=>pass.p)}))return false;
   for(const pass of pending)uniforms(pass);
   pending=null;
   setupSamplers();
   return true;
  }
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
  function pick(nx,ny,glassFace){
   if(!lastFrame)return null;
   const {fw,fh,cx,cy,a,b,u,v,nx:dx,ny:dy,nz,inv,plateOffset,chassis}=lastFrame;
   const x=(nx-.5)*fw,y=(ny-.5)*fh;
   const sx=a*x+b*y,sy=u*x+v*y;
   const z=Math.max(.3,1+inv*(sx*dx+sy*dy));
   const qx=cx+sx/z,qy=cy+sy/z;
   const x0=qx+chassis*qy*.00055,y0=qy-chassis*qx*.00055;
   // Reject the housing before applying parallax to the phosphor plane.
   if(glassFace){
    const [w,h,r,,,cut]=glassFace;
    const dx=Math.abs(x0)-w/2,dy=Math.abs(y0)-h/2;
    if(dx>0||dy>0||(cut?dx+dy> -r:Math.hypot(Math.max(0,dx+r),Math.max(0,dy+r))>r))return null;
   }
   return [600+x0+7*(sx/z*inv-dx)/nz-plateOffset*.32,270+y0+7*(sy/z*inv-dy)/nz-plateOffset];
  }
  function project(x,y,depth=0){
   if(!lastFrame)return null;
   const {fw,fh,cx,cy,a,b,u,v,nx,ny,nz,inv,chassis}=lastFrame;
   const j=chassis*.00055,k=1+j*j;
   const dx=(x-j*y)/k-cx,dy=(y+j*x)/k-cy;
   const lx=dx+nx*depth/nz,ly=dy+ny*depth/nz;
   const scale=(a*v-b*u)*(1+inv*(nz*depth-nx*dx-ny*dy));
   return [.5+(v*lx-b*ly)/(scale*fw),.5+(a*ly-u*lx)/(scale*fh)];
  }
  return {canvas,gl,floating,hdr,prepare,replace,warm,pick,project,dispose(){
   hdr.dispose();canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
  },render(p,a,f,o,dt){
   const w=Math.max(1,Math.round(p.width*o.scale)),h=Math.max(1,Math.round(p.height*o.scale));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   const [gw,gh,radius,margin,finishId,cut=0]=o.face;
   const rim=o.casing>0?margin:0,sw=gw+28,sh=gh+28;
   const panel=o.controls&&rim?V.panels[o.id]:null;
   const box=V.cabinets[o.id],portrait=V.portraits[o.id];
   const outerW=rim?box.w:gw,outerH=rim?box.h:gh;
   const mx=rim?box.x:0,my=rim?box.y:0;
   const camera=o.camera;
   let macro=camera?.point;
   if(macro?.panel&&!panel)macro=V.cameraMap.deck[0];
   const foreground=macro?.foreground&&rim;
   if(macro===V.cameraMap.trilogy[0]&&f.channelMode!=='STEREO'){
    // The mono and disconnected states must never light a false stereo flag.
    macro=f.channelMode==='MONO'?{...macro,x:1107}:{...macro,x:525,y:26};
   }
   // Default framing is a close view of the illuminated equipment. Pulling
   // back to 50% reveals the whole chassis, including asymmetric side bays.
   const wide=rim&&o.zoom<=.5;
   const cropW=rim?box.shotW||gw+294:gw*1.09;
   const cropH=rim?box.shotH||gh+218:gh*1.09;
   const fit=o.zoom*Math.min(w/cropW,h/cropH);
   let z=wide?Math.min(fit,2*o.zoom*Math.min(w/(outerW+44),h/(outerH+44))):fit;
   let cx=wide?mx:rim?box.cx:0,cy=wide?my:rim?box.cy:0;
   const rad=Math.PI/180;
   const poseScale=rim&&o.zoom<=1?rad:0;
   let roll=portrait.roll*poseScale,eyeX=portrait.yaw*poseScale,eyeY=portrait.pitch*poseScale;
   let blur=0,dir=1,dy=0;
   if(wide){
    eyeX=(portrait.yaw<0?-1:1)*(.41+Math.min(.2,Math.abs(portrait.yaw)*.006));
    eyeY=o.id==='receiver'?.072:o.id==='deck'?-.31:-.218;
    roll=0;
    z=Math.min(z,.78*w/outerW,.73*h/outerH);
   }else if(rim&&o.zoom===1&&o.id==='receiver'){
    // Crop into the volume wheel without disturbing any physical controls.
    cx=0;cy=80;z*=1.21;
   }
   let region=null;
   const moving=!!camera&&!camera.fixed;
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
     const orbit=phase*2;
     const following=!!camera.follow;
     const push=following?1+.32*camera.follow.open:1+hand*phase*.21;
     z=Math.max(fit,h*o.magnify*o.zoom/(detail.span*push));
     const travel=Math.min(w,h)/z*phase*(following?.022:.14);
     cx=x-600+dx*path+travel*Math.cos(pan);
     cy=y-270+dy*path+travel*Math.sin(pan);
     if(r){
      const angle=macro.start+macro.sweep*path;
      cx+=r*Math.cos(angle);cy+=r*Math.sin(angle);
     }
     // Keep the subject in frame at the edge of the glass.
     const bottom=macro.panel||foreground?my+outerH/2:gh/2;
     const padX=Math.min(gw/2,w/z*.43),padY=Math.min(gh/2,h/z*.43);
     cx=Math.max(-gw/2+padX,Math.min((foreground?mx+outerW/2:gw/2)-padX,cx));
     cy=Math.max(-gh/2+padY,Math.min(bottom-padY,cy));
     // A single bearing through the entire shot. Changes in level move
     // the subject along its path, never the tilt or the focus plane.
     const close=Math.min(1,1/o.zoom**1.45);
     roll=close*(foreground?-.092:.083*Math.sin(pan+.8));
     eyeX=close*(foreground?.82:macro.panel?-.56:.405*hand+.057*Math.cos(pan)*orbit);
     eyeY=close*(foreground?.118:macro.panel?.225:.075*Math.sin(pan)-.24*hand);
    }else{
     const side=portrait.yaw<0?-1:1;
     z*=(1+.027*t)*(1+.24*(o.magnify-1));
     eyeX+=side*(.075+.09*phase);
     if(rim&&o.id==='trilogy'&&!wide){
      eyeX=.51+.102*phase;eyeY=.12;roll=.067;
      if(o.zoom===1){cx=156;cy=38;z*=.91;}
     }
     if(rim&&o.id==='iso'){eyeY=-.28;z*=.88;}
     if(!rim){eyeX=side*(.125+.12*phase);eyeY=-.06;}
     cx+=phase*.033*Math.min(w,h)/z*side;
    }
    // A straight cut is the default. Only a rare return to a wide view
    // gets a short shutter streak, with no impulse to the camera pose.
    if(pass&&!o.calm&&!camera.inspection){
     const n=shot+(pass===1?0:-1);
     if(n%18===17){
      const u=camera.elapsed/camera.span;
      blur=.36*Math.pow(pass===1?u:1-u,2);
      dir=hand;dy=.15;
     }
    }
   }
   const pointer=a.mouse?.inside?a.mouse:null;
   followPan(panX,pointer?.nx,dt,o.zoom,o.calm);
   followPan(panY,pointer?.ny,dt,o.zoom,o.calm);
   if(o.zoom>1){
    // Stay within the original shot in macro mode and within the housing otherwise.
    const fw=w/z,fh=h/z;
    const rangeX=Math.max(0,(outerW-fw)/2);
    const rangeY=Math.max(0,(outerH-fh)/2);
    const reachX=macro?Math.min(rangeX,fw*(o.zoom-1)/2):rangeX;
    const reachY=macro?Math.min(rangeY,fh*(o.zoom-1)/2):rangeY;
    const x=cx+panX.value*reachX,y=cy+panY.value*reachY;
    cx+=(1-blur)*(Math.max(mx-rangeX,Math.min(mx+rangeX,x))-cx);
    cy+=(1-blur)*(Math.max(my-rangeY,Math.min(my+rangeY,y))-cy);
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
   const deposition=o.lcd?0:o.instrument?.031:.079;
   gl.uniform3f(emit.printModel,maskScale,deposition*o.inkSpread,(a.seed??1337)%997);
   gl.uniform1i(emit.closeup,0);
   // Calibrate the phosphor before scattering and HDR presentation. The LCD
   // uses these values as an absorption mask and the paper scale uses ink.
   const emission=o.power*(o.lcd||o.instrument===1?1:.83);
   gl.uniform1f(emit.power,emission*(floating?1:.125));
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
   const trace=o.scope?sweep(a,dt,o,f.scopeMode):null;
   gl.bindFramebuffer(F,null);gl.viewport(0,0,w,h);gl.useProgram(finish.p);

   [0,1+m,3+m,5+Math.min(1,m)].forEach((n,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(T,levels[n].t);
   });
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(T,levels[1].t);gl.uniform1i(finish.halfField,7);
   gl.activeTexture(gl.TEXTURE8);gl.bindTexture(T,levels[2].t);gl.uniform1i(finish.quarterField,8);
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(T,levels[4].t);gl.uniform1i(finish.midField,9);
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(T,macro?focus.t:levels[0].t);
   gl.uniform1i(finish.detail,5);
   gl.activeTexture(gl.TEXTURE10);gl.bindTexture(T,finishNoise);
   bindControls(o,panel,macro);
   gl.uniform4f(finish.cropWindow,fx,fy,dw,dh);
   const s=hardware.springs;
   gl.uniform2f(finish.plateSize,sw,sh);
   gl.uniform4f(finish.face,gw/2,gh/2,radius,cut);
   gl.uniform3f(finish.body,o.material||finishId,rim,+!o.material);
   gl.uniform4f(finish.cabinet,mx,my,outerW/2,outerH/2);
   gl.uniform4f(finish.frame,w/z,h/z,z,o.casing);
   gl.uniform4f(finish.pose,s[0][2],s[1][2],s[2][2],0);
   const distance=macro?Math.max(200,2.7*Math.max(w/z,h/z)):
    Math.max(2.05*Math.max(outerW,outerH),1.45*Math.max(w/z,h/z));
   if(!moving&&!o.calm){
    eyeX+=.12*vx;eyeY+=.1*vy;
   }
   // A low lens can skim the shelf, but must stay above its surface.
   if(rim)eyeY=Math.min(eyeY,Math.asin(Math.min(1,Math.max(0,my+outerH*.5-cy-22)/distance)));
   const lens=projection(eyeX,eyeY,roll,distance);
   lastFrame={fw:w/z,fh:h/z,cx,cy,...lens,plateOffset:s[0][2],chassis:s[2][2]};
   gl.uniformMatrix2fv(finish.film,false,[lens.a,lens.u,lens.b,lens.v]);
   gl.uniform4f(finish.axisZ,lens.nx,lens.ny,lens.nz,lens.inv);
   gl.uniform2f(finish.view,eyeX+(moving?0:vx),eyeY+(moving?0:vy));
   gl.uniform4f(finish.viewport,ox,oy,rw,rh);
   gl.uniform4f(finish.travel,cx,cy,roll,moving?1+blur:0);
   gl.uniform1i(finish.blurPairs,2+(a.shaderTier??3));
   gl.uniform2f(finish.streakAxis,dir*blur*w/z*.024,dy*blur*h/z*.024);
   gl.uniform4f(finish.glass,o.real,o.reflections,o.tint,o.age);
   gl.activeTexture(gl.TEXTURE4);
   // WebGL requires a complete texture even when the layout has no scope.
   gl.bindTexture(T,trace??levels[0].t);
   gl.uniform1i(finish.trace,4);
   gl.uniform3f(finish.special,+o.scope,+o.lcd,emission*(o.calm?.44:.64));
   gl.uniform4f(finish.movement,hardware.needles[0],hardware.needles[1],o.instrument,hardware.temperature);
   gl.uniform3fv(finish.lamp,o.palette?.[0]||(o.instrument===1||o.lcd?V.colors.gold:V.colors.mint));
   // Hold the musical subject in focus for the entire take. On the transport
   // and mechanical meters the moving surface is in front of the scale.
   const plane=o.focus===4?o.focusDistance:o.focus?o.focus-1:
    (macro?.panel||o.instrument&&macro)?1:0;
   const layer=macro?.panel?-12*plane:7-2.5*(o.lcd&&plane<=1?0:plane);
   const pupil=macro?(o.focus?.42:foreground?.046:macro.panel?.089:o.instrument?.036:.046):
    o.focus?.008:wide?.0008:o.id==='receiver'?.0028:.0013;
   const room=wide&&!moving&&o.id==='receiver'?1:portrait.studio;
   gl.uniform4f(finish.studio,room,portrait.depth,layer/lens.nz,pupil);
   gl.uniform2f(finish.assembly,o.lcd&&o.focus!==4&&plane<=1?0:plane,o.mesh);
   gl.uniform2f(finish.lensControl,o.aperture,+!!o.focus);
   gl.uniform2f(finish.lens,o.astigmatism,o.glassBlur);
   gl.uniform2f(finish.smudgeSeed,(a.seed??1337)%997,V.modelSlots.indexOf(o.id)*13.7+19.);
   gl.uniform1f(finish.hdrBoost,o.boost);
   gl.uniform4f(finish.light,o.bloom,o.exposure,active?o.headroom:1,+active);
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
