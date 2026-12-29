// Synthetic calibration pulses. Output PCM16 WAV and sample-accurate onset times.
const fs=require('node:fs'),path=require('node:path');
function generate(dir){
 fs.mkdirSync(dir,{recursive:true});
 const cases=[];
 for(const [name,bpm,rate,offset,duration] of [['clique',120,48000,.25,.004],['grave',90,44100,.137,.105],['agudo',150,48000,.073,.012]]){
  const length=18*rate,wav=Buffer.alloc(44+2*length),onsets=[];
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  [16,1,1,rate,rate*2,2,16].forEach((v,i)=>wav.writeUIntLE(v,[16,20,22,24,28,32,34][i],[4,2,2,4,4,2,2][i]));
  wav.write('data',36);wav.writeUInt32LE(length*2,40);
  let seed=1;
  for(let k=0;;k++){
   const start=Math.round((offset+k*60/bpm)*rate);
   if(start>=length)break;
   onsets.push(start/rate);
   for(let i=0;i<duration*rate&&start+i<length;i++){
    const t=i/rate;
    seed=Math.imul(seed,1664525)+1013904223|0;
    const signal=name==='clique'?seed/2147483648:name==='grave'?Math.sin(2*Math.PI*85*t):Math.sin(2*Math.PI*4200*t);
    wav.writeInt16LE(Math.round(signal*18500*Math.exp(-5*t/duration)),44+2*(start+i));
   }
  }
  const file=name+'-'+bpm+'.wav';
  fs.writeFileSync(path.join(dir,file),wav);
  cases.push({file,bpm,rate,onsets});
 }
 fs.writeFileSync(path.join(dir,'referencia.json'),JSON.stringify(cases,null,2));
 return cases;
}
module.exports=generate;
if(require.main===module)generate(process.argv[2]||'sinais-bpm');
