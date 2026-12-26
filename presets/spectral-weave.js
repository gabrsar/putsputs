// TAPEÇARIA / histórico em células, frequência × tempo, ataques em costuras.
/* global p, a, s */
const t=a.analysisTime??a.time;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const intensity=g=>g&&g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0;
const strengths=bands.map(intensity);
const {width:w,height:h,drawingContext:ctx}=p;
const columns=Math.max(1,bands.length),cellW=w/columns;
const duration=12,rate=12,slots=duration*rate+2;
const model=a.presetParams?.model??0;
const paletteAt=(index,original)=>{
 const fraction=index/Math.max(1,bands.length-1);
 if(model&4)return `hsl(${181+132*fraction} 100% 63%)`;
 if(model&8)return `hsl(${86+104*fraction} 100% 58%)`;
 if(model&16)return `hsl(${277+170*fraction} 100% 64%)`;
 return original;
};
const historyHeight=Math.max(1,h-22),cellH=historyHeight/(duration*rate);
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
const weavePace=a.presetParams?.weaveTensionPace??.36;
function renderStrip(row){
 const ink=s.atlasContext,y=(row.serial%slots)*stripHeight;
 ink.clearRect(0,y,w,stripHeight);
 for(let k=0;k<columns;k++){
  const value=row.values[k]||0;
  if(value<.01)continue;
  if(((model&2)!==0)){
   if(!row.hits[k])continue;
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
  const tension=.5+.5*Math.sin(row.born*weavePace+k*.61);
  ink.fillStyle='#03040a';ink.globalAlpha=.26+tension*.14;
  const threads=Math.max(2,Math.min(18,Math.floor(width/9))),step=width/threads;
  for(let j=0;j<threads;j++)if((j+row.serial+k)%2===0)ink.fillRect(x+j*step,y,Math.max(.6,step*(.12+tension*.12)),height);
  ink.fillStyle='#d2e6ff';ink.globalAlpha=strength*85/255;
  ink.fillRect(x,y,width,Math.min(1,height*.24));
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
 s.atlas.width=Math.max(1,w);s.atlas.height=slots*stripHeight;
 s.grid=new Path2D();
 for(let k=0;k<columns;k++)for(let j=1;j<5;j++){
  const x=(k+j/5)*cellW;
  s.grid.moveTo(x,0);s.grid.lineTo(x,historyHeight);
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
if(((model&1)===0)){ctx.strokeStyle='rgba(100,130,165,.063)';ctx.lineWidth=.6;ctx.stroke(s.grid);}
for(const row of s.rows){
 const age=(t-row.born)/duration;
 const depth=((model&1)!==0)?(1-age)/(1+age*1.45):1-age;
 const width=((model&1)!==0)?w*(.17+.83*depth):w;
 const thickness=((model&1)!==0)?Math.max(.65,stripHeight*(.52+.75*depth)):stripHeight;
 ctx.globalAlpha=Math.pow(1-age,ageFade);
 ctx.drawImage(s.atlas,0,(row.serial%slots)*stripHeight,w,stripHeight,(w-width)/2,depth*historyHeight,width,thickness);
}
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
