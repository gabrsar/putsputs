// Keep the native analysers wired for FFT, stereo and immediate fallback.
// Returning a slot only after the new packet arrives keeps memory bounded.
function createLiveAnalysis(signal){
 const version=new URL(document.currentScript.src).search;
 let current,loading,failed=false;
 function stop(){
  const tap=current;
  current=null;
  signal.audioBackend='analyser';
  signal.workletSequence=signal.workletSkipped=0;
  signal.workletAgeMs=undefined;
  if(!tap?.node)return;
  tap.node.port.onmessage=null;
  tap.node.onprocessorerror=null;
  try{tap.source.disconnect(tap.node);}catch{}
  tap.node.port.close();
  tap.node.disconnect();
 }
 function fail(tap){
  if(tap!==current)return;
  failed=true;
  stop();
 }
 async function start(ctx,tap){
  try{
   loading??=ctx.audioWorklet.addModule('./analysis-worklet.js'+version);
   await loading;
   if(tap!==current)return;
   const node=tap.node=new AudioWorkletNode(ctx,'putsputs-live-analysis',{
    numberOfInputs:1,numberOfOutputs:0,channelCount:1,channelCountMode:'explicit',
    processorOptions:{size:tap.size}
   });
   node.onprocessorerror=()=>fail(tap);
   node.port.onmessage=({data})=>{
    if(tap!==current)return;
    const previous=tap.packet;
    tap.packet=data;
    if(previous){
     signal.workletSkipped+=data.sequence-previous.sequence-1;
     node.port.postMessage(previous.wave,[previous.wave.buffer]);
    }
   };
   tap.source.connect(node);
  }catch{fail(tap);}
 }
 function read(ctx,source,wave){
  if(failed||!ctx.audioWorklet||typeof AudioWorkletNode!=='function')return;
  if(!current||current.source!==source||current.size!==wave.length){
   stop();
   current={source,size:wave.length};
   start(ctx,current);
  }
  const packet=current?.packet;
  if(!packet)return;
  const age=Math.max(0,ctx.currentTime-packet.time);
  signal.workletAgeMs=age*1000;
  if(age>.05){signal.audioBackend='analyser';return;}
  wave.set(packet.wave);
  signal.audioBackend='worklet';
  signal.workletSequence=packet.sequence;
  return packet.inputLevel;
 }
 stop();
 return {stop,read};
}
