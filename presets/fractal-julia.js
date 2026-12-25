// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Fractais vivos · órbitas, gerações e caminhos contínuos.
/* global p, a, s, ShaderStudio */
const opts=a.presetParams??{},model=opts.model??0,shape=model&1020,response=model&523264;
const channels=response&8192?0:response||(1024|2048|4096|16384|32768|65536|131072|262144);
const formula=channels&1024,paint=channels&2048,depth=channels&4096;
const spin=channels&16384,impact=channels&32768,calm=!!a.reducedMotion;
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const frameDt=response?(a.rhythm?.speed?a.dt/a.rhythm.speed:dt):a.dt;
const visualDt=calm?0:Math.max(0,Math.min(.25,frameDt??dt));
const framing=opts.fractalScale??1;
const live=window.avsShaderAudio(a,s);
const [bass,mid,high]=live.body,energy=.48*bass+.34*mid+.18*high;
const follow=(from,to,rise,fall=rise)=>from+(to-from)*-Math.expm1(-dt/(to>from?rise:fall));
if(s.shape!==shape){
 s.shape=shape;s.fractalBungee=null;s.spinTrail=null;
 s.clock=0;s.targetOrder=s.order=undefined;s.accent=0;s.drive=0;s.color=0;s.detail=0;s.travel=.072;s.phase=0;
 s.waves=new Float32Array([9,0,9,0]);s.armed=true;
 s.motion=new Float32Array(4);s.hilbert=null;s.lens=null;s.hilbertBudget=null;
 s.pan=0;s.air=0;s.tint=0;
}
s.clock+=visualDt;
s.drive=formula&&!calm?follow(s.drive,.64*mid+.36*bass,.52,1.04):0;
s.color=paint?follow(s.color,.53*energy+.47*high,.22,.72):0;
s.tint=paint?follow(s.tint,((live.center??.5)-.5)*Math.min(1,energy*4),.75):0;
s.air=formula&&!calm?follow(s.air,high,.65,1.5):0;
s.pan=channels&262144&&!calm?follow(s.pan,live.pan??0,.7):0;
const phrase=depth&&!calm?Math.min(1,.88*energy+.48*(live.phrase??energy)):0;
s.detail=depth&&!calm?follow(s.detail,phrase,1.05,1.65):0;
const motion=s.motion;
for(let i=0;i<3;i++){
 motion[i]=channels&(65536<<i)&&!calm?follow(motion[i],live.body[i],.16,.46):0;
}
motion[3]=model&524288?1:0;
// A held envelope is one attack. Two travelling pulses can coexist.
const waves=s.waves;
if(!impact||calm){waves[1]=waves[3]=0;}
waves[0]+=dt;waves[2]+=dt;
const onset=Math.max(live.attack?.[0]??0,.66*(live.attack?.[1]??0),
 (a.rhythm?.confidence??0)>.45&&energy>.04?a.rhythm.beatPulse??0:0);
if(onset<.33)s.armed=true;
if(impact&&!calm&&s.armed&&onset>.43&&waves[0]>.14){
 waves[2]=waves[0];waves[3]=waves[1];waves[0]=0;waves[1]=onset;s.armed=false;
 s.accent=(s.accent+1)%7;
}
const hit=waves[1]*Math.exp(-waves[0]*4.8);
const trail=spin&&!calm&&window.avsSpinTrail?.(s,a,energy,live.attack?.[2],dt);
const turn=trail?trail(shape>4?opts.delay??.8:0):0;
const seed=((a.seed??1337)%997)/997;
s.phase+=visualDt*(.22+.72*s.drive+.36*s.air);
const light=turn*.66+seed*6.283;
if(shape>4){
 if(s.shader){s.shader.dispose();s.shader=null;}
 if(!s.curves){s.curves=curveRenderer();s.dispose=s.curves.dispose;}
 // Hold each integer order long enough to see the motif. Ramp a single
 // generation between plateaus, independently of instantaneous hits.
 const side=Math.min(p.width,p.height)*Math.min(1,a.shaderScale??1)*Math.min(1,framing);
 const [base,limit]={
  8:[2,side<520?3:4],16:[2,side<480?3:side<1250?4:5],
  32:[7,side<500?10:12],64:[3,10],
  128:[8,side<450?11:13],256:[7,side<450?10:12],
  512:[2,side<280?3:side<1120?4:5]
 }[shape];
 const goal=shape===64?hilbertOrder(s,a,dt,framing,side,depth&&!calm):
  base+(limit-base)*Math.min(1,1.09*s.detail);
 s.targetOrder??=base;s.order??=base;
 // Schmitt thresholds prevent a sustained passage from leaving a half-open
 // motif or fluttering between orders. Resize uses the same handoff.
 if(Math.abs(goal-s.targetOrder)>.58)s.targetOrder=Math.round(goal);
 const rate=dt*(shape===64?(s.targetOrder<s.order?2.15:1.52):2.1);
 s.order=calm?base:s.order+Math.max(-rate,Math.min(rate,s.targetOrder-s.order));
 const f=s.order%1,order=Math.floor(s.order)+f*f*(3-2*f);
 const pace=shape===64?(.005+.008*s.drive+.001*Math.sin(s.clock*.137))*hilbertRate(order):
  (.016+.030*s.drive+.057*hit+.004*Math.sin(s.clock*.137))*Math.min(1,2**(4.5-order));
 s.travel+=visualDt*pace;
 if(shape===64){
  s.hilbert??=hilbertLight(a.seed??1337);
  if(model&2&&!calm)s.lens??=hilbertCamera();
  else s.lens=null;
  const span=Math.max(0,Math.min(1,(opts.hilbertJitter??50)/100));
  s.hilbert.advance(live,dt,visualDt,order,paint,impact&&!calm,waves[0]===0?hit:0,span,a.spectrum,a.binHz);
 }
 // A fast passage can intensify the light without accelerating the camera.
 const cameraDt=response?visualDt:visualDt/Math.max(1,a.rhythm?.speed??1);
 s.curves.draw(p,a,model,shape,order,s.drive,s.color,s.clock,framing,light,hit,s,cameraDt,channels);
 return;
}
if(s.curves){s.curves.dispose();s.curves=null;}
const julia=shape===0;
if(!s.shader){
 s.shader=ShaderStudio.compile(`#version 300 es
 precision highp float;
 out vec4 fragColor;
 uniform vec2 resolution,cameraCenter,juliaParameter;
 uniform vec3 reaction;
 uniform vec4 arrayMotion,waves;
 uniform float time,quality,cameraZoom,isJulia,model,light;
 float front(float d,float age,float force){
  float x=(d-age*.8)*12.;
  return force*exp(-x*x-1.65*age);
 }
 vec3 sampleSet(vec2 pixel){
  vec2 p=(pixel-.5*resolution)*2.7/(resolution.y*cameraZoom)+cameraCenter;
  bool julia=isJulia>.5;
  // One complex parameter for the entire Julia plane. The spatial map of
  // the Mandelbrot set stays exact, including when the music is loud.
  vec2 z=julia?p:vec2(0.),c=julia?juliaParameter:p;
  vec2 v=p+vec2(julia?0.:.45,0.);
  float theta=atan(v.y,v.x)*(julia?2.:1.);
  float r=length(v);
  float glint=.5+.5*cos(theta-light-.18*time-2.*arrayMotion.y*r);
  float relief=.5+.5*cos(theta*3.+arrayMotion.z*4.+.4*time);
  float alt=arrayMotion.w;
  if(!julia){
   vec2 u=c-vec2(.25,0.),b=c+vec2(1.,0.);
   float q=dot(u,u);
   if(q*(q+u.x)<.25*c.y*c.y-.000001||dot(b,b)<.0625-.000001)
    return vec3(.006,.009,.026)+vec3(.018,.024,.047)*exp(-3.*r)*glint;
  }
  float n=0.,trap=4.,crossing=4.;
  int steps=int(58.+quality*7.+min(27.,max(0.,log2(cameraZoom)*5.)));
  for(int i=0;i<110;i++){
   if(i>=steps)break;
   z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
   float r2=dot(z,z);
   if(julia&&i<24){
    trap=min(trap,abs(r2-.38));
    crossing=min(crossing,min(abs(z.y),abs(z.x)));
   }
   if(r2>128.){n=float(i)+2.-log2(log2(r2)*.5);break;}
  }
  float scale=log2(max(1.,n+2.));
  float coast=smoothstep(1.,5.,scale);
  float pulse=front(1.-coast,waves.x,waves.y)+front(1.-coast,waves.z,waves.w);
  float accent=clamp(reaction.y+reaction.z*.38,0.,1.),treble=arrayMotion.z;
  vec3 col;
  if(julia){
   float filament=exp(-trap*83.),wire=exp(-crossing*142.)*smoothstep(.25,.8,coast);
   float tide=.5+.5*cos(5.4*scale-.39*time+2.*glint);
   float ridge=pow(tide,6.);
   float edge=smoothstep(3.7,6.4,scale);
   float curl=pow(.5+.5*cos(7.*scale+.35*glint-.32*time),4.);
   vec3 jade=mix(vec3(.008,.56,.48),vec3(.055,.30,.92),alt*.85+.25*accent);
   vec3 gold=mix(vec3(1.,.66,.25),vec3(1.,.34,.28),accent);
   col=vec3(.004,.009,.027)+jade*(.046+.21*coast+.30*ridge)*coast;
   col+=mix(jade,gold,edge*.64)*edge*(.19+.29*glint+.29*arrayMotion.x)*(.24+1.2*curl);
   col+=gold*filament*(.12+.36*tide+.32*accent)+vec3(.37,.77,.92)*wire*(.065+.24*treble+.17*relief);
   if(model>.5)col=vec3(.006,.018,.039)+jade*(ridge*.64+wire*.62)+gold*filament*(.43+.38*glint);
   col+=(gold+.32*jade)*pulse*(.064+.32*filament+.14*glint);
  }else{
   float contour=scale*(9.+2.5*alt+.68*reaction.x)-time*.23;
   float minor=pow(.5+.5*cos(contour*3.),8.);
   float major=pow(.5+.5*cos(contour),6.);
   float rim=smoothstep(3.8,6.1,scale);
   vec3 copper=mix(vec3(1.,.42,.115),vec3(1.,.68,.23),accent);
   vec3 water=mix(vec3(.11,.30,.72),vec3(.06,.56,.61),alt*.8+.2*accent);
   float wash=coast*(.27+.35*glint+.38*reaction.x);
   col=vec3(.006,.011,.036)+water*wash*(.54+.46*relief);
   col+=water*minor*(.16+.28*arrayMotion.y)*coast;
   col+=copper*major*coast*(.19+.4*glint+.27*arrayMotion.x);
   col+=mix(copper,vec3(.92,.83,.65),rim)*rim*(.55+.52*treble);
   if(model>.5)col=vec3(.01,.012,.034)+water*minor*(.22+.58*wash)+copper*(major*.6+rim*.54)*coast;
   col+=copper*pulse*(.29+.47*major+.18*glint);
   if(n==0.)col=vec3(.008,.012,.032);
  }
  return col;
 }
 void main(){
  vec2 px=gl_FragCoord.xy;
  vec3 c;
  if(quality>=3.){
   vec2 d=vec2(.125,.375);
   c=.25*(sampleSet(px-d)+sampleSet(px+d)+sampleSet(px+vec2(d.y,-d.x))+sampleSet(px+vec2(-d.y,d.x)));
  }else if(quality>=2.)c=.5*(sampleSet(px-.24)+sampleSet(px+.24));
  else c=sampleSet(px);
  c*=1.-.39*smoothstep(.30,.72,length(px/resolution-.5));
  fragColor=vec4(1.-exp(-1.36*c),1.);
 }`);
 s.dispose=s.shader.dispose;
}
const c=[-.768+.012*Math.sin(s.clock*.081)+.024*s.drive,.126+.013*s.air+.006*Math.sin(s.clock*.055)];
const zoomGain=response?1:opts.audioZoom??.65;
const detail=s.detail*zoomGain;
const fit=julia?Math.min(1.1,p.width/p.height*.73):Math.min(.986,p.width/p.height*.885);
const base=julia?[0,0,Math.log(fit)]:[-.69+.085*detail,.024*detail,Math.log(fit)];
// Repelling preimages stay on the moving Julia boundary even at full dive.
let targets;
if(julia&&(model&2||s.fractalBungee?.weight>.001)){
 targets=[];
 for(const pattern of [13,37,85,57]){
  let x=0,y=0;
  for(let i=0;i<22;i++){
   const re=x-c[0],im=y-c[1],root=Math.sqrt((Math.hypot(re,im)+re)*.5);
   const sign=(pattern>>(i%7))&1?1:-1;
   x=sign*root;y=im/(2*x);
  }
  targets.push([x,y,3.55]);
 }
}else targets=[[-.743643887,.131825904,4.8],[-.10109636,.95628651,4.5],[-1.25066,.02012,4.6],[-.77568377,.13646737,4.4]];
const view=window.avsFractalBungee(s,visualDt,base,targets,detail,!!(model&2)&&!calm);
const rw=Math.max(1,Math.round(p.width*a.shaderScale)),rh=Math.max(1,Math.round(p.height*a.shaderScale));
for(const [name,value]of Object.entries({
 resolution:[rw,rh],cameraCenter:view.slice(0,2),cameraZoom:Math.exp(view[2])*framing*(1+detail*(julia?.25:.294)),
 juliaParameter:c,time:s.clock,quality:a.shaderTier??2,isJulia:julia?1:0,model:model&1,light,
 arrayMotion:motion,waves,reaction:[s.drive,s.color,s.tint]
}))s.shader.setUniform(name,value);
s.shader.draw(p,a);

// Canonical endpoints. The fifth number stores a branch generation for the
// tree and the first pentagon's address for the rosette.
function constructCurve(shape,order){
 const points=[],pi=Math.PI;
 let x=0,y=0,angle=0;
 function line(u,v,tag=0){points.push(x,y,u,v,tag);x=u;y=v;}
 if(shape===8){
  function flake(cx,cy,r,a,n,cell){
   if(n){
    const child=r*.38196601125;
    flake(cx,cy,child,a+pi,n-1,n===order?0:cell);
    for(let i=0;i<5;i++){
     const t=a+i*2*pi/5;
     flake(cx+(r-child)*Math.cos(t),cy+(r-child)*Math.sin(t),child,a,n-1,n===order?i+1:cell);
    }
   }else{
    x=cx+r*Math.cos(a);y=cy+r*Math.sin(a);
    for(let i=1;i<=5;i++)line(cx+r*Math.cos(a+i*2*pi/5),cy+r*Math.sin(a+i*2*pi/5),cell);
   }
  }
  flake(0,-.086,.90,pi/2,order,0);
 }else if(shape===32){
  function branch(a,length,n){
   line(x+length*Math.cos(a),y+length*Math.sin(a),n);
   if(n+1<order){
    const u=x,v=y;
    branch(a+.52,length*.728,n+1);
    x=u;y=v;
    branch(a-.52,length*.728,n+1);
   }
  }
  y=-.76;branch(pi/2,.41,0);
 }else{
  const [seed,turn,rules]={
   16:['F--F--F',pi/3,{F:'F+F--F+F'}],
   128:['FX',pi/2,{X:'X+YF+',Y:'-FX-Y'}],
   256:['F',pi/4,{F:'+F--F+'}],
   512:['A',pi/3,{A:'A-B--B+A++AA+B-',B:'+A-BB--B-A++A+B'}]
  }[shape];
  if(shape===128)angle=-order*pi/4;
  if(shape===512)angle=order*Math.atan(Math.sqrt(3)/5);
  function walk(word,n){
   for(const ch of word){
    if(n&&rules[ch])walk(rules[ch],n-1);
    else if(ch==='+'||ch==='-')angle+=(ch==='+'?1:-1)*turn;
    else if(ch==='F'||ch==='A'||ch==='B')line(x+Math.cos(angle),y+Math.sin(angle));
   }
  }
  walk(seed,order);
  // Pin the hinge, abutments and terminal cells across orders.
  const [ox,oy,step]={
   16:[-.42*Math.sqrt(3),.42,.84*Math.sqrt(3)/3**order],
   128:[-.47,.19,1.14/Math.SQRT2**order],
   256:[-.435,-.326,.87/Math.SQRT2**order],
   512:[-.71,.41,1.42/Math.sqrt(7)**order]
  }[shape];
  for(let i=0;i<points.length;i+=5)for(const j of [i,i+2]){
   points[j]=ox+points[j]*step;points[j+1]=oy+points[j+1]*step;
  }
 }
 return new Float32Array(points);
}

// Each child owns its interval on the parent path. At a Hilbert portal the
// whole parent step belongs to a single bridge, the other three steps start
// at zero length. A linear blend preserves shared ends and right angles.
function refinement(shape,n){
 if(shape===64)return hilbertGrid(n);
 const fine=constructCurve(shape,n),count=fine.length/5;
 const coarse=shape===32?null:constructCurve(shape,n-1);
 const lines=new Float32Array(12*count);
 const radix=shape===16?4:shape===512?7:2;
 for(let i=0;i<count;i++){
  const j=12*i,k=i*5;
  lines[j]=fine[k];lines[j+1]=fine[k+1];lines[j+2]=fine[k+2];lines[j+3]=fine[k+3];
  lines[j+8]=fine[k+4];
  lines[j+9]=i/count;
  if(shape===32){
   lines[j+4]=lines[j];lines[j+5]=lines[j+1];
   lines[j+6]=lines[j+2];lines[j+7]=lines[j+3];
   continue;
  }
  for(let end=0;end<2;end++){
   const v=i+end,offset=j+4+end*2;
   let parent,part;
   if(shape===8){
    // The central pentagon reverses orientation. Its closest vertex is
    // two corners back. Five outer children unfold at the parent's tips.
    const cell=Math.floor(i/5)%6,edge=(i%5+end)%5;
    parent=Math.floor(i/30)*5+(cell?cell-1:(edge+2)%5);
    part=0;lines[j+10]=cell;
   }else{
    parent=Math.min(coarse.length/5-1,Math.floor(v/radix));
    part=v/radix-parent;
    if(shape===16)part=[0,1/3,.5,2/3,1][Math.round(part*4)];
   }
   const b=parent*5;
   lines[offset]=coarse[b]+(coarse[b+2]-coarse[b])*part;
   lines[offset+1]=coarse[b+1]+(coarse[b+3]-coarse[b+1])*part;
  }
 }
 return lines;
}

// One octave of camera magnification pays for one more subdivision.
// Keep the full view legible, back off on sustained frame pressure, and
// require several stable seconds before trying the next level again.
function hilbertOrder(s,a,dt,framing,side,enabled){
 if(!enabled){s.hilbertBudget=null;return 3;}
 const budget=s.hilbertBudget??={cap:10,slow:0,steady:0};
 const cost=Math.max(a.gpuFrameMs||0,a.renderFrameMs||0);
 const late=cost>13.5||a.renderBottleneck&&a.renderBottleneck!=='none';
 budget.slow=late?budget.slow+dt:0;
 budget.steady=!late&&cost<10.5?budget.steady+dt:0;
 if(budget.slow>.36){
  budget.cap=Math.max(4,Math.min(budget.cap,Math.ceil(s.order??4))-1);
  budget.slow=0;
 }else if(budget.steady>6){
  budget.cap=Math.min(10,budget.cap+1);budget.steady=0;
 }
 const tier=[6,7,9,10][a.shaderTier??3]??10;
 // Budget from the visible pitch, including the wider tilted view.
 const zoom=s.lens?.zoom??1;
 const extra=Math.log2(zoom);
 const pitch=s.lens?11.5:8.1;
 const wide=Math.log2(1+side*Math.max(1,framing)*.84/pitch);
 const phrase=Math.max(a.audioMode==='silence'?.26:0,Math.min(1,1.09*s.detail)**.86);
 const goal=Math.min(tier,budget.cap,3+Math.max(0,wide-3)*phrase+extra);
 budget.prepare=Math.ceil(goal);
 return goal;
}

// One integer (x,y) per visit. Each pass expands the previous square in
// place, swapping axes at entry and reflecting both axes at the exit.
function hilbertGrid(n){
 const grid=new Uint16Array(2*4**n);
 for(let side=1;side<2**n;side*=2){
  const span=2*side*side;
  for(let k=0;k<span;k+=2){
   const x=grid[k],y=grid[k+1];
   grid[k]=y;grid[k+1]=x;
   grid[k+span]=x;grid[k+span+1]=y+side;
   grid[k+2*span]=x+side;grid[k+2*span+1]=y+side;
   grid[k+3*span]=2*side-1-y;grid[k+3*span+1]=side-1-x;
  }
 }
 return grid;
}
function hilbertRanges(grid,n,pose,dx,dy){
 const span=grid.length/128,shift=n-3;
 const [x,y,c,s]=pose,ranges=[];
 // An eighth of the square plus one coarse bridge and the stroke halo.
 const margin=(.105+5/(2**n-2))*(Math.abs(c)+Math.abs(s));
 for(let i=0;i<64;i++){
  const start=i*span;
  const a=((grid[start*2]>>shift)-3.5)*.21-x;
  const b=((grid[start*2+1]>>shift)-3.5)*.21-y;
  if(Math.abs(a*c-b*s)>dx+margin||Math.abs(a*s+b*c)>dy+margin)continue;
  const end=Math.min(start+span,grid.length/2-1);
  if(ranges.at(-1)===start)ranges[ranges.length-1]=end;
  else ranges.push(start,end);
 }
 return ranges;
}
// Reflect across the midpoint of the gap after the outermost row. Reversing
// one axis also reverses the angle used to cull tiles in local coordinates.
function hilbertMirrors(pose,pitch,dx,dy,draw){
 const [x,y,c,s]=pose,span=1.68+pitch;
 const extent=(Math.abs(c)+Math.abs(s))*(.84+.07);
 const reflected=[0,0,c,0];
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const tx=i*span,ty=j*span,sx=i?-1:1,sy=j?-1:1;
  const a=x-tx,b=y-ty;
  if(Math.abs(a*c-b*s)>dx+extent||Math.abs(a*s+b*c)>dy+extent)continue;
  if(!i&&!j){draw(pose,1,1,0,0);continue;}
  reflected[0]=sx*a;reflected[1]=sy*b;reflected[3]=sx*sy*s;
  draw(reflected,sx,sy,tx,ty);
 }
}
// A group of four consecutive vertices visits one parent. Interpolate
// the same addresses and coordinates here and in the line vertex shader.
function hilbertOrigin(grid,g,t,out){
 const count=grid.length/2-1,side=Math.sqrt(count+1);
 const fine=g/count,parent=(1-g)/(grid.length/8-1);
 let lo=0,hi=count;
 while(lo+1<hi){
  const m=(lo+hi)>>1;
  if(m*fine+(m>>2)*parent<t)lo=m;else hi=m;
 }
 const start=lo*fine+(lo>>2)*parent,end=hi*fine+(hi>>2)*parent;
 const f=(t-start)/Math.max(1e-12,end-start);
 const step=1.68*g/(side-1),base=1.68*(1-g)/(side*.5-1);
 for(let k=0;k<2;k++){
  const a=grid[lo*2+k],b=grid[hi*2+k];
  out[k]=-.84+step*(a+(b-a)*f)+base*((a>>1)+((b>>1)-(a>>1))*f);
 }
}
// A visit halfway through an order-three cell stays in its neighbourhood
// as the curve refines. The central visits are not contiguous in path order.
function hilbertSites(){
 const grid=hilbertGrid(3),sites=Array.from({length:12},()=>[]);
 // Sort by radius within each quadrant. Rotate successive frequency
 // assignments around the centre, keeping each band's three sectors apart.
 const quadrants=Array.from({length:4},(_,q)=>{
  const radius=k=>(grid[2*k]-3.5)**2+(grid[2*k+1]-3.5)**2;
  return Array.from({length:16},(_,i)=>16*q+i).sort((a,b)=>radius(a)-radius(b));
 });
 for(let n=0;n<36;n++){
  const rank=n<12?Math.floor(n/4):3+Math.round((Math.floor(n/4)-3)*12/5);
  sites[Math.floor(n/3)].push((quadrants[n%4][rank]+.5)/64);
 }
 return sites;
}
// One centred view. Fit the rotating square inside the shorter viewport
// dimension. Beats move light along the path, never the camera target.
function hilbertCamera(){
 const eye={angle:0,zoom:1,mode:0,advance};
 let time=0,quiet=0,active=0;
 function advance(dt,layer,demo){
  if(dt<=0)return;
  quiet=demo||layer.activity>.11?0:quiet+dt;
  active=Math.max(0,Math.min(1,active+dt*(quiet>1.2?-.18:.30)));
  if(!active){time=0;eye.angle=eye.mode=0;eye.zoom=1;return;}
  time+=dt;
  const smooth=x=>x*x*(3-2*x);
  const phase=time%32,sign=time%64<32?1:-1;
  eye.mode=phase<13?1:phase<19?2:3;
  const angle=.61*smooth(Math.min(1,phase/13,(32-phase)/13))*smooth(active);
  eye.angle=sign*angle;
  eye.zoom=1-.17*smooth(angle/.61);
 }
 return eye;
}

function hilbertRate(order){return 2**(1.19*(4-order));}

function hilbertLight(seed){
 // One strip in visit order. A pulse cannot jump to a neighbouring lane.
 const size=8192,strip=new Uint8Array(size*4),limit=2048;
 const points=new Float32Array(limit*6);
 // Three log-frequency subdivisions per common band. Index b+12*k keeps
 // the original 12-band input useful when the host has no FFT.
 const address=new Float64Array(36),levels=new Float32Array(36);
 const sparks=Array.from({length:limit},()=>({age:1,life:0}));
 const sites=hilbertSites();
 const bands=Array.from({length:36},(_,i)=>{
  const anchor=sites[i%12][Math.floor(i/12)];
  address[i]=anchor;
  return {anchor,last:0,ready:true,cool:0,carry:0,slot:0,
   waves:Array.from({length:3},()=>({at:anchor,age:1,life:0}))};
 });
 const powerBins=new Float64Array(36),moment=new Float64Array(36);
 const weights=new Float32Array(36),centers=new Float32Array(36);
 let binMap=[],resolution=0;
 function analyse(fft,hz,dt){
  if(!fft?.length||!(hz>0))return false;
  if(resolution!==hz||binMap.length!==fft.length){
   resolution=hz;binMap=new Array(fft.length);
   for(let k=1;k<fft.length&&k*hz<20000;k++){
    if((k+.5)*hz<25)continue;
    const x=36*Math.log(Math.max(25,k*hz)/25)/Math.log(800),n=Math.floor(x);
    binMap[k]=[Math.floor(n/3)+12*(n%3),x-n-.5];
   }
  }
  powerBins.fill(0);moment.fill(0);
  for(let k=1;k<fft.length;k++){
   const bin=binMap[k];if(!bin)continue;
   const v=fft[k]**2;
   powerBins[bin[0]]+=v;moment[bin[0]]+=v*bin[1];
  }
  // Preserve the shared envelope and mute gates. Only the local balance
  // and position come from the FFT. Hold the last balance through release.
  for(let b=0;b<12;b++){
   const total=powerBins[b]+powerBins[b+12]+powerBins[b+24];
   if(total<.00001)continue;
   for(let i=b;i<36;i+=12){
    const target=powerBins[i]/total;
    weights[i]+=(target-weights[i])*-Math.expm1(-dt/.042);
    if(powerBins[i]>0)centers[i]=moment[i]/powerBins[i];
   }
  }
  return true;
 }
 const origin=[0,0],burst=new Float32Array(3),flare=new Float32Array(4);
 let cursor=0,random=seed|0,lead=null,leadStart=0,lock=0;
 function rand(){random=(Math.imul(1664525,random)+1013904223)>>>0;return random/4294967296;}
 // Red records the brief flash. Alpha is the slowly cooling filament.
 function light(at,radius,power,flash=0){
  const center=at*size-.5,r=Math.max(1.6,radius*size);
  for(let j=Math.max(0,Math.ceil(center-r));j<=Math.min(size-1,center+r);j++){
   const x=(j-center)/r,k=4*j,weight=255*(1-x*x)**2;
   strip[k+3]=Math.min(255,Math.max(strip[k+3],weight*power));
   if(flash>0)strip[k]=Math.min(255,Math.max(strip[k],weight*flash));
  }
 }
 function emit(band,num,at,radius,power){
  band.carry+=num;
  while(band.carry>=1){
   band.carry--;
   const t=at+(rand()-.5)*radius;
   if(t<0||t>1)continue;
   const spark=sparks[cursor++%limit],angle=rand()*Math.PI*2;
   const fast=rand()<.36,speed=(fast?.84+1.08*rand():.14+.69*rand()**2)*(.55+.55*power);
   spark.t=t;spark.vx=Math.cos(angle)*speed;spark.vy=Math.sin(angle)*speed;
   spark.age=0;spark.life=fast?.105+.175*rand():.23+.35*rand();
   spark.power=(fast?1.03:.46+.72*rand())*power;
   spark.size=.51+.61*rand()**2;
  }
 }
 // Compare musical events, not frames or simultaneous FFT bins. Keep
 // learning during the refractory period so loud passages raise the bar.
 const history=new Float64Array(60),sorted=history.slice();
 let events=0,windowLeft=0,eventPeak=0,cutoff=.94,quietTime=0;
 function rankPeak(score,dt){
  quietTime=score?0:quietTime+dt;
  if(quietTime>6){events=eventPeak=0;cutoff=.94;}
  windowLeft-=dt;
  if(windowLeft<=0&&eventPeak){
   history[events++%history.length]=eventPeak;
   const count=Math.min(events,history.length);
   sorted.set(history);sorted.subarray(0,count).sort();
   cutoff=count<20?Math.max(.94,sorted[count-1]):Math.max(.48,sorted[Math.ceil(.95*count)-1]);
   eventPeak=0;
  }
  if(!score)return false;
  if(!eventPeak)windowLeft=.125;
  eventPeak=Math.max(score,eventPeak);
  return score>cutoff+1e-5;
 }
 function spread(band,wave,dt,speed){
  if(wave.age>=wave.life)return;
  const age=wave.age,u=age/wave.life,s=wave.scale,power=wave.strength;
  const flash=wave===lead?power*Math.exp(-age/.029):0;
  // Shed peak intensity quickly, then let the remaining heat drift away.
  const tail=power*(1-u*u)*Math.exp(-age/.87)*(1-.34*power*(1-Math.exp(-age/.046)));
  const width=s*.0095*Math.sqrt(1+4*u);
  light(wave.at,width,.86*flash+.57*tail,flash);
  if(wave===lead&&dt>0&&age===0)emit(band,16+28*power,wave.at,width,power);
  let reach=width;
  for(let dir=-1;dir<=1;dir+=2){
   const bias=dir*wave.skew;
   const life=1-.17*(1-bias);
   const frontPower=.68*tail*Math.max(0,1-(u/life)**3);
   if(frontPower<.003)continue;
   const distance=wave.distance*(1+bias);
   const front=wave.at+dir*distance,radius=s*(.005+.005*u);
   light(front,radius,frontPower);
   // Dim wake on the traversed portion of this arm only.
   light((front+wave.at)*.5,radius+.5*distance,.30*tail);
   reach=Math.max(reach,distance+radius);
   if(wave===lead&&frontPower>.08)emit(band,dt*frontPower*117,front,radius,frontPower);
  }
  if(wave===lead){
   const t=age-leadStart;
   burst[0]=wave.at;burst[1]=reach;burst[2]=Math.max(0,1-t/.43)**2;
   flare[2]=t;flare[3]=Math.max(0,1-t/.59)**2;
   light(wave.at,1.4*width,1.3*Math.exp(-t/.03),Math.exp(-t/.03));
   if(dt>0&&t===0)emit(band,82,wave.at,width,1.38);
  }
  // Each octave roughly doubles the length of the path. Integrate the
  // current speed so even an in-flight pulse slows without jumping back.
  wave.distance+=dt*speed*wave.speed*Math.exp(-age*.92);
  wave.age+=dt;
 }
 return {strip,points,address,levels,sites,burst,flare,activity:0,
 advance(live,dt,travel,level,paint,impact,beat=0,span=0,fft,hz){
  const fine=analyse(fft,hz,dt);
  strip.fill(0);burst[2]=flare[3]=0;
  for(const spark of sparks)spark.age=impact?spark.age+travel:2;
  const scale=2**(.79*(4-level)),speed=.042*hilbertRate(level);
  lock-=dt;
  let best=0,winner=null,loudest=0;
  for(let i=0;i<36;i++){
   const b=i%12,band=bands[i],sum=weights[b]+weights[b+12]+weights[b+24];
   const value=(live.spectrum?.[b]??0)*(fine&&sum>0?weights[i]/sum:Number(i<12));
   const rise=(value-band.last)/Math.max(.001,dt);
   levels[i]=paint||impact?value:0;
   loudest=Math.max(loudest,levels[i]);
   band.last=value;band.cool-=dt;
   if(!impact){
    for(const wave of band.waves)wave.life=0;
    band.carry=band.cool=0;band.ready=true;
   }else{
    const attack=live.attack?.[b<4?0:b<9?1:2]??0;
    if(rise<.09)band.ready=true;
    if(band.ready&&band.cool<=0&&value>.018&&rise>.25){
     band.slot=(band.slot+1)%3;
     const wave=band.waves[band.slot];
     wave.at=band.anchor+(fine?centers[i]*span/64:0);
     if(wave===lead)lead=null;
     address[i]=wave.at;band.ready=false;band.cool=.104;
     const strength=.06+.13*value;
     wave.age=wave.distance=0;wave.strength=strength;wave.scale=scale*(.75+.25*strength);
     wave.life=.88+.26*strength;wave.speed=.75+.25*strength;
     const variation=(i*53+band.slot*53)&255;
     wave.skew=(variation&1?1:-1)*(.14+.22*variation/255);
    }
    // The common transient can peak a few frames after a band starts
    // rising. Promote that same pulse instead of drawing another site.
    if(attack>.08&&band.cool>0&&rise>.25){
     const score=.82*attack+.14*Math.min(1,rise/4)+.12*value+(b<4?.025*beat:0);
     if(score>best){winner=band.waves[band.slot];best=score;}
    }
   }
  }
  this.activity+=(Math.min(1,10*loudest)-this.activity)*-Math.expm1(-dt/(loudest>.04?.05:.75));
  if(!impact){lead=null;lock=0;this.activity=paint?Math.min(1,10*loudest):0;}
  if(rankPeak(best,dt)&&lock<=0&&winner){
   lead=winner;leadStart=lead.age;lead.scale=scale*1.8;lead.strength=1.22;lead.life=1.48;lead.speed=1.33;
   lock=1.5;
  }
  for(let i=0;i<36;i++){
   const band=bands[i];
   const power=Math.max(0,Math.min(1,(levels[i]-.028)*1.55));
   if(paint&&power>0){
    const width=(.003+.011*power)*Math.min(1,scale);
    light(address[i],width,power*(impact?.16:.85));
   }
   if(impact)for(const wave of band.waves)spread(band,wave,travel,speed);
  }
 },
 project(lines,level,reverse,pose,zoom,aspect){
  let count=0;
  // A dominant beat outside a close-up should not black out the shot.
  if(pose&&flare[3]>0){
   hilbertOrigin(lines,level-Math.ceil(level)+1,reverse?1-burst[0]:burst[0],origin);
   const x=origin[0]-pose[0],y=origin[1]-pose[1];
   flare[0]=.5*zoom*(x*pose[2]-y*pose[3]);
   flare[1]=.5*zoom*(x*pose[3]+y*pose[2]);
   const edge=2*Math.max(Math.abs(flare[0])/Math.max(1,aspect),Math.abs(flare[1])/Math.max(1,1/aspect));
   const visible=Math.max(0,Math.min(1,(1-edge)*5));
   burst[2]*=visible;flare[3]*=visible;
  }
  for(const spark of sparks){
   if(spark.age>=spark.life)continue;
   if(spark.age===0){
    hilbertOrigin(lines,level-Math.ceil(level)+1,reverse?1-spark.t:spark.t,origin);
    spark.x=origin[0];spark.y=origin[1];
   }
   const t=spark.age/spark.life,d=-Math.expm1(-3.4*spark.age)/3.4;
   const shade=Math.abs(spark.t-burst[0])>burst[1]?1-.72*burst[2]:1;
   const k=6*count++,fade=spark.power*(1-t)**1.35*shade;
   const drag=Math.exp(-3.4*spark.age);
   points[k]=spark.x+spark.vx*d;points[k+1]=spark.y+spark.vy*d-.055*spark.age**2;
   points[k+2]=spark.vx*drag;points[k+3]=spark.vy*drag-.11*spark.age;
   points[k+4]=fade;points[k+5]=spark.size*(1-.44*t);
  }
  return count;
 }};
}

function curveRenderer(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false});
 if(!gl)throw Error('WebGL 2 indisponível');
 function link(vertex,fragment){
  const program=gl.createProgram();
  function attach(type,code){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u={};
  for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(program,i).name;
   u[name]=gl.getUniformLocation(program,name);
  }
  return {program,u};
 }
 const view=`
 uniform vec4 lens;
 vec2 framePoint(vec2 p){
  return mat2(lens.z,lens.w,-lens.w,lens.z)*(p-lens.xy);
 }`;
 // The same distance in the unrotated square drives the peripheral
 // exposure on all tiers and the blur in the optical pass.
 const mirror=`
 uniform float rim;
 float outsideSquare(vec2 p){
  vec2 world=lens.xy+mat2(lens.z,-lens.w,lens.w,lens.z)*p*(2./zoom);
  vec2 d=abs(world)-.84;
  return .5*max(1.,sqrt(zoom))*(length(max(d,0.))+min(max(d.x,d.y),0.));
 }`;
 const uniforms=`#version 300 es
 precision highp float;
 ${view}
 uniform float shape,count,order,growth,clock,angle,zoom,contour,accent;
 uniform vec2 size;
 uniform vec4 motion,waves,voice,flow,tile;
 uniform float firstStep;
 ${mirror}
 float sq(float x){return x*x;}
 `;
 const {program,u}=link(uniforms+`
 uniform vec4 lattice;
 layout(location=0) in vec4 fine;
 layout(location=1) in vec4 parent;
 layout(location=2) in vec4 info;
 out vec2 local;
 flat out vec4 stroke;
 flat out vec4 cell;
 vec2 place(vec2 p){
  float alt=motion.w,t=clock;
  if(shape==64.)p=framePoint(p);
  else if(shape==32.){
   float h=(p.y+.76)*.67;
   p.x*=1.+(.11*voice.x-.05*motion.x)*h;
   p.x+=h*h*(.068*sin(1.22*t+3.*h)*motion.y+.13*voice.w+.08*alt*sin(t*.64+2.*h));
   p.y+=.036*h*motion.x;
  }else if(shape==8.){
   float a=.06*sin(t*.33)+.12*voice.x;
   p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  }else if(shape==16.){
   float a=.055*sin(t*.21);
   p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  }else if(shape==128.){
   if(alt>.5)p.y=-p.y;
  }else if(shape==256.){
   p.y+=(p.y+.326)*(.086*voice.x+.025*motion.y);
  }else if(shape==512.&&alt>.5)p.x=-p.x;
  return p*zoom*min(size.x,size.y)*.5;
 }
 void main(){
  float g=growth;
  float tag=info.x,at=info.y;
  float side=min(size.x,size.y);
  float w=max(.85,side*.00205);

  vec4 path;
  vec2 visit=vec2(at,at+1./count);
  if(shape==64.){
   vec2 indices=vec2(firstStep+float(gl_InstanceID))+vec2(0.,1.);
   visit=indices*lattice.z+floor(indices*.25)*lattice.w;
   path=fine*lattice.x+floor(fine*.5)*lattice.y-.84;
   // Two extra steps join each open end to its reflection. Preserve the
   // first and last musical addresses along the joining segments.
   if(firstStep<0.){
    float end=float(gl_InstanceID),signX=2.*end-1.;
    path=vec4(signX*.84,-.84,signX*(2.*rim-.84),-.84);
    visit=vec2(end);
   }
   path=path*tile.xyxy+tile.zwzw;
   float stepSize=side*.84*zoom/(exp2(order)-1.);
   w=max(.96,min(side*.0047*pow(max(1.,zoom),.72),stepSize*.13));
  }else if(shape==32.){
   float lengthScale=clamp(order-tag,0.,1.);
   path=vec4(fine.xy,mix(fine.xy,fine.zw,lengthScale));
   w=max(.57,side*.0066*pow(.762,tag));
   visit=1.-pow(vec2(.78),vec2(tag,tag+lengthScale));
  }else{
   if(shape==128.||shape==256.||shape==16.){
    // The vertices at generator boundaries coincide in both poses.
    float signFold=mod(floor(float(gl_InstanceID)/2.),2.)*2.-1.;
    float pressure=shape==128.?signFold:shape==256.?1.:.7;
    g+=pressure*voice.x*.76*g*(1.-g);
   }
   path=mix(parent,fine,g);
   if(shape==8.){
    w=max(.66,side*.0043*exp2(2.-order));
   }else if(shape==16.)w=max(.85,side*.004*exp2((2.-order)*.52));
   else if(shape==512.)w=max(.67,side*.0042*exp2((2.-order)*1.04));
   else w=max(.66,side*.00265*exp2(((shape==128.?8.:7.)-order)*.44));
  }
  vec2 a=place(path.xy),b=place(path.zw),delta=b-a;
  float len=length(delta);
  vec2 axis=delta/max(.00001,len);
  w*=1.+.34*contour+.14*motion.x;
  float pad=3.6*w+1.;
  local=vec2(mix(-pad,len+pad,float(gl_VertexID/2)),pad*(2.*float(gl_VertexID%2)-1.));
  gl_Position=vec4(2.*(a+axis*local.x+vec2(-axis.y,axis.x)*local.y)/size,0.,1.);
  if(len<.015)gl_Position=vec4(2.,2.,0.,1.);
  stroke=vec4(len,w,visit);
  cell=vec4(tag,info.z,atan(axis.y,axis.x),float(gl_InstanceID));
 }`,uniforms+`
 uniform sampler2D pathLight;
 uniform vec3 burst;
 in vec2 local;
 flat in vec4 stroke;
 flat in vec4 cell;
 out vec4 color;
 float bell(float distance,float width){return exp(-sq(distance/width));}
 float wave(float d,float age,float power){
  return power*bell(d-age*.91,.108)*exp(-.65*age);
 }
 float pulse(float d){
  return wave(d,waves.x,waves.y)+wave(d,waves.z,waves.w);
 }
 float loopDistance(float t){return abs(fract(t+.5)-.5);}
 void main(){
  float x=clamp(local.x,0.,stroke.x);
  float t=mix(stroke.z,stroke.w,x/stroke.x);
  float d=length(vec2(local.x-x,local.y)),w=stroke.y;
  float q=d/w,alt=motion.w;
  float signal=clamp(voice.y+.38*voice.z,0.,1.),turn=angle+.136*clock;
  float shine=.5+.5*cos(2.*cell.z-turn+motion.y*2.4+motion.z*1.7);
  float beat=flow.z,phase=flow.x;
  float lane=flow.y;
  float hot=0.,power=1.,tip=0.;
  vec3 dye,fire;
  if(shape==64.){
   if(alt>.5)t=1.-t;
   vec4 lit=textureLod(pathLight,vec2(t,.5),0.);
   float pulse=lit.a;
   float fromHead=abs(t-lane);
   float radius=(.009+.012*motion.y+.008*voice.x)*exp2(-.28*max(0.,order-4.));
   float memory=exp(-fromHead/radius)*(1.-.96*flow.w);
   float flash=lit.r;
   float base=.007+.006*shine+.005*motion.x+.004*signal;
   dye=vec3(base+.27*memory+1.02*pulse);
   tip=.11*memory+.24*pulse+.64*flash;
   hot=.08*memory+.28*pulse*pulse+1.42*flash;
   fire=vec3(.025+.975*smoothstep(.0,.53,pulse+flash));
   if(firstStep<0.){tip*=.22;hot*=.28;}
  }else if(shape==32.){
   float sap=pulse(t);
   float leaf=smoothstep(.66,1.,t);
   float breeze=.5+.5*cos(cell.z*4.+phase*1.3+t*13.);
   dye=mix(vec3(.85,.34,.085),vec3(.035,.68,.42),smoothstep(.18,.91,t));
   dye=mix(dye,mix(vec3(.54,.91,.28),vec3(1.,.51,.105),alt),leaf*(.25+.57*breeze+.14*signal));
   power=.66+.25*shine+.11*signal;
   hot=sap*(.72+.4*leaf)+leaf*(.17+.56*motion.z)*pow(breeze,4.);
   fire=vec3(1.,.87,.44);
  }else if(shape==8.){
   float center=1.-step(.5,cell.x);
   float petal=cell.x*.2;
   float ray=.5+.5*cos(6.283*petal-phase-turn);
   float inner=1.-step(.5,cell.y);
   float rim=.5+.5*cos(6.283*cell.y/5.+turn*1.6+motion.y*3.);
   dye=mix(vec3(.89,.135,.045),vec3(1.,.67,.13),.28*shine+.37*ray+.29*inner);
   dye=mix(dye,vec3(.96,.33,.64),alt*.61+signal*.25);
   power=.53+.25*rim+.29*center+.18*motion.x;
   hot=center*(.17+.72*beat)+pow(ray,5.)*(.16+.43*motion.z)*rim+.18*inner*shine;
   fire=vec3(1.,.88,.48);
  }else if(shape==16.){
   float sector=fract(3.*t);
   float run=alt>.5?abs(sector-.5)*2.:sector;
   float frost=pow(.5+.5*cos(6.283*run-1.7*phase),5.);
   float tooth=mod(floor(cell.w),4.);
   float ridge=1.-step(1.,abs(tooth-1.5));
   dye=mix(vec3(.085,.39,.91),vec3(.19,.95,1.),.28*frost+.48*shine+.22*signal);
   power=.67+.16*ridge+.24*motion.x;
   hot=.72*pulse(run)+.33*frost+ridge*motion.z*.47;
   fire=vec3(.78,.98,1.);
  }else if(shape==128.){
   float fold=abs(2.*t-1.);
   float back=step(.5,t);
   float seam=.5+.5*cos(25.133*fold+phase*1.55+motion.y*4.);
   dye=mix(vec3(.99,.19,.095),vec3(.29,.255,.99),back);
   dye=mix(dye,vec3(1.,.48,.54),.3*seam+.31*signal);
   power=.49+.32*shine+.18*motion.x;
   hot=pulse(fold)*.85+.26*pow(seam,6.)*(.38+shine)+motion.z*.29*shine;
   fire=mix(vec3(1.,.75,.33),vec3(.30,.89,1.),back);
  }else if(shape==256.){
   float arch=1.-abs(2.*t-1.);
   float climb=alt>.5?1.-arch:arch;
   float crest=bell(arch-1.,.09);
   float stream=bell(loopDistance(climb-.15*phase),.14);
   dye=mix(vec3(.47,.22,.96),vec3(1.,.54,.31),.19*shine+.65*arch+.15*signal);
   power=.58+.27*shine+.12*motion.x;
   hot=.68*pulse(climb)+.27*stream+crest*(.15+.39*motion.z);
   fire=vec3(1.,.82,.66);
  }else{
   float zone=min(6.,floor(t*7.)),u=fract(t*7.);
   float current=.5+.5*cos(zone*2.69-phase*.56+turn*.8+motion.y*2.);
   float gate=bell(loopDistance(t-accent/7.),.037);
   float district=bell(loopDistance((zone+.5)/7.-phase*.047),.11);
   float edge=bell(min(u,1.-u),.06);
   float stream=.5+.5*cos(6.283*u-1.4*phase+zone);
   dye=mix(vec3(.035,.38,.66),vec3(.08,.87,.56),current);
   dye=mix(dye,vec3(.72,.92,.13),.28*signal+.40*sq(current)*stream);
   power=.41+.16*shine+.18*stream+.16*motion.x+.24*district;
   hot=edge*.25+gate*beat+.19*district*current+sq(stream)*(.09+.28*motion.z)*current;
   fire=vec3(.68,1.,.57);
  }
  float radius=w*(1.+.97*tip+.105*hot);
  float aa=shape==64.?1.06:.65;
  float core=1.-smoothstep(radius-aa,radius+aa,d);
  if(contour>.5)core*=.13+.87*smoothstep(.12,.74,q);
  float glow=exp(-1.37*q);
  vec3 ink=dye*power*(core+.34*glow)+fire*hot*(.69*core+.64*glow);
  ink+=fire*.116*core*shine*exp(-sq((local.y+.38*w)/max(.5,.34*w)));
  if(shape==64.&&burst.z>0.){
   float far=smoothstep(.68,1.1,abs(t-burst.x)/max(.0001,burst.y));
   ink*=1.+burst.z*mix(.42,-.96,far);
  }
  if(shape==64.&&(firstStep<0.||any(notEqual(tile.zw,vec2(0.))))){
   float distance=outsideSquare((gl_FragCoord.xy-.5*size)/min(size.x,size.y));
   float peak=max(ink.r,max(ink.g,ink.b));
   float gain=.58*exp(-8.*distance)*(1.-smoothstep(.16,.32,distance))/(1.+1.2*peak);
   ink*=firstStep<0.&&tile.w==0.?mix(1.,gain,smoothstep(0.,stroke.x,x)):gain;
  }
  color=vec4(ink,1.);
 }`);
 // Local optical pass. Max blending makes a joint as bright as its brighter
 // leg. Reuse the bloom pyramid for the falloff outside the central square.
 const screen=`#version 300 es
 out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
 }`;
 const optical=link(screen,`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform sampler2D scene;
 uniform float lod,zoom;
 ${view}
 ${mirror}
 uniform sampler2D traces;
 uniform vec4 flare;
 uniform bool persistence;
 out vec4 color;
 void main(){
  vec2 size=vec2(textureSize(scene,0));
  float side=min(size.x,size.y);
  vec2 p=(uv-.5)*size/side;
  if(rim>0.){
   // A short radial refraction centred on the strike. The optical image
   // moves while the actual curve and its particle sources stay aligned.
   vec2 delta=p-flare.xy;
   float r=length(delta),u=(r-.028-.72*flare.z)/.048;
   float lensWave=flare.w*exp(-u*u);
   vec2 st=uv+side/size*delta/max(.025,r)*(.019*lensWave);
   float d=outsideSquare(p),feather=max(0.,d+.052);
   float focus=log2(max(1.,side*feather*(.049+.70*feather)));
   float cut=(1.-.51*smoothstep(-.055,.04,d))*exp(-5.*max(0.,d));
   float line=textureLod(scene,st,focus).r;
   float halo=textureLod(scene,st,max(focus,lod+2.15)).r;
   float aura=textureLod(scene,st,max(focus,lod+4.8)).r;
   float echo=persistence?texture(traces,uv).r:0.;
   float bloom=smoothstep(.004,.095,halo);
   float ink=max(line,.32*echo)+.13*echo+.72*halo+.73*aura;
   ink+=bloom*(.77*halo+.84*aura);
   ink+=lensWave*(.28*halo+.65*aura);
   color=vec4(vec3(1.26*ink*cut/(1.+.35*ink)),1.);
   return;
  }
  vec3 rgb=textureLod(scene,uv,0.).rgb;
  vec3 nearLight=textureLod(scene,uv,max(1.,lod+2.3)).rgb;
  vec3 aura=textureLod(scene,uv,max(2.,lod+4.6)).rgb;
  vec3 farLight=textureLod(scene,uv,max(3.,lod+6.7)).rgb;
  vec3 bloom=.55*nearLight+.57*aura+.58*farLight;
  vec3 bg=vec3(.002,.004,.012)+vec3(.008,.018,.037)*exp(-4.*dot(p,p));
  bg+=farLight*vec3(.21,.29,.48)*exp(-2.5*dot(p,p));
  vec3 ink=rgb+bg+bloom/(1.+4.4*bloom);
  color=vec4(1.12*ink/(.91+.38*ink),1.);
 }`);
 // Retain only bright peaks in two small monochrome targets. Screen-space
 // persistence stays behind briefly during a rotation or subdivision.
 function hilbertHistory(){
  const pass=link(screen,`#version 300 es
  precision highp float;
  in vec2 uv;
  uniform sampler2D scene,previous;
  uniform float fade;
  out vec4 color;
  void main(){
   float light=textureLod(scene,uv,1.).r;
   float hit=smoothstep(.42,.96,light);
   // Move through the last quantisation steps even at high frame rates.
   float old=texture(previous,uv).r*fade-(fade<1.?.0025:0.);
   color=vec4(max(hit,old),0.,0.,1.);
  }`);
  gl.uniform1i(pass.u.previous,2);
  const buffers=[gl.createTexture(),gl.createTexture()],target=gl.createFramebuffer();
  let index=0,w=0,h=0;
  return (width,height,dt,reset)=>{
   const x=Math.ceil(width/2),y=Math.ceil(height/2);
   gl.activeTexture(gl.TEXTURE2);
   if(x!==w||y!==h){
    w=x;h=y;reset=true;
    for(const buffer of buffers){
     gl.bindTexture(gl.TEXTURE_2D,buffer);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,null);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.useProgram(pass.program);
   gl.bindTexture(gl.TEXTURE_2D,buffers[index]);index=1-index;
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,buffers[index],0);
   gl.viewport(0,0,w,h);
   gl.uniform1f(pass.u.fade,reset?0:Math.exp(-dt/.22));
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);
   gl.bindTexture(gl.TEXTURE_2D,buffers[index]);gl.activeTexture(gl.TEXTURE0);
  };
 }
 function hilbertPass(samples){
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,samples,1);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  const dust=link(`#version 300 es
  layout(location=0) in vec2 point;
  layout(location=1) in vec4 spark;
  uniform vec2 size;
  uniform float zoom;
  ${view}
  out vec4 streak;
  void main(){
   float side=min(size.x,size.y);
   gl_Position=vec4(framePoint(point)*zoom*side/size,0.,1.);
   vec2 velocity=mat2(lens.z,lens.w,-lens.w,lens.z)*spark.xy;
   float speed=length(velocity),stretch=1.+3.8*smoothstep(.38,1.7,speed);
   gl_PointSize=max(4.,max(8.,side*.020)*spark.w*sqrt(max(.5,zoom)*stretch));
   streak=vec4(velocity/max(.001,speed),spark.z,stretch);
  }`,`#version 300 es
  precision highp float;
  in vec4 streak;
  out vec4 color;
  void main(){
   vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.);
   float x=dot(p,streak.xy),y=dot(p,vec2(streak.y,-streak.x));
   float r=x*x/streak.w+y*y*streak.w;
   float glow=1.73*exp(-22.*r)+.31*exp(-4.*dot(p,p)*streak.w);
   color=vec4(vec3(streak.z*glow),1.);
  }`);
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,8);
  gl.bindVertexArray(null);
  return function(layer,count,width,height,zoom,pose){
   if(count){
    gl.bindVertexArray(vao);gl.useProgram(dust.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,layer.points,gl.DYNAMIC_DRAW);
    gl.uniform4fv(dust.u.lens,pose);
    gl.uniform2f(dust.u.size,width,height);gl.uniform1f(dust.u.zoom,zoom);
    gl.drawArrays(gl.POINTS,0,count);
   }
   gl.bindVertexArray(null);gl.useProgram(program);
   gl.activeTexture(gl.TEXTURE1);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,layer.strip.length/4,1,gl.RGBA,gl.UNSIGNED_BYTE,layer.strip);
   gl.activeTexture(gl.TEXTURE0);
  };
 }
 const pose=new Float32Array(4);
 let particles,history,remembered=false;
 // Keep the path sampler off unit zero, which is also the optical target.
 gl.useProgram(program);gl.uniform1i(u.pathLight,1);
 const tex=gl.createTexture(),fbo=gl.createFramebuffer(),empty=gl.createVertexArray();
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 gl.blendEquation(gl.MAX);
 const cache=new Map();
 function geometry(shape,n){
  let obj=cache.get(n);
  if(!obj){
   const lines=refinement(shape,n);
   obj={buffer:gl.createBuffer(),count:shape===64?lines.length/2-1:lines.length/12,lines:shape===64?lines:null};
   cache.set(n,obj);
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);gl.bufferData(gl.ARRAY_BUFFER,lines,gl.STATIC_DRAW);
  }
  return obj;
 }
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
 let previous;
 return {dispose(){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();},
 draw(p,a,model,shape,level,warp,palette,clock,framing,light,hit,s,cameraDt,channels){
  const {motion,waves}=s,calm=a.reducedMotion;
  if(previous!==shape){
   for(const item of cache.values())gl.deleteBuffer(item.buffer);
   cache.clear();previous=shape;
   for(let i=1;i<3;i++){
    if(shape===64)gl.disableVertexAttribArray(i);else gl.enableVertexAttribArray(i);
   }
  }
  const width=Math.max(1,Math.round(p.width*a.shaderScale)),height=Math.max(1,Math.round(p.height*a.shaderScale));
  const optics=a.shaderTier!==0;
  if(canvas.width!==width||canvas.height!==height||!this.allocated){
   canvas.width=width;canvas.height=height;
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   this.allocated=true;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,optics?fbo:null);
  gl.useProgram(program);gl.enable(gl.BLEND);
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  const n=Math.ceil(level);
  const obj=geometry(shape,n);
  // Prepare at most one future grid while the current order unfolds.
  if(shape===64&&!calm&&level>n-.48&&s.hilbertBudget?.prepare>n)geometry(shape,n+1);
  gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
  if(shape===64){
   // Sliding four-component window shares the endpoint with the next step.
   gl.vertexAttribPointer(0,4,gl.UNSIGNED_SHORT,false,4,0);
   const g=1+level-n,side=2**n;
   gl.uniform4f(u.lattice,1.68*g/(side-1),1.68*(1-g)/(side/2-1),g/obj.count,(1-g)/(side*side/4-1));
  }else for(let i=0;i<3;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);
  const phase=s.travel%2,dir=phase<1?1:-1,head=phase<1?phase:2-phase;
  let zoom=framing;
  const cam=s.lens;
  if(shape===64){
   if(cam){
    const music=channels&(2048|32768);
    cam.advance(cameraDt,s.hilbert,!music||a.audioMode==='silence');
    zoom*=cam.zoom;
   }
   pose[0]=pose[1]=0;
   pose[2]=Math.cos(cam?.angle??0);pose[3]=Math.sin(cam?.angle??0);
   particles??=hilbertPass(s.hilbert.strip.length/4);
   const count=s.hilbert.project(obj.lines,level,motion[3],pose,zoom,width/height);
   particles(s.hilbert,count,width,height,zoom,pose);
   gl.uniform3fv(u.burst,s.hilbert.burst);
   gl.uniform4fv(u.lens,pose);
  }else if(model&2&&!calm)zoom*=1+.34*Math.pow(.5-.5*Math.cos(.39*clock),2);
  gl.uniform2f(u.size,width,height);gl.uniform1f(u.shape,shape);
  gl.uniform1f(u.accent,s.accent);gl.uniform4fv(u.motion,motion);gl.uniform4fv(u.waves,waves);
  gl.uniform1f(u.zoom,zoom);
  gl.uniform4f(u.voice,warp,palette,s.tint,s.pan);
  gl.uniform4f(u.flow,s.phase,head,hit,shape===64?s.hilbert.activity:dir);
  gl.uniform1f(u.order,level);gl.uniform1f(u.growth,1+level-n);
  gl.uniform1f(u.angle,light);gl.uniform1f(u.clock,clock);
  gl.uniform1f(u.count,obj.count);gl.uniform1f(u.contour,model&1);
  const gap=shape===64?1.68*((1+level-n)/(2**n-1)+(n-level)/(2**(n-1)-1)):0;
  const rim=gap ? .84+.5*gap : 0;
  if(shape===64){
   gl.uniform1f(u.rim,rim);
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
   const side=Math.min(width,height),dx=width/(side*zoom),dy=height/(side*zoom);
   hilbertMirrors(pose,gap,dx,dy,(eye,sx,sy,tx,ty)=>{
    gl.uniform4f(u.tile,sx,sy,tx,ty);
    if(!tx){
     gl.uniform1f(u.firstStep,-1);
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,2);
    }
    // Clipping a reflected square must keep the bridges at the seams.
    const clip=n>=7&&(tx||ty||zoom>1.6);
    const ranges=clip?hilbertRanges(obj.lines,n,eye,dx,dy):[0,obj.count];
    for(let j=0;j<ranges.length;j+=2){
     gl.uniform1f(u.firstStep,ranges[j]);
     gl.vertexAttribPointer(0,4,gl.UNSIGNED_SHORT,false,4,4*ranges[j]);
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,ranges[j+1]-ranges[j]);
    }
   });
  }else gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,obj.count);
  const persist=shape===64&&optics&&!calm&&!!(channels&32768);
  if(optics){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.bindVertexArray(empty);
   if(persist){
    history??=hilbertHistory();
    history(width,height,cameraDt,!remembered);
   }
   gl.useProgram(optical.program);
   gl.uniform1f(optical.u.rim,rim);
   if(rim){
    gl.uniform4fv(optical.u.lens,pose);gl.uniform1f(optical.u.zoom,zoom);
    gl.uniform4fv(optical.u.flare,s.hilbert.flare);
    gl.uniform1i(optical.u.traces,2);gl.uniform1i(optical.u.persistence,persist);
   }
   gl.uniform1f(optical.u.lod,Math.log2(Math.min(width,height)/720));
   gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);
  }
  remembered=persist;
  if(a.directWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 }};
}
