// @putsputs-native-host-v1
// TAPEÇARIA / histórico em células, frequência × tempo, ataques em costuras.
/* global p, a, s */
const t=a.analysisTime??a.time;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const intensity=g=>g&&g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0;
const strengths=bands.map(intensity);
const {width:w,height:h,drawingContext:ctx}=p;
const model=a.presetParams?.model??0;
const lateral=Boolean(model&32),perspective=Boolean(model&1),attacks=Boolean(model&2);
const columns=Math.max(1,bands.length),stripWidth=lateral?h:w,cellW=stripWidth/columns;
const duration=12,rate=12,slots=duration*rate+2;
const half=w/2,meter=Math.min(21,half*.12);
const historyHeight=lateral?half-meter:Math.max(1,h-22);
if(lateral&&a.mouse?.clicked)s.inward=!s.inward;
const paletteAt=(index,original)=>{
 const fraction=index/Math.max(1,bands.length-1);
 if(model&4)return `hsl(${181+132*fraction} 100% 63%)`;
 if(model&8)return `hsl(${86+104*fraction} 100% 58%)`;
 if(model&16)return `hsl(${277+170*fraction} 100% 64%)`;
 return original;
};
const cellH=historyHeight/(duration*rate);
const stripHeight=Math.max(2,Math.ceil(cellH)+1);
const layout=bands.map(g=>`${g.low}:${g.high}`).join('|');
if(s.layout!==layout||t<s.lastTime){
 s.rows=[];s.layout=layout;s.tick=-1;s.origin=t;s.pending=[];s.serial=0;
}
s.lastTime=t;
if(!s.atlas){
 s.atlas=document.createElement('canvas');
 s.atlasContext=s.atlas.getContext('2d');
 s.dispose=()=>{s.atlas.width=s.atlas.height=0;};
}
const tileHeight=a.presetParams?.weaveCellHeight??.78;
const weavePace=lateral?(a.presetParams?.weaveHighlightPace??.52):(a.presetParams?.weaveTensionPace??.36);
function renderStrip(row){
 const ink=s.atlasContext,y=(row.serial%slots)*stripHeight;
 ink.clearRect(0,y,stripWidth,stripHeight);
 for(let k=0;k<columns;k++){
  const value=row.values[k]||0;
  if(value<.01||(attacks&&!row.hits[k]))continue;
  if(attacks&&!lateral){
   const glowWidth=cellW*(.40+value*.54);
   ink.fillStyle=paletteAt(k,row.colors[k]);ink.globalAlpha=.30+.66*value;
   ink.fillRect((k+.5)*cellW-glowWidth/2,y,glowWidth,Math.max(1,cellH*.95));
   ink.fillStyle='#f5f8ff';ink.globalAlpha=value*.92;
   ink.fillRect((k+.40)*cellW,y,cellW*.20,Math.max(1,cellH*.45));
   continue;
  }
  const strength=Math.sqrt(value);
  const inset=(1-strength)*cellW*.40;
  const x=k*cellW+inset,width=Math.max(.5,cellW-2*inset-1),height=Math.max(.8,cellH*.78)*tileHeight/.78;
  ink.fillStyle=paletteAt(k,row.colors[k]);
  ink.globalAlpha=strength;ink.fillRect(x,y,width,height);
  // The alternating stitch pattern is baked with the captured amplitude and color.
  const shimmer=.5+.5*Math.sin(row.born*weavePace+k*(lateral ? -.37 : .61));
  ink.fillStyle='#03040a';ink.globalAlpha=lateral?85/255:.26+shimmer*.14;
  const threads=Math.max(2,Math.min(18,Math.floor(width/9))),step=width/threads;
  for(let j=0;j<threads;j++)if((j+row.serial+k)%2===0)ink.fillRect(x+j*step,y,Math.max(.6,step*(lateral ? .18 : .12+shimmer*.12)),height);
  ink.fillStyle='#d2e6ff';
  ink.globalAlpha=lateral?strength*(.23+shimmer*.20):strength*85/255;
  ink.fillRect(x,y,width,lateral?Math.min(1.2,height*(.18+shimmer*.13)):Math.min(1,height*.24));
  if(row.hits[k]){
   ink.fillStyle='#ebf5ff';ink.globalAlpha=value*195/255;
   ink.fillRect(x,y,width,Math.min(1.4,height*.35));
  }
 }
}
if(s.width!==w||s.height!==h||s.columns!==columns||s.model!==model||s.tileHeight!==tileHeight||s.weavePace!==weavePace){
 s.tileHeight=tileHeight;s.weavePace=weavePace;
 s.model=model;
 s.width=w;s.height=h;s.columns=columns;
 s.atlas.width=Math.max(1,Math.ceil(stripWidth));s.atlas.height=slots*stripHeight;
 s.grid=new Path2D();
 for(let k=0;k<columns;k++)for(let j=1;j<5;j++){
  const x=(k+j/5)*cellW;
  s.grid.moveTo(x,0);s.grid.lineTo(x,historyHeight);
 }
 for(const row of s.rows)renderStrip(row);
}
for(let k=0;k<bands.length;k++)s.pending[k]=s.pending[k]||Boolean(bands[k].hit&&bands[k].enabled);
while(s.rows.length&&t-s.rows[0].born>=duration)s.rows.shift();
// Pin stitches to the analysis clock. Rounding each interval up to the
// next display frame left gaps in the fabric, even at a steady 60 Hz.
const tick=Math.floor((t-s.origin)*rate+1e-7);
if(tick>s.tick){
 const row={born:Math.min(t,s.origin+tick/rate),values:strengths,colors:bands.map(g=>g.color),hits:s.pending,serial:s.serial++};
 s.rows.push(row);s.pending=[];s.tick=tick;renderStrip(row);
}

const ageFade=(a.presetParams?.ageFade??.65);
const meterLength=(a.presetParams?.meterLength??1);
ctx.save();
ctx.globalCompositeOperation='source-over';
ctx.globalAlpha=1;
ctx.fillStyle='#03040a';ctx.fillRect(0,0,w,h);
if(lateral){
 // Mirror the same history around the stage center. A click swaps its origin.
 for(const side of [-1,1]){
  ctx.save();
  const direction=s.inward?-side:side;
  const sourceX=s.inward?half+side*half:half;
  ctx.transform(0,1,direction,0,sourceX,0);
  ctx.beginPath();ctx.rect(0,0,h,half);ctx.clip();
  ctx.strokeStyle='rgba(100,130,165,.063)';ctx.lineWidth=.6;
  ctx.save();ctx.translate(0,meter);ctx.stroke(s.grid);ctx.restore();
  for(const row of s.rows){
   const age=(t-row.born)/duration,y=meter+age*historyHeight;
   ctx.globalAlpha=Math.pow(1-age,ageFade);
   ctx.drawImage(s.atlas,0,(row.serial%slots)*stripHeight,h,stripHeight,0,y,h,stripHeight);
  }
  for(let k=0;k<bands.length;k++){
   ctx.fillStyle=paletteAt(k,bands[k].color);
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
 return;
}
// Keep even a tall strip out of the live meter at the bottom edge.
ctx.save();ctx.beginPath();ctx.rect(0,0,w,historyHeight);ctx.clip();
if(!perspective){ctx.strokeStyle='rgba(100,130,165,.063)';ctx.lineWidth=.6;ctx.stroke(s.grid);}
for(const row of s.rows){
 const age=(t-row.born)/duration;
 const depth=perspective?(1-age)/(1+age*1.45):1-age;
 const width=perspective?w*(.17+.83*depth):w;
 const thickness=perspective?Math.max(.65,stripHeight*(.52+.75*depth)):stripHeight;
 ctx.globalAlpha=Math.pow(1-age,ageFade);
 ctx.drawImage(s.atlas,0,(row.serial%slots)*stripHeight,w,stripHeight,(w-width)/2,depth*(historyHeight-cellH),width,thickness);
}
ctx.restore();
for(let k=0;k<bands.length;k++){
 ctx.fillStyle=paletteAt(k,bands[k].color);
 ctx.globalAlpha=strengths[k];
 ctx.fillRect(k*cellW+1,h-17,Math.max(.5,cellW-2),strengths[k]*12*meterLength);
}
ctx.globalAlpha=1;
ctx.strokeStyle='rgba(150,175,200,.118)';ctx.lineWidth=.7;
ctx.beginPath();ctx.moveTo(0,h-21);ctx.lineTo(w,h-21);ctx.stroke();
ctx.fillStyle='rgba(170,190,210,.47)';ctx.font='9px sans-serif';ctx.textAlign='left';ctx.textBaseline='top';
ctx.fillText((globalThis.PutsI18n?.t('AGORA')??'AGORA'),5,h-16);
ctx.restore();
