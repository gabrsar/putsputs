// @putsputs-native-host-v1
// Substrate Watercolor, Jared Tarbell (2004). Canvas adaptation with mineral washes.
// https://github.com/jaredstarbell/GenerativeSpaces/blob/master/Substrate/Substrate.pde
const {width:w,height:h,drawingContext:c}=p;
const random=()=>a.rand?a.rand(0,1):Math.random();
const scale=Math.max(1,Math.min(w,h)/500);
const screenW=w/scale,screenH=h/scale,cols=Math.ceil(screenW),rows=Math.ceil(screenH);
const {growth=.75,branchRate=.4,wash=1,darkPaper=1,inkPalette=0,model=0}=a.presetParams??{};
const variant=model&240;
const mixed=variant===128;
let shape=mixed?s.mixedShape:variant;
const bandCount=18,maxCracks=Math.min(150,3+Math.round(24*branchRate));
function place(q){
 // Random occupied cells reproduce the original's search along existing cracks.
 const cell=s.occupied[Math.floor(random()*s.occupied.length)];
 const jitter=Math.trunc(random()*4.1-2)*Math.PI/180;
 const side=random()<.5?-1:1;
 const step=Math.PI/3;
 const angle=shape===32 ? (Math.round(s.grid[cell]/step)+side)*step
  : s.grid[cell]+side*(Math.PI/2+jitter);
 q.bend=side*(.0035+.00045*q.band);
 q.travel=0;
 const u=Math.cos(angle),v=Math.sin(angle);
 const x=s.pointX[cell]+.61*u,y=s.pointY[cell]+.61*v;
 Object.assign(q,{originCell:cell,x,y,u,v,angle});
 return q;
}
function branch(band){
 return place({band,credit:0,gain:.03+random()*.07,
  pigment:s.palette[Math.floor(random()*s.palette.length)]});
}
if(!s.layer||s.w!==w||s.h!==h||s.darkPaper!==darkPaper||s.inkPalette!==inkPalette||s.shape!==variant||a.mouse?.clicked||s.freshPaper){
 s.freshPaper=false;
 s.clearDrawing=()=>{s.freshPaper=true;};
 s.inkPalette=inkPalette;s.shape=variant;
 s.branchCredit=0;
 s.mixedShape=0;s.modeAge=0;s.accent=false;
 if(mixed)shape=0;
 s.w=w;s.h=h;s.darkPaper=darkPaper;s.amplitude=0;s.opening=0;
 // First 512 unique pixels of Substrate/Data/pollock.jpg, sampled column by column as in takecolor().
 const palette=[
  "#19160d","#323024","#b1b09e","#9e9d89","#1d1c0a","#110f00","#615e55","#0e0b04",
  "#353128","#595549","#a39e8b","#96917b","#817b63","#938d77","#665f4f","#d0c8b5",
  "#cec3a7","#e2d5b2","#d6caa4","#d9cda7","#625737","#3c3217","#1f1605","#3a3024",
  "#292011","#685e54","#5c5052","#524646","#d6caba","#d6ccb3","#d8ceb3","#d3cbb4",
  "#cdcabb","#ccc5b2","#bfad89","#b7946c","#773a1d","#a96e50","#9d8058","#9f9065",
  "#483a13","#5f5733","#393617","#3f3210","#835e32","#865a2b","#715321","#432c02",
  "#443113","#78694c","#beb089","#7a6d4d","#1f1412","#1f1015","#250f04","#4e2f1b",
  "#784b34","#7f4321","#af5f2e","#c25f1e","#d65f0f","#d75d07","#ed802e","#ce6718",
  "#d56a1c","#cd5e0c","#d66306","#cb5d08","#c35e28","#a3502e","#90563e","#ab7954",
  "#dfa156","#b47915","#be9320","#b99c36","#5f4d0d","#64572b","#d3c49b","#635429",
  "#9a8d60","#75683c","#81714d","#cab892","#d0be90","#cab88a","#c7b591","#cab797",
  "#c7b698","#918167","#ac9b89","#c0af9b","#d0c09f","#c8b692","#ae997c","#9f8d75",
  "#6c5f4e","#524636","#635741","#4a3b26","#26140a","#4e3c2e","#847554","#7d6f4c",
  "#261702","#473b25","#a59d76","#ddd6ac","#dcd5b9","#cfc8ae","#a79f7b","#a59f7d",
  "#504b37","#111000","#1f2607","#63602d","#bb9e50","#cca139","#d3a625","#cea71c",
  "#a98e09","#968102","#a68d17","#947a1d","#8c713a","#684e29","#534015","#423210",
  "#180a00","#140508","#261120","#18020f","#130002","#170908","#060002","#0d090a",
  "#4e4c3f","#44412e","#413c28","#ddd7c1","#322a15","#514a30","#d6d1b1","#968e6a",
  "#907d5d","#756041","#a39274","#605333","#171100","#2e2909","#424034","#605e52",
  "#7f7d70","#413f30","#0e0c00","#141205","#120e03","#171307","#4a4738","#75705d",
  "#999480","#a29b88","#605947","#908979","#dcd4c1","#d0c5a9","#dacdab","#e1d5af",
  "#aaa17a","#736a49","#443a21","#0e0500","#150c00","#170f00","#4f4734","#2f2420",
  "#1e130f","#ddd3ba","#d6ccb1","#dbd3bc","#d9d2bf","#d5cdb8","#dbccad","#dcbe98",
  "#a16742","#9c623c","#c0a377","#a19267","#2c2000","#312809","#332f16","#211300",
  "#6c4824","#8d633b","#543811","#978362","#6d5d46","#8f806b","#453816","#160b00",
  "#1f1410","#322628","#43322a","#442d1d","#5e3f2b","#2a0000","#8f4c22","#c46b31",
  "#d26419","#cc5805","#cb5e0c","#ca5f11","#cb5b0f","#d46313","#ca5a06","#ce6a1f",
  "#a15021","#642305","#441000","#814f2a","#9c6320","#b78127","#e6c053","#bda038",
  "#ac9549","#bca96e","#b5a571","#b6a879","#7c6f42","#988b61","#afa079","#c0b18a",
  "#c6b58a","#ddcaa2","#dcc9a8","#c1ae90","#c7b796","#cebfa0","#bcac93","#d0c0a6",
  "#d1c2a1","#cbbb99","#e1ceae","#e3d2b8","#ddcebb","#5a4d3c","#50442c","#30210c",
  "#766458","#332113","#d6c7a8","#6c5f3d","#695a43","#82765c","#5a522b","#aba47a",
  "#aca684","#817d5a","#5d5933","#b2ac88","#aca589","#140e00","#343219","#39310a",
  "#553d01","#9e7e2b","#b09127","#b4971f","#a9900f","#9b8201","#bfa129","#b59339",
  "#806434","#765e3c","#8a7442","#635123","#2c1d06","#1a0902","#281214","#463033",
  "#362422","#0c0100","#0a0408","#1e1a19","#312e1f","#5e5c45","#231f06","#605c43",
  "#2f2d16","#524e35","#969174","#948b6a","#bcad86","#c2b088","#c0b28f","#574c2c",
  "#282202","#9e9979","#232416","#313125","#151209","#14110a","#120d07","#18140b",
  "#646054","#211b0b","#0e0900","#27220e","#383320","#6b6555","#857f71","#181204",
  "#534d3f","#e2dbc9","#d3c7af","#e3d6b6","#cec59c","#aea57e","#8c8364","#40361d",
  "#180f00","#474320","#221e00","#2c2512","#171000","#c4bea6","#d6cfb5","#dfd3b9",
  "#d0c4aa","#b8b099","#baa685","#95612f","#7e470f","#cbad79","#807146","#aca181",
  "#5c543f","#100700","#25120b","#6c4734","#4d2710","#422819","#39281e","#271c16",
  "#473d33","#524630","#6f6450","#1c130c","#160e0c","#160e0b","#514a42","#251d10",
  "#594733","#b38e73","#a36439","#bc5e1e","#d7691e","#d06215","#cc5b0d","#d65c11",
  "#d35d15","#c9601e","#b66631","#562d11","#1f0000","#461a00","#7e4c27","#824e1e",
  "#d5a865","#caab4e","#bba037","#d7b450","#e5c36a","#d6c47c","#d4c88e","#bdb084",
  "#d5c7a2","#e1d2ab","#e2d0aa","#edd8b9","#edd8bd","#e5cfb7","#cebb9d","#bfaf8b",
  "#b9ac82","#c0b28b","#b4a681","#e3d5b2","#d7c7a5","#d9c9a5","#e7d7b6","#d4c2ac",
  "#756450","#2b1b01","#413118","#705e50","#1f0d00","#84765c","#a09373","#aa9c7f",
  "#8e8461","#625a33","#b1ad80","#a09e6e","#4b4d1e","#272800","#9f9b75","#a69871",
  "#433010","#291808","#433123","#5c4830","#1b0b00","#49420b","#615906","#b4a025",
  "#cbab24","#c69922","#9a6e17","#2d0c00","#492f14","#c3ab6b","#b59e58","#816e43",
  "#291500","#412812","#624b3b","#342218","#0c0000","#0d0409","#282222","#7a745e",
  "#7f7a5c","#353617","#2b3012","#050b00","#5b5f46","#86806a","#8f8466","#aba26b",
  "#cac186","#c0b88a","#2b2501","#2b2606","#c4c1a2","#191a0c","#060600","#11100b",
  "#464241","#262020","#2d2620","#666052","#605a44","#2b250b","#201a02","#544d3a",
  "#352f1f","#635d51","#433c32","#1a1309","#a39b8e","#dacfbb","#d7ccb0","#c9bf9b",
  "#bab28d","#797053","#574f3a","#332a19","#655f47","#aca97e","#6b683b","#b7b295",
  "#1c1701","#bab69d","#cec8b0","#d9d2b8","#d7ceb1","#d5cbb2","#9c988c","#705e48",
  "#9a6435","#92571f","#9d7b4b","#2f1d00","#3d331a","#5c5648","#1b1310","#1b0e08",
  "#503426","#462919","#291009","#26130f","#291e1c","#352a24","#4a3d2d","#9d907f",
  "#160c00","#332b28","#0a0702","#36382b","#969380","#8c7a64","#936a4a","#ad6733",
  "#aa5715","#bd6a26","#d27a33","#c7621e","#be5c1f","#a85428","#733619","#4c2f1d"
 ];
 // Pair luminous inks with deeper pigments for light paper.
 const inks=darkPaper?[
  ['#12efff','#ff35bc','#a07aff','#40ff99','#ffcf25','#ff5853'],
  ['#ffaecb','#a6e5ff','#c7afff','#9bffda','#ffe29e','#ffb399'],
  ['#00e6b0','#73ffa9','#38caff','#6285ff','#c27cff'],
  ['#ff5436','#ff9826','#ffe278','#ff365e','#f36b99']
 ]:[
  ['#005675','#a40063','#4b19af','#006344','#894500','#bc2419'],
  ['#a94e74','#45749a','#78569e','#307a6a','#996025','#af533f'],
  ['#006654','#16753e','#035e8a','#2841a0','#782d94'],
  ['#a72e14','#a34e04','#845011','#ab1039','#982459']
 ];
 s.palette=inks[inkPalette]??(darkPaper?palette.map(color=>{
  const channels=[1,3,5].map(offset=>parseInt(color.slice(offset,offset+2),16));
  return 'rgb('+channels.map(channel=>Math.round(channel*.72+255*.28)).join(',')+')';
 }):palette);
 s.layer??=document.createElement('canvas');
 s.layer.width=c.canvas.width;s.layer.height=c.canvas.height;
 s.ink=s.layer.getContext('2d',{alpha:false});
 s.ink.fillStyle=darkPaper?'#16141c':'#b0a48d';
 s.ink.fillRect(0,0,s.layer.width,s.layer.height);
 s.inkScale=s.layer.width/w*scale;
 s.ink.setTransform(s.inkScale,0,0,s.layer.height/h*scale,0,0);
 s.ink.strokeStyle=darkPaper?'#cbc0c9':'#292026';

 s.ink.lineCap='round';
 s.grid=new Float32Array(cols*rows).fill(NaN);
 s.pointX=new Float32Array(cols*rows);
 s.pointY=new Float32Array(cols*rows);
 s.occupied=[];
 for(let i=0;i<16;i++){
  const x=Math.floor(random()*screenW),y=Math.floor(random()*screenH);
  const cell=y*cols+x;
  if(!Number.isFinite(s.grid[cell]))s.occupied.push(cell);
  s.grid[cell]=random()*Math.PI*2;
  s.pointX[cell]=x+.5;s.pointY[cell]=y+.5;
 }
 s.levels=new Float32Array(bandCount);
 s.cracks=[2,8,14].map(band=>branch(band));
 s.dispose=()=>{s.layer.width=0;};
}
s.ink.lineWidth=(model&8?.90:model&2?.23:.43)*(a.presetParams?.veinWidth??1);
const ink=s.ink;
const dt=Math.min(.05,a.dt??1/60);
const analysisDt=a.analysisDt??dt;
const rms=Math.max(0,a.level??0);
const amplitude=rms>.0001?rms/(rms+.12):0;
const response=amplitude>s.amplitude ? .045 : .12;
s.amplitude+=(amplitude-s.amplitude)*(1-Math.exp(-analysisDt/response));
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const fft=detail??a.spectrum??[];
const hz=(detail?a.detailBinHz:a.binHz)||23.4375;
function bandLevel(band){
 const center=55*Math.pow(240,band/(bandCount-1));
 const first=Math.max(1,Math.round(center*.89/hz));
 const end=Math.min(fft.length,Math.max(first+1,Math.ceil(center*1.12/hz)));
 let peak=0;
 for(let i=first;i<end;i++)peak=Math.max(peak,fft[i]);
 const value=detail?(20*Math.log10(Math.max(peak,1e-7))+80)/58:peak;
 const target=Math.min(1,Math.max(0,value));
 const response=target>s.levels[band] ? .18 : .85;
 s.levels[band]+=(target-s.levels[band])*(1-Math.exp(-analysisDt/response));
}
const washReach=(a.presetParams?.washReach??1);
function advance(q,energy){
 // Bend only new growth, keeping the deposited pigment fixed.
 if(shape===16||shape===64){
  q.travel++;
  // A closed arc meets its own tangent and can pass the angle collision test.
  if(shape===16&&q.travel*Math.abs(q.bend)>=2*Math.PI)return false;
  q.angle+=shape===16?q.bend:energy*.035*Math.sin(q.travel*.04+q.band);
  q.u=Math.cos(q.angle);q.v=Math.sin(q.angle);
 }
 const x=q.x+.42*q.u,y=q.y+.42*q.v;
 if(x<0||y<0||x>=screenW||y>=screenH)return false;
 const cell=Math.floor(y)*cols+Math.floor(x),other=s.grid[cell];
 // Let the new vein cross its own launch cell without replacing the parent.
 if(cell!==q.originCell){
  if(Number.isFinite(other)&&Math.cos(other-q.angle)<(a.presetParams?.perlinBranchSpacing??.9962))return false;
  if(!Number.isFinite(other))s.occupied.push(cell);
  s.grid[cell]=q.angle;
  s.pointX[cell]=x;s.pointY[cell]=y;
  q.originCell=-1;
 }
 // Find the neighboring vein before laying down a translucent wash.
 let reach=.81;
 for(;reach<cols+rows;reach+=.81){
  const rx=x+q.v*reach,ry=y-q.u*reach;
  if(rx<0||ry<0||rx>=screenW||ry>=screenH)break;
  const at=Math.floor(ry)*cols+Math.floor(rx);
  if(at!==cell&&Number.isFinite(s.grid[at]))break;
 }
 q.gain=Math.min(1,Math.max(.01,q.gain+(random()-.5)*.10));
 const extent=reach*Math.sin(Math.sin(q.gain))*washReach/20;
 if(extent>.03){
  // Merge grains closer than a screen pixel and compound their opacity.
  ink.fillStyle=q.pigment;
  const opacity=(.14+.19*energy)*wash*(model&4?1.65:1);
  const samples=Math.min(24,Math.max(1,Math.ceil(extent*s.inkScale*2)));
  for(let i=0;i<samples;i++){
   const first=Math.floor(i*24/samples);
   const last=Math.floor((i+1)*24/samples)-1;
   const f=(first+last)/46;
   const distance=reach*Math.sin(Math.sin(f*q.gain))*washReach/20;
   ink.globalAlpha=1-Math.pow(1-opacity*(1-f),last-first+1);
   ink.fillRect(x+distance*q.v,y-distance*q.u,.48,.48);
  }
 }
 if(inkPalette!==4)ink.strokeStyle=q.pigment;
 ink.globalAlpha=.72;
 ink.beginPath();ink.moveTo(q.x,q.y);ink.lineTo(x,y);ink.stroke();
 q.x=x;q.y=y;
 return true;
}
// Switch on accents, leaving enough time to read each shape at high tempos.
if(mixed){
 const accent=(a.rhythm?.beatPulse??0)>.32||(a.rhythm?.onset??0)>.16;
 if(amplitude>0){
  s.modeAge+=analysisDt;
  if(accent&&!s.accent&&s.modeAge>=2){
   s.modeAge=0;
   shape=s.mixedShape=({0:16,16:32,32:64,64:0})[shape];
   for(const q of s.cracks){
    q.travel=0;
    if(shape===32){
     q.angle=Math.round(q.angle*3/Math.PI)*Math.PI/3;
     q.u=Math.cos(q.angle);q.v=Math.sin(q.angle);
     // Allow the turn to leave its own cell without colliding with the old tangent.
     q.originCell=Math.floor(q.y)*cols+Math.floor(q.x);
    }
   }
  }
 }
 s.accent=accent;
}
for(let band=0;band<bandCount;band++)bandLevel(band);
if(amplitude>0){
 // Stop excess tips immediately without touching the painted layer.
 if(s.cracks.length>maxCracks)s.cracks.length=maxCracks;
 // A shared clock prevents cascades when many tips collide at once.
 if(s.cracks.length<maxCracks){
  s.branchCredit+=dt*branchRate;
  while(s.branchCredit>=1&&s.cracks.length<maxCracks){
   s.branchCredit--;
   s.cracks.push(branch(Math.floor(random()*bandCount)));
  }
 }else s.branchCredit=0;
 // Give the first veins enough travel to read against the bare sheet.
 // Fade back to the ordinary growth rate as the network starts to branch.
 const openingAge=s.opening??2.6;
 const opening=1+1.30*(1-openingAge/2.6)**2;
 s.opening=Math.min(2.6,openingAge+dt);
 const count=s.cracks.length;
 for(let j=0;j<count;j++){
  const q=s.cracks[j],bandEnergy=s.levels[q.band];
  const energy=s.amplitude*(.25+.75*bandEnergy);
  q.credit+=dt*100*energy*growth*opening;
  while(q.credit>=1){
   q.credit--;
   if(advance(q,energy))continue;
   place(q);
  }
 }
}
c.drawImage(s.layer,0,0,w,h);
