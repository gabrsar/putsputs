// ./dev.sh && node tests/control-i18n-browser.cjs
// Exercise the live catalog, including hidden fields and merged variants.
// The audit never saves a version, requests audio or touches the user's profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const languages=['pt-BR','en','zh-CN','hi','es','ar'];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-controls-intro','1');
  });
  // Expose the source dictionary only in this profile, so that a missing key
  // cannot pass as a legitimate identical translation (e.g. Spanish "Luz").
  await page.route('**/i18n.js*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace('window.PutsI18n={','window.testMessages=messages;window.PutsI18n={');
   await route.fulfill({response,body});
  });
  await page.goto('http://localhost:7777/?preset=asas-de-luz&controls=1');
  await page.waitForFunction(()=>document.querySelector('[data-section="Asas"]'));
  const result=await page.evaluate(async languages=>{
   $('watch-script').checked=false;
   sketch.noLoop();
   const root=$('control-studio'),select=$('language-select'),dictionary=window.testMessages;
   const issues=new Set(),catalog=[],sources=new Set(),tips=[];
   const check=(ok,reason)=>{if(!ok)issues.add(reason);};
   const change=lang=>{select.value=lang;select.dispatchEvent(new Event('change'));check(PutsI18n.language===lang,'Language '+lang);};
   const preserve=/^(?:AVS · (?:Dot Plane|Scope Star|Roto Feedback)|VFD Rithym|Kerr(?:–Newman)?|Reissner–Nordström|Schwarzschild|[\d.,]+(?: s|×| kHz)?|HDR|FPS|RGB|YOLO|iTime|cos|sin|p5\.js)$/;
   const collect=s=>{
    if(typeof s==='string'&&/[\p{L}]/u.test(s)&&!preserve.test(s))sources.add(s);
   };
   let controls=0,conditions=0,variants=0;
   for(const entry of presetLibrary.entries({includeMerged:true})){
    const key=entry.value,id=PutsPerformance.slugOf(key);
    const code=await presetLibrary.getCode(key);
    const sliders=ShaderStudio.isShader(code)?ShaderStudio.parameters(code):[];
    const look=PresetSettings.bind(key,{sliders,set(){}});
    look.milkdrop=MilkDrop.isPreset(code);
    if(!look.milkdrop&&!entry.milkdrop)collect(entry.name);
    if(/^(?:MilkDrop clássico|Fractais MilkDrop|Geometria das ondas) · /.test(entry.text)){
     entry.text.split(' · ').forEach((s,i)=>{if(i!==1)collect(s);});
    }else collect(entry.text);
    for(const f of look.fields){
     controls++;
     if(PutsPerformance.conditionFor(id,f.name))conditions++;
     // Metadata covers all branches even when a prerequisite hides the row.
     for(const label of [f.label,f.colorGroup,f.section,f.folder,f.simulationHint,
       f.hint||PutsFieldHint(id,f.name.replace(/^uniform:/,'')),SceneControls.range(id,f).reason,
       ...f.options??[],...f.labels??[]])collect(label);
     if(['fração','unid. da cena','rad/unid.','barras'].includes(f.unit?.trim()))collect(f.unit.trim());
    }
    const cards=PresetSettings.cardVariants(key,true);
    variants+=cards.length;
    for(const label of [...look.models??[],...look.options.titles??[],look.options.secondary,...cards.map(v=>v.label)])collect(label);
    const profile=PutsPerformance.profileFor(key);
    check(profile?.tip?.length===languages.length,id+' DJ tips');
    tips.push([look,profile?.tip]);
    catalog.push(look);
   }
   for(const {label,hint} of MilkDrop.controlRanges){collect(label);collect(hint);}
   for(const mode of Object.values(PresetDetails.motionModes))collect(mode);
   const slots=s=>(s.match(/\{\w+\}/g)||[]).sort().join('|');
   const scripts={'zh-CN':/\p{Script=Han}/u,hi:/\p{Script=Devanagari}/u,ar:/\p{Script=Arabic}/u};
   function verify(lang,key,value){
    if(!value?.trim()){issues.add(lang+' empty '+key);return;}
    check(slots(value)===slots(key),lang+' interpolation '+key);
    if(lang!=='pt-BR'&&value!==key){
     check(!/[ãõç]|\b(?:ajuste|velocidade|escolha|você|mude|iluminação|desenho|duração|aumente|muda|desloca|quando|efeito|tamanho|agudos da|sem alterar)\b/i.test(value)||lang==='es'&&!/[ãõç]|\b(?:velocidade|escolha|você|desenho|duração|aumente|muda|quando|efeito|tamanho|sem alterar)\b/i.test(value),lang+' Portuguese '+key);
     for(const [other,script] of Object.entries(scripts))if(lang!==other)check(!script.test(value),lang+' mixed scripts '+key);
     check(!/[\uac00-\ud7af\u0400-\u04ff]|[?]{2}|♪|[\uFFFD]/u.test(value),lang+' unexpected script '+key);
    }
   }
   for(const key of sources)check(dictionary.has(key),'Missing '+key);
   const field=root.querySelector('[data-param] .cs-input');
   const name=field.closest('[data-param]').dataset.param;
   const before=field.value;
   field.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));
   field.blur();
   const number=value=>Number(value.replace(',','.'));
   const edited=number(field.value);
   check(number(before)!==edited,'Numeric field unchanged');
   for(const lang of [...languages,'pt-BR']){
    change(lang);
    for(const key of sources)verify(lang,key,PutsI18n.t(key));
    for(const [look,rows] of tips){
     const tip=PutsPerformance.selection(look).tip;
     check(tip===rows?.[languages.indexOf(lang)],lang+' DJ '+look.key);
     verify(lang,rows?.[0]||'',tip);
    }
    const current=root.querySelector('[data-param="'+name+'"] .cs-input');
    check(current&&number(current.value)===edited,lang+' changed the current value');
    const key='Tempo de subida';
    const input=root.querySelector('.cs-search');
    input.value=PutsI18n.t('Asas');input.dispatchEvent(new Event('input'));
    check(!root.querySelector('[data-section="Asas"]').classList.contains('cs-no-match'),lang+' section search');
    input.value='';input.dispatchEvent(new Event('input'));
    check(root.querySelector('#studio-reset').getAttribute('aria-label')===PutsI18n.t('Restaurar este visual'),lang+' reset');
   }
   // Mount the real inspector once per preset. WebGL remains on the starting
   // scene, so this checks the controls separately from shader rendering.
   for(const look of catalog){
    PresetSettings.activate(look);
    check(!!root.querySelector('[data-tab="shader"]'),look.key+' shader tab');
   }
   return {presets:catalog.length,controls,variants,conditions,strings:sources.size,issues:[...issues]};
  },languages);
  const {issues,...totals}=result;
  console.log(totals);
  assert.ok(result.presets>=158&&result.controls>=2752&&result.conditions>0&&result.variants>0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
