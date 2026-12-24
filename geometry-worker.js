// Worker-side host for the same built-in preset functions used in the editor.
function openGeometry(data){
 const terrain=data.kind==='terrain',iris=data.kind==='iris',wire=data.kind==='wire';
 const directions={arrowleft:1,arrowright:2,arrowdown:4,arrowup:8,enter:16};
 const state={},host={};
 const elementPalette=ShaderStudio.createElementPalette(data.code);
 const draw=wire?Wireframe.draw:new Function('p','a','s',data.code);
 let canvas,latest,first=true,shape;
 if(terrain){
  state.preparing=true;
  const {width,height,seed,time,visualHistory}=data.initial;
  draw({width,height},{seed,time,visualHistory},state);
  state.preparing=false;
 }else if(!iris){
  state.orbitalGPU=wire;
  canvas=new OffscreenCanvas(1,1);
  host.drawingContext=canvas.getContext('2d');
  if(!host.drawingContext)throw Error('Canvas 2D unavailable');
 }
 return {
  screenFilter:'',
  get contextLost(){
   const gl=state.g?.drawingContext??state.route?.surface?.gl??state.route?.iris?.surface.gl;
   return gl?.isContextLost()??false;
  },
  get gpuFrameMs(){return state.gpuFrameMs;},
  dispose(){state.dispose?.();},
  draw({width,height},frame){
   host.width=width;host.height=height;
   frame.elementHue=elementPalette(frame);
   if(iris){
    frame.keyboard={pressed:key=>!!(frame.keys&directions[key.toLowerCase()]),
     down:key=>key==='KeyF'&&frame.fire};
   }
   if(terrain||iris){draw(host,frame,state);return;}
   const density=frame.pixelDensity??1;
   const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   const ctx=host.drawingContext;
   ctx.setTransform(density,0,0,density,0,0);
   ctx.save();draw(host,frame,state);ctx.restore();
   frame.presentWebGL(canvas);
  },
  details(){
   if(!terrain&&!wire)return;
   if(!terrain){
    if(shape===state.mesh)return {renderStats:state.renderStats};
    shape=state.mesh;
    return {renderStats:state.renderStats,mesh:{shape:state.shape,vertices:shape.vertices.length}};
   }
   // Transfer historical rows once and then only new strips (12 Hz).
   const last=state.rows.at(-1);
   const rows=first?state.rows:last!==latest?[last]:null;
   first=false;latest=last;
   return {rows,rowCount:state.rows.length,renderStats:state.renderStats};
  }
 };
}
