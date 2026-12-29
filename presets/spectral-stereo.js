// @putsputs-native-host-v1
// Each new thread travels away from the center, retaining its channel's dynamics.
const {width:w,height:h,drawingContext:c}=p;
const model=a.presetParams?.model??0;
const size=96, duration=(a.presetParams?.weaveMemory??4.8);
const sliceHeight=h*.92;
const sliceRelief=(a.presetParams?.sliceRelief??.105);
const now=a.analysisTime??a.time;
const stereo=Boolean(a.stereo?.available&&a.stereo.left?.spectrum&&a.stereo.right?.spectrum);
if(!s.sides||s.stereo!==stereo||now<s.last){
 s.stereo=stereo;s.last=-Infinity;
 s.sides=[0,1].map(()=>({threads:[],floor:new Float32Array(size)}));
}
const capture=now-s.last>=1/24;
const elapsed=Math.min(.15,now-s.last);
if(capture)s.last=now;
c.save();
c.fillStyle='#01040b';c.fillRect(0,0,w,h);
for(let side=0;side<2;side++){
 const channel=stereo?(side?a.stereo.right:a.stereo.left):a;
 const {threads,floor}=s.sides[side];
 if(capture){
  const fft=channel.spectrum,hz=channel.binHz||23.44;
  const scale=fft instanceof Uint8Array?1/255:1;
  const values=new Float32Array(size);
  let sum=0;
  for(let i=0;i<size;i++){
   const lo=Math.max(1,Math.floor(46*340**(i/size)/hz));
   const hi=Math.min(fft.length,Math.max(lo+1,Math.ceil(46*340**((i+1)/size)/hz)));
   let energy=0;
   for(let j=lo;j<hi;j++)energy+=(fft[j]*scale)**2;
   const level=Math.min(1,Math.sqrt(energy/Math.max(1,hi-lo)));
   const attack=Math.max(0,level-floor[i]);
   floor[i]+=(level-floor[i])*(1-Math.exp(-elapsed/(a.presetParams?.stereoFloorResponse??.44)));
   values[i]=Math.min(1,level**2*.55+attack*1.6);
   sum+=values[i];
  }
  const loudness=channel.rms??channel.level??Math.sqrt(sum/size);
  const gain=Math.min(1,Math.sqrt(Math.max(0,loudness)*6));
  // Each channel takes a slightly different sheen as the thread leaves the seam.
  const sheen=.5+.5*Math.sin(now*.38+(stereo?side*1.3:0));
  if(gain>.005&&sum>.01)threads.push({born:now,values,gain,sheen});
 }
 while(threads.length&&now-threads[0].born>=duration)threads.shift();
 c.save();
 // Map frequency down the screen and the history outward on each side.
 const frequencyDirection=((model&2)!==0)?-1:1;
 c.transform(0,frequencyDirection,side?1:-1,0,w/2,(h-frequencyDirection*sliceHeight)/2);
 const dye=c.createLinearGradient(0,0,sliceHeight,0);
 dye.addColorStop(0,side?'#fe6648':'#25dca3');
 dye.addColorStop(.48,side?'#ff438a':'#21cbff');
 dye.addColorStop(1,side?'#9854ff':'#5368ff');
 c.strokeStyle=dye;c.lineJoin='round';c.lineCap='round';
 for(const thread of threads){
  const age=(now-thread.born)/duration;
  const {values,gain}=thread;
  const distance=w*.48*age;
  const strength=gain*(1-age)**1.35;
  const offset=i=>distance+w*sliceRelief*values[i]*strength;
  c.beginPath();c.moveTo(0,offset(0));
  const dx=sliceHeight/(size-1);
  for(let i=1;i<size-1;i++){
   c.quadraticCurveTo(i*dx,offset(i),(i+.5)*dx,(offset(i)+offset(i+1))*.5);
  }
  c.lineTo(sliceHeight,offset(size-1));
  const brightness=Math.sqrt(gain)*(1-age)*(.52+.48*Math.exp(-age*(a.presetParams?.stereoSheenDecay??24)));
  c.globalAlpha=brightness;
  c.lineWidth=Math.max(1.1,h*.0022);
  c.stroke();
  if(age<.06){
   const flash=brightness*(1-age/.06)**2;
   c.globalCompositeOperation='lighter';
   c.globalAlpha=flash*(.3+thread.sheen*.16);
   c.lineWidth=h*((a.presetParams?.stereoShineWidth??.007)+thread.sheen*.004);c.stroke();
   c.globalAlpha=flash*.48;
   c.strokeStyle='#fff';
   c.lineWidth=Math.max(1,h*.0018);c.stroke();
   c.strokeStyle=dye;
   c.globalCompositeOperation='source-over';
  }
 }
 c.restore();
}
c.restore();
