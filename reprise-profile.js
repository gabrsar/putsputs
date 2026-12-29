// Shared, renderer-independent timeline. The same file is the dedicated DSP worker.
(() => {
 'use strict';
 const N=4096,H=1024,B=72,spectrumRows=288,low=32,high=16384;
 // Frequency landmarks are measured on the original DFT bins. Splitting
 // a coarse display band proportionally would bias narrow ranges.
 const landmarks=[[48,112],[144,320],[1000,4100],[5500,12200]];
 const worker=typeof importScripts==='function';
 const script=globalThis.document?.currentScript?.src;
 const spectralFloor=1e-10; // −100 dBFS in the measured band. Ignore numerical residue.
 const db=p=>p>0?10*Math.log10(p):-Infinity;
 const freq=b=>low*2**(b/8);
 const fields=['power','ll','lr','rr','bass','spectral','weighted','flux'];
 const empty=()=>({power:0,ll:0,lr:0,rr:0,bass:0,spectral:0,weighted:0,flux:0,
  peak:0,seconds:0,bands:new Float32Array(B),events:0,stereo:true});
 function add(out,row,seconds){
  if(!(seconds>0))return;
  out.seconds+=seconds;
  out.power+=row.power*seconds;
  out.ll+=row.ll*seconds;out.lr+=row.lr*seconds;out.rr+=row.rr*seconds;
  out.bass+=row.bass*seconds;out.spectral+=row.spectral*seconds;
  out.weighted+=row.weighted*seconds;out.flux+=row.flux*seconds;
  for(let i=0;i<B;i++)out.bands[i]+=row.bands[i]*seconds;
  out.stereo&&=row.stereo;
  out.peak=Math.max(out.peak,row.peak);
  out.events+=row.events;
 }
 function finish(out){
  if(!out.seconds)return null;
  for(const key of fields)out[key]/=out.seconds;
  for(let i=0;i<B;i++)out.bands[i]/=out.seconds;
  return out;
 }
 function describe(row){
  if(!row)return null;
  const {ll,rr,lr,power,peak,stereo,spectral,weighted,bass}=row;
  const side=stereo&&ll+rr>0?Math.max(0,Math.min(1,.5-lr/(ll+rr))):null;
  return {rmsDb:db(power),peakDb:db(peak*peak),crest:power?db(peak*peak/power):null,
   centroid:spectral>spectralFloor?weighted/spectral:null,bass:spectral>spectralFloor?bass/spectral:null,
   side,monoDb:side==null?null:db(1-side),correlation:stereo&&ll*rr>0?Math.max(-1,Math.min(1,lr/Math.sqrt(ll*rr))):null};
 }
 class Profile {
  constructor(rate,origin='pcm',duration=null){
   this.rate=rate;this.origin=origin;this.duration=duration;this.rows=[];this.end=0;
   this.version=1;this.revision=0;this.complete=false;
  }
  append(rows){
   if(!rows.length)return;
   this.rows.push(...rows);this.end=rows.at(-1).end;this.revision++;
   // Preserve at least a minute of native hops even on high-rate devices.
   if(this.duration==null&&this.rows.length>4096+Math.max(4096,Math.ceil(60*this.rate/H))){
    // Keep a fine tail, progressively integrate older contiguous cells.
    const head=this.rows.splice(0,4096),packed=[];
    for(let i=0;i<head.length;i++){
     const x=head[i],y=head[i+1];
     if(y&&x.end===y.start&&y.end-x.start<.26){
      const r=empty();add(r,x,x.seconds);add(r,y,y.seconds);
      packed.push({...finish(r),start:x.start,end:y.end});i++;
     }else packed.push(x);
    }
    this.rows.unshift(...packed.slice(-3072));
   }
  }
  query(start,end,count=1){
   if(!(end>start)||!Number.isInteger(count)||count<1||count>16384)throw RangeError('Invalid profile range');
   const step=(end-start)/count,cells=[],rows=this.rows;
   let k=0;
   while(k<rows.length&&rows[k].end<=start)k++;
   for(let i=0;i<count;i++){
    const from=start+i*step,to=from+step,out=empty();
    while(k<rows.length&&rows[k].end<=from)k++;
    for(let j=k;j<rows.length&&rows[j].start<to;j++){
     const row=rows[j];add(out,row,Math.min(to,row.end)-Math.max(from,row.start));
    }
    cells.push(finish(out));
   }
   return {version:this.version,origin:this.origin,start,end,step,rate:this.rate,window:N,hop:H,
    lookahead:(N+H)/2/this.rate,edgePolicy:'hop-weighted display',provisional:!this.complete,units:'seconds, mean square FS, sample peak FS, Hz',
    coverage:cells.reduce((s,r)=>s+(r?.seconds||0),0)/(end-start),cells};
  }
 }

 // Interpolate below one FFT bin. Above it, integrate fractional bin
 // coverage. Display gain and the floor are shared by both resolutions.
 function spectrumPower(sum,lo,hi){
  if(hi<=lo)return 0;
  if(hi-lo<1){
   const center=Math.min(sum.length-1,(lo+hi-1)/2),i=Math.floor(center);
   return sum[i]+((sum[i+1]??0)-sum[i])*(center-i);
  }
  let power=0;
  for(let i=Math.floor(lo);i<hi;i++)
   power+=sum[i]*(Math.min(i+1,hi)-Math.max(i,lo));
  return power;
 }
 function spectrumAlpha(power){
  const level=Math.max(0,Math.min(1,(db(power)+82)/68));
  return 198*level*level;
 }


 // Whole-hop RMS and sample peaks. Spectra use a longer window centred
 // on the same hop. A gap flushes overlap and resets all onset history.
 class Analyzer {
  spectrogram(edges){
   const alpha=new Uint8ClampedArray(spectrumRows);
   for(let j=0;j<spectrumRows;j++)alpha[j]=spectrumAlpha(spectrumPower(this.sum,edges[j],edges[j+1]));
   return alpha;
  }
  constructor(rate,fft){
   this.rate=rate;this.long=fft(N);this.short=fft(H);
   this.re=new Float64Array(N/2);this.im=this.re.slice();this.fft=new Float64Array(N/2+1);
   this.bin=new Int16Array(N/2+1);
   for(let i=0;i<=N/2;i++){
    const hz=i*rate/N;
    this.bin[i]=hz>=low&&hz<high?Math.floor(8*Math.log2(hz/low)):-1;
   }
   // Frequency edges in FFT-bin coordinates, with bin i centered at i+.5.
   this.edges=Float64Array.from({length:spectrumRows+1},(_,j)=>
    Math.min(N/2+1,low*(high/low)**(j/spectrumRows)*N/rate+.5));
   this.linearEdges=Float64Array.from({length:spectrumRows+1},(_,j)=>
    Math.min(N/2+1,(low+(high-low)*j/spectrumRows)*N/rate+.5));
   this.bounds=landmarks.map(pair=>pair.map(hz=>Math.min(N/2+1,Math.ceil(hz*N/rate))));
   this.rings=[new Float32Array(N),new Float32Array(N)];
   this.sum=new Float64Array(N/2+1);
   this.complex=[new Float64Array(N+2),new Float64Array(N+2)];
   this.leftPower=this.sum.slice();
   this.previous=new Float64Array(H/2+1);this.before=this.previous.slice();
   this.expected=null;this.reset();
  }
  reset(){
   for(const r of this.rings)r.fill(0);
   this.previous.fill(0);this.before.fill(0);this.write=0;this.center=H/2;this.history=[];this.last=-Infinity;this.pending=null;
  }
  spectrum(size,start){
   const fn=size===N?this.long:this.short;
   for(let c=0;c<this.channels;c++){
    // Short DFTs use a contiguous H-sample slice of the larger ring.
    const r=this.rings[c];
    if(size===H){
     const offset=start&(N-1);
     if(offset+H<=N)fn(r.subarray(offset,offset+H),0,this.re,this.im,this.fft);
     else{
      const buf=this.scratch??=new Float32Array(H);
      for(let j=0;j<H;j++)buf[j]=r[(start+j)&(N-1)];
      fn(buf,0,this.re,this.im,this.fft);
     }
    }else{
     fn(r,start,this.re,this.im,this.fft,this.channels===2?this.complex[c]:null);
     if(c===0&&this.channels===2)this.leftPower.set(this.fft);
    }
    for(let i=0;i<=size/2;i++)this.sum[i]=(c?this.sum[i]:0)+this.fft[i]/this.channels;
   }
  }
  // Three-point Hann interpolation (see REPRISE.md). Classify the
  // local peak, not each FFT bin. Four complete octave groups, C4 to B7.
  chroma(spectral){
   const result=new Float32Array(12),p=this.sum;
   const last=Math.min(N/2-2,Math.ceil(4100*N/this.rate));
   for(let k=Math.max(2,Math.floor(250*N/this.rate));k<=last;k++){
    const center=p[k],left=p[k-1],right=p[k+1];
    if(center<=left||center<right||center<spectral*.001||center<1e-12)continue;
    const a=Math.sqrt(left),b=Math.sqrt(center),c=Math.sqrt(right);
    const hz=(k+2*(c-a)/(a+2*b+c))*this.rate/N;
    const semitone=Math.round(12*Math.log2(hz/440));
    if(semitone< -9||semitone>38)continue;
    // Assign a shared valley only once across peaks two bins apart.
    const power=center+left*(p[k-2]>left?.5:1)+right*(p[k+2]>right?.5:1);
    result[(semitone+12)%12]+=power;
   }
   return result;
  }
  cell(length){
   const row=empty(),at=this.center-H/2;
   row.start=(this.base+at)/this.rate;row.end=(this.base+at+length)/this.rate;
   row.seconds=length/this.rate;row.stereo=this.channels===2;
   if(this.rate/2<high)row.nyquist=this.rate/2;
   const [L,R]=this.rings;
   // Keep the signed peak per eight PCM samples for the oscilloscope.
   // The lens inspects the first 0.5 ms of a hop at native resolution.
   // One extra sample bounds interpolation at the right edge.
   row.lens=new Float32Array(Math.min(length,Math.ceil(this.rate/2000)+1));
   for(let j=0;j<row.lens.length;j++)row.lens[j]=L[(at+j)&(N-1)];
   row.wave=new Int8Array(Math.ceil(length/8));
   let sample=0;
   for(let i=at;i<at+length;i++){
    const l=L[i&(N-1)],r=row.stereo?R[i&(N-1)]:l;
    const loud=Math.abs(l)>=Math.abs(r)?l:r;
    if(Math.abs(loud)>Math.abs(sample))sample=loud;
    if(((i-at)&7)===7||i===at+length-1){
     row.wave[(i-at)>>3]=Math.round(Math.max(-1,Math.min(1,sample))*127);
     sample=0;
    }
    row.ll+=l*l;row.rr+=r*r;row.lr+=l*r;row.peak=Math.max(row.peak,Math.abs(l),Math.abs(r));
   }
   row.ll/=length;row.rr/=length;row.lr/=length;row.power=(row.ll+row.rr)/2;
   this.spectrum(N,this.center-N/2);
   row.spectrogram=this.spectrogram(this.edges);
   row.linearSpectrogram=this.spectrogram(this.linearEdges);
   // E, Side, D and Mid. Combine the complex FFTs before taking power,
   // so the last two derived spectra retain interference between channels.
   if(row.stereo)row.spatial=new Float32Array(4*B);
   let strongest=spectralFloor;
   row.peakHz=null;
   const peaks=[spectralFloor,spectralFloor,spectralFloor];
   row.driverHz=[0,0,0];
   for(let i=0;i<this.sum.length;i++){
    const band=this.bin[i];if(band<0)continue;
    const v=this.sum[i],hz=i*this.rate/N;
    const driver=hz<250?0:hz<2048?1:2;
    if(v>peaks[driver]){peaks[driver]=v;row.driverHz[driver]=hz;}
    if(v>strongest){strongest=v;row.peakHz=hz;}
    if(row.stereo){
     const k=i*2,l=this.complex[0],r=this.complex[1];
     const sr=l[k]-r[k],si=l[k+1]-r[k+1],mr=l[k]+r[k],mi=l[k+1]+r[k+1];
     // One-sided synthesis coefficients, Hann mean square 3/8, (E ± D)/2.
     const norm=(i===N/2?2:1)/3;
     row.spatial[band]+=this.leftPower[i];
     row.spatial[B+band]+=(sr*sr+si*si)*norm;
     row.spatial[2*B+band]+=this.fft[i];
     row.spatial[3*B+band]+=(mr*mr+mi*mi)*norm;
    }
    row.bands[band]+=v;row.spectral+=v;row.weighted+=v*hz;
    if(hz<250)row.bass+=v;
   }
   row.chroma=this.chroma(row.spectral);
   row.landmarks=new Float32Array(landmarks.length);
   for(let k=0;k<this.bounds.length;k++){
    const [lo,hi]=this.bounds[k];let power=0;
    for(let i=lo;i<hi;i++)power+=this.sum[i];
    row.landmarks[k]=power;
   }
   // Two 50%-overlapped windows straddle the hop centre. An impulse
   // on the boundary is visible in both. Keep the stronger positive flux.
   for(const offset of [-H/4,H/4]){
    this.spectrum(H,at+offset);
    let flux=0;
    for(let i=1;i<=H/2;i++){
     const v=Math.log1p(1000*Math.sqrt(this.sum[i]));
     flux+=Math.max(0,v-this.before[i]);this.before[i]=this.previous[i];this.previous[i]=v;
    }
    row.flux=Math.max(row.flux,flux/(H/2));
   }
   if(row.power<1e-12)row.flux=0;
   const prev=this.pending,h=this.history;
   if(prev&&h.length>=5&&prev.start-this.last>.075&&prev.flux>row.flux&&prev.flux>=h.at(-2)){
    const sorted=h.slice(0,-1).sort((a,b)=>a-b),med=sorted[sorted.length>>1];
    if(prev.flux>med*1.8+.025&&prev.power>1e-9){prev.events=1;this.last=prev.start;}
   }
   h.push(row.flux);if(h.length>25)h.shift();
   this.pending=row;this.center+=H;
   return prev;
  }
  push({samples,left,right,start},final=false){
   const stereo=!!(left&&right),L=stereo?left:samples,count=L.length,rows=[];
   if(start!==this.expected||this.channels!==(stereo?2:1)){
    if(this.expected!=null){
     const empty=new Float32Array(0);
     rows.push(...this.push({start:this.expected,samples:empty,left:empty,right:this.channels===2?empty:null},true));
    }
    this.reset();this.base=start;this.channels=stereo?2:1;
   }
   this.expected=start+count;
   const limit=this.write+count;
   for(let i=0;i<count+(final?N/2+H/2:0);i++){
    const index=this.write++&(N-1);
    this.rings[0][index]=i<count?L[i]:0;
    if(stereo)this.rings[1][index]=i<count?right[i]:0;
    if(this.write===this.center+N/2&&this.center-H/2<limit){
     const r=this.cell(Math.min(H,limit-this.center+H/2));if(r)rows.push(r);
    }
   }
   if(final){if(this.pending)rows.push(this.pending);this.pending=null;this.expected=null;}
   return rows;
  }
 }


 // A centred FFT and onset confirmation require context after the hop.
 // Rebase only the history visible across a file loop. Keep PCM-derived
 // arrays shared and leave the canonical rows and cumulative totals alone.
 function loopWindow(profile,span=30){
  const {rows,rate,end}=profile;
  if(!profile.complete||!profile.duration||!rows.length)return null;
  let i=rows.length,j=0;
  while(i&&rows[i-1].end>=end-span-H/rate)i--;
  while(j<rows.length&&rows[j].start<=span+H/rate)j++;
  const tail=rows.slice(i).map(row=>({...row,start:row.start-end,end:row.end-end}));
  return {rate,rows:tail.concat(rows.slice(0,j))};
 }
 // The live tail already includes this delay. Hold decoded files back too.
 function observedTime(profile,time){
  return profile.duration==null?time:time-(N+H)/2/profile.rate;
 }
 // 'time' here is the last allowed hop end, in analysis coordinates.
 function anatomy(profile,time,span=5,since=0){
  const list=profile.rows;
  let l=0,r=list.length;
  while(l<r){
   const m=(l+r)>>>1;
   if(list[m].end<=time+1e-9)l=m+1;else r=m;
  }
  // Match the endpoint tolerance when subtracting an exact number of hops.
  const end=l,first=Math.max(since,time-span-1e-9);
  while(l>0&&list[l-1].start>=first&&
    (l===end||list[l-1].end===list[l].start)&&list[l-1].seconds<=H/profile.rate+1e-8)l--;
  const rows=list.slice(l,end);
  if(!rows.length||time-rows.at(-1).end>H/profile.rate+1e-6)return null;
  return statistics(rows);
 }
 // At low frequencies a display band can be narrower than one FFT bin.
 // Merge those gaps into a neighbouring bar without repeating any power.
 function stereoBands(rate){
  const bars=[];
  let from=0;
  for(let i=1;i<=B;i++){
   if(Math.ceil(freq(i)*N/rate)<=Math.ceil(freq(from)*N/rate))continue;
   bars.push({from,to:i});from=i;
  }
  if(bars.length)bars[bars.length-1].to=B;
  return bars;
 }
 function stereoSpectrum(frame,out=new Float64Array(4*B)){
  out.fill(0);
  let duration=0;
  for(let i=frame.rows.length-1;i>=0&&duration<.25;i--){
   const row=frame.rows[i];
   if(!row.spatial)break;
   const dt=Math.min(row.seconds,.25-duration);
   for(let j=0;j<out.length;j++)out[j]+=row.spatial[j]*dt;
   duration+=dt;
  }
  if(duration)for(let j=0;j<out.length;j++)out[j]/=duration;
  return out;
 }
 // Short overlapping RMS windows show changes hidden by the interval mean.
 // Integrate on hop boundaries, including both channel powers and their product.
 function stereoTrace(frame){
  const points=[];
  if(!frame?.mix.stereo||frame.quiet)return {points,kind:frame?.quiet?'quiet':'mono'};
  const {rows,mix}=frame;
  let ll=0,rr=0,lr=0,duration=0,left=0,lastTick=-1;
  const floor=Math.max(1e-8,mix.power*1e-4);
  for(let i=0;i<rows.length;i++){
   const r=rows[i],dt=r.seconds;
   ll+=dt*r.ll;rr+=dt*r.rr;lr+=dt*r.lr;duration+=dt;
   while(left<i&&duration-rows[left].seconds>=.25){
    const old=rows[left++],s=old.seconds;
    ll-=old.ll*s;rr-=old.rr*s;lr-=old.lr*s;duration-=s;
   }
   // Anchor the sampling grid to source time instead of the scrolling viewport.
   const tick=Math.floor(r.end*20);
   if(duration<.25||tick===lastTick)continue;
   lastTick=tick;
   const p=(ll+rr)/(2*duration);
   points.push({time:r.end,...(p>=floor?{
    balance:(rr-ll)/(rr+ll),
    side:Math.min(1,Math.max(0,.5-lr/(ll+rr))),
    correlation:Math.min(ll,rr)/duration>1e-10?Math.max(-1,Math.min(1,lr/Math.sqrt(ll*rr))):null
   }:{side:null,balance:null,correlation:null})});
  }
  const active=points.filter(x=>x.side!=null);
  const hasBoth=active.length>=12&&active.filter(x=>x.balance<-.333).length>=4&&active.filter(x=>x.balance>.333).length>=4;
  const sorted=active.map(x=>x.side).sort((a,b)=>a-b);
  const spread=active.length>=12?sorted[Math.floor(.9*(sorted.length-1))]-sorted[Math.floor(.1*(sorted.length-1))]:null;
  const kind=frame.side==null||mix.power<floor?'quiet':
   Math.min(mix.ll,mix.rr)===0?(mix.ll?'left':'right'):
   frame.side>.9999?'opposite':frame.side>.5?'cancel':
   hasBoth?'moving':spread>=.15?'variable':
   frame.side<.0001?'same':frame.side<.03?'close':
   mix.ll>2*mix.rr?'leanLeft':mix.rr>2*mix.ll?'leanRight':'mixed';
  return {points,kind,spread};
 }
 function statistics(rows){
  if(!rows.length)return null;
  const mix=empty(),pitch=new Float64Array(12),attacks=[];
  const portions=new Float64Array(landmarks.length);
  let top=0;
  for(const x of rows){
   add(mix,x,x.seconds);
   for(let i=0;i<12;i++)pitch[i]+=x.chroma[i]*x.seconds;
   if(x.landmarks)for(let i=0;i<portions.length;i++)portions[i]+=x.landmarks[i]*x.seconds;
   if(x.events)attacks.push(x.start+x.seconds/2);
   for(let i=48;i<B;i++)top+=x.bands[i]*x.seconds;
  }
  const seconds=mix.seconds;
  finish(mix);
  const {spectral,bass}=mix;
  const sum=pitch.reduce((s,v)=>s+v,0);
  const enough=sum>seconds*1e-9&&sum>spectral*seconds*.01;
  const shares=spectral>spectralFloor?[bass/spectral,Math.max(0,1-(bass+top/seconds)/spectral),top/(spectral*seconds)]:null;
  const intervals=attacks.slice(1).map((x,i)=>x-attacks[i]).sort((a,b)=>a-b);
  const half=intervals.length>>1;
  const median=intervals.length?(intervals[half]+intervals[(intervals.length-1)>>1])/2:null;
  let rolloff85=null;
  if(spectral>spectralFloor){
   let cumulative=0;
   for(let b=0;b<B;b++){
    cumulative+=mix.bands[b];
    if(cumulative>=.85*spectral){rolloff85=Math.min(freq(b+1),rows[0].nyquist??high);break;}
   }
  }
  return {rolloff85,rate:attacks.length/seconds,start:rows[0].start,end:rows.at(-1).end,seconds,rows,mix,...describe(mix),
   portions:spectral>spectralFloor&&rows[0].landmarks?Array.from(portions,p=>p/(seconds*spectral)):null,
   shares,attacks,median,pitch:enough?Array.from(pitch,x=>x/sum):null,
   quiet:mix.power<1e-10};
 }

 // The BPM view resamples only the visible time span. The analysis hops,
 // onset detector and shared rhythm clock remain independent of this grid.
 class SpectrumDetail {
  constructor(rate,fft,file){
   this.rate=rate;this.fft=fft;this.file=file;
   this.start=this.end=0;
  }
  append({start,samples,left,right}){
   const channels=right?[left,right]:[samples],size=this.rate*7;
   if(this.ring?.length!==channels.length||this.end!==start){
    this.start=start;
    this.ring=channels.map(()=>new Float32Array(size));
   }
   this.end=start+channels[0].length;
   this.start=Math.max(this.start,this.end-size);
   const from=Math.max(start,this.start),offset=from%size;
   for(let c=0;c<channels.length;c++){
    const input=channels[c].subarray(from-start),n=Math.min(size-offset,input.length);
    this.ring[c].set(input.subarray(0,n),offset);
    if(n<input.length)this.ring[c].set(input.subarray(n));
   }
  }
  // Read an exact, centred window. Never stitch across a live discontinuity.
  window(size){
   const fft=this.fft(size),half=size/2;
   const pcm=new Float32Array(size),re=new Float64Array(half),im=re.slice();
   const power=new Float64Array(half+1),sum=power.slice();
   return center=>{
    const channels=this.file||this.ring;
    const start=center-half,end=center+half;
    for(let c=0;c<channels.length;c++){
     const src=channels[c],lo=Math.max(start,this.start),hi=Math.min(end,this.file?src.length:this.end);
     if(lo>start||hi<end)pcm.fill(0);
     if(hi>lo){
      const at=lo%src.length,n=Math.min(hi-lo,src.length-at);
      pcm.set(src.subarray(at,at+n),lo-start);
      if(lo+n<hi)pcm.set(src.subarray(0,hi-lo-n),lo-start+n);
     }
     fft(pcm,0,re,im,power);
     for(let i=0;i<=half;i++)sum[i]=(c?sum[i]:0)+power[i]/channels.length;
    }
    return sum;
   };
  }
  // Long windows separate bass partials. Short windows keep attacks legible.
  // In live mode the 4096-point window fits the existing PCM lookahead.
  configure(height,linear){
   this.height=height;this.linear=linear;
   const long=this.file?8192:4096,short=linear?4096:2048;
   this.bass=this.window(long);
   this.high=long===short?null:this.window(short);
   const hz=j=>linear?low+(high-low)*j/height:low*(high/low)**(j/height);
   const edge=(j,n)=>Math.min(n/2+1,hz(j)*n/this.rate+.5);
   this.cells=Array.from({length:height},(_,j)=>{
    const t=Math.min(1,Math.max(0,Math.log2(hz(j+.5)/365)*.5));
    return {a:edge(j,long),b:edge(j+1,long),c:edge(j,short),d:edge(j+1,short),mix:t*t*(3-2*t)};
   });
  }
  render({first,count,step,height,linear}){
   if(this.height!==height||this.linear!==linear)this.configure(height,linear);
   const pixels=new Uint8ClampedArray(count*height);
   for(let i=0;i<count;i++){
    let center=Math.round((first+i+.5)*step);
    if(center<0&&this.file)center+=this.file[0].length;
    const bass=this.bass(center),high=this.high?this.high(center):bass;
    for(let j=0;j<height;j++){
     const {a,b,c,d,mix}=this.cells[j];
     const lo=mix===1?0:spectrumPower(bass,a,b);
     const hi=mix===0?0:spectrumPower(high,c,d);
     pixels[i*height+j]=spectrumAlpha(lo+(hi-lo)*mix);
    }
   }
   return pixels;
  }
 }


 if(worker){
  let analyzer,detail,pending=[];
  onmessage=({data})=>{
   if(data.fftURL)importScripts(data.fftURL);
   if(data.detail){
    const start=performance.now(),alpha=detail.render(data.detail);
    const {first,count}=data.detail;
    postMessage({detail:{first,count,ms:performance.now()-start},alpha},[alpha.buffer]);
    return;
   }
   if(data.rate){
    detail=new SpectrumDetail(data.rate,AnteseAnalysis.hannFFT,data.file);
    analyzer=new Analyzer(data.rate,AnteseAnalysis.hannFFT);
    pending=[];
   }
   function process(chunk,final){
    const rows=analyzer.push(chunk,final);
    pending.push(...rows);
    if(final||pending.length>=512){
     postMessage({rows:pending,final});
     pending=[];
    }
   }
   if(data.file){
    const [left,right]=data.file;
    for(let at=0;at<left.length;at+=65536){
     const end=Math.min(left.length,at+65536);
     process({samples:left.subarray(at,end),left:left.subarray(at,end),right:right?.subarray(at,end),start:at},end===left.length);
    }
   }else if(data.chunk){
    detail.append(data.chunk);
    // Deliver every completed live hop with its acknowledgement. Batching
    // three hops made the visible spectrum wait up to 64 ms at 48 kHz.
    postMessage({ack:true,start:detail.start,rows:analyzer.push(data.chunk,false)});
   }
  };
 }
 // Match only nearby detected attacks. Each texture column represents a hop
 // centered halfway between its start and end, on both frequency scales.
 function beatColumn(rows,beat,radius){
  let lo=0,hi=rows.length;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if(rows[mid].end<beat-radius)lo=mid+1;else hi=mid;
  }
  let best=beat,distance=radius;
  for(let i=lo;i<rows.length&&rows[i].start<=beat+radius;i++){
   const row=rows[i];
   if(!row.events||!row.spectrogram)continue;
   const center=(row.start+row.end)/2,delta=Math.abs(center-beat);
   if(delta<=distance){best=center;distance=delta;}
  }
  return best;
 }
 globalThis.RepriseProfile={SpectrumDetail,beatColumn,Profile,Analyzer,landmarks,stereoBands,stereoSpectrum,stereoTrace,statistics,describe,anatomy,loopWindow,observedTime,db,freq,B,H,N,spectrumRows,
  createWorker(){
   const w=new Worker(script);
   w.postMessage({fftURL:new URL(document.querySelector('[data-preset-src^="antese-analysis.js"]').dataset.presetSrc,location.href).href});
   return w;
  }};
 if(typeof module!=='undefined')module.exports=globalThis.RepriseProfile;
})();
