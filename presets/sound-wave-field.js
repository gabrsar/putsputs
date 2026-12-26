// @putsputs-full-resolution
// Sound Waves · matéria em interferência — Campo de ondas de duas fontes; waveform real move a malha; clique posiciona uma fonte; W alterna linhas e pontos.
/* global p, a, s */
// Standalone AVS-Lab draw body: p = p5, a = audio/inputs, s = persistent state.
const dt=Math.max(0,Math.min(a.dt??1/60,.05)),w=p.width,h=p.height,TAU=Math.PI*2;
const audioDt=Math.max(0,Math.min(a.analysisDt??dt,.05));
const follow=(value,target,seconds)=>value+(target-value)*(1-Math.exp(-audioDt/seconds));
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const groups=Object.values(a.groups||{}).filter(g=>g.enabled).sort((x,y)=>x.low-y.low);
const level=g=>clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55);
const levels=groups.map(level);
const band=(lo,hi)=>{
 let sum=0,n=0;
 for(let i=0;i<groups.length;i++)if(groups[i].low<hi&&groups[i].high>lo){sum+=levels[i];n++;}
 return n?sum/n:0;
};
const music=a.music||{},mouse=a.mouse||{inside:false,nx:.5,ny:.5,clicked:false,pressed:false,vx:0,vy:0};
const keys=a.keyboard||{pressed:()=>false,down:()=>false};
s.motion??={time:0,phase:0,low:0,mid:0,high:0,energy:0,trend:0,pulse:0};
const m=s.motion;m.time+=dt;
const rhythm=a.rhythm||{};
for(const [key,target,seconds]of [
 ['low',band(20,250),.46],['mid',band(250,4000),.34],['high',band(4000,22000),.32],
 ['energy',rhythm.energy??music.energy??Math.max(0,...levels),.36],
 ['trend',rhythm.energyTrend??music.trend??0,1.5],
])m[key]=follow(m[key],target,seconds);
const pulse=clamp(music.pulse??0);
m.pulse=follow(m.pulse,pulse,pulse>m.pulse?.08:.30);
const t=m.time,low=m.low,mid=m.mid,high=m.high,energy=m.energy,trend=m.trend;
const model=a.presetParams?.model??0;
const wave=u=>{const v=a.waveform||[];return v.length?v[Math.min(v.length-1,Math.floor(clamp(u)*v.length))]||0:0;};
const hint=text=>{p.push();p.resetMatrix();p.colorMode(p.RGB,255);p.noStroke();p.fill(12,17,25,150);p.rect(10,h-29,Math.min(w-20,text.length*6+18),20,5);p.fill(220,225,230,180);p.textFont('monospace');p.textSize(10);p.textAlign(p.LEFT,p.CENTER);p.text(text,18,h-19);p.pop();};
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.rectMode(p.CORNER);p.ellipseMode(p.CENTER);

// Pull the camera back in world units, then generate enough field beyond every
// viewport edge. The vertical compression no longer leaves an empty letterbox.
s.style??=0;if(keys.pressed('KeyW'))s.style=1-s.style;
if(!s.ink){
 s.ink=p.createGraphics(w,h);s.ink.pixelDensity(a.pixelDensity??1);
 s.dispose=()=>s.ink.remove();
}
const ink=s.ink;
if(ink.pixelDensity()!==(a.pixelDensity??1))ink.pixelDensity(a.pixelDensity??1);
if(ink.width!==w||ink.height!==h)ink.resizeCanvas(w,h);
ink.clear();ink.noFill();ink.colorMode(p.HSB,360,100,100,255);
const drift=t*.14+trend*.45;
const palette=(position,height)=> (360+203+95*Math.sin(drift+position*2.8+height*.9)+high*24)%360;
const unit=Math.max(1,Math.min(w,h)*.22),tilt=.70;
if(mouse.clicked)s.source={x:((mouse.nx??.5)-.5)*w/unit,y:((mouse.ny??.5)-.5)*h/(unit*tilt)};
const source=s.source||{x:.65,y:.12};
const cols=Math.max(180,Math.min(480,Math.ceil(w/5))),rows=Math.max(96,Math.min(170,Math.ceil(h/7)));
const extentX=w/unit*1.20,extentY=h/(unit*tilt)*1.22;
if(!s.mesh||s.mesh.w!==w||s.mesh.h!==h){
 const x=Array.from({length:cols},(_,col)=>(col/(cols-1)-.5)*extentX);
 const y=Array.from({length:rows},(_,row)=>(row/(rows-1)-.5)*extentY);
 const fixedDistance=new Float64Array(cols*rows);
 const crossSin=x.map(X=>Math.sin(X*12.5)),crossCos=x.map(X=>Math.cos(X*12.5));
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const i=row*cols+col;
  fixedDistance[i]=Math.hypot(x[col]+.65,y[row]);
 }
 s.mesh={w,h,x,y,screenX:x.map(X=>w/2+X*unit),fixedDistance,crossSin,crossCos,
  movingDistance:new Float64Array(cols*rows),source:null,rowLevels:new Float32Array(170),
  waveform:new Float32Array(cols),field:new Float32Array(cols*rows*3)};
 s.mesh.rowLevels.fill(energy);
}
const {x:meshX,y:meshY,screenX,fixedDistance,movingDistance,crossSin,crossCos,field,waveform,rowLevels}=s.mesh;
if(s.mesh.source?.x!==source.x||s.mesh.source?.y!==source.y){
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  movingDistance[row*cols+col]=Math.hypot(meshX[col]-source.x,meshY[row]-source.y);
 }
 s.mesh.source=source;
}
const surfaceDepth=(a.presetParams?.surfaceDepth??1);
const waveformDepth=(a.presetParams?.waveformDepth??1);
m.phase+=dt*(1.18+mid*.28);
const phase=m.phase,primaryRate=8.5+low*2.2;
const onset=clamp(rhythm.onset??0);
m.crestAge=(m.crestAge??3)+audioDt;
if(onset>.26&&(m.previousOnset??0)<=.26&&m.crestAge>.46){
 m.crestAge=0;m.crestImpulse=onset;
}
m.previousOnset=onset;
const crestFront=m.crestAge*2.8,crestImpulse=a.reducedMotion?0:m.crestImpulse??0;
const secondaryPhase=-phase*(a.presetParams?.secondaryWavePace??.87)+.28*Math.sin(t*.11);
const nodalX=Math.cos(source.x*12.5),nodalY=Math.sin(source.x*12.5);
const meshContext=ink.drawingContext;
if(s.style&&s.pointRenderer===undefined){
 s.pointRenderer=createPointRenderer();
 if(s.pointRenderer){
  const disposeInk=s.dispose;
  s.dispose=()=>{s.pointRenderer.dispose();disposeInk();};
 }
}
const pointRenderer=s.style&&s.pointRenderer&&!s.pointRenderer.gl.isContextLost()?s.pointRenderer:null;
if(s.style&&!pointRenderer)s.pointBands??=Array.from({length:24},()=>[]);
s.crestBands??=Array.from({length:12},()=>[]);

function createPointRenderer(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,depth:false,antialias:false});
 if(!gl)return null;
 const vertex=`#version 300 es
 in vec3 position;
 uniform vec2 viewport;
 uniform vec4 settings; // columns, rows, drift, high frequency level
 uniform float density, rowLevels[170];
 out vec4 tint;
 out float diameter;
 out vec2 center;
 vec3 hsv(vec3 c){
  vec3 hue=clamp(abs(fract(c.x+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);
  return c.z*mix(vec3(1.),hue,c.y);
 }
 void main(){
  float level=position.z;
  int row=gl_VertexID/int(settings.x);
  float band=float(row)/(settings.y-1.);
  float hue=(203.+95.*sin(settings.z+band*2.8+level*.9)+settings.w*24.)/360.;
  float alpha=(45.+level*72.+rowLevels[row]*60.)/255.;
  tint=vec4(hsv(vec3(hue,.64-level*.24,.30+level*.66)),alpha);
  diameter=(.55+level*level*1.25)*density;
  center=vec2(position.x,viewport.y-position.y)*density;
  gl_PointSize=diameter+2.;
  gl_Position=vec4(2.*position.x/viewport.x-1.,1.-2.*position.y/viewport.y,0.,1.);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec4 tint;
 in float diameter;
 in vec2 center;
 out vec4 color;
 void main(){
  float distance=length(gl_FragCoord.xy-center);
  float edge=clamp(diameter*.5+.5-distance,0.,1.);
  color=vec4(tint.rgb,tint.a*edge);
 }`;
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
  gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();
  return null;
 }
 const buffer=gl.createBuffer(),position=gl.getAttribLocation(program,'position');
 const uniform=name=>gl.getUniformLocation(program,name);
 const viewport=uniform('viewport'),settings=uniform('settings'),density=uniform('density'),rowLevels=uniform('rowLevels[0]');
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.enableVertexAttribArray(position);
 gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
 gl.useProgram(program);
 gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 return {
  gl,
  draw(ink,field,levels,cols,rows,drift,high){
   const {width,height}=ink.canvas;
   if(canvas.width!==width)canvas.width=width;
   if(canvas.height!==height)canvas.height=height;
   gl.viewport(0,0,width,height);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.bufferData(gl.ARRAY_BUFFER,field,gl.STREAM_DRAW);
   gl.uniform2f(viewport,ink.width,ink.height);
   gl.uniform4f(settings,cols,rows,drift,high);
   gl.uniform1f(density,width/ink.width);
   gl.uniform1fv(rowLevels,levels);
   gl.drawArrays(gl.POINTS,0,cols*rows);
   ink.drawingContext.drawImage(canvas,0,0,ink.width,ink.height);
  },
  dispose(){
   gl.deleteBuffer(buffer);gl.deleteProgram(program);
   gl.getExtension('WEBGL_lose_context')?.loseContext();
   canvas.width=canvas.height=0;
  },
 };
}
for(let col=0;col<cols;col++){
 const u=col/(cols-1),du=1/(cols-1);
 waveform[col]=(wave(u-du*2)+2*wave(u-du)+3*wave(u)+2*wave(u+du)+wave(u+du*2))/9;
}
for(let row=0;row<rows;row++){
 const v=row/(rows-1),Y=meshY[row];
 const target=levels.length?levels[Math.min(levels.length-1,Math.floor(v*levels.length))]:energy;
 const rowEnergy=rowLevels[row]=follow(rowLevels[row],target,.36);
 const secondaryRate=10.2+rowEnergy*1.8;
 const standing=Math.cos((Y-source.y)*(a.presetParams?.standingWaveSpacing??7.4))*Math.cos(phase);
 const waveWeight=(.009+rowEnergy*.018)*Math.sin(Y*1.52+phase*.43);
 const crossPhase=Y*8.2+phase*.39;
 const crossX=Math.cos(crossPhase)*high*.026,crossY=Math.sin(crossPhase)*high*.026;
 const hue=palette(v,0);
 const accent=row%6===0;
 if(!s.style){
  ink.stroke(hue,accent?57:72,accent?82+rowEnergy*18:42+rowEnergy*36,accent?98+energy*100:42+energy*77);
  ink.strokeWeight(accent?1.04+rowEnergy*.57:.50+rowEnergy*.34);
  meshContext.beginPath();
 }
 for(let col=0;col<cols;col++){
  const vertex=row*cols+col;
  // Two source families remain independent. A third fine cross-current listens
  // to high frequencies, while the actual waveform bends the whole sheet.
  const primary=Math.sin(fixedDistance[vertex]*primaryRate-phase);
  const secondary=Math.sin(movingDistance[vertex]*secondaryRate+secondaryPhase);
  const detail=crossSin[col]*crossX-crossCos[col]*crossY;
  let surface=primary+secondary;
  if(model===1)surface=1.4*secondary;
  if(model===2)surface=2.*standing*(crossCos[col]*nodalX+crossSin[col]*nodalY);
  // Fine ripples collect at constructive crossings and die out at nodes.
  const interference=model===0?.18+.24*surface*surface:model===2?.24:1;
  const z=surface*(.034+energy*.080)*surfaceDepth+waveform[col]*waveWeight*waveformDepth+detail*interference;
  const x=screenX[col],y=h/2+(Y*tilt+z)*unit,color=clamp(.5+z*2.8);
  const index=vertex*3;field[index]=x;field[index+1]=y;field[index+2]=color;
  if(s.style){
   if(!pointRenderer&&x>=-2&&x<=w+2&&y>=-2&&y<=h+2){
    s.pointBands[Math.round(color*(s.pointBands.length-1))].push(index);
   }
  }else if(col===0)meshContext.moveTo(x,y);
  else meshContext.lineTo(x,y);
 }
 if(s.style&&!pointRenderer){
  // Points in each row have space between them, so one fill can paint a shade
  // at a time while retaining the radius and position of every point.
  for(let shade=0;shade<s.pointBands.length;shade++){
   const points=s.pointBands[shade];
   if(!points.length)continue;
   const intensity=shade/(s.pointBands.length-1);
   ink.stroke(palette(v,intensity),64-intensity*24,30+intensity*66,45+intensity*72+rowEnergy*60);
   meshContext.fillStyle=meshContext.strokeStyle;
   meshContext.beginPath();
   for(const i of points){
    const x=field[i],y=field[i+1],color=field[i+2];
    const radius=(.55+color*color*1.25)*.5;
    meshContext.moveTo(x+radius,y);
    meshContext.arc(x,y,radius,0,TAU);
   }
   meshContext.fill();
   points.length=0;
  }
 }else if(!s.style)meshContext.stroke();
}
if(pointRenderer)pointRenderer.draw(ink,field,rowLevels,cols,rows,drift,high);
// Small bright ridges appear only where both waves rise together.
const crestBands=s.crestBands,crestLight=40+energy*75+m.pulse*45;
const crestDistances=model===1?movingDistance:fixedDistance;
for(let row=2;row<rows;row+=5){
 for(let col=1;col<cols;col+=3){
  const vertex=row*cols+col,i=vertex*3;
  const distance=crestDistances[vertex]-crestFront;
  const ripple=crestImpulse*Math.max(0,1-distance*distance*7);
  const crest=clamp((field[i+2]-.76+ripple*.048)/.24);
  if(crest>0)crestBands[Math.min(crestBands.length-1,Math.floor(crest*crestBands.length))].push(i);
 }
 for(let shade=0;shade<crestBands.length;shade++){
  const points=crestBands[shade];
  if(!points.length)continue;
  const crest=(shade+.5)/crestBands.length;
  ink.stroke(palette(row/rows,crest),23,100,crest*crestLight);
  const weight=.65+crest*.95;
  meshContext.beginPath();
  if(s.style){
   const radius=weight*.5;
   meshContext.fillStyle=meshContext.strokeStyle;
   for(const i of points){
    meshContext.moveTo(field[i]+radius,field[i+1]);
    meshContext.arc(field[i],field[i+1],radius,0,TAU);
   }
   meshContext.fill();
  }else{
   ink.strokeWeight(weight);
   for(const i of points){
    meshContext.moveTo(field[i-3],field[i-2]);
    meshContext.lineTo(field[i],field[i+1]);
   }
   meshContext.stroke();
  }
  points.length=0;
 }
}
// The shared compositor keeps the fresh mesh sharp over a softer echo.
window.avsCompositeFeedback(p,a,s,ink,(.15+energy*.13)*(a.presetParams?.waveMemory??1),3+high*1.5,audioDt,.9,null,true);
const ctx=p.drawingContext,cw=p.canvas.width,ch=p.canvas.height;
ctx.save();try{
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.filter='none';
 ctx.globalCompositeOperation='screen';
 const wash=ctx.createRadialGradient(cw*.5,ch*.48,0,cw*.5,ch*.48,Math.hypot(cw,ch)*.48);
 wash.addColorStop(0,`hsla(${palette(.28,.2)},62%,17%,.70)`);
 wash.addColorStop(.58,`hsla(${palette(.85,.6)},63%,10%,.48)`);
 wash.addColorStop(1,'rgba(1,3,12,0)');
 ctx.fillStyle=wash;ctx.fillRect(0,0,cw,ch);
 ctx.globalCompositeOperation='source-over';
 if(!s.vignette||s.vignette.width!==cw||s.vignette.height!==ch){
  const gradient=ctx.createRadialGradient(cw*.5,ch*.5,Math.min(cw,ch)*.28,cw*.5,ch*.5,Math.hypot(cw,ch)*.60);
  gradient.addColorStop(0,'rgba(0,3,10,0)');gradient.addColorStop(.66,'rgba(0,3,10,.08)');gradient.addColorStop(1,'rgba(0,3,10,.94)');
  s.vignette={width:cw,height:ch,gradient};
 }
 ctx.fillStyle=s.vignette.gradient;ctx.fillRect(0,0,cw,ch);
}finally{ctx.restore();}
if(a.showHUD)hint((globalThis.PutsI18n?.t('clique: move a fonte · W: linhas / pontos · waveform: relevo')??'clique: move a fonte · W: linhas / pontos · waveform: relevo'));
