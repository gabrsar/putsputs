// Shared by the tidal scenes. Grids are immutable. Only instance records
// (three vec4s, plus a local frame where requested) and a few uniforms cross the bus on each frame.
function tideMesh(state,vertex,fragment,grids,limit,lightPass=Infinity){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true});
 if(!gl)throw Error('Esta obra requer WebGL 2.');
 const head=`#version 300 es
 precision highp float;
 uniform vec4 view,score,pose;
 const float tau=6.28318530718;
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 float sq(float x){return x*x;}
 float sat(float x){return clamp(x,0.,1.);}
 `;
 const program=gl.createProgram();
 const vert=head+`
 layout(location=0) in vec2 uv;
 layout(location=1) in vec4 A;
 layout(location=2) in vec4 B;
 layout(location=3) in vec4 C;
 out vec3 world;
 out vec4 st,info;
 flat out vec4 tag;
 `+vertex;
 const frag=head+`
 in vec3 world;
 in vec4 st,info;
 flat in vec4 tag;
 uniform sampler2D stone;
 out vec4 color;
 float grain(vec2 p){return texture(stone,p/256.).r;}
 float rock(vec2 p){return grain(p)*.53+grain(p.yx*3.74)*.31+grain(p*14.3)*.16;}
 float line(float x,float r,float w){return 1.-smoothstep(max(0.,r-w),r+w,abs(x));}
 float dust(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
 vec4 printFilm(vec3 c){
  vec2 q=gl_FragCoord.xy/view.xy-.5;
  return vec4(c*(1.-.46*dot(q,q))+dust()*.014,1.);
 }
 `+fragment;
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc=['view','score','pose','sea','stationBands[0]','reactor','look'].map(k=>gl.getUniformLocation(program,k));
 const tex=gl.createTexture(),noise=new Uint8Array(65536);
 let seed=724;
 for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed>>>24;}
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,noise);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 // One reusable type plate, uploaded only when the message changes.
 const lettering=gl.getUniformLocation(program,'lettering');
 let plate,brush,previous;
 if(lettering){
  plate=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,plate);
  gl.uniform1i(lettering,1);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,96,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.activeTexture(gl.TEXTURE0);
 }
 function setType(text){
  if(!brush){
   const surface=document.createElement('canvas');
   surface.width=1024;surface.height=96;
   brush=surface.getContext('2d');
   brush.font='bold 78px monospace';brush.textAlign='center';brush.fillStyle='white';
  }
  brush.clearRect(0,0,1024,96);
  brush.fillText(text,512,76,1004);
  gl.activeTexture(gl.TEXTURE1);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,brush.canvas);
  gl.activeTexture(gl.TEXTURE0);
  previous=text;
 }
 gl.enable(gl.DEPTH_TEST);
 const batches=grids.map(([x,y,max,,frame])=>{
  const vao=gl.createVertexArray(),buffers=[];
  gl.bindVertexArray(vao);
  function buffer(target,data,usage=gl.STATIC_DRAW){
   const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,usage);return b;
  }
  const points=[],index=[];
  for(let j=0;j<=y;j++)for(let i=0;i<=x;i++){
   points.push(i/x,j/y);
   const k=j*(x+1)+i;
   if(i<x&&j<y)index.push(k,k+1,k+x+1,k+x+1,k+1,k+x+2);
  }
  buffer(gl.ARRAY_BUFFER,new Float32Array(points));
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(index));
  const stride=frame?16:12;
  const data=new Float32Array(max*stride);
  const instances=buffer(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=1;i<=stride/4;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,stride*4,(i-1)*16);gl.vertexAttribDivisor(i,1);
  }
  let count=0;
  return {
   add(x,y,z,w,b0=0,b1=0,b2=0,b3=0,c0=0,c1=0,c2=0,c3=0,roll=0,bank=0,yaw=0,extra=0){
    if(count>=max)throw Error('Limite da malha excedido');
    let j=stride*count++;
    data[j++]=x;data[j++]=y;data[j++]=z;data[j++]=w;
    data[j++]=b0;data[j++]=b1;data[j++]=b2;data[j++]=b3;
    data[j++]=c0;data[j++]=c1;data[j++]=c2;data[j++]=c3;
    if(frame){data[j++]=roll;data[j++]=bank;data[j++]=yaw;data[j]=extra;}
   },
   draw(){
    if(!count)return;
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*stride);
    gl.drawElementsInstanced(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0,count);count=0;
   },
   dispose(){gl.deleteVertexArray(vao);for(const b of buffers)gl.deleteBuffer(b);}
  };
 });
 function lost(e){e.preventDefault();}
 function restored(){state.mesh=null;}
 canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
 state.dispose=()=>{
  canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
  for(const b of batches)b.dispose();
  if(plate)gl.deleteTexture(plate);
  gl.deleteProgram(program);gl.deleteTexture(tex);gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
 function render(p,a,score,pose,sea,bands){
  const scale=Math.min(1,a.shaderScale??1,Math.sqrt(limit/Math.max(1,p.width*p.height)));
  const w=Math.max(1,Math.round(p.width*scale)),h=Math.max(1,Math.round(p.height*scale));
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  gl.viewport(0,0,w,h);gl.clearColor(.02,.025,.04,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(loc[0],w,h,w/h,1/h);gl.uniform4fv(loc[1],score);gl.uniform4fv(loc[2],pose);
  if(loc[3]&&sea)gl.uniform4fv(loc[3],sea);
  if(loc[4]&&bands)gl.uniform1fv(loc[4],bands);
  if(loc[5]&&state.reactor)gl.uniform4fv(loc[5],state.reactor);
  if(loc[6]&&state.look)gl.uniform4fv(loc[6],state.look);
  if(plate&&state.sign?.label&&state.sign.label!==previous)setType(state.sign.label);
  for(let i=0;i<batches.length;i++){
   if(i===lightPass){
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   }
   // A translucent projection can absorb the bright wall behind its lit pixels.
   if(grids[i][3]==='premultiplied')gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   if(grids[i][3]==='multiply')gl.blendFunc(gl.ZERO,gl.SRC_COLOR);
   batches[i].draw();
  }
  if(lightPass<batches.length){gl.depthMask(true);gl.disable(gl.BLEND);}
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 }
 return {batches,render,canvas};
}

// Gates are based on measured rises, never on a forecast beat. Activity
// without an onset can still fill a vessel, or carry us beyond the edge.
function tideSignal(a,state){
 const s=state.ear??={now:0,floor:[0,0,0],weight:0,balance:0,last:-5,armed:true,quiet:0,fire:0,body:0};
 const dt=a.dt===0?0:Math.max(0,Math.min(.1,a.analysisDt??a.dt??0));
 const time=a.analysisTime??s.now+dt;
 if(time<s.now-.2){s.last=time-5;s.floor.fill(0);s.armed=true;}
 s.now=dt?time:s.now;s.dt=dt;s.step=Math.max(0,Math.min(.12,a.dt??dt));
 const bands=a.audioMode==='silence'?[0,0,0]:[a.bass||0,a.mid||0,a.treble||0];
 const [lo,mid,hi]=bands,peak=Math.max(...bands),sum=lo+mid+hi;
 const ease=t=>-Math.expm1(-dt/t);
 const alive=peak>.022&&(a.level==null||a.level>.0001);
 const edge=Math.max(...bands.map((v,i)=>v-s.floor[i]));
 for(let i=0;i<3;i++)s.floor[i]+=(bands[i]-s.floor[i])*ease(.33);
 const flux=Math.min(1,a.rhythm?.onset||0);
 const accent=Math.max(edge,flux*.39);
 if(accent<.041||!alive)s.armed=true;
 s.hit=dt>0&&alive&&s.armed&&accent>.076&&time-s.last>.32;
 s.tone=(hi+.46*mid)/Math.max(.001,sum);
 s.low=lo;s.high=hi;
 // A stationary, nearly flat three-band bed contributes light but cannot
 // mint a sequence of accents. Do not infer instruments or a beat grid.
 const spread=(peak-Math.min(...bands))/Math.max(peak,.001);
 s.diffuse=spread<.135&&flux<.085;
 s.sustain=alive&&!s.diffuse;
 s.spacing=s.hit?Math.min(4,time-s.last):(s.spacing??4);
 if(s.hit){s.armed=false;s.last=time;s.fire=Math.min(1,.34+accent*2.3);}
 s.fire*=Math.exp(-dt/.28);
 s.quiet=alive?0:s.quiet+dt;
 const body=alive?Math.min(1,.72*peak+.28*(a.rhythm?.energy??peak)):0;
 s.body+=(body-s.body)*ease(body>s.body?.12:.65);
 s.weight+=(s.body-s.weight)*ease(1.75);
 if(alive&&dt){
  if(s.center==null)s.balance=s.tone;
  s.balance+=(s.tone-s.balance)*ease(.59);
  s.center??=s.tone;
  s.center+=(s.tone-s.center)*ease(6.4);
 }
 s.contrast=Math.max(-.125,Math.min(.125,s.balance-(s.center??s.balance)));
 return s;
}
