// Run with bash dev.sh && node tests/reprise-guide.cjs. Optional screenshots:
// REPRISE_GUIDE_CAPTURES=/tmp node tests/reprise-guide.cjs
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('../lab-src/node_modules/playwright');
const origin='http://localhost:7777/';
const langs=['pt-BR','en','es','hi','ar','zh-CN'];
const captures=process.env.REPRISE_GUIDE_CAPTURES;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1344,height:850},hasTouch:true,locale:'pt-BR',serviceWorkers:'block'});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:origin}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  // A competing local player's pause overlay can cover a guide target.
  await page.route('**/__putsputs__/audio',route=>route.abort());
  await page.goto(origin+'?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>state.reprise?.profile?.complete&&!visualTransition.active,null,{timeout:20000});
  await page.evaluate(()=>{
   const error=document.getElementById('error');
   window.guideTestErrors=[];
   new MutationObserver(()=>{if(error.textContent)window.guideTestErrors.push(error.textContent);})
    .observe(error,{childList:true,characterData:true,subtree:true});
  });
  const point=(id,action=true)=>page.evaluate(({id,action})=>{
   const v=state.reprise;
   const o=action?v.actions.find(o=>o.id===id):v.guide.targets.find(o=>o.key===id);
   if(!o)throw Error('Missing '+id+' in '+(action?v.actions.map(o=>o.id):v.guide.targets.map(o=>o.key)));
   const rect=shaderHost.canvas.getBoundingClientRect();
   return [rect.left+(o.x+o.w*.5)*rect.width/v.width,rect.top+(o.y+(action?o.h*.5:0))*rect.height/v.height];
  },{id,action});
  const click=async id=>page.mouse.click(...await point(id));
  const chapter=async index=>{
   await click('chapter'+index);
   await page.waitForFunction(i=>state.reprise?.doc?.scene===i&&state.reprise.doc.outgoing==null,index);
  };
  const expect=async key=>page.waitForFunction(key=>state.reprise.guide.box?.key===key,key);
  const hover=async (key,control)=>{
   await page.waitForFunction(key=>state.reprise.guide.targets.some(o=>o.key===key),key);
   await page.mouse.move(...await point(control||key,!!control));
   await expect(key);
  };
  async function capture(name,clip=true){
   if(!captures)return;
   await page.waitForTimeout(220);
   const box=clip?await page.evaluate(()=>{
    const {x,y,w:width,h:height}=state.reprise.guide.box;
    return {x,y,width,height};
   }):undefined;
   await page.screenshot({path:path.join(captures,'guide-'+name+'.png'),clip:box});
  }
  const seen=new Set();
  for(const lang of langs){
   await page.evaluate(lang=>{
    const select=document.getElementById('language-select');
    select.value=lang;select.dispatchEvent(new Event('change'));
   },lang);
   await page.waitForFunction(lang=>PutsI18n.language===lang&&state.reprise?.guide.words.lang===lang&&state.reprise.profile?.complete&&!visualTransition.active,lang);
   const result=await page.evaluate(()=>{
    const all=new Map([...RepriseGuide.entries.values()].map(o=>[o.id,o]));
    const c=document.createElement('canvas');c.width=1440;c.height=900;
    const g=c.getContext('2d');
    const fail=[];
    let checks=0;
    for(const entry of all.values()){
     if(!all.has(entry.related)||!entry.title||!entry.description)fail.push(entry.id);
     if(entry.band!==undefined&&['bass','mid','treble','kick','snare','voice','brightness'][entry.band]!==entry.id)fail.push(entry.id);
     for(const [width,height,scale] of [[1344,850,1.25],[320,520,.84],[690,235,.83]]){
      const guide=new RepriseGuide();
      guide.begin();
      g.font='500 14px DM';g.textAlign='center';
      // Explicit IDs must work even when no word in the string matches a glossary alias.
      guide.mark(g,'○',width/2,height/2,14,'center',170,'○',entry.key);
      const target=guide.targets[0];
      if(target?.id!==entry.id||guide.hit(width/2,height/2)!==target){fail.push('target '+entry.id);continue;}
      guide.pin=target;
      const draw=now=>guide.draw(g,{pointer:false,touch:true,clicked:false,scale,top:4,bottom:height-4,left:12,right:width-12,now,quiet:true,help:true});
      draw(0);draw(300);
      const b=guide.box;
      if(!b||b.id!==entry.id||b.x<12||b.y<4||b.y+b.h>height-3.999||b.x+b.w>width-11.999||
       guide.related()?.id!==entry.related)fail.push([entry.id,width,b?.h]);
      if(width===1344&&entry.diagram&&!b.diagram)fail.push('no diagram '+entry.id);
      // The octave comparison names both scales inside the rulers.
      if(b.diagram&&b.diagram!=='scales'&&!b.scales)fail.push('missing scale '+entry.id);
      if(b.diagram==='hz'&&!b.scales.includes(RepriseInterface.axis('Tempo')))fail.push('time axis '+entry.id);
      checks++;
     }
    }
    return {fail,checks,count:all.size,description:all.get('fft').description};
   });
   assert.deepEqual(result.fail,[],lang+' '+JSON.stringify(result.fail));
   assert.equal(result.count,60);assert.equal(result.checks,180);
   seen.add(result.description);
   await chapter(0);
   // The live readout repeats the dominant band's name and can change under the pointer.
   await hover('graves','range0');
   // Cross the gap into the explanation and move across its illustration.
   // No part of the trip should close the card or activate controls behind it.
   const card=await page.evaluate(()=>{
    const b=state.reprise.guide.box;
    return [b.x+b.w*.5,b.y+b.h*.5,b.x+b.w*.91,b.y+b.h*.85];
   });
   await page.mouse.move(card[0],card[1],{steps:12});
   await page.mouse.move(card[2],card[3],{steps:9});
   await page.mouse.click(card[2],card[3]);
   await page.waitForTimeout(300);
   assert.deepEqual(await page.evaluate(()=>[state.reprise.guide.box?.key,state.reprise.axis,state.reprise.doc.scene]),['graves',0,0]);
   if(lang==='pt-BR'){
    // The hardware mouse can stay within the canvas across a touch.
    // Moving to a new term must work without crossing the canvas edge.
    await page.touchscreen.tap(2,175);
    await page.waitForFunction(()=>!state.reprise.pointer.inside);
    await hover('médios','range1');
    await hover('graves','range0');
   }
   if(lang==='en')for(let i=0;i<6;i++){await capture(lang+'-bass-'+i);if(captures)await page.waitForTimeout(300);}
   await chapter(1);await page.mouse.move(2,2);await hover('graves');await capture(lang+'-energy');
   await chapter(3);await hover('fft');await capture(lang+'-fft');
   await page.mouse.move(2,2);
   await chapter(0);
   await page.setViewportSize({width:360,height:752});
   await page.waitForFunction(()=>state.reprise.width===360);
   await page.touchscreen.tap(...await point('help'));
   await page.waitForFunction(()=>state.reprise.help&&state.reprise.guide.help);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#reprise-tools')).opacity<.4);
   assert(await page.evaluate(()=>{
    const g=state.reprise.guide;
    const axis=g.targets.find(o=>o.id==='power'&&o.h>o.w);
    const time=g.targets.find(o=>o.id==='seconds'&&o.h>o.w);
    return axis&&axis.x>0&&g.hit(axis.x+axis.w/2,axis.y)===axis&&
     time&&g.hit(time.x+time.w/2,time.y)===time&&g.targets.every(o=>!!o.ink)&&
     getComputedStyle(document.querySelector('#playback-pulse')).opacity==='0';
   }),lang+' Help highlights tip targets, including the rotated axis, without revealing the pause icon');
   await page.touchscreen.tap(...await point('voz',false));
   await expect('voz');
   await capture(lang+'-touch',false);
   assert.equal(await page.evaluate(()=>state.reprise.guide.box.band),5);
   await page.waitForFunction(()=>document.querySelector('.reprise-access [role="status"]')?.textContent.includes(state.reprise.guide.box.title));
   if(lang==='pt-BR'){
    await page.evaluate(()=>{
     const select=document.getElementById('language-select');select.value='ar';select.dispatchEvent(new Event('change'));
    });
    await page.waitForFunction(()=>state.reprise.guide.box?.band===5&&state.reprise.guide.box.title.includes('وضوح'));
    await page.evaluate(()=>{
     const select=document.getElementById('language-select');select.value='pt-BR';select.dispatchEvent(new Event('change'));
    });
    await page.waitForFunction(()=>state.reprise.guide.box?.band===5&&state.reprise.guide.box.title.includes('Presença'));
   }
   assert.equal(await page.evaluate(()=>state.reprise.band),null);
   const next=await page.evaluate(()=>{
    const {x,y,w,h,linkY}=state.reprise.guide.box;
    return [x+w*.5,(linkY+y+h)/2];
   });
   await page.touchscreen.tap(...next);await expect('filtro');
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!state.reprise.help&&!state.reprise.guide.pin);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#reprise-tools')).opacity==='1');
   await page.setViewportSize({width:1344,height:850});
   await page.waitForFunction(()=>state.reprise.width===1344);
   await click('help');await page.waitForFunction(()=>state.reprise.help);
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>state.reprise.guide.keyboard&&state.reprise.guide.box?.related);
   const expected=await page.evaluate(()=>state.reprise.guide.box.related);
   await page.keyboard.press('Enter');
   await page.waitForFunction(id=>state.reprise.guide.box?.id===id,expected);
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!state.reprise.help&&!state.reprise.guide.pin);
   // A pointer left on the canvas must not cause Enter on a native
   // button to activate both the term and its related definition.
   const press=id=>page.locator('.reprise-access [data-action="'+id+'"]').press('Enter');
   await press('help');
   await press('term-voice');await expect('voz');
   await press('relatedTerm');await expect('filtro');
   await press('closeTerm');await page.waitForFunction(()=>!state.reprise.guide.pin);
   await press('help');await page.waitForFunction(()=>!state.reprise.help);
   await chapter(3);await chapter(4);
   await page.waitForFunction(()=>{
    const v=state.reprise;
    return v.caption?.key?.startsWith('scene4')&&document.querySelector('.reprise-access [role="status"]')
      ?.textContent.includes(RepriseInterface.t(v.caption.id));
   });
   // Returning visitors may already have audible playback in headless Chrome.
   await page.evaluate(()=>{if(avsPlayer.canAudition&&!avsPlayer.isMuted)document.getElementById('music-mute').click();});
   assert.equal(await page.locator('.reprise-access [data-action="playExample"]').getAttribute('aria-pressed'),null);
   const editorErrors=await page.evaluate(()=>window.guideTestErrors);
   assert.deepEqual([...new Set(editorErrors)],[],lang+' '+editorErrors.slice(0,2).join(' '));
   assert.equal(await page.locator('#visual-error').isVisible(),false,lang);
  }
  assert.equal(seen.size,6);
  assert.deepEqual(errors,[]);
  console.log('Reprise guide passed 6 languages × 60 definitions × 3 sizes, with live hover, touch, related terms and keyboard.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
