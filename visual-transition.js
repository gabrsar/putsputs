// Preserve independent feedback images while presets crossfade.
(() => {
 let active=null;
 const dispose=record=>{if(!record)return;try{const fn=record.state.dispose;record.state.dispose=null;fn?.();}catch(error){console.warn('Transition cleanup:',error.message);}};
 const surface=canvas=>{const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;return layer;};
 function paint(target,source,alpha=1,clear=true){const c=target.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.filter='none';if(clear){c.fillStyle='#000';c.fillRect(0,0,target.width,target.height);}c.globalAlpha=alpha;c.drawImage(source,0,0,target.width,target.height);c.restore();}
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>x*x*(3-2*x);
 const vertex=`#version 300 es
 void main(){
   vec2 corner=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   gl_Position=vec4(corner*2.-1.,0.,1.);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 uniform sampler2D outgoing,incoming;
 uniform vec2 size;
 uniform float progress;
 out vec4 color;

 // Convert the display RGB textures to Oklab before mixing their colors.
 vec3 toLab(vec3 rgbColor){
   vec3 linear=pow(max(rgbColor,0.),vec3(2.2));
   vec3 lms=mat3(
     .41222147,.21190350,.08830246,
     .53633254,.68069955,.28171884,
     .05144599,.10739696,.62997870
   )*linear;
   return mat3(
     .21045426,1.97799850,.02590404,
     .79361779,-2.42859221,.78277177,
     -.00407205,.45059371,-.80867577
   )*pow(lms,vec3(1./3.));
 }
 vec3 fromLab(vec3 lab){
   vec3 lms=mat3(
     1.,1.,1.,
     .39633778,-.10556135,-.08948418,
     .21580376,-.06385417,-1.29148555
   )*lab;
   vec3 linear=mat3(
     4.07674166,-1.26843800,-.00419609,
     -3.30771159,2.60975740,-.70341861,
     .23096993,-.34131940,1.70761470
   )*(lms*lms*lms);
   return pow(clamp(linear,0.,1.),vec3(1./2.2));
 }
 void main(){
   vec2 uv=gl_FragCoord.xy/size;
   vec3 a=toLab(texture(outgoing,uv).rgb);
   vec3 b=toLab(texture(incoming,uv).rgb);
   vec3 mixed=mix(a,b,progress);
   float chromaA=length(a.yz),chromaB=length(b.yz);
   if(min(chromaA,chromaB)>.001){
     // Follow the shorter hue arc so saturated colors blend without turning gray.
     vec2 hueA=a.yz/chromaA,hueB=b.yz/chromaB;
     float arc=atan(hueA.x*hueB.y-hueA.y*hueB.x,dot(hueA,hueB)+.000001);
     float angle=arc*progress;
     vec2 hue=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*hueA;
     float saturation=mix(chromaA,chromaB,progress);
     mixed.yz=mix(mixed.yz,hue*saturation,smoothstep(.001,.04,min(chromaA,chromaB)));
   }
   color=vec4(fromLab(mixed),1.);
 }
 `;

 function createMixer(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,premultipliedAlpha:false});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);
   gl.compileShader(shader);
   gl.attachShader(program,shader);
   gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   console.warn('Transition shader:',gl.getProgramInfoLog(program));
   gl.deleteProgram(program);
   return null;
  }
  const uniforms=Object.fromEntries(['outgoing','incoming','size','progress']
   .map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.useProgram(program);
  const textures=['outgoing','incoming'].map((name,index)=>{
   const texture=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0+index);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.uniform1i(uniforms[name],index);
   return texture;
  });
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  const sizes=textures.map(()=>({width:0,height:0}));
  function draw(t,x){
   if(gl.isContextLost())return null;
   // Bound compositor cost on high-DPI stages.
   const scale=Math.min(1,Math.sqrt(2073600/(t.canvas.width*t.canvas.height)));
   const w=Math.max(1,Math.round(t.canvas.width*scale)),h=Math.max(1,Math.round(t.canvas.height*scale));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.viewport(0,0,w,h);
   for(const [index,source] of [t.old,t.next].entries()){
    gl.activeTexture(gl.TEXTURE0+index);
    gl.bindTexture(gl.TEXTURE_2D,textures[index]);
    const size=sizes[index];
    if(size.width!==source.width||size.height!==source.height){
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
     size.width=source.width;size.height=source.height;
    }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
   }
   gl.uniform2f(uniforms.size,w,h);
   gl.uniform1f(uniforms.progress,x);
   gl.drawArrays(gl.TRIANGLES,0,3);
   return canvas;
  }
  function releaseFrames(){
   if(sizes.every(size=>size.width===0))return;
   for(const [index,texture] of textures.entries()){
    gl.activeTexture(gl.TEXTURE0+index);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    sizes[index].width=sizes[index].height=0;
   }
   canvas.width=canvas.height=1;
  }
  return {draw,releaseFrames};
 }
 let mixer;
 function composite(t,x,cheap){
  if(x>=1){paint(t.canvas,t.next);return;}
  const weight=ease(x);
  if(!cheap&&mixer===undefined)mixer=createMixer();
  const frame=cheap?null:mixer?.draw(t,weight);
  if(frame){paint(t.canvas,frame);return;}
  paint(t.canvas,t.old);
  paint(t.canvas,t.next,weight,false);
 }
 function finish(){
  if(!active)return;
  dispose(active.previous);
  active.old.width=active.old.height=active.next.width=active.next.height=0;
  active=null;
  mixer?.releaseFrames();
 }
 window.visualTransition={
  get active(){return !!active;},
  begin(canvas,previous){
   if(!canvas?.width||!canvas.height){finish();dispose(previous);return;}
   const old=surface(canvas),next=surface(canvas);
   const interrupted=active?.canvas===canvas;
   paint(old,canvas);
   finish();
   const ctx=next.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,next.width,next.height);
   const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
   active={canvas,old,next,previous,elapsed:0,duration:reducedMotion ? .35 : .82,oldFailed:false,interrupted,oldPainted:interrupted};
  },
  render(p,a,drawCurrent){
   const t=active;if(!t){drawCurrent();return;}
   // A resize is harmless: the independent buffers scale on copy, then follow the new canvas.
   const freezeOutgoing=t.interrupted||a.renderTransitionCheap||t.previous.mode.nativeShader;
   if(!freezeOutgoing||!t.oldPainted){
    paint(t.canvas,t.old);
    if(!t.oldFailed){p.push();try{t.previous.fn(p,a,t.previous.state);}catch(error){t.oldFailed=true;console.warn('Previous preset:',error.message);}finally{p.pop();}}
   }
   if(t.next.width!==t.canvas.width||t.next.height!==t.canvas.height){
    if(!freezeOutgoing){t.old.width=t.canvas.width;t.old.height=t.canvas.height;}
    t.next.width=t.canvas.width;t.next.height=t.canvas.height;
   }
   if(!freezeOutgoing||!t.oldPainted){paint(t.old,t.canvas);t.oldPainted=true;}
   paint(t.canvas,t.next);
   drawCurrent();paint(t.next,t.canvas);
   t.elapsed+=Math.min(.1,Math.max(0,p.deltaTime/1000));
   const x=clamp(t.elapsed/t.duration);
   composite(t,x,a.renderTransitionCheap||t.previous.mode.nativeShader);
   if(x===1)finish();
  },
  recover(){if(!active)return null;const t=active,previous=t.previous;paint(t.canvas,t.old);t.previous=null;finish();return previous;},
  cancel:finish
 };
})();
