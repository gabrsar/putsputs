// Shared by the page and stage worker. RGB is display-referred sRGB unless
// an existing optical pass explicitly supplies scene-linear radiance.
window.StageColor=(()=>{
 const buffers=new WeakMap();
 const modes={sdr:1,float:2,hdr:3,compat:4};
 const requested=new URLSearchParams(location.search).get('color')||'auto';
 const range=globalThis.matchMedia?.('(dynamic-range: high)');
 let bridge,pending,failed,active;
 function release(){
  if(!bridge)return;
  bridge.canvas.remove();
  bridge.context.unconfigure();
  bridge.device.destroy();
  bridge=null;
 }
 // WebGL float storage alone doesn't opt the compositor into extended range.
 // Use a COPY_DST swap chain only on HDR displays. No CPU pixels or extra
 // fullscreen shader. Verify both the extended mode and the float interop.
 async function prepare(){
  pending=true;
  let device;
  try{
   if(!globalThis.WebGL2RenderingContext?.prototype.drawingBufferStorage)throw Error('No float buffer');
   const adapter=await navigator.gpu?.requestAdapter();
   if(!adapter)throw Error('WebGPU unavailable');
   device=await adapter.requestDevice();
   const canvas=document.createElement('canvas'),context=canvas.getContext('webgpu');
   canvas.width=canvas.height=1;
   device.pushErrorScope('validation');
   context.configure({device,format:'rgba16float',colorSpace:'srgb',toneMapping:{mode:'extended'},
    usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST|GPUTextureUsage.COPY_SRC});
   if(context.getConfiguration?.()?.toneMapping?.mode!=='extended')throw Error('No extended canvas');
   const source=new OffscreenCanvas(1,1);
   const gl=source.getContext('webgl2',{antialias:false,depth:false});
   if(!gl?.drawingBufferStorage||!gl.getExtension('EXT_color_buffer_float'))throw Error('No float buffer');
   gl.drawingBufferStorage(gl.RGBA16F,1,1);
   gl.clearColor(2,.5,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
   const texture=context.getCurrentTexture(),image=source.transferToImageBitmap();
   device.queue.copyExternalImageToTexture({source:image},{texture},[1,1]);
   image.close();gl.getExtension('WEBGL_lose_context')?.loseContext();
   const buffer=device.createBuffer({size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
   const encoder=device.createCommandEncoder();
   encoder.copyTextureToBuffer({texture},{buffer,bytesPerRow:256},[1,1]);
   device.queue.submit([encoder.finish()]);
   await buffer.mapAsync(GPUMapMode.READ);
   const values=new Uint16Array(buffer.getMappedRange());
   const preserved=values[0]===0x4000&&values[1]===0x3800;
   buffer.destroy();
   if(await device.popErrorScope()||!preserved)throw Error('Float transfer failed');
   bridge={canvas,context,device};
   const lost=()=>{if(bridge?.device===device){failed='WebGPU unavailable';release();}};
   device.lost.then(lost);device.addEventListener('uncapturederror',lost);
  }catch(error){failed=error.message;device?.destroy();}
  finally{pending=false;}
 }
 // p5 and the 2D transition host keep SDR transfer semantics. Where
 // supported, a float backing store avoids rounding every alpha blend.
 function canvas2D(){
  if(requested==='compat'||requested==='sdr'||(navigator.deviceMemory??8)<=4)return;
  if(requested!=='float'&&requested!=='hdr'&&!range?.matches&&screen.colorDepth<30)return;
  const canvas=document.createElement('canvas');
  try{
   const ctx=canvas.getContext('2d',{colorType:'float16'});
   if(ctx?.getContextAttributes?.().colorType==='float16')return canvas;
  }catch{}
 }
 function mode(){
  if(requested==='compat'||requested==='sdr'||requested==='float')return modes[requested];
  if(range?.matches||requested==='hdr'){
   if(bridge)return modes.hdr;
   if(!pending&&!failed)prepare();
  }else if(bridge)release();
  // This is a hint for allocating a better buffer, never a panel bit count.
  return range?.matches||globalThis.screen?.colorDepth>=30?modes.float:modes.sdr;
 }
 function configure(gl,a,w,h){
  const target=a?.colorOutput||modes.sdr;
  const extended=target===modes.hdr||target===modes.float;
  let state=buffers.get(gl);
  if(!state){
   state={};
   buffers.set(gl,state);
   gl.canvas.addEventListener?.('webglcontextrestored',()=>buffers.delete(gl));
  }
  const bytes=target===modes.hdr?40:32;
  const want=!!(extended&&a.directWebGL&&a.shaderTier!==0&&
   (!a.renderBudgetBytes||w*h*bytes<=a.renderBudgetBytes));
  if(state.want!==want){
   state.want=want;
   if(want&&state.supported===undefined)state.supported=!!(gl.drawingBufferStorage&&
    gl.getContextAttributes()?.alpha&&gl.getExtension('EXT_color_buffer_float'));
   if(state.supported){
    try{gl.drawingBufferStorage(want?gl.RGBA16F:gl.RGBA8,w,h);}
    catch{state.supported=false;}
    state.float=gl.drawingBufferFormat===gl.RGBA16F;
    // Chrome can keep the previous 8-bit snapshot provider after a format
    // switch. Recreate it once or drawImage/WebGPU silently clips at white.
    gl.canvas.width=w;
   }
  }
  const output=state.float&&want?target:target===modes.compat?modes.compat:modes.sdr;
  gl.canvas.colorOutput=output;
  return output;
 }
 function present(source){
  let canvas=source;
  if(source.colorOutput===modes.hdr&&bridge){
   const b=bridge;
   try{
    const {width,height}=source;
    if(b.canvas.width!==width)b.canvas.width=width;
    if(b.canvas.height!==height)b.canvas.height=height;
    if(b.source!==source||!source.colorSequence||source.colorSequence!==b.sequence){
     b.device.queue.copyExternalImageToTexture({source},{texture:b.context.getCurrentTexture(),premultipliedAlpha:true},[width,height]);
     b.source=source;b.sequence=source.colorSequence;
    }
    canvas=b.canvas;
    if(canvas.style.filter!==source.style.filter)canvas.style.filter=source.style.filter;
   }catch(error){failed=error.message;release();}
  }
  if(active!==canvas){
   active?.remove();
   active=canvas;
  }
  return canvas;
 }
 function reset(){
  active=null;
  if(bridge?.source){
   bridge.source=null;
   bridge.canvas.width=bridge.canvas.height=1;
  }
 }
 function diagnostics(){
  const direct=active?.isConnected,extended=direct&&active===bridge?.canvas;
  const source=extended?bridge.source:direct?active:null;
  const code=source?.colorOutput;
  const host=!direct&&document.querySelector('#stage canvas:not([hidden])');
  const backing=host&&host.getContext('2d')?.getContextAttributes?.()?.colorType;
  return {requested,highRange:!!range?.matches,extended:!!extended,space:'srgb',
   buffer:code===2||code===3?'RGBA16F':code?'RGBA8':backing||'unmanaged',
   internal:source?.colorInternal,curve:source?.colorCurve,dither:code===1&&source.colorCurve!=='native',
   physicalBits:null,reason:failed||(pending?'probing':!code?'outside shared output':
    !extended&&(range?.matches||requested==='hdr'||requested==='float'&&code!==2)?'SDR override, budget or format':'')};
 }
 // Only use this on the final write. A fixed sub-LSB offset preserves black,
 // white and exact 8-bit swatches without temporal noise on paused frames.
 const glsl=`
 uniform int ppOutputMode;
 highp vec3 ppOutputColor(highp vec3 rgb){
  if(ppOutputMode==3){
   highp vec3 over=max(rgb-1.,vec3(0.));
   return clamp(rgb,0.,1.)+.65*over/(.65+over);
  }
  if(ppOutputMode==1){
   highp float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   rgb+=noise/255.;
  }
  return clamp(rgb,0.,1.);
 }`;
 // Instrument the single-output GLSL ES template without changing saved code,
 // shader line numbers, intermediate data passes or multi-target programs.
 function fragment(source){
  const plain=source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,m=>' '.repeat(m.length));
  const outputs=[...plain.matchAll(/(?:^|(?<=;))\s*(?:layout\s*\([^)]*\)\s*)?out\s+(?:(?:lowp|mediump|highp)\s+)?vec4\s+(\w+)\s*;/gm)];
  const mains=/\bvoid\s+(main)\s*\(\s*(?:void\s*)?\)\s*\{/g;
  // A combined vertex/fragment source can have a vertex main before 'out'.
  mains.lastIndex=outputs[0]?.index??0;
  const main=mains.exec(plain);
  if(outputs.length!==1||!main||mains.exec(plain)||/\bpp(?:OutputMode|OutputColor|StageMain)\b/.test(source))return source;
  const start=main.index+main[0].indexOf('main'),name=outputs[0][1];
  return source.slice(0,start)+'ppStageMain'+source.slice(start+4)+'\n'+glsl+
   '\nvoid main(){ppStageMain();if(ppOutputMode!=0)'+name+'=vec4(ppOutputColor('+name+'.rgb),1.);}';
 }
 return {mode,configure,present,reset,diagnostics,glsl,fragment,canvas2D};
})();
