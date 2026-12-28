// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
/* global p,a,s */
window.HudInstruments.draw(p,a,s,(g,m,v,W,H)=>{
 const {rect,line,plate,ring,glow,label,cross,sat,red,white,black,dark,steel}=g;
 const {dt,t,kick,hat,low,mid,high,quiet,calm}=v;
 const {max,min,abs,floor,exp,sin,cos}=Math;
 // Nine columns share three buses. Each moving contact remembers its own route.
 const N=9,amber=0xff8534;
 if(!m.loads)Object.assign(m,{loads:new Float32Array(N),packets:[],key:v.seed%N,
  outage:-10,breakAt:4,trips:0,serial:0,fire:-10,arc:-10,pressure:0});
 const flash=()=>exp(-(t-m.fire)*8);
 const active=t-m.outage<2.65;
 if(dt>0){
  if(hat)m.arc=t;
  m.pressure+=(low-m.pressure)*(1-exp(-dt/.6));
  for(let i=0;i<N;i++){
   const share=1/(1+abs(m.key-i));
   const input=active||quiet?0:(.12+.66*share)*low;
   m.loads[i]=sat(m.loads[i]*exp(-dt*(quiet?1.6:.29))+dt*input);
  }
  if(kick&&!active){
   m.serial++;m.fire=t;
   let maxLoad=0,weak=0;
   for(let i=0;i<N;i++)if(m.loads[i]>maxLoad){weak=i;maxLoad=m.loads[i];}
   if(!calm&&maxLoad>.86&&kick>.37&&t-m.outage>5.4&&m.pressure>.12){
    m.outage=t;m.breakAt=weak;m.trips++;m.packets.length=0;m.loads.fill(0);
   }else{
    m.key=(m.key+1+floor(mid*3))%N;
    m.loads[m.key]=sat(m.loads[m.key]+kick*.23);
    const row=m.serial%3;
    m.packets.push({born:v.travel??t,key:m.key,row,next:(row+(mid>.36?1:2))%3,force:kick});
   }
  }
  while(m.packets.length&&(v.travel??t)-m.packets[0].born>1.08)m.packets.shift();
 }
 const age=t-m.outage,trip=age<2.65&&!calm;
 const rupture=trip?sat(age/.36)*sat((2.25-age)/.72):0;
 const px=W*.079,span=W-2*px,dx=span/N,dy=H*.242,middle=H*.504;
 const x=i=>px+(i+.5)*dx,y=j=>middle+(j-1)*dy;
 const pulse=flash()*(calm?.18:1),arc=exp(-(t-m.arc)*17);
 const heat=Math.max(...m.loads);
 const failure=x(m.breakAt),axis=W*.5+(failure-W*.5)*.32;
 const L=px-17,R=W-L;
 // Recessed contacts and fine calibration marks stay still behind the signal.
 for(let j=0;j<3;j++){
  const Y=y(j),open=trip&&age>.09*j&&age<1.64+.26*j;
  const band=[low,mid,high][j];
  for(const sign of [-1,1]){
   const a=sign<0?L:R;
   line(a,Y-45,a,Y+45,3,steel);
   for(let k=-4;k<=4;k++)rect(a-sign*10,Y+k*9,abs(k)%2?8:14,2,red,.28+band);
   line(a,Y,a+sign*26,Y,7,white,.45+band);
  }
  rect(W/2,Y,span,1.8,steel,.74);
  if(!open){
   const run=trip?sat((age-1.64-.26*j)/.256):1;
   rect(j%2?W-px-span*run/2:px+span*run/2,Y,span*run,3+4*low,red,.27+.63*band);
  }
  for(let i=0;i<N;i++){
   const X=x(i),load=m.loads[i],d=abs(i-m.breakAt);
   const returnTime=1.64+j*.26+(j%2?N-1-i:i)*.032;
   const off=trip&&age>d*.035+j*.038&&age<returnTime;
   const charge=sat(load+.47*band+.22*pulse),side=(i+j)%2?1:-1;
   const outer=(j===0&&side<0)||(j===2&&side>0);
   const w=dx*.86,h=dy*(outer?.26+.16*charge:.20+.124*charge),oy=Y+side*(dy*.093+h*.5);
   const on=!off&&(load>.23+((i*13+j*5)%11)*.061||((i+3*j+v.seed)%5===0));
   const c=on?red:steel;
   rect(X,Y+side*dy*.06,2,dy*.12,c,.73);
   plate(X,oy,w,h,min(w*.16,14),on?0x300906:0x0b1013,.92);
   plate(X,oy,w,h,min(w*.16,14),c,on?.9:.43,1.8);
   if(on)rect(X,oy,w*.82,h*.68,red,.62+charge*.38,0,5,0,min(42,w*.34));
   else{
    const bars=7;
    for(let k=0;k<bars;k++){
     const height=h*(.09+.45*(.5+.5*sin(k*.82+i*3+j))*band);
     rect(X+(k-3)*w*.102,oy,w*.065,height,off?dark:steel,.58);
    }
   }
   const cy=Y-side*dy*.085;
   line(X-w*.26,cy,X+w*.18,cy-side*dy*(on?0:.065),3,c);
   for(let e of [-1,1])ring(X+e*w*.26,cy,4.5,2,on?white:steel);
   if(m.key===i&&!trip)glow(X,Y,dx*2,90,red,.23+band*.35);
   if(off)cross(X,oy,min(29,w*.48),red,.84);
   if(j<2){
    const vY=Y+dy*.5;
    rect(X,vY,1.4,dy*.12,steel,.52);
    rect(X,vY,w*.7,2,steel,.32);
    for(let k=0;k<5;k++)rect(X+(k-2)*w*.13,vY,3,k===2?13:7,load>k*.2?red:steel,.86);
   }
  }
 }
 // Transfer from one rail to another, including the sloping shoulders of the switch.
 function trace(points,u,color,width,alpha,head){
  const lengths=[0];
  for(let i=1;i<points.length;i++){
   const [xx,yy]=points[i], [x0,y0]=points[i-1];
   lengths.push(lengths[i-1]+Math.hypot(xx-x0,yy-y0));
  }
  const end=u*lengths.at(-1),tail=head?end-min(W*.29,340):0;
  for(let i=1;i<lengths.length;i++){
   const begin=lengths[i-1],len=lengths[i]-begin;
   const l=sat((tail-begin)/len),r=sat((end-begin)/len);
   if(l>=r)continue;
   const [ax,ay]=points[i-1],[bx,by]=points[i];
   const X=ax+(bx-ax)*r,Y=ay+(by-ay)*r;
   line(ax+(bx-ax)*l,ay+(by-ay)*l,X,Y,width,color,alpha);
   if(head&&end<=lengths[i]){
    glow(X,Y,134,120,red,.83);ring(X,Y,10,0,white);ring(X,Y,19+arc*9,2,white,.84);
    if(arc>.18)for(let k=0;k<6;k++)line(X+23*cos(k),Y+23*sin(k),X+51*cos(k),Y+51*sin(k),2,amber,arc);
   }
  }
 }
 for(const packet of m.packets){
  const X=x(packet.key),aY=y(packet.row),bY=y(packet.next),dir=Math.sign(bY-aY),z=min(28,dx*.24);
  const route=[[px,aY],[X-z,aY],[X,aY+z*dir],[X,bY-z*dir],[X+z,bY],[W-px,bY]];
  const u=((v.travel??t)-packet.born)/.87;
  trace(route,1,red,2,.53*sat(4*(1-u)),false);
  if(!calm)trace(route,u,white,3+packet.force*3,1,true);
  else trace(route,1,white,3,.52*sat(1-u),false);
 }
 if(trip){
  // Neighbouring cells unveil one continuous print, leaving a dark seam.
  rect(W*.5,H*.502,W*.924,H*.69,red,1,0,7,rupture,axis/W-.5);
  const seam=[[px,y(0)],[axis+W*.14,y(0)],[axis-W*.105,middle],[axis+W*.12,middle],[axis-W*.12,y(2)],[W-px,y(2)]];
  trace(seam,1,black,32*rupture+.5,1,false);
  trace(seam,sat((age-.48)/1.14),amber,4,1,false);
  trace(seam,(age-.48)/1.14,white,7,1,true);
 }
 const top=H*.085,bottom=H-top;
 label('OVERLOAD',L,top,30,white);
 label('BUS  /  '+String(m.serial%10000).padStart(4,'0'),R,top,18,steel,1,1);
 label(trip?'ISOLATE':heat>.72?'ARMED':'ONLINE',W/2,top,20,trip?amber:red,1,.5);
 for(let k=0;k<84;k++){
  const X=L+(R-L)*k/83;
  rect(X,bottom,6,9+(k%7===0?13:0)+12*heat,heat*84>k?red:dark);
 }
 label('LOAD',L,bottom+35,14,steel);
 label(String(Math.round(heat*100)).padStart(3,'0')+' %',R,bottom+35,15,white,1,1);
},a.shaderScale);
