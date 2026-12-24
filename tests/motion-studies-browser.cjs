// Run against ./dev.sh. The gallery displays one-based study numbers.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try {
    const page = await browser.newPage({locale:'en-US',viewport:{width:1280,height:800}});
    const base = 'http://localhost:7777/?preset=motion-studies&controls=1&study=';
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
    const active = n=>page.waitForFunction(id=>
      document.querySelector('#preset')?.value==='file:presets/motion-studies.frag' &&
      typeof PresetSettings!=='undefined' && PresetSettings.model===id-1 &&
      new URL(location.href).searchParams.get('study')===String(id).padStart(2,'0'),n,{timeout:20000});
    await page.goto(base+'02');
    await active(2);
    const ids=await page.evaluate(()=>PresetSettings.cardVariants('file:presets/motion-studies.frag').map(v=>v.params.model));
    assert.deepEqual(ids.sort((a,b)=>a-b),Array.from({length:27},(_,i)=>i).filter(id=>id!==3&&id!==9&&id!==18));
    await page.getByRole('button',{name:/^27 · /}).first().click();
    await active(27);
    await page.reload();
    await active(27);
    await page.goto(base+'01');
    await active(1);
    await page.goto('http://localhost:7777/?preset=zen-line-atlas&line-model=13&controls=1');
    await page.waitForFunction(()=>typeof PresetSettings!=='undefined' && PresetSettings.model===13);
    assert.equal(new URL(page.url()).searchParams.has('study'),false);
    // Exercise every branch with a shared GL device. Use several phases so a
    // dark interval or a deliberately stationary intro is valid.
    await page.goto('http://localhost:7777/tests/shader-render.html?preset=motion-studies&model=1&width=256&height=144&fps=12&times=0&audio=silent&seed=1337');
    const results=await page.evaluate(async ids=>{
      const source=await (await fetch('../presets/motion-studies.frag')).text();
      const shader=ShaderStudio.compile(source,{stage:true});
      const canvas=document.createElement('canvas');
      const drawingContext=canvas.getContext('2d',{willReadFrequently:true});
      const frame=(model,time,energy,width,height)=>{
        if(canvas.width!==width||canvas.height!==height){
          canvas.width=width;canvas.height=height;
        }
        const spectrum=Float32Array.from({length:512},(_,i)=>energy*(.55+.43*Math.sin(i*.36)));
        shader.draw({width,height,drawingContext},{
          time,dt:.075,analysisDt:.075,shaderScale:1,seed:1337,rhythm:{},
          spectrum,bass:energy,mid:energy*.56,treble:energy*.42,presetParams:{model}
        },true);
        if(shader.contextLost)throw Error('Lost WebGL context');
        return drawingContext.getImageData(0,0,width,height).data;
      };
      const diff=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
      const measurements=ids.map(model=>{
        for(let j=0;j<9;j++)frame(model,0,0,32,18);
        const still=frame(model,.47,0,448,252);
        const peak=frame(model,3.47,0,448,252);
        const late=frame(model,6.29,0,448,252);
        const pulse=frame(model,3.47,.75,448,252);
        const phone=frame(model,2.21,.45,216,384);
        return {
          study:model+1,
          motion:Math.max(diff(still,peak),diff(peak,late)),
          reaction:diff(pulse,peak),
          phone:phone.some((v,i)=>i%4!==3&&v>8)
        };
      });
      shader.dispose?.();
      return measurements;
    },ids);
    for(const result of results){
      assert.ok(result.motion>.25,'No motion in study '+result.study);
      assert.ok(result.reaction>.025,'No audio response in study '+result.study);
      assert.ok(result.phone,'Blank portrait in study '+result.study);
    }
    assert.deepEqual(errors,[]);
    console.log('24 studies, selection, reload and original Atlas link OK');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
