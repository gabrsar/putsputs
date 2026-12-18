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

if(!(model&16)&&s.radar)s.radar=null;
if(model&16)radarBeep();
else if(((model&8)!==0))phaseMonitor();
else if(model&1)analogBench(model>>1);
else blueCRT();

function radarBeep(){
 const short=Math.min(w,h),long=Math.max(w,h);
 const size=Math.min(long*1.07,short*2.1);
 const unit=640,center=unit/2,radius=center*.94,tau=Math.PI*2;
 const dt=Math.min(.15,a.analysisDt??a.dt??1/60);
 const threshold=.125,bands=80,minHz=35,maxHz=16000,ratio=maxHz/minHz;
 const octaves=Boolean(model&32),attacks=Boolean(model&64),persistent=Boolean(model&128);
 if(!s.radar){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=unit;
  const glow=document.createElement('canvas');
  glow.width=glow.height=unit/2;
  s.radar={time:0,echoes:[],glow:glow.getContext('2d'),ink:canvas.getContext('2d'),turn:0,speed:1,bleepAge:1,
   levels:new Float32Array(bands),pending:new Float32Array(bands),pitches:new Float32Array(bands)};
 }
 const state=s.radar,ink=state.ink;
 const old=state.turn,target=dt>0?Math.min(4,(a.dt??dt)/dt):state.speed;
 state.speed+=(target-state.speed)*(-Math.expm1(-dt/.44));
 state.turn+=dt*state.speed*.40;
 state.bleepAge+=dt;
 state.time+=dt;

 const groups=Object.values(a.groups??{}).sort((left,right)=>left.low-right.low);
 const fft=a.detailMagnitude?.length?a.detailMagnitude:null;
 const binHz=a.detailBinHz||a.binHz||24;
 let groupIndex=0,peak=0,peakPitch=0;
 for(let band=0;band<bands;band++){
  const lo=minHz*ratio**(band/bands),hi=minHz*ratio**((band+1)/bands);
  let level=0,hz=Math.sqrt(lo*hi);
  const first=Math.max(1,Math.ceil(lo/binHz)),end=Math.min(fft?.length??0,Math.ceil(hi/binHz));
  for(let bin=first;bin<end;bin++){
   const frequency=bin*binHz;
   while(groupIndex<groups.length&&groups[groupIndex].high<=frequency)groupIndex++;
   const candidate=groups[groupIndex],group=candidate?.low<=frequency?candidate:null;
   if(group&&!group.enabled)continue;
   const amplitude=fft[bin]*(group?.gain??1);
   const db=20*Math.log10(Math.max(amplitude,1e-8));
   const strength=a.visualLevel?.(db)??Math.min(1,amplitude*10);
   if(strength>level){level=strength;hz=frequency;}
  }
  if(!fft)for(const group of groups){
   if(!group.enabled||group.high<=lo||group.low>=hi)continue;
   const db=group.db??-120;
   const strength=a.visualLevel?.(db)??Math.max(0,Math.min(1,(db+72)/52));
   if(strength>level){level=strength;hz=Math.sqrt(Math.max(lo,group.low)*Math.min(hi,group.high));}
  }
  const pitch=Math.max(0,Math.min(1,Math.log(hz/minHz)/Math.log(ratio)));
  const previous=state.levels[band];
  state.levels[band]+=(level-previous)*(-Math.expm1(-dt/.13));
  const mark=attacks?Math.max(0,level-previous)*1.5:level;
  if(mark>=state.pending[band]){state.pending[band]=Math.min(1,mark);state.pitches[band]=pitch;}
  if(mark>peak){peak=mark;peakPitch=pitch;}
 }
 const spokes=256,last=Math.floor(state.turn*spokes),first=Math.floor(old*spokes)+1;
 if(last>=first){
  for(let tick=Math.max(first,last-15);tick<=last;tick++){
   const theta=tau*(tick%spokes)/spokes,cos=Math.cos(theta),sin=Math.sin(theta);
   for(let band=0;band<bands;band++){
    const amplitude=state.pending[band];
    if(amplitude<threshold)continue;
    const pitch=state.pitches[band];
    const octave=Math.floor(pitch*Math.log2(ratio))/Math.floor(Math.log2(ratio));
    const range=radius*(.99-.93*(octaves?octave:pitch**1.22));
    const x=center+cos*range,y=center+sin*range;
    state.echoes.push({x,y,dot:.55+amplitude*3.7,amplitude,time:state.time,
     color:`hsl(${106+pitch*70},92%,66%)`,ring:Boolean(model&256)&&amplitude>.36});
   }
  }
  state.pending.fill(0);
  if(!(model&512)&&peak>=threshold&&state.bleepAge>=.14){
   a.playRadarBleep?.(peakPitch,Math.min(1,peak),0);
   state.bleepAge=0;
  }
 }

 // Redraw from timestamps so rounding in an 8-bit alpha buffer cannot
 // leave a permanent bright residue, even at high refresh rates.
 const lifetime=persistent?4.6:2.25;
 ink.clearRect(0,0,unit,unit);
 let expired=0;
 for(const echo of state.echoes){
  const age=(state.time-echo.time)/lifetime;
  if(age>=1){expired++;continue;}
  ink.globalAlpha=(1-age)**1.65*(.52+.48*echo.amplitude);
  ink.fillStyle=echo.color;
  ink.beginPath();ink.arc(echo.x,echo.y,echo.dot,0,tau);ink.fill();
  if(echo.ring){
   ink.strokeStyle='#79ebbe';ink.lineWidth=.7;
   ink.beginPath();ink.arc(echo.x,echo.y,echo.dot+2.5,0,tau);ink.stroke();
  }
 }
 state.echoes.splice(0,expired);
 ink.globalAlpha=1;

 // Soft leading edge and a wider phosphor tail behind the rotating beam.
 const bearing=tau*(state.turn%1);
 const beam=ink.createConicGradient(bearing+.012,center,center);
 beam.addColorStop(0,'#39ffad00');
 beam.addColorStop(.91,'#39ffad00');
 beam.addColorStop(.974,'#39ffad38');
 beam.addColorStop(.994,'#68ffb67a');
 beam.addColorStop(.998,'#bcffdeeb');
 beam.addColorStop(1,'#69ffbe00');
 ink.fillStyle=beam;ink.fillRect(0,0,unit,unit);
 const glow=state.glow;
 glow.clearRect(0,0,unit/2,unit/2);
 glow.filter='blur(2.4px)';
 glow.drawImage(ink.canvas,0,0,unit/2,unit/2);

 ctx.fillStyle='#010606';ctx.fillRect(0,0,w,h);
 ctx.save();
 ctx.translate(w/2,h/2);ctx.scale(size/unit,size/unit);
 ctx.rotate(-.07);
 ctx.translate(-center,-center);
 const glass=ctx.createRadialGradient(center,center*.87,0,center,center,radius);
 glass.addColorStop(0,'#0c3024');glass.addColorStop(.87,'#051b15');glass.addColorStop(1,'#010606');
 ctx.fillStyle=glass;ctx.fillRect(0,0,unit,unit);
 ctx.globalAlpha=.72;ctx.drawImage(glow.canvas,0,0,unit,unit);
 ctx.globalAlpha=.90;ctx.drawImage(ink.canvas,0,0);
 ctx.globalAlpha=1;
 ctx.fillStyle='#00100938';
 for(let y=0;y<unit;y+=2)ctx.fillRect(0,y,unit,.72);
 const shade=ctx.createRadialGradient(center,center,0,center,center,radius*1.035);
 shade.addColorStop(0,'#01060600');shade.addColorStop(.74,'#01060609');
 shade.addColorStop(.94,'#01060647');shade.addColorStop(1,'#010606');
 ctx.fillStyle=shade;ctx.fillRect(0,0,unit,unit);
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
