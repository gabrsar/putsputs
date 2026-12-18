// @putsputs-sharp-canvas
/* global p, a, s */
const ctx=p.drawingContext, {width:w,height:h}=p;
const wave=a.waveform??[];
const model=a.presetParams?.model??0;

function risingEdge(samples,limit){
 for(let i=1;i<limit;i++){
  if(samples[i-1]<0&&samples[i]>=0)return i;
 }
 return 0;
}

if(model&16)radarBeep();
else if(((model&8)!==0))phaseMonitor();
else if(model&1)analogBench(model>>1);
else blueCRT();

function radarBeep(){
 const r=Math.min(w,h)*.44,cx=w*.5,cy=h*.5,t=a.time,tau=Math.PI*2;
 const angle=((t*.46)%1)*tau;
 const level=Math.max(0,Math.min(1,a.bass??0));
 const state=s.radar??={blips:[],beat:false};
 const beat=Boolean(a.rhythm?.onset>.25||level>.52);
 if(beat&&!state.beat)state.blips.push({angle,r:r*(.20+Math.min(1,a.mid??0)*.76),born:t});
 state.beat=beat;
 state.blips=state.blips.filter(blip=>t-blip.born<2.2).slice(-24);
 ctx.fillStyle='#020b10';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(cx,cy);ctx.lineWidth=1;
 ctx.strokeStyle='#16434b';
 for(let i=1;i<=5;i++){ctx.beginPath();ctx.arc(0,0,r*i/5,0,tau);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,-r);ctx.lineTo(0,r);ctx.stroke();
 const field=ctx.createConicGradient(angle,0,0);
 field.addColorStop(0,'#4dffd000');field.addColorStop(.80,'#4dffd000');field.addColorStop(.997,'#4dffd06a');field.addColorStop(1,'#4dffd000');
 ctx.fillStyle=field;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
 for(const blip of state.blips){
  const x=Math.cos(blip.angle)*blip.r,y=Math.sin(blip.angle)*blip.r,age=t-blip.born;
  ctx.strokeStyle=`rgba(143,255,213,${(1-age/2.2)**2})`;
  ctx.beginPath();ctx.arc(x,y,2+age*20,0,tau);ctx.stroke();
 }
 ctx.strokeStyle='#b8ffdd';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*Math.cos(angle),r*Math.sin(angle));ctx.stroke();
 ctx.restore();
}
function blueCRT() {
 ctx.fillStyle = '#010308';
 ctx.fillRect(0, 0, w, h);
 const margin = w * .035, width = w - 2 * margin;
 ctx.lineWidth = 1;
 ctx.strokeStyle = '#0a1726';
 ctx.beginPath();
 for (let i = 0; i <= 12; i++) {
   const x = margin + i * width / 12;
   ctx.moveTo(x, h * .06);
   ctx.lineTo(x, h * .94);
 }
 for (let i = 0; i <= 8; i++) {
   const y = h * (.06 + .88 * i / 8);
   ctx.moveTo(margin, y);
   ctx.quadraticCurveTo(w/2,y+.16*(y-h/2),w-margin,y);
 }
 ctx.stroke();
 const span=Math.floor(wave.length*.72);
 const offset=risingEdge(wave,wave.length-span);
 let peak=0,travel=0,lastY=0;
 const path=new Path2D();
 for(let j=0;j<span;j++){
  const t=j/(span-1),value=wave[offset+j];
  peak=Math.max(peak,Math.abs(value));
  const x=margin+t*width,y=h*(.5-value*.43*(1-.08*(2*t-1)**2));
  if(j>0)travel+=Math.abs(y-lastY);
  lastY=y;
  if(j===0)path.moveTo(x,y);else path.lineTo(x,y);
 }
 window.avsScopeTrace(p,a,s,path,peak,'#0dd4f4','#e1ffff','crt',travel/h);
}

function analogBench(model) {
 const c=ctx;
 const unit = Math.min(w, h);
 const x = w * .065, y = h * .10, width = w - 2*x, height = h - 2*y;
 const mid = h/2;
 c.save();

 const glass = c.createRadialGradient(w*.44, h*.38, 0, w*.5, mid, Math.hypot(w,h)*.53);
 glass.addColorStop(0, '#030906');
 glass.addColorStop(.74, '#020503');
 glass.addColorStop(1, '#000201');
 c.fillStyle=glass;c.fillRect(0,0,w,h);
 const bend=xx=>1-.09*(2*xx/w-1)**2;
 c.beginPath();
 for (let i=0; i<=50; i++) {
   const xx=x+width*i/50, major=i%5===0;
   c.moveTo(xx, major ? mid-height*.5*bend(xx) : mid-unit*.005);
   c.lineTo(xx, major ? mid+height*.5*bend(xx) : mid+unit*.005);
 }
 for (let i=0; i<=40; i++) {
   const yy=y+height*i/40, major=i%5===0;
   if(major){
    c.moveTo(x,mid+(yy-mid)*bend(x));
    c.quadraticCurveTo(w/2,mid+(yy-mid)*(2-bend(x)),w-x,mid+(yy-mid)*bend(x));
   }else{c.moveTo(w/2-unit*.005,yy);c.lineTo(w/2+unit*.005,yy);}
 }
 c.strokeStyle = '#11221b';
 c.lineWidth = Math.max(.7, unit*.0011);
 c.stroke();
 if(((model&1)!==0)){
  c.beginPath();
  for(const offset of [-.24,.24]){
   c.moveTo(x,mid+height*offset);c.lineTo(w-x,mid+height*offset);
  }
  c.strokeStyle='#254238';c.stroke();
 }

 const left=a.stereo?.left?.waveform,right=a.stereo?.right?.waveform;
 const stereo=a.stereo?.available&&left?.length>2&&right?.length>2;
 const samples=((model&1)!==0)&&stereo?left:wave;
 const curves=((model&1)!==0)?[samples,stereo?right:samples]:[samples];
 const available=Math.min(...curves.map(curve=>curve?.length??0));
 const span=Math.min(Math.floor(available*(((model&2)!==0)?.92:.62)),Math.max(2,Math.round((a.sampleRate||48000)*(((model&2)!==0)?.03:.01))));
 const edge=risingEdge(samples,available-span);
 const start=edge===0?0:edge-1-samples[edge-1]/(samples[edge]-samples[edge-1]);
 let peak=0,travel=0;
 const trace=new Path2D();
 for(const [channel,curve] of curves.entries()){
  let lastY=0;
  const offset=((model&1)!==0)?(channel===0?-.24:.24):0;
  const gain=((model&1)!==0)?.22:.48;
  for(let i=0;i<span&&span>1;i++){
   const pos=start+i,j=Math.floor(pos);
   const v=curve[j]+(pos-j)*(curve[j+1]-curve[j]);
   peak=Math.max(peak,Math.abs(v));
   const xx=x+width*i/(span-1),yy=mid+height*offset-v*height*gain*bend(xx);
   if(i){travel+=Math.abs(yy-lastY);trace.lineTo(xx,yy);}
   else trace.moveTo(xx,yy);
   lastY=yy;
  }
 }
 window.avsScopeTrace(p,a,s,trace,peak,'#26efac','#e5fff7','bench/'+model,travel/h);
 c.restore();
}

function phaseMonitor() {
 const c=ctx;
 const size=Math.min(w,h), r=size*.445, cx=w/2, cy=h*.5;
 const left=a.stereo?.left?.waveform, right=a.stereo?.right?.waveform;
 const stereo=Boolean(a.stereo?.available && left?.length && right?.length);
 const l=stereo ? left : wave, rr=stereo ? right : l;
 const delay=stereo ? 0 : Math.min(16,Math.floor(l.length/8));
 c.save();
 c.fillStyle='#171817';
 c.fillRect(0,0,w,h);
 const lens=c.createRadialGradient(cx-r*.22,cy-r*.32,0,cx,cy,Math.hypot(w,h)*.57);
 lens.addColorStop(0,'#090602');
 lens.addColorStop(.84,'#050301');
 lens.addColorStop(1,'#010100');
 c.fillStyle=lens;c.fillRect(0,0,w,h);
 c.beginPath();
 for (let i=1;i<=4;i++) {
   c.moveTo(cx+r*i/4,cy);
   c.arc(cx,cy,r*i/4,0,Math.PI*2);
 }
 for (let i=0;i<72;i++) {
   const angle=i*Math.PI/36, dx=Math.cos(angle), dy=Math.sin(angle);
   const inner=i%9===0 ? 0 : i%3===0 ? .955 : .98;
   c.moveTo(cx+dx*r*inner,cy+dy*r*inner);
   c.lineTo(cx+dx*r,cy+dy*r);
 }
 c.lineWidth=Math.max(.7,size*.001);
 c.strokeStyle='#261c0d';
 c.stroke();
 c.textAlign='center';
 c.font=Math.max(9,size*.018)+'px monospace';
 c.fillStyle='#79613e';
 c.fillText(stereo ? 'M' : 'Σ',cx,cy-r*1.045);
 c.fillText(stereo ? 'S' : 'Δ',cx+r*1.08,cy+size*.006);
 // Rotate the stereo axes: identical channels rise vertically, opposite channels horizontally.
 const path=new Path2D();
 let peak=0,travel=0,lastX=0,lastY=0;
 for (let i=delay;i<Math.min(l.length,rr.length);i++) {
   const lv=l[i], rv=rr[i-delay];
   const gain=r*.88/Math.sqrt(1+.32*(lv*lv+rv*rv));
   const xx=cx+(rv-lv)*gain, yy=cy-(rv+lv)*gain;
   peak=Math.max(peak,Math.abs(lv),Math.abs(rv));
   if (i===delay) path.moveTo(xx,yy);
   else {
     travel+=Math.hypot(xx-lastX,yy-lastY);
     path.lineTo(xx,yy);
   }
   lastX=xx;lastY=yy;
 }
 window.avsScopeTrace(p,a,s,path,peak,'#ff992c','#fff2cf',stereo?'phase/stereo':'phase/mono',travel/size);
 c.restore();
}
