// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Negroni: original amber rectangles, now layered refractive glass and copper.
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec3 iResolution;
uniform float iFlow;
uniform vec4 iRails[150];
uniform vec4 iEvents[8],iSpectrum[3];
uniform vec4 iLiquid; // inertial x/y displacement, torsion, bass spring
uniform vec3 iMusicResponse; // sustained energy, bass accent, upper-band accent
out vec4 outputColor;
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
}
float band(int n){int k=n%12;return iSpectrum[k/4][k%4];}
float roundedBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
vec2 boxNormal(vec2 p,vec2 b,float r){
 vec2 q=abs(p)-b+r;
 vec2 n=length(max(q,0.))>.0001?normalize(max(q,0.)):(q.x>q.y?vec2(1.,0.):vec2(0.,1.));
 return n*sign(p);
}
// Broad studio lights make the bevels readable; the dark environment preserves
// transparent interiors. No texture downloads or random frame-to-frame flicker.
vec3 environment(vec3 r){
 float key=pow(max(0.,dot(r,normalize(vec3(-.65,.85,1.3)))),40.);
 float strip=exp(-pow((r.x+.33*r.y-.20)/.055,2.))*smoothstep(-.5,.5,r.y);
 float ruby=pow(max(0.,dot(r,normalize(vec3(.9,-.3,.8)))),17.);
 return vec3(.08,.018,.008)+vec3(3.8,1.65,.55)*key+vec3(1.4,.7,.28)*strip+vec3(.75,.035,.022)*ruby;
}
vec3 backdrop(vec2 p){
 float drift=iFlow*.16;
 vec2 q=rot(-.18+sin(drift*.45)*.10+iLiquid.z*.35)*(p+iLiquid.xy*.85);
 float smoke=noise(q*2.1+vec2(drift*.38,-drift*.19))*.65+noise(q*4.7-vec2(drift*.14,drift*.27))*.35;
 vec3 c=mix(vec3(.018,.005,.012),vec3(.11,.027,.015),smoke);
 vec2 glow=vec2(-.45+.24*sin(drift),.20+.25*cos(drift*.81));
 c+=vec3(.20,.052,.012)*exp(-dot(q-glow,q-glow)*2.8)*(.35+iMusicResponse.x*.8+iMusicResponse.y*.65);
 // Music animates refracted liquid caustics in the distant velvet.
 // Liquid caustics stretch and shear through velvet, never an outlined pulse.
 for(int j=0;j<8;j++){
  if(j>=2+2*iQuality)break;
  vec4 e=iEvents[j];
  if(e.y<=0.||e.x<=0.)continue;
  float fade=e.y*smoothstep(0.,.12,e.x)*exp(-e.x*.8);
  vec2 v=rot(.35+e.w*.3)*(q-vec2(e.w*.42,0.));
  float bend=.06*sin(v.y*5.+e.x*.8)+.025*sin(v.y*13.-drift);
  float caustic=exp(-abs(v.x+bend)*38.)*exp(-v.y*v.y*1.6);
  c+=vec3(.22,.085,.025)*caustic*fade*.45;
 }
 // Fine caustic embroidery is hidden in the shadows between the larger frames.
 float lattice=abs(sin(q.x*8.+sin(q.y*6.+drift)*1.4+drift*.75))*abs(sin(q.y*11.-q.x*3.-drift*.6));
 float caustic=pow(max(0.,1.-lattice),22.);
 c+=vec3(.085,.028,.012)*caustic*exp(-dot(p,p)*.6)*(.30+iMusicResponse.z*.85);
 return c;
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 screen=(2.*pixel-iResolution.xy)/iResolution.y;
 float aspect=iResolution.x/iResolution.y,fit=min(1.,aspect/1.5);
 vec2 p=screen/max(.25,fit);
 float calm=iFlow*.018;
 // A slow lens drift leans into the continuous outward movement of the rails.
 float dive=.5-.5*cos(iFlow*(.064*1.30));
 vec3 rd=normalize(vec3(p,-(mix(2.5,2.85,dive)+iMusicResponse.y*.64)));
 vec3 light=vec3(0.),transmission=vec3(1.);
 float aa=2./(iResolution.y*max(.25,fit));
 // Front-to-back glass intersections refract the ray seen by later frames.
 // The composition retains the original eighteen slowly fanning rectangles.
 for(int j=0;j<30;j++){
  int rail=j*5;
  vec4 material=iRails[rail+4];
  float defocus=material.x,visibility=material.y,serial=material.z,n=material.w;
  if(iQuality==0&&mod(serial,2.)>=1.)continue;
  vec4 x=iRails[rail],y=iRails[rail+1],z=iRails[rail+2];
  mat3 basis=mat3(x.xyz,y.xyz,z.xyz);
  vec3 localDirection=transpose(basis)*rd;
  float along=-z.w/localDirection.z;
  if(along<=.05)continue;
  vec2 local=vec2(x.w,y.w)+localDirection.xy*along;
  vec4 shape=iRails[rail+3];
  vec2 b=shape.xy;
  float radius=shape.z,width=shape.w;
  float d=roundedBox(local,b,radius),pixelWidth=aa*along*.5;
  if(iQuality<=1&&abs(d)>max(.22,width+pixelWidth+.18*defocus)){
   if(d<0.)transmission*=exp(-mix(vec3(.010,.026,.036),vec3(.014,.031,.043),n)*.36*visibility);
   continue;
  }
  vec2 grad=boxNormal(local,b,radius);
  float blur=.16*defocus*defocus;
  vec3 absorption=mix(vec3(.010,.026,.036),vec3(.014,.031,.043),n);
  float bevelWidth=.018+.006*(1.-n);
  // Beyond these bounds the Gaussian shoulders and exponential halo are
  // below display precision. Interior absorption still applies.
  float edgeSupport=max(8.*(.04+blur),4.*max(width+pixelWidth+blur,bevelWidth+blur));
  if(abs(d)>edgeSupport){
   if(d<0.)transmission*=exp(-absorption*.36*visibility);
   continue;
  }
  float profile=exp(-pow(d/max(.0001,width+pixelWidth+blur),2.));
  float core=mix(1.-smoothstep(width,width+pixelWidth,abs(d)),profile*width/(width+blur),defocus);
  float bevel=exp(-pow(d/(bevelWidth+blur),2.))*bevelWidth/(bevelWidth+blur);
  float halo=exp(-abs(d)/(.04+blur))*.04/(.04+blur);
  float inside=1.-smoothstep(-pixelWidth,pixelWidth,d);
  // Copper, ruby and orange stay in different layers, with champagne highlights.
  vec3 copper=mix(vec3(.78,.21,.045),vec3(.48,.022,.035),.5+.5*sin(serial*.42+calm*.14));
  float shoulder=clamp(abs(d)/(width*2.),0.,1.);
  vec3 bevelNormal=normalize(basis*vec3(grad*(.30+shoulder*.8),1.-shoulder*.50));
  vec3 reflected=reflect(rd,bevelNormal);
  vec3 specular=environment(reflected);
  float fresnel=.045+.955*pow(1.-abs(dot(-rd,bevelNormal)),5.);
  vec3 emission=copper*(core*.48+bevel*.11+halo*.032);
  emission+=specular*(bevel*(.20+fresnel*.65)+core*.10);
  // Each depth picks up a small, sustained highlight from a different band.
  float voice=band(int(mod(serial,12.)));
  emission*=1.+iMusicResponse.x*.50+voice*.72+iMusicResponse.z*.20;
  light+=transmission*emission*visibility;
  transmission*=exp((-absorption*inside*.36-vec3(bevel*.075))*visibility);
  // Local edge refraction, bounded and independent of absolute clock speed.
  if(iQuality>=2)rd=normalize(rd+basis*vec3(grad*bevel*.0016*visibility,0.));
 }
 vec3 background=backdrop(p);
 // Dust is sparse, behind the glass, at three parallax depths.
 for(int j=0;j<3;j++){
  float k=float(j);vec2 grid=p*(28.+k*19.)+vec2(iFlow*.09*(k+1.),-iFlow*.18*(k+1.));
  vec2 id=floor(grid),v=fract(grid)-vec2(hash(id+k),hash(id+3.+k));
  float dust=exp(-dot(v,v)*(180.+k*60.))*step(.992,hash(id+17.+k));
  background+=vec3(.4,.19,.065)*dust*(.12+iMusicResponse.z*.50);
 }
 light+=transmission*background;
 float vignette=1.-.64*smoothstep(.44,1.36,length(screen/vec2(aspect,1.)));
 light*=vignette;
 // Smooth filmic shoulder keeps hot reflections colored instead of clipping.
 vec3 film=1.-exp(-light*1.28);
 film=pow(max(film,0.),vec3(.92));
 film+=(hash(floor(pixel))-.5)/650.;
 color=vec4(clamp(film,0.,1.),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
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
  const bands = gl.getUniformLocation(program, 'iBands');
  const liquid=gl.getUniformLocation(program,'iLiquid');
  const musicResponse=gl.getUniformLocation(program,'iMusicResponse');
  const flow=gl.getUniformLocation(program,'iFlow');
  const rails=gl.getUniformLocation(program,'iRails[0]');
  const railData=new Float32Array(30*20);
  const phase=a.rand?a.rand(0,6.283185):(Number(a.seed)||1337)*.001;
  s.surface = {canvas, gl, program, resolution, bands, rails, railData, phase, liquid, musicResponse, flow};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, rails, railData, phase} = s.surface;
const scale=a.shaderScale??1;
const effectProgram=s.surface.program;
gl.useProgram(effectProgram);
s.effectQuality??=gl.getUniformLocation(effectProgram,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
const audio=window.avsShaderUniforms(a,s,s.surface);
// Smooth accents in analysis time so the glass reads clearly at any visual speed.
if(!s.liquid||a.time<s.liquid.lastTime)s.liquid={x:0,y:0,twist:0,pulse:0,vp:0,vx:0,vy:0,vt:0,energy:0,bass:0,upper:0,lastTime:a.time};
const fluid=s.liquid,dt=Math.max(.001,Math.min(.1,a.analysisDt||a.dt||1/60));
const [bass,mid,treble]=audio.body;
const ease=(value,target,rise,fall)=>value+(target-value)*(1-Math.exp(-dt/(target>value?rise:fall)));
fluid.energy=ease(fluid.energy,Math.min(1,1.7*(.50*bass+.35*mid+.15*treble)),.28,.75);
fluid.bass=ease(fluid.bass,Math.min(1,1.55*bass+1.15*audio.attack[0]),.085,.32);
fluid.upper=ease(fluid.upper,Math.min(1,1.4*mid+1.5*treble+audio.attack[2]),.14,.48);
const targetX=audio.pan*.08+(bass-mid)*.24;
const targetY=(mid-treble)*.18+.005*Math.sin((a.time??0)*.26);
const targetTwist=(mid-bass)*.32+(a.rhythm?.energyTrend||0)*.04;
const steps=Math.ceil(dt/.012),step=dt/steps;
for(let i=0;i<steps;i++){
 fluid.vx+=((targetX-fluid.x)*16.-fluid.vx*8.)*step;
 fluid.vy+=((targetY-fluid.y)*16.-fluid.vy*8.)*step;
 fluid.vt+=((targetTwist-fluid.twist)*9.-fluid.vt*6.)*step;
 fluid.vp+=((fluid.bass-fluid.pulse)*25.-fluid.vp*10.)*step;
 fluid.pulse+=fluid.vp*step;
 fluid.x+=fluid.vx*step;fluid.y+=fluid.vy*step;fluid.twist+=fluid.vt*step;
}
fluid.lastTime=a.time;
s.negroniFlow=(s.negroniFlow||0)+Math.max(.001,Math.min(.1,a.dt||1/60));
const procession=Math.fround(Math.fround(s.negroniFlow)*Math.fround(.050*1.30));
const birth=Math.floor(procession),advance=procession-birth;
const flow=Math.fround(s.negroniFlow),seedAngle=Math.fround(phase);
const calm=flow*.018,phaseAngle=seedAngle+flow*.0025;
const pulse=Math.max(-.2,Math.min(1.5,fluid.pulse));
const smoothstep=(low,high,value)=>{
 const x=Math.max(0,Math.min(1,(value-low)/(high-low)));
 return x*x*(3-2*x);
};
// The 30 rails share their transforms and dimensions across every pixel.
for(let j=0;j<30;j++){
 const k=j-12,n=(k-advance)/18,age=1-n,serial=birth+k;
 const visibility=smoothstep(.015,.14,age)*Math.exp(-Math.max(0,age-.85)*.7);
 const response=.65+.35*Math.cos(n*2.4);
 const angle=.12*seedAngle+.33*Math.sin(serial*.24+seedAngle)*(1-smoothstep(.12,1.12,age))+fluid.twist*.30*response;
 const tilt=.08*Math.sin(calm*.27+n*2)+fluid.y*.35;
 const yaw=.10*Math.cos(calm*.23+n*2.3)+fluid.x*.3;
 const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt),cy=Math.cos(yaw),sy=Math.sin(yaw);
 const xx=ca*cy-sa*st*sy,xy=sa*cy+ca*st*sy,xz=-ct*sy;
 const yx=-sa*ct,yy=ca*ct,yz=st;
 const zx=ca*sy+sa*st*cy,zy=sa*sy-ca*st*cy,zz=ct*cy;
 const dx=-.13*Math.sin(phaseAngle+n*2.1)-fluid.x*response;
 const dy=-.065*Math.cos(phaseAngle*.7+n)-fluid.y*response;
 const dz=3.8-(.40-n*2.88);
 const growth=Math.pow(Math.max(0,age),1.65)*(1+pulse*.065*response);
 const bw=Math.max(.0002,1.75*growth),bh=Math.max(.0002,.95*growth);
 const rim=Math.min(bw,bh)*.18;
 const radius=Math.min(.038+.008*Math.sin(n*Math.PI),rim);
 const width=Math.min(.010+.008*(1-n),rim);
 railData.set([xx,xy,xz,xx*dx+xy*dy+xz*dz,yx,yy,yz,yx*dx+yy*dy+yz*dz,
   zx,zy,zz,zx*dx+zy*dy+zz*dz,bw,bh,radius,width,smoothstep(.78,1.63,age),visibility,serial,n],j*20);
}
gl.uniform4fv(rails,railData);
gl.uniform1f(s.surface.flow,flow);
gl.uniform4f(s.surface.liquid,fluid.x,fluid.y,fluid.twist,pulse);
gl.uniform3f(s.surface.musicResponse,fluid.energy,fluid.bass,fluid.upper);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'negroni-amber');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
