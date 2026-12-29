// Run with ./dev.sh active. Exercise the real stage, controls and shared URLs.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try {
    const page = await browser.newPage({locale:'en-US'});
  await page.addInitScript(()=>localStorage.setItem('putsputs-short-links','off'));
    const base = 'http://localhost:7777/?preset=zen-line-atlas&controls=1&line-model=';
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    const active = model => page.waitForFunction(m =>
      document.querySelector('#preset')?.value === 'file:presets/zen-line-atlas.frag' &&
      typeof PresetSettings !== 'undefined' && PresetSettings.model === m &&
      new URL(location.href).searchParams.get('line-model') === String(m),model,{timeout:8000});
    await page.goto(base+7);
    await active(7);
    const ids = await page.evaluate(() =>
      PresetSettings.cardVariants('file:presets/zen-line-atlas.frag').map(v=>v.params.model));
    assert.deepEqual(ids.sort((a,b)=>a-b),Array.from({length:30},(_,i)=>i).filter(i=>![4,10,17,18,19,20,28].includes(i)));
    await page.getByRole('button',{name:'Suspended Cascade',exact:true}).first().click({timeout:4000});
    await active(29);
    await page.reload();
    await active(29);
    await page.goto(base+0);
    await active(0);
    // Render the production fragment program with repeatable input. A derivative
    // across a tile reset produces a near-solid row or column of grey pixels.
    await page.goto('http://localhost:7777/tests/shader-render.html?preset=zen-line-atlas&model=2&width=320&height=180&fps=12&times=0&audio=silent&seed=1337');
    const result = await page.evaluate(async ids => {
      const shader = ShaderStudio.compile(await (await fetch('../presets/zen-line-atlas.frag')).text());
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d',{willReadFrequently:true});
      function frame(model,time,energy) {
        const {width,height} = canvas;
        shader.draw({width,height,drawingContext:ctx},{
          time,dt:.08,analysisDt:.08,shaderScale:1,seed:1337,rhythm:{},
          bass:energy,mid:.52*energy,treble:.38*energy,presetParams:{model},
          spectrum:Float32Array.from({length:512},(_,i)=>energy*(.55+.43*Math.sin(.36*i)))
        },true);
        return ctx.getImageData(0,0,width,height).data;
      }
      // The width and height include odd tile boundaries at different scales.
      let worst = 0;
      for(const [width,height] of [[1920,1080],[2778,1712],[913,1471]]) {
        canvas.width=width;canvas.height=height;
        const image=frame(2,3.8,0);
        const columns=new Uint32Array(width),rows=new Uint32Array(height);
        for(let y=1;y<height;y++)for(let x=1;x<width;x++){
          const i=4*(x+y*width);
          if(Math.abs(image[i]-image[i-4])>35)columns[x]++;
          if(Math.abs(image[i]-image[i-4*width])>35)rows[y]++;
        }
        worst=Math.max(worst,Math.max(...columns)/height,Math.max(...rows)/width);
      }
      canvas.width=384;canvas.height=216;
      const delta=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
      const samples=ids.map(id=>{
        for(let i=0;i<9;i++)frame(id,2,0);
        const a=frame(id,2,0), b=frame(id,3.8,0), c=frame(id,3.8,.8);
        return {id,time:delta(a,b),audio:delta(b,c)};
      });
      return {worst,samples};
    },ids);
    assert.ok(result.worst<.25,'Unexpected straight seam in sphere image: '+result.worst);
    for(const sample of result.samples){
      assert.ok(sample.time>.5,'No motion in drawing '+sample.id);
      assert.ok(sample.audio>([2,9].includes(sample.id)?5:.1),'Weak audio response in drawing '+sample.id);
    }
    assert.deepEqual(errors,[]);
    console.log('Line Atlas · 23 drawings, live selection and reload OK');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
