// Mono analysis tap. The audio graph's playback path never goes through this node.
class LiveAnalysis extends AudioWorkletProcessor {
 constructor({processorOptions:{size}}){
  super();
  this.ring=new Float32Array(size);
  this.head=0;
  this.sequence=0;
  this.until=sampleRate/60;
  this.free=[new Float32Array(size),new Float32Array(size)];
  this.port.onmessage=({data})=>this.free.push(data);
 }
 process(inputs){
  const input=inputs[0][0];
  if(!input)return false;
  const ring=this.ring,mask=ring.length-1;
  let head=this.head;
  for(let i=0;i<input.length;i++){
   ring[head]=input[i];
   head=(head+1)&mask;
  }
  this.head=head;
  this.until-=input.length;
  if(this.until>0)return true;
  this.until+=sampleRate/60;
  this.sequence++;
  // A slow UI can hold both slots. Keep recording but skip publication
  // until a slot is returned, then deliver the latest window only.
  const wave=this.free.pop();
  if(!wave)return true;
  let power=0,peak=0;
  for(let i=0;i<ring.length;i++){
   const value=ring[(head+i)&mask];
   wave[i]=value;
   power+=value*value;peak=Math.max(peak,Math.abs(value));
  }
  const rms=Math.sqrt(power/ring.length);
  const inputLevel={rms,peak,rmsDb:20*Math.log10(Math.max(1e-6,rms)),crestDb:rms?20*Math.log10(peak/rms):0};
  this.port.postMessage({wave,inputLevel,sequence:this.sequence,time:currentTime+input.length/sampleRate},[wave.buffer]);
  return true;
 }
}
registerProcessor('putsputs-live-analysis',LiveAnalysis);
