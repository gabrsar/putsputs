// Test contact on a small real Canvas without a player, network, or audio.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage();
  for(const name of ['atelier-studio','atelier-material'])await page.addScriptTag({path:require.resolve('../'+name+'.js')});
  const {rub,wet,dry,parts,directional,texture}=await page.evaluate(()=>{
   const surface=style=>PutsAtelierPaint.surface({w:240,h:128,style},1768);
   const sheet=surface('sfumato'),g=sheet.paper;
   const value=(x,y)=>g.getImageData(x,y,1,1).data[0];
   const erase=PutsAtelier.graphiteRub({paper:g,isPainted:(x,y)=>x>=127&&y>=62});
   g.fillStyle='#222';g.fillRect(115,0,10,128);g.fillRect(0,60,240,9);
   erase(120,64,24,24,.2,.91);
   const rub=[value(120,64),value(120,54),value(110,64),value(130,64),value(120,27)];
   function crossing(time,steps,flip=false,style='impasto'){
    const s=surface(style);s.begin();
    const a={x:100,y:48,L:78,D:36,bend:0,dx:0,dy:1,alpha:1,seed:11,
     color:[250,194,36],flat:true,dry:.01};
    const b={x:120,y:79,L:204,D:29,bend:0,dx:flip?-1:1,dy:0,alpha:.92,seed:7,
     color:[20,54,170],flat:true,dry:.06};
    s.paint(a,1,10);
    for(let k=1;k<=steps;k++)s.paint(b,k/steps,time);
    s.flush();
    const band=x=>{
     let n=0;
     for(let i=x;i<x+5;i++)for(let j=68;j<79;j++)n+=s.sample(i,j)[0];
     return n/55;
    };
    return {near:band(120),far:band(194),opposite:band(72),picked:s.stats.pickup,
     pixels:s.paper.canvas.toDataURL()};
   }
   // A flat patch isolates the travelling finish from pigment mixing.
   function drying(force,color,style='impasto'){
    const s=surface(style);
    s.paper.fillStyle='rgb('+color+')';s.paper.fillRect(0,0,240,128);s.begin();
    const m={x:120,y:64,L:200,D:40,bend:0,dx:1,dy:0,alpha:1,seed:4,color};
    const band=x=>{
     const data=s.paper.getImageData(x,50,40,28).data;
     let sum=0,peak=0;
     for(let i=0;i<data.length;i+=4){sum+=data[i];peak=Math.max(peak,data[i])}
     return [sum/1120,peak];
    };
    s.contact(0,force,1);s.paint(m,.5,1);s.flush();
    s.contact(3,force,1);s.paint(m,1,4);s.flush();
    const old=band(40),fresh=band(160),still=s.paper.canvas.toDataURL();
    s.flush();
    if(still!==s.paper.canvas.toDataURL())throw Error('finish drifted while paused');
    s.contact(8.1,0,1);s.flush();
    const dry=s.paper.getImageData(0,0,240,128).data;
    for(let y=0;y<128;y++)for(let x=0;x<240;x++){
     const rgb=s.sample(x,y);
     if(rgb.some((v,k)=>v!==dry[(y*240+x)*4+k]))throw Error('residual wet pigment');
    }
    return {old,fresh};
   }
   const light=[231,179,68],strong=drying(1,light),quiet=drying(0,light);
   if(strong.fresh[0]+6>=strong.old[0]||strong.old[0]>=quiet.old[0]||strong.fresh[0]<195)
    throw Error('missing travelling or musical contrast');
   if(drying(1,[14,28,59]).fresh[1]<170)throw Error('missing dark paint reflection');
   // Compare a subpixel translation of the same thin diagonal. Total
   // coverage should barely change and the edge must retain intermediate
   // samples rather than alternating between empty and opaque pixels.
   function bristleStroke(D,shift){
    const s=surface('impasto'),g=s.paper;
    g.fillStyle='#fff';g.fillRect(0,0,240,128);s.begin();
    const m={x:120,y:64+shift,L:172,D,bend:0,dx:.92,dy:Math.sqrt(1-.92**2),
     alpha:1,seed:42,color:[34,44,67],flat:true};
    s.paint(m,1,10);s.flush();
    const pixels=g.getImageData(0,0,240,128).data;
    let mass=0,half=0;
    for(let i=0;i<pixels.length;i+=4){
     const c=255-pixels[i];mass+=c;
     if(c>18&&c<150)half++;
    }
    return {mass,half,bundles:m.bundles};
   }
   const fine=bristleStroke(1.2,0),translated=bristleStroke(1.2,.35);
   const broad=bristleStroke(28,0);
   if(fine.bundles<=broad.bundles||broad.mass<=12*fine.mass)
    throw Error('brush width did not change with the stroke');
   if(fine.half<120||Math.abs(translated.mass/fine.mass-1)>.08)
    throw Error('thin stroke aliases across subpixels');
   const wet=crossing(11,1),parts=crossing(11,43),dry=crossing(36,1);
   const directional=crossing(11,1,true);
   const texture=wet.pixels!==crossing(11,1,false,'panel').pixels;
   const equal=parts.pixels===wet.pixels;
   for(const v of [wet,dry,directional])delete v.pixels;
   // With a wide stage the first corner is still on the paper. A
   // shadow running across the full backdrop would darken this strip.
   const display=document.createElement('canvas');
   display.width=480;display.height=128;
   const stage=display.getContext('2d',{willReadFrequently:true});
   function fold(t,reduced=false){
    stage.fillStyle='#fff';stage.fillRect(0,0,480,128);
    PutsAtelierPaint.turnPage(stage,480,128,sheet,t,reduced);
    return display.toDataURL();
   }
   const first=fold(0),last=fold(1);
   if(first===last||fold(.4,true)!==first||fold(.6,true)!==last)
    throw Error('reduced page turn');
   if(fold(.5)===first||fold(.5)===last)throw Error('missing page fold');
   fold(.05);
   if(stage.getImageData(368,0,112,128).data.some(v=>v!==255))
    throw Error('shadow escaped the page');
   return {rub,wet,dry,parts:equal,directional,texture};
  });
  assert.ok(rub.slice(0,3).every(v=>v>86),'both crossing pencil lines must lift');
  assert.deepEqual(rub.slice(3),[34,34],'protected paint and paper outside the tool');
  assert.ok(wet.near>dry.near+8&&wet.picked>0&&dry.picked===0,'pick up only mobile colour');
  assert.ok(wet.near-wet.far>8&&directional.opposite>wet.opposite+5,'direction and depletion');
  assert.ok(parts,'the same motion split over 43 frames changed the pigment');
  assert.ok(texture,'different supports gave identical pixels');
  console.log({rub,wet,dry,directional,parts,texture});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
