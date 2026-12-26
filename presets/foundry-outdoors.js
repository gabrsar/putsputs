function outdoorFigures(k,{box,orb,rod,disc,ring,glow,sail:cloth,t,hit,bass,i,h,detail,variant=0}){
 const tau=2*Math.PI;
 const sway=Math.sin(t*1.7+i);
 switch(k){
  case 63: { // Praia
   orb(0,-.70,-.04,.88,.14,.31,-2);
   const paint=(h+.52)%1;
   if(variant===0){
    const x=-.21+.044*sway,y=.68+.03*bass;
    rod(-.32,-.70,0,x,y,0,.032,-7);
    for(let j=0;j<8;j++){
     const a=tau*j/8,dx=.61*Math.cos(a),dz=.51*Math.sin(a);
     rod(x,y,0,x+dx,.36,dz,.026,j%2?-1:paint,.176);
     orb(x+dx,.36,dz,.16,.042,.13,j%2?-1:paint);
    }
    orb(x,y,0,.088,.051,.085,-2);
    orb(.49,-.47,.09,.19,.19,.19,-1);
    orb(.43,-.47,.233,.097,.145,.056,.57,-.55+.22*sway);
    orb(.55,-.455,.228,.066,.133,.054,-8,-.55+.22*sway);
   }else if(variant===1){
    // Folding lifeguard chair above the contact pad.
    for(const z of [-.25,.24]){
     rod(-.52,-.70,z,.22,.47,z,.045,-4);
     rod(.54,-.70,z,-.21,.36,z,.044,-4);
     rod(-.17,.25,z,-.37,.78,z,.026,-7);
     rod(-.35,.40,z,.31,.43,z,.027,-4);
    }
    box(-.005,.235,0,.34,.027,.24,paint,-.12);
    for(let j=0;j<5;j++) box(-.26-.022*j,.33+.088*j,0,.035,.057,.245,j%2?paint:-1,.24);
    box(.13,-.28,0,.20,.04,.20,-4);
    ring(.48,-.23,.16,.18,.067,-8);
   }else{
    // Broad-bodied board with a swept up nose and twin skegs.
    const a=-.26;
    orb(-.18,.05,.01,.188,.77,.061,paint,a);
    orb(-.31,.46,.029,.141,.34,.064,-1,a);
    orb(-.04,-.52,.075,.117,.17,.053,-3,a);
    for(const s of [-1,1]) rod(-.02+s*.057,-.38,.014,.04+s*.068,-.54,-.145,.049,-7,.013);
    orb(.48,-.49,.03,.20,.15,.17,-8);
    rod(.32,-.48,.045,.39,-.22,.055,.025,-7);
    rod(.39,-.22,.055,.62,-.37,.055,.025,-7);
   }
   break;
  }
  case 64: { // Contêiner
   const paint=variant===1?.53+.08*h:.025+.07*h;
   const width=[.81,.71,.87][variant],height=[.49,.57,.46][variant],depth=[.25,.36,.28][variant];
   const floor=-.62,y=floor+height;
   box(0,floor,0,width+.028,.048,depth+.018,-4);
   if(variant<2){
    box(0,y,0,width-.022,height-.03,depth,paint);
    box(0,y+height,0,width+.021,.052,depth+.010,-4);
    for(const s of [-1,1]){
     box(s*width,y,0,.044,height,depth+.014,-4);
     if(variant===0){
      box(s*.38,y,depth,.365,height-.055,.035,paint);
      box(s*.52,y,depth+.058,.020,height-.066,.019,-7);
      box(s*.25,y,depth+.058,.017,height-.066,.016,-7);
      box(s*.39,y-.19,depth+.070,.139,.022,.017,-7);
     }else{
      box(s*.51,y+.04,depth+.061,.134,height-.037,.089,-1);
      box(s*.52,y+.12,depth+.152,.115,.25,.018,-3);
      for(let j=0;j<(detail?6:3);j++) box(s*.52,y-.04+j*.061,depth+.172,.103,.014,.011,-7);
     }
    }
   }else{
    // Half-height skip with raised fork pockets and an open top.
    box(0,floor+.093,0,width-.075,.077,depth-.04,-3);
    for(const side of [-1,1]){
     box(0,y-.133,side*depth,width-.06,.278,.042,paint);
     box(0,y+.155,side*depth,width-.034,.033,.053,-4);
    }
    for(const s of [-1,1]){
     box(s*.731,y-.115,0,.073,.306,depth+.017,paint,-s*.28);
     box(s*.43,floor+.067,depth+.009,.15,.048,.028,-3);
     box(s*.775,y+.166,depth,.080,.034,.060,-2);
    }
   }
   if(detail){
    for(let j=-3;j<=3;j++) box(j*.147,y-(variant===2?.133:0),depth+.032,.029,variant===2?.239:height-.076,.019,paint);
    box(-width+.079,y+.18,depth+.046,.066,.041,.010,-1);
   }
   const beacon=y+(variant===2?.158:height-.091);
   orb(width-.091,beacon,depth+.042,.036,.028,.025,-2);
   glow(width-.091,beacon,depth+.061,.066,-2,.11+.47*hit);
   break;
  }
  case 65: { // Avião
   const paint=.53+.08*h;
   const jet=variant===1,biplane=variant===0;
   const length=jet?.88:.70;
   const body=jet?.128:.104;
   orb(.015,0,0,length,body,body,-1);
   orb(.39,.071,0,jet?.24:.146,jet?.075:.10,body*.90,-6,-.13);
   orb(-.59,.13,0,.20,.18,.045,paint,-.68);
   for(const side of [-1,1]){
    orb(-.60,.035,side*.196,.173,.028,.256,paint);
    if(jet){
     // The two wing panels overlap in chord and taper outboard.
     orb(-.17,-.028,side*.29,.32,.035,.31,paint);
     orb(-.43,-.006,side*.51,.19,.023,.22,paint,0,-side*.09);
     orb(-.58,.032,side*.687,.081,.040,.027,-8,.32);
     rod(-.045,-.116,side*.27,-.39,-.116,side*.27,.080,-7,.068);
     orb(-.041,-.117,side*.27,.047,.063,.063,-3);
     if(detail) for(let j=0;j<7;j++) orb(.269-j*.102,.035,side*(.119-.002*j),.027,.024,.013,-6);
    }else if(biplane){
     for(const y of [-.14,.222]){
      orb(.071,y,side*.293,.251,.034,.327,paint);
      orb(.076,y,side*.487,.188,.026,.169,-8);
     }
     rod(.18,-.129,side*.45,.16,.216,side*.45,.017,-7);
     rod(-.09,-.129,side*.45,-.10,.216,side*.45,.017,-7);
     if(detail) rod(-.09,-.129,side*.45,.16,.216,side*.45,.008,-7);
     rod(.24,-.085,0,.22,-.28,side*.17,.026,-7);
     orb(.22,-.28,side*.177,.068,.068,.032,-3);
    }else{
     orb(.022,.103,side*.29,.204,.043,.366,paint);
     rod(.25,-.045,side*.05,.19,-.254,side*.25,.025,-7);
     rod(-.21,.008,side*.22,-.21,-.249,side*.25,.022,-7);
     orb(.015,-.277,side*.253,.464,.067,.085,-1);
     orb(.114,-.250,side*.253,.349,.056,.071,paint);
     orb(.30,.16,side*.21,.160,.048,.069,-7);
    }
    if(!jet){
     const engineZ=biplane?0:side*.21;
     if(side===1||!biplane){
      const a=t*18+i+(side>0?.56:0);
      const x=biplane?.724:.46,y=biplane?0:.16,r=biplane?.237:.171;
      const vy=Math.cos(a),vz=Math.sin(a);
      rod(x,y-r*vy,engineZ-r*vz,x,y+r*vy,engineZ+r*vz,.027,-7,.016);
      orb(x+.016,y,engineZ,.055,.047,.049,-8);
     }
    }
    const tipZ=[.593,.689,.609][variant]*side,tipX=[.08,-.58,.02][variant];
    orb(tipX,[.22,.034,.103][variant],tipZ,.031,.021,.024,side<0?-5:-8);
    if(detail) glow(tipX,[.22,.034,.103][variant],tipZ,.047,side<0?-5:-8,.10+.23*hit);
   }
   break;
  }
  case 66: { // Borboleta
   const morpho=variant===0,swallowtail=variant===1;
   const amplitude=(morpho?.89:swallowtail?.74:1.05)*(.72+.22*hit);
   const flap=amplitude*Math.sin(t*(swallowtail?6.4:morpho?4.8:8.8)+i);
   const colors=morpho?[.59,.53]:swallowtail?[.11,.16]:[.028,.047];
   for(const side of [-1,1]){
    for(const rear of [false,true]){
     const a=side*(rear?-1.97:-1.02);
     const pitch=flap+(rear?-.11:.02);
     const dx=-Math.sin(a)*Math.cos(pitch),dy=Math.cos(a)*Math.cos(pitch),dz=Math.sin(pitch);
     const reach=rear?(morpho?.42:.38):(swallowtail?.65:morpho?.58:.44);
     const chord=rear?(morpho?.245:.177):(morpho?.257:.190);
     const x=side*.05,y=rear?-.10:.07,z=rear?-.02:0;
     const on=(r,c=0,l=0)=>[x+dx*r+Math.cos(a)*c+Math.sin(a)*dz*l,
        y+dy*r+Math.sin(a)*c-Math.cos(a)*dz*l,z+dz*r+Math.cos(pitch)*l];
     const mid=on(reach*.50);
     orb(...mid,chord,reach*.57,.039,-3,a,pitch);
     orb(...on(reach*.49,0,.023),chord*.86,reach*.52,.032,colors[rear?1:0],a,pitch);
     if(swallowtail&&rear){
      rod(...on(reach*.6,side*.044),...on(reach*1.41,side*.10),.057,-3,.009);
     }
     const tip=on(reach*.78,side*.035,.033);
     orb(...tip,chord*(morpho?.29:.34),reach*(variant===2?.23:.13),.018,variant===2?-3:-1,a,pitch);
     if(variant===2&&!rear) orb(...on(reach*.78,side*.035,.049),chord*.15,reach*.101,.012,-2,a,pitch);
     if(detail) rod(...on(.055,0,.035),...on(reach*.83,-side*.068,.037),.013,-3,.004);
    }
    rod(side*.036,.25,0,side*.146,.53,.017,.014,-3,.008);
    orb(side*.146,.53,.017,.024,.031,.026,-2);
   }
   orb(0,-.045,0,.065,.291,.069,-3);
   orb(0,.225,.010,.076,.090,.072,-4);
   break;
  }
  case 67: { // Barco à vela
   // The stage places the continuous water surface at local Y=-.44.
   const water=-.44;
   const cat=variant===1,schooner=variant===2,wood=schooner?-4:.055;
   const deck=-.33;
   for(const z of cat?[-.221,.221]:[0]){
    const width=cat?.115:schooner?.196:.173;
    const length=schooner?.86:cat?.76:.73;
    orb(.015,water+.039,z,length,.141,width,-4);
    orb(.018,water+.084,z,length*.98,.105,width*.96,wood);
    orb(.016,deck+.015,z,length*.85,.044,width*.87,-2);
    rod(-.62,water+.062,z,.66,water+.081,z,.044,-1,.023);
   }
   if(cat){
    for(const x of [-.36,.39]) rod(x,deck+.025,-.29,x,deck+.025,.29,.035,-7);
    box(.025,deck+.026,0,.358,.035,.213,-3);
   }else{
    box(-.24,deck+.081,0,schooner?.202:.136,.056,.126,-4);
    if(detail) for(const z of [-.108,.108]) rod(-.37,deck+.112,z,.35,deck+.078,z,.011,-7);
   }
   const sail=(mast,height,foot,col,phase)=>{
    rod(mast,deck,0,mast,height+.043,0,.022,-4,.017);
    rod(mast,deck+.06,0,mast-foot,deck+.19,.006,.021,-7,.013);
    const curve=.096+.034*Math.sin(t*2.4+phase)+.055*hit;
    cloth(mast,height,.006,-foot,height-deck-.12,curve,col);
    rod(mast,height,0,mast-foot,deck+.12,0,.009,-7,.006);
    const tail=.042*Math.sin(t*5+phase);
    rod(mast,height+.044,0,mast-.182,height+.017,tail,.023,-8,.008);
   };
   if(schooner){
    sail(-.31,.62,.43,-1,0);
    sail(.28,.47,.49,-1,1);
   }else{
    sail(cat?.17:.04,cat?.78:.70,cat?.47:.58,-1,0);
    // Headsail between the single mast and the bow.
    cloth(cat?.24:.094,.44,-.022,cat?.38:.51,.65,-.076-.019*sway,cat?.55:.57);
   }
   // Two short foam streaks follow the stern at the waterline.
   for(const z of cat?[-.23,.23]:[-.112,.112]){
    const flutter=.017*Math.sin(t*3.7+i+(z>0?1:0));
    rod(-.68,water+.004,z,-.96,water+.004,z*1.37+flutter,.012,-1,.0025);
    if(detail) rod(-.80,water+.005,z*.79,-.98,water+.005,z*.88+flutter,.007,-1,.002);
   }
   break;
  }
  case 68: { // Flores
   orb(0,-.72,-.051,.70,.13,.31,-4);
   const blooms=variant===2?[[-.43,.35,.01,.16],[-.06,.69,-.03,.19],[.42,.45,.09,.17]]:
    [[-.48,.22,0,.206],[-.08,.55,-.075,.256],[.43,.35,.082,.229]];
   for(let j=0;j<blooms.length;j++){
    const [x,y,z,r]=blooms[j];
    const cx=x+.063*Math.sin(t*1.4+i+j),cy=y+.024*bass;
    const col=(h+j*.13+[.89,.961,.74][variant])%1;
    rod(x*.56,-.71,z,x*.81,-.14,z,.025,-5);
    rod(x*.81,-.14,z,cx,cy,z,.025,-5,.012);
    for(const side of [-1,1]) orb(x*.73+.13*side,-.30+.13*side,z+.043,.19,.038,.047,-5,side*.58);
    if(variant===0){
     for(let p=0;p<7;p++){
      const a=tau*p/7+j*.25+.08*sway;
      orb(cx+Math.cos(a)*r*.66,cy+Math.sin(a)*r*.66,z,r*.68,r*.29,.043,col,a);
     }
     orb(cx,cy,z+.054,r*.41,r*.41,.071,-2);
    }else if(variant===1){
     // Raised cup, with petals wrapping front and back.
     orb(cx,cy-.027,z,r*.77,r*.58,r*.66,col);
     for(let p=0;p<5;p++){
      const a=tau*p/5+j*.38,side=Math.cos(a),depth=Math.sin(a);
      orb(cx+side*r*.54,cy+r*.44,z+depth*r*.45,r*.36,r*.72,r*.34,col,-side*.49);
     }
    }else{
     const from=cy-.42;
     for(let p=0;p<5;p++){
      const a=p*2.4+j,len=(1-.105*p)*r;
      const dx=Math.cos(a),dz=Math.sin(a),by=from+p*.101;
      rod(cx,by,z,cx+dx*len,by-.029,z+dz*len,.014,-5);
      orb(cx+dx*len,by-.068,z+dz*len,len*.51,len*.61,len*.47,col,dx*.42);
      if(detail) orb(cx+dx*len,by-.111,z+dz*len+.02,len*.25,len*.27,len*.31,-1);
     }
     orb(cx,cy+.016,z,.058,.069,.050,-5);
    }
   }
   break;
  }
  case 69: { // Grama
   orb(0,-.63,-.046,.82,.19,.31,-4);
   orb(-.04,-.54,.03,.76,.13,.25,-5);
   const count=variant===0?12:variant===1?8:7;
   for(let j=0;j<count;j++){
    const x=(j/(count-1)-.5)*1.37;
    const seed=Math.sin(j*17.15+1);
    const height=[.78,1.04,.92][variant]+.18*seed+.13*(1-Math.abs(x));
    const lean=.16*seed+.13*Math.sin(t*1.85+j*.45+i)+.085*hit;
    const z=.14*Math.sin(j*2.51);
    const root=-.55+.082*Math.abs(x);
    const top=root+height;
    const w=[.051,.023,.041][variant],col=[.26+.07*h,.115,.32+.047*h][variant];
    rod(x,root,z,x+lean*.34,root+height*.55,z+.047,w,-5,w*.76);
    rod(x+lean*.34,root+height*.55,z+.047,x+lean,top,z+.005,w*.76,col,w*.11);
    if(variant===1){
     for(const side of [-1,1]) for(let row=0;row<(detail?3:2);row++){
      const y=top-.13+row*.067;
      orb(x+lean+side*(.049-.009*row),y,z+.008,.031,.065-row*.007,.027,-2,-side*.43);
     }
    }else if(variant===2){
     const side=seed>.01?1:-1;
     orb(x+lean*.56,root+height*.64,z,.080,.30,.066,col,-side*.57);
     if(j%2===0) orb(x+lean,top-.09,z+.006,.047,.125,.045,-4,-lean*.69);
    }
   }
   break;
  }
  case 70: { // Foguete espacial
   const rise=.044*sway+.032*bass;
   const shuttle=variant===2,multi=variant===1;
   const flame=.16+.13*hit+.05*Math.sin(t*12+i);
   const engines=multi?[-.28,0,.28]:shuttle?[-.109,0,.109]:[0];
   for(const x of engines){
    orb(x,-.46+rise,0,multi?.119:.129,.085,.102,-7);
    rod(x,-.47+rise,0,x,-.52+rise-flame*(x?.77:1),0,multi?.069:.088,-8,.010);
    if(detail) rod(x,-.477+rise,.046,x,-.53+rise-flame*.63,.03,.049,-2,.005);
   }
   glow(0,-.52+rise,.045,.21,-2,.23+.49*hit);
   orb(0,.02+rise,0,shuttle?.205:multi?.161:.233,shuttle?.51:.524,shuttle?.102:.184,-1);
   rod(0,.32+rise,0,0,(shuttle?.63:.79)+rise,0,shuttle?.138:multi?.127:.177,variant===0?-8:-1,.021);
   if(multi){
    for(const s of [-1,1]){
     rod(s*.272,-.41+rise,0,s*.272,.29+rise,0,.119,-1,.109);
     rod(s*.272,.29+rise,0,s*.235,.52+rise,0,.109,-1,.015);
     box(s*.145,-.22+rise,0,.11,.043,.075,-7);
     rod(s*.272,-.32+rise,0,s*.272,-.23+rise,0,.120,-3,.117);
    }
    rod(0,.11+rise,0,0,.19+rise,0,.166,-8,.164);
   }else if(shuttle){
    for(const s of [-1,1]){
     orb(s*.26,-.203+rise,0,.111,.32,.042,-1,s*.64);
     rod(s*.089,.12+rise,0,s*.436,-.33+rise,0,.058,-3,.026);
     box(s*.073,.277+rise,.098,.071,.046,.014,-6,s*.18);
    }
    rod(0,-.29+rise,0,0,-.42+rise,-.23,.093,-1,.051);
   }else{
    for(const s of [-1,1]){
     rod(s*.13,-.19+rise,.02,s*.41,-.50+rise,-.031,.109,-8,.047);
     rod(s*.21,-.40+rise,.052,s*.41,-.49+rise,.012,.058,-8,.039);
    }
    disc(0,.13+rise,.17,.121,-7);
    orb(0,.13+rise,.193,.093,.093,.061,-6);
    orb(-.034,.164+rise,.234,.025,.030,.012,-1);
   }
   break;
  }
  case 71: { // Balão de ar quente
   const drift=.069*sway,dy=.051*bass,paint=(h+.028)%1;
   const xRadius=[.49,.72,.43][variant],yRadius=[.53,.34,.55][variant],zRadius=[.34,.33,.42][variant];
   if(variant===2){
    // An envelope shaped like two balloons stitched side by side.
    for(const side of [-1,1]){
     orb(drift+side*.208,.246+dy,0,xRadius,yRadius,zRadius,side>0?paint:-8,side*.204);
     orb(drift+side*.245,.32+dy,.282,.123,.387,.104,-1,side*.12);
    }
   }else{
    orb(drift,.26+dy,0,xRadius,yRadius,zRadius,paint);
    for(let j=0;j<8;j++){
     const a=tau*j/8,dx=Math.cos(a),dz=Math.sin(a);
     orb(drift+xRadius*.817*dx,.257+dy,zRadius*.78*dz,.115,yRadius*.875,.100,j%2?paint:-1,-dx*.14);
    }
   }
   const neck=variant===1?-.055:-.219;
   rod(drift,.09+dy,0,drift,neck+dy,0,variant===1?.24:.31,paint,.102);
   orb(drift,neck+dy,0,.108,.031,.108,-4);
   for(const sx of [-1,1]) for(const sz of [-1,1]){
    const spread=variant===1?.22:.124;
    rod(drift+sx*.093,neck+dy,sz*.081,sx*spread,-.584+dy,sz*.104,.014,-4);
   }
   const basket=variant===1?.258:variant===2?.121:.159;
   box(0,-.663+dy,0,basket,.09,.123,-4);
   box(0,-.583+dy,0,basket+.014,.024,.137,-2);
   if(detail) for(let j=-3;j<=3;j++) box(j*basket*.26,-.66+dy,.129,.009,.063,.010,-2);
   glow(drift,neck-.06+dy,.087,.085,-2,.14+.52*hit);
   break;
  }
  case 72: { // Bicicleta
   const paint=.48+.10*h;
   const crank=t*2.4+i+.27*hit;
   const xs=variant===1?[-.40,.42]:variant===2?[-.62,.66]:[-.55,.53];
   const radii=variant===1?[.176,.467]:variant===2?[.301,.216]:[.307,.307];
   const ys=radii.map(r=>r-.64);
   for(let wheel=0;wheel<2;wheel++){
    const x=xs[wheel],y=ys[wheel],r=radii[wheel];
    ring(x,y,0,r-.018,.036,-3);
    ring(x,y,.009,r-.047,.012,-7);
    orb(x,y,0,.051,.049,.075,-7);
    const spokes=detail?8:4;
    for(let j=0;j<spokes;j++){
     const a=(crank*radii[0]/r)+j*tau/spokes;
     rod(x,y,.013,x+(r-.049)*Math.cos(a),y+(r-.049)*Math.sin(a),.015,.008,-7);
    }
   }
   const hubX=variant===1?xs[1]:-.10,hubY=variant===1?ys[1]:-.30;
   const seatX=variant===1?.16:variant===2?-.31:-.22;
   const seatY=variant===1?.57:variant===2?.42:.36;
   const headX=variant===1?.34:variant===2?.40:.34;
   const headY=variant===1?.53:variant===2?.30:.28;
   for(const side of [-1,1]){
    rod(xs[0],ys[0],side*.03,seatX,seatY-.16,side*.034,.026,paint);
    rod(xs[1],ys[1],side*.035,headX,headY,side*.034,.025,paint);
   }
   rod(seatX,seatY-.16,0,hubX,hubY,0,.035,paint);
   if(variant!==1) rod(xs[0],ys[0],0,hubX,hubY,0,.027,paint);
   if(variant===0) rod(seatX,seatY-.16,0,headX,headY-.04,0,.027,paint);
   if(variant!==1) rod(hubX,hubY,0,headX,headY-.09,0,.035,paint);
   rod(seatX,seatY-.16,0,seatX-.046,seatY,0,.022,-7);
   box(seatX-.05,seatY+.012,0,.121,.026,.070,-3,.11);
   rod(headX,headY,0,headX+.065,headY+.11,0,.025,-7);
   rod(headX+.065,headY+.11,-.128,headX+.065,headY+.11,.128,.019,-7);
   if(variant===0){
    for(const side of [-1,1]){
     rod(headX+.064,headY+.11,side*.126,headX+.172,headY+.051,side*.142,.020,-3);
     rod(headX+.172,headY+.051,side*.142,headX+.094,headY-.016,side*.142,.019,-3);
    }
   }else if(variant===2){
    // Long john with a low open cargo box between the wheels.
    box(.262,-.142,0,.298,.037,.166,-4);
    for(const side of [-1,1]){
     box(.262,-.034,side*.153,.310,.086,.024,-4);
     box(.262,.063,side*.157,.315,.023,.026,-2);
    }
    for(const x of [-.046,.568]) box(x,-.036,0,.032,.088,.166,-4);
   }
   disc(hubX,hubY,.103,.068,-7);
   const pedalX=hubX+.125*Math.cos(crank),pedalY=hubY+.125*Math.sin(crank);
   rod(hubX,hubY,.112,pedalX,pedalY,.151,.022,-7);
   box(pedalX,pedalY,.16,.062,.022,.051,-3);
   break;
  }
  case 73: { // Pipa
   const dx=.102*sway,dy=.065*bass,paint=(h+.051)%1;
   if(variant===2){
    // Box kite in two canvas bands with see-through passages.
    for(const y of [-.13,.488]){
     for(const side of [-1,1]){
      box(dx+side*.22,y+dy,0,.020,.174,.210,side>0?paint:-8,.098);
      box(dx,y+dy,side*.20,.22,.168,.014,side>0?paint:-1,.098);
     }
    }
    for(const sx of [-1,1]) for(const sz of [-1,1]) rod(dx+sx*.22,-.39+dy,sz*.20,dx+sx*.22,.72+dy,sz*.20,.016,-2);
    rod(dx-.22,.16+dy,-.2,dx+.22,.16+dy,.2,.012,-2);
   }else{
    const diamond=variant===0;
    const height=diamond?.91:.64;
    const length=diamond?.48:.75;
    for(let j=0;j<10;j++){
     const v=(j+.3)/10,y=.71-height*v+dy;
     const width=(diamond?(v<.37?v/.37:(1-v)/.63):v)*length;
     const center=dx+(1-v)*.082;
     for(const side of [-1,1]) orb(center+side*width*.46,y,-.026+side*.022*v,width*.61,.061-.014*variant,.019,side>0?paint:-8,side*.03);
    }
    rod(dx+.082,.71+dy,.02,dx,.71-height+dy,.02,.013,-2);
    const ribY=(diamond?.36:.19)+dy,span=diamond?.48:.61;
    rod(dx-span,ribY,.015,dx+span,ribY,.015,.012,-2);
   }
   for(const branch of variant===1?[-1,1]:[0]){
    let x=dx+branch*.53,y=dy+(variant===1?.11:variant===2?-.35:-.2);
    for(let j=1;j<=5;j++){
     const next=x-.037+.047*Math.sin(j-t*2+i),down=y-(variant===2?.066:.112);
     rod(x,y,.021,next,down,.045,.011,-1);
     if(j%2===0) orb(next,down,.052,.073,.028,.017,j===4?-2:paint,sway*.43);
     x=next;y=down;
    }
   }
   break;
  }
  case 74: { // Farol marítimo
   orb(-.16,-.74,-.036,.71,.16,.31,-3);
   orb(.34,-.73,.054,.51,.12,.24,-4);
   const steel=variant===1,house=variant===2;
   const x=house?-.30:-.08,deck=house?.24:.48;
   const width=steel?.257:house?.212:.223;
   if(steel){
    for(const side of [-1,1]) for(const z of [-1,1]){
     rod(x+side*.275,-.69,z*.246,x+side*.108,deck,z*.108,.034,-7);
     rod(x+side*.134,deck-.15,z*.137,x-side*.272,-.66,z*.236,.021,-4);
     box(x+side*.275,-.66,z*.244,.071,.046,.057,-7);
    }
    rod(x,-.62,0,x,deck-.03,0,.064,-4,.045);
   }else if(house){
    rod(x,-.69,0,x,deck,0,.272,-4,.174);
    box(.225,-.442,0,.329,.245,.241,-1);
    for(const side of [-1,1]){
     box(.225,-.142+side*.011,side*.151,.358,.041,.193,-8,.02,side*.52);
     box(.223+side*.147,-.41,.254,.073,.082,.023,-3);
    }
    box(x,-.51,.258,.053,.112,.019,-3);
   }else{
    rod(x,-.69,0,x,deck,0,.248,-1,.159);
    rod(x,-.34,0,x,-.13,0,.226,-8,.210);
    rod(x,.092,0,x,.301,0,.192,-8,.174);
    box(x,-.52,.234,.059,.126,.022,-3);
   }
   orb(x,deck,0,width+.039,.036,width+.029,-7);
   box(x,deck+.094,0,width*.64,.086,width*.66,-6);
   for(const side of [-1,1]) for(const z of [-1,1]){
    rod(x+side*width*.70,deck+.017,z*width*.70,x+side*width*.70,deck+.191,z*width*.70,.014,-4);
    if(detail) rod(x+side*width*.97,deck+.057,z*width*.95,x+side*width*.97,deck+.006,z*width*.95,.009,-7);
   }
   rod(x,deck+.179,0,x,deck+(steel?.274:.356),0,width+.015,steel?-7:-8,.023);
   const beam=Math.sin(t*1.55+i);
   orb(x+beam*.096,deck+.088,.082,.059,.064,.038,-2);
   glow(x+beam*.096,deck+.088,.148,.216,-2,.44+.35*hit);
   if(detail) glow(x+beam*.41,deck+.088,-.10,.283,-2,.10+.25*Math.abs(beam));
   break;
  }
  case 75: { // Cacto
   orb(0,-.74,-.037,.78,.12,.26,-4);
   orb(.22,-.62,.11,.43,.11,.15,-2);
   const green=.29+.045*h;
   const tip=.62+.029*sway;
   if(variant===0){
    rod(-.06,-.69,0,-.06,tip,0,.158,green,.128);
    orb(-.06,tip,0,.13,.156,.13,green);
    for(const side of [-1,1]){
     const y=side<0?-.23:-.39;
     rod(-.06,y,0,side*.37,y+.034,0,.100,green);
     rod(side*.37,y+.034,0,side*.50,y+.19,0,.098,green);
     rod(side*.50,y+.19,0,side*.50,y+.55,0,.096,green,.084);
     orb(side*.50,y+.55,0,.084,.101,.084,green);
    }
    for(const x of [-.09,-.04,.019]) rod(x,-.64,.145,x,tip,.114,.012,-5,.009);
   }else if(variant===1){
    // Prickly pear paddles branch in alternating planes.
    const pads=[[0,-.38,0,.228,.34,.117,.11],[-.26,-.066,.045,.193,.30,.101,.58],
       [.236,-.026,-.03,.177,.264,.097,-.58],[-.38,.271,.055,.141,.230,.079,.14],
       [.37,.247,-.056,.153,.232,.087,-.08],[.06,.32,.008,.142,.247,.082,.20]];
    for(const [x,y,z,w,l,d,a] of pads){
     orb(x,y,z,w,l,d,green,a);
     if(detail) for(let j=0;j<5;j++){
      const dX=(j%2-.5)*.70*w;
      orb(x+dX+(2-j)*.022*a,y+(j-2)*l*.27,z+d*.936,.015,.017,.012,-2);
     }
    }
    orb(.404,.47,-.04,.071,.093+.024*hit,.059,-8,-.36);
    orb(-.39,.49,.062,.054,.082,.051,-8,.24);
   }else{
    // Barrel cactus with radial ribs and a smaller offset pup.
    for(const [x,y,r] of [[-.14,-.30,.353],[.43,-.482,.193]]){
     orb(x,y,0,r,r*1.22,r,green);
     const count=detail?10:7;
     for(let j=0;j<count;j++){
      const a=tau*j/count,dx=Math.cos(a),dz=Math.sin(a);
      orb(x+dx*r*.87,y,dz*r*.87,r*.186,r*1.06,r*.188,-5,-dx*.15);
      if(detail&&j%2===0) for(const yOffset of [-.40,0,.40]){
       const d=(1-Math.abs(yOffset)*.15)*r;
       rod(x+dx*d,y+yOffset*r,dz*d,x+dx*(d+.062),y+yOffset*r+.038,dz*(d+.062),.014,-1,.004);
      }
     }
     orb(x,y+r*1.22,0,r*.255,r*.167,r*.257,-2);
    }
   }
   break;
  }
  case 76: { // Abelha
   const bumble=variant===1,worker=variant===2;
   const stroke=Math.sin(t*(bumble?17:worker?22:26)+i+.27*Math.sin(t*4+i))*(.56+.28*hit);
   for(const side of [-1,1]){
    // Wing centres, backs and veins use the same shoulder hinge.
    const angle=side*(stroke+.24);
    const wing=(x,z,y=0)=>[x,.119-z*Math.sin(angle)+y*Math.cos(angle),side*.10+z*Math.cos(angle)+y*Math.sin(angle)];
    const span=bumble?.48:worker?.58:.64;
    const z=side*span;
    orb(...wing(-.084,z*.51),bumble?.158:.133,.036,span*.55,-6,0,angle);
    orb(...wing(-.218,z*.38),.111,.025,span*.37,-6,0,angle);
    rod(...wing(.005,0,.022),...wing(-.094,z*.86,.022),.012,-7,.004);
    if(detail) rod(...wing(-.063,z*.32,.028),...wing(-.203,z*.58,.023),.008,-7,.004);
   }
   const abdomenX=bumble?-.223:-.214;
   const w=bumble?.426:worker?.384:.449;
   const hy=bumble?.315:worker?.236:.197;
   const hz=bumble?.283:worker?.224:.188;
   orb(abdomenX,0,0,w,hy,hz,-2);
   for(const fraction of [-.68,-.30,.15]){
    const line=Math.sqrt(1-fraction*fraction);
    const x=abdomenX+fraction*w;
    orb(x,0,0,bumble?.086:.056,hy*line+.009,hz*line+.010,-3);
   }
   orb(.068,.002,0,bumble?.199:.147,hy*.85,hz*.88,-4);
   if(!bumble) rod(-.57,-.019,0,worker?-.672:-.737,-.041,0,.067,-3,.008);
   // The existing head anchor also identifies the local flight frame.
   orb(.30,.032,.047,.235,bumble?.222:.190,bumble?.212:.188,-2,.11);
   for(const side of [-1,1]){
    orb(.411,.104,side*.155,.108,bumble?.136:.115,.073,-3,.12);
    orb(.441,.145,side*.213,.034,.046,.022,-1);
    const p=side*.116;
    rod(.375,.172,p,.453,.295,p*1.47,.017,-3,.013);
    rod(.453,.295,p*1.47,.540,.353,p*1.60,.013,-3,.009);
    orb(.54,.353,p*1.6,.022,.028,.026,-3);
    for(let j=0;j<(detail?3:2);j++){
     const x=-.225+j*.169;
     const kick=.043*Math.sin(6*t+j*1.5+side*.4);
     const z=side*(j===0?.19:.15);
     rod(x,-hy*.64,z*.66,x-.081+kick,-.327,z,.020,-3);
     rod(x-.081+kick,-.327,z,x+.015+kick,-.373,z+side*.032,.017,-4,.008);
     if(worker&&j===0){
      orb(x-.094+kick,-.317,z+side*.048,.120,.087,.071,-2,-.32);
      if(detail) orb(x-.111+kick,-.281,z+side*.079,.079,.055,.049,.098,-.41);
     }
    }
   }
   if(bumble&&detail) for(let j=0;j<14;j++){
    const a=j*2.4,f=.78*(j/13*2-1),r=Math.sqrt(1-f*f);
    const x=abdomenX+w*f,y=hy*r*Math.cos(a),z=hz*r*Math.sin(a);
    const g=1.12+.06*Math.sin(j*3.31);
    rod(x,y*.96,z*.96,x-.014,y*g,z*g,.013,j%3?-2:-4,.003);
   }
   break;
  }
  case 77: { // Moinho de vento
   orb(0,-.722,-.058,.65,.138,.273,-4);
   const tower=variant===0,post=variant===1;
   const y=tower?.22:post?.24:.39,z=post?.249:.223;
   if(tower){
    rod(0,-.70,-.06,0,.36,-.06,.33,-1,.235);
    rod(0,.36,-.06,0,.69,-.06,.27,-8,.026);
    box(0,-.57,.251,.081,.142,.023,-4);
    box(-.13,-.18,.247,.06,.064,.024,-3);
   }else if(post){
    for(const side of [-1,1]){
     rod(side*.35,-.69,-.028,0,-.18,-.05,.075,-4,.064);
     rod(0,-.66,side*.28,0,-.18,-.06,.055,-4,.044);
    }
    box(0,-.03,-.08,.263,.263,.239,-4);
    box(-.128,.252,-.08,.176,.041,.278,-8,.49);
    box(.128,.252,-.08,.176,.041,.278,-8,-.49);
    for(let j=-2;j<=2;j++) box(j*.083,-.032,.162,.025,.216,.014,-2);
   }else{
    for(const side of [-1,1]) for(const z of [-1,1]){
     rod(side*.29,-.69,z*.19,side*.080,y,z*.047,.031,-7,.021);
     rod(side*.265,-.62,z*.17,-side*.154,-.02,z*.089,.014,-4);
    }
    box(0,y,.023,.112,.080,.228,-7);
    rod(0,y,-.20,-.45,y,-.415,.024,-7);
    orb(-.45,y,-.415,.161,.145,.028,-8,.17);
   }
   const spin=t*(tower?.63:post?.42:1.16)+.14*i;
   const n=tower?4:post?4:8;
   const tip=tower?.66:post?.64:.51;
   for(let j=0;j<n;j++){
    const a=spin+j*tau/n,dx=Math.cos(a),dy=Math.sin(a);
    const length=post?.208:tower?.231:.171;
    const wide=post?.116:tower?.075:.052;
    const middle=tip-length+.025;
    rod(0,y,z,dx*tip,y+dy*tip,z+.016,.022,-7,.011);
    if(variant===2){
     orb(dx*middle-dy*.038,y+dy*middle+dx*.038,z+.018,length,.060,.024,-7,a+.16);
    }else{
     box(dx*middle-dy*.065,y+dy*middle+dx*.065,z+.018,length,wide,.022,post?-4:-1,a);
     if(detail) for(let row=0;row<3;row++){
      const q=middle-length*.74+row*length*.76;
      box(dx*q-dy*.061,y+dy*q+dx*.061,z+.044,.015,wide,.009,post?-2:-4,a);
     }
    }
   }
   orb(0,y,z+.076,.093,.091,.058,-2);
   glow(0,y,z+.124,.091,-2,.12+.32*hit);
   break;
  }
  case 78: { // Cogumelos
   orb(0,-.72,-.036,.83,.15,.305,-4);
   orb(-.28,-.66,.121,.36,.076,.16,-5);
   const oyster=variant===1,morel=variant===2;
   const mushrooms=oyster?[[-.41,-.23,0,.37],[-.12,.16,-.10,.46],[.35,-.09,.14,.34],[.38,.34,-.11,.29]]:
    [[-.51,-.14,.11,.261],[.025,.22,-.055,.376],[.52,-.17,.06,.248]];
   for(let j=0;j<mushrooms.length;j++){
    const [x,y,z,r]=mushrooms[j];
    const dx=.035*Math.sin(t*1.6+j+i),a=oyster?(j%2?-1:1)*.31:dx;
    const capY=y+.027*bass;
    const baseX=oyster?x*.25:x-.024;
    const length=oyster?r*.89:morel?r*1.21:r*.55;
    rod(baseX,-.69,z,x+dx,capY-.016,z,.084,-1,.057);
    orb(x+dx,capY-.01,z,r,.064,r*.55,-4,a,-a*.67);
    orb(x+dx,capY+length*.48,z-.024,r*(morel?.62:.98),length,r*(morel?.51:.60),morel?.069:oyster?.109:j===1?-8:.055,a);
    if(morel){
     const rows=detail&&j===1?5:3;
     const cells=detail?(j===1?6:4):3;
     for(let l=0;l<rows;l++){
      const f=l/(rows-1)*1.46-.74;
      const rr=Math.sqrt(1-f*f);
      for(let n=0;n<cells;n++){
       const angle=n*tau/cells+l*.42;
       const x0=x+dx+Math.cos(angle)*rr*r*.562,y0=capY+length*(.48+f),z0=z-.024+Math.sin(angle)*rr*r*.473;
       orb(x0,y0,z0,r*.137,length*.125,r*.097,-4,Math.cos(angle)*.28);
      }
     }
    }else if(oyster){
     for(let l=-2;l<=2;l++){
      const f=l*.32;
      rod(x+dx,capY-.036,z+.03,x+dx+f*r,capY-.035+f*r*a,z+r*.49,.010,-1,.004);
     }
    }else{
     for(let l=0;l<(detail?7:4);l++){
      const a=l*2.4;
      const size=r*(.10+.028*(l%3));
      orb(x+dx+Math.cos(a)*r*.68,capY+length*.96+.035*Math.sin(l),z+.075+Math.sin(a)*r*.276,
          size,size*.64,size*.57,-1,Math.sin(a)*.29);
     }
    }
   }
   break;
  }
  case 79: { // Concha do mar
   if(variant===0){
    // Nautilus, with growth ribs wrapping around a hollow mouth lip.
    orb(-.10,.022,-.028,.598,.541,.215,-4);
    orb(-.11,.048,.013,.55,.498,.229,.088+.047*h);
    for(let j=0;j<12;j++){
     const a=-1.08+j*.478,r=.61*Math.exp(-j*.109);
     orb(-.14+Math.cos(a)*r,.084+Math.sin(a)*r*.90,.146+.065*Math.sin(j*.24),
       r*.408+.039,r*.232+.035,.073,j%3===2?-1:-2,a+Math.PI*.5);
    }
    orb(.43,-.32,.052,.282,.184,.177,-1,-.44);
    orb(.491,-.324,.181,.179,.106,.097,-4,-.46);
    orb(.513,-.346,.249,.122,.070,.039,-3,-.47);
   }else if(variant===1){
    const pivot=-.44;
    orb(0,-.29,0,.231,.171,.144,-4);
    for(let j=-4;j<=4;j++){
     const a=j*.207,length=.61-.019*Math.abs(j);
     const x=Math.sin(a)*length*.68,y=pivot+Math.cos(a)*length*.68;
     orb(x,y,.021,.149,length*.69,.122,.073+.063*h,-a);
     orb(x,y,.10,.057,length*.64,.106,j%3===0?-1:-2,-a);
     if(detail) rod(Math.sin(a)*.22,pivot+Math.cos(a)*.22,.178,x,y+.065,.204,.013,-4,.007);
    }
    orb(0,-.405,.085,.261,.104,.140,-2);
   }else{
    // Auger shell with a long row of narrowing spiral whorls.
    const a=-.32;
    for(let j=0;j<9;j++){
     const r=.339*Math.pow(.82,j);
     const y=-.36+j*.147,x=y*.343;
     orb(x,y,0,r,r*.65+.025,r*.71,.055+.039*h,a);
     orb(x+.016,y+.029,.025,r*1.02,r*.27,r*.71,j%2?-2:-1,a-.12);
    }
    orb(-.19,-.53,.04,.255,.214,.185,-1,-.4);
    orb(-.16,-.546,.164,.171,.128,.077,-4,-.4);
    orb(-.14,-.552,.215,.127,.091,.032,-3,-.38);
   }
   break;
  }
  case 80: { // Pássaros
   const swallow=variant===0,gull=variant===1;
   const body=[.36,.423,.255][variant],hy=[.093,.131,.091][variant],hz=[.112,.135,.089][variant];
   const coat=swallow?.62:gull?-1:.31+.11*h;
   const cadence=swallow?9:gull?4.5:27;
   const pulse=swallow?.19+.81*Math.pow(.5+.5*Math.sin(t*.91+i),2):gull?.91*Math.pow(.5+.5*Math.sin(t*.67+i),5):.80;
   const beat=Math.sin(t*cadence+i)*(pulse+.105*hit);
   orb(-.03,0,0,body,hy,hz,coat);
   orb(.023,-.049,0,body*.80,hy*.61,hz*.87,swallow?-1:gull?-1:.23);
   const headX=gull?.309:swallow?.252:.199,headY=gull?.093:.072;
   orb(headX,headY,0,gull?.139:.104,gull?.127:.084,gull?.111:.075,coat);
   rod(headX+.064,headY-.014,0,headX+(gull?.267:swallow?.177:.452),headY+(gull?-.028:.003),0,gull?.038:.021,gull?-2:-3,.005);
   for(const side of [-1,1]){
    orb(headX+.039,headY+.026,side*(gull?.096:.066),.023,.022,.016,-3);
    const a=side*(beat+(gull?.13:.22));
    const wing=(x,z,y=0)=>[x,.013-z*Math.sin(a)+y*Math.cos(a),side*hz*.53+z*Math.cos(a)+y*Math.sin(a)];
    const span=gull?.78:swallow?.59:.39;
    const z=side*span;
    const elbow=swallow?-.11:gull?-.065:-.032;
    const end=swallow?-.352:gull?-.251:-.207;
    orb(...wing(elbow,z*.36),gull?.218:swallow?.164:.126,gull?.041:.029,span*.43,coat,0,a);
    orb(...wing(end,z*.74),gull?.164:swallow?.140:.107,.026,span*.30,gull?-1:coat,0,a);
    rod(...wing(elbow+.088,z*.33),...wing(end-.066,z*.965),.049,gull?-1:coat,.009);
    orb(...wing(end-.073,z*.906),gull?.119:.082,.027,span*.158,gull?-3:coat,0,a);
    if(detail&&gull) for(let j=0;j<3;j++){
     const reach=.60+.121*j,x=end-.082+.021*j;
     rod(...wing(x+.159,z*reach),...wing(x-.057,z*(reach+.084)),.014,j===2?-1:-7,.004);
    }
    const tail=gull?.583:swallow?.743:.466;
    const spread=swallow?.176:gull?.144:.101;
    orb(-tail*.76,-.028,side*spread*.74,tail*.32,.027,spread*.58,coat);
    rod(-body*.67,-.012,side*.033,-tail,-.05,side*spread,.042,coat,swallow?.008:.025);
    if(!swallow) rod(-.093,-hy*.73,side*.061,-.186,-hy-.073,side*.066,.014,gull?-2:-3,.011);
   }
   break;
  }
 }
}
