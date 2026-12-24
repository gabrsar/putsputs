// With ./dev.sh running, verify the actual ink through several rounds of reuse.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    const page=await browser.newPage();
    await page.goto('http://localhost:7777/tests/mosaic-gallery.html');
    // Red and blue paper share one fixed green value. A white eraser or
    // black underpainting would immediately corrupt that channel.
    const drag=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=140;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='rgb(215,70,35)';ctx.fillRect(0,0,70,140);
      ctx.fillStyle='rgb(35,70,215)';ctx.fillRect(70,0,70,140);
      const paper=document.createElement('canvas');
      paper.width=paper.height=140;
      paper.getContext('2d').drawImage(canvas,0,0);
      const stage={...inkBlur,sample:{paper,radius:0,scale:1}};
      inkRub(ctx,stage,{dab:0},[[42,70],[104,70]],.8);
      const pixel=(x,y)=>[...ctx.getImageData(x,y,1,1).data];
      return [pixel(78,70),pixel(78,12)];
    });
    assert.ok(drag[0][0]>100&&Math.abs(drag[0][1]-70)<3);
    assert.deepEqual(drag[1],[35,70,215,255]);
    for(const mode of [2,4]){
      const result=await page.evaluate(mode=>{
        const sheet=createInkSheet(320,180,3881873095,mode);
        const {canvas}=sheet,ctx=canvas.getContext('2d');
        const {width,height}=canvas;
        const pixels=c=>c.getImageData(0,0,width,height).data;
        const spectrum=new Float32Array(512);
        // Only a white stroke or a rubbing tool may lighten old ink. Record
        // their actual footprints independently of the drawing's slot masks.
        const mask=document.createElement('canvas');
        mask.width=width;mask.height=height;
        const tip=mask.getContext('2d',{willReadFrequently:true});
        tip.lineCap=tip.lineJoin='round';
        const stroke=ctx.stroke.bind(ctx),blit=ctx.drawImage.bind(ctx);
        let path,rubs=0;
        for(const method of ['beginPath','moveTo','lineTo','arc']){
          const draw=ctx[method].bind(ctx);
          ctx[method]=(...args)=>{
            if(method==='beginPath')path=new Path2D();
            else path[method](...args);
            draw(...args);
          };
        }
        ctx.stroke=()=>{
          if(ctx.strokeStyle==='#ffffff'){
            tip.setTransform(ctx.getTransform());
            // Allow one antialiased pixel on either edge of the stroke.
            tip.lineWidth=ctx.lineWidth+2.5/Math.hypot(ctx.getTransform().a,ctx.getTransform().b);
            tip.stroke(path);
          }
          stroke();
        };
        ctx.drawImage=(...args)=>{
          tip.setTransform(ctx.getTransform());
          tip.fill(path);tip.lineWidth=2.5/Math.hypot(ctx.getTransform().a,ctx.getTransform().b);tip.stroke(path);
          rubs++;
          blit(...args);
        };
        let prev=pixels(ctx),activeFrames=0,outside=0,silentChanges=0,renewed=0,largest=0;
        for(let n=0;n<1200;n++){
          tip.resetTransform();tip.clearRect(0,0,width,height);
          const silent=n>=85&&n<103||n>=880&&n<912||n>=1186;
          spectrum.fill(0);
          if(!silent)for(const k of [2,4,9,20,44,94,200])spectrum[k]=n%18<8?.96:.12;
          const effects=n>870?131072|262144:0;
          sheet.advance({spectrum,binHz:46.875,dt:1/15,presetParams:{model:(mode===2?1088:4160)|effects}},2.5,n%2===0);
          const next=pixels(ctx),touch=pixels(tip);
          let changed=0;
          for(let i=0;i<prev.length;i+=4){
            if(next[i]===prev[i])continue;
            changed++;
            if(silent)silentChanges++;
            if(next[i]>prev[i]){
              if(!touch[i+3])outside++;
              if(n>500)renewed++;
            }
          }
          if(changed)activeFrames++;
          largest=Math.max(largest,changed/(width*height));
          prev=next;
        }
        return {activeFrames,outside,silentChanges,renewed,largest,rubs};
      },mode);
      console.log(mode,result);
      assert.equal(result.outside,0);
      assert.equal(result.silentChanges,0);
      assert.ok(result.activeFrames>1100);
      assert.ok(result.renewed>1000&&result.rubs>0);
      assert.ok(result.largest<.2);
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
