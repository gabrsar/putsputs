// Run against the canonical development server with a fresh Chrome profile.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const errors=[];
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'pt-BR',reducedMotion:'reduce'});
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(7000);
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  const click=selector=>page.locator(selector).first().click();
  const visible=selector=>page.locator(selector).first().isVisible();
  const cycle=()=>click('#settings-toggle');
  const level=async n=>assert.equal(await page.getAttribute('#settings-toggle','data-settings-level'),String(n));
  await page.goto(url+'?preset=shader-storm');
  await page.waitForSelector('#model-picker button',{state:'attached'});
  await level(0);
  assert(!await visible('#quick-look')&&await visible('#quick-model button')&&!await visible('#play-panel'));
  await cycle();
  await level(1);
  assert(await visible('#model-picker')&&!await visible('#play-panel'));
  const quickModel='#quick-model .variant-choice';
  const quick=page.locator(quickModel).nth(1);
  if(!await quick.isVisible())await click('#model-picker .model-summary');
  const choice=await quick.getAttribute('aria-label');
  await quick.click();
  const chosen='.cs-body button[aria-label="'+choice+'"]';
  const pressed=async selector=>assert.equal(await page.getAttribute(selector,'aria-pressed'),'true',selector);
  await cycle();
  await level(2);
  assert(await visible('#play-panel #control-studio')&&!await visible('#quick-look'));
  assert(await visible('#cs-welcome'));
  const title=page.getByRole('heading',{name:'Configurações avançadas',exact:true});
  assert(await title.isVisible());
  const welcome=page.locator('#cs-welcome');
  const explore=welcome.getByRole('button',{name:'Quero fuçar!',exact:true});
  assert(await explore.evaluate(el=>el===document.activeElement));
  assert(await welcome.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.cs-header').getBoundingClientRect().top));
  await explore.click();
  await level(2);
  assert(await visible('#control-studio')&&!await visible('#cs-welcome'));
  await pressed(chosen);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.getAttribute(chosen,'aria-pressed'),'false');
  await click('.cs-header [aria-label="Desfazer"]');
  await pressed(chosen);
  await click('.cs-header [aria-label="Refazer"]');
  await page.keyboard.press('ArrowUp');
  await pressed(chosen);
  for(const tab of ['mode','palette','sound','motion','filter','color'])await click('[data-tab="'+tab+'"]');
  const light=page.locator('[data-param=light] .cs-input');
  await light.fill('1,6');await light.press('Enter');
  await click('[data-tab=palette]');
  await click('[data-option=dither]');
  assert.match(await page.locator('#stage').evaluate(el=>el.style.getPropertyValue('--stage-filter')),/stage-dither/);
  await click('[data-tab=shader]');
  const rain='.cs-body button[aria-label="Chuva forte"]';
  await click(rain);
  await pressed(rain);
  await click('#studio-reset');
  assert.equal(await page.getAttribute(chosen,'aria-pressed'),'false');
  assert.equal(await page.getAttribute(rain,'aria-pressed'),'false');
  assert.equal(await page.inputValue('#stage-palette'),'dither');
  await click('[data-tab=color]');
  assert.equal(await light.inputValue(),'1');
  await click('.cs-header [aria-label="Desfazer"]');
  assert.equal(await light.inputValue(),'1,6');
  await click('[data-tab=shader]');
  await pressed(rain);
  await pressed(chosen);
  const grip=page.locator('.cs-resize');
  const start=await grip.boundingBox();
  await page.mouse.move(start.x+6,180);await page.mouse.down();
  await page.mouse.move(720,180,{steps:6});await page.mouse.up();
  const width=async()=>page.locator('#control-studio').evaluate(el=>el.clientWidth);
  assert(await width()>=710);
  assert.equal(await page.locator('.cs-body').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2);
  assert(await title.isVisible());
  await page.getByRole('button',{name:'Modo simples',exact:true}).click();
  await level(1);
  await pressed(quickModel+'[aria-label="'+choice+'"]');
  assert(await visible('#model-picker')&&!await visible('#play-panel'));
  await cycle();
  await level(2);
  assert(!await visible('#cs-welcome'));
  await page.reload();
  await page.waitForSelector(rain);
  await level(2);
  assert(await width()>=710);
  await grip.press('Enter');
  assert(await width()<600);
  assert(!await visible('#cs-welcome'));
  await pressed(rain);
  await pressed(chosen);
  // Stage settings travel with the user. A shader's light and variant stay behind.
  await click('[data-tab=sound]');await click('[data-sound=response]');
  const response=page.locator('[data-param=reactivity] .cs-input');
  await response.fill('1,5');await response.press('Enter');
  // Each reset belongs to its own heading and undo restores the whole gesture.
  assert(await visible('[data-scope=global] #studio-reset-global'));
  assert(await visible('[data-scope=shader] #studio-reset'));
  assert.equal(await page.innerText('#cs-shader-title'),await page.locator('#preset').evaluate(el=>el.selectedOptions[0].textContent.split(' · ').at(-1)));
  await click('#studio-reset-global');
  assert.equal(await response.inputValue(),'1');
  assert.equal(await page.inputValue('#stage-palette'),'original');
  await click('[data-tab=color]');
  assert.equal(await light.inputValue(),'1,6');
  await click('[data-tab=shader]');
  await pressed(rain);
  await pressed(chosen);
  await click('.cs-header [aria-label="Desfazer"]');
  assert.equal(await page.inputValue('#stage-palette'),'dither');
  await click('[data-tab=sound]');
  assert.equal(await response.inputValue(),'1,5');
  await page.goto(url+'?preset=shader-opal');
  await click('[data-tab=color]');
  assert.equal(await light.inputValue(),'1');
  assert.equal(await page.inputValue('#stage-palette'),'dither');
  await click('[data-tab=sound]');await click('[data-sound=response]');
  assert.equal(await response.inputValue(),'1,5');
  await page.goto(url+'?preset=shader-storm');
  await click('[data-tab=color]');
  assert.equal(await light.inputValue(),'1,6');
  await click('[data-tab=shader]');
  await pressed(chosen);
  await cycle();
  await level(0);
  await page.setViewportSize({width:390,height:844});
  await cycle();
  await level(1);
  await click('#quick-look [data-quick="stage-lighting"]');
  assert(await visible('#quick-look'));
  await cycle();
  await level(2);
  assert(await visible('#play-panel')&&await page.getAttribute('#play-panel','aria-modal')==='true');
  const height=async()=>page.locator('#control-studio').evaluate(el=>el.clientHeight);
  const before=await height();
  await grip.press('ArrowUp');assert(await height()>before);
  await click('#studio-basic');
  await level(1);
  assert(await visible('#quick-look')&&!await visible('#play-panel'));
  await cycle();
  await level(2);
  await click('#studio-close');
  await level(0);
  await page.setViewportSize({width:1280,height:720});

  // Effects operate on the current drawing. Dithering belongs to the stage palette.
  const zen=1024,thickness=1<<19,color=1<<22;
  await page.goto(url+'?preset=zen-string-spiral&zen-model='+zen+'&controls=quick');
  const rendered=model=>page.waitForFunction(n=>a.presetParams?.model===n,model);
  const savedLook=()=>page.evaluate(()=>localStorage.getItem('avs-preset-looks-v1'));
  await rendered(zen);
  const initialLook=await savedLook(),initialLink=page.url();
  assert.equal(new URL(initialLink).searchParams.get('zen-model'),String(zen));
  const thicknessButton=page.locator('#quick-slots button[aria-label="Espessura por frequência"]');
  assert.equal(await page.inputValue('#stage-palette'),'dither');
  assert.equal(await thicknessButton.getAttribute('aria-keyshortcuts'),'E 3');
  await thicknessButton.hover();
  await rendered(zen|thickness);
  assert.equal(await thicknessButton.getAttribute('aria-pressed'),'false');
  await page.locator('#quick-slots button[aria-label="Colorido"]').hover();
  await rendered(zen|color);
  await page.mouse.move(950,200);
  await rendered(zen);
  assert.equal(await savedLook(),initialLook);
  assert.equal(page.url(),initialLink);
  await thicknessButton.hover();
  await rendered(zen|thickness);
  await thicknessButton.click();
  await page.mouse.move(950,200);
  await rendered(zen|thickness);
  assert.equal(new URL(page.url()).searchParams.get('zen-model'),String(zen|thickness));
  await cycle();
  const studioEffect=page.locator('.cs-body button[aria-label="Espessura por frequência"]');
  await studioEffect.hover();
  await rendered(zen);
  assert.equal(await studioEffect.getAttribute('aria-pressed'),'true');
  await studioEffect.click();
  await page.waitForTimeout(300);
  await rendered(zen);
  await click('.cs-header [aria-label="Desfazer"]');
  await rendered(zen|thickness);
  await page.keyboard.press('e');
  await rendered(zen);
  await page.keyboard.press('3');
  await rendered(zen|thickness);
  assert.equal(await page.inputValue('#stage-palette'),'dither');

  // On desktop the symbols sit below the title. Neither a hover nor a
  // filter should hide the other groups, reset the link or save a preview.
  await page.goto(url+'?preset=vfd&vfd-model=scope&controls=quick');
  await level(1);
  const options=page.locator('#quick-model');
  const preview=options.locator('button').first();
  const lens=page.locator('.effect-switch[data-field="tubeAstigmatism"]');
  await preview.waitFor();
  // Fenolite adds one family and four board views to the fluorescent instruments.
  assert.equal(await page.locator('#model-picker .variant-choice').count(),32);
  assert.equal(await page.locator('#model-picker .instrument-style').count(),8);
  assert.equal(await options.locator('img').count(),0);
  assert(await preview.locator('svg').isVisible());
  assert(!await lens.isVisible());
  const original=await savedLook();
  await preview.hover();
  await page.waitForFunction(()=>a.presetParams.model===0);
  assert.match(page.url(),/vfd-model=scope/);
  assert(await visible('#quick-look')&&await visible('#settings-toggle'));
  await page.mouse.move(1100,220);
  await page.waitForFunction(()=>a.presetParams.model===PutsVFD.modelSlots.indexOf('scope'));
  assert.equal(await savedLook(),original);
  await preview.click();
  await page.waitForFunction(()=>a.presetParams.model===0);
  assert.match(page.url(),/vfd-model=observatory/);
  await pressed('#quick-model button:first-child');
  const lighting=page.locator('#quick-look [data-quick="stage-lighting"]');
  assert(await lighting.isVisible()&&await visible('#settings-toggle')&&await options.isVisible());
  const initial=await page.inputValue('#stage-lighting');
  await lighting.click();
  assert.notEqual(await page.inputValue('#stage-lighting'),initial);
  await lighting.click(); await lighting.click();
  assert.equal(await page.inputValue('#stage-lighting'),initial);

  // A field-based effect must not leak its temporary value into undo history.
  await cycle();
  const studioLens=page.locator('.cs-body button[aria-label="Astigmatismo"]');
  await studioLens.hover();
  await page.waitForFunction(()=>a.presetParams.tubeAstigmatism===1);
  await studioLens.click();
  await pressed('.cs-body button[aria-label="Astigmatismo"]');
  await click('.cs-header [aria-label="Desfazer"]');
  await page.waitForFunction(()=>a.presetParams.tubeAstigmatism===0);
  await click('#studio-basic');

  // Exercise every control definition without starting a WebGL renderer per preset.
  const shaders={};
  for(const file of fs.readdirSync('presets').filter(file=>file.endsWith('.frag'))){
   shaders['file:presets/'+file]=fs.readFileSync('presets/'+file,'utf8');
  }
  const results=await page.evaluate(sources=>{
   const presets=new Set([...presetLibrary.entries({includeMerged:true}).map(entry=>entry.value),...Object.keys(sources)]);
   const issues=[],groups={};
   const check=(key,ok,reason)=>{if(!ok)issues.push(key+' '+reason);};
   for(const key of presets){
    const sliders=sources[key]?ShaderStudio.parameters(sources[key]):[];
    const look=PresetSettings.bind(key,{sliders});
    PresetSettings.activate(look);
    const picker=document.querySelector('#model-picker');
    const rows=[...picker.querySelectorAll('.look-row:not([hidden])')];
    groups[key]=rows.map(row=>row.querySelector('.model-options').ariaLabel);
    const effects=rows.flatMap(row=>[...row.querySelectorAll('.effect-switch:not([hidden])')]);
    const keyed=effects.filter(b=>look.fields.find(f=>f.name===b.dataset.field)?.shortcut!==false);
    const keys=keyed.map(b=>b.ariaKeyShortcuts?.split(' ')[0]);
    check(key,effects.every(b=>keyed.includes(b)||!b.ariaKeyShortcuts),'unexpected shortcut on a manual switch');
    check(key,keys.every(Boolean)&&new Set(keys).size===keyed.length,'missing or duplicate effect shortcut');
    check(key,!picker.querySelector('.look-row[hidden] .effect-switch[aria-keyshortcuts]'),'hidden effect shortcut');
    check(key,document.querySelectorAll('#quick-variation button').length===look.variations.length,'styles');
    check(key,document.querySelector('.visual-heading').getBoundingClientRect().top>=0,'overflow');
    for(const row of rows.filter(row=>row.hasAttribute('data-basic-row'))){
     const summary=row.querySelector('.model-summary'),options=row.querySelector('.model-options');
     check(key,summary?.offsetWidth||options.offsetWidth,'inaccessible '+options.ariaLabel);
     if(!options.offsetWidth)summary?.click();
     check(key,options.offsetWidth&&options.querySelector('button:enabled'),'empty '+options.ariaLabel);
     const art=new Set();
     for(const button of options.querySelectorAll('button:not([hidden])')){
      const svg=button.querySelector('svg'),img=button.querySelector('img');
      if(key.startsWith('file:presets/shader-')||key.startsWith('file:presets/motion-study-'))
       check(key,svg||img,'missing drawing for '+button.ariaLabel);
      if(!svg&&!img)continue;
      check(key,button.ariaLabel&&(svg?svg.ariaHidden==='true':img.alt===''),'missing accessible name in '+options.ariaLabel);
      const drawing=svg?.outerHTML??img.src;
      check(key,!art.has(drawing),'duplicate drawing for '+button.ariaLabel+' in '+options.ariaLabel);
      art.add(drawing);
     }
     if(!options.hasAttribute('data-multiple'))check(key,options.querySelectorAll('[aria-pressed=true]').length===1,'selection '+options.ariaLabel);
     if(summary?.ariaExpanded==='true')summary.click();
    }
    const detailed=[];
    for(const slider of sliders.filter(field=>field.labels)){
     const name='uniform:'+slider.name;
     if(look.fields.find(f=>f.name===name)?.detail){detailed.push(name);continue;}
     check(key,!!picker.querySelector('button[aria-label="'+CSS.escape(slider.labels[0])+'"]'),'missing '+slider.name);
    }
    const pick=(group,label)=>{
     const button=picker.querySelector('.model-options[aria-label="'+group+'"] button[aria-label="'+label+'"]');
     check(key,button,'missing '+label);
     button?.click();
    };
    if(key.endsWith('/shader-saturn.js')){
     pick('Plano Cassini','Pandora');
     check(key,look.values.cassiniScene===3&&look.values.saturnTrip===2,'Cassini');
     pick('Rota da expedição','Luas');
     check(key,look.values.route===3&&look.values.saturnTrip===0,'expedition');
    }
    if(key.endsWith('/travessia.js')){
     pick('Paisagem','Cidade neon');
     check(key,look.values.journey.world==='neon','landscape');
    }
    if(key.endsWith('/analog-rhythm.js')){
     pick('Efeitos','Movimento reduzido');
     check(key,look.values.still===1,'switch without a model');
    }
    if(key.endsWith('/relativistic-odyssey.js')){
     pick('Paleta do disco','Âmbar');
     check(key,look.values.diskPalette===1,'palette');
    }
    const compactRows=[...picker.querySelectorAll('.look-row[data-basic-row]:not([hidden])')];
    document.getElementById('settings-toggle').click();
    check(key,!picker.offsetWidth,'quick models still visible');
    const panel=document.querySelector('#control-studio');
    check(key,panel.offsetWidth&&panel.querySelectorAll('.cs-nav button').length===7,'inspector navigation');
    if(detailed.length){
     panel.querySelector('[data-tab=shader]').click();
     for(const name of detailed)check(key,!!panel.querySelector('[data-group="'+name+'"] button[data-option]'),'missing inspector choice '+name);
    }
    check(key,document.querySelector('#play-panel').scrollWidth<=document.querySelector('#play-panel').clientWidth+1,'panel width');
    document.getElementById('settings-toggle').click();
    for(const row of compactRows){
     const summary=row.querySelector('.model-summary'),group=row.querySelector('.model-options');
     if(!group.offsetWidth){
      check(key,summary.offsetWidth&&summary.ariaExpanded==='false','missing compact disclosure');
      summary.click();
      check(key,summary.ariaExpanded==='true'&&compactRows.every(other=>other===row||
       !other.querySelector('.model-summary')?.offsetWidth&&!other.querySelector('.model-options').offsetWidth),'unrelated group still visible');
     }
     check(key,[...group.children].every(button=>button.hidden||button.offsetWidth),'unreachable compact choice '+group.ariaLabel);
     check(key,group.scrollWidth<=group.clientWidth+1,'expanded width '+group.ariaLabel);
     if(summary?.ariaExpanded==='true')summary.click();
    }
    check(key,picker.scrollWidth<=picker.clientWidth+1,'compact width');
    const reset=document.getElementById('preset-reset');
    const light=look.controls.controls.find(item=>item.field.name==='light');
    light.input.value=.41;
    light.input.oninput();light.input.onchange();
    check(key,reset.offsetWidth&&look.fieldValue('light')===.41,'no quick reset after editing light');
    reset.click();
    check(key,reset.hidden&&look.options.value===look.defaultModel&&look.fieldValue('light')===look.defaults.light,
     'quick reset did not restore defaults');
    document.getElementById('settings-toggle').click();
   }
   return {issues,groups};
  },shaders);
  if(process.env.SHOW_GROUPS)console.log(JSON.stringify(results.groups));
  assert.deepEqual(results.issues,[]);
  assert.deepEqual(errors,[]);
  console.log(Object.keys(results.groups).length+' presets, three levels, saved choices, resizing, reset, global palette and mobile controls passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
