// ./dev.sh && node tests/aurum-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  await page.goto('http://localhost:7777/?preset=aurum-vivo&preset-seed=1337');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.aurum?.frames>2);
  const result=await page.evaluate(async()=>{
   const code=await (await fetch('/presets/aurum-vivo.js')).text();
   const draw=new Function('p','a','s',code),s={},p={width:256,height:144};
   function frame(time,frequency){
    draw(p,{analysisTime:time,analysisDt:1/60,dt:0,time:1,seed:1337,
     energy:(lo,hi)=>frequency>=lo&&frequency<hi?.9:0,directWebGL:true,presentWebGL(){}},s);
   }
   frame(0,0);frame(.02,4200);
   const z=s.aurum,high=z.bands.slice(),silent=z.waves.length;
   frame(.04,100);
   const launch=z.waves.map(w=>w.now);
   frame(.24,0);const from=z.front.slice(0,3);
   frame(.74,0);const travel=Math.hypot(...from.map((x,i)=>x-z.front[i]));
   const global=z.waves.find(w=>w.large);
   const arrivals=global?.paths.filter(([id])=>id<z.trees.length).length;
   frame(20,0);
   const result={high,silent,launch,travel,arrivals,trees:z.trees.length,bridges:z.roads.length,
    expired:z.waves.length,error:z.gl.getError()};
   s.dispose();return result;
  });
  console.log(result);
  assert.equal(result.silent,0);
  assert.ok(result.high[4]>.3&&result.high[1]===0);
  assert.equal(result.launch[0],.04);
  assert.ok(result.travel>9&&result.travel<14);
  assert.equal(result.arrivals,result.trees);
  assert.equal(result.expired,0);
  assert.equal(result.error,0);
  for(const [key,mode] of [['g',2],['w',1],['r',0]]){
   await page.keyboard.press(key);
   await page.waitForFunction(m=>state.aurum.mode===m,mode,{timeout:2500});
  }
 }finally{await browser.close();}
})();
