// One offscreen warm-up and three small draws. Never read back stage pixels
// or make the main thread wait for the GPU. The owner enforces the deadline.
async function measure(){
 const gl=new OffscreenCanvas(256,144).getContext('webgl2',{alpha:false,depth:false,antialias:false});
 if(!gl)return;
 try{
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const program=gl.createProgram();
  function attach(type,source){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,'#version 300 es\n'+source);
   gl.compileShader(shader);
   gl.attachShader(program,shader);
   gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`void main(){
   gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
  }`);
  attach(gl.FRAGMENT_SHADER,`precision highp float;
  out vec4 color;
  void main(){
   vec3 p=vec3(gl_FragCoord.xy*.007,.32);
   for(int i=0;i<72;i++){
    p=abs(fract(p.yzx*1.85+p.zxy*.86)-.5);
    p=p/max(dot(p,p),.05)+sin(p.zxy*6.28);
   }
   color=vec4(.5+.5*p,1.);
  }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const draw=()=>gl.drawArrays(gl.TRIANGLES,0,3);
  const tick=()=>new Promise(resolve=>setTimeout(resolve,1));
  async function drain(){
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   gl.flush();
   let status;
   do{
    await tick();
    status=gl.clientWaitSync(fence,0,0);
   }while(status===gl.TIMEOUT_EXPIRED);
   gl.deleteSync(fence);
   if(status===gl.WAIT_FAILED||gl.isContextLost())throw Error('GPU unavailable');
  }
  // Include deferred shader compilation in the discarded draw.
  draw();
  await drain();
  if(!timer){
   // A fence includes scheduling overhead. Only trust a clearly slow batch.
   const start=performance.now();
   for(let i=0;i<3;i++)draw();
   await drain();
   const elapsed=performance.now()-start;
   return elapsed>12?elapsed/3:undefined;
  }
  // Measure the whole batch in one query, excluding JavaScript scheduling.
  const query=gl.createQuery();
  gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
  for(let i=0;i<3;i++)draw();
  gl.endQuery(timer.TIME_ELAPSED_EXT);
  gl.flush();
  do{
   await tick();
   if(gl.isContextLost())return;
  }while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE));
  if(gl.getParameter(timer.GPU_DISJOINT_EXT))return;
  const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
  gl.deleteQuery(query);
  return ns/3e6;
 }finally{
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
}
measure().then(ms=>postMessage(ms),()=>postMessage(null));
