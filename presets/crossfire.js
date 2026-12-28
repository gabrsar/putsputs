// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p,a,s */
window.HudInstruments.draw(p,a,s,(g,m,v,W,H)=>{
 const {rect,line,plate,glow,label,cross,sat,red,white,black,dark,steel}=g;
 const {dt,t,kick,snare,hat,low,mid,calm}=v;
 const {min,abs,floor,exp}=Math;
 // Horizontal position is determined by the two birth times, even across a long frame.
 const lanes=6,flight=1,span=W*.88,px=(W-span)/2,dy=min(H*.12,W*.202);
 const y=i=>H*.5+(i-2.5)*dy;
 if(!m.shots)Object.assign(m,{shots:[],marks:[],total:0,serial:[0,0],accent:-2,hit:-2,focus:.5});
 if(dt>0){
  if(hat)m.accent=t;
  function volley(side,force){
   const serial=m.serial[side]++;
   const direction=(v.seed+floor(serial/3))%2;
   const stride=.023+.019*mid;
   for(let i=0;i<lanes;i++){
    const index=direction?lanes-1-i:i;
    const delay=(side?lanes-1-index:index)*stride;
    m.shots.push({side,lane:i,born:t+delay,force,matched:false});
   }
  }
  if(kick)volley(0,kick);
  // Reject a weak mid-range spill from a much stronger kick.
  if(snare&&snare>kick*.37)volley(1,snare);
  for(const A of m.shots){
   if(A.side!==0||A.matched||A.born>t)continue;
   for(const B of m.shots){
    if(B.side!==1||B.matched||B.lane!==A.lane||B.born>t)continue;
    const delay=B.born-A.born,at=(flight+A.born+B.born)/2;
    if(abs(delay)>.82*flight||at>t||at<t-dt-1e-6)continue;
    const pos=.5+delay/(2*flight);
    A.matched=B.matched=true;
    m.marks.push({born:at,clock:v.travel??t,lane:A.lane,pos,power:(A.force+B.force)*.5});
    m.focus=pos;m.hit=at;m.total++;
    break;
   }
  }
  m.shots=m.shots.filter(z=>!z.matched&&t-z.born<flight);
  m.marks=m.marks.filter(z=>t-z.born<1.8&&(v.travel??t)-z.clock<1.02);
 }
 const hit=exp(-(t-m.hit)*6),cut=exp(-(t-m.accent)*15),base=dy*.48;
 const top=y(0)-dy*.85,bottom=y(5)+dy*.85;
 label('CROSSFIRE',px,top,30,white);
 label('A '+String(m.serial[0]%1000).padStart(3,'0')+'    B '+String(m.serial[1]%1000).padStart(3,'0'),W-px,top,19,red,1,1);
 const C=px+span*m.focus;
 for(let i=0;i<lanes;i++){
  const Y=y(i);
  for(let k=0;k<=32;k++){
   const X=px+k*span/32,r=k%4===0?7:3;
   rect(X,Y,2,r*2,steel,.6);
   rect(X,Y,r*2,2,steel,.6);
   if(k<32)rect(X+span/64,Y+dy*.42,span/32-5,1.5,dark);
  }
  for(let j=0;j<2;j++){
   const dir=j?-1:1,X=j?W-px:px,accent=j?mid:low;
   const Y0=Y-dir*dy*.18;
   rect(X,Y0,4,dy*.43,red,.52+.48*accent);
   for(let k=0;k<3;k++)rect(X-dir*(10+k*6),Y0,3,dy*(.28-.06*k),k===0?white:red,.56+accent);
   for(let k=0;k<5;k++){
    const center=X+dir*(13+k*18);
    line(center,Y0-7,center+dir*6,Y0,3,red,.39+.55*accent);
    line(center,Y0+7,center+dir*6,Y0,3,red,.39+.55*accent);
   }
  }
 }
 for(const shot of m.shots){
  const u=(t-shot.born)/flight;
  if(u<0||u>1||calm)continue;
  const dir=shot.side?-1:1;
  const X=px+span*(shot.side?1-u:u),Y=y(shot.lane)-dir*dy*.19*sat((.16-u)*9);
  const power=shot.force,depth=base*(.66+.42*power+.2*low);
  const length=span*(.065+power*.07),fade=sat((1-u)*12)*(calm?.32:1);
  // All the teeth behind a punch are part of the same piece.
  for(let k=0;k<5;k++){
   const w=length*.175,xx=X-dir*w*(k+.5);
   if(xx<px||xx>W-px)continue;
   const h=depth*(1-.12*k);
   plate(xx,Y,w*.92,h,min(w*.18,7),shot.side&&k===0?white:red,fade*(1-.126*k));
   if(k===0||k===2)rect(xx,Y,w*.15,h*.75,black,fade*.84,.23);
   if(cut>.06)rect(xx,Y-dir*(h*.5+6),w*.79,3,white,cut*fade);
  }
  rect(X,Y,4,depth+7,white,fade);
 }
 // Contact prints remain in place. The next volley can cross an older seam.
 for(const mark of m.marks){
  const X=px+span*mark.pos,Y=y(mark.lane),age=(v.travel??t)-mark.clock;
  const bloom=exp(-age*7),fade=sat((1.02-age)*1.8),diam=dy*(.25+.34*mark.power+.23*bloom)*fade;
  const size=diam*(calm?.65:1);
  if(!calm)glow(X,Y,diam*4,diam*3,red,.79*bloom);
  cross(X,Y,size+8,black,fade);
  cross(X,Y,size,age<.22?white:red,fade);
  if(!calm)for(const dir of [-1,1]){
   const U=X+dir*(size*.68+age*dy*.78);
   rect(U,Y,4,size*.65,white,bloom);
   rect(U+dir*10,Y,9,2,red,fade);
  }
 }
 for(let k=0;k<=100;k++)rect(px+span*k/100,bottom,2,k%10?9:24,steel,.8);
 rect(C,bottom,7,32,red,.65+.35*hit);
 label('X  '+String(m.total%100000).padStart(5,'0'),px,bottom+35,16,steel);
 label((m.focus*100).toFixed(1)+' %',W-px,bottom+35,16,white,1,1);
},a.shaderScale);
