(() => {
 const vertex = `#version 300 es
 void main() {
   vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
   gl_Position=vec4(corner*2.-1.,0.,1.);
 }`;
 const outputGLSL=window.StageColor?.glsl??`
 uniform int ppOutputMode;
 vec3 ppOutputColor(vec3 rgb){return clamp(rgb,0.,1.);}`;
 const fragment = `#version 300 es
 precision highp float;
 precision highp sampler2D;
 ${outputGLSL}
 uniform sampler2D scene;
 uniform int quality;
 uniform vec3 grade;
 uniform float bloom, contrast;
 out vec4 outputColor;
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 // Keep the existing bloom below the knee. Boost only near-saturated emitters.
 vec3 highlight(vec3 c){
   float peak=max(c.r,max(c.g,c.b));
   return c*(smoothstep(.43,.91,peak)+1.15*smoothstep(.76,1.,peak));
 }
 // Legacy grades expect normalized display RGB. Preserve excess light
 // separately so it cannot invert contrast or feed back into the bloom.
 vec3 sampleScene(vec2 uv){return clamp(texture(scene,uv).rgb,0.,1.);}
 void main() {
   vec2 pixel=1./vec2(textureSize(scene,0));
   vec2 uv=gl_FragCoord.xy*pixel;
   vec3 source=texture(scene,uv).rgb;
   vec3 center=clamp(source,0.,1.);
   vec3 base=center,glow=vec3(0.);
   if(quality>=2){
     vec3 left=sampleScene(uv-vec2(pixel.x,0.));
     vec3 right=sampleScene(uv+vec2(pixel.x,0.));
     vec3 up=sampleScene(uv+vec2(0.,pixel.y));
     vec3 down=sampleScene(uv-vec2(0.,pixel.y));
     float horizontal=abs(luma(left)-luma(right));
     float vertical=abs(luma(up)-luma(down));
     vec3 across=horizontal>vertical?(left+right)*.5:(up+down)*.5;
     base=mix(center,across,.18*smoothstep(.05,.34,max(horizontal,vertical)));
     glow=highlight(center)*(.16*smoothstep(.76,1.,max(center.r,max(center.g,center.b))));
     glow+=(highlight(left)+highlight(right)+highlight(up)+highlight(down))*.11;
     if(quality>=3){
       vec2 radius=max(vec2(1.),min(1./pixel.x,1./pixel.y)*.004)*pixel;
       glow+=(highlight(sampleScene(uv+radius))+highlight(sampleScene(uv-radius))
            +highlight(sampleScene(uv+radius*vec2(-1.,1.)))
            +highlight(sampleScene(uv+radius*vec2(1.,-1.))))*.10;
     }
   }
   base*=grade;
   float light=luma(base);
   base+=base*(light-.35)*contrast*(1.-light);
   vec3 finished=base+(1.-base)*glow*bloom;
   if(ppOutputMode==3)finished+=max(source-1.,vec3(0.))*grade;
   outputColor=vec4(ppOutputColor(finished),1.);
 }`;

 // Exposure, temperature, bloom and contrast are bounded per material.
 const looks={
  'aurora':[.065,.052,.24,.12],
  'cloud-creatures':[.045,.035,.17,.14],
  'couch-velvet-waves':[.040,.045,.14,.16],
  'hyperdrive':[.06,.028,.25,.11],
  'negroni-amber':[.035,.024,.14,.13],
  'prism-tunnel':[.065,.034,.26,.10],
  'shader-aperture-run':[.036,.024,.14,.09],
  'shader-bulb-atlas':[.049,.042,.15,.14],
  'shader-club-fog':[.075,.041,.32,.08],
  'shader-fire':[.048,.026,.18,.08],
  'shader-laser':[.068,.043,.28,.06],
  'shader-luminous-corridor':[.052,.034,.21,.12],
  'shader-nebula-drift':[.045,.052,.16,.04],
  'shader-neon-district':[.039,.032,.10,.11],
  'shader-octogram':[.063,.039,.20,.12],
  'shader-ruin-flight':[.034,.026,.10,.13],
  'shader-tunnel':[.047,.033,.20,.10],
  'shader-warp-stars':[.046,.037,.22,.04],
 };
 const clamp=value=>Math.max(0,Math.min(1,value));
 function valueNoise(position,seed){
  const index=Math.floor(position),fraction=position-index;
  const hash=i=>{
   const value=Math.sin(i*127.1+seed*.013)*43758.5453;
   return (value-Math.floor(value))*2-1;
  };
  const blend=fraction*fraction*(3-2*fraction);
  return hash(index)*(1-blend)+hash(index+1)*blend;
 }
 function setLook(gl,finish,a,name,quality,state){
  const [exposure,tint,glow,contrast]=looks[name]??[0,0,.18,.08];
  const rhythm=a?.rhythm,dt=Math.min(.1,Math.max(0,a?.analysisDt??a?.dt??1/60));
  const energy=clamp(rhythm?.energy??a?.music?.energy??0);
  const center=clamp(a?.music?.spectralCenter??.5);
  state.energy=(state.energy??0)+(energy-(state.energy??0))*(1-Math.exp(-dt/1.25));
  state.center=(state.center??.5)+(center-(state.center??.5))*(1-Math.exp(-dt/2.8));
  const time=a?.time??0,seed=a?.seed??1337;
  const tempo=clamp(rhythm?.confidence??0)*(rhythm?.energyTrend??0);
  const warmth=tint*(valueNoise(time*.047,seed+47)*.70+(state.center-.5)*.6);
  const light=1+exposure*(valueNoise(time*.083,seed)*.5+state.energy*.65+tempo*.12);
  const u=finish.uniforms;
  if(finish.quality!==quality){
   gl.uniform1i(u.quality,quality);
   finish.quality=quality;
  }
  gl.uniform3f(u.grade,light*(1+warmth),light,light*(1-warmth));
  gl.uniform1f(u.bloom,glow*(.83+state.energy*.34));
  if(finish.contrast!==contrast){
   gl.uniform1f(u.contrast,contrast);
   finish.contrast=contrast;
  }
 }

 // HDR profiles: transfer curve, barrel, lateral color (px at 2160p), sagittal blur,
 // bloom, red halation, diffraction, highlight threshold in scene units.
 const lenses={
  'shader-symbol-rain':   [2,0,.24,.16,.105,.004,.035,.85],
  'shader-space-grid':    [2,0,.26,.35,.21,.014,0,.30],
  'shader-space-planes':  [2,0,.32,.45,.27,.008,0,.39],
  'shader-space-ring':    [2,0,.56,.32,.24,.03,.16,.42],
  'shader-bulb-atlas':    [2,.003,.88,.42,.26,.04,.08,.34],
  'shader-club-fog':      [2,.006,1.12,.75,.42,.018,0,.23],
  'shader-octogram':      [2,.008,.95,.64,.28,.014,.28,.28],
  'shader-menger':        [3,.002,.55,.6,.085,.012,0,.72],
  'shader-opal':          [0,.001,1.6,.65,.21,.025,.19,.60],
  'shader-laser':         [2,.004,1.5,.85,.46,.025,.35,.32],
  'shader-tunnel':        [2,.032,1.15,1.6,.20,.035,.075,.37]
 };
 const reduceHDR=`#version 300 es
 precision highp float;
 uniform highp sampler2D src;
 uniform vec2 size;
 uniform float threshold,diffraction,streak;
 out vec4 result;
 void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 d=.72/vec2(textureSize(src,0));
  vec3 c=(texture(src,uv+d).rgb+texture(src,uv-d).rgb+
          texture(src,uv+vec2(d.x,-d.y)).rgb+texture(src,uv+vec2(-d.x,d.y)).rgb)*.25;
  if(threshold>0.){
   float peak=max(c.r,max(c.g,c.b));
   c*=smoothstep(threshold*.35,threshold*1.45,peak)/(1.+peak*.28);
  }
  if(diffraction>0.){
   // Four short diffraction rays. Sample only the reduced highlight buffers.
   vec2 d=1./vec2(textureSize(src,0));
   vec3 rays=vec3(0.);
   for(int i=1;i<=4;i++){
    vec2 offset=d*float(i*i);
    rays+=(texture(src,uv+vec2(offset.x,0)).rgb+
           texture(src,uv-vec2(offset.x,0)).rgb+
           texture(src,uv+vec2(0,offset.y)).rgb+
           texture(src,uv-vec2(0,offset.y)).rgb)/float(i);
   }
   // A horizontal flare fed by the same quarter-resolution highlights.
   if(streak>0.){
    for(int j=1;j<=5;j++){
     float t=float(j);
     vec2 x=vec2(d.x*t*t*1.65,0.);
     rays+=streak*(texture(src,uv+x).rgb+texture(src,uv-x).rgb)*vec3(.52,.84,1.)/t;
    }
   }
   c+=rays*(.12*diffraction);
  }
  result=vec4(c,1.);
 }`;
 const compositeHDR=`#version 300 es
 precision highp float;
 precision highp sampler2D;
 ${outputGLSL}
 uniform sampler2D scene,nearGlow,mediumGlow,farGlow,haze;
 uniform vec4 lens;
 uniform vec2 scatter;
 uniform bool useDepth;
 // Alpha carries a signed circle of confusion in the two depth-aware scenes.
 // Reject samples from the opposite side of a silhouette.
 vec3 defocus(vec2 uv,vec2 size,vec4 center){
  // Keep focus visible when adaptive resolution would shrink it below a texel.
  float radius=abs(center.a)*max(1.65,min(size.x,size.y)/2160.*3.6);
  if(radius<.32)return center.rgb;
  vec3 sum=center.rgb;float total=1.;
  for(int i=0;i<8;i++){
   float theta=float(i)*2.399963;
   vec2 disk=vec2(cos(theta),sin(theta))*sqrt((float(i)+.5)/8.);
   vec4 tap=texture(scene,uv+disk*radius/size);
   float weight=1.-smoothstep(.10,.43,abs(tap.a-center.a));
   // Keep defocused point highlights round without changing flat-field gain.
   float bright=max(tap.r,max(tap.g,tap.b));
   weight*=1.+.55*smoothstep(.35,1.6,bright);
   sum+=tap.rgb*weight;total+=weight;
  }
  return sum/total;
 }
 out vec4 result;
 vec3 displayColor(vec3 c){
  if(lens.x>2.5)return sqrt(c/(1.+max(c-.80,vec3(0.))));
  if(lens.x<.5){
   float peak=max(.70,max(c.r,max(c.g,c.b)));
   return sqrt(c*((.70+.30*(1.-exp(-3.3333*(peak-.70))))/peak));
  }
  if(lens.x<1.5)return pow(c/(1.+c),vec3(.47));
  return 1.-exp(-c);
 }
 void main(){
  vec2 size=vec2(textureSize(scene,0)),uv=gl_FragCoord.xy/size;
  vec2 p=uv-.5;
  float r2=2.*dot(p,p);
  uv=.5+p*(1.-lens.y*r2);
  vec2 radial=2.*p*r2*min(size.x,size.y)/2160.;
  vec2 shift=radial*lens.z/size;
  vec2 tangent=vec2(-radial.y,radial.x)*lens.w/size;
  vec4 sampleCenter=texture(scene,uv);
  vec3 c=sampleCenter.rgb;
  c.rb=mix(c.rb,vec2(texture(scene,uv+shift).r,texture(scene,uv-shift).b),.68);
  c=mix(c,.5*(texture(scene,uv+tangent).rgb+texture(scene,uv-tangent).rgb),.38);
  if(useDepth)c=mix(c,defocus(uv,size,sampleCenter),smoothstep(.015,.28,abs(sampleCenter.a)));
  c=max(c,vec3(0.));
  vec3 wide=texture(farGlow,uv).rgb*.56+texture(haze,uv).rgb*.44;
  vec3 glow=texture(nearGlow,uv).rgb*.28+texture(mediumGlow,uv).rgb*.34+wide*.38;
  vec3 bleed=vec3(1.,.20,.045)*dot(wide,vec3(.42,.46,.12))*scatter.y;
  vec3 radiance=c+glow*scatter.x+bleed;
  vec3 color=displayColor(radiance);
  if(ppOutputMode==3){
   float peak=max(radiance.r,max(radiance.g,radiance.b));
   color*=1.+.55*max(peak-1.,0.)/(1.+peak);
  }
  result=vec4(ppOutputColor(color),1.);
 }`;

 function makeLens(surface){
  const {gl}=surface;
  if(!gl.getExtension('EXT_color_buffer_float'))return null;
  const hdr=gl.getUniformLocation(surface.program,'iLensHDR');
  if(hdr===null)return null;
  const reduce=createProgram(gl,reduceHDR),compose=createProgram(gl,compositeHDR);
  if(!reduce||!compose){
   gl.deleteProgram(reduce);gl.deleteProgram(compose);return null;
  }
  const uniforms=(program,keys)=>Object.fromEntries(keys.map(k=>[k,gl.getUniformLocation(program,k)]));
  const down=uniforms(reduce,['src','size','threshold','diffraction','streak']);
  const up=uniforms(compose,['scene','nearGlow','mediumGlow','farGlow','haze','lens','scatter','useDepth','ppOutputMode']);
  const layers=['scene','nearGlow','mediumGlow','farGlow','haze'].map(key=>{
   const texture=gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   return {texture,framebuffer:gl.createFramebuffer(),location:up[key]};
  });
  return {hdr,layers,reduce,compose,down,up,pulse:0,width:0,height:0};
 }
 function drawLens(surface,width,height,a,name,profile,drawScene){
  const {gl}=surface;
  // A user edit can retain @optics while removing HDR support. That
  // program must not disable or inherit the other scene's HDR pipeline.
  if(surface.pool){
   if(surface.hdr===undefined)surface.hdr=gl.getUniformLocation(surface.program,'iLensHDR');
   if(surface.hdr===null)return false;
  }
  gl.activeTexture(gl.TEXTURE0+7);
  const pool=surface.pool??surface;
  if(pool.lens===undefined)pool.lens=makeLens(surface);
  const fx=pool.lens;
  if(!fx){gl.activeTexture(gl.TEXTURE0);return false;}
  // Only the render targets and post programs are shared. The musical
  // envelope and the HDR uniform belong to the scene being drawn.
  if(surface.pool){
   fx.hdr=surface.hdr;
   fx.pulse=surface.pulse??0;
  }
  const {layers,down,up}=fx;
  // The rain shader already draws its narrow halos at full resolution.
  const compact=!!a.compactBloom||(name==='shader-symbol-rain'&&width*height>=1920*1080);
  if(fx.width!==width||fx.height!==height||fx.compact!==compact){
   let w=width,h=height;
   for(const layer of layers){
    // Only resize the glow pyramid when pressure changes. Keep the HDR
    // scene at its native resolution and preserve its existing storage.
    if(layer===layers[1]&&compact){w=Math.max(1,w>>1);h=Math.max(1,h>>1);}
    if(layer.w===w&&layer.h===h){w=Math.max(1,w>>1);h=Math.max(1,h>>1);continue;}
    layer.w=w;layer.h=h;
    gl.bindTexture(gl.TEXTURE_2D,layer.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,layer.texture,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);
     for(const l of layers){gl.deleteTexture(l.texture);gl.deleteFramebuffer(l.framebuffer);}
     gl.deleteProgram(fx.reduce);gl.deleteProgram(fx.compose);
     pool.lens=null;gl.activeTexture(gl.TEXTURE0);return false;
    }
    w=Math.max(1,w>>1);h=Math.max(1,h>>1);
   }
   fx.width=width;fx.height=height;fx.compact=compact;fx.history=null;
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,layers[0].framebuffer);
  gl.uniform1i(fx.hdr,1);
  drawScene(false,layers[0].framebuffer);
  gl.useProgram(surface.program);
  gl.uniform1i(fx.hdr,0);
  const [curve,warp,color,blur,bloom,red,rays]=profile;
  const dt=Math.min(.1,Math.max(0,a.analysisDt??a.dt??1/60));
  const crest=clamp(((a.input?.crestDb??6)-6)/12);
  const hit=a.reducedMotion?0:clamp((a.rhythm?.beatPulse??0)*.55+(a.rhythm?.onset??0)*(.55+.45*crest));
  fx.pulse+=(hit-fx.pulse)*-Math.expm1(-dt/(hit>fx.pulse?.024:.26));
  if(surface.pool)surface.pulse=fx.pulse;
  gl.useProgram(fx.reduce);
  gl.activeTexture(gl.TEXTURE0+7);
  if(!fx.samplersReady)gl.uniform1i(down.src,7);
  const streak=name==='shader-laser'?1.6+clamp(a.stereo?.width??0):0;
  if(fx.streak!==streak){
   gl.uniform1f(down.streak,streak);
   fx.streak=streak;
  }
  // Only the two broadest glow layers are eligible for one frame of reuse.
  // Never borrow another model's light, even on the shared transition device.
  const model=a.presetParams?.model??0;
  const reuse=a.temporalBloom&&fx.history===surface&&fx.lastModel===model&&
   hit<.18&&dt>0&&dt<.025&&a.time>=fx.lastTime&&a.time-fx.lastTime<.05&&
   Math.abs((a.level??0)-fx.lastLevel)<.06;
  fx.history=a.temporalBloom&&!reuse?surface:null;
  fx.lastModel=model;fx.lastTime=a.time;fx.lastLevel=a.level??0;
  for(let i=1;i<(reuse?3:layers.length);i++){
   const {w,h,framebuffer}=layers[i];
   gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
   gl.viewport(0,0,w,h);
   gl.bindTexture(gl.TEXTURE_2D,layers[i-1].texture);
   gl.uniform2f(down.size,w,h);
   gl.uniform1f(down.diffraction,i===3?rays*(1+.55*fx.pulse):0);
   gl.uniform1f(down.threshold,i===1?profile[7]:0);
   gl.drawArrays(gl.TRIANGLES,0,3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,width,height);
  gl.useProgram(fx.compose);
  if(!fx.samplersReady){
   for(let i=0;i<layers.length;i++)gl.uniform1i(layers[i].location,7+i);
   fx.samplersReady=true;
  }
  for(let i=0;i<layers.length;i++){
   gl.activeTexture(gl.TEXTURE0+7+i);
   gl.bindTexture(gl.TEXTURE_2D,layers[i].texture);
  }
  if(fx.output!==surface.output){
   gl.uniform1i(up.ppOutputMode,surface.output);
   fx.output=surface.output;
  }
  if(gl.canvas){gl.canvas.colorInternal='RGBA16F';gl.canvas.colorCurve='optical';}
  const useDepth=curve===0||curve===3?1:0;
  if(fx.useDepth!==useDepth){
   gl.uniform1i(up.useDepth,useDepth);
   fx.useDepth=useDepth;
  }
  gl.uniform4f(up.lens,curve,warp,color*(1+.23*fx.pulse),blur);
  gl.uniform2f(up.scatter,bloom*(1+.18*fx.pulse),red);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.activeTexture(gl.TEXTURE0);
  return true;
 }

 function createProgram(gl,fragment) {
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
   gl.deleteProgram(program);
   return null;
  }
  return program;
 }
 function createFinish(gl){
  const program=createProgram(gl,fragment);
  if(!program)return null;
  const texture=gl.createTexture(), framebuffer=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const uniforms=Object.fromEntries(['scene','quality','grade','bloom','contrast','ppOutputMode']
   .map(name=>[name,gl.getUniformLocation(program,name)]));
  return {program,texture,framebuffer,uniforms,width:0,height:0};
 }

 function releaseLens(gl,pool){
  const {lens}=pool;
  if(lens){
   for(const layer of lens.layers){
    gl.deleteFramebuffer(layer.framebuffer);gl.deleteTexture(layer.texture);
   }
   gl.deleteProgram(lens.reduce);gl.deleteProgram(lens.compose);
  }
  pool.lens=undefined;
 }
 function releaseFinish(gl,pool){
  const {finish}=pool;
  if(finish){
   if(finish.depth)gl.deleteRenderbuffer(finish.depth);
   gl.deleteProgram(finish.program);gl.deleteTexture(finish.texture);
   gl.deleteFramebuffer(finish.framebuffer);
  }
  pool.finish=undefined;
 }
 window.releaseShaderPost=(gl,pool)=>{
  releaseLens(gl,pool);releaseFinish(gl,pool);
 };
 window.drawFinishedShader=(surface,width,height,a,name)=>{
  const {gl}=surface;
  if(surface.outputMode==null)surface.output=window.StageColor?.configure(gl,a,width,height)??1;
  if(gl.canvas){gl.canvas.colorInternal='fragment';gl.canvas.colorCurve='display';}
  const drawScene=(direct=false,target=null)=>{
   if(direct&&surface.outputMode!=null)gl.uniform1i(surface.outputMode,surface.output);
   else if(direct&&gl.canvas)gl.canvas.colorCurve='native';
   if(surface.renderScene)surface.renderScene(target);else gl.drawArrays(gl.TRIANGLES,0,3);
  };
  const quality=a?.shaderTier??3;
  const pool=surface.pool??surface,profile=lenses[name];
  const useLens=profile&&quality>=3;
  const useFinish=!useLens&&quality>0&&(!profile||profile[0]===2&&!name.startsWith('shader-space-'));
  if(!useLens&&pool.lens)pool.lens.history=null;
  // Do not evict between two sides of a transition or on a short probe.
  if(a?.renderBudgetBytes){
   const {lens,finish}=pool,threshold=a.renderBudgetBytes/4;
   if(lens&&lens.width*lens.height*10>threshold){
    lens.idle=useLens?0:(lens.idle||0)+1;
    if(lens.idle>60)releaseLens(gl,pool);
   }
   if(finish&&finish.width*finish.height*((finish.float?8:4)+(finish.depth?2:0))>threshold){
    finish.idle=useFinish?0:(finish.idle||0)+1;
    if(finish.idle>60)releaseFinish(gl,pool);
   }
  }
  if(quality===0){drawScene(true);return;}
  if(profile&&quality>=3&&drawLens(surface,width,height,a,name,profile,drawScene))return;
  if(profile&&(profile[0]!==2||name.startsWith('shader-space-'))){drawScene(true);return;}
  const finishUnit=gl.TEXTURE0+7;
  if(pool.finish===undefined){
   gl.activeTexture(finishUnit);
   pool.finish=createFinish(gl);
   gl.activeTexture(gl.TEXTURE0);
  }
  const finish=pool.finish;
  if(!finish){drawScene(true);return;}
  const {program,texture,framebuffer}=finish;
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
  const wantFloat=quality>=2&&surface.output!==4&&!finish.rejected&&
   (!a?.renderBudgetBytes||width*height*32<=a.renderBudgetBytes)&&
   (finish.supported??=!!gl.getExtension('EXT_color_buffer_float'));
  if(width!==finish.width||height!==finish.height||wantFloat!==finish.float){
   gl.activeTexture(finishUnit);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   finish.float=wantFloat;
   gl.texImage2D(gl.TEXTURE_2D,0,wantFloat?gl.RGBA16F:gl.RGBA8,width,height,0,gl.RGBA,wantFloat?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
   if(surface.needsDepth){
    finish.depth??=gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER,finish.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,surface.depthFormat??gl.DEPTH_COMPONENT16,width,height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,finish.depth);
   }
   if(wantFloat&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
    finish.rejected=true;finish.float=false;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   }
   gl.activeTexture(gl.TEXTURE0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(finish.depth)gl.deleteRenderbuffer(finish.depth);
    gl.deleteFramebuffer(framebuffer);gl.deleteTexture(texture);gl.deleteProgram(program);
    pool.finish=null;
    drawScene(true);
    return;
   }
   finish.width=width;finish.height=height;
  }
  drawScene(false,framebuffer);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(program);
  if(!finish.samplerReady){
   gl.uniform1i(finish.uniforms.scene,7);
   finish.samplerReady=true;
  }
  if(finish.output!==surface.output){
   gl.uniform1i(finish.uniforms.ppOutputMode,surface.output);
   finish.output=surface.output;
  }
  if(gl.canvas){gl.canvas.colorInternal=finish.float?'RGBA16F':'RGBA8';gl.canvas.colorCurve='grade';}
  setLook(gl,finish,a,name,quality,surface.pool?surface:finish);
  gl.activeTexture(finishUnit);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.activeTexture(gl.TEXTURE0);
 };
})();

// Optical stage for native WebGL geometry. Keep the original MSAA resolve.
(()=>{
 const cache=new WeakMap();
 window.finishGeometry=function(gl,original,t,energy,mode,tier,offsets,motion){
  if(tier<1)return;
  let fx=cache.get(gl);
  if(!fx){
   const program=gl.createProgram();
   function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
   }
   attach(gl.VERTEX_SHADER,`#version 300 es
   out vec2 uv;
   void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
   }`);
   attach(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;
   in vec2 uv;
   uniform sampler2D scene;
   uniform vec4 stage,lag,motion;
   out vec4 color;
   vec3 tap(vec2 p,float lod){
    return textureLod(scene,p,max(0.,lod+stage.w)).rgb;
   }
   float dust(vec2 p,float time){
    vec2 id=floor(p);
    vec3 h=fract(id.xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    vec2 a=fract((h.xx+h.yz)*h.zy);
    vec2 d=fract(p)-.15-.7*a;
    float z=dot(d,d);
    return smoothstep(.68,1.,a.x)*(.55+.45*sin(time+63.*a.y))*
      (.02/(.025+z*85.)+.14*exp(-z*112.));
   }
   void main(){
    float t=stage.x,e=stage.y;
    bool curve=stage.z<.5;
    vec2 size=vec2(textureSize(scene,0)),aspect=size/min(size.x,size.y);
    vec2 p=(uv-.5)*aspect;
    float r=length(p);
    vec3 src=textureLod(scene,uv,0.).rgb;
    vec3 halo=tap(uv,3.)*.46+tap(uv,5.)*.65+tap(uv,7.)*.96;
    vec3 light=max(halo-vec3(.034,.055,.116),vec3(0.));
    vec3 c=src+light*(curve?1.38:.41)*(.85+.42*e)/(1.+2.8*light);
    vec3 cold=vec3(.05,.52,1.),warm=vec3(1.,.22,.074);
    if(curve){
     // Receding sheets and a defocused foreground, all from the live curve.
     for(int i=1;i<=4;i++){
      float k=float(i),a=lag[i-1]+k*(.075+.04*sin(t*.31)+.15*motion.y);
      vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
      q+=k*vec2(.035*motion.z,.017+.032*motion.z);
      vec2 v=.5+q*(1.+k*(.12+.15*motion.x))/aspect;
      float mask=1.-smoothstep(.44,.5,max(abs(v.x-.5),abs(v.y-.5)));
      c+=mask*tap(v,.54*k)*mix(cold,vec3(1.),.35)*(.55-.085*k);
     }
     c+=tap(.5+p*(.42+.055*sin(t*.25))/aspect,4.2)*.34;
    }else if(stage.z<1.5){
     // Grazing reflection broken into horizontal ripples.
     float y=.196-uv.y;
     float ripple=sin(810.*y+sin(y*131.-t)*4.+p.x*8.+t);
     vec2 v=vec2(uv.x+p.x*y*.27,.196+y*3.05)+vec2(.011,.038)*ripple*(.22+abs(y)*4.);
     c+=smoothstep(0.,.058,y)*tap(v,2.4+7.*y)*vec3(.52,.68,.81);
    }
    float x=p.x+.11*sin(t*.26);
    float mist=p.y+.14+.13*sin(3.*x+t*.21)+.05*sin(9.*x-t*.29);
    vec3 air=mix(cold,warm,smoothstep(-.54,.54,x));
    float rays=.5+.5*sin(18.*x+7.*p.y+2.*sin(7.*x+t*.24));
    float veil=(.064+.084*rays)*exp(-abs(mist)*5.)+.08*exp(-4.*r*r);
    if(stage.z==1.){
     float floorY=abs(uv.y-.135+.006*sin(p.x*12.+t));
     veil+=.33*exp(-floorY*21.-3.*x*x)*(.68+.32*sin(330.*p.y+3.*sin(p.x*17.+t)));
     veil+=.16*exp(-abs(p.x+.42+.38*p.y)*7.)*(.86+.14*sin(91.*x+34.*p.y));
    }
    float flecks=dust(p*23.+vec2(.31,-.48)*t,t)+.52*dust(p*52.+vec2(-.21,-.27)*t,t*.66);
    c+=(air*veil+mix(air,vec3(1.),.52)*flecks)*(.86+.44*e)*(1.-min(1.,max(src.r,src.g)*1.6));
    c*=1.-.51*smoothstep(.36,1.12,r);
    c=max(c,vec3(0.));
    color=vec4(1.-exp(-c*(1.28+.35*c)),1.);
   }`);
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   fx={program,motion:gl.getUniformLocation(program,'motion'),lag:gl.getUniformLocation(program,'lag'),stage:gl.getUniformLocation(program,'stage'),tex:gl.createTexture(),vao:gl.createVertexArray()};
   cache.set(gl,fx);
   gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,'scene'),6);
   gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,fx.tex);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  }
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,fx.tex);
  if(w!==fx.w||h!==fx.h){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);
   fx.w=w;fx.h=h;
  }
  gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
  gl.generateMipmap(gl.TEXTURE_2D);
  const state=mode===0?gl.BLEND:gl.DEPTH_TEST;
  gl.disable(state);gl.bindVertexArray(fx.vao);gl.useProgram(fx.program);
  if(offsets)gl.uniform4fv(fx.lag,offsets);
  if(motion)gl.uniform4fv(fx.motion,motion);
  gl.uniform4f(fx.stage,t,energy,mode,Math.log2(Math.min(w,h)/1080));
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindVertexArray(null);gl.enable(state);gl.useProgram(original);gl.activeTexture(gl.TEXTURE0);
 };
})();
