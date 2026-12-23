// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Arrays — one swept profile and one instanced draw per lighting pass.
/* global p,a,s */
const opts=a.presetParams||{}, model=opts.model|0;
const layout=model&63, sides=model&64?3:model&128?6:model&256?48:4;
const material=model&512?1:model&1024?2:model&2048?3:0;
const tau=2*Math.PI,{sin,cos}=Math;
const copies=Math.max(12,Math.min(384,Math.round(opts.copies??112)));
const twist=opts.twist??1, spacing=opts.spacing??1, scale=opts.pieceScale??1;
const audio=window.avsShaderAudio(a,s);
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const calm=a.reducedMotion;
const clock=s.clock=(s.clock||0)+(calm?0:Math.min(.08,a.dt??1/60));
const fixed=!!(model&4096)||calm;
const flow=calm?0:clock*.33;
const impact=!(model&32768),depth=!(model&65536),paint=!(model&131072);
const delay=opts.delay??.8;
const spin=window.avsSpinTrail(s,a,audio.body[0],audio.attack[2],dt);
const beat=calm?0:(a.rhythm?.beatPulse??0);
const pulse=s.pulse=(s.pulse||0)*Math.exp(-dt/.19);
s.pulse=impact&&!calm?Math.max(pulse,beat,audio.attack[2]*.68):0;
const bass=audio.body[0],mid=audio.body[1];
const drive=s.drive=(s.drive||0)+(bass-(s.drive||0))*(-Math.expm1(-dt/.38));
const rotation=twist*(1+(impact?.14*drive:0));
const seed=(a.seed??1337)*.013;
const width=Math.max(1,Math.round(p.width*(a.shaderScale??1)));
const height=Math.max(1,Math.round(p.height*(a.shaderScale??1)));

// Sweep a rounded polygon with a beveled rectangular cross section.
// Position and normal use the same corner angles to keep highlights continuous.
function profile(n){
 const ring=[],circle=n===48,round=circle?0:.115;
 const steps=circle?0:5;
 for(let i=0;i<n;i++){
  const phi=tau*i/n+(n===3?Math.PI/2:Math.PI/n);
  for(let j=0;j<=steps;j++){
   const angle=phi+(steps?(j/steps-.5)*tau/n:0);
   ring.push([cos(phi)*(1-round)+round*cos(angle),sin(phi)*(1-round)+round*sin(angle),cos(angle),sin(angle)]);
  }
 }
 const data=[],indices=[],section=12;
 for(let i=0;i<ring.length;i++){
  const [x,y,u,v]=ring[i];
  for(let j=0;j<section;j++){
   const corner=Math.floor(j/3),angle=(corner+j%3/2)*Math.PI/2;
   const r=cos(angle),z=sin(angle);
   const radial=(corner===0||corner===3?.68:-.68)+.32*r;
   const axial=(corner<2?.68:-.68)+.32*z;
   data.push(x,y,u*radial,v*radial,axial,u*r,v*r,z,radial);
   const l=i*section,m=((i+1)%ring.length)*section,k=(j+1)%section;
   indices.push(l+j,m+j,l+k,l+k,m+j,m+k);
  }
 }
 return {vertices:new Float32Array(data),indices:new Uint16Array(indices)};
}
if(!s.gl){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:true});
 if(!gl)throw Error('Arrays requer WebGL 2');
 s.gl=gl;
 s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
 const program=gl.createProgram();
 function attach(type,src){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec2 path;
 layout(location=1) in vec3 offset;
 layout(location=2) in vec3 normal;
 layout(location=3) in float radial;
 layout(location=4) in vec4 origin;
 layout(location=5) in vec4 right;
 layout(location=6) in vec4 up;
 layout(location=7) in vec4 params;
 uniform vec4 lens;
 uniform vec2 viewport;
 uniform int pass;
 out vec3 projected;
 out vec3 N,P;
 out vec4 info;
 mat2 rotate(float t){float c=cos(t),s=sin(t);return mat2(c,s,-s,c);}
 vec3 eye(vec3 p){
  p.xz=rotate(lens.x)*p.xz;
  p.yz=rotate(lens.y)*p.yz;
  p.xy=rotate(lens.z)*p.xy;
  return p;
 }
 void main(){
  if(pass==2){
   vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   gl_Position=vec4(q*2.-1.,.9999,1.);P=vec3(q*2.-1.,0.);return;
  }
  mat3 basis=mat3(right.xyz,up.xyz,cross(right.xyz,up.xyz));
  vec3 local=vec3(path*origin.w+offset.xy*right.w,offset.z*up.w);
  P=eye(origin.xyz+basis*local);
  N=eye(basis*(normal/vec3(right.w,right.w,up.w)));
  info=vec4(params.xyz,radial);
  // Orthographic light projection. Its basis is stable in camera space.
  vec3 sun=normalize(vec3(-.48,.74,.47));
  vec3 horizontal=normalize(cross(vec3(0.,1.,0.),sun));
  projected=vec3(dot(P,horizontal),dot(P,cross(sun,horizontal)),-dot(P,sun))*.41;
  if(pass==1){gl_Position=vec4(projected,1.);return;}
  float z=lens.w-P.z;
  gl_Position=vec4(P.xy*viewport*params.w,1.002*z-.12,z);
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 N,P;
 in vec4 info;
 uniform vec4 lens;
 uniform vec4 light;
 uniform vec2 softbox;
 uniform highp int material,pass;
 uniform highp sampler2DShadow shadowMap;
 uniform float shadows;
 in vec3 projected;
 float visibility(float diffuse){
  if(shadows==0.||max(abs(projected.x),max(abs(projected.y),abs(projected.z)))>.998)return 1.;
  vec3 q=.5+.5*projected;
  q.z-=.00048+.00135*(1.-diffuse);
  vec2 d=vec2(.00053,.00024);
  return .25*(texture(shadowMap,q+vec3(d,0.))+texture(shadowMap,q-vec3(d,0.))
    +texture(shadowMap,q+vec3(d.y,-d.x,0.))+texture(shadowMap,q-vec3(d.y,-d.x,0.)));
 }
 out vec4 color;
 void main(){
  if(pass==1){color=vec4(0.);return;}
  if(pass==2){
   vec2 p=P.xy-vec2(-.27,.32);
   vec3 sky=vec3(.006,.009,.024)+vec3(.033,.049,.085)*exp(-1.7*dot(p,p));
   float grain=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   color=vec4(sky+(grain-.5)/255.,1.);return;
  }
  vec3 n=normalize(N),v=normalize(vec3(0.,0.,lens.w)-P);
  vec3 r=reflect(-v,n);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float key=max(0.,dot(n,vec3(-.48,.74,.47)));
  float sun=visibility(key);
  // Only the reflected softboxes move. Keep the key and its shadow projection fixed.
  float strip=exp(-abs(r.x+.34*r.y-softbox.x)*19.)+.56*exp(-abs(r.y-softbox.y)*32.);
  float soft=pow(max(0.,dot(r,normalize(vec3(.65,-.28,.7)))),9.);
  float phase=info.x+light.x;
  vec3 dye=mix(vec3(.025,.36,.74),vec3(.027,.94,.72),.5+.5*cos(phase*2.));
  dye=mix(dye,vec3(1.,.17,.065),smoothstep(-.24,.87,sin(phase)));
  dye=mix(dye,vec3(1.,.60,.14),smoothstep(.91,1.,sin(phase)));
  vec3 spec=vec3(.65,.86,1.)*strip+vec3(1.,.62,.38)*soft;
  float band=1.-smoothstep(.03,.055+min(.26,fwidth(info.w)),abs(info.w+.48));
  float audio=info.y,hot=info.z;
  float shade=.14+.64*key+.09*n.y+.24*edge;
  vec3 c;
  if(material==1){
   vec3 metal=mix(vec3(.28,.37,.49),vec3(.94,.49,.13),.5+.5*cos(phase));
   float grain=sin(info.w*86.)*(1.-smoothstep(.006,.032,fwidth(info.w)));
   c=metal*(shade*.64+.035*grain+.34*abs(r.y))+spec*(metal+.25)*1.48;
  }else if(material==2){
   vec3 ceramic=mix(vec3(.92,.86,.75),dye,.075+.17*audio);
   c=ceramic*(shade+.21)+spec*.32;
   c=mix(c,dye*.64,.82*band);
  }else if(material==3){
   c=vec3(.011,.021,.046)+spec*.15+dye*(.07+.34*edge+band*(1.7+audio)+.8*smoothstep(.76,1.,abs(info.w)));
  }else{
   vec3 film=.5+.5*cos(phase+vec3(0.,2.1,4.2)+dot(n,v)*vec3(5.,6.,7.));
   c=(dye*.86+.21*film)*shade+spec*(.52+edge)+film*edge*.38;
  }
  c*=mix(material==3?.70:.28,1.,sun);
  c+=dye*(.014+audio*.095+hot*(.14+.48*band));
  c+=spec*light.y*.22;
  float depth=lens.w-P.z;
  float fog=exp(-light.z*max(0.,depth-light.w));
  c*=fog;
  c=1.-exp(-max(c,vec3(0.))*1.65);
  color=vec4(pow(c,vec3(.84))+vec3(.008,.012,.032)*(1.-fog),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 s.program=program;
 s.uniforms=Object.fromEntries(['viewport','lens','light','softbox','material','pass','shadows','shadowMap'].map(k=>[k,gl.getUniformLocation(program,k)]));
 // A comparison sampler remains valid even when the adaptive tier skips shadows.
 s.shadow=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,s.shadow);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1536,1536);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 s.frame=gl.createFramebuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,s.frame);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,s.shadow,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 s.shadowReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.uniform1i(s.uniforms.shadowMap,0);
 s.mesh=gl.createBuffer();s.elements=gl.createBuffer();s.instances=gl.createBuffer();
 s.data=new Float32Array(384*16);
 gl.bindBuffer(gl.ARRAY_BUFFER,s.mesh);
 for(const [i,size,offset] of [[0,2,0],[1,3,2],[2,3,5],[3,1,8]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,offset*4);
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,s.elements);
 gl.bindBuffer(gl.ARRAY_BUFFER,s.instances);
 gl.bufferData(gl.ARRAY_BUFFER,s.data.byteLength,gl.DYNAMIC_DRAW);
 for(let i=4;i<8;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,(i-4)*16);gl.vertexAttribDivisor(i,1);
 }
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
}
const gl=s.gl,canvas=gl.canvas,u=s.uniforms;
if(canvas.width!==width)canvas.width=width;
if(canvas.height!==height)canvas.height=height;
if(s.sides!==sides){
 const mesh=profile(sides);
 gl.bindBuffer(gl.ARRAY_BUFFER,s.mesh);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
 s.sides=sides;s.indexCount=mesh.indices.length;
}

// Closed paths have an integral number of twists. Extra rotation is periodic
// so the first and last copies stay neighbors even as the music changes.
const tunnel=layout===4,orbit=fixed?0:.26*sin(flow*.61);
const framing=Math.min(1,width/height),focal=tunnel?1.38:layout===1?2.24:layout===32?2.25:layout===2?2.40:2.55;
gl.viewport(0,0,width,height);
gl.clearColor(.008,.012,.032,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
gl.uniform2f(u.viewport,focal*framing*height/width,focal*framing);
gl.uniform4f(u.lens,tunnel?0:orbit,layout===0?.57+orbit:layout===2?.34:layout===8?-.41:layout===32?.24:0,
 tunnel?0:layout===32?-.42:layout===8?.12:fixed?0:.12*sin(flow*.41),tunnel?0:4.25);
gl.uniform4f(u.light,seed+flow*.24+(paint?.82*drive:0),.34+(paint?audio.body[2]:0)+s.pulse,tunnel?.21:.38,tunnel?1:3.52);
gl.uniform2f(u.softbox,.22+.082*sin(flow*.67),.64+.047*sin(flow*.49));
gl.uniform1i(u.material,material);
const count=copies,sign=model&8192?-1:1;
const bank=audio.spectrum;
for(let i=0;i<count;i++){
 const f=i/count,q=i/(count-1),angle=tau*f;
 const band=5.5-5.5*cos(angle),k=Math.floor(band);
 const note=bank[k]+(bank[Math.min(k+1,11)]-bank[k])*(band-k);
 const crest=Math.pow(.5+.5*cos(2*angle-flow*3.7),10);
 const hot=crest*(.44+s.pulse*.64+(paint?mid*.62:0));
 let x=0,y=0,z=0,nx=0,ny=0,nz=1;
 let radius=.4,roll=0,thick=.06,axial=.025;
 const a0=angle+flow*.38;
 if(layout===0){
  // A toroidal array with a traveling twist in the cross section.
  const r=.93*spacing+.063*sin(3*a0+flow);
  x=r*cos(a0);y=r*sin(a0);z=.145*sin(3*a0-flow);
  nx=-sin(a0);ny=cos(a0);nz=.47*cos(3*a0-flow);
  roll=a0*2+sign*flow+rotation*.88*sin(3*angle-flow);
  radius=.47*(1+.18*sin(4*angle-2*flow));axial=.019;
 }else if(layout===1){
  // Geometric progression around an eccentric pivot.
  const size=Math.exp(-3.65*q*spacing);
  roll=sign*(i*.102*rotation+flow+.42*sin(5*q-flow));
  x=.32*size*cos(roll*1.6);y=.32*size*sin(roll*1.6);z=.65-2.6*q;
  radius=1.14*size;thick=.081;axial=.022*size;
 }else if(layout===2){
  // Trefoil knot. Use its analytic tangent as the frame normal.
  const t=a0,r=(.86+.345*cos(3*t))*spacing,dr=-1.035*sin(3*t)*spacing;
  x=r*cos(2*t);y=r*sin(2*t);z=.44*sin(3*t);
  nx=dr*cos(2*t)-2*r*sin(2*t);ny=dr*sin(2*t)+2*r*cos(2*t);nz=1.32*cos(3*t);
  roll=t*3+rotation*sin(3*t-flow)+sign*flow;
  radius=.283;thick=.105;axial=.039;
 }else if(tunnel){
  const distance=((i-flow*11)%count+count)%count*.265*spacing;
  z=-distance;
  x=.37*sin(distance*.66+flow)*Math.min(1,distance*.36);
  y=.28*cos(distance*.45-flow*.72)*Math.min(1,distance*.36);
  roll=sign*(distance*.38*rotation+.8*sin(distance*.88+flow)+flow);
  radius=1.12;thick=.066;axial=.044;
 }else if(layout===8){
  // Standing waves in a fan of parallel frames.
  const t=q*2-1;
  x=1.56*t*spacing;y=.31*sin(5*t-flow*2);z=.27*cos(5*t-flow);
  nx=1;nz=.42*sin(t*3+flow);
  roll=sign*(t*3.6*rotation+flow*.69);
  radius=.51+.16*cos(t*5+flow);axial=.012;
 }else if(layout===16){
  const r=.59*spacing+.12*sin(7*angle+flow);
  x=r*cos(a0);y=r*sin(a0);z=.19*sin(7*angle+flow);
  nx=.47*cos(a0);ny=.47*sin(a0);
  roll=a0+rotation*.62*sin(7*angle+flow)+sign*flow*.4;
  radius=.67;thick=.038;axial=.012;
 }else{
  // Two staggered helices, opposite on the same spindle.
  const t=q*2-1,b=t*6.4*rotation+sign*flow+(i%2)*Math.PI;
  x=1.36*t*spacing;y=.44*cos(b);z=.44*sin(b);
  nx=1;ny=-.85*sin(b);nz=.85*cos(b);
  roll=b*.55+flow;radius=.34;thick=.093;axial=.023;
 }
 // Circular profiles also need orbital movement: axial roll alone is invisible.
 const lag=layout===0||layout===2||layout===16?.5-.5*cos(angle):q;
 const turn=model&16384?0:sign*spin(lag*delay);
 const orbitAngle=turn*(tunnel?.36:.22),ca=cos(orbitAngle),sa=sin(orbitAngle);
 const oldX=x,oldNX=nx;
 x=ca*x-sa*y;y=sa*oldX+ca*y;
 nx=ca*nx-sa*ny;ny=sa*oldNX+ca*ny;
 const norm=Math.hypot(nx,ny,nz);
 nx/=norm;ny/=norm;nz/=norm;
 // Choose a stable reference axis for each family of tangents.
 let rx,ry,rz;
 if(layout===0||layout===2||layout===8||layout===32){
  const length=Math.hypot(nx,ny);
  rx=-ny/length;ry=nx/length;rz=0;
 }else{
  const length=Math.hypot(nx,nz);
  rx=nz/length;ry=0;rz=-nx/length;
 }
 const ux=ny*rz-nz*ry,uy=nz*rx-nx*rz,uz=nx*ry-ny*rx;
 roll+=turn;
 const c=cos(roll),d=sin(roll);
 radius*=scale*(1+(depth?note*.19+drive*.07:0)+.065*s.pulse);
 if(depth)z+=.13*note;
 const at=i*16,data=s.data;
 data[at]=x;data[at+1]=y;data[at+2]=z;data[at+3]=radius;
 data[at+4]=rx*c+ux*d;data[at+5]=ry*c+uy*d;data[at+6]=rz*c+uz*d;
 data[at+7]=radius*thick*(opts.thickness??1);
 data[at+8]=ux*c-rx*d;data[at+9]=uy*c-ry*d;data[at+10]=uz*c-rz*d;
 data[at+11]=axial*(depth?1+note*.26:1)*Math.min(1,105/count);
 data[at+12]=tunnel?-z*.47:angle;
 data[at+13]=paint?note:0;data[at+14]=hot;data[at+15]=1;
}
gl.bindBuffer(gl.ARRAY_BUFFER,s.instances);
gl.bufferSubData(gl.ARRAY_BUFFER,0,s.data,0,count*16);
const shadows=s.shadowReady&&!tunnel&&(a.shaderTier??3)>=2;
gl.uniform1f(u.shadows,shadows?1:0);
if(shadows){
 gl.uniform1i(u.pass,1);
 gl.bindTexture(gl.TEXTURE_2D,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,s.frame);
 gl.viewport(0,0,1536,1536);
 gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.drawElementsInstanced(gl.TRIANGLES,s.indexCount,gl.UNSIGNED_SHORT,0,count);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.viewport(0,0,width,height);
}
gl.bindTexture(gl.TEXTURE_2D,s.shadow);
gl.uniform1i(u.pass,2);
gl.drawArrays(gl.TRIANGLES,0,3);
gl.uniform1i(u.pass,0);
gl.drawElementsInstanced(gl.TRIANGLES,s.indexCount,gl.UNSIGNED_SHORT,0,count);
window.finishGeometry(gl,s.program,clock,(paint?drive:0)+.36*s.pulse,tunnel?2:1,a.shaderTier);
if(a.directWebGL)a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
