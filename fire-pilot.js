// Both backends advance the same 240 x 144 heat field at 30 Hz, then present it
// at the stage resolution. Integer arithmetic keeps the comparison reproducible.
window.createFirePilot = function(preferGPU) {
  const width=240,height=144;
  let backend,disposed=false,ticks=0,accumulator=0,status='WebGL 2';
  const vertexGL='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
  function webgl(){
    const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
    if(!gl)throw Error('WebGL 2 indisponível');
    function program(body){
      const pr=gl.createProgram();
      for(const [kind,src] of [[gl.VERTEX_SHADER,vertexGL],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp int;precision highp usampler2D;uniform usampler2D field;uniform uint tick,fuel;uniform vec2 size;'+body]]){
        const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(pr,sh);gl.deleteShader(sh);
      }
      gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
      return pr;
    }
    const step=program(`out uint heat;void main(){uvec2 p=uvec2(gl_FragCoord.xy);uint n=(p.x*1664525u+tick*1013904223u);n^=n>>16u;
      if(p.y==0u){heat=fuel*(80u+n%176u)/255u;return;}
      int x=clamp(int(p.x)+int(n%3u)-1,0,239);uint h=texelFetch(field,ivec2(x,int(p.y)-1),0).r;heat=h-min(h,1u+n%3u);}`);
    const show=program(`uniform vec2 look;
    out vec4 color;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy/size*vec2(240,144));
      float v=float(texelFetch(field,p,0).r)/255.;
      vec3 c=clamp(vec3(v*3.,(v-.18)*1.6,(v-.65)*3.),0.,1.);
      if(look.x==4.)c=c.bgr*vec3(.55,.94,1.25);
      if(look.x==8.)c*=vec3(1.5,1.12,.65);
      color=vec4(c*look.y,1.);
    }`);
    const look=gl.getUniformLocation(show,'look');
    const textures=[],buffers=[];
    for(let i=0;i<2;i++){
      const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.R32UI,width,height);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      const fb=gl.createFramebuffer();buffers.push(fb);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    }
    const clock=gl.getUniformLocation(step,'tick'),fuel=gl.getUniformLocation(step,'fuel'),size=gl.getUniformLocation(show,'size');
    let front=0;
    return {canvas,step(t,f){gl.useProgram(step);gl.viewport(0,0,width,height);gl.bindTexture(gl.TEXTURE_2D,textures[front]);front^=1;gl.bindFramebuffer(gl.FRAMEBUFFER,buffers[front]);gl.uniform1ui(clock,t);gl.uniform1ui(fuel,f);gl.drawArrays(gl.TRIANGLES,0,3);},
      show(temp,light){gl.useProgram(show);gl.uniform2f(look,temp,light);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,textures[front]);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(size,canvas.width,canvas.height);gl.drawArrays(gl.TRIANGLES,0,3);},
      dispose(){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();}};
  }
  async function webgpu(){
    const adapter=await navigator.gpu?.requestAdapter();if(!adapter)throw Error('Adaptador WebGPU indisponível');
    const device=await adapter.requestDevice();
    const canvas=document.createElement('canvas');
    try{
      const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
      ctx.configure({device,format,alphaMode:'opaque'});
      const module=code=>device.createShaderModule({code});
      const step=await device.createComputePipelineAsync({layout:'auto',compute:{entryPoint:'step',module:module(`
        @group(0) @binding(0) var<storage,read> src:array<u32>;
        @group(0) @binding(1) var<storage,read_write> dst:array<u32>;
        @group(0) @binding(2) var<uniform> params:vec2u;
        @compute @workgroup_size(8,8) fn step(@builtin(global_invocation_id) p:vec3u){
          let i=p.y*240u+p.x;var n=p.x*1664525u+params.x*1013904223u;n^=n>>16u;
          if(p.y==0u){dst[i]=params.y*(80u+n%176u)/255u;return;}
          let x=u32(clamp(i32(p.x)+i32(n%3u)-1,0,239));let h=src[(p.y-1u)*240u+x];dst[i]=h-min(h,1u+n%3u);
        }`)}});
      const display=module(`struct Out{@builtin(position) pos:vec4f,@location(0) uv:vec2f};
        @vertex fn vert(@builtin(vertex_index) i:u32)->Out{let p=vec2f(f32((i<<1u)&2u),f32(i&2u));return Out(vec4f(p*2.-1.,0.,1.),p);}
        @group(0) @binding(0) var<storage,read> field:array<u32>;
        @group(0) @binding(1) var<uniform> look:vec2f;
        @fragment fn frag(in:Out)->@location(0) vec4f{
          let p=vec2u(in.uv*vec2f(240,144));
          let v=f32(field[p.y*240u+p.x])/255.;
          var c=clamp(vec3f(v*3.,(v-.18)*1.6,(v-.65)*3.),vec3f(0),vec3f(1));
          if(look.x==4.){c=c.bgr*vec3f(.55,.94,1.25);}
          if(look.x==8.){c*=vec3f(1.5,1.12,.65);}
          return vec4f(c*look.y,1);
        }`);
      const show=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:display,entryPoint:'vert'},fragment:{module:display,entryPoint:'frag',targets:[{format}]},primitive:{topology:'triangle-list'}});
      const fields=[0,1].map(()=>device.createBuffer({size:width*height*4,usage:GPUBufferUsage.STORAGE}));
      const params=device.createBuffer({size:8,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
      function bind(pipeline,buffers){return device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))});}
      const look=device.createBuffer({size:8,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),tuning=new Float32Array(2);
      const compute=fields.map((f,i)=>bind(step,[f,fields[1-i],params])),render=fields.map(f=>bind(show,[f,look]));
      let front=0;const values=new Uint32Array(2);
      return {canvas,step(t,f){values[0]=t;values[1]=f;device.queue.writeBuffer(params,0,values);const enc=device.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(step);pass.setBindGroup(0,compute[front]);pass.dispatchWorkgroups(30,18);pass.end();device.queue.submit([enc.finish()]);front^=1;},
        show(temp,light){
          tuning[0]=temp;tuning[1]=light;device.queue.writeBuffer(look,0,tuning);
          const enc=device.createCommandEncoder(),pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]});pass.setPipeline(show);pass.setBindGroup(0,render[front]);pass.draw(3);pass.end();device.queue.submit([enc.finish()]);},
        dispose(){canvas.remove();device.destroy();}};
    }catch(error){device.destroy();throw error;}
  }
  backend=webgl();
  if(preferGPU)webgpu().then(next=>{if(disposed){next.dispose();return;}backend.dispose();backend=next;status='WebGPU';ticks=0;}).catch(error=>console.warn('Braseiro usa WebGL 2:',error.message));
  return {draw(p,a){
    const canvas=backend.canvas,w=Math.max(1,Math.round(p.width*a.shaderScale)),h=Math.max(1,Math.round(p.height*a.shaderScale));
    if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
    canvas.dataset.backend=status;accumulator+=Math.min(.1,a.dt);
    const baseFuel=a.presetParams?.emberFuel??80,bassFuel=a.presetParams?.emberBass??175;
    const fuel=Math.min(255,Math.round(baseFuel+bassFuel*Math.min(1,a.bass||0)));
    while(accumulator>=1/30){accumulator-=1/30;backend.step(ticks++,fuel);}
    backend.show((a.presetParams?.model??0)&12,a.presetParams?.flameLight??1);
    if(a.directWebGL)a.presentWebGL(canvas);else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
  },dispose(){disposed=true;backend.dispose();}};
};
