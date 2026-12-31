// @putsputs-native-host-v1
const {width:w,height:h,drawingContext:c}=p;
const now=a.analysisTime??a.time;
const fieldWidth=w*(a.presetParams?.fieldWidth??.94);
const left=(w-fieldWidth)/2;

// A string with fixed ends. Each stroke reads the same performance slightly
// later, including the returning (inverted) pressure waves.
if(a.presetParams?.model===2){
  const params=a.presetParams;
  const count=22;
  const delay=(params.graphiteDelay??5)*.001;
  const spread=Math.min(1.45,delay*200);
  const reflection=(params.graphiteReflection??24)*.01;
  const seed=a.seed??1337;
  if(!s.graphite||s.graphite.seed!==seed||now<s.graphite.time||now-s.graphite.time>1){
    s.graphite={seed,time:-Infinity,bands:new Float32Array(20),samples:[],pulses:[],
      phase:(seed%101)*.017,center:.5,base:0,threshold:0,peak:0,lastHit:-Infinity};
  }
  const g=s.graphite;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const mix=(x,y,f)=>x+(y-x)*f;
  const follow=(x,y,dt,rise,fall)=>mix(x,y,-Math.expm1(-dt/(y>x?rise:fall)));
  const {samples,pulses,bands}=g;
  // Compare attacks against the recent low-frequency floor. Use the shared
  // flux only as corroboration, so a hi-hat cannot launch a bass wave.
  if(!a.pausedRedraw&&now>g.time){
    const dt=Math.min(.1,a.analysisDt??a.dt??1/60);
    const fft=a.spectrum,bin=a.binHz||23.4375,scale=fft instanceof Uint8Array?1/255:1;
    let bass=0,mid=0,treble=0,weight=0,centroid=0;
    for(let i=0;i<bands.length;i++){
      const lo=Math.max(1,Math.ceil(32*2**(.45*i)/bin));
      const hi=Math.min(fft?.length??0,Math.max(lo+1,Math.ceil(32*2**(.45*(i+1))/bin)));
      let power=0;
      for(let j=lo;j<hi;j++)power+=fft[j]*fft[j];
      const level=Math.sqrt(power/Math.max(1,hi-lo))*scale;
      const v=bands[i]=follow(bands[i],level,dt,i<6 ? .022 : .036,i<15 ? .12 : .062);
      if(i<6)bass=Math.max(bass,v);
      else if(i<15){
        mid=Math.max(mid,v);
        centroid+=(i-6)*v*v;
        weight+=v*v;
      }else treble=Math.max(treble,v);
    }
    if(weight>.0001)g.center=follow(g.center,centroid/(8*weight),dt,.11,.11);
    const rhythm=a.rhythm;
    const rise=Math.max(0,bass-g.base);
    const attack=rise*(1+.36*(rhythm?.onset??0));
    if(g.rising&&g.peak>attack&&g.peak>Math.max(.026,g.threshold*1.45)&&g.time-g.lastHit>.145){
      const beat=rhythm?.confidence>.5?(rhythm.beatPulse??0):0;
      pulses.push({time:g.time,strength:Math.tanh(g.peak*3.2)*(1+.1*beat)});
      g.lastHit=g.time;
    }
    g.rising=attack>=g.peak;
    g.peak=attack;
    g.threshold=follow(g.threshold,attack,dt,.3,.5);
    g.base=follow(g.base,bass,dt,.105,.14);
    g.phase+=(a.dt??dt)*(3.15+1.65*Math.min(1,rhythm?.energy??bass));
    g.time=now;
    samples.push({time:now,phase:g.phase,center:g.center,bass:Math.tanh(3.2*bass),
      mid:Math.tanh(4*mid),high:Math.tanh(4*treble)});
    // Retain 21 intervals of up to 12 ms, plus a frame for interpolation.
    while(samples.length>2&&samples[1].time<now-.252)samples.shift();
    while(pulses.length&&pulses[0].time<now-1.8)pulses.shift();
  }

  const span=fieldWidth*.695,x0=(w-span)*.5;
  const amplitude=Math.min(h*.164,span*.21)*(a.reducedMotion ? .58 : 1)*(params.traceRelief??1);
  const steps=Math.max(90,Math.min(360,Math.ceil(span/4)));
  // Fixed spatial harmonics shared by every strand. Only phase and
  // pressure vary along the delayed fan. Rebuild when the sample count changes.
  if(g.steps!==steps){
    g.steps=steps;
    g.basis=Array.from({length:steps+1},(_,k)=>{
      const u=k/steps,x=u*Math.PI;
      return {u,edge:smooth(Math.min(u,1-u)*5.6),fringe:.28*Math.abs(Math.cos(x))**3,
        s1:Math.sin(5.1*x),c1:Math.cos(5.1*x),s2:Math.sin(7.4*x),c2:Math.cos(7.4*x),
        s3:Math.sin(8*x),c3:Math.cos(8*x),s4:Math.sin(5*x),c4:Math.cos(5*x),
        s5:Math.sin(3*x),c5:Math.cos(3*x),s6:Math.sin(11*x),c6:Math.cos(11*x)};
    });
  }
  const density=c.getTransform().d||1;
  const pen=Math.max(.68,Math.min(2.5,Math.min(w/1.3,h)/620));
  // Align the resting trace to physical pixels. Half-pixel coverage would
  // otherwise compound into a heavy double line under the delayed strokes.
  const offset=Math.round(pen*density)%2*.5;
  const midY=(Math.round(h*density*.5-offset)+offset)/density;
  c.save();
  c.fillStyle='#e3e3e5';
  c.fillRect(0,0,w,h);
  c.lineWidth=pen;
  c.lineJoin='round';
  // The quiet sections are drawn once. Their opacity never depends on the
  // number of coincident traces, even when delay is set to zero.
  const tips=c.createLinearGradient(left,0,left+fieldWidth,0);
  tips.addColorStop(0,'rgba(37,35,34,0)');
  tips.addColorStop(.035,'#514f50');
  tips.addColorStop(.965,'#514f50');
  tips.addColorStop(1,'rgba(37,35,34,0)');
  c.strokeStyle=tips;
  c.beginPath();
  c.moveTo(left,midY);c.lineTo(x0,midY);
  c.moveTo(x0+span,midY);c.lineTo(w-left,midY);
  c.stroke();

  let index=samples.length-1;
  const atRest=index<0||(!pulses.length&&samples.every(v=>v.bass+v.mid+v.high<.001));
  const strands=atRest||!delay?1:count;
  c.strokeStyle='#242120';
  for(let line=0;line<strands;line++){
    const t=now-line*delay;
    while(index>0&&samples[index].time>t)index--;
    const from=samples[index],to=samples[index+1]??from;
    const f=from===to?0:Math.max(0,(t-from.time)/(to.time-from.time));
    const phase=atRest?0:mix(from.phase,to.phase,f);
    const b=atRest?0:mix(from.bass,to.bass,f);
    const m=atRest?0:mix(from.mid,to.mid,f);
    const high=atRest?0:mix(from.high,to.high,f);
    const center=atRest ? .5 : .30+.44*mix(from.center,to.center,f);
    const waves=[];
    let activity=b+m+high;
    for(const pulse of pulses){
      const age=t-pulse.time;
      if(age<0||age>1.54)continue;
      const pos=.16+age*1.36;
      const power=pulse.strength*smooth(age/.06);
      if(pos<1.35)waves.push({pos,power});
      if(pos>.66&&reflection)waves.push({pos:2-pos,power:-power*reflection});
      activity+=power*(1-smooth((pos-1)/.25)+reflection*(1-smooth((pos-1.93)/.25)));
    }
    // A travelling twist opens the two halves of the bundle independently.
    // Its opposing faces coincide when delay is zero, even on sustained tones.
    const depth=line/(count-1);
    const tension=(.42*b+.32*m)*(1-2*depth)*spread;
    // Let coincident echoes fade into the lead line without a flash at rest.
    if(line&&activity<.001)continue;
    c.globalAlpha=line===0 ? .84 : (.14+.56*(1-depth)**1.65)*smooth(activity*20);
    const s1=Math.sin(phase*1.42),c1=Math.cos(phase*1.42);
    const s2=Math.sin(phase*.78),c2=Math.cos(phase*.78);
    const s3=Math.sin(phase*2.4),c3=Math.cos(phase*2.4);
    const s4=Math.sin(phase*.72),c4=Math.cos(phase*.72);
    const s5=Math.sin(phase*.46),c5=Math.cos(phase*.46);
    const s6=Math.sin(phase*3.5),c6=Math.cos(phase*3.5);
    c.beginPath();
    for(let k=0;k<=steps;k++){
      const q=g.basis[k],u=q.u;
      // sin(x + phase) from the cached spatial basis and this strand's phase.
      const body=b*(.40*(q.s1*c1-q.c1*s1)+.27*(q.s2*c2+q.c2*s2));
      const d=(u-center)*4.4;
      const fold=m*(.67*Math.exp(-d*d)*(q.s3*c3+q.c3*s3)+.28*(q.c4*c4+q.s4*s4));
      const twist=tension*(.37+.76*u)*Math.sin(6.2*u*Math.PI+.84*(q.s5*c5-q.c5*s5)+phase*.57);
      const fringe=high*q.fringe*(q.s6*c6+q.c6*s6);
      let pressure=0;
      for(let i=0;i<waves.length;i++){
        const z=(u-waves[i].pos)*8;
        if(Math.abs(z)<3)pressure+=waves[i].power*Math.exp(-z*z)*Math.cos(z*1.9);
      }
      const y=midY+amplitude*q.edge*Math.tanh(body+fold+twist+fringe+1.34*pressure);
      if(k)c.lineTo(x0+u*span,y);else c.moveTo(x0,y);
    }
    c.stroke();
  }
  c.restore();
  return;
}
if(s.graphite)delete s.graphite;

// Stack successive frequency profiles, masking older traces behind each crest.
const ribbons=a.presetParams?.model===1;
const rowCount=46;
const pointCount=97;
const sampleInterval=1/12;
const black='#0d0d0d';

const top=h*.13;
const bottom=h*.95;
const spacing=(bottom-top)/(rowCount-1);
const relief=Math.min(h*.125,fieldWidth*.19)*(a.presetParams?.traceRelief??1);

function makeTrace(id,spectrum,binHz){
  const trace=new Float32Array(pointCount);
  const peaks=[
    [.37+.037*Math.sin(id*.39),.035,.51+.20*Math.sin(id*.69)],
    [.47+.050*Math.sin(id*.27),.049,.61+.28*Math.cos(id*.53)],
    [.61+.038*Math.cos(id*.41),.058,.29+.15*Math.sin(id*.83)]
  ];
  const scale=spectrum instanceof Uint8Array?1/255:1;
  const levels=new Float32Array(pointCount);
  for(let i=0;i<pointCount;i++){
    const x=i/(pointCount-1);
    const frequency=55*220**Math.min(1,Math.max(0,(x-.25)*2));
    const bin=Math.max(1,frequency/binHz);
    const index=Math.floor(bin);
    const low=spectrum?.[index]||0;
    const high=spectrum?.[index+1]??low;
    levels[i]=(low+(high-low)*(bin-index))*scale;
  }
  for(let i=0;i<pointCount;i++){
    const x=i/(pointCount-1);
    const envelope=Math.max(0,1-Math.abs(x-.5)/.32)**.85;
    let ridge=0;
    for(const [center,width,height] of peaks){
      ridge+=height*Math.exp(-(Math.abs((x-center)/width)**(a.presetParams?.wowRidgeProfile??1.65)));
    }
    const nearLeft=levels[Math.max(0,i-1)];
    const nearRight=levels[Math.min(pointCount-1,i+1)];
    const level=(nearLeft+2*levels[i]+nearRight)/4;
    trace[i]=envelope*(ridge*(.39+.26*level)+.60*level**1.6);
  }
  return {trace,ink:.5+.5*Math.sin(id*.039)};
}

const position=now/sampleInterval;
const slot=Math.floor(position);
const phase=position-slot;
const blend=phase*phase*(3-2*phase);
if(!s.rows||slot<s.slot){
  s.rows=Array.from({length:rowCount+1},(_,i)=>makeTrace(slot-rowCount+i,undefined,1));
  s.slot=slot;
}
if(slot>s.slot){
  const elapsed=Math.min(rowCount+1,slot-s.slot);
  s.rows.splice(0,elapsed);
  for(let id=slot-elapsed+1;id<=slot;id++){
    s.rows.push(makeTrace(id,a.spectrum,a.binHz||23.44));
  }
  s.slot=slot;
}

c.save();
c.fillStyle=black;
c.fillRect(0,0,w,h);
c.translate(left,top+spacing);
c.strokeStyle='#fff';
c.lineWidth=Math.max(1.2,Math.min(2.6,spacing*.20));
c.lineJoin='round';
c.lineCap='round';
for(let i=1;i<rowCount;i++,c.translate(0,spacing)){
  // The baseline stays fixed while the next profile takes over.
  const previous=s.rows[i];
  const next=s.rows[i+1];
  const line=new Path2D();
  line.moveTo(0,0);
  for(let point=1;point<pointCount;point++){
    const elevation=previous.trace[point]+(next.trace[point]-previous.trace[point])*blend;
    line.lineTo(point*fieldWidth/(pointCount-1),-elevation*relief);
  }
  const mask=new Path2D(line);
  mask.lineTo(fieldWidth,2);
  mask.lineTo(0,2);
  mask.closePath();

  const fade=Math.min(1,i/9);
  const age=rowCount-1-i;
  const brightness=.64+.36*Math.exp(-age/(a.presetParams?.wowGlintDecay??5));
  const ink=previous.ink+(next.ink-previous.ink)*blend;
  if(ribbons){
    const hue=192+age*2.6;
    const paint=c.createLinearGradient(0,-relief,0,4);
    paint.addColorStop(0,`hsla(${hue},85%,64%,${.54+.24*ink})`);
    paint.addColorStop(1,'hsla('+hue+',75%,44%,.025)');
    c.fillStyle=paint;c.globalAlpha=fade*(.47+.44*brightness);c.fill(mask);
    c.strokeStyle='hsl('+hue+',78%,73%)';
    c.globalAlpha=fade*brightness*.68;c.stroke(line);
  }else{
    c.globalAlpha=fade;c.fill(mask);
    c.globalAlpha=fade*brightness*(.93+.07*ink);c.stroke(line);
  }
}
c.restore();

const edgeShade=c.createLinearGradient(0,0,w,0);
edgeShade.addColorStop(0,'rgba(13,13,13,.86)');
edgeShade.addColorStop(.12,'rgba(13,13,13,0)');
edgeShade.addColorStop(.88,'rgba(13,13,13,0)');
edgeShade.addColorStop(1,'rgba(13,13,13,.86)');
c.save();
c.fillStyle=edgeShade;
c.fillRect(0,0,w,h);
c.restore();
