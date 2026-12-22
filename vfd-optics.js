(()=>{
 const V=window.PutsVFD;
 // Pack antialiased vector coverage once, including transparent guard texels.
 function atlas(cells,limit){
  if(cells.some(c=>!c.bounds.every(Number.isFinite)))throw Error("Invalid VFD segment bounds");
  const order=cells.slice().sort((a,b)=>b.bounds[3]-a.bounds[3]);
  let scale=3.2,x,y,row;
  do{
   x=y=row=0;
   for(const c of order){
    const [l,t,w,h]=c.bounds,W=Math.ceil(w*scale)+6,H=Math.ceil(h*scale)+6;
    if(x+W>limit){x=0;y+=row;row=0;}
    c.tile=[x,y,W,H];x+=W;row=Math.max(row,H);
   }
   if(y+row<=limit&&order.every(c=>c.tile[2]<=limit))break;
   scale*=.8;
  }while(scale>.05);
  const mask=document.createElement('canvas'),data=new Float32Array(cells.length*8);
  mask.width=limit;mask.height=y+row;
  const ctx=mask.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=ctx.strokeStyle='white';
  cells.forEach((c,i)=>{
   const [x,y,w,h]=c.tile,l=c.bounds[0]-3/scale,t=c.bounds[1]-3/scale;
   ctx.setTransform(scale,0,0,scale,x-l*scale+c.error*.28,y-t*scale);
   c.paint(ctx);
   // Trim the quad inside its guard band. Otherwise trilinear samples
   // along its perimeter can import a neighbouring glyph from a lower mip.
   const pad=2;
   data.set([l+pad/scale,t+pad/scale,(w-pad*2)/scale,(h-pad*2)/scale,
    (x+pad)/limit,(y+pad)/mask.height,(w-pad*2)/limit,(h-pad*2)/mask.height],i*8);
  });
  return {mask,data};
 }
 const full=`out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0,1);
 }`;
 const vertex=`layout(location=0)in vec4 rect;
 layout(location=1)in vec4 tile;
 layout(location=2)in vec3 current;
 uniform vec2 plateSize;
 out vec2 uv;out vec3 emission;
 void main(){
  vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);
  uv=tile.xy+tile.zw*p;emission=current;
  gl_Position=vec4(2.*(rect.xy+rect.zw*p-vec2(600,270))/plateSize,0,1);
 }`;
 const mask=`in vec3 emission;
 uniform sampler2D src;
 uniform float power;
 void main(){
  float a=texture(src,uv).r;
  color=vec4(emission*power*a,a);
 }`;
 // Cascading tent filters. Each level retains linear scene values.
 const down=`uniform sampler2D src;
 void main(){
  vec2 d=.82/vec2(textureSize(src,0));
  vec3 v=texture(src,uv).rgb*4.;
  v+=texture(src,uv+d).rgb+texture(src,uv-d).rgb+
    texture(src,uv+vec2(d.x,-d.y)).rgb+texture(src,uv+vec2(-d.x,d.y)).rgb;
  color=vec4(v*.125,1);
 }`;
 const optics=`uniform sampler2D src,nearField,scatter,farField;
 uniform float hdrBoost;
 uniform vec2 lens;
 uniform vec4 frame,pose,glass,light,fx;
 uniform vec2 view,plateSize,body;
 uniform vec4 face;
 float grain(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
 }
 float wire(float p,float w){
  float aa=max(.001,fwidth(p));
  return (1.-smoothstep(0.,aa+w,abs(fract(p+.5)-.5)))*w/(aa+w);
 }
 float pane(vec2 p,vec2 halfSize,float radius){
  vec2 q=abs(p)-halfSize+radius;
  return min(max(q.x,q.y),0.)+length(max(q,0.))-radius;
 }
 void main(){
  vec2 size=plateSize;
  vec2 q=(uv-.5)*frame.xy*vec2(1,-1);
  float real=glass.x,reflectance=glass.y,tint=glass.z,age=glass.w;
  q+=pose.z*vec2(q.y,-q.x)*.00055;
  vec2 corner=abs(q)-face.xy;
  float d=face.w>.5?max(max(corner.x,corner.y),.707107*(corner.x+corner.y+face.z)):pane(q,face.xy,face.z);
  float outside=d-body.y;
  float edge=1./max(frame.z,.05);
  if(outside>0.){color=vec4(0,0,0,1);return;}
  vec2 glassPos=q-view*3.-pose.y*vec2(.45,1.);
  vec2 eye=glassPos/size;
  float angle=dot(eye,eye);
  vec2 shift=(view*2.2+eye*3.+vec2(.67,1.1))*(1.+.16*tint)+vec2(0,pose.y-pose.x);
  vec2 plate=q-view*7.-pose.x*vec2(.32,1.);
  plate+=real*plate*angle*.004;
  float radius=length(plate);
  plate+=fx.x*plate*.0018*sin(radius*.054-fx.y);
  vec2 tex=.5+plate/size;
  float sand=grain(floor((plate+size)*3.5));
  vec4 source=texture(src,tex+real*(sand-.5)*.23/size);
  vec3 fire=source.rgb;
  vec3 contact=texture(nearField,tex).rgb;
  // A diffuse cover softens both phosphor and inactive anode edges.
  if(lens.y>.5){
   vec2 r=vec2(1.25)/size;
   vec4 soft=(texture(src,tex+r)+texture(src,tex-r)
             +texture(src,tex+vec2(r.x,-r.y))+texture(src,tex+vec2(-r.x,r.y)))*.25;
   source=mix(source,soft,.55);
   fire=mix(source.rgb,contact,.38);
  }
  // Sample the prefiltered emission along the lens's long axis.
  if(lens.x>.5){
   vec2 axis=vec2(.86,-.51)*2.4/size;
   vec3 streak=vec3(0.);
   for(int i=1;i<=6;i++){
    vec2 offset=axis*float(i);
    streak+=(texture(nearField,tex+offset).rgb+texture(nearField,tex-offset).rgb)*float(7-i);
   }
   fire=mix(fire,streak/42.,.32);
  }
  vec3 haze=texture(scatter,tex).rgb;
  vec3 spill=texture(farField,tex).rgb;
  vec2 grid=plate+shift*.49;
  float mesh=wire((grid.x+.27*grid.y)/4.6,.045)+wire((grid.x-.27*grid.y)/4.6,.045);
  float filament=wire((grid.y+.000008*grid.x*grid.x)/55.,.008);
  float bank=wire((grid.x+44.)/88.,.007);
  float rim=abs(plate.y)-face.y+19.;
  float pin=wire(plate.x/22.,.094)*smoothstep(0.,5.,rim);
  float shadow=wire((grid.x+.27*grid.y+.68)/4.6,.062);
  float occlusion=1.-real*(.205*mesh+.36*filament+.11*bank+.082*shadow);
  float uneven=.09*sin(plate.x*.26)*sin(plate.y*.42)+.29*(sand-.5);
  fire*=occlusion*(1.+real*uneven);
  vec3 dark=vec3(.0014,.00225,.0026)+min(source.a,1.)*vec3(.0045,.0074,.0072);
  dark+=real*(vec3(.002,.003,.0028)*(mesh+bank)+vec3(.008,.005,.002)*pin+vec3(.006,.002,.001)*filament);
  vec3 ghost=texture(src,tex+shift/size).rgb*.037+texture(src,tex-shift*2.3/size).rgb*.012;
  float fresnel=.043+.115*angle;
  vec3 trans=exp(-vec3(.52,.19,.24)*tint*(1.+angle*.42));
  vec3 c=dark+fire+reflectance*ghost*(.77+5.*fresnel)*trans;
  c+=light.x*(.16*contact+.062*haze+.036*spill+vec3(.035,.005,.002)*haze.bgr);
  c+=real*(.017*contact*(mesh+bank)+.021*spill);
  // Cool electroluminescent sheet behind the anodes, under the smoked glass.
  if(fx.w>0.){
   float diffusion=.94-.42*angle+.055*sin(plate.y*.031+plate.x*.009)+.06*(sand-.5);
   float mask=1.-.51*min(source.a,1.);
   c+=vec3(.017,.31,.245)*fx.w*fx.w*diffusion*occlusion*mask;
  }
  c*=trans;
  // A soft strip light reflected in the front surface, in viewer coordinates.
  float stripe=eye.y+.33+eye.x*.41+.35*view.y+.13*view.x;
  float room=(.014+.085*smoothstep(.005,.018,stripe)*(1.-smoothstep(.02,.22,stripe)))*fresnel;
  float dust=grain(floor(glassPos*1.6));
  float marks=step(.9988,dust)+.32*step(.999,grain(vec2(floor(glassPos.x/32.),floor(3.*glassPos.y+.29*glassPos.x))));
  c+=reflectance*vec3(.74,.88,1.)*(room+age*marks*(.038+dot(haze,vec3(.16))));
  // Edge light collected from the nearest strip of phosphor. A long
  // scattering path carries some of the light through the dark bezel.
  vec2 edgeUV=clamp(tex,vec2(.11,.23),vec2(.89,.77));
  vec3 bounced=texture(farField,edgeUV).rgb*trans;
  float gasket=exp(-abs(d+5.)*.16);
  c+=real*(.022*spill+bounced*(.012+.065*gasket)*smoothstep(-68.,-6.,d));
  float inner=smoothstep(-9.,0.,d);
  c*=1.-inner*.75;
  // A recessed rubber seal, machined lip and a separate face material.
  if(d>-edge){
   float depth=d/max(body.y,1.);
   float lip=exp(-abs(d-2.)*1.1)+.48*exp(-abs(d-6.)*.93);
   float rail=exp(-abs(outside+2.5)*.86);
   float key=.63-.55*eye.y+.23*sin(eye.x*5.+view.x);
   float speck=grain(floor(q*1.7))-.5;
   float brushed=grain(floor(q*vec2(.025,2.3)))-.5;
   vec3 base=vec3(.023,.026,.027)*(1.+brushed*.73+speck*.14);
   float shine=.065;
   if(body.x==2.){
    float y=q.y+.013*q.x+2.3*sin(q.x*.024+q.y*.05)+sin(q.x*.041);
    float rings=sin(y*.71+1.3*sin(y*.19)+.4*sin(y*1.5));
    base=vec3(.046,.018,.008)*(.83+.16*rings+.28*brushed+.13*speck);
    shine=.033;
   }else if(body.x==3.){
    base=vec3(.015,.016,.018)*(1.+.28*speck);
    shine=.023;
   }else if(body.x==4.){
    base=vec3(.004,.008,.011)+bounced*.035+room*vec3(.56,.86,1.);
    shine=.088;
   }else if(body.x==5.){
    base=vec3(.012,.022,.024)*(1.+.16*speck);
    shine=.044;
   }
   vec3 metal=base*(.53+.65*key)*smoothstep(4.,9.,d);
   metal+=shine*key*(lip+.6*rail)+real*bounced*(.015+.073*lip)*exp(-d*.075);
   if(body.x!=4.&&body.y>25.&&face.z<50.){
    vec2 bolt=abs(q)-face.xy-body.y*.39;
    float r=length(bolt);
    metal=mix(metal,vec3(.009+.024*smoothstep(-4.,4.,bolt.y)),1.-smoothstep(4.,5.,r));
    metal+=.035*exp(-abs(r-5.)*1.8);
    metal*=1.-.86*(1.-smoothstep(.45,1.1,min(abs(bolt.x),abs(bolt.y))))*(1.-smoothstep(2.,3.,r));
   }
   c=mix(c,metal*frame.w,smoothstep(-edge,edge,d));
  }
  c*=1.-smoothstep(-edge*1.4,0.,outside);
  c*=light.y*(1.+fx.z*.42);
  // Reserve extended luminance for lit phosphor. Keep the glass, spill
  // and housing at their original exposure, including in SDR.
  if(light.w>.5 && hdrBoost>.5){
   float emission=max(fire.r,max(fire.g,fire.b))*light.y;
   float core=smoothstep(.18,1.45,emission)*min(source.a,1.);
   c*=1.+.44*(light.z-1.)*core;
  }
  float peak=max(c.r,max(c.g,c.b)),ceiling=light.z;
  // One shoulder for all channels keeps the phosphor hue intact.
  c/=pow(1.+pow(peak/ceiling,1.65),1./1.65);
  vec3 sdr=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  color=vec4(light.w>.5?sqrt(c/8.):sdr,1.);
 }`;
 V.renderer=(cells,hardware)=>{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl)throw Error('VFD requires WebGL 2');
  const T=gl.TEXTURE_2D,B=gl.ARRAY_BUFFER,F=gl.FRAMEBUFFER;
  const floating=!!gl.getExtension('EXT_color_buffer_float');
  function program(v,f){
   const p=gl.createProgram();
   for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'in vec2 uv;out vec4 color;\n'+f]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
    gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const loc={};
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const k=gl.getActiveUniform(p,i).name;loc[k]=gl.getUniformLocation(p,k);
   }
   return {p,...loc};
  }
  const emit=program(vertex,mask),blur=program(full,down),finish=program(full,optics);
  function texture(){
   const t=gl.createTexture();gl.bindTexture(T,t);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,k,gl.LINEAR);
   return t;
  }
  const limit=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const coverage=texture(),vao=gl.createVertexArray();
  const buffer=gl.createBuffer(),current=gl.createBuffer();
  function replace(next,hw){
   const {mask:bitmap,data}=atlas(next,limit);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,coverage);
   gl.texImage2D(T,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,bitmap);
   gl.texParameteri(T,gl.TEXTURE_MAX_LEVEL,1);gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   bitmap.width=bitmap.height=1;
   gl.bindBuffer(B,buffer);gl.bufferData(B,data,gl.STATIC_DRAW);
   cells=next;hardware=hw;
  }
  replace(cells,hardware);gl.bindVertexArray(vao);
  for(let i=0;i<3;i++){
   if(i===2)gl.bindBuffer(B,current);
   gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);
   gl.vertexAttribPointer(i,i===2?3:4,gl.FLOAT,false,i===2?12:32,i===1?16:0);
  }
  gl.bindVertexArray(null);
  const levels=Array.from({length:7},()=>({t:texture(),fb:gl.createFramebuffer()}));
  let width=0,ratio=0;
  function allocate(w){
   width=w;
   for(const l of levels){
    l.w=w;l.h=Math.ceil(w*ratio);w=Math.ceil(w/2);
    gl.bindTexture(T,l.t);
    gl.texImage2D(T,0,floating?gl.RGBA16F:gl.RGBA8,l.w,l.h,0,gl.RGBA,floating?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(F,l.fb);gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,l.t,0);
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('VFD framebuffer incomplete');
   }
  }
  gl.useProgram(finish.p);
  ['src','nearField','scatter','farField'].forEach((k,i)=>gl.uniform1i(finish[k],i));
  const hdr=V.presenter(canvas);
  let vx=0,vy=0;
  return {canvas,gl,floating,hdr,replace,dispose(){
   hdr.dispose();canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
  },render(p,a,f,o,dt){
   const w=Math.max(1,Math.round(p.width*o.scale)),h=Math.max(1,Math.round(p.height*o.scale));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   const [gw,gh,radius,margin,finishId,cut=0]=o.face;
   const rim=o.casing>0?margin:0,sw=gw+28,sh=gh+28;
   const z=o.zoom*Math.min(w/(gw+2*rim+44),h/(gh+2*rim+44));
   const target=Math.min(limit,Math.max(768,Math.ceil(sw*z/64)*64));
   gl.activeTexture(gl.TEXTURE0);
   if(width!==target||ratio!==sh/sw){ratio=sh/sw;allocate(target);}
   const active=hdr.ready(a.directWebGL&&floating&&!o.sdr);
   const ease=-Math.expm1(-dt/.27);
   vx+=((!o.calm&&a.mouse?.inside?a.mouse.nx-.5:0)-vx)*ease;
   vy+=((!o.calm&&a.mouse?.inside?a.mouse.ny-.5:0)-vy)*ease;
   gl.bindFramebuffer(F,levels[0].fb);gl.viewport(0,0,width,levels[0].h);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.bindVertexArray(vao);gl.useProgram(emit.p);
   gl.bindTexture(T,coverage);gl.bindBuffer(B,current);gl.bufferData(B,hardware.output,gl.STREAM_DRAW);
   gl.uniform2f(emit.plateSize,sw,sh);
   gl.uniform1f(emit.power,o.power*(floating?1:.125));
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cells.length);
   gl.disable(gl.BLEND);gl.bindVertexArray(null);
   gl.useProgram(blur.p);
   for(let i=1;i<levels.length;i++){
    const l=levels[i];
    gl.bindFramebuffer(F,l.fb);gl.viewport(0,0,l.w,l.h);
    gl.bindTexture(T,levels[i-1].t);gl.drawArrays(gl.TRIANGLES,0,3);
   }
   gl.bindFramebuffer(F,null);gl.viewport(0,0,w,h);gl.useProgram(finish.p);
   const m=width<1450?0:width<2650?1:2;
   [0,1+m,3+m,5+Math.min(1,m)].forEach((n,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(T,levels[n].t);
   });
   const s=hardware.springs;
   gl.uniform2f(finish.plateSize,sw,sh);
   gl.uniform4f(finish.face,gw/2,gh/2,radius,cut);
   gl.uniform2f(finish.body,o.material||finishId,rim);
   gl.uniform4f(finish.frame,w/z,h/z,z,o.casing);
   gl.uniform4f(finish.pose,s[0][2],s[1][2],s[2][2],0);
   gl.uniform2f(finish.view,vx,vy);
   gl.uniform4f(finish.glass,o.real,o.reflections,o.tint,o.age);
   gl.uniform2f(finish.lens,o.astigmatism,o.glassBlur);
   gl.uniform1f(finish.hdrBoost,o.boost);
   gl.uniform4f(finish.light,o.bloom,o.exposure*(floating?1:8),active?o.headroom:1,+active);
   gl.uniform4f(finish.fx,Math.min(.035,o.wave*.035)*f.pulse,f.time*9,Math.min(.06,o.burst*.06)*f.pulse,o.backlight);
   gl.drawArrays(gl.TRIANGLES,0,3);
   const out=active?hdr.show():canvas;
   if(active&&out===canvas){
    gl.uniform4f(finish.light,o.bloom,o.exposure,1,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
   }
   if(a.directWebGL&&a.presentWebGL){
    (out===canvas?hdr.canvas:canvas).remove();a.presentWebGL(out);
   }else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
   return out===hdr.canvas;
  }};
 };
})();
