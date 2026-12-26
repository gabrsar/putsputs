// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Each instance bends a tapered sheet around the iris. One draw for all layers.
const opts=a.presetParams||{},model=opts.model|0;
const audio=window.avsShaderAudio(a,s);
const dt=Math.min(.1,a.analysisDt??a.dt??1/60);
const t=s.time=(s.time||0)+(a.reducedMotion?0:Math.min(.08,a.dt??1/60));
const spin=window.avsSpinTrail(s,a,audio.body[0],audio.attack[2],dt);
const hit=s.hit=a.reducedMotion?0:Math.max((s.hit||0)*Math.exp(-dt/.22),a.rhythm?.beatPulse||0,audio.attack[2]);
const mids=audio.body[1];
s.irisColor??=0;
s.irisColor+=(mids-s.irisColor)*(1-Math.exp(-dt/.45));
if(!s.gl){
 const canvas=document.createElement('canvas');
 const gl=s.gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:true});
 if(!gl)throw Error('WebGL 2 indisponível');
 s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
 const program=s.program=gl.createProgram();
 function attach(type,src){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 uniform vec4 scene,look;
 uniform vec4 rings[12];
 out vec3 P,N;
 out vec4 uv;
 out float energy;
 void main(){
  int row=gl_InstanceID/int(scene.z);
  vec4 ring=rings[row];
  int cell=gl_VertexID/6,tri=gl_VertexID%6;
  float u=float(cell/6+int(tri==1||tri==2||tri==4))/32.;
  float v=float(cell%6+int(tri==2||tri>=4))/3.-1.;
  float k=float(row),q=k/11.;
  float phi=6.2831853*float(gl_InstanceID%int(scene.z))/scene.z+ring.x;
  float open=sin(3.14159*u);
  float width=pow(max(.001,open),.62);
  float twist=look.x*(.86+.21*sin(scene.w*.43+k*.7)+.13*ring.w*sin(phi+k*.86));
  float angle=phi+twist*u+v*width*4.4/scene.z;
  float radius=ring.y*(.33+.69*u+.042*open*v);
  float z=.43*q+ring.y*(.22*open-.15*u+.09*v*width+.042*(1.-v*v)*width)+ring.w;
  P=vec3(radius*vec2(cos(angle),sin(angle)),z);
  float tilt=.32+.21*sin(scene.w*.31);
  P.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*P.yz;
  // Differentiate the sheet before projection for smooth glass highlights.
  float slope=3.14159*cos(3.14159*u);
  float dw=.62*slope*pow(max(.001,open),-.38);
  vec3 radial=vec3(cos(angle),sin(angle),0.);
  vec3 tangent=vec3(-radial.y,radial.x,0.)*radius;
  vec3 du=ring.y*(.69+.042*slope*v)*radial+(twist+v*dw*4.4/scene.z)*tangent;
  vec3 dv=ring.y*.042*open*radial+width*4.4/scene.z*tangent;
  du.z=ring.y*(.22*slope-.15+(.09*v+.042*(1.-v*v))*dw);
  dv.z=ring.y*(.09-.084*v)*width;
  N=normalize(cross(du,dv));
  N.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*N.yz;
  float perspective=3.6/(3.6-P.z);
  gl_Position=vec4((P.xy*perspective-vec2(0.,.065))*scene.xy,-P.z,1.);
  uv=vec4(u,v,phi,q);
  energy=ring.z;
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform vec4 scene,look;
 in vec3 P,N;
 in vec4 uv;
 in float energy;
 out vec4 color;
 void main(){
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(vec3(0.,0.,3.6)-P);
  vec3 r=reflect(-v,n);
  float u=uv.x,x=uv.y,q=uv.w;
  float phase=uv.z+.35*scene.w+q*4.;
  vec3 tint=mix(vec3(.015,.24,.82),vec3(.02,.98,.79),.5+.5*cos(phase+2.*u));
  float copper=smoothstep(-.26,.58,sin(phase+u*1.7+look.z));
  tint=mix(tint,mix(vec3(.91,.085,.12),vec3(1.,.62,.13),u),copper);
  float rim=pow(1.-abs(dot(n,v)),2.);
  float edge=1.-smoothstep(.016,.045+fwidth(x),1.-abs(x));
  float rib=exp(-abs(x)*36.);
  float lines=cos(78.*x+9.*u)*(1.-smoothstep(.012,.05,fwidth(x)));
  float shine=exp(-abs(r.x+r.y*.45-.22)*16.)+.7*exp(-abs(r.y+.41)*24.);
  // The glint rides outward along each sheet and vanishes at its tips.
  float crest=fract(.34*scene.w-q*.72-look.w*.14);
  float wave=exp(-abs(u-crest)*23.)*4.*crest*(1.-crest)*(1.+.65*look.y);
  float shade=.18+.5*max(0.,dot(n,normalize(vec3(-.52,.6,.66))))+.04*lines;
  vec3 c=tint*(shade+.36*energy+rim+.25*wave);
  c+=mix(tint,vec3(1.),.53)*(shine+.4*rib+edge*(.72+look.y)+.36*rim);
  c*=smoothstep(.0,.44,u)*.78+.17;
  color=vec4(1.-exp(-1.48*c),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 s.u=['scene','look','rings[0]'].map(k=>gl.getUniformLocation(program,k));
 s.rings=new Float32Array(48);
 gl.enable(gl.DEPTH_TEST);
}
const gl=s.gl,canvas=gl.canvas;
const w=Math.max(1,Math.round(p.width*(a.shaderScale??1))),h=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.width!==w)canvas.width=w;
if(canvas.height!==h)canvas.height=h;
gl.viewport(0,0,w,h);
gl.clearColor(.006,.009,.024,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const count=Math.max(6,Math.min(32,Math.round(opts.copies??18)));
for(let i=0;i<12;i++){
 const q=i/11,j=i*4,note=audio.spectrum[i]||0;
 const flutter=(a.reducedMotion?0:(a.presetParams?.arrayFlutterDepth??.06))*Math.sin(t*(a.presetParams?.arrayFlutterPace??.56)-i*.81);
 s.rings[j]=i*(a.presetParams?.layerOffset??0.47)+t*(a.presetParams?.arrayBaseSpin??.12)+(spin(q*(opts.delay??1.15)))*(model&16&&i%2?-1:1)+flutter;
 s.rings[j+1]=.91*Math.pow((a.presetParams?.layerFalloff??0.815),i)*(1+.06*hit);
 s.rings[j+2]=note;
 s.rings[j+3]=.12*note+.046*hit+flutter*.32;
}
gl.uniform4f(s.u[0],Math.min(1,h/w),Math.min(1,w/h),count,t);
gl.uniform4f(s.u[1],opts.twist??1,hit,s.irisColor*2,s.irisColor);
gl.uniform4fv(s.u[2],s.rings);
gl.drawArraysInstanced(gl.TRIANGLES,0,32*6*6,count*12);
window.finishGeometry(gl,s.program,t,hit,2,a.shaderTier);
if(a.directWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
