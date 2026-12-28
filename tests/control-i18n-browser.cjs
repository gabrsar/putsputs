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
   // Explicitly check names that stay in the original script in all locales.
   const fixedNames=new Set(['Reprise','Fenolite','THE FACTORY MUST GROW','Overload','Black Box','Crossfire',
     'OSC / Afterimage','Antese','Ícaro + VFD','Legacy Software','Comic Sans']);
   const faceplate=/^(?:Aurum Vivo|Blue 14|DIN 80|DSP 90|Dual 88|Fan 78|Mini 5|Prism 70|Quartz 50|RX 90|Red X|Scope 76|Silver 80|Torre 10|Trilogy 19|UX 46|VFD)$/;
   const portuguese=/[ãõç]|\b(?:velocidade|escolha|você|desenho|duração|quando|efeito|tamanho|sem alterar|neste estilo|mude|dois|movimento)\b/i;
   function verify(lang,key,value){
    if(!value?.trim()){issues.add(lang+' empty '+key);return;}
    check(slots(value)===slots(key),lang+' interpolation '+key);
    if(fixedNames.has(key)){check(value===key,lang+' changed name '+key);return;}
    if(lang==='pt-BR'||faceplate.test(key))return;
    if(scripts[lang])check(scripts[lang].test(value),lang+' missing script '+key);
    if(value===key&&!(lang==='en'&&key==='Tapestry 2 · Wow!')){
     // Short cognates such as "Manual" and Spanish "Luz" are intentional.
     check(!portuguese.test(value)&&!/[.!?]$/.test(key),lang+' unchanged '+key);
    }else check(!portuguese.test(value),lang+' Portuguese '+key);
    for(const [other,script] of Object.entries(scripts))if(lang!==other)check(!script.test(value),lang+' mixed scripts '+key);
    check(!/[\uac00-\ud7af\u0400-\u04ff]|[?]{2}|♪|[\uFFFD]/u.test(value),lang+' unexpected script '+key);
   }
   for(const key of sources)check(dictionary.has(key),'Missing '+key);
   const field=root.querySelector('[data-param] .cs-input');
   const name=field.closest('[data-param]').dataset.param;
   const before=field.value;
   field.focus();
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
     if(look.key==='file:presets/spectral-weave.js')check(tip.includes(PutsI18n.t('AGORA')),lang+' live marker');
     if(look.key==='file:presets/zen-harmonics.frag')for(const title of ['Profundidade das ondas','Reatividade musical']){
      check(tip.includes(PutsI18n.t(title)),lang+' DJ reference '+title);
     }
    }
    const current=root.querySelector('[data-param="'+name+'"] .cs-input');
    check(current&&number(current.value)===edited,lang+' changed the current value');
    const label=current?.closest('[data-param]').querySelector('strong').textContent;
    const heading=root.querySelector('h2').textContent.trim();
    check(heading===PutsI18n.t('Configurações avançadas'),lang+' toolbar');
    check(current?.getAttribute('aria-label')===label,lang+' input label');
    const rail=current?.closest('[data-param]').querySelector('input[type=range]');
    check(rail?.dataset.choiceHint.includes(PutsI18n.t('Segure Shift para ajuste fino.')),lang+' range hint');
    const input=root.querySelector('.cs-search');
    input.value=PutsI18n.t('Asas');input.dispatchEvent(new Event('input'));
    check(!root.querySelector('[data-section="Asas"]').classList.contains('cs-no-match'),lang+' section search');
    input.value=label;input.dispatchEvent(new Event('input'));
    check(!current?.closest('[data-param]').classList.contains('cs-no-match'),lang+' label search');
    input.value='';input.dispatchEvent(new Event('input'));
    $('library-toggle').click();
    const filter=$('preset-search');
    // The shortened card name and category differ from the full preset title.
    const target='[data-preset="file:presets/terrain-history.js"] .preview-pick';
    for(const term of ['Terreno neon','Espaço sideral']){
     filter.value=PutsI18n.t(term);filter.dispatchEvent(new Event('input'));
     const card=document.querySelector(target);
     check(card?.ariaLabel.includes(filter.value),lang+' gallery search '+term);
    }
    filter.value='';filter.dispatchEvent(new Event('input'));
    $('library-dialog').close();
    check(root.querySelector('#studio-reset').getAttribute('aria-label')===PutsI18n.t('Restaurar este visual'),lang+' reset');
   }
   // Rebuild the open inspector after switching presets in every language.
   // WebGL stays on the starting scene so this is independent of rendering.
   for(const lang of [...languages.slice(1),'pt-BR']){
    change(lang);
    for(const look of catalog){
     PresetSettings.activate(look);
     const where=lang+' '+look.key;
     check(!!root.querySelector('[data-tab="shader"]'),where+' shader tab');
     check(root.querySelector('h2').textContent.trim()===PutsI18n.t('Configurações avançadas'),where+' toolbar');
     for(const field of root.querySelectorAll('[data-param] .cs-input')){
      const label=field.getAttribute('aria-label');
      check(!!label?.trim()&&PutsI18n.t(label)===label,where+' input '+label);
     }
    }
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
