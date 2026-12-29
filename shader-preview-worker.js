// Classic worker, using the same shader renderer and audio envelopes as the stage.
self.window=self;
const version=self.location.search;
importScripts('./stage-color.js'+version,'./music-window.js'+version,'./shader-finish.js'+version,'./chladni.js'+version,'./chladni-3d.js'+version,'./shader-studio.js'+version);
let shader,host;
self.onmessage=({data})=>{
 try{
  if(data.stop){
   shader?.dispose();
   shader=host=null;
   return;
  }
  if(data.canvas){
   const {canvas,width,height,code}=data;
   const drawingContext=canvas.getContext('2d',{alpha:false});
   drawingContext.scale(canvas.width/width,canvas.height/height);
   host={width,height,drawingContext};
   shader=ShaderStudio.compile(code,{stage:true});
  }
  if(shader.contextLost)throw Error('WebGL unavailable');
  data.frame.drawFinishedShader=self.drawFinishedShader;
  shader.draw(host,data.frame);
  self.postMessage(true);
 }catch{
  self.postMessage(false);
 }
};
