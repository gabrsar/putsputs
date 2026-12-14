// @putsputs-native-host-v1
// L above, R below. Each row retains its own spectrum as it recedes.
const {width:w,height:h,drawingContext:c}=p,t=a.time;
const cols=72,rows=96;
if(!s.sheet||t<s.last){
 s.sheet=document.createElement('canvas');s.sheet.width=cols*4;s.sheet.height=rows*4;
 s.ink=s.sheet.getContext('2d');s.last=-1;s.head=0;
 s.dispose=()=>{s.sheet.width=0;};
}
const capture=t-s.last>=1/16;
if(capture){s.last=t;s.head=(s.head+1)%rows;}
c.fillStyle='#020911';c.fillRect(0,0,w,h);
for(let side=0;side<2;side++){
 const channel=a.stereo?.available?(side?a.stereo.right:a.stereo.left):a;
 const fft=channel.spectrum,hz=channel.binHz||23.44;
 const row=side*rows*2+s.head*2;
 if(capture){
  const g=s.ink;g.clearRect(0,row,cols*4,2);
  for(let i=0;i<cols;i++){
   const lo=Math.max(1,Math.round(38*420**(i/cols)/hz)),hi=Math.ceil(38*420**((i+1)/cols)/hz);
   let v=0;
   for(let j=lo;j<Math.max(lo+1,hi);j++)v=Math.max(v,fft[j]||0);
   if(fft instanceof Uint8Array)v/=255;
   g.fillStyle='hsl('+(side?302-i*.86:165+i*.96)+' 92% '+Math.min(81,82*v**1.55)+'%)';
   g.fillRect(i*4,row,3,1.65);
  }
 }
 c.save();c.translate(0,h/2);c.scale(1,side?1:-1);
 const dy=h/(2*rows);
 for(let j=0;j<rows;j++){
  const y=side*rows*2+2*((s.head-j+rows)%rows);
  c.globalAlpha=(1-j/rows)**.58;
  c.drawImage(s.sheet,0,y,cols*4,2,0,j*dy,w,dy);
 }
 c.restore();
}
const light=c.createLinearGradient(0,h*.46,0,h*.54);
light.addColorStop(0,'#54deff00');light.addColorStop(.48,'#a9ffff77');light.addColorStop(.5,'#ffffff');light.addColorStop(.52,'#ffc2ff77');light.addColorStop(1,'#cf87ff00');
c.fillStyle=light;c.fillRect(0,h*.46,w,h*.08);
window.avsPhosphor(p,a,s);
