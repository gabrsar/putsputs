// @putsputs-native-host-v1
// @putsputs-blendable
// Prismas: cada coluna é uma faixa do espectro, e cada linha guarda um instante.
const {width:w,height:h,drawingContext:ctx}=p;
const t=a.analysisTime??a.time??0;
const dt=Math.min(.1,a.analysisDt??a.dt??1/60);
const lifetime=3.4, cadence=1/7;
const clamp=value=>Math.max(0,Math.min(1,value));
const colors=[
 [82,198,243],[82,198,243],[77,178,247],[90,147,244],
 [101,129,246],[132,117,246],[166,116,239],[197,117,229],
 [227,125,204],[241,136,169],[247,161,128],[249,190,99],
];
if(!s.levels){
 s.levels=new Float32Array(colors.length);
 s.rows=[];
 s.sample=-Infinity;
 s.edges=Array.from({length:colors.length+1},(_,i)=>34*Math.pow(12500/34,i/colors.length));
}
if(t<s.sample){s.sample=-Infinity;s.rows.length=0;s.levels.fill(0);}
const groups=Object.values(a.groups??{});
const attack=1-Math.exp(-dt/.055),release=1-Math.exp(-dt/.24);
for(let i=0;i<s.levels.length;i++){
 const low=s.edges[i],high=s.edges[i+1];
 let level=0;
 for(const group of groups){
  if(!group.enabled||group.low>=high||group.high<=low)continue;
  const db=group.db??-120;
  const value=a.visualLevel?a.visualLevel(db):clamp((db+79)/56);
  level=Math.max(level,value);
 }
 const current=s.levels[i];
 s.levels[i]=current+(level-current)*(level>current?attack:release);
}
if(t-s.sample>=cadence){
 s.rows.push({time:t,levels:s.levels.slice()});
 s.sample=t;
}
while(s.rows.length&&t-s.rows[0].time>lifetime)s.rows.shift();

const size=Math.min(w,h);
if(s.w!==w||s.h!==h){
 s.w=w;s.h=h;
 s.sky=ctx.createRadialGradient(w*.5,h*.36,0,w*.5,h*.44,Math.max(w,h)*.62);
 s.sky.addColorStop(0,'#141831');s.sky.addColorStop(.46,'#0c1022');s.sky.addColorStop(1,'#04060f');
}
const hue=(rgb,scale)=>{
 const [r,g,b]=rgb;
 return `rgb(${Math.round(r*scale)} ${Math.round(g*scale)} ${Math.round(b*scale)})`;
};
function face(paint,ax,ay,bx,by,cx,cy,dx,dy){
 ctx.fillStyle=paint;
 ctx.beginPath();
 ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(cx,cy);ctx.lineTo(dx,dy);
 ctx.closePath();ctx.fill();
}
function row(levels,age,live){
 if(age>=1)return;
 const depth=Math.pow(1-age,2.1),visibility=Math.pow(1-age,1.4);
 const spread=w*(.18+depth*.80),step=spread/colors.length;
 const baseline=h*(.30+.51*depth);
 const spacing=size*(.008+depth*.016);
 for(let i=0;i<colors.length;i++){
  const level=levels[i];
  const x=w*.5+(i-(colors.length-1)*.5)*step;
  const y=baseline+(x-w*.5)*.065;
  const half=step*.43, slant=spacing*.47, rise=size*(.015+level*.20)*(.22+.78*depth);
  const edge=colors[i], facets=.32+level*.57;
  ctx.globalAlpha=visibility*(live?.89:.47);
  face(hue(edge,facets*.40),x-half,y,x,y+spacing,x,y+spacing-rise,x-half,y-rise);
  face(hue(edge,facets*.22),x,y+spacing,x+half,y,x+half,y-rise,x,y+spacing-rise);
  face(hue(edge,facets*.78),x-half,y-rise,x,y-rise-slant,x+half,y-rise,x,y+spacing-rise);
  if(level>.035){
   ctx.globalAlpha=visibility*level*(live?.86:.37);
   ctx.strokeStyle=hue(edge,1);
   ctx.lineWidth=Math.max(.75,size*.0016*(.28+depth*.72));
   ctx.beginPath();ctx.moveTo(x-half,y-rise);ctx.lineTo(x,y+spacing-rise);ctx.lineTo(x+half,y-rise);
   ctx.stroke();
  }
 }
}
ctx.save();
ctx.fillStyle=s.sky;ctx.fillRect(0,0,w,h);
// Old rows preserve the band values that originally shaped their individual prisms.
for(const sample of s.rows){
 const age=(t-sample.time)/lifetime;
 row(sample.levels,Math.max(.052,age+.052),false);
}
row(s.levels,0,true);
ctx.restore();
