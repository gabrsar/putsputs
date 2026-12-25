// With ./dev.sh running, verify the actual ink through several rounds of reuse.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    const page=await browser.newPage();
    await page.goto('http://localhost:7777/tests/mosaic-gallery.html');
    // Compare the paper visible through the same strokes with and without
    // a denser bed for white marks. Use a fixed hand and the real canvas.
    const grounds=await page.evaluate(()=>{
      function swatch(ground,underprint){
        const paper=document.createElement('canvas');
        paper.width=256;paper.height=144;
        const ctx=paper.getContext('2d');
        ctx.fillStyle='white';ctx.fillRect(0,0,256,144);
        const style={shape:'wash',ground,underprint,width:21};
        let seed=1337;
        const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        for(let i=0;i<9;i++){
          const v=(i+.5)/9;
          const run=inkRun(inkGuide(style,null,-16,272,v*144,16,v,random),0,1);
          Object.assign(run,{gap:16,nib:'broad',v,phase:i,flex:0,dab:0,noise:i*3781});
          for(let j=1;j<=12;j++)inkBrush(ctx,style,run,inkSegment(run,j/12,.84),.62,1);
        }
        const pixels=ctx.getImageData(0,0,256,144).data;
        let sum=0,dark=0,light=0;
        for(let i=0;i<pixels.length;i+=4){
          sum+=pixels[i];
          if(pixels[i]<50)dark++;
          if(pixels[i]>100)light++;
        }
        return {mean:sum/(256*144),dark,light};
      }
      return inkGrounds.map(g=>[g,swatch(g,false),swatch(g,true)]);
    });
    for(const [name,fill,bed] of grounds){
      assert.ok(fill.dark>12000&&fill.light>100,name+' leaves an uneven black stroke');
      assert.ok(bed.mean>0&&bed.mean<fill.mean,name+' preserves contrast for white lines');
    }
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
      if(mode===2){
        // The first eligible lottery draw wins for this seed. Test a real
        // sheet through the wipe, including silence and the first new lines.
        const wipe=await page.evaluate(mode=>{
          const width=mode===2?280:160,height=mode===2?160:280;
          const sheet=createInkSheet(width,height,941,mode);
          const ctx=sheet.canvas.getContext('2d',{willReadFrequently:true});
          const pixels=()=>ctx.getImageData(0,0,sheet.canvas.width,sheet.canvas.height).data;
          const spectrum=new Float32Array(512).fill(.65);
          const tick=()=>sheet.advance({spectrum,dt:.1,binHz:46.875},3);
          let progress=0,steps=0,paused=false,changedInSilence=false;
          const original=inkErase;
          inkErase=(ctx,eraser,t)=>{steps++;progress=t;original(ctx,eraser,t)};
          try{
            for(let i=0;i<1100&&progress===0;i++)tick();
            if(!progress)throw Error('No wipe on a mature page');
            const count=()=>pixels().reduce((n,v,i)=>n+Number(i%4===0&&v<255),0);
            const before=count();
            let last=before,increases=0;
            for(let i=0;i<160&&progress<1;i++){
              if(!paused&&progress>.38){
                paused=true;
                const still=pixels();
                spectrum.fill(0);
                for(let i=0;i<14;i++)tick();
                changedInSilence=pixels().some((v,i)=>v!==still[i]);
                spectrum.fill(.65);
              }
              tick();
              const now=count();
              if(now>last)increases++;
              last=now;
            }
            for(let i=0;i<4;i++)tick();
            return {before,last,steps,paused,changedInSilence,increases,after:count()};
          }finally{inkErase=original}
        },mode);
        console.log('Eraser',mode,wipe);
        assert.ok(wipe.before>500&&wipe.after>0&&wipe.steps>30&&wipe.steps<160);
        assert.ok(wipe.paused&&!wipe.changedInSilence);
        assert.equal(wipe.increases,0);
        assert.equal(wipe.last,0);
      }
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
      if(mode===2)assert.ok(result.renewed>1000&&result.rubs>0);
      else assert.equal(result.rubs,0);
      assert.ok(result.largest<.2);
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
