// @putsputs-native-host-v1
// Each new thread travels away from the center, retaining its channel's dynamics.
const {width:w,height:h,drawingContext:c}=p;
const size=96, duration=4.8;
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
   floor[i]+=(level-floor[i])*(1-Math.exp(-elapsed/.44));
   values[i]=Math.min(1,level**2*.55+attack*1.6);
   sum+=values[i];
  }
  const loudness=channel.rms??channel.level??Math.sqrt(sum/size);
  const gain=Math.min(1,Math.sqrt(Math.max(0,loudness)*6));
  if(gain>.005&&sum>.01)threads.push({born:now,values,gain});
 }
 while(threads.length&&now-threads[0].born>=duration)threads.shift();
 c.save();c.translate(0,h/2);c.scale(1,side?1:-1);
 const dye=c.createLinearGradient(0,0,w,0);
 dye.addColorStop(0,side?'#fe6648':'#25dca3');
 dye.addColorStop(.48,side?'#ff438a':'#21cbff');
 dye.addColorStop(1,side?'#9854ff':'#5368ff');
 c.strokeStyle=dye;c.lineJoin='round';c.lineCap='round';
 for(const thread of threads){
  const age=(now-thread.born)/duration;
  const {values,gain}=thread;
  const y=h*.48*age;
  const strength=gain*(1-age)**1.35;
  const height=i=>y+h*.105*values[i]*strength;
  c.beginPath();c.moveTo(0,height(0));
  const dx=w/(size-1);
  for(let i=1;i<size-1;i++){
   c.quadraticCurveTo(i*dx,height(i),(i+.5)*dx,(height(i)+height(i+1))*.5);
  }
  c.lineTo(w,height(size-1));
  c.globalAlpha=strength*(.24+.62*Math.exp(-age*34));
  c.lineWidth=Math.max(.75,h*.0016);
  c.stroke();
  if(age<.045){
   c.globalAlpha=strength*.075;c.lineWidth=h*.009;c.stroke();
  }
 }
 c.restore();
}
c.restore();
