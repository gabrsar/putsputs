// TAPEÇARIA / histórico em células, frequência × tempo, ataques em costuras.
/* global p, a, s */
const t=a.analysisTime??a.time;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const intensity=g=>g&&g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0;
const strengths=bands.map(intensity);
const w=p.width,h=p.height;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

const layout=bands.map(g=>`${g.low}:${g.high}`).join('|');
if(s.layout!==layout||t<s.sample){s.rows=[];s.layout=layout;s.sample=-10;s.pending=[];s.serial=0;}
s.rows ||= [];s.sample ??= -10;s.pending ||= [];
for(let k=0;k<bands.length;k++)s.pending[k]=s.pending[k]||Boolean(bands[k].hit&&bands[k].enabled);
// Capture colors and attacks with the row: subsequent input edits cannot rewrite history.
if(t-s.sample>=1/12){s.rows.push({born:t,values:[...strengths],colors:bands.map(g=>g.color),hits:[...s.pending],serial:s.serial++});s.pending=[];s.sample=t;}
s.rows=s.rows.filter(row=>t-row.born<12);
p.background(3,4,10);p.noStroke();p.rectMode(p.CORNER);
const columns=Math.max(1,bands.length),cellW=w/columns;
// Fine warp threads remain quiet enough to reveal gaps and silence in the music.
p.stroke(100,130,165,16);p.strokeWeight(.6);
for(let k=0;k<columns;k++)for(let j=1;j<5;j++){const x=(k+j/5)*cellW;p.line(x,0,x,h-22);}
p.noStroke();
for(const row of s.rows){
  const age=(t-row.born)/12,y=(1-age)*(h-22),cellH=(h-22)/144;
  for(let k=0;k<columns;k++){
    const value=row.values[k]||0;if(value<.01)continue;
    const ink=Math.sqrt(value),fade=Math.pow(1-age,.65),c=p.color(row.colors[k]);c.setAlpha(ink*255*fade);p.fill(c);
    const inset=(1-ink)*cellW*.40;
    const x=k*cellW+inset,width=Math.max(.5,cellW-2*inset-1),height=Math.max(.8,cellH*.78);
    p.rect(x,y,width,height);
    // Alternating over/under stitches give each recorded row a woven surface.
    p.fill(3,4,10,85*fade);
    const threads=Math.max(2,Math.min(18,Math.floor(width/9))),step=width/threads;
    for(let j=0;j<threads;j++)if((j+row.serial+k)%2===0)p.rect(x+j*step,y,Math.max(.6,step*.18),height);
    p.fill(210,230,255,ink*85*fade);p.rect(x,y,width,Math.min(1,height*.24));
    if(row.hits[k]){p.fill(235,245,255,value*195*(1-age));p.rect(x,y,width,Math.min(1.4,height*.35));}
  }
}
for(let k=0;k<columns;k++){
  if(!bands[k])continue;
  const value=strengths[k]||0,c=p.color(bands[k].color);c.setAlpha(value*255);p.fill(c);
  p.rect(k*cellW+1,h-17,Math.max(.5,cellW-2),value*12);
}

p.stroke(150,175,200,30);p.strokeWeight(.7);p.line(0,h-21,w,h-21);
p.noStroke();p.fill(170,190,210,120);p.textSize(9);p.textAlign(p.LEFT,p.TOP);p.text('AGORA',5,h-16);
