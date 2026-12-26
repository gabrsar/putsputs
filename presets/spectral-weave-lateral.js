// @putsputs-native-host-v1
// The original woven strips, mirrored around a vertical frequency axis.
/* global p, a, s */
const t=a.analysisTime??a.time;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const intensity=g=>g&&g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0;
const strengths=bands.map(intensity);
const {width:w,height:h,drawingContext:ctx}=p;
const model=a.presetParams?.model??0;
const columns=Math.max(1,bands.length),cellW=h/columns;
const duration=12,rate=12,slots=duration*rate+2;
const half=w/2, meter=Math.min(21,half*.12);
const travel=Math.max(0,half-meter);
const cellH=travel/(duration*rate);
if(a.mouse?.clicked)s.inward=!s.inward;
const stripHeight=Math.max(2,Math.ceil(cellH)+1);
const layout=bands.map(g=>`${g.low}:${g.high}`).join('|');
if(s.layout!==layout||t<s.sample){
 s.rows=[];s.layout=layout;s.sample=-Infinity;s.pending=[];s.serial=0;
}
if(!s.atlas){
 s.atlas=document.createElement('canvas');
 s.atlasContext=s.atlas.getContext('2d');
 s.dispose=()=>{s.atlas.width=s.atlas.height=0;};
}
const tileHeight=a.presetParams?.weaveCellHeight??.78;
const weavePace=a.presetParams?.weaveHighlightPace??.52;
function renderStrip(row){
 const ink=s.atlasContext,y=(row.serial%slots)*stripHeight;
 ink.clearRect(0,y,h,stripHeight);
 for(let k=0;k<columns;k++){
  const value=((model&2)!==0)&&!row.hits[k] ? 0 : row.values[k]||0;
  if(value<.01)continue;
  const strength=Math.sqrt(value);
  const inset=(1-strength)*cellW*.40;
  const x=k*cellW+inset,width=Math.max(.5,cellW-2*inset-1),height=Math.max(.8,cellH*.78)*tileHeight/.78;
  ink.fillStyle=row.colors[k];
  ink.globalAlpha=strength;ink.fillRect(x,y,width,height);
  // The alternating stitch pattern is baked with the captured amplitude and color.
  ink.fillStyle='#03040a';ink.globalAlpha=85/255;
  const threads=Math.max(2,Math.min(18,Math.floor(width/9))),step=width/threads;
  for(let j=0;j<threads;j++)if((j+row.serial+k)%2===0)ink.fillRect(x+j*step,y,Math.max(.6,step*.18),height);
  const reflection=.5+.5*Math.sin(row.born*weavePace-k*.37);
  ink.fillStyle='#d2e6ff';ink.globalAlpha=strength*(.23+reflection*.20);
  ink.fillRect(x,y,width,Math.min(1.2,height*(.18+reflection*.13)));
  if(row.hits[k]){
   ink.fillStyle='#ebf5ff';ink.globalAlpha=value*195/255;
   ink.fillRect(x,y,width,Math.min(1.4,height*.35));
  }
 }
}
if(s.width!==w||s.height!==h||s.columns!==columns||s.model!==model||s.tileHeight!==tileHeight||s.weavePace!==weavePace){
 s.tileHeight=tileHeight;s.weavePace=weavePace;
 s.width=w;s.height=h;s.columns=columns;s.model=model;
 s.atlas.width=Math.max(1,Math.ceil(h));s.atlas.height=slots*stripHeight;
 s.grid=new Path2D();
 for(let k=0;k<columns;k++)for(let j=1;j<5;j++){
  const x=(k+j/5)*cellW;
  s.grid.moveTo(x,0);s.grid.lineTo(x,travel);
 }
 for(const row of s.rows)renderStrip(row);
}
for(let k=0;k<bands.length;k++)s.pending[k]=s.pending[k]||Boolean(bands[k].hit&&bands[k].enabled);
while(s.rows.length&&t-s.rows[0].born>=duration)s.rows.shift();
if(t-s.sample>=1/rate){
 const row={born:t,values:strengths,colors:bands.map(g=>g.color),hits:s.pending,serial:s.serial++};
 s.rows.push(row);s.pending=[];s.sample=t;renderStrip(row);
}

const ageFade=(a.presetParams?.ageFade??.65);
const meterLength=(a.presetParams?.meterLength??1);
ctx.save();
ctx.globalCompositeOperation='source-over';
ctx.globalAlpha=1;
ctx.fillStyle='#03040a';ctx.fillRect(0,0,w,h);
// Keep frequency vertical on both halves, with local y pointing from each edge of
// the stage toward the central seam (or from the seam toward the edge).
for(const side of [-1,1]){
 ctx.save();
 const direction=s.inward?-side:side;
 const sourceX=s.inward?half+side*half:half;
 ctx.transform(0,1,direction,0,sourceX,0);
 ctx.beginPath();
 ctx.rect(0,0,h,half);
 ctx.clip();
 ctx.strokeStyle='rgba(100,130,165,.063)';ctx.lineWidth=.6;
 ctx.save();ctx.translate(0,meter);ctx.stroke(s.grid);ctx.restore();
 for(const row of s.rows){
  const age=(t-row.born)/duration,y=meter+age*travel;
  ctx.globalAlpha=Math.pow(1-age,ageFade);
  ctx.drawImage(s.atlas,0,(row.serial%slots)*stripHeight,h,stripHeight,0,y,h,stripHeight);
 }
 for(let k=0;k<bands.length;k++){
  ctx.fillStyle=bands[k].color;
  ctx.globalAlpha=strengths[k];
  const length=strengths[k]*meter*12/21*meterLength;
  ctx.fillRect(k*cellW+1,meter*.81-length,Math.max(.5,cellW-2),length);
 }
 ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(150,175,200,.118)';ctx.lineWidth=.7;
 ctx.beginPath();ctx.moveTo(0,meter);ctx.lineTo(h,meter);ctx.stroke();
 ctx.restore();
}
ctx.restore();
