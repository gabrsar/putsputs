// Instanced vector ink for the three instruments. One draw call, in painter's order.
window.HudInstruments=(()=>{
 const {min,max,exp,hypot,atan2,PI}=Math;
 const sat=x=>max(0,min(1,x));
 const vertex=`#version 300 es
 layout(location=0) in vec4 rect;
 layout(location=1) in vec4 ink;
 layout(location=2) in vec4 shape;
 uniform vec2 extent;
 out vec2 q;
 flat out vec2 halfSize;
 flat out vec4 color,style;
 void main(){
   vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
   halfSize=rect.zw*.5;
   q=corner*(halfSize+1.5);
   float s=sin(shape.x),c=cos(shape.x);
   vec2 xy=rect.xy+mat2(c,s,-s,c)*q;
   gl_Position=vec4((xy/extent*2.-1.)*vec2(1.,-1.),0.,1.);
   color=ink; style=shape;
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec2 q;
 flat in vec2 halfSize;
 flat in vec4 color,style;
 uniform sampler2D glyphs;
 uniform float pixel;
 out vec4 frag;
 float box(vec2 p,vec2 h){vec2 d=abs(p)-h;return max(d.x,d.y);}
 void main(){
   int kind=int(style.y);
   float arg=style.w, d=box(q,halfSize), stroke=style.z;
   float aa=max(.001,pixel*.62);
   float opacity=color.a;
   vec3 colorMix=color.rgb;
   if(kind==1){
     d=length(q)-halfSize.x;
     if(arg<6.28 && arg>0.)opacity*=smoothstep(-aa,aa,(arg*.5-abs(atan(q.y,q.x)))*length(q));
   }else if(kind==2){
     d=max(d,(dot(abs(q)-halfSize,vec2(1.))+arg)*.7071);
   }else if(kind==3){
     vec2 pt=vec2(q.x+q.y,q.x-q.y)*.707107;
     d=max(d,max(min(abs(pt.x),abs(pt.y))-arg,max(abs(pt.x),abs(pt.y))-halfSize.x*1.16));
   }else if(kind==4){
     vec2 p=q/halfSize;
     opacity*=exp(-4.8*dot(p,p))*max(0.,1.-dot(p,p));
   }else if(kind==5){
     float band=abs(fract((gl_FragCoord.x-gl_FragCoord.y)*pixel/arg)-.5);
     d=max(d,(band-.25)*arg*.7071);
   }else if(kind==7){
     // A single masked print. The stepped reveal has no overlapping cell edges.
     vec2 id=floor((q/halfSize*.5+.5)*vec2(21.,12.));
     float row=id.y/11.;
     float seam=arg+(row<.5?.135-.48*row:.12-.48*(row-.5));
     float gap=abs((id.x-10.)*.044-seam);
     opacity*=step(.055,gap)*clamp((style.z-.2-gap*.9)*3.1,0.,1.);
     float pitch=halfSize.x*.158;
     float band=abs(fract((gl_FragCoord.x-gl_FragCoord.y)*pixel/pitch)-.5);
     colorMix=mix(vec3(.01,.014,.018),color.rgb,1.-smoothstep(.25-aa/pitch,.25+aa/pitch,band));
     stroke=0.;
   }else if(kind==6){
     vec2 uv=.5+.5*q/halfSize;
     vec2 cell=vec2(mod(arg,16.),floor(arg/16.));
     opacity*=texture(glyphs,(cell+clamp(uv,0.,1.))/vec2(16.,6.)).r;
   }
   if(stroke>0.)d=abs(d+stroke*.5)-stroke*.5;
   float coverage=1.-smoothstep(-aa,aa,d);
   frag=vec4(colorMix,opacity*coverage);
 }`;
 function renderer(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
  if(!gl)throw Error('WebGL 2 unavailable');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const extent=gl.getUniformLocation(program,'extent'),pixel=gl.getUniformLocation(program,'pixel');
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=288;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='white';ctx.font='bold 37px Menlo, monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  for(let i=0;i<96;i++)ctx.fillText(String.fromCharCode(i+32),16+32*(i%16),25+48*(i>>4));
  const atlas=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,atlas);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
  gl.generateMipmap(gl.TEXTURE_2D);
  const buffer=gl.createBuffer();
  let items=new Float32Array(12*4096),n=0;
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,items.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i);
   gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1);
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(.009,.012,.016,1);
  let rotate=0;
  function rect(x,y,w,h,c,alpha=1,angle=0,kind=0,line=0,arg=0){
   if(alpha<=0||w<=0||h<=0)return;
   if(rotate){const X=x;x=rotate-y;y=X;angle+=PI/2;}
   if(n===items.length){
    const old=items;items=new Float32Array(n*2);items.set(old);
    gl.bufferData(gl.ARRAY_BUFFER,items.byteLength,gl.DYNAMIC_DRAW);
   }
   items[n++]=x;items[n++]=y;items[n++]=w;items[n++]=h;
   items[n++]=(c>>16)/255;items[n++]=((c>>8)&255)/255;items[n++]=(c&255)/255;items[n++]=sat(alpha);
   items[n++]=angle;items[n++]=kind;items[n++]=line;items[n++]=arg;
  }
  function line(x,y,u,v,w,c,a=1){
   rect((x+u)/2,(y+v)/2,hypot(u-x,v-y)+w*.36,w,c,a,atan2(v-y,u-x));
  }
  function label(str,x,y,h,c,opacity=1,align=0){
   const step=h*.69;
   x-=align*str.length*step;
   for(let i=0;i<str.length;i++)if(str[i]!==' ')rect(x+(i+.5)*step,y,h*.84,h*1.27,c,opacity,0,6,0,str.charCodeAt(i)-32);
  }
  const api={rect,line,label,portrait:width=>{rotate=width;},
   ring:(x,y,r,w,c,a=1,angle=0,span=2*PI)=>rect(x,y,r*2,r*2,c,a,angle,1,w,span),
   glow:(x,y,w,h,c,a)=>rect(x,y,w,h,c,a,0,4),
   cross:(x,y,d,c,a=1,angle=0)=>rect(x,y,d,d,c,a,angle,3,0,d*.165),
   plate:(x,y,w,h,corner,c,a=1,stroke=0)=>rect(x,y,w,h,c,a,0,2,stroke,corner),
   sat,red:0xff2113,white:0xfff7e8,steel:0x829093,dark:0x242a2d,black:0x030508};
  return {api,canvas,gl,
   finish(p,a,W,H,scale){
    const density=a.directWebGL?(scale??1):p.drawingContext.canvas.width/p.width;
    const width=max(1,Math.round(p.width*density)),height=max(1,Math.round(p.height*density));
    if(canvas.width!==width||canvas.height!==height){
     canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
    }
    gl.uniform2f(extent,W,H);gl.uniform1f(pixel,W/width);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,items,0,n);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n/12);n=0;
    if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
    else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
   },
   dispose(){
    canvas.remove();gl.deleteBuffer(buffer);gl.deleteTexture(atlas);gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
   }};
 }
 // Fast rising bands trigger the mechanisms. Sustained energy only loads them.
 function listen(a,m){
  const dt=min(.1,max(0,a.analysisDt??a.dt??0)),gain=a.presetParams?.hudGain??1;
  const quiet=!(a.level>.0001),r=a.rhythm??{};
  const linear=a.audioMode!=='demo'&&a.detailMagnitude?.length&&a.detailBinHz;
  const bins=linear?a.detailMagnitude:a.spectrum,step=linear||a.binHz||23.44;
  const state=m.input??={t:0,travel:0,bands:[0,0,0],avg:[0,0,0],ref:[.08,.05,.025],last:[-1,-1,-1]};
  const edges=[28,185,3500,15500],hits=[0,0,0];
  state.t+=dt;
  state.travel+=dt>0?(a.dt??dt):0;
  for(let j=0;j<3&&dt>0;j++){
   let v=0;
   if(!quiet&&bins?.length){
    const end=min(bins.length,Math.ceil(edges[j+1]/step));
    for(let k=max(1,Math.ceil(edges[j]/step));k<end;k++){
     if(linear)v+=bins[k]*bins[k];else v=max(v,bins[k]);
    }
    if(linear){
     v=Math.sqrt(v);
     state.ref[j]+=(max(.003,v)-state.ref[j])*(1-exp(-dt/(v>state.ref[j]?.05:2.6)));
     v/=state.ref[j]*1.3;
    }else v*=[1.9,2.65,3.2][j];
   }else if(!quiet)v=[a.bass,a.mid,a.treble][j]||0;
   v=sat(v*gain);
   const prev=state.bands[j],rise=v-prev;
   if(v>.13&&rise>.065&&v>state.avg[j]*1.15+.04&&state.t-state.last[j]>[.124,.106,.064][j]){
    hits[j]=sat(rise*1.5+v*.37);state.last[j]=state.t;
   }
   state.avg[j]+=(v-state.avg[j])*(1-exp(-dt/.24));
   state.bands[j]+=rise*(1-exp(-dt/(rise>0?.012:.086)));
  }
  const [low,mid,high]=state.bands;
  return {t:state.t,travel:state.travel,dt,quiet,low,mid,high,kick:hits[0],snare:hits[1],hat:hits[2],
   seed:a.seed??1337,calm:!!a.reducedMotion,rhythm:r,gain};
 }
 function draw(p,a,s,scene,shaderScale){
  const scale=min(p.width,p.height)/900;
  if(!(scale>0))return;
  if(!s.hud||s.hud.gl.isContextLost()){
   s.hud?.dispose();s.hud=renderer();
   s.dispose=()=>{s.hud?.dispose();s.hud=null;};
  }
  const m=s.instrument??={},W=p.width/scale,H=p.height/scale;
  scene(s.hud.api,m,listen(a,m),W,H);
  s.hud.finish(p,a,W,H,shaderScale);
 }
 return {draw};
})();
