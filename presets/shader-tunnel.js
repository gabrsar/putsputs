// @putsputs-direct-webgl
// @putsputs-blendable
// Spectrum corridor: each panel preserves the audio that formed it.
const PATH_STEP=4,PATH_POINTS=20,EVENT_SPACING=144,FIRST_FORK=88;
const RADIUS=1.30,HEIGHT=.79,MAX_PORTALS=3,SECTION_COUNT=PATH_POINTS-1;
const SCAN_RANGE=1000,SCAN_DURATION=2.25,BRANCH_DRIFT=.15;
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec3 iResolution;
uniform float iAdvance;
uniform vec2 iLighting; // headlamp and attack
uniform vec4 iCamera; // travel, camera offset, depth of first path point
uniform vec2 iAim;
uniform vec4 iOpenings[${SECTION_COUNT*MAX_PORTALS}]; // center xy and interior half extents
uniform vec4 iOpeningEnds[${SECTION_COUNT*MAX_PORTALS}];
uniform ivec2 iSections[${SECTION_COUNT}]; // opening count and bulkhead flag
uniform vec2 iLining[${SECTION_COUNT}];
uniform float iStyleSeed;
uniform vec3 iLive;
uniform float iBoost;
uniform vec4 iChase; // elapsed time, wave phase, speed, heat pressure
uniform vec4 iFeatures[64];
out vec4 outputColor;
const float PATH_STEP=${PATH_STEP.toFixed(1)};
float styleNoise(float x){
 float i=floor(x),t=smoothstep(0.,1.,fract(x));
 float a=fract(sin(i*73.19+iStyleSeed)*4375.15);
 float b=fract(sin((i+1.)*73.19+iStyleSeed)*4375.15);
 return mix(a,b,t);
}
float stripeMask(float d,float width,float aa){
 return 1.-smoothstep(width,width+aa+.001,abs(d));
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 ray=(2.*pixel-iResolution.xy)/iResolution.y-vec2(.06,-.10);
 vec2 direction=ray/1.53+iAim;
 vec2 origin=iCamera.yz;
 float z=150.;
 vec2 hit=vec2(0.);
 bool sideWall=false,bulkhead=false;
 float u=.5,thickness=.18,portalEdge=0.;
 for(int section=0;section<${SECTION_COUNT};section++){
  float base=iCamera.w+float(section)*PATH_STEP;
  float start=max(.035,base),end=base+PATH_STEP;
  ivec2 layoutInfo=iSections[section];
  bool entering=layoutInfo.y==1&&start==base;
  bool through=false;
  float frameDistance=1e5;
  float candidate=1e5;
  vec2 localHit=vec2(0.),hitExtents=vec2(1.);
  bool vertical=false;
  for(int opening=0;opening<${MAX_PORTALS};opening++){
   if(opening>=layoutInfo.x)break;
   int index=section*${MAX_PORTALS}+opening;
   vec4 shape=iOpenings[index],nextShape=iOpeningEnds[index];
   vec4 slope=(nextShape-shape)/PATH_STEP;
   vec2 localOrigin=origin-shape.xy+slope.xy*base;
   vec2 localRay=direction-slope.xy;
   vec2 atStart=localOrigin+start*localRay;
   vec2 fromOpening=abs(atStart)-(shape.zw+(start-base)*slope.zw);
   if(entering)frameDistance=min(frameDistance,length(max(fromOpening,vec2(0.))));
   if(any(greaterThan(fromOpening,vec2(.002))))continue;
   through=true;
   for(int face=0;face<4;face++){
    int axis=face/2;
    float side=face%2==0?-1.:1.;
    float rate=side*slope.zw[axis];
    float crossing=localRay[axis]-rate;
    if(crossing*side<=.00001)continue;
    float t=(side*shape.zw[axis]-rate*base-localOrigin[axis])/crossing;
    vec2 atHit=localOrigin+t*localRay;
    vec2 extents=shape.zw+(t-base)*slope.zw;
    if(t>=start&&t<=end&&t<candidate&&abs(atHit[1-axis])<=extents[1-axis]+.002){
     candidate=t;vertical=axis==0;localHit=atHit;hitExtents=extents;
    }
   }
   break;
  }
  if(entering&&!through){
   z=start;hit=origin+z*direction-iOpenings[section*${MAX_PORTALS}+layoutInfo.x/2].xy;
   portalEdge=1.-smoothstep(.10,.19,frameDistance);
   bulkhead=true;break;
  }
  if(candidate<=end){
   z=candidate;hit=localHit;sideWall=vertical;
   thickness=mix(iLining[section].x,iLining[section].y,(z-base)/PATH_STEP);
   u=clamp(.5+.5*(vertical?hit.y/hitExtents.y:hit.x/hitExtents.x),0.,1.);
   break;
  }
 }
 // New modules enter at the far end. When the phase wraps, the record
 // shifts one slot in the opposite direction, so its paint stays attached.
 float depth=(z-1.)/2.55+1.+iAdvance;
 float local=fract(depth);
 float world=iCamera.x+z;
 const float entryPanel=9.;
 int index=int(clamp(entryPanel-floor(depth),0.,63.));
 vec4 features=iFeatures[index];
 float aa=min(.15,fwidth(depth)),across=min(.10,fwidth(u));
 float detail=1.-smoothstep(.18,.65,fwidth(depth));
 // A broad beam starts at the lens and weakens with distance. The hotspot
 // follows the route the camera is about to take.
 float cone=exp(-dot(ray*vec2(.61,.71),ray*vec2(.61,.71)));
 float falloff=1./(1.+z*.047+z*z*.0038);
 float visible=(.075+cone*(1.83+iLighting.x*.48))*falloff;
 visible*=1.-smoothstep(54.,72.,z);
 float border=min(u,1.-u);
 float joint=min(local,1.-local);
 // Structural ribs drift in spacing and depth in world coordinates.
 float ribPhase=world*.30+styleNoise(world*.019+8.)*.82+styleNoise(world*.041+21.)*.28;
 float ribWidth=.016+thickness*.15;
 float frame=1.-smoothstep(ribWidth,ribWidth+min(.17,fwidth(ribPhase))+.002,abs(fract(ribPhase)-.5));
 float edgeWidth=.013+thickness*.070;
 float edge=1.-smoothstep(edgeWidth,edgeWidth+across+.002,border);
 float top=step(0.,hit.y);
 vec3 steel=mix(vec3(.027,.036,.044),vec3(.095,.112,.125),sideWall?.48:top*.8);
 float panel=smoothstep(.055,.12,border)*smoothstep(.06,.15,joint);
 vec3 wall=mix(steel,steel*.62,panel);
 wall+=vec3(.078,.087,.094)*frame*detail*(1.-edge*.85);
 wall*=1.-edge*.82;
 // Wall treatments occupy fixed world sections so their seams travel with the tube.
 float material=mod(floor((world+4.)/13.),4.);
 float weave=1.-smoothstep(.10,.23,abs(fract(world*.73)*2.-1.));
 float grooves=1.-smoothstep(.10,.24,abs(fract(u*21.)*2.-1.));
 float ceramic=max(stripeMask(fract(u*7.)-.5,.025,.041),stripeMask(fract(world*.41)-.5,.021,.045));
 vec2 cells=vec2(u*15.,world*3.3);
 cells.x+=.5*mod(floor(cells.y),2.);
 float perforations=1.-smoothstep(.10,.24,length(fract(cells)-.5));
 float grain=.5+.5*sin(world*18.+sin(u*80.)*2.4);
 if(material<.5)wall*=.88+.30*weave*detail;
 else if(material<1.5)wall=mix(wall,wall*.62,grooves*.80*detail)+vec3(.028,.038,.046)*(1.-grooves);
 else if(material<2.5)wall=mix(wall+vec3(.045,.030,.017),wall*.48,ceramic*detail);
 else wall=mix(wall+vec3(.014,.020,.022),wall*.42,perforations*detail)+grain*.012*detail;

 // Three frequency bands per side. Each meter fills along its module's depth.
 float column=u*3.;
 float channel=floor(column);
 float level=channel<1.?features.x:channel<2.?features.y:features.z;
 vec3 ink=vec3(1.,.49+channel*.12,.15+channel*.17);
 float width=1.-smoothstep(.30,.30+across*3.+.003,abs(fract(column)-.5));
 float meter=(local-.19)/.61;
 float recess=smoothstep(-.01,.01,meter)*(1.-smoothstep(.98,1.,meter))*width;
 float ticks=1.-smoothstep(.76,.89,fract(meter*7.));
 ticks=mix(ticks,.8,smoothstep(.018,.08,aa));
 float fill=1.-smoothstep(level*.82+.09,level*.82+.09+aa/.61+.012,meter);
 float power=(.08+level*.47+features.w*.16)*(.20+iLighting.x*.80);
 wall=mix(wall,steel*.24,recess*detail*(sideWall?.95:.32));
 wall+=ink*recess*ticks*fill*power*detail*(sideWall?.66:.025);

 // Continuous painted guide bands. The stored meter carries the local
 // musical history while a live pulse and tint travel along the markings.
 vec3 emitted=vec3(0.);
 float lightFade=exp(-z*.046);
 if(sideWall){
  float verticalAA=min(.045,fwidth(hit.y));
  for(int lane=0;lane<3;lane++){
   float height=-.05+float(lane)*.19;
   float laneDistance=hit.y-height;
   float guide=stripeMask(laneDistance,lane==1?.047:.033,verticalAA);
   float trim=stripeMask(abs(laneDistance)-.056,.006,verticalAA);
   float live=iLive[lane],recorded=features[lane];
   // Bright packets advance along the guides with dark gaps between them.
   float runner=fract(world*.24-iChase.y+float(lane)*.29);
   float pulse=smoothstep(.05,.22,runner)*(1.-smoothstep(.27,.42,runner));
   pulse*=1.-smoothstep(.08,.34,fwidth(world*.24));
   vec3 base=lane==0?vec3(.98,.28,.045):lane==1?vec3(.035,.90,.66):vec3(.43,.29,1.);
   vec3 shifted=lane==0?vec3(1.,.10,.39):lane==1?vec3(.06,.49,1.):vec3(.87,.16,1.);
   vec3 tint=mix(base,shifted,smoothstep(.10,.82,live));
   wall=mix(wall,tint*.13,guide*.81);
   emitted+=tint*(guide+trim*.34)*lightFade*pulse*(.085+recorded*.24+live*.77+iLighting.y*.38);
  }
 }
 if(!sideWall&&top>.5&&!bulkhead){
  // Individual retroreflectors set into the ceiling, with dark space between.
  float repeat=(world-.65)/2.8;
  vec2 lens=vec2(hit.x/.064,(fract(repeat)-.5)*2.8/.17);
  float lensDistance=length(lens);
  float lensAA=clamp(fwidth(lensDistance),.04,.56);
  float socket=1.-smoothstep(1.10,1.10+lensAA,lensDistance);
  float reflector=1.-smoothstep(.74,.74+lensAA,lensDistance);
  float bead=1.-smoothstep(.15,.56+lensAA,length(lens-vec2(-.15,.12)));
  float pulse=pow(.5+.5*cos(floor(repeat)*1.44-iChase.y*6.28318),3.);
  vec3 signal=mix(vec3(.54,.89,1.),vec3(1.,.54,.17),iChase.w*.83);
  wall=mix(wall,vec3(.047,.059,.067),socket);
  emitted+=signal*(reflector*.62+bead*.33)*lightFade*(.19+pulse*(.55+iLighting.x*.68+iLighting.y*.41));
  // Fixed rotating beacons. Each fixture has its own speed, phase and tint.
  float beaconPitch=11.2;
  float beaconId=floor(world/beaconPitch);
  float beaconVariation=styleNoise(beaconId*.41+34.);
  vec2 beaconPosition=vec2(hit.x,(fract(world/beaconPitch)-.5)*beaconPitch);
  float beaconSize=mix(.105,.21,beaconVariation);
  float housing=1.-smoothstep(beaconSize,beaconSize+.045,length(beaconPosition));
  float rotation=iChase.x*mix(1.8,5.1,beaconVariation)+beaconId*1.91;
  vec2 beamDirection=vec2(cos(rotation),sin(rotation));
  float sweep=pow(max(0.,dot(normalize(beaconPosition+vec2(.0001)),beamDirection)),9.);
  vec3 amber=mix(vec3(1.,.17,.025),vec3(1.,.65,.11),beaconVariation);
  float reflected=sweep*exp(-dot(beaconPosition,beaconPosition)*2.2);
  wall=mix(wall,vec3(.08,.046,.025),housing);
  emitted+=amber*(housing*(.38+.55*sweep)+reflected*.32)*lightFade;
 }
 if(bulkhead){
  float band=1.-smoothstep(.12,.18,abs(hit.y+.28));
  float stripes=step(.5,fract((hit.x+hit.y)*2.2));
  vec3 concrete=mix(vec3(.095,.117,.122),vec3(.18,.21,.22),styleNoise(hit.x*1.5+4.));
  wall=mix(concrete,mix(vec3(.028,.027,.019),vec3(.95,.51,.07),stripes),band);
  wall=mix(wall,vec3(.13,.30,.27),portalEdge);
  emitted=(vec3(.83,.31,.045)*band*stripes*.32+vec3(.12,.91,.57)*portalEdge*.20)*exp(-z*.036);
 }
 // The fire stays astern. Its turbulent orange light reaches nearby surfaces
 // and the edges of the cockpit as the distance to the heat front shrinks.
 float heatWave=.53+.27*sin(world*1.8-iChase.x*7.+sin(ray.x*5.9-iChase.x*3.))
                    +.20*sin(world*.52-iChase.x*3.+ray.y*7.);
 float hot=iChase.w*max(0.,heatWave);
 emitted+=vec3(1.,.20,.025)*hot*exp(-z*.48)*(.12+.20*smoothstep(.30,1.45,length(ray)));
 // Out-of-focus reflected fire reaches the low corners of the glass, plus a
 // pair of original instrument housings at the edge of the forward view.
 vec2 glass=(2.*pixel-iResolution.xy)/iResolution.y;
 glass.x*=iResolution.y/iResolution.x;
 float corner=smoothstep(.55,1.05,abs(glass.x))*smoothstep(.34,1.,-glass.y);
 float closeFire=smoothstep(.68,.94,iChase.w);
 float flameEdge=.78+.08*sin(glass.y*18.+iChase.x*13.)+.07*sin(glass.y*32.-iChase.x*19.);
 float flame=smoothstep(flameEdge,1.,abs(glass.x))*(.35+.65*max(0.,-glass.y));
 emitted+=vec3(.80,.115,.016)*corner*hot*.28;
 emitted+=vec3(1.,.21,.028)*closeFire*flame*(.48+.56*heatWave);
 float cowl=-.97+.19*smoothstep(.46,1.,abs(glass.x));
 float mask=1.-smoothstep(cowl,cowl+.014,glass.y);
 float dash=(1.-smoothstep(.01,.030+.003*sin(iChase.x*.46),abs(glass.y-cowl+.03)))*smoothstep(.47,.84,abs(glass.x));
 vec3 cockpit=vec3(.009,.015,.022)+vec3(.05,.46,.47)*dash*(.28+iChase.z*.55);
 color=vec4(1.-exp(-mix(wall*visible+emitted,cockpit,mask)*1.65),1.);
}
void main(){
 vec2 pixel=gl_FragCoord.xy;
 mainImage(outputColor,pixel);
 if(iBoost>.02&&iQuality>=2){
  vec2 streak=(pixel-iResolution.xy*vec2(.53,.45))*iBoost*.035;
  vec4 innerSample,outerSample;
  mainImage(innerSample,pixel-streak);
  mainImage(outerSample,pixel+streak*1.6);
  outputColor=outputColor*.48+innerSample*.32+outerSample*.20;
 }
}
`;
if(!s.surface){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw new Error('WebGL 2 indisponível.');
 const program=gl.createProgram();
 const compile=(target,kind,code)=>{
  const shader=gl.createShader(kind);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(error);}
  gl.attachShader(target,shader);gl.deleteShader(shader);
 };
 const scanProgram=gl.createProgram(),scanBuffer=gl.createBuffer(),scanVAO=gl.createVertexArray();
 try{
  compile(program,gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));gl_Position=vec4(corner*2.-1.,0.,1.);}`);
  compile(program,gl.FRAGMENT_SHADER,fragment);
  compile(scanProgram,gl.VERTEX_SHADER,`#version 300 es
precision highp float;
layout(location=0) in vec4 point;
uniform vec4 view;
out vec2 line;
void main(){
 float depth=point.z/sqrt(1.+point.z*.040);
 vec2 xy=1.53*(point.xy-view.xy*depth)+vec2(.06,-.10)*depth;
 gl_Position=vec4(xy.x/view.z,xy.y,0.,depth);
 line=point.zw;
}`);
  compile(scanProgram,gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
in vec2 line;
uniform float pulse;
out vec4 color;
void main(){
 float age=clamp(pulse,0.,1.);
 float front=mix(2.,${SCAN_RANGE.toFixed(1)},smoothstep(0.,.23,age));
 float swept=mix(1.-smoothstep(front-24.,front+9.,line.x),1.,smoothstep(.19,.25,age));
 float crest=exp(-abs(front-line.x)*.044);
 float strength=swept*(.46+.54*crest)*smoothstep(0.,.05,age)*(1.-smoothstep(.76,1.,age));
 vec3 tint=line.y<-.5?vec3(.22,.76,1.):line.y>.5?vec3(.51,1.,.68):vec3(.48,.93,1.);
 color=vec4(tint,strength*(.29+.71*exp(-line.x*.014)));
}`);
  for(const target of [program,scanProgram]){
   gl.linkProgram(target);
   if(!gl.getProgramParameter(target,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(target));
  }
 }catch(error){
  gl.deleteProgram(program);gl.deleteProgram(scanProgram);gl.deleteBuffer(scanBuffer);gl.deleteVertexArray(scanVAO);
  gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;
 }
 gl.bindVertexArray(scanVAO);
 gl.bindBuffer(gl.ARRAY_BUFFER,scanBuffer);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
 gl.bindVertexArray(null);
 const uniform=name=>gl.getUniformLocation(program,name);
 const surface=s.surface={canvas,gl,program,resolution:uniform('iResolution'),advance:uniform('iAdvance'),lighting:uniform('iLighting'),camera:uniform('iCamera'),aim:uniform('iAim'),openings:uniform('iOpenings[0]'),openingEnds:uniform('iOpeningEnds[0]'),sections:uniform('iSections[0]'),lining:uniform('iLining[0]'),styleSeed:uniform('iStyleSeed'),live:uniform('iLive'),chase:uniform('iChase'),boost:uniform('iBoost'),features:uniform('iFeatures[0]'),scanView:gl.getUniformLocation(scanProgram,'view'),scanPulse:gl.getUniformLocation(scanProgram,'pulse'),scanCount:0};
 surface.renderScene=()=>{
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(!surface.scanCount)return;
  gl.useProgram(scanProgram);
  gl.uniform4fv(surface.scanView,surface.scanCamera);gl.uniform1f(surface.scanPulse,surface.scanAge);
  gl.bindVertexArray(scanVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER,scanBuffer);gl.bufferData(gl.ARRAY_BUFFER,surface.scanLines,gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.LINES,0,surface.scanCount);
  gl.disable(gl.BLEND);gl.bindVertexArray(null);
 };
 s.dispose=()=>{
  canvas.remove();gl.deleteProgram(program);gl.deleteProgram(scanProgram);
  gl.deleteBuffer(scanBuffer);gl.deleteVertexArray(scanVAO);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
}
const audio=window.avsShaderAudio(a,s),dt=Math.max(0,Math.min(.1,a.dt??1/60));
const STEP=.22,COUNT=64;
const signal=[...audio.body,Math.max(...audio.attack),audio.center];
if(!s.tunnel)s.tunnel={clock:0,next:STEP,serial:0,records:[],previous:signal.slice(),seed:Number(a.seed)||1337,geometry:new Float32Array(COUNT*4),material:new Float32Array(COUNT*4),features:new Float32Array(COUNT*4),openings:new Float32Array(SECTION_COUNT*MAX_PORTALS*4),openingEnds:new Float32Array(SECTION_COUNT*MAX_PORTALS*4),sections:new Int32Array(SECTION_COUNT*2),lining:new Float32Array(SECTION_COUNT*2),forks:[],choice:null,scanIndex:-1,straightScanIndex:-1,scanClock:0,scanAt:-Infinity};
const tunnel=s.tunnel;
const musicDt=Math.min(.1,Math.max(0,a.analysisDt??dt));
const energy=Math.max(0,Math.min(1,a.music?.energy??a.rhythm?.energy??0));
const bassAttack=audio.attack[0];
const intensity=Math.min(1,energy*.78+bassAttack*.42);
tunnel.light??=0;
tunnel.light+=(intensity-tunnel.light)*(1-Math.exp(-musicDt*(intensity>tunnel.light?20:5)));
const fract=x=>x-Math.floor(x);
const snapshot=(born,serial,values)=>{
 const [low,mid,high,attack,center]=values;
 const seed=fract(Math.sin(serial*127.13+tunnel.seed*.731)*43758.5453);
 const hue=center*2.6+low*.45+seed*.85;
 const rgb=[.4,2.5,4.5].map(offset=>.34+.28*Math.cos(offset+hue));
 return Object.freeze({born,serial,
  geometry:Object.freeze([Math.sin(born*.17)*.16+(low-mid)*.13,Math.cos(born*.13)*.12+(high-low)*.10,(mid-low)*.07+Math.sin(born*.11)*.025,serial]),
  material:Object.freeze([...rgb,.25+seed*.6]),features:Object.freeze([low,mid,high,attack])});
};
if(!tunnel.records.length)for(let i=0;i<COUNT;i++)tunnel.records.push(snapshot(-i*STEP,-i,signal));
// Integrate distance with tempo rather than multiplying the playback clock.
const rhythm=a.rhythm;
const clamp=value=>Math.max(0,Math.min(1,value));
const confidence=clamp(((rhythm?.confidence??0)-.24)/.55);
const tempo=clamp(((rhythm?.bpm??0)-65)/110);
const drive=confidence*tempo+(1-confidence)*energy*.48;
const speedTarget=.68+drive*1.02+energy*.30+bassAttack*.19;
tunnel.speed??=.82;tunnel.elapsed??=0;tunnel.wave??=0;tunnel.fireGap??=4.8;
tunnel.speed+=(speedTarget-tunnel.speed)*(1-Math.exp(-dt*(speedTarget>tunnel.speed?2.1:1.1)));
tunnel.elapsed+=dt;
tunnel.wave+=dt*(.64+tempo*confidence*1.18+energy*.34);
// A musical surge gives the fire a temporary advantage. Once close
// enough, the ship burns through one boost and opens the gap again.
const tempoSurge=confidence*clamp((rhythm?.tempoTrend??0)/.46);
const energySurge=clamp(Math.max(rhythm?.energyTrend??0,a.music?.trend??0))*energy;
const surge=Math.max(tempoSurge,energySurge);
tunnel.chaseState??={phase:'cruise',age:0,cooldown:0,armed:true};
const pursuit=tunnel.chaseState;
pursuit.cooldown=Math.max(0,pursuit.cooldown-musicDt);
if(surge<.32)pursuit.armed=true;
if(pursuit.phase==='cruise'&&pursuit.armed&&pursuit.cooldown===0&&surge>.63){
 pursuit.phase='pursuit';pursuit.age=0;pursuit.armed=false;
}
pursuit.age+=musicDt;
let boostPower=0;
if(pursuit.phase==='pursuit'){
 const closingRate=(1-Math.exp(-pursuit.age*2.8))*3.6;
 tunnel.fireGap=Math.max(1.15,tunnel.fireGap-musicDt*closingRate);
 if(tunnel.fireGap<=1.4){pursuit.phase='boost';pursuit.age=0;}
}
if(pursuit.phase==='boost'){
 boostPower=clamp(pursuit.age/.12)*clamp((1.28-pursuit.age)/.48);
 tunnel.fireGap=Math.min(9,tunnel.fireGap+musicDt*boostPower*7.2);
 if(pursuit.age>=1.28){pursuit.phase='cruise';pursuit.cooldown=9;}
}else if(pursuit.phase==='cruise'){
 tunnel.fireGap+=(5.8-tunnel.fireGap)*(1-Math.exp(-musicDt*.34));
}
const speedWithBoost=tunnel.speed+1.55*boostPower;
const heat=clamp((8.4-tunnel.fireGap)/7.15)*(.92+bassAttack*.08);
const previousClock=tunnel.clock;
const travelStep=dt*speedWithBoost;
tunnel.clock+=travelStep;
while(tunnel.clock+1e-8>=tunnel.next){
 const mix=travelStep?clamp((tunnel.next-previousClock)/travelStep):1;
 const values=signal.map((value,i)=>tunnel.previous[i]+(value-tunnel.previous[i])*mix);
 tunnel.records.unshift(snapshot(tunnel.next,++tunnel.serial,values));
 tunnel.records.length=COUNT;tunnel.next+=STEP;
}
tunnel.previous=signal.slice();
for(let i=0;i<COUNT;i++){
 tunnel.features.set(tunnel.records[i].features,i*4);
}
const {canvas,gl,program,resolution,advance,lighting,camera,aim,openings,openingEnds,sections,lining,styleSeed,live,chase,boost,features}=s.surface;
const scale=a.shaderScale??1;
const effectProgram=s.surface.program;
gl.useProgram(effectProgram);
s.effectQuality??=gl.getUniformLocation(effectProgram,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.viewport(0,0,width,height);gl.useProgram(program);gl.uniform3f(resolution,width,height,1);
gl.uniform1f(advance,(tunnel.clock-(tunnel.next-STEP))/STEP);
// One world unit is one metre. Commit a choice before the camera enters
// the widening, so changing direction cannot move geometry already under it.
const distance=tunnel.clock*2.55/STEP;
const first=Math.floor(distance/PATH_STEP)*PATH_STEP;
const forkAt=index=>FIRST_FORK+index*EVENT_SPACING;
const forkStart=index=>forkAt(index)-36;
// Spatial gradient noise. The seed and metre coordinate keep geometry
// fixed as the ship moves and let the preview sample the same corridor.
const gradient=(cell,channel)=>{
 let bits=Math.imul(cell,0x45d9f3b)^Math.imul(channel,0x27d4eb2d)^tunnel.seed;
 bits=Math.imul(bits^(bits>>>16),0x45d9f3b);
 return ((bits^(bits>>>16))>>>0)/2147483648-1;
};
const noise=(x,channel)=>{
 const cell=Math.floor(x),t=x-cell;
 const fade=t*t*t*(t*(t*6-15)+10);
 const start=gradient(cell,channel)*t,end=gradient(cell+1,channel)*(t-1);
 return (start+(end-start)*fade)*2;
};
const layered=(x,channel)=>noise(x,channel)*.66+noise(x*2.03+17,channel)*.25+noise(x*4.11+29,channel)*.09;
const junctions=new Map();
const junctionAt=index=>{
 if(junctions.has(index))return junctions.get(index);
 const pattern=gradient(index,24);
 // Two or three portals, across the room or stacked. Each is offset
 // independently so the same floor plan doesn't repeat at every fork.
 const axis=gradient(index,27)>.18?1:0;
 const sides=pattern>-.22?[-1,0,1]:[-1,1];
 const spacing=(sides.length===3?4.95:3.75)+.58*layered(index*.57,21);
 const stagger=index%3===1?0:Math.sign(gradient(index,31))*(1.30+.42*layered(index*.67,32));
 const routes=new Map(sides.map(side=>{
  const channel=side+36;
  const offset=[0,0];
  offset[axis]=side*spacing+.40*gradient(index,channel);
  offset[1-axis]=side*stagger+.82*gradient(index,channel+7);
  return [side,{offset,bend:1.32*gradient(index,channel+29),scale:[.85+.11*gradient(index,channel+16),.93+.12*gradient(index,channel+23)]}];
 }));
 const minimumSpacing=Math.min(...sides.slice(1).map((side,i)=>routes.get(side).offset[axis]-routes.get(sides[i]).offset[axis]));
 const result={axis,sides,routes,siblingLimit:(minimumSpacing-.65)*.5,split:forkAt(index)-8+PATH_STEP*Math.round(gradient(index,29)),
  finish:forkAt(index)+24+PATH_STEP*Math.round(layered(index*.61,22)*5)};
 junctions.set(index,result);
 return result;
};
const moveOrigin=(origin,index,side)=>origin.map((value,axis)=>value+junctionAt(index).routes.get(side).offset[axis]);
const defaultSide=index=>{
 const {sides}=junctionAt(index);
 return sides[Math.min(sides.length-1,Math.floor((gradient(index,30)+1)*.5*sides.length))];
};
const nextFork=tunnel.forks.length;
const nextJunction=junctionAt(nextFork);
const keys=nextJunction.axis===0?['arrowleft','arrowright']:['arrowdown','arrowup'];
if(a.keyboard?.pressed(keys[0]))tunnel.choice=-1;
if(a.keyboard?.pressed(keys[1]))tunnel.choice=1;
if(nextJunction.routes.has(0)&&a.keyboard?.pressed('enter'))tunnel.choice=0;
tunnel.scanClock+=musicDt;
const straightAfter=nextFork-1;
if(tunnel.scanClock-tunnel.scanAt>=SCAN_DURATION){
 if(distance>=forkAt(nextFork)-76&&tunnel.scanIndex!==nextFork){
  tunnel.scanIndex=nextFork;
  tunnel.scanAt=tunnel.scanClock;
 }else if(straightAfter>=0&&straightAfter%3===0&&tunnel.straightScanIndex!==straightAfter
    &&distance>=forkAt(straightAfter)+32&&distance<forkAt(nextFork)-76){
  tunnel.straightScanIndex=straightAfter;
  tunnel.scanAt=tunnel.scanClock;
 }
}
const previous=tunnel.forks[nextFork-1];
const pendingOrigin=previous?moveOrigin(previous.origin,nextFork-1,previous.side):[0,0];
if(distance>=forkStart(nextFork)){
 tunnel.forks.push({side:tunnel.choice??defaultSide(nextFork),origin:pendingOrigin});
 tunnel.choice=null;
}
const centerlines=new Map();
const curve=z=>{
 if(!centerlines.has(z))centerlines.set(z,[
  (1.35+.72*layered(z/156,31))*layered(z/25,32)+.54*layered(z/46,33),
  (.60+.30*layered(z/165,35))*layered(z/34,36)+.24*layered(z/62,37)
 ]);
 return centerlines.get(z);
};
const smooth=value=>{const x=clamp(value);return x*x*(3-2*x);};
const forkNumber=z=>Math.floor((z-forkStart(0))/EVENT_SPACING);
const known=tunnel.forks.length;
const last=tunnel.forks[known-1];
const nextOrigin=last?moveOrigin(last.origin,known-1,last.side):[0,0];
const plannedSide=index=>index===known&&tunnel.choice!==null?tunnel.choice:defaultSide(index);
const forkRoute=index=>{
 if(index<known)return tunnel.forks[index];
 let origin=nextOrigin;
 for(let i=known;i<index;i++)origin=moveOrigin(origin,i,plannedSide(i));
 return {side:plannedSide(index),origin};
};
const dimensions=new Map();
const dimensionsAt=z=>{
 if(dimensions.has(z))return dimensions.get(z);
 const hallIndex=Math.floor((z+12)/EVENT_SPACING);
 const hallStart=hallIndex*EVENT_SPACING-12;
 const hallCenter=hallStart+54+14*layered(hallIndex*.72,11);
 const hallLength=Math.min(36+20*layered(hallIndex*.59,12),hallCenter-hallStart, hallStart+EVENT_SPACING-hallCenter);
 const hall=1-smooth(Math.abs(z-hallCenter)/hallLength);
 const thickness=.20+.13*layered(z/57,13)+hall*.035;
 const extents=[
  RADIUS+.39*layered(z/55,14)+hall*(.75+.41*layered(z/72,15))-(thickness-.20),
  HEIGHT+.23*layered(z/68,16)+hall*(.49+.26*layered(z/79,17))-(thickness-.20)
 ];
 const result={extents,thickness};
 dimensions.set(z,result);
 return result;
};
const routePosition=(z,index,origin,side,chosen)=>{
 const junction=junctionAt(index),route=junction.routes.get(side);
 const position=curve(z).map((value,axis)=>value+origin[axis]+route.offset[axis]);
 // Siblings keep their ordering even if the outermost portal is chosen.
 position[junction.axis]+=Math.sign(side-chosen)*Math.max(0,z-junction.finish)*BRANCH_DRIFT;
 const arc=Math.sin(Math.PI*clamp((z-junction.split)/(junction.finish-junction.split)));
 position[1-junction.axis]+=route.bend*arc*arc;
 return position;
};
const portalAt=(z,index,origin,side,chosen)=>{
 const junction=junctionAt(index),{scale}=junction.routes.get(side);
 const taper=1-smooth((z-junction.split)/(junction.finish-junction.split));
 const extents=dimensionsAt(z).extents.map((half,axis)=>half*(1+(scale[axis]-1)*taper));
 // Sibling tubes can run in parallel. Keep clearance between their
 // walls when a wide hall profile passes through both of them.
 if(side!==chosen)extents[junction.axis]=Math.min(extents[junction.axis],junction.siblingLimit);
 return {position:routePosition(z,index,origin,side,chosen),extents};
};
const hallAt=(z,index,origin)=>{
 const entryCenter=curve(z).map((value,axis)=>value+origin[axis]);
 const junction=junctionAt(index);
 const widen=smooth((z-forkStart(index))/(junction.split-forkStart(index)));
 const extents=dimensionsAt(z).extents.slice();
 const position=entryCenter.slice();
 const portals=junction.sides.map(side=>portalAt(z,index,origin,side,side));
 for(let axis=0;axis<2;axis++){
  let min=-extents[axis],max=extents[axis];
  for(const portal of portals){
   const offset=portal.position[axis]-entryCenter[axis],half=portal.extents[axis];
   min=Math.min(min,offset-half-.16);max=Math.max(max,offset+half+.16);
  }
  position[axis]+=widen*(min+max)*.5;
  extents[axis]+=widen*((max-min)*.5-extents[axis]);
 }
 return {position,extents};
};
const sectionsAt=(z,index,incoming)=>{
 const {extents}=dimensionsAt(z);
 if(index<0)return [{position:curve(z),extents}];
 const {side,origin}=forkRoute(index),junction=junctionAt(index);
 if(z<junction.split||(incoming&&z===junction.split))return [hallAt(z,index,origin)];
 return junction.sides.map(portal=>portalAt(z,index,origin,portal,side));
};
for(let i=0;i<SECTION_COUNT;i++){
 const z=first+i*PATH_STEP,index=forkNumber(z);
 const start=sectionsAt(z,index,false),end=sectionsAt(z+PATH_STEP,index,true);
 tunnel.sections.set([start.length,Number(index>=0&&z===junctionAt(index).split)],i*2);
 for(let opening=0;opening<start.length;opening++){
  const slot=(i*MAX_PORTALS+opening)*4;
  tunnel.openings.set([...start[opening].position,...start[opening].extents],slot);
  tunnel.openingEnds.set([...end[opening].position,...end[opening].extents],slot);
 }
 tunnel.lining.set([dimensionsAt(z).thickness,dimensionsAt(z+PATH_STEP).thickness],i*2);
}
const routeCenterAt=z=>{
 const index=forkNumber(z);
 if(index<0)return curve(z);
 const {side,origin}=forkRoute(index),junction=junctionAt(index);
 if(z>=junction.split)return routePosition(z,index,origin,side,side);
 const approach=smooth((z-forkStart(index))/(junction.split-forkStart(index)));
 return curve(z).map((value,axis)=>value+origin[axis]+junction.routes.get(side).offset[axis]*approach);
};
const cameraAt=z=>{
 const before=Math.floor(z/PATH_STEP)*PATH_STEP,t=(z-before)/PATH_STEP;
 const left=routeCenterAt(before),right=routeCenterAt(before+PATH_STEP);
 const position=left.map((value,axis)=>value+(right[axis]-value)*t);
 const index=forkNumber(z);
 if(index>=0&&(index%5===0||index%5===2)){
  const {side}=forkRoute(index),{axis,split}=junctionAt(index);
  const relative=z-split;
  const cut=smooth((relative+16)/10)*(1-smooth((relative+4)/9));
  position[axis]-=side*dimensionsAt(z).extents[axis]*.48*cut;
 }
 return position;
};
const center=cameraAt(distance),look=cameraAt(distance+9);
const shakeTime=pursuit.age;
const aimX=(look[0]-center[0])*.083+boostPower*(.010*Math.sin(shakeTime*57)+.005*Math.sin(shakeTime*91));
const aimY=(look[1]-center[1])*.088+boostPower*(.009*Math.sin(shakeTime*73)+.004*Math.sin(shakeTime*109));
gl.uniform2f(lighting,tunnel.light,bassAttack);
gl.uniform4f(camera,distance,...center,first-distance);
gl.uniform2f(aim,aimX,aimY);
gl.uniform4fv(openings,tunnel.openings);
gl.uniform4fv(openingEnds,tunnel.openingEnds);
gl.uniform2iv(sections,tunnel.sections);
gl.uniform2fv(lining,tunnel.lining);
gl.uniform1f(styleSeed,(tunnel.seed>>>0)%997);
const scanAge=(tunnel.scanClock-tunnel.scanAt)/SCAN_DURATION;
const surface=s.surface;
surface.scanCount=0;
if(scanAge<1){
 const lines=[];
 const ring=(z,position,extents,side)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[
  position[0]+x*extents[0]-center[0],position[1]+y*extents[1]-center[1],z-distance,side
 ]);
 const edge=(a,b)=>lines.push(...a,...b);
 const trace=(start,end,profile)=>{
  let previous;
  for(let z=start;;){
   const vertices=profile(z);
   const showRing=z%(PATH_STEP*2)===0||z===end;
   for(let i=0;i<4;i++){
    if(showRing)edge(vertices[i],vertices[(i+1)%4]);
    if(previous)edge(previous[i],vertices[i]);
   }
   if(z===end)break;
   previous=vertices;
   const step=z-distance<120?PATH_STEP:PATH_STEP*4;
   z=Math.min(end,(Math.floor(z/step)+1)*step);
  }
 };
 const end=distance+SCAN_RANGE;
 const firstVisible=distance+2;
 const branchRing=(z,index,origin,side,chosen)=>{
  const {position,extents}=portalAt(z,index,origin,side,chosen);
  return ring(z,position,extents,side===0?.35:side);
 };
 const firstVisibleFork=Math.max(0,forkNumber(firstVisible));
 const farProjection=SCAN_RANGE/Math.sqrt(1+SCAN_RANGE*.040);
 const reach=[width/height/1.53+Math.abs(aimX)+.10,1/1.53+Math.abs(aimY)+.10]
  .map(value=>value*farProjection+5);
 for(let index=0;index<firstVisibleFork;index++){
  const {origin,side:chosen}=forkRoute(index),junction=junctionAt(index);
  for(const side of junction.sides){
   if(side===chosen)continue;
   const position=routePosition(firstVisible,index,origin,side,chosen);
   if(Math.abs(position[junction.axis]-center[junction.axis])<=reach[junction.axis]){
    trace(firstVisible,end,z=>branchRing(z,index,origin,side,chosen));
   }
  }
 }
 let start=firstVisible;
 for(let index=firstVisibleFork;start<end;index++){
  const junction=junctionAt(index),{split,finish}=junction;
  const {origin,side:chosen}=forkRoute(index);
  const trunkEnd=Math.min(split,end);
  if(start<trunkEnd)trace(start,trunkEnd,z=>{
   if(z<forkStart(index))return ring(z,routeCenterAt(z),dimensionsAt(z).extents,0);
   const {position,extents}=hallAt(z,index,origin);
   return ring(z,position,extents,0);
  });
  if(split>=end)break;
  for(const side of junction.sides){
   const stop=Math.min(end,side===chosen?finish:end);
   const branchStart=Math.max(split,start);
   if(branchStart>=stop)continue;
   trace(branchStart,stop,z=>branchRing(z,index,origin,side,chosen));
   if(branchStart===split){
    const corners=branchRing(split,index,origin,side,chosen);
    for(let i=0;i<4;i++)edge(corners[i],corners[(i+1)%4]);
   }
  }
  start=Math.max(start,finish);
 }
 surface.scanCamera=[aimX,aimY,width/height,0];
 surface.scanLines=new Float32Array(lines);
 surface.scanCount=lines.length/4;
 surface.scanAge=scanAge;
}
gl.uniform3f(live,...audio.body);
gl.uniform4f(chase,tunnel.elapsed,tunnel.wave,clamp(speedWithBoost/2.2),heat);
gl.uniform1f(boost,boostPower);
gl.uniform4fv(features,tunnel.features);
if(a.drawFinishedShader)a.drawFinishedShader(s.surface,width,height,a,'shader-tunnel');else surface.renderScene();
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
