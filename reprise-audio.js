// Playback insert. Never attach a capture device to the speakers.
(()=>{
 'use strict';
 const centers=[32,64,125,250,500,1000,2000,4000,8000,16000];
 const rooms=[
  {name:'Seco',pre:0,tail:0,cutoff:0,wet:0},
  {name:'Sala',pre:12,tail:.65,cutoff:7600,wet:.24},
  {name:'Arena',pre:38,tail:1.9,cutoff:5100,wet:.36},
  {name:'Estádio',pre:92,tail:3.1,cutoff:3400,wet:.44}
 ];
 const monitorMatrices=new Map([
  ['left',[1,0,0,0]],['right',[0,0,0,1]],
  ['side',[.5,-.5,.5,-.5]],['mono',[.5,.5,.5,.5]]
 ]);
 const speakerBands=new Map([['bass',[32,250]],['mid',[250,2048]],['treble',[2048,16384]]]);
 const monitorSilent=[0,0,0,0];
 const echoSpacing=.26,echoLevels=[.38,.20,.10];
 const toneEffects={
  lowpass:[['lowpass',1800]],
  muffle:[['lowpass',650]],
  phone:[['highpass',350],['lowpass',3400]]
 };
 const fresh=()=>({eq:centers.map(()=>0),room:0,rate:0,bits:0,pitch:null,band:null,
  echo:false,lowpass:false,muffle:false,phone:false,preventClip:true,bypass:false});
 function impulse(ctx,room){
  const rate=ctx.sampleRate,pre=Math.round(rate*room.pre/1000);
  const buffer=ctx.createBuffer(2,pre+Math.ceil(rate*room.tail),rate);
  let seed=35791;
  for(let channel=0;channel<2;channel++){
   const data=buffer.getChannelData(channel);
   let power=0;
   for(let i=pre;i<data.length;i++){
    seed=(1664525*seed+1013904223)>>>0;
    const t=(i-pre)/rate;
    const s=(seed/2147483648-1)*Math.exp(-6.908*t/room.tail);
    data[i]=s;power+=s*s;
   }
   const k=.82/Math.sqrt(power);
   for(let i=pre;i<data.length;i++)data[i]*=k;
   for(let j=0;j<4;j++)data[pre+Math.round(rate*j*(.009+room.pre*.00026+channel*.0021))]+=.38/(1+.5*j);
  }
  return buffer;
 }
 // Keep the worklet in the same versioned dependency. Build phase tables
 // off the rendering thread. Both stages use band-limited interpolation.
 const prepared=new WeakMap();
 function install(){
  class ReprisePCM extends AudioWorkletProcessor{
   constructor({processorOptions:o}){
    super();Object.assign(this,o);
    this.count=0;this.next=0;this.alive=true;
    this.port.onmessage=()=>{this.alive=false;};
    this.src=[new Float32Array(4096),new Float32Array(4096)];
    this.low=[new Float32Array(4096),new Float32Array(4096)];
   }
   read(ring,t,kernel,half){
    const frame=Math.floor(t),start=frame-half+1;
    let k=Math.round((t-frame)*128)*2*half,s=0;
    for(let i=0;i<2*half;i++)s+=ring[(start+i)&4095]*kernel[k++];
    return s;
   }
   quantize(value){
    if(!this.steps)return value;
    return Math.max(-this.steps,Math.min(this.steps-1,Math.round(value*this.steps)))/this.steps;
   }
   process(inputs,outputs){
    if(!this.alive)return false;
    const input=inputs[0],output=outputs[0],ratio=this.ratio;
    for(let i=0;i<output[0].length;i++){
     const n=this.count++;
     for(let ch=0;ch<2;ch++){
      const value=(input[ch]||input[0])?.[i]||0;
      if(ratio===1)output[ch][i]=this.quantize(value);
      else this.src[ch][n&4095]=value;
     }
     if(ratio===1)continue;
     const t=this.next*ratio;
     if(Math.floor(t)+this.a<=n){
      for(let ch=0;ch<2;ch++){
       this.low[ch][this.next&4095]=this.quantize(this.read(this.src[ch],t,this.down,this.a));
      }
      this.next++;
     }
     const u=(n-this.delay)/ratio;
     for(let ch=0;ch<2;ch++)output[ch][i]=this.read(this.low[ch],u,this.up,this.b);
    }
    return true;
   }
  }
  registerProcessor('reprise-pcm',ReprisePCM);
 }
 function prepare(ctx){
  if(!prepared.has(ctx)){
   const task=(async()=>{
    const url=URL.createObjectURL(new Blob(['('+install.toString()+')()'],{type:'text/javascript'}));
    try{await ctx.audioWorklet.addModule(url);}finally{URL.revokeObjectURL(url);}
   })();
   prepared.set(ctx,task);
  }
  return prepared.get(ctx);
 }
 function table(half,band){
  const data=new Float32Array(129*2*half);
  for(let p=0;p<=128;p++){
   const offset=p*2*half;let sum=0;
   for(let i=0;i<2*half;i++){
    const x=i-half+1-p/128,a=Math.PI*x/half,t=Math.PI*band*x;
    const weight=.42+.5*Math.cos(a)+.08*Math.cos(2*a);
    sum+=data[offset+i]=weight*(t===0?1:Math.sin(t)/t);
   }
   for(let i=0;i<2*half;i++)data[offset+i]/=sum;
  }
  return data;
 }
 function sampled(ctx,rate,bits){
  const ratio=rate?ctx.sampleRate/rate:1;
  if(ratio<1||ratio>32)throw RangeError('Taxa fora do intervalo');
  const b=28,a=Math.ceil(b*ratio),delay=a+Math.ceil(b*ratio)+1;
  const node=new AudioWorkletNode(ctx,'reprise-pcm',{outputChannelCount:[2],channelCount:2,channelCountMode:'explicit',
   processorOptions:{ratio,steps:bits?2**(bits-1):0,a,b,delay,
    down:ratio===1?null:table(a,.90/ratio),up:ratio===1?null:table(b,.94)}});
  return node;
 }
 // The soft knee sees the unattenuated signal while trim is ramping.
 // Leave room for overlapping +12 dB filters and effect returns.
 const guardRange=32;
 const safetyCurve=Float32Array.from({length:65537},(_,i)=>{
  const x=(i/32768-1)*guardRange;
  return Math.abs(x)<.94?0:Math.sign(x)*(.94+.055*Math.tanh((Math.abs(x)-.94)/.055))-x;
 });
 function create(ctx){
  const input=ctx.createGain(),output=ctx.createGain(),original=ctx.createGain(),wetPath=ctx.createGain();
  const stem=ctx.createGain(),direct=ctx.createGain(),soloBus=ctx.createGain(),mix=ctx.createGain(),trim=ctx.createGain();
  wetPath.gain.value=soloBus.gain.value=0;
  input.connect(original).connect(output);
  input.connect(direct).connect(stem);soloBus.connect(stem);
  let prev=stem;
  const filters=centers.map((hz,j)=>{
   const f=ctx.createBiquadFilter();f.type=j===0?'lowshelf':j===centers.length-1?'highshelf':'peaking';
   f.frequency.value=Math.min(hz,ctx.sampleRate*.45);f.Q.value=.94;
   prev.connect(f);prev=f;return f;
  });
  const dry=ctx.createGain(),send=ctx.createGain();
  prev.connect(trim);trim.connect(dry).connect(mix);trim.connect(send);
  const through=ctx.createGain(),effectsInput=ctx.createGain();
  const echoMix=ctx.createGain(),echoReturn=ctx.createGain();
  echoReturn.gain.value=0;
  mix.connect(through).connect(effectsInput);
  effectsInput.connect(echoMix);
  echoReturn.connect(echoMix);
  // Three feed-forward taps keep the repeats predictable and the tail finite.
  const echoNodes=echoLevels.flatMap((level,index)=>{
   const delayTime=echoSpacing*(index+1);
   const delay=ctx.createDelay(delayTime),tap=ctx.createGain();
   delay.delayTime.value=delayTime;tap.gain.value=level;
   effectsInput.connect(delay).connect(tap).connect(echoReturn);
   return [delay,tap];
  });
  let toneMix=echoMix;
  const toneStages=Object.entries(toneEffects).map(([key,bands])=>{
   const dry=ctx.createGain(),filtered=ctx.createGain(),sum=ctx.createGain();
   filtered.gain.value=0;
   toneMix.connect(dry).connect(sum);
   let source=toneMix;
   const toneFilters=bands.map(([type,hz])=>{
    const filter=ctx.createBiquadFilter();
    filter.type=type;
    filter.frequency.value=Math.min(hz,ctx.sampleRate*.45);
    filter.Q.value=-3.0103;
    source.connect(filter);
    source=filter;
    return filter;
   });
   source.connect(filtered).connect(sum);
   toneMix=sum;
   return {key,dry,filtered,nodes:[dry,filtered,sum,...toneFilters]};
  });
  toneMix.connect(wetPath);
  const headroom=ctx.createGain(),guard=ctx.createWaveShaper();
  // Add only the soft knee's excess correction. Quiet samples and
  // integer PCM steps stay bit-exact on the protected path.
  headroom.gain.value=0;guard.curve=safetyCurve;
  toneMix.connect(headroom).connect(guard).connect(wetPath);
  wetPath.connect(output);
  // Allow clipping at full scale before metering and player volume.
  // Crossfade after the clipper so switching modes stays continuous.
  const clip=ctx.createWaveShaper(),clippedPath=ctx.createGain();
  clip.curve=Float32Array.of(-1,0,1);clippedPath.gain.value=0;
  toneMix.connect(clip).connect(clippedPath).connect(output);
  let conversion=[];
  let solo=[],roomNodes=[],current=fresh(),meter,disposed=false;
  let monitorMode=null,monitorGraph,compareOriginal=false,wave;
  const speakers=new Map();
  function makeSpeaker(mode){
   // A fourth-order Butterworth crossover at each edge. Use the original
   // input so room tails and other effects cannot leak into a solo.
   let source=input;
   const nodes=[];
   speakerBands.get(mode).forEach((hz,edge)=>{
    for(const q of [.5411961,1.306563]){
     const filter=ctx.createBiquadFilter();
     filter.type=edge?'lowpass':'highpass';
     filter.frequency.value=Math.min(hz,ctx.sampleRate*.49);
     filter.Q.value=20*Math.log10(q);
     source.connect(filter);source=filter;nodes.push(filter);
    }
   });
   const gate=ctx.createGain();gate.gain.value=0;
   source.connect(gate).connect(output);
   speakers.set(mode,{nodes,gate});
  }
  const retired=new Set();
  function ramp(param,target,seconds=.025){
   const at=ctx.currentTime;
   if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(at);
   else{const value=param.value;param.cancelScheduledValues(at);param.setValueAtTime(value,at);}
   param.linearRampToValueAtTime(target,at+seconds);
  }
  const fades=new WeakMap();
  function crossfade(param,target,seconds){
   const prior=fades.get(param),at=ctx.currentTime;
   // Re-anchor overlapping speaker fades together, including gates
   // already closing, to keep the mix continuous on quick reversals.
   if(prior?.target===target&&(seconds==null||at>=prior.at+prior.seconds))return;
   seconds??=.025;
   const start=prior?prior.start+(prior.target-prior.start)*Math.min(1,(at-prior.at)/prior.seconds):param.value;
   // Preserve the previous ramp through the splice, then anchor the new one.
   if(param.cancelAndHoldAtTime){
    param.cancelAndHoldAtTime(at);
    param.setValueAtTime(start,at);
   }else{
    param.cancelScheduledValues(at);
    if(prior&&at>prior.at&&at<prior.at+prior.seconds)param.linearRampToValueAtTime(start,at);
    else param.setValueAtTime(start,at);
   }
   param.linearRampToValueAtTime(target,at+seconds);
   fades.set(param,{at,start,target,seconds});
  }
  // The teaching tone bypasses EQ and PCM conversion, but still goes
  // through the player's volume and mute. Glide between adjacent values
  // on the same sine oscillator to keep fast sweeps free of clicks.
  let tone=null;
  function sweep(hz=0,level=0){
   if(disposed)return;
   if(!hz){
    if(!tone)return;
    const {osc,gain}=tone;
    crossfade(gain.gain,0);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.stop(ctx.currentTime+.03);
    tone=null;routeOutput();
    return;
   }
   if(!tone){
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.frequency.value=hz;gain.gain.value=0;
    osc.connect(gain).connect(output);osc.start();
    tone={osc,gain};routeOutput();
   }
   crossfade(tone.osc.frequency,hz);
   crossfade(tone.gain.gain,level);
  }
  function routeOutput(seconds){
   const listening=monitorMode!==null||!!tone;
   const processed=current.active&&!compareOriginal;
   crossfade(original.gain,!listening&&!processed?1:0,seconds);
   crossfade(wetPath.gain,!listening&&processed&&current.preventClip?1:0,seconds);
   crossfade(clippedPath.gain,!listening&&processed&&!current.preventClip?1:0,seconds);
  }
  function monitor(mode,compare=false,seconds){
   if(disposed||mode===monitorMode&&compare===compareOriginal)return;
   if(mode!==null&&!monitorMatrices.has(mode)&&!speakerBands.has(mode))throw RangeError('Invalid monitor mode');
   // All speaker and channel comparisons share the same input reference.
   compareOriginal=compare;
   if(mode===monitorMode){routeOutput(seconds);return;}
   if(speakerBands.has(mode)&&!speakers.has(mode))makeSpeaker(mode);
   for(const [key,{gate}] of speakers)crossfade(gate.gain,key===mode?1:0,seconds);
   if(monitorMatrices.has(mode)&&!monitorGraph){
    const stereo=ctx.createGain();
    stereo.channelCount=2;stereo.channelCountMode='explicit';
    const split=ctx.createChannelSplitter(2),merge=ctx.createChannelMerger(2);
    input.connect(stereo).connect(split);merge.connect(output);
    const gains=Array.from({length:4},(_,i)=>{
     const gain=ctx.createGain();gain.gain.value=0;
     split.connect(gain,i%2);gain.connect(merge,0,i>>1);
     return gain;
    });
    monitorGraph={gains,nodes:[stereo,split,...gains,merge]};
   }
   monitorMode=mode;
   const matrix=monitorMatrices.get(mode)??monitorSilent;
   monitorGraph?.gains.forEach((gain,i)=>crossfade(gain.gain,matrix[i],seconds));
   routeOutput(seconds);
  }
  function retire(routes){
   for(const route of routes){
    ramp(route.gate.gain,0);
    const drop=()=>{clearTimeout(route.timer);retired.delete(drop);route.from.disconnect(route.nodes[0]);for(const node of route.nodes){
     if(node.port){node.port.postMessage('stop');node.port.close();}
     node.disconnect();
    }};
    route.timer=setTimeout(drop,80);retired.add(drop);
   }
  }
  function branch(from,nodes,to,gain){
   const gate=ctx.createGain();gate.gain.value=0;
   nodes.push(gate);let node=from;
   for(const n of nodes){node.connect(n);node=n;}
   node.connect(to);ramp(gate.gain,gain);
   return {from,nodes,gate};
  }
  function boostTrim(eq){
   // Compensate boosts by the largest combined response, not the loudness
   // of the music. Never raise the global volume.
   // Include DC and the top of the range to cover the two shelf plateaus.
   const hz=Float32Array.from({length:256},(_,i)=>i===0?0:20*(ctx.sampleRate*.499/20)**((i-1)/254));
   const mag=new Float32Array(256),phase=new Float32Array(256),combined=new Float32Array(256).fill(1);
   for(let i=0;i<filters.length;i++){
    if(!eq[i])continue;
    const model=ctx.createBiquadFilter();model.type=filters[i].type;model.frequency.value=filters[i].frequency.value;
    model.Q.value=.94;model.gain.value=eq[i];model.getFrequencyResponse(hz,mag,phase);
    for(let j=0;j<hz.length;j++)combined[j]*=mag[j];
   }
   return 1/Math.max(1,...combined);
  }
  function apply(settings){
   if(disposed)return;
   const {eq:gains,pitch,band=null,room,bypass,preventClip=true,rate=0,bits=0,echo=false,lowpass=false,muffle=false,phone=false}=settings;
   const eq=centers.map((_,i)=>Math.max(-12,Math.min(12,Number(gains[i])||0)));
   if(rate!==current.rate||bits!==current.bits){
    const next=rate||bits?sampled(ctx,rate,bits):null;
    retire(conversion);conversion=[];
    if(next)conversion.push(branch(mix,[next],effectsInput,1));
    ramp(through.gain,next?0:1);
   }
   if(pitch!==current.pitch||band!==current.band){
    if(wave?.from&&wave.from===solo[0]?.nodes.at(-2))disconnectWave();
    retire(solo);solo=[];
    if(band){
     // Listening aid with gentle skirts, never a brick-wall measurement.
     const center=Math.sqrt(band.lo*band.hi),width=band.hi-band.lo;
     const narrow=width<center*.7;
     const pair=['highpass','lowpass'].map((type,i)=>{
      if(narrow){
       // Two matched band-passes. Set Q for the combined -3 dB width.
       const bp=ctx.createBiquadFilter();bp.type='bandpass';
       // Prewarp each edge before the bilinear transform. At high
       // frequencies using Hz directly would narrow the listening band.
       const k=Math.PI/ctx.sampleRate;
       const lo=Math.tan(k*Math.min(band.lo,.485*ctx.sampleRate));
       const hi=Math.tan(k*Math.min(band.hi,.49*ctx.sampleRate));
       const mid=Math.sqrt(lo*hi);
       bp.frequency.value=Math.atan(mid)/k;
       bp.Q.value=Math.sqrt(Math.SQRT2-1)*mid/(hi-lo);
       return bp;
      }
      const filter=ctx.createBiquadFilter();filter.type=type;
      filter.frequency.value=Math.min(i?band.hi:band.lo,ctx.sampleRate*.49);
      filter.Q.value=-3.0103;
      return filter;
     });
     solo.push(branch(input,pair,soloBus,1));
    }else if(pitch!=null){
     // The very same A-based class and frequency bounds as the chroma plot.
     const bottom=440*2**(-9/12),top=Math.min(ctx.sampleRate*.48,440*2**(39/12));
     for(let octave=-2;octave<=4;octave++){
      const hz=440*2**(pitch/12+octave);
      if(hz<bottom||hz>=top)continue;
      const pair=[0,1].map(()=>{const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=hz;band.Q.value=14;return band;});
      solo.push(branch(input,pair,soloBus,.88));
     }
    }
    const isolated=band!=null||pitch!=null;
    ramp(direct.gain,isolated?0:1);ramp(soloBus.gain,isolated?1:0);
   }
   if(room!==current.room){
    retire(roomNodes);roomNodes=[];
    const space=rooms[room];
    if(room){
     const tail=ctx.createConvolver(),damp=ctx.createBiquadFilter();
     tail.normalize=false;tail.buffer=impulse(ctx,space);
     damp.type='lowpass';damp.frequency.value=Math.min(ctx.sampleRate*.45,space.cutoff);damp.Q.value=-3;
     roomNodes.push(branch(send,[tail,damp],mix,space.wet));
    }
    ramp(dry.gain,1-space.wet);
   }
   filters.forEach((f,i)=>ramp(f.gain,eq[i]));
   const attenuation=preventClip&&eq.some(g=>g>0)?boostTrim(eq):1;
   ramp(trim.gain,attenuation);
   crossfade(echoReturn.gain,echo?1:0);
   const tones={lowpass,muffle,phone};
   for(const {key,dry,filtered} of toneStages){
    crossfade(dry.gain,tones[key]?0:1);
    crossfade(filtered.gain,tones[key]?1:0);
   }
   const processed=room!==0||pitch!=null||band!=null||eq.some(x=>x!==0)||rate!==0||echo||lowpass||muffle||phone;
   crossfade(headroom.gain,processed?1/guardRange:0);
   const active=!bypass&&(processed||bits!==0);
   current={...settings,band,rate,bits,echo,...tones,eq,preventClip,active,trimDb:bypass?0:20*Math.log10(attenuation)};
   routeOutput();
   return current;
  }
  const waveSize=1024,waveIdle=250;
  function waveTap(){
   const stereo=ctx.createGain();
   stereo.channelCount=2;stereo.channelCountMode='explicit';
   const split=ctx.createChannelSplitter(2);stereo.connect(split);
   const channels=[0,1].map(i=>{
    const node=ctx.createAnalyser();node.fftSize=waveSize;
    split.connect(node,i);return node;
   });
   return {stereo,channels};
  }
  function disconnectWave(){
   if(!wave?.from)return;
   clearTimeout(wave.timer);
   input.disconnect(wave.input.stereo);
   wave.from.disconnect(wave.filtered.stereo);
   wave.from=null;
  }
  function releaseIdleWave(){
   const remaining=waveIdle-(performance.now()-wave.lastRead);
   if(remaining>0)wave.timer=setTimeout(releaseIdleWave,remaining);
   else disconnectWave();
  }
  function readWave(){
   if(disposed)return null;
   const speaker=speakers.get(monitorMode);
   const band=!monitorMode&&!compareOriginal&&current.active?current.band:null;
   const from=tone?null:speaker?.nodes.at(-1)??(band&&solo[0]?.nodes.at(-2));
   if(!from){disconnectWave();return null;}
   if(!wave){
    const channels=()=>[new Float32Array(waveSize),new Float32Array(waveSize)];
    wave={input:waveTap(),filtered:waveTap(),result:{source:channels(),filtered:channels()}};
   }
   wave.lastRead=performance.now();
   if(from!==wave.from){
    disconnectWave();
    // Tap the same filter used for listening, before its fade and any
    // downstream Studio effects. The analysers have no output connections.
    input.connect(wave.input.stereo);from.connect(wave.filtered.stereo);
    wave.from=from;wave.started=ctx.currentTime;
    wave.timer=setTimeout(releaseIdleWave,waveIdle);
    return null;
   }
   let time=ctx.currentTime;
   // Both analysers need a whole window after the graph connection starts,
   // allowing a render quantum for the connection to take effect.
   if((time-wave.started)*ctx.sampleRate<waveSize+128)return null;
   const {result}=wave;
   // If the render quantum changed between channels, sample both again
   // together. Never compare inputs measured at different instants.
   for(let attempt=0;attempt<2;attempt++){
    time=ctx.currentTime;
    for(let ch=0;ch<2;ch++){
     wave.input.channels[ch].getFloatTimeDomainData(result.source[ch]);
     wave.filtered.channels[ch].getFloatTimeDomainData(result.filtered[ch]);
    }
    if(ctx.currentTime===time)break;
    if(attempt)return null;
   }
   result.endSample=Math.round(time*ctx.sampleRate);
   result.mode=monitorMode;result.band=band;
   return result;
  }
  let binMap;
  function measure(linear=false){
   if(!binMap)binMap=Int16Array.from({length:2048},(_,j)=>Math.floor(8*Math.log2(j*ctx.sampleRate/4096/32)));
   if(!meter)meter=[input,output].map(port=>{
    // Match the speaker layout without changing the audible path. A
    // splitter alone zero-fills R for mono, shifting the reading by 3 dB.
    const stereo=ctx.createGain();stereo.channelCountMode='explicit';stereo.channelCount=2;
    const split=ctx.createChannelSplitter(2);port.connect(stereo).connect(split);
    const channels=[0,1].map(i=>{
     const node=ctx.createAnalyser();node.fftSize=4096;node.smoothingTimeConstant=0;
     split.connect(node,i);return {node,bins:new Float32Array(node.frequencyBinCount)};
    });
    return {stereo,split,channels,wide:new Float32Array(128),values:new Float32Array(72)};
   });
   return meter.map(({channels,values,wide})=>{
    if(linear)values=wide;
    values.fill(0);
    for(const {node,bins} of channels){
     node.getFloatFrequencyData(bins);
     // DC has no negative-frequency partner and belongs only to the linear meter.
     if(linear)values[0]+=10**(bins[0]/10)/(.3046*2);
     for(let j=1;j<bins.length;j++){
      const k=linear?j>>4:binMap[j];
      // Web Audio analyser uses Blackman and 1/N DFT scaling. One-sided
      // factor 2 cancels the mean over the two output channels.
      if(k>=0&&k<values.length)values[k]+=10**(bins[j]/10)/.3046;
     }
    }
    return values;
   });
  }
  function dispose(){
   if(disposed)return;
   disposed=true;
   disconnectWave();wave=null;
   if(tone){tone.osc.stop();tone.osc.disconnect();tone.gain.disconnect();tone=null;}
   monitorMode=null;
   if(monitorGraph)for(const node of monitorGraph.nodes)node.disconnect();
   monitorGraph=null;
   for(const {nodes,gate} of speakers.values()){
    for(const node of nodes)node.disconnect();
    gate.disconnect();
   }
   speakers.clear();
   retire(solo);retire(roomNodes);retire(conversion);
   for(const drop of retired)drop();
   if(meter)for(const {stereo,split,channels} of meter){stereo.disconnect();split.disconnect();for(const {node} of channels)node.disconnect();}
   for(const {nodes} of toneStages)for(const node of nodes)node.disconnect();
   for(const node of [input,original,wetPath,headroom,guard,clip,clippedPath,through,effectsInput,echoMix,echoReturn,...echoNodes,
    stem,direct,soloBus,mix,trim,dry,send,...filters,output])node.disconnect();
  }
  return {input,output,apply,monitor,sweep,measure,readWave,dispose,rate:ctx.sampleRate,prepare:()=>prepare(ctx),
   get settings(){return current;},get monitorMode(){return monitorMode;},get comparing(){return compareOriginal;}};

 }
 window.RepriseAudio={create,fresh,rooms,centers};
})();
