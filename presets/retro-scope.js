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
 const width=Math.min(w*1.07,h*2.18),height=h*1.16,cx=w*.5,cy=h*.5,tau=Math.PI*2;
 const octaves=Boolean(model&32),attacks=Boolean(model&64),long=Boolean(model&128),rings=Boolean(model&256);
 const dt=Math.min(.15,a.analysisDt??a.dt??1/60);
 const sectors=24,minHz=42,maxHz=14000,ratio=maxHz/minHz;
 const state=s.radar??={turn:0,speed:1,glints:[],returns:[],levels:new Float32Array(sectors),held:new Float32Array(sectors),frequency:new Float32Array(sectors),hits:new Float32Array(sectors)};
 const old=state.turn;
 const targetSpeed=dt>0?Math.min(4,(a.dt??dt)/dt):state.speed;
 state.speed+=(targetSpeed-state.speed)*(-Math.expm1(-dt/.44));
 state.turn+=dt*state.speed*.43;
 const angle=tau*(state.turn%1);
 const unit=512,center=unit/2,radius=unit*.454;
 if(!state.phosphor){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=unit;
  state.phosphor=canvas.getContext('2d');
  const grain=document.createElement('canvas');
  grain.width=grain.height=128;
  const noise=grain.getContext('2d'),pixels=noise.createImageData(128,128);
  let seed=(a.seed??1337)|0;
  for(let i=0;i<pixels.data.length;i+=4){
   seed=Math.imul(seed,1664525)+1013904223;
   pixels.data.set([98,223,186,seed>>>24<12?100:0],i);
  }
  noise.putImageData(pixels,0,0);
  state.grain=grain;state.seed=seed;state.elapsed=0;
 }
 const ink=state.phosphor;
 ink.globalCompositeOperation='destination-out';
 ink.fillStyle=`rgba(0,0,0,${1-Math.exp(-dt/(long?1.25:.64))})`;
 ink.fillRect(0,0,unit,unit);
 ink.globalCompositeOperation='lighter';
 ink.save();
 ink.translate(center,center);
 ink.globalAlpha=Math.min(1,dt*52);
 ink.beginPath();ink.arc(0,0,radius,0,tau);ink.clip();

 // Capture the spectrum continuously. A note that ends before the sweep
 // reaches it still has a short-lived return, with its original frequency.
 const groups=Object.values(a.groups??{}).sort((left,right)=>left.low-right.low);
 const fft=a.detailMagnitude?.length?a.detailMagnitude:null;
 const binHz=a.detailBinHz||a.binHz||24;
 let groupIndex=0, livePeak=0;
 for(let sector=0;sector<sectors;sector++){
  const lo=minHz*ratio**(sector/sectors),hi=minHz*ratio**((sector+1)/sectors);
  let strength=0,frequency=Math.sqrt(lo*hi);
  const first=Math.max(1,Math.ceil(lo/binHz)),last=Math.min(fft?.length??0,Math.ceil(hi/binHz));
  for(let bin=first;bin<last;bin++){
   const hz=bin*binHz;
   while(groupIndex<groups.length&&groups[groupIndex].high<=hz)groupIndex++;
   const candidate=groups[groupIndex],group=candidate?.low<=hz?candidate:null;
   if(group&&!group.enabled)continue;
   const amplitude=fft[bin]*(group?.gain??1);
   const level=a.visualLevel?.(20*Math.log10(Math.max(1e-8,amplitude)))??Math.min(1,amplitude*10);
   if(level>strength){strength=level;frequency=hz;}
  }
  if(first>=last){
   for(const group of groups){
    if(!group.enabled||group.high<=lo||group.low>=hi)continue;
    const level=a.visualLevel?.(group.db??-120)??Math.max(0,Math.min(1,((group.db??-120)+72)/52));
    if(level>strength){strength=level;frequency=Math.sqrt(Math.max(lo,group.low)*Math.min(hi,group.high));}
   }
  }
  livePeak=Math.max(livePeak,strength);
  const previous=state.levels[sector];
  state.levels[sector]+=(strength-previous)*(-Math.expm1(-dt/(strength>previous?.035:.22)));
  state.hits[sector]=Math.max(Math.max(0,strength-previous)*1.5,state.hits[sector]*Math.exp(-dt/.20));
  const held=state.held[sector]*Math.exp(-dt/.74);
  state.held[sector]=Math.max(held,strength);
  if(strength>=held)state.frequency[sector]=frequency;
 }
 state.silentFor=livePeak>=.075?0:(state.silentFor??0)+dt;
 const crossed=Math.floor(state.turn*sectors);
 const rangeAt=pitch=>radius*(.14+.72*(octaves?Math.floor(pitch*Math.log2(ratio))/Math.floor(Math.log2(ratio)):pitch));
 for(let tick=Math.max(Math.floor(old*sectors)+1,crossed-2);tick<=crossed;tick++){
  const sector=tick%sectors,hit=state.hits[sector];
  const strength=attacks?Math.max(hit,state.held[sector]*.32):state.held[sector];
  state.held[sector]=0;
  if(strength<.075)continue;
  const pitch=Math.max(0,Math.min(1,Math.log(state.frequency[sector]/minHz)/Math.log(ratio)));
  const bearing=sector/sectors*tau,range=rangeAt(pitch);
  state.glints.push({x:Math.cos(bearing)*range,y:Math.sin(bearing)*range,strength,age:0,pitch,hit});
  if(!(model&512)&&state.silentFor<.12)a.playRadarBleep?.(pitch,strength,(tick-crossed+2)*.014);
 }
 // Paint the entire interval the beam crossed, not one isolated line per frame.
 if(state.turn>old){
  ink.fillStyle='#30eaaa15';
  ink.beginPath();ink.moveTo(0,0);ink.arc(0,0,radius,tau*(old%1),tau*(old%1+state.turn-old));ink.fill();
 }
 // Each bearing reveals a train of weak returns, beginning at long range.
 // These are background scatter. The musical peaks still get their own echoes.
 const random=()=>{
  state.seed=Math.imul(state.seed,1664525)+1013904223;
  return (state.seed>>>0)/4294967296;
 };
 const radials=156;
 const energy=Math.min(1,Math.max(0,a.level??a.bass??0));
 const lastRadial=Math.floor(state.turn*radials);
 for(let tick=Math.max(Math.floor(old*radials)+1,lastRadial-24);tick<=lastRadial;tick++){
  const bearing=tau*(tick%radials)/radials;
  const count=9+Math.floor(9*energy);
  for(let i=0;i<count;i++){
   const progress=(i+random())/count;
   const range=radius*(.97-.91*progress);
   const direction=bearing+(random()-.5)*.052;
   const strength=.11+random()**2*(.41+.32*energy);
   state.returns.push({
    x:Math.cos(direction)*range,y:Math.sin(direction)*range,
    size:.36+random()**2*1.25,strength,delay:progress*.29
   });
  }
 }
 let pending=0;
 for(const dot of state.returns){
  dot.delay-=dt;
  if(dot.delay>0){state.returns[pending++]=dot;continue;}
  ink.fillStyle=`rgba(103,251,198,${dot.strength})`;
  ink.beginPath();ink.arc(dot.x,dot.y,dot.size,0,tau);ink.fill();
 }
 state.returns.length=pending;
 state.glints=state.glints.filter(dot=>dot.age<(long?1.75:1.05));
 for(const dot of state.glints){
  dot.age+=dt;
  const fade=Math.exp(-dot.age*(long?3.2:4.8)),hue=33+dot.pitch*159;
  ink.fillStyle=`hsla(${hue},100%,78%,${fade*dot.strength*.80})`;
  ink.beginPath();ink.arc(dot.x,dot.y,2.2+dot.strength*4.8+dot.hit*1.9,0,tau);ink.fill();
  ink.strokeStyle=`hsla(${hue},100%,65%,${fade*dot.strength*(rings?.72:.25)})`;
  ink.lineWidth=.85;ink.beginPath();ink.arc(dot.x,dot.y,5+dot.age*(rings?61:24),0,tau);ink.stroke();
 }
 ink.restore();

 ctx.save();
 ctx.fillStyle='#020509';ctx.fillRect(0,0,w,h);
 ctx.translate(cx-width/2,cy-height/2);ctx.scale(width/unit,height/unit);
 const glass=ctx.createRadialGradient(center*.78,center*.65,10,center,center,unit*.51);
 glass.addColorStop(0,'#153635');glass.addColorStop(.58,'#092526');glass.addColorStop(1,'#010609');
 ctx.fillStyle=glass;ctx.fillRect(0,0,unit,unit);
 ctx.save();
 ctx.strokeStyle='#6cebc63a';ctx.lineWidth=.8;
 for(let i=1;i<=4;i++){ctx.beginPath();ctx.arc(center,center,radius*i/5,0,tau);ctx.stroke();}
 // The fast spectral trace follows the music between passes of the beam.
 ctx.globalCompositeOperation='screen';
 for(let i=0;i<sectors;i++){
  const level=state.levels[i],hit=state.hits[i];
  const signal=attacks?Math.max(hit,level*.28):level;
  if(signal<.018)continue;
  const pitch=i/(sectors-1),theta=tau*i/sectors;
  const range=rangeAt(pitch);
  const span=Math.min(.15,.036+signal*.105);
  const hue=33+pitch*159;
  ctx.strokeStyle=`hsla(${hue},96%,68%,${Math.min(.83,signal*.67+hit*.30)})`;
  ctx.lineWidth=1+signal*3.8;
  ctx.beginPath();
  ctx.arc(center,center,range,theta-span,theta+span);
  ctx.stroke();
  const inner=range-Math.min(36,3+signal*31);
  ctx.strokeStyle=`hsla(${hue},98%,61%,${Math.min(.55,signal*.46+hit*.16)})`;
  ctx.lineWidth=.8+signal*1.5;
  ctx.beginPath();
  ctx.moveTo(center+Math.cos(theta)*inner,center+Math.sin(theta)*inner);
  ctx.lineTo(center+Math.cos(theta)*range,center+Math.sin(theta)*range);
  ctx.stroke();
 }
 ctx.globalCompositeOperation='source-over';
 ctx.beginPath();
 ctx.moveTo(center-radius,center);ctx.lineTo(center+radius,center);
 ctx.moveTo(center,center-radius);ctx.lineTo(center,center+radius);ctx.stroke();

 // Defocused copies separate toward opposite edges of the curved glass.
 ctx.globalCompositeOperation='screen';
 for(const [scale,x,y,alpha,filter] of [
  [1.055,-4,2,.49,'blur(3px) hue-rotate(108deg)'],
  [.974,3,-2,.36,'blur(1.5px) hue-rotate(-53deg)'],
  [1,0,0,.93,'none']
 ]){
  const side=unit*scale,edge=(unit-side)/2;
  ctx.globalAlpha=alpha;ctx.filter=filter;ctx.drawImage(ink.canvas,edge+x,edge+y,side,side);
 }
 ctx.globalAlpha=1;ctx.filter='none';
 // The live sweep is independent of the accumulated returns. A continuous
 // conic tail joins the beam and the previous phosphor without angular steps.
 const sweep=ctx.createConicGradient(angle,center,center);
 sweep.addColorStop(0,'#62ffd500');sweep.addColorStop(.85,'#62ffd500');
 sweep.addColorStop(.94,'#51f1ba19');sweep.addColorStop(.991,'#5effcf55');
 sweep.addColorStop(1,'#9dffe8a6');
 ctx.fillStyle=sweep;ctx.fillRect(0,0,unit,unit);
 const edge=ctx.createLinearGradient(center,center,center+Math.cos(angle)*radius,center+Math.sin(angle)*radius);
 edge.addColorStop(0,'#a8ffe3c8');edge.addColorStop(.66,'#78ffd298');edge.addColorStop(1,'#56ffc900');
 ctx.strokeStyle=edge;ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(center,center);
 ctx.lineTo(center+Math.cos(angle)*radius,center+Math.sin(angle)*radius);ctx.stroke();
 // Tile a subtle seeded receiver noise pattern with a stepped frame offset.
 state.elapsed+=dt;
 const noiseFrame=Math.floor(state.elapsed*16);
 const offsetX=noiseFrame*47%128,offsetY=noiseFrame*23%128;
 ctx.globalAlpha=.19;
 for(let x=-offsetX;x<unit;x+=128)for(let y=-offsetY;y<unit;y+=128)ctx.drawImage(state.grain,x,y);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 ctx.fillStyle='#00121239';
 for(let line=0;line<unit;line+=3)ctx.fillRect(0,line,unit,1);
 const sheen=ctx.createLinearGradient(0,0,unit*.85,unit*.72);
 sheen.addColorStop(0,'#c2fff33b');sheen.addColorStop(.42,'#c2fff309');sheen.addColorStop(.67,'#c2fff300');
 ctx.fillStyle=sheen;ctx.fillRect(0,0,unit,unit);
 const vignette=ctx.createRadialGradient(center,center,radius*.70,center,center,radius*1.10);
 vignette.addColorStop(0,'#02050900');vignette.addColorStop(.51,'#02050963');vignette.addColorStop(1,'#020509');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,unit,unit);
 ctx.restore();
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
