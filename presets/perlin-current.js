// @putsputs-native-host-v1
// Orthogonal fractures, each branching from a previously deposited line.
const {width:w,height:h,drawingContext:c}=p;
const rand=()=>a.rand?a.rand(0,1):Math.random();
const unit=Math.max(1.5,Math.min(w,h)/420),cols=Math.ceil(w/unit),rows=Math.ceil(h/unit);
if(!s.layer||w!==s.w||h!==s.h||s.count>cols*rows*.17){
 s.w=w;s.h=h;s.layer=document.createElement('canvas');s.layer.width=w;s.layer.height=h;
 s.map=new Uint8Array(cols*rows);s.points=[];s.cracks=[];s.count=0;
 s.dispose=()=>{s.layer.width=0;};
 for(let i=0;i<9;i++)s.points.push([rand()*cols,rand()*rows,rand()*Math.PI]);
}
const ink=s.layer.getContext('2d'),drive=a.music?.energy??a.level??0;
const colors=['#105876','#ba4f31','#449e93','#e7ac53','#253242'];
s.credit=(s.credit||0)+Math.min(.1,a.dt)*(100+drive*420);
while(s.credit>=1){
 s.credit--;
 while(s.cracks.length<12){
  const [x,y,angle]=s.points[Math.floor(rand()*s.points.length)];
  const theta=angle+(rand()<.5?-1:1)*Math.PI/2+(rand()-.5)*.12;
  s.cracks.push({x,y,u:Math.cos(theta),v:Math.sin(theta),theta,length:0,color:colors[Math.floor(rand()*5)],spread:rand()*26+4});
 }
 for(const q of s.cracks){
  const x=q.x+q.u,y=q.y+q.v,index=Math.floor(y)*cols+Math.floor(x);
  if(x<0||x>=cols||y<0||y>=rows||(q.length>2&&s.map[index]&&index!==q.previous)){q.dead=true;continue;}
  s.map[index]=1;q.previous=index;s.count++;q.length++;
  ink.strokeStyle='#212329b0';ink.lineWidth=.85;ink.beginPath();ink.moveTo(q.x*unit,q.y*unit);ink.lineTo(x*unit,y*unit);ink.stroke();
  ink.fillStyle=q.color+'35';
  for(let i=0;i<14;i++){
   const d=q.spread*rand()**2;
   ink.fillRect((x-q.v*d)*unit,(y+q.u*d)*unit,unit*.7,unit*.7);
  }
  q.x=x;q.y=y;if(q.length%3===0)s.points.push([x,y,q.theta]);
 }
 s.cracks=s.cracks.filter(q=>!q.dead);
}
c.fillStyle='#f6eedc';c.fillRect(0,0,w,h);c.drawImage(s.layer,0,0);
