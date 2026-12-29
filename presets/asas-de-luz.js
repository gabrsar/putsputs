// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Asas de luz · um único tecido musical.
// A mesma amostra é fio, vértice de uma superfície e ponto em voo.
/* global p, a, s */
if(!s.stage){
 s.stage=createStage();
 s.dispose=s.stage.dispose;
 s.needsPausedRedraw=s.stage.needsPausedRedraw;
}
s.stage.draw(p,a);

// CONFIG · Os controles do inspetor sobrescrevem estes valores em tempo real.
// Tempos em segundos, distâncias em frações da tela, frequências em Hz.
function createConfig(){
 return {
  // Som e resolução
  terrainRate:16.8,
  terrainBands:56,
  terrainGain:1,
  peakResponse:0.28,
  wingBass:1,
  wingTreble:1,
  waveSignal:0.098,
  sparkAccent:1.08,
  // Movimento e duração
  animationSpan:1,
  wingStretch:1,
  wingTwist:1,
  wingPersistence:0.14,
  wingSurge:1,
  terrainTravel:0.362,
  terrainOpen:0.78,
  waveTransit:0.34,
  waveHeight:0.024,
  waveFrequency:42,
  waveSpeed:16,
  waveSpread:0.019,
  waveReach:0.155,
  nodeHoldMin:3,
  nodeHoldMax:6,
  bondTime:1,
  releaseSweep:1.12,
  glitterSpeed:1.24,
  glitterFreedom:1,
  sparkSpeed:1,
  // Geometria e luz
  wingStrands:40,
  silkTwistSpan:5.4,
  silkTwistSpeed:1.81,
  silkWobble:1.3,
  silkRollAmplitude:0.225,
  silkRollCycles:6.8,
  silkRollSpeed:1.52,
  silkSway:0.19,
  silkSwaySpeed:1.14,
  silkRipple:0.034,
  silkRippleSpeed:0.68,
  wingLight:1,
  wingNeon:0.83,
  wingStreak:0.81,
  wingAngle:-12,
  wingRadius:28,
  wingEcho:0.68,
  terrainHeight:1,
  terrainWidth:1,
  terrainYaw:0.052,
  terrainHorizon:0.133,
  fogStart:0.46,
  fogStrength:1,
  wireLight:0.63,
  waveLight:0.83,
  nodeLight:1.05,
  nodeRadius:1,
  releaseLight:1,
  glitterRadius:0.89,
  glitterLight:0.82,
  sparkDensity:0.13,
  sparkLight:1,
  // Cor e exposição
  wingSplit:0.64,
  wingExposure:1.05,
  terrainCool:4,
  glitterGold:1,
  // Ajustes finos no editor do preset. Os grupos são lidos ao iniciar a cena.
  timeline:{seam:7.5,unweave:15.14,airborne:17.2,loop:30,returnSpan:3.6,
   color:[1,1.65],glass:[1.72,2.3],stack:2.3,tilted:4.15,stitch:5.1,wing:[10.4,12.45],beatBpm:126},
  grid:{sideCols:12,span:104,rows:160,beadSpacing:20,beadFade:.0096,seed:1337},
  audio:{minHz:55,range:206,fftGain:196,liveGain:1.15,binHz:23.4375,
   attack:.017,decay:.058,envelope:.063,traceHz:60,delay:.21,gateLow:.0003,gateHigh:.028,
   active:.07,silence:.30,rest:.77,recover:.018,release:.029,
   quietBass:.44,quietMid:.45,quietHigh:.14,quietGain:[.38,.18,.16],quietSpeed:4},
  optics:{
   nearRadius:2.8,farRadius:10,airRadius:30,nearLight:.72,farLight:.78,airLight:.44,
   separation:.14,airNeon:.55,farNeon:.35,fringe:.31,streak:[.48,.74,1.12],
   cool:[5,14,35],warm:[26,9,31],black:[1,2,8],halo:[.96,1,1.06],
   exposure:1.6,white:.8,compression:4,echo:.44,jump:.24,
   rim:.625,pointCore:.90,pointHalo:.19,pointFalloff:.57,
   wireMin:.31,wireMax:.91,warpWidth:.82,warpMain:.98,warpMinor:.075,
  },
  response:{
   rms:1.94,sub:.35,mid:.493,bias:.23,high:.56,
   idleBass:.57,level:1.95,bass:.41,onset:.035,idleMid:.58,
   liveMid:1.76,floor:.08,idleHigh:.18,treble:2.6,jump:.3,
  },
  ridge:{
   near:.045,wide:.14,main:.44,neighbor:.28,scale:.81,
   slope:.93,bassEnd:.08,midStart:.51,midEnd:.54,highStart:.84,
   energy:.66,band:.34,contrast:.36,left:.20,right:.84,
   pressure:.84,local:.16,prominence:.4,threshold:.05,floor:.019,
   peak:.44,base:.34,boost:.86,envelope:.85,tilt:.83,
   tone:.16,pitch:.53,high:.23,low:.08,crestMin:.09,
   crestMax:.22,
  },
  silkShape:{
   stripes:14,turnCount:4,pulseCount:68,pulseSpeed:4,attenuation:7,beats:25,
   dampingWave:6,curlCount:4,edgeCount:4,fireCount:6,stillTime:1.92,
   axis:.505,attackLow:.40,attackHigh:.91,liftLow:.27,
   liftHigh:.88,balance:.42,heat:.16,margin:.058,
   bottom:.945,hem:1.08,edge:.57,thread:.18,stripe:.26,
   stripeSpeed:1.8,blueStart:.10,blueEnd:.58,violetStart:.48,violetEnd:.99,
   main:.46,neighbor:.27,low:.37,high:.92,snapLow:.22,
   snapHigh:.88,damping:.54,arc:.89,rootStart:.0,rootEnd:.36,
   still:.88,base:.65,bass:.36,impact:.48,voice:.15,
   twist:1.17,asymmetry:.32,
   snap:.78,push:.65,turn:1.12,curl:.34,bias:.18,
   inner:.34,outer:.66,lift:.52,slope:.98,bend:.51,
   roll:.32,plume:.30,plumeCount:3.5,rollPush:.28,rollSpan:3.1,
   rollPhase:.4,rollSnap:.32,
   rollOffset:3.6,swayPhase:.7,swayImpact:.39,
   swayLift:.13,swayOffset:.075,pulseOffset:.7,pulse:.094,pulseBass:.225,
   pulseHigh:.086,waveform:.038,height:.363,
   pulseStart:.08,pulseTravel:.69,pulseDelay:.05,
   pulseWidth:.104,stretchMin:.02,stretchMax:.97,pinchX:.27,pinchCenter:.54,
   pinchY:.115,pinchBase:.44,pinchPulse:.16,compression:1.39,width:.472,
   taper:.16,rippleX:3.9,rippleY:5.4,
   pushX:.016,turnX:.057,snapX:.015,depth:.023,
   depthSlope:.25,depthBend:.083,edgeCenter:.17,edgePush:.095,edgeSway:.05,
   edgeWidth:.048,fireCenter:.81,fireSway:.11,fireWidth:.068,red:.05,
   redHue:.15,redViolet:.49,redFire:.38,rimRed:.74,green:.94,
   greenHue:.51,greenViolet:.17,greenFire:.19,blue:.87,blueHue:.13,
   blueFire:.22,rimBlue:.94,seam:.64,seamTravel:.18,seamSpeed:1.7,
   seamWidth:.077,shine:.78,shineBass:.64,shineVoice:.38,shineEdge:1.32,
   shineFire:.78,shineSeam:.20,rootLight:.47,rootLow:.015,rootHigh:.26,
   filament:.92,seedFade:.85,beadLight:1.54,sparkFire:.38,
   sparkEdge:.48,sparkBase:.35,sparkRange:.65,sparkStep:2.4,weave:.25,
   pinch:.032,radius:.85,surgeLight:.62,flare:.48,
   beadSize:1.96,surgeBase:.33,surgeEdge:1.06,surgeRim:.27,
  },
  terrain:{
   freshDecay:6,majorEvery:8,minorEvery:4,
   rest:1.82,frontSpeed:.083,cooling:3.65,axis:.505,
   ground:.353,sides:1.8,edgeStart:.98,edgeEnd:2.94,
   minor:.64,base:.10,travel:.033,lag:.016,impactWidth:.049,
   arrival:.075,detune:1.075,
   offset:.71,pressure:.78,attack:.32,main:.42,neighbor:.29,
   startWidth:.491,spread:.144,depthWidth:.31,sway:.10,
   jitter:.12,initialHeight:.77,height:.55,tilt:.028,curvature:.13,
   clearance:.52,light:.29,power:.58,accent:.27,cool:.02,
   coolingRate:.65,hue:.26,
   red:.018,redAge:.68,redFront:.61,redPeak:.48,
   redImpact:.42,green:.095,greenAge:.92,greenFront:.42,greenTreble:.10,
   greenImpact:.28,greenCarrier:.24,blue:.70,blueAge:.3,
   blueHistory:.12,blueImpact:.23,thread:.17,threadPower:.39,threadAttack:.17,
   threadFront:.51,threadPeak:.61,threadBase:.58,threadGain:.42,threadDecay:.88,
   heat:.12,heatPower:.44,heatHistory:.16,heatFront:.96,holdFade:.9,
   wave:.31,waveNoise:.36,wavePower:.26,
   weftStart:.018,weftEnd:.076,warpStart:.055,warpEnd:.119,faceStart:.097,
   faceEnd:.161,radius:.44,tickSize:.36,tickPower:.57,tickFront:.83,
   tickImpact:.46,pointSize:.34,pointPower:.29,approachSize:1.06,foreshorten:.66,
   shine:.43,glow:.46,glowPower:.53,flash:.52,
   flashPower:.61,peakSize:2.9,peakPower:.54,
   peakDecay:.42,peakLight:2.35,
  },
  flight:{
   waveX:8,waveY:3,throwU:9,throwV:4,flashU:23,flashV:9,glintDecay:16,
   sparkleOffset:17,shimmerX:12,shimmerY:12,
   side:.087,resistance:.045,wave:.022,cutStart:.093,
   cutEnd:.275,pulseTime:.225,pulseWidth:.091,pulseFade:.62,lift:.318,
   scatter:.067,launch:.98,heatStart:.065,heatEnd:.235,kickLow:.38,
   kickHigh:.94,twist:7.83,speed:1.73,turns:2.12,height:1.5,
   flow:5.75,voice:.4,eddy:10.2,eddySpeed:.71,eddyTilt:1.13,
   radius:.108,arch:.199,bass:.143,inner:.62,history:.52,
   orbit:.41,spin:1.23,drift:.022,spread:.091,escape:.084,
   width:.476,taper:.043,tilt:.092,bend:.037,strength:.049,
   bias:.51,axis:.49,swell:.188,turbulence:.095,waveHeight:.060,
   crest:.12,crestBias:.32,liftPower:.18,limit:.32,softLimit:.138,
   depth:.079,depthRange:.145,depthTilt:.044,depthHeight:.115,depthJitter:.10,
   stillSweep:.08,throwX:.14,throwPhase:6.28,throwSpeed:2.5,
   throwTilt:1.2,throwDepth:.11,throwNoise:.22,throwY:.11,throwPeak:.29,
   throwWave:.065,throwCurl:2.61,throwDrift:.23,stored:.26,storedMemory:.35,
   storedHeight:.39,peak:.48,flashSpeed:3.9,sparkRate:.39,sparkSpin:.53,
   sparkRise:.024,sparkFloor:.71,warm:.92,warmTone:.16,warmHigh:.08,
   gold:.053,goldEnergy:.35,goldMarker:.46,goldFlash:.58,goldGlint:.57,
   goldNoise:.13,pulseRed:.32,redDepth:.44,redGlint:.35,pulseGreen:.24,
   green:.135,greenGold:.71,greenGlint:.47,pulseBlue:.16,blue:.095,
   blueGold:.34,blueDepth:.37,blueGlint:.43,light:.12,lightPower:.52,
   lightMarker:.13,edge:.20,edgeGain:.80,edgeStart:.12,edgeEnd:.88,
   shimmer:.43,shimmerRange:.57,shimmerPower:6.5,shimmerSpin:6.28,base:.27,
   flicker:.48,flash:.41,glint:1.78,kick:.13,size:.39,
   lilacRed:.36,lilacBlue:.47,
   sizePower:1.35,sizeGold:1.06,sizeFlash:.61,sizeBase:.61,sizePulse:.68,
   sizeGlint:1.08,cooling:.72,coolStart:.92,coolEnd:2.35,point:.39,
   pointPower:.42,pointFade:.51,pointPulse:.26,pointAccent:.38,wire:.6,
   sizeSurge:.64,coreSize:3.24,arc:.083,coreLight:2.35,
  },
 };
}
function createStage(){
 const baseConfig=createConfig(),config={...baseConfig},names=Object.keys(baseConfig).filter(key=>typeof baseConfig[key]==='number');
 function needsPausedRedraw(params){
  return names.some(key=>(params?.[key]??baseConfig[key])!==config[key]);
 }
 function syncConfig(params){
  for(const key of names)config[key]=params?.[key]??baseConfig[key];
 }
 syncConfig(a.presetParams);
 const {timeline,grid,audio,response,ridge,silkShape,terrain,flight,optics}=config;
 const {sin,cos,exp,tanh,sqrt,floor,min,max,abs,PI}=Math;
 const clamp=x=>min(1,max(0,x)),mix=(x,y,t)=>x+(y-x)*t;
 const smooth=(a,b,t)=>{if(a===b)return t>=b?1:0;const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const touch=matchMedia('(pointer: coarse)');
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
 // Pick the spatial sampling once. A narrower mesh still captures every
 // row of music and all 32 electrodes, even when the display rotates.
 const compactMesh=touch.matches&&a.renderBudgetBytes!=null&&min(p.width,p.height)<=550&&
  grid.span>=64&&grid.span%4===0&&grid.sideCols%2===0;
 const stepX=compactMesh?2:1;
 const span=grid.span/stepX,sideCols=grid.sideCols/stepX,rows=grid.rows;
 const cols=span+1+2*sideCols,count=cols*rows,stride=4*count;
 const {seam,unweave,airborne}=timeline;
 let rate,prelude,firstBirth,bandCount,packetSize,edges,samples,envelope,bands,raw,past;
 // Chronological rows, oldest first. Freeze the window as the front breaks up.
 // xyz + horizontal bond, RGB + depth bond, thread light / node size / light / face extent.
 const mesh=new Float32Array(3*stride);
 const recorded=new Float32Array(stride);
 const crests=new Float32Array(count),waves=new Float32Array(count);
 const center=(cols-1)/2;
 const bead=i=>{
  const distance=abs(i-center)*stepX;
  return distance<=2*grid.beadSpacing&&distance%grid.beadSpacing===0?1-grid.beadFade*distance:0;
 };
 const history=new Float32Array(64*3);
 // Stable per-particle velocities, curl and glint phases. No frame noise.
 const directions=new Float32Array(stride);
 let seed=a.seed??grid.seed;
 for(let i=0;i<stride;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  directions[i]=seed/4294967296;
 }
 let filled=0,previous=-1,lastTick=-Infinity,firstTick=0,sourceAnalysis=null;
 let displayWidth,displayBase,displayHeight;
 let wingClock=0,clock=0,started=false,delayOrigin=0,trackStart=0,trackOffset=0,openingRate=1;
 let quietFor=0,gate=1,still=0;
 // Emit the static optical tuning as GLSL constants once per stage.
 const lightConstants=Object.entries(optics).map(([key,value])=>Array.isArray(value)
  ?`const vec3 lens_${key}=vec3(${value.join(',')});`
  :`const float lens_${key}=float(${value});`).join('\n');
 const header=`#version 300 es
 precision highp float;
 precision highp int;
 precision highp sampler2D;
 ${lightConstants}
 uniform vec2 size;
 uniform float scale,warmth;
 vec4 position(vec2 xy){return vec4(xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}
 `;
 const background=`
 out vec2 uv;
 void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;gl_Position=position(p);
 }`;
 const reduce=`
 uniform sampler2D filaments;
 out vec4 result;
 void main(){
  vec2 q=gl_FragCoord.xy/ceil(size*.25),d=1./size;
  // Four bilinear taps integrate a 4 x 4 block, including subpixel threads.
  vec3 c=texture(filaments,q+d).rgb+texture(filaments,q-d).rgb
        +texture(filaments,q+vec2(d.x,-d.y)).rgb+texture(filaments,q+vec2(-d.x,d.y)).rgb;
  result=vec4(c*.25,1.);
 }`;
 const diffusion=`
 uniform sampler2D lightMap,previousLight;
 uniform vec4 optics;
 uniform int streakPairs;
 uniform vec2 axis;
 uniform float persistence;
 out vec4 result;
 vec3 scatter(vec2 q,float radius){
  float lod=max(0.,log2(radius*.27));
  vec2 d=vec2(radius*.69)/size;
  vec3 c=textureLod(lightMap,q,lod).rgb*.28;
  c+=.18*(textureLod(lightMap,q+d,lod).rgb+textureLod(lightMap,q-d,lod).rgb+
          textureLod(lightMap,q+vec2(d.x,-d.y),lod).rgb+textureLod(lightMap,q+vec2(-d.x,d.y),lod).rgb);
  return c;
 }
 void main(){
  vec2 q=gl_FragCoord.xy/ceil(size*.25);
  vec3 nearLight=scatter(q,scale*lens_nearRadius),farLight=scatter(q,scale*lens_farRadius);
  vec3 air=scatter(q,scale*lens_airRadius);
  vec3 halo=nearLight*lens_nearLight+farLight*lens_farLight+air*lens_airLight;
  if(optics.x>0.){
   // Two displaced colour lobes and a long, tilted highlight on the silk.
   vec2 ray=axis*scale/size;
   vec2 prism=vec2(-axis.y,axis.x)*scale*optics.z*lens_separation/size;
   vec3 fringe=vec3(textureLod(lightMap,q+prism,.65).r,nearLight.g,
                    textureLod(lightMap,q-prism,.65).b);
   vec3 streak=vec3(0.);
   for(int j=1;j<=streakPairs;j++){
    float x=float(j)/float(streakPairs);
    vec2 d=ray*x*x;
    streak+=(textureLod(lightMap,q+d,x*1.6).rgb+textureLod(lightMap,q-d,x*1.6).rgb)*(.15-.10*x);
   }
   // Normalize the integrated light (.1*N - .05 per side) at every tier.
   streak*=.45/(.10*float(streakPairs)-.05);
   halo+=optics.x*(optics.y*(air*lens_airNeon+farLight*lens_farNeon)+fringe*optics.z*lens_fringe+
          optics.w*streak*lens_streak);
  }
  // Keep decaying light, never the opaque background or the sharp threads.
  vec3 trail=texture(previousLight,q).rgb*persistence;
  result=vec4(max(halo,trail),1.);
 }`;
 // The glass is sampled on the opening canvas, so the host never swaps
 // canvases when the phosphor leaves the display.
 const display=`
 uniform sampler2D plate;
 uniform float opacity;
 in vec2 uv;out vec4 result;
 void main(){result=vec4(texture(plate,uv).rgb,opacity);}
 `;
 const column=`
 layout(location=0) in vec4 rect;
 layout(location=1) in vec4 dye;
 out vec2 cell;
 out vec4 tint;
 void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=position(rect.xy+q*rect.zw);
  cell=vec2(q.x,(1.-q.y)*dye.w);
  tint=vec4(dye.rgb,dye.w);
 }`;
 const phosphor=`
 in vec2 cell;in vec4 tint;
 out vec4 result;
 void main(){
  vec2 aa=max(fwidth(cell),vec2(.001));
  float bar=1.-smoothstep(.36-.5*aa.x,.39+.5*aa.x,abs(cell.x-.5));
  float d=abs(fract(cell.y)-.5);
  float segment=mix(1.-smoothstep(.26-.5*aa.y,.29+.5*aa.y,d),.55,smoothstep(.32,.86,aa.y));
  // Keep a bright top ribbon and dark valleys between successive slices.
  float crest=smoothstep(tint.w-1.15,tint.w-.72,cell.y);
  float body=mix(.14,.56,cell.y/tint.w);
  float opacity=clamp(max(max(tint.r,tint.g),tint.b)*4.,0.,1.);
  result=vec4(tint.rgb*bar*segment*mix(body,1.18,crest),opacity*mix(.48,.98,bar));
 }`;
 const sky=`
 uniform sampler2D filaments,atmosphere;
 uniform float exposure,echo;
 uniform sampler2D previousLight;
 in vec2 uv;out vec4 result;
 void main(){
  vec2 q=(uv-vec2(.5,.505))*vec2(1.,min(1.65,size.y/size.x));
  vec3 glow=mix(lens_cool,lens_warm,warmth);
  vec3 bg=mix(glow,lens_black,smoothstep(.0,.73,length(q)))/255.;
  vec2 st=gl_FragCoord.xy/size;
  vec3 focus=texture(filaments,st).rgb,halo=texture(atmosphere,st).rgb;
  if(echo>0.)halo+=echo*texture(previousLight,st).rgb;
  // Keep the colored penumbra while the brightest crossings go white.
  vec3 light=(focus+halo*lens_halo)*lens_exposure*exposure;
  vec3 shoulder=max(light-lens_white,0.);
  result=vec4(bg+min(light,lens_white)+shoulder/(1.+lens_compression*shoulder),1.);
 }`;
 // All primitives fetch exactly the same deformed position before projection.
 const geometry=`
 uniform sampler2D cloth;
 uniform int primitive,steps;
 const int W=${cols},H=${rows};
 uniform float horizon;
 out vec3 ink;
 out float across,thickness;
 vec4 vertex(ivec2 ij){return texelFetch(cloth,ij,0);}
 vec4 dye(ivec2 ij){return texelFetch(cloth,ij+ivec2(0,H),0);}
 vec4 weight(ivec2 ij){return texelFetch(cloth,ij+ivec2(0,2*H),0);}
 vec3 project(vec3 p){
  return vec3(vec2(.5,horizon)+p.xy/(1.+p.z),1.65*p.z/(1.+p.z)-.72);
 }
 vec4 screen(vec3 p){return vec4(p.x*2.-1.,1.-2.*p.y,p.z,1.);}
 vec3 curve(vec3 a,vec3 b,vec3 c,vec3 d,float t){
  return b+.5*t*(c-a+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
 }
 void main(){
  int id=gl_VertexID;
  across=0.;thickness=1.;gl_PointSize=1.;ink=vec3(0.);
  gl_Position=vec4(-3.,-3.,0.,1.);
  if(primitive==3){
   ivec2 ij=ivec2(id%W,id/W);
   vec4 w=weight(ij);
   if(w.z<.002)return;
   vec3 p=project(vertex(ij).xyz);
   p.z-=.004;
   gl_Position=screen(p);
   // Bound fragment work even when a YOLO brightness also drives radius.
   gl_PointSize=clamp(w.y*scale*6.,2.,24.*scale);
   ink=dye(ij).rgb*w.z;
   return;
  }
  int tri=id%6;
  vec2 corner=vec2(tri==1||tri==4||tri==5?1.:0.,tri==2||tri==3||tri==5?1.:0.);
  if(primitive==0){
   int cell=id/6;
   ivec2 ij=ivec2(cell%(W-1),cell/(W-1));
   ivec2 right=ij+ivec2(1,0),next=ij+ivec2(0,1);
   float cover=min(weight(next).w,weight(next+ivec2(1,0)).w);
   if(cover<.001)return;
   vec3 a=vertex(ij).xyz,b=vertex(right).xyz,c=vertex(next).xyz,d=vertex(next+ivec2(1,0)).xyz;
   // The free boundary walks across the cell. The face physically contracts
   // to its attached edge before the remaining connections can come apart.
   float v=corner.y*cover;
   vec3 point=mix(mix(a,b,corner.x),mix(c,d,corner.x),v);
   vec3 normal=cross(b-a,c-a);
   float shade=dot(normal,vec3(-.59,.22,.775))/max(length(normal),1e-7);
   float light=.005+.095*pow(max(0.,shade),3.)+.014*abs(shade);
   ink=mix(dye(ij).rgb,dye(next).rgb,v)*light;
   gl_Position=screen(project(point));
   return;
  }
  bool crosswise=primitive==1;
  int parts=crosswise?steps:2,segment=id/6,edge=segment/parts;
  int pitch=crosswise?W-1:W;
  ivec2 ij=ivec2(edge%pitch,edge/pitch),dir=crosswise?ivec2(1,0):ivec2(0,1);
  vec4 a=vertex(ij),b=vertex(ij+dir);
  vec4 ca=dye(ij),cb=dye(ij+dir);
  float bond=crosswise?min(a.w,b.w):cb.w;
  if(bond<.001)return;
  // Each half edge slides towards its own endpoint. Alpha stays constant.
  int part=segment%parts;
  float f=part<parts/2?0.:1.;
  float u0=mix(f,float(part)/float(parts),bond),u1=u0+bond/float(parts);
  vec3 p0,p1;
  if(crosswise&&steps>2){
   vec3 before=vertex(max(ij-dir,ivec2(0))).xyz;
   vec3 after=vertex(min(ij+2*dir,ivec2(W-1,H-1))).xyz;
   p0=project(curve(before,a.xyz,b.xyz,after,u0));
   p1=project(curve(before,a.xyz,b.xyz,after,u1));
  }else{
   p0=project(mix(a.xyz,b.xyz,u0));
   p1=project(mix(a.xyz,b.xyz,u1));
  }
  float t=mix(u0,u1,corner.x);
  vec3 p=mix(p0,p1,corner.x);
  vec2 tangent=(p1.xy-p0.xy)*size;
  float len=length(tangent);
  if(len<.002)return;
  vec2 normal=vec2(-tangent.y,tangent.x)/len;
  float power=mix(weight(ij).x,weight(ij+dir).x,t);
  if(!crosswise)power*=(ij.x*${stepX})%${terrain.minorEvery}==0?lens_warpMain:lens_warpMinor;
  thickness=mix(lens_wireMin,lens_wireMax,smoothstep(.32,.97,power))*(crosswise?1.:lens_warpWidth);
  float extent=thickness+1.25/max(.6,scale);
  across=(corner.y*2.-1.)*extent;
  p.xy+=(normal*across*scale+tangent/len*(corner.x-.5)*min(.62,len*.3))/size;
  p.z-=.002;
  ink=mix(ca.rgb,cb.rgb,t)*power;
  gl_Position=screen(p);
 }`;
 const surface=`
 uniform int primitive;
 in vec3 ink;
 in float across,thickness;
 out vec4 result;
 void main(){
  float coverage=1.;
  if(primitive==3){
   float d=length(gl_PointCoord-.5)*6.;
   float aa=clamp(fwidth(d)*.58,.12,.76);
   coverage=1.-smoothstep(lens_pointCore-aa,lens_pointCore+aa,d)+lens_pointHalo*exp(-lens_pointFalloff*d*d);
  }else if(primitive!=0){
   float aa=.68/max(.6,scale);
   float d=abs(across);
   coverage=1.-smoothstep(max(0.,thickness-aa),thickness+aa,d);
   coverage*=min(1.,thickness/aa*1.42);
  }
  result=vec4(lens_rim*coverage*ink,1.);
 }`;
 const barCount=32,segments=20;
 const columns=new Float32Array(8*barCount*rows);
 const meter={},meterParams={tubeFace:6,tubeSDR:1};
 let columnCount=0,gpu;
 // Mint through cobalt and violet to the warm end of the spectrum.
 const stops=[[.03,1,.56],[.02,.76,1],[.18,.19,1],[.85,.08,.8],[1,.36,.055]];
 const palette=Array.from({length:barCount},(_,i)=>{
  const x=i/(barCount-1)*4,k=min(3,floor(x));
  return stops[k].map((v,c)=>mix(v,stops[k+1][c],x-k));
 });
 // Every vertex inherits the color of its original electrode.
 const electrodeColors=Array.from({length:cols},(_,i)=>palette[min(barCount-1,floor(clamp((i-sideCols)/span)*barCount))]);
 function instrument(p,a,time,opacity,returning,welcome){
  if(!gl||gl.isContextLost())return;
  if(!opacity){
   // Follow the actual plate while the glass is off screen. The returning
   // lights and the instrument must see the same attack and decay.
   if((returning||time<timeline.stack+.72)&&!a.pausedRedraw){
    if(!meter.signals){
     meter.signals=window.PutsVFD.signals();
     meter.signals.setModel('observatory');
    }
    meter.signals.update(a,min(.1,a.analysisDt??a.dt),1,a.reducedMotion??motion.matches);
   }
   return;
  }
  const vfd=window.PutsVFD;
  const color=time<seam?smooth(...timeline.color,time):0;
  // Change only this instance's 32 x 20 electrodes. The readout and the
  // standalone Observatory retain their original phosphor.
  if(meter.cells&&(color!==meter.color||meter.cells!==meter.tinted)){
   meter.tinted=meter.cells;
   meter.color=color;
   for(let i=0;i<barCount;i++){
    const rgb=palette[i].map((c,k)=>mix(vfd.colors.mint[k],c,color));
    const start=meter.cells.length-barCount*segments+i*segments;
    for(let j=0;j<segments;j++)meter.cells[start+j].color=rgb;
   }
  }
  const input={...a,presetParams:meterParams,hideReadout:welcome,mouse:null,directWebGL:true,presentWebGL:gpu.upload};
  // Start on the first spectrum sample instead of rising from an empty plate.
  if(welcome&&!meter.signals)input.presetParams={...meterParams,tubeAttackTime:0};
  if(window.PutsOnboarding?.active)input.sourceName='PUTSPUTS';
  if(a.pausedRedraw)input.analysisDt=0;
  vfd.draw(p,input,meter,'observatory',a.shaderScale??1);
 }
 function build(){
  const programs=[];
  function program(vertex,fragment){
   const id=gl.createProgram();
   for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,header+text);gl.compileShader(shader);gl.attachShader(id,shader);gl.deleteShader(shader);
   }
   gl.linkProgram(id);programs.push(id);
   return {id};
  }
  const bg=program(background,sky),shape=program(geometry,surface);
  const down=program(background,reduce),blur=program(background,diffusion);
  const glass=program(background,display),bars=program(column,phosphor);
  for(const spec of [bg,shape,down,blur,glass,bars]){
   const id=spec.id;
   if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
    const log=gl.getAttachedShaders(id).map(sh=>gl.getShaderInfoLog(sh)).join(' ');
    throw Error(log.trim()||gl.getProgramInfoLog(id));
   }
   for(const key of ['size','scale','warmth','primitive','steps','streakPairs','optics','axis','persistence','previousLight','atmosphere','exposure','echo','horizon','opacity'])
    spec[key]=gl.getUniformLocation(id,key);
  }
  const depth=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  const cloth=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cloth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,cols,rows*3);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.useProgram(shape.id);gl.uniform1i(gl.getUniformLocation(shape.id,'cloth'),0);
  function sampler(spec,name,unit){
   gl.useProgram(spec.id);
   gl.uniform1i(gl.getUniformLocation(spec.id,name),unit);
  }
  sampler(down,'filaments',2);sampler(blur,'lightMap',3);
  sampler(bg,'filaments',2);sampler(glass,'plate',1);
  const plate=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,plate);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,columns.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<2;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
   gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  function upload(source){
   gl.activeTexture(gl.TEXTURE1);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  }
  function layer(unit){
   const tex=gl.createTexture(),frame=gl.createFramebuffer();
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,unit===3?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   let width=0,height=0;
   return {unit,bind(w,h){
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    if(w!==width||h!==height){
     width=w;height=h;
     if(unit===2){
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
     }
     gl.activeTexture(gl.TEXTURE0+unit);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    gl.viewport(0,0,w,h);
   },dispose(){gl.deleteFramebuffer(frame);gl.deleteTexture(tex)}};
  }
  const field=layer(2),small=layer(3);
  let aura=layer(4),previousAura=layer(5),lastOpticalTime=-Infinity,frameDelta=Infinity;
  // A frozen trail belongs to the original pose. Reusing it after moving
  // the threads would overlay their old silhouette on the edited wings.
  const poseKeys=['wingStretch','wingTwist','wingStrands','wingBass','wingTreble','wingSurge',
   'silkTwistSpan','silkTwistSpeed','silkWobble','silkRollAmplitude','silkRollCycles','silkRollSpeed','silkSway','silkSwaySpeed','silkRipple','silkRippleSpeed'];
  const pose={};
  gl.blendFunc(gl.ONE,gl.ONE);gl.depthFunc(gl.LEQUAL);
  function render(p,a,warmth,wings,time,quiet,opacity){
   const w=max(1,Math.round(p.width*(a.shaderScale??1))),h=max(1,Math.round(p.height*(a.shaderScale??1)));
   const resized=canvas.width!==w||canvas.height!==h;
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   const scale=max(.78,min(w/722,h/406));
   const compact=touch.matches&&a.renderBudgetBytes!=null&&a.shaderTier<3;
   const steps=p.width<520||a.shaderTier===0||compact?2:4;
   function use(program){
    gl.useProgram(program.id);gl.uniform2f(program.size,w,h);
    gl.uniform1f(program.scale,scale);gl.uniform1f(program.warmth,warmth);
   }
   function draw(which,vertices){
    gl.uniform1i(shape.primitive,which);
    gl.drawArrays(which===3?gl.POINTS:gl.TRIANGLES,0,vertices);
   }
   function showPlate(){
    use(glass);gl.uniform1f(glass.opacity,opacity);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   }
   function present(){
    if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
    else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
   }
   if(opacity===1){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);showPlate();present();return;
   }
   gl.activeTexture(gl.TEXTURE0);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,3*rows,gl.RGBA,gl.FLOAT,mesh);
   field.bind(w,h);
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   use(shape);gl.uniform1i(shape.steps,steps);gl.uniform1f(shape.horizon,config.terrainHorizon);
   if(hasFaces)draw(0,6*(cols-1)*(rows-1));
   gl.enable(gl.BLEND);gl.depthMask(false);
   if(hasWeft)draw(1,6*steps*(cols-1)*rows);
   if(hasWarp)draw(2,12*cols*(rows-1));
   draw(3,count);
   gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);
   if(columnCount){
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,columns,0,columnCount*8);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    use(bars);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,columnCount);
    gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(null);
   }
   const sw=Math.ceil(w/4),sh=Math.ceil(h/4);
   small.bind(sw,sh);use(down);gl.drawArrays(gl.TRIANGLES,0,3);
   // Repaint into the same target using the same preceding glow. A slider
   // drag must not feed its intermediate values back into the image.
   if(!a.pausedRedraw){
    const swap=aura;aura=previousAura;previousAura=swap;
    frameDelta=time-lastOpticalTime;
    lastOpticalTime=time;
    for(const key of poseKeys)pose[key]=config[key];
    pose.light=config.wingLight;
   }
   const dt=frameDelta,angle=config.wingAngle*PI/180;
   let memory=!quiet&&!resized&&dt>=0&&dt<optics.jump&&config.wingPersistence>0&&config.wingEcho>0
    ?exp(-dt/config.wingPersistence)*wings:0;
   if(a.pausedRedraw&&memory){
    if(poseKeys.some(key=>pose[key]!==config[key]))memory=0;
    else if(config.wingLight<pose.light)memory*=config.wingLight/pose.light;
   }
   if(resized||dt===Infinity)previousAura.bind(sw,sh);
   aura.bind(sw,sh);gl.activeTexture(gl.TEXTURE3);gl.generateMipmap(gl.TEXTURE_2D);
   use(blur);
   gl.uniform1i(blur.streakPairs,compact?3:5);
   gl.uniform4f(blur.optics,wings,config.wingNeon,config.wingSplit,config.wingStreak);
   gl.uniform2f(blur.axis,cos(angle)*config.wingRadius,sin(angle)*config.wingRadius);
   gl.uniform1i(blur.previousLight,previousAura.unit);
   gl.uniform1f(blur.persistence,memory);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
   use(bg);gl.uniform1i(bg.atmosphere,aura.unit);
   gl.uniform1f(bg.exposure,mix(1,config.wingExposure,wings));
   gl.uniform1i(bg.previousLight,previousAura.unit);
   gl.uniform1f(bg.echo,memory*config.wingEcho*optics.echo);
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(opacity>0)showPlate();
   present();
  }
  return {render,upload,dispose(){
   gl.deleteTexture(plate);gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);
   field.dispose();small.dispose();aura.dispose();previousAura.dispose();
   gl.deleteTexture(cloth);gl.deleteRenderbuffer(depth);
   for(const program of programs)gl.deleteProgram(program);
  }};
 }
 if(gl){
  gpu=build();
  canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{gpu=build()});
 }
 let hasFaces=false,hasWeft=false,hasWarp=false;
 let lastAudio=-Infinity;
 function resolution(){
  const nextBands=Math.round(config.terrainBands);
  if(rate===config.terrainRate&&bandCount===nextBands)return;
  rate=config.terrainRate;
  prelude=floor(seam*rate);firstBirth=seam-prelude/rate;
  if(bandCount===nextBands)return;
  const prior=bands;
  bandCount=nextBands;packetSize=3+bandCount;
  edges=Float32Array.from({length:bandCount+1},(_,i)=>audio.minHz*audio.range**(i/bandCount));
  samples=new Float32Array(packetSize*rows);
  envelope=new Float32Array(bandCount);
  bands=new Float32Array(packetSize);raw=new Float32Array(packetSize);past=new Float32Array(packetSize);
  if(prior)bands.set(prior.subarray(0,3));
  lastAudio=-Infinity;
 }
 function spectrum(target,at,fft,hz,gain){
  for(let i=0;i<bandCount;i++){
   const lo=Math.min(fft.length-1,Math.round(edges[i]/hz));
   const hi=Math.min(fft.length,Math.max(lo+1,Math.round(edges[i+1]/hz)));
   let sum=0;for(let j=lo;j<hi;j++)sum+=fft[j]*fft[j];
   target[at+3+i]=clamp(gain*Math.sqrt(sum/(hi-lo)));
  }
 }
 // Sample Pulso at the transport position. All rows of a ridge use the same
 // analysis, including the rows rebuilt after a seek or a suspended tab.
 function readTrack(analysis,time,dest,at){
  const atTrack=trackOffset+(trackStart+time)/openingRate;
  const packet=analysis.read(analysis.duration?atTrack%analysis.duration:atTrack);
  spectrum(dest,at,packet.bins,packet.sampleRate/analysis.fft,config.terrainGain/audio.fftGain);
  dest[at]=clamp(packet.rms*response.rms+response.sub*dest[at+3]);
  dest[at+1]=clamp((dest[at+3+floor(8*bandCount/28)]+dest[at+3+floor(10*bandCount/28)]+dest[at+3+floor(12*bandCount/28)])*response.mid-response.bias);
  dest[at+2]=clamp((dest[at+3+floor(22*bandCount/28)]+dest[at+3+floor(24*bandCount/28)]+dest[at+3+floor(26*bandCount/28)])*response.high);
  return packet.wave;
 }
 function listen(a,analysis,time,dt,pending){
  if(analysis)readTrack(analysis,time,raw,0);
  else{
   spectrum(raw,0,a.spectrum,a.binHz||audio.binHz,config.terrainGain*audio.liveGain);
   raw[0]=pending?response.idleBass:clamp(response.level*a.level+response.bass*a.bass+response.onset*(a.rhythm?.onset||0));
   raw[1]=pending?response.idleMid:clamp(response.liveMid*a.mid+response.floor*smooth(audio.gateLow,audio.gateHigh,a.level));
   raw[2]=pending?response.idleHigh:clamp(response.treble*a.treble);
  }
  // Follow attacks promptly, let the folds settle instead of snapping back
  // at the rate of the FFT. A jump in playback has no residual inertia.
  const skip=time<lastAudio||time-lastAudio>response.jump;
  lastAudio=time;
  const rise=skip||analysis?1:1-exp(-dt/audio.attack),fall=skip||analysis?1:1-exp(-dt/audio.decay);
  for(let i=0;i<packetSize;i++)bands[i]=mix(bands[i],raw[i],raw[i]>bands[i]?rise:fall);
 }
 // Keep a short, interpolated delay for the wave that moves through the cloth.
 const trace=new Float32Array(256*3);
 function propagate(time,analysis){
  const tick=floor(time*audio.traceHz);
  if(tick<lastTick||tick-lastTick>=64){
   firstTick=analysis?max(0,tick-63):tick;
   lastTick=firstTick-1;
  }
  while(lastTick<tick){
   const at=++lastTick%64*3;
   if(analysis&&lastTick<tick)readTrack(analysis,max(0,lastTick/audio.traceHz-delayOrigin),past,0);
   const source=analysis&&lastTick<tick?past:bands;
   for(let k=0;k<3;k++)history[at+k]=source[k];
  }
  for(let i=0;i<256;i++){
   const q=max(firstTick,time*audio.traceHz-i*audio.delay),j=floor(q),f=q-j;
   const a=max(firstTick,j-1)%64*3,b=j%64*3,c=min(tick,j+1)%64*3,d=min(tick,j+2)%64*3;
   const wa=(1-f)**3/6,wd=f*f*f/6,wb=2/3-f*f+.5*f*f*f,wc=1-wa-wb-wd;
   for(let k=0;k<3;k++)trace[3*i+k]=wa*history[a+k]+wb*history[b+k]+wc*history[c+k]+wd*history[d+k];
  }
 }
 function frequency(array,offset,u){
  const x=clamp(u)*(bandCount-1),k=min(bandCount-2,floor(x)),t=x-k;
  const a=array[offset+max(0,k-1)],b=array[offset+k],c=array[offset+k+1],d=array[offset+min(bandCount-1,k+2)];
  return clamp(b+.5*t*(c-a+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a))));
 }
 // Capture even while the silk is visible. Move the archive only on a sample
 // tick, never on a render frame. This also keeps GPU neighbours contiguous.
 // Retain just this phrase's input packets so an edit to the FFT bands,
 // sample interval or filter can be undone without sampling paused audio.
 const packets=[];
 let lastWave;
 function capture(time,analysis,a,rebuild){
  if(analysis!==sourceAnalysis||time<previous)packets.length=0;
  if(analysis!==sourceAnalysis||time<previous||rebuild){
   sourceAnalysis=analysis;filled=0;envelope.fill(0);recorded.fill(0);crests.fill(0);
  }
  const target=1+floor((min(time,unweave)-firstBirth)*rate+1e-8);
  let cursor=0;
  while(filled<target){
   // One move per batch on a seek. Keep the last row for the peak filter.
   const batch=min(rows-1,target-filled);
   recorded.copyWithin(0,batch*4*cols);samples.copyWithin(0,batch*packetSize);
   waves.copyWithin(0,batch*cols);crests.copyWithin(0,batch*cols);
   for(let row=rows-batch;row<rows;row++){
    const tick=filled++,at=row*packetSize;
    const birth=firstBirth+tick/rate;
    let wave;
    if(analysis)wave=readTrack(analysis,birth,samples,at);
    else{
     // A moving sample rate can rebuild on successive frames. Keep new
     // audio beyond the archived interval, at most one packet per 1/60 s.
     if(!packets.length||(!a.pausedRedraw&&birth>=packets[packets.length-1].birth+1/60-1e-8)){
      packets.push({birth,values:bands.slice(),gain:config.terrainGain,
       fft:a.spectrum.slice(),hz:a.binHz||audio.binHz,wave:a.waveform.slice()});
      cursor=packets.length-1;
     }
     while(cursor+1<packets.length&&packets[cursor+1].birth<=birth+1e-8)cursor++;
     const packet=packets[cursor];
     wave=packet.wave;
     if(packet.values.length===packetSize&&packet.gain===config.terrainGain)samples.set(packet.values,at);
     else{
      samples.set(packet.values.subarray(0,3),at);
      spectrum(samples,at,packet.fft,packet.hz,config.terrainGain*audio.liveGain);
     }
    }
    record(tick,at,row*cols,wave);
   }
  }
 }
 function record(tick,at,start,wave){
  const low=samples[at],mid=samples[at+1],high=samples[at+2];
  // Integrate the spectral envelope independently of the point lighting.
  for(let k=0;k<bandCount;k++)envelope[k]=mix(envelope[k],samples[at+3+k],audio.envelope);
  let crest=start;
  for(let i=0;i<cols;i++){
   const u=clamp((i-sideCols)/span),id=start+i,idx=4*id;
   waves[id]=wave?.[floor(u*(wave.length-1))]||0;
   const raw=frequency(samples,at+3,u);
   const lo=frequency(samples,at+3,u-ridge.near),hi=frequency(samples,at+3,u+ridge.near);
   const broad=(frequency(samples,at+3,u-ridge.wide)+frequency(samples,at+3,u+ridge.wide))*.5;
   const energy=clamp((raw*ridge.main+(lo+hi)*ridge.neighbor)*(ridge.scale+u*ridge.slope));
   const band=mix(mix(low,mid,smooth(ridge.bassEnd,ridge.midStart,u)),high,smooth(ridge.midEnd,ridge.highStart,u));
   const pressure=clamp(ridge.energy*energy+ridge.band*band+ridge.contrast*(raw-broad));
   const bank=smooth(0,ridge.left,u)*smooth(1,ridge.right,u);
   const strength=clamp(ridge.pressure*pressure+ridge.local*raw)*bank;
   const former=recorded[idx-4*cols];
   const prominence=clamp(pressure+ridge.prominence*(raw-broad)-ridge.threshold);
   const peak=bank*(ridge.floor*raw+ridge.peak*prominence**3*(ridge.base+ridge.boost*band));
   recorded[idx]=mix(peak,former,tick?1-config.peakResponse:0);
   recorded[idx+1]=strength;
   recorded[idx+2]=clamp(frequency(envelope,0,u)*(ridge.envelope+ridge.tilt*u));
   recorded[idx+3]=clamp(ridge.tone+ridge.pitch*u+ridge.high*high+ridge.low*(1-low));
   crests[id]=0;
   if(recorded[idx]>recorded[4*crest])crest=id;
  }
  if((tick-prelude)%max(1,Math.round(rate*60/timeline.beatBpm))===0)crests[crest]=smooth(ridge.crestMin,ridge.crestMax,recorded[4*crest]);
 }
 // World space is relative to the optical axis and horizon. Bond fractions
 // are physical lengths, not opacity. All three passes use this one record.
 function node(k,x,y,z,across,along,face,r,g,b,thread,radius,emission){
  const c=k+stride,w=c+stride;
  mesh[k]=x;mesh[k+1]=y;mesh[k+2]=z;mesh[k+3]=across;
  mesh[c]=r;mesh[c+1]=g;mesh[c+2]=b;mesh[c+3]=along;
  mesh[w]=thread;mesh[w+1]=max(0,radius);mesh[w+2]=emission;mesh[w+3]=face;
  if(across>0)hasWeft=true;
  if(along>0)hasWarp=true;
  if(face>0)hasFaces=true;
 }
 function silk(time,quiet,a,amount,fold){
  if(!a.pausedRedraw||!lastWave){
   if(lastWave?.length!==a.waveform.length)lastWave=new Float32Array(a.waveform.length);
   lastWave.set(a.waveform);
  }
  const live=quiet?0:1;
  const base=silkShape.axis;
  const near=smooth(silkShape.attackLow,silkShape.attackHigh,bands[0]),lift=smooth(silkShape.liftLow,silkShape.liftHigh,bands[1]);
  const impact=live*(near-silkShape.balance);
  const gleam=config.wingLight*(1+silkShape.heat*(a.introHeat||0));
  const strands=Math.round(config.wingStrands);
  const top=base-silkShape.margin,bottom=silkShape.bottom-base;
  for(let j=0;j<rows;j++){
   // Keep the visible silk independent of the temporal resolution.
   const strand=floor(j*strands/rows),paired=j>0&&strand===floor((j-1)*strands/rows);
   const v=strand/(strands-1),hem=j===0,cut=strand===strands-1;
   if(paired&&amount===1){
    // Hidden particles ride the strand until release. Reuse its pose
    // instead of evaluating the same fold for each passenger.
    const row=j*cols*4;
    for(let k=row;k<row+4*cols;k+=4){
     const src=k-4*cols;
     node(k,mesh[src],mesh[src+1],mesh[src+2],0,0,0,
      mesh[src+stride],mesh[src+stride+1],mesh[src+stride+2],0,mesh[src+2*stride+1],0);
    }
    continue;
   }
   const line=hem?silkShape.hem:cut?silkShape.edge:silkShape.thread+silkShape.stripe*(.5+.5*cos(silkShape.stripes*v+silkShape.stripeSpeed*sin(time)))**4;
   const hue=smooth(silkShape.blueStart,silkShape.blueEnd,v),violet=smooth(silkShape.violetStart,silkShape.violetEnd,v);
   for(let i=0;i<cols;i++){
    const u=i/(cols-1),k=4*(j*cols+i),q=u*2-1,d=abs(q),side=q<0?-1:1;
    const t=floor(181*d+36*v)*3;
    const prev=max(0,t-27),n=t+27;
    const bass=silkShape.main*trace[t]+silkShape.neighbor*(trace[prev]+trace[n]);
    const voice=silkShape.main*trace[t+1]+silkShape.neighbor*(trace[prev+1]+trace[n+1]);
    const high=silkShape.main*trace[t+2]+silkShape.neighbor*(trace[prev+2]+trace[n+2]);
    const attack=smooth(silkShape.low,silkShape.high,bass),tail=smooth(silkShape.low,silkShape.high,.5*trace[t+72]+.25*(trace[t+45]+trace[t+99]));
    const push=live*config.wingBass*(attack-tail),snap=live*config.wingTreble*(smooth(silkShape.snapLow,silkShape.snapHigh,high)-silkShape.damping*attack);
    const arch=sin(PI*d*silkShape.arc),root=smooth(silkShape.rootStart,silkShape.rootEnd,d),plume=sin(PI*v);
    const power=quiet?silkShape.still:silkShape.base+silkShape.bass*attack+silkShape.impact*impact+silkShape.voice*voice;
    // One section of silk can still be accelerating while the other folds
    // underneath it. Bass sets the depth of the fold; a snare turns it over.
    const twist=config.wingTwist*(silkShape.twist*sin(config.silkTwistSpan*d-config.silkTwistSpeed*time)+silkShape.asymmetry*side*sin(time*config.silkWobble)+silkShape.snap*snap+silkShape.push*push);
    const turn=silkShape.turn*twist+silkShape.curl*sin(silkShape.turnCount*v+time)+silkShape.bias*side;
    const curl=cos(PI*v+turn);
    const wing=(silkShape.inner+silkShape.outer*d)*root;
    const throwY=wing*(silkShape.lift-silkShape.slope*v+silkShape.bend*curl)+arch*(silkShape.roll*curl+silkShape.plume*plume*sin(twist+silkShape.plumeCount*v));
    const roll=arch*(silkShape.rollPush*push*cos(silkShape.rollSpan*v-silkShape.rollPhase)+silkShape.rollSnap*snap*side+config.silkRollAmplitude*sin(config.silkRollCycles*d-config.silkRollSpeed*time+v*silkShape.rollOffset));
    const sway=(config.silkSway*side*sin(config.silkSwaySpeed*time+silkShape.swayPhase)+impact*silkShape.swayImpact+lift*silkShape.swayLift-silkShape.swayOffset)*root;
    const pulse=sin(q*silkShape.pulseCount-silkShape.pulseSpeed*time+v*silkShape.pulseOffset)*exp(-d*silkShape.attenuation)*sin(d*silkShape.beats);
    const waveform=lastWave[floor(u*(lastWave.length-1))]||0;
    const string=(silkShape.pulse+silkShape.pulseBass*near+silkShape.pulseHigh*bands[2])*pulse+silkShape.waveform*live*waveform*exp(-d*silkShape.dampingWave);
    const y0=config.wingStretch*silkShape.height*(power*throwY+roll+sway+string);
    const bound=y0>0?top:bottom;
    // A travelling pinch pulls the tips inward before the strand falls quiet.
    const surge=fold<1?config.wingSurge*live*exp(-(((1-fold-silkShape.pulseStart-silkShape.pulseTravel*(1-d)-silkShape.pulseDelay*v)/silkShape.pulseWidth)**2)):0;
    const stretch=quiet?gate:smooth(silkShape.stretchMin,silkShape.stretchMax,gate+4*gate*(1-gate)*(silkShape.pinchX*(silkShape.pinchCenter-d)+silkShape.pinchY*(silkShape.pinchBase-v)-silkShape.pinchPulse*surge));
    const y=base-stretch*bound*tanh(y0*silkShape.compression/bound);
    const x=q*silkShape.width*(1-stretch*(silkShape.taper*v*v+config.silkRipple*sin(silkShape.rippleX*d+silkShape.rippleY*v+config.silkRippleSpeed*time)))
     +stretch*arch*(silkShape.pushX*push*side+silkShape.turnX*sin(PI*v+turn)*side+silkShape.snapX*snap);
    const z=stretch*(silkShape.depth+silkShape.depthSlope*v+silkShape.depthBend*arch*plume*sin(twist+silkShape.curlCount*v));
    const edge=exp(-(((v-silkShape.edgeCenter-silkShape.edgePush*push-silkShape.edgeSway*sin(silkShape.edgeCount*d+time))/silkShape.edgeWidth)**2))*arch;
    const fire=high*high*exp(-(((v-silkShape.fireCenter-silkShape.fireSway*sin(silkShape.fireCount*d-time))/silkShape.fireWidth)**2))*root;
    const rim=hem?1:edge*attack;
    const red=mix(silkShape.red+silkShape.redHue*hue+silkShape.redViolet*violet+silkShape.redFire*fire,silkShape.rimRed,rim);
    const green=mix(silkShape.green-silkShape.greenHue*hue-silkShape.greenViolet*violet+silkShape.greenFire*fire,1,rim);
    const blue=mix(silkShape.blue+silkShape.blueHue*hue-silkShape.blueFire*fire,silkShape.rimBlue,rim);
    const seamLight=exp(-(((v-silkShape.seam-silkShape.seamTravel*cos(twist*silkShape.seamSpeed))/silkShape.seamWidth)**2));
    const shine=line*(silkShape.shine+silkShape.shineBass*bass+silkShape.shineVoice*voice)+silkShape.shineEdge*edge*attack+silkShape.shineFire*fire+silkShape.shineSeam*seamLight;
    const control=hem?1:mix(silkShape.rootLight,1,smooth(silkShape.rootLow,silkShape.rootHigh,d));
    const thread=mix(hem?silkShape.filament*(1-d*d):0,shine*control*gleam,gate);
    const seed=hem?bead(i)*(1-silkShape.seedFade*gate):0;
    const glint=silkShape.beadLight*seed+gate*root*(silkShape.sparkFire*fire+silkShape.sparkEdge*edge*attack)*(silkShape.sparkBase+silkShape.sparkRange*(.5+.5*cos(i*silkShape.sparkStep))**6);
    // The unlit layers pack into the leading strand during the rest.
    const bond=paired?0:hem?1:smooth(0,silkShape.weave,gate);
    const dx=(x-silkShape.pinch*surge*q*gate)*(1+z),dy=(y-config.terrainHorizon)*(1+z),to=k+stride,w=to+stride;
    const wire=paired?0:thread*(1+silkShape.surgeLight*surge);
    const radius=silkShape.radius+silkShape.flare*edge*gate+silkShape.beadSize*seed;
    const shinePoint=paired?0:glint+surge*(silkShape.surgeBase+silkShape.surgeEdge*edge+silkShape.surgeRim*rim)*sqrt(gate);
    if(amount===1){
     node(k,dx,dy,z,bond,0,0,red,green,blue,wire,radius,shinePoint);
     continue;
    }
    // Unlace the depth edges as each contour lifts, then gather adjacent
    // contours onto a single strand. The fold travels from the root out.
    const delay=.27*d+.17*v,p=smooth(delay,.56+delay,amount);
    const free=1-smooth(0,.47,p);
    node(k,mix(mesh[k],dx,p),mix(mesh[k+1],dy,p)-.15*p*(1-p)*live,mix(mesh[k+2],z,p),
     mix(mesh[k+3],bond,p),mesh[to+3]*free,mesh[w+3]*free,
     mix(mesh[to],red,p),mix(mesh[to+1],green,p),mix(mesh[to+2],blue,p),
     mix(mesh[w],wire,p),mix(mesh[w+1],radius,p),mix(mesh[w+2],shinePoint,p));
   }
  }
 }
 function unfold(time,quiet){
  const elapsed=time-timeline.stack,energy=quiet?0:1;
  const grow=smooth(0,config.terrainOpen,elapsed),yaw=config.terrainYaw*grow*energy;
  const frontTime=firstBirth+(filled-1)/rate;
  const missing=max(0,rows-filled);
  // Leave the unrecorded horizon empty. Repeating the first packet here
  // used to draw a stationary shelf behind the moving contours.
  if(missing){
   for(let k=0;k<mesh.length;k+=stride)mesh.fill(0,k,k+missing*cols*4);
  }
  for(let j=missing;j<rows;j++){
   const tick=filled-rows+j;
   const age=max(0,time-frontTime+(rows-1-j)/rate);
   const tail=smooth(0,.5,(tick+1)/rate);
   // Let the colored mesh become legible first. Older rows cool first,
   // while each new ridge retains its spectrum until after impact.
   const dye=smooth(seam-.2,seam+1.85,time+min(1.1,age*.24))*smooth(.42,2.1,age);
   const z=config.terrainTravel*age+terrain.frontSpeed*sqrt(age);
   const fog=1-config.fogStrength*smooth(config.fogStart,1,age*rate/(rows-1));
   const fresh=exp(-terrain.cooling*age),front=exp(-terrain.freshDecay*age);
   const attack=samples[packetSize*j],treble=samples[packetSize*j+2];
   const yBase=terrain.axis-config.terrainHorizon+terrain.ground*grow;
   const crestTime=config.waveTransit;
   for(let i=0;i<cols;i++){
    const src=j*cols+i,k=4*src;
    const u=i/(cols-1),q=2*u-1,d=abs(q);
    // Shared side seams. Match the central spacing at the join, then flare
    // out with a horizontal tangent and lose contrast beyond the viewport.
    const laneX=2*(i-sideCols)/span-1,sideU=max(0,(abs(laneX)-1)*span/(2*sideCols));
    const wide=laneX+Math.sign(q)*terrain.sides*sideU**3;
    const edge=1-smooth(terrain.edgeStart,terrain.edgeEnd,abs(wide));
    const height=recorded[4*src]*config.terrainHeight,strong=recorded[4*src+1];
    const memory=recorded[4*src+2],tone=recorded[4*src+3];
    const marker=i*stepX%terrain.majorEvery===0?1:i*stepX%terrain.minorEvery===0?terrain.minor:terrain.base;
    // Packet identity follows the captured sample as its row moves back.
    // Two detuned groups of free points converge on the same generation line.
    const noise=directions[4*((tick+rows)%rows*cols+i)];
    const travel=terrain.travel*d+terrain.lag*(1-strong);
    const local=age-travel;
    // Every row has the same age-based trajectory, including the ones
    // captured while the spectrum is still visible.
    const settle=local-crestTime;
    const converge=smooth(0,crestTime,local),spread=1-converge;
    const impact=exp(-((settle/terrain.impactWidth)**2));
    const reveal=smooth(0,terrain.arrival,age);
    const carrier=(tick%2?1:-1)*spread;
    const phase0=config.waveFrequency*u+age*config.waveSpeed;
    const beat=sin(phase0+carrier)+sin(phase0*terrain.detune-terrain.offset*carrier);
    const shock=energy*spread*reveal*edge*(terrain.pressure+terrain.attack*attack);
    const signal=waves[src]*terrain.main+terrain.neighbor*(waves[src-(i>0?1:0)]+waves[src+(i<cols-1?1:0)]);
    const x=wide*config.terrainWidth*(terrain.startWidth+terrain.spread*grow+terrain.depthWidth*z)+yaw*z+grow*terrain.sway*(treble-attack)
     +config.waveSpread*(carrier+terrain.jitter*(noise-.5))*shock;
    const relief=yBase-height*(terrain.initialHeight+terrain.height*grow)+terrain.tilt*laneX*grow-terrain.curvature*sideU**2;
    const y=relief+shock*(config.waveReach+terrain.clearance*height+
     config.waveSignal*signal+config.waveHeight*beat);
    const light=clamp(terrain.light+terrain.power*strong+terrain.accent*attack);
    const cool=clamp(terrain.cool+terrain.coolingRate*smooth(0,config.terrainCool,age)+tone*terrain.hue);
    const fade=edge*tail*fog;
    const r=(terrain.red+terrain.redAge*cool**4+terrain.redFront*fresh+height*terrain.redPeak+terrain.redImpact*impact)*fade;
    const g=(terrain.green+terrain.greenAge*(1-cool)+terrain.greenFront*fresh+terrain.greenTreble*treble+terrain.greenImpact*impact+terrain.greenCarrier*carrier)*fade;
    const b=(terrain.blue+terrain.blueAge*cool+terrain.blueHistory*memory+terrain.blueImpact*impact)*fade;
    const thread=(terrain.thread+terrain.threadPower*light+terrain.threadAttack*attack+terrain.threadFront*fresh+terrain.threadPeak*height)*(terrain.threadBase+terrain.threadGain*exp(-z*terrain.threadDecay));
    const heat=marker*(terrain.heat+terrain.heatPower*strong+terrain.heatHistory*memory+terrain.heatFront*fresh);
    // Start both half-edges only after impact. The light stays on the
    // individual node for a seeded number of subsequent segments.
    const elapsedRows=max(0,settle*rate);
    const hold=mix(min(config.nodeHoldMin,config.nodeHoldMax),max(config.nodeHoldMin,config.nodeHoldMax),noise);
    const hot=converge*(1-smooth(hold-terrain.holdFade,hold,elapsedRows))*config.nodeLight;
    const incoming=spread*config.waveLight*(terrain.wave+terrain.waveNoise*noise+terrain.wavePower*strong);
    const bondAge=settle/config.bondTime;
    const across=smooth(terrain.weftStart,terrain.weftEnd,bondAge);
    const along=j>missing?smooth(terrain.warpStart,terrain.warpEnd,bondAge):0;
    const face=j>missing?smooth(terrain.faceStart,terrain.faceEnd,bondAge):0;
    const beacon=crests[src]*tail;
    const size=config.nodeRadius*(terrain.radius+marker*(terrain.tickSize+strong*terrain.tickPower+front*terrain.tickFront)+impact*terrain.tickImpact+
     hot*(terrain.pointSize+terrain.pointPower*strong)+incoming*terrain.approachSize)/sqrt(1+z*terrain.foreshorten);
    const shine=(terrain.shine*heat+incoming+hot*(terrain.glow+terrain.glowPower*strong)+impact*(terrain.flash+terrain.flashPower*strong))*reveal;
    const knot=beacon*(terrain.peakSize+terrain.peakPower*strong)/sqrt(1+terrain.peakDecay*z);
    const wire=thread*config.wireLight;
    const rgb=electrodeColors[i];
    node(k,x,y,z,across,along,face,
     mix(rgb[0]*fade,r,dye),mix(rgb[1]*fade,g,dye),mix(rgb[2]*fade,b,dye),
     wire,max(size,knot),max(shine,beacon*terrain.peakLight));
   }
  }
 }
 // A front bar and its echoes use the same row addresses as the terrain.
 // Let the distant rows turn to lines first. As each bar contracts to its
 // top, join the crests sideways, then across time, then fill the facets.
 function stack(time){
  const tilt=smooth(timeline.stack,timeline.tilted,time);
  const stitch=clamp((time-timeline.stitch)/(seam-timeline.stitch));
  const step=max(1,Math.round(rate*.26)),front=rows-1;
  const behind=max(0,time-timeline.stack);
  const frontTime=firstBirth+(filled-1)/rate;
  const live=1-smooth(timeline.stack,timeline.stack+.72,time);
  hasFaces=hasWeft=hasWarp=false;
  for(let j=max(0,rows-filled);j<rows;j++){
   const tick=filled-rows+j,age=max(0,time-frontTime+(front-j)/rate);
   const delay=.36*(1-smooth(0,3.2,age));
   const morph=smooth(delay,delay+.64,stitch);
   const show=j===front?1:smooth(.06,.32,age)*smooth(0,.35,behind-age*.34);
   const echo=tick%step===0;
   const sampled=j===front||echo;
   const across=smooth(.22,.76,morph),along=smooth(.53,.91,morph),face=smooth(.74,1,morph);
   const xScale=mix(displayWidth,.93,tilt);
   const base=mix(displayBase,terrain.axis+terrain.ground,tilt);
   const z=j===front?0:tilt*mesh[4*j*cols+2];
   const heightScale=mix(displayHeight,.24/(1+1.5*(j===front?0:age)),tilt);
   const bottom=base-config.terrainHorizon;
   const brightness=show*(j===front?1:.84/(1+.23*age));
   const row=j*cols,src=j*packetSize;
   for(let i=0;i<cols;i++){
    const k=4*(row+i),c=k+stride,w=c+stride;
    if(morph<1){
     const u=clamp((i-sideCols)/span);
     const bin=min(barCount-1,floor(u*barCount));
     const electrode=i===sideCols+Math.round((bin+.5)*span/barCount);
     const t=electrode?bin/(barCount-1):clamp((u*barCount-.5)/(barCount-1));
     const [r,g,b]=palette[bin];
     const sample=frequency(samples,src+3,t);
     const level=j===front?mix(frequency(bands,3,t),meter.signals?.bands[bin]??sample,live):sample;
     const steps=max(stitch>0?1:0,Math.round(level*segments));
     const h=steps*heightScale/segments;
     const x=(t*(barCount-1)+.5)/barCount-.5;
     mesh[k]=mix(x*xScale,mesh[k],morph);
     mesh[k+1]=mix(bottom-h,mesh[k+1],morph);
     mesh[k+2]=mix(z,mesh[k+2],morph);
     mesh[k+3]*=across;
     mesh[c]=mix(r,mesh[c],morph);
     mesh[c+1]=mix(g,mesh[c+1],morph);
     mesh[c+2]=mix(b,mesh[c+2],morph);
     mesh[c+3]*=along;
     mesh[w]*=mix(sampled?1:.24,1,morph);
     mesh[w+2]*=smooth(.41,1,morph);
     mesh[w+3]*=face;
     if(sampled&&show>0&&electrode){
      if(!steps)continue;
      const depth=1+mesh[k+2],shrink=1-smooth(.06,.92,morph);
      const width=mix(xScale/barCount,2*config.terrainWidth*(terrain.startWidth+terrain.spread+terrain.depthWidth*z)/barCount,morph);
      const rectW=width/depth;
      const rectH=max(h*shrink/depth,.002);
      const light=brightness*(1-smooth(.46,.91,morph))*(1-.31*live);
      if(!light)continue;
      const at=columnCount++*8;
      columns[at]=.5+mesh[k]/depth-.5*rectW;
      columns[at+1]=config.terrainHorizon+mesh[k+1]/depth;
      columns[at+2]=rectW;columns[at+3]=rectH;
      columns[at+4]=r*light;columns[at+5]=g*light;columns[at+6]=b*light;
      columns[at+7]=max(1,Math.round(steps*shrink));
     }
    }
    if(mesh[k+3])hasWeft=true;
    if(mesh[c+3])hasWarp=true;
    if(mesh[w+3])hasFaces=true;
   }
  }
 }
 function scatter(time,quiet,returning){
  const energy=quiet?0:1,phase=quiet?terrain.rest:(time-unweave)*config.glitterSpeed;
  for(let j=0;j<rows;j++){
   const v=j/(rows-1),depth=1-v;
   for(let i=0;i<cols;i++){
    const id=j*cols+i,k=4*id,c=k+stride,w=c+stride;
    const u=i/(cols-1),q=2*u-1,d=abs(q);
    const height=recorded[k]*config.terrainHeight,strong=recorded[k+1],memory=recorded[k+2],tone=recorded[k+3];
    const marker=i*stepX%terrain.majorEvery===0?1:i*stepX%terrain.minorEvery===0?terrain.minor:terrain.base;
    const beacon=crests[id],edge=1-d*d;
    const x=mesh[k],y=mesh[k+1],z=mesh[k+2],across=mesh[k+3];
    const r=mesh[c],g=mesh[c+1],b=mesh[c+2],wire=mesh[w],size=mesh[w+1],shine=mesh[w+2];
    // The wave passes a whole neighbourhood before its first node moves.
    // Keep a moment of luminous, stationary points between cut and lift.
    const onset=unweave+config.releaseSweep*depth+flight.side*d+flight.resistance*(1-strong)+flight.wave*sin(flight.waveX*u+v*flight.waveY);
    const since=time-onset;
    const cut=smooth(flight.cutStart,flight.cutEnd,since);
    const pulse=config.releaseLight*exp(-(((since-flight.pulseTime)/flight.pulseWidth)**2))*(1-flight.pulseFade*depth);
    const rand=directions[k],spin=directions[k+1],drift=directions[k+2],spark=directions[k+3];
    const lift=smooth(onset+flight.lift+flight.scatter*rand,airborne-flight.launch*v,time);
    const arc=4*lift*(1-lift);
    const returnLight=smooth(flight.heatStart,flight.heatEnd,since);
    const index=3*floor(178*d+41*depth);
    const kick=smooth(flight.kickLow,flight.kickHigh,trace[index]),back=smooth(flight.kickLow,flight.kickHigh,trace[index+90]);
    const accent=trace[index+2],bend=(kick-back)*energy;
    const lane=v-.5,side=sin(PI*u);
    const turn=flight.twist*u-flight.speed*phase+flight.turns*lane+flight.height*height;
    const flow=sin(flight.flow*u-phase+flight.voice*trace[index+1]);
    const eddy=cos(flight.eddy*u+phase*flight.eddySpeed+flight.eddyTilt*lane);
    const tilt=sin(turn),curvature=cos(turn);
    const radius=(flight.radius+flight.arch*side+flight.bass*kick)*(flight.inner+flight.history*memory);
    const orbit=spin*2*PI+phase*(flight.orbit+flight.spin*rand);
    const freedom=config.glitterFreedom*(flight.drift+flight.spread*drift**3+flight.escape*spark**12);
    const sx=q*(flight.width-flight.taper*depth)+side*(flight.tilt*lane*tilt+flight.bend*bend*curvature+flight.strength*(strong-flight.bias))
     +freedom*(cos(orbit)+rand-.5);
    const cy=flight.axis+flight.swell*flow+flight.turbulence*eddy+flight.waveHeight*bend*tilt;
    const excursion=cy+lane*radius*curvature+flight.crest*(flight.crestBias-height)*tilt+
     (strong-.5)*flight.liftPower+freedom*(sin(orbit)+spin-.5)-.5;
    const sy=.5+(abs(excursion)<flight.limit?excursion:Math.sign(excursion)*(flight.limit+flight.softLimit*tanh((abs(excursion)-flight.limit)/flight.softLimit)));
    const sz=flight.depth+flight.depthRange*depth+flight.depthTilt*tilt+flight.depthHeight*height+flight.depthJitter*(rand-.5);
    const move=lift;
    const flightZ=move===1?sz:max(-.75,mix(z,sz,move));
    const sweep=arc*(quiet?flight.stillSweep:1);
    const dx=mix(x,sx*(1+sz),move)+sweep*(flight.throwX*sin(flight.throwPhase*u-flight.throwSpeed*lift+flight.throwTilt*lane)+flight.throwDepth*q*depth+flight.throwNoise*(rand-.5));
    const dy=mix(y,(sy-config.terrainHorizon)*(1+sz),move)-sweep*(flight.throwY+flight.throwPeak*height+flight.throwWave*sin(flight.throwU*u+flight.throwV*v-flight.throwCurl*lift)+flight.throwDrift*(drift-.5));
    const stored=clamp(flight.stored*strong+flight.storedMemory*memory+flight.storedHeight*height/flight.peak);
    const waveLight=sin(flight.flashU*u+flight.flashV*v-flight.flashSpeed*phase);
    const flash=accent*(.5+.5*waveLight)**7;
    // A small, seeded subset catches the light with a fast attack and long tail.
    const cycle=phase*config.sparkSpeed*(flight.sparkRate+flight.sparkSpin*spin)+rand*flight.sparkleOffset;
    const flicker=cycle-floor(cycle);
    const glint=spark>1-config.sparkDensity&&!quiet?config.sparkLight*smooth(0,flight.sparkRise,flicker)*exp(-flight.glintDecay*flicker)*(flight.sparkFloor+config.sparkAccent*accent):0;
    const ember=smooth(0,flight.warm,lift+arc*(flight.warmTone*(tone-.5)+flight.warmHigh*accent));
    const gold=clamp(config.glitterGold*(flight.gold+flight.goldEnergy*stored+flight.goldMarker*marker+flight.goldFlash*flash+flight.goldGlint*glint+flight.goldNoise*rand));
    // Carry a lilac tint along the eddies, leaving the gold crests and
    // short, white glints distinct from the softer body of the cloud.
    const lilac=(.5+.5*eddy)*drift*(1-gold);
    const red=mix(r+flight.pulseRed*pulse*edge,1-flight.redDepth*depth*(1-stored)-flight.lilacRed*lilac+flight.redGlint*glint,ember);
    const green=mix(g+flight.pulseGreen*pulse*edge,flight.green+flight.greenGold*gold+flight.greenGlint*glint,ember);
    const blue=mix(b+flight.pulseBlue*pulse*edge,flight.blue+flight.blueGold*gold+flight.blueDepth*depth+flight.lilacBlue*lilac+flight.blueGlint*glint,ember);
    const amount=(flight.light+flight.lightPower*stored+flight.lightMarker*marker)*(flight.edge+flight.edgeGain*smooth(0,flight.edgeStart,u)*smooth(1,flight.edgeEnd,u));
    const shimmer=flight.shimmer+flight.shimmerRange*(.5+.5*sin(flight.shimmerX*turn+flight.shimmerPower*strong+flight.shimmerY*v+spin*flight.shimmerSpin));
    const luminosity=config.glitterLight*amount*(flight.base+flight.flicker*shimmer+flight.flash*flash+flight.glint*glint)*(1+flight.kick*kick);
    const rad=(flight.size+flight.sizePower*stored**2+flight.sizeGold*gold*marker+flight.sizeFlash*flash)*(flight.sizeBase+flight.sizePulse*shimmer)+flight.sizeGlint*glint;
    const core=beacon*(1-flight.cooling*smooth(flight.coolStart,flight.coolEnd,since));
    const point=mix(shine,(flight.point+flight.pointPower*stored)*(1-flight.pointFade*depth),returnLight)+pulse*(flight.pointPulse+flight.pointAccent*strong);
    const radiusOut=max(mix(size+flight.sizeSurge*pulse,config.glitterRadius*rad,lift),flight.coreSize*core*returnLight);
    const glow=max(mix(point,luminosity,lift)+flight.arc*arc,core*flight.coreLight*returnLight);
    if(!returning){
     node(k,dx,dy,flightZ,across*(1-cut),0,0,red,green,blue,wire*(1+flight.wire*pulse),radiusOut,glow);
     continue;
    }
    // Gather each frequency into a column, then draw the individual
    // electrodes with the sparks themselves. Unlit cells cool in place.
    const bin=min(barCount-1,floor(i*barCount/(cols-1)));
    const cell=floor(j*segments/rows);
    const level=meter.signals?.bands[bin]??frequency(bands,3,bin/(barCount-1));
    const lit=smooth(.08,.82,level*segments-cell);
    const delay=.12*u+.09*rand+.08*v;
    const gather=smooth(delay,delay+.34,returning);
    const settle=smooth(delay+.07,delay+.49,returning);
    const lock=smooth(.35,.97,settle);
    const curl=4*gather*(1-gather)*energy;
    const col=(bin+.5+.75*((j+.5)*segments/rows-cell-.5))/barCount;
    const row=(cell+.545+.55*((i%4+.5)/4-.5))/segments;
    const tx=(col-.5)*displayWidth;
    const ty=displayBase-row*displayHeight-config.terrainHorizon;
    const pz=sz*(1-settle);
    const px=mix(sx,tx,gather)*(1+pz)+curl*.017*sin(2*PI*spin+6*gather);
    const py=mix(sy-config.terrainHorizon,ty,settle)*(1+pz)-curl*(.055+.053*drift);
    const cool=smooth(.12,.94,settle);
    node(k,px,py,pz,0,0,0,
     mix(red,.075,cool),mix(green,1,cool),mix(blue,.62,cool),0,
     mix(radiusOut,.92,lock),mix(glow,.003+.34*lit,lock));
   }
  }
 }
 // On devices without WebGL2 project the same cloth, including the shortening
 // connections. Fewer strokes are drawn at this quality level.
 function fallback(p){
  const ctx=p.drawingContext,w=p.width,h=p.height;
  const X=k=>w*(.5+mesh[k]/(1+mesh[k+2])),Y=k=>h*(config.terrainHorizon+mesh[k+1]/(1+mesh[k+2]));
  ctx.save();ctx.fillStyle='#040817';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  function link(k,b,length){
   if(length<.01)return;
   const x=X(k),y=Y(k),dx=(X(b)-x)*length*.5,dy=(Y(b)-y)*length*.5;
   ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.moveTo(X(b),Y(b));ctx.lineTo(X(b)-dx,Y(b)-dy);
  }
  for(let j=0;j<rows;j++){
   const first=j*cols*4;
   const pigment=stride+first+4*center;
   ctx.globalAlpha=clamp(max(mesh[pigment],mesh[pigment+1],mesh[pigment+2]));
   ctx.beginPath();ctx.lineWidth=j?.8:1.6;
   ctx.strokeStyle=j?'#517bd775':'#b1fff9';
   for(let i=0;i<cols;i++){
    const k=4*(j*cols+i);
    if(i)link(k,k-4,min(mesh[k+3],mesh[k-1]));
    if(j&&i*stepX%terrain.minorEvery===0)link(k,k-4*cols,mesh[stride+k+3]);
   }
   ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(let k=0;k<stride;k+=4){
   const w=2*stride+k,c=stride+k;
   if(mesh[w+2]<.12)continue;
   ctx.fillStyle='rgba('+floor(255*mesh[c])+','+floor(255*mesh[c+1])+','+floor(255*mesh[c+2])+','+clamp(mesh[w+2])+')';
   ctx.beginPath();ctx.arc(X(k),Y(k),min(4,mesh[w+1]),0,PI*2);ctx.fill();
  }
  for(let i=0;i<columnCount*8;i+=8){
   ctx.fillStyle='rgb('+[4,5,6].map(k=>floor(255*columns[i+k])).join(',')+')';
   const n=columns[i+7],dy=h*columns[i+3]/n;
   for(let j=0;j<n;j++)ctx.fillRect(w*(columns[i]+.12*columns[i+2]),h*columns[i+1]+j*dy,.76*w*columns[i+2],dy*.55);
  }
  ctx.restore();
 }
 function draw(p,a){
  const repaint=a.pausedRedraw;
  const {terrainRate,terrainBands,terrainGain,peakResponse}=config;
  syncConfig(a.presetParams);
  // Moving gain and response shape incoming rows. Preserve the musical
  // history during playback, but let a paused edit reconstruct the view.
  const mods=a.presetParams?.modulations;
  const rebuild=terrainRate!==config.terrainRate||terrainBands!==config.terrainBands||
   (terrainGain!==config.terrainGain&&(repaint||!mods?.terrainGain))||
   (peakResponse!==config.peakResponse&&(repaint||!mods?.peakResponse));
  const intro=window.PutsOnboarding;
  const welcome=intro?.active&&document.documentElement.dataset.intro==='welcome';
  const media=intro?.active&&(intro.openingMedia??intro.demoMedia);
  const quiet=a.reducedMotion??motion.matches;
  const dt=min(.1,max(0,a.analysisDt??a.dt??1/60));
  const level=a.level||0;
  // The guided demo is locked to the Pulso transport. In the editor,
  // integrate the scaled delta so changing duration never jumps phases.
  if(!repaint&&media){
   if(!started){
    started=true;
    delayOrigin=Number.isFinite(lastTick)?lastTick/audio.traceHz:0;
    quietFor=0;gate=1;clock=0;
   }
   // Keep the entire choreography while sampling Pulso in song seconds.
   openingRate=intro.openingRate??1;
   clock=(media.visualTime??media.currentTime)*openingRate;
   trackOffset=media.analysisOffset??0;
  }else if(!repaint&&started){
   // The tutorial releases its transport before the next shader is ready.
   // Advance the same phrase through compilation and the outgoing fade.
   clock+=dt*openingRate;
  }else if(!repaint){
   const step=welcome?dt/config.animationSpan:(a.presetParams?.animationStep??a.dt/config.animationSpan);
   wingClock+=step;
   // Outside the tutorial any source plays the full journey. The points
   // settle back into the display before the next phrase starts.
   if(!welcome&&(clock>0||level>audio.gateLow))clock+=step;
  }
  // Only the visual loops. Pulso keeps playing through successive phrases.
  const loop=started&&intro?.openingDuration?intro.openingDuration*openingRate:timeline.loop;
  const origin=loop*floor(clock/loop),time=clock-origin;
  if(origin!==trackStart){
   trackStart=origin;previous=Infinity;lastTick=-Infinity;
  }
  const analysis=started?(intro?.analysis??sourceAnalysis):null;
  resolution();
  if(!repaint){
   listen(a,analysis,started?time:a.time,dt,welcome&&a.audioMode==='silence');
   if(quiet){
    still+=(level-still)*(1-exp(-dt*audio.quietSpeed));
    bands[0]=audio.quietBass+audio.quietGain[0]*still;
    bands[1]=audio.quietMid+audio.quietGain[1]*still;
    bands[2]=audio.quietHigh+audio.quietGain[2]*still;
   }
   const active=smooth(audio.gateLow,audio.gateHigh,level);
   quietFor=active>audio.active?0:quietFor+dt;
   const target=welcome?mix(audio.rest,1,active):1-smooth(0,audio.silence,quietFor);
   gate+=(target-gate)*(1-exp(-dt/(target>gate?audio.recover:audio.release)));
   propagate(started?time+delayOrigin:(a.analysisTime??a.time),quiet?null:analysis);
  }
  const returning=clamp(1-(loop-time)/timeline.returnSpan);
  const opacity=max(1-smooth(...timeline.glass,time),smooth(.77,.99,returning));
  const wings=smooth(...timeline.wing,time);
  hasFaces=hasWeft=hasWarp=false;
  columnCount=0;
  if(!repaint||rebuild)capture(time,analysis,a,rebuild);
  previous=time;
  const speed=(media?.visualSpeed??1)*openingRate;
  // Fill the narrower portrait field without cropping either edge. The
  // fallback below must project the exact same plate after a rotation.
  const portrait=touch.matches&&p.width<p.height;
  meterParams.tubeZoom=portrait?0:8;
  instrument(p,speed===1?a:{...a,dt:dt*speed,analysisDt:dt*speed},time,opacity,returning,welcome);
  // Observatory uses a fixed front lens seven units above
  // the plate. Retain its registration even after the glass disappears.
  const screen=meter.renderer;
  if(screen&&opacity){
   const [left,top]=screen.project(-525,-109,7),[right,bottom]=screen.project(525,194,7);
   displayWidth=right-left;displayHeight=bottom-top;displayBase=bottom;
  }else if(!screen||screen.canvas.width!==Math.round(p.width*(a.shaderScale??1))||
   screen.canvas.height!==Math.round(p.height*(a.shaderScale??1))){
   // Canvas fallback, a seek past the glass or a resize during the stack.
   const lens=(portrait?1:.85)*min(p.width/(1156*1.09),p.height/(474*1.09));
   displayWidth=1050*lens/p.width;displayHeight=303*lens/p.height;displayBase=.5+194*lens/p.height;
  }
  if(wings<1&&filled&&(!gl||opacity<1)){
   unfold(time,quiet);
   if(time<seam)stack(time);
  }
  if(wings>0&&time<airborne){
   const fold=1-smooth(unweave-.28,unweave+.4,time);
   silk(quiet?silkShape.stillTime:wingClock+(started?time:0),quiet,a,wings,fold);
  }
  if(time>=unweave)scatter(time,quiet,returning);
  const warmth=smooth(unweave,airborne,time)*(1-returning);
  if(!gl)fallback(p);
  else if(!gl.isContextLost())gpu.render(p,a,warmth,wings*(1-smooth(unweave,airborne,time)),started?time:wingClock,quiet,opacity);
 }
 return {draw,mesh,recorded,cols,rows,config,needsPausedRedraw,get time(){return previous},dispose(){
  meter.dispose?.();gpu?.dispose();canvas.remove();gl?.getExtension('WEBGL_lose_context')?.loseContext();
 }};
}
