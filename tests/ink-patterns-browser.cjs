// With ./dev.sh running, verify actual Canvas pixels under changing pressure.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    const page=await browser.newPage();
    await page.goto('http://localhost:7777/tests/mosaic-gallery.html');
    for(const mode of [2,4]){
      const result=await page.evaluate(mode=>{
        const sheet=createInkSheet(320,180,3881873095,mode);
        const {canvas}=sheet,ctx=canvas.getContext('2d');
        const pixels=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const spectrum=new Float32Array(512);
        let prev=pixels(),activeFrames=0,lightened=0,silentChanges=0;
        for(let n=0;n<300;n++){
          const silent=n>=85&&n<103||n>=286;
          spectrum.fill(0);
          if(!silent)for(const k of [2,4,9,20,44,94,200])spectrum[k]=n%18<8?.96:.12;
          sheet.advance({spectrum,binHz:46.875,dt:1/30,presetParams:{model:mode===2?1088:4160}},1,n%2===0);
          const next=pixels();
          let changed=false;
          for(let i=0;i<prev.length;i+=4){
            if(next[i]<prev[i])changed=true;
            if(next[i]>prev[i])lightened++;
            if(silent&&next[i]!==prev[i])silentChanges++;
          }
          if(changed)activeFrames++;
          prev=next;
        }
        return {activeFrames,lightened,silentChanges};
      },mode);
      assert.equal(result.lightened,0);
      assert.equal(result.silentChanges,0);
      assert.ok(result.activeFrames>255);
      console.log(mode,result);
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
