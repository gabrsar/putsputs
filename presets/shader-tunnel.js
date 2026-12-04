// @putsputs-direct-webgl
// @putsputs-blendable
// Spectrum corridor: each panel preserves the audio that formed it.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iAdvance;
uniform vec4 iLighting; // energy, bass attack, curvature, shadow distance
uniform vec4 iFeatures[64];
out vec4 outputColor;
void mainImage(out vec4 color,in vec2 pixel){
 // The side walls follow x = curvature * z² ± halfWidth.
 vec2 ray=(2.*pixel-iResolution.xy)/iResolution.y-vec2(.10,-.07);
 vec2 bounds=vec2(1.30,.79);
 vec2 direction=ray/1.48;
 float z=bounds.y/max(.0001,abs(direction.y));
 bool sideWall=false;
 for(int side=0;side<2;side++){
  float wallSign=float(side)*2.-1.;
  float velocity=direction.x*wallSign;
  float curve=iLighting.z*wallSign;
  float discriminant=velocity*velocity-4.*curve*bounds.x;
  float denominator=velocity+sqrt(max(0.,discriminant));
  if(discriminant>=0. && denominator>.0001){
   float hitDepth=2.*bounds.x/denominator;
   if(hitDepth<z){z=hitDepth;sideWall=true;}
  }
 }
 vec2 hit=direction*z-vec2(iLighting.z*z*z,0.);
 float u=.5+.5*(sideWall?hit.y/bounds.y:hit.x/bounds.x);
 float depth=(z-1.)/2.55+1.-iAdvance;
 float local=fract(depth);
 int index=int(clamp(floor(depth),0.,63.));
 vec4 features=iFeatures[index];
 float aa=min(.15,fwidth(depth)),across=min(.10,fwidth(u));
 float detail=1.-smoothstep(.18,.65,fwidth(depth));
 float shadow=smoothstep(iLighting.w-.65,iLighting.w+2.8,z);
 float visible=mix(.025,1.,shadow)*exp(-z*.054);
 float border=min(u,1.-u);
 float joint=min(local,1.-local);
 float frame=1.-smoothstep(.025,.025+aa+.002,joint);
 float edge=1.-smoothstep(.025,.025+across+.002,border);
 float top=step(0.,ray.y);
 vec3 steel=mix(vec3(.027,.036,.044),vec3(.095,.112,.125),sideWall?.48:top*.8);
 float panel=smoothstep(.055,.12,border)*smoothstep(.06,.15,joint);
 vec3 wall=mix(steel,steel*.62,panel);
 wall+=vec3(.078,.087,.094)*frame*detail*(1.-edge*.85);
 wall*=1.-edge*.82;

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
 wall+=ink*recess*ticks*fill*power*detail*(sideWall?1.:.04);

 // A floor guide and unlit far end establish direction even in silence.
 float guide=1.-smoothstep(.013,.013+across+.005,abs(abs(u-.5)-.065));
 if(!sideWall && top<.5)wall+=vec3(1.,.59,.19)*guide*(.14+features.x*.27)*detail;
 float lamp=(1.-smoothstep(.085,.115+across,abs(u-.5)))*frame*detail;
 float lampPower=.035+iLighting.x*1.30+iLighting.y*1.35+features.x*.32;
 vec3 amber=vec3(1.,.66,.33);
 wall+=amber*lampPower*exp(-joint*9.)*detail*(sideWall?.07:.12);
 if(!sideWall && top>.5)wall+=amber*lamp*lampPower;
 color=vec4(1.-exp(-wall*visible*1.65),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if(!s.surface){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw new Error('WebGL 2 indisponível.');
 const program=gl.createProgram();
 const compile=(kind,code)=>{
  const shader=gl.createShader(kind);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(error);}
  gl.attachShader(program,shader);gl.deleteShader(shader);
 };
 try{
  compile(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));gl_Position=vec4(corner*2.-1.,0.,1.);}`);
  compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }catch(error){gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();throw error;}
 const uniform=name=>gl.getUniformLocation(program,name);
 s.surface={canvas,gl,program,resolution:uniform('iResolution'),advance:uniform('iAdvance'),lighting:uniform('iLighting'),features:uniform('iFeatures[0]')};
 s.dispose=()=>{canvas.remove();gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();};
}
const audio=window.avsShaderAudio(a,s),dt=Math.max(0,Math.min(.1,a.dt??1/60));
const STEP=.22,COUNT=64;
const signal=[...audio.body,Math.max(...audio.attack),audio.center];
if(!s.tunnel)s.tunnel={clock:0,next:STEP,serial:0,records:[],previous:signal.slice(),seed:Number(a.seed)||1337,geometry:new Float32Array(COUNT*4),material:new Float32Array(COUNT*4),features:new Float32Array(COUNT*4)};
const tunnel=s.tunnel;
const musicDt=Math.min(.1,Math.max(0,a.analysisDt??dt));
const energy=Math.max(0,Math.min(1,a.music?.energy??a.rhythm?.energy??0));
const bassAttack=audio.attack[0];
const intensity=Math.min(1,energy*.78+bassAttack*.42);
tunnel.light??=0;
tunnel.shadow??=5;
tunnel.bend??=0;
tunnel.light+=(intensity-tunnel.light)*(1-Math.exp(-musicDt*(intensity>tunnel.light?20:5)));
const shadowTarget=8.2-7.2*tunnel.light;
tunnel.shadow+=(shadowTarget-tunnel.shadow)*(1-Math.exp(-musicDt*(shadowTarget>tunnel.shadow?1.7:8)));
const bendTarget=.016*Math.sin((a.time??0)*.42)+.012*(audio.body[0]-audio.body[2]);
tunnel.bend+=(bendTarget-tunnel.bend)*(1-Math.exp(-musicDt*1.8));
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
const previousClock=tunnel.clock;tunnel.clock+=dt;
while(tunnel.clock+1e-8>=tunnel.next){
 const mix=dt?Math.max(0,Math.min(1,(tunnel.next-previousClock)/dt)):1;
 const values=signal.map((value,i)=>tunnel.previous[i]+(value-tunnel.previous[i])*mix);
 tunnel.records.unshift(snapshot(tunnel.next,++tunnel.serial,values));
 tunnel.records.length=COUNT;tunnel.next+=STEP;
}
tunnel.previous=signal.slice();
for(let i=0;i<COUNT;i++){
 tunnel.features.set(tunnel.records[i].features,i*4);
}
const {canvas,gl,program,resolution,advance,lighting,features}=s.surface;
const scale=Math.min(a.drawFinishedShader?1.15:.65,a.renderScale??.65);
const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
gl.viewport(0,0,width,height);gl.useProgram(program);gl.uniform3f(resolution,width,height,1);
gl.uniform1f(advance,(tunnel.clock-(tunnel.next-STEP))/STEP);
gl.uniform4f(lighting,tunnel.light,bassAttack,tunnel.bend,tunnel.shadow);
gl.uniform4fv(features,tunnel.features);
if(a.drawFinishedShader)a.drawFinishedShader(s.surface,width,height);else gl.drawArrays(gl.TRIANGLES,0,3);
if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
