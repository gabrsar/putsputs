// Compare seeded frames against the last committed JS presets. Run before
// committing, from the project root, while make dev is active.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('fs'),cp=require('child_process');
const url='http://localhost:7777/';
fs.mkdirSync('.dev/performance',{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
 const page=await b.newPage({viewport:{width:960,height:540}});
 await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
 // The merged fire preset uses the native host. Load a p5 canvas for comparisons.
 await page.goto(url+'?preset=kaleido-glass');
 await page.waitForFunction(()=>typeof sketch!=='undefined'&&sketch?.noise&&drawCode);
 await page.evaluate(async()=>{sketch.noLoop();await PresetDependencies.load('Wireframe.draw()');});
 for(const name of ['terrain-history','avs-dot-plane','shader-fire','polarizer-film','analog-rhythm','wireframe-orbital']){
 const file='presets/'+name+'.js';
 const base=cp.execFileSync('git',['show','HEAD:'+file],{encoding:'utf8'}),now=fs.readFileSync(file,'utf8');
 const other=name==='wireframe-orbital'?cp.execFileSync('git',['show','HEAD:wireframe.js'],{encoding:'utf8'}):null;
 for(const model of (name==='terrain-history'?[0,8,2]:name==='avs-dot-plane'?[0,2,4,8]:[0])){
 const result=await page.evaluate(({base,now,name,model,other})=>{
  const p=sketch;
  const rand=Math.random;
  function render(code,prior){
   let seed=42;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const draw=new Function('p','a','s','Wireframe',code),s={};
   const wire=other&&prior?new Function(other+';return Wireframe')():Wireframe;
   const groups=Array.from({length:16},(_,i)=>({low:25*1.5**i,high:25*1.5**(i+1),enabled:true,db:-48+12*Math.cos(i),level:.5}));
   const signal={...a,groups,visualHistory:[],rhythm:{energy:.6,speed:1},music:{energy:.6},input:{crestDb:6},analysisDt:1/30,dt:1/30,
   rand:(lo=0,hi=1)=>lo+Math.random()*(hi-lo),seed:1337,level:.5,bass:.6,mid:.3,treble:.5,stereo:{available:false},
   mouse:{inside:false},keyboard:{pressed:()=>false},spectrum:new Float32Array(1024).fill(.4),waveform:new Float32Array(2048),directWebGL:false,
   shaderScale:1,renderScale:1,shaderTier:3,presetParams:{model,terrainMode:model}};
   p.noiseSeed(1337);p.randomSeed(1337);p.push();p.clear();
   for(let i=0;i<5;i++){
    signal.time=signal.analysisTime=3+i/30;
    p.push();draw(p,signal,s,wire);p.pop();
   }
   const bytes=p.drawingContext.getImageData(0,0,p.canvas.width,p.canvas.height).data;
   const data={bytes,stats:s.renderStats,batch:!!s.batch,png:p.canvas.toDataURL()};
   s.dispose?.();p.pop();return data;
  }
  try{
   const x=render(base,true),y=render(now,false);let sum=0,over=0,bright=0;
   for(let i=0;i<x.bytes.length;i++){if(i%4===3)continue;const delta=Math.abs(x.bytes[i]-y.bytes[i]);sum+=delta;if(delta>12)over++;bright+=y.bytes[i];}
   const n=x.bytes.length*.75;
   return {mean:sum/n,over:over/n,brightness:bright/n,prior:x.stats,current:y.stats,batch:y.batch,before:x.png,after:y.png};
  }finally{Math.random=rand}
 },{base,now,name,model,other});
 const {before,after,...stats}=result;
 console.log(name,model,stats);
 if(name==='avs-dot-plane'&&(model===0||model===2))assert.equal(stats.batch,true);
 if(name==='terrain-history')assert.ok(stats.current.uploadBytes<=stats.prior.uploadBytes);
 assert.ok(stats.brightness>1);
 if(stats.mean>1){console.error('Review RGB difference',name,model);process.exitCode=1;}
 for(const [k,v]of Object.entries({before,after}))fs.writeFileSync('.dev/performance/'+name+model+k+'.png',Buffer.from(v.split(',')[1],'base64'));
 }
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
