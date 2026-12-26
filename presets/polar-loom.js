// @putsputs-sharp-canvas
// @element-color 208
// POLAR / observatório espiral: histórico facetado, sem emenda.
/* global p, a, s */
const dt=Math.min(.06,(a.dt??1/60)/Math.max(.2,a.rhythm?.speed??1)),w=p.width,h=p.height;
s.time=(s.time??0)+dt;
const t=s.time,model=a.presetParams?.model??0;
const sunset=Boolean(model&2),superLive=Boolean(model&1),facets=Boolean(model&4),cold=Boolean(model&8),long=Boolean(model&16),torsion=Boolean(model&32);
const duration=long?12:8;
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
s.rows??=[];s.nextRow??=0;s.rowSerial??=0;
for(let i=0;i<strengths.length;i++){
 const previous=s.smoothed[i],target=strengths[i];
 s.smoothed[i]=previous+(target-previous)*(1-Math.exp(-dt/(target>previous?(superLive?.12:.23):(superLive?.36:.53))));
}
const ease=(value,target,seconds)=>value+(target-value)*(1-Math.exp(-dt/seconds));
const smoothstep=(from,to,x)=>{const f=clamp((x-from)/(to-from));return f*f*(3-2*f);};
s.low=ease(s.low??0,low,.86);
s.high=ease(s.high??0,high,1.02);
s.energy=ease(s.energy??0,a.music?.energy??loud,.78);
s.sheen=ease(s.sheen??0,a.reducedMotion?0:clamp(a.rhythm?.onset??0),.24);
if(t>=s.nextRow){
 // As faixas mais sustentadas ficam na trama por mais tempo.
 const hold=Math.min(.89,.65+s.energy*.18+s.high*.10);
 const id=s.rowSerial++;
 s.rows.push({hue:a.elementHue?.(id),born:s.nextRow,values:s.smoothed.slice(),low:s.low,high:s.high,energy:s.energy,hold,sheen:s.sheen});
 s.nextRow+=.10;
}
s.rows=s.rows.filter(row=>t-row.born<12);
p.background(2,4,13);
const ctx=p.drawingContext,light=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.hypot(w,h)*.48);
const energy=s.energy;
light.addColorStop(0,'rgba(54,34,119,'+(.17+energy*.23)+')');
light.addColorStop(.37,'rgba(12,64,108,'+(.09+s.high*.17)+')');
light.addColorStop(1,'rgba(1,5,18,0)');
ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
s.phase??=0;
s.phase+=dt*(a.presetParams?.loomSpin??.049);
p.translate(w*.5,h*(sunset?.53:.5));p.rotate(sunset?Math.sin(s.phase)*.14:s.phase);
p.colorMode(p.HSB,360,100,100,255);p.noStroke();
const R=Math.hypot(w,h)*(a.presetParams?.loomScale??.58),TAU=Math.PI*2,segments=96;
const historySpread=a.presetParams?.loomHistorySpread??1.24;
// Perspectiva elíptica e torção por idade dão profundidade sem círculos pulsantes.
for(const row of s.rows){
  const age=(t-row.born)/duration;if(age>=1)continue;
  const fade=smoothstep(0,.095,age)*(1-smoothstep(long?.80:row.hold??.71,1,age));
  const radius=R*(.055+age*historySpread),radialStep=R*historySpread/(duration*10)*.84;
  const sheen=(row.sheen??0)*(1-age);
  const twist=age*((a.presetParams?.loomAgeTwist??.72)+row.low*.33)+(torsion?age*age*(.8+row.low*3)*Math.sin(row.born*.63):0);
  for(let j=0;j<segments;j++){
    const u=j/segments,v=sample(row.values,u);if(v<=0)continue;
    const angle=u*TAU+twist,span=TAU/segments*.85;
    const crown=Math.sin(angle*5-age*6-row.born*.38)*(.002+row.low*.009);
    const power=v**(superLive?.43:.69);
    const raised=(power*(superLive?.087:.043)+crown)*R,r1=radius+raised,r2=r1+radialStep*(.4+power*1.35);
    const hue=row.hue??(sunset?12+reflected(u)*38+age*35:(cold?182+reflected(u)*87+row.high*18:(168+reflected(u)*184+age*57+row.born*.9+row.high*39)%360));
    const point=(r,theta)=>{const f=facets?1-.26*Math.abs(Math.cos(4*theta)):1;return [Math.cos(theta)*r*f,Math.sin(theta)*r*(a.presetParams?.loomRingAspect??.78)*f-age*R*.08];};
    p.fill(hue,superLive?96:88,55+power*(42+sheen*16),power*fade*(superLive?216+row.energy*39:190+row.energy*47));
    p.quad(...point(r1,angle),...point(r1,angle+span),...point(r2,angle+span),...point(r2,angle));
    if(j%3===0&&v>.55){p.stroke(hue,45,100,fade*(v-.55)*79);p.strokeWeight(.6);p.line(...point(r2,angle),...point(r2,angle+span));p.noStroke();}
  }
}
// O núcleo mostra o espectro atual, espelhado e interpolado.
p.noFill();p.blendMode(p.ADD);
for(let filament=0;filament<4;filament++){
  p.stroke(a.elementHue?.(filament,true)??(sunset?18+filament*11:(190+filament*55)%360),70,100,energy*70);p.strokeWeight(filament? .7:1.4);p.beginShape();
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
   // Each ripple carries the bass recorded when it left the horizon.
   const row=s.rows[s.rows.length-1-Math.floor(y/bottom*32)];
   const swell=row?.low??0,depth=y/bottom;
   const shift=Math.sin(depth*32-t*1.7+swell*.86)*Math.min(12,2+y*.05)
     *(a.reducedMotion?.25:.56+swell*.84);
   ctx.drawImage(source,0,(horizon-y-slice)*pixelY,source.width,slice*pixelY,shift-Math.abs(shift),-y-slice,w+2*Math.abs(shift),slice);
  }
 }finally{ctx.restore();}
 const dusk=ctx.createLinearGradient(0,horizon,0,h);
 dusk.addColorStop(0,'rgba(86,38,66,.09)');
 dusk.addColorStop(1,'rgba(8,6,18,.92)');
 ctx.fillStyle=dusk;ctx.fillRect(0,horizon,w,bottom);
}
