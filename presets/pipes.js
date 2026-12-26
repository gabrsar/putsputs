// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Each occupied lattice cell owns the pipe between two face centres.
if(!s.pipes){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
 if(!gl)throw Error('Canos 3D requer WebGL 2.');
 const z=s.pipes={gl,canvas,frames:0,cycles:0,distance:0};
 const program=gl.createProgram();
 function shader(type,source){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
  gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 shader(gl.VERTEX_SHADER,`
 layout(location=0) in vec4 cell; // centre, fraction grown
 layout(location=1) in vec4 entry; // direction, shape (line, bend, sphere)
 layout(location=2) in vec4 exitDir; // direction, distance along run
 layout(location=3) in vec4 paint; // colour, radius
 uniform vec2 extent;
 uniform float yaw;
 out vec3 normal,colour;
 out float path,depth;
 const float pi=3.14159265;
 void main(){
  float u=float(gl_VertexID/25)/12., v=float(gl_VertexID%25)*pi/12.;
  vec3 d=entry.xyz, e=exitDir.xyz;
  float t=cell.w*u;
  vec3 centre=cell.xyz+d*(t-.5);
  vec3 side=abs(d.x)>.5?vec3(0,1,0):vec3(1,0,0);
  vec3 n=side*cos(v)+cross(d,side)*sin(v);
  if(entry.w==1.){
   float angle=t*pi*.5;
   vec3 radial=sin(angle)*d-cos(angle)*e;
   centre=cell.xyz+.5*(e-d+radial);
   n=radial*cos(v)+cross(d,e)*sin(v);
  }else if(entry.w==2.){
   centre=cell.xyz;
   n=vec3(sin(pi*u)*cos(v),cos(pi*u),sin(pi*u)*sin(v));
   t=0.;
  }
  vec3 pos=centre+n*paint.w;
  mat2 turn=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
  mat2 tilt=mat2(.978,.2086,-.2086,.978);
  pos.xz=turn*pos.xz; n.xz=turn*n.xz;
  pos.yz=tilt*pos.yz; n.yz=tilt*n.yz;
  normal=n; colour=paint.rgb; path=exitDir.w+t; depth=pos.z;
  gl_Position=vec4(pos.xy/extent,-pos.z*.04,1.-pos.z*.023);
 }`);
 shader(gl.FRAGMENT_SHADER,`
 in vec3 normal,colour;
 in float path,depth;
 uniform int finish;
 uniform float shine,beat,travel,fade;
 out vec4 pixel;
 void main(){
  vec3 n=normalize(normal);
  vec3 light=normalize(vec3(-.48,.72,.64));
  float diffuse=max(0.,dot(n,light));
  float spec=pow(max(0.,dot(n,normalize(light+vec3(0,0,1)))),38.);
  float edge=pow(1.-abs(n.z),2.);
  float pulse=beat*exp(-32.*pow(abs(fract((path-travel)*.2)-.5),2.));
  vec3 c=colour*(.19+.83*diffuse)+spec*(.8+shine)+colour*edge*.15;
  if(finish==1){
   vec3 dye=vec3(colour.r*.96,colour.g*.88,1.);
   float stripe=pow(abs(n.z),12.);
   c=dye*(.42+edge*1.7+stripe*.72)+vec3(.52,.85,1.)*(stripe*.82+edge*.6+spec*shine);
   c+=pulse*(dye+.62);
  }else if(finish==2){
   vec3 r=reflect(vec3(0,0,-1),n);
   float h=r.y+.22*r.x;
   vec3 sky=mix(vec3(.05,.08,.16),vec3(.82,.94,1.),smoothstep(.01,.15,h))*(1.-.76*smoothstep(.15,.95,h));
   sky+=vec3(.95,.68,.42)*exp(-9.*abs(h+.24));
   sky+=vec3(.7,.86,1.)*smoothstep(.87,.94,abs(r.x));
   c=sky*(.54+.61*colour)+colour*(.12+.24*edge)+spec*(.78+shine);
  }
  c+=pulse*.32+shine*(.11*diffuse+.2*edge);
  pixel=vec4(c*fade*clamp(.86+.038*depth,.52,1.),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const loc=name=>gl.getUniformLocation(program,name);
 const uniforms=Object.fromEntries(['extent','yaw','finish','shine','beat','travel','fade'].map(k=>[k,loc(k)]));
 const indices=[];
 for(let i=0;i<12;i++)for(let j=0;j<24;j++){
  const k=i*25+j;
  indices.push(k,k+1,k+25,k+25,k+1,k+26);
 }
 const grid=gl.createBuffer(),buffer=gl.createBuffer();
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,grid);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let i=0;i<4;i++){
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);
  gl.vertexAttribDivisor(i,1);
 }
 const data=new Float32Array(2048*16);
 let seed=(a.seed||1)>>>0;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const palette=[[1,.065,.045],[.06,.94,.14],[.12,.32,1],[1,.81,.025],[.97,.07,.85],[.04,.92,1],[1,.39,.04]];
 const add=(v,d,k=1)=>v.map((x,i)=>x+d[i]*k);
 const pick=list=>list[Math.floor(random()*list.length)];
 const used=new Set(),heads=[];
 let limits,aspect,yaw,count,serial,progress,capacity,fade,clock=0,attack=0,shine=0,last=0;
 function piece(pos,f,d,kind,e,start,color,r=.23){
  data.set([...pos,f,...d,kind,...e,start,...color,r],16*count++);
 }
 function ball(pos,h,r=.23){piece(pos,1,h.d,2,h.d,h.length,h.color,r);}
 function spawn(quadrant){
  for(let tries=0;tries<80;tries++){
   const pos=limits.map(b=>Math.round((2*random()-1)*b)),d=pick(directions);
   if(quadrant!=null&&tries<12){
    for(let i=0;i<2;i++)pos[i]=Math.round(limits[i]*(.22+.46*random()))*(quadrant&(1<<i)?1:-1);
   }
   if(used.has(pos.join())||used.has(add(pos,d,-1).join()))continue;
   const h={pos,d,color:palette[serial++%palette.length],length:0,limit:22+Math.floor(random()*25)};
   used.add(pos.join());ball(add(pos,d,-.5),h);
   return h;
  }
 }
 function plan(h,bends){
  if(h.length>=h.limit){h.e=null;return;}
  const free=directions.filter(e=>{
   const p=add(h.pos,e);
   return p.every((x,i)=>Math.abs(x)<=limits[i])&&!used.has(p.join())&&!e.every((x,i)=>x===-h.d[i]);
  });
  const turns=free.filter(e=>e!==h.d);
  h.e=free.includes(h.d)&&(!turns.length||random()>bends)?h.d:pick(turns);
  if(h.e)used.add(add(h.pos,h.e).join());
  h.joint=h.e&&h.e!==h.d&&random()<.22;
 }
 function draw(h,f){
  const {pos,d,e,color,length}=h;
  if(!e||e===d){
   piece(pos,f,d,0,d,length,color);
   return add(pos,d,f-.5);
  }
  if(h.joint){
   piece(pos,Math.min(.5,f),d,0,d,length,color);
   if(f<.5)return add(pos,d,f-.5);
   ball(pos,h,.31);
   piece(add(pos,e,.5),f-.5,e,0,e,length+.5,color);
   return add(pos,e,f-.5);
  }
  piece(pos,f,d,1,e,length,color);
  const angle=f*Math.PI*.5;
  return add(add(pos,d,(Math.sin(angle)-1)*.5),e,(1-Math.cos(angle))*.5);
 }
 function advance(bends){
  for(let i=0;i<heads.length;i++){
   let h=heads[i];
   const end=draw(h,1);
   if(h.e){
    h.pos=add(h.pos,h.e);h.d=h.e;h.length++;
   }else{
    ball(end,h);h=heads[i]=spawn();
    if(!h){heads.splice(i--,1);continue;}
   }
   plan(h,bends);
  }
 }
 function reset(ratio,bends){
  aspect=ratio;
  const y=7.5/Math.min(1,ratio),x=y*ratio;
  limits=[Math.min(24,Math.floor(x-.7)),Math.min(24,Math.floor(y-.7)),4];
  capacity=Math.min(470,Math.round(x*y*3.1));
  yaw=(random()<.5?-1:1)*(.23+random()*.18);
  serial=Math.floor(random()*palette.length);count=progress=fade=0;
  heads.length=0;used.clear();z.cycles++;
  for(let i=0;i<4;i++){
   const h=spawn(i);plan(h,bends);heads.push(h);
  }
  for(let i=0;i<6;i++)advance(bends);
 }
 z.frame=(p,a)=>{
  const o=a.presetParams||{},scale=a.shaderScale??1;
  const w=Math.max(1,Math.round(p.width*scale)),h=Math.max(1,Math.round(p.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const dt=Math.min(.15,Math.max(0,a.dt??.016))*(a.reducedMotion?.45:1);
  const bends=o.pipeBends??.35,onset=a.rhythm?.onset||0;
  if(!aspect||Math.abs(Math.log(w/h/aspect))>.18)reset(w/h,bends);
  clock+=dt;
  if(onset>.15&&last<=.15){attack=Math.min(1,onset*1.6);z.turn=true;}
  last=onset;
  attack*=Math.exp(-dt*(a.presetParams?.pipesImpactDecay??4));
  shine+=((a.treble||0)-shine)*(1-Math.exp(-dt*(a.presetParams?.pipesShineResponse??14)));
  const step=dt*(o.pipeRate??1)*(2.5+4*(a.bass||0)+1.8*attack);
  if(used.size>=capacity||!heads.length){
   fade+=dt;
   if(fade>1.45)reset(w/h,bends);
  }else{
   progress+=step;z.distance+=step;
   while(progress>=1){
    advance(z.turn?1:bends);z.turn=false;progress--;
   }
  }
  const fixed=count;
  for(const head of heads)ball(draw(head,progress),head);
  gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,count*16),gl.DYNAMIC_DRAW);
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const height=7.5/Math.min(1,w/h);
  gl.uniform2f(uniforms.extent,height*w/h,height);
  gl.uniform1f(uniforms.yaw,yaw);
  gl.uniform1i(uniforms.finish,z.model=o.model??0);
  gl.uniform1f(uniforms.shine,shine);
  gl.uniform1f(uniforms.beat,attack*(a.reducedMotion?.2:1));
  gl.uniform1f(uniforms.travel,clock*7);
  gl.uniform1f(uniforms.fade,Math.min(1,(1.45-fade)*2));
  gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,count);
  count=fixed;z.frames++;
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
 s.dispose=()=>{
  gl.deleteBuffer(grid);gl.deleteBuffer(buffer);gl.deleteProgram(program);
  canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
}
s.pipes.frame(p,a);
