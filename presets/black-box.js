// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p,a,s */
window.HudInstruments.draw(p,a,s,(g,m,v,W,H)=>{
 const {rect,plate,ring,glow,label,sat,white,black,dark,steel}=g;
 const {dt,t,kick,snare,hat,low,quiet,calm}=v;
 const {max,min,floor,exp,PI,sin,cos}=Math;
 const amber=0xffaa36,paper=0xe8dfc9;
 const capacity=512,spacing=30,radius=202,strip=170;
 const portrait=H>W*1.18;
 if(portrait){g.portrait(W);[W,H]=[H,W];}
 const ax=max(332,W*.239),cy=H*.5;
 const head=W*.92,run=head-ax,turn=PI*radius;
 if(!m.tape)Object.assign(m,{tape:new Uint8Array(capacity),widths:new Uint8Array(capacity),
  pos:0,delay:calm?24:48,pending:calm?24:48,coast:0,imprint:0,match:0,mark:-1});
 const speed=calm?6:12;
 const read=i=>i<0||i>floor(m.pos)||i<=floor(m.pos)-capacity?0:m.tape[i%capacity];
 const coincidence=i=>read(i)&read(i-m.delay);
 if(dt>0){
  if(!quiet)m.coast=1.5;
  else m.coast=max(0,m.coast-dt);
  const old=floor(m.pos);
  m.pos+=speed*dt*sat(m.coast*2);
  const cell=floor(m.pos);
  if(v.rhythm.confidence>.45&&v.rhythm.bpm>0&&!quiet)
   m.pending=Math.round(speed*(v.rhythm.bpm<85?240:480)/v.rhythm.bpm);
  for(let k=old+1;k<=cell;k++){
   m.tape[k%capacity]=m.widths[k%capacity]=0;
   // Set a new delay only between readings. Never reinterpret a sealed punch.
   if(k%32===0&&!m.match)m.delay=max(12,min(128,m.pending));
  }
  const mask=(kick?1:0)|(snare?12:0)|(hat?32:0)|
   (kick>.58?2:0)|(snare>.54?16:0);
  if(mask&&!quiet){
   m.tape[cell%capacity]|=mask;m.widths[cell%capacity]=Math.round(low*8);
   m.mark=t;m.imprint++;
  }
  m.match=quiet?0:coincidence(cell-1);
 }
 const travel=m.pos*spacing,hit=exp(-max(0,t-m.mark)*15);
 const fy=cy-radius,by=cy+radius;
 // The carrier follows the same distance parameter on both straights and on the bend.
 function onTape(d,offset){
  if(d<run)return [head-d,by+offset,0];
  if(d<run+turn){
   const angle=(d-run)/radius,r=radius+offset;
   return [ax-r*sin(angle),cy+r*cos(angle),angle];
  }
  return [ax+d-run-turn,fy-offset,PI];
 }
 const end=run*2+turn;
 const margin=W*.068;
 const top=cy-radius-strip*.5-70;
 const base=cy+radius+strip*.5+70;
 if(!portrait)label('BLACK BOX',margin,top,30,white);
 if(!portrait)label('REC  /  '+String(m.imprint%10000).padStart(4,'0'),W-margin,top,18,amber,1,1);
 for(let dir of [-1,1]){
  const y=cy+dir*radius;
  rect((head+ax)/2,y,run+4,strip+12,dark);
  rect((head+ax)/2,y,run+4,strip,dir>0?paper:0xa69f90);
  for(let j of [-1,1])rect((head+ax)/2,y+j*68,run,1.6,black,.39);
 }
 ring(ax,cy,radius+strip*.5+6,strip+12,dark,1,PI,PI);
 ring(ax,cy,radius+strip*.5,strip,paper,1,PI,PI);
 // Occlusion as the returning face passes behind the wheel.
 for(let j=0;j<32;j++){
  const angle=PI+(j+.5)*PI/64;
  ring(ax,cy,radius+strip*.5,strip,black,.28*(j+.5)/32,angle,PI/64+.0002);
 }
 for(let k=-1;k<=1;k+=2)ring(ax,cy,radius+68*k,1.6,black,.44,PI,PI);
 // Roller with moving radial witness marks and an off-axis drive pin.
 ring(ax,cy,113,0,0x10171a);
 ring(ax,cy,111,2,steel);
 ring(ax,cy,87,3,white);
 const phase=travel/radius;
 ring(ax,cy,80,5,steel,.66*sat(m.coast*2),calm?0:(v.travel??t)*.36,.9);
 for(let i=0;i<48;i++){
  const angle=phase+i*PI/24;
  rect(ax+99*cos(angle),cy+99*sin(angle),i%6===0?16:7,2,i%6===0?amber:steel,1,angle);
 }
 ring(ax,cy,64,10,dark);ring(ax,cy,39,3,amber);
 ring(ax,cy,13,0,steel);ring(ax,cy,8,0,black);
 ring(ax+63*cos(phase),cy+63*sin(phase),8,0,amber);
 const last=floor(m.pos);
 for(let i=last;i>=last-Math.ceil(end/spacing);i--){
  const d=(m.pos-i)*spacing;if(d>end)continue;
  for(const dir of [-1,1]){
   const [x,y,rot]=onTape(d,dir*76);
   rect(x,y,9,7,black,.93,rot);
  }
  const bits=read(i);
  if(!bits)continue;
  for(let j=0;j<6;j++)if(bits&(1<<j)){
   const [x,y,rot]=onTape(d,(j-2.5)*22);
   const w=j<2?14+m.widths[i%capacity]:j===5?8:13;
   rect(x-sin(rot),y+cos(rot),w+1,14,white,.82,rot);
   rect(x,y,w,j===5?9:14,black,1,rot);
  }
 }
 // Close the transport at both ends and couple the optical window to two pick-ups.
 for(const Y of [fy,by]){
  plate(head+14,Y,48,strip+40,8,0x121a1e);
  plate(head+14,Y,48,strip+40,8,steel,.68,2);
  for(let j=-4;j<=4;j++)rect(head+16,Y+18*j,21,6,j===0?amber:dark);
  rect(head-6,Y,4,strip+22,amber,Y===by?.5+hit*.5:.35);
 }
 glow(head-6,by,120,strip*2,amber,.28*hit);
 const left=ax+147,right=head-37,width=right-left,center=(left+right)/2;
 const cols=max(6,min(24,floor(width/34))),step=(width-20)/cols;
 plate(center,cy,width,182,15,0x0c1114);
 plate(center,cy,width,182,15,steel,.67,2);
 for(const x of [left+22,right-22]){
  rect(x,cy,2,strip+14,amber,.53);
 }
 let count=0;
 for(let k=0;k<cols;k++){
  const x=left+10+(k+.5)*step;
  const index=last-cols+k,before=read(index-m.delay),now=read(index),pair=now&before;
  for(let j=0;j<6;j++){
   const y=cy+(j-2.5)*22,bit=1<<j;
   const lit=!!(pair&bit),r=min(7,step*.34);
   ring(x,y,r,0,black);
   if(now&bit)ring(x,y,r,1.8,paper,.82,PI/2,2.74);
   if(before&bit)ring(x,y,r,1.8,steel,.8,-PI/2,2.74);
   if(lit&&m.coast>0){
    const power=sat(m.coast*2);
    count++;glow(x,y,62,60,amber,.48*power);ring(x,y,r,0,amber,power);
    ring(x-1,y-1,r*.53,0,0xffedab,power);
   }
  }
 }
 m.lit=count;
 if(!portrait)label('A / B',left+5,cy-104,16,white);
 if(!portrait)label(String(count).padStart(3,'0'),right-4,cy-104,16,amber,1,1);
 if(portrait){
  g.portrait(0);
  label('BLACK BOX',60,60,34,white);
  label('REC  /  '+String(m.imprint%10000).padStart(4,'0'),H-60,60,21,amber,1,1);
  label('DELAY   '+(m.delay/speed).toFixed(2)+' S',60,W-60,22,steel);
  label('A / B    '+String(count).padStart(3,'0'),H-60,W-60,22,amber,1,1);
  return;
 }
 label('DELAY   '+(m.delay/speed).toFixed(2)+' S',margin,base,17,steel);
 label('01   /   06',W-margin,base,17,steel,1,1);
 for(let i=0;i<39;i++)rect(W*.5+(i-19)*9,base,4,7+(i%4===0?10:0),i<count?amber:dark);
},a.shaderScale);
