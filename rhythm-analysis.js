// Causal rhythm analysis: no future audio, network, packages or instrument separation.
(() => {
 const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:0));
 const regionEdges=Array.from({length:25},(_,i)=>25*Math.pow(800,i/24));
 // Most of the 24 regions intersect only one or two input bands. Keep the
 // original summation order, including disabled bands in the denominator.
 function regionMap(groups,previous){
  if(previous?.bounds.length===groups.length*2){
   let i=0;
   while(i<groups.length&&groups[i].low===previous.bounds[i*2]&&
         groups[i].high===previous.bounds[i*2+1])i++;
   if(i===groups.length)return previous;
  }
  // Sliders and pasted presets can edit edges without a layout revision.
  const bounds=groups.flatMap(g=>[g.low,g.high]);
  const regions=[];
  for(let i=0;i<24;i++){
   const lo=regionEdges[i],hi=regionEdges[i+1],indices=[],weights=[];
   let total=0;
   for(let j=0;j<groups.length;j++){
    const w=Math.max(0,Math.min(hi,groups[j].high)-Math.max(lo,groups[j].low));
    total+=w;
    if(w>0){indices.push(j);weights.push(w);}
   }
   regions.push({indices,weights,total});
  }
  return {bounds,regions};
 }
 class RollingRhythm {
  constructor(){this.reset();}
  reset(){
   this.rows=[];this.pendingFlux=0;this.pendingBand=-1;this.previous=null;this.lastTime=null;this.next=0;this.lastEstimate=-Infinity;this.revision=null;
   this.targetBpm=0;this.targetConfidence=0;this.tempoHistory=[];
   this.lastAccent=-Infinity;this.phaseLock=0;
   this.state={beatPhase:0,beatPulse:0,phaseConfidence:0,nextBeatIn:null,bpm:0,confidence:0,tempoTrend:0,direction:'unknown',trendReady:false,energy:0,energyTrend:0,onset:0,activity:0,speed:1,windowSeconds:12,sampleCount:0};
  }
  estimate(time){
   const rows=this.rows.filter(r=>time-r.time<=6.5),n=rows.length;
   this.targetConfidence=0;
   if(n<90||rows.filter(r=>r.flux>.025).length<4)return;
   const values=rows.map(r=>r.flux),mean=values.reduce((a,b)=>a+b,0)/n;
   const correlations=[];
   for(let lag=10;lag<=30;lag++){
    let product=0,left=0,right=0;
    for(let i=lag;i<n;i++){const a=values[i]-mean,b=values[i-lag]-mean;product+=a*b;left+=a*a;right+=b*b;}
    correlations.push({lag,score:product/Math.max(1e-8,Math.sqrt(left*right))});
   }
   const best=Math.max(...correlations.map(v=>v.score));
   // Prefer the shortest genuine periodicity over its half-tempo harmonic.
   let candidate=correlations.find(v=>v.score>=Math.max(.24,best-.035));
   if(!candidate)return;
   // Identical short attacks can occupy alternating one and two buckets,
   // giving their double period a higher correlation. Only choose the
   // faster pulse if its own correlation and isolated accents agree.
   if(candidate.lag>=20){
    const pulse=correlations[Math.round(candidate.lag/2)-10];
    if(pulse.score>=.5){
     let prev=-1,peaks=0,strongest=0,weakest=Infinity;
     for(let i=0;i<n;i++){
      if(values[i]<=.08)continue;
      const start=i;
      let peak=values[i];
      while(i+1<n&&values[i+1]>.08)peak=Math.max(peak,values[++i]);
      if(!start||i===n-1)continue;
      if(i-start>2||prev>=0&&Math.abs(start-prev-candidate.lag/2)>1.1){peaks=0;break;}
      strongest=Math.max(strongest,peak);weakest=Math.min(weakest,peak);
      prev=start;peaks++;
     }
     if(peaks>=6&&weakest>=.8*strongest)candidate=pulse;
    }
   }
   const index=candidate.lag-10,prev=correlations[index-1]?.score??candidate.score,next=correlations[index+1]?.score??candidate.score;
   const denominator=prev-2*candidate.score+next;
   const offset=denominator<-.0001?clamp(.5*(prev-next)/denominator,-.5,.5):0;
   const bpm=1800/(candidate.lag+offset);
   this.targetBpm=clamp(bpm,60,180);
   this.targetConfidence=clamp((candidate.score-.20)/.65)*clamp((n-75)/90);
   if(this.targetConfidence>.35){
    this.tempoHistory.push({time,bpm:this.targetBpm});
    this.tempoHistory=this.tempoHistory.filter(r=>time-r.time<=12).slice(-26);
   }
  }
  update(a){
   const time=Number(a.time)||0,revision=a.features?.revision;
   if(this.lastTime!==null&&(time<this.lastTime||time-this.lastTime>1||revision!==this.revision))this.reset();
   this.revision=revision;
   const elapsed=this.lastTime===null?0:time-this.lastTime;
   const dt=this.lastTime===null?Math.min(.1,Math.max(0,a.dt||0)):clamp(elapsed,0,.1);
   // The analyser caps dt at 100 ms for smoothing. When a frame stalls,
   // the playing source keeps time. A restarted clock uses a nominal dt.
   const phaseDt=dt===.1&&a.dt===.1&&elapsed<=.5?elapsed:dt;
   if(this.lastTime===time)return this.state;
   this.lastTime=time;
   const groups=Object.values(a.groups||{});
   if(groups.length)this.mix=regionMap(groups,this.mix);
   // Reuse both sides of the spectral difference. The previous vector stays
   // intact until every region in the new sample has been measured.
   const vector=this.spare??new Float64Array(24);
   let power=0;
   for(let region=0;region<24;region++){
    const lo=regionEdges[region],hi=regionEdges[region+1];
    let sum=0,weight=0;
    if(groups.length){
     const {indices,weights,total}=this.mix.regions[region];
     weight=total;
     for(let i=0;i<indices.length;i++){
      const g=groups[indices[i]];
      if(g.enabled)sum+=clamp(g.level??g.energy)*weights[i];
     }
    }else{
     const fft=a.spectrum||[],binHz=a.binHz||23.4375;
     for(let bin=Math.ceil(lo/binHz);bin<Math.min(fft.length,Math.ceil(hi/binHz));bin++){sum+=clamp(fft[bin]);weight++;}
    }
    vector[region]=weight?sum/weight:0;power+=vector[region]*vector[region];
   }
   const energy=Math.sqrt(power/24);
   let flux=0,peak=0,band=-1;
   if(this.previous)for(let i=0;i<24;i++){
    const rise=Math.max(0,vector[i]-this.previous[i]);
    flux+=rise;
    if(rise>peak){peak=rise;band=i;}
   }
   flux=energy>.012?clamp(flux/24*8):0;this.spare=this.previous;this.previous=vector;
   const state=this.state;state.onset=flux;
   // Peak-pool into fixed 30 Hz buckets; render fps does not set the beat period.
   // Keep the strongest contributor from the same frame as the pooled flux.
   // Tempo estimation still uses the sum across all 24 regions.
   if(flux>this.pendingFlux){this.pendingFlux=flux;this.pendingBand=band;}
   if(!this.rows.length){this.next=time;}
   while(time+1e-7>=this.next){
    this.rows.push({time:this.next,flux:this.pendingFlux,energy,
     peakHz:this.pendingBand<0?null:25*800**((this.pendingBand+.5)/24)});
    this.next+=1/30;this.pendingFlux=0;this.pendingBand=-1;
   }
   while(this.rows.length>362||this.rows.length&&time-this.rows[0].time>12)this.rows.shift();
   if(time-this.lastEstimate>=.5){this.estimate(time);this.lastEstimate=time;}
   let recentSum=0,recentCount=0,olderSum=0,olderCount=0;
   for(let i=this.rows.length-1;i>=0;i--){
    const row=this.rows[i],age=time-row.time;
    if(age>8)break;
    if(age<=2.5){recentSum+=row.energy;recentCount++;}
    else{olderSum+=row.energy;olderCount++;}
   }
   const average=recentSum/Math.max(1,recentCount);
   const energyTrend=olderCount>15?clamp((average-olderSum/olderCount)*3,-1,1):0;
   const smooth=(current,target,seconds)=>current+(target-current)*(1-Math.exp(-dt/seconds));
   state.energy=smooth(state.energy,average,.9);state.energyTrend=smooth(state.energyTrend,energyTrend,1.5);
   state.activity=smooth(state.activity,flux*3,.8);
   state.confidence=smooth(state.confidence,this.targetConfidence,1.2);
   if(this.targetConfidence>.20)state.bpm=state.bpm?smooth(state.bpm,this.targetBpm,1.6):this.targetBpm;
   // Phase lock follows measured attacks on the unscaled clock. Reject offbeats.
   if(state.bpm>0&&state.confidence>.4){
    const period=60/state.bpm;
    let phase=(state.beatPhase+phaseDt/period)%1;
    if(flux>.08&&time-this.lastAccent>period*.55){
     const error=phase>.5?phase-1:phase;
     if(time-this.lastAccent>period*2.5){
      phase=0;this.phaseLock=0;
      this.lastAccent=time;
     }else if(Math.abs(error)<.22){
      phase=(phase-.32*error+1)%1;
      this.phaseLock+=.4*(1-Math.abs(error)*3-this.phaseLock);
      this.lastAccent=time;
     }
    }
    state.beatPhase=phase;
    state.phaseConfidence=this.phaseLock*state.confidence*clamp(2-(time-this.lastAccent)/period);
    state.nextBeatIn=state.phaseConfidence>.3?(1-phase)*period:null;
    state.beatPulse=state.phaseConfidence*Math.exp(-Math.min(phase,1-phase)*period/.065);
   }else{
    this.lastAccent=-Infinity;this.phaseLock=0;
    state.beatPhase=state.phaseConfidence=state.beatPulse=0;state.nextBeatIn=null;
   }
   const reliable=this.tempoHistory.filter(r=>time-r.time<=9),newer=reliable.filter(r=>time-r.time<=3),past=reliable.filter(r=>time-r.time>3);
   const tempoMean=rows=>rows.reduce((sum,r)=>sum+r.bpm,0)/Math.max(1,rows.length);
   state.trendReady=newer.length>=3&&past.length>=3&&state.confidence>.4;
   const change=state.trendReady?clamp((tempoMean(newer)-tempoMean(past))/18,-1,1):0;
   state.tempoTrend=smooth(state.tempoTrend,change,2.);
   state.direction=state.confidence<.4?'unknown':state.tempoTrend>.10?'accelerating':state.tempoTrend<-.10?'decelerating':'steady';
   const tempo=state.confidence>.4?clamp((state.bpm-110)/90,-.5,.7)*state.confidence:0;
   const targetSpeed=clamp(.68+state.energy*.72+state.energyTrend*.13+tempo*.22,.60,1.55);
   state.speed=smooth(state.speed,targetSpeed,1.4);state.sampleCount=this.rows.length;
   return state;
  }
 }
 window.RollingRhythm=RollingRhythm;window.avsRhythm=new RollingRhythm();
})();
