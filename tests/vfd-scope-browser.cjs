const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage();
  await page.goto('http://localhost:7777/tests/vfd.html');
  const result=await page.evaluate(()=>{
   p.width=960;p.height=540;
   key='scope';
   a.presetParams={tubeSDR:1,tubeProfile:0,tubeVibration:0,tubeGlass:0,tubeAge:0};
   a.audioMode='silence';
   a.detailMagnitude.fill(0);
   a.stereo=null;
   a.analysisTime=0;
   const mono=Float32Array.from({length:256},(_,i)=>.28*Math.sin(i*Math.PI/32));
   const inverted=mono.map(value=>-value);
   function frame(dt){
    a.analysisDt=a.dt=dt;
    a.analysisTime+=dt;
    draw();
    const gl=s.renderer.gl,pixels=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError())throw Error('Scope render failed');
    return pixels;
   }
   const baseline=frame(0);
   const center=s.renderer.pick(.5,.5);
   const step=s.renderer.pick(.5+1/p.width,.5)[0]-center[0];
   function change(pixels,x,y,radius=1){
    const px=Math.round(p.width/2+(x-center[0])/step-.5);
    const py=p.height-1-Math.round(p.height/2+(y-center[1])/step-.5);
    let peak=0;
    for(let dy=-radius;dy<=radius;dy++){
     for(let dx=-radius;dx<=radius;dx++){
      const i=((py+dy)*p.width+px+dx)*4+1;
      peak=Math.max(peak,pixels[i]-baseline[i]);
     }
    }
    return peak;
   }
   const vertical=pixels=>change(pixels,260,223);
   const horizontal=pixels=>change(pixels,310,270);
   a.audioMode='demo';a.waveform=mono;
   function pair(l,r){
    a.stereo={available:true,left:{waveform:l},right:{waveform:r}};
    return frame(1/60);
   }
   const timeFrame=frame(1/60);
   const inPhase=pair(mono,mono);
   const stereoFrame=pair(mono,inverted);
   // Switch the camera's atlas without feeding in another waveform.
   a.presetParams.tubeInspect=1;frame(0);
   a.presetParams.tubeInspect=0;
   const afterCamera=frame(0);
   a.audioMode='silence';
   const afterglow=frame(.065);
   const expired=frame(.9);
   a.audioMode='demo';a.stereo=null;a.waveform=new Float32Array(256);
   const zero=frame(1/60);
   function decayAt(rate,persistence){
    a.presetParams.tubePersistence=persistence;
    pair(mono,mono);
    a.audioMode='silence';
    let pixels;
    for(let i=0;i<rate/10;i++)pixels=frame(1/rate);
    a.audioMode='demo';
    return vertical(pixels);
   }
   function fresh(l,r){
    a.audioMode='silence';frame(1);
    a.audioMode='live';
    return pair(l,r);
   }
   const silent=new Float32Array(256);
   const left=fresh(mono,silent),right=fresh(silent,mono);
   const quiet=mono.map(x=>x*.06);
   const faint=fresh(quiet,quiet);
   const loud=mono.map(x=>x/.28),quadrature=loud.map((_,i)=>Math.cos(i*Math.PI/32));
   const circle=fresh(loud,quadrature);
   const ellipse=fresh(loud,loud.map((x,i)=>.6*x+.8*quadrature[i]));
   // The vertical and horizontal radii of the ellipse are in a 2:1 ratio.
   // Clipping individual samples to the rim would lengthen the short axis.
   const invalid=fresh(mono.map(()=>NaN),mono);
   const timePeak=pixels=>change(pixels,148,245,6);
   return {time:timePeak(timeFrame),cleared:timePeak(inPhase),
    left:change(left,205,215),leftOpposite:change(left,315,215),
    right:change(right,315,215),rightOpposite:change(right,205,215),
    quiet:change(faint,260,160),invalid:change(invalid,260,270),
    circle:[change(circle,260,127,3),change(circle,403,270,3),change(circle,260,270)],
    ellipse:[change(ellipse,260,127,3),change(ellipse,332,270,3),change(ellipse,390,270,3)],
    inPhase:vertical(inPhase),inPhaseHorizontal:horizontal(inPhase),
    halo:change(inPhase,266,223),stereo:horizontal(stereoFrame),
    old:vertical(stereoFrame),afterCamera:vertical(afterCamera),afterglow:vertical(afterglow),
    expired:vertical(expired),zero:change(zero,260,270),
    slow:decayAt(30,1),fast:decayAt(120,1),long:decayAt(30,2)};
  });
  console.log(result);
  assert(result.time>50&&result.cleared<3);
  assert(result.left>50&&result.leftOpposite<3&&result.right>50&&result.rightOpposite<3);
  assert(result.quiet>50&&result.invalid<3);
  for(const [vertical,horizontal,empty] of [result.circle,result.ellipse]){
   assert(vertical>50&&horizontal>50&&empty<3);
  }
  assert(result.inPhase>70&&result.inPhaseHorizontal<3&&result.halo<3);
  assert(result.stereo>45&&result.old>result.inPhase*.78);
  assert(Math.abs(result.afterCamera-result.old)<3);
  assert(result.afterglow>15&&result.afterglow<result.old*.85);
  assert(result.expired<4&&result.zero<2);
  assert(Math.abs(result.slow-result.fast)<2&&result.long>result.slow+10);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
