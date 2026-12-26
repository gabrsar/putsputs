// @putsputs-native-host-v1
// AVS DOT PLANE / releitura: horizonte de pontos, ondas e espectro.
/* global p, a, s */
const t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
const ctx=p.drawingContext;
const options=a.presetParams?.model??0,mirrored=Boolean(options&4);
const rows=mirrored?276:options&2?138:68,cols=94,R=Math.min(w,h);
if(s.width!==w||s.height!==h){
 s.width=w;s.height=h;
 const sky=ctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#040612');sky.addColorStop(.38,'#10142e');sky.addColorStop(.53,'#071525');sky.addColorStop(1,'#02030b');
 s.sky=sky;
 const horizon=ctx.createRadialGradient(w*.5,h*.42,0,w*.5,h*.42,R*.54);
 horizon.addColorStop(0,'rgb(241,110,151)');
 horizon.addColorStop(1,'rgba(241,110,151,0)');
 s.horizon=horizon;
}
const color=(hue,saturation,light)=>`hsl(${hue} ${saturation}% ${light}%)`;
const span=Math.max(1380,w*1.35);
const rippleSpeed=a.presetParams?.rippleSpeed??2.4;
if(s.rippleTime===undefined||t<s.rippleTime) s.ripplePhase=t*rippleSpeed;
else s.ripplePhase+=(t-s.rippleTime)*rippleSpeed;
s.rippleTime=t;
const rippleDepth=a.presetParams?.rippleDepth??66;
const planeHue=a.presetParams?.planeHue??177;
const dotSize=a.presetParams?.dotSize??1;
const columns=Array.from({length:cols},(_,col)=>{
 const u=col/(cols-1),level=valueAt(Math.floor(u*Math.max(0,strengths.length-1)));
 // Convert the former HSB core color to HSL once per column.
 const brightness=.87+level*.13,light=brightness*.75;
 const saturation=brightness*.5/(1-Math.abs(2*light-1));
 return {x:(u-.5)*span,level,phase:u*8-s.ripplePhase,hue:planeHue+u*159+t*.7,light:light*100,saturation:saturation*100};
});
const mesh=mirrored||Boolean(options&1);
if(!mesh&&!(options&8)&&s.batch===undefined){
 s.batch=pointRenderer();
 if(s.batch)s.dispose=s.batch.dispose;
}
const batch=!mesh&&!(options&8)&&s.batch&&!s.batch.gl.isContextLost()?s.batch:null;
let count=0;
const prev=s.meshRow??=new Float32Array(cols*2);
if(mesh)prev.fill(NaN);
const turn=Math.sin(t*.24)*(a.presetParams?.planeYaw??.52);
const yawCos=Math.cos(turn),yawSin=Math.sin(turn),roll=Math.sin(t*.18)*(a.presetParams?.planeRoll??.15);
const dot=(x,y,rx,ry,paint,alpha)=>{
 ctx.fillStyle=paint;ctx.globalAlpha=alpha;
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
};
ctx.save();
ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
ctx.fillStyle=s.sky;ctx.fillRect(0,0,w,h);
ctx.save();
const horizonLight=.5+.5*Math.sin(t*.26);
ctx.fillStyle=s.horizon;ctx.globalAlpha=.10+horizonLight*.07+low*.24;ctx.fillRect(-w*.1,0,w*1.2,h);ctx.restore();
if(!batch){ctx.translate(w*.5,h*.47);ctx.rotate(roll);ctx.translate(-w*.5,-h*.47);}
for(let row=rows-1;row>=0;row--){
 const z=44+row*19,fade=mirrored?Math.exp(-row/97)*(1-Math.pow(row/rows,3)):Math.pow(1-row/rows,.65);
 if(mesh)ctx.beginPath();
 let lastX=NaN,lastY,lastCol;
 const offsetX=z*yawSin,offsetZ=z*yawCos;
 const reverse=mirrored&&Math.floor(row/68)%2;
 const waveRow=reverse?67-row%68:row%68;
 for(let col=0;col<cols;col++){
  const index=col*2,aboveX=prev[index],aboveY=prev[index+1];
  if(mesh)prev[index]=NaN;
  const {x}=columns[col];
  const {level:v,phase,hue:baseHue,light,saturation}=columns[reverse?cols-1-col:col];
  const zz=offsetZ+x*yawSin;
  if(zz< -280)continue;
  const perspective=500/(zz+500),px=w/2+(x*yawCos-offsetX)*perspective;
  if(px< -18||px>w+18)continue;
  const ripple=Math.sin((mirrored?waveRow:row)*(a.presetParams?.planeRippleFrequency??.32)+phase)*(.16+low);
  const y=72-v*(54+fade*98)-ripple*rippleDepth;
  const py=h*.37+(y+R*.35)*perspective;
  if(py< -18||py>h+18)continue;
  if((options&8)&&col%4===0&&row%3===0&&v>.07){
   const height=v*R*.55*perspective;
   ctx.fillStyle=color(baseHue,100,64);ctx.globalAlpha=fade*(.20+v*.54);
   ctx.fillRect(px-1,py-height,Math.max(1,perspective*3),height);
  }
  if(mesh){
   if(Number.isFinite(lastX)&&col===lastCol+1){ctx.moveTo(lastX,lastY);ctx.lineTo(px,py);}
   if(Number.isFinite(aboveX)){ctx.moveTo(aboveX,aboveY);ctx.lineTo(px,py);}
   lastX=prev[index]=px;lastY=prev[index+1]=py;lastCol=col;
   continue;
  }
  const radius=Math.max(.9,(2.35+v*5.7)*perspective)*.5*dotSize;
  const hue=(baseHue+row*.6)%360;
  if(batch){
   const data=batch.data;
   data[count++]=px;data[count++]=py;data[count++]=radius;data[count++]=v;
   data[count++]=hue;data[count++]=v>.48&&row%4===0&&col%3===0?-fade:fade;
   continue;
  }
  dot(px,py,radius*3.2,radius*2.2,color(hue,100,61),fade*(28+v*44)/255);
  dot(px,py,radius,radius,color(hue,saturation,light),fade*(145+v*105)/255);
  if(v>.48&&row%4===0&&col%3===0)dot(px,py,radius*.38,radius*.38,color(hue,100,90.5),fade*v*210/255);
 }
 if(mesh){
  ctx.strokeStyle=color(planeHue+8+row*1.9+t*.7,91,68);
  ctx.globalAlpha=fade*(.46+low*.45);ctx.lineWidth=.7+fade*.62;ctx.stroke();
 }
}
if(batch)batch.draw(ctx,count,w,h,roll);
ctx.restore();
if(mirrored){
 const shade=ctx.createRadialGradient(w*.5,h*.65,R*.18,w*.5,h*.62,Math.hypot(w,h)*.53);
 shade.addColorStop(0,"#0000");shade.addColorStop(1,"#02030bf2");
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
}
// A single ordered batch draws halo, luminous core and accent. Keep the
// Canvas path for mesh/bar combinations and devices without WebGL 2.
function pointRenderer(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false});
 if(!gl)return null;
 const dispose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
 const program=gl.createProgram();
 function attach(type,source){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source);
  gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`
 layout(location=0) in vec4 point;
 layout(location=1) in vec2 hueAccent;
 uniform vec2 size;
 uniform vec2 rotation;
 uniform float pixel;
 out vec2 delta;
 flat out vec4 info;
 flat out vec3 tint;
 void main(){
  vec2 pivot=size*vec2(.5,.47);
  vec2 center=point.xy-pivot;
  center=pivot+mat2(rotation.x,rotation.y,-rotation.y,rotation.x)*center;
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 extent=vec2(3.2,2.2)*point.z+pixel;
  delta=corner*extent;
  vec2 p=center+mat2(rotation.x,rotation.y,-rotation.y,rotation.x)*delta;
  gl_Position=vec4((p/size*2.-1.)*vec2(1.,-1.),0.,1.);
  tint=clamp(abs(mod(hueAccent.x/60.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
  info=vec4(point.zw,hueAccent.y,pixel);
 }`);
 attach(gl.FRAGMENT_SHADER,`
 in vec2 delta;
 flat in vec4 info;
 flat in vec3 tint;
 out vec4 color;
 void over(vec3 rgb,float opacity){
  color=vec4(rgb,1.)*opacity+color*(1.-opacity);
 }
 void main(){
  float v=info.y,fade=abs(info.z)/255.,aa=info.w;
  // Compensate for the area overestimated by linear coverage on small dots.
  float r=max(0.,info.x-.042*aa*aa/max(info.x,aa*.5));
  float d=length(delta);
  float glow=length(delta*vec2(2.2/3.2,1.));
  color=vec4(0.);
  over(.22+.78*tint,fade*(28.+v*44.)*clamp(.5+(2.2*info.x-glow)/aa,0.,1.));
  over((.87+.13*v)*(.5+.5*tint),fade*(145.+v*105.)*clamp(.5+(r-d)/aa,0.,1.));
  if(info.z<0.)over(.81+.19*tint,fade*v*210.*clamp(.5+(.38*r-d)/aa,0.,1.));
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return null;}
 gl.useProgram(program);
 const size=gl.getUniformLocation(program,'size'),rotation=gl.getUniformLocation(program,'rotation'),pixel=gl.getUniformLocation(program,'pixel');
 const data=new Float32Array(138*94*6);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);
  gl.vertexAttribPointer(i,i?2:4,gl.FLOAT,false,24,i*16);
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 return {data,gl,dispose,draw(ctx,count,w,h,roll){
  if(canvas.width!==ctx.canvas.width)canvas.width=ctx.canvas.width;
  if(canvas.height!==ctx.canvas.height)canvas.height=ctx.canvas.height;
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if(!count)return;
  gl.uniform2f(size,w,h);gl.uniform2f(rotation,Math.cos(roll),Math.sin(roll));
  gl.uniform1f(pixel,w/canvas.width);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count/6);
  ctx.drawImage(canvas,0,0,w,h);
 }};
}
