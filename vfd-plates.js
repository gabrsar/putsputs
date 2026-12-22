(()=>{
 const V=window.PutsVFD,{sin,cos,PI,abs,min,max,round,floor}=Math,T=PI*2;
 const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
 const live=(f,i)=>f.bands[i];
 const meter=(i,j,n)=> (f,c)=> +(live(f,i)*n>j+(c.level>.4?.24:.58));
 const peak=(i,j,n)=>f=>+(f.peak[i]>.02&&min(n-1,floor(f.peak[i]*n))===j);
 const hz=['40','63','100','160','250','400','630','1k','1.6k','2.5k','4k','6.3k','10k','16k'];
 function number(g,x,y,h,n,color,read){
  each(n,i=>g.character(x+i*h*.72,y,h,color,f=>floor(read(f)/10**(n-i-1))%10));
 }
 function dial(g,x,y,r,n,color,drive,ratio=1,start=0,span=T,width=6){
  each(n,i=>g.arc(x,y,r,start+(i+.09)*span/n,start+(i+.91)*span/n,width,color,f=>drive(f,i),ratio));
 }
 function fish(g,x,y,k,color,drive){
  g.path([x-29*k,y-13*k,58*k,26*k],
   'M'+(x-28*k)+' '+y+'q'+[18*k,-21*k,42*k,-4*k]+'l'+[14*k,-9*k, -3*k,13*k,3*k,13*k,-14*k,-9*k]+'q'+[-24*k,17*k,-42*k,-4*k]+'Z M'+(x-15*k)+' '+y+'a'+[2*k,2*k,0,1,0,4*k,0]+'a'+[2*k,2*k,0,1,0,-4*k,0],0,color,drive);
 }
 function dots(g,x,y,pitch,n,color,read){
  each(n,i=>each(7,r=>each(4,k=>{
   g.box(x+(i*5+k)*pitch,y+r*pitch,pitch*.74,pitch*.74,color,f=>{
    const ch=read(f,i);
    if(!ch||ch===' ')return 0;
    return +!!(parseInt((window.avsVfdGlyphs?.[ch]||'0000000')[r],16)&(8>>k));
   },{decay:.032});
  })));
 }
 function readout(g,x,y,h,color,pixels=false){
  // The clock and frame counter share four positions on the same glass.
  if(pixels)dots(g,x,y,h/7,5,color,(f,i)=>f.digits[i]);
  else{
   each(4,i=>g.character(x+(i*.72+(i>1?.22:0))*h,y,h,color,f=>f.digits[i+(i>1?1:0)]));
   for(const r of [.32,.68])g.box(x+1.32*h,y+h*r,.085*h,.085*h,color,f=>+(f.digits[2]===':'));
  }
  g.label('FPS',x+(pixels?3.62:3.43)*h,y+.55*h,h*.36,color,f=>+(f.info===1));
 }
 function classic(g,pixels){
  const color=pixels?'gold':'mint',cols=pixels?104:32,rows=pixels?36:20;
  readout(g,78,73,52,color,pixels);
  const caption=(f,i)=>f.caption[i];
  if(pixels)dots(g,302,78,6.1,27,color,caption);
  else each(26,i=>g.character(306+i*31,78,40,color,f=>caption(f,i),true));
  const dx=1050/cols,dy=303/rows;
  each(cols,i=>{
   if(pixels&&i%4===3)return;
   const bin=pixels?i-floor(i/4):i;
   each(rows,j=>g.box(75+(i+.12)*dx,464-(j+.82)*dy,dx*.76,dy*(pixels?.69:.55),color,(f,c)=>{
    const n=(pixels?f.matrix:f.bands)[bin]*rows;
    if(f.bars===1)return +(n>.35&&j===max(0,Math.ceil(n)-1));
    const step=f.bars===2?abs(j+.5-rows/2)*2-.5:j;
    return +(n>step+(c.level>.35?.22:.52));
   },{group:floor(i/4)}));
  });
 }
 V.makePlate=(id,seed)=>{
  const g=V.plate(seed);
  V.plates[id](g);
  if(!['observatory','pixel-matrix','prototype','horizon'].includes(id)){
   dots(g,472,497,2.4,22,'white',(f,i)=>f.info?f.footer[i]:' ');
  }
  return g;
 };
 V.plates={
 observatory(g){classic(g,false);},
 'pixel-matrix'(g){classic(g,true);},
 deck(g){
  // Dedicated curved corners and a short diagonal flag for the numeral 1.
  const strokes=[
   ['M10 5 H52','02356789'],['M56 9 Q64 11 64 23 V52','01234789'],
   ['M64 62 V93 Q64 104 56 107','013456789'],['M52 111 H10','0235689'],
   ['M6 107 Q0 104 0 93 V62','0268'],['M0 52 V23 Q0 11 6 9','045689'],
   ['M6 57 H58','2345689'],['M32 29 L54 11','1']
  ];
  each(4,i=>{
   const x=398+i*99+(i>1?43:0);
   for(const [svg,digits] of strokes){
    const path=new Path2D(svg);
    g.segment([x-7,191,87,119],c=>{
     c.translate(x+9,192);c.transform(1,0,-.075,1,0,0);
     c.lineWidth=9;c.stroke(path);
    },'mint',f=>+digits.includes(String(floor(f.transport/[600,60,10,1][i])%[10,10,6,10][i])));
   }
  });
  for(const y of [222,267])g.box(595,y,10,10,'mint',f=>.65+.3*f.activity);
  g.label('TAPE  COUNTER',600,129,18,'mint',.61);
  for(const x of [213,987]){
   dial(g,x,253,105,32,'ice',(f,i)=>.1+.72*(i<32*f.bands[x<600?32:33]),1,PI/2,T,5);
   dial(g,x,253,66,18,'mint',(f,i)=>.08+.82*max(0,cos(i*T/6-f.transport*3.3))**2,1,0,T,36);
   g.arc(x,253,23,0,T,4,'ice',.58);
  }
  g.poly([[474,373],[474,407],[507,390]],'gold',f=>.08+.89*f.activity);
  g.label('PLAY',552,392,20,'gold',f=>.08+.87*f.activity);
  for(const x of [630,644])g.box(x,377,9,27,'gold',f=>1-f.activity);
  g.label('PAUSE',716,392,20,'gold',f=>1-f.activity);
 },
 stereo(g){
  const {label,box}=g;
  label('PEAK  PROGRAM  LEVEL',123,91,21,'mint',.67,'left');
  label('HOLD',976,91,18,'gold',.78);
  box(1014,82,48,15,'gold',.72);
  each(2,k=>{
   const y=164+k*165;
   label('LR'[k],77,y+32,41,'mint',.9);
   each(48,i=>{
    const x=122+i*20,color=i<36?'mint':i<40?'gold':'coral';
    box(x,y,16,64,color,meter(32+k,i,48),{group:k*6+floor(i/8)});
    box(x,y-15,16,10,color,peak(32+k,i,48));
    box(x+7,y+(k?-34:70),2,i%4?7:14,'white',.31);
   });
  });
  ['−40','30','25','20','15','12','9','6','3','0','+3','6'].forEach((t,i)=>label(t,130+80*i,263,21,i>=9?'gold':'white',.54));
  label('dB',1114,263,21);label('− ∞',134,447,17);label('0 dB  =  0.775 V',1064,447,17,'mint',.48,'right');
 },
 cathedral(g){
  const {poly,label,box}=g;
  each(27,i=>{
   const x=96+38*i,n=16+round(9*(1-abs(i-13)/13)),k=round(i*31/26);
   each(n,j=>{
    const y=441-j*14;
    poly([[x,y],[x+15,y-5],[x+31,y],[x+31,y+9],[x+15,y+4],[x,y+9]],j>n-3?'lime':'mint',meter(k,j,n));
    box(x,y-4,31,2,'white',peak(k,j,n));
   });
   if(!(i%2))label(hz[i/2],x+15,477,16,'mint',.62);
  });
  for(const x of [65,1130])each(17,i=>box(x,444-i*14,i%4?5:13,2,'mint',.39));
  label('SPECTRUM',96,88,19,'mint',.69,'left');label('27  BAND',1107,88,19,'lime',.6,'right');
 },
 reactor(g){
  const {label,box}=g;
  each(6,j=>dial(g,600,270,91+20*j,64,j===5?'gold':'ice',(f,i)=>
   .035+.98*(f.bands[i<32?i:63-i]*6>j+.3),1,-PI/2,T,14));
  dial(g,600,270,218,96,'mint',(f,i)=>.21+.79*(abs(i-47-46*f.correlation)<3),1,PI/2,T,9);
  label('PHASE',600,242,17,'ice',f=>+f.stereo);
  label('MONO',600,283,24,'mint',f=>+!f.stereo);
  each(3,i=>g.character(545+i*34,261,47,'mint',f=>f.stereo?floor(round(180*Math.acos(f.correlation)/PI)/10**(2-i))%10:' '));
  g.arc(653,262,4,0,T,2,'mint',f=>+f.stereo);
  for(const s of [-1,1]){
   const x=600+s*376;
   label(s<0?'LOW':'HIGH',x,154,18,'gold',.65);
   each(12,j=>{
    const w=142-j*7;
    for(const d of [-1,1])box(x-w/2,266+d*(5+j*7),w,5,'mint',f=>+(12*(s<0?f.bass:f.high)>j+.4));
   });
   label(s<0?'− 1':'+ 1',x,390,20);
  }
 },
 horizon(g){
  const {poly,label,box}=g;
  readout(g,469,98,93,'lime');
  dots(g,504,54,4,10,'lime',(f,i)=>f.info===3?f.caption[i]:' ');
  each(13,j=>{
   const z=(j/13)**1.9,z2=((j+.83)/13)**1.9;
   const pt=(i,t)=>[600+i*(19+49*t),240+t*228];
   each(16,i=>{
    const l=i-8+.05,r=l+.9;
    poly([pt(l,z),pt(r,z),pt(r,z2),pt(l,z2)],i===5||i===10?'gold':'ice',
     f=>.026+.11*(j%3===0)+.76*(f.history[j][2*i]>.31+.28*abs(i-7.5)/8));
   });
  });
  for(const s of [-1,1])each(22,i=>{
   const x=600+s*(185+i*15),h=14+i*5.6;
   poly([[x,230],[x+10,230],[x+10+s*18,230-h],[x+s*18,230-h]],i<17?'mint':'amber',meter(s<0?32:33,i,22));
  });
  box(90,231,1020,2,'ice',.58);label('SPECTRUM',600,489,15,'ice');
 },
 iso(g){
  const {poly,label}=g;
  each(14,i=>{
   const x=106+i*76,y=433-abs(i-6.5)*9,k=round(i*31/13);
   each(16,j=>{
    const b=y-j*18,lit=meter(k,j,16);
    poly([[x-34,b-17],[x-2,b-3],[x-2,b+12],[x-34,b-2]],'ice',lit);
    poly([[x+2,b-3],[x+34,b-17],[x+34,b-2],[x+2,b+12]],'blue',(f,c)=>lit(f,c)*.62);
    poly([[x,b-34],[x+34,b-20],[x,b-6],[x-34,b-20]],'mint',f=>+(floor(16*f.bands[k]-.45)===j),{decay:.024});
   });
   label(hz[i],x,y+46,18,'ice',.66);
  });
  label('3-D',600,65,22,'mint',.67);
 },
 orbital(g){
  const {label}=g;
  for(const s of [-1,1]){
   const x=600+s*267;
   each(5,j=>dial(g,x,270,61+j*40,40,j===4?'amber':j%2?'ice':'mint',(f,i)=>{
    const p=cos(T*i/40+s*f.phase*(1+j*.21)+j);
    return .043+.94*(p>1-1.85*f.bands[(s<0?0:16)+j*3])+.32*max(0,p)**18;
   },.78,j*.28,T,9+j*2));
   label(s<0?'L':'R',x,270,34,'white',.93);
  }
  each(21,i=>g.box(591,152+i*11,18,7,'gold',f=>+(abs(i-10)<f.energy*11)));
 },
 aquarium(g){
  const {arc,path}=g;
  each(3,j=>each(17,i=>{
   const x=98+i*63,y=156+91*j+19*sin(i*.93+j);
   fish(g,x,y,1-j*.16,['mint','gold','ice'][j],f=>{
    const a=(i+f.phase*(2+j*.5)+j*6)%17;
    return +(a<1||a>14&&f.energy>.34)*(.68+.4*f.bands[i+j*5]);
   });
  }));
  each(32,i=>{
   const x=73+i*34;
   each(6,j=>{
    const y=459-15*j;
    path([x-9,y-20,32,24],'M'+x+' '+y+'q15 -4 12 -16q-13 4 -12 16',0,j<3?'mint':'lime',meter(i,j,6));
   });
   if(i%5===1)each(11,j=>arc(x,375-j*29,4+(j+i)%5,0,T,2,'ice',f=>.75*+((j-f.phase*4+i+1100)%11<1.5)));
   arc(x,79,16,0,PI,4,'ice',f=>.18+.7*f.bands[i],.42);
  });
 },
 magnetic(g){
  for(const s of [-1,1]){
   const x=600+s*215;
   each(18,i=>{
    const w=52+i*28,h=44+i*9;
    for(const d of [-1,1]){
     const a=x+s*(i-9)*6,b=600+s*(151-i*7);
     g.path([min(a,b,a+s*w,b+s*w*.12)-5,270+(d<0?-h*1.27:0)-5,max(a,b,a+s*w,b+s*w*.12)-min(a,b,a+s*w,b+s*w*.12)+10,h*1.27+10],
      'M'+a+' '+(270+d*25)+' C'+[a+s*w,270+d*h*1.27,b+s*w*.12,270+d*h*1.22,b,270+d*12],
      5.5,i%6===5?'gold':'mint',f=>.065+.92*(f.bands[round(i*31/17)]*20>i+.3)+.17*cos(f.phase*3-i*.56)**8);
    }
   });
   g.box(x-67,257,134,26,s<0?'coral':'ice',f=>.6+.45*f.bass);
  }
  g.label('N',195,271,22,'coral',.8);g.label('S',1005,271,22,'ice',.8);
 },
 tunnel(g){
  const corners=[[-.72,-1],[.72,-1],[1,-.47],[1,.47],[.72,1],[-.72,1],[-1,.47],[-1,-.47]];
  each(20,j=>{
   const z=.072*1.145**j;
   each(8,i=>{
    const pt=(u,r)=>corners[i].map((a,k)=>(k?270:600)+(k?214:492)*r*z*(a+(corners[(i+1)%8][k]-a)*u));
    g.poly([pt(.01,1),pt(.99,1),pt(.99,1.071),pt(.01,1.071)],i%2?'gold':j%4?'blue':'ice',
     f=>.041+(.34+.75*f.bands[i*4])*max(0,cos(j*.63-f.phase*4+i*.19))**3+.38*f.history[min(15,j)][i*4]);
   });
  });
 },
 terrain(g){
  each(15,j=>each(32,i=>{
   const step=18+j*1.05,x=600+(i-15.5)*step;
   each(10,k=>{
    const y=194+j*18-k*13;
    g.poly([[x-step*.44,y+4],[x-step*.42,y],[x+step*.42,y],[x+step*.44,y+4]],
     k>=8?'gold':j<6?'blue':j<11?'ice':'mint',f=>floor(f.history[14-j][i]*9.99)===k?.3+.049*j:0);
   });
   if(j===14&&i%3===0)g.label(round(36*460**(i/32)),x,482,14,'mint',.45);
  }));
 },
 fine(g){
  // Four-level, fixed 112 x 38 dot RAM. Dual traces and a phosphor afterimage.
  each(112,i=>{
   let frame=-1,a,b;
   each(38,j=>g.box(97+9*i,101+9*j,6.8,6.8,'gold',f=>{
    if(f.time!==frame){
     frame=f.time;
     const x=i/111*T;
     a=18.5+sin(2*x+f.phase*2)*(3+13*f.bass)+sin(6*x-f.phase)*f.high*3;
     b=18.5+cos(3*x+f.phase)*(2+14*f.mid);
    }
    const d=min(abs(j-a),abs(j-b));
    return (.31+.69*f.activity)*(d<.62?1:d<1.5?.34:d<2.4?.085:0);
   },{decay:.118}));
  });
 },
 prototype(g){
  const {label,character,box}=g;
  readout(g,148,90,76,'mint');
  dots(g,438,108,3.8,10,'gold',(f,i)=>f.info===3?f.caption[i]:' ');
  each(24,i=>{
   const k=round(31*i/23);
   each(16,j=>{
    const x=88+i*20,y=435-j*15;
    g.poly([[x,y],[x+3,y-10],[x+18,y-10],[x+15,y]],j<13?'ice':'gold',meter(k,j,16));
    box(x,y-14,18,2,'white',peak(k,j,16));
   });
  });
  each(6,i=>character(637+i*43,93,54,'ice',f=>(f.stereo?'STEREO':'MONO  ')[i],true));
  label('PEAK HOLD',1040,126,17,'gold',.72);
  each(64,i=>each(19,j=>box(627+i*7.6,198+j*8,5.4,5.5,'mint',
   f=>+(abs(j-9)<.35+9*f.history[floor(abs(i-31.5)/2)][round(i*.49)]))));
  each(2,k=>{
   label('LR'[k],602,402+k*30,16);
   each(38,i=>box(628+i*12.8,395+k*30,10,14,i<31?'ice':'coral',meter(32+k,i,38)));
  });
 }
 };
})();
