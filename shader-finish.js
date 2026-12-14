(() => {
 const vertex = `#version 300 es
 void main() {
   vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
   gl_Position=vec4(corner*2.-1.,0.,1.);
 }`;
 const fragment = `#version 300 es
 precision highp float;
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
 float dither(vec2 pixel){
   float noise=fract(52.9829189*fract(dot(pixel,vec2(.06711056,.00583715))));
   return (noise-.5)/255.;
 }
 void main() {
   vec2 pixel=1./vec2(textureSize(scene,0));
   vec2 uv=gl_FragCoord.xy*pixel;
   vec3 center=texture(scene,uv).rgb;
   vec3 base=center,glow=vec3(0.);
   if(quality>=2){
     vec3 left=texture(scene,uv-vec2(pixel.x,0.)).rgb;
     vec3 right=texture(scene,uv+vec2(pixel.x,0.)).rgb;
     vec3 up=texture(scene,uv+vec2(0.,pixel.y)).rgb;
     vec3 down=texture(scene,uv-vec2(0.,pixel.y)).rgb;
     float horizontal=abs(luma(left)-luma(right));
     float vertical=abs(luma(up)-luma(down));
     vec3 across=horizontal>vertical?(left+right)*.5:(up+down)*.5;
     base=mix(center,across,.18*smoothstep(.05,.34,max(horizontal,vertical)));
     glow=highlight(center)*(.16*smoothstep(.76,1.,max(center.r,max(center.g,center.b))));
     glow+=(highlight(left)+highlight(right)+highlight(up)+highlight(down))*.11;
     if(quality>=3){
       vec2 radius=max(vec2(1.),min(1./pixel.x,1./pixel.y)*.004)*pixel;
       glow+=(highlight(texture(scene,uv+radius).rgb)+highlight(texture(scene,uv-radius).rgb)
            +highlight(texture(scene,uv+radius*vec2(-1.,1.)).rgb)
            +highlight(texture(scene,uv+radius*vec2(1.,-1.)).rgb))*.10;
     }
   }
   base*=grade;
   float light=luma(base);
   base+=base*(light-.35)*contrast*(1.-light);
   vec3 finished=base+(1.-base)*glow*bloom;
   finished+=vec3(dither(gl_FragCoord.xy))*smoothstep(.005,.06,light);
   outputColor=vec4(clamp(finished,0.,1.),1.);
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
 function setLook(gl,finish,a,name,quality){
  const [exposure,tint,glow,contrast]=looks[name]??[0,0,.18,.08];
  const rhythm=a?.rhythm,dt=Math.min(.1,Math.max(0,a?.analysisDt??a?.dt??1/60));
  const energy=clamp(rhythm?.energy??a?.music?.energy??0);
  const center=clamp(a?.music?.spectralCenter??.5);
  finish.energy=(finish.energy??0)+(energy-(finish.energy??0))*(1-Math.exp(-dt/1.25));
  finish.center=(finish.center??.5)+(center-(finish.center??.5))*(1-Math.exp(-dt/2.8));
  const time=a?.time??0,seed=a?.seed??1337;
  const tempo=clamp(rhythm?.confidence??0)*(rhythm?.energyTrend??0);
  const warmth=tint*(valueNoise(time*.047,seed+47)*.70+(finish.center-.5)*.6);
  const light=1+exposure*(valueNoise(time*.083,seed)*.5+finish.energy*.65+tempo*.12);
  const u=finish.uniforms;
  gl.uniform1i(u.quality,quality);
  gl.uniform3f(u.grade,light*(1+warmth),light,light*(1-warmth));
  gl.uniform1f(u.bloom,glow*(.83+finish.energy*.34));
  gl.uniform1f(u.contrast,contrast);
 }

 function createFinish(gl) {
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
  const texture=gl.createTexture(), framebuffer=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const uniforms=Object.fromEntries(['scene','quality','grade','bloom','contrast']
   .map(name=>[name,gl.getUniformLocation(program,name)]));
  return {program,texture,framebuffer,uniforms,width:0,height:0};
 }

 window.drawFinishedShader=(surface,width,height,a,name)=>{
  const {gl}=surface;
  const drawScene=()=>surface.renderScene?surface.renderScene():gl.drawArrays(gl.TRIANGLES,0,3);
  const quality=a?.shaderTier??3;
  if(quality===0){drawScene();return;}
  const finishUnit=gl.TEXTURE0+7;
  if(surface.finish===undefined){
   gl.activeTexture(finishUnit);
   surface.finish=createFinish(gl);
   gl.activeTexture(gl.TEXTURE0);
  }
  const finish=surface.finish;
  if(!finish){drawScene();return;}
  const {program,texture,framebuffer}=finish;
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
  if(width!==finish.width||height!==finish.height){
   gl.activeTexture(finishUnit);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
   if(surface.needsDepth){
    finish.depth??=gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER,finish.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,surface.depthFormat??gl.DEPTH_COMPONENT16,width,height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,finish.depth);
   }
   gl.activeTexture(gl.TEXTURE0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(finish.depth)gl.deleteRenderbuffer(finish.depth);
    gl.deleteFramebuffer(framebuffer);gl.deleteTexture(texture);gl.deleteProgram(program);
    surface.finish=null;
    drawScene();
    return;
   }
   finish.width=width;finish.height=height;
  }
  drawScene();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(program);
  gl.uniform1i(finish.uniforms.scene,7);
  setLook(gl,finish,a,name,quality);
  gl.activeTexture(finishUnit);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.activeTexture(gl.TEXTURE0);
 };
})();
