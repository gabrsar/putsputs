(()=>{
 const V=window.PutsVFD,{sin,cos,PI,abs,min,max,round,floor}=Math,T=PI*2;
 const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
 const live=(f,i)=>f.bands[i];
 const meter=(i,j,n)=> (f,c)=> +(live(f,i)*n>j+(c.level>.4?.24:.58));
 const peak=(i,j,n)=>f=>+(f.peak[i]>.02&&min(n-1,floor(f.peak[i]*n))===j);
 const {frequencyLabel,dbThresholds,panelCenters,captionWidths}=V;
 const dbLabel=value=>value===-Infinity?'−∞':String(value).replace('-', '−').replace(/^[1-9]/, digit=>'+'+digit);
 const panelMeter=(bank,i,j,n)=>(f,c)=>+(f.panel[bank].bands[i]*n>j+(c.level>.4?.24:.58));
 const panelPeak=(bank,i,j,n)=>f=>+(f.panel[bank].peaks[i]>.02&&min(n-1,floor(f.panel[bank].peaks[i]*n))===j);
 const maxLevel=(f,held=false)=>max(...(held?f.holdDb:f.peakDb));
 const above=(db,mark)=>Number.isFinite(db)&&db>=mark-1e-9;
 const levelCell=(k,threshold)=>f=>+above(f.peakDb[k],threshold);
 const peakCell=(k,j,thresholds)=>f=>+(above(f.holdDb[k],thresholds[j])&&
  (j===thresholds.length-1||!above(f.holdDb[k],thresholds[j+1])));
 const isHolding=f=>f.holdDb.some((db,k)=>db>-60&&db>f.peakDb[k]+.5);
 const zones=['bass','mid','high'];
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
   },{digital:true});
  })));
 }
 function digit(f,i,compact){
  if(compact&&f.info===1)return i===3?' ':f.digits[i===0?1:i+2];
  return f.digits[i+(i>1?1:0)];
 }
 // Centre each dot between the inner strokes at its own height.
 function colon(g,midX,midY,rows,size,color,drive,slant=.08){
  for(const y of rows)g.box(midX+(midY-y)*slant-size/2,y-size/2,size,size,color,drive);
 }
 function readout(g,x,y,h,color,optional=false,compact=false){
  const visible=f=>!optional||f.info!==0;
  each(4,i=>g.character(x+(i*.72+(i>1?.22:0))*h,y,h,color,
   f=>visible(f)?digit(f,i,compact):' '));
  // At mid-height the second digit ends at .72 + .50 + .04 and the third starts at 1.66 + .04.
  colon(g,x+1.48*h,y+.5*h,[y+.32*h,y+.68*h],.085*h,color,f=>+(visible(f)&&f.digits[2]===':'));
  if(compact)g.label('FPS',x+2.61*h,y+1.20*h,h*.26,color,f=>+(f.info===1));
  else g.label('FPS',x+3.43*h,y+.55*h,h*.36,color,f=>+(f.info===1));
 }
 function calendar(g,x,y,h,color){
  // DD-MM-YYYY on dedicated seven-segment positions.
  each(10,i=>g.character(x+i*.72*h,y,h,color,f=>f.info===3?f.date[i]:' '));
 }
 function classic(g,pixels){
  const color=pixels?'gold':'mint',cols=pixels?104:32,rows=pixels?36:20;
  readout(g,78,pixels?111:73,52,color);
  const caption=(f,i)=>f.caption[i];
  if(pixels)dots(g,302,116,6.1,captionWidths['pixel-matrix'],color,caption);
  else each(captionWidths.observatory,i=>g.character(306+i*31,78,40,color,f=>caption(f,i),true));
  calendar(g,855,pixels?119:80,36,color);
  const dx=1050/cols,dy=(pixels?233:303)/rows;
  each(cols,i=>{
   if(pixels&&i%4===3)return;
   const bin=pixels?i-floor(i/4):i;
   each(rows,j=>g.box(75+(i+.12)*dx,(pixels?435:464)-(j+.82)*dy,dx*.76,dy*(pixels?.69:.55),color,(f,c)=>{
    const n=(pixels?f.matrix:f.bands)[bin]*rows;
    if(f.bars===1)return +(n>.35&&j===max(0,Math.ceil(n)-1));
    const step=f.bars===2?abs(j+.5-rows/2)*2-.5:j;
    return +(n>step+(c.level>.35?.22:.52));
   },{group:floor(i/4)}));
  });
 }
 // Glass width, height, corner radius, surround width, finish, cut corners.
 V.faces={
  observatory:[1156,474,12,34,1], 'pixel-matrix':[1150,388,35,24,3],
  stereo:[1156,310,6,42,2], deck:[1020,410,40,46,5,1],
  cathedral:[1070,680,18,30,1], reactor:[586,586,293,48,5],
  horizon:[1170,510,75,24,4,1], iso:[930,567,22,32,3],
  orbital:[1110,430,208,27,4], aquarium:[934,620,104,40,2],
  magnetic:[1140,540,135,22,5,1], tunnel:[756,620,164,36,3,1],
  terrain:[1100,548,38,24,1,1], fine:[1132,292,34,20,4],
  prototype:[1150,454,10,41,1],
  bank:[688,632,12,32,2],
  fan:[1120,354,10,24,2],
  duplex:[1148,360,24,23,4],
  silver:[1100,380,9,32,1],
  five:[984,380,6,29,5],
  receiver:[1180,256,7,48,2],
  amber:[684,428,22,40,3],
  tuner:[1040,276,10,38,1],
  surround:[1164,370,30,20,4],
  prism:[1140,490,28,34,1],
  wide:[1152,268,9,24,3],
  crimson:[990,462,40,32,5],
  azure:[1130,472,5,40,1],
  trilogy:[1190,706,10,24,3],
  scope:[1180,430,13,39,2],
  tower:[364,694,9,28,2],studio:[1140,360,9,42,1],nocturne:[1140,340,22,32,3]
 };
 // Actual faceplates, measured in plate units around the centre of the glass.
 // The resting shot can crop the chassis. Neither zoom nor key visibility
 // changes its dimensions. The last four values frame the illuminated area.
 const chassis=(w,h,x=0,y=0,shotW=0,shotH=0,cx=0,cy=0)=>({w,h,x,y,shotW,shotH,cx,cy});
 // Fixed trim codes match the four named profiles in vfd-optics.js.
 V.cabinets={
  observatory:chassis(1950,855,72,37), 'pixel-matrix':{...chassis(2220,796,-70,94,1790,840,-38,74),trim:1},
  stereo:chassis(1820,575,100,0,1540,498,86,0),
  deck:{...chassis(3020,1016,-514,106,2240,1016,-190,82),trim:4},
  cathedral:chassis(1810,1020,0,20),reactor:chassis(1060,799,-34,0),
  horizon:chassis(2060,878,32,46),iso:chassis(1640,877,-68,42),
  orbital:chassis(1740,738,0,25),aquarium:chassis(1610,940,92,30),
  magnetic:chassis(1900,898,0,20),tunnel:chassis(1430,884,-50,0),
  terrain:chassis(1880,924,42,48),fine:chassis(1860,607,0,38),
  prototype:chassis(1980,808,148,30,1590,652,91,0),
  tower:chassis(710,950,0,32,548,880),studio:chassis(1870,626,0,22),
  nocturne:chassis(1850,630,0,26),bank:chassis(1240,913,-78,44),
  fan:chassis(1850,703,0,39),
  duplex:chassis(1820,714,-52,40),silver:chassis(1870,702,0,54),
  five:chassis(1620,691,-115,27),
  receiver:{...chassis(2480,762,136,115,2130,804,86,105),trim:3},
  amber:chassis(1470,808,-76,62),tuner:chassis(2180,670,-107,83,1520,622,0,72),
  surround:chassis(1900,752,38,45),prism:{...chassis(1990,900,35,51,1920,908,18,38),trim:2},
  wide:chassis(2060,626,0,66),crimson:chassis(1800,804,78,45),
  azure:chassis(2060,832,0,90,1500,784,0,83),scope:chassis(1840,776,20,20),
  trilogy:chassis(1880,1060,0,34,1450,900)
 };
 // Product portraits. Angles in degrees, viewed from the right / below.
 // The rear depth and studio belong to the enclosure, not to its controls.
 const portrait=(yaw,pitch,roll,depth,studio)=>({yaw,pitch,roll,depth,studio});
 V.portraits={
  trilogy:portrait(-14,-10,1.7,650,0),
  'pixel-matrix':portrait(-21,-8,3.1,730,0),
  receiver:portrait(30,8,-4.5,1040,2),
  deck:portrait(-19,7,2.4,1180,0),
  prism:portrait(16,-8,-3,770,2),
  studio:portrait(-12,-5,1,560,1),nocturne:portrait(16,6,-2,560,0),
  iso:portrait(-19,-14,2,640,1),azure:portrait(12,-6,-1,690,2),
  tower:portrait(-16,-8,0,460,1),bank:portrait(16,-7,-1,510,1),
  // Front view for the oscilloscope.
  scope:portrait(0,0,0,610,0)
 };
 for(const id of V.models){
  const i=V.modelSlots.indexOf(id);
  const side=i%2?1:-1;
  V.portraits[id]??=portrait(side*(10+i%7),i%3===0?6:-7,-1.5*side,
   round(V.cabinets[id].w*.36),[0,1,0,2,0][i%5]);
 }
 // Positions in the original 1200 × 540 artwork, before the optical projection.
 // Each shot has an anchor, vertical field, pan bearing and optional tracking path.
 // A path runs from the quiet end to the loud end of a meter, or along its arc.
 const spot=(x,y,span,bearing)=>({x,y,span,bearing});
 // 0–31 spectrum, 32–33 L/R, 34–35 peak, 36–39 calibrated bars and
 // peak markers, 40–41 mechanical movement. Angles on the dial are radians.
 const track=(x,y,span,bearing,band,dx,dy)=>({...spot(x,y,span,bearing),band,dx,dy});
 const rise=(x,bottom,height,band,span,bearing)=>track(x,bottom,span,bearing,band,0,-height);
 const panelTrack=(point,id,column)=>({...point,panelBand:column,
  band:min(31,max(0,floor(32*Math.log(panelCenters[id][column]/36)/Math.log(460))))});
 const ring=(x,y,r,start,sweep,span,bearing,band)=>({...spot(x,y,span,bearing),r,start,sweep,band});
 const vu=(x,channel,r,span,bearing)=>ring(x,382,r,-2.38,1.62,span,bearing,channel);
 const fanShot=(x,y,k,r,span,bearing)=>ring(x,y,r,-2.44,1.74,span,bearing,k);
 const sweep=(x,y,r,a,b,span,bearing)=>ring(x,y,r,a,b-a,span,bearing);
 const towers=(x,k,span,angle)=>rise(x,511,491,k,span,angle);
 // The inspection point follows the actual cap, even after a layout change.
 const play=V.panels.deck.parts.find(part=>part.label==='PLAY');
 V.cameraMap={
  observatory:[rise(190,454,283,3,141,12),rise(608,453,278,16,245,172),rise(946,451,277,26,120,-68),rise(390,448,266,9,186,35),rise(804,451,283,22,105,195)],
  'pixel-matrix':[rise(262,426,214,5,104,12),rise(845,427,214,23,156,156),rise(513,429,208,13,78,-74),rise(1000,428,218,28,126,205),rise(700,429,220,19,92,33)],
  stereo:[track(150,224,113,0,32,900,0),track(150,341,127,180,33,900,0),spot(299,275,212,-10),track(154,205,91,163,34,896,0),track(154,323,97,15,35,896,0)],
  deck:[sweep(247,253,72,3.8,5.2,146,22),spot(953,253,242,165),sweep(953,253,86,.45,1.75,120,-25),spot(247,253,222,196),{...spot(600+play.x,270+play.y,play.h*2,-7),panel:true}],
  cathedral:[rise(280,522,302,5,172,-22),rise(602,518,395,16,238,166),rise(918,521,300,26,124,72),rise(425,523,344,10,155,24),rise(747,519,350,21,176,198)].map(p=>panelTrack(p,'cathedral',round((p.x-134)/36))),
  reactor:[sweep(600,270,126,3.5,4.47,157,16),sweep(600,270,133,5.5,6.55,173,80),sweep(600,270,117,1.11,2.18,144,173),spot(352,271,132,-85),sweep(600,270,137,4.2,5.2,192,0)],
  horizon:[spot(600,258,120,5),track(786,225,132,-16,33,276,-64),spot(448,351,197,54),track(412,225,130,190,32,-276,-64),spot(716,353,208,126)],
  iso:[rise(330,423,260,5,159,-26),rise(692,433,261,19,209,149),rise(872,411,251,26,124,28),rise(510,435,260,12,150,-76),rise(569,429,242,14,257,188)].map(p=>panelTrack(p,'iso',round((p.x-210)/60))),
  orbital:[sweep(291,270,124,3.48,4.88,206,24),sweep(909,270,100,.43,1.73,180,161),spot(291,270,324,-32),sweep(909,270,93,3.55,5.12,163,19),sweep(291,270,112,2.79,1.39,179,61)],
  aquarium:[spot(330,487,114,4),spot(720,395,284,172),spot(835,488,93,-14),spot(515,162,260,190),spot(588,477,144,24)],
  magnetic:[spot(302,198,172,-22),spot(881,331,194,152),spot(355,274,117,75),spot(872,208,173,183),spot(344,346,178,-32)],
  tunnel:[spot(422,190,185,-48),spot(713,389,201,202),spot(600,122,135,8),spot(790,258,169,83),spot(461,388,140,-28)],
  terrain:[spot(348,371,171,14),spot(599,234,198,87),spot(816,361,151,168),spot(474,279,191,-35),spot(626,387,152,186)],
  fine:[spot(535,269,145,4),spot(946,268,178,167),spot(752,268,124,-12),spot(1020,265,192,208),spot(631,273,162,24)],
  prototype:[rise(192,427,218,7,147,15),spot(845,270,179,177),track(640,402,90,0,32,433,0),rise(451,426,217,25,151,-62),spot(994,269,122,193)],
  tower:[towers(509,36,157,-82),towers(689,37,209,96),towers(538,38,118,73),towers(659,39,135,-65),towers(600,36,249,12)],
  studio:[vu(320,40,208,143,10),vu(880,41,184,213,168),vu(320,40,112,181,-54),vu(880,41,222,126,-8),vu(320,40,190,264,186)],
  nocturne:[vu(880,41,213,152,170),vu(320,40,207,196,-10),vu(880,41,133,192,61),vu(320,40,224,119,15),vu(880,41,185,239,198)],
  bank:[rise(408,512,494,3,176,-78),rise(684,511,492,21,228,154),rise(794,513,487,28,149,82),rise(573,506,487,14,197,24),rise(462,506,486,7,143,168)].map(p=>panelTrack(p,'bank',round((p.x-351.5)/55.2))),
  fan:[fanShot(298,444,32,172,176,-18),fanShot(902,444,33,211,141,165),spot(298,269,230,14),fanShot(902,444,33,167,182,192),fanShot(298,444,32,226,116,8)],
  duplex:[ring(222,275,83,2.36,4.7,168,37,36),rise(558,327,159,13,118,170),ring(978,275,101,2.36,4.7,189,-32,37),rise(719,328,164,27,142,14),spot(222,258,282,194)],
  silver:[fanShot(876,441,35,174,168,169),fanShot(324,441,34,167,132,24),spot(876,268,248,-18),fanShot(324,441,34,201,189,192),fanShot(876,441,35,193,117,-4)],
  five:[rise(283,383,223,0,168,-62),rise(758,384,222,23,207,161),rise(600,383,222,16,137,85),rise(442,381,223,8,193,21),rise(917,384,226,31,188,192)].map(p=>panelTrack(p,'five',round((p.x-283)/158.4))),
  receiver:[panelTrack(rise(154,328,112,5,118,-20),'receiver',1),track(469,287,92,177,32,329,0),panelTrack(rise(312,327,111,26,111,18),'receiver',5),track(472,328,87,4,33,330,0),{...spot(1102,268,368,190),foreground:true}],
  amber:[rise(431,403,116,0,126,16),rise(681,403,116,23,114,151),rise(598,403,116,16,103,-78),spot(530,350,176,182),rise(757,403,116,31,130,32)].map(p=>p.band===undefined?p:panelTrack(p,'amber',round((p.x-432)/84))),
  tuner:[track(337,199,108,0,32,655,0),rise(193,344,138,32,142,-79),track(338,213,79,178,34,658,0),rise(231,345,139,33,105,76),spot(417,202,114,11)],
  surround:[sweep(236,285,79,3.48,4.96,138,22),rise(739,378,137,10,135,164),rise(945,378,137,23,116,-24),sweep(236,285,83,.26,1.76,146,138),spot(669,323,165,18)],
  prism:[track(378,414,142,-20,6,57,-225),rise(600,412,229,16,207,165),track(820,415,125,74,25,-57,-226),rise(486,415,216,10,157,23),rise(694,417,227,21,173,187)].map(p=>panelTrack(p,'prism',round((p.x-600)*19/738+9))),
  wide:[spot(165,283,119,-82),rise(635,259,86,9,90,2),spot(1036,219,121,135),rise(818,259,86,24,95,177),rise(718,259,83,17,84,18)],
  crimson:[spot(301,261,181,-68),sweep(600,270,123,4.12,5.14,115,12),spot(907,259,186,74),sweep(600,270,123,1.04,2.13,116,171),spot(331,322,148,142)],
  azure:[rise(290,422,305,5,181,-13),rise(1026,417,299,36,139,-81),rise(689,420,300,22,229,148),rise(515,420,305,14,132,22),rise(869,420,306,28,162,194)].map(p=>p.band>=32?p:panelTrack(p,'azure',round((p.x-181)/56.85))),
  scope:[spot(260,270,243,14),fanShot(646,398,32,103,124,169),spot(260,270,135,-28),fanShot(978,398,33,108,145,16),spot(260,270,318,193)],
  trilogy:[spot(965,163,78,9),track(843,88,116,176,36,100,0),panelTrack(rise(422,310,90,16,126,-17),'trilogy',9),spot(1017,257,147,5),spot(932,525,166,194)]
 };
 // Starting from Trilogy, the first six cuts cross the ridge, the volume
 // wheel, a reel, a VU, the Prism columns and then reveal the Iso cabinet.
 V.firstSequence={terrain:1,receiver:4,deck:2,studio:0,prism:3};
 V.makePlate=(id,seed)=>{
  const g=V.plate(seed);
  V.plates[id](g);
  const [w,h]=V.faces[id],vertical=h>w;
  const counts=[0,0,0,0];
  for(const c of g.cells)counts[c.role]++;
  const primary=counts.indexOf(Math.max(...counts));
  for(const c of g.cells){
   c.paletteSpatial=c.role===0||(counts[primary]>counts[0]*4&&c.role===primary);
   const [x,y,dx,dy]=c.bounds;
   c.palettePosition=V.clamp(vertical?.5-(y+dy/2-270)/h:.5+(x+dx/2-600)/w);
  }
  return g;
 };
 // An instrument's auxiliary register shares its scale and phosphor.
 function register(g,x,y,h,color,optional=true){
  readout(g,x-1.48*h,y,h,color,optional,true);
  calendar(g,x-1.48*h,y+1.32*h,.42*h,color);
 }
 // Printed moving-coil scales. Angles match the needle pivots in the glass pass.
 function instrument(g,night){
  each(2,k=>{
   const x=320+k*560,y=382;
   const ink=night?'lime':'gold',hot='coral';
   const angle=v=>-PI/2+1.62*(v-.5);
   const inkAt=v=>v>=.75?hot:ink;
   const mark=(v,r,len,w)=>{
    const a=angle(v);
    g.arc(x,y,r,a-w/r/2,a+w/r/2,len,inkAt(v),.52);
   };
   g.arc(x,y,219,angle(0),angle(.75)-.012,3,ink,.51);
   g.arc(x,y,219,angle(.75)+.012,angle(1),9,hot,.75);
   each(41,i=>mark(i/40,234,i%5?8:13,i%5?1.6:3));
   each(21,i=>mark(i/20,203,i%5?5:10,2));
   const values=V.vuMarks.map(dbLabel);
   each(9,i=>{
    const a=angle(i/8);
    g.label(values[i],x+255*cos(a),y+255*sin(a),18,inkAt(i/8),.54);
   });
   g.label('VU',x,245,32,ink,.48);
   g.label(k?'RIGHT':'LEFT',x,281,14,ink,.35);
   g.label('PEAK',x+192,365,14,hot,f=>f.barPeak[k]>.87?1:.05);
   g.box(x+163,340,58,6,hot,f=>+(f.barPeak[k]>.87));
   g.label('−',x-196,255,24,ink,.5);
   g.label('+',x+196,255,22,hot,.6);
  });
 }
 // The same instrument families use different masks, scales and channel routing.
 const cobalt=[.025,.25,1],ruby=[1,.039,.006],leaf=[.045,1,.09];
 function spectrum(g,x,y,w,h,n,m,body,top=body,peaks=true,bank){
  each(n,i=>{
   const k=round(i*31/(n-1)),dx=w/n,dy=h/m;
   each(m,j=>{
    const b=y+h-(j+1)*dy;
    g.box(x+dx*(i+.09),b,dx*.82,dy*.67,j>=m*.77?top:body,bank?panelMeter(bank,i,j,m):meter(k,j,m),{role:j>=m*.77?3:0});
    if(peaks)g.box(x+dx*(i+.09),b+dy*.74,dx*.82,dy*.17,top,bank?panelPeak(bank,i,j,m):peak(k,j,m),{role:2});
   });
  });
 }
 function caption(g,x,y,step,n,color){
  each(n,i=>g.character(x+i*step,y,step*1.32,color,f=>f.caption[i],true));
 }
 function fan(g,x,y,r,k,n,color,mode){
  const start=-PI/2-.87,marks=[-40,-20,-10,-6,-3,0,3];
  const {indexes,thresholds}=dbThresholds(marks,n);
  g.arc(x,y,r*.43,start,start+1.74,3,'gold',.66);
  each(n,j=>{
   const a=start+1.74*j/(n-1),hot=thresholds[j]>=0;
   const drive=mode===1?peakCell(k,j,thresholds):levelCell(k,thresholds[j]);
   g.arc(x,y,r*.67,a-.53/n,a+.53/n,r*.36,mode===2&&hot?'coral':color,drive);
   g.arc(x,y,r*.93,a-.48/n,a+.48/n,r*.11,hot?'coral':mode===0?'gold':color,mode===1?.35:drive);
  });
  marks.forEach((mark,j)=>{
   const a=start+1.74*indexes[j]/(n-1);
   g.label(dbLabel(mark),x+r*1.1*cos(a),y+r*1.1*sin(a),r*.065,mark>=0?'coral':color,.54);
  });
  g.label(k?'R':'L',x,y-r*.28,r*.1,color,.7);
 }
 // The two selector banks are latched. Only the spectrum is driven by music.
 const prismLabels=[['EQ','POP','ROCK','CLASSIC'],['DSP','LIVE','HALL','STAGE']];
 const prismX=[144,1056],prismY=196,prismPitch=48;
 V.prismSelect=(f,x,y)=>{
  const side=x<600?0:1,row=round((y-prismY)/prismPitch);
  if(abs(x-prismX[side])>86||row<0||row>3||abs(y-prismY-row*prismPitch)>21)return false;
  const key=side?'prismDSP':'prismEQ',setting=f[key]??0;
  if(row===0){
   const last=key+'Last';
   if(setting)f[last]=setting;
   f[key]=setting?0:(f[last]||1);
  }else f[key]=setting===row?0:row;
  return true;
 };
 function prismControls(g){
  prismLabels.forEach((labels,side)=>labels.forEach((name,row)=>{
   const x=prismX[side],y=prismY+row*prismPitch;
   const on=f=>{
    const mode=(side?f.prismDSP:f.prismEQ)||0;
    return row===0?mode>0:mode===row;
   };
   g.label(name,x,y,row?17:19,row?'ice':'white',f=>on(f)?.86:row?.16:.36);
   g.box(x-59,y+15,118,row?1.5:2.5,'blue',row?.2:.44);
   g.box(x+(side?65:-76),y-6,11,11,'gold',f=>on(f)?.93:0);
  }));
 }
 // Visual voicing only. Never change the playback graph.
 const curves=[[1,1,1],[.85,1.32,1.09],[1.34,.84,1.23],[.76,1.07,1.42]];
 V.prismLevel=(f,k,peak=false)=>{
  const {bands,peaks,history}=f.panel.prism,hz=panelCenters.prism[k];
  const zone=hz<250?0:hz<4000?1:2;
  let v=bands[k];
  switch(f.prismDSP){
   case 1:v=max(v,.96*peaks[k]);break;
   case 2:v=max(v,.78*history[2][k],.58*history[5][k],.36*history[9][k]);break;
   case 3:v=max(v,.85*history[1][max(0,k-2)],.85*history[1][min(bands.length-1,k+2)]);break;
  }
  if(peak)v=max(v,peaks[k]);
  return min(1,v*curves[f.prismEQ||0][zone]);
 };
 V.plates={
 trilogy(g){
  const {box,label,path,character,arc}=g;
  const ivory=[.91,.98,1],red=[1,.025,.005],honey=[1,.52,.07],sea=[.065,.93,.74];
  function wire(points,drive=.54){
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   path([min(...xs)-2,min(...ys)-2,max(...xs)-min(...xs)+4,max(...ys)-min(...ys)+4],
    'M'+points.join('L'),1.85,sea,drive);
  }
  // Two rows share a signed scale. The red area begins at reference level.
  readout(g,53,56,69,ivory,false,true);
  label('PEAK  LEVEL  METER',525,26,21,ivory,.61);
  label('0 dB REF',895,143,14,ivory,.66);
  const marks=[-Infinity,-20,-15,-10,-7,-5,-3,-1,0,1,3,5,6];
  const thresholds=[-60,...marks.slice(1)];
  marks.forEach((v,i)=>{
   const x=423+i*59,col=v<0?ivory:red;
   label(dbLabel(v),x,96,21,col,.61);
   each(2,k=>{
    const held=peakCell(k,i,thresholds);
    box(x-26,64+51*k,52,13,col,levelCell(k,thresholds[i]),{role:v<0?1:3});
    box(x-21,80+51*k,42,3,col,f=>f.holdDb[k]>f.peakDb[k]+.5?held(f):0,{role:v<0?1:3});
   });
  });
  ['L','dB','R'].forEach((s,i)=>label(s,357,70+i*25,20,ivory,.63));
  ['LOW','MID','HIGH'].forEach((s,i)=>{
   const band=zones[i];
   label(s,939+84*i,25,17,red,f=>.2+f[band]);
   box(900+84*i,42,78,5,red,f=>.11+f[band]);
  });
  label('CLOCK',92,163,18,ivory,f=>f.info===1?0:.56);
  label('HOLD',252,163,18,ivory,f=>isHolding(f)?.68:.08);
  label('STEREO',966,163,19,ivory,f=>f.channelMode==='STEREO'?.6:0);
  label('MONO',1107,163,19,ivory,f=>f.channelMode==='MONO'?.6:0);
  // Nineteen paired stacks with a narrow dark cursor at the current level.
  const frequencies=panelCenters.trilogy,dominant=new WeakMap();
  function strongest(f){
   let state=dominant.get(f);
   if(state?.time!==f.time){
    const row=f.panel.trilogy.history[2];
    const current=f.panel.trilogy.bands;
    let candidate=0;
    each(row.length,i=>{if(row[i]>row[candidate])candidate=i;});
    let winner=state?.winner??candidate;
    if(row[winner]<.025||row[candidate]>row[winner]+.055)winner=candidate;
    state={time:f.time,winner,value:row[winner]>.025&&current.some(v=>v>.012)?frequencies[winner]:0};
    dominant.set(f,state);
   }
   return state.value;
  }
  each(19,i=>{
   const x=62+40*i;
   each(20,j=>{
    const drive=f=>{
     const gap=j-f.panel.trilogy.bands[i]*19;
     return abs(gap)<1.45?0:(gap<0?.77:.46)*(.05+.95*f.activity);
    };
    for(const side of [-13,1])box(x+side,325-j*5.8,11.4,3.15,honey,drive,{role:2});
   });
   if(i%3===0)label(frequencyLabel(frequencies[i]),x,351,13,honey,.68);
   else box(x-1,349,3,3,honey,.65);
  });
  for(const x of [37,804])each(11,i=>box(x,216+11*i,3,4,i===5?red:honey,.55));
  each(4,i=>character(912+i*36,216,49,honey,f=>{
   const hz=strongest(f);
   if(!hz)return '-';
   return (hz>=1000?(hz/1000).toFixed(1).replace('.',''):String(hz)).padStart(4,' ')[i];
  }));
  box(1013,260,4,4,honey,f=>+(strongest(f)>=1000));
  label('k',1081,246,27,honey,f=>+(strongest(f)>=1000));
  label('Hz',1120,246,28,honey,f=>strongest(f)?.7:0);
  label('DOMINANT   BAND',1008,315,16,honey,.64);
  // Illuminated signal path, with level, stereo balance and two reel hubs.
  label('BALANCE',202,406,14,sea,.65);
  each(2,k=>{
   label('LR'[k],45+k*311,406,15,sea,.69);
   const x=k?336:66,d=k?-1:1;
   label(k?'TREBLE':'BASS',x+30*d,486,14,sea,.65);
   each(9,i=>wire([[x,536+8*(i-4)],[x+48*d,536+8*(i-4)],[x+93*d,536+3.4*(i-4)],[x+119*d,536+3.4*(i-4)]],
    f=>.13+.57*+((i+.5)/9<(k?f.high:f.bass))));
  });
  each(17,i=>box(64+i*16.5,427,8,6,sea,f=>i===round(8+8*f.balance)?.94:.12));
  function block(x,y,w,text,drive){
   wire([[x,y],[x+w,y],[x+w-13,y+25],[x-13,y+25],[x,y]]);
   label(text,x+w/2-6,y+13,13,sea,drive);
  }
  block(405,399,116,'ACOUSTIC',.64);
  block(601,399,110,'VOLUME',f=>.3+f.energy);
  block(426,445,70,'L',f=>.19+f.bar[0]);
  block(544,445,70,'R',f=>.19+f.bar[1]);
  block(469,493,112,'BAL TRIM',.58);
  wire([[514,412],[594,412]]);
  wire([[650,424],[650,434],[454,434],[454,445]]);
  wire([[573,434],[573,445]]);
  wire([[454,470],[454,482],[494,482],[494,493]]);
  wire([[573,470],[573,482],[553,482],[553,493]]);
  wire([[494,518],[494,534],[568,534]]);
  wire([[553,518],[553,552],[568,552]]);
  wire([[568,520],[568,566],[625,542],[568,520]]);
  label('AMP',584,543,12,sea,.75);
  wire([[625,542],[652,542],[652,520],[677,520]]);
  wire([[652,542],[652,564],[677,564]]);
  for(const y of [520,564])wire([[677,y-5],[687,y-5],[699,y-14],[699,y+14],[687,y+5],[677,y+5],[677,y-5]]);
  label('SPEAKERS',706,542,13,sea,.63);
  each(2,k=>{
   const x=771+58*k;
   arc(x,429,22,0,T,2,sea,.63);
   dial(g,x,429,12,6,sea,(f,i)=>.2+.61*max(0,cos(f.transport*3-i*T/6)),1,0,T,4);
  });
  wire([[771,451],[829,451]]);
  each(captionWidths.trilogy,i=>character(905+43*i,404,50,sea,f=>f.caption[i],true));
  label('PLAY  TIME',822,539,16,sea,f=>f.transportState==='idle'?.22:.62);
  each(4,i=>character(924+43*i+(i>1?14:0),506,62,sea,f=>floor(f.transport/[600,60,10,1][i])%(i===2?6:10)));
  colon(g,(967+31+1024)/2+.04*62,537,[524.5,549.5],5,sea,.69);
 },

 bank(g){
  each(10,i=>each(40,j=>{
   const x=329+i*55.2,y=514-j*13;
   g.box(x,y,45,8,j>=30?ruby:leaf,panelMeter('bank',i,j,40),{role:j>=30?3:0});
   g.box(x,y+9,45,2,j>=30?ruby:leaf,panelPeak('bank',i,j,40),{role:j>=30?3:0});
  }));
  each(10,i=>g.label(frequencyLabel(panelCenters.bank[i]),352+i*55.2,548,15,'white',.44));
  each(2,k=>each(9,i=>g.label(i*5,298+604*k,518-min(39,i*5)*13,15,i>=6?'coral':'white',.46)));
  g.label('STEPS',600,565,13,'white',.44);
  g.label('SPECTRUM    /    10 BAND',600,-21,17,'white',.53);
 },
 fan(g){
  each(2,k=>fan(g,298+k*604,444,258,k,15,'mint',0));
  ['L','STEREO','R'].forEach((v,i)=>g.label(v,600,185+i*64,18,'white',f=>i===1?(f.stereo?.65:.06):f.bar[i/2]));
 },
 duplex(g){
  each(2,k=>{
   const x=222+k*756;
   dial(g,x,275,138,49,'blue',(f,j)=>j/49<f.bar[k]?.85:.19,1,2.36,4.7,10);
   dial(g,x,275,80,41,'mint',(f,j)=>+(abs(j/40-f.bar[k])<.082),1,2.36,4.7,75);
   g.label(k?'R':'L',x,363,23,'white');
  });
  spectrum(g,411,151,378,184,8,13,'mint','coral');
  ['BASS','MID','HIGH'].forEach((v,i)=>g.label(v,473+127*i,370,20,'gold',f=>.14+f[zones[i]]));
 },
 silver(g){
  each(2,k=>{
   const x=324+k*552;
   fan(g,x,441,258,k,39,'ice',1);
   g.label('RELATIVE LEVEL',x,422,14,'white',.36);
  });
 },
 five(g){
  each(6,i=>{
   each(6,j=>{
    const x=j===0?182:194+158.4*j;
    g.box(x,145+48*i,j===0?30:j===5?32:22,1.5,'white',.105);
   });
   for(const x of [154,1046])g.label(10-i*2,x,145+48*i,16,'white',.32);
  });
  spectrum(g,204,145,792,246,5,20,'lime','lime',false,'five');
  panelCenters.five.forEach((v,i)=>g.label(frequencyLabel(v,true),283+i*158.4,414,18,'white',.34));
  g.label('S P E C T R U M    A N A L Y Z E R',600,112,16,'white',.44);
 },
 receiver(g){
  spectrum(g,79,204,309,132,7,11,'amber','gold',true,'receiver');
  g.label('7 BAND   SPECTRUM   ANALYZER',233,175,14,'amber',.64);
  each(7,i=>g.label(frequencyLabel(panelCenters.receiver[i]),101+44*i,352,13,'gold'));
  caption(g,448,181,40,captionWidths.receiver,'gold');
  each(2,k=>{
   g.label('LR'[k],438,288+41*k,17,'amber');
   each(30,j=>g.box(461+j*11.7,281+41*k,9,13,j>=24?'coral':'amber',meter(32+k,j,30)));
  });
  readout(g,888,197,73,'gold',false,true);
  g.label('STEREO',920,329,17,'amber',f=>f.stereo?.77:.09);
  g.label('PEAK',1056,329,17,'coral',f=>above(maxLevel(f,true),0)?.88:.12);
 },
 amber(g){
  readout(g,459,115,94,'gold',false,true);
  g.label('CLOCK',392,145,16,'gold',f=>f.info===1?0:.76);
  g.label('STEREO',392,184,16,'gold',f=>f.stereo?.72:.08);
  spectrum(g,390,278,420,132,5,16,'gold','gold',false,'amber');
  panelCenters.amber.forEach((v,i)=>g.label(frequencyLabel(v,true),432+i*84,429,14,'gold',.85));
  g.label('BASS',336,375,17,'gold',f=>.12+f.bass);
 },
 tuner(g){
  const {thresholds}=dbThresholds(V.barMarks,38);
  each(38,i=>{
   g.box(329+18*i,178,7,35,'lime',f=>+above(maxLevel(f),thresholds[i]));
   g.box(329+18*i,217,7,5,'lime',f=>+(above(maxLevel(f,true),thresholds[i])&&(i===37||!above(maxLevel(f,true),thresholds[i+1]))));
  });
  each(2,k=>each(17,j=>g.box(174+k*43,346-j*9,32,6,leaf,meter(32+k,j,17))));
  readout(g,677,262,85,leaf,false,true);
  caption(g,334,275,23,captionWidths.tuner,leaf);
  g.label('AUDIO LEVEL',220,171,16,'lime');
  g.label('STEREO',400,341,16,leaf,f=>f.stereo?.7:.1);
 },
 surround(g){
  each(3,i=>dial(g,236,285, 64+27*i,36,i===1?'blue':'mint',(f,j)=>.09+.76*f.bands[(j+9*i)%32],.73,.18,T-.36,12));
  g.label('DSP',236,285,25,'gold');
  g.label('SPECTRAL RINGS',236,408,16,'ice');
  each(6,i=>g.label(['LIVE','HALL','MOVIE','ROCK','POP','JAZZ'][i],443,177+36*i,16,'ice',.15));
  dots(g,597,157,6,captionWidths.surround,'mint',(f,i)=>f.caption[i]);
  spectrum(g,570,232,518,155,12,11,'ice','coral');
 },
 prism(g){
  dots(g,268,73,9,captionWidths.prism,'mint',(f,i)=>f.caption[i]);
  prismControls(g);
  each(2,k=>{
   const x=prismX[k];
   dial(g,x,104,41,22,'ice',(f,j)=>j<22*f.bands[32+k]?.85:.045,1,2.28,4.86,8);
   g.label('LR'[k],x,105,20,'gold',.8);
  });
  // Each curved column follows its printed crossover. A narrow electrode
  // carries the held peak independently of the blue-to-cyan body.
  const n=panelCenters.prism.length,rows=19;
  each(n,i=>{
   const point=(u,d)=>{
    const v=(i+u)/n-.5;
    return [600+v*(738-192*d+74*sin(PI*d)),425-249*d-71*v*v];
   };
   each(rows,j=>{
    const cell=(u,t)=>point(u,(j+t)/rows);
    const strip=(lo,hi)=>[cell(.09,lo),cell(.91,lo),cell(.91,hi),cell(.09,hi)];
    g.poly(strip(.05,.68),j<5?cobalt:j<11?'blue':j<16?'ice':'mint',
     (f,c)=>+(V.prismLevel(f,i)*rows>j+(c.level>.4?.24:.58)),{role:0});
    g.poly(strip(.76,.95),j<16?'gold':'coral',f=>{
     const top=V.prismLevel(f,i,true);
     return +(top>.02&&min(rows-1,floor(top*rows))===j);
    },{role:2});
   });
   if([0,2,4,6,9,11,13,15,18].includes(i)){
    const [x,y]=point(.5,0);
    g.label(frequencyLabel(panelCenters.prism[i]),x,y+32,17,'ice',.72);
   }
  });
 },
 wide(g){
  each(2,k=>{
   const x=133+66*k;
   g.label('LR'[k],x,193,17,'mint');
   each(12,j=>g.box(x-23,313-j*9,46,6,'mint',meter(32+k,j,12)));
  });
  each(6,i=>g.character(275+32*i,179,42,'ice',f=>f.channelMode[i],true));
  spectrum(g,508,164,406,99,21,14,'blue','ice');
  caption(g,272,299,36,captionWidths.wide,'white');
  readout(g,682,289,61,'white',false,true);
  dial(g,1036,219,49,12,'gold',(f,i)=>.09+.8*f.transportVisual*max(0,cos(f.transport*2-i*T/12)),.83,0,T,13);
  g.label('SPECTRUM',712,272,15,'ice',.72);
  g.label('TRANSPORT',1036,322,15,'ice',.72);
 },
 crimson(g){
  each(2,k=>{
   const a=k?-.46:PI-.46;
   each(6,i=>dial(g,600,270,245+24*i,32,ruby,(f,j)=>+(f.bar[k]*32>j),.86,a,.92,17));
   each(2,b=>each(12,i=>{
    const dx=k?1:-1,dy=b?1:-1,x=600+dx*(146+24*i),y=270+dy*(78+11*i);
    g.poly([[-13,-8],[1,-8],[14,0],[1,8],[-13,8],[-2,0]].map(([u,v])=>[x+dx*u,y+dy*(v+.45*u)]),ruby,meter(32+k,i,12));
   }));
  });
  dial(g,600,270,123,68,ruby,(f,i)=>abs(sin((i+.5)*T/68))<.36?0:.14+.74*f.bands[i%32],1,0,T,15);
  dots(g,493,249,4.85,captionWidths.crimson,ruby,(f,i)=>f.caption[i]);
  g.label('STEREO',600,85,18,ruby,f=>f.stereo?.7:.14);
  g.label('RELATIVE   LEVEL',600,444,15,ruby,.56);
 },
 azure(g){
  each(7,i=>{
   g.box(112,108+53*i,40,1,'white',.18);
   g.box(951,108+53*i,35,1,'white',.18);
   g.box(1065,108+53*i,25,1,'white',.18);
   for(const x of [87,1115])g.label(30-i*5,x,108+53*i,15,'white',.34);
  });
  spectrum(g,153,109,796,319,14,38,[.055,.42,1],cobalt,true,'azure');
  each(14,i=>g.label(frequencyLabel(panelCenters.azure[i]),181+i*56.85,451,15,'white',.47));
  each(38,j=>{
   const y=420-j*8.38;
   g.box(991,y,69,5.5,'ice',f=>+(max(...f.bar)*38>j+.56));
   g.box(1062,y,5,5.5,'ice',f=>+(max(...f.barPeak)>.01&&min(37,floor(max(...f.barPeak)*38))===j));
  });
  g.label('FULL',1025,451,16,'white');
  g.label('MAX L/R',1025,468,12,'white',.45);
  g.label('REAL   TIME   SPECTRUM   ANALYZER',600,76,18,'white');
 },
 scope(g){
  const green=[.12,1,.075];
  const xy=f=>f.scopeMode==='xy'?.58:0,time=f=>f.scopeMode==='time'?.58:0;
  // The two halves of either axis have the same correlation.
  g.label('+1',260,86,17,green,xy);
  for(const side of [-1,1]){
   g.label('−1',260+side*189,270,17,green,xy);
   g.label(side<0?'L':'R',260+side*131,139,17,green,xy);
  }
  g.label('X–Y',216,454,16,green,xy);
  g.label('MONO',292,454,16,green,time);
  each(4,i=>each(8,j=>g.arc(260,270,40*(i+1),j*PI/4+.023,(j+1)*PI/4-.023,1.2,green,.045)));
  each(8,i=>each(4,j=>{
   const a=i*PI/4,r=40*j+(j?3:5),end=40*(j+1)-3;
   const x=260+r*cos(a),y=270+r*sin(a),u=260+end*cos(a),v=270+end*sin(a);
   g.path([min(x,u)-1,min(y,v)-1,abs(u-x)+2,abs(v-y)+2],'M'+x+' '+y+'L'+u+' '+v,1,green,i%2?f=>f.scopeMode==='time'?0:.07:.08);
  }));
  each(2,k=>{
   const x=646+332*k;
   fan(g,x,398,150,k,31,green,2);
   g.label('LEVEL',x,393,14,green,.58);
   g.box(x-149,161,298,3,'amber',.53);
   for(const dx of [-149,146])g.box(x+dx,165,3,244,'amber',.35);
  });
 },

 studio(g){instrument(g,false);},
 nocturne(g){instrument(g,true);},
 tower({box,label}){
  const green=[.035,1,.082],red=[1,.026,.009];
  label('PEAK   LEVEL',600,-28,18,'white',.42);
  label('dB',600,552,16,'white',.31);
  const {indexes,thresholds}=dbThresholds(V.barMarks,40);
  each(2,k=>{
   const x=510+k*180;
   label('LR'[k],x,552,28,'white',.48);
   each(40,j=>{
    const y=512-j*13,hot=thresholds[j]>=0;
    box(x-39,y,78,8,hot?red:green,levelCell(k,thresholds[j]),{role:hot?3:0});
    box(x+(k?45:-54),y,9,8,hot?red:green,peakCell(k,j,thresholds),{role:hot?3:0});
   });
  });
  V.barMarks.forEach((v,i)=>{
   const y=516-indexes[i]*13;
   label(dbLabel(v),600,y,17,v>=0?'coral':'white',.48);
   for(const x of [558,630])box(x,y-1,12,2,'white',.26);
  });
 },
 observatory(g){classic(g,false);},
 'pixel-matrix'(g){classic(g,true);},
 deck(g){
  // Dedicated curved corners and a short diagonal flag for the numeral 1.
  const strokes=[
   ['M10 5 H52','02356789'],['M56 9 Q64 11 64 23 V52','01234789'],
   ['M64 62 V93 Q64 104 56 107','013456789'],['M52 111 H10','0235689'],
   ['M6 107 Q0 104 0 93 V62','0268'],['M0 52 V23 Q0 11 6 9','045689'],
   ['M6 57 H58','2345689'],['M32 29 L49 15','1']
  ];
  each(4,i=>{
   const x=398+i*99+(i>1?43:0);
   for(const [svg,digits] of strokes){
    const path=new Path2D(svg);
    g.segment([x-7,191,87,119],c=>{
     c.translate(x+9,192);c.transform(1,0,-.075,1,0,0);
     c.lineWidth=9;c.stroke(path);
    },'mint',f=>+digits.includes(f.info?digit(f,i,true):String(floor(f.transport/[600,60,10,1][i])%[10,10,6,10][i])),{digital:true});
   }
  });
  colon(g,(497+64+639)/2+9,192,[227,272],10,'mint',f=>f.info===1?0:.65+.3*f.activity,.075);
  g.label('TAPE  COUNTER',600,109,18,'mint',f=>f.info?0:.61);
  calendar(g,491,139,31,'mint');
  g.label('FPS',771,330,22,'mint',f=>+(f.info===1));
  for(const x of [247,953]){
   dial(g,x,253,105,32,'ice',(f,i)=>.1+.72*(i<32*f.bands[x<600?32:33]),1,PI/2,T,5);
   dial(g,x,253,66,18,'mint',(f,i)=>.08+.82*max(0,cos(i*T/6-f.transport*3.3))**2,1,0,T,36);
   g.arc(x,253,23,0,T,4,'ice',.58);
  }
  g.poly([[474,373],[474,407],[507,390]],'gold',f=>f.transportState==='playing'?.97:.08);
  g.label('PLAY',552,392,20,'gold',f=>f.transportState==='playing'?.95:.08);
  for(const x of [630,644])g.box(x,377,9,27,'gold',f=>f.transportState==='paused'?1:.08);
  g.label('PAUSE',716,392,20,'gold',f=>f.transportState==='paused'?1:.08);
 },
 stereo(g){
  const {label,box}=g;
  label('PEAK  PROGRAM  LEVEL',123,159,19,'mint',.67,'left');
  label('HOLD',976,159,18,'gold',f=>f.peakHold?.78:.14);
  box(1014,151,48,15,'gold',f=>isHolding(f)?.82:.08);
  const marks=[-40,-30,-25,-20,-15,-12,-9,-6,-3,0,3,6];
  const {indexes,thresholds}=dbThresholds(marks,48);
  each(2,k=>{
   const y=207+k*118;
   label('LR'[k],77,y+21,35,'mint',.9);
   each(48,i=>{
    const x=122+i*20,color=thresholds[i]<0?'mint':thresholds[i]<3?'gold':'coral';
    box(x,y,16,42,color,levelCell(k,thresholds[i]),{group:k*6+floor(i/8)});
    box(x,y-15,16,10,color,peakCell(k,i,thresholds));
    box(x+7,y+(k?-29:46),2,indexes.includes(i)?14:7,'white',.31);
   });
  });
  marks.forEach((v,i)=>label(dbLabel(v),130+20*indexes[i],276,19,v>=0?'gold':'white',.54));
  label('dB',1114,276,21);readout(g,443,143,31,'mint',true);
  calendar(g,600,145,27,'mint');
 },
 cathedral(g){
  const {poly,label,box}=g;
  each(27,i=>{
   const x=119+36*i,n=17+round(12*(1-abs(i-13)/13));
   each(n,j=>{
    const y=530-j*15;
    poly([[x,y],[x+15,y-5],[x+31,y],[x+31,y+9],[x+15,y+4],[x,y+9]],j>n-3?'lime':'mint',panelMeter('cathedral',i,j,n));
    poly([[x,y-3],[x+15,y-8],[x+31,y-3],[x+31,y-2],[x+15,y-7],[x,y-2]],'white',panelPeak('cathedral',i,j,n));
   });
   if(!(i%2))label(frequencyLabel(panelCenters.cathedral[i]),x+15,565,16,'mint',.62);
  });
  for(const x of [92,1095])each(17,i=>box(x,530-i*15,i%4?5:13,2,'mint',.39));
  register(g,600,-32,53,'mint');
  label('SPECTRUM',119,68,19,'mint',.69,'left');label('27  BAND',1081,68,19,'lime',.6,'right');
 },
 reactor(g){
  const {label,box}=g;
  each(6,j=>dial(g,600,270,91+20*j,64,j===5?'gold':'ice',(f,i)=>
   .035+.98*(f.bands[i<32?i:63-i]*6>j+.3),1,-PI/2,T,14));
  // Open the scale at the bottom so opposite readings never touch.
  const angle=rho=>-PI/2+rho*PI*.75;
  for(let i=-36;i<=36;i++){
   const a=angle(i/36),ink=i<0?'gold':i>0?'mint':'white';
   g.arc(600,270,218,a-.025,a+.025,i%9===0?18:11,ink,f=>{
    if(!f.phaseValid)return .035;
    const pos=f.correlation*36;
    if(abs(pos-i)<=.5)return 1.25;
    return .065+(i*pos>=0&&abs(i)<abs(pos)?.36:0);
   });
  }
  for(const rho of [-1,-.5,0,.5,1]){
   const a=angle(rho);
   label((rho>0?'+':'')+String(rho).replace('-','−'),600+251*cos(a),270+248*sin(a),16,rho<0?'gold':rho>0?'mint':'white',.55);
  }
  // Signed correlation shares its digits with the clock and frame rate.
  const reading=f=>!f.info&&f.phaseValid;
  const hundredths=f=>round(f.correlation*100);
  label('L/R CORR',600,222,16,'ice',f=>+(!f.info&&!!f.channelMode));
  label('MONO',600,506,17,'mint',f=>+(f.channelMode==='MONO'));
  each(4,i=>g.character(539+i*29+(i>1?8:0),246,40,'mint',f=>{
   if(f.info)return f.digits[i+(i>1?1:0)];
   if(!f.phaseValid)return f.channelMode&&i?'-':' ';
   const value=hundredths(f);
   if(!i)return value?'-':' ';
   return floor(abs(value)/10**(3-i))%10;
  }));
  box(549,256,3.4,20,'mint',f=>+(reading(f)&&hundredths(f)>0),{digital:true});
  box(594,282,5,5,'mint',f=>+reading(f),{digital:true});
  colon(g,(568+20+605)/2+.04*40,266,[258,274],4,'mint',f=>+(f.info>=2));
  label('FPS',600,300,12,'mint',f=>+(f.info===1));
  calendar(g,541,314,15,'mint');
  for(const s of [-1,1]){
   const x=600+s*249;
   label(s<0?'LOW':'HIGH',x,197,11,'gold',.65);
   each(12,j=>box(x-10,311-j*8,20,5,'mint',f=>+(12*(s<0?f.bass:f.high)>j+.4)));
  }
 },
 horizon(g){
  const {poly,label,box}=g;
  readout(g,469,98,93,'lime',false,true);
  calendar(g,502,51,28,'lime');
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
   const x=210+i*60,y=459-abs(i-6.5)*8;
   each(16,j=>{
    const b=y-j*18,lit=panelMeter('iso',i,j,16);
    poly([[x-26,b-12],[x-5,b-2],[x-5,b+9],[x-26,b-1]],'ice',lit);
    poly([[x+5,b-2],[x+26,b-12],[x+26,b-1],[x+5,b+9]],'blue',(f,c)=>lit(f,c)*.62);
    g.box(x-2,b-5,4,5,'mint',f=>+(floor(16*f.panel.iso.bands[i]-.45)===j),{decay:.024});
   });
   label(frequencyLabel(panelCenters.iso[i]),x,y+46,18,'ice',.66);
  });
  label('3-D',235,48,22,'mint',.67);
  readout(g,432,21,49,'ice',true);
  calendar(g,651,29,33,'mint');
 },
 orbital(g){
  const {label}=g;
  for(const s of [-1,1]){
   const x=600+s*309;
   each(5,j=>dial(g,x,270,58+j*39,40,j===4?'amber':j%2?'ice':'mint',(f,i)=>{
    const p=cos(T*i/40+s*f.phase*(1+j*.21)+j);
    return .043+.94*(p>1-1.85*f.bands[s<0?32:33]);
   },.78,j*.28,T,9+j*2));
   label(s<0?'L':'R',x,270,34,'white',.93);
  }
  register(g,600,193,46,'gold');
  each(21,i=>g.box(530+i*7,313,5,19,'gold',f=>+(abs(i-10)<f.energy*11)));
 },
 aquarium(g){
  const {arc,path}=g;
  readout(g,338,15,50,'ice',true);
  calendar(g,585,21,38,'ice');
  each(3,j=>each(17,i=>{
   const x=220+i*47,y=152+112*j+19*sin(i*.93+j);
   fish(g,x,y, .77-j*.10,['mint','gold','ice'][j],f=>{
    const a=(i+f.phase*(2+j*.5)+j*6)%17;
    return +(a<1||a>14&&f.energy>.34)*(.68+.4*f.bands[i+j*5]);
   });
  }));
  each(32,i=>{
   const x=198+i*25.4;
   each(6,j=>{
    const y=522-16*j;
    path([x-9,y-20,32,24],'M'+x+' '+y+'q15 -4 12 -16q-13 4 -12 16',0,j<3?'mint':'lime',meter(i,j,6));
   });
   if(i%5===1)each(10,j=>{
    // Leave the three fish lanes clear, including their full vertical sway.
    const y=[106,118,189,201,214,301,313,326,415,427][j];
    arc(x,y,2+(j+i)%3,0,T,1.5,'ice',f=>.75*+((j-f.phase*4+i+1100)%10<1.5));
   });
   arc(x,93,10,0,PI,3,'ice',f=>.18+.7*f.bands[i],.42);
  });
 },
 magnetic(g){
  for(const s of [-1,1]){
   const x=600+s*249;
   each(18,i=>{
    const radius=61+i*5.35;
    for(const d of [-1,1]){
     const y=270+d*17,start=d<0?PI:0;
     g.arc(x,y,radius,start+.045,start+PI-.045,3.8,i%6===5?'gold':'mint',
      f=>.065+.92*(f.bands[round(i*31/17)]*20>i+.3)+.17*cos(f.phase*3-i*.56)**8,1.24);
    }
   });
   g.box(x-67,257,134,26,s<0?'coral':'ice',f=>.6+.45*f.bass);
  }
  register(g,600,221,49,'mint');
  g.label('N',195,271,22,'coral',.8);g.label('S',1005,271,22,'ice',.8);
 },
 tunnel(g){
  register(g,600,223,46,'gold');
  const corners=[[-.72,-1],[.72,-1],[1,-.47],[1,.47],[.72,1],[-.72,1],[-1,.47],[-1,-.47]];
  each(20,j=>{
   const z=.30*1.064**j;
   each(8,i=>{
    const pt=(u,r)=>corners[i].map((a,k)=>(k?270:600)+(k?266:328)*r*z*(a+(corners[(i+1)%8][k]-a)*u));
    g.poly([pt(.01,1),pt(.99,1),pt(.99,1.046),pt(.01,1.046)],i%2?'gold':j%4?'blue':'ice',
     f=>.041+(.34+.75*f.bands[i*4])*max(0,cos(j*.63-f.phase*4+i*.19))**3+.38*(f.history[j]?.[i*4]??0));
   });
  });
 },
 terrain(g){
  readout(g,145,52,51,'ice',true);
  calendar(g,805,62,34,'mint');
  g.label('SPECTRAL   MEMORY',600,79,17,'ice',.55);
  // Separate the projected heights so the etched rows never cross.
  const heights=Array.from({length:15},(_,j)=>Array.from({length:10},(_,k)=>({j,k,y:242+j*15-k*13}))).flat();
  heights.sort((a,b)=>a.y-b.y);
  const rows=Array.from({length:15},()=>[]);
  let last=heights[0].y-3;
  for(const {j,k,y} of heights){
   last=max(y,last+3);
   rows[j][k]=last;
  }
  const offset=(last-heights.at(-1).y)/2;
  each(15,j=>each(32,i=>{
   const step=16+j*1.06,x=600+(i-15.5)*step;
   each(10,k=>{
    const y=280+(rows[j][k]-offset-270)*.82;
    g.poly([[x-step*.44,y+1.6],[x-step*.42,y],[x+step*.42,y],[x+step*.44,y+1.6]],
     k>=8?'gold':j<6?'blue':j<11?'ice':'mint',f=>floor(f.history[14-j][i]*9.99)===k?.3+.049*j:0);
   });
   if(j===14&&i%3===0)g.label(round(36*460**((i+.5)/32)),x,511,14,'mint',.45);
  }));
 },
 fine(g){
  register(g,221,190,64,'gold',false);
  g.label('DUAL TRACE',221,163,15,'gold',.65);
  g.box(373,164,2,208,'gold',.3);
  each(2,k=>{
   const y=331+k*24;
   g.label('LR'[k],108,y+4,13,'gold',.7);
   each(20,j=>g.box(126+j*10,y,7.5,8,j<16?'gold':'coral',meter(32+k,j,20)));
  });
  // Two counter-running sweeps on fixed dot RAM. Sample the local spectrum
  // once per column so the music bends each trace along its length.
  each(112,i=>{
   const x=i/111*T,bin=i/111*31,k=min(30,floor(bin)),t=bin-k;
   let frame=-1,a,b;
   each(38,j=>g.box(408+6.48*i,155+6.1*j,4.9,4.6,'gold',f=>{
    if(f.time!==frame){
     frame=f.time;
     const p=f.phase,local=f.bands[k]*(1-t)+f.bands[k+1]*t;
     const bass=Math.sqrt(f.bass),mid=Math.sqrt(f.mid),high=Math.sqrt(f.high);
     a=18.5+sin(2*x-3.6*p+.6*sin(x+p))*(4+9*bass+2*local)+sin(6*x+2*p)*high*2.5;
     b=18.5+cos(3*x+2.8*p+.75*sin(2*x-p))*(3+9*mid+2*local)+sin(8*x-4*p)*local*3;
    }
    const main=abs(j-a),echo=abs(j-b);
    const light=max(main<.65?1:main<1.5?.28:0,echo<.6?.64:echo<1.35?.14:0);
    return (.2+.8*f.activity)*light;
   },{attack:.009,decay:.034}));
  });
 },
 prototype(g){
  const {label,character,box}=g;
  readout(g,148,90,76,'mint',false,true);
  calendar(g,446,115,24,'gold');
  each(24,i=>{
   const k=round(31*i/23);
   each(16,j=>{
    const x=88+i*20,y=435-j*15;
    g.poly([[x,y],[x+3,y-10],[x+18,y-10],[x+15,y]],j<13?'ice':'gold',meter(k,j,16));
    box(x,y-14,18,2,'white',peak(k,j,16));
   });
  });
  each(6,i=>character(637+i*43,93,54,'ice',f=>f.channelMode[i],true));
  label('PEAK HOLD',1040,126,17,'gold',f=>f.peakHold?.72:.14);
  label('SPECTRAL MEMORY',866,368,13,'mint',.46);
  each(64,i=>each(19,j=>box(627+i*7.6,198+j*8,5.4,5.5,'mint',
   f=>+(abs(j-9)<.35+9*f.history[floor(abs(i-31.5)/2)][round(i*.49)]))));
  each(2,k=>{
   label('LR'[k],602,402+k*30,16);
   each(38,i=>box(628+i*12.8,395+k*30,10,14,i<31?'ice':'coral',meter(32+k,i,38)));
  });
 }
 };
})();
