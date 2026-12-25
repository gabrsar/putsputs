// Preserve independent feedback images while presets crossfade.
(() => {
 let active=null;
 const dispose=record=>{if(!record)return;try{const fn=record.state.dispose;record.state.dispose=null;fn?.();}catch(error){console.warn('Transition cleanup:',error.message);}};
 const surface=canvas=>{const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;return layer;};
 function paint(target,source,alpha=1,clear=true){const c=target.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.filter='none';if(clear){c.fillStyle='#000';c.fillRect(0,0,target.width,target.height);}c.globalAlpha=alpha;c.drawImage(source,0,0,target.width,target.height);c.restore();}
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>x*x*(3-2*x);
 // Opt in to camera motion only for scenes with a shared depth axis.
 function direction(from='',to='',rhythm={},reduced=false,interrupted=false){
  if(reduced)return {duration:.35};
  const depth=/terrain-history|prism-tunnel|hyperdrive|luminous-corridor|aperture-run|nebula-drift/;
  const radial=/mandala|kaleido|prism-tunnel|fractal-halo/;
  const minimal=/fft-playground/;
  const quiet=interrupted||from===to||minimal.test(from)||minimal.test(to);
  const handoff=!quiet&&depth.test(from)&&depth.test(to);
  const iris=!quiet&&!handoff&&(radial.test(from)||radial.test(to));
  const reveal=!quiet&&!handoff&&!iris&&(depth.test(from)||depth.test(to));
  const base=interrupted ? .68 : quiet ? .92 : handoff ? 1.52 : iris||reveal ? 1.4 : 1.08;
  // Fit the motion to the closest whole number of beats, without delaying input.
  const beat=rhythm.confidence>=.55&&rhythm.bpm>0?60/rhythm.bpm:0;
  const target=base*(1.12-.24*clamp(rhythm.energy??.5));
  const duration=beat?Math.max(target*.85,Math.min(target*1.15,Math.round(target/beat)*beat)):target;
  return {duration,handoff,iris,reveal};
 }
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
 uniform bool reveal, handoff, iris;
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
   vec2 p=uv-.5;
   vec2 from=uv,to=uv;
   float weight=progress;
   if(handoff){
     // Crop within the texture on both sides. Never stretch a clamped border.
     from=.5+p*(1.-.105*progress);
     to=.5+p*(1.-.045*(1.-progress));
     weight=smoothstep(-.085,1.085,progress+.16*p.y);
   }else if(iris){
     vec2 axis=size/length(size);
     float radius=2.*length(p*axis);
     weight=smoothstep(-.31,.31,mix(-.32,1.32,progress)-radius);
   }else if(reveal){
     float field=.5+.35*p.x+.15*p.y+.055*sin(6.*p.y+3.*p.x)+.025*sin(11.*p.x-8.*p.y);
     weight=smoothstep(-.2,.2,mix(-.05,1.05,progress)-field);
   }
   vec3 src=texture(outgoing,from).rgb,dst=texture(incoming,to).rgb;
   if(weight<=0.){color=vec4(src,1.);return;}
   if(weight>=1.){color=vec4(dst,1.);return;}
   vec3 a=toLab(src),b=toLab(dst);
   vec3 mixed=mix(a,b,weight);
   float chromaA=length(a.yz),chromaB=length(b.yz);
   if(min(chromaA,chromaB)>.001){
     // Follow the shorter hue arc so saturated colors blend without turning gray.
     vec2 hueA=a.yz/chromaA,hueB=b.yz/chromaB;
     float arc=atan(hueA.x*hueB.y-hueA.y*hueB.x,dot(hueA,hueB)+.000001);
     float angle=arc*weight;
     vec2 hue=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*hueA;
     float saturation=mix(chromaA,chromaB,weight);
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
  const uniforms=Object.fromEntries(['outgoing','incoming','size','progress','reveal','handoff','iris']
   .map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.useProgram(program);
  const textures=['outgoing','incoming'].map((name,index)=>{
   const texture=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0+index);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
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
    if(index===0&&t.frozen&&t.uploadedOutgoing)continue;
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
   gl.uniform1i(uniforms.iris,t.iris?1:0);
   gl.uniform1i(uniforms.handoff,t.handoff?1:0);
   gl.uniform1i(uniforms.reveal,t.reveal?1:0);
   gl.drawArrays(gl.TRIANGLES,0,3);
   t.uploadedOutgoing=true;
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
 // Prime the full-screen pass on a tiny target, away from the first switch.
 window.requestIdleCallback?.(()=>{
  if(mixer!==undefined||active||document.hidden)return;
  mixer=createMixer();
  if(!mixer)return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2;
  canvas.getContext('2d').fillRect(0,0,2,2);
  mixer.draw({canvas,old:canvas,next:canvas},.5);
  mixer.releaseFrames();
 });
 function composite(t,x,cheap){
  if(x===0){paint(t.canvas,t.old);return;}
  if(x>=1){paint(t.canvas,t.next);return;}
  const weight=ease(x);
  const useMixer=t.handoff||t.reveal||t.iris||!cheap;
  if(useMixer&&mixer===undefined)mixer=createMixer();
  const frame=useMixer?mixer?.draw(t,weight):null;
  if(frame){paint(t.canvas,frame);return;}
  paint(t.canvas,t.old);
  paint(t.canvas,t.next,weight,false);
 }
 function finish(){
  if(!active)return;
  dispose(active.previous);
  active.previous?.releaseHost?.();
  active.old.width=active.old.height=active.next.width=active.next.height=0;
  active=null;
  mixer?.releaseFrames();
 }
 window.visualTransition={
  get active(){return !!active;},
  get canRecover(){return !!active?.previous;},
  capture(canvas,layers=[]){
   const frame=surface(canvas);
   const overlay=layers.some(layer=>layer.classList.contains('direct-webgl-overlay'));
   paint(frame,canvas);
   for(const layer of layers)paint(frame,layer,1,false);
   if(overlay)paint(frame,canvas,1,false);
   return frame;
  },
  begin(canvas,previous,frozen,destination, audio={}){
   if(!canvas?.width||!canvas.height){finish();dispose(previous);return;}
   const old=frozen||surface(canvas),next=surface(canvas);
   const interrupted=!!active;
   if(!frozen)paint(old,canvas);
   finish();
   const ctx=next.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,next.width,next.height);
   const reducedMotion=audio.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
   const demoFade=window.PutsOnboarding?.demoFade;
   const plan=direction(previous.fn?.analyticsPreset,destination,audio.rhythm,reducedMotion,interrupted);
   if(!destination&&frozen&&!reducedMotion)Object.assign(plan,{reveal:true,duration:1.4});
   if(demoFade&&!reducedMotion)Object.assign(plan,{handoff:false,iris:false,reveal:false,duration:demoFade});
   active={canvas,old,next,previous,frozen:!!frozen,...plan,elapsed:0,
    oldFailed:false,interrupted,oldPainted:!!frozen||interrupted};
   active.cheap=!!audio.renderTransitionCheap&&canvas.width*canvas.height>2073600;
   active.animateOutgoing=!!previous.animateOutgoing&&!interrupted;
   if(frozen||interrupted)paint(canvas,old);
  },
  render(p,a,drawCurrent){
   const t=active;if(!t){drawCurrent();return;}
   // A resize is harmless: the independent buffers scale on copy, then follow the new canvas.
   if(a.reducedMotion&&t.elapsed===0){t.iris=t.handoff=t.reveal=false;t.duration=.35;}
   // When both scenes exceed the budget, update the outgoing texture at
   // half cadence, then retire it once the incoming scene dominates.
   if(t.started)t.slow=Math.max(0,(t.slow||0)+(p.deltaTime>26?1:-.5));
   const constrained=t.slow>=4&&t.canvas.width*t.canvas.height>2073600;
   const skip=constrained&&(t.elapsed>t.duration*.78||!t.skip);
   t.skip=skip;
   const liveOutgoing=t.animateOutgoing&&t.started&&!t.oldFailed&&!skip;
   const freezeOutgoing=!liveOutgoing&&(skip||t.frozen||t.interrupted||a.renderTransitionCheap||t.previous.mode.nativeShader);
   if(!freezeOutgoing||!t.oldPainted){
    const outgoingHost=t.previous.host||p;
    paint(outgoingHost.canvas||t.canvas,t.old);
    if(!t.oldFailed){
     outgoingHost.push();
     try{t.previous.fn(outgoingHost,a,t.previous.state);}
     catch(error){t.oldFailed=true;console.warn('Previous preset:',error.message);}
     finally{outgoingHost.pop();}
    }
   }
   if(t.next.width!==t.canvas.width||t.next.height!==t.canvas.height){
    if(!freezeOutgoing){t.old.width=t.canvas.width;t.old.height=t.canvas.height;}
    t.next.width=t.canvas.width;t.next.height=t.canvas.height;
   }
   if((!freezeOutgoing||!t.oldPainted)&&!t.oldFailed){
    paint(t.old,t.previous.host?.canvas||t.canvas);t.oldPainted=true;t.uploadedOutgoing=false;
   }
   paint(t.canvas,t.next);
   drawCurrent();paint(t.next,t.canvas);
   if(t.started||(!t.frozen&&!t.interrupted))t.elapsed+=Math.min(.1,Math.max(0,p.deltaTime/1000));
   t.started=true;
   const x=clamp(t.elapsed/t.duration);
   composite(t,x,t.cheap);
   if(x===1)finish();
  },
  recover(){if(!active)return null;const t=active,previous=t.previous;paint(t.canvas,t.old);t.previous=null;finish();return previous;},
  cancel:finish
 };
})();
