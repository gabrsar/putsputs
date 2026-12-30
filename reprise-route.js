// Reprise · Pista. The analysis uses only the original, time-stamped profile.
// No audio nodes, playback clock, canvas size or frame rate enter the model.
(()=>{
 'use strict';
 const {min,max,abs,log2}=Math;
 const clamp=(n,lo=0,hi=1)=>min(hi,max(lo,n));
 const db=p=>10*Math.log10(max(1e-10,p));
 const hop=.125,history=45;
 function empty(start){
  return {start,end:start,seconds:0,power:0,bass:0,spectral:0,weighted:0,hits:0};
 }
 function add(out,row,seconds,events){
  out.end+=seconds;out.seconds+=seconds;out.hits+=events;
  out.power+=seconds*row.power;out.bass+=seconds*row.bass;
  out.spectral+=seconds*row.spectral;out.weighted+=seconds*row.weighted;
 }
 function finish(c){
  for(const k of ['power','bass','spectral','weighted'])c[k]/=c.seconds;
  c.level=db(c.power);c.low=db(c.bass);
  c.share=c.spectral>1e-10?c.bass/c.spectral:0;
  c.bright=c.spectral>1e-10?c.weighted/c.spectral:0;
  c.rate=c.hits/c.seconds;
  return c;
 }
 function summary(cells,i,j){
  const s=empty(cells[i].start);
  for(;i<j;i++)add(s,cells[i],cells[i].seconds,cells[i].hits);
  return finish(s);
 }
 // Same power ranges as Rhythm. Confirm a local maximum on the next
 // measured hop and keep its original timestamp, even across live batches.
 function trackLights(run,row,t){
  if(row.bands){
   const detectors=run.detectors??=Array.from({length:3},()=>({power:0,mean:0,last:-Infinity}));
   let high=0;
   for(let j=48;j<row.bands.length;j++)high+=row.bands[j];
   const powers=[row.bass,max(0,row.spectral-row.bass-high),high];
   const blend=1-Math.exp(-(row.end-row.start)/.36);
   for(let band=0;band<3;band++){
    const d=detectors[band],p=powers[band];
    if(d.candidate&&p<=d.power){
     run.lights.push(d.candidate);
     d.last=d.candidate.t;
    }
    d.candidate=null;
    // Compare with each band's own background. Reject spectral leakage
    // and avoid trains of tiny adjacent peaks on a sustained note.
    if(t-d.last>=.14&&p>d.power&&p>max(1e-6,row.spectral*.002,d.mean*1.6)){
     const contrast=clamp((1-d.mean/p)*1.45-.49);
     const strength=clamp((db(p)+60)/45)*(.52+.48*contrast);
     d.candidate={t,band,strength};
    }
    d.mean+=(p-d.mean)*blend;
    d.power=p;
   }
  }
  if(row.events){
   run.marks.push(t);
   run.lights.push({t,band:-1,strength:clamp((row.flux||0)*3)});
  }
 }
 // Do not double-count attacks when a hop straddles a cell boundary.
 function collect(rows,from){
  const runs=[];
  let r,c,i=rows.length;
  while(i&&rows[i-1].end>from)i--;
  for(;i<rows.length;i++){
   const row=rows[i],t=(row.start+row.end)/2;
   let a=max(from,row.start);
   if(!r||a>r.end+1e-7){
    r={start:a,end:a,cells:[],marks:[],lights:[]};runs.push(r);c=null;
   }
   if(t>=a)trackLights(r,row,t);
   while(a<row.end-1e-9){
    if(!c||a>=c.start+hop-1e-9){
     c=empty(a);r.cells.push(c);
    }
    const b=min(row.end,c.start+hop);
    add(c,row,b-a,t>=a&&t<b?row.events:0);
    a=b;
   }
   r.end=row.end;
  }
  for(const r of runs){r.cells.forEach(finish);delete r.detectors;}
  return runs;
 }
 function difference(l,r){
  if(max(l.level,r.level)<-72)return 0;
  const d=abs(max(-64,l.level)-max(-64,r.level));
  // A band fraction alone is unstable when almost no sound remains.
  const weight=min(1,max(0,(min(l.level,r.level)+68)/24));
  const color=abs(log2((l.bright+180)/(r.bright+180)));
  return Math.hypot(d/6,weight*(l.share-r.share)/.39,weight*color/1.55,
   (l.rate-r.rate)/3.7);
 }
 function sections(r){
  const v=r.cells,n=v.length,peaks=[];
  // Compare two adjacent 1.75 s contexts. Prefer a sustained contrast over
  // short fluctuations, then keep the strongest of nearby candidates.
  for(let i=14;i<=n-14;i++){
   const strength=difference(summary(v,i-14,i),summary(v,i,i+14));
   if(strength>1)peaks.push({i,strength});
  }
  const cuts=[0,n];
  for(const p of peaks.sort((a,b)=>b.strength-a.strength))
   if(cuts.every(i=>abs(p.i-i)>=20))cuts.push(p.i);
  cuts.sort((a,b)=>a-b);
  const result=[];
  for(let j=1;j<cuts.length;j++){
   const start=cuts[j-1],end=cuts[j],s=summary(v,start,end);
   s.end=v[end-1].end;
   s.intensity=v.slice(start,end).reduce((sum,c)=>sum+c.heat*c.seconds,0)/s.seconds;
   const [title,story]=describe(s,result.at(-1));
   result.push({...s,title,story});
  }
  return result;
 }
 function describe(s,p){
  if(s.level<-72)return ['Pausa no som','O som quase desaparece. A pista fica plana.'];
  if(p){
   const gain=s.level-p.level,bass=s.low-p.low,rate=s.rate-p.rate;
   if(bass<-6&&s.share<.16&&p.share>.32&&s.rate>=1.5)
    return ['Menos peso','Os graves quase somem. Repare nos sons curtos que continuam.'];
   if(gain>4&&rate>1.3)return ['De volta com força','O som volta mais forte. Repare como os toques vêm mais juntos.'];
   if(bass>5&&s.share>.37&&s.low>-56)return ['Mais peso','Os graves voltam com força e a pista se alarga.'];
   if(bass<-5&&s.share<p.share-.14)return ['Menos peso','Os graves recuam. Ouça como o som fica mais leve.'];
   if(gain>3)return ['De volta com força','A música ganha força. Ouça como o som enche o espaço.'];
   if(gain<-3)return ['Som mais leve','A música fica mais suave. Repare no que ainda dá para ouvir.'];
   if(rate>1.35)return ['Mais movimento','Entram mais sons curtos. Siga os traços na pista.'];
   if(rate<-1.35&&s.rate>.5)return ['Mais espaço','Os toques se afastam. Ouça o espaço entre eles.'];
   if(s.bright>p.bright*1.55&&s.bright>500)return ['Mais brilho','Os sons agudos se destacam mais neste trecho.'];
   if(p.bright>s.bright*1.55&&p.bright>500)return ['Som aveludado','Os sons agudos recuam e o som fica mais macio.'];
  }
  if(s.rate<.5)return ['Som contínuo','Ouça como o som se mantém, quase sem interrupções.'];
  if(s.share>.55&&s.low>-48)return ['Graves em destaque','Os graves dão peso a este trecho. Veja como a pista fica larga.'];
  if(s.rate>=3)return ['Som marcado','Repare na sequência de sons curtos marcados na pista.'];
  return ['Em cruzeiro','A música segue com intensidade parecida.'];
 }
 // Keep a causal state per PCM source. Reading an older window never
 // redefines the coefficients, origin or coordinates of a completed cell.
 const streams=new WeakMap(),reserve=.250;
 function newRun(start){
  return {start,end:start,cells:[],marks:[],lights:[],parts:[],pending:empty(start),height:0};
 }
 function liveCell(r){
  const c=finish(r.pending),v=r.cells;
  v.push(c);
  c.t=c.start+c.seconds/2;c.quiet=c.level<-72;
  const slow=summary(v,max(0,v.length-6),v.length);
  const fast=summary(v,max(0,v.length-2),v.length);
  const strength=.53*slow.level+.21*max(slow.level-18,slow.low)+.85*min(8,slow.rate);
  // Adapt the reference slowly for NEW samples only. A bounded, leaky
  // integral of the slope keeps the full vertical scale fixed indefinitely.
  if(!c.quiet){
   r.reference??=strength;
   const slope=Math.tanh((strength-r.reference)/6);
   r.reference+=(strength-r.reference)*(1-Math.exp(-c.seconds/12));
   r.height+=(slope-r.height)*(1-Math.exp(-c.seconds/2.4));
   c.heat=.5+.48*slope;
   c.width=clamp((fast.low-r.reference+24)/29);
  }else c.heat=c.width=0;
  c.y=r.height+(c.quiet?0:.04*clamp((fast.level-slow.level)/10,-1,1));
  station(r,v.length-1,true);
  liveRolls(r);
  r.end=c.end;r.pending=empty(c.end);
  liveSection(r);
  // Keep a guard interval for the delayed clock, scrolling and drawing.
  while(v[0].end<r.end-history-2)v.shift();
  while(r.marks[0]<v[0].start)r.marks.shift();
  while(r.lights[0]?.t<v[0].start)r.lights.shift();
  while(r.parts[0].end<v[0].start)r.parts.shift();
 }
 function liveSection(r){
  const cells=r.cells,n=cells.length,parts=r.parts;
  // A local novelty peak becomes a boundary once we have both contexts.
  // The geometry never waits for the caption or a global ranking of cuts.
  if(n>=28){
   const i=n-14;
   const score=difference(summary(cells,i-14,i),summary(cells,i,n));
   if(r.peak&&r.peak.score>=score){
    const cut=r.peak.time,prior=parts.at(-1);
    if(cut-prior.start>=2.5){
     prior.end=cut;
     parts.push({start:prior.end});
    }
   }
   r.peak=score>1&&score>(r.score||0)?{score,time:cells[i].start}:null;
   r.score=score;
  }
  if(!parts.length)parts.push({start:cells[0].start});
  const s=parts.at(-1);
  s.end=r.end;
  // Hold each explanation while it is being read. Reconsider a long
  // passage only when a different description persists.
  if(s.story&&s.end-s.updated<2.5)return;
  let a=n-1;
  while(a&&cells[a-1].start>=s.start&&n-a<32)a--;
  const reading=summary(cells,a,n);
  const [title,story]=describe(reading,parts.at(-2));
  if(reading.seconds<.75){
   Object.assign(s,reading,{start:s.start,end:r.end,title:'Analisando a faixa…',story:''});
   return;
  }
  if(s.story&&story!==s.story&&s.candidate!==story){s.candidate=story;return;}
  Object.assign(s,reading,{start:s.start,end:r.end,title,story,updated:r.end,candidate:null});
 }
 function liveModel(q,padding=0){
  let stream=streams.get(q);
  if(!stream||q.end<stream.last){
   stream={runs:[],last:-Infinity};streams.set(q,stream);
  }
  const rows=q.rows;
  let i=rows.length;
  while(i&&rows[i-1].end>stream.last+1e-9)i--;
  for(;i<rows.length;i++){
   const row=rows[i],t=(row.start+row.end)/2;
   let r=stream.runs.at(-1);
   if(!r||row.start>stream.last+1e-7){
    if(r?.pending.seconds>1e-9)liveCell(r);
    r=newRun(row.start);stream.runs.push(r);
   }
   trackLights(r,row,t);
   for(let a=row.start;a<row.end-1e-9;){
    const c=r.pending,b=min(row.end,c.start+hop);
    const hit=t>=a&&t<b?row.events:0;
    add(c,row,b-a,hit);a=b;
    if(c.seconds>=hop-1e-9)liveCell(r);
   }
   stream.last=row.end;
  }
  const start=max(0,Math.floor(q.end/hop)*hop-history-padding);
  while(stream.runs.length>1&&stream.runs[0].end<start)stream.runs.shift();
  const runs=[],parts=[];
  for(const r of stream.runs){
   const cells=r.cells.filter(c=>c.end>start+1e-8);
   if(!cells.length)continue;
   const first=cells[0].start;
   runs.push({start:first,end:r.end,cells,spins:r.spins.slice(),marks:r.marks.filter(t=>t>=first&&t<=r.end),
    lights:r.lights.filter(p=>p.t>=first&&p.t<=r.end)});
   for(const s of r.parts)if(s.end>first)parts.push({...s,start:max(first,s.start)});
  }
  return {runs,parts,start,end:q.end,available:q.end,live:true};
 }

 // Interpolate against monotonic time, not packet arrival. The last cell
 // centre is the final safe interpolation point. No prediction across gaps.
 function liveTime(state,edge,safe,now,paused=false){
  const gap=(now-(state.tick??now))/1000,elapsed=clamp(gap,0,.05);
  // A hidden tab can miss an entire viewport. Re-anchor only if both
  // render and source clocks skipped, never on a late packet alone.
  const resumed=gap>1&&edge-state.edge>1&&!paused;
  state.tick=now;
  const target=max(0,edge-reserve);
  if(state.time==null||edge<state.edge||resumed){
   state.time=min(target,safe);
  }else if(!paused){
   const error=target-state.time-elapsed;
   const rate=clamp(1+error*1.5,.95,1.05);
   if(edge>=reserve)state.time=max(state.time,min(safe,state.time+elapsed*rate));
  }
  state.edge=edge;
  return state.time;
 }
 function cameraStart(t){
  // Transfer the movement from the marker to the viewport over two seconds.
  const u=max(0,t-history+1);
  return u<2?u*u/4:u-1;
 }

 function analyze(q){
  if(!q.duration)return liveModel(q);
  const runs=collect(q.rows,0),valid=[];
  for(const {cells} of runs)for(let i=0;i<cells.length;i++){
   const c=cells[i];
   const slow=summary(cells,max(0,i-5),min(cells.length,i+6));
   const fast=summary(cells,max(0,i-1),min(cells.length,i+2));
   c.t=c.start+c.seconds/2;
   c.strength=slow.level*.53+max(slow.level-18,slow.low)*.21+min(8,slow.rate)*.85;
   c.body=fast.low;c.detail=clamp((fast.level-slow.level)/10,-1,1);
   if(slow.level>-72)valid.push(c.strength);
  }
  valid.sort((a,b)=>a-b);
  const pct=f=>valid[Math.floor((valid.length-1)*f)]??-60;
  const range=max(6,pct(.92)-pct(.08)),center=(pct(.92)+pct(.08))/2;
  const parts=[];
  for(const run of runs){
   const cells=run.cells;
   let mean=0,count=0;
   for(const c of cells){
    c.quiet=c.level<-72;
    c.heat=c.quiet?0:clamp(.5+(c.strength-center)/range*.86);
    c.width=c.quiet?0:clamp((c.body-center+24)/29);
    if(!c.quiet){mean+=c.heat*c.seconds;count+=c.seconds;}
   }
   // Positive screen y points downhill. A local reference prevents a long
   // loud passage from pushing all later details out of the picture.
   mean/=count||1;
   const integral=[0];
   for(const c of cells)integral.push(integral.at(-1)+(c.quiet?mean:c.heat));
   let altitude=0;
   for(let i=0;i<cells.length;i++){
    const c=cells[i],lo=max(0,i-80),hi=min(cells.length,i+81);
    const local=(integral[hi]-integral[lo])/(hi-lo);
    const slope=c.quiet?0:c.heat-(.2*mean+.8*local);
    altitude+=slope*c.seconds;
    c.y=altitude+(c.quiet?0:.075*c.detail);
   }
   for(let i=0;i<cells.length;i++)station(run,i,false);
   run.spins=planRolls(run);
   parts.push(...sections(run));
  }
  return {runs,parts,start:0,end:q.duration,available:q.end,live:false};
 }

 // The ribbon and its contour lines are cached separately from the playhead.
 const ramp=[[89,161,255],[69,212,246],[78,234,200],[252,204,110],[255,136,91],[255,93,114]];
 function pigment(t){
  const f=clamp(t)*(ramp.length-1),i=min(ramp.length-2,Math.floor(f));
  const a=ramp[i],b=ramp[i+1],u=f-i;
  return 'rgba('+Math.round(a[0]+(b[0]-a[0])*u)+','+
   Math.round(a[1]+(b[1]-a[1])*u)+','+Math.round(a[2]+(b[2]-a[2])*u)+',';
 }
 function color(t,alpha=1){
  return pigment(t)+alpha+')';
 }
 function sample(points,t){
  const j=clamp(Math.floor((t-points[0].t)/hop),0,points.length-1);
  const a=points[j],b=points[j+1]||a,u=a===b?0:clamp((t-a.t)/(b.t-a.t));
  return {t,x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,w:a.w+(b.w-a.w)*u,heat:a.heat+(b.heat-a.heat)*u,quiet:a.quiet};
 }
 function landscape(model,w,h,z,prior){
  const live=model.live,canvas=prior?.canvas??document.createElement('canvas');
  // Align the cache to the absolute pixel grid. Slide it by an integer
  // occasionally, then translate it by the fractional camera offset at draw.
  const px=w/(live?history:model.end),pad=live?Math.ceil(px*3):0;
  const reuse=live&&prior?.model.live&&prior.w===w&&prior.h===h&&prior.z===z&&prior.model.end<=model.end;
  const width=Math.ceil(w)+pad;
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==Math.ceil(h))canvas.height=Math.ceil(h);
  const g=canvas.getContext('2d');
  let origin=reuse?prior.origin:0;
  if(live&&model.end*px-origin>width-2)origin=max(0,Math.floor(model.start*px));
  const x=t=>t*px-origin;
  const shift=reuse?origin-prior.origin:0;
  if(shift>0&&shift<width){
   g.save();g.globalCompositeOperation='copy';g.drawImage(canvas,-shift,0);g.restore();
  }
  // Keep a guard band wider than the edge glow to avoid seams.
  const bleed=Math.ceil(z*36+px*hop*2+3);
  const dirty=reuse?max(0,Math.floor(x(prior.model.end))-bleed):0;
  g.clearRect(dirty,0,width-dirty,canvas.height);
  g.save();g.beginPath();g.rect(dirty,0,width-dirty,canvas.height);g.clip();
  let low=Infinity,high=-Infinity;
  if(!live)for(const r of model.runs)for(const c of r.cells){low=min(low,c.y);high=max(high,c.y);}
  const span=live?2:max(1.5,high-low),mid=live?0:(low+high)/2,mesh=[];
  // Leave the same clearance for labels and attack ticks with or without hover.
  const halfWidth=min((w<h?29:23)*z,h*.069);
  const relief=min(h*(w<h?.54:.64),max(.31*h,h-2*(halfWidth+36*z)));
  for(const r of model.runs){
   const points=r.cells.map(c=>({t:c.t,x:x(c.t),y:h*.5+relief*(c.y-mid)/span,
    w:max(1,halfWidth*(.15+.85*c.width)),heat:c.heat,quiet:c.quiet}));
   const start=x(r.start),end=x(r.end);
   const at=t=>({...sample(points,t),x:x(t)});
   mesh.push({start:r.start,end:r.end,at,marks:r.marks});
   if(end<dirty-bleed)continue;
   const first=live?max(0,Math.floor((dirty-bleed-start)/(hop*px))):0;
   const rail=[...(first?[]:[at(r.start)]),...points.slice(first),at(r.end)];
   const ink=g.createLinearGradient(start,0,end,0);
   let last=-Infinity;
   for(const p of rail)if(live||p.x-last>=max(2,w/600)){
    ink.addColorStop(clamp((p.x-start)/(end-start)),p.quiet?'#516779':color(p.heat));
    last=p.x;
   }
   function path(k,depth=0,reverse=false){
    for(let j=0;j<rail.length;j++){
     const p=rail[reverse?rail.length-1-j:j];
     const y=p.y+p.w*k;
     g.lineTo(p.x,y+(h-y)*depth);
    }
   }
   function stroke(k,weight,opacity,depth=0){
    g.beginPath();path(k,depth);g.lineWidth=weight;g.globalAlpha=opacity;g.stroke();
   }
   function band(a,b,opacity,depth=0){
    g.beginPath();path(a);path(b,depth,true);g.closePath();g.globalAlpha=opacity;g.fill();
   }
   g.save();g.lineJoin='round';g.lineCap='round';
   g.fillStyle=g.strokeStyle=ink;
   // Fine contours echo the road into the dark, like the lines on a relief map.
   band(1,1,.042,1);
   for(let d=1;d<=36;d++){
    const depth=Math.pow(d/37,1.36);
    stroke(1,max(.55,z*.62),.27*(1-depth)**2,depth);
   }
   g.beginPath();
   for(let i=0;i<r.marks.length;i++){
    if(x(r.marks[i])<dirty-bleed)continue;
    const p=at(r.marks[i]);
    if(p.quiet)continue;
    g.moveTo(p.x,p.y+p.w);g.lineTo(p.x,h);
   }
   g.lineWidth=max(.5,.45*z);g.globalAlpha=.12;g.stroke();
   const fade=g.createLinearGradient(0,h*.63,0,h);
   fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
   g.globalCompositeOperation='destination-out';g.globalAlpha=1;g.fillStyle=fade;
   g.fillRect(start,0,end-start,h);g.globalCompositeOperation='source-over';g.fillStyle=ink;
   // A fine falloff keeps the two bright edges distinct on narrow screens.
   if(rail.some(p=>!p.quiet))for(let i=1;i<=13;i++){
    const d=1+i*i*.30,alpha=.17*Math.exp(-i*.31);
    stroke(-1,z*d,alpha);stroke(1,z*d,alpha*.71);
   }
   band(-1,1,.19);band(-1,-.72,.24);band(.84,1,.37);
   for(let j=-3;j<=3;j++)stroke(j/3,(abs(j)===3?1.6:.6)*z,abs(j)===3?.96:j===0?.58:.29);
   // A single stroke per material, even on tracks with thousands of attacks.
   const bars=new Path2D(),tips=new Path2D();
   let lastMark=-Infinity;
   for(const t of r.marks){
    if(x(t)<dirty-bleed)continue;
    const p=at(t);
    if((!live&&p.x-lastMark<2.15*z)||p.quiet)continue;
    lastMark=p.x;
    bars.moveTo(p.x,p.y-p.w);bars.lineTo(p.x,p.y+p.w);
    tips.moveTo(p.x,p.y-p.w-2*z);tips.lineTo(p.x,p.y-p.w-7*z);
   }
   g.lineWidth=max(.72,.8*z);g.globalAlpha=.78;g.stroke(bars);
   g.strokeStyle='#f4f9ef';g.globalAlpha=.86;g.lineWidth=max(.8,1.08*z);g.stroke(tips);
   g.strokeStyle='#fff9db';stroke(-1,max(.56,.62*z),.8);
   g.restore();
  }
  g.restore();
  return {canvas,mesh,x,w,h,z,origin,px};
 }
 // In both views the mark follows the media clock, even after a seek.
 function afterMark(marks,t){
  let lo=0,hi=marks.length;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if((marks[mid].t??marks[mid])<=t)lo=mid+1;else hi=mid;
  }
  return lo;
 }
 function attackPulse(marks,t,quiet,reduced){
  if(reduced||quiet)return 0;
  const i=afterMark(marks,t);
  return i?Math.exp(-12*(t-marks[i-1])):0;
 }
 // Limit the approach in both track distance (fast drops) and media time
 // (slow climbs). Live preview uses only attacks in the measured buffer.
 const laneCenter=band=>(band-1)*.61;
 const liveLead=.12;
 function padArrival(ahead,lead,live){
  return live?smooth(liveLead,0,lead):min(smooth(1.65,.28,ahead),smooth(1.26,.26,lead));
 }
 // The floor resolves with the notes, including on a measured rest.
 // Beyond the last sample there is no resolved road to show.
 function roadMist(ahead,lead,live,beyond){
  const unknown=max(1-padArrival(ahead,lead,live),smooth(0,.30,beyond));
  return smooth(.015,.32,ahead)*smooth(0,.76,unknown);
 }
 function mistField(){
  const haze=document.createElement('canvas');
  haze.width=haze.height=64;
  const g=haze.getContext('2d'),light=g.createRadialGradient(32,32,0,32,32,32);
  light.addColorStop(0,'#b5edff');light.addColorStop(.37,'#818aff88');light.addColorStop(1,'#6746ff00');
  g.fillStyle=light;g.fillRect(0,0,64,64);
  let seed=937;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grains=Array.from({length:4096},()=>({
   x:rand()*1.76-.88,height:rand()**2,phase:rand()*6.28,size:.0009+.0026*rand()**3
  }));
  return {haze,grains};
 }
 function playhead(g,x,y,z,heat,quiet,pulse){
  function circle(radius,fill){
   g.beginPath();g.arc(x,y,radius,0,2*Math.PI);g.fillStyle=fill;g.fill();
  }
  const radius=z*(32+12*pulse),light=g.createRadialGradient(x,y,0,x,y,radius);
  light.addColorStop(0,'#fffce9');light.addColorStop(.22,color(heat,.72));light.addColorStop(1,color(heat,0));
  if(!quiet)circle(radius,light);
  circle(z*(8+pulse*2),'#081522');circle(z*(5+pulse*2),'#fffce8');
  g.strokeStyle='#ffffffd8';g.lineWidth=1.15*z;g.beginPath();g.arc(x,y,(11+5*pulse)*z,0,Math.PI*2);g.stroke();
 }
 function spark(g,r,t,x,h,z,reduced){
  const p=r.at(t),y=p.y;
  g.save();
  const beam=g.createLinearGradient(0,y,0,h);
  beam.addColorStop(0,'#fff8d8e8');beam.addColorStop(1,'#fff8d853');
  g.strokeStyle=beam;g.lineWidth=max(1,z);
  g.beginPath();g.moveTo(x,y);g.lineTo(x,h);g.stroke();
  if(!reduced&&!p.quiet&&x>0){
   const distance=z*(33+76*p.heat),tail=g.createLinearGradient(x-distance,0,x,0);
   tail.addColorStop(0,'#fff6c900');tail.addColorStop(1,'#fff8dd');
   g.strokeStyle=tail;g.lineWidth=2.45*z;g.beginPath();
   const span=min(t-r.start,1.6,distance/max(.001,x-r.at(r.start).x)*(t-r.start));
   for(let j=0;j<=36;j++){
    const a=r.at(t-span*(1-j/36));g.lineTo(a.x,a.y);
   }
   g.stroke();
  }
  playhead(g,x,y,z,p.heat,p.quiet,attackPulse(r.marks,t,p.quiet,reduced));
  g.restore();
 }
 // Draw the key over the plot, without adding hit targets or moving the time axis.
 function plotKey(g,label,ui,x,y,w,z,rtl){
  const names=['Subida calma','Descida forte','Largura · graves','Traços · ataques','Posição'];
  const font=w<430*z?11:11.5;
  g.save();
  g.font='600 '+max(9,font*z)+'px DM, sans-serif';
  const measure=word=>Math.ceil(g.measureText(ui.t(word)).width);
  const fits=words=>words.reduce((s,k)=>s+measure(k),0)*.92+134*z<=w;
  const compact=!fits(names);
  const words=compact?[names[0],names[1],'Graves','Ataques',names[4]]:names;
  if(compact&&!fits(words)){words[0]='Suave';words[1]='Forte';}
  const widths=words.map(measure),sum=widths.reduce((a,b)=>a+b,0);
  const icon=compact?18*z:20*z,gap=clamp((w-sum-5*icon-14*z)/4,6*z,21*z);
  const fit=min(1,(w-14*z-5*icon-4*gap)/sum);
  const span=sum*fit+5*icon+4*gap+14*z;
  const left=x+(w-span)/2,mid=y+14*z;
  g.beginPath();g.roundRect(left,y+3*z,span,22*z,7*z);
  g.fillStyle='#091725f5';g.fill();g.strokeStyle='#56759275';g.lineWidth=max(.65,z*.75);g.stroke();
  let offset=7*z;
  for(let i=0;i<words.length;i++){
   const width=widths[i]*fit,dir=rtl?-1:1;
   const start=rtl?left+span-offset:left+offset;
   g.save();g.translate(start+dir*(icon-4*z)*.5,mid);g.scale(i===4?z:(icon-4*z)/18,z);
   g.lineCap='round';g.lineJoin='round';
   if(i<2){
    const dy=i===0?4:-4;
    g.strokeStyle=color(i===0?.16:.96);g.lineWidth=2.4;g.beginPath();
    g.moveTo(-8,dy);g.bezierCurveTo(-1,dy,1,-dy,8,-dy);g.stroke();
   }else if(i===2){
    g.beginPath();g.moveTo(-8,-1.5);g.lineTo(8,-5);g.lineTo(8,5);g.lineTo(-8,1.5);g.closePath();
    g.fillStyle='#4eeac84d';g.fill();g.lineWidth=1.25;g.strokeStyle=color(.4);g.stroke();
   }else if(i===3){
    g.strokeStyle='#fff9db';g.lineWidth=1.6;g.beginPath();
    for(let k=-6;k<=6;k+=6){g.moveTo(k,k?-3:-6);g.lineTo(k,4);}
    g.stroke();
   }else playhead(g,0,0,.43,.64,false,0);
   g.restore();
   label(words[i],start+dir*icon,mid+.4*z,font,'#e1ecf2',rtl?'right':'left',width,'DM, sans-serif',600);
   offset+=icon+width+gap;
  }
  g.restore();
  return names.map(k=>ui.t(k)).join(' · ');
 }
 function indexAt(parts,t){
  if(t==null)return -1;
  return parts.findIndex((s,i)=>s.start<=t&&(t<s.end||i===parts.length-1&&t<=s.end+1e-6));
 }
 function hoverAt(parts,t,previous,margin){
  const i=indexAt(parts,t),before=indexAt(parts,previous);
  if(i<0)return null;
  if(before>=0&&abs(i-before)===1){
   const edge=i>before?parts[i].start:parts[before].start;
   if(abs(t-edge)<margin)return previous;
  }
  return t;
 }
 function move(state,step){
  const parts=state.visible??state.model.parts;
  if(!parts.length)return;
  const i=indexAt(parts,state.keyTime??state.pin??state.time);
  const s=parts[(max(0,i)+parts.length+step)%parts.length];
  state.keyTime=(s.start+s.end)/2;
  state.interacted=true;
 }
 function escape(state,x,y){
  if(!state)return false;
  const previewing=state.preview!=null;
  if(!previewing&&state.pin==null)return false;
  if(!previewing)state.pin=null;
  state.keyTime=state.hoverTime=state.preview=null;
  state.dismiss={x,y};
  return true;
 }
 // Smooth the measured profile before deriving the grade for the ride.
 function ridePoint(run,t,live=false){
  const c=run.cells,n=c.length-1;
  const f=clamp((t-c[0].t)/hop,0,n),i=Math.floor(f),u=f-i;
  const a=c[i],b=c[min(i+1,n)];
  // A triangular kernel suppresses little steps in the surface normal.
  let y=0,w=0;
  for(let k=-5;k<=5;k++){
   const j=i+k-(live?5:0);
   const l=c[clamp(j,0,n)],r=c[clamp(j+1,0,n)],weight=6-abs(k);
   y+=(l.y+(r.y-l.y)*u)*weight;
   w+=(l.width+(r.width-l.width)*u)*weight;
  }
  return {y:y*.9744/36,w:.081+.033*w/36,heat:a.heat+(b.heat-a.heat)*u,quiet:a.quiet};
 }
 // A fixed panorama on a wider backing surface leaves room for camera
 // pitch and banking. Paint the clouds, stars and sun only once.
 function panorama(w,h){
  const sky=document.createElement('canvas');
  const span=min(h,w*1.12);
  // Overscan includes the rotated corners in both portrait and landscape.
  const diagonal=Math.hypot(w,h*1.22);
  const width=diagonal+1.26*span,height=diagonal+1.48*span;
  const scale=min(1,3370/width,2580/height);
  sky.width=Math.ceil(width*scale);sky.height=Math.ceil(height*scale);
  const g=sky.getContext('2d',{alpha:false}),W=sky.width,H=sky.height,Y=H*.5;
  const unit=span*scale;
  let seed=1337;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // A continuous sky on both sides of the rider, including when inverted.
  // Generate the broad dust clouds at low resolution once per viewport.
  const clouds=document.createElement('canvas');
  clouds.width=Math.ceil(W/5);clouds.height=Math.ceil(H/5);
  const dust=clouds.getContext('2d'),cols=clouds.width,rows=clouds.height;
  const pixels=dust.createImageData(cols,rows);
  const noiseMap=Float32Array.from({length:65536},rand);
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y);
   const u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
   const p=(j<<8)+i;
   return (noiseMap[p&65535]*(1-a)+noiseMap[(p+1)&65535]*a)*(1-b)+
    (noiseMap[(p+256)&65535]*(1-a)+noiseMap[(p+257)&65535]*a)*b;
  }
  for(let j=0,offset=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=(i/cols-.5)*W/unit,y=(j/rows-.5)*H/unit;
   const warp=noise(2*x+5,2*y+3)-.5;
   const band=y+x*.48+.16*Math.sin(3.5*x+.4)+warp*.38;
   const vein=band+.115*(noise(x*6,y*6)-.5);
   const cloud=.55*noise(5*x,6*y)+.26*noise(13*x,16*y)+.13*noise(36*x,34*y)+.06*noise(85*x,91*y);
   const mist=Math.exp(-4*band*band)*cloud;
   const light=Math.exp(-20*vein*vein)*max(0,cloud-.29);
   const blue=Math.exp(-7*(band-.58)**2)*cloud;
   const rose=smooth(-.45,.55,x-y*.6);
   pixels.data[offset++]=3+mist*(17+33*rose)+light*(61+97*rose)+blue*4;
   pixels.data[offset++]=6+mist*15+light*(43-24*rose)+blue*43;
   pixels.data[offset++]=20+mist*66+light*91+blue*79;
   pixels.data[offset++]=255;
  }
  dust.putImageData(pixels,0,0);
  g.drawImage(clouds,0,0,W,H);
  function halo(x,y,r,ink){
   const f=g.createRadialGradient(x,y,0,x,y,r);
   f.addColorStop(0,ink);f.addColorStop(1,ink.slice(0,7)+'00');
   g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);
  }
  for(let i=0;i<min(10000,470*W*H/(unit*unit));i++){
   const x=rand()*W,y=rand()*H,r=.52+rand()**8*unit*.0029;
   g.globalAlpha=.25+.73*rand();
   g.fillStyle=i%5?'#def4ff':'#ffc8ec';
   g.fillRect(x,y,r,r);
   if(i%43===0){
    halo(x,y,(.006+.0007*(i%12))*unit,'#86ccff82');
    g.fillRect(x-1,y-1,2,2);
    g.fillRect(x-.005*unit,y,.01*unit,.8);
    g.fillRect(x,y-.005*unit,.8,.01*unit);
   }
  }
  g.globalAlpha=1;
  // A warm sun and tilted orbital arcs give the eye a point of reference
  // for the roll without suggesting an altitude or a surface underneath.
  const sunX=W*.5+min(.255*w*scale,.45*unit),sunY=Y-unit*.18,R=unit*.105;
  halo(sunX,sunY,R*4.2,'#ff577367');
  halo(sunX,sunY,R*2.1,'#ff9656b8');
  g.save();g.translate(sunX,sunY);g.rotate(-.32);
  for(const r of [1.69,2.74,2.86,4.38]){
   g.beginPath();g.ellipse(0,0,R*r,R*r*.25,0,0,Math.PI*2);
   g.lineWidth=max(.6,unit*.0012);
   g.strokeStyle=r===2.74?'#ffdaaaa6':'#ffadb963';g.stroke();
  }
  const sun=g.createLinearGradient(0,-R,0,R);
  sun.addColorStop(0,'#fffcd8');sun.addColorStop(.48,'#ffcb82');sun.addColorStop(1,'#ff508c');
  g.fillStyle=sun;g.beginPath();g.arc(0,0,R,0,2*Math.PI);g.fill();
  g.beginPath();g.ellipse(0,0,R*2.74,R*.685,0,0,Math.PI);
  g.strokeStyle='#fff3ba';g.lineWidth=max(1,.0022*unit);g.stroke();
  g.restore();
  // On a steep dive the sun is behind the rider. A cool crescent on the
  // opposite side of the sky keeps the direction of rotation readable.
  const moonX=W*.5+.08*unit,moonY=Y+.89*unit,r=.079*unit;
  halo(moonX,moonY,3.15*r,'#4058eb66');
  halo(moonX,moonY,1.47*r,'#38cdff99');
  g.save();g.translate(moonX,moonY);g.rotate(.51);
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
  const moon=g.createRadialGradient(0,.30*r,.34*r,0,.24*r,r*1.25);
  for(const [at,ink] of [[0,'#09112f'],[.43,'#101f52'],[.68,'#2243a5'],[.82,'#399dff'],[.94,'#6de9ff'],[1,'#e7ffff']])moon.addColorStop(at,ink);
  g.fillStyle=moon;g.fillRect(-r,-r,2*r,2*r);
  g.strokeStyle='#a3eaffaa';g.lineWidth=max(.8,unit*.0016);g.stroke();
  g.restore();
  halo(moonX-1.6*r,moonY+.62*r,r*.27,'#798cffaa');
  g.fillStyle='#9ddaff';g.beginPath();g.arc(moonX-1.6*r,moonY+.62*r,r*.073,0,Math.PI*2);g.fill();
  return {sky,width,height};
 }
 function rideQuality(ride,now,t){
  const dt=now-ride.tick,step=t-ride.time;
  ride.tick=now;ride.time=t;
  // A slower device keeps the view and the near structure.
  if(!(step>0&&step<.25&&dt>0&&dt<250)){
   ride.frames=ride.elapsed=ride.fastWindows=0;
  }else{
   ride.elapsed+=dt;ride.frames++;
   if(ride.elapsed>=1600){
    // This local budget controls only the distant rails and mist. Allow a
    // steady 50 Hz host to recover too, with a dead band near the cut.
    const mean=ride.elapsed/ride.frames;
    if(mean>21){
     if(ride.probing)ride.waitWindows=min(18,2*(ride.waitWindows||3));
     ride.quality=max(0,ride.quality-1);
     ride.fastWindows=ride.probing=0;
    }else{
     if(ride.probing){
      ride.probing--;
      if(!ride.probing)ride.waitWindows=3;
     }
     ride.fastWindows=mean<=20.4&&ride.quality<2?(ride.fastWindows||0)+1:0;
     if(ride.fastWindows>=(ride.waitWindows||3)){
      ride.quality++;
      ride.fastWindows=0;
      ride.probing=2;
     }
    }
    ride.frames=ride.elapsed=0;
   }
  }
  return ride.quality;
 }
 const smooth=(from,to,v)=>{const n=clamp((v-from)/(to-from));return n*n*(3-2*n);};
 const buildLength=2.3;
 function constructionTime(ride,t,playing,skip=false){
  const previous=ride.trackTime;
  ride.trackTime=t;
  const begun=ride.build!=null&&ride.build>0;
  const jumped=previous!=null&&(t<previous-.04||t-previous>(begun?.52:.95));
  if(skip||jumped)ride.build=buildLength;
  if(playing){
   ride.build??=0;
   if(previous!=null)ride.build=min(buildLength,ride.build+clamp(t-previous,0,.52));
  }
  return ride.build??0;
 }
 function ridePitch(run,t,live){
  const a=ridePoint(run,t-(live?.52:.36),live);
  const b=ridePoint(run,t+(live?0:.36),live);
  const slope=(b.y-a.y)/(live?.52:.72);
  const amount=abs(slope);
  return Math.sign(slope)*(amount<.30?amount:.30+.24*Math.tanh((amount-.30)/.24));
 }
 // Distances are in world units. Integrate speed in media time once, never
 // per display frame. Live cells get their own immutable station before
 // the sliding window can drop a predecessor.
 function station(run,i,live){
  const c=run.cells[i],prev=run.cells[i-1],dt=prev?c.t-prev.t:0;
  const slope=ridePitch(run,c.t,live);
  const grade=Math.tanh(4.6*slope);
  const target=c.quiet?.48:1.02+.86*(c.heat-.5)+grade*(grade>0?1.38:.60);
  const approach=(key,value,tau)=>prev?value+(prev[key]-value)*Math.exp(-dt/tau):value;
  c.speed=approach('speed',clamp(target,.42,2.82),.38);
  c.pitch=approach('pitch',1.02*grade,.16);
  c.gauge=approach('gauge',c.width,.23);
  // Drive the side meters with a 125 ms RMS envelope in media time.
  // A slower release keeps adjacent posts from flickering between hits.
  const level=c.quiet?0:Math.tanh(2.65*Math.sqrt(c.power));
  c.meter=approach('meter',level,prev&&level>prev.meter ? .20 : .40);
  c.distance=prev?prev.distance+(prev.speed+c.speed)*.5*dt:0;
 }
 function travelAt(run,t){
  const cells=run.cells,last=cells.length-1;
  const i=t>=cells[last].t?last:max(0,Math.floor((t-cells[0].t)/hop));
  const a=cells[i],b=cells[i+1]||a,dt=t-a.t;
  const u=b===a?0:clamp(dt/(b.t-a.t));
  return a.distance+dt*(a.speed+(b.speed-a.speed)*u*.5);
 }
 // Invert the same constant-acceleration segment using its exit speed.
 function railAt(run,d){
  const cells=run.cells;
  let lo=0,hi=cells.length;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if(cells[mid].distance<=d)lo=mid+1;else hi=mid;
  }
  const a=cells[max(0,lo-1)],b=cells[lo]||a;
  const ds=d-a.distance,f=b===a?0:clamp(ds/(b.distance-a.distance));
  const speed=Math.sqrt(a.speed*a.speed+(b.speed*b.speed-a.speed*a.speed)*f);
  const dt=2*ds/(a.speed+speed),u=b===a?0:clamp(dt/(b.t-a.t));
  return {t:a.t+dt,speed,pitch:a.pitch+(b.pitch-a.pitch)*u,
   width:.076+.045*(a.gauge+(b.gauge-a.gauge)*u),
   meter:a.meter+(b.meter-a.meter)*u,
   heat:a.heat+(b.heat-a.heat)*u,quiet:a.quiet};
 }
 // A sustained drop can earn one roll. A single loud hit or cruising
 // at high intensity on a flat section cannot. The thresholds are in
 // radians of track pitch and world units per second, not audio volume.
 const rollTime=2.35,rollGap=11,rollThreshold=.85;
 function plunge(c){
  if(c.quiet||c.speed<1.86||c.pitch<.44||c.heat<.60)return 0;
  return c.pitch+.32*c.heat;
 }
 function planRolls(run){
  const spins=[],radius=Math.round(1/hop),span=2*radius+1;
  let sum=0,count=0,best=null,mark=0;
  function finishDrop(){
   if(!best)return;
   const prev=spins.at(-1);
   if(prev&&best.mid-prev.mid<rollGap){
    if(best.strength<=prev.strength)return;
    spins.pop();
   }
   spins.push(best);
  }
  for(let i=0;i<run.cells.length;i++){
   const c=run.cells[i],power=plunge(c);
   if(!power){
    finishDrop();best=null;sum=count=0;continue;
   }
   sum+=power;
   if(++count<span)continue;
   if(count>span)sum-=plunge(run.cells[i-span]);
   const strength=sum/span;
   if(strength<rollThreshold||strength<=(best?.strength??0))continue;
   const center=run.cells[i-radius].t;
   // Centre the inversion on a nearby measured attack when available.
   while(mark<run.marks.length&&run.marks[mark]<center-.15)mark++;
   const mid=abs(run.marks[mark]-center)<.15?run.marks[mark]:center;
   if(mid<run.start+rollTime/2+.4||mid>run.end-rollTime/2-.25)continue;
   best={mid,strength};
  }
  finishDrop();
  return spins.map(({mid},i)=>({mid,sign:i%2?1:-1}));
 }
 function liveRolls(r){
  // Commit only after hearing a sustained drop. No prediction, lookahead
  // analysis or wall-clock timer, even when a PCM packet arrives late.
  const c=r.cells.at(-1),spins=r.spins??=[];
  while(spins[0]?.mid<c.t-history-3)spins.shift();
  if(plunge(c)<rollThreshold){r.diving=0;return;}
  const previous=r.diving||0;
  r.diving=previous+c.seconds;
  if(previous>=.875||r.diving<.875||c.t<(r.nextRoll??r.start+1.6))return;
  r.rollSign=-(r.rollSign??1);
  spins.push({mid:c.t+rollTime/2+.24,sign:r.rollSign});
  r.nextRoll=c.t+rollGap;
 }
 // Time is sampled independently at the eye and at each cross section.
 // The smooth lead-in and run-out keep the track tangent at both ends.
 function twist(spins,t){
  if(!spins?.length)return 0;
  let lo=0,hi=spins.length;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if(spins[mid].mid<t-rollTime/2)lo=mid+1;else hi=mid;
  }
  const roll=spins[lo];
  if(!roll||roll.mid>=t+rollTime/2)return 0;
  const u=clamp(.5+(t-roll.mid)/rollTime);
  return roll.sign*2*Math.PI*u*u*(3-2*u);
 }
 // Sweep a local frame down a twisting centreline. The turns are scenery,
 // while the grade, velocity, colour and gauge all follow the recording.
 function steering(d,speed,reduced){
  const a=d*.71+.4,b=d*1.19-1.8,c=d*.34+1.5;
  const yaw=.61*Math.sin(a)+.19*Math.sin(b)+.18*Math.sin(c);
  const curve=.61*.71*Math.cos(a)+.19*1.19*Math.cos(b)+.18*.34*Math.cos(c);
  const bank=Math.atan(curve*(.42+.54*speed));
  return {yaw:reduced?yaw*.32:yaw,bank:reduced?bank*.15:bank};
 }
 function rideCamera(run,t,reduced=false,live=false){
  const distance=travelAt(run,t),eye=railAt(run,distance);
  const back=travelAt(run,t-.19),prior=railAt(run,back);
  const here=steering(distance,eye.speed,reduced),past=steering(back,prior.speed,reduced);
  const look=steering(distance+.22,eye.speed,reduced);
  const rush=reduced?0:smooth(.76,2.56,eye.speed);
  // A short delay through a crest, a lean outwards and a little suspension
  // travel through the valley. Sampling the past also works after a seek.
  const lift=clamp((eye.pitch-prior.pitch)*2.6,-1,1);
  const spin=reduced?0:twist(run.spins,t);
  const roll=(.55*here.bank+.39*past.bank)*(1-.82*Math.sin(spin*.5)**2);
  const yaw=here.yaw*.48+look.yaw*.52;
  // Look through the next few metres of a tight crest. At low speed the
  // turn can otherwise be shorter than the camera's line of sight.
  const aim=live?eye.pitch:.25*eye.pitch+.47*railAt(run,distance+.21).pitch+
   .28*railAt(run,distance+.46).pitch;
  const pitch=reduced?aim*.42:aim-.13*(eye.pitch-prior.pitch);
  const height=reduced?.133:.126-.019*rush+.011*lift;
  const sway=-past.bank*(.020+.022*rush)-.009*(here.bank-past.bank);
  return {distance,eye,here,rush,yaw,pitch,roll,spin,height,sway};
 }
 function supports(parts){
  const strongest=[];
  for(let i=1;i<parts.length;i++){
   const p=parts[i],a=parts[i-1],strength=difference(a,p);
   if(abs(a.end-p.start)<1e-6&&strength>1.25)strongest.push({t:p.start,strength});
  }
  const rings=[];
  for(const p of strongest.sort((a,b)=>b.strength-a.strength)){
   if(rings.every(r=>abs(r-p.t)>=2.7))rings.push(p.t);
  }
  return rings.sort((a,b)=>a-b);
 }
 function rowSignal(q,t){
  const rows=q.rows;
  let a=0,b=rows.length;
  while(a<b){
   const i=(a+b)>>>1;
   if(rows[i].end<=t)a=i+1;else b=i;
  }
  const row=rows[a],wave=row?.wave;
  if(!wave?.length||t<row.start)return 0;
  // Use a bounded moving mean of the recorded waveform's magnitude.
  const j=clamp(Math.floor((t-row.start)/(row.end-row.start)*wave.length),0,wave.length-1);
  return (abs(wave[max(0,j-3)])+abs(wave[j])+abs(wave[min(wave.length-1,j+3)]))/(3*127);
 }
 // Local right, down and forward vectors. Pitch is positive downhill,
 // bank positive into a right turn. Roll affects the whole environment.
 function basis(yaw,pitch,bank){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const s=Math.sin(bank),c=Math.cos(bank);
  return [
   [cy*c-sy*sp*s,cp*s,-sy*c-cy*sp*s],
   [-cy*s-sy*sp*c,cp*c,sy*s-cy*sp*c],
   [sy*cp,sp,cy*cp]
  ];
 }
 // Roll the rails around an axis just above the deck (a heartline roll).
 // Keeping the rider close to the axis avoids a lateral snap at inversion.
 function trackFrame(yaw,pitch,bank,spin){
  const base=basis(yaw,pitch,bank);
  if(!spin)return {axes:base,offset:null};
  const axes=basis(yaw,pitch,bank*(1-.82*Math.sin(spin*.5)**2)+spin);
  return {axes,offset:axes[1].map((v,i)=>.1*(v-base[1][i]))};
 }
 function firstPerson(g,ride,run,t,x,y,w,h,live,q,rings,build,reduced,full,hues){
  const detail=ride.quality;
  if(!ride.sky||ride.w!==w||ride.h!==h){
   ride.sky=panorama(w,h);ride.w=w;ride.h=h;
  }
  const cam=rideCamera(run,t,reduced,live);
  const {distance,eye,here,rush,yaw,pitch,roll,spin,height,sway}=cam;
  const tilt=roll+spin-.28*Math.sin(spin*.5);
  const camera=basis(yaw,pitch,tilt);
  const portrait=smooth(1,1.95,h/w);
  const unit=min(h,w*1.12),f=min(h*1.01,w*(.93+.14*portrait))*(1-.30*rush);
  const fade=smooth(.35,1.29,build),open=smooth(.66,1.22,build);
  const ties=smooth(1.15,1.58,build),frame=smooth(1.34,1.86,build);
  const arches=smooth(1.60,2.02,build);
  const waveAlpha=(.72+.28*smooth(0,.37,build))*(1-smooth(.65,1.25,build));
  // Keep a cross section just behind the eye. When looking over a crest
  // the bottom of a tall screen can see below the rider's feet.
  const depth=detail===2?5.9:detail===1?5.25:4.65,near=-.068,step=.076;
  g.save();
  if(!full){g.beginPath();g.roundRect(x,y,w,h,min(w,h)*.037);g.clip();}
  const horizon=.415+.108*portrait,pulse=attackPulse(run.marks,t,eye.quiet,reduced);
  g.translate(x+w/2,y+h*horizon);
  const sky=ride.sky;
  g.save();g.rotate(-tilt);
  if(sky.sky.width<sky.width)g.imageSmoothingQuality='low';
  g.drawImage(sky.sky,-sky.width*.5-yaw*unit*.63,-sky.height*.5-pitch*unit*.72,sky.width,sky.height);
  g.restore();

  function stroke(path,ink,width){
   g.lineWidth=max(.65,width);g.strokeStyle=ink;g.stroke(path);
  }
  function beam(a,b,ink,width){
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);
   g.strokeStyle=ink;g.lineWidth=max(.6,width);g.stroke();
  }
  function quad(a,b,c,d,ink){
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);
   g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();
   g.fillStyle=ink;g.fill();
  }
  // Points fixed in space, so the trails stop or reverse on pause/seek.
  if(rush>.01&&frame>0){
   for(let i=0;i<(detail?112:60);i++){
    const angle=i*2.39996-tilt,phase=(distance*.68+i*i*.112652+1)%1;
    const r=.152/(1.17-phase),long=r*(1+r*1.04*rush);
    const dx=Math.cos(angle)*w,dy=Math.sin(angle)*h;
    g.globalAlpha=rush*frame*smooth(.16,.47,r)*(.32+.56*(i%5)/4);
    const head=[dx*long,dy*long],tail=[dx*r,dy*r],tint=i%4?'#c5edff':'#ff85ce';
    beam(tail,head,tint,unit*.0046*r);
    beam([dx*(r+long)*.5,dy*(r+long)*.5],head,'#ffffff',unit*.0011*r);
   }
   g.globalAlpha=1;
  }
  function local(v){
   return camera.map(a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2]);
  }
  const pitchOf=sample=>sample.pitch*(reduced?.42:1);
  const {axes:initial,offset:startOffset}=trackFrame(here.yaw,pitchOf(eye),here.bank,spin);
  const center=initial[1].map((v,i)=>(height+.020*portrait)*v-sway*initial[0][i]-(startOffset?.[i]??0));
  let forward=initial[2],previous=0;
  // Integrate from the rider outwards, then paint far to near. All three
  // coordinates of every rail, arch and tie go through the same projection.
  function project(d,index,ring=false){
   const s=distance+d,p=live?eye:railAt(run,s);
   const {yaw,bank}=steering(s,p.speed,reduced);
   const twistAngle=reduced?0:twist(run.spins,live?t+d/eye.speed:p.t);
   const {axes,offset}=trackFrame(yaw,pitchOf(p),bank,twistAngle);
   for(let i=0;i<3;i++)center[i]+=(forward[i]+axes[2][i])*.5*(d-previous);
   previous=d;forward=axes[2];
   const [cx,cy,cz]=local(offset?center.map((v,i)=>v+offset[i]):center);
   const right=local(axes[0]),down=local(axes[1]);
   const k=f/max(.050,cz,d);
   const point=(u,v=0)=>{
    const scale=f/max(.012,cz+right[2]*u+down[2]*v);
    return [(cx+right[0]*u+down[0]*v)*scale,(cy+right[1]*u+down[1]*v)*scale];
   };
   const signalAt=live?t-(depth-d)/eye.speed:p.t;
   const wave=waveAlpha>0&&!p.quiet&&signalAt>=run.start&&signalAt<=run.end?rowSignal(q,signalAt):0;
   const meter=live||p.t<=run.end?p.meter:0;
   const heat=p.quiet?.08:p.heat;
   // Every edge and sleeper at this distance shares the same RGB.
   const rgb=pigment(heat),ink=p.quiet?'#8ba6be':rgb+'1)';
   const alpha=d<.20?1:smooth(depth,depth-1.8,d)*smooth(.08,.34,cz/d);
   return {d,index,k,point,b:p.width,wave,meter,ink,rgb,alpha,ring,mist:0,twirl:abs(Math.sin(twistAngle*.5))};
  }
  const poses=[project(near,null)];
  // Quantize the regular sleepers in *distance*, keeping the special
  // arches and note pads attached to their original time in the song.
  const gates=[];
  for(const at of rings){
   if(at<t-1)continue;
   if(at>t+depth/.42+1)break;
   const d=travelAt(run,at)-distance;
   if(d>-.40&&d<depth+.40)gates.push(d);
  }
  let next=0;
  for(let j=Math.floor((distance+near)/step)+1;j*step<distance+depth;j++){
   const d=j*step-distance;
   while(next<gates.length&&gates[next]<=d){
    const gate=gates[next++];
    if(gate>near)poses.push(project(gate,null,true));
   }
   if(d>2.45&&j%(detail?2:4))continue;
   poses.push(project(d,j));
  }
  poses.push(project(depth,null));
  // The visible playhead sits on the centerline ahead of the camera.
  // Interpolate across ties to keep it steady, including through a roll.
  const focus=h*(.775-horizon),trail=new Path2D();
  let cursor=null;
  if(frame>0){
   let prev=poses[0].point(0);
   trail.moveTo(...prev);
   for(let i=1;i<poses.length&&poses[i].d<1.05;i++){
    const a=poses[i],b=poses[i-1],next=a.point(0);
    if(prev[1]>focus&&next[1]<=focus){
     const u=(prev[1]-focus)/(prev[1]-next[1]);
     cursor={x:prev[0]+(next[0]-prev[0])*u,d:b.d+(a.d-b.d)*u};
     trail.lineTo(cursor.x,focus);
     break;
    }
    trail.lineTo(...next);prev=next;
   }
  }
  // Evaluate the reveal at the same distance from the playhead as the
  // panels. The extrapolated live road has no future tempo information.
  if(cursor){
   ride.mist??=mistField();
   const end=travelAt(run,run.end)-distance;
   for(const p of poses){
    const ahead=p.d-cursor.d;
    const lead=live?ahead/eye.speed:railAt(run,distance+ahead).t-t;
    p.mist=roadMist(ahead,lead,live,ahead-end);
   }
  }
  // Line up both the white attack bars and the three peak lanes with the playhead.
  // Clip each light panel to the same slices as the track underneath it.
  const strikes=[0,0,0];
  if(cursor&&run.lights.length){
   const offset=distance-cursor.d,half=.031,lights=run.lights;
   const limit=afterMark(lights,t+(live?liveLead:1.26));
   const first=afterMark(lights,min(t-.32,railAt(run,offset+near-half).t));
   let i=0;
   for(let n=first;n<limit;n++){
    const {t:time,band,strength}=lights[n],lead=time-t;
    if(!reduced&&band>=0&&lead<=0&&lead>-.32)
     strikes[band]=max(strikes[band],(.36+.64*strength)*Math.exp(lead*15));
    const at=travelAt(run,time)-offset;
    if(at-half>2.8)break;
    if(at+half<near)continue;
    const arrival=padArrival(at-cursor.d,lead,live);
    if(!arrival)continue;
    const phase=time*137+t*21+band*13;
    while(i+1<poses.length&&poses[i+1].d<=at-half)i++;
    // Several bands can peak together, including between two ties.
    for(let j=i;j+1<poses.length&&poses[j].d<at+half;j++){
     const p=poses[j],span=poses[j+1].d-p.d;
     if(span>1e-6)(p.pads??=[]).push({band,strength,u:(at-p.d)/span,r:half/span,arrival,phase});
    }
   }
  }
  function portal(p){
   const {k,b,point:P,ring,ink}=p,edge=b*1.75;
   const arch=new Path2D();
   for(const [u,v] of [[-1,.015],[-1,-.145],[-.61,-.224],[.61,-.224],[1,-.145],[1,.015]]){
    const a=P(u*edge,v);
    arch.lineTo(a[0],a[1]);
   }
   g.save();g.globalAlpha*=arches*smooth(.015,.16,p.d);
   if(detail&&p.d<2.4){
    stroke(arch,p.rgb+'0.075)',k*.070);
    stroke(arch,p.rgb+'0.14)',k*.048);
   }
   stroke(arch,'#080e24',k*.029);
   stroke(arch,'#465385',k*.021);
   stroke(arch,'#161d40',k*.016);
   stroke(arch,ring?'#ffd68a':ink,k*.008);
   stroke(arch,ring?'#fff9da':'#e1fdff',k*.0025);
   for(const s of [-1,1]){
    beam(P(s*edge,.012),P(s*b,0),'#566d98',k*.012);
    beam(P(s*edge,-.028),P(s*edge,-.10),'#fcffff',k*.006);
    beam(P(s*edge*.54,-.207),P(s*edge*.14,-.207),ink,k*.004);
   }
   g.restore();
  }
  function helix(p){
   // Broken transverse lights trace the coming twist before the rider
   // reaches it. Leave an open seam above the moving ribbon.
   const {point:P,k,twirl}=p;
   const arc=new Path2D();
   for(const s of [-1,1]){
    for(let j=0;j<=10;j++){
     const theta=-.14+j*.143;
     const a=P(s*.217*Math.cos(theta),-.106-.217*Math.sin(theta));
     if(j===0)arc.moveTo(...a);else arc.lineTo(...a);
    }
   }
   g.save();g.globalAlpha*=twirl*arches*smooth(.015,.16,p.d);
   stroke(arc,'#755aff44',k*.020);
   stroke(arc,'#61e6ff',k*.004);
   stroke(arc,'#e7fcff',k*.0015);
   g.restore();
  }
  function structure(p,gate){
   const {k,b,point:P,index,ink,meter}=p;
   const post=!gate&&index%3===0;
   const reach=b*(gate?1.78:post?1.30:1.04);
   if(frame>0&&(gate||index%8===0)){
    // A suspended spine with paired braces below each bearing.
    g.save();g.globalAlpha*=frame;
    for(const s of [-1,1]){
     beam(P(s*reach,.008),P(0,.076),'#213860',k*.014);
     beam(P(s*reach,.008),P(0,.076),'#6082a3',k*.003);
    }
    g.restore();
   }
   g.save();g.globalAlpha*=ties*(gate?1:smooth(.12,.43,p.d));
   beam(P(-reach,.008),P(reach,.008),'#253859',k*.015);
   beam(P(-reach,.002),P(reach,.002),'#6385a3',k*.003);
   // Keep a fixed spacing across quality levels. Ease the lights out
   // before they sweep across the near corners of the viewport.
   if(gate||post){
    const rise=smooth(2.44,1.18,p.d);
    const light=gate?1:rise*(.89-.13*rush);
    g.globalAlpha*=light;
    const level=.068*meter*(.42+.58*rise);
    for(const s of [-1,1]){
     beam(P(s*b*1.11,0),P(s*reach,0),ink,k*.004);
     if(gate||light===0||level<.001)continue;
     g.lineCap='butt';
     beam(P(s*reach,0),P(s*reach,-level),'#131b39',k*.010);
     beam(P(s*reach,0),P(s*reach,-level),ink,k*.0055);
     for(let v=.012;v<level-.002;v+=.012)beam(P(s*reach,-v),P(s*reach,.0015-v),'#121932a8',k*.0055);
     beam(P(s*reach,min(0,.002-level)),P(s*reach,-level),'#ecffff77',k*.0055);
     g.lineCap='round';
    }
   }
   g.restore();
   if(gate&&arches>0)portal(p);
   else if(p.twirl>.025&&arches>0&&index%6===0)helix(p);
  }
  // Sample in track distance so portals, pauses and detail changes cannot
  // reshuffle the particles. Project through the same bank and roll as the ties.
  function mistSlice(b,a){
   const {haze,grains}=ride.mist,span=a.d-b.d,base=distance+b.d;
   if(span<1e-8)return;
   const density=960,clock=reduced?0:t;
   const stride=detail===2?1:2;
   const start=Math.ceil(base*density/stride)*stride,stop=(base+span)*density;
   const opacity=frame*b.alpha;
   g.fillStyle='#d8f6ff';
   for(let id=start;id<stop;id+=stride){
    const u=(id/density-base)/span,amount=b.mist+(a.mist-b.mist)*u;
    if(amount<.004)continue;
    const p=grains[id&4095],phase=p.phase+clock*2.2;
    const x=p.x+.072*Math.sin(phase),s=id/density;
    const swell=.54+.26*Math.sin(16*s+4*x-clock*1.7)+.20*Math.sin(31*s-8*x+clock);
    // Keep the luminous cores above the surface. Otherwise the next
    // section of floor cuts a sharp edge through each soft halo.
    const halo=(id&15)===0?(.027+.034*swell)*(.42+.58*amount):0;
    const lift=amount*(.002+p.height*(.016+.065*swell)*(.83+.17*Math.cos(phase)));
    const y=-max(.71*halo,lift);
    const l=b.point(x*b.b,y),r=a.point(x*a.b,y);
    const px=l[0]+(r[0]-l[0])*u,py=l[1]+(r[1]-l[1])*u;
    const k=b.k+(a.k-b.k)*u;
    if(halo){
     const radius=k*halo;
     g.globalAlpha=opacity*amount*.33;
     g.drawImage(haze,px-radius,py-radius,2*radius,2*radius);
    }
    const size=max(.7,p.size*k*(stride===1?1:1.2));
    g.globalAlpha=opacity*amount*(.42+.49*swell);
    if(size<2.4)g.fillRect(px-size*.5,py-size*.5,size,size);
    else{
     g.beginPath();g.arc(px,py,size*.55,0,2*Math.PI);g.fill();
    }
   }
  }
  g.lineCap='round';g.lineJoin='round';
  const signalHead=near+(depth-near)*(.58-.58*smooth(0,.90,build));
  for(let i=poses.length-2;i>=0;i--){
   const a=poses[i+1],b=poses[i],A=a.point,B=b.point;
   const {d,index,ring,ink,k}=b;
   if(b.alpha<=.001)continue;
   g.globalAlpha=b.alpha;
   if(waveAlpha>0&&d>=signalHead){
    const sample=p=>p.point(0,-.014-p.wave*.095);
    const u=sample(a),v=sample(b);
    g.globalAlpha*=waveAlpha;
    beam(u,v,'#5aa2fe62',k*.022);beam(u,v,ink,k*.008);
    g.globalAlpha=b.alpha;
   }
   const gate=ring||index!=null&&index%24===0&&gates.every(r=>abs(r-d)>.40);
   if(ties>0&&d>.005&&(ring||index!=null))structure(b,gate);
   // Each strip spans the same two cross sections, including at the crest.
   const strip=(l,r,ink,y=0)=>quad(A(l*a.b,y),A(r*a.b,y),B(r*b.b,y),B(l*b.b,y),ink);
   if(frame>0){
    g.globalAlpha=b.alpha*frame;
    strip(-.19,.19,'#16294e',.072);
    for(const s of [-1,1]){
     quad(A(s*a.b),A(s*a.b,.019),B(s*b.b,.019),B(s*b.b),'#253966');
     // Echo the map contours down both sides of the suspended ribbon.
     if(d<1.85)for(let j=1;j<=(detail?5:2);j++){
      const drop=.011*j,spread=.009*j;
      beam(A(s*(a.b+spread),drop),B(s*(b.b+spread),drop),b.rgb+(.48-.08*j)+')',k*.0016);
     }
    }
    strip(-1,1,index%2?'#0d1935':'#0d172e');
    if(a.mist>.002||b.mist>.002){
     mistSlice(b,a);
     g.globalAlpha=b.alpha*frame*(1-.82*b.mist);
    }
    if(d<2.8){
     const flash=pulse*smooth(.95,.08,d);
     strip(-.96,.96,b.rgb+(.10+.13*flash)+')');
     for(let band=0;band<3;band++){
      const lane=laneCenter(band),lit=strikes[band]*smooth(.92,.25,d);
      if(lit>.01){
       g.globalAlpha=b.alpha*frame*lit*.22;
       strip(lane-.26,lane+.26,hues[band]);
      }
      g.globalAlpha=b.alpha*frame*(1-b.mist)*smooth(2.8,1.65,d)*(.23+.64*lit);
      strip(lane-.007,lane+.007,hues[band]);
     }
     g.globalAlpha=b.alpha*frame*(1-.88*b.mist);
     for(const s of [-1,1]){
      strip(.298*s,.313*s,'#93caee6b');
      strip(.86*s,.96*s,b.rgb+'0.23)');
     }
     beam(B(-b.b),B(b.b),'#6f97be66',k*.0016);
     if(b.pads)for(const {band,strength,u,r,arrival,phase} of b.pads){
      const attack=band<0,lane=attack?0:laneCenter(band);
      const tint=attack?'#fff3d5':hues[band];
      const radius=r*(.48+.42*strength);
      const from=clamp(u-radius),to=clamp(u+radius);
      const spot=(s,f,lift=0)=>{
       const l=B(s*b.b,-lift),h=A(s*a.b,-lift);
       return [l[0]+(h[0]-l[0])*f,l[1]+(h[1]-l[1])*f];
      };
      const alpha=b.alpha*frame;
      if(!attack){
       const pad=(w,opacity)=>{
        g.globalAlpha=alpha*opacity*smooth(.08,.92,arrival);
        quad(spot(lane-w,from),spot(lane+w,from),spot(lane+w,to),spot(lane-w,to),tint);
       };
       pad(.26,.09+.13*strength);
       pad(.10+.12*strength,.20+.39*strength);
      }
      // Each shard has the same media-time phase on both sides of a tie.
      // Scatter collapses onto the tick without shifting the beat itself.
      if(!reduced&&arrival<1){
       const scatter=1-arrival,glow=alpha*4*arrival*scatter;
       for(let j=-4;j<=4;j++){
        const a=phase+j*17.23;
        const f=u+r*scatter*Math.sin(a);
        if(f<0||f>=1)continue;
        const x=lane+j*(attack?.19:.042)+(attack?.10:.28)*scatter*Math.sin(a*.73);
        const lift=(live?.016:.060)*scatter*(.55+.45*Math.cos(a*.61));
        g.globalAlpha=glow*(.74+.25*Math.sin(a*1.37));
        beam(spot(x-.028,f,lift),spot(x+.028,f,lift),j%3?tint:'#fff9db',k*.0045);
       }
      }
      if(u>=0&&u<1){
       const lit=alpha*smooth(.34,.97,arrival);
       if(attack){
        const l=spot(-.85,u),h=spot(.85,u);
        g.globalAlpha=lit*.23;
        beam(l,h,tint,k*(.010+.006*strength));
        g.globalAlpha=lit*.86;
        beam(l,h,tint,k*(.0018+.0015*strength));
        for(const s of [-1,1])beam(spot(s*.72,u),spot(s*.88,u),'#ffffff',k*.006);
       }else{
        const w=.11+.11*strength,l=spot(lane-w,u),h=spot(lane+w,u);
        g.globalAlpha=lit;
        beam(l,h,tint,k*(.004+.004*strength));
        beam(l,h,'#ffffffcc',k*.0016);
       }
      }
     }
    }
   }
   if(fade>0){
    g.globalAlpha=b.alpha*fade;
    for(const s of [-1,1]){
     const rail=s*open;
     strip(rail-.105,rail+.105,'#142240',-.001);
     if(detail&&d<2.45){
      strip(rail-.25,rail+.25,b.rgb+'0.075)',-.003);
      strip(rail-.16,rail+.16,b.rgb+'0.15)',-.003);
     }
     strip(rail-.076,rail+.076,ink,-.004);
     strip(rail-.025,rail+.025,'#f0fcff',-.005);
     if(ties>0&&d<2.45&&index%4===0){
      g.globalAlpha*=ties*smooth(2.45,1.56,d);
      strip(.86*s,.90*s,ink);
      g.globalAlpha=b.alpha*fade;
     }
    }
   }
  }
  if(cursor){
   const size=max(.68,unit/475);
   g.globalAlpha=frame;
   if(!reduced&&!eye.quiet){
    const tail=g.createLinearGradient(0,focus,0,focus+unit*(.14+.32*eye.heat));
    tail.addColorStop(0,'#fff8dd');tail.addColorStop(1,'#fff6c900');
    stroke(trail,tail,size*(3+2*pulse));
   }
   playhead(g,cursor.x,focus,size,eye.heat,eye.quiet,pulse);
  }
  g.restore();
 }
 // Keep the finished map across tab switches without retaining old sources.
 const finished=new WeakMap();
 function draw({v,q,at,player,activeSource,reduced,ctx:g,ui,text,button,action,actions,clock,line,rect,
   left,right,sky,base,header,titleLeft,scale:z,headingFont,mono,ice,mint,copper,steel,rtl,
   mx=-1,my=-1,touch=false,mouse={},overGuide=false,keyboardFocus}){
  const live=!q.duration,now=performance.now(),full=!!v.routeFull;
  const leaveRide=()=>button('routeFull','Voltar à Pista',titleLeft,header,min(131*z,(right-titleLeft)*.61),()=>{
   v.routeFull=false;v.ignoreHover=true;
  },true);
  const waiting=()=>{
   if(full){rect(0,0,v.width,v.height,'#060c14');leaveRide();}
   v.readout=ui.t('Analisando a faixa…');
   text(v.readout,(left+right)/2,(sky+base)/2,18,mint,'center',right-left,headingFont);
  };
  if(!live&&!q.complete)return waiting();
  const state=v.route?.source===q?v.route:(v.route={source:q,...finished.get(q),...v.linkRoute});
  v.linkRoute=null;
  const prev=state.model;
  if(!prev||q.end<prev.available||(!live&&state.rev!==q.revision)||
     (live&&q.end>=(prev.runs.at(-1)?.end??0)+hop-1e-9)){
   state.model=live?liveModel(q,1):analyze(q);state.rev=q.revision;
   if(!live)state.rings=supports(state.model.parts);
  }
  const m=state.model,last=m.runs.at(-1);
  if(!last)return waiting();
  const t=live?liveTime(state,q.end,last.cells.at(-1).t,now,v.status==='Pausa'):
   activeSource?clamp(at,0,q.duration):0;
  const camera=live?cameraStart(t):0,extent=live?history:m.end;
  state.time=t;state.camera=camera;
  const parts=live?m.parts.filter(s=>s.end>camera&&s.start<=t)
   .map(s=>({...s,start:max(camera,s.start),end:min(t,s.end)})):m.parts;
  state.visible=parts;
  if(state.pin!=null&&indexAt(parts,state.pin)<0){
   state.pin=null;
   if(live){state.expired=now+3000;v.animateUntil=max(v.animateUntil??0,state.expired);}
  }
  if(keyboardFocus!=='routePlot'||overGuide||v.help||v.guide?.pin)state.keyTime=null;
  const w=right-left,h=base-sky,phone=w<565*z,small=h<295*z,flat=h<178*z;
  const gap=8*z,bw=min(126*z,w*.35),bh=max(27,30*z);
  const labelY=sky+max(14*z,bh/2);
  const stacked=w<h*1.28;
  const room=h>(stacked||phone?365:246)*z&&w>260*z;
  const ride=state.ride??={quality:2};
  if(reduced!==v.routeReduced){
   if(v.routeReduced!=null)v.routeDual=undefined;
   v.routeReduced=reduced;
  }
  const split=!full&&room&&(v.routeDual??!reduced);
  if(split||full)rideQuality(ride,now,t);
  else ride.sky=null;
  state.split=split;state.full=full;
  const playing=live?v.status!=='Pausa':activeSource&&!!player.isPlaying;
  const build=constructionTime(ride,t,playing,full||state.interacted||reduced||v.media?.seeking&&t>.95);
  const run=(split||full)&&m.runs.find(r=>r.start<=t&&r.end+1e-7>=t);
  const playExample=start=>{
   const key=Object.keys(window.PutsTracks).find(k=>new URL(window.PutsTracks[k].file||'./assets/audio/'+k+'.mp3',location.href).href===v.url);
   if(key)player.selectExample(key,start);
   else v.analytics?.action('routeUnavailable',v);
   return !!key;
  };
  if(full){
   const section=parts[indexAt(parts,t)];
   state.preview=state.hoverTime=state.keyTime=null;
   state.index=indexAt(parts,state.pin??t);
   if(run)firstPerson(g,ride,run,t,0,0,v.width,v.height,live,q,state.rings??[],build,reduced,true,ui.frequencyColors);
   else{
    rect(0,0,v.width,v.height,'#060c14');
    text('Sem áudio neste intervalo',v.width/2,v.height/2,18,mint,'center',w,headingFont);
   }
   leaveRide();
   if(!live&&!activeSource){
    button('routePlay','▶ Tocar exemplo',right-bw,base,bw,()=>{
     v.analytics?.action('routeExample',v,0);
     playExample(0);
    });
    actions.at(-1).active=undefined;
   }
   v.readout=[ui.t('Montanha-russa em tela cheia'),section&&ui.t(section.title)].filter(Boolean).join('. ');
   v.caption={key:'ride/'+section?.start,lines:[]};
   return;
  }

  const storySize=small?14:phone?15:17,storyY=labelY+(small?23:30)*z;
  // Reserve the second line on narrow layouts so the graph never moves.
  const lineCount=small||w>=760*z?1:2;
  const top=Math.round(storyY+(lineCount-1)*19*z+(small?14:22)*z);
  const axis=max(top+10,base-(flat?26:54)*z);
  const divider=16*z;
  const rideW=split&&!stacked?Math.round((w-divider)*.51):w;
  const headH=bh+gap;
  const rideH=split&&stacked?Math.round((axis-top-headH-divider)*.52):axis-top;
  const graphTop=top+(split&&stacked?rideH+divider:0);
  const y0=graphTop+headH;
  const graphW=split&&!stacked?w-rideW-divider:w;
  const scales=ui.axes('→ '+ui.axis('Tempo'),ui.t('Relevo acumulado'),ui.t('Cor relativa'),ui.axis('Largura','Log')+' · dB');
  if(v.scaleLabels&&!v.scaleLabels.includes(scales))v.scaleLabels.push(scales);
  const mapH=max(8,axis-y0),margin=min(graphW*.04,14*z);
  const mapW=max(1,graphW-2*margin),ox=Math.round(left+margin);
  const hit=(px,py)=>px>=ox&&px<=ox+mapW&&py>=y0&&py<=axis+5*z;
  const x=at=>ox+(at-camera)*mapW/extent;
  const timeAt=px=>camera+extent*clamp((px-ox)/mapW);
  const stamp=t=>clock(t).trim();
  const label=(s,x,y,size,clr,align,span,font=headingFont,weight=600,concept)=>
   text(s,x,y,size,clr,align,span,font,weight,!!concept,concept);
  const buttonAt=(id,word,x,y,width,fn,active=false,name=word)=>{
   button(id,word,x,y,width,fn,active);Object.assign(actions.at(-1),{label:name,active:undefined});
  };
  const clear=()=>{
   state.pin=state.keyTime=state.hoverTime=state.preview=null;
   state.dismiss={x:mx,y:my};
   state.expired=null;
  };
  const pointer={x:mx,y:my};
  if(state.dismiss&&Math.hypot(mx-state.dismiss.x,my-state.dismiss.y)>4*z)state.dismiss=null;
  const pressX=(mouse.pressNX??mouse.nx)*(v.width||1);
  const pressY=(mouse.pressNY??mouse.ny)*(v.height||1);
  const inspecting=mouse.inside&&hit(mx,my)&&!overGuide&&!v.help&&!v.guide?.pin&&
   !state.dismiss&&(touch?mouse.pressed&&(state.touchPlot||hit(pressX,pressY)):
    !v.ignoreHover&&!mouse.pressed);
  state.touchPlot=touch&&mouse.pressed&&(state.touchPlot||hit(pressX,pressY));
  if(inspecting){
   state.hoverTime=hoverAt(parts,timeAt(mx),state.hoverTime,extent*min(4*z,mapW*.015)/mapW);
  }else state.hoverTime=null;
  const preview=state.keyTime??state.hoverTime;
  const currentIndex=indexAt(parts,t),pinIndex=indexAt(parts,state.pin);
  const previewIndex=indexAt(parts,preview);
  const previewing=previewIndex>=0&&previewIndex!==(pinIndex>=0?pinIndex:currentIndex);
  const index=previewing?previewIndex:pinIndex>=0?pinIndex:currentIndex;
  const selected=parts[index],pinned=pinIndex>=0;
  state.index=index;state.preview=previewing?preview:null;
  if(state.preview!=null||v.help)state.interacted=true;
  const title=selected?.title||'Sem áudio neste intervalo';
  const story=selected?.story||'';
  const status=previewing?'Trecho em prévia':pinned?'Explorando':live?'Ao vivo':'Trecho atual';
  const expired=state.expired>now;
  const period=selected?stamp(selected.start)+' – '+stamp(selected.end):'';
  const accent=previewing||pinned?ice:'#b9c9d4';
  if(run)firstPerson(g,ride,run,t,right-rideW,top,rideW,rideH,live,q,state.rings??[],build,reduced,false,ui.frequencyColors);

  const toggleW=room?min(w*.39,146*z):0;
  const iconOnly=w<575*z,fullW=iconOnly?max(34,38*z):111*z;
  const controls=fullW+gap+(room?toggleW+gap:0);
  label(title,rtl?right:left,labelY,small?19:phone?22:28,ice,rtl?'right':'left',w-controls);
  const fullX=rtl?left:right-fullW;
  if(room)button('routeRide','Montanha-russa',rtl?left+fullW+gap:right-controls+gap,labelY,toggleW,()=>{
   v.routeDual=!split;
   if(!split)Object.assign(ride,{quality:2,frames:0,elapsed:0,fastWindows:0,probing:0,waitWindows:3});
   state.interacted=true;
  },split);
  button('routeFull',iconOnly?'':'Tela cheia',fullX,labelY,fullW,()=>{
   v.routeFull=true;state.interacted=true;v.ignoreHover=true;
  });
  actions.at(-1).label='Montanha-russa em tela cheia';
  if(iconOnly){
   const cx=fullX+fullW/2,r=max(6,6.5*z);
   for(const i of [-1,1])for(const j of [-1,1]){
    line(cx+i*r,labelY+j*r,cx+i*r*.32,labelY+j*r,ice,1.6*z);
    line(cx+i*r,labelY+j*r,cx+i*r,labelY+j*r*.32,ice,1.6*z);
   }
  }
  g.font='500 '+storySize*z+'px DM, sans-serif';
  const lines=ui.lines(g,ui.t(story),w-2*z);
  for(let i=0;i<min(lineCount,lines.length);i++){
   label(lines.slice(i,i===lineCount-1?undefined:i+1).join(' '),
    rtl?right:left,storyY+i*19*z,storySize,'#c6dde0',rtl?'right':'left',w,'DM, sans-serif',500);
  }
  const followW=min(132*z,graphW*.43);
  const tagSpace=graphW-(pinned?followW+gap:0);
  const headerY=graphTop+bh/2;
  if(pinned)buttonAt('routeFollow','Acompanhar',left+graphW-followW,headerY,followW,clear,true);
  label(expired?'O trecho saiu da janela ao vivo':status,left,headerY,12,accent,'left',
   expired?tagSpace:min(126*z,tagSpace*.54),'DM, sans-serif',650,'route');
  if(!expired&&period)label(period,left+tagSpace-(pinned?2*z:0),headerY,12,'#c2d4de','right',
   min(106*z,tagSpace*.48),mono);

  let art=state.art;
  if(art?.model!==m||art.w!==mapW||art.h!==mapH||art.z!==z){
   state.art=art=landscape(m,mapW,mapH,z,art);art.model=m;
   if(q.complete)finished.set(q,{model:m,rev:state.rev,art,rings:state.rings});
  }
  const shift=art.origin-camera*art.px;
  const current=art.mesh.find(r=>r.start<=t&&r.end+1e-7>=t);
  const tx=x(t);
  const keyFocus=keyboardFocus==='routePlot'||keyboardFocus==='routeLegend';
  const showKey=mapH>64*z&&mapW>164*z&&!v.help&&!v.guide?.pin&&
   (keyFocus||(touch?inspecting||pinned:!v.ignoreHover&&mouse.inside&&hit(mx,my)));
  function highlight(s,ink,solid){
   const a=x(s.start),b=x(s.end),y=y0+(showKey?29:.5)*z;
   rect(a,y,b-a,axis-y,ink+(solid?'16':'0b'));
   const limb=min(13*z,(b-a)/2);
   if(solid)line(a,y,b,y,ink,1.8*z);
   g.save();if(!solid)g.setLineDash([2*z,3*z]);
   for(const edge of [a,b])line(edge,y,edge,axis,ink+(solid?'9c':'70'),max(.7,z));
   g.restore();
   for(const [edge,dir] of [[a,1],[b,-1]]){
    if(!solid)line(edge,y,edge+dir*limb,y,ink,1.5*z);
    line(edge,y,edge,y+8*z,ink,1.5*z);
   }
  }
  g.save();g.setLineDash([2*z,5*z]);
  g.beginPath();
  for(const s of parts){
   const u=x(s.start);g.moveTo(u,y0+mapH*.05);g.lineTo(u,axis);
  }
  g.strokeStyle='#96b9ca36';g.lineWidth=max(.7,.8*z);g.stroke();
  g.restore();
  g.save();
  if(live){
   g.beginPath();g.rect(ox,y0,max(0,tx-ox),mapH);g.clip();
  }
  g.drawImage(art.canvas,ox+shift,y0);
  g.restore();
  if(pinned)highlight(parts[pinIndex],copper,true);
  if(previewing)highlight(selected,'#f3f8fc',false);
  const step=[1,2,5,10,15,30,60,90,120,180,300].find(s=>extent/s<=mapW/(62*z))||600;
  line(ox,axis,ox+mapW,axis,'#435967',z);
  if(!flat)for(let k=Math.ceil(camera/step)*step;k<=camera+extent;k+=step){
   const tx=x(k);
   line(tx,axis,tx,axis+5*z,'#62838f',z);
   label(stamp(k),clamp(tx,left+16*z,left+graphW-16*z),axis+15*z,11,steel,'center',49*z,mono,500);
  }
  for(const s of parts){
   const a=x(s.start),b=x(s.end);
   rect(a,axis-4*z,max(.5,b-a-min(2*z,(b-a)*.12)),3*z,s===selected?accent:'#426170');
  }
  if(current){
   g.save();g.translate(ox+shift,y0);
   spark(g,current,t,art.x(t),mapH,z,reduced);g.restore();
  }

  let legendHit=()=>false;
  action('routePlot',ox,y0,mapW,mapH+5*z,(px)=>{
   const time=px==null?(state.keyTime??state.pin??t):timeAt(px);
   const i=indexAt(parts,time);
   if(i<0)return;
   state.pin=i===indexAt(parts,state.pin)?null:time;
   state.hoverTime=state.keyTime=state.preview=null;
   state.dismiss=pointer;state.expired=null;state.interacted=true;
  },(x,y)=>hit(x,y)&&!legendHit(x,y));
  Object.assign(actions.at(-1),{label:'Toque ou use as setas para explorar',cue:'point'});
  const keyText=showKey?plotKey(g,label,ui,ox,y0,mapW,z,rtl):'';
  // Don't explain the pin while the header describes another section.
  const markPart=previewing?null:parts[pinIndex];
  if(markPart&&mapH>82*z){
   const center=(markPart.start+markPart.end)/2;
   const run=art.mesh.find(r=>r.start<=center&&r.end>=center);
   if(run){
    const attack=run.marks.find(a=>a>=markPart.start&&a<=markPart.end);
    const legend=state.legend===1&&attack==null?2:state.legend??0;
    const markTime=legend===1?attack:center,p=run.at(markTime);
    const yy=y0+p.y;
    const width=min(graphW*.67,174*z),px=x(markTime);
    const ax=clamp(px-width/2,ox,ox+mapW-width);
    const ay=axis-28*z;
    const labelText=legend===1?'Traços · ataques':legend===2?'Relevo acumulado':
     p.w>min((mapW<mapH?29:23)*z,mapH*.069)*.56?'Mais largo · mais graves':'Mais estreito · menos graves';
    line(px,yy+p.w,px,ay,'#b0c2d078',z);
    g.beginPath();g.roundRect(ax,ay,width,20*z,10*z);
    g.fillStyle='#0a1726ef';g.fill();g.strokeStyle='#435970';g.lineWidth=z;g.stroke();
    label(labelText,ax+width/2,ay+10*z,11,'#d0e2ec','center',width-27*z,'DM, sans-serif',600,
     legend===0?'bass':legend===1?'attack':'route');
    const tip=ax+width-7*z;
    line(tip-3*z,ay+7*z,tip,ay+10*z,'#a7bac9',z);
    line(tip,ay+10*z,tip-3*z,ay+13*z,'#a7bac9',z);
    legendHit=(x,y)=>x>=ax&&x<=ax+width&&y>=ay&&y<=ay+20*z;
    action('routeLegend',ax,ay,width,20*z,()=>{state.legend=(legend+1)%3;state.interacted=true;});
    actions.at(-1).label=labelText;
   }
  }
  const listenPart=parts[pinned?pinIndex:currentIndex];
  const listen=()=>{
   if(!listenPart||live)return;
   v.analytics?.action(!activeSource&&!pinned?'routeExample':'routeListen',v,listenPart.start);
   if(v.media&&v.media===player.sequenceTrack&&activeSource){
    v.media.currentTime=listenPart.start;
    if(player.isPaused||player.isMuted)player.unmute();
   }else if(!playExample(listenPart.start))return;
   if(activeSource||pinned)state.interacted=true;
   clear();
  };
  if(listenPart&&!live)
   buttonAt('routePlay',!activeSource&&!pinned?'▶ Tocar exemplo':'▶ Ouvir trecho',right-bw,base,bw,listen,true);
  const timer=live?ui.t('Ao vivo'):stamp(t)+' / '+stamp(m.end);
  label(timer,left,base,phone?12:14,ice,'left',min(w-bw-gap,145*z),mono);
  const degraded=split&&ride.quality<2;
  if(degraded&&w>410*z)label('Detalhes distantes reduzidos',left+w*.5,base,11,steel,'center',w-2*bw-2*gap,'DM, sans-serif',500);
  v.readout=[ui.t(expired?'O trecho saiu da janela ao vivo':status),period,ui.t(title),ui.t(story),
   keyText,degraded&&ui.t('Detalhes distantes reduzidos')].filter(Boolean).join('. ');
  v.caption={key:['route',index,status,expired,degraded,state.legend].join('/'),lines:[story]};
 }
 globalThis.RepriseRoute={analyze,draw,move,escape,hoverAt,liveTime,cameraStart,attackPulse,padArrival,roadMist,rideQuality,ridePoint,ridePitch,rideCamera,travelAt,railAt,constructionTime,supports};
 if(typeof module!=='undefined')module.exports=globalThis.RepriseRoute;
})();
