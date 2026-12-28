// Fixed artwork in 1200 x 540 plate coordinates. Drivers receive the same
// smoothed signals for an entire scan. Geometry never depends on the music.
(()=>{
 const V=window.PutsVFD={}, {sin,cos,exp,min,max,abs,PI,round,floor}=Math;
 const clamp=V.clamp=x=>min(1,max(0,x));
 const follow=(a,b,dt,rise,fall=rise)=>{
  if(dt<=0)return a;
  const response=b>a?rise:fall;
  return response<=0?b:a+(b-a)*-Math.expm1(-dt/response);
 };
 function random(seed){
  let n=seed|0;
  return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
 }
 // Numeric slots also identify saved looks and gallery images. Keep old
 // slots addressable without offering duplicate instruments in the tour.
 V.modelSlots='observatory pixel-matrix stereo deck cathedral reactor horizon iso orbital aquarium magnetic tunnel terrain fine prototype tower studio nocturne bank canopy fan duplex silver mirror five receiver amber tuner surround prism wide crimson azure scope trilogy'.split(' ');
 // The etched LED board has its own optics. Keep it out of the fluorescent camera tour.
 V.ledModels=['fenolite','fenolite-macro','fenolite-cobre','fenolite-estereo'];
 V.variantSlots=V.modelSlots.concat(V.ledModels);
 V.canonicalModel=id=>id==='canopy'||id==='mirror'?'prism':id;
 V.models=V.modelSlots.filter(id=>V.canonicalModel(id)===id);
 const captionWidths=V.captionWidths=Object.freeze({
  observatory:17,'pixel-matrix':17,receiver:9,tuner:12,surround:16,prism:15,wide:10,crimson:9,trilogy:6
 });
 const allReadouts=Object.freeze([0,1,2,3]),clockDate=Object.freeze([0,1,3]),clock=Object.freeze([0,1]),noReadout=Object.freeze([0]);
 const readoutModes=Object.fromEntries([
  [['stereo','deck','cathedral','reactor','iso','orbital','aquarium','magnetic','tunnel','terrain'],allReadouts],
  [['observatory','pixel-matrix','horizon','fine','prototype'],clockDate],
  [['receiver','amber','tuner','wide','trilogy'],clock]
 ].flatMap(([models,modes])=>models.map(id=>[id,modes])));
 V.readoutModes=id=>id?readoutModes[id]??noReadout:allReadouts;
 // Mechanical parts share the glass origin (+Y down) and stay fixed when cropped.
 const button=(label,x,y,w,h,icon=null)=>({label,x,y,w,h,icon});
 const knob=(label,x,y,d,angle,ticks,ends)=>({label,x,y,w:d,h:d,angle,ticks,ends});
 // One uniform slot per machined row, including vertical banks (negative pitch).
 // Keep individual keys for typography, hit exclusion, inspection and measurements.
 V.panelSlots=8;
 const bank=(labels,x,y,w,h,pitch,onCap=true)=>labels.map((label,i)=>({
  ...button(label,x+i*max(0,pitch),y-i*min(0,pitch),w,h),onCap,pitch,
  count:i===0?labels.length:0
 }));
 const roundKey=(label,x,y,d)=>button(label,x,y,d,d,-3);
 V.panels={
  'pixel-matrix':{pilot:[-771,-68],parts:[
   roundKey('POWER',-771,14,83),
   ...bank(['SPECTRUM','BAR','DOT','PEAK'],-496,287,148,45,154),
   ...bank(['SLOW','FAST','HOLD','RESET'],195,287,102,45,108),
   ...bank(['FLAT','ROCK','JAZZ','VOCAL','LIVE','USER'],-508,386,124,62,130),
   ...bank(['LEVEL −','LEVEL +'],334,386,153,62,159),
   ...bank(['RANGE','DISPLAY'],746,-45,128,49,-69)
  ]},
  prism:{pilot:[863,-133],parts:[
   ...bank(['EQ','POP','ROCK','CLASSIC'],-676,-74,108,39,-48),
   ...bank(['DSP','LIVE','HALL','STAGE'],676,-74,108,39,-48),
   knob('EQ LEVEL',863,9,158,.47,17,'−+'),
   ...bank(['BAND ◀','BAND ▶'],-479,359,112,55,118),
   ...bank(['1','2','3','4','5','6'],-206,359,76,47,82),
   ...bank(['MEMORY','RECALL','BYPASS'],368,359,103,47,109),
   roundKey('POWER',-842,9,68)
  ]},
  deck:{parts:[
   button('EJECT',-633,342,106,62,5),
   button('REW',-284,342,134,106,0),button('STOP',-132,342,162,106,3),
   button('PLAY',36,342,162,106,1),button('FF',188,342,134,106,4),
   button('PAUSE',356,342,102,73,2),
   ...bank(['COUNTER','MEMORY','NR OFF','B','C','REC MUTE'],-321,488,122,42,129),
   knob('REC LEVEL',743,8,214,.27,21,['0','10'])
  ]},
  tuner:{parts:[
   button('BAND',-532,255,101,45),button('MEMORY',-390,255,101,45),
   ...[1,2,3,4].map(n=>({...button(String(n),(n-2.5)*70,255,66,30),onCap:true})),
   button('TUNE −',344,255,104,54),button('TUNE +',454,255,104,54)
  ]},
  receiver:{pilot:[-766,-76],parts:[
   roundKey('STANDBY',-766,8,92),
   ...bank(['PHONO','CD','TUNER','AUX','TAPE 1','TAPE 2'],-506,242,163,68,170),
   ...bank(['SPEAKERS A','SPEAKERS B'],-757,242,128,52,-73),
   knob('BASS',-475,385,87,0,11,'−+'),knob('TREBLE',-310,385,87,.46,11,'−+'),
   knob('BALANCE',-145,385,87,0,11,'LR'),
   ...bank(['DIRECT','LOUDNESS','MUTE'],149,379,116,44,123),
   knob('VOLUME',880,39,258,-.95,41,'−+')
  ]},
  azure:{parts:[
   button('EQ',-487,365,83,43),button('BYPASS',-381,365,83,43),
   button('RANGE',174,365,85,43),button('PEAK HOLD',302,365,110,43),
   button('RESET',494,365,49,31)
  ]},
  prototype:{parts:[
   button('MODE',731,-143,106,48),button('RANGE',731,-50,106,48),
   button('PEAK HOLD',731,92,106,42),button('RESET',731,183,48,32)
  ]},
  stereo:{parts:[
   button('RANGE',721,-100,90,39),button('PEAK HOLD',721,-3,90,39),
   button('RESET',721,116,46,30)
  ]}
 };
 for(const panel of Object.values(V.panels)){
  panel.groups=panel.parts.filter(k=>k.count!==0);
  if(panel.groups.length>V.panelSlots)throw Error('VFD panel exceeds shader capacity');
 }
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
    limit:.92+.16*rnd(),attack:.012+rnd()*.008,decay:.029+.017*rnd(),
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
    }),color,f=>{const k=value(f);return +(glyphs[k]||alpha[k]||'').includes('abcdefghijklmn'[i]);},{digital:true});
   }
  }
  return {cells,segment,path,poly,box,arc,label,character};
 };
 // 0 dB is relative to the normalized input amplitude of 0.35.
 // The moving coil uses RMS. The peak scales use the sample peak when supplied.
 V.referenceLevel=.35;
 V.vuMarks=Object.freeze([-20,-10,-7,-5,-3,-1,0,1,3]);
 V.barMarks=Object.freeze([-60,-40,-30,-20,-12,-6,0,3,6]);
 const toDb=V.toDb=level=>level>0?20*Math.log10(level/V.referenceLevel):-Infinity;
 function deflection(db,marks){
  for(let i=1;i<marks.length;i++)if(db<=marks[i]){
   const t=clamp((db-marks[i-1])/(marks[i]-marks[i-1]));
   return (i-1+t)/(marks.length-1);
  }
  return 1;
 }
 // Enter and leave the nominal shot (0..1) at speed. Longer takes and
 // accelerated playback round the turn beyond the cut instead of parking.
 V.cameraTravel=progress=>.5+Math.SQRT1_2*sin((progress-.5)*PI/2);
 // Both racks use a 220-unit round window. The dial, camera and coil share
 // a pivot 132 units below centre and the same normalized RMS travel.
 V.vuSweep=1.2;
 V.vuScale=(g,x,y,ink)=>{
  const pivot=y+132,hot='coral';
  const angle=v=>(v-.5)*V.vuSweep-PI/2;
  function tick(v,r,len,w,color){
   const a=angle(v);
   g.arc(x,pivot,r,a-w/(2*r),a+w/(2*r),len,color,.65);
  }
  function numeral(text,v,r,size,color){
   const a=angle(v),cx=x+r*cos(a),cy=pivot+r*sin(a);
   const half=size*(.66+.29*text.length);
   g.segment([cx-half,cy-half,2*half,2*half],c=>{
    c.save();c.translate(cx,cy);c.rotate(a+PI/2);
    c.font='bold '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,0,0);c.restore();
   },color,.63);
  }
  const zero=deflection(0,V.vuMarks);
  g.arc(x,pivot,246,angle(0)-.012,angle(zero)-.04,6,ink,.62);
  g.arc(x,pivot,246,angle(zero)-.012,angle(1)+.012,7,hot,.75);
  V.vuMarks.forEach((db,i)=>{
   const v=i/(V.vuMarks.length-1),color=db>=0?hot:ink;
   tick(v,254,14,6,color);
   if(db!==-7&&db!==1)numeral(String(abs(db)),v,278,27,color);
  });
  const two=deflection(-2,V.vuMarks);
  tick(two,254,14,5,ink);numeral('2',two,278,25,ink);
  g.arc(x,pivot,234,angle(0),angle(zero),3.5,ink,.56);
  for(const percent of [10,20,40,60,80,100]){
   const v=deflection(20*Math.log10(percent/100),V.vuMarks);
   tick(v,229,10,3.8,ink);
   if(percent>10)numeral(percent===100?'100%':String(percent),v,214,15,ink);
  }
  g.label('−',x-166,y-58,33,ink,.6);
  g.label('+',x+166,y-58,33,hot,.6);
  g.label('VU',x,y-34,34,ink,.56);
 };
 // Signed travel during a short exposure, in radians. Gate the effect on
 // coil speed (full-scale traversals per second), independent of frame rate.
 V.needleSweep=speed=>{
  const t=clamp((abs(speed)-2)/4);
  return Math.sign(speed)*min(.058,abs(speed)*V.vuSweep*.006)*t*t*(3-2*t);
 };
 V.dbThresholds=(marks,count)=>{
  const indexes=marks.map((_,i)=>round(i*(count-1)/(marks.length-1)));
  const thresholds=Array.from({length:count},(_,j)=>{
   const i=indexes.findIndex(index=>index>=j);
   if(indexes[i]===j)return marks[i];
   return marks[i-1]+(marks[i]-marks[i-1])*(j-indexes[i-1])/(indexes[i]-indexes[i-1]);
  });
  return {indexes,thresholds};
 };
 const panelCenters={
  bank:[50,100,160,315,630,1000,2000,4000,8000,16000],
  five:[100,400,1000,4000,12000],
  receiver:[63,160,400,1000,2500,6300,16000],
  amber:[63,333,1000,3300,10000],
  azure:[40,63,100,160,250,400,630,1000,1600,2500,4000,6300,10000,16000],
  prism:[60,90,120,175,250,350,500,710,850,1000,1400,2000,2800,4000,5700,8000,10000,12500,16000],
  trilogy:[63,80,100,160,200,315,400,630,800,1000,1600,2000,2500,4000,5000,6300,8000,12500,16000]
 };
 panelCenters.iso=panelCenters.azure;
 panelCenters.cathedral=panelCenters.azure.flatMap((hz,i,a)=>i===a.length-1?[hz]:[hz,Math.sqrt(hz*a[i+1])]);
 V.panelCenters=Object.freeze(panelCenters);
 const regionRanges=[[36,250],[250,4000],[4000,36*460]];
 const regionWeights=regionRanges.map(([lo,hi])=>Array.from({length:32},(_,i)=>{
  const start=36*460**(i/32),end=36*460**((i+1)/32);
  const overlap=Math.min(hi,end)/Math.max(lo,start);
  return max(0,Math.log(overlap))/Math.log(hi/lo);
 }));
 const panelEdges=Object.fromEntries(Object.entries(panelCenters).map(([name,centres])=>{
  Object.freeze(centres);
  return [name,centres.slice(1).map((hz,i)=>Math.sqrt(centres[i]*hz))];
 }));
 V.frequencyLabel=(hz,unit=false)=>{
  const number=hz<1000?hz:hz/1000;
  return unit?number+(hz<1000?' Hz':' kHz'):number+(hz<1000?'':'k');
 };
 const spectrumFloor=.00009;
 const spectrumRange=Math.log1p(V.referenceLevel*1600);
 const spectrumLevel=(magnitude,gain)=>Math.log1p(magnitude*gain*1600)/spectrumRange;
 const legacyMagnitude=value=>value>0?10**((85*value-100)/20):0;
 function panelMagnitudes(out,edges,fft,hz,detail,a){
  out.fill(0);
  if(fft?.length&&hz>0){
   let band=0;
   for(let i=1;i<fft.length;i++){
    const frequency=i*hz,v=max(0,(detail?fft[i]:legacyMagnitude(fft[i]))-spectrumFloor);
    while(band<edges.length&&frequency>=edges[band])band++;
    out[band]+=v*v;
   }
   for(let i=0;i<out.length;i++){
    out[i]=Math.sqrt(out[i]);
   }
  }else for(let i=0;i<out.length;i++){
   const centre=i===0?edges[0]:i===edges.length?edges[i-1]:Math.sqrt(edges[i-1]*edges[i]);
   out[i]=(centre<250?a.bass:centre<4000?a.mid:a.treble)||0;
  }
  return out;
 }
 V.signals=()=>{
  const array=()=>new Float32Array(34),bands=array(),peak=array(),hold=array(),last=array();
  const history=Array.from({length:16},array);
  const panel=Object.fromEntries(Object.entries(panelCenters).map(([name,centres])=>{
   const levels=()=>new Float32Array(centres.length);
   return [name,{bands:levels(),peaks:levels(),holds:levels(),
    magnitudes:new Float64Array(centres.length),history:name==='trilogy'||name==='prism'?Array.from({length:name==='prism'?10:3},levels):null}];
  }));
  const peakInput=new Float64Array(2),peakHoldLevel=new Float64Array(2),peakTime=new Float64Array(2);
  let sample=0,quiet=0,recentPeak=0,levelFloor=0,transportSource;
  const peakDb=new Float64Array(2).fill(-Infinity),holdDb=new Float64Array(2).fill(-Infinity);
  const channelLevel=new Float64Array(2),channelPeak=new Float64Array(2);
  let leftPower=0,rightPower=0,crossPower=0;
  const updateHold=(peak,current,hold,i,fall,dt,duration)=>{
   if(current>=peak[i]){peak[i]=current;hold[i]=duration;}
   else if((hold[i]-=dt)<0)peak[i]=max(current,peak[i]-fall*dt);
  };
  const f={vu:new Float32Array(2),bar:new Float32Array(2),barPeak:new Float32Array(2),matrix:new Float32Array(78),panel,peakDb,holdDb,channelLevel,channelPeak,frames:0,interval:0,info:0,digits:'00:00',caption:'',date:'',bands,peak,history,time:0,phase:0,transport:0,bass:0,mid:0,high:0,pulse:0,energy:0,activity:0,correlation:0,
   setModel(id){
    if(f.model===id)return;
    f.model=id;
    f.setting=undefined;
    const entry=panel[id];
    if(entry){
     entry.bands.fill(0);entry.peaks.fill(0);entry.holds.fill(0);
     entry.history?.forEach(row=>row.fill(0));
    }
   },
   update(a,dt,gain,calm){
    const mode=a.presetParams?.tubeInfo??0;
    const readouts=V.readoutModes(f.model);
    if(mode!==f.setting){
     f.setting=mode;f.info=readouts.includes(mode)?mode:0;
    }
    if(a.mouse?.clicked&&a.mouse.inside)f.info=readouts[(readouts.indexOf(f.info)+1)%readouts.length];
    f.bars=a.presetParams?.tubeBars??0;
    const stereo=a.stereo?.available?a.stereo:null;
    f.stereo=!!(stereo?.left&&stereo?.right);
    const player=window.avsPlayer;
    const modeName=a.audioMode??a.mode;
    const local=modeName==='live'&&player&&!!(player.sequenceTrack||player.isPlaying||player.isPaused);
    const preview=modeName==='preview'&&player&&Number.isFinite(player.playbackTime);
    f.transportState=local||preview?(player.isPaused?'paused':'playing'):'idle';
    const monoSource=modeName==='remote'||modeName==='preview'||modeName==='demo';
    if(dt>0)f.frames++;
    f.interval+=dt;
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
    const width=captionWidths[f.model]??17;
    const run=title+'    ',offset=calm||title.length<=width?0:floor((f.time-(f.start||0))*.95)%run.length;
    f.caption=offset?(run+title).slice(offset):title;
    if(a.hideReadout)f.digits=f.caption='';
    const detail=!!a.detailMagnitude?.length;
    const fft=detail?a.detailMagnitude:a.spectrum,hz=detail?a.detailBinHz:a.binHz;
    function band(i,n){
     let m=0;
     if(fft&&hz){
      const low=max(1,Math.round(36*460**(i/n)/hz)),high=max(low+1,Math.round(36*460**((i+1)/n)/hz));
      for(let j=low;j<min(high,fft.length);j++)m=max(m,fft[j]);
      return clamp(spectrumLevel(max(0,(detail?m:legacyMagnitude(m))-spectrumFloor),gain));
     }else m=(i/n<.31?a.bass:i/n<.72?a.mid:a.treble)||0;
     return clamp(m*gain);
    }
    const release=a.presetParams?.tubeRelease??1;
    const attackTime=a.presetParams?.tubeAttackTime??.037;
    const fallRate=a.presetParams?.tubePeakFall??.44;
    const holdDuration=a.presetParams?.tubePeakHold??.48;
    f.peakHold=holdDuration>0;
    for(const [name,edges] of Object.entries(panelEdges)){
     if(f.model&&f.model!==name)continue;
     const entry=panel[name],magnitudes=panelMagnitudes(entry.magnitudes,edges,fft,hz,detail,a);
     for(let i=0;i<magnitudes.length;i++){
      const level=fft?.length&&hz>0?spectrumLevel(magnitudes[i],gain):magnitudes[i]*gain;
      entry.bands[i]=follow(entry.bands[i],clamp(level),dt,calm?.19:attackTime,calm?.42:.19*release);
      updateHold(entry.peaks,entry.bands[i],entry.holds,i,fallRate,dt,holdDuration);
     }
    }
    let flux=0,mean=0;
    for(let i=0;i<32;i++){
     const m=band(i,32);mean+=m/32;flux+=max(0,m-last[i])/32;last[i]=m;
     bands[i]=follow(bands[i],m,dt,calm?.19:attackTime,calm?.42:.19*release);
    }
    if(f.useMatrix)for(let i=0;i<78;i++){
     f.matrix[i]=follow(f.matrix[i],band(i,78),dt,calm?.19:.028,calm?.42:.15*release);
    }
    for(let k=0;k<2;k++){
     const channel=stereo?.[k?'right':'left'];
     const wave=channel?.waveform??(!stereo?a.waveform:null);
     let samplePeak=0,power=0;
     if(wave?.length){
      for(let i=0;i<wave.length;i++){
       samplePeak=max(samplePeak,abs(wave[i]));
       power+=wave[i]*wave[i];
      }
     }
     const waveRms=wave?.length?Math.sqrt(power/wave.length):0;
     const rms=max(0,(stereo?channel?.rms??waveRms:a.level??waveRms))*gain;
     channelLevel[k]=rms;
     f.vu[k]=deflection(toDb(rms),V.vuMarks);
     const v=clamp(Math.log1p(rms*83)/Math.log1p(83));
     bands[32+k]=follow(bands[32+k],v,dt,calm?.2:.023,.29*release);
     // The stereo packet's RMS already includes upstream sensitivity.
     // Its time-domain samples retain the original crest factor.
     const crestPeak=stereo&&waveRms>0&&channel?.rms>0?samplePeak/waveRms*rms:samplePeak*gain;
     channelPeak[k]=channel?.peak!=null?channel.peak*gain:crestPeak;
     const target=max(rms,channelPeak[k]);
     const level=follow(peakInput[k],target,dt,0,.29*release);
     peakInput[k]=abs(level-target)<1e-10?target:level;
     updateHold(peakHoldLevel,peakInput[k],peakTime,k,.19,dt,holdDuration);
     peakDb[k]=toDb(peakInput[k]);
     holdDb[k]=toDb(peakHoldLevel[k]);
     f.bar[k]=deflection(peakDb[k],V.barMarks);
     f.barPeak[k]=deflection(holdDb[k],V.barMarks);
    }
    const [left,right]=channelLevel,total=left+right;
    f.hasSignal=total>.0001||mean>.005;
    f.channelMode=f.stereo?'STEREO':f.hasSignal||monoSource?'MONO':'';
    f.balance=total>.0001?(right-left)/total:0;
    f.scopeMode=modeName==='silence'?'':stereo?.left?.waveform?.length&&stereo?.right?.waveform?.length?'xy':
     a.waveform?.length?'time':'';
    // Average the powers over the same interval. A quiet tail should not
    // reverse the indication from a loud transient in the preceding block.
    f.phaseValid=!!(modeName!=='silence'&&f.stereo&&min(left,right)>.0001&&Number.isFinite(stereo.correlation));
    if(f.phaseValid){
     const rho=max(-1,min(1,stereo.correlation));
     leftPower=follow(leftPower,left*left,dt,.16);
     rightPower=follow(rightPower,right*right,dt,.16);
     crossPower=follow(crossPower,left*right*rho,dt,.16);
     const reference=Math.sqrt(leftPower*rightPower);
     f.correlation=reference?max(-1,min(1,crossPower/reference)):rho;
    }else leftPower=rightPower=crossPower=f.correlation=0;
    for(let i=0;i<34;i++)updateHold(peak,bands[i],hold,i,fallRate,dt,holdDuration);
    const spectralRegion=weights=>weights.reduce((sum,weight,i)=>sum+weight*bands[i],0);
    f.bass=spectralRegion(regionWeights[0]);f.mid=spectralRegion(regionWeights[1]);f.high=spectralRegion(regionWeights[2]);
    f.energy=follow(f.energy,mean,dt,.16,.6);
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
    const elapsed=player?.playbackTime;
    const simulated=modeName==='demo'||!modeName;
    const nextTransport=simulated?'simulated':local||preview?'player':'none';
    if(transportSource!==nextTransport)f.transport=0;
    transportSource=nextTransport;
    f.transportVisual=simulated||f.transportState!=='idle';
    if(nextTransport==='player'&&Number.isFinite(elapsed))f.transport=max(0,elapsed);
    else if(simulated)f.transport+=dt*f.activity;
    f.time+=dt;f.phase+=(a.dt??dt)*(calm?.09:.055+.25*f.activity+f.energy*1.9+f.pulse*.025);
    sample+=dt;
    while(sample>=.105){
     sample-=.105;
     history.unshift(history.pop());history[0].set(bands);
     for(const name of ['trilogy','prism']){
      if(f.model&&f.model!==name)continue;
      const entry=panel[name];
      entry.history.unshift(entry.history.pop());entry.history[0].set(entry.bands);
     }
    }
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
  return {output,springs,needles,velocity,get temperature(){return temperature;},update(f,dt,o){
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
    // Registers switch their selected electrodes together. Long afterglow
    // belongs to moving traces and meters, where it leaves the values legible.
    const attack=c.digital?.004:calm?.16:c.attack;
    const decay=c.digital?.002:calm?.26:c.decay;
    c.level=follow(c.level,target,dt,attack,decay*persistence);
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

// The compact Analog rack and the full-sized instruments share the same
// etched metal and print model. All distances are in artwork units.
window.PutsVFD.opticalGLSL=`
 // Reconstruct a 4x4 neighbourhood with four bilinear taps. The cubic
 // B-spline has continuous slopes across texel boundaries and no negative
 // lobes. Filter all four channels together, including coverage.
 vec4 lensCubic(sampler2D img,vec2 p,int level){
  vec2 size=vec2(textureSize(img,level));
  vec2 coord=p*size-.5, f=fract(coord),g=1.-f;
  vec2 a=g*g*g/6., b=(4.-6.*f*f+3.*f*f*f)/6.;
  vec2 d=f*f*f/6., c=(4.-6.*g*g+3.*g*g*g)/6.;
  vec2 lo=a+b, hi=c+d;
  vec2 left=(floor(coord)+.5-a/lo)/size;
  vec2 right=(floor(coord)+1.5+d/hi)/size;
  float lod=float(level);
  return mix(mix(textureLod(img,left,lod),textureLod(img,vec2(right.x,left.y),lod),hi.x),
             mix(textureLod(img,vec2(left.x,right.y),lod),textureLod(img,right,lod),hi.x),hi.y);
 }
 // Printed layers have a conventional mip chain. Reconstruct each level
 // on its own texel grid before blending, including non-power-of-two art.
 vec4 lensPrint(sampler2D img,vec2 p,float lod,float coc,float pixel){
  float weight=smoothstep(1.,3.,coc/max(.001,pixel));
  if(weight<=0.)return textureLod(img,p,lod);
  vec2 dim=vec2(textureSize(img,0));
  int top=int(floor(log2(max(dim.x,dim.y))));
  float l=clamp(lod-.36,0.,float(top));
  int i=int(l);
  vec4 soft=mix(lensCubic(img,p,i),lensCubic(img,p,min(i+1,top)),fract(l));
  if(weight>=1.)return soft;
  return mix(textureLod(img,p,lod),soft,weight);
 }
 float depositHash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
 }
 float depositNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(depositHash(i),depositHash(i+vec2(1.,0.)),f.x),
             mix(depositHash(i+vec2(0.,1.)),depositHash(i+1.),f.x),f.y);
 }
 float depositEdge(vec2 p,float spread){
  // Ragged edge, with small voids and a few grains separated from the core.
  float clumps=depositNoise(p*3.8);
  float grains=depositNoise(p*17.2);
  float powder=depositHash(floor(p*39.));
  return spread*clamp(.58+1.35*(clumps-.5)+2.55*(grains-.5)+
    1.06*(powder-.5)+.94*smoothstep(.76,.96,grains),-1.3,2.55);
 }
 float tubeEdge(vec2 p,float kind){
  if(kind<1.5){
   vec2 b=abs(mod(vec2(p.x+.39*p.y,p.x-.39*p.y)+2.5,5.)-2.5);
   return min(b.x,b.y)*.9317;
  }
  if(kind<2.5){
   vec2 period=vec2(6.,9.);
   vec2 b=abs(mod(p+.5*period,period)-.5*period);
   return min(b.x,b.y);
  }
  // Nearest of two staggered rows. Round the three-way junction inside
  // the opening, keeping the web shared by neighbouring apertures.
  vec2 size=vec2(6.,10.39230485);
  vec2 a=mod(p,size)-.5*size,b=mod(p+.5*size,size)-.5*size;
  vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
  float u=3.-h.x,v=3.-dot(h,vec2(.5,.8660254));
  float d=max(.33-abs(u-v),0.);
  float crown=max(.32-h.x,0.)*smoothstep(2.8,3.29,h.y);
  return min(u,v)-.76*d*d-.88*crown*crown;
 }
 vec3 tubeGrid(vec2 p,float kind,float coc,vec2 slope,float gauge){
  float pixel=max(.0001,max(length(dFdx(p)),length(dFdy(p))));
  float wide=(kind>2.5?.211:kind>1.5?.138:.113)*gauge;
  // Unresolved coverage is one minus the open area of the cell. The
  // honeycomb also has a small rounded fillet at each three-way joint.
  vec2 halfPitch=kind>2.5?vec2(3.):kind>1.5?vec2(3.,4.5):vec2(2.32925);
  vec2 opening=1.-wide/halfPitch;
  float average=1.-opening.x*opening.y+(kind>2.5?.005:0.);

  float resolve=1.-smoothstep(1.35,3.9,pixel);
  if(resolve<.001)return vec3(average,0.,average);
  float dist=tubeEdge(p,kind);
  float sigma=sqrt(.30*pixel*pixel+coc*coc+.00024);
  float r=max(wide,sigma),opacity=wide/r;
  float metal=opacity*(1.-smoothstep(r-sigma,r+sigma,dist));
  // A grazing highlight follows the light-facing etched lip. It must
  // disappear as this plane falls out of focus.
  float spec=0.,shadow=metal;
  if(pixel<1.6){
   vec2 lightDir=(vec2(.072,.105)+slope*.16)*sqrt(gauge);
   float back=tubeEdge(p-lightDir,kind);
   float litSide=opacity*(1.-smoothstep(r-sigma,r+sigma,back));
   spec=max(0.,litSide-metal)*(1.-smoothstep(.04,.48,coc));
   float castEdge=tubeEdge(p+lightDir*2.4,kind);
   shadow=.52*(1.-smoothstep(0.,.64+sigma+wide*(1.-1./gauge),castEdge));
  }
  return vec3(mix(average,metal,resolve),spec*resolve,mix(average,shadow,resolve));
 }
 // Analog Rhythm uses the original gauge.
 vec3 tubeGrid(vec2 p,float kind,float coc,vec2 slope){
  return tubeGrid(p,kind,coc,slope,1.);
 }
`;

// Round glass, moving coil and opaque front shield in dial coordinates.
// The scales are printed separately so each renderer keeps its own focus plane.
window.PutsVFD.vuGLSL=`
 uniform vec2 needleSweep;
 uniform int vuMask;
 const int vuStudio=0,vuNocturne=1,vuAnalog=2;
 // Positive distance exposes the dial. Both channels share one shield.
 float vuWindow(vec2 p,int model){
  float x=abs(p.x);
  // Keep the same pivot and printed scale behind every interchangeable mask.
  if(vuMask==1)return 43.-.0021*x*x-p.y;
  if(vuMask==2){
   // Stepped shoulders with three small corner radii.
   float steps=smoothstep(42.,48.,x)+smoothstep(82.,88.,x)+smoothstep(122.,128.,x);
   return 1.+14.*steps-p.y;
  }
  if(vuMask==3){
   // Rounded window set into the circular bezel.
   vec2 d=abs(p-vec2(0.,-82.))-vec2(156.,67.);
   return 35.-length(max(d,0.))-min(0.,max(d.x,d.y));
  }
  if(vuMask==4)return min(41.-p.y,length(vec2(x-108.,p.y-113.))-117.);
  if(model==vuStudio){
   // Broad bridge with swept shoulders returning into the bezel.
   return -2.+46.*smoothstep(0.,172.,x)-15.*smoothstep(172.,230.,x)-p.y;
  }
  if(model==vuNocturne){
   // A low, chamfered cap with clipped outer corners.
   return min(clamp((x-45.)*.64,4.,42.),42.-.9*(x-156.))-p.y;
  }
  // A fan around the pivot with a small fillet where the sides meet the arc.
  float arc=length(p-vec2(0.,132.))-132.;
  float side=dot(vec2(97.-x,42.-p.y),vec2(.6,.8));
  float blend=max(0.,25.-abs(arc-side));
  return min(arc,side)-blend*blend/100.;
 }
 vec3 vuMechanism(vec3 dial,vec2 p,vec2 lift,float a,float sweep,float aa,float focus,int model){
  vec2 arm=p-lift-vec2(0.,132.);
  vec2 across=vec2(cos(a),sin(a));
  float x=dot(arm,across),r=dot(arm,vec2(across.y,-across.x));
  float width=mix(2.05,1.13,smoothstep(120.,295.,r));
  float soft=aa+focus;
  float tip=1.-smoothstep(293.-soft,295.+soft,r);
  float body=1.-smoothstep(width-soft,width+soft,abs(x));
  float shadow=x-3.-.012*r;
  float shade=exp(-.07*shadow*shadow);
  if(sweep!=0.&&r>0.){
   // Integrate the swept strip across the pixel. The tip travels farther
   // than the base. Keep a sharp leading edge over the short exposure.
   float travel=sweep*r;
   float radius=.5*abs(travel);
   float blur=max(soft,radius);
   float broad=max(width,blur);
   float feather=min(width,blur)+.5*soft+.32*radius;
   float trail=1.-smoothstep(broad-feather,broad+feather,abs(x+.5*travel));
   float lead=soft+.19*radius;
   float core=1.-smoothstep(width-lead,width+lead,abs(x));
   body=mix(core,trail*width/broad,.72*smoothstep(0.,3.,radius));
   shadow+=.5*travel;
   shade=exp(-shadow*shadow/(14.+radius*radius))/(1.+.16*radius);
  }
  dial*=1.-.29*shade*tip;
  vec3 enamel=model==vuNocturne?vec3(1.,.19,.037):vec3(.56,.022,.009);
  enamel+=vec3(.14,.047,.018)*exp(-abs(x+.56*width)*2.);
  dial=mix(dial,enamel,body*tip);

  // The cover hides the pivot, the bottom of the arm and its shadow.
  vec2 front=p-1.35*lift;
  float cut=vuWindow(front,model);
  float rim=length(front);
  vec3 bakelite=vec3(.004,.003,.0035)+.004*exp(-abs(cut)*.09);
  bakelite+=vec3(.13,.036,.008)*exp(-abs(cut)*.62);
  dial*=1.-.29*exp(-abs(cut)*.23);
  dial=mix(bakelite,dial,smoothstep(-soft,soft,cut));
  float light=.5+.5*front.y/220.;
  dial*=1.-.45*exp(-abs(rim-203.)*.48)-.44*smoothstep(205.,220.,rim);
  dial+=vec3(.13,.087,.065)*(.4+.6*light)*exp(-abs(rim-201.)/(1.3+aa));
  dial+=vec3(.12,.1,.1)*(.6+.4*cos(.026*front.x))*exp(-abs(rim-217.)/(1.1+aa));
  return dial;
 }
`;
