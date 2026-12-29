// Run with ./dev.sh and node tests/travessia-browser.cjs.
// Accelerate world travel independently of the musical clock to cross many seams.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage();
  await page.route('**/tests/travessia-render',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><body>'}));
  await page.goto('http://localhost:7777/tests/travessia-render');
  await page.evaluate(async()=>{
   const code=await (await fetch('/presets/travessia.js')).text();
   window.draw=new Function('p','a','s',code+'\nreturn {ridge,chunk,waterline};');
  });
  let total=0,contacts=0,columns=0;
  for(const [seed,width,height,traveler] of [[1337,1280,720,'1'],[1337,1280,720,'0'],[567,390,844,'0'],[797,1680,720,'1']]){
   for(let world=0;world<12;world++){
    const result=await page.evaluate(({world,seed,width,height,traveler})=>{
     const canvas=document.createElement('canvas');
     canvas.width=width;canvas.height=height;
     const p={width,height,drawingContext:canvas.getContext('2d')},s={world,distance:-1234};
     const journey={stay:'infinite',traveler},a={seed,dt:1/30,debugTerrain:true,presetParams:{journey}};
     const kinds=new Set(),visited=new Set();
     // Inspect the actual alpha below the terrain, independently of the
     // declared contact points. Gaps at a strip edge must fail this check.
     let columns=0;
     function checkTerrain({ridge,chunk,waterline}){
      for(const [key,strip] of s.layers.strips){
       if(visited.has(key))continue;
       visited.add(key);
       const [level,index]=key.split(':').map(Number);
       const ctx=strip.getContext('2d');
       const pixels=ctx.getImageData(2,0,chunk,waterline).data;
       for(let x=0;x<chunk;x+=2){
        columns++;
        const u=index*chunk+x;
        // The renderer joins neighboring samples two units apart.
        const start=Math.ceil(Math.max(ridge(u,level),ridge(u+2,level)))+1;
        for(let y=Math.max(0,start);y<waterline;y++){
         if(pixels[4*(y*chunk+x)+3]<250)throw Error('terrain hole '+[world,seed,key,x,y]);
        }
       }
      }
     }
     let contacts=0,maxStrips=0,maxHistory=0;
     for(let i=0;i<120;i++){
      s.distance+=43;
      // Traverse the complete camera move, including the two held views.
      s.age=i/3;
      const inspect=i%24===0;
      if(inspect)p.drawingContext.clearRect(0,0,width,height);
      a.bass=i<30?0:i<70?.96:i%8===0?.75:.12;
      a.treble=i%6===0?.8:.1;
      const terrain=draw(p,a,s);
      if(inspect){
       const pixels=p.drawingContext.getImageData(0,0,width,height).data;
       for(let y=2;y<height;y+=5)for(let x=2;x<width;x+=5){
        if(pixels[4*(y*width+x)+3]<220)throw Error('unpainted frame '+[world,width,i,x,y]);
       }
      }
      if(world<9)checkTerrain(terrain);
      for(const v of s.audit.anchors)kinds.add(v.kind);
      contacts+=s.audit.anchors.length;
      maxStrips=Math.max(maxStrips,s.layers.strips.size);
      maxHistory=Math.max(maxHistory,...s.layers.notes.map(m=>m.size));
     }
     let visual=null;
     if(world>=9){
      const render=traveler=>{
       const c=document.createElement('canvas');c.width=width;c.height=height;
       const ctx=c.getContext('2d'),state={world,distance:-1234};
       draw({width,height,drawingContext:ctx},{seed,dt:1/30,presetParams:{journey:{stay:'infinite',traveler}}},state);
       return ctx.getImageData(0,0,width,height).data;
      };
      const withTraveler=render('1'),withoutTraveler=render('0');
      let painted=0,different=0;
      for(let i=0;i<withTraveler.length;i+=4){
       if(withoutTraveler[i+3])painted++;
       if(withTraveler[i]!==withoutTraveler[i]||withTraveler[i+1]!==withoutTraveler[i+1]||withTraveler[i+2]!==withoutTraveler[i+2]||withTraveler[i+3]!==withoutTraveler[i+3])different++;
      }
      visual={painted,different};
     }
     return {columns,contacts,kinds:[...kinds],species:s.audit.species,errors:s.audit.errors.slice(0,3),maxStrips,maxHistory,visual};
    },{world,seed,width,height,traveler});
    assert.deepEqual(result.errors,[],JSON.stringify({world,seed,result}));
    assert.equal(result.species,['raven',null,null,'raptor','heron','gull',null,null,null,null,'whale',null][world]);
    assert.ok(result.maxStrips<=15&&result.maxHistory<=38,JSON.stringify(result));
    if(world>=9){
     assert.ok(result.kinds.includes('path'),JSON.stringify({world,seed,result}));
     assert.ok(result.visual.painted>width*height*.1,JSON.stringify({world,seed,result}));
     assert.ok(result.visual.different>0,JSON.stringify({world,seed,result}));
    }
    if(world===4)assert.ok(result.kinds.includes('pier'));
    if(world===5)assert.ok(result.kinds.includes('wreck'));
    if([2,7].includes(world))assert.ok(result.kinds.includes('rail')&&result.kinds.includes('pole'));
    total+=120;contacts+=result.contacts;columns+=result.columns;
   }
   console.log({seed,width,height,total,contacts,columns});
  }

  // Check the actual quick filter, not just the URL parser in isolation.
  const url='http://localhost:7777/?preset=travessia&world=abissal&travel=hold';
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:'http://localhost:7777/'}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-short-links','off')});
  await page.goto(url);
  const pace=page.locator('#preset-filters #journey-pace');
  await pace.waitFor({state:'attached'});
  while(!await page.locator('#control-studio').isVisible())await page.locator('#settings-toggle').click();
  await page.locator('[data-tab=shader]').click();
  const choose=async (name,value)=>{
   const source=page.locator('#journey-'+name);
   const label=await source.locator('option[value="'+value+'"]').textContent();
   await page.locator('#control-studio [data-group="journey-'+name+'"]').getByRole('button',{name:label,exact:true}).click();
  };
  await page.locator('#control-studio [data-group=journey-pace]').waitFor();
  assert.equal(await pace.inputValue(),'music');
  for(const mode of ['slow','walk','jog','sprint','run']){
   await choose('pace',mode);
   await page.waitForFunction(m=>state.walk.pace.mode===m,mode);
   assert.equal(new URL(page.url()).searchParams.get('pace'),mode);
  }
  const character=page.locator('#journey-character'),action=page.locator('#journey-action');
  for(const profile of ['female','neutral','male','alien']){
   await choose('character',profile);
   await page.waitForFunction(value=>state.actor.character===value,profile);
   assert.equal(new URL(page.url()).searchParams.get('character'),profile);
  }
  await choose('action','recover');
  await page.waitForFunction(()=>state.actor.action==='recover'&&state.walk.rest&&state.folded>.85);
  assert.equal(new URL(page.url()).searchParams.get('action'),'recover');
  await page.goto(url);
  assert.equal(await character.inputValue(),'alien');
  assert.equal(await action.inputValue(),'recover');
  assert.equal(await pace.inputValue(),'run');
  await page.goto(url+'&traveler=0&pace=slow');
  assert.equal(await pace.inputValue(),'slow');
  for(const field of [pace,character,action])assert.ok(await field.isDisabled());
  await page.goto(url+'&traveler=1&pace=jog&character=female&action=auto');
  await page.waitForFunction(()=>state.actor?.character==='female'&&state.walk?.pace?.mode==='jog');
  assert.ok(await character.isEnabled());
 }finally{await browser.close();}
})();
