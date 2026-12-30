// ./dev.sh && node tests/advanced-controls-browser.cjs [slug ...] > /tmp/controls.jsonl
// Each row describes an actual stage load and the mounted advanced controls.
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const args=process.argv.slice(2),only=args.filter(arg=>!arg.startsWith('--'));
const model=args.find(arg=>arg.startsWith('--model='))?.slice(8);
const cabin=args.includes('--cabin');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:980,height:640},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,220)));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await page.goto(url+'?preset=terrain-history&controls=1');
  await page.locator('#control-studio [data-tab="shader"]').waitFor();
  const entries=await page.evaluate(()=>{
   const attach=ControlStudio.attach;
   ControlStudio.attach=look=>{window.testLook=look;attach(look);};
   $('watch-script').checked=false;
   const begin=visualTransition.begin;
   visualTransition.begin=function(...args){begin.apply(this,args);this.cancel();};
   const visible=new Set(presetLibrary.entries().map(x=>x.value));
   return presetLibrary.entries({includeMerged:true}).map(({name,value})=>({name,key:value,visible:visible.has(value)}));
  });
  // Reprise intentionally closes the inspector. Exercise it last, so that
  // subsequent MilkDrop checks never inspect the locked deck.
  entries.sort((a,b)=>Number(a.key.endsWith('/reprise.js'))-Number(b.key.endsWith('/reprise.js')));
  for(const entry of entries){
   const {key}=entry;
   const slug=key.replace(/^file:(presets\/)?/,'').replace(/\.(frag|js)$/,'');
   if(only.length&&!only.includes(slug))continue;
   try{
    await page.evaluate(({key,model,cabin})=>{
     $('error').textContent='';window.testLook=null;
     const variants={'shader-storm':256,'wireframe-orbital':2048,'psychedelic-liquid':2,'retro-scope':16};
     const slug=key.split('/').pop().replace(/\.js$/,'');
     if(model!=null)variants[slug]=Number(model);
     if(cabin)history.replaceState(null,'','?preset=relativistic-odyssey&odyssey-cabin=on&controls=1');
     if(variants[slug]!=null)PresetSettings.requestModel(key,variants[slug]);
     presetLibrary.load(key);
    },{key,model,cabin});
    await page.waitForFunction(key=>{
     if($('error').textContent)throw Error($('error').textContent);
     // Só áudio owns a static look. It never publishes a.presetParams
     // via draw, so verify the model and actual controls on the host.
     if(key==='file:presets/audio-only.js')
      return renderMode.audioOnly&&drawCode?.analyticsPreset===key&&drawCode.usageLook?.key===key;
     const look=window.testLook;
     if(look?.key!==key||drawCode?.analyticsPreset!==key||a.presetParams!==look.values)return false;
     if(look.milkdrop&&!MilkDrop.liveControls.get(look.values)?.frame)return false;
     const worker=state.geometry??state.stageShader;
     return worker?.completed==null||worker.completed>0;
    },key,{timeout:18000});
    if(slug==='audio-only'){
     const fail=await page.evaluate(async ()=>{
      const fail=[],host=sketch,frame=host.frameCount,sequence=a.analysisSequence;
      for(const model of [1,0]){
       const choices=PresetSettings.variantButtons();
       if(choices.length!==2){fail.push('missing static color and info models');break}
       choices[model].click();
       await new Promise(requestAnimationFrame);
       if(drawCode.usageLook.options.value!==model||!renderMode.audioOnly||
         !$('stage').hasAttribute('data-audio-only')||$('audio-background').hidden||
         $('audio-info').hidden!==!model||$('audio-text-controls').hidden!==!model)
        fail.push('static controls for model '+model);
       if(host!==sketch||frame!==host.frameCount||sequence!==a.analysisSequence)
        fail.push('static model resumed rendering');
      }
      return fail;
     });
     if(fail.length||errors.length)process.exitCode=1;
     console.log(JSON.stringify({...entry,slug,staticModels:2,fail,errors:errors.splice(0)}));
     continue;
    }
    if(slug==='reprise'){
     const locked=await page.evaluate(()=>$('control-studio').hidden&&$('advanced-flag').hidden&&$('settings-toggle').dataset.settingsLevel==='0');
     if(!locked||errors.length)process.exitCode=1;
     console.log(JSON.stringify({...entry,slug,locked,fail:locked?[]:['Reprise not locked'],errors:errors.splice(0)}));
     continue;
    }
    const performance=await page.evaluate(async()=>{
     const look=window.testLook,root=$('control-studio');
     root.querySelector('[data-tab="shader"]').click();
     const wings=look.key==='file:presets/asas-de-luz.js';
     const group=root.querySelector(wings?'[data-section="Asas"]':'[data-section="Ao vivo"]');
     const rows=group?[...(wings?root:group).querySelectorAll('[data-param]')].filter(box=>!box.hidden):[];
     const keys=rows.map(row=>row.dataset.param);
     const missing=PutsPerformance.selection(look).lead.filter(key=>!keys.includes(key));
     const report={keys:wings?PutsPerformance.selection(look).lead.filter(k=>keys.includes(k)):keys,missing,tip:!!group?.querySelector('.cs-gesture')?.textContent};
     const cues=[...group?.querySelectorAll('.cs-cue:not([hidden])')??[]];
     report.cues=[];
     const profile=PutsPerformance.profileFor(look.key);
     // A profile with only a playing tip can include non-modulatable fields.
     if(report.keys.some(k=>(profile?.lead?.includes(k)||look.modulator?.canHold(k)||k.startsWith('milk:'))&&!cues.some(b=>b.dataset.cue===k)))report.error='missing pad';
     if(look.controls.slug.startsWith('pista-')){
      const scenes=root.querySelectorAll('.cs-body [data-choice-key="model:1"]');
      if(scenes.length<2||![...scenes].some(b=>b.ariaPressed==='true'))report.error='missing scene selector';
      report.scenes=scenes.length;
     }
     if(!profile&&look.milkdrop){
      const live=MilkDrop.liveControls.get(look.values);
      report.fallback=!!live&&keys.includes('milk:zoom')&&keys.includes('milk:rot')&&report.missing.every(k=>
       k==='milk:decay'&&(live.customWarp&&!/\bdecay\b/.test(live.warpSource||'')||!PresetDetails.milkVisible(look.controls.slug,'decay',{})));
     }
     for(const cue of cues){
      const name=cue.dataset.cue,milk=name.startsWith('milk:'),key=name.slice(5);
      const info=milk&&MilkDrop.liveControls.get(look.values);
      const field=look.fields.find(f=>f.name===name);
      const read=()=>{const sample=look.sampleMotion(0);return field?.factory?sample.factory[name]:sample[name]};
      const before=milk?info.frame[key]:read();
      const action=type=>cue.dispatchEvent(new KeyboardEvent(type,{key:'Enter',bubbles:true}));
      action('keydown');
      const active=cue.getAttribute('aria-pressed')==='true';
      const held=milk?MilkDrop.cueValue(key,before,info.cue?.action):read();
      const expected=profile?.accent?.[name];
      action('keyup');
      const released=milk?!info.cue:read();
      const result={name,before,held,released};
      report.cue??=result;
      report.cues.push(result);
      const span=field?.suggested;
      if(span&&(held<span.min||held>span.max))report.error='accent outside suggested range '+name;
      if(typeof expected==='number'&&held!==expected)report.error='wrong target '+name;
      if(!active||!Number.isFinite(held)||held===before||cue.getAttribute('aria-pressed')!=='false'||
       (milk?info.cue:released!==before||look.fieldValue(name)!==before))report.error='hold/release '+name;
     }
     return report;
    });
    const report=await page.evaluate(()=>{
     const look=window.testLook,root=$('control-studio'),fail=[],tests={},tabs={};
     const stageTests={},nativeTests={};
     const det=look.fields.filter(f=>f.detail);
     const milk=look.milkdrop?MilkDrop.controlRanges.map(f=>({...f,name:'milk:'+f.key,group:'shader'})):[];
     const fields=[...det,...milk];
     const odyssey=look.key.endsWith('/relativistic-odyssey.js')?look.fields.filter(f=>
      !['motion','light','saturation','hue','reactivity','spin','charge','cockpit','diskPalette','visor','vignette','bloom','blur','grain','exposure','astigmatism','retention','flight','diskMusic'].includes(f.name)):[];
     const hidden=odyssey.filter(f=>!PresetDetails.odysseyVisible(f.name,look.values));
     for(const f of hidden)tests[f.name]='conditional';
     const selectors=new Set(odyssey.filter(f=>!hidden.includes(f)&&(f.options||['adaptive','syncEcho','jets'].includes(f.name))).map(f=>f.name));
     // Detail fields with named options use the same choice grid as native selectors.
     for(const field of det)if(field.options&&PresetDetails.visible(look.controls.slug,field.name,look.values))selectors.add(field.name);
     const all=look.fields.map(f=>f.name);
     if(new Set(all).size!==all.length)fail.push('duplicate registered key');
     const get=f=>f.key?look.values.milkAdjustments[f.key]:look.fieldValue(f.name);
     for(const tab of ['shader','color','motion','filter','sound']){
      root.querySelector('[data-tab="'+tab+'"]').click();
      if(tab==='sound')root.querySelector('[data-sound="response"]').click();
      if(tab==='shader'&&milk.length){
       Object.assign(look.values.milkAdjustments,{wave_a:.85,echo_alpha:.45,zoom:1.025,rot:.022,warp:1.2});
       root.querySelector('[data-tab="motion"]').click();
       root.querySelector('[data-tab="shader"]').click();
      }
      const mounted=()=>[...root.querySelectorAll('[data-param]')].filter(box=>!box.hidden);
      const boxes=mounted();
      tabs[tab]=boxes.map(box=>box.dataset.param);
      for(const [name,value] of Object.entries({light:.63,saturation:.5,hue:85,motion:1.5,reactivity:1.3})){
       const box=boxes.find(b=>b.dataset.param===name);
       if(!box)continue;
       const input=box.querySelector('.cs-input'),initial=look.fieldValue(name);
       const output=()=>name==='motion'?PresetSettings.speed:name==='reactivity'?PresetSettings.reactivity:$('stage').style.getPropertyValue('--stage-filter');
       const before=output();
       for(const v of [value,initial]){
        input.value=String(v);
        input.dispatchEvent(new Event('input',{bubbles:true}));
        input.dispatchEvent(new Event('blur'));
        if(look.fieldValue(name)!==v||(v===initial)!==(before===output()))fail.push('stage '+name+' at '+v);
       }
       stageTests[name]='ok';
      }
      // Exercise the mounted numeric controls through the same editing path
      // a person uses. Open ranges may legitimately extend beyond the ticks.
      for(const {field} of look.controls.controls){
       const {name,min,max}=field;
       if(field.options||name in stageTests||odyssey.includes(field))continue;
       // Releasing a slider may rebuild the tab to reveal a related field.
       const editor=()=>mounted().find(b=>b.dataset.param===name)?.querySelector('.cs-input');
       // Activity also has a live shortcut. Exercise its conditional sibling
       // in the Motion tab where duration is actually mounted.
       if(name==='activity'&&look.controls.slug==='analog-rhythm'&&tab!=='motion')continue;
       if(!editor()||name in nativeTests)continue;
       const initial=get(field);
       for(const v of [min,max,initial]){
        const input=editor();
        input.value=String(v);
        input.dispatchEvent(new Event('input',{bubbles:true}));
        input.dispatchEvent(new Event('blur'));
        if(Math.abs(get(field)-v)>1e-6)fail.push(name+' read '+get(field)+' at '+v);
        if(name==='activity'&&look.controls.slug==='analog-rhythm'&&!!v!==!!root.querySelector('[data-param="duration"]'))fail.push('duration visibility at '+v);
       }
       nativeTests[name]='ok';
      }
      const local=odyssey.filter(f=>!selectors.has(f.name)&&tabs[tab].includes(f.name));
      for(const field of [...fields.filter(f=>f.group===tab&&!f.options),...local]){
       const {name,min,max}=field;
       const group=mounted().filter(box=>box.dataset.param===name);
       if(!group.length){
        const radar=look.key.endsWith('/retro-scope.js')&&(name==='scopeGain'?!!(look.values.model&16):name.startsWith('radar')&&!(look.values.model&16));
        const omitted=field.key&&!PresetDetails.milkVisible(look.controls.slug,field.key,look.values.milkAdjustments);
        if(!radar&&!omitted&&PresetDetails.visible(look.controls.slug,name,look.values))fail.push('inaccessible '+name);
        tests[name]='conditional';continue;
       }
       if(group.length>1)fail.push('duplicate '+name);
       const box=group[0],input=box.querySelector('.cs-input');
       if(!input||!input.getAttribute('aria-label')||!box.querySelector('input[type=range]'))throw Error('incomplete '+name);
       const original=get(field);
       const domain=field.rail??field;
       const targets=[domain.min-1,domain.max+1,min,max];
       if(field.suggested)targets.push(field.suggested.min,field.suggested.max);
       for(const v of targets){
        input.value=String(v).replace('.',',');
        input.dispatchEvent(new Event('input',{bubbles:true}));
        input.dispatchEvent(new Event('blur'));
        const raw=(field.integer??(field.step===1))?Math.round(v):v;
        const expected=Math.min(field.openMax?Infinity:domain.max,Math.max(field.openMin?-Infinity:domain.min,raw));
        if(get(field)!==expected)fail.push(name+' value '+get(field)+' at '+v+' expected '+expected);
       }
       box.querySelector('.cs-line button:last-of-type').click();
       if(get(field)!==original)fail.push(name+' reset '+get(field)+' expected '+original);
       tests[name]='ok';
      }
     }
     for(const name of selectors){
      const group=()=>root.querySelector('[data-group="'+name+'"]');
      for(const tab of ['shader','color','motion','filter','sound']){
       root.querySelector('[data-tab="'+tab+'"]').click();
       if(tab==='sound')root.querySelector('[data-sound="response"]').click();
       if(group())break;
      }
      if(!group()){fail.push('missing '+name);continue;}
      const original=look.fieldValue(name);
      const buttons=[...group().querySelectorAll('button:not(:disabled)')].map(b=>Number(b.dataset.option));
      for(const id of [...buttons,original]){
       group().querySelector('[data-option="'+id+'"]').click();
       if(look.fieldValue(name)!==id)fail.push('selection '+name+' '+id);
      }
      tests[name]='ok';
     }
     for(const field of odyssey)if(!tests[field.name])fail.push('unverified '+field.name);
     if($('error').textContent)fail.push($('error').textContent.slice(0,180));
     for(const name of ['light','saturation','hue','motion','reactivity']){
      if(!stageTests[name]&&PresetDetails.visible(look.controls.slug,name,look.values))fail.push('missing '+name);
     }
     return {tests,stageTests,nativeTests,tabs,fail,model:look.values.model,models:look.models,original:look.fields.filter(f=>!f.detail).map(f=>f.name),
      choices:look.fields.filter(f=>f.options).map(f=>[f.name,f.options]),worker:!!(state.geometry??state.stageShader)};
    });
    if(performance.error)report.fail.push(performance.error);
    if(!performance.scenes&&!performance.fallback&&(!performance.keys.length||!performance.tip||performance.missing.length))report.fail.push('missing live panel');
    report.performance=performance;
    if(report.fail.length||errors.length)process.exitCode=1;
    console.log(JSON.stringify({...entry,slug,...report,errors:errors.splice(0)}));
   }catch(e){console.log(JSON.stringify({...entry,slug,error:e.message.slice(0,230),errors:errors.splice(0)}));process.exitCode=1;}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
