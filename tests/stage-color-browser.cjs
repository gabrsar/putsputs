// bash dev.sh, then node tests/stage-color-browser.cjs
// Test extended canvas payloads, never infer the physical panel from a screenshot.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:450}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/INVALID_|GL_INVALID|GPUValidationError/.test(m.text()))errors.push(m.text())});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{
   // Simulate a display change, but keep real GPU capabilities.
   const match=window.matchMedia.bind(window);
   window.screenRange={matches:false};
   window.matchMedia=q=>q==='(dynamic-range: high)'?screenRange:match(q);
  });
  await page.goto(url+'?preset=shader-opal');
  await page.waitForFunction(()=>typeof drawCode==='function'&&StageColor.diagnostics().internal==='RGBA16F');
  await page.evaluate(()=>{$('watch-script').checked=false;$('demo').click()});
  // An opaque base plus overlapping light quads must remain opaque even
  // when the backing store does not clamp alpha to the normalized range.
  const bridges=await page.evaluate(async()=>{
   const source=await (await fetch('presets/motion-study-15.frag')).text();
   const shader=ShaderStudio.compile(source),host={width:320,height:200};
   const results=[];
   try{
    for(const [model,coil,period] of [[0,0,28],[1,1,28],[1,0,21]])for(const colorOutput of [1,2,3]){
     shader.set(shader.sliders.find(s=>s.name==='trackCoil'),coil);
     shader.set(shader.sliders.find(s=>s.name==='trackPeriod2'),period);
     const frame={shaderScale:1,shaderTier:3,directWebGL:true,dt:.04,time:3,colorOutput,
      level:.7,bass:.6,mid:.3,treble:.2,spectrum:new Float32Array(512),presetParams:{model}};
     frame.presentWebGL=c=>{
      const gl=c.getContext('webgl2'),fp=gl.getParameter(gl.RED_BITS)===16;
      const pixels=new (fp?Float32Array:Uint8Array)(c.width*c.height*4);
      gl.readPixels(0,0,c.width,c.height,gl.RGBA,fp?gl.FLOAT:gl.UNSIGNED_BYTE,pixels);
      const max=fp?1:255;
      let lit=0;
      for(let i=0;i<pixels.length;i+=4){
       const peak=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
       if(pixels[i+3]!==max||!(peak<=max))throw Error('Invalid bridge output '+[model,colorOutput,peak,pixels[i+3]]);
       if(peak>.7*max)lit++;
      }
      results.push({model,colorOutput,fp,lit,error:gl.getError()});
     };
     shader.draw(host,frame);
    }
   }finally{shader.dispose();}
   return results;
  });
  for(const frame of bridges)assert(frame.lit>0&&frame.error===0,JSON.stringify(frame));
  const probe=await page.evaluate(()=>{
   const src=`#version 300 es
precision highp float;
out vec4 pixel;
uniform vec3 iResolution;
void main(){
 float x=floor(gl_FragCoord.x);
 // Exact black, white, a near-black ramp and a superwhite emitter.
 if(x<2.){pixel=vec4(vec3(x),1.);return;}
 pixel=vec4(vec3(x>=1023.?2.:.06*(x-2.)/1021.),1.);
}`;
   const shader=ShaderStudio.compile(src),host={width:1024,height:64};
   const a={shaderScale:1,shaderTier:3,directWebGL:true,dt:0,time:0};
   const measure=(output,budget)=>{
    let data,fp;
    a.renderBudgetBytes=budget;a.colorOutput=output;
    a.presentWebGL=c=>{
     const gl=c.getContext('webgl2');
     fp=gl.getParameter(gl.RED_BITS)===16;
     data=fp?new Float32Array(c.width*c.height*4):new Uint8Array(c.width*c.height*4);
     gl.readPixels(0,0,c.width,c.height,gl.RGBA,fp?gl.FLOAT:gl.UNSIGNED_BYTE,data);
     if(gl.getError())throw Error('Unexpected GL error');
    };
    shader.draw(host,a);
    const scale=fp?1:255;
    let error=0;
    for(let x=2;x<1023;x++){
     let col=0;
     for(let y=0;y<64;y++)col+=data[(x+1024*y)*4]/scale;
     error+=Math.abs(col/64-.06*(x-2)/1021);
    }
    return {fp,black:data[0],white:data[4]/scale,peak:data[4092]/scale,mae:error/1021};
   };
   try{
    const compat=measure(4),sdr=measure(1),hdr=measure(3),limited=measure(3,1024),high=measure(2),back=measure(1);
    return {compat,sdr,hdr,limited,high,back};
   }finally{shader.dispose();}
  });
  for(const row of Object.values(probe)){assert.equal(row.black,0);assert.equal(row.white,1);}
  assert(probe.sdr.mae<probe.compat.mae*.25);
  assert.equal(probe.limited.fp,false);assert.deepEqual(probe.back,probe.sdr);
  if(probe.hdr.fp){assert(probe.hdr.peak>1&&probe.hdr.peak<1.66);assert.equal(probe.high.peak,1);}
  console.log('Ramp MAE (8-bit units)',probe.compat.mae*255,probe.sdr.mae*255,'peak',probe.hdr.peak);
  await page.evaluate(()=>screenRange.matches=true);
  await page.waitForFunction(()=>{const d=StageColor.diagnostics();return d.extended||d.reason&&!['probing','outside shared output','SDR override, budget or format'].includes(d.reason)});
  const status=await page.evaluate(()=>StageColor.diagnostics());
  if(status.extended){
   assert.equal(status.buffer,'RGBA16F');assert.equal(status.dither,false);
   await page.setViewportSize({width:720,height:405});
   await page.waitForFunction(()=>document.querySelector('.direct-webgl-stage')?.width===720);
   await page.evaluate(()=>presetLibrary.load('file:presets/shader-laser.js'));
   await page.waitForFunction(()=>drawCode.analyticsPreset.endsWith('/shader-laser.js')&&!visualTransition.active&&StageColor.diagnostics().extended);
   const peak=await page.evaluate(()=>new Promise(resolve=>{
    // Sample during presentation, before the compositor retires the swap chain.
    const original=a.presentWebGL;
    a.presentWebGL=(src,...rest)=>{
     original(src,...rest);a.presentWebGL=original;
     const canvas=document.querySelector('.direct-webgl-stage');
     const ctx=canvas.getContext('webgpu'),{device}=ctx.getConfiguration();
     const bytesPerRow=Math.ceil(canvas.width*8/256)*256;
     const buffer=device.createBuffer({size:bytesPerRow*canvas.height,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
     const enc=device.createCommandEncoder();
     enc.copyTextureToBuffer({texture:ctx.getCurrentTexture()},{buffer,bytesPerRow},[canvas.width,canvas.height]);
     device.queue.submit([enc.finish()]);
     buffer.mapAsync(GPUMapMode.READ).then(()=>{
      const data=new Float16Array(buffer.getMappedRange());
      let peak=0;for(let j=0;j<data.length;j++)if(j%4!==3)peak=Math.max(peak,data[j]);
      buffer.destroy();resolve(peak);
     });
    };
   }));
   console.log('Extended canvas peak',peak);
   assert(peak>1);
  }else console.log('HDR unavailable',status.reason);
  await page.evaluate(()=>screenRange.matches=false);
  await page.waitForFunction(()=>!StageColor.diagnostics().extended&&document.querySelectorAll('.direct-webgl-stage').length===1);
  // Drop the local stage context, exercise the live recovery and its next resize.
  await page.goto(url+'?preset=motion-study-05&renderer=webgl&color=float');
  await page.waitForFunction(()=>document.querySelector('.direct-webgl-stage'));
  const loss=await page.evaluate(()=>{
   const c=window.previousStage=document.querySelector('.direct-webgl-stage');
   const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');
   ext?.loseContext();return !!ext;
  });
  if(loss)await page.waitForFunction(()=>{
   const next=document.querySelector('.direct-webgl-stage');
   return next&&next!==previousStage&&!next.getContext('webgl2').isContextLost();
  });
  await page.setViewportSize({width:640,height:360});
  await page.waitForFunction(()=>document.querySelector('.direct-webgl-stage')?.width===640);
  // The intro can mask a detached p5 canvas even while its pixels keep changing.
  await page.goto(url+'?preset=kaleido-liquid&color=float');
  await page.waitForFunction(()=>window.avsP5?.frameCount>5);
  const output=page.locator('#stage > canvas:visible');
  assert.equal(await output.count(),1);
  assert(await output.evaluate(canvas=>canvas===window.avsP5.canvas));
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
