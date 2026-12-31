// Graphite studies use artist-authored landmarks and offline edge chains.
// All pigment, pressure, erasures and repeats are generated at playback.
window.PutsAtelier=(()=>{
 const {min,max,sin,cos,abs,sqrt}=Math;
 const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x));
 const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const canvas=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
 };
 // Keep one swatch of the prepared support, before the first pencil contact.
 // The rubber never sees stroke IDs. Even an unrelated line crossing the
 // footprint loses graphite; a painted pixel is inaccessible to the rubber.
 function exposed(g,isPainted,x,y,rx,ry,w=g.canvas.width,h=g.canvas.height){
  if(!isPainted)return;
  const l=max(0,Math.floor(x-rx)),r=min(w,Math.ceil(x+rx));
  const top=max(0,Math.floor(y-ry)),bottom=min(h,Math.ceil(y+ry));
  if(r<=l||bottom<=top)return;
  let protectedPixels=false;
  g.beginPath();
  g.rect(l,top,r-l,bottom-top);
  for(let v=top;v<bottom;v++){
   let start=-1;
   for(let u=l;u<=r;u++){
    if(u<r&&isPainted(u,v)){
     if(start<0)start=u;
    }else if(start>=0){
     g.rect(start,v,u-start,1);start=-1;
     protectedPixels=true;
    }
   }
  }
  if(protectedPixels)g.clip('evenodd');
 }
 function graphiteRub({paper:g,isPainted,transparent=false}){
  let support;
  if(!transparent){
   // Match the CPU-backed paper. A GPU pattern otherwise forces a full
   // texture readback on every dab when the artist rocks the eraser.
   const swatch=document.createElement('canvas');
   swatch.width=g.canvas.width;swatch.height=g.canvas.height;
   const base=swatch.getContext('2d',{willReadFrequently:true});
   base.drawImage(g.canvas,0,0);
   support=g.createPattern(base.canvas,'no-repeat');
  }
  return (x,y,rx,ry,angle=0,pressure=.8)=>{
   if(!(rx>0&&ry>0&&pressure>0))return;
   const r=max(rx,ry)+1;
   g.save();
   g.resetTransform();
   exposed(g,isPainted,x,y,r,r);
   g.globalCompositeOperation=transparent?'destination-out':'source-over';
   g.fillStyle=support||'#000';
   // Feather the pad and retain graphite in the tooth even at full pressure.
   for(let k=0;k<3;k++){
    const t=1-.23*k;
    g.globalAlpha=clamp(pressure)*(.18+.16*k);
    g.beginPath();g.ellipse(x,y,rx*t,ry*t,angle,0,Math.PI*2);g.fill();
   }
   g.restore();
  };
 }
 // Each opening measures the composition differently. The leading
 // gestures locate an axis, a negative shape, a shadow or the setting.
 // Landmarks are in thousandths of the corresponding support dimension.
 const approaches=[
  [[0,175,125,350,241,335,408,154,550,198,646,387],[232,615,306,436,423,481,520,508,688,425,781,303],[122,974,173,742,155,403,198,123,233,463,295,714,401,899],[0,749,241,732,589,653,823,602,988,523]],
  [[443,117,430,226,441,355,490,476,464,767],[74,713,184,548,294,491,321,389,287,255,361,124],[619,128,675,214,690,347,667,433,589,502],[10,325,112,298,164,323,216,308,313,294]],
  [[13,447,163,218,317,91,421,96,501,268],[405,340,401,524,488,710,589,753,710,706],[0,523,92,487,218,639,331,570,405,606],[364,953,600,921,789,834,979,688]],
  [[543,522,561,634,519,723,494,841,455,977],[617,688,666,546,790,453,914,411,998,397],[489,666,430,783,438,823,471,809,503,728],[23,427,358,573,784,793,993,930]],
  [[526,140,509,309,533,491,490,722,469,878],[384,263,422,271,468,224,489,217,459,366],[776,266,736,253,676,156,611,122,680,291,701,467],[1,426,223,409,396,411,658,411,821,374]],
  [[425,316,405,398,353,448,410,526,485,591],[346,332,326,453,351,538,440,592,526,567],[652,430,657,518,574,562,495,591,477,686],[348,307,480,181,637,135,777,199,852,439]],
  [[328,101,222,216,89,498,65,735,144,847],[290,194,327,118,382,267,453,322,614,690],[777,754,782,332,754,175,726,331,749,718],[1,959,119,847,319,878,713,953,988,943]],
  [[507,62,479,181,423,376,488,643,474,789],[256,667,265,298,286,117,375,42,494,14],[592,93,653,148,635,258,676,441,731,639],[2,759,245,711,374,679,649,694,798,750,818,989]],
  [[99,461,197,472,311,407,371,455],[370,473,398,484,467,429,567,329],[4,681,79,745,156,868,284,875,422,993],[491,587,484,384,555,183,664,68,818,23,973,127]],
  [[690,91,680,274,721,415,691,594],[341,508,387,408,564,415,586,510],[172,238,124,314,155,410,211,480,310,478],[252,184,439,41,579,161,567,269,389,267]]
 ];
 // Bounded changes of pose. Centre, reach, displacement and tilt in the
 // study affect all nearby measurements together, including the setting.
 const poses=[
  [[565,768,166,265,91,-21,.03],[700,246,185,225,-35,31,-.08],[885,180,226,307,-52,61,-.13],[466,325,400,321,41,21,.09]],
  [[466,220,315,247,-11,5,.11],[725,694,355,241,52,-63,.17],[607,331,251,319,-17,-27,-.07],[435,298,133,137,6,-5,.04]],
  [[424,164,270,235,20,-13,.07],[631,668,142,172,6,-46,.02],[588,862,230,178,-21,18,.05],[165,593,220,172,-18,-29,-.12]],
  [[556,560,133,140,19,-16,.05],[438,598,510,240,-7,-33,-.07],[438,752,251,165,-27,-14,.16],[427,201,607,230,17,28,.11]],
  [[526,146,109,147,9,-18,.12],[577,387,133,235,18,-17,.09],[478,817,290,168,11,-19,.02],[717,299,204,237,-8,31,-.13]],
  [[521,295,242,201,-12,-27,.05],[652,516,140,136,-22,13,.12],[451,381,110,83,7,-12,.04],[799,422,204,402,24,-27,-.05]],
  [[898,823,263,195,-47,-21,.08],[322,114,146,143,-28,-26,-.21],[883,398,186,443,32,-44,.06],[501,126,211,180,15,40,-.04]],
  [[585,167,126,149,11,-15,.11],[464,474,219,417,-32,19,.04],[421,151,157,123,-18,-9,.07],[748,701,152,124,18,-5,-.07]],
  [[295,436,186,165,20,18,.07],[517,312,301,403,-37,-12,.08],[827,535,240,165,9,-21,-.05],[247,868,242,185,-24,28,.08]],
  [[644,242,122,112,-15,9,-.09],[528,626,205,322,-25,15,.06],[248,341,181,224,16,-14,.13],[436,131,213,167,-12,-21,.04]]
 ];
 function pose(points,[cx,cy,rx,ry,dx,dy,tilt],strength){
  const a=[];
  for(let k=0;k<points.length;k+=2){
   const x=points[k]-cx,y=points[k+1]-cy;
   const influence=strength*clamp(1-(x/rx)**2-(y/ry)**2);
   a.push(cx+x+influence*(dx-y*tilt),cy+y+influence*(dy+x*tilt));
  }
  return a;
 }
 // Directions for the simulation, based on the surfaces and paintings.
 // The initial studies are new interpretations, not recovered drawings.
 const directions=[
  {study:{medium:'lápis azul',inks:['#263d60'],shadow:'#354966',weight:1.16,density:1.19,jitter:1.09,mode:'hatch'},
   paint:{length:.83,width:.92,body:.14,light:1.02,spread:.99,dry:.26,wash:.84}},
  {study:{medium:'terra queimada',inks:['#604739'],shadow:'#765543',weight:.81,density:.83,jitter:.51,mode:'veil'},
   paint:{length:1.13,width:1.04,body:.01,light:.64,spread:.54,dry:.07,wash:.72}},
  {study:{medium:'tinta de bloco',inks:['#234450'],shadow:'#40636e',weight:1.03,density:1.13,jitter:.52,mode:'hatch',phases:[0,1,2,4,5]},
   paint:{length:1,width:1,body:0,light:.55,spread:1,dry:.18,wash:1}},
  {study:{medium:'giz escuro',inks:['#462a38'],shadow:'#6d3f3e',weight:1.49,density:1.56,jitter:1.12,mode:'hatch',limit:2},
   paint:{length:1.15,width:.94,body:.15,light:.36,spread:1.18,dry:.78,wash:1.35}},
  {study:{medium:'linha de terra',inks:['#70443d'],shadow:'#795c44',weight:.98,density:1.23,jitter:.59,mode:'hatch',limit:2},
   paint:{length:1.13,width:.86,body:.09,light:.52,spread:.78,dry:.22,wash:.81}},
  {study:{medium:'estudo em umbra',inks:['#654737'],shadow:'#77533d',weight:1.02,density:1.08,jitter:.65,mode:'veil'},
   paint:{length:1.01,width:.98,body:.04,light:.72,spread:.62,dry:.09,wash:.86}},
  {study:{medium:'contorno e planos de cor',inks:['#436d90','#2d5341','#235747','#97621f','#805036','#855138','#855138','#684239'],
   planes:['#78a7c9','#317b48','#2f795b','#d9ae39','#b97b50','#cc925f','#be855a','#9d603f'],
   weight:1.58,density:1.99,jitter:.35,mode:'planes',limit:1,phases:[0,1,2,3,4],edges:.19,studyEnd:108},
   paint:{length:1.22,width:1.09,body:.29,light:.53,spread:.54,dry:.12,wash:1.64}},
  {study:{medium:'desenho ocre',inks:['#705228'],shadow:'#a27b3f',weight:1.09,density:1.26,jitter:.54,mode:'tiles',limit:2},
   paint:{length:.8,width:.98,body:.12,light:1.06,spread:.75,dry:.19,wash:1.17}},
  {study:{medium:'terra avermelhada',inks:['#8c5142'],shadow:'#ad6958',weight:1.24,density:1.29,jitter:.66,mode:'hatch',limit:2},
   paint:{length:1.02,width:1.14,body:.19,light:.41,spread:.66,dry:.28,wash:1}},
  {study:{medium:'contorno preciso',inks:['#4b493e'],shadow:'#6a6152',weight:.92,density:1.30,jitter:.39,mode:'hatch',limit:2},
   paint:{length:1.06,width:.86,body:.11,light:.65,spread:.69,dry:.16,wash:.8}}
 ];
 const direction=i=>directions[i];
 // Paths in the coordinate system of the reference image. Only the
 // broad colour study uses these masks. Pencil and oil can cross them.
 const abaporuPlanes=[
  'M0 0H1600V1874H0Z',
  'M0 1796Q96 1566 217 1582Q371 1588 523 1632L920 1698 1250 1795Q1440 1695 1600 1807V1874H0Z',
  'M1187 1419Q1158 1329 1149 978Q923 928 947 477Q946 174 990 63Q1007 18 1057 36Q1090 48 1081 185L1080 559Q1082 744 1148 813L1151 551Q1149 340 1195 312Q1247 293 1286 325Q1310 344 1308 529L1316 1078Q1364 1017 1360 879Q1362 590 1332 352Q1318 163 1344 130Q1367 100 1420 120Q1463 141 1475 348Q1505 783 1480 981Q1451 1248 1319 1290L1323 1445Z',
  'M789 16C890 13 962 105 963 203C963 302 885 383 791 384C691 384 616 302 614 205C612 109 689 18 789 16Z',
  'M464 200Q399 329 335 420Q217 610 144 803Q65 1005 41 1158Q17 1314 72 1454Q119 1565 206 1583Q294 1590 346 1452Q460 1294 522 1064L562 854 525 615Q385 558 469 348Q450 311 506 231Z',
  'M462 601Q541 461 649 531Q703 554 737 642L891 1062Q950 1240 990 1289Q1086 1423 1352 1444Q1467 1450 1534 1443Q1579 1443 1575 1535Q1576 1619 1510 1630Q1578 1663 1575 1734Q1567 1799 1500 1790L1470 1764Q1469 1821 1419 1819Q1414 1876 1349 1840L1327 1834Q1333 1892 1232 1855L849 1756Q721 1733 691 1545Q686 1446 645 1330L541 1093Q482 971 483 841Q478 780 510 737Q466 774 444 838Q425 792 462 601Z',
  'M313 1523Q166 1276 174 1124Q173 923 283 605Q353 353 438 349Q506 342 488 488Q477 572 421 762Q343 1006 379 1154Q405 1295 460 1426Q495 1517 572 1525Q739 1555 746 1702L747 1779Q745 1810 729 1797Q763 1860 713 1852L673 1828Q698 1880 644 1858L599 1825Q611 1870 556 1849Q376 1778 313 1523Z',
  'M462 205Q488 149 552 142Q581 135 578 162Q575 186 551 206Q587 268 608 347Q651 454 635 491Q623 525 594 516Q560 515 565 446Q563 340 520 234L478 273Z'
 ];
 function planeMasks(w,h){
  const transform=new DOMMatrix().scaleSelf(w/1600,h/1874);
  const shapes=abaporuPlanes.map(svg=>{
   const scaled=new Path2D();
   scaled.addPath(new Path2D(svg),transform);
   return scaled;
  });
  return shapes.map((shape,i)=>{
   const cuts=shapes.slice(i+1).map(top=>{
    const cut=new Path2D();
    cut.rect(0,0,w,h);cut.addPath(top);
    return cut;
   });
   return {shape,cuts};
  });
 }



 function pencil(art,i,seed,variant=0,surface){
  const {w,h,study}=art,unit=sqrt(w*h)/1100;
  const ink=surface?.paper||canvas(w,h),style=direction(i).study;
  const v=variant&3,composition=seeded(seed^0x54c93a),hand=seeded(seed^0x8412d7),tooth=seeded(seed^0x7a339f);
  const plans=[[],[],[],[],[],[]],breaks=[0,16,38,72,115,133,148];
  const opening=['axis','space','shadow','setting'][v];
  const proposal=poses[i][v],extent=.82+.32*composition();
  const finish=Math.floor(composition()*3);
  const stats={hatchBands:[0,0,0,0,0,0],repeats:0,soft:0,lines:0,wrong:0,lifted:0,kept:0,hatching:0,
   opening,extent,finish,medium:style.medium,planes:0,rubs:0,reserves:0,pressureHits:0,returns:0,decision:null};
  const line=(s,points,wrong=false)=>plans[s].push({points,wrong});
  function oval(s,x,y,rx,ry,wrong=false,a=0){
   const points=[];
   for(let j=0;j<=33;j++){
    const t=j*.202,dx=rx*cos(t)*(1+.023*sin(t*3+x)),dy=ry*sin(t)*(1+.021*cos(t*4+y));
    points.push(x+dx*cos(a)-dy*sin(a),y+dy*cos(a)+dx*sin(a));
   }
   line(s,points,wrong);
  }
  studies(i,line,oval,v,composition);
  const trial=plans[1].filter(m=>m.wrong);
  plans[1]=plans[1].filter(m=>!m.wrong);
  for(let s=0;s<2;s++)for(const m of plans[s]){
   m.points=pose(m.points,proposal,extent*(s?.72:1));
  }
  const entry=pose(approaches[i][v],proposal,extent);
  plans[0].unshift({points:entry,opening:true,shadow:v===2});
  // A shadow needs a second side. Compare the breadth of the mass before
  // closing it, instead of tracing the final outline at the outset.
  if(v===2&&style.mode!=='planes')plans[0].splice(1,0,{points:entry.map((x,j)=>x+(j%2?8:-11)*sin(.32*j)),shadow:true,opening:true});
  plans[1].splice(Math.ceil(plans[1].length*.13),0,...trial);
  // Reconsider one related group after modelling neighbouring volumes.
  // An optional short lift crosses everything here, including useful marks.
  const review=trial.map(m=>({points:m.points,review:true,proposal:m}));
  const restore=plans[2];
  const [cx,cy,rx,ry]=proposal;
  const distance=({points})=>{
   let best=Infinity;
   for(let j=0;j<points.length;j+=2)best=min(best,((points[j]-cx)/rx)**2+((points[j+1]-cy)/ry)**2);
   return best;
  };
  const nearby=restore.slice().sort((a,b)=>distance(a)-distance(b)).slice(0,3);
  for(const m of nearby){m.fix=true;restore.splice(restore.indexOf(m),1)}
  const at=Math.floor(restore.length*(.08+composition()*.21));
  restore.splice(at,0,...review,...nearby);
  const landmarks=restore.length;

  // Sample the same ownership masks as the paint score, on the sparse
  // study grid. No reproduction of the finished work is loaded.
  const {cols,rows,tones}=study;
  const owner=new Uint8Array(tones.length);
  for(const [id,{bounds}] of art.regions.entries()){
   for(const [x,y,width,height] of bounds||[]){
    const l=Math.ceil(x*cols/w-.5),r=Math.ceil((x+width)*cols/w-.5);
    const top=Math.ceil(y*rows/h-.5),bottom=Math.ceil((y+height)*rows/h-.5);
    for(let row=top;row<bottom;row++)owner.fill(id,row*cols+l,row*cols+r);
   }
  }
  const print=art.style==='woodcut';
  const subjects=print?Array.from({length:6},(_,band)=>({band})):art.regions;
  const subject=(x,y)=>{
   const col=clamp(Math.floor(x*cols),0,cols-1),row=clamp(Math.floor(y*rows),0,rows-1);
   // plate_voice in atelier-score.py assigns six motifs across five plates.
   if(print){
    if(x>.53&&x<.72&&y>.62&&y<.75)return 4;
    if(x>.19&&x<.60&&y<.42)return 5;
    if(y<.37&&(x>.53||x<.16))return 2;
    if(y>.77&&x>.41&&x<.87||x>.11&&x<.25&&y>.56&&y<.72)return 3;
    return x<.47&&y<.75?0:1;
   }
   return owner[row*cols+col];
  };
  // Follow adjacent edges before travelling to another part of the work.
  // A serpentine order keeps long contours together as the subject changes.
  const paths=study.paths.map(([weight,...points],rank)=>{
   const j=Math.floor(points.length/4)*2,x=points[j],y=points[j+1];
   const part=subject(x/1000,y/1000),row=Math.floor(y/93);
   return {points,weight:weight/100,order:part*30000+row*1001+(row%2?1000-x:x),rank};
  });
  paths.sort((a,b)=>a.order-b.order);
  plans[2].push(...paths.filter(m=>m.rank<paths.length*(style.edges??.41)));
  const last=paths.filter(m=>m.rank<paths.length*.36).sort((a,b)=>distance(a)-distance(b));
  const limit=min(last.length,Math.ceil(paths.length*(.06+.017*finish)));
  const late=new Set(print?[]:last.slice(0,limit));
  for(const m of paths)if(!style.edges||m.rank<paths.length*style.edges)plans[late.has(m)?5:4].push(m);
  if(print){
   // Clear the white passages with a kneaded rubber while the block is
   // still a drawing. Follow the lip, lift the spray in short groups,
   // then separate the boats and Fuji. Never rub the printed impression.
   const reserves=[
    [1,140,57,97,110,53,155,28,187,29,219,60],
    [0,120,46,102,97,61,126,41,164,28,194,34,232,74,258,109],
    [127,45,151,41,178,36,205,45,219,57],
    [89,76,113,65,150,50,180,47,199,50],
    [108,84,127,85,150,69,167,58,190,48,215,57],
    [117,101,135,98,149,90,177,73,195,65,210,69],
    [211,49,220,71,244,94,264,116,268,138],
    [173,109,191,88,216,82,242,95,259,122],
    [200,93,188,119,183,147,192,189,213,211],
    [0,146,32,144,63,179,96,201,134,186,159,173,181,188],
    [27,205,69,219,93,221,115,211,134,195,156,189],
    [0,257,60,250,121,237,163,211,202,232,242,255],
    [161,219,139,257,130,279,106,297],
    [184,235,217,269,269,286,317,283,350,268],
    [232,220,258,228,281,212,291,200,304,212,324,225,348,222],
    [309,239,347,234,396,194,424,162,460,123]
   ];
   for(const a of reserves)plans[5].push({reserve:true,points:a.map((x,k)=>1000*x/(k%2?309:460))});
  }
  const totals=[];
  for(const [s,list] of plans.entries()){
   let total=0;
   for(const m of list){
    const a=m.points,k=Math.floor(a.length/4)*2;
    m.subject=subject(a[k]/1000,a[k+1]/1000);
    m.band=subjects[m.subject].band;
    let length=0;
    for(let j=2;j<a.length;j+=2)length+=Math.hypot((a[j]-a[j-2])*w/1000,(a[j+1]-a[j-1])*h/1000);
    m.length=length;
    m.cost=.48+clamp(sqrt(length/unit/(m.weight==null?300:50)),.18,2.2);
    total+=m.cost;
   }
   totals[s]=total;
  }
  const handTime=plans[2].slice(0,landmarks).reduce((sum,m)=>sum+m.cost,0);
  const values=subjects.map(({band},id)=>({id,band,notes:[],head:0}));
  let shadeCount=0;
  const masks=style.mode==='planes'?planeMasks(w,h):null;
  if(style.mode==='planes'){
   // Scan the region masks in wide passes. The cactus and long arm get
   // vertical sweeps. Sky, sun and foot are laid across the surface.
   const step=Math.round(unit*15);
   for(const part of values){
    const vertical=[2,4,6,7].includes(part.id);
    const cross=vertical?w:h,along=vertical?h:w;
    const bounds=art.regions[part.id].bounds??[];
    // A pass crosses the whole silhouette. The mask shapes its edges;
    // adjacent passes meet at one shared line with equal paint load.
    const lo=bounds.reduce((m,r)=>min(m,r[vertical?0:1]),cross);
    const hi=bounds.reduce((m,r)=>max(m,r[vertical?0:1]+r[vertical?2:3]),0);
    for(let v=max(0,lo-step*2);v<min(cross,hi+step*2);v+=step){
     const breadth=min(step,cross-v),middle=v+breadth*.5;
     part.notes.push({x:vertical?middle:along*.5,y:vertical?along*.5:middle,
      angle:vertical?Math.PI*.5:0,id:part.id,shade:.56,length:along,breadth});
     shadeCount++;
    }
   }
  }else for(let j=0;j<tones.length;j++){
   const shade=(tones[j]>>5)/31;
   if(shade<(print?.24:.07))continue;
   const x=(j%cols+.15+.7*tooth())/cols,y=(Math.floor(j/cols)+.15+.7*tooth())/rows;
   const part=values[subject(x,y)];
   const m={x:x*w,y:y*h,angle:(tones[j]&31)*Math.PI/31,shade,id:part.id};
   part.notes.push(m);shadeCount++;
  }
  // Short nested runs follow the shadow from its core outwards. A held
  // phrase can carry a long sweep without jumping across the page.
  for(const part of values){
   if(!part.notes.length||style.mode==='planes')continue;
   const anchor=part.notes.reduce((a,b)=>a.shade>b.shade?a:b);
   for(const m of part.notes){
    const dx=m.x-anchor.x,dy=m.y-anchor.y;
    const radius=Math.hypot(dx,dy*1.15)+(1-m.shade)*unit*28+unit*8*sin(m.x*.023/unit);
    const ring=Math.floor(radius/(unit*42)),angle=Math.atan2(dy,dx)/Math.PI*.5+.5;
    m.order=ring+(ring%2?1-angle:angle);
   }
   part.notes.sort((a,b)=>a.order-b.order);
  }
  let subjectNow,remaining=0;
  function shadeNext(audio){
   if(cursor===shadeCount){
    for(const part of values)part.head=0;
    remaining=0;
   }
   if(!remaining||subjectNow.head===subjectNow.notes.length){
    let best=-Infinity;
    for(const part of values){
     if(part.head===part.notes.length)continue;
     const {band,notes,head}=part;
     const response=audio.response[band]+.9*(audio.attacks?.[band]||0);
     const score=response+.42*notes[head].shade-.8*head/notes.length;
     if(score>best){best=score;subjectNow=part}
    }
    remaining=style.mode==='planes'?5+Math.round(8*(audio.sustained||0)):Math.ceil(84+198*(audio.sustained||0)+133*audio.energy);
   }
   remaining--;
   stats.hatchBands[subjectNow.band]++;
   hatch(subjectNow.notes[subjectNow.head++],audio,cursor<shadeCount);
  }
  const rubber=graphiteRub(surface||{paper:ink,transparent:true});
  // Decide at the return, not when writing the hypothesis. With sustained
  // sound, carry useful guides into shadow. On a release, open up the light.
  function revisit(m,audio){
   if(!stats.decision){
    const sustained=audio.sustained??.4;
    const lift=(v!==2||audio.trend<-.23)&&
     (v===0||v===3||audio.trend<-.14||audio.detail+.24*audio.accent>.29+sustained*.45);
    stats.decision=lift?'lift':'retain';
    stats.reviewBand=m.band;
   }
   if(stats.decision==='retain'){
    // Test a short parallel plane with the side of the pencil and leave
    // the old measurement in place for the next, more descriptive line.
    const a=m.points,n=Math.min(8,a.length),start=Math.floor((a.length-n)/4)*2;
    const points=a.slice(start,start+n).map((x,j)=>x+(j%2?5:-7));
    return trace({points,band:m.band,weight:.38,parallel:true},2,audio);
   }
   return rubPath(m,unit*(11+5*audio.detail+3*(audio.body[0]||0)));
  }
  function rubPath(m,r){
   const path=[],a=m.points;
   let travel=0,next=0;
   for(let j=2;j<a.length;j+=2){
    const x=a[j-2]*w/1000,y=a[j-1]*h/1000,dx=a[j]*w/1000-x,dy=a[j+1]*h/1000-y;
    const d=Math.hypot(dx,dy);
    if(!d)continue;
    const angle=Math.atan2(dy,dx);
    while(next<travel+d){
     const t=(next-travel)/d,slip=r*.18*sin(next/r*2.3);
     path.push([x+t*dx-slip*dy/d,y+t*dy+slip*dx/d,angle+.19]);
     next+=r*.64;
    }
    travel+=d;
   }
   return {path,r,reserve:m.reserve};
  }
  const valueAt=(x,y)=>{
   const cell=clamp(Math.floor(y*rows/h),0,rows-1)*cols+clamp(Math.floor(x*cols/w),0,cols-1);
   return (tones[cell]>>5)/31;
  };
  function lift({path,r,reserve},from,to,audio){
   const n=path.length;
   for(let k=Math.floor(n*from);k<Math.floor(n*to);k++){
    const [x,y,angle]=path[k],t=k/n;
    // Press, rock and release. A loaded rubber loses efficiency.
    const pressure=(reserve?.59:.37)+.29*sin(Math.PI*t)+.1*audio.accent;
    // Rock the pad away from the dense side of the wave rather than
    // cutting a white channel through a useful shadow.
    const light=reserve?clamp((.55-valueAt(x,y))/.56,.045,.92):1;
    rubber(x,y,r,r*.72,angle,pressure*(1-.21*t)*light);
    stats.rubs++;
   }
   if(to===1&&n){
    if(reserve)stats.reserves++;
    else{stats.lifted++;stats.kept--}
   }
  }
  function trace(m,s,audio){
   if(m.reserve)return rubPath(m,unit*(25+4*audio.detail));
   if(m.review)return m.proposal.wasDrawn?revisit(m,audio):{strokes:[]};
   const points=m.points,fine=m.weight!=null;
   const voice=audio.response[m.band]||0,sustain=audio.sustained||0;
   const force=clamp(.25+audio.accent*.36+audio.energy*.2+voice*.27);
   const repeats=min(style.limit??5,fine?1+Number(hand()<audio.detail*.42):
    1+Math.floor(.72+force*.94+(audio.attack?.[1]||0)*1.15+hand()*.71));
   const wobble=(fine?.64:[4.7,3.2,1.8][s])*unit*style.jitter;
   const opacity=style.density*(fine?(s===2?.16:s===5?.34:.40)*(.56+.64*m.weight):
    [m.opening?.19:.134,m.wrong?.178:.115,.214][s])*(.8+.39*force);
   stats.repeats+=repeats-1;stats.lines++;
   if(m.wrong){
    m.wasDrawn=true;
    stats.wrong++;stats.kept++;
    // The musical phrase changes the proposed arc and its companion
    // measurements. The rubber follows those same material coordinates.
    const breadth=.07*(sustain-audio.accent)+.04*(audio.trend||0);
    for(let j=0;j<points.length;j+=2){
     points[j]+=breadth*(points[j]-cx);points[j+1]+=breadth*(points[j+1]-cy);
    }
   }
   if(m.fix)stats.returns++;
   // Stiffen the perspective construction. Taper the tangent on the
   // short side of a corner, or a short return can bow far past its target.
   const straight=i===9&&(points[1]<190||points[0]>366&&points[0]<580&&points.length<=16)||
    i===3&&points[0]<165&&points.at(-2)>410&&points.at(-1)>565;
   const strokes=[];
   for(let r=0;r<repeats;r++){
    const phase=hand()*6,slant=(hand()-.5)*wobble;
    const path=[];
    for(let j=0;j<points.length-2;j+=2){
     const dx=(points[j+2]-points[j])*w/1000,dy=(points[j+3]-points[j+1])*h/1000;
     const count=max(1,Math.ceil(Math.hypot(dx,dy)/(unit*6)));
     // Cardinal curve through the landmarks. Keep architectural corners.
     const bend=fine||straight?.035:(s===0?.23:.36)+.10*sustain;
     const tangent=(k,dir)=>{
      if(k<0||k+1>=points.length)return bend;
      const vx=(points[k]-points[k+2*dir])*w/1000,vy=(points[k+1]-points[k+1+2*dir])*h/1000;
      const len=Math.hypot(dx,dy),other=Math.hypot(vx,vy);
      const turn=-dir*(vx*dx+vy*dy)/max(.01,len*other);
      return bend*min(1,2*len/max(1,len+other))*clamp(.38+.7*turn,.15,1);
     };
     const incoming=tangent(j-2,1),outgoing=tangent(j+4,-1);
     const curve=(axis,scale)=>{
      const a=points[j+axis],b=points[j+axis+2];
      const da=incoming*(b-(points[j+axis-2]??a)),db=outgoing*((points[j+axis+4]??b)-a);
      return t=>(a+(b-a)*t*t*(3-2*t)+t*(1-t)*((1-t)*da-t*db))*scale;
     };
     const X=curve(0,w/1000),Y=curve(1,h/1000);
     for(let k=0;k<count;k++){
      const t=k/count,b=path.length*.23+phase;
      path.push([X(t)+wobble*(.56*sin(b)+.26*(hand()-.5))+slant,
                 Y(t)+wobble*(.57*cos(b*.87)+.26*(hand()-.5))-slant]);
     }
    }
    path.push([points.at(-2)*w/1000+slant,points.at(-1)*h/1000-slant]);
    if(r%2)path.reverse();
    const side=m.shadow||m.parallel;
    const width=unit*(side?5.5:fine?1.35:1.94)*(.74+.54*hand())*style.weight;
    strokes.push({path,width,side,alpha:opacity*(r?.72:1)*(side?.49:1)});
   }
   return {strokes,late:s===5,band:m.band,accent:0,ink:style.inks[m.subject]??style.inks[0]};
  }
  // The centreline is cubic between the sampled pencil positions. Width
  // is fixed as the tip reaches a sample, so an accent cannot redraw the tail.
  function pencilPoints(path){
   const points=[path[0]];
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],prev=path[j-2]??a,next=path[j+1]??b;
    const count=max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(1.65*unit)));
    for(let k=1;k<=count;k++){
     const t=k/count,q=1-t;
     points.push(a.map((v,axis)=>v+(b[axis]-v)*t*t*(3-2*t)+
      t*q*(q*(b[axis]-prev[axis])-t*(next[axis]-v))*.38));
    }
   }
   let distance=0;
   return points.map(([x,y],j)=>{
    const a=points[max(0,j-1)],b=points[min(j+1,points.length-1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    if(j)distance+=Math.hypot(x-a[0],y-a[1]);
    return {x,y,nx:-dy/length,ny:dx/length,distance};
   });
  }
  let livePencil;
  function renderPencil(g,tip){
   const {shape,opacity,late,x,y,rx,ry}=tip;
   g.save();
   if(late&&surface?.isPainted)exposed(g,surface.isPainted,x,y,rx,ry,w,h);
   g.fillStyle=tip.ink;
   g.globalAlpha=opacity;
   g.fill(shape);
   g.restore();
  }
  function pencilShape(pass,limit,distance){
   const {points,side}=pass;
   const a=points[limit-1],b=points[limit];
   const frac=clamp((distance-a.distance)/max(1e-8,b.distance-a.distance));
   const interpolate=key=>a[key]+(b[key]-a[key])*frac;
   const tail={x:interpolate('x'),y:interpolate('y'),nx:interpolate('nx'),ny:interpolate('ny'),radius:interpolate('radius')};
   const shape=new Path2D();
   const offset=(p,sign)=>[p.x+p.nx*p.radius*sign,p.y+p.ny*p.radius*sign];
   const cap=(p,sign)=>{
    const nx=p.nx*p.radius,ny=p.ny*p.radius;
    shape.bezierCurveTo(p.x+sign*nx+ny*1.33,p.y+sign*ny-nx*1.33,
     p.x-sign*nx+ny*1.33,p.y-sign*ny-nx*1.33,...offset(p,-sign));
   };
   shape.moveTo(...offset(points[0],1));
   for(let j=1;j<limit;j++)shape.lineTo(...offset(points[j],1));
   shape.lineTo(...offset(tail,1));
   if(!side)cap(tail,1);
   else shape.lineTo(...offset(tail,-1));
   for(let j=limit-1;j>=0;j--)shape.lineTo(...offset(points[j],-1));
   if(!side){
    const head=points[0];
    cap({...head,nx:-head.nx,ny:-head.ny},1);
   }
   shape.closePath();
   return shape;
  }
  function stroke(mark,from,to,audio){
   if(to<=from)return;
   if(mark.r)return lift(mark,from,to,audio);
   const {strokes,late,band}=mark;
   if(audio.hit)mark.accent=max(mark.accent,audio.accent);
   const first=strokes.length===1?1:.56;
   const rest=(1-first)/max(1,strokes.length-1);
   for(let r=0;r<strokes.length;r++){
    const pass=strokes[r];
    const at=r?first+(r-1)*rest:0,span=r?rest:first;
    if(from>=at+span-1e-8||to<=at)continue;
    const progress=to>=at+span-1e-8?1:clamp((to-at)/span);
    const points=pass.points??=pencilPoints(pass.path);
    const length=points.at(-1).distance;
    if(length<1e-6)continue;
    const distance=progress*length;
    const accent=max(mark.accent,audio.accent*.6,audio.attacks?.[band]||0);
    if(pass.opacity==null){
     const {x,y}=points[0];
     const stock=print?.36+.44*valueAt(x,y):1;
     pass.opacity=clamp(pass.alpha*.91*(.84+.21*audio.body[1]+.32*accent)*stock);
     pass.box=[x,y,x,y];
     pass.measured=0;
     pass.limit=1;
    }
    while(pass.limit<points.length-1&&points[pass.limit].distance<distance)pass.limit++;
    for(;pass.measured<=pass.limit;pass.measured++){
     const p=points[pass.measured];
     const pressure=sin(Math.PI*p.distance/length);
     const grit=.94+.06*sin(p.x*1.37+p.y*.88);
     p.radius=.5*pass.width*(.52+.74*pressure)*(.92+.58*accent)*grit;
     const box=pass.box;
     box[0]=min(box[0],p.x);box[1]=min(box[1],p.y);
     box[2]=max(box[2],p.x);box[3]=max(box[3],p.y);
     if(mark.accent>.4)stats.pressureHits++;
     mark.accent*=.76;
    }
    const [l,t,rgt,b]=pass.box;
    const tip={shape:pencilShape(pass,pass.limit,distance),opacity:pass.opacity,ink:mark.ink,late,
     x:(l+rgt)*.5,y:(t+b)*.5,rx:(rgt-l)*.5+pass.width+2,ry:(b-t)*.5+pass.width+2};
    // A pass becomes part of the bitmap once. Until lift-off the stage
    // shows its growing outline over the paper, with a single moving cap.
    if(progress===1){
     renderPencil(ink,tip);
     livePencil=null;
    }else livePencil=tip;
   }
  }

  function hatch(m,audio,broad){
   const {x,y,shade,angle}=m;
   const body=audio.body[0],fine=audio.detail,sustain=audio.sustained||0;
   const l=12*unit*(.69+shade*.65+sustain*.55);
   const k=shade**(print?1.89:1.56);
   ink.save();ink.translate(x,y);ink.rotate(angle+(tooth()-.5)*.4+.075*(audio.pan||0));
   ink.lineCap='round';ink.strokeStyle=style.shadow??style.inks[0];
   if(style.mode==='planes'){
    ink.restore();ink.save();
    const {shape,cuts}=masks[m.id];
    ink.clip(shape);
    for(const cut of cuts)ink.clip(cut,'evenodd');
    ink.translate(x,y);ink.rotate(angle);
    ink.fillStyle=style.planes[m.id];ink.globalAlpha=broad?.46:.34;
    ink.fillRect(-m.length*.5,-m.breadth*.5,m.length,m.breadth);
    ink.restore();stats.planes++;
    return;
   }
   if(style.mode==='tiles'){
    ink.fillStyle=style.shadow;ink.globalAlpha=k*(broad?.19:.29);
    const side=unit*(broad?11:4);
    ink.fillRect(-side*.5,-side*.5,side*1.38,side);
    ink.restore();stats.planes++;
    return;
   }
   if(broad||style.mode==='veil'){
    ink.lineWidth=unit*(7+9*k)*(style.mode==='veil'?1.18:1)*style.weight;
    ink.globalAlpha=k*(.097+.078*body+.046*audio.accent)*(print?.73:1)*style.density;
    const path=new Path2D();path.moveTo(-l*.55,0);path.quadraticCurveTo(0,1.6*unit,l*.53,0);ink.stroke(path);surface?.trace?.(path,ink);
    if(tooth()<.08+.38*body+.18*sustain){
     ink.lineWidth=unit*22;ink.globalAlpha=k*.084;ink.stroke(path);stats.soft++;
    }
    ink.restore();
    return;
   }
   const count=1+Math.floor(k*2.3+fine*2+audio.accent);
   for(let r=0;r<count;r++){
    if(r===3)ink.rotate(1.2);
    const d=(tooth()-.5)*unit*11;
    ink.lineWidth=(.55+tooth()*1.2)*unit*style.weight;
    ink.globalAlpha=(.059+.19*k)*(.78+.42*audio.accent)*(print?.71:1)*style.density;
    const path=new Path2D();path.moveTo(-l*.67,d);
    path.quadraticCurveTo(0,d+(tooth()-.5)*unit*4,l*.58,d+.6*unit);ink.stroke(path);surface?.trace?.(path,ink);
   }
   stats.hatching+=count;
   ink.restore();
  }
  // A free accent can choose the next stroke, but never split the
  // proposal, the response or a return to a damaged contour.
  function choose(list,s,audio){
   if(!audio.hit||gesture)return;
   const lead=audio.response.indexOf(max(...audio.response))/5;
   const reach=s>=4?13:4;
   let best=Infinity,id=cursor;
   for(let k=cursor;k<min(list.length,cursor+reach);k++){
    const m=list[k];
    if(m.opening||m.wrong||m.review||m.fix||m.reserve||s===2&&k===landmarks)break;
    const tone=1-clamp(m.length/unit/(m.weight!=null?90:750));
    const priority=abs(lead-tone)+.16*(k-cursor)/reach-.55*audio.response[m.band];
    if(priority<best){best=priority;id=k}
   }
   [list[cursor],list[id]]=[list[id],list[cursor]];
  }
  let current=-1,cursor=0,gesture,done=0,spent=0,prior;
  function run(s,t,audio){
   if(s===3){
    if(audio.hit&&audio.phraseChange)remaining=0;
    // Establish the planes lightly before deepening them. A rectangular
    // score boundary must not become a black patch on otherwise bare paper.
    const target=shadeCount*(min(1,t/.39)+clamp((t-.39)/.61));
    while(cursor<Math.floor(target)){shadeNext(audio);cursor++}
    return;
   }
   const list=plans[s];
   let until=totals[s]*t;
   if(s===2)until=handTime*min(1,t/.59)+(totals[s]-handTime)*clamp((t-.59)/.41);
   if(cursor<list.length&&spent<until)choose(list,s,audio);
   while(cursor<list.length&&spent<until){
    const m=list[cursor];
    if(!gesture){
     const p=m.points;
     const distance=prior?Math.hypot((prior.at(-2)-p[0])*w/1000,(prior.at(-1)-p[1])*h/1000):0;
     const travel=clamp(distance/unit/2200,0,.26)+(m.review?.09:0);
     gesture={...trace(m,s,audio),travel};
     prior=p;
    }
    const fraction=t===1?1:clamp((until-spent)/m.cost);
    const u=clamp((fraction-gesture.travel)/(1-gesture.travel));
    stroke(gesture,done,u,audio);
    if(fraction<1){done=u;break}
    spent+=m.cost;cursor++;done=0;gesture=null;
   }
  }
  return {stats,variant,get phase(){return current},advance(time,audio,haste=0){
   const pace=haste===3?[0,2]:haste===2?[0,1,2,4]:haste===1?[0,1,2,3,4]:[0,1,2,3,4,5];
   const active=style.phases?pace.filter(phase=>style.phases.includes(phase)):pace;
   if(active.length<6&&time<148){
    const duration=active.reduce((n,phase)=>n+breaks[phase+1]-breaks[phase],0);
    let at=time*duration/148;
    for(const phase of active){
     const span=breaks[phase+1]-breaks[phase];
     if(at<span){time=breaks[phase]+at;break}
     at-=span;
    }
   }
   if(current<0)current=0;
   ink.save();ink.resetTransform();ink.globalCompositeOperation='source-over';
   while(current<6&&time>=breaks[current+1]){
    if(active.includes(current)||gesture)run(current,1,audio);
    current++;cursor=done=spent=0;gesture=null;
   }
   if(current<6&&active.includes(current))run(current,clamp((time-breaks[current])/(breaks[current+1]-breaks[current])),audio);
   ink.restore();
  },finish(paper){
   if(!surface)paper.drawImage(ink.canvas,0,0);
  },draw(ctx,x,y,dw,dh){
   if(!surface&&current<6)ctx.drawImage(ink.canvas,x,y,dw,dh);
   if(livePencil){
    ctx.save();
    ctx.translate(x,y);ctx.scale(dw/w,dh/h);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    renderPencil(ctx,livePencil);
    ctx.restore();
   }
  }};
 }
 function studies(i,line,oval,v,random){
  if(i>1)return otherStudies(i,line,oval,v,random);
  const arc=(s,x,y,w,h,a,b,wrong=false)=>{
   const points=[];
   for(let k=0;k<=22;k++){
    const t=a+(b-a)*k/22;
    points.push(x+w*cos(t),y+h*sin(t));
   }
   line(s,points,wrong);
  };
  if(i===0){
   // The sky starts as a line of action. Save the little orbs for the second study.
   const stars=[[884,177,89],[356,539,64],[236,182,38],[604,96,42],[697,243,38],[138,485,30],[324,329,20],[103,54,32],[232,42,20],[345,49,29],[414,69,15],[43,460,16]];
   const hill=[-5,742,133,760,346,696,505,661,621,646,709,591,776,605,925,584,1010,512];
   const tree=[151,1006,123,858,168,695,148,356,193,501,194,72,234,420,264,697,299,566,330,767,420,884,449,1010];
   const steeple=(s,x,wrong)=>line(s,[x-30,877,x-18,795,x,642,x+15,797,x+21,873],wrong);
   line(0,hill);line(0,[0,805,218,795,495,820,718,775,1000,814]);
   line(0,[195,78,219,576,273,926]);line(0,[113,980,199,571,370,980]);
   line(0,[0,174,110,358,243,332,420,149,567,215,649,418,550,482,458,350]);
   for(const [x,y,r] of stars.slice(0,6))oval(0,x,y,r*.26,r*.32);
   // Moving the tower changes the slope of the two adjoining roofs.
   // Changing a luminous radius diverts the surrounding current as well.
   if(v===0){
    const x=642+random()*32;
    steeple(1,x,true);
    line(1,[x-108,874,x-54,819,x-16,841,x+16,840,x+68,809,x+93,849],true);
   }else if(v===1){
    oval(1,665,269,65,81,true);
    arc(1,665,269,87,98,-1.51,2.76,true);
    line(1,[555,217,578,301,632,382,746,373,842,302],true);
   }else if(v===2){
    oval(1,831,237,71,91,true);
    arc(1,857,217,56,79,1.1,4.5,true);
    arc(1,831,237,117,142,-2.9,-.29,true);
   }else{
    arc(1,495,423,253,237,-3.1,-.12,true);
    arc(1,495,423,227,218,-2.74,-.58,true);
    line(1,[710,304,740,385,726,471,663,485,603,437],true);
   }
   for(const [x,y,r] of stars.slice(1)){
    if(v===1&&x===697)continue;
    oval(1,x,y,r*.74,r*.93);
   }
   oval(1,487,316,156,150);oval(1,683,473,93,85);
   oval(1,239,717,85,274);oval(1,324,883,115,144);
   for(let k=0;k<6;k++)line(1,[435+97*k,910,440+97*k,861,481+97*k,822,527+97*k,860,529+97*k,921]);
   line(2,tree);line(2,hill);steeple(2,566,false);
   for(const [x,y,r] of stars){
    oval(2,x,y,r,r*1.25);
    if(r>28)oval(2,x,y,r*.64,r*.8);
   }
   arc(2,907,158,53,73,1.4,4.65);
   for(const [x,y,r] of [[485,337,175],[683,476,119]]){
    const pts=[];
    for(let n=0;n<54;n++){
     const a=n*.18,d=r*(1-n/55);
     pts.push(x+d*cos(a),y+d*sin(a)*.83);
    }
    line(2,pts);
   }
   for(let k=0;k<3;k++)line(2,[0,185+k*39,90,343+k*37,180,375+k*34,323,226+k*26,465,173+k*27,565,191+k*22]);
   return;
  }
  // Portrait measured from the local reproduction. Each alternative
  // brings adjacent measurements with it. The oil score keeps the sitter.
  const ridge=[0,275,35,235,98,204,151,237,219,263,253,238,307,232];
  const east=[684,242,734,239,779,269,847,235,888,253,959,261,1000,270];
  line(0,ridge);line(0,east);line(0,[0,415,158,402,316,403]);line(0,[731,399,1000,418]);
  oval(0,477,236,122,127);
  line(0,[486,363,498,474,474,806]);line(0,[191,557,493,445,836,544]);
  if(v===1){
   line(0,[834,539,900,696,599,678]);
   line(0,[751,600,736,651,782,669]);
  }else line(0,[835,532,897,740,665,821,443,819]);
  line(0,[180,982,471,779,784,972]);
  oval(1,491,222,162,138);oval(1,468,246,121,110);
  if(v!==0)line(1,[444,110,426,215,438,360]);
  line(1,[326,226,380,227,426,226]);line(1,[469,223,570,222,648,235]);
  oval(1,496,648,286,228);oval(1,319,734,210,67,false,-.34);oval(1,587,847,184,58,false,.13);
  oval(1,485,816,146,50,false,.32);oval(1,866,738,147,193,false,-.52);
  if(v===0){
   line(1,[456,123,438,207,427,268,431,359],true);
   line(1,[367,212,407,218,449,224,503,230,568,231],true);
   line(1,[362,257,374,311,415,352,456,362,523,342],true);
  }else if(v===1){
   // Elbow opened out, palm against the waist. Recheck the triangular
   // interval, the sleeve seam and the shoulder before lowering the arm.
   line(1,[692,447,793,485,870,562,915,675,893,709,766,698,683,682],true);
   line(1,[775,545,805,620,749,643,685,639,651,652,628,685,640,704,681,681],true);
   line(1,[777,556,742,609,734,638,781,629,798,617],true);
   line(1,[736,648,728,672,742,693,793,694,808,665,802,628],true);
   line(2,[762,477,839,516,899,592,924,690,894,757,779,806]);
   line(2,[796,602,823,683,795,761,721,790]);
   line(2,[588,812,644,806,710,815,796,800]);
  }else if(v===2){
   line(1,[335,187,307,275,349,378,298,442,341,448],true);
   line(1,[620,141,678,245,655,346,701,395,667,418,616,406],true);
   line(1,[640,234,638,314,617,377,648,416],true);
  }else{
   line(1,[390,303,423,295,455,296,486,302,506,313],true);
   line(1,[415,305,440,311,476,309,490,307],true);
   line(1,[502,301,517,314,523,331],true);
  }
  line(2,[71,710,160,605,189,571,300,498,315,402,290,285,316,184,373,108,465,84,573,95,666,142,704,283,715,379,781,468,945,525,996,708]);
  line(2,[372,164,350,217,359,280,394,341,444,369,520,349,574,300,592,222,533,168,441,130,372,164]);
  line(2,[386,197,414,194,447,204]);line(2,[456,201,496,188,554,195]);
  line(2,[387,226,411,218,431,227,413,233,389,227]);
  line(2,[467,224,494,215,538,222,502,231,470,225]);oval(2,410,226,6,6);oval(2,494,223,7,6);
  line(2,[448,210,441,241,418,269,448,275,470,267]);
  line(2,[400,302,426,305,448,303,467,304,491,298]);
  line(2,[415,305,443,313,475,305]);
  line(2,[369,366,379,421,314,489,391,527,540,547,651,459,692,415]);
  // The upper hand rests across the lower wrist. Give each fingertip its
  // own return curve and leave the palm open to the diagonal shadow.
  line(2,[161,765,201,735,257,725,302,733,354,738,418,754,461,769,517,789,531,789]);
  line(2,[463,770,519,794,571,827,578,840,564,846,539,837,465,804]);
  line(2,[465,804,503,827,547,864,554,878,544,884,522,879,445,838]);
  line(2,[445,838,497,875,505,886,491,890,466,884,395,851]);
  line(2,[394,851,445,876,450,884,432,886,391,872,359,854,320,818,288,804,258,803]);
  line(2,[311,806,265,823,237,837,230,866,243,898]);line(2,[297,839,253,869,253,898,268,909]);
  line(2,[326,852,291,884,277,919,286,932,305,900,360,884,416,875]);
  line(2,[558,799,617,803,673,795,721,790,790,799]);
  line(2,[109,736,167,693,247,701,293,731]);line(2,[128,757,192,720,256,719,273,731]);
  line(2,[0,353,128,339,165,398,62,466,208,504,58,510,0,561]);
  line(2,[710,377,801,346,993,355,779,399,979,422]);line(2,ridge);line(2,east);
  for(let j=0;j<5;j++){
   const d=j*7;
   line(2,[372-d,154,322-d,267,347-d,353,307-d,433,323-d,478]);
   line(2,[604+d,143,653+d,240,641+d,319,665+d,404,625+d,472]);
  }
 }
function otherStudies(i, line, oval, variant, random) {
  const dimensions = [[460,309],[266,330],[460,289],[279,330],[1600,1874],[329,330],[460,209],[273,330]];
  const [width,height] = dimensions[i-2];
  function normalized(points) {
    return points.map((value, index) => Math.max(0, Math.min(1000, 1000 * value / (index % 2 ? height : width))));
  }
  let stage = 0;
  const p = (...points) => line(stage, normalized(points));
  const e = (x,y,rx,ry,rotation=0) => oval(stage, 1000*x/width, 1000*y/height, 1000*rx/width, 1000*ry/height, false, rotation);
  let alternatives;
  switch (i) {
    // The Great Wave: crest, trough, reciprocal shore swell and the low Fuji.
    case 2:
      p(0,142,65,91,121,41,167,27,194,34,222,79,263,112);
      p(197,85,183,119,184,160,200,199,235,224,280,236,328,225,370,202,423,154,460,122);
      p(254,230,291,200,321,227); p(5,174,52,210,91,215,120,193);
      p(181,246,225,279,284,288,322,282,364,259); p(0,271,59,249,121,240,163,211);
      p(160,308,209,288,260,296,312,286,382,248,460,211);
      stage = 1;
      e(164,82,53,34,-.42); e(187,171,15,51,-.3); e(50,173,38,21,.35); e(252,267,70,16,.35);
      p(1,113,28,111,52,95,90,63,129,40,162,27,190,29,213,57);
      p(122,97,139,106,160,104,181,90,200,77,218,79,239,103,244,124);
      p(198,91,181,129,181,151,184,172,195,200,214,218,242,228,278,237,334,225,371,198,415,160,460,123);
      p(1,157,31,148,74,194,110,202,129,185,149,173,168,177,180,189);
      p(19,178,60,208,93,213,130,192); p(274,216,292,199,314,220,330,228);
      p(190,235,209,267,248,286,291,294,339,280,365,260);
      p(161,218,190,249,204,286,234,307); p(316,285,380,252,426,231,458,221);
      stage = 2;
      p(0,123,24,119,48,101,82,68,118,45,150,30,169,27,189,28,201,33,218,51);
      p(110,70,105,80,107,94,117,101,131,102,153,89,175,72,198,64,211,69,213,88);
      p(180,124,184,108,193,95,210,88,228,90,246,98,264,114,271,122);
      p(198,88,192,107,182,130,182,155,185,172,195,199,210,216,231,222,254,228);
      p(0,156,14,141,28,143,44,154,53,168,78,188,103,197,122,193,143,175,156,174,180,192);
      p(0,170,24,185,43,190,66,202,108,206); p(16,187,43,207,71,220,90,223,116,208);
      p(183,232,198,250,221,266,248,275,292,280,332,276,361,262,344,278,313,287,281,292,247,289,211,276,195,259,183,232);
      p(245,227,273,217,291,200,309,214,325,223,355,220,379,203,410,170,435,145,459,123);
      p(259,235,301,242,339,240,381,226,418,199,458,162);
      p(133,296,150,275,162,249,165,226,178,247,182,274,194,296,215,308);
      p(166,308,211,292,237,299,271,296,303,287,358,267,412,231,459,208);
      p(288,307,328,293,355,280,389,261,423,245,458,240);
      for (const [x,y,d] of [[128,58,9],[142,52,11],[158,49,11],[180,44,7],[205,74,10],[222,78,10],[239,91,9],[255,106,8],[24,146,9],[53,159,6],[74,174,9],[131,149,10],[150,146,9],[10,290,10],[45,271,10],[65,274,10],[106,258,9],[131,241,8]]) {
        p(x-d,y+d,x-d,y,x-2,y-d,x+4,y-d,x+d,y-2,x+d-2,y+6,x+2,y+3);
      }
      p(25,22,40,22,42,88,26,88,25,22);
      alternatives = [[161,34,188,21,226,60,253,117],[274,218,290,157,325,217],[178,249,222,291,283,299,344,285],[52,183,75,154,99,170,110,198]];
      break;
    // The Scream: field and fjord curve around the figure and angular bridge.
    case 3:
      e(140,184,15,22); p(141,194,130,237,132,279,122,326);
      p(140,231,122,267,106,252,119,210,125,192); p(133,247,154,241,159,221,153,197);
      p(13,130,13,175); p(26,132,27,174); p(8,140,115,211); p(163,243,251,302); p(0,152,159,326);
      p(2,103,61,96,116,106,187,88,248,83); p(22,145,79,157,145,146,207,126,249,101);
      p(159,223,166,188,201,155,245,140); p(1,68,58,62,114,72,196,46,247,49);
      stage = 1;
      e(140,187,21,28); e(133,253,20,36,.2); e(140,199,4,7);
      e(10,127,6,10); e(25,128,6,10);
      p(123,204,117,218,105,250,111,271,121,268,127,250);
      p(153,205,159,213,162,234,155,251,148,273,147,320);
      p(128,219,125,240,123,259,114,285,113,323);
      p(29,145,86,179,113,207); p(162,232,254,307); p(5,160,96,244,153,324);
      p(2,104,36,102,78,106,112,108,173,99,228,85,249,86);
      p(24,143,66,151,119,147,150,139,171,120,212,112,248,109);
      p(161,234,166,204,181,170,207,145,245,128);
      p(251,151,231,167,219,194,214,222,225,264,239,284);
      p(3,62,51,55,93,62,132,63,185,49,245,44);
      p(3,31,58,24,111,32,158,26,204,30,249,25);
      stage = 2;
      p(135,163,144,161,154,166,159,178,159,189,152,207,145,217,135,213,129,205,122,188,123,176,127,167,135,163);
      p(128,177,132,176,136,178,135,184,130,185,127,182);
      p(143,178,148,178,151,181,150,186,145,187,143,184); e(140,201,4,7);
      p(119,209,116,196,118,179,122,176,123,196,127,207,127,221,119,241,116,262,111,271,105,268,105,254,111,226,115,214);
      p(156,173,161,185,158,200,155,211,161,222,159,238,153,254,149,271,147,291,147,318,151,329);
      p(127,220,130,229,138,234,145,228,150,217); p(122,251,116,277,110,296,110,328);
      p(146,241,139,263,135,280,134,306,136,327);
      p(4,119,10,116,15,122,15,134,16,155,15,166); p(19,119,25,116,30,124,30,138,32,159,29,177);
      p(27,145,74,172,113,197); p(33,150,83,191,111,215); p(163,233,204,263,249,290);
      p(167,247,207,282,250,318); p(10,165,52,216,91,259,136,328);
      p(6,95,43,92,72,93,108,98,146,90,187,83,224,83,248,80);
      p(29,133,70,139,113,137,148,136,163,130,153,127,139,126,136,121,150,117,181,114,209,107,236,111);
      p(43,153,76,157,110,154,154,147,193,135,236,119);
      p(2,71,46,66,90,75,123,75,170,66,208,56,246,59);
      p(2,41,34,37,77,39,111,44,149,38,182,39,213,32,246,41);
      p(188,203,186,180,207,154,238,141); p(223,268,211,233,213,195,233,165,248,148);
      alternatives = [[144,152,164,162,168,191,148,220,133,209],[21,148,78,159,140,186,231,251],[134,229,102,240,81,223,72,203],[7,66,63,70,117,89,192,74,244,73]];
      break;
    // The Birth of Venus: contrary diagonals of the winds and the advancing Hora.
    case 4:
      e(242,42,9,14,-.22); p(246,54,235,92,244,142,231,184,217,242);
      p(234,82,216,107,228,79,249,77); p(261,83,270,119,263,144,247,151);
      p(242,144,235,185,219,216,207,238); p(117,208,139,186,209,178,273,185,302,212,300,240,268,257,170,253,125,241,117,208);
      e(148,42,12,12); e(165,53,10,11);
      p(141,47,111,71,84,93,61,108,40,138,9,172);
      p(164,61,145,81,112,88,155,76); p(110,112,85,130,61,149,26,185);
      e(354,62,13,12); p(359,77,368,109,364,144,387,193,419,257);
      p(357,87,331,68,286,41); p(370,109,339,124,304,112);
      p(70,119,206,116,302,115); p(429,8,445,44,446,152,444,250);
      stage = 1;
      e(241,42,10,14,-.24); e(239,93,20,34,.2); e(245,140,18,30,.23); e(226,190,9,43,.28);
      e(143,42,11,12,.3); e(163,51,11,13,.22); e(100,65,16,36,.45); e(112,91,17,27,-.8);
      e(352,61,11,14,-.37); e(365,109,17,34,.12); e(384,179,31,54,-.32); e(203,209,88,26);
      p(249,27,259,28,260,41,281,53,280,70,268,76,278,104,276,138,256,155);
      p(228,61,215,74,211,98,214,107,229,88,249,77);
      p(265,76,272,99,274,123,259,145,240,153); p(246,150,231,192,216,233,215,241,227,251);
      p(237,149,229,177,221,199,213,223,192,243);
      p(127,188,115,211,114,229,139,244,178,252,217,246,256,255,297,243,307,225,293,205,273,190,248,183);
      p(86,33,100,50,99,66,76,83,80,107,96,117,110,122,84,138,46,163,27,186,14,198);
      p(132,54,124,80,108,92,94,96,117,99,144,93,160,76,167,60);
      p(371,78,382,92,381,110,372,130,388,137,386,159,419,202,427,225,446,236);
      p(349,91,327,77,297,50,276,35); p(374,113,357,120,334,120,307,109);
      p(342,63,327,48,307,40,278,40,319,73,312,93,320,113,304,126,328,148,318,182,345,227,353,234);
      p(278,160,319,162,306,175,329,198,308,208,344,225);
      stage = 2;
      p(241,29,236,33,234,40,238,51,246,57,254,51,251,43,249,35,241,29);
      p(236,40,241,39,244,41); p(242,41,240,46,244,47); p(240,50,246,51);
      p(235,53,230,58,220,62,214,71,210,85,212,105,218,105,225,90,233,83,250,76,255,79,249,83,238,85);
      p(229,88,228,97,224,110,222,125,222,145,220,173,214,197,207,221,192,241,195,245,207,239,220,225,232,199,248,168,256,149);
      p(254,53,257,63,265,72,269,91,273,108,274,123,270,136,261,146,255,149);
      p(239,146,241,140,247,138,258,139,258,145,251,152,246,154,241,160);
      p(220,225,215,239,218,245,229,254,235,251,225,244,224,237,231,218,239,193);
      p(236,29,245,25,256,27,260,35,259,42,267,51,274,52,281,47,277,43,288,46);
      p(249,57,257,62,262,72,271,80,274,93,280,110,278,130,271,143,257,150);
      p(248,146,254,151,256,161,250,174,248,188); p(261,50,268,60,269,71,281,79);
      p(143,30,153,31,159,40,153,52,145,56,137,51,134,44,138,36,143,30);
      p(162,35,171,40,174,48,171,58,165,64,158,63,154,57,157,51);
      p(139,51,134,57,115,62,103,68,95,75,95,82,109,86,123,85,140,82,154,71,155,62);
      p(87,84,77,91,78,105,90,115,112,115,119,108,111,97,106,89);
      p(105,117,89,129,76,135,63,136,52,150,41,166,30,181,27,193,21,200,15,196);
      p(63,121,45,140,30,150,24,163,14,178,8,182,6,172,11,162,12,151,22,149,41,132);
      p(96,53,83,38,75,22,90,23,104,32,115,43,121,58);
      p(351,49,344,55,345,64,337,69,341,75,352,77,356,82,361,78,364,69,361,57,351,49);
      p(363,83,357,84,347,81,333,67,317,58,302,47,287,39,280,32,274,33,276,39,289,47,294,55,309,66,322,79,337,92,350,101);
      p(367,91,375,95,376,109,373,119,368,126,355,128,339,124,324,123,310,113,307,107);
      p(356,129,346,138,345,151,351,164,356,183,356,206,377,218,391,228,422,237,442,233,446,239,431,246,411,244,378,237,358,226);
      p(360,226,358,238,346,253,347,260,355,261,365,248,370,238); p(411,244,418,255,423,264,428,263,427,253,424,245);
      p(345,73,337,57,323,46,302,43,284,43,306,57,315,69,321,81,315,92,318,107,325,112,317,120,304,126,319,132,329,144,325,158,329,177,318,182,321,200,344,223);
      p(131,188,114,204,113,220,120,232,143,244,171,252,194,252,215,246,242,252,269,251,296,243,307,232,306,218,292,203,273,190,246,183);
      for (const [x,y,tip] of [[120,207,192],[133,190,198],[157,182,203],[181,180,208],[204,181,218],[250,181,229],[270,191,230],[291,204,236],[302,223,243]]) p(x,y,(x+tip)/2,y+(247-y)*.63,tip,246);
      p(413,15,419,52,419,151,416,195); p(436,28,438,65,441,133,439,200); p(450,45,452,105,453,198);
      p(252,0,280,15,308,12,333,25,355,17,374,33,405,24,428,48,454,35); p(62,117,161,114,224,116);
      alternatives = [[231,24,244,18,259,25,262,47,250,60],[257,75,291,105,296,133,250,149],[139,199,181,175,240,173,283,188,304,213],[358,96,326,101,303,86,278,56]];
      break;
    // Girl with a Pearl Earring: alert leftward turn and the heavy drapery.
    case 5:
      e(141,130,50,62,-.35); p(125,194,132,213,177,194);
      p(226,210,167,214,125,245,86,326); p(178,188,221,215,243,273,264,327);
      p(91,98,106,69,147,52,177,64,205,104); p(143,55,162,42,198,44,218,83,244,193,260,247);
      p(95,112,127,121,170,141); p(114,103,102,127,98,151,105,175); e(172,177,5,7);
      stage = 1;
      e(136,141,48,56,-.34); e(153,108,61,49,.28); e(183,69,35,29,.15);
      e(170,267,55,78,.57); e(169,178,6,8); e(122,123,15,6,.16); e(98,114,10,5,.1);
      p(85,117,94,100,107,96,125,102,146,113,164,136,186,152);
      p(94,118,89,136,86,148,91,173,103,189,120,196,141,190,167,174,182,154);
      p(125,190,129,208,127,228,147,211,183,196,211,192);
      p(218,195,187,194,155,206,126,229,110,270,86,330);
      p(117,249,150,226,184,223,214,213,243,263,245,330);
      p(188,49,211,65,221,105,233,167,253,244,233,253,221,216,213,145,207,92);
      p(95,119,93,135,91,149,102,151); p(97,159,107,164,116,168,104,173,98,169);
      stage = 2;
      p(92,113,96,100,104,96,116,97,135,104,151,119,169,138,188,153,185,163,177,174);
      p(93,116,89,130,87,145,88,157,93,177,101,188,116,195,127,196,142,191,155,183);
      p(92,111,98,109,105,112,108,115); p(92,115,99,113,106,116,101,120,96,120);
      p(114,117,122,116,133,120,139,125); p(116,121,122,121,129,123,134,126,128,130,121,129,117,125);
      e(99,117,2.1,2.8); e(124,125,2.6,3); p(125,123,126,125,125,127);
      p(111,116,109,128,106,137,104,146,106,150,102,152,96,149,94,146);
      p(94,158,100,159,104,163,110,163,117,168,110,169,103,165,96,163,94,158);
      p(98,167,103,173,110,175,115,172); p(131,140,131,150,120,161,118,171);
      p(157,175,161,165,169,157,177,156,175,165,169,168); p(172,173,170,176,171,180);
      p(170,176,167,180,168,184,173,185,178,182,179,178,176,176,173,175);
      p(126,196,131,209,125,228,142,213,163,202,187,192,212,190);
      p(89,330,100,303,112,269,125,237,147,216,174,206,216,195);
      p(108,329,114,306,128,275,150,249,165,240); p(152,329,162,304,177,293,187,272,187,244);
      p(209,218,199,241,211,264,224,287,233,327); p(237,254,245,282,241,328);
      p(91,99,93,85,103,71,120,62,140,56,162,57,182,66,198,83,204,100,206,122,202,138,188,153);
      p(95,96,117,91,137,99,160,112,178,131,199,139); p(121,64,143,66,168,77,191,100,205,119);
      p(140,58,150,47,164,40,183,40,202,47,215,60,225,88,231,118,238,143,246,180,257,216,265,246,255,252,243,248,241,264,225,264,217,225,215,179,207,114,205,85,194,68,175,58,154,55);
      p(204,63,214,82,220,111,227,148,234,187,245,227,247,247);
      p(217,103,222,142,226,184,232,218,234,261);
      alternatives = [[94,101,114,87,143,96,182,124,199,153],[168,162,181,174,172,191,162,180,168,162],[109,112,119,101,133,108,141,117],[219,80,231,119,245,172,271,226]];
      break;
    // Abaporu. Establish the tiny head and the weight of the foot first.
    // Landmarks use the dimensions of the MALBA reference.
    case 6: {
      p(530,183,421,341,205,802,136,1207,203,1558);
      p(173,1518,416,890,592,557,952,1301,1435,1534);
      p(434,378,265,1080,397,1540,665,1740);
      p(545,204,605,493,572,531);
      p(1258,1488,1225,370);p(1211,927,1029,774,1021,105);p(1260,1227,1415,1052,1390,186);
      e(530,191,51,34,-.52);e(795,190,150,168);
      p(0,1784,204,1575,620,1682,1170,1813,1600,1812);
      stage = 1;
      e(524,194,64,31,-.52);e(599,439,34,80,-.13);
      p(451,1195,471,938,493,719,559,558,638,543,739,669,822,940,967,1240);
      p(962,1240,1058,1366,1248,1434,1515,1448,1561,1512,1536,1591);
      e(790,202,173,184);e(790,196,65,66);
      p(319,509,431,386,473,433,378,963,388,1278,492,1490);
      p(58,1458,58,1125,203,645,410,319,504,190);
      p(510,698,609,586,730,756,952,1240,1180,1400,1502,1455);
      p(948,459,964,260,1015,46,1075,145,1080,663,1180,931);
      p(1180,1419,1155,758,1172,371,1232,308,1296,391,1311,1012,1325,1435);
      p(1341,1151,1432,860,1392,186,1356,119,1452,236,1488,898,1400,1182,1315,1286);
      stage = 2;
      // Sweep up the back and let the cheek lead into the chin.
      p(313,1514,283,1554,216,1584,149,1558,89,1480,52,1381,34,1233,54,1083,
        115,880,182,698,270,524,394,333,465,209,485,181,525,163,556,162);
      p(462,214,482,175,519,151,560,141,577,150,574,172,559,204);
      p(506,180,520,175,534,178,526,183,507,182);
      p(443,350,455,297,485,252,518,231,542,187,551,189,555,205,536,224,516,232);
      p(518,231,552,281,564,377,567,476,585,514);
      p(555,205,577,256,614,367,637,451,636,489,622,517);
      p(430,1345,489,1170,523,1061);
      // Knee, ankle and toe joints. The nail is a second, shorter curve.
      p(462,599,505,548,551,522,598,515,643,528,692,563,725,618,772,751,860,985,
        940,1196,990,1286,1063,1354,1168,1409,1275,1434,1364,1446,1462,1445,1531,1441);
      p(513,733,485,806,487,894,526,1062,578,1185,650,1337,682,1452,686,1545,700,1589);
      p(1531,1441,1559,1452,1574,1499,1573,1565,1557,1606,1514,1629,1442,1613,1323,1583);
      p(1556,1563,1491,1570,1440,1550,1425,1511,1438,1477,1491,1460,1540,1463,1558,1509,1556,1563);
      p(1513,1629,1551,1660,1574,1708,1568,1756,1524,1790,1488,1787,1444,1742,1388,1689,1321,1658);
      p(1471,1764,1459,1803,1425,1819,1374,1782,1304,1742);
      p(1418,1818,1401,1856,1361,1851,1301,1815,1244,1783);
      p(1327,1835,1310,1856,1261,1863,1134,1825,940,1785,819,1742,741,1672);
      // The long outside arm comes forward over the body.
      p(307,1521,222,1344,174,1141,182,964,232,762,320,503,386,390,431,350,469,354,
        488,398,491,461,467,581,407,799,373,1014,377,1152,426,1341,485,1471,535,1514,612,1535);
      p(307,1518,346,1631,388,1718,457,1790,545,1843,591,1850,600,1824,559,1780,489,1713);
      p(601,1822,642,1859,667,1855,674,1833,644,1762,593,1697,532,1646);
      p(672,1828,710,1853,739,1840,726,1785,687,1694,637,1633,592,1602);
      p(615,1535,687,1577,728,1636,744,1703,741,1784,729,1800);
      // Separate the three columns of the cactus and the blue slots.
      p(1149,978,1074,946,1009,870,972,737,949,548,950,342,974,126,995,50,1029,31,1067,42,
        1080,131,1078,471,1099,678,1127,783,1148,811);
      p(1187,1416,1160,1250,1145,904,1151,529,1160,403,1184,325,1231,304,1274,313,
        1301,350,1307,550,1316,1082,1323,1442);
      p(1315,1078,1346,1022,1361,932,1356,666,1327,233,1340,143,1366,114,1417,118,
        1445,145,1466,298,1489,573,1491,840,1462,1086,1427,1194,1376,1266,1320,1289);
      e(789,201,174,184);e(790,193,62,68);
      for(let j=0;j<8;j++){
        const x=Math.cos(j*Math.PI/4),y=Math.sin(j*Math.PI/4);
        p(790+x*62,194+y*68,790+x*122,194+y*124,790+x*158,194+y*166);
      }
      p(0,1792,58,1684,120,1615,199,1584,325,1592);
      p(743,1681,817,1732,958,1774,1111,1816,1251,1858);
      alternatives=[
       [1122,1372,1251,1392,1427,1397,1498,1422,1511,1518,1463,1577,1279,1548],
       [445,224,436,147,483,101,539,109,552,167,513,192,475,213],
       [1311,900,1401,824,1416,546,1408,372,1449,305,1510,330,1538,577,1504,926,1324,1160],
       [693,272,723,184,799,149,884,175,924,265,890,360,802,392,727,359,693,272]
      ];
      break;
    }
    // The Kiss: one continuous silhouette, distinct faces and interlaced hands.
    case 7:
      e(178,27,23,21,.33); e(193,54,17,15,-.34);
      p(160,36,135,71,111,123,121,220,135,260);
      p(181,69,170,113,185,155,194,216,234,223,253,231);
      p(201,58,185,74,156,50,160,37); p(167,83,160,47,168,30);
      p(0,250,68,239,113,223,193,225,258,238,269,329);
      stage = 1;
      e(171,25,26,22,.45); e(192,53,19,18,-.39); e(134,112,41,86,-.08); e(188,120,33,68,-.2); e(204,210,42,24,.1);
      p(93,224,86,169,87,113,89,76,90,49,94,32,106,19,134,10,153,6);
      p(190,9,204,19,215,32,219,45,218,62,214,79,212,97,228,139,234,177,240,216,246,222);
      p(190,68,174,71,158,63,153,50,157,41,166,28);
      p(185,46,175,47,161,45,151,39,138,31,130,30,132,35,145,46,154,55,165,69);
      p(211,54,209,65,199,74,189,77,175,71); p(157,61,148,77,158,99,169,110,169,164,161,263,148,267,109,264,92,235);
      p(223,219,242,218,256,216,263,225,264,237,255,250,243,252,237,247,244,239,236,232,224,232);
      p(0,250,61,239,91,227,122,230,166,233,209,230,264,245,269,329);
      stage = 2;
      p(85,227,85,173,86,131,88,87,90,51,94,32,103,20,128,11,156,4);
      p(150,28,152,18,157,9,170,4,180,4,192,13,197,22,196,33,189,39,180,42,170,39,161,36,150,28);
      p(192,5,205,15,215,29,220,44,220,58,215,74,215,99,227,130,236,184,241,216,242,229);
      p(200,36,200,44,197,47,201,52,200,55,204,58,200,66,192,70,183,68,174,63,169,57,166,49);
      p(183,49,188,49,193,46); p(190,53,195,55,194,57); p(194,61,199,60);
      p(163,45,151,39,137,33,129,30,124,30,125,35,134,39,146,48,155,53,161,62,168,69,176,71,184,69);
      p(155,61,153,56,155,48,160,39,164,30,163,26,159,28,154,36,148,43,148,48);
      p(148,46,145,43,143,39,144,35); p(145,51,139,45,137,39); p(136,47,131,41,127,37);
      p(175,71,169,81,166,96,158,102,156,119,161,142,168,159,166,197,163,219,163,261,149,265,127,264,111,257,98,246,94,226);
      p(187,73,199,75,210,69,215,61); p(164,216,181,224,205,226,225,225,240,219,251,218,259,218,263,225,262,236,258,245,253,250,248,252,243,251,244,245,250,239,251,231,245,233,234,233,222,238,213,237);
      p(242,245,238,248,235,247,237,242,244,235); p(0,250,28,244,59,239,89,228,100,239,114,254,140,268,165,264,191,254,227,244,263,238,270,329);
      for (const [x,y,w,h] of [[101,57,5,13],[115,45,14,27],[135,44,9,22],[103,102,13,13],[118,105,5,19],[131,116,8,19],[148,81,5,18],[97,140,11,21],[113,145,7,14],[130,142,7,25],[142,175,7,17],[122,182,10,23],[105,188,8,14],[98,217,7,18],[132,234,9,23],[151,234,8,29],[154,137,6,16]]) p(x,y,x+w,y+1,x+w+1,y+h,x+1,y+h,x,y);
      for (const [x,y,rx,ry] of [[171,91,9,6],[184,118,13,10],[181,119,3,2],[173,121,4,3],[192,115,4,3],[165,150,7,5],[186,170,10,8],[195,147,7,5],[185,233,12,8],[194,230,4,3],[179,236,5,3],[212,202,5,3],[207,187,7,4],[221,154,3,2]]) e(x,y,rx,ry);
      alternatives = [[168,40,174,31,192,31,208,42,204,62,182,65,168,53],[146,82,129,113,133,168,143,251],[156,54,143,47,121,47,111,35],[224,227,244,213,267,209,271,233,254,249]];
      break;
    // The Creation of Adam: opposing axis lines converge at the fingers.
    case 8:
      e(48,81,11,15,.55); p(44,93,37,123,59,155,83,176);
      p(44,103,78,104,117,95,151,87,171,96); p(25,105,11,126,9,143,23,152);
      p(64,157,96,140,119,114,131,126,115,161,104,174); p(73,172,120,182,158,192,190,201);
      e(274,51,15,11,.4); p(269,61,287,86,325,104,357,119,408,122,448,132);
      p(273,65,246,78,219,89,184,98); p(293,59,322,50,350,49,368,64);
      p(0,54,48,55,110,102,148,118,173,153,211,177,245,209);
      p(232,122,224,95,234,60,262,32,302,13,349,5,407,5,436,23,459,29);
      p(229,129,256,135,280,150,315,171,363,174,408,153,459,155);
      stage = 1;
      e(49,80,11,15,.55); e(42,125,27,34,-.3); e(58,154,23,14,.4);
      e(105,144,31,12,-.78); e(123,144,22,9,-.93); e(111,178,44,11,.27);
      e(276,51,15,14,.6); e(296,77,31,23,.38); e(336,101,27,18,.43); e(382,120,32,14,.18);
      for (const [x,y,r] of [[313,31,11],[350,37,12],[372,50,8],[397,67,11],[411,88,13],[281,120,12],[263,136,9]]) e(x,y,r,r*.85);
      p(60,99,82,96,107,96,137,86,156,85,171,96); p(185,97,201,89,226,90,258,73,268,63);
      p(258,42,269,25,286,17,308,10,344,4,390,5,423,13,436,28,458,24);
      p(251,42,235,59,222,84,221,109,228,133,240,142,258,137,272,117);
      p(293,70,321,51,340,45,351,57,370,79,408,88,458,78);
      p(315,123,335,143,369,153,396,168,431,180); p(293,144,317,158,336,164,367,168,395,184,414,199);
      p(0,54,49,55,90,97,124,111,154,126,176,151,210,177,246,208);
      stage = 2;
      p(42,93,43,88,38,83,39,76,44,67,52,65,60,68,63,75,60,81,60,85,56,85,56,91,50,94,47,100);
      p(51,75,56,77,60,76); p(49,88,55,87); p(43,71,46,77,44,81,47,86,44,91);
      p(43,92,32,94,21,98,15,105,12,121,7,132,4,140,5,146,12,152,19,153,24,150,19,143,10,138);
      p(24,109,24,122,21,130,27,145,38,156,53,164,61,172); p(24,119,32,125,46,125,52,118); p(58,143,53,144,54,148,57,148);
      p(50,99,58,101,68,99,79,96,94,95,110,95,127,88,144,85,155,86,165,90,169,94,171,100,167,98,164,93,161,91,162,99,158,97,154,93,146,94,140,99,134,101,120,104,105,106,88,110,68,112,62,120,65,134,72,145);
      p(61,163,72,158,81,153,87,139,101,124,112,115,122,111,129,114,133,122,134,135,126,153,117,165,113,173);
      p(80,161,96,157,103,145,109,134,112,123,119,119); p(113,137,111,149,110,158,105,167);
      p(54,166,64,176,76,184,95,187,112,186,129,192,148,196,164,197,178,203,189,205,195,201,193,197,188,195,184,197,174,193,157,192,143,187,129,180,113,175,97,174,87,170,78,164);
      p(264,45,264,40,269,36,277,36,285,41,288,47,282,51,287,60,281,71,270,71,269,65,264,61,261,58,263,54,259,52,264,45);
      p(263,49,268,47,271,48); p(260,54,265,53,270,56); p(265,37,268,30,284,30,300,35,308,39,289,42);
      p(278,64,273,69,266,70,255,72,243,78,230,83,214,87,201,90,195,91,189,94,185,96,182,101,184,104,190,98,188,103,191,107,194,102,195,98,202,96,216,96,231,96,246,94,256,91,263,85);
      p(286,62,296,58,314,53,328,53,337,74,350,83,362,90,373,103,380,111);
      p(265,73,272,88,280,97,293,101,305,105,317,116,334,127,351,133,366,132);
      p(291,94,313,96,337,102,354,108,372,108); p(310,112,325,109,347,112,365,118);
      p(349,123,365,115,384,113,405,116,424,120,440,121,454,129,449,138,435,137,421,132,400,130,384,129,364,133,351,129);
      p(273,117,284,127,295,139,308,147,327,154,351,157,375,166,395,166,419,175,431,180,432,174,419,163,410,154,417,144,429,139);
      for (const [x,y,r] of [[314,28,8],[352,36,9],[369,47,6],[394,63,8],[407,83,9],[280,122,8],[261,136,8]]) {
        p(x-r,y+2,x-r,y-3,x-r/2,y-r,x+r/3,y-r,x+r,y-3,x+r-1,y+2,x+r/2,y+6,x-2,y+8,x-r,y+2);
        p(x-r/2,y,x,y-1,x+2,y+2);
      }
      p(220,100,222,83,231,65,244,49,267,28,292,16,314,8,346,4,386,4,411,8,431,17,438,28,452,20,459,20);
      p(220,102,224,122,230,137,238,142,248,137,257,123,266,107,267,99); p(251,141,266,153,277,158,296,161,319,172,330,182);
      p(296,143,313,151,335,158,355,160,377,161,394,176,410,190,435,201);
      p(0,53,31,53,49,57,65,70,74,82,81,91,94,98);
      p(129,114,149,125,171,146,186,160,206,165,227,185,247,209); p(0,203,18,195,24,187,39,185,45,195,52,209);
      alternatives = [[62,109,91,115,129,112,159,99,181,103],[207,105,211,80,240,44,283,16,327,11],[355,116,387,103,416,106,450,119],[57,172,89,193,126,194,164,208]];
      break;
    // American Gothic: blunted ovals above the sharper gable and pitchfork.
    case 9:
      e(65,108,29,41,.15); p(69,145,65,175); p(6,213,45,185,68,176,103,186,129,217);
      e(189,83,31,49); p(190,129,188,151); p(91,170,139,142,189,140,246,146,272,174);
      p(121,14,75,57,49,90,164,91,121,14); p(104,88,105,53,119,35,132,52,132,87,104,88);
      p(118,142,118,218,123,245,146,253,169,247,175,223,175,155); p(148,144,148,325);
      p(102,276,118,297,148,307,164,308); p(0,115,38,115); p(221,120,272,120);
      stage = 1;
      e(65,113,28,46,.12); e(189,84,33,52); e(178,80,13,9); e(201,80,13,9); e(150,312,19,15,-.08);
      e(66,243,50,67,.05); e(192,224,28,85); e(125,239,27,44,.24);
      p(3,211,26,187,46,174,52,158,69,172,89,168,104,185);
      p(94,171,124,152,162,140,169,127,188,137,214,130,221,141,248,149,272,166);
      p(72,60,119,13,157,49); p(102,87,102,56,109,42,119,33,129,43,136,54,136,88,102,87);
      p(95,100,157,100); p(94,118,145,118); p(99,121,99,171); p(0,113,36,114);
      p(117,150,116,213,121,244,132,251,146,253,160,251,175,242,176,222,175,159); p(145,147,147,308);
      p(93,236,84,267,98,293,127,316); p(162,312,152,325,135,326,124,321,125,309,136,297,150,299);
      stage = 2;
      p(54,79,46,91,43,105,45,127,49,140,56,153,63,160,74,159,83,151,90,133,94,117,94,104,90,92,79,83,71,77,64,75,54,79);
      p(42,127,37,122,33,110,34,92,40,79,50,71,59,66,70,66,82,71,90,82,94,100);
      p(37,108,40,99,44,93,50,89,59,82,64,76); p(68,76,78,83,87,95,92,104); p(43,125,45,139,44,156,39,169);
      p(49,108,56,104,62,103,67,105); p(50,111,55,109,60,109,65,111,59,113,54,113);
      p(75,104,80,103,85,104,90,108); p(75,110,81,108,87,109,84,112,79,113);
      p(72,108,71,121,68,128,73,131,78,129); p(60,138,67,135,74,136,81,138,74,140,66,141,61,139);
      p(53,153,50,164,44,170,52,183,64,190,72,179,83,188,97,175,89,166,84,155);
      p(43,170,28,182,12,191,0,205); p(94,175,107,184); p(0,206,14,217,20,260,17,329);
      p(10,195,31,204,49,209,69,209,88,205,110,195); e(72,189,5,7);
      p(159,77,159,60,164,47,173,36,184,31,195,31,206,34,215,43,221,56,223,73,218,88,213,111,209,127,200,136,187,137,177,131,172,122,165,105,161,90,156,84,154,75,156,71,159,77);
      p(223,74,227,70,228,74,226,82,223,90,216,94);
      p(162,80,166,73,174,71,181,75,185,81,182,89,176,91,169,89,163,85,162,80);
      p(195,81,196,75,201,70,208,69,215,73,217,79,213,87,206,89,199,87,195,81); p(184,79,188,77,194,79);
      p(167,79,173,77,180,79,176,83,172,82); p(198,78,204,76,210,78,206,81,202,81);
      p(188,83,185,96,181,103,186,106,193,105,197,102); p(177,115,183,112,189,113,194,111,202,114,196,116,189,116,184,117,177,115);
      p(177,124,188,126,198,123); p(225,89,221,103,214,109);
      p(173,124,172,132,170,145,177,145,181,153,190,147,197,150,212,137,212,121);
      p(168,134,155,139,127,147,108,157,101,178,97,207,91,232,85,263,88,283,104,306,123,315);
      p(218,134,231,140,248,144,272,162); p(212,145,213,192,215,231,210,264,211,328); p(176,191,199,193,211,190);
      p(178,214,199,215,209,211,206,252,201,264,180,264,177,254,178,214); p(173,275,211,276); p(170,292,209,294);
      p(115,145,115,191,116,217,119,236,125,247,136,251,147,253,158,252,168,248,173,241,176,226,176,195,175,151);
      p(145,147,146,180,146,221,147,250,149,295); p(148,253,150,277,152,297);
      p(122,329,123,319,125,309,133,301,139,295,148,296,153,300,163,298,169,301,168,307,159,309,163,314,161,320,155,327,148,329);
      p(129,308,138,307,150,307,158,310); p(126,315,136,314,148,316,159,318); p(124,321,136,321,151,325);
      p(69,61,118,13,122,14,158,49); p(76,65,119,20,156,55);
      p(103,88,103,55,108,43,117,34,120,32,129,42,135,54,135,88,103,88);
      p(108,84,108,55,113,44,120,37,127,47,131,55,131,84,108,84); p(119,38,119,84); p(107,64,130,64);
      p(94,98,156,99); p(96,116,152,118); p(101,118,101,171); p(112,119,111,167); p(138,119,138,147);
      p(0,111,33,112); p(0,119,35,120); p(6,124,6,172,31,172,29,124,6,124); p(19,125,19,172); p(6,148,31,148);
      p(233,132,244,93,272,93); p(251,94,262,129,272,129); p(243,111,242,142);
      alternatives = [[152,75,165,65,182,77,176,92,161,91,152,75],[106,146,104,212,108,254,132,267,157,257,165,233,166,145],[60,72,83,76,102,99,99,128,91,150],[67,61,117,5,158,37]];
      break;
  }

  // A new constraint usually provokes a second measurement. In the
  // original landmark units, pair a hypothesis with its consequence.
  const related = [
    // Crest and spray, Fuji and negative sky, keel and gunwale, swell and foam.
    [[181,27,209,28,227,46,248,68,263,103],[244,225,259,183,289,148,322,196,340,212],[191,252,229,280,287,289,334,279],[42,175,65,147,87,151,114,172]],
    // Skull and raised hand, rails, shoulder and elbow, the band below the sky.
    [[152,204,166,187,165,164,171,174,174,207],[29,159,75,173,139,198,225,267],[115,207,97,229,78,218,69,202],[4,81,65,84,114,98,187,88,244,82]],
    // Hair parting, bent elbow, shell striation, folds in the lifted cloak.
    [[236,22,252,23,267,44,281,49],[268,87,278,109,287,129,269,140],[143,208,170,224,214,244],[358,109,335,112,304,97,281,71]],
    // Turban and brow, earlobe and nape, eyelid and brow, tail and knot.
    [[106,79,143,77,187,111,203,151],[158,170,167,149,176,148,182,157,179,169],[115,112,124,107,133,111,138,115],[207,67,226,127,236,180,253,231]],
    // Shorter foot and nail, lower chin and wrist, cactus arm, displaced sun.
    [[1485,1516,1398,1517,1381,1459,1421,1424,1478,1436],[515,190,555,265,575,410,577,515],[1328,876,1365,814,1387,572,1382,375],[765,271,774,234,805,227,842,266,807,305,780,297,765,271]],
    // Cheek and fingers, robe and trim, separate the arms, tuck the ankles.
    [[168,45,161,48,160,55,168,63,177,66],[140,91,123,118,128,179,138,237],[144,53,132,54,115,44,111,34],[232,232,253,220,264,224,255,240]],
    // Wrist and finger, edge of the mantle and fold, elbow and cuff, bent knee.
    [[140,97,154,91,165,94,180,102],[216,102,228,73,257,44,287,28],[365,110,403,100,420,104,451,116],[63,167,97,178,119,187,157,196]],
    // Eyeglass bridge, fork shaft, hairline, the window under the gable.
    [[179,76,184,75,193,76,200,72],[134,152,134,234,139,267,145,302],[60,72,55,83,48,88,42,111],[100,83,100,51,117,27,134,50,135,85]]
  ];
  const chosen=alternatives[variant],answer=related[i-2][variant];
  const shift=(random()-.5)*.011;
  for(const points of [chosen,answer]){
   const moved=points.map((value,index)=>value+shift*(index%2?height:width));
   line(1,normalized(moved),true);
  }
}
 function makeFrame(art,i,pad,seed){
  const {w,h}=art,W=w+2*pad,H=h+2*pad,g=canvas(W,H);
  const rnd=seeded(seed),marks=[];
  const palettes=[
   ['#213848','#426778','#6c8e89','#c3ae61','#efe0a5'], // céu e ouro velho
   ['#30231e','#645140','#718064','#ae915a','#e2c991'], // sombra e folhas
   ['#223847','#3d6480','#7ba5ad','#bb8d72','#e7d6ac'], // índigo e coral
   ['#43302d','#75493a','#a46f4b','#8a9baa','#dbc8a8'], // terra e ardósia
   ['#3d402f','#656d49','#a88949','#b66e58','#ebcd8d'], // sálvia e ocre
   ['#2c2622','#585448','#658093','#a66756','#e4cb9e'], // verniz e azul
   ['#133e3a','#226c50','#709bb5','#c97f46','#edd45a'], // cacto, céu e sol
   ['#392b3c','#64465b','#927642','#bda058','#f2d38c'], // púrpura e folha de ouro
   ['#4b3c32','#81664d','#a99a79','#778980','#e4cca1'], // afresco e cobre
   ['#303632','#426354','#6a8875','#a87b49','#e5c691']  // pátina e bronze
  ];
  const [shade,body,pigment,metal,light]=palettes[i%palettes.length];
  const graphite='#e3d3b0';
  const sides=[
   [pad,0,0,pad,pad,0,w/pad],
   [0,pad,-pad,0,W,pad,h/pad],
   [-pad,0,0,-pad,W-pad,H,w/pad],
   [0,-pad,pad,0,0,H-pad,h/pad]
  ];
  g.beginPath();g.rect(0,0,W,H);g.rect(pad,pad,w,h);g.clip('evenodd');
  g.lineCap='round';g.lineJoin='round';
  const later=(t,side,band,paint)=>marks.push({t:clamp(t),side,band,paint});
  const pick=tones=>tones[Math.floor(rnd()*tones.length)];
  function line(ink,opacity,width){
   g.strokeStyle=ink;g.globalAlpha=opacity;g.lineWidth=width;g.stroke();
  }
  function spot(x,y,rx,ry,angle,ink,opacity){
   g.fillStyle=ink;g.globalAlpha=opacity;
   g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
  }
  // A blunt brush lays a ragged ribbon with the illuminated bristles above it.
  function stroke(x,y,len,depth,bend,ink,alpha,pressure,ridges){
   const d=depth*pressure;
   g.fillStyle=ink;g.globalAlpha=alpha;
   g.beginPath();g.moveTo(x,y);
   g.bezierCurveTo(x+.19*len,y-d*.73,x+.55*len,y+bend-d,x+len,y+bend-d*.33);
   g.quadraticCurveTo(x+len*.97,y+bend+d*.26,x+len*.91,y+bend+d*.52);
   g.bezierCurveTo(x+.52*len,y+bend+d*.71,x+.21*len,y+d*.55,x,y);
   g.fill();
   if(!ridges)return;
   for(let k=0;k<3;k++){
    const offset=(k-1)*d*.28;
    g.beginPath();g.moveTo(x+.14*len,y+offset);
    g.quadraticCurveTo(x+.47*len,y+.67*bend+offset,x+(.78+.055*k)*len,y+bend+offset*.64);
    line(k===2?light:shade,alpha*(k===2?.25:.35),.008+k*.002);
   }
  }
  function rail(x,y,len,bend,ink,alpha,width){
   g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+.47*len,y+bend,x+len,y+bend*.22);
   line(ink,alpha,width);
  }
  function curl(x,y,r,dir,angle,ink,alpha,width,from=0,to=24){
   g.beginPath();
   for(let k=from;k<=to;k++){
    const t=k/24,a=angle+dir*7.4*t,d=r*(1-.92*t);
    g.lineTo(x+cos(a)*d,y+sin(a)*d);
   }
   line(ink,alpha,width);
  }
  function leaf(x,y,length,angle,ink,alpha){
   g.save();g.translate(x,y);g.rotate(angle);
   g.fillStyle=ink;g.globalAlpha=alpha;
   g.beginPath();g.moveTo(0,0);
   g.quadraticCurveTo(.42*length,-.34*length,length,0);
   g.quadraticCurveTo(.46*length,.32*length,0,0);g.fill();
   g.beginPath();g.moveTo(.11*length,0);g.quadraticCurveTo(.48*length,-.08*length,.85*length,0);
   line(light,alpha*.48,.008);g.restore();
  }
  // A motif can be drawn all at once at a joint or built out of a
  // sequence of individual strokes along the long sides of the frame.
  function ornament(x,y,r,dir,kind,alpha,part=-1){
   const all=part<0;
   const step=k=>all||part===k;
   if(kind===5){
    // A dark reflected crescent, a warm pearl and its small cool window light.
    if(step(0))spot(x,y,r*.78,r*.89,0,shade,alpha);
    if(step(1))spot(x,y,r*.66,r*.77,0,metal,alpha*.86);
    if(step(2))spot(x-r*.11,y-r*.12,r*.54,r*.6,0,light,alpha*.94);
    if(step(3))spot(x-r*.28,y-r*.32,r*.19,r*.17,0,'#fffcef',alpha);
    if(step(4))spot(x+r*.1,y+r*.54,r*.29,r*.072,-.12,pigment,alpha);
   }else if(kind===0){
    const start=dir<0?.1:3.2;
    if(all||part<3)curl(x,y,r,dir,start,light,alpha,.033,all?0:part*8,all?24:part*8+8);
    if(all||part>=3)curl(x-r*.09,y-r*.04,r*.68,dir,start-.18,metal,alpha,.046,
     all?0:(part-3)*8,all?24:(part-2)*8);
   }else if(kind===1||kind===6){
    if(step(0))rail(x-r,y,r*2,dir*r*.23,metal,alpha,.014);
    for(let k=0;k<5;k++){
     if(!step(k+1))continue;
     const a=dir*(k%2?-.72:.92);
     leaf(x+r*(k*.36-.94),y,r*.54,a,k%2?pigment:metal,alpha*.88);
    }
   }else if(kind===2||kind===8){
    for(let k=0;k<3;k++){
     if(!step(k*2))continue;
     g.beginPath();g.moveTo(x-r,y+r*.25*k);
     g.bezierCurveTo(x-r*.26,y-r*(.86-.22*k)*dir,x+r*.32,y-r*(.52-.32*k)*dir,x+r,y+r*.21*k);
     line(k===0?light:pigment,alpha*(k===0?.73:1),.012+.007*k);
    }
   }else if(kind===3||kind===7||kind===9){
    for(let k=-2;k<=2;k++){
     if(!step(k+2))continue;
     const j=k*r*.39,s=r*(.53-.12*abs(k));
     g.beginPath();g.moveTo(x+j-s,y);g.lineTo(x+j,y-s*.86);g.lineTo(x+j+s,y);
     g.lineTo(x+j,y+s*.86);g.closePath();
     line(k%2?pigment:metal,alpha,.014);
     if(kind===7)spot(x+j,y,.014,.012,0,light,alpha);
    }
   }else{
    for(let k=0;k<6;k++)if(step(k))leaf(x,y,r*.79,k*Math.PI/3, k%2?pigment:metal,alpha);
    if(step(5))spot(x,y,r*.12,r*.11,0,light,alpha);
   }
  }
  sides.forEach((side,s)=>{
   const len=side[6],reverse=s%2;
   const across=u=>reverse?1-u:u;
   const n=Math.ceil(len/1.18);
   // Lay out the pencil guides on all four sides while the early washes dry.
   for(let j=0;j<n;j++){
    const x=j*len/n,l=len/n,at=across(j/(n-1)),delay=rnd()*.045+s*.012;
    const wobble=(rnd()-.5)*.067;
    for(const [y,width] of [[.17,.012],[.77,.009]]){
     later(.002+at*.085+delay*.38,s,2,()=>{
      rail(x,y,l*(1.03+.02*sin(j*7.3)),wobble,graphite,.58,width*1.65);
      if(j%3===0)rail(x+.19,y+.047,l*.47,-wobble,graphite,.22,.007);
     });
    }
   }
   // A continuous bole under the gilding. Long grains connect the corner motifs.
   for(let j=0;j<n*3;j++){
    const x=j*len/(n*3),l=len/(n*3),at=across(j/(n*3-1));
    later(.035+.17*at+s*.012,s,1,()=>{
     rail(x,.492,l*1.02,.009,shade,.86,.61);
     rail(x,.314,l*1.04,.003,body,.48,.16);
     rail(x,.215,l*1.02,.006,metal,.75,.023);
     rail(x,.741,l*1.02,.008,light,.53,.016);
    });
   }
   // Dark size, tinted paint and dry brush each follow a different pass.
   for(let j=0;j<Math.ceil(len*6);j++){
    const x=j/6,y=.37+rnd()*.18,at=across(clamp(x/len));
    const l=.50+.53*rnd(),bend=(rnd()-.52)*.145;
    const color=pick([body,body,shade,pigment]);
    const delay=rnd()*.12;
    later(.055+.46*at+delay,s,0,p=>stroke(x-.07,y,l,.25,bend,shade,.37,p,false));
    later(.148+.49*at+delay,s,2,p=>stroke(x-.038,y-.02,l,.206,bend,color,.55,p,true));
    if(j%2===0){
     const tint=pick([body,pigment,pigment,metal]);
     later(.235+.55*at+delay,s,3,p=>stroke(x-.08,y-.1,l*.81,.08,-bend,tint,.59,p,true));
    }
   }
   // Fillets run along both edges of the painted band, with occasional gaps.
   for(let j=0;j<n*2;j++){
    const x=j*len/(n*2),l=len/(n*2),at=across(j/(n*2-1));
    const bend=(rnd()-.5)*.044,glint=rnd(),y=.21+.018*sin(j*4);
    later(.28+.55*at+rnd()*.09,s,4,(p,a)=>{
     rail(x,y,l*.99,bend,metal,.8,.024*p);
     rail(x,.78,l*.98,-bend,shade,.9,.040*p);
     rail(x,.803,l*.97,-bend,metal,.65,.017*p);
     if(glint>.28)rail(x+l*.08,y-.018,l*(.25+.56*glint),bend,light,.25+.43*a,.009);
    });
   }
   const count=Math.max(4,Math.floor(len/1.88));
   for(let j=0;j<count;j++){
    const x=(j+.5)*len/count+(rnd()-.5)*.29;
    const at=across(x/len),y=.445+.048*sin(j*1.94+s);
    const r=.27+rnd()*.10+(j%3===0?.095:0),dir=j%2?1:-1;
    const begin=.26+.63*at+rnd()*.061,voice=(j+2*s)%6;
    let radius;
    // The first stroke fixes the scale so a crescendo cannot tear the
    // contour apart. Each subsequent note only changes the pigment load.
    for(let step=0;step<6;step++){
     later(begin+.0021*step,s,voice,(p,a)=>{
      radius??=r*p;
      ornament(x,y,radius,dir,i,.73+.27*a,step);
     });
    }
    // Short metal strokes pick up accents in the spaces between motifs.
    // They stay on the support and leave room around the central medallion.
    if(abs(x-len*.5)>1.46){
     for(let k=0;k<3;k++)later(begin+.016+k*.003,s,4+k%2,(p,a)=>{
      const u=x+dir*(r+.07+k*.105),v=y+(.16-.043*k)*dir;
      const d=(.018+.029*a)*(1-k*.17);
      spot(u,v,d*1.5,d*.68,-.45,k?metal:light,.32+.6*a);
     });
    }
    const flecks=[];
    for(let k=0;k<6;k++){
     const u=x+(rnd()-.5)*1.2,v=.16+rnd()*.68;
     flecks.push([u,v,.008+rnd()*.019,.004+rnd()*.01,pick([light,metal,shade])]);
    }
    later(.45+.48*at+rnd()*.05,s,5,(p,a)=>{
     for(const [u,v,rx,ry,ink] of flecks)spot(u,v,rx,ry,.28*sin(u),ink,.29+.31*a);
    });
   }
   later(.79+.045*s,s,5,(p,a)=>{
    const x=len*.5;
    g.beginPath();g.ellipse(x,.49,.79,.335,0,0,2*Math.PI);
    g.fillStyle=shade;g.globalAlpha=.89;g.fill();line(metal,.89,.036);
    ornament(x,.49,.39*p,1,i,1);
    for(const d of [-1,1]){
     leaf(x+.8*d,.51,.52,d<0?Math.PI+.24:-.24,light,.89);
     leaf(x+.86*d,.53,.45,d<0?Math.PI-.25:.25,metal,.87);
    }
   });
   // The hand turns around each miter. Each cuff has its own mixing and relief.
   const cornerBend=(rnd()-.5)*.09;
   for(const [step,y,ink,width] of [
    [.035,.2,graphite,.011],[.19,.49,shade,.32],[.32,.47,body,.27],
    [.48,.45,pigment,.15],[.58,.19,metal,.025],[.70,.78,metal,.027],[.84,.167,light,.01]
   ]){
    later(step+s*.023,s,3,p=>{
     g.beginPath();g.moveTo(.08,y);g.quadraticCurveTo(y-1,y+cornerBend,y-1,1.08);
     line(ink,step<.1?.38:.83,width*p);
    });
   }
   later(.57+s*.067,s,4,(p,a)=>{
    const x=-.43,y=.52;
    g.save();g.translate(x,y);g.rotate(-Math.PI/4);
    ornament(0,0,.44*p,1,i,.92+.08*a);
    leaf(-.15,.14,.27,.39,metal,.8);
    leaf(-.02,-.16,.23,-.30,pigment,.85);
    spot(.13,.12,.031,.021,0,light,.62+.3*a);g.restore();
   });
  });
  marks.sort((a,b)=>a.t-b.t);
  let head=0;
  return {canvas:g.canvas,advance(t,audio){
   while(head<marks.length&&marks[head].t<=t){
    const {side,band,paint}=marks[head++];
    const strength=clamp(.19*(audio.energy||0)+.43*(audio.accent||0)
     +.22*(audio.response?.[band]||0)+.36*(audio.attacks?.[band]||0));
    const transform=sides[side];
    g.setTransform(transform[0],transform[1],transform[2],transform[3],transform[4],transform[5]);
    paint(.91+.23*strength,strength);
   }
  }};
 }
 return {pencil,makeFrame,seeded,graphiteRub,direction};
})();
