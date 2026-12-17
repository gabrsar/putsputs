// @putsputs-sharp-canvas
// POLAR / observatório espiral: histórico facetado, sem emenda.
/* global p, a, s */
const dt=Math.min(.06,(a.dt??1/60)/Math.max(.2,a.rhythm?.speed??1)),w=p.width,h=p.height;
s.time=(s.time??0)+dt;
const t=s.time,model=a.presetParams?.model??0;
const sunset=((model&2)!==0);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const loud=strengths.length?Math.max(...strengths):0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const high=region(4000,22000);
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

// Amostragem triangular: frequência/waveform sobem e depois voltam.
const reflected=u=>{const q=((u%1)+1)%1;return q<=.5?q*2:2-q*2;};
const sample=(array,u)=>{
  if(!array.length)return 0;
  const pos=reflected(u)*(array.length-1),i=Math.floor(pos),f=pos-i;
  return (array[i]||0)*(1-f)+(array[Math.min(i+1,array.length-1)]||0)*f;
};

if(s.bandCount!==bands.length){s.smoothed=new Float32Array(bands.length);s.bandCount=bands.length;}
s.rows??=[];s.nextRow??=0;
for(let i=0;i<strengths.length;i++){
 const previous=s.smoothed[i],target=strengths[i];
 s.smoothed[i]=previous+(target-previous)*(1-Math.exp(-dt/(target>previous?.48:.77)));
}
const ease=(value,target,seconds)=>value+(target-value)*(1-Math.exp(-dt/seconds));
const smoothstep=(from,to,x)=>{const f=clamp((x-from)/(to-from));return f*f*(3-2*f);};
s.low=ease(s.low??0,low,.86);
s.high=ease(s.high??0,high,1.02);
s.energy=ease(s.energy??0,a.music?.energy??loud,.78);
if(t>=s.nextRow){
 s.rows.push({born:s.nextRow,values:s.smoothed.slice(),low:s.low,high:s.high,energy:s.energy});
 s.nextRow+=.10;
}
s.rows=s.rows.filter(row=>t-row.born<8);
p.background(2,4,13);
const ctx=p.drawingContext,light=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.hypot(w,h)*.48);
const energy=s.energy;
light.addColorStop(0,'rgba(54,34,119,'+(.17+energy*.23)+')');
light.addColorStop(.37,'rgba(12,64,108,'+(.09+s.high*.17)+')');
light.addColorStop(1,'rgba(1,5,18,0)');
ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
s.phase??=0;
s.phase+=dt*.049;
p.translate(w*.5,h*(sunset?.53:.5));p.rotate(sunset?Math.sin(s.phase)*.14:s.phase);
p.colorMode(p.HSB,360,100,100,255);p.noStroke();
const R=Math.hypot(w,h)*.58,TAU=Math.PI*2,segments=96;
// Perspectiva elíptica e torção por idade dão profundidade sem círculos pulsantes.
for(const row of s.rows){
  const age=(t-row.born)/8,fade=smoothstep(0,.095,age)*(1-smoothstep(.71,1,age));
  const radius=R*(.055+age*1.24),radialStep=R*1.24/(8*10)*.84;
  const twist=age*(.72+row.low*.17);
  for(let j=0;j<segments;j++){
    const u=j/segments,v=sample(row.values,u);if(v<=0)continue;
    const angle=u*TAU+twist,span=TAU/segments*.85;
    const crown=Math.sin(angle*5-age*6-row.born*.38)*(.002+row.low*.009);
    const power=((model&1)!==0)?Math.sqrt(v):v;
    const raised=(power*(((model&1)!==0)?.034:.018)+crown)*R,r1=radius+raised,r2=r1+radialStep*(.4+power*1.35);
    const hue=sunset?12+reflected(u)*38+age*35:(178+reflected(u)*168+age*44+row.born*.7+row.high*24)%360;
    const point=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r*.78-age*R*.08];
    p.fill(hue,72,45+power*55,power*fade*(163+row.energy*43));
    p.quad(...point(r1,angle),...point(r1,angle+span),...point(r2,angle+span),...point(r2,angle));
    if(j%3===0&&v>.55){p.stroke(hue,45,100,fade*(v-.55)*79);p.strokeWeight(.6);p.line(...point(r2,angle),...point(r2,angle+span));p.noStroke();}
  }
}
// O núcleo mostra o espectro atual, espelhado e interpolado.
p.noFill();p.blendMode(p.ADD);
for(let filament=0;filament<4;filament++){
  p.stroke(sunset?18+filament*11:(190+filament*55)%360,70,100,energy*70);p.strokeWeight(filament? .7:1.4);p.beginShape();
  for(let j=0;j<=192;j++){
    const u=j/192,theta=u*TAU;
    const r=R*(.085+sample(s.smoothed,u)*.036+filament*.011+Math.sin(theta*6-t*.38+filament*.6)*(.003+ s.low*.008));
    p.vertex(Math.cos(theta)*r,Math.sin(theta)*r*.78);
  }
  p.endShape(p.CLOSE);
}
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);
if(sunset){
 p.resetMatrix();
 const horizon=h*.53,bottom=h-horizon,source=ctx.canvas;
 const pixelY=source.height/h;
 ctx.save();
 try{
  ctx.fillStyle='#09071b';
  ctx.fillRect(0,horizon,w,bottom);
  ctx.globalAlpha=.57;
  ctx.filter='blur(1.5px)';
  ctx.translate(0,horizon);
  ctx.scale(1,-1);
  for(let y=0;y<bottom;y+=6){
   const slice=Math.min(6,bottom-y);
   const shift=Math.sin(y*.088-t*1.7)*Math.min(12,2+y*.05);
   ctx.drawImage(source,0,(horizon-y-slice)*pixelY,source.width,slice*pixelY,shift,-y-slice,w,slice);
  }
 }finally{ctx.restore();}
 const dusk=ctx.createLinearGradient(0,horizon,0,h);
 dusk.addColorStop(0,'rgba(86,38,66,.09)');
 dusk.addColorStop(1,'rgba(8,6,18,.92)');
 ctx.fillStyle=dusk;ctx.fillRect(0,horizon,w,bottom);
}
