// Use the public preset model selector, then the real inspector widgets.
// node tests/parameter-conditions-browser.cjs <audit.json> [slug ...]
const fs=require('node:fs');
const {chromium}=require('../lab-src/node_modules/playwright');
const [, ,file,...only]=process.argv;
const rows=JSON.parse(fs.readFileSync(file,'utf8')).rows;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1120,height:780}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
  await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1')});
  await page.goto('http://localhost:7777/?preset=terrain-history&controls=1');
  await page.locator('#control-studio [data-tab="shader"]').waitFor();
  await page.evaluate(()=>{
   const attach=ControlStudio.attach;
   ControlStudio.attach=look=>{window.testLook=look;attach(look);};
   $('watch-script').checked=false;
   const begin=visualTransition.begin;
   visualTransition.begin=function(...args){begin.apply(this,args);this.cancel();};
  });
  for(const {id:slug,key,fields,variants,labels} of rows){
   if(only.length&&!only.includes(slug))continue;
   const cases=new Map();
   for(const f of fields){
    if(!f.detail||!f.when||f.options)continue;
    const k=JSON.stringify(f.when);
    if(!cases.has(k))cases.set(k,[]);
    cases.get(k).push(f.name);
   }
   if(!cases.size)continue;
   const tests={},fail=[];
   try{
    for(const [k,names] of cases){
     const rule=JSON.parse(k);
     const model=rule.model??rule.models?.[0]??((rule.mask&-rule.mask)|(rule.requires&-rule.requires));
     await page.evaluate(async({key,model})=>{
      window.testLook=null;
      if($('preset').value===key){
       await presetLibrary.load('file:presets/terrain-history.js');
      }
      PresetSettings.requestModel(key,model);
      await presetLibrary.load(key);
     },{key,model});
     await page.waitForFunction(key=>window.testLook?.key===key&&drawCode?.analyticsPreset===key,key,{timeout:7000});
     // Archived studies keep their uniform definitions for old links.
     // The public selector must fall back and leave those controls hidden.
     const retired=slug==='motion-studies'&&[2,6,15,16,17,19,22].includes(rule.model)&&
      labels[rule.model]==null&&!variants.includes(rule.model);
     const result=await page.evaluate(({names,rule,retired})=>{
      const root=$('control-studio'),look=window.testLook;
      root.querySelector('[data-tab="shader"]').click();
      if(retired){
       const absent=look.models[rule.model]==null&&look.options.value!==rule.model;
       return Object.fromEntries(names.map(name=>[name,absent&&!root.querySelector('[data-param="'+name+'"]')?.getClientRects().length?'retired':'retired control exposed']));
      }
      if(rule.model!=null&&look.options.value!==rule.model){
       const label=look.models[rule.model];
       const button=[...root.querySelectorAll('.cs-body button[data-option]')].find(b=>b.getAttribute('aria-label')===label);
       button?.click();
      }
      for(const [id,v] of Object.entries(rule)){
       if(['mask','model','without','requires','models','exceptModel'].includes(id))continue;
       const target=Array.isArray(v)?v.at(-1):v;
       const b=root.querySelector('[data-group="'+id+'"] [data-option="'+target+'"]');
       if(!b)return Object.fromEntries(names.map(name=>[name,'missing selector '+id]));
       b.click();
      }
      const results={};
      for(const name of names){
       const group=root.querySelector('[data-param="'+name+'"]');
       if(!group||!group.getClientRects().length){results[name]='not visible, model '+look.options.value;continue;}
       const f=look.fields.find(f=>f.name===name),initial=look.fieldValue(name),text=group.querySelector('.cs-input');
       const scale=ControlScale.create(f);
       const lo=f.suggested?.min??f.min,hi=f.suggested?.max??f.max;
       for(const v of [lo-f.step,hi+f.step,initial]){
        text.value=String(v).replace('.',',');text.dispatchEvent(new Event('input',{bubbles:true}));
        text.dispatchEvent(new Event('blur'));
        if(look.fieldValue(name)!==scale.normalize(v))results[name]='value lost '+v;
       }
       results[name]??='ok';
      }
      return results;
     },{names,rule,retired});
     Object.assign(tests,result);
     for(const [name,v] of Object.entries(result))if(v!==(retired?'retired':'ok'))fail.push(name+' '+v);
    }
   }catch(e){fail.push(e.message.slice(0,180));}
   if(fail.length||errors.length)process.exitCode=1;
   console.log(JSON.stringify({slug,tests,fail,errors:errors.splice(0)}));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
