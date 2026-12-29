// One independent GL device per stage worker. The two sides of a transition
// can own different scenes, but neither ever has more than one pending draw.
self.window=self;
const version=self.location.search;
importScripts('./stage-color.js'+version,'./music-window.js'+version,'./shader-finish.js'+version,'./shader-studio.js'+version);
let geometryReady=false,wireReady=false,sandReady=false;
const scenes=new Map();
let output;
function present(canvas){output=canvas;}
self.onmessage=async({data})=>{
 const {id,op}=data;
 try{
  if(op==='open'){
   scenes.set(id,null);
   if(!wireReady&&(data.kind==='wire'||data.kind==='peaks')){
    importScripts('./wireframe.js'+version);wireReady=true;
   }
   if(!sandReady&&/\biSandBed\b/.test(data.code)){
    importScripts('./chladni.js'+version,'./chladni-3d.js'+version);sandReady=true;
   }
   if(data.kind&&!geometryReady){
    importScripts('./geometry-worker.js'+version);
    geometryReady=true;
   }
   const shader=data.kind?openGeometry(data):await ShaderStudio.compile(data.code,{stage:true,background:!!data.warm,measure:!data.warm,isCurrent:()=>scenes.has(id)});
   if(!shader){
    scenes.delete(id);self.postMessage({id,op:'skipped'});return;
   }
   if(!scenes.has(id)){shader.dispose();return;}
   scenes.set(id,shader);
   self.postMessage({id,op,initialPixels:shader.initialPixels,textureLimit:shader.textureLimit,stats:ShaderStudio.stageStats()});
   return;
  }
  const shader=scenes.get(id);
  if(op==='close'){
   shader?.dispose();scenes.delete(id);return;
  }
  if(shader?.contextLost)throw Error('WebGL context lost');
  if(!shader)throw Error('WebGL unavailable');
  const started=performance.now();
  const {frame,values,uniforms}=data;
  if(data.reuseAudio){
   const block=shader.audioBlock;
   frame.spectrum=block.spectrum;frame.waveform=block.waveform;
   if(frame.stereo){frame.stereo.left=block.left;frame.stereo.right=block.right;}
  }else if(data.cacheAudio){
   const block=shader.audioBlock??={};
   block.spectrum=frame.spectrum;block.waveform=frame.waveform;
   block.left=frame.stereo?.left;block.right=frame.stereo?.right;
  }
  if(values)for(let i=0;i<values.length;i++)shader.set(shader.sliders[i],values[i]);
  if(uniforms)for(const [name,value] of uniforms)shader.setUniform(name,value);
  frame.directWebGL=true;
  frame.presentWebGL=present;
  frame.drawFinishedShader=self.drawFinishedShader;
  output=null;
  shader.draw(data,frame);
  if(shader.contextLost)throw Error('WebGL context lost');
  if(!output)throw Error('Frame unavailable');
  const bitmap=output.transferToImageBitmap();
  self.postMessage({id,op,bitmap,colorOutput:output.colorOutput,colorInternal:output.colorInternal,colorCurve:output.colorCurve,...shader.details?.(),filter:shader.screenFilter,cpu:performance.now()-started,gpu:shader.gpuFrameMs},[bitmap]);
 }catch(error){
  if(op==='open')scenes.delete(id);
  // An invalid edit should leave the currently playing scene untouched.
  const invalid=!data.kind&&op==='open'&&error.message!=='WebGL 2 indisponível.';
  self.postMessage({id,op:invalid?'compile-error':'error',reason:error.message});
 }
};
