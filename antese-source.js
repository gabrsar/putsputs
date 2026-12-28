// Antese is a consumer of the transport. None of these sources connects to an output.
(()=>{
 const rate=48000;
 // Bounded integrals over valid PCM, independent of the rolling FFT history.
 const trigger=10**(-6/20),release=10**(-12/20),dominance=10**.1;
 class Session {
  constructor(start=null){
   this.start=start;
   this.seconds=this.stereo=this.power=this.peak=this.events=this.fullScale=0;
   this.energyL=this.energyR=this.peakL=this.peakR=this.dominantL=this.dominantR=this.equal=0;
   this.detector=new AnteseAnalysis.Attacks();
   this.groups=new Float64Array(7);this.byGroup=new Float64Array(7);
   this.attacks=0;
   this.windows=this.peaks=this.weighted=this.energy=this.pulses=0;
   this.breakRun();
  }
  breakRun(){
   this.detector.interrupt();
   this.latched=false;
   this.n=this.l=this.r=0;
  }
  observe({samples,left,right,start,sampleRate:fs},end,log){
   const stereo=left?.length===samples.length&&right?.length===samples.length;
   if(this.two!==stereo||end!==null&&start>end)this.breakRun();
   this.two=stereo;
   const block=Math.round(fs*.05);
   let count=0,l2=0,r2=0,over=0;
   for(let i=Math.max(0,(end??start)-start);i<samples.length;i++){
    const l=stereo?left[i]:samples[i],r=stereo?right[i]:l;
    if(!Number.isFinite(l)||!Number.isFinite(r)||!Number.isFinite(samples[i])){this.breakRun();continue;}
    const a=Math.abs(l),b=Math.abs(r),level=Math.max(a,b);
    const peak=this.detector.sample(samples[i],start+i,fs);
    if(peak){
     log.push(peak);
     this.attacks++;this.byGroup[peak.group]++;
    }
    count++;l2+=l*l;r2+=r*r;
    if(level>this.peak)this.peak=level;
    if(level>=1)over++;
    if(level<trigger){
     if(level<release)this.latched=false;
    }else if(!this.latched){this.events++;this.latched=true;}
    if(!stereo)continue;
    this.peakL=Math.max(this.peakL,a);this.peakR=Math.max(this.peakR,b);
    this.l+=l*l;this.r+=r*r;
    if(++this.n===block){
     if(this.l>this.r*dominance)this.dominantL+=block/fs;
     else if(this.r>this.l*dominance)this.dominantR+=block/fs;
     else this.equal+=block/fs;
     this.l=this.r=this.n=0;
    }
   }
   const expire=(start+samples.length)/fs-64;
   while(log.length&&log[0].t<expire)log.shift();
   this.seconds+=count/fs;this.fullScale+=over/fs;this.power+=(l2+r2)*.5/fs;
   if(stereo){this.stereo+=count/fs;this.energyL+=l2/fs;this.energyR+=r2/fs;}
  }
  spectrum(f,fs){
   if(this.start!=null&&f.center-AnteseAnalysis.WINDOW_SIZE/2<this.start)return;
   this.windows++;
   this.peaks+=f.peaks.length;
   const weight=f.total*AnteseAnalysis.HOP_SIZE/fs;
   for(let i=0;i<f.groups.length;i++)this.groups[i]+=f.groups[i]*AnteseAnalysis.HOP_SIZE/fs;
   this.weighted+=(f.centroid??0)*weight;this.energy+=weight;
  }
  read(){
   const time=this.dominantL+this.dominantR+this.equal,energy=this.energyL+this.energyR;
   const rms=this.seconds?Math.sqrt(this.power/this.seconds):0;
   return {
    attacks:this.attacks,attackRate:this.seconds?this.attacks/this.seconds:null,
    byGroup:Array.from(this.byGroup),groups:Array.from(this.groups,x=>this.energy?100*x/this.energy:null),
    seconds:this.seconds,stereo:this.stereo,classified:time,
    peak:this.seconds?this.peak:null,peakDb:this.seconds?20*Math.log10(this.peak):null,
    rmsDb:this.seconds?20*Math.log10(rms):null,crest:rms?20*Math.log10(this.peak/rms):null,
    events:this.events,fullScale:this.fullScale,
    left:time?100*this.dominantL/time:null,right:time?100*this.dominantR/time:null,equal:time?100*this.equal/time:null,
    energyL:energy?100*this.energyL/energy:null,energyR:energy?100*this.energyR/energy:null,
    peakL:this.stereo?this.peakL:null,peakR:this.stereo?this.peakR:null,
    windows:this.windows,peaks:this.windows?this.peaks:null,centroid:this.energy?this.weighted/this.energy:null,pulses:this.pulses
   };
  }
 }
 class AnteseSource {
  constructor(seconds){
   this.seconds=seconds;
   this.mode='';
   this.session=new Session();
   this.reset();
  }
  resetSession(){
   // Keep the rolling analysis intact. Only count windows wholly after reset.
   this.session=new Session(this.analysis.end);
  }
  reset(){
   this.session.start=null;this.session.breakRun();
   this.analysis=new AnteseAnalysis({seconds:this.seconds});
   this.epoch=(this.epoch||0)+1;
   this.cursor=null;this.token=null;this.offset=0;this.beats=[];this.attackLog=[];this.beatLog=[];this.beatLinks=[];this.beatTotal=0;
   this.canLinkBeat=false;
   this.phase=this.phaseCenter=this.phaseTime=null;
  }
  // The silent transport's 12 Hz display cache has no continuous PCM. Decode only
  // the currently selected, bundled local track. Never request radio/remote URLs.
  async decode(track,signal){
   const key=Object.keys(window.PutsTracks||{}).find(k=>window.PutsTracks[k]===track);
   if(!key)throw Error('Sem arquivo local');
   const url=new URL(track.file||'./assets/audio/'+key+'.mp3',location.href);
   if(url.origin!==location.origin||!url.pathname.startsWith('/assets/audio/'))throw Error('Faixa externa');
   const res=await fetch(url,{signal});
   if(!res.ok)throw Error('Áudio indisponível');
   const data=await res.arrayBuffer();
   if(signal.aborted)return;
   const decoder=new OfflineAudioContext(1,1,rate);
   const audio=await decoder.decodeAudioData(data);
   if(signal.aborted)return;
   if(audio.numberOfChannels>2)throw Error('Prévia multicanal');
   this.left=audio.getChannelData(0);
   this.right=audio.numberOfChannels===2?audio.getChannelData(1):this.left;
   this.label='PRÉVIA · PCM';
  }
  stop(){
   this.abort?.abort();this.unsubscribe?.();
   this.left=this.right=this.abort=this.unsubscribe=this.track=null;
   this.mode='';
  }
  receive(chunk){
   if(this.token!==chunk.source||this.rate!==chunk.sampleRate){
    if(this.token!==null){
     if(chunk.resumeOf===this.token&&this.rate===chunk.sampleRate){
      // Keep the media history but do not combine samples across a stop.
      this.offset=this.analysis.end;
      this.analysis.interrupt();this.session.breakRun();
      this.phase=null;
     }else this.reset();
    }
    this.token=chunk.source;this.rate=chunk.sampleRate;
   }
   // A single import may exceed the rolling horizon. Process it in small
   // slices so no early FFT can expire before entering the session totals.
   const limit=Math.floor(chunk.sampleRate);
   if(limit>40&&chunk.samples.length>limit){
    for(let i=0;i<chunk.samples.length;i+=limit){
     const slice=values=>values?.subarray(i,i+limit);
     this.receive({...chunk,start:chunk.start+i,samples:slice(chunk.samples),left:slice(chunk.left),right:slice(chunk.right)});
    }
    return;
   }
   const packet=this.offset?{...chunk,start:this.offset+chunk.start,source:this.analysis.source}:chunk;
   const {end}=this.analysis;
   const measured=this.analysis.push(packet);
   if(end!==null&&this.analysis.end<=end)return;
   this.session.observe(packet,end,this.attackLog);
   const {frames}=this.analysis;
   for(let i=frames.length-measured;i<frames.length;i++)this.session.spectrum(frames[i],this.rate);
  }
  switchTo(mode,track){
   if((mode==='demo')!==(this.mode==='demo'))this.resetSession();
   this.stop();this.reset();this.mode=mode;this.track=track;
   if(mode==='preview'){
    this.abort=new AbortController();
    const {signal}=this.abort;
    this.label='LENDO ÁUDIO';
    this.decode(track,signal).catch(()=>{if(!signal.aborted)this.label='SEM PCM · ATIVE O SOM';});
   }else if(mode==='live'||mode==='remote'){
    this.label='AGUARDANDO PCM';
    this.unsubscribe=window.AntesePCM?.subscribe(chunk=>{
     this.receive(chunk);this.label=mode==='remote'?'CAPTURA · PCM':'AO VIVO · PCM';
    },status=>{
     if(status.state==='paused'||status.state==='waiting'){this.phase=null;this.canLinkBeat=false;}
     if(status.state==='paused'&&mode==='remote')this.label='CAPTURA PAUSADA';
     if(['limited','unavailable','idle','waiting'].includes(status.state)){
      if(this.token!==null&&!(status.state==='waiting'&&status.resumeOf===this.token))this.reset();
      this.label=status.state==='waiting'?'AGUARDANDO PCM':'PCM INDISPONÍVEL';
     }
    });
   }else if(mode==='demo'){
    this.label='TESTE SINTÉTICO';this.cursor=0;this.firstTime=null;
   }else this.label='SEM FONTE';
  }
  // A silent test fixture, NOT the simulated and gain-adjusted host spectrum.
  // 750 Hz alternates between two levels. All other partials are damped impulses.
  synthetic(i){
   const t=i/rate,phase=2*Math.PI*187.5*t,age=t%.5;
   let x=(t%16<8?.1:.01)*Math.sin(4*phase);
   for(let k=1;k<=28;k++)if(k!==4)x+=.16*k**(-.8)*Math.exp(-age*Math.sqrt(k)/.5)*Math.sin(k*phase);
   const n=Math.imul(i^0x2fbc8b31,0x45d9f3b);
   return x+.0028*(Math.imul(n^(n>>>16),0x45d9f3b)/2147483648);
  }
  tick(a,seconds){
   this.seconds=seconds;
   if(a.pausedRedraw||window.avsPlayer?.visualPaused&&a.presentWebGL){
    this.phase=null;this.canLinkBeat=false;
    return this.analysis;
   }
   const thumb=!a.presentWebGL;
   const mode=thumb||window.ControlStudio?.testSignal?'demo':a.audioMode;
   const track=mode==='preview'?window.avsPlayer?.analysisTrack:null;
   if(this.mode!==mode||track!==this.track)this.switchTo(mode,track);
   if(mode==='live'||mode==='remote'){
    // A browser lifecycle freeze can pause the media without pausing the
    // visual loop. Keep the last measurement, but mark its actual state.
    const status=window.AntesePCM?.status?.state;
    if(status==='waiting')this.label='AGUARDANDO PCM';
    if(status==='paused')this.label=mode==='remote'?'CAPTURA PAUSADA':'PCM PAUSADO';
   }
   if(this.analysis.seconds!==seconds)this.analysis.setSeconds(seconds);
   let end;
   if(mode==='preview'&&this.left){
    end=Math.min(this.left.length,Math.floor(window.avsPlayer.playbackTime*rate));
    if(this.cursor===null||end<this.cursor-rate*.06||end-this.cursor>rate*1.5){
     if(this.cursor!==null)this.reset();
     // Start with actual track samples, never fabricate history before this visit.
     this.cursor=Math.max(0,end-4096);
    }
   }else if(mode==='demo'){
    const at=a.analysisTime??a.time;
    this.firstTime??=at;
    end=Math.round((at-this.firstTime+(thumb?2:.09))*rate);
    if(end-this.cursor>rate*3){this.reset();this.cursor=Math.max(0,end-4096);}
   }
   if(end>this.cursor){
    const samples=new Float32Array(end-this.cursor);
    if(mode==='demo'){
     for(let i=0;i<samples.length;i++)samples[i]=this.synthetic(this.cursor+i);
    }else{
     for(let i=0;i<samples.length;i++)samples[i]=(this.left[this.cursor+i]+this.right[this.cursor+i])*.5;
    }
    const stereo=mode==='preview'&&this.left!==this.right;
    this.receive({samples,sampleRate:rate,start:this.cursor,source:mode,
     left:stereo?this.left.subarray(this.cursor,end):undefined,right:stereo?this.right.subarray(this.cursor,end):undefined});
    this.cursor=end;
   }
   // Record phase crossings once on the audio timeline. No extrapolated beats.
   const r=a.rhythm,last=this.analysis.frames.at(-1);
   const now=this.analysis.latestCenter??last?.t;
   while(this.beatLog.length&&this.beatLog[0]<=now-64){
    this.beatLog.shift();this.beatLinks.shift();
    if(this.beatLinks.length)this.beatLinks[0]=false;
   }
   const status=window.AntesePCM?.status?.state;
   const paused=(mode==='live'||mode==='remote')&&(status==='paused'||status==='waiting');
   if(last&&!paused&&r?.phaseConfidence>.52&&r.confidence>.45&&r.bpm>0&&r.beatPhase>=0&&r.beatPhase<1&&mode!=='demo'){
    // A host tick is not a PCM clock. Repeated draws cannot add a beat
    // at a stalled sample, or bridge a missing section of the PCM.
    if(last.center===this.phaseCenter)return this.analysis;
    const period=60/r.bpm;
    const elapsed=last.t-this.phaseTime;
    const adjacent=this.phase!==null&&elapsed>0&&elapsed<.5*period&&
     !(last.contiguousSince>this.phaseCenter);
    if(!adjacent)this.canLinkBeat=false;
    if(adjacent&&this.phase>.6&&r.beatPhase<.4){
     const boundary=last.t-r.beatPhase*period;
     const delta=boundary-(this.beats.at(-1)??-Infinity);
     if(delta>1.6*period)this.beats=[];
     if(delta>.55*period){
      this.beats.push(boundary);if(this.beats.length>96)this.beats.splice(0,4);
     }
     // Interpolate the observed wrap between the two measured centers.
     const t=this.phaseTime+elapsed*(1-this.phase)/(1-this.phase+r.beatPhase);
     const interval=t-(this.beatLog.at(-1)??-Infinity);
     if(interval>.55*period){
      this.beatLinks.push(this.canLinkBeat&&interval<=1.6*period);
      if(this.session.start==null||this.phaseCenter>=this.session.start)this.session.pulses++;
      this.beatLog.push(t);this.beatTotal++;this.canLinkBeat=true;
     }
    }
    this.phaseCenter=last.center;this.phaseTime=last.t;this.phase=r.beatPhase;
   }else{this.beats=[];this.phase=this.phaseCenter=this.phaseTime=null;this.canLinkBeat=false;}
   return this.analysis;
  }
 }
 window.AnteseSource=AnteseSource;
})();
