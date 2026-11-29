// @putsputs-direct-webgl
// @putsputs-blendable
// Original áudio-reativo inspirado em https://www.shadertoy.com/view/4sjSW1.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution,iBands,iAttack;
uniform float iTime,iMotion;
uniform vec4 iPhrase,iJourney,iEvents[8],iSpectrum[3];
uniform vec4 iTraffic;
uniform vec4 iCars[40];
out vec4 outputColor;
float hash(vec2 id){return fract(sin(dot(id,vec2(39.34,73.12)))*43758.5453);}
float spectral(float n){int i=int(clamp(n,0.,11.));return iSpectrum[i/4][i%4];}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(0.,max(q.x,max(q.y,q.z)));}
float field(vec3 p){
 vec2 id=floor(p.xz/2.4),q=mod(p.xz,2.4)-1.2;
 float height=.62+hash(id)*2.1;
 float tower=box(vec3(q.x,p.y-height*.5,q.y),vec3(.64,height*.5,.64));
 float base=box(vec3(q.x,p.y+.08,q.y),vec3(.91,.14,.86));
 vec2 crossroad=mod(p.xz+1.2,2.4)-1.2;
 vec2 pole=abs(crossroad)-.30;
 float stem=max(length(pole)-.013,abs(p.y-.24)-.34);
 float head=box(vec3(pole.x,p.y-.52,pole.y),vec3(.043,.10,.043));
 return min(min(p.y+.12,min(tower,base)),min(stem,head));
}
float signalPhase(vec2 intersection){return mod(iTraffic.x+(intersection.x+intersection.y)*.9,12.);}
vec3 signalColor(float phase,bool zAxis){
 float green=zAxis?step(phase,4.8):step(6.,phase)*step(phase,10.8);
 float amber=zAxis?step(4.8,phase)*step(phase,5.7):step(10.8,phase)*step(phase,11.7);
 return green>.5?vec3(.07,.95,.35):amber>.5?vec3(1.,.43,.025):vec3(1.,.035,.018);
}
vec3 traffic(vec2 p){
 vec3 c=vec3(0.);
 for(int i=0;i<40;i++){
  vec4 car=iCars[i];if(abs(car.z)<.5)continue;
  vec2 axis=abs(car.z)<1.5?vec2(0.,sign(car.z)):vec2(sign(car.z),0.);
  vec2 side=vec2(axis.y,-axis.x),q=p-car.xy;
  float along=dot(q,axis),across=dot(q,side);
  float body=(1.-smoothstep(.027,.047,abs(across)))*(1.-smoothstep(.065,.09,abs(along)));
  float trailLength=.09+min(.38,car.w*.15);
  float wake=exp(-pow(across/.024,2.))*smoothstep(-trailLength,-.045,along)*(1.-smoothstep(-.045,.02,along));
  float headlights=exp(-pow((along-.075)/.022,2.))*(exp(-pow((across-.024)/.008,2.))+exp(-pow((across+.024)/.008,2.)));
  bool departing=car.z>.5&&car.z<1.5;
  vec3 tint=departing?vec3(.85,.035,.012):vec3(.48,.70,1.);
  float brake=1.-smoothstep(.01,.24,car.w);
  c+=vec3(.015,.022,.037)*body+tint*(wake*.30+headlights*.85);
  c+=vec3(.65,.025,.008)*brake*body*.22;
 }
 return c;
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 float cameraZ=iTraffic.y;
 vec3 eye=vec3(.04,1.40,cameraZ),ray=normalize(vec3(uv.x,uv.y-.16,1.55));
 vec3 sky=mix(vec3(.10,.043,.082),vec3(.009,.014,.041),smoothstep(-.35,.55,ray.y));
 float moon=length(ray.xy-vec2(-.24,.18));
 sky+=vec3(.40,.19,.12)*(1.-smoothstep(.066,.071,moon))*.55;
 vec3 haze=vec3(0.);float travel=.02;
 for(int i=0;i<90;i++){
  vec3 p=eye+ray*travel;float d=field(p);
  float fog=pow(.5+.5*sin(p.z*.52+p.x*1.1+iJourney.x*.12),7.)*exp(-abs(p.y-.26)*2.8);
  haze+=vec3(.018,.035,.062)*fog*.005*exp(-travel*.07);
  if(d<.006){
   vec2 e=vec2(.010,0.);
   vec3 n=normalize(vec3(field(p+e.xyy)-field(p-e.xyy),field(p+e.yxy)-field(p-e.yxy),field(p+e.yyx)-field(p-e.yyx)));
   float sun=max(0.,dot(n,normalize(vec3(-.61,.79,.22))));
   vec3 stone=mix(vec3(.025,.032,.055),vec3(.16,.12,.17),sun);
   vec2 id=floor(p.xz/2.4),local=mod(p.xz,2.4)-1.2;
   bool facade=abs(n.y)<.2&&p.y>.15&&max(abs(local.x),abs(local.y))<.69;
   if(facade){
    // Separate recessed panes, with permanent dark masonry between every row
    // and column. Musical regions address individual panes, never full bands.
    float horizontal=abs(n.x)>.5?p.z:p.x;
    vec2 windowUV=vec2(horizontal/.19,p.y/.205),pane=floor(windowUV),q=abs(fract(windowUV)-.5);
    float glass=(1.-smoothstep(.28,.37,q.x))*(1.-smoothstep(.27,.35,q.y));
    float lintel=(1.-smoothstep(.36,.44,q.x))*(1.-smoothstep(.35,.43,q.y));
    float seed=hash(pane+id*vec2(17.,29.));
    float region=mod(abs(pane.x+pane.y*3.+id.x*7.+id.y*5.),12.);
    float note=spectral(region),attack=iAttack[int(mod(region,3.))];
    float occupied=step(.23,seed),lit=smoothstep(.30,.80,note+seed*.42);
    float accent=attack*step(.67,hash(pane+37.))*occupied;
    vec3 warm=mix(vec3(.95,.33,.08),vec3(.24,.53,.92),step(.76,seed));
    stone*=1.-lintel*.56;
    stone+=warm*glass*occupied*(.025+lit*.34+accent*.24);
    stone+=vec3(.035,.055,.072)*lintel*(1.-glass);
   }
   vec2 intersection=floor((p.xz+1.2)/2.4),at=p.xz-intersection*2.4;
   vec2 post=abs(at)-.30;
   if(max(abs(post.x),abs(post.y))<.057&&p.y>.41&&p.y<.63){
    bool zAxis=abs(n.z)>abs(n.x);float phase=signalPhase(intersection);
    vec3 tint=signalColor(phase,zAxis);
    float green=zAxis?step(phase,4.8):step(6.,phase)*step(phase,10.8);
    float amber=zAxis?step(4.8,phase)*step(phase,5.7):step(10.8,phase)*step(phase,11.7);
    float y=green>.5?.46:amber>.5?.52:.58;
    float lens=exp(-pow((p.y-y)/.019,2.));
    stone=vec3(.010,.015,.021)+tint*lens*.8;
   }
   if(n.y>.7&&p.y<-.08){
    stone=vec3(.012,.017,.028);
    float roadX=1.-smoothstep(.23,.28,abs(at.x)),roadZ=1.-smoothstep(.23,.28,abs(at.y));
    float road=max(roadX,roadZ);
    float marking=exp(-abs(at.x)*240.)*(1.-step(.7,fract(p.z*1.5)))+exp(-abs(at.y)*240.)*(1.-step(.7,fract(p.x*1.5)));
    stone+=vec3(.12,.10,.045)*marking*.24;
    float zebra=(1.-smoothstep(.11,.21,abs(abs(at.y)-.40)))*roadX*pow(.5+.5*cos(p.x*63.),10.);
    stone+=vec3(.15,.16,.18)*zebra*.20;
    stone+=traffic(p.xz)*road;
    float redGlow=exp(-length(at-vec2(.30,.30))*6.);
    stone+=signalColor(signalPhase(intersection),true)*redGlow*.013;
   }
   sky=mix(sky,stone,exp(-travel*.052));break;
  }
  travel+=clamp(d*.68,.014,.48);if(travel>25.)break;
 }
 color=vec4(1.-exp(-(sky+haze)*1.45),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const time = gl.getUniformLocation(program, 'iTime');
  const bands = gl.getUniformLocation(program, 'iBands');
  const traffic=gl.getUniformLocation(program,'iTraffic');
  const cars=gl.getUniformLocation(program,'iCars[0]');
  s.surface = {canvas, gl, program, resolution, time, bands, traffic, cars};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, bands} = s.surface;
const scale = Math.min(a.drawFinishedShader ? .90 : .60, a.renderScale ?? .65);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const audio=window.avsShaderUniforms(a,s,s.surface);
// Traffic has its own continuous clock. Energy changes speed through inertia;
// red signals and the car ahead constrain distance before positions integrate.
const dt=Math.max(.001,Math.min(.1,a.dt||1/60));
if(!s.city)s.city={clock:0,cameraZ:0,flow:.45,cars:[],data:new Float32Array(160)};
const city=s.city;
if(!city.cars.length)for(let i=0;i<40;i++){
 const longitudinal=i<24,dir=i%2===0?1:-1;
 const road=longitudinal?Math.floor(i/8)-1:Math.floor((i-24)/4)+1;
 city.cars.push({id:i,axis:longitudinal?0:1,dir,road,
  x:longitudinal?road*2.4-dir*.105:-7+((i-24)%4)*4,
  z:longitudinal?-3+(i%8)*2.8:road*2.4+dir*.105,speed:0});
}
city.flow+=(.36+audio.phrase*1.55-city.flow)*(1-Math.exp(-dt/1.8));
const steps=Math.ceil(dt/.02),step=dt/steps;
const phase=(clock,x,z)=>((clock+(x+z)*.9)%12+12)%12;
for(let sub=0;sub<steps;sub++){
 city.clock+=step;city.cameraZ+=step*.40;
 for(const car of city.cars){
  if(car.axis===0&&(car.z<city.cameraZ-5||car.z>city.cameraZ+25)){
   car.z=city.cameraZ+(car.dir<0?22:-4);car.speed=0;
  }else if(car.axis===1){
   if(car.z<city.cameraZ-3){car.road=Math.ceil((city.cameraZ+16)/2.4);car.z=car.road*2.4+car.dir*.105;car.speed=0;}
   if(car.x>9||car.x<-9){car.x=-car.dir*9;car.speed=0;}
  }
 }
 for(const car of city.cars){
  const position=car.axis===0?car.z:car.x;
  const cross=car.dir>0?Math.floor((position+.00001)/2.4)+1:Math.ceil((position-.00001)/2.4)-1;
  const phaseAt=car.axis===0?phase(city.clock,car.road,cross):phase(city.clock,cross,car.road);
  const green=car.axis===0?phaseAt<4.8:phaseAt>=6&&phaseAt<10.8;
  const stopDistance=(cross*2.4-car.dir*.40-position)*car.dir;
  let target=city.flow*(.85+(car.id%5)*.065),limit=Infinity;
  if(!green&&stopDistance>=-.005){limit=Math.max(0,stopDistance);target=Math.min(target,Math.sqrt(limit*3.5));}
  for(const other of city.cars){
   if(other===car||other.axis!==car.axis||other.dir!==car.dir||other.road!==car.road)continue;
   const gap=((car.axis===0?other.z:other.x)-position)*car.dir;
   if(gap>0){limit=Math.min(limit,Math.max(0,gap-.24));target=Math.min(target,Math.max(0,(gap-.24)*3.));}
  }
  car.speed+=(target-car.speed)*(1-Math.exp(-step*4.));
  const distance=Math.min(car.speed*step,limit);
  if(distance<car.speed*step*.5)car.speed=0;
  if(car.axis===0)car.z+=car.dir*distance;else car.x+=car.dir*distance;
 }
}
for(let i=0;i<40;i++){
 const car=city.cars[i];city.data.set([car.x,car.z,car.dir*(car.axis===0?1:2),car.speed],i*4);
}
gl.uniform4f(s.surface.traffic,city.clock,city.cameraZ,city.flow,0);
gl.uniform4fv(s.surface.cars,city.data);

if (a.drawFinishedShader) a.drawFinishedShader(s.surface, width, height);
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
