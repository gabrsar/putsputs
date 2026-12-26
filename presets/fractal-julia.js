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
 if(s.shape===8)s.penta=null;
 if(s.shape===4||(shape===4&&s.shape===0)){
  s.shader?.dispose();s.shader=null;s.mandel4=null;
 }
 if(s.shape===32)s.tree32=null;
 if(shape===0)s.juliaDuet={bend:0,age:10,time:0,weight:0};
 if(s.shape===256)s.levy=null;
 if(s.shape===16)s.koch=null;
 if(s.shape===128)s.dragon=null;
 if(s.shape===512)s.gosper=null;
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
 if(shape===16){
  const step=response?visualDt:visualDt/Math.max(1,a.rhythm?.speed??1);
  const coast=kochCoast(s,a,model,side,dt,step,channels);
  s.order=coast.level+coast.ice*((coast.crystal??coast.level)-coast.level);
  s.curves.draw(p,a,model,shape,s.order,s.drive,s.color,s.clock,framing,light,hit,s,step,channels);
  return;
 }
 if(shape===8){
  const step=response?visualDt:visualDt/Math.max(1,a.rhythm?.speed??1);
  pentaflakeScore(s,a,live,dt,step,side,channels,model);
  s.order=Math.max(...s.penta.open);
  s.curves.draw(p,a,model,shape,s.order,s.drive,s.color,s.clock,framing,light,hit,s,step,channels);
  return;
 }
 if(shape===512){
  // A fixed lattice keeps the same six crossings throughout a dive.
  const step=response?visualDt:visualDt/Math.max(1,a.rhythm?.speed??1);
  s.order=side<225?2:side<1480?3:4;
  s.gosper??=gosperScore(seed);
  gosperAdvance(s.gosper,s,live,step,dt,channels,model,calm,waves[0]===0?hit:0);
  s.curves.draw(p,a,model,shape,s.order,s.drive,s.color,s.clock,framing,light,hit,s,step,channels);
  return;
 }
 const [base,limit]={
  32:[7,side<280?8:side<500?9:side<960?10:11],64:[3,10],
  128:[7,side<310?8:side<530?9:side<980?11:12],256:[7,side<300?8:side<500?9:side<950?10:11],
 }[shape];
 if(shape===256)levyAdvance(s,live,dt,visualDt,impact,calm,seed);
 const goal=shape===256&&energy<.018?base:shape===64?hilbertOrder(s,a,dt,framing,side,depth&&!calm):
  shape===128?dragonOrder(s,a,p,model,base,limit,calm,dt,hit,impact):
  base+(limit-base)*Math.min(1,1.09*s.detail);
 s.targetOrder??=base;s.order??=base;
 // Schmitt thresholds prevent a sustained passage from leaving a half-open
 // motif or fluttering between orders. Resize uses the same handoff.
 if(Math.abs(goal-s.targetOrder)>.58)s.targetOrder=Math.round(goal);
 const rate=shape===128?visualDt*(s.targetOrder<s.order?1.85:1.22):
  shape===256?visualDt*1.18:dt*(shape===64?(s.targetOrder<s.order?2.15:1.52):2.1);
 s.order=calm?base:s.order+Math.max(-rate,Math.min(rate,s.targetOrder-s.order));
 const f=s.order%1,order=Math.floor(s.order)+f*f*(3-2*f);
 if(shape===256)levyWeave(s,order,seed,calm);
 const pace=shape===64?(.005+.008*s.drive+.001*Math.sin(s.clock*.137))*hilbertRate(order):
  (.016+.030*s.drive+.057*hit+.004*Math.sin(s.clock*.137))*Math.min(1,2**(4.5-order));
 s.travel+=visualDt*pace;
 // Keep the camera and the 30 s orbit on the visual speed control, without
 // the extra acceleration applied to individual pulses by the beat clock.
 const cameraDt=response?visualDt:visualDt/Math.max(1,a.rhythm?.speed??1);
 if(shape===32){
  s.tree32??=binaryTree32(a.seed??1337);
  growTree32(s.tree32,order,cameraDt);
 }
 if(shape===64){
  s.hilbert??=hilbertLight(a.seed??1337);
  if(model&2&&!calm)s.lens??=hilbertCamera();
  else s.lens=null;
  const span=Math.max(0,Math.min(1,(opts.hilbertJitter??50)/100));
  s.hilbert.advance(live,dt,visualDt,order,paint,impact&&!calm,waves[0]===0?hit:0,span,a.spectrum,a.binHz,cameraDt);
 }
 s.curves.draw(p,a,model,shape,order,s.drive,s.color,s.clock,framing,light,hit,s,cameraDt,channels);
 return;
}
if(s.curves){s.curves.dispose();s.curves=null;}
if(shape===4)return mandelbrot4();
const julia=shape===0;
if(!s.shader){
 s.shader=ShaderStudio.compile(`#version 300 es
 precision highp float;
 out vec4 fragColor;
 uniform vec2 resolution,cameraCenter,juliaParameter;
 uniform vec3 reaction;
 uniform vec2 juliaSong;
 uniform vec4 arrayMotion,waves;
 uniform float time,quality,cameraZoom,isJulia,model,light;
 float front(float d,float age,float force){
  float x=(d-age*.8)*12.;
  return force*exp(-x*x-1.65*age);
 }
 vec3 sampleSet(vec2 pixel){
  vec2 p=(pixel-.5*resolution)*2.7/(resolution.y*cameraZoom)+cameraCenter;
  bool julia=isJulia>.5;
  if(julia&&resolution.y>resolution.x){vec2 d=p-cameraCenter;p=cameraCenter+vec2(d.y,-d.x);}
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
  float n=0.,trap=8.,d2=1.;
  int steps=int(58.+quality*7.+min(27.,max(0.,log2(cameraZoom)*5.)));
  for(int i=0;i<110;i++){
   if(i>=steps)break;
   if(julia)d2=min(1.e30,d2*4.*dot(z,z));
   z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
   float r2=dot(z,z);
   if(julia&&i<14){
    // A displaced circle pulled back through successive inverse branches.
    vec2 q=z-vec2(.16,.18)*(1.-alt);
    float width=clamp(3.1*sqrt(d2)/(resolution.y*cameraZoom),.00001,.075);
    trap=min(trap,abs(dot(q,q)-.48)/width);
   }
   if(r2>128.){n=float(i)+2.-log2(log2(r2)*.5);break;}
  }
  float scale=log2(max(1.,n+2.));
  float coast=smoothstep(1.,5.,scale);
  float pulse=front(1.-coast,waves.x,waves.y)+front(1.-coast,waves.z,waves.w);
  float accent=clamp(reaction.y+reaction.z*.38,0.,1.),treble=arrayMotion.z;
  vec3 col;
  if(julia){
   // Exterior distance in screen pixels, using |(f^n)'|².
   float rr=dot(z,z);
   float dist=n>0. ? .5*log(rr)*sqrt(rr/max(1.e-28,d2))*resolution.y*cameraZoom/2.7:1.e5;
   float rim=exp(-1.35*dist),halo=exp(-.36*dist);
   // Opposed light on the two sheets of z². The geometry stays symmetric.
   float side=2.*smoothstep(-.22,.22,p.x-.21*p.y)-1.;
   float voice=sin(.89*time+.32*light-1.35*scale+1.9*arrayMotion.y);
   float weight=clamp(.5+side*(.5*voice+.41*juliaSong.x),0.,1.);
   float tide=7.2*scale-.29*time+1.8*glint;
   float lane=pow(.5+.5*cos(tide),7.);
   float fold=pow(.5+.5*cos(tide*3.+.6*relief),12.);
   float shore=smoothstep(2.1,4.9,scale);
   float strand=exp(-trap*trap-.035*dist)*smoothstep(.23,.83,coast);
   float path=.43*r+.15*(1.-shore)+.07*side;
   float swell=front(path,waves.x,waves.y)+front(path,waves.z,waves.w);
   vec3 jade=mix(vec3(.018,.86,.63),vec3(.12,.52,1.),alt*.87+.12*accent);
   vec3 gold=mix(vec3(1.,.64,.17),vec3(1.,.32,.12),accent);
   vec3 silk=vec3(.46,.99,.89);
   float body=.09+.29*weight+.25*arrayMotion.x;
   col=vec3(.002,.006,.014);
   col+=jade*(.07+lane*.4+fold*.19)*coast*body*(1.-.9*model);
   col+=jade*halo*(.12+.27*weight+.27*arrayMotion.x);
   col+=mix(jade,silk,glint)*rim*(.27+.82*weight+.57*swell);
   col+=gold*strand*(.09+.96*treble+.24*accent+1.35*juliaSong.y)*(.26+weight);
   col+=gold*shore*(lane*lane+.32*fold)*exp(-.019*dist)*(.04+.27*weight+.34*arrayMotion.x);
   col+=silk*(fold*coast*(model*.42+.07*treble)+swell*(rim+.73*strand+.42*lane*shore));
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
function juliaView(c,fit,detail){
 // The other inverse of the repelling fixed point A is -A.
 // Follow -A, its inverse, then their half-turns, always with this frame's c.
 const lens=s.juliaDuet;
 if(calm)lens.time=lens.weight=0;
 lens.weight=follow(lens.weight,model&2&&!calm?1:0,.65);
 if(lens.weight>.999)lens.weight=1;
 if(lens.weight<.001){lens.time=0;return [0,0,Math.log(fit)];}
 const real=.25-c[0],root=Math.sqrt((Math.hypot(real,c[1])+real)*.5);
 const x=root-.5,y=-c[1]/(2*root);
 const u=Math.sqrt((Math.hypot(x-c[0],y-c[1])+x-c[0])*.5),v=(y-c[1])/(2*u);
 if(model&2)lens.time+=visualDt*(.94+.16*detail);
 const cycle=lens.time/15,index=Math.floor(cycle)%4,t=cycle%1;
 const smooth=value=>{const w=Math.min(1,Math.max(0,value));return w*w*(3-2*w);};
 const fall=smooth((t-.06)/.48)*(1-smooth((t-.6)/.38));
 // When Bungee is switched off mid-dive, pull back before leaving the target.
 const pan=smooth(t/.29)*(1-smooth((t-.75)/.25))*smooth(lens.weight/.3)*(index<2?1:-1);
 return [(index%2?u:x)*pan,(index%2?v:y)*pan,Math.log(fit)+fall*lens.weight*3.14];
}
function juliaOrbit(){
 const duet=s.juliaDuet;
 duet.age+=dt;
 if(!impact||calm)duet.age=10;
 else if(waves[0]===0&&waves[1]>.9&&(live.previous?.[0]??bass)>.91&&duet.age>3)duet.age=0;
 s.shader.setUniform('juliaSong',[s.pan,duet.age<3?Math.exp(-duet.age*2.5):0]);
 // Drift across the period-two bulb slowly, independently of treble.
 duet.bend=formula&&!calm?follow(duet.bend,s.drive,1.25,2.1):0;
 return [-.8+.0014*Math.sin(s.clock*.117)+.027*duet.bend,
         .144+.0017*Math.sin(s.clock*.083)+(.013+.004*Math.sin(s.clock*.057))*duet.bend];
}
const c=julia?juliaOrbit():[-.768+.012*Math.sin(s.clock*.081)+.024*s.drive,.126+.013*s.air+.006*Math.sin(s.clock*.055)];
const zoomGain=response?1:opts.audioZoom??.65;
const detail=s.detail*zoomGain;
const aspect=p.width/p.height;
const fit=julia?Math.min(1.16,(a.presetParams?.juliaCameraFit??.77)*Math.max(aspect,1/aspect))*Math.min(1,aspect):Math.min(.986,p.width/p.height*.885);
const base=julia?null:[-.69+.085*detail,.024*detail,Math.log(fit)];
const targets=julia?null:[[-.743643887,.131825904,4.8],[-.10109636,.95628651,4.5],[-1.25066,.02012,4.6],[-.77568377,.13646737,4.4]];
const view=julia?juliaView(c,fit,detail):window.avsFractalBungee(s,visualDt,base,targets,detail,!!(model&2)&&!calm);
const rw=Math.max(1,Math.round(p.width*a.shaderScale)),rh=Math.max(1,Math.round(p.height*a.shaderScale));
for(const [name,value]of Object.entries({
 resolution:[rw,rh],cameraCenter:view.slice(0,2),cameraZoom:Math.exp(view[2])*framing*(1+detail*(julia?.16:.294)),
 juliaParameter:c,time:s.clock,quality:a.shaderTier??2,isJulia:julia?1:0,model:model&1,light,
 arrayMotion:motion,waves,reaction:[s.drive,s.color,s.tint]
}))s.shader.setUniform(name,value);
s.shader.draw(p,a);

function mandelbrot4(){
 // Critical orbit centres (periods 3, 4 and 5), offset a little towards
 // the satellite bulb so that the child reads like its parent at rest.
 const coast=s.mandel4??={
  leg:0,route:0,rest:0,returning:false,flare:0,cool:0,
  targets:[[-1.766,0,49],[-.1608,1.035,102],[.35773,.64495,168],
           [-1.6279,0,168],[-.0422,-.98606,168],[-1.25535,.38178,168]]
 };
 const jump=!!(model&2)&&!calm,gain=response?1:opts.audioZoom??.65;
 const step=visualDt/(response?1:Math.max(1,a.rhythm?.speed??1));
 const strength=depth?s.detail*gain:0;
 const active=jump||(strength>.21&&energy>.06);
 // Change destination only at the full view, including after a live
 // variation toggle. A short dropout should not reverse the camera.
 if(!coast.leg)coast.island=(coast.route+(model&524288?1:0))%coast.targets.length;
 coast.rest=active?0:coast.rest+step;
 if(calm){coast.leg=0;coast.returning=false;}
 else if(coast.returning||coast.rest>.55){
  coast.leg=Math.max(0,coast.leg-step/5.6);
  if(!coast.leg){
   if(coast.returning)coast.route=(coast.route+1)%coast.targets.length;
   coast.returning=false;
  }
 }else if(active){
  coast.leg+=step*(jump?1.28:Math.min(1.22,strength*2.25))/6.1;
  if(coast.leg>=1.26)coast.returning=true;
 }
 const t=Math.min(1,coast.leg),dive=t*t*(3-2*t);
 const [x,y,limit]=coast.targets[coast.island];
 const fit=Math.min(.98,.882*p.width/p.height);
 const zoom=limit**dive;
 const drift=jump ? .045 : Math.min(.04,strength*.055);
 const k=(1-dive)/zoom;
 const center=dive?[x+(-.69-x)*k,y*(1-k)+.26*Math.sin(Math.PI*dive)/zoom]:[-.69,0];
 const height=Math.max(1,Math.round(p.height*a.shaderScale)),width=Math.max(1,Math.round(p.width*a.shaderScale));
 // Keep eight float32 increments per pixel near |Re c| in [1,2).
 const cameraZoom=Math.min(zoom*fit*framing*(1+drift*(1-dive)),2.7*1048576/height);
 coast.cool-=dt;
 coast.flare=impact&&!calm?coast.flare*Math.exp(-dt*2.45):0;
 // Use the unsmoothed band at launch. The body has not risen yet at 60 Hz.
 if(impact&&!calm&&waves[0]===0&&waves[1]>.93&&(live.previous?.[0]??bass)>.92&&coast.cool<=0){
  coast.flare=1;coast.cool=4;
 }
 if(!s.shader){
  s.shader=ShaderStudio.compile(`#version 300 es
  precision highp float;
  out vec4 fragColor;
  uniform vec2 resolution,cameraCenter,sun;
  uniform vec3 reaction;
  uniform vec4 arrayMotion,waves;
  uniform float time,quality,cameraZoom,model,pan,flare;
  float swell(float d,float age,float amp){
   float x=(d-age*1.05)*10.;
   return amp*exp(-x*x-age*1.9);
  }
  vec3 sea(vec2 pixel){
   float pitch=2.7/(resolution.y*cameraZoom);
   vec2 c=cameraCenter+(pixel-.5*resolution)*pitch;
   vec2 u=c-vec2(.25,0.),b=c+vec2(1.,0.);
   float q=dot(u,u),bulb=dot(b,b);
   vec3 ink=vec3(.003,.005,.016);
   if(q*(q+u.x)<.25*c.y*c.y-.000001||bulb<.0625-.000001)return ink;
   vec2 z=vec2(0.),dz=vec2(0.);
   float n=0.,m=0.,nearOrbit=1.;
   int steps=int(76.+quality*9.+max(0.,log2(cameraZoom))*11.);
   for(int i=0;i<208;i++){
    if(i>=steps)break;
    dz=2.*vec2(z.x*dz.x-z.y*dz.y,z.x*dz.y+z.y*dz.x)+vec2(1.,0.);
    z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
    m=dot(z,z);
    if(i>=2)nearOrbit=min(nearOrbit,m);
    if(m>256.){n=float(i)+2.-log2(.5*log2(m));break;}
   }
   if(n==0.)return ink;
   // z / dz gives the outward normal. The distance estimate is in
   // screen pixels, so the illuminated shelf stays narrow at every scale.
   vec2 normal=normalize(vec2(dot(z,dz),z.y*dz.x-z.x*dz.y));
   float dist=.5*log(m)*sqrt(m/max(1.e-30,dot(dz,dz)))/pitch;
   float level=log2(n+2.),alt=arrayMotion.w;
   float coast=smoothstep(1.1,4.7,level);
   float relief=.5+.5*dot(normal,sun);
   float bank=1./(1.+dist*(.46-.15*reaction.x));
   float edge=1./(1.+dist*2.15);
   float lamp=relief*relief;
   float low=arrayMotion.x,mid=arrayMotion.y,high=arrayMotion.z;
   float panLight=1.+pan*.64*(2.*pixel.x/resolution.x-1.);
   // Smooth escape count is logarithmic in exterior potential.
   // Suppress harmonics once adjacent contours fall below a pixel.
   float phase=level*(1.53+.27*alt)-time*.079;
   float slope=3.75/max(.001,(n+2.)*dist);
   float line=abs(fract(phase+.5)-.5);
   float fine=abs(fract(phase*4.+.5)-.5);
   float major=(1.-smoothstep(.009,.033+min(.2,slope),line))*(1.-smoothstep(.1,.42,slope));
   float minor=(1.-smoothstep(.012,.062+min(.25,slope*3.),fine))*(1.-smoothstep(.03,.11,slope));
   float swellPos=log2(1.+dist*480./min(resolution.x,resolution.y))*.29;
   float pulse=swell(swellPos,waves.x,waves.y)+swell(swellPos,waves.z,waves.w);
   // Close returns of the critical orbit pick out satellites.
   float islands=exp(-nearOrbit*44.)*coast;
   float bulbs=exp(-16.*abs(bulb-.0625));
   float glint=high*panLight*islands*bank;
   float tide=.5+.5*cos(6.2831853*phase);
   vec3 water=mix(vec3(.073,.154,.68),vec3(.02,.46,.72),.48*alt+.39*reaction.y);
   vec3 copper=mix(vec3(1.,.355,.096),vec3(1.,.57,.19),clamp(reaction.y+.55*reaction.z,0.,1.));
   vec3 foam=vec3(.85,.94,1.);
   vec3 col=ink+water*coast*(.046+.28*relief+.14*mid)*(.22+.78*tide);
   col+=water*minor*(.11+.41*mid+.19*relief)*coast;
   col+=copper*major*(.1+.53*lamp+.26*mid)*coast;
   col+=copper*bank*(.14+.61*lamp+.16*low);
   if(model>.5)col=ink+water*minor*.32*coast+copper*major*(.38+.54*relief)*coast+copper*bank*.14;
   col+=mix(copper,foam,.58)*edge*(.53+.39*lamp+.19*reaction.x);
   col+=copper*(low*(.22+.5*lamp+.86*bulbs)*bank*(1.-.64*islands)+pulse*(.21+.61*lamp+.35*bank));
   col+=water*(.14+.43*lamp)*islands*bank;
   col+=foam*(glint*(.59+.82*lamp)+flare*(.19+islands)*bank*(.3+lamp));
   return col;
  }
  void main(){
   vec2 px=gl_FragCoord.xy;
   vec3 col;
   if(quality>=3.){
    vec2 d=vec2(.125,.375);
    col=.25*(sea(px-d)+sea(px+d)+sea(px+vec2(d.y,-d.x))+sea(px+vec2(-d.y,d.x)));
   }else if(quality>=2.)col=.5*(sea(px-.24)+sea(px+.24));
   else col=sea(px);
   col*=1.-.45*smoothstep(.29,.72,length(px/resolution-.5));
   fragColor=vec4(1.-exp(-1.38*col),1.);
  }`);
  s.dispose=s.shader.dispose;
 }
 const angle=light+motion[1]*1.28+.087*s.clock;
 for(const [key,value] of Object.entries({
  resolution:[width,height],cameraCenter:center,cameraZoom,sun:[Math.cos(angle),Math.sin(angle)],
  quality:a.shaderTier??2,model:model&1,time:s.clock,arrayMotion:motion,waves,pan:s.pan,flare:coast.flare,
  reaction:[s.drive,s.color,s.tint]
 }))s.shader.setUniform(key,value);
 s.shader.draw(p,a);
}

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

// The hinge stays at (.1,-.38) at every order. Focus follows the seam
// towards (.1,-.095), a double visit already present at order six.
function dragonOrder(s,a,p,model,base,limit,calm,dt,hit,impact){
 const d=s.dragon??={focus:0,peak:0,lead:1,previous:1,pass:0,armed:true,reach:.56};
 // Repeated phrases can linger on the whole silhouette or dive deeper.
 // A held level cannot advance this sequence again until it falls.
 if(s.detail<.3)d.armed=true;
 if(d.armed&&s.detail>.51){
  d.armed=false;
  d.reach=.56+.39*Math.sin(2.4*d.pass++);
 }
 const bungee=(model&2)&&!calm;
 const reach=.5-.5*Math.cos(.31*s.clock);
 const focus=calm?0:bungee?.96*reach*reach:d.reach*s.detail**3;
 d.focus=calm?0:d.focus+(focus-d.focus)*-Math.expm1(-dt/.72);
 const fit=Math.min(1.46,1.035*Math.max(1,p.width/p.height));
 d.zoom=fit*(1+2.6*d.focus);
 if(!impact||calm)d.peak=0;
 else{
  d.peak*=Math.exp(-dt/.72);
  if(s.waves[0]===0&&hit){
   d.previous=d.lead;
   d.lead=Math.abs(s.pan)>.23?Math.sign(s.pan):-d.lead;
   if(hit>.91&&d.peak<.075)d.peak=1;
  }
 }
 const cap=a.shaderTier===0?Math.min(9,limit):limit;
 return base+Math.min(cap-base,(cap-base-1)*s.detail+1.62*s.drive);
}

// Clip the two visits to a shared lattice point on their own sides.
// Parent corners keep their address. A new corner opens from the exact
// midpoint of the parent edge, leaving the joining strokes continuous.
function dragonRibbon(n){
 const count=2**n,lines=new Float32Array(count*24);
 for(const parent of [false,true]){
  const path=constructCurve(128,parent?n-1:n),stride=parent?2:1;
  const seen=new Map(),contact=new Float32Array(count+1);
  for(let i=0;i<=count;i+=stride){
   const k=i===count?path.length-3:i/stride*5;
   // Quantize roundoff far below the finest lattice spacing.
   const key=Math.round(path[k]*4096)*16384+Math.round(path[k+1]*4096);
   if(seen.has(key)){
    const j=seen.get(key);
    contact[i]=contact[j]=j<count/2&&i>count/2?1:.42;
   }else seen.set(key,i);
  }
  const offset=parent?4:0;
  const cutAt=i=>i===count/2||!i||i===count?0:contact[i]?.32:.105;
  for(let i=0;i<=count;i++){
   const k=i===count?path.length-3:Math.floor(i/stride)*5,j=i*24;
   const middle=i%stride;
   // The two bevels can differ. Split the visible leg halfway so a
   // travelling pulse keeps its position when we change buffers.
   const cut=middle?.5*(1+cutAt(i-1)-cutAt(i+1)):cutAt(i);
   for(let axis=0;axis<2;axis++){
    const x=path[k+axis];
    const exit=cut?x+cut*(path[k+axis+2]-x):x;
    const entry=middle?exit:cut?x+cut*(path[k+axis-5]-x):x;
    // One bevel and one outgoing leg per visit, 12 floats each.
    if(i)lines[j-10+offset+axis]=entry;
    if(i<count){
     lines[j+offset+axis]=entry;
     lines[j+2+offset+axis]=lines[j+12+offset+axis]=exit;
    }
   }
   if(i<count){
    lines[j+(parent?10:8)]=contact[i];
    lines[j+9]=lines[j+11]=lines[j+21]=i/count;
    lines[j+23]=(i+1)/count;
   }
  }
 }
 return lines;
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
// Group order-three cells by distance from the centre. Each ring has
// quarter-turn symmetry, with the inner twelve cells reserved for bass.
// Spatial neighbours need not be consecutive visits on the Hilbert path.
function hilbertOrbits(){
 const grid=hilbertGrid(3),rings=Array.from({length:5},()=>[]);
 const angle=k=>Math.atan2(grid[k*2+1]-3.5,grid[k*2]-3.5);
 for(let k=0;k<64;k++){
  const r=(grid[k*2]-3.5)**2+(grid[k*2+1]-3.5)**2;
  rings[r<1?0:r<3?1:r<8?2:r<13?3:4].push(k);
 }
 const paths=[];
 for(const ring of rings){
  ring.sort((a,b)=>angle(a)-angle(b));
  for(let i=0;i<ring.length;i++){
   paths[ring[i]]=ring.map((_,j)=>(ring[(i+j)%ring.length]+.5)/64);
  }
 }
 return paths;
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
 const sites=hilbertSites(),orbits=hilbertOrbits();
 let orbitTime=0;
 const bands=Array.from({length:36},(_,i)=>{
  const anchor=sites[i%12][Math.floor(i/12)];
  address[i]=anchor;
  return {path:orbits[Math.floor(anchor*64)],from:anchor,to:anchor,mix:0,glide:0,
   body:0,last:0,ready:true,cool:0,carry:0,slot:0,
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
   const frontPower=(wave===lead?.68:.96)*tail*Math.max(0,1-(u/life)**3);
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
 const space=new Float32Array(4);
 return {strip,points,address,levels,sites,burst,flare,space,activity:0,
 advance(live,dt,travel,level,paint,impact,beat=0,span=0,fft,hz,orbitDt=travel){
  const fine=analyse(fft,hz,dt);
  strip.fill(0);burst[2]=flare[3]=0;
  for(const spark of sparks)spark.age=impact?spark.age+travel:2;
  const scale=2**(.79*(4-level)),speed=.042*hilbertRate(level);
  const phase=orbitTime/30,swell=Math.sin(2*Math.PI*phase);
  lock-=dt;
  let best=0,winner=null,loudest=0,energy=0;
  for(let i=0;i<36;i++){
   const b=i%12,band=bands[i],sum=weights[b]+weights[b+12]+weights[b+24];
   const value=(live.spectrum?.[b]??0)*(fine&&sum>0?weights[i]/sum:Number(i<12));
   const rise=(value-band.last)/Math.max(.001,dt);
   levels[i]=paint||impact?value:0;
   energy+=levels[i]*levels[i];
   // Move the sustained light between two visits, never through the
   // unrelated stretch of curve between them. Pitch stays local to both.
   const path=band.path,pos=phase*path.length,step=Math.floor(pos),f=pos-step;
   band.from=path[step];band.to=path[(step+1)%path.length];
   band.mix=f*f*(3-2*f);
   const pitch=fine?centers[i]*span/64:0;
   band.glide+=(pitch-band.glide)*(band.last<.01?1:-Math.expm1(-travel/.078));
   band.body+=(value-band.body)*-Math.expm1(-dt/.27);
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
     // New attacks follow the brighter cell. A pulse already in flight
     // keeps its origin, asymmetry and particles through the hand-off.
     wave.at=(band.mix<.5-1e-9?band.from:band.to)+pitch;
     if(wave===lead)lead=null;
     address[i]=wave.at;band.ready=false;band.cool=.104;
     // Ordinary attacks drive the travelling light independently of
     // the percentile gate, which owns only the explosive accent.
     const strength=Math.min(.78,.16+.32*Math.sqrt(value)+.24*Math.min(1,rise/3)+.14*attack);
     wave.age=wave.distance=0;wave.strength=strength;wave.scale=scale*(.75+.25*strength);
     wave.life=.88+.26*strength;wave.speed=(.96+.38*strength)*(1+.14*swell);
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
  // The shared bands set the depth and speed of the passing folds.
  // Integrate velocity: a new kick never teleports an existing segment.
  const drive=Math.min(1,.83*Math.sqrt(energy)+.48*loudest);
  const bass=live.body?.[0]??0,treble=live.body?.[2]??0;
  const push=Math.min(1,bass+.75*(live.attack?.[0]??0));
  if(impact){
   space[1]+=(drive-space[1])*-Math.expm1(-dt/(drive>space[1]?.11:.5));
   space[2]+=(push-space[2])*-Math.expm1(-dt/(push>space[2]?.055:.29));
   space[3]+=(treble-space[3])*-Math.expm1(-dt/.14);
   space[0]=(space[0]+travel*space[1]*(.084+.38*space[2]**2+.07*(live.body?.[1]??0)))%100;
  }else space.fill(0);
  if(!impact){lead=null;lock=0;this.activity=paint?Math.min(1,10*loudest):0;}
  if(rankPeak(best,dt)&&lock<=0&&winner){
   lead=winner;leadStart=lead.age;lead.scale=scale*1.8;lead.strength=1.22;lead.life=1.48;lead.speed=1.33;
   lock=1.5;
  }
  for(let i=0;i<36;i++){
   const band=bands[i];
   const power=Math.max(0,Math.min(1,(levels[i]-.012)*1.55));
   if(paint&&power>0){
    const width=(.003+.012*power)*Math.min(1,scale);
    if(impact){
     // Follow pitch between attacks, independently of the fronts in flight.
     // A changing note lights up a longer stretch than a stationary tone.
     const lift=Math.min(1,Math.max(0,(levels[i]-band.body)*5));
     const glow=.46*Math.sqrt(power)+.19*lift;
     const radius=width*(1.05+.62*lift);
     light(band.from+band.glide,radius,glow*Math.sqrt(1-band.mix));
     if(band.mix>0)light(band.to+band.glide,radius,glow*Math.sqrt(band.mix));
    }else light(address[i],width,.85*power);
   }
   if(impact)for(const wave of band.waves)spread(band,wave,travel,speed);
  }
  if(impact)orbitTime=(orbitTime+orbitDt)%30;
 },
 project(lines,level,reverse,pose,zoom,aspect){
  let count=0;
  // Fade the lens wave as its source leaves the frame.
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
   const k=6*count++,fade=spark.power*(1-t)**1.35;
   const drag=Math.exp(-3.4*spark.age);
   points[k]=spark.x+spark.vx*d;points[k+1]=spark.y+spark.vy*d-.055*spark.age**2;
   points[k+2]=spark.vx*drag;points[k+3]=spark.vy*drag-.11*spark.age;
   points[k+4]=fade;points[k+5]=spark.size*(1-.44*t);
  }
  return count;
 }};
}

// Binary heap: children 2i and 2i+1 inherit the exact endpoint, direction
// and travelled length of i. A ten-bit leaf address names the entire route.
function binaryTree32(seed){
 return {lines:new Float32Array((2047+160)*12),pollen:new Float32Array(160*6),
  sap:new Float32Array(5*4),address:seed&1023,quiet:2,since:9,
  opening:0,previousLow:0,previousHigh:0,emitted:0,peakCooldown:0,highCooldown:0,
  zoom:1,eyeX:0,eyeY:0,flight:12,route:seed&1023};
}
function growTree32(tree,level,step){
 const {lines,sap,pollen}=tree,reverse=motion[3];
 // The five uniforms carry age, strength, address and reflection distance.
 const low=live.attack?.[0]??0,top=live.attack?.[2]??0;
 const strike=impact&&!calm&&low>.34&&low-tree.previousLow>.12;
 const scatter=(channels&262144)&&!calm&&top>.26&&top-tree.previousHigh>.1;
 tree.previousLow=low;tree.previousHigh=top;
 tree.peakCooldown-=dt;tree.highCooldown-=dt;tree.since+=dt;
 // A rest re-arms the phrase. In a long passage only a fresh bass
 // attack can take a different fork. In-flight waves retain their route.
 const active=energy>.055;
 if(!active)tree.quiet+=dt;
 if(!calm&&impact&&((tree.quiet>.55&&(active||strike))||
    (strike&&tree.since>6&&(live.phrase??energy)>.18))){
  tree.address=(tree.address+633+Math.round((live.pan??0)*96))&1023;
  tree.since=tree.quiet=0;
 }
 if(active)tree.quiet=0;
 for(let i=0;i<sap.length;i+=4){
  sap[i]+=dt;
  if(!impact||calm||sap[i]>2.35)sap[i+1]=0;
 }
 const peak=strike&&(live.previous?.[0]??bass)>.90&&tree.peakCooldown<=0;
 if(strike){
  // Keep one slot for a returning peak even under rapid syncopation.
  if(sap[17]<=0||sap[19]===0)sap.copyWithin(16,12,16);
  sap.copyWithin(4,0,12);
  sap[0]=0;sap[1]=low;sap[2]=tree.address;sap[3]=peak?-1:0;
  if(peak)tree.peakCooldown=5;
 }
 const n=Math.ceil(level),end=2**n,lightward=Math.sin(.19*s.clock+seed*6.28);
 tree.opening=formula&&!calm?follow(tree.opening,mid,.37,.83):0;
 const opening=.502+.092*tree.opening+.042*motion[1];
 const tilt=.031*lightward+.055*s.pan;
 let length=.442,limit=2,gen=0,amount=1;
 for(let i=1;i<end;i++){
  if(i===limit){
   limit*=2;gen++;length*=gen>5 ? .681 : .714;amount=Math.min(1,level-gen);
  }
  const j=12*(i-1),parent=12*((i>>1)-1),direction=i&1?1:-1;
  const joint=i>1?lines[parent+5]:0;
  const bias=reverse ? .082*Math.sin(2.4*gen) : 0;
  const angle=i===1?0:lines[parent+4]+direction*(opening+.025*Math.sin(gen*1.68))
    +bias+tilt-.048*Math.sin(lines[parent+4]);
  const span=amount*length;
  lines[j]=i===1?0:lines[parent+2];lines[j+1]=i===1?-.845:lines[parent+3];
  lines[j+2]=lines[j]+span*Math.sin(angle);
  lines[j+3]=lines[j+1]+span*Math.cos(angle);
  lines[j+4]=angle;lines[j+5]=joint+span;
  lines[j+8]=gen;lines[j+9]=joint;lines[j+10]=i;
  lines[j+11]=Math.max(0,1-Math.abs(level-gen-1));
 }
 // Freeze the actual path length when the front reaches the growing
 // canopy. Only an exceptional strike sends a cold reflection back.
 const distance=lines[(end-2)*12+5];
 for(let i=0;i<sap.length;i+=4){
  if(sap[i+3]<0&&1.46*sap[i]>=distance)sap[i+3]=distance;
 }
 // Emit in world space from the outermost live tips. A detached grain
 // keeps its own momentum as the branch bends or retracts.
 if(scatter&&tree.highCooldown<=0){
  tree.highCooldown=.13;
  const grains=Math.ceil((peak?50:18)*top);
  for(let k=0;k<grains;k++){
   const id=tree.emitted++,j=(id%160)*6;
   const tip=(end/2+((id*349+tree.address)%(end/2))-1)*12;
   pollen[j]=lines[tip+2];pollen[j+1]=lines[tip+3];
   pollen[j+2]=.134*Math.sin(id*2.399)+.07*s.pan;
   pollen[j+3]=.105+.095*Math.cos(id*1.31);
   pollen[j+4]=1;pollen[j+5]=.5+.5*Math.sin(id*4.37);
  }
 }
 let count=end-1;
 for(let i=0;i<pollen.length;i+=6){
  if(calm||!(channels&262144))pollen[i+4]=0;
  if(pollen[i+4]<=0)continue;
  const j=count++*12;
  lines[j]=pollen[i];lines[j+1]=pollen[i+1];
  lines[j+2]=lines[j]+.003;lines[j+3]=lines[j+1]+.002;
  lines[j+8]=-1;lines[j+10]=pollen[i+5];lines[j+11]=pollen[i+4];
  pollen[i]+=step*pollen[i+2];pollen[i+1]+=step*pollen[i+3];
  pollen[i+3]-=step*.105;pollen[i+4]-=step*(.72+.43*pollen[i+5]);
 }
 tree.count=count;
 tree.flight+=step;
 if(!(model&2)||calm){
  tree.flight=12;tree.eyeX=tree.eyeY=0;tree.zoom=1;
 }else{
  if(tree.flight>=11&&(!channels||strike||(active&&s.detail>.32))){
   tree.flight=0;tree.route=tree.address;
  }
  // Sample successive shared vertices on one route, then ease back out.
  const progress=Math.min(1,tree.flight/5.6),u=progress*progress*(3-2*progress);
  const inOut=Math.max(0,Math.min(1,tree.flight/5,(10-tree.flight)/3.6));
  const mix=inOut*inOut*(3-2*inOut);
  const at=1+u*4.99,g=Math.floor(at),node=(1024+tree.route)>>(10-g);
  const j=(node-1)*12,t=at-g;
  tree.zoom=1+mix*(.86+.65*s.detail);
  tree.eyeX=mix*(lines[j]+t*(lines[j+2]-lines[j]));
  tree.eyeY=mix*(lines[j+1]+t*(lines[j+3]-lines[j+1]));
 }
}

// The two ends of each middle third stay pinned. The tip travels along
// its normal. Children inherit the actual (possibly moving) parent.
function kochCoast(s,a,model,side,dt,cameraDt,channels){
 const k=s.koch??={lines:new Float32Array(12*4096),peaks:new Float64Array(24),
  strikes:0,age:12,level:1,lead:0,clock:0,ice:0,zoom:1};
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const {motion,waves}=s,alt=motion[3],calm=a.reducedMotion;
 const reach=.42*Math.sqrt(3);
 k.clock+=cameraDt;
 // A bay at the first trisection has two similar shores at each 3x scale.
 const dive=(model&2)&&!calm ? .5-.5*Math.cos(k.clock*.36) : 0;
 k.zoom=9**dive;
 const focus=1-1/k.zoom;
 k.x=(alt?1:-1)*(reach/3+.39/k.zoom)*focus;k.y=(.42+.92/k.zoom)*focus;
 const limit=Math.max(2,Math.min(5,Math.floor(Math.log(Math.max(1,side*reach/4.5))/Math.log(3))));
 const target=calm?2:Math.min(limit+dive,1+s.drive*1.04+s.detail*(limit-1)+dive*1.95,5);
 k.level=calm?2:k.level+Math.max(-dt*1.7,Math.min(dt*2.25,target-k.level));
 k.age+=dt;
 if(!(channels&32768)||calm){k.age=12;k.strikes=0;}
 if(dt>0&&waves[0]===0&&waves[1]){
  let below=0;
  for(let j=0;j<Math.min(k.strikes,24);j++)if(k.peaks[j]<waves[1])below++;
  if(k.age>5&&waves[1]>.8&&k.strikes>=6&&below>=.95*Math.min(k.strikes,24)&&s.detail>.38){
   k.age=0;k.crystal=Math.min(5,limit+Math.round(dive),Math.floor(k.level)+1);
  }
  k.peaks[k.strikes++%24]=waves[1];
 }
 k.ice=smooth(k.age/.17)*(1-smooth((k.age-.48)/1.08));
 k.lead=(a.seed??1337)%997*.0063+.163*k.clock;
 const lines=k.lines;
 let cursor=0;
 function emit(x,y,u,v,ta,tb,ca,cb,height,glint){
  lines[cursor++]=x;lines[cursor++]=y;lines[cursor++]=u;lines[cursor++]=v;
  lines[cursor++]=ca;lines[cursor++]=cb;lines[cursor++]=height;lines[cursor++]=glint;
  lines[cursor++]=ta;lines[cursor++]=tb;lines[cursor++]=0;lines[cursor++]=0;
 }
 function grow(x,y,u,v,ta,tb,ca,cb,n,delay){
  if(n>5||(n>k.level+.85&&!k.ice)){
   emit(x,y,u,v,ta,tb,ca,cb,0,0);return;
  }
  const t=(ta+tb)*.5;
  const run=alt?1-t:t;
  const lift=k.level-n+.85-delay-.5*run;
  let g=n===1?1:smooth(lift/.61);
  if(n>=2)g*=1-.27*motion[1]*(.5+.5*Math.cos(13*t+s.phase*2))*
   smooth(n+1-k.level);
  g+=k.ice*((n<=k.crystal?1:0)-g);
  if(g<=.0001){
   emit(x,y,u,v,ta,tb,ca,cb,0,0);return;
  }
  const dx=(u-x)/3,dy=(v-y)/3,h=g*Math.sqrt(3)/2;
  const ax=x+dx,ay=y+dy,bx=u-dx,by=v-dy;
  const mx=(x+u)*.5-dy*h,my=(y+v)*.5+dx*h;
  const hot=g*(1-.115*(n-1));
  // The travelling light must not jump from thirds to quarters when
  // the new tips first appear.
  const part=(tb-ta)*(1/3-g/12);
  // Hold the displaced chord in cold light while the two facets unfold.
  if(n<4)emit(ax,ay,bx,by,ta,tb,0,0,h,g*(1-g)*3.5+.11*g);
  grow(x,y,ax,ay,ta,ta+part,ca,0,n+1,delay);
  grow(ax,ay,mx,my,ta+part,t,0,hot,n+1,delay);
  grow(mx,my,bx,by,t,tb-part,hot,0,n+1,delay);
  grow(bx,by,u,v,tb-part,tb,0,cb,n+1,delay);
 }
 for(let j=0;j<3;j++){
  const delay=.22+.21*Math.cos(k.lead+2.094395*j);
  grow(j===0?-reach:j===1?reach:0,j===2?-.84:.42,
   j===0?reach:j===1?0:-reach,j===1?-.84:.42,0,1,1,1,1,delay);
 }
 k.count=cursor/12;
 return k;
}

// A new phrase sets the lead voice and the duration of an eighth note.
// Without a reliable tempo the entries use a fixed delay, never a beat clock.
function pentaflakeScore(s,a,live,dt,clockDt,side,channels,model){
 const v=s.penta??={open:new Float32Array(6).fill(2),heat:new Float32Array(6),
  target:2,elapsed:9,start:0,interval:0,note:0,offset:0,peak:0,rest:1,dive:0,focus:0,ready:true};
 const {open,heat}=v,still=a.reducedMotion,step=model&524288?2:1;
 const rhythm=a.rhythm,bpm=rhythm?.confidence>.45?rhythm.bpm:0;
 const [low,mid,high]=live.body,attack=live.attack??[0,0,0];
 const edge=Math.max(attack[0],attack[1],attack[2]);
 if(edge<.32)v.ready=true;
 v.rest+=dt;
 if(still||!(channels&32768)){
  heat.fill(0);v.peak=0;
 }else{
  for(let i=0;i<6;i++)heat[i]*=Math.exp(-dt/(i?.31:.84));
  v.peak*=Math.exp(-dt/.56);
  if(v.ready&&edge>.43&&v.rest>.14){
   v.ready=false;v.rest=0;
   v.note=(v.note+step)%5;
   heat[v.note+1]=edge;
   heat[0]=Math.max(heat[0],attack[0]);
   if(low+mid+high>2.27&&edge>.87)v.peak=1;
  }
 }
 const cap=side<235?2:side<900||a.shaderTier===0?3:4;
 const goal=low+mid+high<.036?2:Math.min(cap,2+2.45*s.detail);
 if(Math.abs(goal-v.target)>.58){
  v.target=Math.round(goal);v.elapsed=0;v.start=(v.note+v.offset)%5;
  // A repeated phrase can contain exactly five attacks. Pass the lead
  // to the next voice once the crown folds back to its resting order.
  if(v.target===2)v.offset=(v.offset+step)%5;
  v.interval=bpm>0?30/bpm:.21;
 }
 v.elapsed+=dt;
 for(let i=0;i<6;i++){
  // A step of two visits the points of the pentagram. Three is its inverse mod 5.
  const slot=i?((i-1-v.start+5)*(step===2?3:1))%5:2;
  const wait=slot*v.interval;
  if(still)open[i]=2;
  else if(v.elapsed>=wait)open[i]+=Math.max(-1.65*dt,Math.min(1.85*dt,v.target-open[i]));
 }
 // Follow a real satellite for one cycle. Reassign only at the wide view.
 if(!(model&2)||still){v.dive=0;v.focus=v.note;}
 else{
  v.dive+=clockDt;
  if(v.dive>=14){v.dive-=14;v.focus=(v.focus+step)%5;}
 }
}
// Pair equal-length edges by midpoint. The five low bits mark the sides
// that actually border a void, including the notches between generations.
function pentaflakeCells(n){
 const lines=constructCurve(8,n),cells=new Float32Array(5*6**n);
 const sides=new Map();
 for(let j=0;j<lines.length;j+=5){
  const k=Math.floor(j/25)*5,bit=1<<((j/5)%5);
  cells[k]+=lines[j]/5;cells[k+1]+=lines[j+1]/5;
  cells[k+3]=lines[j+4];
  const x=Math.round(10000*(lines[j]+lines[j+2]));
  const y=Math.round(10000*(lines[j+1]+lines[j+3]));
  const key=x*65536+y;
  if(sides.has(key)){
   const pair=sides.get(key);
   cells[pair>>5]&=~(pair&31);
  }else{
   sides.set(key,((k+4)<<5)|bit);cells[k+4]|=bit;
  }
  if(j%25===0)cells[k+2]=lines[j+1];
  if(j%25===20)cells[k+2]-=cells[k+1];
 }
 return cells;
}
function pentaflakePass(gl,link){
 const pass=link(`#version 300 es
 precision highp float;
 layout(location=0) in vec4 stone;
 layout(location=1) in float mask;
 uniform vec2 size,focus;
 uniform vec3 score[6];
 uniform float scale,generation;
 out vec2 point;
 flat out vec4 face;
 flat out vec3 voice;
 void main(){
  vec3 v=score[int(stone.w)];
  float alpha=1.-smoothstep(0.,1.,abs(v.x-generation));
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float r=abs(stone.z)*scale;
  vec2 offset=corner*(r+min(r*.48,24.)+2.);
  point=offset*sign(stone.z);
  gl_Position=vec4(((stone.xy-focus)*scale+offset)*2./size,0.,1.);
  if(alpha<.001)gl_Position=vec4(2.,2.,0.,1.);
  face=vec4(r,alpha,step(.5,stone.w),sign(stone.z));
  voice=vec3(v.yz,mask);
 }`,`#version 300 es
 precision highp float;
 in vec2 point;
 flat in vec4 face;
 flat in vec3 voice;
 uniform vec2 audio,style;
 uniform vec4 beam;
 out vec4 color;
 void main(){
  // Fold about the vertical. The maximum of the five supporting planes
  // gives the bevel depth and its normal, with no angular texture seam.
  vec2 q=vec2(abs(point.x),point.y);
  vec2 n=vec2(0.,-1.);
  int side=2;
  if(dot(q,vec2(.95105652,.69098301))>0.){
   n=vec2(.95105652,-.30901699);side=point.x<0.?1:3;
  }
  if(dot(q,vec2(-.36327126,1.11803399))>0.){
   n=vec2(.58778525,.80901699);side=point.x<0.?0:4;
  }
  float r=face.x,d=dot(q,n)-r*.80901699;
  float cut=float((int(voice.z)>>side)&1);
  n.x*=sign(point.x);
  float facet=.5+.5*dot(n,beam.xy)*face.w;
  float center=1.-face.z;
  float edge=abs(dot(point,vec2(n.y,-n.x)))/r;
  float w=clamp(r*.042,.54,2.3)*(.62+.48*cut+.16*audio.x);
  float line=1.-smoothstep(w-.66,w+.66,abs(d));
  float inside=1.-smoothstep(-.8,.8,d);
  float bevel=exp(-abs(d)/max(.8,r*(.095+.18*beam.w)));
  float halo=exp(-abs(d)/max(1.,w*2.5));
  float ridge=smoothstep(.32,.59,edge);
  float gleam=pow(facet,5.);
  float warmth=clamp(.03+.36*facet+.43*center+.26*style.y+.3*voice.y,0.,1.);
  vec3 gold=vec3(1.,.61,.12),ruby=vec3(.89,.028,.068);
  vec3 pigment=mix(ruby,gold,warmth);
  vec3 glint=vec3(1.,.87,.55);
  float shade=.036+.13*facet+.11*gleam+.19*bevel+.09*ridge;
  float flash=.7*voice.x+.48*voice.y+.28*center*audio.x;
  float lip=cut*(.17+.44*audio.y+beam.z*(.18+.8*gleam));
  vec3 base=pigment*shade*(.47+.25*center+.6*flash+.55*lip);
  base+=glint*(.085*flash+.1*gleam*bevel);
  vec3 rim=mix(pigment,glint,clamp(.17*gleam+.43*flash+.41*lip*ridge,0.,1.));
  float intensity=.18+.12*facet+.18*center+.53*flash+.15*ridge+.24*cut+.41*lip;
  vec3 ink=base*inside*(1.-style.x)+rim*intensity*(line+.29*halo);
  color=vec4(ink*sqrt(face.y),1.);
 }`);
 const {u,program}=pass,vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 const cells=new Float32Array(5*(36+216+1296));
 for(let n=2;n<=4;n++)cells.set(pentaflakeCells(n),6**n-36);
 gl.bufferData(gl.ARRAY_BUFFER,cells,gl.STATIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
 const score=new Float32Array(18);
 function draw(width,height,s,model,framing,light){
  const v=s.penta,m=s.motion;
  const dive=(.5-.5*Math.cos(v.dive*Math.PI/7))**1.5;
  const angle=Math.PI/2+v.focus*2*Math.PI/5;
  // Keep depth legible even when the next subdivision is below pixel budget.
  const scale=framing*Math.min(width,height)*(.545+.018*s.detail);
  gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.uniform2f(u.size,width,height);
  const ratio=.38196601125,offset=.90*(1-ratio)*dive;
  gl.uniform2f(u.focus,offset*Math.cos(angle),offset*(Math.sin(angle)-.086/.90));
  gl.uniform1f(u.scale,scale*(1+(1/ratio-1)*dive));
  let lo=4,hi=2;
  for(let i=0;i<6;i++){
   const t=(i-1)*2*Math.PI/5;
   score[3*i]=v.open[i];
   score[3*i+1]=v.heat[i];
   score[3*i+2]=i?m[2]*(.5+.5*Math.cos(t-s.phase*3+s.pan))**4:0;
   lo=Math.min(lo,v.open[i]);hi=Math.max(hi,v.open[i]);
  }
  gl.uniform3fv(u['score[0]'],score);
  const t=light+.16*s.clock+2*m[1]+.7*m[3];
  gl.uniform4f(u.beam,Math.cos(t),Math.sin(t),v.peak,s.drive);
  gl.uniform2f(u.audio,m[0],m[1]);
  gl.uniform2f(u.style,model&1,s.color);
  for(let n=Math.floor(lo);n<=Math.ceil(hi);n++){
   const offset=4*(6**n-36);
   gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,offset);
   gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,offset+16);
   gl.uniform1f(u.generation,n);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,6**n);
  }
  gl.bindVertexArray(null);
 }
 draw.dispose=()=>{gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);};
 return draw;
}
// Each visited vertex owns a hexagon. Walk the six axial neighbours once,
// omitting the shared wall only when the wire actually crosses it.
function gosperMesh(n){
 const path=constructCurve(512,n),count=path.length/5,span=count/7;
 const dx=path[2]-path[0],dy=path[3]-path[1],unit=dx*dx+dy*dy;
 const axial=new Map(),cells=[],lines=[];
 const owner=i=>Math.min(48,Math.floor(i*49/count));
 for(let i=0;i<=count;i++){
  const j=5*i,x=path[i===count?j-3:j],y=path[i===count?j-2:j+1];
  const u=x-path[0],v=y-path[1];
  const r=Math.round(2*(dx*v-dy*u)/(unit*Math.sqrt(3)));
  const q=Math.round((dx*u+dy*v)/unit-r*.5);
  cells.push({x,y,q,r});
  axial.set(q+r*4096,i);
 }
 const steps=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
 for(let i=0;i<=count;i++){
  const {x,y,q,r}=cells[i],zone=Math.floor(owner(i)/7);
  if(i<count)lines.push(x,y,cells[i+1].x,cells[i+1].y,0,0,0,0,0,i/span,zone,0);
  for(const [a,b] of steps){
   const j=axial.get(q+a+(r+b)*4096);
   if(j!==undefined&&(j<=i+1||owner(i)===owner(j)))continue;
   const tag=j===undefined?1:zone!==Math.floor(owner(j)/7)?2:3;
   const h=(a+.5*b)*.5,k=b*Math.sqrt(3)*.25;
   const u=dx*h-dy*k,v=dx*k+dy*h,l=1/Math.sqrt(3);
   lines.push(x+u-v*l,y+v+u*l,x+u+v*l,y+v-u*l,0,0,0,0,tag,i/span,zone,0);
  }
 }
 return new Float32Array(lines);
}

// The camera moves between centroids in world coordinates. Its axes never
// inherit the rotations or the reversal of a child production.
function gosperScore(seed){
 const path=constructCurve(512,3),centers=new Float32Array(98);
 for(let i=0;i<343;i++){
  const j=2*Math.floor(i/7);
  centers[j]+=path[i*5]/7;centers[j+1]+=path[i*5+1]/7;
 }
 return {centers,levels:new Float32Array(7),calls:new Float32Array(16),
  focus:Math.floor(Math.abs(seed)*7),next:0,count:0,journey:0,dive:0,zoom:1,x:0,y:0,
  peak:0};
}
function gosperAdvance(g,s,live,step,dt,channels,model,calm,onset){
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>clamp(x)**2*(3-2*clamp(x));
 const depth=channels&4096&&!calm,impact=channels&32768&&!calm;
 const [low,mid,high]=live.body;
 const strength=depth?ease((s.detail-.27)*2.1)*ease((low+mid+high)*.92):0;
 const previous=g.journey;
 g.journey+=step*strength/18;
 if(Math.floor(previous)!==Math.floor(g.journey))g.focus=(g.focus+3)%7;
 if(depth&&strength===0&&g.dive<.1&&g.journey%1>.2){
  g.journey=Math.ceil(g.journey);g.focus=(g.focus+3)%7;
 }
 const phase=g.journey%1;
 const aim=strength*ease(phase*3.1)*ease((.89-phase)*3.1);
 g.dive=depth?g.dive+(aim-g.dive)*-Math.expm1(-step/(aim>g.dive?1.65:1.39)):0;
 const child=(g.focus*3+Math.floor(g.journey)*2+1)%7;
 const bungee=(model&2)&&!calm ? .5-.5*Math.cos(.38*s.clock):0;
 const close=ease((g.dive-.42)*1.8);
 g.zoom=1+g.dive*(1.93+.95*close)+bungee*(.32+1.28*g.dive);
 for(let axis=0;axis<2;axis++){
  let center=0;
  const offset=14*g.focus+axis;
  for(let i=0;i<7;i++)center+=g.centers[offset+2*i]/7;
  const target=center+(g.centers[offset+2*child]-center)*close*.87;
  g[axis?'y':'x']=target*ease((g.dive-.09)*1.28);
 }
 for(let i=0;i<7;i++){
  const k=i*11/6,j=Math.floor(k),bins=live.spectrum;
  const level=bins?bins[j]+(bins[Math.min(11,j+1)]-bins[j])*(k-j):live.body[Math.floor(i*3/7)];
  g.levels[i]=channels&1024?level:0;
 }
 // A call crosses a cut on the ordered path and a weaker answer retraces
 // that cut. Never use screen distance or wrap the two open ends together.
 for(let i=0;i<16;i+=4){
  g.calls[i+1]+=step;
  if(!impact||g.calls[i+1]>1.65)g.calls[i+2]=0;
 }
 g.peak-=dt;
 if(impact&&onset>0){
  const reverse=!!(model&524288),k=g.count++%12;
  const forward=(k<6)!==reverse;
  const index=forward?k%6:5-k%6;
  const inner=g.dive>.51;
  const local=Math.max(1,Math.min(5,child))+index%2;
  const gate=inner?g.focus+local/7:index+1;
  const rare=onset>.91&&(live.previous?.[0]??low)>.91&&g.peak<=0;
  if(rare)g.peak=3.2;
  g.calls.set([gate,0,onset*(rare?2.25:1),(forward?1:-1)*(inner?1/7:1)],g.next);
  g.next=(g.next+4)%16;
 }
}

// A sustained envelope can stay above the common rearm threshold for a
// whole chorus. Also accept a fresh rising edge in any individual band.
function levyAdvance(s,live,dt,step,impact,calm,seed){
 const b=s.levy??={fronts:new Float32Array(24),index:0,previous:new Float32Array(3),
  lines:new Float32Array(2048*12),points:new Float32Array(2049*2),elapsed:1};
 const f=b.fronts;
 let strike=s.waves[0]===0?s.waves[1]:0;
 for(let j=0;j<3;j++){
  const level=live.attack?.[j]??0;
  if(level>b.previous[j]+.09)strike=Math.max(strike,level*(1-.17*j));
  b.previous[j]=level;
 }
 if(!impact||calm){f.fill(0);b.elapsed=1;return;}
 b.elapsed+=dt;
 for(let i=0;i<f.length;i+=4)f[i]+=step;
 if(strike>.31&&b.elapsed>=.155&&step>0){
  const i=b.index;
  f[i]=0;
  f[i+1]=.67+.13*Math.sin(s.clock*.157+seed*6.283);
  f[i+2]=strike;
  f[i+3]=s.pan;
  b.index=(i+4)%f.length;
  b.elapsed=0;
 }
}

// Subdivide both edges of the luminous ribbon in path order. The moving
// midpoint is always on the perpendicular bisector, even during a fold.
function levyWeave(s,order,seed,calm){
 const bridge=s.levy,lines=bridge.lines,xy=bridge.points;
 const n=Math.ceil(order),count=1<<n;
 const time=s.clock,phase=s.phase+seed*6.283;
 const strength=calm?0:.44+.83*s.drive+.30*s.motion[1];
 for(let edge=0;edge<2;edge++){
  xy[0]=-.435;xy[1]=-.326;xy[2*count]=.435;xy[2*count+1]=-.326;
  for(let gen=1,span=count;span>=2;span>>=1,gen++){
   const height=gen===1?.23:gen===2?.135:gen===3?.22:.36;
   for(let i=0;i<count;i+=span){
    const j=2*i,k=j+2*span,m=j+span;
    const run=1-Math.abs(m/count-1);
    const at=s.motion[3]?1-run:run;
    const wave=phase*1.52+time*.53-6.28*at+gen*1.52;
    const bend=.53+.33*Math.sin(wave)+.14*Math.sin(time*.67+gen*2.8+at*9);
    let lift=1-strength*height*bend;
    if(edge)lift-=height*(.43+.34*Math.sin(wave-1.1)+.22*Math.cos(.51*time+gen));
    if(gen===n){
     const g=Math.max(0,Math.min(1,(1+order-n-.39*at)/.61));
     lift*=g*g*(3-2*g);
    }
    const x=xy[j],y=xy[j+1],u=xy[k],v=xy[k+1];
    xy[m]=(x+u-(v-y)*lift)*.5;
    xy[m+1]=(y+v+(u-x)*lift)*.5;
   }
  }
  for(let i=0;i<count;i++){
   const j=12*i+4*edge;
   lines[j]=xy[2*i];lines[j+1]=xy[2*i+1];
   lines[j+2]=xy[2*i+2];lines[j+3]=xy[2*i+3];
   if(!edge)lines[j+9]=i/count;
  }
 }
 bridge.count=count;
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
 uniform float kochIce;
 uniform vec4 dragon;
 uniform float firstStep;
 uniform vec4 levyFront[6];
 uniform float levyStrand;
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
   p=framePoint(p);
  }else if(shape==16.){
   p=framePoint(p);
  }else if(shape==128.){
   p-=lens.xy;
   if(alt>.5)p.y=-p.y;
  }else if(shape==256.){
   // Perspective pivots around the horizontal line through both feet.
   p+=vec2(p.x,p.y+.326)*flow.w*smoothstep(-.326,.49,p.y);
  }else if(shape==512.){
   p-=lens.xy;
   if(alt>.5)p.x=-p.x;
  }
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
  }else if(shape==512.){
   path=fine;
   visit=vec2(at,at+7./pow(7.,order));
   float pitch=.71*zoom*side/pow(7.,order*.5);
   w=tag>.5?max(.47,pitch*.021):max(.78,min(.083*pitch,side*.0032*sqrt(zoom)));
  }else if(shape==32.){
   path=fine;
   w=tag<0.?max(.9,side*.0025)*(.7+.6*info.z):max(.64,side*.0098*pow(.728,tag));
   w*=sqrt(zoom);
   visit=vec2(at,parent.y);
  }else if(shape==16.){
   path=fine;
   visit=info.xy;
   // Leave room for the two lit edges of the smallest triangular bay.
   float pitch=.72746*side*zoom*pow(3.,-order);
   w=max(.78,min(.148*pitch,side*.00385*exp2((1.5-order)*.43)*pow(zoom,.26)));
  }else{
   path=mix(parent,fine,g);
   if(shape==256.){
    path=mix(fine,parent,levyStrand);
    w=max(.74,side*.00252*exp2((7.-order)*.23));
    if(levyStrand>0.)w=max(.44,.31*w);
   }
   else if(shape==128.){
    visit=info.yw;
    tag=mix(info.z,info.x,g);
    float pitch=side*.57*zoom*exp2(-.5*order);
    w=max(.72,min(.092*pitch,side*.00395*sqrt(zoom)));
   }else w=max(.66,side*.00265*exp2((7.-order)*.44));
  }
  vec2 a=place(path.xy),b=place(path.zw),delta=b-a;
  float len=length(delta);
  vec2 axis=delta/max(.00001,len);
  w*=1.+.34*contour+.14*motion.x;
  float pad=3.6*w+1.;
  if(shape==256.&&levyStrand==0.&&(at==0.||visit.y==1.||at==.5||visit.y==.5))pad+=side*.032;
  local=vec2(mix(-pad,len+pad,float(gl_VertexID/2)),pad*(2.*float(gl_VertexID%2)-1.));
  if(shape==16.&&parent.w>0.)local=vec2(len*float(gl_VertexID/2),len*parent.z*float(gl_VertexID%2));
  gl_Position=vec4(2.*(a+axis*local.x+vec2(-axis.y,axis.x)*local.y)/size,0.,1.);
  if(len<.015)gl_Position=vec4(2.,2.,0.,1.);
  stroke=vec4(len,w,visit);
  cell=vec4(tag,info.z,atan(axis.y,axis.x),shape==32.?info.w:float(gl_InstanceID));
  if(shape==16.)cell=vec4(parent.w>0.?parent.z:parent.x,parent.y,cell.z,parent.w);
  if(shape==128.)cell.y=path.y;
 }`,uniforms+`
 uniform sampler2D pathLight;
 uniform vec4 gosperCalls[4];
 uniform float gosperLevels[7];
 uniform vec2 gosperView;
 uniform bool splitPlanes;
 uniform vec3 burst;
 uniform vec4 sap32[5];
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
 // Delayed answer along the opposite half. Retain the voice of each
 // attack even when stereo balance changes while its wave is travelling.
 float dragonCall(float fold,float side,float lead,float age,float strength){
  float reply=step(0.,-side*lead);
  float u=age-reply*.225;
  return strength*step(0.,u)*exp(-max(0.,u)*1.32)*
   (1.35*bell(fold-u*(.87-.16*reply),.039)+.44*bell(fold,.036));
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
   float memory=exp(-fromHead/radius)*(1.-.57*flow.w);
   float flash=lit.r;
   float base=.007+.006*shine+.005*motion.x+.004*signal;
   float spine=exp(-5.*dot(gl_FragCoord.xy-.5*size,gl_FragCoord.xy-.5*size)/sq(min(size.x,size.y)));
   float current=pulse*(1.72+.68*shine+.44*motion.x+.77*spine);
   current+=flow.w*spine*(.028+.025*shine+.055*motion.x);
   dye=vec3(base+.40*memory+current);
   tip=.11*memory+.24*pulse+.64*flash;
   hot=.08*memory+.28*pulse*pulse+1.42*flash;
   fire=vec3(.025+.975*smoothstep(.0,.53,pulse+flash));
   if(firstStep<0.){tip*=.22;hot*=.28;}
  }else if(shape==32.){
   if(cell.x<0.){
    float grain=cell.w*cell.w*(.8+cell.y);
    color=vec4(vec3(1.,.82,.36)*grain*(bell(q,.84)+.44*exp(-q)),1.);
    return;
   }
   float f=x/stroke.x;
   float leaf=cell.w*bell(1.-f,.16);
   float branch=exp2(10.-cell.x);
   float sap=0.,echo=0.;
   for(int i=0;i<5;i++){
    vec4 event=sap32[i];
    if(event.y<=0.)continue;
    float target=floor((1024.+event.z)/branch);
    float route=cell.y==target?1.:.16;
    float delta=t-1.46*event.x;
    float front=bell(delta,.078)+.32*bell(delta+.19,.26);
    sap=max(sap,event.y*route*front*(1.+.45*step(.5,abs(event.w))));
    if(event.w>0.)echo=max(echo,route*bell(t+1.46*event.x-2.*event.w,.095));
   }
   float crown=smoothstep(.28,1.35,t);
   float sideLight=.5+.5*cos(2.*cell.z-turn+motion.z*1.7);
   float glint=.5+.5*sin(cell.y*17.73+phase*2.);
   float bud=leaf*(.15+.4*glint+.82*motion.z);
   vec3 green=mix(vec3(.045,.67,.51),vec3(.46,.86,.25),.25*sideLight+.24*alt+.43*signal);
   vec3 bark=mix(vec3(.87,.32,.095),vec3(.91,.7,.27),signal);
   vec3 wood=mix(bark,green,crown)*(.5+.31*sideLight+.14*motion.x);
   float radius=w*(1.-.26*f+.34*sap+1.15*bud);
   float line=1.-smoothstep(radius-.79,radius+.79,d);
   float edge=bell((local.y+.44*radius)/max(.6,radius),.26);
   if(contour>.5)line*=.1+.9*smoothstep(.09,.68,d/radius);
   vec3 lit=wood*(.62+.54*edge)+vec3(.75,1.,.49)*bud;
   lit+=vec3(1.18,.89,.32)*sap+vec3(.33,.95,1.)*echo;
   color=vec4(lit*(line+.46*exp(-q))+.16*wood*exp(-.62*q),1.);
   return;
  }else if(shape==16.){
   float run=alt>.5?1.-t:t;
   float front=pulse(run);
   float light=.5+.5*cos(6.283*run-1.4*phase+voice.w*2.8+cell.z*.43);
   if(cell.w>0.){
    float y=local.y/(stroke.x*cell.x),r=2.*abs(local.x/stroke.x-.5);
    float mask=1.-smoothstep(.98,1.,y+r);
    float base=exp(-abs(local.y)/max(.6,w*.46));
    float edge=pow(max(0.,1.-abs(1.-y-r)),6.);
    float prism=.28+.37*step(.5,x/stroke.x)+.55*edge+.9*base;
    color=vec4(vec3(.045,.31,.6)*prism*cell.w*mask*step(0.,y),1.);
    return;
   }
   float pin=max(cell.x*bell(local.x,2.15*w),cell.y*bell(stroke.x-local.x,2.15*w));
   float caustic=pin*(.11+motion.z*(.34+2.1*pow(light,4.))+.64*kochIce);
   dye=mix(vec3(.035,.28,.8),vec3(.32,.91,1.),.28*shine+.25*light+.42*signal);
   power=.48+.26*shine+.29*motion.x;
   hot=1.48*front+.19*pow(light,6.)+.09*signal+caustic;
   tip=.84*caustic+.25*front;
   fire=vec3(.77,.97,1.);
  }else if(shape==128.){
   float fold=abs(2.*t-1.),back=step(.5,stroke.z);
   float side=2.*back-1.;
   float hinge=bell(fold,.036);
   float call=dragonCall(fold,side,dragon.x,waves.x,waves.y)
             +dragonCall(fold,side,dragon.y,waves.z,waves.w);
   float glint=.5+.5*cos(6.283*fold-1.43*phase+side*(1.17+1.52*dragon.w)+turn);
   float facet=.5+.5*cos(2.*cell.z-turn-4.*motion.y-6.283*fold);
   // Only contacts between opposite halves carry the travelling glint.
   float stitch=smoothstep(.42,1.,cell.x);
   float rush=bell(cell.y+.46-.71*(1.-dragon.z),.11);
   float seam=cell.x*(.06+motion.z*(.22+.46*facet));
   seam+=stitch*(.16+1.62*dragon.z*rush);
   float edge=exp(-sq((local.y+.54*w)/max(.6,.28*w)));
   dye=mix(vec3(1.,.105,.155),vec3(.31,.15,1.),back);
   fire=mix(vec3(1.,.63,.28),vec3(.24,.83,1.),back);
   dye=mix(dye,fire,.22*signal+.09*facet);
   power=.29+.21*facet+.095*glint+.12*side*voice.w+.10*signal+.13*edge;
   hot=call+seam+hinge*(.22+1.2*motion.x+.67*dragon.z)
       +pow(glint,7.)*(.06+.33*voice.x+.15*motion.y)+.21*facet*edge;
   tip=.13*seam+.21*hinge*motion.x;
  }else if(shape==256.){
   // Opposing packets travel by path address, including at self-contacts.
   float arch=1.-abs(2.*t-1.);
   float side=min(size.x,size.y);
   float feet=bell(arch,.074),crown=bell(arch-1.,.049);
   float current=pow(.5+.5*cos(9.425*arch-2.4*phase-.73*clock+voice.w*(t-.5)),4.);
   vec3 violet=vec3(.31,.21,1.),amber=vec3(1.,.45,.21);
   if(levyStrand>0.){
    float u=levyStrand;
    float trace=.5+.5*cos(6.283*u+14.*arch-2.1*phase);
    float silk=(.17+.54*current+.31*trace+.26*motion.y)*(1.-.78*u);
    vec3 hue=mix(vec3(.19,.17,.91),vec3(.99,.26,.44),mix(arch,1.-arch,alt));
    color=vec4(hue*silk*exp(-1.23*q),1.);return;
   }
   float left=0.,right=0.,focus=0.,heat=0.,echo=0.;
   for(int j=0;j<6;j++){
    vec4 f=levyFront[j];
    if(f.z<=0.||f.x>1.8)continue;
    float age=f.x/f.y;
    float a=age-2.*t,b=age-2.*(1.-t);
    float fall=1.-smoothstep(1.,1.26,age);
    float l=f.z*bell(a,.078)*(1.-.60*f.w)*fall;
    float r=f.z*bell(b,.078)*(1.+.60*f.w)*fall;
    float peak=smoothstep(.82,.98,f.z);
    left+=l;right+=r;
    focus+=l*r*(1.+2.*peak);
    heat+=f.z*bell(age-arch-.12,.22);
    echo+=peak*bell(age+arch-2.,.055)*smoothstep(1.,1.12,age)*arch;
   }
   // Standing modes accent the dyadic hinges of earlier generations.
   float sustain=.5+.5*cos(12.566*arch-1.3*phase-2.7*motion.y);
   float mode=.5+.5*sin(.117*clock+angle);
   float nodes=mix(pow(.5+.5*cos(25.133*t),8.),pow(.5+.5*cos(50.265*t),8.),mode);
   float edge=.5+.5*cos(turn+6.283*t+voice.w);
   float weight=.12+.14*shine+.14*edge+.16*voice.x+.19*motion.y*sustain+.54*current;
   weight+=nodes*(.16+.29*motion.z)+.30*feet*motion.x+.29*crown*motion.z;
   float tint=mix(arch,1.-arch,alt);
   vec3 base=mix(violet,amber,.70*tint+.18*signal+.12*shine);
   float radius=w*(1.+.28*(left+right)+.16*nodes+.50*feet*motion.x);
   float core=1.-smoothstep(radius-.81,radius+.81,d);
   if(contour>.5)core*=.08+.92*smoothstep(.14,.76,q);
   vec3 ray=left*vec3(.53,.42,1.)+right*vec3(1.,.54,.28);
   vec3 beam=base*(weight+.17*heat)+1.02*ray+vec3(1.,.92,.78)*(focus+.52*echo);
   vec3 ink=beam*(core+.49*exp(-.91*q));
   if(stroke.z==0.||stroke.w==1.||stroke.z==.5||stroke.w==.5){
    bool center=stroke.z==.5||stroke.w==.5;
    float r=length(local-vec2(stroke.z==0.||stroke.z==.5?0.:stroke.x,0.));
    float power=center?.34+1.65*focus+.4*motion.z:.46+.62*motion.x+left+right;
    float pin=power*(bell(r,max(1.6,side*.0045))+.44*bell(r,side*.015));
    ink+=pin*mix(base,vec3(1.,.93,.88),.55);
   }
   color=vec4(ink,1.);return;
  }else{
   float zone=cell.y,u=t-zone;
   float pitch=.71*zoom*min(size.x,size.y)/pow(7.,order*.5);
   float level=gosperLevels[int(zone)];
   float focus=1.-step(.5,abs(zone-gosperView.x));
   float child=floor(min(.9999,u)*7.);
   float lit=.5+.5*cos(2.69*zone+angle+.68*motion.y+voice.w*.52);
   lit=mix(lit,.5+.5*cos(2.69*child+angle),.66*focus*gosperView.y);
   float glide=.5+.5*cos(6.283*(u-.20*phase)+zone*1.7+motion.y*3.);
   float seam=smoothstep(.04,.83,voice.x+gosperView.y*.51+.2*motion.z);
   vec3 sea=mix(vec3(.018,.40,.65),vec3(.015,.94,.76),lit);
   dye=mix(sea,vec3(.74,.98,.16),(.09+1.1*signal)*lit*glide);
   if(cell.x>.5){
    float reveal=smoothstep(.0,.29,seam*1.27-.8*u+.12*focus);
    float wall=cell.x>2.5?reveal*.48*smoothstep(7.,18.,pitch)*(.3+.7*gosperView.y):
     cell.x>1.5?.08+.37*reveal:.13+.23*reveal;
    color=vec4(vec3(.07,.72,.74)*wall*(1.-smoothstep(w-.65,w+.65,d)),1.);
    return;
   }
   float stepSize=7./pow(7.,order);
   float bridge=t+.5*stepSize;
   float gate=bell(bridge-round(bridge),stepSize*.29)*step(.5,bridge)*step(bridge,6.5);
   float joint=bell(bridge*7.-round(bridge*7.),stepSize*2.);
   float flame=0.;
   for(int i=0;i<4;i++){
    vec4 c=gosperCalls[i];
    if(c.z<=0.)continue;
    float age=c.y,dist=(bridge-c.x)/c.w;
    float head=-.25+1.23*min(age,.6);
    float call=bell(dist-head,.056)+.44*bell(dist-head+.08,.14);
    float answer=bell(dist-.488+1.06*(age-.6),.092);
    float burn=mix(call,answer,smoothstep(.58,.7,age));
    float glow=bell(dist+.25,.14)*exp(-3.5*age);
    flame=max(flame,c.z*(burn*.96+.61*glow)*exp(-age*.91)*(1.-smoothstep(1.12,1.65,age)));
   }
   float balance=voice.w*(gl_FragCoord.x/size.x-.5);
   power=.22+.24*shine+.23*glide+level*(.15+.4*glide)+.21*focus*gosperView.y+.35*balance;
   hot=.035*lit+.16*gate+.62*gate*motion.x+joint*motion.z*.23+.04*signal+flame;
   tip=.44*gate+.24*min(2.,flame);
   fire=mix(vec3(.73,1.,.16),vec3(1.,1.,.88),smoothstep(.62,2.,flame));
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
   ink*=1.+burst.z*.42*(1.-far);
  }
  if(shape==64.&&(firstStep<0.||any(notEqual(tile.zw,vec2(0.))))){
   float distance=outsideSquare((gl_FragCoord.xy-.5*size)/min(size.x,size.y));
   float peak=max(ink.r,max(ink.g,ink.b));
   float gain=.58*exp(-8.*distance)*(1.-smoothstep(.16,.32,distance))/(1.+1.2*peak);
   ink*=firstStep<0.&&tile.w==0.?mix(1.,gain,smoothstep(0.,stroke.x,x)):gain;
  }
  color=splitPlanes?vec4(ink.r,0.,0.,1.):vec4(ink,1.);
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
 uniform vec4 space;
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
   // R carries the focal plane and its strongly vignetted mirrors.
   // G carries only the sparse depth projections, with independent focus.
   float line=textureLod(scene,st,focus).r*cut;
   float depth=textureLod(scene,st,0.).g;
   vec2 nearGlow=textureLod(scene,st,max(.5,lod+2.15)).rg;
   vec2 haze=textureLod(scene,st,max(1.,lod+4.8)).rg;
   vec2 diffusion=textureLod(scene,st,max(2.,lod+6.45)).rg;
   float echo=persistence?texture(traces,uv).r:0.;
   float push=space.z*space.z;
   float direct=max(line,.26*echo)+.1*echo+1.03*depth;
   float lift=1.+.54*space.y+.81*push;
   vec2 exposure=vec2(cut,1.);
   float glow=dot(nearGlow*.99+haze*1.47+diffusion*1.71,exposure)*lift;
   glow+=lensWave*(.42*nearGlow.r+.65*haze.r);
   // Compress overlapping halos first so the turns remain visible inside
   // a dense chord. Reserve white for the wire and the attack itself.
   float halo=glow/(1.+.76*glow);
   vec3 ink=vec3(1.51*direct)+halo*vec3(.83,.94,1.32);
   color=vec4(1.23*ink/(.91+.82*ink),1.);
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
  uniform bool splitPlanes;
  out vec4 color;
  void main(){
   vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.);
   float x=dot(p,streak.xy),y=dot(p,vec2(streak.y,-streak.x));
   float r=x*x/streak.w+y*y*streak.w;
   float glow=1.73*exp(-22.*r)+.31*exp(-4.*dot(p,p)*streak.w);
   color=vec4((splitPlanes?vec3(1.,0.,0.):vec3(1.))*streak.z*glow,1.);
  }`);
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,8);
  gl.bindVertexArray(null);
  return function(layer,count,width,height,zoom,pose,optics){
   if(count){
    gl.bindVertexArray(vao);gl.useProgram(dust.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,layer.points,gl.DYNAMIC_DRAW);
    gl.uniform4fv(dust.u.lens,pose);gl.uniform1i(dust.u.splitPlanes,optics);
    gl.uniform2f(dust.u.size,width,height);gl.uniform1f(dust.u.zoom,zoom);
    gl.drawArrays(gl.POINTS,0,count);
   }
   gl.bindVertexArray(null);gl.useProgram(program);
   gl.activeTexture(gl.TEXTURE1);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,layer.strip.length/4,1,gl.RGBA,gl.UNSIGNED_BYTE,layer.strip);
   gl.activeTexture(gl.TEXTURE0);
  };
 }
 // Project short runs of the same curve on either side of its focal plane.
 // At each run's entrance a third axis joins two depths. The primary curve
 // stays exactly in focus and keeps the same scale throughout the passage.
 function hilbertSpace(buffer){
  const pass=link(`#version 300 es
  precision highp float;
  layout(location=0) in vec4 ends;
  uniform vec2 size;
  uniform vec4 music;
  uniform float zoom,reversePath;
  uniform sampler2D pathLight;
  ${view}
  out vec2 local;
  flat out vec4 beam;
  void main(){
   int segment=gl_InstanceID;
   float group=float(segment/8),part=float(segment%8);
   float layer=float(gl_VertexID/4);
   int corner=gl_VertexID%4;
   float phase=music.x;
   float offset=fract(group*.381966+floor(group*.25)*.17);
   float z=fract(phase+offset+floor(layer*.5)*.5);
   bool bridge=mod(layer,2.)>.5;
   float nearZ=1./(1.67-1.49*z);
   float rearZ=1./(2.12-1.49*z);
   vec2 a=framePoint(ends.xy*.112-.84);
   vec2 b=framePoint(ends.zw*.112-.84);
   float side=min(size.x,size.y);
   float t=(float(segment)+.5)/255.;
   if(reversePath>.5)t=1.-t;
   vec4 lit=textureLod(pathLight,vec2(t,.5),0.);
   float heat=lit.a;
   float reach=music.y;
   float window=smoothstep(0.,.18,z)*(1.-smoothstep(.86,1.,z));
   float head=fract(phase*1.32+offset*2.3+floor(layer*.5)*.36);
   float path=abs(fract(part*.125-head+.5)-.5)*2.;
   float open=1.-smoothstep(.14,.45+.34*reach,path);
   float radial=length(a)*nearZ;
   float peripheral=smoothstep(.63,1.18,radial);
   float central=1.-smoothstep(.15,.7,radial);
   float weight=.09+.83*peripheral+1.15*central*music.z;
   float strength=window*weight*(.11+.89*open)*(.30*reach+.27*music.w+1.4*sqrt(heat))*reach;
   if(layer>=4.){
    // Two inward runs behind the centre. The original arm and its
    // projected elbow meet at the same vertex, even during a bass push.
    float plane=fract(phase*.5+offset+floor(layer*.5)*.5);
    nearZ=.24+plane*.64;
    rearZ=max(.14,nearZ-.21);
    strength=(.5+.5*open)*reach*music.z*1.21*(.15+sqrt(heat))*
     smoothstep(.02,.23,plane)*(1.-smoothstep(.56,1.,plane));
   }
   // Two line strips and one intermittent rail through each local block.
   if(bridge){
    strength*=part==0.||part==4.?1.2:0.;
    b=a;
   }
   if(strength<.007){
    gl_Position=vec4(2.,2.,0.,1.);
    return;
   }
   a*=.5*side*zoom*(bridge?rearZ:nearZ);
   b*=.5*side*zoom*nearZ;
   vec2 delta=b-a;
   float len=length(delta);
   vec2 axis=delta/max(.0001,len);
   float w=max(.68,side*.0014*sqrt(nearZ))*(1.+.22*music.z);
   float pad=w*4.+1.;
   local=vec2(mix(-pad,len+pad,float(corner/2)),pad*(2.*float(corner%2)-1.));
   gl_Position=vec4(2.*(a+axis*local.x+vec2(-axis.y,axis.x)*local.y)/size,0.,1.);
   beam=vec4(len,w,strength,nearZ);
  }`,`#version 300 es
  precision highp float;
  in vec2 local;
  flat in vec4 beam;
  out vec4 color;
  void main(){
   float d=length(vec2(local.x-clamp(local.x,0.,beam.x),local.y));
   float focus=.96+.46*abs(beam.w-1.);
   float core=1.-smoothstep(beam.y-focus,beam.y+focus,d);
   float halo=exp(-d/beam.y);
   color=vec4(0.,beam.z*(core+.55*halo),0.,1.);
  }`);
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(0);gl.vertexAttribDivisor(0,1);
  gl.vertexAttribPointer(0,4,gl.UNSIGNED_SHORT,false,4,0);
  gl.uniform1i(pass.u.pathLight,1);
  function project(width,height,zoom,pose,layer,reverse){
   gl.useProgram(pass.program);gl.bindVertexArray(vao);
   gl.uniform4fv(pass.u.lens,pose);
   gl.uniform4fv(pass.u.music,layer.space);
   gl.uniform1f(pass.u.reversePath,reverse);
   gl.uniform2f(pass.u.size,width,height);
   gl.uniform1f(pass.u.zoom,zoom);
   const planes=layer.space[2]>.035?8:4;
   for(let i=0;i<planes;i++)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,4*i,4,255);
   gl.bindVertexArray(null);gl.useProgram(program);
  }
  project.dispose=()=>{gl.deleteVertexArray(vao);gl.deleteProgram(pass.program);};
  return project;
 }
 const pose=new Float32Array(4);
 let particles,history,projections,remembered=false;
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
 function kochBuffer(k){
  let obj=cache.get(0);
  if(!obj){
   obj={buffer:gl.createBuffer()};
   cache.set(0,obj);
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
   gl.bufferData(gl.ARRAY_BUFFER,k.lines.byteLength,gl.DYNAMIC_DRAW);
  }
  obj.count=k.count;
  gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,k.lines,0,12*k.count);
  return obj;
 }
 function geometry(shape,n){
  let obj=cache.get(n);
  if(!obj){
   const lines=shape===128?dragonRibbon(n):shape===512?gosperMesh(n):refinement(shape,n);
   obj={buffer:gl.createBuffer(),count:shape===64?lines.length/2-1:lines.length/12,lines:shape===64?lines:null};
   cache.set(n,obj);
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);gl.bufferData(gl.ARRAY_BUFFER,lines,gl.STATIC_DRAW);
  }
  return obj;
 }
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
 let pentaPass;
 let previous;
 return {dispose(){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();},
 draw(p,a,model,shape,level,warp,palette,clock,framing,light,hit,s,cameraDt,channels){
  const {motion,waves}=s,calm=a.reducedMotion;
  if(previous!==shape){
   if(pentaPass){pentaPass.dispose();pentaPass=null;}
   for(const item of cache.values())gl.deleteBuffer(item.buffer);
   if(projections){projections.dispose();projections=null;}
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
  let rim=0,zoom=framing;
  if(shape===8){
   pentaPass??=pentaflakePass(gl,link);
   pentaPass(width,height,s,model,framing,light);
  }else{
  const n=Math.ceil(level);
  let obj;
  if(shape===32){
   obj=cache.get(0);
   if(!obj){
    obj={buffer:gl.createBuffer()};
    cache.set(0,obj);
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
   const tree=s.tree32;
   obj.count=tree.count;
   gl.bufferData(gl.ARRAY_BUFFER,tree.lines,gl.DYNAMIC_DRAW,0,12*obj.count);
   gl.uniform4fv(u['sap32[0]'],tree.sap);
   gl.uniform4f(u.lens,tree.eyeX,tree.eyeY,1,0);
  }else if(shape===256){
   obj=cache.get(0);
   if(!obj){
    obj={buffer:gl.createBuffer()};
    cache.set(0,obj);
    gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,s.levy.lines.byteLength,gl.DYNAMIC_DRAW);
   }
   obj.count=s.levy.count;
   gl.bindBuffer(gl.ARRAY_BUFFER,obj.buffer);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,s.levy.lines,0,12*obj.count);
  }else obj=shape===16?kochBuffer(s.koch):geometry(shape,n);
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
   particles(s.hilbert,count,width,height,zoom,pose,optics);
   if(optics&&cam&&(channels&4096)&&s.hilbert.space[1]>.01){
    projections??=hilbertSpace(geometry(64,4).buffer);
    projections(width,height,zoom,pose,s.hilbert,motion[3]);
   }
   gl.uniform3fv(u.burst,s.hilbert.burst);
   gl.uniform4fv(u.lens,pose);
  }else if(shape===256){
   gl.uniform4fv(u['levyFront[0]'],s.levy.fronts);
   zoom*=Math.min(1.59,1.04*width/Math.min(width,height));
  }else if(shape===32)zoom*=s.tree32.zoom*(width<height?1:1.06);
  else if(shape===16){
   zoom*=s.koch.zoom;
   gl.uniform4f(u.lens,s.koch.x,s.koch.y,1,0);
   gl.uniform1f(u.kochIce,s.koch.ice);
  }else if(shape===128){
   const d=s.dragon;
   zoom*=d.zoom;
   const lock=Math.min(1,2*d.focus);
   gl.uniform4f(u.lens,.1*lock,-.28*lock+.185*d.focus*d.focus,1,0);
   gl.uniform4f(u.dragon,d.lead,d.previous,d.peak,Math.sin(.123*clock));
  }else if(shape===512){
   const g=s.gosper;
   zoom*=g.zoom;
   gl.uniform4f(u.lens,g.x,g.y,1,0);
   gl.uniform2f(u.gosperView,g.focus,g.dive);
   gl.uniform4fv(u['gosperCalls[0]'],g.calls);
   gl.uniform1fv(u['gosperLevels[0]'],g.levels);
  }else if(model&2&&!calm)zoom*=1+.34*Math.pow(.5-.5*Math.cos(.39*clock),2);
  gl.uniform1i(u.splitPlanes,shape===64&&optics);
  gl.uniform2f(u.size,width,height);gl.uniform1f(u.shape,shape);
  gl.uniform1f(u.accent,s.accent);gl.uniform4fv(u.motion,motion);gl.uniform4fv(u.waves,waves);
  gl.uniform1f(u.zoom,zoom);
  gl.uniform4f(u.voice,warp,palette,s.tint,s.pan);
  const flowW=shape===256?((model&2)&&!calm?.087*(.5-.5*Math.cos(.39*clock)):0):
   shape===64?s.hilbert.activity:dir;
  gl.uniform4f(u.flow,s.phase,head,hit,flowW);
  gl.uniform1f(u.order,level);gl.uniform1f(u.growth,1+level-n);
  gl.uniform1f(u.angle,light);gl.uniform1f(u.clock,clock);
  gl.uniform1f(u.count,obj.count);gl.uniform1f(u.contour,model&1);
  const gap=shape===64?1.68*((1+level-n)/(2**n-1)+(n-level)/(2**(n-1)-1)):0;
  rim=gap ? .84+.5*gap : 0;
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
  }else if(shape===256){
   const strands=calm||!optics?0:Math.min(width,height)<500?4:9;
   for(let i=0;i<=strands;i++){
    gl.uniform1f(u.levyStrand,i/(strands||1));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,obj.count);
   }
  }else gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,obj.count);
  }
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
    gl.uniform4fv(optical.u.space,s.hilbert.space);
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
