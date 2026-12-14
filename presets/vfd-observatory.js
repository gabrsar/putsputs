// VFD · observatório de fósforo / Vidro, grades de eletrodos, fósforo apagado, filamentos, contatos e trilhas. Brilho localizado em torno do espectro.
/* global p, a, s */
// Standalone AVS-Lab draw body: p = p5, a = audio/inputs, s = persistent state.
const dt=Math.max(0,Math.min(a.analysisDt??a.dt??1/60,.08)),w=p.width,h=p.height;
const clamp=v=>Math.max(0,Math.min(1,v));
const PIXEL=false;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.rectMode(p.CORNER);
const cols=PIXEL?104:32,rows=PIXEL?36:20,pad=Math.min(w,h)*.07;
const left=pad*1.2,top=h*.26,displayW=w-left*2,displayH=h*.61,cw=displayW/cols,ch=displayH/rows;
if(!s.plate||s.plate.width!==w||s.plate.height!==h||s.plate.pixelDensity()!==(a.pixelDensity??1)){
 s.plate?.remove();s.screen?.remove();s.plate=p.createGraphics(w,h);s.screen=p.createGraphics(w,h);
 s.plate.pixelDensity(a.pixelDensity??1);s.screen.pixelDensity(a.pixelDensity??1);
 s.dispose=()=>{s.plate.remove();s.screen.remove();s.glass?.dispose();};
 const b=s.plate;b.background(1,3,4);b.noFill();b.stroke(70,112,108,70);b.strokeWeight(1);b.rect(pad*.5,pad*.45,w-pad,h-pad*.9,12);
 b.stroke(105,151,141,22);b.rect(pad*.7,pad*.65,w-pad*1.4,h-pad*1.3,9);
 // Visible inactive phosphor and a real-looking electrode lattice behind the display.
 for(let x=0;x<cols;x++)for(let y=0;y<rows;y++){
  const xx=left+x*cw,yy=top+y*ch;b.noStroke();b.fill(PIXEL?91:52,PIXEL?58:105,PIXEL?27:89,PIXEL?6:6);
  b.rect(xx+cw*.14,yy+ch*.17,cw*.72,ch*(PIXEL?.66:.53),Math.min(1.5,cw*.1));
 }
 // Fine woven control grid: recessed shadow, metal highlight and welded crossings.
 b.strokeWeight(.45);
 const mesh=Math.max(3,Math.min(cw,ch)*.34);
 for(let x=left;x<=w-left;x+=mesh){
  b.stroke(0,0,0,180);b.line(x+1,top-7,x+1,top+displayH+7);
  b.stroke(PIXEL?133:82,PIXEL?91:133,PIXEL?54:120,9);b.line(x,top-7,x,top+displayH+7);
 }
 for(let y=top;y<=top+displayH;y+=mesh){
  b.stroke(105,123,116,7);b.line(left-5,y,w-left+5,y);
 }
 for(let bank=0;bank<=8;bank++)for(let k=0;k<=12;k++){
  b.noStroke();b.fill(134,145,124,18);b.circle(left+bank*displayW/8,top+k*displayH/12,1.3);
 }
 b.strokeWeight(.45);
 for(let x=left;x<=w-left;x+=Math.max(3,cw*.5)){b.stroke(104,155,143,7);b.line(x,top-9,x,top+displayH+9);}
 for(let y=top-5;y<=top+displayH+5;y+=Math.max(3,ch*.5)){b.stroke(99,141,131,6);b.line(left-7,y,w-left+7,y);}
 // Grid frames, cathode filaments and little welded contacts, all under the glass.
 for(let bank=0;bank<8;bank++){
  const x=left+bank*displayW/8;b.stroke(111,155,143,42);b.noFill();b.rect(x+2,top-11,displayW/8-4,displayH+22,2);
  b.stroke(126,117,86,55);b.line(x+displayW/16,top-18,x+displayW/16,top+displayH+18);
  b.noStroke();b.fill(155,155,122,100);b.circle(x+displayW/16,top-17,2.5);b.circle(x+displayW/16,top+displayH+17,2.5);
 }
 for(let k=0;k<5;k++){const y=top+displayH*(k+.5)/5;b.stroke(170,104,66,30);b.strokeWeight(.6);b.line(left-15,y,w-left+15,y);}
 b.stroke(81,124,116,65);b.strokeWeight(1);for(let k=0;k<28;k++){const x=left+k/27*displayW;b.line(x,h-pad*.6,x,h-pad*.25);}
 b.noStroke();b.fill(126,178,155,95);b.textFont('monospace');b.textSize(Math.max(8,Math.min(11,w*.012)));b.textAlign(p.LEFT,p.TOP);b.text(PIXEL?'DOT MATRIX / 104 × 36':'FLUORESCENT ANALYZER / GRID DRIVE',left,h*.065);
}
p.background(1,2,3);p.image(s.plate,0,0,w,h);
const g=s.screen;g.clear();g.noStroke();
s.bars??=new Float32Array(cols);
const fft=a.detailMagnitude?.length?a.detailMagnitude:a.spectrum;
const binHz=a.detailMagnitude?.length?a.detailBinHz:a.binHz;
const count=PIXEL?cols*3/4:cols;
let maximum=0;
for(let i=1;i<(fft?.length??0);i++)maximum=Math.max(maximum,fft[i]);
const floor=a.detailMagnitude?.length?Math.max(.00014,maximum*.006):Math.max(.09,maximum*.075);
for(let x=0;x<cols;x++){
 if(PIXEL&&x%4===3)continue;
 const column=PIXEL?x-Math.floor(x/4):x;
 const lo=40*Math.pow(380,column/count),hi=40*Math.pow(380,(column+1)/count);
 const first=Math.max(1,Math.ceil(lo/binHz));
 const last=Math.min((fft?.length??0)-1,Math.max(first,Math.ceil(hi/binHz)-1));
 let signal=0;
 for(let i=first;i<=last;i++)signal=Math.max(signal,fft[i]);
 const target=signal>floor?clamp(Math.log(signal/floor)/Math.log(a.detailMagnitude?.length?380:9)):0;
 const value=s.bars[x]+(target-s.bars[x])*(1-Math.exp(-dt/(target>s.bars[x]?.028:.15)));
 s.bars[x]=value<.012?0:value;
 const height=s.bars[x]*rows;
 for(let row=0;row<Math.ceil(height);row++){
  const brightness=clamp(height-row)*(.46+.54*Math.pow(value,.65));
  if(brightness<.035)continue;
  const xx=left+x*cw,yy=top+(rows-1-row)*ch;
  g.fill(PIXEL?255:95,PIXEL?125+brightness*92:255,PIXEL?28+brightness*100:177+brightness*72,brightness*254);
  g.rect(xx+cw*.14,yy+ch*.17,cw*.72,ch*(PIXEL?.66:.53),Math.min(1.5,cw*.1));
 }
}
const ctx=p.drawingContext;
const seed=a.seed??1337;
if(!s.glass||s.glassWidth!==w||s.glassHeight!==h||s.glassSeed!==seed){
 s.glass?.dispose();s.glass=window.avsVfdGlass(p,seed,PIXEL);
 s.glassWidth=w;s.glassHeight=h;s.glassSeed=seed;
 s.glassTime=0;
}
s.glassTime+=dt;
// Seven-segment phosphor lives above the electrode grid; the pixel version uses a dot font.
const now=a.clock||{},clock=String(now.hour??0).padStart(2,'0')+String(now.minute??0).padStart(2,'0');
if(!PIXEL){
 const masks=[63,6,91,79,102,109,125,7,127,111],dh=Math.min(58,h*.095),dw=dh*.52;
 const segments=[[.1,0,.8,.1],[.87,.06,.1,.4],[.87,.54,.1,.4],[.1,.9,.8,.1],[.03,.54,.1,.4],[.03,.06,.1,.4],[.1,.45,.8,.1]];
 for(let d=0;d<4;d++)for(let j=0;j<7;j++){const q=segments[j],on=masks[+clock[d]]&(1<<j);g.fill(117,255,208,on?215:17);g.rect(left+d*dw*1.45+(d>1?dw*.25:0)+q[0]*dw,h*.11+q[1]*dh,q[2]*dw,q[3]*dh,1);}
}else{
 const font=['01110100011001110101110011000101110','00100011000010000100001000010001110','01110100010000100010001000100011111','11110000010000101110000010000111110','00010001100101010010111110001000010','11111100001000011110000010000111110','01110100001000011110100011000101110','11111000010001000100010000100001000','01110100011000101110100011000101110','01110100011000101111000010000101110'];
 const cell=Math.max(2,Math.min(6,h*.013));
 for(let d=0;d<4;d++)for(let y=0;y<7;y++)for(let x=0;x<5;x++){g.fill(111,255,208,font[+clock[d]][y*5+x]==='1'?210:14);g.rect(left+(d*7+x)*cell+(d>1?cell:0),h*.11+y*cell,cell*.70,cell*.70,.5);}
}
const clockEnd=left+(PIXEL?30*Math.max(2,Math.min(6,h*.013)):3.1*Math.min(58,h*.095));
const room=w-left-clockEnd;
if(room>28)window.avsMarquee(g,a,s,clockEnd,h*.158,room,Math.min(h*.042,room/10,31),PIXEL);
// All optical light comes from the same phosphor image, under the sharp segments.
ctx.save();
ctx.beginPath();ctx.roundRect(pad*.62,pad*.56,w-pad*1.24,h-pad*1.12,Math.max(2,pad*.19));ctx.clip();
s.glass.halo(ctx,g.canvas,s.glassTime);
ctx.restore();
p.image(g,0,0,w,h);
s.glass.surface(ctx,pad);
// Optical falloff and a restrained glass reflection leave the dark substrate readable.
ctx.save();
const vignette=ctx.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.18,w*.5,h*.5,Math.hypot(w,h)*.57);
vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.65)');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
ctx.restore();
