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
    await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
    await page.goto('http://localhost:7777/?preset=motion-study-24&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&stage-palette=dynamic');
    await page.waitForFunction(()=>window.PresetLinks&&window.presetLibrary);
    assert.equal(await page.evaluate(()=>PresetLinks.initialPreset),null);
    assert.equal(await page.evaluate(()=>presetLibrary.entries({includeMerged:true}).some(e=>e.value==='file:presets/motion-study-24.frag')),false);
    const active = n=>page.waitForFunction(id=>
      document.querySelector('#preset')?.value==='file:presets/motion-studies.frag' &&
      typeof PresetSettings!=='undefined' && PresetSettings.model===id-1 &&
      new URL(location.href).searchParams.get('study')===String(id).padStart(2,'0'),n,{timeout:20000});
    await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
    const retired=await page.evaluate(()=>presetLibrary.entries({includeMerged:true})
      .filter(e=>/\/(?:motion-study-(?:01|02|03|07|09|12|16|17|18|20|21|23)\.frag|(?:overload|black-box|crossfire)\.js)$/.test(e.value)));
    assert.deepEqual(retired,[]);
    await page.goto(base+'05');
    await active(5);
    const ids=await page.evaluate(()=>PresetSettings.cardVariants('file:presets/motion-studies.frag').map(v=>v.params.model));
    assert.deepEqual(ids.sort((a,b)=>a-b),[4,5,7,10,12,13,14,21,24,25,26]);
    await page.getByRole('button',{name:/^27 · /}).first().click();
    await active(27);
    await page.reload();
    await active(27);
    await page.goto(base+'21');
    await active(5);
    await page.goto(base+'01');
    await active(5);
    await page.goto('http://localhost:7777/?preset=zen-line-atlas&line-model=13&controls=1');
    await page.waitForFunction(()=>typeof PresetSettings!=='undefined' && PresetSettings.model===13);
    assert.equal(new URL(page.url()).searchParams.has('study'),false);
    // Exercise every branch with a shared GL device. Use several phases so a
    // dark interval or a deliberately stationary intro is valid.
    await page.goto('http://localhost:7777/tests/shader-render.html?preset=motion-studies&model=4&width=256&height=144&fps=12&times=0&audio=silent&seed=1337');
    const results=await page.evaluate(async ids=>{
      const source=await (await fetch('../presets/motion-studies.frag')).text();
      if(/pulseColor|iPulseTint\.rgb/.test(source))throw Error('Beat tint is enabled');
      const shader=ShaderStudio.compile(source,{stage:true});
      const canvas=document.createElement('canvas');
      const drawingContext=canvas.getContext('2d',{willReadFrequently:true});
      const frame=(model,time,energy,width,height,bin)=>{
        if(canvas.width!==width||canvas.height!==height){
          canvas.width=width;canvas.height=height;
        }
        const spectrum=Float32Array.from({length:512},(_,i)=>energy*(.55+.43*Math.sin(i*.36)));
        if(bin)spectrum[bin]=1;
        shader.draw({width,height,drawingContext},{
          time,dt:.075,analysisDt:.075,shaderScale:1,seed:1337,rhythm:{},
          spectrum,bass:energy,mid:energy*.56,treble:energy*.42,presetParams:{model}
        },true);
        if(shader.contextLost)throw Error('Lost WebGL context');
        return drawingContext.getImageData(0,0,width,height).data;
      };
      const diff=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
      const silent=frame(7,2.4,0,256,144);
      const hit=frame(7,2.4,0,256,144,2);
      const high=frame(7,2.4,0,256,144,230);
      if(diff(silent,hit)||diff(hit,high))throw Error('Dominant frequency recolored the paper');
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
    // The standalone study has its own framing. Freeze the clock to isolate
    // the response to a hit from the normal travel of the streaks.
    const streaks=await page.evaluate(async()=>{
      const source=await (await fetch('../presets/motion-study-26.frag')).text();
      if(/pulseColor|iPulseTint\.rgb/.test(source))throw Error('Beat tint is enabled');
      const shader=ShaderStudio.compile(source,{stage:true});
      const canvas=document.createElement('canvas');
      const width=canvas.width=640,height=canvas.height=360;
      const drawingContext=canvas.getContext('2d',{willReadFrequently:true});
      const coverage=level=>{
        shader.draw({width,height,drawingContext},{
          time:2.31,dt:0,analysisDt:.06,shaderScale:1,seed:1337,presetParams:{dynamicColor:true},
          spectrum:new Float32Array(512).fill(level),rhythm:{onset:level},
          bass:level,mid:level*.5,treble:level*.25
        });
        const pixels=drawingContext.getImageData(0,0,width,height).data;
        const counts=[0,0,0,0];
        for(let i=0;i<pixels.length;i+=4){
          const x=(i/4)%width;
          if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>60)counts[Math.floor(x*4/width)]++;
        }
        return counts.map(n=>n/(width*height/4));
      };
      const quiet=coverage(0),hit=coverage(.7);
      shader.set(shader.sliders.find(s=>s.name==='audioAmount'),0);
      const disabled=coverage(.7);
      shader.dispose();
      return {quiet,hit,disabled};
    });
    assert.ok(streaks.hit.every((n,i)=>n>.02&&n>1.5*streaks.quiet[i]),'Weak or missing streaks across the stage');
    assert.deepEqual(streaks.disabled,streaks.quiet);
    assert.deepEqual(errors,[]);
    console.log(ids.length+' studies, selection, reload and original Atlas link OK');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
