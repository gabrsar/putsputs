// Fixed artwork in 1200 x 540 plate coordinates. Drivers receive the same
// smoothed signals for an entire scan. Geometry never depends on the music.
(()=>{
 const V=window.PutsVFD={}, {sin,cos,exp,min,max,abs,PI,round,floor}=Math;
 const clamp=V.clamp=x=>min(1,max(0,x));
 const follow=(a,b,dt,rise,fall=rise)=>a+(b-a)*-Math.expm1(-dt/(b>a?rise:fall));
 function random(seed){
  let n=seed|0;
  return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
 }
 V.models='observatory pixel-matrix stereo deck cathedral reactor horizon iso orbital aquarium magnetic tunnel terrain fine prototype tower studio nocturne bank canopy fan duplex silver mirror five receiver amber tuner surround prism wide crimson azure scope trilogy'.split(' ');
 V.colors={ice:[.085,.85,1],mint:[.065,1,.56],lime:[.55,1,.15],gold:[1,.44,.046],
  coral:[1,.095,.04],blue:[.08,.35,1],white:[.68,.94,1],amber:[1,.24,.022]};
 // Body, secondary markings, peak and overload, all in linear light.
 V.palettes=[null,['mint'],['ice'],['gold'],['coral'],
  ['lime','mint','gold','coral'],['ice','blue','lime','amber'],
  ['gold','amber','white','coral'],['white','ice','gold','coral']
 ].map(row=>row?.map(key=>V.colors[key]));
 V.plate=seed=>{
  const cells=[],rnd=random(seed);
  function segment(bounds,paint,color='mint',drive=1,options={}){
   const fault=rnd(),wear=rnd(),error=rnd()-.5;
   cells.push({bounds,paint,role:options.role??({ice:0,mint:0,lime:0,blue:1,white:1,gold:2,amber:2,coral:3}[color]??0),color:V.colors[color]||color,drive,group:Math.floor(bounds[0]/100),
    limit:.92+.16*rnd(),attack:.012+rnd()*.008,decay:.045+.025*rnd(),
    wear:fault<.022?.95:.12+.35*wear,error,phase:rnd()*6.28,
    level:0,heat:0,duty:0,contact:1,...options});
  }
  function path(bounds,svg,width,...args){
   const p=new Path2D(svg);
   segment(bounds,c=>{if(width){c.lineWidth=width;c.stroke(p);}else c.fill(p);},...args);
  }
  function poly(points,...args){
   const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
   path([min(...x),min(...y),max(...x)-min(...x),max(...y)-min(...y)],'M'+points.join('L')+'Z',0,...args);
  }
  function box(x,y,w,h,...args){
   const d=min(w*.22,h*.22,2);
   poly([[x+d,y],[x+w,y],[x+w,y+h-d],[x+w-d,y+h],[x,y+h],[x,y+d]],...args);
  }
  function arc(x,y,r,start,end,width,color,drive,ratio=1,options){
   const p=new Path2D(),xx=[],yy=[];
   p.ellipse(x,y,r,r*ratio,0,start,end);
   const angles=[start,end];
   for(let t=Math.ceil(start*2/PI)*PI/2;t<end;t+=PI/2)angles.push(t);
   for(const t of angles){xx.push(x+r*cos(t));yy.push(y+r*ratio*sin(t));}
   const w=width/2;
   segment([min(...xx)-w,min(...yy)-w,max(...xx)-min(...xx)+width,max(...yy)-min(...yy)+width],
    c=>{c.lineWidth=width;c.stroke(p);},color,drive,options);
  }
  function label(text,x,y,size,color='white',drive=.42,align='center',font='Arial'){
   text=String(text);
   const w=size*text.length*1.04;
   segment([x-(align==='center'?w/2:align==='right'?w:0),y-size*.7,w,size*1.4],c=>{
    c.font='bold '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
   },color,drive);
  }
  // Clockwise from top, split centre bar, four diagonals and centre uprights.
  const bars=[[0,0,2,0],[2,0,2,2],[2,2,2,4],[0,4,2,4],[0,2,0,4],[0,0,0,2],
   [0,2,1,2],[1,2,2,2],[0,0,1,2],[2,0,1,2],[1,2,2,4],[1,2,0,4],[1,0,1,2],[1,2,1,4]];
  const glyphs=['abcdef','bc','abdegh','abcdgh','bcfgh','acdfgh','acdefgh','abc','abcdefgh','abcdfgh'];
  const alpha={A:'abcefgh',B:'abcdhmn',C:'adef',D:'abcdmn',E:'adefgh',F:'aefgh',G:'acdefh',H:'bcefgh',I:'admn',J:'bcde',K:'efgjk',L:'def',M:'bcefij',N:'bcefik',O:'abcdef',P:'abefgh',Q:'abcdefk',R:'abefghk',S:'acdfgh',T:'amn',U:'bcdef',V:'efjl',W:'bcefkl',X:'ijkl',Y:'ijn',Z:'adjl','-':'gh','/':'jl'};
  function character(x,y,h,color,value,extended=false){
   const u=h/4;
   for(let i=0;i<(extended?14:7);i++){
    const [a,b,c,e]=!extended&&i===6?[0,2,2,2]:bars[i],l=Math.hypot(c-a,e-b);
    const d=extended?.105:.16;
    const inset=i>=8?.36:d;
    poly([[inset,0],[inset+d,-d],[l-inset-d,-d],[l-inset,0],[l-inset-d,d],[inset+d,d]].map(([s,t])=>{
     const v=b+(s*(e-b)+t*(c-a))/l;
     return [x+u*(a+(s*(c-a)-t*(e-b))/l+.08*(4-v)),y+u*v];
    }),color,f=>{const k=value(f);return +(glyphs[k]||alpha[k]||'').includes('abcdefghijklmn'[i]);});
   }
  }
  return {cells,segment,path,poly,box,arc,label,character};
 };
 // Relative scale, with 0 at 0.18 RMS after sensitivity. Interpolate
 // between the engraved marks instead of applying a linear angle to dB.
 const vuMarks=[-20,-10,-7,-5,-3,-1,0,1,3],barMarks=[-60,-40,-30,-20,-12,-6,0,3,6];
 function deflection(level,marks){
  const db=20*Math.log10(max(1e-6,level)/.18);
  for(let i=1;i<marks.length;i++)if(db<=marks[i]){
   const t=clamp((db-marks[i-1])/(marks[i]-marks[i-1]));
   return (i-1+t)/8;
  }
  return 1;
 }
 V.signals=()=>{
  const array=()=>new Float32Array(34),bands=array(),peak=array(),hold=array(),last=array();
  const history=Array.from({length:16},array);
  let sample=0,quiet=0,recentPeak=0,levelFloor=0;
  const f={vu:new Float32Array(2),bar:new Float32Array(2),barPeak:new Float32Array(2),matrix:new Float32Array(78),frames:0,interval:0,info:0,digits:'00:00',caption:'',date:'',bands,peak,history,time:0,phase:0,transport:0,bass:0,mid:0,high:0,pulse:0,energy:0,activity:0,correlation:0,
   update(a,dt,gain,calm){
    const mode=a.presetParams?.tubeInfo??0;
    if(mode!==f.setting){f.setting=mode;f.info=mode;}
    if(a.mouse?.clicked&&a.mouse.inside)f.info=(f.info+1)%4;
    f.bars=a.presetParams?.tubeBars??0;
    f.stereo=!!a.stereo?.available;
    f.frames++;f.interval+=dt;
    if(f.interval>=1){f.fps=round(f.frames/f.interval);f.interval=f.frames=0;}
    const stamp=a.clock||{},two=x=>String(x??0).padStart(2,'0');
    const time=two(stamp.hour)+':'+two(stamp.minute);
    f.date=two(stamp.day)+'-'+two(stamp.month)+'-'+(stamp.year??'----');
    const fps=String(min(999,f.fps||round(a.fps||0))).padStart(3,' ');
    f.digits=f.info===1?' '+fps[0]+' '+fps.slice(1):time;
    if(f.source!==a.sourceName){
     f.source=a.sourceName;f.start=f.time;
     f.title=(f.source||'').normalize('NFD').replace(/\p{M}/gu,'').toUpperCase();
    }
    const title=f.title&&f.title!=='UNKNOWN'?f.title:'PUTSPUTS';
    const run=title+'    ',offset=calm||title.length<=17?0:floor((f.time-(f.start||0))*.95)%run.length;
    f.caption=offset?(run+title).slice(offset):title;
    const fft=a.detailMagnitude?.length?a.detailMagnitude:a.spectrum,hz=a.detailMagnitude?.length?a.detailBinHz:a.binHz;
    function band(i,n){
     let m=0;
     if(fft&&hz){
      const low=max(1,Math.round(36*460**(i/n)/hz)),high=max(low+1,Math.round(36*460**((i+1)/n)/hz));
      for(let j=low;j<min(high,fft.length);j++)m=max(m,fft[j]);
      m=a.detailMagnitude?.length?Math.log1p(max(0,m-.00009)*1600)/5.4:m;
     }else m=(i/n<.31?a.bass:i/n<.72?a.mid:a.treble)||0;
     return clamp(m*gain);
    }
    const release=a.presetParams?.tubeRelease??1;
    let flux=0,mean=0;
    for(let i=0;i<32;i++){
     const m=band(i,32);mean+=m/32;flux+=max(0,m-last[i])/32;last[i]=m;
     bands[i]=follow(bands[i],m,dt,calm?.19:.037,calm?.42:.19*release);
    }
    if(f.useMatrix)for(let i=0;i<78;i++){
     f.matrix[i]=follow(f.matrix[i],band(i,78),dt,calm?.19:.028,calm?.42:.15*release);
    }
    const stereo=a.stereo?.available?a.stereo:null;
    for(let i=32;i<34;i++){
     const rms=stereo?.[i===32?'left':'right']?.rms??a.level??0;
     const k=i-32;
     f.vu[k]=deflection(rms*gain,vuMarks);
     const v=clamp(Math.log1p(rms*gain*83)/3.95);
     bands[i]=follow(bands[i],v,dt,calm?.2:.023,.29*release);
    }
    for(let i=0;i<34;i++){
     if(bands[i]>=peak[i]){peak[i]=bands[i];hold[i]=a.presetParams?.tubePeakHold??.48;}
     else if((hold[i]-=dt)<0)peak[i]=max(bands[i],peak[i]-.44*dt);
     if(i>=32){
      f.bar[i-32]=deflection(Math.expm1(bands[i]*3.95)/83,barMarks);
      f.barPeak[i-32]=deflection(Math.expm1(peak[i]*3.95)/83,barMarks);
     }
    }
    const avg=(i,n)=>{let sum=0;for(let k=i;k<i+n;k++)sum+=bands[k];return sum/n;};
    f.bass=avg(0,10);f.mid=avg(10,13);f.high=avg(23,9);
    f.energy=follow(f.energy,mean,dt,.16,.6);
    f.correlation=follow(f.correlation,stereo?.correlation??0,dt,.16);
    if(mean>.008||a.level>.001)quiet=0;else quiet+=dt;
    f.activity=follow(f.activity,+(quiet<.3&&mean>.003),dt,.16,.65);
    // Leave regular beats to the meters. Only an unusually loud, abrupt
    // attack above the recent peaks can move the assembly or flash the glass.
    const rms=clamp(a.level||0);
    const threshold=max(.40,levelFloor+.22,recentPeak*1.12);
    const attack=clamp((rms-threshold)/.18)*clamp((flux-.06)/.13);
    f.pulse=calm||f.time<.3?0:max(f.pulse*exp(-dt/.065),attack);
    recentPeak=max(rms,recentPeak*exp(-dt/8));
    levelFloor=follow(levelFloor,rms,dt,.07,.35);
    const elapsed=window.avsPlayer?.playbackTime;
    f.transport=elapsed>0?elapsed:f.transport+dt*f.activity;
    f.time+=dt;f.phase+=(a.dt??dt)*(calm?.09:.055+.25*f.activity+f.energy*1.9+f.pulse*.025);
    sample+=dt;
    while(sample>=.105){sample-=.105;history.unshift(history.pop());history[0].set(bands);}
   }};
  return f;
 };
 // Wear, bad contact rate, supply gain, chassis coupling, optional effects.
 V.profiles=[[0,0,1,0,0],[.21,.08,1,1,0],[.75,.36,.92,1.2,0],[.58,1,.95,1.6,0],[.23,.15,1.85,2,.22],[.4,.25,1.27,2.5,.8]];
 V.hardware=(cells,seed)=>{
  const rnd=random(seed^1907),springs=[[12,.72,0,0],[19,.68,0,0],[8,.8,0,0]];
  let loose=false,wait=1+rnd()*3,left=0,index=0,group=false,load=0,depth=0;
  const output=new Float32Array(cells.length*3);
  const needles=new Float64Array(2),velocity=new Float64Array(2);
  let temperature=0;
  return {output,springs,needles,get temperature(){return temperature;},update(f,dt,o){
   const {age,instability,calm,persistence,vibration}=o,t=f.time;
   const enabled=!!o.loose&&!calm&&instability>0;
   if(enabled!==loose){
    loose=enabled;left=0;wait=loose?.18:1+rnd()*3;
   }
   if(!calm&&(wait-=dt*instability)<=0){
    index=Math.floor(cells.length*rnd());group=rnd()<.39;depth=rnd()<.52?.02:.46;
    if(loose){
     // Pick a lit anode and its bank so a fault is visible even at low levels.
     for(let k=0;k<cells.length&&cells[index].level<.18;k++)index=(index+1)%cells.length;
     group=true;depth=.09+.26*rnd();
    }
    left=.16+rnd()*.89;wait=1.2-Math.log(.001+.999*rnd())*2.6;
   }
   left-=dt;
   const fault=left>0&&!calm&&instability>0;
   const start=calm?0:exp(-t*5)*instability;
   const voltage=(1+(calm?0:instability)*.023*sin(17*t)-.035*load)*(1-start*(.41+.3*sin(41*t)));
   // The heater settles slowly. Each patch also retains local heat after a note.
   temperature=follow(temperature,.54+.46*clamp(load*2.4),dt,5,14);
   let sum=0;
   for(let i=0;i<cells.length;i++){
    const c=cells[i],raw=typeof c.drive==='function'?c.drive(f,c):c.drive;
    const bad=fault&&(group?c.group===cells[index].group:i===index);
    c.contact=follow(c.contact,bad?depth+.05*sin(26*t):1,dt,.077,.034);
    const target=max(0,raw*c.contact*(1+start*.23*sin(29*t+c.phase))+(fault&&i===((index+1)%cells.length)?.042:0));
    c.level=follow(c.level,target,dt,calm?.16:c.attack,(calm?.26:c.decay)*persistence);
    c.duty=follow(c.duty,c.level,dt,35);
    c.heat=follow(c.heat,clamp(c.level),dt,2.7,8);
    const heat=temperature*.58+c.heat*.42;
    const value=c.level*(.9+.12*heat)*voltage*c.limit*(1-clamp(age*(c.wear+.19*c.duty))*.89);
    sum+=c.level;
    let rgb=o.palette?.[c.role]||o.palette?.[0]||o.override||c.color;
    // Spatial stops also reach plates whose phosphor has only one role.
    // Positions belong to the artwork, so audio and camera never recolor it.
    if(o.palette?.length>1&&(c.paletteSpatial??c.role===0)){
     if(c.paletteSource!==o.palette){
      const pos=c.palettePosition??.5;
      const stops=[o.palette[0],o.palette[1],o.palette[3]||o.palette[2]];
      const k=pos<.52?0:1;
      const t=clamp(k===0?(pos-.24)/.28:(pos-.70)/.18);
      c.paletteRGB=[0,1,2].map(channel=>stops[k][channel]*(1-t)+stops[k+1][channel]*t);
      c.paletteSource=o.palette;
     }
     rgb=c.paletteRGB;
    }
    output[3*i]=value*rgb[0]*(.9+.2*heat+c.error*.1)+value*rgb[1]*.033*heat;
    output[3*i+1]=value*rgb[1];
    output[3*i+2]=value*rgb[2]*(1.09-.18*heat-c.error*.11-age*.085);
   }
   load=follow(load,sum/cells.length,dt,.22,.51);
   const n=Math.ceil(dt*360),step=dt/n;
   const force=calm?0:min(.045,.022*vibration)*f.pulse;
   for(let j=0;j<n;j++){
    // Moving-coil movements, independent return springs and mechanical stops.
    if(o.instrument)for(let k=0;k<2;k++){
     const aim=f.vu[k];
     const w=calm?10:aim>needles[k]?20:14;
     velocity[k]+=step*(w*w*(aim-needles[k])-w*(calm?2:1.52)*velocity[k]);
     needles[k]=clamp(needles[k]+velocity[k]*step);
     if(needles[k]===0||needles[k]===1)velocity[k]=0;
    }
    for(const s of springs){
     const w=s[0]*2*PI;
     s[3]+=step*(w*w*(force-s[2])-2*s[1]*w*s[3]);s[2]+=step*s[3];
    }
   }
  }};
 };
})();
