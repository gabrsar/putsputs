// @putsputs-native-host-v1
// @putsputs-blendable
// Díptico: as duas folhas de vidro se abrem com os espectros esquerdo e direito.
const {width:w,height:h,drawingContext:ctx}=p;
const t=a.analysisTime??a.time??0,dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const rangeCount=18,hold=1.2,step=1/9;
const clamp=(value)=>Math.max(0,Math.min(1,value));
if(!s.levels){
 s.levels=new Float32Array(rangeCount*2);
 s.edges=Array.from({length:rangeCount+1},(_,i)=>44*Math.pow(12500/44,i/rangeCount));
 s.echoes=[];s.last=-Infinity;
}
if(t<s.last){s.echoes.length=0;s.last=-Infinity;s.levels.fill(0);}
const stereo=a.stereo;
const separate=Boolean(stereo?.available&&stereo.left?.spectrum?.length&&stereo.right?.spectrum?.length&&stereo.left.binHz>0&&stereo.right.binHz>0);
const groups=separate?[]:Object.values(a.groups??{});
const rise=1-Math.exp(-dt/.042),fall=1-Math.exp(-dt/.24);
function channelLevel(channel,low,high){
 const {spectrum,binHz,rms}=channel;
 const from=Math.max(1,Math.floor(low/binHz+.5));
 const to=Math.min(spectrum.length,Math.max(from+1,Math.floor(high/binHz+.5)));
 let sum=0,peak=0;
 for(let j=from;j<to;j++){
  const value=clamp((spectrum[j]/255-.19)/.81);
  peak=Math.max(peak,value);sum+=value;
 }
 return (.56*peak+.44*sum/Math.max(1,to-from))*clamp((rms??0)*24);
}
for(let i=0;i<rangeCount;i++){
 const low=s.edges[i],high=s.edges[i+1];
 let mono=0;
 if(!separate)for(const group of groups){
  if(!group.enabled||group.low>=high||group.high<=low)continue;
  const db=group.db??-120;
  mono=Math.max(mono,a.visualLevel?a.visualLevel(db):clamp((db+78)/56));
 }
 for(let side=0;side<2;side++){
  const index=i+rangeCount*side;
  const target=separate?channelLevel(side?stereo.right:stereo.left,low,high):mono;
  const current=s.levels[index];
  s.levels[index]=current+(target-current)*(target>current?rise:fall);
 }
}
if(t-s.last>=step){s.echoes.push({time:t,levels:s.levels.slice()});s.last=t;}
while(s.echoes.length&&t-s.echoes[0].time>=hold)s.echoes.shift();

const size=Math.min(w,h),cy=h*.50,cx=w*.50;
if(s.w!==w||s.h!==h){
 s.w=w;s.h=h;
 const backdrop=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(w,h)*.57);
 backdrop.addColorStop(0,'#1b192b');backdrop.addColorStop(.5,'#0c1020');backdrop.addColorStop(1,'#050711');
 s.backdrop=backdrop;
}
const span=Math.min(w*.43,h*.52);
const rows=Math.min(h*.74,w*.99),height=rows/rangeCount;
const gap=Math.max(2,size*.010);
const hue=(i,side)=>side?18+i*1.8:194+i*3.2;
function drawSheet(levels,age,isEcho){
 for(let side=0;side<2;side++){
  const direction=side?1:-1;
  for(let i=0;i<rangeCount;i++){
   const unit=i/(rangeCount-1),level=levels[i+rangeCount*side];
   if(isEcho&&level<.04)continue;
   const arch=Math.sin(Math.PI*(.10+.80*unit)),y=cy+rows*(.5-unit);
   const root=gap+span*(.07+arch*.055+age*.22);
   const tip=span*(.22+arch*.29+level*.43)+age*span*.18;
   const bias=height*(.45+arch*.30);
   const x=cx+direction*root,xTip=cx+direction*tip;
   const pigment=hue(i,side);
   if(isEcho){
    ctx.strokeStyle=`hsl(${pigment} 78% 65%)`;
    ctx.lineWidth=Math.max(.65,size*.0011);
    ctx.globalAlpha=(1-age)*level*.24;
    ctx.beginPath();ctx.moveTo(x,y-height*.51);ctx.lineTo(xTip,y-bias);ctx.lineTo(x,y+height*.40);ctx.stroke();
    continue;
   }
   ctx.globalAlpha=1;
   ctx.fillStyle=`hsl(${pigment} 48% ${11+level*21}%)`;
   ctx.beginPath();ctx.moveTo(x,y-height*.50);ctx.lineTo(xTip,y-bias);ctx.lineTo(x,y+height*.40);ctx.closePath();ctx.fill();
   ctx.fillStyle=`hsl(${pigment} 68% ${17+level*38}%)`;
   ctx.beginPath();ctx.moveTo(x,y-height*.50);ctx.lineTo(xTip,y-bias);ctx.lineTo(x+direction*span*(.09+level*.08),y);ctx.closePath();ctx.fill();
   ctx.strokeStyle=`hsl(${pigment} 90% ${24+level*56}%)`;
   ctx.lineWidth=Math.max(.8,size*.00145);
   ctx.beginPath();ctx.moveTo(x,y-height*.50);ctx.lineTo(xTip,y-bias);ctx.stroke();
  }
 }
}
ctx.save();
ctx.fillStyle=s.backdrop;ctx.fillRect(0,0,w,h);
ctx.translate(cx,cy);
ctx.rotate(Math.sin(t*.38)*.043);
ctx.translate(-cx,-cy);
for(const row of s.echoes){
 const age=(t-row.time)/hold;
 if(age>.08)drawSheet(row.levels,age,true);
}
drawSheet(s.levels,0,false);
ctx.globalAlpha=1;
ctx.strokeStyle='#353950';ctx.lineWidth=Math.max(.7,size*.001);
ctx.beginPath();ctx.moveTo(cx,cy-rows*.55);ctx.lineTo(cx,cy+rows*.55);ctx.stroke();
ctx.restore();
