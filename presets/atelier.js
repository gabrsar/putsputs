// Ateliê · a partitura contém gestos e misturas, nunca uma imagem.
if(!s.paint){
 const {min,max,abs,sqrt,cos,sin,exp,ceil,floor}=Math;
 // Keep the ornament study available without allocating it during an unframed show.
 const frameEnabled=false;
 const padding=art=>frameEnabled?Math.round(.08*min(art.w,art.h)):0;
 const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x));
 const f=s.paint={i:0,clock:0,progress:0,live:[],mean:Array(6).fill(.04),last:[]};
 const count=10;
 // Speed indices are stored in shared links. Append new speeds here.
 const speeds=[1,2,5,10,.5,.1];
 const closingSeconds=[28,40,65,90,28,28];
 const selection=params=>{
  const n=params?.atelierPainting;
  return Number.isInteger(n)&&n>=1&&n<=count?n-1:null;
 };
 // Keep the canvas alive until the chosen score and its pencil study are both ready.
 // The same slot handles automatic prefetch, a manual cut and a repeat.
 const read=i=>{
  if(f.next?.i===i)return;
  f.next?.request?.abort();
  f.nextBackground=null;
  const slot=f.next={i};
  if(f.art&&i===f.i){slot.art=f.art;return}
  const {signal}=slot.request=new AbortController();
  const revision=ext=>i===6?'?v=abaporu2':ext==='score'?'?v=contours1':'';
  const asset=ext=>fetch('assets/atelier/'+i+'.'+ext+revision(ext),{signal}).then(res=>{
   if(!res.ok)throw Error(res.status);
   return ext==='score'?res.arrayBuffer():res.json();
  });
  Promise.all([asset('score'),asset('study')]).then(([buf,study])=>{
   const size=new DataView(buf).getUint32(0,true);
   slot.art=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,size)));
   slot.art.study=study;
   slot.art.marks=new Uint16Array(buf,4+size);
  }).catch(e=>{
   if(signal.aborted)return;
   slot.error=true;console.warn('Ateliê',i,e);
  });
 };
 s.dispose=()=>{
  f.next?.request?.abort();
  f.museumLink?.remove();
  f.museumLink=null;
 };
 const switching=()=>!f.art||f.choice!==null&&f.next.i!==f.i;
 s.needsPausedRedraw=params=>selection(params)!==f.choice||
  switching()&&!!(f.next.art||f.next.error);
 // Fit mixtures in reflectance space. Each recipe encodes quarters of pigment B.
 function mix(art){
  const ks=art.palette.map(c=>c.map(x=>{
   const r=max(.001,(x/255)**2.2);
   return (1-r)**2/(2*r);
  }));
  return art.recipes.map(([a,b,t])=>ks[a].map((v,j)=>{
   const k=v+(ks[b][j]-v)*t/4;
   return 255*(1/(1+k+sqrt(k*k+2*k)))**(1/2.2);
  }));
 }
 const keyFor=a=>Number(a.seed??1337)+(f.turn||0)+Math.floor((f.turn||0)/count);
 function prepare(art,a,sheet){
  const {w,h,style}=art;
  f.art=art;f.colors=mix(art);f.print=style==='woodcut';
  const direction=PutsAtelier.direction(f.i);
  f.brush=direction.paint;
  f.studyEnd=direction.study.studyEnd??148;
  f.washAt=f.studyEnd-15;
  f.soft=['sfumato','glaze','secco','fresco'].includes(style);
  f.thick=style==='impasto';f.gold=style==='leaf';
  f.progress=f.spent=f.total=f.hold=f.span=f.elapsed=f.brushTime=f.pulse=0;
  f.paintWatchTime=0;
  f.lastHit=-1;f.accent=f.edge=f.beat=f.pickup=0;f.floor=.065;f.spread=.07;
  f.cam={x:.5,y:.5,rest:0,blocked:0,zoom:1,close:0};
  const key=keyFor(a);
  f.turn=(f.turn||0)+1;
  f.variant=(key>>>0)%4;
  f.random=PutsAtelier.seeded(key^0x79bc);
  f.surface=sheet||PutsAtelierPaint.surface(art,key^0x34a6);
  f.paper=f.surface.paper;
  f.sketch=PutsAtelier.pencil(art,f.i,key,f.variant,f.surface);
  f.studyStats=f.sketch.stats;
  f.pad=padding(art);
  f.frame=frameEnabled?PutsAtelier.makeFrame(art,f.i,f.pad,key):null;
  f.colorAt=f.studyEnd+(f.print?0:21);f.wash=null;
  f.frameTime=f.cursorTime=f.errors=f.fixed=f.echoes=0;
  f.lastError=-5;f.phraseAt=-10;f.history=[];
  f.phase='paint';f.haste=0;f.grouped=0;f.omitted=0;f.travel=0;f.turnTime=0;f.toSheet=null;f.rate=0;
  f.paintEnd=572;f.planAt=f.colorAt;f.planSpent=0;
  f.tiles=new Map();f.repairs=[];f.repaired=f.kept=0;
  f.live=[];f.active=f.previous=f.load=null;
  f.accident=PutsAtelier.seeded(key^0x176e);
  f.remembered=null;f.recalls=0;f.lastRecall=-10;f.strain=0;
  f.paths=[];f.revision=null;f.revisions=0;f.coda=null;f.finalMarks=0;
  f.last.fill(0);f.mean.fill(.04);
  f.regions=art.regions.map(r=>({...r,queue:[],wait:0}));
  f.motifs=Array(6).fill(-1);
  let offset=0;
  for(const [id,stage,n,voice,outline,body] of art.runs){
   const q={id,stage,n,start:offset,index:0,band:voice??art.regions[id].band,
    contour:voice!=null,outline,body,cost:f.print?1:[2700,225,72,38][stage]};
   f.regions[id].queue.push(q);
   if(q.contour)f.paths.push(q);
   offset+=n;
   // Reserve time for the long descriptive lines, independent of the
   // number of shorter fill strokes along either side of the contour.
   if(q.contour&&!f.print){
    q.lineCost=outline>=40?1450:outline>=26?460:106;
    f.total+=2*outline*q.lineCost+body*47+(n-2*outline-body)*26;
   }else f.total+=n*q.cost;
  }
  // Restate the most descriptive lines as soon as the middle tones
  // of a subject are in. Eyes and fingers stay legible while adjacent
  // planes are still being modelled. The later return uses the same ink.
  if(!f.print)for(const r of f.regions){
   const first=r.queue.findIndex(q=>q.contour);
   if(first<0)continue;
   const lines=r.queue.slice(first,first+8).map(q=>({
    id:q.id,band:q.band,start:q.start,n:q.outline,outline:q.outline,
    stage:1,guide:true,index:0,cost:q.outline>=30?650:210
   }));
   r.queue.splice(first,0,...lines);
   for(const q of lines)f.total+=q.n*q.cost;
  }
  f.background=null;
  f.accidentLimit=key%11===0?0:2+(key>>>0)%4;
  f.details=subjects[f.i].map(([x,y])=>({x:x*w,y:y*h,marks:[]}));
  read(f.choice??(f.i+1)%count);
 }
 // Match intervals, relative accents and colour over a short figure. This
 // is evidence of a return, never a claim to have identified a melody.
 function hear(main,energy,accent){
  const h=f.history,now=f.clock;
  const norm=.001+main.reduce((s,v)=>s+v,0);
  const band=main.indexOf(max(...main));
  h.unshift({at:now,band,id:f.active?.id??f.previous?.id,energy,accent,
   shape:Array.from(main,v=>v/norm),gap:now-(h[0]?.at??now)});
  if(h.length>32)h.pop();
  if(h.length<8||now-f.lastRecall<3.5)return;
  let best=.23,match;
  for(let start=4;start<=h.length-4;start++){
   const a=h[0].at-h[3].at,b=h[start].at-h[start+3].at;
   if(a<.46||a>4.8||abs(a-b)>.24*a||now-h[start].at<2.4)continue;
   let distance=0;
   for(let j=0;j<4;j++){
    const x=h[j],y=h[start+j];
    if(j<3)distance+=abs(x.gap/a-y.gap/b);
    distance+=.085*abs(x.accent-y.accent);
    for(let k=0;k<6;k++)distance+=.07*abs(x.shape[k]-y.shape[k]);
   }
   if(distance<best){best=distance;match=h[start]}
  }
  if(match){
   f.remembered=match;f.recalls++;f.lastRecall=now;
  }
 }
 function listen(a,dt){
  const r=a.rhythm||{},m=a.music||{};
  // Shared per-surface envelopes from music-window. The six score voices
  // retain their identities while the slower phrase governs the medium.
  const env=window.avsShaderAudio?.({...a,dt},f);
  const attack=env?.attack||[0,0,0],body=env?.body||[a.bass||0,a.mid||0,a.treble||0];
  const bands=a.features?.shape||[a.bass,a.bass,a.mid,a.mid,a.treble,a.treble];
  let flux=0;
  const attacks=[];
  const response=bands.map((v,j)=>{
   v=max(0,v||0);
   const rise=max(0,v-(f.last[j]??v));
   flux+=rise;f.last[j]=v;
   attacks[j]=clamp(rise/(.01+f.mean[j]));
   f.mean[j]+=(v-f.mean[j])*(1-exp(-dt/3));
   return clamp(sqrt(v/(.018+f.mean[j]))*.55);
  });
  // A held attack envelope can stay above .8 through an entire chorus.
  // Use new spectral energy for contact, and reserve the tails for pressure.
  const beat=r.phaseConfidence>.42&&r.confidence>.4?r.beatPulse||0:0;
  const onset=clamp(r.onset||0);
  const edge=max(...attack);
  const threshold=clamp(f.floor+1.25*f.spread,.085,.48);
  const transient=max(onset, .4*flux, .48*max(0,edge-f.edge), a.introBeat||0);
  const rise=transient-f.pickup;
  const downbeat=beat>.28&&f.beat<=.28;
  const pickup=transient>threshold*(downbeat?.7:1)&&
   (f.pickup<=threshold||rise>.07||downbeat);
  const hit=pickup&&f.clock-f.lastHit>.165;
  const adapt=1-exp(-dt/.94);
  f.floor+=(transient-f.floor)*adapt;
  f.spread+=(abs(transient-f.floor)-f.spread)*adapt;
  f.edge=edge;f.beat=beat;f.pickup=transient;
  const accent=clamp((transient-threshold*.58)/(threshold+.16)+.23*beat);
  if(hit)f.lastHit=f.clock;
  f.accent=accent;
  // Spectral novelty is not loudness. A soft entrance may change the
  // subject without delivering the force of a fortissimo stroke.
  const level=a.level??max(...body);
  const weight=.28+.72*sqrt(clamp(level/.16));
  const strength=hit?(.51+.49*accent)*weight:0;
  f.pulse=max(strength,f.pulse*exp(-dt/.105));
  const energy=clamp(level*2+.45*(r.energy||0)+.32*(a.bass||0));
  const brightness=clamp((a.timbre?.centroidHz??((m.spectralCenter??.35)*6000))/5000);
  const activity=env?.activity||0,phrase=env?.phrase??energy;
  const detail=clamp(.12+.33*brightness+.14*attack[2]+.18*activity+.18*(m.volatility||0)+.30*f.pulse);
  const phraseChange=f.clock-f.phraseAt>4.5&&
   ((hit&&(!r.phaseConfidence||beat>.24||attack[0]>.35))||abs(m.trend||0)>.28);
  if(phraseChange)f.phraseAt=f.clock;
  if(hit){
   const main=max(...attacks)>.04?attacks:response;
   hear(main,energy,accent);
  }
  f.strain+=(clamp((energy+phrase)*.46+max(0,m.trend||0)*.58)-f.strain)*(1-exp(-dt/2.3));
  const echo=f.history.filter(e=>f.clock-e.at<1.6).length;
  // Keep the winning voice long enough to reach the next brush or pencil lift.
  if(f.history.length){
   const {at,band}=f.history[0];
   attacks[band]=max(attacks[band],f.pulse*exp(-(f.clock-at)/.23));
  }
  return {response,attacks,attack,body,phrase,phraseChange,detail,echo,hit,accent:max(f.pulse,weight*accent*.5),energy,brightness,trend:clamp(m.trend||0,-1,1),
   sustained:clamp(1-flux*3-accent*.6),pan:a.stereo?.available?a.stereo.balance||0:0};
 }
 // A contour has a fixed direction. Only a broad pass can be reversed.
 function record(q){return (q.start+(q.order?q.order[q.index]:q.reverse?q.n-1-q.index:q.index))*6}
 function tracing(q){
  return q.outline&&(q.index<q.outline||q.index>=q.n-q.outline);
 }
 function price(q){
  if(!q.lineCost)return q.cost;
  return tracing(q)?q.lineCost:q.index<q.outline+q.body?47:26;
 }
 function affinity(audio,band){
  return 3.75*audio.response[band]+2.4*audio.attacks[band]+
   .96*audio.attack[band>>1]+.54*audio.body[band>>1]+(f.remembered?.band===band?.92:0);
 }
 function passage(r,audio){
  const first=r.queue[0];
  if(!first.contour)return first;
  // A close-up may suspend an entire curve, never shuffle its samples.
  // For a woodcut several subjects can share the active printing plate.
  let best=-Infinity,choice,voices=0;
  for(const q of r.queue){
   if((voices&(1<<q.band))||!local(q))continue;
   if(!f.print)return q;
   voices|=1<<q.band;
   const rank=affinity(audio,q.band)+(q.index ? .45 : 0);
   if(rank>best){best=rank;choice=q}
   if(voices===63)break;
  }
  return choice;
 }
 function select(audio){
  const {marks}=f.art;
  let best=-Infinity,choice;
  const first=f.regions.findIndex(r=>r.queue.length);
  for(const [id,r] of f.regions.entries()){
   const head=r.queue[0];
   if(!head||f.print&&id!==first||r.after.some(k=>{
    const parent=f.regions[k].queue[0];
    return parent&&(f.art.style==='glaze'||parent.stage<=head.stage);
   }))continue;
   // A voice keeps its subject over successive curves, even when other
   // voices enter. A distant subject waits for the camera to return.
   if(head.contour&&!f.print&&f.motifs[head.band]!==-1&&f.motifs[head.band]!==id)continue;
   const q=passage(r,audio);
   if(!q)continue;
   // Keep a run local. On a new run the music may lead from its
   // darker or lighter end, except in rings and registered print blocks.
   if(!q.contour&&!q.guide&&!q.index&&!q.order&&!f.print&&r.stroke!=='ring'){
    const tone=k=>f.colors[marks[k*6+5]].reduce((sum,v)=>sum+v,0)/765;
    const target=.5+.45*(audio.response[5]-audio.response[0]);
    q.reverse=abs(tone(q.start+q.n-1)-target)<abs(tone(q.start)-target);
   }
   if(!q.contour&&!local(q))continue;
   const j=record(q),x=marks[j]/65535,y=marks[j+1]/65535;
   const c=f.colors[marks[j+5]],light=(c[0]+2*c[1]+c[2])/1020;
   const band=q.band;
   const dist=f.previous?Math.hypot(x-f.previous.x,y-f.previous.y):0;
   const residual=f.load?abs(c[0]-f.load[0])+abs(c[1]-f.load[1])+abs(c[2]-f.load[2]):0;
   // Band preference, hand travel, remaining paint, tonal focus and waiting time.
   const rank=-f.cam.close*4*Math.hypot(x-f.cam.x,y-f.cam.y)+affinity(audio,band)+(q.contour&&q.index ? .56 : 0)+.5*(1-abs(light-audio.brightness))
    +.24*audio.pan*(x-.5)-dist*1.45-residual/950+(f.remembered?.id===id?1.18:0)
    +min(6,r.wait*.105)-q.stage*.65+(id===f.previous?.id? .22:0);
   if(rank>best){best=rank;choice=q}
  }
  if(!choice)return null;
  const r=f.regions[choice.id];
  if(choice.contour&&!f.print)f.motifs[choice.band]=choice.id;
  r.wait=0;
  f.span=.45+audio.sustained*.82+.46*(1-audio.accent)+.5*audio.phrase;
  // Travel and cleaning cost a short pause before first contact.
  if(f.previous&&f.previous.id!==choice.id&&f.elapsed<f.paintEnd-25){
   const p=nextPoint(choice),far=Math.hypot(p.x-f.previous.x,p.y-f.previous.y);
   f.travel=min(.20,.02+far*.25)/sqrt(f.rate);
  }
  f.active=choice;f.selectedAt=f.clock;
  return choice;
 }
 const css=(c,k=1)=>'rgb('+c.map(v=>Math.round(v*k)).join(',')+')';
 // A transparent first stain holds the value study together while the
 // thicker strokes develop. Use only the coarse gestures of the score.
 function stain(audio){
  const {marks,w,h}=f.art;
  if(!f.wash){
   f.wash={count:0,total:0,voices:[],active:null};
   for(const r of f.regions){
    const q=r.queue[0];
    if(q?.stage!==0)continue;
    f.wash.total+=q.n;
    f.wash.voices.push({r,q,k:0});
   }
  }
  const wash=f.wash;
  const target=f.elapsed>=f.colorAt?wash.total:
   Math.floor(wash.total*clamp((f.brushTime-f.washAt)/(f.colorAt-f.washAt-4)));
  if(audio.hit)wash.active=null;
  while(wash.count<target){
   if(!wash.active||wash.active.k===wash.active.q.n||wash.count%26===0){
    let best=-Infinity;
    for(const v of wash.voices){
     if(v.k===v.q.n)continue;
     const b=v.r.band;
     const rank=audio.response[b]+.64*audio.attacks[b]-.62*v.k/v.q.n;
     if(rank>best){best=rank;wash.active=v}
    }
   }
   const v=wash.active,j=(v.q.start+v.k++)*6;
   const angle=(marks[j+2]&255)*Math.PI/128;
   const L=marks[j+3]/32*1.33*f.brush.length;
   const x=w*marks[j]/65535,y=h*marks[j+1]/65535;
   const ink=css(f.colors[marks[j+5]]);
   f.surface.protect(x,y,L*.54);
   f.live.push({wash:true,x,y,L,D:marks[j+4]/32*1.32,dx:cos(angle),dy:sin(angle),
    bend:((marks[j+2]>>8)-128)/300*L,ink,stage:2,t:0,
    alpha:(.074+.038*audio.energy+.08*audio.accent)*f.brush.wash,dur:.27+.15*audio.sustained});
   wash.count++;
  }
 }
 // Keep the scraped-out features of the small head in The Scream legible
 // after pickup. Strengthen existing value differences in the score only.
 function pigment(j){
  const m=f.art.marks,c=f.colors[m[j+5]];
  if(f.i!==3)return c;
  const x=m[j]/65535,y=m[j+1]/65535;
  if(x<.459||x>.583||y<.523||y>.64)return c;
  const weight=(cx,cy,w,h)=>smooth(1-((x-cx)/w)**2-((y-cy)/h)**2);
  const strength=max(weight(.488,.555,.026,.024),weight(.55,.557,.026,.024),weight(.526,.607,.03,.031));
  if(!strength)return c;
  const shift=clamp(((c[0]+2*c[1]+c[2])*.25-117)*1.18,-42,32)*strength;
  return c.map(v=>clamp(v+shift,0,255));
 }
 // Reconstruct a short continuous sweep from neighbouring samples of
 // the same outline. Stop at a corner, a large change of pigment or the
 // camera boundary. Separate contours never share a stroke.
 function sweep(q,budget){
  if(f.print||!tracing(q))return null;
  const {marks,w,h}=f.art;
  const stop=q.index<q.outline?q.outline:q.n;
  const count=min(stop-q.index,floor(budget/price(q)),f.haste?18:13);
  if(count<2)return null;
  const first=record(q),start=point(first);
  let end=start,n=1,maxWidth=start.D;
  const color=start.color.slice();
  const points=[start];
  for(;n<count;n++){
   const j=first+n*6;
   if(!eligible(j))break;
   const next=point(j);
   const dx=next.x-start.x,dy=next.y-start.y,len=Math.hypot(dx,dy);
   if(len<1||len>(f.haste?100:76))break;
   const vx=next.x-end.x,vy=next.y-end.y;
   if(vx*dx+vy*dy<0)break;
   const distance=p=>(dx*(p.y-start.y)-dy*(p.x-start.x))/len;
   if(points.some(p=>abs(distance(p))>max(2.2,maxWidth*.82,len*.13)))break;
   if(!f.haste&&next.color.some((v,k)=>abs(v-start.color[k])>68))break;
   end=next;points.push(next);maxWidth=max(maxWidth,next.D);
   for(let k=0;k<3;k++)color[k]+=next.color[k];
  }
  if(n<2)return null;
  const L=Math.hypot(end.x-start.x,end.y-start.y);
  const dx=(end.x-start.x)/L,dy=(end.y-start.y)/L;
  let bulge=0,weight=0;
  for(const p of points){
   const x=p.x-start.x,y=p.y-start.y;
   const t=clamp((dx*x+dy*y)/L),bend=4*t*(1-t);
   bulge+=bend*(dx*y-dy*x);weight+=bend*bend;
  }
  bulge=weight?bulge/weight:0;
  return {n,x:(start.x+end.x)*.5-dy*bulge,y:(start.y+end.y)*.5+dx*bulge,
   dx,dy,L:L+(start.L+end.L)*.43,D:points.reduce((sum,p)=>sum+p.D,0)/n,
   bend:-bulge,color:color.map(v=>v/n),end};
 }
 // Only the leading few contacts carry the moving light. Additional
 // marks settle into the same bitmap in score order, without a flash.
 function lay(stroke,audio){
  if(f.live.length<(f.haste>1?2:3)){
   f.live.push(stroke);
  }else{
   stroke.quiet=true;
   trail(stroke,stroke.dur,audio);
  }
 }

 function deposit(q,audio,repair=false,budget=Infinity){
  const {marks,w,h}=f.art,j=repair?q.j:record(q);
  const gesture=repair?null:sweep(q,budget);
  const count=gesture?.n??1;
  const line=repair?q.line:tracing(q);
  const back=repair?q.back:!q.guide&&line&&q.index>=q.n-q.outline;
  const stage=q.guide?2:(q.lineCost&&q.index>=q.outline+q.body?3:q.stage);
  if(!repair){
   f.spent+=count*price(q);
   const action=back?'reinforce':line?'trace':stage===3?'model':'fill';
   if(q.contour&&f.onContour)for(let k=0;k<count;k++)f.onContour(q.start,q.index+k,q.band,action);
   q.index+=count;
   if(gesture)f.grouped+=count-1;
   // Leave the major contours standing. Omit the narrowest repeated
   // contours and most detail marks when the painter is in a hurry.
   const omitted=f.haste&&!f.print&&(
    (!line&&stage===3&&(j/6)%[1,2,4,7][f.haste]!==0)||
    (back&&f.haste>1&&q.outline<20)||(q.guide&&f.haste===3&&q.outline<25));
   if(omitted){
    f.omitted+=count;f.progress=f.spent/f.total;
    if(q.index===q.n)rFinish(q);
    return;
   }
  }
  const x=gesture?gesture.x/w:marks[j]/65535,y=gesture?gesture.y/h:marks[j+1]/65535;
  const c=gesture?.color??pigment(j);
  const L=gesture?.L??marks[j+3]/32,D=gesture?.D??marks[j+4]/32;
  // Leave a few sharp value changes out of the half-tones. They are
  // committed by the hand in the last passage, never by an opacity fade.
  if(!repair&&(f.print?q.id===4:stage===3&&!line)&&saveAccent(j,x*w,y*h,c)){
   f.progress=f.spent/f.total;
   if(q.index===q.n)rFinish(q);
   return;
  }
  const r=f.regions[q.id];
  if(f.print){
   f.onMark?.(x,y,repair);
   const pressure=(q.id===4?.61:.915)+.088*audio.accent+.045*audio.response[q.band];
   f.surface.print(x*w,y*h,L,D,c,pressure);
  }else{
   const angle=gesture?Math.atan2(gesture.dy,gesture.dx):(marks[j+2]&255)*Math.PI/128+(back?Math.PI:0);
   const dx=cos(angle),dy=sin(angle);
   const pressure=.74+audio.energy*.17+audio.accent*.37+audio.response[0]*.16+audio.response[r.band]*.18;
   const width=D*f.brush.width*pressure*(q.guide?1.26:back?.61:line?.96:1)*(1+f.haste*.14);
   const length=line?L*(1+.08*audio.sustained+.075*f.haste):L*(.87+.34*audio.sustained+.21*audio.accent)*(stage===0?1.21:stage===1?1.12:1);
   const glaze=f.soft&&(r.stroke==='soft'||f.art.style==='sfumato');
   const relief=f.thick||f.gold&&['gold','block','dot'].includes(r.stroke);
   const dur=(gesture?clamp(.075+L*.008,.11,.74):line?.07:[.33,.148,.065,.042][stage])*(1-.51*audio.accent+.43*audio.sustained);
   const lift=f.remembered?.id===q.id&&f.remembered.slip;
   const risk=f.strain*.25+audio.accent*.53+min(.2,audio.echo*.04);
   let X=x*w,Y=y*h,reach=gesture?length:length*f.brush.length;
   // The brush crosses the intended end in the direction it was moving.
   // Deposit it on the real sheet, then record where the excess landed.
   if(!repair&&stage<2&&!lift&&f.errors<f.accidentLimit+f.haste*2&&f.elapsed<f.paintEnd-48&&
     f.clock-f.lastError>4.2-f.haste*.65&&audio.accent>.29&&f.accident()<max(0,risk-.32+.08*f.haste)*.16){
    const extra=length*(.18+.38*audio.accent+.1*f.haste),slide=width*(f.accident()-.5)*(.91+.17*f.haste);
    const u=X+dx*(length*.45+extra*.64)-dy*slide,v=Y+dy*(length*.45+extra*.64)+dx*slide;
    if(u>0&&u<w&&v>0&&v<h&&inside(u/w,v/h)&&inside((X+dx*extra*.5-dy*slide)/w,(Y+dy*extra*.5+dx*slide)/h)){
     reach+=extra;X+=dx*extra*.5-dy*slide;Y+=dy*extra*.5+dx*slide;
     f.errors++;f.lastError=f.clock;
     if(f.history[0])f.history[0].slip=true;
     if(f.haste>1&&f.errors%3===0)f.kept++;
     else f.repairs.push({j,id:q.id,stage,miss:true,due:f.elapsed+min(18,4+f.rate*1.4),
      u:u/w,v:v/h,dx,dy,width,span:extra,step:0});
    }
   }
   f.onMark?.(X/w,Y/h,repair);
   if(!q.guide&&!repair)remember(q,j,X,Y,reach,width,angle,stage,line,back);
   const opacity=(glaze?[.46,.53,.60,.68][stage]:stage===0?.6:.93)+f.brush.body;
   const lineOpacity=(q.guide?.54:glaze?.35:back?.78:.59)+f.brush.body*.55;
   const stroke={x:X,y:Y,dx,dy,L:reach*(lift?.94:1),D:width,
    bend:gesture?gesture.bend:((marks[j+2]>>8)-128)/300*reach,color:c,relief,
    alpha:clamp(line?lineOpacity:opacity+audio.energy*.06),dry:f.brush.dry,spread:f.brush.spread,
    seed:j%37,stage,glaze,t:0,dur,flat:stage<2&&(r.stroke==='block'||f.gold&&r.stroke==='gold')};
   if(repair&&q.miss){stroke.clean=true;stroke.D*=.81;stroke.alpha*=.8}
   lay(stroke,audio);
   f.load=c;
   if(!f.haste&&!line&&!repair&&stage<3&&f.random()<.014+.26*audio.attack[2]+.12*audio.detail*audio.accent){
    f.echoes++;
    lay({...stroke,L:length*.76,D:width*.31,bend:stroke.bend+.16*width,
     quiet:true,alpha:.24,dur:dur*1.8,color:c.map(v=>min(255,v*1.09))},audio);
   }
  }
  f.previous={id:q.id,x,y,at:f.clock};
  if(repair){q.pending=false;f.repaired++;if(q.miss)f.fixed++;return}
  f.progress=f.spent/f.total;
  if(q.index===q.n)rFinish(q);
 }
 // Stain while the pencil is still planning the lights. The wash goes
 // straight into the support before the first read of the paint bed.
 function spread(m,from,to){
  const g=f.paper;
  g.setTransform(m.dx,m.dy,-m.dy,m.dx,m.x,m.y);
  const path=new Path2D();
  g.fillStyle=m.ink;g.globalAlpha=m.alpha;
  for(let k=0;k<=8;k++){
   const t=from+(to-from)*(k<=4?k:8-k)*.25;
   const d=.55*m.D*sqrt(max(0,4*t*(1-t)));
   path.lineTo((t-.5)*m.L,m.bend*(2*t-1)**2+(k<=4?d:-d));
  }
  g.fill(path);f.surface.trace(path,g,true);
 }
 function trail(m,dt,audio){
  const old=m.t;
  const pulse=m.final?.18:.89;
  m.t=m.wash&&f.elapsed>=f.colorAt?1:min(1,old+dt/m.dur*(1+pulse*f.pulse));
  const progress=t=>t*(1.36-.36*t);
  if(m.wash)spread(m,progress(old),progress(m.t));
  else{
   // An arriving attack changes the pressure of the still moving tip.
   const alpha=m.alpha;
   m.alpha*=1+(audio.hit?(m.final?.09:.22)*audio.accent:0);
   f.surface.paint(m,progress(m.t),f.elapsed);
   m.alpha=alpha;
  }
  return m.t<1;
 }
 function advance(dt,audio){
  let count=0;
  for(const m of f.live){
   const speed=m.final?1:sqrt(f.rate);
   if(!inside(m.x/f.art.w,m.y/f.art.h)||trail(m,dt*speed,audio))f.live[count++]=m;
  }
  f.live.length=count;
  f.paper.resetTransform();f.paper.globalAlpha=1;
 }
 // A lift starts on the adjacent, still visible bank of colour. The rag
 // drags that bank across the mistake before a finer brush redefines it.
 function mend(m,audio){
  if(!m.miss)return deposit(m,audio,true);
  const {w,h,marks}=f.art,x=m.u*w,y=m.v*h;
  const d=m.width*.57;
  const near=f.surface.sample(x-m.dy*d,y+m.dx*d),here=f.surface.sample(x,y);
  const other=f.surface.sample(x+m.dy*d,y-m.dx*d);
  const distance=(a,b)=>abs(a[0]-b[0])+abs(a[1]-b[1])+abs(a[2]-b[2]);
  if(!m.step&&distance(here,f.colors[marks[m.j+5]])>126&&distance(near,other)<38){
   // A later coat has already covered the accident.
   f.kept++;return;
  }
  if(m.step<2){
   const rub=m.step===0;
   const color=distance(near,here)<distance(other,here)?near:other;
   f.live.push({x,y,L:max(5,m.span*1.38),D:m.width*(rub?.91:.64),
    dx:m.dx,dy:m.dy,seed:17,bend:d*.09,alpha:rub?.54:.45,color,
    rub,clean:true,glaze:!rub,dur:rub?.39:.28,t:0});
   m.step++;m.due=f.elapsed+min(3,.57*sqrt(f.rate));
   return true;
  }
  deposit(m,audio,true);
 }

 const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 // Store the fine strokes already laid down, not snapshots of the paper.
 // A broad stroke can bury them. Later the brush revisits just its footprint.
 function remember(q,j,x,y,L,D,angle,stage,line,back){
  const cell=40,key=(u,v)=>Math.floor(u/cell)+64*Math.floor(v/cell);
  if(stage>=2){
   if(back||!line&&stage===3)return;
   const k=key(x,y);
   if(!f.tiles.has(k))f.tiles.set(k,[]);
   f.tiles.get(k).push({j,id:q.id,stage,line,back});
   return;
  }
  if(!f.tiles.size)return;
  const dx=cos(angle),dy=sin(angle),a=L*.55,b=D*.69+L*.14;
  const rx=abs(dx)*a+abs(dy)*b,ry=abs(dy)*a+abs(dx)*b;
  const {marks,w,h}=f.art;
  const left=max(0,Math.floor((x-rx)/cell))*cell,top=max(0,Math.floor((y-ry)/cell))*cell;
  for(let u=left;u<=x+rx;u+=cell)for(let v=top;v<=y+ry;v+=cell){
   const tile=f.tiles.get(key(u,v));
   if(!tile)continue;
   for(const m of tile){
    if(m.pending||m.id===q.id&&!line&&!m.line)continue;
    const X=w*marks[m.j]/65535-x,Y=h*marks[m.j+1]/65535-y;
    if(abs(X*dx+Y*dy)>a||abs(Y*dx-X*dy)>b)continue;
    if(f.elapsed>=f.paintEnd-15)continue;
    m.pending=true;m.due=min(f.paintEnd-6,f.elapsed+6+2*stage);
    f.repairs.push(m);
   }
  }
 }
 // A single, fixed subject per shot. The focus travels only a short distance
 // along the subject while the lens moves on a logarithmic curve.
 function camera(p,dt,audio,reduced,rate){
  const c=f.cam;
  if(reduced||f.elapsed<f.colorAt||f.elapsed>=f.paintEnd){
   c.close=0;c.zoom=1;c.shot=null;c.rest=0;c.x=c.y=.5;
  }else if(dt){
   c.rest+=dt;
   if(!c.shot&&f.previous&&f.elapsed<min(452,f.paintEnd-16*rate)&&c.rest>6&&
     (audio.phraseChange||audio.hit&&c.rest>9||c.rest>13)){
    const {x,y}=f.previous;
    const end=f.active?nextPoint(f.active):f.previous;
    c.shot={x,y,age:0,depth:1.66+.27*audio.detail,
     dx:clamp(end.x-x,-.06,.06)+(x<.5?.045:-.045),dy:y<.5?.046:-.046};
   }
   if(c.shot){
    const s=c.shot;s.age+=dt*(1+.035*(rate-1));
    if(!s.retreat&&(s.age>24||c.blocked>.62||f.elapsed>=min(466,f.paintEnd-12*rate))){
     s.retreat={at:s.age,from:c.close};
    }
    const v=s.retreat?(s.age-s.retreat.at)/10:0;
    c.close=s.retreat?s.retreat.from*(1-smooth(v)):smooth(s.age/11);
    c.zoom=exp(Math.log(s.depth)*c.close);
    c.x=clamp(s.x+s.dx*smooth(s.age/30));c.y=clamp(s.y+s.dy*smooth(s.age/30));
    if(v>=1){c.shot=null;c.rest=0;c.blocked=0}
   }
  }
  // Recompute even on a paused resize. The scheduler and renderer share this view.
  const {w,h}=f.art,pad=f.pad;
  const W=p.width,H=p.height,z=min(W/(w+2*pad),H/(h+2*pad))*c.zoom;
  function origin(size,screen,focus){
   const span=size*z,free=screen-span;
   if(free>=0)return free/2;
   const pan=clamp(screen/2-span*focus,free,0);
   return free*.5+(pan-free*.5)*smooth(-free/(screen*.23));
  }
  c.left=origin(w,W,c.x);c.top=origin(h,H,c.y);c.scale=z;
  const margin=.024*min(W,H);
  c.box=[(-c.left-margin)/(w*z),(-c.top-margin)/(h*z),
   (W-c.left+margin)/(w*z),(H-c.top+margin)/(h*z)];
 }
 function inside(x,y){
  const b=f.cam.box;
  return !f.cam.close||x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3];
 }
 function eligible(j){
  const marks=f.art.marks;
  return inside(marks[j]/65535,marks[j+1]/65535);
 }
 // Suspend a distant passage without spending its notes. Only the two
 // broad colour passes are allowed to rearrange individual marks.
 function local(q){
  if(!f.cam.close||eligible(record(q)))return true;
  if(q.contour||q.guide)return false;
  const a=q.index;
  if(!q.order)q.order=Uint32Array.from({length:q.n},(_,j)=>q.reverse?q.n-1-j:j);
  const list=q.order;
  for(let k=a+1;k<min(a+640,q.n);k++){
   if(!eligible((q.start+list[k])*6))continue;
   const tmp=list[a];list[a]=list[k];list[k]=tmp;return true;
  }
  return false;
 }
 function nextPoint(q){
  const j=record(q),m=f.art.marks;
  return {x:m[j]/65535,y:m[j+1]/65535};
 }
 // Knowledge supplied at authoring time: where to reconsider a shape,
 // where to lose an edge, and where a final light can change the reading.
 // Coordinates are in the painting's space; the paths come from its score.
 const subjects=[
  [[.393,.521],[.21,.40],[.56,.70],[.902,.178]], // halo, cypress, tower, moon
  [[.445,.313],[.53,.79],[.405,.23],[.49,.229]], // smile, hand, two eyes
  [[.44,.30],[.68,.72],[.53,.83],[.22,.56]], // blocks of the wave
  [[.526,.607],[.26,.52],[.55,.557],[.488,.555]],
  [[.562,.33],[.52,.88],[.26,.44],[.49,.25]],
  [[.58,.42],[.56,.68],[.624,.559],[.614,.536]], // scarf, collar, reflections
  [[.902,.812],[.489,.068],[.817,.57],[.32,.095]], // nail, sun, cactus, face
  [[.53,.31],[.4,.51],[.60,.47],[.53,.27]],
  [[.369,.461],[.319,.57],[.489,.471],[.398,.46]],
  [[.61,.30],[.47,.62],[.41,.23],[.65,.292]]
 ];
 function saveAccent(j,x,y,c){
  const radius=min(f.art.w,f.art.h)*(f.print?.055:f.i===5?.018:.036);
  for(const area of f.details){
   const dx=(x-area.x)/radius,dy=(y-area.y)/radius;
   if(abs(dx)>1||dx*dx+dy*dy>1||area.marks.length>=192)continue;
   if(!f.print){
    const base=f.surface.sample(x,y);
    const change=abs(c[0]-base[0])+abs(c[1]-base[1])+abs(c[2]-base[2]);
    if(change<49)continue;
   }
   area.marks.push(j);return true;
  }
  return false;
 }
 function rFinish(q){
  const r=f.regions[q.id];
  r.queue.splice(r.queue.indexOf(q),1);f.active=null;
  if(!r.queue.length&&f.motifs[q.band]===q.id)f.motifs[q.band]=-1;
 }
 function pathAt(anchor,limit=36){
  const {marks,w,h}=f.art;
  let selected,first,best=Infinity;
  for(const q of f.paths){
   const n=f.print?q.n:q.outline;
   for(let k=0;k<n;k+=max(1,n>>4)){
    const j=(q.start+k)*6;
    const cost=Math.hypot(w*(marks[j]/65535-anchor[0]),h*(marks[j+1]/65535-anchor[1]))+max(0,18-n)*1.6;
    if(cost<best){best=cost;selected=q;first=k}
   }
  }
  const size=f.print?selected.n:selected.outline;
  const n=min(limit,size),start=selected.start+clamp(first-(n>>1),0,size-n);
  return Array.from({length:n},(_,k)=>(start+k)*6);
 }
 function point(j){
  const {marks,w,h}=f.art,angle=(marks[j+2]&255)*Math.PI/128;
  return {x:w*marks[j]/65535,y:h*marks[j+1]/65535,dx:cos(angle),dy:sin(angle),
   L:marks[j+3]/32,D:marks[j+4]/32,bend:0,color:pigment(j),seed:j%37};
 }
 // A second thought during the colour stage, guided by the actual contour.
 // Try an alternate silhouette, disturb it, cover just the excess with
 // neighbouring paint and reconstruct the feature with a narrow line.
 function reconsider(audio,dt){
  if(f.print||f.revisions||f.elapsed<f.colorAt+.45*(f.paintEnd-f.colorAt))return false;
  const {w,h}=f.art;
  if(!f.revision){
   if(!audio.phraseChange&&!audio.hit&&f.elapsed<f.paintEnd-68)return false;
   const anchor=subjects[f.i][f.variant===3?1:0];
   const path=pathAt(anchor,38);
   if(path.some(j=>!eligible(j)))return false;
   f.revision={path,age:0,pass:0,k:0,offset:(f.variant%2?1:-1)*min(w,h)*(.008+.006*audio.accent)};
  }
  const v=f.revision;
  if(!eligible(v.path[min(v.k,v.path.length-1)]))return false;
  v.age+=dt*sqrt(f.rate)*(1+.61*f.pulse);
  const start=[0,3.4,4.3,5.55][v.pass];
  if(v.age<start)return false;
  const target=min(v.path.length,ceil((v.age-start)*v.path.length/[1.22,.85,1.17,1.65][v.pass]));
  while(v.k<target){
   const k=v.k++,m=point(v.path[k]);
   const shift=v.pass===3?0:v.offset*sin(Math.PI*(k+.5)/v.path.length);
   m.x-=m.dy*shift;m.y+=m.dx*shift;
   if(!inside(m.x/w,m.y/h))continue;
   if(f.i===0&&v.pass===0&&f.variant!==3){
    m.color=[42,79,128];m.D*=1.95;
   }
   if(v.pass===1||v.pass===2){
    const side=Math.sign(shift)*m.D*2;
    m.color=f.surface.sample(m.x-m.dy*side,m.y+m.dx*side);
    m.rub=v.pass===1;
   }
   m.D*=[1.21,2.75,2.12,.86][v.pass];m.L*=1.26;
   m.alpha=[.48,.72,.58,.67][v.pass];m.clean=k===0;
   f.surface.paint(m,1,f.elapsed);
  }
  if(v.k===v.path.length){
   v.k=0;v.pass++;
   if(v.pass===4){f.revisions++;f.revision=null}
  }
  return true;
 }
 function lastLight(anchor){
  const {w,h,marks}=f.art;
  let best=-Infinity,index;
  for(let j=0;j<marks.length;j+=6){
   const x=abs(marks[j]/65535-anchor[0])*w,y=abs(marks[j+1]/65535-anchor[1])*h;
   if(x>44||y>42)continue;
   const c=f.colors[marks[j+5]],contrast=(c[0]+c[1]*2+c[2])*.25-.63*(x+y);
   if(contrast>best){best=contrast;index=j}
  }
  return index;
 }
 function finish(audio){
  const t=clamp((f.elapsed-f.paintEnd)/(600-f.paintEnd));
  if(!f.coda){
   const order=f.variant%2&&!f.print&&f.i!==5?[1,0,2,3]:[0,1,2,3];
   const delay=.035*(f.variant-1);
   f.coda=order.map((id,k)=>{
    const anchor=subjects[f.i][id],light=f.i===5&&k>1||!f.print&&k===3&&f.variant!==2;
    const path=pathAt(anchor,[50,36,25,15][k]>>min(f.haste,2));
    const bank=f.details[id].marks;
    const a=point(path[0]),b=point(path.at(-1));
    const project=j=>(b.x-a.x)*f.art.w*f.art.marks[j]+(b.y-a.y)*f.art.h*f.art.marks[j+1];
    bank.sort((x,y)=>project(x)-project(y));
    if(k===1)path.reverse();
    return {path,bank,done:0,light:light?lastLight(anchor):null,k:0,
     from:[0,.28+delay,.54,.805+delay][k],to:[.21,.465,.69,1][k],progress:0};
   });
  }
  for(const [index,job] of f.coda.entries()){
   if(t<job.from||job.progress>=1)continue;
   const time=t>.999999?1:clamp((t-job.from)/(job.to-job.from));
   const u=job.progress=max(job.progress,clamp(time+.065*audio.accent*sin(Math.PI*time)));
   // Bring out the missing fine strokes in a single travelling pass.
   const count=floor(job.bank.length*min(1,u*1.18));
   for(;job.done<count;job.done++){
    const m=point(job.bank[job.done]);f.finalMarks++;
    if(f.print)f.surface.print(m.x,m.y,m.L,m.D,m.color,.68+.2*audio.accent);
    else{
     m.D*=1.1;m.alpha=.82+.15*audio.accent;m.clean=job.done===0;
     m.relief=f.thick||f.gold;
     f.surface.paint(m,1,f.elapsed);
    }
   }
   if(job.light!=null){
    if(!job.tip){
     const m=job.tip=point(job.light);
     m.D=clamp(m.D,f.i===5?6:4,10);m.L=min(21,max(12,m.L));m.alpha=f.i===5?.84:.55;
     m.relief=true;m.clean=true;m.dry=.12;
     m.color=m.color.map(v=>min(255,v*1.055+4));
     m.precise=true;
    }
    f.surface.paint(job.tip,u,f.elapsed);
    continue;
   }
   const target=floor(job.path.length*u+.00001);
   for(;job.k<target;job.k++){
    const m=point(job.path[job.k]);
    if(f.print){
     f.surface.print(m.x,m.y,m.L,m.D,m.color,.35+audio.accent*.31);continue;
    }
    // On the second pause, take contrast out with a neighbouring half-tone.
    if(index===1){
     m.color=f.surface.sample(m.x-m.dy*m.D,m.y+m.dx*m.D);
     m.glaze=true;m.D*=1.52;m.alpha=.25;
    }else{
     m.D*=index===0?1.6:1.12;
     m.alpha=(f.soft?.31:.52)+.22*audio.accent;m.relief=f.thick;
    }
    m.L*=1.21;
    f.surface.paint(m,1,f.elapsed);
   }
  }
 }
 function present(p,a){
  s.holdAppearance=f.phase==="hold";
  if(f.phase==='hold'){
   const average=f.paintWatchTime>0?f.elapsed/f.paintWatchTime:1;
   f.museumLink=PutsAtelierMuseum.show(p,f.surface,f.i,f.museumLink,average);
   return;
  }
  if(f.museumLink){f.museumLink.remove();f.museumLink=null}
  const W=p.width,H=p.height,ctx=p.drawingContext;
  const turning=f.phase==='turn';
  const sheet=turning?f.toSheet:f.surface;
  const {width:w,height:h}=sheet.canvas,ground=sheet.ground;
  const c=f.cam,z=turning?min(W/w,H/h):c.scale;
  const dw=w*z,dh=h*z,left=turning?(W-dw)/2:c.left,top=turning?(H-dh)/2:c.top;
  // The paper is opaque. Leave a small overlap for filtered edges and
  // only shade the room around it, even when a zoom fills the screen.
  const insetX=clamp(Math.ceil(left)+4,0,W/2),right=clamp(Math.floor(left+dw)-4,W/2,W);
  const insetY=clamp(Math.ceil(top)+4,0,H/2),bottom=clamp(Math.floor(top+dh)-4,H/2,H);
  function surround(color){
   const shade=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)*.55);
   const tint=opacity=>'rgb('+[16,15,16].map((base,j)=>{
    const v=parseInt(color.slice(1+2*j,3+2*j),16);
    return Math.round(base+(v-base)*opacity/255);
   }).join(',')+')';
   shade.addColorStop(0,tint(0x89));shade.addColorStop(1,tint(0x22));
   return shade;
  }
  function margins(fill){
   ctx.fillStyle=fill;
   if(insetX)ctx.fillRect(0,0,insetX,H);
   if(right<W)ctx.fillRect(right,0,W-right,H);
   if(insetY)ctx.fillRect(insetX,0,right-insetX,insetY);
   if(bottom<H)ctx.fillRect(insetX,bottom,right-insetX,H-bottom);
  }
  if(!f.background||f.W!==W||f.H!==H){
   f.W=W;f.H=H;f.background=surround(f.art.ground);f.nextBackground=null;
  }
  if(turning){
   const t=clamp(f.turnTime/2);
   ctx.fillStyle=f.background;ctx.fillRect(0,0,W,H);
   ctx.globalAlpha=a.reducedMotion?Number(t>=.5):smooth(t);
   ctx.fillStyle=f.nextBackground??=surround(ground);ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
   const reveal=a.reducedMotion?Number(t>=.5):smooth(t*3);
   ctx.globalAlpha=reveal;ctx.drawImage(sheet.canvas,left,top,dw,dh);ctx.globalAlpha=1;
   PutsAtelierPaint.turnPage(ctx,W,H,f.surface,t,a.reducedMotion);
   return;
  }
  margins(f.background);
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='medium';
  ctx.drawImage(sheet.canvas,left,top,dw,dh);
  ctx.restore();
  f.sketch?.draw(ctx,left,top,dw,dh);
  sheet.showTraces(ctx,left,top,z);
  if(f.frame){
   ctx.save();
   // Skip the transparent centre of the frame, which can span a whole 4K display.
   const pad=f.pad,d=pad*z,frame=f.frame.canvas;
   if(top>0)ctx.drawImage(frame,0,0,w+2*pad,pad,left-d,top-d,dw+2*d,d);
   if(top+dh<H)ctx.drawImage(frame,0,pad+h,w+2*pad,pad,left-d,top+dh,dw+2*d,d);
   if(left>0)ctx.drawImage(frame,0,pad,pad,h,left-d,top,d,dh);
   if(left+dw<W)ctx.drawImage(frame,pad+w,pad,pad,h,left+dw,top,d,dh);
   ctx.restore();
  }
 }
 f.draw=(p,a)=>{
  const speed=a.presetParams?.atelierSpeed??0;
  const rate=speeds[speed]??1;
  const dt=a.dt>0?clamp(a.analysisDt??a.dt,0,.15):0;
  const playing=dt>0&&a.audioMode!=='silence'&&max(a.level||0,a.bass||0,a.mid||0,a.treble||0)>.002;
  const choice=selection(a.presetParams);
  if(choice!==f.choice){
   f.choice=choice;
   if(f.phase==='turn'){f.phase='hold';f.turnTime=0}
   f.toSheet=null;
   read(choice??(f.art?(f.i+1)%count:0));
  }
  const slot=f.next;
  if(slot.error){
   if(slot.i===choice)window.message?.('Não foi possível carregar a pintura.','error');
   read(f.art&&choice!==null?f.i:(slot.i+1)%count);
  }else if(slot.art&&switching()){
   f.i=slot.i;prepare(slot.art,a);
  }
  if(!f.art)return;
  if(f.phase!=='paint'){
   // A rest in a running track counts as contemplation. A real pause stops
   // the player clock, including the sheet while it is folded.
   const seconds=window.avsPlayer?.sequenceTrack?.ended?0:dt;
   if(f.phase==='hold'){
    if(seconds&&f.next.art&&!switching()&&!f.toSheet){
     f.toSheet=PutsAtelierPaint.surface(f.next.art,keyFor(a)^0x34a6,f.paper.canvas);
    }
    f.hold=min(8,f.hold+seconds);
    if(f.hold>=8-1e-7&&playing&&f.toSheet){
     f.hold=8;f.phase='turn';f.turnTime=0;
    }
   }else{
    f.turnTime+=seconds;
    if(f.turnTime>=2-1e-7){
     f.i=f.next.i;prepare(f.next.art,a,f.toSheet);
    }
   }
   camera(p,0,null,a.reducedMotion);
   present(p,a);return;
  }
  if(playing){
   f.clock+=dt;
   const before=f.elapsed;
   if(rate!==f.rate){
    // Retiming affects only the remaining hand work, never a finished passage.
    if(!f.coda){
     f.paintEnd=max(600-(closingSeconds[speed]??closingSeconds[0]),before+(600-before)*.44);
     f.planAt=max(before,f.colorAt);f.planSpent=f.spent;
    }
    f.rate=rate;
    f.haste=rate>=10?3:rate>=5?2:rate>=2?1:0;
   }
   f.elapsed=min(600,before+dt*rate);
   const step=f.elapsed-before;
   // Only time spent advancing the painting counts. At the end of the
   // score the last frame can contain less than one full simulation step.
   f.paintWatchTime+=step/rate;
   if(f.clock-f.lastRecall>1.7)f.remembered=null;
   const audio=listen(a,dt);
   audio.detail*=1-f.haste*.29;
   for(let band=4;band<6;band++){
    audio.response[band]*=1-f.haste*.18;
    audio.attacks[band]*=1-f.haste*.29;
   }
   // Follow the hand at accelerated speeds, and settle before the still hold.
   const drying=sqrt(rate);
   f.surface.contact(dt*drying,max(audio.accent,f.pulse),a.reducedMotion?0:f.brush.light*smooth((600-f.elapsed)/(2*drying)));
   camera(p,dt,audio,a.reducedMotion,rate);
   // Real-time accents warp a short interval. The long-form composition
   // retains the requested duration regardless of tempo and beat confidence.
   // Pay back each short impulse gradually. In a legato passage the
   // hand reaches its natural speed again without hitting a hard stop.
   const lag=(before-f.brushTime)/rate;
   const kick=3.55*f.pulse**2*(1-exp(-dt/.0525))*.0525/dt;
   const cadence=.49+.12*audio.energy+.16*audio.sustained+lag/.30+kick;
   const targetTime=clamp(f.brushTime+step*cadence,f.elapsed-.32*rate,f.elapsed+.18*rate);
   // A 10× to 1× change shrinks the time window instantly. Ease into it
   // without reversing the pencil or drawing the rest of a line in one frame.
   f.brushTime+=clamp(targetTime-f.brushTime,step*.16,step*3.7);
   if(f.frame&&!f.cam.close){
    // Finish the ornament before the wipe even after a long close-up.
    const advance=step*max(1/240,(1-f.frameTime)/max(step,572-before));
    f.frameTime=max(f.frameTime,min(1,f.brushTime/552,f.frameTime+advance));
    f.frame.advance(f.frameTime,audio);
   }
   if(f.sketch){
    const t=f.elapsed>=f.studyEnd?148:min(147.999,f.brushTime*148/f.studyEnd);
    f.sketch.advance(t,audio,f.haste);
    if(f.elapsed>=f.studyEnd){
     f.sketch.finish(f.paper);
     f.sketch=null;
    }
   }
   if(!f.print&&f.elapsed>=f.washAt&&(!f.wash||f.wash.count<f.wash.total))stain(audio);
   if(f.elapsed>=f.colorAt){
    if(f.live.some(m=>m.wash))advance(dt,audio);
    f.surface.begin();
    if(!f.coda){
     const end=f.paintEnd;
     const span=max(.01,end-f.planAt);
     const u=clamp((f.brushTime-f.planAt)/span);
     // Slow down before inspecting the finished masses. Reserve the whole
     // last passage for a handful of visible decisions, even at 10x.
     const curve=u<.84?u/.92:1-(1-u)**2/.2944;
     const target=f.elapsed>=end?f.total:f.planSpent+(f.total-f.planSpent)*curve;
     f.span-=dt*min(1.85,sqrt(rate));
     f.travel=max(0,f.travel-dt*(audio.hit?2:1));
     if((audio.hit||audio.phraseChange)&&f.clock-f.selectedAt>.37)f.span=0;
     for(const r of f.regions)if(r.queue.length)r.wait+=step;
     if(f.repairs.length){
      const kept=[];
      let left=ceil(step*(audio.hit?81:40)+f.repairs.length*.32);
      for(const m of f.repairs){
       if(left<=0||m.due>f.elapsed||!eligible(m.j)||m.miss&&!inside(m.u,m.v)){kept.push(m);continue}
       if(mend(m,audio))kept.push(m);
       left--;
      }
      f.repairs=kept;
     }
     const reviewing=reconsider(audio,dt);
     let blocked=false;
     const expected=step*f.total/max(1,end-f.colorAt);
     const budget=f.print?2400:1550;
     const allowance=f.spent+max(6000,expected*(1.6+f.pulse));
     let remaining=budget;
     while(!reviewing&&f.spent<target&&remaining--&&f.spent<allowance){
      if(!f.active||(f.span<=0&&!tracing(f.active))||!local(f.active)){
       if(!select(audio)){blocked=true;break}
      }
      if(f.travel>0&&f.elapsed<end-18)break;
      if(f.spent+price(f.active)>target)break;
      deposit(f.active,audio,false,target-f.spent);
     }
     f.cam.blocked=blocked?f.cam.blocked+dt:0;
     f.cursorTime=f.spent/f.total*(end-f.colorAt);
    }
   }
   if(f.live.length)advance(dt,audio);
   if(f.elapsed>=f.paintEnd&&f.spent>=f.total&&!f.live.length&&!f.repairs.length&&!f.revision){
    finish(audio);
    if(f.elapsed>=600-1e-7){f.elapsed=600;f.phase='hold';f.hold=0}
   }
   if(f.elapsed>=f.colorAt)f.surface.flush();
  }else camera(p,0,null,a.reducedMotion);
  present(p,a);
 };
}
s.paint.draw(p,a);
