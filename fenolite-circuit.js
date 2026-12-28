// Single-sided board, mm. +X points up, +Y is the left channel on the front.
(function(root){
 const scale=[-20,-10,-7,-5,-3,-1,0,1,2,3,4,5];
 const channels=['L','R'],branches=[],traces=[],pads=[],controllers=[];
 const pad=(x,y,net)=>{const p={x,y,net};pads.push(p);return p};
 const power=pad(-47,0,'+5V'),ground=pad(-51,-4,'GND');
 const path=(net,width,...points)=>{
  const xy=p=>Array.isArray(p)?p:[p.x,p.y];
  for(let j=1;j<points.length;j++)traces.push({net,width,points:[xy(points[j-1]),xy(points[j])]});
 };
 path('+5V',1.4,power,[46,0]);
 path('GND',1.15,[-51,-52],[-51,52]);
 // ATmega328P-PU, 28-pin PDIP, internal RC oscillator. PB6/PB7 are GPIO.
 const outputs=[2,3,4,5,6,9,10,11,12,13,14,15];
 const portBit={2:0,3:1,4:2,5:3,6:4,9:14,10:15,11:5,12:6,13:7,14:8,15:9};
 for(const [k,ch] of channels.entries()){
  // Rotate the complete footprint for R. Pin numbering must never be mirrored.
  const s=k?-1:1,point=(x,y)=>[s*x,s*y],hole=(x,y,net)=>pad(s*x,s*y,net);
  const wire=(net,w,...pts)=>path(net,w,...pts.map(([x,y])=>point(x,y)));
  const avcc='AVCC'+ch,adc='ADC'+ch,ref='REF'+ch,rst='RST'+ch;
  const pins=[null],parts=[];
  const nets={1:rst,7:'+5V',8:'GND',20:avcc,21:ref,22:'GND',23:adc};
  const tag=i=>ch+(i+1);
  const order=i=>k?11-i:i;
  outputs.forEach((pin,j)=>nets[pin]='OUT'+tag(order(j)));
  for(let n=1;n<=28;n++){
   const x=-20.32+(n<=14?n-1:28-n)*2.54;
   pins[n]=hole(x,n<=14?30:37.62,nets[n]??'NC'+ch+n);
  }
  for(let i=0;i<12;i++){
   const x=(i-5.5)*7.62,j=order(i),pin=outputs[j],out=pins[pin];
   const a=pad(x,s*2.93,'+5V'),c=pad(x,s*5.47,'K'+tag(i));
   const r1=pad(x,s*8.70,c.net),r2=pad(x,s*18.86,out.net);
   branches.push({id:12*k+i,k,i,x,y:s*4.2,s,tag:tag(i),a,c,r1,r2,out,ohms:470,pin,
    color:i<7?0:i<10?1:2,threshold:scale[i]});
   path('+5V',.94,[x,0],a);
   path(c.net,.9,c,r1);
   const lane=s*(20.45+1.49*(j<6?5-j:j-6));
   if(pin===15)path(out.net,.7,r2,[x,lane],[s*16,lane],[s*16,out.y],out);
   else path(out.net,.7,r2,[x,lane],[out.x,lane],out);
  }
  const part=(kind,x,y,u,v,first,last)=>parts.push({kind,a:hole(x,y,first),b:hole(u,v,last)});
  part('10k',-33,30,-22.84,30,'+5V',rst);
  part('10k',-21,40.5,-10.84,40.5,'+5V',adc);
  part('10k',-21,44,-10.84,44,'GND',adc);
  part('10u',-13.38,48,-10.84,48,ch,adc);
  part('100n',-2.54,41,-2.54,46.08,ref,'GND');
  part('100n',1,41,1,46.08,avcc,'GND');
  part('10uH',5,41,15.16,41,avcc,'+5V');
  part('47u',28,41,28,44.5,'+5V','GND');
  // A small 100 nF ceramic is soldered directly across pins 7 and 8 underneath.
  parts.push({kind:'bypass',a:pins[7],b:pins[8]});
  const input=hole(-19,48,ch),shield=hole(-22.5,48,'GND');
  wire('+5V',1.05,[-46,0],[-46,33],[-5.08,33],[-5.08,30]);
  wire('+5V',.78,[-33,30],[-33,33]);
  wire(rst,.68,[-22.84,30],[-20.32,30]);
  wire('+5V',.76,[-23,33],[-23,40.5],[-21,40.5]);
  wire('GND',1,[-2.54,30],[-2.54,35],[-5.08,35],[-5.08,52]);
  wire('GND',1.1,[-51,52],[51,52]);
  wire('GND',.75,[-21,44],[-25,44],[-25,52]);
  wire('GND',.75,[-22.5,48],[-22.5,52]);
  wire(ch,.7,[-19,48],[-13.38,48]);
  wire(adc,.68,[-10.84,48],[-10.84,40.5],[-7.62,40.5],[-7.62,37.62]);
  wire(ref,.72,[-2.54,37.62],[-2.54,41]);
  wire('+5V',1.04,[46,0],[46,41],[15.16,41]);
  wire(avcc,.84,[5,41],[0,41],[0,37.62]);
  for(const x of [-2.54,1,28])wire('GND',.9,[x,x===28?44.5:46.08],[x,52]);
  controllers.push({s,k,ch,pins,parts,input,shield});
 }
 function encode(db,dot){
  if(!Number.isFinite(db))return 0;
  let mask=0;
  for(let i=0;i<12&&db>=scale[i];i++)mask=dot?1<<i:mask|1<<i;
  return mask;
 }
 // PORTD in the low byte, PORTB in the high byte. 0 sinks LED current.
 const pinsForLevel=controllers.map(({k})=>outputs.map((_,i)=>portBit[outputs[k?11-i:i]]));
 function drive(left,right,ports){
  let mask=0;
  for(let k=0;k<2;k++){
   const levels=k?right:left;
   let port=0xffff;
   for(let i=0;i<12;i++)if(levels&(1<<i))port&=~(1<<pinsForLevel[k][i]);
   if(ports)ports[k]=port;
   for(let i=12*k;i<12*k+12;i++){
    const b=branches[i];
    if(!(port&(1<<portBit[b.pin])))mask|=1<<b.id;
   }
  }
  return mask;
 }
 function detector(ports){
  const avg=[0,0],peak=[0,0],values=[0,0];
  return function read(a,o,dt){
   const player=root.avsPlayer;
   const mute=a.audioMode==='silence'||(a.audioMode==='live'&&player?.isPaused&&(player.sequenceTrack||player.currentStation));
   const stereo=a.stereo?.available?a.stereo:null;
   const dot=!!o.ledMode;
   // Only the app's quiet synthetic demo needs input trim. Never scale a
   // local or remote recording with the demo calibration.
   const inputGain=stereo?(a.stereoInputGain??1):a.audioMode==='demo'?2.35:1;
   for(let k=0;k<2;k++){
    const channel=stereo?.[k?'right':'left'];
    const wave=channel?.waveform??(!stereo?a.waveform:null);
    let power=0,sum=0,max=0;
    if(!mute&&wave?.length){
     for(let i=0;i<wave.length;i++){
      const v=Math.abs(wave[i]);power+=v*v;sum+=v;if(v>max)max=v;
     }
    }
    const rms=power?Math.sqrt(power/wave.length):0;
    const level=mute?0:Math.max(0,stereo?channel?.rms??rms:a.level??rms);
    const mean=rms?sum/wave.length*Math.PI/(2*Math.SQRT2)*level/rms:level;
    const crest=mute?0:channel?.peak!=null?channel.peak/Math.SQRT2:rms?max/Math.SQRT2*level/rms:level;
    if(dt>0){
     avg[k]+=(mean-avg[k])*-Math.expm1(-dt/(mean>avg[k] ? .029 : .145));
     peak[k]=Math.max(crest,peak[k]*Math.exp(-4.2*dt));
    }
    const value=(dot?avg[k]:peak[k])*(o.ledGain??1.4)*inputGain;
    const db=value>0?20*Math.log10(value/.35):-Infinity;
    // 48 samples per 1 kHz cycle give a −0.0124 dB bias for a
    // zero-phase rectified sine. Allow 0.02 dB on rectified averages only.
    values[k]=encode(o.ledTest?(o.ledDb??3):db+(dot&&wave?.length ? .02 : 1e-6),dot);
   }
   return drive(values[0],values[1],ports);
  };
 }
 root.FenoliteCircuit={power,ground,branches,traces,pads,controllers,scale,encode,drive,detector};
})(globalThis);
